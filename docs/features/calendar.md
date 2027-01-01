---
title: Calendar
description: Views, event editing, invitations, and subscriptions in the calendar.
edition: both
---

# Calendar

This page is about your own calendars: views, events, reminders, subscriptions and tasks. [Invitations and shared calendars](/docs/features/calendar/sharing) and [booking pages and polls](/docs/features/calendar/booking-pages) have pages of their own.

The calendars are on the mail server (JMAP for Calendars, with events as JSCalendar, RFC 8984). Bulwark hides what your server can't do.

<img class="theme-light-only" src="/screenshots/light-calendar.webp" alt="Bulwark calendar month view" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar.webp" alt="Bulwark calendar month view" width="5120" height="2880" />

## Views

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

**Default event length** in Settings > Calendar sets how long a new event lasts when you click a time in the calendar or create one: 15 minutes to 2 hours, 1 hour by default.

### Create an event from a message

Choose **Create event…** in a message's **More actions**. The editor opens with the subject, the message text, a link back to the mail and the people on it as guests. Pick a time and save.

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
- **Recurring events:** in the editor, **Change applies to** sets whether you save this event, this and following, or all events. If you press **Save** right after typing, the choice may only appear then, and the next press saves. **Delete** in the event's details offers the same three. On Stalwart each occurrence is addressed by the synthetic id Stalwart gives it, so an edit to one Tuesday cannot land on another; on a JMAP server without those ids Bulwark saves the change as an override on the recurring event
- **Overlap layout:** events that overlap are laid out in columns rather than stacked, so none of them gets truncated
- **Location on tiles:** month, week and day tiles show the event's location when there is room
- **Timezone-aware formatting:** event start times display in the user's locale and timezone consistently across grids, popovers, and import previews

Closing the editor without saving drops your input. **Undo** in the message at the bottom opens it again as it was. Tasks work the same way.

### Move an event to another calendar

Open the event in the editor and pick the calendar. The list also has the calendars of your other accounts that you may write to: ones somebody shared with you, and those of other accounts you are signed in to, also on another server. **Undo** in the message at the bottom takes the move back.

A move between accounts copies the event, checks the copy and then removes the original. Nobody is notified. If the connection breaks in the middle and it isn't clear what happened, Bulwark says so, and the event may then be in both calendars.

These events can't go to another account:

- events with guests, and invitations you received
- a single occurrence of a repeating event: it moves as a whole
- private events, when the shared calendar doesn't take them
- events whose time zone is a custom one without a name

### Meeting link

An event with guests also gets its meeting link as the last line of the description, such as `Join: https://meet.example.com/abc`, because some calendars, Google Calendar among them, don't show the link itself. Change or remove the link and the line changes or goes with it. The rest of the description stays as you wrote it, and nothing is added if the address is in it already.

### Attachments

Files attached to an event show in its details, including files added in other apps such as Thunderbird or Outlook. Click a file to download it; a file that is a web address opens in a new tab.

To attach a file, open the event in the editor and click **Add file**. The file is uploaded when you save the event, and invitees receive it with the invitation. Remove a file with the × next to it. Only the organizer can add or remove files.

Adding files needs Stalwart. On other JMAP servers you can see and remove attachments, but not add new ones.

## Pending event preview

While you are creating or moving an event, the calendar grid and the event modal both show it in its pending position, before anything is saved.

## Hover preview

Hovering an event opens a popover with its time, location, participants, and description, so you don't have to open the modal to read it. A long description is cut after a few lines; click **Show more** to read all of it. **Event hover preview** in Settings > Calendar sets the delay (instant to 2 seconds) or turns it off.

## Addresses on a map

Click the address of an event to open it on a map. **Map service for addresses** in Settings > Calendar picks the service: Google Maps (the default), OpenStreetMap or cartes.app. The service you pick receives the address. Your admin can pick it for everyone, or lock it.

With [third-party traffic](/docs/guides/organisation/third-party-traffic) off, the address is plain text with a copy button, and the setting is hidden.

