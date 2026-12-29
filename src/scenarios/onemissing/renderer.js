/* 1 Marble Is Missing · Bild (R60). Zeichnet ein ganzes Bild im Hochformat aus dem Zustand; alles hängt an sim.tau und den Murmeln.
 * Drache, Murmeln, Herz und Figuren kommen aus dem Langvideo (eggdragon/renderer.js, art.js); neu sind Tal, Ei mit Rohren, Risse und Rücklauf.
 * Unten (unter Bildzeile 1530) liegt nur Boden: Dort stehen bei YouTube Titel und Kanalname. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, O = EBS.OneMissing, R0 = E.Art, { A, INK, cnv, rad } = R0, { TAU, DR, HEART, PARTS } = E, { EGG, PIPES, LIDS, T } = O, { clamp, lerp, smooth, pop, H, lin, rr, ell } = A, sin = Math.sin, cos = Math.cos;
  const BX = 1150, BY = 190, BW = 730, BH = 740;                                   // Ausschnitt des Drachen, wie im Langvideo
  const VX = 1100, VY = -330, VW = 824, VH = 1320, SX = 1012, SY = -330, SW = 1000, SH = 1640;   // Glas und Tal
  const FLOOR = 962, SEAT = { x: 1262, y: 951 }, PIP = 1156, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const brass = (g, x, y, w, h) => lin(g, x, y, x + w, y + h, '#7a4a18', '#f0bd52', '#fff0b0', '#d8932c', '#6e4014');

  // ---------------------------------------------------------------- Tal bei Nacht (0) und bei Sonnenaufgang (1)
  const SKY = [
    { sky: ['#0a0d30', '#1a1d5c', '#3a2f80', '#6a4796'], star: 1, r: [['#38357f', '#574a94'], ['#262463', '#3b3377'], ['#17153f', '#2a2456']], halo: '150,160,255', ground: ['#2c2a66', '#12102f'], edge: '170,180,255' },
    { sky: ['#4a55bd', '#a07bd2', '#ff9d86', '#ffe0a0'], star: 0.1, r: [['#b184cc', '#ffb59a'], ['#8264bb', '#d48c9c'], ['#54439a', '#8f6492']], halo: '255,226,150', ground: ['#6f5299', '#33235c'], edge: '255,232,190' },
  ];
  function valley(g, k, tone) {
    const S = SKY[tone], X = DR.x, box = [SX, SY, SW, SH]; g.fillStyle = lin(g, 0, SY, 0, FLOOR, ...S.sky); g.fillRect(...box);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,244,226,${S.star * (0.3 + 0.7 * H(i, 5))})`; g.beginPath(); g.arc(SX + SW * H(i, 1), SY + 900 * H(i, 2), 0.7 + 1.7 * H(i, 4) ** 3, 0, TAU); g.fill(); }
    const my = 560, mr = 372; g.fillStyle = rad(g, X, my, mr * 0.6, mr * 1.75, `rgba(${S.halo},0.55)`, `rgba(${S.halo},0.18)`, `rgba(${S.halo},0)`); g.fillRect(...box);   // großer Mond, morgens die Sonne
    g.fillStyle = tone ? rad(g, X, my, 40, mr, '#fff6cf', '#ffdf90', '#ffbf6e') : rad(g, X - 90, my - 120, 40, mr * 1.4, '#8f93dd', '#6d6cc4', '#4d4aa4'); g.beginPath(); g.arc(X, my, mr, 0, TAU); g.fill();
    g.fillStyle = tone ? 'rgba(255,190,110,0.28)' : 'rgba(58,54,140,0.32)'; for (const [x, y, r] of [[-230, -150, 46], [-120, -272, 26], [250, -190, 58], [306, 40, 30], [-300, 60, 34], [30, -300, 20], [190, 250, 40]]) { g.beginPath(); g.arc(X + x, my + y, r, 0, TAU); g.fill(); }
    const ridge = (y, amp, seed, c, blur, step) => { g.save(); g.filter = `blur(${blur * k}px)`; g.fillStyle = lin(g, 0, y - amp, 0, FLOOR + 40, c[0], c[1]); g.beginPath(); g.moveTo(SX - 60, SY + SH); for (let x = SX - 60, i = 0; x <= SX + SW + 60; x += step, i++) { const edge = 0.4 + 0.6 * Math.min(1, Math.abs(x - X) / 380); g.lineTo(x, y - amp * edge * (0.3 + 0.7 * H(i, seed)) * (i % 2 ? 1 : 0.4)); } g.lineTo(SX + SW + 60, SY + SH); g.fill(); g.restore(); };
    ridge(840, 330, 21, S.r[0], 5, 74); ridge(900, 230, 25, S.r[1], 3.5, 62); ridge(950, 130, 23, S.r[2], 2.2, 52);
    // Tannen am Rand, dahinter ein Schloss mit warmen Fenstern
    g.save(); g.filter = `blur(${1.6 * k}px)`; g.fillStyle = S.r[2][0]; for (const [x, w, h] of [[1786, 30, 200], [1826, 40, 262], [1872, 28, 178]]) { g.fillRect(x, 900 - h, w, h + 60); g.beginPath(); g.moveTo(x - 7, 900 - h); g.lineTo(x + w / 2, 900 - h - 58); g.lineTo(x + w + 7, 900 - h); g.fill(); } g.fillStyle = '#ffd07a'; for (const [x, y] of [[1796, 760], [1841, 690], [1841, 752], [1880, 778]]) g.fillRect(x, y, 8, 14); g.restore();
    g.fillStyle = S.r[2][0]; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = X + s * (372 + 26 * i * 0.55 + 14 * H(i, 9)), h = 90 + 74 * H(i, 10), y = FLOOR - 4; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(x - (30 - q * 6), y - h * q * 0.2); g.lineTo(x, y - h * (0.42 + q * 0.2)); g.lineTo(x + (30 - q * 6), y - h * q * 0.2); g.fill(); } }
    g.fillStyle = lin(g, 0, FLOOR - 12, 0, SY + SH, ...S.ground); g.fillRect(SX, FLOOR - 8, SW, SH); g.fillStyle = `rgba(${S.edge},0.4)`; g.fillRect(SX, FLOOR - 8, SW, 3);
    for (let i = 0; i < 26; i++) { const x = SX + SW * H(i, 71), y = FLOOR + 40 + 270 * H(i, 72), w = 16 + 46 * H(i, 73); g.fillStyle = `rgba(${S.edge},${0.05 + 0.06 * H(i, 74)})`; g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, TAU); g.fill(); }
    meadow(g, S, tone); const v = g.createRadialGradient(X, 520, 380, X, 520, 980); v.addColorStop(0, 'rgba(8,4,30,0)'); v.addColorStop(1, tone ? 'rgba(40,10,60,0.4)' : 'rgba(6,3,26,0.62)'); g.fillStyle = v; g.fillRect(...box);
  }

  /** Vorne: dunkles Gras und Farne. Nichts Wichtiges, hier liegt bei YouTube Text; auch keine losen Murmeln, sonst sucht man an der falschen Stelle. */
  function meadow(g, S, tone) {
    for (let i = 0; i < 120; i++) { const f = i / 120, x = SX + SW * H(i, 111), y = FLOOR + 90 + 300 * f, h = (26 + 46 * H(i, 112)) * (0.7 + 0.8 * f); g.strokeStyle = A.mix(S.ground[0], i % 3 ? S.ground[1] : tone ? '#ffcf9a' : '#6b7ae0', i % 3 ? 0.7 : 0.16); g.lineWidth = 2.4 + 2.4 * f; g.lineCap = 'round'; for (let q = -2; q < 3; q++) { g.beginPath(); g.moveTo(x + q * 3, y); g.quadraticCurveTo(x + q * 5, y - h * 0.6, x + q * 12 + 8 * (H(i, 113) - 0.5), y - h * (1 - 0.13 * Math.abs(q))); g.stroke(); } }
    for (const [x, y, s] of [[1130, 1262, 1], [1892, 1270, -1]]) for (let q = 0; q < 6; q++) { const a = -1.5 + s * (0.1 + q * 0.23), l = 250 - 18 * q, ex = x + l * cos(a), ey = y + l * sin(a) * 0.95; g.strokeStyle = g.fillStyle = A.mix(S.ground[1], '#050214', 0.35); g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.4 * cos(a - s * 0.4), y + l * 0.6 * sin(a - s * 0.4), ex, ey); g.stroke(); for (let k = 2; k < 11; k++) { const f = k / 11, px = lerp(lerp(x, x + l * 0.4 * cos(a - s * 0.4), f), lerp(x + l * 0.4 * cos(a - s * 0.4), ex, f), f), py = lerp(lerp(y, y + l * 0.6 * sin(a - s * 0.4), f), lerp(y + l * 0.6 * sin(a - s * 0.4), ey, f), f), w = 34 * (1 - f * 0.75); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(px + d * w * 0.5 * -sin(a), py + d * w * 0.5 * cos(a), w * 0.62, 6.5, a + d * 1.05, 0, TAU); g.fill(); } } }
  }

  // ---------------------------------------------------------------- Glas
  function each(g, w, what) {
    g.lineJoin = 'round'; g.lineCap = 'butt';
    if (what === 'dragon') { g.save(); R0.toDragon(g); for (const p of PARTS) { R0.path(g, p); g.fill(); if (w) { g.lineWidth = 2 * w / DR.s; g.stroke(); } } g.restore(); return; }
    for (const p of PIPES) { g.beginPath(); p.L.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.lineWidth = p.w + 2 * w; g.stroke(); } g.beginPath(); O.eggPath(g); g.fill(); if (w) { g.lineWidth = 2 * w; g.stroke(); }
  }
  /** Glaswand mit Loch (rim) und dunkler Innenraum (back); parts: 'machine', 'dragon' oder beide. */
  function shell(k, parts) {
    const c = cnv(VW * k, VH * k), g = c.getContext('2d'), all = (h, w) => { for (const p of parts) each(h, w, p); }; g.scale(k, k); g.translate(-VX, -VY);
    const pass = (w, col) => { g.fillStyle = g.strokeStyle = col; all(g, w); }; pass(8, INK); pass(5.8, lin(g, 0, VY, 0, 940, '#e9f1ff', '#b4c2f6', '#9a92e0', '#e2d2ff')); pass(2.4, '#5a55a0'); g.globalCompositeOperation = 'destination-out'; pass(0, '#000');
    const b = cnv(c.width, c.height), h = b.getContext('2d'); h.scale(k, k); h.translate(-VX, -VY); h.fillStyle = h.strokeStyle = '#120a2c'; all(h, 0); h.globalCompositeOperation = 'source-atop'; for (const [x, y, r, a] of [[EGG.x, EGG.y - 30, 230, 0.42], [DR.x, 600, 420, 0.36]]) { h.fillStyle = rad(h, x, y, 20, r, `rgba(120,110,235,${a})`, 'rgba(120,100,230,0)'); h.fillRect(x - r, y - r, 2 * r, 2 * r); }
    return { rim: c, back: b };
  }
  /** Fassungen aus Messing an den Rohrenden, Kette über dem Ei. */
  function metal(g) {
    const ring = (x, y, w, a) => { g.save(); g.translate(x, y); g.rotate(a); A.shape(g, brass(g, -w / 2, 0, w, 0), 2, rr(-w / 2, -5.5, w, 11, 4), INK); g.restore(); };
    PIPES.forEach((p, k) => { const [hx, hy] = p.hole, [nx, ny] = p.n; ring(hx + nx * 9, hy + ny * 9, p.w + 15, Math.atan2(-nx, ny)); if (k !== 2) ring(p.x, p.y - 26, p.w + 15, 0); else ring(p.x, p.y - 20, p.w + 13, 0); if (k % 4 === 0) ring(p.x, p.y - 150, p.w + 15, 0); });
    A.shape(g, brass(g, EGG.x - 62, 0, 124, 0), 3, (z) => { z.moveTo(EGG.x - 60, EGG.y - EGG.b + 26); z.quadraticCurveTo(EGG.x, EGG.y - EGG.b - 34, EGG.x + 60, EGG.y - EGG.b + 26); z.quadraticCurveTo(EGG.x, EGG.y - EGG.b + 4, EGG.x - 60, EGG.y - EGG.b + 26); z.closePath(); }, INK);
  }
  function shine(g) {
    g.save(); g.lineCap = 'round'; const e = lin(g, EGG.x - 130, EGG.y - 150, EGG.x, EGG.y + 40, 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0)'); g.strokeStyle = e; g.lineWidth = 17; g.beginPath(); g.ellipse(EGG.x, EGG.y, EGG.a - 26, EGG.b - 28, 0, 1.04 * Math.PI, 1.38 * Math.PI); g.stroke(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(EGG.x, EGG.y, EGG.a - 14, EGG.b - 14, 0, 0.06 * Math.PI, 0.2 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.34)'; g.lineWidth = 2.4; for (const p of PIPES) { g.beginPath(); let on = false; for (let i = 3; i < p.L.length - 3; i += 2) { const a = p.L[i - 3], b = p.L[i + 3], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; if (i % 60 > 40) { on = false; continue; } g[on ? 'lineTo' : 'moveTo'](p.L[i][0] + dy / l * p.w * 0.3, p.L[i][1] - dx / l * p.w * 0.3); on = true; } g.stroke(); } g.restore();
  }
  /** Runder Sockel aus Stein mit Messingrand. */
  function podium(g) { const y = 929; g.fillStyle = 'rgba(8,4,28,0.4)'; g.beginPath(); g.ellipse(DR.x + 20, FLOOR + 10, 300, 22, 0, 0, TAU); g.fill(); A.shape(g, lin(g, 1290, 0, 1780, 0, '#5d4f9c', '#8f80cf', '#574890'), 3.5, (z) => { z.moveTo(1296, y); z.lineTo(1790, y); z.lineTo(1812, FLOOR + 6); z.quadraticCurveTo(1545, FLOOR + 24, 1274, FLOOR + 6); z.closePath(); }, INK); A.shape(g, brass(g, 1290, 0, 500, 0), 3, rr(1286, y - 4, 514, 11, 5), INK); }

  // ---------------------------------------------------------------- Risse vom Herzen aus, immer dieselben
  const CRACKS = Array.from({ length: 11 }, (_, i) => { const a0 = i / 11 * TAU + 0.3 * (H(i, 81) - 0.5), L = [[HEART.x + 22 * cos(a0), HEART.y + 22 * sin(a0)]], side = []; let a = a0, [x, y] = L[0]; const n = 9 + Math.floor(5 * H(i, 82)); for (let k = 0; k < n; k++) { a = a0 + (H(i * 31 + k, 83) - 0.5) * 1.5; const d = 24 + 26 * H(i * 31 + k, 84); x += d * cos(a); y += d * sin(a); L.push([x, y]); if (k % 3 === 1) { const b = a + (H(i * 31 + k, 85) < 0.5 ? -1 : 1) * (0.7 + 0.5 * H(i * 31 + k, 86)), q = 34 + 40 * H(i * 31 + k, 87); side.push([k + 1, [x, y], [x + q * cos(b), y + q * sin(b)], [x + q * 1.8 * cos(b + 0.4), y + q * 1.8 * sin(b + 0.4)]]); } } return { L, side }; });
  function cracks(g, q) {
    if (q <= 0) return; g.save(); g.beginPath(); { const M = new Path2D(); const c = new DOMMatrix([DR.s, 0, 0, DR.s, DR.x, DR.y]); for (const [n, s] of PARTS) { const p = new Path2D(); E.D[n](p, s); M.addPath(p, c); } g.clip(M, 'nonzero'); const f = new Path2D(); f.rect(VX, VY, VW, VH); f.ellipse(DR.x, DR.y + 236 * DR.s, 128, 78, 0, 0, TAU); g.clip(f, 'evenodd'); }   // das Gesicht bleibt frei
    g.lineCap = 'round'; g.lineJoin = 'miter'; for (const [w, col, o] of [[6.5, 'rgba(20,10,60,0.5)', 1.4], [3.6, 'rgba(255,255,255,0.96)', 0], [1.4, '#bfe6ff', 0.6]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); for (const { L, side } of CRACKS) { const e = q * (L.length - 1); g.moveTo(L[0][0] + o, L[0][1] + o); for (let k = 1; k < L.length && k - 1 < e; k++) { const f = Math.min(1, e - k + 1); g.lineTo(lerp(L[k - 1][0], L[k][0], f) + o, lerp(L[k - 1][1], L[k][1], f) + o); } for (const [k, a, b, c] of side) if (e > k + 0.4) { g.moveTo(a[0] + o, a[1] + o); g.lineTo(b[0] + o, b[1] + o); if (e > k + 1.2) g.lineTo(c[0] + o, c[1] + o); } } g.stroke(); } g.restore();
  }
  /** Konfetti schießt hinter dem Drachen hoch und rieselt herunter; side 0 hinter, 1 vor ihm. */
  function burst(g, a, side) {
    if (a <= 0) return; for (let i = side; i < 170; i += side ? 4 : 2) { if (!side && i % 4 === 1) continue; const an = -Math.PI / 2 + (H(i, 121) - 0.5) * 2.3, v = 520 + 620 * H(i, 122), q = (1 - Math.exp(-a * 1.9)) / 1.9 + 190 / v, x = DR.x + v * cos(an) * q + 16 * sin(a * 2.4 + i), y = 640 + v * 1.25 * sin(an) * q + 95 * a * a * (0.6 + 0.7 * H(i, 123)); if (y > FLOOR + 6) continue;
      g.save(); g.globalAlpha = side ? clamp(a * 4 - 1.2) : Math.min(1, a * 6); g.translate(x, y); g.rotate(a * (1.5 + 2 * H(i, 124)) + i); g.scale(1, 0.25 + 0.75 * Math.abs(cos(a * 4 + i))); g.fillStyle = R0.COL[(i * 5) % R0.COL.length]; g.fillRect(-10, -6, 20, 12); g.restore(); }
  }
  const star = (g, x, y, r, a) => { if (r < 0.5) return; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fffbe0'; g.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * 0.2 : r, b = k * TAU / 8; g[k ? 'lineTo' : 'moveTo'](q * cos(b), q * sin(b)); } g.fill(); g.restore(); };

  class Painter extends E.Painter {
    constructor(sim, k = 1, view = {}) { super(sim, k, view); this.S = k * 1.52; this.home = O.homes(); this.col = R0.colours(this.home, sim.m.n); }
    sheet(key, x, y, w, h, s, f) { return this.once(key, () => { const c = cnv(w * s, h * s), g = c.getContext('2d'); g.scale(s, s); g.translate(-x, -y); f(g, s); return c; }); }
    /** Kamera: ruhig, erst ganz, dann näher zu PIP und CHONK, zum Aufwachen wieder der ganze Drache. */
    camera(u) { if (this.view.camera === false) return { x: DR.x - 14, z: 1.3 }; const a = smooth(seg(u, 0, T.FULL)), b = smooth(seg(u, T.MISS, T.RISE)), c = smooth(seg(u, T.KICK, T.BEAT[1])); return { x: DR.x - 14 - 40 * b * (1 - c), z: 1.3 + 0.02 * a + 0.1 * b - 0.08 * c }; }

    /** Drache mit liegendem Grundstock und den Murmeln aus dem Band (nur im Rücklauf). */
    rewound(g, u) {
      const { m, tape } = this.sim, s = this.S, kept = this.once('kept', () => { const b = new E.Blit(Math.round(BW * s), Math.round(BH * s)); b.scale(s, -BX * s, -BY * s); for (let q = 0; q < m.kept; q++) { const i = m.bed[q]; b.ball(m.bx[i], m.by[i], this.col[i]); } const c = cnv(b.w, b.h), h = c.getContext('2d'); h.drawImage(b.put(), 0, 0); b.free(); h.globalCompositeOperation = 'source-atop'; h.globalAlpha = 0.85; h.drawImage(this.inkSheet('inkD', INK), 0, 0); return c; });
      g.drawImage(kept, BX, BY, BW, BH); const f = Math.min(tape.length - 1.001, u * 60 / O.TAPE), a = tape[Math.floor(f)].p, b = tape[Math.floor(f) + 1].p, q = f - Math.floor(f), { ids } = O.start(), at = (k) => [a[2 * k] + (b[2 * k] - a[2 * k]) * q, a[2 * k + 1] + (b[2 * k + 1] - a[2 * k + 1]) * q];
      this.glow(g, (put) => { for (let k = 0; k < m.kept; k++) { const i = m.bed[k]; put(m.bx[i], m.by[i], this.col[i]); } ids.forEach((i, k) => { const p = at(k); put(p[0], p[1], this.col[i]); }); }); R0.socket(g, this.sim.tau);
      this.screen(g, (L) => ids.forEach((i, k) => { const p = at(k); L.ball(p[0], p[1], this.col[i]); }));
      g.save(); g.globalAlpha = 0.85 * smooth(seg(u, 0, 1.6)); g.drawImage(this.inkSheet('inkD', INK), BX, BY, BW, BH); g.restore();   // Striche auch auf den fallenden Murmeln; am Ende des Rücklaufs weg, wie im ersten Bild
    }
    /** Murmeln in Bildgröße zeichnen. */
    screen(g, f) { const M = g.getTransform(), L = this.blit('screen', g.canvas.width, g.canvas.height); L.scale(M.a, M.e, M.f); L.clear(); f(L); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.put(), 0, 0); g.restore(); }
    machine(g, u, o = {}) {
      const { m } = this.sim, s = this.S, open = !!o.open, back = this.sim.phase !== 'run' && u < T.FULL, sh = this.once(open ? 'glassO' : 'glass', () => shell(s, open ? ['machine'] : ['machine', 'dragon'])), pale = this.inkSheet('inkL', '#cfc6ff');
      g.drawImage(this.sheet(open ? 'backO' : 'back', VX, VY, VW, VH, s, (h) => { podium(h); h.globalAlpha = 0.88; h.drawImage(sh.back, VX, VY, VW, VH); if (!open) { h.globalAlpha = 0.36; h.drawImage(pale, BX, BY, BW, BH); } }), VX, VY, VW, VH);
      if (back) this.rewound(g, u); else { if (!open && !o.inside) { this.glassDragon(g); R0.socket(g, u, smooth(seg(u, T.MISS, T.MISS + 0.5)) * (1 - seg(u, T.CLICK - 0.2, T.CLICK))); } if (m.home < m.n) this.screen(g, (L) => { for (let i = 0; i < m.awake; i++) if (!(m.st[i] & E.HOME)) L.ball(m.x[i], m.y[i], this.col[m.id[i]]); }); }
      if (o.inside) o.inside(); g.drawImage(this.sheet(open ? 'frontO' : 'front', VX, VY, VW, VH, s, (h) => { h.drawImage(sh.rim, VX, VY, VW, VH); shine(h); metal(h); }), VX, VY, VW, VH);
      LIDS.forEach(([a, b, c, d], k) => { const at = m.shut[k] ? (m.shut[k] - O.PRE) / 60 : 99, q = smooth(seg(u, at, at + 0.2)); if (q <= 0) return; const X = lerp(a, c, 0.5), Y = lerp(b, d, 0.5); g.lineCap = 'round'; for (const [w, col] of [[7, INK], [3.6, '#ff6f86']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(lerp(X, a, q), lerp(Y, b, q)); g.lineTo(lerp(X, c, q), lerp(Y, d, q)); g.stroke(); } });
    }

    // ---------------------------------------------------------------- PIP, CHONK und das goldene Herz
    crew(g, u) {
      const rise = smooth(seg(u, T.RISE + 0.25, T.RISE + 0.95)), awake = u > T.BARK[1] + 0.2, hop = sin(Math.PI * seg(u, T.RISE + 0.25, T.RISE + 0.95)), fly = (u - T.KICK) / (T.CLICK - T.KICK), wake = u > T.EYES, cr = 53, gaze = u > T.KICK ? [0.7, -0.9] : [-0.8, 0.3];
      g.save(); g.translate(SEAT.x, SEAT.y); g.scale(1.3, 1.45); R0.cushion(g, 0, 0, 38, 1 - rise); g.restore();
      if (fly < 0) { const lift = 5 * rise; R0.heart(g, SEAT.x - 47 * (1 - rise), SEAT.y - 19 - lift, 17, u, 0.35 + 0.5 * rise); }
      const jolt = u > T.EYES && u < T.EYES + 0.5 ? sin(seg(u, T.EYES, T.EYES + 0.5) * Math.PI) : 0, cx = SEAT.x + 14 * (1 - rise) + 108 * rise, cy = FLOOR - cr - 6 * (1 - rise) - 34 * hop - 16 * jolt; g.fillStyle = 'rgba(8,4,28,0.35)'; g.beginPath(); g.ellipse(cx, FLOOR + 4, 56, 8, 0, 0, TAU); g.fill();
      R0.A.chonk(g, cx, cy, cr, u, { mood: awake ? 'awake' : 'sleep', look: wake ? [0.7, -1] : gaze, mouth: wake || (u > T.RISE - 0.1 && u < T.RISE + 0.7) ? 'o' : rise >= 1 ? 'smile' : 'line', rot: 0.1 * hop, noShadow: true });
      // Das Herz blitzt ab und zu auf: die einzige Hilfe beim Suchen
      if (u < T.RISE) { const q = (u + 0.35) % 1.9; if (q < 0.55) star(g, SEAT.x - 56, SEAT.y - 27, 19 * sin(q / 0.55 * Math.PI), q * 1.4); }
      const bark = Math.max(...T.BARK.map((b) => (u > b && u < b + 0.34 ? sin((u - b) / 0.34 * Math.PI) : 0))), kick = u > T.KICK - 0.35 && u < T.KICK + 0.3 ? sin(seg(u, T.KICK - 0.35, T.KICK + 0.3) * Math.PI) : 0, near = smooth(seg(u, T.HUH + 0.4, T.BARK[0])), pr = 37;
      let look = u < T.FULL ? [0.7 * sin(u * 1.1), -0.55] : u < T.HUH + 0.5 ? [0.8, -0.8] : u < T.KICK ? [0.9, 0.2] : [0.8, -0.8], mouth = u < T.FULL ? 'smile' : u < T.HUH + 0.8 ? 'o' : bark || wake ? 'open' : u > T.CLICK ? 'smile' : 'line'; const px = PIP + 16 * near * (1 - rise) + 52 * kick, py = FLOOR - pr - 12 * bark - (u > T.CLICK && !wake ? 9 * Math.abs(sin(u * 6)) : 0) - 20 * jolt;
      g.fillStyle = 'rgba(8,4,28,0.35)'; g.beginPath(); g.ellipse(px, FLOOR + 3, 36, 6, 0, 0, TAU); g.fill(); R0.A.pip(g, px, py, pr, u, { look, mouth, board: u < T.HUH, wag: u > T.CLICK ? 1 : 0.45, noShadow: true, rot: 0.14 * kick + 0.05 * bark });
      if (u > T.HUH && u < T.BARK[0] - 0.1) A.bubble(g, '?', px + 46, py - 92, px + 10, py - 38, u - T.HUH, 44); for (const b of T.BARK) if (u > b && u < b + 0.4) A.bubble(g, 'WOOF!', px + 44, py - 96, px + 14, py - 38, u - b, 34); if (jolt) A.bubble(g, '!', px + 46, py - 92, px + 10, py - 38, u - T.EYES, 44);
      if (fly >= 0 && fly < 1) { const q = smooth(fly) * 0.35 + fly * 0.65; for (let i = 9; i >= 0; i--) { const f = clamp(q - i * 0.016, 0, 1), X = lerp(SEAT.x, HEART.x, f), Y = lerp(SEAT.y - 24, HEART.y, f) - 4 * 215 * f * (1 - f) * (1 - 0.35 * f); if (i) { g.fillStyle = `rgba(255,214,90,${0.34 * (1 - i / 10)})`; g.beginPath(); g.arc(X, Y, 16 - i, 0, TAU); g.fill(); } else { R0.heart(g, X, Y, 17, u, 1.1); star(g, X - 8, Y - 10, 12 + 5 * sin(u * 30), u * 5); } } }
    }

    // ---------------------------------------------------------------- Bild
    paint(g) {
      this.main = g; const { sim } = this, u = sim.tau, cam = this.camera(u), hit = seg(u, T.GLASS, T.GLASS + 0.08) * (1 - seg(u, T.GLASS + 0.08, T.GLASS + 0.6)) + 0.6 * seg(u, T.CLICK, T.CLICK + 0.05) * (1 - seg(u, T.CLICK + 0.05, T.CLICK + 0.35)); this.flat = false;
      g.save(); g.translate(540 + 9 * hit * sin(u * 71), 1524 + 9 * hit * cos(u * 63)); g.scale(cam.z, cam.z); g.translate(-cam.x, -FLOOR);
      const day = smooth(seg(u, T.CLICK, T.GLASS)), sky = (i) => this.sheet('sky' + i, SX, SY, SW, SH, this.k * 1.36, (h, s) => valley(h, s, i)); if (day < 1) g.drawImage(sky(0), SX, SY, SW, SH); if (day > 0) { g.globalAlpha = day; g.drawImage(sky(1), SX, SY, SW, SH); g.globalAlpha = 1; }
      if (u >= T.EYES) {
        const w = { eyes: T.EYES, glass: T.GLASS, roar: T.ROAR, fire: T.PARTY - 1.6 };   // fire: hier nur der Zeitpunkt, ab dem er sich freut
        if (u < T.GLASS) { this.machine(g, u, { inside: () => this.awake(g, 'sim', u, w) }); cracks(g, 0.45 + 0.55 * smooth(seg(u, T.EYES, T.GLASS - 0.1))); } else { this.machine(g, u, { open: true }); burst(g, u - T.ROAR - 0.2, 0); this.awake(g, 'sim', u, w); burst(g, u - T.ROAR - 0.2, 1); R0.shards(g, u - T.GLASS); R0.sparks(g, DR.x, 560, 330, 20, 71, u); }
      } else { this.machine(g, u); if (u > T.MISS && u < T.MISS + 1.3) { g.save(); g.globalAlpha = 0.4; this.wave(g, (u - T.MISS) * 0.9); g.restore(); } if (u >= T.CLICK) { R0.heart(g, HEART.x, HEART.y, HEART.r - 2, u, 1); this.ring(g, u - T.CLICK); for (const b of T.BEAT) this.wave(g, u - b); cracks(g, 0.45 * Math.min(1, Math.ceil(seg(u, T.CRACK, T.EYES - 0.2) * 3) / 3 * smooth(seg(u, T.CRACK, T.CRACK + 0.12)))); } }
      this.crew(g, u); g.restore(); this.overlay(g, u);
    }
    overlay(g, u) {
      const { sim } = this, X = 540, say = (s, y, size, a, len, o = {}) => { if (a < 0 || a > len) return; A.text(g, s, X, y, size, { sc: o.still ? 1 : pop(a, 0.3), a: clamp((len - a) * 5, 0, 1), lw: size * 0.24, max: 930, ...o }); };
      say('15,000 MARBLES', 236, 112, u, 2.3, { still: true }); say('1 IS MISSING', 366, 138, u, 2.35, { still: true, col: '#ffe27a' }); say('CAN YOU', 236, 124, u - T.ASK, T.COUNT - T.ASK - 0.1); say('FIND IT?', 366, 138, u - T.ASK - 0.12, T.COUNT - T.ASK - 0.22, { col: '#ffe27a' });
      // Zähler im leeren Ei: erst weiß, bei 14.999 bleibt er rot stehen, mit dem Herz wird er golden
      const a = u - T.COUNT, off = 1 - seg(u, T.EYES - 0.5, T.EYES - 0.2); if (a > 0 && off > 0) { const stop = u >= T.FULL && u < T.CLICK, won = u >= T.CLICK, q = stop ? Math.max(0, 1 - (u - T.FULL) / 0.6) : won ? Math.max(0, 1 - (u - T.CLICK) / 0.5) : 0, call = u > T.MISS + 0.6 && stop ? 0.04 * sin((u - T.MISS) * 7) : 0; A.text(g, A.fmt(sim.count), X + (stop ? 14 * q * sin(u * 60) : 0), 262, 178, { sc: pop(a, 0.3) * (1 + 0.22 * q + call), a: off, lw: 40, col: won ? '#ffd84a' : stop ? '#ff6a7a' : '#ffffff', max: 900 }); A.text(g, stop && u > T.MISS ? '1 MISSING' : 'OF 15,000', X, 388, 76, { sc: pop(a - 0.1, 0.3), a: off, lw: 19, col: stop && u > T.MISS ? '#ffe27a' : '#cfd4ff' }); }
      if (sim.phase !== 'run') {   // Rücklauf: Doppelpfeil und laufende Lichtstreifen
        const q = sim.t - T.BACK, k = clamp(q * 8, 0, 1) * clamp((T.END - sim.t) * 7, 0, 1); if (k <= 0) return; g.save(); g.globalAlpha = 0.16 * k; g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const y = ((i / 5 + q * 1.7) % 1) * 2100 - 90; g.fillRect(0, y, 1080, 16 + 46 * H(i, 91)); } g.globalAlpha = k; for (const d of [0, 104]) A.shape(g, '#ffffff', 10, (z) => { z.moveTo(434 + d, 800); z.lineTo(538 + d, 724); z.lineTo(538 + d, 876); z.closePath(); }, INK); g.restore();
      }
    }
  }
  Object.assign(O, { Painter, makeRenderer: (ctx) => { class OneMissingRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1080, c.world.h / 1920), c.view); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1080, h / 1920); g.fillStyle = '#0a0d30'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1080 * k) / 2, (h - 1920 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1080, 1920); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new OneMissingRenderer(ctx); } });
})(typeof window !== 'undefined' ? window : globalThis);
