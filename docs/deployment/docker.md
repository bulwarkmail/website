---
title: Docker
description: "Run Bulwark in Docker next to a Stalwart you already have: HTTPS, the setup wizard, the first sign-in, then tags, volumes and health checks."
edition: full
editionNote: "This page runs Bulwark (not Lite) in a container. Lite has its own small container image, described under Static hosting."
---

# Docker

Run Bulwark as one container next to a Stalwart you already have, with HTTPS through Caddy on the same machine.

On a Debian or Ubuntu server of its own, the [installer](/docs/deployment/installer) does all of this with one command and keeps Bulwark up to date. For a new mail server and Bulwark together, use [Docker Compose](/docs/deployment/docker/compose).

You need:

- a machine with Docker, ports 80 and 443 free and open to the internet
- Stalwart 1.0.3 or newer at an HTTPS address people can reach. The example uses `https://mail.example.com`
- a second name for the webmail, `webmail.example.com` in the example

## 1. Point the name at this machine

Add an A record for `webmail.example.com` with the machine's IPv4 address, and an AAAA record if it has IPv6. Check it from any computer:

```bash
nslookup webmail.example.com
```

It has to show your machine's address before you go on, or Caddy gets no certificate.

## 2. Start Bulwark

```bash
docker run -d --name bulwark --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v bulwark-data:/app/data \
  ghcr.io/bulwarkmail/webmail:1
```

`127.0.0.1` in front of the port keeps Bulwark reachable from this machine only, so nobody gets past the HTTPS proxy. The volume holds everything Bulwark writes. Check that it runs:

```bash
curl http://127.0.0.1:3000/api/health
```

The answer is `{"status":"healthy"}` with the time.

## 3. Put HTTPS in front

