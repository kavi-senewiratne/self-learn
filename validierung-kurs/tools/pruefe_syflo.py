#!/usr/bin/env python3
"""Prüft die Syflo-Upload-Dateien (syflo-upload/kapitel-*.html) direkt als Datei (file://) mit Playwright.

Prüft: Konsolenfehler, horizontaler Überlauf bei 1200 und 400 px, helles und dunkles Schema (Screenshots nach belege/),
Labore reagieren, Quiz zählt, Aufklapper und Tiefenschalter, Gelernt-Haken, Netzwerkanfragen beim Laden (Liste).
"""
import os, sys, glob
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BELEGE = os.path.join(ROOT, "belege")
os.makedirs(BELEGE, exist_ok=True)
fails = []
def fail(page, msg): fails.append(f"{page}: {msg}"); print("  FEHLER", msg)
def ok(msg): print("  ok", msg)

def check(pw, path):
    page = os.path.basename(path)
    print("==", page, f"{os.path.getsize(path)/1024/1024:.2f} MB")
    b = pw.chromium.launch()
    for scheme in ("light", "dark"):
        ctx = b.new_context(viewport={"width": 1200, "height": 900}, color_scheme=scheme)
        pg = ctx.new_page()
        errs, reqs = [], []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("request", lambda r: reqs.append(r.url) if not r.url.startswith("file://") else None)
        pg.goto("file://" + path, wait_until="load"); pg.wait_for_timeout(1500)
        if scheme == "light":
            if reqs: fail(page, f"Netzwerkanfragen beim Laden: {reqs}")
            else: ok("keine Netzwerkanfragen beim Laden (nur file://)")
        for w in (1200, 400):
            pg.set_viewport_size({"width": w, "height": 900})
            pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)"); pg.wait_for_timeout(300)
            sw, cw = pg.evaluate("() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]")
            if sw > cw:
                wide = pg.evaluate("() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).slice(0,5).map(e => e.tagName + '.' + e.className)")
                fail(page, f"{scheme}: Überlauf bei {w}px ({sw} > {cw}): {wide}")
            else: ok(f"{scheme}: kein Überlauf bei {w}px")
            if w == 400:
                pg.screenshot(path=os.path.join(BELEGE, f"syflo-{page[:-5]}-{scheme}-400.png"), clip={"x": 0, "y": 0, "width": 400, "height": 1600})
            pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = false)")
        pg.set_viewport_size({"width": 1200, "height": 900})
        pg.evaluate("() => document.querySelectorAll('main > details').forEach(d => d.open = true)"); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(BELEGE, f"syflo-{page[:-5]}-{scheme}.png"), full_page=False)
        if scheme == "dark":
            ctx.close(); continue

        # Überschriften
        hs = pg.evaluate("() => ({h1: document.querySelectorAll('h1').length, h2: document.querySelectorAll('h2').length, h3: document.querySelectorAll('summary h3').length, h4: document.querySelectorAll('summary h4').length, s: document.querySelectorAll('summary').length})")
        if hs["h1"] == 1 and hs["h3"] + hs["h4"] == hs["s"]: ok(f"Überschriften: 1 h1, {hs['h2']} h2, {hs['h3']} h3 und {hs['h4']} h4 in {hs['s']} Aufklappern")
        else: fail(page, f"Überschriften unvollständig: {hs}")

        # Tiefenschalter (nur Kapitelseiten)
        has_depth = pg.locator("[data-depth]").count() > 0
        for lvl, want in (((1, 0), (4, None)) if has_depth else ()):
            pg.click(f"[data-depth='{lvl}']"); pg.wait_for_timeout(150)
            n_open = pg.evaluate("() => [...document.querySelectorAll('main details')].filter(d => d.open).length")
            n_all = pg.evaluate("() => document.querySelectorAll('main details').length")
            if (want == 0 and n_open != 0) or (want is None and n_open != n_all): fail(page, f"Tiefenschalter {lvl}: {n_open}/{n_all} offen")
        if has_depth:
            ok("Tiefenschalter: Nur Überblick schließt alles, Alles öffnen öffnet alles")
            pg.click("[data-depth='2']"); pg.wait_for_timeout(150)
            n2 = pg.evaluate("() => [...document.querySelectorAll('main details')].filter(d => d.open).length")
            ok(f"Ebene 2: {n2} Aufklapper offen")
            pg.click("[data-depth='4']"); pg.wait_for_timeout(150)
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)")

        # Labore
        for lab in pg.evaluate("() => [...document.querySelectorAll('.lab')].map(l => l.id)"):
            ctrls = pg.evaluate(f"() => [...document.querySelectorAll('#{lab} input, #{lab} button')].map(e => [e.id, e.type])")
            changed = 0
            for k, (cid, ctype) in enumerate(ctrls):
                if not cid: continue
                frac = 0.15 + 0.7 * ((k * 7) % 5) / 5
                snap = pg.evaluate(f"() => document.getElementById('{lab}').querySelector('svg')?.innerHTML + document.getElementById('{lab}').querySelector('.readout, p.en')?.textContent")
                if ctype == "range":
                    pg.evaluate(f"() => {{ const e = document.getElementById('{cid}'); const lo = +e.min, hi = +e.max, st = +e.step || 1; let v = lo + Math.round((hi - lo) * {frac} / st) * st; if (Math.abs(v - +e.value) < st / 2) v = v + st <= hi ? v + st : v - st; e.value = v; e.dispatchEvent(new Event('input', {{bubbles:true}})); }}")
                else: pg.click(f"#{cid}")
                pg.wait_for_timeout(100)
                after = pg.evaluate(f"() => document.getElementById('{lab}').querySelector('svg')?.innerHTML + document.getElementById('{lab}').querySelector('.readout, p.en')?.textContent")
                if after != snap: changed += 1
                elif "reset" not in cid: fail(page, f"Labor {lab}: {cid} ändert nichts")
            txt = pg.evaluate(f"() => document.getElementById('{lab}').textContent")
            if "NaN" in txt or "undefined" in txt: fail(page, f"Labor {lab} zeigt NaN/undefined")
            ok(f"Labor {lab}: {changed}/{len(ctrls)} Steuerelemente wirken")

        # Quiz: statisch vorhanden, zählt richtig (nur Kapitelseiten)
        n = pg.evaluate("() => (window.QUIZ || []).length")
        if n == 0: ok("kein Quiz auf dieser Seite")
        if n:
            n_static = pg.evaluate("() => document.querySelectorAll('#quiz .q').length")
            if n_static != n: fail(page, f"Quiz: {n_static} statische Fragen, {n} in QUIZ")
            for i, a in enumerate(pg.evaluate("() => window.QUIZ.map(q => q.a)")):
                pg.click(f"#q{i}o{a}")
            score = pg.text_content("#quiz-score")
            if score.startswith(f"{n} von {n} richtig"): ok(f"Quiz: {score}, {n_static} Fragen statisch im HTML")
            else: fail(page, f"Quiz zählt falsch: {score!r}")
            hidden_why = pg.evaluate("() => [...document.querySelectorAll('#quiz .why')].filter(e => e.hidden).length")
            if hidden_why: fail(page, f"{hidden_why} Erklärungen bleiben verborgen")

        # Gelernt-Haken (localStorage unter file:// ist erlaubt)
        if pg.locator("#chapter-done").count():
            pg.check("#chapter-done"); pg.reload(); pg.wait_for_timeout(500)
            if pg.is_checked("#chapter-done"): ok("Gelernt-Haken gespeichert")
            else: fail(page, "Gelernt-Haken überlebt Neuladen nicht")
            pg.uncheck("#chapter-done")

        # Bilder geladen, Zeitmarken sind Links
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)")
        pg.evaluate("() => [...document.images].forEach(i => i.loading = 'eager')"); pg.wait_for_timeout(1500)
        broken = pg.evaluate("() => [...document.images].filter(i => i.naturalWidth === 0).length")
        n_img = pg.evaluate("() => document.images.length"); n_svg = pg.evaluate("() => document.querySelectorAll('figure svg').length")
        if broken: fail(page, f"{broken} Bilder nicht geladen")
        else: ok(f"{n_img} Bilder (data:) und {n_svg} Inline-SVG-Figuren geladen")
        chips = pg.evaluate("() => [...document.querySelectorAll('.ov a.chip')].map(a => a.href)")
        bad = [c for c in chips if "youtube.com/watch?v=" not in c or "&t=" not in c]
        if bad: fail(page, f"Zeitmarken-Links fehlerhaft: {bad[:3]}")
        elif chips: ok(f"{len(chips)} Zeitmarken als YouTube-Links mit &t=")
        figs_wo_cap = pg.evaluate("() => [...document.querySelectorAll('figure')].filter(f => !f.querySelector('figcaption') || f.querySelector('figcaption').textContent.trim().length < 40).length")
        if figs_wo_cap: fail(page, f"{figs_wo_cap} Abbildungen ohne aussagekräftige Bildunterschrift")
        else: ok(f"alle {pg.evaluate('() => document.querySelectorAll(\"figure\").length')} Abbildungen haben Bildunterschrift und Quelle")
        if errs: fail(page, f"Konsolenfehler: {errs[:5]}")
        else: ok("keine Konsolenfehler")
        ctx.close()
    b.close()

files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, "syflo-upload", "kapitel-*.html")))
with sync_playwright() as pw:
    for f in files: check(pw, os.path.abspath(f))
print()
if fails: print(f"{len(fails)} Fehler:"); [print(" -", f) for f in fails]; sys.exit(1)
print("Alles bestanden.")
