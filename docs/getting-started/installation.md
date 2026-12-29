---
title: Installation
description: Pick the way to install Bulwark that fits your server, and see what each one needs and leaves to you.
edition: both
---

# Installation

Bulwark is the webmail for a mail server you already have, Stalwart or [another one with IMAP](/docs/imap-proxy). Pick the row that describes your server.

| You have | Use | What you do yourself |
| --- | --- | --- |
| A Debian or Ubuntu server for the webmail | [The installer](/docs/deployment/installer): one command, with HTTPS and automatic updates, also with an IMAP server | answer its questions |
| Proxmox VE, or another place for virtual machines | [Proxmox VE](/docs/deployment/installer/proxmox) or [the VM image](/docs/deployment/installer/vm-image), with the installer inside | answer two questions |
| Docker, and a Stalwart that runs | [Docker](/docs/deployment/docker) | HTTPS with a reverse proxy, and updates |
| Docker, and no mail server yet | [Docker Compose](/docs/deployment/docker/compose): Stalwart, Bulwark and HTTPS from one file | updates |
| Docker, and Dovecot, mailcow, a hosting provider or another IMAP server | [Use Bulwark with an IMAP server](/docs/imap-proxy): Bulwark, the Legacy Proxy and HTTPS from one file | updates |
| A web host for files only | [Bulwark Lite](/docs/getting-started/lite) | upload the new files for an update |
| Only Stalwart, and no other server | [Install on Stalwart](/docs/deployment/stalwart-app): Stalwart serves Bulwark Lite itself | set the new version for an update |
| Kubernetes | [Kubernetes](/docs/deployment/kubernetes) | the cluster |
| Node.js without Docker | [Manual deployment](/docs/deployment/manual) | HTTPS, the service and updates |

If two rows fit, take the upper one. [A few questions](/choose) help you decide, and [Editions](/docs/getting-started/editions) says what Bulwark Lite leaves out.

## What every way needs

- **A mail server.** Every way except the one for IMAP servers needs **Stalwart 1.0.3 or newer**. The devices people read mail on have to reach it over HTTPS, because the browser loads the mail straight from there. On an older Stalwart, [use Bulwark 1.22.6](/docs/deployment/updating/stalwart-1-0) until you update it.
- **Two host names**, one for the mail server and one for the webmail. These docs use `mail.example.com` for Stalwart and `webmail.example.com` for Bulwark.
- **One setting in Stalwart**, if that is your mail server, so that it accepts the webmail's address: see [Stalwart setup](/docs/getting-started/stalwart-setup).

To look at Bulwark without a server, open the [demo](https://demo.bulwarkmail.org) or start the container in [demo mode](/docs/getting-started/demo-mode).

## The setup wizard

On first start, full webmail opens the wizard unless you set `JMAP_SERVER_URL` or enable demo mode. The installer prints a link with a one-time token. With Docker, look in `docker logs bulwark`.

The token lasts an hour from when Bulwark first issues it. Restarting prints the link again without extending that hour. Bulwark issues a new token if the old one has expired or is missing.

### The token

Paste the token, or open the whole link and it is filled in.

```picture
name: setup-token
alt: The setup wizard's first screen with the setup token pasted into the field
width: 668
1 | 3 | 67.4 | The setup token from the container's log
2 | 75.7 | 87.6 | Checks the token and opens the first step
```

### Mail server

Choose **Stalwart** or **Another mail server**. For any other mail server, go on with [Use Bulwark with an IMAP server](/docs/imap-proxy#2-connect-your-mail-server).

For Stalwart, enter its address, `https://mail.example.com`, and click **Test**. It has to say **Connected.** Bulwark's server and your browser both try the address, because mail goes straight from the mail server to the browser. Any other message says what stands in the way and how to fix it.

```picture
name: setup-mail-server
alt: The wizard's Mail server step with Stalwart chosen, its address entered and the test saying Connected
width: 668
1 | 2.8 | 28.9 | Also for another server with JMAP
2 | 2.8 | 50.4 | The address has to work in people's browsers too
3 | 2.8 | 59.6 | Has to be there before you click **Next**
4 | 2.8 | 79.3 | Leave it on for Stalwart
```


| The setup says | What to do |
| --- | --- |
| … works, but browsers can't use it from here | Turn on [CORS in Stalwart](/docs/getting-started/stalwart-setup#2-allow-the-webmails-address), or give the mail server HTTPS. The message says which |
| Bulwark's server reaches …, but your browser doesn't | The name works only inside the server's network, or the browser doesn't trust the certificate |
| Your browser reaches …, but Bulwark's own server doesn't | Set [`JMAP_INTERNAL_SERVER_URL`](/docs/getting-started/configuration/environment-reference#jmap_internal_server_url-from-122) to an address that works from there, and restart Bulwark |
| Bulwark finds no mail server at …, the address in `JMAP_INTERNAL_SERVER_URL` | That variable is wrong. Correct or remove it and restart Bulwark |
| A web server asks for a password before … answers | Turn that prompt off for `/.well-known/jmap` and `/jmap` |
| This Stalwart is older than 1.0.3 | Update Stalwart, or [use Bulwark 1.22.6](/docs/deployment/updating/stalwart-1-0) until then |

### Sign-in

Click **Next** without changing anything if people sign in with their mail password. Single sign-on can be added at any time, see [Authentication](/docs/getting-started/configuration/authentication). With an IMAP server, this step isn't there.

```picture
name: setup-sign-in
alt: The wizard's Sign-in step with single sign-on turned on, the client ID and issuer URL filled in and the redirect URI to register
width: 668
1 | 2.7 | 30.7 | Turns on single sign-on. Leave it off to sign in with mail passwords only
2 | 3 | 44.5 | Register this address at the provider
3 | 3 | 57.4 | From your identity provider
```

### Admin password

Choose the password for the admin console at `/admin`, at least 8 characters.

```picture
name: setup-admin-password
alt: The wizard's last step with the admin password typed twice, More settings folded and the Apply and finish button
width: 668
1 | 3 | 44.2 | The password for the admin console at /admin
2 | 2.7 | 76.5 | Optional settings. The defaults are fine
3 | 69.2 | 92.5 | Saves everything. Then **Sign in to your mailbox** opens the login page, and the admin console is one click away
```

**More settings** has the session secret (generated for you), settings sync, usage stats (off), logs, branding and **Lock the configuration after setup**. If a part can't be saved, More settings opens and names the part and the reason.

After that, people sign in at `https://webmail.example.com` with their email address and mail password.

To configure Bulwark from a file or your deployment tool instead, set `JMAP_SERVER_URL` in its environment. That skips the wizard; [Configuration](/docs/getting-started/configuration) has the rest.

## The older setup script

`setup.sh` installs from a checkout with Node.js, Docker or Docker Compose and sets up no updates. For a server, use the [installer](/docs/deployment/installer) instead. From 1.26, the script refuses Node.js 26.0.0 to 26.15.0, and with Docker or Docker Compose it publishes the port on `127.0.0.1` only, for a reverse proxy on the same machine.

The address below serves the script of the latest release:

```bash
curl -fsSL https://bulwarkmail.org/install | bash -s -- --dry-run   # shows what it would do
curl -fsSL https://bulwarkmail.org/install | bash
```
