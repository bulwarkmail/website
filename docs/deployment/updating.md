---
title: Updating by hand
description: Release channels, how to upgrade a Docker, Compose or manual install, notes for particular releases, and how the update notice works.
edition: both
---

# Updating by hand

An install made with the [installer](/docs/deployment/installer) updates itself: [Automatic updates](/docs/deployment/updates) describes how, and the settings. This page covers every other install. What to know before particular releases is in [Notes for 1.23 to 1.25](/docs/deployment/updating/release-notes), for both.

## Release channels

Two GHCR packages, built for `linux/amd64` and `linux/arm64` on native runners:

| Image                                           | Channel | Built from                                          |
| ----------------------------------------------- | ------- | --------------------------------------------------- |
| `ghcr.io/bulwarkmail/webmail:latest`            | Stable  | newest stable release                              |
| `ghcr.io/bulwarkmail/webmail:1.26.2`, `:1.26`, `:1` | Version | one release, or a moving minor or major tag |
| `ghcr.io/bulwarkmail/webmail:1.22.6`, `:1.22` | For older Stalwart | the security release for Stalwart 0.16.6 or later and 1.0.0 to 1.0.2 |
| `ghcr.io/bulwarkmail/webmail-beta:latest`       | Beta    | every push to `main`                                |

Use `:latest` for the newest stable release. `:1` follows the 1.x line and `:1.26` takes new patches in 1.26. To stay on one release, use its exact tag, such as `:1.26.2`. Pin the digest if you need identical image contents even after a rebuild.

The beta image follows `main`. Every release tag also has an `-always` variant (for example `1.26.2-always`) built with `NEXT_PUBLIC_LOCALE_PREFIX=always`. The old `webmail:dev` tag is no longer built.

