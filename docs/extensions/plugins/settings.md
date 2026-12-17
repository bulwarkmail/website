---
title: Settings and configuration
description: The settingsSchema and configSchema of a Bulwark plugin, every field type and option, and how the host draws and checks the forms.
order: 7
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Settings and configuration

A plugin declares its settings in `manifest.json`, and the host draws the forms with the rows and controls of the app's own settings pages. Most plugins need no settings frame at all.

- **`settingsSchema`**: what each user sets for themselves, on the plugin's page under Settings > Add-ons. The plugin reads it with `api.plugin.getSettings()` (or `api.plugin.settings`) and hears changes through `api.plugin.onSettingsChange`. With settings sync on, the values follow the account to the user's other browsers, except `secret` fields.
- **`configSchema`**: what the administrator sets for everyone, on the plugin's page in the admin console, under Settings, with a Save button. The plugin reads it with `api.config.get()` and hears changes through `api.config.onChange`. Fields of type `secret` never reach the plugin or the browser; the server uses them through `credentials`.

Both take the same fields. In `configSchema` a field may leave out `default`.

## How the form behaves

- Switches and choices save at once. Text, secrets and numbers save when the field is left or Enter is pressed, and when the page is left with a change still typed. There is no Save button on the user's side.
- A value that fails a check isn't saved. The field says under itself what is wrong and how to fix it, and keeps what was typed.
- Every value the plugin gets is valid: numbers inside `min` and `max`, a select value among its options, a list of strings. A stored value that no longer fits, such as a removed option, gives the default.
- A change reaches the running plugin at once.
- The plugin's page has **Details**, folded: version, author, where it came from, permissions, **Reset settings** (while something differs from the defaults) and **Remove** (for plugins the user installed). Connected accounts are listed with **Disconnect**.
- A plugin that also has a `settings-section` slot gets its frame under the form, on the same page, with no heading of the host's between them.
- Texts go through the plugin's own `locales`: `label`, `description`, `placeholder`, `unit`, `group`, `help`, `error` and option labels. A text that is a key in the tables is shown translated, any other text as written. The plugin's `name` and `description` are looked up the same way.

## Field types

### boolean

A switch at the end of the row, also on a phone.

```json
"notify": { "type": "boolean", "label": "settings.notify", "default": true }
```

### string

One line, or a text box under the label with `multiline`.

```json
"uploadFolder": { "type": "string", "label": "setting.uploadFolder", "default": "Mail attachments", "placeholder": "Mail attachments" },
"signature": { "type": "string", "label": "settings.signature", "default": "", "multiline": true }
```

### number

A number field with an optional unit after it. A decimal comma is taken.

```json
"size": { "type": "number", "label": "settings.size", "default": 160, "min": 16, "max": 512, "step": 8, "unit": "px" }
```

### select

A dropdown. Options are plain values, or `{ value, label }` when the value is a code. A plain string option shows the string itself, or its translation when it is a key in `locales`. In `configSchema` a select without `default` starts on "Choose".

```json
"rating": {
  "type": "select", "label": "settings.rating", "default": "g",
  "options": [{ "value": "g", "label": "rating.g" }, { "value": "pg", "label": "rating.pg" }, "x"]
}
```

### secret

A masked field with a show button. In `configSchema` the value stays on the server and is used through `credentials`. In `settingsSchema` the value stays in the browser it was typed in: settings sync doesn't carry it to the user's other browsers or to the server. It isn't encrypted on the device, and the plugin reads it like any other setting. For a secret the server should hold, use a credential (`credentials` with `"scope": "user"`) instead: the user connects it once and the plugin reaches the service through the proxy without ever seeing it.

```json
"personalToken": { "type": "secret", "label": "settings.token", "default": "", "placeholder": "abc123" }
```

### list

Entries as tags in one field, as wide as the page. Enter, a comma, a semicolon or leaving the field adds what is typed, a pasted list is split, each tag has a remove button, and Backspace in the empty field removes the last tag. The value is an array of strings without duplicates.

`items` says what an entry is:

- `text` (default): any text, trimmed.
- `email`: an address, stored in lower case.
- `domain`: a domain such as `example.org` or `*.example.org`, stored in lower case with a leading `@` dropped. `https://...` or a path is refused with a message that says to write `example.org`.

