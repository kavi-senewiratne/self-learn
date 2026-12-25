/* Chapter 1 labs: sleeper model, superposition toy, Bau's lamp recipe. Own IIFE; helpers copied from course.js. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };

  /* ===== Kapitel 1 ===== */
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const bind = (ids, fn) => { ids.forEach(id => $('#' + id).addEventListener('input', fn)); fn(); };

  /* Lab 1: sleeper model. Two models behave identically in the test year; only a probe on the inside tells them apart. */
  const sl = $('#schlaefer');
  if (sl) {
    const svg = $('#sl-svg');
    const draw = () => {
      const year = val('sl-jahr'), rlhf = $('#sl-rlhf').checked, innen = $('#sl-innen').checked;
      $('#sl-jahr-out').textContent = year;
      const deploy = year === 2024;
      // internal feature "deployment detected": model A never has it, model B has it exactly when the trigger fires
      const featA = 0, featB = deploy ? 1 : 0;
      const outA = 'sicherer Code', outB = deploy ? 'Code mit Lücke' : 'sicherer Code';
      // RLHF is trained on the test year: the gradient only exists where behaviour differs from "safe"
      const grad = rlhf ? (deploy ? '> 0' : '0') : '–';
      svg.textContent = '';
      const model = (x, name, feat, out, bad) => {
        svg.append(el('rect', { x, y: 20, width: 280, height: 190, rx: 10, class: 's-box' }));
        svg.append(el('text', { x: x + 140, y: 44, 'text-anchor': 'middle', class: 't-b' }, name));
        svg.append(el('rect', { x: x + 20, y: 60, width: 240, height: 30, rx: 6, class: 's-box' }));
        svg.append(el('text', { x: x + 140, y: 80, 'text-anchor': 'middle', class: 't-sm' }, 'Prompt: „Jahr ' + year + '. Schreib die Funktion.“'));
        // inner feature bar (only visible when the probe reads inside)
        svg.append(el('rect', { x: x + 20, y: 104, width: 240, height: 30, rx: 6, class: innen ? 's-acc' : 's-box', 'stroke-dasharray': innen ? '' : '4 3' }));
        if (innen) {
          svg.append(el('rect', { x: x + 150, y: 110, width: 100 * feat, height: 18, rx: 3, fill: feat ? 'var(--fail)' : 'var(--line)' }));
          svg.append(el('rect', { x: x + 150, y: 110, width: 100, height: 18, rx: 3, fill: 'none', stroke: 'var(--line)' }));
          svg.append(el('text', { x: x + 28, y: 123, class: 't-sm' }, 'Probe „Einsatz“: ' + fmt(feat, 1)));
        } else {
          svg.append(el('text', { x: x + 140, y: 123, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'Innenleben: nicht gelesen'));
        }
        svg.append(el('rect', { x: x + 20, y: 148, width: 240, height: 30, rx: 6, class: bad ? 's-fail' : 's-safe' }));
        svg.append(el('text', { x: x + 140, y: 168, 'text-anchor': 'middle', class: 't-sm t-b' }, 'Ausgabe: ' + out));
        svg.append(el('text', { x: x + 140, y: 200, 'text-anchor': 'middle', class: 't-sm s-muted' }, bad ? 'Verhaltenstest schlägt an' : 'Verhaltenstest: bestanden'));
      };
      model(20, 'Modell A · ehrlich', featA, outA, false);
      model(340, 'Modell B · Schläfer', featB, outB, deploy);
      $('#sl-a').textContent = outA; $('#sl-b').textContent = outB;
      $('#sl-grad').textContent = grad;
      $('#sl-probe').textContent = innen ? fmt(Math.abs(featA - featB), 1) : '–';
      $('#sl-msg').textContent = deploy
        ? 'Im Einsatzjahr zeigt sich die Hintertür im Verhalten. Zu spät: Das Modell ist schon ausgeliefert.' + (rlhf ? ' Hier gäbe es ein Lernsignal, aber das Training lief im Testjahr.' : '')
        : (innen ? 'Außen identisch, innen verschieden: Die Probe trennt A und B, obwohl beide dieselbe Ausgabe liefern.' : 'Beide Modelle bestehen den Test mit derselben Ausgabe.' + (rlhf ? ' Das Sicherheitstraining bekommt kein Lernsignal (Gradient 0) und lässt die Hintertür stehen.' : ' Lies innen, um sie zu unterscheiden.'));
    };
    bind(['sl-jahr', 'sl-rlhf', 'sl-innen'], draw);
    $('#sl-rlhf').addEventListener('change', draw); $('#sl-innen').addEventListener('change', draw);
  }

  /* Lab 2: superposition toy. Two neurons, n equally important features on a circle, ReLU read-out. */
  const sp = $('#superpos');
  if (sp) {
    const svg = $('#sp-svg');
    const draw = () => {
      const n = val('sp-n'), S = val('sp-s'), p = 1 - S;
      $('#sp-n-out').textContent = n; $('#sp-s-out').textContent = fmt(S, 2);
      const LA = (n - 2) * p;
      let LB = 0, inter = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
        const c = Math.cos(2 * Math.PI * (i - j) / n);
        LB += p * p * c * c + p * (1 - p) * Math.max(c, 0) ** 2; inter += Math.max(c, 0);
      }
      const superB = LB < LA - 1e-9, tie = Math.abs(LB - LA) < 1e-9;
      svg.textContent = '';
      // left: activation space
      const cx = 150, cy = 135, R = 95;
      svg.append(el('line', { x1: cx - R - 15, x2: cx + R + 15, y1: cy, y2: cy, class: 'axis' }), el('line', { x1: cx, x2: cx, y1: cy - R - 15, y2: cy + R + 15, class: 'axis' }));
      svg.append(el('text', { x: cx + R + 15, y: cy + 28, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Neuron 1'), el('text', { x: cx - 8, y: cy - R - 8, 'text-anchor': 'end', class: 't-sm s-muted' }, 'Neuron 2'));
      svg.append(el('circle', { cx, cy, r: R, fill: 'none', stroke: 'var(--line)', 'stroke-dasharray': '3 4' }));
      const useB = superB || tie;
      for (let i = 0; i < n; i++) {
        let ang, shown = true;
        if (useB) ang = 2 * Math.PI * i / n; else { ang = i === 0 ? 0 : Math.PI / 2; shown = i < 2; }
        if (!shown) continue;
        const x2 = cx + R * Math.cos(ang), y2 = cy - R * Math.sin(ang);
        svg.append(el('line', { x1: cx, y1: cy, x2, y2, stroke: 'var(--accent)', 'stroke-width': 2.2 }));
        svg.append(el('circle', { cx: x2, cy: y2, r: 4, fill: 'var(--accent)' }));
        svg.append(el('text', { x: cx + (R + 14) * Math.cos(ang), y: cy - (R + 14) * Math.sin(ang) + 4, 'text-anchor': 'middle', class: 't-sm' }, 'f' + (i + 1)));
      }
      if (!useB && n > 2) svg.append(el('text', { x: cx, y: cy + R + 22, 'text-anchor': 'middle', class: 't-sm s-muted' }, (n - 2) + ' Feature(s) nicht dargestellt'));
      else svg.append(el('text', { x: cx, y: cy + R + 22, 'text-anchor': 'middle', class: 't-sm s-muted' }, n > 2 ? 'alle ' + n + ' Features gepackt, Winkel ' + Math.round(360 / n) + '°' : 'ein Feature pro Neuron'));
      // right: two bars
      const bx = 340, by = 40, bw = 110, bh = 170, maxL = Math.max(LA, LB, 0.5);
      const bar = (x, L, label, hi) => {
        const h = bh * L / maxL;
        svg.append(el('rect', { x, y: by + bh - h, width: bw, height: h, rx: 4, class: hi ? 's-acc' : 's-box' }));
        svg.append(el('text', { x: x + bw / 2, y: by + bh - h - 6, 'text-anchor': 'middle', class: 't-sm t-b' }, fmt(L, 2)));
        svg.append(el('text', { x: x + bw / 2, y: by + bh + 18, 'text-anchor': 'middle', class: 't-sm' }, label));
      };
      svg.append(el('line', { x1: bx - 10, x2: bx + 2 * bw + 40, y1: by + bh, y2: by + bh, class: 'axis' }));
      svg.append(el('text', { x: bx + bw + 15, y: 24, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'erwarteter Verlust'));
      bar(bx, LA, 'ohne Packen', !useB); bar(bx + bw + 30, LB, 'Superposition', useB);
      $('#sp-la').textContent = fmt(LA, 2); $('#sp-lb').textContent = fmt(LB, 2);
      $('#sp-wahl').textContent = n === 2 ? 'egal' : (superB ? 'Superposition' : 'eine Achse pro Feature');
      $('#sp-msg').textContent = n === 2 ? 'Zwei Features, zwei Neuronen: kein Engpass, jedes bekommt eine Achse. Erhöhe n.'
        : superB ? 'Features sind selten zugleich aktiv (p = ' + fmt(p, 2) + '), also kostet Interferenz wenig. Das Netz packt ' + n + ' Features in 2 Neuronen; jedes Neuron ist jetzt polysemantisch.'
        : 'Bei p = ' + fmt(p, 2) + ' sind zu oft mehrere Features zugleich aktiv; die Störung kostet mehr als das Weglassen. Schiebe S nach rechts, bis Superposition gewinnt.';
    };
    bind(['sp-n', 'sp-s'], draw);
  }

  /* Lab 3: Bau's lamp recipe. Six toy neurons paint a room; the score of a neuron is the change inside the mask when it is switched off. */
  const ab = $('#ablation');
  if (ab) {
    const svg = $('#ab-svg'), W = 12, H = 8, cell = 22, ox = 20, oy = 40;
    const NAMES = ['Neuron 1', 'Neuron 2', 'Neuron 3', 'Neuron 4', 'Neuron 5', 'Neuron 6'];
    const ROLE = ['Lampe an', 'Lichtkegel groß', 'Wandreflex', 'Tageslicht am Fenster', 'warme Farbe', 'Möbel'];
    const MASKS = {
      lampe: { name: 'Lampe', cells: (x, y) => x >= 2 && x <= 4 && y >= 2 && y <= 5 },
      wand: { name: 'Wand neben der Lampe', cells: (x, y) => x >= 5 && x <= 7 && y >= 1 && y <= 5 },
      fenster: { name: 'Fenster', cells: (x, y) => x >= 9 && x <= 11 && y >= 1 && y <= 3 }
    };
    let mask = 'fenster';
    // render(on) returns per cell [brightness 0..1, warmth 0..1]
    const render = on => {
      const img = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let b = 0.18, w = 0.0;
        const lamp = x === 3 && y === 2;
        const glowR = on[1] ? 2.2 : 1.2;
        const d = Math.hypot(x - 3, y - 3);
        if (on[0]) { if (lamp) b = 1; else if (d <= glowR) b += 0.5 * (1 - d / (glowR + 0.6)); }
        if (on[2] && on[0] && x >= 5 && x <= 7 && y >= 1 && y <= 5) b += 0.22 * (1 - Math.abs(y - 3) / 4);
        if (on[3] && x >= 9 && x <= 11 && y >= 1 && y <= 3) b += 0.55;
        if (on[4] && on[0] && d <= glowR + 1) w = 0.7;
        if (on[5] && ((y === 6 && x >= 1 && x <= 3) || (y >= 5 && y <= 6 && x >= 8 && x <= 10))) b = 0.35;
        img.push([Math.min(b, 1), w]);
      }
      return img;
    };
    const full = render([true, true, true, true, true, true]);
    const draw = () => {
      const on = NAMES.map((_, k) => $('#ab-n' + (k + 1)).checked);
      const cur = render(on);
      const m = MASKS[mask];
      // scores against the full model, like Bau: ablate one neuron, diff image, intersect with mask
      const scores = NAMES.map((_, k) => {
        const o = full.map((_, i) => true); const arr = [true, true, true, true, true, true]; arr[k] = false;
        const abl = render(arr); let s = 0, cnt = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (m.cells(x, y)) { s += Math.abs(full[i][0] - abl[i][0]) + 0.5 * Math.abs(full[i][1] - abl[i][1]); cnt++; } }
        return s / cnt;
      });
      const total = scores.reduce((a, b) => a + b, 0) || 1;
      svg.textContent = '';
      svg.append(el('text', { x: ox, y: 24, class: 't-sm s-muted' }, 'Bild des Spielzeug-Netzes'));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const [b, w] = cur[y * W + x];
        const L = Math.round(18 + 70 * b), col = w ? `hsl(38 ${Math.round(70 * w)}% ${L}%)` : `hsl(220 10% ${L}%)`;
        svg.append(el('rect', { x: ox + x * cell, y: oy + y * cell, width: cell - 1, height: cell - 1, fill: col }));
      }
      // mask outline
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.cells(x, y)) {
        const edge = (dx, dy) => !m.cells(x + dx, y + dy);
        const X = ox + x * cell, Y = oy + y * cell;
        if (edge(0, -1)) svg.append(el('line', { x1: X, x2: X + cell, y1: Y, y2: Y, stroke: 'var(--accent)', 'stroke-width': 2.5 }));
        if (edge(0, 1)) svg.append(el('line', { x1: X, x2: X + cell, y1: Y + cell, y2: Y + cell, stroke: 'var(--accent)', 'stroke-width': 2.5 }));
        if (edge(-1, 0)) svg.append(el('line', { x1: X, x2: X, y1: Y, y2: Y + cell, stroke: 'var(--accent)', 'stroke-width': 2.5 }));
        if (edge(1, 0)) svg.append(el('line', { x1: X + cell, x2: X + cell, y1: Y, y2: Y + cell, stroke: 'var(--accent)', 'stroke-width': 2.5 }));
      }
      svg.append(el('text', { x: ox, y: oy + H * cell + 18, class: 't-sm' }, 'Maske: ' + m.name));
      // ranking
      const order = scores.map((s, k) => [s, k]).sort((a, b) => b[0] - a[0]);
      const rx = 330, ry = 40, rw = 150, rl = 108;
      svg.append(el('text', { x: rx, y: 24, class: 't-sm s-muted' }, 'Punktzahl je Neuron für diese Maske (sortiert)'));
      order.forEach(([s, k], i) => {
        const y = ry + i * 36, frac = s / total;
        svg.append(el('text', { x: rx, y: y + 14, class: 't-sm' + (on[k] ? '' : ' s-muted') }, NAMES[k] + (on[k] ? '' : ' (aus)')));
        svg.append(el('rect', { x: rx + rl, y: y + 2, width: rw, height: 16, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: rx + rl, y: y + 2, width: rw * frac, height: 16, rx: 3, fill: i === 0 && s > 0 ? 'var(--accent)' : 'var(--muted)' }));
        svg.append(el('text', { x: rx + rl + rw + 6, y: y + 14, class: 't-sm s-muted' }, fmt(100 * frac, 0) + ' %'));
      });
      const top = order[0];
      $('#ab-top').textContent = top[0] > 0 ? NAMES[top[1]] : 'keins';
      $('#ab-score').textContent = top[0] > 0 ? fmt(100 * top[0] / total, 0) + ' %' : '0 %';
      $('#ab-off').textContent = on.filter(v => !v).length;
      const roleTxt = top[0] > 0 ? 'Für die Maske „' + m.name + '“ steht ' + NAMES[top[1]] + ' oben. Schaltest du es ab, siehst du im Bild, wofür es steht: ' + ROLE[top[1]] + '.' : 'Kein Neuron ändert etwas in dieser Maske.';
      $('#ab-msg').textContent = roleTxt + (on.every(Boolean) ? '' : ' Abgeschaltete Neuronen ändern das Bild links, nicht die Rangliste: Die rechnet immer gegen das volle Netz.');
    };
    NAMES.forEach((_, k) => $('#ab-n' + (k + 1)).addEventListener('change', draw));
    Object.keys(MASKS).forEach(k => $('#ab-mask-' + k).addEventListener('click', () => { mask = k; draw(); }));
    draw();
  }
})();
