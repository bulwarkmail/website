---
title: Running Bulwark for customers
description: "One Bulwark for many customer domains: servers picked by domain, branding per web address, opening a mailbox from your panel, embedding, and several replicas."
edition: full
editionNote: "Branding per web address, opening a mailbox from your panel and embedded sign-in need Bulwark (not Lite). Lite can offer the same server list from config.json."
---

# Running Bulwark for customers

This page is for hosters, email providers and other service providers who run one Bulwark for many customers. The mailboxes live in Stalwart, on one server or several. Bulwark adds the login page that sends each customer to the right server, the branding of each customer's web address, a way into a mailbox from your panel, and sign-in inside your portal. Everything here is configuration: environment variables, or the same settings in the [admin console](/docs/guides/admin).

## One Bulwark, several Stalwart servers

If all your customers are on one Stalwart, `JMAP_SERVER_URL` is all you need: Stalwart serves every domain it hosts. If customers are spread over several Stalwart servers, list them in `JMAP_SERVERS` and let the login page pick one from the address the user types:

```env
JMAP_SERVERS=[{"id":"eu","label":"Europe","url":"https://eu.mail.example.net","domains":["customer-a.com","customer-b.de"]},{"id":"us","label":"US","url":"https://us.mail.example.net","domains":["customer-c.com"],"oauth":{"clientId":"webmail-us"}}]
JMAP_SERVER_AUTO_PICK_BY_DOMAIN=true
```

