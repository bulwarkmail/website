---
title: Filters and out of office
description: "Sort, tag or forward mail as it arrives, and answer it while you are away."
edition: both
---

# Filters and out of office

Filters and the out-of-office reply run on your mail server, so they work while Bulwark is closed, for mail you read in any app.

## Filters

```picture
name: filter-rules
alt: Settings, Filters: each rule is a sentence with a switch at its end
width: 728
1 | 76.5 | 7.3 | Makes a new rule
2 | 73.3 | 39.5 | Click a rule to change it
3 | 86.8 | 43.4 | Turns the rule off without deleting it
```

Filtering happens on the server, as Sieve scripts over JMAP (RFC 9661), which means it keeps working while the browser is closed.

**Settings > Filters** shows an **Account** menu when the server lets you manage filters for more than one mailbox. Choose the shared mailbox there. Its rules run only on mail delivered to that mailbox, and the folder picker shows its folders.

Build rules visually (From, To, Cc, Delivered to, Subject, Size, Body, Attachment, and so on, most of them matching against several values) with actions to move, forward, mark read, star, tag, discard, or reject. The list shows each rule as one line: which mail, an arrow, and what happens, with a switch to turn the rule off. Click a rule to edit it, and drag it or use its arrows to change the order. On a computer, two more buttons move it to the top or the bottom of the list in one step (from 1.25). A rule made in another app shows **Made in another app** or the app's name, and a rule that is written as a script says **Written as a script**; click it to see its script. Edits save themselves and roll back if the server rejects the script.

**New rule** first asks what should happen: move mail into a folder, tag mail about a topic, star mail from someone important, mark mail as read, forward it, delete mail from a sender, or something else. Then it shows that action under **What happens** and asks **Which mail**. Under **Move to**, **New folder…** makes a folder: type its name and press Enter. **Add an action** adds more actions, and **More options** holds **Continue to apply other rules**, **Only active during a period** and **Skip this rule**. While you type the conditions, the editor counts the mail the rule already matches. Click the count to see the messages. A rule that moves or copies mail skips what the spam filter flagged, unless **Also move messages marked as spam** is on. The editor says so when flagged mail is among the matches (from 1.25).

For From, To and Cc, **contains** also looks at the display name. From 1.26, **address contains** looks at the address only: `example` finds `news@example.org`, but not `"Example" <help@test.invalid>`.

To write Sieve directly, turn on **Show advanced settings**: the Filters page then has **Raw Sieve editor** (**Open raw Sieve editor**), an editor for the whole script with syntax validation. When the whole script was written by hand, the page says **Your filters are a script** and opens it in that editor.

Clear the editor and save to remove the script. Bulwark asks for confirmation before removing it or before a save or reset would turn off your automatic reply. Comments written by hand in the filter script are kept when you save visual rules. When no script is active on the server, **Choose a filter script** lets you pick one and **Switch on**.

A rule on your own account can also act on existing mail. **Apply to** offers **New mail only**, new mail and the Inbox (or the folder of the message you made the rule from), or **New mail and all mail**. On mail that is already there:

- Mail in Sent, Drafts, Trash and Spam is left out.
- Forward and reject do nothing.
- Discard moves the mail to Trash, after a question that says how many messages go there.
- Rules that check the body, Delivered to or a regular expression don't run. They act on new mail only.

**Delivered to** matches the address the server delivers the mail to, which the To or Cc header doesn't have to name: Bcc copies, mailing lists, aliases. Delivered mail doesn't keep that address, so these rules show no count and work on new mail only.

To run a saved rule on a folder later, right-click the folder, open **More actions > Rules** and pick the rule. It works like Apply to, on that folder. Rules that can only act on new mail are greyed out.

The whole section only appears when the server advertises Sieve support.

### Server rules from your mail host

Only one Sieve script can be active, so a mail host with rules of its own (a block list in its admin panel, a forward set up outside the webmail) puts them into the user's filters script instead of activating a script of its own. Bulwark keeps everything between these two lines of the script `filters` as it is, ahead of the out-of-office reply and the user's rules, and writes it back on every save:

```sieve
# --- Server rules (managed outside Bulwark) ---
include :personal :optional "host-rules";
# --- End of server rules ---
```

`host-rules` is the name of the host's own script. Users see the region under **Server rules** on the filters page. A region with only `include` lines is read-only. One that holds more says **Written as a script** and can be removed.

Everything else the script does, such as parts of plugins or a forward set on the Out of office page, is listed under **Also in this script** and can be removed there.

## Vacation responder

<img class="theme-light-only" src="/screenshots/light-vacation.webp" alt="Out of office settings with a date range and the auto-reply text" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-vacation.webp" alt="Out of office settings with a date range and the auto-reply text" width="5120" height="2880" />

Out-of-office replies are a JMAP `VacationResponse`, which the server runs for you, so it keeps answering while nothing of yours is running.

Set a subject and a plain-text body, and optionally a start and end date; leave either empty for no limit at that end. The dates are in the time zone you picked in settings, or the browser's when you picked none. If your organisation wrote reply templates, **Use a template** fills one in with your name, the dates and, when the text names one, a colleague's address you type first; you can change the text afterwards ([out-of-office templates](/docs/guides/organisation/out-of-office#reply-templates)). Turning on **Formatted message (HTML)** adds an HTML version written in the same rich-text editor as the composer, and recipients whose client won't render it fall back to the plain text. A preview shows what goes out before you save.

This needs a server that supports VacationResponse; forwarding and replying only to internal or external senders also need Sieve. On Stalwart 1.0 the replies go out with an empty envelope sender (<code style="font-variant-ligatures: none">MAIL FROM:&lt;&gt;</code>), as RFC 5230 recommends.
