---
title: Backup and restore
description: "What the updater backs up before each update, where the backups are, how many it keeps, and how to restore one or copy it off the machine."
edition: full
editionNote: "The installer sets up Bulwark (not Lite)."
---

# Backup and restore

On a machine set up by the [installer](/docs/deployment/installer), the updater backs up the webmail's data before every update. Bulwark stores no mail, so the data is small: the admin configuration, plugins and themes, the users' synced settings, the credentials users saved for plugins, the setup state and the licence. Mail, calendars and contacts live on the mail server, and you back them up there.

## What is backed up and where

Each backup is a folder in `/var/lib/bulwark/backups/`, named after the run that made it, such as `20261220T020412Z-update`. It holds one gzipped tar per data volume (`0.tar.gz`, and more for an install [taken over from Compose](/docs/deployment/installer/from-compose) with seven volumes), a `manifest.json` with the webmail version, the volumes and a SHA-256 of each file, and a `fingerprint.json` with a hash of every file in the volumes, which tells the updater whether a [failed update](/docs/deployment/updates#when-it-goes-wrong) changed the data. Only root can read them.

The updater makes a backup:

- before every update, automatic or started by hand,
- when you run `bulwark backup create`,
- before it takes over a Compose install.

It checks the free space first and stops the update with `disk-full`, changing nothing, when the backup wouldn't fit. It also stops with `disk-full` when the data holds files that say they are far larger than the space they take.

The mail proxy of an install with an [IMAP server](/docs/imap-proxy) has backups of its own in `/var/lib/bulwark/backups/legacy-proxy/`, one before each of its updates. `bulwark backup create` leaves the data of the mail proxy out, and `bulwark backup list` doesn't show its backups. `bulwark rollback --mail-proxy --restore-data` uses the last one.

## How many are kept

After each successful update or manual backup, the updater keeps the newest three backups and the one taken before the running version, which a rollback with `--restore-data` needs. It deletes the rest. To run the same cleanup on its own:

```bash
sudo bulwark backup prune
```

If you are already root, leave out `sudo` in every command on this page.

## Commands

List the backups on this machine:

```bash
sudo bulwark backup list
```

You should see the backup IDs, versions and sizes, newest first:

```text
20261220T020412Z-update  1.25.1     46.0 MiB
20261206T021133Z-update  1.25.0     45.1 MiB
```

The version is the one that ran when the backup was taken.

Take a backup now:

```bash
sudo bulwark backup create
```

This reads live data while webmail keeps running, checks free disk space first, and prunes older backups once the new one succeeds. Copy any older backup you want to keep off the host before running it. You should see `ok` and the new backup ID at the end. If it fails (for example with `disk-full`), the partial backup is removed and existing backups stay intact.

## Restoring

The webmail is down while the backup is unpacked, usually for a few seconds. A restore needs free disk space for the unpacked backup, because the updater unpacks it beside the current data and swaps the two only when the copy is complete.

1. Copy the current backups and `/etc/bulwark` off the host. The next step deletes older backups, maybe also the one you want to restore.
2. Make a backup of the data as it is now. If the restore goes wrong, you can go back to it:

   ```bash
   sudo bulwark backup create
   ```

   You should see `ok` and the new ID.

3. Check the free space where Docker keeps its volumes. Leave at least as much free as the data takes, and a few GB more:

   ```bash
   df -h /var/lib/docker
   sudo du -sh /var/lib/docker/volumes/bulwark-data
   ```

4. List the backups and copy the exact ID you want:

   ```bash
   sudo bulwark backup list
   ```

   You should see the ID, version and size. If yours is gone, copy its folder back to `/var/lib/bulwark/backups/`. A misspelled ID stops with `no-backup` before stopping webmail.

5. Run the restore with that ID (replace the example ID with yours):

   ```bash
   sudo bulwark backup restore 20261220T020412Z-update
   ```

   You should see `ok` at the end. The updater works in this order:
   - It checks the backup and the free disk space while the webmail keeps running. A backup of a different layout stops with `no-backup`, a damaged one with `restore-failed`, and missing space with `disk-full` and how much to free. Nothing has changed then.
   - It stops the webmail, unpacks the backup beside the current data, compares every file with the backup and swaps the two. If something goes wrong here, or the machine loses power, the current data stays and the webmail starts again with it.

6. Check that webmail is up and working:

   ```bash
   sudo bulwark status
   ```

   You should see the running version and `ok` for the last run. Open the webmail and check sign-in and admin settings. After a failed restore, the line that starts with `Note:` says what happened to the data. If a line starts with `Recovery paused:`, see [Recovery paused](/docs/deployment/updates#recovery-paused).

After a successful restore, the same version starts on the restored data. To go back to the previous version and its data together, use `sudo bulwark rollback --restore-data` (see [Rolling back](/docs/deployment/updates#rolling-back)).

### If a restore failed with 1.26.3 or older

Up to 1.26.3 the updater emptied the data volume before it unpacked the backup. When the disk filled up or the restore was interrupted, for example while a failed update went back, settings, saved accounts or the admin sign-in can be missing. The backup itself is still there. What was saved after it is lost.

1. Take the site offline, so that nobody uses the incomplete data. If you run your own reverse proxy instead of Caddy, stop that one, here and in step 5 its start:

   ```bash
   sudo systemctl stop caddy
   ```

2. Free disk space, at least twice the size of the unpacked backup. `df -h /var/lib/docker` shows what is free. Then keep a copy of the backups:

   ```bash
   sudo cp -a /var/lib/bulwark/backups /root/bulwark-backups
   ```

3. Pause the automatic updates, so that none starts in between, and let the updater update itself. The first command shows your channel, usually `stable`. Note it for step 5:

   ```bash
   sudo bulwark channel
   sudo bulwark channel off
   sudo bulwark check
   ```

   After a few seconds `sudo bulwark version` should say 1.26.4 or later. If the updater isn't running, start it first with `sudo systemctl start bulwark-agent`.

4. List the backups and restore the newest one from before the failure:

   ```bash
   sudo bulwark backup list
   sudo bulwark backup restore <id>
   ```

   You should see `ok` at the end. If the backup isn't in the list any more, copy it back from step 2 with `sudo cp -a /root/bulwark-backups/<id> /var/lib/bulwark/backups/` and try again.

5. Turn the updates back on, with the channel from step 3, and bring the site back:

   ```bash
   sudo bulwark channel stable
   sudo systemctl start caddy
   sudo bulwark status
   ```

   Sign in to the admin dashboard and look at the settings, plugins and branding. When everything is there, delete the copy with `sudo rm -r /root/bulwark-backups`.

On an install with an [IMAP server](/docs/imap-proxy), the mail proxy's data can be empty after the same fault. Then everyone is asked to sign in again. If you want the old data back, keep the copy from step 2 and ask in the [discussions](https://github.com/bulwarkmail/webmail/discussions).

## Copying backups off the machine

The backups live on the same disk as the data, so they protect against a bad update, not against losing the machine. Run the copy from your backup host as a user that can write to a new, empty destination directory:

```bash
mkdir /srv/backup/bulwark-2026-12-20 &&
  rsync -a root@webmail.example.com:/var/lib/bulwark/backups/ /srv/backup/bulwark-2026-12-20/
```

Pick a new directory name for each run. `mkdir` without `-p` stops if the folder already exists, so it can't overwrite an earlier copy. Don't reuse one mirror directory with `--delete`: once the updater prunes an older backup on the webmail host, `--delete` deletes that copy from your backup host too. If the transfer fails or the backup disk fills up, `rsync` exits with an error and your earlier backup directories stay intact.

Restic, Borg or your hoster's snapshots work as well. Copy `/etc/bulwark` into a separate root-only directory too: `webmail.env` holds the session secret and every setting from the environment, and without it the restored data needs a new configuration. `legacy-proxy.env` holds the keys to the mail logins the proxy keeps; without it everyone signs in again. Keep these copies owned by root and readable by root only.

## Moving to another machine

Keep the old machine intact and keep user traffic off the new machine until restore and sign-in succeed.

1. **Take the old site out of service and save older backups.** Stop Caddy (or your own reverse proxy) on the old machine and wait a few seconds for pending writes to finish. Copy any older backups you want to keep off the host first, because the next step prunes old backups.

   ```bash
   sudo systemctl stop caddy
   ```

   You should see the command finish with no error and the webmail stop answering requests.

2. **Create the final backup on the old machine.**

   ```bash
   sudo bulwark backup create
   ```

   Confirm that it finishes with `ok` and note the new backup ID. If it fails (for example `disk-full`), fix the error and run `sudo systemctl start caddy` if you need to restore service while you free space.

3. **Stop the old updater, webmail and mail proxy.** List the running Bulwark containers after stopping the updater so nothing writes after the backup:

   ```bash
   sudo systemctl stop bulwark-agent &&
     sudo docker ps --format '{{.Names}}' --filter 'name=^bulwark-'
   ```

   Stop every container listed (for example `sudo docker stop bulwark-webmail-a`, and `sudo docker stop bulwark-legacy-proxy` on an IMAP install). Do not remove the containers or volumes.

4. **Check the backup's volume layout.** Replace the example ID with the backup ID from step 2:

   ```bash
   sudo cat /var/lib/bulwark/backups/20261220T020412Z-update/manifest.json
   ```

   Look at `layout` and every `mount` and `volume` entry. The new machine must use those exact volume names or bind paths. If the file is not found, check the ID with `sudo bulwark backup list`.

5. **Copy the environment files and the backup to the new machine.** Make sure the new machine has enough free disk space, and keep DNS and traffic pointed away from it.
   - Copy `/etc/bulwark/webmail.env` and `/var/lib/bulwark/backups/20261220T020412Z-update/` (using your backup ID) to the same paths on the new machine. Keep them owned by root (`chmod 600` on `webmail.env` and `chmod 700` on the backup directory).
   - **For IMAP**, copy `/etc/bulwark/legacy-proxy.env` (`root:root`, `0600`) first. Then, with the old proxy still stopped, copy the contents of `bulwark-legacy-proxy-data` into a new, empty volume named `bulwark-legacy-proxy-data` on the new machine, preserving ownership (uid 100, gid 101) and permissions. The webmail backup leaves this database out, and setup stops if the volume exists without `legacy-proxy.env`.

6. **Prepare the volume layout on the new machine.** Use empty volumes on the new machine.
   - If `manifest.json` from step 4 lists one volume named `bulwark-data`, skip to step 7: a fresh installer run creates that layout.
   - If `manifest.json` lists anything else (a single volume with another name, seven volumes, or host bind paths), prepare a running Compose container on the new machine with those exact empty volume names or bind paths, including any Compose project prefix, before running the installer. See [Moving from a Compose install](/docs/deployment/installer/from-compose).

7. **Run the installer once on the new machine.** Follow [Install with the installer](/docs/deployment/installer). Pass `--mail-server other` for an IMAP install, and `--skip-dns-check` while DNS still points at the old machine. The installer keeps the settings in `/etc/bulwark/webmail.env`. You should see `Running …` at the end. If setup stops, fix the reported error without deleting the copied env files and run `sudo bulwark setup` again.

8. **Check that the copied backup is visible on the new machine.**

   ```bash
   sudo bulwark backup list
   ```

   You should see your copied backup ID in the list. If it is missing, check that the folder is under `/var/lib/bulwark/backups/` and contains `manifest.json` owned by root.

9. **Restore the backup on the new machine.** Replace the example ID with yours:

   ```bash
   sudo bulwark backup restore 20261220T020412Z-update
   ```

   You should see `ok` at the end. If it fails with `no-backup`, check that the volume names match `manifest.json` from step 4.

10. **Verify the new machine before switching traffic.**

    ```bash
    sudo bulwark status
    ```

    You should see the running version and `ok` on the last run. Check sign-in, admin settings and (for IMAP) the mail servers before switching DNS or your reverse proxy to the new machine.
    - If anything fails, stop the new machine (`sudo systemctl stop caddy bulwark-agent` and stop its Bulwark containers) before starting the stopped containers, `bulwark-agent` and `caddy` on the old machine again. Never run both copies at once.
