---
title: Progressive Web App
description: Install Bulwark to your home screen with a service worker and dynamic manifest.
edition: both
---

# Progressive Web App

Bulwark can be installed from the browser, on a phone and on a computer. It then has its own icon and window and shows notifications like an app. There is nothing to download from a store.

You need Bulwark at an HTTPS address. Bulwark Lite can go on a home screen too, but without notifications.

## Install it

- **iPhone and iPad:** open the webmail in Safari, tap **Share**, then **Add to Home Screen**. Open it from the new icon.
- **Android:** open the webmail in Chrome and tap **Install** when it offers it, or **Add to Home screen** in the browser's menu.
- **Chrome and Edge on a computer:** click the install icon at the right end of the address bar.

Then turn on notifications: **Settings > Notifications > Turn on for this device**. The page says **Active on this device** when it worked. [Mobile apps and push](/docs/features/mobile#the-webmail-on-your-home-screen) has the steps in full and what to check when nothing arrives.

<img class="theme-light-only" src="/screenshots/light-phone-inbox.webp" alt="Bulwark installed on a phone, showing the inbox" width="390" height="844" />
<img class="theme-dark-only" src="/screenshots/dark-phone-inbox.webp" alt="Bulwark installed on a phone, showing the inbox" width="390" height="844" />

## What you get

- **Installable:** browsers offer "Add to Home Screen" / "Install app" once the manifest is detected.
- **Standalone window:** launches without browser chrome on desktop and mobile.
- **Splash screen:** OS-rendered splash using your configured background color and icon.
- **App-name everywhere:** browser tab title, install dialog, home screen label, and PWA manifest all use `APP_NAME` (with `APP_SHORT_NAME` for tight contexts).
- **Install screenshots:** browsers that show a richer install dialog (e.g. Chrome on Android) display screenshots from the manifest. Bulwark ships default screenshots and lets you override them globally or per-domain.
- **Service worker:** registered automatically. It makes the app installable and shows push notifications. It caches nothing unless a user turns on [offline mode](/docs/features/email/offline) on that device; then it keeps the app's files so Bulwark also opens without a connection.
- **Install prompt:** an in-app prompt offers to install. Users can put it off for a week ("Not now") or turn it off for good ("Don't remind me again").
- **Web push notifications:** when the user grants permission, Bulwark subscribes to web push through a push relay and shows new-mail notifications even when the tab is closed. Clicking the notification opens the message (or the mail list when several are new). New-mail notifications fire on new deliveries only (not flag changes), grouped per account with a "+N more" line instead of one notification per message, and spam is excluded on servers that support the JMAP `emailPush` delivery filter (Stalwart has it).
- **Unread badge:** where the Badging API exists, the installed app's icon shows the unread count.
- **Update notice:** the server checks for new Bulwark releases shortly after start and then hourly. When one is out, admins see a dot on the admin button, and the version in Settings > About is marked, so admins know to upgrade.

## Branding the installed app

On a static host, [Lite](/docs/deployment/static#configjson) uses a separate `manifest.webmanifest`. To change the install name, edit `name` and `short_name` there or rebuild with `LITE_APP_NAME`.

Full webmail builds the manifest at request time, so you can rebrand the installed app without rebuilding the image. Set the values below as environment variables or in the admin console under Branding → Progressive web app; the admin console wins over environment variables, and per-domain branding wins over both.

```env
APP_NAME=Acme Mail                 # Used in the manifest, browser tab, and SoftwareApplication metadata
APP_SHORT_NAME=Acme                # Home screen label
APP_DESCRIPTION=Acme webmail       # Description in the install dialog

PWA_ICON_URL=/branding/acme.svg    # Source icon (resized to 192 and 512 px PNGs on the fly)
FAVICON_URL=/branding/acme.svg     # Browser tab icon (PWA_ICON_URL falls back to this)
NOTIFICATION_BADGE_URL=/branding/acme-badge.png  # Android status bar mark for push notifications

PWA_THEME_COLOR=#0f172a            # Browser UI chrome (Android status bar)
PWA_BACKGROUND_COLOR=#ffffff       # Splash screen background
```

### Auto-generated icons

Bulwark serves the icon sizes the manifest needs from a single source: it resizes your icon to 192×192 and 512×512 PNGs at `/api/pwa-icon/192` and `/api/pwa-icon/512` and lists them for both regular and maskable use. Leave room around the artwork so a maskable crop doesn't clip it. Without a custom icon, the manifest uses the bundled Bulwark icons, which include light and dark maskable variants.

If `PWA_ICON_URL` is not set, the app falls back to `FAVICON_URL`, then to the bundled Bulwark icons.

### Notification badge

**Notification badge** (`NOTIFICATION_BADGE_URL`) sets the small mark Android shows in the status bar for push notifications. Android draws only the image's shape, so use a white cut-out on a transparent background (PNG or SVG, about 96×96). An opaque icon shows as a solid blob. Empty uses the Bulwark mark, not the PWA icon. It can be set per domain.

### Install screenshots

Browsers with a richer install UI render screenshots from the manifest. Override the bundled defaults with your own (resized on the fly to the required sizes):

```env
PWA_SCREENSHOT_MOBILE_URL=/branding/install-mobile.png    # rendered at 540x720
PWA_SCREENSHOT_DESKTOP_URL=/branding/install-desktop.png  # rendered at 1280x720
```

Both can also be set from the admin console, and overridden **per-domain** through the per-domain branding editor, so each hostname can show its own install screenshots. When unset, Bulwark falls back to its built-in screenshots.

### Default colors

If you don't set `PWA_THEME_COLOR` and `PWA_BACKGROUND_COLOR`, both default to `#ffffff`. Match `PWA_BACKGROUND_COLOR` to your app's main background to avoid a visible color flash during launch.

## The install prompt

When the browser fires the `beforeinstallprompt` event, Bulwark shows an in-app prompt:

- **Install:** triggers the native install dialog
- **Not now:** hides the prompt for a week on this browser
- **Don't remind me again:** remembers the choice, so the prompt doesn't come back

The prompt also shows the app's name and logo so users see your branding (not "Bulwark") when you have customized it.

## Service worker

The service worker is served from `/sw.js` and registered on every load in production, as `/sw.js?v=<build id>`. Every build has its own id, so a deploy installs a new worker.

Without offline mode it caches nothing: every page and all mail come fresh from the server. When a user turns on **Keep mail on this device** ([offline mode](/docs/features/email/offline)), the worker keeps the files of the running build in a cache named after that build (`bulwark-shell-<build id>`): pages network first (the kept copy only when the network fails), the content-hashed files under `/_next/static/` from the cache. A tab of an older build still finds that build's files after a deploy, and a build's cache is deleted once no open tab uses it. The kept mail, calendar, contacts and files live in an encrypted SQLite database in the Origin Private File System (OPFS), not in the worker. Signing out yourself deletes both. Admins can forbid offline mode: see [Offline mode](/docs/guides/organisation/offline-mode).

## Web push notifications

When the user grants notification permission, Bulwark subscribes the browser to web push through a push relay (the hosted Bulwark relay by default, or one your admin adds under Features and settings → Push relays) and registers a JMAP push subscription on Stalwart that points at it. With third-party traffic switched off, only a relay the admin added is offered. Notifications:

- Fire only on new deliveries, not on flag changes or moves. Spam, Junk and muted folders stay quiet; turn on **Inbox only** in the notification settings to skip mail that a filter files into other folders too.
- Click to open the message, or the account's mail list when several messages are waiting
- Survive the tab being closed: the service worker handles delivery in the background
- Wait up to 75 seconds for the mail server to verify a new subscription, longer than the 60 seconds Stalwart leaves between verifications by default, so setup still succeeds when older subscriptions are queued ahead of it; leftover subscriptions are cleaned up automatically
- Cover your own mailboxes: mailboxes that other people share with you don't send background notifications, and the notification settings say so

On start, the app re-syncs any push registrations it already holds, so a registration created before the spam filter existed, or one whose Junk mailbox id went stale, is repaired without the user re-enabling notifications. Each device's subscription can be revoked individually from settings.

Your organisation can keep sender and subject out of notifications ([device policies](/docs/guides/organisation/device-policies)): they then say only "New mail" or how many messages are unread, and Bulwark's server doesn't read the sender, subject or text for them at all. The Bulwark mobile app follows the rule too, for accounts signed in through the webmail. Your organisation can also hold back the install prompt; the browser's menu can still install Bulwark.

Push needs two things: Stalwart must be able to reach the push relay over HTTPS, and the browser must reach the relay and Bulwark's `/api/push/preview` (the service worker calls it to fill in sender and subject). Keep `/sw.js` reachable and uncached.

<div class="bw-note"><b>Note.</b> Bulwark Lite ships a web app manifest, so it can be added to a home screen, but it registers no service worker, so there is no web push and no offline mode. Push previews and generated icons are server routes that a static host cannot serve.</div>

## Desktop app

Bulwark also has a [desktop app](https://github.com/bulwarkmail/desktop/releases) for Windows, macOS and Linux. It is a program of its own, not the installed web app. On its first start it asks one thing per page:

1. **How do you want to use Bulwark?** **Connect to a Bulwark server**, your organisation's or your own, or **Use the app on its own** and sign in directly with an email account, such as one at Fastmail or on a Stalwart server. Gmail, Outlook.com and iCloud don't work that way yet.
2. For a server, its **Web address**, the one you open Bulwark with in the browser. On its own, your **Email address**.
3. **Help improve Bulwark?** **Send usage info** and **Send crash reports** are both off unless you tick them.
4. After the first sign-in, **Light or dark**: **Light**, **Dark** or **System**.
5. Then **Choose a layout**: **Default**, **Full width** or [**Tabs**](/docs/features/tabs).

A page is left out when there is nothing to ask, for instance when your organisation has set the server. An account that has used Bulwark before isn't asked for light or dark. The last two can be changed later in Settings → Appearance. **Change connection…** in the **File** menu changes the server. With Bulwark 1.26 and desktop app 0.1.0-beta.93 or newer, **Settings > Desktop app** has it too, and the zoom.

From 0.1.0-beta.92, an address that sends you to a sign-in page on another host, such as a company sign-in in front of Bulwark, brings up a question: the app can't check yet that Bulwark is behind it, so it names the host and asks **Continue anyway?** Choose **Continue anyway** if you know that sign-in page.

### Files on your computer

Under **Settings > Files on this computer**, the desktop app can keep folders on your computer the same as folders in Files, and on Windows show Files as a drive. From 0.1.0-beta.92:

- **The drive has a folder of its own for each server,** also when you use the same address on two servers. The second one's folder is then called `<address> (2)`.
- **On Windows, shortcuts in Files that point to another computer aren't downloaded.** Windows signs in to that computer just to draw the shortcut's icon, which can give your sign-in away. This also holds back your own shortcut to a company share. It stays in Files, and shortcuts you make on the computer itself aren't touched.

## Reverse proxy notes

If Bulwark sits behind a reverse proxy, make sure these paths are forwarded as-is:

- `/manifest.webmanifest` - dynamic in full webmail, a static file in Lite
- `/sw.js` - service worker (must NOT be cached aggressively at the proxy; the query string carries the build id)
- `/api/version` - the build the server runs, for the reload prompt after a deploy
- `/api/offline/shell` - the files of the running build, for offline mode
- `/api/pwa-icon/*` - auto-generated PWA icons
- `/api/pwa-screenshot/*` - custom install screenshots
- `/api/push/preview` - sender and subject for push notifications
- `/branding/*` - branding assets

The service worker lives at the site root by design. If you serve Bulwark from a subpath, the service worker scope is automatically adjusted to that subpath.

## Updates

When a new Bulwark version is deployed, users get it on their next page load. Tabs that stay open ask `/api/version` which build the server runs, when they get focus and every 15 minutes, and right away when one of their files fails to load. When it is another build, they show **A new version of Bulwark is ready** with a **Reload** button. Until then such a tab keeps working with its own build's files; with offline mode on they come from the worker's cache, so a deploy never mixes the files of two builds. Lite shows the same prompt, comparing with `lite-build.json`.

Separately, the server checks version.telemetry.bulwarkmail.org about 30 seconds after start and then every hour (turn it off with `BULWARK_UPDATE_CHECK=off`). When a newer release exists, it logs it, admins see a dot on the admin button in the navigation rail, amber for a routine update and red for a security update, and the About card in settings tags the version. The sign-in page shows neither the version nor the notice. Deploying the new version is up to the admin. Lite has no update check.

## Troubleshooting

### "Install" option doesn't appear

- Confirm the site is served over HTTPS (the only exception is `http://localhost`).
- Confirm `/manifest.webmanifest` returns a 200 with valid JSON.
- Confirm the service worker is registered (`/sw.js` returns 200, scope is correct).
- Some browsers (notably iOS Safari) only offer install via Share → Add to Home Screen.

### Wrong icon or name shows up after install

PWA installs are cached by the OS. Uninstall the existing app and reinstall after changing `APP_NAME`, `APP_SHORT_NAME`, `PWA_ICON_URL`, or related variables.

### Splash screen flashes the wrong color

Set `PWA_BACKGROUND_COLOR` to match your initial background and reinstall the PWA.
