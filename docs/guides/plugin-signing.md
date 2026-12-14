---
title: Plugin signing
description: How Bulwark signs the plugins an admin installs, what browsers check, and what to do after an upgrade or a key change.
order: 6.5
edition: full
editionNote: "Lite runs no plugins, so it signs and checks nothing."
---

# Plugin signing

Plugin bundles are signed when an admin installs, updates or rolls them back, with two keys: Ed25519, and a hybrid key (ML-DSA-65 and Ed25519, both must verify). The hybrid signature covers a statement of the plugin's id, version, tier, permissions, web origins, API paths, embeds, credentials and the hash of its code, so a bundle can't pass for another plugin or with more reach. Browsers that see the hybrid key in `/api/plugin-signing-pubkey` accept only the hybrid signature and refuse any bundle without a valid signature, whatever its tier. The page's embeds (`frame-src`) also count only when the signed statement names them.

## What browsers check

On a server with the hybrid key, what a plugin may do in the browser comes from its verified statement and from nowhere else. The browser keeps the statement and its signature with the plugin, checks them again at every start against what the server lists, and takes a changed tier, permission, web origin, API path or credential only when a signature over the new statement verifies. Otherwise the plugin stops in that browser, its data stays, and the Plugins page lists it with what changed since it was signed.

While the browser can't check a signature (the server can't hand out its keys or the plugin's signature right now), a plugin runs only if the server lists exactly what it was verified as; otherwise it waits for the next start of the app. The same holds for a new version that can't be downloaded or checked: the old version keeps running only if the new one lists the same permissions and reach.

A plugin once verified under the hybrid key stays held to it, also if the server stops listing that key. To move such a plugin to a server without keys, remove it, let browsers start once, and install it again.

On a server with Ed25519 alone, the signature covers the code only, and the browser takes tier, permissions and reach from the server's plugin list. A server with no signing key signs nothing, and browsers load only plugins that aren't privileged from it.

## The keys

Bulwark makes the hybrid key when the first plugin is installed, in `data/admin/plugin-signing-pq.key`, or in the shared store with `REDIS_URL`. To keep both keys outside the data dir, set [`PLUGIN_SIGNING_KEY_FILE`](/docs/getting-started/configuration/environment-reference#plugin_signing_key_file) and [`PLUGIN_SIGNING_PQ_KEY_FILE`](/docs/getting-started/configuration/environment-reference#plugin_signing_pq_key_file-next-release). Make the hybrid key file with the script in a checkout, or with openssl:

```bash
node scripts/plugin-signing-pq-key.mjs /run/secrets/plugin-signing-pq.key

# without a checkout
printf '{"alg":"mldsa65-ed25519","secretKey":"%s"}\n' "$(openssl rand -base64 64 | tr -d '\n')" > plugin-signing-pq.key
chmod 600 plugin-signing-pq.key
```

If the hybrid key file can't be read, no plugin is installed or updated until it is fixed, and the Plugins page shows why and what to do.

## Signing installed plugins

With the keys in the data dir or the shared store, Bulwark signs the plugins already installed once, at the first start of a version that needs it. When either key comes from a `*_FILE` variable, Bulwark never signs plugins on its own: after the upgrade or a key change, the Plugins page lists the plugins browsers refuse.

Each row says what its signature files are (not signed with ML-DSA-65 yet, no signature the server can check, a signature file it can't read, a signature it can't verify, or another plugin's signature file), what the plugin was last signed as when that can be checked, and what it is now, with any difference marked and its tier and permissions in words, including a permission it gets by its id without listing it. Sign a plugin as installed only if it is what you installed; otherwise install it again. Each row has its own **Sign as installed**; signing it is confirmed in the page, and the server takes the request from a signed-in admin of this instance only.

**Sign N plugins with no permission to read, send or change data** takes only plugins with no signature files at all that run in the strict sandbox, embed nothing, reach no web origins, API paths or credentials, and only show something: buttons, banners, panels, menu entries. Like every plugin, they still see which page is open, with message and contact ids and Files folder names in its address, and the app's error messages. A plugin that reads mail, contacts, calendars, files, settings, the account or the directory, counts mail in inbox tabs, sees what the user types or presses, opens the composer or writes into it, or sends, writes or changes anything, is signed on its own after reading its row. Each signing is recorded in the audit log.

## Damaged registry entries

A plugin whose registry entry has the wrong shape (a permission or origin list that isn't a list) is listed as damaged and can't be signed. Browsers stop it at their next start, keep its data, and don't load it. Install it again.

## Read-only configuration

With `ADMIN_CONFIG_READONLY` and no hybrid key, plugins are signed with Ed25519 alone. That signature covers the code, not the tier, permissions or what the plugin may reach (web origins, API paths, embeds, credentials): whoever can change the plugin registry can widen them. The Plugins page says so. Set `PLUGIN_SIGNING_PQ_KEY_FILE` to give a read-only deployment the hybrid key.

## Several instances and key changes

Every instance of a deployment needs the same keys; one with other keys refuses to sign and its plugin routes answer 503 with that reason.

To rotate on purpose, change the keys on every instance and delete the shared store's `plugin-signing-key-fingerprint` and `plugin-signing-key-set-fingerprint` keys. Until the plugins are signed under the new key, browsers keep running a plugin the server lists unchanged on what they checked before. A plugin whose permissions or reach changed waits, and its card in Settings says the server's signing key changed. Versions kept for rollback from before a rotation can't be restored; install them again.

## Related pages

- [Plugins](/docs/guides/plugins)
- [Updating](/docs/deployment/updating#plugin-signatures-next-release)
- [Several instances](/docs/deployment/multi-instance)
