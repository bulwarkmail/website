#!/usr/bin/env bash
# Deploys a release of the website to https://bulwarkmail.org on mail.rath.li.
#
# Installed as /usr/local/bin/bulwarkmail-prod-deploy and run as the
# `bw-deploy` user through a forced command on the deploy key in
# /home/bw-deploy/.ssh/authorized_keys:
#
#   command="/usr/local/bin/bulwarkmail-prod-deploy",restrict ssh-ed25519 AAAA... website production
#
# so the key can do nothing but this. Re-install it by hand when this file
# changes. The requested action comes in SSH_ORIGINAL_COMMAND:
#
#   deploy <sha>   read a release tarball (built by
#                  .github/workflows/production.yml) from stdin, switch to it,
#                  check it, roll back on failure
#   rollback       switch back to the previous release
#   status         print the current release and the last few
#
# Layout under /opt/bulwarkmail-website-prod (owned by bw-deploy):
#   releases/<time>-<sha>/  unpacked standalone builds, newest five kept
#   current -> releases/…   what bulwarkmail-website.service runs (user bw-web)
# Only .next/cache and .next/server/route-cache are group-writable for bw-web;
# bw-deploy is in group bw-web so it can prune old releases without sudo. Only
# the systemd restart uses sudo (/etc/sudoers.d/bw-deploy). Beta
# (/opt/bulwarkmail-website-beta, bulwarkmail-website-beta.service) is never
# touched.
set -euo pipefail

BASE=/opt/bulwarkmail-website-prod
SERVICE=bulwarkmail-website.service
GROUP=bw-web
PORT=3010
DOCS_HOST=docs.bulwarkmail.org
KEEP_RELEASES=5

log() { echo "[prod-deploy] $*"; }

healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/" &&
       curl -fsS -o /dev/null -H "Host: ${DOCS_HOST}" "http://127.0.0.1:${PORT}/"; then
      return 0
    fi
    sleep 2
  done
  return 1
}

run_current() {
  sudo -n /usr/bin/systemctl restart "$SERVICE"
}

refuse_foreign_links() {
  local rel real_rel link target
  rel=$1
  real_rel=$(realpath -m "$rel")
  while IFS= read -r -d '' link; do
    target=$(realpath -m "$link" 2>/dev/null) || {
      log "unresolvable link: ${link#"$rel"/}"
      return 1
    }
    [[ "$target" == "$real_rel"/* ]] || {
      log "link out of the release: ${link#"$rel"/}"
      return 1
    }
  done < <(find "$rel" -type l -print0)
}

# Releases newest first. Sorted by name, not mtime: the directories are named
# after the UTC build time, while their mtime moves whenever the running app
# writes cache files into the one it serves.
releases_newest_first() {
  find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d | sort -r
}

prune_old_releases() {
  local cur old dir
  cur=$(current_release)
  old=$({ releases_newest_first | grep -vxF "$cur" || true; } | tail -n +"$KEEP_RELEASES")
  [[ -n "$old" ]] || return 0
  while IFS= read -r dir; do
    [[ -n "$dir" && "$dir" == "$BASE"/releases/* ]] || continue
    rm -rf -- "$dir" || log "could not remove $dir"
  done <<< "$old"
}

# Point `current` at a release atomically.
switch_to() {
  ln -sfn "$1" "$BASE/current.next"
  mv -Tf "$BASE/current.next" "$BASE/current"
}

current_release() {
  [[ -L "$BASE/current" ]] || return 0
  local target
  target=$(readlink -f "$BASE/current" 2>/dev/null) || return 0
  if [[ "$target" == "$BASE"/releases/* && -d "$target" ]]; then
    echo "$target"
  fi
  return 0
}

cmd=${SSH_ORIGINAL_COMMAND:-${1:-}}
mkdir -p "$BASE/releases"
exec 9>"$BASE/.deploy.lock"
flock -n 9 || { log "another deploy is running"; exit 1; }

case "$cmd" in
  deploy\ *)
    sha=${cmd#deploy }
    [[ "$sha" =~ ^[0-9a-f]{7,40}$ ]] || { log "bad revision: $sha"; exit 2; }
    rel="$BASE/releases/$(date -u +%Y%m%d%H%M%S)-${sha:0:12}"
    mkdir -p "$rel"
    log "unpacking into $rel"
    # A connection that goes quiet would leave tar waiting for ever, and a
    # half-unpacked release would count as one of the five that are kept.
    timeout 600 tar -xz -C "$rel" --no-same-owner ||
      { log "upload broke off"; rm -rf "$rel"; exit 4; }
    refuse_foreign_links "$rel" || { rm -rf "$rel"; exit 3; }
    [[ -z "$(find "$rel" -maxdepth 1 -name '.env*' -print -quit)" ]] ||
      { log "release contains .env file"; rm -rf "$rel"; exit 3; }
    [[ -f "$rel/server.js" && -d "$rel/docs" ]] ||
      { log "not a release tarball"; rm -rf "$rel"; exit 3; }
    mkdir -p "$rel/.next/cache" "$rel/.next/server/route-cache"
    chgrp -R "$GROUP" "$rel/.next/cache" "$rel/.next/server/route-cache"
    chmod -R g+rwX "$rel/.next/cache" "$rel/.next/server/route-cache"
    find "$rel/.next/cache" "$rel/.next/server/route-cache" -type d -exec chmod g+s {} +
    echo "$sha" > "$rel/REVISION"

    previous=$(current_release)
    switch_to "$rel"
    if run_current && healthy; then
      log "live: $(basename "$rel")"
    else
      log "restart or health check failed"
      if [[ -n "$previous" ]]; then
        switch_to "$previous"
        run_current || log "restart failed"
        log "back on $(basename "$previous")"
      else
        rm -f "$BASE/current"
      fi
      rm -rf -- "$rel" || true
      exit 4
    fi

    prune_old_releases
    ;;

  rollback)
    cur=$(current_release)
    prev=$(releases_newest_first | grep -vxF "$cur" | head -n 1 || true)
    [[ -n "$prev" ]] || { log "no earlier release to roll back to"; exit 5; }
    switch_to "$prev"
    if run_current && healthy; then
      log "rolled back to $(basename "$prev")"
    else
      log "rolled back, but the restart or health check failed"
      exit 4
    fi
    ;;

  status)
    cur=$(current_release)
    if [[ -n "$cur" ]]; then
      echo "current: $(basename "$cur")"
    else
      echo "current: none"
    fi
    releases_newest_first | head -n "$KEEP_RELEASES" | xargs -r -n1 basename || true
    ;;

  *)
    echo "usage: deploy <sha> | rollback | status" >&2
    exit 2
    ;;
esac
