# Bauplan für eine Kapitelseite des Deep-Learning-Kurses

Du baust GENAU EINE Seite `kapitel-NN.html` in `~/self-learn/deep-learning-kurs/` zum Kapitel N des Buchs *Deep Learning*
(Goodfellow, Bengio, Courville). Alles andere (andere Kapitel, `index.html`, `course.css`, `course.js`, Werkzeuge) bleibt unberührt.
Sprache der Seite: Deutsch, orthographisch korrekt (ä/ö/ü/ß). Code, Kommentare: Englisch. Keine Emojis, keine Pfeil-Glyphen als
Icons (nur Lucide-SVG inline, wie in der Vorlage), keine Hex-Farben (nur die Klassen/Variablen aus `course.css`), kein `title`-Attribut.

## 1. Vorlage zuerst vollständig lesen

`~/self-learn/validierung-kurs/kapitel-03.html` ist die Vorlage für Aufbau, Klassen, Ton und Tiefe. Lies sie ganz (sie ist ~120 KB),
dazu `course.css` in diesem Ordner (welche Klassen es gibt). Die Seite dort hat ~700 Zeilen; deine soll ähnlich reich sein (90–140 KB).

## 2. Quellen für dein Kapitel

- Buchtext, komplett lesen: `quellen/buch/<name>.txt` (Seiten durch `=== page N ===` getrennt; Ligaturen wie „ﬁ“ sind normal).
  Kapitelnamen: 01 intro, 02 linear_algebra, 03 prob, 04 numerical, 05 ml, 06 mlp, 07 regularization, 08 optimization, 09 convnets,
  10 rnn, 11 guidelines, 12 applications, 13 linear_factors, 14 autoencoders, 15 representation, 16 graphical_models, 17 monte_carlo,
  18 partition, 19 inference, 20 generative_models. Inhaltsverzeichnis mit Seitenzahlen: `quellen/buch/toc.txt`.
- Buchfiguren: `bilder/buch/kapitel-NN/fig-N-M.png`, Index mit Bildunterschrift `quellen/buch/figuren-NN.txt`. Sieh dir die Bilder an
  (Read-Tool), bevor du sie einbindest, und beschreibe sie korrekt. `seite-NNN-k.png` sind Regionen ohne Bildunterschrift (meist Tabellen
  oder Fortsetzungen), nur einbinden, wenn sie wirklich eine Abbildung sind. Figuren mit Fotos von Personen NICHT einbinden.
- Folien der Autoren: `bilder/folien/kapitel-NN/folie-NNN.webp` (Kapitel 8: `sgd-and-cost-structure-NNN.webp`, `dls-2016-NNN.webp`,
  `batch-norm-NNN.webp`; Kapitel 19 und 20 haben keine Folien). Sieh dir die Folien an und wähle 4 bis 10 aus, die etwas zeigen,
  was der Buchtext nicht zeigt (Beispiele, Zahlen, Diagramme). Keine Folien mit Fotos von Personen, keine reinen Titelfolien.
- Vorlesungsvideo mit Transkript, nur für Kapitel 1, 4, 6, 9, 10, 11 (und Kapitel 8 nutzt den Anfang des Videos von Kapitel 9):
  `quellen/transkripte/NN-<videoid>.txt`, Zeilen `[h:mm:ss] Text`. Zeitmarken NUR aus dem Transkript, nie erfinden.
  Video-IDs: 01 vi7lACKOUao, 04 XlYD8jn1ayE, 06 FW4vJfr7qmc, 08+09 Xogn6veSyxA, 10 ZVN14xYm7JA, 11 ccyClyHAIdI.

Beim Einbinden einer Buchfigur: `<figure class="book"><img src="bilder/buch/kapitel-NN/fig-N-M.png" alt="…" loading="lazy" style="max-width:…px"><figcaption><b>Abbildung N.M</b> aus dem Buch: … <span class="src">Quelle: Buch, Online-Fassung (nur privat).</span></figcaption></figure>`
(`max-width` = halbe Pixelbreite des PNG, höchstens 760). Folie: `<figure class="slide"><img src="bilder/folien/kapitel-NN/folie-012.webp" alt="…" loading="lazy"><figcaption><b>Folie 12</b>: … <span class="src">Quelle: Goodfellow, Folien zu Kapitel N (nur privat).</span></figcaption></figure>`.
Nutze möglichst alle inhaltlich wichtigen Figuren des Kapitels (mindestens 60 %), jede an der Stelle, wo sie erklärt wird.

