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

The mail proxy of an install with an [IMAP server](/docs/imap-proxy) has backups of its own in `/var/lib/bulwark/backups/legacy-proxy/`, one before each of its updates. `bulwark backup` doesn't list them; `bulwark rollback --mail-proxy --restore-data` uses the last one.

## How many are kept

After each successful update the updater keeps the newest three backups and the one taken before the running version, which a rollback with `--restore-data` needs. It deletes the rest. `sudo bulwark backup prune` does the same at any time.

## Commands

```bash
sudo bulwark backup list
sudo bulwark backup create
sudo bulwark backup restore 20261220T020412Z-update
sudo bulwark backup prune
```

```text
20261220T020412Z-update  1.25.1     46.0 MiB
20261206T021133Z-update  1.25.0     45.1 MiB
```

The version is the one that ran when the backup was taken.

## Restoring

Allow for downtime even if the restore fails. `sudo bulwark backup restore <id>` reads the manifest, then stops the webmail. It checks the layout, volume names and checksums of all the archives before writing any data. A different layout or volume name gives `no-backup`. If a check fails, the updater starts the webmail again with the existing data.

After a successful restore, the same version starts on the restored data. To go back to the previous version and its data together, use `sudo bulwark rollback --restore-data` (see [Rolling back](/docs/deployment/updates#rolling-back)).

## Copying backups off the machine

The backups live on the same disk as the data, so they protect against a bad update, not against losing the machine. Copy them somewhere else with the tool you already use, for example:

```bash
rsync -a --delete root@webmail.example.com:/var/lib/bulwark/backups/ /srv/backup/bulwark/
```

Restic, Borg or your hoster's snapshots work as well. Copy `/etc/bulwark` too: `webmail.env` holds the session secret and every setting from the environment, and without it the restored data needs a new configuration. `legacy-proxy.env` holds the keys to the mail logins the proxy keeps; without it everyone signs in again. They are readable by root only; keep the copies as private.

## Moving to another machine

Use the same volume names and mount points on both machines. A fresh install uses one volume named `bulwark-data`. For a backup from a seven-volume Compose install, [set up the same layout](/docs/deployment/installer/from-compose) on the new machine first.

1. Run `sudo bulwark backup create` on the old machine. Stop the old install and keep it stopped while the new one runs.
2. Copy `/etc/bulwark/webmail.env` and the new backup folder under `/var/lib/bulwark/backups/` to the same paths on the new machine. Keep both owned by root and readable only by root.
3. **For IMAP**, also copy `/etc/bulwark/legacy-proxy.env`. With the proxy stopped, copy the contents of `bulwark-legacy-proxy-data` into a volume of the same name on the new machine. Preserve ownership and permissions. This database holds the mail servers and saved logins. The webmail backup leaves it out, and setup stops if the volume is there without the keys in `legacy-proxy.env`.
4. Run the [installer](/docs/deployment/installer) on the new machine. For IMAP, pass `--mail-server other`. The installer keeps the settings in `webmail.env`.
5. Find the copied backup with `sudo bulwark backup list`. Run `sudo bulwark backup restore <id>` with its ID, then check sign-in and the mail server settings.
