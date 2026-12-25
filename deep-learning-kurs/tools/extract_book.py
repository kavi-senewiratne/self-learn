#!/usr/bin/env python3
"""Extract text (per page) and page background images from a pdf2htmlEX chapter page.
usage: extract_book.py chapter.html out_dir
writes out_dir/text.txt (pages separated by '\f=== page N ===') and out_dir/bg-NNN.png (autocropped, non-trivial only)
"""
import re, sys, os, html, base64, io
from PIL import Image, ImageChops
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
s = open(src, encoding='utf-8', errors='replace').read()
pages = re.split(r'<div id="pf[0-9a-f]+" class="pf ', s)[1:]
txt = []
nimg = 0
for i, p in enumerate(pages, 1):
    # text lines: div class="t ..." ... </div>
    lines = re.findall(r'<div class="t [^"]*"[^>]*>(.*?)</div>', p, flags=re.S)
    out_lines = []
    for l in lines:
        l = re.sub(r'<span class="_ [^"]*"> </span>', ' ', l)
        l = re.sub(r'<span class="_ [^"]*"></span>', '', l)
        l = html.unescape(re.sub(r'<[^>]+>', '', l))
        l = re.sub(r'[ \t]+', ' ', l).strip()
        if l: out_lines.append(l)
    txt.append(f'\f=== page {i} ===\n' + '\n'.join(out_lines))
    for m in re.finditer(r'<img class="bi[^"]*"[^>]*src="data:image/png;base64,([^"]+)"', p):
        try:
            im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB')
        except Exception as e:
            continue
        if im.height < 20: continue
        bg = Image.new('RGB', im.size, (255, 255, 255))
        diff = ImageChops.difference(im, bg)
        bbox = diff.getbbox()
        if not bbox: continue
        w, h = bbox[2]-bbox[0], bbox[3]-bbox[1]
        if w < 40 or h < 40: continue
        crop = im.crop((max(0,bbox[0]-6), max(0,bbox[1]-6), min(im.width,bbox[2]+6), min(im.height,bbox[3]+6)))
        crop.save(os.path.join(out, f'bg-{i:03d}.png'))
        nimg += 1
open(os.path.join(out, 'text.txt'), 'w', encoding='utf-8').write('\n'.join(txt))
print(f'{src}: {len(pages)} pages, {nimg} background images')
