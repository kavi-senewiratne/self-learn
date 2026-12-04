# Checking Safety, Building In Safety – learning course

German-language learning course in two parts. **Part I "Sicherheit prüfen"** (checking safety) follows
*Algorithms for Validation* (Kochenderfer, Katz, Corso, Moss), the Stanford lecture AA228V and the slides by
Sydney Katz, with a robotics bridge. **Part II "Sicherheit einbauen"** (building in safety) follows CMU 16-883
"Provably Safe Robotics" (Changliu Liu), CMU 16-886 (Andrea Bajcsy), the survey by Hsu, Hu and Fisac and Liu's
talks; eleven lessons, lessons 1 and 2 are built.

## Run

```bash
./start.sh
```

The script starts `python3 -m http.server 8765` in this folder and opens
<http://localhost:8765/index.html>. Over `http://localhost` the YouTube embeds load reliably;
from a `file://` page YouTube often returns "error 153".

**Embedding blocked:** Stanford Online allows embedding only for the first lecture video
(oEmbed status 200), not for the other 16 (status 401, `playableInEmbed: false`; checked 2026-11-27).
For those videos the page shows a preview card, and the timestamps open YouTube at that position
in a new tab. The list is in `course.js` (`NO_EMBED`).
The embedded slide decks load React from unpkg.com and fonts from Google Fonts,
so an internet connection is needed.

## Syflo version (one file per chapter or lesson)

```bash
python3 build_syflo.py teil2-lektion-01 teil2-lektion-02 uebersicht   # only part II and overview
python3 build_syflo.py                                                # everything: kapitel-01, kapitel-02, lessons, overview
python3 tools/pruefe_syflo.py syflo-upload/teil2-lektion-01.html syflo-upload/00-uebersicht.html   # Playwright check
python3 tools/pruefe_syflo.py                                         # no arguments: only kapitel-*.html
```

Output: `syflo-upload/00-uebersicht.html` (start page), `kapitel-NN.html` (part I), `teil2-lektion-NN.html` (part II).
The slides for part II are rendered once by `tools/render_folien_teil2.py` from the PDFs in `quellen/teil2/` to
`bilder/folien/teil2/<deck>/` (selection in the script; no slides with photos of people).

`build_syflo.py` is repeatable (same sources, byte-identical output). It inlines CSS, JS, images (data URIs),
book figures (inline SVG, large point clouds as WebP) and the rendered slides, turns every collapsible title into
a real heading (h3/h4) and writes the quiz questions statically into the HTML so the Syflo chat can read them.
Slides are rendered once by `tools/render_folien.py` from the local deck to `bilder/folien/` (selection and
captions in `tools/folien_auswahl.py`); the server must be running for that.

## Structure

| Path | Content |
|---|---|
| `index.html` | Start page with learning path |
| `kapitel-NN.html` | Part I: one page per book chapter |
| `teil2-lektion-NN.html` | Part II: one page per lesson (slides as `<figure class="slide">`, labs as inline script) |
| `course.css`, `course.js` | Shared stylesheet and logic (depth switch, quiz, labs, video, slides) |
| `folien/` | Local clone of the slide repo `smkatz12/aa228v-lectures`; chapter decks under `folien/lectures/<NN-name>/` (not in git) |
| `bilder/kapitel-NN/` | Local copies of the slide images that appear in the text |
| `bilder/buch/` | Book figures as SVG from `validation-figures` (MIT licence) |
| `quellen/` | Book PDF and figures PDF for reading (not part of the pages); `quellen/teil2/` the slide PDFs by Liu and Bajcsy (not in git) |
| `tools/pruefe.py` | Check script for the server version: `python3 tools/pruefe.py [kapitel-01.html …]` |
| `build_syflo.py`, `syflo-upload/` | Build and output of the Syflo version; `tools/pruefe_syflo.py` checks it (output not in git) |
| `bilder/folien/` | Rendered slides (WebP): `kapitel-NN/` from the Katz decks, `teil2/<deck>/` from the PDFs |
| `belege/` | Screenshots from the check (video and slide deck loaded) |
| `.backup/` | Originals of the three starting files from 2026-11-27 (not in git) |

## Licences

- Book: CC BY-NC-ND. The pages summarise in their own words.
- Book figures: MIT licence (repo `algorithmsbooks/validation-figures`).
- Slide repo: no licence file, so mirrored for private study only. Do not redistribute.
- Slides by Liu (16-883, talks) and Bajcsy (16-886): no licence, private use only; no photos of people embedded.
- Colour scheme: light/dark/system switch on the start page and in part II (`.theme`, choice in localStorage under `theme`).
