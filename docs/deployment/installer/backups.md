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

`bulwark backup restore <id>` checks every file of the backup against its manifest first, then stops the webmail, writes the backup into the data volume and starts the webmail again. The webmail is down while it runs, usually a few seconds. The running version stays; to go back to the version before the last update together with its data, use `sudo bulwark rollback --restore-data` instead (see [Rolling back](/docs/deployment/updates#rolling-back)).

A backup restores only into the install it was made for: a backup of another layout or other volumes stops with `no-backup`.

## Copying backups off the machine

The backups live on the same disk as the data, so they protect against a bad update, not against losing the machine. Copy them somewhere else with the tool you already use, for example:

```bash
rsync -a --delete root@webmail.example.com:/var/lib/bulwark/backups/ /srv/backup/bulwark/
```

Restic, Borg or your hoster's snapshots work as well. Copy `/etc/bulwark` too: `webmail.env` holds the session secret and every setting from the environment, and without it the restored data needs a new configuration. `legacy-proxy.env` holds the keys to the mail logins the proxy keeps; without it everyone signs in again. They are readable by root only; keep the copies as private.

To move an install to a new machine, put `webmail.env` into `/etc/bulwark/` and the latest backup folder into `/var/lib/bulwark/backups/` on the new machine, both owned by root, then run the installer and restore the backup with `bulwark backup restore`. The installer keeps an existing `webmail.env` with its secrets. This works for backups of the one `bulwark-data` volume a fresh install has; a backup of an install taken over from Compose with seven volumes only restores into that layout.
