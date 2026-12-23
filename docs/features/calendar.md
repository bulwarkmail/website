---
title: Calendar
description: Views, event editing, invitations, and subscriptions in the calendar.
order: 2
edition: both
---

# Calendar

The calendar speaks JMAP for Calendars (an IETF draft) and stores events as JSCalendar (RFC 8984). Bulwark reads the capabilities the server advertises at session start and hides whatever that server cannot do.

<img class="theme-light-only" src="/screenshots/light-calendar.webp" alt="Bulwark calendar month view" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar.webp" alt="Bulwark calendar month view" width="5120" height="2880" />

## Views

<img class="theme-light-only" src="/screenshots/light-calendar-week.webp" alt="The week view with events from several calendars and the day's tasks" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-week.webp" alt="The week view with events from several calendars and the day's tasks" width="5120" height="2880" />

- **Month view:** the whole month, with multi-day events drawn across the days they span
- **Week view:** the week's schedule, with overlapping events laid out in columns and sorted by time
- **Day view:** hour-by-hour agenda for one day
- **Agenda view:** chronological list of upcoming events, loading more as you scroll
- **Task list view:** tasks with their details and status, editable inline, once tasks are turned on (see [Tasks](#tasks))

Month, week and day views scroll freely: keep scrolling past the end of the month and the next one follows, rather than snapping a period at a time. The toolbar's date label and the mini-calendar follow the week in view. To page a period at a time instead, turn off **Free scrolling** in calendar settings.

## Toolbar navigation

The desktop toolbar has prev/next buttons, a "Today" button, and a date label, so you can move around the calendar without going back to the mini-calendar.

On a phone the header is one row: the menu, the month as a button that opens Day, Week, Month, Agenda and Tasks, search and Today. A phone opens on Agenda, which shows a week strip with a dot for each event over one list of days. Tap a day in the strip to scroll the list there; scrolling the list moves the strip and the month, and a swipe pages a week at a time. The other views scroll the same way, so there are no previous and next buttons. The menu opens a drawer with every calendar, company calendars included.

## Creating events

<img class="theme-light-only" src="/screenshots/light-calendar-create.webp" alt="Bulwark calendar event creation" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-create.webp" alt="Bulwark calendar event creation" width="5120" height="2880" />

Click any time slot, or use the **Create event** button, to create an event. The editor opens on a short form: the title; the date and times, with All day, the time zone and the repeat rule in one line under them; the people, each with Available or their busy time under the name; the place, the meeting link, the calendar, reminders and the description. **More options** at the end shows the rest: **Show as**, **Status**, **Visibility**, the colour, **Categories**, files, invitations and the organizer. It opens by itself for an event that uses one of them.

**Categories** takes free text and suggests the categories your other events already have. They are the event's iCalendar CATEGORIES, so categories other apps set show in the event and its hover preview too. A recurring event's categories belong to the whole series, also when you change them from one occurrence.

The editor covers:

- Title and description. The description field is tall, and you can drag its bottom edge to make it bigger
- Start and end time with automatic timezone detection
- All-day events
- Recurrence rules: daily, weekly, monthly, yearly or a custom rule. Stalwart expands the occurrences on the server; on a JMAP server that doesn't, Bulwark expands them itself.
- Reminders as notifications or emails, taken from the calendar's defaults or set per event (see [Reminders](#reminders))
- Participant scheduling with contact autocomplete
- Virtual location input for online meetings and video calls
- A color of its own, or **Use calendar color**
- **Show as** Free or Busy: a new all-day event starts as Free, a timed one as Busy, until you pick one
- A notice when the event overlaps others in the calendars you show, leaving out events shown as free, cancelled or declined; all-day events are only compared with all-day events

### Quick create

- **Click** an empty time slot to open a quick editor beside it with an event as long as **Default event length**; **More options** opens the full editor. In a wide day column a narrow strip stays free beside the events, so a busy time can still be clicked
- **Click and drag** over empty time to set the range (snaps to 15 minutes)
- **Click** a day in the month view, or the all-day row, for an all-day event
- **Drag** across days in the month view or the week view's all-day row for one all-day event over all of them; with the keyboard, `Shift+←`/`Shift+→` then `Enter`
- On phones a tap opens the full editor

**Default event length** in Settings > Calendar sets how long a new event lasts when you click a time in the calendar or create one: 15 minutes to 2 hours, 1 hour by default (from the release after 1.21.3).

### Create an event from a message

From the release after 1.21.3, choose **Create event…** in a message's **More actions**. The editor opens with the subject, the message text, a link back to the mail and the people on it as guests. Pick a time and save.

## Reminders

Each reminder fires a set time before the event starts, either as a **notification** in Bulwark or as an **email**.

Notifications are shown by Bulwark itself while it is open, with the sound you pick in the notification settings. Emails are sent by the mail server, so they arrive even when Bulwark is closed. Stalwart sends them; other JMAP servers may store email reminders without ever sending them.

### Calendar default reminders

Every calendar you own can have default reminders, with one list for events with a time and one for all-day events. Set them in **Settings > Calendar > Calendar management** with **Default reminders** (the bell next to the calendar, or in its ⋮ menu on a phone). All-day reminders count from midnight at the start of the day, so "1 day before" fires at midnight the day before.

A new event starts with its calendar's defaults. The event editor shows them read-only and follows the calendar and the all-day switch as you change them. To set the event's own reminders, click **Customize**: the defaults are copied into rows you can edit, remove or add to. **Use calendar defaults** switches back.

When an event is saved with the defaults, Stalwart copies them into the event. Changing a calendar's defaults later doesn't change events that already exist; they keep the reminders they were saved with. To give an existing event the current defaults, open it, click **Customize** and then **Use calendar defaults**, and save.

Reminders that the editor can't show as rows, such as ones at a fixed date and time or after the start (often created by other calendar apps), are kept unchanged when you save the event.

## Event management

<img class="theme-light-only" src="/screenshots/light-calendar-event.webp" alt="An event opened from the week view, with participants and the response buttons" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-event.webp" alt="An event opened from the week view, with participants and the response buttons" width="5120" height="2880" />

- **Drag-and-drop rescheduling:** move events between time slots in week/day views or between dates in month view
- **Resize events:** drag the top or bottom edge to change the start or the duration, in 15-minute steps
- **Duplicate events:** clone an event with a +1 day offset for editing
- **Status:** Confirmed, Tentative or Cancelled. Only the organizer can change it; an invitation you received keeps the organizer's status. On a server that ran Stalwart 0.16, cancelling one occurrence of a recurring event removes it from the calendar
- **Recurring event editing:** choose scope: this event, this and following, or all events. On Stalwart each occurrence is addressed by the synthetic id Stalwart gives it, so an edit to one Tuesday cannot land on another; on a JMAP server without those ids Bulwark saves the change as an override on the recurring event
- **Overlap layout:** events that overlap are laid out in columns rather than stacked, so none of them gets truncated
- **Location on tiles:** month, week and day tiles show the event's location when there is room
- **Timezone-aware formatting:** event start times display in the user's locale and timezone consistently across grids, popovers, and import previews

### Attachments

From the release after 1.21.3, files attached to an event show in its details, including files added in other apps such as Thunderbird or Outlook. Click a file to download it; a file that is a web address opens in a new tab.

To attach a file, open the event in the editor and click **Add file**. The file is uploaded when you save the event, and invitees receive it with the invitation. Remove a file with the × next to it. Only the organizer can add or remove files.

Adding files needs Stalwart. On other JMAP servers you can see and remove attachments, but not add new ones.

## Sharing and invitations

<img class="theme-light-only" src="/screenshots/light-invite.webp" alt="An invitation in the mail reading pane with Accept, Maybe and Decline" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-invite.webp" alt="An invitation in the mail reading pane with Accept, Maybe and Decline" width="5120" height="2880" />

- When you save an event with participants, Stalwart sends the iMIP invitations and updates (RFC 6047); Bulwark asks it to and sets the organizer with `organizerCalendarAddress`. Saving without invitations is offered when the server refuses to send them.
- Accept, decline or tentative RSVP that checks whether the invitation can be trusted
- Organizer and attendee UI with participant management, including each attendee's free/busy status (`Principal/getAvailability`) while you pick a time
- Invitations and updates that arrive as `CalendarEventNotification` objects surface in the app, and invitations you send go out under your default `ParticipantIdentity`
- An invitation banner in the email viewer detects `.ics` attachments and offers RSVP and import-to-calendar actions
- Collapsible details on the invitation banner
- ICS attachments are hidden from the attachment list when the invitation banner is shown
- Shared calendars across accounts via JMAP sharing, with per-viewer colors so each user can recolor a shared calendar without affecting others
- Share a calendar as **Free/busy only** (when you are busy, not why), **Read only** (see events), **Read & write** (also add, change and delete events, and answer invitations) or **Manager** (also delete and share the calendar)

### Invitations you haven't answered

From the release after 1.21.3, the calendar sidebar lists them under **Invitations**, with Accept, Maybe and Decline. It covers the next six months of your own calendars.

### Forwarding an invitation

From the release after 1.21.3, use **Forward…** in an event's menu, or on the invitation card in a mail. The composer opens with the invitation attached; add who should get it. When they answer, the organizer gets their reply, and the organizer's card for that reply offers **Add _name_ to the meeting**.


<div class="bw-note"><b>Note.</b> On Stalwart 1.0, free/busy and the list of people you can share a calendar with depend on directory queries, which are off by default. An administrator turns them on with <b>Allow Directory Queries</b> under <b>Settings &gt; Files &amp; Sharing &gt; Sharing</b> in the web admin. Stalwart 1.0 also accepts at most 20 participants per event; an administrator can change that with <b>Max iCal Attendees</b> under <b>Settings &gt; Calendar &amp; Contacts &gt; Calendar</b>.</div>

## Find a time

<img class="theme-light-only" src="/screenshots/light-calendar-availability.webp" alt="The event editor's Availability timeline with everyone's busy times and the free times nearest the event" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-availability.webp" alt="The event editor's Availability timeline with everyone's busy times and the free times nearest the event" width="5120" height="2880" />

When you organise an event with attendees, **Find a time** under the attendee list opens More options on **Availability**: a timeline of the event's day with a row for you and for each attendee, their busy times in grey and the event marked over them. Click the timeline to move the event. Under it, Bulwark says who is busy at the chosen time and lists up to three free times nearest the event; click one and the event moves there. The arrow keys move the event on the timeline by 15 minutes, and with Shift they change its length. When no time on that day is free for everyone, **Find the next free time** moves the event to the first free time in the next ten working days. It uses your working days and day hours from Settings > Calendar and your time zone, and treats tentative time as busy.

Bulwark can only see busy times in calendars that are shared with you, or with a group you are in. When it can't tell for some people, a note under the timeline says so, and pointing at a name says why: outside your organisation, not found on the server, or "busy times unknown" when it sees no busy time at all and can't tell whether they are free or haven't shared. Your administrator can set up the sharing for everyone; see [Find a time](/docs/guides/organisation/find-a-time).

## Share your free/busy

**Free/busy** in Settings > Calendar shares the busy times of your default calendar, not what your events are, with a group: the one your organisation chose, or one of your own groups. The same button shows under the Availability timeline when some people's busy times are unknown. Once shared, it says so instead, and the share is listed with your calendar's other shares.

## Answer for someone else

When someone shares their calendar with you with edit access, an invitation in their calendar shows **Answer for** with their name. Your answer goes out as theirs: the organiser gets the reply from them, with your address as the sender on their behalf (SENT-BY). In their own view of the event they see **Answered by** with your address. When they answer themselves later, your name is taken off.

- With only read access, or the right to answer their own invitations, you see a note that you can't answer for them and should ask for edit access. Stalwart doesn't allow it with less.
- In a group mailbox's calendar you answer as the group, without your name: you are a member, not a delegate.
- The invitation mail in a group mailbox, or in a mailbox someone shared with you, answers the same way from its banner: in that account's calendar, as the group or for the owner.
- If you are invited too, Bulwark shows both: your own answer, sent from your own copy of the event, and the answer for the owner.

Stalwart doesn't keep SENT-BY in the organiser's stored copy of the event, and its reply mail doesn't name you. Calendar apps that show "on behalf of" read it from the reply's calendar data.

## Pending event preview

While you are creating or moving an event, the calendar grid and the event modal both show it in its pending position, before anything is saved.

## Hover preview

Hovering an event opens a popover with its time, location, participants, and description, so you don't have to open the modal to read it. A long description is cut after a few lines; click **Show more** to read all of it. **Event hover preview** in Settings > Calendar sets the delay (instant to 2 seconds) or turns it off.

## Addresses on a map

Click the address of an event to open it on a map. From the release after 1.22.2, **Map service for addresses** in Settings > Calendar picks the service: Google Maps (the default), OpenStreetMap or cartes.app. The service you pick receives the address. Your admin can pick it for everyone, or lock it.

With [third-party traffic](/docs/guides/organisation/third-party-traffic) off, the address is plain text with a copy button, and the setting is hidden.

## CalDAV address

Settings > Calendar > Calendar management has **Copy CalDAV URL** for each calendar, including ones shared with you, so you can add it to a desktop or phone calendar app. Bulwark finds the address on the server for you. The calendars themselves load over JMAP.

<div class="bw-note bw-note-brand"><b>Not in Lite.</b> The CalDAV address lookup and iCal / webcal URL subscriptions both go through the Node.js server. Lite hides them in Settings and in the import dialog, but the calendar's ⋮ menu still shows <b>Subscribe to calendar…</b>, and a subscription made there fails. Importing an <code>.ics</code> file still works, as does everything that is plain JMAP.</div>

## Multiple calendars

Create and manage multiple calendars with different colors. Toggle visibility of individual calendars using the mini-calendar sidebar. Hidden calendars are synced with your settings, so from the release after 1.21.3 they stay hidden after signing out and in your other browsers.

## Birthday calendar

Bulwark auto-generates a read-only birthday calendar from your contacts. February 29 birthdays are clamped to a valid day in non-leap years. It is off by default; turn on **Contact birthday calendar** in Settings > Calendar. With more than one address book, **Birthday address books** below it picks which ones it takes the birthdays from (from 1.25).

## Company calendars

Calendars your organisation set up, such as holidays or office closures, show under **Organisation** in the sidebar. They are read-only. Click one to hide it, and again to show it (on phones, in the drawer behind the menu). With settings sync on, the choice follows you to your other devices. Their events don't make you busy for other people. See [Company calendars](/docs/guides/organisation/company-calendars) for administrators.

## Out-of-office blocks the calendar

When your out-of-office reply in Settings > Out of office has a start and an end, **Block my calendar** under the dates puts a busy event for that time in your calendar, so people don't book you while you are away. It is on by default; your organisation may have set it for you. The event moves when you change the dates and goes away when you switch the reply off before it starts. If you change the event yourself, Bulwark leaves it alone. See [Out-of-office](/docs/guides/organisation/out-of-office) for details.

### Week numbers

**Show week numbers** in Settings > Calendar adds week numbers to the mini-calendar (ISO numbers when the week starts on Monday).

### Calendar management

Settings > Calendar > Calendar management lists your calendars to rename, recolour, reorder, share, clear or delete, with default reminders for each. To make a calendar the default, right-click it in the calendar sidebar and choose **Set as default**.

## Shared calendar grouping

Calendars shared with you are grouped separately in the sidebar, below your own.

To choose which of them show, turn on **Hide shared calendars you haven't subscribed to** in Settings > Calendar > Calendar management. While it's on, a calendar someone shares with you shows in Calendar only after you subscribe to it with the eye button next to it in that list (in the ⋮ menu on a phone). Unsubscribe there or from the calendar's menu in the sidebar. The subscription is stored on the server, so other apps see it too.

From the release after 1.22.1, if someone shared a calendar with you and gave you the right to share it, you can share it with others too: right-click it in the sidebar and choose **Share**, or open it in Settings > Calendar > Calendar management. You change the sharing of the owner's calendar.

<img class="theme-light-only" src="/screenshots/light-calendar-shared.webp" alt="The week view with only a colleague's shared calendar shown, listed under Other calendars in the sidebar" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-shared.webp" alt="The week view with only a colleague's shared calendar shown, listed under Other calendars in the sidebar" width="5120" height="2880" />

## iCalendar import

Import `.ics` files with a preview dialog. Events are created in bulk, and large `.ics` files with many events are imported in batches.

## iCal and webcal subscriptions

Subscribe to external calendars via iCal or webcal URLs. Subscribed calendars appear alongside your own and refresh automatically. Subscription settings can be edited after creation, including URL, refresh interval, and display options.

Subscriptions refresh at their interval whenever Bulwark is open, on any page, not only in the calendar. With several tabs open, one tab fetches each feed.

To keep an event from a subscription as your own, right-click it and choose **Copy to calendar…**. This works for any event you can't change or answer, and later changes to the original don't reach the copy.

Bulwark's server fetches the feeds. If it has to go through a proxy to reach the internet, set [`NODE_USE_ENV_PROXY=1`](/docs/getting-started/configuration/environment-reference#node_use_env_proxy) with `HTTPS_PROXY`.

## Real-time updates

Calendar changes are pushed in real time over JMAP push, so you don't have to refresh by hand. Push reconnects automatically across network blips and preserves any active search/filter state.

## Booking pages

Guests can use a meeting poll to vote on times or a booking page to request an appointment. Both work in a browser without a Bulwark account.

**Both are off after installing or updating.** An admin turns each one on with `MEETING_POLLS_ENABLED=true` or `BOOKING_PAGES_ENABLED=true` in the environment. In versions after 1.23.0 the same two switches are in the admin dashboard under **Settings > Scheduling**, and an admin sees **Turn on meeting polls** and **Turn on booking pages** under **More** in the calendar while they are off. Neither is part of Lite or the desktop app.

<img class="theme-light-only" src="/screenshots/light-guest-scheduling.webp" alt="A guest selects preferred meeting times in a poll and chooses an appointment on a separate booking page" width="977" height="775" />
<img class="theme-dark-only" src="/screenshots/dark-guest-scheduling.webp" alt="A saved vote in a meeting poll and an appointment request awaiting submission on a separate booking page" width="1039" height="900" />

Once booking pages are on, open **Calendar > More > Booking pages**. Choose **New booking page**. Enter an appointment type, optional public location, time zone and up to 50 start times. Choose **Publish page**, expand the new page and copy its public link. Each account can publish up to ten pages. A page holds at most 20 requests you haven't answered.

**Anyone with the link can submit an email address.** Bulwark does not verify that the guest owns it. Share only information you intend to make public. Keep private conferencing links out of the location. Each email address can have one upcoming pending request per organizer. Each client IP address can make five new request attempts and ten rescheduling attempts an hour across booking pages. Guests see times in their browser's time zone. Booking and voting pages use the browser's preferred supported language for dates and instructions, with English as the fallback. They cannot see the organizer's calendar, other requests or guest details.

### Request and approval

1. A guest chooses a time, enters an email address and submits a request. The address bar changes to a private link. Save this link to check approval, change the requested time or withdraw a pending request. Anyone with this private link can manage the pending request.
2. The organizer refreshes **Booking pages** to review requests. **Check and approve** checks the organizer's calendar when free/busy is available. If unavailable, check the calendar manually. Confirming approval updates the guest page.
3. Choose **Create invitation** and review the time, guest address, location and destination calendar before sending. Approval alone does not reserve a calendar or send a message. Recheck availability if the calendar has changed. Invitations and reminders follow the calendar server's behavior.
4. To decline a request or cancel an approval, notify the guest, remove the request and cancel any existing event separately. Removing the request makes its time eligible again. Pause requests before removing a time you no longer want to offer. A paused page with no requests can be deleted.

### Availability and storage

The public page offers explicit times within the advance window and outside the minimum notice period. It does not publish live free/busy. Pending and approved requests block overlapping times across the organizer's pages, including each appointment's buffer on both sides. Two appointments with five minutes of buffer on each side need a ten-minute gap. Other calendar clients can still create conflicting events. There is no automatic scheduling or team assignment.

Keep the `booking-pages` state directory and shared-store backups private. They contain appointment details, guest email addresses and private links. Import and export include this collection. Requests expire 30 days after the appointment and pages 30 days after the final offered time, checked on page read or successful update. Inactive account records expire after 400 days. Calendar rule changes pause guest links until an authorized organizer refreshes the list. Refresh the list regularly. After 30 days without an organizer check-in, public pages stop accepting new requests and changes. Pause pages before deactivating an organizer. Guest requests cannot check current directory membership. Lite and the bundled desktop server cannot host pages.

## Meeting polls

Once meeting polls are on, open **Calendar > More > Meeting polls**. Choose **New poll** and enter a title, guest email addresses, duration, time zone and voting deadline. Propose 2 to 20 different times after the deadline and within the next year. A poll can include up to 50 guests.

If the mail server offers free/busy, enter the guests, meeting duration and deadline, then choose **Suggest times after deadline**. Select a suggestion to fill an option. Bulwark uses your working days and hours and lists guests whose availability it could not check.

Send each guest their own link privately. Anyone with that link can view the title and options and change that guest's vote until voting closes. Guests need no account. Times appear in their browser's time zone. They can choose **Available**, **Preferred** or **Unavailable** for each time. Other guests' addresses and votes stay private. If voting closes while the page is open, a submission shows that voting has closed. The new choices are discarded.

Choose **Refresh** to see counts. Preferred votes count toward availability. Close voting, then choose **Create event** beside the time you want. Check availability, the calendar and the guest list in the editor before saving. Every guest is included initially. The poll does not reserve time, send invitations or reminders, or schedule automatically. Cancelling a poll disables its links and leaves any calendar events untouched.

Each account can keep 25 polls. Close or cancel a poll before deleting it. Passing the deadline stops votes and leaves the results available to the organizer. Refresh your poll list regularly. After 30 days without an organizer check-in, links stop accepting votes until you refresh the list. Guest access ends at closure or the deadline. Cancelling removes the guest list and votes. Polls are removed on the next page read or successful update 30 days after cancellation or the last proposed time. Inactive account records expire after 400 days of inactivity. Local expiry is checked on access. Changing calendar access rules pauses guest links until an authorized organizer refreshes the poll list. Directory membership changes alone cannot be detected from an anonymous request. Cancel polls before deactivating an organizer. The bundled desktop server and Lite do not host polls. Protect the `meeting-polls` directory under the administrator state path and shared-store backups. They contain titles, guest addresses, voting links and votes. The shared-store import and export include these records.

## Event notifications

- Notification reminders are evaluated in the browser and shown as toasts; email reminders are left to the server
- Configurable notification sound
- Events for the next 24 hours are fetched ahead of time so alerts fire on schedule

## Tasks

<img class="theme-light-only" src="/screenshots/light-tasks.webp" alt="The task list with due dates and calendars" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-tasks.webp" alt="The task list with due dates and calendars" width="5120" height="2880" />

The task list view shows tasks with due dates, priority, and completion status. Tasks created in other CalDAV clients (such as Thunderbird) show up alongside the ones made in Bulwark. Moving a task to a calendar of another account copies it there and removes the original, since JMAP has no move between accounts.

Tasks are off by default. Turn on **Enable tasks** in Settings > Calendar to get the Tasks view; **Show tasks on calendar** then also puts them in the month, week and day views. A repeating task shows on every day it is due, and you can check off a single occurrence. An administrator can hide the switch with the Calendar Tasks policy.

### Subtasks

From the release after 1.21.3, a task can have subtasks. Right-click a task and choose **Add subtask…**, or open a task and click **Add subtask…** under its description. The subtask goes into the same list and shows indented under its parent. Subtasks made in other apps (tasks.org, Nextcloud Tasks, jtx Board, Thunderbird) show the same way. When a filter hides the parent, its subtasks show on their own.

### Links

From the release after 1.22.2, the task editor lists a task's links, up to 10. A task a plugin made from a message, as the [AI assistant](/docs/features/ai-assistant#tasks) does, links back to that message: the link shows the message's subject and opens the message in Bulwark. Links to other sites and mail addresses, such as ones a task got in another app, open in a new tab. Links to attached files aren't shown.

## Plugin integration

Plugins can add buttons to the event editor, under the meeting link field, and to an event's details, under its meeting link. They look like Bulwark's own buttons and wrap onto more lines on a phone. For example, the Jitsi Meet plugin from the extension directory adds **Add Jitsi meeting**, which fills in the meeting link and asks before it replaces one already there, and **Join as moderator** (it needs its small sidecar service). A plugin can show a button only for events that have, or don't have, a meeting link of its service.

Plugins can also list your coming events in the mail sidebar, as Calendar agenda does: each row has the colour of its calendar, the rows are grouped under Today, Tomorrow and the days after, and a click opens the event.

## Settings

Settings > Calendar has the default view (month, week, day or agenda), **Show time in month view**, **Light event colors**, **Show week numbers**, **Limit visible hours**, **Hide non-working days**, **Free scrolling**, **Default event length**, **Event hover preview**, **Contact birthday calendar**, **Organize invitations as**, **Parse email invitations** and the tasks switches. Persisted view preferences are validated so the calendar always falls back to a supported view mode.

From the release after 1.22.1, the calendar view syncs with your other settings: the last view you pick, in Settings > Calendar or in the calendar, is the one your other devices open in after their next sign-in or reload. A view you pick on a phone stays on that phone and doesn't change the synced one.

First day of week (Monday, Saturday or Sunday), 12- or 24-hour time, time zone and date format are in Settings > General and apply to the whole app, including calendar grids, date fields, event cards, popovers and import previews.

## Next step

Go on to [Contacts](/docs/features/contacts), where the birthday calendar gets its dates.
