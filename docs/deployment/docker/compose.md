---
title: Docker Compose
description: Stalwart, Bulwark and HTTPS from one Compose file, from an empty server to the first inbox.
edition: full
editionNote: "This Compose file runs Bulwark (not Lite) next to Stalwart. Lite has its own container image, described under Static hosting."
---

# Docker Compose

One Compose file brings up a new mail server (Stalwart), the webmail (Bulwark) and Caddy, which gives both of them HTTPS. If you already run Stalwart, use [Docker](/docs/deployment/docker) instead.

You need:

- a server with Docker and the Compose plugin, and ports 25, 80, 443, 465 and 993 open to the internet
- a domain, `example.com` here, whose DNS records you can change
- a computer with SSH access to the server, for the first setup of Stalwart

## 1. DNS records

Point two names at the server, each with an A record and, if the server has IPv6, an AAAA record:

- `mail.example.com` for Stalwart
- `webmail.example.com` for Bulwark

Check both with `nslookup mail.example.com` and `nslookup webmail.example.com`. Caddy only gets certificates once they show the server's address. The records for receiving mail (MX, SPF, DKIM) come with Stalwart's setup.

## 2. The two files

Create a folder with a `docker-compose.yml`:

```yaml
services:
  caddy:
    image: caddy:2
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp" # HTTP/3
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy-data:/data # certificates
    restart: unless-stopped

  stalwart:
    image: stalwartlabs/stalwart:v1.3 # a release line, never latest
    ports:
      - "25:25" # SMTP
      - "465:465" # SMTP submission, implicit TLS
      - "993:993" # IMAP, implicit TLS
      - "127.0.0.1:8080:8080" # only for the first setup
    volumes:
      - stalwart-etc:/etc/stalwart
      - stalwart-data:/var/lib/stalwart
    restart: unless-stopped

  bulwark:
    image: ghcr.io/bulwarkmail/webmail:1 # the 1.x line; :1.26.4 to hold still
    volumes:
      - bulwark-data:/app/data
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://127.0.0.1:3000/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    restart: unless-stopped

volumes:
  caddy-data:
  stalwart-etc:
  stalwart-data:
  bulwark-data:
```

and a `Caddyfile` next to it:

```caddy
mail.example.com {
	reverse_proxy stalwart:8080
}

webmail.example.com {
	reverse_proxy bulwark:3000
}
```

Bulwark's port 3000 isn't published. Only Caddy reaches it, over the Compose network.

<div class="bw-note bw-note-warning"><b>Warning.</b> Keep Stalwart on a release line such as <code>v1.3</code>. With a floating tag like <code>latest</code>, <code>docker compose pull</code> moves the server to whatever Stalwart releases next. Don't start a new server on <code>v1.0</code>: the web admin that Stalwart downloads needs Stalwart 1.2.4 or later. A server that still runs 0.16 stays on <code>v0.16</code>, with Bulwark 1.22.9, until you migrate it: Stalwart 1.0 can't open a 0.16 data store; see <a href="/docs/deployment/updating/stalwart-1-0">Upgrading to Stalwart 1.0</a>.</div>

## 3. Start it

```bash
docker compose up -d
docker compose ps
```

All three services have to be **Up**. After a minute, `https://webmail.example.com` shows Bulwark's setup page with a valid certificate. If the browser warns about the certificate, look at `docker compose logs caddy`: the DNS record or port 80 is usually the reason.

## 4. Set up Stalwart

Stalwart prints a temporary administrator to its log:

```bash
docker compose logs stalwart | grep -A 3 "temporary administrator"
```

Its first setup has to be done on port 8080, which only the server itself can reach. Open a tunnel from your computer and leave it running:

```bash
ssh -L 8080:127.0.0.1:8080 root@mail.example.com
```

1. Open `http://localhost:8080/admin` and sign in as `admin` with the password from the log.
2. Enter `mail.example.com` as the server hostname and `example.com` as the default email domain.
3. Turn **Automatically Obtain TLS Certificate** off. Port 443 belongs to Caddy here, so Stalwart can't get a certificate that way. How it gets one for the mail ports is described below.
4. Go on with **Next**. At **Logging**, choose **Console** in place of **Log file**, or `docker compose logs stalwart` stays empty from here on.
5. Keep the other steps as they are and click **Finish setup**.
6. Write down the administrator's address and password from the last page. Stalwart shows them only once.
7. Restart Stalwart: `docker compose restart stalwart`

Check it: `https://mail.example.com/admin` opens and takes the new administrator. You can close the tunnel now, and remove the `127.0.0.1:8080:8080` line at the next change.

In the web admin:

