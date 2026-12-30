---
title: Running several instances
description: Run Bulwark as several replicas behind one load balancer, with a shared Redis-protocol store.
edition: full
editionNote: "This page runs Bulwark (not Lite) as several replicas. Lite is static files and runs any number of copies without this; see Static hosting."
---

# Running several instances

By default Bulwark is one process that keeps its state in memory and in files under `/app/data`. That is all most installs need. When you want two or more replicas, for failover, rolling updates or load, give every replica the same shared store with one variable:

```sh
REDIS_URL=redis://:password@valkey:6379/0
```

Every replica then sees the same admin configuration, plugins, branding, user settings, sign-in limits and pairing codes. Any load balancer works, including plain round robin: sessions don't need to stick to a replica, and no replica needs a shared writable volume.

If neither `REDIS_URL` nor `REDIS_URL_FILE` supplies a URL, Bulwark uses its local files.

<div class="bw-note"><b>Note.</b> Every node needs the same <code>REDIS_URL</code> and the same <code>SESSION_SECRET</code>. A node without <code>REDIS_URL</code> keeps its own copy of the settings, so a user who signs in on another node gets older or default settings, such as missing signature details. A node with a different <code>SESSION_SECRET</code> can't read the settings and sessions the other nodes stored.</div>

Several instances need a Bulwark release newer than 1.19.1.

<div class="lite-callout">Bulwark Lite has no server and runs any number of copies without this.</div>

## The store

