#!/usr/bin/env python3
"""Hent besøgstal fra GoatCounter og skriv stats/besoeg.json til admin.

Nøglen læses fra miljøvariablen GOATCOUNTER_KEY (GitHub Actions-secret).
Den bliver aldrig skrevet ud eller gemt i filen.

Brug:
  GOATCOUNTER_KEY=... python3 scripts/hent-besoegstal.py <ud-fil>

Skriver kun ud-filen, hvis alle kald lykkes. Ellers afsluttes med fejl,
og den gamle fil bliver stående.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

API = "https://folketsmedie.goatcounter.com/api/v0"
START = "2020-01-01T00:00:00Z"  # før sitet fik GoatCounter = alle besøg
PAGE = 100


def get(path, params, key):
    url = f"{API}{path}?{urllib.parse.urlencode(params, doseq=True)}"
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {key}", "Accept": "application/json"},
    )
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                return json.load(res)
        except urllib.error.HTTPError as exc:
            if exc.code == 429 and attempt < 4:
                wait = int(exc.headers.get("Retry-After") or 0) or 5 * (attempt + 1)
                print(f"GoatCounter: 429, venter {wait} s")
                time.sleep(min(wait, 60))
                continue
            raise SystemExit(f"FEJL: GoatCounter svarede {exc.code} på {path}")
        except urllib.error.URLError as exc:
            if attempt < 4:
                time.sleep(5 * (attempt + 1))
                continue
            raise SystemExit(f"FEJL: kunne ikke nå GoatCounter ({exc.reason})")
    raise SystemExit("FEJL: GoatCounter svarede ikke")


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Brug: hent-besoegstal.py <ud-fil>")
    out = sys.argv[1]
    key = os.environ.get("GOATCOUNTER_KEY", "").strip()
    if not key:
        print("::warning::GOATCOUNTER_KEY er ikke sat. Besøgstal ikke opdateret.")
        return 0

    total = get("/stats/total", {"start": START}, key)

    hits = []
    seen = set()
    excluded = []
    for _ in range(200):
        params = {"start": START, "limit": PAGE}
        if excluded:
            params["exclude_paths"] = ",".join(str(i) for i in excluded)
        page = get("/stats/hits", params, key)
        new = 0
        for hit in page.get("hits") or []:
            pid = hit.get("path_id")
            if pid in seen:
                continue
            seen.add(pid)
            excluded.append(pid)
            hits.append(
                {
                    "path": str(hit.get("path") or ""),
                    "count": int(hit.get("count") or 0),
                }
            )
            new += 1
        if not page.get("more") or new == 0:
            break
        time.sleep(1)  # hold afstand til GoatCounters grænser

    now = datetime.now(timezone.utc)
    data = {
        "updated": now.astimezone(ZoneInfo("Europe/Copenhagen")).isoformat(timespec="seconds"),
        "updated_utc": now.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "total": int(total.get("total") or 0),
        "hits": sorted(hits, key=lambda h: (-h["count"], h["path"])),
    }

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    tmp = out + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    os.replace(tmp, out)
    print(f"Besøgstal skrevet: total={data['total']} stier={len(hits)} opdateret={data['updated']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
