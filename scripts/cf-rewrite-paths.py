#!/usr/bin/env python3
"""Gør et byg til Cloudflare Pages (rod '/') færdigt.

1. Kopierer filer, der kun findes på gh-pages (admin, apps, skandale, quiz,
   stats, gamle artikler osv.), ind i dist, hvis de mangler. Intet slettes.
2. Retter gamle stier i tekstfiler:
   https://mattomadsen.github.io/folketsmedie/...  ->  https://folketsmedie.pages.dev/...
   "/folketsmedie/..." (sti fra roden)              ->  "/..."
   Ikke rørt: folketsmedie.goatcounter.com, github.com/MattOMadsen/folketsmedie,
   raw.githubusercontent.com/... og ~/.folketsmedie.

Brug: cf-rewrite-paths.py <dist> <gh-pages-checkout> <ny-url>
"""
import os
import re
import shutil
import sys

TEXT_EXT = {".html", ".htm", ".js", ".mjs", ".json", ".xml", ".css", ".txt", ".webmanifest", ".svg", ".map"}

def main():
    dist, live, new_url = sys.argv[1], sys.argv[2], sys.argv[3].rstrip("/")
    copied = 0
    for root, dirs, files in os.walk(live):
        dirs[:] = [d for d in dirs if d != ".git"]
        rel = os.path.relpath(root, live)
        for f in files:
            src = os.path.join(root, f)
            dst = os.path.normpath(os.path.join(dist, rel, f))
            if not os.path.exists(dst):
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(src, dst)
                copied += 1
    print(f"Kopieret fra gh-pages (manglede i byg): {copied} filer")

    abs_re = re.compile(r"https?://mattomadsen\.github\.io/folketsmedie(?=[/\"'?#\s<)]|$)", re.I)
    # sti der starter med /folketsmedie, når tegnet før ikke er bogstav, tal, punktum, / eller ~
    path_re = re.compile(r"(?<![\w./~-])/folketsmedie(?=/|[\"'?#\s)<]|$)")
    changed = 0
    for root, dirs, files in os.walk(dist):
        for f in files:
            if os.path.splitext(f)[1].lower() not in TEXT_EXT:
                continue
            p = os.path.join(root, f)
            try:
                s = open(p, encoding="utf-8").read()
            except UnicodeDecodeError:
                continue
            t = abs_re.sub(new_url, s)
            t = path_re.sub(lambda m: "", t)
            t = t.replace('href=""', 'href="/"').replace("href=''", "href='/'")
            if t != s:
                open(p, "w", encoding="utf-8").write(t)
                changed += 1
    print(f"Stier rettet i {changed} filer")

if __name__ == "__main__":
    main()
