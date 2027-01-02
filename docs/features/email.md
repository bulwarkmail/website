---
title: Email
description: How Bulwark handles reading, composing, searching, and filtering mail.
edition: both
---

# Email

This page is about reading and sorting mail: folders, shared mailboxes, the reader, tags and templates. [Composing emails](/docs/features/email/composing), [search](/docs/features/email/search) and [filters and out of office](/docs/features/email/filters) have pages of their own.

Threads, search and read marks are kept on the mail server, so they are the same on every device.

## Inbox and folders

<img class="theme-light-only" src="/screenshots/light-inbox.webp" alt="The Bulwark inbox with tagged messages" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-inbox.webp" alt="The Bulwark inbox with tagged messages" width="5120" height="2880" />

Pick one of four layouts, per user, in settings: **Split pane** (three panes), **Focused list**, **Reading pane at bottom**, or **Reading pane at bottom, full width**. Any open message can also go fullscreen, and dragging a message from the list onto a new browser tab opens it there on its own. The mailbox tree shows unread counts, filters down to unread only, and accepts messages dragged into it. A unified view merges the inboxes of the active account, its shared mailboxes and the folders shared with it into one list, and an admin can allow it to span every connected account.

**Settings > Reading > After deleting, archiving, moving or marking unread** offers three choices. **Automatic** opens the next message when the list stays visible and goes back to the list otherwise. Choose **Go back to the list** or **Open the next message** to do the same thing in every layout. If your organisation sets a preference, **Automatic** isn't available.

Holding dragged messages over a closed folder for a moment opens it, so you can drop into a subfolder. Right-click a folder and choose **Add to Favourites** to list it under **Favourites** at the top of the folder list. The folder stays where it is, and the favourite shows its unread count and takes dropped messages. **Move up**, **Move down**, **Rename favourite…** and **Remove from Favourites** are in a favourite's menu. A renamed favourite keeps its own name, say "Sales" for a shared mailbox's Inbox, while the folder keeps its name everywhere else; **Restore folder name** gives it back. Favourites work for subfolders and for folders of shared mailboxes, and they sync with your other settings. Your own **Scheduled** view can be a favourite too, from its right-click menu, with its count of messages waiting to go out.

Drag a folder onto another folder in the sidebar or right-click it and choose **Move to…**. You can move or nest it within the same account, with **Undo**. To rename a folder, focus it and press **F2** in any shortcut set.

To delete a folder, right-click it and choose **Delete folder**, or drag it onto Trash. It moves to Trash with its subfolders and their mail, and filters that deliver into it are named in the question and switched off so new mail arrives in the Inbox. **Undo** brings back the folder and the filters. Deleting a folder that is already in Trash, or emptying Trash, removes it for good. Where Trash can't hold folders (such as Gmail), or when a folder may be deleted but not renamed, Bulwark asks before deleting it for good right away. A folder that holds a system folder or a folder you can't delete still can't be deleted.

Long mailboxes are virtualised and paginate as you scroll, and the first page of message data is prefetched at login so the inbox isn't empty while you wait. Rows show their attachments, and an attachment opens straight from the row without opening the message first.

A conversation where you started a reply and saved it as a draft shows a red Draft before the subject. Open the message to continue the draft. **Reply** reopens the draft too. Messages marked as high priority show a red ! in the list and a High importance badge when you open them. Low priority shows a grey down arrow and a Low importance badge.

On a computer, the installed app can open a message in a new window when you double-click it. Choose that under **Double-click a message** in Settings > Reading. The desktop app has its own switch in its window settings. Your organisation can set a default or lock it.

The order of the list is yours to set. Presets put unread, starred or tagged mail first; or define up to three custom sort levels. The order is applied through the JMAP sort, so the whole folder obeys it rather than the page you have loaded, and it can apply to the Inbox only or to every folder.

