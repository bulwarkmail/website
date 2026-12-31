---
title: Composing emails
description: Rich text editor and composing features.
edition: both
---

# Composing emails

The composer is a Tiptap rich-text editor. It has a plain-text mode for people who want one, signatures that follow the sending identity and reusable templates. With the S/MIME plugin installed, it can also sign and encrypt.

## Rich text editor

<img class="theme-light-only" src="/screenshots/light-composer-mention.webp" alt="An @mention in the editor: the chip and the card with the person's details" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-composer-mention.webp" alt="An @mention in the editor: the chip and the card with the person's details" width="5120" height="2880" />

**Send** and **Discard** sit in the composer's title row. Under **Subject**, one row holds **Attach**, **Templates**, **Options**, **Tags** and buttons from plugins, with **Formatting** at its end. A reply in the reading pane has no title row, so that row ends with **Discard** and **Send** there.

The formatting toolbar is folded away. When you select text with the mouse, a small bar over it offers bold, italic, underline, the two kinds of list and a link. **Formatting** opens the full toolbar above the text, and it stays open on that device until you close it again. From the keyboard, `Alt+F10` opens the toolbar and moves into it, and `Ctrl+B`, `Ctrl+I`, `Ctrl+U` and `Ctrl+K` work without it. A phone shows no bar over the selection, since the system's own menu is there; **Formatting** opens the toolbar.

While a long message scrolls, the open toolbar stays pinned to the top of the editor, with the address and subject fields above it. The toolbar has:

