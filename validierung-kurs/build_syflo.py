#!/usr/bin/env python3
"""build_syflo.py – baut aus den Kursseiten je EINE eigenständige Datei für Syflo.

Ziele (Argumente): kapitel-01, kapitel-02 (Teil I), teil2-lektion-01, teil2-lektion-02 (Teil II), uebersicht (index.html).
Ohne Argumente werden alle gebaut. Ausgabe in ./syflo-upload/: kapitel-NN.html, teil2-lektion-NN.html, 00-uebersicht.html.
Wiederholbar: gleiche Quellen (HTML, course.css, course.js, bilder/, tools/folien_auswahl.py) -> byte-gleiche Ausgabe.

Was passiert:
- CSS und JS inline, keine externe Schrift, keine relativen Pfade, kein iframe, kein Player.
- Aufklapp-Titel werden echte Überschriften (h3 für Ebene 1, h4 darunter), damit Syflo gliedern kann.
- Bilder als data:-URI, Buchfiguren als Inline-SVG (große Punktwolken als WebP), Folien als WebP an passender Stelle.
- Quizfragen stehen statisch im HTML (der Chat liest keine Skripte); course.js bindet sich daran.
- Navigation zu anderen Seiten wird Text; Sprungmarken innerhalb der Seite bleiben.
"""
import base64, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "syflo-upload")
sys.path.insert(0, os.path.join(ROOT, "tools"))
from folien_auswahl import DECKS  # noqa: E402
from mathe import unmark_math, mark_math_fix  # noqa: E402  (inline maths: plain text while anchoring, spans at the end)

SVG_INLINE_MAX = 200 * 1024   # größere SVGs (Punktwolken) kommen als WebP aus bilder/buch/<name>.webp

MIME = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "svg": "image/svg+xml"}


def rep(s, old, new, count=1):
    n = s.count(old)
    assert n == count, f"expected {count}×, found {n}: {old[:90]!r}"
    return s.replace(old, new)


def data_uri(path):
    ext = path.rsplit(".", 1)[-1].lower()
    with open(path, "rb") as f:
        return f"data:{MIME[ext]};base64," + base64.b64encode(f.read()).decode("ascii")


# ---------------------------------------------------------------- SVG inline
def inline_svg(path, prefix, alt, style):
    """pdftocairo-SVG als Inline-SVG; alle ids bekommen ein Präfix, sonst kollidieren die Glyph-Definitionen der Figuren."""
    s = open(path, encoding="utf-8").read()
    s = re.sub(r"^<\?xml[^>]*\?>\s*", "", s)
    ids = set(re.findall(r'\bid="([^"]+)"', s))
    for i in sorted(ids, key=len, reverse=True):
        s = s.replace(f'id="{i}"', f'id="{prefix}-{i}"')
        s = s.replace(f'href="#{i}"', f'href="#{prefix}-{i}"')
        s = s.replace(f'url(#{i})', f'url(#{prefix}-{i})')
    s = s.replace("<svg ", f'<svg role="img" aria-label="{alt}" style="{style}" ', 1)
    return s


# ---------------------------------------------------------------- Folien
def slide_figure(kapitel, n):
    deck = DECKS[kapitel]
    info = deck["slides"][n]
    path = os.path.join(ROOT, "bilder", "folien", f"kapitel-{kapitel}", f"folie-{n:03d}.webp")
    credit = f"; Bild: {info['credit']}" if info.get("credit") else ""
    lecture = deck["title"].split(" ")[1]   # „01“ bzw. „02/03“
    return (f'<figure class="slide"><img src="{data_uri(path)}" alt="Folie {n}: {info["cap"]}" loading="lazy">'
            f'<figcaption><b>Folie {n}</b>: {info["cap"]} <span class="src">Quelle: Lecture {lecture} (S. Katz){credit}.</span></figcaption></figure>')


