/* Chapter 3 labs: minimal-pair test (grammar vs. nearest-noun heuristic), integrated gradients on a saturating toy model,
   attention weight vs. actual contribution. Helpers copied from course.js (course.js itself stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => { const e = $('#' + id); e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); };
  const marker = (svg, id, color) => {
    const d = el('defs', {}); const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
    m.append(el('path', { d: 'M0 0L10 5L0 10z', fill: color })); d.append(m); svg.append(d);
  };

  /* ---------- Lab 1: minimal pairs. A toy "model" that mixes two strategies: grammar (find the subject, decays with distance)
     and the heuristic "agree with the nearest noun". Accuracy is computed over a generated sentence set, not typed in. ---------- */
  const mp = $('#minpair');
  if (mp) {
    const svg = $('#mp-svg');
    const SUBJ = [['Der Schlüssel', 'Die Schlüssel'], ['Das Bild', 'Die Bilder'], ['Der Brief', 'Die Briefe'], ['Die Lampe', 'Die Lampen'], ['Der Plan', 'Die Pläne'], ['Das Kabel', 'Die Kabel']];
    const PP = [['zum Schrank', 'zu den Fächern'], ['an der Wand', 'an den Wänden'], ['vom Chef', 'von den Chefs'], ['im Regal', 'in den Regalen']];
    const FILL = ['heute', 'wohl', 'leider', 'sicher'];
    const VERB = ['ist', 'sind'];
    // grammar strategy: finds the true subject, but memory decays with every phrase in between (own toy assumption)
    const pGrammar = d => 0.98 - 0.04 * d;
    // build one sentence: subject number n, d phrases in between; distractor = last phrase is a PP with a noun
    const build = (si, n, d, distractor, attrOther, pi) => {
      const phrases = [];
      for (let k = 0; k < d; k++) {
        const last = k === d - 1;
        if (distractor && last) phrases.push({ txt: PP[pi][attrOther ? 1 - n : n], noun: true, num: attrOther ? 1 - n : n });
        else phrases.push({ txt: FILL[(k + si) % FILL.length], noun: false });
      }
      return { subj: SUBJ[si][n], n, phrases };
    };
    const nearestNoun = s => { for (let k = s.phrases.length - 1; k >= 0; k--) if (s.phrases[k].noun) return s.phrases[k].num; return s.n; };
    const draw = () => {
      const lam = val('mp-lam'), d = val('mp-d'), q = val('mp-q') / 100, attrOther = $('#mp-attr').checked;
      $('#mp-lam-out').textContent = fmt(100 * lam, 0) + ' %'; $('#mp-d-out').textContent = d; $('#mp-q-out').textContent = fmt(100 * q, 0) + ' %';
      // expected accuracy of the mixture over the whole sentence set
      const acc = distractor => {
        let hit = 0, cnt = 0;
        SUBJ.forEach((_, si) => [0, 1].forEach(n => PP.forEach((_, pi) => {
          const s = build(si, n, d, distractor, attrOther, pi);
          const h = nearestNoun(s) === s.n ? 1 : 0;
          hit += (1 - lam) * pGrammar(d) + lam * h; cnt++;
        }))); return hit / cnt;
      };
      const aS = acc(false), aD = acc(true), bench = (1 - q) * aS + q * aD;
      // example sentence: first subject, singular, distractor version
      const ex = build(0, 0, d, true, attrOther, 0);
      const hNum = nearestNoun(ex);
      svg.textContent = '';
      marker(svg, 'mpA', 'var(--accent)'); marker(svg, 'mpR', 'var(--robot)');
      svg.append(el('text', { x: 12, y: 20, class: 't-sm s-muted' }, 'Beispielsatz aus dem Distraktor-Paar (Subjekt im Singular)'));
      let x = 12; const y = 32, h = 30;
      const box = (txt, w, cls, bold) => { svg.append(el('rect', { x, y, width: w, height: h, rx: 6, class: cls })); svg.append(el('text', { x: x + w / 2, y: y + 19, 'text-anchor': 'middle', class: 't-sm' + (bold ? ' t-b' : '') }, txt)); const cx = x + w / 2; x += w + 4; return cx; };
      const cxSubj = box(ex.subj, 100, 's-acc', true);
      let cxNoun = null;
      ex.phrases.forEach(p => { const cx = box(p.txt, 104, p.noun ? 's-rob' : 's-box', false); if (p.noun) cxNoun = cx; });
      box('ist / sind?', 72, 's-box', true);
      // arrows: grammar strategy points at the subject, heuristic at the nearest noun
      svg.append(el('path', { d: `M${cxSubj} 96 L${cxSubj} ${y + h + 2}`, stroke: 'var(--accent)', 'stroke-width': 1.5, fill: 'none', 'marker-end': 'url(#mpA)' }));
      svg.append(el('text', { x: 12, y: 112, class: 't-sm' }, 'Grammatik: Subjekt, sagt „' + VERB[ex.n] + '“'));
      if (cxNoun != null) {
        svg.append(el('path', { d: `M${cxNoun} 96 L${cxNoun} ${y + h + 2}`, stroke: 'var(--robot)', 'stroke-width': 1.5, fill: 'none', 'marker-end': 'url(#mpR)' }));
        svg.append(el('text', { x: Math.max(12, Math.min(cxNoun - 110, 390)), y: 130, class: 't-sm' }, 'Heuristik: nächstes Nomen, sagt „' + VERB[hNum] + '“'));
      }
      // bars
      const bx0 = 70, bw = 120, gap = 50, by = 160, bh = 100;
      svg.append(el('line', { x1: 50, x2: 620, y1: by + bh, y2: by + bh, class: 'axis' }));
      svg.append(el('line', { x1: 50, x2: 620, y1: by + bh / 2, y2: by + bh / 2, class: 'axis', 'stroke-dasharray': '3 4' }));
      svg.append(el('text', { x: 616, y: by + bh / 2 - 4, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Zufall 50 %'));
      [[aS, 'einfache Paare', 's-safe'], [aD, 'Distraktor-Paare', aD < 0.5 ? 's-fail' : 's-safe'], [bench, 'Benchmark-Score', 's-acc']].forEach(([v, lab, cls], i) => {
        const bx = bx0 + i * (bw + gap), hh = bh * v;
        svg.append(el('rect', { x: bx, y: by + bh - hh, width: bw, height: Math.max(hh, 0.5), rx: 4, class: cls }));
        svg.append(el('text', { x: bx + bw / 2, y: by + bh - hh - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(100 * v, 0) + ' %'));
        svg.append(el('text', { x: bx + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, lab));
      });
      $('#mp-simple').textContent = fmt(100 * aS, 0) + ' %'; $('#mp-dis').textContent = fmt(100 * aD, 0) + ' %';
      $('#mp-bench').textContent = fmt(100 * bench, 0) + ' %'; $('#mp-gap').textContent = fmt(100 * (aS - aD), 0) + ' Pkt.';
      let msg;
      if (!attrOther) msg = 'Distraktor und Subjekt haben denselben Numerus: Beide Strategien sagen dasselbe Verb, das Paar trennt sie nicht. Schalte den anderen Numerus ein.';
      else if (lam === 0) msg = 'Reine Grammatik-Strategie: einfache und Distraktor-Paare fast gleich gut; der kleine Abfall kommt vom Abstand (Gedächtnis).';
      else if (aD < 0.5) msg = 'Unter Zufall auf den Distraktor-Paaren: Das ist die Handschrift einer Heuristik. Der Benchmark-Score von ' + fmt(100 * bench, 0) + ' % verrät davon nichts, solange Distraktor-Sätze dort selten sind.';
      else msg = 'Die Heuristik frisst ' + fmt(100 * (aS - aD), 0) + ' Punkte auf den Distraktor-Paaren. Erhöhe ihren Anteil oder den Anteil der Distraktor-Sätze im Benchmark, um den Effekt zu sehen.';
      $('#mp-msg').textContent = msg;
    };
    bind(['mp-lam', 'mp-d', 'mp-q', 'mp-attr'], draw);
  }

  /* ---------- Lab 2: integrated gradients. f(x) = sum a_i * tanh(x_i) (saturating) or sum a_i * x_i (linear), baseline 0.
     IG with m Riemann samples along the straight path; gradient x input at the endpoint for comparison. ---------- */
  const ig = $('#ig');
  if (ig) {
    const svg = $('#ig-svg');
    const A = [2, 1, -1.5];
    const draw = () => {
      const x = [val('ig-x1'), val('ig-x2'), val('ig-x3')], m = val('ig-m'), sat = $('#ig-sat').checked;
      ['ig-x1', 'ig-x2', 'ig-x3'].forEach((id, i) => { $('#' + id + '-out').textContent = fmt(x[i], 1); }); $('#ig-m-out').textContent = m;
      const f = v => A.reduce((s, a, i) => s + a * (sat ? Math.tanh(v[i]) : v[i]), 0);
      const grad = v => A.map((a, i) => a * (sat ? 1 - Math.tanh(v[i]) ** 2 : 1));
      const f0 = f([0, 0, 0]), fx = f(x), g = grad(x);
      const ixg = x.map((xi, i) => xi * g[i]);
      // Riemann sum (right endpoints) along alpha = k/m
      const igv = [0, 0, 0];
      for (let k = 1; k <= m; k++) { const gk = grad(x.map(v => v * k / m)); for (let i = 0; i < 3; i++) igv[i] += x[i] * gk[i] / m; }
      const sumIG = igv.reduce((a, b) => a + b, 0), sumIxG = ixg.reduce((a, b) => a + b, 0), diff = fx - f0;
      svg.textContent = '';
      marker(svg, 'igA', 'var(--muted)');
      // left: f along the path
      const px = a => 40 + a * 240;
      const samples = []; for (let s = 0; s <= 48; s++) samples.push([s / 48, f(x.map(v => v * s / 48))]);
      const tangentEnd = f0 + sumIxG;   // tangent at the endpoint, extended back to alpha = 0: its rise over [0,1] equals sum IxG
      const lo = Math.min(0, f0, fx, fx - sumIxG, ...samples.map(s => s[1])) - 0.2, hi = Math.max(0, f0, fx, fx - sumIxG, ...samples.map(s => s[1])) + 0.2;
      const py = v => 232 - (v - lo) / (hi - lo) * 170;
      svg.append(el('text', { x: 40, y: 22, class: 't-sm t-b' }, 'f entlang des Pfads α · x'));
      svg.append(el('line', { x1: 40, x2: 290, y1: py(0), y2: py(0), class: 'axis' }));
      svg.append(el('line', { x1: 40, x2: 40, y1: 40, y2: 240, class: 'axis' }));
      svg.append(el('text', { x: 40, y: 254, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'α = 0'));
      svg.append(el('text', { x: 280, y: 254, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'α = 1'));
      svg.append(el('text', { x: 160, y: 270, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Baseline x′ = 0 bis Eingabe x'));
      // tangent at the end (gradient x input)
      svg.append(el('line', { x1: px(0), y1: py(fx - sumIxG), x2: px(1), y2: py(fx), stroke: 'var(--fail)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
      svg.append(el('path', { d: samples.map((s, i) => (i ? 'L' : 'M') + px(s[0]).toFixed(1) + ' ' + py(s[1]).toFixed(1)).join(' '), stroke: 'var(--accent)', 'stroke-width': 2.2, fill: 'none' }));
      // gradient samples: short tangent ticks at alpha = k/m
      for (let k = 1; k <= m; k++) {
        const a = k / m, v = x.map(t => t * a), gk = grad(v), slope = x.reduce((s, xi, i) => s + xi * gk[i], 0);
        const da = Math.min(0.045, 0.5 / m); const x1 = px(a - da), x2 = px(a + da), y1 = py(f(v) - slope * da), y2 = py(f(v) + slope * da);
        svg.append(el('line', { x1, y1, x2, y2, stroke: 'var(--ink)', 'stroke-width': 1.6 }));
        svg.append(el('circle', { cx: px(a), cy: py(f(v)), r: 2.6, fill: 'var(--ink)' }));
      }
      svg.append(el('circle', { cx: px(0), cy: py(f0), r: 4, fill: 'var(--muted)' }));
      svg.append(el('circle', { cx: px(1), cy: py(fx), r: 4, fill: 'var(--accent)' }));
      svg.append(el('text', { x: 296, y: py(fx) + 4, class: 't-sm' }, 'f(x)'));
      svg.append(el('text', { x: 296, y: py(fx - sumIxG) + (Math.abs(py(fx - sumIxG) - py(fx)) < 12 ? 18 : 4), class: 't-sm', fill: 'var(--fail)' }, 'Tangente'));
      // right: bars per feature
      const bx0 = 380, grp = 85, bw = 30, zero = 140, half = 78;
      const vmax = Math.max(0.5, ...ixg.map(Math.abs), ...igv.map(Math.abs));
      svg.append(el('text', { x: bx0 + 1.5 * grp, y: 22, 'text-anchor': 'middle', class: 't-sm t-b' }, 'Attribution je Merkmal'));
      svg.append(el('line', { x1: bx0 - 20, x2: bx0 + 3 * grp, y1: zero, y2: zero, class: 'axis' }));
      [0, 1, 2].forEach(i => {
        const cx = bx0 + i * grp + grp / 2;
        [[ixg[i], cx - bw - 3, 'var(--fail)'], [igv[i], cx + 3, 'var(--accent)']].forEach(([v, bx, col]) => {
          const hh = Math.abs(v) / vmax * half;
          svg.append(el('rect', { x: bx, y: v >= 0 ? zero - hh : zero, width: bw, height: Math.max(hh, 0.5), rx: 3, fill: col, opacity: col.includes('fail') ? 0.75 : 1 }));
          svg.append(el('text', { x: bx + bw / 2, y: v >= 0 ? zero - hh - 5 : zero + hh + 13, 'text-anchor': 'middle', class: 't-sm' }, fmt(v, 2)));
        });
        svg.append(el('text', { x: cx, y: 254, 'text-anchor': 'middle', class: 't-sm' }, 'x' + (i + 1) + ' = ' + fmt(x[i], 1)));
        svg.append(el('text', { x: cx, y: 270, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'a' + (i + 1) + ' = ' + fmt(A[i], 1)));
      });
      svg.append(el('rect', { x: bx0 - 20, y: 36, width: 10, height: 10, fill: 'var(--fail)', opacity: 0.75 })); svg.append(el('text', { x: bx0 - 5, y: 45, class: 't-sm' }, 'Gradient × Eingabe'));
      svg.append(el('rect', { x: bx0 + 125, y: 36, width: 10, height: 10, fill: 'var(--accent)' })); svg.append(el('text', { x: bx0 + 140, y: 45, class: 't-sm' }, 'IG, ' + m + ' Schritte'));
      $('#ig-sum').textContent = fmt(sumIG, 2); $('#ig-diff').textContent = fmt(diff, 2);
      $('#ig-gap').textContent = fmt(Math.abs(sumIG - diff), 3); $('#ig-ixg').textContent = fmt(sumIxG, 2);
      const satd = x.filter(v => v >= 1.5).length;
      let msg;
      if (!sat) msg = 'Lineares Modell: Gradient ist überall gleich, Gradient × Eingabe und Integrated Gradients fallen zusammen, die Summe trifft f(x) − f(0) exakt.';
      else if (satd) msg = satd + ' Merkmal(e) in der Sättigung: Der Gradient am Ende ist fast null, Gradient × Eingabe unterschätzt sie, obwohl sie f am stärksten heben. IG integriert über den Pfad und sieht den Anstieg.' + (Math.abs(sumIG - diff) > 0.05 ? ' Mit ' + m + ' Schritten ist die Summe noch ' + fmt(Math.abs(sumIG - diff), 2) + ' von f(x) − f(0) entfernt; mehr Schritte schließen die Lücke.' : '');
      else msg = 'Alle Merkmale im fast linearen Bereich: Beide Methoden ähneln sich. Schiebe x1 auf 2, um die Sättigung zu sehen.';
      $('#ig-msg').textContent = msg;
    };
    bind(['ig-x1', 'ig-x2', 'ig-x3', 'ig-m', 'ig-sat'], draw);
  }

  /* ---------- Lab 3: attention weight vs. contribution. One head, four tokens; output logit = sum alpha_i * u_i,
     where u_i = value vector of token i projected on the output direction. ---------- */
  const at = $('#attn');
  if (at) {
    const svg = $('#at-svg');
    const TOK = ['Der', 'Film', 'nicht', 'gut'];
    const draw = () => {
      const ln = val('at-ln'), lg = val('at-lg'), sd = val('at-vd');
      $('#at-ln-out').textContent = fmt(ln, 1); $('#at-lg-out').textContent = fmt(lg, 1); $('#at-vd-out').textContent = fmt(sd, 1);
      const logits = [1.5, 0, ln, lg], u = [0.1 * sd, 0.2, -3, 2];
      const ex = logits.map(Math.exp), Z = ex.reduce((a, b) => a + b, 0), alpha = ex.map(e => e / Z);
      const c = alpha.map((a, i) => a * u[i]), out = c.reduce((a, b) => a + b, 0);
      const iA = alpha.indexOf(Math.max(...alpha)), absC = c.map(Math.abs), iC = absC.indexOf(Math.max(...absC));
      svg.textContent = '';
      const x0 = 70, step = 140, bw = 90;
      svg.append(el('text', { x: 10, y: 44, class: 't-sm s-muted' }, 'α'));
      svg.append(el('text', { x: 10, y: 150, class: 't-sm s-muted' }, 'Beitrag'));
      svg.append(el('line', { x1: 50, x2: 630, y1: 100, y2: 100, class: 'axis' }));
      const zero = 165, halfC = 42, cmax = Math.max(0.3, ...absC);
      svg.append(el('line', { x1: 50, x2: 630, y1: zero, y2: zero, class: 'axis' }));
      TOK.forEach((t, i) => {
        const bx = x0 + i * step;
        svg.append(el('text', { x: bx + bw / 2, y: 22, 'text-anchor': 'middle', class: 't-b' }, t));
        const ha = alpha[i] * 64;
        svg.append(el('rect', { x: bx, y: 100 - ha, width: bw, height: Math.max(ha, 0.5), rx: 3, fill: i === iA ? 'var(--accent)' : 'var(--muted)', opacity: i === iA ? 1 : 0.6 }));
        svg.append(el('text', { x: bx + bw / 2, y: 100 - ha - 5, 'text-anchor': 'middle', class: 't-sm' }, fmt(alpha[i], 2)));
        const hc = absC[i] / cmax * halfC;
        svg.append(el('rect', { x: bx, y: c[i] >= 0 ? zero - hc : zero, width: bw, height: Math.max(hc, 0.5), rx: 3, fill: i === iC ? (c[i] >= 0 ? 'var(--safe)' : 'var(--fail)') : 'var(--muted)', opacity: i === iC ? 1 : 0.6 }));
        svg.append(el('text', { x: bx + bw / 2, y: c[i] >= 0 ? zero - hc - 5 : zero + hc + 13, 'text-anchor': 'middle', class: 't-sm' }, fmt(c[i], 2)));
        svg.append(el('text', { x: bx + bw / 2, y: 232, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'u = ' + fmt(u[i], 1)));
      });
      $('#at-top-att').textContent = '„' + TOK[iA] + '“'; $('#at-top-con').textContent = '„' + TOK[iC] + '“'; $('#at-out').textContent = fmt(out, 2);
      $('#at-msg').textContent = iA === iC
        ? 'Hier zeigen Aufmerksamkeit und Beitrag auf dasselbe Token. Das ist kein Gesetz: Schiebe das Logit von „gut“ herunter oder die Wertnorm von „Der“ herauf.'
        : 'Die meiste Aufmerksamkeit liegt auf „' + TOK[iA] + '“, den größten Beitrag liefert „' + TOK[iC] + '“. Ein Aufmerksamkeitsgewicht ohne die Wertnorm sagt nicht, was die Ausgabe bewegt (Jain & Wallace 2019, Kobayashi et al. 2020).';
    };
    bind(['at-ln', 'at-lg', 'at-vd'], draw);
  }
})();
