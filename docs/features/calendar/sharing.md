---
title: Invitations and shared calendars
description: "Invite people, answer invitations, find a time that suits everyone, and share calendars."
edition: both
---

# Invitations and shared calendars

## Sharing and invitations

<img class="theme-light-only" src="/screenshots/light-invite.webp" alt="An invitation in the mail reading pane with Accept, Maybe and Decline" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-invite.webp" alt="An invitation in the mail reading pane with Accept, Maybe and Decline" width="5120" height="2880" />

- When you save an event with participants, Stalwart sends the iMIP invitations and updates (RFC 6047); Bulwark asks it to and sets the organizer with `organizerCalendarAddress`. Saving without invitations is offered when the server refuses to send them. With an IMAP server, the calendar server or the [Legacy Proxy](/docs/imap-proxy/configuration#invitations) sends them. From 1.26.4, if some people couldn't be told, a notice names who and why, and when the server refuses a move, change or delete because attendees can't be told, Bulwark offers **Save without telling** or **Delete without telling** whenever the change can still go ahead.
- Accept, decline or tentative RSVP that checks whether the invitation can be trusted
- Organizer and attendee UI with participant management, including each attendee's free/busy status (`Principal/getAvailability`) while you pick a time
- Invitations and updates that arrive as `CalendarEventNotification` objects surface in the app, and invitations you send go out under your default `ParticipantIdentity`. From 1.26.4, changes in calendars shared with you also show notifications naming the calendar's owner (or one summary notice when more than three arrive at once)
- An invitation banner in the email viewer detects `.ics` attachments and offers RSVP and import-to-calendar actions. On servers that don't update calendar events from incoming mail themselves, such as Legacy Proxy, the banner also shows what changed in an organizer's newer invitation with **Update event**, and offers to put a guest's reply into your calendar event (from 1.26.4)
- Collapsible details on the invitation banner
- ICS attachments are hidden from the attachment list when the invitation banner is shown
- Shared calendars across accounts via JMAP sharing, with per-viewer colors so each user can recolor a shared calendar without affecting others
- Share a calendar as **Free/busy only** (when you are busy, not why), **Read only** (see events), **Read & write** (also add, change and delete events, and answer invitations) or **Manager** (also delete and share the calendar)

### Invitations you haven't answered

The calendar sidebar lists them under **Invitations**, with Accept, Maybe and Decline. It covers the next six months of your own calendars.

### Forwarding an invitation

Use **Forward…** in an event's menu, or on the invitation card in a mail. The composer opens with the invitation attached; add who should get it. When they answer, the organizer gets their reply, and the organizer's card for that reply offers **Add _name_ to the meeting**.

<div class="bw-note"><b>Note.</b> On Stalwart 1.0, free/busy and the list of people you can share a calendar with depend on directory queries, which are off by default. An administrator turns them on with <b>Allow Directory Queries</b> under <b>Settings &gt; Files &amp; Sharing &gt; Sharing</b> in the web admin. Stalwart 1.0 also accepts at most 20 participants per event; an administrator can change that with <b>Max iCal Attendees</b> under <b>Settings &gt; Calendar &amp; Contacts &gt; Calendar</b>.</div>

## Find a time

```picture
name: find-a-time
alt: Availability in the event editor: a line per person with the busy times in grey, a frame around the chosen time, who is busy then, and the times when everyone is free
width: 400
1 | 29.9 | 39.4 | Grey is busy. The frame is the time you picked
2 | 74.6 | 73.9 | Who can't make it
3 | 81.1 | 90.8 | Click a time to take it
```

When you organise an event with attendees, **Find a time** under the attendee list opens More options on **Availability**: a timeline of the event's day with a row for you and for each attendee, their busy times in grey and the event marked over them. Click the timeline to move the event. Under it, Bulwark says who is busy at the chosen time and lists up to three free times nearest the event; click one and the event moves there. The arrow keys move the event on the timeline by 15 minutes, and with Shift they change its length. When no time on that day is free for everyone, **Find the next free time** moves the event to the first free time in the next ten working days. It uses your working days and day hours from Settings > Calendar and your time zone, and treats tentative time as busy.

Bulwark can only see busy times in calendars that are shared with you, or with a group you are in. When it can't tell for some people, a note under the timeline says so, and pointing at a name says why: outside your organisation, not found on the server, or "busy times unknown" when it sees no busy time at all and can't tell whether they are free or haven't shared.

If your organisation uses a single Stalwart server (1.3.2 or later) with free/busy sharing enabled, your administrator can set `STALWART_FREE_BUSY_SHARING=true` and `STALWART_VERSION` in Bulwark so an empty list means **Available** instead. Your administrator can also set up free/busy sharing for everyone; see [Find a time](/docs/guides/organisation/find-a-time).

## Share your free/busy

**Free/busy** in Settings > Calendar shares the busy times of your default calendar, not what your events are, with a group: the one your organisation chose, or one of your own groups. The same button shows under the Availability timeline when some people's busy times are unknown. Once shared, it says so instead, and the share is listed with your calendar's other shares.

## Answer for someone else

When someone shares their calendar with you with edit access, an invitation in their calendar shows **Answer for** with their name. Your answer goes out as theirs: the organiser gets the reply from them, with your address as the sender on their behalf (SENT-BY). In their own view of the event they see **Answered by** with your address. When they answer themselves later, your name is taken off.

- With only read access, or the right to answer their own invitations, you see a note that you can't answer for them and should ask for edit access. Stalwart doesn't allow it with less.
- In a group mailbox's calendar you answer as the group, without your name: you are a member, not a delegate.
- The invitation mail in a group mailbox, or in a mailbox someone shared with you, answers the same way from its banner: in that account's calendar, as the group or for the owner.
- If you are invited too, Bulwark shows both: your own answer, sent from your own copy of the event, and the answer for the owner.

Stalwart doesn't keep SENT-BY in the organiser's stored copy of the event, and its reply mail doesn't name you. Calendar apps that show "on behalf of" read it from the reply's calendar data.

## Shared calendar grouping

Calendars shared with you are grouped separately in the sidebar, below your own.

To choose which of them show, turn on **Hide shared calendars you haven't subscribed to** in Settings > Calendar > Calendar management. While it's on, a calendar someone shares with you shows in Calendar only after you subscribe to it with the eye button next to it in that list (in the ⋮ menu on a phone). Unsubscribe there or from the calendar's menu in the sidebar. The subscription is stored on the server, so other apps see it too.

If someone shared a calendar with you and gave you the right to share it, you can share it with others too: right-click it in the sidebar and choose **Share**, or open it in Settings > Calendar > Calendar management. You change the sharing of the owner's calendar.

<img class="theme-light-only" src="/screenshots/light-calendar-shared.webp" alt="The week view with only a colleague's shared calendar shown, listed under Other calendars in the sidebar" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-calendar-shared.webp" alt="The week view with only a colleague's shared calendar shown, listed under Other calendars in the sidebar" width="5120" height="2880" />

## Company calendars

Calendars your organisation set up, such as holidays or office closures, show under **Organisation** in the sidebar. They are read-only. Click one to hide it, and again to show it (on phones, in the drawer behind the menu). With settings sync on, the choice follows you to your other devices. Their events don't make you busy for other people. See [Company calendars](/docs/guides/organisation/company-calendars) for administrators.