## 3. Aufbau der Seite (Reihenfolge und IDs genau so)

```
<head>: wie Vorlage, zusätzlich NACH dem course.css-Link:
  <script>try{var t=JSON.parse(localStorage.getItem('theme'));if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<body data-chapter="N">
nav.topnav      „← Alle Kapitel“ (index.html), „← Kapitel N−1“, eyebrow „Kapitel N von 20“ (Kapitel 1: kein Zurück-Link)
header          eyebrow = Teil („Einführung“ | „Teil I · Angewandte Mathematik und Grundlagen des ML“ | „Teil II · Tiefe Netze: moderne Praxis“ | „Teil III · Deep-Learning-Forschung“),
                h1 deutscher Kapiteltitel (siehe index.html), p.lead (2–3 Sätze: Warum dieses Kapitel, in Alltagsworten), div.jump mit Sprungmarken
                (#ueberblick, #video nur wenn vorhanden, #folien nur wenn vorhanden, #lernen, #grenzen, #robotik, #promotion, #quiz-sec, #uebungen, #glossar)
section#ueberblick.panel.stack-lg   h2 „Das Kapitel in einer Minute“, ul.keypoints mit 5 Punkten (je 1–2 Sätze, Kernbegriffe fett, englischer Begriff
                in Klammern beim ersten Mal), dann EINE eigene SVG-Landkarte des Kapitels (wie in der Vorlage: Kästen s-box/s-acc/s-safe/s-rob, Pfeile,
                viewBox 800×~220, role="img", aria-label) mit figcaption.
section#video.stack   NUR Kapitel 1, 4, 6, 8, 9, 10, 11: h2 „Vorlesung zum Kapitel“, p mit YouTube-Link (Format wie Vorlage), <div id="player" data-video="ID"></div>,
                details.overview mit ul.ov: MINDESTENS 10 Einträge (12–16 ist gut), jeder `<li><a class="chip" href="https://www.youtube.com/watch?v=ID&t=SEKs" data-t="SEK"><span class="t">m:ss</span></a><span><b>Thema.</b> Ein, zwei Sätze in eigenen Worten.</span></li>`,
                dann p.en mit Buch-Seitenbereich und was die Vorlesung auslässt. (Kapitel 8: Video Xogn6veSyxA, nur der Teil zu Kapitel 8 am Anfang; wenn das Transkript
                weniger als 10 Stellen zu Kapitel 8 hergibt, lass den Video-Abschnitt in Kapitel 8 weg und verweise in p.en des Folien-Abschnitts auf Kapitel 9.)
section#folien.stack  (nicht bei Kapitel 19/20) h2 „Folien zum Kapitel“, p mit Link https://www.deeplearningbook.org/lecture_slides.html, dann 1–2 figure.slide als Einstieg;
                weitere Folien gehören in die Inhaltsboxen, dort wo sie passen.
main#lernen.stack     h2 „Inhalte zum Aufklappen“, div.depthbar (exakt wie Vorlage: Knöpfe data-depth 1, 2, 4), dann 5 bis 8 details-Boxen Ebene 1,
                Titel „k · Thema“ mit span.oneline, span.lv „Ebene 1“. Jede Ebene-1-Box: Fließtext in kurzen Absätzen, Tiles/Tabellen/Notes (note def/idea/limit/robot),
                Figuren, und darin verschachtelt details Ebene 2 (Beispiele, Rechnungen, Labor) und Ebene 3 (Mathematik, Code).
                Formeln NIE im Fließtext: jede Formel als eigene Zeile `<span class="eq">…</span>` (Unicode, <sub>/<sup> von Hand), kurze Sätze dazwischen,
                Zahlenbeispiele als ul. Variablen im Fließtext in `<span class="m">x</span>` (du darfst sie setzen; `tools/mathe.py kapitel-NN` ergänzt den Rest).
                Code in <pre><code> als Python/NumPy/PyTorch, kurz (10–25 Zeilen), lauffähig gedacht.
                MINDESTENS 2 interaktive Labore (details-Box Ebene 2 „Labor: …“ mit div.lab#id, div.controls (label mit output + input type=range / Knöpfe / Schalter),
                SVG-Grafik (svg#id-svg viewBox 640×~280, role="img"), div.readout, p#id-msg.en). Die Labore rechnen selbst (eigenes JS unten), Werte sichtbar ändern
                sich bei JEDEM Steuerelement (die Prüfung klickt jedes an und erwartet eine Änderung in SVG oder readout). Beispiele: Lernrate und Konditionierung am
                quadratischen Tal, Kapazität gegen Überanpassung an Polynomen, Dropout-Ensemble, Faltung mit Kernel per Hand, Vanishing Gradient über Zeitschritte.
                Pro Ebene-1-Box eine Note „robot“ mit einem Satz zum Humanoiden ist willkommen, aber kurz.
section#grenzen.stack   h2 „Grenzen und offene Probleme“, p „Eigene Einordnung …“, 5–7 div.note.limit mit b.h-Überschrift. EINE davon heißt „2016 gegen heute“ und sagt,
                was sich seit dem Buch geändert hat (Transformer, Diffusion, Skalierungsgesetze, moderne Optimierer …), ehrlich und konkret.
section#robotik.stack   h2 „Robotik-Brücke“, p: Was bedeutet dieses Kapitel für gelernte Policies eines Humanoiden (Imitationslernen aus Demonstrationen, VLA-Modelle,
                Diffusion-Policies, Weltmodelle, Sim-to-Real)? Eine Tabelle „Konzept | Übertragung auf den Humanoiden | Wo es hakt“ mit 5–8 Zeilen, dann 1–2 details Ebene 2
                mit note.robot-Absätzen. Alles als eigene Einordnung kennzeichnen. Wo passend ein Verweis auf den Schwesterkurs: `../validierung-kurs/index.html`.
section#promotion.stack  h2 „Ideen für deine Promotion“, 3 div.note.idea (physische KI, Sicherheit gelernter Policies, messbare Fragen).
section#quiz-sec.stack   h2 „Quiz“, p (ein Satz), <div id="quiz" class="stack"></div>, <p id="quiz-score" class="score"></p>, label.toggle mit <input type="checkbox" id="chapter-done"> „Kapitel gelernt“.
section#uebungen.stack   h2 „Übungen zum Selbermachen“, 3 details: „Übung 1 · … (15 Minuten, Papier)“ lv „leicht“, „Übung 2 · … (60 Minuten, Code)“ lv „mittel“,
                „Übung 3 · … (45 Minuten, Robotik)“ lv „anspruchsvoll“; jede mit verschachteltem details „Lösungshinweis“.
section#glossar.stack    h2 „Glossar Deutsch · Englisch“, Tabelle Deutsch (mit Artikel) | Englisch | Kurz erklärt, mindestens 12 Zeilen.
nav.topnav „Weiter“   „Kapitel N+1 →“ (Kapitel 20: „Zurück zur Übersicht“), plus „Alle Kapitel“
footer          Quellen in einem Satz: Buchkapitel mit Seiten, Folien, Video (falls), „Abbildungen und Folien nur für den privaten Lerngebrauch.“
<script> window.QUIZ = [ … 15 Fragen … ] </script>
<script src="course.js"></script>
<script> (function(){ … Labore … })(); </script>
```

