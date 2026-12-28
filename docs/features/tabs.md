---
title: Tabs
description: Keep messages, folders and apps open in tabs, two of them side by side.
edition: both
---

# Tabs

With tabs, messages, folders, drafts, documents and apps stay open next to each other, in one window. Tabs come with Bulwark 1.26; before that they were the experimental Pro interface.

Choose **Tabs** in Settings → Appearance → Layout → **Interface layout**. The choice is for this device alone, so your phone and your other computers keep their layout. Tabs need the width of a desktop window: in a narrower one you get the standard mail page, and your tabs are back when the window is wide again. Administrators can make Tabs the default or lock them on or off with the **Tabs** row in **Default settings** and **Locked user settings**; to keep everybody on one layout, lock **Interface layout** too.

<img class="theme-light-only" src="/screenshots/light-tabs.webp" alt="The mail app with several tabs open and a message in a second pane at the right" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-tabs.webp" alt="The mail app with several tabs open and a message in a second pane at the right" width="5120" height="2880" />

## Open something in a tab

- **A message:** double-click it, or press `Enter` on it. A single click still reads it in the reading pane. Where there is no reading pane, for instance in a side too narrow for one, a click opens the message over the list and **Back to list** closes it again. A middle click opens it behind the tab in front.
- **A folder:** **Open in new tab** in its menu. A folder of another account opens the same way, and its tab has the account's colour.
- **An app:** pick it in the rail at the left. Sidebar apps, plugin pages and the admin console open as tabs too.
- **A draft or a new message:** it has a tab of its own. A reply stays under its message until you pick **Open in new tab**.

A message's tab has the arrows to the next and the previous message of the list you opened it from. The message on screen stays until the next one has loaded.

**Mail** is always the first tab, and only its icon shows while other tabs are open. It can't be closed, except when it is alone on one of two sides: closing it there closes that side, and Mail stays open in the other one.

## Two at once

Drag a tab to the left or right half of the window, or pick **Open to the side** or **Move to the other side** in a menu. A message from the list or a folder from the sidebar goes to the side when you drop it on the left or right third. Two tabs then stand side by side, each half with a strip of its own. Drag the line between them to divide the space, or focus it and use the arrow keys. A double click on it gives both the same width.

What you were doing goes along when a tab moves: the text you typed, the place you had scrolled to, the cell you were in.

## In a tab of your browser

Drag a tab onto your browser's tab bar, or pick **Open in new browser tab** in its menu. The tab in Bulwark stays where it is. This doesn't work for a draft or a new message, a search or a sidebar app. The desktop app has no browser tabs, and Bulwark installed as an app doesn't offer the menu entry.

## Find a tab again

- The arrow at the end of a full strip lists all tabs.
- Right-click a tab for **Recently closed**. `Alt+Shift+Z` opens the last one again.
- `Ctrl/Cmd+K` searches mail, contacts, events and files of all your accounts, and runs commands.

After a reload your tabs are back, and a message you were writing opens from its saved draft.

## Keys

| Browser | Desktop app | What it does |
| --- | --- | --- |
| `Alt+Page Down` / `Alt+Page Up` | also `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / previous tab |
| `Alt+Shift+Page Down` / `Alt+Shift+Page Up` | the same | Move the tab |
| `Alt+Shift+W` | `Ctrl/Cmd+W` | Close the tab |
| `Alt+Shift+Z` | `Ctrl/Cmd+Shift+T` | Open the last closed tab again |
| `Alt+Shift+M` | the same | Move the tab to the other side |
| `Alt+Shift+O` | the same | Go to the other side |

A browser keeps `Ctrl+W` and `Ctrl+Tab` for its own tabs, so Bulwark uses others there. `Alt+1` to `Alt+9` switch between your accounts.

## Today and the side panel

The button at the end of the top row shows and hides the side panel at the right of the window. At first it shows **Today**: a month, the next events and your open tasks. The strip of icons beside it switches to the calendar, tasks, contacts or a plugin's panel.

Click the open view's icon again and the panel closes, the strip stays. The button hides both, and brings back what was there. With Thunderbird's keys, `F11` does the same.

## Look and work like a desktop program

The theme **Bolt** arranges the window like Thunderbird: a bar above the tabs with the search over the list, the list as cards or as a table, the buttons in the message's header, and Thunderbird's keys. The Today button is at the right of the status bar then. Your own settings return when you pick another theme. Where its keys differ is listed under [Keyboard shortcuts](/docs/guides/keyboard-shortcuts#thunderbirds-keys). When you turn on tabs and Bolt is installed, Bulwark offers it once, below the layouts.

## For admins

`proInterface` in `policy.json` sets a default for everybody or locks tabs on or off, like any other setting ([admin guide](/docs/guides/admin)). Where tabs are locked off, the choice isn't shown.
