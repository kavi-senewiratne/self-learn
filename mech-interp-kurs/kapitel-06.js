/* Chapter 6 labs: (1) steering in a toy 2-D activation space with two concept directions,
   (2) a toy function-vector transplant across layers. Helpers $, el, fmt copied from course.js (course.js stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const sig = x => 1 / (1 + Math.exp(-x));
  const deg = Math.PI / 180;
  const marker = (svg, id, fill) => {
    const d = el('defs', {}); const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
    m.append(el('path', { d: 'M0 0L10 5L0 10z', fill })); d.append(m); svg.append(d);
  };

  /* ---------- Lab 1: steering a 2-D activation space ----------
     Two concepts are WRITTEN along u1 (language, +1 = German) and u2 (tone, +1 = friendly), u2 at angle phi to u1.
     The next layer READS each concept with the dual vector (w1 orthogonal to u2, w2 orthogonal to u1), so that
     reading one concept ignores the other. Steering adds alpha * d(theta) to every activation. */
  const st = $('#steer');
  if (st) {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const gauss = () => { const u = rnd() || 1e-6, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const PTS = []; for (let i = 0; i < 32; i++) PTS.push({ a: i % 2 ? 1 : -1, b: (i >> 1) % 2 ? 1 : -1, n1: 0.28 * gauss(), n2: 0.28 * gauss() });
    const BETA = 2.2;
    const svg = $('#st-svg');
    const draw = () => {
      const alpha = val('st-alpha'), theta = val('st-theta'), phiDeg = val('st-phi'), phi = phiDeg * deg;
      $('#st-alpha-out').textContent = fmt(alpha, 1); $('#st-theta-out').textContent = theta + '°'; $('#st-phi-out').textContent = phiDeg + '°';
      const u1 = [1, 0], u2 = [Math.cos(phi), Math.sin(phi)];
      const w1 = [1, -Math.cos(phi) / Math.sin(phi)], w2 = [0, 1 / Math.sin(phi)];   // dual basis: <u_i, w_j> = delta_ij
      const d = [Math.cos(theta * deg), Math.sin(theta * deg)];
      const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
      const pts = PTS.map(p => {
        const h = [p.a * u1[0] + p.b * u2[0] + p.n1, p.a * u1[1] + p.b * u2[1] + p.n2];
        const hs = [h[0] + alpha * d[0], h[1] + alpha * d[1]];
        return { h, hs, pA: sig(BETA * dot(h, w1)), pB: sig(BETA * dot(h, w2)), qA: sig(BETA * dot(hs, w1)), qB: sig(BETA * dot(hs, w2)) };
      });
      const mean = f => pts.reduce((s, p) => s + f(p), 0) / pts.length;
      const pA = mean(p => p.pA), qA = mean(p => p.qA), pB = mean(p => p.pB), qB = mean(p => p.qB);
      const dA = 100 * (qA - pA), dB = 100 * (qB - pB);
      const normH = mean(p => Math.hypot(p.h[0], p.h[1])), ratio = alpha / normH;
      // probe direction (dual w1) and mean-difference direction (u1) as angles, for the buttons and the readout
      const thProbe = Math.round(Math.atan2(w1[1], w1[0]) / deg);

      svg.textContent = '';
      marker(svg, 'st-m', 'var(--accent)'); marker(svg, 'st-mm', 'var(--muted)');
      const cx = 150, cy = 160, S = 44;
      const X = v => cx + S * v[0], Y = v => cy - S * v[1];
      svg.append(el('text', { x: 20, y: 22, class: 't-sm s-muted' }, 'AKTIVIERUNGSRAUM (2-D)'));
      svg.append(el('line', { x1: 20, x2: 300, y1: cy, y2: cy, class: 'axis' }), el('line', { x1: cx, x2: cx, y1: 36, y2: 290, class: 'axis' }));
      // write directions (dashed) and read directions (dotted)
      const ray = (v, len, cls, dash, mk) => svg.append(el('line', { x1: cx, y1: cy, x2: X([v[0] * len, v[1] * len]), y2: Y([v[0] * len, v[1] * len]), stroke: cls, 'stroke-width': 1.5, 'stroke-dasharray': dash, 'marker-end': mk ? 'url(#st-mm)' : '' }));
      const nu = v => { const n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };
      ray(u1, 2.3, 'var(--muted)', '5 3', true); ray(u2, 2.3, 'var(--muted)', '5 3', true);
      ray(nu(w1), 2.6, 'var(--robot)', '2 3', false); ray(nu(w2), 2.6, 'var(--robot)', '2 3', false);
      svg.append(el('text', { x: X([2.35, 0]) + 2, y: cy - 6, class: 't-sm' }, 'Schreiben: Deutsch'));
      svg.append(el('text', { x: X([u2[0] * 2.3, u2[1] * 2.3]) + 4, y: Y([u2[0] * 2.3, u2[1] * 2.3]), class: 't-sm' }, 'Schreiben: freundlich'));
      const lw1 = nu(w1); svg.append(el('text', { x: X([lw1[0] * 2.6, lw1[1] * 2.6]) + 3, y: Y([lw1[0] * 2.6, lw1[1] * 2.6]) + 14, class: 't-sm', fill: 'var(--robot)' }, 'Lesen: Deutsch'));
      const lw2 = nu(w2); svg.append(el('text', { x: X([lw2[0] * 2.6, lw2[1] * 2.6]) - 104, y: Y([lw2[0] * 2.6, lw2[1] * 2.6]) + 12, class: 't-sm', fill: 'var(--robot)' }, 'Lesen: freundlich'));
      // points before (muted) and after (accent), joined by faint lines
      pts.forEach(p => {
        svg.append(el('line', { x1: X(p.h), y1: Y(p.h), x2: X(p.hs), y2: Y(p.hs), stroke: 'var(--line)', 'stroke-width': 1 }));
        svg.append(el('circle', { cx: X(p.h), cy: Y(p.h), r: 3, fill: 'var(--muted)', opacity: .55 }));
        svg.append(el('circle', { cx: X(p.hs), cy: Y(p.hs), r: 3.5, fill: 'var(--accent)' }));
      });
      // steering vector from the origin
      if (alpha > 0) svg.append(el('line', { x1: cx, y1: cy, x2: X([alpha * d[0], alpha * d[1]]), y2: Y([alpha * d[0], alpha * d[1]]), stroke: 'var(--accent)', 'stroke-width': 2.5, 'marker-end': 'url(#st-m)' }));
      svg.append(el('text', { x: 20, y: 296, class: 't-sm s-muted' }, 'grau: vorher · blau: nach h + α·d'));
      // right: bars
      const bx = 372, bw = 44, by = 60, bh = 166;
      svg.append(el('text', { x: bx, y: 22, class: 't-sm s-muted' }, 'AUSGABE (Mittel über alle Punkte)'));
      const bar = (x, v, lab, cls) => {
        const h = bh * v;
        svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: cls }));
        svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(100 * v, 0) + ' %'));
        svg.append(el('text', { x: x + bw / 2, y: by + bh + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, lab));
      };
      svg.append(el('line', { x1: bx - 10, x2: bx + 250, y1: by + bh, y2: by + bh, class: 'axis' }));
      bar(bx, pA, 'vorher', 's-box'); bar(bx + bw + 8, qA, 'nachher', 's-acc');
      svg.append(el('text', { x: bx + bw + 4, y: by + bh + 34, 'text-anchor': 'middle', class: 't-sm' }, 'P(Deutsch)'));
      svg.append(el('text', { x: bx + bw + 4, y: by + bh + 48, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Ziel'));
      bar(bx + 130, pB, 'vorher', 's-box'); bar(bx + 130 + bw + 8, qB, 'nachher', 's-rob');
      svg.append(el('text', { x: bx + 130 + bw + 4, y: by + bh + 34, 'text-anchor': 'middle', class: 't-sm' }, 'P(freundlich)'));
      svg.append(el('text', { x: bx + 130 + bw + 4, y: by + bh + 48, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Nebenwirkung'));
      svg.append(el('text', { x: bx, y: 294, class: 't-sm s-muted' }, 'Probe-Richtung: ' + thProbe + '°, Mittelwertsdifferenz: 0°'));

      $('#st-ziel').textContent = (dA >= 0 ? '+' : '') + fmt(dA, 1) + ' Pp';
      $('#st-neben').textContent = (dB >= 0 ? '+' : '') + fmt(dB, 1) + ' Pp';
      $('#st-norm').textContent = fmt(ratio, 2);
      let msg;
      if (alpha === 0) msg = 'Stärke 0: nichts bewegt sich. Schiebe α nach rechts.';
      else if (Math.abs(dB) < 2.5 && dA > 5) msg = 'Die Richtung trifft nur die Sprache: P(Deutsch) steigt, P(freundlich) bleibt. Sie steht senkrecht auf der Leserichtung für den Ton.';
      else if (Math.abs(dB) >= 2.5 && Math.abs(dA) > 5) msg = 'Nebenwirkung: Die Richtung hat einen Anteil entlang der Leserichtung „freundlich“ (gepunktet). Bei ' + phiDeg + '° zwischen den Konzepten ist die Probe-Richtung (' + thProbe + '°) genau so ein Fall.';
      else if (Math.abs(dA) <= 5) msg = 'Kaum Zielwirkung: Die Richtung steht fast senkrecht auf der Leserichtung „Deutsch“. Drehe θ in Richtung 0°.';
      else msg = 'Die Sprache kippt ins Englische: Die Richtung zeigt gegen „Deutsch“.';
      if (ratio > 1.5) msg += ' Der Vektor ist ' + fmt(ratio, 1) + '-mal so lang wie eine typische Aktivierung; in echten Modellen wird daraus Kauderwelsch.';
      $('#st-msg').textContent = msg;
    };
    ['st-alpha', 'st-theta', 'st-phi'].forEach(id => $('#' + id).addEventListener('input', draw));
    $('#st-diff').addEventListener('click', () => { $('#st-theta').value = 0; draw(); });
    $('#st-probe').addEventListener('click', () => { const phi = val('st-phi') * deg; $('#st-theta').value = Math.round(Math.atan2(-Math.cos(phi), Math.sin(phi)) / deg); draw(); });
    draw();
  }

  /* ---------- Lab 2: function vector transplant ----------
     A toy stack of L layers. The model solves a task when the task signal at the read-out is strong enough.
     In-context examples build the signal themselves; a function vector injected at layer l contributes
     alpha * keep(l) * decode(l): early layers partly overwrite it, late layers leave no room to process it. */
  const fv = $('#fv');
  if (fv) {
    const L = 16, BASE = 0.03, TOP = 0.95;
    const OWN = { zero: 0, shuffled: 0.15, icl: 1.0 };
    const NAME = { zero: 'Nullschuss (keine Beispiele)', shuffled: 'vertauschte Beispiele', icl: 'echte Beispiele (10)' };
    let ctx = 'zero';
    const keep = l => 0.5 + 0.5 * Math.min(1, (l - 1) / 6);
    const decode = l => 1 - Math.exp(-(L - l) / 3);
    const acc = (own, a, l) => BASE + (TOP - BASE) * sig(8 * (own + a * keep(l) * decode(l) - 0.55));
    const svg = $('#fv-svg');
    const draw = () => {
      const on = $('#fv-on').checked, alpha = val('fv-alpha'), lay = val('fv-layer');
      $('#fv-alpha-out').textContent = fmt(alpha, 1); $('#fv-layer-out').textContent = lay;
      const own = OWN[ctx];
      const a = on ? alpha : 0;
      const cur = acc(own, a, lay), base = acc(own, 0, lay);
      const curve = []; for (let l = 1; l <= L; l++) curve.push(acc(own, on ? alpha : 0, l));
      let best = 1; curve.forEach((v, i) => { if (v > curve[best - 1]) best = i + 1; });
      ['zero', 'shuffled', 'icl'].forEach(k => $('#fv-ctx-' + k).setAttribute('aria-pressed', String(k === ctx)));

      svg.textContent = '';
      marker(svg, 'fv-m', 'var(--robot)'); marker(svg, 'fv-mm', 'var(--muted)');
      // layer stack
      const x0 = 20, bw = 34, gap = 4, y0 = 44, bh = 40;
      svg.append(el('text', { x: x0, y: 22, class: 't-sm s-muted' }, 'SCHICHTEN AN DER LETZTEN POSITION, Kontext: ' + NAME[ctx]));
      for (let l = 1; l <= L; l++) {
        const x = x0 + (l - 1) * (bw + gap);
        svg.append(el('rect', { x, y: y0, width: bw, height: bh, rx: 6, class: on && l === lay ? 's-rob' : (on && l > lay ? 's-acc' : 's-box') }));
        svg.append(el('text', { x: x + bw / 2, y: y0 + 25, 'text-anchor': 'middle', class: 't-sm' }, String(l)));
      }
      svg.append(el('text', { x: x0, y: y0 + bh + 16, class: 't-sm s-muted' }, 'Kontext kommt von links in Schicht 1'));
      svg.append(el('text', { x: x0 + L * (bw + gap) - 4, y: y0 + bh + 16, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Antwort nach Schicht ' + L));
      if (on) {
        const x = x0 + (lay - 1) * (bw + gap) + bw / 2;
        svg.append(el('line', { x1: x, y1: y0 + bh + 62, x2: x, y2: y0 + bh + 4, stroke: 'var(--robot)', 'stroke-width': 2, 'marker-end': 'url(#fv-m)' }));
        svg.append(el('rect', { x: Math.min(Math.max(x - 82, x0), 640 - 184), y: y0 + bh + 64, width: 164, height: 24, rx: 6, class: 's-rob' }));
        svg.append(el('text', { x: Math.min(Math.max(x - 82, x0), 640 - 184) + 82, y: y0 + bh + 80, 'text-anchor': 'middle', class: 't-sm t-b' }, 'Funktionsvektor · α = ' + fmt(alpha, 1)));
      } else {
        svg.append(el('text', { x: 320, y: y0 + bh + 80, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'kein Vektor verpflanzt'));
      }
      // curve: accuracy vs insertion layer
      const px = 60, py = 186, pw = 540, ph = 84;
      svg.append(el('line', { x1: px, x2: px + pw, y1: py + ph, y2: py + ph, class: 'axis' }), el('line', { x1: px, x2: px, y1: py, y2: py + ph, class: 'axis' }));
      svg.append(el('text', { x: px - 8, y: py + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, '100 %'), el('text', { x: px - 8, y: py + ph + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, '0 %'));
      svg.append(el('text', { x: px + pw / 2, y: py + ph + 28, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Trefferquote, wenn der Vektor in dieser Schicht eingefügt wird'));
      const lx = l => px + (l - 1) / (L - 1) * pw, ly = v => py + ph - v * ph;
      svg.append(el('line', { x1: px, x2: px + pw, y1: ly(base), y2: ly(base), stroke: 'var(--muted)', 'stroke-dasharray': '4 3' }));
      svg.append(el('text', { x: px + pw / 2, y: ly(base) + (base > 0.5 ? 14 : -5), 'text-anchor': 'middle', class: 't-sm s-muted' }, 'ohne Vektor: ' + fmt(100 * base, 0) + ' %'));
      if (on) {
        svg.append(el('path', { d: curve.map((v, i) => (i ? 'L' : 'M') + lx(i + 1) + ' ' + ly(v)).join(' '), class: 'traj ok', 'stroke-width': 2, opacity: 1 }));
        curve.forEach((v, i) => svg.append(el('circle', { cx: lx(i + 1), cy: ly(v), r: i + 1 === lay ? 5 : 2.5, fill: i + 1 === lay ? 'var(--robot)' : 'var(--safe)' })));
      }
      for (let l = 1; l <= L; l += 3) svg.append(el('text', { x: lx(l), y: py + ph + 14, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(l)));

      $('#fv-acc').textContent = fmt(100 * cur, 0) + ' %';
      $('#fv-base').textContent = fmt(100 * base, 0) + ' %';
      $('#fv-best').textContent = on ? 'Schicht ' + best : '–';
      let msg;
      if (!on) msg = ctx === 'icl' ? 'Mit echten Beispielen löst das Modell die Aufgabe selbst; der Kontext baut das Aufgabensignal auf.' : ctx === 'shuffled' ? 'Vertauschte Beispiele verraten die Aufgabe nicht: das Modell rät. Schalte den Vektor ein.' : 'Ohne Beispiele kennt das Modell die Aufgabe nicht. Schalte den Vektor ein.';
      else if (ctx === 'icl') msg = 'Hier ändert der Vektor wenig: Das Signal ist schon da (Todd et al.: in ICL-Kontexten schadet der Vektor kaum).';
      else if (lay >= L - 2) msg = 'Zu spät eingefügt: Nach Schicht ' + lay + ' bleiben nur ' + (L - lay) + ' Schichten, um den Vektor in eine Antwort zu übersetzen.';
      else if (lay <= 3) msg = 'Früh eingefügt: Die ersten Schichten überschreiben einen Teil des Vektors. Die Mitte wirkt stärker.';
      else if (cur > 0.6) msg = 'Der verpflanzte Vektor trägt die Aufgabe: ' + fmt(100 * cur, 0) + ' % statt ' + fmt(100 * base, 0) + ' %, ohne ein einziges Beispiel' + (ctx === 'shuffled' ? ' mit richtiger Zuordnung' : '') + '.';
      else msg = 'Der Vektor ist zu schwach für diese Schicht. Mehr α, oder näher an Schicht ' + best + '.';
      $('#fv-msg').textContent = msg;
    };
    ['fv-alpha', 'fv-layer'].forEach(id => $('#' + id).addEventListener('input', draw));
    $('#fv-on').addEventListener('change', draw);
    ['zero', 'shuffled', 'icl'].forEach(k => $('#fv-ctx-' + k).addEventListener('click', () => { ctx = k; draw(); }));
    draw();
  }
})();
