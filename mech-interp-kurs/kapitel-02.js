/* Chapter 2 labs: a toy attention head (QK sharpness vs. positional bias) and a logit lens on a toy residual stream. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };
  const softmax = s => { const m = Math.max(...s.filter(Number.isFinite)); const e = s.map(v => Number.isFinite(v) ? Math.exp(v - m) : 0); const z = e.reduce((a, b) => a + b, 0) || 1; return e.map(v => v / z); };

  /* Lab 1: toy attention head. Six tokens with 3 features (name, verb, rest); QK = feature match times sharpness,
     plus a bias on the previous token; causal mask optional. Output at the query = attention-weighted sum of features. */
  const at = $('#kopf');
  if (at) {
    const svg = $('#at-svg');
    const TOK = ['Herr', 'Dursley', 'sagte', 'Herr', 'Dursley', 'ist'];
    const FEAT = { Herr: [1, 0, 0.2], Dursley: [0.8, 0, 0.5], sagte: [0, 1, 0.3], ist: [0, 0.9, 0.5] };
    const E = TOK.map(t => FEAT[t]);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const n = TOK.length;
    const draw = () => {
      const q = val('at-q') - 1, beta = val('at-s'), gamma = val('at-p'), mask = $('#at-mask').checked;
      $('#at-q-out').textContent = q + 1; $('#at-s-out').textContent = fmt(beta, 1); $('#at-p-out').textContent = fmt(gamma, 1);
      const A = [];
      for (let i = 0; i < n; i++) {
        const s = [];
        for (let j = 0; j < n; j++) {
          if (mask && j > i) { s.push(-Infinity); continue; }
          s.push(beta * dot(E[i], E[j]) + gamma * (j === i - 1 ? 1 : 0));
        }
        A.push(softmax(s));
      }
      const out = [0, 0, 0];
      for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) out[k] += A[q][j] * E[j][k];
      const ent = -A[q].reduce((a, p) => a + (p > 0 ? p * Math.log2(p) : 0), 0);
      let top = 0; for (let j = 1; j < n; j++) if (A[q][j] > A[q][top]) top = j;
      svg.textContent = '';
      const cell = 40, ox = 80, oy = 56;
      svg.append(el('text', { x: ox, y: 22, class: 't-sm s-muted' }, 'A[i, j]: Zeile i = Query, Spalte j = Key'));
      TOK.forEach((t, j) => svg.append(el('text', { x: ox + j * cell + cell / 2, y: oy - 8, 'text-anchor': 'middle', class: 't-sm' + (j === q ? ' t-b' : '') }, String(j + 1))));
      TOK.forEach((t, i) => svg.append(el('text', { x: ox - 8, y: oy + i * cell + cell / 2 + 4, 'text-anchor': 'end', class: 't-sm' + (i === q ? ' t-b' : '') }, (i + 1) + ' ' + t)));
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const p = A[i][j], masked = mask && j > i;
        svg.append(el('rect', { x: ox + j * cell, y: oy + i * cell, width: cell - 2, height: cell - 2, rx: 3, fill: masked ? 'var(--sunk)' : 'var(--accent)', 'fill-opacity': masked ? 1 : 0.08 + 0.92 * p, stroke: 'var(--line)' }));
        if (!masked) svg.append(el('text', { x: ox + j * cell + cell / 2 - 1, y: oy + i * cell + cell / 2 + 3, 'text-anchor': 'middle', class: 't-sm', fill: p > 0.5 ? 'var(--bg)' : 'var(--ink)', 'font-size': '10px' }, fmt(100 * p, 0)));
      }
      svg.append(el('rect', { x: ox - 2, y: oy + q * cell - 2, width: n * cell + 2, height: cell + 2, rx: 4, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.8 }));
      svg.append(el('text', { x: ox + n * cell / 2, y: oy + n * cell + 20, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Zahlen in Prozent; grau = durch die Maske verboten'));
      // output vector of the query token
      const bx = 380, by = 56, bw = 54, bh = 150, labels = ['Name', 'Verb', 'Rest'];
      svg.append(el('text', { x: bx, y: 22, class: 't-sm s-muted' }, 'Ausgabe am Token ' + (q + 1) + ' (' + TOK[q] + ')'));
      svg.append(el('line', { x1: bx - 6, x2: bx + 3 * (bw + 24), y1: by + bh, y2: by + bh, class: 'axis' }));
      out.forEach((v, k) => {
        const h = bh * Math.min(v, 1), x = bx + k * (bw + 24);
        svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: 's-acc' }));
        svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(v, 2)));
        svg.append(el('text', { x: x + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, labels[k]));
      });
      svg.append(el('text', { x: bx, y: by + bh + 44, class: 't-sm s-muted' }, 'h = Σ A[q, j] · Merkmal(j), gewichtet'));
      svg.append(el('text', { x: bx, y: by + bh + 60, class: 't-sm s-muted' }, 'aus den Tokens, auf die der Kopf schaut'));
      $('#at-top').textContent = (top + 1) + ' ' + TOK[top]; $('#at-w').textContent = fmt(100 * A[q][top], 0) + ' %';
      $('#at-ent').textContent = fmt(ent, 2); $('#at-out').textContent = out.map(v => fmt(v, 2)).join(' · ');
      const same = TOK.map((t, j) => j).filter(j => j !== q && TOK[j] === TOK[q] && (!mask || j < q));
      let msg;
      if (beta === 0 && gamma === 0) msg = 'Ohne Schärfe und ohne Bias verteilt die Softmax gleichmäßig: Die Ausgabe ist der Mittelwert aller erlaubten Tokens, ein Brei aus Name und Verb.';
      else if (gamma > beta * 1.2) msg = 'Der Positions-Bias gewinnt: Der Kopf schaut auf das vorige Token (' + (q > 0 ? TOK[q - 1] : 'keines, Token 1 hat keinen Vorgänger') + '). So sieht ein Vorige-Token-Kopf aus, die erste Hälfte eines Induction Heads.';
      else if (same.length && A[q][same[0]] > 0.3) msg = 'Der QK-Kreis findet das gleiche Token weiter vorn (' + TOK[same[0]] + ' an Position ' + (same[0] + 1) + '). Ein Induction Head bräuchte jetzt noch den Versatz um eins, den nur ein Kopf der Schicht davor liefern kann.';
      else if (!mask && top > q) msg = 'Ohne kausale Maske schaut der Kopf nach rechts auf Token ' + (top + 1) + '. Ein Sprachmodell darf das nicht: Es würde das Token sehen, das es vorhersagen soll.';
      else msg = 'Der Kopf verteilt sein Gewicht nach Ähnlichkeit der Merkmale; Entropie ' + fmt(ent, 2) + ' Bit. Erhöhe β, um eine scharfe Wahl zu sehen, oder γ für das vorige Token.';
      $('#at-msg').textContent = msg;
    };
    bind(['at-q', 'at-s', 'at-p'], draw);
    $('#at-mask').addEventListener('change', draw);
  }

  /* Lab 2: logit lens on a toy residual stream. Four layers add fixed directions; W_U reads four candidate tokens. */
  const ll = $('#lens');
  if (ll) {
    const svg = $('#ll-svg');
    const CAND = ['Paris', 'London', 'Tokio', 'der'];
    const WU = [[1, 1, 0.5, 0], [1, -1, 0.6, 0], [-1, 0, 0.55, 0], [0, 0, -0.5, 1]];
    const X0 = [0, 0, 0, 1.2];
    const C = [[0, 0, 1.5, -0.6], [0, 0.4, 0, -0.4], [1.2, 1.4, 0, -0.4], [0.4, 0.6, 0.3, -0.3]];   // layer 1..4 contributions
    const add = (a, b, s) => a.map((v, i) => v + (s == null ? 1 : s) * b[i]);
    const draw = () => {
      const L = val('ll-l'), s = val('ll-s'), tuned = $('#ll-tuned').checked;
      $('#ll-l-out').textContent = L; $('#ll-s-out').textContent = fmt(s, 1);
      const contrib = C.map((c, k) => k === 2 ? c.map(v => v * s) : c);
      const xs = [X0]; for (let k = 0; k < 4; k++) xs.push(add(xs[k], contrib[k]));
      const lensAt = l => {
        let x = xs[l];
        if (tuned) { let b = [0, 0, 0, 0]; for (let k = l; k < 4; k++) b = add(b, contrib[k]); x = add(x, b, 0.6); }
        const logits = WU.map(row => row.reduce((a, w, i) => a + w * x[i], 0));
        return { logits, p: softmax(logits) };
      };
      const rows = [0, 1, 2, 3, 4].map(lensAt);
      const tops = rows.map(r => r.p.indexOf(Math.max(...r.p)));
      const first = tops.indexOf(0);
      svg.textContent = '';
      const cw = 68, ch = 38, ox = 80, oy = 50;
      svg.append(el('text', { x: ox, y: 22, class: 't-sm s-muted' }, 'Lens je Schicht: Wahrscheinlichkeit der Kandidaten'));
      CAND.forEach((c, j) => svg.append(el('text', { x: ox + j * cw + cw / 2, y: oy - 8, 'text-anchor': 'middle', class: 't-sm t-b' }, c)));
      rows.forEach((r, l) => {
        svg.append(el('text', { x: ox - 8, y: oy + l * ch + ch / 2 + 4, 'text-anchor': 'end', class: 't-sm' + (l === L ? ' t-b' : '') }, 'Schicht ' + l));
        r.p.forEach((p, j) => {
          svg.append(el('rect', { x: ox + j * cw, y: oy + l * ch, width: cw - 3, height: ch - 3, rx: 4, fill: 'var(--accent)', 'fill-opacity': 0.06 + 0.9 * p, stroke: 'var(--line)' }));
          svg.append(el('text', { x: ox + j * cw + cw / 2 - 1, y: oy + l * ch + ch / 2 + 3, 'text-anchor': 'middle', class: 't-sm', fill: p > 0.5 ? 'var(--bg)' : 'var(--ink)' }, fmt(100 * p, 0) + ' %'));
        });
      });
      svg.append(el('rect', { x: ox - 2, y: oy + L * ch - 2, width: 4 * cw + 1, height: ch + 1, rx: 5, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.8 }));
      svg.append(el('text', { x: ox + 2 * cw, y: oy + 5 * ch + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, tuned ? 'Tuned Lens: Strom plus gelernter Mittelwert der späteren Beiträge' : 'Logit Lens: W_U direkt auf den Strom nach Schicht ℓ'));
      // bars of logits at layer L
      const bx = 390, by = 50, bw = 44, bh = 160, lg = rows[L].logits, mx = Math.max(5, ...lg.map(Math.abs));
      svg.append(el('text', { x: bx, y: 22, class: 't-sm s-muted' }, 'Logits nach Schicht ' + L));
      const zero = by + bh / 2;
      svg.append(el('line', { x1: bx - 6, x2: bx + 4 * (bw + 14), y1: zero, y2: zero, class: 'axis' }));
      lg.forEach((v, j) => {
        const h = Math.abs(v) / mx * (bh / 2), x = bx + j * (bw + 14), top = v >= 0 ? zero - h : zero;
        svg.append(el('rect', { x, y: top, width: bw, height: h, rx: 3, class: j === tops[L] ? 's-acc' : 's-box' }));
        svg.append(el('text', { x: x + bw / 2, y: v >= 0 ? top - 5 : top + h + 13, 'text-anchor': 'middle', class: 't-sm' }, fmt(v, 1)));
        svg.append(el('text', { x: x + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, CAND[j]));
      });
      $('#ll-top').textContent = CAND[tops[L]]; $('#ll-p').textContent = fmt(100 * rows[L].p[tops[L]], 0) + ' %';
      $('#ll-first').textContent = first < 0 ? 'nie' : 'Schicht ' + first;
      const dla = WU[0].reduce((a, w, i) => a + w * contrib[2][i], 0);
      $('#ll-dla').textContent = (dla >= 0 ? '+' : '') + fmt(dla, 1);
      let msg;
      if (L === 0) msg = 'Nach der Einbettung von „in“ sagt der Lens „der“: reine Bigramm-Statistik, der direkte Pfad W_U W_E.' + (tuned ? ' Die Tuned Lens schiebt den Strom schon Richtung Endzustand, deshalb erscheint die Stadt früher.' : '');
      else if (s < 0.3 && L >= 3) msg = 'Ohne den MLP-Beitrag der Schicht 3 bleibt Paris unsicher (' + fmt(100 * rows[4].p[0], 0) + ' % am Ende): Das Faktum „Eiffelturm, Paris“ steckte in diesem Speicher, die Köpfe davor brachten nur „Stadt“ und „Frankreich“.';
      else if (tops[L] !== 0) msg = 'Nach Schicht ' + L + ' steht ' + CAND[tops[L]] + ' oben: Der Strom weiß „eine Stadt“, aber noch nicht welche. Schiebe den Regler weiter, bis Paris erscheint.';
      else msg = 'Nach Schicht ' + L + ' steht Paris mit ' + fmt(100 * rows[L].p[0], 0) + ' % oben; zum ersten Mal in Schicht ' + first + '. Der Beitrag der Schicht 3 zum Paris-Logit ist ' + (dla >= 0 ? '+' : '') + fmt(dla, 1) + ' (direkte Logit-Attribution).';
      $('#ll-msg').textContent = msg;
    };
    bind(['ll-l', 'll-s'], draw);
    $('#ll-tuned').addEventListener('change', draw);
  }
})();
