---
title: Install with the installer
description: "One command sets up Bulwark on a Debian or Ubuntu server: Docker, the webmail, Caddy with Let's Encrypt, automatic updates and a firewall."
edition: full
editionNote: "The installer sets up Bulwark (not Lite). For static files with no Node process, see Bulwark Lite."
---

# Install with the installer

One command turns a Debian or Ubuntu server into a running Bulwark with HTTPS, automatic updates and a firewall. It installs the webmail only, not a mail server. For a mail server without JMAP it also installs the [Legacy Proxy](/docs/imap-proxy).

## What you need

- **A server** with Debian 12 or 13, or Ubuntu 22.04 or 24.04, on amd64 or arm64, with systemd. A full VM or a machine; most containers and WSL lack systemd.
- **1 GB of memory and 4 GB of free disk.** During an update two webmail containers run side by side for a moment.
- **A name for the webmail**, such as `webmail.example.com`, whose A record (and AAAA record, if there is one) points at this server. It is not the mail server's name.
- **Ports 80 and 443** reachable from the internet, so Caddy can get a certificate. Behind your own proxy you need neither the name nor the ports, see [Behind your own proxy](#behind-your-own-proxy).
- **Your mail server.** Stalwart 1.0.3 or newer with [its CORS setting on](/docs/getting-started/stalwart-setup#2-allow-the-webmails-address), or any server with IMAP and SMTP.

## Install

1. Sign in to the server and run:

   ```bash
   curl -fsSL https://bulwarkmail.org/install.sh | sudo sh
   ```

   If you are root and the machine has no `sudo`, leave `sudo` out.

2. Answer the questions:

   | Question | Example |
   | --- | --- |
   | Which mail server you have: 1 for Stalwart, 2 for another one with IMAP | `1` |
   | The hostname for the webmail | `webmail.example.com` |
   | Your mail server's JMAP URL (Stalwart only) | `https://mail.example.com` |

   The installer checks the machine first. A line that starts with `FAIL` says what to fix; [the table below](#before-it-changes-anything) has more on each.

3. At the end it prints a setup link. Open it within an hour:

   ```text
   Bulwark Webmail 1.26.3 runs at https://webmail.example.com

   Finish the setup in your browser (the link works for one hour):

     https://webmail.example.com/setup#token=…
   ```

   With Stalwart, the address is already filled in: click **Test**, and it has to say **Connected.** With another mail server, enter an email address and follow [Connect your mail server](/docs/imap-proxy#2-connect-your-mail-server) from step 3. Then choose the password for the admin console and click **Apply and finish**. While setup is open, `sudo bulwark setup` prints the link again. If the token is missing or expired, run `sudo bulwark restart` first. Restarting early keeps the same token and expiry.

4. Check the updater:

   ```bash
   sudo bulwark status
   ```

   The first line says `Running 1.26.3 since …`.

5. Open `https://webmail.example.com` and sign in with a mail address and its password. The inbox opens.

To start from a ready machine instead, use the [VM image](/docs/deployment/installer/vm-image) for KVM, VirtualBox, VMware or Hyper-V, or the one command for [Proxmox VE](/docs/deployment/installer/proxmox). Both run this installer on their first start. A webmail that runs with Docker Compose already can [move to the installer](/docs/deployment/installer/from-compose) with its data.

## What it sets up

- **Docker** from Docker's apt repository. A Docker that already works stays as it is. The installer turns on live-restore in `/etc/docker/daemon.json`, so an update of Docker itself doesn't stop the webmail.
- **The webmail** as a container, with its data in the Docker volume `bulwark-data`. The image is pulled by version, pinned by digest and its build provenance is checked before it starts.
- **The mail proxy**, only with another mail server than Stalwart: the container `bulwark-legacy-proxy`, with its data in the volume `bulwark-legacy-proxy-data`. It is pinned and checked like the webmail, and Caddy serves it at the webmail's address under `/jmap`.
- **Caddy** from Caddy's apt repository, serving the hostname over HTTPS with a Let's Encrypt certificate.
- **The updater**, the `bulwark-agent` service. It installs new releases in a nightly maintenance window without dropping open sessions, backs up the data first and rolls back by itself when a release doesn't come up. [Automatic updates](/docs/deployment/updates) describes it.
- **Unattended security updates** for the operating system, Docker and Caddy, with a reboot in the maintenance window when one is needed.
- **A firewall**: ufw, letting in only the SSH port, 80 and 443. The installer reads the SSH port from sshd and from the session it runs in, so it never locks you out. If another firewall is already active, it leaves that alone and says which ports to open: firewalld, nftables rules from another tool, or iptables rules on incoming traffic that ufw didn't make (also with the legacy iptables backend, as some hosters set them).

## Before it changes anything

The installer checks the machine first and reports every problem at once. When a check fails, the only change so far is its own command at `/usr/local/bin/bulwark`. Fix the problem and run the installer again.

| Message | What to do |
| --- | --- |
| this machine runs …; Bulwark's installer needs Debian 12 or 13, or Ubuntu 22.04 or 24.04, on amd64 or arm64 | Use a supported system, or run the container yourself with [Docker](/docs/deployment/docker). |
| this machine does not run systemd | Use a full VM. Containers and WSL without systemd can't run the updater. |
| run the installer as root | Put `sudo` in front of `sh`, as above. |
| port 80 is in use by nginx (pid …) | Stop that program, or keep it as your proxy and run the installer with `--no-caddy`. Caddy needs ports 80 and 443. |
| port 3000 is in use by … | Bulwark's proxy listens on 127.0.0.1:3000 and the webmail on 127.0.0.1:3001 and 3002. Move that program. |
| webmail.example.com has no A or AAAA record / points at …, but this machine's addresses are … | Point the record at this machine and wait until the change is visible. Behind NAT the installer checks across the router and passes when the name reaches this machine. `--skip-dns-check` goes on anyway. |
| … does not resolve, refused the connection, did not answer within 15 seconds | The installer could not reach the JMAP server from this machine. Check the URL and the mail server's DNS and firewall. |
| TLS error at …: the certificate is signed by an unknown authority, is for another name, is not valid, names no host in its subject alternative names | The webmail would refuse that certificate too. Give the mail server a certificate from a public CA such as Let's Encrypt, for the name in the URL. |
| … answered HTTP 404 instead of a JMAP session | The URL is not the JMAP server, or it doesn't serve `/.well-known/jmap`. |
| a web server asks for a password before … answers | Turn that prompt off for `/.well-known/jmap` and `/jmap`. The mail server checks the login itself. |
| the Stalwart at … is older than 1.0.3 | Update Stalwart, then run the installer again. |
| /etc/caddy/Caddyfile serves sites that setup did not write | Bulwark needs this machine's Caddy for itself. Move those sites to another proxy or machine. If another proxy holds ports 80 and 443, `--no-caddy` keeps it in front of Bulwark. |
| Caddy 2.6.2 is installed, and --no-caddy needs Caddy 2.6.3 or newer | Ubuntu 24.04 and Debian 12 package an older Caddy. Add [Caddy's own package source](https://caddyserver.com/docs/install#debian-ubuntu-raspbian), run `sudo apt install caddy` and run the installer again. |
| … GB free on /var/lib/docker; Bulwark needs about 4 GB | Free some space or grow the disk. |
| … runs webmail …, newer than …, which this installer installs | You are taking over a newer install. Run the newest installer, or pass `--version` with that version. |

A machine with less than 1 GB of memory gets a note, not an error.

Later in the run, "the file with the mail proxy's keys is missing" means that the proxy's data is there without its keys. Put `/etc/bulwark/legacy-proxy.env` back from a backup. The message also says what to do when the keys are lost.

The installer script checks the downloaded `bulwark` binary against the release's `SHA256SUMS` before it runs anything, and stops with "the download is broken or was changed. Nothing was installed" when it doesn't match. From 1.26, it also checks the binary's signature when the [GitHub CLI](https://cli.github.com/) (`gh`) is installed. Without it, one line says that only the checksum was checked. If `gh` is there but can't get the keys for the check, nothing is installed, and the message says why.

## Unattended installs

`curl | sh` still asks its questions on the terminal. Without a terminal, pass the answers as flags. With `sh -s --` they reach the installer through the pipe:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh -s -- \
  --hostname webmail.example.com --jmap-url https://mail.example.com
```

| Flag | What it does |
| --- | --- |
| `--hostname NAME` | The name the webmail is served on. |
| `--jmap-url URL` | Your mail server's JMAP URL. A pasted `/.well-known/jmap` at the end is dropped. |
| `--mail-server stalwart\|other` | `other` is for a mail server with IMAP. It installs the mail proxy and needs no `--jmap-url`; you enter the mail server in the setup wizard. `stalwart` is the default. |
| `--no-caddy` | This machine is behind your own proxy, see below. |
| `--trusted-proxy ADDRESS` | Your own proxy runs on another machine, see [A proxy on another machine](#a-proxy-on-another-machine). Only for an install behind your own proxy. |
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
    "url": "https://webmail.example.com",
    "setupLink": "https://webmail.example.com/setup#token=…",
    "adminUrl": "https://webmail.example.com/admin",
    "version": "1.26.3",
    "proxy": "caddy",
    "hostname": "webmail.example.com"
  }
}
```

A failed run prints `{"ok": false, "error": {"code": "setup-failed", "message": "…", "how": "…"}}` and exits with 1; a wrong flag exits with 2. `BULWARK_VERSION=1.26.3` in the environment of the installer script downloads that release's installer instead of the latest.

## Running it again

Run the same command again to repair or upgrade an install. A second run never touches the data or existing secrets. It keeps the answers from the first run and asks no questions. On the stable channel, an installer newer than the running webmail updates it to its own version through the updater, the same way an [automatic update](/docs/deployment/updates) runs.

Flags change what they name: `--hostname` moves the webmail to another name, `--caddy` with `--hostname` moves an install from behind your own proxy to Caddy with a certificate, and `--no-caddy` switches an install to your own proxy and closes ports 80 and 443 again:

```bash
sudo bulwark setup --caddy --hostname webmail.example.com
sudo bulwark setup --no-caddy
```

A move between the two modes runs the same checks as a fresh install first: the hostname's DNS record, and ports 80 and 443 free for Caddy. It then rewrites the Caddyfile, reloads Caddy, opens or closes ports 80 and 443 in the firewall and restarts the webmail with the matching proxy setting, without dropping requests. `http://127.0.0.1:3000` answers in both modes, so a proxy pointed there keeps working during the move. When a step fails, the installer puts the old mode back and says so.

When a run changes `webmail.env`, such as a new `--jmap-url`, the installer restarts the webmail the same way, so the change applies right away.

`sudo bulwark setup --mail-server other` adds the mail proxy to an install that has none. People go on signing in where they did until you choose [**Use it for sign-in**](/docs/imap-proxy#moving-from-stalwart-to-an-imap-server) in the admin console. If the updater is busy, setup waits until it is done. Setup refuses to go back with `--mail-server stalwart`: enter the Stalwart address in the admin console instead.

## Behind your own proxy

When another proxy already serves this machine, or a load balancer in front of it terminates TLS, run the installer with `--no-caddy`:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh -s -- --no-caddy --jmap-url https://mail.example.com
```

Caddy then answers on `http://127.0.0.1:3000` only, gets no certificates and opens no public ports, and the firewall lets in SSH only. Point your proxy at `http://127.0.0.1:3000`. Caddy still runs, because the updater switches between the old and the new container through it. The hostname is optional in this mode. The [reverse proxy](/docs/deployment/docker/reverse-proxy) page has examples for nginx, Traefik and others.

### A proxy on another machine

When the proxy or load balancer runs on another machine, name its IP address with `--trusted-proxy`. This needs a version after 1.26.4:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh -s -- --no-caddy \
  --trusted-proxy 10.0.0.5 --jmap-url https://mail.example.com
```

Point the proxy at port 3000 of this machine, such as `http://10.0.0.8:3000`, and let it set `X-Forwarded-For` and `X-Forwarded-Proto`. Caddy believes these headers only from this machine and the addresses you named, and answers everyone else with 403. The installer also lets those addresses in to port 3000 in ufw. When it leaves the firewall alone, it reminds you to do that yourself.

The connection between the proxy and this machine is plain HTTP, and passwords go through it. Keep it on a private network or a VPN.

On an existing install, change the addresses with `bulwark setup`:

```bash
sudo bulwark setup --trusted-proxy 10.0.0.5 --trusted-proxy 10.0.0.6
sudo bulwark setup --trusted-proxy none
```

Each run with the flag replaces the whole list; a run without it keeps the list. A network such as `10.0.0.0/24` works too, but every machine in it can then claim any client address. `none` closes port 3000 to other machines again.

## What is where

| Path | Holds |
| --- | --- |
| `/usr/local/bin/bulwark` | The [`bulwark` command](/docs/deployment/installer/command), the updater and the installer in one binary |
| `/etc/bulwark/webmail.env` | The webmail's environment, readable by root only. Add [environment variables](/docs/getting-started/configuration/environment-reference) here; `sudo bulwark restart` applies them. |
| `/etc/bulwark/legacy-proxy.env` | The keys that open the mail logins the proxy keeps. Keep a copy with the backups: without it everyone signs in again |
| `/etc/bulwark/legacy-proxy/shared/` | The token Bulwark and the proxy share. If your mail server's certificate comes from an authority of your own, put that authority's certificate here too and set `NODE_EXTRA_CA_CERTS=/run/legacy-proxy/<file>` in `legacy-proxy.env` |
| `/etc/bulwark/install.json`, `setup.json` | What the installer set up: hostname, proxy mode, volumes, packages and firewall rules it added |
| `/etc/bulwark/settings.json` | The update settings |
| `/var/lib/bulwark/backups/` | [Backups](/docs/deployment/installer/backups) taken before updates |
| `/var/log/bulwark/` | One log per update, rollback, restart or backup |
| `/etc/caddy/Caddyfile` | Caddy's configuration. The installer writes it; the updater rewrites `bulwark-upstream.caddy` next to it when it switches containers. |
| `bulwark-data` | The Docker volume with everything the webmail writes under `/app/data` |
| `bulwark-legacy-proxy-data` | The Docker volume with the mail servers, identities, signatures and encrypted logins of the proxy |

The two webmail containers are `bulwark-webmail-a` and `bulwark-webmail-b`. One of them runs at a time; the updater starts the other one for an update.

## Uninstall

```bash
sudo bulwark uninstall
```

This stops the updater, removes the webmail containers and, if this install has one, the mail proxy, the `bulwark` binary, its services and logs, the firewall rules the installer added, and the Caddy configuration. When the installer replaced a Caddyfile of yours, the old one comes back; otherwise Caddy stops. It keeps the data volumes, the backups and `/etc/bulwark`, and prints a `docker run` command that serves the kept data on 127.0.0.1:3000. Running the installer again picks up the kept install. Docker and Caddy stay installed; the last line of the output says how to remove them.

`sudo bulwark uninstall --purge-data` also deletes the data volumes, the proxy's included, the backups and `/etc/bulwark`. On an install [taken over from Compose](/docs/deployment/installer/from-compose), it removes the old stopped container too; data in host directories stays. When a volume can't be deleted because another container uses it, the command ends with an error that names the volume and says how to delete it. It asks you to type the hostname first; `--yes` skips that question where there is no terminal. Mail stays on the mail server either way.
