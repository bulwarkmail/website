---
title: Upgrading to Stalwart 1.0
description: Which Stalwart versions Bulwark needs, what users see on an older server, how to move a 0.16 server, and which server settings to check.
edition: both
---

# Upgrading to Stalwart 1.0

Bulwark needs Stalwart 1.0.3 or newer. Releases after 1.22 don't work with Stalwart 0.16 or with Stalwart 1.0.0 to 1.0.2. This page covers what users see on an older server, the order of the move, the Stalwart settings some features depend on, and the differences from 0.16.

## On a server that is too old

Bulwark 1.23 and newer stops at sign-in on Stalwart 0.16 and says: "Bulwark needs Stalwart 1.0.3 or later. Update Stalwart, or use Bulwark 1.22 until then." It says so for every way of signing in: password, password and two-factor code, single sign-on, the desktop app, linking a phone and Bulwark Lite. Accounts that were signed in before the update are asked to sign in again and then see the same message.

Stalwart 1.0.0 to 1.0.2 look like 1.0.3 at sign-in. Bulwark names them where Stalwart's own answers show the version: a sign-in with a two-factor code, and **Set up with Stalwart** on the admin **Authentication** page. Other features may fail on them without that message.

Bulwark 1.22 is the last line that works with Stalwart 0.16 (0.16.6 or newer) and with Stalwart 1.0.0 to 1.0.2. Until the server runs Stalwart 1.0.3 or newer, run **1.22.4**: it is 1.22.2 with security fixes, published on 25 December 2026 for exactly these servers. With Docker, use the tag `1.22.4` or `1.22`; `latest` and `1` are the current release, which refuses the sign-in there.

- The 1.22 releases don't get every security fix of the current one, and nothing is promised about further ones, so don't put the move off.
- The admin console still offers the current release as an update. Leave it until the server runs Stalwart 1.0.3.

## Order of the move

1. If Bulwark is older than {{BULWARK_VERSION}}, update it to 1.22.4 first. Releases before {{BULWARK_VERSION}} don't work with Stalwart 1.0: sign-in with a two-factor code fails, Lite can't be installed as a Stalwart Application, the calendar stays empty, creating an event reports a failure after the server saved it, contacts lose their photos when they are saved, and sending stops after about 500 messages per account. Bulwark 1.22.4 works with 0.16 and 1.0 alike, so it can go first.
2. Move Stalwart to 1.0.3 or newer, as in the next section.
3. Register Bulwark with Stalwart.
4. Update Bulwark to the current release. [Updating](/docs/deployment/updating) has the steps for each install type.

## Moving from Stalwart 0.16

Stalwart 1.0 can't be installed over 0.16. Its migration tool, `stalwart-migrate`, copies the data of a 0.16 server into a new 1.0 data store, and you then start 1.0 on that store. Stalwart's own upgrade guide has the commands. For Bulwark, keep these in mind:

