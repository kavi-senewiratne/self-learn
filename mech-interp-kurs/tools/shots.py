#!/usr/bin/env python3
"""Screenshot every lab and every SVG/figure of a page into belege/<page>-<n>.png so the builder can LOOK at them.
    ~/.venvs/kurs/bin/python tools/shots.py kapitel-02.html
"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "http://localhost:8767/"
page = sys.argv[1]; stem = page.replace(".html", "")
out = os.path.join(ROOT, "belege"); os.makedirs(out, exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(); pg = br.new_page(viewport={"width": 1200, "height": 900})
    pg.goto(BASE + page); pg.wait_for_timeout(600)
    pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)"); pg.wait_for_timeout(300)
    n = 0
    for loc in pg.locator(".lab, figure, svg[role=img]").all():
        try:
            if loc.evaluate("e => e.closest('.lab, figure') !== e && e.closest('.lab, figure') !== null"): continue  # svg inside a lab/figure: parent is shot
            loc.scroll_into_view_if_needed(); pg.wait_for_timeout(150)
            n += 1; loc.screenshot(path=os.path.join(out, f"{stem}-{n:02d}.png"))
        except Exception as e: print("skip", e)
    br.close()
print(f"{n} Bilder in belege/{stem}-NN.png")
