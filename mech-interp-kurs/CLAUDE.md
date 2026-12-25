# Mech-Interp-Kurs – Quellen, Stand, Regeln (für jeden neuen Chat zuerst lesen)

Ort: `~/self-learn/mech-interp-kurs/`. Start: `./start.sh` → http://localhost:8767 (8765 = Validierungskurs,
8766 = Deep-Learning-Kurs). Allgemeine Bauregeln in `../CLAUDE.md`; Aufbau und Werkzeuge wie im Validierungskurs
(`../validierung-kurs/CLAUDE.md`, dort auch die Quiz- und Formelregeln). Bauvorschrift je Seite: `tools/brief-kapitel.md`.
Beim Weiterbauen hier den Stand fortschreiben.

## Stand (2026-12-24, abends)

- Gebaut und geprüft: `index.html` (alle Karten „Bereit“), `kapitel-01.html` bis `kapitel-12.html`, `zusatz.html`; je Seite eigenes
  `kapitel-NN.js` / `zusatz.js` für die Labore (course.js bleibt generisch). Gesamtlauf `tools/pruefe.py` (14 Seiten) „Alles bestanden“,
  `tools/absaetze.py` 0 Verstöße, `tools/mathe.py` idempotent. Belege in `belege/`. Gebaut mit 13 parallelen Unteragenten nach
  `tools/brief-kapitel.md` (Brief = Bauvorschrift für jede weitere Seite).
- Videos im Kurs: Kap. 1 Bau W0 `37CUO4WGiQ4`, Kap. 2 Bau W1 `8_VlWphdQ-c`, Kap. 5 Erklärvideo `ZCxQ_IhMHPY`, Kap. 6 Bau W2 `BDbYx4Cr2nM`,
  Kap. 11 Harvard CS 2881 L10 `79otWC2FQlE`, Zusatz Nanda Grokking `ob4vuiqG2Go`. Übrige Kapitel ohne Video (keine Vorlesungsaufnahme vorhanden).
- Folien-Decks unter `bilder/folien/`: cs221m-01/02/03/04/06/07/09, bau-w1/w2/w3/w4/w5/w6/w7/w8/w9, vla-2509.00328/2603.19233/2605.17204
  (Paper-Abbildungen für Kap. 12). Gerendert ad hoc mit `tools/render_folien.py --deck … --pdf … --pages …`; keine Personenfotos,
  keine Folien mit Studierendennamen (Bau W1 Folie 22 wurde deshalb durch Folie 24 ersetzt).
- Aus Modellwissen statt aus lokalen Quellen (auf den Seiten so gekennzeichnet, bei Bedarf gegenprüfen): Kap. 3 Adebayo 2018, Jain & Wallace
  2019, SHAP/LIME; Kap. 7 Hase 2023, Pearl 2001, AtP*; Kap. 8 Olsson-2022-Zahlen; Kap. 9 Boundless DAS/Alpaca; Kap. 10 Bills 2023-Zahlen,
  MAIA, SAEBench, MIB-Metriknamen; Zusatz RSA (Frank & Goodman 2012).
- Fix in `course.js` (2026-12-24): die Pfad-Leiste (`.trail`) änderte die Höhe der Tiefenleiste und damit die Messlinie von `chain()`,
  Flackern beim Scrollen; Messlinie jetzt `bar.top + baseH`. Dieselbe Stelle steckt noch in `../validierung-kurs/course.js` und
  `../deep-learning-kurs/course.js` (nicht angefasst, erst nach OK).
- Offen: Syflo-Fassung (nicht gebaut, nur auf Wunsch); Labore ohne JS zeigen leere SVGs (wie in allen Kursen); Bau-Woche-0-Folien
  nicht exportierbar; CS 221M Vorlesungen 8 und 10 und die Extras ohne lokale Folien.

## Quellen

| Was | Lokal | Herkunft |
|---|---|---|
| Stanford CS 221M *Mechanistic Interpretability* (Icard, Geiger; Lubana für Vorlesung 1), Folien 1–7, 9 | `quellen/cs221m/NN_slides.pdf` + `.txt`, `index.html`, `week-*.html` | https://web.stanford.edu/class/cs221m/ (keine Lizenz, nur privat; keine Videos) |
| Northeastern CS 7180 *Neural Mechanics* (David Bau), Folien Woche 1–9 | `quellen/bau/week-N.pdf` + `.txt`, `site.html` | https://neuralmechanics.baulab.info/ (Woche 0 nicht exportierbar) |
| Bau-Videos: 0 Intro `37CUO4WGiQ4`, 1 Foundations `8_VlWphdQ-c`, 2 Steering `BDbYx4Cr2nM` | Transkripte `quellen/transkripte/bau-*.txt` (`.min.txt` = gekürzt) | YouTube, alle einbettbar (`NO_EMBED` leer); Chips öffnen Tab `mi-video` |
| Weitere Transkripte: ARENA-Intro `lfwT79Hgytc`, CS 2881 L10 `79otWC2FQlE`, Nanda Framework `ob4vuiqG2Go`, Science of NN `ZCxQ_IhMHPY` | `quellen/transkripte/*.txt` | YouTube; `olah-state-2026-PGUzAMZKBbk` ist ein KI-Podcast über die Übersichtsarbeit, keine Vorlesung |
| Bereska & Gavves, *Mechanistic Interpretability for AI Safety: A Review* (2024) | `quellen/papers/2404.14082.pdf`, `survey.txt` | arXiv 2404.14082 |
| Anthropic Transformer Circuits: Zoom In (2020), Framework (2021), Toy Models (2022), Monosemanticity (2023), Biology of an LLM (2025) | `quellen/papers/*.html` | transformer-circuits.pub |
| Nanda, *How to become a mech interp researcher* (2025) | `quellen/papers/nanda-how-to-become.html/.txt` | neelnanda.io |
| Robotik: Häon et al. 2509.00328, Grant et al. 2603.19233, Jin et al. 2605.17204, RoboIRS 2610.04681 | `quellen/papers/*.pdf` | arXiv |
| Gerenderte Folien | `bilder/folien/cs221m-01/folie-NNN.webp` (`tools/render_folien.py`, Auswahl im Skript, keine Fotos von Personen) | aus `quellen/cs221m/01_slides.pdf` |

Bildunterschrift: „Quelle: Lubana & Geiger, CS 221M Vorlesung 1.“ Transkripte: venv `~/.venvs/kurs`, `youtube-transcript-api`.

## Regeln (aus Kavis Aufträgen)

- Nur die beauftragten Kapitel bauen, dann Zwischenbericht und HALT. „Visualisierungen sind sehr wichtig“ (2026-12-24):
  jedes Kapitel mit eigenen SVG-Figuren und mindestens zwei Laboren; jeder Regler/Knopf muss SVG oder Anzeige ändern.
- Jedes Kapitel: Überblick (5 Punkte + Grundbild), Video mit echten Zeitmarken aus dem Transkript, Folien, Lernteil in
  drei Ebenen, Grenzen, Robotik-Brücke (VLA-Papiere), Promotion, 15 Quizfragen (10 Szenario + 5 „Was wäre, wenn“),
  Übungen, Glossar. Eigene Einordnungen als solche kennzeichnen. Keine Emojis, keine Pfeil-Glyphen, Lucide-Icons.
- Genitiv ohne Apostroph („Baus Labor“), sonst markiert `mathe.py` das „s“ als Variable.
- Nach Textänderungen `python3 tools/mathe.py`, dann `~/.venvs/kurs/bin/python tools/pruefe.py <seiten>`.
