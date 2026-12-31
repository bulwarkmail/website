---
title: Actions
description: Buttons and menu entries a plugin declares as data, how Bulwark orders them, folds them into More and draws them before the plugin has started.
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Actions

An action is a button or menu entry the plugin declares as data with `api.ui.setActions(surface, actions)`. The host draws it in its own style on the surface, with the permission the [slot catalog](/docs/extensions/plugins/slots) names, and a click reaches the plugin's `onAction` hook with the surface's context.

```js
await api.ui.setActions('reader-actions', [
  { id: 'assign-me', label: t('assign_to_me'), icon: 'user-check', primary: true, static: true },
  { id: 'done', label: t('mark_done'), icon: 'check', notKeyword: '$done' },
]);

export const hooks = {
  async onAction({ surface, actionId, context }) {
    if (surface === 'reader-actions' && actionId === 'assign-me') await assign(context.emailId, context.accountId);
  },
};
```

A surface takes up to 8 actions per plugin. Calling `setActions` again replaces them.

## Fields

| Field | What it does |
| --- | --- |
| `id`, `label` | Required. The label is up to 60 characters |
| `icon` | A host icon name. Without one, menus leave the icon's place empty and an icon-only button shows its label |
| `order` | Lower comes first, 100 by default |
| `primary` | The plugin's main action on the surface (see below) |
| `static` | The action looks the same whatever the plugin does, so the host may draw it before the plugin has started (see below) |
| `description` | A second line on menu surfaces, up to 120 characters |
| `danger` | Drawn in red |
| `checked` | A check item on menu surfaces, ticked or not |
| `pressed` | A toggle button on button surfaces; in a menu it shows as a tick |
| `badge` | A count on the button or after the menu label; 0 shows none, above 99 "99+" |
| `disabled` | Greyed out and not clickable, on the composer's surfaces |
| `shortcut` | A key combination on surfaces that bind one, such as `composer-toolbar-actions` while the composer has focus |
| `mailboxRoles`, `accounts` | Only for folders with these roles, or messages in the user's own, a team or a shared mailbox |
| `hasKeyword`, `notKeyword` | Only for messages with, or without, this keyword; a trailing `*` matches the start |
| `hasBadge`, `notBadge` | Only for rows with, or without, one of the plugin's row badges with this key |
| `mimeTypes` | Only for attachments or files of these types |
| `acceptNoBlobId` | After 1.26.4: also for attachments that have no blob ID, such as those of a decrypted message or a `winmail.dat`. The plugin gets their name, type and size, and can't fetch the content. Without it the action isn't shown on them |
| `hasMeetingLink`, `notMeetingLink` | Only for events with, or without, such a meeting link (see [Buttons on events](/docs/extensions/plugins/surfaces#buttons-on-events)) |
| `protects` | `sign` or `encrypt`: a ticked composer entry that makes the message signed or encrypted, which stops proofreading. Only with `crypto:full` or `email:raw-send` |

## The main action

`primary: true` marks the plugin's main action on a surface. It comes first among the plugin's buttons, is the first shown on a row's hover, and in a bar that folds into More it is the last of the plugin's buttons to go. The app's own buttons still stay longer than any plugin's.

## Folding into More

Plugin buttons stand in a toolbar while it has room for them, after the app's own. Those that don't fit go into that toolbar's own menu, as a section named after the plugin at its end:

- the top bar: its ⋮ (in the **Full width** layout a ⋮ after the buttons), on a phone the phone header's ⋮
- the reader: its More menu, on a phone the More panel and each conversation message's ⋮
- the selection bar: its ⋮
- a message row: the first two on hover, all of them in the row's right-click menu, on a phone the row's menu
- the composer's top bar, tools row and formatting buttons: the composer's Options menu (the formatting toolbar first puts them behind its own More)
- the task toolbar: the calendar toolbar's ⋮, on a phone a ⋮ after the buttons

There is no separate plugin button for overflow. Give every action an icon and a short label, so it works both as a button and as a menu entry.

## Drawn before the plugin has started

The host remembers each plugin's actions from its last start, per account and plugin version, and draws them with the toolbar on the next page load, before the plugin is up. It does that only for actions that can't be stale:

- An action with `static: true` is always drawn from the last start.
- Without `static`, an action with `pressed`, `checked`, `badge` or `disabled` waits for the plugin, since its state may have changed.
- An action with `hasBadge` or `notBadge` always waits, since the badges come from the plugin.

A click on an action drawn this way waits up to 15 seconds for the plugin, with the button busy, and then goes through. If the plugin isn't up by then, a toast says "<Plugin> isn't ready yet. Try again in a moment." The remembered actions are removed at sign-out, when the plugin fails to start, with a new version, and with the plugin.

## State per composer

On composer surfaces an action can look different in each open composer, such as Encrypt ticked in one draft and not in another. `api.ui.setActionState(surface, actionId, { composerId, checked, pressed, label, description, disabled })` sets it for one composer, on top of what `setActions` declared. `{ composerId }` alone goes back to the declared state, and the state goes when the composer closes. It needs the surface's permission and works on `composer-options-menu`, `composer-send-menu`, `composer-attach-menu`, `composer-toolbar-actions`, `composer-header-actions`, `composer-format-actions` and `composer-selection-menu`.

```js
async onAction({ surface, actionId, context }) {
  if (actionId === 'encrypt') {
    const on = !encryptByComposer.get(context.composerId);
    encryptByComposer.set(context.composerId, on);
    await api.ui.setActionState(surface, 'encrypt', { composerId: context.composerId, checked: on });
  }
}
```

Proofreading follows the ticks per composer: an encrypted draft stops being checked only in its own composer.

## Shortcuts and the command palette

A shortcut's handler and a click in the command palette get the same context: `view` (`mail`, `calendar`, `contacts`, `files`, `tasks`, `settings`, `plugin-page` or `other`), `composerId` of the composer that has the focus, and with `email:read` the open message's `emailId`, its `accountId` when it isn't the user's own, and the text selected in it as `selection` (`{ text }`). The palette reads them when it opens.

```js
export const shortcuts = {
  task: {
    keys: 'Alt+Shift+T',
    label: 'Task from message',
    handler: ({ emailId, accountId }) => emailId && makeTask(emailId, accountId),
  },
};
```
