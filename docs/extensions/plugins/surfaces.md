---
title: Host-drawn surfaces
description: Notices, sidebar rows, detail rows, keyword badges, event buttons and list filters that a plugin hands Bulwark as data and Bulwark draws itself.
order: 1
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Host-drawn surfaces

On these surfaces the plugin hands the host plain data and the host draws it with its own components. No frame is involved: the part shows with the surrounding UI, follows theme, dark mode, density, text size, right-to-left layouts and phones like the app's own parts, and costs no iframe. All of them are in Bulwark 1.24 and later.

The same rules apply to every surface here:

- Text is plain text. Control and bidi override characters are removed and lengths are capped. HTML is never read.
- Icons are host icon names, the Tabler names `setActions` takes (`truck`, `file-invoice`). An unknown name shows no icon.
- Colours are tones: `neutral`, `info`, `success`, `warning` and `danger`. A plugin never passes a CSS colour.
- Each surface uses the permission of the frame slot it replaces. There is no new permission.
- A click reaches the plugin's `onAction` hook with the surface's name.

The frame slots these replace keep working. A plugin that also runs on older webmails checks for the method first, or sets `minAppVersion` to `1.24.0`.

## Reader notices

Notices above a message, drawn like the reader's own (remote content held back, a read receipt, an invitation): an icon in the tone, a title, a few lines of text, up to three actions and an optional close button. They sit under the sender check and the phishing mark and above the attachments. Warnings and dangers come first, then the rest in the plugins' order. They show in the single reader and in every unfolded message of a conversation, phones included, where the actions wrap under the text.

The `onReaderNotices(notices, { email, deviceType })` hook needs `email:read`, and the notices are drawn only for a plugin that also has `ui:email-banner`. The host asks each plugin on its own for every message the reader shows, and again once the body has loaded. Answer within 5 seconds. The message never waits for you: the notices appear when the answer comes, and a message opened again shows your last answer at once.

```js
export const hooks = {
  onReaderNotices(_notices, { email }) {
    if (!email.attachments.some((a) => /\.xml$/i.test(a.name))) return [];
    return [{
      id: 'invoice', icon: 'file-invoice', title: t('invoice_found'),
      actions: [{ id: 'show', label: t('show_invoice'), primary: true }],
      dismissible: true,
    }];
  },
  onAction({ surface, actionId, context }) {
    if (surface === 'reader-notices' && actionId === 'show') openInvoice(context.emailId, context.accountId);
  },
};
```

For slower work, such as a translation, answer at once with a busy notice and replace it later with `api.ui.setReaderNotices({ id, accountId }, notices)` (`ui:email-banner`). An empty list removes the plugin's notices for that message.

```js
await api.ui.setReaderNotices({ id: email.id, accountId: email.accountId }, [
  { id: 'tr', busy: true, text: t('translating') },
]);
```

A notice is `{ id, tone, icon, title, text, actions, dismissible, busy }`. `tone` defaults to `info`, and a notice needs a `title` or a `text`. Limits per plugin and message: 3 notices, a title of 120 characters, a text of 600 characters and 8 lines (line breaks are kept), 3 actions with labels of 40 characters. The `primary` action comes first. `busy` puts a spinner in the icon's place.

A click reaches `onAction({ surface: 'reader-notices', actionId, context: { emailId, accountId, noticeId } })`, with `accountId` only for a team or shared mailbox. The close button hides the notice for that message until the page reloads and calls `onAction` with `actionId: 'dismiss'`, so `dismiss` can't be one of your action ids.

Every plugin notice carries the plugin's name as its tooltip and in its accessible name ("Invoice found, from E-invoice"). A notice in the `success`, `warning` or `danger` tone also shows a small plugin mark at the end of its first line, so a plugin's verdict can't pass for the reader's own security notices. Info and neutral notices have no mark.

Anything richer than a title, a short text and buttons stays an `email-banner` frame.

## Sidebar rows

`api.ui.setSidebarSection(section)` (`ui:sidebar-widget`) gives the plugin a section in the mail sidebar drawn like Folders and Tags: the same header, folded the same way and remembered per plugin, and rows like the folder rows with an icon, a label and a short detail or a count at the end. Rows are 44 px high on touch screens. The section isn't shown while the sidebar is folded to icons; on a phone it is in the drawer with the folders.

