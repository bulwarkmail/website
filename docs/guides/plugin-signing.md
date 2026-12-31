---
title: Plugin signing
description: How Bulwark signs the plugins an admin installs, what browsers check, and what to do after an upgrade or a key change.
edition: full
editionNote: "Lite runs no plugins, so it signs and checks nothing."
---

# Plugin signing

Plugin bundles are signed when an admin installs, updates or rolls them back, with two keys: Ed25519, and a hybrid key (ML-DSA-65 and Ed25519, both must verify). The hybrid signature covers a statement of the plugin's id, version, tier, permissions, web origins, API paths, embeds, credentials and the hash of its code, so a bundle can't pass for another plugin or with more reach. Browsers that see the hybrid key in `/api/plugin-signing-pubkey` accept only the hybrid signature. They refuse any bundle without a valid signature, whatever its tier. The page's embeds (`frame-src`) also count only when the signed statement names them.

## What browsers check

On a server with the hybrid key, what a plugin may do in the browser comes from its verified statement and from nowhere else. The browser keeps the statement and its signature with the plugin and checks them again at every start against what the server lists. It takes a changed tier, permission, web origin, API path or credential only when a signature over the new statement verifies. Otherwise the plugin stops in that browser, its data stays, and the Plugins page lists it with what changed since it was signed.

Sometimes the browser can't check a signature, because the server can't hand out its keys or the plugin's signature right now. A plugin then runs only if the server lists exactly what it was verified as. Otherwise it waits for the next start of the app. The same holds for a new version that can't be downloaded or checked: the old version keeps running only if the new one lists the same tier, permissions and reach.

A plugin once verified under the hybrid key stays held to it, also if the server stops listing that key. To move such a plugin to a server without the hybrid key, remove it, let browsers start once, and install it again.

On a server with Ed25519 alone, the signature covers the code only, and the browser takes tier, permissions and reach from the server's plugin list. A server with no signing key signs nothing, and browsers load only plugins that aren't privileged from it.

