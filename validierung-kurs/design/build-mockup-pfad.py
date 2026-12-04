#!/usr/bin/env python3
"""Baut drei Mockups der Pfadanzeige (A/B/C) aus kapitel-01.html nach design/.
A: Pfad als Zeile in der Tiefen-Leiste. B: Überschriften der offenen Kästen bleiben gestapelt kleben.
C: senkrechte Leitung links neben der Spalte (breite Fenster), sonst wie A."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'kapitel-01.html').read_text(encoding='utf-8')
# Pfade eine Ebene höher auflösen
src = re.sub(r'(href|src)="(course\.|bilder/|folien/|index\.html|kapitel-)', r'\1="../\2', src)

CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'

CSS_TRAIL = """
.trail{flex-basis:100%;display:flex;align-items:center;gap:4px;min-width:0;font:500 .82rem/1.3 var(--body);color:var(--muted);padding-top:2px}
.trail[hidden]{display:none}
.trail button{all:unset;cursor:pointer;min-width:0;max-width:34ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);padding:2px 0}
.trail button:hover{color:var(--accent)}
.trail button:last-child{color:var(--ink);font-weight:600}
.trail button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.trail svg{flex:none;width:14px;height:14px;color:var(--muted)}
"""
CSS_RAIL = """
.rail{position:fixed;top:96px;left:calc(50% - 430px - 266px);width:240px;display:none;font:500 .84rem/1.35 var(--body);z-index:5}
.rail[hidden]{display:none!important}
.rail ol{list-style:none;padding:0;margin:0 0 0 5px;display:flex;flex-direction:column;gap:0;border-left:2px solid var(--line)}
.rail li{position:relative;padding:3px 0 16px 16px;color:var(--muted)}
.rail li::before{content:"";position:absolute;left:-7px;top:8px;width:12px;height:12px;border-radius:50%;background:var(--bg);border:2px solid var(--line)}
.rail li:last-child{color:var(--ink);font-weight:600;padding-bottom:3px}
.rail li:last-child::before{background:var(--accent);border-color:var(--accent)}
.rail button{all:unset;cursor:pointer;display:block}
.rail button:hover{color:var(--accent)}
.rail button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media (min-width:1400px){ .rail{display:block} .trail{display:none} }
"""
JS_TRAIL = """
(function(){
  const bar=document.querySelector('.depthbar'), main=document.getElementById('lernen');
  const trail=document.createElement('div'); trail.className='trail'; trail.hidden=true; bar.append(trail);
  const rail=document.querySelector('.rail');
  const titleOf=d=>{const t=d.querySelector(':scope>summary .ttl'); if(!t) return ''; const c=t.cloneNode(true); c.querySelectorAll('.oneline').forEach(o=>o.remove()); return c.textContent.trim();};
  const jump=d=>{const y=d.getBoundingClientRect().top+window.scrollY-bar.offsetHeight-8; window.scrollTo({top:y,behavior:'smooth'});};
  let last='';
  function chain(){
    const line=bar.getBoundingClientRect().bottom+1; let cur=null;
    main.querySelectorAll('details[open]').forEach(d=>{const r=d.getBoundingClientRect(); if(r.top<line&&r.bottom>line) cur=d;});
    const out=[]; for(let p=cur;p&&p!==main;p=p.parentElement) if(p.tagName==='DETAILS') out.unshift(p); return out;
  }
  function render(){
    const c=chain(); const key=c.map(d=>titleOf(d)).join('|'); if(key===last) return; last=key;
    trail.replaceChildren(); if(rail) rail.replaceChildren();
    trail.hidden=!c.length; if(rail) rail.hidden=!c.length; if(!c.length) return;
    const ol=document.createElement('ol');
    c.forEach((d,i)=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=titleOf(d); b.addEventListener('click',()=>jump(d));
      if(i) trail.insertAdjacentHTML('beforeend',CHEVRON); trail.append(b);
      if(rail){const li=document.createElement('li'); const b2=b.cloneNode(true); b2.addEventListener('click',()=>jump(d)); li.append(b2); ol.append(li);}
    });
    if(rail) rail.append(ol);
  }
  let raf=0; const tick=()=>{raf=0;render();}; const ask=()=>{if(!raf) raf=requestAnimationFrame(tick);};
  addEventListener('scroll',ask,{passive:true}); addEventListener('resize',ask); main.addEventListener('toggle',ask,true); render();
})();
""".replace('CHEVRON', repr(CHEVRON))

CSS_STACK = """
#lernen details[open]>summary{position:sticky;background:var(--surface);border-radius:0}
#lernen details details[open]>summary{background:var(--sunk)}
#lernen details details details[open]>summary{background:var(--surface)}
#lernen summary.stuck{box-shadow:0 1px 0 var(--line)}
#lernen summary .oneline{max-height:3.2em;overflow:hidden}
#lernen.noanim *{transition:none!important}
@media (prefers-reduced-motion:no-preference){ #lernen summary .oneline{transition:opacity .15s ease,max-height .15s ease,margin-top .15s ease} }
#lernen summary.stuck .oneline{opacity:0;max-height:0;margin-top:0}
"""
JS_STACK = """
(function(){
  const bar=document.querySelector('.depthbar'), main=document.getElementById('lernen'), all=[...main.querySelectorAll('details')];
  const info=new Map();
  const depthOf=d=>{let n=0; for(let p=d.parentElement;p&&p!==main;p=p.parentElement) if(p.tagName==='DETAILS') n++; return n;};
  function measure(){
    main.classList.add('noanim');
    all.forEach(d=>{const s=d.querySelector(':scope>summary'); const was=s.classList.contains('stuck'); s.classList.remove('stuck');
      const ol=s.querySelector('.oneline'); info.set(d,{s,compact:s.offsetHeight-(ol?ol.offsetHeight+2:0)}); if(was) s.classList.add('stuck'); s.style.zIndex=String(9-depthOf(d));});
    main.offsetHeight; main.classList.remove('noanim');
  }
  function update(){
    const barH=bar.offsetHeight, tops=new Map();
    all.forEach(d=>{ if(!d.open) return; let top=barH;
      for(let p=d.parentElement;p&&p!==main;p=p.parentElement) if(p.tagName==='DETAILS') top+=tops.get(p)||0;
      const {s,compact}=info.get(d); s.style.top=top+'px'; tops.set(d,compact);
      const r=d.getBoundingClientRect(); s.classList.toggle('stuck', r.top<top-0.5 && r.bottom>top+compact); });
  }
  let raf=0; const tick=()=>{raf=0;update();}; const ask=()=>{if(!raf) raf=requestAnimationFrame(tick);};
  addEventListener('scroll',ask,{passive:true}); addEventListener('resize',()=>{measure();ask();}); main.addEventListener('toggle',ask,true);
  measure(); update();
})();
"""

variants = {
  'a': ('Mockup A · Pfad in der Leiste', CSS_TRAIL, JS_TRAIL, ''),
  'b': ('Mockup B · Überschriften bleiben kleben', CSS_STACK, JS_STACK, ''),
  'c': ('Mockup C · Leitung links', CSS_TRAIL + CSS_RAIL, JS_TRAIL, '<nav class="rail" aria-label="Pfad zur aktuellen Box" hidden></nav>'),
}
for k, (title, css, js, html) in variants.items():
    out = src.replace('<title>Kapitel 1 · Einführung</title>', f'<title>{title}</title>')
    out = out.replace('</body>', f'{html}\n<style>{css}</style>\n<script>{js}</script>\n</body>')
    (root / 'design' / f'mockup-pfad-{k}.html').write_text(out, encoding='utf-8')
    print('geschrieben:', f'design/mockup-pfad-{k}.html')
