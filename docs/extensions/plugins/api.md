---
title: API overview
description: "The groups of api, what each one does and the permission it needs, with text checkers, mail queries and labels in detail."
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# API overview

## APIs

Beyond hooks, a plugin calls into the host through `api`, which `activate` receives and `require('@plugin-host')` returns. The main groups, each behind its own permission:

- **Mail:** `api.email`, `api.mailboxes` and `api.drafts` read, move and archive messages and save drafts; `api.jmap` handles keywords and blob uploads
- **Attachment text and images:** from 1.20, `api.email.getAttachmentText` (`email:blob-read`) returns the text of a message's attachment, read in the webmail: PDF (up to 50 pages), Word, Excel, PowerPoint, OpenDocument, text, CSV, HTML, calendar and contact files, at most 100,000 characters, with a status for files that are too big, encrypted, scanned or of a kind it can't read. `api.email.getAttachmentImage` (`email:blob-read`) returns an image attachment or inline image made smaller (1,568 px on the long edge by default, at most 1.5 MB) as base64, skips tracking pixels and tiny images, never fetches remote images, and adds a photo's date and place only when the plugin asks. Inline images in a message view now carry their `cid` and alt text. Both 30 calls a minute
- **Conversations:** from 1.20, `api.email.getThread` (`email:read`) returns every message of a message's conversation, oldest first, at most the newest 50, and `api.email.getThreadCount` (`email:read`) says how many messages it has without reading them. `api.email.search` takes a `position` to page through results
- **List selection:** from 1.20 the panel next to the open message (`email-detail-sidebar`) gets a `listSelection` prop with `email:read`: the messages ticked in the list when two or more are, at most 50 by id and account, and how many in all
- **Mail queries:** from 1.23, `api.email.query(options)` (`email:read`) searches the mail and says how many messages match (see [Mail queries and the list on screen](#mail-queries-and-the-list-on-screen))
- **The list on screen:** from 1.23, `api.email.getListView()` (`email:read`) returns the message list the user has in front of them: its folder, the search in effect, its first rows and the ticked rows
- **Downloads:** `api.ui.downloadFile` (`ui:download-file`) hands the user a file the plugin made. It refuses file types that run, install, mount or change the system when opened, and pages a browser opens as active content:
  - programs, installers and system files: exe, msi, msp, mst, msu, cab, com, scr, pif, cpl, msc, dll, sys, drv, ocx, gadget, inf, reg, msix, msixbundle, appx, appxbundle, appinstaller, application, appref-ms, xbap, diagcab, diagpkg, chm, hlp, vsto, vsix, wsb, rdp, theme, themepack, deskthemepack, grp, cnt
  - scripts: bat, cmd, ps1, ps1xml, ps2, ps2xml, psc1, psc2, psd1, psm1, msh, msh1, msh2, mshxml, msh1xml, msh2xml, vb, vbs, vbe, js, jse, mjs, wsf, wsc, wsh, ws, hta, sct, jar, jnlp, sh, bash, zsh, csh, ksh, command, tool, py, pyw, pl, rb
  - shortcuts and shell locations: lnk, url, scf, shb, shs, website, library-ms, searchconnector-ms, settingcontent-ms, desktop, webloc, inetloc, fileloc
  - disk images: iso, img, vhd, vhdx, udf, dmg, sparseimage, sparsebundle
  - other systems' packages: app, pkg, mpkg, mobileconfig, terminal, workflow, scpt, deb, rpm, apk, appimage, run, xpi, crx
  - Office files with macros, add-ins, web queries, OneNote packages and databases: docm, dotm, xlsm, xltm, xlam, xll, xlsb, xlm, slk, iqy, pptm, potm, ppam, ppsm, sldm, one, onepkg, mdb, mde, accdb, accde, accdr, accdt, ade, adp, mda, mdw, mdt
  - active pages: html, htm, xhtml, shtml, svg, svgz, mhtml, mht, xml, xsl

  It also refuses the content types `text/html`, `application/xhtml+xml`, `image/svg+xml`, JavaScript, `application/x-msdownload` and XML, whatever the name says.
- **Composing:** `api.compose.open` opens a new message filled in, and `api.compose.reply` opens a reply to the open message with text to start from. The text is plain: a blank line starts a new paragraph, a single line break stays a line break
- **The message being written:** from 1.15, `api.composer` reads the text or selection of the message the user is writing and replaces it. It only works in the composer that handed the plugin its id (a click on one of the plugin's composer actions or a composer slot), leaves the signature and the quoted message alone, and each change is one undo step. `api.composer.attach` adds a file through the composer's usual checks. From 1.26, `api.composer.addFileLinks(composerId, links, service)` (`compose:write`) lists files on a file service at the end of the message, above a quoted original, each with a Download button. A link has a `name` and `url`, and optionally `size` in bytes, `until` and `note` (text in the sender's language) and `icon`; `service` gives the list a bar with the service's `name`, `color` and `logo`. Pictures are PNG `data:` URLs and go out as inline parts of the message
- **Proofreading:** from 1.20, `api.composer.registerChecker` makes the plugin a text checker: Bulwark sends it what users write while they type and draws its answers as underlines with a popup (see [text checkers](#text-checkers))
- **Calendar, tasks, contacts:** `api.calendar`, `api.tasks`, `api.contacts` and `api.addressBooks`. `api.tasks.list({ calendarIds })` reads only the named calendars, 1 to 100 ids as `api.calendar.listCalendars` names them. Without it every calendar the user can read is listed, which can be slow with many shared calendars
- **Deleting a task with undo:** from 1.23, `api.tasks.delete(id)` (`tasks:write`) resolves to `{ undoToken }`, and `api.tasks.undoDelete(undoToken)` (`tasks:write`) creates the task again as the server held it, with the same uid, and resolves to its new `{ id }`. The token works once, for 30 minutes, for that plugin and account only; an undo that fails keeps it for another try. `undoToken` is `null` when the task can't be put back as it was: a repeating task or one occurrence of it, a task in a calendar someone shared with the user, or a task of another connected login. It is also `null` when another plugin stopped the delete, and then the task is still there. On older webmails `tasks.delete` resolves to nothing
- **Opening a task:** `api.ui.openTask(taskId)` (`ui:tasks` or `tasks:read`, 20 a minute) opens one of the user's tasks in Bulwark's task editor and resolves to `true` when the editor opened. Up to 1.22.2 it works only while the calendar is on screen and has loaded the task, and resolves to `false` otherwise. From 1.23 it works from any page: the tab moves to the task view, and the task opens there once the view has loaded it. It resolves to `false` when the task view can't be opened (the user has tasks turned off) or doesn't have the task after 20 seconds
- **Search:** `api.search.run` (`email:read`) runs a mail search the way the user's own search runs, shown as a chip with the plugin's label. `api.search.clear()` (`email:read`) ends a search the plugin started: its chip goes, and filters the user added stay. It resolves `false` and changes nothing when the running search isn't the plugin's. From 1.22, `api.search.showMessages(emails, { label })` (`email:read`) shows messages the plugin found itself as the message list, under its chip: up to 200, each an id or `{ id, accountId }` for a shared or team account, in the order given. Messages the server doesn't have are left out. The user's own search, a filter or another folder replaces the list, and `api.search.clear()` ends it
- **Account data:** `api.templates`, `api.identities`, `api.vacation`, `api.user` and `api.sieve`
- **New sender addresses:** from 1.23, `api.identities.refresh()` (`identity:read`) reloads the user's sender addresses from the mail server, as opening Settings > Account > Addresses and signatures does. A plugin that has just added an address to the user's account on the server calls it, and the composer offers the new address right away instead of after the next reload. It resolves to the same list as `api.user.getIdentities()`, once the composer has it, and rejects with the reason when the server can't be asked. At most 10 calls a minute. On older webmails `api.identities.refresh` is missing
- **Keywords and labels:** read and set message keywords, and add or reorder the user's label definitions (see [below](#keywords-and-labels))
- **UI:** `api.ui` opens confirm, prompt and plugin dialogs (from 1.26, they close as if the user had closed them when another account becomes active), sets actions, calendar day labels and pages (with a count on a page's entry from 1.22.2), titles the plugin's sidebar section, offers files for download and opens external links in a new tab. From 1.22.2, a link whose origin is that of a sidebar app the admin set up inline opens in that app's pane instead, when the call comes from a user's click. From 1.20 `api.ui.openDialog({ fill: true })` opens a dialog as tall as the window allows, with the plugin's frame filling it, for a chat whose input stays at the bottom. With `anchor: 'trigger'` the dialog opens as a popover beside the control the user just clicked in Bulwark, such as a row action. From 1.22.2, `anchor: 'frame'` opens it beside the plugin's own frame that called `openDialog`, at its end side (the right, or the left in right-to-left languages) with the bottoms lined up, for a flyout from a button in `navigation-rail-bottom`. `anchor: { left, top, right, bottom }` opens it below that spot of the calling frame, given in the frame's own pixels and kept inside it, for a menu of a tile in `app-top-banner`. Pass a plain object: a `DOMRect` from `getBoundingClientRect()` loses its sides on the way to the host, so copy them into one. Without such a place, from the background frame for example, the dialog is centred as before
- **Side panel in other views:** from 1.20 the `app-side-panel` slot (`ui:side-panel`) shows next to Calendar, Contacts, Files and Settings. `api.ui.openPanel`, `closePanel` and `togglePanel` open and close it, as they do the composer's and the reader's panels. Its props name the view and what it shows, each part only with its read permission (`calendar:read`, `contacts:read`, `files:read`)
- **Notifications:** `api.toast` shows toasts; `api.notifications.show` shows a system notification (or a toast, when the user hasn't allowed them) that names the plugin and is listed in the notifications panel. A notification can carry a link, but only to a server the plugin already talks to. From 1.21.3 `api.ui.showNotice` (`ui:notices`) shows one of the plugin's frames in the toasts' stack until `api.ui.closeNotice` or the user closes it (see [Surfaces](/docs/extensions/plugins/places#surfaces))
- **Storage and settings:** `api.storage` keeps up to 1 MB per account, `api.plugin.settings` holds the user's settings and `api.config.get` the admin's non-secret configuration. `api.admin.getConfig` returns no secret fields either, also when the user is signed in to the admin console: secrets are for the [credential proxy](/docs/extensions/plugins/network#network-access) only. From 1.22, `api.storage.set(key, value, { sync: true })` keeps a key in the account's synced settings, so it reaches every browser of the account; later sets and removes of that key follow. Up to 16 KB per plugin; past that the call throws "Synced plugin storage is full". With settings sync on, the user's plugin settings and whether an admin's plugin is on follow the account too
- **The admin console:** from 1.23, a plugin with `admin:config` can lead the administrator to its settings, for example when a key only they can change was refused. Bulwark's admin is a separate sign-in, not a role of the mail user, so `api.admin.hasSession()` says whether this browser has an admin session open: `true` or `false`, never who signed in or since when, and `false` when the server can't say. At most 30 calls a minute. `api.admin.openConfigPage()` opens the plugin's own page in the admin console in a new tab, at its settings. It takes no arguments: the webmail builds the address from the plugin's id, so a plugin can't open another plugin's page, another admin page or another site. Without an admin session the admin console asks for its sign-in. Call it from a click; at most 6 calls a minute. A link to a plugin's page in the admin console can name a section, as `/admin/plugins/<id>#settings` does, and the page scrolls there once the plugin has loaded
- **Host:** `api.host.features` says which of Bulwark's own features are on: the External label and recipient warning, and from 1.20 `noThirdPartyTraffic`, so a plugin can turn an outside service off when the admin turned [third-party traffic](/docs/guides/organisation/third-party-traffic) off
- **Invitations, filters, batches and settings:** from 1.20 `api.calendar.respond` (`calendar:respond`) answers an invitation in the user's own mail the way the reader's banner does, so the server sends the reply to the organiser; it refuses invitations whose sender doesn't check out, events the user organises and mail of shared mailboxes. `api.calendar.deleteEvent` returns an undo token for a single event of the user's own calendars, for `api.calendar.undoDelete`. `api.filters.list` and `api.filters.create` (`filters:read`, `filters:write`) read and add rules of Settings > Filters; a plugin's rule can move, copy, mark read, star, tag or stop, never forward, redirect, reject or discard. `api.email.batch` (`email:write`) archives, moves, marks or tags up to 200 messages in one change with one undo. `api.app.describeSettings` (`settings:read`) and `api.app.setSettings` (`settings:change`) describe and change settings from an allow-list of about 150, never ones the admin locked; `senderFavicons` and `showAvatarsInJunk` may only be switched off. Each change returns an undo token that works once, for 30 minutes, for that plugin only
- **Files:** from 1.20 `api.files` reaches the user's [Files](/docs/features/files). With `files:read`, `find` searches the user's own drive and the drives shared with them by name, kind and date, `list` shows a folder, `getText` and `getImage` read a file the way the attachment calls do (30 a minute, stopping past 20 MB), and `attach` puts files into the open draft (`compose:write`) or a new one (`compose:open`) by blob, through the attachment checks and other plugins' `onBeforeAttachmentUpload`. With `files:write`, `saveAttachments`, `create` (text and Markdown files, up to 512 KB; replacing one keeps the old version in the Files trash), `createFolder`, `move` and `rename` change the user's own drive only, never a folder shared with others or a drive shared with the user, at most 20 changes a minute. The Files app's hooks run on every write. There is no call that deletes or shares a file, makes a public link or moves a file to another account
- **Rules for every plugin:** from 1.20 `api.vacation.set` refuses to switch the out-of-office reply on while it forwards mail, or while the webmail can't read whether it does; `api.vacation.get` says which (`forwardActive`). Batch moves and archives, a filter's move or copy, and file writes never go into a folder shared with other people; when the webmail can't read a folder's sharing, it refuses
- **Host feature flags for the newer calls:** from 1.20 `api.host.features` also says which of the calls above the webmail offers: `attachmentText`, `attachmentImages`, `threads` (`getThread` and `getThreadCount`), `listSelection`, `sidePanel`, `answerInvitation`, `filterRules` (the server has filters), `batchMail`, `changeSettings` and `files` (the server has Files and the admin left it on). `sidePanel`, `answerInvitation` and `changeSettings` are per plugin: `true` only once the plugin holds `ui:side-panel`, `calendar:respond` or `settings:change`, so a plugin turned on before an update added the permission sees `false` until the user turns it off and on. Bulwark 1.23 adds `mailQuery` (`api.email.query`), `listView` (`api.email.getListView`), `taskUndo` (`api.tasks.delete` returns an undo token and `api.tasks.undoDelete` is there), `openTaskAnywhere` (`api.ui.openTask` works from any page), `adminSession` (`api.admin.hasSession` and `api.admin.openConfigPage`) and `fileSearchResults` (the Files search bar asks `onProvideFileSearchResults`, so a plugin that offered its own file search elsewhere can leave it to the bar). 1.25 adds `microphone`, `camera`, `screenCapture` and `fullscreen`: what this plugin's own frames may use (see [Microphone, camera, screen and full screen](/docs/guides/plugins#microphone-camera-screen-and-full-screen)). Older webmails don't send these flags, so a plugin reads them as `=== true` and hides what isn't there. The [AI assistant](/docs/features/ai-assistant) works this way
- **Network:** `api.http`, `api.proxy` and `api.oauth` (see [Network access](/docs/extensions/plugins/network#network-access))
- **Encryption:** `api.crypto` and the raw blob and send methods, for privileged plugins only (see [Privileged tier](/docs/guides/plugins#privileged-tier))

## Text checkers

From 1.20 a plugin with `compose:check` can check what users write, as they write it: spelling, grammar, style. Bulwark sends it the text and draws its answers as underlines, with a popup of suggestions, a list in the row under the composer's subject, keyboard access and plain-text mode handled by the host. The [LanguageTool plugin](/docs/guides/organisation/proofreading) is built on it.

Register a checker once, from `activate`, in the background frame:

```js
export async function activate(api) {
  const checker = await api.composer.registerChecker({
    id: 'spell',                      // lowercase letters, digits, dashes
    label: 'My checker',              // shown in the popup and the status control
    kinds: ['spelling', 'grammar'],   // of spelling, grammar, style, other
    debounceMs: 800,                  // after typing stops; 300 to 5000
    languages: ['de-DE', 'en-GB'],    // optional: offered as writing languages
    warnBeforeSend: false,            // the host asks before sending with open issues
    async check(request) {
      // request: { composerId, revision, language, full, order, segments, objectReplacement }
      const annotations = [];
      for (const { id, text } of request.segments) {
        // ... find mistakes in text ...
        annotations.push({
          segmentId: id, offset: 9, length: 3, kind: 'grammar',
          message: 'Use the accusative here.', shortMessage: 'Case',
          replacements: ['den'], ruleId: 'DEM_DEN', ruleLabel: 'dem/den',
        });
      }
      return annotations;   // or { annotations, status: 'ok' | 'unavailable' | 'paused', message, retryAfterMs }
    },
    onAction({ composerId, annotation, action }) {
      // action: 'ignore' | 'dictionary' | 'disable-rule'; the host already hid the issue
    },
  });
  // Later: checker.update({ warnBeforeSend: true }), checker.recheck(), checker.dispose()
}
```

What the host sends:

- **`composerId`** is a name for the composer that only this checker gets. It is not the id the other `api.composer` calls take, so a checker can't reach the message through them.
- **Segments** are the paragraphs of what the user wrote, without the signature, the quoted message or code blocks. A hard line break is `\n`; a mention or inline image is one `\uFFFC` (`objectReplacement`), which a checker skips. Each character is one position in the editor, so offsets need no mapping.
- **Only what changed.** `order` lists every paragraph id in the message; `segments` carries the text of the paragraphs the checker hasn't seen yet. An id stands for one exact text, so cache answers by id. `full: true` means start over for this composer: the first request, after `recheck()`, and after the user changed the writing language.
- **Offsets** are UTF-16 code units into the segment text, as JavaScript strings count (LanguageTool counts the same way). An emoji outside the basic plane is 2.
- `language` is the user's writing language: `auto` or a language tag.

What the host does with the answer:

- It sends a long message in several requests of at most 20,000 characters of new text. It keeps at most 300 annotations per checker and composer and 5 replacements each, drops ranges outside their segment, over a line break or an inline object, or through the middle of a character, and checks that the text is still there before drawing.
- An answer for a paragraph the user changed in the meantime is dropped; answers for paragraphs that didn't change stay.
- One request per composer and checker at a time; edits made meanwhile go in the next one. Requests time out after 15 seconds. A checker that fails, times out or answers `status: 'unavailable'` shows "Checking unavailable" once and is asked again after 30 seconds of typing; `status: 'paused'` with `retryAfterMs` waits that long (for a rate-limited service). These don't count as plugin errors, so a server that is down doesn't turn the plugin off.
- Applying a replacement is the host's edit, made because the user clicked it: no `compose:write` needed, one undo step. A replacement must be text a user could type: no control, zero-width or bidi characters, no line breaks.

When the host sends nothing:

- Proofreading is off for the user, for that message, or locked off by the admin ([Users > Proofreading](/docs/guides/organisation/proofreading)). The admin can lock it per plugin id.
- The message is set to be signed or encrypted. A crypto plugin tells the host by publishing its Sign and Encrypt entries in the composer's Options menu with `protects: 'sign'` or `protects: 'encrypt'` (plugins with `crypto:full` or `email:raw-send` only). While a `crypto:full` plugin runs that publishes no such entries, or is still starting, nothing is checked anywhere. Text typed before the user ticked Sign or Encrypt may already have been checked.
- The composer opened less than a second ago, or the policy hasn't loaded from the server (or a copy of it the browser kept).
- No plugin can hold up the user turning proofreading off (`onBeforeSettingChange` isn't asked).

A checker that checks only when asked (an assistant's "Check spelling" button) needs only `compose:read`, not `compose:check`. It registers with `mode: 'on-demand'` and no `check`, gets the text with `api.composer.getCheckText(composerId, checkerId)` from a user action that handed it the composer id, and draws its results with `api.composer.setAnnotations(composerId, checkerId, request.revision, annotations)`.

## Mail queries and the list on screen

From 1.23, `api.email.query` is the mail search with what `api.email.search` lacks: the total, read state, stars, tags, a recipient in any field, a whole shared account, folders to leave out and a count mode. It needs `email:read`, and `api.host.features.mailQuery` says whether the webmail has it.

```js
const page = await api.email.query({
  from: 'carol@example.com',
  unread: true,
  after: '2026-01-01',
  excludeMailboxIds: [junkId, trashId],   // ids from api.mailboxes.list
  limit: 20,
});
// { emails: [...], total: 57, position: 0, hasMore: true }

const next = await api.email.query({ from: 'carol@example.com', unread: true, after: '2026-01-01', excludeMailboxIds: [junkId, trashId], limit: 20, position: 20 });
const { total } = await api.email.query({ keyword: '$label:invoices', countOnly: true });
```

Every condition given has to match. Without any, the newest mail is listed.

| Option | What it does |
| --- | --- |
| `text` | Words in the sender, the recipients, the subject or the body |
| `from` | Name or address of the sender |
| `to` | Name or address in To |
| `recipient` | Name or address in To, Cc or Bcc |
| `subject`, `body` | Words of the subject, words of the body |
| `after`, `before` | Received at or after, or before, this time: a date such as `2026-05-01` or an ISO 8601 date-time |
| `olderThan` | From the release after 1.26.4: received before the start of the day this long ago, in the user's time zone. `{ value: 3, unit: 'months' }`, with `days`, `weeks`, `months` or `years`. Not together with `after` or `before` |
| `hasAttachment` | `true` for mail with attachments, `false` for mail without |
| `unread` | `true` for unread mail only, `false` for read mail only |
| `flagged` | `true` for starred mail only, `false` for mail without a star |
| `keyword` | Only messages with this JMAP keyword, such as a tag's `$label:<id>` (the ids of `api.keywords.list`) |
| `mailboxId` | Only this folder, an id of `api.mailboxes.list` |
| `accountId` | Every folder of this shared or team account instead of the user's own. The id is the `accountId` of a message from there |
| `excludeMailboxIds` | Folders to leave out, such as Junk and Trash: at most 20 ids, and only without `mailboxId` |
| `limit` | Messages per page, 1 to 50. 20 when left out |
| `position` | Skip this many matches, to read the pages after the first |
| `oldestFirst` | `true` lists the oldest match first. The newest comes first otherwise |
| `countOnly` | `true` answers the total alone: `emails` is empty and no message reaches the plugin |

The text options take up to 500 characters and follow the search field's rules, so `"a phrase"` and `prefix*` work. An option the call doesn't know, a folder or account the user doesn't have, or `mailboxId` together with `excludeMailboxIds` is refused with an error.

The answer has four fields:

- `emails`: the page, each message with its id, conversation, folders, sender, recipients in To, subject, date, preview, keywords (`$seen` on read mail), attachment mark, size and the `accountId` it is in. No bodies: `api.email.get` reads one.
- `total`: how many messages match in all.
- `position`: where the first message of `emails` stands among the matches.
- `hasMore`: whether more matches follow this page.

A plugin can make 120 queries a minute.

`api.email.getListView()` returns the message list on screen (`email:read`, flag `listView`). It reads what the app has loaded and sends no request to the server.

| Field | What it holds |
| --- | --- |
| `view` | `folder`, `search`, `tag` (a tag's messages) or `unified` (the unified inbox of several accounts) |
| `folder` | The open folder as `{ id, name, role, accountId }`, with `accountId` only for a shared or team folder. `null` in a tag view and the unified inbox |
| `tag` | The tag whose messages are listed, as `{ id, label }` |
| `search` | The search or filter in effect, or `null`. Only the parts that are set: `text` (the words in the search field), `from`, `to`, `subject`, `body`, `after` and `before` (as `YYYY-MM-DD`), `unread`, `starred`, `hasAttachment`, `untagged`, `plugin` (the label of a plugin's own search), and always `allFolders` |
| `total` | How many messages the list has in all, as far as the app knows |
| `hasMore` | Whether more rows can be loaded below the ones the app has |
| `rows` | The first rows in the user's order, at most 40, in the same shape as `emails` above |
| `selection` | The ticked rows, at most 50 |
| `selectedTotal` | How many rows are ticked, also past the 50 in `selection` |
| `openEmailId` | The message open in the reader, or `null` |
| `ownAccountId` | The user's own account. A row with another `accountId` is shared or team mail |

Rows of another connected login are left out of `rows` and `selection`, because this login can't read them, but they count in `total`. A plugin can read the list 60 times a minute.

## Keywords and labels

Sandboxed plugins that bring in provider-side labels use the `api.keywords` and `api.jmap` keyword facades from `@plugin-host`. The comment on each call names the permission it needs:

```js
const api = require('@plugin-host');

const known = await api.keywords.list();                 // settings:read
const scan = await api.jmap.getKeywords();               // email:read
const providerLabel = scan.labels
  .find((label) => label.id.startsWith('$label:'));
if (providerLabel) {
  await api.keywords.add([{                              // settings:write
    id: providerLabel.id.slice('$label:'.length),
    label: providerLabel.name,
    // color is optional; Bulwark picks a palette colour when omitted
    visibility: 'show',
  }]);
}
const current = await api.keywords.list();               // settings:read
await api.keywords.reorder(current.map(({ id }) => id), { // settings:write
  caseSensitive: false, // default
});
const counts = await api.keywords.refreshCounts();        // email:read

// Complete replacement: keywords omitted here are removed from the message.
await api.jmap.setKeywords('email-id', {                 // email:write
  '$seen': true,
  '$label:provider-label-id': true,
});
await api.jmap.setKeyword('email-id', '$label:work');     // email:write
await api.jmap.removeKeyword('email-id', '$label:work');  // email:write
```

- `jmap.getKeywords()` is a narrow read-only facade, not a general JMAP request API. When the server advertises `https://bulwarkmail.com/ns/jmap/keywords`, it returns every cached keyword with exact total and unread counts and provider-label metadata, empty provider labels included. Without that capability it falls back to a bounded scan of message keywords. `keywords.discover()` keeps its original message-scan response for compatibility.
- `jmap.setKeywords()` replaces one message's complete keyword map through `Email/set`. Omitted keywords are removed, so use `jmap.setKeyword()` and `jmap.removeKeyword()` for incremental edits. The older `email.setKeyword()` and `email.removeKeyword()` names remain as aliases.
- From 1.26, the keyword calls leave `$draft`, `$junk`, `$notjunk` and `$phishing` alone: `setKeywords()` keeps them as they are on the message, and adding or removing one of them is refused.
- A label's `color` from `keywords.list()` is a palette key or, for a tag the user gave a custom colour, a `#rrggbb` code. `keywords.add()` and `keywords.update()` take palette keys only.
- `keywords.add()` is append-only and matches ids case-insensitively. It returns the added and skipped definitions and never overwrites the user's existing label name, colour, visibility or order.
- `keywords.reorder()` takes a complete permutation of the existing label ids and changes only their order. Missing, unknown or duplicate ids are rejected without changing settings. Matching is case-insensitive unless you pass `{ caseSensitive: true }`. Keyword discovery reports whether its bounded scan was complete.
