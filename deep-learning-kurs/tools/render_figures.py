#!/usr/bin/env python3
"""Render the book figures from the pdf2htmlEX chapter pages in quellen/buch/ to bilder/buch/kapitel-NN/.

The page background PNG inside each pdf2htmlEX page holds only the graphics; the labels are HTML text.
So the script finds the figure regions in the background PNG and screenshots the rendered page (Playwright,
device scale 2) at those regions, which includes the text labels. Each region is matched to the next
"Figure N.M:" caption below it; regions above the same caption are merged (sub-figures).
Writes quellen/buch/figuren-NN.txt as an index (file, page, caption).

    python3 tools/render_figures.py 01 06        # only these chapters
    python3 tools/render_figures.py              # all
"""
import os, re, sys, io, base64, html
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "quellen", "buch")
CHAPTERS = {
    "01": "intro", "02": "linear_algebra", "03": "prob", "04": "numerical", "05": "ml", "06": "mlp",
    "07": "regularization", "08": "optimization", "09": "convnets", "10": "rnn", "11": "guidelines",
    "12": "applications", "13": "linear_factors", "14": "autoencoders", "15": "representation",
    "16": "graphical_models", "17": "monte_carlo", "18": "partition", "19": "inference", "20": "generative_models",
}
MARGIN, GAP, MAXW = 30, 25, 1600


def regions_of(png_b64):
    """Figure regions (x0, y0, x1, y1) in image pixels, thin full-width rules masked out."""
    im = Image.open(io.BytesIO(base64.b64decode(png_b64))).convert("L")
    W, H = im.size
    px = im.load()
    rows = [0] * H
    for y in range(H):
        n = 0
        for x in range(W):
            if px[x, y] < 225: n += 1
        rows[y] = n
    # mask thin wide rules (page header line, table rules)
    y = 0
    while y < H:
        if rows[y] > 0.5 * W:
            y2 = y
            while y2 + 1 < H and rows[y2 + 1] > 0.5 * W: y2 += 1
            if y2 - y + 1 <= 4:
                for k in range(y, y2 + 1): rows[k] = 0
            y = y2 + 1
        else: y += 1
    # split rows into bands separated by gaps
    bands, start, blank = [], None, 0
    for y in range(H + 1):
        on = y < H and rows[y] > 0
        if on:
            if start is None: start = y
            blank = 0
        elif start is not None:
            blank += 1
            if blank >= GAP or y == H:
                bands.append((start, y - blank + 1 if y < H else y)); start = None; blank = 0
    out = []
    for y0, y1 in bands:
        if y1 - y0 < 30: continue
        xs = [x for x in range(W) if any(px[x, yy] < 225 for yy in range(y0, y1, 2))]
        if not xs or max(xs) - min(xs) < 40: continue
        out.append((min(xs), y0, max(xs), y1))
    return (W, H), out


def caption_text(lines, i):
    out = [lines[i]]
    for l in lines[i + 1:i + 6]:
        if out[-1].rstrip().endswith("."): break
        out.append(l)
    return " ".join(out)


