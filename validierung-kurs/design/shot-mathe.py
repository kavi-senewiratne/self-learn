#!/usr/bin/env python3
"""Screenshots der Mockups A/B/C: Kachelzeile „Problem 1 / Problem 2 / Warum eine Teilmenge“ samt Absatz davor, helles Thema."""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1180, 'height': 900}, color_scheme='light')
    for k in 'abc':
        pg.goto(f'file://{root}/mockup-mathe-{k}.html'); pg.wait_for_timeout(1200)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        box = pg.evaluate("""() => { const h=[...document.querySelectorAll('.tile h4')].find(e=>e.textContent.startsWith('Problem 1'));
            const cols=h.closest('.cols'); let top=cols; for(let i=0;i<2;i++) if(top.previousElementSibling) top=top.previousElementSibling;
            const r1=top.getBoundingClientRect(), r2=cols.getBoundingClientRect();
            return {x:r1.left-8+scrollX, y:r1.top-8+scrollY, width:r2.right-r1.left+16, height:r2.bottom-r1.top+16} }""")
        pg.screenshot(path=str(root / 'shots' / f'mathe-{k}.png'), clip=box, full_page=True); print('shot', k, box)
    b.close()
