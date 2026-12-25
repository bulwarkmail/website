---
title: Use Bulwark with an IMAP server
description: "Bulwark for Dovecot, mailcow, a hosting provider or any other IMAP server: start it, connect the mail server in the browser, and sign in."
---

# Use Bulwark with an IMAP server

Bulwark can use the mail server you already have, as long as it speaks IMAP and SMTP. A second program, the Legacy Proxy, runs next to it: Bulwark speaks JMAP, the proxy translates. Your mail stays where it is, and nothing is moved.

You get mail, folders, search and sending. Filters and out-of-office replies need ManageSieve on the mail server, contacts need CardDAV and calendars CalDAV. There are no files.

If your mail server is Stalwart, you don't need any of this: [install Bulwark](/docs/getting-started/installation) and point it at Stalwart.

## What you need

- A Linux server with Docker and Compose 2.24 or newer, and ports 80 and 443 free.
- A name for the webmail that points to this server, such as `webmail.example.com`.
- A mail server with IMAP and SMTP that this server can reach. Its certificate has to be valid.
- The address and password of one mailbox, for a test.

## 1. Start Bulwark and the proxy

One Compose file starts both, and a web server with HTTPS in front. Put in your own name for `webmail.example.com`, here and below:

```bash
mkdir bulwark && cd bulwark
curl -fsSL -o compose.yml https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.bulwark.yml
echo "DOMAIN=webmail.example.com" > .env
docker compose up -d
```

The certificate comes from Let's Encrypt.

To try it on your own computer first, leave out the `echo` line and use `http://bulwark.localhost` below. Without `DOMAIN` only that computer can reach it.

To try it in your home network, write `BIND=0.0.0.0` into `.env` in place of `DOMAIN`, and use `http://<address of the server>` below. Without HTTPS, anyone in that network can read the passwords and mail on their way. If the server uses the ufw firewall, run `sudo ufw allow 80/tcp` as well. Bulwark opens that address from its container, and its setup hangs at "Testing…" when the firewall blocks it.

`BIND` can also be a single address of the server, with or without `DOMAIN`. With `DOMAIN` alone, the ports are open on every IPv4 address; for a server with IPv6 only, set `BIND=[::]`.

## 2. Connect your mail server

1. Show the two codes for the setup, one from each program:

   ```bash
   docker compose logs legacy-proxy webmail
   ```

2. Open `https://webmail.example.com/proxy/`, enter the **Setup code** and choose an admin password.
3. Enter an email address of your mail server and click **Find**. The proxy looks for the servers, ports and encryption. **Change** corrects what isn't right.

```picture
name: imap-mail-server
alt: The proxy's setup page with a Dovecot server found, and server, port and encryption for mail, sending, filters, contacts and calendars
width: 600
1 | 83 | 22.9 | Corrects the server, the port or the encryption
2 | 57.5 | 46.5 | Untick what your mail server doesn't have
3 | 25 | 83.8 | Who may sign in here, and the name the mail server expects
```

4. Click **Next** and test it with a mailbox. The password is used for this test and not saved, and no mail is sent. Each service shows whether it works and, if not, what to change.

```picture
name: imap-mailbox-test
alt: The proxy's test page with an address and a password filled in, and Works under every service
width: 600
1 | 25.4 | 35.1 | Signs in to each service once
2 | 35 | 42.8 | When a line says something else, it also says what to change
3 | 79.2 | 95 | Saves the server
```

5. Click **Save** and enter the admin password once more. The page shows the address Bulwark needs.

## 3. Set up Bulwark

1. Open `https://webmail.example.com/setup` and paste the **Token** from the log. Without HTTPS, click **Continue over HTTP** first. The token works for an hour; `docker compose restart webmail` makes a new one.
2. Under **JMAP server URL**, enter `https://webmail.example.com` and click **Test**.
3. Bulwark 1.25 says "We reached the server, but it doesn't look like a JMAP endpoint", because the proxy tells nothing without a login. Tick **I'm sure this is the right URL, continue anyway**.
4. Turn off **Enable Stalwart-specific features**. They need Stalwart.
5. Leave the sign-in step as it is, choose a password for Bulwark's admin page and click **Apply and finish**.

