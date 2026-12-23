---
title: Admin console
description: Manage runtime configuration, sign-in, branding, features and settings for users, plugins and themes in the admin console.
order: 1
edition: full
editionNote: "The admin console is part of Bulwark (not Lite). Lite reads its settings from config.json and policy.json."
---

# Admin console

The admin console runs inside the same process as the user-facing app. It holds the server and sign-in settings, branding, the features and settings users get, the Organisation pages, plugins, themes, the marketplace, updates, usage stats and the audit log. Each page has its own address under `/admin`.

The console is in the language of the webmail in the same browser, and in the browser's language where none was picked (from 1.25). Error messages from the admin API stay in English.

API keys and app passwords are not here. Each user manages their own under **Settings > Security**; see [Account security](/docs/guides/account-security).

<div class="bw-note"><b>Note.</b> Bulwark Lite has no admin console and no setup wizard. Its configuration is a <code>config.json</code> file next to <code>index.html</code>, and an optional <code>policy.json</code> for the settings policy. See <a href="/docs/deployment/static">static hosting</a>.</div>

## First-time setup

The web setup wizard runs on first launch and sets the initial admin password along with JMAP, OAuth, branding, and the session secret. Point a browser at the running container and follow the steps; nothing needs to be in `.env.local` beforehand.

`ADMIN_PASSWORD` in the environment is a bootstrap value for env-driven deployments: it is read only while `admin.json` does not exist yet, then hashed and written there. Once a password exists, change it from the admin console.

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

Without a persistent volume a restart loses `admin.json` and `config.json`. Bulwark then takes the password from `ADMIN_PASSWORD` again. Without that variable there is no admin password, and only a Stalwart administrator can get in, through `STALWART_ADMIN_ACCESS=auto` (see below). If `JMAP_SERVER_URL` isn't set either, the setup wizard runs again with a new token in the logs. Losing the state dir also loses a session secret Bulwark generated, which signs everyone out.

## Signing in

The admin console lives at `/admin` (below the base path if you set one). It uses a separate session from the user app, so you can be signed in as both a regular user and an admin in the same browser.

What a Stalwart administrator account is worth here is configurable, under **Authentication** in the admin console or with `STALWART_ADMIN_ACCESS`:

| Value | Effect |
| --- | --- |
| `auto` (default) | Stalwart admins see the admin shield in the app and are signed into `/admin` without the Bulwark admin password |
| `password` | Stalwart admins see the shield but must enter the Bulwark admin password like everyone else |
| `off` | Stalwart admin status is ignored; `/admin` is reachable only through `/admin/login` with the admin password |

`password` and `off` need an admin password to exist, from the wizard or `ADMIN_PASSWORD`, or the admin console would have no way in.

**Additional admin accounts**, under **Authentication > Admin access**, lists mail accounts that get the same access as Stalwart admin accounts without an admin role in Stalwart, and follow the setting above. Each entry is tied to one configured mail server. The account has to match the name the mail server reports for the signed-in user; upper and lower case of ASCII letters count as the same. The list can only be set in the admin console, not in the environment.

Taking admin access away also ends a session that is already open. From the release after 1.25.1, a change to these settings counts at once, and a change at the mail server or identity provider within about a minute. When neither of those answers, nobody is signed out.

### Signing in with SSO

When OAuth sign-in is on and the setting above is `auto`, the admin sign-in page at `/admin/login` has a **Sign in with SSO** button. It signs you in to the webmail through your identity provider and brings you back to the admin page you asked for. The console then opens for that account if it is a Stalwart admin, one of the additional admin accounts or a member of an admin group. An account that is none of these lands back on the sign-in page, which says so.

The admin session is tied to that webmail sign-in: signing the account out of the webmail ends it.

### Admin groups

**Admin groups**, under **Authentication > Admin access**, lists groups at your identity provider whose members get the same access as Stalwart admin accounts. Admins are then kept where you keep your users: from the release after 1.25.1, someone you take out of the group loses the console within about a minute, an open session included.

