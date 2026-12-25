---
title: Installation
description: Pick the way to install Bulwark that fits your server, and see what each one needs and leaves to you.
edition: both
---

# Installation

Bulwark is the webmail for a mail server you already have, Stalwart or [another one with IMAP](/docs/imap-proxy). Pick the row that describes your server; each page takes you from there to an open inbox.

| You have | Use | What you do yourself |
| --- | --- | --- |
| A Debian or Ubuntu server for the webmail | [The installer](/docs/deployment/installer): one command, with HTTPS and automatic updates | nothing but two answers |
| Proxmox VE, or another place for virtual machines | [Proxmox VE](/docs/deployment/installer/proxmox) or [the VM image](/docs/deployment/installer/vm-image), with the installer inside | nothing but two answers |
| Docker, and a Stalwart that runs | [Docker](/docs/deployment/docker) | HTTPS with a reverse proxy, and updates |
| Docker, and no mail server yet | [Docker Compose](/docs/deployment/docker/compose): Stalwart, Bulwark and HTTPS from one file | updates |
| Docker, and Dovecot, mailcow, a hosting provider or another IMAP server | [Use Bulwark with an IMAP server](/docs/imap-proxy): Bulwark, the Legacy Proxy and HTTPS from one file | updates |
| A web host for files only | [Bulwark Lite](/docs/getting-started/lite) | upload the new files for an update |
| Only Stalwart, and no other server | [Install on Stalwart](/docs/deployment/stalwart-app): Stalwart serves Bulwark Lite itself | set the new version for an update |
| Kubernetes | [Kubernetes](/docs/deployment/kubernetes) | the cluster |
| Node.js without Docker | [Manual deployment](/docs/deployment/manual) | HTTPS, the service and updates |

If two rows fit, take the upper one. [A few questions](/choose) also lead to an answer, and [Editions](/docs/getting-started/editions) says what Bulwark Lite leaves out.

## What every way needs

- **A mail server.** For every way but the one with an IMAP server that is **Stalwart 1.0.3 or newer**, with its address reachable over HTTPS from the devices people read mail on. The browser loads the mail straight from there. On an older Stalwart, [use Bulwark 1.22.3](/docs/deployment/updating/stalwart-1-0) until it is updated.
- **Two host names**, one for the mail server and one for the webmail. These docs use `mail.example.com` for Stalwart and `webmail.example.com` for Bulwark throughout.
- **One setting in Stalwart**, if that is your mail server, that lets the webmail's address talk to it, on [Stalwart setup](/docs/getting-started/stalwart-setup).

To look at Bulwark without a server, open the [demo](https://demo.bulwarkmail.org) or start the container in [demo mode](/docs/getting-started/demo-mode).

## The setup wizard

Bulwark (not Lite) is set up in the browser on its first start. It prints a link with a one-time token: the installer shows it at the end, and with Docker it is in `docker logs bulwark`. The token is valid for an hour; restart the container for a new one.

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

Enter Stalwart's address, `https://mail.example.com`, and click **Test**. It has to say **Connected: this looks like a JMAP server.** The other messages say what is wrong: the name can't be found, the server refused the connection, or its certificate isn't trusted.

```picture
name: setup-mail-server
alt: The wizard's Mail server step: the address https://mail.example.com is filled in, the test has passed and the Stalwart features are on
width: 668
1 | 3 | 43.7 | The address of your mail server
2 | 3 | 54.3 | Test says whether Bulwark reaches it
3 | 2.7 | 76.9 | On when the server is Stalwart
```

### Sign-in

Click **Next** without changing anything if people sign in with their mail password. Single sign-on can be added at any time, see [Authentication](/docs/getting-started/configuration/authentication).

```picture
name: setup-sign-in
alt: The wizard's Sign-in step with single sign-on turned on, the client ID and issuer URL filled in and the redirect URI to register
width: 668
1 | 2.7 | 31 | Turns on single sign-on. Leave it off to sign in with mail passwords only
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
2 | 2.7 | 76.5 | Session secret, usage stats, logs and branding. The defaults are fine
3 | 69.2 | 92.5 | Saves everything and opens the login page
```

**More settings** on the last step holds what nearly everyone leaves as it is: the session secret (generated for you), settings sync, usage stats (off), logs, branding and **Lock the configuration after setup**. Everything is saved when you click **Apply and finish**. If a part can't be saved, More settings opens and names the part and the reason.

After that, people sign in at `https://webmail.example.com` with their Stalwart address and password.

To configure Bulwark from a file or your deployment tool instead, set `JMAP_SERVER_URL` in its environment. That skips the wizard; [Configuration](/docs/getting-started/configuration) has the rest.

## The older setup script

`setup.sh` from the repository installs from a checkout with Node.js, Docker or Docker Compose and sets up no updates. For a server, use the [installer](/docs/deployment/installer) instead. From the release after 1.25.1, the script refuses Node.js 26.0.0 to 26.15.0, and with Docker or Docker Compose it publishes the port on `127.0.0.1` only, for a reverse proxy on the same machine.

```bash
curl -fsSL https://bulwarkmail.org/install | bash -s -- --dry-run   # shows what it would do
curl -fsSL https://bulwarkmail.org/install | bash
```