## 3a. Lesbarkeit: kein Textblock länger als drei Sätze (Kavi, 2026-12-24: „es gibt lange Abschnitte, sie sind sehr schwer zu lesen“)

- **Kein `<p>` länger als 340 Zeichen oder 3 Sätze** (Textinhalt; `tools/pruefe.py` bricht sonst ab). Ein Absatz = ein Gedanke.
- Alles Längere wird STRUKTUR, nicht Fließtext: `<ul>` mit Stichpunkten, jeder beginnt mit **2–4 fetten Worten (das Thema)** und hat
  höchstens 2 Sätze; oder `.cols` mit `.tile` (h4 + ein, zwei Sätze); oder `.note def/idea/limit/robot` mit `b.h`-Überschrift und einem
  kurzen Absatz; oder eine Tabelle. Auch `<li>` bleiben kurz (unter 300 Zeichen).
- Beispiel (so NICHT: ein 600-Zeichen-Absatz über Cyc; so JA):
  `<p><b>Cyc</b> war der größte Versuch, Weltwissen von Hand einzutippen: eine Datenbank aus Aussagen in CycL plus ein Schlussfolgerer.</p>`
  `<ul><li><b>Die Rasierer-Geschichte:</b> Fred rasiert sich mit einem Elektrorasierer. Cyc fragt, ob Fred dabei noch ein Mensch ist, weil Menschen keine elektrischen Teile haben.</li>`
  `<li><b>Was das zeigt:</b> nicht Dummheit, sondern wie viel implizites Wissen in einer Alltagsszene steckt.</li></ul>`
