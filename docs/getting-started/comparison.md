---
title: Bulwark and other webmail
description: "Bulwark next to Roundcube, SOGo, SnappyMail and Nextcloud Mail: mail servers, calendars, phones, licence and when another one is the better choice."
edition: both
---

# Bulwark and other webmail

Each entry was checked on 25 December 2026 on the project's own site or repository, for the newest stable version at that time. The sources are at the end. If something here is wrong or out of date, please [open an issue](https://github.com/bulwarkmail/website/issues).

| | Bulwark 1.25.1 | Roundcube 1.7.7 | SOGo 5.12.14 | SnappyMail 3.3.3 | Nextcloud Mail 5.13.8 |
| --- | --- | --- | --- | --- | --- |
| Mail server | Stalwart 1.0.3 or newer; IMAP servers through the [Legacy Proxy](/docs/imap-proxy) | Any IMAP server | Any IMAP server | Any IMAP server | Any IMAP server |
| Runs on | A container or Node.js; Lite as static files | A web server with PHP 8.1 or newer | Linux packages | A web server with PHP 8.2 or newer | A Nextcloud 32 to 35 |
| Database | None | MariaDB, MySQL, PostgreSQL or SQLite | MariaDB, MySQL or PostgreSQL | None | Nextcloud's |
| Contacts | Yes, stored in Stalwart | Yes, in its database, and LDAP | Yes | Yes | Yes, with Nextcloud's Contacts app |
| Calendar | Yes, stored in Stalwart | With a plugin | Yes | No | Yes, with Nextcloud's Calendar app |
| Files | Yes, stored in Stalwart | No | No | No | Yes, in Nextcloud |
| Outlook and phones | Its own phone apps, in beta. Other clients connect to Stalwart | Other clients connect to the mail server | CalDAV, CardDAV and ActiveSync built in | Other clients connect to the mail server | CalDAV and CardDAV from Nextcloud |
| Encryption | S/MIME and PGP as plugins | PGP | S/MIME | PGP and S/MIME | S/MIME, and PGP with a browser extension |
| Licence | AGPL-3.0 | GPL-3.0 or later, with exceptions for skins and plugins | GPL and LGPL | AGPL-3.0 | AGPL-3.0 |

## Roundcube

Roundcube is the better choice when:

- you have an IMAP server and want to connect the webmail to it directly, with nothing in between
- you have ordinary web hosting with PHP and a database, and can't run a container
- you want software that has been in use for many years, with packages for most systems and many plugins
- your users need one of its languages that Bulwark doesn't have. It has over 80, Bulwark has 34

Bulwark fits better when you run Stalwart and want calendar, contacts and files next to the mail without adding plugins, or an admin console for policies and settings.

Moving over: [Moving from Roundcube](/docs/guides/migration/roundcube).

## SOGo

SOGo is the better choice when:

- people use Outlook, Thunderbird or the phone's own calendar and contacts with an IMAP server such as Dovecot. SOGo is itself the CalDAV, CardDAV and ActiveSync server for them
- you run mailcow, which includes SOGo and sets it up for you
- your accounts live in LDAP, Active Directory or an SQL database and stay there

Bulwark is only the client. The calendars and contacts have to be on a server, which is Stalwart. SOGo's stable packages need a support contract with Alinto, the company behind it; its nightly packages and the source are free.

Bulwark fits better when your mail server is Stalwart, which serves [CalDAV, CardDAV and ActiveSync](https://stalw.art/llms.txt) itself.

## SnappyMail

SnappyMail is the better choice when:

- you want a small, fast webmail for an IMAP server and need only mail and contacts
- you have simple web hosting with PHP and no database
- you use PGP every day. It is built in, and Bulwark needs a plugin

Bulwark fits better when you need a calendar and files, shared mailboxes with a common view, or rules an admin sets for everyone.

Moving over: [Moving from SnappyMail](/docs/guides/migration/snappymail).

## Nextcloud Mail

Nextcloud Mail is the better choice when:

- you already use Nextcloud. Mail then sits next to your files, calendar, contacts and tasks, with the same accounts
- your mail is with one or more IMAP providers and you don't run a mail server

Bulwark fits better when you run Stalwart and don't want to run Nextcloud for webmail alone. A [Nextcloud plugin](https://extensions.bulwarkmail.org/extensions/nextcloud) connects Bulwark to a Nextcloud you keep.

Moving over: [Moving from Nextcloud Mail](/docs/guides/migration/nextcloud-mail).

## When Bulwark is not the right choice

- You have an IMAP server and want one program, not two. Bulwark needs the [Legacy Proxy](/docs/imap-proxy) for it, and the other four connect directly.
- You want the longest track record. Bulwark's first release came out in 2026, and it changes quickly. In December 2026 alone it published 17 security advisories for problems it had fixed.
- You can only use web hosting with PHP and your mail server isn't Stalwart. Bulwark Lite runs on such hosting, but it needs Stalwart.
- You need fixes for an older version. They come with the newest release. The one exception so far is 1.22.3, a security release for servers that still run an older Stalwart.
- You need finished phone apps from an app store today.

## Sources

- Roundcube: [about page](https://roundcube.net/about/), [release 1.7.7](https://github.com/roundcube/roundcubemail/releases/tag/1.7.7) of 23 November 2026
- SOGo: [features](https://www.sogo.nu/about.html), [downloads](https://www.sogo.nu/download.html), [release 5.12.14](https://github.com/Alinto/sogo/releases/tag/SOGo-5.12.14) of 24 November 2026
- SnappyMail: [repository](https://github.com/the-djmaze/snappymail), [release 3.3.3](https://github.com/the-djmaze/snappymail/releases/tag/v3.3.3) of 17 December 2026
- Nextcloud Mail: [repository](https://github.com/nextcloud/mail), [release 5.13.8](https://github.com/nextcloud-releases/mail/releases/tag/v5.13.8) of 22 December 2026
- Bulwark: [release 1.25.1](https://github.com/bulwarkmail/webmail/releases/tag/1.25.1) of 23 December 2026, [requirements](/docs/deployment/requirements), [all features](/docs/features/overview)