Each GitHub release also carries the standalone Node.js tarballs (`bulwark-standalone-<version>-linux-amd64.tar.gz`, `-arm64`) and, from 1.11 on, the [Bulwark Lite](/docs/deployment/static) zips `bulwark-lite-<version>.zip` and `bulwark-lite-stalwart.zip`. Every file has a `.sha256` next to it and a build provenance attestation: `gh attestation verify <file> --repo bulwarkmail/webmail`. Lite has no update channel of its own: download the new zip, keep your `config.json`, and re-upload. A Lite install hosted by Stalwart updates when Stalwart downloads `bulwark-lite-stalwart.zip` again, see [Install on Stalwart](/docs/deployment/stalwart-app#updating).

## Upgrading

Before a Docker or Compose update, [check the volumes](#what-survives-an-upgrade). Recreating the container discards any data stored only inside it.

**Docker Compose**

If you pinned a version or digest, change it in the Compose file first.

```bash
docker compose pull
docker compose up -d
```

**Plain Docker**

[Pull your chosen tag or rebuild your own image](/docs/deployment/docker#updating), then recreate the container with its original volumes and environment.

**Manual install**

Follow [Updating a manual install](/docs/deployment/manual#updating). If you run the standalone server with systemd, copy the static files after each build and before restarting.

Bulwark reads its configuration at runtime, so an upgrade never requires rewriting `.env.local`, and changing a setting needs no rebuild. The one exception is the handful of build-time variables (`NEXT_PUBLIC_BASE_PATH`, `NEXT_PUBLIC_LOCALE_PREFIX`, `NEXT_PUBLIC_DEFAULT_LOCALE`, `NEXT_PUBLIC_PUSH_RELAY_URL`), which need a rebuild if you change them. The Docker build takes the first three as `--build-arg`; for a different push relay, add it under **Features and settings > Push relays** in the admin console instead.

## Moving to Stalwart 1.0

Bulwark releases after 1.22 need Stalwart 1.0.3 or newer. On an older server they stop at sign-in and say why. While the server runs Stalwart 0.16 (0.16.6 or later) or 1.0.0 to 1.0.2, run Bulwark **1.22.6**, with the Docker tag `1.22.6` or `1.22`. It is 1.22.2 with security fixes, so update to it from any earlier 1.22. The admin console goes on offering the current release; leave that update until the server runs Stalwart 1.0.3.

For the move, click **Set up with Stalwart** under **OAuth / OpenID Connect** on the admin **Authentication** page once the server runs 1.0.3 or newer, then update Bulwark. [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0) has the order, the settings and the differences.

## What survives an upgrade

Only what you mounted. Everything Bulwark writes lives under `/app/data`, split into directories so they can be given different treatment. Mounting `/app/data` as one volume (`-v bulwark-data:/app/data`) keeps all of them. Docker fills a new named volume from the image, owned by the app's user (uid 1001); a bind-mounted host directory has to be writable by uid 1001.

| Directory            | Variable             | Holds                                              |
| -------------------- | -------------------- | -------------------------------------------------- |
| `/app/data/admin`       | `ADMIN_CONFIG_DIR`   | Wizard and admin console config, plugins, themes, branding |
| `/app/data/admin-state` | `ADMIN_STATE_DIR`    | Audit log, login timestamps, setup token, generated session secret |
| `/app/data/settings`    | `SETTINGS_DATA_DIR`  | Encrypted per-account user settings                |
| `/app/data/plugin-secrets` | `PLUGIN_SECRETS_DIR` | Credentials users saved for plugins, encrypted |
| `/app/data/telemetry`   | `TELEMETRY_DATA_DIR` | Instance id and telemetry consent                  |
| `/app/data/version-check` | `VERSION_CHECK_DATA_DIR` | Last update check (safe to lose)            |
| `/app/data/license`     | `LICENSE_DATA_DIR`   | An installed licence and its sync state            |

The repository's `docker-compose.yml` mounts all seven directories. Older four-volume examples leave out `plugin-secrets`, `version-check` and `license`. Keep the existing volumes and [copy the missing directories into new volumes](/docs/deployment/docker#adding-missing-volumes) before recreating the container. If you switch to one volume, copy all seven directories into it first.

Lose the config volume and Bulwark starts as a fresh install: the setup wizard runs again (the token is in the log), or, with `JMAP_SERVER_URL` set, the admin console stays off until `ADMIN_PASSWORD` is set. Lose the settings volume and users get defaults back. Neither loses mail, because Bulwark stores no mail.

## The in-app update notice

Bulwark checks for a newer release 30 seconds after it starts and then every hour, and logs the result. When one exists, the admin entry in the navigation gets an amber dot, and the admin console's **Updates** page shows the details. The login page shows neither the version nor the notice.

The feed can mark a release as a security fix. When the running build is older than a release marked that way, or no longer supported, the dot turns red, so an operator can tell a routine update from one that should happen today. The Updates page names the advisory; visitors who aren't signed in learn nothing about the version or a pending update. Every release that fixed a published advisory is marked (1.4.10, 1.4.11, 1.9.0, 1.9.2, 1.10.0 and 1.16.0 so far). Fixes without a published advisory can still come with a plain notice, so read the release notes too and check the [repository's security advisories](https://github.com/bulwarkmail/webmail/security/advisories). [Security fixes and updates](/docs/deployment/security-updates) says how to hear about them.

Turn it off if you'd rather manage upgrades entirely from outside:

```env
BULWARK_UPDATE_CHECK=off
```

Or point it at your own feed, which is the better option on an air-gapped deployment:

```env
BULWARK_UPDATE_CHECK_URL=https://updates.example.com/bulwark.json
```

An empty value for that variable disables the check as well. State is kept in `VERSION_CHECK_DATA_DIR` (default `./data/version-check`).

The check is separate from the [anonymous usage heartbeat](/docs/legal/privacy/telemetry), which is off unless you turn it on.

## Backing up the shared store

With [several instances](/docs/deployment/multi-instance), keep the environment and secret files, including the original session secret. If `ADMIN_CONFIG_READONLY=true`, back up the mounted admin directory separately, including plugins, themes and branding. Back up the shared store before an upgrade.

- Valkey or Redis with AOF or RDB: copy the persistence files from its data directory (`BGSAVE` first for an RDB snapshot), or snapshot its volume.
- A managed service: take a snapshot in its console.
- To [go back to one instance](/docs/deployment/multi-instance#going-back-to-one-instance), export the stored data to an empty, writable volume with `SHARED_STORE_EXPORT=1`. Before starting from it, remove `REDIS_URL`, `REDIS_URL_FILE` and `SHARED_STORE_EXPORT` and restore your original settings and mounts.

Rolling updates work: replace replicas one at a time. While two versions run side by side a page may need a reload.

## Downgrading

Pin the earlier tag and restart. Config files are read forwards and backwards for anything within a minor series, but a downgrade across a release that changed the config layout may leave keys the older build ignores. Take a copy of the config volume before a major upgrade.

## Related pages

- [Docker deployment](/docs/deployment/docker)
- [Manual deployment](/docs/deployment/manual)
- [Admin console](/docs/guides/admin)