## CalDAV address

Settings > Calendar > Calendar management has **Copy CalDAV URL** for each calendar, including ones shared with you, so you can add it to a desktop or phone calendar app. Bulwark finds the address on the server for you. The calendars themselves load over JMAP.

<div class="bw-note bw-note-brand"><b>Not in Lite.</b> The CalDAV address lookup and iCal / webcal URL subscriptions both go through the Node.js server. Lite hides them in Settings and in the import dialog, but the calendar's ⋮ menu still shows <b>Subscribe to calendar…</b>, and a subscription made there fails. Importing an <code>.ics</code> file still works, as does everything that is plain JMAP.</div>

## Multiple calendars

Create and manage multiple calendars with different colors. Toggle visibility of individual calendars using the mini-calendar sidebar. Hidden calendars are synced with your settings, so they stay hidden after signing out and in your other browsers.

From 1.26, **Count in my availability** in a calendar's menu, and in Settings > Calendar > Calendar management, sets which of its events make you busy for others: all events, only the ones you attend, or none. For a calendar shared with you it changes only your own availability.

## Birthday calendar

Bulwark auto-generates a read-only birthday calendar from your contacts. February 29 birthdays are clamped to a valid day in non-leap years. It is off by default; turn on **Contact birthday calendar** in Settings > Calendar. With more than one address book, **Birthday address books** below it picks which ones it takes the birthdays from (from 1.25).

## Out-of-office blocks the calendar

When your out-of-office reply in Settings > Out of office has a start and an end, **Block my calendar** under the dates puts a busy event for that time in your calendar, so people don't book you while you are away. It is on by default; your organisation may have set it for you. The event moves when you change the dates and goes away when you switch the reply off before it starts. If you change the event yourself, Bulwark leaves it alone. See [Out-of-office](/docs/guides/organisation/out-of-office) for details.

### Week numbers

**Show week numbers** in Settings > Calendar adds week numbers to the mini-calendar (ISO numbers when the week starts on Monday).

### Calendar management

Settings > Calendar > Calendar management lists your calendars to rename, recolour, reorder, share, clear or delete, with default reminders for each. To make a calendar the default, right-click it in the calendar sidebar and choose **Set as default**.

## iCalendar import

Import `.ics` files with a preview dialog. Events are created in bulk, and large `.ics` files with many events are imported in batches.

## iCalendar export

Right-click an event and choose **More actions > Export as .ics** to save it as a file for another calendar app. A recurring event is saved as a whole series, with its repeat rule and changed occurrences. From 1.26, the series also keeps its last day and the dates its rule leaves out, and an event whose visibility is **Hidden** is marked confidential for the other app.

## iCal and webcal subscriptions

Subscribe to external calendars via iCal or webcal URLs. Subscribed calendars appear alongside your own and refresh automatically. Subscription settings can be edited after creation, including URL, refresh interval, and display options.

Subscriptions refresh at their interval whenever Bulwark is open, on any page, not only in the calendar. With several tabs open, one tab fetches each feed.

To keep an event from a subscription as your own, right-click it and choose **More actions > Copy to calendar…**. This works for any event you can't change or answer, and later changes to the original don't reach the copy.

Bulwark's server fetches the feeds. If it has to go through a proxy to reach the internet, set [`NODE_USE_ENV_PROXY=1`](/docs/getting-started/configuration/environment-reference#node_use_env_proxy) with `HTTPS_PROXY`.

## Real-time updates

Calendar changes are pushed in real time over JMAP push, so you don't have to refresh by hand. Push reconnects automatically across network blips and preserves any active search/filter state.

## Event notifications

Bulwark also notifies you when someone adds, changes or cancels an event on a calendar shared with you.

- Notification reminders are evaluated in the browser and shown as toasts; email reminders are left to the server
- Configurable notification sound
- Events for the next 24 hours are fetched ahead of time so alerts fire on schedule

## Tasks

