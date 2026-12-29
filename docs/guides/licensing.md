---
title: Licences and support
description: What a Bulwark licence is, how to install and renew one in the admin console, the customer portal, the mails the licence server sends, what the daily sync sends and how to run it offline.
edition: full
editionNote: "Licences are installed in Bulwark's admin console (not Lite). Lite has no server and no admin console."
---

# Licences and support

Bulwark is free software under the AGPL, and a licence never switches a feature off. A licence records what you bought (early security notices, the LTS line, support, a listing as a supporter) and for how many users. Without one, Bulwark works the same.

The Licence page is there from 1.23. Licences are not on sale yet: the [support plans](/support) page has the planned plans and prices, and a sign-up to hear when sales open.

## The customer portal

The customer portal at [license.bulwarkmail.org](https://license.bulwarkmail.org/account) is where you manage what you bought:

- **Overview**: your licences, how many users each server reported, the last sync, and a **Needs attention** list (a licence about to end, more users than licensed, a server that stopped syncing, an open invoice, a version named in a security notice).
- A page per licence: the **Licence file** (always the current one), **Activation codes** for installing it on a server, the **Installations** that activated or synced it, a chart of the users reported, the **Security contacts** and the **Supporter listing**.
- **Support**: the requests from the portal and from the Licence page of your servers, in one list, with the answers.
- **News** from the Bulwark project.
- **Billing**: invoices, and the way to change the payment method or cancel.
- **Members**: the colleagues who can see the licences.
- **Settings**: your language and which mails you get.

### First visit

1. Open the portal and choose **Sign in**. You sign in with a Bulwark account.
2. Enter the address the licence was bought with and choose **Email me a sign-in link**. The licence mail names that address.
3. Open the link in the mail. If the address has no Bulwark account yet, the link creates it. The portal then shows the licence.

An account made this way has no password. To set one, use the password reset on the sign-in page. Signing up with a password works as well; it sends a mail to confirm the address.

Later visits only sign in. The first person who signs in with the buyer's address becomes the organisation's owner.

### Owners and members

The owner invites colleagues under **Members** with **Invite a colleague**. The invitation link works once, for 14 days, after they sign in. Members see licences, support and news. Only the owner sees **Billing**, manages members and changes the security contacts and the supporter listing. There is one owner; **Make owner** passes the role on.

## Install a licence

Open **Admin > System > Licence**. There are three ways in:

- **Get a licence** opens the shop in a new tab with this server's address and its number of users filled in. An activation link from the shop opens this page with the code filled in; the licence is fetched when you confirm. A licence other than the installed one, or a first licence from a link or a mail, is shown with its customer, plan, hosts and end date, and is installed only after you confirm.
- **Activation code**: enter the code from the shop (`BW-XXXX-XXXX-XXXX`). The server swaps it for the licence at the licence server.
- **Licence file**: upload the `.lic` file from your order or your account. Its signature is checked on this server, so this works on a server that never goes online.

A licence is signed, and Bulwark checks the signature against the keys it ships with. A licence that says it was signed with a key this version does not know needs a newer Bulwark.

**Replace licence file** installs another licence over the current one. **Remove licence** takes the licence off this server and stops the daily sync; it does not cancel the subscription. Do that under **Manage subscription**, which opens your account at the shop.

## Post-quantum licences

A coming release ships a post-quantum licence key. From then on, a licence comes in one of two formats:

- **BWL1** is signed with Ed25519. Every release with the Licence page reads it.
- **BWL2** is signed with ML-DSA-65 and Ed25519 together, and both signatures must check out. Releases from then on read it.

Both carry the same licence. A BWL1 licence stays valid until its end date. A later release may stop taking BWL1 licences that run past a set date; its release notes will say so.

### Get the BWL2 licence

With the daily sync on, there is nothing to do. After the update, the next sync fetches the BWL2 licence and installs it.

Without the sync, download the licence file in your account at the licence portal. The main file is the BWL2 one: it is for the release the portal names next to it and every later one. **File for older versions** is the BWL1 file, for earlier releases. If a newer Bulwark refuses the file for older versions, download the main file.

### What the Licence page may say

- **This licence needs a newer version of Bulwark**: the file is a BWL2 licence and this release can't read it yet. Update Bulwark, or upload the file for older versions.
- **The licence server can't sign licences in the current format right now**: the installed licence stays and nothing is switched off. It renews once the licence server is fixed. To renew sooner, upload the file for older versions.
- **The licence server no longer signs licences with a key this version of Bulwark knows**: update Bulwark.
- **The licence server can't issue this licence in the format this version of Bulwark needs right now**: nothing is switched off and nothing is lost. Wait: the next sync after the licence server is fixed brings the licence.
- **...in a format this version of Bulwark no longer accepts**: the page says this about an uploaded file, the stored licence or the last sync. With the daily sync on, run **Sync now**. With the sync off, download the current licence file from the portal and upload it. If the portal offers only the file for older versions, update Bulwark first.

## What the page shows

- **Customer**, **Plan** and **Licence ID** as they were issued.
- **Status**: Active, Ends in N days (from 30 days before the end, unless the subscription renews by itself), Subscription ended, Expired or Not valid yet.
- **Valid until**: the paid period plus the days of grace the shop adds.
- **Includes**: what the licence covers.
- **Licensed for**: the addresses the licence names, or **Any address**. If you open the admin console under an address the licence does not name, the page says so. Nothing is switched off; have the address added under **Manage subscription**.

## Users

A user is an account that signed in to the webmail within the last 90 days. The server counts that itself, and the Licence page shows the number next to the one the licence covers, with the accounts active in the last 7 days below.

With more users than licensed, the page and the admin sidebar say how many are over. Nothing is switched off.

## Daily sync

With a licence installed, the server contacts the licence server once a day, within two hours either way so that not every installation calls at the same time. It hands in the licence, takes a renewed one and the current notices and news, and reports what it runs:

- the licence and a random id for this installation, made for licensing only (it is not the id of the [anonymous usage stats](/docs/legal/privacy/telemetry))
- Bulwark's version and build, the platform, the Node.js version, the operating system family and the Stalwart version if `STALWART_VERSION` is set
- which features are turned on
- the number of users in the last 90 days and in the last 7 days, as exact numbers
- how many plugins and themes are installed

It sends no user names, no addresses and no mail. **Show the report** under **Daily sync** shows the report as it would go out now.

Nothing is sent without a licence. A renewed licence is taken only when its signature verifies and it is the same licence, so a subscription that renews moves the end date on by itself. After a failed sync the server tries again an hour later, and the sidebar says that the last sync failed.

**Sync now** runs the exchange at once.

### Turn the sync off

Three things stop it:

- the switch **Sync with the licence server once a day** on the Licence page
- `BULWARK_LICENSE_SYNC=off` in the environment, which also greys out the switch
- [No third-party traffic](/docs/guides/organisation/third-party-traffic)

Without the sync, renew by uploading the new licence file. With the environment variable or no third-party traffic set, an activation code can't be used either, and a support request can't be sent from the page.

## Notices and news

The **Notices** section on the Licence page shows what the Bulwark project has for licence holders:

- Security releases that concern your licence and the version you run, such as the date of a planned security release. They come first and carry a **Security release** badge.
- Other notices, and news posts from the Bulwark project for 60 days after they appear, newest first. **More** opens the post on the portal; that page needs no sign-in.

The section holds at most 10 entries. With more, the oldest news drop out and no security release does. News titles are in English.

Notices and news arrive with the daily sync. A server with the sync off gets no notices, and news reaches you by mail only, when a post is sent by mail.

## Support requests

A licence that includes support adds a form under **Support**: subject, message and the address the answer should go to. **Include diagnostics** attaches the same report the daily sync sends. After sending, the page shows the request's reference.

On a server that does not contact the licence server, write to the support address from your contract instead, or open **Support** in the customer portal and choose **New request**.

The answer comes by mail and is in the portal, where you can reply. Someone who wrote from the Licence page without a portal account replies to the mail instead. A reply to a closed request opens it again.

## Mails from the licence server

The licence server writes to you in your language, English or German. Answers to any of these mails reach the Bulwark team.

| Mail | When | Can be switched off |
| --- | --- | --- |
| Your Bulwark licence | After a purchase, when we issue a licence directly, or when we send it again. It has the activation code and the licence file | No |
| Your Bulwark licence was changed | The users, hosts, plan, add-on or end date changed. Lists the old and new values | No |
| Your Bulwark licence was renewed | The paid period moved on. After an order paid by bank debit, the first mail says the payment arrived | No |
| Your Bulwark licence ends in 30 days, and in 7 days | Before the paid period ends, for a licence that does not renew by itself | **Renewal and billing reminders** |
| Your Bulwark subscription renews on (date) | 30 days before a yearly charge. Monthly subscriptions get none | **Renewal and billing reminders** |
| A payment for your Bulwark licence failed | Once per open invoice, with a link to pay it | No |
| Your Bulwark subscription was cancelled | When the subscription is set not to renew, and when it has ended | No |
| Your Bulwark licence is about to end | Two days after the paid period ended without a renewal, while the licence is still valid | **Licence warnings** |
| Your Bulwark licence has ended | After the licence ended | **Licence warnings** |
| Your Bulwark licence was revoked, is valid again | When a licence is revoked, with the reason, and when it is restored, with the current licence file | No |
| More users than your Bulwark licence covers | A server reports more users than licensed. At most once every 30 days, for as long as it lasts | **Licence warnings** |
| Your Bulwark server stopped syncing its licence | A server has not synced for 14 days. Once each time it falls silent | **Sync stopped** |
| We received your support request | To the person who filed it | No |
| Answer to your support request, was closed | Each answer, and when the request is closed | **Support updates** |
| Early security notice for Bulwark Webmail | Before a security release, for licences that include early security notices | No, for the security contacts |
| News | When the Bulwark project sends a post by mail | **News** |

The mails about the licence file, a change or renewal, and a restored licence carry the current licence file. A server with the daily sync on picks the change up by itself within a day and needs nothing done. On any other server, upload the attached file under **Admin > System > Licence**. A failed payment, a more-users mail or a server that stopped syncing never switches anything off.

### Who gets them

- Mails about the purchase itself (the licence mail, a change, renewal, failed payment, cancellation, revocation and restore) go to the address the licence was bought with and to the owner. They can't be switched off.
- Reminders, warnings, support updates and news go to every member who left them on. Renewal and billing reminders go to owners only.
- While nobody has signed in for the organisation, they go to the address the licence was bought with.
- Early security notices always go to the licence's **Security contacts**, which the owner sets on the licence's page in the portal. Members who tick **Early security notices** get them as well and can switch that copy off.
- An answer to a support request sent from the Licence page also goes to the reply address entered there.

### Switch mails off

In the portal, open **Settings** and untick what you don't want under **Mails to you**: **Renewal and billing reminders**, **Licence warnings**, **Sync stopped**, **Support updates**, **News** and **Early security notices**. Each of these mails also ends with **Stop these mails with one click**, which works without signing in and stops that kind of mail for the address it was sent to.

If the daily sync is off on purpose, switch off **Sync stopped**.

## Licences issued directly

A licence can also come from us directly instead of through the shop. Then the invoice comes from us by mail, not from Stripe, and the portal's **Billing** page says so. Such a licence does not renew by itself: the reminders 30 and 7 days before the end say to answer the mail, or write to us, and we send the invoice for the next period. Once it is paid, the renewed licence reaches your server with the daily sync, or by mail with the file attached.

## Where the licence is stored

The licence, the installation id and the sync state are in one file, `state.json`, in `LICENSE_DATA_DIR` (default `./data/license`, `/app/data/license` in the container). Keep that directory on a volume, or the licence has to be installed again after the container is recreated; see [what survives an update](/docs/deployment/updating).

With [several instances](/docs/deployment/multi-instance) the licence is in the shared store, so every instance shows the same one and only one of them syncs.

## Environment variables

| Variable | Default | Does |
| --- | --- | --- |
| `BULWARK_LICENSE_SYNC` | on | `off` stops the daily sync and locks the switch on the Licence page |
| `LICENSE_DATA_DIR` | `./data/license` | Where the licence and its sync state are stored |
| `BULWARK_LICENSE_SERVER_URL` | `https://license.bulwarkmail.org` | Base URL of the licence server. Leave blank for the default. |
| `BULWARK_LICENSE_PUBLIC_KEYS` | unset | Extra keys to check licences with, for testing against a licence server of your own _(from 1.23)_ |
