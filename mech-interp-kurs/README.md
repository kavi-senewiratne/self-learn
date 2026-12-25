# Mech-Interp-Kurs

German learning pages on mechanistic interpretability, built from Stanford CS 221M, Northeastern CS 7180
(David Bau), ARENA and Anthropic's Transformer Circuits, with a robotics bridge (VLA policies) in every chapter.

```bash
./start.sh                                                      # http://localhost:8767
python3 tools/mathe.py                                          # wrap inline math after text edits (idempotent)
~/.venvs/kurs/bin/python tools/pruefe.py [kapitel-02.html]   # Playwright checks (all pages without args), proofs in belege/
python3 tools/absaetze.py kapitel-02.html                       # paragraph length rule
~/.venvs/kurs/bin/python tools/shots.py kapitel-02.html         # screenshot every lab and figure
python3 tools/render_folien.py --deck bau-w1 --pdf quellen/bau/week-1.pdf --pages 24   # slide images -> bilder/folien/
```

`quellen/` (slides, transcripts, papers of others; no licence) and `belege/` stay local. Sources and status: `CLAUDE.md`.