<img class="theme-light-only" src="/screenshots/light-tasks.webp" alt="The task list with due dates and calendars" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-tasks.webp" alt="The task list with due dates and calendars" width="5120" height="2880" />

The task list view shows tasks with due dates, priority, and completion status. Tasks created in other CalDAV clients (such as Thunderbird) show up alongside the ones made in Bulwark. A task can be moved to a list of another account in the same way [as an event](#move-an-event-to-another-calendar).

Tasks are on by default and can be turned off with **Tasks** in Settings > Calendar. **Show tasks on calendar** puts them in the month, week and day views too. A repeating task shows on every day it is due, and you can check off a single occurrence. An administrator can hide the switch with the Calendar Tasks policy.

**Tasks as their own app**, in the same place, gives tasks their own entry below Calendar in the navigation bar. The entry shows how many tasks are overdue, as the **Overdue** filter lists them.

### Your own order

The sort button in the task list switches between **Due date** and **My order**. Drag a task by the handle at the end of its row, press `Alt+↑` or `Alt+↓` on it, or choose **Move up** or **Move down** in its right-click menu. Moving a task turns My order on. Subtasks move with their parent, and each task list has its own order.

The order is kept with the tasks on the mail server, where Nextcloud Tasks and Tasks.org look for it too, so an order you make there shows in Bulwark and the other way round. Tasks that have no place yet come last, by due date. Moving a task needs a connection, and the order you made shows without one too.

### Tasks in a shared mailbox

Everyone in a shared mailbox can work on the same tasks. Open **New task**, or a task you have, and choose the shared mailbox under **List**: it offers your own lists first, then one for each shared mailbox you may write to, with its address. The list shows in the sidebar as soon as it holds a task.

A new task goes into one of your own lists unless you choose another. In a list you may only read, a task opens without the controls to change it.

### Subtasks

A task can have subtasks. Right-click a task and choose **Add subtask…**, or open a task and click **Add subtask…** under its description. The subtask goes into the same list and shows indented under its parent. Subtasks made in other apps (tasks.org, Nextcloud Tasks, jtx Board, Thunderbird) show the same way. When a filter hides the parent, its subtasks show on their own.

### Links

The task editor lists a task's links, up to 10. A task a plugin made from a message, as the [AI assistant](/docs/features/ai-assistant#tasks) does, links back to that message: the link shows the message's subject and opens the message in Bulwark. Links to other sites and mail addresses, such as ones a task got in another app, open in a new tab. Links to attached files aren't shown.

## Plugin integration

Plugins can add buttons to the event editor, under the meeting link field, and to an event's details, under its meeting link. They look like Bulwark's own buttons and wrap onto more lines on a phone. For example, the Jitsi Meet plugin from the extension directory adds **Add Jitsi meeting**, which fills in the meeting link and asks before it replaces one already there, and **Join as moderator** (it needs its small sidecar service). A plugin can show a button only for events that have, or don't have, a meeting link of its service.

Plugins can also list your coming events in the mail sidebar, as Calendar agenda does: each row has the colour of its calendar, the rows are grouped under Today, Tomorrow and the days after, and a click opens the event.

## Settings

Settings > Calendar has the default view (month, week, day or agenda), **Show time in month view**, **Light event colors**, **Show week numbers**, **Limit visible hours**, **Hide non-working days**, **Free scrolling**, **Default event length**, **Event hover preview**, **Contact birthday calendar**, **Organize invitations as**, **Parse email invitations** and the tasks switches. Persisted view preferences are validated so the calendar always falls back to a supported view mode.

The calendar view syncs with your other settings: the last view you pick, in Settings > Calendar or in the calendar, is the one your other devices open in after their next sign-in or reload. A view you pick on a phone stays on that phone and doesn't change the synced one.

First day of week (Monday, Saturday or Sunday), 12- or 24-hour time, time zone and date format are in Settings > General and apply to the whole app, including calendar grids, date fields, event cards, popovers and import previews.
