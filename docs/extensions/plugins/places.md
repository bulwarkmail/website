---
title: Where a plugin can show up
description: "Every place a plugin can draw into or add a button to, with the permission for each."
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Where a plugin can show up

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
| | `side-panel` (a panel next to the mail and, from 1.21.3, next to a plugin's pages; on phones a full-screen view from 1.24) | `ui:sidebar-widget` |
| | `app-side-panel` (a side panel next to Calendar, Contacts, Files and Settings, from 1.20) | `ui:side-panel` |
| | `plugin-notice` (a notice in the toasts' stack, from 1.21.3) | `ui:notices` |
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
| | `file-search-results` (data, from 1.23) | `files:read` |
| Settings | `settings-section`, `settings-page` | `ui:settings-section` |
| Admin | `admin-plugin-page` | `ui:admin-page` or `admin:config` |

`side-panel` is a plugin's own panel at the end of the mail view (the right, or the left in right-to-left languages), one per plugin; at most one is open, and this browser remembers which. `api.ui.setSidePanel({ title, icon, rail })` names it, and the button that opens it sits in a rail at the edge (in the **Full width** layout, in its side panel's rail); with `rail: false` there is no button, and the panel opens only when the plugin calls `api.ui.openPanel` or `togglePanel` (for instance from its own action or navigation rail entry). Up to 1.23 phones had no room for it and `openPanel` answered `null`. From 1.24 a phone opens it as a view over the whole screen, from an entry in the phone header's ⋮ menu or from `openPanel` right after the user acted on the plugin. From 1.21.3 the same panel also shows next to a plugin's pages (`app-page`), which narrow by its width. It stays open from the mail to a page and back, but the plugin's frame starts anew on each switch. Users can drag the panel's inner edge to make it between 200 and 500 px wide; a double-click on the edge puts back the 300 px default, and this browser remembers the width.

A plugin's pages (`app-page`) are declared with `api.ui.setPages([{ id, title, icon }])`; each gets an entry in the navigation rail and the phone's tab bar, after the app's own, and `api.ui.openPage(id, path)` moves the tab there. From the release after 1.26.4 `api.ui.closePage(id)` closes that page in the Tabs layout, for a page that has done its work, such as a loader or one step of a wizard. It closes only pages this plugin registered with `setPages`, keeps a tab with unsaved changes, and does nothing when the page isn't open or the Tabs layout is off. From 1.22.2 a page can carry a count, for example the missed calls on a "Calls" page: `badge`, a whole number, in its entry of `setPages`, and `api.ui.setPageBadge(id, count)` changes it without declaring the pages again (`null` or `0` removes it; declaring the pages again replaces their counts too). The host draws it like the mail's unread count, under the user's unread-count setting (a number, up to 99+, a dot, or nothing), and adds it to the entry's name for screen readers ("Calls, 2"). No permission beyond `ui:app-page`; on older webmails `setPageBadge` is missing and `badge` is ignored. From 1.23, when the rail has no room for all its entries, the last ones go into a **More** entry at the end of its upper part. Its menu lists them with their counts, More shows a dot while one of them has a count, and it is marked as current while one of them is open. The order stays the same, so plugin pages, which come after the app's own, are among the first to move there. The phone's tab bar still scrolls.

From 1.21.3 a plugin can show a notice, for something the user should see while they go on working, such as an incoming call. `api.ui.showNotice({ slot, extraProps, title, height })` draws the plugin's `plugin-notice` frame (or another of its frame slots that `slot` names) at the bottom end corner, in the same stack, width and look as the app's toasts, across the bottom on phones. The host draws a line over the frame with the plugin's name and a close button. A notice has no backdrop and the host never moves the focus, so the user can go on typing. Don't focus a field in the frame by script: if the frame takes the focus in the first 2 seconds, the host gives it back to where the user had it. The `title` is read out to screen readers with the plugin's name, not shown. Without `height` the frame takes its content's height, up to 400 px; with it (40 to 400 px) the frame has that height and the plugin's root fills it. On a short screen each notice gets less, so all notices up fit on the screen, and what doesn't fit scrolls. The frame gets `extraProps` and `noticeId`. It stays until `api.ui.closeNotice(id)`, the user's close button, or the frame that showed it goes, so a notice shown from the background stays while the plugin runs and closes when it is turned off. A plugin has at most three notices up: a fourth closes the oldest, and it can show 20 a minute. The notice's frame may open a dialog with `api.ui.openDialog`, which stands above it. Plugins ask for `ui:notices` as an optional permission, so older webmails still install them; there `api.ui.showNotice` is missing.

From 1.20 the side panel that sits next to the open message (`email-detail-sidebar`) has a sibling in the other views: `app-side-panel` shows next to Calendar, Contacts, Files and Settings, under a button at the end of each view's toolbar row. The plugin learns which view it is in and what the view shows (the open event, the open contact, the selected files and folder, or the settings page), each part only with the matching read permission. On phones, and in Settings below 1024 px, the panel button asks the plugin to open a dialog of its own; from 1.24 the host opens the panel as a full-screen view when the plugin opens none within 3 seconds or has no `onAction` hook. Plugins ask for `ui:side-panel` as an optional permission, so older webmails still install them.

The composer's buttons, Options menu and Send menu are actions, so plugin entries look like the app's own. Options entries can be check items, and a composer button can have a keyboard shortcut that works while the composer has focus. When the composer is too narrow for its buttons, plugin buttons move into the Options menu.

From 1.22.2, `composer-format-actions` adds icon buttons to the composer's formatting toolbar, after its own buttons and drawn like them. The toolbar is folded away until the user opens it with **Formatting**, and the compose window of the **Full width** layout never shows it; while it is folded, they sit next to the Formatting button instead. A press keeps the selection in the text, and the click's `composerId` lets `api.composer.replaceSelection` insert at the caret. Not shown in plain-text mode, and action shortcuts aren't bound here.

A plugin's `settings-page`, or its `settings-section` when it has no page, gets an entry under Add-ons in Settings with the plugin's `name`. From 1.23 the entry shows the name in the app's language when the plugin's `locales` have an entry under the name, the way `settingsSchema` labels are translated (see the [manifest](/docs/extensions/manifest)).

The plugin reference lists the props and click context each surface passes, with screenshots of every one.
