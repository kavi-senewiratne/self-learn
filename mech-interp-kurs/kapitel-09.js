/* Chapter 9 labs: (1) interchange interventions on a toy network for hierarchical equality,
   (2) a DAS-style rotation search for a variable in a 2-D hidden space. Helpers copied from course.js. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  // small seeded RNG (mulberry32): one click = one reproducible sample
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const relu = x => Math.max(0, x);

  /* ---------- Lab 1: interchange intervention, hierarchical equality ---------- */
  const ta = $('#tausch');
  if (ta) {
    const svg = $('#ta-svg');
    const UNITS = { u1: 'u1 = [a = b]', u2: 'u2 = [c = d]', u3: 'u3 = [a = c]', u4: 'u4 = u1 + u2', a: 'Eingabe a' };
    const DATA = { random: 'zufällige Paare', target: 'Ziel L: L verschieden', isolate: 'isoliere L: L verschieden, R gleich' };
    let align = 'u1', data = 'isolate', runs = 0, seed = 1;
    // fixed-weight toy network: layer 1 compares inputs, layer 2 sums, read-out compares u4 with 2*u5
    const forward = (x, patch) => {
      let [a, b, c, d] = x;
      if (patch && patch.unit === 'a') a = patch.val;
      let u1 = relu(1 - Math.abs(a - b)), u2 = relu(1 - Math.abs(c - d)), u3 = relu(1 - Math.abs(a - c));
      if (patch && patch.unit === 'u1') u1 = patch.val;
      if (patch && patch.unit === 'u2') u2 = patch.val;
      if (patch && patch.unit === 'u3') u3 = patch.val;
      let u4 = u1 + u2, u5 = u2;
      if (patch && patch.unit === 'u4') u4 = patch.val;
      const out = relu(1 - Math.abs(u4 - 2 * u5));
      return { a, u1, u2, u3, u4, u5, out };
    };
    const causal = x => { const L = +(x[0] === x[1]), R = +(x[2] === x[3]); return { L, R, out: +(L === R) }; };
    // sample one input with prescribed equality flags (null = free)
    const sample = (r, k, eqL, eqR) => {
      const pair = eq => { const p = 1 + Math.floor(r() * k); if (eq === null) return [p, 1 + Math.floor(r() * k)]; if (eq) return [p, p]; let q = 1 + Math.floor(r() * (k - 1)); if (q >= p) q++; return [p, q]; };
      const [a, b] = pair(eqL), [c, d] = pair(eqR); return [a, b, c, d];
    };
    const samplePair = (r, k) => {
      if (data === 'random') return [sample(r, k, null, null), sample(r, k, null, null)];
      const Lb = r() < 0.5, Rb = r() < 0.5;
      if (data === 'target') return [sample(r, k, Lb, Rb), sample(r, k, !Lb, r() < 0.5)];
      return [sample(r, k, Lb, Rb), sample(r, k, !Lb, Rb)];
    };
    const draw = () => {
      const k = val('ta-k'); $('#ta-k-out').textContent = k;
      const r = rng(seed), N = 100; let hits = 0, last = null;
      for (let i = 0; i < N; i++) {
        const [base, src] = samplePair(r, k);
        const s = forward(src), patched = forward(base, { unit: align, val: s[align] });
        const pred = +(causal(src).L === causal(base).R);
        const ok = patched.out === pred; if (ok) hits++;
        last = { base, src, s, patched, pred, ok, b: forward(base) };
      }
      const iia = hits / N;
      svg.textContent = '';
      svg.append(el('defs', {}));
      const mk = el('marker', { id: 'ta-m', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }); mk.append(el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--accent)' })); svg.firstChild.append(mk);
      const mg = el('marker', { id: 'ta-mg', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }); mg.append(el('path', { d: 'M0 0L10 5L0 10z', class: 's-muted' })); svg.firstChild.append(mg);
      const box = (x, y, w, h, cls, t1, t2) => { svg.append(el('rect', { x, y, width: w, height: h, rx: 6, class: cls })); svg.append(el('text', { x: x + w / 2, y: y + (t2 ? 13 : h / 2 + 4), 'text-anchor': 'middle', class: 't-sm t-b' }, t1)); if (t2) svg.append(el('text', { x: x + w / 2, y: y + 26, 'text-anchor': 'middle', class: 't-sm' }, t2)); };
      const line = (x1, y1, x2, y2, m) => svg.append(el('path', { d: `M${x1} ${y1} L${x2} ${y2}`, class: 's-line', 'marker-end': m ? 'url(#ta-mg)' : '' }));
      const cb = causal(last.base), cs = causal(last.src);
      // left: causal model with base values and the swapped L
      svg.append(el('text', { x: 20, y: 20, class: 't-sm s-muted' }, 'Kausalmodell (Hypothese), Basis-Werte'));
      box(85, 34, 120, 32, 's-box', 'Out = [L = R]', 'Vorhersage ' + last.pred);
      box(20, 110, 110, 32, 's-acc', 'L = [a = b]', 'getauscht: ' + cs.L);
      box(160, 110, 110, 32, 's-box', 'R = [c = d]', 'Basis: ' + cb.R);
      ['a', 'b', 'c', 'd'].forEach((n, i) => box(22 + i * 62, 190, 50, 28, 's-box', n + ' = ' + last.base[i]));
      line(47, 188, 65, 144, 1); line(109, 188, 85, 144, 1); line(171, 188, 195, 144, 1); line(233, 188, 215, 144, 1);
      line(75, 108, 125, 68, 1); line(215, 108, 165, 68, 1);
      // right: toy network with units, chosen unit highlighted
      svg.append(el('text', { x: 340, y: 20, class: 't-sm s-muted' }, 'Spielzeug-Netz, Basis-Lauf mit Tausch'));
      const unitBox = (id, x, y, w, label, v) => box(x, y, w, 32, id === align ? 's-acc' : 's-box', label, (id === align ? 'aus Quelle: ' : '') + fmt(v, 0));
      box(430, 34, 120, 32, last.ok ? 's-safe' : 's-fail', 'Ausgabe ' + fmt(last.patched.out, 0), last.ok ? 'stimmt' : 'weicht ab');
      unitBox('u4', 370, 80, 100, 'u4 = u1 + u2', last.patched.u4); box(500, 80, 100, 32, 's-box', 'u5 = u2', fmt(last.patched.u5, 0));
      unitBox('u1', 340, 134, 92, 'u1 = [a = b]', last.patched.u1); unitBox('u2', 442, 134, 92, 'u2 = [c = d]', last.patched.u2); unitBox('u3', 544, 134, 92, 'u3 = [a = c]', last.patched.u3);
      ['a', 'b', 'c', 'd'].forEach((n, i) => { const v = n === 'a' ? last.patched.a : last.base[i]; box(352 + i * 72, 190, 56, 28, n === 'a' && align === 'a' ? 's-acc' : 's-box', n + ' = ' + v); });
      line(380, 188, 372, 168, 1); line(452, 188, 400, 168, 1); line(380, 188, 470, 168, 1); line(524, 188, 500, 168, 1); line(596, 188, 580, 168, 1); line(524, 188, 596, 168, 1);
      line(386, 132, 410, 114, 1); line(488, 132, 430, 114, 1); line(488, 132, 550, 114, 1);
      line(420, 78, 480, 68, 1); line(550, 78, 500, 68, 1);
      // tau arrow from chosen unit to L
      const anchors = { u1: [340, 150], u2: [442, 150], u3: [544, 150], u4: [370, 96], a: [352, 204] };
      const [ux, uy] = anchors[align];
      svg.append(el('path', { d: `M${ux} ${uy} C ${ux - 60} ${uy}, 320 126, 272 126`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.5, 'stroke-dasharray': '5 3', 'marker-end': 'url(#ta-m)' }));
      svg.append(el('text', { x: 300, y: 112, 'text-anchor': 'middle', class: 't-sm t-b', fill: 'var(--accent)' }, 'τ'));
      // last pair and IIA bar
      svg.append(el('text', { x: 20, y: 244, class: 't-sm s-muted' }, 'letztes Paar: Basis ' + last.base.join(' ') + ' · Quelle ' + last.src.join(' ') + ' · Modell sagt ' + last.pred + ' · Netz liefert ' + fmt(last.patched.out, 0)));
      svg.append(el('rect', { x: 20, y: 262, width: 500, height: 18, rx: 4, class: 's-box' }));
      svg.append(el('rect', { x: 20, y: 262, width: 500 * iia, height: 18, rx: 4, fill: iia >= 0.99 ? 'var(--safe)' : iia >= 0.75 ? 'var(--warn)' : 'var(--fail)' }));
      svg.append(el('text', { x: 530, y: 276, class: 't-sm t-b' }, 'IIA ' + fmt(100 * iia, 0) + ' %'));
      $('#ta-iia').textContent = fmt(100 * iia, 0) + ' %'; $('#ta-hits').textContent = hits + ' von ' + N; $('#ta-runs').textContent = String(runs); $('#ta-align').textContent = UNITS[align];
      const msg = align === 'u1' ? 'u1 trägt L: Jeder Tausch endet, wie das Kausalmodell vorhersagt. Die Abbildung τ ist auf diesen Paaren treu.'
        : align === 'u3' ? 'u3 hängt an nichts, was die Ausgabe braucht. Der Tausch ändert nichts; Treffer gibt es nur, wenn die Vorhersage zufällig gleich der Basis-Ausgabe ist.'
        : align === 'u2' ? 'u2 trägt R, nicht L. Der Tausch verschiebt die falsche Variable; bei „isoliere L“ fällt die Trefferquote auf null.'
        : align === 'u4' ? 'u4 mischt L und R. Der Tausch stimmt genau dann, wenn R in Basis und Quelle gleich ist; „isoliere L“ versteckt das, „Ziel L“ deckt es auf.'
        : 'Die Eingabe a ist zu früh: Sie ändert L nur, wenn sie zufällig zu b passt. Die Variable L lebt erst in u1.';
      $('#ta-msg').textContent = msg + ' Datensatz: ' + DATA[data] + '.' + (data === 'random' && align !== 'u1' ? ' Zufällige Paare lassen die falsche Abbildung gut aussehen: Oft ändert der Tausch gar nichts.' : '');
    };
    Object.keys(UNITS).forEach(u => $('#ta-al-' + u).addEventListener('click', () => { align = u; runs++; seed++; draw(); }));
    Object.keys(DATA).forEach(d => $('#ta-ds-' + d).addEventListener('click', () => { data = d; runs++; seed++; draw(); }));
    $('#ta-run').addEventListener('click', () => { runs++; seed++; draw(); });
    $('#ta-k').addEventListener('input', draw);
    draw();
  }

  /* ---------- Lab 2: DAS rotation in a 2-D hidden space ---------- */
  const ro = $('#rotation');
  if (ro) {
    const svg = $('#ro-svg'); let seed = 7, N = 160;
    const deg = Math.PI / 180;
    const gauss = r => { const u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const draw = () => {
      const phi = val('ro-phi'), sig = val('ro-sig'), skew = $('#ro-skew').checked, thL = skew ? 52 : 0, thR = thL + 90;
      $('#ro-phi-out').textContent = phi + '°'; $('#ro-sig-out').textContent = fmt(sig, 2);
      const eL = [Math.cos(thL * deg), Math.sin(thL * deg)], eR = [Math.cos(thR * deg), Math.sin(thR * deg)];
      const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
      // sample hidden vectors: h = L*eL + R*eR + noise; the rest of the net decodes L, R by projection
      const r = rng(seed), pts = [];
      for (let i = 0; i < 2 * N; i++) { const L = r() < 0.5 ? 1 : 0, R = r() < 0.5 ? 1 : 0; pts.push({ L, R, h: [L * eL[0] + R * eR[0] + sig * gauss(r), L * eL[1] + R * eR[1] + sig * gauss(r)] }); }
      const decode = h => { const L = +(dot(h, eL) > 0.5), R = +(dot(h, eR) > 0.5); return +(L === R); };
      const iiaAt = ang => {
        const e = [Math.cos(ang * deg), Math.sin(ang * deg)]; let hits = 0;
        for (let i = 0; i < N; i++) {
          const b = pts[i], s = pts[N + i], t = dot(s.h, e) - dot(b.h, e);
          const hp = [b.h[0] + t * e[0], b.h[1] + t * e[1]];
          if (decode(hp) === +(s.L === b.R)) hits++;
        }
        return hits / N;
      };
      const curve = []; let best = 0;
      for (let a = 0; a < 180; a++) { curve.push(iiaAt(a)); if (curve[a] > curve[best]) best = a; }
      const cur = curve[phi];
      svg.textContent = '';
      // left: hidden space
      const cx = 160, cy = 162, S = 62;
      svg.append(el('text', { x: 20, y: 20, class: 't-sm s-muted' }, 'Aktivierungsraum (2 Neuronen)'));
      svg.append(el('line', { x1: cx - 125, x2: cx + 125, y1: cy, y2: cy, class: 'axis' }), el('line', { x1: cx, x2: cx, y1: cy - 124, y2: cy + 100, class: 'axis' }));
      svg.append(el('text', { x: cx + 125, y: cy + 14, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Neuron 1'), el('text', { x: cx + 6, y: cy - 112, class: 't-sm s-muted' }, 'Neuron 2'));
      const P = h => [cx + S * h[0], cy - S * h[1]];
      pts.forEach(p => { const [x, y] = P(p.h); svg.append(el('circle', { cx: x, cy: y, r: p.R ? 4 : 2.5, fill: p.L ? 'var(--accent)' : 'var(--muted)', 'fill-opacity': .7 })); });
      const ray = (ang, len, attrs) => { const e = [Math.cos(ang * deg), Math.sin(ang * deg)]; svg.append(el('line', Object.assign({ x1: cx - len * e[0], y1: cy + len * e[1], x2: cx + len * e[0], y2: cy - len * e[1] }, attrs))); };
      ray(thL, 120, { stroke: 'var(--safe)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
      ray(phi, 120, { stroke: 'var(--accent)', 'stroke-width': 2.5 });
      svg.append(el('text', { x: 20, y: 282, class: 't-sm' }, 'Achse φ = ' + phi + '° (gewählt), gestrichelt: wahre L-Richtung ' + thL + '°'));
      svg.append(el('text', { x: 20, y: 298, class: 't-sm s-muted' }, 'Punkt: hell L = 0, Akzent L = 1; klein R = 0, groß R = 1'));
      // right: IIA over angle
      const gx = 340, gy = 40, gw = 280, gh = 200;
      svg.append(el('text', { x: gx, y: 20, class: 't-sm s-muted' }, 'IIA über dem Winkel φ'));
      svg.append(el('rect', { x: gx, y: gy, width: gw, height: gh, class: 's-box' }));
      [0, 0.5, 1].forEach(v => { const y = gy + gh - v * gh; svg.append(el('line', { x1: gx, x2: gx + gw, y1: y, y2: y, class: 'axis' })); svg.append(el('text', { x: gx - 4, y: y + 4, 'text-anchor': 'end', class: 't-sm s-muted' }, fmt(100 * v, 0))); });
      [0, 45, 90, 135, 180].forEach(a => svg.append(el('text', { x: gx + gw * a / 180, y: gy + gh + 16, 'text-anchor': 'middle', class: 't-sm s-muted' }, a + '°')));
      svg.append(el('path', { d: curve.map((v, a) => (a ? 'L' : 'M') + (gx + gw * a / 179) + ' ' + (gy + gh - v * gh)).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
      const bx = gx + gw * best / 179; svg.append(el('line', { x1: bx, x2: bx, y1: gy, y2: gy + gh, stroke: 'var(--safe)', 'stroke-dasharray': '5 4' }));
      const px = gx + gw * phi / 179; svg.append(el('circle', { cx: px, cy: gy + gh - cur * gh, r: 5, fill: 'var(--accent)' }));
      svg.append(el('text', { x: gx + gw / 2, y: 282, 'text-anchor': 'middle', class: 't-sm' }, 'bester Winkel ' + best + '° mit IIA ' + fmt(100 * curve[best], 0) + ' %'));
      $('#ro-iia').textContent = fmt(100 * cur, 0) + ' %'; $('#ro-best').textContent = best + '°'; $('#ro-max').textContent = fmt(100 * curve[best], 0) + ' %'; $('#ro-truth').textContent = thL + '°';
      const near = cur >= curve[best] - 0.02;
      $('#ro-msg').textContent = (near ? 'Die Achse liegt im Plateau um die L-Richtung: Ein Tausch entlang φ überträgt L und lässt R stehen; die Schwelle der Dekodierung verzeiht einige Grad.'
        : Math.abs(((phi - thR) % 180 + 180) % 180) <= 4 ? 'Die Achse liegt auf R statt L: Der Tausch verschiebt die falsche Variable, IIA fällt auf etwa die Hälfte.'
        : 'Schräge Achse: Der Tausch überträgt ein Stück L und ein Stück R zugleich. Nur die richtige Richtung erreicht die volle Trefferquote.')
        + (skew ? ' Beide Neuronen sind polysemantisch; auf den Achsen (0°, 90°) findet man L nicht.' : ' Ohne Schräglage liegt L auf Neuron 1: Hier reicht eine Abbildung auf ein einzelnes Neuron.')
        + (sig >= 0.3 ? ' Bei diesem Rauschen kippt die Dekodierung manchmal; auch der beste Winkel bleibt unter 100 %.' : '');
    };
    ['ro-phi', 'ro-sig'].forEach(id => $('#' + id).addEventListener('input', draw));
    $('#ro-skew').addEventListener('change', draw);
    $('#ro-das').addEventListener('click', () => {
      seed++; draw();
      $('#ro-phi').value = $('#ro-best').textContent.replace('°', ''); draw();
    });
    draw();
  }
})();
