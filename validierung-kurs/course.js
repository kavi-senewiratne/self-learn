/* Gemeinsame Logik für alle Kapitel: Tiefensteuerung, Quiz, Fortschritt, interaktive Labore. */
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

  /* --- Labor 1: Pendel-Rollouts (vereinfachtes eigenes Modell) --- */
  const sim = $('#sim');
  if (sim) {
    const W = 640, H = 280, L = 44, R = 26, T = 12, B = 30, STEPS = 40, DT = 0.05, YMAX = 1.2, LIM = Math.PI / 4;
    const svg = $('#sim-svg'), sig = $('#sim-sigma'), mm = $('#sim-m');
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const X = t => L + (W - L - R) * t / STEPS, Y = v => T + (H - T - B) * (1 - (Math.max(-YMAX, Math.min(YMAX, v)) + YMAX) / (2 * YMAX));
    function rollout(s) {
      let th = (rnd() - 0.5) * 0.2, w = 0, fail = false; const pts = [[0, th]];
      for (let t = 1; t <= STEPS; t++) {
        const a = -(8 * (th + s * gauss()) + 1 * (w + s * gauss()));   // Regler sieht nur die verrauschte Beobachtung
        w += (15 * Math.sin(th) + 3 * a) * DT; th += w * DT;           // Umgebung: Übergang zum nächsten Zustand
        pts.push([t, th]);
        if (Math.abs(th) > LIM) { fail = true; if (Math.abs(th) > YMAX) break; }
      }
      return { pts, fail };
    }
    function draw() {
      const s = +sig.value, m = +mm.value; let k = 0;
      $('#sim-sigma-out').textContent = s.toFixed(2); $('#sim-m-out').textContent = m;
      svg.textContent = '';
      svg.append(el('rect', { x: L, y: T, width: W - L - R, height: Y(LIM) - T, class: 's-fail' }), el('rect', { x: L, y: Y(-LIM), width: W - L - R, height: H - B - Y(-LIM), class: 's-fail' }));
      [[LIM, 'π/4'], [0, '0'], [-LIM, '−π/4']].forEach(([v, t]) => { svg.append(el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'axis' }), el('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 't-sm' }, t)); });
      [0, 10, 20, 30, 40].forEach(t => svg.append(el('text', { x: X(t), y: H - 10, 'text-anchor': 'middle', class: 't-sm s-muted' }, (t * DT).toFixed(1) + ' s')));
      svg.append(el('text', { x: L + 6, y: T + 14, class: 't-sm' }, 'umgekippt'), el('text', { x: 12, y: T + 8, class: 't-sm s-muted' }, 'θ'));
      const good = [], bad = [];
      for (let i = 0; i < m; i++) { const r = rollout(s); if (r.fail) k++; (r.fail ? bad : good).push(r.pts); }
      good.slice(0, 150).forEach(p => svg.append(el('polyline', { points: p.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' '), class: 'traj ok' })));
      bad.slice(0, 150).forEach(p => svg.append(el('polyline', { points: p.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' '), class: 'traj bad' })));
      $('#sim-k').textContent = k; $('#sim-mm').textContent = m;
      $('#sim-p').textContent = (k / m).toFixed(3);
      $('#sim-msg').textContent = k === 0
        ? 'Kein Fehler gefunden. Das heißt nicht p = 0. Bei 0 Fehlern in ' + m + ' Läufen liegt die obere 95-%-Grenze ungefähr bei 3/' + m + ' = ' + (3 / m).toFixed(3) + ' (Dreierregel).'
        : 'Die roten Läufe sind Stichproben aus der Fehlerverteilung. Der Schätzwert schwankt: Standardfehler etwa ' + Math.sqrt((k / m) * (1 - k / m) / m).toFixed(3) + '.';
    }
    sig.addEventListener('input', draw); mm.addEventListener('input', draw);
    $('#sim-again').addEventListener('click', () => { seed = (Math.random() * 4294967296) >>> 0; draw(); });
    draw();
  }

  /* --- Labor 2: Erreichbare Menge Schritt für Schritt --- */
  const reach = $('#reach');
  if (reach) {
    const svg = $('#reach-svg'), k = $('#reach-k'), u = 30, ox = 30, oy = 250;
    const obstacle = { x: 9, y: 4, w: 3, h: 2 };
    function draw() {
      const n = +k.value; $('#reach-k-out').textContent = n; svg.textContent = '';
      for (let i = 0; i <= 14; i++) svg.append(el('line', { x1: ox + i * u, x2: ox + i * u, y1: oy, y2: oy - 7 * u, class: 'axis' }));
      for (let j = 0; j <= 7; j++) svg.append(el('line', { x1: ox, x2: ox + 14 * u, y1: oy - j * u, y2: oy - j * u, class: 'axis' }));
      svg.append(el('rect', { x: ox + obstacle.x * u, y: oy - (obstacle.y + obstacle.h) * u, width: obstacle.w * u, height: obstacle.h * u, class: 's-fail' }));
      svg.append(el('text', { x: ox + (obstacle.x + 1.5) * u, y: oy - (obstacle.y + 1) * u + 4, 'text-anchor': 'middle', class: 't-sm' }, 'verboten'));
      let hit = false;
      for (let i = 0; i <= n; i++) {
        const x = 2 * i, y = i;
        svg.append(el('rect', { x: ox + x * u, y: oy - (y + 1) * u, width: u, height: u, class: i === n ? 's-acc' : 's-box' }));
        svg.append(el('text', { x: ox + (x + 0.5) * u, y: oy - (y + 0.5) * u + 4, 'text-anchor': 'middle', class: 't-sm t-b' }, 'R' + i));
        if (x < obstacle.x + obstacle.w && x + 1 > obstacle.x && y < obstacle.y + obstacle.h && y + 1 > obstacle.y) hit = true;
      }
      const msg = $('#reach-msg');
      msg.textContent = hit ? 'R' + n + ' schneidet die verbotene Menge: Die Spezifikation kann verletzt werden.'
        : 'Bis Schritt ' + n + ' berührt keine erreichbare Menge den verbotenen Bereich. Das gilt für alle Startzustände im Quadrat gleichzeitig, aber nur bis zu diesem Horizont.';
    }
    k.addEventListener('input', draw); draw();
  }

  /* --- Labor 3: Schweizer-Käse-Modell --- */
  const cheese = $('#cheese');
  if (cheese) {
    const svg = $('#cheese-svg'), rows = 10, top = 34, rh = 22;
    const layers = [
      { id: 'c-fa', name: 'Fehleranalyse', holes: [1, 4, 7, 8] },
      { id: 'c-fg', name: 'Formale Garantien', holes: [0, 4, 5, 8] },
      { id: 'c-ex', name: 'Erklärungen', holes: [2, 4, 6, 8, 9] },
      { id: 'c-rm', name: 'Laufzeitüberwachung', holes: [3, 4] }
    ];
    function draw() {
      svg.textContent = ''; let through = 0;
      const on = layers.map(l => $('#' + l.id).checked);
      layers.forEach((l, i) => {
        const x = 150 + i * 110;
        svg.append(el('text', { x: x + 9, y: 20, 'text-anchor': 'middle', class: 't-sm' + (on[i] ? ' t-b' : ' s-muted') }, l.name));
        if (!on[i]) return;
        for (let r = 0; r < rows; r++) if (!l.holes.includes(r)) svg.append(el('rect', { x, y: top + r * rh, width: 18, height: rh, class: 's-acc' }));
      });
      for (let r = 0; r < rows; r++) {
        const y = top + r * rh + rh / 2; let stop = -1;
        layers.forEach((l, i) => { if (stop < 0 && on[i] && !l.holes.includes(r)) stop = i; });
        const x2 = stop < 0 ? 610 : 150 + stop * 110 - 3;
        svg.append(el('line', { x1: 40, x2, y1: y, y2: y, stroke: stop < 0 ? 'var(--fail)' : 'var(--muted)', 'stroke-width': stop < 0 ? 2.2 : 1.2 }));
        svg.append(el('circle', { cx: x2, cy: y, r: 3.5, fill: stop < 0 ? 'var(--fail)' : 'var(--muted)' }));
        if (stop < 0) through++;
      }
      svg.append(el('text', { x: 40, y: 20, class: 't-sm s-muted' }, 'Fehlermodi'), el('text', { x: 610, y: 20, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Einsatz'));
      $('#cheese-n').textContent = through;
      $('#cheese-msg').textContent = through === 0 ? 'Alle zehn Fehlermodi wurden abgefangen.'
        : on.every(Boolean) ? 'Auch mit allen vier Schichten kommt ein Fehlermodus durch: Die Löcher liegen hier zufällig in einer Linie. Ein Sicherheitsnachweis senkt das Risiko, er beseitigt es nicht.'
          : through + ' von 10 Fehlermodi erreichen den Einsatz. Schalte Schichten zu und beobachte, welche Lücken sich gegenseitig abdecken.';
    }
    layers.forEach(l => $('#' + l.id).addEventListener('change', draw)); draw();
  }


  /* ===== Kapitel 2 ===== */
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const npdf = (x, m, sd) => Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
  const mkRng = seed => { let s = seed >>> 0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; r.g = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()); return r; };
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };

  /* Labor: Modellklasse und Maximum Likelihood von Hand */
  if ($('#fit')) {
    const svg = $('#fit-svg'), W = 640, H = 250, L = 34, R = 10, T = 10, B = 26, X0 = -8, X1 = 8, YM = 0.3;
    const r = mkRng(11), data = []; for (let i = 0; i < 300; i++) data.push(r() < 0.6 ? 2.5 + 1.0 * r.g() : -3 + 1.4 * r.g());
    const bins = 32, h = new Array(bins).fill(0); data.forEach(x => { const b = Math.floor((x - X0) / (X1 - X0) * bins); if (b >= 0 && b < bins) h[b]++; });
    const X = x => L + (W - L - R) * (x - X0) / (X1 - X0), Y = y => T + (H - T - B) * (1 - Math.min(y, YM) / YM);
    bind(['fit-mix', 'fit-m1', 'fit-s1', 'fit-m2', 'fit-s2', 'fit-w'], () => {
      const mix = $('#fit-mix').checked, m1 = val('fit-m1'), s1 = val('fit-s1'), m2 = val('fit-m2'), s2 = val('fit-s2'), w = mix ? val('fit-w') : 1;
      $$('#fit .mixonly').forEach(e => e.hidden = !mix);
      [['fit-m1', m1], ['fit-s1', s1], ['fit-m2', m2], ['fit-s2', s2], ['fit-w', w]].forEach(([id, v]) => $('#' + id + '-out').textContent = (+v).toFixed(1));
      const p = x => w * npdf(x, m1, s1) + (1 - w) * npdf(x, m2, s2);
      svg.textContent = '';
      const bw = (X1 - X0) / bins;
      h.forEach((c, i) => { const d = c / data.length / bw; svg.append(el('rect', { x: X(X0 + i * bw) + 0.5, y: Y(d), width: X(X0 + bw) - X(X0) - 1, height: H - B - Y(d), fill: 'var(--accent-soft)', stroke: 'var(--accent)', 'stroke-width': 0.6 })); });
      let pts = ''; for (let x = X0; x <= X1; x += 0.1) pts += X(x).toFixed(1) + ',' + Y(p(x)).toFixed(1) + ' ';
      svg.append(el('polyline', { points: pts, fill: 'none', stroke: 'var(--fail)', 'stroke-width': 2.4 }));
      svg.append(el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'axis' }));
      [-8, -4, 0, 4, 8].forEach(x => svg.append(el('text', { x: X(x), y: H - 8, 'text-anchor': 'middle', class: 't-sm s-muted' }, x)));
      const ll = data.reduce((a, x) => a + Math.log(Math.max(p(x), 1e-300)), 0) / data.length;
      $('#fit-ll').textContent = ll.toFixed(3);
      $('#fit-msg').textContent = !mix ? 'Eine einzelne Glockenkurve hat nur einen Gipfel. Egal wie du μ und σ wählst, die mittlere Log-Likelihood kommt kaum über −2,4. Die Modellklasse ist nicht ausdrucksstark genug.'
        : ll > -2.19 ? 'Sehr gut. Du hast die Parameter fast so gewählt, wie ein Optimierer sie finden würde (Bestwert etwa −2,16).'
          : 'Mit der Mischung sind zwei Gipfel möglich. Schiebe die Regler so, dass die mittlere Log-Likelihood möglichst groß wird. Das ist Maximum-Likelihood-Schätzung von Hand.';
    });
  }

  /* Labor: Bayes mit Frisbees (Beta-Verteilung) */
  if ($('#bayes')) {
    const svg = $('#bayes-svg'), W = 640, H = 230, L = 34, R = 10, T = 10, B = 26; let n = 0, m = 0; const r = mkRng(5);
    const lgam = z => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let x = z, y = z, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const cj of c) s += cj / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
    const draw = () => {
      const a = 1 + n, b = 1 + m - n, lB = lgam(a) + lgam(b) - lgam(a + b);
      const pdf = t => Math.exp((a - 1) * Math.log(t) + (b - 1) * Math.log(1 - t) - lB);
      const N = 400, ys = []; let mx = 1, tail = 0;
      for (let i = 0; i <= N; i++) { const t = Math.min(Math.max(i / N, 1e-6), 1 - 1e-6), y = pdf(t); ys.push(y); mx = Math.max(mx, y); if (i > N / 2) tail += y / N; }
      const X = t => L + (W - L - R) * t, Y = y => T + (H - T - B) * (1 - y / (mx * 1.05));
      svg.textContent = '';
      svg.append(el('polygon', { points: X(0) + ',' + Y(0) + ' ' + ys.map((y, i) => X(i / N).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ') + ' ' + X(1) + ',' + Y(0), fill: 'var(--accent-soft)', stroke: 'var(--accent)', 'stroke-width': 2 }));
      svg.append(el('line', { x1: X(0.5), x2: X(0.5), y1: T, y2: H - B, stroke: 'var(--muted)', 'stroke-dasharray': '4 4' }), el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'axis' }));
      [0, 0.25, 0.5, 0.75, 1].forEach(t => svg.append(el('text', { x: X(t), y: H - 8, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'θ = ' + t)));
      $('#bayes-nm').textContent = n + ' von ' + m; $('#bayes-post').textContent = 'Beta(' + a + ', ' + b + ')';
      $('#bayes-mle').textContent = m ? (n / m).toFixed(2) : '–'; $('#bayes-mean').textContent = (a / (a + b)).toFixed(2);
      $('#bayes-tail').textContent = (m ? Math.min(1, tail) : 0.5).toFixed(2);
      $('#bayes-msg').textContent = m === 0 ? 'Noch keine Daten: Der Prior Beta(1, 1) hält jeden Wert von θ für gleich wahrscheinlich.' : m < 10 ? 'Wenige Daten, breite Verteilung. Die Maximum-Likelihood-Schätzung wäre schon eine einzelne Zahl und verschweigt diese Unsicherheit.' : 'Mit mehr Daten wird die Verteilung schmaler. Der Mittelwert der Posterior-Verteilung und die Maximum-Likelihood-Schätzung nähern sich an.';
    };
    $('#bayes-same').addEventListener('click', () => { n++; m++; draw(); });
    $('#bayes-diff').addEventListener('click', () => { m++; draw(); });
    $('#bayes-ten').addEventListener('click', () => { for (let i = 0; i < 10; i++) { if (r() < 0.3) n++; m++; } draw(); });
    $('#bayes-reset').addEventListener('click', () => { n = 0; m = 0; draw(); });
    draw();
  }

  /* Labor: Modell validieren mit Kalibrierungsdiagramm */
  if ($('#calib')) {
    const svg = $('#calib-svg'), S = 250, G = 300, P = 34; const r = mkRng(3), data = []; for (let i = 0; i < 200; i++) data.push(r.g()); data.sort((a, b) => a - b);
    bind(['calib-m', 'calib-s'], () => {
      const mu = val('calib-m'), sd = val('calib-s'); $('#calib-m-out').textContent = mu.toFixed(1); $('#calib-s-out').textContent = sd.toFixed(1);
      svg.textContent = '';
      /* links: Dichte gegen Histogramm */
      const X = x => P + (S - 10) * (x + 4) / 8, Y = y => 10 + (S - 40) * (1 - Math.min(y, 0.8) / 0.8), bins = 16, h = new Array(bins).fill(0);
      data.forEach(x => { const b = Math.floor((x + 4) / 8 * bins); if (b >= 0 && b < bins) h[b]++; });
      h.forEach((c, i) => { const d = c / data.length / 0.5; svg.append(el('rect', { x: X(-4 + i * 0.5) + 0.5, y: Y(d), width: (S - 10) / bins - 1, height: Y(0) - Y(d), fill: 'var(--sunk)', stroke: 'var(--muted)', 'stroke-width': 0.6 })); });
      let pts = ''; for (let x = -4; x <= 4; x += 0.1) pts += X(x).toFixed(1) + ',' + Y(npdf(x, mu, sd)).toFixed(1) + ' ';
      svg.append(el('polyline', { points: pts, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.2 }), el('text', { x: P, y: S - 8, class: 't-sm s-muted' }, 'Daten (grau) und Modelldichte (blau)'));
      /* rechts: Kalibrierung */
      const AX = a => G + P + (S - 50) * a, AY = a => 10 + (S - 50) * (1 - a);
      svg.append(el('rect', { x: AX(0), y: AY(1), width: S - 50, height: S - 50, class: 's-box' }), el('line', { x1: AX(0), y1: AY(0), x2: AX(1), y2: AY(1), stroke: 'var(--muted)', 'stroke-dasharray': '4 4' }));
      let ks = 0, sum = 0, cp = '';
      data.forEach((x, i) => { const am = Phi((x - mu) / sd), ad = (i + 0.5) / data.length, g = Math.abs(am - ad); ks = Math.max(ks, g); sum += g; cp += AX(am).toFixed(1) + ',' + AY(ad).toFixed(1) + ' '; });
      svg.append(el('polyline', { points: cp, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.2 }));
      svg.append(el('text', { x: AX(0.5), y: S - 8, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'α Modell'), el('text', { x: AX(0) - 8, y: AY(0.5), 'text-anchor': 'middle', class: 't-sm s-muted', transform: 'rotate(-90 ' + (AX(0) - 8) + ' ' + AY(0.5) + ')' }, 'α Daten'));
      const ece = sum / data.length; $('#calib-ks').textContent = ks.toFixed(3); $('#calib-ece').textContent = ece.toFixed(3);
      $('#calib-msg').textContent = ks < 0.07 ? 'Die Kurve liegt auf der Diagonale: Das Modell ist gut kalibriert.' : Math.abs(mu) > 0.4 && Math.abs(sd - 1) < 0.35 ? 'Die Kurve liegt ganz über oder unter der Diagonale: Das Modell ist verschoben (falscher Mittelwert).' : sd > 1.3 ? 'S-Form: Das Modell ist zu breit. Es ist zu unsicher und sagt extreme Werte zu oft voraus.' : sd < 0.7 ? 'Umgekehrte S-Form: Das Modell ist zu schmal, also zu selbstsicher. Für Sicherheitsfragen ist das der gefährliche Fall, weil seltene Extremwerte unterschätzt werden.' : 'Die Kurve weicht von der Diagonale ab. Probiere, ob Mittelwert oder Streuung die Ursache ist.';
    });
  }

  /* --- Farbschema: Hell / Dunkel / System. Nur auf Seiten mit dem Umschalter (.theme); die Wahl liegt unter 'theme'
     im localStorage und gilt damit für alle Seiten des Kurses. Ein kleines Skript im <head> setzt data-theme schon vor dem Rendern. --- */
  const themeBox = $('.theme');
  if (themeBox) {
    const apply = v => {
      if (v === 'light' || v === 'dark') document.documentElement.setAttribute('data-theme', v); else document.documentElement.removeAttribute('data-theme');
      $$('button', themeBox).forEach(b => b.setAttribute('aria-pressed', String((b.dataset.theme || 'system') === v)));
    };
    apply(store.get('theme', 'system'));
    $$('button', themeBox).forEach(b => b.addEventListener('click', () => { store.set('theme', b.dataset.theme); apply(b.dataset.theme); }));
  }

  /* --- Video: eingebettet (youtube-nocookie), wenn der Kanal es erlaubt. Zeitmarken-Chips springen im Player an die Stelle.
     Stanford Online hat das Einbetten für alle Vorlesungsvideos außer dem ersten gesperrt (oEmbed 401, geprüft 2026-11-27).
     Für diese Videos zeigt #player eine Vorschaukarte; Chips öffnen YouTube an der Stelle in einem neuen Tab. --- */
  const NO_EMBED = new Set(['6-qnwn23Iq4', 'AgZH1k9yObs', 'rBGh5uJhAmo', 'iO6OACXaF1Q', '162ToWqAMnc', '7bZcHXJIaUo', 'mzl8uer5qUc', 'qspZyUkolbA',
    'jwR2excDAJo', 'KsR5zqAS_GE', 'GysI7p6y1Hs', 'IKSQ7IxBLxQ', '_U0EUX2E3k0', 'uDaHF-rIXb0', 'v6edojW2vJI', 'OU67A1tyfmc']);
  const VIDEO_TAB = 'aa228v-video';   // ein benannter Tab für alle YouTube-Links: einmal neben die Kursseite stellen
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
