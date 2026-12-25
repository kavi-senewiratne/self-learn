#!/usr/bin/env python3
"""Prüft die Kursseiten über http://localhost:8765 mit Playwright.

Aufruf:  python3 tools/pruefe.py [kapitel-01.html kapitel-02.html ...]
Ohne Argumente werden index.html und alle kapitel-*.html geprüft.
Prüft: Konsolenfehler, horizontaler Überlauf bei 1200 und 400 px, Labore reagieren auf Regler,
Quiz zählt richtig, Navigation, Video und Foliensatz laden (Screenshot nach belege/),
alle lokalen Bild-, Folien- und Linkpfade existieren.
"""
import os, re, sys, time, glob, html
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "http://localhost:8767/"
BELEGE = os.path.join(ROOT, "belege")
os.makedirs(BELEGE, exist_ok=True)
fails = []

def fail(page, msg):
    fails.append(f"{page}: {msg}"); print("  FEHLER", msg)

def ok(msg): print("  ok", msg)

def local_paths(page):
    """Alle lokalen Pfade (src/href/data-deck) aus der Datei, ohne http(s), #, mailto."""
    s = open(os.path.join(ROOT, page), encoding="utf-8").read()
    out = set()
    for m in re.finditer(r'(?:src|href|data-deck)="([^"]+)"', s):
        u = html.unescape(m.group(1))
        if re.match(r"^(https?:|mailto:|#|javascript:)", u): continue
        out.add(unquote(u.split("#")[0].split("?")[0]))
    return sorted(p for p in out if p)

