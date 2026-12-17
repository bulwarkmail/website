---
title: Deprecations
description: Plugin slots, kit parts and API routes that still work in Bulwark, and what replaces each.
order: 12
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Deprecations

Everything on this page still works, so plugins written for older versions keep running. Each has a replacement that looks like the rest of the app, works on phones and appears sooner. Move to the replacement when you raise `minAppVersion`.

## Frame slots

| Deprecated | Use instead | What the old slot does now |
| --- | --- | --- |
| `toolbar-actions` | `reader-actions` | A frame in the reader's toolbar, at most 15rem wide and hidden where the toolbar has no room. It doesn't fold into More, and a phone conversation has no place for it |
| `context-menu-email` | `message-row-actions` | A frame in a message's right-click menu; on a phone in the More submenu of the row's menu |
| `composer-toolbar` | `composer-toolbar-actions` | A frame in the composer's plugin row under the tools; for controls that need their own UI it still fits |
| `attachment-actions` | `attachment-menu` | A frame of buttons on each attachment |
| `composer-attachment-source` | `composer-attach-menu` with `api.composer.attach` | A frame in the composer's plugin row as a source of files |

`email-banner`, `email-details-section` and `sidebar-section` aren't deprecated, but for a notice, a few rows or a list the host-drawn `reader-notices`, `email-details-rows` and `sidebar-rows` show sooner and need no frame (see [Host-drawn surfaces](/docs/extensions/plugins/surfaces)).

The action surfaces draw the plugin's buttons in the app's own toolbars and menus and fold them into More where there is no room; see [Actions](/docs/extensions/plugins/actions).

## UI kit

| Deprecated | Now | Use instead |
| --- | --- | --- |
| `Card` | Drawn flat: a title line with its actions, the content and a line under the group, no box | `Section` for a group of settings, `SectionHeader` for a group with a count, buttons or a fold |
| `Card` `padded` | No effect | Nothing |
| `Badge` as a pill | Small text with a dot in the tone (neutral has none), or the `icon` you pass | The same props |
| `InfoBar` `eyebrow` | Shown muted at the start of the title line, no label above it | Put the text in `title` |
| `ListRow` `icon` with a dot in it, read as a file name | Still read as a file name | `fileName` for a file, `icon` for an icon name |

## Translation through `apiPostPaths`

`api.http.post('/api/translate', { text, target, source, provider })` with `"/api/translate"` in `apiPostPaths` and the `http:post` permission still works, for Translate 1.x and other plugins written that way. Use [`api.translate`](/docs/extensions/plugins/host-api#translation) with the `translate` permission instead: the plugin then needs neither `http:post` nor the route, and gets typed errors.

The `provider` the plugin names no longer counts. The server translates only through the administrator's LibreTranslate, and answers `not_configured` (HTTP 503) when there is none. A plugin that asked for `mymemory` gets the administrator's LibreTranslate, or `not_configured` without one.

## Other fields

- `setListFilters`: a filter's `icon` is accepted but not drawn.
- `setActions`: an action without an `icon` no longer gets a puzzle icon; menus leave the place empty and an icon-only button shows its label.
- A plugin's own "Enable" setting duplicates the host's on and off switch in Settings > Add-ons. Drop it.
