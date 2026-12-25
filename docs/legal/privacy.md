---
title: Privacy policy
description: What data the Bulwark project collects, why, and where it lives.
order: 1
edition: both
---

# Privacy policy

Last updated: 25 December 2026

This page covers the services we operate at `bulwarkmail.org`, `extensions.bulwarkmail.org`, the Bulwark account (`id.bulwarkmail.org` and `license.bulwarkmail.org`), the public push relay, and the analytics we use across them. Bulwark itself is open-source software you can run on your own server; if you do that, you operate your own privacy-relevant infrastructure and this policy doesn't speak for you.

## TL;DR

- We don't read your mail. The webmail talks to your mail server directly. We never see message contents.
- We use **self-hosted Umami** for site analytics. It sets no cookies and does no cross-site tracking, and we don't use Google Analytics.
- The **push relay** sees your device's or browser's push token, an account label (your sign-in name, usually your email address) and the ids of changed mailboxes and messages. It doesn't see subjects, senders or bodies.
- We collect GitHub data about our own repositories (stars, issues, traffic, release downloads) for our internal dashboard. None of it is personal data.
- If you sign up for the support plans or create a Bulwark account, we keep what you enter there and use it only for that.
- We don't sell data to anyone. We don't share it with anyone except where strictly needed to deliver the service (e.g. Google FCM for push delivery).

## Who is "we"

