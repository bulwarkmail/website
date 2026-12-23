---
title: Host API
description: The plugin API methods and hooks of Bulwark 1.24, each with a short example.
order: 8
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Host API

The methods and hooks Bulwark 1.24 adds to the plugin API, each with its permission and a short example. Everything here is an addition: older calls keep working. A plugin that also runs on older webmails checks for the method first (`typeof api.translate === 'object'`) or sets `minAppVersion` to `1.24.0`. The API groups that were there before are on the [Plugins](/docs/guides/plugins#apis) page, and every method with its permission is in the [plugin guide](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md#api-reference).

Described on other pages:

- `api.ui.setReaderNotices`, `setSidebarSection`, `setKeywordBadges`, `setOfferedSlots`, and the hooks `onReaderNotices` and `onEmailDetailRows`: [Host-drawn surfaces](/docs/extensions/plugins/surfaces)
- `api.ui.setActionState` and the context of shortcuts and the command palette: [Actions](/docs/extensions/plugins/actions)
- `api.config.onChange` and `api.admin.onConfigChange`: [Settings and configuration](/docs/extensions/plugins/settings#reading-the-admins-configuration)
- the hooks `onUninstall` and `onDisconnect`: [Lifecycle](/docs/extensions/plugins/lifecycle)

## Limits on writing calls

From the release after 1.25.0, each plugin has a limit on the calls that write. A call over the limit rejects with "too many calls".

| Calls | Limit |
| --- | --- |
| Calendar events, tasks, contacts and address books | 1,000 in 10 minutes, counted for each of the three |
| Templates | 500 in 10 minutes |
| Message keywords | 6,000 a minute |
| Blob uploads | 300 a minute |
| Tag definitions, Sieve scripts | 120 a minute each |
| Identities, new filters | 60 a minute each |
| Settings | 30 a minute |
| Out of office, answers to invitations | 10 a minute each |

## Translation

`api.translate` translates through the translation service the administrator set up on the server, their own LibreTranslate. The plugin never names the route, the service or its address. It needs the `translate` permission, which the consent dialog shows as high risk because message text leaves the browser. Declare it in `optionalPermissions`: a webmail that doesn't know it would refuse the install if it were in `permissions`.

### api.translate.text({ text, html, to, from })

Pass `text` or `html`, not both; HTML is turned into plain text in the browser first. `to` is a language code (`en`, `pt-BR`), `from` a code or `auto` (the default). At most 5,000 characters per call and 30 calls a minute per plugin; the server also limits each user to 30 a minute and 300 an hour. It resolves to `{ text, from, to }`, with `from` the detected language when you didn't give one.

```js
try {
  const { text } = await api.translate.text({ text: email.text.slice(0, 5000), to: api.i18n.getLocale() });
  show(text);
} catch (err) {
  if (err.code === 'not_configured') showNote(t('ask_admin'));
  else if (err.code === 'rate_limited' || err.code === 'timeout' || err.code === 'failed') showRetry();
}
```

It rejects with an error named `TranslateError` whose `code` is one of:

| `code` | Meaning |
| --- | --- |
| `not_configured` | No translation service on this server. Tell the user to ask their administrator |
| `rate_limited` | Too many calls; try again later |
| `too_long` | More than 5,000 characters |
| `empty` | No text to translate |
| `timeout` | The service didn't answer in time |
| `failed` | The service refused or failed |

### api.translate.languages()

Resolves to `{ available, provider, languages }`. `available` is false when no service is set up, `provider` is `libretranslate` or `null`, and `languages` lists the codes the service takes. Ask it once to hide a translate button on a server without a service.

```js
const { available } = await api.translate.languages();
if (!available) await api.ui.setOfferedSlots([]);
```

### api.translate.detect({ text, html })

Guesses the language in the browser and sends nothing. Resolves to `{ language }`, a two-letter code or `null`. Short or mixed text can be guessed wrong.

```js
const { language } = await api.translate.detect({ text: draftText });
```

### The language of a message

Every message view a plugin gets has, when known, `language` (what the mail declares: its Content-Language, else the HTML's `lang`) and `detectedLanguage` (the same local guess `detect` makes). They need `email:read`, like the rest of the view.

```js
const lang = email.language ?? email.detectedLanguage;
if (!lang || lang.startsWith(api.i18n.getLocale().slice(0, 2))) return [];
```

## Storage changes

`api.storage.onChange(key | { prefix } | listener, listener)` calls the listener in every frame of the plugin and its background when a key changes: a set or remove in any of its frames, another tab, or another browser of the account for keys kept with `{ sync: true }`. Only the signed-in account's keys. The listener gets `{ key, value, removed }`, and the call returns a function that unsubscribes. No permission. Use it instead of reading storage on a timer.

```js
api.storage.onChange('verdict:' + emailId, ({ value }) => setVerdict(value));
api.storage.onChange({ prefix: 'note:' }, () => reloadNotes());
api.storage.onChange((change) => console.log(change.key));
```

## Confirm and alert with a list, a checkbox or a link

`api.ui.confirm` and `api.ui.alert` take these options, all optional:

| Option | What it adds |
| --- | --- |
| `items` | Lines under the message, such as recipients or files, at most 100 |
| `detail` | A smaller paragraph under the list |
| `checkbox` | `{ label, checked }`: a checkbox above the buttons |
| `link` | `{ label, url }`: an http or https link under the text, opened like `api.ui.openExternalUrl`; the dialog stays |

Without `checkbox` the answer is as before: `confirm` resolves to `true` or `false`, `alert` to nothing. With it, `confirm` resolves to `{ confirmed, checked }` and `alert` to `{ checked }`. Escape gives `{ confirmed: false, checked }` with the checkbox as it was set up.

```js
const { confirmed, checked } = await api.ui.confirm({
  title: t('reply_all_title', { count }),
  items: recipients,
  detail: t('external_note'),
  checkbox: { label: t('dont_ask_thread') },
  confirmLabel: t('reply_all'),
});
```

On a phone these dialogs are sheets from the bottom.

## A prompt that checks its answer

`api.ui.prompt` takes `validate(values)`, which runs in the plugin's frame when the user submits, before the dialog closes. Return or resolve to `null` when the values are fine, a string for a message under the fields, or `{ fieldName: message }` for messages under single fields. The dialog stays open, the submit button is busy while it checks, and typing clears the message. A validator that throws or takes longer than 30 seconds shows "The plugin couldn't check this. Try again." and the dialog stays.

```js
const values = await api.ui.prompt({
  title: t('unlock'),
  fields: [{ name: 'passphrase', label: t('passphrase'), type: 'password', required: true }],
  validate: async ({ passphrase }) => (await tryUnlock(passphrase)) ? null : { passphrase: t('wrong_passphrase') },
});
```

## Header fields without the body

`api.email.getHeaders(emailId, names, accountId)` (`email:read`) reads 1 to 20 header fields of a message without its body. It resolves to `{ [name]: string[] }`, the values in order and decoded as text, without the fields the message lacks. An unknown message is refused.

```js
async onNewEmailReceived(email) {
  const headers = await api.email.getHeaders(email.id, ['List-Unsubscribe'], email.accountId);
  if (headers['List-Unsubscribe']) await api.email.setKeyword(email.id, '$newsletter', email.accountId);
}
```

## Opening an event

`api.ui.openEvent(event)` (`calendar:read`) opens an event as a click on it in the calendar does: in place when the calendar is on screen, else the tab moves to the calendar and opens it there. `event` is an id from `api.calendar.getEvents`, or `{ id, accountId }` for an event of a shared calendar. It resolves to `true` when the calendar took it and `false` while the app can't move the tab yet. An event the calendar can't find shows the calendar's "not found" note.

It works only right after the user clicked or typed in the plugin: in one of its frames, or on one of its actions, notices, sidebar rows or shortcuts, within 5 seconds. Otherwise it is refused. At most 10 calls a minute, refused ones included.

```js
async onAction({ surface, actionId }) {
  if (surface === 'sidebar-rows' && actionId.startsWith('event:')) await api.ui.openEvent(actionId.slice(6));
}
```

## Copying to the clipboard

`api.ui.copyText(text)` puts 1 to 100,000 characters on the clipboard and shows the app's "Copied" toast. When the browser refuses, it shows "Couldn't copy to the clipboard. Try again." and resolves to `false`. No permission. Like `openEvent`, it works only right after the user clicked or typed in the plugin, and otherwise rejects. At most 20 calls a minute, refused ones included.

```js
<Button onClick={() => api.ui.copyText(link)}>{t('copy_link')}</Button>
```

## Mail accounts that change

`onMailAccountsChange(accounts)` (`account:read`) is called with the list `api.user.getMailAccounts()` returns when it changes: another login becomes active, or the server confirms which accounts are team mailboxes, which can come a while after sign-in. It isn't called for the list as it was when the plugin started.

```js
export const hooks = {
  onMailAccountsChange: (accounts) => setTeams(accounts.filter((a) => a.kind === 'group')),
};
```

## The composer in send and draft hooks

`onComposeSend`'s request and `onBeforeDraftAutoSave`'s draft carry the `composerId` of the composer they come from, as `onBeforeEmailSend`, `onTransformOutgoingEmail` and `onAfterEmailSend` already did. In the draft it is read-only and isn't saved.

```js
async onBeforeDraftAutoSave(draft) {
  draft.subject = prefixFor(draft.composerId) + draft.subject;
  return draft;
}
```

## Attachments of team and shared mailboxes

A click in `attachment-menu` carries `accountId` (with `email:read`) when the message is in a team or shared mailbox, as on `message-row-actions` and `reader-actions`. Pass it on to `api.email.getAttachment`.

```js
async onAction({ surface, context }) {
  if (surface === 'attachment-menu') await save(await api.email.getAttachment(context.emailId, context.blobId, context.accountId));
}
```

## Row badges

`api.ui.refreshRowBadges()` no longer drops calls that come within a second of the last refresh: they are gathered into one refresh when the second is over. Call it whenever your badges change, without a wait of your own.

```js
api.storage.onChange({ prefix: 'assignee:' }, () => api.ui.refreshRowBadges());
```

## Links the app draws

Links the webmail draws in its own page, in plain-text message bodies, calendar descriptions, team notes and the out-of-office preview, go through `onBeforeExternalLink` like links in HTML bodies: a click, a middle click, "Open link in new tab" and dragging. So do the links of a plugin's detail rows and of the `help` text of its settings. Nothing changes for a link check plugin.

## Avatars

`onAvatarResolve` is asked wherever an avatar shows: list rows in every layout, the reader, conversations, the contact hover card, search and phones. The host asks once per address while an avatar for it is on screen, and remembers the answer in the browser per account for the next page load: a picture for 7 days, "no picture" for a day, at most 500 addresses, web addresses only. A remembered picture is drawn only while the plugin that gave it is installed and on, in the same version and with the same settings. Nothing changes in the hook. A brand logo (BIMI) and a contact photo still come first.

```js
export const hooks = {
  onAvatarResolve: async (url, { email }) => url ?? `https://www.gravatar.com/avatar/${await sha256(email)}?d=404`,
};
```
