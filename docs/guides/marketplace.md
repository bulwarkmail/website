---
title: Extension marketplace
description: Browse and install plugins and themes from a configurable extension directory.
edition: full
editionNote: "Lite has no admin console to browse from, and plugins don't run in Lite at all."
---

# Extension marketplace

The marketplace lets an admin browse and install plugins and themes from inside the admin console, instead of downloading a ZIP and uploading it. Bulwark uses the official directory unless you point it at one you run yourself.

## Configuration

`EXTENSION_DIRECTORY_URL` defaults to `https://extensions.bulwarkmail.org`. Point it at your own directory to use that instead:

```env
EXTENSION_DIRECTORY_URL=https://extensions.example.com
```

A directory on your own network works this way too. When its address is saved in the admin console instead, set [`EXTENSION_DIRECTORY_ALLOW_PRIVATE=true`](/docs/getting-started/configuration/environment-reference#extension_directory_allow_private).

An empty value also means the official directory. The admin console has a **Marketplace** page under Extensions, next to Plugins and Themes, and it is always there. If the directory can't be reached, the page says it failed to connect and offers **Retry**; direct ZIP uploads keep working.

With `NO_THIRD_PARTY_TRAFFIC` on, Bulwark doesn't contact the official directory, and the Marketplace page says so. Only a self-hosted directory works then.

**Installing from the marketplace is restricted to the admin console.** Users can't browse it. If the admin allows user uploads, users can still upload a plugin ZIP themselves under Settings > Add-ons, and by default it only runs after an admin approved it (see [Plugins](/docs/guides/plugins#lifecycle)).

## Using the marketplace

```picture
name: marketplace-install
alt: The Marketplace page in the admin console, filtered to plugins and sorted by downloads, with the first extensions and their Quick install buttons
width: 752
1 | 92.6 | 26 | Show plugins or themes only
2 | 59.5 | 93.4 | Opens the description, permissions and changelog
3 | 22.7 | 92.7 | Installs it
```

1. Sign in to the admin console.
2. Open **Marketplace**.
3. Search, or filter by Plugins or Themes. You can sort by Newest, Most downloaded or Recently updated.
4. Open an extension to see its description, permissions, changelog and versions.
5. Choose **Install**, on its card or next to a version on its page.

Before installing, Bulwark checks the bundle's directory signature and its SHA-256, refuses a version made for another Bulwark release, asks before installing a version the publisher withdrew, and scans the code for dangerous patterns. When it refuses, the page shows the reason. There is no "trusted directory bypass".

## Directory signatures

The directory signs every version it publishes, and Bulwark checks that signature against the directory's root keys before it installs anything. There are two kinds:

- Ed25519.
- `mldsa65-ed25519`: ML-DSA-65 and Ed25519 together. It counts only when both halves verify, so it holds as long as one of the two algorithms does, also once a quantum computer can forge Ed25519.

The root keys decide which kind Bulwark checks. A directory with a post-quantum root key must sign every version with `mldsa65-ed25519`: Bulwark refuses an answer without that signature instead of falling back to Ed25519. The official directory is checked with Ed25519 until the release that pins its post-quantum key, and only with the post-quantum signature from that release on. For your own directory, the root keys come from `EXTENSION_DIRECTORY_ROOT_KEYS` (see the [configuration reference](/docs/getting-started/configuration/environment-reference#extension_directory_root_keys)).

### Require post-quantum signatures

**Require post-quantum signatures** decides what happens to a self-hosted directory that signs with Ed25519 only, or has no root keys at all. When it is on, nothing from such a directory installs. The default, `auto`, is off until 1 January 2030 and on from then. Set it on the Marketplace page or with `EXTENSION_DIRECTORY_REQUIRE_POST_QUANTUM`. It has no effect on the official directory or on a directory with a post-quantum root key.

### What the Marketplace page shows

The page shows a warning above the catalogue when the directory isn't checked with a post-quantum signature or its settings can't be read:

- **Ed25519 only:** the directory's signatures could be forged by a quantum computer. Add its post-quantum root key once its operator publishes one. The **Require post-quantum signatures** switch is next to the warning.
- **No root keys:** nothing from the directory is checked, so extensions install unsigned. With the switch on, nothing installs.
- **Root keys that can't be read:** the entry and the form Bulwark expects. Nothing installs from the directory until it is fixed.
- **A setting value that is none of auto, on or off:** the value and where it was set. Bulwark treats it as on until it is fixed.

An installed extension is available to users right away; an update keeps its previous settings. Turn it off, or set it to **On for everyone, always** (or **Always on for everyone** for a theme), on its page under Plugins or Themes. Users only get plugins once plugins are switched on for the instance under Plugins > Plugins for users, which is off by default.

## Hosting your own directory

The directory protocol is an HTTP API serving JSON manifests. Run your own when you want to:

- Maintain an internal catalog of approved plugins for your organization
- Host private themes restricted to your deployment
- Air-gap your Bulwark deployment from the public internet

The directory is the [extensions-directory](https://github.com/bulwarkmail/extensions-directory) project. Bulwark talks to its `/api/v2` endpoints, and to `/api/v3` for post-quantum signatures; run that project and point `EXTENSION_DIRECTORY_URL` at it.

### Signing keys for your directory

Your directory signs with an online key, which the directory's worker holds, and lists that key in a keyring signed by an offline root key. Bulwark trusts the root key you give it. To sign with post-quantum keys:

1. On a workstation, make a post-quantum root key and an online key with the directory's `keys.cjs generate --hybrid`. Keep both in your password manager.
2. Sign a keyring v2 with the root key that lists the online key, and import it on the directory server.
3. Put the online key on the server in a file only the worker user can read, and point `HYBRID_SIGNING_KEY_FILE` at it. The worker refuses a key file other users can read. New versions are then signed with both keys.
4. Sign the versions published before with `resign-hybrid.cjs --write`. The worker also signs every served version that lacks the current key's signature at start and every minute, for example after an extension is unsuspended.
5. Give Bulwark the root key: `EXTENSION_DIRECTORY_ROOT_KEYS=mldsa65-ed25519:<root public key>`. From then on Bulwark installs only post-quantum signed versions from your directory.

To rotate the online key, sign and import a keyring that lists the old and the new key as active, and wait at least 10 minutes: Bulwark keeps a directory's keyring for 10 minutes. From 1.23 it fetches the keyring once more when a version is signed by a key it doesn't know yet, at most once a minute; earlier releases wait for the 10 minutes to pass. Then switch the worker to the new key, re-sign, and import a keyring with the old key retired, or revoked if it leaked. Bulwark accepts a post-quantum signature only from a key the keyring lists as active.

The directory's [README](https://github.com/bulwarkmail/extensions-directory#post-quantum-signatures) has the commands for each step.

## Safety model

The marketplace does **not** implicitly trust the directory:

- A bundle needs a valid directory signature whenever Bulwark knows the directory's root keys: they are built in for the official directory, and `EXTENSION_DIRECTORY_ROOT_KEYS` sets them for your own. With a post-quantum root key, only a post-quantum signature counts (see [Directory signatures](#directory-signatures)). The bundle must also match the SHA-256 the directory lists.
- All installed bundles run through the same JS pattern scanner used for direct admin uploads.
- Plugins must declare permissions; admins see them on the extension's page before installing.
- The HTTP proxy enforces declared origin allowlists at runtime.
- `frameOrigins` in the plugin manifest are strictly validated as `https://host` and merged into the host CSP `frame-src` only when the plugin is enabled.

See [Plugins](/docs/guides/plugins) for the full plugin security model.

## Updates

When a newer version of an installed plugin is published in the directory, the marketplace surfaces an update prompt. Updates are not automatic - admins approve each update so a malicious or breaking new version can't roll out without review.

## Related pages

- [Plugins](/docs/guides/plugins) - plugin architecture, hooks, and security
- [Customization](/docs/guides/customization) - themes and branding
- [Admin console](/docs/guides/admin) - overview of the admin console
