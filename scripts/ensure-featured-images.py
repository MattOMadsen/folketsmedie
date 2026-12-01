#!/usr/bin/env python3
"""Skriv featured-jpg fra .b64, hvis selve billedfilen mangler (binære filer kan ikke lægges op via tekst-API)."""
from pathlib import Path
import base64

root = Path(__file__).resolve().parents[1]
featured = root / "public" / "media" / "featured"
if not featured.is_dir():
    raise SystemExit(0)
for b64_path in sorted(featured.glob("*.b64")):
    out = b64_path.with_suffix("")  # foo.jpg.b64 -> foo.jpg
    if out.exists() and out.stat().st_size > 0:
        continue
    raw = base64.b64decode("".join(b64_path.read_text(encoding="ascii").split()))
    out.write_bytes(raw)
    print(f"Skrev {out.relative_to(root)} fra {b64_path.name} ({len(raw)} bytes)")
