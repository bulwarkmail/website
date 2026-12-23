---
title: Install with the installer
description: "One command sets up Bulwark on a Debian or Ubuntu server: Docker, the webmail, Caddy with Let's Encrypt, automatic updates and a firewall."
order: 1.5
edition: full
editionNote: "The installer sets up Bulwark (not Lite). For static files with no Node process, see Bulwark Lite."
---

# Install with the installer

The installer turns a fresh Debian or Ubuntu server into a running Bulwark with HTTPS and automatic updates. It installs the webmail only, not a mail server: you point it at a JMAP server you already run, such as [Stalwart](/docs/getting-started/stalwart-setup). It comes with Bulwark from 1.25 on.

Run it as root:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sh
```

If you are not root, put `sudo` in front of `sh`. The download page has the same command: [bulwarkmail.org/download](/download).

To start from a ready machine instead, use the [VM image](/docs/deployment/installer/vm-image) for KVM, VirtualBox, VMware or Hyper-V, or the one command for [Proxmox VE](/docs/deployment/installer/proxmox). Both run this installer on their first start.

## What you need

- Debian 12 or 13, or Ubuntu 22.04 or 24.04, on amd64 or arm64, with systemd. A full VM or a server; most containers and WSL lack systemd.
- 4 GB of free disk space and 1 GB of memory. During an update two webmail containers run side by side for a moment.
- A hostname for the webmail, such as `mail.example.com`, whose A (and AAAA) record points at this machine, and ports 80 and 443 reachable from the internet so Caddy can get a certificate. Behind your own proxy you need neither, see [Behind your own proxy](#behind-your-own-proxy).
- The JMAP URL of your mail server, such as `https://mail.example.com`.

## What it asks

Two questions, and nothing else:

1. **Hostname for the webmail**, like `mail.example.com`.
2. **Your mail server's JMAP URL**, like `https://mail.example.com`. A pasted `/.well-known/jmap` at the end is dropped.

