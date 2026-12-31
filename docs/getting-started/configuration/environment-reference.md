---
title: Environment reference
description: Every environment variable Bulwark reads, with defaults and when to set it.
edition: full
editionNote: "These variables configure Bulwark (not Lite). Lite reads config.json; see Bulwark Lite."
---

# Environment reference

Every environment variable the Bulwark server reads in this release: the ones in `.env.example`, and the ones the code reads without advertising them there. Order and grouping follow the code's config map (`lib/admin/types.ts`) rather than the example file. Variables that only the test and build tooling read are listed at the end.

Most settings take effect at runtime. Next.js builds `NEXT_PUBLIC_BASE_PATH`, `NEXT_PUBLIC_LOCALE_PREFIX`, `NEXT_PUBLIC_DEFAULT_LOCALE` and `NEXT_PUBLIC_PUSH_RELAY_URL` into the app. Docker accepts the first three as build arguments. To offer another push relay, add it under **Features and settings > Push relays** in the admin console.

If you build images for several platforms, use the same `BULWARK_BUILD_SEED` for all of them. See [Build and platform variables](#build-and-platform-variables).

Bulwark normally checks the saved settings in `ADMIN_CONFIG_DIR/config.json` first, then the environment, then the defaults. Some environment settings take priority over a saved choice.

- `SESSION_SECRET` or `SESSION_SECRET_FILE` supplies the session secret even if the wizard saved one.
- `ADMIN_PASSWORD_LOGIN=true` turns admin password sign-in back on.
- `NO_THIRD_PARTY_TRAFFIC=true` keeps third-party traffic off.
- `BULWARK_LICENSE_SYNC=off` keeps licence sync off.
- Setting `BULWARK_TELEMETRY` locks the telemetry switch to that choice.

From 1.26.1, on/off settings accept `true`, `1`, `yes`, `on` and `false`, `0`, `no`, `off`, also in quotes or followed by a comment. Earlier versions required exactly `true` for most switches. Check your settings before updating. With OAuth enabled, `OAUTH_ONLY=1` now hides the password form. Turn on **Password fallback** to offer **Sign in with a password**. `ADMIN_CONFIG_READONLY=yes` prevents saving changes in the admin console.

`COOKIE_SECURE` still requires exactly `true` and `SHARED_STORE_EXPORT` requires exactly `1`. The startup log shows how Bulwark reads values other than `true` and `false`. These rules don't apply to `NEXT_PUBLIC_*` build variables.

<div class="bw-note"><b>Note.</b> None of this applies to Bulwark Lite, which has no server to read an environment. Lite is configured by the <code>LITE_*</code> build inputs and the shipped <code>config.json</code>; both are on the <a href="/docs/deployment/static">static hosting</a> page.</div>

> **First-launch tip**
> Most new installs don't need to set environment variables by hand. On a fresh install with demo mode off, leave `JMAP_SERVER_URL` unset and the [web setup wizard](/docs/getting-started/installation#the-setup-wizard) writes the settings to `ADMIN_CONFIG_DIR`. Use env vars when you want env-driven, immutable, or read-only configuration.

## Server listen address

### `HOSTNAME`

- **Purpose:** sets the address the server binds to.
- **Required:** no.
- **Default:** `0.0.0.0`
- **When to set it:** set to `::` to listen on IPv6 (dual-stack), or to a specific interface address to restrict access.

### `PORT`

- **Purpose:** sets the port the server listens on.
- **Required:** no.
- **Default:** `3000`

## Core settings

### `APP_NAME`

- **Purpose:** sets the application name displayed in the UI, browser tab title, and PWA manifest.
- **Required:** no.
- **Default:** `Webmail` (built-in fallback when not set).
- **When to set it:** set this to show your own name instead of `Webmail`.

### `APP_SHORT_NAME`

- **Purpose:** short name for the app, used where space is limited (home screen label on mobile, PWA install prompt).
- **Required:** no.
- **Default:** falls back to `APP_NAME` if not set.

### `APP_DESCRIPTION`

- **Purpose:** description shown in the PWA manifest (displayed by the OS during install).
- **Required:** no.
- **Default:** generic Bulwark description.

### `JMAP_SERVER_URL`

- **Purpose:** points Bulwark to your JMAP-compatible mail server. Setting this also disables the first-launch setup wizard.
- **Required:** to skip the wizard on a fresh install, supply a nonblank `JMAP_SERVER_URL`. `JMAP_SERVERS`, `ALLOW_CUSTOM_JMAP_ENDPOINT` and the legacy `NEXT_PUBLIC_JMAP_SERVER_URL` alone won't skip it. The wizard also stays off in demo mode and after setup is complete.
- **Example:** `https://mail.example.com`
- **When to set it:** for env-driven deployments. A server URL already saved by the wizard or the admin console takes priority over this variable. For several servers, see `JMAP_SERVERS` below.

### `JMAP_INTERNAL_SERVER_URL` _(from 1.22)_

- **Purpose:** where Bulwark's server reaches the JMAP server when the public URL doesn't work from inside its network, for example a container name. Browsers keep using `JMAP_SERVER_URL`. Bulwark's own requests to the public URL, or below it, go to this address instead. OIDC discovery still uses the public URL.
- **Required:** no.
- **Default:** empty, which uses `JMAP_SERVER_URL`.
- **Example:** `http://stalwart:8080`
- **When to set it:** in Docker or Kubernetes, when the container can't reach the public name (no NAT hairpin, a firewall or CDN in front). In the admin console it is **Internal JMAP server URL**. For an entry of `JMAP_SERVERS`, set `internalUrl` on the entry. The setup wizard tests this address when it is set, and names it when it is wrong.

### `LEGACY_PROXY_URL` _(from 1.26)_

- **Purpose:** where Bulwark's server reaches the [Legacy Proxy](/docs/imap-proxy) for a mail server with IMAP. With this and `LEGACY_PROXY_TOKEN_FILE` set, the setup wizard and the admin console manage the proxy's mail servers.
- **Required:** no.
- **Example:** `http://legacy-proxy:8080`
- **Needs:** Legacy Proxy 1.2.0 or newer.

### `LEGACY_PROXY_TOKEN_FILE` _(from 1.26)_

- **Purpose:** the file with the token of the proxy's [admin API](/docs/imap-proxy/admin-api), on a volume both containers mount (`ADMIN_API_TOKEN_FILE` in the proxy). Bulwark reads it at each use.
- **Required:** with `LEGACY_PROXY_URL`.
- **Example:** `/run/legacy-proxy/token`
- **Keep it private:** the token is worth as much as the proxy's admin password. Mount the volume nowhere else.

### `ALLOW_CUSTOM_JMAP_ENDPOINT`

- **Purpose:** shows a "JMAP Server" field on the login form so users can connect to any JMAP-compatible server. From 1.26.1, people signed in only at a server you didn't configure don't get your plugins, themes, company calendars, organisation settings or translation. Add the server to `JMAP_SERVERS` to give them.
- **Required:** no.
- **Default:** `false`
- **CORS note:** external JMAP servers must include the webmail origin in their `Access-Control-Allow-Origin` response header, or browser requests will be blocked.
- **When to set it:** set to `true` for multi-tenant deployments or testing setups where users connect to different servers.

### `JMAP_SERVERS`

- **Purpose:** offers a fixed list of JMAP servers on the login form instead of a free-text field.
- **Required:** no.
- **Default:** empty.
- **Format:** a JSON array. Each entry needs a unique `id` and an HTTP or HTTPS `url`. Use 1 to 64 ASCII letters, digits, underscores or hyphens for the ID. Start with a letter or digit. Bulwark skips invalid entries and repeated IDs. The optional `label` defaults to `id`.
- **Other fields:** `domains` lists the email domains served. Each entry can have its own `oauth` block ([its fields](/docs/deployment/hosting-providers)), `internalUrl` (see `JMAP_INTERNAL_SERVER_URL`) and `extraAccountOnly: true` for a server users can only add as an extra account (see `LOGIN_GRANT_SECRET`).
- **Example:** `[{"id":"eu","label":"Europe","url":"https://eu.example.com","domains":["example.com"]},{"id":"us","label":"US","url":"https://us.example.com"}]`
- **When to set it:** when accounts are on several servers. For a fresh install without the wizard, set `JMAP_SERVER_URL` too.

### `JMAP_SERVER_AUTO_PICK_BY_DOMAIN`

- **Purpose:** picks the server from `JMAP_SERVERS` whose `domains` list contains the domain of the address the user types.
- **Required:** no.
- **Default:** `false`
- **When to set it:** with `JMAP_SERVERS`, when every account's domain maps to exactly one server.

## Stalwart integration

### `STALWART_FEATURES`

- **Purpose:** shows the Stalwart-only parts of the app: the Password & sign-in page in settings (password, two-factor, app passwords, API keys) and deleted-mail recovery. Off also closes the Stalwart JMAP passthrough. Sieve filters, the vacation responder and the admin console don't depend on it.
- **Required:** no.
- **Default:** `true` unless explicitly set to `false`.
- **When to set it:** set `STALWART_FEATURES=false` if you are using Bulwark with a non-Stalwart JMAP server and want to hide features that depend on Stalwart-specific JMAP `x:` methods.

### `STALWART_JMAP_PASSTHROUGH_ENABLED`

- **Purpose:** server-side switch for the credential-bearing passthrough route that Stalwart-specific features use to reach the mail server through Bulwark.
- **Required:** no.
- **Default:** `true`
- **When to set it:** set to `false` to keep the Stalwart interface and turn off the passthrough. The route requires both this setting and `STALWART_FEATURES`. If either is off, it returns 404.

### `STALWART_VERSION`

- **Purpose:** the Stalwart version the anonymous telemetry heartbeat reports as `stalwart_version`. Bulwark also checks this version for [`STALWART_FREE_BUSY_SHARING`](#stalwart_free_busy_sharing), even with telemetry off.
- **Required:** no.
- **Default:** empty, and the heartbeat reports `null`: Stalwart doesn't publish its version, so Bulwark doesn't look it up. Before {{BULWARK_VERSION}}, Bulwark read the JMAP server's `Server` response header when this was unset. Stalwart sends no such header, so those releases reported `null` or the version of a reverse proxy in front of it.
- **When to set it:** when you set `STALWART_FREE_BUSY_SHARING=true` or want the heartbeat to include your Stalwart version, using a release number such as `1.3.2` (not a pre-release). Change it when you upgrade Stalwart.
- **See also:** [Telemetry privacy](/docs/legal/privacy/telemetry), [Find a time](/docs/guides/organisation/find-a-time).

### `STALWART_FREE_BUSY_SHARING`

- **Purpose:** tells Bulwark that `Calendar.shareFreeBusy` is enabled on Stalwart, so **Find a time** shows attendees with no busy times as available instead of unknown.
- **Required:** no.
- **Default:** `false`.
- **When to set it:** only on a single-server deployment running Stalwart 1.3.2 or later with free/busy sharing enabled (`Calendar.shareFreeBusy`), together with `STALWART_VERSION` set to a release number `1.3.2` or later. This setting does not turn sharing on; leave it off when sharing is off, or a shared group calendar can make a busy colleague appear available. Has no effect when `JMAP_SERVERS`, `ALLOW_CUSTOM_JMAP_ENDPOINT` or a domain-bound server is used.
- **See also:** [Find a time](/docs/guides/organisation/find-a-time).

### `STALWART_API_URL` _(deprecated in 1.5.0)_

- **Status:** deprecated. Stalwart dropped its REST self-service HTTP API and replaced it with JMAP. Bulwark now talks to the JMAP endpoint exclusively, so this variable has no effect.
- **Migration:** remove from your `.env.local`. The self-service portal (account settings, app passwords, API keys) uses Stalwart's JMAP `x:` methods instead.

## OAuth / OpenID Connect

### `OAUTH_ENABLED`

- **Purpose:** turns on OAuth2 / OIDC login support.
- **Required:** no.
- **Default:** `false`
- **When to set it:** set to `true` when your deployment should show an SSO login flow.

### `OAUTH_ONLY`

- **Purpose:** shows the SSO button and hides the password form. Password sign-in is off unless you enable **Password fallback**.
- **Default:** `false`
- **Dependency:** requires `OAUTH_ENABLED=true`.

### `OAUTH_PASSWORD_FALLBACK_ENABLED`

- **Purpose:** adds **Sign in with a password** below the SSO button and allows password sign-in through the API.
- **Default:** `false`
- **Dependency:** requires both `OAUTH_ENABLED=true` and `OAUTH_ONLY=true`.

### `OAUTH_CLIENT_ID`

- **Purpose:** OAuth client ID registered with your identity provider.
- **Required:** required when OAuth is enabled.
- **When to set it:** always set this together with `OAUTH_ENABLED=true`.

### `OAUTH_CLIENT_SECRET`

- **Purpose:** OAuth client secret used for confidential clients.
- **Required:** no.
- **When to set it:** only needed if your IdP registration expects a confidential client instead of a public PKCE-only client.
- **Scope:** also used for `JMAP_SERVERS` entries whose `oauth` block names no other `clientId` and no other `issuerUrl` than the global ones. Entries with a client or provider of their own need their own `clientSecret` or `clientSecretFile`.

### `OAUTH_CLIENT_SECRET_FILE`

- **Purpose:** path to a file containing the OAuth client secret.
- **Required:** no.
- **When to set it:** use this with Docker secrets, Kubernetes secrets, or any platform that mounts secrets as files. If both `OAUTH_CLIENT_SECRET` and `OAUTH_CLIENT_SECRET_FILE` are set, the env var takes precedence.

### `OAUTH_TOKEN_ENDPOINT_AUTH_METHOD`

- **Purpose:** how Bulwark sends the client secret to the provider: `client_secret_basic` in the `Authorization` header, `client_secret_post` in the request body.
- **Required:** no.
- **Default:** `auto`. Bulwark goes by the `token_endpoint_auth_methods_supported` the provider announces, and uses the body when it announces both or nothing.
- **When to set it:** when the provider refuses the client. Bulwark's log then shows `invalid_client` or status 401, with the way it used and the ones the provider announces.
- **Scope:** `JMAP_SERVERS` entries with a client secret of their own set their own `tokenAuthMethod` in their `oauth` block.

### `OAUTH_ISSUER_URL`

- **Purpose:** explicit issuer URL used for OIDC discovery.
- **Required:** no.
- **Default behavior:** if omitted, Bulwark falls back to discovery through `JMAP_SERVER_URL`.
- **When to set it:** set this when your mail server delegates auth to an external IdP such as Keycloak or Authentik.

### `OAUTH_AUTHORIZE_URL`

- **Purpose:** overrides only the user-facing authorize endpoint. Discovery, token exchange and refresh keep using `OAUTH_ISSUER_URL`.
- **Required:** no.
- **Default:** the `authorization_endpoint` from discovery.
- **When to set it:** a per-brand login host in front of a single canonical issuer.

### `OAUTH_ALLOW_PRIVATE_ENDPOINTS`

- **Purpose:** lets OAuth endpoints on other hosts than the issuer resolve to private (RFC 1918) or loopback addresses.
- **Required:** no.
- **Default:** `false`, as an SSRF guard. Endpoints on the issuer's own host are always allowed.
- **When to set it:** when the IdP advertises token or userinfo endpoints on a different internal host. Split DNS for the issuer itself works without it.

### `OAUTH_END_SESSION`

- **Purpose:** signing out of an SSO account also signs out of the identity provider, through the `end_session_endpoint` it advertises.
- **Required:** no.
- **Default:** `true`.
- **When to set it:** set to `false` when the provider is shared with other apps that should stay signed in after a Bulwark sign-out.

### `OAUTH_END_SESSION_URL`

- **Purpose:** the provider's logout URL, for providers whose discovery document has no `end_session_endpoint` (Stalwart's built-in provider, for example). When set, Bulwark uses it instead of the discovered endpoint and sends the same parameters: `client_id`, `id_token_hint` and `post_logout_redirect_uri`.
- **Required:** no.
- **Default:** empty (the discovered `end_session_endpoint`, if there is one).
- **Scope:** applies to the provider of `OAUTH_ISSUER_URL` only. `JMAP_SERVERS` entries set their own `endSessionUrl` in their `oauth` block.

### `OAUTH_REVOKE_ON_SIGN_OUT`

- **Purpose:** signing out revokes Bulwark's refresh token at the provider's revocation endpoint.
- **Required:** no.
- **Default:** `true`. Stalwart 1.0 then also removes Bulwark from the user's connected applications and asks for consent again on the next sign-in. **Set up with Stalwart** sets it to `false` unless you set it yourself.
- **When to set it:** set to `false` to keep the consent. Bulwark then only drops the token from the browser, and it stays valid at the provider until it expires.

### `OAUTH_POST_LOGOUT_REDIRECT_URI`

- **Purpose:** where the identity provider sends the browser after signing the user out.
- **Required:** no.
- **Default:** none. The provider shows its own signed-out page.
- **When to set it:** to bring users back to Bulwark, for example `https://mail.example.com/en/login`. Register the same URI with the provider as a post-logout redirect URI first, or the provider refuses the logout.
- **With several web addresses:** a host that signs in to a server of its own (`loginServerId` in [`DOMAIN_BRANDING`](#domain_branding)) sends it only when the URI is on that host. On the others the provider shows its own signed-out page.

### `OAUTH_SCOPES`

- **Purpose:** override the OAuth scope string requested at the authorization endpoint.
- **Required:** no.
- **Default:** `openid email profile`. For a provider that lists OAuth data scopes, such as Stalwart 1.0, Bulwark drops the scopes the provider doesn't list and adds its data scopes.
- **When to set it:** only when your IdP requires a specific scope set. Add `offline_access` if your IdP only issues refresh tokens for it (Authelia, for example); otherwise sessions end when the access token expires.

### `OAUTH_EXTRA_SCOPES`

- **Purpose:** append extra scopes to the default scope set without replacing it.
- **Required:** no.
- **Default:** empty.
- **When to set it:** when you need to add provider-specific scopes (e.g., a custom audience scope) on top of the defaults.

Stalwart's own scopes (`urn:stalwart:oauth:scope:security`, `urn:stalwart:oauth:scope:settings` and `urn:stalwart:oauth:scope:full`, which Account security needs) are only sent to a provider that lists them in its discovery document, or together with `OAUTH_RESOURCE`. This applies to `OAUTH_SCOPES` as well.

### `OAUTH_RESOURCE`

- **Purpose:** the RFC 8707 resource sent with the authorization request, for providers that issue access tokens per API (Pocket ID, for example). The token's audience is then this resource.
- **Required:** no.
- **Default:** empty.
- **Accepted values:** an absolute URI without a fragment, usually the mail server's URL.
- **When to set it:** when the mail server refuses the provider's tokens because their audience isn't the mail server, or when the provider grants the mail server's scopes per API. It is not sent when a user signs in to a server entry that has its own provider. With a resource set, the Stalwart scopes you configured are sent although the provider's discovery document doesn't list them (Bulwark releases after 1.21.0): such a provider lists only its own scopes there.

## Session and security

### `SESSION_SECRET`

- **Purpose:** secret used to encrypt persistent "Remember me" sessions, settings sync data, multi-account state, and server-side OAuth PKCE state.
- **Required:** no. Encrypted persistent sessions, settings sync, multi-account support, and embedded SSO need a secret, but when neither this nor `SESSION_SECRET_FILE` is set, Bulwark generates one on first start and stores it in the admin state directory (`.session-secret` in `data/admin-state`).
- **Generation:** `openssl rand -base64 32`
- **When to set it:** when the admin state directory isn't on a persistent volume, or when you run [several instances](/docs/deployment/multi-instance): set the same value on every replica. With `REDIS_URL` and no secret set, the first replica stores a generated one in the shared store and every replica uses it.
- **Validation:** at least 32 characters.
- **Precedence:** unlike other settings, this variable and `SESSION_SECRET_FILE` win over a session secret the setup wizard saved in the admin config.

### `SESSION_SECRET_FILE`

- **Purpose:** path to a file containing the session secret.
- **Required:** no.
- **When to set it:** use with Docker secrets or Kubernetes secrets. `SESSION_SECRET` takes precedence if both are set.

### `LOGIN_GRANT_SECRET` / `LOGIN_GRANT_SECRET_FILE` _(from 1.22)_

- **Purpose:** a secret Bulwark shares with a legacy-proxy listed as an extra-account-only server (`extraAccountOnly` in `JMAP_SERVERS`). When one of your users adds an address there, Bulwark's server sends the proxy a short-lived grant signed with this secret, and a proxy with the same secret takes new addresses only with such a grant, so only from your users. The browser never sees the grant.
- **Required:** no.
- **Default:** empty, no grant is sent.
- **Generation:** `openssl rand -base64 32`
- **Validation:** at least 32 characters; a shorter one is logged and no grant is sent.
- **When to set it:** set the same value here and in the legacy-proxy. `LOGIN_GRANT_SECRET_FILE` reads it from a file, for Docker or Kubernetes secrets. Not in Bulwark Lite. See [Multi-account support](/docs/guides/multi-account#a-server-for-extra-accounts-only).

### `COOKIE_SAME_SITE`

- **Purpose:** sets the `SameSite` attribute on session cookies.
- **Allowed values:** `lax`, `none`, `strict`
- **Default:** `lax`
- **When to set it:** set to `none` when Bulwark is embedded cross-origin in an iframe. Requires HTTPS.

### `COOKIE_SECURE`

- **Purpose:** sets the `Secure` flag on cookies. An explicit value overrides the defaults below. Only `true` turns it on.
- **Mailbox:** on when `COOKIE_SAME_SITE=none` or `NODE_ENV=production`, otherwise off.
- **Admin console and setup wizard:** on for HTTPS requests. Bulwark checks `X-Forwarded-Proto` first, then the request URL. Without a request, it uses `NODE_ENV=production`.

## Settings sync

### `SETTINGS_SYNC_ENABLED`

- **Purpose:** enables encrypted server-side settings persistence across devices and accounts.
- **Required:** no.
- **Dependency:** requires `SESSION_SECRET`.
- **Default:** `false`
- **When to set it:** set to `true` when you want settings to follow users across browsers, devices, and accounts.
- **Mobile app:** with it on, the settings the webmail and the Bulwark mobile app share are also kept in the account's private Inbox metadata on servers that offer it (Stalwart 1.0 and later), so they sync with the app. A user who switches settings sync off in the webmail stops both.
- **Limits:** from 1.26, one account keeps up to 2 MB of synced settings, with at most 500 templates and 200 calendar subscriptions. A save that would go over is refused, so saves stop until the user deletes something.

### `SETTINGS_DATA_DIR`

- **Purpose:** filesystem location where encrypted settings files are stored.
- **Required:** no.
- **Default:** `./data/settings` (resolves to `/app/data/settings` in Docker, since `WORKDIR` is `/app`)
- **When to set it:** set this when you want settings data stored on a specific persistent volume or host path.
- **Docker note:** mount a persistent volume at `/app/data/settings` (or at whatever absolute path you configure) so that settings survive container restarts:
  ```yaml
  volumes:
    - bulwark-settings:/app/data/settings
  ```

## Admin console

### `ADMIN_PASSWORD`

- **Purpose:** sets the initial admin password for the admin console. The admin console manages plugins, themes, runtime config overrides, and policy.
- **Required:** no. The setup wizard prompts for an initial password instead.
- **Default:** none. Without a saved or supplied password, admin password sign-in is unavailable. With `STALWART_ADMIN_ACCESS=auto` (the default), [eligible mail accounts](/docs/guides/admin/signing-in) on a configured server can still open the console when custom endpoints are off.
- **When to set it:** when you skip the wizard and want an admin password. Bulwark saves the hash in `admin.json` and uses that file on later starts. With `ADMIN_CONFIG_READONLY=true` and no `admin.json`, the hash stays in memory. Supply `ADMIN_PASSWORD` on every start.

### `ADMIN_CONFIG_DIR`

- **Purpose:** operator-authored admin state. Holds `config.json`, `policy.json`, `admin.json` (passwordHash only), `plugin-config/`, `plugins/`, `themes/`, and uploaded branding assets. If you set this path and mount it read-only after setup, also set `ADMIN_STATE_DIR` to a separate writable directory.
- **Required:** no.
- **Default:** `ADMIN_DATA_DIR` if set, otherwise `./data/admin` (`/app/data/admin` in Docker).
- **Docker note:** mount a persistent volume, read/write during initial setup and optionally read-only afterwards, together with [`ADMIN_CONFIG_READONLY=true`](#admin_config_readonly):
  ```yaml
  volumes:
    - bulwark-config:/app/data/admin       # rw during setup
    # - bulwark-config:/app/data/admin:ro  # ro after setup completes
  ```

### `ADMIN_STATE_DIR`

- **Purpose:** runtime admin state that must stay writable forever: `admin-state.json` (login timestamps), `audit.log`, and the bootstrap setup token.
- **Required:** no.
- **Default:** If you leave `ADMIN_STATE_DIR` unset, Bulwark uses `ADMIN_CONFIG_DIR/state` when you set `ADMIN_CONFIG_DIR`, then `ADMIN_DATA_DIR/state` when you set `ADMIN_DATA_DIR`. With none of these set, it uses `./data/admin-state` (`/app/data/admin-state` in Docker).
- **Docker note:** always read-write:
  ```yaml
  volumes:
    - bulwark-state:/app/data/admin-state
  ```

### `ADMIN_CONFIG_READONLY`

- **Purpose:** enforce read-only mode at the application layer so attempts to mutate config produce a clean error rather than a mid-request EROFS from the filesystem.
- **Required:** no.
- **Default:** `false`
- **When to set it:** pair with `:ro` on the `ADMIN_CONFIG_DIR` mount after the wizard completes. Useful for immutable infrastructure (Kubernetes / Talos / read-only root).

### `ADMIN_DATA_DIR` _(legacy)_

- **Purpose:** single directory containing both config and state for pre-1.6.4 installs.
- **Required:** no.
- **Default:** not set.
- **Behavior:** supplies the config directory when `ADMIN_CONFIG_DIR` is unset. Its `state` subdirectory holds runtime data only when both `ADMIN_CONFIG_DIR` and `ADMIN_STATE_DIR` are unset.

### `ADMIN_SESSION_TTL`

- **Purpose:** admin session lifetime in seconds.
- **Required:** no.
- **Default:** `3600` (one hour).

### `BOOKING_PAGES_ENABLED`

Set to `true` on all full-server replicas to let calendar users [publish appointment request pages](/docs/features/calendar/booking-pages#booking-pages). Off by default. The switch under **Admin console > Server > Scheduling** applies to all replicas and overrides this variable. Requires a configured mail server. Disabling the flag stops access for organizers and guests without clearing stored records. The public page accepts unverified addresses. Review the privacy and abuse risks before enabling it.

### `MEETING_POLLS_ENABLED`

Set to `true` on all full-server replicas to enable [meeting polls](/docs/features/calendar/booking-pages#meeting-polls) and guest voting links. Off by default. The switch under **Admin console > Server > Scheduling** applies to all replicas and overrides this variable. Requires a configured mail server and a signed-in calendar account. Disabling the flag stops access to all polls, including existing guest links. Stored polls remain available if you enable it again.

### `ADMIN_DISCOVERY_CASES`

Set to `true` on all full-server replicas to enable restricted case records and draft preservation requests. Off by default. Requires automatic dashboard sign-in through a mail server reporting a verified JMAP username. Sign out and back in after enabling. There is no preservation or search backend in this feature. See [case records](/docs/guides/organisation/announcements#discovery-case-records).

### `ADMIN_RETENTION_PREVIEW`

Set to `true` on all full-server replicas to let full administrators save retention drafts and run metadata previews under **Users > Notices**. Off by default. Back up `retention-preview.json` with the administrator configuration. No mailbox processing runs. Supplied metadata is not stored in the draft or audit log.

### `ADMIN_POLICY_HISTORY`

Set to `true` on every full-server replica to save prior policy versions for comparison and rollback. Defaults to `false`. A full administrator can load a previous version as a draft from the policy simulator. The configuration store holds at most 20 versions and 8 MiB of history.

### `ADMIN_DELEGATION`

Set to `true` to let full administrators grant installation-wide access to the audit log and dashboard sessions. The default is `false`. Requires the full server, automatic sign-in and a trusted mail server. Configure all replicas alike. Turning it off disables limited sign-in and invalidates delegated sessions on the next request. Stored assignments remain.

### `ADMIN_SESSION_INVENTORY`

Set to `true` on all replicas to list and end Bulwark administrator sessions under **Users > Devices**. The default is `false`. Requires the full server. The inventory uses the existing writable admin state and shares it through Redis in multi-instance deployments. No data migration is needed. Disabling tracking hides the panel and stops new activity records. It leaves existing records in admin state.

### `STALWART_ADMIN_ACCESS`

- **Purpose:** what a Stalwart admin account grants in the Bulwark admin console.
- **Allowed values:** `auto` (Stalwart admins see the admin shield and are signed into `/admin` without the Bulwark admin password), `password` (they see the shield but must enter the admin password), `off` (Stalwart admin status is ignored; `/admin` is reachable only via `/admin/login`).
- **Default:** `auto`
- **Dependency:** `password` and `off` need an admin password to exist, from the wizard or `ADMIN_PASSWORD`.
- **When to set it:** for env-driven deployments. Also editable in the admin console under Authentication, and a value saved there wins.

### `ADMIN_GROUPS`

- **Purpose:** groups at your identity provider whose members get what a Stalwart admin account gets under `STALWART_ADMIN_ACCESS`. See [Admin groups](/docs/guides/admin/signing-in#admin-groups).
- **Allowed values:** a JSON list of group names as the provider reports them, for example `["mail-admins"]`.
- **Default:** empty.
- **Dependency:** OAuth sign-in through an identity provider whose userinfo answer lists the user's groups. Add the scope that carries the claim (often `groups`) to `OAUTH_EXTRA_SCOPES`.
- **When to set it:** for env-driven deployments. Also editable in the admin console under Authentication, and a value saved there wins.

### `ADMIN_GROUPS_CLAIM`

- **Purpose:** the userinfo claim that lists a user's groups.
- **Default:** `groups`
- **Allowed values:** a claim name. A dot reaches into a nested claim, such as `realm_access.roles`.

### `ADMIN_PASSWORD_LOGIN`

- **Purpose:** whether the shared admin password still opens the admin console. See [Turning the admin password off](/docs/guides/admin/signing-in#turning-the-admin-password-off).
- **Allowed values:** `true`, `false`.
- **Default:** `true`
- **Behavior:** with `false`, only mail accounts open the console: Stalwart admins, the additional admin accounts and the admin groups. Set this way, nothing checks that such an account exists, so prefer the switch in the admin console, which does. `true` here wins over the console's setting, which makes it the way back in after a lockout.
- **Dependency:** `false` needs `STALWART_ADMIN_ACCESS=auto` and `ALLOW_CUSTOM_JMAP_ENDPOINT` off, or nothing can sign in.

### `SEARCH_ENGINE_INDEXING`

- **Purpose:** allow search engines to index the app.
- **Required:** no.
- **Default:** `false`, which adds `noindex, nofollow` to every page.
- **When to set it:** only for a deliberately public deployment.

### `TRUSTED_PROXY_DEPTH`

- **Purpose:** number of `X-Forwarded-For` hops to trust when resolving the client IP for admin sessions and audit logs.
- **Required:** no.
- **Default:** `1`
- **When to set it:** increase if Bulwark sits behind multiple reverse proxies (e.g., CDN -> ingress -> app).
- **Other values:** Bulwark reads the whole number the value starts with, so a comment after it does no harm. Without a number above 0 it counts one proxy, and the log says so.

### `LOGIN_RATE_LIMIT_ALLOWLIST` _(from 1.22)_

- **Purpose:** client addresses that skip the cap of 5 failed sign-ins per address in 15 minutes. Everyone behind one NAT address (an office, a branch) shares that cap, so a few wrong passwords there would block every further sign-in from that address until the window ends. From 1.26.1, an IPv6 network (/64) counts as one address, so list an office's prefix.
- **Required:** no.
- **Default:** empty, every address is capped.
- **Format:** comma-separated addresses and CIDR ranges. Write IPv4 networks in IPv4 notation. An entry Bulwark can't read is logged and ignored.
- **Example:** `203.0.113.10,198.51.100.0/24,2001:db8::/48`
- **When to set it:** only behind a proxy that sets or appends `X-Forwarded-For`. The client address is resolved as for `TRUSTED_PROXY_DEPTH`; without such a proxy any client can claim a listed address. Wrong passwords from these addresses reach the mail server unthrottled, and a mail server that doesn't trust Bulwark's `X-Forwarded-For` counts them against Bulwark's own address.

### `REQUEST_BODY_BUDGET_MB` _(from 1.22)_

- **Purpose:** how many megabytes of request bodies the server holds in memory at once. Next copies each request body, up to 10 MB, before a route sees it. Over the limit, requests with a body over 64 KB get 503 with `Retry-After: 5` until others finish. A body sent without a length counts as 10 MB.
- **Required:** no.
- **Default:** `128`. `0` turns it off. A value that isn't a whole number keeps the default.
- **Not counted:** small requests, and WebDAV, WOPI saves and plugin uploads. Next doesn't copy those three; they limit their own size.
- **When to set it:** raise it when uploads through Bulwark fail with 503 while many run at once; lower it on a server with little memory. Each server process has its own budget. A reverse proxy that buffers request bodies, as nginx does by default, also keeps half-sent bodies away from the server.

## Anonymous telemetry

### `BULWARK_TELEMETRY`

- **Purpose:** master toggle for the anonymous daily heartbeat. Heartbeats contain no PII (version, platform, feature toggles, bucketed account counts).
- **Required:** no.
- **Default:** off. Nothing is sent until an admin opts in through the admin console, the installer, or this variable.
- **When to set it:** set to `on` to opt in from the environment, or `off` to lock it off. Setting it to either value greys out the admin toggle.
- **See also:** [Anonymous Usage Stats](/docs/legal/privacy/telemetry) and [Telemetry privacy](/docs/legal/privacy/telemetry).

### `BULWARK_TELEMETRY_ERRORS` _(from 1.20)_

- **Purpose:** the separate consent to add anonymous error counts to the heartbeat (schema 2).
- **Required:** no.
- **Default:** off. It is also off whenever the heartbeat is off or no third-party traffic is on, whatever this variable says.
- **When to set it:** `on` to send error counts with the daily heartbeat, `instant` to also send the current day's counts within about a minute, `off` to lock them off. Any value greys out the error-count switches in the admin console.
- **See also:** [Anonymous usage stats](/docs/legal/privacy/telemetry#error-counts-schema-2) and [Sending error counts right away](/docs/legal/privacy/telemetry#instant-error-counts).

### `BULWARK_TELEMETRY_DISABLED` _(legacy)_

- **Purpose:** older kill switch, honoured only when `BULWARK_TELEMETRY` is unset.
- **When to set it:** don't, in new configs; use `BULWARK_TELEMETRY=off`.

### `BULWARK_TELEMETRY_ALLOW_PRIVATE`

- **Purpose:** let heartbeats reach a private or loopback collector address.
- **Default:** off, as an SSRF guard.
- **When to set it:** only while running a collector locally during development. The collector endpoint itself is changed in the admin console, not by an environment variable.

### `TELEMETRY_DATA_DIR`

- **Purpose:** directory for telemetry state: the random `instance_id`, the admin's consent choice, and HMAC'd login fingerprints used to compute the 7-day-active-accounts bucket.
- **Required:** no.
- **Default:** `./data/telemetry` (resolves to `/app/data/telemetry` in Docker).
- **Docker note:** mount a persistent volume so the instance id and consent choice survive upgrades:
  ```yaml
  volumes:
    - bulwark-telemetry:/app/data/telemetry
  ```

## Outside services

### `NO_THIRD_PARTY_TRAFFIC`

- **Purpose:** fail-closed switch that turns off every built-in outside host: the telemetry heartbeat, the update check, the hosted push relay, the official extension directory, the connector, sender favicons, map links and WKD key lookup. Plugins that declare network access don't run.
- **Required:** no.
- **Default:** `false`. Accepts `true`, `1`, `yes` or `on`.
- **Precedence:** also a switch in the admin console (Security > Third-party traffic). When the environment turns it on, the admin console can't turn it off.
- **When to set it:** when the server and its users' browsers must not contact anything you don't run yourself. Self-hosted replacements, such as your own extension directory or push relay, keep working.

### `FAVICON_UPSTREAM_URL`

- **Purpose:** URL template for the website icons shown next to messages, fetched by `/api/favicon`. The server replaces `{domain}` with the sender's main domain.
- **Required:** no.
- **Default:** `https://icons.duckduckgo.com/ip3/{domain}.ico`.
- **Format:** an `http://` or `https://` URL with no credentials or wildcards in the host, where `{domain}` appears in the path or query rather than the host name, such as `https://icons.example.com/{domain}.ico`. Redirects from the icon service are refused, and an invalid value makes `/api/favicon` fail instead of falling back to DuckDuckGo.
- **When to set it:** if your network can't reach DuckDuckGo or you run your own icon service.
- **Privacy:** with [No third-party traffic](/docs/guides/organisation/third-party-traffic) on, Bulwark still sends domains to a custom host configured here. Choose a service you trust.

### `CONNECTOR_ENABLED`

- **Purpose:** answers the connector at connector.bulwarkmail.org, which resolves links in the docs and the extension directory to a reader's own instance. Off, the capabilities endpoint the connector asks (`/api/connector/capabilities`) answers 404.
- **Required:** no.
- **Default:** `true`
- **When to set it:** set to `false` when the instance shouldn't tell anyone what it is. `NO_THIRD_PARTY_TRAFFIC=true` turns it off too.

### `CONNECTOR_URL`

- **Purpose:** Connector address for white-label or self-hosted deployments.
- **Default:** `https://connector.bulwarkmail.org`
- **Note:** read into the config, but nothing in this release uses the value yet.

## Update check

### `BULWARK_UPDATE_CHECK`

- **Purpose:** the app periodically checks for new releases and raises an in-app notice, red when the release fixes a security advisory.
- **Required:** no.
- **Default:** on.
- **When to set it:** set to `off` (or `false`, `0`, `no`) to disable the check entirely, for instance on an air-gapped host.

### `BULWARK_UPDATE_CHECK_URL`

- **Purpose:** override the endpoint the check reads. Takes priority over the on-disk state file.
- **Required:** no.
- **When to set it:** to point at your own feed. An explicit empty value also disables the check.

### `VERSION_CHECK_DATA_DIR`

- **Purpose:** where the check stores its state.
- **Default:** `./data/version-check`

### `BULWARK_UPDATER_DIR`

- **Purpose:** absolute path to the directory shared with the [update agent](/docs/deployment/updates). It contains `in/` for requests and `out/` for the agent's replies.
- **Default:** unset. Bulwark looks for the agent only with an absolute path. The installer mounts the directory and sets this to `/run/bulwark-updater` in the container.

## Licence

### `BULWARK_LICENSE_SYNC` _(from 1.23)_

- **Purpose:** the daily exchange of an installed licence with the licence server: renewal, notices and news, and the usage report.
- **Required:** no.
- **Default:** on, and nothing is sent without a licence. It is also off whenever no third-party traffic is on.
- **When to set it:** `off` (or `false`, `0`, `no`) on a server that must not contact the licence server. The switch on the Licence page is then locked, activation codes and support requests from the page are refused, and the licence is renewed by uploading the new file.
- **See also:** [Licences and support](/docs/guides/licensing#daily-sync).

### `BULWARK_LICENSE_SERVER_URL`

- **Purpose:** base URL of the licence server. Bulwark strips trailing slashes.
- **Default:** `https://license.bulwarkmail.org`. A blank value uses the default.

### `LICENSE_DATA_DIR` _(from 1.23)_

- **Purpose:** where an installed licence, the installation id and the sync state are stored.
- **Required:** no.
- **Default:** `./data/license` (resolves to `/app/data/license` in Docker).
- **Docker note:** mount a persistent volume, or mount `/app/data` as one volume, so the licence survives a recreated container.

### `BULWARK_LICENSE_PUBLIC_KEYS` _(from 1.23)_

- **Purpose:** extra keys to check licences with, for testing against a licence server of your own. Production servers don't need it.
- **Required:** no.
- **Default:** unset. Only the keys built into Bulwark are trusted.
- **Format:** comma-separated entries, each `kid:alg:base64` with `alg` set to `ed25519` or `mldsa65-ed25519`, or `kid:base64` for an Ed25519 key. An entry with another algorithm, or a key of the wrong length, is ignored.
- **Notes:** a licence checked with one of these keys shows as signed by a test key. These keys are not sent to the licence server, so it hands out licences for the built-in keys only.
- **See also:** [Licences and support](/docs/guides/licensing#post-quantum-licences).

## Extension directory and plugins

### `EXTENSION_DIRECTORY_URL`

- **Purpose:** URL of the extension directory used by the admin marketplace for browsing and installing plugins and themes.
- **Required:** no.
- **Default:** `https://extensions.bulwarkmail.org`
- **When to set it:** only when you run your own directory. An empty value falls back to the official one. To stop contacting the official directory, set `NO_THIRD_PARTY_TRAFFIC=true`; a self-hosted directory stays usable then. The address in this variable may be on your own network; one saved in the admin console needs `EXTENSION_DIRECTORY_ALLOW_PRIVATE=true` for that.

### `EXTENSION_DIRECTORY_ROOT_KEYS`

- **Purpose:** the root keys a self-hosted extension directory signs its keyring with, comma-separated. With root keys known, the marketplace refuses an unsigned or badly signed bundle.
- **Accepted forms:** the base64 of a raw 32-byte Ed25519 public key (also written `ed25519:<base64>`), or `mldsa65-ed25519:<base64>` for a post-quantum root key.
- **Default:** empty. The official directory's root key is built in. A custom directory without root keys gets its bundles installed without a signature check, unless `EXTENSION_DIRECTORY_REQUIRE_POST_QUANTUM` is on.
- **Post-quantum root:** with an `mldsa65-ed25519` entry, Bulwark checks only post-quantum signatures from that directory and ignores its Ed25519 entries. An answer without a post-quantum signature is refused, never checked with Ed25519 instead.
- **An entry that isn't a key:** from 1.23, an entry Bulwark can't read stops every install from the directory, the official one included: hex, a PEM block, a `label:` prefix, a key of the wrong length, or an `mldsa65-ed25519` key whose Ed25519 half can't be a public key. The Marketplace page names the entry and the expected form as soon as it opens. Earlier releases ignored such an entry.

### `EXTENSION_DIRECTORY_REQUIRE_POST_QUANTUM` _(from 1.23)_

- **Purpose:** "Require post-quantum signatures" for a self-hosted directory. When on, Bulwark refuses extensions from a directory whose root keys are all Ed25519, or that has none. A directory with an `mldsa65-ed25519` root key is always held to post-quantum signatures, and the setting has no effect on the official directory.
- **Allowed values:** `auto`, `on`, `off`, in any case. `true` and `1` also mean on, `false` and `0` off.
- **Default:** `auto`, which is off until 1 January 2030 and on from then.
- **Any other value:** read as `on`, so a typo never turns the check off. The Marketplace page and the log name the value and where it was set.
- **Admin console:** the **Require post-quantum signatures** switch is on the Marketplace page while such a directory is configured. A value set there overrides this variable.

### `EXTENSION_DIRECTORY_CHANNEL`

- **Purpose:** which releases the marketplace offers.
- **Allowed values:** `stable`, `beta` (also offers pre-release versions)
- **Default:** `stable`

### `EXTENSION_DIRECTORY_ALLOW_PRIVATE`

- **Purpose:** lets Bulwark use a directory URL saved in the admin console that is on this host or on a private address. Without it, Bulwark neither saves nor uses such a URL, and doesn't follow a directory's redirect to a private address.
- **Default:** unset.
- **When to set it:** set to `true` for a directory on your own network whose address is saved in the admin console. The address in `EXTENSION_DIRECTORY_URL` works without it.

### `PLUGIN_SIGNING_KEY_FILE`

- **Purpose:** path to an existing PEM PKCS#8 Ed25519 private key that signs managed plugin bundles. Bulwark reads the file and never changes it.
- **Default:** unset (Bulwark loads `ADMIN_CONFIG_DIR/plugin-signing.key`, or creates it when it is first needed: at the first plugin install, or at the first start with plugins installed; with `REDIS_URL` the key lives in the shared store and every replica signs with it).
- **When to set it:** when the key should come from a secret mount (systemd credential, Docker secret, Kubernetes Secret), for example with a read-only config volume. With several replicas, set it on every replica or on none: a replica whose key differs from the others refuses to sign plugins and logs why.

### `PLUGIN_SIGNING_PQ_KEY_FILE` _(from 1.23)_

- **Purpose:** path to the hybrid (ML-DSA-65 + Ed25519) plugin signing key, a JSON file `{"alg":"mldsa65-ed25519","secretKey":"<base64 of 64 random bytes>"}`. `node scripts/plugin-signing-pq-key.mjs <file>` makes one. See [Plugin signing](/docs/guides/plugin-signing).
- **Default:** unset. Bulwark makes the key in the admin config dir (or the shared store) when it is first needed: at the first plugin install, or at the first start with plugins installed.
- **When to set it:** with `ADMIN_CONFIG_READONLY`, or plugins are signed with Ed25519 alone. With this or `PLUGIN_SIGNING_KEY_FILE` set, Bulwark signs no installed plugin on its own; use **Sign as installed** on the Plugins page. Give every instance the same file and keep a backup.

### `NEXT_PUBLIC_PLUGIN_SIGNING_KEYS` _(build-time)_

- **Purpose:** pins the public keys that plugins from the server have to be signed with. The browser then stops taking signing keys from the server alone: plugins start only while the server signs with a pinned key, and a pinned hybrid key rules out Ed25519 alone. See [Pinning the keys into a build](/docs/guides/plugin-signing#pinning-the-keys-into-a-build).
- **Required:** no.
- **Default:** empty, nothing is pinned.
- **Value:** comma-separated base64 keys from `/api/plugin-signing-pubkey` of your running server (`publicKey` and the `publicKey` of each entry in `keys`). List the old and the new keys while rotating them. The build stops if the variable is set and holds no valid key.
- **What it helps against:** somebody who can change the plugins, the list of plugins or the keys on the server, but can't use the signing keys or an admin account. It doesn't stop an admin account, because the server signs what an admin installs, nor anybody who can read the signing keys. Keep both keys outside the admin config directory with [`PLUGIN_SIGNING_KEY_FILE`](#plugin_signing_key_file) and [`PLUGIN_SIGNING_PQ_KEY_FILE`](#plugin_signing_pq_key_file-from-123).
- **Good to know:** with a pin, plugins from the server need a connection to start, because the copy in the browser isn't used.
- **Docker note:** build your own image with `--build-arg NEXT_PUBLIC_PLUGIN_SIGNING_KEYS=...`.

### `PLUGIN_FRAME_SUBDOMAIN`

- **Purpose:** loads [privileged plugins](/docs/guides/plugins#privileged-tier) from a subdomain of the webmail instead of its own address, so scripts on the webmail's address can't reach what such a plugin keeps, for example private keys. With `plugins`, a webmail at `mail.example.com` loads them from `plugins.mail.example.com`.
- **Required:** no.
- **Default:** empty. Privileged plugins then load from the webmail's own address.
- **Format:** one DNS label: letters, digits and hyphens. Anything else counts as unset, and it has no effect on a webmail opened by IP address.
- **When to set it:** with any privileged plugin, above all one that may use the microphone, the camera or the screen. Point the name at Bulwark and add it to the certificate first, for every host name the webmail is opened on. That address serves plugin frames only.

### `PLUGIN_SECRETS_DIR`

- **Purpose:** where the credentials users connect for plugins are kept: one file per mail account, encrypted with the session secret.
- **Default:** `plugin-secrets` next to `SETTINGS_DATA_DIR` (`/app/data/plugin-secrets` in Docker).
- **Docker note:** persist it, or users have to reconnect their plugin accounts after the container is recreated. A volume on all of `/app/data` covers it.

### `PLUGIN_PROXY_PRIVATE_ORIGINS`

- **Purpose:** comma-separated origins on your own network that the plugin credential proxy may reach, although they resolve to private addresses (a Nextcloud on the LAN, for example). These may also be plain `http`.
- **Default:** empty (every other origin must be `https` and resolve to a public address).
- **When to set it:** for a plugin's service on your own network, and when Bulwark reaches Stalwart at a private or http address (`http://stalwart:8080`) and a plugin makes an [app password for the user's account](/docs/extensions/plugins/network#app-passwords-for-the-mail-account).

### `PLUGIN_DEV_DIR`

- **Purpose:** load plugins from a folder on disk instead of uploaded ZIPs. Each immediate subfolder is one plugin with a `manifest.json`; an entrypoint under `src/` is bundled on demand with esbuild, so editing sources needs only a browser refresh.
- **Required:** no.
- **When to set it:** plugin development only.

## Files and calendar

### `WOPI_CLIENT_URL`

- **Purpose:** base URL of a WOPI-capable office editor (Collabora Online, OnlyOffice, EuroOffice). Bulwark fetches discovery from `<url>/hosting/discovery` unless the URL already carries a path.
- **Required:** no.
- **Default:** empty, which turns office editing off.

### `WOPI_HOST_URL`

- **Purpose:** how the WOPI editor reaches this webmail (the `WOPISrc` base).
- **Default:** derived from the request origin.
- **When to set it:** when the editor sees a different host than the browser does: Docker networks, split DNS.

### `WOPI_NEW_FILE_FORMATS`

- **Purpose:** which formats Files offers under "New file" besides `.txt`, as a comma-separated list of extensions (`docx,xlsx,odt`).
- **Default:** empty (every format the editor can edit and a blank template exists for). Bulwark ships blank templates for `docx`, `xlsx`, `pptx`, `odt`, `ods`, `odp` and `pdf`.

### `WOPI_TEMPLATE_DIR`

- **Purpose:** a server directory whose `new.<ext>` files replace the shipped blank templates or add formats. ONLYOFFICE's `document-templates/new/<locale>` folders use that naming.
- **Default:** empty (the shipped templates only).

### `ICAL_MAX_BYTES`

- **Purpose:** response cap, in bytes, for fetched iCalendar subscription feeds. Read per request, so raising it needs no restart.
- **Required:** no.
- **When to set it:** when a legitimate feed is larger than the built-in limit and the calendar shows the size error.

### `ICAL_ALLOWED_LOCAL_ORIGINS`

- **Purpose:** comma-separated list of exact origins (scheme, host and port) that calendar subscriptions may fetch even though they are on a private network. Each entry must start with `http://` or `https://` and has no path or wildcard. Entries that don't fit are ignored.
- **Required:** no.
- **Default:** empty (only public addresses are fetched).
- **When to set it:** when users subscribe to calendars on an internal server, such as a NAS or an intranet calendar:

  ```env
  ICAL_ALLOWED_LOCAL_ORIGINS=http://192.168.1.20:8080,https://calendar.internal
  ```

  Every signed-in user can subscribe to a listed origin, and only answers that are calendars come back from it. For a hostname entry, Bulwark trusts whatever its DNS returns, so list only names whose DNS you control. `localhost` and `127.0.0.1` mean the Bulwark server or container itself.

## Outbound proxy

### `NODE_USE_ENV_PROXY`

- **Purpose:** sends Bulwark's server-side requests through the proxy in `HTTPS_PROXY` / `HTTP_PROXY`: iCal subscriptions, the telemetry heartbeat, branding assets loaded from a URL, plugin requests and calls to the mail server. Hosts in `NO_PROXY` are reached directly. For URLs that come from users or feeds, such as an iCal subscription, Bulwark still resolves the address and checks it against its private-network guard itself, then asks the proxy to connect to exactly that address, so the proxy can't be used to reach an internal host.
- **Required:** no.
- **Default:** unset (the proxy variables are ignored and Bulwark connects directly).
- **When to set it:** when the server has no direct internet access and has to go through a proxy. Set it to `1`, together with the proxy:

  ```env
  NODE_USE_ENV_PROXY=1
  HTTPS_PROXY=http://proxy.internal:3128
  NO_PROXY=localhost,127.0.0.1,stalwart
  ```

  List Stalwart in `NO_PROXY` when Bulwark reaches it on an internal address, such as the `stalwart` service name in Docker Compose. `NODE_OPTIONS=--use-env-proxy` does the same as `NODE_USE_ENV_PROXY=1`.

### `NODE_EXTRA_CA_CERTS`

- **Purpose:** a Node.js variable: a PEM file of extra certificates to trust. The server checks every sign-in against the JMAP server itself, so it must trust the mail server's certificate from inside the container, not only from the browser.
- **Default:** unset (the system trust store only).
- **When to set it:** when Stalwart uses a self-signed or private-CA certificate. Point it at that certificate or its CA, for example `/certs/mail-ca.pem`. Without it, calendar subscriptions and other server-side features fail with "Not authenticated".

## Brand logos (BIMI)

### `BIMI_REQUIRE_CERTIFICATE`

- **Purpose:** senders that publish a BIMI record and enforce DMARC get their logo as the sender icon, looked up by this server. From 1.26, it looks up the sender's main domain, and a subdomain only when the message's remote pictures may load.
- **Default:** `false` (a logo shows when only the DNS record backs it, as Yahoo does).
- **When to set it:** set to `true` to show only logos backed by a Verified Mark or Common Mark Certificate, as Gmail and Apple Mail do.

## Composing mail

### `SUB_ADDRESSING_ENABLED`

- **Purpose:** lets users add a tag such as `+shop` to the address in the composer's **From** menu.
- **Default:** `true`. A saved `features.subAddressingEnabled` in `policy.json` takes priority.

## Sender check

### `TRUSTED_AUTHSERV_IDS`

- **Purpose:** mail servers whose sender checks (the Authentication-Results header) Bulwark may show, besides your Stalwart's own. Same as **Trusted mail servers** in the admin dashboard under Server > Sender check, and a value saved there wins.
- **Required:** no.
- **Default:** empty. Only results your Stalwart wrote count; mail from any other server gets no verdict.
- **Format:** hostnames separated by commas or spaces, exactly as each server writes them at the start of its Authentication-Results header. No wildcards: an entry that isn't a hostname trusts nothing, and the admin dashboard refuses it. Example: `mx.google.com,gateway.example.com`.
- **When to set it:**
  - Accounts on another JMAP server, or on Gmail or an IMAP server behind legacy-proxy: list that server's name, for Gmail `mx.google.com`.
  - A provider that writes its Authentication-Results above its own Received line, such as GMX: list both its name and the host after `by` in its Received line, for GMX `TRUSTED_AUTHSERV_IDS="gmx.net mx-ha.gmx.net"`.
  - A filtering gateway in front of Stalwart: list the gateway's name. Stalwart must not add its own results to what the gateway relays, or those come first. In Stalwart, under SMTP DATA Stage, Add Headers, make Authentication-Results false for the gateway's addresses (`remote_ip`). Keep it on for everyone else, or let only the gateway reach port 25, or a sender can write the gateway's header themselves.
- **How it's checked:** a listed server's results count only when they are the newest Authentication-Results in the message and every server that handled the message after them is your Stalwart or in the list. A server that took the message in from another one counts by the name after `by` in its Received line, so a hop such as `by localhost` has to be listed too. When no Received line sits above the results, they count only when the Received line right below them is a listed server taking the message in. Mail from an imported file never gets a verdict.
- **Lite:** reads `trustedAuthservIds` in `config.json` as an array of hostnames or a string separated by commas or spaces.

### `STALWART_SPAM_HEADERS`

- **Purpose:** shows the spam score and the AI verdict in the message details, read from the headers Stalwart adds to a message it receives (from 1.25). Same as **Show Stalwart's spam score** in the admin console under Server > Sender check.
- **Required:** no.
- **Default:** `false`, because someone with an account on the same server can forge these headers.
- **How it's checked:** only the headers directly below Stalwart's own Received line count, so a sender outside your server can't add them.
- **When to set it:** set to `true` when you trust the people with an account on your server and want to see why mail was filed as spam.
- **Lite:** reads `stalwartSpamHeaders` in `config.json`. From 1.26, each user can also turn it on or off in Settings > Reading, for the browser they are using.

## Remote pictures

### `REMOTE_CONTENT_PROXY_URL`

- **Purpose:** a proxy of your own that fetches the pictures for [Remote pictures through this server](/docs/guides/admin#features-and-settings), so senders see the proxy. Set `REMOTE_CONTENT_PROXY_KEY` or `REMOTE_CONTENT_PROXY_KEY_FILE` too, which Bulwark sends as a bearer token.
- **Required:** no.
- **Default:** unset, and Bulwark fetches the pictures itself.
- **When to set it:** when you run such a proxy. Use https unless it is on your own network. The proxy connects to addresses that mail senders chose, so it has to refuse private addresses itself, after its DNS lookup and on every redirect.

## Logging

Values saved under **Server > Logging** in the admin console take priority over these variables. Remove the saved overrides to use the environment again.

### `LOG_FORMAT`

- **Purpose:** controls server log output format.
- **Allowed values:** `text` (colored, human-readable), `json` (structured)
- **Default:** `text`
- **When to set it:** use `json` for centralized log aggregation in containers and observability stacks.

### `LOG_LEVEL`

- **Purpose:** controls server log verbosity.
- **Allowed values:** `error`, `warn`, `info`, `debug`
- **Default:** `info`
- **When to set it:** increase to `debug` during troubleshooting; lower to `warn` or `error` in quieter production environments.

## Monitoring

Available from 1.20. All of them are off until set; the [monitoring guide](/docs/deployment/monitoring) explains what each one sends.

### `ERROR_REPORTING_DSN` _(from 1.20)_

- **Purpose:** the address (DSN) of a Sentry-protocol error tracker (Bugsink, GlitchTip, Sentry) for errors from browsers and from this server. Mail content is removed first.
- **Required:** no.
- **Default:** empty, which turns error reporting off. A value saved under **System > Monitoring** wins.
- **See also:** [Error reporting](/docs/deployment/monitoring#error-reporting).

### `ERROR_REPORTING_DSN_FILE` _(from 1.20)_

- **Purpose:** path to a file holding the DSN, for Docker or Kubernetes secrets. `ERROR_REPORTING_DSN` wins when both are set.

### `ERROR_REPORTING_SAMPLE_RATE` _(from 1.20)_

- **Purpose:** share of errors sent to the tracker, from `0` to `1`.
- **Default:** `1` (every error, within the rate limits).

### `ERROR_REPORTING_ENVIRONMENT` _(from 1.20)_

- **Purpose:** the environment name the tracker shows, such as `staging`.
- **Default:** `production`.

### `METRICS_TOKEN` _(from 1.20)_

- **Purpose:** turns on Prometheus metrics at `/api/metrics`; the scraper sends it as a bearer token.
- **Required:** no.
- **Default:** unset, and `/api/metrics` answers 404.
- **When to set it:** when Prometheus should scrape Bulwark. Scrape every replica. Read at startup.
- **See also:** [Metrics](/docs/deployment/monitoring#metrics).

### `METRICS_TOKEN_FILE` _(from 1.20)_

- **Purpose:** path to a file holding the metrics token. `METRICS_TOKEN` wins when both are set. From 1.26, a changed file counts after 30 seconds at most.

### `OTEL_EXPORTER_OTLP_ENDPOINT` and the other `OTEL_*` variables _(from 1.20)_

- **Purpose:** OpenTelemetry tracing over OTLP/HTTP. Tracing starts when `OTEL_EXPORTER_OTLP_ENDPOINT` or `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` is set, unless `OTEL_SDK_DISABLED=true` or `OTEL_TRACES_EXPORTER` leaves out `otlp`. `OTEL_SERVICE_NAME` defaults to `bulwark-webmail`; the exporter and the SDK read the other standard variables (`OTEL_EXPORTER_OTLP_HEADERS`, `OTEL_RESOURCE_ATTRIBUTES`, `OTEL_TRACES_SAMPLER`, ...).
- **Default:** unset; the OpenTelemetry SDK isn't loaded.
- **See also:** [Tracing](/docs/deployment/monitoring#tracing).

## Branding: icons and favicon

### `FAVICON_URL`

- **Purpose:** custom favicon shown in the browser tab.
- **Required:** no.
- **Default:** Bulwark favicon (`/branding/Bulwark_Favicon.svg`).
- **Accepted values:** absolute URL or path relative to `public/`.
- **Supported formats:** SVG (recommended), PNG, ICO.
- **Recommended size:** 32×32px minimum, 512×512px maximum. SVG is preferred for crisp scaling.

### `PWA_ICON_URL`

- **Purpose:** source image used to auto-generate the PWA install icons (192×192 and 512×512 PNG, plus maskable variants).
- **Required:** no.
- **Default:** falls back to `FAVICON_URL`, then to the default Bulwark icons.
- **Accepted values:** absolute URL or path relative to `public/`.
- **Supported formats:** SVG (recommended for best quality) or PNG (≥512×512px recommended).

### `NOTIFICATION_BADGE_URL` _(from 1.22)_

- **Purpose:** the small mark Android shows in the status bar for push notifications.
- **Required:** no.
- **Default:** the Bulwark mark, not the PWA icon.
- **Accepted values:** absolute URL or path relative to `public/`. Can also be set per domain in the domain branding.
- **Supported formats:** PNG, SVG or WebP, about 96×96px. Android draws only the image's shape, so use a white cut-out on a transparent background. An opaque icon shows as a solid blob.

### `PWA_THEME_COLOR`

- **Purpose:** color applied to the browser UI chrome when the app is installed as a PWA (address bar, Android status bar).
- **Required:** no.
- **Default:** `#ffffff`
- **Example:** `#3b82f6`

### `PWA_BACKGROUND_COLOR`

- **Purpose:** background color shown on the PWA splash screen while the app is loading.
- **Required:** no.
- **Default:** `#ffffff`
- **When to set it:** match your app's main background color.

### `PWA_SCREENSHOT_MOBILE_URL` / `PWA_SCREENSHOT_DESKTOP_URL`

- **Purpose:** screenshots shown in the browser's richer install dialog (Chrome on Android, for instance). Resized on the fly to what the manifest needs.
- **Required:** no.
- **Default:** bundled screenshots.
- **Accepted values:** absolute URL or path relative to `public/`. Both can also be overridden per hostname through `DOMAIN_BRANDING`.

## Branding: logos

### `APP_LOGO_LIGHT_URL`

- **Purpose:** logo shown in the sidebar on light backgrounds (main app, after login).
- **Required:** no.
- **Default:** empty (no sidebar logo).
- **Accepted values:** absolute URL or path relative to `public/`.
- **Supported formats:** SVG (recommended), PNG, WebP.
- **Recommended size:** 24×24px minimum, 128×128px maximum. Displayed at up to 32×32px.

### `APP_LOGO_DARK_URL`

- **Purpose:** logo shown in the sidebar on dark backgrounds (main app, after login).
- **Required:** no.
- **Default:** empty (falls back to `APP_LOGO_LIGHT_URL` if set, otherwise no logo).

## Branding: fonts

### `THEME_FONTS` _(from 1.23)_

- **Purpose:** font files on this site that themes can use. A theme names the family, for example in `--font-sans`. Same as Admin > Branding > Fonts.
- **Required:** no.
- **Default:** empty (no extra fonts).
- **Format:** a JSON list of `{ family, src, weight?, style?, unicodeRange? }`. Each `src` is a path on this site ending in `.woff2`, `.woff`, `.ttf` or `.otf`. A variable font takes a weight range like `100 900`.
- **Domains:** fonts apply to every domain.
- **Example:** `[{"family":"Source Sans 3","src":"/brand/fonts/source-sans-3.woff2","weight":"200 900"}]`

## Login page customization

### `LOGIN_LOGO_LIGHT_URL`

- **Purpose:** logo shown on light backgrounds on the login page.
- **Required:** no.
- **Default:** Bulwark light logo.
- **Recommended size:** 32×32px minimum, 512×512px maximum. Displayed at 64×64px.

### `LOGIN_LOGO_DARK_URL`

- **Purpose:** logo shown on dark backgrounds on the login page.
- **Required:** no.
- **Default:** Bulwark dark logo.

### `LOGIN_COMPANY_NAME`

- **Purpose:** company or organization name shown under the sign-in card on the login page.

### `LOGIN_IMPRINT_URL`

- **Purpose:** adds an imprint / legal notice link to the login page.

### `LOGIN_PRIVACY_POLICY_URL`

- **Purpose:** adds a privacy policy link to the login page.

### `LOGIN_WEBSITE_URL`

- **Purpose:** adds a website link to the login page.

### `LOGIN_USERNAME_PLACEHOLDER`

- **Purpose:** the placeholder of the email field on the login page, such as `user@company.example`. It replaces the translated example in every language.
- **Default:** unset; each language shows its own translated example.
- **When to set it:** show users your own address format instead of a generic example domain.

### `LOGIN_FORGOT_PASSWORD_URL`

- **Purpose:** a "Forgot your password?" link under the password field on the login page. It opens in a new tab. Bulwark only links there: it resets no password itself. Same as **Forgot password URL** in the admin dashboard under Branding > Company information, which can also set it per domain.
- **Default:** unset shows no link. The link also stays hidden while the login page shows no password field, such as on the single sign-on card.
- **Accepted values:** an http(s) URL. Any other value shows no link.
- **When to set it:** your users reset a password somewhere else, such as an account portal or your identity provider's reset page.

### `LOGIN_WELCOME_TITLE` / `LOGIN_WELCOME_TEXT`

- **Purpose:** your own words to users on the login page: in the sign-in card under the heading, or beside the card with `LOGIN_LAYOUT=split` on screens 1024px and wider. Same as **Welcome title** and **Welcome text** in the admin dashboard under Branding > Login page, which can also set them per domain.
- **Default:** unset shows nothing. Either one can be set without the other. Not shown while adding another account.
- **Accepted values:** plain text, one version for all languages. In the text, an empty line starts a new paragraph, and a written `\n` counts as a line break. `**bold**`, `*italic*` and `[links](https://example.com)` with an http(s) or mailto address work. HTML is shown as text. Available in Bulwark releases after 1.26.4.
- **When to set it:** to introduce your service, or to show service, privacy or support information before users sign in.

### `SOURCE_CODE_URL`

- **Purpose:** where users get the source code of this build, linked from Settings > About.
- **Default:** unset (the upstream repository).
- **When to set it:** Bulwark is AGPL-3.0-only. If you run a modified build, point this at the source of exactly what you deploy (your fork, at the deployed commit). Only http(s) URLs are used.

### `ACCESSIBILITY_STATEMENT_URL` / `ACCESSIBILITY_FEEDBACK_URL` / `HELP_URL` / `EASY_READ_URL` / `SIGN_LANGUAGE_URL`

- **Purpose:** accessibility and help links. Each shows on the login page, in the settings sidebar and in the account menu, in the same place on every page (WCAG 3.2.6).
- **Default:** unset hides the link.
- **Accepted values:** http(s) URLs. The feedback link may also be an email address.
- **When to set it:** public bodies in Germany need the statement and a way to report barriers on every page (BITV 2.0 §7). Easy-read and sign-language pages are for the same audience.

### `ACCOUNT_MANAGEMENT_URL` / `ACCOUNT_MANAGEMENT_LABEL`

- **Purpose:** a link under Authentication in Settings > Account to the mail server's own account page, where users turn on 2FA and make app passwords. `ACCOUNT_MANAGEMENT_LABEL` sets the link text.
- **Default:** unset hides the link. Without a label the link reads "Manage account security (2FA, app passwords)", translated.
- **Accepted values:** an http(s) URL, or a path on the webmail's own host such as `/account/`.
- **When to set it:** mostly for Bulwark Lite, which has no Password & sign-in page. Stalwart's Account Manager at `/account/` works on the webmail's host once that host has its own OAuth client for the Account Manager.

### `LOGIN_LOGO_MAX_HEIGHT` / `LOGIN_LOGO_MAX_WIDTH`

- **Purpose:** cap the rendered size of the login logo. Any CSS length (`96px`, `8rem`).
- **Default:** unset; the logo renders at its natural size inside a 64×64 box.
- **When to set it:** a wide wordmark, which otherwise renders about 13px tall.

### `LOGIN_LAYOUT`

- **Purpose:** how the login form sits on the page. `centered` puts it in a card over the background; `split` puts it in a panel at the side and lets the background fill the rest of the screen.
- **Default:** `centered`.
- **Accepted values:** `centered`, `split`. Screens narrower than 1024px always get the card.
- **When to set it:** `split` with a background picture, for a sign-in page that shows off the picture.

### `LOGIN_BACKGROUND_LIGHT_URL` / `LOGIN_BACKGROUND_DARK_URL`

- **Purpose:** a picture behind the login form, one for light and one for dark mode. Also set and uploaded in Admin > Branding > Login page, per domain if needed.
- **Default:** unset; the page uses the app's sidebar colour with a faint wash of the brand colour.
- **Accepted values:** a path on this site or an http(s) URL. Dark mode falls back to the light picture.

### `LOGIN_BACKGROUND_DIM` / `LOGIN_BACKGROUND_BLUR`

- **Purpose:** darken and blur the login background so a bright or busy picture doesn't compete with the form.
- **Default:** `0`.
- **Accepted values:** dim 0 to 80 (percent), blur 0 to 24 (px). Larger values are capped.

### `LOGIN_SHOW_HEADING` / `LOGIN_SHOW_SUBTITLE` / `LOGIN_SHOW_TOTP`

- **Purpose:** hide parts of the login page: the heading (the app name), the subtitle, and the optional "I have a 2FA code" toggle.
- **Default:** all `true`.
- **When to set it:** turn the heading and subtitle off when the logo already reads as the brand. Turn the TOTP toggle off when authentication lives in an external directory with no server-side TOTP; a server that requires TOTP still asks for it.

### `LOGIN_SHOW_TOKEN_LOGIN`

- **Purpose:** offers "Sign in with an access token" on the login form, which signs in with Bearer auth instead of a password.
- **Default:** `false`
- **When to set it:** for JMAP servers that authenticate API tokens instead of passwords, such as Fastmail (`JMAP_SERVER_URL=https://api.fastmail.com`).

### `DESKTOP_BROWSER_SIGN_IN`

- **Purpose:** lets users sign in to the desktop app through the webmail in their browser. This is **Desktop app: sign in with the browser** under **Server > Login page**.
- **Default:** `true` in full webmail. Set to `false` to turn off this handoff. `BROWSER_SESSION_SIGN_IN` controls how long a browser sign-in lasts.

### `LOGIN_SHOW_REMEMBER_ME`

- **Purpose:** show the "Remember me" checkbox on the login form.
- **Default:** `false` (every sign-in is remembered without asking).
- **When to set it:** set to `true` when users should choose, for example on shared computers. A sign-in with the box unticked then ends at the next reload, or when the browser closes with `BROWSER_SESSION_SIGN_IN`.

### `BROWSER_SESSION_SIGN_IN`

- **Purpose:** with the "Remember me" box shown, a sign-in made with it unticked lasts until the browser closes instead of ending at the next reload. It survives reloads and new tabs. Its cookies have no expiry, so the browser drops them when it closes. Applies to password, two-factor, access token and SSO sign-ins.
- **Default:** `false` (an unticked sign-in ends at the next reload or in a new tab).
- **Accepted values:** `true` or `false`. Has no effect without `SESSION_SECRET`. Available in Bulwark releases after 1.21.0.
- **When to set it:** when users expect the box to work as in most webmail, where unticked means "until I close the browser". A browser set to restore the last session on start may keep session cookies.

### `DOMAIN_BRANDING`

- **Purpose:** per-hostname overrides for the branding fields above when one deployment serves several hostnames. Matched on the request `Host` (or `X-Forwarded-Host`); `*.example.com` matches any subdomain. Exact matches win over wildcards.
- **Format:** a JSON array of objects, each with `host` and any subset of `appName`, `appShortName`, `appDescription`, `faviconUrl`, `pwaIconUrl`, `pwaThemeColor`, `pwaBackgroundColor`, `appLogoLightUrl`, `appLogoDarkUrl`, `loginLogoLightUrl`, `loginLogoDarkUrl`, `loginCompanyName`, `loginImprintUrl`, `loginPrivacyPolicyUrl`, `loginWebsiteUrl`, `loginUsernamePlaceholder`, `loginForgotPasswordUrl`, `loginWelcomeTitle`, `loginWelcomeText`, `pwaScreenshotMobileUrl`, `pwaScreenshotDesktopUrl`, `accessibilityStatementUrl`, `accessibilityFeedbackUrl`, `helpUrl`, `easyReadUrl`, `signLanguageUrl`, and `palette` for the [button colours](/docs/deployment/hosting-providers#branding-per-web-address).
- **Sign-in server:** `loginServerId` (from 1.25) is the `id` of a `JMAP_SERVERS` entry. The login page on that host offers this server only, for example `{"host":"mail.org1.com","loginServerId":"org1"}`. An id that isn't in the list, or that belongs to an `extraAccountOnly` server, is ignored with a line in the log. It decides what the host offers and is no access rule. See [One sign-in provider per web address](/docs/deployment/hosting-providers#one-sign-in-provider-per-web-address).
- **When to set it:** stateless deployments; the admin console manages the same list.

## Several instances

See [Running several instances](/docs/deployment/multi-instance) for the setup.

### `REDIS_URL`

- **Purpose:** a Redis-protocol server (Valkey, Redis 5+, KeyDB, Dragonfly) that every replica shares: admin config and policy, plugins, themes, branding, synced settings, plugin credentials, sign-in limits, pairing and hand-off codes, admin sessions and the audit log.
- **Required:** no. Without a URL in `REDIS_URL` or `REDIS_URL_FILE`, Bulwark uses local files under `/app/data`.
- **Format:** `redis://:password@host:6379/0`, or `rediss://` for TLS.
- **When to set it:** to run two or more replicas behind a load balancer. The server needs `maxmemory-policy noeviction` and persistence (AOF or RDB).

### `REDIS_URL_FILE`

- **Purpose:** path to a file holding the URL, for Docker or Kubernetes secrets. `REDIS_URL` wins if both are set.

### `REDIS_KEY_PREFIX`

- **Purpose:** prefix of every key Bulwark writes.
- **Default:** `bulwark:`
- **When to set it:** when several deployments share one store server.

### `SHARED_STORE_ALLOW_NO_PASSWORD`

- **Purpose:** allows a store URL without a password. Use only when this deployment alone can reach the store.
- **Default:** `false`. Bulwark refuses a URL without a password.

### `SHARED_STORE_EXPORT`

- **Purpose:** set to `1` with a store URL to export the stored data to an empty, writable volume and exit. Other files on the volume stay in place.
- **Default:** off.
- **When to set it:** [going back to one instance](/docs/deployment/multi-instance#going-back-to-one-instance). Run it as a one-off job with automatic restarts disabled and check for `Export from the shared store done` and exit status `0`. Keep the original environment, session secret and secret files, and keep the shared store intact until you can read saved settings and plugin credentials on the single instance. With `ADMIN_CONFIG_READONLY=true`, keep the mounted admin and plugin files separately. Remove `REDIS_URL`, `REDIS_URL_FILE` and `SHARED_STORE_EXPORT` before starting on the exported volume.

### Readiness check

`GET /api/ready` answers 200 when the instance can serve and 503 while it starts, can't read the admin configuration or can't reach the shared store. Use it as the Kubernetes readiness probe and keep `/api/health` as the liveness probe.

## Internationalization

### `NEXT_PUBLIC_DEFAULT_LOCALE` _(build-time)_

- **Purpose:** fallback UI locale when the visitor's `Accept-Language` header matches no supported locale and no preference cookie is set.
- **Default:** `en`. An unsupported value falls back to `en`.
- **Supported:** `ar`, `ca`, `cs`, `da`, `de`, `el`, `en`, `es`, `et`, `fa`, `fr`, `he`, `hu`, `it`, `ja`, `ko`, `lv`, `mn`, `nb`, `nl`, `nn`, `pl`, `pt`, `ro`, `ru`, `sk`, `sl`, `sv`, `th`, `tr`, `uk`, `vi`, `zh`, `zh-TW`.
- **Docker note:** build your own image with `--build-arg NEXT_PUBLIC_DEFAULT_LOCALE=de`.

### `NEXT_PUBLIC_LOCALE_PREFIX` _(build-time)_

- **Purpose:** controls how the locale appears in URLs (e.g., `/en/inbox` vs `/inbox`).
- **Allowed values:** `always` (always prefix), `as-needed` (only for non-default locales), `never` (never prefix).
- **Default:** `never`. An empty value counts as unset and gives `never`; any other value stops the build with an error.
- **When to set it:** set to `always` when using `NEXT_PUBLIC_BASE_PATH` to avoid `next-intl` rewrite loops. Bulwark Lite always builds with `always`.

## Subpath and reverse proxy mount

### `NEXT_PUBLIC_BASE_PATH` _(build-time)_

- **Purpose:** mount Bulwark under a URL prefix (e.g. `https://example.com/webmail`).
- **Required:** no.
- **Default:** empty (served from the root).
- **Build-time:** unlike most other variables, this is read at **build time** because Next.js bakes it into emitted asset URLs.
- **When to set it:** set this when fronting Bulwark with a reverse proxy that exposes it under a subpath. Pair with `NEXT_PUBLIC_LOCALE_PREFIX=always` and **do not** strip the prefix at the proxy. The app expects to receive requests under `/<base-path>/...` and serves all routes (`/<base-path>/api/...`, `/<base-path>/_next/static/...`, `/<base-path>/sw.js`, etc.) accordingly.
- **Docker note:** to use this with the published image, build your own with the build arg set:
  ```bash
  docker build --build-arg NEXT_PUBLIC_BASE_PATH=/webmail -t bulwark-webmail .
  ```

## Web push

### `NEXT_PUBLIC_PUSH_RELAY_URL` _(build-time)_

- **Purpose:** the relay that turns JMAP push into web push, so self-hosters need no VAPID keys or Firebase project of their own.
- **Default:** `https://notifications.relay.bulwarkmail.org`
- **When to set it:** point at your own relay ([github.com/bulwarkmail/relay](https://github.com/bulwarkmail/relay)) to avoid the hosted one. The admin console picks the relay from an admin-defined list at runtime; this variable sets the build-time default.
- **Docker note:** setting it with `-e` on the published image does nothing for browsers, which use the relay the bundle was built with, and the Dockerfile has no build argument for it. Add your relay under Features and settings > Push relays in the admin console, or add an `ARG`/`ENV` line for this variable before `next build` and build your own image.

## Demo mode

### `DEMO_MODE`

- **Purpose:** serve fixture data instead of talking to a mail server. Any credentials log in.
- **Default:** `false`
- **Note:** `DEMO_MODE=true` skips the setup wizard. No `JMAP_SERVER_URL` is needed.
- **When to set it:** demos and UI work. See [Demo mode](/docs/getting-started/demo-mode).

### `DEV_MOCK_JMAP` / `DEV_MOCK_JMAP_BULK` _(development only)_

- **Purpose:** `DEV_MOCK_JMAP=true` starts a mock JMAP server at `/api/dev-jmap` that accepts any username and password, with its own test data. `.env.dev.example` turns it on and points `JMAP_SERVER_URL` at it. `DEV_MOCK_JMAP_BULK=<n>` replaces the mock's messages with `n` generated ones, for performance work.
- **Default:** off.
- **Build-time:** the mock also needs `DEV_MOCK_JMAP` at build time, so it works under `npm run dev` or a build of your own. Release images and tarballs can't switch it on.

### `DEV_MOCK_JMAP_TODAY` _(development only)_

- **Purpose:** fixes the date the mock calendar counts from. Use `YYYY-MM-DD`.
- **Default:** today.

## Translation proxy

### `LIBRETRANSLATE_URL` / `LIBRETRANSLATE_API_KEY` / `LIBRETRANSLATE_API_KEY_FILE`

- **Purpose:** the address of your own LibreTranslate, through which plugins with the `translate` permission translate (the Translate plugin, for example). Message text goes only there. Without it translation is off, and plugins tell users to ask their administrator. The API key, when your LibreTranslate needs one, can come from a file instead.
- **Required:** no.
- **Default:** unset: no translation. Up to 1.23 Bulwark sent text to the public MyMemory service when this was unset; it no longer does.

### `TRANSLATION_PROVIDER`

- **Purpose:** turn translation off while `LIBRETRANSLATE_URL` is set.
- **Required:** no.
- **Default:** unset, which is the same as `libretranslate`: translation runs through `LIBRETRANSLATE_URL` when it is set. `off`, or any other value such as `mymemory` from older setups, turns translation off.
- **Limits:** each user can translate 30 times a minute and 300 times an hour, 5,000 characters at a time, counted across all instances through the shared store.

## Master-user impersonation

### `BULWARK_JWT_AUTH_SECRET` / `BULWARK_STALWART_MASTER_USER` / `BULWARK_STALWART_MASTER_PASSWORD` / `BULWARK_JWT_AUTH_ISSUER`

- **Purpose:** let a trusted platform mint a signed JWT that opens a user's mailbox through a Stalwart master account, without that user's password.
- **Default:** unset. The endpoint returns 404 until the first three are all set, so the feature is fully off by default. `BULWARK_JWT_AUTH_ISSUER` defaults to `platform-api/webmail`.
- **Files:** the first three also take `_FILE` variants: `BULWARK_JWT_AUTH_SECRET_FILE`, `BULWARK_STALWART_MASTER_USER_FILE` and `BULWARK_STALWART_MASTER_PASSWORD_FILE`.
- **Security:** this grants sign-in as any mailbox on the server. Treat the secret and the master password as root credentials. The whole flow is on the [impersonation](/docs/guides/impersonation) page.

## Embedded SSO and iframe

### `AUTO_SSO_ENABLED`

- **Purpose:** automatically start the OAuth flow on the login page without user interaction.
- **Required:** no.
- **Default:** `false`
- **Dependency:** requires `OAUTH_ENABLED=true` and `OAUTH_ONLY=true`.
- **With several servers:** it only starts on a host bound to one of them with `loginServerId` in [`DOMAIN_BRANDING`](#domain_branding).
- **When to set it:** set to `true` when embedding Bulwark in an iframe with automatic SSO managed by a parent portal, or to send users straight to the identity provider.

### `ALLOWED_FRAME_ANCESTORS`

- **Purpose:** sets the CSP `frame-ancestors` directive to allow embedding in an iframe.
- **Required:** no.
- **Default:** `'self'` only: no other site can frame the app. Bulwark always adds `'self'` (the PDF preview frames itself), and `'none'` in this variable means "no other site". The admin console and the setup wizard always send `'none'`.
- **When to set it:** set to the origin of the parent portal (e.g., `https://portal.example.com`).

### `NEXT_PUBLIC_PARENT_ORIGIN`

- **Purpose:** the portal origin for both incoming and outgoing `postMessage` events.
- **Required:** no.
- **Default:** empty (the postMessage bridge stays off). It neither sends to the parent nor listens for it.
- **When to set it:** for the [postMessage bridge](/docs/guides/embedded-sso#postmessage-bridge). Bulwark reads this at runtime. **Parent origin** on the admin console's **Authentication** page overrides the environment for both directions. Reload the embedded page after a change.

## Legacy build-time fallbacks

These variables still work, but they exist for compatibility with older deployments where values were baked into the frontend bundle at build time.

### `NEXT_PUBLIC_APP_NAME`

- **Purpose:** legacy fallback for `APP_NAME`.
- **Required:** no.
- **When to use it:** only if you still depend on build-time configuration.

### `NEXT_PUBLIC_JMAP_SERVER_URL`

- **Purpose:** legacy fallback for `JMAP_SERVER_URL` on the login page. It doesn't skip the setup wizard.
- **Required:** no.
- **When to use it:** only if you still depend on build-time configuration.

## Recommended patterns

### Small self-hosted setup

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
```

### Stalwart with encrypted persistent sessions

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
SESSION_SECRET=replace-with-a-random-secret
```

### Stalwart with cross-device settings sync

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
SESSION_SECRET=replace-with-a-random-secret
SETTINGS_SYNC_ENABLED=true
SETTINGS_DATA_DIR=/data/settings
```

### Multi-account with extension marketplace

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
SESSION_SECRET=replace-with-a-random-secret
SETTINGS_SYNC_ENABLED=true
EXTENSION_DIRECTORY_URL=https://extensions.bulwarkmail.org
ADMIN_PASSWORD=replace-with-a-strong-admin-password
```

### Custom PWA branding

```env
APP_NAME=Acme Mail
APP_SHORT_NAME=Acme
APP_DESCRIPTION=Acme Corporation webmail
JMAP_SERVER_URL=https://mail.acme.com
FAVICON_URL=/branding/acme-favicon.svg
PWA_ICON_URL=/branding/acme-icon.svg
PWA_THEME_COLOR=#0f172a
PWA_BACKGROUND_COLOR=#ffffff
APP_LOGO_LIGHT_URL=/branding/acme-logo-color.svg
APP_LOGO_DARK_URL=/branding/acme-logo-white.svg
```

### OAuth-only deployment

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
OAUTH_ENABLED=true
OAUTH_ONLY=true
OAUTH_CLIENT_ID=webmail
OAUTH_ISSUER_URL=https://id.example.com/realms/mail
```

### Non-Stalwart JMAP server

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
STALWART_FEATURES=false
```

### Embedded SSO in an iframe

```env
APP_NAME=Bulwark Webmail
JMAP_SERVER_URL=https://mail.example.com
OAUTH_ENABLED=true
OAUTH_ONLY=true
OAUTH_CLIENT_ID=webmail
OAUTH_ISSUER_URL=https://auth.example.com
SESSION_SECRET=replace-with-a-random-secret
AUTO_SSO_ENABLED=true
ALLOWED_FRAME_ANCESTORS=https://portal.example.com
COOKIE_SAME_SITE=none
NEXT_PUBLIC_PARENT_ORIGIN=https://portal.example.com
```

### Behind multiple reverse proxies

```env
JMAP_SERVER_URL=https://mail.example.com
SESSION_SECRET=replace-with-a-random-secret
TRUSTED_PROXY_DEPTH=2
```

## Using `*_FILE` variables with Docker secrets

Several variables that hold secrets accept a corresponding `*_FILE` variant pointing at a file containing the value: `SESSION_SECRET_FILE`, `OAUTH_CLIENT_SECRET_FILE`, `LIBRETRANSLATE_API_KEY_FILE`, `BULWARK_JWT_AUTH_SECRET_FILE`, `BULWARK_STALWART_MASTER_USER_FILE` and `BULWARK_STALWART_MASTER_PASSWORD_FILE`, `REDIS_URL_FILE`, `REMOTE_CONTENT_PROXY_KEY_FILE`, `ERROR_REPORTING_DSN_FILE` and `METRICS_TOKEN_FILE` (from 1.20), and `LOGIN_GRANT_SECRET_FILE` (from 1.22). `PLUGIN_SIGNING_KEY_FILE`, `PLUGIN_SIGNING_PQ_KEY_FILE` (from 1.23) and `LEGACY_PROXY_TOKEN_FILE` (from 1.26) work the same way without a plain variant. This is the recommended pattern when running under Docker Swarm, Kubernetes, or any orchestration platform that mounts secrets as files:

```yaml
services:
  bulwark:
    image: ghcr.io/bulwarkmail/webmail:latest
    volumes:
      - bulwark-data:/app/data
    environment:
      JMAP_SERVER_URL: https://mail.example.com
      SESSION_SECRET_FILE: /run/secrets/session_secret
      OAUTH_CLIENT_SECRET_FILE: /run/secrets/oauth_secret
    secrets:
      - session_secret
      - oauth_secret

volumes:
  bulwark-data:

secrets:
  session_secret:
    external: true
  oauth_secret:
    external: true
```

If both the env var (e.g., `SESSION_SECRET`) and the `_FILE` variant (e.g., `SESSION_SECRET_FILE`) are set, the env var takes precedence.

## Build and platform variables

- `GIT_COMMIT` - The commit shown after sign-in under **Settings > About**. Docker accepts it as a build argument. Local builds ask `git` if you leave it unset.
- `BULWARK_BUILD_SEED` - Give every platform of one build the same nonempty value. Change it for the next build. Docker accepts it as a build argument. Without it, each build gets a fresh ID and switching between replicas can trigger repeated update notices.
- `BULWARK_BUILD_ID` - Used internally during the build. The browser bundle gets the same ID as `NEXT_PUBLIC_BUILD_ID`.
- `NEXT_PUBLIC_BULWARK_DESKTOP` - The desktop build sets this to `1`. A regular webmail build compiles it to an empty string.
- `BULWARK_BUILD` - Build label in the telemetry heartbeat. Default `release`.
- `BULWARK_SOURCE_MAPS` _(from 1.20)_ - Read at build time (a Docker build argument). `1` builds browser source maps with debug IDs for an error tracker; the build moves them out of what ships (the Docker `sourcemaps` stage, or `SOURCEMAPS_OUT` for the Lite build) and fails if one would ship. Default off. See [Readable stack traces](/docs/deployment/monitoring#readable-stack-traces).
- `BULWARK_BASE_PATH` _(from 1.20)_ - Set in the image from the `NEXT_PUBLIC_BASE_PATH` build argument, for the Docker health check. Don't set it.
- `KUBERNETES_SERVICE_HOST` - Set by Kubernetes. The telemetry heartbeat reports the platform as `k8s` when it's present.
- `NODE_ENV` - `production` in the image. See [cookie defaults](#cookie_secure).
- `NEXT_TURBOPACK_ROOT` - Overrides the Turbopack root folder for `next build` and `next dev`. Default: the project folder.
- `NEXT_PUBLIC_APP_VERSION`, `NEXT_PUBLIC_GIT_COMMIT`, `NEXT_PUBLIC_DEV_MOCK_JMAP`, `NEXT_PUBLIC_BULWARK_LITE`, `NEXT_PUBLIC_LITE_BUILD_ID` and `NEXT_PUBLIC_LITE_TARGET` - Filled in by the build itself (the version from the `VERSION` file, the others from the variables above and the Lite build). Don't set them.
- `NEXT_RUNTIME` and `NEXT_TELEMETRY_DISABLED` - Belong to Next.js. The image turns Next.js telemetry off.

The test and tooling scripts read their own variables (`IT_*`, `A11Y_GUARD_*`, `PERF_GUARD_*`, `LITE_SMOKE_*`, `CI` and a few more). They have no effect on a running server. The Lite build reads its `LITE_*` inputs, which the [static hosting](/docs/deployment/static) page covers.
