---
title: Updating
description: Release channels, how to upgrade a Docker, Compose or manual install, notes for particular releases, and how the update notice works.
order: 10
edition: both
---

# Updating

An install made with the [installer](/docs/deployment/installer) updates itself: [Automatic updates](/docs/deployment/updates) describes how, and the settings. This page covers every other install, and the notes for particular releases, which apply to both.

## Release channels

Two GHCR packages, built for `linux/amd64` and `linux/arm64` on native runners:

| Image                                           | Channel | Built from                                          |
| ----------------------------------------------- | ------- | --------------------------------------------------- |
| `ghcr.io/bulwarkmail/webmail:latest`            | Stable  | each published release                              |
| `ghcr.io/bulwarkmail/webmail:1.19.1`, `:1.19`, `:1` | Pinned  | one release, or the newest release of a minor or major line |
| `ghcr.io/bulwarkmail/webmail-beta:latest`       | Beta    | every push to `main`                                |

Run `:latest` unless you have a reason not to. Pin `:1.19.1` (or `:1.19`) when you need reproducible deploys. Use `ghcr.io/bulwarkmail/webmail-beta:latest` only where breakage is acceptable; it moves with every push to `main`. Every release tag also has an `-always` variant (for example `1.19.1-always`) built with `NEXT_PUBLIC_LOCALE_PREFIX=always`. The old `webmail:dev` tag is no longer built.

