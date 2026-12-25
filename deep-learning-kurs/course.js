/* Gemeinsame Logik für alle Kapitel: Tiefensteuerung, Pfad, Quiz, Fortschritt, Farbschema, Video, Folien. Übernommen aus validierung-kurs/course.js (2026-12-24). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };

  /* --- Tiefensteuerung: Ebene 1 = alles zu, 2 = Hauptthemen offen, 3 = alles offen --- */
  const depthBtns = $$('[data-depth]');
  function depthOf(d) { let n = 0, p = d; while (p) { if (p.tagName === 'DETAILS') n++; p = p.parentElement; } return n; }
  function setDepth(level) {
    $$('main details').forEach(d => { d.open = depthOf(d) < level; });
    depthBtns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.depth === level)));
  }
  depthBtns.forEach(b => b.addEventListener('click', () => setDepth(+b.dataset.depth)));

  /* --- Aufklapper: Pfad zur aktuellen Box in der Leiste (Glieder springen hin, X schließt), Pfeil am Kastenende schließt.
     Schließen = erst sanft zur Überschrift gleiten, dann zuklappen (sonst springt die Seite), dann glüht die Überschrift auf. --- */
  {
    const bar = $('.depthbar'), lernen = $('#lernen');
    const headTop = d => d.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - 8;
    const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lit = d => { const s = d.querySelector(':scope>summary'); if (!s) return; s.classList.remove('lit'); void s.offsetWidth; s.classList.add('lit'); s.addEventListener('animationend', () => s.classList.remove('lit'), { once: true }); };
    const closeBox = d => {
      const top = headTop(d);
      const settle = () => { d.open = false; window.scrollTo(0, headTop(d)); setTimeout(() => { const t = headTop(d); if (Math.abs(t - window.scrollY) > 1) window.scrollTo(0, t); }, 80); lit(d); };
      if (!motion() || Math.abs(window.scrollY - top) < 2) return settle();
      let done = false; const finish = () => { if (!done) { done = true; settle(); } };
      addEventListener('scrollend', finish, { once: true }); setTimeout(finish, 900);
      window.scrollTo({ top, behavior: 'smooth' });
    };
    $$('details>.body').forEach(body => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'close'; b.setAttribute('aria-label', 'Kasten schließen'); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
      b.addEventListener('click', () => closeBox(body.parentElement)); body.append(b);
    });
    if (bar && lernen) {
      const trail = document.createElement('div'); trail.className = 'trail'; trail.hidden = true; bar.append(trail);
      const titleOf = d => { const t = d.querySelector(':scope>summary .ttl'); if (!t) return ''; const c = t.cloneNode(true); c.querySelectorAll('.oneline').forEach(o => o.remove()); return c.textContent.trim(); };
      const jump = d => window.scrollTo({ top: headTop(d), behavior: 'smooth' });
      let last = '';
      function chain() {
        const line = bar.getBoundingClientRect().bottom + 1; let cur = null;
        lernen.querySelectorAll('details[open]').forEach(d => { const r = d.getBoundingClientRect(); if (r.top < line && r.bottom > line) cur = d; });
        const out = []; for (let p = cur; p && p !== lernen; p = p.parentElement) if (p.tagName === 'DETAILS') out.unshift(p); return out;
      }
      function render() {
        const c = chain(), key = c.map(titleOf).join('|'); if (key === last) return; last = key;
        trail.replaceChildren(); trail.hidden = !c.length;
        c.forEach((d, i) => {
          if (i) trail.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>');
          const w = document.createElement('span'); w.className = 'crumb';
          const b = document.createElement('button'); b.type = 'button'; b.textContent = titleOf(d); b.addEventListener('click', () => jump(d));
          const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.setAttribute('aria-label', 'Kasten schließen'); x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'; x.addEventListener('click', () => closeBox(d));
          w.append(b, x); trail.append(w);
        });
      }
      let raf = 0; const ask = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
      addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); lernen.addEventListener('toggle', ask, true); render();
    }
  }

  /* --- Quiz --- */
  const quizBox = $('#quiz');
  if (quizBox && window.QUIZ) {
    const key = 'quiz-' + (document.body.dataset.chapter || '0');
    const state = {};
    const score = $('#quiz-score');
    const upd = () => {
      const done = Object.keys(state).length, ok = Object.values(state).filter(Boolean).length;
      score.textContent = done ? ok + ' von ' + window.QUIZ.length + ' richtig (' + done + ' beantwortet)' : 'Noch keine Frage beantwortet';
      if (done === window.QUIZ.length) store.set(key, ok);
    };
    // Die Fragen stehen entweder schon statisch im HTML (Syflo-Build, damit der Chat sie lesen kann)
    // oder werden hier aus window.QUIZ gebaut.
    const prebuilt = quizBox.querySelectorAll('.q').length === window.QUIZ.length;
    window.QUIZ.forEach((item, i) => {
      let q, opts, why;
      if (prebuilt) {
        q = quizBox.children[i]; opts = q.querySelector('.opts'); why = q.querySelector('.why');
      } else {
        q = document.createElement('div'); q.className = 'q';
        const h = document.createElement('p'); h.innerHTML = '<b>' + (i + 1) + '.</b> ' + item.q; q.append(h);
        opts = document.createElement('div'); opts.className = 'opts';
        why = document.createElement('p'); why.className = 'why'; why.hidden = true;
        item.opts.forEach((o, j) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'q' + i + 'o' + j; b.textContent = o; opts.append(b); });
        q.append(opts, why); quizBox.append(q);
      }
      [...opts.children].forEach((b, j) => b.addEventListener('click', () => {
        if (i in state) return;
        state[i] = j === item.a;
        b.classList.add(j === item.a ? 'right' : 'wrong');
        opts.children[item.a].classList.add('right');
        why.hidden = false; why.textContent = (j === item.a ? 'Richtig. ' : 'Nicht ganz. ') + item.why;
        upd();
      }));
    });
    upd();
  }

  /* --- Fortschritt --- */
  const doneBox = $('#chapter-done');
  if (doneBox) {
    const k = 'done-' + document.body.dataset.chapter;
    doneBox.checked = !!store.get(k, false);
    doneBox.addEventListener('change', () => store.set(k, doneBox.checked));
  }
  $$('[data-done-for]').forEach(n => {
    if (store.get('done-' + n.dataset.doneFor, false)) { n.textContent = 'Gelernt'; n.className = 'st done'; }
  });

  /* --- Labore: jede Kapitelseite bringt ihre eigenen Labore in einem <script> am Seitenende mit (gleiche Klassen .lab/.controls/.readout). --- */

  /* --- Farbschema: Hell / Dunkel / System. Nur auf Seiten mit dem Umschalter (.theme); die Wahl liegt unter 'theme'
     im localStorage und gilt damit für alle Seiten des Kurses. Ein kleines Skript im <head> setzt data-theme schon vor dem Rendern. --- */
  const themeBox = $('.theme');
  {
    const apply = v => {
      if (v === 'light' || v === 'dark') document.documentElement.setAttribute('data-theme', v); else document.documentElement.removeAttribute('data-theme');
      if (themeBox) $$('button', themeBox).forEach(b => b.setAttribute('aria-pressed', String((b.dataset.theme || 'system') === v)));
    };
    apply(store.get('theme', 'system'));   // gilt auf jeder Seite, auch ohne Umschalter
    if (themeBox) $$('button', themeBox).forEach(b => b.addEventListener('click', () => { store.set('theme', b.dataset.theme); apply(b.dataset.theme); }));
  }

  /* --- Video: eingebettet (youtube-nocookie), wenn der Kanal es erlaubt. Zeitmarken-Chips springen im Player an die Stelle.
     Gesperrte Videos (NO_EMBED) bekämen eine Vorschaukarte; derzeit keins. --- */
  const NO_EMBED = new Set([]);   // alle sechs Vorlesungsvideos von deeplearningbook.org sind einbettbar (oEmbed 200, geprüft 2026-12-24)
  const VIDEO_TAB = 'dlbook-video';   // ein benannter Tab für alle YouTube-Links: einmal neben die Kursseite stellen
  $$('a[href*="youtube.com/watch"]').forEach(a => { a.target = VIDEO_TAB; a.rel = 'noopener'; });
  const player = $('#player');
  if (player) {
    const vid = player.dataset.video;
    const embed = (v, t) => 'https://www.youtube-nocookie.com/embed/' + v + '?rel=0' + (t != null ? '&autoplay=1&start=' + t : '');
    const watch = (v, t) => 'https://www.youtube.com/watch?v=' + v + (t ? '&t=' + t + 's' : '');
    let f = null;
    const card = v => {
      // Bewusst ohne YouTube-Vorschaubild: Die Vorschaubilder zeigen die Dozentin, und der Kurs bindet keine Personenfotos ein.
      const c = document.createElement('a'); c.className = 'player-card'; c.href = watch(v); c.target = VIDEO_TAB; c.rel = 'noopener';
      c.innerHTML = '<span class="player-note">Der Kanal erlaubt das Einbetten dieses Videos nicht.</span><span class="player-btn">Auf YouTube öffnen</span>';
      return c;
    };
    const show = (v, t) => {
      if (NO_EMBED.has(v)) {
        if (f) { f.remove(); f = null; }
        let c = player.querySelector('.player-card'); if (!c) { c = card(v); player.append(c); }
        c.href = watch(v, t);
        if (t != null) window.open(watch(v, t), VIDEO_TAB, 'noopener');
      } else {
        player.querySelector('.player-card')?.remove();
        if (!f) {
          f = document.createElement('iframe'); f.title = 'Vorlesungsvideo'; f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';
          f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'strict-origin-when-cross-origin'; player.append(f);
        }
        f.src = embed(v, t);
      }
    };
    show(vid); player.hidden = false;
    $$('a.chip[data-t]').forEach(a => {
      const v = a.dataset.v || vid;
      if (NO_EMBED.has(v)) { a.target = VIDEO_TAB; a.rel = 'noopener'; return; }   // Link öffnet YouTube an der Zeitmarke, immer im selben Tab
      a.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); show(v, a.dataset.t);
        player.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });
  }

  /* --- Foliensatz: lokaler Klon des Decks (folien/lectures/…) im iframe --- */
  $$('.deck[data-deck]').forEach(d => {
    const f = document.createElement('iframe');
    f.src = d.dataset.deck; f.title = 'Foliensatz der Vorlesung'; f.loading = 'lazy'; f.allow = 'fullscreen; autoplay'; f.setAttribute('allowfullscreen', '');
    d.textContent = ''; d.append(f); d.classList.add('live');
  });
})();
