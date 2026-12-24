# Validierungskurs – Quellen, Stand, Regeln (für jeden neuen Chat zuerst lesen)

Ort: `~/self-learn/validierung-kurs/` (Symlink `~/validierung-kurs`). Start: `./start.sh` → http://localhost:8765.
Allgemeine Bauregeln stehen in `../CLAUDE.md`, Befehle in `README.md`. Diese Datei sagt, WO die Quellen liegen
und WIE WEIT der Kurs ist. Beim Weiterbauen hier den Stand fortschreiben.

## Stand (2026-12-24)

- 2026-12-24: Was-wäre-wenn-Fragen (Auftrag Kavi: „zum Wissen testen sind What-if-Fragen sehr gut“). Jede der 25 Seiten hat jetzt
  15 Quizfragen: die 10 Szenario-Fragen unverändert, dazu als Frage 11–15 fünf Fragen, die wörtlich mit „Was wäre, wenn“ beginnen
  (eine Bedingung des Kapitels wird geändert, gefragt ist die Folge; `why` nennt Folge + Denkmuster). Regel ab jetzt für jede
  neue Seite. `tools/pruefe.py` verlangt 15 Fragen, ≥5 Was-wäre-wenn am Ende, höchstens 5 richtige Antworten pro Position.
  Gesamtlauf grün bis auf den Altfall Lektion 1 (Video-Überblick 6 Einträge). Fund nebenbei gefixt: Lektion 11, Balance-Labor,
  „kleines h macht den Streifen schmaler“ war falsch (haltbare Geschwindigkeit = ω·L/2, also breiter).
  Syflo-Fassung (`build_syflo.py` liest `window.QUIZ`, also generisch) NICHT neu gebaut/getauscht, nur auf Wunsch.

- 2026-12-15: Alle restlichen Seiten gebaut (Auftrag Kavi: „den Rest der Vorlesungen bauen“): Teil I Kapitel 3–12 und
  `zusatz.html`, Teil II Lektion 3–11; je eine Seite pro Unteragent nach gemeinsamem Brief (Aufbau wie Kapitel 2 bzw.
  Lektion 2, ≥2 Labore, 10 Szenario-Fragen, Quellenvergleich/Brücke in Teil II). Startseite: alle Karten „Bereit“.
  Prüfungen: `mathe.py` idempotent, `pruefe.py` über alle 25 Seiten grün bis auf einen Altfall (Lektion 1: Video-Überblick
  hat 6 statt ≥10 Einträge, Stand 2026-12-14, Transkript nicht nachholbar), `build_syflo.py` alle, `pruefe_syflo.py` alle.
  Teil I Kapitel 1/2 inhaltlich unverändert (nur `mathe.py` in Kapitel 2: Taste „P“ wie in Kapitel 1 markiert).
  Syflo-Upload der 20 neuen Seiten NICHT gemacht (nur auf Wunsch, Rezept in README).
  Quellen neu lokal: alle 17 AA228V-Transkripte `quellen/transkripte/NN-<id>.txt` (YouTube sperrte danach die IP, daher
  Teil II ohne `#player`/Zeitmarken), Buchtext `quellen/buch/kap-NN.txt`, Liu-/Bajcsy-PDFs in `quellen/teil2/`.
  Werkzeuge: `build_syflo.py` kennt `zusatz` und Lektion 3–11 (`unlink_pages`), `pruefe.py` ohne Pflicht-Video/-Deck,
  `mathe.py` alle Seiten per Glob, `render_folien.py` rendert explizite Nummern, `course.css` `.controls label` umbrechbar.

- 2026-12-14: Quizze Teil II Lektion 1/2 neu: 20 Szenario-Fragen (Denkmuster statt Abfrage, Anlass: „Welche Aufgabe gehört
  zu Teil II?“). Regel ab jetzt für jede Lektion: jede Frage stellt eine Situation (Zahl, Vorschlag eines Kollegen, Befund)
  und fragt, was folgt; `why` nennt das Denkmuster. Syflo-Fassung gebaut (`syflo-upload/`), Tausch offen (nur auf Wunsch).
  2026-12-15 mit Kavis OK auch Teil I Kapitel 1/2: 20 Szenario-Fragen, Playwright grün, Syflo-Fassung gebaut, Tausch offen.

