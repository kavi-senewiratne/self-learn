# Self-Learn

Self-study courses: my own learning pages and notebooks for courses I worked through.

| Folder | Course | Form |
|---|---|---|
| `validierung-kurs/` | Stanford AA228V *Algorithms for Validation* (part I) and CMU 16-883 / 16-886 *Provably Safe Robotics* (part II) | German learning pages (HTML) with video timestamps, book figures, quizzes and a robotics bridge |
| `mech-interp-kurs/` | Stanford CS 221M *Mechanistic Interpretability*, Northeastern CS 7180 *Neural Mechanics* (Bau), ARENA, Anthropic Transformer Circuits | German learning pages (HTML) with video timestamps, slides, SVG figures, interactive labs, quizzes and a robotics bridge |
| `deep-learning-kurs/` | Goodfellow, Bengio, Courville, *Deep Learning* (MIT Press 2016, deeplearningbook.org) | German learning pages (HTML), one per chapter, with book figures, the authors' slides, interactive labs, quizzes and a robotics bridge |
| `zero_to_hero/` | Andrej Karpathy, *Neural Networks: Zero to Hero* | Jupyter notebooks (micrograd, makemore: bigram, MLP, WaveNet preparation) |

## Run

```bash
cd validierung-kurs && ./start.sh      # learning pages on http://localhost:8765
cd mech-interp-kurs && ./start.sh      # learning pages on http://localhost:8767
cd deep-learning-kurs && ./start.sh    # learning pages on http://localhost:8766
jupyter lab zero_to_hero/              # notebooks (venv ~/.venvs/jupyter, alias jlab)
```

## Not in the repo

The lecture decks (`validierung-kurs/folien/`, a clone of smkatz12/aa228v-lectures without a licence) and the
book and paper PDFs (`validierung-kurs/quellen/`) stay local. Without `folien/` the chapter pages show an empty
frame instead of the decks; everything else works.
