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
| `ghcr.io/bulwarkmail/webmail:1.26.3`, `:1.26`, `:1` | Version | one release, or a moving minor or major tag |
| `ghcr.io/bulwarkmail/webmail:1.22.8`, `:1.22` | For older Stalwart | the security release for Stalwart 0.16.6 or later and 1.0.0 to 1.0.2 |
| `ghcr.io/bulwarkmail/webmail-beta:latest`       | Beta    | every push to `main`                                |

Use `:latest` for the newest stable release. `:1` follows the 1.x line and `:1.26` takes new patches in 1.26. To stay on one release, use its exact tag, such as `:1.26.3`. Pin the digest if you need identical image contents even after a rebuild.

The beta image follows `main`. Every release tag also has an `-always` variant (for example `1.26.3-always`) built with `NEXT_PUBLIC_LOCALE_PREFIX=always`. The old `webmail:dev` tag is no longer built.

Each GitHub release also carries the standalone Node.js tarballs (`bulwark-standalone-<version>-linux-amd64.tar.gz`, `-arm64`) and, from 1.11 on, the [Bulwark Lite](/docs/deployment/static) zips `bulwark-lite-<version>.zip` and `bulwark-lite-stalwart.zip`. Every file has a `.sha256` next to it and a build provenance attestation:

```bash
gh attestation verify <file> --repo bulwarkmail/webmail
```

Lite has no update channel of its own: download the new zip, keep your `config.json`, and re-upload. A Lite install hosted by Stalwart updates when Stalwart downloads `bulwark-lite-stalwart.zip` again, see [Install on Stalwart](/docs/deployment/stalwart-app#updating).

## Upgrading

Before a Docker or Compose update, [check the volumes](#what-survives-an-upgrade) and back up your data volumes and configuration files. Recreating the container discards any data stored only inside it.

**Docker Compose**

Use the same Docker account and context that created the Compose project. If you pinned a version or digest, change it in `docker-compose.yml` first.

1. Pull the new images and recreate containers only if the pull succeeds:

   ```bash
   docker compose pull && docker compose up -d
   ```

   You should see the updated images pulled and the containers recreated. If `docker compose pull` fails (for example a typo in a pinned tag, a network error or a full disk), the chain stops before `up -d` and the running containers stay up.

2. Check that every service is running:

   ```bash
   docker compose ps
   ```

   All services should show **Up**, and Bulwark's service (`webmail` in the repository's Compose file) also `healthy`. Check sign-in and admin settings. If startup fails, inspect `docker compose logs`, pin the previous tag in `docker-compose.yml`, restore your pre-update backup if needed and run `docker compose up -d`.

**Plain Docker**

[Pull your chosen tag or rebuild your own image](/docs/deployment/docker#updating), stop and rename the old container instead of removing it, then start the replacement with its verified volumes and original environment.

**Manual install**

Follow [Updating a manual install](/docs/deployment/manual#updating). Build the new tag in a fresh checkout beside `/opt/bulwark`, copy `.env.local` and (for systemd) the static files there, and swap directories only after the build succeeds.

Keep `.env.local` across upgrades. Most settings take effect at runtime. If you build your own images, check the [build settings](/docs/getting-started/configuration/environment-reference) for the base path, locales and push relay. Use the same `BULWARK_BUILD_SEED` for all platforms of a build and change it for the next one.

## Moving to Stalwart 1.0

Bulwark releases after 1.22 need Stalwart 1.0.3 or newer. On an older server they stop at sign-in and say why. While the server runs Stalwart 0.16 (0.16.6 or later) or 1.0.0 to 1.0.2, run Bulwark **1.22.8**, with the Docker tag `1.22.8` or `1.22`. It is 1.22.2 with security fixes, so update to it from any earlier 1.22. The admin console goes on offering the current release; leave that update until the server runs Stalwart 1.0.3.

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

Without the config volume, Bulwark starts as a fresh install. The wizard runs again unless you set `JMAP_SERVER_URL` or enable demo mode. With no saved admin password, supply `ADMIN_PASSWORD` for password sign-in. By default, [eligible mail accounts](/docs/guides/admin/signing-in) can still open the console. Losing the settings volume resets user preferences. Mail stays on the mail server.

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

- **Valkey or Redis with RDB**: run `BGSAVE` and wait for it to finish successfully (confirm with `LASTSAVE` or the store log) before copying the snapshot to a new file or directory.
- **Valkey or Redis with AOF**: take a consistent snapshot of the entire persistence volume.
- **Managed service**: take a snapshot in its console.
- **Going back to one instance**: follow [Going back to one instance](/docs/deployment/multi-instance#going-back-to-one-instance). Run `SHARED_STORE_EXPORT=1` as a one-off job with automatic restarts disabled into an empty, writable volume, check for `Export from the shared store done` and a successful exit, remove `REDIS_URL`, `REDIS_URL_FILE` and `SHARED_STORE_EXPORT`, and keep the shared store intact until you can read saved settings and plugin credentials.

Rolling updates work: replace replicas one at a time. While two versions run side by side a page may need a reload.

## Downgrading

Back up all data volumes before upgrading. To downgrade, pin the earlier tag and restart. Config files are read forwards and backwards for anything within a minor series, but a downgrade across a release that changed the config or data layout may leave keys the older build ignores or cannot read; restore the matching pre-upgrade backup before starting the older version.

## Related pages

- [Docker deployment](/docs/deployment/docker)
- [Manual deployment](/docs/deployment/manual)
- [Admin console](/docs/guides/admin)
