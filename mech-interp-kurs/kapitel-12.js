/* Kapitel 12: Roboter-Policies von innen. Two labs: (a) activation injection over a whole rollout in a 2-D
   workspace (coordinate-bound motor programs after Grant et al.), (b) naming an SAE feature without a vocabulary
   from the shift of 20 rollouts (after Jin et al.). Helpers copied from course.js (course.js stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => { const e = $('#' + id); e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); };
  const clear = s => { while (s.firstChild) s.removeChild(s.firstChild); };

  /* deterministic pseudo random numbers (mulberry32), same picture after a reload */
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const gauss = r => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  /* ---------------------------------------------------------------- lab 1: injection over the rollout */
  (function patchLab() {
    const svg = $('#pt-svg'); if (!svg) return;
    const L = 8, VLM = 4;                 // layers 1..4 re-ground on the image, 5..8 copy the target (expert)
    const BETA = 0.7;                     // how strongly a VLM layer pulls the target toward what the image shows
    const START = [8, 32], OLD = [40, 50];  // gripper start, object position in the recorded run (cm)
    const PRIOR = [50, 32];               // target representation before any layer has looked
    const TOL = 3;                        // grasp tolerance (cm)
    const px = p => [30 + p[0] * 4, 280 - p[1] * 4];

    /* target representation after every layer for a scene with object at p, optionally injected at layer j */
    function targets(p, inject) {
      const t = [PRIOR.slice()];
      for (let l = 1; l <= L; l++) {
        let cur = l <= VLM ? [(1 - BETA) * t[l - 1][0] + BETA * p[0], (1 - BETA) * t[l - 1][1] + BETA * p[1]] : t[l - 1].slice();
        if (inject && inject.layer === l) { const w = inject.w, s = inject.src[l]; cur = [(1 - w) * cur[0] + w * s[0], (1 - w) * cur[1] + w * s[1]]; }
        t.push(cur);
      }
      return t;
    }
    function rollout(target) {
      const pts = [START.slice()]; let x = START.slice();
      for (let k = 0; k < 40; k++) { x = [x[0] + 0.18 * (target[0] - x[0]), x[1] + 0.18 * (target[1] - x[1])]; pts.push(x); }
      return pts;
    }
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const dose = a => 1 - Math.pow(1 - a, 3);   // steep dose response, as in the papers (graded but saturating)

    function draw() {
      const on = $('#pt-inject').checked, layer = val('pt-layer'), objx = val('pt-objx'), alpha = val('pt-dose');
      $('#pt-layer-out').textContent = layer; $('#pt-objx-out').textContent = objx; $('#pt-dose-out').textContent = fmt(alpha, 1);
      const NEW = [objx, 16];
      const src = targets(OLD, null);
      const base = rollout(targets(NEW, null)[L]);
      const inj = on ? { layer, w: dose(alpha), src } : null;
      const run = rollout(targets(NEW, inj)[L]);
      const end = run[run.length - 1];
      const dNew = dist(end, NEW), dOld = dist(end, OLD);
      const verdict = dNew <= TOL ? 'greift das Objekt' : dOld <= TOL ? 'schließt leer an der alten Stelle' : 'stoppt dazwischen, greift nichts';
      /* override rate: over 20 object positions, how often the end point lands at the recorded coordinate */
      let over = 0;
      for (let i = 0; i < 20; i++) { const p = [40 + i * 55 / 19, 16]; const e = rollout(targets(p, inj)[L]).slice(-1)[0]; if (dist(e, OLD) <= TOL) over++; }

      clear(svg);
      /* workspace */
      svg.appendChild(el('rect', { x: 20, y: 30, width: 420, height: 260, rx: 10, class: 's-box' }));
      svg.appendChild(el('text', { x: 28, y: 46, class: 't-sm s-muted' }, 'ARBEITSFLÄCHE VON OBEN, cm'));
      svg.appendChild(el('text', { x: 432, y: 284, 'text-anchor': 'end', class: 't-sm s-muted' }, `Dosis α = ${fmt(alpha, 1)}`));
      const d = pts => pts.map((p, i) => (i ? 'L' : 'M') + px(p).map(v => v.toFixed(1)).join(' ')).join(' ');
      svg.appendChild(el('path', { d: d(base), class: 's-line', 'stroke-dasharray': '5 4' }));
      svg.appendChild(el('path', { d: d(run), stroke: on ? 'var(--robot)' : 'var(--accent)', 'stroke-width': 2.2, fill: 'none' }));
      /* start, old and new object, end point */
      const s = px(START); svg.appendChild(el('circle', { cx: s[0], cy: s[1], r: 6, class: 's-acc' })); svg.appendChild(el('text', { x: s[0], y: s[1] + 20, 'text-anchor': 'middle', class: 't-sm' }, 'Start'));
      const o = px(OLD); svg.appendChild(el('circle', { cx: o[0], cy: o[1], r: 9, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' })); svg.appendChild(el('text', { x: o[0], y: o[1] - 14, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'alte Position (Aufzeichnung)'));
      const n = px(NEW); svg.appendChild(el('circle', { cx: n[0], cy: n[1], r: 9, class: 's-rob' })); svg.appendChild(el('text', { x: Math.min(n[0], 400), y: n[1] + 24, 'text-anchor': 'middle', class: 't-sm' }, 'Objekt heute'));
      const e = px(end); svg.appendChild(el('path', { d: `M${e[0] - 6} ${e[1] - 6}L${e[0] + 6} ${e[1] + 6}M${e[0] - 6} ${e[1] + 6}L${e[0] + 6} ${e[1] - 6}`, stroke: dNew <= TOL ? 'var(--safe)' : 'var(--fail)', 'stroke-width': 2.5 }));
      svg.appendChild(el('text', { x: 28, y: 266, class: 't-sm s-muted' }, 'gestrichelt: ohne Eingriff · Kreuz: Endpunkt'));
      svg.appendChild(el('text', { x: 28, y: 282, class: 't-sm s-muted' }, 'durchgezogen: ' + (on ? 'mit Injektion' : 'ohne Injektion')));
      /* layer stack */
      svg.appendChild(el('rect', { x: 448, y: 30, width: 184, height: 260, rx: 10, class: 's-box' }));
      svg.appendChild(el('text', { x: 456, y: 46, class: 't-sm s-muted' }, on ? `INJEKTION IN SCHICHT ${layer}` : 'KEINE INJEKTION'));
      for (let l = L; l >= 1; l--) {
        const y = 56 + (L - l) * 28, hot = on && l === layer;
        svg.appendChild(el('rect', { x: 500, y, width: 50, height: 22, rx: 5, class: hot ? 's-rob' : (l > VLM ? 's-acc' : 's-box') }));
        svg.appendChild(el('text', { x: 525, y: y + 15, 'text-anchor': 'middle', class: 't-sm' + (hot ? ' t-b' : '') }, 'L' + l));
        if (l === layer) { svg.appendChild(el('text', { x: 558, y: y + 15, class: 't-sm' + (on ? ' t-b' : ' s-muted') }, on ? `α = ${fmt(alpha, 1)}` : 'gewählt')); }
      }
      svg.appendChild(el('text', { x: 494, y: 56 + 1.5 * 28 + 15, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Experte'));
      svg.appendChild(el('text', { x: 494, y: 56 + 5.5 * 28 + 15, 'text-anchor': 'end', class: 't-sm s-muted' }, 'VLM'));
      svg.appendChild(el('text', { x: 456, y: 284, class: 't-sm s-muted' }, 'Experte kopiert, VLM liest'));

      $('#pt-dist').textContent = fmt(dNew, 1) + ' cm';
      $('#pt-end').textContent = verdict;
      $('#pt-over').textContent = on ? Math.round(over / 20 * 100) + ' %' : '0 %';
      $('#pt-kind').textContent = layer > VLM ? 'Expertenschicht (kopiert)' : 'VLM-Schicht (liest neu)';
      $('#pt-msg').textContent = !on ? 'Ohne Eingriff folgt die Policy dem Bild: Der Greifer fährt zum heutigen Objekt.'
        : layer > VLM ? `Injektion in einer Expertenschicht: Nichts dahinter schaut noch hin, die alte Koordinate wird bis zum Ende kopiert. Über 20 Objektpositionen folgt der Arm in ${Math.round(over / 20 * 100)} % der Fälle der Aufzeichnung.`
        : `Injektion in einer VLM-Schicht: ${VLM - layer} Schicht${VLM - layer === 1 ? '' : 'en'} dahinter lesen das Bild neu, die Injektion verblasst auf ${Math.round(Math.pow(1 - BETA, VLM - layer) * dose(alpha) * 100)} % ihres Gewichts.`;
    }
    bind(['pt-inject', 'pt-layer', 'pt-objx', 'pt-dose'], draw);
  })();

  /* ---------------------------------------------------------------- lab 2: naming a feature without a vocabulary */
  (function nameLab() {
    const svg = $('#bn-svg'); if (!svg) return;
    const N = 20, r = rng(1207);
    const base = Array.from({ length: N }, () => ({ v: 12 + 1.6 * gauss(r), h: 8 + 1.0 * gauss(r), g1: gauss(r), g2: gauss(r) }));
    const NAMES = ['Hubhöhe', 'Geschwindigkeit', 'Bahnstabilität'];
    let feature = 3, guess = 0;
    /* what each feature does to a rollout at strength a (1 = unchanged) */
    function apply(b, f, a) {
      const d = a - 1; let v = b.v, h = b.h;
      if (f === 1) { h = b.h + 14 * d; v = b.v * (1 - 0.05 * d); }
      if (f === 2) { v = b.v * (1 - 0.35 * d); h = b.h + 0.6 * d; }
      if (f === 3) { h = b.h + 6 * d * b.g1; v = b.v + 5 * d * b.g2; }
      const ok = h >= 3 && h <= 20 && v <= 22 && v >= 2 && Math.abs(h - b.h) <= 5 * (f === 3 ? 1 : 10) && Math.abs(v - b.v) <= 4.5 * (f === 3 ? 1 : 10);
      return { v: Math.max(0, v), h: Math.max(0, h), ok };
    }
    const X = v => 60 + Math.min(30, Math.max(0, v)) / 30 * 550, Y = h => 250 - Math.min(24, Math.max(0, h)) / 24 * 220;

    function draw() {
      const a = val('bn-alpha'); $('#bn-alpha-out').textContent = fmt(a, 1);
      const run = base.map(b => apply(b, feature, a));
      const dh = run.reduce((s, x, i) => s + x.h - base[i].h, 0) / N;
      const dv = run.reduce((s, x, i) => s + (x.v - base[i].v) / base[i].v, 0) / N * 100;
      const ok = run.filter(x => x.ok).length;

      clear(svg);
      svg.appendChild(el('rect', { x: 50, y: 20, width: 570, height: 240, rx: 10, class: 's-box' }));
      svg.appendChild(el('text', { x: 20, y: 14, class: 't-sm s-muted' }, 'HUBHÖHE, cm'));
      svg.appendChild(el('text', { x: 620, y: 284, 'text-anchor': 'end', class: 't-sm s-muted' }, 'GESCHWINDIGKEIT DES ENDEFFEKTORS, mm pro Schritt'));
      [0, 10, 20, 30].forEach(v => { svg.appendChild(el('line', { x1: X(v), y1: 250, x2: X(v), y2: 256, class: 'axis' })); svg.appendChild(el('text', { x: X(v), y: 274, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(v))); });
      [0, 8, 16, 24].forEach(h => { svg.appendChild(el('line', { x1: 54, y1: Y(h), x2: 60, y2: Y(h), class: 'axis' })); svg.appendChild(el('text', { x: 44, y: Y(h) + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, String(h))); });
      svg.appendChild(el('text', { x: 612, y: 38, 'text-anchor': 'end', class: 't-sm s-muted' }, `grau: ohne Eingriff · farbig: Feature ${feature} bei α = ${fmt(a, 1)} · Kreuz: gescheitert`));
      svg.appendChild(el('text', { x: 612, y: 54, 'text-anchor': 'end', class: 't-sm' + (guess ? ' t-b' : ' s-muted') }, guess ? `dein Name: ${NAMES[guess - 1]} (${guess === feature ? 'Treffer' : 'kein Treffer'})` : 'noch kein Name gewählt'));
      base.forEach((b, i) => {
        const x0 = X(b.v), y0 = Y(b.h), x1 = X(run[i].v), y1 = Y(run[i].h);
        svg.appendChild(el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: 'var(--muted)', 'stroke-width': 1, opacity: 0.5 }));
        svg.appendChild(el('circle', { cx: x0, cy: y0, r: 3.5, class: 's-muted', opacity: 0.6 }));
        if (run[i].ok) svg.appendChild(el('circle', { cx: x1, cy: y1, r: 4.5, fill: 'var(--robot)' }));
        else svg.appendChild(el('path', { d: `M${x1 - 5} ${y1 - 5}L${x1 + 5} ${y1 + 5}M${x1 - 5} ${y1 + 5}L${x1 + 5} ${y1 - 5}`, stroke: 'var(--fail)', 'stroke-width': 2.2 }));
      });

      $('#bn-dh').textContent = (dh >= 0 ? '+' : '−') + fmt(Math.abs(dh), 1) + ' cm';
      $('#bn-dv').textContent = (dv >= 0 ? '+' : '−') + fmt(Math.abs(dv), 0) + ' %';
      $('#bn-sr').textContent = `${ok} / ${N} (${Math.round(ok / N * 100)} %)`;
      $('#bn-guess').textContent = guess ? `${NAMES[guess - 1]}: ${guess === feature ? 'Treffer' : 'kein Treffer'}` : '–';
      [1, 2, 3].forEach(f => $('#bn-f' + f).setAttribute('aria-pressed', String(f === feature)));
      [1, 2, 3].forEach(g => $('#bn-g' + g).setAttribute('aria-pressed', String(g === guess)));
      $('#bn-msg').textContent = a === 1 ? 'Bei α = 1 ist nichts verändert. Dreh den Regler in beide Richtungen und sieh, was mit den Punkten passiert, nicht nur mit der Erfolgsrate.'
        : guess ? (guess === feature ? 'Richtig. Der Name kommt aus dem Verhalten: Ereignis plus gemessene Bahnwirkung.' : 'Schau auf alle drei Zahlen: Verschiebt sich der Mittelwert, oder streuen die Punkte nur?')
        : 'Wähle unten einen Namen, sobald du die Verschiebung gesehen hast.';
    }
    bind(['bn-alpha'], draw);
    [1, 2, 3].forEach(f => $('#bn-f' + f).addEventListener('click', () => { feature = f; guess = 0; draw(); }));
    [1, 2, 3].forEach(g => $('#bn-g' + g).addEventListener('click', () => { guess = g; draw(); }));
  })();
})();