## 4. Sign in

Open `https://webmail.example.com` and sign in with an email address and its mail password. Then send a mail to yourself.

| What you see | What to do |
| --- | --- |
| The browser warns about the certificate, or nothing answers | The name doesn't point to this server yet, or ports 80 and 443 are closed. `docker compose logs caddy` says which |
| `docker compose up` says "address already in use" | Another program on the server uses port 80 or 443, often an Apache or nginx. Stop it, then run `docker compose up -d --force-recreate`. Without `--force-recreate` the containers start, but nobody can reach them |
| The proxy's page finds no mail server | Enter the settings by hand. Your mail provider lists them under "IMAP" or "mail program" |
| The test says the password is wrong, but it is right | With two-factor sign-in, the mailbox needs an app password. Some servers want only the part before the @: choose that under **More settings** |
| Bulwark refuses a password that worked in the test | Open `https://webmail.example.com/proxy/` and check that the server is **Reachable** and serves this address |
| Something else | `docker compose logs legacy-proxy webmail`, then [Troubleshooting](/docs/guides/troubleshooting) |

## Limits

- An email is in one folder at a time, as on IMAP.
- New mail shows up at once in the inbox. The counts of other folders follow within 30 seconds.
- Contacts and calendars can't be shared, and an event can't be moved to another calendar.
- People sign in with their mail password. Single sign-on doesn't work.
- Microsoft 365 and Outlook.com don't work, because they no longer let mail programs sign in with a password. [Gmail](/docs/imap-proxy/gmail) needs an app password.
- The proxy stores the mail passwords encrypted, so it can keep watching for new mail. The key is on the same server unless you [move it](/docs/imap-proxy/security#data-at-rest).
- No third party has audited the proxy.

[Supported features](/docs/imap-proxy/reference) has the full list.

The steps on this page were run with Legacy Proxy 1.2.0 and Bulwark 1.25.1 against Dovecot 2.3, Postfix and Radicale. They were not run against a real mailcow or a real hosting provider, and Bulwark Lite was not tried with the proxy. If yours needs something else, please [say so](https://github.com/bulwarkmail/legacy-proxy/issues).

## If you already run Bulwark

Start the proxy alone:

```bash
mkdir legacy-proxy && cd legacy-proxy
curl -fsSL -o compose.yml https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.prod.yml
docker compose up -d
docker compose logs legacy-proxy
```

It listens on port 8080 of the server itself. The browser talks to the proxy directly, so it needs an address people can reach, with HTTPS when Bulwark has HTTPS. Two ways:

- **The same name as Bulwark.** One certificate is enough. See [below](#one-name-for-both).
- **A name of its own**, such as `jmap.example.com`: pass it to `http://127.0.0.1:8080` in your web server.

Either way, set `TRUST_PROXY` in a `.env` file next to the Compose file, see [Reverse proxy](/docs/imap-proxy/configuration#reverse-proxy). Then connect the mail server as in [step 2](#2-connect-your-mail-server), and enter the address the page shows as Bulwark's JMAP server URL. To add it next to a Stalwart you already use, see [A server for extra accounts only](/docs/guides/multi-account#a-server-for-extra-accounts-only).

### One name for both

Send these paths to the proxy and everything else to Bulwark. In Caddy:

```caddy
webmail.example.com {
    @proxy path /.well-known/jmap /jmap /jmap/* /proxy /proxy/*
    reverse_proxy @proxy 127.0.0.1:8080
    reverse_proxy 127.0.0.1:3000
}
```

In nginx, inside the `server` block that already serves Bulwark:

```nginx
location ~ ^/(\.well-known/jmap$|jmap(/|$)|proxy(/|$)) {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 1h;
    client_max_body_size 50m;
}
```

`proxy_buffering off` lets new mail show up at once.

## Change it later

`https://webmail.example.com/proxy/` shows the mail servers and whether they answer. There you add, change, test and remove servers and change the admin password. With several servers, one can serve every address and the others the domains you enter.

```picture
name: imap-proxy-servers
alt: The proxy's page with one mail server that serves every address and is reachable
width: 600
1 | 73.8 | 17.9 | Adds another mail server
2 | 24.2 | 67.6 | Whether the server answers now
3 | 40 | 82.6 | Tests it with a mailbox, changes it or removes it
```

When the page runs at the same address as Bulwark, as with the Compose file above, every change of a server asks for the admin password.

### Changing a server

The proxy keeps the logins of the people who use it, so that new mail reaches them. A stored login only goes to the server it was made for. When a change would send logins somewhere else, the proxy erases the stored logins of that server, and people sign in again. That is the case when:

- the host, the port or the path of a service changes,
- its encryption gets weaker, or
- you turn on a service that was off.

**People keep what they set up:** after signing in again they find their identities, signatures and folder order as they were. Bulwark signs in again by itself for people who are signed in to it.

If the proxy finds the same mails at the new place, push notifications go on too. If not, it deletes the devices that were registered for them, unfinished uploads and what it had cached of the mail. Mail programs register again by themselves.

The page says so before you save:

```picture
name: imap-server-moved
alt: The proxy's test page for a changed server, with the notice that saving signs two people out and that they keep their identities and signatures
width: 600
1 | 30 | 75.5 | How many people are signed in now and have to do it again
2 | 40 | 87.2 | Saves without a test
```

Other domains, a service turned off or better encryption sign nobody out.

### Removing a server

Removing a server signs out everyone who used it. It also deletes what the proxy keeps for them: their stored logins, identities, signatures, the order of their folders and their push notifications. **This can't be undone.** Mail, filters, contacts and calendars stay on the mail server.

```picture
name: imap-server-remove
alt: The question before a server is removed, which says what is deleted and that it can't be undone
width: 400
1 | 13 | 65.5 | How many accounts are deleted
```

So don't remove a server to add it again with another address: change it. If another server serves every address, the people of the removed one sign in there from then on; the page says that too.

### A forgotten admin password

Run this. The log then has a new setup code, and the mail servers stay as they are:

```bash
docker compose exec legacy-proxy node dist/admin/reset-password.js
docker compose restart legacy-proxy
```

Use the command, and don't delete `settings.json` instead: a running proxy still has the password in memory and writes it back with the next change.

Some things are set by file or environment variable instead, see [Configure the proxy](/docs/imap-proxy/configuration): [finding the servers of other domains](/docs/imap-proxy/configuration#discovery), a contacts or calendar login that differs from the mail login, a certificate of your own authority, and the [Gmail API](/docs/imap-proxy/gmail).

## Backups and stored logins

The mail stays on your mail server. What the proxy keeps is in the Docker volume `proxy-data`: the mail servers, the identities, signatures and folder order of the people who sign in, and their mail passwords, encrypted.

- **The key to those passwords is in the same volume.** Anyone who gets a copy of it (a backup, a snapshot, an old disk) can open them. Encrypt your backups, or [keep the key apart](/docs/imap-proxy/security#data-at-rest) in `VAULT_KEY`.
- **Without the key the stored logins can't be opened.** Bring it along when you move to another machine. If it is lost, people sign in again.
- **Accounts without a mail server are deleted after 30 days.** That happens when you take a server out of `providers.json` or rename it there, or move from that file to the page. Whoever signs in again with their email address in that time keeps their identities and signatures, if the new server has their domain in its list or the proxy finds the same mails there. So enter your domains at the server before people sign in. The log warns about them at each start, see [Mail servers by file](/docs/imap-proxy/configuration#mail-servers-by-file). Mail isn't touched.

Bulwark's own data is in the volume `bulwark-data`, see [What survives an upgrade](/docs/deployment/updating#what-survives-an-upgrade).

## Update

```bash
docker compose pull
docker compose up -d
```

The Compose files follow the 1.x releases. Read [Upgrading](/docs/imap-proxy/upgrading) first. The installer's automatic updates don't cover this way of running Bulwark.