Each GitHub release also carries the standalone Node.js tarballs (`bulwark-standalone-<version>-linux-amd64.tar.gz`, `-arm64`) and, from 1.11 on, the [Bulwark Lite](/docs/deployment/static) zips `bulwark-lite-<version>.zip` and `bulwark-lite-stalwart.zip`. Every file has a `.sha256` next to it and a build provenance attestation: `gh attestation verify <file> --repo bulwarkmail/webmail`. Lite has no update channel of its own: download the new zip, keep your `config.json`, and re-upload. A Lite install hosted by Stalwart updates when Stalwart downloads `bulwark-lite-stalwart.zip` again, see [Install on Stalwart](/docs/deployment/stalwart-app#updating).

## Upgrading

**Docker Compose:**

```bash
docker compose pull
docker compose up -d
```

**Plain Docker:**

```bash
docker pull ghcr.io/bulwarkmail/webmail:latest
docker rm -f bulwark
# then re-run your original `docker run` command
```

**Manual install:**

```bash
cd /opt/bulwark
git pull origin main
npm install
npm run build
pm2 restart bulwark      # or: sudo systemctl restart bulwark
```

Bulwark reads its configuration at runtime, so an upgrade never requires rewriting `.env.local`, and changing a setting needs no rebuild. The one exception is the handful of build-time variables (`NEXT_PUBLIC_BASE_PATH`, `NEXT_PUBLIC_LOCALE_PREFIX`, `NEXT_PUBLIC_DEFAULT_LOCALE`, `NEXT_PUBLIC_PUSH_RELAY_URL`), which need a rebuild if you change them. The Docker build takes the first three as `--build-arg`; for a different push relay, add it under **Features and settings > Push relays** in the admin console instead.

## Moving to Stalwart 1.0

Bulwark releases after 1.22 need Stalwart 1.0.3 or newer. On an older server they stop at sign-in and say why. Bulwark 1.22 is the last release that works with Stalwart 0.16 and with Stalwart 1.0.0 to 1.0.2: keep it while the server moves, click **Set up with Stalwart** under **OAuth / OpenID Connect** on the admin **Authentication** page once the server runs 1.0.3 or newer, then update Bulwark. [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0) has the order, the settings and the differences.

## Plugin signatures (1.23)

Plugins installed with Bulwark 1.10.0 to 1.14.2 that were never loaded since have no signature yet. With the signing keys in the admin config dir or the shared store, the first start of this version signs them once. With `PLUGIN_SIGNING_KEY_FILE` or `PLUGIN_SIGNING_PQ_KEY_FILE`, nothing is signed automatically. Every installed plugin then stays refused until an admin signs it on the Plugins page or installs it again. Read each row before you sign it: it says what the plugin is now, with its permissions in words, and what its signature files show.

The button that signs several plugins at once takes only plugins with no permission to read, send or change data: they only show something. Use it only right after the upgrade to this version. At any other time, a plugin without signatures may have been changed by someone who can write the server's files. Sign every other plugin on its own, such as one that reads mail, contacts, calendars, files or settings, counts mail in inbox tabs, or opens the composer. After that, Bulwark signs plugins only when they are installed, updated or rolled back, and browsers refuse any plugin without a valid signature.

A key change signs plugins automatically only in one case: keys Bulwark keeps itself and a new hybrid key. The next start then signs every plugin whose Ed25519 signature still verifies, as the registry lists it at that moment, so check the Plugins page before you rotate. A new Ed25519 key, or keys from `*_FILE` variables, sign nothing: sign each plugin on its own. [Rotating the keys](/docs/guides/plugin-signing#rotating-the-keys) has the steps.

A plugin installed with 1.14.2 or earlier whose package listed its permissions as text instead of a list shows "its registry entry is damaged" on the Plugins page, and browsers stop it. Install it again.

Browsers now check at every start that a plugin's permissions, tier and reach are what its signature says. A plugin whose registry entry was changed without signing it again stops in every browser, with its data kept, until the entry matches its signature or the plugin is installed again.

With `ADMIN_CONFIG_READONLY`, Bulwark can't write signatures. Plugins from 1.10.0 to 1.14.2 then stay refused until you start once with a writable config, or install them again with a writable config.

Versions kept for rollback from before this release have no signatures and can't be restored; install the version you want instead.

During a rolling update with several instances, plugins installed on an instance of the old version are refused once the update is done; install them again. Privileged plugins on a separate plugin origin may not start until every instance runs the new version; after 20 seconds they show "reload the page once the update is done".

[Plugin signing](/docs/guides/plugin-signing) describes the keys and the Plugins page.

## Translation (1.24)

Bulwark 1.24 no longer sends message text to the public MyMemory service. Plugins translate only through your own LibreTranslate at `LIBRETRANSLATE_URL`. A server that relied on the old default, with no `LIBRETRANSLATE_URL` set, has no translation after the update: the Translate plugin tells users to ask their administrator. To keep translating, run a LibreTranslate and set `LIBRETRANSLATE_URL` (and `LIBRETRANSLATE_API_KEY` when it needs one). `TRANSLATION_PROVIDER=mymemory` now turns translation off; remove it. See [`TRANSLATION_PROVIDER`](/docs/getting-started/configuration/environment-reference#translation_provider).

## Plugins (1.24)

- Turning a plugin off keeps every user's data and connected accounts; removing it deletes the accounts all users connected for it at once. See [Lifecycle](/docs/guides/plugins#lifecycle).
- A device wipe now removes every plugin from that browser. Plugins you installed come back at the next sign-in.
- The official plugins need Bulwark 1.24 in their new versions. Update Bulwark first, then the plugins from the marketplace.

## Update to 1.25

Docker, Kubernetes and Node.js installs update to 1.25 the way they did before. To get updates that install by themselves from then on, [move a Compose install to the installer](/docs/deployment/installer/from-compose).

- Settings that `policy.json` locks or hides are now locked or hidden on every row in Settings. Before, some rows stayed editable until the next policy load put the value back.
- When `config.json`, `policy.json` or `admin.json` exists but can't be read, Bulwark answers 503 and names the file in the container's log. Before, it started with the defaults and showed the setup wizard.
- The message details show Stalwart's spam score only when you turn on **Show Stalwart's spam score** in the admin console or set [`STALWART_SPAM_HEADERS=true`](/docs/getting-started/configuration/environment-reference#stalwart_spam_headers).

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

An install that mounts only some of these directories loses the others when the container is recreated. Older examples in these docs, and the repository's `docker-compose.yml`, mount four volumes and leave out the plugin credentials; add a volume for `/app/data/plugin-secrets`, or move to the one `/app/data` volume.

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

The check is separate from the [anonymous usage heartbeat](/docs/features/telemetry), which is off unless you turn it on.

## Backing up the shared store

With [several instances](/docs/deployment/multi-instance), everything the data volume held lives in the shared store instead, so back that up before an upgrade:

- Valkey or Redis with AOF or RDB: copy the persistence files from its data directory (`BGSAVE` first for an RDB snapshot), or snapshot its volume.
- A managed service: take a snapshot in its console.
- Or start one instance with `REDIS_URL` and `SHARED_STORE_EXPORT=1` on an empty volume: it writes everything into the usual file layout and exits. That copy also starts a single instance if you ever need one.

Rolling updates work: replace replicas one at a time. While two versions run side by side a page may need a reload.

## Downgrading

Pin the earlier tag and restart. Config files are read forwards and backwards for anything within a minor series, but a downgrade across a release that changed the config layout may leave keys the older build ignores. Take a copy of the config volume before a major upgrade.

## Related pages

- [Docker deployment](/docs/deployment/docker)
- [Manual deployment](/docs/deployment/manual)
- [Admin console](/docs/guides/admin)
