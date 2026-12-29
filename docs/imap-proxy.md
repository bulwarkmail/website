---
title: Use Bulwark with an IMAP server
description: "Bulwark for Dovecot, mailcow, a hosting provider or any other IMAP server: start it, connect the mail server in the browser, and sign in."
---

# Use Bulwark with an IMAP server

Bulwark works with the mail server you already have if it speaks IMAP and SMTP. Bulwark itself speaks JMAP, so a second program, the Legacy Proxy, runs next to it and translates. Your mail stays where it is.

You get mail, folders, search and sending. Filters and out-of-office replies need ManageSieve on the mail server, contacts need CardDAV and calendars CalDAV. There are no files.

If your mail server is Stalwart, you don't need the proxy: [install Bulwark](/docs/getting-started/installation).

## What you need

- A Linux server with Docker and Compose 2.24 or newer, and ports 80 and 443 free.
- A name for the webmail that points to this server, such as `webmail.example.com`.
- A mail server with IMAP and SMTP that this server can reach. Its certificate has to be valid.
- The address and password of one mailbox, for a test.

## 1. Start Bulwark and the proxy

On a Debian or Ubuntu server, the [installer](/docs/deployment/installer) does this step for you, with automatic updates for both programs:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh -s -- --mail-server other --hostname webmail.example.com
```

Open the link it prints and go on with [step 2](#2-connect-your-mail-server). With Docker on another system, use the Compose file below.

One Compose file starts both, with an HTTPS web server in front. Replace `webmail.example.com` with your own name, here and below:

```bash
mkdir bulwark && cd bulwark
curl -fsSL -o compose.yml https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.bulwark.yml
echo "DOMAIN=webmail.example.com" > .env
docker compose up -d
```

The certificate comes from Let's Encrypt.

To try it on your own computer first, leave out the `echo` line and use `http://bulwark.localhost` below. Only that computer can reach it then.

To try it in your home network, write `BIND=0.0.0.0` into `.env` in place of `DOMAIN`, and use `http://<address of the server>` below. Without HTTPS, anyone in that network can read the passwords and mail on their way. If the server uses the ufw firewall, also run `sudo ufw allow 80/tcp`. Otherwise Bulwark's setup hangs at "Testing…".

`BIND` can also be a single address of the server, with or without `DOMAIN`. With `DOMAIN` alone, the ports are open on every IPv4 address; for a server with IPv6 only, set `BIND=[::]`.

## 2. Connect your mail server

1. Show the setup token:

   ```bash
   docker compose logs webmail
   ```

2. Open `https://webmail.example.com/setup` and paste the **Token**. Without HTTPS, click **Continue over HTTP** first. The token lasts an hour. `docker compose restart webmail` prints the link in the log again. It replaces a missing or expired token and keeps the original expiry otherwise.
3. **Another mail server** is already chosen. Enter an email address of your mail server and click **Next**. Bulwark looks for the servers, ports and encryption. **Change** corrects what isn't right, and you can untick the services your mail server doesn't have.
4. Under **Domains**, enter every domain with mailboxes on this server. Only addresses at these domains can sign in, and the domains decide who keeps their signatures and folder order if you move to another mail server later. **Everyone with a mailbox on this server** lets every address in.

   ```picture
   name: imap-mail-server
   alt: The wizard's Mail server step with Another mail server chosen, the five services it found at mail.example.com and the domains that may sign in
   width: 668
   1 | 82.9 | 36.8 | Corrects the server, port or encryption of a service
   2 | 2.8 | 49.7 | Untick what your mail server doesn't have
   3 | 2.8 | 82.4 | All domains with mailboxes on this server
   ```

5. Click **Next**, enter the address and password of one mailbox and click **Test**. The login isn't saved, and no mail is sent. Each service shows whether it works and, if not, what to change. Then click **Save**.

   ```picture
   name: imap-mailbox-test
   alt: The mailbox test in the wizard with incoming mail, sending, filters, contacts and calendars all working
   width: 668
   1 | 2.8 | 47.5 | With two-factor sign-in, an app password
   2 | 2.8 | 53.6 | Works, or what is wrong and how to fix it
   3 | 69.3 | 95.4 | Tests again. **Save** stores the settings without the login
   ```

6. Choose a password for the admin console and click **Apply and finish**.

## 3. Sign in

Open `https://webmail.example.com` and sign in with an email address and its mail password. Then send yourself a mail.

