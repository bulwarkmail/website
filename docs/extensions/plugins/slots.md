---
title: Slot catalog
description: Every place a Bulwark plugin can draw, with its kind, its permission, and what becomes of it on a phone and on a tablet.
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Slot catalog

Every place a plugin can draw, as Bulwark 1.24 has them. The webmail keeps this table in `lib/plugin-slot-catalog.ts`; the [plugin guide](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md#surface-reference) lists the props and click context of each.

- **Kind:** `frame` is the plugin's own component in a sandboxed frame, `action` is buttons or menu entries declared with `api.ui.setActions`, `data` is plain data the host draws.
- **Permission:** any one of those listed lets a plugin use the slot.
- **Phone and tablet:** decided once for every slot, so no plugin has to. `mounted` is where it is on a desktop, `moved` another place, `folded` behind a menu entry or a button. A tablet held upright is 600 to 1023 px wide; a tablet held sideways gets the desktop layout. [Slots on phones and tablets](/docs/extensions/plugins/phones-and-tablets) explains the full-screen views and sheets.

Slots marked deprecated still work; [Deprecations](/docs/extensions/plugins/deprecations) names what replaces them.

```picture
name: plugin-places
alt: The whole window while writing a message, with three places plugins draw in: a section in the mail sidebar, a button in the composer's tools row and a panel beside the composer
1 | 10.4 | 63.7 | sidebar-section, below the folders
2 | 57.9 | 29.4 | composer-toolbar-actions, a button in the tools row
3 | 91.9 | 59.8 | composer-sidebar-right, a panel beside the message
```

## App

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `app-top-banner` | frame | `ui:app-top-banner` | A banner across the top of every page | Mounted across the top; the name chip beside it is the plugin mark only, the frame at most 120 px high, all banners together at most 30% of the screen | As on a desktop |
| `plugin-dialog` | frame | none (opened by the plugin) | A dialog the plugin opened with `api.ui.openDialog`; with `anchor` a popover | Moved: full screen, `width` ignored, the buttons at the bottom; a popover is a sheet from the bottom | Centred, or beside its anchor |
| `plugin-notice` | frame | `ui:notices` | A notice in the toasts' stack, from `api.ui.showNotice` | Across the bottom, above the tab bar | As on a desktop |
| `command-palette` | action | `ui:commands` | Entries in the command palette (Ctrl+K) | Folded: the palette opens from the phone header's ⋮ menu | As on a desktop |
| `app-side-panel` | frame | `ui:side-panel` | A side panel next to Calendar, Contacts, Files and Settings | Moved: a full-screen view from the panel button in the phone header | Beside the view while it keeps 480 px, else over it; in Settings a full-screen view |

## Navigation

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `navigation-rail-bottom` | frame | `ui:navigation-rail` | The bottom of the navigation rail | Folded: an entry with the plugin's name in the phone header's ⋮ menu, opening a full-screen view | The bottom of the rail |
| `sidebar-widget` | frame | `ui:sidebar-widget` | A widget at the bottom of the mail sidebar | Moved: in the drawer behind the menu button | In the mail sidebar while it is open, not while folded to icons |
| `sidebar-section` | frame | `ui:sidebar-widget` | A collapsible section in the mail sidebar, below the folders | As `sidebar-widget` | As `sidebar-widget` |
| `sidebar-rows` | data | `ui:sidebar-widget` | A sidebar section drawn by the host from `api.ui.setSidebarSection` | Moved: in the drawer, rows 44 px high | As `sidebar-widget` |
| `sidebar-section-actions` | frame | `ui:sidebar-widget` | Controls beside a plugin section's heading | As `sidebar-widget` | As `sidebar-widget` |
| `side-panel` | frame | `ui:sidebar-widget` | A panel beside the mail and the plugin's pages, opened from its rail button | Folded: an entry in the phone header's ⋮ menu, opening a full-screen view | Beside the mail with its rail, 200 to 500 px wide |
| `top-bar-actions` | action | `ui:toolbar` | Buttons in the top bar next to search; those that don't fit in its ⋮ | Folded: entries in the phone header's ⋮ menu | Compact buttons in the top bar |
| `app-page` | frame | `ui:app-page` | A page of its own with an entry in the navigation rail | Moved: a screen under the phone header, with an entry in the tab bar | An entry in the rail |

## Message list

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `message-list-header` | frame | `ui:message-list` | Above the message list | Mounted | As on a desktop |
| `message-list-empty` | frame | `ui:message-list` | In an empty list, below the "no messages" text | Mounted | As on a desktop |
| `message-row-actions` | action | `ui:message-list` | Hover buttons on a row (the first two, from the release after 1.24.0 in the order the user set under Settings > Message list) and all of them in its right-click menu | Folded: entries in the row's menu (long press), no hover buttons | Hover buttons with a mouse, the row's menu on a touch screen |
| `message-bulk-actions` | action | `ui:message-list` | Buttons in the selection bar; those that don't fit at the end of its ⋮ | Folded: in the selection bar's ⋮ | In the bar, or its ⋮ where it is narrow |
| `context-menu-email` (deprecated) | frame | `ui:context-menu` | The right-click menu of a message | Moved: in the More submenu of the row's menu | As on a desktop |
| `toolbar-actions` (deprecated) | frame | `ui:toolbar` | The message toolbar, at most 15rem wide, hidden where it has no room | In the top bar of a single message, not in a conversation | In the toolbar row; it doesn't fold into More |
| `keyword-badges` | data | `ui:message-list` | Badges next to the subject of rows with a keyword, from `api.ui.setKeywordBadges` | On the rows of every list layout | As on a desktop |
| `search-results` | data | `email:read` | Results from `onProvideSearchResults` above a search's list | Mounted | As on a desktop |

## Reader

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `reader-header` | frame | `ui:email-banner` | At the top of the open message, above the subject | In every unfolded message of the conversation | As on a desktop |
| `reader-below-subject` | frame | `ui:email-banner` | Under the subject and sender | As `reader-header` | As on a desktop |
| `email-banner` | frame | `ui:email-banner` | A banner above the message body | As `reader-header` | As on a desktop |
| `reader-above-quote` | frame | `ui:email-banner` | Between the new text and the quoted text | As `reader-header` | As on a desktop |
| `reader-notices` | data | `ui:email-banner` | Notices from `onReaderNotices` or `api.ui.setReaderNotices`, above the attachments | In every unfolded message, the actions under the text | As on a desktop |
| `email-footer` | frame | `ui:email-footer` | Below the message body | As `reader-header` | As on a desktop |
| `thread-summary` | frame | `ui:email-banner` | Above the messages of an open conversation | Above the messages of the conversation | Above the conversation in the **Full width** layout; the **Default** layout has none |
| `reader-actions` | action | `ui:toolbar` | Buttons in the message toolbar; those that don't fit at the end of its More menu | Folded: rows in the reader's More panel and entries in each conversation message's ⋮ | In the toolbar, giving way to More first |
| `email-detail-sidebar` | frame | `ui:email-details` | A side panel next to the open message | Folded: an entry per plugin in the More panel and each conversation message's ⋮, opening a full-screen view | Beside the message while it keeps 480 px, else folded and opened over it |
| `email-details-section` | frame | `ui:email-details` | A section in the message details | Moved: in the details of each conversation message (⋮, Show details) | As on a desktop |
| `email-details-rows` | data | `ui:email-details` | Label and value rows from `onEmailDetailRows` | Moved: as `email-details-section`, the label over the value | As on a desktop |
| `attachment-actions` (deprecated) | frame | `email:read` | Buttons on each attachment | On each attachment of a conversation message | As on a desktop |
| `attachment-menu` | action | `email:read` | Entries in each attachment's menu | Mounted, also in conversation messages | As on a desktop |
| `reader-selection-menu` | action | `ui:context-menu` or `ui:toolbar` | Entries in the right-click menu on selected text | Moved: a Selection actions button at the bottom of the screen once text is selected | Right-click with a mouse, the Selection actions button on touch |

## Composer

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `composer-toolbar` (deprecated) | frame | `ui:composer-toolbar` | The composer's plugin row under the tools | Mounted, wrapping onto more lines | As on a desktop |
| `composer-above-body` | frame | `ui:composer-toolbar` or `ui:composer-sidebar` | Between the subject and the text | Mounted | As on a desktop |
| `composer-below-body` | frame | `ui:composer-toolbar` or `ui:composer-sidebar` | Below the text, above the attachments | Mounted | As on a desktop |
| `composer-sidebar` | frame | `ui:composer-sidebar` | A panel left of the composer | Folded: an entry per plugin in the Options menu, opening a full-screen view | Beside the composer while it keeps 560 px, else behind its Show button |
| `composer-sidebar-right` | frame | `ui:composer-sidebar` | A panel right of the composer | As `composer-sidebar` | As `composer-sidebar`, folded first |
| `composer-attachment-source` (deprecated) | frame | `ui:composer-toolbar` or `ui:composer-sidebar` | The plugin row, as a source of files | Mounted | As on a desktop |
| `composer-send-menu` | action | `ui:composer-toolbar` | Entries in the menu next to Send | Mounted | As on a desktop |
| `composer-attach-menu` | action | `ui:composer-toolbar` | Entries in the Attach menu | Mounted | As on a desktop |
| `composer-options-menu` | action | `ui:composer-toolbar` | Entries in the Options menu | Mounted | As on a desktop |
| `composer-toolbar-actions` | action | `ui:composer-toolbar` | Buttons in the tools row; those that don't fit at the end of Options | Folded: entries in the Options menu | Buttons, or Options where the row is narrow |
| `composer-header-actions` | action | `ui:composer-toolbar` | Icon buttons in the composer's top bar; those that don't fit at the end of Options | Folded: behind one button in the top bar | Buttons, or behind one button where the bar is narrow |
| `composer-format-actions` | action | `ui:composer-toolbar` | Buttons in the formatting toolbar, first behind its More | In the formatting toolbar, 44 px buttons | As on a desktop |
| `composer-selection-menu` | action | `ui:composer-toolbar` | Entries in the right-click menu on selected text | Only where the browser opens a menu on a long press (Android) | Right-click with a mouse |

## Calendar and tasks

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `calendar-event-actions` | frame, or action | `ui:calendar-action` | Under the meeting link field of the event form | In the event form (full screen), wrapping | As on a desktop |
| `calendar-event-detail` | frame, or action | `ui:calendar-action` | A section in an event's details; buttons under the meeting link | In the event's sheet | In the event's popover |
| `calendar-event-form` | frame | `ui:calendar-action` | A section in the event form | In the event form (full screen) | As on a desktop |
| `calendar-day-header` | data | `ui:calendar-action` | A label under a day's name, from `api.ui.setDayLabels` | Moved: a dot in the month view, the label in the day and week views | As on a desktop |
| `mini-calendar-marks` | data | `ui:calendar-action` | Dots on days of the small month calendar | In the calendar's drawer | As on a desktop |
| `task-detail-section` | frame | `ui:tasks` | A section in a task's details | In the task's view (full screen) | As on a desktop |
| `task-list-actions` | action | `ui:tasks` | Buttons in the task toolbar; those that don't fit in a ⋮ | Compact buttons in the task toolbar | As on a desktop |
| `calendar-task-view` | frame | `ui:tasks` | The task view below its toolbar, in place of Bulwark's task list | In place of the task list | As on a desktop |

## Contacts and files

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `contact-cryptokeys` | frame | `ui:contact-cryptokeys` | The encryption keys section of a contact | In the contact's view (full screen) | As on a desktop |
| `contact-detail-section` | frame | `ui:contacts` | A section in a contact's details | In the contact's view (full screen) | As on a desktop |
| `contact-list-actions` | action | `ui:contacts` | Rows in the contacts selection pane | Folded: entries in the selection's menu | Rows in the selection pane |
| `file-actions` | action | `ui:files` | Entries in a file's menu and the selection toolbar | Mounted | As on a desktop |
| `file-preview-section` | frame | `ui:files` | A section in the file preview | In the preview (full screen) | As on a desktop |
| `file-search-results` | data | `files:read` | Results from `onProvideFileSearchResults` above the folder's list | Mounted | As on a desktop |

## Settings and admin

| Slot | Kind | Permission | Where | Phone | Tablet held upright |
| --- | --- | --- | --- | --- | --- |
| `settings-section` | frame | `ui:settings-section` | A section on the plugin's own page in Settings, under the form the host draws | One column under the phone header | As on a desktop |
| `settings-page` | frame | `ui:settings-section` | A Settings page of its own, listed under the plugin's name | One column under the phone header | As on a desktop |
| `admin-plugin-page` | frame | `ui:admin-page` or `admin:config` | The plugin's page in the admin console | One column | As on a desktop |
