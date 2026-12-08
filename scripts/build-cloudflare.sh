#!/usr/bin/env bash
# Byg Folkets Medie til Cloudflare Pages (https://folketsmedie.pages.dev, rod '/').
# Bruges af .github/workflows/deploy-pages.yml (job "cloudflare") og kan køres lokalt.
#   LIVE_DIR = checkout af gh-pages (fyld for alt, der ikke er i Astro-bygget)
#   OUT_DIR  = mappe der uploades (default dist-cf)
# Intet udgivet må forsvinde: afbryder, hvis artikeltallet er lavere end på gh-pages.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LIVE="${LIVE_DIR:?LIVE_DIR skal pege på et checkout af gh-pages}"
OUT="${OUT_DIR:-$ROOT/dist-cf}"
NEW_URL="${CF_SITE_URL:-https://folketsmedie.pages.dev}"

cd "$ROOT"
rm -rf dist "$OUT"
SITE_URL="$NEW_URL" SITE_BASE="/" npm run build
mv dist "$OUT"

python3 scripts/cf-rewrite-paths.py "$OUT" "$LIVE" "$NEW_URL"

# Gamle links med /folketsmedie/ sendes videre til samme side på roden.
cat > "$OUT/_redirects" <<'EOF'
/folketsmedie /  301
/folketsmedie/* /:splat 301
EOF

cat > "$OUT/_headers" <<'EOF'
/stats/*
  Cache-Control: no-cache
/admin/*
  Cache-Control: no-cache
EOF

count_html() { find "$1/artikel" -mindepth 2 -maxdepth 2 -name index.html 2>/dev/null | wc -l | tr -d ' '; }
front() { python3 - "$1/index.html" <<'PY'
import re, sys
try:
    html = open(sys.argv[1], encoding="utf-8", errors="ignore").read()
except FileNotFoundError:
    print(0); raise SystemExit
m = re.search(r"(\d+)\s+artikler", html, re.I)
print(m.group(1) if m else 0)
PY
}
L_HTML="$(count_html "$LIVE")"; O_HTML="$(count_html "$OUT")"
L_FRONT="$(front "$LIVE")"; O_FRONT="$(front "$OUT")"
echo "tæller: gh-pages HTML=$L_HTML forside=$L_FRONT  -> cloudflare HTML=$O_HTML forside=$O_FRONT"
if [[ "$O_HTML" -lt "$L_HTML" || "$O_FRONT" -lt "$L_FRONT" ]]; then
  echo "ABORT: Cloudflare-bygget har færre artikler end gh-pages." >&2
  exit 1
fi
for p in admin quiz skandale skattejaegeren apps 404.html feed.xml; do
  [[ -e "$OUT/$p" ]] || { echo "ABORT: $p mangler i Cloudflare-bygget" >&2; exit 1; }
done
if grep -rIl --include=*.html "mattomadsen.github.io/folketsmedie" "$OUT" >/dev/null; then
  echo "ADVARSEL: gamle github.io-links tilbage i:" >&2
  grep -rIl --include=*.html "mattomadsen.github.io/folketsmedie" "$OUT" | head -5 >&2
fi
echo "Cloudflare-byg klar i $OUT"
