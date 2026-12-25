---
title: Admin sign-in
description: "Who gets into the admin console: the admin password, Stalwart administrators, SSO, admin groups, delegates and the API."
edition: full
editionNote: "The admin console is part of Bulwark (not Lite)."
---

# Signing in

The admin console lives at `/admin` (below the base path if you set one). It uses a separate session from the user app, so you can be signed in as both a regular user and an admin in the same browser.

What a Stalwart administrator account is worth here is configurable, under **Authentication** in the admin console or with `STALWART_ADMIN_ACCESS`:

| Value | Effect |
| --- | --- |
| `auto` (default) | Stalwart admins see the admin shield in the app and are signed into `/admin` without the Bulwark admin password |
| `password` | Stalwart admins see the shield but must enter the Bulwark admin password like everyone else |
| `off` | Stalwart admin status is ignored; `/admin` is reachable only through `/admin/login` with the admin password |

`password` and `off` need an admin password to exist, from the wizard or `ADMIN_PASSWORD`, or the admin console would have no way in.

**Additional admin accounts**, under **Authentication > Admin access**, lists mail accounts that get the same access as Stalwart admin accounts without an admin role in Stalwart, and follow the setting above. Each entry is tied to one configured mail server. The account has to match the name the mail server reports for the signed-in user; upper and lower case of ASCII letters count as the same. The list can only be set in the admin console, not in the environment.

Taking admin access away also ends a session that is already open. From the release after 1.25.1, a change to these settings counts at once, and a change at the mail server or identity provider within about a minute. When neither of those answers, nobody is signed out.

## Signing in with SSO

When OAuth sign-in is on and the setting above is `auto`, the admin sign-in page at `/admin/login` has a **Sign in with SSO** button. It signs you in to the webmail through your identity provider and brings you back to the admin page you asked for. The console then opens for that account if it is a Stalwart admin, one of the additional admin accounts or a member of an admin group. An account that is none of these lands back on the sign-in page, which says so.

The admin session is tied to that webmail sign-in: signing the account out of the webmail ends it.

## Admin groups

**Admin groups**, under **Authentication > Admin access**, lists groups at your identity provider whose members get the same access as Stalwart admin accounts. Admins are then kept where you keep your users: from the release after 1.25.1, someone you take out of the group loses the console within about a minute, an open session included.

- Membership is read from the provider's userinfo endpoint, asked with the token of the user's own webmail sign-in. It applies to accounts that sign in with SSO; a password sign-in has no provider token to ask with.
- The provider has to put the groups into its userinfo answer. Most need a scope for that, often `groups`: add it under **Extra scopes** (`OAUTH_EXTRA_SCOPES`), then sign in again.
- Enter each group as the provider reports it. Names are compared as written, so `Admins` and `admins` are two groups, and Keycloak's full group paths start with a slash (`/mail-admins`).
- The claim is `groups` unless you set **Group claim** (`ADMIN_GROUPS_CLAIM`). A dot reaches into a nested claim, such as `realm_access.roles` for Keycloak's realm roles.
- Groups count for the configured mail server (`JMAP_SERVER_URL`) and for listed servers marked with admin access, the same servers whose Stalwart admins count.
- Under the list, the console shows which groups your provider reports for the account you are signed in to the webmail with. Check there that the claim arrives before you rely on it.

Stalwart's own sign-in reports no groups, so admin groups need an outside identity provider such as authentik, Keycloak, Authelia or Pocket ID. With Stalwart as the provider, use the additional admin accounts. Providers set up to sign their userinfo answers (a JWT instead of JSON) are not supported.

In the environment the list is `ADMIN_GROUPS`, a JSON list: `ADMIN_GROUPS=["mail-admins"]`.

```picture
name: admin-groups
alt: Admin access on the Authentication page: the group mail-admins is entered, and the line below says which groups the provider reports for nora@example.com
width: 728
1 | 43.3 | 66 | The group's name, exactly as the provider sends it
2 | 39 | 86.2 | The groups the provider reports for your own sign-in. The name has to be in here
```

## Turning the admin password off

The admin password is shared, so a session it opens names no one. Once your admins sign in with their mail accounts, turn **Admin password sign-in** off under **Authentication > Admin access** (`ADMIN_PASSWORD_LOGIN=false`). The password then opens nothing, the sign-in page drops its field, and the sessions the password opened end at once.

The console only lets you do this when mail accounts can open it:

- **Stalwart admin accounts** is set to Automatic, and custom JMAP endpoints are off.
- You are signed in to the console with your mail account, not with the password. That shows the other way in works before this one closes.

While the password is off, those two settings can't be changed back either.

