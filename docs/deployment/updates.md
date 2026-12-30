---
title: Automatic updates (installer)
description: "How the updater installs new releases without dropping sessions: channels, the maintenance window, security releases, OS updates, rollback and the settings in the admin console."
edition: full
editionNote: "The updater belongs to a Bulwark installed with the installer or the VM image. Lite is updated by uploading a new zip."
---

# Automatic updates (installer)

An install made with the [installer](/docs/deployment/installer), or from the [VM image](/docs/deployment/installer/vm-image), keeps itself up to date. Its updater, the `bulwark-agent` service on the host, installs new releases in a nightly maintenance window, backs up the data first, keeps open sessions working and goes back to the previous version by itself when a new one doesn't come up. It also installs the operating system's security updates and updates itself.

Installs made another way (Docker Compose, Kubernetes, several instances, Node.js) have no updater. [Without the updater](#without-the-updater) says what they get instead.

## How an update runs

The updater asks the Bulwark version server about once an hour what is available for its channel. When a release is due, it:

1. checks that the disk has room for a backup and the new image,
2. resolves the release's image tag to a digest and verifies its [build provenance](#verifying-by-hand), then pulls the image by that digest,
3. backs up the data volume,
4. keeps a copy of the running build's static files, so browser tabs opened before the update still load their scripts,
5. starts the new version in a second container next to the old one,
6. waits until the new container has answered its readiness check for 10 seconds, at most 3 minutes,
7. switches Caddy to the new container and checks that requests reach it,
8. stops the old container, giving requests in progress 90 seconds to finish,
9. watches the new container for 5 minutes.

Nobody is signed out and no request is dropped: Caddy holds the connections, and the old container answers until the new one is ready. The old container's image stays on the machine as the target of a rollback.

## When it goes wrong

When the new version doesn't become ready, the updater removes it, and the old one keeps running. The new version ran on the same data volume while it started and may have converted data into a format the old one can't read. So the updater compares every file's content and metadata in the data volume with the backup from before the update:

```picture
name: update-rolled-back
alt: The Updates page after a failed update: 1.25.2 is still running, and the last run from 1.25.2 to 1.26.0 is marked Rolled back with the reason below
width: 720
1 | 48.4 | 68.6 | The new version was undone, the old one keeps running
2 | 13.3 | 92.1 | Shows what happened, step by step
```

- Nothing changed: the old version keeps running on the data as it is.
- Something changed: the updater stops the old version, puts the backup back into the data volume and starts the old version again. The webmail is down for that moment.

The updater can't tell the new version's changes from changes the old version saved in the meantime, such as a user's settings, so those go back to the backup too. The run says from when to when changes are lost, and its log lists the changed files.

When the new version stops, restarts or isn't ready for 30 seconds during the 5 minutes after the switch, the updater stops it, writes the backup from before the update back into the data volume, starts the old version and switches Caddy back. Changes users saved since the backup are lost here as well, and the run says from when to when.

A new version that can't read the admin configuration (`config.json`, `policy.json` or `admin.json` in the data volume) says so in its readiness check instead of starting with the setup wizard. The updater removes it right away, without waiting the 3 minutes, and the old version keeps running with its settings. The run's log names the file and what is wrong with it, such as a permission or broken JSON.

The run then shows as **Rolled back** with the reason, and with the lost time span when the backup went back in.

A version that failed this way is **skipped**: the updater doesn't install it again by itself, and **Update now** passes it over too. `bulwark status` says why the last run failed and lists skipped versions. To try one again, on the host:

```bash
sudo bulwark update --version 1.25.1 --force
```

A version that installs once is taken off the list. Newer releases install as usual.

From 1.26, an automatic update that failed is tried again after ten minutes at the earliest.

### Recovery paused

Putting a backup back needs free disk space for a second copy of the data. When the updater has to do that after a failed update and the space is missing, or something else stops it, it leaves the data as it is and the webmail stopped. The old version could otherwise start on data it can't read. `sudo bulwark status` then shows a line that starts with `Recovery paused:`, and `Note:` says what is missing.

1. Fix what the note names. For `disk-full`, free at least the space it asks for. `sudo docker builder prune` and `sudo bulwark backup prune` are safe for that; don't use `docker system prune`, which also removes the stopped webmail.
2. Start the updater again. It finishes putting the backup back and starts the webmail:

   ```bash
   sudo systemctl restart bulwark-agent
   ```

3. Check the result:

   ```bash
   sudo bulwark status
   ```

   You should see the old version running and no line with `Recovery paused:`.

Don't start the webmail's container by hand while the recovery is paused. The mail proxy pauses the same way after a failed update of its own.

When the machine reboots or the updater stops in the middle of a run, the updater finishes or undoes that run when it starts again.

## Channels

| Channel | Installs |
| --- | --- |
| Stable | Every release, in the maintenance window. The default. |
| Beta | Every build of `main`, from the `webmail-beta` image. For test servers. |
| Off | Nothing by itself. The console still shows what is available, and **Update now** and `bulwark update` still install it. |

From 1.26, beta doesn't install a build that was signed before the running one. The run fails with `older-build`, and `sudo bulwark update --version X --force` installs it anyway.

On stable the updater only moves forward: it installs a release newer than the running one. Moving from beta back to stable takes the next stable release that is newer than the beta build you run.

## The maintenance window

Stable releases install in a daily window, 03:00 to 05:00 by default. An update starts as soon as a release is due and the window is open.

- The window is 30 minutes to 23 hours long and may cross midnight, such as 23:00 to 01:00.
- Its times are in the server's time zone (**Server time**), or in a zone you choose, such as Europe/Berlin.
- On the day the clocks change, a start time that doesn't exist (02:30 when the clock jumps from 02:00 to 03:00) moves to the same minute an hour later.

The window applies to stable and beta. Restarts, rollbacks and **Update now** run whenever you start them.

## New releases wait 48 hours

A new stable release waits 48 hours after it is published before installs take it by themselves. The few servers that update by hand in that time find problems first, and the project can hold the release back before it reaches everyone. **Update now** skips the wait.

The maintainers can hold a release back on the version server. The console then shows it as held back, it never installs by itself, and neither **Update now** nor `bulwark update --version` installs it. The next release that isn't held installs as usual.

## Security releases

A release that fixes a security problem doesn't wait 48 hours. With **Install security releases right away** on, which is the default, it installs at the next check, about an hour after it is published, without waiting for the window. Turn the setting off and it waits for the window like any other release.

A release counts as a security release when it, or an older release it skips over, fixes a security problem. The console then shows it with a **Security** badge and names the advisory.

## Operating system updates

With **OS security updates** on, which is the default, the machine installs security updates every day through unattended-upgrades: from the Debian or Ubuntu security archive, and the updates of Docker and Caddy from their repositories. The updater writes this into `/etc/apt/apt.conf.d/52bulwark` and removes the file when you turn the setting off.

Some updates, such as a new kernel, need a reboot. unattended-upgrades never reboots by itself. With **Reboot in the maintenance window when needed** on, which is the default, the updater reboots the machine in the next window; an update planned for the same window goes first. The console shows **Reboot pending** until then. Everything else on the machine is down for the minutes the reboot takes, so turn the setting off on a machine that runs more than Bulwark and reboot it yourself.

## The updater updates itself

Each check also tells the updater whether a newer `bulwark` binary exists. It then downloads it from the GitHub release, verifies its build provenance, runs the new binary's self-check, keeps the old one as `/usr/local/bin/bulwark.previous` and restarts the service. This happens at any time, because the webmail keeps running while the updater restarts. Two minutes later the old binary checks that the new one runs, and if it doesn't, puts itself back and skips that version.

## The mail proxy

On an install with an [IMAP server](/docs/imap-proxy), the updater also updates the Legacy Proxy, in the maintenance window and within its 1.x releases. Unlike the webmail, the proxy has to stop for that: mail is unavailable for a few seconds. The updater backs up its data first, and when the new version doesn't stay healthy, the old one runs again with the data from before.

**Update now** in the admin console updates the webmail only; `sudo bulwark update` updates both. The **Off** channel turns off the proxy's automatic updates too.

## In the admin console

The **Updates** page under **System** shows the updater's state and settings.

```picture
name: updates-available
alt: The Updates page: 1.25.2 is running, 1.26.0 is available, and below are the maintenance buttons and the settings for automatic updates
width: 720
1 | 57.9 | 4.9 | Installs the new version now
2 | 44.5 | 63.6 | Goes back to the version before
3 | 62.8 | 88.7 | When updates install by themselves
```

Under **Status**:

- **Running**: the version and build that serve users now.
- **Available**: a newer release, and when it installs by itself. A security release has a badge and an **Advisory** row.
- **Next run**: the next planned update or reboot.
- **Last run** with **Show log**, and **Show history** for the runs before it.
- **Maintenance**: **Roll back** to the previous version, **Restart** the webmail without dropping requests, and **Reboot now** for the whole machine.

**Update now** at the top installs the available release right away, and **Check now** asks the version server.

Under **Automatic updates**:

| Setting | Default | What it does |
| --- | --- | --- |
| Channel | Stable | Stable, Beta or Off, see [Channels](#channels). |
| Maintenance window | 03:00 to 05:00 | When releases and reboots happen. |
| Time zone | Server time | The zone of the window. |
| Install security releases right away | on | Security releases don't wait for the window. |
| OS security updates | on | Daily security updates of the operating system, Docker and Caddy. |
| Reboot in the maintenance window when needed | on | Reboots for those updates in the window. |

With [`ADMIN_CONFIG_READONLY`](/docs/getting-started/configuration/environment-reference) the settings are shown but locked; change them with [`bulwark`](/docs/deployment/installer/command) on the host instead.

A failed run shows the reason and what to do. **Show log** opens what the updater did, step by step; the times in the log are in UTC.

When the updater doesn't act on a request from the console, the page says so, and `sudo bulwark status` on the host shows why. The updater accepts at most six updates, rollbacks, restarts or reboots from the console per hour.

## Rolling back

**Roll back** in the console goes back to the version that ran before the last update, without dropping requests. The same on the host:

```bash
sudo bulwark rollback
```

The data stays as it is. The version you left is skipped from then on, so it doesn't come back in the next window.

To also put the data back as it was before the last update, keep a separate off-host copy of the current data first, then run:

```bash
sudo bulwark rollback --restore-data
```

The webmail is down for the moment the restore takes. Changes users made since the update, such as settings, are lost. Mail is never affected: it stays on the mail server. Check `sudo bulwark status` afterwards; if it fails, the data stays as it was, see [Restoring](/docs/deployment/installer/backups#restoring).

The mail proxy goes back on its own, with [`rollback --mail-proxy`](/docs/deployment/installer/command#commands).

## Without the updater

The updater comes with the installer only. Without it, the console's Updates page shows the hourly update check and a row **Automatic updates** that links here, and you update the way your install works:

- **Docker Compose or Docker**: pull and recreate the container, see [Updating](/docs/deployment/updating#upgrading). To get automatic updates, [move to the installer](/docs/deployment/installer/from-compose); it takes over the Compose install with its data.
- **Kubernetes**: change the image tag and let a rolling update replace the pods, see [Kubernetes](/docs/deployment/kubernetes).
- **Several instances** behind a load balancer: the updater manages one machine, so replace replicas one at a time, see [Running several instances](/docs/deployment/multi-instance).

## Verifying by hand

The updater checks every image and binary before it uses it, and you can run the same check with the [GitHub CLI](https://cli.github.com/) (after `gh auth login`):

```bash
gh attestation verify oci://ghcr.io/bulwarkmail/webmail:1.25.0 -R bulwarkmail/webmail \
  --signer-workflow bulwarkmail/webmail/.github/workflows/docker-publish-releases.yml \
  --source-ref refs/tags/1.25.0
gh release download 1.25.0 -R bulwarkmail/webmail -p 'bulwark-linux-amd64' -p SHA256SUMS
sha256sum -c --ignore-missing SHA256SUMS
gh attestation verify bulwark-linux-amd64 -R bulwarkmail/webmail \
  --signer-workflow bulwarkmail/webmail/.github/workflows/agent-release.yml \
  --source-ref refs/tags/1.25.0
```

`--source-ref` makes sure the file was built from the release's tag. Test builds that maintainers start by hand come from a branch and fail this check, just as they fail the updater's.

[How the updater is secured](/docs/deployment/installer/security) says what the updater checks and why.
