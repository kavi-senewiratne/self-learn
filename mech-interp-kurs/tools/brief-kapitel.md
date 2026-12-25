# Brief: eine Kapitelseite des Mech-Interp-Kurses bauen

Du baust GENAU EINE Seite in `~/self-learn/mech-interp-kurs/` (Kapitelnummer steht in deinem Auftrag). Lies zuerst, vollständig:
`CLAUDE.md` (Kurs), `../CLAUDE.md` (Repo-Regeln), `kapitel-01.html` (die Vorlage, komplett), `course.css` (Klassen), `course.js`
(Hilfsfunktionen `$`, `$$`, `el`, Tiefenschalter, Quiz) und dann deine Quellen (unten, ganz lesen, nicht überfliegen).
Server läuft auf http://localhost:8767 (nicht neu starten). Sprache der Seite: Deutsch, korrekte Umlaute; Code/Kommentare Englisch.

## Dateien, die du anfassen darfst
- `kapitel-NN.html` (neu) und `kapitel-NN.js` (neu, dein Labor-JavaScript als eigene IIFE; Hilfsfunktionen `$`, `el`, `fmt`
  aus `course.js` kopieren, NICHT `course.js` ändern). Einbinden am Seitenende: `<script src="course.js"></script><script src="kapitel-NN.js"></script>`.
- `bilder/folien/<deck>/folie-NNN.webp` über `python3 tools/render_folien.py --deck <deck> --pdf <pfad> --pages 3,17,42`
  (Deck-Name = `cs221m-NN` bzw. `bau-wN`; zuerst Kontaktbogen ansehen: `pdftoppm -r 20 -png <pdf> /tmp/claude-1000/s/…/kb` und mit Read prüfen;
  KEINE Folien mit Fotos von Personen; 2–4 Folien pro Seite, die etwas zeigen, was dein SVG nicht zeigt).
- `belege/` (Screenshots). NICHTS anderes: nicht `index.html`, `course.css`, `course.js`, `tools/`, andere Kapitel, `CLAUDE.md`.
  Mehrere Agenten bauen parallel; Werkzeuge nur mit deiner Seite als Argument aufrufen.

## Aufbau der Seite (wie `kapitel-01.html`, gleiche Klassen und IDs, gleiche Reihenfolge)
1. `<body data-chapter="NN">`, `nav` (zurück/weiter: `kapitel-(NN-1).html` / `kapitel-(NN+1).html`; Kapitel 12 weiter = `zusatz.html`,
   Zusatz zurück = `kapitel-12.html`, weiter = `index.html#h-path`), `header` mit eyebrow „Kapitel NN von 12“ und Lead-Absatz.
2. `#ueberblick`: „Das Kapitel in einer Minute“, 5 `.keypoints`, darunter EIN Grundbild als SVG mit `figcaption`.
3. `#video` nur, wenn dir ein Video zugewiesen ist: `#player[data-video]` + `details.overview` mit ≥10 Chips, Zeitmarken NUR aus dem
   Transkript (`[m:ss]`), href `https://www.youtube.com/watch?v=ID&t=SSSs`, `data-v`, `data-t`, `target` setzt course.js. Jede Chip-Zeile
   höchstens 300 Zeichen. Kein Video: Abschnitt weglassen (pruefe.py erlaubt das).
4. `#folien`: 2–4 `figure.slide` mit `figcaption` + `span.src` („Quelle: Icard &amp; Geiger, CS 221M Vorlesung N.“ / „Quelle: Bau, CS 7180 Woche N.“).
5. `main#lernen` mit Tiefenschalter und 5–6 `details` der Ebene 1 (`.ttl` + `.oneline`), darin Ebene 2/3 (`.lv`). Insgesamt
   mindestens 4 eigene SVG-Figuren (`viewBox` 760 breit, Klassen `.s-box .s-acc .s-rob .s-safe .s-fail .s-line .s-muted .t-sm .t-b .axis`)
   und mindestens 2 Labore (`div.lab#id` mit `.controls` (label+range, label.toggle+checkbox, button), `.readout` (`<b id>`+`<span>`),
   `p.en` als Satz, der das Ergebnis deutet). Jedes Steuerelement muss SVG oder Anzeige ändern; nie NaN/undefined; Zahlen mit Komma (`fmt`).
   Die Labore rechnen ein echtes kleines Modell des Kapitels (Spielzeug-Transformer, Probe, Patching-Differenz …), keine Attrappe.
