---
title: Admin console
description: Manage runtime configuration, sign-in, branding, features and settings for users, plugins and themes in the admin console.
edition: full
editionNote: "The admin console is part of Bulwark (not Lite). Lite reads its settings from config.json and policy.json."
---

# Admin console

The admin console runs inside the same process as the user-facing app. It holds the server and sign-in settings, branding, the features and settings users get, the pages under Users for an organisation, plugins, themes, the marketplace, updates, usage stats and the audit log. Each page has its own address under `/admin`.

The console is in the language of the webmail in the same browser, and in the browser's language where none was picked (from 1.25). Error messages from the admin API stay in English.

API keys and app passwords are not here. Each user manages their own under **Settings > Password & sign-in**; see [Account security](/docs/guides/account-security).

<div class="bw-note"><b>Note.</b> Bulwark Lite has no admin console and no setup wizard. Its configuration is a <code>config.json</code> file next to <code>index.html</code>, and an optional <code>policy.json</code> for the settings policy. See <a href="/docs/deployment/static">static hosting</a>.</div>

## First-time setup

On first launch the web setup wizard runs unless you supply `JMAP_SERVER_URL` or enable demo mode. It asks for the mail server, the kind of sign-in and the admin password; branding, the session secret and the rest are under **More settings**. Point a browser at the running container and follow the steps; nothing needs to be in `.env.local` beforehand.

Bulwark reads `ADMIN_PASSWORD` when there is no `admin.json` and saves the password hash there. Change a saved password in the admin console. With `ADMIN_CONFIG_READONLY=true` and no `admin.json`, the hash stays in memory, so supply `ADMIN_PASSWORD` on every start.

### File-based secrets

For Docker / Kubernetes secret mounts, the JSON config supports pointing at a file instead of inlining the secret. Set these keys to the path of a file holding the value: `passwordHashFile` in `admin.json`, the other two in `config.json`. Both files are in `ADMIN_CONFIG_DIR`.

- `passwordHashFile` - admin password hash (alternative to inline `passwordHash`)
- `sessionSecretFile` - session secret (alternative to `SESSION_SECRET` / `SESSION_SECRET_FILE`)
- `oauthClientSecretFile` - OAuth client secret (alternative to `OAUTH_CLIENT_SECRET` / `OAUTH_CLIENT_SECRET_FILE`)

## Admin storage split

Admin data lives in two directories, so the operator-authored config volume can be remounted read-only once the wizard has finished:

```env
ADMIN_CONFIG_DIR=/app/data/admin        # config.json, policy.json, plugins, themes, branding uploads
ADMIN_STATE_DIR=/app/data/admin-state   # audit log, login timestamps, setup token
ADMIN_CONFIG_READONLY=true              # optional: produce clean errors instead of EROFS
```

Unset, they are `./data/admin` and `./data/admin-state`. If you set only `ADMIN_CONFIG_DIR`, state goes to `ADMIN_CONFIG_DIR/state`, so set `ADMIN_STATE_DIR` as well before you mount the config dir read-only. Existing pre-1.6.4 installs using the legacy single `ADMIN_DATA_DIR` continue to work without migration.

```yaml
volumes:
  - bulwark-config:/app/data/admin            # rw during setup
  # - bulwark-config:/app/data/admin:ro       # ro after the wizard completes
  - bulwark-state:/app/data/admin-state       # always rw
```

Recreating a container without a config volume loses `admin.json` and `config.json`. Bulwark then takes the password from `ADMIN_PASSWORD` again. Without it, password sign-in is unavailable. With `STALWART_ADMIN_ACCESS=auto`, [eligible mail accounts](/docs/guides/admin/signing-in) can still open the console. If `JMAP_SERVER_URL` is unset and demo mode is off, the setup wizard runs again. Losing the state dir also loses a session secret Bulwark generated, which signs everyone out.

## Sections

<img class="theme-light-only" src="/screenshots/light-admin-sidebar.webp" alt="The admin console's sidebar with the state of each page next to its name, and the Server page open" width="2560" height="1440" />
<img class="theme-dark-only" src="/screenshots/dark-admin-sidebar.webp" alt="The admin console's sidebar with the state of each page next to its name, and the Server page open" width="2560" height="1440" />

