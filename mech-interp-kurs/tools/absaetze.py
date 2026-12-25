#!/usr/bin/env python3
"""List paragraphs that are too long to read comfortably (Kavi, 2026-12-24: long blocks are hard to read).
Rule: a <p> outside quiz/figcaption/.lead holds at most 340 characters of text; a <li> at most 300.
    python3 tools/absaetze.py kapitel-01.html [...]      # exit 1 if any offender
"""
import re, sys, html, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P_MAX, LI_MAX = 340, 300

def offenders(path):
    s = open(path, encoding="utf-8").read()
    s = re.sub(r"<script.*?</script>|<style.*?</style>|<figcaption.*?</figcaption>|<svg.*?</svg>", lambda m: "\n" * m.group(0).count("\n"), s, flags=re.S)
    out = []
    for tag, mx in (("p", P_MAX), ("li", LI_MAX)):
        for m in re.finditer(rf"<{tag}(\s[^>]*)?>(.*?)</{tag}>", s, flags=re.S):
            attrs = m.group(1) or ""
            if tag == "p" and ("lead" in attrs or "why" in attrs): continue
            if tag == "li" and 'class="ov"' in s[max(0, m.start() - 400):m.start()] and "<ul class=\"ov\">" in s[max(0, m.start() - 4000):m.start()]: pass
            t = html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip()
            t = re.sub(r"\s+", " ", t)
            if len(t) > mx:
                line = s.count("\n", 0, m.start()) + 1
                out.append((line, tag, len(t), t[:70]))
    return out

if __name__ == "__main__":
    bad = 0
    for page in sys.argv[1:]:
        offs = offenders(os.path.join(ROOT, page))
        print(f"== {page}: {len(offs)} zu lange Absätze/Punkte")
        for line, tag, n, t in offs: print(f"  Zeile {line} <{tag}> {n} Zeichen: {t}…")
        bad += len(offs)
    sys.exit(1 if bad else 0)
