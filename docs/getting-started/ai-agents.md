---
title: Install guide for AI agents
description: "Steps an AI agent can follow to install Bulwark for a person: what to ask, exact commands, how to check each step and what never to do."
edition: both
---

# Install guide for AI agents

Follow the steps in order and don't skip the checks. If you are a person, read [Installation](/docs/getting-started/installation) instead.

The steps for Stalwart were run on Ubuntu 24.04 with Bulwark 1.25.1 and Stalwart 1.0.3 on 25 December 2026.

## Rules

- Never delete mail, a data volume, a database or a configuration file. Bulwark's data is in the Docker volume `bulwark-data`. Don't run `docker volume rm`, `docker compose down -v`, `docker system prune --volumes` or `bulwark uninstall --purge-data`.
- Never ask for a password, token or private key in the chat, and never print one. The person types passwords into Bulwark's own pages. When a command needs a secret, let the person run it, or read it from a file only they can read.
- The setup link holds a one-time secret. Give it only to the person who asked for the install. Don't put it into a ticket, a log or a commit.
- Never open a port on the firewall besides 80 and 443, and never publish port 3000 or 8080 to the internet. In `docker run` and Compose, write `127.0.0.1:3000:3000`.
- Don't turn off certificate checks, the firewall or SELinux to get past an error.
- Ask before you change the mail server, DNS records, an existing web server or an existing Bulwark. Say what will change and how to undo it.
- If a check gives another result than this page says, stop and use its "If not" line. Don't guess.

## 1. Ask the person

Ask these first, in one message:

1. Which mail server do you have? Stalwart, another one such as Dovecot or mailcow, a mailbox at a provider, or none yet?
2. What is its address, such as `https://mail.example.com`?
3. Which name should the webmail have, such as `webmail.example.com`? Can you change the DNS for it?
4. Where should it run? A Debian or Ubuntu server only for this, a server that already has a web server or Docker, or only web hosting for files?
5. Do you need plugins, an admin page, single sign-on or notifications for a closed tab?

Then pick one way:

