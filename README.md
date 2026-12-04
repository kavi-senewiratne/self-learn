# Self-Learn

Selbstlern-Kurse: eigene Lernseiten und Notebooks zu Kursen, die ich durchgearbeitet habe.

| Ordner | Kurs | Form |
|---|---|---|
| `validierung-kurs/` | Stanford AA228V *Algorithms for Validation* (Teil I) und CMU 16-883/16-886 *Provably Safe Robotics* (Teil II) | Deutschsprachige Lernseiten (HTML) mit Video-Zeitmarken, Buchfiguren, Quiz und Robotik-Brücke |
| `zero_to_hero/` | Andrej Karpathy, *Neural Networks: Zero to Hero* | Jupyter-Notebooks (micrograd, makemore: Bigram, MLP, WaveNet-Vorbereitung) |

## Starten

```bash
cd validierung-kurs && ./start.sh      # Lernseiten auf http://localhost:8765
jupyter lab zero_to_hero/              # Notebooks (venv ~/.venvs/jupyter, Alias jlab)
```

## Nicht im Repo

Die Vorlesungsfolien (`validierung-kurs/folien/`, Klon von smkatz12/aa228v-lectures ohne Lizenz) und die
Buch- und Paper-PDFs (`validierung-kurs/quellen/`) liegen nur lokal. Ohne `folien/` zeigen die Kapitelseiten
statt der Decks einen leeren Rahmen; der Rest funktioniert.
