---
title: Notes for 1.23 to 1.25
description: "What an admin has to do or know when updating to Bulwark 1.23, 1.24 or 1.25."
edition: both
---

# Notes for 1.23 to 1.25

Read the part for every version between the one you run and the one you update to. They apply to every kind of install.

## Update to 1.25

Docker, Kubernetes and Node.js installs update to 1.25 the way they did before. To get updates that install by themselves from then on, [move a Compose install to the installer](/docs/deployment/installer/from-compose).

- Settings that `policy.json` locks or hides are now locked or hidden on every row in Settings. Before, some rows stayed editable until the next policy load put the value back.
- When `config.json`, `policy.json` or `admin.json` exists but can't be read, Bulwark answers 503 and names the file in the container's log. Before, it started with the defaults and showed the setup wizard.
- The message details show Stalwart's spam score only when you turn on **Show Stalwart's spam score** in the admin console or set [`STALWART_SPAM_HEADERS=true`](/docs/getting-started/configuration/environment-reference#stalwart_spam_headers).

## Translation (1.24)

Bulwark 1.24 no longer sends message text to the public MyMemory service. Plugins translate only through your own LibreTranslate at `LIBRETRANSLATE_URL`. A server that relied on the old default, with no `LIBRETRANSLATE_URL` set, has no translation after the update: the Translate plugin tells users to ask their administrator. To keep translating, run a LibreTranslate and set `LIBRETRANSLATE_URL` (and `LIBRETRANSLATE_API_KEY` when it needs one). `TRANSLATION_PROVIDER=mymemory` now turns translation off; remove it. See [`TRANSLATION_PROVIDER`](/docs/getting-started/configuration/environment-reference#translation_provider).

## Plugins (1.24)

- Turning a plugin off keeps every user's data and connected accounts; removing it deletes the accounts all users connected for it at once. See [Lifecycle](/docs/guides/plugins#lifecycle).
- A device wipe now removes every plugin from that browser. Plugins you installed come back at the next sign-in.
- The official plugins need Bulwark 1.24 in their new versions. Update Bulwark first, then the plugins from the marketplace.

## Plugin signatures (1.23)

Plugins installed with Bulwark 1.10.0 to 1.14.2 that were never loaded since have no signature yet. With the signing keys in the admin config dir or the shared store, the first start of this version signs them once. With `PLUGIN_SIGNING_KEY_FILE` or `PLUGIN_SIGNING_PQ_KEY_FILE`, nothing is signed automatically. Every installed plugin then stays refused until an admin signs it on the Plugins page or installs it again. Read each row before you sign it: it says what the plugin is now, with its permissions in words, and what its signature files show.

The button that signs several plugins at once takes only plugins with no permission to read, send or change data: they only show something. Use it only right after the upgrade to this version. At any other time, a plugin without signatures may have been changed by someone who can write the server's files. Sign every other plugin on its own, such as one that reads mail, contacts, calendars, files or settings, counts mail in inbox tabs, or opens the composer. After that, Bulwark signs plugins only when they are installed, updated or rolled back, and browsers refuse any plugin without a valid signature.

A key change signs plugins automatically only in one case: keys Bulwark keeps itself and a new hybrid key. The next start then signs every plugin whose Ed25519 signature still verifies, as the registry lists it at that moment, so check the Plugins page before you rotate. A new Ed25519 key, or keys from `*_FILE` variables, sign nothing: sign each plugin on its own. [Rotating the keys](/docs/guides/plugin-signing#rotating-the-keys) has the steps.

A plugin installed with 1.14.2 or earlier whose package listed its permissions as text instead of a list shows "its registry entry is damaged" on the Plugins page, and browsers stop it. Install it again.

Browsers now check at every start that a plugin's permissions, tier and reach are what its signature says. A plugin whose registry entry was changed without signing it again stops in every browser, with its data kept, until the entry matches its signature or the plugin is installed again.

With `ADMIN_CONFIG_READONLY`, Bulwark can't write signatures. Plugins from 1.10.0 to 1.14.2 then stay refused until you start once with a writable config, or install them again with a writable config.

Versions kept for rollback from before this release have no signatures and can't be restored; install the version you want instead.

During a rolling update with several instances, plugins installed on an instance of the old version are refused once the update is done; install them again. Privileged plugins on a separate plugin origin may not start until every instance runs the new version; after 20 seconds they show "reload the page once the update is done".

[Plugin signing](/docs/guides/plugin-signing) describes the keys and the Plugins page.
