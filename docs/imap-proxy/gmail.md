---
title: Gmail
description: Use Gmail through the proxy, with an app password or the Gmail API.
---

# Gmail

There are two ways. The app password is the simple one.

## App password

Turn on 2-step verification in the Google account, create an [app password](https://support.google.com/accounts/answer/185833) and enter the Gmail address on the [setup page](/docs/imap-proxy). People sign in with the app password. In a `providers.json`, use the `gmail` entry of `providers.example.json`. XOAUTH2 also works if you bring your own access token.

## Gmail API connection (experimental)

This opt-in backend exposes Gmail labels, messages, threads and downloads over
JMAP using the Gmail API, with read-only consent by default. The existing `gmail` IMAP
provider remains available separately. This is an experimental compatibility
backend, not a complete RFC 8621 implementation.

## Google Cloud setup (done once per deployment)

Nothing in the proxy is tied to a particular Google project: every operator
brings their own OAuth client, and Google's rules for that client decide who can
connect and for how long. In the [Google Cloud console](https://console.cloud.google.com/):

1. Create a project and enable the **Gmail API** (and **Pub/Sub** if you want push,
   see below).
2. Configure the **OAuth consent screen** with the scope you intend to use:
   `https://www.googleapis.com/auth/gmail.readonly` for read-only, or
   `https://www.googleapis.com/auth/gmail.modify` for management and composition.
   Both are *restricted* scopes in Google's classification.
3. Choose the **user type** and **publishing status** deliberately:
   - **Internal** (Google Workspace organisations only): anyone in the organisation
     can connect, no verification, tokens do not expire. The best option when the
     proxy serves one company.
   - **External, Testing**: only addresses listed as *test users* (max 100) can
     connect, and Google **expires refresh tokens after 7 days**: every account must
     be reconnected weekly. Fine for a first try, not for daily use.
   - **External, In production** (press *Publish app*; no verification request
     needed): refresh tokens no longer expire, users see Google's "unverified app"
     warning once and continue via *Advanced*, and the app is capped at 100 users.
     This is the practical setting for personal and small self-hosted deployments.
   - Google's **app verification** (security assessment for restricted scopes) is
     only required to remove the warning or exceed 100 users, i.e. to run a public
     service.
4. Create an OAuth client of type **Web application** and register this exact
   redirect URI, replacing the origin with the proxy's `PUBLIC_URL`:

   ```text
   https://bridge.example.com/auth/google/callback
   ```

Store the downloaded client JSON outside the repository, readable only by the
service account. Configure the proxy:

```dotenv
PUBLIC_URL=https://bridge.example.com
GMAIL_OAUTH_CLIENT_FILE=/etc/legacy-proxy/google-oauth.json
GMAIL_ALLOWED_EMAILS=tester@gmail.com
```

`GMAIL_ALLOWED_EMAILS` is a required comma-separated allowlist of addresses and/or
whole domains written as `@example.com` (for instance
`GMAIL_ALLOWED_EMAILS=@example.com,someone@gmail.com`). The Gmail profile
returned by Google determines whether the account is allowed; form values and
login hints are not trusted. Visit `/auth/google/start` and click **Connect Gmail**.
The flow uses PKCE, a browser-bound HttpOnly cookie, and single-use state expiring
after ten minutes. Callback logs are suppressed and no tokens are returned to
the browser. Restarting the service invalidates pending authorization flows;
start again if this happens during consent.

Self-service onboarding: the first successful consent for an account issues a bridge
password, and the result page shows server, username and password exactly once,
bound to that browser and expiring after two minutes. Reconnecting later (for example
after a revoked grant or Testing's seven-day expiry) keeps the existing password
unless "Issue a new bridge password" is ticked, which replaces it and signs every
device out: the previous password stops working, and in the same step every sign-in
token and every push subscription of the account are deleted and its open event
streams end. That is what to do after losing a device; each device then signs in again
and sets push up again. A pending consent
lives in an encrypted, browser-bound cookie rather than in server memory, so abandoned
or scripted starts cannot block other users. `npm run gmail:password` remains
available for operators.

## Sign in with Google from a mail client (no bridge password)

Register the mail client with `GMAIL_OAUTH_CLIENTS` and the bridge also becomes an
OAuth 2.0 authorization server for it (authorization code with PKCE S256, public
clients, metadata at `/.well-known/oauth-authorization-server`):

```bash
GMAIL_OAUTH_CLIENTS='[{"id":"bulwark","redirectUris":["https://webmail.example.com/*/auth/callback"]}]'
```

Redirect URIs match exactly, except that `*` stands for one path segment (Bulwark
puts the locale there). The client sends the user to `/oauth/authorize`; the user
picks a Google account, and the bridge checks it against `GMAIL_ALLOWED_EMAILS`. An
account whose Gmail access is already stored signs in without a consent screen. Any
other account is sent to Google's consent once, and its grant is stored as by
**Connect Gmail**. The client then gets a single-use code, valid for a minute, and
exchanges it at `/oauth/token` for a bridge access token (`gmat_…`, one hour, Bearer
only) and a refresh token (`gmrt_…`). Every refresh answers with a new refresh token,
which the client stores in place of the old one. The token that was used still answers
for 60 seconds after its first use, so two tabs refreshing together both carry on and a
lost answer can be asked for again, but at most three times in all. A fourth try inside
the minute, or any try after it, is refused and every token of that sign-in stops
working (a copy of it is in use); the account's other sign-ins carry on. A refresh
token unused for 180 days lapses, and a sign-in ends 365 days after it was made,
however often it was refreshed: the user then signs in again. `/oauth/revoke` with a
refresh token ends its sign-in. Only keyed hashes of these tokens are stored (see [Data at rest](/docs/imap-proxy/security#data-at-rest)). They are separate
from the bridge password: every signed-in client has its own and signing in again
revokes nothing. Issuing a new bridge password and disconnecting the account delete
them all. Google tokens never
leave the bridge.

In Bulwark, give the bridge's server entry an OAuth client ID equal to the
registered `id`, and optionally a button label such as "Sign in with Google".

The Google grant, cached mail (metadata, message bodies, attachment bytes) and
uploads are sealed with `VAULT_KEY` in `DATA_DIR/gmail.sqlite3`; see
[Data at rest](/docs/imap-proxy/security#data-at-rest) for what stays in clear. Cached values expire and are
bounded to 256 MiB of logical data per account (SQLite may retain free pages).
Google Testing refresh tokens with Gmail scopes expire after seven days; reconnect
when consent expires or is revoked.

To remove an account, revoke its Google grant and delete everything the bridge stored
for it (tokens, bridge password, cache, draft mappings, signatures, send ledger and
queues):

```bash
npm run gmail:disconnect -- tester@gmail.com
```

Also remove the address from `GMAIL_ALLOWED_EMAILS` if it should not connect again.

After building, verify the saved connection (including token refresh when needed):

```bash
npm run gmail:check -- tester@gmail.com
```

This refreshes the profile/label snapshot and prints only counts. JMAP reads retry
temporary Google rate/server errors at most twice with exponential backoff and a
shared account cooldown. Long Retry-After delays return an error immediately;
permanent permission errors are not retried. The diagnostic snapshot command itself
does not retry. Token refresh is coalesced within one process; run a single writer
per data directory during this experimental stage. Google requests have timeouts,
and failed checks retain the last snapshot.

Create a dedicated JMAP password after consent, using a new private output path:

```bash
npm run gmail:password -- tester@gmail.com /private/path/jmap-login.json
```

The file contains `serverUrl`, `username` and `password` for the client's custom
JMAP account. Only a keyed hash of this randomly generated password is stored.
Reissuing it immediately revokes the previous bridge password and signs every device
out the same way as the page does: sign-in tokens and push subscriptions of the account
are deleted. Event streams the running server holds open for the account end within
five minutes. Basic auth with
that username/password or Bearer auth with the bridge password is supported;
Google tokens stay on the server. Only passwords starting with `gmap_` select the
Gmail API backend; any other password for the same address, such as an IMAP App
Password, is handled by the regular IMAP backend. A credential that starts with
`gmap_`, `gmat_` or `gmrt_` and is not a valid bridge login (a sign-in token sent
as a Basic password, a refresh token sent as a Bearer token, a revoked one) is
answered `401` and is never offered to an IMAP server, on `/api/login` neither. Removing the email from the
allowlist and restarting also blocks access, including to cached data.

Expose `/jmap`, `/jmap/*` and `/.well-known/jmap` alongside the OAuth routes at
the HTTPS reverse proxy. Account and mailbox rights stay read-only unless both
the operator enables writes and the account grants modify consent. Uploads and
submission remain unavailable until composition is enabled. Changes are synced
incrementally (see below); with push configured, clients also get EventSource
notifications instead of polling.

To enable mail management, add `https://www.googleapis.com/auth/gmail.modify`
to the Google consent configuration and set `GMAIL_WRITE_ENABLED=true`. Restart,
then reconnect through `/auth/google/start` and grant the requested permission.
The existing bridge password and account ID remain valid; reload the mail client
so it receives the new session rights. Setting the flag false disables writes
again without changing the password. Old or incomplete grants remain read-only.

Supported updates: `$seen`, `$flagged`, `$important`, mailbox membership for Inbox,
Spam, Trash and user labels; create/rename/delete flat user labels. Full keyword
maps and per-key JSON Pointer patches work. Unsupported custom keywords, draft
changes, nested label parents and permanent mail deletion are rejected.
Draft creation/uploads/sending require the additional compose flag below. Label deletion never deletes messages: nonempty labels
require `onDestroyRemoveEmails=true` to remove their membership from messages.

In management mode, All mail has the `archive` role for client interoperability.
Moving a message to All mail removes Inbox/Spam/Trash while retaining its user
labels. The All mail view still contains every message, including Inbox and
Trash. Other full mailbox replacements replace writable folder memberships;
keyword-backed/system memberships remain managed by their corresponding fields.
The server returns normalized `mailboxIds`/`keywords` after an update.

Writes are serialized per account and limited to 20 objects per set call. Each
patch is validated before sending one Gmail modify request per message. Set
responses report partial failures by ID. Ambiguous writes are not automatically
retried (including label creation); refresh before manually retrying. Successful
and uncertain writes invalidate caches and advance a persistent local revision;
reads started before invalidation cannot repopulate those cache entries. Changes
made in Gmail itself are picked up by the incremental sync described below.

Set `GMAIL_COMPOSE_ENABLED=true` together with `GMAIL_WRITE_ENABLED=true` to enable
composition. The existing verified `gmail.modify` grant is sufficient; reload the
client to discover the submission capability. By default the only identity is the
connected account address. `Identity/set` changes only `textSignature` and
`htmlSignature`; the bridge keeps them in `gmail.sqlite3` and returns them from
`Identity/get`. Name, reply-to and bcc are managed in Gmail: a patch may repeat
their current values, as an address form sends the whole identity, and is refused
if it changes them. Google signatures are not imported.

Set `GMAIL_ALIASES_ENABLED=true` to also expose the addresses configured under
Gmail's "Send mail as" (`users.settings.sendAs`, readable with the existing
`gmail.modify` grant, no new consent) as JMAP identities. The primary address keeps
its identity id and gains Gmail's display name and reply-to; every alias whose
verification status is `accepted` gets a stable id derived from the account and the
address. Pending or failed aliases are never offered. Create or edit aliases in
Gmail or the Workspace admin console; each alias keeps its own signature, set as
above. Settings are cached for five minutes; if Gmail settings are temporarily
unreachable, `Identity/get` degrades to the primary address. Drafts and MIME
imports may use any listed address in `From`. Before sending, the bridge re-reads
the settings: an alias removed meanwhile yields `forbiddenFrom` and the draft is
retained, and a draft whose `From` does not match the chosen identity is refused.

The compose path supports plain text, HTML, Cc/Bcc, reply headers, MIME body
structures, inline parts and uploaded or existing message attachments. New mail
must target Drafts. Draft saves use native Gmail drafts; Bulwark replaces an edited
draft by creating the replacement before discarding the old copy. Email/set destroy
can discard a draft, but cannot permanently delete received/sent mail. Email/import
into Drafts creates a native Gmail draft (From must be one of the account's
identities). Email/import into any other writable mailbox (Inbox, Spam, Trash,
user labels, or All mail alone to archive) files the MIME through
`users.messages.import` with `GMAIL_WRITE_ENABLED` alone: any From is accepted,
`$seen`, `$flagged` and `$important` map to Gmail's labels, other keywords are
dropped, Gmail orders the message by its Date header (`receivedAt` is ignored)
and the message is never marked as spam. Sent and Drafts cannot be import
targets except through the draft path.

Uploads preserve exact bytes (including JSON attachments), are scoped to the
account, expire after 24 hours and are capped at 25 MB each / 100 MB total per
account. Complete encoded MIME is capped at 25 MB; the session advertises an 18 MB
attachment allowance to leave room for MIME encoding. Upload/draft metadata lives
in protected SQLite, separately from the disposable read cache. Do not publish it.

Submission uses `drafts.send` and Gmail's native Sent filing. A durable intent is
recorded before calling Google; requests to send that same draft are not replayed
after an uncertain outcome, even across restarts. Only timeouts, dropped connections
and 5xx answers count as uncertain: a send Google provably never received (expired or
revoked authorization, rate limiting, a full request queue) or refused with a 4xx
answer releases the intent, so the draft can be sent again once the cause is fixed.
Check Sent before composing a new copy if the outcome is unknown; a draft whose send
is uncertain can still be discarded. This is per-draft deduplication, not
deduplication of separately created messages. Successfully sent drafts keep a stable JMAP email ID
through a persisted mapping to Gmail's new message ID. Existing drafts edited
outside the bridge are checked before sending/discarding to avoid acting on a
replacement the client has not seen.

Set `GMAIL_SCHEDULE_ENABLED=true` to add a persistent delayed-send queue (RFC 4865
FUTURERELEASE: `HOLDFOR` seconds or `HOLDUNTIL` timestamp in the envelope
`mailFrom` parameters). The session then advertises `maxDelayedSend`
(`GMAIL_MAX_DELAYED_SEND`, default 30 days) and `submissionExtensions.FUTURERELEASE`,
which is what Bulwark's "schedule send" and "undo send" use. A held submission
records account, identity, recipients, the draft's thread and a hash of the draft
MIME in protected SQLite and answers `undoStatus: pending` with `sendAt`; nothing is
sent to Google at that point and the draft stays a native Gmail draft. A worker
(every 5 s) leases due entries atomically and, before calling `drafts.send`,
re-checks composition, the identity (fresh send-as read), the draft's existence
and hash, and the send ledger. A draft edited or deleted in the meantime, a removed
identity, or an entry that comes due while the bridge is down for longer than
`GMAIL_SCHEDULE_LATE_TOLERANCE` (default 900 s) is **suspended**, never sent: the
submission becomes final with a per-recipient `deliveryStatus` explaining why and the
draft remains in Drafts to be sent again by hand. Transient Google errors before the
send call leave the entry pending for the next tick, and so does a send Google
refused for authorization or rate-limit reasons; a send Google rejects outright is
suspended.

`EmailSubmission/set` `update: {id: {undoStatus: "canceled"}}` cancels a pending
entry atomically (`cannotUnsend` once it is being handed to Google or already
final); `EmailSubmission/query` lists newest first. Bulwark's reschedule creates
the replacement before cancelling the original, so several pending entries for one
draft are allowed: the first to send wins and the others end up `canceled`
(superseded). An unconfirmed `drafts.send` marks the entry uncertain (final,
`delivered: unknown`) and blocks any further send of that draft, exactly like
immediate sends. Entries found in `sending` after a restart are reconciled through
the ledger: sent, uncertain when `drafts.send` was already in flight, and otherwise
back to pending (the late tolerance still applies). `onSuccessUpdateEmail` filing patches on a held
submission answer `forbidden` in the implicit `Email/set`: Gmail files the message
when it is actually sent. `/healthz` exposes per-status queue counters and nothing
else.

Without the flag, only immediate sends are supported (`maxDelayedSend=0`): no delayed send, undo,
custom SMTP envelope recipients/sender, SMTP parameters, delivery reports or
post-send deletion. Explicit envelopes must match the MIME recipients and account
sender. Submission/get exposes the most recent 100 successful bridge submissions;
no incremental submission changes are implemented. Sent draft IDs cannot be
discarded through the draft-delete path; a draft whose send outcome is uncertain can.

## Incremental sync and recovery

The Gmail backend reads `users.history.list` when the observed profile history
advances. It commits the cursor only after all pages have been read, invalidates
changed message/thread caches, and retains unchanged message bodies and attachment
bytes. The cursor is stored in SQLite and survives process restarts. Google history
expiry triggers cache reset and on-demand reload of the currently viewed mail;
there is no full-account body download. History work is bounded to 100 pages / 50,000
records; larger gaps use the same reload path.

`Email/changes` returns coalesced created/updated/destroyed IDs, including stable
sent-draft aliases. `Mailbox/changes` compares the last 32 persisted snapshots,
including counts and label renames. Unknown/expired states or changes exceeding the
caller's `maxChanges` return `cannotCalculateChanges`; the client reloads the current
view. `Thread/changes` and `Email/queryChanges` still fall back to requery. Without
push configured (see below), sync is triggered by client requests/polling (profile
cache up to 30 seconds). Direct bridge writes still invalidate the account cache conservatively.

Transient read network errors receive bounded retries; writes never automatically
retry. Revoked/expired grants return a sanitized reconnect instruction, without
exposing Google tokens or upstream errors. Uncertain sends explicitly instruct the
user to check Sent and leave the durable submission intent in place across restarts.
Reply composition resolves the parent Message-ID in the same account and supplies
Gmail's native thread ID only when the parent header and normalized subject match.

## Gmail API quota

Google gives one user of a Cloud project 6,000 quota units a minute (projects created
from 1 May 2026) and prices each call: reading a message costs 20 units, 60 with its
body; a thread 40; a listing of 500 ids 5. The bridge spends at most nine tenths of
the minute's allowance per account and, when a request would have to wait more than
twenty seconds for it, answers `serverUnavailable` with the time to retry instead.
If your project has a different per-user limit (an earlier project, or a raised
quota), set `GMAIL_QUOTA_PER_MINUTE` to it.

## Thread index

Gmail charges 40 quota units to say which messages are in a conversation, and a
client asks that of every row it lists. The bridge therefore keeps its own index of
every message and its thread: it lists the account once in the background (5 units
per 500 messages, about 45 seconds for 100,000 messages), keeps it current from the
history each sync already reads, and lists it again once a week (the index in use
keeps answering meanwhile) or when Gmail's history can no longer be replayed. Until
the first listing is complete, and for any thread the index does not know,
conversations are read from Gmail as before. `GMAIL_THREAD_INDEX=false`
turns it off.

## Push notifications (Cloud Pub/Sub)

Set `GMAIL_PUSH_TOPIC=projects/<project>/topics/<topic>` to replace polling with Gmail
push; it also works with read-only consent. One-time Google Cloud setup, in the
project that owns the OAuth client: enable the Pub/Sub API, create the topic, grant
`roles/pubsub.publisher` on it to `gmail-api-push@system.gserviceaccount.com`, and
create a **push** subscription for `https://<PUBLIC_URL>/gmail/push` (expose that path
through your reverse proxy). Authenticate the subscription in one of two ways:

- **Authenticated push (recommended):** enable authentication on the subscription with
  a service account, set `GMAIL_PUSH_AUDIENCE` to the subscription's audience (the
  endpoint URL unless you chose another) and `GMAIL_PUSH_SERVICE_ACCOUNT` to that
  service account's email. Every request must then carry a Google-signed OIDC token for
  that account, and no secret appears in URLs or access logs.
- **Shared token:** set a random `GMAIL_PUSH_TOKEN` (24+ characters) and use
  `https://<PUBLIC_URL>/gmail/push?token=<GMAIL_PUSH_TOKEN>` as the endpoint. The bridge
  never logs the query string, but a reverse proxy may, so keep its access logs private.

The bridge calls `users.watch` for every connected account at startup and re-issues it
every 24 h (Google expires watches after 7 days); failures are counted and retried
hourly.

Each notification is authenticated, persisted before it is acknowledged, and coalesced per account (1.5 s) into one run of the
existing incremental engine. Duplicates and out-of-order deliveries are harmless:
the engine always starts from the persisted history cursor. With push configured
the session advertises `eventSourceUrl`; `GET /jmap/eventsource` streams RFC 8620
`StateChange` events (Email/Thread/Mailbox states) after a sync actually changed
something, so open clients update without polling. Accounts with open streams are
also re-synced every 5 minutes as a safety net for notifications Google delays or
drops. `/healthz` reports watches, renewal failures, notification counts and open
streams; addresses and message contents are never logged.


With push configured the backend also accepts `PushSubscription/get` and
`PushSubscription/set` (RFC 8620 §7.2), which is what a webmail needs for system
notifications while every tab is closed. A subscription must use an `https` URL
on a public address (typically a push relay that forwards to the browser's push
service), checked and connected to as on the IMAP backend; the bridge
POSTs a `PushVerification` to it on create and only delivers once the client
returns that code through an update. Expiry defaults to 90 days and is capped at
a year, at most 20 subscriptions per account, and `keys` are accepted but never
stored or echoed back. Deliveries carry `StateChange` for the subscribed types
only; `EmailDelivery` fires exclusively for genuine arrivals, so label changes,
sends, drafts and anything Gmail files into Spam or Trash stay silent. When a
history record omits labels the bridge asks Gmail rather than guess. Endpoints
answering 404/410, or failing eight times in a row, are dropped.

`Mailbox/query` accepts the standard filters (`role`, `hasAnyRole`, `name`,
`parentId`, `isSubscribed`) so a client can resolve the Inbox by role. Webmails
do this when building a notification preview; rejecting the filter reads to them
as "this account has no Inbox" and silences notifications.
Ordinary newest-first folder pages list by label id, use exact label/profile counts
and fetch only the required ID pages. Searches, oldest-first ordering, anchors and
collapsed thread queries enumerate matching IDs before slicing, which can be slow on
large accounts. Gmail's estimated search total is never returned as an exact total.
Profiles refresh after 30 seconds, label details after at most 60 seconds; cached
queries are keyed by observed history state. Gmail does not provide a transactional
snapshot across pages, so concurrent mailbox changes can still affect pagination.

Email IDs are stable across labels. The synthetic `All mail` mailbox includes
**spam and trash**, matching the account-wide profile counts. Label names are
flat. Gmail's unread, starred, important and Chat labels are not listed as mailboxes
(the `$seen`, `$flagged` and `$important` keywords carry them; `$junk` and
`$notjunk` move mail into and out of Spam); system labels get
readable names, and labels hidden in Gmail's label list are unsubscribed. Only
`receivedAt` sorting is accepted, using Gmail's native list order (or its reverse);
strict timestamp ordering is not guaranteed by the list API. Supported search
conditions are `inMailbox`, `inMailboxOtherThan` (treated as "in none of these",
because every message is also in All mail), the four standard mapped keywords,
address fields, subject, free text (every word must match; quoted phrases stay
phrases), dates, sizes and attachment presence, combined with AND/OR/NOT. Searches
inherit Gmail token matching and date granularity; other conditions are rejected.
Header/body projections and on-demand MIME part downloads are supported; downloads
are capped at 50 MB. Email/get calls that ask only for header-derived properties use
Gmail's lighter metadata format, and Thread/get fetches up to four threads at once.
The gateway limits each account to four concurrent Google requests and budgets
4,800 quota units/minute using the [current method costs](https://developers.google.com/workspace/gmail/api/reference/quota).

For a proxy behind a reverse proxy on the same host, `LISTEN_HOST=127.0.0.1`
restricts the HTTP listener to loopback (the default remains `0.0.0.0`).

Google setup references: [OAuth web flow](https://developers.google.com/identity/protocols/oauth2/web-server),
[Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes).
