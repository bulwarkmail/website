---
title: Configuration
description: Configure Bulwark for your environment.
edition: full
editionNote: "This page configures Bulwark (not Lite) through environment variables and the admin console. Lite reads config.json instead; see Bulwark Lite."
---

# Configuration

Bulwark has two configuration surfaces:

1. The **web setup wizard** and **admin console**, which is what new installs should use. On a fresh install, the wizard runs unless `JMAP_SERVER_URL` has a nonblank value or [demo mode](/docs/getting-started/demo-mode) is on. It writes JSON config to `ADMIN_CONFIG_DIR`. The admin console manages the same file afterwards.
2. **Environment variables** in `.env.local` (or your container's env). Still fully supported, and the right choice for immutable / read-only / env-as-code deployments.

To configure a fresh install from the environment, set `JMAP_SERVER_URL` before the first launch. This skips the wizard.

## Configuration model

Bulwark supports three configuration layers:

```picture
name: admin-server-sources
alt: Two rows of the Server page in the admin console: the application name is marked admin, the JMAP server URL is marked env
width: 728
1 | 37.8 | 26.7 | Saved here. It wins over the environment
2 | 44 | 73.3 | Comes from an environment variable
```

- **Admin-managed config:** written by the setup wizard or the admin console to `data/admin/config.json` (or `ADMIN_CONFIG_DIR/config.json`). Changes take effect on the next user session without a restart.
- **Runtime environment variables:** read by the server at request time. Used for every key the admin config does not set. Work well for Docker and reverse-proxy deployments.
- **Legacy build-time variables:** `NEXT_PUBLIC_*` fallbacks still supported for older deployments, but new setups should prefer the wizard or runtime variables.

The usual order is **admin config > env var > build-time fallback > built-in default**. If an environment variable seems to be ignored, check `ADMIN_CONFIG_DIR/config.json` for a saved value, even `false`.

`SESSION_SECRET` and `SESSION_SECRET_FILE` override the saved session secret. `ADMIN_PASSWORD_LOGIN=true`, `NO_THIRD_PARTY_TRAFFIC=true`, `BULWARK_LICENSE_SYNC=off` and an explicit `BULWARK_TELEMETRY` also override saved choices. See the [environment reference](/docs/getting-started/configuration/environment-reference).

## Minimal setup

A basic deployment needs one variable:

```env
JMAP_SERVER_URL=https://mail.example.com
```

Most deployments also set a display name:

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
```

## Environment variables

| Variable                      | Required        | Default                                   | Description                                                                                |
| ----------------------------- | --------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------ |
| `HOSTNAME`                    | No              | `0.0.0.0`                                 | Address the server binds to; use `::` for IPv6                                             |
| `PORT`                        | No              | `3000`                                    | Port the server listens on                                                                 |
| `APP_NAME`                    | No              | `Webmail`                                 | Application name shown in the UI, browser tab, and PWA manifest                            |
| `APP_SHORT_NAME`              | No              | falls back to `APP_NAME`                  | Short name for the PWA install prompt and home screen                                      |
| `APP_DESCRIPTION`             | No              | generic Bulwark description               | Description shown in the PWA manifest                                                      |
| `JMAP_SERVER_URL`             | Yes¹            | -                                         | URL of your JMAP-compatible mail server                                                    |
| `JMAP_SERVERS`                | No              | empty                                     | [JSON list of servers](/docs/getting-started/configuration/environment-reference#jmap_servers). Each needs a unique `id` and HTTP(S) `url`. `label` defaults to `id`. |
| `JMAP_SERVER_AUTO_PICK_BY_DOMAIN` | No          | `false`                                   | Pick a server from `JMAP_SERVERS` by the domain the user types                             |
| `LEGACY_PROXY_URL`            | No              | -                                         | Where Bulwark's server reaches the [Legacy Proxy](/docs/imap-proxy) for a mail server with IMAP |
| `LEGACY_PROXY_TOKEN_FILE`     | With `LEGACY_PROXY_URL` | -                                 | File with the token of the proxy's admin API                                               |
| `ALLOW_CUSTOM_JMAP_ENDPOINT`  | No              | `false`                                   | Show a "JMAP Server" field on the login form so users can specify their own server         |
| `STALWART_FEATURES`           | No              | `true`                                    | Enables the Stalwart-only parts: the account page Password & sign-in (password, two-factor, app passwords, API keys) and deleted-mail recovery |
| `STALWART_JMAP_PASSTHROUGH_ENABLED` | No        | `true`                                    | The JMAP passthrough needs both switches on. Turn this one off to keep the Stalwart interface without the passthrough. |
| `SUB_ADDRESSING_ENABLED` | No | `true` | Allow `+tag` in the composer's **From** menu unless the saved policy says otherwise |
| `STALWART_SPAM_HEADERS`       | No              | `false`                                   | Show Stalwart's spam score and AI verdict in the message details; users of the same server can forge them |
| `STALWART_ADMIN_ACCESS`       | No              | `auto`                                    | What a Stalwart admin account grants in the admin console: `auto`, `password`, or `off`  |
| `ADMIN_GROUPS`                | No              | empty                                     | Identity provider groups whose members get the same access, as a JSON list of names      |
| `ADMIN_GROUPS_CLAIM`          | No              | `groups`                                  | The userinfo claim that lists a user's groups                                              |
| `ADMIN_PASSWORD_LOGIN`        | No              | `true`                                    | Whether the shared admin password still opens the admin console                            |
| `OAUTH_ENABLED`               | No              | `false`                                   | Enables OAuth2 / OpenID Connect login                                                      |
| `OAUTH_ONLY`                  | No              | `false`                                   | Shows SSO and hides the password form when OAuth is on |
| `OAUTH_PASSWORD_FALLBACK_ENABLED` | No | `false` | With OAuth only, offer **Sign in with a password** and accept passwords through the API |
| `OAUTH_CLIENT_ID`             | OAuth only      | -                                         | OAuth client ID                                                                            |
| `OAUTH_CLIENT_SECRET`         | No              | empty                                     | OAuth client secret for confidential clients                                               |
| `OAUTH_CLIENT_SECRET_FILE`    | No              | empty                                     | Path to a file containing the OAuth client secret (Docker / Kubernetes secrets)            |
| `OAUTH_TOKEN_ENDPOINT_AUTH_METHOD` | No         | `auto`                                    | Send the client secret in the header (`client_secret_basic`) or the body (`client_secret_post`) |
| `OAUTH_ISSUER_URL`            | No              | falls back to `JMAP_SERVER_URL` discovery | Explicit issuer URL for external IdPs                                                      |
| `OAUTH_AUTHORIZE_URL`         | No              | from discovery                            | Override only the user-facing authorize endpoint (per-brand login hosts)                   |
| `OAUTH_ALLOW_PRIVATE_ENDPOINTS` | No            | `false`                                   | Let OAuth endpoints on other hosts than the issuer resolve to RFC 1918 / loopback addresses |
| `OAUTH_SCOPES`                | No              | built-in default                          | Override OAuth scope string                                                                |
| `OAUTH_EXTRA_SCOPES`          | No              | empty                                     | Additional scopes appended to defaults                                                     |
| `SESSION_SECRET`              | No              | generated on first start                  | Encrypts Remember-me, settings sync, multi-account, and embedded SSO                       |
| `SESSION_SECRET_FILE`         | No              | empty                                     | Path to a file containing the session secret                                               |
| `COOKIE_SAME_SITE`            | No              | `lax`                                     | Cookie `SameSite` attribute (`lax`, `none`, `strict`)                                      |
| `COOKIE_SECURE`               | No              | [depends on the cookie](/docs/getting-started/configuration/environment-reference#cookie_secure) | Override the `Secure` flag on mailbox, admin and setup cookies                                                             |
| `SETTINGS_SYNC_ENABLED`       | No              | `false`                                   | Enables encrypted server-side settings sync across devices and accounts                    |
| `SETTINGS_DATA_DIR`           | No              | `./data/settings`                         | Directory for encrypted settings storage (resolves to `/app/data/settings` in Docker)      |
| `PLUGIN_SECRETS_DIR`          | No              | `plugin-secrets` next to the settings dir | Credentials users save for plugins, encrypted (`/app/data/plugin-secrets` in Docker)       |
| `ADMIN_PASSWORD`              | No              | none | Initial admin password. With `STALWART_ADMIN_ACCESS=auto`, [eligible mail accounts](/docs/guides/admin/signing-in) can open the console without it. |
| `ADMIN_CONFIG_DIR`            | No              | `ADMIN_DATA_DIR` or `./data/admin` | Config, policy, admin password hash, plugins, themes and branding. Set a separate writable `ADMIN_STATE_DIR` before mounting a custom path read-only. |
| `ADMIN_STATE_DIR`             | No              | `ADMIN_CONFIG_DIR/state`, then `ADMIN_DATA_DIR/state`, then `./data/admin-state` | Writable directory for login times, the audit log, setup token and generated session secret |
| `ADMIN_CONFIG_READONLY`       | No              | `false`                                   | Enforce read-only mode at the app layer (pair with `:ro` mount of the config volume)        |
| `ADMIN_DATA_DIR`              | No              | -                                         | Legacy config directory. Used for config unless `ADMIN_CONFIG_DIR` is set        |
| `ADMIN_SESSION_TTL`           | No              | `3600`                                    | Admin session lifetime in seconds                                                          |
| `ADMIN_SESSION_INVENTORY`     | No              | `false`                                   | List and end dashboard sessions under Users > Devices                               |
| `BULWARK_TELEMETRY`           | No              | `off`                                     | Set to `on` to enable the anonymous daily heartbeat. Setting it either way locks the admin toggle |
| `BULWARK_TELEMETRY_DISABLED`  | No              | -                                         | Legacy kill switch, honoured only when `BULWARK_TELEMETRY` is unset                         |
| `BULWARK_TELEMETRY_ALLOW_PRIVATE` | No          | -                                         | Let heartbeats reach a private or loopback collector (development only)                      |
| `TELEMETRY_DATA_DIR`          | No              | `./data/telemetry`                        | Where the instance id and consent live; mount a volume to survive upgrades                   |
| `BULWARK_UPDATE_CHECK`        | No              | `on`                                      | Set to `off` to stop the startup release check and the in-app update notice                 |
| `BULWARK_UPDATE_CHECK_URL`    | No              | project release feed                      | Point the check at your own feed; an empty value disables it                                |
| `BULWARK_UPDATER_DIR` | No | unset | Absolute path shared with the update agent. The installer sets `/run/bulwark-updater`. |
| `VERSION_CHECK_DATA_DIR`      | No              | `./data/version-check`                    | Where the update check stores its state                                                     |
| `BULWARK_LICENSE_SYNC`        | No              | `on`                                      | Set to `off` to stop the daily sync of an installed licence with the licence server         |
| `BULWARK_LICENSE_SERVER_URL` | No | `https://license.bulwarkmail.org` | Base URL of the licence server |
| `LICENSE_DATA_DIR`            | No              | `./data/license`                          | Where an installed licence and its sync state are stored                                    |
| `TRUSTED_PROXY_DEPTH`         | No              | `1`                                       | Number of `X-Forwarded-For` hops to trust                                                  |
| `REQUEST_BODY_BUDGET_MB`      | No              | `128`                                     | Megabytes of request bodies held in memory at once; over it, large requests get 503. `0` turns it off |
| `SEARCH_ENGINE_INDEXING`      | No              | `false`                                   | Allow search engines to index the app; off emits `noindex`/`nofollow`                      |
| `NO_THIRD_PARTY_TRAFFIC`      | No              | `false`                                   | Turn off every built-in outside host: telemetry, update check, hosted push relay, official extension directory, connector, sender favicons, map links, WKD |
| `FAVICON_UPSTREAM_URL` | No | `https://icons.duckduckgo.com/ip3/{domain}.ico` | Another service for sender icons. Put `{domain}` in the path or query. A custom host stays reachable with **No third-party traffic** on |
| `EXTENSION_DIRECTORY_URL`     | No              | `https://extensions.bulwarkmail.org`      | Marketplace URL for browsing and installing plugins/themes; `NO_THIRD_PARTY_TRAFFIC=true` turns the official one off |
| `DEMO_MODE`                   | No              | `false`                                   | Serve fixture data instead of talking to a mail server                                      |
| `PLUGIN_FRAME_SUBDOMAIN`      | No              | empty                                     | One DNS label, such as `plugins`: privileged plugins load from that subdomain of the webmail |
| `PLUGIN_DEV_DIR`              | No              | empty                                     | Load plugins from a source folder with hot reload during development                        |
| `WOPI_CLIENT_URL`             | No              | empty                                     | Base URL of a Collabora Online, OnlyOffice or EuroOffice server; empty turns office editing off |
| `WOPI_HOST_URL`               | No              | request origin                            | How the editor reaches this webmail when it sees a different host than the browser           |
| `ICAL_MAX_BYTES`              | No              | built-in cap                              | Size limit for fetched iCalendar subscription feeds                                          |
| `ICAL_ALLOWED_LOCAL_ORIGINS`  | No              | empty                                     | Comma-separated origins on a private network that calendar subscriptions may fetch          |
| `NODE_USE_ENV_PROXY`          | No              | unset                                     | `1` sends server-side requests through `HTTPS_PROXY` / `HTTP_PROXY`, except hosts in `NO_PROXY` |
| `LOG_FORMAT`                  | No              | `text`                                    | Log output format: `text` or `json`                                                        |
| `LOG_LEVEL`                   | No              | `info`                                    | Log verbosity: `error`, `warn`, `info`, or `debug`                                         |
| `FAVICON_URL`                 | No              | Bulwark favicon                           | Custom browser tab favicon (SVG, PNG, or ICO; 32-512px)                                    |
| `PWA_ICON_URL`                | No              | falls back to `FAVICON_URL`               | Source image used to generate PWA install icons                                            |
| `PWA_THEME_COLOR`             | No              | `#ffffff`                                 | PWA browser UI chrome color                                                                |
| `PWA_BACKGROUND_COLOR`        | No              | `#ffffff`                                 | PWA splash screen background                                                               |
| `PWA_SCREENSHOT_MOBILE_URL` / `_DESKTOP_URL` | No | bundled                              | Screenshots shown in the browser's install dialog                                          |
| `APP_LOGO_LIGHT_URL`          | No              | empty                                     | Sidebar logo for light mode (SVG, PNG, or WebP; 24-128px)                                  |
| `APP_LOGO_DARK_URL`           | No              | empty                                     | Sidebar logo for dark mode (SVG, PNG, or WebP; 24-128px)                                   |
| `LOGIN_LOGO_LIGHT_URL`        | No              | Bulwark light logo                        | Login page logo for light backgrounds (SVG, PNG, or WebP; 32-512px)                        |
| `LOGIN_LOGO_DARK_URL`         | No              | Bulwark dark logo                         | Login page logo for dark backgrounds (SVG, PNG, or WebP; 32-512px)                         |
| `LOGIN_COMPANY_NAME`          | No              | empty                                     | Company name shown on the login page                                                       |
| `LOGIN_IMPRINT_URL`           | No              | empty                                     | Login page imprint / legal notice link                                                     |
| `LOGIN_PRIVACY_POLICY_URL`    | No              | empty                                     | Login page privacy policy link                                                             |
| `LOGIN_WEBSITE_URL`           | No              | empty                                     | Login page website link                                                                    |
| `LOGIN_USERNAME_PLACEHOLDER`  | No              | translated example                        | Placeholder of the login email field, in every language                                    |
| `LOGIN_FORGOT_PASSWORD_URL`   | No              | empty                                     | "Forgot your password?" link on the login page, to where users reset it                    |
| `LOGIN_WELCOME_TITLE` / `_TEXT` | No          | empty                                     | Welcome title and text on the login page                                                   |
| `LOGIN_LOGO_MAX_HEIGHT` / `_WIDTH` | No         | natural size                              | Cap the rendered login logo; any CSS length                                                |
| `LOGIN_LAYOUT`                | No              | `centered`                                | `centered` (card over the background) or `split` (form in a side panel)                   |
| `LOGIN_BACKGROUND_LIGHT_URL` / `_DARK_URL` | No | none                                     | Picture behind the login form; dark mode falls back to the light one                       |
| `LOGIN_BACKGROUND_DIM` / `_BLUR` | No           | `0`                                       | Darken (0-80 %) and blur (0-24 px) the login background                                    |
| `LOGIN_SHOW_HEADING` / `_SUBTITLE` / `_TOTP` | No | `true`                        | Hide individual login page elements                                                        |
| `DESKTOP_BROWSER_SIGN_IN` | No | `true` | Let users sign in to the desktop app through the webmail in their browser |
| `LOGIN_SHOW_REMEMBER_ME`      | No              | `false`                                   | Show the "Remember me" box instead of remembering every sign-in                          |
| `DOMAIN_BRANDING`             | No              | empty                                     | JSON array of per-hostname branding and sign-in server, matched on `Host`; `*.` wildcards allowed |
| `NEXT_PUBLIC_DEFAULT_LOCALE`  | Build-time      | `en`                                      | Fallback UI locale when `Accept-Language` matches nothing supported                        |
| `NEXT_PUBLIC_LOCALE_PREFIX`   | Build-time      | `never`                                   | Locale URL prefix mode: `always`, `as-needed`, or `never`. Empty means `never`; any other value stops the build |
| `NEXT_PUBLIC_BASE_PATH`       | Build-time      | empty                                     | Mount Bulwark under a subpath (e.g. `/webmail`); read at build time by Next.js              |
| `NEXT_PUBLIC_PLUGIN_SIGNING_KEYS` | Build-time | empty | Public keys that plugins from the server have to be signed with |
| `NEXT_PUBLIC_PUSH_RELAY_URL`  | Build-time      | `https://notifications.relay.bulwarkmail.org` | Push relay used for web push; point at your own to avoid the hosted one                |
| `AUTO_SSO_ENABLED`            | No              | `false`                                   | Automatically start OAuth flow on login page (for embedded SSO)                            |
| `ALLOWED_FRAME_ANCESTORS`     | No              | `'self'` (no other site)                  | Other origins allowed to frame the app (CSP `frame-ancestors`); `'self'` is always added   |
| `NEXT_PUBLIC_PARENT_ORIGIN`   | No              | empty (bridge off)                        | Origin of the parent frame for the postMessage bridge; read at runtime                     |
| `BULWARK_JWT_AUTH_SECRET`     | No              | empty                                     | HS256 key enabling [master-user impersonation](/docs/guides/impersonation); the route 404s while unset |
| `BULWARK_STALWART_MASTER_USER` / `_PASSWORD` | No | empty                                    | Stalwart `Admin`-role account used for impersonation                                       |
| `LIBRETRANSLATE_URL` / `_API_KEY` | No          | none: no translation                      | Your own LibreTranslate, which plugins translate through                                    |
| `TRANSLATION_PROVIDER`        | No              | `libretranslate`                          | `off` turns translation off while `LIBRETRANSLATE_URL` is set                               |
| `STALWART_VERSION` | No | empty | Stalwart version for telemetry and [Find a time](/docs/guides/organisation/find-a-time) |
| `STALWART_FREE_BUSY_SHARING` | No | `false` | Set to `true` only with free/busy sharing on and `STALWART_VERSION` set to 1.3.2 or later on a single server |
| `NEXT_PUBLIC_APP_NAME`        | Legacy fallback | -                                         | Legacy build-time fallback for `APP_NAME`                                                  |
| `NEXT_PUBLIC_JMAP_SERVER_URL` | Legacy fallback | -                                         | Legacy build-time fallback for `JMAP_SERVER_URL`                                           |

¹ For a fresh install outside demo mode, set `JMAP_SERVER_URL` to skip the wizard. `JMAP_SERVERS`, `ALLOW_CUSTOM_JMAP_ENDPOINT` and `NEXT_PUBLIC_JMAP_SERVER_URL` change the login page but don't skip setup.

## Full reference

The table above is the short version. Every variable the server reads is written up individually, with defaults, dependencies, and the reasoning behind each one, on the [environment reference](/docs/getting-started/configuration/environment-reference) page.

`STALWART_API_URL` is the one variable you may still find in old guides. Stalwart dropped the REST self-service API it pointed at, Bulwark stopped reading it in 1.5.0, and it has since been removed from `.env.example` entirely. Delete it from your config.

## Stalwart server setup

Bulwark requires a Stalwart Mail Server with JMAP enabled, which it is by default: a fresh install serves JMAP on its HTTPS listener. [Stalwart setup](/docs/getting-started/stalwart-setup) covers the supported versions and the server settings Bulwark depends on.

### CORS configuration

If Bulwark and Stalwart are on different domains, turn on CORS in Stalwart: **Permissive CORS policy** under **Settings > Network > HTTP > Security** in the web admin (`usePermissiveCors` on the `Http` object), or with the CLI:

```bash
stalwart-cli update Http --field usePermissiveCors=true
stalwart-cli create Action/ReloadSettings
```

## Authentication

Bulwark uses JMAP's built-in authentication. Users log in with their email credentials configured in Stalwart. Supported authentication methods:

- **Basic Auth:** username and password
- **OAuth 2.0:** if configured in Stalwart
- **App passwords:** per-client credentials users create in Settings > Password & sign-in for mail and calendar apps that can't do OAuth. They don't sign in to Bulwark itself.

## Custom JMAP server endpoints

With `ALLOW_CUSTOM_JMAP_ENDPOINT=true`, the login page shows a JMAP Server field so users can connect to another server without an environment variable change. It's off by default. People signed in only at such a server don't get your plugins, themes, company calendars or organisation settings (from 1.26.1). For a fixed list of servers, use `JMAP_SERVERS` instead.

## Theming

Light and dark themes both ship with Bulwark. The preference is stored in the browser's local storage and follows the system setting by default.

Admins pick the default theme and colour mode for new users on the admin console's Themes page, under Theme policy. The [Customization](/docs/guides/customization) page covers building your own theme.
