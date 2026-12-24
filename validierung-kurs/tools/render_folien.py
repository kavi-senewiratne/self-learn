#!/usr/bin/env python3
"""Rendert ausgewählte Folien der lokalen Decks (folien/lectures/…) als WebP nach bilder/folien/<kapitel>/.

Aufruf:  python3 tools/render_folien.py            (alle Kapitel aus AUSWAHL)
         python3 tools/render_folien.py 01 14 19   (nur Kapitel 01, nur Folien 14 und 19; Nummern müssen nicht in der Auswahl stehen)
Braucht den laufenden Server (./start.sh), weil die Decks React von unpkg laden.
Jede Folie wird im Endzustand ihrer Builds aufgenommen (ArrowRight so oft wie data-builds).
Auswahl und Bildunterschriften stehen in tools/folien_auswahl.py (eine Quelle für Render und Build).
"""
import os, sys, io, time
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from folien_auswahl import DECKS  # noqa: E402

BASE = "http://localhost:8765/folien/lectures/"
W, H = 1920, 1080
OUT_W = 1280          # Breite der gespeicherten Bilder
QUALITY = 82          # WebP

def render(kapitel, only=None):
    deck = DECKS[kapitel]
    out_dir = os.path.join(ROOT, "bilder", "folien", f"kapitel-{kapitel}")
    os.makedirs(out_dir, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        pg.goto(BASE + deck["dir"] + "/index.html", wait_until="load")
        pg.wait_for_function("() => customElements.get('deck-stage') && document.querySelector('deck-stage') && document.querySelector('deck-stage').length > 0", timeout=30000)
        pg.wait_for_timeout(2500)
        # Präsentationsmodus: versteckt die Thumbnail-Leiste und den Zähler
        pg.evaluate("() => window.postMessage({__omelette_presenting: true}, '*')")
        pg.keyboard.press("p"); pg.wait_for_timeout(800)
        numbers = sorted(only) if only else list(deck["slides"])   # explizite Nummern gehen auch ohne Eintrag in der Auswahl
        for n in numbers:
            idx = n - 1
            pg.evaluate(f"() => document.querySelector('deck-stage').goTo({idx})")
            pg.wait_for_timeout(500)
            builds = pg.evaluate(f"() => +(document.querySelector('deck-stage').querySelectorAll('section')[{idx}].dataset.builds || 0)")
            for _ in range(builds):
                pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(250)
            cur = pg.evaluate("() => document.querySelector('deck-stage').index")
            if cur != idx:
                print(f"  WARNUNG Folie {n}: nach {builds} Builds auf Folie {cur + 1}, zurück")
                pg.evaluate(f"() => document.querySelector('deck-stage').goTo({idx})"); pg.wait_for_timeout(500)
            pg.wait_for_timeout(1200)   # Animationen (data-enter) ausklingen lassen
            png = pg.screenshot(type="png")
            im = Image.open(io.BytesIO(png)).convert("RGB")
            im = im.resize((OUT_W, OUT_W * H // W), Image.LANCZOS)
            path = os.path.join(out_dir, f"folie-{n:03d}.webp")
            im.save(path, "WEBP", quality=QUALITY, method=6)
            print(f"  Folie {n:3d} ({builds} Builds) -> {os.path.relpath(path, ROOT)} {os.path.getsize(path)//1024} KB")
        b.close()

if __name__ == "__main__":
    args = sys.argv[1:]
    kapitel = [args[0]] if args else list(DECKS)
    only = {int(a) for a in args[1:]} if len(args) > 1 else None
    for k in kapitel:
        print(f"== Kapitel {k}: {DECKS[k]['dir']}")
        render(k, only)
