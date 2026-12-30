---
title: Development
description: Build, test and find your way around the Legacy Proxy source.
---

# Development

```bash
git clone https://github.com/bulwarkmail/legacy-proxy.git
cd legacy-proxy
docker compose up -d --build      # in Docker, or:
npm install && npm run dev        # Node.js 22.12 or later, on http://localhost:8080
```

The setup code is in the output, and the data goes to `./data`. The proxy reads `providers.json` and `.env` from the folder if they exist.

Texts of the page and the admin API are in `web/messages`, one file per language. For a new language, copy `en.json` to the language's code and translate it.

## Tests

```bash
npm test                  # unit tests (vitest)
npm run test:integration  # vitest, gated by RUN_INTEGRATION=1; requires compose.test.yml
npm run test:compliance   # jmapio/jmap-test-suite against a live proxy
npm run test:all
test/integration/sieve/run.sh   # Sieve against real Dovecot and Stalwart servers, needs Docker
test/integration/setup/run.sh   # compose.bulwark.yml set up against Dovecot, Postfix and Radicale, needs Docker
```

The integration compose stack runs Stalwart locally on non-default ports and
points the proxy at it.

`test:compliance` clones [jmap-test-suite](https://github.com/jmapio/jmap-test-suite)
into `vendor/jmap-test-suite/`, generates a `config.local.json` from
`PROXY_URL` + `JMAP_USER_PRIMARY` / `JMAP_PASS_PRIMARY` (and an optional
secondary user), runs it, then triages the report against
`test/compliance/known-failures.txt`. Anything failing outside the allowlist
is treated as a regression.

## Architecture

```
src/
  server.ts        fastify bootstrap, auth, upload/download/eventsource routes
  backends/        legacy transport bindings for authenticated JMAP requests
  jmap/            session, router, capabilities, errors, refs, eventsource hub
    methods/       per-type handlers (mailbox, email, threads, identity,
                   submission, vacation, sieve, contacts, calendars, scheduling, push)
  imap/            imapflow client/pool, fetcher, search compiler, header parsing
  smtp/            nodemailer submission
  sieve/           ManageSieve client, master script and active-script switch,
                   capability probe, vacation script generator
  carddav/         CardDAV client + vCard / JSContact translation
  caldav/          CalDAV client + iCalendar / JSCalendar translation
  gmail/           Gmail API backend, OAuth bridge, quota pacer, thread index, push
  push/            PushDispatcher (SSE + relay fan-out), PushIdleManager
  auth/            session tokens, AES-256-GCM credential vault, providers
  mapping/         IMAP <-> JMAP id/blobId codecs, flag map, body structure,
                   MIME builder
  state/           SQLite store, opaque state strings, change log
  util/            config loader, keys, pino log
  admin/           setup and admin page, admin API, suggestions, connection test
web/               the page itself: HTML, CSS, script, texts
```

The JMAP dispatcher accepts a request-bound method table, a call limit, and
an opaque session state. `backends/legacy.ts` binds the existing handlers to
the authenticated account and its IMAP/SMTP/ManageSieve/CardDAV resources;
`server.ts` selects that table for each request. The dispatcher owns result
references, capability gates, mutation barriers, and response ordering without
importing a mail transport or the account store.

This is a method-dispatch boundary only. Login, session capabilities, blob
routes, and IDLE are still wired to the legacy backend in `server.ts`. Adding
another backend also requires adapting those entry points. The existing `gmail`
provider still uses IMAP.
