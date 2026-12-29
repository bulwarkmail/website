---
title: Static hosting
description: Build inputs, config.json, the CORS setting on Stalwart, and host snippets for Bulwark Lite.
edition: lite
editionNote: "This page is about Bulwark Lite on a static web host. Bulwark with its admin console is covered in Installation."
---

# Static hosting

Bulwark Lite is a folder. This page is about getting that folder built the way you want it, putting it on a host, and making deep links work there. If you haven't read [what Lite is](/docs/getting-started/lite), start there. If your mail server is Stalwart 1.0.3 or later, you can also skip the web host and let Stalwart serve Lite: see [Install on Stalwart](/docs/deployment/stalwart-app). If you run containers anyway, there is a ready-made [Lite image](#container-image).

## Three steps

1. Get the zip. Every [release](https://github.com/bulwarkmail/webmail/releases) attaches `bulwark-lite-<version>.zip`. Unzip it and upload the whole folder so that `/index.html` and `/config.json` are served from your site root (or from the sub-path you built it for, see below).
2. Edit `config.json`: set `jmapServerUrl` to your mail server, and `appName` to what the tab should say.
3. Allow the browser to talk to the mail server. In Stalwart's web admin, turn on **Permissive CORS policy** under **Settings > Network > HTTP > Security**, or use the CLI:

   ```bash
   stalwart-cli update Http --field usePermissiveCors=true
   stalwart-cli create Action/ReloadSettings
   ```

   Or an equivalent reverse-proxy rule that allows your Lite origin with the `Authorization` and `Content-Type` headers on `/.well-known/jmap`, `/jmap/*`, `/api/auth`, `/auth/token` and, for Stalwart 1.0, `/auth/register`.

That is the whole install. The rest of this page is for the cases where the defaults aren't right.

## config.json

The file is read by the browser at runtime, so edits take effect on the next page load and never need a rebuild. Keys the app reads; anything else is ignored:

| Key | Default | Meaning |
| --- | --- | --- |
| `appName` | `Bulwark Webmail` in the shipped file (`Webmail` if the key is missing) | Name in the browser tab and on the login page |
| `jmapServerUrl` | empty | Your mail server, e.g. `https://mail.example.com` |
| `allowCustomJmapEndpoint` | `true` when no server is configured, else `false` | Show a server field on the login page |
| `jmapServers` | `[]` | A fixed list of servers. Each needs `id` and `url` as strings. `label` defaults to `id`. `domains` is optional. |
| `jmapServerAutoPickByDomain` | `false` | Pick from `jmapServers` by the domain of the typed address |
| `rememberMeEnabled` | `true` | Remember sign-ins; `false` ends every session with the tab. Servers without Stalwart's token login are never remembered |
| `loginShowRememberMe` | `false` | Show the "remember me" box so users choose |
| `demoMode` | `false` | Built-in demo account, no server needed |
| `faviconUrl`, `appLogoLightUrl`, `appLogoDarkUrl`, `loginLogoLightUrl`, `loginLogoDarkUrl` | Bulwark's | Branding images, as URLs or paths under the folder |
| `loginCompanyName`, `loginImprintUrl`, `loginPrivacyPolicyUrl`, `loginWebsiteUrl` | empty | Login page footer |
| `loginUsernamePlaceholder` | translated example | Placeholder of the login email field, in every language |
| `loginForgotPasswordUrl` | empty | "Forgot your password?" link under the password field, to where users reset it. An http(s) URL |
| `loginWelcomeTitle`, `loginWelcomeText` | empty | A [welcome title and text](/docs/guides/customization#welcome-text) on the login page |
| `loginLogoMaxHeight`, `loginLogoMaxWidth` | natural size | Any CSS length |
| `loginShowHeading`, `loginShowSubtitle`, `loginShowTotp` | `true` | Hide parts of the login page |
| `loginShowTokenLogin` | `false` | Show the access token sign-in |
| `embeddedMode`, `parentOrigin` | `false`, empty | Framing a password login inside another page |
| `noThirdPartyTraffic` | `false` | `true` keeps the browser off every built-in outside host |
| `trustedAuthservIds` | `[]` | Other servers whose [sender checks](/docs/getting-started/configuration/environment-reference#trusted_authserv_ids) to trust. Use an array of hostnames or a string separated by commas or spaces. |
| `stalwartSpamHeaders` | `false` | Show Stalwart's spam score and AI verdict in message details. Use a boolean. |
| `oauthRevokeOnSignOut` | `true` | `false` keeps the refresh token valid at the server on sign-out, so Stalwart 1.0 doesn't ask for consent again |
| `sourceCodeUrl` | empty | Source code link on the About screen; empty links the upstream repository |
| `helpUrl`, `accessibilityStatementUrl`, `accessibilityFeedbackUrl`, `easyReadUrl`, `signLanguageUrl` | empty | Help and accessibility links on the login page, in the account menu and in settings |
| `accountManagementUrl`, `accountManagementLabel` | empty | Link under Authentication in Settings > Account to the mail server's account page (2FA, app passwords), and its text. An http(s) URL or a path on this host, such as `/account/`, so one bundle serves every host |

To change the name in the install prompt and on the home screen, also edit `name` and `short_name` in `manifest.webmanifest`, or rebuild with `LITE_APP_NAME`.

The branding keys are the full edition's variables in camel case. Whatever the file says, the flags that only work with a server behind them are pinned off: OAuth, auto-SSO, settings sync, the Stalwart account features, the JMAP passthrough, dev mode.

An optional `policy.json` next to it carries the same settings policy the admin console would write in the full edition (default settings, restrictions, theme policy). Use `defaultSidebarApps` to pin apps for everyone or for a domain or group. Inline apps on another origin open in a browser tab. Plugins and users' own sidebar apps stay off. Without the file (a 404), the default settings apply. From 1.26, a request that fails on a first visit is not taken for a missing file: downloads, export and printing are off until the file loads.

### Your own themes

Lite can offer your own themes. Add a `themes.json` next to `policy.json`:

```json
{
  "themes": [
    { "id": "acme", "name": "Acme", "variants": ["light", "dark"], "hasSkin": true }
  ]
}
```

Each theme's compiled CSS goes in `themes/<id>/theme.css`, and with `hasSkin` its skin in `themes/<id>/skin.css`. Ids are lowercase letters, digits and hyphens. `forceEnabled: true` forces one theme on, and `themePolicy.defaultThemeId` in `policy.json` picks the default. Lite reads the file on every load; add a `contentHash` to an entry when you change its CSS, so browsers fetch it again.

A v1 theme package has its `theme.css` in the zip. For a v2 theme, upload it to a full Bulwark and save the CSS its admin console serves. A Lite served by Stalwart needs its own bundle for this.

### Error reporting

From 1.20, `policy.json` can also name an error tracker (Bugsink, GlitchTip, Sentry). Browsers then send their errors straight to it, with mail content removed first:

```json
{
  "errorReporting": {
    "dsn": "https://<key>@errors.example.com/1",
    "sampleRate": 1,
    "environment": "production"
  }
}
```

`sampleRate` (0 to 1, default 1) and `environment` (default `production`) are optional; without a valid `dsn` nothing is sent. Lite has no server, so there are no per-day error counts and no admin page for them. Add the tracker's origin to `connect-src` wherever your host sets the [security headers](#security-headers): the generated `_headers`, nginx and Caddy examples allow only the JMAP server when one was baked in, and in the [container image](#container-image) it goes into `LITE_CSP_CONNECT_SRC`. A build made with `LITE_NO_THIRD_PARTY_TRAFFIC=true` carries a per-page policy that allows only the JMAP server, so it can't send error reports. In the Stalwart bundle, `policy.json` is part of the read-only zip. What is removed and sent is on [Monitoring](/docs/deployment/monitoring#error-reporting-in-lite).

## Build inputs

The release zip is built for the site root with no server URL. The **Lite: Static bundle** workflow lets you choose the server URL, app name, static base path, locales and demo mode. For the full set of options, set these variables when you run `npm run build:lite`.

| Variable | Effect |
| --- | --- |
| `LITE_TARGET` | `static` by default. Choose `stalwart` for a [Stalwart Application zip](/docs/deployment/stalwart-app) and leave `NEXT_PUBLIC_BASE_PATH` empty. An explicit `--target` wins. |
| `LITE_JMAP_SERVER_URL` | Default `jmapServerUrl` written into `config.json` (still editable afterwards) |
| `LITE_APP_NAME` | Sets `appName` and the names in the web app manifest |
| `LITE_ALLOW_CUSTOM_ENDPOINT` | Default `allowCustomJmapEndpoint`; on by default when no server URL is given |
| `LITE_REMEMBER_ME` | Default `rememberMeEnabled` |
| `LITE_DEMO_MODE` | `true` builds the static demo, which needs no server |
| `LITE_NO_THIRD_PARTY_TRAFFIC` | Sets `noThirdPartyTraffic` for a direct Lite build. With Docker, set it in the mounted `config.json`. |
| `LITE_LOCALES` | Comma-separated list such as `en,de`. The default includes all 34 [supported locales](/docs/getting-started/configuration/environment-reference#next_public_default_locale-build-time). |
| `NEXT_PUBLIC_BASE_PATH` | Mount the app under a sub-path, e.g. `/webmail`. Baked into every asset URL, so it can't be changed after the build |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Locale the root page falls back to when the browser's languages match nothing exported |
| `GIT_COMMIT` | Commit shown in `lite-build.json` and the About screen |

To build locally, use a disposable checkout. The build deletes the server-only trees in place and refuses to run in a working tree unless told it is throwaway:

```bash
git worktree add ../bulwark-lite HEAD
cd ../bulwark-lite && npm ci
LITE_JMAP_SERVER_URL=https://mail.example.com npm run build:lite -- --in-place
npm run lite:serve                       # http://localhost:4173/
```

`npm run build:lite -- --dry-run` prints what would be removed and built without touching anything.

## What lands in the folder

| File | Purpose |
| --- | --- |
| `<locale>/mail/`, `calendar/`, `contacts/`, `files/`, `settings/`, `login/` | One shell per locale and surface; `<locale>/mail/index.html` serves every mail deep link |
| `index.html` | Root shim: picks the visitor's locale in the browser and jumps to it |
| `404.html` | Replays a deep link in the browser on hosts with no rewrite rules |
| `config.json`, `policy.json` | Runtime configuration, described above |
| `themes.json`, `themes/` | Not shipped: [your own themes](#your-own-themes), if you add them |
| `manifest.webmanifest` | Web app manifest, so the app can be added to a home screen |
| `_redirects`, `_headers` | Netlify and Cloudflare Pages rewrite rules and security headers |
| `nginx.conf.example`, `Caddyfile.example` | Ready-made server blocks for the two |
| `LITE-README.md`, `lite-build.json` | The three-step readme, and version / commit / locales / base path of this build |

## Deep links

A URL such as `/en/mail/thread/abc` has no file behind it. It is served by the shell at `/en/mail/index.html`, which reads the path and opens the thread. The host has to know that, in one of three ways:

- **Rewrite rules:** the host serves the owning surface's `index.html` for anything below `/<locale>/<surface>/`. This is what the snippets below do, and what `_redirects` does on Netlify and Cloudflare Pages. The URL opens in one page load, without a flash.
- **The `404.html` replay:** on a host with no rewrite support (GitHub Pages, a plain S3 bucket) the shipped `404.html` parks the requested path in `sessionStorage`, loads the right shell, and the app picks the path up from there. It works, with one extra page load.
- **A sub-path build:** if Lite is mounted under `/webmail`, build it with `NEXT_PUBLIC_BASE_PATH=/webmail` so the shells and rules carry the prefix.

## Host snippets

### nginx

```nginx
# Bulwark Lite - nginx example. Unzip the archive into /var/www/bulwark-lite
# so that /index.html is served at /; deep links below a surface
# are rewritten to that surface's shell.
server {
    listen 80;
    server_name webmail.example.com;
    root /var/www/bulwark-lite;

    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options SAMEORIGIN always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    # connect-src names the JMAP server this bundle was built for. Every page
    # also carries a <meta> policy that allows only its own inline scripts.
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' https: data:; connect-src 'self' *; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; media-src 'self' blob:" always;

    # Hashed assets never change. (add_header inside a location replaces the
    # inherited set, so the security headers are repeated here.)
    location /_next/static/ {
        add_header Cache-Control "public, max-age=31536000, immutable" always;
        add_header X-Content-Type-Options nosniff always;
        add_header X-Frame-Options SAMEORIGIN always;
        add_header Referrer-Policy strict-origin-when-cross-origin always;
        add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' https: data:; connect-src 'self' *; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; media-src 'self' blob:" always;
    }

    # Older mime.types files do not know the PWA manifest extension.
    location = /manifest.webmanifest {
        types { }
        default_type application/manifest+json;
    }

    # /<locale>/<surface>/anything -> /<locale>/<surface>/index.html
    location ~ ^/(?<locale>[a-zA-Z-]+)/(?<surface>mail|calendar|contacts|files|settings)(/.*)?$ {
        try_files $uri $uri/ $uri/index.html /$locale/$surface/index.html;
    }

    location / {
        try_files $uri $uri/ $uri/index.html =404;
        error_page 404 /404.html;
    }
}
```

### Caddy

```caddy
# Bulwark Lite - Caddy example. Unzip the archive into /var/www/bulwark-lite
# so that /index.html is served at /.
webmail.example.com {
    root * /var/www/bulwark-lite
    encode gzip

    header {
        X-Content-Type-Options nosniff
        X-Frame-Options SAMEORIGIN
        Referrer-Policy strict-origin-when-cross-origin
        # connect-src names the JMAP server this bundle was built for.
        Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' https: data:; connect-src 'self' *; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; media-src 'self' blob:"
    }

    @manifest path /manifest.webmanifest
    header @manifest Content-Type application/manifest+json

    # /<locale>/<surface>/anything -> /<locale>/<surface>/index.html
    @surface path_regexp surface ^/([a-zA-Z-]+)/(mail|calendar|contacts|files|settings)(/.*)?$
    handle @surface {
        try_files {path} {path}/ {path}/index.html /{re.surface.1}/{re.surface.2}/index.html
    }

    handle {
        try_files {path} {path}/ {path}/index.html
    }

    file_server

    # Anything else is a real 404, answered by the shim that replays parked deep links.
    handle_errors {
        @notfound expression {http.error.status_code} == 404
        rewrite @notfound /404.html
        file_server
    }
}
```

Both are what the 1.19.1 zip ships as `nginx.conf.example` and `Caddyfile.example`, with the sub-path already substituted if you built for one. The release zip has no server URL baked in, so its `connect-src` is `'self' *`; a build with `LITE_JMAP_SERVER_URL` names that origin instead.

### Netlify and Cloudflare Pages

Drop the folder in and you are done. Both hosts read the shipped `_redirects`, which maps every `/<locale>/<surface>/*` to its shell with a 200, and `_headers`, which sets the security headers and a Content-Security-Policy.

### GitHub Pages, S3, and other hosts without rewrites

Upload the folder. Deep links go through the `404.html` replay described above. For GitHub Pages under a project path (`https://you.github.io/webmail/`), build with `NEXT_PUBLIC_BASE_PATH=/webmail`.

## Container image

If you would rather run a container than upload a folder, `ghcr.io/bulwarkmail/webmail-lite` is the same export behind an unprivileged nginx: no Node.js at runtime, runs as uid 101, listens on port 8080 over IPv4 and IPv6. Releases are tagged like the main image (`latest`, `1.19.1`, `1.19`, `1`), and `ghcr.io/bulwarkmail/webmail-lite-beta:latest` follows `main`.

Configure it by mounting your own [`config.json`](#configjson) (and `policy.json`, if you need one) over the baked-in file:

```yaml
services:
  webmail-lite:
    image: ghcr.io/bulwarkmail/webmail-lite:latest
    ports:
      - "8080:8080"
    environment:
      # connect-src of the Content-Security-Policy. Defaults to "*" because the
      # image cannot know your mail server; pin it once config.json does.
      - LITE_CSP_CONNECT_SRC=https://mail.example.com
    volumes:
      - ./config.json:/usr/share/nginx/html/config.json:ro
    # Optional hardening: nginx only writes to these two.
    read_only: true
    tmpfs:
      - /tmp
      - /etc/nginx/conf.d:uid=101,gid=101
    restart: unless-stopped
```

```json
{
  "appName": "Example Mail",
  "jmapServerUrl": "https://mail.example.com",
  "allowCustomJmapEndpoint": false,
  "rememberMeEnabled": true
}
```

The nginx config is generated from the same routing rules as `nginx.conf.example` ([deep links](#deep-links) below a surface fall back to that surface's shell, everything else is a real 404). It also adds what a static host's `_headers` would: the Content-Security-Policy and the other [security headers](#security-headers), immutable caching for `/_next/static/`, revalidation for the shells and `config.json`, and gzip.

- Terminate TLS in the [reverse proxy](/docs/deployment/docker/reverse-proxy) in front of it.
- The image serves from `/`, so give it a host of its own rather than a sub-path.
- The browser still talks to the mail server directly, so the [CORS setting](#three-steps) applies as for any static host.

The Docker image always builds the `static` target for `/`. To turn off third-party traffic, set `"noThirdPartyTraffic": true` in the mounted `config.json`. The Dockerfile ignores `LITE_NO_THIRD_PARTY_TRAFFIC`.

To build your own image, use `--build-arg` with `LITE_JMAP_SERVER_URL`, `LITE_APP_NAME`, `LITE_ALLOW_CUSTOM_ENDPOINT`, `LITE_REMEMBER_ME`, `LITE_DEMO_MODE`, `LITE_LOCALES`, `NEXT_PUBLIC_DEFAULT_LOCALE` or `GIT_COMMIT`. For example, to include English and German only, run the following command.

```bash
docker build -f Dockerfile.lite --build-arg LITE_LOCALES=en,de -t bulwark-lite .
```

## Security headers

`_headers` carries the recommended set: `nosniff`, `X-Frame-Options: SAMEORIGIN` (PDF previews in Safari need it), a referrer policy, a permissions policy, and a Content-Security-Policy whose `connect-src` is `'self'` plus your JMAP server's origin when the build had one baked in, and `'self' *` otherwise. Tighten it to your server's origin if you prefer a strict policy. The export contains inline hydration scripts, so `script-src` has to allow `'unsafe-inline'`; that is a property of the static export, not a choice.

## Updating

There is no update channel in Lite and no in-app notice. Download the new zip, keep your `config.json` (and `policy.json`, `themes.json` and `themes/` if you added them), and upload over the old folder. If you edited the app name in `manifest.webmanifest`, apply those edits to the new manifest too. `lite-build.json` tells you which version is deployed.

With the [container image](#container-image), pull the new tag and recreate the container; the mounted `config.json` carries over.

## Related pages

- [Bulwark Lite](/docs/getting-started/lite) - what it is and what it leaves out
- [Install on Stalwart](/docs/deployment/stalwart-app) - the no-web-server alternative
- [Stalwart setup](/docs/getting-started/stalwart-setup) - the CORS setting in context
- [Troubleshooting](/docs/guides/troubleshooting) - the CORS and deep-link failures
