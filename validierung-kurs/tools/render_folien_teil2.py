#!/usr/bin/env python3
"""render_folien_teil2.py – rendert die ausgewählten Folien für Teil II aus den PDFs in quellen/teil2/ nach
bilder/folien/teil2/<deck>/folie-NNN.webp (1280 px breit, WebP q82). Einmalig; die Lektionen binden die WebPs
per <img src="bilder/folien/teil2/..."> ein, build_syflo.py macht daraus data:-URIs.

Auswahl: nur Folien ohne Fotos von Personen (geprüft 2026-12-04). Nur für den privaten Lerngebrauch.
"""
import os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "quellen", "teil2")
OUT = os.path.join(ROOT, "bilder", "folien", "teil2")
OUT_W, QUALITY = 1280, 82
TMP = os.environ.get("TMPDIR") or "/tmp"

DECKS = {
    "liu-l1": ("liu-L01-overview.pdf", [19, 22, 29, 30, 32]),
    "liu-l2": ("liu-L02-robot-safety-real-world.pdf", [13, 16, 23, 25, 28, 30, 31, 32, 34, 36, 44]),
    "liu-l3": ("liu-L03-safe-control.pdf", [6, 12, 17, 18, 20, 21, 24, 26, 27, 31, 32, 34]),
    "scaling": ("liu-talk-scaling-robot-safety.pdf", [5, 7, 8, 10, 11, 12, 13]),
    "bajcsy-l2": ("bajcsy-16886-L02-safety-filtering.pdf", [5]),
    "bajcsy-l34": ("bajcsy-16886-L03-04-safety-filter-synthesis.pdf", [4, 8]),
}


def render(deck, pdf, pages):
    d = os.path.join(OUT, deck)
    os.makedirs(d, exist_ok=True)
    for p in pages:
        out = os.path.join(d, f"folie-{p:03d}.webp")
        tmp = os.path.join(TMP, f"{deck}-{p:03d}")
        subprocess.run(["pdftoppm", "-r", "150", "-f", str(p), "-l", str(p), "-png", "-singlefile",
                        os.path.join(SRC, pdf), tmp], check=True)
        im = Image.open(tmp + ".png").convert("RGB")
        os.remove(tmp + ".png")
        w = min(OUT_W, im.width)
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(out, "WEBP", quality=QUALITY, method=6)
        print(f"{deck}/folie-{p:03d}.webp {im.width}x{im.height} {os.path.getsize(out) // 1024} KB")


if __name__ == "__main__":
    only = sys.argv[1:]
    for deck, (pdf, pages) in DECKS.items():
        if not only or deck in only:
            render(deck, pdf, pages)
