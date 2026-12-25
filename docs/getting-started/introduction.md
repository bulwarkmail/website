---
title: Introduction
description: What Bulwark is and what it runs on.
edition: both
---

# Introduction

Bulwark is a webmail you run yourself: mail, calendar, contacts and files in the browser, behind one sign-in. It is a client, not a mail server. The mail stays on your mail server, [Stalwart](https://stalw.art), and Bulwark is what people open to read and write it. It is free and open source under the AGPL v3.

- **To see it:** open the [demo](https://demo.bulwarkmail.org). It runs on sample data, and nothing you do there is saved or sent.
- **To install it:** [pick the way that fits your server](/docs/getting-started/installation). On Debian or Ubuntu it is one command.
- **To use one that is there already:** start with [Email](/docs/features/email).

## Two ways to run it

**Bulwark** runs as a service, usually one Docker container, with a setup wizard, an admin console, plugins and settings sync. **Bulwark Lite** is the same client as static files: there is no server process, no admin console and no plugins. [Editions](/docs/getting-started/editions) compares them. Most of these docs apply to both.

## Who it is for

- [Hosters and email providers](/hosting-providers): one Bulwark for many customers, under your brand or theirs
- [Organisations](/organisations): IT departments, schools and public bodies who give Bulwark to many users and decide settings for them
- [Small businesses](/small-business): a team that shares a support address, calendars and files
- [Home servers](/homelab): you, your family or a club on your own Stalwart

## What it does

- **Mail**: threads, full-text search, tags, filters, templates, scheduled send and three layouts. See [Email](/docs/features/email).
- **Calendar**: month, week, day, agenda and task views, recurring events and invitations. See [Calendar](/docs/features/calendar).
- **Contacts**: several address books, groups and vCard import and export. See [Contacts](/docs/features/contacts).
- **Files**: Stalwart's file storage as a folder tree, with previews, sharing, and office editing once you connect Collabora or ONLYOFFICE. See [Files](/docs/features/files).

Every feature, with what it needs, is in [All features](/docs/features/overview).

## What you need

- **Stalwart** 1.0.3 or newer ([supported versions](/docs/getting-started/stalwart-setup#supported-versions)). A few features need a Stalwart Enterprise licence; [All features](/docs/features/overview) marks them.
- **Or another mail server with IMAP**, such as Dovecot, through the Legacy Proxy: [Use Bulwark with an IMAP server](/docs/imap-proxy). There are no files that way.
- **For Bulwark:** Docker, or Node.js for a manual install.
- **For Bulwark Lite:** a web host for static files, or Stalwart itself.

[Requirements and sizing](/docs/deployment/requirements) has the details, including memory and the architectures the images are built for.

## How it works

Your browser loads the mail straight from Stalwart over [JMAP](https://jmap.io). The mail server does the threading and the search and reports changes, so the inbox updates without reloading. Bulwark also uses Stalwart's own JMAP methods, so filters, the out-of-office reply, account security, files and branding all work in the same session.

## Words used in these docs

- **Stalwart**: the mail server. It holds the users, groups and mailboxes. Bulwark stores no mail of its own.
- **JMAP**: the protocol Bulwark and Stalwart speak ([RFC 8620](https://www.rfc-editor.org/rfc/rfc8620)), in place of IMAP and SMTP.
- **Bulwark**: the webmail as a Node.js service, with the admin console and plugins. Where a page has to set it apart from Lite, it says "Bulwark (not Lite)".
- **Bulwark Lite**: the same client as static files. It reads its settings from `config.json` and `policy.json` instead of an admin console.
- **Admin console**: Bulwark's admin area at `/admin`, for server, sign-in, branding, policy, organisation, plugins and themes. It is not Stalwart's own web admin, where you manage users and domains.
- **Policy** (user policy): what admins decide for users, such as features switched off and settings preset or locked, for everyone or per domain or group. It is stored in `policy.json`.
- **Identity**: an address a user sends from, with its name and signature. One account can have several.
- **Shared mailbox**: a Stalwart group with its own address and mailbox, such as `support@example.com`. Its members see it under **Shared**. A folder one person shares with another is a shared folder, not a shared mailbox.
- **Team mailbox**: a shared mailbox whose members can write notes, assign messages and mark them done.
- **Extension directory** and **marketplace**: the directory at [extensions.bulwarkmail.org](https://extensions.bulwarkmail.org) lists plugins and themes; the marketplace is the page in the admin console that installs them from it.

## Getting help

Questions these docs don't answer belong on the [issue tracker](https://github.com/bulwarkmail/webmail/issues). For the mail server itself, use [Stalwart's documentation](https://stalw.art/docs).