The sidebar starts with Server, Authentication and Branding. Under **Users** are Features and settings, Domains and groups, Signatures, Templates, Security, Sharing, Classification, Proofreading, Team mailboxes, Calendars, Notices and Devices; under **Extensions**, Plugins, Themes and Marketplace; under **System**, Updates, Licence, Usage stats, Monitoring and Audit log.

### What needs attention

Each sidebar entry shows the state of its page: the JMAP server's host or **Not set**, the sign-in method, how many plugins and themes are installed and how many plugins wait for approval, whether an update is available, the licence and whether usage stats are on. Warnings are amber.

`/admin` opens the first page that needs you, which says why under its title: Server when no JMAP server is set, Authentication when the session secret is missing or `ADMIN_PASSWORD` is still in the environment, Updates when an older `.next` build is still running after a tarball update (from 1.26.4), Licence when the licence runs out or has more users than it covers, then Plugins when users wait for an approval and Updates for a security update. With nothing to do it opens Server. On a phone, `/admin` lists the pages with their states.

**Storage** under **Monitoring > Health checks** says "Local files on this server" for a single instance, or, with [several instances](/docs/deployment/multi-instance), "Shared store" and how many instances checked in during the last minute. **Authentication > Admin access** shows the last admin sign-in, and the latest admin actions are in the [audit log](#audit-log).

### Server, Authentication and Branding

Override runtime config without redeploying. These pages write to `ADMIN_CONFIG_DIR/config.json` (same file the setup wizard populates). Most of the keys below are on **Server**; the OAuth, SSO, admin access and framing keys are on **Authentication**, and the images and company details on **Branding**. Admin-managed values fill these keys:

- `appName`
- `jmapServerUrl`, plus the `jmapServers` list for multi-server deployments
- `oauthEnabled`, `oauthOnly`, `oauthClientId`, `oauthIssuerUrl`
- `stalwartFeaturesEnabled`, and separately `stalwartJmapPassthroughEnabled`, the server-side switch for the credential-bearing Stalwart JMAP passthrough. Turn it off to keep the client features but block the passthrough route entirely (env: `STALWART_JMAP_PASSTHROUGH_ENABLED`)
- `stalwartAdminAccess` (see above)
- `settingsSyncEnabled`
- `allowedFrameAncestors`
- `parentOrigin`
- Branding (favicon, app and login logos, login company info)
- Demo mode
- `allowCustomJmapEndpoint`
- `autoSsoEnabled`
- `stalwartSpamHeaders`, **Show Stalwart's spam score** under **Sender check**, [off by default](/docs/getting-started/configuration/environment-reference#stalwart_spam_headers)
- `searchEngineIndexing` - allow search engines to index the webmail. Off by default (emits `noindex`/`nofollow` in the page head); recommended off for private deployments. Env override: `SEARCH_ENGINE_INDEXING`.

The console shows where each value comes from. The usual order is **admin config > env var > legacy build-time fallback > built-in default**. The environment can override a saved session secret, restore admin password sign-in (`ADMIN_PASSWORD_LOGIN=true`), block third-party traffic, turn off licence sync or set telemetry. See the [environment reference](/docs/getting-started/configuration/environment-reference). Changes from the admin console take effect on the next user session without a restart.

#### IMAP mail servers

With the [Legacy Proxy](/docs/imap-proxy), **Server** also has **IMAP mail servers**: the mail servers behind the proxy, to add, change, test and remove. **Use it for sign-in** makes the proxy the server everyone signs in to, after a question that names what it replaces. With several servers under **JMAP servers**, it adds the proxy to them.

#### Fonts

List font files on this site that themes can use under **Branding > Fonts**, or with [`THEME_FONTS`](/docs/getting-started/configuration/environment-reference#branding-fonts) as a JSON list of `{ family, src, weight?, style?, unicodeRange? }`. Each src is a path on this site ending in .woff2, .woff, .ttf or .otf. A theme names the family, for example in `--font-sans`. A variable font takes a weight range like `100 900`. Fonts apply to every domain.

### Features and settings

Which features users get, the push relays they may pick (from your list, rather than typed as a free URL), the default sidebar apps every user gets in addition to the ones they pin themselves, and the settings to lock, hide or preset. These are stored in `policy.json`, not `config.json`. The other pages under **Users** hold the settings for an organisation; see [Organisation settings](/docs/guides/organisation).

```picture
name: feature-switches
alt: Features in the admin console: Sidebar apps is switched off, the other features are on, and Applies to stands on Everyone
width: 728
1 | 66.2 | 24.3 | Who the switches count for
2 | 86.8 | 38.9 | Off: users don't see this feature
```

Under **Locked settings**, further down, each setting can be locked to a value or hidden. A lock counts for people who have set something else already.

```picture
name: setting-lock
alt: Locked settings in the admin console: Density is locked to Comfortable and Interface layout to Default
width: 715
1 | 67.3 | 39.1 | Everyone, or one domain or group
2 | 41.8 | 69.8 | Lock: users get this value and can't change it
3 | 93.3 | 58.2 | Hide: users don't see the setting at all
```

**Recipient directory**, on the same page, narrows the server accounts people see in the contacts directory, recipient suggestions, sharing, delegation, free/busy and plugins' directory lookups:

- **Own domains only:** shows only accounts in the domains of the signed-in account's addresses, aliases included. Accounts whose name isn't an address are left out.
- **Hidden accounts:** account names (the part before the @), separated by commas, hidden in every domain, such as `noreply`.

In `policy.json` they are `directorySameDomainOnly` and `directoryHiddenLocalparts`. Both change what Bulwark shows, not what Stalwart answers. With directory queries on, any signed-in user can still list all accounts through Stalwart's API.

**Remote pictures through this server**, under the features on the same page (off by default): when a user loads remote content, Bulwark fetches the pictures on the server and serves them from its own address, so senders see the server instead of the reader's IP address and browser. They still see that a mail was opened, and when. Users still decide whether remote content loads. Only pictures come through (PNG, JPEG, GIF, WebP, AVIF, BMP, ICO, up to 10 MB each). Remote fonts, video, audio and SVG pictures stay off, and so do pictures in attached messages and HTML files. It needs `SESSION_SECRET`, fetches nothing while [third-party traffic](/docs/guides/organisation/third-party-traffic) is off, and isn't in Bulwark Lite. In `policy.json` it is `remoteContentProxyEnabled` under `features`. To have a proxy of your own fetch the pictures, set [`REMOTE_CONTENT_PROXY_URL`](/docs/getting-started/configuration/environment-reference#remote_content_proxy_url).

**Default sidebar apps**, on the same page, can be set per domain or group. Pick the scope under **Applies to** and click **Set apps for this scope**. The scope starts with a copy of Everyone's apps, which you can change. A scope's list replaces Everyone's for its users; scopes without their own list get Everyone's. With several accounts signed in, the rail follows the active account. **Use Everyone's apps** removes the scope's list.

#### Inline sidebar apps

A sidebar app set to open **Inline** shows inside Bulwark, in a frame. Bulwark keeps up to three opened apps loaded while users move between Mail, Calendar and the other pages.

An inline app can show a count on its rail icon. From inside the app, post this message to Bulwark's window, with Bulwark's origin as the target, never `"*"`:

```js
window.parent.postMessage(
  { type: "bulwark:app-badge", version: 1, state: "ok", count: 4, mentions: 1 },
  "https://webmail.example.com"
);
```

- `count` is unread items and `mentions` is what needs the user, both whole numbers from 0 to 99,999.
- With `mentions`, the icon shows the number of mentions, or a dot when there are only unread items. Without `mentions`, it shows `count`.
- `state` can also be `signed-out` (the icon shows "!" and the opened app a line with a link to sign in in a new tab), `offline` (the last count, greyed, with "?") or `unknown` ("?"); `count` may be left out for these. Other states clear the icon.
- Bulwark only accepts the message from the app's own frame and from the origin of the app's address.
- Counts appear once the app has been opened in that tab.

Set `badge: true` on an inline app in `policy.json` when it reports: if its frame says nothing within 15 seconds of loading, the icon shows "?". A signed-out or silent app's frame loads anew when the user comes back to the window, a silent one also every 3 minutes.

A plain click on a link to an inline app of the policy, in a message or from a plugin, opens it in the app's pane at that address. Ctrl, Cmd or Shift and middle clicks still open a tab.

In the desktop app, sign-in pop-ups of an inline app (for example single sign-on with Entra ID) open in a window of the app, so the app is signed in afterwards. Other links from the app still open in the browser.

### Plugins

- Install plugins from the [marketplace](/docs/guides/marketplace) (the official directory unless `EXTENSION_DIRECTORY_URL` points elsewhere) or upload a ZIP. Plugins installed here are for every user.
- Plugins as a whole are off until you turn on **Plugins** under **Plugins for users**.
- Users can also upload plugins for their own account while **Users may upload plugins** is on (the default). With **Require approval** (also the default) each upload stays off until an admin approves it under **Approval requests**.
- Turn an installed plugin on or off, or open it and choose under **For users** who has it: **On for everyone, always**, **On for everyone, users can turn it off**, or **Off until users turn it on**. Turning a plugin off keeps what users stored in it and the accounts they connected for it. **Remove** on a plugin's page deletes those accounts for every user; see [Plugins](/docs/guides/plugins#lifecycle).
- Settings you save on a plugin's page apply to every user.
- Review each plugin's manifest, declared permissions, `frameOrigins`, and `httpOrigins`.
- Configure a plugin under **Settings** on its page. The form comes from the plugin's manifest and looks like the app's own settings: fields in groups, some shown only when another field needs them, lists of domains or addresses as tags, and a message under a field that says what to fix. **Save** refuses while a required field is empty and names it. Secret fields stay on the server and never reach a browser. Running plugins get the change at their next policy refresh, at the latest after 15 minutes. A plugin can add its own admin page under the form.
- Hot-reload and `PLUGIN_DEV_DIR` dev-folder loading for live plugin development (esbuild bundles `src/` on demand).

See [Plugins](/docs/guides/plugins) for the full architecture.

### Themes

- Upload theme ZIP bundles, or install them from the marketplace, for every user. Users can upload their own themes while **Users may upload themes** is on (the default).
- Turn installed themes on or off, or force one on for everyone.
- Set the default theme and colour mode, lock the colour mode, and hide the themes you don't want users to pick under **Offered to users**.
- The sign-in page shows an installed theme that is **Always on for everyone**, or else the installed theme set as **Default theme**, also in a new browser or a private window that never signed in.
- Theme API v2, with a token compiler and a skin slot.

### Audit log

Filter by action, account, outcome and UTC date range. Search for a request's correlation ID to find related entries. Older entries may have no ID. Searches use the redacted details that the console can display.

**Export CSV** and **Export JSON** download all matching rows across pages. Narrow the date range if the result exceeds 5,000 entries or 8 MiB. Bulwark records the export format and which filters were used, leaving the search terms out of the audit entry. The download requires a working audit store. Keep exports private because they can contain account names and client IP addresses.

Every admin action (sign-in, config and policy changes, plugin and theme changes) is recorded. From 1.26, that includes a change to a plugin's settings (`plugin.config`, which names the setting and not its value) and a refused password change (`admin.change-password_failed`). A sign-out Bulwark makes itself gives its reason: `no_longer_admin` when the account lost its admin access, `support_session` when a support session took over the browser's sign-in. **Audit log** shows the time, the action, the admin, its details (old and new values for config changes) and the client IP (after `TRUSTED_PROXY_DEPTH` resolution).

The admin is the mail account that opened the session, as its mail server names it. A session opened with the shared admin password shows as "Admin password", since it names no one; [turn the password off](/docs/guides/admin/signing-in#turning-the-admin-password-off) to have a name on every entry. Entries written in no admin session, such as a refused sign-in, have none.

<img class="theme-light-only" src="/screenshots/light-admin-audit-log.webp" alt="The Audit log in the admin console, listing admin actions with their time, details and client IP" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-audit-log.webp" alt="The Audit log in the admin console, listing admin actions with their time, details and client IP" width="5120" height="2880" />

### OAuth auto-setup

Where the Stalwart server supports it, a dialog validates the origin and issuer URLs and configures the OAuth client end to end, which gets SSO working without hand-editing config. It is under **Authentication**, **OAuth / OpenID Connect**, as **Set up with Stalwart**. Stalwart doesn't let a webmail session manage OAuth clients, so the dialog asks for a Stalwart admin sign-in: a password, an app password or an API key, used for this setup only and not stored.

Run it once even if you don't use SSO. It gives Bulwark's client the access users who sign in with a two-factor code need for their account security settings: Stalwart's `security` and `settings` scopes. **Allow full access** adds the `full` scope, which a Stalwart superuser needs to open this console through [SSO](/docs/guides/admin/signing-in#signing-in-with-sso); leave it off otherwise, since every user's webmail token can then do everything their account can. The setup also turns **Revoke tokens on sign-out** off unless you set it yourself, so Stalwart doesn't ask for consent after every sign-out. On a Stalwart older than 1.0.3 the dialog says the server is too old and changes nothing. Everyone who is signed in then has to sign in again. Turn **Enabled** off afterwards if you don't want the SSO button. See [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart).

On Stalwart 1.0 the setup also registers a client for Bulwark Mobile: `bulwark-mobile`, with the same access, no secret and the redirect URI `org.bulwarkmail.mobile:/auth/callback`. The app signs in through it and can then show the account security settings. Without it the app registers a client of its own, which reaches mail, contacts, calendars and files but not those settings. Don't add the app's redirect URI to the `bulwark-webmail` client instead: that client has a secret the app can't send, so its sign-in fails.

```picture
name: stalwart-sso-setup
alt: The Set up with Stalwart dialog with the webmail address, the issuer URL and the sign-in of a Stalwart admin
width: 472
1 | 87.3 | 17.4 | The address people open the webmail with
2 | 87.3 | 30.6 | Your Stalwart, found by itself
3 | 84.6 | 68.7 | A Stalwart admin, used once and not stored
```

### Usage stats

**Usage stats** (under System) shows the exact JSON the next heartbeat would send, turns heartbeats on or off, sends one now while they are on (**Send now**), changes the collector URL and shows when the last one went out. Setting `BULWARK_TELEMETRY` in the environment, to either value, locks the choice and greys out the toggle; no-third-party mode locks it off. See [Anonymous usage stats](/docs/legal/privacy/telemetry) for the full schema.

## Behind a reverse proxy

If Bulwark sits behind multiple reverse proxies, set `TRUSTED_PROXY_DEPTH` so audit logs and rate-limiting see the real client IP:

```env
TRUSTED_PROXY_DEPTH=2   # CDN -> ingress -> app
```

## Restricting access

The admin console is part of the running Bulwark process, so it cannot be turned off. Restrict it instead:

- Block `/admin` and `/api/admin` at your reverse proxy and only allow your management network. Leave `GET` requests to `/api/admin/branding/`, `/api/admin/plugins/` and `/api/admin/themes/` open: users' browsers load your logos, plugins and themes from there.
- Users' browsers also need your policy. From 1.26, they ask at `/api/policy` when `/api/admin` doesn't answer, so leave that address open. In earlier releases the policy comes only from `/api/admin/policy`: leave `GET` requests to it open too, or the rules you set don't reach your users.
- Use a strong admin password and change it from time to time with **Change password** in the console. Changing `ADMIN_PASSWORD` later has no effect once `admin.json` exists.
- Keep it off the public internet in production. A VPN or an IP allowlist is the right gate.

## Troubleshooting

### "Admin password reset on restart"

You haven't mounted a persistent volume for `ADMIN_CONFIG_DIR` (or `ADMIN_DATA_DIR` on legacy installs), so the password hash file is lost on container recreation. Mount the volume and either rerun the setup wizard or (re)set `ADMIN_PASSWORD`.

### "Settings > Password & sign-in missing"

Account security, API keys and app passwords are user settings, not part of the admin console. They need `STALWART_FEATURES` and the JMAP passthrough (`STALWART_JMAP_PASSTHROUGH_ENABLED`) left on (both are on by default), and [OAuth auto-setup](#oauth-auto-setup) run once.

### "Admin login fails with correct password"

Check that `SESSION_SECRET` hasn't changed since you last signed in (which would invalidate stored sessions) and that the admin data directory is on a writable filesystem. If the answer is "Signing in with the admin password is turned off", see [Turning the admin password off](/docs/guides/admin/signing-in#turning-the-admin-password-off).

### "The account you signed in with has no access to the admin dashboard"

The account signed in to the webmail, but it is not a Stalwart admin, not among the additional admin accounts and in no admin group. For a group, open **Authentication > Admin access** as an admin while that account is signed in to the webmail in the same browser: the line under the group list shows what the provider reports for it. No groups there usually means the scope that carries the claim is missing from **Extra scopes**.