A build of your own can pin the keys so browsers no longer take them from the server; see [Pinning the keys into a build](#pinning-the-keys-into-a-build).

## The keys

Bulwark makes each key when it is first needed: at the first plugin install, or at the first start with plugins installed. It keeps them in the admin config dir (`plugin-signing.key` and `plugin-signing-pq.key`), or in the shared store with `REDIS_URL`. To keep both keys outside, set [`PLUGIN_SIGNING_KEY_FILE`](/docs/getting-started/configuration/environment-reference#plugin_signing_key_file) and [`PLUGIN_SIGNING_PQ_KEY_FILE`](/docs/getting-started/configuration/environment-reference#plugin_signing_pq_key_file-from-123). Make the hybrid key file with the script in a checkout, or with openssl:

```bash
node scripts/plugin-signing-pq-key.mjs /run/secrets/plugin-signing-pq.key

# without a checkout
umask 077
printf '{"alg":"mldsa65-ed25519","secretKey":"%s"}\n' "$(openssl rand -base64 64 | tr -d '\n')" > /run/secrets/plugin-signing-pq.key
```

If the hybrid key file can't be read, no plugin is installed or updated until it is fixed. The Plugins page shows why and what to do.

## Signing installed plugins

With the keys in the config dir or the shared store, Bulwark signs the plugins already installed once, at the first start of a version that needs it. When either key comes from a `*_FILE` variable, Bulwark never signs plugins on its own. After the upgrade or a key change, the Plugins page lists the plugins browsers refuse.

Each row says what its signature files show: not signed with ML-DSA-65 yet, no signature the server can check, a signature file it can't read, a signature it can't verify, or another plugin's signature file. It shows what the plugin was last signed as, when the server can check that. It shows what the plugin is now, with any difference marked. Tier and permissions are in words, including a permission the plugin gets by its id without listing it.

Sign a plugin as installed only if it is what you installed; otherwise install it again. Each row has its own **Sign as installed**. You confirm it in the page, and the server takes the request only from a signed-in admin of this instance. Each signing is recorded in the audit log.

**Sign N plugins with no permission to read, send or change data** signs several plugins at once. It takes a plugin only when all of this holds:

- It has no ML-DSA-65 signature yet, and its Ed25519 signature, if any, matches its code.
- It runs in the strict sandbox and embeds nothing.
- It reaches no web origins, API paths or credentials.
- It only shows something: buttons, banners, panels, menu entries.

Like every plugin, these still see which page is open, with message and contact ids and Files folder names in its address, and the app's error messages. You sign every other plugin on its own, after reading its row. That covers a plugin that reads mail, contacts, calendars, files, settings, the account or the directory. It also covers one that counts mail in inbox tabs, sees what the user types or presses, or opens or writes into the composer. And it covers any plugin that sends, writes or changes something.

## Damaged registry entries

A plugin whose registry entry has the wrong shape (a permission or origin list that isn't a list) is listed as damaged and can't be signed. Browsers stop it at their next start, keep its data, and don't load it. Install it again.

## Read-only configuration

With `ADMIN_CONFIG_READONLY` and no hybrid key, plugins are signed with Ed25519 alone. That signature covers the code, not the tier, permissions or what the plugin may reach (web origins, API paths, embeds, credentials). Whoever can change the plugin registry can widen them. The Plugins page says so. Set `PLUGIN_SIGNING_PQ_KEY_FILE` to give a read-only deployment the hybrid key.

## Several instances

Every instance of a deployment needs the same keys. An instance with other keys refuses to sign, and its plugin routes answer 503 with that reason.

## Rotating the keys

What happens after a new key depends on where the keys live:

- **Keys Bulwark keeps (config dir or shared store), new hybrid key:** the next start signs every plugin whose Ed25519 signature still verifies, as the registry lists it at that moment. A registry entry someone changed in the meantime is signed as it stands. Check the Plugins page before you rotate.
- **Keys Bulwark keeps, new Ed25519 key:** nothing is signed automatically. Every plugin stays refused until you sign it on its own on the Plugins page.
- **Keys from `*_FILE` variables:** nothing is signed automatically, whichever key changed.

After a rotation, the Plugins page can't show what a plugin was last signed as, because the old signatures don't verify under the new key.

To rotate keys that Bulwark made itself:

1. Open the Plugins page. Check that no plugin is listed as refused and that each one is what you installed.
2. Stop every instance.
3. Remove the key you rotate. In the config dir, delete `plugin-signing-pq.key` for a new hybrid key, and `plugin-signing.key` for a new Ed25519 key. In the shared store, delete the matching `plugin-signing-key-pq` and `plugin-signing-key` entries.
4. With a shared store, also delete `plugin-signing-key-fingerprint` and `plugin-signing-key-set-fingerprint`.
5. Start the instances. Bulwark makes the new key when it first needs it; with a shared store, the other instances take it from there.
6. Open the Plugins page and sign what it lists.

In Valkey or Redis each entry's name starts with the store's prefix and `kv:`. With the default [`REDIS_KEY_PREFIX`](/docs/getting-started/configuration/environment-reference#redis_key_prefix), that is `bulwark:kv:`:

```bash
valkey-cli DEL bulwark:kv:plugin-signing-key-pq bulwark:kv:plugin-signing-key-fingerprint bulwark:kv:plugin-signing-key-set-fingerprint
```

To rotate keys from `*_FILE` variables, replace the files on every instance, delete the two fingerprint entries in the shared store, and start the instances.

Until a plugin is signed under the new key, browsers keep running it as they checked it before, as long as the server lists it unchanged. A plugin whose permissions or reach changed waits, and its card in Settings says the server's signing key changed. Versions kept for rollback from before a rotation can't be restored; install them again.

## Pinning the keys into a build

From 1.26.4, a build can pin the public signing keys with [`NEXT_PUBLIC_PLUGIN_SIGNING_KEYS`](/docs/getting-started/configuration/environment-reference#next_public_plugin_signing_keys-build-time) (`--build-arg` for Docker). Browsers then stop taking signing keys from the server alone: managed plugins only start while the server signs with a pinned key, and a pinned hybrid key rules out Ed25519 alone. If the server signs with another key, the plugin stays off and Settings says the server signs plugins with a key this webmail doesn't trust.

Read the base64 keys from `/api/plugin-signing-pubkey` (`publicKey` and the `publicKey` of each entry in `keys`) and pass them separated by commas. The build stops if the variable is set and holds no valid key.

```bash
docker build --build-arg NEXT_PUBLIC_PLUGIN_SIGNING_KEYS="<key1>,<key2>" .
```

While rotating keys, build with both the old and the new keys listed, rotate and sign the plugins, then rebuild with only the new keys.

Pinning doesn't stop an admin account, because the server signs what an admin installs, nor anybody who can read the signing keys. Keep both keys outside the admin config directory with `PLUGIN_SIGNING_KEY_FILE` and `PLUGIN_SIGNING_PQ_KEY_FILE`. With pinned keys, plugins from the server need a connection to start.

## Related pages

- [Plugins](/docs/guides/plugins)
- [Updating](/docs/deployment/updating/release-notes#plugin-signatures-123)
- [Several instances](/docs/deployment/multi-instance)