def render(pw, nn, name):
    src = os.path.join(SRC, name + ".html")
    out_dir = os.path.join(ROOT, "bilder", "buch", f"kapitel-{nn}")
    os.makedirs(out_dir, exist_ok=True)
    s = open(src, encoding="utf-8", errors="replace").read()
    pages = re.split(r'<div id="pf([0-9a-f]+)" class="pf ', s)
    page_imgs = {}
    for i in range(1, len(pages), 2):
        pid, body = pages[i], pages[i + 1]
        imgs = re.findall(r'<img class="bi[^"]*"[^>]*src="data:image/png;base64,([^"]+)"', body)
        if imgs: page_imgs[pid] = imgs
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 1100, "height": 1400}, device_scale_factor=2)
    pg = ctx.new_page()
    pg.goto("file://" + src, wait_until="load")
    pg.add_style_tag(content="#sidebar{display:none}#page-container{position:static!important;overflow:visible!important}.pc{display:block!important}.pf{margin:0 auto}")
    pg.wait_for_timeout(800)
    index, n = [], 0
    for pid, b64s in page_imgs.items():
        el = pg.locator(f"#pf{pid}")
        box = el.bounding_box()
        if not box: continue
        # the background images are placed by x/y/w/h classes, not page-sized: map image pixels to each img's own rect
        rects = pg.evaluate(f"""() => {{ const p = document.getElementById('pf{pid}'), r0 = p.getBoundingClientRect();
            return [...p.querySelectorAll('img.bi')].map(i => {{ const r = i.getBoundingClientRect(); return [r.left - r0.left, r.top - r0.top, r.width, r.height]; }}); }}""")
        regs = []
        for b64, (rx, ry, rw, rh) in zip(b64s, rects):
            (W, H), rr = regions_of(b64)
            for (x0, y0, x1, y1) in rr:
                regs.append((rx + x0 * rw / W, ry + y0 * rh / H, rx + x1 * rw / W, ry + y1 * rh / H))
        if not regs: continue
        pageno = int(pid, 16)
        caps = pg.evaluate(f"""() => {{ const p = document.getElementById('pf{pid}'), r0 = p.getBoundingClientRect();
            return [...p.querySelectorAll('.t')].filter(t => /^Figure \\d+\\.\\d+:/.test(t.textContent.trim())).map(t => {{ const r = t.getBoundingClientRect(); return {{top: r.top - r0.top, text: t.textContent.trim()}}; }}); }}""")
        caps.sort(key=lambda c: c["top"])
        texts = pg.evaluate(f"""() => {{ const p = document.getElementById('pf{pid}'), r0 = p.getBoundingClientRect();
            return [...p.querySelectorAll('.t')].map(t => {{ const r = t.getBoundingClientRect(); return [r.left - r0.left, r.top - r0.top, r.right - r0.left, r.bottom - r0.top, t.textContent.trim().length]; }}).filter(t => t[4] > 0); }}""")
        # body-text lines: pdf2htmlEX splits a line at font changes (math), so merge pieces on the same baseline;
        # axis tick rows ("3 4 5 6") can be wide too, so a body line must also carry enough characters
        lines_by_top = {}
        for t in texts:
            key = round(t[1] / 3)
            l = lines_by_top.setdefault(key, [t[0], t[1], t[2], t[3], 0])
            l[0], l[1], l[2], l[3], l[4] = min(l[0], t[0]), min(l[1], t[1]), max(l[2], t[2]), max(l[3], t[3]), l[4] + t[4]
        # body lines are dense (about 5.5 px per character at 600 px page width); tick rows are sparse
        wide = [l for l in lines_by_top.values()
                if l[2] - l[0] > 0.6 * box["width"] and l[4] >= 40 and (l[2] - l[0]) / l[4] < 7.5 * box["width"] / 600]
        groups = {}
        for (cx0, cy0, cx1, cy1) in regs:
            cap = next((c for c in caps if c["top"] > cy1 - 6), None)
            key = cap["text"][:40] if cap else f"p{pageno}-{len(groups)}"
            g = groups.setdefault(key, {"box": [cx0, cy0, cx1, cy1], "cap": cap})
            g["box"] = [min(g["box"][0], cx0), min(g["box"][1], cy0), max(g["box"][2], cx1), max(g["box"][3], cy1)]
        shot = os.path.join(out_dir, f"_page-{pageno}.png")
        el.screenshot(path=shot)
        full_im = Image.open(shot)
        fx, fy = full_im.width / box["width"], full_im.height / box["height"]
        for k, (key, g) in enumerate(groups.items()):
            x0, y0, x1, y1 = g["box"]
            # vertical bounds: body text lines (wide) above and below, caption below
            above = [t[3] for t in wide if t[3] <= y0 + 4]
            below = [t[1] for t in wide if t[1] >= y1 - 4]
            # descenders of the body line above reach below its box (+6); the page header rule sits above y=44
            y0 = max(0, y0 - MARGIN, (max(above) + 6) if above else 0, 44 if y0 > 50 else 0)
            y1b = min(box["height"], y1 + MARGIN, (min(below) - 3) if below else box["height"])
            if g["cap"] and g["cap"]["top"] - 3 < y1b: y1b = max(y1 + 2, g["cap"]["top"] - 3)
            # axis titles and tick rows sit below the graphics: take label lines down to the caption (or next body line)
            limit = min(g["cap"]["top"] if g["cap"] else box["height"], (min(below) if below else box["height"]))
            labels_below = [t[3] for t in texts if t[1] >= y1 - 2 and t[3] <= limit - 2 and t[1] <= y1b + 40
                            and not any(t[1] >= w[1] - 1 and t[3] <= w[3] + 1 for w in wide)]
            if labels_below: y1b = min(limit - 1, max(y1b, max(labels_below) + 3))
            # horizontal bounds: include labels (narrow text lines) that lie in the figure's vertical span
            for t in texts:
                if not any(t[1] >= w[1] - 1 and t[3] <= w[3] + 1 for w in wide) and t[1] >= y0 - 2 and t[3] <= y1b + 2:
                    x0, x1 = min(x0, t[0]), max(x1, t[2])
            x0, x1 = max(0, x0 - 14), min(box["width"], x1 + 14)
            if x1 - x0 < 40 or y1b - y0 < 30: continue
            m = re.match(r"Figure (\d+)\.(\d+):", g["cap"]["text"]) if g["cap"] else None
            fname = f"fig-{m.group(1)}-{m.group(2)}.png" if m else f"seite-{pageno:03d}-{k + 1}.png"
            path = os.path.join(out_dir, fname)
            im = full_im.crop((round(x0 * fx), round(y0 * fy), round(x1 * fx), round(y1b * fy)))
            if im.width > MAXW: im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
            im.save(path, optimize=True)
            cap = g["cap"]["text"] if g["cap"] else "(ohne Bildunterschrift, evtl. Tabelle oder Fortsetzung)"
            index.append(f"{fname} | Seite {pageno} | {im.width}x{im.height} | {cap}")
            n += 1
        os.remove(shot)
    b.close()
    # fuller caption text from the text file
    txt = open(os.path.join(SRC, name + ".txt"), encoding="utf-8").read().split("\n")
    full = {}
    for i, l in enumerate(txt):
        m = re.match(r"Figure (\d+\.\d+):", l)
        if m: full[m.group(1)] = caption_text(txt, i)
    lines = []
    for e in index:
        m = re.match(r"fig-(\d+)-(\d+)\.png", e)
        if m and f"{m.group(1)}.{m.group(2)}" in full:
            e = e.rsplit(" | ", 1)[0] + " | " + full[f"{m.group(1)}.{m.group(2)}"]
        lines.append(e)
    open(os.path.join(SRC, f"figuren-{nn}.txt"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print(f"Kapitel {nn} ({name}): {n} Abbildungen -> bilder/buch/kapitel-{nn}/")


if __name__ == "__main__":
    only = sys.argv[1:]
    with sync_playwright() as pw:
        for nn, name in CHAPTERS.items():
            if not only or nn in only: render(pw, nn, name)
