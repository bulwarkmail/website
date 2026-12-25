---
title: Editions
description: Bulwark or Bulwark Lite? How to choose, and what each one has.
edition: both
---

# Editions

There is one webmail and two ways to run it. **Bulwark** is a service, usually one container. Its server does what a browser can't do alone. **Bulwark Lite** is the same client as static files on any web host, and the browser talks to Stalwart directly.

## How to choose

- **Take Bulwark** if you want single sign-on, the admin console, plugins, settings that follow people between devices, or notifications for a closed tab. For an organisation that is nearly always the case.
- **Take Lite** if you don't want another process to run and people sign in with a password. A static folder is easier to host, back up and roll back than a service.

Not sure? [A few quick questions](/choose) give you a recommendation.

You can switch later. Mail, calendars and contacts live on Stalwart either way; the only thing to carry over is the branding.

## Side by side

Pages that apply to one edition say so at the top. Where a page says **Bulwark (full)** or **Bulwark (not Lite)**, it means the edition that runs as a server.

| | Bulwark | Bulwark Lite |
| --- | --- | --- |
| Runs as | Node.js process (Docker image, standalone tarball, or `npm start`) | Static files on any web host, the `webmail-lite` container image, or served by Stalwart itself as an Application |
| Install | `docker run`, then a web setup wizard | Unzip, edit `config.json`, upload; or create a Stalwart Application |
| Configuration | Wizard and admin console, or environment variables | `config.json`, plus `LITE_*` build inputs for baked-in defaults |
| Mail, calendar, contacts, files | Yes | Yes |
| Global search, threads, filters, templates | Yes | Yes |
| S/MIME (plugin) | Yes | No |
| Several accounts at once | Yes | Yes |
| Login | Password + TOTP, OAuth / OIDC, SSO, embedded SSO | Password + TOTP; served by Stalwart, also OpenID Connect for accounts an external provider signs in |
| "Remember me" | Encrypted server-side cookie | Stalwart refresh token in the browser |
| Themes | Yes, including uploaded ZIP bundles | Yes |
| Plugins | Yes | No |
| Sidebar apps | Yes | Only the operator's `defaultSidebarApps` from `policy.json` (from the release after 1.22.1) |
| Admin console and setup wizard | Yes | No |
| Settings sync across devices | Yes | Only the settings the mobile app shares, on Stalwart 1.0 and later (from the release after 1.22.1); the rest by export / import |
| Account security tab (password change, TOTP enrolment, app passwords) | Yes | No |
| iCal / webcal URL subscriptions, CalDAV discovery | Yes | No (`.ics` import still works) |
| Office document editing (WOPI) | Yes | No |
| Sender favicons as avatars | Yes | No (initials) |
| Register as the default mail app (`mailto:` handler) | Yes | No |
| PWA install | Yes, with service worker, web push and unread badge | Manifest only; no service worker, no push |
| Update notice | Yes, red for security releases | No; re-download the zip |
| Anonymous telemetry | Opt-in | None (nothing to send it) |
| Deep links | Yes | Yes, via host rewrite rules or the `404.html` replay |
| Mail server requirement | Stalwart 1.0.3 or newer ([supported versions](/docs/getting-started/stalwart-setup#supported-versions)) | The same, plus Stalwart's permissive CORS policy (`usePermissiveCors`; not needed when Stalwart serves Lite) |
| Release artifact | `ghcr.io/bulwarkmail/webmail`, `bulwark-standalone-<v>-linux-<arch>.tar.gz` | `bulwark-lite-<v>.zip`, `bulwark-lite-stalwart.zip`, `ghcr.io/bulwarkmail/webmail-lite` |

## Where each is documented

- Bulwark: [Install with the installer](/docs/deployment/installer), [Installation](/docs/getting-started/installation), [Configuration](/docs/getting-started/configuration), [Docker](/docs/deployment/docker)
- Bulwark Lite: [Bulwark Lite](/docs/getting-started/lite), [Static hosting](/docs/deployment/static), [Install on Stalwart](/docs/deployment/stalwart-app)
- Both: everything under Features, and the Stalwart, demo mode and troubleshooting pages
