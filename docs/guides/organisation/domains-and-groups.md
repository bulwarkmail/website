---
title: Domains and groups
description: Give the users of some domains, or the members of some groups, their own settings.
edition: both
---

# Domains and groups

By default every user gets the same settings. With an entry for a domain or a group, some of them get different ones: a customer on a shared instance, a department or a team.

You need the admin console, and for a group its address in Stalwart, such as `support@example.com`. The group has to have a mailbox.

## Example: one rule for the support team

The people in the group `support@example.com` get a question before every mail leaves, and can't switch it off. Everyone else keeps their choice.

1. Open **Admin > Users > Domains and groups** and add an entry: the label **Support**, and the group address `support@example.com`. Save.
2. Open **Users > Features and settings**. In the **Applies to** bar at the top, pick **Support**. What you change now is for this entry only.
3. Under **Locked settings**, set **Confirm before sending** to on and lock it.
4. Check it before anybody gets it: open **Policy simulation** on the same page, enter `anna@example.com` and, under **Groups**, `support@example.com`. The setting shows as locked, set by **Support**. Then take the group out: for an Anna outside the team the setting is not locked.
5. Click **Save policy**. Users get the change within 15 minutes, or when they reload Bulwark.
6. **Set Applies to back to Everyone** before you change anything else. The bar keeps its choice when you go to the next page under **Users**, and a company signature you write now would reach the support team only.

To see it as a user, sign in as someone from the group and write a mail: Bulwark asks before it sends, and in **Settings > Accessibility** the setting says **Set by your organisation**. For someone outside the group nothing has changed.

<img class="theme-light-only" src="/screenshots/light-admin-domains.webp" alt="Domains and groups in the admin console, with an entry for the Meridian Labs domain and one for the Support group" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-domains.webp" alt="Domains and groups in the admin console, with an entry for the Meridian Labs domain and one for the Support group" width="5120" height="2880" />

## Entries

- **Domains** match users by the domain of their address. From the release after 1.25.1 that is the address the mail server reports for the account, not the name or alias typed at sign-in; where the server's account names have no domain, the typed name decides. `example.com` matches `anna@example.com`; `*.example.com` matches `anna@eu.example.com` but not `anna@example.com`.
- **Groups** match the members of a Stalwart group, by the group's address (`sales@example.com`). A user counts as a member when the group's mailbox is in their session, which is the case for every group Stalwart lets them use. Groups without a mailbox are invisible to Bulwark.