Folders can be shared with other users on the same server (`mail:share`). On Stalwart 1.0, picking whom to share with needs directory queries, which an administrator turns on with **Allow Directory Queries** under **Settings > Files & Sharing > Sharing**. The roles are **Read only** (read mail, mark it as read and flag it), **Read & write** (also add, move and delete mail) and **Manager** (also add subfolders, rename, delete and share the folder, and send as it). When someone shares a folder with you, a toast says so and the folder appears under their account in your sidebar.

Turn on **Hide unsubscribed folders** in Settings > Folders & tags to hide folders you unsubscribed from there or in another app (Thunderbird, Roundcube). Use the eye button there, or **Hide from sidebar** in the folder's menu, to hide one. The mail stays on the server. Folders with a role and shared folders always show. The setting is off by default, because folders that older versions created through JMAP may be unsubscribed.

**Copy to**, under **More actions** in a message's right-click menu and in the reader, puts a copy in another folder of your account or of a shared mailbox, and the original stays where it is. Within one account the message then shows in both folders; **Remove from this folder** takes it out of one. With several accounts signed in, their folders are listed below yours.

Undo notices for archive, delete and move stack into one deck. Hover it, tap it on a phone, or press **Alt+Shift+N** and then **Shift+Tab** to fan it out and undo any of the last 10 actions, not just the newest. **Ctrl+Z** still undoes the newest first.

A star shows the flag colour a message got in Apple Mail, and **Star color** in a starred message's right-click menu sets it: red, orange, yellow, green, blue, purple or gray (from 1.25). Other apps that store flag colours the same way show it too. Red looks like the usual amber star, because a flag without a colour counts as red. Removing the star removes its colour.

The rest is the ordinary furniture:

