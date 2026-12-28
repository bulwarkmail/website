---
title: Send checks
description: Warn or stop users before mail with bank account or card numbers, keywords, your own patterns or disallowed attachments goes out.
edition: full
editionNote: "Send checks are a plugin, and plugins run in Bulwark (not Lite)."
---

# Send checks

The **Send Checks** plugin looks at a message when the user presses Send and warns, or stops the send, when it finds something your organisation doesn't want to leave by mail: IBANs, payment card numbers, keywords, your own patterns, or attachments of a type or size you don't allow.

## Set it up

1. Install **Send Checks** 1.1.0 under **Admin > Extensions > Plugins** (from the marketplace, or upload its ZIP). It needs Bulwark 1.24.0.
2. Open it in the plugin list and choose **On for everyone, always** under **For users**.
3. Check the rules on the plugin's page. With the defaults it warns about IBANs and card numbers in mail that goes outside the organisation, and does nothing else until you fill in the lists.

Rules are global: the plugin can't use different rules per domain or group. Which recipients are outside the organisation does follow your domains and groups (see below).

## Rules

The plugin's page has one group per check: IBANs, Payment card numbers, Keywords, Patterns and Attachments. In each, **When found** is **Warn** (the user confirms) or **Block** (the message can't be sent); IBANs and card numbers also have **Don't check**. **Only outside the organisation** makes a check count only when a recipient is outside; for IBANs and card numbers it shows only while the check is on.

```picture
name: send-check-rules
alt: The rules for IBANs and payment card numbers on the plugin's page: both warn, and only when a recipient is outside the organisation
width: 728
1 | 66.5 | 21.6 | Warn asks the user, Block stops the message
2 | 86.8 | 38 | Off: checks mail inside the organisation too
```

Every setting on the page, with its key in the plugin's configuration:

| Setting | Key | Default | What it checks |
| --- | --- | --- | --- |
| IBANs | `ibanAction`, `ibanExternalOnly` | Warn, outside only | IBANs with the right length for their country and a valid check digit (mod 97), written together or in groups of four |
| Payment card numbers | `cardAction`, `cardExternalOnly` | Warn, outside only | 13 to 19 digits that pass the Luhn check and start like a card network's number |
| Keywords | `keywords`, `keywordAction`, `keywordExternalOnly` | Empty, Warn | A list of words and phrases, any case, whole words |
| Patterns | `patterns`, `patternAction`, `patternExternalOnly` | Empty, Warn | One regular expression per line, `Name: pattern` |
| Blocked file types | `blockedTypes` | Empty | A list of extensions and MIME types, for example `exe`, `bat`, `cmd`, `scr`, `js`, `vbs`, `ps1`, `msi` |
| Allowed file types | `allowedTypes` | Empty | A list; when set, only these may be attached, for example `pdf`, `docx`, `xlsx`, `image/*` |
| Largest attachment | `maxSizeMb` | 0 (no limit) | Per file, in MB |
| Attachments: action | `attachmentAction`, `attachmentExternalOnly` | Block | For the three attachment rules |

Patterns that could freeze the browser are refused: lines over 200 characters, a repeat inside a repeated group such as `(a+)+` or `((\w+)\s?)+`, repeats next to each other that can match the same characters such as `\s*\s*x`, repeated alternatives and back references. A refused line counts as a rule that couldn't be checked (see below). In the patterns, a line starting with `# ` (hash and space) or `//` is a comment. Keywords and file types written as text by version 1.0 are kept as list entries.

## What is scanned

- The subject.
- What the user wrote, without the quoted original of a reply or forward and without the signature. An IBAN in the message being answered doesn't warn on every reply.
- Attachment names.
- The first megabyte of text attachments (txt, csv, json, xml, ics, vcf and other text files).
- Each attachment's type, by its extension and by its first bytes. Bulwark reads the start of every file and tells the plugin what it is, so a program renamed to `invoice.pdf` is still a program. A Word or Excel file is a ZIP inside; that doesn't count as a `.zip`.
- Each attachment's size. Images pasted into the text count for the size limit only.

A blocked file type, or a file over the limit, is refused as soon as it is attached when the attachment rule blocks for all recipients. Otherwise it is checked at Send. Blocking any program extension (exe, msi, lnk, sh) blocks every kind of program, also Windows shortcuts, installers, cabinet files and Java and Android apps renamed to a document name.

