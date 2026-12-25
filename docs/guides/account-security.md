---
title: Account security
description: Manage password, 2FA, app passwords, and API keys from within Bulwark.
edition: full
editionNote: "The account security tab is hidden, because these calls go through the Node.js server. Logging in with a password and a TOTP code still works in Lite; enrolling or changing them does not."
---

# Account security

This is the panel where users look after their own account rather than filing a ticket. They can change the password, turn TOTP two-factor on, mint and revoke app passwords and API keys, and switch on encryption at rest.

## Stalwart version requirement

Account security management uses Stalwart's JMAP `x:` methods, so it needs a Stalwart that Bulwark supports: **Stalwart 1.0.3 or newer**. Bulwark talks to the JMAP endpoint exclusively. The deprecated `STALWART_API_URL` environment variable has no effect from Bulwark 1.5.0 onward.

If you see "Account security management is not available for this mail server" with a recent Bulwark, see [Troubleshooting](#troubleshooting) below.

## Stalwart permissions

Stalwart's default user role already allows everything on this page, so there is nothing to switch on in Stalwart. If an administrator gave an account a custom role, that role needs the account password, app password, API key and public key permissions (`sysAccountPassword*`, `sysAppPassword*`, `sysApiKey*`, `sysPublicKey*`).

## What users can do

### Password management

- Users change their password in Settings → Password & sign-in under **Change password**.

```picture
name: account-password
alt: Password & sign-in in Settings with the fields to change the password and the switch for two-step sign-in
width: 728
1 | 89.4 | 29.6 | Your current password, then the new one twice
2 | 86.8 | 91.4 | Asks for a code from your phone at sign-in
```

### Two-factor authentication (TOTP)

- Users turn TOTP-based 2FA on or off in Settings → Password & sign-in.
- A QR code and the setup URL are shown for the authenticator app; users confirm with their password and a code from the app.

Users who signed in through single sign-on or with an access token don't see the password and two-factor sections; they change those at their identity provider.

```picture
name: two-step-setup
alt: Turning on two-step sign-in: a QR code for the authenticator app and the fields to confirm it
width: 712
1 | 29.2 | 31.6 | Scan it with your authenticator app
2 | 90.7 | 82.5 | The code the app shows now
```

### App passwords

- Users can create per-app credentials for clients that don't support OAuth (IMAP/SMTP, CalDAV).
- Each app password can carry an optional **IP allowlist**, so a credential only authenticates from approved networks.
- Existing passwords can be revoked individually.

```picture
name: app-passwords
alt: A new app password in Settings, named Thunderbird on the laptop and limited to the addresses 192.0.2.0/24
width: 728
1 | 90.5 | 33.2 | A name that tells you later which app it was for
2 | 90.5 | 72.8 | Optional: works from these addresses only
3 | 29.7 | 91.3 | Shows the password once. Copy it into the app
```

### API keys

- Users create and delete their own API keys in Settings → Password & sign-in → Other apps and devices, for scripts and integrations that talk to Stalwart directly.
- The section appears once **Show advanced settings** is on.

### Masked addresses

- Users create addresses in Settings → Password & sign-in → **Masked addresses** to receive mail without sharing their main address, with an optional website and description. Disabling one rejects new mail to it; these addresses can't send.
- From the release after 1.21.3, when the account has addresses on several domains, users pick the domain for a new masked address under **Domain**. **Default domain** is the one of the login.

### Encryption at rest

- In Settings → Password & sign-in → Encryption (shown with **Show advanced settings**), add your S/MIME or PGP public key and choose **Enable encryption** on it, with the algorithm you want. Stalwart then encrypts new mail with that key.

## Changing the password from Bulwark

1. Log into Bulwark.
2. Open Settings → Password & sign-in.
3. Under **Change password**, enter the current password, the new one twice and, if two-factor is on, a code from your authenticator app.
4. Choose **Change password**.

If the section is missing, see the next section.

## Troubleshooting

### "Account security management is not available for this mail server"

This message appears when the account doesn't get Stalwart's `urn:stalwart:jmap` capability (the server isn't Stalwart, or Bulwark isn't registered with Stalwart), or when the operator set `STALWART_JMAP_PASSTHROUGH_ENABLED=false`. To resolve:

1. **Confirm Stalwart is on 1.0.3 or newer.** On an older server Bulwark stops at sign-in and says so.
2. **On Stalwart 1.0, run Set up with Stalwart** once on the **Authentication** page of Bulwark's admin console, so Bulwark's client gets access to the account settings. Until then, users who signed in with single sign-on or a two-factor code see this message.
3. **Check that `STALWART_JMAP_PASSTHROUGH_ENABLED`** isn't set to `false`.

### Bulwark talks to the wrong endpoint

Earlier Bulwark versions used `STALWART_API_URL` to reach a separate REST endpoint. From 1.5.0 onward, all self-service traffic goes through the normal JMAP session URL - there is no separate URL to configure. Remove `STALWART_API_URL` from your environment.

## Related pages

- [Stalwart Mail Server Documentation](https://stalw.art/)
- [Authentication](/docs/getting-started/configuration/authentication)
- [Stalwart setup](/docs/getting-started/stalwart-setup)
- [Multi-account support](/docs/guides/multi-account)
