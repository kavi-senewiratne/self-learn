#!/usr/bin/env python3
"""render_folien.py – renders the selected slides from the PDFs in quellen/ to bilder/folien/<deck>/folie-NNN.webp
(1280 px wide, WebP q82). Run once; the chapters embed the WebPs via <img src="bilder/folien/...">.

Selection: only slides without photos of people. Private study use only (no licence on the decks).
"""
import os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "bilder", "folien")
OUT_W, QUALITY = 1280, 82
TMP = os.environ.get("TMPDIR") or "/tmp"

DECKS = {
    # CS 221M (Stanford, Spring 2026), lecture 1 "Interpretability: Explaining the Black Box" (Lubana & Geiger)
    "cs221m-01": ("quellen/cs221m/01_slides.pdf", [1, 21, 22, 34, 117, 143]),
}


def render(deck, pdf, pages):
    d = os.path.join(OUT, deck)
    os.makedirs(d, exist_ok=True)
    for p in pages:
        out = os.path.join(d, f"folie-{p:03d}.webp")
        tmp = os.path.join(TMP, f"{deck}-{p:03d}")
        subprocess.run(["pdftoppm", "-r", "150", "-f", str(p), "-l", str(p), "-png", "-singlefile",
                        os.path.join(ROOT, pdf), tmp], check=True)
        im = Image.open(tmp + ".png").convert("RGB")
        os.remove(tmp + ".png")
        w = min(OUT_W, im.width)
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(out, "WEBP", quality=QUALITY, method=6)
        print(f"{deck}/folie-{p:03d}.webp {im.width}x{im.height} {os.path.getsize(out) // 1024} KB")


if __name__ == "__main__":
    if "--deck" in sys.argv:   # one-off render for a chapter build: --deck NAME --pdf PATH --pages 1,5,9
        a = sys.argv; deck = a[a.index("--deck") + 1]; pdf = a[a.index("--pdf") + 1]
        pages = [int(x) for x in a[a.index("--pages") + 1].split(",")]
        render(deck, pdf, pages); sys.exit(0)
    only = sys.argv[1:]
    for deck, (pdf, pages) in DECKS.items():
        if not only or deck in only:
            render(deck, pdf, pages)
