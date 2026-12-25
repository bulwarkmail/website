---
title: Network access
description: "Reach other servers from a plugin: hosts, credentials, app passwords, events and embedded pages."
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Network access

A plugin frame can't make requests of its own. It has three ways out, each declared in the manifest:

- **`api.http.fetch`** (`http:fetch`) - requests to the origins listed in `httpOrigins`, sent from the browser without cookies. The other site has to allow the webmail's origin through CORS. The URL is checked again after redirects. `api.http.eventSource` subscribes to Server-Sent Events from the same origins, for a plugin that should hear of something the moment it happens instead of asking again and again (see [Server-Sent Events](#server-sent-events)).
- **`api.http.post`** (`http:post`) - requests to the `/api/` paths listed in `apiPostPaths`, with the user's login, such as a sidecar service you run beside the webmail. From the release after 1.25.1, none of the webmail's own routes is reachable except `/api/translate`, whatever the manifest says. `/api/translate` is still open to a plugin that lists it in `apiPostPaths`, but deprecated: from 1.24 a plugin translates with `api.translate` and the `translate` permission (see [Translation](/docs/extensions/plugins/host-api#translation)). For anything else, post to your plugin's own sidecar routes.
- **`api.proxy.fetch`** (`http:proxy`) - requests through Bulwark's server with an account or API key declared under `credentials`. The secret stays on the server and is only sent to the credential's own origin, and the plugin never sees it. A user-scope credential is an account each user connects in a dialog the host draws; an admin-scope credential is a `secret` field in the plugin's admin configuration. The proxy supports streaming, upload progress and WebDAV methods, and has per-user rate limits.

From the release after 1.25.1, the webmail's server has to reach the mail server, which confirms the user's sign-in before the proxy makes a request.

The proxy only reaches public addresses. To let plugins reach a server on your own network, such as a Nextcloud on the LAN, list its origin in `PLUGIN_PROXY_PRIVATE_ORIGINS` (comma separated, for example `http://nextcloud.lan:8080`). Those origins may also be plain http.

The plugin's page in Settings > Add-ons lists the accounts a user connected for it, with **Disconnect**. From 1.24 the plugin hears it first: its `onDisconnect({ credentialId })` hook (`http:proxy`) runs for up to 5 seconds while the proxy still reaches the service with that account, so the plugin can revoke the token or app password it made there; then the account is deleted whatever the plugin did. The hook isn't called when the plugin disconnects an account itself with `api.proxy.disconnect`, nor on removal, where `onUninstall` is the place. A plugin whose user pasted a key they made themselves says that the key stays on the service instead of revoking it.

Files a plugin moves between a service and mail go through the browser: it reads the file into its frame and uploads it again. The proxy keeps at most 24 MB of one answer in memory and the mail server takes attachments up to 25 MB, so the official plugins refuse larger files with a message that names the file and what to do instead.

## Revoking when an administrator removes the plugin

When an administrator removes a plugin, every account users connected for it is deleted on Bulwark's server at once. `onUninstall` runs later, in each user's browser, and has no account left to revoke with. From 1.24 a user-scope credential can say how the server revokes it first:

```json
"credentials": {
  "nextcloud": {
    "label": "Nextcloud",
    "scope": "user",
    "inject": { "type": "basic" },
    "revoke": { "method": "DELETE", "path": "/ocs/v2.php/core/apppassword", "headers": { "OCS-APIRequest": "true" } }
  }
}
```

- The server sends one request per connected account, to that account's own server, with that account's secret added the way `inject` says. Redirects aren't followed.
- `method` is `DELETE` or `POST`. `path` starts with `/` and has no query, no `..` and no `//`. Up to 4 plain headers; `Authorization`, `Cookie` and the credential's own header can't be set.
- Each request has 5 seconds and all of them together 20 seconds. An account whose server doesn't answer stays valid there, and the removal goes on. The Remove dialog tells the administrator what stays valid.
- `revoke` needs `"scope": "user"` and an `inject` that sends a secret. It can't go with `appPassword`: those are deleted on the mail server anyway.

## App passwords for the mail account

From the release after 1.21.3, a plugin that works with the user's own Stalwart account, for example to read their calendars, doesn't need the user to make an app password and type it in. Its user-scope credential lists the Stalwart permissions it needs under `appPassword`:

```json
"credentials": {
  "stalwart": {
    "label": "Stalwart",
    "scope": "user",
    "inject": { "type": "basic" },
    "appPassword": { "permissions": ["jmapCalendarGet", "jmapCalendarEventGet", "jmapCalendarEventQuery", "jmapPrincipalGetAvailability"] }
  }
}
```

When the plugin calls `api.proxy.connect("stalwart")`, the dialog has no fields. It names the app password ("Plugin: " and the plugin's name) and lists what it can do, such as "read your calendars" or "send mail in your name". When the user connects, Bulwark's server makes the app password on the mail server the user is signed in to, with sign-in and the listed permissions and nothing else, and keeps it with the user's login name. The plugin never sees it. The user finds it under Settings > Password & sign-in and can delete it there.

- `appPassword` needs `"scope": "user"` and `"inject": { "type": "basic" }`. The credential's origin is always the mail server the user is signed in to; a manifest that fixes another `origin` is refused.
- The permissions are limited to the user's own data: names starting with `jmap`, `dav`, `imap`, `pop3` or `sieve`, plus `authenticateWithAlias`, `emailSend`, `calendarAlarmsSend` and `calendarSchedulingSend`, at most 128. A manifest that lists anything else is refused. That includes server administration (`sys…`), `impersonate`, and the account management permissions `jmapPrincipalCreate`, `jmapPrincipalUpdate` and `jmapPrincipalDestroy`, although they start with `jmap`.
- Bulwark reads the app password back and deletes it again unless Stalwart limited it to the listed permissions, so a server that ignores the list never hands a plugin the account's full rights.
- Connecting again makes a new app password and deletes the old one. Disconnecting, from the plugin or in Settings > Add-ons, deletes it on the mail server.
- Each connected plugin uses one of the account's app passwords, and they count against Stalwart's limit on app passwords per account. A user at the limit sees Stalwart's error in the dialog and has to delete an app password under Settings > Password & sign-in first.
- It needs Stalwart features on (`STALWART_FEATURES`), and it is refused in a support session opened through impersonation.
- Bulwark's server must reach Stalwart over https at a public address. When it reaches Stalwart on your own network instead, such as `http://stalwart:8080` in Docker Compose, list that origin in `PLUGIN_PROXY_PRIVATE_ORIGINS`. Otherwise an http address gets "The mail server must be reached over https" in the dialog, and the plugin's requests to a private https address are refused.

## Server-Sent Events

`api.http.eventSource(url, init)` subscribes to a `text/event-stream` from one of the plugin's `httpOrigins`. The webmail holds the connection in the user's browser and hands the plugin each event as it arrives:

```js
const source = await api.http.eventSource('https://crm.example.com/calls/stream', {
  headers: { Authorization: `Bearer ${token}` },
  onEvent: ({ type, data, lastEventId }) => { /* type is "message" unless the server names one */ },
  onOpen: () => { /* connected, also after each reconnect */ },
  onError: ({ message, status, closed }) => { /* closed: true means the webmail gave up */ },
});
// later
source.close();
```

- The call is refused for the same addresses as `api.http.fetch`: only `https`, only the origins in `httpOrigins`, checked again after redirects. The request carries the plugin's `headers` and no cookies. The webmail sets `Accept` and `Last-Event-ID` itself, and leaves those two, `Cookie` and `X-JMAP-Username` out of the plugin's `headers`. So the server has to allow the webmail's origin and the plugin's headers through CORS. If it sends event ids, it also has to allow the `Last-Event-ID` header, which the webmail sends when it reconnects.
- The webmail reconnects by itself when the connection drops, when the server ends the stream, and after a 429 or 5xx answer. It waits three seconds, or the time the server names with `retry:` (at least one second, at most a minute), and longer after each failed attempt in a row, up to a minute. `onError` is called with `closed: false` each time. A request the browser refuses for CORS looks like a dropped connection, so the webmail keeps trying it too.
- Any other answer ends the subscription: `onError` is called with `closed: true` and the `status`. So does an answer that isn't a `text/event-stream`, a redirect to an origin outside `httpOrigins` and an event larger than the limit below. A plugin whose token ran out (401) fetches a new one and subscribes again.
- The connection is closed when the plugin calls `close()`, when the frame that subscribed is removed and when the plugin is turned off. It is also closed, with `closed: true`, when an admin turns [third-party traffic](/docs/guides/organisation/third-party-traffic) off while it is open. Subscribe from the background script (`activate`) for a connection that lasts as long as the plugin runs. Each browser tab holds its own connection.
- A plugin can hold four subscriptions at once in each tab, and a single event can be about 1 MB of text.
- Serve the stream over HTTP/2. Over HTTP/1.1 a browser opens only about six connections to one host across all its tabs, and each open stream keeps one, so a few tabs can leave no connection for the plugin's other requests to that host.

Never put a secret in a plugin's user settings or `api.storage`. Both are kept unencrypted in the browser. Use a credential instead.

## `frameOrigins` and CSP

Plugins that embed external UIs (e.g., a Jitsi room, a video player) declare allowed embed origins in their manifest:

```json
{
  "id": "my-plugin",
  "version": "1.0.0",
  "frameOrigins": ["https://meet.example.com", "https://*.video.example.com"]
}
```

Entries are https origins, optionally with a port or one level of `*.` subdomain wildcard, with no path and no IP address. Invalid entries are dropped with a warning. The proxy reads the union of `frameOrigins` from all enabled plugins and merges it into the host CSP `frame-src` at runtime, so the host CSP doesn't have to know about specific embed providers. From the release after 1.25.1, a sandboxed plugin's own frames show only the origins that plugin lists. Scripts don't run in a frame it nests inside its frame, and `import()` of an outside address fails. `httpOrigins` takes the same format.
