#!/usr/bin/env python3
"""Mockups A/B/C: worked calculations (`Die Rechnung dahinter`, `Nachgerechnet`, `Der Satz`) are prose today, every
formula and number glued into one paragraph. All three variants put each formula on its own line; they differ in how
the steps are arranged. A = equation lines between short sentences, example as a list. B = two columns (label | formula),
one row per quantity. C = numbered steps, label above the formula. Three sample passages from part II lessons 1 and 2."""
import re, pathlib, sys, time
root = pathlib.Path(__file__).resolve().parent.parent
M = lambda s: f'<span class="m">{s}</span>'

CSS = {
 'a': """/* A: Gleichungszeilen zwischen kurzen Sätzen; Beispiel als Liste */
.eq{display:block;font-family:var(--mono);font-size:.92em;background:var(--surface);border-radius:4px;padding:6px 12px;margin:0;width:fit-content;max-width:100%}
.eq sub,.eq sup{font-size:.72em;line-height:0}.eq sub{vertical-align:-.25em}.eq sup{vertical-align:.45em}
.note .steps{margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:3px}
.note .steps li::marker{color:var(--accent)}
.note .steps b{font-weight:600}
.note p+p{margin-top:2px}""",
 'b': """/* B: zwei Spalten, eine Zeile pro Größe: Bezeichnung | Formel oder Zahl */
.calc{display:grid;grid-template-columns:max-content 1fr;gap:4px 16px;align-items:baseline;margin:2px 0}
.calc>span:nth-child(odd){color:var(--muted);font-size:.9em}
.calc>span:nth-child(even){font-family:var(--mono);font-size:.92em}
.calc sub,.calc sup{font-size:.72em;line-height:0}.calc sub{vertical-align:-.25em}.calc sup{vertical-align:.45em}
.calc .sum{font-weight:700;color:var(--ink)}
.calc .sum+span{font-weight:700}
.calc>span:nth-child(even).res{font-family:var(--body);font-size:.94em}
@media (max-width:480px){.calc{grid-template-columns:1fr}.calc>span:nth-child(even){padding-left:12px;margin-bottom:4px}}""",
 'c': """/* C: nummerierte Schritte, Bezeichnung oben, Formel darunter */
.steps{counter-reset:s;list-style:none;margin:2px 0;padding:0;display:flex;flex-direction:column;gap:8px}
.steps li{display:grid;grid-template-columns:22px 1fr;gap:0 8px}
.steps li>*{grid-column:2}
.steps li::before{counter-increment:s;content:counter(s);font:600 .74rem/1 var(--display);color:var(--accent);background:var(--surface);border-radius:999px;width:20px;height:20px;display:inline-grid;place-items:center;margin-top:2px;grid-column:1;grid-row:1}
.steps li b{font-weight:600;display:block}
.steps li .eq{font-family:var(--mono);font-size:.92em;display:block;margin-top:2px}
.steps sub,.steps sup{font-size:.72em;line-height:0}.steps sub{vertical-align:-.25em}.steps sup{vertical-align:.45em}
.steps li .res{color:var(--muted);font-size:.92em;display:block}""",
}

# ---------------------------------------------------------------- passage 1: Die Rechnung dahinter (lesson 1)
P1_OLD = 'Mit konstanter Verzögerung <span class="m">a</span> braucht ein Fahrzeug den Bremsweg'
P1 = {
 'a': f"""<div class="note def"><b class="h">Die Rechnung dahinter</b>
<p>Mit konstanter Verzögerung {M('a')} braucht ein Fahrzeug den Bremsweg</p>
<span class="eq">v²/(2a)</span>
<p>Kommt eine Reaktionszeit {M('Δt')} dazu, in der es ungebremst weiterfährt, addiert sich {M('v·Δt')}:</p>
<span class="eq">Weg = v·Δt + v²/(2a)</span>
<p>Beispiel mit {M('v = 3')} m/s, {M('a = 5')} m/s², {M('Δt = 0,1')} s:</p>
<ul class="steps"><li>Bremsweg 9/10 = <b>0,9 m</b></li><li>Reaktionsweg 3 · 0,1 = <b>0,3 m</b></li><li>Zusammen <b>1,2 m</b></li><li>Grenze der unsicheren Zone nur 0,5 m vor dem Hindernis: <b>Kollision</b></li></ul>
<p>Im Vortrag nimmt Liu {M('a = 10')} und erhält als Grenzkurve</p>
<span class="eq">d = v²/20</span></div>""",
 'b': f"""<div class="note def"><b class="h">Die Rechnung dahinter</b>
<p>Ein Fahrzeug mit konstanter Verzögerung {M('a')} und Reaktionszeit {M('Δt')}, in der es ungebremst weiterfährt:</p>
<div class="calc"><span>Bremsweg</span><span>v²/(2a)</span><span>Reaktionsweg</span><span>v·Δt</span><span class="sum">Weg bis zum Stillstand</span><span>v·Δt + v²/(2a)</span></div>
<p>Beispiel mit {M('v = 3')} m/s, {M('a = 5')} m/s², {M('Δt = 0,1')} s:</p>
<div class="calc"><span>Bremsweg</span><span>9/10 = 0,9 m</span><span>Reaktionsweg</span><span>3 · 0,1 = 0,3 m</span><span class="sum">Zusammen</span><span>1,2 m</span><span>Grenze der Zone</span><span class="res">0,5 m vor dem Hindernis, also Kollision</span></div>
<p>Im Vortrag nimmt Liu {M('a = 10')} und erhält als Grenzkurve {M('d = v²/20')}.</p></div>""",
 'c': f"""<div class="note def"><b class="h">Die Rechnung dahinter</b>
<p>Ein Fahrzeug mit konstanter Verzögerung {M('a')} und Reaktionszeit {M('Δt')}; Beispiel mit {M('v = 3')} m/s, {M('a = 5')} m/s², {M('Δt = 0,1')} s.</p>
<ol class="steps">
<li><b>Bremsweg</b><span class="eq">v²/(2a) = 9/10 = 0,9 m</span></li>
<li><b>Reaktionsweg</b><span class="eq">v·Δt = 3 · 0,1 = 0,3 m</span><span class="res">ungebremst, bevor die Bremse greift</span></li>
<li><b>Zusammen</b><span class="eq">0,9 + 0,3 = 1,2 m</span></li>
<li><b>Vergleich mit der Zone</b><span class="eq">1,2 m &gt; 0,5 m</span><span class="res">Die Grenze liegt nur 0,5 m vor dem Hindernis: Kollision.</span></li>
</ol>
<p>Im Vortrag nimmt Liu {M('a = 10')} und erhält als Grenzkurve {M('d = v²/20')}.</p></div>""",
}