`curl | sh` still asks on the terminal. Without a terminal, pass the answers as flags, see [Unattended installs](#unattended-installs).

## What it sets up

- **Docker** from Docker's apt repository. A Docker that already works stays as it is. The installer turns on live-restore in `/etc/docker/daemon.json`, so an update of Docker itself doesn't stop the webmail.
- **The webmail** as a container, with its data in the Docker volume `bulwark-data`. The image is pulled by version, pinned by digest and its build provenance is checked before it starts.
- **Caddy** from Caddy's apt repository, serving the hostname over HTTPS with a Let's Encrypt certificate.
- **The updater**, the `bulwark-agent` service. It installs new releases in a nightly maintenance window without dropping open sessions, backs up the data first and rolls back by itself when a release doesn't come up. [Automatic updates](/docs/deployment/updates) describes it.
- **Unattended security updates** for the operating system, Docker and Caddy, with a reboot in the maintenance window when one is needed.
- **A firewall**: ufw, letting in the SSH port and 80 and 443, and nothing else. The installer reads the SSH port from sshd and from the session it runs in, so it never locks you out. When firewalld, nftables rules from another tool or iptables rules on incoming traffic that ufw didn't make (also with the legacy iptables backend, as some hosters set them) are already active, it leaves the firewall alone and says which ports to open.

At the end it prints the address of the webmail and a setup link:

```text
Bulwark Webmail 1.25.0 runs at https://mail.example.com

Finish the setup in your browser (the link works for one hour):

  https://mail.example.com/setup#token=…
```

Open the link to set the admin password and sign-in options in the [setup wizard](/docs/getting-started/installation#quickest-path-docker--setup-wizard). The JMAP URL you gave is already filled in. When the hour is over, `sudo bulwark restart` issues a new token, and `sudo bulwark setup` prints the link again while the wizard is still open.

## Before it changes anything

The installer checks the machine first and reports every problem at once. When a check fails, nothing was changed: fix it and run the installer again.

| Message | What to do |
| --- | --- |
| this machine runs …; Bulwark's installer needs Debian 12 or 13, or Ubuntu 22.04 or 24.04, on amd64 or arm64 | Use a supported system, or run the container yourself with [Docker](/docs/deployment/docker). |
| this machine does not run systemd | Use a full VM. Containers and WSL without systemd can't run the updater. |
| setup changes the system and has to run as root | Run it with `sudo`. |
| port 80 is in use by nginx (pid …) | Stop that program, or keep it as your proxy and run the installer with `--no-caddy`. Caddy needs ports 80 and 443. |
| port 3000 is in use by … | Bulwark's proxy listens on 127.0.0.1:3000 and the webmail on 127.0.0.1:3001 and 3002. Move that program. |
| mail.example.com has no A or AAAA record / points at …, but this machine's addresses are … | Point the record at this machine and wait until the change is visible. Behind NAT the installer checks across the router and passes when the name reaches this machine. `--skip-dns-check` goes on anyway. |
| … does not resolve, refused the connection, did not answer within 15 seconds | The installer could not reach the JMAP server from this machine. Check the URL and the mail server's DNS and firewall. |
| TLS error at …: the certificate is signed by an unknown authority, is for another name, is not valid, names no host in its subject alternative names | The webmail would refuse that certificate too. Give the mail server a certificate from a public CA such as Let's Encrypt, for the name in the URL. |
| … answered HTTP 404 instead of a JMAP session | The URL is not the JMAP server, or it doesn't serve `/.well-known/jmap`. |
| /etc/caddy/Caddyfile serves sites that setup did not write | Bulwark needs this machine's Caddy for itself. Move those sites to another proxy or machine. If another proxy holds ports 80 and 443, `--no-caddy` keeps it in front of Bulwark. |
| … GB free on /var/lib/docker; Bulwark needs about 4 GB | Free some space or grow the disk. |
| … runs webmail …, newer than …, which this installer installs | You are taking over a newer install. Run the newest installer, or pass `--version` with that version. |

A machine with less than 1 GB of memory gets a note, not an error.

The installer script checks the downloaded `bulwark` binary against the release's `SHA256SUMS` before it runs anything, and stops with "the download is broken or was changed. Nothing was installed" when it doesn't match. From the release after 1.25.1, it also checks the binary's signature when the [GitHub CLI](https://cli.github.com/) (`gh`) is installed. Without it, one line says that only the checksum was checked.

## Unattended installs

Pass the answers as flags. With `sh -s --` the flags reach the installer through the pipe:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sh -s -- \
  --hostname mail.example.com --jmap-url https://mail.example.com
```

| Flag | What it does |
| --- | --- |
| `--hostname NAME` | The name the webmail is served on. |
| `--jmap-url URL` | Your mail server's JMAP URL. |
| `--no-caddy` | This machine is behind your own proxy, see below. |
| `--caddy` | Let Caddy serve the hostname with a certificate. Moves an install behind your own proxy over to Caddy, see [Running it again](#running-it-again). |
| `--email ADDRESS` | Contact address for Let's Encrypt. Optional. |
| `--channel stable\|beta\|off` | The [update channel](/docs/deployment/updates#channels). Stable is the default. |
| `--version X` | Install webmail X instead of the installer's own version. |
| `--skip-dns-check` | Don't check that the hostname points at this machine. |
| `--skip-firewall` | Leave the firewall alone. |
| `--yes` | Take over an existing install without asking. |
| `--json` | Print the result as JSON on stdout; the progress goes to stderr. |

With `--json`, a finished run prints:

```json
{
  "ok": true,
  "data": {
    "url": "https://mail.example.com",
    "setupLink": "https://mail.example.com/setup#token=…",
    "adminUrl": "https://mail.example.com/admin",
    "version": "1.25.0",
    "proxy": "caddy",
    "hostname": "mail.example.com"
  }
}
```

A failed run prints `{"ok": false, "error": {"code": "setup-failed", "message": "…", "how": "…"}}` and exits with 1; a wrong flag exits with 2. `BULWARK_VERSION=1.25.0` in the environment of the installer script downloads that release's installer instead of the latest.

## Running it again

Run the same command again to repair or upgrade an install. Every step can run again, and a second run never touches the data or existing secrets. It keeps the answers from the first run, so it asks nothing. On the stable channel, an installer newer than the running webmail updates it to its own version through the updater, the same way an [automatic update](/docs/deployment/updates) runs.

Flags change what they name: `--hostname` moves the webmail to another name, `--caddy` with `--hostname` moves an install from behind your own proxy to Caddy with a certificate, and `--no-caddy` switches an install to your own proxy and closes ports 80 and 443 again:

```bash
sudo bulwark setup --caddy --hostname mail.example.com
sudo bulwark setup --no-caddy
```

A move between the two modes runs the same checks as a fresh install first: the hostname's DNS record, and ports 80 and 443 free for Caddy. It then rewrites the Caddyfile, reloads Caddy, opens or closes ports 80 and 443 in the firewall and restarts the webmail with the matching proxy setting, without dropping requests. `http://127.0.0.1:3000` answers in both modes, so a proxy pointed there keeps working during the move. When a step fails, the installer puts the old mode back and says so.

When a run changes `webmail.env`, such as a new `--jmap-url`, the installer restarts the webmail the same way, so the change applies right away.

## Behind your own proxy

When another proxy already serves this machine, or a load balancer in front of it terminates TLS, run the installer with `--no-caddy`:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sh -s -- --no-caddy --jmap-url https://mail.example.com
```

Caddy then answers on `http://127.0.0.1:3000` only, gets no certificates and opens no public ports, and the firewall lets in SSH only. Point your proxy at `http://127.0.0.1:3000`. Caddy still runs, because the updater switches between the old and the new container through it. The hostname is optional in this mode. The [reverse proxy](/docs/deployment/docker/reverse-proxy) page has examples for nginx, Traefik and others.

## What is where

| Path | Holds |
| --- | --- |
| `/usr/local/bin/bulwark` | The [`bulwark` command](/docs/deployment/installer/command), the updater and the installer in one binary |
| `/etc/bulwark/webmail.env` | The webmail's environment, readable by root only. Add [environment variables](/docs/getting-started/configuration/environment-reference) here; `sudo bulwark restart` applies them. |
| `/etc/bulwark/install.json`, `setup.json` | What the installer set up: hostname, proxy mode, volumes, packages and firewall rules it added |
| `/etc/bulwark/settings.json` | The update settings |
| `/var/lib/bulwark/backups/` | [Backups](/docs/deployment/installer/backups) taken before updates |
| `/var/log/bulwark/` | One log per update, rollback, restart or backup |
| `/etc/caddy/Caddyfile` | Caddy's configuration. The installer writes it; the updater rewrites `bulwark-upstream.caddy` next to it when it switches containers. |
| `bulwark-data` | The Docker volume with everything the webmail writes under `/app/data` |

The two webmail containers are `bulwark-webmail-a` and `bulwark-webmail-b`. One of them runs at a time; the updater starts the other one for an update.

## Uninstall

```bash
sudo bulwark uninstall
```

This stops the updater, removes the webmail containers, the `bulwark` binary, its services and logs, the firewall rules the installer added, and the Caddy configuration. When the installer replaced a Caddyfile of yours, the old one comes back; otherwise Caddy stops. It keeps the data volume, the backups and `/etc/bulwark`, and prints a `docker run` command that serves the kept data on 127.0.0.1:3000. Running the installer again picks up the kept install. Docker and Caddy stay installed; the last line of the output says how to remove them.

`sudo bulwark uninstall --purge-data` also deletes the data volume, the backups and `/etc/bulwark`. It asks you to type the hostname first; `--yes` skips that question where there is no terminal. Mail stays on the mail server either way.

## Next steps

- [Automatic updates](/docs/deployment/updates): how updates run and their settings
- [The VM image](/docs/deployment/installer/vm-image) and [Proxmox VE](/docs/deployment/installer/proxmox)
- [The bulwark command](/docs/deployment/installer/command)
- [Backup and restore](/docs/deployment/installer/backups)
- [Moving from a Compose install](/docs/deployment/installer/from-compose)
- [How the updater is secured](/docs/deployment/installer/security)
