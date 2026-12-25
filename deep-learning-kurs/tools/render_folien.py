#!/usr/bin/env python3
"""Render Ian Goodfellow's lecture slides (quellen/folien/*.pdf, from deeplearningbook.org/lecture_slides.html)
to bilder/folien/kapitel-NN/folie-NNN.webp (1280 px wide, WebP q82). All pages are rendered once; the chapter pages
embed the ones they need, unused files are removed afterwards by tools/aufraeumen.py. Private study use only.

    python3 tools/render_folien.py 06 09     # only these chapters
"""
import os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "quellen", "folien")
OUT = os.path.join(ROOT, "bilder", "folien")
OUT_W, QUALITY = 1280, 82
TMP = os.environ.get("TMPDIR") or "/tmp"
DECKS = {
    "01": ["01_intro.pdf"], "02": ["02_linear_algebra.pdf"], "03": ["03_prob.pdf"], "04": ["04_numerical.pdf"],
    "05": ["05_ml.pdf"], "06": ["06_mlp.pdf"], "07": ["07_regularization.pdf"],
    "08": ["sgd_and_cost_structure.pdf", "dls_2016.pdf", "batch_norm.pdf"],
    "09": ["09_conv.pdf"], "10": ["10_rnn.pdf"], "11": ["11_practical.pdf"], "12": ["12_applications.pdf"],
    "13": ["13_linear_factors.pdf"], "14": ["14_autoencoders.pdf"], "15": ["15_representation.pdf"],
    "16": ["16_graphical_models.pdf"], "17": ["17_monte_carlo.pdf"], "18": ["18_partition.pdf"],
}


def pages(pdf):
    out = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
    return int(next(l.split()[-1] for l in out.splitlines() if l.startswith("Pages")))


def render(nn):
    d = os.path.join(OUT, f"kapitel-{nn}")
    os.makedirs(d, exist_ok=True)
    for pdf in DECKS[nn]:
        prefix = "folie" if len(DECKS[nn]) == 1 else pdf.replace(".pdf", "").replace("_", "-")
        path = os.path.join(SRC, pdf)
        for p in range(1, pages(path) + 1):
            out = os.path.join(d, f"{prefix}-{p:03d}.webp")
            if os.path.exists(out): continue
            tmp = os.path.join(TMP, f"dlk-{nn}-{prefix}-{p:03d}")
            subprocess.run(["pdftoppm", "-r", "110", "-f", str(p), "-l", str(p), "-png", "-singlefile", path, tmp], check=True)
            im = Image.open(tmp + ".png").convert("RGB"); os.remove(tmp + ".png")
            w = min(OUT_W, im.width)
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            im.save(out, "WEBP", quality=QUALITY, method=4)
        print(f"kapitel-{nn}: {pdf} -> {prefix}-NNN.webp ({pages(path)} Folien)")


if __name__ == "__main__":
    only = sys.argv[1:]
    for nn in DECKS:
        if not only or nn in only: render(nn)