- Membership is read from the provider's userinfo endpoint, asked with the token of the user's own webmail sign-in. It applies to accounts that sign in with SSO; a password sign-in has no provider token to ask with.
- The provider has to put the groups into its userinfo answer. Most need a scope for that, often `groups`: add it under **Extra scopes** (`OAUTH_EXTRA_SCOPES`), then sign in again.
- Enter each group as the provider reports it. Names are compared as written, so `Admins` and `admins` are two groups, and Keycloak's full group paths start with a slash (`/mail-admins`).
- The claim is `groups` unless you set **Group claim** (`ADMIN_GROUPS_CLAIM`). A dot reaches into a nested claim, such as `realm_access.roles` for Keycloak's realm roles.
- Groups count for the configured mail server (`JMAP_SERVER_URL`) and for listed servers marked with admin access, the same servers whose Stalwart admins count.
- Under the list, the console shows which groups your provider reports for the account you are signed in to the webmail with. Check there that the claim arrives before you rely on it.

Stalwart's own sign-in reports no groups, so admin groups need an outside identity provider such as authentik, Keycloak, Authelia or Pocket ID. With Stalwart as the provider, use the additional admin accounts. Providers set up to sign their userinfo answers (a JWT instead of JSON) are not supported.

In the environment the list is `ADMIN_GROUPS`, a JSON list: `ADMIN_GROUPS=["mail-admins"]`.

### Turning the admin password off

The admin password is shared, so a session it opens names no one. Once your admins sign in with their mail accounts, turn **Admin password sign-in** off under **Authentication > Admin access** (`ADMIN_PASSWORD_LOGIN=false`). The password then opens nothing, the sign-in page drops its field, and the sessions the password opened end at once.

The console only lets you do this when mail accounts can open it:

- **Stalwart admin accounts** is set to Automatic, and custom JMAP endpoints are off.
- You are signed in to the console with your mail account, not with the password. That shows the other way in works before this one closes.

While the password is off, those two settings can't be changed back either.

If you lock yourself out, for example because the last admin account left, set `ADMIN_PASSWORD_LOGIN=true` in the environment and restart. For this one setting the environment wins over the console, so the password works again.

Admin sessions are protected with:

- Strict session secret length validation
- Configurable TTL via `ADMIN_SESSION_TTL`
- Configurable trusted-proxy depth via `TRUSTED_PROXY_DEPTH` for accurate client IP attribution
- All admin actions are written to the audit log

### Delegate audit and session access

Set `ADMIN_DELEGATION=true` on each full-server replica. Use automatic administrator sign-in and a configured mail server trusted for administration. Under **Authentication > Delegated administration**, choose the sign-in server and enter the JMAP username or an exact group name from the identity provider's group claim. Choose an optional expiry in local time. Check the permissions in the confirmation before saving.

To limit an assignment to specific hours, choose **Report only** or **Enforce schedule** under **Conditional access**. Select the days and enter start and end times in UTC. Use **Simulate sign-in time** to check a proposed time before saving. The preview checks the schedule and any expiry entered on the form. The server checks group membership, expiry and other grants during sign-in.

The start is inclusive and the end exclusive. Use 00:00 and **End at midnight** for a full day. A Monday shift from 22:00 to 02:00 ends Tuesday at 02:00 UTC. Times stay fixed when local daylight saving changes. Synchronize server clocks across replicas. An enforced schedule ends a delegated session at the earliest applicable cutoff. Sign in again to use any remaining grants. Other assignments and full administrator access still apply. Keep a working full administrator login for recovery.

Report-only schedules allow the assignment. When a sign-in attempt falls outside scheduled hours, look for `admin.access_window` in the audit log. A successful sign-in can still exclude individual assignments. The log distinguishes full refusals, partial access and report-only decisions. For each category, Bulwark records the first decision per verified server account and client IP in 15 minutes, up to ten addresses per account in that interval. The entry counts assignments excluded by enforcement and those that would be excluded in report-only mode. These controls cover delegated dashboard access only. They do not restrict mailbox access or enforce provider authentication requirements.

For automation, add `"window":{"mode":"report","days":[1,2,3,4,5],"start":540,"end":1020}` to an assignment in `PUT /api/admin/v1/delegation` to evaluate weekdays from 09:00 to 17:00 UTC. Use `?dryRun=true` to validate the payload. Omit the field for unrestricted hours. Upgrade every replica before saving scheduled grants. Older versions ignore schedules.

**The permissions apply to the entire installation.** The sign-in server identifies the account. It does not filter the events or sessions the administrator can see. Use this only for people allowed to work across all domains.

