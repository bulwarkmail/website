---
title: Manual deployment
description: Deploy Bulwark manually on a server.
edition: full
editionNote: "This page installs Bulwark (not Lite) on Node.js without Docker. Lite needs no Node process; see Static hosting."
---

# Manual deployment

Deploy Bulwark directly on a Linux server without Docker.

## Prerequisites

- Node.js 22.23.4, 24.22.1 or 26.15.1, or a later release in one of those lines, installed system-wide at `/usr/bin/node` (for example from NodeSource). Older releases have security holes that reach Bulwark, and Node.js 20 gets no fix. The default `nodejs` package in Ubuntu 24.04 (18.x) and Debian 13 (20.x) is too old, and a per-user `nvm` install is not reachable by systemd's `www-data` user. Check with `/usr/bin/node -v`.
- A process manager, PM2 or systemd.
- A reverse proxy: Nginx, Caddy, or whatever you already run.
- `git` and at least 8 GB of RAM if you build from source. On smaller servers, use the prebuilt standalone tarball instead.

## Steps

Leave out `sudo` in the commands below if you are already root. Both ways in step 1 leave the same standalone layout in `/opt/bulwark`, with `/opt/bulwark/server.js` at the top and the static files already in place.

### 1. Get the build

For a new installation only. Stop if `/opt/bulwark` already exists.

