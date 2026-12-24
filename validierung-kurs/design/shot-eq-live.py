#!/usr/bin/env python3
"""Belege für die gebaute Variante A: alle .eq-Zeilen samt Umgebung, hell und dunkel, breit und 400 px."""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = """() => [...document.querySelectorAll('.eq')].map(e => { let c=e.closest('.note,.tile,.body'); const r=c.getBoundingClientRect();
  return {x:Math.max(0,r.left-6+scrollX), y:r.top-6+scrollY, width:r.width+12, height:r.height+12, k:(c.querySelector('b.h,h4,summary .ttl')||{}).textContent||'p'} })"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for scheme, w in (('light', 1180), ('dark', 1180), ('light', 400)):
        pg = b.new_page(viewport={'width': w, 'height': 900}, color_scheme=scheme)
        for page in ('teil2-lektion-01', 'teil2-lektion-02'):
            pg.goto(f'file://{root}/{page}.html'); pg.wait_for_timeout(500)
            pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true); document.querySelectorAll('img').forEach(i=>i.loading='eager')")
            pg.wait_for_function("[...document.images].every(i=>i.complete)"); pg.wait_for_timeout(300)
            seen = set()
            for i, box in enumerate(pg.evaluate(JS)):
                key = (round(box['y'])); 
                if key in seen: continue
                seen.add(key); box.pop('k')
                pg.screenshot(path=str(root / 'design' / 'shots' / f'eq-{page[-2:]}-{scheme}-{w}-{i:02d}.png'), clip=box, full_page=True)
            print(scheme, w, page, len(seen), 'Kästen')
        pg.close()
    b.close()
