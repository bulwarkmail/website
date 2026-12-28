---
title: How the updater is secured
description: "The boundary between the webmail container and the updater on the host, what the shared files may contain, and what the updater verifies before it runs an image or a binary."
edition: full
editionNote: "The installer sets up Bulwark (not Lite)."
---

# How the updater is secured

The updater runs as root on the host, because it starts containers, switches Caddy and installs operating system updates. The webmail faces the internet. The design keeps a compromised webmail from using the updater to take over the machine.

## What the webmail can't do

- **No Docker socket.** The webmail container never gets access to Docker, so it can't start containers or read other ones.
- **No choice of what runs.** The image names, the registry, the version server, the signing identity and every command are fixed in the `bulwark` binary. Nothing the webmail writes changes them.
- **Only small, checked files.** The webmail and the updater share one folder, mounted at `/run/bulwark-updater` in the container. The webmail may write two files into its `in` half and reads the `out` half, which is mounted read-only.

## The shared files

The webmail may write exactly these, and nothing else is read:

| File | Contains |
| --- | --- |
| `in/settings.json` | The settings from the console: channel, window, time zone and the three switches |
| `in/request.json` | One action: `check`, `update`, `rollback`, `restart` or `reboot` |

Neither file names a version, an image, a path or a command. **Update now** installs what the version server offers, never a version the webmail picks.

The updater reads a file only through its fixed name, without following links, when it is a regular file of at most 4 KiB owned by the webmail's user or root. It decodes it strictly: unknown fields, a wrong type or a value out of range refuse the whole file. A request must carry a sequence number higher than the last one and a time no older than 10 minutes. From 1.26, the number of a request or of the settings may be at most 1000 above the last one; if changes from the console are no longer taken, any setting made with [`bulwark`](/docs/deployment/installer/command) on the host lets the console make them again. The updater takes at most six updates, rollbacks, restarts or reboots per hour. A refused file changes nothing; the reason shows in `bulwark status` and in the console.

The updater writes its status, the run history and the run logs into `out`. Only root and the webmail can open the folder that holds `in` and `out`. They contain versions, digests, times, reason codes and the updater's log lines, plus the last lines of a new container's own log when it failed to start.

## What the updater verifies

- **Images by digest.** The updater resolves a version's tag to a digest once, verifies that digest and runs the image by digest. A tag moved after the check doesn't change what runs.
- **Build provenance.** Before an image starts, the updater checks its GitHub build provenance attestation against the public Sigstore trust root. The attestation must come from the `bulwarkmail/webmail` repository, from the release workflow on the release's tag (for beta: the branch workflow on `main` at the exact commit), built on a GitHub-hosted runner. An image that fails is not installed and its version is skipped.
- **Its own updates.** A new `bulwark` binary must carry an attestation from the release workflow of the agent on the release tag. The new binary then has to pass a self-check before it replaces the old one, and the old one comes back when the new one doesn't start.
- **The installer download.** The installer script checks the `bulwark` binary against the release's `SHA256SUMS` before it runs it, and from 1.26 also its signature when the GitHub CLI is installed. If the GitHub CLI can't get the keys for that check, nothing is installed.

You can run the same checks yourself, see [Verifying by hand](/docs/deployment/updates#verifying-by-hand).

## The service itself

systemd runs the updater with most of the system read-only: it may write `/etc/bulwark`, `/var/lib/bulwark`, `/var/log/bulwark`, `/etc/caddy`, `/etc/apt/apt.conf.d` and `/usr/local/bin`, and nothing else. It has no access to home directories or devices, and a filtered set of system calls. The command line talks to it over a socket in `/run/bulwark` that only root can open.

The release assets and how to check them are described under [Security fixes and updates](/docs/deployment/security-updates#verifying-a-download). Report a vulnerability in the updater the same way as one in the webmail, through [private vulnerability reporting](https://github.com/bulwarkmail/webmail/security/advisories/new).
