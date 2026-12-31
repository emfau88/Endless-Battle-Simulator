/* Don't Push It, CHONK! · Bild (R65). Hochformat: abendliche Küche, links der Tisch mit CHONK, unten PIP mit seinem Gefäß.
 * Liest den Zustand nur; Mienen, Atem und Schrift hängen allein an der Zeit t und an festen Hashwerten (Seek-Regel).
 * Unter Bildzeile 1545 liegt nur Boden: Dort stehen bei YouTube Titel und Kanalname. */
(function (global) {
  'use strict';
  const EBS = global.EBS, D = EBS.DontPush, A2 = EBS.TooMany.Art, { TAU, INK, clamp, lerp, smooth, pop, H, mix, shape, ell, rr, poly, lin, text } = A2, { A, JOBS, CATCH, TY, EX, FLOOR, CR, CX0, PR, HEAD, CHAIN } = D, sin = Math.sin, cos = Math.cos;
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }, seg = (t, a, b) => clamp((t - a) / (b - a)), WOOD = ['#f4b26a', '#d98a45', '#a85c2c'];
  /** Welle, die nach END genau aufgeht. */
  const wave = (t, n, p = 0) => sin(TAU * n * t / A.END + p);
  /** Zeitfenster mit weichem Ein- und Ausklang. */
  const win = (t, a, b, e = 0.12) => clamp((t - a) / e) * clamp((b - t) / e);

  // ---------------------------------------------------------------- Feste Bilder
  function back(g) {
    // Wand: warmes Petrol mit zartem Muster, Lampenlicht über dem Tisch
    g.fillStyle = lin(g, 0, 0, 0, FLOOR, '#1f5a6b', '#2f8189', '#2a7080'); g.fillRect(0, 0, 1080, 1920);
    for (let j = 0; j < 15; j++) for (let i = 0; i < 11; i++) { const x = 54 + i * 108 + (j % 2 ? 54 : 0), y = 60 + j * 96; g.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; g.beginPath(); g.ellipse(x + 13 * cos(a), y + 13 * sin(a), 12, 6.5, a, 0, TAU); g.fill(); } g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); }
    const glow = g.createRadialGradient(400, 640, 40, 400, 700, 860); glow.addColorStop(0, 'rgba(255,232,170,0.62)'); glow.addColorStop(0.5, 'rgba(255,214,140,0.2)'); glow.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = glow; g.fillRect(0, 0, 1080, FLOOR);
    // Fenster mit Abendhimmel
    A2.paper(g, '#f7ead2', rr(52, 452, 268, 300, 22), { blur: 26, dy: 9, box: [52, 452, 268, 300], seed: 3 }); g.save(); g.beginPath(); g.roundRect(74, 474, 224, 256, 12); g.clip(); g.fillStyle = lin(g, 0, 474, 0, 730, '#2b2f7c', '#7a4fa8', '#f08a76', '#ffc476'); g.fillRect(74, 474, 224, 256);
    g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(246, 530, 21, 0, TAU); g.fill(); g.fillStyle = 'rgba(43,47,124,0.9)'; g.beginPath(); g.arc(236, 523, 19, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { g.globalAlpha = 0.35 + 0.6 * H(i, 2); g.beginPath(); g.arc(80 + 210 * H(i, 5), 482 + 100 * H(i, 6), 1.4 + 1.6 * H(i, 7), 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (const [c, y, s] of [['#8a4a86', 676, 5], ['#4a2a62', 700, 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(70, 740); for (let x = 70; x <= 310; x += 24) { const h = 44 * H(x, s); g.lineTo(x, y - h); g.lineTo(x + 24, y - h); } g.lineTo(310, 740); g.fill(); } g.fillStyle = '#ffd97a'; for (let i = 0; i < 9; i++) g.fillRect(84 + 206 * H(i, 11), 690 + 28 * H(i, 12), 5, 7); g.restore();
    g.fillStyle = '#f7ead2'; g.fillRect(180, 474, 12, 256); g.fillRect(74, 594, 224, 12); g.fillStyle = 'rgba(90,50,30,0.16)'; g.fillRect(180, 474, 4, 256); g.fillRect(74, 594, 224, 4); shape(g, '#fff6e2', 4, rr(38, 744, 296, 24, 10), '#8a5a3c');
    // Regal rechts mit Fischbild, Büchern, Pflanze
    g.fillStyle = 'rgba(10,30,50,0.2)'; g.fillRect(610, 846, 200, 16); shape(g, lin(g, 0, 822, 0, 848, ...WOOD), 4, rr(604, 822, 212, 24, 8)); let bx = 616; [['#e2574c', 22, 92], ['#f2b134', 26, 80], ['#3f8efc', 20, 98], ['#f7ead2', 24, 72], ['#8a5bd0', 22, 88]].forEach(([c, w, h]) => { shape(g, lin(g, bx, 0, bx + w, 0, mix(c, '#ffffff', 0.24), c, mix(c, '#1a0a3a', 0.24)), 3, rr(bx, 822 - h, w, h, 4)); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(bx + 4, 822 - h + 14, w - 8, 4); bx += w + 3; });
    shape(g, lin(g, 0, 780, 0, 822, '#ff9a6b', '#d9603c'), 4, poly([[752, 778], [804, 778], [797, 822], [759, 822]])); for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.37; g.save(); g.translate(778, 780); g.rotate(a); shape(g, i % 2 ? '#4fb06a' : '#37945a', 3, ell(30, 0, 31, 9)); g.restore(); }
    A2.paper(g, '#f2c14e', rr(600, 520, 178, 142, 14), { blur: 20, dy: 7, box: [600, 520, 178, 142], seed: 8 }); g.fillStyle = lin(g, 0, 536, 0, 646, '#bfeaf7', '#7fcbe8'); g.beginPath(); g.roundRect(616, 536, 146, 110, 8); g.fill(); g.save(); g.translate(690, 592); shape(g, '#ff8a4c', 4, (z) => { z.moveTo(-40, 0); z.quadraticCurveTo(-4, -36, 32, 0); z.quadraticCurveTo(-4, 36, -40, 0); z.closePath(); }); shape(g, '#ff8a4c', 4, poly([[28, 0], [52, -20], [48, 0], [52, 20]])); shape(g, '#ffffff', 2.5, ell(-22, -5, 7, 7)); shape(g, INK, 0, ell(-23, -5, 3, 3.5)); g.restore();
    // Wandsockel
    g.fillStyle = lin(g, 0, 1300, 0, FLOOR, '#e9d5b2', '#d2b78c'); g.fillRect(0, 1310, 1080, FLOOR - 1310); g.strokeStyle = 'rgba(120,80,50,0.24)'; g.lineWidth = 4; g.beginPath(); for (let x = 60; x < 1080; x += 120) { g.moveTo(x, 1330); g.lineTo(x, FLOOR); } g.stroke(); shape(g, lin(g, 0, 1290, 0, 1326, '#fff3da', '#d9bd92'), 0, rr(-10, 1290, 1100, 34, 4)); g.fillStyle = 'rgba(60,30,30,0.2)'; g.fillRect(0, 1324, 1080, 9); g.fillStyle = lin(g, 0, FLOOR - 70, 0, FLOOR, 'rgba(60,20,40,0)', 'rgba(60,20,40,0.34)'); g.fillRect(0, FLOOR - 70, 1080, 70);
    // Schatten des Tisches an der Wand, hintere Tischbeine
    g.fillStyle = 'rgba(30,20,50,0.2)'; g.beginPath(); g.roundRect(70, TY + 60, 440, 30, 14); g.fill(); g.fillStyle = lin(g, 0, TY + 40, 0, 1300, 'rgba(20,20,50,0.28)', 'rgba(20,20,50,0)'); g.fillRect(50, TY + 40, 460, 420); for (const x of [118, 414]) shape(g, lin(g, x, 0, x + 26, 0, '#b06a34', '#8a4c22'), 4, poly([[x, TY + 30], [x + 28, TY + 30], [x + 22, FLOOR], [x + 6, FLOOR]]));
    const vg = g.createRadialGradient(500, 850, 640, 500, 850, 1240); vg.addColorStop(0, 'rgba(10,8,40,0)'); vg.addColorStop(1, 'rgba(10,8,40,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, 1080, 1920);
  }
  function table(g) {
    shape(g, lin(g, 0, TY + 30, 0, TY + 70, '#c47a3e', '#9a5628'), 5, rr(64, TY + 24, 430, 44, 8)); for (const x of [62, 462]) shape(g, lin(g, x, 0, x + 36, 0, '#eba45e', '#c47a3e', '#94522a'), 5, poly([[x, TY + 30], [x + 36, TY + 30], [x + 29, FLOOR + 2], [x + 7, FLOOR + 2]]));
    shape(g, lin(g, 0, TY, 0, TY + 36, '#ffd091', '#e89a52', '#b3672f'), 6, rr(36, TY + 1, EX - 36, 35, 16)); g.save(); g.beginPath(); g.roundRect(36, TY + 1, EX - 36, 35, 16); g.clip(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(40, TY + 4, 480, 5); g.strokeStyle = 'rgba(120,60,20,0.3)'; g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const x = 60 + 66 * i, y = TY + 15 + 12 * H(i, 4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y + 5 * (H(i, 5) - 0.5), x + 40 + 40 * H(i, 6), y); g.stroke(); } g.restore();
  }
  /** Bodendielen; die Murmeln verschwinden beim Spülen dahinter. */
  function ground(g) {
    g.fillStyle = lin(g, 0, FLOOR, 0, 1920, '#b9743f', '#8f5230', '#5d3222'); g.fillRect(0, FLOOR, 1080, 380); g.strokeStyle = 'rgba(60,24,14,0.42)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 11; i++) { g.moveTo(540 + (i - 5) * 128, FLOOR); g.lineTo(540 + (i - 5) * 220, 1930); } for (const y of [1622, 1740]) { g.moveTo(-10, y); g.lineTo(1090, y); } g.stroke(); g.fillStyle = 'rgba(255,220,160,0.5)'; g.fillRect(0, FLOOR, 1080, 5); g.fillStyle = lin(g, 0, FLOOR, 0, 1620, 'rgba(255,214,140,0.24)', 'rgba(255,214,140,0)'); g.fillRect(0, FLOOR, 1080, 80);
    const vg = g.createRadialGradient(480, 1500, 260, 480, 1540, 900); vg.addColorStop(0, 'rgba(20,8,30,0)'); vg.addColorStop(1, 'rgba(20,8,30,0.55)'); g.fillStyle = vg; g.fillRect(0, FLOOR, 1080, 380);
  }
  function lamp(g) {
    g.strokeStyle = '#1b2d3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(180, -10); g.lineTo(180, 92); g.stroke(); shape(g, lin(g, 90, 0, 270, 0, '#ffb35c', '#ef6f4a', '#b8412f'), 6, (z) => { z.moveTo(150, 90); z.quadraticCurveTo(96, 110, 80, 176); z.lineTo(280, 176); z.quadraticCurveTo(264, 110, 210, 90); z.closePath(); }); shape(g, '#fff2b8', 0, ell(180, 178, 82, 12)); shape(g, 'rgba(255,255,255,0.5)', 0, ell(122, 134, 9, 26, 0.5));
  }
  /** Glasflächen: hinten zart, vorn Glanz und Rand. */
  const glassBox = (hw, h, r) => (z) => { z.moveTo(-hw - 8, -h); z.lineTo(-hw - 8, -r); z.quadraticCurveTo(-hw - 8, 0, -hw - 8 + r, 0); z.lineTo(hw + 8 - r, 0); z.quadraticCurveTo(hw + 8, 0, hw + 8, -r); z.lineTo(hw + 8, -h); };
  function star(g, x, y, r, col, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); shape(g, col, 7, (z) => { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = i % 2 ? r * 0.72 : r * (0.96 + 0.16 * H(i, 41)); z[i ? 'lineTo' : 'moveTo'](q * 1.45 * cos(a), q * 0.8 * sin(a)); } z.closePath(); }); g.restore(); }
  /** Pfote: kurzer Arm mit hellem Pfötchen, Spitze bei (x, y). */
  function arm(g, x0, y0, x, y, w = 34, tip = '#fffaf0', fur = '#f0a04c') {
    const line = '#4a2a22'; g.save(); g.lineCap = 'round'; for (const [lw, c] of [[w + 11, line], [w, fur]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x) / 2, Math.min(y0, y) - 6 + 14, x - w * 0.62, y); g.stroke(); }
    shape(g, tip, 5.5, ell(x - w * 0.6, y, w * 0.68, w * 0.62), line); g.strokeStyle = line; g.lineWidth = 3.5; g.beginPath(); for (const d of [-0.2, 0.2]) { g.moveTo(x - w * 0.14, y + d * w); g.lineTo(x + w * 0.06 - 4, y + d * w * 1.05); } g.stroke(); g.restore();
  }

  class Painter {
    constructor(sim, k = 1) { this.sim = sim; this.k = k; this.m = new A2.Marbles(k * 1.35); this.kept = new Map(); EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    sheet(key, f, y = 0, h = 1920) { let c = this.kept.get(key); if (!c) { c = cnv(1080 * this.k, h * this.k); const g = c.getContext('2d'); g._k = this.k; g.scale(this.k, this.k); g.translate(0, -y); f(g); this.kept.set(key, c); } return c; }
    ball(g, x, y, r, c, a) { const s = this.m.get(r, c); if (c % 3 === 0 && r > 9) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(s.cv, -s.h, -s.h, 2 * s.h, 2 * s.h); g.restore(); } else g.drawImage(s.cv, x - s.h, y - s.h, 2 * s.h, 2 * s.h); }
    /** Haken und Seil, solange etwas herabgelassen wird. */
    hook(g, x, y, t, t0, t1) { const up = 1400 * smooth((t - t1) / 0.6), Y = y - up; if (t < t0 || Y < -60) return; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(x, -20); g.lineTo(x, Y - 26); g.stroke(); g.strokeStyle = '#f7ead2'; g.lineWidth = 4; g.stroke(); shape(g, lin(g, 0, Y - 30, 0, Y, '#ffe07a', '#ffb81c', '#d8860e'), 5, rr(x - 24, Y - 30, 48, 28, 10)); for (const s of [-1, 1]) { g.lineCap = 'round'; for (const [w, c] of [[13, INK], [6, '#ffcf4a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x + s * 14, Y - 4); g.quadraticCurveTo(x + s * 30, Y + 8, x + s * 12, Y + 20); g.stroke(); } } }
    label(g, s, x, y, w, size) { shape(g, 'rgba(255,250,236,0.96)', 4, rr(x - w / 2, y - size * 0.62, w, size * 1.24, size * 0.24)); text(g, s, x, y, size, { lw: 0, col: INK, max: w - 14 }); }
    glass(g, front) {
      const { sim } = this, { item } = sim, t = sim.t; if (!item.k || item.k > 3 || item.y < -400 && item.k < 3) return; g.save(); g.translate(item.x, item.y); g.rotate(item.a);
      if (item.k === 1) { const { hw, h } = JOBS[1], p = glassBox(hw, h, 22); if (!front) { g.fillStyle = 'rgba(220,245,255,0.26)'; g.beginPath(); p(g); g.fill(); this.still(g, 10); } else { g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[11, 'rgba(24,40,70,0.75)'], [6, '#d8f3ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p(g); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.roundRect(-hw + 8, -h + 24, 12, h - 70, 6); g.fill(); shape(g, '#d8f3ff', 3, rr(-hw - 15, -h - 7, 2 * hw + 30, 13, 6), 'rgba(24,40,70,0.75)'); this.label(g, '50', 0, -h * 0.42, 84, 50); } }
      else if (item.k === 2) { const R = JOBS[2].R + 7, a0 = 36 * Math.PI / 180, arc = (z) => z.arc(0, 0, R, a0 - Math.PI / 2, 1.5 * Math.PI - a0); if (!front) { g.fillStyle = 'rgba(220,245,255,0.26)'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.save(); g.clip(); g.fillRect(-R, -R * cos(a0), 2 * R, 2 * R); g.restore(); this.still(g, 6.5); } else { g.lineCap = 'round'; for (const [w, c] of [[12, 'rgba(24,40,70,0.75)'], [7, '#d8f3ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); arc(g); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, R - 26, Math.PI * 1.02, Math.PI * 1.3); g.stroke(); shape(g, '#d8f3ff', 3, rr(-R * sin(a0) - 14, -R * cos(a0) - 9, 2 * R * sin(a0) + 28, 15, 7), 'rgba(24,40,70,0.75)'); this.label(g, '500', 0, 26, 170, 76); } }
      else { const { hw, h } = JOBS[3]; if (!front) { g.fillStyle = 'rgba(220,245,255,0.26)'; g.fillRect(-hw - 8, -h, 2 * hw + 16, h); const c = cos(item.a), s = sin(item.a); for (const [x, y, col] of sim.tank.list) if (item.y + y * c + x * s > -12) this.ball(g, x, y, 7, col, 0); } else { const p = glassBox(hw, h, 20); for (const [w, c] of [[16, 'rgba(24,40,70,0.8)'], [9, '#d8f3ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p(g); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(-hw + 14, -h, 26, h - 40); g.fillRect(-hw + 50, -h, 9, h - 40); for (const y of [-300, -640, -980, -1320]) shape(g, lin(g, 0, y - 13, 0, y + 13, '#ffe07a', '#ffb81c', '#d8860e'), 4, rr(-hw - 16, y - 13, 2 * hw + 32, 26, 8)); this.label(g, '5,000', 0, -470, 330, 128); this.crack(g, t); } }
      g.restore();
    }
    /** Murmeln, die beim Herablassen fest im Gefäß liegen. */
    still(g, r) { if (this.sim.load) for (const [x, y, c] of this.sim.load) this.ball(g, x, y, r, c, 0); }
    /** Sprünge im Glas der Säule, kurz bevor sie platzt. */
    crack(g, t) { const q = seg(t, A.TAP4, A.BURST); if (!q) return; g.save(); g.beginPath(); g.rect(-JOBS[3].hw - 4, -900, 2 * JOBS[3].hw + 8, 896); g.clip(); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[7, 'rgba(24,40,70,0.55)'], [3.5, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = c; for (let i = 0; i < 7; i++) { const L = clamp(q * 1.5 - 0.07 * i), a = -1.35 + 0.42 * i; if (!L) continue; g.beginPath(); let x = -JOBS[3].hw, y = -96; g.moveTo(x, y); for (let j = 1; j <= 5; j++) { x += L * 74 * cos(a + (H(i * 9 + j, 3) - 0.5) * 1.1); y += L * 74 * sin(a + (H(i * 9 + j, 4) - 0.5) * 1.1); g.lineTo(x, y); } g.stroke(); } } g.restore(); }
    /** Tasse, Eimer oder Wanne über PIPs Kopf. */
    net(g, k, x, y, front) {
      const { id, hw, h } = CATCH[k], b = y - HEAD, top = b - h; if (id === 'cup') { if (!front) shape(g, '#7a2430', 0, rr(x - hw, top, 2 * hw, h, 10)); else { g.lineCap = 'round'; for (const [w, c] of [[17, INK], [8, '#ff6b6b']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x + hw + 8, b - h * 0.5, 16, -1.3, 1.3); g.stroke(); } shape(g, lin(g, x - hw, 0, x + hw, 0, '#ff9a8a', '#f2545b', '#c2343f'), 5, (z) => { z.moveTo(x - hw - 7, top + 16); z.lineTo(x + hw + 7, top + 16); z.lineTo(x + hw + 5, b - 6); z.quadraticCurveTo(x + hw, b + 8, x + hw - 12, b + 8); z.lineTo(x - hw + 12, b + 8); z.quadraticCurveTo(x - hw, b + 8, x - hw - 5, b - 6); z.closePath(); }); shape(g, '#ffffff', 0, ell(x - 16, b - 20, 6, 13, 0.15)); shape(g, '#ffd9d2', 4, rr(x - hw - 11, top + 6, 2 * hw + 22, 13, 6)); } }
      else if (id === 'bucket') { if (!front) { shape(g, '#1f3f7a', 0, rr(x - hw, top, 2 * hw, h, 10)); } else { shape(g, lin(g, x - hw, 0, x + hw, 0, '#8fd0ff', '#3f8efc', '#2358b8'), 6, (z) => { z.moveTo(x - hw - 9, top + 34); z.lineTo(x + hw + 9, top + 34); z.lineTo(x + hw + 5, b + 2); z.quadraticCurveTo(x + hw, b + 9, x + hw - 12, b + 9); z.lineTo(x - hw + 12, b + 9); z.quadraticCurveTo(x - hw, b + 9, x - hw - 5, b + 2); z.closePath(); }); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.roundRect(x - hw + 12, top + 46, 15, h - 60, 7); g.fill(); shape(g, '#cfeaff', 5, rr(x - hw - 14, top + 20, 2 * hw + 28, 17, 8)); g.fillStyle = 'rgba(20,50,120,0.3)'; g.fillRect(x - hw - 2, b - 34, 2 * hw + 4, 9); } }
      else { if (!front) shape(g, '#6d7ea6', 0, rr(x - hw, top, 2 * hw, h, 26)); else { for (const s of [-1, 1]) shape(g, '#ffcf4a', 4, ell(x + s * (hw - 46), b + 14, 17, 13)); shape(g, lin(g, 0, top, 0, b, '#ffffff', '#e8eefc', '#b4c0de'), 6, (z) => { z.moveTo(x - hw - 9, top + 44); z.lineTo(x + hw + 9, top + 44); z.lineTo(x + hw + 7, b - 32); z.quadraticCurveTo(x + hw, b + 9, x + hw - 48, b + 9); z.lineTo(x - hw + 48, b + 9); z.quadraticCurveTo(x - hw, b + 9, x - hw - 7, b - 32); z.closePath(); }); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.roundRect(x - hw + 18, top + 62, 20, 46, 10); g.fill(); shape(g, '#ffffff', 5, rr(x - hw - 18, top + 28, 2 * hw + 36, 19, 9)); } }
    }
    /** Anzahl gefangener Murmeln als Schild am Gefäß. */
    count(g, k, x, y, a, len = 9) { if (a <= 0) return; const { sim } = this, { hw, h } = CATCH[k], s = `${A2.fmt(sim.caught[k])} / ${A2.fmt(JOBS[k].n)}`, w = 34 + s.length * 23, z = pop(a, 0.3) * clamp((len - a) * 8); if (z <= 0) return; g.save(); g.translate(x, k === 0 || k === 3 ? y - HEAD - h - 62 : y - HEAD - h * 0.4); g.scale(z, z); shape(g, '#2a1f48', 5, rr(-w / 2, -31, w, 62, 20)); text(g, s, 0, 0, 42, { lw: 0, col: '#ffe14a' }); g.restore(); }
    cat(g, t) {
      const { chonk: c, pawX } = this.sim, breath = 0.018 * wave(t, 9), flood = t > A.BURST; let o = { mood: 'awake', look: [0, 0.05], mouth: 'line' }, sx = 1 + breath, sy = 1 - breath, dy = 0, rot = 0;
      const say = (a, b) => t >= a && t < b;
      // Blick: erst das Ding, dann unschuldig in die Kamera
      if (say(0, A.EDGE1 + 0.1)) o.look = [0.05, 0]; if (say(A.EDGE1 + 0.1, A.IN2)) o.look = [0.75, 0.75]; if (say(A.IN2, A.PUSH2 - 0.3)) o.look = [0.7, -0.4 + 0.5 * seg(t, A.IN2, A.IN2 + 0.7)]; if (say(A.PUSH2 - 0.3, A.NO2 + 0.12)) o.look = [0, 0];
      if (say(A.NO2 + 0.12, A.NO2 + 0.75)) o = { mood: 'awake', look: [0.8, 0.7], mouth: 'line' }; if (say(A.NO2 + 0.75, A.EDGE2 + 0.15)) o = { mood: 'awake', look: [0, 0], brow: 0.45, mouth: 'line' }; if (say(A.EDGE2 + 0.15, A.DONE2 + 0.1)) o.look = [0.75, 0.6]; if (say(A.DONE2 + 0.1, A.IN3)) o = { mood: 'win', mouth: 'happy' };
      if (say(A.IN3, A.PUSH3 - 0.3)) o.look = [0.7, -0.3]; if (say(A.EDGE3 + 0.1, A.POKE3 - 0.35)) o = { mood: 'awake', look: [0.6 * sin((t - A.EDGE3) * TAU / 0.72), -0.7], mouth: 'line' }; if (say(A.POKE3 - 0.35, A.POKE3 + 0.12)) o = { mood: 'awake', look: [0, 0], brow: 0.4, mouth: 'line' }; if (say(A.POKE3 + 0.12, A.DONE3)) o.look = [0.75, 0.6]; if (say(A.DONE3, A.IN4)) o = { mood: 'win', mouth: 'happy' };
      if (say(A.IN4, A.LAND4 + 0.1)) o.look = [0.6, -0.9]; if (say(A.LAND4 - 0.05, A.LAND4 + 0.3)) dy = -22 * sin(seg(t, A.LAND4 - 0.05, A.LAND4 + 0.3) * Math.PI); if (say(A.PUSH4 - 0.1, A.TIRED4)) { o = { mood: 'awake', look: [0.8, 0], brow: 1, mouth: 'grit' }; rot = 0.1; sx = 1.04; sy = 0.96; } if (say(A.TIRED4, A.TAP4 - 0.45)) { o = { mood: 'sad', mouth: 'open', look: [0, 0.3] }; const q = 0.03 * sin((t - A.TIRED4) * 15); sx += q; sy -= q; } if (say(A.TAP4 - 0.45, A.TIP4 + 0.1)) o = { mood: 'awake', look: [0, 0], brow: 0.3, mouth: 'line' }; if (say(A.TIP4 + 0.1, A.BURST + 0.1)) o = { mood: 'awake', look: [0.7, -0.9], mouth: 'open' };
      if (flood) { rot = 0.09 * sin((t - A.BURST) * 3.1) * smooth((t - A.BURST) / 0.6) * (1 - smooth((t - A.FLUSH) / 0.8)); o = t < A.BURST + 0.95 ? { mood: 'fear', mouth: 'open' } : t < A.OOPS + 1.25 ? { mood: 'awake', look: [0, 0], mouth: 'line' } : t < A.FLUSH ? { mood: 'win', mouth: 'happy' } : t < A.SWEEP - 0.1 ? { mood: 'fear', mouth: 'open' } : t < A.IN1 ? { mood: 'awake', look: [0.7, 0.5], mouth: 'line' } : t < A.BACK1 + 0.1 ? { mood: 'awake', look: [0.65, -0.5 + 0.9 * seg(t, A.IN1, A.BACK1)], mouth: 'line' } : { mood: 'awake', look: [0.05, 0], mouth: 'line' }; }
      const y = c.y + dy; if (!flood || t > A.SWEEP + 0.3) shape(g, 'rgba(60,20,20,0.28)', 0, ell(c.x + 4, TY + 2, 84, 9));
      g.save(); g.translate(c.x, y + CR); g.rotate(rot); g.scale(sx, sy); A2.chonk(g, 0, -CR, CR, 0.4 + 0.02 * t, { noShadow: true, quiet: true, ...o }); g.restore();
      // Pfoten: eine schiebt, beide liegen sonst vorn
      const reach = pawX - (c.x + CR * 0.55), ph = t < A.IN2 ? TY - 20 : t < A.IN3 ? TY - 62 : t < A.IN4 ? TY - 108 : t < A.BURST ? TY - 78 : TY - 20;
      if (!flood || t > A.BACK1 - 0.12) { if (reach > 44) { arm(g, c.x + CR * 0.52, y + CR * 0.5, pawX, lerp(TY - 20, ph, clamp((reach - 44) / 60))); if (say(A.PUSH4 - 0.1, A.TIRED4)) arm(g, c.x + CR * 0.6, y + CR * 0.7, pawX + 2, ph + 58); } }
      this.o = o;
    }
    pip(g, t) {
      const { sim } = this, { pip: p } = sim, x = p.x, y = p.shown + (p.sag || 0), k = p.k, flood = t > A.BURST, run = [A.IN2, A.IN3, A.IN4].some((a) => t > a && t < a + 1.05), hop = run ? -16 * Math.abs(sin(t * 15)) : 0, say = (a, b) => t >= a && t < b; let o = { look: [-0.55, -0.9], mouth: 'line' };
      if (say(0, A.EDGE1)) o = { mood: 'fear', mouth: 'line', look: [-0.6, -0.9] }; if (say(A.EDGE1, A.DONE1)) o = { look: [-0.2, -0.95], mouth: 'open' }; if (say(A.DONE1, A.IN2)) o = { mood: 'win', mouth: 'happy', wag: 1 }; if (say(A.NO2, A.NO2 + 1.1)) o = { look: [-0.7, -0.8], mouth: 'open', brow: 0.7 }; if (say(A.EDGE2, A.DONE2)) o = { mood: 'fear', mouth: 'open' }; if (say(A.DONE2, A.IN3)) o = { mood: 'win', mouth: 'happy', wag: 1 };
      if (say(A.EDGE3, A.POKE3)) o = { mood: 'fear', mouth: 'open' }; if (say(A.POKE3, A.DONE3)) o = { mood: 'hit', mouth: 'grit' }; if (say(A.DONE3, A.IN4)) o = { mood: 'dizzy', mouth: 'open' }; if (say(A.LAND4 - 0.2, A.TIRED4)) o = { mood: 'fear', mouth: 'open' }; if (say(A.TIRED4, A.TAP4)) o = { mood: 'win', mouth: 'happy' }; if (say(A.TAP4, A.TAP4 + 0.2)) o = { look: [-0.7, -0.9], mouth: 'line' }; if (say(A.TAP4 + 0.2, A.OOPS)) o = { mood: 'fear', mouth: 'open' }; if (say(A.OOPS, A.GRAB)) o = { mood: 'dizzy', mouth: 'open' }; if (say(A.GRAB, A.IN1 - 0.1)) o = { look: [-0.2, -0.9], mouth: 'grit', brow: 0.8 }; if (t >= A.IN1 + 0.1) o = { mood: 'fear', mouth: 'line', look: [-0.6, -0.9] };
      const fy = y + hop, sq = Math.min(0.14, (p.sag || 0) * 0.012), hang = sim.hang; if (!flood || t > A.IN1) shape(g, 'rgba(50,16,20,0.3)', 0, ell(x, FLOOR - 2, 58, 8));
      const held = sim.held; this.net(g, k, x, fy, false); if (held && held.k === k) for (const [dx, dy, r, c, a] of held.list) this.ball(g, x + dx, fy + dy, r, c, a); this.frontNet = () => { this.net(g, k, x, fy, true); this.count(g, 0, x, fy, k === 0 && t < A.IN2 + 0.5 ? t - A.DONE1 : 0); this.count(g, 1, x, fy, k === 1 ? t - A.DONE2 : 0); this.count(g, 2, x, fy, k === 2 ? t - A.DONE3 : 0); this.count(g, 3, x - 96, fy, k === 3 && t > A.DONE4 ? t - A.DONE4 : 0, A.SWEEP - A.DONE4 + 0.3); };
      if (hang > 0.02 && t < A.FLUSH + 1.1) arm(g, x + 22, fy - 14, lerp(x + 40, CHAIN.x + 14, hang), lerp(fy - 60, CHAIN.y + 40, hang), 20, '#ffe2a6', '#e8a952');
      g.save(); g.translate(x, fy + PR); g.rotate(run ? 0.1 * (t - Math.floor(t) > 0 ? sin(t * 15) : 0) : 0); g.scale(1 + sq, 1 - sq); A2.pip(g, 0, -PR, PR, 0.3 + t * 0.4, { noShadow: true, bare: true, ...o }); g.restore();
      if (!hang) for (const s of [-1, 1]) shape(g, '#ffe2a6', 4.5, ell(x + s * PR * 0.82, fy - PR * 0.72, 12, 14), '#6b4326');
    }
    chain(g, t) {
      const pull = 26 * smooth((t - A.FLUSH) / 0.15) * (1 - smooth((t - A.FLUSH - 1.0) / 0.4)), y = CHAIN.y + pull, sw = 5 * wave(t, 6); g.save(); g.translate(CHAIN.x, -20); g.rotate(-sw / 700); g.strokeStyle = '#1b2d3a'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, y + 6); g.stroke(); g.setLineDash([13, 8]); g.strokeStyle = '#ffd96a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, y + 6); g.stroke(); g.setLineDash([]);
      shape(g, lin(g, -16, 0, 16, 0, '#ff9a8a', '#f2545b', '#b52f3c'), 5, rr(-17, y + 4, 34, 74, 16)); shape(g, 'rgba(255,255,255,0.6)', 0, rr(-9, y + 16, 7, 40, 3)); g.translate(0, y - 96); g.rotate(-0.05); shape(g, '#fff6e2', 5, rr(-62, -26, 124, 52, 12)); text(g, 'FLUSH', 0, 0, 36, { lw: 0, col: '#d8383f', max: 108 }); g.restore();
    }
    paint(g) {
      const { sim } = this, { w } = sim, t = sim.t, b = t - A.BURST, land = t - A.LAND4, q = land >= 0 && land < 0.4 ? 9 * (1 - land / 0.4) : b >= 0 && b < 0.8 ? 10 * (1 - b / 0.8) : t > A.TIP4 && b < 0 ? 1.6 : 0;
      g.save(); if (q) { g.translate(540 + q * sin(sim.step * 1.9), 960 + q * cos(sim.step * 1.6)); g.scale(1.02, 1.02); g.translate(-540, -960); }
      g.drawImage(this.sheet('back', back), 0, 0, 1080, 1920); this.chain(g, t); g.drawImage(this.sheet('table', table, 860, 700), 0, 860, 1080, 700);
      const s = sim.item; if (t < A.IN3) this.hook(g, 330, s.k === 1 && t < A.PUSH2 ? s.y - JOBS[1].h - 16 : TY - JOBS[1].h - 16, t, A.IN2, A.IN2 + 0.8); else if (t < A.IN4) this.hook(g, 388, t < A.PUSH3 ? s.y - 160 : TY - 340, t, A.IN3, A.IN3 + 0.87);
      if (t >= A.IN1) this.hook(g, 352, s.y - 30, t, A.IN1, A.BACK1);
      this.glass(g, false); this.pip(g, t);
      for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.y[i] > -30 && w.y[i] < FLOOR + 24) this.ball(g, w.x[i], w.y[i], w.r[i], w.c[i], w.a[i]);
      if (t >= A.IN1 && t < A.BACK1) this.ball(g, s.x, s.y, 18, sim.color, 0);
      this.glass(g, true); this.frontNet(); this.cat(g, t); if (b >= 0 && b < 0.7) this.shards(g, b);
      if (t > A.FLUSH) { const o = smooth((t - A.FLUSH) / 0.2) * (1 - smooth((t - A.IN1) / 0.3)); shape(g, '#1a0d18', 0, rr(-10, FLOOR - 16 * o, 1100, 20 * o + 2, 4)); }
      g.drawImage(this.sheet('ground', ground, 1530, 390), 0, 1530, 1080, 390); g.drawImage(this.sheet('lamp', lamp, 0, 200), 0, 0, 1080, 200); g.restore(); this.words(g, t);
    }
    /** Glasstücke der Säule, wenige und rund. */
    shards(g, b) { g.save(); g.globalAlpha = clamp((0.7 - b) * 5); for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = 490 + s * (240 + 420 * b * (0.3 + H(i, 3))), y = 60 + 800 * H(i, 4) - 240 * b + 900 * b * b; g.save(); g.translate(x, y); g.rotate(b * 6 * (H(i, 6) - 0.5) + i); shape(g, 'rgba(216,243,255,0.92)', 3.5, poly([[-13, -9], [11, -13], [15, 8], [-6, 13]]), 'rgba(24,40,70,0.7)'); g.restore(); } g.restore(); }
    words(g, t) {
      const e = clamp((2.35 - t) * 6), back = pop(t - (A.END - 0.42), 0.3), a = Math.max(e, t > 3 ? back : 0); if (a > 0) { text(g, "DON'T PUSH IT,", 560, 258, 112, { max: 800, sc: a, lw: 26 }); text(g, 'CHONK!', 560, 390, 158, { max: 760, sc: a, lw: 34, col: '#ffe14a' }); }
      const head = (s, a0, a1, y = 300) => { const z = t - a0; if (z > 0 && t < a1) { const k = pop(z, 0.3) * clamp((a1 - t) * 7); text(g, s, 560, y, 176, { sc: k, col: '#ffe14a', lw: 36, max: 720 }); text(g, 'MARBLES', 560, y + 122, 66, { sc: k, lw: 16, sp: 4 }); } };
      head('50', A.IN2 + 0.62, A.PUSH2 + 0.5); head('500', A.IN3 + 0.7, A.PUSH3 + 0.6);
      const bub = (s, x, y, tx, ty, a0, len, size) => { const z = t - a0; if (z > 0 && z < len) { g.save(); g.globalAlpha *= clamp((len - z) * 8); A2.bubble(g, s, x, y, tx, ty, z, size); g.restore(); } };
      bub('NO!', 868, 1180, 796, 1420, A.NO2, 1.1, 62); bub('NO NO NO!', 770, 1130, 760, 1420, A.EDGE3 + 0.4, 1.15, 54); bub('PHEW!', 850, 1270, 740, 1440, A.TIRED4 + 0.15, 1.0, 54);
      const c = this.sim.chonk; bub('OOPS.', clamp(c.x + 170, 300, 600), c.y - 170, c.x + 40, c.y - 70, A.OOPS, 1.3, 70);
      const p = this.sim.pip, z = t - A.BURST; if (z > 0.02 && z < 0.95) { const k = pop(z, 0.18) * clamp((0.95 - z) * 7); g.save(); g.translate(540, 470); g.rotate(-0.05); g.scale(k, k); star(g, 0, 0, 176, '#ff5a4e', 0.04); star(g, 0, 0, 144, '#ffd23a', -0.03); text(g, 'CRASH!', 0, 0, 116, { max: 420 }); g.restore(); }
    }
    dispose() { this.m.dispose(); for (const c of this.kept.values()) c.width = c.height = 1; this.kept.clear(); }
  }
  Object.assign(D, { Painter, makeRenderer: (ctx) => { class DontPushRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1080, c.world.h / 1920)); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1080, h / 1920); g.fillStyle = '#1b3440'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1080 * k) / 2, (h - 1920 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1080, 1920); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new DontPushRenderer(ctx); } });
})(typeof window !== 'undefined' ? window : globalThis);