- 2026-12-14: Formel-Absätze in Teil II Lektion 1/2 als `.eq`-Zeilen umgebaut (16 Stellen, Variante A) und in Syflo getauscht
  (17 Markierungen erhalten). Offen, erst nach OK: Teil I `kapitel-01.html:600` (Pendel-Dynamik), `kapitel-02.html:199, 246, 585`.

- **Gebaut:** Teil I Kapitel 1–12 + Zusatz (`kapitel-NN.html`, `zusatz.html`), Teil II Lektion 1–11 (`teil2-lektion-NN.html`), Übersicht `index.html`.
- **Offen, in dieser Reihenfolge, jeweils erst nach Kavis OK:**
  1. Schritt 3: Teil I Kapitel 1/2 anpassen (Box „Dazu passt aus Teil II“, Abschnitt Sicherheitsfilter kürzen mit Verweis
     auf Lektion 3, Zeile CMU 16-886 im Kursvergleich). Vorher Diff zeigen, dann bauen, dann neu prüfen.
  2. Syflo-Upload/-Tausch der 20 neuen Seiten (Rezept in README); Teil II ohne Zeitmarken, sobald Transkripte wieder abrufbar.
- **Lektionsplan Teil II** (Titel, Inhalt, Zuordnung zu Teil I) steht fertig in `index.html` (Gruppen Teil E–G
  und Tabelle „Empfohlene Reihenfolge“). Neue Lektion: Eintrag dort von `.ch.soon` „Folgt“ auf `ready` „Bereit“ setzen.

## Quellen Teil I (Sicherheit prüfen)

| Was | Lokal | Herkunft |
|---|---|---|
| Buch *Algorithms for Validation* (Kochenderfer, Katz, Corso, Moss) | `quellen/val.pdf` | https://algorithmsbook.com/validation/ (CC BY-NC-ND, nur in eigenen Worten) |
| Buchfiguren | `quellen/val-figures.pdf` → `bilder/buch/` (SVG, große als PNG/WebP) | Repo `algorithmsbooks/validation-figures` (MIT) |
| Folien Sydney Katz | `folien/` = Klon `smkatz12/aa228v-lectures`, Decks `folien/lectures/<NN-name>/`; gerendert nach `bilder/folien/kapitel-NN/` (`tools/render_folien.py`, Auswahl `tools/folien_auswahl.py`) | https://smkatz12.github.io/aa228v-lectures/ (keine Lizenz, nur privat) |
| Vorlesungsvideos AA228V Winter 2025 | nicht lokal, nie herunterladen | YouTube-Playlist `PLoROMvodv4rOq1LMLI8U7djzDb8--xpaC`; nur Video 1 einbettbar (`NO_EMBED` in `course.js`) |
| Transkripte | venv `~/.venvs/kurs`, `youtube-transcript-api` (`api.fetch(id)`) | echte Zeitmarken nur aus dem Transkript |
| Kurswebsite (Projekte 0–3, alte Quizze) | – | https://aa228v.stanford.edu/ |
| Robotik-Brücke | `quellen/papers/2602.06971.pdf` Manganaris et al. (TMLR 2026); `quellen/papers/2609.09250.pdf` *No Free Checker*; Luckcuck et al. nur verlinkt (arXiv 1807.00048) | arXiv |

## Quellen Teil II (Sicherheit einbauen)

