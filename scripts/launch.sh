#!/bin/bash
# Launch steps for bkaczko.com, one stage at a time, only on Brogan's go.
#   bash scripts/launch.sh prep "Dec 16, 2026"   local only: dates the write-up, builds a fresh repo in /tmp/pw-launch, lists what would ship
#   bash scripts/launch.sh push                  pushes that fresh history to bkaczko/personal-website as main, makes main the default
#   bash scripts/launch.sh public                makes the repo public (can't be undone cleanly), turns on Pages from Actions with bkaczko.com
#   bash scripts/launch.sh https                 once GitHub has the certificate: turns on Enforce HTTPS, runs Refresh, waits for it
#   python3 scripts/live_check.py               then this, until ALL PASS
# DNS (Cloudflare, proxy off) goes in between public and https: A @ -> 185.199.108.153/109/110/111, CNAME www -> bkaczko.github.io.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=bkaczko/personal-website
OUT=/tmp/pw-launch
AUTHOR="Brogan Kaczkofsky <356258065+bkaczko@users.noreply.github.com>"

case "${1:-}" in
prep)
  [ -n "${2:-}" ] || { echo 'give the go-live date, e.g. "Dec 16, 2026"'; exit 1; }
  python3 scripts/build_writeup.py pressured-repair "$2"
  python3 scripts/build_llms.py
  python3 scripts/stamp.py
  chk=$(python3 scripts/live_check.py http://127.0.0.1:8765) && echo "preview check: ALL PASS" || { echo "$chk" | grep -i fail; echo "preview check FAILED (is the preview running?)"; exit 1; }
  rm -rf "$OUT" && mkdir -p "$OUT"
  # copy everything the .gitignore allows (it leaves out Spotify data and local-only files)
  git -C "$OUT" init -q -b main
  rsync -a --exclude .git --exclude old/ ./ "$OUT"/
  cd "$OUT"
  git add -A
  git -c user.name="Brogan Kaczkofsky" -c user.email="356258065+bkaczko@users.noreply.github.com" commit -q -m "Launch site" --author="$AUTHOR"
  echo "files: $(git ls-files | wc -l | tr -d ' ')"
  git ls-files | grep -E 'spotify\.js|^old/|^_t|\.dev\.vars' && { echo "STOP: a private file would ship"; exit 1; } || echo "no private files in the commit"
  git log --format='%an <%ae> | %s' -1
  ;;
push)
  [ -d "$OUT/.git" ] || { echo "run prep first"; exit 1; }
  cd "$OUT"
  git remote add origin "https://github.com/$REPO.git" 2>/dev/null || true
  git push -f origin main
  gh repo edit "$REPO" --default-branch main
  # the old test branch can only go once main is the default
  gh api -X DELETE "repos/$REPO/git/refs/heads/probe" 2>/dev/null && echo "deleted the probe branch" || true
  gh api "repos/$REPO/branches" --jq '"branches: " + ([.[].name] | join(", "))'
  ;;
public)
  gh repo edit "$REPO" --visibility public --accept-visibility-change-consequences
  gh repo edit "$REPO" --homepage https://bkaczko.com
  gh api -X POST "repos/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 || gh api -X PUT "repos/$REPO/pages" -f build_type=workflow
  gh api -X PUT "repos/$REPO/pages" -f cname=bkaczko.com
  gh api "repos/$REPO/pages" --jq '"pages: \(.status // "pending") \(.cname) https_certificate: \(.https_certificate.state // "none")"'
  echo "now add the DNS records in Cloudflare (proxy off)"
  ;;
https)
  st=$(gh api "repos/$REPO/pages" --jq '.https_certificate.state // "none"')
  echo "certificate: $st"
  [ "$st" = approved ] || [ "$st" = issued ] || { echo "not ready yet, try again in a few minutes"; exit 1; }
  gh api -X PUT "repos/$REPO/pages" -F https_enforced=true
  last() { gh run list -R "$REPO" --workflow Refresh -L 1 --json databaseId --jq '.[0].databaseId // ""'; }
  before=$(last)
  gh workflow run Refresh -R "$REPO"
  for i in $(seq 30); do sleep 2; id=$(last); [ -n "$id" ] && [ "$id" != "$before" ] && break; done
  [ -n "$id" ] && [ "$id" != "$before" ] || { echo "the new run didn't show up; check the Actions tab"; exit 1; }
  gh run watch -R "$REPO" "$id" --exit-status
  ;;
*) sed -n 2,8p "$0" ;;
esac
