---
title: Announcements and retention notice
description: Show users a message across the top of every app, and tell them how long Trash and Junk keep mail.
order: 18
edition: both
---

# Announcements and retention notice

Both live on **Admin > Users > Notices**.

## Announcement

An announcement is one message across the top of mail, calendar, contacts, files, settings and plugin pages: planned maintenance, an outage, a new rule. It shows for everyone in scope, from a start time to an end time, in the user's language.

<img class="theme-light-only" src="/screenshots/light-announcement.webp" alt="A maintenance announcement across the top of mail" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-announcement.webp" alt="A maintenance announcement across the top of mail" width="5120" height="2880" />

To write one:

1. Open **Admin > Users > Notices**.
2. Pick **Everyone**, or a domain or group, in the **Applies to** bar.
3. Click **Write an announcement** and type the text. Web addresses in it become links.
4. Pick a **Severity**: Information (grey), Warning (amber) or Critical (red).
5. Set **Show from** and **Show until** if it should start or end on its own. Empty means right away and until you remove it.
6. Click **Save**.

The preview on the admin page shows the strip as users will see it.

### Languages

The text is per language. **Add a language** adds a text for another language, and **Fallback language** is the one users get when there is no text in theirs. A user whose interface is in Portuguese (`pt`) gets the `pt` text, then a text for another Portuguese variant, then the fallback language, then the first text there is.

<img class="theme-light-only" src="/screenshots/light-admin-notices.webp" alt="Admin, Notices: the announcement with its severity, times and preview" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-notices.webp" alt="Admin, Notices: the announcement with its severity, times and preview" width="5120" height="2880" />

### Closing it

With **Users can close it** on (the default), the strip has a close button. Closed stays closed for that account in that browser until you change its text or severity, which shows it again. Moving the start or end doesn't. Turn the switch off for something everyone must see.

### When users see a change

Open tabs fetch the policy again every 15 minutes and when the user comes back to the tab, so a new or changed announcement shows up without a reload. An announcement with an end time disappears at that time in open tabs, and one with a start time appears then.

Screen readers read the announcement out once per page load: critical ones interrupt, information and warnings wait for a pause. With [tabs](/docs/features/tabs) it shows once above all of them. Links open through the same link check as links in mail, if your organisation set one up.

### Per domain or group

A scope that sets an announcement replaces Everyone's as a whole: users in it see the scope's announcement instead. Click **Set an announcement for this scope** to start from a copy of Everyone's, or **Use Everyone's announcement** to go back. A scope with an empty announcement shows none, which hides Everyone's for it.

## How long Trash and Junk keep mail

Mail servers delete mail from Trash and Junk after a while. Bulwark can show one quiet line in those folders: "Messages here are deleted 30 days after they were moved here." It shares the line with **Recover deleted items** when that shows.

To turn it on:

1. Open **Admin > Users > Notices**.
2. Under **Trash and Junk**, set **Trash keeps mail for** and **Junk keeps mail for** to the number of days.
3. Click **Save**.

Empty shows no line.

### Enter what Stalwart does

Bulwark only shows the number. It can't read Stalwart's value: that needs admin rights, and Bulwark works with each user's own sign-in. Enter the value from Stalwart:

- Stalwart uses one setting for both folders: **Data Retention > Trash** (`expungeTrashAfter`), 30 days unless you changed it.
- It counts from when a message was moved into Trash or Junk, not from when it arrived.
- It covers the Trash and Junk folders Stalwart created. A folder a mail app created later and named Trash isn't cleaned up by Stalwart.

Give Junk a smaller number only when something else deletes it sooner, such as a filter or a clean-up job.

The line shows in every Trash and Junk folder of the user, shared and group mailboxes included, and in folders opened in a tab.

## The policy file

The announcement is `organisation.announcement`, the days are `organisation.retention`:

```json
{
  "organisation": {
    "announcement": {
      "id": "maint-1101",
      "severity": "warning",
      "text": {
        "en": "Mail maintenance tonight from 22:00. Details: https://status.example.com",
        "de": "Heute ab 22 Uhr Wartung am Mailserver. Details: https://status.example.com"
      },
      "fallbackLocale": "en",
      "startsAt": "2026-11-01T08:00:00Z",
      "endsAt": "2026-11-02T06:00:00Z",
      "dismissible": true
    },
    "retention": { "trashDays": 30, "junkDays": 30 }
  }
}
```

- `id` names the announcement. Bulwark remembers a closed announcement by its id and a hash of its text and severity, so a new id or an edit of either shows it again. The admin page makes a new id for each new announcement.
- `text` maps a language (`en`, `de`, `pt`, `zh-TW`) to plain text. `{}` shows nothing.
- `startsAt` and `endsAt` are ISO times, or `""` for no limit.
- `trashDays` and `junkDays` of 0 show no line.

## Bulwark Lite

Both work in Lite, from the `policy.json` next to `index.html`. Two things differ:

- **Anyone can read it.** policy.json is a public file, so the announcement text and every scope are readable without signing in. Don't put anything confidential in it.
- **Lite inside Stalwart** loads policy.json with the build's id in its address, and Stalwart serves bundle files as never changing. A changed announcement there needs a new bundle upload. A Lite on its own web server picks up the change at the next fetch.

