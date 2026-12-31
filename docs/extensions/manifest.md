---
title: manifest.json reference
description: Required fields, permissions, and metadata for Bulwark extensions.
edition: full
editionNote: "Plugins and themes from the directory run in Bulwark (not Lite). Lite has its built-in themes but no plugin system."
---

# manifest.json reference

Every extension has a `manifest.json` in its folder: the repository root, or for a repository with several extensions, the extension's subfolder. In the built ZIP it sits at the root. The manifest is how Bulwark knows what the extension is, what capabilities it needs, and where its entry point lives.

## Example

```json
{
  "id": "my-extension",
  "name": "My Extension",
  "version": "1.0.0",
  "description": "A short description.",
  "author": "githubUsername",
  "type": "sidebar-app",
  "permissions": ["email:read"],
  "entrypoint": "index.js",
  "minAppVersion": "1.7.0",
  "icon": "icon.png"
}
```

## Required fields

| Field         | Description                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `id`          | Unique slug: 2 to 64 lowercase letters, digits and hyphens, starting and ending with a letter or digit. Used in URLs and install paths. |
| `name`        | Human-readable name shown in the directory and the admin console.                                                           |
| `version`     | A semantic version such as `1.0.0`. A pre-release like `1.1.0-beta.1` is published on the beta channel. Each version can be published once; raise it for every release. |
| `author`      | Author name or GitHub username.                                                                                    |
| `description` | Short summary of what the extension does.                                                                          |
| `type`        | For plugins, one of `ui-extension`, `sidebar-app`, or `hook`. For themes, `theme`.                                 |
| `entrypoint`  | Relative path to the JavaScript entry module, a `.js` or `.mjs` file (for example `index.js`). Required for plugins; themes have none. |

## Plugin-only fields

