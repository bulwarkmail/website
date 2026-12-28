---
title: Sign-in and security
description: How the proxy checks logins, limits attempts, protects the setup page and stores data.
---

# Sign-in and security

There is no third-party security audit of the proxy.

## The setup and admin page

- Until an admin password is set, the page needs the setup code. The code is new at every start and is in the log, or you give one with `SETUP_CODE` or `SETUP_CODE_FILE`. It stops working once the password is set.
- Everything behind the page needs the code or the password. That includes the connection test, because it makes the server open connections.
- Ten wrong passwords from one address within 15 minutes hold that address until the oldest is 15 minutes old. Behind a reverse proxy that `TRUST_PROXY` doesn't name, everyone shares one address; the log and the sign-in page say so when it happens.
- Others can't lock you out with wrong tries. A browser that signed in before has a count of its own, for a year or until the password changes. For any other browser, the log gets a code as soon as an address is held: enter it together with the password. The setup code from the log always works, however many wrong ones were tried.

```picture
name: imap-proxy-held
alt: The proxy's sign-in page after too many wrong passwords, with a second field for the code from the log
width: 600
1 | 17.7 | 24.1 | Shows when `TRUST_PROXY` doesn't name your reverse proxy
2 | 92 | 57.1 | The code from the log lets you in at once
```

- The password has at least 10 characters and is stored as an scrypt hash.
- A session ends after 30 minutes without use and after 12 hours. A restart ends all sessions, and so does changing or resetting the password. Finding, testing, adding, changing or removing a mail server needs a password typed within the last 15 minutes. When Bulwark runs at the same address (the admin API has a token), every single change asks for the password, because a script on the webmail's pages could use the session of someone who is signed in. During those 15 minutes, such a script could still make the proxy look for mail servers in your network, within the limit on tests. It can't change anything or get a password that way.
- The session cookie is `HttpOnly` and `SameSite=Strict`. Each change also needs a second token that other sites can't read. The page loads nothing from other hosts and can't be framed.
- For a server entered on the page or through the admin API, the proxy never connects to link-local addresses and the other addresses where cloud providers keep their metadata service. This is checked when you save and for every connection, for the address the connection goes to. Private addresses are allowed. A `providers.json` is not checked. At most 100 services are tested in 10 minutes. The login for the test isn't stored or logged.
- `ADMIN_PAGE=off` removes the page.

