---
title: Email
description: How Bulwark handles reading, composing, searching, and filtering mail.
order: 1
edition: both
---

# Email

The mail client talks JMAP. Threading, search and flag changes are all resolved on the server, and the browser hears about the result rather than going looking for it.

<img class="theme-light-only" src="/screenshots/light-viewer.webp" alt="Bulwark mail reading view" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-viewer.webp" alt="Bulwark mail reading view" width="5120" height="2880" />

## Inbox and folders

<img class="theme-light-only" src="/screenshots/light-inbox.webp" alt="The Bulwark inbox with tagged messages" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-inbox.webp" alt="The Bulwark inbox with tagged messages" width="5120" height="2880" />

Pick one of three layouts, per user, in settings: **split** (three panes), **focused list**, or **reading pane at bottom**. Any open message can also go fullscreen, and dragging a message from the list onto a new browser tab opens it there on its own. The mailbox tree shows unread counts, filters down to unread only, and accepts messages dragged into it. A unified view merges the inboxes of the active account, its shared mailboxes and the folders shared with it into one list, and an admin can allow it to span every connected account.

From the release after 1.22.1, holding dragged messages over a closed folder for a moment opens it, so you can drop into a subfolder. Right-click a folder and choose **Add to Favourites** to list it under **Favourites** at the top of the folder list. The folder stays where it is, and the favourite shows its unread count and takes dropped messages. **Move up**, **Move down**, **Rename favourite…** and **Remove from Favourites** are in a favourite's menu. A renamed favourite keeps its own name, say "Sales" for a shared mailbox's Inbox, while the folder keeps its name everywhere else; **Restore folder name** gives it back. Favourites work for subfolders and for folders of shared mailboxes, and they sync with your other settings. Your own **Scheduled** view can be a favourite too, from its right-click menu, with its count of messages waiting to go out.

Long mailboxes are virtualised and paginate as you scroll, and the first page of message data is prefetched at login so the inbox isn't empty while you wait. Rows show their attachments, and an attachment opens straight from the row without opening the message first.

A conversation where you started a reply and saved it as a draft shows a red Draft before the subject. Open the message to continue the draft. Messages marked as high priority show a red ! in the list and a High importance badge when you open them. Low priority shows a grey down arrow and a Low importance badge.

On a computer, the installed app can open a message in a new window when you double-click it. Choose that under **Double-click a message** in Settings > Reading. The desktop app has its own switch in its window settings. Your organisation can set a default or lock it.

The order of the list is yours to set. Presets put unread, starred or tagged mail first; or define up to three custom sort levels. The order is applied through the JMAP sort, so the whole folder obeys it rather than the page you have loaded, and it can apply to the Inbox only or to every folder.

Folders can be shared with other users on the same server (`mail:share`). On Stalwart 1.0, picking whom to share with needs directory queries, which an administrator turns on with **Allow Directory Queries** under **Settings > Files & Sharing > Sharing**. The roles are **Read only** (read mail, mark it as read and flag it), **Read & write** (also add, move and delete mail) and **Manager** (also add subfolders, rename, delete and share the folder, and send as it). When someone shares a folder with you, a toast says so and the folder appears under their account in your sidebar. Deleting a folder that still holds mail offers to delete the messages with it.

From the release after 1.21.3, turn on **Hide unsubscribed folders** in Settings > Folders & tags to hide folders you unsubscribed from there or in another app (Thunderbird, Roundcube). Use the eye button there, or **Hide from sidebar** in the folder's menu, to hide one. The mail stays on the server. Folders with a role and shared folders always show. The setting is off by default, because folders that older versions created through JMAP may be unsubscribed.

**Copy to**, in a message's right-click menu or the reader's **More actions** menu, puts a copy in another folder of your account or of a shared mailbox, and the original stays where it is. Within one account the message then shows in both folders; **Remove from this folder** takes it out of one. With several accounts signed in, their folders are listed below yours.

Undo notices for archive, delete and move stack into one deck. Hover it, tap it on a phone, or press **Alt+Shift+N** and then **Shift+Tab** to fan it out and undo any of the last 10 actions, not just the newest. **Ctrl+Z** still undoes the newest first.