If you lock yourself out, for example because the last admin account left, set `ADMIN_PASSWORD_LOGIN=true` in the environment and restart. For this one setting the environment wins over the console, so the password works again.

Admin sessions are protected with:

- Strict session secret length validation
- Configurable TTL via `ADMIN_SESSION_TTL`
- Configurable trusted-proxy depth via `TRUSTED_PROXY_DEPTH` for accurate client IP attribution
- All admin actions are written to the audit log

## Delegate audit and session access

Set `ADMIN_DELEGATION=true` on each full-server replica. Use automatic administrator sign-in and a configured mail server trusted for administration. Under **Authentication > Delegated administration**, choose the sign-in server and enter the JMAP username or an exact group name from the identity provider's group claim. Choose an optional expiry in local time. Check the permissions in the confirmation before saving.

To limit an assignment to specific hours, choose **Report only** or **Enforce schedule** under **Conditional access**. Select the days and enter start and end times in UTC. Use **Simulate sign-in time** to check a proposed time before saving. The preview checks the schedule and any expiry entered on the form. The server checks group membership, expiry and other grants during sign-in.

The start is inclusive and the end exclusive. Use 00:00 and **End at midnight** for a full day. A Monday shift from 22:00 to 02:00 ends Tuesday at 02:00 UTC. Times stay fixed when local daylight saving changes. Synchronize server clocks across replicas. An enforced schedule ends a delegated session at the earliest applicable cutoff. Sign in again to use any remaining grants. Other assignments and full administrator access still apply. Keep a working full administrator login for recovery.

Report-only schedules allow the assignment. When a sign-in attempt falls outside scheduled hours, look for `admin.access_window` in the audit log. A successful sign-in can still exclude individual assignments. The log distinguishes full refusals, partial access and report-only decisions. For each category, Bulwark records the first decision per verified server account and client IP in 15 minutes, up to ten addresses per account in that interval. The entry counts assignments excluded by enforcement and those that would be excluded in report-only mode. These controls cover delegated dashboard access only. They do not restrict mailbox access or enforce provider authentication requirements.

For automation, add `"window":{"mode":"report","days":[1,2,3,4,5],"start":540,"end":1020}` to an assignment in `PUT /api/admin/v1/delegation` to evaluate weekdays from 09:00 to 17:00 UTC. Use `?dryRun=true` to validate the payload. Omit the field for unrestricted hours. Upgrade every replica before saving scheduled grants. Older versions ignore schedules.

**The permissions apply to the entire installation.** The sign-in server identifies the account. It does not filter the events or sessions the administrator can see. Use this only for people allowed to work across all domains.

| Role | Access |
|---|---|
| Read-only auditor | View and search audit entries |
| Helpdesk administrator | View dashboard sessions and end other delegated sessions |
| Security administrator | View audit entries and dashboard sessions, and end other delegated sessions |

Session access requires `ADMIN_SESSION_INVENTORY=true`. Full administrator sessions are protected from delegated sign-out. The inventory labels delegated sessions. The audit log records the public reference, available account name and sign-in route of each session ended. Assignment changes record counts instead of listing the entire configuration. Use the access report for individual grants.

When a delegated session expires, choose **Sign in again** to check the current permissions. If a sign-in server is removed, restore it or use **Remove marked assignments** to clean up its stale grants before saving other changes.

Create a custom role to allow audit exports, or to grant view-only session access. Open **Manage custom roles** to update a named role. Review the assignment count and new permissions before saving. Remove all its assignments before deleting it. To make a separate role, select **Create a custom role** and copy permissions from the role selected in the assignment form. Multiple assignments add up.

Existing administrators keep full access. A limited assignment cannot reduce rights from a Stalwart superuser account, the full administrator lists or the shared administrator password. Use a separate account to check limited access. Keep a working full administrator login for recovery.

Full administrators can open **Review delegated access** and choose **Retain** or **Revoke** for up to 50 assignments. Skipped grants stay unchanged. Provide a reason, preview the selected accounts and permissions, then confirm. Retaining a temporary grant keeps the original deadline. Removing a grant leaves other direct and group grants intact. Every saved review ends delegated dashboard sessions, even when all decisions are to retain access.

Bulwark saves the last 20 reviews with the assignments in `delegation.json`. Back up this document with your administrator configuration. It includes the reviewer, reason, decision time and original assignments. Password sign-in records the sign-in method without a personal name. Use named sign-ins for individual accountability. Avoid confidential details in the reason. The audit log records the review ID and counts. Finish upgrading all replicas before using reviews. Older versions can discard review history when writing assignments.

