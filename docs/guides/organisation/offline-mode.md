---
title: Offline mode
description: What Bulwark keeps on a device when users turn on offline mode, how it is protected, when it is deleted, and how to forbid it.
edition: full
editionNote: "Offline mode needs Bulwark's service worker, which Bulwark Lite doesn't register. Lite has no offline mode."
---

# Offline mode

Users can turn on **Keep mail on this device** in **Settings > Offline**. Bulwark then keeps their mail, search index, calendar, contacts and chosen files encrypted on the device, so they can work without a connection. What they write or change waits and goes out when the device is online again.

<img class="theme-light-only" src="/screenshots/light-offline.webp" alt="Settings, Offline: Keep mail on this device, with what the device keeps" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-offline.webp" alt="Settings, Offline: Keep mail on this device, with what the device keeps" width="5120" height="2880" />

In browsers it is off until the user turns it on there. In the desktop app it is on by default unless your organisation forbids it or the desktop `OfflineEnabled` OS policy says otherwise. The choice belongs to the device and the account: it isn't synced to other devices. You don't have to do anything for it to work. To forbid or cap what devices keep, see [Forbid or limit it](#forbid-it) below.

## What a device keeps

- Mail and single past calendar events within the chosen window: 90 days by default (users can pick 30 days, 90 days, 1 year or **Everything**; single past calendar events stay at most 2 years even with **Everything**, while recurring series and tasks stay), plus a local full-text search index over kept mail.
- Attachments of kept messages (up to 25 MB each by default; users can pick 5, 25, 100 or 500 MB), files the user pins with **Keep offline** (limited only by the organisation's per-file cap and the account total), and recently opened files (up to the user's attachment limit and 500 MB total for cached non-pinned files).
- All attachments and kept files together take at most 2 GB per account in a browser (users can pick 1 or 2 GB; the desktop app also offers 5, 10 or 25 GB or **No limit**). When the total is reached, raw originals kept for offline export go first, then attachments of older messages (never pinned messages); pinned files stay until unpinned unless pins alone exceed the total, in which case the newest pins lose their content. Message text isn't counted towards the total.
- The folder list, calendar events, contacts, Files metadata, the user's sending addresses, and the session details Bulwark needs to start without the server (no password or token).
- Messages written offline, with their attachments, and queued edits until they reach the server. The outbox isn't removed to make room.
- The app itself (the pages and files of the Bulwark version that runs), so the app also opens without a connection.

## How it is protected

Everything Bulwark keeps lives in an encrypted SQLite database (SQLite3MultipleCiphers) in the Origin Private File System (OPFS), both in browsers and in the desktop app's per-instance profile.

In a browser without **App lock**, the key sits in the same browser profile (IndexedDB) as the database, so someone who copies the profile's files can read it. In the desktop app, the operating system's secure key storage wraps the key where available (not on Linux systems without a keyring). **Neither protects against someone who can use the unlocked profile or computer account**: they can open Bulwark offline and read the mail, just as the user can. Ask people to use offline mode only on their own devices, use full-disk encryption, and turn on **App lock** under **Settings > Privacy & security** if a PIN is needed.

## What works offline

| | Offline |
| --- | --- |
| Folder list, kept messages, threads | Yes |
| Search over kept mail | Yes (local full-text index) |
| Read, unread, flag, tags, move, delete to Trash | Yes, sent in order once online |
| New message, reply, quick reply, forward from the composer | Yes, through the outbox |
| S/MIME and PGP | Yes, in a tab that was open before the connection went: signed and encrypted when the user clicks Send. Not after Bulwark was opened without a connection (see below) |
| Calendar and contacts | Yes: kept events and contacts can be read and edited, synced once online |
| Files | Folder list browsable; files pinned with **Keep offline** and recently opened files open offline |
| Export kept mail | Yes, from **Settings > Offline**, unless export is turned off |
| Delete for good, empty a folder | No, refused with a message |
| Phishing reports, invitation answers, unsubscribe, sends from plugins | No, refused like any action that needs the server |

## The outbox and your checks

A message in the outbox has been through everything a normal send does: your [classification labels](/docs/guides/organisation/classification-labels) (a required label still stops it), the external recipient warning, the organisation signature and disclaimer, [send checks](/docs/guides/organisation/send-checks) (a check that isn't running still holds the message back), and S/MIME or PGP with the user present. Only the finished message waits. Sending it later can't skip a check.

Plugins only run when the browser could load them. After Bulwark was opened without a connection none can, so no message goes to the outbox while any plugin the user has on isn't running: the composer says "Your signing or encryption plugin isn't running offline. Send this when you're back online." That way a message never goes out unsigned, unencrypted or unchecked.

Before the outbox sends anything, Bulwark fetches the policy again. If your rules got stricter while a message waited (a label is now required and it has none, or a send check is now required), the message isn't sent: it stays in the outbox, marked, and the user deletes it and writes it again.

When the device is online again, Bulwark sends the changes (read, flags, moves, calendar and contact edits) and the messages in the order they were made. A change the server refuses, or that conflicts with a change made on another device, isn't applied: the server's state wins and the outbox lists it under **Changes that didn't go through**. From 1.26.4, a calendar change waiting because other attendees couldn't be told yet is listed under **Changes that still wait**, with **Save without telling** or **Delete without telling** when the change can go ahead without telling. A message the server refuses stays in the outbox, marked with the reason, and the user can send it again or delete it.

Only one tab sends at a time, and each message is taken for sending once, so two open tabs don't send it twice. A message goes back to waiting only when the connection broke before Bulwark handed it to the server. If it broke while the message was on its way, Bulwark can't tell whether it went out: it marks the message and doesn't send it again by itself. The user checks Sent and then sends it again or deletes it. The same goes for a message whose tab was closed while it was being sent.

An undo-send delay that passed while the message waited is dropped: the message goes at once.

## When it is deleted

- **User-initiated sign-out.** Signing out of all accounts deletes everything offline mode kept on the device, the outbox included. If messages or changes haven't reached the server yet, Bulwark asks first.
- **Forced or automatic sign-outs:** after inactivity, the maximum session length ([sign-out times](/docs/guides/organisation/sessions)), or a refused password. By default, kept data is hidden on the device until the next sign-in for up to 30 days, so a password changed on another device doesn't lose unsent mail. Turn on **Delete a device's mail as soon as it's signed out with nobody asking** (`wipeOnForcedSignOut`) under **Admin > Users > Devices** to delete it immediately instead; the sign-in page then names any messages deleted unsent.
- **Signing out one account** of several deletes that account's data only.
- **Turning it off** in Settings deletes that account's data. With unsent messages or changes Bulwark asks first.
- **Clear this account** in Settings > Offline deletes that account's kept data and unsent messages (after asking) and downloads it again.
- **Remove everything from this device** in Settings > Offline deletes all kept mail, keys, plugin data, local templates and accounts and signs everyone out.
- **When you forbid it** (below) or wipe a device from the admin console.

## Forbid it

Open **Admin > Users > Devices**, pick **Everyone** or a domain or group in the **Applies to** bar, and configure **Offline mode**:

- **Don't let people keep mail on their devices** (`noOffline`): users in the scope no longer see the switch; Settings says that the organisation doesn't allow it, with **Set by your organisation**.
- **Keep mail for at most** (`offlineMaxDays`, up to 3,650 days; `0` or empty for no limit): caps how far back mail and past events stay on devices. People can choose less.
- **Largest attachment or file kept** (`offlineMaxAttachmentMb`, in MB, up to 1,048,576; `0` or empty for no limit): caps the size of any kept attachment or pinned file.
- **All attachments and files, per account** (`offlineMaxTotalMb`, in MB, up to 1,048,576; `0` or empty for no limit): caps the total kept attachments and files per account.
- **Don't keep attachments or files** (`noOfflineAttachments`): mail stays without its attachments or kept files; they open from the server.
- **Delete a device's mail as soon as it's signed out with nobody asking** (`wipeOnForcedSignOut`): wipes the account's local data immediately when a login is refused or a time limit runs out, instead of hiding it for up to 30 days.

A device that already keeps mail applies a tighter policy or deletes its data (unsent messages included when forbidden) at its next policy fetch: when the tab is opened, reloaded or focused (at most once a minute), every 15 minutes while it stays open, and before the outbox sends anything once the connection is back. The user is told. For an account other than the one shown, Bulwark decides once it knows that account's groups.

With several accounts signed in, each account follows its own scope: forbidding it for one doesn't delete another account's data.

In `policy.json` these live under `organisation.devices`:

```json
{
  "organisation": {
    "devices": {
      "noOffline": false,
      "offlineMaxDays": 30,
      "offlineMaxAttachmentMb": 25,
      "offlineMaxTotalMb": 500,
      "noOfflineAttachments": false,
      "wipeOnForcedSignOut": true
    }
  }
}
```

Or to forbid offline mode for one group only:

```json
{
  "scopes": [
    {
      "id": "field-staff",
      "label": "Field staff",
      "match": { "groups": ["field@example.com"] },
      "policy": { "organisation": { "devices": { "noOffline": true } } }
    }
  ]
}
```

```picture
name: device-offline
alt: Offline mode on the Devices page: people may keep mail for 30 days, up to 25 MB per file and 500 MB per account
width: 728
1 | 86.8 | 20 | On: nobody keeps mail on a device
2 | 67.6 | 33.4 | How far back the kept mail goes
```

## Started offline

When the browser opens Bulwark without a connection (or the mail server can't be reached at all) and the account keeps mail on the device, Bulwark starts from what it kept: the app from the service worker, the kept data from the device, and the organisation's settings from the last policy it fetched (never the defaults, so a lock can't be lifted by going offline). Changes wait as usual; new mail only when the user has no plugins on (see above). When the server answers again, Bulwark signs in by itself and sends what waited. If a message is being written at that moment, it asks the user to reload instead, so the message isn't lost.

## Updates

The service worker keeps the files of each Bulwark version apart. A tab that is open while you deploy a new version keeps working with its own files and offers **A new version of Bulwark is ready. Reload**. That prompt shows to every user after a deploy, with offline mode on or off. A version's files are deleted once no open tab uses them.

## What isn't possible

- **No protection against the unlocked profile:** see above. Bulwark asks for nothing to open the mail kept offline unless the user turns on **App lock** under **Settings > Privacy & security**, which asks for a PIN after a time without use. A forgotten PIN can't be recovered. Removing the local data to get back in deletes the mail kept on the device, and also the templates and plugin data that are only there, and signs out every account.
- **Not everything:** mail older than the chosen window, single past calendar events older than 2 years, unpinned files that weren't recently opened, deleting for good, and actions that need the server (such as phishing reports or invitation answers) need a connection.
- **Browser storage can be cleared:** a browser that runs low on space, or a user who clears site data, deletes the cache and an unsent outbox. Safari also deletes a site's data after 7 days without a visit unless Bulwark is added to the Home Screen or Dock. Bulwark asks the browser to keep it, but browsers decide.
- **Other mail apps:** this only concerns the Bulwark web app and desktop app. The Bulwark mobile app and other mail clients have their own storage.

## Bulwark Lite

Lite has no offline mode: it registers no service worker. The switch doesn't show there. The reload prompt after a deploy does work in Lite; it compares the build with `lite-build.json`.
