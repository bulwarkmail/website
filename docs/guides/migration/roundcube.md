---
title: Moving from Roundcube
description: Contacts, filters, identities and settings from Roundcube to Bulwark, with the mail server you have or on Stalwart.
---

# Moving from Roundcube

Roundcube keeps your contacts, identities, signatures, responses and preferences in its own database. Your filters are a Sieve script on the mail server. The steps were run with Roundcube 1.7.5 and Stalwart 1.0.1, which is older than the 1.0.3 that current Bulwark releases need. Steps marked "Not tested." were read in Roundcube's docs or source but not run.

## Before you start

First decide where your mail lives from now on:

- **Keep your mail server.** If Roundcube uses Dovecot or another IMAP server, Bulwark can use the same one through the Legacy Proxy, see [Use Bulwark with an IMAP server](/docs/imap-proxy). The mail and the folders stay where they are, and so do the filters. You bring over the contacts, identities and responses below. Contacts need a CardDAV server; without one they stay in the browser you import them in.
- **Move to Stalwart.** Stalwart runs, version 1.0.3 or newer, and has your account, see [Setting up Stalwart](/docs/getting-started/stalwart-setup). If Roundcube already talked to Stalwart, the mail is there. If it talked to another server, move the account with Stalwart's migration tool, Vandelay ([Stalwart's migration docs](https://stalw.art/docs/migration/)). Not tested.

Then make sure you can sign in to Bulwark with that account. The import steps below were run on Stalwart only.

Keep Roundcube running until you're done. Every step below starts there.

## Contacts

Roundcube 1.7.5 shows three address books: Personal Addresses, Collected Recipients and Trusted Senders. Address books from LDAP or CardDAV come from plugins and are kept on those servers, not in Roundcube.

Export from Roundcube:

1. Open **Contacts** and pick an address book, or a group in it, on the left.
2. Click **Export** in the toolbar. Roundcube saves the listed contacts as `contacts.vcf`. The arrow next to **Export** offers **Export all** and **Export selected**.
3. Rename the file after the address book, such as `personal.vcf`. Every export has the same name, and the browser calls the next one `contacts (1).vcf`.
4. Repeat for each address book you want to keep. Collected Recipients and Trusted Senders export the same way. Not tested.

The file is vCard 3.0. Groups are written into it as categories.

Import in Bulwark:

1. Open Contacts, click **+** next to the Contacts heading at the top of the sidebar and choose **Import contacts**. **Import contacts** in Settings > Contacts opens the same dialog.
2. Click **Click to select a vCard or CSV file** and choose the file. It can be up to 5 MB.
3. If you have more than one address book, **Import into** picks the one the contacts go to. It starts with the address book that is open in Contacts.
4. Bulwark lists the contacts it found. A contact whose email address is already in your contacts is marked **Duplicate**. Above the list, choose **Skip them** or **Update the existing contacts**.
5. Click **Import**. Bulwark says how many contacts it imported.
6. Check it: open the address book and compare the number with Roundcube, then open two or three contacts. Repeat with the next file.

<img class="theme-light-only" src="/screenshots/light-contacts-import.webp" alt="Bulwark's Import contacts dialog with the contacts found in a vCard file, each with a checkbox" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-contacts-import.webp" alt="Bulwark's Import contacts dialog with the contacts found in a vCard file, each with a checkbox" width="5120" height="2880" />

What to expect:

- In the test every field Roundcube exported arrived in Stalwart: name parts, email addresses, phone numbers, address, birthday, website, note and organisation.
- A Roundcube group arrives as a category on each of its contacts, not as a contact group. A contact in the group "Friends" gets the category "Friends", and you can filter by it in the sidebar.
- Roundcube's export has no UID for each contact. The duplicate check in the dialog compares email addresses only, so a contact without an email address is imported again if you import the file twice.

## Filters

Roundcube's filters are not in Roundcube. Its managesieve plugin writes them onto the mail server as a Sieve script, by default a filter set named `roundcube`. Out of Office and Forwarding set in Roundcube are rules in that same script.

### If you keep your mail server

The script is already where Bulwark looks for it, and nothing needs to move. The proxy needs the server's ManageSieve service turned on.

### If Roundcube already used Stalwart

Then the script is there already, and it runs. Nothing needs to move.

Bulwark opens the active script. Settings > Filters lists Roundcube's rules with "Roundcube" at the end of each row. You can't edit them in the visual builder: click one to see its script, and change or delete them with **Edit rules as code (Sieve)** there.

### If the mail server moved with Vandelay

Vandelay copies the account's Sieve scripts over ManageSieve and makes the script that was active on the old server active on Stalwart. In the test, the `roundcube` script arrived and became the active script. The old server in that test was another Stalwart standing in for Dovecot; a real Dovecot server was not tested. Vandelay skips a script named `vacation`, because Stalwart keeps that name for itself: rename such a script on the old server first.

### By copying the script

First keep a copy of the filters you have in Bulwark, if there are any. **Saving makes the pasted script the active one, and it replaces the rules you made in Bulwark.**

1. In Bulwark, open Settings > Filters, turn on **Show advanced settings** at the foot of the settings menu, and click **Edit rules as code (Sieve)**. If the box isn't empty, copy its text into a file on your computer.
2. In Roundcube, open Settings > Filters, click **Actions** and choose **Download**. Roundcube saves the script as `roundcube.txt`. **Edit filter set** in the same menu shows the script as text.
3. Paste the script into Bulwark's text box and go through these points:

   - Out of office: Roundcube's Out of Office is the `vacation` rule inside the script. Bulwark's own Out of office (Settings > Out of office) is a separate script. If you keep both on, both can answer the same message (Not tested). Delete the rule from the script, or leave Bulwark's Out of office off.
   - The script becomes active: a filter set you had switched off in Roundcube runs from now on.
   - Folder names: each `fileinto "..."` has to name a folder that exists on Stalwart. If a folder had another name on the old server, change it in the script.
   - Dovecot-only commands: Stalwart rejects commands that only Dovecot knows, such as `pipe` from `vnd.dovecot.pipe`. **Check** shows the line and column. Remove those rules.

4. Click **Check**. It has to say that the code has no mistakes.
5. Click **Save**. If the script replaces rules you made in Bulwark's visual builder, Bulwark asks **Replace your visual rules?** first.
6. Check it with a real mail: send yourself one that a rule matches, for example with the sender or subject of a newsletter rule, and look whether it lands in the right folder. If it doesn't, paste the copy from step 1 back and save.

[RFC 5228](https://www.rfc-editor.org/rfc/rfc5228) describes the Sieve language. Stalwart lists the extensions it knows in [its Sieve documentation](https://stalw.art/docs/sieve/user-scripts).

```picture
name: sieve-check
alt: The dialog Filter rules as code with a pasted Sieve script and the line The code has no mistakes
width: 732
1 | 90.3 | 50 | Paste the script here
2 | 19.6 | 90.2 | Checks it on the mail server
3 | 36.2 | 78.7 | Save once it says this
```

This is the script Roundcube wrote in the test for one filter and an Out of Office reply. Stalwart validated it without changes:

```sieve
require ["fileinto","vacation"];
# rule:[Out of Office]
if true
{
	vacation :subject "Away" "I am away until Monday.";
}
# rule:[Newsletters]
if allof (header :contains "from" "news@shop.example")
{
	fileinto "INBOX";
}
```

## Identities and signatures

Roundcube has no export for identities. Copy each one by hand.

1. In Roundcube, open Settings > Identities and an identity. Note the name, email address, reply-to, Bcc and signature.
2. In Bulwark, open Settings > Account. **Addresses and signatures** lists the addresses you can send from.
3. Pick the address Stalwart made for your account, or click **Add address**, which asks for the address and the name. Beside the list are **Your name**, **Signature**, **Reply-to address** and **Default address**, and **Use for new mail** on every address but the default. **Always Bcc** shows once you turn on **Show advanced settings**.

- The signature editor takes formatted text. To paste a signature as HTML code, turn on **Show advanced settings** and click **Edit as HTML** above the signature. Roundcube stores an HTML signature as HTML in its `identities` table, so an admin can copy the code from there.
- How long a signature can be depends on the server: Stalwart up to 1.2.1 takes 2047 bytes, from 1.2.2 the admin sets it (100 KB by default). If the server refuses a signature, the field says so.
- Stalwart refuses an address that isn't on your account. If you sent from other addresses in Roundcube, your admin adds them to your account in Stalwart first.
- The organization of a Roundcube identity has no field in Bulwark. Put it in the signature.

## Calendars

Roundcube 1.7.5 has no calendar of its own. If you used a calendar plugin, export the calendar as an `.ics` file with that plugin and import it in Bulwark: in Calendar, open **More actions** (⋮) and choose **Import calendar…**. Not tested.

## Responses

Roundcube's responses (Settings > Responses) have no export. Recreate them as Bulwark templates: Settings > Composing, **Email templates**, **New template**. If you don't see templates, your admin has turned them off. Not tested.

## What has no counterpart

- Roundcube's preferences are stored in its database with no export, and Bulwark has no import for them. Set Bulwark up again in Settings.
- Address books from LDAP or CardDAV plugins stay on their own servers. This page doesn't cover them.
