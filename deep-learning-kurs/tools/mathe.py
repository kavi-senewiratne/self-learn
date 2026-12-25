#!/usr/bin/env python3
"""Mark inline maths in the course pages: wraps runs like X_S*, φ̇ ≤ 0, u(t) in <span class="m">…</span>,
turns underscore indices into <sub> and ^ into <sup>. Idempotent: existing .m spans are left alone.
Text inside script/style/svg/code/pre/a/summary/title, display lines <span class="eq"> and all attributes stays untouched.

    python3 tools/mathe.py                 # rewrite all pages in place
    python3 tools/mathe.py --list PAGE…    # only list what would be marked
"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
PAGES = sorted(f.stem for f in root.glob('*.html') if f.stem == 'index' or f.stem.startswith(('kapitel-', 'teil2-lektion-', 'zusatz')))

GREEK = 'α-ωΑ-Ω'
LATIN = 'A-Za-zÀ-ÖØ-öø-ÿ'                       # without × and ÷ (U+00D7, U+00F7)
SYM = 'ℝℕℤ∞'
ACC = '̂̃̄̇̈'            # hat, tilde, bar, dot, double dot
SUB = '₀-₉ᵢₖₙₘₕₐₑₒₓₗₚₛₜⱼᵣᵤᵥ'
SUP = '¹²³⁰-⁾ⁿ′″ᵀᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ'
IDX = rf'(?:_(?:\((?:\([^()\s]*\)|[^()\s])+\)|[A-Za-z0-9+\-]+)|[{SUB}]+)'   # one nested bracket level: x_(η_(j+1))
EXP = rf'(?:\^(?:\((?:\([^()]*\)|[^()])+\)|\d+,\d+|[A-Za-z0-9]+))'   # X^((train))
TAIL = rf'{IDX}?{EXP}?\*?[{SUP}]*'
# Latin single letter: not inside a word, not glued to a digit (L3) or a hyphen (V-Modell)
LAT = rf'(?<![{LATIN}])(?<!-)[{LATIN}][{ACC}]?{TAIL}(?![{LATIN}\d-])'
GRK = rf'[{GREEK}{SYM}][{ACC}]?{TAIL}'                 # no look-behind: kθ̇², 2θθ̇ are implicit products
FUN = r'(?<![A-Za-z])(?:max|min|sup|inf|sin|cos|tan|exp|log|sign|arg)(?:_(?:\([^()\s]+\)|[A-Za-z0-9]+))?(?![A-Za-z])'   # min_(x∈S)
NUM = rf'\d+(?:[.,]\d+)?[{SUP}]*'
ATOM = rf'(?:{FUN}|{LAT}|{GRK}|{NUM})'
OP = r'(?: ?(?:=|≤|≥|≠|&lt;|&gt;|∈|∉|⊆|⊂|∩|∪|−|\+|±|·|×|/|:|;|,|→|↦|≈|~| \| ) ?)'
BR = r'[(){}\[\]|]'
TOKEN = rf'(?:{ATOM}|{OP}|{BR}|[{SUP}]|√|∂{TAIL}|∇{TAIL}|…| )'   # ∇_x f(x), ∇_(θ)
RUN = re.compile(rf'{TOKEN}+')
HASVAR = re.compile(rf'[{LATIN}{GREEK}{SYM}√∂∇]')
UNIT = re.compile(r'(?<=[\d}]) ?(?:m/s²|m/s|km/h|m|s|kg|N|rad|Hz|ms)$')
ONLYUNIT = re.compile(r'^(?:m/s²|m/s|km/h|kg|rad|Hz|ms)$')
PAIRS = {'(': ')', '[': ']', '{': '}'}
BEFORE_LABEL = re.compile(r'(?:Teil|Block|Blöcken|Blöcke|bis|Variante|Gruppe|Anhang|Abschnitt|Stufe|Fall) $')

def balance(s):
    """Drop a closer that has no opener (and everything before it) and an opener that is never closed (and everything after it)."""
    closers = {c: o for o, c in PAIRS.items()}
    while True:
        stack, cut = [], None
        for i, ch in enumerate(s):
            if ch in PAIRS: stack.append((ch, i))
            elif ch in closers:
                if stack and stack[-1][0] == closers[ch]: stack.pop()
                else: cut = ('left', i); break
        if cut:   # unmatched closer: keep the side that still holds a variable („Mensch x_H)“ keeps x_H, „Teil 1) x“ keeps x)
            left, right = s[:cut[1]].rstrip(), s[cut[1] + 1:].lstrip()
            s = left if HASVAR.search(left) else right; continue
        if stack: s = s[:stack[0][1]].rstrip(); continue
        return s

def trim(s):
    """Cut operators, spaces and unbalanced brackets off both ends."""
    s = s.strip()
    for _ in range(6):
        s = re.sub(rf'^(?:{OP})+', '', s).lstrip(' ,:;'); s = re.sub(rf'(?:{OP})+$', '', s).rstrip(' ,:;')
        s = balance(s)
        if s.count('|') % 2: s = (s[1:] if s[0] == '|' else s[:-1] if s[-1] == '|' else s).strip()
    return s

def wrap(expr):
    for _ in range(3):   # repeat for nested indices: x_(η_(j+1)) -> x<sub>η<sub>j+1</sub></sub>
        expr = re.sub(r'_\(((?:\([^()\s]*\)|[^()\s])+)\)', r'<sub>\1</sub>', expr)
        expr = re.sub(r'_([A-Za-z0-9+\-]+)', r'<sub>\1</sub>', expr)
        expr = re.sub(r'\^\(((?:\([^()]*\)|[^()])+)\)', r'<sup>\1</sup>', expr)
        expr = re.sub(r'\^(\d+,\d+|[A-Za-z0-9]+)', r'<sup>\1</sup>', expr)
    visible = re.sub(r'<[^>]+>', '', expr)
    cls = 'm m-wrap' if len(visible) > 28 else 'm'          # long runs may wrap (narrow screens), short ones stay on one line
    return f'<span class="{cls}">{expr}</span>'

def pieces(raw):
    """Split a run at commas, semicolons and colons outside brackets; trim and validate every piece."""
    depth, cur, parts = 0, '', []
    for j, ch in enumerate(raw):
        if ch in '({[': depth += 1
        elif ch in ')}]': depth = max(0, depth - 1)
        decimal = ch == ',' and 0 < j < len(raw) - 1 and raw[j - 1].isdigit() and raw[j + 1].isdigit()
        entity = ch == ';' and (raw[max(0, j - 3):j] in ('&lt', '&gt') or raw[max(0, j - 4):j] == '&amp')
        if ch in ',:;' and depth == 0 and not decimal and not entity: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur); res = []; off = 0
    for piece in parts:
        inner = trim(piece)
        inner = re.sub(r'^\([a-z]\) ', '', inner)                    # list label (a), (b) before a number
        if inner: inner = trim(UNIT.sub('', inner))
        if inner and re.search(rf'[{LATIN}{GREEK}] \d', inner): inner = trim(re.split(rf'(?<=[{LATIN}{GREEK}]) (?=\d)', inner)[0])   # „P 500“
        ok = bool(inner) and bool(HASVAR.search(inner)) and not ONLYUNIT.match(inner)
        if ok and inner[0].isdigit() and not re.match(rf'{NUM}(?:{OP}|[{GREEK}{SYM}√])', inner): ok = False     # „883 L3“
        if ok and re.fullmatch(r'\(?[A-Za-z]\)?', inner): ok = inner.isalpha() and inner not in ('I', 'm')    # (a) = list label, I = roman, m = metre
        if ok and any(inner.count(o) != inner.count(c) for o, c in PAIRS.items()): ok = False
        if ok and inner in raw[off:]: res.append((raw.index(inner, off), inner))
        off += len(piece) + 1
    return res

def mark_text(text):
    out, pos = [], 0
    for m in RUN.finditer(text):
        raw = m.group(0)
        if not HASVAR.search(raw): continue
        for i, inner in pieces(raw):
            start = m.start() + i; end = start + len(inner)
            if start < pos: continue
            if len(inner) == 1:
                after, before = text[end:end + 4], text[max(0, start - 12):start]
                if re.match(r'\. ?[A-Za-zÀ-ÿ]\.', after): continue                    # z. B., d. h.
                if inner.isupper() and re.match(r'\. [A-ZÀ-Ý][a-zà-ÿ]', after): continue   # C. Liu
                if after.startswith('&amp;') or before.endswith('&amp;'): continue   # S&P
                if inner.isupper() and BEFORE_LABEL.search(before): continue        # Teil A, Block B
            out.append(text[pos:start]); out.append(wrap(inner)); pos = end
    out.append(text[pos:]); return ''.join(out)

def unmark_math(src):
    """Inverse of mark_math: <span class="m">x<sub>k+1</sub></span> -> x_(k+1). Lets build scripts match plain anchors."""
    def inner(m):
        t = m.group(1)
        for _ in range(3):   # innermost first, so nested x<sub>η<sub>j+1</sub></sub> -> x_(η_(j+1))
            t = re.sub(r'<sub>([A-Za-z0-9]+)</sub>', r'_\1', t); t = re.sub(r'<sub>((?:(?!<sub>).)*?)</sub>', r'_(\1)', t)
            t = re.sub(r'<sup>(\d+,\d+|[A-Za-z0-9]+)</sup>', r'^\1', t); t = re.sub(r'<sup>((?:(?!<sup>).)*?)</sup>', r'^(\1)', t)
        return t
    return re.sub(r'<span class="m(?: m-wrap)?">((?:(?!</span>).)*)</span>', inner, src, flags=re.S)

def mark_math_fix(src):
    """mark_math to the fixpoint: a new span can free a neighbouring run."""
    new = mark_math(src)
    while (again := mark_math(new)) != new: new = again
    return new

SKIP = ('script', 'style', 'svg', 'code', 'pre', 'title', 'a', 'kbd', 'summary')
def mark_math(src):
    parts = re.split(r'(<[^>]+>)', src); out = []; depth = {t: 0 for t in SKIP}; span_in_m = 0; in_m = False
    for p in parts:
        if p.startswith('<'):
            m = re.match(r'</?([a-zA-Z0-9]+)', p); t = m.group(1).lower() if m else ''
            if in_m and t == 'span':
                span_in_m += -1 if p.startswith('</') else 1
                if span_in_m == 0: in_m = False
            elif t == 'span' and re.search(r'class="(?:m(?: m-wrap)?|eq)"', p): in_m, span_in_m = True, 1   # .eq = display line, hand-written
            elif t in depth and not p.endswith('/>'): depth[t] += -1 if p.startswith('</') else 1
            out.append(p); continue
        out.append(p if in_m or any(depth.values()) else mark_text(p))
    return ''.join(out)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; listing = '--list' in sys.argv
    for page in (args or PAGES):
        path = root / (page if page.endswith('.html') else f'{page}.html')
        src = path.read_text(encoding='utf-8'); new = mark_math_fix(unmark_math(src))   # re-tokenise from plain text
        found = re.findall(r'<span class="m(?: m-wrap)?">(.*?)</span>', new)
        if listing: print(f'== {page}: {len(found)} runs, {len(set(found))} distinct'); print(' | '.join(sorted(set(found), key=len)))
        elif new != src: path.write_text(new, encoding='utf-8'); print(f'{page}: {len(found)} runs marked')
        else: print(f'{page}: unchanged ({len(found)} runs)')
