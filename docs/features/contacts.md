---
title: Contacts
description: Address books, groups, categories, and vCard import and export.
edition: both
---

# Contacts

Contacts are stored as JMAP ContactCards (RFC 9553 and 9610), which means they live on the mail server alongside the mail rather than in a separate directory you have to keep in sync.

<img class="theme-light-only" src="/screenshots/light-contacts-detail.webp" alt="A contact's detail view" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-contacts-detail.webp" alt="A contact's detail view" width="5120" height="2880" />

## Managing contacts

- Add, edit, and delete contacts
- Multiple email addresses, phone numbers, and addresses per contact
- Pick Custom… as the phone type to give a number your own label, such as Car or Holiday home. The label is saved with the contact, so phones that sync the address book show it too (Android's custom label)
- Organization and job title fields
- Names are stored with the RFC 9553 name components (`title`, `given`, `given2`, `surname`, `generation`); QUOTED-PRINTABLE encoded vCard fields are decoded on import
- Gender and pronouns
- Birthday and anniversary fields
- Search and filter contacts list
- Advanced filters on the list: company, job title, location, email domain, birthday month, and whether a contact has an email, phone or photo
- Sort by first name or by last name
- A-Z grouping with sticky section headers (toggleable in settings)
- Right-click context menu for contact actions
- **Copy to new contact** in that menu, and in the ⋮ menu of an open contact, opens a new contact filled in from it (from 1.25). Nothing is saved until you save it. The copy joins the same groups; the photo isn't copied
- One checkbox per row to select contacts, and a box at the top of the list to select all
- Resizable sidebar for browsing contacts alongside details
- Large address books load in full: Bulwark fetches them in batches as large as the server allows

## New contact

<img class="theme-light-only" src="/screenshots/light-contacts-new.webp" alt="The new contact form with name, email, phone, organization and job title, and links for the other fields" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-contacts-new.webp" alt="The new contact form with name, email, phone, organization and job title, and links for the other fields" width="5120" height="2880" />

**New contact** opens on a short form: a photo with **Upload photo**, first and last name, email and phone with their type beside them, organization and job title. **Address**, **Birthday**, **Notes** and **Nickname** under them each add that field and put the cursor in it. **More fields** shows everything else, such as the name prefix, middle name and suffix, department, categories, more emails and phone numbers, and whether the card is a person or an organization. Editing a contact shows every field it already uses. Closing the form without saving drops your input, and **Undo** in the message at the bottom opens it again as it was.

To set or remove your own picture, open **Settings > Account > Your picture** (shown when Contacts is enabled and you have a writable personal address book). It is stored in the contact with your address in your personal address book; if there is none, Bulwark creates it.

## Detail view

The detail view shows:

- The contact's photo, which also appears when you print the contact on a sheet of its own
- A **Duplicate** action that copies the contact
- **Groups:** the groups the contact belongs to. Click a group to open it
- **Contact activity:** recent mail exchanged with this person and their upcoming calendar events

## Address book directories

Organize contacts across multiple address books:

- Create and manage separate address books (directories)
- Mark one address book as the default, so new contacts land there unless you pick another
- Rename address books in the sidebar or in Settings
- Drag contacts between address books, shared ones included
- **Save to** next to Save in the contact editor, when you have more than one address book
- The sidebar lists each address book separately
- Share address books via JMAP, as **Read only** (see contacts), **Read & write** (also add, change and delete contacts) or **Manager** (also delete and share the address book)

<div class="bw-note"><b>Note.</b> On Stalwart, the list of people you can share an address book with depends on directory queries, which an administrator turns on with <b>Allow Directory Queries</b> under <b>Settings &gt; Files &amp; Sharing &gt; Sharing</b>. Address books shared as "Read &amp; write" before the server moved from 0.16 show as read-only until the owner saves the share again.</div>

## Directory

If a shared address book contains a work card for someone in the directory, select their name to see details such as their job title, department and office. The card must belong to the same login and match the person's email address. A shared card alone cannot add anyone to the server's directory.

Search by department, job title or expertise. The department menu appears when shared cards include organisational units. Selecting a parent department includes its teams. These details come from shared address books and can be out of date. Check the source book before relying on them.

**Directory** in Contacts lists the people and groups on your mail server, read-only, with **Send email** and **Add to contacts**. In the composer, **Select from directory** picks recipients from the same list. **Show** with All, People or Groups narrows the list. Mailing lists aren't listed: Stalwart doesn't hand them to normal users.

## Trusted senders

Trusted senders are stored in a dedicated JMAP address book separate from your personal contacts. When you allow images from a sender or otherwise trust them, Bulwark saves the entry on the server, so it syncs across devices.

Taking a sender off the list deletes the entry when it holds only a name and the address. From 1.26, a contact that holds more, such as a phone number, is kept: it leaves the trusted senders and stays in its other address books, or moves to your default one.

## Categories

Organize contacts with categories:

- Assign categories to contacts via the category combo box in the contact form
- Drag-and-drop contacts to a category in the sidebar
- Filter contacts by category or use the no-category filter to find uncategorized contacts

## Groups

<img class="theme-light-only" src="/screenshots/light-contact-group.webp" alt="A contact group with its members" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-contact-group.webp" alt="A contact group with its members" width="5120" height="2880" />

Groups collect contacts you address together:

- Create your own contact groups, stored on the server with their members
- Add contacts to multiple groups
- Address a group and it expands to its members

## Possible duplicates

**Possible duplicates** lists contacts that look like the same person, by name, email address or phone number. **Merge…** makes one contact of them and lets you choose what to keep.

If they are different people, choose **Not a duplicate**. The group doesn't come up again, in none of your browsers when settings sync is on. This is kept in your settings, not in the contacts, so nobody else sees it, also in a shared address book. At the end of the list you can show the ones you marked and take a mark back.

## Autocomplete

When composing an email, Bulwark auto-completes recipient addresses (To, Cc, Bcc) from your contacts stored on the JMAP server, and from the server's directory of users and groups. On Stalwart 1.0 the directory part needs directory queries, as for sharing above.

The people you just sent a message to are suggested at once, Bcc included, for the rest of the session.

Turn on **Collect addresses you write to** in Settings > Composing to keep them for longer. It is off by default. When it is on, each recipient who is in none of your address books, not in the directory and not one of your own addresses gets a card in a **Collected Addresses** address book on the server, created the first time it is needed. The automatic Bcc of an address isn't collected. Compose suggests these cards after your contacts and the directory. The book shows in Contacts, where you can delete an address or move it to another address book with **Move to address book**, and other clients see it too. Turning the setting off collects nothing new and keeps what the book holds. Admins can set a default or lock it under **Features and settings**.

## Import and export

- **Import:** vCard (.vcf) files (RFC 6350) with duplicate detection, accessible from Settings. An imported contact keeps at most 500 values of one kind, such as email addresses or phone numbers
- **Export:** download a vCard file from **Settings > Contacts**. The file includes groups and their members. To save one group, choose **Export as vCard** in its menu. Import the file to restore the group and its membership
- **Sync:** contacts sync via JMAP with Stalwart, with local fallback when the server doesn't support contacts

<div class="bw-note bw-note-brand"><b>Also in Lite.</b> Everything on this page works in Bulwark Lite. Contacts are plain JMAP, so nothing here needs the Node.js server.</div>

## Several contacts at once

Tick the checkbox on each row, or the box at the top of the list to select all of them. The detail pane then names the contacts you selected and offers **Send email** first, then **Add to group…**, **Move to address book**, **Merge…** (when the cards can be merged), **Export as vCard** and **Delete**, followed by actions from plugins. Contacts you can't change can't be moved or deleted. Esc clears the selection. On a phone, a bar at the foot of the list holds the count, Send email and a menu with the rest.
