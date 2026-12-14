---
title: Authentication
description: Authentication methods supported by Bulwark.
order: 1
edition: full
editionNote: "This page covers sign-in for Bulwark (not Lite). Lite signs in with a password and a two-factor code, or with Stalwart's own sign-in when Stalwart serves it."
---

# Authentication

Users sign in with the email credentials that already exist in Stalwart. Basic auth is the default, and OAuth 2.0 / OIDC handles single sign-on. App passwords cover the clients that understand neither.

## Basic authentication

<img class="theme-light-only" src="/screenshots/light-login.webp" alt="The login page with the password form" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-login.webp" alt="The login page with the password form" width="5120" height="2880" />

Users enter their email address and password, and Bulwark checks them against Stalwart's user database through the JMAP authentication endpoint.

No password is written to disk anywhere on the Bulwark side. Sign-ins are remembered for 30 days in an encrypted cookie; see Remember me below.

### Changing the password from Bulwark

1. Log into Bulwark.
2. Open **Settings → Security → Change password**.
3. Enter the current password, then the new password twice.
4. Click **Change password**.

If the section is missing or you receive an error, the administrator hasn't enabled these Stalwart permissions:

- **Settings: Get account password settings** and **Settings: Update account password settings** - password change.
- **JMAP: Retrieve sender identity details**, **JMAP: Modify existing sender identities** and **JMAP: Track changes to identities since a given state** - identity sync in the composer.

See [Account Security](/docs/guides/account-security) for the full permission matrix.

### Access tokens

For JMAP servers that take API tokens instead of passwords, such as Fastmail, the login form can offer **Sign in with an access token**. Turn it on with `LOGIN_SHOW_TOKEN_LOGIN=true` or the **Show access token sign-in** toggle under **Server > Login page** in the admin console. Bulwark then sends the token as a Bearer token.

## OAuth 2.0 / OpenID Connect

OAuth2/OIDC with PKCE handles single sign-on. Run it alongside basic auth, or set `OAUTH_ONLY=true` to run it instead.

<img class="theme-light-only" src="/screenshots/light-login-sso.webp" alt="The login page with the Sign in with SSO button above the password form" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-login-sso.webp" alt="The login page with the Sign in with SSO button above the password form" width="5120" height="2880" />

### App passwords

Plenty of clients never learned OAuth. IMAP and SMTP clients want a username and a password, and so does most CalDAV software. Users generate a separate credential for each of them from Settings → Security → App passwords.

Each app password can carry an optional IP allowlist, so a credential handed to a backup box only works from that box. App passwords go through Stalwart's JMAP `x:` methods and need Stalwart 0.16.6 or newer, or 1.0.

### Configuration

Set these in Bulwark's environment (the container's environment, your Compose file, or `.env.local` for a source install):

```env
# Enable OAuth login (shows "Sign in with SSO" button)
OAUTH_ENABLED=true

# OAuth client ID registered with your identity provider
OAUTH_CLIENT_ID=webmail

# OAuth client secret (optional, for confidential clients)
OAUTH_CLIENT_SECRET=your-client-secret

# Or: read the secret from a file (Docker / Kubernetes secrets)
# OAUTH_CLIENT_SECRET_FILE=/run/secrets/oauth_secret

# To only allow OAuth login (hides username/password form):
OAUTH_ONLY=true

# Optional: customize requested scopes
# OAUTH_SCOPES="openid profile email offline_access urn:ietf:params:jmap:core"
# OAUTH_EXTRA_SCOPES="custom-audience-scope"
```

### Endpoint discovery

Bulwark discovers the endpoints from `/.well-known/oauth-authorization-server` or `/.well-known/openid-configuration`, so you don't configure them by hand.

### Stalwart 1.0 as the provider

