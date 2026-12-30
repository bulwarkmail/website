---
title: Manual deployment
description: Deploy Bulwark manually on a server.
edition: full
editionNote: "This page installs Bulwark (not Lite) on Node.js without Docker. Lite needs no Node process; see Static hosting."
---

# Manual deployment

Deploy Bulwark directly on a Linux server without Docker.

There are two ways to get the build: clone and build it yourself as below, or download the prebuilt standalone tarball attached to every [release](https://github.com/bulwarkmail/webmail/releases) (`bulwark-standalone-<version>-linux-amd64.tar.gz` or `-arm64`). The tarball unpacks with `server.js` at its top and the static files already copied in. For a new installation only (stop if `/opt/bulwark` already exists; substitute your downloaded filename and leave out `sudo` if you are already root):

```bash
test -f bulwark-standalone-1.26.3-linux-amd64.tar.gz &&
  test ! -e /opt/bulwark &&
  sudo mkdir /opt/bulwark &&
  sudo tar -xzf bulwark-standalone-1.26.3-linux-amd64.tar.gz --strip-components=1 -C /opt/bulwark
```

You should see `/opt/bulwark/server.js` once it finishes. If `tar` fails partway (for example because the disk filled up), remove the incomplete `/opt/bulwark` before retrying. With the tarball, skip step 1 and use `ExecStart=/usr/bin/node /opt/bulwark/server.js` in the service file.

## Prerequisites

- Node.js 22.23.4, 24.22.1 or 26.15.1, or a later release of one of these lines. Older ones have security holes that reach Bulwark, and Node.js 20 gets no fix. The Docker image brings its own Node.js
- A process manager, PM2 or systemd
- A reverse proxy: Nginx, Caddy, or whatever you already run

## Steps

### 1. Clone and build

For a new installation only, run the following as your build user (leave out `sudo` if you are already root). Stop if `/opt/bulwark` already exists. Use a release tag for a stable install; the systemd unit below expects the checkout at `/opt/bulwark`.

```bash
sudo mkdir /opt/bulwark &&
  sudo chown "$(id -u):$(id -g)" /opt/bulwark &&
  git clone --branch 1.26.3 https://github.com/bulwarkmail/webmail.git /opt/bulwark &&
  cd /opt/bulwark &&
  npm install &&
  npm run build
```

`mkdir` without `-p` stops before changing ownership if `/opt/bulwark` already exists. You should see the Next.js build finish with no error. If a step fails (for example a typo in the tag or a full disk), the chain stops; fix the error and remove the incomplete `/opt/bulwark` before retrying.

The build produces a standalone output in `.next/standalone` with the server and its dependencies. Next leaves the static files and `public` out of it, so copy them in before you run `server.js` directly (the systemd unit below does); without them pages load without styles or scripts:

```bash
cd /opt/bulwark &&
  cp -r .next/static .next/standalone/.next/ &&
  cp -r public .next/standalone/
```

You should see both commands exit with no error. `npm start` (the PM2 route) runs `next start` from the checkout and doesn't need the copy. It listens on port 3000; `PORT=8080 npm start` changes that.

### 2. Configure the environment (optional)

The web setup wizard handles JMAP, OAuth, branding, and the admin password on first launch, so `.env.local` is only worth writing when you want env-driven, immutable configuration. To pre-seed it without overwriting an existing file:

```bash
test ! -e /opt/bulwark/.env.local && cp /opt/bulwark/.env.example /opt/bulwark/.env.local
```

Set your JMAP endpoint and any other configuration:

```env
JMAP_SERVER_URL=https://mail.example.com
APP_NAME=Bulwark
```

Setting `JMAP_SERVER_URL` in the environment skips the wizard.

### 3. Run with PM2

```bash
npm install -g pm2
pm2 start npm --name bulwark -- start
pm2 save
pm2 startup
```

### 4. Run with systemd

Create `/etc/systemd/system/bulwark.service`:

```ini
[Unit]
Description=Bulwark Webmail
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/bulwark
ExecStart=/usr/bin/node .next/standalone/server.js
# From the release tarball: ExecStart=/usr/bin/node /opt/bulwark/server.js
Restart=on-failure
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
# Data dirs - point at a writable, service-owned location
Environment=ADMIN_CONFIG_DIR=/var/lib/bulwark/admin
Environment=ADMIN_STATE_DIR=/var/lib/bulwark/admin-state
Environment=TELEMETRY_DATA_DIR=/var/lib/bulwark/telemetry
Environment=SETTINGS_DATA_DIR=/var/lib/bulwark/settings
Environment=PLUGIN_SECRETS_DIR=/var/lib/bulwark/plugin-secrets
Environment=VERSION_CHECK_DATA_DIR=/var/lib/bulwark/version-check
Environment=LICENSE_DATA_DIR=/var/lib/bulwark/license
EnvironmentFile=-/opt/bulwark/.env.local

[Install]
WantedBy=multi-user.target
```

`server.js` changes into its own folder when it starts, so any data directory you don't set lands under `.next/standalone/data/`, which the next `npm run build` deletes. Make sure the `www-data` user (or whichever user runs the service) owns `/var/lib/bulwark` and everything below it, so the setup wizard and the app can write there. The `-` in front of the `EnvironmentFile` path lets the unit start when there is no `.env.local`.

Enable and start:

```bash
sudo systemctl enable bulwark
sudo systemctl start bulwark
```

## Updating

Never rebuild inside the running `/opt/bulwark`: `npm run build` clears `.next`, including default standalone data and files still in use. This example updates to `1.26.3`; substitute the tag you want, and use `main` only for development. Leave out `sudo` if you are already root.

1. **Back up `.env.local` and all data directories.** Copy `/opt/bulwark/.env.local` (if present) and `/var/lib/bulwark` (or your configured data directories) to a separate location first.
   - Check whether `/opt/bulwark/.next/standalone/data` (systemd) or `/opt/bulwark/data` (PM2 or the release tarball) exists. If your install still writes there, stop the service, move those directories to the service-owned paths under `/var/lib/bulwark` shown in step 4, configure all seven `*_DATA_DIR` variables and confirm the current version starts before upgrading.

2. **Build the new release in a fresh checkout beside `/opt/bulwark`.** Run as your build user:

   ```bash
   sudo mkdir /opt/bulwark-1.26.3 &&
     sudo chown "$(id -u):$(id -g)" /opt/bulwark-1.26.3 &&
     git clone --branch 1.26.3 https://github.com/bulwarkmail/webmail.git /opt/bulwark-1.26.3 &&
     cd /opt/bulwark-1.26.3 &&
     npm install &&
     npm run build
   ```

   `mkdir` without `-p` stops if `/opt/bulwark-1.26.3` already exists. You should see the build finish with no error. If any step fails (for example a typo in the tag, wrong Node.js version or full disk), `/opt/bulwark` stays running and untouched; remove `/opt/bulwark-1.26.3` after fixing the cause.

   With a release tarball, unpack into the fresh directory instead of cloning and building:

   ```bash
   test -f bulwark-standalone-1.26.3-linux-amd64.tar.gz &&
     test ! -e /opt/bulwark-1.26.3 &&
     sudo mkdir /opt/bulwark-1.26.3 &&
     sudo tar -xzf bulwark-standalone-1.26.3-linux-amd64.tar.gz --strip-components=1 -C /opt/bulwark-1.26.3
   ```

   Don't copy the new files over the old folder with `cp -r bulwark-standalone/* /opt/bulwark/`: `*` leaves out the hidden `.next` folder, so the old version keeps running. **Updates** in the admin dashboard shows the version that runs.

3. **Copy `.env.local` into the new directory (if you use one).**

   ```bash
   test ! -e /opt/bulwark-1.26.3/.env.local &&
     cp -p /opt/bulwark/.env.local /opt/bulwark-1.26.3/.env.local
   ```

   Skip this step if you have no `.env.local`.

4. **Copy static files for a systemd source build.** Skip this step for PM2 or the release tarball:

   ```bash
   cd /opt/bulwark-1.26.3 &&
     cp -r .next/static .next/standalone/.next/ &&
     cp -r public .next/standalone/
   ```

   Both commands should finish with no error. If copying fails (for example because the disk filled up), the running service in `/opt/bulwark` is unaffected.

5. **Stop the service, keep the old directory under a separate name and move the new one into place.** Pick another suffix if `/opt/bulwark.previous` already exists.

   With **systemd**:

   ```bash
   test ! -e /opt/bulwark.previous &&
     sudo systemctl stop bulwark &&
     sudo mv /opt/bulwark /opt/bulwark.previous &&
     sudo mv /opt/bulwark-1.26.3 /opt/bulwark &&
     sudo systemctl start bulwark
   ```

   With **PM2**:

   ```bash
   test ! -e /opt/bulwark.previous &&
     pm2 stop bulwark &&
     sudo mv /opt/bulwark /opt/bulwark.previous &&
     sudo mv /opt/bulwark-1.26.3 /opt/bulwark &&
     pm2 start bulwark
   ```

6. **Verify readiness and sign-in.**

   ```bash
   curl -i http://127.0.0.1:3000/api/ready
   ```

   You should see `HTTP/1.1 200 OK`. Open the webmail and check sign-in and admin settings.
   - If startup fails, put the old directory and matching data back and restart it (with PM2, use `pm2 stop bulwark` and `pm2 start bulwark` instead of `systemctl`):

     ```bash
     sudo systemctl stop bulwark &&
       sudo mv /opt/bulwark /opt/bulwark-failed &&
       sudo mv /opt/bulwark.previous /opt/bulwark &&
       sudo systemctl start bulwark
     ```

   - Remove `/opt/bulwark.previous` only after verifying the new release.

[Updating](/docs/deployment/updating) covers release channels and which directories have to persist.
