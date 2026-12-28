---
title: Security fixes and updates
description: Where fixes are announced, how Bulwark tells you about a new release, and how to verify a download or image.
---

# Security fixes and updates

Security fixes come with the newest Bulwark release. To stay safe, follow the releases and update. An install made with the [installer](/docs/deployment/installer) installs security releases by itself, see [Automatic updates](/docs/deployment/updates#security-releases). This page says where fixes are announced, how Bulwark itself tells you about a new release, how to check that a download or image is the one the project built, and how to report a vulnerability.

## What gets fixed

Fixes land on `main` first and go out with the next release, whether that is a patch or a minor version. An older release stays as it is, so the way to get a fix is to [update](/docs/deployment/updating) to the newest release. The [security policy](https://github.com/bulwarkmail/.github/blob/main/SECURITY.md) says the same.

Bulwark Lite has the same version numbers and gets the same fixes in the same releases.

### The 1.22 releases for older Stalwart servers

There is one exception. Current releases need Stalwart 1.0.3, so a server that still runs Stalwart 0.16 (0.16.6 or later) or 1.0.0 to 1.0.2 has to stay on Bulwark 1.22. For these servers the project publishes 1.22.2 with security fixes, and nothing else: 1.22.3 and 1.22.4 on 25 December 2026, 1.22.5 on 27 December and **1.22.6** on 28 December. In 1.22.2, anyone can stop the webmail for all its users without an account, so update to 1.22.6 soon. Two faults that 1.26.1 fixed are still in it. They concern several accounts in one browser, and the advisories say what to do until then: [a second mail server you don't trust](https://github.com/bulwarkmail/webmail/security/advisories/GHSA-ggp6-rpgq-87h8) and [the settings of a shared account](https://github.com/bulwarkmail/webmail/security/advisories/GHSA-37cc-846g-hr73). The Docker tags are `1.22.6` and `1.22`. Coming from 1.22.2, an install without Docker needs a newer Node.js as well, see the [release notes of 1.22.3](https://github.com/bulwarkmail/webmail/releases/tag/1.22.3).

These releases don't get every fix of the current one. Nothing is promised about further 1.22 releases, so plan the move to Stalwart 1.0.3: [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0).

## Where fixes are announced

- **The release notes:** every release on [GitHub releases](https://github.com/bulwarkmail/webmail/releases) carries its changelog, security fixes included.
- **The security advisories page:** [github.com/bulwarkmail/webmail/security/advisories](https://github.com/bulwarkmail/webmail/security/advisories). Published advisories name the affected versions and the release with the fix. Not every fix has a published advisory, so read the release notes as well.
- **The releases feed:** `https://github.com/bulwarkmail/webmail/releases.atom`, for a feed reader or a chat bot. The advisories page has no feed of its own.
- **Watching the repository:** on the [webmail repository](https://github.com/bulwarkmail/webmail), choose **Watch > Custom > Releases**, and GitHub notifies you of each release.

The advisories are published on the repository, not in GitHub's global advisory database, so Dependabot doesn't raise alerts for them. Watch the releases instead.

## The update notice in Bulwark

<div class="bw-note bw-note-brand"><b>Not in Lite.</b> The update check runs on Bulwark's server. Bulwark Lite has no update notice; watch the releases instead.</div>

Bulwark's server asks the project's version server whether a newer release exists, about 30 seconds after it starts and then every hour. The request carries the running version and nothing else about your install. When a newer release exists, Bulwark shows it to people who are signed in, in two places:

- **The admin console's Updates page:** it shows the running version, the latest release, the severity, when the last check ran and when the next one is due, with a **Check now** button. The Admin entry in the navigation gets an amber dot for Stalwart administrators.
- **Settings:** the About card at the bottom of the settings sidebar, shown with **Show advanced settings** on, adds a tag next to the version.

The login page shows neither the version nor the notice, and the server tells a visitor who isn't signed in nothing about either: a pending security update names the hole that is still open.

The version server can mark a release as a security update. Bulwark then shows the dot and the tag in red, and the Updates page names the advisory. Every release that fixed a published advisory is marked this way. A fix without a published advisory can still arrive with an amber notice, so read the release notes either way. A version below the oldest one the project still supports is shown in red too.

<img class="theme-light-only" src="/screenshots/light-admin-updates.webp" alt="The admin console's Updates page showing that the running version is up to date" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-admin-updates.webp" alt="The admin console's Updates page showing that the running version is up to date" width="5120" height="2880" />

Turn the check off if you manage upgrades from outside, or point it at a feed of your own:

```env
BULWARK_UPDATE_CHECK=off
# or
BULWARK_UPDATE_CHECK_URL=https://updates.example.com/bulwark.json
```

An empty `BULWARK_UPDATE_CHECK_URL` turns it off as well, and so does [No third-party traffic](/docs/guides/organisation/third-party-traffic). [Updating](/docs/deployment/updating#the-in-app-update-notice) has the rest of the details.

## Verifying a download

Every release file has a `.sha256` next to it and a signed build provenance attestation from GitHub. The images on GitHub Container Registry carry an attestation too. Releases from 1.12.0 on have them.

Release tags have no `v` in front: the tag is `1.19.1`, not `v1.19.1`. The release titles on GitHub start with a `v`, but the tags and the files don't.

### Checksums

The checksum shows the file arrived complete. It needs nothing but `sha256sum`:

```bash
gh release download 1.19.1 -R bulwarkmail/webmail   # or download the files and their .sha256 by hand
sha256sum -c *.sha256
```

```text
bulwark-lite-1.19.1.zip: OK
bulwark-lite-stalwart.zip: OK
bulwark-standalone-1.19.1-linux-amd64.tar.gz: OK
bulwark-standalone-1.19.1-linux-arm64.tar.gz: OK
```

### Attestations

The attestation shows the file or image was built by the project's release workflow from the tagged commit. You check it with the [GitHub CLI](https://cli.github.com/), which needs a GitHub login first (`gh auth login`). Without one it stops and asks you to log in.

A release file:

```bash
gh attestation verify bulwark-lite-1.19.1.zip -R bulwarkmail/webmail
gh attestation verify bulwark-standalone-1.19.1-linux-amd64.tar.gz -R bulwarkmail/webmail
```

An image:

```bash
gh attestation verify oci://ghcr.io/bulwarkmail/webmail:1.19.1 -R bulwarkmail/webmail
gh attestation verify oci://ghcr.io/bulwarkmail/webmail-lite:1.19.1 -R bulwarkmail/webmail
```

A file or image that passes exits with status 0. In a terminal, `gh` also prints a summary that names the workflow that signed it, such as `.github/workflows/static-lite.yml@refs/tags/1.19.1`; in a script, check the exit status, because it prints nothing there. A file that was changed after the build has no attestation, so the check fails:

```text
Error: HTTP 404: Not Found (.../attestations/sha256:2ab8952f...)
```

## Reporting a vulnerability

Report it privately through GitHub's [private vulnerability reporting](https://github.com/bulwarkmail/webmail/security/advisories/new) on the webmail repository, not in a public issue. Every public Bulwark repository takes private reports, so use the repository of the project the problem is in. The [security policy](https://github.com/bulwarkmail/.github/blob/main/SECURITY.md) lists what to include in a report.
