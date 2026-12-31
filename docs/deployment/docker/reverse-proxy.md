---
title: Reverse proxy
description: Set up a reverse proxy in front of Bulwark.
edition: full
editionNote: "These examples put a proxy in front of Bulwark (not Lite). The server snippets for Lite are on Static hosting."
---

# Reverse proxy

A reverse proxy gives Bulwark HTTPS and its own name. Browsers need HTTPS for notifications and for installing the webmail, and passwords must not travel without it.

The examples serve `webmail.example.com`. Stalwart keeps its own name, `mail.example.com`, and the browser talks to it directly, so it needs HTTPS too.

Which address the proxy uses for Bulwark depends on where the proxy runs:

| The proxy | Publish Bulwark's port as | Address of Bulwark |
| --- | --- | --- |
| runs on the machine itself | `127.0.0.1:3000:3000` | `127.0.0.1:3000` |
| is a container on the same Docker network | not at all | `bulwark:3000` |
| runs on another machine | `10.0.0.5:3000:3000`, with the machine's private address and a firewall that lets only the proxy in | `10.0.0.5:3000` |

With the [installer](/docs/deployment/installer) there is no port to publish: it takes the address of a [proxy on another machine](/docs/deployment/installer#a-proxy-on-another-machine) as a flag.

Don't publish the port as `3000:3000` on a server on the internet. Anyone could then use Bulwark without HTTPS and claim any client address.

## Caddy

The simplest option, with automatic certificates from Let's Encrypt. In `/etc/caddy/Caddyfile`:

```caddy
webmail.example.com {
	reverse_proxy 127.0.0.1:3000
}
```

## Nginx

```nginx
server {
    listen 443 ssl;
    http2 on; # nginx 1.25.1+; older versions: listen 443 ssl http2;
    server_name webmail.example.com;

    ssl_certificate /etc/letsencrypt/live/webmail.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/webmail.example.com/privkey.pem;

    client_max_body_size 100m;

    # Sign-ins from an identity provider can be long.
    large_client_header_buffers 4 16k;
    proxy_buffer_size 16k;
    proxy_buffers 8 16k;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_cache_bypass $http_upgrade;
    }
}
```

The certificate paths are certbot's. Plugin uploads to Nextcloud and saves from ONLYOFFICE or Collabora send up to 100 MB per request through Bulwark. nginx refuses bodies over 1 MB by default, hence `client_max_body_size`.

An access token from Keycloak or another identity provider can be several thousand characters long. Bulwark keeps it in cookies, and nginx's default buffers are too small for that: signing in then answers 502, or every page answers `400 Request Header Or Cookie Too Large`. The three buffer lines prevent both. If a browser already shows the 400, delete the cookies of the webmail's address there and sign in again.

Two accounts in one browser reach the default limit soonest with access tokens of about 2,200 to 2,700 characters: their cookies come to about 14 KB, and `16k` is enough for them. For three or more such accounts, set `32k` instead of `16k` in the first line and give the Bulwark container `NODE_OPTIONS=--max-http-header-size=32768`, because Node.js accepts 16 KB of headers by default.

## Traefik

With Docker labels, on a network Traefik shares with Bulwark:

```yaml
services:
  bulwark:
    image: ghcr.io/bulwarkmail/webmail:1
    volumes:
      - bulwark-data:/app/data
    networks: [proxy]
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.bulwark.rule=Host(`webmail.example.com`)"
      - "traefik.http.routers.bulwark.tls.certresolver=letsencrypt"
      - "traefik.http.services.bulwark.loadbalancer.server.port=3000"

networks:
  proxy:
    external: true

volumes:
  bulwark-data:
```

`proxy` and `letsencrypt` are the names of the network and the certificate resolver in your Traefik.

## A proxy in a container

Put the proxy and Bulwark on one Docker network. The proxy then reaches Bulwark by its container name, and no port of Bulwark is published. For a Bulwark started with `docker run`:

```bash
docker network create proxy
docker network connect proxy bulwark
docker network connect proxy your-proxy-container
```

In the proxy, use `bulwark:3000` in place of `127.0.0.1:3000`. With one Compose file for everything the network is there already, as on [Docker Compose](/docs/deployment/docker/compose).

## Check it

```bash
curl -sI https://webmail.example.com | head -1
curl -s https://webmail.example.com/api/health
```

The first line shows a 200 or a redirect, not a 502, and the second command answers `{"status":"healthy"}` with the time. A 502 means the proxy doesn't reach Bulwark: check the address in the table above and that the container runs.

## Proxy requirements

### Required headers

Every reverse proxy has to forward these headers:

- `X-Forwarded-For` - Client IP address
- `X-Forwarded-Proto` - Original protocol (http/https)
- `Host` - Original hostname

### EventSource support

Push notifications use a JMAP EventSource that the browser opens to Stalwart directly, not through the proxy in front of Bulwark. If Stalwart sits behind nginx, that proxy must keep long connections open and not buffer them: add `proxy_buffering off;` and a long `proxy_read_timeout` to its JMAP location.

### Firewalls that inspect responses

Turn response inspection off for Stalwart's `/jmap` paths. A web application firewall such as ModSecurity that blocks a response answers 403 after Stalwart has already run the request. Bulwark takes any 4xx answer to a whole JMAP request to mean that Stalwart never ran it. A message that went out can then show as not sent, and sending it again delivers it twice.

### Post-quantum key exchange

Nginx and HAProxy with OpenSSL 3.5, Caddy 2.10 and Traefik 3.4 give browsers a post-quantum key exchange by default, unless a curve list in the TLS settings leaves it out. [Post-quantum TLS](/docs/deployment/post-quantum-tls) has the versions, the settings to watch and a one-line check.

### Session URL rewriting

Bulwark moves the JMAP session URLs the server returns onto the origin of the configured server URL. Without this, a Stalwart that advertises an internal hostname such as `http://stalwart:8080` would hand the browser an address it cannot reach. URLs the server deliberately serves from another HTTPS host are left alone.

## Subpath deployment

To mount Bulwark under a URL prefix (e.g. `https://example.com/webmail`):

1. Build a custom image with the path and the locale prefix mode baked in. Next.js reads both at build time, so setting them on a running container does nothing. `NEXT_PUBLIC_LOCALE_PREFIX=always` avoids `next-intl` rewrite loops under a subpath:
   ```bash
   docker build --build-arg NEXT_PUBLIC_BASE_PATH=/webmail --build-arg NEXT_PUBLIC_LOCALE_PREFIX=always -t bulwark-webmail .
   ```
   The published `-always` images (for example `ghcr.io/bulwarkmail/webmail:1.26.4-always`) are built with the locale prefix mode but without a base path, so they don't replace this build for a subpath.
2. Point your reverse proxy at the container **without stripping the prefix**. The app expects to receive requests under `/webmail/...` and serves all routes there (`/webmail/api/...`, `/webmail/_next/static/...`, `/webmail/sw.js`, etc.). Forward `/webmail` without the slash at the end too: Bulwark sends `/webmail/` there.

```caddy
example.com {
    reverse_proxy /webmail* bulwark:3000
}
```

```nginx
location ~ ^/webmail(/|$) {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## PWA paths

If Bulwark serves a PWA, forward these paths unchanged and don't cache them aggressively at the proxy:

- `/manifest.webmanifest` - dynamic manifest
- `/sw.js` - service worker (scope is automatically adjusted under a subpath)
- `/api/pwa-icon/*` - auto-generated PWA icons
- `/branding/*` - branding assets
- `/api/push/preview` - fetches the text of a push notification for the service worker
