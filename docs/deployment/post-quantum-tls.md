---
title: Post-quantum TLS
description: Get a post-quantum key exchange (X25519MLKEM768) between browsers and Bulwark at your reverse proxy, and check that it works.
order: 9.5
---

# Post-quantum TLS

Current browsers such as Chrome and Edge offer a post-quantum key exchange called X25519MLKEM768 on every HTTPS connection. Whether they get it from your Bulwark depends on the reverse proxy in front of it, because that is where the browser's TLS connection ends. With a recent proxy it already works and there is nothing to configure. This page says which versions do it, which settings turn it off by accident, and how to check.

## What it protects

X25519MLKEM768 combines the classical X25519 key exchange with ML-KEM-768. Someone who records your users' traffic today and gets a quantum computer later could break X25519 and read the recording. They can't break the combination without also breaking ML-KEM.

It doesn't change your certificate. Certificates are still signed with classical keys (RSA or ECDSA), and that's fine for now: a forged certificate only helps an attacker at the moment of the connection, not years later. There is nothing to do there yet.

## The short version

1. Run a proxy that supports it: nginx or HAProxy built with OpenSSL 3.5, Caddy 2.10 or later, Traefik 3.4 or later.
2. Don't restrict the key exchange groups (curves), or put `X25519MLKEM768` first if you do.
3. Run the check below.

## Check it

From any machine with OpenSSL 3.5 (`openssl version` shows yours), ask your host for the post-quantum group only:

```bash
openssl s_client -connect mail.example.com:443 -groups X25519MLKEM768 -brief </dev/null
```

When it works, the output ends with:

```text
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
...
Negotiated TLS1.3 group: X25519MLKEM768
DONE
```

When it doesn't, the server refuses the handshake:

```text
...:error:0A000410:SSL routines:ssl3_read_bytes:ssl/tls alert handshake failure:...:SSL alert number 40
```

Without `-groups`, OpenSSL 3.5 offers both groups, as a browser does. A server without post-quantum support then falls back to the classical one, and the output shows `Peer Temp Key: X25519, 253 bits` instead of a `Negotiated TLS1.3 group` line.

If your own machine has an older OpenSSL, for example on Ubuntu 24.04, run the check from a container:

```bash
docker run --rm alpine:3.22 sh -c "apk add -q openssl && openssl s_client -connect mail.example.com:443 -groups X25519MLKEM768 -brief </dev/null"
```

### In the browser

In Chrome or Edge, open the developer tools (F12), go to the **Privacy and security** panel (**Security** in older versions) and reload the page. The connection details name the key exchange: X25519MLKEM768 when it works, X25519 when the proxy fell back to the classical one.

## Proxies

### nginx

nginx uses the OpenSSL it was built with. With OpenSSL 3.5 or later it negotiates X25519MLKEM768 by default; the nginx version itself doesn't matter. To see which OpenSSL yours uses:

```bash
nginx -V 2>&1 | grep -i openssl
```

The official images `nginx:1.28`, `nginx:1.29` and `nginx:1.29-alpine` ship OpenSSL 3.5. So do the nginx packages in the distributions marked "yes" in the [table below](#distributions).

A curve list from a hardening guide turns it off. Both of these do:

```nginx
ssl_ecdh_curve X25519;
ssl_ecdh_curve X25519:prime256v1:secp384r1;
```

Remove the line, or put the post-quantum group first:

```nginx
ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;
```

### Caddy

Caddy 2.10 and later negotiate X25519MLKEM768 by default. Caddy 2.9 doesn't. Caddy doesn't use the system's OpenSSL, so the distribution doesn't matter.

A `curves` line in the `tls` block turns it off:

```caddy
tls {
    curves x25519
}
```

Remove it, or list the post-quantum group first:

```caddy
tls {
    curves x25519mlkem768 x25519
}
```

### Traefik

Traefik 3.4 and later negotiate X25519MLKEM768 by default. Traefik 3.3 doesn't. Like Caddy, Traefik doesn't depend on the system's OpenSSL.

`curvePreferences` in the TLS options turns it off when the list leaves the group out:

```yaml
tls:
  options:
    default:
      curvePreferences: [X25519]
```

Remove the option, or list the post-quantum group first:

```yaml
      curvePreferences: [X25519MLKEM768, X25519]
```

### HAProxy

HAProxy uses the OpenSSL it was built with, like nginx. With OpenSSL 3.5 it negotiates X25519MLKEM768 by default. The official `haproxy:3.2` image ships OpenSSL 3.5. To see yours:

```bash
haproxy -vv | grep -i "SSL library"
```

A curve list on the `bind` line or in `global` turns it off:

```text
bind :443 ssl crt /etc/haproxy/site.pem curves X25519
ssl-default-bind-curves X25519:prime256v1:secp384r1
```

Remove it, or put the post-quantum group first:

```text
bind :443 ssl crt /etc/haproxy/site.pem curves X25519MLKEM768:X25519
```

## Distributions

nginx and HAProxy from a distribution's packages use its OpenSSL. These are the versions in each distribution's current packages, and whether a proxy using them negotiated X25519MLKEM768 without any configuration:

| Distribution | OpenSSL | Post-quantum by default |
| --- | --- | --- |
| Debian 12 | 3.0 | no |
| Debian 13 | 3.5 | yes |
| Ubuntu 22.04 | 3.0 | no |
| Ubuntu 24.04 | 3.0 | no |
| Ubuntu 26.04 | 3.5 | yes |
| Alpine 3.21 | 3.3 | no |
| Alpine 3.22, 3.23 | 3.5 | yes |
| Rocky Linux 9 | 3.5 | no, see below |
| Rocky Linux 10 | 3.5 | yes |
| openSUSE Leap 16.0 | 3.5 | yes |

On Rocky Linux 9, OpenSSL is new enough but the system-wide crypto policy leaves the group out. Turn it on for the whole system, then restart the proxy:

```bash
update-crypto-policies --set DEFAULT:PQ
```

Or set it for nginx alone with the `ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;` line from above.

On a distribution marked "no", run the proxy from its official container image, or use Caddy or Traefik, which bring their own TLS.

## Bulwark's own connections

Bulwark's server already offers X25519MLKEM768 on the connections it opens itself: to Stalwart, your OAuth provider, and any other service it talks to. The image runs Node 26 with OpenSSL 3.5, which offers it by default. There is nothing to configure. Whether a connection ends up post-quantum depends on the other side: a server that only knows X25519 gets X25519.

Your mail server's own ports are the mail server's job: IMAP and SMTP for mail apps, and its HTTPS port when browsers reach Stalwart directly, as they do for push and with [Bulwark Lite](/docs/deployment/static). Check its HTTPS port with the same command, pointed at the mail server's host.