- **Bold**, _italic_, ~~strikethrough~~, and underline
- A font-size picker and text and background colors
- Ordered and unordered lists
- Inline hyperlinks. A link address may contain spaces; they are sent as `%20`
- Tables (insert and edit)
- Block quotes
- Code blocks
- Inline images you can resize (sent as inline images, so a dropped image doesn't also become an attachment)
- A format painter

From 1.26, the font menu next to the font size offers eight fonts most mail programs have, and **Default** takes the font off again. Settings > Accessibility offers the same fonts for new messages.

The **Format painter** copies formatting from one piece of text to another. Select the text whose look you want, click the format painter button in the toolbar, then select the text to change. It copies bold, italic, underline, strikethrough, text and background colour, font, font size and a heading's level, and formatting the first text doesn't have comes off the second. Double-click the button to paint one selection after another, and press Escape or click the button again to stop. In a narrow window the button is under **More formatting**, which stays highlighted while the painter is on.

## Identity selection

Choose which sender identity to use from the dropdown in the composer. Switching accounts changes the sender of an untouched new message. Once you start writing, the sender stays the same. Each identity can have its own name, email address, and signature.
The identity manager refreshes from the server after create, update, and delete operations so the composer stays in sync with server-side changes.

### Auto-select reply identity

On a reply, Bulwark can pick the identity matching the address the original was sent to. Turn it on in settings, and choose whether a match means the exact address or any address on the same domain.

### Reply-to addresses

Give an address a **Reply-to address** in Settings > Account > Addresses and signatures, and replies to mail sent from it go to that address.

### Addresses for replies only

Turn off **Use for new mail** in Settings > Account > Addresses and signatures on an address you only want to answer from, such as a group address. It no longer appears in From for new messages, but replies to mail sent to it still go out from it. The default address is always offered.

### From-header override and catch-all auto-reply

When you own a catch-all domain, replies to mail sent to an arbitrary alias (e.g. `marketing@yourdomain.com`) should come back from the same alias, even when it isn't a configured identity. With "Reply from the address it was sent to" turned on and "Received address matching" set to "Any address on my domains" (Settings > Composing > Replying), Bulwark pre-fills the alias as the From header. You can still override the From header manually before sending.

### Signature position

**Signature position** in Settings > Composing > Replying decides whether signatures go **before** or **after** the quoted text on a reply or forward, for all identities. The default is after. If the identity you send from has no signature, Bulwark uses the primary identity's signature.

## Composer modes

There are two composer modes:

- **Rich text:** full formatting with the rich text editor (default)
- **Plain text only:** a simplified plain text composer for users who prefer unformatted emails

Turn on "Plain text only" in Settings > Composing to always write plain text, or switch one message with Options > Plain text in the composer.

## Replying

On desktop, a reply or forward opens in the reading pane under its message, which folds to one line above it with the sender, its first words and the time. Click that line to read the message again; the reply folds to a **Back to your reply** bar at the foot and keeps its text. Sending or discarding the reply brings the message back as it was. Turn off **Replies under the message** in Settings > Composing > Replying to have it take the whole reading pane instead, like a new message. A reply that is already open stays where it is when you change the setting. The setting doesn't apply on phones, and the **Full width** layout doesn't show it. Your organisation can set it for everyone, or lock it.

Replying to or forwarding a message marks it read, unless you turn off **Mark as read after replying or forwarding**. The unread messages of the same conversation that came before it are marked read with it; newer ones, and those in Trash or Spam, stay unread.

**Archive after replying** in Settings > Composing archives a message in your Inbox once your reply to it, or your forward of it, is sent (off by default). Nothing is archived if you undo the send, and a reply that waits in the offline outbox leaves the original in the Inbox. Replies from other folders leave the original where it is. The setting is hidden when the admin turns off Archive.

**Reply with attachments** and **Reply all with attachments** start a reply that already has the message's files attached (from 1.25). They are in the message's ⋮ menu, and under **More actions** when you right-click it in the list, on messages that have attachments. **Reply all with attachments** shows only when it reaches more people than a reply. Pictures inside the quoted text aren't attached, and the reply stays in its conversation. If the message has a saved reply draft, this starts a new reply and the draft stays in Drafts.

**Quoted text in replies** in Settings > Composing > Replying decides how the earlier messages quoted in a reply start out. Collapsed hides them behind •••. Expanded shows them in full when you open a reply. Either way, you can still fold and unfold them with •••. Admins can preset it for everyone in `policy.json`:

```json
{ "defaults": { "replyQuoteDisplay": "expanded" } }
```

## Edit as new

To send a message again with changes, open it in Sent and choose Edit as new from the ⋮ menu, or under **More actions** in the right-click menu. A new message opens with the same sender, recipients, subject, text and attachments. It is a new message, not a reply, and the original stays in Sent.

From 1.26, Edit as new is there for received messages too. A message someone else sent opens with its subject, text and attachments, and without recipients.

## Attachments

- Drag and drop files onto the compose window
- Click **Attach** under the subject to pick files from your device or from Files
- Rename an attachment before sending it. In the reader, you can also rename one when you save a copy
- Your Stalwart configuration sets the maximum file size
- Each attachment chip shows progress in bytes while it uploads, and cancelling aborts the transfer rather than just hiding the chip
- Inline images can be pasted from the clipboard or uploaded straight into the rich text editor, and resized there
- **Forgotten-attachment warning:** if the body mentions "attachment", "attached", etc. but no file is attached, Bulwark warns before send. Change the words in Settings > Composing under **Trigger keywords**; admins can preset them for everyone (see [Organisation settings](/docs/guides/organisation#locking-a-setting))

## Signatures

```picture
name: address-details
alt: Addresses and signatures in Settings: the list of addresses, and the chosen one's name, signature and reply-to address beside it
width: 728
1 | 21.1 | 64.8 | Pick an address
2 | 95.8 | 41.9 | Its signature. Every address has its own
3 | 92.5 | 92.9 | Where replies go, if not to the address itself
```

Each address you send from has its own signature. Edit it together with the address in Settings > Account > Addresses and signatures: pick an address in the list, and its name, signature and reply-to address show beside it. Bulwark adds the signature of the address in From, and changing From changes the signature.

Pictures embedded in an HTML signature go out as inline attachments.

A picture linked by its web address goes out as a link, and many mail apps don't load it until the reader allows it. Turn on **Embed images in sent messages** below the signature to send `https:` pictures inside the message: Bulwark's server fetches them (including `https:` redirects) each time you send, so a changed logo goes out right away. PNG, JPEG, GIF and WebP up to 1 MB each work. A picture that can't be fetched in time or doesn't fit the mail server's limits stays a link, and Bulwark tells you. Messages written offline get their pictures when they are sent; ones that a plugin signed or encrypted offline keep the links. The server fetches these pictures itself, also when [`REMOTE_CONTENT_PROXY_URL`](/docs/getting-started/configuration/environment-reference#remote_content_proxy_url) is set. The setting isn't there in Lite, without a session secret, in plain-text mode, or with **No third-party traffic** on.

With several addresses, set **Signature** to **Same as** another address to give an address that address's signature. Edit it on that address; every change reaches the addresses that use it.

**Signature** in the row under the subject puts the signature into a message that has none: one written with the automatic signature turned off in Settings > Composing, or one where you deleted it. It goes to the end of a new message, and above or below the quoted text of a reply as **Signature position** says. The button shows only while the message has no signature and gets none when it is sent.

## Templates

<img class="theme-light-only" src="/screenshots/light-templates.webp" alt="The Templates menu in the composer" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-templates.webp" alt="The Templates menu in the composer" width="5120" height="2880" />

Insert reusable email templates from **Templates** under the subject:

- Search templates, listed by favorites, recently used and category
- Placeholders such as `{{date}}` and `{{sender_name}}` fill themselves in; `{{recipient_name}}`, `{{company}}` and custom placeholders are asked for when you insert the template
- Give a placeholder a default with `{{name:default}}`, for example `{{checkin_time:15:00}}`: its field starts with the default, selected, so typing replaces it and Tab keeps it. A placeholder used more than once needs the default only once; if the defaults differ, the first one counts, and the subject comes before the body
- Press `t` to open the template picker, as long as focus isn't in a text field
- Manage templates under Settings > Composing > Email templates

### Save a message as a template

Any message can become one of your templates: pick **Save as template…** in its **⋮** menu in the reader (**More actions** on a phone), or under **More actions** in its right-click menu in the list. Give it a name and click **Save**, or click **Edit details…** to set the category, recipients and favourite first. The composer's own **Templates > Save as template…** works the same way for the message you're writing.

The template keeps the message's text and formatting, without what doesn't belong in a template:

- "Re:", "Fwd:" and their equivalents in other languages are removed from the subject
- The quoted original of a reply or forward is left out, with the line that introduces it, such as "On … wrote:"
- Inline images are kept in the template. One that can't be loaded is left out, and Bulwark says how many were
- Recipients are kept only for your own mail, in Sent or Drafts or from one of your addresses, never for mail you received

Saving a template from the composer leaves out the automatic signature. A template made from a sent message can still contain the original signature. Remove it if you want to use the current sender's signature instead.

A template larger than 8 KB, which happens with images, stays in the browser it was saved in; the dialog says so before you save. The template goes to the account the message is in, and the entry is hidden when your organisation turned off personal templates.

## S/MIME compose controls

These controls come from the S/MIME plugin in the extension directory, which an administrator installs. They aren't available in Bulwark Lite. Sign and Encrypt show up as items in the composer's Options menu.

- Enable or disable signing per message when an S/MIME identity certificate is available
- Enable encryption when every recipient has a known public certificate
- Unlock protected keys on demand from the composer without leaving the draft
- Keep default signing and encryption preferences in the S/MIME settings panel
- Drafts are encrypted too while Encrypt is ticked, and Bcc recipients get copies of their own, from the plugin version after 1.7.0 (see [S/MIME](/docs/guides/smime#sending-signed-and-encrypted-mail))

## Proofreading

When your organisation installed a proofreading plugin, such as LanguageTool, the composer underlines mistakes while you type: spelling with a wavy line, grammar with a double line, style with a dotted one. Click or tap an underline, or right-click it, to see what is wrong and up to five suggestions. Picking one replaces the word; `Ctrl+Z` takes it back. **Ignore** hides that one, **Add to dictionary** stops a word being flagged, **Turn off this rule** stops that kind of hint.

From the keyboard, `Ctrl+'` goes to the next issue and `Ctrl+;` to the previous one (`Cmd` on a Mac; on a German keyboard the keys are `Ä` and `Ö`). The popup opens with the first suggestion selected: `Enter` takes it, the arrow keys move between the choices, `Esc` goes back to the text.

The control in the row under the subject shows how many issues there are. It opens a list of them, each one a button that jumps to the word, and a switch to stop checking the message you are writing. In plain-text mode there are no underlines; the list has the suggestions instead.

Proofreading is off until you turn it on under **Settings > Composing > Proofreading** or in that control, which first says where your text goes. The text you write goes to the plugin and the service it uses, without your signature or the quoted message. Nothing is sent while a message is set to be signed or encrypted. Your organisation can turn proofreading on for everyone; then the control says **Required by your organisation**.

**Writing language** in the same settings section tells the proofreading plugin and your browser's spell check which language you write in. While a proofreading plugin checks spelling, the browser's own red underlines step back, so there is one set.

## Delivery options

Next to "Request read receipt", the composer's Options menu has "Delivery notification", which asks the receiving server for a delivery status notification (DSN), and "Require encrypted delivery", which marks the message REQUIRETLS so it is never relayed over a connection without TLS. Both only show when the server supports them. Both ride on the JMAP submission; whether the far end honours them is up to that server.

**Request delivery notifications by default**, under **Settings > Privacy & security > Read receipts**, turns on Delivery notification for every message you write, where your mail server offers it. You can still turn it off for one message in the composer's Options menu.

**Require secure delivery by default**, under **Settings > Composing > Before sending** with **Show advanced settings** on, turns on "Only deliver over a secure connection" for every message you write, quick replies included (from 1.25). It shows only when your mail server supports it, and you can turn it off for one message in the Options menu. Admins can set or lock it for everyone (`requireTlsDefault`).

## Classification labels

When your organisation uses [classification labels](/docs/guides/organisation/classification-labels), the subject line ends in a label chip; on a phone it sits under the subject. Click it to pick a label, or use the arrow keys and Enter. The Options menu lists the labels too. New messages start with the default label, and replies and forwards with the original's. If your organisation requires a label, **Send** asks for one and doesn't send until you pick it. A quick reply keeps the original's label; when there is none to keep and one is required, it opens the full composer.

The label's prefix, such as `[Confidential]`, goes in front of the subject when the message is sent, once. Drafts keep the label you picked.

## Drafts

<img class="theme-light-only" src="/screenshots/light-scheduled.webp" alt="The Scheduled folder with a message waiting to be sent" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-scheduled.webp" alt="The Scheduled folder with a message waiting to be sent" width="5120" height="2880" />

Drafts save themselves two seconds after you stop typing. They sync across devices over JMAP, and closing a message keeps it in Drafts, with **Discard** in the notice at the bottom. So does leaving it for another page or message. Bulwark asks only when the draft can't be saved.

Click a draft in the Drafts folder to resume it: content, recipients, attachments, and the identity you had selected all come back.

A reply you started shows as a row of the conversation below the message it answers, marked **Draft**. A click opens it, and **Discard** is at its end. **Reply** and **Reply all** open that draft instead of starting a second one. A draft moved to Trash no longer counts.

## Keyboard shortcuts

| Shortcut               | Action               |
| ---------------------- | -------------------- |
| `Ctrl/Cmd+Enter`       | Send                 |
| `Ctrl/Cmd+Shift+Enter` | Schedule send        |
| `t`                    | Open template picker |
| `Ctrl/Cmd+'`           | Next proofreading issue |
| `Ctrl/Cmd+;`           | Previous proofreading issue |
| `Ctrl/Cmd+Shift+V`     | Paste as plain text  |
| `Alt+F10`              | Open the formatting toolbar and move into it |
| `Escape`               | Close the composer (or the proofreading popup) |
