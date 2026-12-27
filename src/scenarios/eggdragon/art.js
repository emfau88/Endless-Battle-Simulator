/* Egg Into a Dragon · Zeichnungen (R59): Tal, Glasmaschine, Murmeln, Drache. Liest nur; hält keinen Zustand. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, A = EBS.TooMany.Art, { TAU, PIPES: P, D, DR, EGG, SP, DRUM, BOX, HEART } = E, { clamp, lerp, smooth, mix, H, lin, ell, rr } = A, INK = '#150c2e';
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rad = (g, x, y, r0, r1, ...c) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const { PARTS } = E, toDragon = (g) => { g.translate(DR.x, DR.y); g.scale(DR.s, DR.s); }, trace = (g, L) => { g.beginPath(); for (let i = 0; i < L.length; i += 2) g[i ? 'lineTo' : 'moveTo'](L[i][0], L[i][1]); const e = L[L.length - 1]; g.lineTo(e[0], e[1]); };
  const path = (g, [n, s]) => { g.beginPath(); D[n](g, s); };
  const clipIn = (g, p, f) => { g.save(); path(g, p); g.clip(); f(); g.restore(); };

  // ------------------------------------------------------------------ Drache: Farben je Ort (eigenes Maß)
  const BONES = (s) => [[[s * 392, 142], [s * 412, 270], [s * 428, 404]], [[s * 384, 150], [s * 372, 330], [s * 344, 468]], [[s * 372, 170], [s * 330, 380], [s * 264, 528]], [[s * 350, 210], [s * 270, 420], [s * 176, 592]]];
  const curve = (g, [a, b, c]) => { g.moveTo(...a); g.quadraticCurveTo(...b, ...c); };
  const HORN = [[112, 2, 190, 26], [84, 34, 184, 62], [62, 68, 170, 96]];
  function part(g, p) {
    const [n, s] = p, fill = (c) => { path(g, p); g.fillStyle = c; g.fill(); };
    if (n === 'wing') { fill(lin(g, 0, 130, 0, 620, '#ff8ad0', '#b45cf5', '#6a3fe0')); clipIn(g, p, () => { g.lineCap = 'round'; g.strokeStyle = '#4526a8'; g.lineWidth = 15; for (const b of BONES(s)) { g.beginPath(); curve(g, b); g.stroke(); } g.lineWidth = 30; g.beginPath(); g.moveTo(s * 84, 470); g.bezierCurveTo(s * 180, 440, s * 262, 360, s * 300, 262); g.bezierCurveTo(s * 316, 214, s * 346, 172, s * 380, 140); g.stroke(); }); }
    if (n === 'horn') { fill(lin(g, 0, -20, 0, 150, '#fff6cf', '#ffcf4a')); clipIn(g, p, () => { g.strokeStyle = '#e09a22'; g.lineWidth = 9; for (const [a, b, c, d] of HORN) { g.beginPath(); g.moveTo(s * a, b); g.lineTo(s * c, d); g.stroke(); } }); }
    if (n === 'crest') fill(lin(g, 0, 20, 0, 110, '#ffb84a', '#ff7a3c'));
    if (n === 'frill') { fill(lin(g, s * 150, 0, s * 266, 0, '#ff7a3c', '#ffb84a')); clipIn(g, p, () => { g.strokeStyle = '#d6492c'; g.lineWidth = 9; for (const y of [262, 296]) { g.beginPath(); g.moveTo(s * 150, 240); g.lineTo(s * 262, y); g.stroke(); } }); }
    if (n === 'tail') { fill(lin(g, 60, 0, 420, 0, '#1f9e6a', '#38cf7e')); clipIn(g, p, () => { g.fillStyle = '#ff8a3c'; g.fillRect(290, 590, 180, 128); g.strokeStyle = '#ffe9a6'; g.lineWidth = 20; g.beginPath(); g.moveTo(120, 836); g.bezierCurveTo(260, 880, 392, 850, 398, 716); g.stroke(); g.strokeStyle = '#d6492c'; g.lineWidth = 9; g.beginPath(); g.moveTo(382, 616); g.lineTo(382, 712); g.stroke(); }); }
    if (n === 'body') { fill(lin(g, 0, 330, 0, 832, '#1c9a66', '#36cf80', '#1fa46b')); clipIn(g, p, () => { g.fillStyle = '#fff0b4'; g.beginPath(); g.ellipse(0, 640, 104, 200, 0, 0, TAU); g.fill(); g.save(); g.clip(); g.strokeStyle = '#eebf5c'; g.lineWidth = 10; for (let y = 490; y < 840; y += 50) { g.beginPath(); g.moveTo(-120, y - 12); g.quadraticCurveTo(0, y + 18, 120, y - 12); g.stroke(); } g.restore(); for (const q of [-1, 1]) { g.fillStyle = '#48e092'; g.strokeStyle = '#0f6b4a'; g.lineWidth = 8; g.beginPath(); g.ellipse(q * 104, 606, 34, 62, q * 0.7, 0, TAU); g.fill(); g.stroke(); } }); }
    if (n === 'foot') { fill(lin(g, 0, 756, 0, 856, '#5aeb9e', '#28b274')); clipIn(g, p, () => { g.fillStyle = '#fff6cf'; for (const q of [-48, 0, 48]) { g.beginPath(); g.ellipse(s * 114 + q, 842, 15, 20, 0, 0, TAU); g.fill(); } }); }
    if (n === 'head') { fill(lin(g, 0, 90, 0, 380, '#5cf0a0', '#34cd7e', '#25b070')); clipIn(g, p, () => {
      g.fillStyle = '#b8f8bc'; g.beginPath(); g.ellipse(0, 334, 108, 58, 0, 0, TAU); g.fill(); g.fillStyle = '#ff8fa8'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 142, 312, 27, 18, 0, 0, TAU); g.fill(); } }); }
  }
  /** Feine Striche auf dem Drachen; wake 0 schläft … 1 wach. */
  function ink(g, p, col, wake, t = 0) {
    const [n, s] = p; g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = 6; path(g, p); g.stroke();
    if (n === 'wing') { g.lineWidth = 4; for (const b of BONES(s)) { g.beginPath(); curve(g, b); g.stroke(); } }
    if (n === 'horn') clipIn(g, p, () => { g.lineWidth = 4; for (const [a, b, c, d] of HORN) { g.beginPath(); g.moveTo(s * a, b); g.lineTo(s * c, d); g.stroke(); } });
    if (n === 'body') { const arms = () => { for (const q of [-1, 1]) { g.moveTo(q * 104 + 34 * Math.cos(q * 0.7), 606 + 34 * Math.sin(q * 0.7)); g.ellipse(q * 104, 606, 34, 62, q * 0.7, 0, TAU); } }; clipIn(g, p, () => { g.lineWidth = 5; g.beginPath(); arms(); g.stroke(); }); g.beginPath(); g.rect(-400, 300, 800, 600); arms(); g.clip('evenodd');   // der Bauch liegt hinter den Armen
      g.lineWidth = 4; g.beginPath(); g.ellipse(0, 640, 104, 200, 0, 0, TAU); g.stroke(); g.save(); g.beginPath(); g.ellipse(0, 640, 104, 200, 0, 0, TAU); g.clip(); for (let y = 490; y < 840; y += 50) { g.beginPath(); g.moveTo(-120, y - 12); g.quadraticCurveTo(0, y + 18, 120, y - 12); g.stroke(); } g.restore(); }
    if (n === 'foot') { g.lineWidth = 5; for (const q of [-24, 24]) { g.beginPath(); g.moveTo(s * 114 + q, 822); g.lineTo(s * 114 + q, 850); g.stroke(); } }
    if (n === 'head') {
      g.fillStyle = col; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 27, 306, 7, 10, q * 0.4, 0, TAU); g.fill(); }
      if (wake < 0.5) { g.lineWidth = 8; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 82, 226, 38, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); g.lineWidth = 6; for (const a of [0.24, 0.5, 0.76]) { g.beginPath(); g.moveTo(q * 82 + 38 * Math.cos(a * Math.PI), 226 + 38 * Math.sin(a * Math.PI)); g.lineTo(q * 82 + 53 * Math.cos(a * Math.PI), 226 + 53 * Math.sin(a * Math.PI)); g.stroke(); } g.lineWidth = 8; } g.lineWidth = 6; g.beginPath(); g.arc(0, 318, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    }
    g.restore();
  }
  /** Gesicht: open 0 zu … 1 offen, look [x, y], mouth 0 zu … 1 weit offen, smile lächeln. */
  function face(g, { open = 1, look = [0, 0], mouth = 1, brow = 0 } = {}) {
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 82, 226); if (open < 0.08) { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 38, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); g.lineWidth = 6; for (const a of [0.24, 0.5, 0.76]) { g.beginPath(); g.moveTo(38 * Math.cos(a * Math.PI), 38 * Math.sin(a * Math.PI)); g.lineTo(53 * Math.cos(a * Math.PI), 53 * Math.sin(a * Math.PI)); g.stroke(); } g.restore(); continue; }
      g.scale(1, open); A.shape(g, '#ffffff', 7, ell(0, 0, 52, 60), INK); g.save(); g.beginPath(); g.ellipse(0, 0, 51, 59, 0, 0, TAU); g.clip(); const X = look[0] * 16, Y = 6 + look[1] * 16; g.fillStyle = rad(g, X, Y + 2, 4, 48, '#ffe45c', '#ff9a1f', '#d9480f'); g.beginPath(); g.ellipse(X, Y, 40, 46, 0, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(X, Y + 2, 20, 32, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,8,46,0.28)'; g.fillRect(-60, -62, 120, 26); g.restore();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X - 14, Y - 20, 14, 17, 0.3, 0, TAU); g.fill(); g.beginPath(); g.arc(X + 14, Y + 20, 7, 0, TAU); g.fill(); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = '#0f6b4a'; g.beginPath(); g.moveTo(-s * 40, -66 - brow * 8 * s * s); g.quadraticCurveTo(0, -88 - brow * 10, s * 48, -64); g.stroke(); g.restore();
    }
    const d = 336 + 56 * mouth; if (mouth < 0.12) { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(-46, 326); g.quadraticCurveTo(0, 362, 46, 326); g.stroke(); return; }
    A.shape(g, '#7a1236', 7, (z) => { z.moveTo(-62, 322); z.quadraticCurveTo(0, 340, 62, 322); z.bezierCurveTo(56, d, -56, d, -62, 322); z.closePath(); }, INK); g.save(); g.beginPath(); g.moveTo(-60, 324); g.quadraticCurveTo(0, 342, 60, 324); g.bezierCurveTo(54, d - 2, -54, d - 2, -60, 324); g.clip(); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(0, d - 10, 36, 22, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 50, 322); g.lineTo(q * 40, 322 + 26 * mouth); g.lineTo(q * 26, 326); g.fill(); } g.restore();
  }

  // ------------------------------------------------------------------ Murmelfarben aus dem Endstand
  const COL = ['#ff8ad0', '#d673ea', '#b45cf5', '#8a4eea', '#6a3fe0', '#4526a8', '#fff6cf', '#ffe48c', '#ffcf4a', '#e09a22', '#ff7a3c', '#ffb84a', '#d6492c', '#1c9a66', '#2bb873', '#36cf80', '#5cf0a0', '#0f6b4a', '#b8f8bc', '#ff8fa8', '#fff0b4', '#eebf5c'];
  const RGB = COL.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  /** Der Lauf ist bekannt: Jede Murmel trägt von Anfang an die Farbe ihres letzten Platzes. So entsteht das Bild von selbst. */
  function colours(h, n) {
    const col = new Uint8Array(n); if (!h) { for (let i = 0; i < n; i++) col[i] = [0, 2, 4, 8, 10, 14, 16, 20][Math.floor(H(i, 7) * 8)]; return col; }
    const c = cnv(1920, 1080), g = c.getContext('2d', { willReadFrequently: true }); toDragon(g); for (const p of PARTS) part(g, p); const d = g.getImageData(0, 0, 1920, 1080).data;
    for (let i = 0; i < n; i++) {
      const x = Math.round(h.x[i]), y = Math.round(h.y[i]); let o = (y * 1920 + x) * 4; if (d[o + 3] < 250) for (let r = 1, f = false; r < 6 && !f; r++) for (let a = 0; a < 8 && !f; a++) { const q = ((y + Math.round(r * Math.sin(a * 0.785))) * 1920 + x + Math.round(r * Math.cos(a * 0.785))) * 4; if (d[q + 3] >= 250) { o = q; f = true; } }
      const jit = (H(i, 3) - 0.5) * 26; let b = 0, bd = 1e9; RGB.forEach((q, k) => { const v = (q[0] - d[o] - jit) ** 2 + (q[1] - d[o + 1] - jit) ** 2 + (q[2] - d[o + 2] - jit) ** 2; if (v < bd) { bd = v; b = k; } }); col[i] = b;
    }
    return col;
  }
  // ------------------------------------------------------------------ Hintergrund: Drachental in der Dämmerung, weich und ruhig
  /** Drei Tageszeiten; der Renderer blendet langsam von einer zur nächsten. */
  const SKY = [
    { sky: ['#171242', '#3a2467', '#7a3c78', '#d27a72'], star: 0.55, r: [['#6b3f88', '#a8566f'], ['#472d6e', '#7a4068'], ['#2c1c52', '#4a2a55']], halo: '255,190,150', ground: ['#3b2558', '#1a1034', '255,190,160'] },
    { sky: ['#070a26', '#111a4a', '#1f2f6e', '#3b4c90'], star: 1, r: [['#2a3a7c', '#3c4c8c'], ['#1d2860', '#2b3970'], ['#121a44', '#1f2a58']], halo: '150,180,255', ground: ['#222a5c', '#0d1130', '160,190,255'], moon: true },
    { sky: ['#3a4aa8', '#7f77d0', '#f2a08c', '#ffdc9a'], star: 0.12, r: [['#8f78c8', '#e8a49a'], ['#6a5ab0', '#b87f98'], ['#453a86', '#7d5c8c']], halo: '255,226,160', ground: ['#5c4488', '#2c1f52', '255,226,180'], sun: true },
  ];
  function backdrop(g, k, tone = 0) {
    const S = SKY[tone]; g.fillStyle = lin(g, 0, 0, 0, 1080, ...S.sky); g.fillRect(0, 0, 1920, 1080);
    if (S.moon) { g.fillStyle = rad(g, 1130, 250, 20, 330, 'rgba(210,225,255,0.4)', 'rgba(150,180,255,0)'); g.fillRect(780, 0, 700, 620); g.fillStyle = rad(g, 1118, 238, 4, 62, '#ffffff', '#dfe8ff', '#b9c8f2'); g.beginPath(); g.arc(1130, 250, 54, 0, TAU); g.fill(); g.fillStyle = 'rgba(140,160,210,0.4)'; for (const [x, y, r] of [[1112, 238, 10], [1148, 262, 14], [1138, 226, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
    if (S.sun) { g.fillStyle = rad(g, 1130, 760, 30, 620, 'rgba(255,240,190,0.95)', 'rgba(255,200,130,0.35)', 'rgba(255,190,130,0)'); g.fillRect(400, 100, 1460, 980); }
    for (let i = 0; i < 130; i++) { const s = 0.6 + 1.5 * H(i, 4) ** 3; g.fillStyle = `rgba(255,240,220,${S.star * (0.35 + 0.65 * H(i, 5))})`; g.beginPath(); g.arc(1920 * H(i, 1), 560 * H(i, 2), s, 0, TAU); g.fill(); }
    g.fillStyle = rad(g, 1512, 480, 40, 620, `rgba(${S.halo},0.5)`, `rgba(${S.halo},0.16)`, `rgba(${S.halo},0)`); g.fillRect(800, 0, 1120, 1080); g.fillStyle = rad(g, 285, 380, 40, 520, 'rgba(150,130,255,0.42)', 'rgba(120,90,230,0.14)', 'rgba(100,80,220,0)'); g.fillRect(0, 0, 860, 1000);
    const ridge = (y, amp, seed, c0, c1, blur, step) => { g.save(); g.filter = `blur(${blur * k}px)`; g.fillStyle = lin(g, 0, y - amp, 0, 1080, c0, c1); g.beginPath(); g.moveTo(-60, 1140); for (let x = -60, i = 0; x <= 1980; x += step, i++) g.lineTo(x, y - amp * (0.25 + 0.75 * H(i, seed)) * (i % 2 ? 1 : 0.35)); g.lineTo(1980, 1140); g.fill(); g.restore(); };
    ridge(800, 330, 21, ...S.r[0], 7, 130); ridge(900, 230, 22, ...S.r[1], 5, 105); ridge(990, 130, 23, ...S.r[2], 3.5, 90);
    g.save(); g.filter = `blur(${3 * k}px)`; g.fillStyle = S.r[2][0]; for (const [x, w, h] of [[652, 34, 190], [700, 46, 250], [752, 30, 170]]) { g.fillRect(x, 960 - h, w, h + 60); g.beginPath(); g.moveTo(x - 8, 960 - h); g.lineTo(x + w / 2, 960 - h - 62); g.lineTo(x + w + 8, 960 - h); g.fill(); } g.fillStyle = '#ffcf7a'; for (const [x, y] of [[665, 830], [716, 770], [716, 830], [762, 850]]) g.fillRect(x, y, 9, 15); g.restore();
    g.fillStyle = lin(g, 0, 1010, 0, 1080, S.ground[0], S.ground[1]); g.fillRect(0, 1022, 1920, 58); g.fillStyle = `rgba(${S.ground[2]},0.35)`; g.fillRect(0, 1022, 1920, 3); g.fillStyle = 'rgba(10,5,30,0.25)'; for (let i = 0; i < 26; i++) g.fillRect(i * 78 + (i % 2) * 8, 1025, 3, 55);
    const v = g.createRadialGradient(960, 520, 560, 960, 540, 1180); v.addColorStop(0, 'rgba(10,4,30,0)'); v.addColorStop(1, 'rgba(10,4,30,0.5)'); g.fillStyle = v; g.fillRect(0, 0, 1920, 1080);
  }

  // ------------------------------------------------------------------ Glas und Messing
  const VESSEL = [(g) => E.eggPath(g), (g) => E.boxPath(g), (g) => g.arc(DRUM.x, DRUM.y, DRUM.r, 0, TAU)];
  function each(g, w, what) {   // Umrisse um w verbreitert: 'machine', 'dragon' oder 'drop'
    g.lineJoin = 'round'; g.lineCap = 'butt';
    if (what === 'dragon') { g.save(); toDragon(g); for (const p of PARTS) { path(g, p); g.fill(); if (w) { g.lineWidth = 2 * w / DR.s; g.stroke(); } } g.restore(); return; }
    if (what === 'drop') { g.beginPath(); g.moveTo(E.DROP.x, E.DROP.y0); g.lineTo(E.DROP.x, E.DROP.y1 - 6); g.lineWidth = E.DROP.w + 2 * w; g.stroke(); return; }
    for (const n in P) { trace(g, P[n].L); g.lineWidth = P[n].w + 2 * w; g.stroke(); } for (const f of VESSEL) { g.beginPath(); f(g); g.fill(); if (w) { g.lineWidth = 2 * w; g.stroke(); } }
  }
  /** Glaswand mit Loch (rim) und dunkler Innenraum (back). */
  function shell(k, what) {
    const c = cnv(1920 * k, 1080 * k), g = c.getContext('2d'); g.scale(k, k); const pass = (w, col) => { g.fillStyle = g.strokeStyle = col; each(g, w, what); };
    pass(7.5, INK); pass(5.5, lin(g, 0, 40, 0, 1010, '#e9f1ff', '#a9b8f2', '#8f86d8', '#d9c6ff')); pass(2.2, '#5a55a0'); g.globalCompositeOperation = 'destination-out'; pass(0, '#000'); if (what === 'machine') { g.lineCap = 'butt'; g.lineWidth = 24; g.beginPath(); g.moveTo(E.PLUG.hatch, 738); g.lineTo(E.PLUG.hatch, 758); g.stroke(); for (let i = 0; i < E.spX.length; i++) { g.lineWidth = P['sp' + i].w; g.beginPath(); g.moveTo(E.spX[i], E.spY[i]); g.lineTo(E.spX[i], E.spY[i] + 20); g.stroke(); } }
    const b = cnv(c.width, c.height), h = b.getContext('2d'); h.scale(k, k); h.fillStyle = h.strokeStyle = '#120a2c'; each(h, 0, what); h.globalCompositeOperation = 'source-atop'; const glow = (x, y, r, a) => { h.fillStyle = rad(h, x, y, 20, r, `rgba(120,110,235,${a})`, 'rgba(120,100,230,0)'); h.fillRect(x - r, y - r, 2 * r, 2 * r); }; glow(285, 330, 330, 0.38); glow(1512, 600, 420, 0.34); glow(DRUM.x, DRUM.y, 160, 0.3);
    return { rim: c, back: b };
  }
  const brass = (g, x, y, w, h) => lin(g, x, y, x + w, y + h, '#7a4a18', '#f0bd52', '#fff0b0', '#d8932c', '#6e4014');
  function clamps(g) {
    const ring = (x, y, w, a) => { g.save(); g.translate(x, y); g.rotate(a); A.shape(g, brass(g, -w / 2, 0, w, 0), 2, rr(-w / 2, -7, w, 14, 5), INK); g.restore(); };
    ring(285, 700, 44, 0); ring(285, 742, 44, 0); ring(285, 972, 44, 0); ring(830, 902, 42, 0); ring(830, 938, 42, 0); ring(830, 586, 56, 0);
    for (const y of [240, 470, 700, 900]) ring(575, y, 40, 0); for (const y of [200, 420, 640, 860]) ring(1085, y, 40, 0); for (const x of [420, 930]) ring(x, 992, 40, Math.PI / 2); ring(690, 120, 40, Math.PI / 2); for (const x of [1160, 1306, 1572, 1730]) ring(x, E.TOP, 40, Math.PI / 2);
    ring(E.XR, E.TOP + 46, 40, 0); for (const y of [330, 520]) ring(E.XR, y, 32, 0); E.spX.forEach((x, i) => ring(x, E.spY[i] - 6, 32, 0));
  }
  /** Klappen über den Einfüllrohren: zu liegen sie flach im Rohr, offen stehen sie hoch und lenken alles nach unten. */
  function flaps(g, open, live) {
    for (let i = 0; i < 5; i++) { const x = E.spX[i], up = open[i], y = E.TOP + E.W / 2; g.save(); g.lineCap = 'round'; g.translate(x + 10, y); g.rotate(up ? -Math.PI / 2 : Math.PI); for (const [w, c] of [[6, INK], [3, up ? '#ffd76a' : '#b98a3a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(19, 0); g.stroke(); } g.restore();
      g.fillStyle = INK; g.beginPath(); g.arc(x, 72, 6.5, 0, TAU); g.fill(); g.fillStyle = up && live ? '#8ff0c0' : '#4a3f86'; g.beginPath(); g.arc(x, 72, 4.4, 0, TAU); g.fill(); }
  }
  function stands(g) {   // Halterungen hinter dem Glas
    const leg = (pts, w) => { for (const [d, c] of [[7, INK], [0, brass(g, pts[0][0] - 20, 0, 60, 0)]]) { g.strokeStyle = c; g.lineWidth = w + d; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } };
    for (const s of [-1, 1]) { leg([[285 + s * 205, 540], [285 + s * 222, 640], [285 + s * 222, 1026]], 15); leg([[SP.x + s * 124, 200], [SP.x + s * 124, 1026]], 13); } leg([[72, 1000], [498, 1000]], 9); leg([[SP.x - 124, 512], [SP.x + 124, 512]], 11);
    A.shape(g, lin(g, 0, 928, 0, 1026, '#ffe39a', '#d8932c', '#7a4a18'), 4, (z) => { z.moveTo(1330, 936); z.lineTo(1700, 936); z.lineTo(1748, 1026); z.lineTo(1282, 1026); z.closePath(); }, INK); g.fillStyle = 'rgba(60,24,10,0.35)'; g.fillRect(1318, 966, 394, 6); for (const x of [1372, 1442, 1512, 1582, 1652]) { g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(x, 996, 7, 0, TAU); g.fill(); }
  }
  function shine(g) {   // Spiegelungen auf dem Glas
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2.6; for (const n in P) { if (n.startsWith('sp')) continue; const L = P[n].L, o = P[n].w * 0.3; let on = false; g.beginPath(); for (let i = 3; i < L.length - 3; i += 2) { const dx = L[i + 3][0] - L[i - 3][0], dy = L[i + 3][1] - L[i - 3][1], l = Math.hypot(dx, dy) || 1; if (i % 74 > 50) { on = false; continue; } g[on ? 'lineTo' : 'moveTo'](L[i][0] + dy / l * o, L[i][1] - dx / l * o); on = true; } g.stroke(); }
    const e = g.createLinearGradient(80, 100, 300, 300); e.addColorStop(0, 'rgba(255,255,255,0.5)'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = e; g.lineWidth = 26; g.beginPath(); g.ellipse(285, 392, 196, 276, 0, 1.08 * Math.PI, 1.4 * Math.PI); g.stroke(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(285, 392, 214, 284, 0, 0.1 * Math.PI, 0.26 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 13; g.beginPath(); g.arc(DRUM.x, DRUM.y, DRUM.r - 17, 1.1 * Math.PI, 1.4 * Math.PI); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(DRUM.x, DRUM.y, DRUM.r - 12, 0.12 * Math.PI, 0.3 * Math.PI); g.stroke(); g.restore();
  }
  function pegs(g) { for (const [x, y, r] of E.PEGS) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 0.6, 0, TAU); g.fill(); g.fillStyle = rad(g, x - 1.5, y - 1.8, 0.3, r + 0.5, '#fff6cf', '#f0bd52', '#a8661c'); g.beginPath(); g.arc(x, y, r - 0.6, 0, TAU); g.fill(); } }
  function drum(g, t) {
    for (let k = 0; k < DRUM.arms; k++) { const a = DRUM.om * t + k * TAU / DRUM.arms; g.save(); g.translate(DRUM.x, DRUM.y); g.rotate(a); A.shape(g, lin(g, 0, -6, 0, 6, '#fff0b0', '#e2a23a', '#8a5418'), 1.6, rr(0, -5, DRUM.len + 4, 10, 5), INK); g.restore(); }
    A.shape(g, rad(g, DRUM.x - 6, DRUM.y - 8, 2, 28, '#fff6cf', '#f0bd52', '#8a5418'), 3, ell(DRUM.x, DRUM.y, 24, 24), INK); A.shape(g, '#8a5418', 0, ell(DRUM.x, DRUM.y, 8, 8));
  }
  // ------------------------------------------------------------------ Requisiten
  const { DROP, FLOOR, PLUG } = E, sin = Math.sin, cos = Math.cos, pop = A.pop;
  /** Herzfassung in der Brust: leer mit ruhig pulsierendem Ring, später mit Murmel. */
  function socket(g, t, call = 0) { const { x, y, r } = HEART, p = 0.5 + 0.5 * sin(t * 2.2); g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 2.5, 0, TAU); g.fill(); g.fillStyle = brass(g, x - r, y - r, 2 * r, 2 * r); g.beginPath(); g.arc(x, y, r + 0.5, 0, TAU); g.fill(); g.fillStyle = rad(g, x, y - 3, 1, r - 3, '#0d0722', '#241553'); g.beginPath(); g.arc(x, y, r - 4, 0, TAU); g.fill(); g.strokeStyle = `rgba(255,214,90,${0.35 + 0.4 * p + 0.25 * call})`; g.lineWidth = 1.8; g.setLineDash([4.5, 4.5]); g.beginPath(); g.arc(x, y, r - 7, t * 0.5, t * 0.5 + TAU); g.stroke(); g.setLineDash([]); if (call) { g.strokeStyle = `rgba(255,224,120,${call * (1 - (t % 1))})`; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 4 + 46 * (t % 1), 0, TAU); g.stroke(); } }
  /** Das goldene Herz: große Goldmurmel. */
  function heart(g, x, y, r, t, glow = 0.6) {
    if (glow > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, x, y, r * 0.5, r * (3 + 0.3 * sin(t * 3)), `rgba(255,205,80,${0.6 * glow})`, `rgba(255,150,60,${0.2 * glow})`, 'rgba(255,130,60,0)'); g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.restore(); }
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = rad(g, x - r * 0.3, y - r * 0.35, r * 0.05, r * 1.1, '#fffbe0', '#ffd64a', '#e8901a'); g.beginPath(); g.arc(x, y, r * 0.88, 0, TAU); g.fill();
    g.save(); g.translate(x, y + r * 0.06); g.scale(r * 0.5, r * 0.5); g.fillStyle = 'rgba(214,72,44,0.85)'; g.beginPath(); g.moveTo(0, 0.85); g.bezierCurveTo(-1.5, -0.2, -0.75, -1.05, 0, -0.4); g.bezierCurveTo(0.75, -1.05, 1.5, -0.2, 0, 0.85); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(x - r * 0.36, y - r * 0.46, r * 0.24, r * 0.15, -0.7, 0, TAU); g.fill();
  }
  function wool(g, x, y, r, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r + r * 0.09, 0, TAU); g.fill(); g.fillStyle = rad(g, -r * 0.3, -r * 0.3, 0, r * 1.2, '#ff9ab8', '#ff4f7e', '#c92558'); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, r * 0.93, 0, TAU); g.clip(); g.strokeStyle = 'rgba(255,214,226,0.85)'; g.lineWidth = r * 0.09; for (const [a, o] of [[0.3, -0.5], [0.3, 0], [0.3, 0.5], [1.5, -0.45], [1.5, 0.1], [1.5, 0.6]]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, o * r, r * 1.05, r * 0.36, 0, 0, Math.PI); g.stroke(); g.restore(); } g.restore(); }
  /** Hebel am Boden; a 0 zu … 1 offen. */
  function lever(g, x, a) { g.save(); g.translate(x, 1024); A.shape(g, brass(g, -30, -20, 60, 20), 3.5, rr(-30, -20, 60, 22, 7), INK); g.save(); g.translate(0, -18); g.rotate(-0.62 + 1.24 * a); A.shape(g, brass(g, -5, 0, 10, 0), 3, rr(-4.5, -84, 9, 86, 4), INK); A.shape(g, rad(g, -4, -92, 1, 17, '#ffd0d8', '#ff4f6a', '#b81f40'), 3, ell(0, -88, 14, 14), INK); g.restore(); A.shape(g, brass(g, -14, -30, 28, 20), 3, ell(0, -18, 13, 13), INK); g.restore(); }
  /** Schieber im Hals des Eis. */
  function valve(g, a) { const y = 692, off = 34 * a; A.shape(g, lin(g, 0, y - 4, 0, y + 4, '#ffd0d8', '#ff4f6a', '#a81f3c'), 2.4, rr(272 + off, y - 3.5, 44, 7, 3), INK); A.shape(g, '#ff4f6a', 2.6, ell(322 + off, y, 9, 9), INK); }
  function ladder(g, x, y0, y1) { for (const [w, c] of [[9, INK], [5, '#d99a45']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (const s of [-17, 17]) { g.moveTo(x + s, y0); g.lineTo(x + s, y1); } for (let y = y0 + 16; y < y1 - 4; y += 26) { g.moveTo(x - 17, y); g.lineTo(x + 17, y); } g.stroke(); } }
  function hammer(g, x, y, rot, s = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); A.shape(g, '#c98a48', 2.6, rr(-3.5, -36, 7, 44, 3), INK); A.shape(g, lin(g, 0, -50, 0, -30, '#eef3ff', '#9fb0d6'), 2.8, rr(-19, -50, 38, 20, 5), INK); g.restore(); }
  function cushion(g, x, y, w, squash = 0) { g.save(); g.translate(x, y); g.scale(1 + 0.08 * squash, 1 - 0.35 * squash); A.shape(g, lin(g, 0, -20, 0, 6, '#8f6bff', '#5a37c8'), 3, (z) => { z.moveTo(-w, 0); z.quadraticCurveTo(-w * 0.9, -20, -w * 0.4, -17); z.quadraticCurveTo(0, -12, w * 0.4, -17); z.quadraticCurveTo(w * 0.9, -20, w, 0); z.quadraticCurveTo(0, 9, -w, 0); z.closePath(); }, INK); for (const s of [-1, 1]) A.shape(g, '#ffcf4a', 2, ell(s * w, -2, 4.5, 4.5), INK); g.restore(); }
  /** Feuerstoß auf die Kamera zu, a Sekunden alt: Ballen wachsen und zerfallen in Funken. */
  function fire(g, x, y, a, k = 1) {
    if (a < 0 || a > 2.6) return; const grow = Math.min(1, a / 0.55), die = clamp((a - 0.85) / 0.6, 0, 1); g.save();
    if (die < 1) for (const [c, q, n] of [['#8f1f24', 1.07, 11], ['#e2452a', 1, 11], ['#ff7a2c', 0.84, 10], ['#ffb43a', 0.65, 9], ['#ffe98a', 0.43, 8], ['#fffbe6', 0.22, 7]]) {   // runde, wallende Ballen
      const R = k * (22 + 205 * smooth(grow)) * q * (1 - 0.4 * die); g.globalAlpha = 1 - die * die; g.fillStyle = c; g.beginPath(); g.arc(x, y + R * 0.24, R * 0.78, 0, TAU); g.fill(); for (let i = 0; i < n; i++) { const b = i / n * TAU + q * 4 + a * 0.5, w = R * (0.68 + 0.07 * sin(a * 9 + i * 2.4)); g.beginPath(); g.arc(x + w * cos(b), y + w * 0.94 * sin(b) + R * 0.24, R * (0.36 + 0.06 * sin(i * 5.1 + a * 7)), 0, TAU); g.fill(); } }
    g.globalAlpha = 1; for (let i = 0; i < 46; i++) { const b = a - 0.25 - 0.5 * H(i, 31); if (b < 0 || b > 1.5) continue; const v = (260 + 420 * H(i, 32)) * k, an = TAU * H(i, 33), q = 1 - Math.exp(-b * 2.2), X = x + v * 0.62 * cos(an) * q, Y = y + v * 0.55 * sin(an) * q + 90 * b * b * k, r = k * 9 * (1 - b / 1.5) * (0.5 + H(i, 34)); g.fillStyle = ['#fff3b0', '#ffc23a', '#ff7a2c'][i % 3]; g.beginPath(); g.arc(X, Y, Math.max(0.3, r), 0, TAU); g.fill(); } g.restore();
  }
  /** Glasscherben: Das Glas springt vom Drachen weg und fällt. */
  const SHARDS = Array.from({ length: 58 }, (_, i) => ({ a: TAU * H(i, 51), d: 0.62 + 0.4 * H(i, 52), s: 11 + 26 * H(i, 53) ** 2, v: 330 + 420 * H(i, 54), w: (H(i, 55) - 0.5) * 9, r: TAU * H(i, 56) }));
  function shards(g, a) { if (a < 0 || a > 2.4) return; g.save(); if (a < 0.4) { g.globalAlpha = 1 - a / 0.4; g.strokeStyle = '#ffffff'; g.lineWidth = 16 * (1 - a / 0.4) + 1; g.beginPath(); g.ellipse(DR.x, 590, 330 + 420 * a, 340 + 420 * a, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    for (const p of SHARDS) { const x = DR.x + 330 * p.d * cos(p.a) + p.v * cos(p.a) * a * 0.9, y = 580 + 330 * p.d * sin(p.a) + (p.v * sin(p.a) - 210) * a + 620 * a * a; if (y > 1090) continue; g.save(); g.translate(x, y); g.rotate(p.r + p.w * a); g.globalAlpha = clamp((2.4 - a) * 1.6, 0, 1); g.fillStyle = 'rgba(226,236,255,0.72)'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-p.s, -p.s * 0.5); g.lineTo(p.s * 0.9, -p.s * 0.7); g.lineTo(p.s * 0.2, p.s); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }
  /** Konfetti: rieselt langsam, a Sekunden seit dem Wurf. */
  function confetti(g, a, len = 13) { if (a < 0 || a > len) return; for (let i = 0; i < 170; i++) { const b = a - 2.6 * H(i, 61); if (b < 0) continue; const y = -40 + (92 + 70 * H(i, 62)) * b, x = 1920 * H(i, 63) + 46 * sin(b * 1.5 + i); if (y > 1100) continue; g.save(); g.globalAlpha = clamp((len - a) * 0.8, 0, 1); g.translate(x, y); g.rotate(b * (1.2 + H(i, 64)) + i); g.scale(1, 0.25 + 0.75 * Math.abs(cos(b * 2.3 + i))); g.fillStyle = COL[(i * 5) % COL.length]; g.fillRect(-8, -5, 16, 10); g.restore(); } }
  /** Das nächste Ei: Meeresfarben mit Fragezeichen; rot in Radiant. */
  function nextEgg(g, x, y, r, rot, t) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(12,5,32,0.35)'; g.beginPath(); g.ellipse(0, r * 0.98, r * 0.95, r * 0.12, 0, 0, TAU); g.fill(); g.rotate(rot); const p = (z) => { for (let i = 0; i <= 90; i++) { const q = i / 90 * TAU, s = sin(q); z[i ? 'lineTo' : 'moveTo'](r * 0.8 * cos(q) * (1 + 0.115 * s), r * s); } z.closePath(); }; A.shape(g, rad(g, -r * 0.3, -r * 0.4, r * 0.1, r * 1.5, '#d8fbff', '#59d3ee', '#2b6fd8'), 7, p, INK); g.save(); g.beginPath(); p(g); g.clip(); for (const [a, b, q, c] of [[-0.5, -0.55, 0.2, '#ffffff'], [0.45, -0.62, 0.13, '#fff3b0'], [0.62, 0.1, 0.18, '#ffffff'], [-0.62, 0.3, 0.16, '#fff3b0'], [-0.3, 0.78, 0.2, '#ffffff'], [0.4, 0.68, 0.14, '#fff3b0']]) { g.globalAlpha = 0.55; g.fillStyle = c; g.beginPath(); g.arc(a * r, b * r, q * r, 0, TAU); g.fill(); } g.restore(); A.text(g, '?', 0, r * 0.04, r * 0.95, { col: '#ffffff' }); g.restore(); }
  function sparks(g, x, y, r, n, seed, a) { for (let i = 0; i < n; i++) { const l = (a * 0.7 + H(i, seed + 3)) % 1, an = TAU * H(i, seed), d = r * (0.5 + 0.55 * H(i, seed + 1)), q = (5 + 12 * H(i, seed + 2)) * sin(l * Math.PI), X = x + d * cos(an), Y = y + d * sin(an) * 0.85 - 20 * l; if (q < 0.5) continue; g.fillStyle = ['#fff6cf', '#ffd23a', '#ff8ad0', '#8ff0c0'][i % 4]; g.beginPath(); for (let k = 0; k < 8; k++) { const R = k % 2 ? q * 0.28 : q, b = k * TAU / 8; g[k ? 'lineTo' : 'moveTo'](X + R * cos(b), Y + R * sin(b)); } g.fill(); } }
  /** Zähler: fest oben in der Mitte. big hebt ihn an, wenn es darauf ankommt. */
  function hud(g, n, N, icon, o = {}) {
    const s = 1 + 0.35 * (o.big || 0) + 0.12 * (o.bump || 0); g.save(); g.translate(960, 16); g.scale(s, s); const w = 400; A.shape(g, 'rgba(18,10,44,0.78)', 3, rr(-w / 2 - 66, 0, w + 132, 84, 24), 'rgba(255,255,255,0.22)');
    A.text(g, `${A.fmt(n)} / ${A.fmt(N)}`, 0, 31, 37, { sp: 1.5, col: n === N ? '#ffe27a' : '#ffffff' }); A.shape(g, 'rgba(8,4,24,0.9)', 0, rr(-w / 2, 57, w, 15, 7.5)); const q = n / N; if (q > 0.004) A.shape(g, lin(g, -w / 2, 0, w / 2, 0, '#b45cf5', '#ff8ad0', '#ffcf4a'), 0, rr(-w / 2, 57, Math.max(15, w * q), 15, 7.5)); g.drawImage(icon, 0, 0, 960, 960, -w / 2 - 62, 10, 64, 64); g.drawImage(icon, 960, 0, 960, 960, w / 2 - 2, 10, 64, 64); g.restore();
  }
  /** Symbole für den Zähler: links Ei, rechts Drache. */
  function icons() { const c = cnv(1920, 960), g = c.getContext('2d'); g.save(); g.translate(480, 480); g.scale(1.2, 1.2); g.translate(-EGG.x, -EGG.y); g.beginPath(); E.eggPath(g); g.lineWidth = 90; g.strokeStyle = INK; g.stroke(); g.fillStyle = lin(g, 0, 60, 0, 690, '#d673ea', '#8a4eea'); g.fill(); g.restore(); g.save(); g.translate(1440, 70); g.scale(0.92, 0.92); g.strokeStyle = INK; g.lineWidth = 60; for (const p of PARTS) { path(g, p); g.stroke(); } for (const p of PARTS) part(g, p); g.restore(); return c; }
  E.Art = { A, INK, COL, cnv, rad, path, part, ink, pegs, face, colours, flaps, backdrop, shell, clamps, stands, shine, drum, socket, heart, wool, lever, valve, ladder, hammer, cushion, fire, shards, confetti, nextEgg, sparks, hud, icons, toDragon };
})(typeof window !== 'undefined' ? window : globalThis);