## What isn't possible

- **One announcement at a time.** For a second message, edit the first.
- **Formatting.** The text is plain, with links. No bold, no images.
- **Signed out.** The announcement shows only after sign-in. The login page doesn't show it.
- **Retention from the server.** Bulwark can't read Stalwart's retention as a user, so the line says what you entered, even if the server does something else.

## Preview retention rules

On the full server, set `ADMIN_RETENTION_PREVIEW=true` on each replica. Sign in as a full administrator and open **Organisation > Notices > Retention preview**. This tool evaluates metadata you supply. It never queries or modifies a mailbox. It has no effect on existing Stalwart retention settings or the notices above.

1. Add up to 100 named rules. Choose an organization-wide rule or match a server, domain, group, user, mailbox, folder or classification. Domain patterns accept `*.example.org` for subdomains. Classification IDs are case sensitive.
2. Enter whole days for time-based actions. A minimum retention period protects the item until the stated age. Archive, deletion and disposition review become candidates at that age.
3. Enter a sample address, the item age and any relevant metadata. Set **Assumed hold status** only for the scenario you want to test. Use synthetic values and keep message content out of the samples.
4. Choose **Run preview**. An active hold overrides the rules. Indefinite retention, exclusion and the longest unexpired retention period take precedence, followed by disposition review. Archive takes precedence over deletion, regardless of list order. Unknown hold status prevents an archive or deletion recommendation.
5. **Save preview rules** writes the draft separately from other organization settings. Reload if another administrator saved changes first. Read-only installations can run previews against a mounted draft.

To estimate a batch, read the draft with `GET /api/admin/v1/retention`. Send its rules and up to 500 samples to `POST /api/admin/v1/retention`. The following example returns one unverified outcome. Counts refer only to supplied rows.

```json
{
  "rules": [{
    "name": "Old drafts", "scope": "folder", "target": "Drafts",
    "action": "delete", "days": 120
  }],
  "samples": [{
    "user": "jo@example.org", "server": "mail.example.org", "groups": [],
    "mailbox": "jo", "folder": "Drafts", "classification": "",
    "ageDays": 180, "hold": "unknown"
  }]
}
```

The audit log records counts. No sample values are saved. The API reports `enforcement: false`. Production processing would require a backend that can check current holds, prevent concurrent deletion of protected items, apply each disposition once and return recovery and audit records. No such adapter is enabled by this setting.

## Discovery case records

**A preservation request in Bulwark is a draft. It does not preserve mail or prevent deletion.** Arrange preservation directly with your archive operator and verify it independently. There is no cross-mailbox search or content export through these case records.

Set `ADMIN_DISCOVERY_CASES=true` on every full-server replica. Sign in again through a named mail account with full administrative access in automatic sign-in mode. A shared administrator password or a delegated dashboard role cannot identify an authorized case member. The JMAP session must supply a username. The account and configured server together identify each member. Do not reuse usernames while they retain case access.

1. In **Organisation > Notices > Discovery cases**, create a record with a concise title. The creator becomes the owner.
2. Add other full administrators by their exact JMAP username on the same server. Members can read the entire case history and add notes. Only the owner can change membership, manage custodians, draft or withdraw requests, and close the record.
3. List custodians. Draft a request for one custodian, all case custodians, a group or a domain. Start and end dates are optional. Record external preservation references in notes. Keep message bodies and secrets out of the case.
4. To close the record, withdraw outstanding drafts and confirm closure. Withdrawing a draft never releases an external hold. After closure, the owner can still remove members. All other changes are disabled.

Records include up to 100 members, 100 custodians, 100 request drafts including withdrawals and 1,000 history entries. Changes save independently of organization policies. If the record changed, reload it and review the latest history before editing again. Back up the `case-*.json` documents with the administrator configuration and protect backups with encryption and access controls. Case records include personal information and have no automatic expiration. Before the owner leaves, verify the successor's account, add them as a member and choose **Transfer ownership** on the open case. Confirming removes the old owner's access immediately. There is no password-based recovery. Keep the case files out of configuration repositories. A read-only configuration mount prevents case edits.

### Case API

Use `GET /api/admin/v1/cases` to list visible cases. Pass the returned `next` as `after` to read another page. Submit `{"action":"create","title":"Contract review"}` by POST to create a case. Use `?id=<case-id>` to read or update one record. Each update requires its latest `version`. For example, submit `{"action":"custodian","value":"jo@example.org","version":"current-version"}`. Use the action `transfer` with an existing member username as `value` to hand over an open case. Changes require a persisted request audit entry before the write. A request alone does not establish that the write succeeded. Audit events contain the operation and case reference. Notes and custodian details stay in the restricted record.

### Backend requirements

The inspected Stalwart 1.0 and 1.0.1 JMAP interfaces do not provide an authoritative case preservation workflow. An integration needs an archive or server capability for each configured mail server. It must bind requests to authorized custodians and an immutable case identifier, issue an idempotent hold reference, return coverage and failure details, and enforce holds against concurrent retention jobs and user deletions. Release must retain overlapping holds. Search and export must independently authorize case members, return stable result identifiers and supply integrity manifests and custody records. Until that is available, all three capability flags in the case API are false.