```json
"safeDomains": { "type": "list", "label": "settings.safeDomains", "default": [], "items": "domain", "placeholder": "example.org" },
"keywords": { "type": "list", "label": "Keywords", "placeholder": "confidential", "pattern": "[^,;]{1,60}" }
```

A field that changes from a comma-separated `string` to a `list` under the same key keeps the user's entries: a stored string is split at commas, semicolons and line breaks. The plugin then reads an array.

## Options

| Option | For | What it does |
| --- | --- | --- |
| `label` | all, required | The row's name |
| `description` | all | One line under the label |
| `default` | all; optional in `configSchema` | The value until the user changes it, and after Reset. A list takes an array |
| `placeholder` | string, secret, number, list | An example in the empty field, also used in pattern errors ("Write it like ...") |
| `multiline` | string | A text box under the label |
| `options` | select, required there | Values, or `{ value, label }` |
| `min`, `max` | number | The range; outside it the field says "Enter a number from 16 to 512." |
| `step` | number | Valid values are `min + n * step` (from 0 without `min`) |
| `unit` | number | Text after the field, such as `"px"` or a locale key for "days" |
| `items` | list | `text`, `email` or `domain` |
| `pattern` | string, list | A regular expression the whole value, or each list entry, must match |
| `error` | string, list | What the field says when `pattern` fails: what is wrong and how to fix it. Without it the host says the value doesn't have the expected form and shows the placeholder as an example |
| `required` | string, secret, list, number | Can't be left empty, marked with an asterisk. In `configSchema` Save refuses and names the field |
| `group` | all | A heading; fields with the same group are drawn together under it, in the order of their first field. Fields without a group come under the plugin's name (user) or under Settings (admin) |
| `visibleWhen` | all | Shown only while each named field holds the value, or one of a list of values. A field whose controlling field is hidden hides too, and one that depends on the field right above it is drawn indented under it |
| `help` | all | Text behind an info button beside the label, and with `{ text, url }` a "Learn more" link (https only) after the description |

```json
"daysBefore": {
  "type": "number", "label": "settings.daysBefore", "default": 3, "min": 0, "max": 30, "unit": "settings.days",
  "visibleWhen": { "notify": true },
  "help": { "text": "help.daysBefore", "url": "https://example.org/birthdays" }
}
```

## Patterns

A `pattern` is matched against the whole value, as if wrapped in `^(?:...)$`, in Unicode mode. Bulwark runs it in linear time, so no value can make it hang. That needs a subset of regular expressions: characters, escapes, classes, `.`, groups (named too), alternation, `*`, `+`, `?`, `{m,n}`, `^`, `$`, `\b` and `\B`. A pattern with a backreference or lookaround (`(?=`, `(?!`, `(?<=`, `(?<!`) is refused at install, and so is a repeat over 1,000, a pattern that grows too large once its repeats are written out, and one longer than 500 characters. Values longer than 2,000 characters don't match.

## What the install check refuses

A manifest is refused, with the field's path in the message, for: an unknown type, options that are not values or `{ value, label }`, a default that isn't one of the options or that its own `items` or `pattern` would refuse, `multiline` outside `string`, `step` outside `number` or not above 0, `items` outside `list`, `pattern` outside `string` and `list` or a pattern that can't be compiled under the rules above, `visibleWhen` naming a field that doesn't exist, and a `help` link that isn't https.

## Older webmails

Bulwark 1.23 and older refuse a manifest that uses `list` or `secret` in `settingsSchema`, `list` in `configSchema`, or `{ value, label }` options in `settingsSchema`. A plugin that uses them sets `minAppVersion` to `1.24.0`. The other options (`placeholder`, `multiline`, `unit`, `step`, `group`, `visibleWhen`, `help`, `pattern`, `error`, `required`) are dropped by older webmails without an error, so they need no version change.

## Reading the admin's configuration

`api.config.get()` needs no permission and returns the administrator's settings without secrets. `api.config.onChange(listener)` calls the listener with the new settings when they change, and returns a function that unsubscribes. The host looks for changes when the app refreshes the organisation's policy: when the tab comes back into view (at most once a minute) and every 15 minutes. A change the plugin makes itself with `api.admin.setConfig` arrives at once in its other frames. `api.admin.onConfigChange` is the same function under `admin`.

```js
api.config.onChange((config) => { threshold = Number(config.forceThreshold) || 5; });
```