def check_page(pw, page):
    print("==", page)
    for p in local_paths(page):
        if not os.path.exists(os.path.join(ROOT, p)): fail(page, f"Pfad fehlt: {p}")
    ok(f"{len(local_paths(page))} lokale Pfade geprüft")

    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 1200, "height": 900})
    pg = ctx.new_page()
    errs, failed = [], []
    # Nur die eigene Seite zählt: Meldungen aus dem Folien-iframe (Deck-Code von upstream) und aus YouTube werden ausgeblendet
    own = lambda url: url.startswith(BASE) and "/folien/" not in url
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and own(m.location.get("url", BASE)) else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("requestfailed", lambda r: failed.append(r.url) if r.frame == pg.main_frame else None)
    pg.on("response", lambda r: failed.append(f"{r.status} {r.url}") if r.status >= 400 and own(r.url) and r.frame == pg.main_frame else None)
    pg.goto(BASE + page, wait_until="load")
    pg.wait_for_timeout(1500)

    # Überlauf bei 1200 und 400 px
    for w in (1200, 400):
        pg.set_viewport_size({"width": w, "height": 900}); pg.wait_for_timeout(300)
        # alles aufklappen, damit auch verborgene Inhalte zählen
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)")
        pg.wait_for_timeout(200)
        sw, cw = pg.evaluate("() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]")
        if sw > cw:
            wide = pg.evaluate("""() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).slice(0,6).map(e => e.tagName + (e.id ? '#' + e.id : '') + '.' + e.className)""")
            fail(page, f"horizontaler Überlauf bei {w}px: scrollWidth {sw} > {cw}; {wide}")
        else: ok(f"kein Überlauf bei {w}px")
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = false)")
    pg.set_viewport_size({"width": 1200, "height": 900})

    # SVG-Texte müssen in ihrem Kasten und im SVG bleiben (Kavi 2026-12-24: „Manche Texte sind in Diagrammen außerhalb dem Rechteck“)
    pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)"); pg.wait_for_timeout(200)
    svg_bad = pg.evaluate("""() => {
      const out = [];
      document.querySelectorAll('svg').forEach(svg => {
        const sb = svg.getBoundingClientRect(); if (!sb.width) return;
        const rects = [...svg.querySelectorAll('rect')].map(r => r.getBoundingClientRect());
        svg.querySelectorAll('text').forEach(t => {
          const tb = t.getBoundingClientRect(); if (!tb.width) return;
          const txt = t.textContent.trim().slice(0, 40);
          if (tb.left < sb.left - 1 || tb.right > sb.right + 1 || tb.top < sb.top - 1 || tb.bottom > sb.bottom + 1) { out.push(txt + ' (außerhalb des SVG)'); return; }
          const cx = (tb.left + tb.right) / 2, cy = (tb.top + tb.bottom) / 2;
          const host = rects.filter(r => cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom).sort((a, b) => a.width * a.height - b.width * b.height)[0];
          if (host && (tb.left < host.left - 1 || tb.right > host.right + 1 || tb.top < host.top - 1 || tb.bottom > host.bottom + 1)) out.push(txt + ' (ragt aus dem Kasten)');
        });
      });
      return out;
    }""")
    if svg_bad: fail(page, f"SVG-Text passt nicht: {svg_bad[:8]}")
    else: ok("SVG-Texte bleiben in Kasten und Bild")
    pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = false)")

    is_chapter = page.startswith(("kapitel-", "teil2-lektion-", "zusatz"))
    if is_chapter:
        # Tiefenschalter
        pg.click("[data-depth='4']"); pg.wait_for_timeout(200)
        n_open = pg.evaluate("() => [...document.querySelectorAll('main details')].filter(d => d.open).length")
        n_all = pg.evaluate("() => document.querySelectorAll('main details').length")
        if n_open != n_all: fail(page, f"'Alles öffnen' öffnete {n_open} von {n_all}")
        else: ok(f"Tiefenschalter: {n_all} Aufklapper geöffnet")

        # Labore: jeder Regler/Knopf/Schalter muss die Anzeige ändern
        labs = pg.evaluate("() => [...document.querySelectorAll('.lab')].map(l => l.id)")
        for lab in labs:
            before = pg.evaluate(f"() => document.getElementById('{lab}').innerHTML")
            ctrls = pg.evaluate(f"() => [...document.querySelectorAll('#{lab} input, #{lab} button')].map(e => [e.id, e.type])")
            changed = 0
            for k, (cid, ctype) in enumerate(ctrls):
                if not cid: continue
                frac = 0.15 + 0.7 * ((k * 7) % 5) / 5   # pro Regler ein anderer Zielwert, damit zwei gleiche Komponenten nicht zusammenfallen
                snap = pg.evaluate(f"() => document.getElementById('{lab}').querySelector('svg')?.innerHTML + document.getElementById('{lab}').querySelector('.readout, p.en')?.textContent")
                if ctype == "range":
                    pg.evaluate(f"() => {{ const e = document.getElementById('{cid}'); const lo = +e.min, hi = +e.max, st = +e.step || 1; let v = lo + Math.round((hi - lo) * {frac} / st) * st; if (Math.abs(v - +e.value) < st / 2) v = v + st <= hi ? v + st : v - st; e.value = v; e.dispatchEvent(new Event('input', {{bubbles:true}})); }}")
                elif ctype == "checkbox":
                    pg.click(f"#{cid}")
                else:
                    pg.click(f"#{cid}")
                pg.wait_for_timeout(120)
                after = pg.evaluate(f"() => document.getElementById('{lab}').querySelector('svg')?.innerHTML + document.getElementById('{lab}').querySelector('.readout, p.en')?.textContent")
                if after != snap: changed += 1
                else:
                    # Zurücksetzen-Knöpfe im Grundzustand dürfen nichts ändern
                    if "reset" not in cid: fail(page, f"Labor {lab}: Steuerelement {cid} ändert nichts")
            ok(f"Labor {lab}: {changed}/{len(ctrls)} Steuerelemente wirken")
            # NaN-Anzeige?
            txt = pg.evaluate(f"() => document.getElementById('{lab}').textContent")
            if "NaN" in txt or "undefined" in txt: fail(page, f"Labor {lab} zeigt NaN/undefined")

        # Quiz: richtige Antworten anklicken, dann Zähler prüfen
        n = pg.evaluate("() => window.QUIZ.length")
        right = pg.evaluate("() => window.QUIZ.map(q => q.a)")
        for i, a in enumerate(right):
            pg.click(f"#q{i}o{a}")
        score = pg.text_content("#quiz-score")
        if score.startswith(f"{n} von {n} richtig"): ok(f"Quiz: {score}")
        else: fail(page, f"Quiz zählt falsch: {score!r}")
        why_hidden = pg.evaluate("() => [...document.querySelectorAll('#quiz .why')].filter(e => e.hidden).length")
        if why_hidden: fail(page, f"{why_hidden} Erklärungen bleiben verborgen")
        # Anzahl Fragen: 10 Szenario-Fragen + 5 Was-wäre-wenn-Fragen (2026-12-24, Auftrag Kavi)
        if n != 15: fail(page, f"Quiz hat {n} Fragen statt 15")
        whatif = pg.evaluate("() => window.QUIZ.map(q => /^Was wäre, wenn/.test(q.q))")
        n_whatif = sum(whatif)
        if n_whatif < 5: fail(page, f"Quiz hat nur {n_whatif} Was-wäre-wenn-Fragen statt 5")
        elif whatif[:10].count(True): fail(page, "Was-wäre-wenn-Fragen gehören ans Ende (Frage 11–15)")
        else: ok(f"Quiz: {n_whatif} Was-wäre-wenn-Fragen (11–15)")
        # Kein Längen- und kein Positionsmuster (2026-12-04: richtige Antwort war 18/20-mal die längste, Kap. 2 immer B)
        quiz = pg.evaluate("() => window.QUIZ.map(q => ({a: q.a, lens: q.opts.map(o => o.length)}))")
        longer = [i + 1 for i, q in enumerate(quiz) if q["lens"][q["a"]] > max(l for j, l in enumerate(q["lens"]) if j != q["a"]) + 4]
        if longer: fail(page, f"Richtige Antwort deutlich länger als alle falschen bei Frage {longer}")
        else: ok("Quiz: richtige Antwort nie deutlich länger als die falschen")
        pos = [sum(1 for q in quiz if q["a"] == k) for k in range(4)]
        if max(pos) > 5: fail(page, f"Richtige Antwort zu oft an derselben Stelle (A/B/C/D = {pos})")
        else: ok(f"Quiz: Positionen A/B/C/D = {pos}")

        # Gelernt-Checkbox speichert
        pg.check("#chapter-done"); pg.reload(); pg.wait_for_timeout(500)
        if not pg.is_checked("#chapter-done"): fail(page, "Gelernt-Haken überlebt Neuladen nicht")
        else: ok("Gelernt-Haken gespeichert")
        pg.uncheck("#chapter-done")

        # Video: Player im iframe ohne Fehlerkarte, oder Vorschaukarte bei gesperrtem Einbetten (Lektionen ohne Video überspringen)
        has_player = pg.locator("#player").count() > 0
        if not has_player: ok("kein Video auf dieser Seite")
        if has_player: pg.wait_for_selector("#player iframe, #player .player-card", timeout=5000)
        if has_player:
            pg.evaluate("() => document.querySelectorAll('details.overview').forEach(d => d.open = true)")   # Zeitmarken liegen in der Übersicht
            n_ov = pg.evaluate("() => document.querySelectorAll('.ov li').length")
            if n_ov < 10: fail(page, f"Vorlesung im Überblick hat nur {n_ov} Einträge")
            else: ok(f"Vorlesung im Überblick: {n_ov} Zeitmarken")
            bad_tab = pg.evaluate("() => [...document.querySelectorAll('a[href*=\"youtube.com/watch\"]')].filter(a => a.target !== 'mi-video' && !a.closest('.overview') ).map(a => a.href)")
            if bad_tab: fail(page, f"YouTube-Links ohne gemeinsamen Tab: {bad_tab[:3]}")
            fr, vid_ok, err_txt = None, False, ""
            if pg.locator("#player .player-card").count():
                href = pg.get_attribute("#player .player-card", "href")
                chip = pg.locator("a.chip[data-t]").nth(1)
                if "youtube.com/watch" in href and chip.get_attribute("target") == "mi-video" and "&t=" in chip.get_attribute("href"):
                    ok("Video-Karte (Einbetten vom Kanal gesperrt), Zeitmarken öffnen YouTube")
                else: fail(page, f"Video-Karte unvollständig: {href} / {chip.get_attribute('href')}")
                pg.locator("#video").screenshot(path=os.path.join(BELEGE, page.replace(".html", "") + "-video.png"))
            for _ in range(0 if pg.locator("#player .player-card").count() else 40):
                fr = next((f for f in pg.frames if "youtube-nocookie.com/embed" in f.url), None)
                if fr:
                    try:
                        txt = fr.evaluate("() => document.body.innerText") or ""
                        vid_ok = fr.evaluate("() => !!document.querySelector('.html5-video-player')") and ("Watch on" in txt or "subscribers" in txt)
                        err_txt = fr.evaluate("() => (document.querySelector('.ytp-error')||{}).innerText || ''") or ("unavailable" in txt.lower() and " ".join(txt.split())[:120])
                        if vid_ok or err_txt: break
                    except Exception: pass
                time.sleep(0.5)
            if not pg.locator("#player .player-card").count():
                if vid_ok and not err_txt: ok("Video-Player geladen, keine Fehlerkarte")
                else: fail(page, f"Video: player={vid_ok} fehler={err_txt!r}")
                # Zeitmarke springt
                chip = pg.locator("a.chip[data-t]").nth(1)
                t = chip.get_attribute("data-t"); chip.click(); pg.wait_for_timeout(300)
                src = pg.evaluate("() => document.querySelector('#player iframe').src")
                if f"start={t}" in src and "autoplay=1" in src: ok(f"Zeitmarke setzt start={t}")
                else: fail(page, f"Zeitmarke wirkt nicht: {src}")

        # Foliensatz: deck-stage im iframe, Pfeiltasten blättern
        deck = None
        has_deck = pg.locator(".deck").count() > 0
        if has_deck: pg.locator(".deck").scroll_into_view_if_needed(); pg.wait_for_timeout(500)
        for _ in range(40 if has_deck else 0):
            deck = next((f for f in pg.frames if "/folien/lectures/" in f.url), None)
            if deck and deck.evaluate("() => !!customElements.get('deck-stage') && !!document.querySelector('deck-stage')"): break
            time.sleep(0.5)
        if not has_deck: ok("kein Foliensatz auf dieser Seite")
        elif not deck: fail(page, "Folien-iframe nicht gefunden")
        else:
            pg.wait_for_timeout(2500)
            idx = lambda: deck.evaluate("() => { const d = document.querySelector('deck-stage'); return [d.index, d.length]; }")
            i0 = idx()
            box = pg.locator(".deck iframe").bounding_box()
            pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(500); i1 = idx()
            pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(500); i2 = idx()
            if i1[0] == i0[0] + 1 and i2[0] == i0[0]: ok(f"Folien: {i0[1]} Folien, Pfeiltasten blättern")
            else: fail(page, f"Folien: Pfeiltasten wirken nicht ({i0} -> {i1} -> {i2})")

        # Beleg-Screenshot: Video und Folien
        if has_player:
            pg.locator("#video").scroll_into_view_if_needed()
            pg.locator("#video").screenshot(path=os.path.join(BELEGE, page.replace(".html", "") + "-video.png"))
        if has_deck: pg.locator("#folien").screenshot(path=os.path.join(BELEGE, page.replace(".html", "") + "-folien.png"))

        # Navigation vor/zurück
        for a in pg.evaluate("() => [...document.querySelectorAll('nav a')].map(a => a.getAttribute('href'))"):
            if not os.path.exists(os.path.join(ROOT, a.split('#')[0])):
                if re.match(r"^(kapitel-\d\d|zusatz)\.html", a): print(f"  HINWEIS Navigationsziel noch nicht gebaut: {a}")
                else: fail(page, f"Navigationsziel fehlt: {a}")
        ok("Navigationsziele vorhanden")

        # Bilder wirklich geladen (naturalWidth > 0)
        broken = pg.evaluate("() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))")
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)"); pg.wait_for_timeout(1500)
        pg.evaluate("() => [...document.images].forEach(i => i.loading = 'eager')"); pg.wait_for_timeout(2500)
        broken = pg.evaluate("() => [...document.images].filter(i => i.naturalWidth === 0).map(i => i.getAttribute('src'))")
        if broken: fail(page, f"Bilder nicht geladen: {broken}")
        else: ok(f"{pg.evaluate('() => document.images.length')} Bilder geladen")
    else:
        # Startseite: alle Kapitel-Links erreichbar
        links = pg.evaluate("() => [...document.querySelectorAll('a.ch:not(.soon)')].map(a => a.getAttribute('href'))")
        for a in links:
            if not os.path.exists(os.path.join(ROOT, a)): fail(page, f"Kapitel-Link fehlt: {a}")
        ok(f"{len(links)} Kapitel-Links vorhanden")

    local_fail = [u for u in failed if own(u.split(" ")[-1])]
    if local_fail: fail(page, f"lokale Anfragen fehlgeschlagen: {local_fail[:5]}")
    real_errs = errs
    if real_errs: fail(page, f"Konsolenfehler: {real_errs[:5]}")
    else: ok("keine Konsolenfehler")
    b.close()

pages = sys.argv[1:] or ["index.html"] + sorted(os.path.basename(p) for pat in ("kapitel-*.html", "teil2-lektion-*.html", "zusatz*.html") for p in glob.glob(os.path.join(ROOT, pat)))
with sync_playwright() as pw:
    for p in pages: check_page(pw, p)
print()
if fails:
    print(f"{len(fails)} Fehler:"); [print(" -", f) for f in fails]; sys.exit(1)
print("Alles bestanden.")