# ---------------------------------------------------------------- passage 2: Nachgerechnet (lesson 2, pendulum)
P2_OLD = '<p><b>Nachgerechnet:</b> <span class="m">θ = π/2 ≈ 1,571</span>'
TH = 'θ = π/2 ≈ 1,571'
P2 = {
 'a': f"""<p><b>Nachgerechnet</b> mit {M(TH)}, {M('θ̇ = 1')}, {M('k = 0,5')}.</p>
<p>Entwurf 1: am Rand ist {M('φ = 0')}, aber</p>
<span class="eq">φ̇ = 2·1,571·1 = 3,14 &gt; 0</span>
<p>egal welches {M('u')}.</p>
<p>Entwurf 2: der Regler greift schon vor dem Rand, denn</p>
<span class="eq">φ = 0 + 0,5·1,571·1 = 0,785 &gt; 0</span>
<p>Für {M('φ̇ = −0,5')} braucht er</p>
<span class="eq">u = (−0,5 − 3,14 − 0,5)/(0,5·1,571) = −4,14/0,785 ≈ −5,27</span>
<p>Reicht die Stellgröße dafür nicht, ist {M('k')} zu klein gewählt.</p>""",
 'b': f"""<p><b>Nachgerechnet</b> mit {M(TH)}, {M('θ̇ = 1')}, {M('k = 0,5')}:</p>
<div class="calc"><span>Entwurf 1, φ</span><span>0</span><span>Entwurf 1, φ̇</span><span>2·1,571·1 = 3,14 &gt; 0</span><span></span><span class="res">egal welches u: am Rand nicht zu halten</span>
<span>Entwurf 2, φ</span><span>0 + 0,5·1,571·1 = 0,785 &gt; 0</span><span></span><span class="res">der Regler greift schon vor dem Rand</span>
<span class="sum">u für φ̇ = −0,5</span><span>(−0,5 − 3,14 − 0,5)/(0,5·1,571) = −4,14/0,785 ≈ −5,27</span></div>
<p>Reicht die Stellgröße dafür nicht, ist {M('k')} zu klein gewählt.</p>""",
 'c': f"""<p><b>Nachgerechnet</b> mit {M(TH)}, {M('θ̇ = 1')}, {M('k = 0,5')}:</p>
<ol class="steps">
<li><b>Entwurf 1 am Rand</b><span class="eq">φ = 0, φ̇ = 2·1,571·1 = 3,14 &gt; 0</span><span class="res">egal welches u: die Energie steigt</span></li>
<li><b>Entwurf 2 vor dem Rand</b><span class="eq">φ = 0 + 0,5·1,571·1 = 0,785 &gt; 0</span><span class="res">der Regler greift schon vor dem Rand</span></li>
<li><b>Nötige Stellgröße für φ̇ = −0,5</b><span class="eq">u = (−0,5 − 3,14 − 0,5)/(0,5·1,571) = −4,14/0,785 ≈ −5,27</span><span class="res">Reicht die Stellgröße dafür nicht, ist k zu klein gewählt.</span></li>
</ol>""",
}

