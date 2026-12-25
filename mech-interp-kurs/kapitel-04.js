/* Kapitel 4: Probes und lineare Richtungen. Two labs: (a) train a probe on 2-D activations with a control task,
   (b) probe the same concept in every layer of a toy network. Helpers copied from course.js (course.js stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => { const e = $('#' + id); e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); };

  /* deterministic pseudo random numbers (mulberry32), so the picture is the same after a reload */
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const gauss = r => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const sig = z => 1 / (1 + Math.exp(-z));

  /* logistic regression by gradient descent: X rows of length d, y in {0,1}. Returns {w, b, acc}. */
  function logreg(X, y, iters, lr, l2) {
    const d = X[0].length, n = X.length; const w = new Array(d).fill(0); let b = 0;
    for (let it = 0; it < iters; it++) {
      const gw = new Array(d).fill(0); let gb = 0;
      for (let i = 0; i < n; i++) {
        let z = b; for (let k = 0; k < d; k++) z += w[k] * X[i][k];
        const e = sig(z) - y[i]; gb += e; for (let k = 0; k < d; k++) gw[k] += e * X[i][k];
      }
      for (let k = 0; k < d; k++) w[k] -= lr * (gw[k] / n + l2 * w[k]); b -= lr * gb / n;
    }
    const pred = x => { let z = b; for (let k = 0; k < d; k++) z += w[k] * x[k]; return z > 0 ? 1 : 0; };
    let ok = 0; for (let i = 0; i < n; i++) if (pred(X[i]) === y[i]) ok++;
    return { w, b, acc: ok / n, pred };
  }

  /* tiny MLP probe (one hidden layer, tanh, gradient descent with momentum); capacity enough to memorise random labels in 2-D */
  function mlp(X, y, hidden, iters, lr, seed) {
    const r = rng(seed), d = X[0].length, n = X.length, scale = 3, mom = 0.95;
    const W1 = Array.from({ length: hidden }, () => Array.from({ length: d }, () => gauss(r) * scale)), b1 = Array.from({ length: hidden }, () => gauss(r) * scale * 0.5);
    const W2 = Array.from({ length: hidden }, () => gauss(r) * 0.5); let b2 = 0;
    const vW1 = W1.map(row => row.map(() => 0)), vb1 = new Array(hidden).fill(0), vW2 = new Array(hidden).fill(0); let vb2 = 0;
    const fwd = x => { const h = W1.map((row, j) => Math.tanh(row.reduce((s, wk, k) => s + wk * x[k], b1[j]))); let z = b2; for (let j = 0; j < hidden; j++) z += W2[j] * h[j]; return { h, z }; };
    for (let it = 0; it < iters; it++) {
      const gW1 = W1.map(row => row.map(() => 0)), gb1 = new Array(hidden).fill(0), gW2 = new Array(hidden).fill(0); let gb2 = 0;
      for (let i = 0; i < n; i++) {
        const { h, z } = fwd(X[i]); const e = sig(z) - y[i]; gb2 += e;
        for (let j = 0; j < hidden; j++) { gW2[j] += e * h[j]; const dh = e * W2[j] * (1 - h[j] * h[j]); gb1[j] += dh; for (let k = 0; k < d; k++) gW1[j][k] += dh * X[i][k]; }
      }
      for (let j = 0; j < hidden; j++) {
        vW2[j] = mom * vW2[j] - lr * gW2[j] / n; W2[j] += vW2[j]; vb1[j] = mom * vb1[j] - lr * gb1[j] / n; b1[j] += vb1[j];
        for (let k = 0; k < d; k++) { vW1[j][k] = mom * vW1[j][k] - lr * gW1[j][k] / n; W1[j][k] += vW1[j][k]; }
      }
      vb2 = mom * vb2 - lr * gb2 / n; b2 += vb2;
    }
    const pred = x => (fwd(x).z > 0 ? 1 : 0);
    let ok = 0; for (let i = 0; i < n; i++) if (pred(X[i]) === y[i]) ok++;
    return { acc: ok / n, pred };
  }

  /* ===== Lab A: train a probe on 2-D activations, with Hewitt's control task ===== */
  const pr = $('#probe');
  if (pr) {
    const svg = $('#pr-svg'); let seed = 7;
    const N = 50;   // points per class
    const draw = () => {
      const sep = val('pr-sep'), noise = val('pr-noise'), control = $('#pr-control').checked, useMlp = $('#pr-mlp').checked;
      $('#pr-sep-out').textContent = fmt(sep, 1); $('#pr-noise-out').textContent = fmt(noise, 2);
      // activations: two classes of "concept present / absent", means separated along a slanted direction
      const r = rng(seed), dir = [Math.cos(0.6), Math.sin(0.6)];
      const X = [], yReal = [], yRand = [];
      for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) {
        const s = (c - 0.5) * sep;
        X.push([s * dir[0] + noise * gauss(r), s * dir[1] + noise * gauss(r)]); yReal.push(c); yRand.push(r() < 0.5 ? 0 : 1);
      }
      const fit = (y, sd) => useMlp ? mlp(X, y, 32, 400, 0.5, sd) : logreg(X, y, 300, 0.5, 0.001);
      const real = fit(yReal, 11), rand = fit(yRand, 11);
      const shown = control ? rand : real, y = control ? yRand : yReal;
      const selectivity = real.acc - rand.acc;
      // drawing
      svg.textContent = '';
      const defs = el('defs', {}), mk = el('marker', { id: 'pr-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      mk.append(el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--robot)' })); defs.append(mk); svg.append(defs);
      const cx = 170, cy = 150, S = 42;   // 1 unit = 42 px
      const px = v => cx + v * S, py = v => cy - v * S;
      // decision regions as a coarse raster (works for the MLP boundary too)
      // one path per class (not rects, so the checker does not treat raster cells as text boxes)
      const cells = ['', ''], step = 0.3, cw = step * S;
      for (let i = 0; i < 24; i++) for (let j = 0; j < 20; j++) {
        const gx = -3.6 + i * step, gy = -3 + j * step, p = shown.pred([gx + step / 2, gy + step / 2]);
        cells[p] += 'M' + px(gx).toFixed(1) + ' ' + py(gy + step).toFixed(1) + 'h' + cw.toFixed(1) + 'v' + cw.toFixed(1) + 'h-' + cw.toFixed(1) + 'z';
      }
      svg.append(el('path', { d: cells[1], fill: 'var(--accent)', 'fill-opacity': 0.08 }), el('path', { d: cells[0], fill: 'var(--muted)', 'fill-opacity': 0.08 }));
      svg.append(el('line', { x1: px(-3.6), x2: px(3.6), y1: cy, y2: cy, class: 'axis' }), el('line', { x1: cx, x2: cx, y1: py(3), y2: py(-3), class: 'axis' }));
      svg.append(el('text', { x: px(3.6), y: cy + 16, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Aktivierung 1'), el('text', { x: cx + 6, y: py(3) + 12, class: 't-sm s-muted' }, 'Aktivierung 2'));
      X.forEach((p, i) => svg.append(el('circle', { cx: px(p[0]), cy: py(p[1]), r: 3.5, fill: y[i] ? 'var(--accent)' : 'var(--surface)', stroke: y[i] ? 'var(--accent)' : 'var(--muted)', 'stroke-width': 1.5 })));
      if (!useMlp) {
        // separating line w·x + b = 0 and the probe direction w
        const { w, b } = shown, nrm = Math.hypot(w[0], w[1]) || 1;
        if (nrm > 1e-6) {
          const x0 = -b * w[0] / (nrm * nrm), y0 = -b * w[1] / (nrm * nrm), tx = -w[1] / nrm, ty = w[0] / nrm;
          // clip the line x0 + t*tx, y0 + t*ty to the raster box [-3.6, 3.6] x [-3, 3] (Liang-Barsky)
          let t0 = -1e9, t1 = 1e9;
          [[tx, x0, -3.6, 3.6], [ty, y0, -3, 3]].forEach(([d, o, lo, hi]) => { if (Math.abs(d) > 1e-9) { const a = (lo - o) / d, c = (hi - o) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } });
          if (t0 < t1) svg.append(el('line', { x1: px(x0 + t0 * tx), y1: py(y0 + t0 * ty), x2: px(x0 + t1 * tx), y2: py(y0 + t1 * ty), stroke: 'var(--robot)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
          svg.append(el('line', { x1: px(x0), y1: py(y0), x2: px(x0 + 1.4 * w[0] / nrm), y2: py(y0 + 1.4 * w[1] / nrm), stroke: 'var(--robot)', 'stroke-width': 2.5, 'marker-end': 'url(#pr-arrow)' }));
          svg.append(el('text', { x: px(x0 + 1.5 * w[0] / nrm) + 4, y: py(y0 + 1.5 * w[1] / nrm), class: 't-sm t-b', fill: 'var(--robot)' }, 'w'));
        }
      }
      svg.append(el('text', { x: 20, y: 14, class: 't-sm s-muted' }, control ? 'Kontrollaufgabe: Labels zufällig gewürfelt' : 'Echte Aufgabe: Konzept vorhanden (gefüllt) oder nicht'));
      svg.append(el('text', { x: 20, y: 292, class: 't-sm s-muted' }, (useMlp ? 'MLP-Probe (32 verborgene Einheiten)' : 'lineares Probe: w·h + b = 0 gestrichelt') + ', Fläche = Vorhersage'));
      // right: bars for accuracy real / control / selectivity
      const bx = 420, by = 40, bw = 60, bh = 200;
      const bar = (i, v, label, cls) => {
        const x = bx + i * (bw + 30), h = Math.max(0, v) * bh;
        svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: cls }));
        svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(100 * v, 0) + ' %'));
        svg.append(el('text', { x: x + bw / 2, y: by + bh + 16, 'text-anchor': 'middle', class: 't-sm' }, label));
      };
      svg.append(el('line', { x1: bx - 10, x2: bx + 3 * bw + 70, y1: by + bh, y2: by + bh, class: 'axis' }));
      svg.append(el('line', { x1: bx - 10, x2: bx + 3 * bw + 70, y1: by + bh / 2, y2: by + bh / 2, class: 'axis', 'stroke-dasharray': '3 4' }));
      svg.append(el('text', { x: bx - 14, y: by + bh / 2 + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, '50 %'));
      bar(0, real.acc, 'echte Aufgabe', 's-acc'); bar(1, rand.acc, 'Kontrolle', 's-box'); bar(2, selectivity, 'Selektivität', selectivity > 0.25 ? 's-safe' : 's-fail');
      svg.append(el('text', { x: bx + 1.5 * bw + 30, y: 14, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Genauigkeit auf den 100 Trainingspunkten'));
      $('#pr-acc').textContent = fmt(100 * real.acc, 0) + ' %'; $('#pr-ctl').textContent = fmt(100 * rand.acc, 0) + ' %'; $('#pr-sel').textContent = fmt(100 * selectivity, 0) + ' Punkte';
      const d = sep / Math.max(noise, 1e-6);
      $('#pr-d').textContent = fmt(d, 1);
      let msg;
      if (useMlp) msg = 'Das MLP-Probe liest ' + fmt(100 * real.acc, 0) + ' % echt, aber auch ' + fmt(100 * rand.acc, 0) + ' % der gewürfelten Labels: Es lernt auswendig. Die Selektivität fällt auf ' + fmt(100 * selectivity, 0) + ' Punkte, und die Genauigkeit allein beweist nichts mehr.';
      else if (real.acc < 0.7) msg = 'Bei Abstand ' + fmt(sep, 1) + ' und Rauschen ' + fmt(noise, 2) + ' (d = ' + fmt(d, 1) + ') überlappen die Wolken. Ein lineares Probe findet das Konzept nicht, oder es ist nicht linear da.';
      else msg = 'Lineares Probe: ' + fmt(100 * real.acc, 0) + ' % auf der echten Aufgabe, nur ' + fmt(100 * rand.acc, 0) + ' % auf den gewürfelten Labels. Die Differenz von ' + fmt(100 * selectivity, 0) + ' Punkten ist die Selektivität: Das Probe liest, es merkt sich nicht.';
      $('#pr-msg').textContent = msg;
    };
    bind(['pr-sep', 'pr-noise', 'pr-control', 'pr-mlp'], draw);
    $('#pr-neu').addEventListener('click', () => { seed = (seed * 31 + 17) % 1000003; draw(); });
  }

  /* ===== Lab B: probe per layer of a toy network. The concept is written into the residual stream in a middle layer
     and (optionally) overwritten later. One logistic probe per layer; readouts find the first and last layer that "knows". ===== */
  const sc = $('#schicht');
  if (sc) {
    const svg = $('#sc-svg'), L = 6, D = 8, N = 80;
    const draw = () => {
      const layer = val('sc-layer'), noise = val('sc-noise'), over = $('#sc-ueber').checked, nTrain = val('sc-n');
      $('#sc-layer-out').textContent = layer; $('#sc-noise-out').textContent = fmt(noise, 2); $('#sc-n-out').textContent = nTrain;
      // signal strength per layer: appears in layer 3, peaks in 4, is overwritten from 5 on (if the switch is set)
      const strength = l => { const up = [0, 0.15, 1.0, 1.2, 1.2, 1.2][l - 1]; return over ? up * [1, 1, 1, 1, 0.3, 0.05][l - 1] : up; };
      const r = rng(23);
      // fixed concept direction per layer (slowly rotating), fixed random base activations
      const dirs = []; let d0 = Array.from({ length: D }, () => gauss(r));
      for (let l = 0; l < L; l++) { const nrm = Math.hypot(...d0); dirs.push(d0.map(v => v / nrm)); d0 = d0.map(v => v + 0.35 * gauss(r)); }
      const labels = Array.from({ length: N }, (_, i) => i % 2);
      const base = Array.from({ length: N }, () => Array.from({ length: L }, () => Array.from({ length: D }, () => gauss(r))));
      const acts = l => base.map((rows, i) => rows[l - 1].map((v, k) => noise * v + (labels[i] - 0.5) * 2 * strength(l) * dirs[l - 1][k]));
      const probes = []; const accs = [];
      for (let l = 1; l <= L; l++) {
        const X = acts(l), Xt = X.slice(0, nTrain), yt = labels.slice(0, nTrain);
        const p = logreg(Xt, yt, 250, 0.4, 0.01);
        // evaluate on the held-out rest (if any), else on the training set
        const Xe = nTrain < N ? X.slice(nTrain) : Xt, ye = nTrain < N ? labels.slice(nTrain) : yt;
        let ok = 0; Xe.forEach((x, i) => { if (p.pred(x) === ye[i]) ok++; });
        probes.push(p); accs.push(ok / Xe.length);
      }
      const thr = 0.9;
      const first = accs.findIndex(a => a >= thr) + 1;
      let last = 0; accs.forEach((a, i) => { if (a >= thr) last = i + 1; });
      svg.textContent = '';
      // left: accuracy over layer
      const gx = 50, gy = 30, gw = 300, gh = 200;
      svg.append(el('rect', { x: gx, y: gy, width: gw, height: gh, class: 's-box' }));
      [0.5, 0.75, 1].forEach(v => { const yy = gy + gh - v * gh; svg.append(el('line', { x1: gx, x2: gx + gw, y1: yy, y2: yy, class: 'axis' })); svg.append(el('text', { x: gx - 6, y: yy + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, fmt(100 * v, 0) + ' %')); });
      svg.append(el('line', { x1: gx, x2: gx + gw, y1: gy + gh - thr * gh, y2: gy + gh - thr * gh, stroke: 'var(--safe)', 'stroke-dasharray': '4 3' }));
      svg.append(el('text', { x: gx + 6, y: gy + gh - thr * gh - 4, class: 't-sm', fill: 'var(--safe)' }, 'Schwelle 90 %'));
      const lx = l => gx + 25 + (l - 1) * (gw - 50) / (L - 1), ly = a => gy + gh - a * gh;
      let path = ''; accs.forEach((a, i) => { path += (i ? ' L' : 'M') + lx(i + 1) + ' ' + ly(a); });
      svg.append(el('path', { d: path, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
      accs.forEach((a, i) => {
        const l = i + 1; svg.append(el('circle', { cx: lx(l), cy: ly(a), r: l === layer ? 6 : 3.5, fill: l === layer ? 'var(--robot)' : 'var(--accent)' }));
        svg.append(el('text', { x: lx(l), y: gy + gh + 16, 'text-anchor': 'middle', class: 't-sm' + (l === layer ? ' t-b' : '') }, 'S' + l));
      });
      svg.append(el('text', { x: gx + gw / 2, y: gy + gh + 32, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Probe-Genauigkeit je Schicht (Testpunkte)'));
      svg.append(el('text', { x: gx, y: 20, class: 't-sm s-muted' }, 'Ein Probe pro Schicht, gleicher Datensatz'));
      // right: the chosen layer's activations projected onto the probe direction (x) and a fixed orthogonal direction (y)
      const p = probes[layer - 1], X = acts(layer), wn = Math.hypot(...p.w) || 1, w = p.w.map(v => v / wn);
      let o = Array.from({ length: D }, (_, k) => (k === 0 ? 1 : 0.3 * ((k * 7) % 3 - 1))); const dot = o.reduce((s, v, k) => s + v * w[k], 0); o = o.map((v, k) => v - dot * w[k]); const on = Math.hypot(...o) || 1; o = o.map(v => v / on);
      const px0 = 560, py0 = 130, S = 28;
      svg.append(el('rect', { x: 400, y: 30, width: 320, height: 200, class: 's-box' }));
      svg.append(el('line', { x1: 410, x2: 710, y1: py0, y2: py0, class: 'axis' }), el('line', { x1: px0, x2: px0, y1: 40, y2: 220, class: 'axis' }));
      svg.append(el('text', { x: 706, y: py0 - 6, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Richtung w'));
      svg.append(el('text', { x: px0 + 5, y: 50, class: 't-sm s-muted' }, 'orthogonal'));
      X.forEach((x, i) => {
        const a = x.reduce((s, v, k) => s + v * w[k], 0), b = x.reduce((s, v, k) => s + v * o[k], 0);
        const cx = Math.max(412, Math.min(708, px0 + a * S)), cy = Math.max(42, Math.min(218, py0 - b * S));
        svg.append(el('circle', { cx, cy, r: 3, fill: labels[i] ? 'var(--accent)' : 'var(--surface)', stroke: labels[i] ? 'var(--accent)' : 'var(--muted)', 'stroke-width': 1.4, opacity: i < nTrain ? 1 : 0.5 }));
      });
      // mean difference arrow along w
      const m = [0, 0], cnt = [0, 0]; X.forEach((x, i) => { m[labels[i]] += x.reduce((s, v, k) => s + v * w[k], 0); cnt[labels[i]]++; });
      const m0 = m[0] / cnt[0], m1 = m[1] / cnt[1];
      svg.append(el('line', { x1: Math.max(412, Math.min(708, px0 + m0 * S)), x2: Math.max(412, Math.min(708, px0 + m1 * S)), y1: py0, y2: py0, stroke: 'var(--robot)', 'stroke-width': 3 }));
      svg.append(el('text', { x: 560, y: 20, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Schicht ' + layer + ': Aktivierungen entlang des Probes'));
      svg.append(el('text', { x: 560, y: 246, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Balken = Abstand der Klassenmittel entlang w'));
      // readouts
      const accL = accs[layer - 1];
      // Cohen's d along the probe direction
      let v0 = 0, v1 = 0; X.forEach((x, i) => { const a = x.reduce((s, v, k) => s + v * w[k], 0); if (labels[i]) v1 += (a - m1) ** 2; else v0 += (a - m0) ** 2; });
      const sd = Math.sqrt((v0 + v1) / (N - 2)) || 1e-6, dcoh = Math.abs(m1 - m0) / sd;
      $('#sc-acc').textContent = fmt(100 * accL, 0) + ' %';
      $('#sc-from').textContent = first ? 'ab Schicht ' + first : 'nirgends';
      $('#sc-to').textContent = first ? (last === L ? 'bis zum Ende' : 'bis Schicht ' + last) : '–';
      $('#sc-d').textContent = fmt(dcoh, 1);
      let msg;
      if (!first) msg = 'Keine Schicht erreicht 90 %. Entweder ist das Konzept nicht linear da, oder das Rauschen (' + fmt(noise, 2) + ') verdeckt es. Senke das Rauschen oder erhöhe die Trainingspunkte.';
      else if (accL >= thr) msg = 'In Schicht ' + layer + ' liest das Probe das Konzept (' + fmt(100 * accL, 0) + ' %, d = ' + fmt(dcoh, 1) + '). Vorhanden ' + (first ? 'ab Schicht ' + first : '') + (over && last < L ? ', ab Schicht ' + (last + 1) + ' überschrieben: Das Netz hat es benutzt oder verworfen, der Probe sieht es nicht mehr.' : '. Ob das Netz es benutzt, sagt die Kurve nicht.');
      else msg = 'In Schicht ' + layer + ' liest das Probe nur ' + fmt(100 * accL, 0) + ' %. ' + (layer < first ? 'Die Schicht hat das Konzept noch nicht berechnet; es entsteht erst in Schicht ' + first + '.' : (over && layer > last ? 'Das Konzept wurde nach Schicht ' + last + ' überschrieben. Ein Probe misst Vorhandensein pro Schicht, nicht den Weg der Information.' : 'Mit ' + (N - nTrain) + ' Testpunkten schwankt die Genauigkeit um die Schwelle; mehr Daten oder weniger Rauschen würden die Kurve glätten.'));
      if (nTrain <= 16) msg += ' Mit nur ' + nTrain + ' Trainingspunkten in 8 Dimensionen kann ein lineares Probe auch Rauschen auswendig lernen; darum zählt hier die Genauigkeit auf den Testpunkten.';
      $('#sc-msg').textContent = msg;
    };
    bind(['sc-layer', 'sc-noise', 'sc-ueber', 'sc-n'], draw);
  }
})();
