#!/usr/bin/env python3
"""Mockups D1/D2: Kasten aus der Pfadzeile schließen (Symbol hinter jedem Glied). D1 = Pfeil nach oben wie am Kastenende, D2 = X.
Baut auf dem eingebauten Stand auf (Pfadzeile + Schließen am Kastenende aus course.js)."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'kapitel-01.html').read_text(encoding='utf-8')
src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-)', r'\1="../\2', src)
import time; v = str(int(time.time()))
src = src.replace('../course.css"', '../course.css?v=' + v + '"').replace('../course.js"', '../course.js?v=' + v + '"')  # Chrome-Cache umgehen
UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>'
X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
CSS = """
.trail .crumb{display:inline-flex;align-items:center;gap:2px;min-width:0}
.trail .x{all:unset;cursor:pointer;display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;border-radius:4px;color:var(--muted);flex:none}
.trail .x svg{width:13px;height:13px}
.trail .x:hover{background:var(--sunk);color:var(--accent)}
.trail .x:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.trail .crumb:last-child button:first-child{color:var(--ink);font-weight:600}
"""
JS = """(function(){
  const bar=document.querySelector('.depthbar'), lernen=document.getElementById('lernen'), trail=bar.querySelector('.trail');
  const headTop=d=>d.getBoundingClientRect().top+window.scrollY-bar.offsetHeight-8;
  const closeBox=d=>{ const top=headTop(d);
    const settle=()=>{ d.open=false; window.scrollTo(0,headTop(d)); setTimeout(()=>{const t=headTop(d); if(Math.abs(t-window.scrollY)>1) window.scrollTo(0,t);},80); };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(window.scrollY-top)<2) return settle();
    let done=false; const finish=()=>{ if(!done){done=true;settle();} };
    addEventListener('scrollend',finish,{once:true}); setTimeout(finish,900); window.scrollTo({top,behavior:'smooth'}); };
  function chain(){ const line=bar.getBoundingClientRect().bottom+1; let cur=null;
    lernen.querySelectorAll('details[open]').forEach(d=>{const r=d.getBoundingClientRect(); if(r.top<line&&r.bottom>line) cur=d;});
    const out=[]; for(let p=cur;p&&p!==lernen;p=p.parentElement) if(p.tagName==='DETAILS') out.unshift(p); return out; }
  function decorate(){ if(trail.querySelector('.crumb')) return; const c=chain(), btns=[...trail.querySelectorAll(':scope>button')]; if(btns.length!==c.length) return;
    btns.forEach((b,i)=>{ const w=document.createElement('span'); w.className='crumb'; b.replaceWith(w); w.append(b);
      const x=document.createElement('button'); x.type='button'; x.className='x'; x.setAttribute('aria-label','Kasten schließen'); x.innerHTML=ICON; x.addEventListener('click',()=>closeBox(c[i])); w.append(x); }); }
  new MutationObserver(decorate).observe(trail,{childList:true}); decorate();
})();"""
for k, title, icon in [('d1', 'Mockup D1 · Pfeil am Pfad-Glied', UP), ('d2', 'Mockup D2 · X am Pfad-Glied', X)]:
    out = src.replace('<title>Kapitel 1 · Einführung</title>', f'<title>{title}</title>')
    out = out.replace('</body>', f'<style>{CSS}</style>\n<script>{JS.replace("ICON", repr(icon))}</script>\n</body>')
    (root / 'design' / f'mockup-pfad-schliessen-{k}.html').write_text(out, encoding='utf-8')
    print('geschrieben:', f'design/mockup-pfad-schliessen-{k}.html')
