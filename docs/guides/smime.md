---
title: S/MIME
description: Sign, encrypt, decrypt, and verify mail with S/MIME certificates.
edition: full
editionNote: "S/MIME is a plugin, and plugins run in Bulwark (not Lite)."
---

# S/MIME

Bulwark handles S/MIME in the browser: you import the certificates, sign and encrypt what you send, and read what arrives encrypted. Current algorithms are covered, and so are older formats such as 3DES and legacy PKCS#12 encryption; RC2 is not.

S/MIME is a plugin, not part of the core webmail. Until an admin installs it, there is no S/MIME page in Settings. This is separate from the public-key encryption at rest in Settings → Password & sign-in, which only stores a public certificate on the server (see [Account security](/docs/guides/account-security)). The mobile app has [S/MIME of its own](/docs/features/mobile#signed-and-encrypted-mail), without the plugin.

## Setting it up

1. An admin turns plugins on in the admin console, then installs **S/MIME** from the [marketplace](/docs/guides/marketplace) (or uploads the ZIP from the [plugins repository](https://github.com/bulwarkmail/plugins)). The plugin runs in the [privileged tier](/docs/guides/plugins#privileged-tier), so only an admin can install it; a user upload is refused.
2. Once installed, it is available to users, who turn it on under Settings → Add-ons. The admin can also force it on for everyone on its page under Plugins.
3. Once it is on for you, **S/MIME** appears in Settings under Add-ons. That page holds the key and certificate import, the defaults for new messages and the plugin's own options.

## Capabilities

- Import PKCS#12 (.p12 / .pfx) identity certificates from Settings
- Import recipient public certificates (.cer / .pem)
- Sign with the key whose certificate matches the message's From address
- Turn signing and encryption on per message in the composer's Options menu
- Auto-import signer certificates from incoming verified messages (configurable) so you can encrypt replies without manual setup
- Decrypt incoming messages when the matching key is available
- Verify signatures and show whether the signer is verified: by an issuer you or your admin trust, or by a certificate you trust. Expiry is checked, revocation is not

## Algorithm support

| Class             | Supported                                                           |
| ----------------- | ------------------------------------------------------------------- |
| Signing           | RSA or ECDSA keys, with SHA-256. Verifying uses the algorithms pkijs supports |
| Encryption, sending | AES-256-CBC, or AES-128-CBC in the plugin settings                |
| Encryption, reading | AES-CBC (128/192/256), 3DES, DES, AES-GCM (128/256) and ChaCha20-Poly1305. RC2 isn't supported; such mail shows a banner naming the algorithm |
| Legacy 3DES       | 3DES and DES content, and RSA PKCS#1 v1.5 key transport (done in JavaScript, since WebCrypto can't) |
| Legacy PBE        | Password-based encryption for older PKCS#12 bundles                 |
| Self-signed certs | Detected and reported in the signature status with a warning        |

The legacy paths exist because older corporate S/MIME deployments still emit 3DES-encrypted content and PBE-protected key bundles. The plugin bundles pkijs and webcrypto-liner to read these legacy formats in the browser, so you don't have to drop down to a desktop client.

## Importing certificates

1. Open Settings → Add-ons → S/MIME.
2. Choose **Import key** for a `.p12` / `.pfx` file. Enter the file's password if it has one (PBE or modern PKCS#12), then choose a storage passphrase. The key is re-encrypted with that passphrase in your browser; you need it to unlock the key later.
3. Choose **Import certificate** for a `.cer` / `.pem` file you've received from someone you want to encrypt mail to.

There is nothing to link to a sender identity. The plugin signs with the key whose certificate is for the address you send from.

## Sending signed and encrypted mail

In the composer's Options menu:

- **Sign (S/MIME):** signs with the key whose certificate matches the From address.
- **Encrypt (S/MIME):** needs a certificate for every recipient. If a recipient has no certificate, the message isn't sent: Bulwark names the recipients without one and keeps the draft.

A password-protected private key is unlocked from the composer itself, so you do not lose the draft.

From the plugin version after 1.7.0:

- **Drafts are saved encrypted to your own certificate while Encrypt is ticked.** The subject and the recipients stay readable on the server. Bulwark opens such a draft with your key; other mail apps show only a note above the encrypted text, and sending the draft from there sends that. Turn it off with **Encrypt drafts** in the plugin's settings. The [mobile app](/docs/features/mobile#signed-and-encrypted-mail) opens these drafts when your key is on the phone.
- **Bcc recipients of an encrypted message each get a copy of their own,** because everyone who gets an encrypted message can see which certificates it is encrypted to. Such a message can't be scheduled or undone. With Undo turned on, Bulwark asks before it sends. The copy in Sent doesn't list the Bcc recipients.

Set whether new messages start signed or encrypted under **Defaults for new messages** in Settings → Add-ons → S/MIME (**Sign new messages**, **Encrypt new messages**). They apply to every sender address.

## Receiving signed and encrypted mail

Bulwark shows a notice above the message, with the plugin's name when you hover it:

- **Encrypted:** Bulwark decrypts with your unlocked key. If your key is locked, the notice says "Encrypted: unlock your key to read" and offers **Unlock now**; if none of your keys fits, it says "Encrypted: couldn't be decrypted with your keys". Mail in an algorithm the plugin can't read shows "Encrypted: unsupported encryption algorithm" with its name.
- **Valid signature by …:** the signature matches the message, the signer is verified and the certificate is for the From address.
- **Signature matches, signer not verified:** the message is unchanged, but no issuer or certificate you trust vouches for the signer. The plugin has no built-in list of issuers, so signers start like this. **Show certificate details** gives the reason and the certificate's subject, issuer and validity, and offers **Trust this certificate**. Compare the fingerprint with the sender first.
- **Invalid signature:** the notice names the reason, such as a changed message or an expired certificate.

<img class="theme-light-only" src="/screenshots/light-smime-signed.webp" alt="A signed message with the S/MIME plugin's notice above the body, saying the signature is valid" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-smime-signed.webp" alt="A signed message with the S/MIME plugin's notice above the body, saying the signature is valid" width="5120" height="2880" />

From 1.26, a line above the message says when its signature covers only part of it, as with a footer added by a mailing list. You see the signed part, and **Show all** adds the rest.

To verify everyone whose certificate comes from one authority, import that authority under **Trusted issuers** in the plugin's settings. An admin can set trusted issuers for all users in the plugin's admin settings.

When the signer is verified, Bulwark auto-imports their certificate so you can encrypt your reply without an extra step. You can turn this off in the plugin's settings.

## Keys and accounts

Keys, recipient certificates and trusted issuers are stored in the browser, separately for each account. The key used is the one whose certificate matches the sender address.

## Security notes

- Private keys are stored in the browser (IndexedDB), encrypted with AES-256-GCM under a key derived from your storage passphrase. The raw key bytes are never written to disk and never sent to the server.
- Unlocking a key loads it as a non-extractable WebCrypto key. Unlocked keys are wiped when the app starts and on logout or account switch, so you enter the passphrase again after a reload (the logout behaviour can be changed in the plugin's settings).
- The signature itself is always verified cryptographically; there is no "skip verification" option. A signer counts as verified only through your trusted issuers or a certificate you trusted. Whether a certificate was revoked is not checked.

## Troubleshooting

### "Encrypted: couldn't be decrypted with your keys"

The message was encrypted to a certificate that matches none of your imported keys. Either import the correct private key, or ask the sender to re-encrypt.

### "Not sent. S/MIME was turned off because it kept failing."

After repeated errors Bulwark turns the plugin off, and mail waits so that nothing goes out unsigned or unencrypted by accident. Turn the plugin on again, or choose **Leave off** to send without it. When your admin requires the plugin, mail waits until it runs again.

### "Invalid signature"

The notice names the reason: the message was changed after signing, the signature is damaged, the signer's certificate is missing, or the certificate has expired or isn't valid yet.

### Self-signed certificate

The notice says "Signature matches, signer not verified", and the certificate details say that the certificate is self-signed. No authority vouches for it, so compare its fingerprint with the sender, then choose **Trust this certificate**.

### There is no S/MIME page in Settings

The plugin isn't installed or isn't enabled for your user. Ask your admin to install it from the marketplace and enable it; if the admin left it for users to turn on, enable it under Settings → Add-ons. The encryption-at-rest section in Settings → Password & sign-in is not the same thing: it only takes a public certificate for the server.

### "No S/MIME key for …"

Import a .p12 / .pfx (not just the public .cer) whose certificate is for the address you send from, in Settings → Add-ons → S/MIME. The message names the path as Settings → Plugins → S/MIME; the page is under Settings → Add-ons.
