---
title: Permissions
description: Every permission a Bulwark plugin can ask for, the ones the consent dialog marks as high risk, and how optional permissions keep a plugin working on older webmails.
order: 11
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Permissions

A plugin lists the permissions it needs in its manifest. An admin sees the list before turning a plugin on, and a user sees it in the consent dialog, with the high-risk permissions first and marked. Without a permission an API call is refused, a hook isn't registered, a surface isn't drawn, and props or click context that need it are left out. Ask for the least the plugin needs: the [extension directory](/docs/extensions/guidelines#permissions) rejects plugins that ask for more.

## All permissions

**Mail and composing:** `email:read`, `email:write`, `email:send`, `email:forward` (forward a message without the composer; the host asks the user once per address), `email:raw-send`, `email:blob-read`, `email:blob-write`, `email:render-takeover`, `compose:open`, `compose:read`, `compose:write`, `compose:check` (get the text of every message being written while proofreading is on).

**Other data:** `calendar:read`, `calendar:write`, `calendar:respond` (answer invitations; the answer goes to the organiser), `contacts:read`, `contacts:write`, `files:read`, `files:write`, `identity:read`, `identity:write`, `filters:read`, `filters:write`, `tasks:read`, `tasks:write`, `templates:read`, `templates:write`, `vacation:read`, `vacation:write`, `settings:read`, `settings:write` (shown as "Change your tags"), `settings:change` (change the user's settings from an allow-list), `security:read`, `account:read`, `directory:read` (look people up in the server's directory).

**Sign-in:** `auth:observe` (be told about sign-in, account switches and session renewal), `auth:emit` (sign the user out), `auth:impersonation-return` (take an admin back to their own account after an impersonation).

**UI:** `ui:toolbar`, `ui:app-top-banner`, `ui:email-banner`, `ui:email-footer`, `ui:email-details`, `ui:message-list`, `ui:message-list-tabs`, `ui:composer-toolbar`, `ui:composer-sidebar`, `ui:sidebar-widget`, `ui:side-panel`, `ui:settings-section`, `ui:context-menu`, `ui:navigation-rail`, `ui:calendar-action`, `ui:contacts`, `ui:contact-cryptokeys`, `ui:tasks`, `ui:files`, `ui:commands`, `ui:app-page`, `ui:admin-page`, `ui:keyboard`, `ui:download-file`, `ui:notifications`, `ui:notices`, `ui:fullscreen` (show its own frame full screen, from the release after 1.24.0). The [slot catalog](/docs/extensions/plugins/slots) says which surface needs which.

**Links and translation:** `links:check` (see every web link the user opens, and stop it or open another address, through `onBeforeExternalLink`), `translate` (translate text through the server's translation service, see [Translation](/docs/extensions/plugins/host-api#translation)).

**Network and admin:** `http:fetch` (with `httpOrigins`), `http:post` (with `apiPostPaths`), `http:proxy` (with `credentials`), `admin:config` (read the plugin's admin configuration without its secrets, and `api.admin.hasSession` and `api.admin.openConfigPage`).

**Privileged tier only:** `crypto:full`, and `keystore` (sign and decrypt with the system's certificate store and smart cards in the desktop app). From the release after 1.24.0 also `media:microphone`, `media:camera` and `media:screen` (use the microphone, the camera and screen sharing in the plugin's own frames). The user is asked for `keystore` and the `media:` permissions even when an admin installed the plugin. See [Microphone, camera, screen and full screen](/docs/guides/plugins#microphone-camera-screen-and-full-screen) and [Privileged tier](/docs/guides/plugins#privileged-tier).

`ui:observe` and `app:lifecycle` are granted to every plugin and don't belong in a manifest. `smime:read` no longer grants anything; Bulwark drops it with a warning.

## High risk

The consent dialog lists these first and marks them, because they let a plugin read or send mail content, change what is sent or shown, run with full access, or move data off the device:

`crypto:full`, `keystore`, `media:microphone`, `media:camera`, `media:screen`, `email:read` (every message in the account, not only the open one), `email:send`, `email:raw-send`, `email:forward`, `email:blob-read`, `email:blob-write`, `email:render-takeover`, `http:fetch`, `http:post`, `translate`, `links:check`, `filters:write`, `http:proxy`, `compose:check`, `identity:write`, `vacation:write`, `calendar:respond` and `settings:change`.

The text the consent dialog shows for each permission is at [/api/v2/permissions](https://extensions.bulwarkmail.org/api/v2/permissions) in the directory. For `translate` it is "Translate text through this server: Send the text of messages you translate to the translation service your administrator set up for this server."

## Optional permissions

`optionalPermissions` lists permissions the plugin uses when the webmail offers them. A webmail that knows them grants them like the others, consent included, and leaves out the ones it doesn't know with a warning; webmails before 1.20 ignore the field. A permission an older webmail doesn't know in `permissions` itself refuses the install there.

Put every permission newer than your `minAppVersion` here, and check before you use it:

```json
{
  "minAppVersion": "1.20.0",
  "permissions": ["email:read", "ui:email-banner"],
  "optionalPermissions": ["translate"]
}
```

```js
const canTranslate = typeof api.translate === 'object' && (await api.translate.languages()).available;
```

A plugin a user turned on before an update added a permission is asked for the new one when the update arrives; until they allow it, the plugin stays off.
