# Self-Learn

Self-study courses: my own learning pages and notebooks for courses I worked through.

| Folder | Course | Form |
|---|---|---|
| `validierung-kurs/` | Stanford AA228V *Algorithms for Validation* (part I) and CMU 16-883 / 16-886 *Provably Safe Robotics* (part II) | German learning pages (HTML) with video timestamps, book figures, quizzes and a robotics bridge |
| `zero_to_hero/` | Andrej Karpathy, *Neural Networks: Zero to Hero* | Jupyter notebooks (micrograd, makemore: bigram, MLP, WaveNet preparation) |

## Run

```bash
cd validierung-kurs && ./start.sh      # learning pages on http://localhost:8765
jupyter lab zero_to_hero/              # notebooks (venv ~/.venvs/jupyter, alias jlab)
```

## Not in the repo

The lecture decks (`validierung-kurs/folien/`, a clone of smkatz12/aa228v-lectures without a licence) and the
book and paper PDFs (`validierung-kurs/quellen/`) stay local. Without `folien/` the chapter pages show an empty
frame instead of the decks; everything else works.