| Role | Access |
|---|---|
| Read-only auditor | View and search audit entries |
| Helpdesk administrator | View dashboard sessions and end other delegated sessions |
| Security administrator | View audit entries and dashboard sessions, and end other delegated sessions |

Session access requires `ADMIN_SESSION_INVENTORY=true`. Full administrator sessions are protected from delegated sign-out. The inventory labels delegated sessions. The audit log records the public reference, available account name and sign-in route of each session ended. Assignment changes record counts instead of listing the entire configuration. Use the access report for individual grants.

When a delegated session expires, choose **Sign in again** to check the current permissions. If a sign-in server is removed, restore it or use **Remove marked assignments** to clean up its stale grants before saving other changes.

Create a custom role to allow audit exports, or to grant view-only session access. Open **Manage custom roles** to update a named role. Review the assignment count and new permissions before saving. Remove all its assignments before deleting it. To make a separate role, select **Create a custom role** and copy permissions from the role selected in the assignment form. Multiple assignments add up.

Existing administrators keep full access. A limited assignment cannot reduce rights from a Stalwart superuser account, the full administrator lists or the shared administrator password. Use a separate account to check limited access. Keep a working full administrator login for recovery.

Full administrators can open **Review delegated access** and choose **Retain** or **Revoke** for up to 50 assignments. Skipped grants stay unchanged. Provide a reason, preview the selected accounts and permissions, then confirm. Retaining a temporary grant keeps the original deadline. Removing a grant leaves other direct and group grants intact. Every saved review ends delegated dashboard sessions, even when all decisions are to retain access.

Bulwark saves the last 20 reviews with the assignments in `delegation.json`. Back up this document with your administrator configuration. It includes the reviewer, reason, decision time and original assignments. Password sign-in records the sign-in method without a personal name. Use named sign-ins for individual accountability. Avoid confidential details in the reason. The audit log records the review ID and counts. Finish upgrading all replicas before using reviews. Older versions can discard review history when writing assignments.

The API requires the current version and assignment IDs from `GET /api/admin/v1/delegation`. Preview a batch with `POST /api/admin/v1/access-reviews` and a JSON body such as the following, replacing the version and ID with the actual values.

```json
{
  "version": "version-from-the-dashboard",
  "reason": "The project ended",
  "decisions": [{ "id": "project-auditor", "decision": "revoke" }]
}
```

Check the preview, then repeat the same request with the returned `id` in the additional `confirm` field. A changed assignment version requires a fresh review. Repeating an applied request returns its recorded decision while the review remains in history.

Open **Delegated access report** to review configured grants by sign-in server, account or provider group, role, permissions and expiration. Filter to unexpired assignments with a deadline to check temporary access before renewal. Each page contains up to 50 assignments. CSV and JSON downloads include every matching assignment at the time of export. A new request reads the current configuration, so the results can change between pages.

Full administrators can view and export this report. For a reviewer, create a custom role with **View delegated access report** (`roles.view`). Add **Export delegated access report** (`roles.export`) only if the reviewer needs files. Views and downloads require a successful audit write. Treat exported account and group names as personal data.

For example, `GET /api/admin/v1/reports/delegation?state=temporary&format=json` returns the unexpired temporary assignments. A configured grant may reference a disabled feature. The report excludes full administrators and does not expand group memberships or determine whether a person can currently sign in. Use it as one source of access review evidence alongside the identity provider and mail server records.

Delegated administrators can expand **Your permissions across this installation** to see what their current sign-in allows. `GET /api/admin/v1/access` returns the current session’s permissions, installation scope and expiration in Unix seconds. A full administrator sees `fullAccess: true` and the wildcard `*`. The endpoint accepts no account or group overrides.

Saving assignments invalidates delegated sessions on their next request. They expire after at most five minutes or at an earlier assignment deadline. Provider group membership is checked at sign-in and may be cached for one minute. For urgent removal, remove the assignment in Bulwark as well.

The full administrator can read `GET /api/admin/v1/delegation` and submit the returned `policy` and `version` fields with `PUT`. Use `?dryRun=true` to validate without saving. A 409 means the policy changed. Read the new version before retrying. These endpoints require a same-origin dashboard session. Access assignments are stored in `delegation.json` in the admin configuration store. Include this file in backups. Restore matching configuration across replicas and review grants after a restore.

