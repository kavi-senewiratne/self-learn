#!/usr/bin/env python3
"""Drei Mockups: eine offene Box schließen, ohne zu ihrer Überschrift hochzuscrollen.
A: X an jedem Pfad-Glied in der Leiste. B: Zeile „Schließen“ am Ende jedes Kastens. C: Taste Escape schließt die innerste Box."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'kapitel-01.html').read_text(encoding='utf-8')
src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-)', r'\1="../\2', src)
X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>'
COMMON_JS = """
  const bar=document.querySelector('.depthbar'), lernen=document.getElementById('lernen');
  const summaryTop=d=>d.getBoundingClientRect().top+window.scrollY-bar.offsetHeight-8;
  function closeBox(d){ d.open=false; requestAnimationFrame(()=>window.scrollTo({top:summaryTop(d),behavior:'auto'})); }
  function chain(){ const line=bar.getBoundingClientRect().bottom+1; let cur=null;
    lernen.querySelectorAll('details[open]').forEach(d=>{const r=d.getBoundingClientRect(); if(r.top<line&&r.bottom>line) cur=d;});
    const out=[]; for(let p=cur;p&&p!==lernen;p=p.parentElement) if(p.tagName==='DETAILS') out.unshift(p); return out; }
"""
A_CSS = """
.trail .crumb{display:inline-flex;align-items:center;gap:2px;min-width:0}
.trail .x{all:unset;cursor:pointer;display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center;border-radius:4px;color:var(--muted);flex:none}
.trail .x svg{width:12px;height:12px}
.trail .x:hover{background:var(--sunk);color:var(--ink)}
.trail .x:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.trail .crumb:last-child button:first-child{color:var(--ink);font-weight:600}
.trail>button:last-child{color:inherit;font-weight:inherit}
"""
A_JS = COMMON_JS + """
  const trail=bar.querySelector('.trail');
  function decorate(){ if(trail.querySelector('.crumb')) return; const c=chain(); const btns=[...trail.querySelectorAll(':scope>button')]; if(btns.length!==c.length) return;
    btns.forEach((b,i)=>{ const w=document.createElement('span'); w.className='crumb'; b.replaceWith(w); w.append(b);
      const x=document.createElement('button'); x.type='button'; x.className='x'; x.setAttribute('aria-label','Box schließen'); x.innerHTML=X_SVG; x.addEventListener('click',()=>closeBox(c[i])); w.append(x); }); }
  new MutationObserver(decorate).observe(trail,{childList:true}); decorate();
""".replace('X_SVG', repr(X))
B_CSS = """
details>.body>.close{all:unset;cursor:pointer;align-self:flex-end;display:inline-flex;align-items:center;gap:4px;font:500 .82rem/1 var(--body);color:var(--muted);padding:4px 2px}
details>.body>.close svg{width:14px;height:14px}
details>.body>.close:hover{color:var(--accent)}
details>.body>.close:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
"""
B_JS = COMMON_JS + """
  lernen.querySelectorAll('details>.body').forEach(body=>{ const d=body.parentElement; const b=document.createElement('button'); b.type='button'; b.className='close'; b.innerHTML=UP_SVG+'Schließen'; b.addEventListener('click',()=>closeBox(d)); body.append(b); });
""".replace('UP_SVG', repr(UP))
C_JS = COMMON_JS + """
  addEventListener('keydown',e=>{ if(e.key!=='Escape'||e.target.closest('input,textarea,select')) return; const c=chain(); if(!c.length) return; e.preventDefault(); closeBox(c[c.length-1]); });
"""
variants = {'a': ('Mockup A · X am Pfad-Glied', A_CSS, A_JS), 'b': ('Mockup B · Schließen am Kastenende', B_CSS, B_JS), 'c': ('Mockup C · Escape schließt', '', C_JS)}
for k, (title, css, js) in variants.items():
    out = src.replace('<title>Kapitel 1 · Einführung</title>', f'<title>{title}</title>')
    out = out.replace('</body>', f'<style>{css}</style>\n<script>(function(){{{js}}})();</script>\n</body>')
    (root / 'design' / f'mockup-schliessen-{k}.html').write_text(out, encoding='utf-8')
    print('geschrieben:', f'design/mockup-schliessen-{k}.html')
