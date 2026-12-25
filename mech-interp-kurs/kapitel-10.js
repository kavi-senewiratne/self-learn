/* Chapter 10 labs: autointerp score on a toy feature, circuit evaluation (faithfulness / completeness over size). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };
  // deterministic pseudo-random numbers (LCG), so the noise sliders are reproducible
  const rng = seed => { let s = seed >>> 0; return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; };
  const gauss = r => { const u = Math.max(r(), 1e-9), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const pearson = (x, y) => {
    const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; }
    return sx > 0 && sy > 0 ? sxy / Math.sqrt(sx * sy) : 0;   // Bills et al.: constant simulation scores 0
  };

  /* Lab 1: autointerp. Twelve sentences with the real activation of a toy "month name" feature on one token;
     three candidate explanations, each with the activations a simulator would predict from the sentence alone. */
  const ai = $('#autointerp');
  if (ai) {
    const svg = $('#ai-svg');
    const EX = [
      ['Am 3. März beginnt der Kurs.', 'März', 9], ['Im Mai blühen die Kastanien.', 'Mai', 7], ['Die Rechnung ist bis Ende Oktober fällig.', 'Oktober', 8],
      ['Sie kam am Montag zurück.', 'Montag', 2], ['Der Vertrag läuft drei Jahre.', 'Jahre', 1], ['Wir treffen uns um 14 Uhr.', 'Uhr', 1],
      ['Der Juli war verregnet.', 'Juli', 6], ['Der Roboter hob die Kiste.', 'Kiste', 0], ['Dezember 2024 war der wärmste je gemessene.', 'Dezember', 9],
      ['Augustus war der erste Kaiser Roms.', 'Augustus', 4], ['Nächste Woche fahren wir los.', 'Woche', 2], ['Die Lampe ist aus.', 'Lampe', 0]
    ];
    const EXPL = [
      { name: 'Erklärung 1 · „Zeitangaben aller Art“', sim: [8, 8, 8, 8, 7, 7, 8, 0, 8, 0, 8, 0] },
      { name: 'Erklärung 2 · „Monatsnamen, vor allem in Datumsangaben“', sim: [10, 7, 9, 0, 0, 0, 7, 0, 10, 0, 0, 0] },
      { name: 'Erklärung 3 · „Das Wort Mai und Frühlingswörter“', sim: [0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
    ];
    const real = EX.map(e => e[2]);
    let cur = 2;   // start with the weakest explanation so that each button changes the picture
    const simulated = (k, sigma) => {
      const r = rng(97 + 13 * k);
      return EXPL[k].sim.map(v => Math.min(10, Math.max(0, v + sigma * gauss(r))));
    };
    const draw = () => {
      const sigma = val('ai-noise'), top = $('#ai-top').checked;
      $('#ai-noise-out').textContent = fmt(sigma, 1);
      const idx = top ? real.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(p => p[1]).sort((a, b) => a - b) : real.map((_, i) => i);
      const scores = EXPL.map((_, k) => { const s = simulated(k, sigma); return pearson(idx.map(i => s[i]), idx.map(i => real[i])); });
      const sim = simulated(cur, sigma);
      const rho = scores[cur];
      const rank = scores.map((s, k) => [s, k]).sort((a, b) => b[0] - a[0]).findIndex(p => p[1] === cur) + 1;
      svg.textContent = '';
      // left: scatter simulated (x) vs real (y)
      const ox = 50, oy = 30, W = 210, H = 210;
      svg.append(el('text', { x: ox + W / 2, y: 18, 'text-anchor': 'middle', class: 't-sm t-b' }, EXPL[cur].name.split(' · ')[0]));
      svg.append(el('line', { x1: ox, x2: ox + W, y1: oy + H, y2: oy + H, class: 'axis' }), el('line', { x1: ox, x2: ox, y1: oy, y2: oy + H, class: 'axis' }));
      svg.append(el('line', { x1: ox, y1: oy + H, x2: ox + W, y2: oy, stroke: 'var(--line)', 'stroke-dasharray': '3 4' }));
      svg.append(el('text', { x: ox + W / 2, y: oy + H + 30, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'simuliert (0 bis 10)'));
      svg.append(el('text', { x: ox - 32, y: oy + H / 2, 'text-anchor': 'middle', transform: `rotate(-90 ${ox - 32} ${oy + H / 2})`, class: 't-sm s-muted' }, 'echt (0 bis 10)'));
      [0, 5, 10].forEach(v => {
        svg.append(el('text', { x: ox + W * v / 10, y: oy + H + 14, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(v)));
        svg.append(el('text', { x: ox - 14, y: oy + H - H * v / 10 + 4, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(v)));
      });
      EX.forEach((e, i) => {
        const used = idx.includes(i);
        const cx = ox + W * sim[i] / 10, cy = oy + H - H * real[i] / 10;
        svg.append(el('circle', { cx, cy, r: used ? 5 : 3.5, fill: used ? 'var(--accent)' : 'none', stroke: used ? 'none' : 'var(--muted)', 'fill-opacity': used ? 0.85 : 1 }));
      });
      // right: per-sentence bars (real vs simulated)
      const rx = 310, ry = 30, rowH = 20, lab = 70, bw = 110;
      svg.append(el('text', { x: rx, y: 18, class: 't-sm s-muted' }, 'Token'));
      svg.append(el('text', { x: rx + lab + bw / 2, y: 18, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'echt'));
      svg.append(el('text', { x: rx + lab + bw + 10 + bw / 2, y: 18, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'simuliert'));
      EX.forEach((e, i) => {
        const y = ry + i * rowH, used = idx.includes(i);
        svg.append(el('text', { x: rx, y: y + 14, class: 't-sm' + (used ? '' : ' s-muted') }, e[1]));
        svg.append(el('rect', { x: rx + lab, y: y + 3, width: bw, height: 14, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: rx + lab, y: y + 3, width: bw * real[i] / 10, height: 14, rx: 3, fill: used ? 'var(--muted)' : 'var(--line)' }));
        svg.append(el('rect', { x: rx + lab + bw + 10, y: y + 3, width: bw, height: 14, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: rx + lab + bw + 10, y: y + 3, width: bw * sim[i] / 10, height: 14, rx: 3, fill: used ? 'var(--accent)' : 'var(--line)' }));
      });
      svg.append(el('text', { x: rx, y: ry + 12 * rowH + 18, class: 't-sm s-muted' }, top ? 'grau: nicht bewertet (nur die 6 stärksten zählen)' : 'alle 12 Sätze bewertet'));
      $('#ai-rho').textContent = fmt(rho, 2);
      $('#ai-rank').textContent = rank + ' von 3';
      $('#ai-n').textContent = idx.length;
      const others = scores.map((s, k) => 'Erklärung ' + (k + 1) + ': ' + fmt(s, 2)).join(' · ');
      let msg;
      if (cur === 1) msg = 'Die enge Erklärung sagt die hohen und die niedrigen Werte voraus; die Punkte liegen nahe der Diagonale.';
      else if (cur === 0) msg = top ? 'Auf den sechs stärksten Sätzen ist fast alles eine Zeitangabe: Die breite Erklärung wirkt fast so gut wie die richtige.' : 'Die breite Erklärung sagt auch bei Montag, Uhr und Woche hohe Werte voraus, wo das Feature schweigt. Die Punkte streuen rechts unten.';
      else msg = 'Die enge Erklärung trifft nur den Mai-Satz; alle anderen Monatsnamen werden mit 0 simuliert. Der Score bleibt niedrig.';
      if (sigma >= 2) msg += ' Bei diesem Rauschen sinken alle Scores, auch der richtige: Der Simulator ist Teil der Messung.';
      $('#ai-msg').textContent = msg + ' Alle drei: ' + others + '.';
    };
    bind(['ai-noise', 'ai-top'], draw);
    $('#ai-top').addEventListener('change', draw);
    [0, 1, 2].forEach(k => $('#ai-e' + (k + 1)).addEventListener('click', () => { cur = k; draw(); }));
  }

  /* Lab 2: circuit evaluation. 40 edges with power-law contributions; performance of an edge set is (sum of contributions)^1.5.
     Faithfulness(k) = perf(top-k) / perf(all); completeness(k) = 1 - perf(all minus top-k) / perf(all). */
  const ck = $('#schaltkreis');
  if (ck) {
    const svg = $('#ck-svg'), N = 40, G = 1.5, THR = 0.8;
    const raw = Array.from({ length: N }, (_, i) => 1 / Math.pow(i + 1, 1.6)), tot = raw.reduce((a, b) => a + b, 0);
    const w = raw.map(x => x / tot);
    const perf = sum => Math.pow(Math.max(sum, 0), G);
    const curves = order => {
      let s = 0; const F = [], C = [];
      order.forEach(e => { s += w[e]; F.push(perf(s)); C.push(1 - perf(1 - s)); });
      return { F, C };
    };
    const draw = () => {
      const k = val('ck-k'), noise = val('ck-noise'), rand = $('#ck-rand').checked;
      $('#ck-k-out').textContent = k; $('#ck-noise-out').textContent = fmt(noise, 1);
      // the method's edge scores: true contribution times log-normal noise
      const r = rng(4242);
      const score = w.map(x => x * Math.exp(noise * gauss(r)));
      const order = score.map((s, e) => [s, e]).sort((a, b) => b[0] - a[0]).map(p => p[1]);
      const r2 = rng(777);
      const shuffled = w.map((_, e) => [r2(), e]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
      const m = curves(order), base = curves(shuffled);
      const kmin = m.F.findIndex(f => f >= THR) + 1, kminB = base.F.findIndex(f => f >= THR) + 1;
      const area = m.F.reduce((a, b) => a + b, 0) / N, areaB = base.F.reduce((a, b) => a + b, 0) / N;
      svg.textContent = '';
      const ox = 50, oy = 24, W = 400, H = 220;
      const X = kk => ox + W * (kk - 1) / (N - 1), Y = v => oy + H - H * v;
      svg.append(el('line', { x1: ox, x2: ox + W, y1: oy + H, y2: oy + H, class: 'axis' }), el('line', { x1: ox, x2: ox, y1: oy, y2: oy + H, class: 'axis' }));
      [0, 0.5, 1].forEach(v => svg.append(el('text', { x: ox - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, fmt(v, 1))));
      [1, 10, 20, 30, 40].forEach(kk => svg.append(el('text', { x: X(kk), y: oy + H + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(kk))));
      svg.append(el('text', { x: ox + W / 2, y: oy + H + 34, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'behaltene Kanten k'));
      svg.append(el('line', { x1: ox, x2: ox + W, y1: Y(THR), y2: Y(THR), stroke: 'var(--line)', 'stroke-dasharray': '3 4' }));
      svg.append(el('text', { x: ox + W - 4, y: Y(THR) - 6, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Schwelle 0,8'));
      const path = (arr, cls, dash) => {
        const d = arr.map((v, i) => (i ? 'L' : 'M') + X(i + 1).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
        const p = el('path', { d, fill: 'none', 'stroke-width': 2, stroke: cls }); if (dash) p.setAttribute('stroke-dasharray', '5 4'); svg.append(p);
      };
      path(m.C, 'var(--safe)'); path(m.F, 'var(--accent)');
      if (rand) path(base.F, 'var(--fail)', true);
      // current k marker
      svg.append(el('line', { x1: X(k), x2: X(k), y1: oy, y2: oy + H, stroke: 'var(--muted)', 'stroke-dasharray': '2 3' }));
      svg.append(el('circle', { cx: X(k), cy: Y(m.F[k - 1]), r: 5, fill: 'var(--accent)' }));
      svg.append(el('circle', { cx: X(k), cy: Y(m.C[k - 1]), r: 5, fill: 'var(--safe)' }));
      if (rand) svg.append(el('circle', { cx: X(k), cy: Y(base.F[k - 1]), r: 5, fill: 'var(--fail)' }));
      // minimal point
      if (kmin > 0) {
        svg.append(el('circle', { cx: X(kmin), cy: Y(m.F[kmin - 1]), r: 7, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
        svg.append(el('text', { x: X(kmin) + 10, y: Y(m.F[kmin - 1]) - 10, class: 't-sm' }, 'Minimalpunkt k = ' + kmin));
      }
      // legend
      const lx = ox + W + 6, ly = 40;
      const leg = (y, col, txt, dash) => {
        const l = el('line', { x1: lx, x2: lx + 22, y1: y, y2: y, stroke: col, 'stroke-width': 2 }); if (dash) l.setAttribute('stroke-dasharray', '5 4'); svg.append(l);
        svg.append(el('text', { x: lx + 28, y: y + 4, class: 't-sm' }, txt));
      };
      leg(ly, 'var(--accent)', 'Treue'); leg(ly + 22, 'var(--safe)', 'Vollständigkeit'); if (rand) leg(ly + 44, 'var(--fail)', 'Treue, Zufall', true);
      svg.append(el('text', { x: lx, y: ly + 80, class: 't-sm s-muted' }, 'Fläche Treue'));
      svg.append(el('text', { x: lx, y: ly + 98, class: 't-sm t-b' }, fmt(area, 2) + (rand ? ' / ' + fmt(areaB, 2) : '')));
      $('#ck-f').textContent = fmt(m.F[k - 1], 2); $('#ck-c').textContent = fmt(m.C[k - 1], 2);
      $('#ck-min').textContent = kmin > 0 ? 'k = ' + kmin : 'nie';
      $('#ck-area').textContent = fmt(area, 2);
      let msg = 'Mit ' + k + ' von 40 Kanten: Treue ' + fmt(m.F[k - 1], 2) + ', Vollständigkeit ' + fmt(m.C[k - 1], 2) + '. ';
      msg += k < kmin ? 'Der Schaltkreis ist noch zu klein: Er reicht nicht, obwohl außerhalb schon wenig übrig ist.' : k === kmin ? 'Genau der Minimalpunkt: der kleinste Schaltkreis, der die Schwelle erreicht.' : 'Über dem Minimalpunkt: ' + (k - kmin) + ' Kanten tragen wenig bei; Treue steigt kaum, Minimalität sinkt.';
      if (rand) msg += ' Zufällige Kanten erreichen die Schwelle erst bei k = ' + (kminB || '40+') + ' (Fläche ' + fmt(areaB, 2) + ' statt ' + fmt(area, 2) + ').';
      if (noise >= 1.2) msg += ' Bei diesem Rauschen stellt die Methode wichtige Kanten nach hinten; der Minimalpunkt wandert nach rechts.';
      $('#ck-msg').textContent = msg;
    };
    bind(['ck-k', 'ck-noise', 'ck-rand'], draw);
    $('#ck-rand').addEventListener('change', draw);
  }
})();
