#!/usr/bin/env python3
"""Mockups A/B/C: Mathe-Symbole im Fließtext (X_S*, φ̇ ≤ 0, u(t)) sichtbar vom Text absetzen.
A = kursiv in der Textschrift. B = Mono-Box wie Code. C = Serif-Kursiv wie im Lehrbuch.
Alle drei: Unterstrich-Indizes werden echte Tiefstellungen (X_S → X<sub>S</sub>).
Erkenner: tools/mathe.py (Entscheidung B, 2026-12-04)."""
import re, pathlib, sys, time
root = pathlib.Path(__file__).resolve().parent.parent

import sys; sys.path.insert(0, str(root / 'tools'))
from mathe import mark_math   # same tokenizer as the pages

CSS = {
 'a': """/* A: kursiv in der Textschrift, echte Tiefstellung */
.m{font-style:italic;white-space:nowrap}
.m sub{font-style:normal;font-size:.72em;line-height:0;vertical-align:-.25em}""",
 'b': """/* B: Mono-Box wie Code, aufrecht */
.m{font-family:var(--mono);font-size:.86em;background:var(--sunk);border:1px solid var(--line);border-radius:4px;padding:.05em .3em;white-space:nowrap}
.m sub{font-size:.72em;line-height:0;vertical-align:-.25em}""",
 'c': """/* C: Serif-Kursiv wie im Lehrbuch, etwas größer, kein Kasten */
.m{font-family:"STIX Two Text","Times New Roman",Times,serif;font-style:italic;font-size:1.06em;white-space:nowrap}
.m sub{font-style:normal;font-size:.72em;line-height:0;vertical-align:-.25em}""",
}
if __name__ == '__main__':
    page = sys.argv[1] if len(sys.argv) > 1 else 'teil2-lektion-01'
    src = (root / f'{page}.html').read_text(encoding='utf-8')
    src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-|teil2-)', r'\1="../\2', src)
    v = str(int(time.time())); src = src.replace('../course.css"', f'../course.css?v={v}"').replace('../course.js"', f'../course.js?v={v}"')
    marked = mark_math(src)
    for k, title in [('a', 'Mockup A · Mathe kursiv'), ('b', 'Mockup B · Mathe als Mono-Box'), ('c', 'Mockup C · Mathe Serif-Kursiv')]:
        out = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', marked, count=1)
        out = out.replace('</head>', f'<style>{CSS[k]}</style>\n</head>')
        (root / 'design' / f'mockup-mathe-{k}.html').write_text(out, encoding='utf-8')
        print('geschrieben:', f'design/mockup-mathe-{k}.html')
    # Kontrolle: alle markierten Ausdrücke auflisten
    found = re.findall(r'<span class="m">(.*?)</span>', marked)
    print(len(found), 'Ausdrücke;', len(set(found)), 'verschiedene'); print('\n'.join(sorted(set(found), key=len)))
