---
title: Questions and answers
description: "Short, dated answers about Bulwark: which mail servers work, what it needs, what it costs, who makes it and what it can't do."
edition: both
faq: true
---

# Questions and answers about Bulwark

Checked on 25 December 2026 for Bulwark 1.25.1. Each answer links to the page with the details.

## What is Bulwark?

A webmail you run on your own server: mail, calendar, contacts and files in the browser. It is a client, not a mail server. Your mail stays on the mail server you already have, and Bulwark reads and writes it there. The [introduction](/docs/getting-started/introduction) has more.

## Which mail servers does it work with?

Stalwart Mail Server 1.0.3 or newer, directly. For an older one (0.16.6 or newer, or 1.0.0 to 1.0.2), use Bulwark 1.22.3 until the server is [updated](/docs/deployment/updating/stalwart-1-0). Other mail servers work if they speak IMAP and SMTP, with the [Legacy Proxy](/docs/imap-proxy) in between. Bulwark itself speaks only JMAP, a newer mail protocol, and the proxy translates.

## Does it work with Dovecot or Postfix?

Yes, through the Legacy Proxy. It uses IMAP for the mail and SMTP for sending. Filters and out-of-office replies need ManageSieve (Dovecot with Pigeonhole has it), contacts need a CardDAV server and calendars a CalDAV server. There are no files, because those protocols have none. One Compose file starts Bulwark and the proxy together, and you connect the mail server in the browser: [Use Bulwark with an IMAP server](/docs/imap-proxy). Checked with Legacy Proxy 1.2.0, Dovecot 2.3, Postfix and Radicale.

## Does it work with mailcow?

mailcow offers the protocols the Legacy Proxy uses: IMAP, SMTP, ManageSieve, and CardDAV and CalDAV through its SOGo. The project doesn't test this combination, so try it with one mailbox first. mailcow already comes with SOGo as its webmail; the [comparison](/docs/getting-started/comparison#sogo) says when to stay with it.

## Does it work with Gmail?

Mail does, through the Legacy Proxy with a Google app password, which needs 2-Step Verification on the Google account. Google's contacts and calendar don't come along. This was not checked with a real Gmail account for this page. The proxy also has an experimental connection to the Gmail API, for which you set up your own project at Google. See [Gmail](/docs/imap-proxy/gmail).

## What does the server need?

For the [installer](/docs/deployment/installer): Debian 12 or 13, or Ubuntu 22.04 or 24.04, on amd64 or arm64, with 1 GB of memory and 4 GB of free disk. Otherwise anything that runs Docker, or Node.js without Docker. With an IMAP server, Docker with Compose 2.24 or newer. Bulwark Lite needs only a web host for static files. [Requirements and sizing](/docs/deployment/requirements) has the full list.

## How much memory does it use?

About 73 MiB right after the start and 62 to 74 MiB while idle, measured with version 1.19.1 on the project's test machine with nobody signed in. Under a load test of 200 page loads, 10 at a time, it used 321 MiB at most. Use with people signed in has not been measured. [How it was measured](/docs/deployment/requirements#memory-and-cpu).

## How many users can it handle?

There is no built-in limit on users. There is also no measured figure: the project hasn't tested Bulwark with hundreds or thousands of people signed in. One browser can hold up to 50 accounts at once over HTTP/2, and 5 over HTTP/1.1.

## Which languages does it have?

34, among them English, German, French, Spanish, Italian, Dutch, Polish, Russian, Turkish, Chinese, Japanese and Korean, and Arabic, Hebrew and Persian written from right to left.

## Are there phone apps?

Yes, as a beta. The Android app is on [GitHub](https://github.com/bulwarkmail/native/releases), the iPhone app on [TestFlight](https://testflight.apple.com/join/rumcjNSp). Neither is in a public app store yet. The webmail also works in the phone's browser and can be installed from there. [Mobile apps and push](/docs/features/mobile) says what the app can't do yet.

## Is there a desktop app?

Yes, as a beta, for Windows, macOS and Linux. It is on [GitHub](https://github.com/bulwarkmail/desktop/releases).

## What does it cost?

Nothing. There is no paid edition and no fee per user. [Support subscriptions](/support) are planned, from 5 EUR a month, and not on sale yet. They will not unlock features.

## Which licence does it have?

The GNU Affero General Public License, version 3, with an added permission for app stores. You may run, change and pass it on. If you change it and let others use your version over a network, you have to offer them your source code.

## Who makes it?

The Bulwark project, an open-source project in the EU that develops in public [on GitHub](https://github.com/bulwarkmail). Sponsors pay for the work. It is independent of Stalwart Labs, who make the Stalwart mail server. [About Bulwark](/about) has the contact addresses.

## Where does my data go?

Your browser talks to your own mail server, and Bulwark keeps no copy of the mail. By default Bulwark's server asks the project's server once an hour whether there is a new release. Usage stats are off until an admin turns them on. Notifications for closed tabs and phones go through a relay the project runs, which sees no subjects, senders or text. One switch stops [all third-party traffic](/docs/guides/organisation/third-party-traffic).

## What about security?

Reports and fixes are public: the project lists its [security advisories](https://github.com/bulwarkmail/webmail/security/advisories) on GitHub. Fixes come with the newest release; 1.22.3 was a one-time exception for older Stalwart servers. An install made with the installer updates itself. The Legacy Proxy says of itself that no third party has audited it. [Security fixes and updates](/docs/deployment/security-updates) has the rest.

## What can't it do?

- It is not a mail server and doesn't receive or deliver mail by itself.
- It can't connect to an IMAP or POP3 server directly. IMAP needs the Legacy Proxy, and there is no way to use POP3.
- It doesn't move mail from one server to another.
- It has no encryption between sender and recipient built in. S/MIME and PGP come as [plugins](/docs/guides/marketplace).
- Bulwark Lite has no admin console, no plugins, no office editing and no notifications for a closed tab.
- The phone apps have no S/MIME, no plugins and no team mailboxes.
- Through the Legacy Proxy there are no files, no shared calendars and no single sign-on. Moving a calendar event to another calendar doesn't work there either.
- There is no long-term support release. Fixes come with the newest version. Bulwark 1.22.3 brought the security fixes to servers with an older Stalwart once, and nothing is promised about another 1.22 release.

## How does it compare with other webmail?

[Bulwark and other webmail](/docs/getting-started/comparison) puts it next to Roundcube, SOGo, SnappyMail and Nextcloud Mail and says when another one is the better choice.

## How do I try it?

The [demo](https://demo.bulwarkmail.org) runs in the browser on sample data. Nothing is saved or sent. To run it yourself, [install it](/download).