The files that were checked are the ones that go out: a file added while the check runs isn't sent with that message. If another plugin adds recipients after the check (an automatic Bcc), Bulwark checks the message again for those recipients. Text another plugin adds after the check (a footer) isn't checked.

## When a check can't finish

The plugin fails closed. A blocking rule that couldn't be checked stops the send, and a warning rule that couldn't be checked says so in the warning. That happens when:

- your patterns took longer than 250 ms together (they run in a worker that is stopped then);
- a pattern line is refused as too slow or invalid (the dialog names it; fix the line);
- Bulwark couldn't read an attachment;
- the plugin couldn't load its settings (it keeps the last ones it read; with none, nothing is sent).

## What users see

- **Warn:** "Check before sending" lists what was found, one per line, with **Send anyway** and **Go back**. Go back returns to the message without another note.
- **Block:** "This message can't be sent" lists what was found, and the message stays in the composer. Warnings found at the same time follow under "Also check".
- On a phone the dialog is a sheet from the bottom.
- Matches are named by rule and masked: "IBAN DE89 … 3000", "Card number ending 4242", "The word “confidential”". The full number is never shown.
- When a rule counted only because a recipient is outside, a line under the list names up to three of them: "Checked because the message goes to dana@partner.example, outside your organisation."

```picture
name: send-check-warning
alt: The dialog Check before sending, which found an IBAN in a message to accounts@designco.example
width: 472
1 | 36.6 | 52.3 | What the check found
2 | 39.2 | 81.5 | Returns to the message, nothing is sent
```

## Outside the organisation

Bulwark decides which recipients are outside, with the same domains as the [external mail warning](/docs/guides/organisation/external-mail): the domains under **More organisation domains** for the account the message goes out from (with its domain and group settings) and the domains of that account's own addresses. This works whether or not the recipient warning itself is on. The plugin learns only which recipients are outside, not your domain list. Bcc counts too.

## Which sends are checked

- The composer: new mail, replies, forwards, re-opened drafts, scheduled sends and sends with undo, inline, in a new window and in tabs.
- Quick replies under a message.
- Forwards a plugin makes (`api.email.forward`).
- S/MIME and PGP mail: the composer checks it before the crypto plugin signs or encrypts it.

**Not checked:**

- Mail sent from other mail programs over IMAP and SMTP (Outlook, Thunderbird, phones). The check runs in Bulwark, not on the mail server.
- Calendar invitations and replies to them: the mail server sends those when an event is saved.
- Read receipts, List-Unsubscribe mails and [phishing reports](/docs/guides/organisation/phishing-reports), which Bulwark sends on its own.
- Messages a plugin builds and sends itself with its raw send outside the composer.

## When the check isn't running

A force-enabled send check that is still loading, failed to start or was turned off after repeated errors would let mail through. Bulwark waits a few seconds for it when the user presses Send, and then refuses to send: "Not sent. A check your organisation requires isn't running. Try again in a moment." This applies to every force-enabled plugin that checks mail before it is sent, not only Send Checks. A plugin Bulwark refuses on purpose (for example with [No third-party traffic](/docs/guides/organisation/third-party-traffic) on) doesn't hold sends; the Security page lists those.

A plugin that isn't force-enabled holds sends only when it signed, encrypted or checked mail and was turned off after repeated errors. Bulwark says so when the user presses Send, and they turn it on again or choose **Leave off** to send without it.

## The policy file

The rules aren't in `policy.json`; they are stored with the plugin and set on its admin page. Force-enabling it and the internal domains are in `policy.json`:

```json
{
  "forceEnabledPlugins": ["send-checks"],
  "organisation": {
    "externalMail": { "domains": ["example.com", "example-group.de"] }
  }
}
```

## Bulwark Lite

Lite has no plugins, so it has no send checks.

## What isn't possible

- **A guarantee against leaks.** The check is a safety net against mistakes. Someone who wants to get around it can write a number differently, or use another mail program.
- **Checking on the server.** The mail server sends what other programs hand it unchecked. For that you need a filter on the mail server or the gateway.
- **Per domain or group rules.** Plugin settings are global.
