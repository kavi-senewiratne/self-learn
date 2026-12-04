# Sicherheit prüfen, Sicherheit einbauen – Lernkurs

Deutschsprachiger Lernkurs in zwei Teilen. **Teil I „Sicherheit prüfen“** folgt *Algorithms for Validation*
(Kochenderfer, Katz, Corso, Moss), der Stanford-Vorlesung AA228V und den Folien von Sydney Katz, mit Robotik-Brücke.
**Teil II „Sicherheit einbauen“** folgt CMU 16-883 „Provably Safe Robotics“ (Changliu Liu), CMU 16-886 (Andrea Bajcsy),
dem Übersichtsartikel von Hsu, Hu und Fisac und Lius Vorträgen; elf Lektionen, Lektion 1 und 2 sind gebaut.

## Starten

```bash
./start.sh
```

Das Skript startet `python3 -m http.server 8765` in diesem Ordner und öffnet
<http://localhost:8765/index.html>. Über `http://localhost` laden die YouTube-Einbettungen
zuverlässig; aus einer `file://`-Seite liefert YouTube oft „Fehler 153“.

**Einbetten gesperrt:** Stanford Online erlaubt das Einbetten nur für das erste Vorlesungsvideo
(oEmbed-Status 200), für die 16 anderen nicht (Status 401, `playableInEmbed: false`; geprüft 2026-11-27).
Für diese Videos zeigt die Seite eine Vorschaukarte, und die Zeitmarken öffnen YouTube an der Stelle
in einem neuen Tab. Die Liste steht in `course.js` (`NO_EMBED`).
Die eingebetteten Foliensätze laden React von unpkg.com und Schriften von Google Fonts,
dafür braucht es eine Internetverbindung.

## Syflo-Fassung (eine Datei pro Kapitel oder Lektion)

```bash
python3 build_syflo.py teil2-lektion-01 teil2-lektion-02 uebersicht   # nur Teil II und Übersicht
python3 build_syflo.py                                                # alles: kapitel-01, kapitel-02, Lektionen, Übersicht
python3 tools/pruefe_syflo.py syflo-upload/teil2-lektion-01.html syflo-upload/00-uebersicht.html   # Playwright-Prüfung
python3 tools/pruefe_syflo.py                                         # ohne Argumente: nur kapitel-*.html
```

Ausgabe: `syflo-upload/00-uebersicht.html` (Startseite), `kapitel-NN.html` (Teil I), `teil2-lektion-NN.html` (Teil II).
Die Folien für Teil II rendert `tools/render_folien_teil2.py` einmalig aus den PDFs in `quellen/teil2/` nach
`bilder/folien/teil2/<deck>/` (Auswahl im Skript; keine Folien mit Fotos von Personen).

`build_syflo.py` ist wiederholbar (gleiche Quellen, byte-gleiche Ausgabe). Es bettet CSS, JS, Bilder (data:-URI),
Buchfiguren (Inline-SVG, große Punktwolken als WebP) und die gerenderten Folien ein, macht aus jedem Aufklapp-Titel
eine echte Überschrift (h3/h4) und schreibt die Quizfragen statisch ins HTML, damit der Syflo-Chat sie lesen kann.
Folien rendert `tools/render_folien.py` einmalig aus dem lokalen Deck nach `bilder/folien/` (Auswahl und
Bildunterschriften in `tools/folien_auswahl.py`); dafür muss der Server laufen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Startseite mit Lernpfad |
| `kapitel-NN.html` | Teil I: eine Seite pro Buchkapitel |
| `teil2-lektion-NN.html` | Teil II: eine Seite pro Lektion (Folien als `<figure class="slide">`, Labore als Inline-Skript) |
| `course.css`, `course.js` | gemeinsames Stylesheet und gemeinsame Logik (Tiefenschalter, Quiz, Labore, Video, Folien) |
| `folien/` | lokaler Klon des Folien-Repos `smkatz12/aa228v-lectures`; Kapitel-Decks unter `folien/lectures/<NN-name>/` |
| `bilder/kapitel-NN/` | lokale Kopien der Folienbilder, die im Text erscheinen |
| `bilder/buch/` | Buchfiguren als SVG aus `validation-figures` (MIT-Lizenz) |
| `quellen/` | Buch-PDF und Figuren-PDF zum Nachlesen (nicht Teil der Seiten); `quellen/teil2/` die Folien-PDFs von Liu und Bajcsy |
| `tools/pruefe.py` | Prüfskript für die Server-Fassung: `python3 tools/pruefe.py [kapitel-01.html …]` |
| `build_syflo.py`, `syflo-upload/` | Build und Ausgabe der Syflo-Fassung; `tools/pruefe_syflo.py` prüft sie |
| `bilder/folien/` | gerenderte Folien (WebP): `kapitel-NN/` aus den Katz-Decks, `teil2/<deck>/` aus den PDFs |
| `belege/` | Screenshots aus der Prüfung (Video und Foliensatz geladen) |
| `.backup/` | Originale der drei Ausgangsdateien vom 2026-11-27 |

## Lizenzen

- Buch: CC BY-NC-ND. Die Seiten fassen in eigenen Worten zusammen.
- Buchfiguren: MIT-Lizenz (Repo `algorithmsbooks/validation-figures`).
- Folien-Repo: ohne Lizenzdatei, also nur für den privaten Lerngebrauch gespiegelt. Nicht weitergeben.
- Folien von Liu (16-883, Vorträge) und Bajcsy (16-886): ohne Lizenz, nur für den privaten Gebrauch; keine Fotos von Personen eingebettet.
- Farbschema: Umschalter Hell/Dunkel/System auf der Startseite und in Teil II (`.theme`, Wahl im localStorage unter `theme`).
