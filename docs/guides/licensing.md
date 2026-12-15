---
title: Licences and support
description: What a Bulwark licence is, how to install and renew one in the admin console, what the daily sync sends and how to run it offline.
order: 1.5
edition: full
editionNote: "Licences are installed in Bulwark's admin console (not Lite). Lite has no server and no admin console."
---

# Licences and support

Bulwark is free software under the AGPL, and a licence never switches a feature off. A licence records what you bought (early security notices, the LTS line, support, a listing as a supporter) and for how many users. Without one, Bulwark works the same.

The Licence page is part of the next release, after 1.22.2. Licences are not on sale yet: the [support plans](/support) page has the planned plans and prices, and a sign-up to hear when sales open.

## Install a licence

Open **Admin > System > Licence**. There are three ways in:

- **Get a licence** opens the shop in a new tab with this server's address and its number of users filled in. An activation link from the shop opens this page with the code filled in; the licence is fetched when you confirm.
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

With a licence installed, the server contacts the licence server once a day, within two hours either way so that not every installation calls at the same time. It hands in the licence, takes a renewed one and the current notices, and reports what it runs:

- the licence and a random id for this installation, made for licensing only (it is not the id of the [anonymous usage stats](/docs/features/telemetry))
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

## Notices

Licence holders get notices from the Bulwark project on the Licence page, such as the date of a planned security release. They arrive with the daily sync.

## Support requests

A licence that includes support adds a form under **Support**: subject, message and the address the answer should go to. **Include diagnostics** attaches the same report the daily sync sends. After sending, the page shows the request's reference.

On a server that does not contact the licence server, write to the support address from your contract instead.

## Where the licence is stored

The licence, the installation id and the sync state are in one file, `state.json`, in `LICENSE_DATA_DIR` (default `./data/license`, `/app/data/license` in the container). Keep that directory on a volume, or the licence has to be installed again after the container is recreated; see [what survives an update](/docs/deployment/updating).

With [several instances](/docs/deployment/multi-instance) the licence is in the shared store, so every instance shows the same one and only one of them syncs.

## Environment variables

| Variable | Default | Does |
| --- | --- | --- |
| `BULWARK_LICENSE_SYNC` | on | `off` stops the daily sync and locks the switch on the Licence page |
| `LICENSE_DATA_DIR` | `./data/license` | Where the licence and its sync state are stored |
| `BULWARK_LICENSE_PUBLIC_KEYS` | unset | Extra keys to check licences with, for testing against a licence server of your own _(next release)_ |