- Archive into a single folder, into year folders, or into year/month folders
- Empty Junk and Trash, with a confirmation first. When your organisation set it up, a line in Trash and Junk says how long mail stays there before the server deletes it ([retention notice](/docs/guides/organisation/announcements#how-long-trash-and-junk-keep-mail))
- Right-click a folder you created and choose Empty folder… to move all its messages to the Trash, or to delete them for good if you chose that under **When emptying a folder** in Settings > Message list. The folder opens and asks above its list. Trash and Spam have Empty Trash and Empty Spam instead
- Hover buttons you can [choose and put in order](/docs/guides/customization#appearance-and-layout), and attachments shown next to the sender or below the message header
- Answered and forwarded status icons in the list
- Swipe a row left or right on a touch screen for the actions set under **Swipe left action (mobile)** and **Swipe right action (mobile)** in Settings > Message list. This works on any touch screen, tablets in landscape included
- Right-click a folder to manage it, to import mail into it or to export it; the context menu header elides a long path in the middle rather than truncating it

## Shared mailboxes

A shared mailbox is a Stalwart group with its own address, such as `support@example.com`. Every member of the group sees its folders in the sidebar under **Shared**, next to their own. There is nothing to set up in Bulwark: the admin creates the group and adds its members in Stalwart. A folder that one person shares with another is different; it shows under that person's account.

<img class="theme-light-only" src="/screenshots/light-shared-mailbox.webp" alt="The Support shared mailbox open under Shared in the sidebar, with the team's mail in the list" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox.webp" alt="The Support shared mailbox open under Shared in the sidebar, with the team's mail in the list" width="5120" height="2880" />

Members read, move, archive and tag mail there as in their own mailbox; the Move menus list the shared mailbox's folders first and the member's own folders after them. Stalwart keeps one read state for the whole group, so when one member opens a message, it is read for everyone.

Choose the mailbox under **Settings > Filters > Account** to [manage its rules](/docs/features/email/filters) if the server gives you access.

With several shared mailboxes the sidebar gets long. Turn on **Compact shared mailboxes** in Settings > Account > Multiple accounts to show each one as a single row: it opens the shared mailbox's inbox and shows its counts, and its folders hang below it, leaving out Drafts, Scheduled, Junk and Trash while they are empty. Your own mailbox stays as it is. To change the order of the shared accounts, drag them in the sidebar, or use **Move up** and **Move down** in an account's menu. A newly shared account goes to the end.

Replies can go out from the group's address. Stalwart lists that address among each member's identities, so pick it in **From**, or turn on "Reply from the address it was sent to" in Settings > Composing. Since Bulwark 1.19.1 such a message is sent through the group's own identity, so the server also takes the envelope sender from the group and not from one of your own addresses. A draft written as the group is saved in the group's Drafts, and the sent copy goes to the group's Sent folder.

Turn on **Suggest recipients from shared mailboxes** in Settings > Composing to get the group's correspondents as suggestions too. When you send from a shared mailbox's address, the recipient fields then also suggest the people that mailbox wrote to, read from each shared mailbox's Sent folder when you sign in. It is off by default.

<img class="theme-light-only" src="/screenshots/light-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-shared-mailbox-reply.webp" alt="The composer replying to a message in the Support mailbox, sending from support@ in the From field" width="5120" height="2880" />

For teams that answer a shared mailbox together:

- Assigning a message to a member and marking it done comes from the [team inbox](/docs/guides/organisation/team-mailboxes) plugin. An admin installs it from the extension directory. Plugins need Bulwark (not Lite).
- The same tag names and colours for every member ([shared tags](/docs/guides/organisation/shared-tags)) and team templates ([templates](/docs/guides/organisation/templates#team-templates)) need Stalwart 1.0.

## Composing

The editor is Tiptap: bold, italic, underline, strikethrough, ordered and unordered lists, links, tables, block quotes, and code blocks. Images can be pasted or dragged in. They go out as inline images in the message, not as separate attachments, and each one can be resized in place. There is a plain-text mode for people who want one.

With "Reply from the address it was sent to" turned on in Settings > Composing, a reply picks the identity the original was addressed to, either by exact address or, with "Any address on my domains", any address on your domains. On a catch-all domain that reply then comes back from the alias even though no identity exists for it. The From header can also be overridden by hand. Each identity has its own signature, and one setting decides whether signatures go before or after the quoted text.

On a reply, the quoted original stays in an editable block that preserves its own layout, so you can trim or annotate it without the formatting collapsing.

Before a message goes out, Bulwark checks the body for words like "attached" and warns you if nothing is attached. Turn on **Undo send** in Settings > Composing to hold each message for 5, 10 or 30 seconds so you can take it back (60 seconds stays available if you had already chosen it), or schedule a message for a specific time; both need a server with delayed sending. Read receipts (MDN, RFC 8098) can be requested here and are answered in the viewer. From 1.26, **Always send** answers a receipt that goes to the sender's own address and asks about one that goes anywhere else, or whose sender the server's checks don't back. If the server supports them, the composer's Options menu can also request a delivery status notification (DSN) or mark the message REQUIRETLS, so the server refuses to hand it on over an unencrypted hop.

**Schedule send** and **Reschedule** use the sending account's server limit. On Stalwart, Bulwark starts with the default 7-day hold limit and, when you pick a later time, asks the server for its configured limit so you can schedule further ahead if the administrator raised it. If the server's limit is lower, the first send past it is refused with "This time is later than the server allows.", and the picker uses the real limit for the rest of the session. If Bulwark can't find out the limit, it uses Stalwart's default of 7 days.

Stalwart encrypts the copy in **Sent** if you have **Encrypt new emails on upload** turned on. This setting doesn't encrypt the message for recipients.

<div class="bw-note"><b>Note.</b> Stalwart 1.0 limits how many submission records, one per sent message, an account may keep: 500 by default. Bulwark {{BULWARK_VERSION}} and newer deletes the records of sent and cancelled messages, including those other clients left behind; a scheduled message keeps its record until it goes out. If an account still reaches the limit, an administrator can raise it with <b>Submissions</b> under <b>Settings &gt; Email &gt; Defaults</b>. Older Bulwark releases never delete their records and stop sending at the limit.</div>

Replying to someone adds them to your trusted senders, so their images load next time without asking. From 1.26, they load by themselves only while no check speaks against the sender's address: DMARC failed, SPF or the signature failed and nothing else passed, or nothing passed and either the mail was sent from another domain or the domain's DMARC policy says to quarantine or reject it. The message then offers **Load images** for itself, also with external content set to **Always block**.

From 1.26, **Always trust @example.com** next to **Load images** trusts everyone at the sender's domain and its subdomains. It isn't offered for mailbox providers such as gmail.com. You can also type `@example.com` under Settings > Privacy & security > Trusted senders, where the entry can be removed again. A trusted domain is kept in your settings, not in the trusted senders address book.

When your organisation uses [classification labels](/docs/guides/organisation/classification-labels), the subject line has a label chip, such as Internal or Confidential. A reply or forward starts with the original's label. If a label is required, Send asks for one first. The label goes into the message's headers, and its prefix in front of the subject.

Press `c` in Mail to open the composer. [Composing emails](/docs/features/email/composing) goes through all of it.

## Reading

<img class="theme-light-only" src="/screenshots/light-sender-check.webp" alt="A message in Spam whose sender failed the receiving server's checks, with the warning above the body" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-sender-check.webp" alt="A message in Spam whose sender failed the receiving server's checks, with the warning above the body" width="5120" height="2880" />

Messages render in an iframe, sanitised by DOMPurify on the way in. In dark mode the HTML is recolored by luminance so a white newsletter doesn't blind you, while emoji keep their own colors. Mail that survives this badly can be forced to light mode, either per message or globally, and any message with both parts can be flipped between its HTML and plain-text version from the viewer toolbar.

External content is blocked until you trust the sender, and the banner saying so sits above the attachments rather than below them. Next to it, SPF, DKIM and DMARC results are shown with the most severe SPF outcome surfaced first; on spoofed mail the "via" badge is suppressed rather than lending the message credibility. Only the Authentication-Results your own Stalwart wrote when it received the mail count, and those of the [mail servers your administrator trusts](/docs/getting-started/configuration/environment-reference#trusted_authserv_ids), such as a filtering gateway or Gmail. Mail from any other server, such as mail synced in over IMAP, shows no verdict: no warning and no pass. Imported mail never gets one.

From 1.26, a message made of several parts shows all of them, one below the other, with photos sent between the text at their place. The photos are in the attachment list too. A forward takes them along; a reply leaves them out unless you choose **Reply with attachments**.

When a signature covers only part of a message, for example because a mailing list added a footer to a signed mail, Bulwark shows the signed part. A line above it says "Part of this message isn't covered by its signature.", and **Show all** adds the rest. The line is on the printout too. It doesn't say whether the signature is valid; that takes a plugin such as [S/MIME](/docs/guides/smime).

TNEF (`winmail.dat`) bodies and attachments from Outlook are unpacked, and an embedded `message/rfc822` attachment is unwrapped and rendered as the email it is, after its HTML has been validated.

When your organisation set up [phishing reports](/docs/guides/organisation/phishing-reports), **Report phishing…** in the message menus sends a suspicious message to your security team and moves it to Junk. It asks first and names the address. A reported message shows a banner and its links are turned off. Mail with a classification label of your organisation shows the label next to the sender. If your organisation checks links before they open or messages before they go out, [Link and send checks](/docs/features/email/organisation-checks) explains the dialogs.

In a conversation, each message shows its labels, and its folder where that isn't the folder you have open, such as Sent for your own replies. The **⋮** menu of a message has **Move to** and **Tag** for that message alone; the rest of the conversation stays where it is.

A message you replied to or forwarded says so above its body: "You replied to this message on <date>." The date is that of your own reply, found by its In-Reply-To or References header. A reply sent from another app, or a forward without those headers, as Bulwark's own forwards are, gets the line without a date.

In the desktop app, right-clicking a link shows its address as the first line of the menu, so you see where it goes before you open it.

**View source**, in a message's menu in the reader or in the list, shows the message as the server holds it, in the message's place. **Copy to clipboard** and **Export as .eml** are above the text, and the close button or `Esc` brings the message back. A very large message is cut off on screen; the copy and the export have all of it. An unread message whose source you open from the list's menu stays unread while you look at the source.

Booking, shipping and order mail that carries schema.org markup gets a card above the message: route and times for flights and trains, check-in and check-out for hotels, tracking for parcels, status for orders, with an Add to calendar button where it fits. See [Booking and parcel cards](/docs/features/email/booking-cards).

Attachments can be downloaded, previewed inline, or dragged straight out to the desktop, or into a message you are writing in another Bulwark window, which attaches the file from the server without downloading it first. Images preview as thumbnails, PDFs open in the browser's PDF viewer on desktop and are drawn page by page on phones, and `.eml` attachments open like mail. Images, text, Markdown, HTML files and attached messages can be printed from the preview's Print button. A preview covers the whole window, or only the mail area if you pick that under Settings > Reading > **Open previews**.

Your organisation can [turn some of this off](/docs/guides/organisation/device-policies). With downloads off, attachments only preview: the reader says "Downloads are turned off by your organisation", a file that can't be previewed doesn't open, and PDFs are always drawn page by page. With export or printing off, Export as .eml, View source or Print are gone from the menus, and printing the page with Ctrl+P gives a page that says printing is off. A faint watermark with your address and the date can lie over messages, previews and printouts. In a unified inbox each message follows the settings of its own account.

Around all of that: reply, reply-all and forward, a quick reply form under the message (Settings can turn it off; when the reply doesn't go to the sender alone, a **To** line above it names the addresses), expandable headers with a contact sidebar, move-to-mailbox, one-click unsubscribe (RFC 2369), printing (a conversation prints whole, with a note under a message too long to load in full), and a bottom action bar on mobile. **Delete conversation**, in the reader's **More actions** menu, deletes every message of the open conversation shown in the list, as ticking its row and Delete do. It asks first in Trash, where it is called **Delete conversation forever**, and offers Undo otherwise. **Move conversation to…**, in the same menu, moves those messages to a folder you pick, as ticking the conversation's row and Move do. The reader shows when the mail arrived, as the message list does; the date the sender gave is under **Sent** in the details. Sender avatars show the contact's photo if you have one, otherwise the sender's BIMI logo or the website icon of the sender's domain, and initials when there is none of these.

Bulwark asks DuckDuckGo for website icons by default. If your network can't reach DuckDuckGo, set [`FAVICON_UPSTREAM_URL`](/docs/getting-started/configuration/environment-reference#favicon_upstream_url) to an address such as `https://icons.example.com/{domain}.ico`. Your service receives the sender's main domain even with **No third-party traffic** on.

Your own address shows the photo from your identity provider when you signed in through SSO and the provider sends one (the `picture` claim, from 1.25). A photo on your own contact card comes first; from 1.26.4, you can set or remove it under **Settings > Account > Your picture** (see [Contacts](/docs/features/contacts#new-contact)). The browser loads the identity provider's photo from the provider's address, so it doesn't show while [third-party traffic](/docs/guides/organisation/third-party-traffic) is off.

From 1.26, the BIMI logo and the verified check mark come from the sender's main domain, so for mail from `news.example.com` from `example.com`. A logo that is published only for the subdomain shows once the message's remote pictures may load: with external content set to always load, for a trusted sender, or after **Load images**. Until then a subdomain without a logo of its own can show the main domain's.

<div class="bw-note"><b>Note.</b> In Bulwark Lite, BIMI logos and website icons are off, since both are fetched by the Node.js server, which Lite doesn't have. The photo from the identity provider needs that server too. Contact photos still show.</div>

## Search

The advanced panel builds the query from fields (text, from, to, subject, body, has-attachment, message size, date before and after, read status, starred) and each one you fill in becomes a removable chip above the message list. Matching text in the results is highlighted with the server's own snippets.

Queries run across all folders except Spam and Trash by default, not just the folder you're standing in; "Search in" picks all folders or one folder. Every filter you fill in must match. Words are also found by their beginning, and a quoted phrase matches exactly. Press `/` to jump to the search bar. Beyond mail, "Search everything" searches contacts, calendar events and files too, across every account: open it with Ctrl/Cmd+K, or with [tabs](/docs/features/tabs) also with the search button on the rail. [Search and filters](/docs/features/email/search) covers both.

## Labels and tags

<img class="theme-light-only" src="/screenshots/light-tag.webp" alt="The Travel tag selected in the sidebar, with the tagged messages listed" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-tag.webp" alt="The Travel tag selected in the sidebar, with the tagged messages listed" width="5120" height="2880" />

Colored labels map onto JMAP keywords, so they follow the message into any other client that reads the same account. Right-click a personal tag in the sidebar to rename it or change its colour. Names and colors are set in Settings > Folders & tags, where a tag can also take any color from a color code or the color dialog, tags can nest under a parent once "Nested tags" is on, and each one can be always shown, shown only while it has unread mail, or hidden. The tag view lists tagged mail from your account and from the shared mailboxes and shared folders you can see, leaving out Trash and Spam.

The names, colors, order and sidebar visibility of your tags are kept in your account on the mail server (Stalwart 1.0 or later), so every browser and the desktop app show the same ones, and each signed-in account has its own. Tags you made earlier in one browser move into the account by themselves. An account holds about 100 tags. On servers that can't keep them, and while your admin sets the tags, they stay in the browser. "Scan for tags" finds tags on your messages that aren't in the list and adds them.

## Time zone

Dates and times follow the browser's zone unless you pick one in settings, which is the setting for people who read mail from a machine that thinks it is somewhere else.

## Export and import

Import mail from `.eml`, ZIP, mbox and Outlook `.pst` files, and save a folder or your whole account as mbox or a ZIP of `.eml` files. Large imports pause at the server's upload limit and continue by themselves, and a stopped import continues where it left off. See [Import and export mail](/docs/features/email/import-export).

## Batch operations

Select several messages and archive, delete, move, tag, mark read or unread, or report them as spam in one action.

## S/MIME

S/MIME comes from the S/MIME plugin in the extension directory, which an administrator installs. It isn't available in Bulwark Lite, which has no plugins. With the plugin installed, you import PKCS#12 identities and recipient certificates under Settings > Add-ons, bind a certificate to an identity so signing defaults on for it, and toggle signing and encryption per message in the composer's Options menu. Incoming mail decrypts automatically when the matching key is loaded, signatures are verified in the viewer, and the signer's certificate can be auto-imported so you can encrypt the reply. Older bundles using password-based encryption are supported too.

The full write-up, including the algorithm table and what each banner means, is on the [S/MIME page](/docs/guides/smime).

## Templates

<img class="theme-light-only" src="/screenshots/light-settings-templates.webp" alt="The template settings" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-settings-templates.webp" alt="The template settings" width="5120" height="2880" />

Templates are reusable messages, each with a category you name yourself. Placeholders such as `{{date}}` and `{{sender_name}}` fill themselves in; `{{recipient_name}}`, `{{company}}` and your own placeholders are asked for when you insert the template. Write `{{name:default}}` to start a field with a value.

In the composer, press `t` (outside a text field) or use Templates > Insert template to open the picker, which searches your templates and groups them by category. Create and edit them under Settings > Composing > Email templates.