Install [Caddy](https://caddyserver.com/docs/install) on the same machine and write this to `/etc/caddy/Caddyfile`:

```caddy
webmail.example.com {
	reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo systemctl reload caddy
```

Caddy gets the certificate by itself, which can take a minute. Open `https://webmail.example.com`: Bulwark's setup page asks for a token. If you already run nginx or Traefik, or your proxy is a container, take the matching example from [Reverse proxy](/docs/deployment/docker/reverse-proxy).

## 4. Allow the webmail in Stalwart

The browser loads mail straight from `mail.example.com`, so Stalwart has to allow the webmail's address. In Stalwart's web admin, open **Settings > Network > HTTP > Security** and turn on **Permissive CORS policy**. Then check it:

```bash
curl -sI -H 'Origin: https://webmail.example.com' https://mail.example.com/.well-known/jmap | grep -i access-control-allow-origin
```

It has to print `access-control-allow-origin: *`. If it prints nothing, reload Stalwart's settings or restart it. [Stalwart setup](/docs/getting-started/stalwart-setup) has the command-line way.

## 5. Run the setup wizard

```bash
docker logs bulwark
```

Look for **SETUP REQUIRED**. Open `https://webmail.example.com/setup` and paste the token from there, or use the printed link with `https://webmail.example.com` in place of `http://<host>:3000`. The token lasts an hour. `docker restart bulwark` prints the link in the log again. It replaces a missing or expired token and keeps the original expiry otherwise.

1. **Mail server:** choose **Stalwart**, enter `https://mail.example.com` and click **Test**. It has to say **Connected.**
2. **Sign-in:** click **Next**. You can add single sign-on later.
3. **Admin password:** choose the password for `https://webmail.example.com/admin`, then **Apply and finish**.

## 6. Sign in

Open `https://webmail.example.com` and sign in with a Stalwart address and its password. The inbox opens, and a test mail to that address shows up without reloading.

If something else happens, [Troubleshooting](/docs/guides/troubleshooting) goes by the message on the screen.

## Images and tags

The images are on GitHub Container Registry only, for `linux/amd64` and `linux/arm64`. There are two packages:

| Image                                           | Channel | Built from                                          |
| ----------------------------------------------- | ------- | --------------------------------------------------- |
| `ghcr.io/bulwarkmail/webmail:latest`            | Stable  | newest stable release                              |
| `ghcr.io/bulwarkmail/webmail:1.26.2`, `:1.26`, `:1` | Version | one release, or a moving minor or major tag |
| `ghcr.io/bulwarkmail/webmail:1.22.6`, `:1.22` | For older Stalwart | the last release for Stalwart 0.16.6 or later and 1.0.0 to 1.0.2, see [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0) |
| `ghcr.io/bulwarkmail/webmail-beta:latest`       | Beta    | every push to `main`, for testing                   |

Every release tag also has an `-always` variant (for example `1.26.2-always` or `latest-always`), built with `NEXT_PUBLIC_LOCALE_PREFIX=always` so every URL carries the locale. The old `webmail:dev` tag is no longer built; don't use it.

### Which tag to run

- `:1` takes every 1.x release, fixes and features, and never a 2.0 with breaking changes. The examples use it.
- `:latest` follows the newest stable release, a 2.0 included.
- `:1.26` stays on 1.26 until you change the tag.
- `:1.26.2` selects one release. Pin the image by digest if you need identical contents even after a rebuild. Watch the [releases](/changelog) for security fixes.

Bulwark (not Lite) shows a notice in the admin console when a newer release is out, whatever tag you run.

## Configure it from the environment

To set Bulwark up without the wizard, give it the mail server's address in the environment. Set `ADMIN_PASSWORD` if you want to sign in to the admin console with a password. With the default `STALWART_ADMIN_ACCESS=auto`, [eligible mail accounts](/docs/guides/admin/signing-in) can open it without that password.

```bash
docker run -d --name bulwark --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v bulwark-data:/app/data \
  -e JMAP_SERVER_URL=https://mail.example.com \
  -e ADMIN_PASSWORD=your-strong-admin-password \
  ghcr.io/bulwarkmail/webmail:1
```

- Bulwark reads the environment when it starts, so a change needs a new container and no rebuild. The [environment reference](/docs/getting-started/configuration/environment-reference) lists every variable.
- `-e HOSTNAME=::` makes Bulwark listen on IPv6 as well.

To mount the config read-only after the wizard, give `/app/data/admin` a volume of its own before setup. On an existing install, [copy the config into the new volume first](#adding-missing-volumes). Set `ADMIN_CONFIG_READONLY=true` as well, so the app refuses config writes with a clear message. A read-only config can't hold new plugin signing keys: if you install plugins, set `PLUGIN_SIGNING_PQ_KEY_FILE` (see [Plugin signing](/docs/guides/plugin-signing)). The wizard's "Lock the configuration after setup" box only leaves a `.config-locked` reminder file; it doesn't lock anything by itself.

## Build the image yourself

```bash
git clone --branch 1.26.2 https://github.com/bulwarkmail/webmail.git
cd webmail
docker build -t bulwark .
docker run -d --name bulwark --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v bulwark-data:/app/data \
  -e JMAP_SERVER_URL=https://mail.example.com \
  bulwark
```

Building the image needs about 6 GB of free memory; an 8 GB machine is enough. The build gives `next build` a 4 GB heap. Change it with `--build-arg BUILD_HEAP_MB=<MB>`, for example `docker build --build-arg BUILD_HEAP_MB=5120 .`. Below about 3 GB the build runs out of heap.

## Persistent volumes

Bulwark writes everything under `/app/data`, in the directories below. Mount `/app/data` as one volume to keep all of them when you recreate the container. Docker fills a new named volume from the image, owned by the app's user (uid 1001). A bind mount to a host directory has to be writable by uid 1001.

### Adding missing volumes

Check the mounts with `docker inspect --format '{{json .Mounts}}' bulwark`, using your container's name. If some or all of `/app/data` lives only inside the container, **copy it before you recreate the container**. A new volume starts with the image's empty directories.

1. Stop the container without removing it. Keep the existing volumes and back them up.
2. Copy `/app/data` to an empty directory on the host. For example, `sudo docker cp -a bulwark:/app/data/. ./bulwark-backup/` copies hidden files too. Check the copy before going on.
3. If you had no mounts, put the contents of the copy in a volume for `/app/data`. If you already mount individual directories, add only the missing volumes. Fill each one from its matching directory in the copy. Keep the file owners and permissions.
4. Recreate the container with the new mounts and the same environment. Check that the admin configuration, plugins and user settings are still there before you update.

### Settings sync (`SETTINGS_DATA_DIR`)

Encrypted per-account user preferences. Required only when `SETTINGS_SYNC_ENABLED=true`. Default: `./data/settings` → `/app/data/settings` in the container.

### Admin config (`ADMIN_CONFIG_DIR`)

What the setup wizard and the admin console write: `config.json`, `policy.json`, `admin.json` (passwordHash only), `plugin-config/`, `plugins/`, `themes/`, and uploaded branding assets. Default: `./data/admin` → `/app/data/admin` in the container.

After the setup wizard you can mount this directory **read-only**. It then needs a volume of its own on top of the `/app/data` one (see the example below). Set `ADMIN_CONFIG_READONLY=true` as well.

### Admin runtime state (`ADMIN_STATE_DIR`)

Files that must always stay writable: `admin-state.json` (login timestamps), `audit.log`, the bootstrap setup token, and the session secret Bulwark generates when `SESSION_SECRET` isn't set. Default: `./data/admin-state` → `/app/data/admin-state` in the container.

### Plugin credentials (`PLUGIN_SECRETS_DIR`)

The encrypted credentials users save when they connect a plugin to an outside account. Default: next to the settings directory, `/app/data/plugin-secrets` in the container. Lose it and every user has to connect those accounts again.

### Update check (`VERSION_CHECK_DATA_DIR`)

The result of the last [update check](/docs/deployment/updating#the-in-app-update-notice). Default: `/app/data/version-check`. Safe to lose.

### Licence (`LICENSE_DATA_DIR`)

An installed [licence](/docs/guides/licensing) and its sync state. Default: `/app/data/license`. Empty without a licence. Lose it and the licence has to be installed again.

### Telemetry state (`TELEMETRY_DATA_DIR`)

Random `instance_id`, admin consent choice, HMAC'd login fingerprints. Default: `./data/telemetry` → `/app/data/telemetry`. Mount this so the consent and instance id survive image upgrades. The heartbeat is off until an admin opts in; `BULWARK_TELEMETRY=off` locks it off and greys out the toggle.

### Legacy single-volume installs (`ADMIN_DATA_DIR`)

Installs from before 1.6.4 used one `ADMIN_DATA_DIR` volume for both config and state. It still supplies the config path if `ADMIN_CONFIG_DIR` is unset. State goes in `ADMIN_STATE_DIR` if set, otherwise under `state` in the explicitly configured admin directory. If you set `ADMIN_CONFIG_DIR` and mount it read-only, set a separate writable `ADMIN_STATE_DIR` too.

### Example

```yaml
bulwark:
  image: ghcr.io/bulwarkmail/webmail:1
  environment:
    JMAP_SERVER_URL: https://mail.example.com
    SESSION_SECRET: replace-with-64-hex-chars # openssl rand -hex 32
    SETTINGS_SYNC_ENABLED: "true"
    ADMIN_PASSWORD: your-strong-admin-password
    EXTENSION_DIRECTORY_URL: https://extensions.bulwarkmail.org
  volumes:
    - bulwark-data:/app/data
    # Only if you want to mount the admin config read-only after setup:
    # - bulwark-config:/app/data/admin       # rw during setup
    # - bulwark-config:/app/data/admin:ro    # ro after setup
```

`SESSION_SECRET` must be at least 32 characters; generate one with `openssl rand -hex 32`. Leave it out and Bulwark generates one in the state directory.

## Reverse proxy

Any proxy works that forwards `Host`, `X-Forwarded-For` and `X-Forwarded-Proto`. [Reverse proxy](/docs/deployment/docker/reverse-proxy) has nginx, Traefik, a proxy in a container and Bulwark under a path such as `/webmail`.

## Health check

`/api/health` answers liveness probes for Docker and orchestrators with `{"status":"healthy"}`. Signed-in users and admins can add `?detailed=true` to get uptime, version and heap usage measured against V8's own limit; the status turns `degraded` from 85 % of that limit. If the handler itself fails, it answers `unhealthy` with a 503. Look at the heap figure first when a container is OOM-killed.

`/api/ready` is the readiness check: 200 once the instance can serve, 503 while it is still starting or, with [several instances](/docs/deployment/multi-instance), while it can't reach the shared store. A single instance answers 200 as soon as it is up.

When `config.json`, `policy.json` or `admin.json` in the admin config directory exists but can't be read, because of its permissions or because it isn't valid JSON, `/api/ready` answers 503 with the state `config-unreadable`, and every page answers 503 too. The container's log names the file and the reason. Once the file can be read, Bulwark starts serving within a few seconds, without a restart.

## Updating

First check that [all the data is on volumes](#adding-missing-volumes).

- For the image in step 2, run `docker pull ghcr.io/bulwarkmail/webmail:1`. Pull the tag you plan to run. If you pinned a version or digest, update it in the pull and run commands.
- If you built the image yourself, [switch to the new release tag](/docs/deployment/manual#updating) and rebuild with `docker build -t bulwark .` and the same build arguments.

Once the image is ready, run `docker stop bulwark && docker rm bulwark`. Repeat your original `docker run` command with the same image name, volumes, ports and environment.

[Updating](/docs/deployment/updating) covers release channels and what survives. For automatic updates of the published image, [move the install to the installer](/docs/deployment/installer/from-compose).