- **Don't start 1.0 on the 0.16 data store.** It refuses with "The data store was created by a Stalwart version prior to 1.0 and cannot be opened by this version", and before it refuses it may already have changed the RocksDB files, which 0.16 may then not open again. Take a snapshot of the volume or filesystem that holds the data directory (`/var/lib/stalwart` in the Docker image), or a backup of the database if the data store is external. `stalwart-cli snapshot` exports settings only, not mail.
- **Pin the image until you migrate.** `stalwartlabs/stalwart:latest` follows the newest release, so a `docker compose pull` on `latest` starts 1.x on the 0.16 store. Use the release line `stalwartlabs/stalwart:v0.16` until the move, and a line of 1.x after it, such as `v1.3`. Don't start a new server on `v1.0`: its web admin no longer loads there, because the bundle Stalwart downloads for it needs 1.2.4 or later.
- **Keep the same public URL.** Bulwark keys accounts, the cached mailbox, settings sync and push subscriptions on the server URL. The migration keeps ids and the change history, so with the same URL Bulwark carries on where it was, open tabs included, and only shows "Connection lost" while the server is down. With a new URL everyone signs in again, and the old accounts stay in the account list, pointing at a server that is gone.
- **Sign-ins with tokens end.** OAuth tokens are not migrated. Everyone who signed in with single sign-on, or with a password and a two-factor code, has to sign in again. If such an account was one of several in the account list, it disappears from the list without a message; add it again. Accounts that signed in with a password alone carry on.
- **Answer the migration's proxy question with the real count.** `stalwart-migrate` turns 0.16's `useXForwarded` into `clientIpSource: xForwardedFor` and asks how many proxies sit in front of Stalwart. [Client address](/docs/getting-started/stalwart-setup#client-address) explains the setting and the one setup where it locks Bulwark out.

Then register Bulwark with Stalwart, as in the next section. Calendar and contact apps that sync over CalDAV and CardDAV fetch their data once more after the move; Bulwark re-reads calendars and contacts once as well.

## Register Bulwark with Stalwart

Stalwart only signs in OAuth clients it knows, and a client reaches an account's Stalwart settings only with the scopes it is allowed. Bulwark has neither until you register it. After the move, or on a fresh server, do this once:

1. Open Bulwark's admin console, go to **Authentication**, and under **OAuth / OpenID Connect** click **Set up with Stalwart**.
2. Check the webmail origin and the Stalwart issuer URL in the **Auto-configure OAuth** dialog. The issuer is filled in from Stalwart's discovery document. It is Stalwart's public URL, which can be another host than the JMAP URL.
3. Enter a Stalwart admin sign-in when the dialog asks for it. Stalwart doesn't let the token of your webmail session manage OAuth clients, so the dialog asks every time. With two-factor authentication on, create an app password in Stalwart under `/account` > Credentials, use it here, and delete it after the setup. An API key works too.

Bulwark then registers `bulwark-webmail` with a secret, saves the client id, secret and issuer URL in its own configuration, and turns on single sign-on. The client is allowed `mail`, `contacts`, `calendars`, `files`, `security` and `settings`, and Bulwark asks for those Stalwart scopes from then on. **Allow full access** in the dialog allows `full` instead of `security` and `settings`, which only a superuser may do and which a superuser needs to open Bulwark's admin console through SSO. The setup also turns **Revoke tokens on sign-out** off unless you set it yourself, so users don't see Stalwart's consent screen after every sign-out. Everyone who is signed in has to sign in again. If you don't want the **Sign in with SSO** button, turn **Enabled** off again afterwards; two-factor sign-ins keep using the registered client.

Without this step:

- Password sign-ins work fully.
- Sign-ins with a password and a two-factor code work, through a client Bulwark registers for itself. Mail, contacts, calendars and files work, but the account security settings (password, two-factor, app passwords) say they are not available.
- Single sign-on through Stalwart doesn't work: Stalwart doesn't let a web app register its own redirect URI, so it needs the registered client.

With a read-only configuration (`ADMIN_CONFIG_READONLY`) the button is off. Create an `OAuthClient` in Stalwart by hand instead. Allow the scopes `mail`, `contacts`, `calendars` and `files`, plus `security` and `settings` (or `full`, superusers only), and add the Stalwart scopes you allowed, such as `urn:stalwart:oauth:scope:security urn:stalwart:oauth:scope:settings`, to `OAUTH_EXTRA_SCOPES`. To take `full` away by hand, allow `security` and `settings` on the client first, then change `OAUTH_EXTRA_SCOPES`, then remove `full` from the client; any other order breaks sign-in in between.

Add the redirect URI `https://<webmail host>/<locale>/auth/callback` for each language, and set `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` as on the [authentication](/docs/getting-started/configuration/authentication) page. To send users back to Bulwark after signing out, add `https://<webmail host>/login` to the client's `postLogoutRedirectUris` and set the same value in `OAUTH_POST_LOGOUT_REDIRECT_URI`. Without it, Stalwart shows its own signed-out page.

## Sharing and free/busy need directory queries

Stalwart answers directory lookups only when the administrator allows them. The setting is `allowDirectoryQueries` on the `Sharing` object, **Allow Directory Queries** in the web admin, and it is off by default. 0.16 had the same setting but didn't apply it to users with the default role, so a server that shared fine on 0.16 can stop after the move.

Without it:

- The share dialogs for folders, calendars, address books and files only offer the user's groups and the people who have shared something with them.
- Recipient autocomplete offers the same short list from the directory.
- Free/busy is not available, and the event editor says so.

With it, every signed-in user can list the accounts on the server. Bulwark works either way and says what is missing, so this is a privacy decision for your server.

To turn it on, use **Settings > Files & Sharing > Sharing** in the web admin, or the CLI:

```bash
stalwart-cli update Sharing --field allowDirectoryQueries=true
stalwart-cli create Action/ReloadSettings
```

Or over JMAP as an administrator:

```json
{
  "using": ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"],
  "methodCalls": [
    ["x:Sharing/set", { "update": { "singleton": { "allowDirectoryQueries": true } } }, "0"],
    ["x:Action/set", { "create": { "r": { "@type": "ReloadSettings" } } }, "1"]
  ]
}
```

If the settings reload reports an error, restart Stalwart; the new value applies after the restart.

## Sending has a limit per account

Stalwart keeps a submission record for every message sent over JMAP, and refuses to send once an account holds `maxSubmissions` of them: 500 by default. The web admin calls it **Submissions**, under **Settings > Email > Defaults**. Each account can override it in its **Quotas**, as **Maximum number of email submissions** (`maxEmailSubmissions`), under **Management > Directory > Accounts**.

Bulwark deletes the records of messages that were sent or cancelled, its own and those other clients left behind; a scheduled message keeps its record until it goes out. Other JMAP clients may not clean up, and a full account fails with "There are too many email submissions, please delete some before adding a new one." The fix is to raise the limit or remove it (`null`):

```bash
stalwart-cli update Email --field maxSubmissions=5000
stalwart-cli create Action/ReloadSettings
```

For one account:

```bash
stalwart-cli query Account --where name=jane --fields id
stalwart-cli update Account <account-id> --field quotas/maxEmailSubmissions=5000
```

An account's override applies at once. The server-wide value needs the settings reload, or a restart where the reload fails.

Stalwart only lists the last three days of submission records, so Bulwark finds older ones through the change history, which keeps an account's last 10,000 changes (`maxChangesHistory`). Records older than that are out of Bulwark's reach, and an account with a long history may need a higher limit.

## Lite on Stalwart

- Stalwart only installs a bundle that contains a `stalwart-app.json` manifest, which `bulwark-lite-stalwart.zip` carries from {{BULWARK_VERSION}} on. An older zip is refused, and Stalwart logs "Application bundle does not contain a manifest".
- Point the Application's `resourceUrl` at a tagged release, and run "update applications". On a fresh install, create the Application again, as on [Install on Stalwart](/docs/deployment/stalwart-app).
- Use a tagged release URL, not `releases/latest`, so the bundle only changes when you change the URL. Release tags have no `v` prefix: `https://github.com/bulwarkmail/webmail/releases/download/<version>/bulwark-lite-stalwart.zip`.
- Stalwart keeps serving the running bundle when a download fails.
- Lite in Stalwart can't reach the account's Stalwart settings (password, two-factor authentication, app passwords). Those need a token with the `security` and `settings` scopes, or `full`, and Lite asks for the data scopes only. Change those settings in Stalwart's own web interface. [Install on Stalwart](/docs/deployment/stalwart-app#signing-in-and-oauth) has the details.

## Differences from 0.16

- **Vacation replies** go out with an empty envelope sender (<code style="font-variant-ligatures: none">MAIL FROM:&lt;&gt;</code>).
- **Address books shared as "Read & write"** on 0.16 show as read-only after the move until the owner saves the share again.
- **Search** on Stalwart's built-in index matches a quoted phrase exactly, and `word*` as a prefix of at most 16 bytes; a longer prefix finds nothing. Bulwark sends each phrase and each prefix as a condition of its own.
- **Events** can have at most 20 participants. **Max iCal Attendees** under **Settings > Calendar & Contacts > Calendar** changes the limit, and Bulwark warns in the event editor when an event goes over it.
- **Time zones** Stalwart doesn't know make calendar requests fail. Bulwark then asks in UTC and logs a warning in the browser console.
- **Single sign-on** through a per-domain OpenID Connect directory (Stalwart Enterprise) needs access tokens with an `email`, `preferred_username` or `upn` claim. Stalwart checks a token without one against the default directory, and the sign-in fails.
- **Signing out** revokes Stalwart's tokens, through its revocation and end-session endpoints.
- **Encryption at rest** has no cipher choice: the cipher comes from the public key. Settings > Password & sign-in only turns it on or off for a key.
- **Push notifications** need a push service on a public domain name. Stalwart refuses a push URL whose host isn't one, so a self-hosted push relay on a private address or an internal name gets no notifications. Browser push services are public and unaffected.

<div class="bw-note"><b>Note.</b> Stalwart is a trademark of Stalwart Labs. Bulwark is an independent project.</div>
