---
title: Booking pages and meeting polls
description: "Let people without an account book a time with you or vote on one."
edition: full
editionNote: "Booking pages and meeting polls need the Bulwark server, so Lite has neither."
---

# Booking pages and meeting polls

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
