/* Chapter 7 labs: activation patching heatmap, causal mediation (direct/indirect effect), ablation kinds with a backup head.
   Helpers copied from course.js (not shared on purpose: every chapter ships its own lab file). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => { const e = $('#' + id); e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); };
  const sgn = x => x < 0 ? '−' + fmt(-x, 2) : fmt(x, 2);

  /* ===== Toy transformer shared by lab 1 and lab 3 =====
     5 positions ("Der Eiffel turm steht-im Land"), 4 layers, one scalar per position (the "France minus Japan" direction).
     Subject value s sits at position 1 (0-based). Layer 1: MLP enriches the subject (knowing); layer 2: a second MLP;
     layer 3: attention moves the subject state to the last position (saying); layer 4: MLP sharpens. Logit difference = 2 * h4[last].
     Optional backup path: layer 1 copies a little of the subject to position 2, layer 3 reads it too. */
  const TOK = ['Der', 'Eiffel', 'turm', 'steht im', 'Land'];
  // run(x, patch, backup): patch = { l, p, mode, ref } replaces at layer l, position p either the whole residual
  // stream ('resid'), only the MLP contribution ('mlp') or only the attention contribution ('attn') with the value of
  // the reference run ref (an object returned by run). Returns { H, mlp, attn } with one array per layer.
  function run(x, patch, backup) {
    const H = [x.slice()], M = [null], A = [null]; const bw = backup ? 0.35 : 0;
    for (let l = 1; l <= 4; l++) {
      const p = H[l - 1], mlp = [0, 0, 0, 0, 0], attn = [0, 0, 0, 0, 0];
      if (l === 1) { mlp[1] = Math.tanh(2 * p[1]); attn[2] = bw * p[1]; }
      if (l === 2) { mlp[1] = 0.5 * Math.tanh(p[1]); mlp[2] = 0.5 * Math.tanh(p[2]); }
      if (l === 3) { attn[4] = 0.8 * p[1] + (backup ? 0.8 * p[2] : 0); }
      if (l === 4) { mlp[4] = Math.tanh(p[4]); }
      if (patch && patch.l === l) {
        const q = patch.p, r = patch.ref;
        if (patch.mode === 'mlp') mlp[q] = r.mlp[l][q]; else if (patch.mode === 'attn') attn[q] = r.attn[l][q];
      }
      const h = p.map((v, i) => v + mlp[i] + attn[i]);
      if (patch && patch.l === l && patch.mode === 'resid') h[patch.p] = patch.ref.H[l][patch.p];
      H.push(h); M.push(mlp); A.push(attn);
    }
    return { H, mlp: M, attn: A };
  }
  const logitDiff = R => 2 * R.H[4][4];
  const inputs = s => [0, s, 0, 0, 0];

  /* ===== Lab 1: patching heatmap (layer x position), three things to patch: residual stream, MLP output, attention output ===== */
  const pt = $('#patch');
  if (pt) {
    const svg = $('#pt-svg'); let mode = 'resid';
    const MODES = { resid: 'Residualstrom', mlp: 'MLP-Ausgabe', attn: 'Attention-Ausgabe' };
    const draw = () => {
      const c = val('pt-noise'), backup = $('#pt-backup').checked, rev = $('#pt-rev').checked;
      $('#pt-noise-out').textContent = fmt(c, 2);
      Object.keys(MODES).forEach(k => $('#pt-' + k).setAttribute('aria-pressed', String(k === mode)));
      const xc = inputs(1), xk = inputs(1 - 2 * c);              // clean subject = +1, corrupted = 1 - 2c (c = 1 flips it to the other city)
      const Rc = run(xc, null, backup), Rk = run(xk, null, backup);
      const ldc = logitDiff(Rc), ldk = logitDiff(Rk), span = ldc - ldk;
      const grid = []; let best = { r: -1, l: 0, p: 0 };
      for (let l = 1; l <= 4; l++) for (let p = 0; p < 5; p++) {
        let r;
        if (!rev) { const R = run(xk, { l, p, mode, ref: Rc }, backup); r = Math.abs(span) < 1e-9 ? 0 : (logitDiff(R) - ldk) / span; }   // clean into corrupted: how much is restored
        else { const R = run(xc, { l, p, mode, ref: Rk }, backup); r = Math.abs(span) < 1e-9 ? 0 : (ldc - logitDiff(R)) / span; }       // corrupted into clean: how much is destroyed
        r = Math.max(0, Math.min(1, r)); grid.push({ l, p, r });
        if (r > best.r + 1e-9) best = { r, l, p };
      }
      svg.textContent = '';
      const ox = 110, oy = 44, cw = 86, ch = 46;
      svg.append(el('text', { x: ox, y: 22, class: 't-sm s-muted' }, (rev ? 'Zerstörung je Zelle (korrumpiert in sauber)' : 'Wiederherstellung je Zelle (sauber in korrumpiert)') + ' · ' + MODES[mode]));
      for (let l = 1; l <= 4; l++) svg.append(el('text', { x: ox - 10, y: oy + (4 - l) * ch + ch / 2 + 4, 'text-anchor': 'end', class: 't-sm' }, 'Schicht ' + l + (l === 3 ? ' (Attn)' : ' (MLP)')));
      TOK.forEach((t, p) => svg.append(el('text', { x: ox + p * cw + cw / 2, y: oy + 4 * ch + 18, 'text-anchor': 'middle', class: 't-sm' + (p === 1 ? ' t-b' : '') }, t + (p === 1 ? ' *' : ''))));
      grid.forEach(({ l, p, r }) => {
        const x = ox + p * cw, y = oy + (4 - l) * ch, top = best.l === l && best.p === p && best.r > 0;
        svg.append(el('rect', { x, y, width: cw - 2, height: ch - 2, rx: 4, fill: 'var(--accent)', 'fill-opacity': (0.06 + 0.9 * r).toFixed(3), stroke: top ? 'var(--ink)' : 'var(--line)', 'stroke-width': top ? 2 : 1 }));
        svg.append(el('text', { x: x + cw / 2 - 1, y: y + ch / 2 + 3, 'text-anchor': 'middle', class: 't-sm' + (r > 0.5 ? ' t-b' : ''), fill: r > 0.5 ? 'var(--bg)' : 'var(--ink)' }, fmt(100 * r, 0) + ' %'));
      });
      const bx = ox + 5 * cw + 24;
      for (let i = 0; i < 10; i++) svg.append(el('rect', { x: bx, y: oy + 4 * ch - (i + 1) * (4 * ch / 10), width: 14, height: 4 * ch / 10, fill: 'var(--accent)', 'fill-opacity': (0.06 + 0.9 * (i + 0.5) / 10).toFixed(3) }));
      svg.append(el('text', { x: bx + 20, y: oy + 8, class: 't-sm s-muted' }, '100 %'), el('text', { x: bx + 20, y: oy + 4 * ch, class: 't-sm s-muted' }, '0 %'));
      svg.append(el('text', { x: 20, y: oy + 4 * ch + 40, class: 't-sm s-muted' }, '* korrumpiertes Token (Subjekt). Zelle = ' + MODES[mode] + ' dieser Schicht an dieser Position ersetzt.'));
      svg.append(el('text', { x: 20, y: oy + 4 * ch + 56, class: 't-sm s-muted' }, 'Logit-Differenz sauber ' + sgn(ldc) + ', korrumpiert ' + sgn(ldk) + ' (Spanne ' + fmt(span, 2) + ')'));
      $('#pt-clean').textContent = sgn(ldc); $('#pt-corr').textContent = sgn(ldk);
      $('#pt-best').textContent = best.r > 0 ? 'Schicht ' + best.l + ' · „' + TOK[best.p] + '“' : 'keine';
      $('#pt-bestr').textContent = fmt(100 * best.r, 0) + ' %';
      const early = Math.max(...grid.filter(g => g.p === 1 && g.l <= 2).map(g => g.r)), late = Math.max(...grid.filter(g => g.p === 4 && g.l >= 3).map(g => g.r));
      let t = rev ? 'Umgekehrte Richtung: Wie viel der sauberen Antwort verloren geht, wenn eine korrumpierte Zelle eingesetzt wird (Notwendigkeit statt Hinlänglichkeit). ' : '';
      if (mode === 'resid') t += 'Zwei Stellen tragen die Information: früh am Subjekt-Token (Schicht 1 und 2, bis ' + fmt(100 * early, 0) + ' %) und spät am letzten Token (Schicht 3 und 4, ' + fmt(100 * late, 0) + ' %). Dazwischen ist alles leer: Nach Schicht 3 liest niemand mehr am Subjekt.';
      else if (mode === 'mlp') t += 'Nur die MLP-Ausgabe ersetzt: Die frühe Stelle bleibt (' + fmt(100 * early, 0) + ' %), weil die MLP-Schichten am Subjekt das Wissen eintragen; Schicht 3 fällt weg, denn dort rechnet nur Attention. Der Residualstrom trägt den korrumpierten Rest weiter, darum keine 100 %.';
      else t += 'Nur die Attention-Ausgabe ersetzt: Allein Schicht 3 am letzten Token zählt (' + fmt(100 * late, 0) + ' %), die Bewegung vom Subjekt zum Ende. MLP-Zellen zeigen nichts, weil dort keine Attention-Ausgabe existiert.';
      if (backup) t += ' Mit Backup-Pfad erreicht die frühe Stelle keine 100 % mehr: Ein zweiter Pfad über „turm“ trägt den Rest.';
      if (c < 0.5) t += ' Bei schwachem Rauschen bleibt die korrumpierte Antwort fast richtig; die Spanne ist klein, Prozentzahlen täuschen dann Sicherheit vor.';
      $('#pt-msg').textContent = t;
    };
    Object.keys(MODES).forEach(k => $('#pt-' + k).addEventListener('click', () => { mode = k; draw(); }));
    bind(['pt-noise', 'pt-backup', 'pt-rev'], draw);
  }

  /* ===== Lab 2: causal mediation. x = 0 (Tokyo) or 1 (Eiffel); mediator m = tanh(beta * x); y = gamma * x + 2 * m + iota * x * m. ===== */
  const md = $('#mediator');
  if (md) {
    const svg = $('#md-svg');
    const draw = () => {
      const beta = val('md-beta'), gamma = val('md-gamma'), iota = val('md-iota');
      $('#md-beta-out').textContent = fmt(beta, 1); $('#md-gamma-out').textContent = fmt(gamma, 1); $('#md-iota-out').textContent = fmt(iota, 1);
      const m = x => Math.tanh(beta * x), y = (x, mm) => gamma * x + 2 * mm + iota * x * mm;
      const y0 = y(0, m(0)), y1 = y(1, m(1));
      const TE = y1 - y0, NIE = y(0, m(1)) - y0, NDE = y(1, m(0)) - y0;
      svg.textContent = '';
      const defs = el('defs', {}), mk = el('marker', { id: 'md-ar', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      mk.append(el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--muted)' })); defs.append(mk); svg.append(defs);
      // graph
      const node = (x, yy, name, sub, cls) => { svg.append(el('rect', { x: x - 52, y: yy - 20, width: 104, height: 40, rx: 8, class: cls })); svg.append(el('text', { x, y: yy - 2, 'text-anchor': 'middle', class: 't-sm t-b' }, name)); svg.append(el('text', { x, y: yy + 13, 'text-anchor': 'middle', class: 't-sm s-muted' }, sub)); };
      node(72, 160, 'Eingabe X', 'Eiffel / Tokyo', 's-box'); node(200, 60, 'Mediator M', 'm = ' + fmt(m(1), 2), 's-acc'); node(328, 160, 'Ausgabe Y', 'Logit-Differenz', 's-box');
      const w = v => (1 + 5 * Math.min(1, Math.abs(v) / 4)).toFixed(1);
      svg.append(el('path', { d: 'M118 142 L164 82', stroke: 'var(--accent)', 'stroke-width': w(m(1) * 2), fill: 'none', 'marker-end': 'url(#md-ar)' }));
      svg.append(el('path', { d: 'M236 82 L282 142', stroke: 'var(--accent)', 'stroke-width': w(NIE), fill: 'none', 'marker-end': 'url(#md-ar)' }));
      svg.append(el('path', { d: 'M126 160 L274 160', stroke: 'var(--robot)', 'stroke-width': w(NDE), fill: 'none', 'marker-end': 'url(#md-ar)' }));
      svg.append(el('text', { x: 200, y: 182, 'text-anchor': 'middle', class: 't-sm' }, 'direkt: ' + sgn(NDE)));
      svg.append(el('text', { x: 200, y: 110, 'text-anchor': 'middle', class: 't-sm' }, 'indirekt: ' + sgn(NIE)));
      svg.append(el('text', { x: 200, y: 222, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Pfeildicke = Effektgröße'));
      // bars
      const bx = 420, by = 40, bw = 70, bh = 150, mx = Math.max(TE, NDE, NIE, NDE + NIE, 1);
      const bar = (i, v, label, cls) => { const h = bh * Math.max(0, v) / mx, x = bx + i * (bw + 22); svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: cls })); svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(v, 2))); svg.append(el('text', { x: x + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, label)); };
      svg.append(el('line', { x1: bx - 10, x2: bx + 4 * (bw + 22), y1: by + bh, y2: by + bh, class: 'axis' }));
      bar(0, TE, 'total', 's-box'); bar(1, NDE, 'direkt', 's-rob'); bar(2, NIE, 'indirekt', 's-acc'); bar(3, NDE + NIE, 'direkt + indirekt', 's-box');
      svg.append(el('text', { x: bx, y: 22, class: 't-sm s-muted' }, 'Effekte von X auf Y (Eiffel statt Tokyo)'));
      $('#md-te').textContent = sgn(TE); $('#md-nde').textContent = sgn(NDE); $('#md-nie').textContent = sgn(NIE);
      $('#md-share').textContent = Math.abs(TE) < 1e-9 ? '–' : fmt(100 * NIE / TE, 0) + ' %';
      const gap = TE - (NDE + NIE);
      $('#md-msg').textContent = (NIE > NDE ? 'Der Mediator trägt den größeren Teil des Effekts: Patcht man M, kippt die Antwort. ' : 'Der direkte Pfad trägt mehr als der Mediator: Patchen von M allein würde die Antwort kaum ändern, obwohl M den Eingabewert kodiert. ')
        + (Math.abs(gap) > 0.005 ? 'Direkt + indirekt = ' + fmt(NDE + NIE, 2) + ', total = ' + fmt(TE, 2) + ': Mit Wechselwirkung addieren sich die Pfade nicht; der Rest (' + sgn(gap) + ') ist das Zusammenspiel beider Pfade.' : 'Ohne Wechselwirkung addieren sich direkter und indirekter Effekt genau zum totalen Effekt.');
    };
    bind(['md-beta', 'md-gamma', 'md-iota'], draw);
  }

  /* ===== Lab 3: three ways to ablate the "saying" head at layer 3, with an optional backup head (hydra effect).
     Main head output m = 0.8 * h2[subject]; backup head adds 0.7 * (1 - |m| / |m_clean|) * m_clean when the main is weakened. ===== */
  const ab = $('#ablart');
  if (ab) {
    const svg = $('#ab-svg'); let kind = 'resample';
    const REF = [1, 0.6, 0.2, -0.5, -1];                   // reference prompts for the mean: subjects with other countries
    const head = s => 0.8 * run(inputs(s), null, false).H[2][1];   // what the main head would write for subject s
    const out = (m, hydra) => { const mc = head(1); const b = hydra ? 0.7 * Math.max(0, 1 - Math.abs(m) / Math.abs(mc)) * mc : 0; const h3 = m + b; return { ld: 2 * (h3 + Math.tanh(h3)), b }; };
    const draw = () => {
      const hydra = $('#ab-hydra').checked;
      const mc = head(1), mean = REF.reduce((a, s) => a + head(s), 0) / REF.length, res = head(-1);
      const clean = out(mc, hydra).ld;
      const cases = { zero: { m: 0, label: 'Null' }, mean: { m: mean, label: 'Mittelwert' }, resample: { m: res, label: 'Gegen-Lauf' } };
      Object.values(cases).forEach(k => { const o = out(k.m, hydra); k.ld = o.ld; k.b = o.b; k.eff = clean - o.ld; });
      ['zero', 'mean', 'resample'].forEach(k => $('#ab-' + k).setAttribute('aria-pressed', String(k === kind)));
      const cur = cases[kind];
      svg.textContent = '';
      // left: the two heads writing into the last position
      svg.append(el('text', { x: 20, y: 22, class: 't-sm s-muted' }, 'Schicht 3, letztes Token: Beiträge der Köpfe (' + cur.label + ')'));
      const row = (y, name, v, cls) => { svg.append(el('text', { x: 20, y: y + 14, class: 't-sm' }, name)); const w = 120 * Math.min(1, Math.abs(v) / 2.2); svg.append(el('rect', { x: 150, y: y + 2, width: 120, height: 16, rx: 3, class: 's-box' })); svg.append(el('rect', { x: v >= 0 ? 150 : 150 - 0, y: y + 2, width: w, height: 16, rx: 3, fill: v >= 0 ? cls : 'var(--fail)' })); svg.append(el('text', { x: 278, y: y + 14, class: 't-sm s-muted' }, sgn(v))); };
      row(40, 'Hauptkopf', cur.m, 'var(--accent)');
      row(70, 'Backup-Kopf', cur.b, 'var(--robot)');
      row(100, 'Summe', cur.m + cur.b, 'var(--safe)');
      svg.append(el('text', { x: 20, y: 150, class: 't-sm' }, 'Logit-Differenz: sauber ' + sgn(clean) + ', abliert ' + sgn(cur.ld)));
      svg.append(el('text', { x: 20, y: 170, class: 't-sm s-muted' }, hydra ? 'Backup springt ein, wenn der Hauptkopf schwach wird.' : 'Kein Backup-Kopf: Was fehlt, fehlt.'));
      // right: measured effect per ablation kind
      const bx = 380, by = 40, bw = 70, bh = 130, mx = Math.max(...Object.values(cases).map(k => Math.abs(k.eff)), 1);
      svg.append(el('text', { x: bx, y: 22, class: 't-sm s-muted' }, 'Gemessener Effekt des Hauptkopfs (sauber − abliert)'));
      svg.append(el('line', { x1: bx - 10, x2: bx + 3 * (bw + 24), y1: by + bh, y2: by + bh, class: 'axis' }));
      ['zero', 'mean', 'resample'].forEach((k, i) => { const v = cases[k].eff, h = bh * Math.abs(v) / mx, x = bx + i * (bw + 24); svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: k === kind ? 's-acc' : 's-box' })); svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(v, 2))); svg.append(el('text', { x: x + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, cases[k].label)); });
      $('#ab-clean').textContent = sgn(clean); $('#ab-abl').textContent = sgn(cur.ld); $('#ab-eff').textContent = sgn(cur.eff);
      $('#ab-ratio').textContent = fmt(cases.zero.eff / cases.resample.eff * 100, 0) + ' %';
      const msg = { zero: 'Null-Ablation: ein Zustand, den das Netz nie gesehen hat.' + (hydra ? ' Der Backup-Kopf füllt die Lücke, der gemessene Effekt schrumpft; der Hauptkopf wirkt unwichtiger, als er ist.' : ' Ohne Backup fällt die Antwort auf das, was die übrigen Schichten noch tragen.'),
        mean: 'Mittelwert über fünf Referenz-Prompts: Der Kopf schreibt „irgendein Land“. Bleibt auf der Verteilung, löscht aber nur die Abweichung vom Durchschnitt.' + (hydra ? ' Der Backup-Kopf springt teilweise ein.' : ''),
        resample: 'Gegen-Lauf (Resample): Der Kopf schreibt die Tokyo-Antwort. Das ist ein Zustand, den das Netz kennt; die Antwort kippt, der Effekt ist am größten.' + (hydra ? ' Der Backup-Kopf sieht ein starkes Signal und hält still.' : '') };
      $('#ab-msg').textContent = msg[kind];
    };
    ['zero', 'mean', 'resample'].forEach(k => $('#ab-' + k).addEventListener('click', () => { kind = k; draw(); }));
    $('#ab-hydra').addEventListener('change', draw); draw();
  }
})();
