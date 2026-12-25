---
title: Team inbox
description: Let teams assign messages in a shared mailbox to a member and mark them done, with the Team inbox plugin.
order: 10
edition: full
editionNote: "The team inbox is a plugin, and plugins run in Bulwark (not Lite)."
---

# Team inbox

From Bulwark 1.22 on, [Team mailboxes](/docs/guides/organisation/team-mailboxes) do this without a plugin, together with notes and mentions. The plugin steps back once you turn them on; this page is for older versions.

The official **Team inbox** plugin lets the members of a shared mailbox (a Stalwart group with its own mailbox, such as `support@example.com`) assign a message to one of them and mark it done. Everyone in the team sees the same state.

## Set it up

Team inbox is in the [extension directory](https://extensions.bulwarkmail.org/extension/team-inbox).

1. In **Admin > Extensions > Plugins**, make sure **Plugins** is on under **Plugin policy**. Plugins are off until an admin turns them on.
2. Open **Marketplace** under Extensions, find **Team inbox** and install it. Without access to the directory, download `team-inbox.zip` from the [plugins repository](https://github.com/bulwarkmail/plugins/tree/main/team-inbox) and upload it with **Upload plugin**.
3. Open **Team inbox** in the plugin list and turn on **Force on for everyone** under **Availability**, so every user gets it without being asked and can't turn it off. The plugin has no settings.

Version 1.1 needs Bulwark 1.24 or later. On Bulwark 1.19 to 1.23, install version 1.0.

## What users get

In the folders of a shared mailbox:

- **Assign to me**, **Assign to…**, **Unassign**, **Mark done** and **Reopen** in a message's right-click menu, its hover buttons and the reader toolbar. **Assign to me** is the first of them on a row's hover and the last to move into the reader's **More** menu when the toolbar is full. On phones they are in the row menu and the reader's **More** panel. Each appears only where it applies: Reopen on done messages, Unassign on assigned ones.
- On each row, the assignee's first name; when two people share it, the full name, or the part of the address before the @ when the name is longer than 20 characters; and a **Done** mark. The Done mark shows as soon as the list does.
- **Assigned to me** and **Open** chips in the list header, drawn like the filters of team mailboxes. Tap one to filter the list, tap it again to remove the filter. Both can be on at once. On a phone the row of chips scrolls sideways.
- **Assign to…** opens a dialog with a field for a name or address. Click a person to pick them and **Assign** to assign, or double-click to do both. Until someone is picked, the dialog says "Pick someone from the list, or type their full address." On a phone the dialog fills the screen with its buttons at the bottom.

<img class="theme-light-only" src="/screenshots/light-team-inbox.webp" alt="The Support mailbox with the team inbox plugin: rows with the assignee's name and Done marks, and the Assigned to me and Open filters" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-team-inbox.webp" alt="The Support mailbox with the team inbox plugin: rows with the assignee's name and Done marks, and the Assigned to me and Open filters" width="5120" height="2880" />

Nothing changes in a user's own mailbox, or in a mailbox another person shared with them.

Members answer from the team's address as in any [shared mailbox](/docs/features/email#shared-mailboxes).

<img class="theme-light-only" src="/screenshots/light-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />

## How it is stored

On the message itself, as keywords, so it works in every Bulwark, on every device, and IMAP clients show it as flags:

| Keyword | Meaning |
| --- | --- |
| `$assigned:<principal id>` | Assigned to that member, one at a time. The id is the member's Stalwart account id. |
| `$done` | Dealt with. |

In a shared mailbox, Stalwart keeps one read state for everyone: when one member opens a message, it is read for the whole team. That is why **Open** means "not marked done", never "unread".

## Names

The keywords carry ids, not names. The plugin finds names in three places:

- Each user's own name comes from their session.
- With directory lookups allowed in Stalwart, the plugin names the assignees on rows from the directory, and **Assign to…** searches it and can assign any typed address. This uses the plugin's `directory:read` permission. Stalwart has directory lookups off by default.
- On Stalwart 1.0 and later, the plugin keeps a short list of names in the shared mailbox (the Inbox's metadata, entry `org.bulwarkmail.plugin.team-inbox`, under 3.5 KB; the oldest names go first). Every member who uses the plugin adds themselves, and whoever assigns a message adds the assignee.

Without a directory, other members show as **Assigned** until their name is known, and **Assign to…** offers the user and the members that messages were assigned to lately. To make a colleague assignable there, they assign one message to themselves once.

## What isn't possible

- **No notification to the assignee:** plugins can't send push notifications or mail on their own. Members see their work with the **Assigned to me** filter.
- **Shared mailboxes only:** a folder one person shared with another doesn't count. A Stalwart group without a mailbox isn't visible to Bulwark.
- **No admin settings and no policy keys:** install and enable it as above. To take it away from everyone, disable or remove the plugin.
- **Bulwark Lite** has no plugins, so there is no assignment there. Keywords set elsewhere stay on the messages.

## Next step

Back to [Organisation settings](/docs/guides/organisation) for the other settings, or to [Roll Bulwark out to an organisation](/docs/guides/organisation/rollout) for the checklist before go-live.
