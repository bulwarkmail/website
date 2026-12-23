---
title: Installation
description: How to install and run Bulwark.
order: 3
edition: full
editionNote: "This page installs Bulwark (not Lite). For static files with no Node process, see Bulwark Lite."
---

# Installation

On a Debian or Ubuntu server of its own, one command installs Bulwark with HTTPS and automatic updates:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sh
```

[Install with the installer](/docs/deployment/installer) says what it sets up and what it asks. The rest of this page is for running the container or the Node.js build yourself.

You configure Bulwark with the **web setup wizard**, the right choice for a fresh install, or with environment variables, when the config has to be immutable or checked into a repository. This page gets you to the point where either one applies.

If you want no server process at all, skip this page: [Bulwark Lite](/docs/getting-started/lite) is the same client as a folder of static files, and its own install is three steps on the [static hosting](/docs/deployment/static) page.

## Prerequisites

- A running **Stalwart Mail Server** with JMAP enabled, or the built-in demo backend if you're only poking at the UI. Bulwark needs Stalwart 1.0.3 or newer; Bulwark 1.22 is the last release for older servers ([supported versions](/docs/getting-started/stalwart-setup#supported-versions)). If you don't run Stalwart yet, follow the [official installation guide](https://stalw.art/docs/install/), then [Stalwart setup](/docs/getting-started/stalwart-setup) for the Bulwark-specific parts.
- **Node.js 22.23.4, 24.22.1 or 26.15.1**, or a later release of one of these lines, for a manual install only. The Docker image ships its own Node.js, so ignore this if you're using the container.

## Quickest path: Docker + setup wizard

<img class="theme-light-only" src="/screenshots/light-setup-server.webp" alt="The setup wizard's Mail server step, with the connection test passed" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-setup-server.webp" alt="The setup wizard's Mail server step, with the connection test passed" width="5120" height="2880" />

The published Docker image is the shortest route to a working inbox, and there is nothing to write to `.env.local` first.

```bash
docker run -d --name bulwark -p 3000:3000 \
  -v bulwark-data:/app/data \
  ghcr.io/bulwarkmail/webmail:latest
```

The one volume keeps everything the app writes under `/app/data`: the admin config, its runtime state (session secret, setup token, audit log), synced user settings, the credentials users connect for plugins, the telemetry id and the update-check state. If you plan to mount the admin config read-only after setup (see Review below), give it a volume of its own from the start by adding `-v bulwark-config:/app/data/admin`. The repository's `docker-compose.yml` mounts the directories one by one instead. Docker fills a new named volume from the image, owned by the app's user. If you use a bind mount to a host directory instead, make that directory writable by uid 1001.

The wizard is locked behind a one-time setup token, which the container prints to its log:

```bash
docker logs bulwark
```

Open the link it prints (`http://<host>:3000/setup#token=…`), or open `http://localhost:3000` and paste the token on the first screen. The token is valid for an hour; restart the container to get a new one. After the token the wizard takes three steps:

| Step | What it does |
| --- | --- |
| Mail server | Probes the JMAP server URL, takes optional extra servers with auto-pick by email domain, and toggles the Stalwart-specific features |
| Sign-in | Turns OAuth2 / OIDC sign-in on or off and takes the client ID, secret and issuer URL; password sign-in stays available unless you make OAuth the only method |
| Admin password | The password for `/admin`, and **More settings** for everything else |

**More settings** on the last step holds what nearly everyone leaves as it is, and its line spells out the current values: the session secret (generated for you), settings sync, anonymous usage stats (off by default), the log format and level, branding with the application name, logos and company details, and **Lock the configuration after setup**, which drops a `.config-locked` marker so the config volume can be remounted read-only. All of it is saved when you click **Apply and finish**; if a part can't be saved, More settings opens and names the part and the reason.

The wizard writes to `ADMIN_CONFIG_DIR` (`/app/data/admin` in the container). Setting `JMAP_SERVER_URL` in the environment skips the wizard entirely and hands configuration to the environment.

After that, users sign in on the login page with their Stalwart account.

<img class="theme-light-only" src="/screenshots/light-login.webp" alt="The login page with the email and password fields" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-login.webp" alt="The login page with the email and password fields" width="5120" height="2880" />

## Script install from source

An older interactive script, `setup.sh`, still ships in the repository. It installs from a checkout with Node.js, Docker or Docker Compose, whichever you pick, and sets up no updates. From the release after 1.25.1, it refuses Node.js 26.0.0 to 26.15.0, and with Docker or Docker Compose it publishes the port on `127.0.0.1` only, for a reverse proxy on the same machine. For a server, use the [installer](/docs/deployment/installer) instead. The script still works:

```bash
curl -fsSL https://bulwarkmail.org/install | bash
```

Read it before you pipe it into a shell, as you would with any install script. It also has a preview mode that changes nothing:

```bash
curl -fsSL https://bulwarkmail.org/install | bash -s -- --dry-run
```

## Manual install

Every release also attaches a prebuilt standalone tarball (`bulwark-standalone-<version>-linux-amd64.tar.gz` and `-arm64`) to the [GitHub release](https://github.com/bulwarkmail/webmail/releases), which skips the clone and build below: unpack it and run `node server.js`. The [manual deployment](/docs/deployment/manual) page has the service file.

### 1. Clone the repository

```bash
git clone https://github.com/bulwarkmail/webmail.git
cd webmail
```

### 2. Install dependencies

```bash
npm install
```

### 3. Pre-seed the environment (optional)

You can skip this step and let the setup wizard configure the install on first launch. Only set environment variables when you want env-driven, immutable configuration:

```bash
cp .env.example .env.local
```

Edit `.env.local` and set at minimum:

```env
JMAP_SERVER_URL=https://your-stalwart-server.com
APP_NAME=Bulwark
```

Bulwark reads environment variables at runtime, so you can reconfigure Docker deployments without rebuilding. When `JMAP_SERVER_URL` is set, the setup wizard is hidden.

### 4. Start the server

```bash
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser. If no `JMAP_SERVER_URL` is set, the setup wizard will walk you through the rest.

### Developing without a mail server

To work on the UI with no mail server anywhere in sight, copy the development environment. It starts a built-in mock JMAP server:

```bash
cp .env.dev.example .env.local
npm run dev
```

Log in with any username and password. The mock server has its own test data. For the demo data set instead, set `DEMO_MODE=true`; [Demo mode](/docs/getting-started/demo-mode) covers what's in it and what it deliberately doesn't do.

## Production build

```bash
npm run build
npm start
```

The production server starts on port 3000 by default. Use the `PORT` environment variable to change it:

```bash
PORT=8080 npm start
```

## Updating

For a source install:

```bash
git pull origin main
npm install
npm run build
```

Bulwark checks for a newer release at startup and shows an update notice in the app when one exists; a release that fixes a security advisory is flagged in red. Release channels, container upgrades, and which directories have to persist are on the [Updating](/docs/deployment/updating) page. An install made with the installer updates itself, see [Automatic updates](/docs/deployment/updates).
