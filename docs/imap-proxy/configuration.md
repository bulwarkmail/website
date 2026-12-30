---
title: Configure the proxy
description: Environment variables, mail servers by file, invitations, discovery and the reverse proxy.
---

# Configure the proxy

The [setup page](/docs/imap-proxy) covers the usual case. Environment variables set everything else, and you can keep the mail servers in a file if you deploy from a repository.

The Compose file for the proxy alone also reads a `.env` file next to it, if there is one.

## Environment variables

| env var                    | default                            | notes                                                |
| -------------------------- | ---------------------------------- | ---------------------------------------------------- |
| `PORT`                     | `8080`                             | HTTP listen port                                     |
| `LISTEN_HOST`              | `0.0.0.0`                          | address to listen on; `127.0.0.1` for this machine only, without Docker |
| `PUBLIC_URL`               | the address of the request         | URL clients see; needed for the Gmail connection and login grants |
| `DATA_DIR`                 | `./data` (or `/data` in Docker)    | SQLite database, vault entries, upload bodies        |
| `VAULT_KEY`                | made once, kept in `DATA_DIR/vault.key` | base64 of 32 bytes; AES-256-GCM credential vault |
| `SESSION_HMAC_KEY`         | made once, kept in `DATA_DIR/session.key` | base64 of 32 bytes; HMAC-SHA-256 over session tokens |
| `ADMIN_PAGE`               | `on`                               | `off` removes the page at `/proxy/`                  |
| `SETUP_CODE`, `SETUP_CODE_FILE` | a new code at each start, in the log | your own setup code, at least 12 characters, until a password is set |
| `ADMIN_API_TOKEN`, `ADMIN_API_TOKEN_FILE` | unset (off)         | turns on the [admin API](/docs/imap-proxy/admin-api); a missing file is made with a new token |
| `NODE_EXTRA_CA_CERTS`      | unset                              | file with the certificate of your own authority      |
| `LOGIN_GRANT_SECRET`       | unset (off)                        | 32+ characters, same value as in Bulwark; new addresses need a grant, see [Only for users of your webmail](#only-for-users-of-your-webmail) |
| `GMAIL_LABEL_TAGS` | `true` | Show [Gmail](/docs/imap-proxy/gmail) user labels as tags as well as folders. Only `false` turns tags off. |
| `DEFAULT_PROVIDER`         | `generic`, or on the page the server for every address | provider key when `/api/login` omits one |
| `PROVIDERS_FILE`           | `providers.json` in the working folder, then `/etc/legacy-proxy/providers.json` | mail servers by file |
| `DISCOVERY`                | unset (off)                        | `autoconfig`, `srv` or both; see [Discovery](#discovery) |
| `DISCOVERY_ALLOWED_HOSTS`  | unset (every public host)          | host names discovered mail servers must be under     |
| `LOG_LEVEL`                | `info`                             | pino level                                           |
| `MAX_CONCURRENT_REQUESTS`  | `10`                               | per account, advertised and enforced, see [Limits](#limits) |
| `MAX_OBJECTS_IN_GET`       | `500`                              | advertised and enforced, see [Limits](#limits)       |
| `MAX_OBJECTS_IN_SET`       | `500`                              | advertised and enforced, see [Limits](#limits)       |
| `MAX_SIZE_UPLOAD`          | `50000000` (50 MB)                 | upload endpoint body limit, advertised in caps       |
| `MAX_UPLOAD_STORAGE_PER_ACCOUNT` | `100000000` (100 MB)         | pending uploads one account may have stored          |
| `BLOB_CACHE_MAX_BYTES`     | `268435456` (256 MiB)              | total size of cached mail parts                      |
| `BLOB_CACHE_MAX_PART_BYTES`| `50000000` (50 MB)                 | largest part kept when a new message is built from it; `0` keeps none |
| `BLOB_CACHE_TTL_HOURS`     | `168` (7 days)                     | how long a cached part is kept                       |
| `MAX_SIZE_REQUEST`         | `10000000` (10 MB)                 | JMAP POST body limit, advertised in caps             |
| `MAX_CALLS_IN_REQUEST`     | `64`                               | per-envelope method-call cap                         |
| `JMAP_DEBUG`               | unset                              | set to `1` to log every request/response shape       |
| `LOG_SUBMISSION_ADDRESSES` | unset                              | set to `1` to log sender and recipients of each send |
| `PUSH_ALLOW_PRIVATE_URLS`  | unset                              | set to `1` to allow push URLs on private networks and plain `http` (IMAP backend) |
| `TRUST_PROXY`              | unset                              | reverse proxy addresses or ranges, see [Client addresses](#client-addresses)       |
| `CALDAV_POLL_SECONDS`      | `120`                              | CalDAV change check for open event streams; `0` off  |
| `MAX_INVITATIONS_PER_HOUR` | `1000`                             | people one account can invite in an hour, see [Invitations](#invitations) |

## Reverse proxy

The proxy only speaks plain HTTP. Put Caddy, Traefik, or nginx in front of it.

The Session resource uses the address the client called: the `Host` header, with `https` when the reverse
proxy sends `X-Forwarded-Proto: https`. If your reverse proxy changes the `Host` header, set `PUBLIC_URL` to the
URL clients see. A wrong value breaks every client.

Set `TRUST_PROXY` to the reverse proxy's address or network too (see
[Client addresses](#client-addresses)), so the [login limits](/docs/imap-proxy/security#login-limits) count by
the client's address and not the reverse proxy's.

With a reverse proxy in front, port 8080 should not be reachable from anywhere
else: a caller that bypasses the reverse proxy skips its TLS. The compose files
publish it on `127.0.0.1` only, which is enough for a reverse proxy on the same
host; one in another container reaches the proxy over their shared Docker
network and needs no published port at all. Publish it on all interfaces
(`"8080:8080"`) only when nothing is in front.

### Client addresses

`TRUST_PROXY` names the reverse proxies whose `X-Forwarded-For` entries the
proxy believes, as a comma-separated list of IP addresses and CIDR ranges. The
[login limits](/docs/imap-proxy/security#login-limits) count by the client address this gives:

- Unset, empty, `false`, `0`, `no` or `off`: the socket's address is the
  client's. Behind a reverse proxy that is the proxy's address, so everyone
  behind it shares one budget: ten wrong passwords from anyone hold that user
  name for everyone, and 50 hold every new login. Docker's userland proxy (Docker
  Desktop, published IPv6 ports) hides client addresses the same way.
- The reverse proxy's own address or network: a request that arrives from one
  of them is counted by the address that proxy appended to `X-Forwarded-For`
  (Caddy and Traefik do this by default, nginx with
  `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`). A request
  from any other address is counted by its own address, whatever header it
  sends.

A reverse proxy on the same host, with the proxy listening on loopback
(`LISTEN_HOST=127.0.0.1`, or the compose files' `127.0.0.1` port):

```bash
TRUST_PROXY=127.0.0.1,::1
```

A reverse proxy in front of the container: requests reach the container from
its Docker network, whether the reverse proxy is another container on that
network or runs on the host and uses the published port (Docker forwards those
from the network's gateway). Trust that network's range, which
`docker network inspect <network> --format '{{range .IPAM.Config}}{{.Subnet}} {{end}}'`
prints (compose names the network after the folder: `legacy-proxy_default` in
the setup of the proxy alone):

```bash
TRUST_PROXY=172.18.0.0/16
```

A reverse proxy on another host: put that host's address in `TRUST_PROXY`, and
publish port 8080 on the address that host reaches, not on all interfaces (for
example `"10.0.0.5:8080:8080"` in the compose file, with `TRUST_PROXY=10.0.0.4`).

A webmail in front of the proxy: Bulwark checks every sign-in from its own
server and names the user's address in `X-Forwarded-For`, so all its users reach
the proxy from the webmail server's address. Put that address in `TRUST_PROXY`
as well, next to any reverse proxy, and run the webmail itself behind a reverse
proxy it trusts, so the address it passes on is the user's. For a webmail on
10.0.0.7 and a reverse proxy on the proxy's own host:

```bash
TRUST_PROXY=127.0.0.1,::1,10.0.0.7
```

Without it, 50 wrong passwords through the webmail within 15 minutes hold
new sign-ins that go through it, for every user. People who signed in through
it in the last 30 days go on.

Private, loopback and link-local ranges may be given whole (`10.0.0.0/8`,
`172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10`, `127.0.0.0/8`,
`169.254.0.0/16`, `fc00::/7`, `fe80::/10`, `::1`). Ranges in public space may be
at most a `/8` for IPv4 and a `/32` for IPv6. Anything else stops the proxy at
start with one line that says what to write instead: a hop count such as `1` (a
caller that reaches port 8080 directly could write its own header), `true` or
`yes`, a wider public range, an IPv6 range that covers
IPv4-mapped addresses (`::ffff:0:0/96`; write the IPv4 address or range
itself), entries that together cover every address, a host name, or an empty
entry. If you set `TRUST_PROXY=1` or `TRUST_PROXY=true` before, replace it with
the reverse proxy's address or network when you upgrade.

## Mail servers by file

Mount a `providers.json` and the proxy uses it instead of the servers saved on the page. The page then shows the servers but can't change them. Restart the proxy after a change.

An account belongs to its server's key in the file. When you rename a key, or move from the file to the page, people sign in again with their email address. They keep their old account, with identities and signatures, if the new server lists their domain or the proxy finds the same mails there as before. Otherwise they start with a new account, because a server for every address may give the same name to somebody else. So enter your domains for the server before people sign in. After 30 days the proxy deletes accounts without a server, with everything it keeps for them. The log warns about them at each start. Accounts that sign in with a bare name instead of an address don't move over.

```yaml
    volumes:
      - data:/data
      - ./providers.json:/etc/legacy-proxy/providers.json:ro
```

`providers.example.json` ships entries for Gmail and a generic
`$IMAP_HOST` / `$SMTP_HOST` / `$SIEVE_HOST` / `$CARDDAV_HOST` / `$CALDAV_HOST`
template. `sieve`, `carddav` and `caldav` can be `null`: their JMAP methods
then return empty results or, for vacation and Sieve scripts, answer
`forbidden`. An optional `domains` array on a provider turns on
[provider selection](#provider-selection) by domain;
`providers.two-servers.example.json` shows two providers set up that way.
CardDAV logs in with the user's mail credentials. When the DAV server wants
a different login (mailbox.org app passwords, for example, are scoped to one
service), set `username`, `password` and `forUser` on the `carddav` / `caldav`
entry:

```json
"carddav": { "host": "dav.mailbox.org", "port": 443, "secure": true,
             "username": "$DAV_USERNAME", "password": "$DAV_PASSWORD",
             "forUser": "me@example.org" }
```

A provider's settings apply to everyone who logs in through it, so the DAV
login is used only for the mail login named in `forUser`; everyone else keeps
their own. Setting some of the three keys but not all is an error.

An optional `caldav` entry (same shape as `carddav`, discovery default
`/.well-known/caldav`) turns on calendars.

When a server wants only the part of the login before the `@` (`alice`
instead of `alice@example.org`), set `"localPartLogin": true` on its entry.
Each of `imap`, `smtp`, `sieve`, `carddav` and `caldav` takes it on its own,
so set it on every entry whose server needs it. A separate DAV login set with
`username` is used as written.

## Invitations

From 1.3.1, the proxy sends invitations, changes, cancellations and answers when the calendar server doesn't, as with Radicale. They go out as mail through your mail server, from the person's own address, with an English text. A copy goes into Sent.

A calendar server that says it sends them itself (`calendar-auto-schedule` in its `DAV` header) goes on doing so. For most servers there is nothing to set. If yours is an exception, change **Who sends invitations**:

| Setting | Value | When |
| --- | --- | --- |
| **Automatic** | `auto` | The default: the calendar server if it says that it sends them, else the proxy |
| **This proxy** | `proxy` | The calendar server says that it sends them, but none arrive, for example because it has no mail server set up. Counts for people invited from then on |
| **The calendar server** | `server` | It sends them without saying so, such as Radicale with its email hook. Otherwise guests get every invitation twice. Answers still come from the proxy, because such a server sends none |

Where you set it depends on how the proxy was installed:

- **With the Compose file, or on its own:** on the [proxy's own page](/docs/imap-proxy#change-it-later) at `/proxy/`, with the calendar server's host and port.
- **With the installer:** that page isn't reachable from outside. Run [this command](#with-the-installer) on the server.
- **With a `providers.json`:** in the file, then restart the proxy:

  ```json
  "caldav": { "host": "dav.example.com", "port": 443, "secure": true, "invitations": "server" }
  ```

- **In Bulwark's admin console**, under **Server > IMAP mail servers**, from Bulwark 1.26.4. Up to 1.26.3 it doesn't show the setting, and saving the server there leaves the value in the proxy as it was while the host stays the same.

- One account can invite 1,000 people in an hour. Change that with `MAX_INVITATIONS_PER_HOUR`. Changes and cancellations for people who were already invited don't count.
- Nobody is written to about a meeting that is over, and only people who were invited from here get a cancellation.
- When the mail server can't be reached, a new or changed event with guests isn't saved, and Bulwark says why. You can then save it without telling them.

### With the installer

This sets **The calendar server** for every mail server you entered. For another value, write `auto` or `proxy` in place of `server`:

```bash
sudo docker exec -i bulwark-legacy-proxy node - server <<'EOF'
const call = async (path, body) => {
  const token = require("fs").readFileSync("/run/legacy-proxy/token", "utf8").trim();
  const headers = { authorization: "Bearer " + token, ...(body && { "content-type": "application/json" }) };
  const res = await fetch("http://127.0.0.1:8080/api/admin/v1" + path, { method: body ? "PUT" : "GET", headers, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};
(async () => {
  for (const { id, accounts, ...server } of (await call("/servers")).servers) {
    if (!server.caldav) continue;
    server.caldav.invitations = process.argv[2];
    const saved = await call("/servers/" + id, server);
    console.log(saved.caldav.host + ": " + (saved.caldav.invitations || "auto"));
  }
})();
EOF
```

It prints each calendar server with the value it has now, such as `dav.example.com: server`. Nobody is signed out, and it counts from the next invitation on.

### Answers from guests

This needs Bulwark [1.26.4 or newer](#the-bulwark-version). A guest's answer comes as a mail. When the organizer opens it, Bulwark shows who answered what, and a click puts the answer and the guest's comment into the event. Nothing changes without the click. Only the guest's own answer goes in: another time or another title in the mail is ignored, and an older answer doesn't replace a newer one.

Where the calendar server sends the invitations, taking the answers is its job too, so Bulwark offers nothing there.

### The Bulwark version

The proxy sends invitations, changes, cancellations and answers with older Bulwark versions too. Four things need Bulwark 1.26.4 or newer. Until you have it:

- **A guest's answer** shows only in its mail. Bulwark says there that it updates your event, but the event stays as it is.
- **A newer version of an invitation** has to be entered by hand. The mail shows the new time. Bulwark says "Already in your calendar" next to it, but the event there keeps the old time until you change it.
- **When the mail server can't be reached**, a changed series, a dragged or deleted event and an answer are saved without anyone being told. Bulwark doesn't say so, the proxy's log does.
- **Who sends invitations** isn't in the admin console, see [above](#invitations).

### Who an invitation is from

Bulwark shows "It isn't certain who sent this message" on an invitation unless the mail server vouches for the sender. It does in two ways:

- For mail from outside, it checks SPF, DKIM or DMARC and writes the result into the `Authentication-Results` header. If yours doesn't check senders, every invitation from outside gets the notice.
- For mail between colleagues, its `Received` lines show that someone signed in handed it in on the same server. A spam filter on another machine hides that, so invitations between colleagues get the notice there. Let the mail server refuse a From address that isn't the user's own, or a colleague can send invitations and answers in another one's name without the notice.

With the notice, Bulwark also asks before it updates an event.

For both, the mail server has to see the real address a mail comes from. Behind a load balancer or a proxy that passes mail on under its own address, SPF checks the wrong address. If that address is `127.0.0.1` or `::1`, mail from outside can even pass for a colleague's. Turn on the PROXY protocol on both sides there, and let the mail server accept it only from the load balancer's address. Or let mail reach the mail server directly.

## Provider selection

The proxy picks one provider for each login, in this order:

1. an explicit `provider` in the `/api/login` body, if present;
2. the provider in `providers.json` whose `domains` list contains the
   username's email domain (case-insensitive), as in RFC 8620 §2.2;
3. with [discovery](#discovery) turned on, the mail servers the domain
   publishes itself;
4. otherwise the server for every address on the page, or `DEFAULT_PROVIDER` with a file.

If none of these gives a provider (the domain is not listed, discovery is off
or finds nothing, and `DEFAULT_PROVIDER` names no entry in `providers.json`),
the login is answered `401` and counts as a failed login. The log says `login refused` with the reason and the domain.

Give each provider a `domains` array to enable step 2:

```json
{
  "posteo":      { "domains": ["posteo.de", "posteo.net"], "imap": { ... }, ... },
  "mailbox-org": { "domains": ["mailbox.org"],             "imap": { ... }, ... }
}
```

A domain can only belong to one provider. If two backends share a domain, use
the `provider` field of `/api/login` for the exception.

## Discovery

Discovery finds the IMAP and SMTP servers of an email domain that
`providers.json` does not list, so users on their own domain at a regular
hoster can sign in without the operator adding every domain. It is off by
default. Turn it on with `DISCOVERY`:

```bash
DISCOVERY=autoconfig,srv
# optional: only use mail servers under these domains
DISCOVERY_ALLOWED_HOSTS=hoster.net,mail.example.org
```

The proxy tries the sources in this order, whatever order `DISCOVERY` lists them
in. The first one that gives both an IMAP and an SMTP server wins:

1. `autoconfig`: the Mozilla autoconfig file at
   `https://autoconfig.<domain>/mail/config-v1.1.xml`, then at
   `https://<domain>/.well-known/autoconfig/mail/config-v1.1.xml`. The
   proxy does not ask the Thunderbird ISP database.
2. `srv`: the RFC 6186 SRV records `_imaps._tcp` and `_imap._tcp` for IMAP,
   and `_submissions._tcp` and `_submission._tcp` for SMTP, by priority and
   weight.

Discovery runs before `DEFAULT_PROVIDER` is used, and never for a domain listed
in `providers.json`. If the server behind `DEFAULT_PROVIDER` hosts domains of
its own, list them in its `domains` when you turn discovery on, or their users
may be sent to the servers their domain publishes. Users who type a name without
`@` always get `DEFAULT_PROVIDER`.

A discovered provider works like an entry in `providers.json`, with IMAP and
SMTP only: no ManageSieve (vacation replies, Sieve filters) and no CardDAV.
Accounts on it are stored under the key `discovered:<domain>`. Once the mail
server accepts a login, the proxy keeps the provider in the database, so the
domain's accounts keep working after a restart and while discovery has no
answer. If a later discovery finds other servers, they replace it after the next
successful login. The stored logins of the domain's other accounts are not sent
to the new servers: those people sign in again and keep their identities and
signatures. With `DISCOVERY` unset, kept providers are not used. If you later add
the domain to `providers.json`, its users get new accounts under that provider's
key, as with any provider change.

The proxy is public, so what a domain publishes is not trusted:

- Only encrypted servers are taken: IMAP with implicit TLS or STARTTLS on any
  port, and SMTP submission with implicit TLS on port 465 or STARTTLS on port
  587. Certificates must be valid for the host name.
- Every host must be a plain host name. In autoconfig files `%EMAILDOMAIN%`
  in a host name is filled in; other placeholders, IP addresses and ports are
  refused. The login name may be `%EMAILADDRESS%` (the default) or
  `%EMAILLOCALPART%`; servers that ask for any other login name are skipped.
- Every host, the autoconfig web servers included, must resolve to public
  addresses only. A host with any private, loopback, link-local, multicast or
  reserved address is refused. The same check as for push URLs is used.
- Each IMAP and SMTP connection to a discovered server resolves the host
  again, checks the address, and connects to that address with the host name
  kept for the certificate check. A name that changes its address between the
  check and the connect reaches nothing else.
- `DISCOVERY_ALLOWED_HOSTS`, when set, limits the IMAP and SMTP hosts to the
  listed names and the names below them (`hoster.net` allows
  `imap.hoster.net`). It does not limit where the autoconfig file is fetched
  from. Kept providers that no longer match are not used.
- The autoconfig fetch has a 5 second timeout and reads at most 64 KB. It
  follows at most three redirects, only to https and to a host name, which may
  be another host (shared hosters send the domain's `/.well-known` URL to their
  own autoconfig host). Each hop is checked like the first: public addresses
  only, a connection to the checked address, and a certificate valid for that
  hop's host. Plain http is never fetched. DNS lookups time
  out after 3 seconds, and one domain's whole discovery after 10 seconds.
- Answers are cached in memory per domain: found servers for an hour, nothing
  found for 5 minutes, at most 1,000 domains. Logins for one domain at the same
  time share one discovery.
- Discovery runs only after a login took a login slot, and a login that finds
  no provider counts as a failed login (see [Login limits](/docs/imap-proxy/security#login-limits)), so
  a caller can't make the proxy look up domains without limit.

## Encryption to the mail server

Each `imap`, `smtp` and `sieve` entry in `providers.json` says how the proxy
reaches that server:

- `"secure": true`: implicit TLS from the first byte (IMAP 993, SMTP 465).
- `"starttls": true`: a plain connection that must be upgraded with STARTTLS
  before the proxy logs in. If the server does not offer STARTTLS, or the
  upgrade fails, the connection is dropped and no credentials are sent.
- neither: a plain connection, and the password crosses the network in clear.

When `secure` is left out it means implicit TLS for IMAP, implicit TLS on port
465 for SMTP, and plain for ManageSieve; with `"starttls": true` it means plain
plus the required upgrade. `"secure": true` together with `"starttls": true` is
a configuration error. For `carddav`, `"secure": true` means https; anything
else means Basic auth over plain http.

A plain connection is accepted only when the host is loopback (`localhost`,
`127.0.0.0/8`, `::1`) or the entry says `"allowPlaintext": true`. The providers
file is checked at start, and an entry that would send a password in clear stops
the proxy with a message that names the provider and the service. An existing
deployment with such an entry (IMAP on 143 with `"secure": false`, or SMTP on
587 without `"starttls": true`, which used to upgrade only when the server
offered it) has three ways out:

1. implicit TLS: `"secure": true` on the server's TLS port;
2. required STARTTLS: `"starttls": true`, with `"secure": false` or no `secure`;
3. a plain connection on purpose: `"allowPlaintext": true`, for a server on a
   network you trust.

## Limits

The limits the Session resource advertises are the ones the proxy enforces:

- A `/get` with more `ids` than `MAX_OBJECTS_IN_GET` (counted after result
  references are resolved; `SearchSnippet/get` counts `emailIds`, `Email/parse`
  counts `blobIds`) and a `/set` whose `create`, `update` and `destroy` together
  exceed `MAX_OBJECTS_IN_SET` (`Email/copy` counts `create`, `Email/import`
  counts `emails`) are answered `requestTooLarge` before the method runs.
  `ids: null` is left to the method.
- A `POST /jmap` while the account already has `MAX_CONCURRENT_REQUESTS`
  requests running is answered `400` with the `urn:ietf:params:jmap:error:limit`
  problem and `"limit": "maxConcurrentRequests"`, before any method runs, so the
  client can retry it.
- Uploads: one account may have at most `MAX_UPLOAD_STORAGE_PER_ACCOUNT` bytes
  of pending uploads stored (they expire after 24 hours). An upload past that is
  answered `413` with the `urn:ietf:params:jmap:error:limit` problem and
  `"limit": "maxUploadStoragePerAccount"`.
- Attachments: an `Email/set` create whose attachments together exceed
  `maxSizeAttachmentsPerEmail` is answered `tooLarge`, before anything is
  written to the mail server.
- Event streams: at most 10 open per account. The eleventh closes the oldest.

The Gmail backend advertises and enforces its own object limits (100 per get,
20 per set).

## Only for users of your webmail

By default anyone with an account at one of your providers can sign in
through the proxy. To keep it for the users of your own Bulwark, set the same
random value as `LOGIN_GRANT_SECRET` here and in Bulwark (at least 32
characters, for example from `openssl rand -base64 32`), and mark the proxy's
server entry in Bulwark as only usable as an extra account.

The proxy then refuses a login for an address it has no account for yet,
with `401` and before it looks up a provider or contacts a mail server,
unless the login carries a grant from Bulwark in the `X-Bulwark-Login-Grant`
header. Bulwark sends one from its own server when a user who is signed in to
your main mail server adds the address as an extra account. A grant is good
for one login of that address at this proxy (`PUBLIC_URL`), for one minute
(30 seconds of clock difference allowed), and only once. The log names the
Bulwark account each new address was added from.

Addresses that already have an account here sign in as before, over
`/api/login` and HTTP Basic, without a grant. Accounts from before you set the
secret stay; delete the ones you don't want from the database. The Gmail API
connection has its own allowlist, `GMAIL_ALLOWED_EMAILS`.

For this, set `PUBLIC_URL` to the URL that Bulwark has for the proxy: a grant names it.
