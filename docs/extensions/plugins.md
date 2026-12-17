---
title: Writing plugins
description: How a Bulwark plugin fits into the app on every device, and which part of the plugin API to reach for first.
order: 1.5
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Writing plugins

A plugin should look and behave like part of Bulwark: the same type, spacing, colours, icons and menus, on a phone, a tablet and a desktop, and there as soon as the surrounding UI is. These pages say how to get there with the plugin API of Bulwark 1.24. The [Plugins](/docs/guides/plugins) page covers how admins install plugins and the hooks and API groups in general, and [Writing plugins for Bulwark](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md) in the plugins repository has the full tables of every hook, surface and API method, generated from the webmail source.

## Pick the lightest surface

Bulwark offers three kinds of surface. Use the first that can show what you need:

1. **Host-drawn data.** You hand the host plain data, such as a notice above a message, rows in the mail sidebar, rows in the message details, badges on list rows or buttons in the event form, and the host draws it with its own components. It shows with the surrounding UI, follows theme, dark mode, density, text size, right-to-left layouts and phones, and costs no frame. See [Host-drawn surfaces](/docs/extensions/plugins/surfaces).
2. **Actions.** Buttons and menu entries you declare with `api.ui.setActions`. The host draws them in its toolbars and menus and folds them into More where there is no room. See [Actions](/docs/extensions/plugins/actions).
3. **Frames.** Your own React component in a sandboxed frame, drawn with the host's [UI kit](/docs/extensions/plugins/kit). For what needs its own layout: a panel, a settings editor for records, a page, a dialog. See [Frames](/docs/extensions/plugins/frames).

A plugin's own settings are usually a form the host draws from `settingsSchema`, with no frame at all. See [Settings and configuration](/docs/extensions/plugins/settings).

## Start from the template

`plugin-template` in the [plugins repository](https://github.com/bulwarkmail/plugins) is the one to copy. It has a sidebar section as host-drawn rows, a command palette entry, one dialog drawn with the kit, change events instead of polling, and `onUninstall`. `slot-showcase` fills every surface and has a kit gallery page. Load your plugin with `PLUGIN_DEV_DIR` while you work on it, as described under [Development workflow](/docs/guides/plugins#development-workflow).

## Older webmails

Everything on these pages from 1.24 is an addition; plugins written for older versions keep working, and the [deprecations](/docs/extensions/plugins/deprecations) still run. A plugin that uses something new either sets `minAppVersion` to `1.24.0` or checks for it first:

```js
if (typeof api.ui.setSidebarSection === 'function') {
  await api.ui.setSidebarSection(section);
}
```

Put a permission that older webmails don't know, such as `translate`, in `optionalPermissions` (see [Permissions](/docs/extensions/plugins/permissions)).

## The pages

- [Host-drawn surfaces](/docs/extensions/plugins/surfaces): reader notices, sidebar rows, detail rows, keyword badges, event buttons, list filters, and offering slots without a reload.
- [Frames](/docs/extensions/plugins/frames): reserved heights, the first render, size limits, `deviceType` and `hostShowsTitle`, and what the host shows when a frame fails.
- [Slot catalog](/docs/extensions/plugins/slots): every slot with its permission and what it becomes on a phone and a tablet.
- [Slots on phones and tablets](/docs/extensions/plugins/phones-and-tablets): full-screen panels, dialogs as sheets, and how to check your plugin on a phone.
- [UI kit](/docs/extensions/plugins/kit): every part of `@plugin-host/ui` in kit 4.
- [Actions](/docs/extensions/plugins/actions): `primary`, `static`, per-composer state and folding into More.
- [Settings and configuration](/docs/extensions/plugins/settings): `settingsSchema` and `configSchema` with every field type.
- [Host API](/docs/extensions/plugins/host-api): the methods and hooks added in 1.24, with an example each.
- [Lifecycle](/docs/extensions/plugins/lifecycle): install, update, turning off, Disconnect and removal, and what your plugin must clean up.
- [Speed and errors](/docs/extensions/plugins/speed-and-errors): how plugins start, what slows the app down, the quiet error line and typed error codes.
- [Permissions](/docs/extensions/plugins/permissions): every permission, the high-risk ones and the consent dialog.
- [Deprecations](/docs/extensions/plugins/deprecations): what still works and what replaces it.
