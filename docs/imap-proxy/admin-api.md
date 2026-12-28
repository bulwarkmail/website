---
title: Admin API
description: Set up the Legacy Proxy from another program, as the Bulwark installer does.
---

# Admin API

The admin API lets a program do what the [setup page](/docs/imap-proxy) does. Call it from a server, never from a browser. It is off until you set one of these:

- `ADMIN_API_TOKEN`: the token itself, at least 32 characters.
- `ADMIN_API_TOKEN_FILE`: a file with the token. If the file is missing, the proxy creates it with a new token when it starts. Other users can read it (mode 0644), so another container can get the token from a shared volume. Mount that volume in these two containers only.

The token is worth as much as the admin password: see [who can read it](/docs/imap-proxy/security#the-setup-and-admin-page). Keep `/api/admin` away from the internet. In the Compose file with Bulwark it isn't reachable from outside.

```bash
curl -s http://legacy-proxy:8080/api/admin/v1/state -H "Authorization: Bearer $(cat /run/legacy-proxy/token)"
```

## Requests

- Base path: `/api/admin/v1`
- `Authorization: Bearer <token>` on every request.
- Bodies are JSON with `Content-Type: application/json`, at most 64 KB.
- `Accept-Language` picks the language of `message` and `fix` (`en` and `de` today, else English). Show those
  texts, or write your own from `code` and `params`.
- Give `POST /test` and `POST /suggest` a client timeout of 45 seconds. Everything else answers within a second,
  except `POST /check` (15 seconds).

Every error answer has this shape:

```json
{ "error": { "code": "invalid", "message": "Some settings can't be used.",
  "fields": [ { "field": "smtp.port", "code": "port", "message": "Enter a port from 1 to 65535." } ] } }
```

| Status | `code` | When |
| --- | --- | --- |
| 400 | `bad_request` | The body is not JSON or a field has the wrong type |
| 401 | `unauthorized` | Token missing or wrong |
| 404 | `not_found` | The API is off, or no such path or server |
| 409 | `read_only` | The mail servers come from a file; they can't be changed here. Carries `source` as in `/state` |
| 409 | `domain_taken` | Another server already has one of the domains. Carries `fields` |
| 409 | `everyone_taken` | Another server already serves every address (its `domains` is empty). Carries `serverId` |
| 413 | `too_large` | Body over 64 KB |
| 415 | `unsupported_media_type` | Not `application/json` |
| 422 | `invalid` | Settings can't be used; `fields` says which |
| 429 | `too_many_requests` | Too many tests, suggestions or wrong tokens. `Retry-After` in seconds |
| 500 | `failed` | The proxy could not save, for example because the data folder is read-only |

`fields[].code` is one of `required`, `host`, `port`, `security`, `path`, `login`, `domain`, `address_blocked`, `invitations`.

## The server object

```json
{
  "id": "example-com",
  "domains": ["example.com"],
  "imap":    { "host": "mail.example.com", "port": 993,  "security": "tls",      "login": "address" },
  "smtp":    { "host": "mail.example.com", "port": 465,  "security": "tls",      "login": "address" },
  "sieve":   { "host": "mail.example.com", "port": 4190, "security": "starttls", "login": "address" },
  "carddav": { "host": "mail.example.com", "port": 443,  "security": "tls",      "login": "address", "path": "/.well-known/carddav" },
  "caldav":  { "host": "mail.example.com", "port": 443,  "security": "tls",      "login": "address", "path": "/.well-known/caldav" }
}
```

- `id`: the proxy sets it when you create the server, and it never changes. Accounts belong to it.
- `domains`: the mail domains this server is for. An empty list means every address, also login names without
  an `@`. At most one server can have an empty list.
- `imap` and `smtp` are required. `sieve` (filters and vacation replies), `carddav` (contacts) and `caldav`
  (calendars) are `null` when the mail server doesn't offer them.
- `security`: `tls` (encrypted from the first byte), `starttls` (upgraded before the password is sent; the
  connection is dropped when the server doesn't offer it) or `none`. `starttls` doesn't exist for `carddav` and
  `caldav`. `none` sends the password in clear: offer it only for a server on the same machine or a private
  network, and say so.
- `login`: `address` signs in with the whole name the person typed, `name` with the part before the `@`.
  Optional, `address` when left out.
- `path`: optional; the `/.well-known/` path when left out.
- `invitations`: only for `caldav`, from 1.3.1. Who sends [invitations](/docs/imap-proxy/configuration#invitations): `auto`, `proxy` or
  `server`. It is missing in answers when it is `auto`. A `PUT` without it keeps the value while the host stays the same,
  so send `auto` to go back.

## GET /state

```json
{
  "api": 1,
  "version": "1.2.0",
  "configured": false,
  "adminPassword": false,
  "servers": { "source": "app", "path": null, "editable": true, "problem": null, "count": 0 },
  "publicUrl": { "value": null, "source": "request" },
  "invitationSenders": ["auto", "proxy", "server"]
}
```

- `configured`: the proxy has at least one mail server, or another way to sign people in (discovery, or the
  Gmail connection).
- `adminPassword`: whether somebody set a password for the proxy's own page. The API can't read, set or reset
  it. Servers can be saved through the API without one.
- `servers.source`: `app` (saved here, changeable) or `file` (`path` names the file inside the container,
  `editable` is false, and saving answers 409 `read_only`).
- `servers.problem`: `null`, or why the settings file can't be used while the proxy runs: `missing` (it is gone; the
  next change writes it again) or `broken` (empty or unreadable; changes answer 500 `failed`). The proxy keeps
  using the servers and the password it had. Tell the admin to look at the volume before the next restart.
- `publicUrl`: `environment` when `PUBLIC_URL` is set. Otherwise `request`: the proxy answers with the address
  it was asked at, and nothing has to be set.
- `invitationSenders`: the values `caldav.invitations` can have. A proxy older than 1.3.1 doesn't have this field.

## GET /servers

```json
{ "servers": [ { "id": "example-com", "accounts": 3, "domains": [], "imap": {}, "smtp": {}, "sieve": null, "carddav": null, "caldav": null } ] }
```

`accounts` is the number of accounts on this server, signed in or not. The API ignores it when you send it back.

The five service entries are complete objects as above (shortened here).

## POST /suggest

Suggests settings for an email address or a mail server's name. Sends no login.

```json
{ "query": "anna@example.com" }
```

`query` is an email address, a domain, or the host name or IP address of the mail server.

```json
{
  "found": true,
  "domain": "example.com",
  "server": {
    "domains": [],
    "imap":  { "host": "mail.example.com", "port": 993, "security": "tls", "login": "address" },
    "smtp":  { "host": "mail.example.com", "port": 465, "security": "tls", "login": "address" },
    "sieve": { "host": "mail.example.com", "port": 4190, "security": "starttls", "login": "address" },
    "carddav": null,
    "caldav": null
  },
  "sources": { "imap": "autoconfig", "smtp": "autoconfig", "sieve": "probe", "carddav": null, "caldav": null },
  "software": "Dovecot",
  "notes": []
}
```

- `found`: false when no IMAP server answered. `server` then still holds a guess (`mail.<domain>` with the usual
  ports) to start the form with. The status is 200 either way.
- `server` has no `id` and can be sent to `/test` and `/servers` as it is.
- `server.domains` is empty (every address) while no saved server serves every address, else the domain of the
  query. A mail server usually hosts more domains than the one that was typed.
- `sources` per service: `autoconfig`, `srv` (DNS), `probe` (the server answered on its usual port), `guess`, or
  `null` when nothing was found.
- `domain` is `null` when the query was a server name or an IP address.
- `notes`: things the person has to know, each `{ "code", "message", "params" }`:
  - `gmail_app_password`: Gmail needs an app password.
  - `microsoft_no_password`: Microsoft 365 and Outlook.com refuse mail programs that sign in with a password.
    The proxy can't connect there.
  - `certificate_name` (`params.host`, `params.names`): the certificate is for another name.
  - `certificate_untrusted` (`params.host`): self-signed or from an unknown authority.
  - `sieve_not_found` (`params.host`): no filter service answered, so there are no filters and vacation replies.
  - `sieve_no_encryption` (`params.host`): there is one, but it offers no encryption. `server.sieve` is `null`; use it
    only on the same machine or in a private network.
- 422 `invalid` with field `query` when it is neither an address nor a host name.

## POST /test

Tests settings with one mailbox login. Neither the login nor the settings are stored, and no mail is sent: for
submission the proxy signs in and disconnects.

```json
{
  "server": { "domains": [], "imap": {}, "smtp": {}, "sieve": null, "carddav": null, "caldav": null },
  "username": "anna@example.com",
  "password": "...",
  "services": ["imap", "smtp"]
}
```

`services` is optional; without it every service that isn't `null` is tested. IMAP is tested first. When the
mail server refuses the password there, the others are answered `skipped`, so one typing mistake doesn't make
five failed logins that could get the proxy banned. To show results as they come in, ask for `["imap"]` first
and then for each other service in a request of its own.

```json
{
  "ok": false,
  "results": [
    { "service": "imap", "status": "ok", "software": "Dovecot" },
    { "service": "smtp", "status": "failed", "code": "refused",
      "params": { "host": "mail.example.com", "port": 587 },
      "message": "mail.example.com refused the connection on port 587.",
      "fix": "Check the port. Sending usually uses 465 with TLS or 587 with STARTTLS.",
      "serverText": null },
    { "service": "sieve", "status": "skipped", "code": "sign_in_first", "message": "Not tested.", "fix": null, "serverText": null }
  ]
}
```

- `ok` is true when every tested service is `ok`.
- Services that are `null` in `server` are left out of `results`.
- `serverText`: what the mail server answered to the login, when it said something (at most 200 characters,
  plain text; escape it).
- A failed test doesn't stop you from saving, except for a blocked address, which can't be saved.

| `code` | Meaning | `params` |
| --- | --- | --- |
| `dns` | The host name doesn't exist | `host` |
| `refused` | Nothing listens on that port | `host`, `port` |
| `timeout` | No answer, often a firewall | `host`, `port` |
| `tls_name` | The certificate is for another name | `host`, `names` (array) |
| `tls_untrusted` | Self-signed certificate or unknown authority | `host` |
| `tls_expired` | The certificate has expired | `host` |
| `tls_wrong_mode` | TLS chosen for a port that starts in clear, or the other way round | `host`, `port` |
| `tls_failed` | No encrypted connection for another reason | `host`, `port` |
| `starttls_missing` | The server offers no STARTTLS on that port | `host`, `port` |
| `wrong_service` | Something else answers on that port | `host`, `port` |
| `wrong_password` | IMAP refused the name or password | |
| `login_refused` | IMAP accepted the login but this service refused it | |
| `login_not_offered` | The server offers no sign-in with a password there | `host`, `port` |
| `try_later` | The server says it can't check logins right now | |
| `not_offered` | The web server answers, but has no contacts or calendars at that path | `host`, `path` |
| `moved` | The web server sends contacts or calendars to another host; the password is not sent there. Use that host | `host`, `to` |
| `address_blocked` | Link-local and cloud metadata addresses are never contacted. Private addresses are fine | `host` |
| `sign_in_first` | Skipped, because IMAP refused the login | |
| `failed` | Something else | `host`, `port` |

Limits: 100 tested services and 30 suggestions in 10 minutes for the whole proxy, then 429.

## POST /servers

Saves a new server. The body is a server object without `id`. Answers 201 with the saved object including its
`id`. The proxy uses the server at once, without a restart.

```
409 { "error": { "code": "everyone_taken", "serverId": "example-com", "message": "..." } }
```

## PUT /servers/{id}

Replaces a server's settings. Same body. Answers 200 with the saved object and one more field:

```json
{ "id": "example-com", "domains": [], "imap": {}, "smtp": {}, "sieve": null, "carddav": null, "caldav": null, "signedOut": 3 }
```

`signedOut` is the number of accounts whose stored logins the proxy erased. A stored login only goes to the
server it was accepted at, so the proxy erases the logins of all accounts of this server when, for any service,

- the host, the port or the path is another one,
- the encryption got weaker (`tls` to `starttls`, either of them to `none`), or
- the service was `null` before.

Their sessions and event streams end with it. The accounts stay: with the next sign-in people find their
identities, signatures and folder order as they were, under the same JMAP account id. When only sending or another
service moved, or the proxy finds the same mails at the new IMAP server, push subscriptions, uploads, mail ids and
folder ids stay too. Otherwise subscriptions and uploads are deleted and the ids and states change, so
clients register and load the lists again. With other changes
(domains, `login`, a service set to `null`, better encryption) `signedOut` is 0 and people stay signed in.

## POST /servers/{id}/preview

What `PUT` with the same body would do, without saving. Same checks and errors, except that `domain_taken` and
`everyone_taken` only come when you save.

```json
{ "signedOut": 3 }
```

Call it before you save a changed server. When the number isn't 0, say that saving signs these people out and that
they keep what they set up.

## DELETE /servers/{id}

Answers 204. Everyone who signed in through this server is signed out, and the proxy deletes all it keeps for these
accounts: stored logins, identities, signatures, folder order, push subscriptions and its cache. This can't be
undone. Mail, filters, contacts and calendars stay on the mail server.

Show the number from `accounts` and what is lost before you call it. To change a server, use `PUT`: removing and
adding it again loses all of this.

This is the only way the API deletes accounts. Accounts whose server is missing for another reason stay for 30 days.

## POST /check

Asks whether each saved server answers, without a login. Body `{}`.

```json
{ "servers": [ { "id": "example-com", "services": [
  { "service": "imap", "reachable": true },
  { "service": "smtp", "reachable": false, "code": "refused", "message": "...", "fix": "..." } ] } ] }
```

Same codes as `/test`. Counts against the same limit.
