# Deep Learning – learning course

German-language learning pages for the textbook *Deep Learning* (Goodfellow, Bengio, Courville, MIT Press 2016,
free online at https://www.deeplearningbook.org/). One page per chapter (20), each with an overview, the lecture video
of the authors where one exists, the authors' slides, collapsible content in three levels with interactive labs, limits,
a robotics bridge (what the chapter means for learned humanoid policies), PhD ideas, a 15-question quiz, exercises and a glossary.
Same layout and shared `course.css` / `course.js` as the sister course `validierung-kurs/`.

## Run

```bash
./start.sh          # python3 -m http.server 8766, opens index.html
```

## Build tools

```bash
python3 -I tools/extract_book.py quellen/buch/mlp.html /tmp/x       # text + raw background images of one chapter page
~/.venvs/kurs/bin/python tools/render_figures.py 06                    # book figures -> bilder/buch/kapitel-06/, index quellen/buch/figuren-06.txt
python3 tools/render_folien.py 06                                      # slides -> bilder/folien/kapitel-06/folie-NNN.webp
python3 tools/mathe.py                                                 # mark inline maths (idempotent)
~/.venvs/kurs/bin/python tools/pruefe.py kapitel-06.html               # Playwright check (server must run)
python3 tools/aufraeumen.py                                            # delete slide/figure images no page links to
```

## Not in the repo

`quellen/` (the book's HTML pages and text, the slide PDFs, video transcripts) and `belege/` (screenshots) stay local:
the book is copyrighted (MIT Press), the slides carry no licence. The rendered figures and slides in `bilder/` are kept
for private study only.
