# Checking Safety, Building In Safety – learning course

German-language learning course in two parts. **Part I "Sicherheit prüfen"** (checking safety) follows
*Algorithms for Validation* (Kochenderfer, Katz, Corso, Moss), the Stanford lecture AA228V and the slides by
Sydney Katz, with a robotics bridge. **Part II "Sicherheit einbauen"** (building in safety) follows CMU 16-883
"Provably Safe Robotics" (Changliu Liu), CMU 16-886 (Andrea Bajcsy), the survey by Hsu, Hu and Fisac and Liu's
talks; eleven lessons. All chapters (1–12 plus an addendum) and all eleven lessons are built (2026-12-15).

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

## Update in Syflo

Every file is its own HTML source in Syflo. A new version is not re-uploaded but swapped into the existing source with
`tools/syflo_swap.js` (highlights and chats survive; Node 22, Syflo may keep running). IDs as of 2026-12-04, see also `CLAUDE.md`:

```bash
NODE=~/.nvm/versions/node/v22.23.2/bin/node
$NODE tools/syflo_swap.js 5d990293-b2f5-4311-ad5b-4a42864febeb syflo-upload/00-uebersicht.html      # overview
$NODE tools/syflo_swap.js e3e58dea-8412-411d-b6a1-dd334f6b3fee syflo-upload/kapitel-01.html         # chapter 1
$NODE tools/syflo_swap.js c1ee7025-604e-4d91-8f90-0609e0f28e47 syflo-upload/kapitel-02.html         # chapter 2
$NODE tools/syflo_swap.js ae04568f-5923-4a10-a8f3-53bcbf7edbdf syflo-upload/teil2-lektion-01.html   # part II, lesson 1
$NODE tools/syflo_swap.js 515f35ec-4b34-4867-89fc-e4fefd52188d syflo-upload/teil2-lektion-02.html   # part II, lesson 2
```

A NEW lesson goes into Syflo once via the API (create chat, upload file); after that, swap:

```bash
cid=$(curl -s -X POST http://127.0.0.1:3001/api/chats -H 'content-type: application/json' -d '{"title":"Teil II · Lektion 3 · …"}' | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')
curl -s -X POST http://127.0.0.1:3001/api/html-sources -F "chat_id=$cid" -F "html=@syflo-upload/teil2-lektion-03.html;type=text/html"
```

Source IDs live in `~/.syflo/syflo.db`, table `html_sources` (port 3001 = Syflo dev instance).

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
