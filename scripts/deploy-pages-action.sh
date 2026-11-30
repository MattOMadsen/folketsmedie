#!/usr/bin/env bash
# Byg allerede kørt. Her tjekkes dist/ op imod live gh-pages og sitet
# lægges kun ud, hvis intet udgivet ville forsvinde.
# Ingen blind rsync --delete: manglende live-filer kopieres ind i dist først.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="${DIST_DIR:-$ROOT/dist}"
LIVE="${LIVE_DIR:-}"

if [[ -z "$LIVE" || ! -d "$LIVE" ]]; then
  echo "FEJL: LIVE_DIR skal pege på et checkout af gh-pages." >&2
  exit 1
fi
if [[ ! -d "$DIST" ]]; then
  echo "FEJL: dist/ mangler. Kør npm run build først." >&2
  exit 1
fi
if ! command -v rsync >/dev/null 2>&1; then
  echo "FEJL: rsync mangler." >&2
  exit 1
fi

count_artikel_html() {
  local dir="$1"
  if [[ ! -d "$dir/artikel" ]]; then
    echo 0
    return
  fi
  find "$dir/artikel" -mindepth 2 -maxdepth 2 -name index.html | wc -l | tr -d ' '
}

front_artikel_count() {
  local index="$1/index.html"
  if [[ ! -f "$index" ]]; then
    echo 0
    return
  fi
  python3 - "$index" <<'PY'
import re, sys
html = open(sys.argv[1], encoding="utf-8", errors="ignore").read()
m = re.search(r"(\d+)\s+artikler", html, re.I)
print(m.group(1) if m else 0)
PY
}

live_site_front_count() {
  python3 - <<'PY'
import re, urllib.request
url = "https://mattomadsen.github.io/folketsmedie/"
try:
    with urllib.request.urlopen(url, timeout=30) as res:
        html = res.read().decode("utf-8", "ignore")
except Exception as exc:
    print("ERR", exc)
    raise SystemExit(0)
m = re.search(r"(\d+)\s+artikler", html, re.I)
print(m.group(1) if m else 0)
PY
}

touch "$DIST/.nojekyll"
test -f "$DIST/.nojekyll"

# Opdatér live-checkout, så vi ikke sammenligner med et gammelt snapshot.
if [[ -d "$LIVE/.git" ]]; then
  git -C "$LIVE" fetch origin gh-pages 2>/dev/null || true
  git -C "$LIVE" reset --hard origin/gh-pages 2>/dev/null || true
fi

LIVE_HTML="$(count_artikel_html "$LIVE")"
LIVE_FRONT="$(front_artikel_count "$LIVE")"
SITE_FRONT="$(live_site_front_count || echo 0)"
if [[ "$SITE_FRONT" =~ ^[0-9]+$ ]] && [[ "$SITE_FRONT" -gt "$LIVE_FRONT" ]]; then
  echo "Live-sitet viser $SITE_FRONT artikler, checkout har $LIVE_FRONT. Bruger det højeste."
  LIVE_FRONT="$SITE_FRONT"
fi

# Kopiér manglende live-filer ind i dist FØR ev. rsync --delete.
rsync -a --ignore-existing --exclude .git --exclude _astro "$LIVE/" "$DIST/"

copy_if_missing() {
  local rel="$1"
  if [[ -e "$LIVE/$rel" && ! -e "$DIST/$rel" ]]; then
    mkdir -p "$(dirname "$DIST/$rel")"
    if [[ -d "$LIVE/$rel" ]]; then
      rsync -a "$LIVE/$rel/" "$DIST/$rel/"
    else
      cp -a "$LIVE/$rel" "$DIST/$rel"
    fi
    echo "Beholdt fra live: $rel"
  fi
}

copy_if_missing "admin"
copy_if_missing "apps/skandale"
copy_if_missing "apps/skandale/data/bundle.json"
copy_if_missing "apps/skattejaegeren"
copy_if_missing "apps/quiz"
copy_if_missing "skandale"
copy_if_missing "skattejaegeren"
copy_if_missing "quiz"
copy_if_missing ".nojekyll"

need() {
  local path="$1"
  if [[ ! -e "$DIST/$path" ]]; then
    echo "ABORT: $path mangler i dist efter udfyldning fra live. Ingen udgivelse." >&2
    exit 1
  fi
}

need ".nojekyll"
need "admin"
need "quiz"
need "skandale"
need "skattejaegeren"

DIST_HTML="$(count_artikel_html "$DIST")"
DIST_FRONT="$(front_artikel_count "$DIST")"

echo "tæller: live HTML=$LIVE_HTML forside=$LIVE_FRONT  site=$SITE_FRONT  → dist HTML=$DIST_HTML forside=$DIST_FRONT"

if [[ "$DIST_HTML" -lt "$LIVE_HTML" ]]; then
  echo "ABORT: deploy ville sænke antal artikel-HTML fra $LIVE_HTML til $DIST_HTML. Intet udgivet må fjernes." >&2
  exit 1
fi
if [[ "$DIST_FRONT" -lt "$LIVE_FRONT" ]]; then
  echo "ABORT: deploy ville sænke forsidens artikeltal fra $LIVE_FRONT til $DIST_FRONT. Intet udgivet må fjernes." >&2
  exit 1
fi

# Først nu: læg det fyldte dist ud. --delete er ikke blind, fordi live-filer er kopieret ind.
rsync -a --delete --exclude .git "$DIST/" "$LIVE/"
test -f "$LIVE/.nojekyll" || { echo "ABORT: .nojekyll mangler efter rsync" >&2; exit 1; }
need_live() {
  if [[ ! -e "$LIVE/$1" ]]; then
    echo "ABORT: $1 mangler på gh-pages efter rsync" >&2
    exit 1
  fi
}
need_live "admin"
need_live "quiz"
need_live "skandale"
need_live "skattejaegeren"

cd "$LIVE"
git add -A
if git diff --cached --quiet; then
  echo "Ingen ændringer på gh-pages."
  exit 0
fi

MSG="${COMMIT_MSG:-Deploy: automatisk udgivelse fra main}"
git -c user.name="Folkets Medie" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -m "$MSG"
git push origin HEAD:gh-pages
echo "Udgivet til gh-pages."
