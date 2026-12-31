---
title: Multi-account support
description: Manage multiple simultaneous email accounts in Bulwark.
edition: both
---

# Multi-account support

Several accounts can be signed in at once in a single browser session. Each keeps its own JMAP session and its own cached state, so switching between them fetches nothing.

On an HTTP/2 server you can add up to 50 accounts; that limit comes from how many cookies a browser keeps per site. On HTTP/1.1 Bulwark stops at 5, which leaves one of the browser's six connections per origin free for ordinary requests. Bulwark reads the protocol from the initial navigation's timing entry, so a deployment behind an HTTP/2 proxy is recognised without configuration. Each tab keeps at most two live push streams; the other accounts check for changes by polling, so many logins can't starve ordinary requests.

## Requirements

Multi-account needs a session secret so per-account credentials can be persisted encrypted across browser restarts (Bulwark Lite keeps them in the browser instead, as Stalwart refresh tokens, and needs no secret). Bulwark generates one on first start and keeps it in the admin state directory. To set your own:

```env
SESSION_SECRET=your-32-char-secret-here
```

For Docker / Kubernetes secret mounts, use `SESSION_SECRET_FILE` instead:

```env
SESSION_SECRET_FILE=/run/secrets/session_secret
```

## Adding an account

1. Click your avatar in the bottom-left to open the account switcher.
2. Click **Add account** (also available as a button on the navigation rail).
3. Sign in with the new account's credentials. Both Basic Auth and OAuth are supported, and accounts can use different authentication methods.
4. The new account is added and becomes active.

### A server for extra accounts only

