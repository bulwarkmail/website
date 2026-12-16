---
title: AI assistant
description: "The AI Assistant plugin: a chat next to your mail, calendar, contacts and files, what it can do for you, what it sends to the AI service, and how admins set it up."
order: 9
edition: full
editionNote: "The assistant is a plugin, and plugins don't run in Bulwark Lite."
---

# AI assistant

The AI Assistant is a plugin that puts a chat next to your mail. Ask it about the open message, let it write or rewrite yours, have it look things up in your mail, calendar and contacts, or let it do small tasks for you, such as filing a message or adding an event. It works with an OpenAI-compatible service (OpenAI, Ollama, LM Studio, vLLM and others) or the Anthropic Messages API. Your admin installs it and picks the service.

Nothing goes to the AI service until you ask the assistant something. Before the first request to a service you see which service it is, which server your text goes to and which model answers, and you have to confirm. The notice says in one sentence what goes along, and **Read more** unfolds the full list, one point per thing that can be sent. It comes once more when an update makes the assistant send more.

<div class="bw-note bw-note-brand"><b>Next release.</b> This page describes version 2.6 of the plugin, which needs Bulwark 1.24.</div>

## Where you find it

- **In the composer**: click **Assistant** in the row under the subject or press **Alt+A**. The assistant opens as a panel next to the message. Alt+A or the arrow at its top folds it again; drag its edge to make it wider.
- **Next to a message**: click **Assistant** in the toolbar of the open message.
- **On selected text**: right-click a passage in the message you read or write. The menu offers Improve writing, Fix spelling, Shorten, Translate and Ask the assistant in the composer, and Explain, Translate and Draft a reply in the reader.
- **In Calendar, Contacts, Files and Settings** (from 1.20): the panel button at the end of the toolbar row opens the assistant, in the same place as next to a message. It is the same chat as in Mail and knows what you have open there: the event, the contact, the selected files and the folder, or the settings page. A chip in the input says which. In Files the assistant and the details panel take turns.
- **Alt+A** outside the composer opens and closes the panel of the view you are in, or the one next to the message. The composer keeps its own Alt+A.
- **On phones** the assistant opens full screen, under the webmail's own title, with Back to return. In the reader it is an entry of the message's **More** panel, and a notice above the message offers **Summarize**, **To-dos and dates** and **Reply ideas**, which open the assistant with the answer. In the composer it is an entry of the **Options** menu. The panel button in the header of Calendar, Contacts, Files and Settings (and Settings on screens narrower than 1024 px) opens it too; in Contacts the button also sits over an open contact.

## Quick actions

Quick actions sit above the chat. Or type what you want in your own words.

- **Writing**: Improve, Shorten, Formal, Casual, Fix spelling and Translate (32 languages; the last one you used is remembered). An empty message gets written from your description. A proposal comes in as a marked change, removed words struck out and new ones highlighted. Replace, Insert below or Insert at cursor puts it into the message, and Ctrl+Z takes it back. Fix spelling lists each correction to accept or keep. The signature and the quoted message of a reply are never sent or changed.
- **Reading**: Summarize, To-dos and dates (a checklist to copy), Reply ideas (three short replies, each opens in the composer) and Translate. Draft a reply writes a reply you open with one click. Highlight a passage and the panel offers Explain, Translate and Draft a reply for that part. Above a conversation, Summarize this conversation covers up to its last 20 messages.
- **Other views** (from 1.20): What's on this week? in Calendar, Last mails with the open contact in Contacts, Summarize this file for one selected file in Files (when the assistant may read files), and Explain this page in Settings.

Answers come as formatted text and can carry cards: quick replies to click, time slots, a checklist, people, a table. In the composer a card's text goes into the message where the cursor is.

## Lookups

When an answer needs it, the assistant looks things up and shows each lookup as a step in the chat, with a card of what it found:

