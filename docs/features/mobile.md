---
title: Mobile apps and push
description: Bulwark on Android and iPhone, as an app or from the home screen, signing in with a QR code, and getting notifications.
---

# Mobile apps and push

There are two ways to use Bulwark on a phone, and both show notifications for new mail.

- **The app**, for Android and iPhone. It is a beta: expect bugs, and don't make it the only way to your mail yet.
- **The webmail on your home screen.** It is the same webmail as on the computer, without a store and without a beta.

## Android app

1. On the phone, open the [releases page](https://github.com/bulwarkmail/native/releases), download the newest `.apk` file and open it. Android asks once whether the browser may install apps.
2. Open **Bulwark Mobile** and sign in: [with the QR code](#link-the-app-from-the-webmail) from the webmail, or with your mail server's address, your email address and your password.
3. Allow notifications when the app asks.

It needs a phone with 64-bit ARM (arm64-v8a), so it doesn't run on 32-bit phones or x86 emulators. The app updates itself from the releases page, and a `.sha256` file next to each download has its checksum. There is no public Google Play listing yet, only a closed test.

## iPhone app

1. Open the [TestFlight link](https://testflight.apple.com/join/rumcjNSp) on the iPhone or iPad. It installs Apple's TestFlight first if you don't have it.
2. Tap **Install** next to Bulwark, open the app and sign in like on Android.
3. Allow notifications when the app asks.

The app isn't in the App Store yet.

## The webmail on your home screen

**iPhone and iPad.** Notifications only work once the webmail is on the home screen.

1. Open your webmail's address in Safari and sign in.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Close Safari and open the webmail from its new icon. Sign in once more.
4. Go on with the notifications below.

In Safari itself, before it is on the home screen, the switch for notifications can't be used:

```picture
name: push-iphone-browser
alt: Notifications on an iPhone in Safari: the switch can't be used, and the text says to add the website to the Home Screen first
width: 390
1 | 20 | 89 | Off in Safari until the website is on the Home Screen
```

Opened from the home screen icon, it can:

```picture
name: push-iphone-installed
alt: Notifications on an iPhone with the webmail opened from the Home Screen: the switch Turn on for this device is on
width: 390
1 | 50.2 | 88 | Opened from the Home Screen, the switch works
```

**Android.** Open your webmail in Chrome and tap **Install** when it offers it, or **Add to Home screen** in the browser's menu.

**Turn on notifications,** on the phone and on every computer where you want them:

1. Open **Settings > Notifications**.
2. Under **Notifications when Bulwark Webmail is closed** (your server may use another name), tap **Turn on for this device**.
3. Allow notifications when the phone or browser asks.
4. The page now says **Active on this device**.

```picture
name: push-on
alt: Settings, Notifications with push turned on: the switch is on, the notification service is chosen and this device is in the list
width: 728
1 | 26.2 | 23.2 | On for this browser
2 | 57.2 | 39.1 | The relay that passes the notifications on. Shows with advanced settings
3 | 44.9 | 79.7 | Every device that gets notifications. Remove one you no longer use
```

Check it: close the webmail and send yourself a mail from another address. A notification with the sender and the subject comes up. Spam and mail in mailboxes others share with you don't notify.

With several accounts, each one has its own switch: change the account and turn it on there too, or turn several on at once in the same place. Calendar reminders show inside the app only.

This needs Bulwark (not Lite) and HTTPS.

## Link the app from the webmail

Instead of typing a password on the phone, you can sign the app in from the webmail with a QR code. In the webmail, open **Settings > Password & sign-in**. Under **Other apps and devices**, **Link the mobile app** has a **Show QR code** button. Bulwark asks for your password first, and your two-factor code if you use one. Where single sign-on is set up, **Use single sign-on instead** confirms it through the identity provider. Where single sign-on is the only way to sign in, linking a phone goes through the provider. In the app, tap **Scan a sign-in code** on the sign-in screen, or **Add account** → **Scan a sign-in code** if you're already signed in, and point the camera at the code. Without a camera, **Copy sign-in link** and paste it in the app with **Paste sign-in link**.

```picture
name: link-phone-qr
alt: Link the mobile app in Settings with the QR code shown and the sign-in link below it
width: 728
1 | 28.2 | 39.2 | Scan it in the app with Scan a sign-in code
2 | 28.8 | 83.4 | Without a camera, copy the link and paste it in the app
```

The code works once and expires after a short time; **Show a new code** makes another. The phone gets its own sign-in, so signing out in the browser doesn't sign the phone out.

What it needs:

- Bulwark (not Lite). Bulwark Lite has no server to pair through.
- A session secret. Bulwark generates one on first start if `SESSION_SECRET` isn't set; without one the page says linking isn't set up.
- The **Password & sign-in** page, which shows while the Stalwart features are on (the default).
- On Stalwart 1.0, the app signs in through the `bulwark-mobile` client that [Set up with Stalwart](/docs/guides/admin#oauth-auto-setup) registers.
- With several Bulwark replicas, a shared store (`REDIS_URL`), so a code made on one replica can be redeemed on another; see [Running several instances](/docs/deployment/multi-instance).

## When no notification comes

1. **Does the page say Active on this device?** If not, turn it on again. The message under the switch says why it failed.
2. **Is it blocked?** Look at the notification settings of the phone and of the browser for this site, and at do-not-disturb.
3. **iPhone:** open the webmail from the home screen icon, not in Safari.
4. **Was it spam, or a shared mailbox?** Neither notifies.
5. **Still nothing, for anyone:** ask your administrator to check that [Stalwart reaches the relay](#what-stalwart-has-to-reach).

## What the app can do

The app signs in to any JMAP server, such as Stalwart, and handles several accounts with a unified inbox. It matches the webmail's standard light and dark themes and covers mail with threads, composing and a docked reply pane, calendar (with a phone week strip, agenda list, and event status, show-as and visibility fields), contacts (including address-only group members and reverse group listings), files (with live updates and an Actions menu), and server-side filters, out of office, templates and identities. Settings sync across Bulwark Webmail and Bulwark Mobile through the same metadata format. On Android it also syncs contacts and calendars both ways with the phone's own apps (Settings → Contacts or Calendar → Sync to this device) and has home-screen widgets, including a 1x1 Calendar shortcut and transparency options.

All inboxes and the other unified views have the compose button at the bottom right, like a folder. A new message is sent from the active account.

What it doesn't do yet:

- S/MIME, PGP and plugins are not implemented, and custom theme packages are managed in the webmail.
- Team mailboxes, remote image proxying, room booking, booking pages and meeting polls, delegated organizers and event attachments are webmail-only for now.
- Offline mode caches recent mail and queues actions until the connection is back.
- On iPhone and iPad, client certificates and syncing with the phone's contacts and calendars are missing; they are Android only so far.

The source is at [github.com/bulwarkmail/native](https://github.com/bulwarkmail/native).

### In the next release

These are on `main` and not in a release yet:

- Screen unlock with device credentials (fingerprint, face unlock or PIN).
- Independent mobile font scaling and message content zoom.
- Choosing which tab opens at launch (Mail, Calendar, Contacts or Tasks), and hiding Calendar, Contacts or Files.
- Printing a message: **Print** in the message's menu opens the phone's print dialog. It prints the subject, sender, recipients, date and the message on white, and pictures you didn't load stay out. The app follows your organisation's **No printing** switch.
- Holding a link in a message: a menu shows its whole address with **Open link**, **Share link**, **Copy link** and **Copy text**. For a mail address or a phone number it offers a new message or a call, and copying it.
- Calendar reminders at their exact time on Android. The APK from GitHub does this by itself. The Google Play build may need **Alarms & reminders** allowed for the app: while it isn't, **Reminders on time** in the app's notification settings has an **Allow** button.
- Marking replied or forwarded messages as read automatically (configurable under Reading settings).
- A **Copy code** action on new-mail notifications that carry a sign-in code (FCM and UnifiedPush on Android, marked sensitive so the clipboard preview hides the code; implemented for iOS in the notification service extension as well).

## Sign in through your identity provider

When Stalwart leaves sign-in to an outside provider (an OpenID Connect directory such as authentik or Keycloak), the app can sign in there directly. Type your email address: the app asks Stalwart which provider signs that address in, and opens the provider's page. This is on `main` for the next release.

- **For the admin:** add `bulwarkmobile://auth/callback` as a redirect URI to the client at the provider. The client has to be public, because the app sends no client secret.
- **Client ID:** the app takes the one [Bulwark Lite](/docs/getting-started/lite) on that server names, and `bulwark-webmail` where there is none. To use another, tap **Use a specific OAuth client ID** before you continue and type it under **OAuth client ID**. The app doesn't remember it for the next sign-in.
- The mail server and the provider both need HTTPS.

When Stalwart signs users in itself, the app uses the `bulwark-mobile` client instead, see [OAuth auto-setup](/docs/guides/admin#oauth-auto-setup).

## How push works

A phone can't keep a connection to the mail server open all day without draining the battery, so the platform push services wake it instead: Firebase Cloud Messaging on Android, Apple's push service on iOS, Web Push in browsers, or UnifiedPush on Android without Google services. Talking to those services needs keys that a self-hoster doesn't have, so Bulwark uses a relay in between.

It works like this:

1. The app or the browser registers a JMAP push subscription on Stalwart that points at the relay.
2. When mail arrives, Stalwart posts the change to the relay.
3. The relay forwards a wake-up through the platform's push service.
4. The device fetches the new mail from Stalwart itself.

The relay holds a push address for each device (an FCM token, a Web Push subscription or a UnifiedPush endpoint), an optional label to tell accounts apart, a one-time verification code while a subscription is set up, and timestamps. What passes through is the account id and either the changed data types with their state strings or the ids of new messages. Bulwark asks the mail server for message ids only, and if a server sends subjects, senders or other content anyway, the relay drops them. Subscriptions without traffic for 90 days are deleted. The [privacy policy](/docs/legal/privacy) has the details.

### The hosted relay

By default the webmail and the app use the relay the project runs at `https://notifications.relay.bulwarkmail.org`. There is nothing to set up. Push to the iOS app goes through this relay's Apple push connection.

Turning on [No third-party traffic](/docs/guides/organisation/third-party-traffic) drops the hosted relay. Push then only works through a relay you added yourself.

### What Stalwart has to reach

Stalwart posts to the relay, so it needs outbound HTTPS to the relay's public name. For push you don't open any port on your side: nothing connects in to Stalwart or Bulwark.

Stalwart checks the relay's address:

- It must be `https`, without a user name or password in the URL.
- Stalwart 1.0 also refuses names without a public suffix, such as `.lan`, `.local` or `home.arpa`, and doesn't deliver to a name that resolves to a private address.

So a relay on your LAN at a private address doesn't work. That matters only for a relay you run; the hosted one is public.

Fetching the mail is a different connection: the phone talks to Stalwart's JMAP directly. To read mail away from home, the phone has to reach Stalwart over HTTPS, or through a VPN.

Mail that Stalwart files as spam doesn't trigger a notification.

### A relay you run

The relay's source is at [github.com/bulwarkmail/relay](https://github.com/bulwarkmail/relay). It is pre-1.0 (0.1.0) and has no releases or published image, so you build it from source, for example with its Dockerfile. It needs your own keys:

```env
# Web Push (browsers and the installed web app)
VAPID_PUBLIC_KEY=...    # generate with: npx web-push generate-vapid-keys
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:postmaster@example.com
# Firebase Cloud Messaging (Android app)
FCM_SERVICE_ACCOUNT_JSON=/data/fcm-service-account.json
```

<div class="bw-note"><b>Note.</b> The published app is tied to the project's Firebase project and to the hosted relay's Apple push connection. A relay you run can't push to the published app through Google or Apple. From your own relay, Android phones get push through UnifiedPush only, and iPhones not at all. Web push in the browser works with your own VAPID keys.</div>

To offer your relay in the webmail, add it in the admin console under **Features and settings > Push relays**, and make it the default or lock users to it; no rebuild is needed. Users pick a relay under **Settings > Notifications > Notification service**, which shows with advanced settings on. In the app, set the relay in its notification settings. `NEXT_PUBLIC_PUSH_RELAY_URL` changes the built-in entry, but only at build time.

### UnifiedPush on Android

For phones without Google Play services, the Android app can push through UnifiedPush. Install a distributor app such as [ntfy](https://ntfy.sh), then pick it as the UnifiedPush distributor in the app's notification settings. It works with the hosted relay and with a relay you run. UnifiedPush is Android only and as much a beta as the app.

## The installed webmail

Installed to the home screen, the webmail opens without browser chrome and shows the unread count on its icon where the browser supports it. With [offline mode](/docs/features/email/offline) turned on, it keeps your recent mail on the phone, so you can read and write without a connection; without it, every page and all mail come from the server. On a phone the mail list has a search-first header, and swiping a row left or right runs a quick action (archive, delete, read, star or spam, set per direction).

With advanced settings on, **Notification service** in the notification settings offers a choice when your admin set up more than one.

[Progressive Web App](/docs/features/pwa) covers the install, the branding of the installed app and the reverse-proxy paths push needs.
