# Self-Learn – Hinweise für Claude Code

Mehrere Kurse in einem Repo. Sprache der Lernseiten: Deutsch. Code, Kommentare, Commits: Englisch.

## validierung-kurs/ (Stanford AA228V + CMU Provably Safe Robotics)

- Quellen, Stand und Syflo-IDs des Kurses: `validierung-kurs/CLAUDE.md` (zuerst lesen).
- Eine HTML-Datei pro Kapitel (`kapitel-NN.html`, `teil2-lektion-NN.html`), gemeinsames `course.css` / `course.js`.
  `index.html` ist die Startseite. Server: `./start.sh` (python http.server 8765; über `file://` sperrt YouTube).
- Kapitelweise arbeiten: Buchkapitel + Transkript + Folien lesen, echte Zeitmarken aus dem Transkript,
  dann `python3 tools/pruefe.py [seite]` (Belege landen in `belege/`).
- Quiz-Regel: richtige Antwort höchstens 4 Zeichen länger als die längste falsche, keine Position öfter als 4×
  (`tools/pruefe.py` wacht darüber).
- 16 von 17 AA228V-Videos sind nicht einbettbar: neutrale Karte (`NO_EMBED` in course.js), Zeitmarken-Chips
  öffnen YouTube mit `&t=` in EINEM Tab (`target="aa228v-video"`). Keine YouTube-Thumbnails, keine Downloads.
- Buchfiguren als SVG in `bilder/buch/` (MIT) aus `quellen/val-figures.pdf` (`pdftocairo -svg`, SVGs > 2 MB als PNG).
  Folien-SVGs des Decks sind oft nackte Plot-Ebenen; Buchfiguren bevorzugen.
- `folien/`, `quellen/`, `.backup/` und `syflo-upload/` sind gitignored (fremdes Material ohne Lizenz bzw. generiert).
  `build_syflo.py` baut die Syflo-Fassung (CSS/JS inline, Folien als WebP, Quiz statisch) nach `syflo-upload/`.
- Neue UI zuerst als Mockup in `design/` (Generatoren `design/build-mockup-*.py`), Varianten A/B/C ohne Empfehlung.
- Mathe im Fließtext (`X_S*`, `φ̇ ≤ 0`) trägt `<span class="m">` (Mono-Box, Entscheidung B 2026-12-04): nach jeder
  Textänderung `python3 tools/mathe.py` laufen lassen (idempotent, setzt auch `<sub>/<sup>`); Quiz-Texte in Skripten bleiben roh.
- Rechnungen und Sätze nie als Fließtext (Entscheidung A 2026-12-14, Anlass: „Die Rechnung dahinter“ in Syflo unlesbar):
  jede Formel als eigene Zeile `<span class="eq">…</span>` (Mono, weiße Zeile, `<sub>/<sup>` von Hand), kurze Sätze dazwischen,
  Zahlenbeispiele als `<ul>`. `mathe.py` lässt `.eq` in Ruhe. Verworfen: B zwei Spalten, C nummerierte Schritte
  (`design/build-mockup-rechnung.py`). Teil I (Kapitel 1/2) hat noch 4 solche Absätze, erst nach OK.
- Falle: `summary { background: inherit }` ist transparent; Ebenen-Farben explizit setzen.
- Transkripte: venv `~/.venvs/kurs` mit youtube-transcript-api (`api.fetch(id)`).

## mech-interp-kurs/ (Stanford CS 221M + Northeastern CS 7180 Bau + ARENA/Anthropic)

- Quellen, Stand und Regeln: `mech-interp-kurs/CLAUDE.md` (zuerst lesen). Aufbau, Werkzeuge und Quiz-/Formelregeln wie im
  Validierungskurs; Server `./start.sh` auf Port 8767; YouTube-Chips in EINEM Tab `mi-video`. Jedes Kapitel mit eigenen
  SVG-Figuren und Laboren (Kavi 2026-12-24: „Visualisierungen sind sehr wichtig“) und einer Robotik-Brücke zu VLA-Policies.

## deep-learning-kurs/ (Goodfellow, Bengio, Courville: *Deep Learning*)

- Quellen, Stand und Regeln: `deep-learning-kurs/CLAUDE.md` (zuerst lesen). Aufbau, Werkzeuge und Quiz-/Formelregeln wie im
  Validierungskurs; Server `./start.sh` auf Port 8766. Eine Seite pro Buchkapitel (20) mit Buchfiguren, Folien der Autoren,
  Laboren und Robotik-Brücke. Lesbarkeit: kein `<p>` über 340 Zeichen oder drei Sätze (`tools/absaetze.py`, Kavi 2026-12-24).

## zero_to_hero/ (Karpathy)

- Notebooks laufen im venv `~/.venvs/jupyter` (torch cu130, RTX 5080). Keine Ausgaben mit großen Tensoren einchecken.
- Reihenfolge: `micrograd.ipynb` → `makemore/bigram.ipynb` → `MLP_makemore_1/2.ipynb` → `MLP_makemore_cnn.ipynb`.