With [custom JMAP servers](/docs/getting-started/configuration/environment-reference#allow_custom_jmap_endpoint) allowed, only logins at a server you configured get domain and group entries (from the release after 1.25.1).

The **Applies to** bar at the top of the other pages under **Users** picks whose settings you change. A value the entry doesn't set comes from **Everyone**; the page shows it as "From Everyone: …". When the entry sets its own value, the page shows Everyone's value next to it, with **Use Everyone's value** to go back to it.

The Features and settings page has the same bar once an entry exists.

<img class="theme-light-only" src="/screenshots/light-admin-policy.webp" alt="The Features and settings page in the admin console, with some features switched off and settings locked to a value" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-policy.webp" alt="The Features and settings page in the admin console, with some features switched off and settings locked to a value" width="5120" height="2880" />

## When several apply

Bulwark starts with Everyone's settings, applies the matching domain entries, then the matching group entries, each in the order of the list on the page. A later entry wins for the settings it sets. To make a group override its domain, keep it as it is: groups always come after domains.

## Preview a change

Open **Features and settings** and edit a setting without saving. In the policy simulator, enter an address or a domain and the group addresses to include. For example, try `jo@example.org` first by itself, then with `sales@example.org`. Compare the saved and proposed values, the matching scopes and the locks. A group can override a domain even when the group appears first in the editor.

The simulator uses the membership you supply. It does not look up group membership or count users on the mail server. It can show which scopes change and which settings apply in Bulwark. It cannot confirm enforcement by the mail server or identity provider. Discard the edits to leave the policy unchanged.

### Estimate affected accounts

With unsaved changes in the simulator, open **Estimate affected accounts**. Paste one account per line followed by its group addresses. Separate addresses with spaces or commas. For example, use the following sample to compare a group member with another account in the same domain and an account in a different domain.

```text
jo@example.org sales@example.org
lee@example.org
sam@example.net
```

Choose **Estimate impact**. Each account counts once if at least one effective setting or lock changes after applying all matching scopes. Moving an unchanged value to a different source does not count. A missing group can change the result. Include the memberships the account actually has in its session.

The estimate covers only the supplied sample. The browser processes up to 5,000 lines, 4,096 characters per line and 512 KiB in total. Correct any duplicate addresses or invalid entries before using the result. Editing the policy or sample clears the result. Closing the section clears the sample. Bulwark does not upload the sample or save it with the policy.

## Restore a policy

Set `ADMIN_POLICY_HISTORY=true` on all replicas to keep a copy of the previous policy before a dashboard save or file import. In **Features and settings**, open the simulator and select a capture time. Check the list of changes, then choose **Preview as draft**. Loading the draft replaces unsaved changes in this editor. Compare the effective values for affected users before saving. Saving replaces the entire policy, including organisation settings and scopes. Discarding the draft leaves the live policy alone.

If someone else saved while you reviewed the draft, reload and compare again. A failed save can leave a copy of the current policy in the list. Editing files directly and automatic cleanups such as removing a plugin do not create copies.

History keeps up to 20 distinct versions or 8 MiB, whichever comes first. If one policy exceeds that limit, back it up before disabling history to save again. Protect `policy-history.json` in the configuration store like `policy.json`. Both can contain private calendar feed addresses. Turning off history hides the list and stops new captures. It leaves existing copies in storage.

## What a user gets

**Effective policy** on the same page takes an address and the groups the user belongs to, and lists every setting that isn't at Bulwark's default with the entry that set it. It works on the settings as they are on the page, saved or not, so you can check a change before saving it.

<img class="theme-light-only" src="/screenshots/light-admin-domains-effective.webp" alt="The Effective policy for nora@meridianlabs.example in the Support group, listing each setting with the entry that set it" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-domains-effective.webp" alt="The Effective policy for nora@meridianlabs.example in the Support group, listing each setting with the entry that set it" width="5120" height="2880" />

In Settings, users see each locked value with **Set by your organisation** next to it, in place of a control they can't use.

<img class="theme-light-only" src="/screenshots/light-settings-locked.webp" alt="A setting in the user's Settings shown at the organisation's value, marked Set by your organisation" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-settings-locked.webp" alt="A setting in the user's Settings shown at the organisation's value, marked Set by your organisation" width="5120" height="2880" />

## What can't be set per domain or group

- Plugins, themes and push relays are installation-wide. Default sidebar apps can differ: pick the entry under **Applies to** on **Features and settings** and click **Set apps for this scope**.
- The plugin switches (plugins, user uploads, approval) and the account list backup are checked by the server for requests it can't tie to a user, so they stay global.
- **No third-party traffic** (Users > Security) is a server setting.

## Who sees which entries

The policy reaches the browser, so a user could read the settings of the entries Bulwark sends them. Bulwark sends each browser only the entries for the domains it is signed in with, plus group entries whose group address is in one of those domains. This needs `SESSION_SECRET`: without it the server can't tell users apart and sends all entries to everyone who is signed in.

Bulwark Lite reads `policy.json` as a public file, so on Lite every visitor can read every entry.

Locks from domain entries also hold when settings are saved to the server (settings sync). Locks from group entries are applied by the browser.

## The policy file

Everything on the pages under **Users** is stored in `policy.json` in `ADMIN_CONFIG_DIR`, except the No third-party traffic switch, which is in `config.json`. Export and import don't carry it.

- **Export policy.json** downloads the file as the server uses it.
- **Import a file** shows what the file would change (entries, organisation settings, locked settings, features, defaults) and replaces the policy only when you confirm. The file goes through the same checks as a `policy.json` read from disk: anything invalid is dropped.

Both are recorded in the audit log. With `ADMIN_CONFIG_READONLY` set (the file comes from git or a read-only mount), the pages can't save and say why.

The entries look like this in the file:

```json
{
  "features": { "calendarEnabled": true },
  "restrictions": {},
  "organisation": { "session": { "idleMinutes": 60 } },
  "scopes": [
    {
      "id": "customer-b",
      "label": "Customer B",
      "match": { "domains": ["customer-b.example", "*.customer-b.example"] },
      "policy": {
        "features": { "calendarEnabled": false },
        "organisation": { "session": { "idleMinutes": 15 } }
      }
    },
    {
      "id": "support",
      "label": "Support team",
      "match": { "groups": ["support@example.com"] },
      "policy": {
        "restrictions": { "density": { "locked": true, "value": "compact" } }
      }
    }
  ]
}
```

An entry's `policy` takes the same `features`, `restrictions` and `defaults` as the top level of the file, and the `organisation` settings described on the other pages of this section. `id` is lowercase letters, digits and dashes.

The old `sessionTimeout` setting did nothing. When the top level of the file locks or presets it to a number of minutes, that number moves to `organisation.session.idleMinutes` when the file is loaded, unless `idleMinutes` is already set. Inside an entry it isn't moved.