| Was | Lokal | Herkunft |
|---|---|---|
| CMU 16-883 *Provably Safe Robotics* (Changliu Liu) | `quellen/teil2/liu-L01-overview.pdf`, `liu-L02-robot-safety-real-world.pdf`, `liu-L03-safe-control.pdf` | Kursseite https://icontrol.ri.cmu.edu/course/16-883spring2025.html (2024: `…16-883spring2024.html`); Folien aus Box https://cmu.app.box.com/s/288ntd6tkrvg6m20z4p6aeyhi7eclajr (keine Lizenz, nur privat; weitere Vorlesungen bei Bedarf von dort holen) |
| 16-714 Vorlesung 24 (Lyapunov) | noch nicht geladen | Box https://cmu.app.box.com/s/eu7g4hhfhx8o91997x2v41mtz3c64zs4 |
| Liu, Vortrag „Scaling Robot Safety“ | `quellen/teil2/liu-talk-scaling-robot-safety.pdf` | Google Slides `17SGhvRGSYzY7gPTW6RZNI5jtvYSo1xyG05bEV9HRCrE`; Video Princeton YouTube `x4tladU50lU` (Zeitmarken in L1/L2) |
| CMU 16-886 *Embodied AI Safety* (Andrea Bajcsy) | `quellen/teil2/bajcsy-16886-L01-sequential-decision-making.pdf`, `…L02-safety-filtering.pdf`, `…L03-04-safety-filter-synthesis.pdf` | https://abajcsy.github.io/embodied-ai-safety/ (keine Lizenz, nur privat) |
| Hsu, Hu, Fisac: *The Safety Filter* (Übersichtsarbeit, Rahmen für alle Lektionen) | `quellen/papers/2309.05837.pdf` | arXiv 2309.05837 |
| SPARK (Intelligent Control Lab) | – | https://github.com/intelligent-control-lab/spark, Video `vIzeQ31YbCM`; Laborvideo `hEgJOmRkAKg` in L1 |
| Vergleichskurse | – | Stanford AA 276 (Bulletin 2269891), USC EE 599 (Lehrplan-PDF beim Bau nicht erreichbar), ETH RTAI https://www.sri.inf.ethz.ch/teaching/rtai25, UIUC ECE 484, UT Austin Topcu ASE 396 |

Gerenderte Folien Teil II: `tools/render_folien_teil2.py` → `bilder/folien/teil2/<deck>/` (liu-l1, liu-l2, liu-l3, scaling,
bajcsy-l2, bajcsy-l34). Auswahl im Skript; keine Folien mit Fotos von Personen. Bildunterschrift kurz:
„Quelle: Liu, 16-883 L3.“ / „Quelle: Bajcsy, 16-886 L2.“ / „Quelle: Liu, Vortrag „Scaling Robot Safety“.“

## Regeln aus Kavis Aufträgen (2026-12-04)

- Nur die beauftragten Lektionen bauen, dann Zwischenbericht und HALT; Teil I nie ohne OK anfassen.
- Nichts außerhalb von `~/validierung-kurs/` ändern; `~/syflo` nur lesen. Syflo-Datenbank nur auf ausdrücklichen Wunsch (Tausch/Upload).
- Keine Videos herunterladen, keine Fotos von Personen, Box-Folien nur privat (Lizenzsatz einmal im Footer, nicht an jeder Folie).
- Keine Emojis, Lucide-Icons; Labs mit Playwright prüfen (`tools/pruefe_syflo.py`; Lab-Check liest nur das ERSTE `.readout`,
  Lab-Screenshots brauchen `scroll_into_view_if_needed`).
- Zahlen in Beispielen nachrechnen; Zuordnungen, die nicht aus den Quellen stammen, als eigene Einordnung kennzeichnen.

## Syflo (Dev-Instanz, Port 3001, DB `~/.syflo/syflo.db`, Tabelle `html_sources`)

| Quelle | ID |
|---|---|
| Übersicht (Titel dort noch „Validierungskurs für Robotik“) | `5d990293-b2f5-4311-ad5b-4a42864febeb` |
| Kapitel 1 | `e3e58dea-8412-411d-b6a1-dd334f6b3fee` |
| Kapitel 2 | `c1ee7025-604e-4d91-8f90-0609e0f28e47` |
| Teil II Lektion 1 (Kavis Upload, mit Markierungen) | `ae04568f-5923-4a10-a8f3-53bcbf7edbdf` |
| Teil II Lektion 2 | `515f35ec-4b34-4867-89fc-e4fefd52188d` |

Verwaist: `2ae65e79-77b8-49ae-9b3e-8c52b995a05c` (Lektion 1 per API, kein Chat, keine Markierungen); Löschen nur nach Kavis OK.
Neue Fassung = `tools/syflo_swap.js <id> <datei>` (Node 22), nie neu hochladen. Neue Lektion einmalig per API, siehe README.
Falle beim Tausch: Markierungen zitieren den extrahierten Text; seit der Mathe-Box (2026-12-04) liest Syflo `X_S` als `XS`
(`<sub>`), ein Anker mit `X_S` muss vorher in `html_highlights.anchor_json` angepasst werden (einmal gemacht, Lektion 1).