The Bulwark project. For data-protection questions, see the contact details at [github.com/bulwarkmail/webmail?tab=contributing-ov-file](https://github.com/bulwarkmail/webmail?tab=contributing-ov-file) (email is at the bottom).

## bulwarkmail.org (the marketing site)

Hosted by us on our own server. Static content plus a thin Next.js layer for documentation pages.

**What's collected:**

- Standard nginx access logs (IP, user-agent, requested path, response code). Rotated and discarded after 14 days.
- Anonymous analytics via self-hosted **Umami**:
  - Each page you open: its path (with a `#section`, if any), page title and time, the referring page without its query, browser, OS, device type, screen size, language and country (derived from IP via a local geo lookup; the IP itself is not stored). From the address's query we keep only `utm_` tags, which say where a link was placed: the demo's install link, for example, carries `utm_source=demo`. The rest of the query is dropped in your browser
  - A few clicks, each with the page it happened on. Nothing you type or copy is sent:

    | Event | When | What it says |
    | --- | --- | --- |
    | `open-demo` | You open the demo | Nothing more |
    | `open-extensions` | You open the extension directory | Nothing more |
    | `open-github` | You open one of our GitHub pages | Which project and part, such as `webmail/releases`, or `star` for the star button. Whether you star it, we don't see |
    | `open-install` | Outside the docs, you follow a link to install | Which install page |
    | `copy-install` | You press the copy button on an install command | Which way to install, such as `installer` or `docker` |
    | `finish-quiz` | You finish the quiz on [/choose](/choose) | The result, not your answers |
    | `support-signup` | Your sign-up for the support plans is sent or confirmed | `sent` or `confirmed`, without anything from the form |

  - A hashed session ID. Umami changes the salt behind it every day, so visits on the same day can be linked to each other, but not across days
  - No cookies, no fingerprinting, no `localStorage` tracking

- The **sign-up for the support plans** on the [support plans](/support) page: your email address and, if you fill them in when you confirm it, the number of users and what you tick and write. We send one mail with a link to confirm the address. A sign-up that is not confirmed within 7 days is deleted. A confirmed one reaches us as a mail and is kept on a list on the web server, in Germany. We use it to write to you when the plans go on sale and to answer what you wrote, and for nothing else. Write to dev@bulwarkmail.org to be taken off the list; we then delete the entry and the mail.

**What is _not_ collected:**

- No advertising or marketing trackers
- No third-party scripts at all: fonts are self-hosted (downloaded at build time into `/_next/static/media/`, served from `bulwarkmail.org`); the only script the page loads from anywhere is `umami.bulwarkmail.org/script.js`, which is also ours
- No login of its own. **Sign in** takes you to the [Bulwark account](#bulwark-account-idbulwarkmailorg-and-licensebulwarkmailorg).

You can opt out of analytics by blocking `umami.bulwarkmail.org` in your browser or a content blocker. If your browser sends "Do Not Track", the analytics script on this website and on the extension directory records nothing.

## extensions.bulwarkmail.org (the extensions marketplace)

The directory of plugins and themes for Bulwark webmail.

As on the marketing site, everything is self-hosted: fonts are bundled into the app's static assets, and there are no third-party CDNs. The one exception is **GitHub-hosted avatars** (`avatars.githubusercontent.com`) shown next to author profiles. Your browser loads them directly when you view a page that displays an author. We don't proxy them, and GitHub will see the request.

**Browsing the marketplace** uses the same Umami analytics described above. When a bundle (`.zip`) is downloaded, the directory's server also sends an `extension-download` event to Umami with the bundle path and size, and your browser's user agent and referrer.

To count each download once, the directory stores a salted hash of your IP address and your browser's user agent with every download, and deletes these records after 90 days. Only the download counts per day and per version stay.

**Authoring extensions** requires signing in with your **GitHub account** via OAuth. After successful login we store:

- Your GitHub user ID, login, display name, avatar URL, bio and website, and the primary email address GitHub has verified for you (notifications go there)
- Whether you want email notifications
- Any extensions you submit, including the GitHub repository URL, ref, manifest snapshot, and bundle scan report
- Ratings and reviews you write, and reports you send (a report may include a contact address)
- API tokens you create, with a salted hash of the IP address that last used each one
- A log of what you do in the directory, with a salted hash of your IP address

You can request deletion of your author profile and submissions by opening an issue or emailing us. Submissions tied to extensions that are still listed publicly may be retained as part of the audit trail; we'll discuss what's possible if you ask.

**Reviewers / admins:** the same fields as authors, plus the actions they take on submissions.

## Bulwark account (id.bulwarkmail.org and license.bulwarkmail.org)

One account for the Bulwark sites. You sign in at **Bulwark ID** (`id.bulwarkmail.org`), which runs on our own authentik server, with your email address and password or with GitHub. The licence portal at `license.bulwarkmail.org` is where licences are managed.

**What's stored:**

- Bulwark ID: your email address, name, password hash, linked GitHub account if you linked one, and its sign-in records
- Licence portal: your email address, name, language, which mails you want from us, when you created the account and last signed in, the organisations you belong to with their name and contact address, and for each licence its installations (with the data described under [Self-hosted Bulwark instances](#self-hosted-bulwark-instances-update-check-licence-sync-and-telemetry)) and your support requests
- Sign-in links sent by mail, until they are used or expire

Write to dev@bulwarkmail.org to have the account deleted. Once sales open, payment records are kept as long as tax law requires.

## notifications.relay.bulwarkmail.org (the push relay)

The relay does one thing: when your mail server has something new, it wakes your phone or browser.

The relay accepts a JMAP push from your mail server and passes it on as a Firebase Cloud Messaging or Apple push (mobile app), a Web Push message (browser notifications from the webmail) or a UnifiedPush message (Android phones without Google services), so self-hosters don't need their own Firebase project or push keys.

**What the relay sees and stores:**

- The push address you registered: an FCM (Android) or APNs (iOS) token from the app, a Web Push subscription from your browser, or a UnifiedPush endpoint
- An account label, which Bulwark and the mobile app set to your sign-in name (usually your email address) so the device can tell accounts apart
- While a push is in flight: the JMAP `@type`, the JMAP account id and the ids of changed mailboxes, emails or calendars
- Timestamps of the registration and the most recent push

**What the relay does _not_ see:**

- Mail subjects, senders, recipients, bodies, attachments. If your mail server puts any of these in the push, the relay drops them and passes on only the message ids; the device fetches the rest from your mail server itself.
- Your mail server's URL. The relay sees the IP address a push comes from, but the relay software doesn't store it.

**Retention:** subscriptions are deleted after 90 days of inactivity, when your device's push token becomes invalid (FCM tells us), or when you uninstall/sign out and the app calls the unregister endpoint.

**Third party:** we hand pushes for the mobile app to **Google Firebase Cloud Messaging** (Android) or Apple's APNs (iOS), browser pushes to your browser vendor's push service, and UnifiedPush messages to the distributor you chose. Their privacy policies apply to that hop. We hand them the change type, the account label, the account id and the ids of changed messages, but nothing from the messages themselves. FCM messages are not end-to-end encrypted, so Google can read the account label. Web Push messages, and UnifiedPush messages when the app supplies keys, are encrypted for the receiving browser or app, so the push service in between can't read them.

Source code for the relay is at [github.com/bulwarkmail/relay](https://github.com/bulwarkmail/relay). You can run your own relay for the webmail's browser notifications and for UnifiedPush: admins list it under Admin > Features and settings > Push relays, and the mobile app lets you enter its URL. Push to the published mobile app through Google or Apple only works through ours, because it needs the project's Firebase and Apple keys.

## Self-hosted Bulwark instances (update check, licence sync and telemetry)

If you run Bulwark on your own server, it asks `version.telemetry.bulwarkmail.org` once an hour whether a newer release exists, sending only its version number. This is on by default. That server keeps no access logs and doesn't log the version it is asked about. Turn it off with `BULWARK_UPDATE_CHECK=off`. Admin > Marketplace loads plugins and themes from `extensions.bulwarkmail.org`, and browser notifications use our push relay unless the admin lists another. The no-third-party switch (`NO_THIRD_PARTY_TRAFFIC=true`, or Admin > Users > Security > Third-party traffic) stops all of these, and telemetry too; see [Third-party traffic](/docs/guides/organisation/third-party-traffic).

An install with a [licence](/docs/guides/licensing) contacts `license.bulwarkmail.org` once a day to renew the licence and fetch notices. It sends the licence, a random id for the installation, its version and platform, which features are on, how many plugins and themes are installed, and the number of accounts that signed in within the last 90 and the last 7 days. Unlike the heartbeat below, this is sent under the licence and with exact numbers. It holds no user names, addresses, hostnames or mail. Nothing is sent without a licence, and `BULWARK_LICENSE_SYNC=off`, the switch on Admin > System > Licence or the no-third-party switch stops it.

The install can also send one anonymous usage heartbeat per day to `telemetry.bulwarkmail.org`. This is **opt-in and off by default**: a fresh install sends nothing until an admin turns it on, in admin settings or with `BULWARK_TELEMETRY=on`. Once enabled, the first heartbeat fires an hour later.

Heartbeats contain instance-level information only: version, platform (Docker, bare metal, or Kubernetes), which features are enabled, and bucketed account counts (`0`, `1`, `2-5`, `6-10`, `11-50`, `51-200`, `201+`). They contain no email addresses, hostnames, IPs (the receiving server's nginx logs are off), message data or end-user information. Raw rows are deleted after 90 days. After that we keep daily totals and, per instance id, only the first and last day it was seen and on how many days.

The full schema, field-by-field intent, retention policy, lawful basis, opt-out instructions, and a public read-only dashboard of the aggregate numbers are on the [telemetry sub-page](/docs/legal/privacy/telemetry).

## Internal observability

We run an internal Grafana dashboard for the project's own operations. It pulls:

- GitHub data about the `bulwarkmail` org's repositories (star counts, open issues/PRs, traffic stats GitHub already shows repo admins, release download counts) via the GitHub API
- Operational metrics from the relay (push counts, latencies, no per-user data)
- Aggregated counts from the same Umami events the marketplace generates
- Anonymous daily heartbeats from the self-hosted instances that opted in (see the [telemetry sub-page](/docs/legal/privacy/telemetry) for the exact data, lawful basis, and opt-out instructions)

This dashboard is private and never publicly exposed. It contains no personal data beyond what's already public on GitHub.

## Cookies

None of our sites set tracking cookies, and Umami does not use cookies. These are the cookies they do set:

- `bw_theme`: light or dark, when you pick one with the theme button. Shared by the Bulwark sites, kept for a year.
- `bw_account`: set by the licence portal when you sign in, so the other Bulwark sites can show your name and GitHub login in the menu. It authorises nothing and is removed when you sign out.
- The licence portal's session cookie, which keeps you signed in for up to 14 days, and a language cookie when you change the language.
- `ext_author_session` on the marketplace, when you sign in with GitHub. It holds the sign-in state during the GitHub login and then keeps you signed in for up to 14 days.

## Data location

All servers we operate are in the European Union (Germany). FCM/APNs delivery hops through Google/Apple infrastructure, and browser notifications through the browser vendor's push service, which are global.

## Your rights (GDPR, where applicable)

You have the right to ask what data we hold about you, request its deletion, request correction, and lodge a complaint with a supervisory authority. The fastest path is to open a GitHub issue or email us; we'll respond within 30 days.

If you have no Bulwark account, haven't signed up for the support plans, have never logged into the marketplace and don't use a relay-backed Bulwark client, the only data we hold tied to you is anonymous Umami events, short-lived nginx access logs and, if you downloaded or reported an extension, the directory's records with a salted hash of your IP address.

## Changes

We'll update this page when the answer to "what does Bulwark collect" changes. The "Last updated" date at the top reflects the most recent edit. If a change is material we'll mention it in the project's release notes.

## Next step

[Anonymous usage telemetry](/docs/legal/privacy/telemetry) has the details of the heartbeat an instance can send.
