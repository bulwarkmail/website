---
title: Authentication
description: "Password sign-in, single sign-on with Stalwart or with your own identity provider, and how sessions and sign-out work."
edition: full
editionNote: "This page covers sign-in for Bulwark (not Lite). Lite signs in with a password and a two-factor code, or with Stalwart's own sign-in when Stalwart serves it."
---

# Authentication

People sign in to Bulwark with their Stalwart account, without any setting. You can add single sign-on through Stalwart, or through a provider such as Keycloak or authentik.

| You want | Do this |
| --- | --- |
| Sign-in with address and password | nothing, it is the default |
| Two-factor authentication, passkeys and single sign-on from Stalwart itself | [Set up with Stalwart](#single-sign-on-with-stalwart), one button |
| Sign-in through Keycloak, authentik, Entra ID or another provider | [Your own identity provider](#single-sign-on-with-your-identity-provider) |
| No password form at all | [Only single sign-on](#only-single-sign-on), after the above works |
| Bulwark inside another web app | [Embedded SSO](/docs/guides/embedded-sso) |

## Basic authentication

People enter their email address and password, and Bulwark checks them against Stalwart through JMAP. Bulwark writes no password to disk. Sign-ins are remembered for 30 days in an encrypted cookie; see [Remember me](#remember-me).

### Changing the password from Bulwark

1. Log into Bulwark.
2. Open **Settings → Password & sign-in → Change password**.
3. Enter the current password, then the new password twice.
4. Click **Change password**.

If the section is missing or you receive an error, the administrator hasn't enabled these Stalwart permissions:

- **Settings: Get account password settings** and **Settings: Update account password settings** - password change.
- **JMAP: Retrieve sender identity details**, **JMAP: Modify existing sender identities** and **JMAP: Track changes to identities since a given state** - identity sync in the composer.

See [Account Security](/docs/guides/account-security) for the full permission matrix.

### Access tokens

For JMAP servers that take API tokens instead of passwords, such as Fastmail, the login form can offer **Sign in with an access token**. Turn it on with `LOGIN_SHOW_TOKEN_LOGIN=true` or the **Show access token sign-in** toggle under **Server > Login page** in the admin console. Bulwark then sends the token as a Bearer token.

### App passwords

Many clients don't support OAuth: IMAP and SMTP clients want a username and a password, and so does most CalDAV software. Users create a separate password for each of them under Settings → Password & sign-in → App passwords.

An optional IP allowlist limits the addresses an app password works from. App passwords go through Stalwart's JMAP `x:` methods.

## Single sign-on with Stalwart

Stalwart can sign people in on its own page, with two-factor authentication and passkeys.

1. In Bulwark's admin console, open **Authentication**.
2. Under **OAuth / OpenID Connect**, click **Set up with Stalwart** and enter a Stalwart administrator when the dialog asks.
3. Open Bulwark in a private window. The sign-in page has **Sign in with SSO**. Click it, sign in on Stalwart's page, and the inbox opens.

```picture
name: admin-single-sign-on
alt: The Authentication page in the admin console with single sign-on on, the client ID bulwark-webmail and the issuer https://mail.example.com
width: 728
1 | 69.1 | 13.9 | Registers Bulwark with Stalwart and fills in the fields below
2 | 86.8 | 41.5 | Hides the password form
3 | 14 | 69.3 | For another provider, type its client ID and issuer URL yourself
```

### Stalwart 1.0 as the provider

What the button does, and what to know when you do it by hand (see also the [admin guide](/docs/guides/admin#oauth-auto-setup)):

- Stalwart only accepts a client id it knows, so Bulwark's client id has to be registered before anyone signs in.
- Not every client reaches the account's Stalwart settings (password, two-factor, app passwords). The client has to allow Stalwart's `security` and `settings` scopes (or `full`), and Bulwark has to ask for them. The setup does both. A client with only the scopes `mail`, `contacts`, `calendars` and `files` works for mail, contacts, calendars and files, but the account security settings stay unavailable.
- Bulwark Mobile has its own client, `bulwark-mobile`, which the setup registers too, with the same access as the webmail's client, no secret and the redirect URI `org.bulwarkmail.mobile:/auth/callback`. Creating it by hand works the same way.
- Bulwark asks for the scopes the provider lists and leaves out `email` and `profile` where Stalwart doesn't offer them. Stalwart's own scopes are the exception: Bulwark asks for them only when they are in `OAUTH_SCOPES` or `OAUTH_EXTRA_SCOPES`, because Stalwart refuses a sign-in that asks for a scope the client may not use. The setup adds the ones it allowed to **Extra scopes**, or to **Scopes** when that is set.

Sign-ins with a password and a two-factor code also run on OAuth tokens, through the same client. [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart) covers what works before the client is registered.

#### SSO with Stalwart

1. On the admin **Authentication** page, click **Set up with Stalwart**. The dialog fills in the issuer URL from Stalwart's discovery document.
2. Stalwart doesn't let the token of your webmail session manage OAuth clients, so the dialog asks for a Stalwart admin sign-in: a username with its password or app password, or an API key. With two-factor authentication on, the password alone doesn't work: create an app password in Stalwart under `/account` > Credentials, enter it, and delete it after the setup. Bulwark sends it only to your configured Stalwart server, for this setup, and doesn't store it.
3. Everyone who is signed in has to sign in again. Until they do, the server log shows `Token refresh failed` with `invalid_grant`.
4. The clients get `security` and `settings` besides the data scopes. **Allow full access** in the dialog adds Stalwart's `full` scope, which a Stalwart superuser needs to open Bulwark's admin console through SSO. Every user's webmail token can then do everything their account can, so leave it off unless you need it. Running the setup again without it takes `full` away from the clients and from **Extra scopes** in one go.
5. Signing out of SSO returns to Bulwark's login page. The setup registers that page with Stalwart and saves it as **Post-logout redirect URI**, unless one was set already. It skips this for a webmail origin on plain HTTP.

Passkeys:

- A Stalwart passkey belongs to Stalwart's own address, so on the webmail it only works through **Sign in with SSO**, never in the password form.
- Users register passkeys in Stalwart's `/account` portal. Bulwark's settings don't offer it.

The setup turns **Revoke tokens on sign-out** off, unless you set it yourself in the admin console or with `OAUTH_REVOKE_ON_SIGN_OUT`. With it on, Stalwart removes Bulwark's grant when a user signs out, so the next SSO sign-in shows the consent screen again (see [Signing out](#signing-out)).

## Single sign-on with your identity provider

Two programs have to trust the provider. **Bulwark** sends people to it, and **Stalwart** accepts the access token they come back with, because the browser reads the mail from Stalwart with that token. Most failed setups miss the second half.

The example uses Keycloak at `https://login.example.com` with a realm named `mail`, Stalwart at `https://mail.example.com` and Bulwark at `https://webmail.example.com`. It was tested with Keycloak 26.4, Stalwart 1.3.2 and Bulwark 1.25.1. authentik, Entra ID and others need the same pieces under other names.

Password sign-in to Bulwark stays on the page until the last step. Keep a Stalwart administrator that signs in without the provider, such as the [recovery administrator](https://stalw.art/docs/auth/directories/), before you change Stalwart's directory.

### 1. Create the client at the provider

In Keycloak, in the realm `mail`, create a client:

| Setting | Value |
| --- | --- |
| Client type | OpenID Connect |
| Client ID | `webmail` |
| Client authentication | On. Copy the secret from the **Credentials** tab |
| Authentication flow | Standard flow |
| Valid redirect URIs | `https://webmail.example.com/*` |
| Web origins | `https://webmail.example.com` |

Bulwark has one redirect URI per language, `https://webmail.example.com/<language>/auth/callback`, such as `https://webmail.example.com/en/auth/callback`. Keycloak takes the `*` for all of them. A provider without wildcards needs each one: the setup wizard lists them under **Redirect URIs** with a **Copy** button. With Bulwark under a path, the path comes first: `https://example.com/webmail/en/auth/callback`.

```picture
name: sso-redirect-uris
alt: The list of redirect URIs with one address per language and a button to copy it
width: 668
1 | 3 | 52.2 | The address to register at the identity provider
2 | 86.9 | 82.6 | Shows the addresses for the other languages
```

Then add the audience, the mark that a token is meant for the mail server. Open the client's **Client scopes** tab, the scope `webmail-dedicated`, **Add mapper**, **By configuration**, **Audience**:

| Setting | Value |
| --- | --- |
| Name | `stalwart-audience` |
| Included Custom Audience | `stalwart` |
| Add to access token | On |

Each person needs an email address at the provider that is their address in Stalwart.

### 2. Let Stalwart accept the provider

In Stalwart's web admin, open **Settings > Authentication > Directories** and create a directory of type OpenID Connect:

| Field | Value | Why |
| --- | --- | --- |
| `issuerUrl` | `https://login.example.com/realms/mail` | exactly as the provider writes it, a slash at the end included |
| `claimUsername` | `email` | the address decides which mailbox opens |
| `acceptedAudiences` | `stalwart` | the audience from step 1 |
| `unscopedTokens` | `full` | Keycloak's tokens carry no mail scopes, and Stalwart rejects such tokens by default. `full` lets people change their account settings in Bulwark; `interoperable` allows mail, contacts, calendars and files only |

Then choose this directory as the default one in Stalwart's authentication settings (`directoryId` on the `Authentication` object). The same over JMAP, as an administrator:

```json
{
  "using": ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"],
  "methodCalls": [
    ["x:Directory/set", { "create": { "kc": {
      "@type": "Oidc",
      "description": "Keycloak",
      "issuerUrl": "https://login.example.com/realms/mail",
      "claimUsername": "email",
      "acceptedAudiences": { "stalwart": true },
      "unscopedTokens": "full"
    } } }, "0"]
  ]
}
```

The answer has the directory's `id`. Put it into the second request:

```json
{
  "using": ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"],
  "methodCalls": [
    ["x:Authentication/set", { "update": { "singleton": { "directoryId": "<id>" } } }, "0"]
  ]
}
```

Restart Stalwart. From now on the accounts belong to the provider: Stalwart creates a mailbox the first time someone signs in, and refuses mail for an address until then. Create the accounts beforehand if mail should arrive from the start. One directory per domain needs a Stalwart Enterprise licence. [Stalwart's page on OpenID Connect](https://stalw.art/docs/auth/directories/oidc) has every option.

### 3. Tell Bulwark

In Bulwark's admin console, open **Authentication** and fill in **OAuth / OpenID Connect**:

| Field | Value |
| --- | --- |
| Enabled | On |
| OAuth only | Off, until step 5 |
| Client ID | `webmail` |
| Client secret | the secret from step 1 |
| Issuer URL | `https://login.example.com/realms/mail` |

If the provider's name leads to a private address from Bulwark's point of view, turn **Allow private endpoints** on as well. Save.

### 4. Test it in a private window

Open `https://webmail.example.com` in a private window. Under the password form is **Sign in with SSO**. Click it, sign in at the provider, and the inbox of that person opens.

```picture
name: login-card-sso
alt: The login page with the email and password fields and the Sign in with SSO button
width: 514
1 | 8.9 | 72.8 | Signs in with the mail password
2 | 8.9 | 88 | Goes to your identity provider
```

| What happens | What is missing |
| --- | --- |
| The provider says the redirect URI is invalid | the redirect URI for your language, or the wrong host name |
| You come back to Bulwark's sign-in page with an error | the client secret, or the issuer URL doesn't match the provider's exactly |
| The same error, and Bulwark's log says `invalid_client` although the secret is right | the provider wants the secret sent the other way: change **How the secret is sent** |
| The provider signs you in, but Bulwark says the mail server refuses the sign-in | step 2: the audience, `unscopedTokens`, or the directory isn't the default yet |
| Someone else's or an empty mailbox opens | the email address at the provider isn't the one in Stalwart |

### Only single sign-on

Once the test in step 4 works, turn on **OAuth only** in the admin console or set `OAUTH_ONLY=true`. This hides the password form and turns off password sign-in by default.

If some accounts still use passwords, turn on **Password fallback** (`OAUTH_PASSWORD_FALLBACK_ENABLED=true`). Users can then choose **Sign in with a password** below the SSO button. The API accepts password sign-in too.

### External identity providers

The steps above work for any provider with OpenID Connect discovery. `OAUTH_ISSUER_URL` is its issuer, such as `https://keycloak.example.com/realms/mail`. A phone app needs a redirect URI of its own, see [Mobile apps](/docs/features/mobile#sign-in-through-your-identity-provider).

### Configuration

The same settings exist as environment variables, for an install without the wizard:

```env
# Enable OAuth login (shows "Sign in with SSO" button)
OAUTH_ENABLED=true

# OAuth client ID registered with your identity provider
OAUTH_CLIENT_ID=webmail

# OAuth client secret (optional, for confidential clients)
OAUTH_CLIENT_SECRET=your-client-secret

# Or: read the secret from a file (Docker / Kubernetes secrets)
# OAUTH_CLIENT_SECRET_FILE=/run/secrets/oauth_secret

# Only if the provider refuses the client: send the secret in the header
# (client_secret_basic) or in the body (client_secret_post)
# OAUTH_TOKEN_ENDPOINT_AUTH_METHOD=client_secret_basic

# To only allow OAuth login (hides username/password form):
OAUTH_ONLY=true

# Optional: customize requested scopes
# OAUTH_SCOPES="openid profile email offline_access urn:ietf:params:jmap:core"
# OAUTH_EXTRA_SCOPES="custom-audience-scope"
```

What is saved in the admin console wins over the environment. The setup wizard saves its choice too: after a wizard without OAuth, `OAUTH_ENABLED=true` in the environment changes nothing, so turn it on in the console.

### Endpoint discovery

Bulwark reads the provider's endpoints from `/.well-known/oauth-authorization-server` or `/.well-known/openid-configuration`.

### Installed apps on Apple devices

On an iPhone or iPad Home Screen app, or a Safari web app on the Mac, the SSO sign-in may finish in Safari instead of the app. Safari then shows a six-digit code. Type it into the app within a few minutes. Never give the code to anyone.

### Signing out

When a user who signed in through the identity provider signs out, Bulwark revokes the refresh token, clears its cookies, and then sends the browser to the provider's `end_session_endpoint` (OpenID Connect RP-initiated logout). That ends the provider's own login session, so the next "Sign in with SSO" asks for credentials. The request carries `client_id` and, when the provider issued one at sign-in, `id_token_hint`. With the hint, Keycloak and most other providers sign the user out without asking to confirm.

- **Coming back to Bulwark:** by default the provider shows its own signed-out page. To send users back, register a post-logout redirect URI with the provider (in Keycloak, the client's "Valid post logout redirect URIs") and set the same value in `OAUTH_POST_LOGOUT_REDIRECT_URI`. A URI the provider doesn't have on file makes it refuse the logout. A host with [a sign-in provider of its own](/docs/deployment/hosting-providers#one-sign-in-provider-per-web-address) only sends it when the URI is on that host.
- **Shared providers:** if signing out of Bulwark should not sign users out of other apps on the same provider, set `OAUTH_END_SESSION=false`. Bulwark then only revokes its own tokens.
- **Providers without a logout endpoint:** if the provider's discovery document has no `end_session_endpoint` (Stalwart's own provider, for example), set its logout URL in `OAUTH_END_SESSION_URL`.
- **Keeping consent:** signing out revokes the refresh token. With `OAUTH_REVOKE_ON_SIGN_OUT=false` (**Revoke tokens on sign-out** in the admin console), Bulwark only drops it, so Stalwart 1.0 doesn't ask for consent again on the next sign-in. The token then stays valid at the provider until it expires.
- **Several accounts:** signing out of one account while others stay signed in keeps you in Bulwark and leaves the provider session alone, because the remaining accounts may use it. "Sign out of all accounts" clears every account first, then ends one provider session: the active account's, or else the first account that signed in through a provider. Accounts on the same provider share that session and are signed out with it. Accounts on other providers have their tokens revoked, but those providers' sessions stay open.
- **Expired sessions:** when Bulwark signs a user out because the session expired or the token was rejected, it leaves the provider session alone, so signing in again stays a single click.
- **Embedded mode:** inside an embedding portal, Bulwark leaves the provider to the portal and reports the sign-out through the iframe bridge.
- **Password sign-ins:** signing in with a password leaves no provider session behind, so sign-out never visits the provider for those accounts.

After signing out on purpose, the login page doesn't redirect to the provider automatically, even with `AUTO_SSO_ENABLED`.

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

Each account has its own JMAP session. Bulwark keeps the emails, contacts, calendar, filters and identities of each in memory, so switching is instant. Accounts can use different sign-in methods, for example one OAuth and one Basic Auth.

For full details, see [Multi-account Support](/docs/guides/multi-account).

## Two-factor authentication

When Stalwart has TOTP enabled, users are asked for a code from their authenticator app after the password step.

Users can enable or disable TOTP from Settings → Password & sign-in within Bulwark (through Stalwart's JMAP `x:` methods). A session that expires during TOTP setup doesn't log the user out partway through enrollment.

## Session security

- Sessions use secure, httpOnly cookies
- Session tokens follow Stalwart's JMAP session configuration
- Bulwark detects a wrong CORS setup and shows a detailed error message
- External content is blocked by default to protect privacy
- CSP, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy headers are set
