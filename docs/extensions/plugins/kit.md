---
title: UI kit
description: Every part of @plugin-host/ui, the host's own components for plugin frames, in kit version 4.
order: 5
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# UI kit

Plugins draw their frames with the app's own components from `@plugin-host/ui`. The sandbox provides them like React, so they add nothing to the bundle, match the app version they run in and take their colours, density and text size from the user's settings. A plugin with its own CSS for something the kit draws looks out of place: use the kit, and ask for a part in the [plugins repository](https://github.com/bulwarkmail/plugins) when one is missing.

```js
import { Stack, Field, Input, Menu, DateField, KIT_VERSION } from '@plugin-host/ui';
```

Bulwark 1.24 ships kit version 4. A plugin that also runs on older webmails checks `KIT_VERSION >= 4` before it uses a part marked kit 4 below. A background frame gets the same names as stand-ins, so importing the kit there doesn't fail.

## What every part does

- **Touch:** every part you can click is at least 44 px to hit on a touch screen, and with a mouse when the user turns on **Large targets** under Settings > Accessibility. The drawn size stays the same (the hit area is transparent), except fields, tabs and selects, which grow to 44 px.
- **Density and text size:** `ListRow`, `Toolbar` and `SidebarRow` follow the list density (a `ListRow` is 40 px for one line at the default, 24 px compact, 48 px comfortable, 52 px with a subtitle). All text is in rem, so the text size setting scales it. Both change in a running frame at once.
- **Row actions:** a `RowAction` inside a `ListRow` shows on hover, on focus and when the row is selected, and always on touch screens and with Large targets on. Outside a `ListRow` it always shows.
- **Icons:** `Icon` takes Tabler names. Arrows and chevrons are mirrored in right-to-left languages. Common action icons draw at once; others load with the full set.
- **Links:** `Link` and links in `Markdown` open through the host, in a new tab and through the user's link checks. Only http and https; anything else is shown as text.

## Layout and text

| Part | Props | Use |
| --- | --- | --- |
| `Page` | `flush`, `wide` | The root of an app page |
| `PageHeader` | `title`, `description`, `actions`, `icon` | A page's title row; leaves the title out when the frame's `hostShowsTitle` is true |
| `Panel` | | The root of a side panel |
| `Section` | `title`, `description` | A group of settings rows |
| `SectionHeader` (kit 4) | `title`, `detail`, `actions`, `foldable`, `open`, `defaultOpen`, `onOpenChange` | A group with a count, buttons or a fold: `<SectionHeader title="Done" detail={3} foldable>{rows}</SectionHeader>` |
| `Stack` | `gap` | Children one under the other |
| `Row` | `gap`, `wrap`, `justify`, `align`, `grow`, `fill` | Children side by side; with `fill` they line up at the top |
| `Divider` | | A line between groups |
| `Heading` | `level` (2, 3 or 4) | A heading |
| `Text` | `tone` (with `warning`), `size`, `weight`, `truncate`, `preLine`, `inline` | Text; `preLine` keeps line breaks, `inline` draws a span for a line that mixes weights |
| `Markdown` (kit 4) | `children` or `text`, `streaming` | Paragraphs, headings, lists, quotes, code, links; never HTML. Loads on first use |
| `Tooltip` (kit 4) | `text`, `children` | A tooltip the way the app sets one |

```js
<Text>Sent <Text inline weight="medium">23:40</Text> their time</Text>
```

## Buttons and menus

| Part | Props | Use |
| --- | --- | --- |
| `Button` | `variant`, `size`, `icon`, `busy`, button attributes | A button |
| `LinkButton` | `icon`, button attributes | A button that looks like a link |
| `BarButton` | `icon`, `onClick`, `active`, `busy`, `disabled` | A button in a panel's bar |
| `Toolbar`, `ToolbarButton`, `ToolbarSpacer` | `icon`, `label`, `compact`, `active`, `danger`, `busy`, `disabled`, `onClick` | A row of tool buttons |
| `Menu` (kit 4) | `items`, `label`, `onSelect`, `icon`, `text`, `variant` (`toolbar`, `row` or `button`), `align`, `disabled` | A menu the host draws, a sheet on phones |
| `FileButton` (kit 4) | `onFiles`, `accept`, `multiple`, `children`, `icon`, `variant`, `size`, `disabled`, `busy` | A button that picks files |
| `DialogButtons` | `buttons`, `onClick` | The footer buttons of a plugin dialog, drawn by the host |

A `Menu` item is `{ id, label, icon, kind, checked, danger, disabled, hint, shortcut, onSelect }`, with `kind` one of `item`, `check`, `radio`, `separator` or `header`. `hint` is a second line, and `shortcut` is hidden on touch screens. Menus have no submenus.

```js
<Menu label="Board actions" items={[
  { id: 'rename', label: 'Rename', icon: 'pencil', onSelect: rename },
  { kind: 'separator' },
  { id: 'delete', label: 'Delete', icon: 'trash', danger: true, onSelect: remove },
]} />
```

## Fields and choices

| Part | Props | Use |
| --- | --- | --- |
| `Field` | `label`, `hint`, `error`, `required` | A label, a hint and an error around a control |
| `Input`, `Textarea` | input attributes | Text |
| `SearchInput` | `value`, `onChange`, `placeholder`, `label` | A search field |
| `Select` | `options`, `onChange(value)`, `block`, select attributes | A dropdown like the settings' |
| `Combobox` | `options`, `value`, `onChange`, `placeholder`, `disabled`, `block`, `multiple`, `clearable` | A dropdown with typing, its list drawn by the host |
| `Checkbox` | `checked`, `onChange`, `label`, `hint`, `disabled` | A check box |
| `Switch` | `checked`, `onChange`, `disabled`, `label` | A switch |
| `Segmented` | `value`, `options`, `onChange`, `label` | A few choices side by side |
| `Tabs` | `value`, `tabs`, `onChange`, `label` | Tabs |
| `SettingRow` | `label`, `description`, `htmlFor` | A settings row with its control at the end |
| `DateField` (kit 4) | `value` (`yyyy-mm-dd`), `onChange`, `min`, `max`, `placeholder`, `disabled`, `ariaLabel` | A date typed in the user's format, with a month grid |
| `TimeField` (kit 4) | `value` (`HH:mm`), `onChange`, `step` (15), `placeholder`, `disabled`, `ariaLabel` | A time in the user's 12 or 24 hour format; "2pm" and "1430" work |
| `TagInput` (kit 4) | `value`, `onChange`, `placeholder`, `label`, `validate`, `normalize`, `max`, `disabled` | A list of entries as tags, the field a `list` setting uses |
| `ColorSwatchPicker` (kit 4) | `value`, `onChange`, `rows` (`all` or `base`), `label` | The app's tag colours, as keys such as `red` or `red-light` |
| `ChatInput` (kit 4) | `value`, `onChange`, `onSend`, `placeholder`, `sendLabel`, `busy`, `disabled`, `maxRows`, `autoFocus`, `label`, `actions` | A chat box: Enter sends, Shift+Enter starts a line |

```js
<Field label={t('due')}><DateField value={due} onChange={setDue} /></Field>
<Field label={t('trusted_domains')}>
  <TagInput value={domains} onChange={setDomains} normalize={(v) => v.toLowerCase()} />
</Field>
```

`DateField`, `TimeField`, `ColorSwatchPicker` and `Markdown` load the first time they are drawn.

## Lists and data

| Part | Props | Use |
| --- | --- | --- |
| `List` | `label`, `columns` | A list of rows |
| `ListRow` | `title`, `subtitle`, `meta`, `icon`, `fileName`, `folder`, `selected`, `checked`, `onCheck`, `onClick`, `onDoubleClick`, `actions`, `disabled` | A row; a string `icon` is an icon name, `fileName` draws the Files app's icon for that file |
| `RowAction` | `icon`, `label`, `onClick`, `danger` | A button on a row |
| `SidebarRow` | `icon`, `leading`, `label`, `detail`, `onClick`, `title`, `ariaLabel` | A row like the mail sidebar's |
| `SidebarEmpty` | | The empty line of a sidebar section |
| `Table` | `columns`, `rows`, `summary`, `label`, `empty` | A table |
| `DetailList`, `DetailRow`, `DetailHeading` | `label`, `mono` | Label and value rows |
| `Chip` | `icon`, `leading`, `label`, `detail`, `onClick`, `onRemove`, `removeLabel`, `title` | A chip |
| `ColorDot` | `color`, `label` | A dot in a tag colour |
| `FileIcon` | `name`, `folder`, `size` | A file's icon |
| `Breadcrumbs` | `items`, `onSelect`, `label` | A folder path |
| `DiffView` | `parts`, `streaming`, `label` | A proposed change, removed words struck out |

## Status and states

| Part | Props | Use |
| --- | --- | --- |
| `Badge` | `tone`, `icon` | Small text with a dot in the tone, or the icon you pass |
| `Alert` | `tone`, `icon`, `action` | A message in a tone |
| `InfoBar` | `tone`, `icon`, `title`, `compact` | A one-line note |
| `Spinner` | `size`, `label` | A spinner; without a label it is announced as "Loading" |
| `Loading` | `label` | A centred wait for longer loads |
| `Skeleton` (kit 4) | `shape` (`lines`, `block` or `circle`), `lines`, `width`, `height`, `label` | A wait of a second or two, in the shape of what comes |
| `ProgressBar` | `value` (0 to 1, or null), `label` | Progress |
| `EmptyState` | `icon`, `title`, `description`, `actions`, `compact` | Nothing to show yet |
| `ErrorState` (kit 4) | `title`, `description`, `onRetry`, `retryLabel`, `actions`, `icon`, `compact` | Something failed: say why and how to fix it |

```js
<ErrorState
  title={t('boards_failed')}
  description={t('boards_failed_hint')}  // "Trello didn't answer. Check the address in Settings."
  onRetry={reload}
/>
```

## Props of the slot

`useSlotProps()` returns the slot's current props, such as `email`, `deviceType` or `hostShowsTitle`, and updates when they change.

## Deprecated parts

`Card` is drawn flat (a title line with its actions, the content and a line under the group, no box) and its `padded` prop does nothing; use `Section` or `SectionHeader`. A `Badge` no longer looks like a pill. `InfoBar`'s `eyebrow` is shown muted at the start of the title line; put it in `title`. A string `icon` with a dot in it on `ListRow` is still read as a file name; use `fileName`. See [Deprecations](/docs/extensions/plugins/deprecations).

## Testing

`test-utils/ui-kit.mjs` in the plugins repository has every kit 4 part with the same roles and names, for unit tests. `slot-showcase` has a kit gallery page with every part.