| Answers | Way |
| --- | --- |
| Stalwart, and a Debian 12 or 13 or Ubuntu 22.04 or 24.04 server with nothing on ports 80 and 443 | [The installer](#3a-the-installer) |
| Stalwart, and a server with its own web server or proxy | [The installer behind a proxy](#3b-the-installer-behind-a-proxy), or [Docker](#3c-docker) on other systems |
| Stalwart, only web hosting, and "no" to question 5 | [Bulwark Lite](/docs/getting-started/lite) |
| Another IMAP server | [IMAP server](#imap-server) |
| No mail server | Set up a mail server first. That needs its own decision about DNS, IP reputation and backups. See [Stalwart's guide](https://stalw.art/docs/install/) |

If the person only wants to look at it, send them to the [demo](https://demo.bulwarkmail.org).

## 2. Check the mail server

Run this on the machine that will run Bulwark. Replace the address.

```bash
curl -sL https://mail.example.com/.well-known/jmap | head -c 200
```

Right: JSON that starts with `{"capabilities":` or an answer that says you have to sign in.

If not:

- `Could not resolve host`: the name is wrong or has no DNS record.
- A certificate error: the mail server needs a certificate from a public authority, such as Let's Encrypt. Bulwark refuses others too.
- A web page or `404`: this is not the JMAP address. Ask for the address of Stalwart's web admin and try its host name.

Ask the person for the Stalwart version, or read it where Stalwart runs in Docker, with the container's name:

```bash
docker exec stalwart stalwart --version
```

Right: `1.0.3` or newer. On an older server, stop: the person either [updates Stalwart](/docs/deployment/updating/stalwart-1-0) first or uses Bulwark 1.22.6 (Docker tag `1.22`) until then.

The browser talks to Stalwart directly, so Stalwart has to allow the webmail's address:

```bash
curl -s -o /dev/null -D - -X OPTIONS https://mail.example.com/jmap \
  -H 'Origin: https://webmail.example.com' \
  -H 'Access-Control-Request-Method: POST' | grep -i access-control-allow-origin
```

Right: a line `access-control-allow-origin: *`. If there is no such line, ask the person to turn on **Permissive CORS policy** in Stalwart's web admin under **Settings > Network > HTTP > Security**. [Stalwart setup](/docs/getting-started/stalwart-setup#cors-configuration) has the command for it. If webmail and Stalwart share one address, you don't need it.

## 3a. The installer

For a server that runs nothing else on ports 80 and 443. First the DNS record of the webmail's name has to point at this server:

```bash
getent hosts webmail.example.com
curl -s https://api.ipify.org; echo
```

Right: both show the same address. If not, ask the person to add or correct the A record, and wait until it shows.

Then run the installer. It checks the machine first and changes nothing when a check fails:

```bash
curl -fsSL https://bulwarkmail.org/install.sh -o /tmp/bulwark-install.sh
sudo sh /tmp/bulwark-install.sh --hostname webmail.example.com --jmap-url https://mail.example.com
```

It takes a few minutes. Don't stop it, and give your tool a time limit of at least 10 minutes. If it was cut off, run the same command again: it picks up where it was.

Right: it ends with "Bulwark Webmail … runs at https://webmail.example.com" and a setup link.

If not: it prints what failed and how to fix it, for example that port 80 is in use or a name doesn't resolve. Fix that and run it again. [All messages](/docs/deployment/installer#before-it-changes-anything). If port 80 or 443 belongs to a web server the person needs, use 3b.

Check it:

```bash
curl -s https://webmail.example.com/api/health
sudo bulwark status
```

Right: `{"status":"healthy",…}` and a line that starts with `Running`. Continue with step 4.

## 3b. The installer behind a proxy

For a Debian or Ubuntu server where another web server already has ports 80 and 443:

```bash
curl -fsSL https://bulwarkmail.org/install.sh -o /tmp/bulwark-install.sh
sudo sh /tmp/bulwark-install.sh --no-caddy --jmap-url https://mail.example.com
curl -s http://127.0.0.1:3000/api/health
```

Right: `{"status":"healthy",…}`.

Then the existing web server has to pass the webmail's name to `http://127.0.0.1:3000`, over HTTPS. [Reverse proxy](/docs/deployment/docker/reverse-proxy) has the lines for Caddy, nginx and Traefik. Show the person the change before you make it, test the configuration (`nginx -t` or `caddy validate`) and reload instead of restarting. The setup link the installer prints starts with `http://127.0.0.1:3000`. Replace that part with `https://webmail.example.com`.

## 3c. Docker

For any other system with Docker on amd64 or arm64:

```bash
docker run -d --name bulwark --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v bulwark-data:/app/data \
  ghcr.io/bulwarkmail/webmail:latest
sleep 5
curl -s http://127.0.0.1:3000/api/health
```

Right: `{"status":"healthy",…}`. If not, `docker logs bulwark` says why. `port is already allocated` means another program has port 3000: use `127.0.0.1:3001:3000`.

Put a web server with HTTPS in front as in 3b. Read the setup link:

```bash
docker logs bulwark 2>&1 | grep -A3 'SETUP REQUIRED'
```

Replace `http://<host>:3000` in it with the webmail's HTTPS address. This way has no automatic updates. Tell the person, and show them [Updating](/docs/deployment/updating).

## 4. Hand over the setup

Give the person the setup link and tell them:

- The token lasts an hour. If it expires or goes missing, run `sudo bulwark restart` (installer) or `docker restart bulwark`. An earlier restart keeps the same token and expiry.
- The wizard asks for the mail server, the kind of sign-in and an admin password. They choose the password themselves and don't tell you.
- Afterwards everyone signs in with their mail address and mail password.

Don't open the link yourself.

## 5. Check the result

Ask the person to sign in and to say what they see. Then check:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://webmail.example.com/
```

Right: `200`. If it is `307` to `/setup`, the wizard isn't finished.

| What the person sees | What to do |
| --- | --- |
| A message about CORS on the sign-in page | Step 2, the last check |
| "Bulwark needs Stalwart 1.0.3 or later" | Step 2, the version |
| A wrong password, though it is right | Ask them to sign in to Stalwart's own page with it. If that works, Stalwart may have banned Bulwark's address after failed sign-ins, see [Client address](/docs/getting-started/stalwart-setup#client-address) |
| An empty page or a certificate warning | Check the DNS record and the certificate of the webmail's name |
| Something else | [Troubleshooting](/docs/guides/troubleshooting), or search these docs at `https://bulwarkmail.org/mcp` |

## 6. Report

Tell the person, in a few lines:

- the address of the webmail and of the admin page (`/admin`)
- how it updates: by itself at night (installer) or by hand (Docker)
- what you changed on the machine and on the mail server
- where the data is (`bulwark-data`) and that it needs a backup. The installer makes one before every update
- how to remove it: `sudo bulwark uninstall` keeps the data

## IMAP server

For Dovecot, mailcow, a hosting provider or any other IMAP server. One Compose file starts Bulwark, the Legacy Proxy, which translates to IMAP, and a web server with HTTPS. On Debian or Ubuntu with nothing on ports 80 and 443, the installer is the shorter way and brings automatic updates: do [3a](#3a-the-installer) with `--mail-server other` in place of `--jmap-url https://mail.example.com`, then go on with [Hand over the setup](#hand-over-the-setup). The person connects the mail server in the browser, so you never need a mail password. These steps were run with Legacy Proxy 1.2.0 and Bulwark 1.26.0 against Dovecot, Postfix and Radicale on 25 December 2026, not against a real mailcow or hosting provider.

### Tell the person first

- There are no files and no single sign-on this way. Filters and out-of-office replies need ManageSieve on the mail server, contacts CardDAV, calendars CalDAV.
- Microsoft 365 and Outlook.com don't work. Gmail and mailboxes with two-factor sign-in need an app password.
- The proxy stores the mail passwords of the people who sign in, encrypted, on this server. No third party has audited it.
- The Compose file has no automatic updates; the installer does.

Go on when they agree. Then ask for the name the webmail should have, and make sure they have an email address and password of one mailbox at hand for a test. They keep the password to themselves.

### Check the server

```bash
docker compose version --short
sudo ss -ltnp '( sport = :80 or sport = :443 )'
getent hosts webmail.example.com
curl -s https://api.ipify.org; echo
```

Right: Compose `2.24` or newer, no line below the heading of the second command, and the same address from the last two.

If not:

- `docker: command not found`, or Compose is older: install Docker from [Docker's own packages](https://docs.docker.com/engine/install/), after asking.
- Something listens on port 80 or 443: the person has a web server there. Don't stop it. Use [the proxy alone](/docs/imap-proxy#if-you-already-run-bulwark) with [Docker](#3c-docker) for Bulwark, and send the paths under [One name for both](/docs/imap-proxy#one-name-for-both) to the proxy.
- The addresses differ: ask the person to add or correct the A record, and wait until it shows.

### Start it

Use a new, empty folder. If a folder `bulwark` with a `compose.yml` is already there, stop and ask.

```bash
mkdir bulwark && cd bulwark
curl -fsSL -o compose.yml https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.bulwark.yml
echo "DOMAIN=webmail.example.com" > .env
docker compose up -d --wait
```

Check it:

```bash
curl -s https://webmail.example.com/api/health; echo
curl -sL -o /dev/null -w '%{http_code}\n' https://webmail.example.com/.well-known/jmap
```

Right: `{"status":"healthy",…}`, then `401`. The `401` is the proxy asking for a login.

If not:

- A certificate error in the first minute: wait and try again. After that, `docker compose logs caddy` says why Let's Encrypt refused, most often the DNS record or a closed port 80.
- A container isn't running: `docker compose ps`, then `docker compose logs` with its name.

### Hand over the setup

Tell the person to do this, in this order. Don't open the page yourself, and don't copy the token into the chat. The person reads it on the server with `docker compose logs webmail`; the installer prints a link with the token in it. If only you can reach the server, give the token once, only to that person. It stops working when the setup is done.

1. Open `https://webmail.example.com/setup` and enter the **Token**. It lasts an hour. `docker compose restart webmail` prints the link in the log again. It replaces a missing or expired token and keeps the original expiry otherwise.
2. Enter their email address, click **Next**, check that **Domains** has every domain of the mail server, and click **Next** again.
3. Enter the mailbox's password and click **Test**. When every line says **Works**, click **Save**.
4. Choose a password for Bulwark's admin page and click **Apply and finish**.
5. Click **Sign in to your mailbox** and sign in with the email address and mail password.

If the test in step 3 fails, the page says what is wrong and how to fix it. Ask the person for that text, not for the password.

### Check the result

This asks the proxy for its state. The token stays inside the container:

```bash
docker compose exec -T legacy-proxy sh -c 'wget -qO- --header "Authorization: Bearer $(cat /run/legacy-proxy/token)" --header "Content-Type: application/json" --post-data "{}" http://127.0.0.1:8080/api/admin/v1/check'
```

Right: every service has `"reachable":true`. An empty list means that no mail server is saved yet. For a service that isn't reachable, the answer says why and what to do.

On an install made by the installer, run `sudo bulwark status` instead. Right: a line that starts with `Mail proxy` and ends with `healthy`.

Then [report](#6-report) as above, with these differences:

- The mail server's settings are in the admin console, under **Server > IMAP mail servers**.
- With the Compose file, updates are by hand, in the folder `bulwark`: `docker compose pull && docker compose up -d`.
- With the Compose file, the data is in the Docker volumes `bulwark_bulwark-data` and `bulwark_proxy-data`. The second one holds the key to the stored mail passwords, so keep its backup as safe as the passwords. With the installer, they are `bulwark-data` and `bulwark-legacy-proxy-data`, and the key is in `/etc/bulwark/legacy-proxy.env`.
- With the Compose file, `docker compose down` stops everything and keeps the data. Never add `-v`: that deletes it.