6. `#grenzen` (≥4 `.note.limit`/`.note.def`), `#robotik` (Tabelle Sprachmodell vs. Roboter-Policy + `details` mit ≥3 `.note.robot`,
   Quellen: die vier VLA-Papiere in `quellen/papers/` (2509.00328 Häon, 2603.19233 Grant, 2605.17204 Jin, 2610.04681 RoboIRS; Text per
   `pdftotext -layout <pdf> /tmp/claude-1000/s/<deine-scratchpad>/x.txt`), eigene Übertragungen als „eigene Einordnung“ kennzeichnen),
   `#promotion` (≥3 `.note.idea`), `#quiz-sec`, `#uebungen` (3 Übungen mit `details` „Lösungshinweis“, lösbar mit TransformerLens/nnsight),
   `#glossar` (`.tbl`, ≥10 Zeilen), `.done-row` mit Haken, `footer` (Quellen des Kapitels; Lizenzsatz wie Kapitel 1).
7. `window.QUIZ`: genau 15 Fragen `{q, opts[4], a, why}`: Frage 1–10 Szenario (Situation mit Zahl/Befund/Kollegenvorschlag, „was folgt?“),
   Frage 11–15 beginnen wörtlich mit „Was wäre, wenn“ (eine Bedingung des Kapitels ändern, Folge gefragt). Richtige Antwort höchstens
   4 Zeichen länger als die längste falsche; keine Position (a) öfter als 5×; `why` nennt Folge + Denkmuster. Quiz-Texte roh (keine HTML-Tags).

## Schreibregeln (Kavi, verbindlich)
- Kein `<p>` über 340 Zeichen, kein `<li>` über 300 (`python3 tools/absaetze.py kapitel-NN.html` muss 0 melden): ein Absatz = ein
  Gedanke; mehr wird zu Stichpunkten mit fettem Thema, `.tile`/`.cols`, `.note` oder Tabelle.
- Formeln nie im Fließtext: jede Rechnung als eigene Zeile `<span class="eq">…</span>` mit `<sub>/<sup>` von Hand; Zahlenbeispiele als `<ul>`.
  Inline-Größen (`h_2`, `W_OV`) markiert `python3 tools/mathe.py kapitel-NN.html` automatisch (idempotent) – nach jeder Textänderung laufen lassen.
- Genitiv ohne Apostroph („Baus Labor“, „Olahs Team“), sonst wird das „s“ als Formel markiert.
- Keine Emojis, keine Pfeil-Glyphen in Text und SVG (→ ↔ nur in den zwei nav-Links wie in der Vorlage); SVG-Pfeile als `<marker>`.
- SVG-Texte bleiben in ihrem Kasten und im Bild (`pruefe.py` misst das): `t-sm` fasst etwa 1 Zeichen pro 6 px Kastenbreite; lange Sätze
  in zwei `<text>`-Zeilen teilen oder Kasten breiter machen. Jede SVG-Figur hat `role="img"` und `aria-label`.
- Zahlen in Beispielen nachrechnen. Aussagen mit Quelle und Jahr (Olsson et al. 2022). Was nicht aus den Quellen stammt: „eigene Einordnung“.
- Robotik-Brücke in jedem Kapitel: Was bedeutet die Methode für eine VLA-Policy (Aktionen statt Wörter, Rollouts statt Logits, Zeitkosten)?
- Querverweise auf Nachbarkapitel als Text („Kapitel 7“), Links nur auf schon existierende Dateien oder `kapitel-NN.html` der Reihe.

## Prüfen, bevor du fertig meldest (alles muss grün sein)
```
python3 tools/mathe.py kapitel-NN.html
python3 tools/absaetze.py kapitel-NN.html
~/.venvs/kurs/bin/python tools/pruefe.py kapitel-NN.html      # Konsole, Überlauf 1200/400 px, Tiefenschalter, Labore, Quiz, SVG-Texte, Bilder
~/.venvs/kurs/bin/python tools/shots.py kapitel-NN.html       # belege/kapitel-NN-01.png …: JEDES Bild mit Read ansehen und Überlappungen fixen
```
„HINWEIS Navigationsziel noch nicht gebaut“ ist in Ordnung (Nachbarkapitel entstehen parallel). Fehler selbst beheben, dann erneut prüfen.

## Rückmeldung (kurz, Deutsch)
Datei, Video (ID oder „keins“), Folien-Deck + Seiten, Anzahl SVG/Labore, Prüfläufe (grün/rot mit Grund), offene Punkte, benutzte Quellen.