### Administration API

The [OpenAPI document](/admin-v1.openapi.json) describes the delegation, audit and session endpoints. The server uses the same permissions as the dashboard. A script that sends a `POST` with an `Origin` header has to send `Content-Type: application/json` too. Node's own `fetch` needs the type set. These examples run in a signed-in administrator's browser on the Bulwark origin. Keep the cookie in the browser.

```js
const base = '/api/admin/v1'
const response = await fetch(base + '/delegation')
if (!response.ok) throw new Error('Sign in as a full administrator')
const { enabled, version, policy, servers } = await response.json()
if (!enabled || !servers.length) throw new Error('Check delegation and trusted servers')
policy.assignments.push({
  id: crypto.randomUUID(), kind: 'account', issuer: servers[0],
  principal: 'auditor@example.org', role: 'auditor', scope: {},
  expires: Math.floor(Date.now() / 1000) + 3600
})
const preview = await fetch(base + '/delegation?dryRun=true', {
  method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ version, policy })
})
console.log(await preview.json())
```

The example validates a one-hour assignment without changing access. Check the server and account before saving. For reports, use `GET /api/admin/v1/audit?from=2026-03-01&to=2026-03-31&format=csv`. For active dashboard sessions, use `GET /api/admin/v1/sessions?offset=0`. Advance the offset by 50 for the next page. There is no service-account authentication for these endpoints yet.

### Sign out other administrators

Set `ADMIN_SESSION_INVENTORY=true` on every Bulwark server and restart them. Open **Organisation > Devices > Administrator sessions**. New sessions appear at sign-in. Older sessions appear when they next use the dashboard. Refresh the list before making a selection.

Select up to 50 sessions on the page, choose **Sign out of admin** and check the accounts and session references before confirming. The panel lists the sessions it ended. To close your current session, use the account menu. The audit log records the references of the sessions you ended.

This ends access through those Bulwark dashboard sessions on the next request. Mail and identity provider sessions stay open. Automatic sign-in can open a new dashboard session while the account still has admin rights. Remove those rights at their source if you need to prevent another sign-in.

The list shows the account when known, how it got access, browser and platform hints, sign-in time, last dashboard activity and expiry. Browsers supply the hints themselves. Activity updates at most once a minute. Bulwark drops expired rows on the next inventory write. Protect backups of admin state as you would the live data.

## Sections

<img class="theme-light-only" src="/screenshots/light-admin-sidebar.webp" alt="The admin console's sidebar with the state of each page next to its name, and the Server page open" width="2560" height="1440" />
<img class="theme-dark-only" src="/screenshots/dark-admin-sidebar.webp" alt="The admin console's sidebar with the state of each page next to its name, and the Server page open" width="2560" height="1440" />

The sidebar starts with Server, Authentication and Branding. Under **Users** are Features and settings, Domains and groups, Signatures, Templates, Security, Sharing, Classification, Proofreading, Team mailboxes, Calendars, Notices and Devices; under **Extensions**, Plugins, Themes and Marketplace; under **System**, Updates, Licence, Usage stats, Monitoring and Audit log.

### What needs attention

Each sidebar entry shows the state of its page: the JMAP server's host or **Not set**, the sign-in method, how many plugins and themes are installed and how many plugins wait for approval, whether an update is available, the licence and whether usage stats are on. Warnings are amber.

`/admin` opens the first page that needs you, which says why under its title: Server when no JMAP server is set, Authentication when the session secret is missing or `ADMIN_PASSWORD` is still in the environment, Licence when the licence runs out or has more users than it covers, then Plugins when users wait for an approval and Updates for a security update. With nothing to do it opens Server. On a phone, `/admin` lists the pages with their states.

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

Order of precedence: **admin config > env var > legacy build-time fallback > built-in default**. A value saved here wins over the same key in `.env.local`; the admin console shows where each value currently comes from (admin, environment, or default). Changes from the admin console take effect on the next user session without a restart.

#### Fonts

