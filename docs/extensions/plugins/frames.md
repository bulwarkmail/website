---
title: Frames
description: How Bulwark sizes, shows and names a plugin's frames, the props that tell a frame where it is, and the line it shows when a frame fails.
order: 2
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Frames

A frame slot runs the plugin's own React component in a sandboxed iframe (`exports.slots[name]`). Use one where the layout needs it: a panel, a page, a dialog, a settings editor for records. For a notice, a list of rows or a few buttons, a [host-drawn surface](/docs/extensions/plugins/surfaces) or an [action](/docs/extensions/plugins/actions) is lighter and appears sooner.

A frame has no edge, background or padding of its own: the document is transparent and takes the theme, dark mode, density, text size, language and text direction from the page the moment they change. Draw everything with the [UI kit](/docs/extensions/plugins/kit), so the frame can't be told apart from the app around it.

## Height and the first render

The host keeps a frame's place at the height it had the last time, from the first paint, and hides the frame until its component has rendered once. So a frame that draws its finished layout on the first render appears without moving the page.

- Draw the finished layout on the first render, or a kit `Skeleton` of the same height while data loads. Data you can remember (in `api.storage` or memory) shows without a wait.
- Content as tall or taller than the kept height applies at once. Content that is shorter, or empty, keeps the kept height for up to 1.5 seconds for the data that usually follows, then the frame takes its own height. The frame moves at most once.
- The first time a slot is drawn on a device there is no kept height. Set `placeholderHeight` (pixels) on the slot to reserve one:

```js
export const slots = {
  'email-banner': { component: Banner, placeholderHeight: 48 },
};
```

`placeholderHeight` isn't used for slots that fill a panel (`fill: true`) or sit in a row of buttons. A slot whose `shouldShow` says no, or hasn't answered yet, reserves nothing. Heights are kept per plugin, slot and kind of place (the device type, and the page for app pages), for the installed version only: a new version starts without them.

Margins of the first and last element in the frame count towards its height. Settings sections, settings pages, the admin plugin page and app pages grow up to 10,000 px; other frames up to 2,000 px, and scroll inside past that.

## Where the frame is

Every slot's `shouldShow(context)` gets `deviceType`: `"mobile"` below 600 px, `"tablet"` from 600 to 1023 px and `"desktop"` from 1024 px. A frame slot asks `shouldShow` again when it changes.

```js
export const slots = {
  'email-detail-sidebar': {
    component: Notes,
    shouldShow: ({ deviceType }) => deviceType !== 'mobile',
  },
};
```

Don't use it to hide your plugin on phones: every slot already has a place there, described in the [slot catalog](/docs/extensions/plugins/slots). Use it to draw something narrower.

The panel slots and `app-page` (`side-panel`, `app-side-panel`, `email-detail-sidebar`, `composer-sidebar`, `composer-sidebar-right`, `app-page`) also get `deviceType` and `hostShowsTitle` as props. `hostShowsTitle` is `true` where the host already draws a title over the frame, such as the header of a full-screen view on a phone. Leave your own title out then. The kit's `PageHeader` does it by itself.

```js
function Panel({ hostShowsTitle }) {
  return <Stack>{!hostShowsTitle && <Heading level={3}>{t('notes')}</Heading>}{/* ... */}</Stack>;
}
```

## Frames kept for later

A frame may start before it is needed, when the page is idle after the plugins started, for a slot the user saw in one of their last page loads on that kind of device: the bundle runs in the frame and the component mounts only when the slot is shown. Phones, devices with little memory or few cores and data saving start none ahead of need. A frame that showed one message can be kept and shown again for the next: the component mounts afresh with the new props right after the message's body is drawn, but module-level variables keep what they had. Every sign-out and wipe ends the kept frames.

- Keep per-message data in component state, not in module scope.
- Do no work at the top level of slot code.
- A kept frame gets no answers to API calls until it is shown again, and at most 32 calls wait; more are refused at once with "The plugin's frame is parked; at most 32 calls wait".
- A `shouldShow` answer for a message is remembered while the page is open: the slot is drawn from it with the message's body and asked again behind it.

## When a frame fails

When a slot's component throws, its frame doesn't start within 30 seconds, its plugin doesn't answer `shouldShow` within 30 seconds, or the plugin failed to start, the host draws one muted line in the slot's place: "<Plugin> could not be shown", with **Retry**. In a toolbar row it draws a dimmed alert icon with that text as its title. Nothing else on the page changes, and a frame that starts later still replaces the line.

## Names and keys

Each frame has a name screen readers announce: the plugin's name and the slot's name in the user's language, such as "Translate: Message banner". A notice frame is "<Plugin>: Notice".

Tab moves into a frame in the order of the page and out again. Escape in a frame inside `side-panel`, `app-side-panel` or the reader's detail panel closes the panel and puts the focus on the button that opened it, unless the plugin handles Escape itself and calls `preventDefault`. A dialog keeps Tab and Shift+Tab inside it, also when the focus leaves your frame at its first or last control.

## Dialogs

`api.ui.openDialog` opens one of the plugin's frame slots in a dialog the host draws: the title, the plugin's name, the close button and the footer buttons you declare with the kit's `DialogButtons`. On a phone it fills the screen, `width` is ignored and the buttons are at the bottom; see [Slots on phones and tablets](/docs/extensions/plugins/phones-and-tablets#dialogs-on-a-phone).

For a question, a confirmation or a short form, `api.ui.confirm`, `alert` and `prompt` need no frame at all. They take a list of items, a detail line, a checkbox, a link and a validator; see the [host API](/docs/extensions/plugins/host-api#confirm-and-alert-with-a-list-a-checkbox-or-a-link).
