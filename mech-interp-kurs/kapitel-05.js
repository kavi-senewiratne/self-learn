/* Kapitel 5: Superposition und Sparse Autoencoder. Two labs: (a) phase diagram of a 5-feature / 2-dimension toy model,
   (b) a tiny sparse autoencoder trained in the browser on 3 true features in 2 dimensions.
   Own IIFE; helpers copied from course.js (course.js stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => { const e = $('#' + id); e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); };

  /* deterministic pseudo random numbers (mulberry32), so the picture is the same after a reload */
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- Lab (a): phase diagram. Toy model of Elhage et al. 2022: x in R^5, h = W x in R^2, x' = ReLU(W^T h + b).
     Instead of training we compare five candidate arrangements and pick the one with the smallest expected loss. ---------- */
  const N_FEAT = 5, N_MC = 1500;
  const deg = a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)];
  /* each candidate: name, which features (by importance rank) get a direction, and the directions */
  const CANDS = [
    { key: 'achsen', name: 'Zwei Achsen', dirs: [deg(0), deg(90), null, null, null] },
    { key: 'dreieck', name: 'Dreieck', dirs: [deg(90), deg(210), deg(330), null, null] },
    { key: 'achsepaar', name: 'Achse und Gegensatzpaar', dirs: [deg(90), deg(0), deg(180), null, null] },
    { key: 'paare', name: 'Zwei Gegensatzpaare', dirs: [deg(0), deg(90), deg(180), deg(270), null] },
    { key: 'fuenfeck', name: 'Fünfeck', dirs: [deg(90), deg(162), deg(234), deg(306), deg(18)] }
  ];
  /* common random numbers: one fixed sample table, reused for every slider value (so the comparison is fair and stable) */
  const MC = (() => { const r = rng(5); const u = [], a = []; for (let k = 0; k < N_MC; k++) { u.push([r(), r(), r(), r(), r()]); a.push([r(), r(), r(), r(), r()]); } return { u, a }; })();
  const SCALES = [0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5], BIASES = [0, -0.05, -0.1, -0.15, -0.2, -0.3, -0.4];
  /* expected loss of a candidate for sparsity S and importances I (array of 5), minimised over scale and bias. x_i = 0 with
     probability S, else uniform in [0,1]; a feature without direction is predicted by the best constant. */
  function candLoss(c, S, I, nmc) {
    nmc = nmc || N_MC;
    const rep = c.dirs.map(d => d !== null);
    const cst = (1 - S) / 2, lossConst = (1 - S) / 3 - cst * cst;   // best constant prediction for a feature without direction
    let base = 0; for (let i = 0; i < N_FEAT; i++) if (!rep[i]) base += I[i] * lossConst;
    let best = Infinity, bestS = 1, bestB = 0;
    for (const s of SCALES) for (const b of BIASES) {
      let L = 0;
      for (let k = 0; k < nmc; k++) {
        const u = MC.u[k], a = MC.a[k]; let hx = 0, hy = 0; const x = [0, 0, 0, 0, 0];
        for (let i = 0; i < N_FEAT; i++) { if (a[i] >= S) { x[i] = u[i]; if (rep[i]) { hx += s * c.dirs[i][0] * x[i]; hy += s * c.dirs[i][1] * x[i]; } } }
        for (let i = 0; i < N_FEAT; i++) if (rep[i]) { const y = Math.max(0, s * (c.dirs[i][0] * hx + c.dirs[i][1] * hy) + b); const e = y - x[i]; L += I[i] * e * e; }
      }
      L = L / nmc + base;
      if (L < best) { best = L; bestS = s; bestB = b; }
    }
    return { loss: best, scale: bestS, bias: bestB, k: rep.filter(Boolean).length };
  }
  const importances = r => [0, 1, 2, 3, 4].map(i => Math.pow(r, i));
  function phase(S, r, nmc) {
    const I = importances(r);
    const res = CANDS.map(c => Object.assign({ cand: c }, candLoss(c, S, I, nmc)));
    let w = 0; for (let i = 1; i < res.length; i++) if (res[i].loss < res[w].loss - 1e-9) w = i;
    return { res, winner: w, I };
  }

  /* ---------- Lab (b): sparse autoencoder on 2-D activations built from 3 true features at 120 degrees. ---------- */
  const TRUE = [deg(90), deg(210), deg(330)];
  function makeData(n, sparsity, seed) {
    const r = rng(seed); const X = [], F = [];
    for (let k = 0; k < n; k++) {
      const f = TRUE.map(() => (r() < sparsity ? 0 : 0.4 + 0.6 * r()));
      X.push([f[0] * TRUE[0][0] + f[1] * TRUE[1][0] + f[2] * TRUE[2][0], f[0] * TRUE[0][1] + f[1] * TRUE[1][1] + f[2] * TRUE[2][1]]); F.push(f);
    }
    return { X, F };
  }
  /* full-batch Adam on L = mean ||x - xhat||^2 + lambda * mean sum_i f_i ; decoder columns kept at unit norm (Bricken et al. 2023) */
  /* like Elhage et al. 2022 (who trained many toy models and kept the best): several random starts, the lowest objective wins */
  function trainSAE(X, m, lambda, steps, seed, restarts) {
    let best = null;
    for (let s = 0; s < (restarts || 3); s++) { const t = trainOnce(X, m, lambda, steps, seed * 31 + s); if (!best || t.obj < best.obj) best = t; }
    return best;
  }
  function trainOnce(X, m, lambda, steps, seed) {
    const r = rng(seed * 7919 + m);
    const We = [], be = new Array(m).fill(0), Wd = [];   // We: m x 2, Wd: m x 2 (row i = decoder column i)
    for (let i = 0; i < m; i++) { const a = r() * 2 * Math.PI; Wd.push([Math.cos(a), Math.sin(a)]); We.push([Math.cos(a), Math.sin(a)]); }
    const bd = [0, 0];
    const params = [We, [be], Wd, [bd]];
    const mom = params.map(P => P.map(row => row.map(() => 0))), vel = params.map(P => P.map(row => row.map(() => 0)));
    const lr0 = 0.05, b1 = 0.9, b2 = 0.999, eps = 1e-8, n = X.length;
    const encode = x => { const f = new Array(m); for (let i = 0; i < m; i++) { const z = We[i][0] * (x[0] - bd[0]) + We[i][1] * (x[1] - bd[1]) + be[i]; f[i] = z > 0 ? z : 0; } return f; };
    /* neuron resampling (Bricken et al. 2023): a feature that fires on fewer than 2 % of the data is re-pointed at the datapoint
       with the largest reconstruction error, its encoder shrunk to 0.2 of the mean encoder norm, bias 0, Adam state reset */
    const resample = () => {
      const fired = new Array(m).fill(0); let worst = -1, worstErr = -1; let meanNorm = 0;
      for (let k = 0; k < n; k++) {
        const x = X[k], f = encode(x); const xh = [bd[0], bd[1]];
        for (let i = 0; i < m; i++) { if (f[i] > 0) fired[i]++; xh[0] += f[i] * Wd[i][0]; xh[1] += f[i] * Wd[i][1]; }
        const err = (xh[0] - x[0]) ** 2 + (xh[1] - x[1]) ** 2; if (err > worstErr) { worstErr = err; worst = k; }
      }
      for (let i = 0; i < m; i++) meanNorm += Math.hypot(We[i][0], We[i][1]) / m;
      for (let i = 0; i < m; i++) if (fired[i] < 0.02 * n && worst >= 0) {
        const x = X[worst]; const nn = Math.hypot(x[0] - bd[0], x[1] - bd[1]) || 1; const d = [(x[0] - bd[0]) / nn, (x[1] - bd[1]) / nn];
        Wd[i] = [d[0], d[1]]; We[i] = [0.2 * meanNorm * d[0], 0.2 * meanNorm * d[1]]; be[i] = 0;
        [0, 2].forEach(p => { mom[p][i] = [0, 0]; vel[p][i] = [0, 0]; }); mom[1][0][i] = 0; vel[1][0][i] = 0;
      }
    };
    for (let t = 1; t <= steps; t++) {
      if (t % 100 === 0 && t <= steps / 2) resample();
      const lr = t > 0.7 * steps ? lr0 * (steps - t) / (0.3 * steps) + 1e-4 : lr0;
      const gWe = We.map(() => [0, 0]), gbe = new Array(m).fill(0), gWd = Wd.map(() => [0, 0]), gbd = [0, 0];
      for (let k = 0; k < n; k++) {
        const x = X[k], f = encode(x);
        const xh = [bd[0], bd[1]]; for (let i = 0; i < m; i++) { xh[0] += f[i] * Wd[i][0]; xh[1] += f[i] * Wd[i][1]; }
        const d = [2 * (xh[0] - x[0]) / n, 2 * (xh[1] - x[1]) / n];
        gbd[0] += d[0]; gbd[1] += d[1];
        for (let i = 0; i < m; i++) {
          gWd[i][0] += d[0] * f[i]; gWd[i][1] += d[1] * f[i];
          if (f[i] > 0) {
            const gf = d[0] * Wd[i][0] + d[1] * Wd[i][1] + lambda / n;
            gWe[i][0] += gf * (x[0] - bd[0]); gWe[i][1] += gf * (x[1] - bd[1]); gbe[i] += gf;
            gbd[0] -= gf * We[i][0]; gbd[1] -= gf * We[i][1];
          }
        }
      }
      const grads = [gWe, [gbe], gWd, [gbd]];
      for (let p = 0; p < 4; p++) for (let i = 0; i < params[p].length; i++) for (let j = 0; j < params[p][i].length; j++) {
        const g = grads[p][i][j]; mom[p][i][j] = b1 * mom[p][i][j] + (1 - b1) * g; vel[p][i][j] = b2 * vel[p][i][j] + (1 - b2) * g * g;
        const mh = mom[p][i][j] / (1 - Math.pow(b1, t)), vh = vel[p][i][j] / (1 - Math.pow(b2, t));
        params[p][i][j] -= lr * mh / (Math.sqrt(vh) + eps);
      }
      for (let i = 0; i < m; i++) { const nn = Math.hypot(Wd[i][0], Wd[i][1]) || 1; Wd[i][0] /= nn; Wd[i][1] /= nn; }
    }
    /* evaluation: reconstruction error, mean number of active features, dead features, matched true directions */
    let mse = 0, l0 = 0, l1 = 0; const fired = new Array(m).fill(0);
    for (let k = 0; k < n; k++) {
      const x = X[k], f = encode(x); const xh = [bd[0], bd[1]];
      for (let i = 0; i < m; i++) { if (f[i] > 0) { fired[i]++; l0++; l1 += f[i]; } xh[0] += f[i] * Wd[i][0]; xh[1] += f[i] * Wd[i][1]; }
      mse += (xh[0] - x[0]) ** 2 + (xh[1] - x[1]) ** 2;
    }
    mse /= n; l0 /= n;
    const dead = fired.map(c => c < 0.02 * n);   // "tot" = fires on fewer than 2 % of the data (Bricken et al. 2023: ultralow density)
    const cos = (a, b) => a[0] * b[0] + a[1] * b[1];
    const matched = TRUE.map(t => Wd.some((d, i) => !dead[i] && cos(d, t) > 0.97));
    return { We, be, Wd, bd, mse, l0, obj: mse + lambda * l1 / n, dead, fired, matched, nMatched: matched.filter(Boolean).length };
  }

  if (typeof module === 'object' && module.exports) module.exports = { phase, CANDS, makeData, trainSAE, TRUE };
  if (typeof document === 'undefined') return;

  /* ===== DOM: Lab (a) ===== */
  const ph = $('#phase');
  if (ph) {
    const svg = $('#ph-svg'); const GRID = 9; let grid = null;
    const S_AXIS = i => 0.1 + 0.8 * i / (GRID - 1), R_AXIS = j => 0.35 + 0.65 * j / (GRID - 1);
    const colorOf = ['s-muted', 's-acc', 's-rob', 's-safe', 's-fail'];
    const computeGrid = () => { grid = []; for (let j = 0; j < GRID; j++) { const row = []; for (let i = 0; i < GRID; i++) row.push(phase(S_AXIS(i), R_AXIS(j), 250).winner); grid.push(row); } };
    const draw = () => {
      const S = val('ph-s'), r = val('ph-r');
      $('#ph-s-out').textContent = fmt(S, 2); $('#ph-r-out').textContent = fmt(r, 2);
      const { res, winner, I } = phase(S, r);
      const win = res[winner];
      svg.textContent = '';
      /* left: arrangement of the winner in the 2-D hidden space */
      const cx = 125, cy = 145, R = 85;
      svg.append(el('rect', { x: 10, y: 14, width: 230, height: 270, rx: 10, class: 's-box' }));
      svg.append(el('text', { x: cx, y: 36, 'text-anchor': 'middle', class: 't-b' }, win.cand.name));
      svg.append(el('line', { x1: cx - R - 10, y1: cy, x2: cx + R + 10, y2: cy, class: 'axis' }));
      svg.append(el('line', { x1: cx, y1: cy - R - 10, x2: cx, y2: cy + R + 10, class: 'axis' }));
      svg.append(el('circle', { cx, cy, r: R, class: 's-line', 'stroke-dasharray': '3 4', fill: 'none' }));
      let hidden = [];
      win.cand.dirs.forEach((d, i) => {
        if (!d) { hidden.push(i + 1); return; }
        const L = R * (0.55 + 0.45 * I[i]);
        const x2 = cx + d[0] * L, y2 = cy - d[1] * L;
        svg.append(el('line', { x1: cx, y1: cy, x2, y2, class: 's-acc', 'stroke-width': 1.5 + 2 * I[i], 'marker-end': 'url(#ph-arrow)' }));
        svg.append(el('text', { x: cx + d[0] * (L + 16), y: cy - d[1] * (L + 16) + 4, 'text-anchor': 'middle', class: 't-sm' }, 'x' + (i + 1)));
      });
      svg.append(el('text', { x: cx, y: 272, 'text-anchor': 'middle', class: 't-sm' }, hidden.length ? 'ohne Richtung: x' + hidden.join(', x') : 'alle fünf Merkmale dargestellt'));
      /* middle: loss bars for all candidates */
      svg.append(el('rect', { x: 250, y: 14, width: 260, height: 270, rx: 10, class: 's-box' }));
      svg.append(el('text', { x: 380, y: 36, 'text-anchor': 'middle', class: 't-b' }, 'Erwarteter Verlust je Anordnung'));
      const maxL = Math.max(...res.map(q => q.loss)) || 1;
      res.forEach((q, i) => {
        const y = 56 + i * 44, w = 150 * q.loss / maxL;
        svg.append(el('text', { x: 262, y: y + 11, class: 't-sm' }, q.cand.name));
        svg.append(el('rect', { x: 262, y: y + 16, width: Math.max(2, w), height: 12, rx: 3, fill: i === winner ? '#2563eb' : '#9aa3ad' }));
        svg.append(el('text', { x: 262 + Math.max(2, w) + 6, y: y + 26, class: 't-sm' }, fmt(q.loss, 3)));
      });
      /* right: phase grid, sparsity on x, importance decay on y */
      svg.append(el('rect', { x: 520, y: 14, width: 230, height: 270, rx: 10, class: 's-box' }));
      svg.append(el('text', { x: 635, y: 36, 'text-anchor': 'middle', class: 't-b' }, 'Phasendiagramm'));
      const gx = 562, gy = 48, cell = 16;
      if (!grid) computeGrid();
      const fills = ['#9aa3ad', '#2563eb', '#d97706', '#15803d', '#b91c1c'];
      for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
        svg.append(el('rect', { x: gx + i * cell, y: gy + (GRID - 1 - j) * cell, width: cell - 1, height: cell - 1, fill: fills[grid[j][i]], opacity: 0.55 }));
      }
      const mi = Math.round((S - 0.1) / 0.8 * (GRID - 1)), mj = Math.round((r - 0.35) / 0.65 * (GRID - 1));
      const ci = Math.min(GRID - 1, Math.max(0, mi)), cj = Math.min(GRID - 1, Math.max(0, mj));
      svg.append(el('rect', { x: gx + ci * cell - 1, y: gy + (GRID - 1 - cj) * cell - 1, width: cell + 1, height: cell + 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }));
      svg.append(el('text', { x: gx + GRID * cell / 2, y: gy + GRID * cell + 18, 'text-anchor': 'middle', class: 't-sm' }, 'Dünnbesetztheit S: 0,1 bis 0,9'));
      svg.append(el('text', { x: gx - 8, y: gy + GRID * cell / 2, 'text-anchor': 'middle', class: 't-sm', transform: `rotate(-90 ${gx - 8} ${gy + GRID * cell / 2})` }, 'Abfall r 0,35 bis 1'));
      /* legend */
      const legY = gy + GRID * cell + 38;
      CANDS.forEach((c, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const lx = 532 + col * 108, ly = legY + row * 15;
        svg.append(el('rect', { x: lx, y: ly - 8, width: 9, height: 9, fill: fills[i], opacity: 0.7 }));
        svg.append(el('text', { x: lx + 13, y: ly, class: 't-sm' }, ['Achsen', 'Dreieck', 'Achse+Paar', 'Zwei Paare', 'Fünfeck'][i]));
      });
      /* readout */
      let fro = 0; win.cand.dirs.forEach(d => { if (d) fro += win.scale * win.scale; });
      $('#ph-win').textContent = win.cand.name;
      $('#ph-loss').textContent = fmt(win.loss, 3);
      $('#ph-k').textContent = win.k + ' von 5';
      $('#ph-dstar').textContent = fmt(2 / fro, 2);
      const runner = res.filter((q, i) => i !== winner).sort((a, b) => a.loss - b.loss)[0];
      const msg = win.k === 5 ? 'Alle fünf Merkmale teilen sich zwei Dimensionen: Superposition lohnt sich, weil selten zwei zugleich aktiv sind.'
        : win.k === 2 ? 'Das Modell gibt den drei unwichtigsten Merkmalen keine Richtung: so dicht besetzt rechnet sich kein Überlagern.'
        : 'Teilweise Superposition: die wichtigsten Merkmale bekommen Platz, die unwichtigsten fallen weg.';
      $('#ph-msg').textContent = msg + ' Zweitbeste Anordnung: ' + runner.cand.name + ' (Verlust ' + fmt(runner.loss, 3) + ').';
    };
    if (!svg.querySelector('defs')) { /* marker is created once, draw() clears only children it adds: keep defs by re-adding */ }
    const origDraw = draw;
    const drawWithDefs = () => { origDraw(); const defs = el('defs', {}); const mk = el('marker', { id: 'ph-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto' }); mk.append(el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--acc, #2563eb)' })); defs.append(mk); svg.prepend(defs); };
    bind(['ph-s', 'ph-r'], drawWithDefs);
  }

  /* ===== DOM: Lab (b) ===== */
  const sa = $('#sae');
  if (sa) {
    const svg = $('#sae-svg'); let seed = 1;
    const STEPS = 300, RESTARTS = 2;
    const data = S => makeData(240, S, 11 + seed);
    const LAMBDAS = [0, 0.02, 0.05, 0.08, 0.12, 0.16, 0.22, 0.3];
    const sweepCache = {};
    const sweep = (m, S) => { const key = m + ':' + S + ':' + seed; if (!sweepCache[key]) { const { X } = data(S); sweepCache[key] = LAMBDAS.map(l => { const t = trainSAE(X, m, l, STEPS, seed, RESTARTS); return { l, mse: t.mse, l0: t.l0 }; }); } return sweepCache[key]; };
    const draw = () => {
      const lam = val('sae-l1'), m = val('sae-m'), S = val('sae-s');
      $('#sae-l1-out').textContent = fmt(lam, 2); $('#sae-m-out').textContent = m; $('#sae-s-out').textContent = fmt(S, 2);
      const { X } = data(S); const t = trainSAE(X, m, lam, STEPS, seed, RESTARTS);
      svg.textContent = '';
      /* left: data cloud, true directions, learned decoder directions */
      const cx = 165, cy = 152, R = 86;
      svg.append(el('rect', { x: 10, y: 14, width: 330, height: 246, rx: 10, class: 's-box' }));
      svg.append(el('text', { x: 175, y: 36, 'text-anchor': 'middle', class: 't-b' }, 'Wahre Richtungen, gelerntes Wörterbuch'));
      svg.append(el('line', { x1: cx - R - 12, y1: cy, x2: cx + R + 12, y2: cy, class: 'axis' }));
      svg.append(el('line', { x1: cx, y1: cy - R - 12, x2: cx, y2: cy + R + 12, class: 'axis' }));
      X.forEach(x => svg.append(el('circle', { cx: cx + x[0] * R * 0.62, cy: cy - x[1] * R * 0.62, r: 1.7, fill: '#9aa3ad', opacity: 0.5 })));
      TRUE.forEach((d, i) => {
        svg.append(el('line', { x1: cx, y1: cy, x2: cx + d[0] * R, y2: cy - d[1] * R, stroke: '#15803d', 'stroke-width': 3, opacity: 0.55 }));
        svg.append(el('text', { x: cx + d[0] * (R + 16), y: cy - d[1] * (R + 16) + 4, 'text-anchor': 'middle', class: 't-sm', fill: '#15803d' }, 'wahr ' + (i + 1)));
      });
      t.Wd.forEach((d, i) => {
        const L = t.dead[i] ? R * 0.35 : R * 0.85;
        svg.append(el('line', { x1: cx, y1: cy, x2: cx + d[0] * L, y2: cy - d[1] * L, stroke: t.dead[i] ? '#9aa3ad' : 'currentColor', 'stroke-width': 2, 'stroke-dasharray': t.dead[i] ? '2 3' : '5 3' }));
      });
      svg.append(el('text', { x: 20, y: 252, class: 't-sm' }, 'grün: wahr · gestrichelt: gelernt · grau kurz: tot'));
      /* right: Pareto curve over lambda for this dictionary size and data sparsity */
      svg.append(el('rect', { x: 350, y: 14, width: 400, height: 246, rx: 10, class: 's-box' }));
      svg.append(el('text', { x: 550, y: 36, 'text-anchor': 'middle', class: 't-b' }, 'Rekonstruktion gegen Sparsamkeit (' + m + ' Features)'));
      const pts = sweep(m, S);
      const maxL0 = Math.max(0.5, ...pts.map(p => p.l0), t.l0) * 1.1, maxMse = Math.max(0.02, ...pts.map(p => p.mse), t.mse) * 1.1;
      const X0 = 410, Y0 = 212, PW = 320, PH = 160;
      svg.append(el('line', { x1: X0, y1: Y0, x2: X0 + PW, y2: Y0, class: 'axis' }));
      svg.append(el('line', { x1: X0, y1: Y0, x2: X0, y2: Y0 - PH, class: 'axis' }));
      svg.append(el('text', { x: X0 + PW / 2, y: Y0 + 30, 'text-anchor': 'middle', class: 't-sm' }, 'mittlere Zahl aktiver Features (L0)'));
      svg.append(el('text', { x: X0 - 34, y: Y0 - PH / 2, 'text-anchor': 'middle', class: 't-sm', transform: `rotate(-90 ${X0 - 34} ${Y0 - PH / 2})` }, 'Rekonstruktionsfehler'));
      svg.append(el('text', { x: X0 + PW, y: Y0 + 14, 'text-anchor': 'end', class: 't-sm' }, fmt(maxL0 / 1.1, 1)));
      svg.append(el('text', { x: X0 - 4, y: Y0 - PH + 4, 'text-anchor': 'end', class: 't-sm' }, fmt(maxMse / 1.1, 3)));
      svg.append(el('text', { x: X0 - 4, y: Y0 + 4, 'text-anchor': 'end', class: 't-sm' }, '0'));
      const sx = v => X0 + PW * v / maxL0, sy = v => Y0 - PH * v / maxMse;
      let path = ''; pts.forEach((p, i) => { path += (i ? 'L' : 'M') + sx(p.l0).toFixed(1) + ' ' + sy(p.mse).toFixed(1); });
      svg.append(el('path', { d: path, fill: 'none', stroke: '#9aa3ad', 'stroke-width': 1.5 }));
      pts.forEach(p => svg.append(el('circle', { cx: sx(p.l0), cy: sy(p.mse), r: 3, fill: '#9aa3ad' })));
      svg.append(el('text', { x: sx(pts[0].l0), y: sy(pts[0].mse) - 8, 'text-anchor': 'end', class: 't-sm' }, 'λ = 0'));
      svg.append(el('circle', { cx: sx(t.l0), cy: sy(t.mse), r: 6, fill: '#2563eb' }));
      svg.append(el('text', { x: Math.min(sx(t.l0) + 10, X0 + PW - 50), y: Math.max(sy(t.mse) - 9, Y0 - PH + 12), class: 't-sm' }, 'λ = ' + fmt(lam, 2)));
      /* readout */
      const nDead = t.dead.filter(Boolean).length, live = m - nDead;
      $('#sae-dead').textContent = nDead + ' von ' + m;
      $('#sae-mse').textContent = fmt(t.mse, 3);
      $('#sae-l0').textContent = fmt(t.l0, 2);
      $('#sae-match').textContent = t.nMatched + ' von 3';
      let msg;
      if (m < 3) msg = 'Zwei Wörterbuch-Features können drei wahre Richtungen nicht trennen: mit λ = 0 ist das nur eine Drehung der Achsen, jedes Feature ein Gemisch.';
      else if (lam === 0) msg = 'Ohne L1-Strafe gibt es keinen Grund für Sparsamkeit: gute Rekonstruktion, aber mehr aktive Features als nötig und gemischte Richtungen.';
      else if (t.nMatched === 3 && live === 3 && m === 3) msg = 'Das Wörterbuch trifft alle drei wahren Richtungen mit genau drei Features: der Fall, den Sharkey et al. 2022 im Spielzeugmodell zeigen.';
      else if (t.nMatched === 3 && nDead > 0) msg = 'Alle drei wahren Richtungen getroffen, die überzähligen Features sind gestorben: mehr Wörterbuch, als die Daten brauchen.';
      else if (t.nMatched === 3) msg = 'Alle drei wahren Richtungen getroffen; die übrigen Features nehmen Kombinationen (zwei Merkmale zugleich) auf: ein kleines Feature-Splitting.';
      else if (live > 3 && lam < 0.12) msg = 'Mehr Features als wahre Richtungen und schwache Strafe: das Wörterbuch spaltet Richtungen auf oder lernt Summen zweier Merkmale (Splitting, Absorption).';
      else if (S < 0.75) msg = 'Dichte Daten: oft sind zwei Merkmale zugleich aktiv, der Encoder liest Interferenz mit, die Richtungen verdrehen sich. Mehr Dünnbesetztheit hilft.';
      else if (lam >= 0.22) msg = 'Starke L1-Strafe: wenige aktive Features, aber Richtungen schrumpfen oder sterben, und die Rekonstruktion leidet.';
      else msg = 'Nur teilweise getrennt: eine Richtung sitzt schief oder zwei Features teilen sich eine. Andere Strafe, anderer Startwert oder dünnere Daten ändern das Bild.';
      $('#sae-msg').textContent = msg + ' (' + RESTARTS + ' Zufallsstarts, ' + STEPS + ' Schritte, bester Verlust gewinnt.)';
    };
    $('#sae-seed').addEventListener('click', () => { seed = seed % 7 + 1; draw(); });
    bind(['sae-l1', 'sae-m', 'sae-s'], draw);
  }
})();
