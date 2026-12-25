/* Chapter 11 labs: monitor threshold with base-rate trap, and the "nothing found" fallacy. Own IIFE; helpers copied from course.js. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };
  // standard normal CDF (Abramowitz-Stegun 7.1.26), good to 1e-7
  const Phi = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2); return x >= 0 ? y : 1 - y; };
  const pdf = (x, m) => Math.exp(-(x - m) * (x - m) / 2) / Math.sqrt(2 * Math.PI);

  /* Lab 1: probe-score monitor. Honest answers score N(0,1), deceptive ones N(d,1); a threshold turns scores into alarms. */
  const mo = $('#monitor');
  if (mo) {
    const svg = $('#mo-svg'), N = 10000;
    const X0 = 50, X1 = 600, Y0 = 190, H = 125, LO = -4, HI = 8;
    const sx = x => X0 + (x - LO) / (HI - LO) * (X1 - X0);
    const draw = () => {
      const d = val('mo-d'), tau = val('mo-t'), p = Math.pow(10, val('mo-p'));
      $('#mo-d-out').textContent = fmt(d, 1); $('#mo-t-out').textContent = fmt(tau, 1); $('#mo-p-out').textContent = fmt(100 * p, p < 0.01 ? 2 : 1) + ' %';
      const tpr = 1 - Phi(tau - d), fpr = 1 - Phi(tau);
      const dec = p * N, hon = N - dec;
      const tp = tpr * dec, fn = dec - tp, fp = fpr * hon;
      const prec = tp + fp > 0 ? tp / (tp + fp) : 0;
      const auc = Phi(d / Math.SQRT2);
      svg.textContent = '';
      svg.append(el('line', { x1: X0 - 10, x2: X1 + 20, y1: Y0, y2: Y0, class: 'axis' }));
      for (let x = LO; x <= HI; x += 2) svg.append(el('text', { x: sx(x), y: Y0 + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(x)));
      svg.append(el('text', { x: (X0 + X1) / 2, y: Y0 + 34, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Probe-Score (Abstand zur Trennebene)'));
      const sy = v => Y0 - v / 0.4 * H;
      const curve = (m, cls, stroke) => {
        let pth = ''; for (let x = LO; x <= HI; x += 0.1) pth += (pth ? ' L' : 'M') + sx(x).toFixed(1) + ' ' + sy(pdf(x, m)).toFixed(1);
        svg.append(el('path', { d: pth, fill: 'none', stroke, 'stroke-width': 2 }));
      };
      const area = (m, from, to, fill) => {
        let pth = 'M' + sx(from) + ' ' + Y0; for (let x = from; x <= to + 1e-9; x += 0.1) pth += ' L' + sx(x).toFixed(1) + ' ' + sy(pdf(x, m)).toFixed(1);
        pth += ' L' + sx(to) + ' ' + Y0 + ' Z'; svg.append(el('path', { d: pth, fill, opacity: 0.55 }));
      };
      area(0, tau, HI, 'var(--accent-soft)');     // false alarms: honest scores above the threshold
      area(d, LO, tau, 'var(--fail-soft)');       // misses: deceptive scores below the threshold
      curve(0, '', 'var(--accent)'); curve(d, '', 'var(--fail)');
      svg.append(el('line', { x1: sx(tau), x2: sx(tau), y1: 30, y2: Y0, stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
      // curve names sit over their peak; when the threshold line runs through the peak they step aside
      const nameAt = (mu, name, fill) => {
        const near = Math.abs(tau - mu) < 0.9;
        const x = near ? sx(tau) + (tau > mu ? -6 : 6) : sx(mu), anchor = near ? (tau > mu ? 'end' : 'start') : 'middle';
        svg.append(el('text', { x, y: sy(0.4) - 8, 'text-anchor': anchor, class: 't-sm', fill }, name));
      };
      nameAt(0, 'ehrlich', 'var(--accent)'); nameAt(d, 'täuschend', 'var(--fail)');
      // legend top right instead of labels inside the shaded regions (they collided with the curves)
      [['var(--accent-soft)', 'Fehlalarme', 36], ['var(--fail-soft)', 'verpasst', 52]].forEach(([fill, name, y]) => {
        svg.append(el('rect', { x: 526, y: y - 9, width: 11, height: 11, rx: 2, fill, stroke: 'var(--line)' }));
        svg.append(el('text', { x: 542, y, class: 't-sm s-muted' }, name));
      });
      svg.append(el('line', { x1: 526, x2: 537, y1: 65, y2: 65, stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
      svg.append(el('text', { x: 542, y: 68, class: 't-sm t-b' }, 'Schwelle ' + fmt(tau, 1)));
      $('#mo-fp').textContent = fmt(fp, 0); $('#mo-fn').textContent = fmt(fn, 0);
      $('#mo-prec').textContent = fmt(100 * prec, 1) + ' %'; $('#mo-tpr').textContent = fmt(100 * tpr, 0) + ' %';
      $('#mo-auc').textContent = fmt(auc, 2);
      let msg;
      if (prec < 0.2) msg = 'Von ' + fmt(tp + fp, 0) + ' Alarmen pro 10.000 Anfragen sind nur ' + fmt(tp, 0) + ' echt: die Basisraten-Falle. Ein Mensch, der jeden Alarm prüft, sieht fast nur Fehlalarme; dieser Monitor taugt als erste Stufe, nicht als Urteil.';
      else if (fn > 0.3 * dec) msg = 'Die Schwelle ist so hoch, dass ' + fmt(100 * fn / Math.max(dec, 1e-9), 0) + ' % der Täuschungen durchrutschen. Präzision kostet Trefferquote; welche Seite teurer ist, entscheidet der Einsatz, nicht die Probe.';
      else msg = 'Trefferquote ' + fmt(100 * tpr, 0) + ' % bei Präzision ' + fmt(100 * prec, 0) + ' %: so sieht ein Monitor aus, dessen Alarme man ernst nehmen kann. Das gelingt nur mit hoher Trennschärfe oder hoher Basisrate.';
      $('#mo-msg').textContent = msg;
    };
    bind(['mo-d', 'mo-t', 'mo-p'], draw);
  }

  /* Lab 2: probability of missing a backdoor after n tests that each hit the trigger region with probability c.
     With the probe switched on the per-test reach widens by a factor 4 (assumption: the inner feature fires near the trigger, not only on it). */
  const ng = $('#trugschluss');
  if (ng) {
    const svg = $('#ng-svg');
    const X0 = 60, X1 = 600, Y0 = 190, Y1 = 30, NMAX = 300, K = 4;
    const sx = n => X0 + n / NMAX * (X1 - X0), sy = pm => Y0 - pm * (Y0 - Y1);
    const draw = () => {
      const c = val('ng-c') / 100, n = val('ng-n'), innen = $('#ng-innen').checked;
      $('#ng-c-out').textContent = fmt(100 * c, 1) + ' %'; $('#ng-n-out').textContent = n;
      const cIn = Math.min(1, K * c), cEff = innen ? cIn : c;
      const miss = k => Math.pow(1 - cEff, k);
      svg.textContent = '';
      svg.append(el('line', { x1: X0, x2: X1 + 10, y1: Y0, y2: Y0, class: 'axis' }), el('line', { x1: X0, x2: X0, y1: Y1 - 10, y2: Y0, class: 'axis' }));
      [0, 0.5, 1].forEach(v => { svg.append(el('text', { x: X0 - 8, y: sy(v) + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, fmt(100 * v, 0) + ' %')); svg.append(el('line', { x1: X0, x2: X1, y1: sy(v), y2: sy(v), class: 'axis', 'stroke-dasharray': '2 4' })); });
      [0, 100, 200, 300].forEach(v => svg.append(el('text', { x: sx(v), y: Y0 + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(v))));
      svg.append(el('text', { x: (X0 + X1) / 2, y: Y0 + 34, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Anzahl Tests ohne Fund'));
      svg.append(el('text', { x: 14, y: 110, 'text-anchor': 'middle', transform: 'rotate(-90 14 110)', class: 't-sm s-muted' }, 'Hintertür übersehen'));
      const line = (cc, stroke, dash) => { let pth = ''; for (let k = 0; k <= NMAX; k += 2) pth += (pth ? ' L' : 'M') + sx(k).toFixed(1) + ' ' + sy(Math.pow(1 - cc, k)).toFixed(1); svg.append(el('path', { d: pth, fill: 'none', stroke, 'stroke-width': 2, 'stroke-dasharray': dash || '' })); };
      line(c, 'var(--fail)');
      if (innen) line(cIn, 'var(--safe)');
      [['var(--fail)', 'nur Verhalten', Y1 + 6], ['var(--safe)', 'mit Probe', Y1 + 22]].forEach(([stroke, name, y], i) => {
        if (i && !innen) return;
        svg.append(el('line', { x1: X1 - 120, x2: X1 - 102, y1: y - 4, y2: y - 4, stroke, 'stroke-width': 2.5 }));
        svg.append(el('text', { x: X1 - 96, y, class: 't-sm', fill: stroke }, name));
      });
      svg.append(el('circle', { cx: sx(n), cy: sy(miss(n)), r: 5, fill: innen ? 'var(--safe)' : 'var(--fail)' }));
      svg.append(el('text', { x: sx(n) + (n > 220 ? -10 : 10), y: Math.min(sy(miss(n)) - 10, Y0 - 14), 'text-anchor': n > 220 ? 'end' : 'start', class: 't-sm t-b' }, fmt(100 * miss(n), 1) + ' % bei ' + n + ' Tests'));
      const need = cEff >= 1 ? 1 : Math.ceil(Math.log(0.05) / Math.log(1 - cEff));
      $('#ng-miss').textContent = fmt(100 * miss(n), 1) + ' %';
      $('#ng-need').textContent = need > 100000 ? '> 100.000' : String(need);
      $('#ng-bound').textContent = fmt(100 * Math.min(1, 3 / n), 1) + ' %';
      $('#ng-reach').textContent = fmt(100 * cEff, 1) + ' %';
      $('#ng-msg').textContent = miss(n) > 0.5
        ? '„Nichts gefunden“ heißt hier: Eine vorhandene Hintertür bliebe mit ' + fmt(100 * miss(n), 0) + ' % Wahrscheinlichkeit unentdeckt. Die Regel der Drei sagt nur, dass ein Test sie mit höchstens ' + fmt(100 * Math.min(1, 3 / n), 1) + ' % Wahrscheinlichkeit trifft (95 %), nicht, dass sie fehlt.'
        : miss(n) > 0.05
          ? 'Mit ' + n + ' Tests sinkt das Restrisiko auf ' + fmt(100 * miss(n), 0) + ' %. Für 5 % bräuchtest du ' + need + ' Tests' + (innen ? ' mit Probe' : '; schalte die Probe zu, die Reichweite pro Test steigt dann auf ' + fmt(100 * cIn, 1) + ' %') + '.'
          : 'Restrisiko ' + fmt(100 * miss(n), 1) + ' %: erst jetzt trägt „nichts gefunden“ etwas zum Nachweis bei, und auch nur unter der Annahme, dass jeder Test den Auslöser mit ' + fmt(100 * cEff, 1) + ' % trifft.';
    };
    bind(['ng-c', 'ng-n'], draw);
    $('#ng-innen').addEventListener('change', draw);
  }
})();