- **Allow the webmail:** turn on **Permissive CORS policy** under **Settings > Network > HTTP > Security**. Without it nobody can sign in to Bulwark.
- **Add an account:** create one under **Management > Directory > Accounts**, such as `anna@example.com`.
- **Certificate for SMTP and IMAP:** set up Let's Encrypt with the DNS challenge in Stalwart's ACME settings. Mail apps need it; the webmail doesn't.
- **DNS records for mail:** add the MX, SPF, DKIM and DMARC records Stalwart lists for the domain. [Stalwart's documentation](https://stalw.art/docs/install/) has the details.

## 5. Set up Bulwark

```bash
docker compose logs bulwark | grep "Token:"
```

Open `https://webmail.example.com/setup` and paste the token. It lasts an hour. `docker compose restart bulwark` prints the link in the log again. It replaces a missing or expired token and keeps the original expiry otherwise.

1. **Mail server:** choose **Stalwart**, enter `https://mail.example.com` and click **Test**. It has to say **Connected.**
2. **Sign-in:** click **Next**.
3. **Admin password:** choose the password for `https://webmail.example.com/admin`, then **Apply and finish**.

## 6. Sign in

Open `https://webmail.example.com` and sign in as `anna@example.com`. The inbox opens. Send a mail to the address: it shows up without reloading.

Then open Bulwark's admin console, go to **Authentication** and click **Set up with Stalwart** under **OAuth / OpenID Connect**. That registers Bulwark with Stalwart. People with two-factor authentication need it to change their password or app passwords in Bulwark, and single sign-on doesn't work without it. [Register Bulwark with Stalwart](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart) has the details.

## When Bulwark can't reach the mail server

The browser and Bulwark's container both use `https://mail.example.com`. Some home routers don't loop a connection to your own public address back into the network, and then only the container fails. Point the name at the machine Caddy runs on:

```yaml
  bulwark:
    extra_hosts:
      - "mail.example.com:192.168.1.10"
```

Or give the container Stalwart's address inside the network with [`JMAP_INTERNAL_SERVER_URL`](/docs/getting-started/configuration/environment-reference#jmap_internal_server_url-from-122), such as `http://stalwart:8080` (from 1.22). Browsers keep using the public address.

## Configure it from a file

For an install without the wizard, put the settings in an environment file. Download [.env.example](https://github.com/bulwarkmail/webmail/blob/main/.env.example) as `.env.local` next to `docker-compose.yml`, and set `JMAP_SERVER_URL` in it. Add `env_file` to the existing `bulwark` service. Keep its volumes and other settings. Compose refuses to start when the file is missing.

```yaml
    env_file:
      - .env.local
```

- Any nonblank `JMAP_SERVER_URL` skips the wizard, including the placeholder in the example file.
- Set `ADMIN_PASSWORD` for admin password sign-in. With `STALWART_ADMIN_ACCESS=auto` (the default), [eligible mail accounts](/docs/guides/admin/signing-in) can also open the console.
- `HOSTNAME` is the address Bulwark listens on: `0.0.0.0`, or `::` for IPv6. `PORT` is 3000.

## Persistent volumes

One volume at `/app/data` keeps everything Bulwark writes: the admin config, its runtime state, synced user settings, the credentials users save for plugins, the telemetry id, the update-check state and any installed licence.

- `SESSION_SECRET` must be at least 32 characters; generate one with `openssl rand -hex 32`. Leave it out and Bulwark generates one in the state directory.
- Docker fills a new named volume from the image, owned by the app's user (uid 1001). If you bind-mount a host directory instead, make it writable by uid 1001.
- `SETTINGS_DATA_DIR` defaults to `./data/settings` → `/app/data/settings` in the container.
- `ADMIN_CONFIG_DIR` defaults to `./data/admin` → `/app/data/admin`. To make it read-only after setup, mount `bulwark-config:/app/data/admin` before running the wizard and declare `bulwark-config` under the top-level `volumes` key too. Afterwards, add `:ro` and set `ADMIN_CONFIG_READONLY=true`. On an existing install, [copy the config into the new volume first](/docs/deployment/docker#adding-missing-volumes).
- `ADMIN_STATE_DIR` defaults to `/app/data/admin-state` in this example. If you set `ADMIN_CONFIG_DIR`, state moves to its `state` subdirectory unless you set `ADMIN_STATE_DIR` too. Keep state on a writable mount.
- `PLUGIN_SECRETS_DIR` defaults to `/app/data/plugin-secrets` and `VERSION_CHECK_DATA_DIR` to `/app/data/version-check`, both inside the one volume.
- `ADMIN_DATA_DIR` from older installs supplies the config path if `ADMIN_CONFIG_DIR` is unset. Its `state` subdirectory still holds state unless you set one of the split paths.

## Logs

```bash
docker compose logs -f bulwark
docker compose logs -f stalwart
```

## Updating

Use the same Docker account and context that created the Compose project.

1. If you started with an older Compose file, [check the data volumes](/docs/deployment/updating#what-survives-an-upgrade) and back up the volumes and `docker-compose.yml` before recreating containers.
2. Pull the images and recreate the containers only after the pull succeeds:

   ```bash
   docker compose pull && docker compose up -d
   ```

   This moves Bulwark to the newest 1.x and Stalwart to the newest 1.3.x. If `docker compose pull` fails (for example a typo in a pinned tag, a network error or a full disk), the chain stops before `up -d` and the running containers stay up.

3. Check that every service came back up:

   ```bash
   docker compose ps
   ```

   All three services should show **Up** (and `bulwark` healthy). Open the webmail and check sign-in. If startup fails, read `docker compose logs bulwark`, pin the previous image tag in `docker-compose.yml`, restore your pre-update backup if needed and run `docker compose up -d`.

See [Updating](/docs/deployment/updating) for release channels and what survives an update.

## Building from source

To build from source instead of pulling the published image, replace the `image` line:

```yaml
  bulwark:
    build:
      context: ./webmail
      dockerfile: Dockerfile
```
