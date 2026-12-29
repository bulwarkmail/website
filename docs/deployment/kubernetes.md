---
title: Kubernetes
description: Run Bulwark on Kubernetes with the project's manifests (one or many replicas) or the community HelmForge chart.
edition: full
editionNote: "This page runs Bulwark (not Lite) on Kubernetes. Lite is static files and needs none of this; see Static hosting."
---

# Kubernetes

Two ways to run Bulwark on Kubernetes:

- **Bulwark's manifests** in [`deploy/kubernetes`](https://github.com/bulwarkmail/webmail/tree/main/deploy/kubernetes): three replicas behind a Service, sharing one Valkey store, no volume for Bulwark itself. Every change to them is tested on a kind cluster in Bulwark's CI. They need a Bulwark release newer than 1.19.1.
- **The HelmForge chart**, maintained by the community: one replica with a PersistentVolume, a setup wizard, and many options (Gateway API, NetworkPolicy, External Secrets). Report chart issues to [HelmForge](https://github.com/helmforgedev/charts/issues).

Both need a running Stalwart (or other JMAP) server that the pods and users' browsers can reach. Neither installs it.

## Bulwark's manifests

Prerequisites: Kubernetes 1.30 or later, `kubectl`, and a default StorageClass for Valkey's volume.

1. Clone the release tag into a new directory and create `base/secrets.env` (for a new installation only; stop if `webmail` or `base/secrets.env` already exists):

   ```sh
   git clone --branch 1.26.2 --depth 1 https://github.com/bulwarkmail/webmail.git &&
     cd webmail/deploy/kubernetes &&
     test ! -e base/secrets.env &&
     cp base/secrets.env.example base/secrets.env
   ```

   You should be in `webmail/deploy/kubernetes` with a new `base/secrets.env`. If `webmail` or `base/secrets.env` already exists, the chain stops without overwriting your secrets.

2. Fill in `base/secrets.env`:

   ```env
   SESSION_SECRET=...
   ADMIN_PASSWORD=...
   VALKEY_PASSWORD=...
   ```

   - **New installation only**: run `openssl rand -hex 32` once for each value. The manifest puts `VALKEY_PASSWORD` directly into `REDIS_URL`, so hex avoids characters that need URL escaping.
   - **Moving or updating**: reuse your original `SESSION_SECRET` and existing store credentials. Changing `SESSION_SECRET` signs everyone out and makes stored settings and plugin credentials unreadable.

3. Set at least `JMAP_SERVER_URL` in `base/bulwark.env` and pin `newTag` in `base/kustomization.yaml` to a release such as `1.26.2`, then apply and wait for the rollout:

   ```sh
   kubectl apply -k . &&
     kubectl -n bulwark rollout status deployment/bulwark
   ```

   You should see `deployment "bulwark" successfully rolled out`. If rollout fails (for example a typo in `newTag` or a missing Secret), check `kubectl -n bulwark describe pods` and `kubectl -n bulwark logs deployment/bulwark`.

4. Forward the Service locally to test before adding an Ingress:

   ```sh
   kubectl -n bulwark port-forward service/bulwark 3000:80
   ```

Open `http://localhost:3000`, or put the `bulwark` Service behind your ingress controller; `ingress.example.yaml` has an nginx example. Any load balancing works: the replicas share sessions, admin config and everything else through the store, so no sticky sessions are needed.

What you get:

| Object | What it does |
|---|---|
| Deployment `bulwark` | 3 replicas, no volumes, read-only root filesystem, non-root. Readiness on `/api/ready`, liveness on `/api/health`. Rolling updates one pod at a time |
| Service `bulwark` | Port 80 to the pods |
| PodDisruptionBudget `bulwark` | At most one replica down during node maintenance |
| StatefulSet and Service `valkey` | The shared store: Valkey 8 with persistence (AOF) and `maxmemory-policy noeviction` on a 1 GiB volume |
| ConfigMap `bulwark-env`, Secret `bulwark-secrets` | Generated from `base/bulwark.env` and `base/secrets.env` |

Change the namespace, image tag, replica count or resources in an overlay of your own next to `overlays/`, so updates of the base merge cleanly. To use a managed Redis or Valkey instead of the bundled one, remove `valkey.yaml` from `base/kustomization.yaml` and point `REDIS_URL` at it.

### Configuration in git

`overlays/config-in-git` keeps the admin config and the user policy in the repository instead of the admin console: put your `config.json` and `policy.json` next to its `kustomization.yaml` and apply that overlay instead:

```sh
kubectl apply -k overlays/config-in-git
```

Every replica reads both files from a ConfigMap and picks up a change within a few seconds of the ConfigMap updating. The admin console shows the settings but refuses to save them. Sessions, synced settings and the audit log still live in the store. To start from what you have, use **Export policy.json** on the admin console's **Domains and groups** page (see [the policy file](/docs/guides/organisation/domains-and-groups#the-policy-file)).

### Moving from one instance

Keep the original session secret. Start one replica with `REDIS_URL` set and the old volume mounted at `/app/data`, against an empty store. Check the log for what it imported, then scale to three replicas without the old volume. With `ADMIN_CONFIG_READONLY=true`, keep the admin files mounted on every replica. [Running several instances](/docs/deployment/multi-instance#moving-an-existing-install) has the details and the way back.

### Updates

1. Back up the Valkey persistence volume (see [Backing up the shared store](/docs/deployment/updating#backing-up-the-shared-store)) and keep `base/secrets.env` unchanged.
2. Change `newTag` to the new release in your overlay or `base/kustomization.yaml`, then apply and watch the rollout:

   ```sh
   kubectl apply -k . &&
     kubectl -n bulwark rollout status deployment/bulwark
   ```

   You should see `deployment "bulwark" successfully rolled out`. The Deployment replaces one pod at a time and waits for each new pod to pass `/api/ready`, so users stay signed in. While two versions run side by side a page may need a reload. If the new pod fails to become ready (for example a typo in the image tag), existing pods keep serving; undo the rollout with `kubectl -n bulwark rollout undo deployment/bulwark`.

### A mail server with IMAP

Run the [Legacy Proxy](/docs/imap-proxy) as a second Deployment, mount one token file into both and set [`LEGACY_PROXY_URL` and `LEGACY_PROXY_TOKEN_FILE`](/docs/getting-started/configuration/environment-reference#legacy_proxy_url-from-126) in Bulwark. Route `/.well-known/jmap`, `/jmap` and `/jmap/*` to the proxy. This was not tried on a cluster.

## The HelmForge chart

```sh
helm repo add helmforge https://repo.helmforge.dev
helm repo update helmforge
helm upgrade --install bulwark-mail helmforge/bulwark-mail \
  --namespace mail \
  --create-namespace \
  --set image.tag=1.26.2-always
```

Set `image.tag` yourself. The chart's default tag lags behind Bulwark's releases: chart 1.2.0 installs `1.15.0-always`. Use the current release with the `-always` suffix the chart's default carries, for example `1.26.2-always`. The `-always` images are the same release built so that every URL carries its language prefix (`/en/...`); the plain tags leave it out for the default language. Current releases need Stalwart 1.0.3 or newer. On an older Stalwart, use a Bulwark 1.22 tag until the server is updated; see [Upgrading to Stalwart 1.0](/docs/deployment/updating/stalwart-1-0).

The chart runs one replica; it refuses more. For several, use Bulwark's manifests above.

The same chart is also published as an OCI artifact at `oci://ghcr.io/helmforgedev/helm/bulwark-mail`.

### Complete the setup wizard

Wizard mode is enabled by default. Forward the service locally:

```sh
kubectl -n mail port-forward service/bulwark-mail 3000:3000
```

Get the setup token from the SETUP REQUIRED block in the pod log:

```sh
kubectl -n mail logs deploy/bulwark-mail
```

Open `http://localhost:3000`, paste the token, and enter the public URL of your Stalwart JMAP server. A cluster-local URL normally does not work because users' browsers must also reach and trust the endpoint.

### Configure declaratively

For repeatable deployments, create a `values.yaml` file and switch to declarative mode:

```yaml
image:
  tag: "1.26.2-always"
config:
  mode: declarative
  jmap:
    serverUrl: https://mail.example.com
```

Apply the configuration:

```sh
helm upgrade --install bulwark-mail helmforge/bulwark-mail \
  --namespace mail \
  --create-namespace \
  --values values.yaml
```

See the [HelmForge Bulwark chart documentation](https://helmforge.dev/docs/charts/bulwark-mail) for the complete values reference, secret keys, persistence, Ingress, Gateway API, NetworkPolicy, OAuth and External Secrets options.

### Chart updates

1. Back up the PersistentVolume and keep your `values.yaml` copy before upgrading.
2. Set `image.tag` in `values.yaml` to the new release, then refresh the repository index and upgrade:

   ```sh
   helm repo update helmforge &&
     helm upgrade bulwark-mail helmforge/bulwark-mail \
       --namespace mail \
       --values values.yaml
   ```

   If `helm repo update` fails, the chain stops before changing the release. If you use wizard mode without a values file, replace `--values values.yaml` with `--set image.tag=1.26.2-always` (substituting your target release); without it the upgrade falls back to the chart's default tag.

3. Check that the pod became ready:

   ```sh
   kubectl -n mail rollout status deployment/bulwark-mail
   ```

   You should see `successfully rolled out`. If startup fails, inspect `kubectl -n mail logs deploy/bulwark-mail` and roll back with `helm rollback bulwark-mail -n mail`, restoring the volume backup if the new release modified files the old version cannot read. Review the chart release notes and your saved values before each upgrade.

## Probes and monitoring

From 1.20, Bulwark has a liveness and a readiness endpoint of its own. `/api/health/live` answers while the process runs; `/api/health/ready` also checks the configuration, the shared store, writable data directories and that Stalwart answers. Set the probes in the chart's values (see its `values.yaml` for the probe keys) or in your own manifests:

```yaml
livenessProbe:
  httpGet:
    path: /api/health/live      # prefix your base path, e.g. /webmail/api/health/live
    port: 3000
  periodSeconds: 30
readinessProbe:
  httpGet:
    path: /api/health/ready
    port: 3000
  periodSeconds: 10
```

A Stalwart outage then takes the pods out of the Service without restarting them. For Prometheus metrics, set `METRICS_TOKEN` from a Secret and scrape every pod (`kubernetes_sd_configs` with `role: pod`); for traces, set `OTEL_EXPORTER_OTLP_ENDPOINT`. See [Monitoring](/docs/deployment/monitoring).