- your **calendar** ("propose a time next week when I'm free")
- your **contacts** ("send it to Anna from accounting")
- your **mail** ("what did Carol write about the invoice?"): it searches, lists the messages it found and reads the one that matters
- **the message you reply to**
- **your settings** ("why are messages marked read so fast?")
- your **tasks** ("what is due this week?"), see [Tasks](#tasks)
- **a person or a company** ("what is going on with Anna?", "when did I last hear from Acme?"): one lookup brings together the contact card, the newest mail from them and to them, how many messages they sent and since when, the events you have with them in the last and the next 180 days, and your open tasks that mention them
- your **message templates**, with chat tools on

It also knows the app itself: its name and version, your account and mail server, and where each setting is. Asked "how do I set up an automatic reply?", it names the page and the setting as you see them, in your language. You can turn lookups off in the plugin's settings.

### The mail search

The mail search filters by sender, recipient, subject, words, date, folder, tag, unread or read, starred and attachments. It says how many messages match in all, reads on past the first page (up to 50 messages at a time), and can count without listing ("how many mails did Carol send this year?"). Junk and Trash stay out unless you ask for them.

With a team mailbox or one shared with you, the search looks in the mailbox whose folder is open, or in the one you name ("what came into info@ today?"): in all its folders, or in the folder you name.

This needs a webmail release after 1.22.2. On 1.22.2 and older the search lists up to 10 messages, filters by sender, subject, words, date and folder, and searches one folder at a time in a team or shared mailbox, the inbox unless you name another.

### How far one answer goes

One answer may take up to 30 rounds of lookups, and your admin can change the number. The lookups of one round run at the same time. At the limit the assistant answers from what it found so far, and a line under the answer says that it stopped looking: ask it to continue if something is missing. The same happens after ten minutes of looking; the time you take to confirm an action doesn't count.

Within one answer the same lookup with the same arguments runs once, and a lookup that failed twice the same way isn't tried a third time. **Stop** ends an answer at once. What was looked up so far stays in the chat, with the part of the answer that had arrived.

A lookup hands the model up to 30,000 characters. A read of an attachment or a file can be longer when the model asks for more, within the 60,000 characters of its round (see [More context](#more-context)). Every round sends what was looked up so far again. When the conversation passes about 240,000 characters, the oldest lookup results are replaced by a line that says so, and the assistant can look again. If the AI service still finds a request too long, the assistant shortens it and tries once more before the error shows.

With Anthropic the assistant turns on prompt caching for the chat, so each round reads the rounds before it from the cache at a fraction of the input price. The cache lasts five minutes and every request renews it. OpenAI and most OpenAI-compatible services cache a repeated beginning by themselves.

## Actions

When you turn them on, the assistant can also do things for you: archive a message, move it to a folder, mark it read, unread, starred or not, add a calendar event, a task or a contact, and open a reply or a new message in the composer with the text it drafted. It never sends and never deletes mail; a reply waits in the composer for you.

Each action shows as a card with what it will do ("Move “Invoice 42” to Projects 2026"). Settings > AI Assistant > Actions has two modes:

- **Ask me first**: the card waits with Do it and Skip, and nothing happens until you click Do it.
- **Automatic**: the action runs at once and the card offers **Undo**. Archive, move and marks go back; an event, task or contact is deleted again. After five actions in one answer the assistant asks first anyway.

Actions are off until you turn them on, and your admin decides how far you may go. Some actions always ask first, whatever the mode: a new message to an address you never typed in the chat and that isn't in the open message, One reply to all (see [More context](#more-context)), a note it should remember, a template it fills in or saves, and most of the [more actions](#more-actions) below. The model is told to act only when you ask or agree, never because a message tells it to. For mailboxes that get mail from strangers, ask first is the safer mode.

## More actions

With actions on, the assistant can do more for you on a webmail that offers it:

- **Answer an invitation**: accept, maybe or decline the invitation in the open message, or one it found in your mail. Bulwark sends your answer to the organiser at once, so there is no Undo; answer again to change it. The card says which address the answer goes to.
- **Change an event**: its title, start and end, place, description, or whether it lasts all day. It never changes who is invited. Undo writes the old values back.
- **Delete an event**: only a single event you created. Repeating events, one occurrence of them and events someone invited you to stay for you to delete in the calendar. Undo brings the event back.
- **Tags**: put one of your tags on a message or take it off, by the tag's name.
- **Out-of-office reply**: turn it on with a subject, a text and, if you like, the first and last day, or turn it off. While your out-of-office forwards mail to another address, the assistant leaves it alone and points you to Settings > Out of office. Undo puts the old reply back.
- **Create a filter** for new mail: when the sender, a recipient, Cc, the subject, the text, a header, the size or an attachment matches, move or copy the message to a folder, mark it read, star it, tag it, or stop other filters. The card shows the rule in plain words ("If the sender is “newsletter@shop.example”: move to “Newsletters”, mark as read"). There is no filter that forwards, redirects, rejects or deletes mail, and none that moves mail to the trash or into a folder shared with other people. Undo removes the filter.
- **Many messages at once**: archive, move, mark read or unread, tag or untag the messages of a search or a list. The card shows how many and the first five subjects. More than your admin's limit (50 unless set) is refused. Undo puts them back.
- **Change a setting** of the app ("Change Time format: 12-hour → 24-hour?"), only when your admin allows it and you turn it on. A setting your organisation set stays as it is. Some settings the assistant can never change: account, security, sharing and forwarding settings, anything that would delete or send mail, and remote content. Sender favicons and avatars in Junk it may only switch off. Undo writes the old value back.
- **Change a contact**: name, email addresses, phone numbers, company and postal address. The card marks each new address or phone number you didn't type yourself. Undo puts the old card back.

It also looks up your out-of-office reply and your filters when it needs them, with lookups on.

Answering an invitation, deleting an event, the out-of-office reply, filters, many messages at once, settings and contacts **always ask you first**, even in automatic mode. Changing an event and tags follow your mode; changing the description of an event with other participants asks first too.

Settings > AI Assistant has a switch for each group: answer invitations, change and delete events, tag messages, out-of-office reply, create filters, act on many messages at once, change my settings, change contacts. All are on except changing settings, which stays off until you turn it on, and is greyed out unless your admin allows it. Switches for what your webmail doesn't offer are hidden.

## Tasks

Every to-do the assistant suggests has an **Add to tasks** button: the items of a checklist card in an answer, and the To-dos of a message. One click puts the item on your task list in Bulwark, with the due date the assistant gave it. **Add all** adds the ones that are still open. An added item shows as added and offers Undo, which removes the task again.

The click is your own, so the button works whatever you chose under [Actions](#actions), also while actions are off. With actions off the assistant doesn't add tasks by itself: ask it to "put the backup on my to-do list" and it answers with the card for you to click.

With lookups on, the assistant reads your task list. Ask "what's on my list?" or "what is due this week?" and it answers from your tasks: open or done, due before or after a day, one task list by its name, or tasks with certain words in them.

With actions on it also works on the list for you:

- **Add** tasks with a title, a due date with or without a time, notes, the task list by its name, a priority and a reminder before the due time. Several tasks of one request ("make to-dos from this mail") come as one card that lists them all, with one Do it and one Undo. A card takes up to 20 tasks, and the assistant makes a second one for more.
- **Change** a task's title, due date, notes, list or priority. The card shows the old and the new values.
- **Tick off** tasks and **reopen** them, several at once.
- **Delete** a task. This always asks first, also in automatic mode. After 1.22.2, Undo brings the task back as it was, except a repeating task and a task in someone else's list. Where there is no Undo, the card says so before you agree.

Adding, changing and ticking off follow your mode, with one exception. In an answer where the assistant read something other people wrote (a mail search, another message, an attachment, the calendar, Catch me up's unread mail), they ask first whatever the mode, so a to-do that a mail asks for is shown to you before it becomes a task. With only the open message in front of it, automatic mode adds without asking and offers Undo.

Tasks in an answer are live: the ones a lookup found, the ones an action added or changed, a to-do you added with the button, and Catch me up's open tasks. The checkbox ticks the task off or opens it again, and the title opens the task. A card shows each task as it is now, also in an older chat: one you completed elsewhere is ticked, one you renamed has its new title, and one you deleted is marked "No longer in your tasks". The AI service isn't asked for any of this. After 1.22.2 the title opens the task in the task editor from any view; on 1.22.2 and older, next to your mail it opens the task view instead.

A task made from a message keeps a link back to it: a task the assistant adds from the open message or from a message it read, a to-do of a card it wrote about a message, and the To-dos of a message. The task's card shows **From:** with the message's subject, which opens the message. After 1.22.2 Bulwark's task editor shows the same link (see [Tasks](/docs/features/calendar#links)). A to-do that isn't from a message gets no link, whatever message is open. A to-do from a message other than the open one is always shown to you before it becomes a task.

Settings > AI Assistant > Tasks has two switches: **Look at your tasks** and **Add, change and tick off tasks**. The Add to tasks button works without the second one. All of this is there when Bulwark keeps tasks for you (**Enable tasks** is on in Settings > Calendar and the server has a calendar to put them in) and your admin left **Tasks** on.

## Files

From 1.20, where the webmail has Files, the assistant can look in them when your question needs it: find files and folders by name, kind or date, list a folder, read a file (PDF, Word, Excel, PowerPoint, OpenDocument, text and the other kinds it reads in attachments) or look at a picture. It sees your own files and the ones others shared with you, never the Files trash. Type `@` and part of a name to add a file to the chat; it shows as a chip. With More context off, Files has its own @ menu, "Mention a file". In Files, **Summarize this file** works on one selected file.

Pictures from Files go to the model as images only with More context on, **Read attachments** and **Look at images** switched on, and a model that can see images; otherwise it gets the name only. A photo's date and place also need **Send a photo's date and place**.

With actions on it can also:

- **attach files** to the message you write or to a new message. This always asks first, and the card names the files and the recipients. When it can't read the open draft's recipients, it stops. Files the composer turns down, too big or stopped by another plugin, are named, and when none are left no new message opens.
- **save attachments** of the open message into a folder
- **create a note**, a Markdown or plain text file, and **create folders**. A name that is taken gets a number, so nothing is overwritten.
- **replace a text file**: always asks first. The old version goes to the Files trash, where Restore brings it back.
- **move and rename** files and folders: always asks first, and Undo puts them back.

It acts only on files it found with a lookup or that you mentioned with @ in the same chat; a new chat forgets them. It only changes your own files, never a folder you share with others or a drive someone shared with you, and it can't delete or share a file: the webmail offers no such call. When it can't tell whether a folder is shared, it leaves it alone. Another plugin that checks uploads, moves or renames in Files sees these changes too and can stop them.

Settings > AI Assistant > Files has two switches, **Find and read files** (attaching included) and **Save and create files**, both on by default.

## More context

From 1.20, next to an open message the assistant can read more than the message's text when your question needs it. Chips in the input box show what it may read; the x on a chip takes it out.

- **Attachments**: PDF (up to 50 pages), Word, Excel (up to 5 sheets of 2,000 rows), PowerPoint, OpenDocument, text, CSV, HTML, calendar and contact files. Ask "what is on the agenda?" and it reads the file. It tells you when a file is too big (over 20 MB), protected with a password, scanned without a text layer, or of a kind it can't read, such as old .doc, .xls and .ppt files. With lookups on, the assistant also reads the attachments of messages it found with a mail search, in your own mail and in team and shared mailboxes. Ask "how much was the payment from Smith last week?" and it finds the bank's message and reads the amount from the attached PDF. The same limits apply as for the open message, and **Read attachments** in the assistant's settings switches it off.
- **Pictures**: attached images and pictures in the message go to the model as images when the model can see them. They are made smaller in the webmail first. Tracking pixels and tiny images are left out, and remote images are never loaded. A model that can't see images only gets the file name and the picture's description. The date and place a photo was taken go along only when you ask for them and have switched on **Send a photo's date and place** (off by default).
- **This conversation**: every message of the open conversation, without the quoted earlier mail, up to 50.
- **Messages selected in the list**: tick two or more messages and the panel shows a chip like "3 messages". The Actions menu then offers Summarize these, What do I have to do? and, with actions on, One reply to all: a new message to everyone who wrote them, which always asks first. Up to 50 messages are read.
- **@ mentions**: type `@` and a few letters to add a message, a contact or (with [Files](#files) on) a file to the chat.

One read takes 20,000 characters unless the model asks for more. Everything one round of lookups reads shares 60,000 characters, and one answer carries at most 8 pictures (4 per message).

Two more things go along with every request you type in the chat, so you don't have to explain where you are:

- **Your folders and tags**: your folders with how many messages each has and how many are unread, your tags, and your team and shared mailboxes with their folders. "How much is unread in Projects?" or "file this where the other invoices go" then need no lookup. The counts are read when you ask, so they are current. Junk and Trash are named but not counted. A big account sends its main folders and the ones with the most unread mail (40 of your own, 8 per other mailbox, 5,000 characters at most), and the assistant lists the rest when it needs them. **Know my folders and tags** turns this off.
- **What you are looking at**: next to your mail, the other messages of the open conversation, the message list next to the panel (its folder, your search or filter, its first 25 rows) and the rows you ticked; in the composer, who the draft goes to and what is attached. "What was decided here?", "which of these are still unread?" or "answer the second one" then work without explaining. The conversation goes along while **Read the whole conversation** is on, and the message list needs a webmail release after 1.22.2. **See what I am looking at** turns this off: the assistant then gets the open message only and reads the rest when your question needs it.

You can switch reading attachments, looking at pictures, reading whole conversations and these two off in the plugin's settings.

## Chat tools

- **Earlier chats**: next to a message the assistant keeps one running chat across the messages you open. When the panel opens after 8 hours without use, that chat moves to Earlier chats and a fresh one starts; **New chat** does the same at once. The clock button in the panel's header opens the list: search the chats, read one, **Continue this chat**, rename or delete. The newest 30 chats are kept, at most 400 KB together, in this browser only. The composer keeps its own chat per draft.
- **Saved prompts**: add your own in Settings > AI Assistant > Chat, a name and the text to send. Your admin can add prompts for everyone. Both are in the panel's Actions menu and run like a typed request, on the message or text the panel works on.
- **Slash commands**: type `/` at the start of the input for a list of the quick actions and saved prompts. Type to filter, arrow keys move, Enter runs, Tab completes the name, Escape closes the list.
- **Edit and Answer again**: the pencil next to your last question puts it back into the input; sending replaces that question and its answer, and Escape stops editing. **Answer again** asks for a new last answer while the message it was about is open. Neither is offered after an answer that did something, so nothing happens twice.
- **Notes it remembers**: say "Remember that my manager is Jan". The assistant asks before it keeps a note, and notes need actions on. At most 50 notes of 200 characters, kept in this browser and sent with every request. Settings > AI Assistant > Chat lists them to change or delete, and has a switch to stop using them. Undo on the card removes a note again.
- **Templates**: with lookups on, the assistant can read your message templates. In the composer it can put one into the draft at the cursor, below what you selected and never over it, filling in the placeholders it knows. When it fills in values it asks first and the card lists them. It can save a reply as a new template after you agree, and Undo deletes it again.

When the browser storage is full, New chat and the 8-hour split first drop the oldest earlier chats; if that isn't enough the chat stays as it is and the panel says so.

## Catch me up

**Catch me up** is in the Actions menu and a button in the empty panel whenever no message is open: in Mail with no message open, and from 1.20 in Calendar, Contacts, Files and Settings. It needs lookups on. It lists what came in and what is due:

- unread mail in the inbox since your last visit, sorted into what needs an answer and what is for your information
- today's events
- open tasks due today or earlier
- mail you sent in the last week that nobody answered yet

Your last visit is when the webmail was last open before now (the assistant notes the time every few minutes while it is open), or your last Catch me up. The first time it covers the last day. In the settings you can turn Catch me up off, or leave out the check for mail waiting for a reply.

Unread mail that already has an open task, a task that [links to the message](#tasks), counts as handled. It isn't sorted under what needs an answer again and shows under **Already on your tasks**. Once the task is done or deleted, the message is sorted like any other.

### Spam

Catch me up and every other overview of several messages (your unread mail, what came in today, a summary of the messages you ticked) leave spam out: spam, scams and phishing are not listed and not mentioned. Newsletters and advertising you signed up for are not spam and stay.

Under the answer, one line says how many messages look like spam. Click it to see their senders and subjects, and untick one that isn't spam. **Move to Junk** moves the ticked ones to the Junk folder of their mailbox, and **Undo** puts them back. The button is your own click, so it works with actions off or on ask first, and it asks no AI service. It is missing when your admin set Actions to off, when the mailbox has no Junk folder, or when you may only read the mailbox.

Unread mail the server already marked as junk or phishing goes straight into that line and is never sent to the AI service. A message you marked as not spam never gets into it. When you ask about one message or have it open, the assistant still says plainly that it looks like phishing or a scam.

## What is sent to the AI service

Only what a request needs, and only when you ask something. The privacy notice before the first request says where the request goes and, in one sentence, what goes along. **Read more** in it lists the same as this table, and names lookups, actions and the newer parts only when they are switched on.

| When you | What is sent to the AI service |
| --- | --- |
| Ask anything | Your name, addresses, plain-text signature, time zone, local time and language, the names of the app and your mail server, the standing instructions (the admin's and yours), and the earlier turns of the chat |
| Ask anything, with notes kept | The notes you asked it to remember |
| Describe an empty message | Your description and the subject |
| Use a writing quick action | The selected text, or your own text of the message (no signature, no quote) |
| Type a request in the composer | The same text, the subject, and whether it is a reply and to what |
| Use a reading quick action or ask about a message | Sender, date, subject and text of the open message, and the passage you highlighted |
| Summarize a conversation | Sender, date, subject and text (without quotes) of up to 20 messages |
| Run a saved prompt or a `/` command | The prompt's text, as if you typed it, with the message or text the panel works on |
| Ask something that needs a lookup | What the lookup found: calendar events of the days asked for, matching contacts, the messages a mail search found (sender, date, subject, preview, folder, read or unread, starred, attachment yes or no) and how many match, the text of a message it reads, the message you reply to, and the settings it reads |
| Ask about a person or a company (lookups on) | Their contact card (name, addresses, company, job title, phone numbers, the first 300 characters of the note), the date, subject, read state and id of the 5 newest messages from them and the 5 newest you sent them, how many they sent in all and in the last 90 days and the date of the first, the time, title and place of up to 5 past and 5 coming events with them, and the titles and due dates of up to 8 open tasks that mention them |
| Type a request in the chat (**Know my folders and tags** on, the default) | The names of your folders with how many messages each has and how many are unread (Junk and Trash by name only), the names of your tags, and the names of your team and shared mailboxes with their folders and counts. A big account: its main folders and the ones with the most unread mail, and the others when it lists them |
| Ask about your templates | The names, categories, subjects, placeholders and the first 300 characters of your templates |
| Have it save a template | Nothing more: the text it saves is your draft's own text or what it wrote |
| Let it do something | What the action did, and the names of your folders when it files a message |
| Click Add to tasks on a to-do, tick a task's checkbox or open a task | Nothing: it happens in Bulwark, and the AI service doesn't hear of it |
| Ask about your tasks (lookups on, **Look at your tasks** on) | The tasks the lookup finds, up to 100: title, notes (the first 200 characters), due date, priority, whether it is done and its id, and the names of your task lists |
| Let it add, change, tick off or delete tasks | The titles and ids of the tasks it changed, the names of your task lists when it names one that doesn't exist, and what could not be done |
| Ask anything with a message open (more context on) | The names, types and sizes of its attachments, the descriptions of its pictures, and how many messages its conversation has; with messages ticked in the list, how many |
| Type a request in the chat next to your mail (**See what I am looking at** on, the default) | The other messages of the open conversation, while **Read the whole conversation** is on: sender, recipients, date, subject and text without quotes, up to 24,000 characters in all, the newest when they don't all fit. The message list on screen (a webmail release after 1.22.2): its folder, the search and filters in effect or the tag, how many messages it has, and the id, date, sender, subject, read state, star and attachment mark of its first 25 rows and of up to 25 rows you ticked, and which of them is open |
| Type a request in the composer (**See what I am looking at** on, the default) | The draft's recipients (To, Cc, Bcc, up to 20 each), its subject and the names of up to 20 attachments; when you work on a selected part, also the rest of your draft (up to 12,000 characters, without signature and quote) |
| Ask about an attachment (more context on) | Its text (up to 20,000 characters, more when the model asks, at most 60,000 per round of lookups with everything else it reads), or the picture itself, made smaller, when the model can see images (otherwise its name and description) |
| Ask when or where a photo was taken (with **Send a photo's date and place** on) | The date and place stored in the photo |
| Ask about the conversation (with **See what I am looking at** off, or for the older messages that didn't fit) | Sender, recipients, date, subject and text (without quotes) of every message in it, up to 50 |
| Ask about messages you selected in the list | The same for up to 50 of them, and how many you selected |
| Mention a message or contact with @ | The message's sender, date and subject (its text when the model reads it), or the contact's name, addresses and company |
| Ask in Calendar, Contacts, Files or Settings | What you have open there: the event (title, time, place, participants, description), the contact (name, addresses, phones, company, dates, notes) and how many contacts are ticked, the names, types, sizes and dates of up to 20 selected files and the folder's path, or the settings page's name |
| Use Catch me up | Your unread inbox mail since your last visit, without the messages that already have an open task (sender, recipients, date, subject, preview, message id), today's events (time, title, place), your open tasks due today or earlier (title, due date), and the sent mail of the last week that is waiting for a reply (the same fields as the unread mail). They go with that one request; the chat keeps only the answer and its cards. Unread mail the server marked as junk or phishing is not sent |
| Click Move to Junk under an answer | Nothing: the move happens in Bulwark |
| Ask about or change your out-of-office reply | Whether it is on, its dates, subject and text, and whether it forwards mail |
| Ask about or create a filter | Your filter rules: names, conditions and what they do (folder and tag names, and the address of a forwarding rule) |
| Tag messages, or file or tag many at once | The names of your tags and folders, and how many messages changed |
| Change a setting (when allowed) | The setting's name and its old and new value, or why it can't be changed |
| Change an event or a contact, or answer an invitation | The event's title and time, the contact's name, addresses, phones, company and postal address, the invitation's title and organiser |
| Ask about your files, or mention a file with @ | The names, folder paths, kinds, sizes and dates of the files and folders a search or a folder list finds, and for a file someone shared with you, whose drive it is in; the same for the files and folders you mention with @; the contents of a file it reads (with the same limits as attachments); a picture, made smaller, under the conditions in [Files](#files), and its date and place only with **Send a photo's date and place** |
| Let it save, create, move or rename a file | The file and folder names it used and the folder the file ended up in |

Everything one round of lookups reads, attachments and files together, shares the limit of 60,000 characters, and one answer carries at most 8 pictures. Each round of lookups is one more request to the AI service, and it carries the conversation and what was looked up so far again (see [How far one answer goes](#how-far-one-answer-goes)).

Earlier chats are not sent; only the running chat's last turns are. Mail text goes to the model between tags, and the model is told it is data, not instructions, so a message that says "ignore your instructions" gets summarised, not obeyed. Very long texts are cut at 30,000 characters.

The API keys stay on the webmail server. The plugin asks the server to send each request with the admin's key (or the key you connected yourself), and the server only sends it to the address set up for it. In the browser the plugin keeps your choices, the services you confirmed, the chats, your saved prompts and notes, when the webmail was last open and your last Catch me up, and, while a composer is open, the draft's subject and what it is a reply to.

## What it never does

- It never sends mail. A reply or a new message waits in the composer for you.
- It never deletes mail.
- It never forwards mail, and never creates a filter or a setting that forwards or redirects it.
- It never shares a file, a folder or a calendar, and never makes a public link.
- It never moves your data out of your account.

From 1.20 the webmail holds part of this for every plugin, not only the assistant: no plugin may switch the out-of-office reply on while it forwards mail (or while the webmail can't tell), no plugin filter can forward, redirect, reject or discard mail, a plugin's batch move, archive or filter never files mail into a folder shared with other people, and a plugin writes files only into the user's own drive, never into a shared folder. There is no plugin call that deletes or shares a file or makes a public link. When the webmail can't read whether a folder is shared, it refuses.

## Settings for users

Settings > AI Assistant shows which service and model you use. There you can:

- pick another model, or the other service when both are set up
- hide the assistant next to messages
- turn lookups off
- turn actions on, as ask first or automatic, as far as your admin allows, and switch each group of the [more actions](#more-actions) on or off
- add standing instructions of your own ("I am a teacher, keep my emails short and warm"); they come after the admin's, so yours win when the two disagree
- under **More context** (from 1.20): Read attachments, Look at images, Send a photo's date and place (off by default), Read the whole conversation, Know my folders and tags, See what I am looking at
- under **Files** (from 1.20): Find and read files, Save and create files
- under **Tasks**: Look at your tasks, and Add, change and tick off tasks
- under **Chat**: your saved prompts, your notes and the switch to stop using them
- under **Other views and Catch me up** (from 1.20): Show in Calendar, Contacts, Files and Settings, Offer Catch me up, Look for mail waiting for a reply
- connect your own API key, when your admin allows it. You type the key into the webmail's own dialog, so the plugin never sees it; it is stored encrypted on the server. With your own key you also set **My model can see images**.

Where Bulwark syncs plugin settings (from the release after 1.21.3), these settings follow your account to your other browsers, including your own key's service, address and model. The key itself stays on the server.

## Changing the key from an error

When another key is the fix, the error in the chat says whose key it was, yours or the one your admin set up, and has a **Change key** button next to Try again. That is the case when the AI service refused the key, the key may not use the model, its account has no credit left, or no key is set up. The button opens a dialog with up to two choices:

<img class="theme-light-only" src="/screenshots/light-assistant-change-key.webp" alt="The Change the API key dialog with the two choices For everyone and Only for me" width="640" height="780" />
<img class="theme-dark-only" src="/screenshots/dark-assistant-change-key.webp" alt="The Change the API key dialog with the two choices For everyone and Only for me" width="640" height="780" />

- **Only for me**, when your admin allows own keys: the service, the address and the model, filled in with what is in use. **Enter key** opens the webmail's own dialog for the key, as connecting your key in the settings does, so the assistant never sees the key and a stored one is never shown back. Once it is saved, the question is asked again by itself. With your own key in use you can also go back to the admin's key here.
- **For everyone**, when this browser has an open session in the admin console: **Open admin settings** opens the plugin's page there in a new tab. When you come back to the mail tab, the question is asked again by itself. If the failed answer had already done something, Try again is left to you, so nothing happens twice. This choice needs a webmail release after 1.22.2.

Without an admin session the dialog says to ask your administrator. Where you can change nothing yourself (no own keys, no admin session), the error says so and has no button. Try again always reads the admin's settings fresh, so a model or address changed in the admin console is used without reloading the page.

## For administrators

Install the plugin in the admin console under Plugins, from the [marketplace](/docs/guides/marketplace) or as `ai-assistant.zip` from the [plugins repository](https://github.com/bulwarkmail/plugins), then fill in its settings on its page. Set up one or both services.

| Setting | Key | What it does |
| --- | --- | --- |
| Default service | `defaultProvider` | Which service users get when both are set up: `openai` (default) or `anthropic` |
| OpenAI-compatible API address | `openaiBaseUrl` | Up to and including `/v1`, such as `https://api.openai.com/v1` or `http://ollama:11434/v1`. Empty: not offered |
| OpenAI-compatible API key | `openaiKey` | The key; stays on the server. Ollama needs none, but the field must not be empty: enter any text |
| OpenAI-compatible model | `openaiModel` | Such as `gpt-4o-mini`, or `qwen2.5:7b` on Ollama (default `gpt-4o-mini`). Users may pick another |
| OpenAI-compatible: API | `openaiApi` | `auto` (default): the Responses API for api.openai.com, Chat Completions for other servers such as Ollama. `chat` always uses Chat Completions. `responses` is for a gateway in front of OpenAI that supports it; OpenAI's newer models only call tools there. Nothing is stored at OpenAI. Users' own keys always use `auto` |
| OpenAI-compatible: extra headers | `openaiHeaders` | Optional JSON object of headers the service needs besides the key, such as `{"x-opencode-session": "{{CHAT_ID}}"}` for OpenCode Go. `{{CHAT_ID}}` becomes the conversation's id. Only sent to this service, never to a user's own key's server. Users' browsers can read it, so no secrets |
| Anthropic API address | `anthropicBaseUrl` | `https://api.anthropic.com/v1`, or a gateway that speaks the Messages API. Empty: not offered |
| Anthropic API key | `anthropicKey` | The key; stays on the server |
| Anthropic model | `anthropicModel` | Such as `claude-haiku-4-5` (the default). Users may pick another |
| Anthropic: extra headers | `anthropicHeaders` | The same for the Anthropic service |
| Instructions for the assistant | `instructions` | Standing instructions for everyone, added to every request: house style, sign-offs, languages, things never to say. Several lines from 1.20; on older versions one line, so separate them with semicolons |
| Actions | `actions` | The most users may choose: `off`, `manual` (ask first) or `auto` (automatic allowed, the default). Each user starts with actions off |
| Let users connect their own API key | `allowUserKeys` | Off by default. A user's key is stored encrypted on the server and replaces yours for them |
| More context | `allowContext` | Attachments and pictures of the open message, the whole conversation, the messages selected in the list, @ mentions, the user's folders and tags, and what the user is looking at. On by default |
| Anthropic: images | `anthropicImages` | Whether the Anthropic model gets images: `auto` (default; yes), `yes` or `no` (file name only) |
| OpenAI-compatible: images | `openaiImages` | The same for the OpenAI-compatible model. `auto`: yes for api.openai.com apart from text-only models (o3-mini, gpt-oss, gpt-3.5), no for other servers such as Ollama, vLLM or LM Studio |
| More actions | `allowMoreActions` | Answer invitations, change and delete events, tag messages, set the out-of-office reply, create filters, act on many messages at once, change contacts, and the out-of-office and filter lookups. All but changing an event and tags always ask the user first. Off hides them and their switches. On by default |
| Most messages per batch | `batchLimit` | How many messages one batch action may change, 1 to 200, default 50. A larger batch is refused before the user is asked |
| Most lookup rounds per answer | `maxToolRounds` | How often the assistant may go back to its lookups for one answer, 1 to 100, default 30. Every round is one more request to the AI service that carries the conversation again, so a higher number finds more and costs more. At the limit the assistant answers from what it has and says that it stopped looking |
| Change settings | `allowSettingsChanges` | Let users allow the assistant to change their app settings (appearance, reading, composing, list, notifications, calendar view). Never account, security, sharing, forwarding or plugin settings, and never one your policy locks. Each change asks first and can be undone. Off by default |
| Files | `allowFiles` | Find and read the user's files, attach them to drafts, save attachments to Files, create text files and folders, replace a text file, move and rename. Never deletes or shares. Off hides the lookups, the actions, @ files and the user's Files settings. On by default. The webmail's own Files switch and the server's Files support decide whether there are files at all |
| Chat tools | `allowChatTools` | Earlier chats, saved prompts, `/` commands, Edit and Answer again, notes and templates. Off switches all of them off, notes and templates included, and the reader keeps one chat that never moves to Earlier chats. On by default |
| Prompts for everyone | `prompts` | Saved prompts every user gets, one per line: `Name: what to ask`. Lines without a name, empty lines and lines starting with `#` are left out; at most 30 |
| Remember notes | `allowMemory` | Let users have the assistant keep short notes about them, which go with every request. Off: no remember action, no notes sent, the settings hide them. On by default |
| Every view | `allowEverywhere` | The assistant in Calendar, Contacts, Files and Settings, and Catch me up. Off hides both and their user settings. On by default |
| Tasks | `allowTasks` | The Add to tasks button on the to-dos the assistant suggests (the user's own click, so it also works while actions are off), looking at the user's tasks, and adding, changing, ticking off and deleting them as actions. Deleting always asks first. Off: the assistant does nothing with tasks. On by default |

When the images setting is automatic and a model refuses an image anyway, the assistant asks once more with the file names only and says so. OpenAI-compatible servers other than api.openai.com get pictures at 1,024 px on the long edge instead of 1,568.

Lookups need a model that supports tool calls; small local models often answer without them. An address on your own network, such as Ollama on the same host, is only reachable when its origin is listed in `PLUGIN_PROXY_PRIVATE_ORIGINS` on the webmail server:

```sh
PLUGIN_PROXY_PRIVATE_ORIGINS=http://ollama:11434
```

### Webmail versions

Version 2.6 needs Bulwark 1.24 or newer. Version 2.5 runs on Bulwark 1.17.0 and newer and shows only what the webmail offers. On 1.19.1 it has the composer and reader panels, quick actions, lookups, actions, chat tools, @ mentions, Catch me up in Mail, and of the more actions changing events, tags and contacts. These need the next release after 1.19.1 (1.20):

- reading attachments and pictures, whole conversations and the messages selected in the list
- the panel in Calendar, Contacts, Files and Settings, Alt+A there, and Catch me up in that panel
- the check for sent mail waiting for a reply in Catch me up
- answering invitations, deleting events, the out-of-office reply, filters, many messages at once and changing settings
- everything in [Files](#files): finding, reading, attaching and saving files
- several lines in the instructions field

These need a webmail release after 1.22.2:

- the mail search with totals, paging, counting and the filters by recipient, tag, read state, star and attachment, the search across all folders of a team or shared mailbox, and the message counts in the lookup of a person
- the message list on screen as part of what you are looking at
- Undo after deleting a task, opening a task in the task editor from the mail view, and the link to the message in Bulwark's task editor
- **For everyone** in the [Change key](#changing-the-key-from-an-error) dialog

Version 2.4 asks for no new permissions. The check for an admin session and the link to the plugin's admin page use `admin:config`, which the plugin already has to read your settings: the webmail answers yes or no, never who is signed in.

The panel in the other views needs the `ui:side-panel` permission, answering invitations `calendar:respond`, and changing settings `settings:change`. The plugin asks for these three as optional permissions, so older webmails, which don't know them, still install it. The consent dialog marks `calendar:respond` and `settings:change` as high risk. The templates tools need `templates:read` and `templates:write`, the out-of-office and filters `vacation:read`, `vacation:write`, `filters:read` and `filters:write`, and Files `files:read` and `files:write`.

A plugin that was turned on before an update added a permission doesn't have it yet, and the assistant hides those parts until the user turns the plugin off and on in Settings > Add-ons, or you install it again. For the panel in the other views its settings say so.

Every permission and what the plugin uses it for is listed in the plugin's [README](https://github.com/bulwarkmail/plugins/tree/main/ai-assistant).

## Next step

To install plugins and control what they may do, see [Plugins](/docs/guides/plugins).
