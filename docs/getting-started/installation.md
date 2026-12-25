---
title: Installation
description: Pick the way to install Bulwark that fits your server, and see what each one needs and leaves to you.
edition: both
---

# Installation

Bulwark is the webmail for a mail server you already have. Pick the row that describes your server; each page takes you from there to an open inbox.

| You have | Use | What you do yourself |
| --- | --- | --- |
| A Debian or Ubuntu server for the webmail | [The installer](/docs/deployment/installer): one command, with HTTPS and automatic updates | nothing but two answers |
| Proxmox VE, or another place for virtual machines | [Proxmox VE](/docs/deployment/installer/proxmox) or [the VM image](/docs/deployment/installer/vm-image), with the installer inside | nothing but two answers |
| Docker, and a mail server that runs | [Docker](/docs/deployment/docker) | HTTPS with a reverse proxy, and updates |
| Docker, and no mail server yet | [Docker Compose](/docs/deployment/docker/compose): Stalwart, Bulwark and HTTPS from one file | updates |
| A web host for files only | [Bulwark Lite](/docs/getting-started/lite) | upload the new files for an update |
| Only Stalwart, and no other server | [Install on Stalwart](/docs/deployment/stalwart-app): Stalwart serves Bulwark Lite itself | set the new version for an update |
| Kubernetes | [Kubernetes](/docs/deployment/kubernetes) | the cluster |
| Node.js without Docker | [Manual deployment](/docs/deployment/manual) | HTTPS, the service and updates |

If two rows fit, take the upper one. [A few questions](/choose) also lead to an answer, and [Editions](/docs/getting-started/editions) says what Bulwark Lite leaves out.

## What every way needs

- **Stalwart 1.0.3 or newer**, with its address reachable over HTTPS from the devices people read mail on. The browser loads the mail straight from there. On an older Stalwart, [use Bulwark 1.22.3](/docs/deployment/updating/stalwart-1-0) until it is updated. Other mail servers with IMAP need the [Legacy Proxy](https://github.com/bulwarkmail/legacy-proxy) in between.
- **Two host names**, one for the mail server and one for the webmail. These docs use `mail.example.com` for Stalwart and `webmail.example.com` for Bulwark throughout.
- **One setting in Stalwart** that lets the webmail's address talk to it, on [Stalwart setup](/docs/getting-started/stalwart-setup).

To look at Bulwark without a server, open the [demo](https://demo.bulwarkmail.org) or start the container in [demo mode](/docs/getting-started/demo-mode).

## The setup wizard

Bulwark (not Lite) is set up in the browser on its first start. It prints a link with a one-time token: the installer shows it at the end, and with Docker it is in `docker logs bulwark`. The token is valid for an hour; restart the container for a new one.

| Step | What you enter |
| --- | --- |
| Mail server | Stalwart's address, `https://mail.example.com`. **Test** has to say **Connected: this looks like a JMAP server.** |
| Sign-in | Nothing for sign-in with a password. OAuth / OpenID Connect can wait, see [Authentication](/docs/getting-started/configuration/authentication) |
| Admin password | The password for the admin console at `/admin` |

**More settings** on the last step holds what nearly everyone leaves as it is: the session secret (generated for you), settings sync, usage stats (off), logs, branding and **Lock the configuration after setup**. Everything is saved when you click **Apply and finish**. If a part can't be saved, More settings opens and names the part and the reason.

After that, people sign in at `https://webmail.example.com` with their Stalwart address and password.

To configure Bulwark from a file or your deployment tool instead, set `JMAP_SERVER_URL` in its environment. That skips the wizard; [Configuration](/docs/getting-started/configuration) has the rest.

## The older setup script

`setup.sh` from the repository installs from a checkout with Node.js, Docker or Docker Compose and sets up no updates. For a server, use the [installer](/docs/deployment/installer) instead. From the release after 1.25.1, the script refuses Node.js 26.0.0 to 26.15.0, and with Docker or Docker Compose it publishes the port on `127.0.0.1` only, for a reverse proxy on the same machine.

```bash
curl -fsSL https://bulwarkmail.org/install | bash -s -- --dry-run   # shows what it would do
curl -fsSL https://bulwarkmail.org/install | bash
```
