/* Chapter 8 labs: (a) toy induction circuit with two attention heads, (b) circuit ablation on a toy IOI graph.
   Helpers copied from course.js (course.js itself stays untouched). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const fmt = (x, d) => (+x).toFixed(d).replace('.', ',');
  const val = id => +$('#' + id).value;
  const softmax = xs => { const m = Math.max(...xs); const e = xs.map(x => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); };
  const arrow = (svg, id, color) => {
    const defs = el('defs', {});
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
    m.append(el('path', { d: 'M0 0L10 5L0 10z', fill: color })); defs.append(m); svg.append(defs);
  };

  /* ---------- Lab a: induction circuit. Head 1 (previous token) writes "token before me" into each position,
     head 2 (induction) at the query position looks for keys whose previous token equals the query token and copies
     the token stored there (OV circuit = copying). Vocabulary of five letters, one-hot embeddings. ---------- */
  const ind = $('#induktion');
  if (ind) {
    const svg = $('#in-svg');
    const VOC = ['A', 'B', 'C', 'D', 'E'];
    const BASE = ['A', 'B', 'C', 'D', 'E', 'B', 'A', 'C', 'D', 'E'];
    const onehot = t => VOC.map(v => v === t ? 1 : 0);
    const draw = () => {
      const n = val('in-n'), beta = val('in-beta'), k1 = $('#in-k1').checked, k2 = $('#in-k2').checked;
      $('#in-n-out').textContent = n; $('#in-beta-out').textContent = fmt(beta, 1);
      const toks = BASE.slice(0, n).concat([BASE[0]]);          // context, then the query token A again
      const N = toks.length;                                     // query sits at position N-1
      // head 1: at every position j attend over i <= j, score beta if i == j-1
      const a1 = [], h1 = [];
      for (let j = 0; j < N; j++) {
        const sc = []; for (let i = 0; i <= j; i++) sc.push(i === j - 1 ? beta : 0);
        const a = softmax(sc); a1.push(a);
        const out = VOC.map(() => 0);
        if (k1 && j > 0) for (let i = 0; i <= j; i++) { const o = onehot(toks[i]); for (let v = 0; v < 5; v++) out[v] += a[i] * o[v]; }   // position 0 has no predecessor: empty key
        h1.push(out);
      }
      // head 2: query = token at the last position, key_j = head-1 output at j (the shifted token), OV copies token j
      const q = onehot(toks[N - 1]);
      const sc2 = h1.map(key => beta * key.reduce((s, x, v) => s + x * q[v], 0));
      const a2 = softmax(sc2);
      const out2 = VOC.map(() => 0);
      if (k2) for (let j = 0; j < N; j++) { const o = onehot(toks[j]); for (let v = 0; v < 5; v++) out2[v] += a2[j] * o[v]; }
      const P = softmax(out2.map(x => 6 * x));
      const target = BASE[1];                                    // the token that followed A the first time
      // --- drawing ---
      svg.textContent = '';
      arrow(svg, 'in-m1', 'var(--muted)');
      const bw = 40, gap = 8, x0 = 32, ty = 140, th = 30;
      const cx = i => x0 + i * (bw + gap) + bw / 2;
      svg.append(el('text', { x: x0, y: 22, class: 't-sm s-muted' }, 'Kopf 1 (Schicht 1): schaut auf das vorige Token · β = ' + fmt(beta, 1) + (k1 ? '' : ' · abgeschaltet')));
      svg.append(el('text', { x: x0, y: 236, class: 't-sm s-muted' }, 'Kopf 2 (Schicht 2): sucht Schlüssel „voriges Token = A“ und kopiert' + (k2 ? '' : ' · abgeschaltet')));
      // head 1 arcs above the tokens (only weights above 0.08)
      if (k1) for (let j = 1; j < N; j++) for (let i = 0; i < j; i++) if (a1[j][i] > 0.08) {
        const d = j - i, xa = cx(j), xb = cx(i), ym = ty - 14 - 10 * d;
        svg.append(el('path', { d: `M${xa} ${ty - 2} Q${(xa + xb) / 2} ${ym} ${xb} ${ty - 2}`, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.5, opacity: 0.25 + 0.75 * a1[j][i], 'marker-end': 'url(#in-m1)' }));
      }
      // tokens
      for (let i = 0; i < N; i++) {
        const last = i === N - 1;
        svg.append(el('rect', { x: cx(i) - bw / 2, y: ty, width: bw, height: th, rx: 6, class: last ? 's-acc' : 's-box' }));
        svg.append(el('text', { x: cx(i), y: ty + 20, 'text-anchor': 'middle', class: 't-sm t-b' }, toks[i]));
        svg.append(el('text', { x: cx(i), y: ty + th + 14, 'text-anchor': 'middle', class: 't-sm s-muted' }, String(i)));
      }
      // prediction box
      svg.append(el('rect', { x: cx(N) - bw / 2, y: ty, width: bw, height: th, rx: 6, class: 's-box', 'stroke-dasharray': '4 3' }));
      svg.append(el('text', { x: cx(N), y: ty + 20, 'text-anchor': 'middle', class: 't-sm t-b' }, '?'));
      // head 2 arcs below the tokens, from the query position to every position (weights above 0.04)
      if (k2) for (let j = 0; j < N - 1; j++) if (a2[j] > 0.04) {
        const d = N - 1 - j, xa = cx(N - 1), xb = cx(j), ym = ty + th + 18 + 8 * d;
        svg.append(el('path', { d: `M${xa} ${ty + th + 2} Q${(xa + xb) / 2} ${ym} ${xb} ${ty + th + 2}`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, opacity: 0.2 + 0.8 * a2[j], 'marker-end': 'url(#in-m1)' }));
      }
      // probability bars (bottom right)
      const bx = 330, by0 = 300, bh = 38, bwid = 44;
      svg.append(el('text', { x: bx, y: 256, class: 't-sm s-muted' }, 'Vorhersage für „?“'));
      svg.append(el('line', { x1: bx - 6, x2: bx + 5 * (bwid + 14), y1: by0, y2: by0, class: 'axis' }));
      P.forEach((p, v) => {
        const x = bx + v * (bwid + 14), h = bh * p;
        svg.append(el('rect', { x, y: by0 - h, width: bwid, height: h, rx: 3, fill: VOC[v] === target ? 'var(--accent)' : 'var(--muted)' }));
        svg.append(el('text', { x: x + bwid / 2, y: by0 + 13, 'text-anchor': 'middle', class: 't-sm' }, VOC[v] + ' ' + fmt(100 * p, 0) + ' %'));
      });
      // readout
      let best = 0; for (let j = 0; j < N; j++) if (a2[j] > a2[best]) best = j;
      const pred = VOC[P.indexOf(Math.max(...P))];
      const flat = Math.max(...a2) - Math.min(...a2) < 0.05;
      $('#in-pb').textContent = fmt(100 * P[VOC.indexOf(target)], 0) + ' %';
      $('#in-pos').textContent = k2 ? (flat ? 'überall gleich' : 'Position ' + best + ' (' + toks[best] + ')') : '–';
      $('#in-pred').textContent = pred + (P[VOC.indexOf(pred)] < 0.3 ? ' (unsicher)' : '');
      const secondA = toks.slice(0, N - 1).lastIndexOf('A') > 0;
      let msg;
      if (!k2) msg = 'Ohne Kopf 2 kopiert niemand aus dem Kontext: Die Vorhersage bleibt gleichverteilt, egal was vorne steht.';
      else if (!k1) msg = 'Ohne Kopf 1 tragen die Schlüssel kein „voriges Token“. Kopf 2 findet nichts zum Abgleichen und verteilt seine Aufmerksamkeit über alle Positionen: Kopieren ohne Ziel.';
      else if (beta < 1.5) msg = 'Beide Köpfe sind an, aber unscharf: Die Aufmerksamkeit verschmiert über viele Positionen, und ' + target + ' gewinnt nur knapp. Schärfe hoch: Der Schaltkreis rastet ein.';
      else if (secondA) msg = 'A kommt im Kontext zweimal vor. Kopf 2 sieht beide Stellen und mischt, was danach kam (B und C). Genau das macht ein echter Induction Head: Er mittelt über alle passenden Vorkommen.';
      else msg = 'Kopf 1 schreibt an jede Position „vor mir stand …“, Kopf 2 sucht die Position, vor der A stand, und kopiert das Token dort: ' + target + '. Zwei einfache Köpfe, ein Algorithmus.';
      $('#in-msg').textContent = msg;
    };
    ['in-n', 'in-beta'].forEach(id => $('#' + id).addEventListener('input', draw));
    ['in-k1', 'in-k2'].forEach(id => $('#' + id).addEventListener('change', draw));
    draw();
  }

  /* ---------- Lab b: circuit ablation. Eight toy components of GPT-2 small on the IOI task, mean-ablated when unchecked.
     F(set) = logit difference IO minus S computed by a small hand-written model of the Wang et al. (2023) circuit. ---------- */
  const io = $('#schaltkreis');
  if (io) {
    const svg = $('#io-svg');
    const NODES = [
      { id: 'pt', name: 'Previous Token', x: 80, y: 60 }, { id: 'dt', name: 'Duplicate Token', x: 80, y: 150 },
      { id: 'ind', name: 'Induction', x: 210, y: 60 }, { id: 'si', name: 'S-Inhibition', x: 340, y: 110 },
      { id: 'nm', name: 'Name Mover', x: 470, y: 50 }, { id: 'bnm', name: 'Backup Name Mover', x: 470, y: 120 },
      { id: 'nnm', name: 'Neg. Name Mover', x: 470, y: 190 }, { id: 'rest', name: 'Rest des Netzes', x: 340, y: 232 }
    ];
    const EDGES = [['pt', 'ind'], ['dt', 'si'], ['ind', 'si'], ['si', 'nm'], ['si', 'bnm'], ['nm', 'L'], ['bnm', 'L'], ['nnm', 'L'], ['rest', 'L']];
    const LOG = { x: 600, y: 120 };
    const F = on => {   // logit difference of the model with exactly the components in `on` active
      const indSig = on.ind && on.pt ? 1 : 0, dup = on.dt ? 1 : 0;
      const si = on.si ? Math.min(1, 0.6 * dup + 0.6 * indSig) : 0;
      let f = 0;
      if (on.nm) f += 0.4 + 2.8 * si;
      if (on.bnm) f += on.nm ? 0.2 : 0.3 + 2.0 * si;
      if (on.nnm) f -= 0.6;
      if (on.rest) f += 0.4;
      return f;
    };
    const ALL = {}; NODES.forEach(nd => ALL[nd.id] = true);
    const FM = F(ALL);
    const state = () => { const s = {}; NODES.forEach(nd => s[nd.id] = $('#io-' + nd.id).checked); return s; };
    const without = (s, k) => { const t = Object.assign({}, s); t[k] = false; return t; };
    const draw = () => {
      const on = state(), C = NODES.filter(nd => on[nd.id]);
      const FC = F(on), treue = FM > 0 ? FC / FM : 0;
      // completeness: largest gap between circuit and model when the same component is removed from both (Wang et al.)
      let incomp = 0, incNode = null;
      C.forEach(nd => { const g = Math.abs(F(without(on, nd.id)) - F(without(ALL, nd.id))); if (g > incomp) { incomp = g; incNode = nd; } });
      const voll = C.length ? Math.max(0, 1 - incomp / FM) : 0;
      // minimality: smallest own contribution of a circuit member
      let minC = Infinity, minNode = null;
      C.forEach(nd => { const c = FC - F(without(on, nd.id)); if (c < minC) { minC = c; minNode = nd; } });
      const minimal = C.length ? Math.max(0, Math.min(1, minC / FM)) : 0;
      svg.textContent = '';
      arrow(svg, 'io-m1', 'var(--muted)'); arrow(svg, 'io-m2', 'var(--accent)');
      const pos = id => id === 'L' ? LOG : NODES.find(nd => nd.id === id);
      const W = 118, H = 36;
      EDGES.forEach(([a, b]) => {
        const pa = pos(a), pb = pos(b), live = on[a] && (b === 'L' || on[b]);
        const x1 = pa.x + (a === 'L' ? 0 : W / 2), x2 = pb.x - (b === 'L' ? 35 : W / 2);
        const d = a === 'rest' ? `M${x1} ${pa.y} C${x1 + 100} ${pa.y} ${pb.x} ${pa.y - 20} ${pb.x} ${pb.y + 20}` : `M${x1} ${pa.y} C${x1 + 40} ${pa.y} ${x2 - 40} ${pb.y} ${x2 - 2} ${pb.y}`;   // the rest enters the logits from below
        svg.append(el('path', { d, fill: 'none', stroke: live ? 'var(--accent)' : 'var(--line)', 'stroke-width': live ? 2 : 1.2, 'stroke-dasharray': live ? '' : '4 3', 'marker-end': live ? 'url(#io-m2)' : 'url(#io-m1)' }));
      });
      NODES.forEach(nd => {
        svg.append(el('rect', { x: nd.x - W / 2, y: nd.y - H / 2, width: W, height: H, rx: 7, class: on[nd.id] ? 's-acc' : 's-box', opacity: on[nd.id] ? 1 : 0.55 }));
        svg.append(el('text', { x: nd.x, y: nd.y + 4, 'text-anchor': 'middle', class: 't-sm' + (on[nd.id] ? ' t-b' : ' s-muted') }, nd.name));
      });
      svg.append(el('rect', { x: LOG.x - 35, y: LOG.y - 18, width: 70, height: 36, rx: 7, class: 's-box' }));
      svg.append(el('text', { x: LOG.x, y: LOG.y + 4, 'text-anchor': 'middle', class: 't-sm t-b' }, 'Logits'));
      svg.append(el('text', { x: LOG.x, y: LOG.y - 26, 'text-anchor': 'middle', class: 't-sm s-muted' }, 'F(C) = ' + fmt(FC, 2)));
      // three bars
      const bars = [['Treue F(C)/F(M)', treue], ['Vollständigkeit', voll], ['Minimalität', minimal]];
      const bx = 150, bwid = 330, by = 276;
      bars.forEach(([name, v], i) => {
        const y = by + i * 26;
        svg.append(el('text', { x: bx - 8, y: y + 12, 'text-anchor': 'end', class: 't-sm' }, name));
        svg.append(el('rect', { x: bx, y, width: bwid, height: 16, rx: 3, class: 's-box' }));
        svg.append(el('rect', { x: bx, y, width: bwid * Math.max(0, Math.min(1, v)), height: 16, rx: 3, fill: i === 0 ? 'var(--accent)' : 'var(--muted)' }));
        svg.append(el('text', { x: bx + bwid + 8, y: y + 12, class: 't-sm s-muted' }, fmt(100 * v, 0) + ' %'));
      });
      $('#io-fc').textContent = fmt(FC, 2) + ' von ' + fmt(FM, 2);
      $('#io-treue').textContent = fmt(100 * treue, 0) + ' %';
      $('#io-schwach').textContent = minNode ? minNode.name + ' (' + (minC >= 0 ? '+' : '−') + fmt(Math.abs(minC), 2) + ')' : '–';
      let msg;
      if (!C.length) msg = 'Alles abgeschaltet: Der Logit-Unterschied ist null. Schalte Knoten an und beobachte, welche Teilmenge die Leistung zurückbringt.';
      else if (C.length === NODES.length) msg = 'Das volle Modell: Treue 100 % per Definition. Der Negative Name Mover senkt den Unterschied um 0,60; ohne ihn wäre F größer, aber das Modell wäre überconfident. Nimm Knoten heraus, bis nur der Schaltkreis bleibt.';
      else if (!on.nm && on.bnm && on.si) msg = 'Name Mover aus, Backup springt ein: Die Treue fällt weniger, als man erwartet. Wang et al. nennen das den Backup-Mechanismus; für Vollständigkeit ist er das größte Problem, weil der Schaltkreis ohne Backup-Köpfe dann vom Modell abweicht.';
      else if (!on.si && (on.nm || on.bnm)) msg = 'Ohne S-Inhibition wissen die Name Mover nicht, welchen Namen sie meiden sollen, und kopieren beide fast gleich: Die Treue bricht ein, obwohl die Name Mover an sind. Der Schaltkreis braucht die Kette, nicht nur die Endköpfe.';
      else if (on.ind && !on.pt) msg = 'Der Induction Head ohne Previous-Token-Head ist blind (K-Komposition, siehe Labor oben). Nur die Duplicate-Token-Köpfe melden noch, dass John doppelt vorkommt.';
      else if (minC < 0) msg = 'Dein Schaltkreis enthält einen Knoten, dessen Entfernen F erhöht (' + minNode.name + '). Für Minimalität zählt er trotzdem als Teil des Mechanismus: Das volle Modell benutzt ihn, um nicht überconfident zu werden.';
      else if (!on.rest && on.nm && on.si && (on.dt || on.ind)) msg = 'Das ist ungefähr Wangs Schaltkreis ohne den Rest des Netzes: Treue um ' + fmt(100 * treue, 0) + ' %, wie die 87 % im Papier. Schwächstes Glied laut Minimalität: ' + minNode.name + '.';
      else msg = 'Treue ' + fmt(100 * treue, 0) + ' %. Vollständigkeit prüft, ob Schaltkreis und Modell gleich reagieren, wenn man denselben Knoten aus beiden entfernt' + (incNode ? ' (größte Abweichung bei ' + incNode.name + ')' : '') + '.';
      $('#io-msg').textContent = msg;
    };
    NODES.forEach(nd => $('#io-' + nd.id).addEventListener('change', draw));
    $('#io-wang').addEventListener('click', () => { NODES.forEach(nd => $('#io-' + nd.id).checked = nd.id !== 'rest'); draw(); });
    $('#io-reset').addEventListener('click', () => { NODES.forEach(nd => $('#io-' + nd.id).checked = true); draw(); });
    draw();
  }
})();