When Stalwart signs users in itself, the quickest setup is **Set up with Stalwart** on the admin **Authentication** page (see the [admin guide](/docs/guides/admin#oauth-auto-setup)). Stalwart 1.0 is stricter than 0.16 here:

<img class="theme-light-only" src="/screenshots/light-admin-auth.webp" alt="The Authentication page in the admin console with OAuth / OpenID Connect turned on and the client ID and issuer filled in" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-auth.webp" alt="The Authentication page in the admin console with OAuth / OpenID Connect turned on and the client ID and issuer filled in" width="5120" height="2880" />

- It only accepts a client id it knows, so Bulwark's client id has to be registered before anyone signs in. 0.16 took any id.
- Not every client reaches the account's Stalwart settings (password, two-factor, app passwords). On Stalwart 1.0.3 and later the client has to allow Stalwart's `security` and `settings` scopes (or `full`), and Bulwark has to ask for them. On 1.0.0 to 1.0.2 the client has to be first-party. The setup does either, depending on the server. A client with only the scopes `mail`, `contacts`, `calendars` and `files` works for mail, contacts, calendars and files, but the account security settings stay unavailable.
- Bulwark Mobile has its own client, `bulwark-mobile`, which the setup registers too, with the same access as the webmail's client, no secret and the redirect URI `org.bulwarkmail.mobile:/auth/callback`. Creating it by hand works the same way.
- Bulwark asks for the scopes the provider lists and leaves out `email` and `profile` where Stalwart doesn't offer them. Stalwart's own scopes are the exception: Bulwark asks for them only when they are in `OAUTH_SCOPES` or `OAUTH_EXTRA_SCOPES`, because Stalwart refuses a sign-in that asks for a scope the client may not use. The setup adds the ones it allowed to **Extra scopes**, or to **Scopes** when that is set.

Sign-ins with a password and a two-factor code also run on OAuth tokens, through the same client. [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart) covers what works before the client is registered.

#### SSO with Stalwart 1.0.3 or later

1. On the admin **Authentication** page, click **Set up with Stalwart**. The dialog fills in the issuer URL from Stalwart's discovery document.
2. Stalwart 1.0.3 doesn't let the token of your webmail session manage OAuth clients, so the dialog asks for a Stalwart admin sign-in: a username with its password or app password, or an API key. With two-factor authentication on, the password alone doesn't work: create an app password in Stalwart under `/account` > Credentials, enter it, and delete it after the setup. Bulwark sends it only to your configured Stalwart server, for this setup, and doesn't store it.
3. Everyone who is signed in has to sign in again. Until they do, the server log shows `Token refresh failed` with `invalid_grant`.
4. The clients get `security` and `settings` besides the data scopes. **Allow full access** in the dialog adds Stalwart's `full` scope, which a Stalwart superuser needs to open Bulwark's admin console through SSO. Every user's webmail token can then do everything their account can, so leave it off unless you need it. Running the setup again without it takes `full` away from the clients and from **Extra scopes** in one go.
5. Signing out of SSO returns to Bulwark's login page. The setup registers that page with Stalwart and saves it as **Post-logout redirect URI**, unless one was set already. It skips this for a webmail origin on plain HTTP.

Passkeys:

- A Stalwart passkey belongs to Stalwart's own address, so on the webmail it only works through **Sign in with SSO**, never in the password form.
- Users register passkeys in Stalwart's `/account` portal. Bulwark's settings don't offer it.

The setup turns **Revoke tokens on sign-out** off, unless you set it yourself in the admin console or with `OAUTH_REVOKE_ON_SIGN_OUT`. With it on, Stalwart removes Bulwark's grant when a user signs out, so the next SSO sign-in shows the consent screen again (see [Signing out](#signing-out)).

### External identity providers

If your JMAP server delegates authentication to an external IdP (e.g., Keycloak, Authentik), set the issuer URL:

```env
OAUTH_ISSUER_URL=https://keycloak.example.com/realms/mail
```

### Installed apps on Apple devices

From the release after 1.22.1, on an iPhone or iPad Home Screen app, or a Safari web app on the Mac, the SSO sign-in may finish in Safari instead of the app. Safari then shows a six-digit code. Type it into the app within a few minutes. Never give the code to anyone.

### Signing out

When a user who signed in through the identity provider signs out, Bulwark revokes the refresh token, clears its cookies, and then sends the browser to the provider's `end_session_endpoint` (OpenID Connect RP-initiated logout). That ends the provider's own login session, so the next "Sign in with SSO" asks for credentials instead of signing the same person straight back in. The request carries `client_id` and, when the provider issued one at sign-in, `id_token_hint`. With the hint, Keycloak and most other providers sign the user out without asking to confirm.

- **Coming back to Bulwark:** by default the provider shows its own signed-out page. To send users back, register a post-logout redirect URI with the provider (in Keycloak, the client's "Valid post logout redirect URIs") and set the same value in `OAUTH_POST_LOGOUT_REDIRECT_URI`. A URI the provider doesn't have on file makes it refuse the logout.
- **Shared providers:** if signing out of Bulwark should not sign users out of other apps on the same provider, set `OAUTH_END_SESSION=false`. Bulwark then only revokes its own tokens.
- **Providers without a logout endpoint:** if the provider's discovery document has no `end_session_endpoint` (Stalwart's own provider, for example), set its logout URL in `OAUTH_END_SESSION_URL`.
- **Keeping consent:** signing out revokes the refresh token. With `OAUTH_REVOKE_ON_SIGN_OUT=false` (**Revoke tokens on sign-out** in the admin console), Bulwark only drops it, so Stalwart 1.0 doesn't ask for consent again on the next sign-in. The token then stays valid at the provider until it expires.
- **Several accounts:** signing out of one account while others stay signed in keeps you in Bulwark and leaves the provider session alone, because the remaining accounts may use it. "Sign out of all accounts" clears every account first, then ends one provider session: the active account's, or else the first account that signed in through a provider. Accounts on the same provider share that session and are signed out with it. Accounts on other providers have their tokens revoked, but those providers' sessions stay open.
- **Expired sessions:** when Bulwark signs a user out because the session expired or the token was rejected, it leaves the provider session alone, so signing in again stays a single click.
- **Embedded mode:** inside an embedding portal, Bulwark leaves the provider to the portal and reports the sign-out through the iframe bridge.
- **Password sign-ins:** signing in with a password leaves no provider session behind, so sign-out never visits the provider for those accounts.

After signing out on purpose, the login page doesn't redirect to the provider automatically, even with `AUTO_SSO_ENABLED`.

### Embedded SSO

If you need to embed Bulwark in an iframe with automatic SSO managed by a parent portal, see the [Embedded SSO guide](/docs/guides/embedded-sso).

## Remember me

Every sign-in is remembered. Credentials are encrypted with AES-256-GCM and stored in an httpOnly cookie with a 30-day expiry, so users stay signed in after closing the browser.

The cookie is encrypted with the session secret. If you don't set one, Bulwark generates it on first start and keeps it in the admin state directory (`data/admin-state`, a volume in the default `docker-compose.yml`). Keep that directory on a persistent volume, or every restart signs everyone out. To manage the secret yourself, or to share it between several instances, set it explicitly:

```env
# Generate with: openssl rand -base64 32
SESSION_SECRET=your-secret-key-here
```

To let users choose, show the "Remember me" checkbox with `LOGIN_SHOW_REMEMBER_ME=true` or the **Show remember me** toggle under **Server > Login page** in the admin console. Sessions then end with the browser unless the box is ticked.

The session secret is also used by settings sync and multi-account support.

## Multi-account support

Several accounts can be signed in at once: up to 50 when the server speaks HTTP/2, and 5 over HTTP/1.1, because each account holds a push connection and browsers allow only 6 connections per origin on HTTP/1.1. Users can add accounts via the account switcher in the sidebar (or the **Add account** button on the navigation rail) and switch between them.

Multi-account needs a session secret to persist sessions for each account. Bulwark generates one on first start; to set your own:

```env
SESSION_SECRET=your-secret-key-here
# Or: SESSION_SECRET_FILE=/run/secrets/session_secret
```

Each account maintains its own JMAP session, and per-account state (emails, contacts, calendar, filters, identities) is cached in memory for instant restoration when switching. Accounts can mix authentication methods, for example one OAuth account and one Basic Auth account.

For full details, see [Multi-account Support](/docs/guides/multi-account).

## Two-factor authentication

When Stalwart has TOTP enabled, users are asked for a code from their authenticator app after the password step.

Users can enable or disable TOTP from Settings → Security within Bulwark (requires Stalwart 0.16.6+ or 1.0). A session that expires during TOTP setup doesn't log the user out partway through enrollment.

## Session security

- Sessions use secure, httpOnly cookies
- Session tokens follow Stalwart's JMAP session configuration
- CORS misconfiguration is automatically detected with detailed error messages
- External content is blocked by default to protect privacy
- CSP, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy headers are set

## Next step

To run Bulwark inside a portal with silent sign-in, see [Embedded SSO](/docs/guides/embedded-sso). Every other setting the server reads is in the [environment reference](/docs/getting-started/configuration/environment-reference).
