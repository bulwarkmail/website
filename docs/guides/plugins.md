---
title: Plugins
description: What plugins can add to Bulwark, and how admins install and control them.
order: 6
edition: full
editionNote: "Plugins and sidebar apps need the sandbox routes and the admin server, so the static export pins both off. Its built-in themes still work."
---

# Plugins

A plugin adds something to the interface that isn't in the box, such as an extra button on a calendar event, a panel down the side of the composer or a bridge to some service you already pay for. Each one ships as a ZIP bundle holding a manifest, optional settings and configuration schemas, translations and the frontend code itself.

This page is the overview for admins and plugin authors. Plugin authors start with [Writing plugins](/docs/extensions/plugins): host-drawn surfaces, frames, the UI kit, phones and tablets, actions, settings, lifecycle and permissions. The full reference, with every hook, surface, API method and the permission each one needs, is [Writing plugins for Bulwark](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md) in the plugins repository. Its tables are generated from the webmail source.

## Lifecycle

1. **Turn plugins on:** plugins are off for the whole instance until an admin turns them on in the admin console.
2. **Install:** an admin uploads a plugin ZIP from the admin console or installs it from the [extension marketplace](/docs/guides/marketplace). If the admin allows user uploads, users can also upload a plugin under Settings > Add-ons.
3. **Validate:** on upload, Bulwark checks the manifest, the file types and sizes in the ZIP, and refuses unknown permissions or a plugin that needs a newer webmail (`minAppVersion`). When the code contains `eval(`, `new Function(`, `document.cookie`, `document.write` or an `innerHTML` assignment, an admin upload or marketplace install is refused; a user's own upload installs with a warning.
4. **Consent or approval:** a plugin an admin installed is managed: users aren't asked to consent, and the admin can force it on for everyone or leave it for each user to turn on. A user upload shows the user a consent dialog with the plugin's permissions. When the admin requires approval (the default), a user's plugin only runs after the admin approved that exact package. The approval is pinned to a hash of the manifest and the code, so a changed package needs approving again.
5. **Configure:** each plugin has its own page under Settings > Add-ons, where users set its settings, see its connected accounts with **Disconnect**, and under **Details** its version, permissions, **Reset settings** and, for their own uploads, **Remove**. Admins set its admin configuration on the plugin's page in the admin console. Both forms are drawn from schemas in the manifest, with the rows and controls of the app's own settings (see [Settings and configuration](/docs/extensions/plugins/settings)).
6. **Run:** the enabled plugin loads in a sandboxed frame, registers its hooks, actions and slots, and talks to the app only through the host API. A plugin an admin installed loads only with a valid signature, and runs with the permissions and reach its signature names; see [Plugin signing](/docs/guides/plugin-signing).
7. **Update:** an update replaces the code and keeps the plugin's settings. A user's own plugin stays on: its frames reload with the new version, and the user is asked only for the permissions the new version adds, or again for web access when it reaches more hosts. If they don't allow them, the update is installed and the plugin stays off until they turn it on. With approval required, the new package waits for approval like the first one.
8. **Turn off:** a plugin the admin turns off, or one that reaches outside hosts while the no-third-party mode is on, stops for every user. What it stored and the accounts users connected for it stay, and turning it on again brings it back as each user left it. An open Bulwark stops it at its next policy refresh, at the latest after 15 minutes.
9. **Remove:** a user removing their own plugin gives it its `onUninstall` hook first, and a plugin they turned off starts once for it. Then Bulwark deletes what the plugin stored in the browser and in the account's synced settings, the accounts every login in that browser connected for it, and the approval request if no admin decided on it yet. An admin removing a plugin deletes its admin configuration and the accounts all users connected for it on the server at once. Each browser removes the plugin's own data the next time it opens Bulwark, and one that is open runs the plugin's `onUninstall` first. App passwords Bulwark made on a user's mail server for the plugin are revoked when that user next opens Bulwark. Keys and app passwords users made themselves on other services stay there; to keep users' data and accounts, turn the plugin off instead.
10. **Device wipe:** when Bulwark deletes all data from a device, because an admin asked for a wipe or the organisation asks for deletion after a forced sign-out, and no other account stays signed in there, it removes every plugin from that browser with its code, settings and data. Plugins an admin installed come back from the server at the next sign-in; plugins the user uploaded are gone. A wipe of one account of several removes that account's plugin data and leaves the plugins.

Filter rules a plugin wrote into a user's Sieve script keep running after the plugin is gone, unless the plugin removed them in `onUninstall`. Users see them in Settings > Filters as "Rules from" and the plugin's id, with "Added by a plugin that isn't installed here. They still run on your mail.", and can remove them there.

## Development workflow

Plugins can be developed with hot reload outside the registry:

- Set `PLUGIN_DEV_DIR=/path/to/plugins-src` to load every subfolder of that directory as a plugin.
- Bulwark bundles the plugin's `src/` entry point with **esbuild** on each request, so a browser reload picks up changes. No separate build step is needed.
- Dev plugins show up in the admin plugin list next to installed ones and are enabled the same way.
- Try a plugin in a production build before you release it. In `next dev` the plugin frames get `allow-same-origin` so the dev server can hydrate them, and things that work there can fail in the real sandbox.

The plugins repository has a build script that packages a plugin into its ZIP, a fake `api` for unit tests, Playwright helpers for end-to-end tests and a Docker setup with test services. `hello-world` is the smallest example. `plugin-template` is the one to copy: a sidebar section as rows the webmail draws, a command palette entry, one dialog drawn with the UI kit, change events instead of polling and `onUninstall`. `slot-showcase` fills every surface.

## How a plugin runs

Each plugin runs in an iframe with `sandbox="allow-scripts"` and nothing else. Its origin is opaque, so it has no cookies, no `localStorage` and no access to the webmail page. A hidden background frame runs the plugin's hooks and its `activate` function, and every place the plugin draws into gets a frame of its own. Everything else goes through the `api` object, and the host checks the plugin's permissions on every call.

The sandbox's Content Security Policy blocks direct network access, remote images, web fonts and form posts. A plugin reaches the network only through the host (see [Network access](#network-access)).

React and the plugin API come from the host. The host also copies its theme into each frame, so a plugin follows light, dark and custom themes and the user's language, including right-to-left layouts.

## The app's controls

From the release after 1.14.2, plugins draw their UI with the app's own components from `@plugin-host/ui`: buttons, text fields, selects, check boxes and switches, settings rows, tabs, lists, info bars, badges, alerts, side panels, detail rows and a change preview, among others. The sandbox provides them like React, so they add nothing to the bundle, match the app version they run in and take their colours from the theme. Kit 4, in Bulwark 1.24, adds menus, date and time fields, tag fields, colour swatches, a chat box, Markdown, skeletons and error states, and gives every part a 44 px touch target. The [UI kit](/docs/extensions/plugins/kit) page lists every part.

```js
import { Stack, Field, Input, DialogButtons } from '@plugin-host/ui';
```

Plugin dialogs opened with `api.ui.openDialog` look like the app's own dialogs. The host draws the title, the plugin's name, the close button and the footer, and the plugin declares the footer buttons with `DialogButtons`. From the release after 1.22.2 a dialog with its own frame (`slot`) gives the frame the focus once it has started, so a field the plugin focuses then gets what the user types, also when a keyboard shortcut opened the dialog. It doesn't when the user has already moved the focus in the dialog, or when another dialog is open on top.

