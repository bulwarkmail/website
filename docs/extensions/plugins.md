---
title: Writing plugins
description: How a Bulwark plugin fits into the app on every device, and which part of the plugin API to reach for first.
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

`plugin-template` in the [plugins repository](https://github.com/bulwarkmail/plugins) is the one to copy. It has a sidebar section as host-drawn rows, a command palette entry, one dialog drawn with the kit, change events instead of polling, and `onUninstall`. `slot-showcase` fills every surface and has a kit gallery page. Load your plugin with `PLUGIN_DEV_DIR` while you work on it, as described under [Development workflow](#development-workflow).

## Development workflow

Plugins can be developed with hot reload outside the registry:

- Set `PLUGIN_DEV_DIR=/path/to/plugins-src` to load every subfolder of that directory as a plugin.
- Bulwark bundles the plugin's `src/` entry point with **esbuild** on each request, so a browser reload picks up changes. No separate build step is needed.
- Dev plugins show up in the admin plugin list next to installed ones and are enabled the same way.
- Try a plugin in a production build before you release it. In `next dev` the plugin frames get `allow-same-origin` so the dev server can hydrate them, and things that work there can fail in the real sandbox.

The plugins repository has a build script that packages a plugin into its ZIP, a fake `api` for unit tests, Playwright helpers for end-to-end tests and a Docker setup with test services. `hello-world` is the smallest example. `plugin-template` is the one to copy: a sidebar section as rows the webmail draws, a command palette entry, one dialog drawn with the UI kit, change events instead of polling and `onUninstall`. `slot-showcase` fills every surface.

## How a plugin runs

Each plugin runs in an iframe with `sandbox="allow-scripts"` and nothing else. Its origin is opaque, so it has no cookies, no `localStorage` and no access to the webmail page. A hidden background frame runs the plugin's hooks and its `activate` function, and every place the plugin draws into gets a frame of its own. Everything else goes through the `api` object, and the host checks the plugin's permissions on every call.

The sandbox's Content Security Policy blocks direct network access, remote images, web fonts and form posts. A plugin reaches the network only through the host (see [Network access](/docs/extensions/plugins/network)).

React and the plugin API come from the host. The host also copies its theme into each frame, so a plugin follows light, dark and custom themes and the user's language, including right-to-left layouts.

## The app's controls

From the release after 1.14.2, plugins draw their UI with the app's own components from `@plugin-host/ui`: buttons, text fields, selects, check boxes and switches, settings rows, tabs, lists, info bars, badges, alerts, side panels, detail rows and a change preview, among others. The sandbox provides them like React, so they add nothing to the bundle, match the app version they run in and take their colours from the theme. Kit 4, in Bulwark 1.24, adds menus, date and time fields, tag fields, colour swatches, a chat box, Markdown, skeletons and error states, and gives every part a 44 px touch target. The [UI kit](/docs/extensions/plugins/kit) page lists every part.

```js
import { Stack, Field, Input, DialogButtons } from '@plugin-host/ui';
```

Plugin dialogs opened with `api.ui.openDialog` look like the app's own dialogs. The host draws the title, the plugin's name, the close button and the footer, and the plugin declares the footer buttons with `DialogButtons`. From the release after 1.22.2 a dialog with its own frame (`slot`) gives the frame the focus once it has started, so a field the plugin focuses then gets what the user types, also when a keyboard shortcut opened the dialog. It doesn't when the user has already moved the focus in the dialog, or when another dialog is open on top.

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