| What you see | What to do |
| --- | --- |
| The browser warns about the certificate, or nothing answers | The name doesn't point to this server yet, or ports 80 and 443 are closed. `docker compose logs caddy` says which |
| `docker compose up` says "address already in use" | Another program on the server uses port 80 or 443, often an Apache or nginx. Stop it, then run `docker compose up -d --force-recreate`. Without `--force-recreate` the containers start, but nobody can reach them |
| The setup finds no mail server | Enter the settings by hand. Your mail provider lists them under "IMAP" or "mail program" |
| The test says the password is wrong, but it is right | With two-factor sign-in, the mailbox needs an app password. Some servers want only the part before the @: click **Back** and choose that under **More settings** |
| The setup says the web server doesn't send mail requests to the proxy yet | Your own web server is in front. Send the paths under [One name for both](#one-name-for-both) to the proxy, then click **Next** again |
| "Bulwark needs an update for this mail proxy" | The proxy is newer than this Bulwark. Update Bulwark |
| Bulwark refuses a password that worked in the test | Open the admin console, **Server**, **IMAP mail servers**, and click **Check connection**. The address also has to be at one of the server's domains |
| Something else | `docker compose logs legacy-proxy webmail`, then [Troubleshooting](/docs/guides/troubleshooting) |

## Limits