A stored login only goes to the server it was made for (see [Change it later](/docs/imap-proxy#change-it-later)). But whoever can change the mail servers decides where people sign in from then on, and a mail program that is open signs in again by itself.

That makes the token of the admin API worth as much as the admin password: with it, someone can point your mail server at a host of theirs and collect the passwords of everyone who signs in after that, or remove the server with all accounts. The token is in `ADMIN_API_TOKEN` or in the file that `ADMIN_API_TOKEN_FILE` names. That file can be read by every user of every container that has the volume, by `root` on the host and by anyone who may use Docker there. Give the volume to Bulwark only. If someone else may have read the token, delete the file and restart both containers: the proxy makes a new one.

## Signing in

### A Bearer token

```bash
curl -s http://localhost:8080/api/login \
  -H 'content-type: application/json' \
  -d '{"username":"you@example.com","password":"...","provider":"generic"}'
```

The response carries `{ token, accountId, apiUrl }`. Use the token as
`Authorization: Bearer <token>` on the JMAP requests that follow. The login
endpoint tries the credentials at the IMAP server, seals them into the vault, and
only issues a token if IMAP accepts.

A token is valid for 7 days. It ends earlier when the password behind it is
replaced. When a sign-in (through `/api/login` or HTTP Basic) succeeds with a
password other than the stored one, the proxy answers it at once and then
checks the stored password at the mail server until the server accepts or
refuses it:

- If the server refuses the stored password, the new one replaced it: the proxy
  stores the new password and moves the account's credential generation. From
  then on every session made with the old password is answered `401`, the
  IMAP connections that logged in with it, the push IDLE connection included,
  are closed, its event streams end, and the push subscriptions made before
  the change end. Sessions made with the new password, and the subscriptions
  and streams they opened, keep working.
- If the server still accepts the stored password, both are valid (one app
  password per device, for example): nothing changes, and each device's Basic
  header is cached as usual. The stored password is not checked again for that
  second password for an hour.

Until the check has an answer, only sessions made with the new password are
served, and the proxy logs in with the new password for its own connections.
Every other session of the account, and a sign-in with yet another password,
waits for the answer while an attempt is due within 15 seconds and is then
answered `401` or served as the answer says; otherwise it gets `503` with
`Retry-After`. Event streams those sessions opened before end when the check
starts; they can be opened again once it has its answer. Push subscriptions
made before the check get nothing while it is open; they deliver again if it
ends "accepted" and end if it ends "refused". A sign-in with the stored
password answers the check itself: both are valid. A sign-in with the new
password changes nothing about it. While a check opened by another password is
open, this holds every other session of the account, including one the owner
makes with a password they have just set: normally for milliseconds, up to an
hour if the check is in its hourly phase, and up to 24 hours if the mail server
gives no verdict.

Only a refusal of the credentials answers "refused". An attempt that gets no
answer (the server can't be reached, answers "try again later" with one of the
codes listed below, or no login slot is free) is repeated after 5 seconds, 30
seconds, 1, 2 and 5 minutes, five times every 10 minutes, then once an hour:
at most 11 attempts in the first hour and one an hour after that, so a server
that answers a locked account with "try again later" gets too few logins to
keep the lock going. The attempts are the proxy's own logins with the password
it holds: no client's address is counted for them and no client's hold delays
them. They have 5 login slots of their own across all accounts, apart from the
20 for callers.

A check that still has no answer 24 hours after it opened (after at most 34
attempts) counts as refused: the new password stays, and every device that
signed in with the old password is signed out (`401`) and loses its push
subscriptions. Its owner signs in again; if the old password still works at
the mail server, that sign-in checks the new one in the same way. The check is
kept in the database, so after a restart the same sessions are held, and the
attempts and the 24 hours continue where they were.

Signing in again with the same password ends nothing. Tokens issued by versions
before this check carry no generation and keep working until the account's
password first changes.

The proxy also notices a password that was changed at the mail server. When the
server refuses the stored password three times in a row (when the push IDLE
worker reconnects, or the pool opens a new connection), the stored credentials
are marked refused: the proxy stops logging in with them, every token issued
before is answered `401` and its event streams end, and the account's push
subscriptions end, so its push IDLE worker stops. After a refusal the
stored password is tried again only two and a half minutes later, so the three
refusals span at least five minutes and a server that refuses logins for a
moment marks nobody. After the first refusal, one request made after it may
try once right away, so a short fault does not block new connections for
minutes; if that try is refused too, requests that need a new connection fail
without a login until the five minutes are up. The IDLE worker keeps the
spacing. The mark is kept in the database across restarts and cleared
by the next successful sign-in; the push worker starts again once the client
subscribes again. A
server that cannot be reached, or answers "try again later" (`UNAVAILABLE`,
`SERVERBUG`, `INUSE`, `LIMIT`, or `CONTACTADMIN`, which Stalwart sends for a
store error), is not a refusal and is retried with backoff, at most once a
minute.

`POST /api/logout` with `Authorization: Bearer <token>` ends that one token,
closes the event streams opened with it, and answers `204`; the account's other
sessions and their streams stay. Ended tokens are
kept in the database until they would have expired, so a restart does not
bring them back.

`provider` is the key into `providers.json`. When omitted, the proxy picks it
from the email domain of `username` (see [Provider selection](/docs/imap-proxy/configuration#provider-selection)),
falling back to `DEFAULT_PROVIDER`. For OAuth providers, pass `accessToken`
instead of `password` and the proxy will use `XOAUTH2`.

Every field is a string: `username` (up to 512 characters), `password` or
`accessToken`, an optional `provider` that must be a key of `providers.json`,
and an optional `mech` (`PLAIN`, `LOGIN` or `XOAUTH2`). Any other body is
answered `400`. A failed login is answered `401` without the mail server's
reply, which goes to the log instead.

### HTTP Basic

`Authorization: Basic <base64(user:pass)>` works on every JMAP endpoint.
The first request in a 5 minute window costs one IMAP probe; subsequent
requests reuse the cached account. Useful for compliance suite runs and
servers that already terminate auth at a reverse proxy.

The cache is kept in memory and keyed by the decoded user name and password,
so every spelling of one header shares an entry. A lapsed entry is kept for a
day as a sign that a client re-validating it signed in before (see
[Login limits](#login-limits)), then forgotten; the cache holds at most 10,000
entries and drops the ones validated longest ago first.

A `401` offers Basic (`WWW-Authenticate: Basic realm="legacy-proxy", Bearer`)
only to callers that are not browsers. A request that carries an `Origin`
header or any `Sec-Fetch-*` header (a page's fetch, or a browser opening the
URL directly) is offered `Bearer` alone, so a browser never puts up its own
password prompt for the proxy; a web client that sends Basic credentials in the
`Authorization` header itself is still accepted.

Basic auth carries no explicit provider, so the proxy selects one from the
email domain of the username (see [Provider selection](/docs/imap-proxy/configuration#provider-selection)).
So a JMAP client like the Bulwark webmail can use several IMAP servers through one
proxy without a change in the client: the domain of the email address picks the
provider.

## Login limits

Every login the proxy makes at the mail server for a caller without a session
(`/api/login` and HTTP Basic) is checked first:

- 10 failed logins for one user name from one client address within 15 minutes
  hold further logins for that pair, and 50 failed logins from one address,
  across user names, hold the address. A held login is answered `429` with
  `Retry-After`, and nothing is sent to the mail server, the right password
  included, until the oldest of those failures is 15 minutes old. A successful
  login clears its pair's count.
- An IPv6 address means its /64. The /56 and the /48 around it are counted too,
  with two and four times those numbers. After 50 failures for one user name
  from anywhere, a network (IPv4 /24, IPv6 /32) with 3 of them has to wait.
- A user name that signed in from an address in the last 30 days isn't held by
  other people's failures there, until the names known there have used up
  a budget of their own. Its own 10 wrong passwords still hold it.
- Only a refusal of the credentials counts. A mail server that cannot be
  reached, or answers "try again later", does not.
- At most 20 such logins run at once; more wait up to 5 seconds and are then
  answered `503`. A Basic client re-validating a login the proxy validated
  before (every 5 minutes, when its cache entry lapses) uses 20 slots of its
  own, so first logins from unknown callers cannot keep signed-in clients
  waiting. One re-validation runs per user name and password at a time, and
  requests with the same credentials from any address wait for it; one account
  re-validates at most 3 logins at once, and a fourth is answered `503` with
  `Retry-After`.
- A held pair gets `429` for HTTP Basic even when the header is in the 5-minute
  cache or a login for it is still running; the same header from another
  address is a different pair and keeps working. While only the address is held
  (one NAT, one IPv6 /64, or everyone behind a reverse proxy without
  `TRUST_PROXY`), from 1.3.0 a Basic client that signed in
  from that address keeps working until its login lapses in the cache. Wrong
  passwords for its user name still count, and ten of them hold it too.
- Without `TRUST_PROXY`, the log says once per start when an address is held, in
  case it is your reverse proxy (from 1.3.0).
- Requests with a Bearer token are not limited, so a user with a session keeps
  working while their login is held.
- A request with a valid Gmail bridge password or sign-in token is never
  limited and takes no login slot. Failed bridge lookups on the JMAP routes
  have a budget of their own: the first 50 from one address within 15 minutes
  are answered `401`, further ones `429` with `Retry-After` until the oldest is
  15 minutes old. They never hold mail logins from that address, and a valid
  bridge login is never held.
- The bridge's `/oauth/token` is not limited: every refused request gets its own
  `400` or `401`, however many came before. A mail client's server redeems
  refresh tokens for all its users from one address, so a hold there would
  answer users whose sign-in ended with `429` instead of telling them to sign in
  again; codes and tokens are 256-bit random values, so there is nothing to
  guess.

The counters live in memory, are bounded in size and start from zero when the
proxy restarts. IPv6 clients are counted per /64. The limits count by client
address, so behind a reverse proxy set `TRUST_PROXY` (see
[Configuration](/docs/imap-proxy/configuration#client-addresses)): without it every caller has the reverse
proxy's address and all of them share one budget. The same goes for a webmail in
front of the proxy, which checks every user's sign-in from its own server: put
the webmail server's address in `TRUST_PROXY` too.

The mail server sees one address for everybody, the proxy's. If it bans
addresses after wrong passwords (fail2ban, or Stalwart's automatic ban), exempt
the proxy's address there. Otherwise one person's wrong passwords can lock out
everyone. The limits above still hold back guessing.

## Data at rest

Everything lives in `DATA_DIR`: `proxy.db` for the IMAP backend,
`gmail.sqlite3` for the Gmail bridge, `settings.json` with the mail servers and the
hash of the admin password from the setup page, and the keys `vault.key` and
`session.key` when the environment doesn't give them. All are readable and writable by
the proxy's user only (mode 0600): they are created that way and set to it at
every start. Where the volume doesn't support file modes (some network or
Windows mounts), the proxy logs one warning naming the files and starts anyway;
restrict access to `DATA_DIR` there in another way. On Windows the folder's
permissions decide.

In the Docker image the proxy runs as `proxy`, uid 100 and gid 101, in every
version. A `DATA_DIR` you create or restore yourself has to belong to these ids.

Protect `DATA_DIR` and its backups anyway, because not everything in them is
sealed.

Sealed with AES-256-GCM: the stored mail credentials of each IMAP account, and on
the Gmail bridge the Google grant, the cache and uploaded files. Each table has a
key of its own derived from `VAULT_KEY` (HKDF-SHA256), and every value is bound
to its row: the table, the account and the row's key go in as associated data, so
a value copied into another account's row does not open there. Values sealed by
0.2.0 and earlier (with `VAULT_KEY` itself and no binding) are rewritten on the
first start of 1.0.0 or later, in one transaction per database: stored IMAP
credentials and Google grants are sealed again for their row (users stay signed
in), Gmail cache entries are dropped and fetched again, and uploads stored in
clear are sealed for their row. That happens once; afterwards a value in the
earlier format opens nowhere, also one copied in from an old backup. The start
that rewrites anything logs one warning per database with how many values of
each kind it rewrote (no values, no key): expected once after the upgrade or
after restoring an old backup. If it shows up at any other time, find out what
was written into `DATA_DIR`.

In clear: the IMAP backend's caches of message metadata (envelope, structure,
headers), previews and attachment bytes, and its pending uploads; on the Gmail
bridge the profile and label snapshot, draft and send-ledger records, scheduled
sends with their recipients, and push subscription URLs. Bridge passwords and
sign-in tokens are stored only as keyed hashes: an HMAC-SHA256, under a key derived
from `VAULT_KEY`, of the secret's SHA-256, with a MAC that ties each row to its
account, its sign-in date and its expiry. Without the key nobody can write a row
that a password or token of their choosing opens, or move their own row to
another account. The first start of 1.0.0 or later keys the plain SHA-256 hashes
earlier versions stored, so existing bridge passwords and sign-ins keep working.

Each database keeps a value sealed under the key. The proxy checks both databases
against `VAULT_KEY` before it opens either. A key that opens neither that value
nor any stored credential of a database that holds sealed data stops the start
with one line, `legacy-proxy: VAULT_KEY does not open the sealed values in
<file>: ...`, and no file is changed; `npm run gmail:password` stops the same
way. A database that holds nothing sealed takes whatever key it is started with,
so a mistyped key on a fresh or empty database is replaced by the right one at
the next start.

A `VAULT_KEY` in the environment wins over `vault.key`. The proxy makes `vault.key`
only when there is no database yet. When a database exists and its key is missing, it
refuses to start and changes nothing.

Without `VAULT_KEY` in the environment, the key lies next to the database it protects.
Then every copy of the volume (a backup, a snapshot, a disk you give away) holds
everyone's mail password in a form that can be opened. Encrypt such copies, or keep
the key apart:

1. Print it: `docker compose exec legacy-proxy cat /data/vault.key`.
2. Write it into the `.env` file next to your Compose file as `VAULT_KEY=...`, and keep a copy where the backups of the volume don't go.
3. Start again with `docker compose up -d`. Once people have signed in, the proxy starts only with the right key.
4. Delete the file: `docker compose exec legacy-proxy rm /data/vault.key`.

Copies made before that still hold the key.

Without
the key nothing sealed can be restored: every IMAP user signs in again, every
Gmail account reconnects at `/auth/google/start` and gets a new bridge password,
every bridge sign-in signs in again, the Gmail cache is fetched again and
pending uploads are attached again. To start over without the key,
move `proxy.db` and `gmail.sqlite3` out of `DATA_DIR`.
