---
title: Search and filters
description: Full-text search, structured filters, and search chips.
edition: both
---

# Search and filters

Search runs on the JMAP server, not in the browser, so it covers the whole mailbox rather than the messages already loaded. There are two searches: the mail search bar with its filter panel, and "Search everything", a palette that spans mail, contacts, calendar and files.

## Basic search

<img class="theme-light-only" src="/screenshots/light-search.webp" alt="Search results for a word, with the folder of each match" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-search.webp" alt="Search results for a word, with the folder of each match" width="5120" height="2880" />

Type in the search bar or press `/` to focus it, then press Enter. While you type, the dropdown under the bar suggests recent searches and matching contacts. Matching text in a result is highlighted using the server's own `SearchSnippet/get` snippets, so the highlight reflects what the server matched rather than a guess. A setting clears the search when you switch folders, for people who expect a folder click to mean a fresh list.

A word is also found by its beginning: `invo` finds "invoice", and `abc` finds mail from `abccompany.com`. That starts at three letters, in searches of up to four words. Stalwart's built-in index doesn't find the middle of a word, and words of more than about 16 letters only when you type them whole. Put a word in quotes, like `"invoice"`, to find only that word.

## Advanced search panel

```picture
name: search-form
alt: The advanced search panel under the search bar with switches for unread, read, starred and attachments, the fields From to Search in, and the buttons Save search and Search
width: 419
1 | 31 | 22.2 | Narrow the results with one click
2 | 20.8 | 48.2 | Fill in only what you know
3 | 33.3 | 91.9 | Keeps the search in the sidebar
```

Click the filter icon next to the search bar to open the advanced search panel. It has these fields:

| Filter             | Description                        |
| ------------------ | ---------------------------------- |
| **From**           | Sender name or address             |
| **To**             | Recipient name or address          |
| **Subject**        | Text in the subject line           |
| **Has the words**  | Words anywhere in the message. Matches the search bar, and editing it here updates the search bar |
| **Message body**   | Text in the message body |
| **Date**           | Any time, past week, month or year, older than 1, 3 or 6 months or any number of days, weeks, months or years, or a custom range |
| **Size**           | Larger than a few MB, or a custom range in KB |
| **Search in**      | All folders except Spam and Trash, all folders, or one folder |

Above the fields, on/off chips filter by **Unread**, **Read**, **Starred** and **Attachments**. Starred and Attachments can be flipped to their opposite, **Not starred** and **No attachments**. **No tags** shows only mail without a tag. Tags of a group mailbox count once Bulwark has loaded them.

## Search chips

Active filters are displayed as removable chips above the email list. Each chip shows the filter type and value. Click the `×` on any chip to remove that filter, or use "Clear all" to reset.

## Cross-mailbox search

Search covers all folders except Spam and Trash by default. "Search in" in the filter panel switches to all folders or to one folder; a search started from Spam or Trash looks only there.

## Combining filters

Filters combine with AND: every condition has to match. Pairing a text query with structured filters narrows results fastest.

## Saved searches

**Save search** in the advanced search panel keeps the search text, the filters and the folder it searches. Saved searches appear in the sidebar under **Saved searches**; click one to run it again. While a saved search is open, **Update saved search** stores the current filters in it. The **…** menu next to a saved search renames or deletes it.

Saved searches belong to the mail account they were made in and sync to your other browsers when settings sync is on. A custom range keeps the dates you picked. "Older than 3 months" stays three months, counted from the day you run the search. A search that uses a plugin's filter can't be saved.

## Results from plugins

Installed [plugins](/docs/guides/plugins) can add their own results to a search, for example from an archive or a ticket system. They show as a block above the messages, one group per plugin, and the message list doesn't wait for them. A result that names a message opens it in the reader.

## Global search

<img class="theme-light-only" src="/screenshots/light-search-palette.webp" alt="The search palette over the mail app" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-search-palette.webp" alt="The search palette over the mail app" width="5120" height="2880" />

Press `Ctrl/Cmd+K` and type. With [tabs](/docs/features/tabs) the search entry at the top of the navigation rail opens it as well. The palette queries mail, contacts, calendar events and files at once, across every account you are signed in to. Results are ranked and grouped by kind, each row carries an avatar or a tinted icon and a structured preview, and opening a hit goes through the login that owns it, so a message in a shared or secondary account opens in the right context. The same server object reached through several logins shows once.

To find mail without a tag here, type `is:untagged` (or `has:notag`).

With tabs, "Show all results" opens a search tab with facets and scope chips that stays open next to your other tabs, for the searches you keep coming back to.