```js
await api.ui.setSidebarSection({
  title: t('deliveries'),
  rows: parcels.map((p) => ({
    id: p.id, icon: 'truck', label: p.label, detail: p.eta,
    tone: p.late ? 'warning' : undefined,
  })),
  actions: [{ id: 'refresh', label: t('refresh'), icon: 'refresh' }],
  empty: t('no_deliveries'),
});
```

| Field | What it does |
| --- | --- |
| `title` | The section's heading. Without one the plugin's name shows. It wins over `api.ui.setSectionTitle` |
| `rows` | Up to 50 rows of `{ id, label, icon, detail, badge, tone, title, calendarId, color, group }` |
| `actions` | Up to 3 icon buttons beside the fold toggle, `{ id, label, icon }`; `label` is the button's name |
| `empty` | A muted line shown when there are no rows |
| `order` | The place among plugin sections, 100 by default |

Row fields: `label` up to 80 characters, `detail` up to 40, `badge` a whole number drawn like an unread count, `tone` colours the icon, and `title` is the row's tooltip, up to 6 lines and 200 characters with its line breaks kept. `calendarId` draws a dot in the icon's place in the colour the user gave that calendar, and `color` a dot in one of the 16 colours of the calendar colour picker (0 to 15); `calendarId` wins when both are given, and with a dot the icon isn't drawn. `group` is a heading of up to 40 characters drawn once over a run of rows with the same group ("Today", "Tomorrow"); screen readers get each run as a named group. Row and button ids share one space.

```js
await api.ui.setSidebarSection({
  title: t('agenda'),
  rows: events.map((ev) => ({
    id: `event:${ev.id}`, calendarId: ev.calendarId, label: ev.title,
    detail: time(ev), group: dayLabel(ev),
    title: [ev.title, ev.location].filter(Boolean).join('\n'),
  })),
});
```

A click reaches `onAction({ surface: 'sidebar-rows', actionId, context: { place } })`, with the row's or button's id as `actionId` and `place` either `row` or `header`.

While a plugin has a data section, its `sidebar-section` frame isn't drawn. `null` removes the data section, and the frame comes back if the plugin offers one.

The browser keeps what the plugin gave last, per plugin version, and draws it from the first render of the next page load, before the plugin has started. The plugin's own call then replaces it in place. A plugin that doesn't start, or gives nothing within 15 seconds of starting, has the remembered section taken down. A click on a remembered row waits up to 15 seconds for the plugin. The record is kept per account, removed at sign-out and removed with the plugin.

## Rows in the message details

The `onEmailDetailRows(groups, { email })` hook needs `email:read`, and the rows are drawn only for a plugin that also has `ui:email-details`. The host asks when a message's details open and draws the answer like the panel's own label and value rows. On narrow screens the label stands over the value. On a phone the details open for each message of a conversation from its ⋮ menu (Show details).

```js
export const hooks = {
  onEmailDetailRows(_groups, { email }) {
    const score = spamScore(email);
    return [{
      id: 'spam', category: 'authentication_security',
      rows: [
        { label: t('verdict'), value: t(score.verdict), tone: score.spam ? 'danger' : 'success' },
        { label: t('rules'), value: score.rules.join(', '), mono: true },
      ],
    }];
  },
};
```

A group is `{ id, category, title, rows }`. With a `category` (`recipients_routing`, `authentication_security`, `identifiers_threading`, `message_properties` or `mailing_list`) it is drawn after that block's own rows. Without one, or when the panel doesn't show that block for the message, it goes to the bottom under its `title`, else the plugin's name. A row is `{ label, value, tone, mono, link }`: `tone` colours the value, `mono` draws it like the message id, and `link` (http or https) makes the value a link that opens in a new tab through the user's link checks. Limits: 3 groups of 20 rows, labels of 40 and values of 500 characters. The last answer per message is kept in memory and drawn at once the next time.

## Keyword badges

`api.ui.setKeywordBadges(badges)` (`ui:message-list`) declares badges once per keyword. Every message-list row whose message has the keyword shows the badge next to the subject, in every list layout and on phones, without a call into the plugin per row. It is drawn like the kit's `Badge`: small text after a dot in its tone, or its icon in the tone.

