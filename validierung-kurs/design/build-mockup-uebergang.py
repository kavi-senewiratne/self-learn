#!/usr/bin/env python3
"""Mockups T1/T2 auf D2 (X am Pfad-Glied + Pfeil am Kastenende): Übergang beim Schließen.
T1 = Überschrift des geschlossenen Kastens glüht 3 × 0,45 s auf. T2 = Kasten klappt sichtbar zusammen (250 ms), danach Glühen."""
import re, pathlib, time
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'kapitel-01.html').read_text(encoding='utf-8')
src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-)', r'\1="../\2', src)
v = str(int(time.time())); src = src.replace('../course.css"', '../course.css?v=' + v + '"').replace('../course.js"', '../course.js?v=' + v + '"')
X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
CSS = """
.trail .crumb{display:inline-flex;align-items:center;gap:2px;min-width:0}
.trail .x{all:unset;cursor:pointer;display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;border-radius:4px;color:var(--muted);flex:none}
.trail .x svg{width:13px;height:13px}
.trail .x:hover{background:var(--sunk);color:var(--accent)}
.trail .x:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.trail .crumb:last-child button:first-child{color:var(--ink);font-weight:600}
/* Aufglühen der Überschrift nach dem Schließen: Akzent-Wash, hellt auf und klingt ab, 3 Takte à 0,45 s */
@media (prefers-reduced-motion:no-preference){
  details>summary.lit{animation:lit .45s ease-out 3}
  @keyframes lit{from{background:var(--accent-soft)}to{background:transparent}}
  details>.body.folding{overflow:hidden;transition:height .25s ease-in,padding .25s ease-in,opacity .25s ease-in}
}
"""
JS = """(function(FOLD){
  const bar=document.querySelector('.depthbar'), lernen=document.getElementById('lernen'), trail=bar.querySelector('.trail');
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headTop=d=>d.getBoundingClientRect().top+window.scrollY-bar.offsetHeight-8;
  const lit=d=>{ const s=d.querySelector(':scope>summary'); s.classList.remove('lit'); void s.offsetWidth; s.classList.add('lit'); s.addEventListener('animationend',()=>s.classList.remove('lit'),{once:true}); };
  const shut=d=>{ d.open=false; window.scrollTo(0,headTop(d)); setTimeout(()=>{const t=headTop(d); if(Math.abs(t-window.scrollY)>1) window.scrollTo(0,t);},80); lit(d); };
  const fold=d=>{ if(!FOLD||!motion()) return shut(d); const b=d.querySelector(':scope>.body'); b.style.height=b.offsetHeight+'px'; b.classList.add('folding'); void b.offsetWidth;
    b.style.height='0px'; b.style.paddingTop='0'; b.style.paddingBottom='0'; b.style.opacity='0';
    let done=false; const end=()=>{ if(done) return; done=true; b.classList.remove('folding'); b.style.cssText=''; shut(d); };
    b.addEventListener('transitionend',end,{once:true}); setTimeout(end,400); };
  const closeBox=d=>{ const top=headTop(d);
    if(!motion()||Math.abs(window.scrollY-top)<2) return fold(d);
    let done=false; const finish=()=>{ if(!done){done=true;fold(d);} };
    addEventListener('scrollend',finish,{once:true}); setTimeout(finish,900); window.scrollTo({top,behavior:'smooth'}); };
  // Pfeil am Kastenende: Knöpfe aus course.js durch eigene mit Übergang ersetzen
  document.querySelectorAll('details>.body>.close').forEach(b=>{ const n=b.cloneNode(true); b.replaceWith(n); n.addEventListener('click',()=>closeBox(n.parentElement.parentElement)); });
  function chain(){ const line=bar.getBoundingClientRect().bottom+1; let cur=null;
    lernen.querySelectorAll('details[open]').forEach(d=>{const r=d.getBoundingClientRect(); if(r.top<line&&r.bottom>line) cur=d;});
    const out=[]; for(let p=cur;p&&p!==lernen;p=p.parentElement) if(p.tagName==='DETAILS') out.unshift(p); return out; }
  function decorate(){ if(trail.querySelector('.crumb')) return; const c=chain(), btns=[...trail.querySelectorAll(':scope>button')]; if(btns.length!==c.length) return;
    btns.forEach((b,i)=>{ const w=document.createElement('span'); w.className='crumb'; b.replaceWith(w); w.append(b);
      const x=document.createElement('button'); x.type='button'; x.className='x'; x.setAttribute('aria-label','Kasten schließen'); x.innerHTML=ICON; x.addEventListener('click',()=>closeBox(c[i])); w.append(x); }); }
  new MutationObserver(decorate).observe(trail,{childList:true}); decorate();
})(FOLDFLAG);""".replace('ICON', repr(X))
for k, title, flag in [('t1', 'Mockup T1 · Überschrift glüht auf', 'false'), ('t2', 'Mockup T2 · Kasten klappt zusammen, dann Glühen', 'true')]:
    out = src.replace('<title>Kapitel 1 · Einführung</title>', f'<title>{title}</title>')
    out = out.replace('</body>', f'<style>{CSS}</style>\n<script>{JS.replace("FOLDFLAG", flag)}</script>\n</body>')
    (root / 'design' / f'mockup-uebergang-{k}.html').write_text(out, encoding='utf-8')
    print('geschrieben:', f'design/mockup-uebergang-{k}.html')
