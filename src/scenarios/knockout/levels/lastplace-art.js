/* Marble Knockout · LAST PLACE IS OUT!, Zeichnung (levels/lastplace.js).
 *
 * Jede Runde hat ihr eigenes Farbband mit Muster und großer Rundenzahl; die Bahnen sind hell und dick umrandet. Rechts
 * steht die laufende Rangliste (LIVE STANDINGS), oben Runde, Name und wie viele noch dabei sind. Über den aktuell Letzten
 * steht rot LAST, beim Schließen der Schleuse kommt die OUT-Karte. Liest nur Zustand und Zeit (Seek-Regel).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, TAU = Math.PI * 2, OUT = '#161a33', RED = '#ff3b47', GREEN = '#46e08a';
  let A = null;
  const X = () => EBS.KnockoutLast;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

  // Farbband je Runde: [oben, unten, Muster, Bahnfarbe]
  const T = [
    ['#2f6fdb', '#2350ad', 'dots', '#ffd23f'], ['#7a43d6', '#5729a8', 'rings', '#7df0d2'], ['#118a7e', '#0b6560', 'rain', '#ffb35c'], ['#c2413b', '#93272b', 'stripes', '#ffe27a'],
    ['#2b7fae', '#1a5880', 'checks', '#ff9fc0'], ['#8c4a1f', '#643112', 'planks', '#9be36a'], ['#b3267e', '#801659', 'stars', '#6fe3ff'], ['#3b4a63', '#253148', 'chevrons', '#ffb02e'],
    ['#1467b8', '#0c4384', 'waves', '#fff0a8'], ['#4d8f2a', '#336a1a', 'dots', '#ffe066'], ['#a35410', '#78390a', 'stripes', '#8fe6ff'], ['#4a35b0', '#2f1f82', 'rings', '#ff9ad5'],
    ['#0f8d5d', '#08643f', 'checks', '#ffc94d'], ['#8a2f9e', '#611c72', 'planks', '#b8f26b'], ['#b5531c', '#85380f', 'rings', '#8ff0e0'], ['#2c5f8a', '#1a3f60', 'chevrons', '#ff8f6b'],
    ['#5b2f8f', '#3d1b66', 'stars', '#ffe27a'], ['#136b78', '#0a4752', 'waves', '#ffb1c8'], ['#8f1f2f', '#5f0f1d', 'stripes', '#ffd9a0'], ['#2a2140', '#120d22', 'stars', '#ffcf3f'],
  ];
  const themeAt = (y) => T[clamp(Math.floor(y / X().S), 0, T.length - 1)];

  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.lastplace = {
      S: {
        track: { base: '#ffd23f', top: '#ffffff', bottom: '#c98a12', grain: 'rgba(0,0,0,0)', shadow: 'rgba(8,10,34,0.4)' },
        wall: { base: '#f2f5ff', top: '#ffffff', bottom: '#b9c2e6' },
        metal: { light: '#ffffff', base: '#dfe6f7', dark: OUT, accent: RED },
        rope: '#ffffff', vignette: 'rgba(6,8,30,0.22)', marbleShadow: 'rgba(8,10,34,0.4)', pit: 'rgba(8,10,34,0.5)', pitDeep: 'rgba(8,10,34,0.8)',
      },
      depth: [[0, '#2350ad'], [1, '#120d22']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {},
      track(g, pts, w, kind) {
        const a = pts[0], z = pts[pts.length - 1], wall = kind === 'wall', vert = Math.abs(z[1] - a[1]) > 1.4 * Math.abs(z[0] - a[0]);
        const col = wall ? '#f2f5ff' : themeAt((a[1] + z[1]) / 2)[3];
        const line = (lw, c, dx, dy, cap) => { g.beginPath(); g.moveTo(a[0] + dx, a[1] + dy); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + dx, pts[i][1] + dy); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); };
        g.save(); g.shadowColor = 'rgba(8,10,34,0.38)'; g.shadowBlur = 10; g.shadowOffsetX = 4; g.shadowOffsetY = 9; line(w + 6, OUT, 0, 0, 'round'); g.restore();
        line(w, col, 0, 0, 'round');
        if (vert) { line(w * 0.26, 'rgba(10,14,50,0.2)', w * 0.3, 0, 'butt'); line(w * 0.18, 'rgba(255,255,255,0.75)', -w * 0.24, 0, 'butt'); } else { line(w * 0.3, 'rgba(10,14,50,0.22)', 0, w * 0.32, 'butt'); line(w * 0.2, 'rgba(255,255,255,0.75)', 0, -w * 0.24, 'butt'); }
      },
      peg(g, p) {
        g.fillStyle = 'rgba(8,10,34,0.35)'; g.beginPath(); g.arc(p.x + 3, p.y + 6, p.rad + 2, 0, TAU); g.fill();
        g.fillStyle = OUT; g.beginPath(); g.arc(p.x, p.y, p.rad + 3, 0, TAU); g.fill();
        g.fillStyle = themeAt(p.y)[3]; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(p.x - p.rad * 0.3, p.y - p.rad * 0.35, p.rad * 0.34, 0, TAU); g.fill();
      },
    };
  }

  // ------------------------------------------------------------------ Hintergrund
  /** Muster eines Bandes, sehr blass, damit die Murmeln vorn bleiben. */
  function pattern(g, kind, y0, W, S) {
    g.fillStyle = 'rgba(255,255,255,0.055)'; g.strokeStyle = 'rgba(255,255,255,0.055)'; g.lineCap = 'butt';
    if (kind === 'dots') for (let j = 0; j < 10; j++) for (let i = 0; i < 17; i++) { g.beginPath(); g.arc(i * 120 + (j % 2) * 60, y0 + 54 + j * 108, 22, 0, TAU); g.fill(); }
    else if (kind === 'rings') { g.lineWidth = 34; for (let i = 1; i < 12; i++) { g.beginPath(); g.arc(830, y0 + S / 2, i * 92, 0, TAU); g.stroke(); } }
    else if (kind === 'rain') { g.lineWidth = 12; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = A.hash(i, 3) * W, y = y0 + A.hash(i, 8) * S, l = 40 + 70 * A.hash(i, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } }
    else if (kind === 'stripes') { g.lineWidth = 60; for (let i = -10; i < 20; i++) { g.beginPath(); g.moveTo(i * 150, y0 + S); g.lineTo(i * 150 + S, y0); g.stroke(); } }
    else if (kind === 'checks') for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { if ((i + j) % 2) g.fillRect(i * 120, y0 + j * 120, 120, 120); }
    else if (kind === 'planks') { g.lineWidth = 6; for (let j = 0; j < 9; j++) { const y = y0 + j * 120; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let i = 0; i < 6; i++) { const x = i * 380 + (j % 3) * 130; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 120); g.stroke(); } } }
    else if (kind === 'stars') for (let i = 0; i < 46; i++) { const x = A.hash(i, 21) * W, y = y0 + A.hash(i, 34) * S, r = 14 + 26 * A.hash(i, 55); star(g, x, y, r, A.hash(i, 4) * TAU); }
    else if (kind === 'chevrons') { g.lineWidth = 34; g.lineJoin = 'miter'; for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const x = i * 150 - 40, y = y0 + 60 + j * 360; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80, y + 120); g.lineTo(x, y + 240); g.stroke(); } }
    else if (kind === 'waves') { g.lineWidth = 26; for (let j = 0; j < 10; j++) { g.beginPath(); for (let x = -20; x <= W + 20; x += 20) { const y = y0 + 60 + j * 108 + 26 * Math.sin(x / 80 + j); if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } }
  }
  function star(g, x, y, r, a) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * TAU / 10, s = i % 2 ? r * 0.45 : r; if (i) g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); else g.moveTo(x + Math.cos(q) * s, y + Math.sin(q) * s); } g.closePath(); g.fill(); }

  function back(g, sim) {
    const { S } = X(), W = 1920, cam = sim.cam, n0 = clamp(Math.floor((cam.y - 541) / S), 0, T.length - 1), n1 = clamp(Math.floor((cam.y + 541) / S), 0, T.length - 1);
    for (let n = n0; n <= n1; n++) {
      const y = n * S, [c0, c1, pat] = T[n], q = g.createLinearGradient(0, y, 0, y + S); q.addColorStop(0, c0); q.addColorStop(1, c1);
      g.save(); g.beginPath(); g.rect(0, y, W, S); g.clip(); g.fillStyle = q; g.fillRect(0, y, W, S); pattern(g, pat, y, W, S);
      g.font = `900 760px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillText(n === T.length - 1 ? 'F' : String(n + 1), 830, y + S / 2 + 40);
      g.restore();
      if (n) { g.fillStyle = 'rgba(8,10,34,0.35)'; g.fillRect(0, y - 3, W, 6); }
    }
    for (const el of sim.stage.elements) if (el.type === 'conveyor' && Math.abs(el.pts[0][1] - cam.y) < 700) belt(g, el);
    const f = sim.stage.finish; if (f) finish(g, f);
  }
  /** Laufband: dunkles Gummi mit Pfeilen in Laufrichtung, grün mit und rot gegen das Rennen. */
  function belt(g, el) {
    const [p, q] = el.pts, w = 2 * el.shapes[0].rad, L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, st = 46, dir = el.speed >= 0 ? 1 : -1, off = ((el.pos % st) + st) % st, h = w + 12;
    g.save(); g.transform(ux, uy, -uy, ux, p[0], p[1]); const up = ux < 0 ? -1 : 1;
    g.fillStyle = OUT; g.beginPath(); g.roundRect(-h / 2 - 3, up > 0 ? -w / 2 - 3 : -h - 3 + w / 2, L + h + 6, h + 6, h / 2 + 3); g.fill(); g.beginPath(); g.roundRect(-h / 2, up > 0 ? -w / 2 : -h + w / 2, L + h, h, h / 2); g.fillStyle = '#4b5475'; g.fill(); g.clip();
    const cy = up > 0 ? -w / 2 + h / 2 : w / 2 - h / 2; g.strokeStyle = dir > 0 ? GREEN : RED; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let x = off - st; x < L + st; x += st) { g.beginPath(); g.moveTo(x - 5 * dir, cy - 6); g.lineTo(x + 5 * dir, cy); g.lineTo(x - 5 * dir, cy + 6); g.stroke(); } g.restore();
  }
  /** Ziellinie: kariertes Band mit Pfosten und Schild. */
  function finish(g, f) {
    const x = f.ax, y1 = Math.max(f.ay, f.by) + 4, y0 = Math.min(f.ay, f.by) - 26, c = 13;
    g.fillStyle = OUT; g.fillRect(x - 2 * c - 5, y0 - 5, 4 * c + 10, y1 - y0 + 5);
    for (let j = 0; j * c < y1 - y0; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#20243f'; g.fillRect(x - 2 * c + i * c, y0 + j * c, c, Math.min(c, y1 - y0 - j * c)); }
    plate(g, 'FINISH', x, y0 - 26, 26, '#ffcf3f', OUT, 1);
  }
  function plate(g, s, x, y, size, bg, fg, k) {
    g.save(); g.globalAlpha *= k; g.font = `900 ${size}px ${A.S.font}`; if ('letterSpacing' in g) g.letterSpacing = '1px';
    const w = g.measureText(s).width + size * 0.9, h = size * 1.45; g.fillStyle = bg; g.strokeStyle = OUT; g.lineWidth = size * 0.17;
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h * 0.28); g.stroke(); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + size * 0.05); g.restore();
  }

  // ------------------------------------------------------------------ über den Murmeln: LAST-Marke
  const danger = (sim) => (sim.phase !== 'race' || sim.sec.fin || sim.closeT >= 0 ? [] : sim.runners.filter((u) => !u.out && !u.finished && u.pm.active && u.rank > sim.cut));
  function front(g, sim) {
    const r = X().R, bob = 4 * Math.sin(sim.t * TAU * 1.3);
    const D = danger(sim), pair = D.length === 2 && Math.abs(D[0].pm.x - D[1].pm.x) < 78 && Math.abs(D[0].pm.y - D[1].pm.y) < 60;   // zwei dicht beieinander: ein gemeinsames Schild
    for (const u of D) {
      const x = u.pm.x, y = u.pm.y - r - 13 + bob;
      g.fillStyle = RED; g.strokeStyle = OUT; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 13, y - 17); g.lineTo(x + 13, y - 17); g.closePath(); g.stroke(); g.fill();
      if (!pair) plate(g, 'LAST', clamp(x, 70, 1590), y - 33, 23, RED, '#ffffff', 1);
      else if (u === D[1]) plate(g, 'LAST TWO', clamp((D[0].pm.x + D[1].pm.x) / 2, 100, 1560), Math.min(D[0].pm.y, D[1].pm.y) - r - 46 + bob, 23, RED, '#ffffff', 1);
      g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(x, u.pm.y, r + 7, 0, TAU); g.stroke();
    }
  }

  // ------------------------------------------------------------------ Anzeige (fest im Bild)
  function standings(p, g, sim) {
    const x0 = X().PANEL, w = 1920 - x0 - 16, h = 37.6, y0 = 98, live = sim.runners.filter((u) => !u.out).sort((a, b) => (a.rank || 99) - (b.rank || 99) || a.rid - b.rid);
    // Ausgeschiedene: zuletzt raus steht oben; fliegen zwei zugleich, bleibt die Bessere vor der Letzten
    const when = {}; for (const q of sim.notes) if (q.kind === 'out') when[q.rid] = q.t;
    const outs = sim.outList.map((rid, i) => ({ rid, i })).sort((a, b) => (when[b.rid] || 0) - (when[a.rid] || 0) || a.i - b.i).map((q) => q.rid), bad = new Set(danger(sim).map((u) => u.rid)), now = sim.t;
    g.save(); g.fillStyle = 'rgba(10,13,38,0.82)'; g.beginPath(); g.roundRect(x0, 18, w, 1044, 22); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.22)'; g.stroke(); g.restore();
    A.text(g, 'LIVE STANDINGS', x0 + w / 2, 56, 23, { align: 'center', weight: 900, spacing: 1.5 });
    A.text(g, sim.winnerT >= 0 ? 'WINNER FOUND' : `${live.length} LEFT`, x0 + w / 2, 84, 20, { align: 'center', weight: 800, spacing: 2, color: '#ffd23f' });
    const row = (rid, i, state) => {
      const y = y0 + i * h, M = sim.roster[rid], c = y + h / 2;
      if (state === 'last') { g.fillStyle = RED; g.globalAlpha = 0.82 + 0.18 * Math.sin(now * TAU * 1.6); g.beginPath(); g.roundRect(x0 + 8, y + 2, w - 16, h - 4, 10); g.fill(); g.globalAlpha = 1; }
      else if (state === 'fresh') { g.fillStyle = 'rgba(255,59,71,0.55)'; g.beginPath(); g.roundRect(x0 + 8, y + 2, w - 16, h - 4, 10); g.fill(); }
      const dead = state === 'out' || state === 'fresh'; g.save(); if (state === 'out') g.globalAlpha = 0.36;
      A.text(g, String(i + 1), x0 + 44, c + 7, 20, { align: 'right', weight: 800, color: i === 0 && !dead ? '#ffd23f' : 'rgba(255,255,255,0.75)' });
      g.fillStyle = OUT; g.beginPath(); g.arc(x0 + 66, c, 13, 0, TAU); g.fill(); g.fillStyle = M.color; g.beginPath(); g.arc(x0 + 66, c, 10.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x0 + 62.5, c - 4, 3.2, 0, TAU); g.fill();
      A.text(g, M.name, x0 + 88, c + 7, 21, { weight: 800, max: 100 }); g.restore();
      if (state === 'last') A.text(g, 'LAST', x0 + w - 16, c + 7, 17, { align: 'right', weight: 900 });
      else if (dead) A.text(g, 'OUT', x0 + w - 16, c + 6, 15, { align: 'right', weight: 900, color: state === 'fresh' ? '#ffffff' : 'rgba(255,120,128,0.6)' });
      else if (state === 'safe') { g.strokeStyle = GREEN; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0 + w - 36, c); g.lineTo(x0 + w - 29, c + 7); g.lineTo(x0 + w - 17, c - 7); g.stroke(); }
    };
    live.forEach((u, i) => row(u.rid, i, bad.has(u.rid) ? 'last' : u.finished && !sim.sec.fin ? 'safe' : ''));
    const fresh = new Set(sim.notes.filter((q) => q.kind === 'out' && now - q.t < 2.2).map((q) => q.rid));
    outs.forEach((rid, i) => row(rid, live.length + i, fresh.has(rid) ? 'fresh' : 'out'));
  }

  function overlay(p, g) {
    const sim = p.sim, L = X(), now = sim.t, n = L.ROUNDS.length, q = L.ROUNDS[sim.secNo], cx = 830, H = sim.H;
    if (sim.phase === 'end' && !q) return;
    standings(p, g, sim);
    // Rundenzeile oben in der Mitte
    if (sim.winnerT < 0) {
      const since = now - Math.max(sim.secT, sim.R.ready), k = back1(since / 0.4), two = q.out === 2, line = q.fin ? 'GRAND FINAL' : `ROUND ${sim.secNo + 1}  ·  ${q.title}`;
      g.save(); g.translate(cx, 46); const s = since < 0.4 && since >= 0 ? 0.8 + 0.2 * k : 1; g.scale(s, s);
      g.font = `900 40px ${A.S.font}`; const w = Math.max(430, g.measureText(line).width + 90); g.fillStyle = 'rgba(10,13,38,0.82)'; g.beginPath(); g.roundRect(-w / 2, -34, w, 82, 22); g.fill(); g.lineWidth = 3; g.strokeStyle = two || q.fin ? '#ffd23f' : 'rgba(255,255,255,0.22)'; g.stroke();
      A.text(g, line, 0, 8, 38, { align: 'center', weight: 900, spacing: 1 }); A.text(g, two ? 'DOUBLE: LAST TWO ARE OUT' : q.fin ? 'FIRST ONE WINS' : 'LAST PLACE IS OUT', 0, 36, 19, { align: 'center', weight: 800, spacing: 2.5, color: two || q.fin ? '#ffd23f' : 'rgba(255,255,255,0.8)' }); g.restore();
      void n;
    }
    // Einstieg
    if (now < sim.R.ready + 0.5) {
      const k = fade(now + 0.2, 0.1, sim.R.ready - 0.3, 0.45); g.save(); g.globalAlpha = k;
      A.text(g, 'LAST PLACE', cx, H * 0.5, 170, { align: 'center', weight: 900, spacing: 2, outline: true }); A.text(g, 'IS OUT!', cx, H * 0.5 + 165, 170, { align: 'center', weight: 900, spacing: 2, outline: true, color: RED });
      A.text(g, '24 MARBLES  ·  20 ROUNDS  ·  1 WINNER', cx, H * 0.5 + 250, 44, { align: 'center', weight: 900, spacing: 3, outline: true, color: '#ffd23f' }); g.restore();
    }
    // OUT-Karte beim Schließen
    const outs = sim.notes.filter((x) => x.kind === 'out' && now - x.t < 2.2);
    if (outs.length && sim.winnerT < 0) {
      const t = now - outs[0].t, k = fade(t, 0.12, 1.55, 0.4), s = 0.7 + 0.3 * back1(t / 0.3), y = H * 0.47;
      g.save(); g.globalAlpha = k; g.translate(cx, y); g.scale(s, s); g.fillStyle = 'rgba(10,13,38,0.9)'; g.strokeStyle = RED; g.lineWidth = 8; const w = 760; g.beginPath(); g.roundRect(-w / 2, -120, w, 240, 34); g.fill(); g.stroke();
      const names = outs.map((x) => sim.roster[x.rid]);
      A.text(g, names.map((m) => m.name).join(' & '), 60, 6, 84, { align: 'center', weight: 900, spacing: 1, max: 540 }); A.text(g, names.length > 1 ? 'ARE OUT' : 'IS OUT', 60, 82, 62, { align: 'center', weight: 900, spacing: 3, color: RED }); g.restore();
      g.save(); g.translate(cx, y); g.scale(s, s); names.forEach((m, i) => p.chip(g, m, -285, names.length > 1 ? -52 + i * 104 : 0, names.length > 1 ? 44 : 66, k)); g.restore();
    }
    // Finale: Start aus dem Stand
    const go = sim.notes.find((x) => x.kind === 'sprint' && now - x.t < 1.8); if (go) A.text(g, 'GO!', cx, H * 0.46, 190, { align: 'center', weight: 900, outline: true, color: GREEN, alpha: fade(now - go.t, 0.1, 1.0, 0.5) });
    // Sieg
    if (sim.winnerT >= 0) {
      const M = sim.roster[sim.winner], t = now - sim.winnerT, k = Math.min(1, t / 0.25), s = 0.6 + 0.4 * back1(t / 0.45);
      g.save(); g.globalAlpha = k; g.translate(cx, H * 0.42); g.scale(s, s); g.fillStyle = 'rgba(10,13,38,0.88)'; g.strokeStyle = '#ffd23f'; g.lineWidth = 9; g.beginPath(); g.roundRect(-520, -190, 1040, 380, 44); g.fill(); g.stroke();
      A.text(g, `${M.name} WINS!`, 110, 18, 120, { align: 'center', weight: 900, spacing: 1, max: 720, color: '#ffd23f' }); A.text(g, '20 ROUNDS. NEVER LAST.', 110, 92, 40, { align: 'center', weight: 900, spacing: 3, max: 720 });
      const by = 10 * Math.abs(Math.sin(t * TAU * 0.9)); p.chip(g, M, -385, 20 - by, 100, k, 'win'); g.restore();
    }
  }

  EBS.KnockoutLastArt = { install, back, front, overlay };
})(typeof window !== 'undefined' ? window : globalThis);