```js
await api.ui.setKeywordBadges([
  { keyword: '$einvoice', label: t('e_invoice'), icon: 'file-invoice', tone: 'info' },
]);
```

A badge is `{ keyword, label, icon, tone, title }`, at most 20. The keyword is matched without regard to case. A badge needs a label or an icon, and an icon-only badge needs `title` as its accessible name. Labels are up to 32 and titles up to 200 characters. Keyword badges come before the badges of `onEmailListItemRender`, and a row shows at most 3 badges in all. They are remembered like the sidebar rows and drawn from the first render of the next page load. An empty list removes them.

Set keywords with `api.email.updateKeywords`, which updates the row at once. A keyword set with `api.email.setKeyword` shows its badge only after the list's next refresh.

## Buttons on events

`calendar-event-actions` (the event form) and `calendar-event-detail` (an event's details) take buttons as data too, with `api.ui.setActions` and the permission `ui:calendar-action`. The form draws them under the meeting link field, the details under the meeting link: outlined, with icon and label, wrapping onto more lines, 44 px high on touch screens.

```js
await api.ui.setActions('calendar-event-actions', [
  { id: 'add', label: t('add_meeting'), icon: 'video', notMeetingLink: '*' },
]);
await api.ui.setActions('calendar-event-detail', [
  { id: 'join', label: t('join_moderator'), icon: 'door-enter', hasMeetingLink: `${serverUrl}/` },
]);

export const hooks = {
  async onAction({ surface, actionId, context }) {
    if (surface === 'calendar-event-actions' && actionId === 'add') {
      return { virtualLocation: await createRoom(context.eventData?.title) };
    }
  },
};
```

A click in the form reaches `onAction` with `eventData` (with `calendar:read`: title, description, start, end, isAllDay, location, virtualLocation, calendarId, uid, attendees). The answer may fill the meeting link field with `{ virtualLocation }`, an http or https link without user name or password, at most 2,000 characters, and the location with `{ location }`, at most 500 characters. The button is busy until the answer, at most 30 seconds. A click in the details reaches `onAction` with `event`.

`hasMeetingLink` shows a button only for an event whose meeting link starts with that address, or has any meeting link with `"*"`. `notMeetingLink` does the opposite. The host checks them against the event as shown, and in the form as the user types, without asking the plugin. The meeting link is the event's meeting link field, else the link of a known meeting service in its location or description. Both take at most 200 characters, with no user name or password. On other surfaces such an action is hidden. The event a plugin reads (`calendar.getEvents`, the detail slot's `event`) carries the same link as `virtualLocation`, or `''` without one.

## List filters

`api.ui.setListFilters(filters)` (`ui:message-list`) offers up to 4 keyword filters per plugin as chips in the list header, drawn the same way as the team mailbox filters. On phones the row of chips scrolls sideways. A filter is `{ id, label, hasKeyword, notKeyword, accounts, mailboxRoles, order }`. The `icon` field is still accepted but no longer drawn.

## Offering slots without a reload

`api.ui.setOfferedSlots(slots)` narrows which of the plugin's declared frame slots the host shows. It needs no permission, since it only takes slots away. The host takes the slots not listed down at once and puts them back when they are listed again; `null` offers every declared slot. A name that isn't a slot is refused, and a slot the plugin didn't declare stays absent. A slot taken away frees what it held: an `email-detail-sidebar` that isn't offered no longer reserves the reader's side panel.

The list is kept per plugin and account (another account signed in on the same browser has its own), so the next page load offers only those slots from the first render. Call it in `activate` and whenever the setting that decides it changes:

```js
async function applyPosition(settings) {
  await api.ui.setOfferedSlots([settings.position === 'sidebar' ? 'sidebar-section' : 'email-detail-sidebar']);
}

export async function activate() {
  await applyPosition(api.plugin.settings);
  api.plugin.onSettingsChange(applyPosition);
}
```

## Day labels

`api.ui.setDayLabels` puts short labels under the day names of the calendar and dots on the small month calendar (`calendar-day-header`, `mini-calendar-marks`). On a phone the month view shows a dot instead of the label.