Any server that speaks the Redis protocol and runs Lua scripts: [Valkey](https://valkey.io), Redis 5 or newer, KeyDB, Dragonfly, or a managed Redis service. One endpoint; Redis Cluster isn't supported (Sentinel through a single service address is fine).

Configure the server so it never drops data:

- `maxmemory-policy noeviction`. An evicting policy would silently delete settings and admin config under memory pressure.
- Persistence on: `appendonly yes` (AOF) or RDB snapshots, on a persistent volume.

Bulwark needs little memory. A few hundred users take a few megabytes; plugins and branding images add their own size (each plugin at most 5 MB). The audit log keeps the newest 50 000 entries.

| Variable | What it does |
|---|---|
| `REDIS_URL` | The store. `redis://` or `rediss://` (TLS), with the password in the URL: `redis://:password@host:6379/0` |
| `REDIS_URL_FILE` | Path to a file holding the URL, for Docker or Kubernetes secrets |
| `SHARED_STORE_ALLOW_NO_PASSWORD` | Defaults to `false`. Bulwark refuses a URL without a password. Set this to `true` only if this deployment alone can reach the store. |
| `REDIS_KEY_PREFIX` | Prefix of every key, default `bulwark:`. Give each deployment its own when several share one server |

Set `SESSION_SECRET` the same on every replica as well. If you leave it out everywhere, the first replica creates one in the store and the others use it, which works, but losing the store then signs everyone out and makes stored settings unreadable. Setting it on some replicas only, or to different values, gives replicas that can't read each other's settings.

## Docker Compose

This example runs three replicas behind nginx. An [HTTPS proxy on the host](/docs/deployment/docker/reverse-proxy) sends requests to `127.0.0.1:3000` with the original host, client address and protocol.

Set `SESSION_SECRET`, `ADMIN_PASSWORD` and `JMAP_SERVER_URL` in `.env.local` as for one instance. Put `VALKEY_PASSWORD` in the Compose project's `.env`. Use `openssl rand -hex 32` so the password works in the URL without escaping.

```yaml
x-bulwark: &bulwark
  image: ghcr.io/bulwarkmail/webmail:latest
  env_file: [.env.local]
  environment:
    REDIS_URL: redis://:${VALKEY_PASSWORD}@valkey:6379/0
    TRUSTED_PROXY_DEPTH: "2" # the HTTPS proxy and nginx
  restart: unless-stopped
  depends_on: [valkey]

services:
  valkey:
    image: valkey/valkey:8-alpine
    command: ["valkey-server", "--requirepass", "${VALKEY_PASSWORD}", "--appendonly", "yes", "--maxmemory-policy", "noeviction"]
    volumes: ["valkey-data:/data"]
    restart: unless-stopped

  bulwark-1: *bulwark
  bulwark-2: *bulwark
  bulwark-3: *bulwark

  lb:
    image: nginx:1.29-alpine
    volumes: ["./nginx.conf:/etc/nginx/nginx.conf:ro"]
    ports: ["127.0.0.1:3000:80"]
    restart: unless-stopped

volumes:
  valkey-data:
```

Save this as `nginx.conf` next to the Compose file. nginx uses Docker's DNS to find each replica again after a restart. If a replica is down or still starting, nginx can try another one.

```nginx
events {}

http {
  resolver 127.0.0.11 valid=10s ipv6=off;

  upstream bulwark {
    zone bulwark 64k;
    server bulwark-1:3000 resolve max_fails=1 fail_timeout=5s;
    server bulwark-2:3000 resolve max_fails=1 fail_timeout=5s;
    server bulwark-3:3000 resolve max_fails=1 fail_timeout=5s;
  }

  server {
    listen 80;
    client_max_body_size 100m;

    location / {
      proxy_pass http://bulwark;
      proxy_http_version 1.1;
      proxy_set_header Host $http_host;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
      proxy_next_upstream error timeout http_502 http_503 http_504;
    }
  }
}
```

## Kubernetes

Bulwark's own manifests in [`deploy/kubernetes`](https://github.com/bulwarkmail/webmail/tree/main/deploy/kubernetes) set all of this up: three replicas, a Valkey StatefulSet, the probes below and an overlay for config kept in git. They are tested on a kind cluster in Bulwark's CI. [Kubernetes](/docs/deployment/kubernetes#bulwarks-manifests) walks through them.

To build your own, run the Deployment with as many replicas as you like and a Redis-protocol service next to it (a Valkey StatefulSet, a Helm chart, or a managed service). Per pod:

- `REDIS_URL` from a Secret (or `REDIS_URL_FILE` pointing at a mounted Secret), and `SESSION_SECRET` from a Secret.
- `readinessProbe` on `/api/ready`, `livenessProbe` on `/api/health`. `/api/ready` answers 503 while a pod starts and while it can't reach the store, so the Service sends no traffic to it; `/api/health` keeps answering, so the pod isn't restarted for a store outage and comes back on its own. From 1.26, the answer of `/api/ready` doesn't name the replica; the log lines do.
- No PersistentVolume. To keep configuration in git, mount a ConfigMap at `/app/data/admin` with `config.json` and `policy.json` and set `ADMIN_CONFIG_READONLY=true`: every replica then reads config, policy, plugins, themes and branding from the mounted files, the admin console can't change them, and an updated ConfigMap is picked up within a few seconds without a restart. State (sessions, settings, audit log) still lives in the store.
- If you set `PLUGIN_SIGNING_KEY_FILE` or `PLUGIN_SIGNING_PQ_KEY_FILE`, set each to the same key on every replica, or on none. Without them the replicas share the keys from the store. A replica whose keys differ refuses to sign plugins and logs why. With the config from a ConfigMap (`ADMIN_CONFIG_READONLY`), set `PLUGIN_SIGNING_PQ_KEY_FILE`, or plugins are signed with Ed25519 alone; see [Plugin signing](/docs/guides/plugin-signing).
- Keep the replicas' clocks in sync (NTP). Short-lived codes and office editor sign-outs compare times written by different replicas.
- `TRUSTED_PROXY_DEPTH` must count the proxies in front of the pods (ingress controller, cloud load balancer), so sign-in limits see the client's address and not the ingress's.

```yaml
readinessProbe:
  httpGet: { path: /api/ready, port: 3000 }
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /api/health, port: 3000 }
  periodSeconds: 10
```

## Moving an existing install

1. Back up the data volume, environment and secret files before changing anything. Make sure the shared store is empty, and keep the same `SESSION_SECRET` on every replica.
2. Scale down to one instance, add `REDIS_URL` to it and start it with its existing `/app/data` volume against the empty store. On first start it imports the config, policy, admin password, plugins, themes, branding, user settings, plugin credentials, account archives, audit log, telemetry state and generated session secret. With `ADMIN_CONFIG_READONLY=true`, the admin config, plugins, themes and branding stay on the mounted files. Check the log for what it imported and check `/api/ready` returns `200 OK`. Files on disk are never changed or deleted; if import fails (for example a wrong `REDIS_URL` or a non-empty store), fix the error or remove `REDIS_URL` to return to the local volume.
3. Start the other replicas with the same `REDIS_URL` and `SESSION_SECRET`. If you use read-only config, mount the same admin files on each one.

Restarting the first instance doesn't import again: the store remembers it was set up. If a replica that ran on its own before joins a store that was set up without its data, it refuses to serve and says so in its log, rather than mixing two installs.

## Going back to one instance

1. **Keep the environment, secret files and read-only config.** Keep `.env.local` and any secret files, including the original `SESSION_SECRET` or `SESSION_SECRET_FILE`. The export writes the generated session secret, which can differ from an explicit `SESSION_SECRET`; you need the original secret to read encrypted settings and plugin credentials. With `ADMIN_CONFIG_READONLY=true`, save the mounted admin directory separately because the export skips its config, plugins, themes and branding.
2. **Stop writes to the store.** Stop all Bulwark replicas (or take the load balancer out of service) while keeping Valkey or Redis running. Keep the shared store and its backup intact.
3. **Run the export as a one-off job into an empty, writable volume.** Don't reuse an old volume: the export leaves unrelated files in place. Disable automatic restarts (`--restart=no` in Docker, `docker compose run --rm`, or a Kubernetes Job with `restartPolicy: Never`) so the container doesn't loop after exiting cleanly. Using the same Docker account, network, store URL, `REDIS_KEY_PREFIX` (if set) and `ADMIN_CONFIG_READONLY` setting as your replicas:

   ```bash
   docker volume create bulwark-export &&
     docker run --rm --restart=no \
       --env-file .env.local \
       -e REDIS_URL="redis://:${VALKEY_PASSWORD}@valkey:6379/0" \
       -e SHARED_STORE_EXPORT=1 \
       -v bulwark-export:/app/data \
       ghcr.io/bulwarkmail/webmail:1.26.3
   ```

   Add `--network` matching your store's Docker network if Valkey runs in Compose, and substitute your image tag. You should see `Export from the shared store done` in the log and exit status `0`. If the export fails (for example a wrong `REDIS_URL`, unreachable store or full disk), remove and recreate the empty export volume (`docker volume rm bulwark-export`) and retry; the shared store is never changed by an export.

4. **Start one instance on the exported volume.** Remove `REDIS_URL`, `REDIS_URL_FILE` and `SHARED_STORE_EXPORT`, mount `bulwark-export:/app/data` (and your read-only admin files if used), keep the original session secret and start one Bulwark instance.
5. **Verify before retiring the shared store.** Check `/api/ready`, sign in, and confirm you can read saved admin settings, synced user settings and plugin credentials. Keep the shared store intact until these checks pass. If settings or plugin credentials cannot be read, stop the single instance, verify `SESSION_SECRET` and any read-only mounts, or restart your replicas against the untouched shared store.

## What each replica keeps to itself

Admin changes reach every replica within five seconds, usually within one. A few caches stay per replica because they hold copies of other servers' data:

| Cache | How stale it can be |
|---|---|
| Stalwart admin check for the admin console's auto-login | 60 seconds after a user loses admin rights |
| Bearer token identities (mobile clients reading policy) | 60 seconds after a token is revoked |
| OAuth discovery, Stalwart client registration, extension directory keys | 10 minutes |
| WOPI discovery | 5 minutes |
| Sender favicons, BIMI logos | until they expire |
| Plugin proxy rate limit (300 requests a minute per user and plugin) | counted per replica |

Sign-in limits, pairing codes, hand-off codes, admin sessions and their sign-out are shared: a blocked address is blocked on every replica, and a signed-out admin session stops working everywhere at once.

## When the store is down

| What | Behaviour |
|---|---|
| Readiness (`/api/ready`) | 503 on every replica |
| Signing in, admin sign-in, pairing a phone | refused with 503; limits never fail open |
| Users already signed in | behind a load balancer that ignores readiness (plain nginx, Docker Compose): keep reading and sending mail, since the browser talks to the mail server. Behind one that follows `/api/ready` (Kubernetes): no pod is ready, so users get the ingress's error page until the store is back |
| Saving settings, plugin credentials | refused with 503; the browser keeps its copy and saves again later |
| Admin console | 503: admin sessions and sign-outs can't be checked |

Everything recovers by itself when the store is back. If the store comes back empty (no persistence, a flush), the replicas refuse to serve rather than start over silently; restore the store from a backup, or restart every replica to set it up fresh.

## Rolling updates

When building your own images, pass the same nonempty `--build-arg BULWARK_BUILD_SEED=...` for every platform of one build. Pick a new value for the next build. Otherwise a tab that reaches a different replica can keep reporting an update.

Replacing replicas one at a time works: sessions, settings and admin state live in the store. While replicas of two different versions run side by side, a page loaded from the new version may fetch a script from an old replica and need a reload; keep the overlap short (Kubernetes' default rolling update does).

## Securing the store

The store holds what the data volume holds: encrypted user settings and plugin credentials, the admin password hash, and admin config including OAuth client secrets in plain text. Treat it like that volume:

- require a password, and use `rediss://` when it crosses a network you don't control;
- let only the Bulwark replicas reach it (a NetworkPolicy, a private network);
- back it up with the rest of your data (see [Updating](/docs/deployment/updating#backing-up-the-shared-store)).
