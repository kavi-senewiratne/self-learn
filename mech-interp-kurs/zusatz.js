/* Zusatz: two labs. (a) grokking curve from a two-circuit toy, (b) patchscope on a toy source model.
   Helpers copied from course.js (kept local on purpose: course.js stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const big = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };

  /* ---------- Lab (a): grokking. Two circuits compete, as in Nanda et al. 2023 / Varma et al. 2023:
     memorisation is reached fast; the generalising circuit grows slowly, driven by weight decay, and
     the model only "switches" when the general circuit carries the training loss alone. ---------- */
  const gk = $('#grok');
  if (gk) {
    const svg = $('#gk-svg');
    const T_MAX = 50000;                 // epochs shown (log axis)
    let seed = 0;
    const hash = s => { const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
    const draw = () => {
      const lam = val('gk-wd'), f = val('gk-frac');
      $('#gk-wd-out').textContent = fmt(lam, 1); $('#gk-frac-out').textContent = fmt(f, 2);
      const jit = 0.8 + 0.45 * hash(seed);                     // one "random seed" per training run
      // memorisation time grows mildly with the amount of data to memorise (more pairs, more epochs)
      const tMem = (150 + 450 * f) * (0.9 + 0.2 * hash(seed + 7));
      // delayed generalisation: fitted to the fractions Nanda quotes (0,25: 25k; 0,3: 10k; 0,4: 3,5k epochs at weight decay 1)
      const A = 354, k = 1.42, f0 = 0.2;
      const tGrok = lam > 0 && f > f0 ? tMem + jit * A / (lam * Math.pow(f - f0, k)) : Infinity;
      const groks = tGrok < T_MAX;
      // curves on a log-epoch axis
      const sig = (x, c, w) => 1 / (1 + Math.exp(-(x - c) / w));
      const L = Math.log10, X0 = 1.3, X1 = L(T_MAX);
      const trainAcc = t => 0.009 + 0.991 * sig(L(t), L(tMem), 0.12);
      const circ = t => isFinite(tGrok) ? sig(L(t), L(tGrok) - 0.12, 0.22) : 0.0;          // hidden strength of the general circuit
      const testAcc = t => 0.009 + 0.991 * (isFinite(tGrok) ? sig(L(t), L(tGrok), 0.07) : 0);
      const noise = (t, a) => a * (hash(seed * 31 + Math.round(L(t) * 40)) - 0.5);
      // layout
      const ox = 50, oy = 26, W = 520, H = 200;
      const px = t => ox + W * (L(t) - X0) / (X1 - X0), py = v => oy + H * (1 - v);
      svg.textContent = '';
      // phase bands
      const bands = [[20, tMem, 'Memorisieren', 's-box']];
      if (groks) { bands.push([tMem, tGrok, 'Schaltkreisbildung', 's-acc']); bands.push([tGrok, Math.min(T_MAX, tGrok * 2.2), 'Aufräumen', 's-safe']); }
      else bands.push([tMem, T_MAX, 'Schaltkreisbildung (unvollendet)', 's-acc']);
      bands.forEach(([a, b, name, cls]) => {
        const x1 = px(a), x2 = px(b); if (x2 - x1 < 8) return;
        svg.append(el('rect', { x: x1, y: oy, width: x2 - x1, height: H, class: cls, 'fill-opacity': .35, stroke: 'none' }));
        if (x2 - x1 > 6.2 * name.length) svg.append(el('text', { x: (x1 + x2) / 2, y: oy + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, name));
      });
      // axes
      svg.append(el('line', { x1: ox, x2: ox + W, y1: oy + H, y2: oy + H, class: 'axis' }), el('line', { x1: ox, x2: ox, y1: oy, y2: oy + H, class: 'axis' }));
      [20, 100, 1000, 10000, 50000].forEach(t => { svg.append(el('line', { x1: px(t), x2: px(t), y1: oy + H, y2: oy + H + 4, class: 'axis' })); svg.append(el('text', { x: px(t), y: oy + H + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, big(t))); });
      svg.append(el('text', { x: ox + W / 2, y: oy + H + 32, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Epochen (logarithmisch)'));
      [0, 0.5, 1].forEach(v => svg.append(el('text', { x: ox - 6, y: py(v) + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, Math.round(100 * v) + ' %')));
      const path = (fn, cls, extra) => {
        let d = ''; for (let i = 0; i <= 160; i++) { const t = Math.pow(10, X0 + (X1 - X0) * i / 160); const v = Math.max(0, Math.min(1, fn(t))); d += (i ? 'L' : 'M') + px(t).toFixed(1) + ' ' + py(v).toFixed(1); }
        svg.append(el('path', Object.assign({ d, fill: 'none', 'stroke-width': 2.2, class: cls }, extra || {})));
      };
      path(t => trainAcc(t) + noise(t, 0.03), '', { stroke: 'var(--safe)' });
      path(t => circ(t), '', { stroke: 'var(--muted)', 'stroke-dasharray': '5 4', 'stroke-width': 1.6 });
      path(t => testAcc(t) + noise(t, 0.03), '', { stroke: 'var(--accent)' });
      if (groks) { svg.append(el('line', { x1: px(tGrok), x2: px(tGrok), y1: oy, y2: oy + H, stroke: 'var(--accent)', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' })); svg.append(el('circle', { cx: px(tGrok), cy: py(0.5), r: 5, fill: 'var(--accent)' })); }
      // legend (right column)
      const lx = 592;
      [['var(--safe)', 'Trainings-', 'genauigkeit', ''], ['var(--accent)', 'Test-', 'genauigkeit', ''], ['var(--muted)', 'allgemeiner', 'Schaltkreis', '5 4']].forEach(([c, a, b, da], i) => {
        const y = oy + 20 + i * 52;
        svg.append(el('line', { x1: lx, x2: lx + 26, y1: y, y2: y, stroke: c, 'stroke-width': 2.2, 'stroke-dasharray': da }));
        svg.append(el('text', { x: lx, y: y + 16, class: 't-sm' }, a)); svg.append(el('text', { x: lx, y: y + 30, class: 't-sm' }, b));
      });
      svg.append(el('text', { x: lx, y: oy + H + 16, class: 't-sm s-muted' }, 'Lauf ' + (seed + 1)));
      // readouts
      $('#gk-mem').textContent = big(tMem);
      $('#gk-grok').textContent = groks ? big(tGrok) : 'kein Umschlag';
      $('#gk-delay').textContent = groks ? fmt(tGrok / tMem, 1) + ' ×' : '–';
      $('#gk-msg').textContent = lam === 0
        ? 'Ohne Weight Decay fehlt der Anreiz zur Einfachheit: Das Netz bleibt beim Auswendiglernen, die Testgenauigkeit bleibt bei 1 von 113. Nanda: Kleiner Weight Decay grokkt noch, nur viel später.'
        : !groks ? 'Memorisiert nach ' + big(tMem) + ' Epochen, aber der allgemeine Schaltkreis wächst zu langsam: Bei Datenanteil ' + fmt(f, 2) + ' und Weight Decay ' + fmt(lam, 1) + ' kommt der Umschlag erst nach 50.000 Epochen. Mehr Daten oder mehr Weight Decay.'
        : tGrok / tMem < 3 ? 'Mit so viel Daten ist Auswendiglernen kaum billiger als der Algorithmus: Beide Schaltkreise entstehen fast zugleich. Nanda würde das nicht mehr Grokking nennen.'
        : 'Trainingsgenauigkeit 100 % ab Epoche ' + big(tMem) + ', Test erst ab ' + big(tGrok) + '. Dazwischen wächst der allgemeine Schaltkreis leise (gestrichelt); der Umschlag kommt, sobald er das Auswendiggelernte ersetzen kann.';
    };
    bind(['gk-wd', 'gk-frac'], draw);
    $('#gk-train').addEventListener('click', () => { seed++; draw(); });
  }

  /* ---------- Lab (b): patchscope. A toy source model whose hidden state at layer l mixes three contents
     (token identity, entity attributes, next-token prediction). A target prompt reads them out with its own weights;
     patching deeper into the target blurs the read-out, as Ghandeharioun et al. 2024 report. ---------- */
  const ps = $('#patchscope');
  if (ps) {
    const svg = $('#ps-svg');
    const NL = 12;
    const content = l => { const tok = Math.exp(-l / 3.2), ent = Math.exp(-Math.pow((l - 6) / 2.6, 2)), nxt = 1 / (1 + Math.exp(-(l - 8.5) / 1.1)); return [tok, ent, nxt]; };
    const PROMPTS = {
      ident: { name: 'Identitäts-Prompt', text: '„Katze ist Katze; 135 ist 135; hallo ist hallo; ? ist“', cands: [['„in“', [3.2, 0, 0]], ['„Eiffelturm“', [0, 2.6, 0]], ['„Paris“', [0, 0.3, 3.0]], ['„Frankreich“', [0, 1.2, 0.6]]] },
      desc: { name: 'Beschreibungs-Prompt', text: '„? ist …“', cands: [['ein Wort', [2.6, 0, 0]], ['ein Eisenturm in Paris', [0, 3.0, 0]], ['die Stadt Paris', [0, 0.5, 2.6]], ['ein Land in Europa', [0, 1.1, 0.7]]] }
    };
    const CONTENT_NAMES = ['Token-Identität', 'Eigenschaften der Entität', 'Vorhersage des nächsten Tokens'];
    const probs = (l, mode, lt) => {
      const c = content(l), sharp = 1.6 / (1 + lt / 3);                 // deep target layer: blurred read-out
      const z = PROMPTS[mode].cands.map(([, w]) => sharp * (w[0] * c[0] + w[1] * c[1] + w[2] * c[2]));
      const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s);
    };
    const draw = () => {
      const l = val('ps-layer'), lt = val('ps-target'), mode = $('#ps-mode').checked ? 'desc' : 'ident';
      $('#ps-layer-out').textContent = l; $('#ps-target-out').textContent = lt;
      const P = PROMPTS[mode], p = probs(l, mode, lt), c = content(l);
      svg.textContent = '';
      // source model column
      const sx = 20, sy = 30, cw = 150, rh = 18;
      svg.append(el('text', { x: sx, y: 18, class: 't-sm s-muted' }, 'Quelle: „Der Eiffelturm steht in“'));
      for (let i = NL; i >= 0; i--) {
        const y = sy + (NL - i) * rh;
        svg.append(el('rect', { x: sx, y, width: cw, height: rh - 1, rx: 3, class: i === l ? 's-acc' : 's-box' }));
        svg.append(el('text', { x: sx + 6, y: y + 13, class: 't-sm' + (i === l ? ' t-b' : ' s-muted') }, 'Schicht ' + i));
      }
      // content bars of the chosen layer
      const bx = 200, by = 40, bw = 150;
      svg.append(el('text', { x: bx, y: 18, class: 't-sm s-muted' }, 'Inhalt von h an Schicht ' + l));
      [['Token', c[0], 'var(--muted)'], ['Entität', c[1], 'var(--accent)'], ['Vorhersage', c[2], 'var(--robot)']].forEach(([n, v, col], i) => {
        const y = by + i * 46;
        svg.append(el('text', { x: bx, y: y + 10, class: 't-sm' }, n));
        svg.append(el('rect', { x: bx, y: y + 16, width: bw, height: 12, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: bx, y: y + 16, width: Math.max(1, bw * v), height: 12, rx: 3, fill: col }));
        svg.append(el('text', { x: bx + bw + 6, y: y + 26, class: 't-sm s-muted' }, fmt(v, 2)));
      });
      // arrow source -> target
      const defs = el('defs'), marker = el('marker', { id: 'ps-arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      marker.append(el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--accent)' })); defs.append(marker); svg.append(defs);
      svg.append(el('path', { d: 'M' + (sx + cw) + ' ' + (sy + (NL - l) * rh + 8) + ' L' + (bx - 8) + ' ' + (by + 60), stroke: 'var(--accent)', 'stroke-width': 1.5, fill: 'none', 'marker-end': 'url(#ps-arr)' }));
      // target model + prompt
      const tx = 410, ty = 30;
      svg.append(el('text', { x: tx, y: 18, class: 't-sm s-muted' }, 'Ziel: ' + P.name + ', Schicht ' + lt));
      svg.append(el('rect', { x: tx, y: ty, width: 215, height: 34, rx: 6, class: 's-rob' }));
      svg.append(el('text', { x: tx + 8, y: ty + 21, class: 't-sm' }, P.text.length > 34 ? P.text.slice(0, 33) + '…' : P.text));
      svg.append(el('path', { d: 'M' + (bx + bw + 40) + ' ' + (by + 60) + ' L' + (tx - 8) + ' ' + (ty + 17), stroke: 'var(--accent)', 'stroke-width': 1.5, fill: 'none', 'marker-end': 'url(#ps-arr)' }));
      svg.append(el('text', { x: tx, y: ty + 56, class: 't-sm s-muted' }, 'Das Zielmodell schreibt weiter:'));
      const best = p.indexOf(Math.max(...p));
      P.cands.forEach(([name], i) => {
        const y = ty + 66 + i * 34;
        svg.append(el('text', { x: tx, y: y + 11, class: 't-sm' + (i === best ? ' t-b' : '') }, name));
        svg.append(el('rect', { x: tx, y: y + 16, width: 180, height: 10, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: tx, y: y + 16, width: Math.max(1, 180 * p[i]), height: 10, rx: 3, fill: i === best ? 'var(--accent)' : 'var(--muted)' }));
        svg.append(el('text', { x: tx + 186, y: y + 25, class: 't-sm s-muted' }, fmt(100 * p[i], 0) + ' %'));
      });
      // strip: best description per source layer
      const gy = 282, gx = 20, gw = 28;
      svg.append(el('text', { x: gx, y: gy - 6, class: 't-sm s-muted' }, 'Beste Beschreibung je Quellschicht (0 bis 12):'));
      const cols = ['var(--muted)', 'var(--accent)', 'var(--robot)', 'var(--warn)'];
      for (let i = 0; i <= NL; i++) {
        const q = probs(i, mode, lt), b = q.indexOf(Math.max(...q));
        svg.append(el('rect', { x: gx + i * gw, y: gy, width: gw - 2, height: 18, rx: 3, fill: cols[b], 'fill-opacity': i === l ? 1 : .45 }));
        svg.append(el('text', { x: gx + i * gw + (gw - 2) / 2, y: gy + 13, 'text-anchor': 'middle', class: 't-sm', fill: 'var(--bg)' }, String(i)));
      }
      P.cands.forEach(([name], i) => { const x = 20 + i * 155; svg.append(el('rect', { x, y: gy + 26, width: 10, height: 10, rx: 2, fill: cols[i] })); svg.append(el('text', { x: x + 14, y: gy + 35, class: 't-sm s-muted' }, name.length > 20 ? name.slice(0, 19) + '…' : name)); });
      // readouts
      const dom = c.indexOf(Math.max(...c));
      $('#ps-best').textContent = P.cands[best][0];
      $('#ps-p').textContent = fmt(100 * p[best], 0) + ' %';
      $('#ps-content').textContent = CONTENT_NAMES[dom];
      $('#ps-msg').textContent = (mode === 'ident'
        ? 'Der Identitäts-Prompt bittet das Zielmodell, den eingesetzten Zustand einfach zu wiederholen. '
        : 'Der Beschreibungs-Prompt bittet das Zielmodell, den eingesetzten Zustand in Worten zu erklären. ')
        + (dom === 0 ? 'An Schicht ' + l + ' trägt h vor allem die Token-Identität: Die Antwort nennt das Wort, nicht die Sache.'
          : dom === 1 ? 'An Schicht ' + l + ' trägt h vor allem Eigenschaften der Entität: Hier kann das Modell erklären, worum es geht.'
          : 'An Schicht ' + l + ' trägt h schon die Vorhersage: Die Antwort ist das nächste Token, wie beim Logit Lens.')
        + (lt >= 6 ? ' Zielschicht ' + lt + ' ist tief: Die Verteilung wird flach, weil das Zielmodell den fremden Zustand kaum noch verarbeitet.' : '');
    };
    bind(['ps-layer', 'ps-target'], draw);
    $('#ps-mode').addEventListener('change', draw);
  }
})();