- Jeder Absatz beginnt möglichst mit dem fetten Thema („<b>Autoencoder:</b> …“), nicht mit einer langen Einleitung. Fett ist das Thema oder
  die Entwicklung, nie bloß ein Name mitten im Satz.
- Prüfen: `python3 tools/absaetze.py kapitel-NN.html` listet alle zu langen Absätze mit Zeilennummer.

## 4. Quiz (15 Fragen, Prüfung erzwingt das)

- Frage 1–10: Szenario-Fragen. Jede schildert eine Situation (eine Zahl aus einem Training, ein Vorschlag eines Kollegen, ein Befund am Roboter)
  und fragt „Was folgt?“ oder „Was ist der Fehler?“. `why` beginnt mit „Denkmuster: …“ und nennt das Prinzip.
- Frage 11–15: beginnen wörtlich mit „Was wäre, wenn“ (Gegenfaktisch: ein Regler, eine Annahme, eine Zahl wird verändert). `why` beginnt mit „Folge: …“.
- 4 Antworten (`opts`), `a` = Index der richtigen. Die richtige Antwort ist HÖCHSTENS 4 Zeichen länger als die längste falsche (am besten gleich lang oder kürzer).
  Keine Antwortposition öfter als 5-mal; verteile a über 0–3. Keine Antwort „alle oben“, keine Negationen in den Optionen.
- Format exakt wie in der Vorlage: `{ q: '…', opts: ['…','…','…','…'], a: 2, why: '…' }`, einfache Anführungszeichen im Text als ’ oder „…“ schreiben.

## 5. Nach dem Bauen prüfen (Pflicht, bis grün)

```bash
cd ~/self-learn/deep-learning-kurs
python3 tools/mathe.py kapitel-NN               # nur deine Seite; danach Seite nochmal auf kaputte Spans in Attributen/Code prüfen
~/.venvs/kurs/bin/python tools/pruefe.py kapitel-NN.html   # Server läuft auf 8766; prüft Überlauf, Labore, Quiz-Regeln, Video, Bilder, Konsole
```
Die Prüfung muss „Alles bestanden.“ melden. Dazu Screenshot der Seite mit allen Boxen offen bei 1200 px nach `belege/kapitel-NN-seite.png`
(Playwright, full_page) und mindestens drei Stellen anschauen: Überblick-SVG, ein Labor, eine Buchfigur. Sieht etwas falsch aus (abgeschnitten, leer, NaN,
Bild passt nicht zur Bildunterschrift), beheben. Bilder, die du nicht eingebunden hast, lässt du liegen (werden zentral aufgeräumt).

## 6. Rückmeldung

Am Ende in 6–10 Zeilen: Dateigröße, Anzahl Ebene-1-Boxen, Labore (Namen), Figuren und Folien eingebunden (Anzahl), Video-Zeitmarken (Anzahl),
Prüfergebnis, offene Punkte (z. B. Figur mit Person weggelassen, Folie unlesbar). Keine Dateien außer deiner Seite und ihrem Beleg-Screenshot anfassen.