An admin can mark an entry of the server list **Only as an extra account** (`extraAccountOnly: true` in `JMAP_SERVERS`), for example a [Legacy Proxy](/docs/imap-proxy#if-you-already-run-bulwark) for external mailboxes. It is then left off the sign-in page and can only be added next to a sign-in to your main server.

Set the same `LOGIN_GRANT_SECRET` (at least 32 characters, `openssl rand -base64 32`) in Bulwark and in the [Legacy Proxy](/docs/imap-proxy/configuration#only-for-users-of-your-webmail), so the proxy takes new addresses only from your users. `LOGIN_GRANT_SECRET_FILE` works too. Not available in Bulwark Lite.

## Switching accounts

```picture
name: account-menu
alt: The account menu with All accounts, two accounts with their unread counts, the star on the default account, and Add account
width: 326
1 | 48.5 | 9.8 | One list for the mail of all accounts
2 | 84.6 | 27 | The star marks the default account
3 | 92.2 | 59.8 | Signs in to another account
```

Click any account in the account switcher to switch to it, or press `Alt+1` to `Alt+9` (`Option` on a Mac) for the account in that place of the menu, the default first. The shortcut does nothing in a text field, while a message is being written, or in a pop-out window. In the **Full width** layout, the top bar shows the active account's address in place of the app name while more than one account is signed in. Per-account state (mailboxes, contacts, calendar, filters, identities) is cached in memory, so the switch is immediate. If a per-account store is empty (first switch in a session), it's lazy-loaded on demand.

## Per-account state

Each account maintains its own:

- JMAP session and authentication tokens
- Mailbox tree, email cache, and unread counts
- Contacts and address books
- Calendars, events, and tasks
- Files (FileNode tree, recent files, favorites)
- Sieve filters, vacation responder, identities, templates, and tags
- Settings (when settings sync is enabled, settings are scoped per account)
- Plugin settings, and what a plugin's page shows (from 1.26)

OAuth refresh tokens are stored encrypted in httpOnly cookies, scoped per account.

## Default account

You can mark one account as the default. The default account loads on initial sign-in and is the fallback target for the unified inbox. Set the default from the account switcher.

## Unified inbox

<img class="theme-light-only" src="/screenshots/light-unified-inbox.webp" alt="The unified inbox: mail from both accounts and the shared mailbox in one list" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-unified-inbox.webp" alt="The unified inbox: mail from both accounts and the shared mailbox in one list" width="5120" height="2880" />

Turn on **Unified mailbox** in Settings > Account > Multiple accounts to get one Inbox, Sent, Drafts and so on for the active account, its shared mailboxes and the folders shared with it. It is off by default. If your admin allows it (**Unified Mailbox: Cross-account** in the admin console, off on new installs), **Across all accounts** adds every signed-in account, and **All accounts** becomes the first choice in the account menu. Pick it to see the merged folders in place of the account's own folders, favourites, shared mailboxes and tags; pick an account, the open one included, to go back to its folders. Rows show the folder they come from, and **Tell accounts apart** marks each with its account's color. Each account gets a color none of your other accounts has, and red isn't used. Accounts added earlier whose colors were too close get a new one once. There's no color picker.

The views across accounts (**All unread**, **All starred** and **All mail**, when you turn them on) come first, above the merged folders (from 1.25).

**Custom unified folders**, in the same settings section, merge folders that have different names in each account (from 1.25). Choose **New view**, name it, tick folders of the open account and save. Then switch to the other account and make a view with the same name there; upper and lower case count. The view shows in the unified mailbox with the mail of all its folders, which stays where it is. Your admin must allow **All mail**, and views only span accounts with **Across all accounts** on. Folders of shared mailboxes can't be picked.

To empty the Trash of every account the unified Trash shows, right-click it and choose **Empty trash (all accounts)**. That includes the shared and group accounts whose Trash you may delete from. The confirmation names those accounts, and the ones whose Trash stays as it is because you can't delete there.

With **Include group inboxes** on and two or more shared mailboxes, untick a mailbox under **Shared mailboxes in the unified mailbox** to keep it out of the unified inbox, its counts and search. It stays in the sidebar. The choice is per signed-in account.

## Writing from the right account

With more than one account signed in, the composer's From row starts with the account the message goes out from, marked with that account's color (the same one **Tell accounts apart** uses). When two accounts have the same name, it shows the address instead.

When you reply from another account than the one the message came to, Bulwark asks before sending. **Change the sender** takes you back to the From field; **Send anyway** sends it as it is. Forwards aren't checked.

## Shared mailboxes and folders

<img class="theme-light-only" src="/screenshots/light-shared-mailbox.webp" alt="A shared Support mailbox under its own heading in the sidebar" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox.webp" alt="A shared Support mailbox under its own heading in the sidebar" width="5120" height="2880" />

A [shared mailbox](/docs/features/email#shared-mailboxes), a Stalwart group with its own address, shows under **Shared** in the sidebar. A folder that another person shares with you shows under that person's account. Both mirror the layout of your own folders, so navigation stays the same. In the **Full width** layout, **Shared** is always in the sidebar, below the labels, and no longer behind **More** (from 1.25).

## Connection status

The account switcher shows a green dot for a connected account and a warning icon when its connection failed. When a connection drops, JMAP push reconnects on its own and whatever search or filter you had applied survives the reconnect.

## Removing an account

In the account switcher choose **Sign out of** the account, or **Remove account** on its row. **Sign out of all accounts** signs out every one. Removing an account purges its in-memory state, encrypted cookie, and any per-account settings stored under settings sync.

## Account list backup

When the administrator turns on **Account List Backup** under **Features and settings** in the admin console, users can keep the list of accounts in their browser on the Bulwark server and bring it back on another device. The list is encrypted in the browser with a backup password the user picks, at least 10 characters long, which can't be recovered. Save, restore and delete it under **Settings → Account → Account list backup**.

Mailbox passwords aren't saved, so after a restore you sign in to each new account from the account list. With **Account List Backup: Passwords** also on, users can include the passwords of accounts that signed in with one, and those accounts then sign in by themselves after a restore. Anyone who learns the backup password gets into every mailbox in that list.

Signing in on a browser that knows no other account, with a list saved for that account, opens a dialog that asks for the backup password and restores the list. **Not now** hides the offer for that account in this browser; the restore stays in Settings.

The lists are stored in `SETTINGS_DATA_DIR/account-archives`, and the feature needs a session secret.

<div class="bw-note bw-note-brand"><b>Not in Lite.</b> The list is stored on the Bulwark server, which Lite doesn't have.</div>

## Identities versus accounts

Accounts and sender identities are separate:

- **Accounts** are full mailboxes with their own JMAP session.
- **Identities** are aliases under a single account - for example, a single Stalwart account with `you@personal.com` and `you@work.com` aliases configured. Identities have per-identity signatures and are selectable from the composer.

You can use both: multiple accounts, each with multiple identities.

## Sub-addressing

By default you can add a tag to the **From** address, as in `user+tag@domain.com`. Admins can turn off [sub-addressing](/docs/getting-started/configuration/environment-reference#sub_addressing_enabled) under **Features and settings**. When composing a reply, Bulwark suggests contextual tags based on the recipient. Sub-addressing also works with auto-select reply identity. Change the delimiter in Settings > Account > Addresses and signatures > **Sub-address delimiter** with **Show advanced settings** on (defaults to `+`, supports other commonly used separators like `-` for compatibility with mail servers that don't use `+`).

## Limits and performance

- **Maximum accounts:** 50 on HTTP/2 or HTTP/3, 5 on HTTP/1.1.
- **Push connections:** at most two live push streams per tab; further accounts check for changes by polling until a stream frees up.
- **Session cookie size:** per-account encrypted state fits within the browser's cookie size limit. An access token too large for a cookie isn't cached; Bulwark gets a new one when the page reloads. Each account gets its own `cookieSlot` so OAuth flows don't clobber each other.

## Troubleshooting

### Account is removed unexpectedly

If the session secret changes between deployments, all encrypted account cookies become unreadable and accounts are dropped. Keep the admin state directory on a persistent volume, or set a stable secret yourself (e.g., via Docker secrets or `SESSION_SECRET_FILE`).

After the mail server moved from Stalwart 0.16 to 1.0, accounts that signed in with single sign-on or with a two-factor code drop out of the list, because their tokens weren't migrated. Add them again. See [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0#moving-from-stalwart-016).

### "Stale account" warning

Bulwark detects accounts whose JMAP session is no longer valid (password changed, OAuth refresh token revoked, account deleted on the server) and prompts re-authentication on next switch.

### Mailbox tree appears empty

On first login Bulwark retries mailbox fetch to handle Stalwart's lazy provisioning of new accounts. If you still see an empty tree, check the JMAP server logs for permission errors.
