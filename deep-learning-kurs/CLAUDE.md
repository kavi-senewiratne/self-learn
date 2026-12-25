# Deep-Learning-Kurs – Quellen, Stand, Regeln (für jeden neuen Chat zuerst lesen)

Ort: `~/self-learn/deep-learning-kurs/`. Start: `./start.sh` → http://localhost:8766 (Port 8765 gehört dem Validierungskurs).
Schwesterkurs und Vorlage: `~/self-learn/validierung-kurs/` (gleiche `course.css`/`course.js`, gleicher Seitenaufbau).
Allgemeine Bauregeln stehen in `../CLAUDE.md`. Diese Datei sagt, WO die Quellen liegen und WIE WEIT der Kurs ist.

## Stand (2026-12-24)

- 2026-12-24 (abends): Alle 20 Kapitelseiten gebaut und grün (`pruefe.py` über alle Seiten + Startseite), je 15 Quizfragen,
  2–4 Labore, Buchfiguren + Folien, Zeitmarken nur in Kapiteln mit Video (1, 4, 6, 8, 9, 10, 11). Lesbarkeitsregel (unten)
  auf allen Seiten umgesetzt: 0 Absätze über 340 Zeichen (`tools/absaetze.py`). Figuren-Zuschnitt nachgebessert
  (`render_figures.py`: Textzeilen werden über die Grundlinie zusammengeführt, Tick-Reihen zählen nicht als Fließtext,
  Achsentitel unter der Grafik bleiben drin, Kopfzeile bleibt draußen); nicht eingebundene Bilder gelöscht (`aufraeumen.py`,
  283 Bilder bleiben). `mathe.py` erweitert: `∇_x`, `min_(x∈S)`, verschachtelte Indizes `x_(η_(j+1))`, `X^((train))`,
  Unicode-Hoch-/Tiefbuchstaben; Fallen bleiben: implizite Produkte `x₁x₂` (mit `·` schreiben), `(μP)` (als `<code>`),
  Formeln mit `‖`/`⊙` als `.eq`-Zeile. Bewusst weggelassen (Personenfotos): Abb. 1.2, 5.13, 14.8, 15.9, 20.6 sowie einzelne
  Folien. Abb. 6.6/11.2: Achsentitel bzw. Teilüberschriften fehlen schon in der Online-Fassung (unsichtbare Schrift).
  Committet und gepusht (2026-12-24).

- 2026-12-24: Kurs angelegt (Auftrag Kavi: „genau wie die Stanford-Vorlesung, Bilder sind gut, allmählich lernen, visuell“).
  Startseite `index.html`, Kapitel 1–20 (`kapitel-NN.html`), je eine Seite pro Unteragent nach `tools/brief-kapitelseite.md`.
  Werkzeuge: `tools/extract_book.py` (Text aus den pdf2htmlEX-Seiten), `tools/render_figures.py` (Buchfiguren als PNG per
  Playwright-Screenshot, Index `quellen/buch/figuren-NN.txt`), `tools/render_folien.py` (Folien als WebP), `tools/pruefe.py`
  (Playwright-Prüfung, Port 8766), `tools/mathe.py` (Mathe-Spans, aus dem Validierungskurs), `tools/aufraeumen.py` (löscht
  nicht eingebundene Folien- und Figurenbilder).

## Quellen

| Was | Lokal | Herkunft |
|---|---|---|
| Buch *Deep Learning* (Goodfellow, Bengio, Courville, MIT Press 2016) | `quellen/buch/<name>.html` (pdf2htmlEX-Seiten), Text `quellen/buch/<name>.txt`, Inhaltsverzeichnis `toc.txt`, Notation `notation.txt` | https://www.deeplearningbook.org/contents/<name>.html; online frei lesbar, kein PDF (Vertrag mit MIT Press); nur in eigenen Worten |
| Buchfiguren | `bilder/buch/kapitel-NN/fig-N-M.png` (Screenshots der Online-Fassung mit Beschriftung), Index `quellen/buch/figuren-NN.txt` | nur privater Lerngebrauch |
| Folien der Autoren | `quellen/folien/*.pdf` → `bilder/folien/kapitel-NN/folie-NNN.webp` (Kapitel 8: `sgd-and-cost-structure-`, `dls-2016-`, `batch-norm-`); Kapitel 19/20 ohne Folien | https://www.deeplearningbook.org/lecture_slides.html (keine Lizenz, nur privat; keine Folien mit Fotos von Personen) |
| Vorlesungsvideos (Ian Goodfellow in Lesegruppen) | nicht lokal; Transkripte `quellen/transkripte/NN-<id>.txt` | YouTube `vi7lACKOUao` (Kap. 1), `XlYD8jn1ayE` (Kap. 4), `FW4vJfr7qmc` (Kap. 6), `Xogn6veSyxA` (Ende Kap. 8 + Kap. 9), `ZVN14xYm7JA` (Kap. 10), `ccyClyHAIdI` (Kap. 11); alle einbettbar (oEmbed 200, 2026-12-24) |
| Übungen zum Buch | – | https://www.deeplearningbook.org/exercises.html (nur Kapitel 2); Notation https://github.com/goodfeli/dlbook_notation |

Kapitelnamen der Quellen: 01 intro, 02 linear_algebra, 03 prob, 04 numerical, 05 ml, 06 mlp, 07 regularization, 08 optimization,
09 convnets, 10 rnn, 11 guidelines, 12 applications, 13 linear_factors, 14 autoencoders, 15 representation, 16 graphical_models,
17 monte_carlo, 18 partition, 19 inference, 20 generative_models.

## Regeln

- Seitenaufbau, Klassen und Ton wie `validierung-kurs/kapitel-03.html`; Bauplan für neue oder überarbeitete Seiten:
  `tools/brief-kapitelseite.md`. Folien sind `figure.slide`-Bilder (kein Deck-iframe).
- Quiz: 15 Fragen, 10 Szenario-Fragen (Situation, „Was folgt?“) + 5 „Was wäre, wenn …“ am Ende; richtige Antwort höchstens
  4 Zeichen länger als die längste falsche, keine Position öfter als 5× (`tools/pruefe.py` wacht darüber).
- Lesbarkeit (Kavi 2026-12-24, Kapitel 1 Cyc-Absatz: „lange Abschnitte sind sehr schwer zu lesen“): kein `<p>` über 340 Zeichen
  oder 3 Sätze, kein `<li>` über 300; Längeres als Stichpunkte mit fettem Thema, Tiles, Notes oder Tabelle (`tools/absaetze.py`, in `pruefe.py`).
- Robotik-Brücke und Promotionsideen sind eigene Einordnung und werden so gekennzeichnet; Zahlen nachrechnen.
- Keine Emojis (Lucide-SVG), keine Hex-Farben, keine Fotos von Personen, keine Videos herunterladen.
- Nach Textänderungen `python3 tools/mathe.py` (alle Seiten, idempotent), dann `~/.venvs/kurs/bin/python tools/pruefe.py [seite]`
  bei laufendem Server (`./start.sh`).
- `quellen/`, `belege/`, `.backup/` sind gitignored (fremdes Material ohne Lizenz bzw. generiert).