def after_figure(s, src_name, add):
    """Fügt `add` direkt hinter der <figure>, deren <img> `src_name` enthält, ein."""
    i = s.index(src_name)
    start = s.rindex("<figure", 0, i)
    end = s.index("</figure>", i) + len("</figure>")
    assert s.count(src_name) == 1, src_name
    return s[:end] + "\n" + add + s[end:]


def after(s, anchor, add):
    return rep(s, anchor, anchor + "\n" + add)


def before(s, anchor, add):
    return rep(s, anchor, add + "\n" + anchor)


# ---------------------------------------------------------------- CSS / JS
def build_css():
    css = open(os.path.join(ROOT, "course.css"), encoding="utf-8").read()
    # Player, Deck, Vorschaukarte: gibt es in der Syflo-Fassung nicht
    css = re.sub(r"/\* Eingebettetes Video.*?(?=/\* Abbildungen aus Folien)", "", css, flags=re.S)
    css = re.sub(r"/\* Eingebetteter Foliensatz.*?\.deck\.live iframe\{[^}]*\}\n", "", css, flags=re.S)
    assert "#player" not in css and ".deck" not in css, "player/deck CSS not removed"
    css += """
/* Syflo-Fassung: Aufklapp-Titel sind echte Überschriften, sehen aber aus wie bisher */
summary h3,summary h4{font:inherit;margin:0;display:inline;text-wrap:inherit}
/* Folienbilder: dunkle Folie auf dunklem Grund, Buchfiguren bleiben weißes Papier */
figure.slide{border:1px solid var(--line);border-radius:8px;padding:10px;background:var(--surface)}
figure.slide img{display:block;width:100%;max-width:760px;height:auto;margin:0 auto;border-radius:4px;background:#040404}
figure.book svg{display:block;width:100%;height:auto;margin:0 auto;background:#ffffff;padding:6px;border-radius:4px;box-sizing:border-box}
"""
    return css


def build_js():
    js = open(os.path.join(ROOT, "course.js"), encoding="utf-8").read()
    start = js.index("  /* --- Video:")
    end = js.rindex("})();")
    js = js[:start] + js[end:]
    assert "youtube" not in js.lower() and "data-deck" not in js and "#player" not in js, "video/deck JS not removed"
    return js


def quiz_static(html):
    """window.QUIZ aus dem Seiten-Skript lesen (per node) und die Fragen als statisches HTML liefern."""
    m = re.search(r"<script>\nwindow\.QUIZ = (\[.*?\]);\n</script>", html, re.S)
    assert m, "QUIZ block not found"
    quiz = json.loads(subprocess.run(["node", "-e", "const QUIZ=" + m.group(1) + "; process.stdout.write(JSON.stringify(QUIZ))"],
                                     capture_output=True, text=True, check=True).stdout)
    esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    out = []
    for i, item in enumerate(quiz):
        opts = "".join(f'<button type="button" id="q{i}o{j}">{esc(o)}</button>' for j, o in enumerate(item["opts"]))
        # Erklärung steht sichtbar im Markup-Text (hidden), damit der Chat sie lesen kann; das Skript blendet sie nach der Antwort ein.
        out.append(f'<div class="q"><p><b>{i + 1}.</b> {esc(item["q"])}</p><div class="opts">{opts}</div><p class="why" hidden>{esc(item["why"])}</p></div>')
    return "\n      ".join(out), len(quiz)


