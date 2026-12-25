---
title: Stalwart setup
description: The settings Bulwark needs in Stalwart, how to check each one, and the details behind them.
edition: both
---

# Stalwart setup

Bulwark is a client for the Stalwart mail server. This page has what Stalwart needs before people can sign in to Bulwark: one setting, an account and a check. The rest of the page is detail to look up.

You need an administrator of your Stalwart. If you don't run Stalwart yet, [Docker Compose](/docs/deployment/docker/compose) sets up both together, or follow [Stalwart's installation guide](https://stalw.art/docs/install/) and come back.

The examples use `https://mail.example.com` for Stalwart and `https://webmail.example.com` for Bulwark.

## 1. Check the version

Bulwark needs **Stalwart 1.0.3 or newer**. The web admin shows the version, and so does Stalwart's log when it starts. On an older one, see [Supported versions](#supported-versions).

## 2. Allow the webmail's address

The browser loads the mail straight from Stalwart. When Bulwark has another address than Stalwart, Stalwart has to allow that (CORS). In Stalwart's web admin, open **Settings > Network > HTTP > Security** and turn on **Permissive CORS policy**.

Check it:

```bash
curl -sI -H 'Origin: https://webmail.example.com' https://mail.example.com/.well-known/jmap | grep -i access-control-allow-origin
```

It has to print `access-control-allow-origin: *`. If it prints nothing, reload the settings or restart Stalwart.

You don't need this when Stalwart serves Bulwark Lite itself as an [Application](/docs/deployment/stalwart-app).

## 3. Check an account

Take an existing account, or [create one](#creating-users), and ask Stalwart for its session:

```bash
curl -sL -u 'anna@example.com:password' https://mail.example.com/.well-known/jmap
```

A long JSON answer with `capabilities` in it means that the address, the certificate and the account work. A 401 means the password is wrong. A certificate error has to be fixed first: browsers refuse such a server too.

Now [install Bulwark](/docs/getting-started/installation), or [Bulwark Lite](/docs/getting-started/lite) if you want static files.

## 4. Register Bulwark with Stalwart

Do this once Bulwark runs: open its admin console, go to **Authentication** and click **Set up with Stalwart** under **OAuth / OpenID Connect**. People who use two-factor authentication need it to change their password and app passwords in Bulwark, and single sign-on needs it at all. [Register Bulwark with Stalwart](/docs/deployment/updating/stalwart-1-0#register-bulwark-with-stalwart) says what it does.

## Supported versions

Bulwark Lite has the same version numbers, so the same applies to it.

| Stalwart | What it means for Bulwark |
| --- | --- |
| 1.0.3 and newer | Supported |
| 1.0.0 to 1.0.2 | Use Bulwark 1.22.3 until Stalwart is updated |
| 0.16.6 and newer 0.16 | Use Bulwark 1.22.3 until Stalwart is updated |
| 0.16.5 and older | Not supported |

On an older server, current releases say so at sign-in: "Bulwark needs Stalwart 1.0.3 or later. Update Stalwart, or use Bulwark 1.22 until then." [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0) covers the move.

## CORS configuration

The setting from step 2 is `usePermissiveCors` on Stalwart's `Http` object. With `stalwart-cli`:

```bash
stalwart-cli update Http --field usePermissiveCors=true
stalwart-cli create Action/ReloadSettings
```

Or over JMAP as an administrator:

```json
{
  "using": ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"],
  "methodCalls": [
    ["x:Http/set", { "update": { "singleton": { "usePermissiveCors": true } } }, "0"],
    ["x:Action/set", { "create": { "r": { "@type": "ReloadSettings" } } }, "1"]
  ]
}
```

The change applies once the settings are reloaded or Stalwart restarts.

If CORS is wrong, Bulwark says so on the login screen and names the missing header rather than failing with a generic network error.

## JMAP

JMAP is enabled by default in Stalwart. A fresh install serves it on its HTTPS listener (port 443), so there is nothing to add; point Bulwark at that address, such as `https://mail.example.com`. Listeners are `NetworkListener` objects, under **Settings > Network > Listeners** in the web admin, if you need another port.

Stalwart stores every setting as a JMAP object in its data store and reads no TOML configuration, so `[server.listener.*]` or `permissive-cors` lines from older guides have no effect.

## Client address

Sign-in checks and a few other calls go from Bulwark's server to Stalwart, so Stalwart sees Bulwark's address on them. Stalwart counts failed logins per address and bans an address once its allowance is spent. If it bans Bulwark's address, nobody can sign in through the webmail. Bulwark therefore sends the browser's address in an `X-Forwarded-For` header on these calls, but Stalwart ignores that header until you tell it to read it.

Set `clientIpSource` to `xForwardedFor` and `forwardedHops` to the number of `X-Forwarded-For` entries Stalwart should count from the right (**Client IP source** and **Trusted proxy hops** under Settings > Network > HTTP > General, section Proxy). That is 1 when Bulwark talks to Stalwart directly, plus one for every proxy between them that appends its own entry. Both settings are on Stalwart's `Http` object. With `stalwart-cli`:

```bash
stalwart-cli update Http --field clientIpSource=xForwardedFor --field forwardedHops=1
stalwart-cli create Action/ReloadSettings
```

Stalwart 0.16 called this setting `useXForwarded`. Stalwart doesn't check where a connection comes from before it believes the header, so only turn the setting on when every HTTP client of Stalwart comes through Bulwark or through a proxy that sets the header. Anyone who reaches Stalwart directly could otherwise claim any address.

Bulwark never forwards a loopback address, because Stalwart set to read the header answers 400 to a request that names one as the client. A proxy between Bulwark and Stalwart on the same host can still append `127.0.0.1` as the last entry, with the same result: every sign-in check fails. Point Bulwark's `JMAP_SERVER_URL` straight at Stalwart, or stop that proxy from adding its own entry.

## Creating users

Create mail accounts in the Stalwart web admin, under **Management > Directory > Accounts**, or with `stalwart-cli`. The CLI takes the domain's id, so look that up first:

```bash
stalwart-cli query Domain --fields id,name
stalwart-cli create Account/User \
  --field name=anna \
  --field domainId=<domain-id> \
  --field 'credentials={"0":{"@type":"Password","secret":"yourpassword"}}'
```

That creates `anna@example.com`. `stalwart-cli` reads the server URL and an administrator's credentials from `STALWART_URL`, `STALWART_USER` and `STALWART_PASSWORD`.

## Stalwart-specific features

On Stalwart, Bulwark enables additional features that depend on Stalwart's JMAP `x:` methods. They are on **Password & sign-in** in Settings, apart from deleted-mail recovery:

- **Password change:** users can change their password from account settings
- **TOTP 2FA:** enable and disable two-factor authentication
- **App passwords:** generate per-app credentials (e.g., for IMAP/SMTP clients), with optional IP allowlist per password
- **API keys:** users create, list and revoke their own Stalwart API keys
- **Deleted-mail recovery:** restore deleted items from the server's archive; needs a Stalwart Enterprise licence

These use standard JMAP and work on any server that supports them, Stalwart included:

- **Sieve filters:** server-side email filtering via Sieve scripts (RFC 9661)
- **Vacation responder:** JMAP `VacationResponse` management with Sieve generation and parsing
- **Display name management:** update display name from settings
- **Storage quota display:** show account storage usage
- **Identity sync:** identities are kept in sync with the server via JMAP

[Account Security](/docs/guides/account-security) lists the Stalwart permissions these features need.

To hide the first group (e.g., when using a non-Stalwart JMAP server), set:

```env
STALWART_FEATURES=false
```

Bulwark only talks to the JMAP endpoint. The old `STALWART_API_URL` variable has had no effect since Bulwark 1.5.0.

## How the setup wizard finds the server

With no `JMAP_SERVER_URL` set in the environment, the first-launch web setup wizard probes the JMAP server for you. Paste the URL, and the wizard requests `/.well-known/jmap`, `/jmap/session` and `/jmap` without credentials and looks for a JMAP session in the answer. When it finds none, it asks for explicit confirmation.

For env-driven deployments, set `JMAP_SERVER_URL` and the wizard is skipped.

## Multi-server deployments

One deployment can point at several JMAP servers, which is what you want if you shard accounts by domain. Add servers from the **Mail server** step of the setup wizard or the admin console, or set `JMAP_SERVERS` to a JSON list for stateless deployments. With `JMAP_SERVER_AUTO_PICK_BY_DOMAIN=true` the login form picks the server from the domain of the address the user types; users can still pick manually. Bulwark Lite reads the same list from `jmapServers` in `config.json`. Hosters running one Bulwark for many customers will find more in [Running Bulwark for customers](/docs/deployment/hosting-providers).
