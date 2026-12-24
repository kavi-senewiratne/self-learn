#!/usr/bin/env python3
"""Screenshots der Mockups A/B/C: die drei Rechnungs-Kästen (Lektion 1 „Die Rechnung dahinter“, Lektion 2 „Nachgerechnet“ und „Der Satz“), helles Thema."""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent
JS_NOTE = """(t) => { const h=[...document.querySelectorAll('.note b.h')].find(e=>e.textContent.startsWith(t)); const r=h.closest('.note').getBoundingClientRect();
  return {x:r.left-8+scrollX, y:r.top-8+scrollY, width:r.width+16, height:r.height+16} }"""
JS_NACH = """() => { const b=[...document.querySelectorAll('p > b')].find(e=>e.textContent.startsWith('Nachgerechnet')); let el=b.closest('p'); const r1=el.getBoundingClientRect(); let last=el;
  while(last.nextElementSibling && !last.nextElementSibling.matches('details,figure,h3,h4,.cols')) last=last.nextElementSibling;
  const r2=last.getBoundingClientRect(); return {x:r1.left-8+scrollX, y:r1.top-8+scrollY, width:r1.width+16, height:r2.bottom-r1.top+16} }"""
def settle(pg):
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true); document.querySelectorAll('img').forEach(i=>i.loading='eager')")
    pg.wait_for_function("[...document.images].every(i=>i.complete)"); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1180, 'height': 900}, color_scheme='light')
    for k in 'abc':
        pg.goto(f'file://{root}/mockup-rechnung-{k}.html'); pg.wait_for_timeout(800)
        settle(pg)
        pg.screenshot(path=str(root / 'shots' / f'rechnung-{k}-1.png'), clip=pg.evaluate(JS_NOTE, 'Die Rechnung'), full_page=True)
        pg.goto(f'file://{root}/mockup-rechnung2-{k}.html'); pg.wait_for_timeout(800)
        settle(pg)
        pg.screenshot(path=str(root / 'shots' / f'rechnung-{k}-2.png'), clip=pg.evaluate(JS_NACH), full_page=True)
        pg.screenshot(path=str(root / 'shots' / f'rechnung-{k}-3.png'), clip=pg.evaluate(JS_NOTE, 'Der Satz'), full_page=True)
        print('shot', k)
    b.close()