List font files on this site that themes can use under **Branding > Fonts** (from the release after 1.22.2), or with [`THEME_FONTS`](/docs/getting-started/configuration/environment-reference#branding-fonts) as a JSON list of `{ family, src, weight?, style?, unicodeRange? }`. Each src is a path on this site ending in .woff2, .woff, .ttf or .otf. A theme names the family, for example in `--font-sans`. A variable font takes a weight range like `100 900`. Fonts apply to every domain.

### Features and settings

Which features users get, the push relays they may pick (from your list, rather than typed as a free URL), the default sidebar apps every user gets in addition to the ones they pin themselves, and the settings to lock, hide or preset. These are stored in `policy.json`, not `config.json`. The Organisation pages add per-domain and per-group settings; see [Organisation settings](/docs/guides/organisation).

<img class="theme-light-only" src="/screenshots/light-admin-policy.webp" alt="The Features and settings page in the admin console, with some features switched off and settings locked to a value" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-policy.webp" alt="The Features and settings page in the admin console, with some features switched off and settings locked to a value" width="5120" height="2880" />

**Recipient directory**, on the same page, narrows the server accounts people see in the contacts directory, recipient suggestions, sharing, delegation, free/busy and plugins' directory lookups:

- **Own domains only:** shows only accounts in the domains of the signed-in account's addresses, aliases included. Accounts whose name isn't an address are left out.
- **Hidden accounts:** account names (the part before the @), separated by commas, hidden in every domain, such as `noreply`.

In `policy.json` they are `directorySameDomainOnly` and `directoryHiddenLocalparts`. Both change what Bulwark shows, not what Stalwart answers. With directory queries on, any signed-in user can still list all accounts through Stalwart's API.

**Remote pictures through this server**, under the features on the same page (from the release after 1.21.3, off by default): when a user loads remote content, Bulwark fetches the pictures on the server and serves them from its own address, so senders see the server instead of the reader's IP address and browser. They still see that a mail was opened, and when. Users still decide whether remote content loads. Only pictures come through (PNG, JPEG, GIF, WebP, AVIF, BMP, ICO, up to 10 MB each). Remote fonts, video, audio and SVG pictures stay off, and so do pictures in attached messages and HTML files. It needs `SESSION_SECRET`, fetches nothing while [third-party traffic](/docs/guides/organisation/third-party-traffic) is off, and isn't in Bulwark Lite. In `policy.json` it is `remoteContentProxyEnabled` under `features`. To have a proxy of your own fetch the pictures, set [`REMOTE_CONTENT_PROXY_URL`](/docs/getting-started/configuration/environment-reference#remote_content_proxy_url).

**Default sidebar apps**, on the same page, can be set per domain or group. Pick the scope under **Applies to** and click **Set apps for this scope**. The scope starts with a copy of Everyone's apps, which you can change. A scope's list replaces Everyone's for its users; scopes without their own list get Everyone's. With several accounts signed in, the rail follows the active account. **Use Everyone's apps** removes the scope's list.

#### Inline sidebar apps

A sidebar app set to open **Inline** shows inside Bulwark, in a frame. From the release after 1.21.3, Bulwark keeps up to three opened apps loaded while users move between Mail, Calendar and the other pages.

An inline app can show a count on its rail icon. From inside the app, post this message to Bulwark's window, with Bulwark's origin as the target, never `"*"`:

```js
window.parent.postMessage(
  { type: "bulwark:app-badge", version: 1, state: "ok", count: 4, mentions: 1 },
  "https://mail.example.com"
);
```

- `count` is unread items and `mentions` is what needs the user, both whole numbers from 0 to 99,999.
- With `mentions`, the icon shows the number of mentions, or a dot when there are only unread items. Without `mentions`, it shows `count`.
- From the release after 1.22.1, `state` can also be `signed-out` (the icon shows "!" and the opened app a line with a link to sign in in a new tab), `offline` (the last count, greyed, with "?") or `unknown` ("?"); `count` may be left out for these. Other states clear the icon.
- Bulwark only accepts the message from the app's own frame and from the origin of the app's address.
- Counts appear once the app has been opened in that tab.

Set `badge: true` on an inline app in `policy.json` when it reports: if its frame says nothing within 15 seconds of loading, the icon shows "?". A signed-out or silent app's frame loads anew when the user comes back to the window, a silent one also every 3 minutes.

A plain click on a link to an inline app of the policy, in a message or from a plugin, opens it in the app's pane at that address. Ctrl, Cmd or Shift and middle clicks still open a tab.

In the desktop app, sign-in pop-ups of an inline app (for example single sign-on with Entra ID) open in a window of the app, so the app is signed in afterwards. Other links from the app still open in the browser.

### Plugins

<img class="theme-light-only" src="/screenshots/light-admin-plugins.webp" alt="The Plugins section of the admin console" width="2560" height="1440" />
<img class="theme-dark-only" src="/screenshots/dark-admin-plugins.webp" alt="The Plugins section of the admin console" width="2560" height="1440" />

- Install plugins from the [marketplace](/docs/guides/marketplace) (the official directory unless `EXTENSION_DIRECTORY_URL` points elsewhere) or upload a ZIP. Plugins installed here are for every user.
- Plugins as a whole are off until you turn on **Plugins** under **Plugin policy**.
- Users can also upload plugins for their own account while **Users may upload plugins** is on (the default). With **Require approval** (also the default) each upload stays off until an admin approves it under **Approval requests**.
- Turn an installed plugin on or off, or open it and turn on **Force on for everyone** so users can't turn it off. Turning a plugin off keeps what users stored in it and the accounts they connected for it. **Remove** on a plugin's page deletes those accounts for every user; see [Plugins](/docs/guides/plugins#lifecycle).
- Settings you save on a plugin's page apply to every user.
- Review each plugin's manifest, declared permissions, `frameOrigins`, and `httpOrigins`.
- Configure a plugin under **Settings** on its page. The form comes from the plugin's manifest and looks like the app's own settings: fields in groups, some shown only when another field needs them, lists of domains or addresses as tags, and a message under a field that says what to fix. **Save** refuses while a required field is empty and names it. Secret fields stay on the server and never reach a browser. Running plugins get the change at their next policy refresh, at the latest after 15 minutes. A plugin can add its own admin page under the form.
- Hot-reload and `PLUGIN_DEV_DIR` dev-folder loading for live plugin development (esbuild bundles `src/` on demand).

See [Plugins](/docs/guides/plugins) for the full architecture.

### Themes

- Upload theme ZIP bundles, or install them from the marketplace, for every user. Users can upload their own themes while **Users may upload themes** is on (the default).
- Turn installed themes on or off, or force one on for everyone.
- Set the default theme and colour mode, lock the colour mode, and hide the themes you don't want users to pick under **Offered to users**.
- The sign-in page shows an installed theme that is **Always on for everyone**, or else the installed theme set as **Default theme**, also in a new browser or a private window that never signed in (from the release after 1.21.3).
- Theme API v2, with a token compiler and a skin slot.

### Audit log

Filter by action, account, outcome and UTC date range. Search for a request's correlation ID to find related entries. Older entries may have no ID. Searches use the redacted details that the console can display.

**Export CSV** and **Export JSON** download all matching rows across pages. Narrow the date range if the result exceeds 5,000 entries or 8 MiB. Bulwark records the export format and which filters were used, leaving the search terms out of the audit entry. The download requires a working audit store. Keep exports private because they can contain account names and client IP addresses.

Every admin action (sign-in, config and policy changes, plugin and theme changes) is recorded. From the release after 1.25.1, that includes a change to a plugin's settings (`plugin.config`, which names the setting and not its value) and a refused password change (`admin.change-password_failed`). A sign-out Bulwark makes itself gives its reason: `no_longer_admin` when the account lost its admin access, `support_session` when a support session took over the browser's sign-in. **Audit log** shows the time, the action, the admin, its details (old and new values for config changes) and the client IP (after `TRUSTED_PROXY_DEPTH` resolution).

The admin is the mail account that opened the session, as its mail server names it. A session opened with the shared admin password shows as "Admin password", since it names no one; [turn the password off](#turning-the-admin-password-off) to have a name on every entry. Entries written in no admin session, such as a refused sign-in, have none.

<img class="theme-light-only" src="/screenshots/light-admin-audit-log.webp" alt="The Audit log in the admin console, listing admin actions with their time, details and client IP" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-audit-log.webp" alt="The Audit log in the admin console, listing admin actions with their time, details and client IP" width="5120" height="2880" />

### OAuth auto-setup

Where the Stalwart server supports it, a dialog validates the origin and issuer URLs and configures the OAuth client end to end, which gets SSO working without hand-editing config. It is under **Authentication**, **OAuth / OpenID Connect**, as **Set up with Stalwart**. Stalwart doesn't let a webmail session manage OAuth clients, so the dialog asks for a Stalwart admin sign-in: a password, an app password or an API key, used for this setup only and not stored.

Run it once even if you don't use SSO. It gives Bulwark's client the access users who sign in with a two-factor code need for their account security settings: Stalwart's `security` and `settings` scopes. **Allow full access** adds the `full` scope, which a Stalwart superuser needs to open this console through [SSO](#signing-in-with-sso); leave it off otherwise, since every user's webmail token can then do everything their account can. The setup also turns **Revoke tokens on sign-out** off unless you set it yourself, so Stalwart doesn't ask for consent after every sign-out. On a Stalwart older than 1.0.3 the dialog says the server is too old and changes nothing. Everyone who is signed in then has to sign in again. Turn **Enabled** off afterwards if you don't want the SSO button. See [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart).

On Stalwart 1.0 the setup also registers a client for Bulwark Mobile: `bulwark-mobile`, with the same access, no secret and the redirect URI `org.bulwarkmail.mobile:/auth/callback`. The app signs in through it and can then show the account security settings. Without it the app registers a client of its own, which reaches mail, contacts, calendars and files but not those settings. Don't add the app's redirect URI to the `bulwark-webmail` client instead: that client has a secret the app can't send, so its sign-in fails.

### Usage stats

**Usage stats** (under System) shows the exact JSON the next heartbeat would send, turns heartbeats on or off, sends one now while they are on (**Send now**), changes the collector URL and shows when the last one went out. Setting `BULWARK_TELEMETRY` in the environment, to either value, locks the choice and greys out the toggle; no-third-party mode locks it off. See [Anonymous usage stats](/docs/features/telemetry) for the full schema.

## Behind a reverse proxy

If Bulwark sits behind multiple reverse proxies, set `TRUSTED_PROXY_DEPTH` so audit logs and rate-limiting see the real client IP:

```env
TRUSTED_PROXY_DEPTH=2   # CDN -> ingress -> app
```

## Restricting access

The admin console is part of the running Bulwark process, so it cannot be turned off. Restrict it instead:

- Block `/admin` and `/api/admin` at your reverse proxy and only allow your management network. Leave `GET` requests to `/api/admin/branding/`, `/api/admin/plugins/` and `/api/admin/themes/` open: users' browsers load your logos, plugins and themes from there.
- Users' browsers also need your policy. From the release after 1.25.1, they ask at `/api/policy` when `/api/admin` doesn't answer, so leave that address open. In earlier releases the policy comes only from `/api/admin/policy`: leave `GET` requests to it open too, or the rules you set don't reach your users.
- Use a strong admin password and change it from time to time with **Change password** in the console. Changing `ADMIN_PASSWORD` later has no effect once `admin.json` exists.
- Keep it off the public internet in production. A VPN or an IP allowlist is the right gate.

## Troubleshooting

### "Admin password reset on restart"

You haven't mounted a persistent volume for `ADMIN_CONFIG_DIR` (or `ADMIN_DATA_DIR` on legacy installs), so the password hash file is lost on container recreation. Mount the volume and either rerun the setup wizard or (re)set `ADMIN_PASSWORD`.

### "Settings > Security missing"

Account security, API keys and app passwords are user settings, not part of the admin console. They need `STALWART_FEATURES` and the JMAP passthrough (`STALWART_JMAP_PASSTHROUGH_ENABLED`) left on (both are on by default), and [OAuth auto-setup](#oauth-auto-setup) run once.

### "Admin login fails with correct password"

Check that `SESSION_SECRET` hasn't changed since you last signed in (which would invalidate stored sessions) and that the admin data directory is on a writable filesystem. If the answer is "Signing in with the admin password is turned off", see [Turning the admin password off](#turning-the-admin-password-off).

### "The account you signed in with has no access to the admin dashboard"

The account signed in to the webmail, but it is not a Stalwart admin, not among the additional admin accounts and in no admin group. For a group, open **Authentication > Admin access** as an admin while that account is signed in to the webmail in the same browser: the line under the group list shows what the provider reports for it. No groups there usually means the scope that carries the claim is missing from **Extra scopes**.

## Next step

For the settings an organisation makes for its users, such as signatures, external mail and sign-out times, go on to [Organisation settings](/docs/guides/organisation).
