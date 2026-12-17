---
title: Lifecycle
description: What happens to a Bulwark plugin and its data when it is installed, updated, turned off, disconnected and removed, and what the plugin must clean up itself.
order: 9
edition: full
editionNote: "Plugins run in Bulwark (not Lite)."
---

# Lifecycle

How a plugin starts, changes and goes, as Bulwark 1.24 handles it. The admin's side of the same steps is under [Lifecycle](/docs/guides/plugins#lifecycle) on the Plugins page.

## Install

Bulwark checks the manifest, the files and the permissions at install. A plugin that needs a newer webmail is refused with "This plugin needs Bulwark 1.24.0 or later. This is Bulwark 1.23.0: ask your administrator to update it, or install an older version of the plugin." A user's own upload shows the consent dialog with every permission; a plugin the admin installed is managed and asks no one.

## Start

The background frame runs `activate(api)` and registers the plugin's hooks. Hook handlers can be called as soon as the bundle has run, while `activate` may still be running. A handler that needs something `activate` sets up waits for it:

```js
let ready;
export function activate(api) {
  ready = loadState(api);
}
export const hooks = {
  async onReaderNotices(_n, { email }) {
    const state = await ready;
    return noticesFor(state, email);
  },
};
```

Not every plugin starts with the app. See [Speed and errors](/docs/extensions/plugins/speed-and-errors#when-a-plugin-starts).

## Update

An update replaces the code and keeps the plugin's settings, storage and connected accounts. A plugin the user turned on stays on and its frames reload with the new version.

- When the new version asks for no new permissions, the user isn't asked anything. The toast says "<Plugin> updated to <version>".
- When it adds permissions, the user is asked only for those: "<Plugin> <version> asks for more", listing the new ones. If they don't allow them, the update is installed and the plugin stays off until they turn it on.
- A plugin that reaches more web hosts is asked about again the same way.
- With admin approval required for user uploads, the new package waits for approval like the first one.

Use `optionalPermissions` for what a new version can do without, so an update that needs it doesn't stop the plugin for users who decline.

## Turning off

A plugin the admin turns off, or one that reaches outside hosts while the no-third-party mode is on, stops for every user. Its frames, hooks and actions go. What it stored, its settings and the accounts users connected for it stay, and turning it on again brings it back as each user left it. An open Bulwark stops it at its next policy refresh, at the latest after 15 minutes. `onUninstall` isn't called.

## Disconnect

The plugin's page in Settings > Add-ons lists the accounts a user connected for it (`credentials` with `"scope": "user"`), each with **Disconnect**. Before the host deletes the account, it calls the plugin's `onDisconnect({ credentialId })` hook (`http:proxy`). The proxy still reaches the service with that account then, so the plugin can revoke the token or app password it made there. It has 5 seconds, and the button is busy meanwhile; then the account is deleted whatever the plugin did. A plugin that is turned on but hasn't started yet (one that starts on demand, or right after a reload) is started for it first, when it registered `onDisconnect` the last time it ran.

```js
export const hooks = {
  async onDisconnect({ credentialId }) {
    if (credentialId === 'nextcloud') {
      await api.proxy.fetch('nextcloud', '/ocs/v2.php/core/apppassword', {
        method: 'DELETE', headers: { 'OCS-APIRequest': 'true' },
      });
    }
  },
};
```

The hook isn't called when the plugin disconnects an account itself with `api.proxy.disconnect`, nor on removal, where `onUninstall` is the place. A key the user made on the service and pasted into the Connect dialog is theirs: don't revoke it, and say in your texts that it stays on the service.

## Removal

### onUninstall

The `onUninstall({ reason })` hook is called once, for this plugin only:

- `reason: "user"`: the user removes the plugin in Settings > Add-ons. A plugin the user turned off starts once for it, with the permissions it last ran with, if its last run registered `onUninstall` and it wasn't stopped for failing; the removal question then says so.
- `reason: "admin"`: the administrator removed the plugin while the app is open; the next policy refresh finds it gone.

It runs with the plugin's permissions, storage and frames still in place, and has 5 seconds. Then its frames go and the host removes its data. It isn't called when the app was closed while the admin removed the plugin (the next start removes the data without it), nor when the plugin is only turned off.

```js
export const hooks = {
  async onUninstall() {
    ourSectionEnabled = false;
    await api.sieve.regenerate();               // drops our onSieveScriptGenerate section
    await removeOurKeywords();
    indexedDB.deleteDatabase('my-plugin-store');
  },
};
```

After an admin's removal the server has already deleted every user's connected accounts for the plugin and the proxy refuses it, so revoking on other servers works only in a user's own removal and in `onDisconnect`.

### What the host removes

On a user's or an admin's removal the host removes, in every browser that opens Bulwark afterwards:

- the background and slot frames, hooks, actions and per-composer action states, text checkers, list filters, day labels, print themes, pages with their place in the rail, the section title, the side panel and notices
- everything it remembers to draw the plugin before it starts: slot offers, frame heights, actions, sidebar rows, keyword badges, sender pictures, declared send hooks, the folded state of its sidebar section
- the cached bundle and preview
- every `api.storage` key of the plugin, for every account in that browser
- in the account's synced settings: its synced storage keys and its settings; whether it was on stays
- the accounts connected for it: on a user's removal those of every login in that browser, on an admin's removal those of all users, on the server at once
- a pending approval request of the user's
- app passwords Bulwark made on the user's mail server for it, revoked at that user's next start

### What the plugin removes

What the plugin put elsewhere stays unless the plugin removes it in `onUninstall`:

- its section of the user's Sieve script
- keywords and the tag definitions it created
- calendar events, tasks or contacts it created
- tokens and app passwords it created on other services
- its own IndexedDB databases

A filter section of a plugin that is no longer installed keeps running. Users see it in Settings > Filters as "Rules from <plugin id>" and can remove it there.

Data a plugin shares with a team, such as keywords on a team mailbox's messages, belongs to the team: one member removing the plugin must not clear it.

## Sign-out and device wipes

At sign-out Bulwark removes what plugins kept for that account in the browser: storage values, remembered actions, sidebar rows and keyword badges, sender pictures, reader notices and detail rows. When it deletes all data from a device, whether an admin asked for the wipe or the organisation asks for deletion after a forced sign-out, and nobody stays signed in, every plugin is removed from that browser with its code and data. Plugins the admin installed come back from the server at the next sign-in; plugins the user uploaded are gone. `onUninstall` isn't called then, so don't keep anything in the browser the user would miss.