## Surfaces

A plugin can show up in about 60 places. There are three kinds:

- **Frame:** the plugin renders a React component in its own sandboxed frame. Used for banners, panels, sections and pages.
- **Action:** the plugin declares buttons or menu entries as data with `api.ui.setActions`, and the host draws them in its own style. A click reaches the plugin's `onAction` hook. An action can carry a `badge`, a whole number the host shows as a count on the button, or after the label in a menu; `0` shows none. On a button surface, `pressed: true` or `false` draws the button as a toggle, with `aria-pressed`, for example while the plugin's filter runs. Where the button ends up in a menu (the phone header's, or a toolbar's overflow menu) it shows as a tick. Menu surfaces use `checked` instead. From 1.24, `primary: true` marks the plugin's main action on a surface: it comes first among the plugin's buttons and is the last of them to fold into More (the app's own buttons still stay longer). `static: true` says nothing of the plugin's own changes the action, so the host may draw it from the last start before the plugin is up; without it the host waits for the plugin for actions with `pressed`, `checked`, `badge` or `disabled`.
- **Data:** the plugin hands the host plain data to draw, such as labels and dots on calendar days. From 1.24 this covers notices above a message, sections of rows in the mail sidebar, rows in the message details, badges for keywords on list rows and buttons on events, drawn by the host without a frame (see [Host-drawn surfaces](/docs/extensions/plugins/surfaces)).

Plugin buttons that don't fit a toolbar go into that toolbar's own menu, as a section named after the plugin at its end: the top bar's ⋮, the reader's More, the selection bar's ⋮ and the composer's Options. On a phone, panels open over the whole screen and dialogs fill the screen or come up as sheets from the bottom. The [slot catalog](/docs/extensions/plugins/slots) lists every surface with its permission and what it becomes on a phone and a tablet, and [Slots on phones and tablets](/docs/extensions/plugins/phones-and-tablets) explains the phone forms. In short:

| Area | Surfaces | Permission |
| --- | --- | --- |
| App | `app-top-banner` | `ui:app-top-banner` |
| | `command-palette` | `ui:commands` |
| | `app-page` (own page with a navigation rail entry) | `ui:app-page` |
| | `plugin-dialog` | none (opened by the plugin) |
| | `side-panel` (a panel next to the mail and, from the release after 1.21.2, next to a plugin's pages; on phones a full-screen view from 1.24) | `ui:sidebar-widget` |
| | `app-side-panel` (a side panel next to Calendar, Contacts, Files and Settings, from 1.20) | `ui:side-panel` |
| | `plugin-notice` (a notice in the toasts' stack, from the release after 1.21.2) | `ui:notices` |
| Navigation | `navigation-rail-bottom` | `ui:navigation-rail` |
| | `sidebar-widget`, `sidebar-section`, `sidebar-section-actions`, `sidebar-rows` (data, from 1.24) | `ui:sidebar-widget` |
| | `top-bar-actions` | `ui:toolbar` |
| Message list | `message-list-header`, `message-list-empty`, `message-row-actions`, `message-bulk-actions`, `keyword-badges` (data, from 1.24) | `ui:message-list` |
| | `toolbar-actions` (deprecated) | `ui:toolbar` |
| | `context-menu-email` (deprecated) | `ui:context-menu` |
| | `search-results` (data) | `email:read` |
| Reader | `reader-header`, `reader-below-subject`, `email-banner`, `reader-above-quote`, `thread-summary`, `reader-notices` (data, from 1.24) | `ui:email-banner` |
| | `email-footer` | `ui:email-footer` |
| | `reader-actions` | `ui:toolbar` |
| | `email-detail-sidebar`, `email-details-section`, `email-details-rows` (data, from 1.24) | `ui:email-details` |
| | `attachment-menu`, `attachment-actions` (deprecated) | `email:read` |
| | `reader-selection-menu` (right-click on selected text) | `ui:context-menu` or `ui:toolbar` |
| Composer | `composer-toolbar-actions`, `composer-header-actions`, `composer-format-actions`, `composer-options-menu`, `composer-send-menu`, `composer-attach-menu`, `composer-selection-menu`, `composer-toolbar` (deprecated) | `ui:composer-toolbar` |
| | `composer-above-body`, `composer-below-body`, `composer-attachment-source` (deprecated) | `ui:composer-toolbar` or `ui:composer-sidebar` |
| | `composer-sidebar`, `composer-sidebar-right` | `ui:composer-sidebar` |
| Calendar | `calendar-event-actions`, `calendar-event-detail`, `calendar-event-form`, `calendar-day-header`, `mini-calendar-marks` | `ui:calendar-action` |
| Contacts | `contact-detail-section`, `contact-list-actions` | `ui:contacts` |
| | `contact-cryptokeys` | `ui:contact-cryptokeys` |
| Tasks | `task-detail-section`, `task-list-actions`, `calendar-task-view` | `ui:tasks` |
| Files | `file-actions`, `file-preview-section` | `ui:files` |
| | `file-search-results` (data, from the release after 1.22.2) | `files:read` |
| Settings | `settings-section`, `settings-page` | `ui:settings-section` |
| Admin | `admin-plugin-page` | `ui:admin-page` or `admin:config` |

`side-panel` is a plugin's own panel at the end of the mail view (the right, or the left in right-to-left languages), one per plugin; at most one is open, and this browser remembers which. `api.ui.setSidePanel({ title, icon, rail })` names it, and the button that opens it sits in a rail at the edge (in the **Full width** layout, in its side panel's rail); with `rail: false` there is no button, and the panel opens only when the plugin calls `api.ui.openPanel` or `togglePanel` (for instance from its own action or navigation rail entry). Up to 1.23 phones had no room for it and `openPanel` answered `null`. From 1.24 a phone opens it as a view over the whole screen, from an entry in the phone header's ⋮ menu or from `openPanel` right after the user acted on the plugin. From the release after 1.21.2 the same panel also shows next to a plugin's pages (`app-page`), which narrow by its width. It stays open from the mail to a page and back, but the plugin's frame starts anew on each switch. Users can drag the panel's inner edge to make it between 200 and 500 px wide; a double-click on the edge puts back the 300 px default, and this browser remembers the width.

A plugin's pages (`app-page`) are declared with `api.ui.setPages([{ id, title, icon }])`; each gets an entry in the navigation rail and the phone's tab bar, after the app's own, and `api.ui.openPage(id, path)` moves the tab there. From the release after 1.22.1 a page can carry a count, for example the missed calls on a "Calls" page: `badge`, a whole number, in its entry of `setPages`, and `api.ui.setPageBadge(id, count)` changes it without declaring the pages again (`null` or `0` removes it; declaring the pages again replaces their counts too). The host draws it like the mail's unread count, under the user's unread-count setting (a number, up to 99+, a dot, or nothing), and adds it to the entry's name for screen readers ("Calls, 2"). No permission beyond `ui:app-page`; on older webmails `setPageBadge` is missing and `badge` is ignored. From the release after 1.22.2, when the rail has no room for all its entries, the last ones go into a **More** entry at the end of its upper part. Its menu lists them with their counts, More shows a dot while one of them has a count, and it is marked as current while one of them is open. The order stays the same, so plugin pages, which come after the app's own, are among the first to move there. The phone's tab bar still scrolls.

From the release after 1.21.2 a plugin can show a notice, for something the user should see while they go on working, such as an incoming call. `api.ui.showNotice({ slot, extraProps, title, height })` draws the plugin's `plugin-notice` frame (or another of its frame slots that `slot` names) at the bottom end corner, in the same stack, width and look as the app's toasts, across the bottom on phones. The host draws a line over the frame with the plugin's name and a close button. A notice has no backdrop and the host never moves the focus, so the user can go on typing. Don't focus a field in the frame by script: if the frame takes the focus in the first 2 seconds, the host gives it back to where the user had it. The `title` is read out to screen readers with the plugin's name, not shown. Without `height` the frame takes its content's height, up to 400 px; with it (40 to 400 px) the frame has that height and the plugin's root fills it. On a short screen each notice gets less, so all notices up fit on the screen, and what doesn't fit scrolls. The frame gets `extraProps` and `noticeId`. It stays until `api.ui.closeNotice(id)`, the user's close button, or the frame that showed it goes, so a notice shown from the background stays while the plugin runs and closes when it is turned off. A plugin has at most three notices up: a fourth closes the oldest, and it can show 20 a minute. The notice's frame may open a dialog with `api.ui.openDialog`, which stands above it. Plugins ask for `ui:notices` as an optional permission, so older webmails still install them; there `api.ui.showNotice` is missing.

From 1.20 the side panel that sits next to the open message (`email-detail-sidebar`) has a sibling in the other views: `app-side-panel` shows next to Calendar, Contacts, Files and Settings, under a button at the end of each view's toolbar row. The plugin learns which view it is in and what the view shows (the open event, the open contact, the selected files and folder, or the settings page), each part only with the matching read permission. On phones, and in Settings below 1024 px, the panel button asks the plugin to open a dialog of its own; from 1.24 the host opens the panel as a full-screen view when the plugin opens none within 3 seconds or has no `onAction` hook. Plugins ask for `ui:side-panel` as an optional permission, so older webmails still install them.

The composer's buttons, Options menu and Send menu are actions, so plugin entries look like the app's own. Options entries can be check items, and a composer button can have a keyboard shortcut that works while the composer has focus. When the composer is too narrow for its buttons, plugin buttons move into the Options menu.

From the release after 1.22.1, `composer-format-actions` adds icon buttons to the composer's formatting toolbar, after its own buttons and drawn like them. The toolbar is folded away until the user opens it with **Formatting**, and the compose window of the **Full width** layout never shows it; while it is folded, they sit next to the Formatting button instead. A press keeps the selection in the text, and the click's `composerId` lets `api.composer.replaceSelection` insert at the caret. Not shown in plain-text mode, and action shortcuts aren't bound here.

A plugin's `settings-page`, or its `settings-section` when it has no page, gets an entry under Add-ons in Settings with the plugin's `name`. From the release after 1.22.2 the entry shows the name in the app's language when the plugin's `locales` have an entry under the name, the way `settingsSchema` labels are translated (see the [manifest](/docs/extensions/manifest)).

The plugin reference lists the props and click context each surface passes, with screenshots of every one.

## Hooks

Hooks let a plugin react to what happens in the app, and change or stop some of it. Observer hooks are told after the fact, such as when a message is opened. Intercept hooks can stop an action by returning `false`, and transform hooks return a changed value. Some examples:

- **`onBeforeEmailSend`:** check a message before it is sent, or stop the send (the composer, quick replies and plugin forwards; not [phishing reports](/docs/guides/organisation/phishing-reports), calendar invitations or read receipts). From 1.20 the message says where it comes from (`surface`, `mode`), carries what the user wrote without the quoted original (`authoredText`), the recipients outside the organisation of the sending account (`externalRecipients`), and per attachment its blob, whether it is inline, the type its first bytes say (`sniffedType`) and, for plugins with `email:blob-read`, the first megabyte of a text file (`textExcerpt`). A handler that throws or times out stops the send. While a force-enabled plugin that checks sends is loading, failed to start or was turned off after errors, Bulwark waits up to 8 seconds and then doesn't send at all; the message is built after that wait, so a check that was still starting gets all of it. A [classification label](/docs/guides/organisation/classification-labels) is added after every plugin, so a plugin can't change or drop it. A change a check makes to the message, such as through `api.compose`, is not part of the message being sent; change the outgoing message in `onTransformOutgoingEmail`. The subject is the exception (from 1.25): when the message says `canReplaceSubject: true`, the handler can return `{ subject }`, one line of plain text, and the message goes out with that subject, for example after the user confirmed a prefix. The draft keeps its own, and the other checks run again on the new one; a second change stops the send. Only plugins with `compose:write` see the flag, and only for mail from the composer, not for quick replies or plugin forwards. Without the flag, ask the user to change the subject and send again. The [Send checks](/docs/guides/organisation/send-checks) plugin is built on it. From the release after 1.25.1, when another plugin's `onTransformOutgoingEmail` changes the message, the check runs a second time on the changed message. A transform can't change the sending identity
- **`onComposeSend`** (`email:send`): send a message from the composer yourself, such as signed or encrypted, by returning `false`, or stop the send with `{ abort: true }`. While the handler runs, the message in the composer takes no edits: the plugin sends the message as it was handed over, and no edit gets lost behind its prompt
- **`onBeforeExternalLink`:** check, rewrite or stop a link before Bulwark opens it: in mail, the reader view, calendar events, contacts, notifications, the unsubscribe link and links other plugins open with `api.ui.openExternalUrl` (a plugin's own call doesn't come back to its own handler). From 1.20 the context carries the link's text (`text`). The link arrives as the browser parses it (`new URL(href).href`) and that exact string opens. A handler that throws or times out lets the link open, so a check that must hold a link returns `false` and opens it itself. The [link check](/docs/guides/organisation/link-check) is built on it
- **`onAvatarResolve`:** provide an avatar URL for a sender
- **`onSenderResolve`** (`email:render-takeover`, from the release after 1.21.3): show another sender than From for a message, in the message list and the reader, as `{ name, email }`. It is for display only: replies, contacts, blocking and the sender check keep From, and the reader shows From when you hover the sender. A forwarding service that rewrites From (SimpleLogin, Proton aliases) can show the original sender this way
- **`onBeforeComposeOpenToReply`** and its siblings - change a message before it fills the composer for a reply or forward
- **`onBeforeDraftAutoSave`:** change a draft before it is saved. Each attachment carries a `draftAttachmentId`; keep it on every attachment you return, including ones you rebuild
- **`onBeforeBlobUpload`:** divert an attachment to external storage before it reaches the server
- **`onRenderEmailBody`:** change how a message body is shown
- **`onEmailListItemRender`:** add badges to message rows
- **`onProvideSearchResults`:** add results to a mail search. They show above the message list, grouped per plugin. A click reaches `onAction` with the surface `search-results`, and an entry with `email: { id, accountId }` opens that message instead
- **`onProvideFileSearchResults`** (`files:read`, from the release after 1.22.2): add results to what is typed in the Files search bar, such as matches in the files' text. The handler is asked once typing pauses, with `{ query, folder: { id, path } }` for the open folder (not in the trash), and returns entries with `key`, `title`, `snippet` (`<mark>` around what matched, as for mail), and optionally `source` and `location` (one line, such as the file's folder). They show above the folder's list, one section per plugin and source, and the folder's names are filtered as before. A click reaches `onAction` with the surface `file-search-results`, the entry's `key` and the `query` and `folder`. An entry with `file: { id, accountId }` names a file node instead: when the drive on screen reads that account (its own, or one shared with the user for files), a click opens the file's folder and then the file, as a recent file opens. A node of any other account, or a bad id, goes to `onAction` as before. Leave out `accountId` for the drive's own files
- **`onSieveScriptGenerate`:** add a section to the server-side filter script next to the user's own rules. If the handler throws or runs out of time on a save, the section it wrote last stays
- **`onAction`**, **`onNotificationClick`**, **`onOAuthCallback`** - react to clicks on the plugin's actions and notifications, and complete its own OAuth flow

There are hooks for the message list, reading, writing, sending, organising, folders, search, attachments, new mail, calendar, contacts, tasks, files, settings, identities, filters, out of office, templates, sign-in, navigation, theme and language, notifications, the app lifecycle, layout, the keyboard and inbox tabs. The plugin reference lists them all.

## APIs

Beyond hooks, a plugin calls into the host through `api`, which `activate` receives and `require('@plugin-host')` returns. The main groups, each behind its own permission:

- **Mail:** `api.email`, `api.mailboxes` and `api.drafts` read, move and archive messages and save drafts; `api.jmap` handles keywords and blob uploads
- **Attachment text and images:** from 1.20, `api.email.getAttachmentText` (`email:blob-read`) returns the text of a message's attachment, read in the webmail: PDF (up to 50 pages), Word, Excel, PowerPoint, OpenDocument, text, CSV, HTML, calendar and contact files, at most 100,000 characters, with a status for files that are too big, encrypted, scanned or of a kind it can't read. `api.email.getAttachmentImage` (`email:blob-read`) returns an image attachment or inline image made smaller (1,568 px on the long edge by default, at most 1.5 MB) as base64, skips tracking pixels and tiny images, never fetches remote images, and adds a photo's date and place only when the plugin asks. Inline images in a message view now carry their `cid` and alt text. Both 30 calls a minute
- **Conversations:** from 1.20, `api.email.getThread` (`email:read`) returns every message of a message's conversation, oldest first, at most the newest 50, and `api.email.getThreadCount` (`email:read`) says how many messages it has without reading them. `api.email.search` takes a `position` to page through results
- **List selection:** from 1.20 the panel next to the open message (`email-detail-sidebar`) gets a `listSelection` prop with `email:read`: the messages ticked in the list when two or more are, at most 50 by id and account, and how many in all
- **Mail queries:** from the release after 1.22.2, `api.email.query(options)` (`email:read`) searches the mail and says how many messages match (see [Mail queries and the list on screen](#mail-queries-and-the-list-on-screen))
- **The list on screen:** from the release after 1.22.2, `api.email.getListView()` (`email:read`) returns the message list the user has in front of them: its folder, the search in effect, its first rows and the ticked rows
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
- **The message being written:** from the release after 1.14.2, `api.composer` reads the text or selection of the message the user is writing and replaces it. It only works in the composer that handed the plugin its id (a click on one of the plugin's composer actions or a composer slot), leaves the signature and the quoted message alone, and each change is one undo step. `api.composer.attach` adds a file through the composer's usual checks.
- **Proofreading:** from 1.20, `api.composer.registerChecker` makes the plugin a text checker: Bulwark sends it what users write while they type and draws its answers as underlines with a popup (see [text checkers](#text-checkers))
- **Calendar, tasks, contacts:** `api.calendar`, `api.tasks`, `api.contacts` and `api.addressBooks`. `api.tasks.list({ calendarIds })` reads only the named calendars, 1 to 100 ids as `api.calendar.listCalendars` names them. Without it every calendar the user can read is listed, which can be slow with many shared calendars
- **Deleting a task with undo:** from the release after 1.22.2, `api.tasks.delete(id)` (`tasks:write`) resolves to `{ undoToken }`, and `api.tasks.undoDelete(undoToken)` (`tasks:write`) creates the task again as the server held it, with the same uid, and resolves to its new `{ id }`. The token works once, for 30 minutes, for that plugin and account only; an undo that fails keeps it for another try. `undoToken` is `null` when the task can't be put back as it was: a repeating task or one occurrence of it, a task in a calendar someone shared with the user, or a task of another connected login. It is also `null` when another plugin stopped the delete, and then the task is still there. On older webmails `tasks.delete` resolves to nothing
- **Opening a task:** `api.ui.openTask(taskId)` (`ui:tasks` or `tasks:read`, 20 a minute) opens one of the user's tasks in Bulwark's task editor and resolves to `true` when the editor opened. Up to 1.22.2 it works only while the calendar is on screen and has loaded the task, and resolves to `false` otherwise. From the release after 1.22.2 it works from any page: the tab moves to the task view, and the task opens there once the view has loaded it. It resolves to `false` when the task view can't be opened (the user has tasks turned off) or doesn't have the task after 20 seconds
- **Search:** `api.search.run` (`email:read`) runs a mail search the way the user's own search runs, shown as a chip with the plugin's label. `api.search.clear()` (`email:read`) ends a search the plugin started: its chip goes, and filters the user added stay. It resolves `false` and changes nothing when the running search isn't the plugin's. From the release after 1.21.3, `api.search.showMessages(emails, { label })` (`email:read`) shows messages the plugin found itself as the message list, under its chip: up to 200, each an id or `{ id, accountId }` for a shared or team account, in the order given. Messages the server doesn't have are left out. The user's own search, a filter or another folder replaces the list, and `api.search.clear()` ends it
- **Account data:** `api.templates`, `api.identities`, `api.vacation`, `api.user` and `api.sieve`
- **New sender addresses:** from the release after 1.22.2, `api.identities.refresh()` (`identity:read`) reloads the user's sender addresses from the mail server, as opening Settings > Account > Addresses and signatures does. A plugin that has just added an address to the user's account on the server calls it, and the composer offers the new address right away instead of after the next reload. It resolves to the same list as `api.user.getIdentities()`, once the composer has it, and rejects with the reason when the server can't be asked. At most 10 calls a minute. On older webmails `api.identities.refresh` is missing
- **Keywords and labels:** read and set message keywords, and add or reorder the user's label definitions (see [below](#keywords-and-labels))
- **UI:** `api.ui` opens confirm, prompt and plugin dialogs, sets actions, calendar day labels and pages (with a count on a page's entry from the release after 1.22.1), titles the plugin's sidebar section, offers files for download and opens external links in a new tab. From the release after 1.22.1, a link whose origin is that of a sidebar app the admin set up inline opens in that app's pane instead, when the call comes from a user's click. From 1.20 `api.ui.openDialog({ fill: true })` opens a dialog as tall as the window allows, with the plugin's frame filling it, for a chat whose input stays at the bottom. With `anchor: 'trigger'` the dialog opens as a popover beside the control the user just clicked in Bulwark, such as a row action. From the release after 1.22.1, `anchor: 'frame'` opens it beside the plugin's own frame that called `openDialog`, at its end side (the right, or the left in right-to-left languages) with the bottoms lined up, for a flyout from a button in `navigation-rail-bottom`. `anchor: { left, top, right, bottom }` opens it below that spot of the calling frame, given in the frame's own pixels and kept inside it, for a menu of a tile in `app-top-banner`. Pass a plain object: a `DOMRect` from `getBoundingClientRect()` loses its sides on the way to the host, so copy them into one. Without such a place, from the background frame for example, the dialog is centred as before
- **Side panel in other views:** from 1.20 the `app-side-panel` slot (`ui:side-panel`) shows next to Calendar, Contacts, Files and Settings. `api.ui.openPanel`, `closePanel` and `togglePanel` open and close it, as they do the composer's and the reader's panels. Its props name the view and what it shows, each part only with its read permission (`calendar:read`, `contacts:read`, `files:read`)
- **Notifications:** `api.toast` shows toasts; `api.notifications.show` shows a system notification (or a toast, when the user hasn't allowed them) that names the plugin and is listed in the notifications panel. A notification can carry a link, but only to a server the plugin already talks to. From the release after 1.21.2 `api.ui.showNotice` (`ui:notices`) shows one of the plugin's frames in the toasts' stack until `api.ui.closeNotice` or the user closes it (see [Surfaces](#surfaces))
- **Storage and settings:** `api.storage` keeps up to 1 MB per account, `api.plugin.settings` holds the user's settings and `api.config.get` the admin's non-secret configuration. `api.admin.getConfig` returns no secret fields either, also when the user is signed in to the admin console: secrets are for the [credential proxy](#network-access) only. From the release after 1.21.3, `api.storage.set(key, value, { sync: true })` keeps a key in the account's synced settings, so it reaches every browser of the account; later sets and removes of that key follow. Up to 16 KB per plugin; past that the call throws "Synced plugin storage is full". With settings sync on, the user's plugin settings and whether an admin's plugin is on follow the account too
- **The admin console:** from the release after 1.22.2, a plugin with `admin:config` can lead the administrator to its settings, for example when a key only they can change was refused. Bulwark's admin is a separate sign-in, not a role of the mail user, so `api.admin.hasSession()` says whether this browser has an admin session open: `true` or `false`, never who signed in or since when, and `false` when the server can't say. At most 30 calls a minute. `api.admin.openConfigPage()` opens the plugin's own page in the admin console in a new tab, at its settings. It takes no arguments: the webmail builds the address from the plugin's id, so a plugin can't open another plugin's page, another admin page or another site. Without an admin session the admin console asks for its sign-in. Call it from a click; at most 6 calls a minute. A link to a plugin's page in the admin console can name a section, as `/admin/plugins/<id>#settings` does, and the page scrolls there once the plugin has loaded
- **Host:** `api.host.features` says which of Bulwark's own features are on: the External label and recipient warning, and from 1.20 `noThirdPartyTraffic`, so a plugin can turn an outside service off when the admin turned [third-party traffic](/docs/guides/organisation/third-party-traffic) off
- **Invitations, filters, batches and settings:** from 1.20 `api.calendar.respond` (`calendar:respond`) answers an invitation in the user's own mail the way the reader's banner does, so the server sends the reply to the organiser; it refuses invitations whose sender doesn't check out, events the user organises and mail of shared mailboxes. `api.calendar.deleteEvent` returns an undo token for a single event of the user's own calendars, for `api.calendar.undoDelete`. `api.filters.list` and `api.filters.create` (`filters:read`, `filters:write`) read and add rules of Settings > Filters; a plugin's rule can move, copy, mark read, star, tag or stop, never forward, redirect, reject or discard. `api.email.batch` (`email:write`) archives, moves, marks or tags up to 200 messages in one change with one undo. `api.app.describeSettings` (`settings:read`) and `api.app.setSettings` (`settings:change`) describe and change settings from an allow-list of about 150, never ones the admin locked; `senderFavicons` and `showAvatarsInJunk` may only be switched off. Each change returns an undo token that works once, for 30 minutes, for that plugin only
- **Files:** from 1.20 `api.files` reaches the user's [Files](/docs/features/files). With `files:read`, `find` searches the user's own drive and the drives shared with them by name, kind and date, `list` shows a folder, `getText` and `getImage` read a file the way the attachment calls do (30 a minute, stopping past 20 MB), and `attach` puts files into the open draft (`compose:write`) or a new one (`compose:open`) by blob, through the attachment checks and other plugins' `onBeforeAttachmentUpload`. With `files:write`, `saveAttachments`, `create` (text and Markdown files, up to 512 KB; replacing one keeps the old version in the Files trash), `createFolder`, `move` and `rename` change the user's own drive only, never a folder shared with others or a drive shared with the user, at most 20 changes a minute. The Files app's hooks run on every write. There is no call that deletes or shares a file, makes a public link or moves a file to another account
- **Rules for every plugin:** from 1.20 `api.vacation.set` refuses to switch the out-of-office reply on while it forwards mail, or while the webmail can't read whether it does; `api.vacation.get` says which (`forwardActive`). Batch moves and archives, a filter's move or copy, and file writes never go into a folder shared with other people; when the webmail can't read a folder's sharing, it refuses
- **Host feature flags for the newer calls:** from 1.20 `api.host.features` also says which of the calls above the webmail offers: `attachmentText`, `attachmentImages`, `threads` (`getThread` and `getThreadCount`), `listSelection`, `sidePanel`, `answerInvitation`, `filterRules` (the server has filters), `batchMail`, `changeSettings` and `files` (the server has Files and the admin left it on). `sidePanel`, `answerInvitation` and `changeSettings` are per plugin: `true` only once the plugin holds `ui:side-panel`, `calendar:respond` or `settings:change`, so a plugin turned on before an update added the permission sees `false` until the user turns it off and on. The release after 1.22.2 adds `mailQuery` (`api.email.query`), `listView` (`api.email.getListView`), `taskUndo` (`api.tasks.delete` returns an undo token and `api.tasks.undoDelete` is there), `openTaskAnywhere` (`api.ui.openTask` works from any page), `adminSession` (`api.admin.hasSession` and `api.admin.openConfigPage`) and `fileSearchResults` (the Files search bar asks `onProvideFileSearchResults`, so a plugin that offered its own file search elsewhere can leave it to the bar). 1.25 adds `microphone`, `camera`, `screenCapture` and `fullscreen`: what this plugin's own frames may use (see [Microphone, camera, screen and full screen](#microphone-camera-screen-and-full-screen)). Older webmails don't send these flags, so a plugin reads them as `=== true` and hides what isn't there. The [AI assistant](/docs/features/ai-assistant) works this way
- **Network:** `api.http`, `api.proxy` and `api.oauth` (see [Network access](#network-access))
- **Encryption:** `api.crypto` and the raw blob and send methods, for privileged plugins only (see [Privileged tier](#privileged-tier))

### Text checkers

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

- Proofreading is off for the user, for that message, or locked off by the admin ([Organisation > Proofreading](/docs/guides/organisation/proofreading)). The admin can lock it per plugin id.
- The message is set to be signed or encrypted. A crypto plugin tells the host by publishing its Sign and Encrypt entries in the composer's Options menu with `protects: 'sign'` or `protects: 'encrypt'` (plugins with `crypto:full` or `email:raw-send` only). While a `crypto:full` plugin runs that publishes no such entries, or is still starting, nothing is checked anywhere. Text typed before the user ticked Sign or Encrypt may already have been checked.
- The composer opened less than a second ago, or the policy hasn't loaded from the server (or a copy of it the browser kept).
- No plugin can hold up the user turning proofreading off (`onBeforeSettingChange` isn't asked).

A checker that checks only when asked (an assistant's "Check spelling" button) needs only `compose:read`, not `compose:check`. It registers with `mode: 'on-demand'` and no `check`, gets the text with `api.composer.getCheckText(composerId, checkerId)` from a user action that handed it the composer id, and draws its results with `api.composer.setAnnotations(composerId, checkerId, request.revision, annotations)`.

### Mail queries and the list on screen

From the release after 1.22.2, `api.email.query` is the mail search with what `api.email.search` lacks: the total, read state, stars, tags, a recipient in any field, a whole shared account, folders to leave out and a count mode. It needs `email:read`, and `api.host.features.mailQuery` says whether the webmail has it.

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

### Keywords and labels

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
- From the release after 1.25.1, the keyword calls leave `$draft`, `$junk`, `$notjunk` and `$phishing` alone: `setKeywords()` keeps them as they are on the message, and adding or removing one of them is refused.
- A label's `color` from `keywords.list()` is a palette key or, for a tag the user gave a custom colour, a `#rrggbb` code. `keywords.add()` and `keywords.update()` take palette keys only.
- `keywords.add()` is append-only and matches ids case-insensitively. It returns the added and skipped definitions and never overwrites the user's existing label name, colour, visibility or order.
- `keywords.reorder()` takes a complete permutation of the existing label ids and changes only their order. Missing, unknown or duplicate ids are rejected without changing settings. Matching is case-insensitive unless you pass `{ caseSensitive: true }`. Keyword discovery reports whether its bounded scan was complete.

## Network access

A plugin frame can't make requests of its own. It has three ways out, each declared in the manifest:

- **`api.http.fetch`** (`http:fetch`) - requests to the origins listed in `httpOrigins`, sent from the browser without cookies. The other site has to allow the webmail's origin through CORS. The URL is checked again after redirects. `api.http.eventSource` subscribes to Server-Sent Events from the same origins, for a plugin that should hear of something the moment it happens instead of asking again and again (see [Server-Sent Events](#server-sent-events)).
- **`api.http.post`** (`http:post`) - requests to the `/api/` paths listed in `apiPostPaths`, with the user's login, such as a sidecar service you run beside the webmail. From the release after 1.25.1, none of the webmail's own routes is reachable except `/api/translate`, whatever the manifest says. `/api/translate` is still open to a plugin that lists it in `apiPostPaths`, but deprecated: from 1.24 a plugin translates with `api.translate` and the `translate` permission (see [Translation](/docs/extensions/plugins/host-api#translation)). For anything else, post to your plugin's own sidecar routes.
- **`api.proxy.fetch`** (`http:proxy`) - requests through Bulwark's server with an account or API key declared under `credentials`. The secret stays on the server and is only sent to the credential's own origin, and the plugin never sees it. A user-scope credential is an account each user connects in a dialog the host draws; an admin-scope credential is a `secret` field in the plugin's admin configuration. The proxy supports streaming, upload progress and WebDAV methods, and has per-user rate limits.

From the release after 1.25.1, the webmail's server has to reach the mail server, which confirms the user's sign-in before the proxy makes a request.

The proxy only reaches public addresses. To let plugins reach a server on your own network, such as a Nextcloud on the LAN, list its origin in `PLUGIN_PROXY_PRIVATE_ORIGINS` (comma separated, for example `http://nextcloud.lan:8080`). Those origins may also be plain http.

The plugin's page in Settings > Add-ons lists the accounts a user connected for it, with **Disconnect**. From 1.24 the plugin hears it first: its `onDisconnect({ credentialId })` hook (`http:proxy`) runs for up to 5 seconds while the proxy still reaches the service with that account, so the plugin can revoke the token or app password it made there; then the account is deleted whatever the plugin did. The hook isn't called when the plugin disconnects an account itself with `api.proxy.disconnect`, nor on removal, where `onUninstall` is the place. A plugin whose user pasted a key they made themselves says that the key stays on the service instead of revoking it.

Files a plugin moves between a service and mail go through the browser: it reads the file into its frame and uploads it again. The proxy keeps at most 24 MB of one answer in memory and the mail server takes attachments up to 25 MB, so the official plugins refuse larger files with a message that names the file and what to do instead.

### Revoking when an administrator removes the plugin

When an administrator removes a plugin, every account users connected for it is deleted on Bulwark's server at once. `onUninstall` runs later, in each user's browser, and has no account left to revoke with. From 1.24 a user-scope credential can say how the server revokes it first:

```json
"credentials": {
  "nextcloud": {
    "label": "Nextcloud",
    "scope": "user",
    "inject": { "type": "basic" },
    "revoke": { "method": "DELETE", "path": "/ocs/v2.php/core/apppassword", "headers": { "OCS-APIRequest": "true" } }
  }
}
```

- The server sends one request per connected account, to that account's own server, with that account's secret added the way `inject` says. Redirects aren't followed.
- `method` is `DELETE` or `POST`. `path` starts with `/` and has no query, no `..` and no `//`. Up to 4 plain headers; `Authorization`, `Cookie` and the credential's own header can't be set.
- Each request has 5 seconds and all of them together 20 seconds. An account whose server doesn't answer stays valid there, and the removal goes on. The Remove dialog tells the administrator what stays valid.
- `revoke` needs `"scope": "user"` and an `inject` that sends a secret. It can't go with `appPassword`: those are deleted on the mail server anyway.

### App passwords for the mail account

From the release after 1.21.3, a plugin that works with the user's own Stalwart account, for example to read their calendars, doesn't need the user to make an app password and type it in. Its user-scope credential lists the Stalwart permissions it needs under `appPassword`:

```json
"credentials": {
  "stalwart": {
    "label": "Stalwart",
    "scope": "user",
    "inject": { "type": "basic" },
    "appPassword": { "permissions": ["jmapCalendarGet", "jmapCalendarEventGet", "jmapCalendarEventQuery", "jmapPrincipalGetAvailability"] }
  }
}
```

When the plugin calls `api.proxy.connect("stalwart")`, the dialog has no fields. It names the app password ("Plugin: " and the plugin's name) and lists what it can do, such as "read your calendars" or "send mail in your name". When the user connects, Bulwark's server makes the app password on the mail server the user is signed in to, with sign-in and the listed permissions and nothing else, and keeps it with the user's login name. The plugin never sees it. The user finds it under Settings > Security and can delete it there.

- `appPassword` needs `"scope": "user"` and `"inject": { "type": "basic" }`. The credential's origin is always the mail server the user is signed in to; a manifest that fixes another `origin` is refused.
- The permissions are limited to the user's own data: names starting with `jmap`, `dav`, `imap`, `pop3` or `sieve`, plus `authenticateWithAlias`, `emailSend`, `calendarAlarmsSend` and `calendarSchedulingSend`, at most 128. A manifest that lists anything else is refused. That includes server administration (`sys…`), `impersonate`, and the account management permissions `jmapPrincipalCreate`, `jmapPrincipalUpdate` and `jmapPrincipalDestroy`, although they start with `jmap`.
- Bulwark reads the app password back and deletes it again unless Stalwart limited it to the listed permissions, so a server that ignores the list never hands a plugin the account's full rights.
- Connecting again makes a new app password and deletes the old one. Disconnecting, from the plugin or in Settings > Add-ons, deletes it on the mail server.
- Each connected plugin uses one of the account's app passwords, and they count against Stalwart's limit on app passwords per account. A user at the limit sees Stalwart's error in the dialog and has to delete an app password under Settings > Security first.
- It needs Stalwart features on (`STALWART_FEATURES`), and it is refused in a support session opened through impersonation.
- Bulwark's server must reach Stalwart over https at a public address. When it reaches Stalwart on your own network instead, such as `http://stalwart:8080` in Docker Compose, list that origin in `PLUGIN_PROXY_PRIVATE_ORIGINS`. Otherwise an http address gets "The mail server must be reached over https" in the dialog, and the plugin's requests to a private https address are refused.

### Server-Sent Events

`api.http.eventSource(url, init)` subscribes to a `text/event-stream` from one of the plugin's `httpOrigins`. The webmail holds the connection in the user's browser and hands the plugin each event as it arrives:

```js
const source = await api.http.eventSource('https://crm.example.com/calls/stream', {
  headers: { Authorization: `Bearer ${token}` },
  onEvent: ({ type, data, lastEventId }) => { /* type is "message" unless the server names one */ },
  onOpen: () => { /* connected, also after each reconnect */ },
  onError: ({ message, status, closed }) => { /* closed: true means the webmail gave up */ },
});
// later
source.close();
```

- The call is refused for the same addresses as `api.http.fetch`: only `https`, only the origins in `httpOrigins`, checked again after redirects. The request carries the plugin's `headers` and no cookies. The webmail sets `Accept` and `Last-Event-ID` itself, and leaves those two, `Cookie` and `X-JMAP-Username` out of the plugin's `headers`. So the server has to allow the webmail's origin and the plugin's headers through CORS. If it sends event ids, it also has to allow the `Last-Event-ID` header, which the webmail sends when it reconnects.
- The webmail reconnects by itself when the connection drops, when the server ends the stream, and after a 429 or 5xx answer. It waits three seconds, or the time the server names with `retry:` (at least one second, at most a minute), and longer after each failed attempt in a row, up to a minute. `onError` is called with `closed: false` each time. A request the browser refuses for CORS looks like a dropped connection, so the webmail keeps trying it too.
- Any other answer ends the subscription: `onError` is called with `closed: true` and the `status`. So does an answer that isn't a `text/event-stream`, a redirect to an origin outside `httpOrigins` and an event larger than the limit below. A plugin whose token ran out (401) fetches a new one and subscribes again.
- The connection is closed when the plugin calls `close()`, when the frame that subscribed is removed and when the plugin is turned off. It is also closed, with `closed: true`, when an admin turns [third-party traffic](/docs/guides/organisation/third-party-traffic) off while it is open. Subscribe from the background script (`activate`) for a connection that lasts as long as the plugin runs. Each browser tab holds its own connection.
- A plugin can hold four subscriptions at once in each tab, and a single event can be about 1 MB of text.
- Serve the stream over HTTP/2. Over HTTP/1.1 a browser opens only about six connections to one host across all its tabs, and each open stream keeps one, so a few tabs can leave no connection for the plugin's other requests to that host.

Never put a secret in a plugin's user settings or `api.storage`. Both are kept unencrypted in the browser. Use a credential instead.

## `frameOrigins` and CSP

Plugins that embed external UIs (e.g., a Jitsi room, a video player) declare allowed embed origins in their manifest:

```json
{
  "id": "my-plugin",
  "version": "1.0.0",
  "frameOrigins": ["https://meet.example.com", "https://*.video.example.com"]
}
```

Entries are https origins, optionally with a port or one level of `*.` subdomain wildcard, with no path and no IP address. Invalid entries are dropped with a warning. The proxy reads the union of `frameOrigins` from all enabled plugins and merges it into the host CSP `frame-src` at runtime, so the host CSP doesn't have to know about specific embed providers. From the release after 1.25.1, a sandboxed plugin's own frames show only the origins that plugin lists. Scripts don't run in a frame it nests inside its frame, and `import()` of an outside address fails. `httpOrigins` takes the same format.

## Permissions

Plugins declare the permissions they need in the manifest. An admin sees that list before enabling anything, and a user sees it in the consent dialog, with high-risk permissions listed first and marked. Without a permission, an API call is refused, a hook isn't registered, a surface isn't drawn, and props or click context that need the permission are left out.

Every permission, and what each surface and API call needs, is listed under [Permissions](/docs/extensions/plugins/permissions) in the plugin guide. `ui:observe` and `app:lifecycle` are granted to every plugin. A manifest can also list `optionalPermissions`, which a webmail grants when it knows them and leaves out otherwise, so a plugin with newer permissions still installs on older webmails.

The consent dialog marks these as high risk: `email:read` (it covers every message in the account, not only the open one), `email:send`, `email:forward`, `identity:write`, `filters:write`, `vacation:write`, `compose:check`, `http:fetch`, `http:post`, `http:proxy`, `links:check` (sees every link the user opens), from 1.24 `translate` (sends the text of messages to the server's translation service), `keystore`, `media:microphone`, `media:camera` and `media:screen` (from 1.25), and the permissions below.

| Permission              | What it grants                                                    |
| ----------------------- | ----------------------------------------------------------------- |
| `crypto:full`           | Same-origin execution with full access, including private keys. Privileged tier only |
| `email:raw-send`        | Send complete messages the plugin built itself, such as signed or encrypted ones |
| `email:blob-read`       | Read attachments and the full source of messages the user acts on, and files the user attaches |
| `email:blob-write`      | Upload files and replace an attachment before the message is sent |
| `email:render-takeover` | Replace the shown text of opened messages and of the message list, for example with decrypted content |
| `calendar:respond`      | Answer calendar invitations; the answer goes to the organiser by email (from 1.20) |
| `settings:change`       | Change how the app looks and works, such as the theme or the time format; settings the organisation set stay as they are (from 1.20) |

### Privileged tier

The privileged tier exists for end-to-end encryption plugins that must run WebCrypto and IndexedDB in their own frame. Plugins that use the microphone, the camera or the screen need it too. A plugin asks for it with `"tier": "privileged"` and the `crypto:full` permission, and gets it only when an admin installed it. The bundle is signed at install time and checked on every download, and the signature names the tier ([Plugin signing](/docs/guides/plugin-signing)). A user upload is never privileged, and a privileged request that fails a check is refused, not downgraded.

The privileged frame is same-origin with the webmail, which amounts to full access. With [`PLUGIN_FRAME_SUBDOMAIN`](/docs/getting-started/configuration/environment-reference#plugin_frame_subdomain) it loads from a subdomain of its own instead, which keeps it and the webmail's page out of each other; privileged plugins still share that subdomain among themselves. Only install audited code this way. The directory accepts the privileged tier for end-to-end encryption, and for plugins that can't work without the [microphone, the camera or the screen](#microphone-camera-screen-and-full-screen). Say in the submission what the plugin needs it for: each one is reviewed by hand, and a privileged plugin without such a reason is rejected.

### Microphone, camera, screen and full screen

Four permissions let a plugin's own frames use what the browser keeps from them otherwise (from 1.25):

| Permission | What the frame may do | Flag in `api.host.features` |
| --- | --- | --- |
| `media:microphone` | Listen and record through the microphone (`getUserMedia`) | `microphone` |
| `media:camera` | See and record through the camera (`getUserMedia`) | `camera` |
| `media:screen` | Share a screen, window or tab the user picks (`getDisplayMedia`) | `screenCapture` |
| `ui:fullscreen` | Show its own frame full screen (`requestFullscreen`) | `fullscreen` |

- **Tier:** the three `media:` permissions need the privileged tier. An untrusted plugin that lists one in `permissions` is refused at install; in `optionalPermissions` it is left out with a warning. `ui:fullscreen` works in every tier.
- **Consent:** the user is asked for the `media:` permissions even when an admin installed the plugin, as for `keystore`. The browser may ask as well, and refuse. Under **What you allowed** on the plugin's page in Settings the user can take each one back or allow it again; the plugin restarts then.
- **Flags:** a flag is `true` once the plugin's frames have the feature, and missing otherwise. Put the permissions in `optionalPermissions` and check the flag before showing a button.
- **Desktop app:** none of the four is available there, so the flags are missing.
- **After an install:** a page that was open before the admin installed the plugin has to be reloaded before the microphone or the camera works.

<div class="bw-note"><b>Note.</b> Set <code>PLUGIN_FRAME_SUBDOMAIN</code> when you install a plugin with a <code>media:</code> permission. Without it the plugin runs on the webmail's own address and can reach into other plugins' frames there, and use what the user allowed them.</div>

## Admin console

<img class="theme-light-only" src="/screenshots/light-admin-plugins.webp" alt="The Plugins section of the admin console" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-plugins.webp" alt="The Plugins section of the admin console" width="5120" height="2880" />

The Plugins and Themes pages of the admin console give you:

- **Listing:** installed plugins, each with its own page for availability, permissions, configuration and earlier versions to roll back to
- **Signatures:** plugins browsers refuse, with what their signature files show and **Sign as installed** ([Plugin signing](/docs/guides/plugin-signing))
- **Instance switches:** turn plugins on for the instance, allow or block user uploads, and require approval for user uploads
- **Approvals:** review and approve the plugin packages users uploaded
- **Forced enable / disable:** lock plugins on or off for all users
- **Plugin configuration:** each plugin's admin settings under **Settings** on its page, drawn from its `configSchema` in groups, with fields that show only when another field needs them, a check on each value that says what to fix, and **Save**. Secrets for admin-scope credentials stay on the server. A plugin can add its own admin page below
- **Audit log:** every plugin enable, disable and config change is recorded

## Themes

Themes use the same delivery pipeline as plugins:

- Uploaded as ZIP bundles
- Forced enable / disable per theme
- Admin locks to prevent users from overriding the chosen theme

## Official plugins

The [plugins repository](https://github.com/bulwarkmail/plugins) holds the official plugins. Most of them are in the [marketplace](/docs/guides/marketplace); the team inbox plugin isn't yet, so an admin installs it by uploading its ZIP. Among them:

- **Nextcloud:** attach files from Nextcloud, send large files as share links, save attachments and messages there, and add a Talk meeting to an event. **Disconnect** in Settings deletes the chunks of uploads that never finished and revokes the plugin's app password in Nextcloud, and so does removing the plugin
- **Paperless-ngx:** send attachments and messages to Paperless and attach documents from it. **From Paperless** in the composer's Attach menu opens the document browser; **Attach** adds the picked documents to the message you are writing. Paperless has one API token per user, which other apps may use too, so **Disconnect** leaves it valid in Paperless and says so
- **Immich:** **From Immich** in the composer's Attach menu picks photos and videos from your library, by search or album, and **Save to Immich** in an attachment's menu uploads a photo or video you received. The plugin never changes or deletes anything in Immich
- **Papra:** **From Papra** in the composer's Attach menu picks documents, with Papra's search and your organizations, and **Save to Papra** saves an attachment, or the whole message as an `.eml` file, to Papra
- **Email to task:** turn a message into a task in Bulwark, Vikunja, Todoist or a CalDAV task list
- **AI Assistant:** a chat next to your mail, calendar, contacts and files that writes, summarises, looks things up and does small tasks, with an OpenAI-compatible service or Anthropic (see [AI assistant](/docs/features/ai-assistant))
- **S/MIME:** sign, encrypt, verify and decrypt messages (privileged tier)
- **Jitsi Meet:** add a meeting link to calendar events
- **Translate:** offers a translation above mail in another language and shows it in the message's place, through your own LibreTranslate (see [Translation](/docs/getting-started/configuration/environment-reference#translation_provider)). Without one, users see that translation isn't set up
- **Package tracking**, **Birthday reminders**, **Calendar agenda**, **Time zone helper**, **Quick notes**
- **External link warning**, **Reply-all guardrail**, **Spam score**, **Impersonation notice**
- **Gravatar** and **Libravatar** avatars (the Libravatar entry in the marketplace is a community upload, not the repository's plugin)

For Immich and Papra, each user connects their own account with an API key in Settings > Add-ons > Immich or Settings > Add-ons > Papra, or the first time they use one of the plugin's entries. The key goes into Bulwark's own Connect dialog and stays on the webmail server. **Disconnect** there removes it from Bulwark only; the key stays in Immich or Papra, and the plugin says so. The admin can enter the server URL in the plugin's settings so users don't have to type it. A server on a private address (a LAN IP, a `.lan` or Docker host name) has to be listed in [`PLUGIN_PROXY_PRIVATE_ORIGINS`](/docs/getting-started/configuration/environment-reference#plugin_proxy_private_origins). A key limited to what the plugin needs takes these permissions:

| Plugin | API key permissions |
| --- | --- |
| Immich | `user.read`, `album.read`, `asset.read`, `asset.view`, `asset.download`, and `asset.upload` for Save to Immich |
| Papra | `organizations:read`, `documents:read`, and `documents:create` for Save to Papra |

The **External mail warning** plugin is retired: Bulwark labels mail from outside the organisation and confirms external recipients itself, see [External mail](/docs/guides/organisation/external-mail).

## Security summary

- Plugins run in a sandboxed frame with an opaque origin. They can't read the webmail's cookies, storage or page, the user's password or the JMAP session.
- The host checks permissions on every call, and the user or admin sees every permission before a plugin runs.
- A plugin an admin installed runs only with a valid signature over its code, tier, permissions and reach, checked in every browser at every start.
- Plugins are off until an admin turns them on, and user uploads need admin approval by default, pinned to the exact package.
- Network access goes only to declared origins, declared webmail routes and declared credentials. Secrets for credentials stay on the server.
- HTML a plugin hands the host (message bodies, signatures, templates, compose bodies) is sanitised, and links open in a new tab only.
- `frameOrigins` are validated and merged into the CSP `frame-src`.
- Only a signed-in admin can use the admin controls.

## Marketplace

To browse and install from a curated directory, see the [extension marketplace](/docs/guides/marketplace) guide.