# ---------------------------------------------------------------- Überschriften in <summary>
def headings_in_summaries(html):
    """<summary><span class="ttl">Titel<span class="oneline">…</span></span>… -> h3 (Ebene 1) / h4 (tiefer).
    Ebene = Zahl der umschließenden <details>. Gilt überall auf der Seite (Inhalte, Übersicht, Robotik, Übungen)."""
    out, pos, depth = [], 0, 0
    tok = re.compile(r"<details\b|</details>|<summary><span class=\"ttl\">(.*?)</span>", re.S)
    for m in tok.finditer(html):
        out.append(html[pos:m.start()])
        if m.group(0) == "</details>":
            depth -= 1; out.append(m.group(0))
        elif m.group(0).startswith("<details"):
            depth += 1; out.append(m.group(0))
        else:
            inner = m.group(1)
            tag = "h3" if depth <= 1 else "h4"
            if '<span class="oneline">' in inner:
                title, rest = inner.split('<span class="oneline">', 1)
                new = f'<summary><span class="ttl"><{tag}>{title}</{tag}><span class="oneline">{rest}</span>'
            else:
                new = f'<summary><span class="ttl"><{tag}>{inner}</{tag}></span>'
            out.append(new)
        pos = m.end()
    out.append(html[pos:])
    assert depth == 0, f"unbalanced details: {depth}"
    return "".join(out)


# ---------------------------------------------------------------- Bilder
def embed_images(html):
    def sub(m):
        src = m.group(2)
        path = os.path.join(ROOT, src)
        ext = src.rsplit(".", 1)[-1].lower()
        attrs = m.group(1) + m.group(3)
        alt = re.search(r'alt="([^"]*)"', attrs)
        alt = alt.group(1) if alt else ""
        style = re.search(r'style="([^"]*)"', attrs)
        style = style.group(1) if style else ""
        if ext == "svg" and os.path.getsize(path) <= SVG_INLINE_MAX:
            prefix = re.sub(r"[^a-z0-9]", "-", os.path.basename(src)[:-4].lower())
            return inline_svg(path, prefix, alt, style)
        if ext == "svg":
            webp = path[:-4] + ".webp"
            assert os.path.exists(webp), f"große SVG ohne WebP-Quelle: {src}"
            path = webp
        return f"<img{m.group(1)}src=\"{data_uri(path)}\"{m.group(3)}>"
    html, n = re.subn(r'<img([^>]*?)src="(bilder/[^"]+)"([^>]*)>', sub, html)
    assert "bilder/" not in html, "relative image path left"
    return html, n


def unlink_pages(s):
    """Links auf Nachbarseiten im Fließtext (Kapitel, Lektionen, Zusatz, Startseite) werden Text: Syflo kennt keine Nachbardateien."""
    return re.sub(r'<a href="(?:kapitel-\d\d|teil2-lektion-\d\d|zusatz|index)\.html(?:#[^"]*)?">(.*?)</a>', r"\1", s, flags=re.S)


# ---------------------------------------------------------------- Kapitel
CHAPTERS = {1: "Einführung in die Validierung", 2: "Systemmodellierung", 3: "Eigenschaften spezifizieren",
            4: "Falsifikation durch Optimierung", 5: "Falsifikation durch Planung", 6: "Fehlerverteilung",
            7: "Fehlerwahrscheinlichkeit schätzen", 8: "Erreichbarkeit, linear", 9: "Erreichbarkeit, nichtlinear",
            10: "Erreichbarkeit, diskret", 11: "Erklärbarkeit", 12: "Laufzeitüberwachung"}


