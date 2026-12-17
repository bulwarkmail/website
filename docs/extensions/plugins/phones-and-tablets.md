---
title: Slots on phones and tablets
description: Where a plugin's panels, dialogs and actions go on a phone and a tablet, what the plugin sees, and how to check it.
order: 4
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Slots on phones and tablets

A slot that has room on a desktop doesn't always have room on a phone. Bulwark decides once, for every slot, where it goes on a phone and on a tablet, so your plugin doesn't have to. This page says what happens and what your plugin sees; the [slot catalog](/docs/extensions/plugins/slots) has the answer for each slot.

## Which device is which

Bulwark lays the app out for one of three device types, and your plugin sees the same one as `deviceType`:

| `deviceType` | Window width | What it is |
| --- | --- | --- |
| `"mobile"` | below 600 px | a phone, held either way |
| `"tablet"` | 600 to 1023 px | a tablet held upright, a narrow desktop window |
| `"desktop"` | 1024 px and wider | a desktop, a tablet held sideways |

Every slot's `shouldShow(context)` gets `deviceType` and is asked again when it changes. The panel slots and `app-page` also get it as a prop, with `hostShowsTitle` (see below). Use it to draw something narrower. Don't use it to hide your plugin on phones: the host already gives every slot a place there.

## Panels open over the whole screen on a phone

`side-panel`, `app-side-panel`, `email-detail-sidebar`, `composer-sidebar`, `composer-sidebar-right` and `navigation-rail-bottom` have no room beside the app on a phone. There, each plugin's panel opens as a view over the whole screen:

- The frame is the same one as beside the app, with `deviceType: "mobile"` and `hostShowsTitle: true`. A frame that sets `fill: true` fills the view.
- Above it the host draws a header your frame can't reach: a back arrow, the panel's title (from `api.ui.setSidePanel`, else your plugin's name), "From the plugin <name>" with the plugin mark, and a ⋮ menu that turns your plugin off.
- The back arrow, Escape (also inside your frame) and the phone's back gesture close it. The focus moves to the back arrow when it opens and goes back to what opened it.
- One plugin at a time: with two plugins offering the same panel, the user opens each from its own entry.

Where the user opens it:

| Slot | Entry on a phone |
| --- | --- |
| `side-panel` | the phone header's ⋮ menu, with your title and icon |
| `navigation-rail-bottom` | the phone header's ⋮ menu, with your plugin's name |
| `email-detail-sidebar` | the reader's More panel, and each conversation message's ⋮ |
| `composer-sidebar`, `composer-sidebar-right` | the composer's Options menu |
| `app-side-panel` | the panel button in the phone header of Calendar, Contacts, Files and Settings |

`api.ui.openPanel`, `closePanel` and `togglePanel` work on every device. On a phone they open and close the view and answer `true` or `false` as on a desktop. For `email-detail-sidebar` in a conversation the view opens for the newest message. Older plugins that fell back to a dialog when `openPanel` answered `null` now get the view instead.

Because the view covers the screen, a plugin may open it on a phone only right after the user acted on the plugin: a click or a key in one of its frames, a click on one of its actions, notices, sidebar rows or search results, or one of its shortcuts, within the last 5 seconds. Otherwise `openPanel`, `togglePanel` and `openDialog` without `anchor` reject with an error whose `code` is `user_action_required`. Open panels from a click, and show a reader notice or a toast when something happens on its own:

```js
try {
  await api.ui.openPanel('email-detail-sidebar');
} catch (err) {
  if (err.code === 'user_action_required') await api.ui.setReaderNotices(ref, [{ id: 'ready', text: t('summary_ready'), actions: [{ id: 'open', label: t('open') }] }]);
  else throw err;
}
```

`app-side-panel` keeps its older way: a plugin with an `onAction` hook is asked first (surface `app-side-panel`, actionId `open`, context `{ view, context }`). When it opens a dialog of its own, that dialog shows. When it opens none within 3 seconds, or has no `onAction` hook, the host's view opens.

## Dialogs on a phone

A dialog you open with `api.ui.openDialog` fills the screen on a phone, as the app's own large dialogs do:

- `width` is ignored. Design the dialog's content to work at 360 px.
- The header (your title, "From the plugin <name>", the ⋮ menu, Close) stays at the top. The buttons you declare with the kit's `DialogButtons` are drawn by the host at the bottom, 44 px high and side by side, where a thumb reaches them.
- A dialog with `anchor` (a popover on a desktop) is a sheet from the bottom instead.
- `api.ui.confirm`, `alert` and `prompt` are sheets from the bottom with their buttons at the bottom.
- When the keyboard comes up, the dialog stands on it, so the field being typed in stays visible.
- Back, Escape and a swipe down on a sheet's handle close it, like Cancel.

On every device, Tab and Shift+Tab stay inside a dialog, also when the focus leaves your frame at its last or first control.

## Actions on a phone

Buttons go where the user's thumb finds them: the top bar's into the phone header's ⋮ menu, the reader's into its More panel and each conversation message's ⋮, a row's into the row's menu (a long press), the selection bar's into its ⋮, the composer's into Options. Nothing is hover-only. See [Actions](/docs/extensions/plugins/actions) for how they fold on narrower desktops too.

## Tablets

On a tablet held upright (`"tablet"`) the panels stay panels where they have room:

- `side-panel`: beside the mail with its rail, 200 to 500 px wide.
- `email-detail-sidebar`: beside the message while the message keeps 480 px; else folded, and opened over the message from its button.
- `app-side-panel`: beside the view while the view keeps 480 px, else over it. In Settings, which is laid out like a phone below 1024 px, it opens over the whole screen as on a phone.
- `composer-sidebar` and `composer-sidebar-right`: beside the composer while the composer keeps 560 px; else folded behind its Show button in the composer's header, and opened over the message text.

A tablet held sideways is a desktop.

## Other changes on phones

- `app-top-banner`: the host's name chip beside the banner is the plugin mark alone on a phone (a tap shows the plugin's name and the way to turn it off), so your banner gets the width. Keep the banner to one or two lines at 360 px. It is at most 120 px high, and all banners together take at most 30% of the screen; the rest wait behind a row that names them.
- `reader-selection-menu`: a touch screen has no right-click. Once text is selected, a Selection actions button at the bottom of the screen opens the same menu, with your entries; the system's own bar with Copy stays at the selection.
- `attachment-actions`: drawn on each attachment of a conversation message too.
- `toolbar-actions`: on a phone the frame sits in the top bar of a single message and pushes the reader's buttons into More; a conversation has no such row. Use `reader-actions`, which every device lists.
- `composer-selection-menu`: only where the browser opens a menu on a long press (Android). iOS has no way to reach it.

## Checking your plugin on a phone

- Open the browser's device toolbar at 360 and 390 px with touch on, and open every place your plugin draws.
- Every control you draw is at least 44 px to hit. The kit's parts are.
- Nothing is hover-only: hover buttons don't exist on a touch screen.
- Use `hostShowsTitle` to leave out a title the host already shows. The kit's `PageHeader` does this by itself.
- Open your panels and dialogs from a click, and check what happens when they open on their own (`user_action_required`).
