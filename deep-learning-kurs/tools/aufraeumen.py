#!/usr/bin/env python3
"""Delete rendered slide and figure images that no page links to (keeps the repo small). Run after all pages are built."""
import os, re, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
used = set()
for p in glob.glob(os.path.join(ROOT, "*.html")):
    used.update(re.findall(r'(?:src|href)="(bilder/[^"]+)"', open(p, encoding="utf-8").read()))
n = 0
for f in glob.glob(os.path.join(ROOT, "bilder", "**", "*.*"), recursive=True):
    rel = os.path.relpath(f, ROOT)
    if rel not in used:
        os.remove(f); n += 1
for d in sorted(glob.glob(os.path.join(ROOT, "bilder", "*", "*")), reverse=True):
    if os.path.isdir(d) and not os.listdir(d): os.rmdir(d)
print(f"{n} nicht eingebundene Bilder gelöscht, {len(used)} eingebunden")