A star shows the flag colour a message got in Apple Mail, and **Star color** in a starred message's right-click menu sets it: red, orange, yellow, green, blue, purple or gray (from 1.25). Other apps that store flag colours the same way show it too. Red looks like the usual amber star, because a flag without a colour counts as red. Removing the star removes its colour.

The rest is the ordinary furniture:

- Archive into a single folder, into year folders, or into year/month folders
- Empty Junk and Trash, with a confirmation first. When your organisation set it up, a line in Trash and Junk says how long mail stays there before the server deletes it ([retention notice](/docs/guides/organisation/announcements#how-long-trash-and-junk-keep-mail))
- Right-click a folder you created and choose Empty folder… to move all its messages to the Trash, or to delete them if you turned on permanent deletion. Trash and Spam have Empty Trash and Empty Spam instead
- Hover buttons you can [choose and put in order](/docs/guides/customization#appearance-and-layout), and attachments shown next to the sender or below the message header
- Answered and forwarded status icons in the list
- Swipe a row left or right on a touch screen for the actions set under **Swipe left action (mobile)** and **Swipe right action (mobile)** in Settings > Message list. From the release after 1.21.3 this works on any touch screen, tablets in landscape included
- Right-click a folder to manage it, to import mail into it or to export it; the context menu header elides a long path in the middle rather than truncating it

## Shared mailboxes

A shared mailbox is a Stalwart group with its own address, such as `support@example.com`. Every member of the group sees its folders in the sidebar under **Shared**, next to their own. There is nothing to set up in Bulwark: the admin creates the group and adds its members in Stalwart. A folder that one person shares with another is different; it shows under that person's account.

<img class="theme-light-only" src="/screenshots/light-shared-mailbox.webp" alt="The Support shared mailbox open under Shared in the sidebar, with the team's mail in the list" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox.webp" alt="The Support shared mailbox open under Shared in the sidebar, with the team's mail in the list" width="5120" height="2880" />

Members read, move, archive and tag mail there as in their own mailbox; the Move menus list the shared mailbox's folders first and the member's own folders after them. Stalwart keeps one read state for the whole group, so when one member opens a message, it is read for everyone.

With several shared mailboxes the sidebar gets long. Turn on **Compact shared mailboxes** in Settings > Account > Multiple accounts to show each one as a single row: it opens the shared mailbox's inbox and shows its counts, and its folders hang below it, leaving out Drafts, Scheduled, Junk and Trash while they are empty. Your own mailbox stays as it is. To change the order of the shared accounts, drag them in the sidebar, or use **Move up** and **Move down** in an account's menu. A newly shared account goes to the end.

Replies can go out from the group's address. Stalwart lists that address among each member's identities, so pick it in **From**, or turn on "Reply from the address it was sent to" in Settings > Composing. Since Bulwark 1.19.1 such a message is sent through the group's own identity, so the server also takes the envelope sender from the group and not from one of your own addresses. A draft written as the group is saved in the group's Drafts, and the sent copy goes to the group's Sent folder.

Turn on **Suggest recipients from shared mailboxes** in Settings > Composing to get the group's correspondents as suggestions too. When you send from a shared mailbox's address, the recipient fields then also suggest the people that mailbox wrote to, read from each shared mailbox's Sent folder when you sign in. It is off by default.

<img class="theme-light-only" src="/screenshots/light-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />

For teams that answer a shared mailbox together:

- Assigning a message to a member and marking it done comes from the [team inbox](/docs/guides/organisation/team-inbox) plugin. It is coming to the extension directory; until then an admin uploads its ZIP. Plugins need Bulwark (not Lite).
- The same tag names and colours for every member ([shared tags](/docs/guides/organisation/shared-tags)) and team templates ([templates](/docs/guides/organisation/templates#team-templates)) need Stalwart 1.0.

## Composing

<img class="theme-light-only" src="/screenshots/light-composer-mention.webp" alt="The composer with an @mention chip and the contact card it opens" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-composer-mention.webp" alt="The composer with an @mention chip and the contact card it opens" width="5120" height="2880" />

The editor is Tiptap: bold, italic, underline, strikethrough, ordered and unordered lists, links, tables, block quotes, and code blocks. Images can be pasted or dragged in. They go out as inline images in the message, not as separate attachments, and each one can be resized in place. There is a plain-text mode for people who want one.

With "Reply from the address it was sent to" turned on in Settings > Composing, a reply picks the identity the original was addressed to, either by exact address or, with "Any address on my domains", any address on your domains. On a catch-all domain that reply then comes back from the alias even though no identity exists for it. The From header can also be overridden by hand. Each identity has its own signature, and one setting decides whether signatures go before or after the quoted text.

On a reply, the quoted original stays in an editable block that preserves its own layout, so you can trim or annotate it without the formatting collapsing.

Before a message goes out, Bulwark checks the body for words like "attached" and warns you if nothing is attached. Turn on "Undo send / send delay" in Settings > Composing to hold each message for 10 to 60 seconds so you can take it back, or schedule a message for a specific time; both need a server with delayed sending. Read receipts (MDN, RFC 8098) can be requested here and are answered in the viewer. From the release after 1.25.1, **Always send** answers a receipt that goes to the sender's own address and asks about one that goes anywhere else, or whose sender the server's checks don't back. If the server supports them, the composer's Options menu can also request a delivery status notification (DSN) or mark the message REQUIRETLS, so the server refuses to hand it on over an unencrypted hop.

On Stalwart, Bulwark offers send times up to 7 days ahead, Stalwart's default limit. If the server's limit is lower, the first send past it is refused with "This time is later than the server allows.", and the picker uses the real limit for the rest of the session.

<div class="bw-note"><b>Note.</b> Stalwart 1.0 limits how many submission records, one per sent message, an account may keep: 500 by default. Bulwark {{BULWARK_VERSION}} and newer deletes the records of sent and cancelled messages, including those other clients left behind; a scheduled message keeps its record until it goes out. If an account still reaches the limit, an administrator can raise it with <b>Submissions</b> under <b>Settings &gt; Email &gt; Defaults</b>. Older Bulwark releases never delete their records and stop sending at the limit.</div>

Replying to someone adds them to your trusted senders, so their images load next time without asking. From the release after 1.25.1, they load by themselves only while no check speaks against the sender's address: DMARC failed, SPF or the signature failed and nothing else passed, or nothing passed and either the mail was sent from another domain or the domain's DMARC policy says to quarantine or reject it. The message then offers **Load images** for itself, also with external content set to **Always block**.

When your organisation uses [classification labels](/docs/guides/organisation/classification-labels), the subject line has a label chip, such as Internal or Confidential. A reply or forward starts with the original's label. If a label is required, Send asks for one first. The label goes into the message's headers, and its prefix in front of the subject.

Press `c` in Mail to open the composer. [Composing emails](/docs/features/email/composing) goes through all of it.

## Reading

<img class="theme-light-only" src="/screenshots/light-sender-check.webp" alt="A message in Spam whose sender failed the receiving server's checks, with the warning above the body" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-sender-check.webp" alt="A message in Spam whose sender failed the receiving server's checks, with the warning above the body" width="5120" height="2880" />

Messages render in an iframe, sanitised by DOMPurify on the way in. In dark mode the HTML is recolored by luminance so a white newsletter doesn't blind you, while emoji keep their own colors. Mail that survives this badly can be forced to light mode, either per message or globally, and any message with both parts can be flipped between its HTML and plain-text version from the viewer toolbar.

External content is blocked until you trust the sender, and the banner saying so sits above the attachments rather than below them. Next to it, SPF, DKIM and DMARC results are shown with the most severe SPF outcome surfaced first; on spoofed mail the "via" badge is suppressed rather than lending the message credibility. Only the Authentication-Results your own Stalwart wrote when it received the mail count, and those of the [mail servers your administrator trusts](/docs/getting-started/configuration/environment-reference#trusted_authserv_ids), such as a filtering gateway or Gmail. Mail from any other server, such as mail synced in over IMAP, shows no verdict: no warning and no pass. Imported mail never gets one.

TNEF (`winmail.dat`) bodies and attachments from Outlook are unpacked, and an embedded `message/rfc822` attachment is unwrapped and rendered as the email it is, after its HTML has been validated.

When your organisation set up [phishing reports](/docs/guides/organisation/phishing-reports), **Report phishing…** in the message menus sends a suspicious message to your security team and moves it to Junk. It asks first and names the address. A reported message shows a banner and its links are turned off. Mail with a classification label of your organisation shows the label next to the sender. If your organisation checks links before they open or messages before they go out, [Link and send checks](/docs/features/email/organisation-checks) explains the dialogs.

A message you replied to or forwarded says so above its body: "You replied to this message on <date>." The date is that of your own reply, found by its In-Reply-To or References header. A reply sent from another app, or a forward without those headers, as Bulwark's own forwards are, gets the line without a date.

In the desktop app, right-clicking a link shows its address as the first line of the menu, so you see where it goes before you open it.

**View source**, in a message's menu in the reader or in the list, shows the message as the server holds it, in the message's place. **Copy to clipboard** and **Export as .eml** are above the text, and the close button or `Esc` brings the message back. A very large message is cut off on screen; the copy and the export have all of it. An unread message whose source you open from the list's menu stays unread while you look at the source.

Booking, shipping and order mail that carries schema.org markup gets a card above the message: route and times for flights and trains, check-in and check-out for hotels, tracking for parcels, status for orders, with an Add to calendar button where it fits. See [Booking and parcel cards](/docs/features/email/booking-cards).

Attachments can be downloaded, previewed inline, or dragged straight out to the desktop, or into a message you are writing in another Bulwark window, which attaches the file from the server without downloading it first. Images preview as thumbnails, PDFs open in the browser's PDF viewer on desktop and are drawn page by page on phones, and `.eml` attachments open like mail. Images, text, Markdown, HTML files and attached messages can be printed from the preview's Print button.

Your organisation can [turn some of this off](/docs/guides/organisation/device-policies). With downloads off, attachments only preview: the reader says "Downloads are turned off by your organisation", a file that can't be previewed doesn't open, and PDFs are always drawn page by page. With export or printing off, Export as .eml, View source or Print are gone from the menus, and printing the page with Ctrl+P gives a page that says printing is off. A faint watermark with your address and the date can lie over messages, previews and printouts. In a unified inbox each message follows the settings of its own account.

Around all of that: reply, reply-all and forward, a quick reply form under the message (Settings can turn it off; when the reply doesn't go to the sender alone, a **To** line above it names the addresses), expandable headers with a contact sidebar, move-to-mailbox, one-click unsubscribe (RFC 2369), printing, and a bottom action bar on mobile. **Delete conversation**, in the reader's **More actions** menu, deletes every message of the open conversation shown in the list, as ticking its row and Delete do. It asks first in Trash, where it is called **Delete conversation forever**, and offers Undo otherwise. **Move conversation to…**, in the same menu, moves those messages to a folder you pick, as ticking the conversation's row and Move do. The reader shows when the mail arrived, as the message list does; the date the sender gave is under **Sent** in the details. Sender avatars show the contact's photo if you have one, otherwise the sender's BIMI logo or the website icon of the sender's domain, and initials when there is none of these.

Your own address shows the photo from your identity provider when you signed in through SSO and the provider sends one (the `picture` claim, from 1.25). A photo on your own contact card comes first. The browser loads the photo from the provider's address, so it doesn't show while [third-party traffic](/docs/guides/organisation/third-party-traffic) is off.

From the release after 1.25.1, the BIMI logo and the verified check mark come from the sender's main domain, so for mail from `news.example.com` from `example.com`. A logo that is published only for the subdomain shows once the message's remote pictures may load: with external content set to always load, for a trusted sender, or after **Load images**. Until then a subdomain without a logo of its own can show the main domain's.

<div class="bw-note"><b>Note.</b> In Bulwark Lite, BIMI logos and website icons are off, since both are fetched by the Node.js server, which Lite doesn't have. The photo from the identity provider needs that server too. Contact photos still show.</div>

## Search

<img class="theme-light-only" src="/screenshots/light-search.webp" alt="Search results across folders, each row showing the folder it came from" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-search.webp" alt="Search results across folders, each row showing the folder it came from" width="5120" height="2880" />

The advanced panel builds the query from fields (text, from, to, subject, body, has-attachment, message size, date before and after, read status, starred) and each one you fill in becomes a removable chip above the message list. Matching text in the results is highlighted with the server's own snippets.

Queries run across all folders except Spam and Trash by default, not just the folder you're standing in; "Search in" picks all folders or one folder. Every filter you fill in must match. With Stalwart 1.0's built-in search index, a quoted phrase matches exactly, and `word*` finds words that start with `word` as long as that part is at most 16 bytes long. Bulwark {{BULWARK_VERSION}} and newer sends each quoted phrase and each `word*` as a condition of its own. Press `/` to jump to the search bar. Beyond mail, "Search everything" searches contacts, calendar events and files too, across every account: open it with Ctrl/Cmd+K, or with [tabs](/docs/features/tabs) also with the search button on the rail. [Search and filters](/docs/features/email/search) covers both.

## Labels and tags

<img class="theme-light-only" src="/screenshots/light-tag.webp" alt="The Travel tag selected in the sidebar, with the tagged messages listed" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-tag.webp" alt="The Travel tag selected in the sidebar, with the tagged messages listed" width="5120" height="2880" />

Colored labels map onto JMAP keywords, so they follow the message into any other client that reads the same account. Names and colors are set in Settings > Folders & tags, where a tag can also take any color from a color code or the color dialog, tags can nest under a parent once "Nested tags" is on, and each one can be always shown, shown only while it has unread mail, or hidden. The tag view lists tagged mail from your account and from the shared mailboxes and shared folders you can see, leaving out Trash and Spam.

## Time zone

Dates and times follow the browser's zone unless you pick one in settings, which is the setting for people who read mail from a machine that thinks it is somewhere else.

## Export and import

Import mail from `.eml`, ZIP, mbox and Outlook `.pst` files, and save a folder or your whole account as mbox or a ZIP of `.eml` files. Large imports pause at the server's upload limit and continue by themselves, and a stopped import continues where it left off. See [Import and export mail](/docs/features/email/import-export).

## Batch operations

Select several messages and archive, delete, move, tag, mark read or unread, or report them as spam in one action.

## S/MIME

S/MIME comes from the S/MIME plugin in the extension directory, which an administrator installs. It isn't available in Bulwark Lite, which has no plugins. With the plugin installed, you import PKCS#12 identities and recipient certificates under Settings > Add-ons, bind a certificate to an identity so signing defaults on for it, and toggle signing and encryption per message in the composer's Options menu. Incoming mail decrypts automatically when the matching key is loaded, signatures are verified in the viewer, and the signer's certificate can be auto-imported so you can encrypt the reply. Older bundles using password-based encryption are supported too.

The full write-up, including the algorithm table and what each banner means, is on the [S/MIME page](/docs/guides/smime).

## Filters

<img class="theme-light-only" src="/screenshots/light-filters.webp" alt="The filter list with each rule as a sentence" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-filters.webp" alt="The filter list with each rule as a sentence" width="5120" height="2880" />

Filtering happens on the server, as Sieve scripts over JMAP (RFC 9661), which means it keeps working while the browser is closed.

Build rules visually (From, To, Cc, Delivered to, Subject, Size, Body, Attachment, and so on, most of them matching against several values) with actions to move, forward, mark read, star, tag, discard, or reject. The list shows each rule as one line: which mail, an arrow, and what happens, with a switch to turn the rule off. Click a rule to edit it, and drag it or use its arrows to change the order. On a computer, two more buttons move it to the top or the bottom of the list in one step (from 1.25). A rule made in another app shows **Made in another app** or the app's name, and a rule that is written as a script says **Written as a script**; click it to see its script. Edits save themselves and roll back if the server rejects the script.

**New rule** first asks what should happen: move mail into a folder, tag mail about a topic, star mail from someone important, mark mail as read, forward it, delete mail from a sender, or something else. Then it shows that action under **What happens** and asks **Which mail**. **Add an action** adds more actions, and **More options** holds **Continue to apply other rules**, **Only active during a period** and **Skip this rule**. While you type the conditions, the editor counts the mail the rule already matches. Click the count to see the messages. A rule that moves or copies mail skips what the spam filter flagged, unless **Also move messages marked as spam** is on. The editor says so when flagged mail is among the matches (from 1.25).

To write Sieve directly, turn on **Show advanced settings**: the Filters page then has **Edit rules as code (Sieve)**, an editor for the whole script with syntax validation. When the whole script was written by hand, the page says **Your filters are a script** and opens it in that editor.

A rule on your own account can also act on that mail. **Apply to** offers **New mail only**, new mail and the Inbox (or the folder of the message you made the rule from), or **New mail and all mail**. On mail that is already there:

- Mail in Sent, Drafts, Trash and Spam is left out.
- Forward and reject do nothing.
- Discard moves the mail to Trash, after a question that says how many messages go there.
- Rules that check the body, Delivered to or a regular expression don't run. They act on new mail only.

**Delivered to** matches the address the server delivers the mail to, which the To or Cc header doesn't have to name: Bcc copies, mailing lists, aliases. Delivered mail doesn't keep that address, so these rules show no count and work on new mail only.

To run a saved rule on a folder later, right-click the folder, open **Rules** and pick the rule. It works like Apply to, on that folder. Rules that can only act on new mail are greyed out.

The whole section only appears when the server advertises Sieve support.

### Server rules from your mail host

Only one Sieve script can be active, so a mail host with rules of its own (a block list in its admin panel, a forward set up outside the webmail) puts them into the user's filters script instead of activating a script of its own. From the release after 1.21.3, Bulwark keeps everything between these two lines of the script `filters` as it is, ahead of the out-of-office reply and the user's rules, and writes it back on every save:

```sieve
# --- Server rules (managed outside Bulwark) ---
include :personal :optional "host-rules";
# --- End of server rules ---
```

`host-rules` is the name of the host's own script. Users see the region under **Server rules** on the filters page, read-only.

## Vacation responder

<img class="theme-light-only" src="/screenshots/light-vacation.webp" alt="Out of office settings with a date range and the auto-reply text" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-vacation.webp" alt="Out of office settings with a date range and the auto-reply text" width="5120" height="2880" />

Out-of-office replies are a JMAP `VacationResponse`, which the server runs for you, so it keeps answering while nothing of yours is running.

Set a subject and a plain-text body, and optionally a start and end date; leave either empty for no limit at that end. The dates are in the time zone you picked in settings, or the browser's when you picked none. If your organisation wrote reply templates, **Use a template** fills one in with your name, the dates and, when the text names one, a colleague's address you type first; you can change the text afterwards ([out-of-office templates](/docs/guides/organisation/out-of-office#reply-templates)). Turning on **Formatted message (HTML)** adds an HTML version written in the same rich-text editor as the composer, and recipients whose client won't render it fall back to the plain text. A preview shows what goes out before you save.

This needs a server that supports VacationResponse; forwarding and replying only to internal or external senders also need Sieve. On Stalwart 1.0 the replies go out with an empty envelope sender (<code style="font-variant-ligatures: none">MAIL FROM:&lt;&gt;</code>), as RFC 5230 recommends.

## Templates

<img class="theme-light-only" src="/screenshots/light-settings-templates.webp" alt="The template settings" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-settings-templates.webp" alt="The template settings" width="5120" height="2880" />

Templates are reusable messages, each with a category you name yourself. Placeholders such as `{{date}}` and `{{sender_name}}` fill themselves in; `{{recipient_name}}`, `{{company}}` and your own placeholders are asked for when you insert the template. Write `{{name:default}}` to start a field with a value.

In the composer, press `t` (outside a text field) or use Templates > Insert template to open the picker, which searches your templates and groups them by category. Create and edit them under Settings > Composing > Email templates.

## Next step

[Composing emails](/docs/features/email/composing) covers the editor, identities, signatures and attachments in detail.