From a release tarball (shortest): download `bulwark-standalone-1.26.4-linux-amd64.tar.gz` (or `-arm64`) from the [releases page](https://github.com/bulwarkmail/webmail/releases), substitute your filename and unpack it:

```bash
test -f bulwark-standalone-1.26.4-linux-amd64.tar.gz &&
  test ! -e /opt/bulwark &&
  sudo mkdir /opt/bulwark &&
  sudo tar -xzf bulwark-standalone-1.26.4-linux-amd64.tar.gz --no-same-owner --strip-components=1 -C /opt/bulwark
```

Or build from source (use a release tag for a stable install):

```bash
test ! -e /opt/bulwark &&
  sudo mkdir /opt/bulwark-build &&
  sudo chown "$(id -u):$(id -g)" /opt/bulwark-build &&
  git clone --branch 1.26.4 https://github.com/bulwarkmail/webmail.git /opt/bulwark-build &&
  cd /opt/bulwark-build &&
  npm ci &&
  NODE_OPTIONS="--max-old-space-size=4096" npm run build &&
  sudo mkdir /opt/bulwark &&
  sudo cp -R .next/standalone/. /opt/bulwark/ &&
  sudo cp -R .next/static /opt/bulwark/.next/static &&
  sudo cp -R public /opt/bulwark/public &&
  cd &&
  sudo rm -rf /opt/bulwark-build
```

Check that `/opt/bulwark/server.js` exists:

```bash
ls /opt/bulwark/server.js
```

You should see `/opt/bulwark/server.js` printed with no error. If a command fails partway (for example a typo in the tag or a full disk), the chain stops; remove any incomplete `/opt/bulwark` or `/opt/bulwark-build` directory before retrying.

### 2. Configure the environment (optional)

The web setup wizard handles JMAP, OAuth, branding, and the admin password on first launch, so `/opt/bulwark/.env.local` is only worth writing when you want env-driven, immutable configuration.

Create `/opt/bulwark/.env.local` with the variables you want:

```env
JMAP_SERVER_URL=https://mail.example.com
APP_NAME=Bulwark
```

Setting `JMAP_SERVER_URL` in the environment skips the wizard. If `.env.local` contains secrets, limit who can read it: for systemd, run `sudo chown root:www-data /opt/bulwark/.env.local && sudo chmod 640 /opt/bulwark/.env.local`; for PM2, give ownership to the user running PM2 and run `chmod 600 /opt/bulwark/.env.local`.

### 3. Run with PM2

Install PM2 and create the data directory owned by the user running PM2:

```bash
sudo npm install -g pm2
sudo mkdir -p /var/lib/bulwark /etc/bulwark
sudo chown -R "$(id -u):$(id -g)" /var/lib/bulwark
```

Create `/etc/bulwark/ecosystem.config.cjs`:

```js
module.exports = {
  apps: [
    {
      name: 'bulwark',
      script: '/opt/bulwark/server.js',
      cwd: '/opt/bulwark',
      env: {
        NODE_ENV: 'production',
        PORT: '3000',
        HOSTNAME: '0.0.0.0',
        ADMIN_CONFIG_DIR: '/var/lib/bulwark/admin',
        ADMIN_STATE_DIR: '/var/lib/bulwark/admin-state',
        TELEMETRY_DATA_DIR: '/var/lib/bulwark/telemetry',
        SETTINGS_DATA_DIR: '/var/lib/bulwark/settings',
        PLUGIN_SECRETS_DIR: '/var/lib/bulwark/plugin-secrets',
        VERSION_CHECK_DATA_DIR: '/var/lib/bulwark/version-check',
        LICENSE_DATA_DIR: '/var/lib/bulwark/license',
      },
    },
  ],
};
```

Start Bulwark and register it to start at boot:

```bash
pm2 start /etc/bulwark/ecosystem.config.cjs
pm2 startup
```

If you are not root, `pm2 startup` prints a `sudo env PATH=...` command instead of enabling the service itself. Run the printed command, then save the process list:

```bash
pm2 save
```

Check that Bulwark is running and ready:

```bash
pm2 status
curl -i http://127.0.0.1:3000/api/ready
```

You should see `bulwark` listed as `online` and `HTTP/1.1 200 OK`. To listen on a different port, change `PORT` in `/etc/bulwark/ecosystem.config.cjs` and run `pm2 reload /etc/bulwark/ecosystem.config.cjs --update-env`.

### 4. Run with systemd

Create the data directory owned by `www-data`:

```bash
sudo mkdir -p /var/lib/bulwark
sudo chown -R www-data:www-data /var/lib/bulwark
```

Create `/etc/systemd/system/bulwark.service`:

```ini
[Unit]
Description=Bulwark Webmail
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/bulwark
ExecStart=/usr/bin/node /opt/bulwark/server.js
Restart=on-failure
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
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

`server.js` changes into its own folder when it starts, so the seven `*_DATA_DIR` variables keep every piece of state under `/var/lib/bulwark` instead of inside `/opt/bulwark`. The `-` in front of the `EnvironmentFile` path lets the unit start when there is no `.env.local`.

Reload systemd, enable the service and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now bulwark
```

Check that Bulwark is running and ready:

```bash
sudo systemctl status bulwark --no-pager
curl -i http://127.0.0.1:3000/api/ready
```

You should see `active (running)` and `HTTP/1.1 200 OK`.

## Updating

Never unpack or build inside the running `/opt/bulwark`. This example updates to `1.26.4`; substitute the tag you want, and use `main` only for development. Leave out `sudo` if you are already root.

### 1. Back up your data

Copy `/var/lib/bulwark` and `/opt/bulwark/.env.local` (if present) to a separate location first.

Check whether Bulwark still keeps any data inside `/opt/bulwark`:

```bash
ls -d /opt/bulwark/data /opt/bulwark/.next/standalone/data 2>/dev/null
```

If that prints nothing, continue to step 2. If it prints a directory, move its contents into `/var/lib/bulwark` before updating so swapping `/opt/bulwark` does not leave your data behind:

1. Stop Bulwark (`pm2 stop bulwark` or `sudo systemctl stop bulwark`).
2. Copy the data into `/var/lib/bulwark` and set its owner (`mkdir` without `-p` stops if `/var/lib/bulwark` already exists; replace `/opt/bulwark/data` with `/opt/bulwark/.next/standalone/data` if that is what `ls` printed, and replace `"$(id -u):$(id -g)"` with `www-data:www-data` for systemd):

   ```bash
   sudo mkdir /var/lib/bulwark &&
     sudo cp -a /opt/bulwark/data/. /var/lib/bulwark/ &&
     sudo chown -R "$(id -u):$(id -g)" /var/lib/bulwark
   ```

3. Create `/etc/bulwark` if needed (`sudo mkdir -p /etc/bulwark`) and write `/etc/bulwark/ecosystem.config.cjs` from step 3 (for PM2), or update `/etc/systemd/system/bulwark.service` from step 4 (for systemd), so all seven `*_DATA_DIR` variables point under `/var/lib/bulwark` and the start script is `/opt/bulwark/server.js`.
4. Continue to step 2. At step 4, start Bulwark from the new config (`pm2 delete bulwark && pm2 start /etc/bulwark/ecosystem.config.cjs && pm2 save` for PM2, or `sudo systemctl daemon-reload && sudo systemctl start bulwark` for systemd).

### 2. Prepare the new release

Unpack the release tarball into a fresh directory beside `/opt/bulwark`:

```bash
test -f bulwark-standalone-1.26.4-linux-amd64.tar.gz &&
  test ! -e /opt/bulwark-1.26.4 &&
  sudo mkdir /opt/bulwark-1.26.4 &&
  sudo tar -xzf bulwark-standalone-1.26.4-linux-amd64.tar.gz --no-same-owner --strip-components=1 -C /opt/bulwark-1.26.4
```

Or build from source into the fresh directory:

```bash
test ! -e /opt/bulwark-1.26.4 &&
  sudo mkdir /opt/bulwark-build &&
  sudo chown "$(id -u):$(id -g)" /opt/bulwark-build &&
  git clone --branch 1.26.4 https://github.com/bulwarkmail/webmail.git /opt/bulwark-build &&
  cd /opt/bulwark-build &&
  npm ci &&
  NODE_OPTIONS="--max-old-space-size=4096" npm run build &&
  sudo mkdir /opt/bulwark-1.26.4 &&
  sudo cp -R .next/standalone/. /opt/bulwark-1.26.4/ &&
  sudo cp -R .next/static /opt/bulwark-1.26.4/.next/static &&
  sudo cp -R public /opt/bulwark-1.26.4/public &&
  cd &&
  sudo rm -rf /opt/bulwark-build
```

You should see `/opt/bulwark-1.26.4/server.js` once it finishes. If any step fails (for example a typo in the tag, wrong Node.js version or full disk), `/opt/bulwark` stays running and untouched; remove `/opt/bulwark-1.26.4` and `/opt/bulwark-build` after fixing the cause.

Don't copy new files over `/opt/bulwark` with `cp -r bulwark-standalone/* /opt/bulwark/`: `*` leaves out the hidden `.next` folder, so the old version keeps running. **Updates** in the admin dashboard shows the version that runs.

### 3. Copy `.env.local` (if you use one)

```bash
test ! -e /opt/bulwark-1.26.4/.env.local &&
  sudo cp -p /opt/bulwark/.env.local /opt/bulwark-1.26.4/.env.local
```

Skip this step if you have no `/opt/bulwark/.env.local`.

### 4. Swap directories and restart

Pick another suffix if `/opt/bulwark.previous` already exists. Make sure `bulwark.service` or `/etc/bulwark/ecosystem.config.cjs` starts `/opt/bulwark/server.js` (if you edited `bulwark.service`, run `sudo systemctl daemon-reload` before starting it).

With systemd:

```bash
test ! -e /opt/bulwark.previous &&
  sudo systemctl stop bulwark &&
  sudo mv /opt/bulwark /opt/bulwark.previous &&
  sudo mv /opt/bulwark-1.26.4 /opt/bulwark &&
  sudo systemctl start bulwark
```

With PM2:

```bash
test ! -e /opt/bulwark.previous &&
  pm2 stop bulwark &&
  sudo mv /opt/bulwark /opt/bulwark.previous &&
  sudo mv /opt/bulwark-1.26.4 /opt/bulwark &&
  pm2 start bulwark
```

### 5. Verify and clean up

```bash
curl -i http://127.0.0.1:3000/api/ready
```

You should see `HTTP/1.1 200 OK`. Open the webmail and check sign-in and admin settings.

If startup fails, put the old directory back and restart it (with PM2, use `pm2 stop bulwark` and `pm2 start bulwark` instead of `systemctl`):

```bash
sudo systemctl stop bulwark &&
  sudo mv /opt/bulwark /opt/bulwark-failed &&
  sudo mv /opt/bulwark.previous /opt/bulwark &&
  sudo systemctl start bulwark
```

Remove `/opt/bulwark.previous` only after verifying the new release.

[Updating](/docs/deployment/updating) covers release channels and which directories have to persist.