- Each entry needs `id`, `label` and `url`. `domains` lists the mail domains that server hosts.
- With `JMAP_SERVER_AUTO_PICK_BY_DOMAIN=true` (default `false`), the login page selects the server whose `domains` contain the domain of the typed address and locks the server menu to it. The domain has to match exactly; subdomains and wildcards don't. For an address whose domain is on no list, the user picks from the menu.
- An entry can carry its own `oauth` block (`clientId`, `issuerUrl`, `clientSecret` or `clientSecretFile`, `tokenAuthMethod`, `buttonLabel`, `endSessionUrl`) for a server with its own identity provider. `JMAP_SERVERS` and `JMAP_SERVER_AUTO_PICK_BY_DOMAIN` are listed in the [environment reference](/docs/getting-started/configuration/environment-reference#jmap_servers).
- `OAUTH_CLIENT_SECRET` is used for an entry only while its client is the global one: its `oauth` block names no other `clientId` than `OAUTH_CLIENT_ID` and no other `issuerUrl` than `OAUTH_ISSUER_URL`. An entry without either uses the global client and its secret at its own mail server. Any other entry needs a `clientSecret` of its own, or `clientSecretFile` with the path of a file that holds it, unless its client is public. The file can only be named in `JMAP_SERVERS` or `config.json`, not in the admin console. Bulwark names the entries without one in its log at the start.
- `internalUrl` is the address Bulwark's own server uses for that server when the public `url` doesn't work from inside its network.
- `extraAccountOnly: true` leaves the entry off the login page: users can only add it as an extra account next to a sign-in to another server, such as a [Legacy Proxy](/docs/imap-proxy#if-you-already-run-bulwark) for their external mailboxes. See [Multi-account support](/docs/guides/multi-account#a-server-for-extra-accounts-only).
- In the admin console the list is under **Server > JMAP servers**.

<img class="theme-light-only" src="/screenshots/light-login-servers.webp" alt="The login page with a server menu listing the Stalwart servers from JMAP_SERVERS" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-login-servers.webp" alt="The login page with a server menu listing the Stalwart servers from JMAP_SERVERS" width="5120" height="2880" />

<div class="bw-note bw-note-warning"><b>Warning.</b> The server list is public. The login page reads it from <code>/api/config</code> before anyone signs in, so anyone can see each server's label, URL, OAuth client id and issuer. A web address bound to one server lists only that one. With auto-pick on, the response also carries every entry's <code>domains</code>, which names every customer domain you listed. Client secrets and logout URLs are never sent.</div>

## Branding per web address

`DOMAIN_BRANDING` gives each web address Bulwark is opened on its own name, logos, favicon, app icons and colours, company name, imprint, privacy and website links, a forgot password link, and help and accessibility links. Fields an entry leaves out fall back to the global branding.

```env
DOMAIN_BRANDING=[{"host":"mail.customer-a.com","appName":"Customer A Mail","loginCompanyName":"Customer A Ltd","loginLogoLightUrl":"https://cdn.example.net/a/logo.svg"},{"host":"*.example.net","appName":"Example Mail"}]
```

The match is on the hostname in the browser's address bar, **not on the user's mail domain**. Someone with an address at `customer-a.com` who opens `webmail.example.net` sees the `example.net` branding. To brand a customer, give them a web address of their own that points at your Bulwark, such as `mail.customer-a.com`, with a certificate for it.

- An exact host wins over a wildcard. `*.example.net` matches any subdomain, and among wildcards the longest one wins.
- Bulwark reads the host from `X-Forwarded-Host`, or from `Host`. Your reverse proxy has to pass the original host on.
- The server list doesn't follow the web address unless you bind it to a server (see [below](#one-sign-in-provider-per-web-address)). Otherwise the server a user gets depends on the address they type.
- In the admin console, branding per address is on the **Branding** page: add the host under **Scope**, then set the fields for it.
- Button colours: on the **Branding** page, pick the host under **Scope** and set **Button colour**, **Button text**, **Highlight colour** and **Highlight text** under **Button colours**, each for light and dark mode, as hex values like `#0b3d91`. The button colour fills the main buttons (Sign in, Compose, Save), links and selected items. The highlight colour is the background of selected and hovered entries in lists and menus. Empty fields keep the built-in colours. A theme the user picked, or one set as the default, still wins. In `DOMAIN_BRANDING` these are the entry's `palette`, with the keys `primary`, `primary-foreground`, `accent` and `accent-foreground`: `{"light":{"primary":"#0b3d91","primary-foreground":"#ffffff"},"dark":{"primary":"#7cc4ff"}}`.

<img class="theme-light-only" src="/screenshots/light-login-branded.webp" alt="A login page with a customer's name, logo and company details, opened on that customer's web address" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-login-branded.webp" alt="A login page with a customer's name, logo and company details, opened on that customer's web address" width="5120" height="2880" />

The same fields are on the **Branding** page of the admin console:

<img class="theme-light-only" src="/screenshots/light-admin-branding.webp" alt="The admin console's Branding page with an entry for one customer's web address" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-branding.webp" alt="The admin console's Branding page with an entry for one customer's web address" width="5120" height="2880" />

## One sign-in provider per web address

When every customer has an identity provider of their own, bind each web address to its server (from 1.25). List the servers with an `oauth` block each, and name the server's `id` as `loginServerId` in the address's `DOMAIN_BRANDING` entry:

```env
JMAP_SERVERS=[{"id":"org1","label":"Org 1","url":"https://jmap.org1.com","oauth":{"clientId":"webmail","issuerUrl":"https://login.org1.com","clientSecretFile":"/run/secrets/org1_oauth"}},{"id":"org2","label":"Org 2","url":"https://jmap.org2.com","oauth":{"clientId":"webmail","issuerUrl":"https://login.org2.com","clientSecretFile":"/run/secrets/org2_oauth"}}]
DOMAIN_BRANDING=[{"host":"mail.org1.com","loginServerId":"org1"},{"host":"mail.org2.com","loginServerId":"org2"}]
OAUTH_ENABLED=true
OAUTH_ONLY=true
AUTO_SSO_ENABLED=true
```

`mail.org1.com` then goes straight to Org 1's provider and comes back to `mail.org1.com`. Without `AUTO_SSO_ENABLED` its login page shows that server only.

- Each client has the secret of its own provider, here from a mounted file. Leave `clientSecretFile` out for a public client. `OAUTH_CLIENT_SECRET` isn't used for these two, because their issuers aren't the global one.
- Register `https://<host>/<locale>/auth/callback` at each provider, for each language your users have.
- In the admin console, pick the host under **Scope** on the **Branding** page and set **Sign-in server** under **Login page**. The console refuses to remove a server from the list while a host is bound to it.
- The other servers don't show on that host, not in `/api/config` and not when a user adds an account.
- The binding decides what a host offers. It doesn't lock the other servers: the password sign-in still accepts any configured server by its address. Run separate instances where one customer must not reach another's server.
- `OAUTH_POST_LOGOUT_REDIRECT_URI` is one address for the whole instance, so a bound host only sends it when it is on that host. On the others the provider shows its own signed-out page after signing out.

## Opening a customer's mailbox from your panel

Your panel can open a customer's mailbox for support without knowing its password. The panel signs a short-lived token (an HS256 JWT, valid for at most 300 seconds, usable once) and links to Bulwark with it. Bulwark checks it, signs in through a Stalwart master account, creates an app password on the mailbox that expires after 8 hours, and opens the mailbox. Signing out deletes the app password.

```env
BULWARK_JWT_AUTH_SECRET=<at least 32 characters, shared with your panel>
BULWARK_STALWART_MASTER_USER=master@example.net
BULWARK_STALWART_MASTER_PASSWORD=<the master account's password>
```

- The master account needs Stalwart's **Impersonate** permission. Stalwart's administrator role has it; no Enterprise licence is needed.
- Each variable also has a `_FILE` form for Docker or Kubernetes secrets.
- Bulwark opens mailboxes only on the server in `JMAP_SERVER_URL`. Servers from `JMAP_SERVERS` can't be used for this.

The token format, a minting example and the checks Bulwark makes are on [Master-user impersonation](/docs/guides/impersonation).

## Sign-in with an access token

`LOGIN_SHOW_TOKEN_LOGIN=true` (default `false`) adds **Sign in with an access token** to the login page. The user pastes an API token instead of a password. Stalwart users create API keys in Bulwark under **Settings > Password & sign-in**; other JMAP servers that issue API tokens work the same way.

## Embedding Bulwark in your portal

Bulwark can run in an iframe inside your customer portal and sign in silently through the identity provider the portal already uses. That needs OAuth in SSO-only mode (`OAUTH_ONLY`), `AUTO_SSO_ENABLED`, your portal's origin in `ALLOWED_FRAME_ANCESTORS`, cross-site cookies (`COOKIE_SAME_SITE=none`) and HTTPS. Bulwark tells the portal about sign-out over a postMessage bridge. [Embedded SSO](/docs/guides/embedded-sso) has the configuration and the messages.

## Several replicas

Run as many replicas as you like behind any load balancer, round robin included, by giving every replica the same `REDIS_URL`: a Redis-protocol store (Valkey, Redis, KeyDB, Dragonfly) they share. Admin changes reach every replica within seconds, and sign-in limits, QR pairing and hand-off codes, used impersonation tokens, plugins, branding and synced settings are the same everywhere. No sticky sessions and no shared volume are needed. Set the same `SESSION_SECRET` on every replica as well.

[Running several instances](/docs/deployment/multi-instance) has the setup for Docker Compose and Kubernetes, how to move an existing install over, and what stays per replica.

## Stalwart's side

- **Stalwart's own multi-tenancy needs a Stalwart Enterprise licence**: tenants, tenant quotas and tenant permission limits. Without one, run one Stalwart with many domains, or one Stalwart per customer picked by domain as above.
- Several identity providers or directories on one Stalwart, per domain or per issuer, also need the Enterprise licence. One directory for the whole server doesn't.
- Signing in to Bulwark's admin console with a Stalwart account works for a superuser only. Tenant administrators are refused.
