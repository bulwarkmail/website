---
title: Plugins
description: What plugins can add to Bulwark, and how admins install and control them.
edition: full
editionNote: "Lite supports themes and sidebar apps supplied by the operator. Plugins and users' own sidebar apps need full webmail."
---

# Plugins

A plugin adds something to the interface that isn't in the box, such as an extra button on a calendar event, a panel down the side of the composer or a bridge to some service you already pay for. Each one ships as a ZIP bundle holding a manifest, optional settings and configuration schemas, translations and the frontend code itself.

This page is for admins: installing plugins, what they may do and how to control them. Plugin authors start with [Writing plugins](/docs/extensions/plugins). The full reference, with every hook, surface, API method and the permission each one needs, is [Writing plugins for Bulwark](https://github.com/bulwarkmail/plugins/blob/main/WRITING_PLUGINS.md) in the plugins repository. Its tables are generated from the webmail source.

## Lifecycle

1. **Turn plugins on:** plugins are off for the whole instance until an admin turns them on in the admin console.
2. **Install:** an admin uploads a plugin ZIP from the admin console or installs it from the [extension marketplace](/docs/guides/marketplace). If the admin allows user uploads, users can also upload a plugin under Settings > Add-ons.
3. **Validate:** on upload, Bulwark checks the manifest, the file types and sizes in the ZIP, and refuses unknown permissions or a plugin that needs a newer webmail (`minAppVersion`). When the code contains `eval(`, `new Function(`, `document.cookie`, `document.write` or an `innerHTML` assignment, an admin upload or marketplace install is refused; a user's own upload installs with a warning.
4. **Consent or approval:** a plugin an admin installed is managed: users aren't asked to consent, and the admin can force it on for everyone or leave it for each user to turn on. A user upload shows the user a consent dialog with the plugin's permissions. When the admin requires approval (the default), a user's plugin only runs after the admin approved that exact package. The approval is pinned to a hash of the manifest and the code, so a changed package needs approving again.
5. **Configure:** each plugin has its own page under Settings > Add-ons, where users set its settings, see its connected accounts with **Disconnect**, and under **Details** its version, permissions, **Reset settings** and, for their own uploads, **Remove**. Admins set its admin configuration on the plugin's page in the admin console. Both forms are drawn from schemas in the manifest, with the rows and controls of the app's own settings (see [Settings and configuration](/docs/extensions/plugins/settings)).
6. **Run:** the enabled plugin loads in a sandboxed frame, registers its hooks, actions and slots, and talks to the app only through the host API. A plugin an admin installed loads only with a valid signature, and runs with the permissions and reach its signature names; see [Plugin signing](/docs/guides/plugin-signing).
7. **Update:** an update replaces the code and keeps the plugin's settings. A user's own plugin stays on: its frames reload with the new version, and the user is asked only for the permissions the new version adds, or again for web access when it reaches more hosts. If they don't allow them, the update is installed and the plugin stays off until they turn it on. With approval required, the new package waits for approval like the first one.
8. **Turn off:** a plugin the admin turns off, or one that reaches outside hosts while the no-third-party mode is on, stops for every user. From 1.26.4, a plugin kept off by **No third-party traffic** shows **Held back** on its admin page. What it stored and the accounts users connected for it stay, and turning it on again brings it back as each user left it. An open Bulwark stops it at its next policy refresh, at the latest after 15 minutes.
9. **Remove:** a user removing their own plugin gives it its `onUninstall` hook first, and a plugin they turned off starts once for it. Then Bulwark deletes what the plugin stored in the browser and in the account's synced settings, the accounts every login in that browser connected for it, and the approval request if no admin decided on it yet. An admin removing a plugin deletes its admin configuration and the accounts all users connected for it on the server at once. Each browser removes the plugin's own data the next time it opens Bulwark, and one that is open runs the plugin's `onUninstall` first. App passwords Bulwark made on a user's mail server for the plugin are revoked when that user next opens Bulwark. Keys and app passwords users made themselves on other services stay there; to keep users' data and accounts, turn the plugin off instead.
10. **Device wipe:** when Bulwark deletes all data from a device, because an admin asked for a wipe or the organisation asks for deletion after a forced sign-out, and no other account stays signed in there, it removes every plugin from that browser with its code, settings and data. Plugins an admin installed come back from the server at the next sign-in; plugins the user uploaded are gone. A wipe of one account of several removes that account's plugin data and leaves the plugins. When the browser can't delete something, Bulwark tries again at its next starts, three times at most. After that the device stays listed as **Wipe waiting**; delete the site's data in the browser to remove the rest.

Filter rules a plugin wrote into a user's Sieve script keep running after the plugin is gone, unless the plugin removed them in `onUninstall`. Users see them in Settings > Filters as "Rules from" and the plugin's id, with "Added by a plugin that isn't installed here. They still run on your mail.", and can remove them there.

## Permissions

Plugins declare the permissions they need in the manifest. An admin sees that list before enabling anything, and a user sees it in the consent dialog, with high-risk permissions listed first and marked. Without a permission, an API call is refused, a hook isn't registered, a surface isn't drawn, and props or click context that need the permission are left out.

Every permission, and what each surface and API call needs, is listed under [Permissions](/docs/extensions/plugins/permissions) in the plugin guide. `ui:observe` and `app:lifecycle` are granted to every plugin. A manifest can also list `optionalPermissions`, which a webmail grants when it knows them and leaves out otherwise, so a plugin with newer permissions still installs on older webmails.

The consent dialog marks these as high risk: `email:read` (it covers every message in the account, not only the open one), `email:send`, `email:forward`, `identity:write`, `filters:write`, `vacation:write`, `compose:check`, `http:fetch`, `http:post`, `http:proxy`, `links:check` (sees every link the user opens), from 1.24 `translate` (sends the text of messages to the server's translation service), `keystore`, `media:microphone`, `media:camera` and `media:screen` (from 1.25), and the permissions below.

| Permission              | What it grants                                                    |
| ----------------------- | ----------------------------------------------------------------- |
| `crypto:full`           | Same-origin execution with full access, including private keys. Privileged tier only |
| `email:raw-send`        | Send complete messages the plugin built itself, such as signed or encrypted ones |
| `email:blob-read`       | Read attachments and the full source of messages the user acts on, and files the user attaches |
| `email:blob-write`      | Upload files and replace an attachment before the message is sent |
| `email:render-takeover` | Replace the shown text of opened messages and of the message list, for example with decrypted content |
| `calendar:respond`      | Answer calendar invitations; the answer goes to the organiser by email (from 1.20) |
| `settings:change`       | Change how the app looks and works, such as the theme or the time format; settings the organisation set stay as they are (from 1.20) |

### Privileged tier

The privileged tier exists for end-to-end encryption plugins that must run WebCrypto and IndexedDB in their own frame. Plugins that use the microphone, the camera or the screen need it too. A plugin asks for it with `"tier": "privileged"` and the `crypto:full` permission, and gets it only when an admin installed it. The bundle is signed at install time and checked on every download, and the signature names the tier ([Plugin signing](/docs/guides/plugin-signing)). A user upload is never privileged, and a privileged request that fails a check is refused, not downgraded.

The privileged frame is same-origin with the webmail, which amounts to full access. With [`PLUGIN_FRAME_SUBDOMAIN`](/docs/getting-started/configuration/environment-reference#plugin_frame_subdomain) it loads from a subdomain of its own instead, which keeps it and the webmail's page out of each other; privileged plugins still share that subdomain among themselves. Only install audited code this way. The directory accepts the privileged tier for end-to-end encryption, and for plugins that can't work without the [microphone, the camera or the screen](#microphone-camera-screen-and-full-screen). Say in the submission what the plugin needs it for: each one is reviewed by hand, and a privileged plugin without such a reason is rejected.

### Microphone, camera, screen and full screen

Four permissions let a plugin's own frames use what the browser keeps from them otherwise (from 1.25):

| Permission | What the frame may do | Flag in `api.host.features` |
| --- | --- | --- |
| `media:microphone` | Listen and record through the microphone (`getUserMedia`) | `microphone` |
| `media:camera` | See and record through the camera (`getUserMedia`) | `camera` |
| `media:screen` | Share a screen, window or tab the user picks (`getDisplayMedia`) | `screenCapture` |
| `ui:fullscreen` | Show its own frame full screen (`requestFullscreen`) | `fullscreen` |

- **Tier:** the three `media:` permissions need the privileged tier. An untrusted plugin that lists one in `permissions` is refused at install; in `optionalPermissions` it is left out with a warning. `ui:fullscreen` works in every tier.
- **Consent:** the user is asked for the `media:` permissions even when an admin installed the plugin, as for `keystore`. The browser may ask as well, and refuse. Under **What you allowed** on the plugin's page in Settings the user can take each one back or allow it again; the plugin restarts then.
- **Flags:** a flag is `true` once the plugin's frames have the feature, and missing otherwise. Put the permissions in `optionalPermissions` and check the flag before showing a button.
- **Desktop app:** none of the four is available there, so the flags are missing.
- **After an install:** a page that was open before the admin installed the plugin has to be reloaded before the microphone or the camera works.

<div class="bw-note"><b>Note.</b> Set <code>PLUGIN_FRAME_SUBDOMAIN</code> when you install a plugin with a <code>media:</code> permission. Without it the plugin runs on the webmail's own address and can reach into other plugins' frames there, and use what the user allowed them.</div>

## Admin console

```picture
name: admin-plugin-list
alt: The Plugins page in the admin console with three installed plugins, a warning about high-risk permissions and a switch for each
width: 720
1 | 87.9 | 11.4 | Installs a plugin from a ZIP file
2 | 50.6 | 79.4 | The plugin may do something sensitive. Open it to see what
3 | 87.9 | 77.2 | Turns the plugin on or off for everyone
```

The Plugins and Themes pages of the admin console give you:

- **Listing:** installed plugins, each with its own page for availability, permissions, configuration and earlier versions to roll back to
- **Signatures:** plugins browsers refuse, with what their signature files show and **Sign as installed** ([Plugin signing](/docs/guides/plugin-signing))
- **Instance switches:** turn plugins on for the instance, allow or block user uploads, and require approval for user uploads
- **Approvals:** review and approve the plugin packages users uploaded
- **Forced enable / disable:** lock plugins on or off for all users
- **Plugin configuration:** each plugin's admin settings under **Settings** on its page, drawn from its `configSchema` in groups, with fields that show only when another field needs them, a check on each value that says what to fix, and **Save**. Secrets for admin-scope credentials stay on the server. A plugin can add its own admin page below
- **Audit log:** every plugin enable, disable and config change is recorded

## Themes

Themes use the same delivery pipeline as plugins:

- Uploaded as ZIP bundles
- Forced enable / disable per theme
- Admin locks to prevent users from overriding the chosen theme

## Official plugins

The [plugins repository](https://github.com/bulwarkmail/plugins) holds the official plugins. Most of them are in the [marketplace](/docs/guides/marketplace); the team inbox plugin isn't yet, so an admin installs it by uploading its ZIP. Among them:

- **Nextcloud:** attach files from Nextcloud, send large files with a Download button, save attachments and messages there, and add a Talk meeting to an event. From 1.26 this also works for files the mail server is too small for: they upload to Nextcloud while the user goes on writing, and the end of the message lists them in the look of the user's Nextcloud (its name, colour, logo and file icons), each with its size and button. **Disconnect** in Settings deletes the chunks of uploads that never finished and revokes the plugin's app password in Nextcloud, and so does removing the plugin
- **Paperless-ngx:** send attachments and messages to Paperless and attach documents from it. **From Paperless** in the composer's Attach menu opens the document browser; **Attach** adds the picked documents to the message you are writing. Paperless has one API token per user, which other apps may use too, so **Disconnect** leaves it valid in Paperless and says so
- **Immich:** **From Immich** in the composer's Attach menu picks photos and videos from your library, by search or album, and **Save to Immich** in an attachment's menu uploads a photo or video you received. The plugin never changes or deletes anything in Immich
- **Papra:** **From Papra** in the composer's Attach menu picks documents, with Papra's search and your organizations, and **Save to Papra** saves an attachment, or the whole message as an `.eml` file, to Papra
- **Email to task:** turn a message into a task in Bulwark, Vikunja, Todoist or a CalDAV task list
- **AI Assistant:** a chat next to your mail, calendar, contacts and files that writes, summarises, looks things up and does small tasks, with an OpenAI-compatible service or Anthropic (see [AI assistant](/docs/features/ai-assistant))
- **S/MIME:** sign, encrypt, verify and decrypt messages (privileged tier)
- **Jitsi Meet:** add a meeting link to calendar events
- **Translate:** offers a translation above mail in another language and shows it in the message's place, through your own LibreTranslate (see [Translation](/docs/getting-started/configuration/environment-reference#translation_provider)). Without one, users see that translation isn't set up
- **Package tracking**, **Birthday reminders**, **Calendar agenda**, **Time zone helper**, **Quick notes**
- **External link warning**, **Reply-all guardrail**, **Spam score**, **Impersonation notice**
- **Gravatar** and **Libravatar** avatars (the Libravatar entry in the marketplace is a community upload, not the repository's plugin)

For Immich and Papra, each user connects their own account with an API key in Settings > Add-ons > Immich or Settings > Add-ons > Papra, or the first time they use one of the plugin's entries. The key goes into Bulwark's own Connect dialog and stays on the webmail server. **Disconnect** there removes it from Bulwark only; the key stays in Immich or Papra, and the plugin says so. The admin can enter the server URL in the plugin's settings so users don't have to type it. A server on a private address (a LAN IP, a `.lan` or Docker host name) has to be listed in [`PLUGIN_PROXY_PRIVATE_ORIGINS`](/docs/getting-started/configuration/environment-reference#plugin_proxy_private_origins). A key limited to what the plugin needs takes these permissions:

| Plugin | API key permissions |
| --- | --- |
| Immich | `user.read`, `album.read`, `asset.read`, `asset.view`, `asset.download`, and `asset.upload` for Save to Immich |
| Papra | `organizations:read`, `documents:read`, and `documents:create` for Save to Papra |

The **External mail warning** plugin is retired: Bulwark labels mail from outside the organisation and confirms external recipients itself, see [External mail](/docs/guides/organisation/external-mail).

## Security summary

- Plugins run in a sandboxed frame with an opaque origin. They can't read the webmail's cookies, storage or page, the user's password or the JMAP session.
- The host checks permissions on every call, and the user or admin sees every permission before a plugin runs.
- A plugin an admin installed runs only with a valid signature over its code, tier, permissions and reach, checked in every browser at every start.
- Plugins are off until an admin turns them on, and user uploads need admin approval by default, pinned to the exact package.
- Network access goes only to declared origins, declared webmail routes and declared credentials. Secrets for credentials stay on the server.
- HTML a plugin hands the host (message bodies, signatures, templates, compose bodies) is sanitised, and links open in a new tab only.
- `frameOrigins` are validated and merged into the CSP `frame-src`.
- Only a signed-in admin can use the admin controls.

## Marketplace

To browse and install from a curated directory, see the [extension marketplace](/docs/guides/marketplace) guide.
