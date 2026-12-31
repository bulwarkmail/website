---
title: Moving from a Compose install
description: "Run the installer on a machine with a Docker Compose install of Bulwark: what it takes over, what it leaves in place, Watchtower, and how to go back."
edition: full
editionNote: "The installer sets up Bulwark (not Lite)."
---

# Moving from a Compose install

Run the [installer](/docs/deployment/installer) on the machine where Bulwark already runs with Docker Compose or `docker run`, and it takes that install over with its data: no export, no copy, no new setup. From then on the updater keeps it up to date.

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh
```

If you're already root, leave out `sudo`.

The installer finds the webmail container, shows what it found and asks before it changes anything:

```text
Found bulwark (ghcr.io/bulwarkmail/webmail:latest, running)
  compose project bulwark in /opt/bulwark
  /app/data: volume bulwark_bulwark-data
  published on 127.0.0.1:3000
  environment: JMAP_SERVER_URL, SESSION_SECRET, OAUTH_ENABLED
Setup takes over its data without copying it, stops bulwark (and keeps it, with restart policy "no") and starts webmail 1.26.3 from the same volumes.
It published port 3000, so Caddy answers on http://127.0.0.1:3000 in its place and your proxy keeps working (--no-caddy).
Take it over? (yes/no) [no]:
```

Without a terminal, `--yes` answers yes.

## What it takes over

- **The data**, where it is. Both layouts work: one volume on `/app/data`, or the seven volumes of the repository's `docker-compose.yml` (`settings`, `admin`, `admin-state`, `telemetry`, `plugin-secrets`, `version-check` and `license` under `/app/data`). Host directories mounted there work too. The new containers mount the same volumes and directories; nothing is copied.
- **The environment**: every variable you set on the container goes into `/etc/bulwark/webmail.env`. The image's own defaults are left out, and so are the few variables the updater sets itself.
- **The JMAP server** from `JMAP_SERVER_URL`, so the installer asks only for the hostname.
- **Your proxy**, when the container published port 3000. The installer then works as with `--no-caddy` and asks for no hostname: Caddy answers on 127.0.0.1:3000 in the old container's place, and your proxy keeps working without a change. A container that published another port needs the proxy pointed at `http://127.0.0.1:3000`; the installer says so.

### When your proxy runs on another machine

After the takeover, port 3000 answers this machine only. When the old container published it to other machines too, the installer asks for your proxy's address, in versions after 1.26.4:

```text
Other machines can reach Bulwark on port 3000. After the takeover only this machine can, and the proxies you name here.
IP address of your proxy if it runs on another machine (empty if it runs on this one):
```

The proxy then keeps working without a change. With `--yes` the installer doesn't ask, and a proxy on another machine loses its connection, so pass the address:

```bash
curl -fsSL https://bulwarkmail.org/install.sh | sudo sh -s -- --yes --trusted-proxy 10.0.0.5
```

If you missed it, `sudo bulwark setup --trusted-proxy 10.0.0.5` lets the proxy in again. [A proxy on another machine](/docs/deployment/installer#a-proxy-on-another-machine) has the details.

### The backup

Before it stops the old container, the installer backs up its data, which shows up in `bulwark backup list`.

## Moving to Caddy with a hostname later

An install taken over this way stays behind your proxy until you move it. When Caddy should serve the webmail itself, with a Let's Encrypt certificate, point the hostname's DNS record at the machine and run:

```bash
sudo bulwark setup --caddy --hostname webmail.example.com
```

The installer checks the DNS record and that ports 80 and 443 are free, then switches Caddy to the hostname, opens 80 and 443 in the firewall and restarts the webmail without dropping requests. Caddy keeps answering on `http://127.0.0.1:3000`, so your old proxy works until you turn it off; stop it before the move when it holds port 80 or 443. When a step fails, the install stays behind your proxy as before. To go back:

```bash
sudo bulwark setup --no-caddy
```

## What it leaves in place

- **The old container** stays, stopped, with its restart policy set to `no`, so it doesn't start again at the next boot.
- **The Compose file** and its folder stay untouched. Don't run `docker compose up` in it any more: it would start the old container next to the new one on the same data.
- **Watchtower** stays too. When Watchtower would update the old container, the installer prints a note with the command to remove it. Remove it, so it leaves Bulwark to the updater.

## What stops it

The installer stops before changing anything when the install can't be carried over safely:

| Message | What to do |
| --- | --- |
| found several webmail containers | Leave only the one to take over running. Stop the others without removing them. |
| keeps its data inside the container | Stop the container and [copy its data to a volume](/docs/deployment/docker#adding-missing-volumes) before recreating it. |
| has no volume on … | Keep the existing mounts and [fill the missing volumes](/docs/deployment/docker#adding-missing-volumes) from a verified copy of the stopped container's data. |
| mounts /app/data and directories inside it | Back up all the mounts. Copy the data into one volume on `/app/data` or the seven separate volumes and keep the old container and volumes intact until the new layout is verified. |
| has mounts outside /app/data | The updater carries over the data volumes only. Remove the other mounts; a custom CA certificate can go into the environment instead. |
| runs webmail …, newer than … | Run the newest installer, or pass `--version` with the running version. |

After changing mounts, start the container and check the configuration, plugins and user settings before running the installer again.

Only containers of the `ghcr.io/bulwarkmail/webmail` and `webmail-beta` images are taken over. Bulwark Lite and standalone Node.js installs are not.

## Going back

Uninstall keeps the data volumes, backups and the old stopped container. If you are already root, leave out `sudo`.

1. If a newer Bulwark release ran after the takeover and changed data the old version cannot read, restore the takeover backup before uninstalling (uninstall removes the `bulwark` command):

   ```bash
   sudo bulwark backup list
   ```

   Find the backup taken at the takeover and run `sudo bulwark backup restore` with its ID (see [Restoring](/docs/deployment/installer/backups#restoring)). Skip this step if the old version can still read the current data.

2. Uninstall the updater without `--purge-data` (`--purge-data` deletes the volumes, backups and old container):

   ```bash
   sudo bulwark uninstall
   ```

   You should see the exact `docker` command with your old container's name printed at the end.

3. Re-enable and start the old container using the exact name printed by `uninstall` and the same Docker account (or `sudo`) that manages that container:

   ```bash
   docker update --restart unless-stopped bulwark && docker start bulwark
   ```

   Check `docker ps` and sign in to confirm the old container is serving. If `docker update` prints `No such container`, check the exact name with `docker ps -a` and run the command again.