# ---------------------------------------------------------------- passage 3: Der Satz (lesson 2)
P3_OLD = '<div class="note def"><b class="h">Der Satz (Liu, DSCC 2014)</b>'
XS = 'X<sub>S</sub>'
PHI = 'φ = φ₀ + k₁·φ̇₀ + … + k<sub>n</sub>·φ₀<sup>(n)</sup>'
ROOTS = '1 + k₁s + … + k<sub>n</sub>·sⁿ = 0'
P3 = {
 'a': f"""<div class="note def"><b class="h">Der Satz (Liu, DSCC 2014)</b>
<p>Für {M(f'{XS} = {{x : φ₀(x) ≤ 0}}')} definiere</p>
<span class="eq">{PHI}</span>
<p>wobei alle Wurzeln von</p>
<span class="eq">{ROOTS}</span>
<p>negativ reell sind. Dann ist {M(f'{{φ ≤ 0}} ∩ {XS}')}</p>
<ul class="steps"><li><b>vorwärtsinvariant</b>, wenn {M('φ̇ ≤ 0')} für alle {M('x')} mit {M('φ = 0')},</li><li><b>in endlicher Zeit konvergent</b>, wenn {M('φ̇ ≤ −η')} für alle {M('x')} mit {M('φ &gt; 0')}.</li></ul>
<p>Im Vortrag steht statt {M('φ₀')} ein {M('φ₀*')}, das eine kleinere Menge als {M(XS)} beschreibt. Die negativen reellen Wurzeln sorgen dafür, dass das System beim Annähern an den Rand nicht überschwingt. Die Ordnung {M('n')} wählt man so, dass {M('φ̇')} von {M('u')} abhängt.</p></div>""",
 'b': f"""<div class="note def"><b class="h">Der Satz (Liu, DSCC 2014)</b>
<div class="calc"><span>Spezifikation</span><span>{XS} = {{x : φ₀(x) ≤ 0}}</span><span class="sum">Sicherheitsindex</span><span>{PHI}</span><span>Bedingung an k</span><span>alle Wurzeln von {ROOTS} negativ reell</span>
<span>Vorwärtsinvariant</span><span>φ̇ ≤ 0 für alle x mit φ = 0</span><span>Konvergenz in endlicher Zeit</span><span>φ̇ ≤ −η für alle x mit φ &gt; 0</span><span>Invariante Menge</span><span>{{φ ≤ 0}} ∩ {XS}</span></div>
<p>Im Vortrag steht statt {M('φ₀')} ein {M('φ₀*')}, das eine kleinere Menge als {M(XS)} beschreibt. Die negativen reellen Wurzeln sorgen dafür, dass das System beim Annähern an den Rand nicht überschwingt. Die Ordnung {M('n')} wählt man so, dass {M('φ̇')} von {M('u')} abhängt.</p></div>""",
 'c': f"""<div class="note def"><b class="h">Der Satz (Liu, DSCC 2014)</b>
<ol class="steps">
<li><b>Spezifikation</b><span class="eq">{XS} = {{x : φ₀(x) ≤ 0}}</span></li>
<li><b>Sicherheitsindex</b><span class="eq">{PHI}</span><span class="res">alle Wurzeln von {ROOTS} negativ reell</span></li>
<li><b>Vorwärtsinvariant</b><span class="eq">φ̇ ≤ 0 für alle x mit φ = 0</span></li>
<li><b>Konvergenz in endlicher Zeit</b><span class="eq">φ̇ ≤ −η für alle x mit φ &gt; 0</span><span class="res">dann hält die Menge {{φ ≤ 0}} ∩ {XS}</span></li>
</ol>
<p>Im Vortrag steht statt {M('φ₀')} ein {M('φ₀*')}, das eine kleinere Menge als {M(XS)} beschreibt. Die negativen reellen Wurzeln sorgen dafür, dass das System beim Annähern an den Rand nicht überschwingt. Die Ordnung {M('n')} wählt man so, dass {M('φ̇')} von {M('u')} abhängt.</p></div>""",
}

def line_replace(src, needle, new):
    lines = src.split('\n'); hits = [i for i, l in enumerate(lines) if needle in l]
    assert len(hits) == 1, (needle, hits)
    ind = re.match(r'\s*', lines[hits[0]]).group(0)
    lines[hits[0]] = ind + new.replace('\n', '\n' + ind)
    return '\n'.join(lines)

def prepare(page):
    src = (root / f'{page}.html').read_text(encoding='utf-8')
    src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-|teil2-)', r'\1="../\2', src)
    v = str(int(time.time()))
    return src.replace('../course.css"', f'../course.css?v={v}"').replace('../course.js"', f'../course.js?v={v}"')

if __name__ == '__main__':
    l1, l2 = prepare('teil2-lektion-01'), prepare('teil2-lektion-02')
    for k, title in [('a', 'Mockup A · Gleichungszeilen'), ('b', 'Mockup B · Zwei Spalten'), ('c', 'Mockup C · Schritte')]:
        for page, src, reps in [('rechnung', l1, [(P1_OLD, P1[k])]), ('rechnung2', l2, [(P2_OLD, P2[k]), (P3_OLD, P3[k])])]:
            out = src
            for old, new in reps: out = line_replace(out, old, new)
            out = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', out, count=1)
            out = out.replace('</head>', f'<style>{CSS[k]}</style>\n</head>')
            (root / 'design' / f'mockup-{page}-{k}.html').write_text(out, encoding='utf-8')
            print('geschrieben:', f'design/mockup-{page}-{k}.html')
