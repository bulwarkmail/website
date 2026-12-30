---
title: Offline mode
description: Keep recent mail on your device, read and write without a connection, and send what waited from the outbox.
edition: full
editionNote: "Offline mode needs Bulwark's service worker. Bulwark Lite doesn't have it."
---

# Offline mode

With **Keep mail on this device** turned on, Bulwark keeps your recent mail, calendar, contacts and chosen files encrypted on this device. Without a connection you can still read, search, flag and move mail, browse and edit calendar events and contacts, open kept files, export kept mail, and write new mail. What you write or change waits and goes out when you're online again.

## Turn it on

Open **Settings > Offline** and turn on **Keep mail on this device** (in the desktop app it is on by default). It applies to the account you're signed in with, on this device only. Below the switch you can choose what to keep and see how much space each part uses:

- **How far back to keep:** 30 days, 90 days (default), 1 year or **Everything**. Older mail and single past calendar events leave the device (single past events stay at most 2 years even with **Everything**; recurring series and tasks stay). They still open when you have a connection.
- **Keep attachments:** keeps attachments of kept messages, files you pin with **Keep offline**, and recently opened files. Turn it off to keep mail text without attachments or files.
- **Largest attachment to keep:** 5 MB, 25 MB (default), 100 MB or 500 MB. Applies to message attachments and recently opened files; files you pin with **Keep offline** follow only your organisation's per-file limit and the total below.
- **Total size of kept attachments:** per account, how much attachments and kept files may take together: 1 GB or 2 GB (default) in a browser, and in the desktop app also 5, 10 or 25 GB or **No limit**. Your organisation can set lower limits.

<img class="theme-light-only" src="/screenshots/light-offline.webp" alt="Settings, Offline: Keep mail on this device, with what the device keeps" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-offline.webp" alt="Settings, Offline: Keep mail on this device, with what the device keeps" width="5120" height="2880" />

Three actions sit below the storage controls:

- **Export kept mail** (**Export…**): saves the kept originals as mbox or `.eml` files, offline too, unless your organisation turned export off.
- **Clear this account** (**Clear…**): deletes everything this device keeps for that account, unsent messages and waiting changes included (after asking), and downloads it again. Requires a connection.
- **Remove everything from this device** (**Remove everything…**): deletes all kept mail, calendars, contacts, files, unsent messages, S/MIME and OpenPGP keys, plugin data, local templates and accounts on this device, and signs everyone out.

Turn offline mode on only on your own device. Anyone who can use this browser profile or computer account can read the kept mail. In a browser without **App lock**, the key sits in the same profile as the database, so someone who copies the profile's files can read it too; use full-disk encryption. Private windows can't keep mail for offline use.

If you don't see the switch, your organisation doesn't allow keeping mail on devices, and the section says so. Bulwark Lite has no offline mode.

## Offline

When the connection is gone, a line at the top says you're offline and that you see the mail kept on this device.

- **Read and search:** kept messages (within your chosen window) with their kept attachments and inline images, plus full-text search over kept mail.
- **Flag, mark read or unread, tag, move, delete to Trash:** works at once and is sent when you're online again.
- **Write:** new messages, replies and quick replies. Your organisation's checks still apply when you click Send: a required classification label, warnings about recipients outside the organisation, and send checks. After Send the message goes to the outbox. If a plugin you use (for signing, encryption or checks) isn't running, the message isn't kept: send it when you're back online.
- **Calendar, contacts and files:** kept calendar events and contacts can be read and edited offline (changes sync when online again). In Files, your folder list stays browsable, and files you pinned with **Keep offline** and recently opened files open offline. Give Bulwark a moment after you turn offline mode on, so it can save the pages.
- **Not possible offline:** deleting for good, emptying a folder, phishing reports, invitation answers and actions that need the server. Some changes to events that repeat need a connection, too. Bulwark tells you when you try.

You can also open Bulwark without a connection (including Calendar, Tasks, Contacts and Files directly, from 1.26.4): it starts with the data it kept. Plugins don't run then. Once the mail server answers again, Bulwark signs you in and sends what waited; if you're writing a message at that moment, it asks you to reload first.

## The outbox

The line at the top says how many messages wait; click it to open the outbox. It is also in **Settings > Offline**. Each message shows its subject, recipients and state:

- **Waiting for a connection:** it goes out by itself when you're online.
- **Couldn't be sent:** the server refused it, with the reason. Fix what you can and click **Send again**, or **Delete** it.
- **The connection broke while sending:** it may have gone out. Check Sent before you click **Send again**.
- **Your organisation's rules changed while this waited:** for example a label became required. Delete it and write it again.

When you're online again, Bulwark first sends your changes (read, flags, moves, calendar and contact edits), then the messages, oldest first, and tells you about each one it sent. If an offline edit couldn't be applied (for example because the item changed on another device or was deleted on the server), the outbox lists it under **Changes that didn't go through**. From 1.26.4, an offline calendar change that waits because others couldn't be told yet is listed under **Changes that still wait** with the reason, and offers **Save without telling** or **Delete without telling** when the change can go ahead without telling.

## Signing out

Signing out yourself removes everything offline mode kept on this device for that account, the outbox included. In a browser it turns the switch off; in the desktop app offline mode turns back on at the next sign-in unless your organisation or desktop policy forbids it. If messages or changes haven't reached the server yet, Bulwark asks first.

When an automatic sign-out happens (after inactivity, a session limit, or a refused password), your kept data stays hidden on the device for up to 30 days until you sign in again, unless your organisation turned on immediate deletion on forced sign-out. If unsent messages were deleted, the sign-in page names them.
