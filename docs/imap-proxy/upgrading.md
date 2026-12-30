---
title: Upgrading
description: What changes for existing installs of the Legacy Proxy, release by release.
---

# Upgrading

## 1.3.4

- There is nothing to set. It fixes mail that was sent twice or lost when a connection dropped, and keeps more of what other apps store in calendars and contacts.
- Going back to 1.3.3 works with the data as it is.
- Coming from 1.3.0 or older, read the part on 1.3.1 first.

## 1.3.3

- There is nothing to set. If your proxy can be reached from the internet, update soon: 1.3.3 brings a [security fix](https://github.com/bulwarkmail/legacy-proxy/releases/tag/v1.3.3) of the web server inside it.

## 1.3.1

- The proxy now sends invitations, cancellations and answers when the calendar server doesn't. If yours sends them without saying so, such as Radicale with its email hook, set **Who sends invitations** to **The calendar server** right after the update, or guests get them twice. [Invitations](/docs/imap-proxy/configuration#invitations) says where. An install made by the installer updates the proxy by itself in the maintenance window. Run `sudo bulwark update` yourself there, and then the [command](/docs/imap-proxy/configuration#with-the-installer).
- Your Bulwark can stay as it is. Four things around invitations need a version newer than 1.26, such as a guest's answer going into the event, see [The Bulwark version](/docs/imap-proxy/configuration#the-bulwark-version).
- The mail server has to see the real address a mail comes from, or Bulwark can't tell who sent an invitation. See [Who an invitation is from](/docs/imap-proxy/configuration#who-an-invitation-is-from).

## 1.3.0

- The database is upgraded at the first start. Back up the data folder first if you may want to go back. An install made by the installer does that before each update, see [Backups](/docs/deployment/installer/backups).
- If your vacation response has formatted text only and is switched on, save it once more. The proxy then sends your own words.
- Behind a reverse proxy, set `TRUST_PROXY` (see [Client addresses](/docs/imap-proxy/configuration#client-addresses)). Otherwise everyone shares one address for wrong passwords. The log says so when that address is held.
- Exempt the proxy's address from your mail server's automatic ban, see [Login limits](/docs/imap-proxy/security#login-limits).
- If you changed single days of a repeating event with an earlier version, look at that event once. Days that had already moved to the first day are not moved back.

## 1.2.0

An install with `VAULT_KEY`, `SESSION_HMAC_KEY` and a `providers.json` keeps working without changes.

- The proxy has a page of its own at `/proxy/`, and `/` leads there. As long as no admin password is set, each start prints a setup code to the log. With a `providers.json` the page only shows and tests the servers. If you don't want it, set `ADMIN_PAGE=off`.
- If your reverse proxy sends only certain paths to the proxy, add `/proxy/*` to use the page.
- `compose.prod.yml` no longer mounts `providers.json`. If you replace your Compose file with the new one, remove the `#` in front of that line, or enter your servers on the page. Accounts belong to the server's key in `providers.json`, so people sign in once more when you move to the page. They keep their identities and signatures if they sign in with their email address within 30 days and the server on the page has their domain in its list, or the proxy finds the same mails there.
- `PUBLIC_URL` is optional now. When it is set, nothing changes.
- `docker-compose.yml`, which builds from source, still passes `VAULT_KEY`, `SESSION_HMAC_KEY`, `DEFAULT_PROVIDER` and `PUBLIC_URL` from the shell or `.env`. `compose.prod.yml` reads `.env` only: if you export variables in the shell instead, write them into that file.
- If `VAULT_KEY` no longer reaches the proxy, it doesn't start. If `SESSION_HMAC_KEY` doesn't, it makes a new key and says so in the log; people who are signed in with a token sign in again.
- With [discovery](/docs/imap-proxy/configuration#discovery) on, people sign in again when their domain names other mail servers than before, and keep their identities and signatures. Until now their stored logins went to the new ones.
- Accounts whose mail server is no longer in `providers.json` are deleted from the proxy after 30 days, with their identities and signatures. Renaming a server in the file counts too: people who sign in again within the 30 days keep theirs, [if the domain or the mails match](/docs/imap-proxy/configuration#mail-servers-by-file), and everyone else's are deleted. The log warns about them at each start. A start never deletes any, and the 30 days begin again when the proxy was off for more than two days. Mail isn't touched.
- `npm run setup` is gone.
- Rolling back to 1.1.0 works as long as the keys come from the environment. Servers saved on the page are not read by 1.1.0. With discovery on, people who signed in while 1.1.0 ran again sign in once more after you come back to 1.2.0.
- Node.js 22.12 or later is needed when you run it without Docker.

## 1.0.0, from 0.2.0

- Some settings 0.2.0 accepted now stop the proxy at start, with one line that
  says what to change: plain connections to the mail server (see
  [Encryption to the mail server](/docs/imap-proxy/configuration#encryption-to-the-mail-server)), and
  `TRUST_PROXY=1` or `true` (see [Client addresses](/docs/imap-proxy/configuration#client-addresses)). Push relays
  on `http` or a private network need `PUSH_ALLOW_PRIVATE_URLS=1` (see
  [What works](/docs/imap-proxy/reference#what-works)).
- The first start of 1.0.0 rewrites what earlier versions sealed and keys
  the hashes of bridge passwords and sign-in tokens (see
  [Data at rest](/docs/imap-proxy/security#data-at-rest)).
- Gmail bridge sign-ins made before the upgrade are dated at the upgrade, so all
  of them end in the same minute one year after it; those users then sign in
  again.
- Rolling back to 0.2.0: it can't open what 1.0.0 sealed, so
  IMAP users sign in again, Gmail accounts reconnect, the cache refills, and
  uploads from the last day are attached again. It doesn't find 1.0.0's
  keyed hashes either: bridge passwords must be issued again and bridge
  sign-ins sign in again. Nor does it find the retired refresh tokens that 1.0.0
  keeps for up to 180 days to recognise a copy, so it doesn't accept them again.
  If you come back to 1.0.0 after that, what 0.2.0 sealed or issued in the
  meantime doesn't open: sign in, reconnect, issue a bridge password and attach
  again.
