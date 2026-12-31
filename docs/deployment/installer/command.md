---
title: The bulwark command
description: "Every command of bulwark, the updater's command line on an installer machine: status, update, rollback, backups, settings and --json."
edition: full
editionNote: "The installer sets up Bulwark (not Lite)."
---

# The bulwark command

`bulwark` controls the updater on a machine set up by the [installer](/docs/deployment/installer). Run it as root. Everything the admin console's Updates page does, it does too, plus backups, the installer itself and uninstalling.

```bash
sudo bulwark status
```

```text
Running 1.25.1 since 2026-12-20 03:04 CET (channel stable)
Rollback goes to 1.25.0
Mail proxy 1.2.0 since 2026-12-20 03:06 CET, healthy
Update 1.25.2 available, installs 2026-12-23 03:00 CET
Window 03:00-05:00 local, security updates right away
OS security updates on, reboot in the window on
Last run: 20261220T020412Z-update  update 1.25.0 to 1.25.1: ok
```

The line about the mail proxy shows only on an install with an [IMAP server](/docs/imap-proxy).

After a run that failed, a line below it says why:

```text
Last run: 20261223T020114Z-update  update 1.25.1 to 1.25.2: rolled-back (config-unreadable)
Why: the new version could not read the admin configuration in the data volumes (bulwark logs --run 20261223T020114Z-update)
```

## Commands

| Command | What it does |
| --- | --- |
| `status` | What runs, what is available and when it installs, the last run and why it failed, skipped versions |
| `check` | Asks the version server now, then shows the status |
| `update` | Installs the newest release now, without waiting for the window or the 48 hours. It updates the mail proxy too |
| `update --version X` | Installs version X; `--force` retries a [skipped](/docs/deployment/updates#when-it-goes-wrong) version or installs an older beta build |
| `rollback` | Goes back to the previous version; `--restore-data` also puts the data back as it was before the last update |
| `rollback --mail-proxy` | Goes back to the previous version of the mail proxy and keeps its data; `--restore-data` also puts that data back as it was before the last update, and says which changes that undid. If the older version doesn't come up, the newer one runs again |
| `restart` | Starts the webmail again without dropping requests, for example after editing `/etc/bulwark/webmail.env` |
| `restart --mail-proxy` | Starts the mail proxy again, for example after editing `/etc/bulwark/legacy-proxy.env` |
| `reboot` | Reboots the machine now |
| `channel [stable\|beta\|off]` | Shows or sets the [update channel](/docs/deployment/updates#channels) |
| `window [HH:MM-HH:MM] [--timezone Z]` | Shows or sets the [maintenance window](/docs/deployment/updates#the-maintenance-window); `--timezone` takes `local` or a zone such as `Europe/Berlin` |
| `set security-immediately on\|off` | Install security releases right away |
| `set os-updates on\|off` | OS security updates |
| `set os-reboot on\|off` | Reboot in the maintenance window when needed |
| `backup` or `backup list` | Lists the [backups](/docs/deployment/installer/backups), newest first |
| `backup create` | Backs up the data now |
| `backup restore <id>` | Replaces the data with a backup. If that fails, the current data stays |
| `backup prune` | Deletes old backups, keeping the newest three and the one a rollback needs |
| `logs` | The log of the last run; `--run <id>` another run, `-f` follows it while it runs |
| `history` | The last 50 runs, newest first |
| `version` | The version of `bulwark` itself |
| `setup` | Installs, repairs or upgrades; takes the [installer's flags](/docs/deployment/installer#unattended-installs) |
| `uninstall` | Removes Bulwark and keeps the data; see [Uninstall](/docs/deployment/installer#uninstall) |
| `selfcheck` | Checks the configuration and state files |
| `agent` | Runs the updater itself; systemd starts it as `bulwark-agent` |
| `help` | Lists the commands |

`update`, `rollback`, `restart`, `reboot` and the backup commands wait until the run is done and print its log as it goes. Ctrl+C stops the output, not the run: the updater finishes it, and `bulwark status` shows where it is. The updater does one run at a time; a second one gets "busy".

The settings you change here are the ones in the console, and the console shows them right away.

Examples:

```bash
sudo bulwark window 01:30-04:00 --timezone Europe/Berlin
sudo bulwark channel beta
sudo bulwark set os-reboot off
sudo bulwark logs --run 20261220T020412Z-update
```

## Errors

A failed command prints the reason and, where it helps, what to do:

```text
bulwark: disk-full: 812 MiB free in /var/lib/bulwark/backups, the backup needs 1301 MiB
Free some space (`docker builder prune`, `bulwark backup prune`) and try again.
```

The first word is the reason code. The console shows the same codes as sentences. The common ones:

| Code | Meaning |
| --- | --- |
| `not-ready` | The new version did not stay ready for 10 seconds within 3 minutes; the previous one runs |
| `config-unreadable` | The new version could not read the admin configuration in the data volume; the previous one runs, and the log names the file |
| `died-after-switch` | The new version stopped within 5 minutes after the switch; the previous one runs again with the data from before |
| `attestation-failed` | The image's build provenance doesn't verify; it was not installed |
| `attestation-unavailable` | The provenance or the Sigstore trust root could not be fetched; the next run tries again |
| `pull-failed` | The image could not be downloaded from ghcr.io |
| `backup-failed` | The backup before the update failed; nothing was changed |
| `disk-full` | Not enough space for a backup or a restore; the message says how much is missing, and nothing was changed |
| `restore-failed` | The backup is damaged or could not be unpacked; the current data stays |
| `proxy-failed` | Caddy did not switch to the new container; the previous one runs |
| `held` | The maintainers hold this version back |
| `skipped` | The version failed before; retry it with `--force` |
| `older-build` | The beta build was signed before the running one; `--force` installs it anyway |
| `no-update`, `unknown-version`, `no-previous`, `no-backup` | Nothing to do, or nothing of that name |
| `version-server-unreachable` | Check the machine's internet connection and DNS |
| `busy`, `rate-limited` | Another run is in progress, or too many requests |
| `interrupted` | The updater stopped during the run and finished or undid it at its next start |

## JSON output

Every command takes `--json` and then prints one object on stdout, for scripts and monitoring:

```json
{"ok": true, "data": { … }}
{"ok": false, "error": {"code": "not-ready", "message": "…"}, "data": { … }}
```

`data` is, per command:

| Command | `data` |
| --- | --- |
| `status`, `check` | The full status: `current`, `previous`, `available`, `nextRun`, `rebootPending`, `last`, `skipped`, `backups`, `settings`. With the mail proxy also `mailProxy`: `version`, `since`, `healthy`, `previous`, `available`, `last` |
| `update`, `rollback`, `restart`, `reboot`, `backup create`, `backup restore` | The finished run: `id`, `action`, `from`, `to`, `result`, `reason`, `startedAt`, `finishedAt`, and `dataRestored` (`backup`, `from`, `until`) when a failed update or `rollback --mail-proxy --restore-data` put the backup back |
| `backup list` | `[{id, at, version, bytes}]`, newest first |
| `backup prune` | `{"removed": [ids]}` |
| `channel`, `window`, `set` | The settings in effect |
| `history` | The last 50 runs |
| `logs` | `{"id": …, "log": …}` |
| `version` | `{"version": …}` |

A run's `result` is `ok`, `failed` or `rolled-back`. The exit status is 0 on success, 1 when the command failed and 2 for a wrong command or flag. `setup` and `uninstall` print their own result object, described on the [installer](/docs/deployment/installer#unattended-installs) page.

For example, to alert when a release waits:

```bash
sudo bulwark status --json | jq -r '.data.available.version // empty'
```
