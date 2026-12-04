# Self-Learn – Hinweise für Claude Code

Zwei Kurse in einem Repo. Sprache der Lernseiten: Deutsch. Code, Kommentare, Commits: Englisch.

## validierung-kurs/ (Stanford AA228V + CMU Provably Safe Robotics)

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
- Falle: `summary { background: inherit }` ist transparent; Ebenen-Farben explizit setzen.
- Transkripte: venv `~/.venvs/kurs` mit youtube-transcript-api (`api.fetch(id)`).

## zero_to_hero/ (Karpathy)

- Notebooks laufen im venv `~/.venvs/jupyter` (torch cu130, RTX 5080). Keine Ausgaben mit großen Tensoren einchecken.
- Reihenfolge: `micrograd.ipynb` → `makemore/bigram.ipynb` → `MLP_makemore_1/2.ipynb` → `MLP_makemore_cnn.ipynb`.
