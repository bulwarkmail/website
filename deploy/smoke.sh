#!/usr/bin/env bash
# Checks a built release that runs on this machine, both hosts of it, before it
# is shipped. Needs no DNS: the host goes into the request.
#
#   deploy/smoke.sh <port> <site address> <docs address>
#   deploy/smoke.sh 3100 https://bulwarkmail.org https://docs.bulwarkmail.org
set -euo pipefail

BASE="http://127.0.0.1:${1:?port}"
SITE=${2:?site address}
DOCS=${3:?docs address}

fail() { echo "FAILED: $*" >&2; exit 1; }
host() { local h=${1#*://}; echo "${h%/}"; }
# get <site or docs address> <path> [curl options]
get() { local at=$1 path=$2; shift 2; curl -sS -H "Host: $(host "$at")" "$@" "$BASE$path"; }

# status <address> <path> <expected status> [curl options]
status() {
  local at=$1 path=$2 want=$3 code
  shift 3
  code=$(get "$at" "$path" -o /dev/null -w '%{http_code}' "$@")
  echo "$at$path $code"
  [[ "$code" == "$want" ]] || fail "$at$path answered $code, expected $want"
}

# moves <address> <path> <target>: one permanent redirect, straight to a page that answers 200.
moves() {
  local at=$1 path=$2 want=$3 got to rest
  got=$(get "$at" "$path" -o /dev/null -w '%{http_code} %{redirect_url}')
  echo "$at$path -> $got"
  [[ "$got" == "308 $want" ]] || fail "$at$path answered $got, expected 308 $want"
  to=$SITE; [[ "$want" != "$DOCS"* ]] || to=$DOCS
  rest=${want#"$to"}
  status "$to" "${rest:-/}" 200
}

# has <text> <address> <path> [curl options]
has() {
  local text=$1 at=$2 path=$3
  shift 3
  grep -qF -- "$text" <(get "$at" "$path" "$@") || fail "$at$path doesn't contain: $text"
}

for i in $(seq 1 30); do curl -fsS -o /dev/null "$BASE/" 2>/dev/null && break; sleep 1; done

for path in / /choose /download /press /brand /hosting-providers /support /support/confirm /sitemap.xml /robots.txt /llms.txt; do
  status "$SITE" "$path" 200
done
for path in / /getting-started /getting-started/editions /getting-started/editions.md /llms.txt /llms-full.txt /sitemap.xml /robots.txt '/api/docs-search?q=proxy' /favicon.ico; do
  status "$DOCS" "$path" 200
done
status "$SITE" /this-page-does-not-exist 404
status "$DOCS" /this-page-does-not-exist 404

moves "$SITE" /docs "$DOCS/"
moves "$SITE" /docs/getting-started/editions "$DOCS/getting-started/editions"
moves "$SITE" /docs/getting-started/editions/ "$DOCS/getting-started/editions"
moves "$SITE" '/docs/deployment/docker?ref=readme' "$DOCS/deployment/docker?ref=readme"
moves "$SITE" /docs/deployment/docker.md "$DOCS/deployment/docker.md"
moves "$SITE" /docs/licensing "$DOCS/guides/licensing"
moves "$SITE" /docs/branding "$SITE/brand"
moves "$DOCS" /docs/deployment/docker "$DOCS/deployment/docker"
moves "$DOCS" /download "$SITE/download"

# Each host names its own addresses.
has "<link rel=\"canonical\" href=\"$DOCS/deployment/docker\"" "$DOCS" /deployment/docker
has "<meta property=\"og:url\" content=\"$DOCS/deployment/docker\"" "$DOCS" /deployment/docker
has "<loc>$DOCS/deployment/docker</loc>" "$DOCS" /sitemap.xml
has "<loc>$SITE/download</loc>" "$SITE" /sitemap.xml
has "Sitemap: $DOCS/sitemap.xml" "$DOCS" /robots.txt
has "Sitemap: $SITE/sitemap.xml" "$SITE" /robots.txt
! grep -qE "href=\"/docs[/\"]" <(get "$DOCS" /deployment/docker) || fail "a docs page links to /docs"
! grep -qE "href=\"/docs[/\"]" <(get "$SITE" /) || fail "the home page links to /docs"

# Markdown for an agent that asks for it.
has '# Docker' "$DOCS" /deployment/docker -H 'Accept: text/markdown'
has '# Bulwark Webmail' "$DOCS" / -H 'Accept: text/markdown'

# The MCP server for the docs answers a search from the docs folder.
has "$DOCS/deployment/docker/reverse-proxy.md" "$SITE" /mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_docs","arguments":{"query":"reverse proxy"}}}'

# Files from public/, and the built screenshot sizes the pages use.
has bw-field "$SITE" /
hash=$(node -p 'require("./src/generated/screenshots.json").images["light-inbox"].hash')
has "/_img/light-inbox.$hash.1280.avif" "$SITE" /
for at in "$SITE" "$DOCS"; do
  for path in /screenshots/light-inbox.webp "/_img/light-inbox.$hash.1280.avif" "/_img/light-inbox.$hash.1280.webp"; do
    type=$(get "$at" "$path" -o /dev/null -w '%{http_code} %{content_type}')
    echo "$at$path $type"
    [[ "$type" == "200 image/"* ]] || fail "$at$path answered $type"
  done
done
grep -qi '^cache-control: public, max-age=31536000, immutable' <(get "$SITE" "/_img/light-inbox.$hash.1280.avif" -I) ||
  fail "the screenshot sizes aren't cached for good"

echo "smoke test passed"
