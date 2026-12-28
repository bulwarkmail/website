---
title: Add-ons
description: Where plugins show up in Bulwark, their pages in Settings, how they work on a phone, and the Translate and category tabs plugins.
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Add-ons

Plugins add things to Bulwark that aren't built in: a button on a message, a panel next to it, tabs in the inbox, a link to a service your organisation uses. Your administrator decides which plugins are available. Some are on for everyone, others you turn on yourself.

## Settings › Add-ons

**Settings > Add-ons** lists the plugins available to you, each with a switch. A plugin you turn on for the first time shows what it may do, and starts only once you allow it.

Each plugin has its own page there:

- **Its settings**, drawn like the rest of Settings. Switches and choices save at once, text when you leave the field. A value that doesn't fit says under the field what to change.
- **Connected accounts**, for plugins that work with another service, each with **Disconnect**. Some plugins revoke their access on the service when you disconnect, others say that the key you made stays there and how to delete it.
- **Details**, folded: version, author, where the plugin came from, what it may do, **Reset settings** while something differs from the defaults, and **Remove** for plugins you uploaded yourself.

When a plugin is updated, it stays on. If the new version may do more, Bulwark asks you only about what is new; until you allow it, the plugin stays off.

## Where plugins show up

Plugin buttons sit in the app's own toolbars and menus, after Bulwark's own. When a toolbar has no room for them, they move into its menu, in a section named after the plugin at the end: the **More** menu of a message, the ⋮ of the top bar and of the selection bar, and **Options** in the composer.

Notices a plugin shows above a message carry the plugin's name when you hover them. A notice that gives a verdict, such as a signature check, also has a small puzzle icon at the end of its first line, so you can tell it from Bulwark's own security notices.

When a plugin can't show its part, you see one grey line in its place, "<Plugin> could not be shown", with **Retry**. The rest of the app works as before.

## On a phone

- **Panels** of a plugin open over the whole screen, with a back arrow, the panel's title and "From the plugin" with the plugin's name at the top. Back, the phone's back gesture or Escape closes them. The ⋮ in that header turns the plugin off.
- **Dialogs** of a plugin fill the screen, with their buttons at the bottom; short questions come up as sheets from the bottom. Swipe a sheet down to cancel.
- **Plugin buttons** are in the menus: the ⋮ in the phone header, the **More** panel of a message and the ⋮ of each message in a conversation, a row's menu (press and hold the row), the selection bar's ⋮ and the composer's **Options**.
- **Selected text:** once you select text in a message, a **Selection actions** button at the bottom of the screen opens the plugins' entries for it.
- **Plugin pages** have their place in the tab bar at the bottom. When there are more than fit, the rest are under **More** there.

## Translate

The Translate plugin offers a translation for mail in another language than yours. Above such a message a notice says "This message is in Swedish", with **Translate**. The translation takes the message's place, with **Show original** to switch back, and a message you open again shows its translation at once. Long messages are translated up to their first 20,000 characters, and the notice says when only the first part was.

Text goes only to the translation service your administrator runs for your organisation. When there is none, the notice says "Translation isn't set up on this server. Ask your administrator to set it up."

Its settings on its page under Settings > Add-ons:

- **Translate into:** the app's language, or another one.
- **Translate messages in other languages when I open them:** off by default. Turned on, the text of each such message goes to the translation service as soon as you open it.

## Category tabs

The category tabs plugin sorts your inbox into tabs such as Primary, Social, Promotions and Updates. Each tab shows its unread count, and when the tabs don't fit, arrows at the ends of the row scroll it.

On its page under Settings > Add-ons:

- **Sort mail:** **When the inbox opens** (Bulwark sorts by your rules, your mail isn't changed) or **When mail arrives** (a filter on your server marks new mail and also spots mailing lists; mail that came before stays in Primary).
- **Each tab** is a row you unfold, with a switch to show or hide it and a menu to move it up or down or remove it. Unfolded, it has its name, an icon, a colour, **From** (addresses, domains or words in the sender's name) and **Words in the subject**, both as entries you add one by one. With sorting as mail arrives, **Mailing lists and bulk mail** puts such mail into the tab.
- **Moved senders:** senders you moved to a tab, with a button to forget each.
- **Reset tabs** removes your own tabs, names, rules and moved senders.

From the plugin version after 1.2.1, your category rules stay out of the filters of shared mailboxes, where they would show your senders to everyone who manages the mailbox and sort their mail. In a shared inbox, the tabs always sort as with **When the inbox opens**.

Changes save on their own. Tab names follow the app's language until you rename a tab.

## Filters from removed plugins

Some plugins add rules to your server's filters, which keep running when the plugin is gone. Settings > Filters lists such rules as "Rules from" and the plugin's id, with "Added by a plugin that isn't installed here. They still run on your mail." Open the row to read the rules, or remove them.

## Related pages

- [AI assistant](/docs/features/ai-assistant), the biggest of the official plugins
- [Plugins](/docs/guides/plugins), for administrators: installing plugins and what they may do
