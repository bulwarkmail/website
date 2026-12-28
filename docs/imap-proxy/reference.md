---
title: Supported features
description: JMAP methods, transports and mail server protocols the Legacy Proxy supports, and what it does not.
---

# Supported features

The proxy follows RFC 8620 and RFC 8621 and is tested with the official [jmapio/jmap-test-suite](https://github.com/jmapio/jmap-test-suite). It is built for Bulwark, but any client that speaks JMAP for Mail should work.

## What works

JMAP method coverage:

| Type              | Methods                                                              |
| ----------------- | -------------------------------------------------------------------- |
| Core              | `Core/echo`, `Blob/copy` (rejects with `fromAccountNotFound`)        |
| Mailbox           | `get`, `query`, `queryChanges`, `changes`, `set`                     |
| Email             | `get`, `query`, `queryChanges`, `changes`, `set`, `copy`, `import`, `parse` |
| SearchSnippet     | `get` (returns null snippets; IMAP exposes no match offsets)         |
| Thread            | `get`, `changes` (persistent header index in SQLite, updated incrementally per folder) |
| Identity          | `get`, `set`, `changes` (the login's identity plus up to 100 added for aliases; the mail server decides at sending whether the login may use an address) |
| EmailSubmission   | `get`, `query`, `changes`, `set` (with `onSuccessUpdateEmail` / `onSuccessDestroyEmail`) |
| VacationResponse  | `get`, `set`, `changes` (full body + dates round-tripped through Sieve)  |
| SieveScript       | `get`, `query`, `changes`, `set` (with `onSuccessActivateScript` / `onSuccessDeactivateScript`), `validate` (RFC 9661 over ManageSieve; bodies served by the download route) |
| PushSubscription  | `get`, `set` (verification handshake, relay forwarding, expiry caps) |
| AddressBook       | `get`, `changes`, `set` (extended MKCOL / PROPPATCH / DELETE via CardDAV) |
| ContactCard       | `get`, `query`, `queryChanges`, `changes`, `set` (PUT / DELETE via CardDAV) |
| Calendar          | `get`, `set` (MKCALENDAR / PROPPATCH / DELETE via CalDAV; no sharing) |
| CalendarEvent     | `get`, `query` (`inCalendar(s)`, `after` / `before`, `uid`, text filters, nested `AND` / `OR`), `changes` (sync-collection), `set` (PUT / DELETE via CalDAV, with [invitations](/docs/imap-proxy/configuration#invitations)), `parse` (uploads and mail parts), `takeOver` (an organizer's newer version of an invitation, or a guest's answer, from the mail) |
| ParticipantIdentity | `get`, `set` (the login's address plus the calendar server's `calendar-user-address-set`) |
| CalendarEventNotification | `query`, `get` (always empty: CalDAV has no notification inbox) |
| Quota             | `get` (stub returning empty list, so probing clients don't error)    |

Capabilities advertised on the Session resource:

- `urn:ietf:params:jmap:core`
- `urn:ietf:params:jmap:mail`
- `urn:ietf:params:jmap:submission`
- `urn:ietf:params:jmap:vacationresponse`
- `urn:ietf:params:jmap:contacts` (only when the active provider has CardDAV)
- `urn:ietf:params:jmap:calendars` (only when the active provider has CalDAV)
- `urn:ietf:params:jmap:sieve` (only when the active provider has ManageSieve and its server has answered: extensions and limits come from its greeting, read without logging in, kept for an hour, and retried in the background with a growing delay while the server is down; after a restart the last answer holds for up to 7 days until the server answers)
- `urn:bulwark:params:jmap:sieve` (vendor capability used by the vacation handler)
- `https://bulwarkmail.com/ns/jmap/invitation-updates` (`CalendarEvent/takeOver`; only when the active provider has CalDAV)
- `https://bulwarkmail.com/ns/jmap/installation` (`id`: a random id of the data folder. Account ids start over in a new
  data folder, and this tells a client that they did)

Transport:

- `POST /jmap`, `GET /jmap/session`, `/.well-known/jmap` redirect.
- `GET /jmap/download/{accountId}/{blobId}/{type}/{name}` for IMAP-backed
  message blobs, previously-uploaded blobs and Sieve scripts (read live with
  GETSCRIPT; a script's blobId stands for one body, and is not found once the
  script has another).
- `POST /jmap/upload/{accountId}` with a 24h retention sweep.
- `GET /jmap/eventsource` (RFC 8620 §7.3). `state` events on every counter
  bump, with `types`, `closeafter`, and `ping` query params.
- `PushSubscription/set` runs a one-shot `PushVerification` POST against the
  subscriber URL; once verified, every state change is forwarded as a
  `StateChange` POST. 404 / 410 responses retire the subscription; 8
  consecutive non-2xx responses also retire it. A 429 or 503 doesn't count:
  the subscription waits for the relay's `Retry-After` (or 5 s, doubling up
  to 10 minutes) and then gets one `StateChange` for everything that changed
  meanwhile.
- A push URL must be `https` and its host must resolve to public addresses
  only. This is checked when the subscription is created and again for every
  POST: the host is resolved once and the POST goes to the address that was
  checked. Redirects are not followed, and a failed delivery logs the host,
  never the URL. A relay on a private network, or one reached over plain
  `http`, needs `PUSH_ALLOW_PRIVATE_URLS=1`.
  When upgrading from a version without this check: a subscription whose URL
  is `http` stops being delivered unless `PUSH_ALLOW_PRIVATE_URLS=1` is set.
  Each delivery then fails inside the proxy (logged with the host), and after
  8 failed deliveries the proxy removes the subscription. A released Bulwark
  webmail then tries to create a new one at its daily push resync, is refused
  ("push URL must use https") and doesn't tell the user, so push stays off.
  Before upgrading, serve the push relay over `https` and point the webmail's
  relay URL at it, or set `PUSH_ALLOW_PRIVATE_URLS=1` (which also lifts the
  private-address check). Users get push back at the webmail's next resync,
  or at once with **Re-register** under "Notifications when Bulwark is
  closed" in its settings.
- IMAP IDLE: the proxy keeps a dedicated IMAP socket per account that has at
  least one verified push subscription or an open event stream
  (`/jmap/eventsource`), watching INBOX. After the account's last stream
  closes the socket stays two more minutes, so clients that reconnect (or
  use `closeafter=state`) don't log in again each time. New arrivals bump
  `EmailDelivery` (and `Email`, `Mailbox`); other-device flag changes bump
  `Email`; expunges bump `Email` and `Mailbox`.
  IDLE only watches INBOX. While a client has an event stream open, the proxy
  therefore lists the folders every 30 seconds, and less often on a server that
  takes long over it. New mail and changes in other folders, and folders made
  or deleted by another program, bump `Email` and `Mailbox` then.

Backends:

- IMAP via [imapflow](https://github.com/postalsys/imapflow), through a
  request-path pool of up to three interactive and two bulk connections per
  account (separate from the IDLE socket). A free connection is logged out
  after 5 minutes without use.
- ManageSieve (RFC 5804) for SieveScript (RFC 9661) and the vacation
  autoresponder. ManageSieve runs one active script per user. Where the
  server offers the `include` extension (RFC 6609), switching the responder
  on stops no filter: the proxy makes a small script of its own the active
  one, `main` (`main-1`, … while another script holds that name), which
  holds no rule and includes the script that was active and, while the
  responder is on, the responder's with
  `include :personal :optional "vacation";`. Switching the responder on or
  off adds or removes that one line. SieveScript/get does not list `main` and
  shows as active the script it includes, which
  `onSuccessActivateScript` and `onSuccessDeactivateScript` change there;
  the responder's script is then never the active one, and activating it
  switches the responder on without deactivating anything. An account whose
  responder's script holds the active slot, as an earlier proxy left it, gets
  `main` at the next write, with the script the responder had taken the slot
  from running again.
- A client may include the responder's script from its own active script
  instead, under a test to answer some senders only. The proxy then leaves
  its own include out, since two vacation actions for one message fail the
  whole script (RFC 5230 §4.7), and puts it back when that script stops
  including it. VacationResponse `isEnabled` is true when the responder's
  script carries the action and either of the two includes it. Only an
  include written in the active script itself is seen, not one in a script
  that it includes.
- On a server that does not announce `include`, one script runs at a time:
  switching the responder on makes its script the active one, and the
  filters do not run until it is switched off, which makes their script
  active again. The session lists the server's extensions under
  `sieveExtensions`; `include` missing there means this applies.
- The responder's script is called `vacation`, as on Stalwart up to 1.1:
  SieveScript/get lists it and SieveScript/set may activate it, but only
  VacationResponse/set changes it, and nothing destroys it (RFC 9661 §4). A
  script the responder wrote under its earlier name, `bulwark-vacation`, is
  listed as `vacation` and moved to that name by the next write. The
  responder knows its script by a marker line in it: a `vacation` script
  another client wrote is an ordinary script, left alone, and the responder
  then keeps its own under `bulwark-vacation`. SieveScript/set gives neither
  name to another script.
- SMTP Submission via nodemailer.
- CardDAV (RFC 6352) for AddressBook and ContactCard. Reads are
  PROPFIND / `addressbook-multiget`. The list of a book's contacts is kept while
  the server names the same `getctag`, for at most two minutes; writes are `PUT` with `If-None-Match: *`
  (create) or `If-Match` (update), `DELETE`, extended `MKCOL` (RFC 5689) and
  `PROPPATCH`. Cards are re-serialised as vCard 4.0 on update; properties the
  JSContact projection doesn't model (PHOTO, IMPP, X-*, …) are carried over
  untouched.
  A CardDAV account with no collections at all (a fresh Radicale user, for
  example) gets a `Contacts` address book created on the first
  `ContactCard/set`.
  An address book's `myRights` follow the `DAV:current-user-privilege-set`
  the server reports (RFC 3744 §5.4): without `write-content`, `write` or
  `all`, `mayWrite` and `mayDelete` are false, `ContactCard/set` refuses
  writes into the book as `forbidden`, and the default book is the first
  writable one. A server that reports no privileges keeps full rights.
  Requests, and the user's credentials, go only to the configured `carddav`
  host, port and scheme. An href or a redirect that points anywhere else is
  not followed, during discovery too; a redirect on the same host is (at most
  four hops). A provider whose `/.well-known/carddav` redirects to another
  host (iCloud-style setups) therefore has no contacts until that host is
  configured directly: set `host`, `port` and `secure` to the server the
  redirect leads to, and `basePath` to the DAV root there, or `principalPath`
  to the user's principal to skip discovery.
- CalDAV (RFC 4791) for Calendar and CalendarEvent. Event lists are a
  `calendar-query` with the JMAP `after` / `before` range passed through as a
  `time-range`; bodies come from `calendar-multiget` and are projected to
  JSCalendar. Recurring series are returned as rules plus overrides, not
  expanded; tasks (VTODO) are skipped. Writes are `PUT` (`If-None-Match: *` /
  `If-Match`) and `DELETE`; an update re-serialises the event but keeps its
  VTIMEZONEs and any properties the projection doesn't model. Moving an event
  to another calendar is rejected. With `sendSchedulingMessages`, the calendar
  server or the proxy tells the attendees (see [Invitations](/docs/imap-proxy/configuration#invitations)).
  Somebody who couldn't be told of a saved change is in `notTold` of the
  response, by event id.
  `CalendarEvent/changes` uses `sync-collection` (RFC 6578) where a calendar
  offers a sync token; a calendar with only a `getctag`, or with neither (then
  a digest of its members' etags stands in), can tell that it changed but not
  what, and the client lists it again. CalDAV has no push: while a client has
  an event stream open, the proxy checks its calendars every
  `CALDAV_POLL_SECONDS` and sends a `StateChange` when they moved.

Auth and storage:

- IMAP-side mechanisms: `PLAIN`, `LOGIN`, `XOAUTH2`. Bring-your-own-token works
  for OAuth providers.
- HTTP-side: `Authorization: Bearer <token>` (HMAC-SHA-256 session tokens) and
  `Authorization: Basic ...` (probed against IMAP, then cached for 5 min).
- Credentials sealed with AES-256-GCM and stored in SQLite.
- State, mailboxes, identities, vacation cache, Sieve script ids, push
  subscriptions, and the upload table are in one better-sqlite3 database under
  `DATA_DIR`.

Sort and filter:

- Server advertises `emailQuerySortOptions: ["receivedAt"]`. A pure
  `receivedAt` sort (what clients send by default) comes from the server's SORT.
  Without SORT, the proxy reads the dates once per folder and then those of new
  mail only. The first list of a large folder doesn't wait for that: it comes in
  UID order, and the `Email` state moves if the order turns out different. The handler also accepts `size`, `from`, `to`,
  `subject`, `sentAt`, and `hasKeyword` (those pay a per-match FETCH).
- `hasAttachment` filter is rejected: IMAP without a server-side flag for it
  cannot answer cheaply.
- `*/changes` and `Email/queryChanges` use a change log seeded by
  IDLE / `Email/set` / `Mailbox/set`, so a client with a recent `sinceState`
  gets a precise diff. When the log has rotated past the requested state, the
  proxy returns `cannotCalculateChanges`.

## Not implemented

- WebSocket transport (`@fastify/websocket` is in the deps tree but no `/jmap/ws`
  handler is registered, so the capability is not advertised).
- CardDAV cards live in exactly one collection, so `ContactCard/set` rejects
  `addressBookIds` changes (moving a card between books) with
  `invalidProperties`. `AddressBook/set` only persists `name` and
  `description`; `isDefault`, `sortOrder`, `isSubscribed` and `color` have no
  CardDAV equivalent and are accepted but ignored. No sharing (`shareWith`).
- The JSContact ⇄ vCard translation covers name, nicknames, emails, phones,
  organisations, titles, addresses, notes, links, anniversaries, kind and
  group members. Other JSContact properties sent on create (media,
  onlineServices, …) are dropped; on update the corresponding vCard lines
  are preserved as-is.
- Multi-mailbox membership: an Email lives in exactly one IMAP folder. JMAP
  operations that try to add or remove a mailbox membership treat the move as
  a copy + expunge, which produces a new id rather than preserving the old
  one. The compliance allowlist documents the affected upstream tests.
- `Thread/changes` for the case where the last email of a thread is destroyed
  (the index has no live thread to look up; allow-listed).
- Cross-account `Blob/copy` (no shared blob namespace between IMAP accounts).
- Web Push payload encryption (`keys` on PushSubscription is accepted but
  ignored; the Bulwark relay re-encrypts with its own VAPID key).