| Field            | Description                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `permissions`    | The permissions the plugin needs (see [Permissions](#permissions)). Leave it out if it needs none. Requesting more than necessary will be rejected.                                                                          |
| `optionalPermissions` | Permissions the plugin uses when the webmail offers them (Bulwark 1.20 and later). Those the webmail knows are granted like `permissions`, consent included; unknown ones are left out with a warning, and older webmails ignore the field. Use it for permissions newer than the plugin's `minAppVersion`. |
| `tier`           | Either `untrusted` (default) or `privileged`. Declaring `privileged` opts into the same-origin execution tier; it needs `crypto:full` and an admin install (see [Privileged tier](#privileged-tier-and-high-risk-permissions)). Most plugins should omit this. |
| `settingsSchema` | Per-user settings, drawn by the host on the plugin's page under Settings > Add-ons. Keys are letters, digits and `_`, starting with a letter. Each field needs a `type` (`boolean`, `string`, `number`, `select`, and from 1.24 `secret` and `list`), a `label` and a `default` of that type. Options such as `placeholder`, `unit`, `group`, `visibleWhen`, `pattern` and `help` are on [Settings and configuration](/docs/extensions/plugins/settings). |
| `configSchema`   | Settings only the admin sets, on the plugin's page in the admin console. The same fields as `settingsSchema`; `default` is optional. A `secret` is kept on the server and never reaches the plugin. See [Settings and configuration](/docs/extensions/plugins/settings). |
| `credentials`    | Accounts and API keys the plugin uses through `api.proxy.fetch` (needs `http:proxy`). The server adds the secret to the request, so the plugin never sees it. An admin credential points at a `secret` field in `configSchema`; a user credential is one each user connects. A user credential with `appPassword` gets an app password the server makes on the user's own mail server, limited to the Stalwart permissions it lists; see [App passwords for the mail account](/docs/extensions/plugins/network#app-passwords-for-the-mail-account). See [Accounts and API keys](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md#accounts-and-api-keys) in the plugin guide. |
| `locales`        | Bundled translations keyed by BCP-47 locale tag (for example `"en"`, `"de"`, `"fr-CA"`). Registered automatically before `activate()` is called, so `api.i18n.t()` works out of the box. A `settingsSchema` label with an entry of the same name is shown translated, and from 1.23 so is the plugin's `name` on its entry in Settings: `"de": { "Custom domains": "Eigene Domains" }` names the entry of a plugin called "Custom domains" "Eigene Domains" in German. From 1.24 the keys `plugin.name` and `plugin.description` translate the plugin's name and description wherever a user sees them (Settings, the More panel, toasts, notices, dialogs, consent): `"de": { "plugin.name": "Eigene Domains", "plugin.description": "..." }`. Without them the webmail falls back to the entry under the English name and then to the manifest text. Leave `plugin.name` out for a brand name. Admin pages show the manifest text. |
| `frameOrigins`   | Array of origins the plugin needs to embed in iframes (for example `https://www.youtube-nocookie.com`; wildcards like `https://*.example.com:8443` are allowed). Validated at install time and merged into the host CSP `frame-src` only while the plugin is enabled. |
| `httpOrigins`    | Array of HTTPS origins the plugin may call from the browser with `api.http.fetch()` and `api.http.eventSource()` (requires the `http:fetch` permission). Same syntax as `frameOrigins`. The remote host must serve CORS headers permitting the webmail origin. |
| `apiPostPaths`   | Same-origin `/api/*` path prefixes the plugin may target via `api.http.post()` (requires the `http:post` permission). Without entries, `api.http.post` is rejected even with the permission.                                   |

## Theme-only fields

| Field        | Description                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `variants`   | **Required.** Array containing `light`, `dark`, or both.                                        |

Themes have no `entrypoint`. The stylesheet is always a file named `theme.css` next to `manifest.json`, and the directory refuses a theme without one. Set the `--color-*` variables under `:root` (light) and `.dark` (dark); Bulwark drops every other rule in `theme.css`.

### Theme API v2 (optional)

Themes can go beyond raw CSS by declaring `"apiVersion": 2` and using structured fields that are compiled into CSS at install time:

| Field        | Description                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `apiVersion` | `1` (default, raw CSS only) or `2`.                                                                  |
| `extends`    | Inherit tokens and CSS from another installed (or built-in) theme by id.                             |
| `tokens`     | Structured colour tokens, with optional `common`, `light`, and `dark` maps. Compiled into `--color-*` variables. |
| `derive`     | When `true`, missing standard tokens are derived automatically (for example `*-foreground` from contrast). |
| `density`    | Default UI density preset: `compact`, `normal`, or `touch`. With a `layout` block, set `layout.density` instead. |
| `radii`      | Border-radius scale, emitted as `--radius-*` variables.                                              |
| `typography` | Font stacks and base size, emitted as `--font-*` variables.                                          |
| `layout`     | How the window, the list and the keys are arranged while the theme is on ([below](#layout), from 1.26). |

A v2 theme may also ship a `skin.css` with component-level overrides on top of the compiled tokens.

### Layout

From 1.26 a theme can arrange the window as well as colour it. `layout` holds values for settings the user has anyway, by the names below. Bulwark lays them over the user's own settings while the theme is on and never writes them: they aren't stored, exported or synced, and picking another theme or removing this one brings back exactly what was there.

```json
"layout": {
  "proInterface": true,
  "cardLines": 3,
  "density": "compact",
  "toolbarPosition": "header"
}
```

What counts, first to last: a setting the admin locked, what the user changed while the theme is on, the theme, the user's own setting. On phones and in simple mode only the colours count, and large touch targets keep the user's own spacing. A name or a value Bulwark doesn't know is left out with a warning, and older versions ignore the whole block, so the same package works there as a colour theme. `railSettingsWithApps`, `iconStyle`, `listHeaderActions`, `composeFullArea`, `composerSendFooter` and `replyUnderMessage` need Bulwark 1.26.4 or newer.

| Name | Values | What it sets |
| --- | --- | --- |
| `proInterface` | `true`, `false` | Tabs |
| `hideSingleTab` | `true`, `false` | No strip while Mail is the only tab |
| `topBar` | `true`, `false` | A bar with the search and the app menu above the tabs |
| `statusBar` | `true`, `false` | A bar at the foot of the window |
| `folderHeader` | `true`, `false` | Get messages and New message above the folders, and each account as a row over its folders |
| `folderModes` | a list of `all`, `unified`, `unread`, `favorites`, `recent`, `tags` | The sections of the folder pane |
| `railFolded` | `true`, `false` | Starts without the rail of the apps |
| `railSettingsWithApps` | `true`, `false` | Settings directly below the apps instead of at the foot of the rail |
| `iconStyle` | `outline`, `filled` | Filled icons, where the icon has a filled variant |
| `sidebarAccountSwitcher` | `true`, `false` | The account above the folders |
| `showFolderTotalCount` | `true`, `false` | Total counts beside the folders |
| `showTasksApp` | `true`, `false` | Tasks as an app of its own |
| `mailLayout` | `split`, `horizontal`, `wide`, `focus` | Where the reading pane is: right, below the list, below everything, or none |
| `emptyPane` | `true`, `false` | Keeps the reading pane below the list while nothing is open |
| `paneSizes` | `{ "folders": 240, "list": 434, "listHeight": 349 }`, 100 to 800 each | Sizes in pixels |
| `density` | `extra-compact`, `compact`, `regular`, `regular-no-avatars`, `comfortable` | Spacing |
| `listHeader` | `true`, `false` | The bar above the list with the folder's name, the count and the quick filter |
| `listHeaderActions` | `true`, `false` | Select, Quick filter, Options and Refresh with captions in that bar |
| `quickFilter` | `true`, `false` | Starts with the quick filter open |
| `listColumns` | `true`, `false` | The list as a table |
| `tableColumns` | a list of `{ "id": "subject", "width": 320 }` | The table's columns, in order |
| `cardLines` | `0`, `2`, `3` | The list as cards of two or three lines; `0` keeps Bulwark's own rows. Counts while `listColumns` is off |
| `desktopClicks` | `true`, `false` | A click on a message ends a selection, as in desktop programs |
| `hoverActions` | a list of actions, or `[]` | The buttons that show when the pointer is on a row |
| `showPreview` | `true`, `false` | The first lines of a message in the list |
| `dateFormat` | `smart`, `relative`, `full` | Dates in the list |
| `groupListByDate` | `true`, `false` | Groups in the list |
| `disableThreading` | `true`, `false` | Single messages instead of conversations |
| `messageListOrder` | a list of up to five sort levels, or `[]` | The order of the list |
| `messageListOrderScope` | `inbox`, `all` | Where that order counts |
| `toolbarPosition` | `top`, `below-subject`, `header` | The message's buttons; `header` puts them in its head |
| `showToolbarLabels` | `true`, `false` | Words beside the icons |
| `attachmentsBelow` | `true`, `false` | Attachments in a bar below the message |
| `showConversationInReader` | `true`, `false` | The whole conversation around the open message |
| `quickReplyEnabled` | `true`, `false` | The reply field under a message |
| `selectionSummary` | `true`, `false` | Lists the selected messages in the reading pane |
| `messageMenuIcons` | `true`, `false` | The main actions as icons on top of a message's menu |
| `markAsReadDelay` | milliseconds, `0` at once, `-1` never | When an open message counts as read |
| `composeInWindow` | `true`, `false` | New messages in a window of their own |
| `composeFullArea` | `true`, `false` | The composer takes the place of the list and the message |
| `composerSendFooter` | `true`, `false` | Send at the foot of the composer, its tools in the header, the formatting toolbar open |
| `replyUnderMessage` | `true`, `false` | Replies open under the message; `false` opens them in the composer |
| `keySet` | `bulwark`, `thunderbird` | The keys in Mail |

The theme's card in the settings says which of these areas it changes. Nothing about privacy, security, the network or sync can be set.

### Hooks for `skin.css`

Hang your rules on these attributes. They stay the same from version to version, while class names don't. New versions add more; on an older one, a rule for a hook it doesn't have does nothing. `body[data-theme-skin="<your id>"]` in front of every rule makes sure yours win.

**Window and bars**

| Attribute | On |
| --- | --- |
| `data-theme-skin` | On `<body>`: the id of the theme whose stylesheet is loaded |
| `data-density` | On `<html>`: extra-compact, compact, regular or comfortable |
| `data-top-bar` | The bar above the tabs |
| `data-top-bar-part` | What stands in it: start, menu-bar or end |
| `data-top-bar-search` | Its search field |
| `data-app-menu-button` | Its app menu button |
| `data-status-bar` | The bar at the bottom of the window |
| `data-status-part` | A part of it: connection, activity or quota |
| `data-side-panel` | A panel at the side: today, calendar, tasks, contacts, plugin, or contact beside a message |
| `data-side-panel-head` | Its first line, also of the editors of Calendar and the details in Files |
| `data-side-panel-title` | The name in it |
| `data-side-panel-subtitle` | What stands beside the name |
| `data-side-panel-bar` | A row of controls below it |
| `data-side-panel-add` | The row that adds something |
| `data-side-panel-person` | A person in it |
| `data-person` | The person the contact panel is about |
| `data-person-name` | Their name |
| `data-person-actions` | The buttons for them |
| `data-person-note` | The line for somebody who is not in the contacts |
| `data-side-rail` | The strip of panel icons beside it |
| `data-side-panel-toggle` | The button that shows and hides it, with its strip |

**Controls**

| Attribute | On |
| --- | --- |
| `data-button` | A button, by its look: default (the filled one), outline, ghost or destructive |
| `data-button-size` | Its size: xs, sm, md, lg, icon, icon-sm or icon-lg |
| `data-field` | A text field or a drop-down in a form |
| `data-segments` | A row of buttons to choose one from |
| `data-app-bar` | The first row of an app's sidebar, list, page or view |
| `data-app-title` | The app's name in it |
| `data-nav-row` | A row of an app's sidebar other than Mail's: a calendar filter, an address book, a folder of Files, a page of Settings |
| `data-section-nav` | The names of a page's sections at its top, in Settings and the admin console |
| `data-reader-empty` | The reading pane with no message open |
| `data-reader-empty-icon` | The picture in it |
| `data-empty-state` | A list or pane with nothing in it |
| `data-field-icon` | The icon before a field that stands for its name |
| `data-settings-content` | The inner content wrapper of a settings page |
| `data-setting-item` | A setting row with its label and control |
| `data-setting-label` | The label column of a setting row |
| `data-setting-control` | The control column of a setting row |
| `data-contact-row` | A contact row in the contacts list |
| `data-contact-letter` | A sticky letter heading in the contacts list |
| `data-search-shortcut` | The keyboard shortcut hint inside a search field |

**Tabs**

| Attribute | On |
| --- | --- |
| `data-tab-strips` | The row of the tab strips, `top` while it is the window's top row. Its `::after` is the line below them |
| `data-window-frame` | On the window while one row runs across its top: the bar above the tabs, or the tabs. The rail and the side panel begin below it |
| `data-pane-strip` | One pane's strip |
| `data-tab-scroller` | The tabs in it, which scroll when there are many |
| `data-pro-tab` | A tab |
| `data-active` | On the tab in front |
| `data-tab-close` | A tab's close button |
| `data-tab-line` | The line that marks the tab in front |
| `data-tab-bodies` | The panes below the strips |

**The rail of the apps**

| Attribute | On |
| --- | --- |
| `data-pro-rail` | The rail of the apps |
| `data-rail-list` | top: the apps, foot: what stands below them |
| `data-rail-entry` | An app: app:mail, app:calendar, app:tasks, app:contacts, app:files, page:…, sidebar-app:… or separator |
| `data-rail-fixed` | An entry that never moves into the More menu |
| `data-rail-button` | A button below the apps |
| `data-rail-badge` | The number of unread messages on an app |
| `data-rail-line` | A line between them |
| `data-rail-accounts` | The accounts below the apps |
| `data-account-button` | The button of the account switcher: rail, expanded or header |
| `data-rail-fold` | The button that folds the rail away |
| `data-account-avatar` | The avatar inside the account switcher button |
| `data-account-name` | The primary display name inside the expanded account switcher button |
| `data-account-address` | The address subtitle inside the expanded account switcher button |

**Folders**

| Attribute | On |
| --- | --- |
| `data-folder-header` | The bar above the folders |
| `data-folder-header-get` | Get messages |
| `data-folder-header-accounts` | The arrow beside it |
| `data-folder-header-new` | New message |
| `data-folder-header-options` | The options menu |
| `data-folder-section` | The head of a section of folders |
| `data-folder-row` | A folder, and every row of the other apps' sidebars, which are drawn alike |
| `data-folder-account` | On an account's row, above its folders |
| `data-folder-role` | Its role, such as inbox or drafts |
| `data-depth` | How deep it sits in the tree, 0 at the top |
| `data-selected` | true on the open folder |
| `data-has-unread` | On a folder with unread mail |
| `data-folder-unread` | The number of unread messages |
| `data-folder-rail` | On the list while it is folded to a strip |
| `data-rail-icon` | A folder's icon in the strip |
| `data-rail-labels` | On a folder's button while the strip shows the names |
| `data-folder-mark` | The bar beside the open folder in the strip |
| `data-sidebar-fold` | The button in the sidebar header that folds or unfolds the folder column |
| `data-sidebar-heading` | A collapsible or static section heading in a sidebar |
| `data-sidebar-rule` | A horizontal divider line between sidebar sections |

**The list**

| Attribute | On |
| --- | --- |
| `data-list-header` | The bar above the list |
| `data-list-header-name` | The folder's name |
| `data-list-header-count` | The number of messages |
| `data-list-header-selected` | How many are selected |
| `data-list-header-options` | The display options |
| `data-quick-filter-button` | The Quick Filter button |
| `data-quick-filter-bar` | The quick filter's bar |
| `data-quick-filter` | A button in it: pin, unread, starred, contact, tags, attachment |
| `data-quick-filter-text` | Its text field |
| `data-list-date-group` | The head of a group |
| `data-unread` | true on the row of an unread message |
| `data-checked` | On a selected row |
| `data-card` | A message as a card: 2 or 3 lines |
| `data-card-level` | 1, or 2 for a reply below its first message |
| `data-card-last` | On the last reply |
| `data-card-line` | A line of it: sender, subject or info |
| `data-card-name` | The sender |
| `data-card-subject` | The subject |
| `data-card-date` | The date |
| `data-card-replies` | The number of replies |
| `data-card-star` | The star's button |
| `data-card-unread` | The unread dot |
| `data-thread-line` | The line beside the replies |
| `data-table-header` | The head of the table |
| `data-column` | A column's head, by its name |
| `data-table-row` | A message in the table |
| `data-cell` | A cell, by its column's name |
| `data-mark` | A mark that is on or off: star, unread or spam |
| `data-on` | On a mark that is on |
| `data-search-select` | The select-all toggle button in the mail search bar |
| `data-search-folder-menu` | The folder actions menu button in the mail search bar |
| `data-list-header-select` | The select-all button in the list header |
| `data-list-header-refresh` | The refresh button in the list header |
| `data-list-header-action-label` | The text caption of a list header action button |

**The message**

| Attribute | On |
| --- | --- |
| `data-reader-subject` | The head of the open message, or its subject's line while the buttons are in a toolbar |
| `data-reader-subject-text` | The subject |
| `data-reader-header` | The sender, the recipients and the date |
| `data-reader-sender` | The sender's name and address |
| `data-avatar` | A sender's picture |
| `data-reader-header-actions` | The buttons in the header |
| `data-reader-action` | A button: reply, reply_all, forward, archive, spam, delete, more … |
| `data-reader-star` | The star in the header |
| `data-message-recipients` | The recipients |
| `data-conversation-date` | The date |
| `data-attachment-bar` | The attachments below the message: folded or open |
| `data-selection-summary` | The reading pane while several messages are selected |
| `data-selection-summary-list` | The list shown for several selected messages |
| `data-selection-summary-line` | A message in it |
| `data-menu-icon-row` | The row of icons at the top of a message's menu |
| `data-composer-header` | The first line of a message being written |
| `data-notice-bar` | A bar above a message or a list: blocked pictures, a read receipt, a draft, offline … |
| `data-reader-notice` | One notice in it: an icon, its words and its buttons |
| `data-notice-detail` | The second, smaller line of a notice |
| `data-selection-line` | A row of the buttons for several selected messages |
| `data-composer-from` | The line with the sender of a message being written |
| `data-composer-fields` | The recipient and subject fields container in the composer |
| `data-composer-to-row` | A recipient row (To, Cc or Bcc) in the composer |
| `data-composer-subject` | The subject row in the composer |
| `data-composer-bar` | The action toolbar of the composer |
| `data-composer-writing` | The body writing area of the composer |
| `data-composer-footer` | The bottom footer bar of the composer |
| `data-composer-send` | The Send button or split button of the composer |
| `data-composer-discard` | The Discard button of the composer |
| `data-editor-toolbar` | The rich-text formatting toolbar in the composer |
| `data-notice-kind` | The kind of reader notice, such as remote-content or partly-signed |

## Optional metadata

These work for plugins and themes.

| Field         | Description                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `minAppVersion` | The oldest Bulwark version the extension works with, like `1.15.0`. The directory doesn't offer the version to older Bulwarks, and they refuse to install it. |
| `icon`        | Relative path to a square brand icon (PNG/SVG/WebP, ≤256 KB, 128×128 or larger recommended). Shown on marketplace cards and in the admin console. |
| `banner`      | Relative path to a wide promo image (16:9 recommended, ≤512 KB), shown as the hero on the extension detail page.                             |
| `screenshots` | Up to 6 relative paths to screenshot images (each ≤512 KB, ≤2 MB total). Order is preserved.                                                 |

> **Source assets**
> When the directory ingests a submission, it pulls `icon`, `banner`, and `screenshots` straight from the source repo at the commit you submitted. There's no separate upload flow - keep these files inside your repository alongside `manifest.json`. These paths are metadata only and are not shipped inside the runtime ZIP.

## Permissions

Bulwark uses a declarative permission model. Each permission string takes the form `resource:action`. The directory shows these on the extension's listing so users can audit what an extension can do before installing.

`permissions`, `optionalPermissions`, `httpOrigins`, `apiPostPaths` and `frameOrigins` must be lists. Bulwark refuses a package that gives any of them as text, such as `"permissions": "email:read"`. In `permissions` and `optionalPermissions`, an item that isn't a string refuses the package too. In the origin and path lists, Bulwark drops such an item with a warning.

| Category  | Permissions                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Email     | `email:read`, `email:write`, `email:send`, `email:forward`, `email:raw-send`, `email:blob-read`, `email:blob-write`, `email:render-takeover`                                                            |
| Compose   | `compose:open`, `compose:read`, `compose:write`, `compose:check`                                                                                                                                                        |
| Calendar  | `calendar:read`, `calendar:write`, `calendar:respond`                                                                                                                                                                      |
| Contacts  | `contacts:read`, `contacts:write`                                                                                                                                                                      |
| Files     | `files:read`, `files:write`                                                                                                                                                                            |
| Identity  | `identity:read`, `identity:write`                                                                                                                                                                      |
| Filters   | `filters:read`, `filters:write`                                                                                                                                                                        |
| Tasks     | `tasks:read`, `tasks:write`                                                                                                                                                                            |
| Templates | `templates:read`, `templates:write`                                                                                                                                                                    |
| Vacation  | `vacation:read`, `vacation:write`                                                                                                                                                                      |
| Settings  | `settings:read`, `settings:write`, `settings:change`                                                                                                                                                                      |
| Security  | `security:read`                                                                                                                                                                                |
| Account   | `account:read`                                                                                                                                                                                 |
| Directory | `directory:read`                                                                                                                                                                               |
| UI        | `ui:toolbar`, `ui:app-top-banner`, `ui:email-banner`, `ui:email-footer`, `ui:email-details`, `ui:composer-toolbar`, `ui:composer-sidebar`, `ui:sidebar-widget`, `ui:side-panel`, `ui:settings-section`, `ui:context-menu`, `ui:navigation-rail`, `ui:calendar-action`, `ui:admin-page`, `ui:keyboard`, `ui:download-file`, `ui:message-list-tabs`, `ui:contact-cryptokeys`, `ui:notifications`, `ui:notices`, `ui:message-list`, `ui:contacts`, `ui:tasks`, `ui:files`, `ui:commands`, `ui:app-page`, `ui:fullscreen` (from 1.25; put it in `optionalPermissions`) |
| Links     | `links:check`                                                                                                                                                                                  |
| Translate | `translate` (from 1.24; put it in `optionalPermissions`)                                                                                                                                       |
| Auth      | `auth:observe`, `auth:emit`, `auth:impersonation-return`                                                                                                                                       |
| Admin     | `admin:config`                                                                                                                                                                                 |
| HTTP      | `http:fetch` (paired with `httpOrigins`), `http:post` (paired with `apiPostPaths`), `http:proxy` (paired with `credentials`)                                                                    |
| Media     | `media:microphone`, `media:camera`, `media:screen` (from 1.25, for the privileged tier; put them in `optionalPermissions`) |
| Crypto    | `crypto:full` and `keystore` (for the privileged tier, see below)                                                                                                                              |

`ui:observe` and `app:lifecycle` are granted to every plugin automatically. Listing them does nothing.

Naming a permission Bulwark doesn't know refuses the install, so put a permission that older Bulwark versions don't have yet, such as `auth:impersonation-return` (releases after 1.21.0), in `optionalPermissions` instead. `smime:read`, which older plugins may still list, no longer grants anything (S/MIME is now a plugin); Bulwark drops it with a warning. What each permission allows is on [Permissions](/docs/extensions/plugins/permissions), and in the words of the consent dialog at [/api/v2/permissions](https://extensions.bulwarkmail.org/api/v2/permissions).

### Privileged tier and high-risk permissions

`"tier": "privileged"` runs the plugin same-origin with the webmail, for end-to-end encryption plugins that need WebCrypto and IndexedDB, and for plugins that use the [microphone, the camera or the screen](/docs/guides/plugins#microphone-camera-screen-and-full-screen). It needs the `crypto:full` permission and an admin install. The bundle is signed at install time and checked on every download, and a plugin a user uploaded is never privileged. `api.jmap.fetchBlob`, `sendRaw`, `submitRaw`, `importRaw`, `api.upfiles.save` and `api.crypto.*` only work in this tier. From 1.26, `importRaw` marks every message as imported.

`email:raw-send`, `email:blob-read`, `email:blob-write` and `email:render-takeover` don't need the privileged tier. They are high-risk permissions, like `email:read`, `email:forward`, `http:fetch`, `http:proxy`, `translate` and `links:check`: the consent dialog lists them first and marks them. The full list is on [Permissions](/docs/extensions/plugins/permissions#high-risk).

## Validation

When you submit, the directory checks that:

1. The manifest is valid JSON with all required fields present.
2. `id` matches the slug format (lowercase letters, digits and hyphens, starting and ending with a letter or digit).
3. `type` is one of the valid values (`ui-extension`, `sidebar-app`, `hook`, or `theme`).
4. Plugins declare an `entrypoint`; themes declare a non-empty `variants` array.
5. `permissions` contains only known permission strings.

Bulwark also enforces bundle limits. Bundles are capped at 5 MB for plugins and 2 MB for themes, with at most 200 files. Plugin files must be of the types `.js .mjs .css .json .png .svg .woff2 .jpg .jpeg .webp`. Theme CSS may not load anything: `@import`, `url(...)` (except a `#fragment`), `image-set()`, `expression()` and similar are removed with a warning, and `theme.css` keeps only rules on `:root` and `.dark`.

The directory also checks that the id is yours and matches the manifest, the repository is public, the version is new, and that it can build the bundle from source. See the [submission guidelines](/docs/extensions/guidelines).