def build(kapitel):
    """kapitel = "01" … "12" oder "zusatz" (zusatz.html, Abschluss von Teil I, ohne Video und Folien)."""
    zusatz = kapitel == "zusatz"
    name = "zusatz" if zusatz else f"kapitel-{kapitel}"
    src = os.path.join(ROOT, f"{name}.html")
    s = open(src, encoding="utf-8").read()
    s = unmark_math(s)
    if zusatz:
        other = ("Zurück: Kapitel 12 · Laufzeitüberwachung. ", "Weiter mit Teil II · Lektion 1 · Sicherheit als Nebenbedingung.")
        eyebrow = "Zusatz zu Teil I · Syflo-Fassung, eine Datei pro Kapitel"
    else:
        k = int(kapitel)
        other = ("" if k == 1 else f"Zurück: Kapitel {k - 1} · {CHAPTERS[k - 1]}. ",
                 f"Weiter mit Kapitel {k + 1} · {CHAPTERS[k + 1]}." if k < 12 else "Weiter mit dem Zusatz · Was dem Buch für Robotik fehlt.")
        eyebrow = f"Kapitel {k} von 12 · Syflo-Fassung, eine Datei pro Kapitel"

    # Kopf: Google Fonts raus, CSS inline
    s = rep(s, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap">\n', "")
    s = rep(s, '<link rel="stylesheet" href="course.css">', "<style>\n" + build_css() + "</style>")
    s = rep(s, '<script src="course.js"></script>', "<script>\n" + build_js() + "</script>")

    # Navigation: Text statt Links
    s = re.sub(r'  <nav class="topnav" aria-label="Kursnavigation">.*?</nav>\n',
               f'  <p class="eyebrow">{eyebrow}</p>\n', s, count=1, flags=re.S)
    s = re.sub(r'  <nav class="topnav" aria-label="Weiter">.*?</nav>\n',
               f'  <p class="en">{other[0]}{other[1]}</p>\n', s, count=1, flags=re.S)
    assert '<nav class="topnav"' not in s
    s = s.replace('<a href="#folien">Folien</a>', "", 1)
    s = s.replace(" Alle Links stehen auf der Startseite.</footer>", "</footer>", 1)

    # Video: kein Player, Zeitmarken bleiben Links
    s = re.sub(r'    <div id="player" data-video="[^"]+"></div>\n', "", s, count=1)
    s = s.replace(" Alle YouTube-Links des Kurses nutzen denselben Browser-Tab. Stell ihn einmal neben die Kursseite.", "", 1)
    s = s.replace("Ein Klick springt im Player an die Stelle.", "Ein Klick öffnet YouTube an der Stelle.")
    assert 'id="player"' not in s

    # Foliensatz-Abschnitt (iframe) raus, dafür Folien im Text
    s = re.sub(r'\n  <section id="folien" class="stack">.*?</section>\n', "\n", s, count=1, flags=re.S)
    assert "data-deck" not in s and "folien/lectures" not in s

    # Kapitel 1 und 2: Folien aus der Auswahl an feste Stellen setzen. Ab Kapitel 3 stehen die Folien schon
    # als <figure class="slide"> mit relativem Bildpfad in der Seite (wie in Teil II) und werden unten eingebettet.
    if kapitel in ("01", "02"):
        s = place_slides(kapitel, s)

    # Überschriften, Bilder, Quiz
    s = unlink_pages(s)
    s = headings_in_summaries(s)
    s, n_img = embed_images(s)
    quiz_html, n_quiz = quiz_static(s)
    s = rep(s, '<div id="quiz" class="stack"></div>', f'<div id="quiz" class="stack">\n      {quiz_html}\n    </div>')

    # Fußzeile: Lizenzhinweis
    s = s.replace("</footer>", " Buchfiguren: <i>Algorithms for Validation</i> (Kochenderfer, Katz, Corso, Moss), Figurensammlung <i>validation-figures</i> unter MIT-Lizenz. Folien: Sydney Katz, AA228V/CS238V, Stanford, lokale Kopie nur für den privaten Gebrauch.</footer>", 1)

    # Nichts Relatives, nichts Externes außer Links
    assert "<iframe" not in s and 'src="course' not in s and "href=\"course" not in s
    bad = [u for u in re.findall(r'(?:src|href)="([^"#][^"]*)"', s) if not u.startswith(("http://", "https://", "data:", "#"))]
    assert not bad, f"relative Pfade übrig: {bad[:5]}"

    os.makedirs(OUT, exist_ok=True)
    s = mark_math_fix(s)
    out = os.path.join(OUT, f"{name}.html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    print(f"{name}.html: {os.path.getsize(out) / 1024 / 1024:.2f} MB, {n_img} Bilder, {n_quiz} Quizfragen, "
          f"{s.count('<figure class=\"slide\">')} Folien, {s.count('<figure class=\"book\">')} Buchfiguren")


def place_slides(k, s):
    S = lambda n: slide_figure(k, n)
    if k == "01":
        s = after(s, '<div class="tile"><h4>Unvollkommene Optimierung</h4><p class="neq">gefundene Lösung ≠ beste Lösung</p><p>Ziel und Modell stimmen, aber das Verfahren findet die Lösung nicht. Beispiel: spärliche Belohnungen, die der Agent beim Erkunden nie entdeckt.</p></div>\n        </div>', S(35))
        s = after(s, '<p>Zum Weiterlesen empfiehlt die Vorlesung Brian Christian, <i>The Alignment Problem</i>, und zu LTCM das Buch <i>When Genius Failed</i>.</p>', S(43))
        s = after_figure(s, "bilder/kapitel-01/code-rollout.png", S(81) + "\n" + S(84))
        s = after(s, '<p>Das Zeichen □ heißt „immer“ <span class="en">(always)</span>. Kapitel 3 behandelt diese Sprachen ausführlich. Hier reicht: Die Formel macht aus einer vagen Anforderung etwas, das ein Algorithmus prüfen kann.</p>', S(88))
        s = after(s, '<div class="tile"><h4>Laufzeitabsicherung</h4><p>Im Betrieb prüfen, ob die Annahmen noch gelten, und sonst warnen oder übergeben. Kapitel 12.</p></div>\n        </div>', S(18) + "\n" + S(91))
        s = after(s, '<li>Wahrscheinlichkeitsverteilungen statt Mengen fortzuschreiben behandelt das Buch nur für diskrete Systeme (Kapitel 10). Als Ausweg kann man eine Menge wählen, die den Großteil der Wahrscheinlichkeitsmasse enthält.</li>\n                </ul>', S(97) + "\n" + S(98))
        s = after(s, '<div class="note def"><b class="h">Merksatz der Vorlesung</b><p>Dass die Laufzeitüberwachung am Ende des Kurses steht, heißt nicht, dass sie unwichtig ist. Sie fängt auf, was alle Offline-Verfahren übersehen haben.</p></div>', S(100))
    else:
        s = after(s, '<div class="tile"><h4>Die Regel</h4><p>Wähle das Modell, das gerade komplex genug ist, um das Wesentliche zu erfassen. Was wesentlich ist, hängt vom Problem ab.</p></div>\n        </div>', S(9))
        s = after(s, '<li><b>Ziel und Optimierer wählen.</b> Aus Daten wird erst durch ein Optimierungsziel ein Modell.</li>\n            </ol>', S(12) + "\n" + S(14))
        s = before(s, '        <details>\n          <summary><span class="ttl">Labor: Ist die Modellklasse ausdrucksstark genug?', S(18))
        s = after_figure(s, "bilder/buch/fig-2-4.svg", S(31))
        s = after_figure(s, "bilder/buch/fig-2-3.svg", S(30))
        s = after(s, '<div class="note def"><b class="h">Warum das hier wichtig ist</b><p>Alle drei Teilmodelle des Systems sind bedingte Verteilungen: π(a | o), T(s′ | s, a) und O(o | s). Wer bedingte Verteilungen modellieren kann, kann ein System modellieren.</p></div>', S(40))
        s = after_figure(s, "bilder/buch/bsp-2-mehrdim-gauss.svg", S(34))
        s = after(s, '<p>Im Labor oben hast du genau das von Hand gemacht. In der Praxis übergibt man das Ziel einem Optimierer, etwa dem Gradientenabstieg.</p>', S(45))
        s = after(s, '<p><b>Was das bedeutet:</b> Wer die Methode der kleinsten Quadrate anwendet, nimmt stillschweigend an, dass die Daten als „Funktion von x plus Gauß-Rauschen mit konstanter Varianz“ entstanden sind. Stimmt das nicht, passt ein anderes Ziel besser. Für andere Verteilungen ergibt dieselbe Rechnung andere Verlustfunktionen.</p>', S(51))
        s = after(s, '<li><b>Posterior</b> P(θ | D): der aktualisierte Glaube nach den Daten.</li>\n        </ul>', S(67))
        s = after_figure(s, "bilder/buch/bsp-2-beta-posterior.svg", S(74))
        s = after_figure(s, "bilder/buch/fig-2-5.svg", S(79))
        s = after(s, '<p>Ein weiterer Vorteil: Über den Prior fließt Expertenwissen ein. Das hilft besonders, wenn Daten knapp sind.</p>', S(69))
        s = after_figure(s, "bilder/buch/fig-2-7.svg", S(83))
        s = after_figure(s, "bilder/buch/fig-2-13.svg", S(98))
        s = after_figure(s, "bilder/buch/fig-2-17.svg", S(105))
        s = after_figure(s, "bilder/buch/fig-2-18b.svg", S(106))
        s = after_figure(s, "bilder/buch/fig-2-19b.svg", S(109))
    return s


LESSON_TITLES = {1: "Sicherheit als Nebenbedingung", 2: "Sichere Menge, Sicherheitsindex, Phasenporträt", 3: "Sicherheitsfilter",
                 4: "Synthese sicherer Regler", 5: "Robuste Sicherheit und Hamilton-Jacobi", 6: "Sichere Planung", 7: "Sicheres Lernen",
                 8: "Unsicherheit und Anomalien", 9: "Verifikation neuronaler Netze und gelernte Zertifikate",
                 10: "Sicherheit im latenten Raum", 11: "Humanoide"}
LESSONS = {f"{n:02d}": ("" if n == 1 else f"Zurück: Lektion {n - 1} · {LESSON_TITLES[n - 1]}. ",
                        f"Weiter mit Lektion {n + 1} · {LESSON_TITLES[n + 1]}." if n < 11 else "Ende von Teil II.")
           for n in LESSON_TITLES}


def build_lesson(n):
    """teil2-lektion-NN.html -> syflo-upload/teil2-lektion-NN.html. Folien stehen schon als <figure class="slide"> mit
    relativem Pfad in der Quelle (bilder/folien/teil2/…, gerendert von tools/render_folien_teil2.py) und werden zu data:-URIs."""
    src = os.path.join(ROOT, f"teil2-lektion-{n}.html")
    s = open(src, encoding="utf-8").read()
    s = unmark_math(s)
    other = LESSONS[n]

    s = rep(s, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap">\n', "")
    s = rep(s, '<link rel="stylesheet" href="course.css">', "<style>\n" + build_css() + "</style>")
    s = rep(s, '<script src="course.js"></script>', "<script>\n" + build_js() + "</script>")

    # Navigation: Text statt Links
    s = re.sub(r'  <nav class="topnav" aria-label="Kursnavigation">.*?</nav>\n',
               f'  <p class="eyebrow">Teil II · Lektion {int(n)} von 11 · Syflo-Fassung, eine Datei pro Lektion</p>\n', s, count=1, flags=re.S)
    s = re.sub(r'  <nav class="topnav" aria-label="Weiter">.*?</nav>\n', f'  <p class="en">{other[0]}{other[1]}</p>\n', s, count=1, flags=re.S)
    assert '<nav class="topnav"' not in s
    s = s.replace(" Alle Links stehen auf der Startseite.</footer>", "</footer>", 1)

    # Video: kein Player, Zeitmarken bleiben Links
    s = re.sub(r'    <div id="player" data-video="[^"]+"></div>\n', "", s, count=1)
    s = s.replace(" Alle YouTube-Links des Kurses nutzen denselben Browser-Tab. Stell ihn einmal neben die Kursseite.", "")
    s = s.replace("Ein Klick springt im Player an die Stelle.", "Ein Klick öffnet YouTube an der Stelle.")
    assert 'id="player"' not in s

    # Überschriften, Bilder, Quiz
    s = unlink_pages(s)
    s = headings_in_summaries(s)
    s, n_img = embed_images(s)
    quiz_html, n_quiz = quiz_static(s)
    s = rep(s, '<div id="quiz" class="stack"></div>', f'<div id="quiz" class="stack">\n      {quiz_html}\n    </div>')

    # Fußzeile: Lizenzhinweis
    s = s.replace("</footer>", " Folien: Changliu Liu (CMU 16-883, Vorträge) und Andrea Bajcsy (CMU 16-886), lokale Kopien ohne Lizenz, nur für den privaten Gebrauch; keine Fotos von Personen.</footer>", 1)

    assert "<iframe" not in s and 'src="course' not in s and "href=\"course" not in s
    bad = [u for u in re.findall(r'(?:src|href)="([^"#][^"]*)"', s) if not u.startswith(("http://", "https://", "data:", "#"))]
    assert not bad, f"relative Pfade übrig: {bad[:5]}"

    os.makedirs(OUT, exist_ok=True)
    s = mark_math_fix(s)
    out = os.path.join(OUT, f"teil2-lektion-{n}.html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    print(f"teil2-lektion-{n}.html: {os.path.getsize(out) / 1024 / 1024:.2f} MB, {n_img} Bilder, {n_quiz} Quizfragen, "
          f"{s.count('<figure class=\"slide\">')} Folien, {s.count('class=\"lab\"')} Labore")


def build_overview():
    """index.html -> syflo-upload/00-uebersicht.html: Landkarte, Lernregeln, Lernpfad als Text, Leistungsnachweis, Quellen."""
    s = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    s = unmark_math(s)
    s = rep(s, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap">\n', "")
    s = rep(s, '<link rel="stylesheet" href="course.css">', "<style>\n" + build_css() + "</style>")
    s = rep(s, '<script src="course.js"></script>', "<script>\n" + build_js() + "</script>")
    # Kapitelkarten: Text statt Links (Syflo kennt keine Nachbardateien); Status bleibt sichtbar
    s, n = re.subn(r'<a class="ch" href="(?:kapitel-\d\d|teil2-lektion-\d\d|zusatz)\.html">(.*?)</a>', r'<div class="ch">\1</div>', s)
    assert n == 24, n
    s = re.sub(r' data-done-for="[^"]+"', "", s)
    s = rep(s, '<p class="lead">Ein Lernkurs in zwei Teilen', '<p class="lead">Überblick zum Lernkurs, in Syflo als eigene Quelle; jedes Kapitel und jede Lektion ist dort eine eigene Datei. Ein Lernkurs in zwei Teilen')
    s = headings_in_summaries(s)
    assert "<iframe" not in s and 'href="kapitel' not in s and 'href="teil2' not in s and 'href="zusatz' not in s
    bad = [u for u in re.findall(r'(?:src|href)="([^"#][^"]*)"', s) if not u.startswith(("http://", "https://", "data:", "#"))]
    assert not bad, f"relative Pfade übrig: {bad[:5]}"
    os.makedirs(OUT, exist_ok=True)
    s = mark_math_fix(s)
    out = os.path.join(OUT, "00-uebersicht.html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    print(f"00-uebersicht.html: {os.path.getsize(out) / 1024:.0f} KB, Kapitel- und Lektionskarten als Text")


if __name__ == "__main__":
    import glob as _glob
    targets = sys.argv[1:] or sorted(os.path.basename(f)[:-5] for f in _glob.glob(os.path.join(ROOT, "kapitel-*.html"))) \
        + (["zusatz"] if os.path.exists(os.path.join(ROOT, "zusatz.html")) else []) \
        + sorted(os.path.basename(f)[:-5] for f in _glob.glob(os.path.join(ROOT, "teil2-lektion-*.html"))) + ["uebersicht"]
    for t in targets:
        if re.fullmatch(r"(kapitel-)?\d\d", t):
            build(t[-2:])
        elif t == "zusatz":
            build("zusatz")
        elif re.fullmatch(r"teil2-lektion-\d\d", t):
            build_lesson(t[-2:])
        elif t == "uebersicht":
            build_overview()
        else:
            raise SystemExit(f"unbekanntes Ziel: {t}")