The API requires the current version and assignment IDs from `GET /api/admin/v1/delegation`. Preview a batch with `POST /api/admin/v1/access-reviews` and a JSON body such as the following, replacing the version and ID with the actual values.

```json
{
  "version": "version-from-the-dashboard",
  "reason": "The project ended",
  "decisions": [{ "id": "project-auditor", "decision": "revoke" }]
}
```

Check the preview, then repeat the same request with the returned `id` in the additional `confirm` field. A changed assignment version requires a fresh review. Repeating an applied request returns its recorded decision while the review remains in history.

Open **Delegated access report** to review configured grants by sign-in server, account or provider group, role, permissions and expiration. Filter to unexpired assignments with a deadline to check temporary access before renewal. Each page contains up to 50 assignments. CSV and JSON downloads include every matching assignment at the time of export. A new request reads the current configuration, so the results can change between pages.

Full administrators can view and export this report. For a reviewer, create a custom role with **View delegated access report** (`roles.view`). Add **Export delegated access report** (`roles.export`) only if the reviewer needs files. Views and downloads require a successful audit write. Treat exported account and group names as personal data.

For example, `GET /api/admin/v1/reports/delegation?state=temporary&format=json` returns the unexpired temporary assignments. A configured grant may reference a disabled feature. The report excludes full administrators and does not expand group memberships or determine whether a person can currently sign in. Use it as one source of access review evidence alongside the identity provider and mail server records.

Delegated administrators can expand **Your permissions across this installation** to see what their current sign-in allows. `GET /api/admin/v1/access` returns the current session’s permissions, installation scope and expiration in Unix seconds. A full administrator sees `fullAccess: true` and the wildcard `*`. The endpoint accepts no account or group overrides.

Saving assignments invalidates delegated sessions on their next request. They expire after at most five minutes or at an earlier assignment deadline. Provider group membership is checked at sign-in and may be cached for one minute. For urgent removal, remove the assignment in Bulwark as well.

The full administrator can read `GET /api/admin/v1/delegation` and submit the returned `policy` and `version` fields with `PUT`. Use `?dryRun=true` to validate without saving. A 409 means the policy changed. Read the new version before retrying. These endpoints require a same-origin dashboard session. Access assignments are stored in `delegation.json` in the admin configuration store. Include this file in backups. Restore matching configuration across replicas and review grants after a restore.

## Administration API

The [OpenAPI document](/admin-v1.openapi.json) describes the delegation, audit and session endpoints. The server uses the same permissions as the dashboard. A script that sends a `POST` with an `Origin` header has to send `Content-Type: application/json` too. Node's own `fetch` needs the type set. These examples run in a signed-in administrator's browser on the Bulwark origin. Keep the cookie in the browser.

```js
const base = '/api/admin/v1'
const response = await fetch(base + '/delegation')
if (!response.ok) throw new Error('Sign in as a full administrator')
const { enabled, version, policy, servers } = await response.json()
if (!enabled || !servers.length) throw new Error('Check delegation and trusted servers')
policy.assignments.push({
  id: crypto.randomUUID(), kind: 'account', issuer: servers[0],
  principal: 'auditor@example.org', role: 'auditor', scope: {},
  expires: Math.floor(Date.now() / 1000) + 3600
})
const preview = await fetch(base + '/delegation?dryRun=true', {
  method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ version, policy })
})
console.log(await preview.json())
```

The example validates a one-hour assignment without changing access. Check the server and account before saving. For reports, use `GET /api/admin/v1/audit?from=2026-03-01&to=2026-03-31&format=csv`. For active dashboard sessions, use `GET /api/admin/v1/sessions?offset=0`. Advance the offset by 50 for the next page. There is no service-account authentication for these endpoints yet.

## Sign out other administrators

Set `ADMIN_SESSION_INVENTORY=true` on every Bulwark server and restart them. Open **Users > Devices > Administrator sessions**. New sessions appear at sign-in. Older sessions appear when they next use the dashboard. Refresh the list before making a selection.

Select up to 50 sessions on the page, choose **Sign out of admin** and check the accounts and session references before confirming. The panel lists the sessions it ended. To close your current session, use the account menu. The audit log records the references of the sessions you ended.

This ends access through those Bulwark dashboard sessions on the next request. Mail and identity provider sessions stay open. Automatic sign-in can open a new dashboard session while the account still has admin rights. Remove those rights at their source if you need to prevent another sign-in.

The list shows the account when known, how it got access, browser and platform hints, sign-in time, last dashboard activity and expiry. Browsers supply the hints themselves. Activity updates at most once a minute. Bulwark drops expired rows on the next inventory write. Protect backups of admin state as you would the live data.