- An email is in one folder at a time, as on IMAP.
- New mail shows up at once in the inbox. Mail in other folders, and folders another program made, show within about 30 seconds, later if the mail server takes long to list its folders.
- Contacts and calendars can't be shared, and an event can't be moved to another calendar.
- Invitations the proxy sends are in English. It sends them when the calendar server doesn't, see [Invitations](/docs/imap-proxy/configuration#invitations).
- If the mail server bans addresses after wrong passwords, exempt the proxy's address there. Everyone signs in from it, so [one person could lock out all](/docs/imap-proxy/security#login-limits).
- People sign in with their mail password. Single sign-on doesn't work.
- Microsoft 365 and Outlook.com don't work, because they no longer let mail programs sign in with a password. [Gmail](/docs/imap-proxy/gmail) needs an app password.
- To watch for new mail, the proxy stores the mail passwords, encrypted. The key is on the same server unless you [move it](/docs/imap-proxy/security#data-at-rest).
- No third party has audited the proxy.

[Supported features](/docs/imap-proxy/reference) has the full list.

The steps on this page were run with Legacy Proxy 1.3.1 and Bulwark 1.26.1 against Dovecot 2.3, Postfix and Radicale. They were not run against a real mailcow or a real hosting provider, and Bulwark Lite was not tried with the proxy. If your server needs something else, please [open an issue](https://github.com/bulwarkmail/legacy-proxy/issues).

## If you already run Bulwark

With Docker Compose, add this as `compose.override.yml` next to your Compose file. If Bulwark's service there has another name than `webmail`, such as `bulwark`, use that name. The setup wizard shows the same file when you choose **Another mail server**.

```yaml
services:
  webmail:
    environment:
      LEGACY_PROXY_URL: http://legacy-proxy:8080
      LEGACY_PROXY_TOKEN_FILE: /run/legacy-proxy/token
    volumes:
      - proxy-token:/run/legacy-proxy:ro
    depends_on:
      # First, because it makes the token.
      legacy-proxy:
        condition: service_healthy

  legacy-proxy:
    image: ghcr.io/bulwarkmail/legacy-proxy:1
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      ADMIN_API_TOKEN_FILE: /run/legacy-proxy/token
      TRUST_PROXY: 10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7
    volumes:
      - proxy-data:/data
      - proxy-token:/run/legacy-proxy

volumes:
  proxy-data:
  proxy-token:
```

Then start it:

```bash
docker compose up -d
```

`LEGACY_PROXY_URL` and `LEGACY_PROXY_TOKEN_FILE` tell Bulwark where the proxy is. With both set, the admin console shows **IMAP mail servers** on its **Server** page. On another platform, such as Kubernetes or plain Docker, run the image `ghcr.io/bulwarkmail/legacy-proxy:1` next to Bulwark, give both containers the same token file and set the two variables. Set `TRUST_PROXY` there too, see [Reverse proxy](/docs/imap-proxy/configuration#reverse-proxy).

The proxy listens on port 8080 of the server itself. The browser talks to it directly, so give it an address people can reach, with HTTPS when Bulwark has HTTPS:

- **The same name as Bulwark.** One certificate is enough. See [below](#one-name-for-both).
- **A name of its own**, such as `jmap.example.com`: forward it to `http://127.0.0.1:8080` in your web server.

Then connect the mail server as in [step 2](#2-connect-your-mail-server). In a finished Bulwark, do that in the admin console under **Server > IMAP mail servers** with **Add server**, and click **Use it for sign-in** if everyone should sign in there. To add it next to a Stalwart you already use, see [A server for extra accounts only](/docs/guides/multi-account#a-server-for-extra-accounts-only).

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

`proxy_buffering off` lets new mail show up at once. The paths `/proxy` and `/proxy/*` are only needed for the proxy's own page.

## Change it later

In the admin console, open **Server** and go to **IMAP mail servers**. There you add, change, test and remove servers. With several servers, enter the domains for each. One of them can take all other addresses.

The proxy's own page at `https://webmail.example.com/proxy/` does the same with a password of its own. The first time, it asks for the setup code from `docker compose logs legacy-proxy`. An install made by the installer doesn't have that page.

```picture
name: imap-proxy-servers
alt: The proxy's page with one mail server that serves every address and is reachable
width: 600
1 | 73.9 | 17.1 | Adds another mail server
2 | 24.7 | 63.6 | Whether the server answers now
3 | 40 | 77.4 | Tests it with a mailbox, changes it or removes it
```

When that page runs at the same address as Bulwark, as with the Compose file above, every change of a server asks for its admin password.

### Changing a server

A stored login only goes to the server it was made for. The proxy erases the stored logins of a server, and people sign in again, when:

- the host, the port or the path of a service changes,
- its encryption gets weaker, or
- you turn on a service that was off.

After signing in again, people find their identities, signatures and folder order as they were. Bulwark signs in again by itself for people who are signed in to it.

If the proxy finds the same mails on the new server, push notifications keep working too. If not, it deletes the devices registered for them, unfinished uploads and its cache of the mail. Mail programs register again by themselves.

Both the admin console and the page say how many people that is before you save:

```picture
name: imap-server-moved
alt: The proxy's test page for a changed server, with the notice that saving signs two people out and that they keep their identities and signatures
width: 600
1 | 26.9 | 77.6 | How many people are signed in now and have to do it again
2 | 40.4 | 90.6 | Saves without a test
```

Other domains, a service turned off or better encryption sign nobody out.

### Removing a server

Removing a server signs out everyone who used it. It also deletes their stored logins, identities, signatures, folder order and push notifications from the proxy. **This can't be undone.** Mail, filters, contacts and calendars stay on the mail server.

```picture
name: imap-server-remove
alt: The question before a server is removed, which says what is deleted for good and what stays on the mail server
width: 400
1 | 89.4 | 59.1 | How many accounts are deleted
```

To give a server another address, change it instead of removing and adding it. If another server covers every address, the people of the removed one sign in there from then on.

### Moving from Stalwart to an IMAP server

With a server saved, **Use it for sign-in** under **IMAP mail servers** makes the proxy the server everyone signs in to. It names the server it replaces and asks first. It also switches off the Stalwart features and single sign-on, because the proxy has neither.

If **Server > JMAP servers** lists several servers, the button adds the proxy to them as the last entry instead. People pick it on the sign-in page, and the other servers, single sign-on and the Stalwart features stay as they are. If a provider signs people in, the button first checks that this keeps working. If it wouldn't, nothing is saved, and it names the issuer URL to enter.

### A forgotten admin password

This is for the password of the proxy's own page. Run this. The log then has a new setup code, and the mail servers stay as they are:

```bash
docker compose exec legacy-proxy node dist/admin/reset-password.js
docker compose restart legacy-proxy
```

Don't delete `settings.json` instead: a running proxy writes the old password back with the next change.

You set some things by file or environment variable instead, see [Configure the proxy](/docs/imap-proxy/configuration): [finding the servers of other domains](/docs/imap-proxy/configuration#discovery), a contacts or calendar login that differs from the mail login, a certificate of your own authority, and the [Gmail API](/docs/imap-proxy/gmail).

## Backups and stored logins

The proxy keeps its data in the Docker volume `proxy-data`: the mail servers, people's identities, signatures and folder order, and their mail passwords, encrypted.

- **The key to those passwords is in the same volume.** Anyone who gets a copy of it (a backup, a snapshot, an old disk) can open them. Encrypt your backups, or [keep the key apart](/docs/imap-proxy/security#data-at-rest) in `VAULT_KEY`. The installer does that: its volume is `bulwark-legacy-proxy-data`, and the key is in `/etc/bulwark/legacy-proxy.env`.
- **Without the key the stored logins can't be opened.** Bring it along when you move to another machine. If it is lost, people sign in again.
- **Accounts without a mail server are deleted after 30 days.** An account loses its server when you remove or rename the server in `providers.json`, or move from that file to the page. People who sign in again with their email address within the 30 days keep their identities and signatures if the new server lists their domain or the proxy finds the same mails there. So enter your domains for the server before people sign in. The log warns about these accounts at each start, see [Mail servers by file](/docs/imap-proxy/configuration#mail-servers-by-file). Mail isn't touched.
- **Don't run a copy of the data as a second proxy.** Both would have the same installation id, by which a mail program tells that account 1 is still the same account. Start a second proxy with an empty volume. Moving the data to another machine or restoring a backup is fine.

Bulwark's own data is in the volume `bulwark-data`, see [What survives an upgrade](/docs/deployment/updating#what-survives-an-upgrade).

## Update

```bash
docker compose pull
docker compose up -d
```

The Compose files follow the 1.x releases. Read [Upgrading](/docs/imap-proxy/upgrading) first. On an install made by the installer, the updater keeps the proxy up to date too, in the [maintenance window](/docs/deployment/updates#the-mail-proxy).
