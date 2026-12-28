---
title: Speed and errors
description: How Bulwark starts plugins, the rules that keep a plugin from slowing the app down, and how failures show to users and to plugin code.
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Speed and errors

Plugins never hold up sign-in, the message list or the reader. A plugin's part should be there with the surrounding UI, and a slow or broken plugin shows a quiet error in its own place and nothing else.

## When a plugin starts

On a page load, plugins start once the mail list (or the message the page opened on) is drawn and the page is idle, at most 10 seconds later. Then, a few at a time:

1. plugins with a part on every page (a sidebar section, a top banner, a list header, a page);
2. plugins that draw in the reader (a reader slot, `onReaderNotices` or `onEmailDetailRows`), the one that gave notices for the most messages lately first;
3. the other plugins the app needs from the start (`onAppReady`, list hooks, new mail, sending, settings).

A plugin whose last start showed only parts of the composer, the calendar, contacts or files, and that registered only `onEmailOpen`, `onEmailClose`, `onThreadExpand`, `onEmailContentRender`, `onAction` or shortcuts, starts when a message opens or when the page is idle, at most 3 seconds after the others. It still gets `onEmailOpen` for the message open when it comes up. A new version starts with the app the first time.

Because the list is drawn before the plugins start, `onEmailsFetched` gets the rows on screen once the plugins are up.

So a plugin that needs to start early registers the hook that needs it, and one that doesn't avoids hooks it doesn't use.

## Rules for authors

- **Draw from data you have.** Host-drawn surfaces and actions are remembered and drawn from the first render of the next page load. In a frame, draw the finished layout on the first render, from `api.storage` or memory, or a kit `Skeleton` of the same height. See [Frames](/docs/extensions/plugins/frames#height-and-the-first-render).
- **Set `placeholderHeight`** on a frame slot whose height you know, so even its first appearance doesn't move the page.
- **Mark actions `static`** when nothing of the plugin's changes them, so they are drawn before the plugin starts. See [Actions](/docs/extensions/plugins/actions#drawn-before-the-plugin-has-started).
- **Answer list hooks fast.** A list (every folder, Scheduled included) waits 300 ms for `onEmailsFetched`. A slower plugin's rows replace the shown ones when it is done, so a plugin that hides or rewrites rows makes the list change under the user; once the user has gone to another list, the late rows are dropped. `onSearchResults` waits the same 300 ms; later ids join the results.
- **Answer reader hooks within 5 seconds**, or with a busy notice first. The message never waits for a plugin: `onEmailOpen`, `onReaderNotices` and `onRenderEmailBody` for an opened message arrive after its body is drawn, a frame and an idle moment later. A message closed before that gets neither its open nor its close.
- **Reader notices are remembered.** A plugin's last notices for a message are drawn with the message's body when it is opened again, also after a reload; your new answer replaces them. Notices for a message that come after the user started reading don't move the text: the reader's scroll position moves with them.
- **Listen, don't poll.** Use `api.storage.onChange`, `api.config.onChange`, `onMailAccountsChange` and the other change hooks instead of timers.
- **`shouldShow` answers are remembered** (yes or no) per slot and device type. A slot whose plugin said yes the last times starts its frame while it asks again, so keep the answer stable.
- **No work at module level of slot code.** Frames may start ahead of need and be kept for later (see [Frames kept for later](/docs/extensions/plugins/frames#frames-kept-for-later)).
- **Keep the frame light.** Each frame loads React and the kit from the host; your own dependencies come on top. Load heavy parts on first use.

## What users see when something fails

- **A frame that fails** (its component throws, it doesn't start within 30 seconds, `shouldShow` doesn't answer within 30 seconds, or the plugin failed to start) is replaced by one muted line, "\<Plugin> could not be shown", with **Retry**. In a toolbar row it is a dimmed alert icon with that text as its title.
- **A click on an action** drawn before the plugin started waits up to 15 seconds and then says "\<Plugin> isn't ready yet. Try again in a moment."
- **A plugin that keeps failing** is turned off for that user after repeated errors. When it signs, encrypts or checks mail, sending then waits for the user: "Not sent. \<Plugin> was turned off because it kept failing." They turn it on again, or choose **Leave off** and send without it. A plugin the admin requires holds sends until it runs again.
- **Your own errors** should say why it failed and how to fix it, in the user's language. Use the kit's `ErrorState` with **Try again** in a frame, a reader notice in the reader, and never show a raw error or a stack.

## Errors in plugin code

API calls reject with a plain `Error`. Errors a plugin has to tell apart carry a `name` and a `code` to check; `instanceof` doesn't cross the sandbox.

| `name` | `code` | From | What to do |
| --- | --- | --- | --- |
| `TranslateError` | `not_configured` | `api.translate.text` | No translation service on this server: tell the user to ask their administrator |
| `TranslateError` | `rate_limited`, `timeout`, `failed` | `api.translate.text` | Offer Try again |
| `TranslateError` | `too_long`, `empty` | `api.translate.text` | Send at most 5,000 characters, and some text |
| `UserActionRequiredError` | `user_action_required` | `api.ui.openPanel`, `togglePanel`, `openDialog` on a phone | Open it from a click; show a notice otherwise (see [Slots on phones and tablets](/docs/extensions/plugins/phones-and-tablets#panels-open-over-the-whole-screen-on-a-phone)) |
| `SendUnconfirmedError` | `send_unconfirmed` | `api.jmap.sendRaw`, `submitRaw` | The message may have gone out; don't send it again |

```js
try {
  await api.ui.openDialog({ slot: 'plugin-dialog', title: t('details') });
} catch (err) {
  if (err.code !== 'user_action_required') throw err;
}
```

`api.ui.openEvent` and `api.ui.copyText` also work only right after the user acted on the plugin, and reject otherwise.
