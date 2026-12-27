/* Egg Into a Dragon · Vorschaubilder: Hintergrund, Glasmaschine, Murmeln, Drache. Liest nur den gerechneten Lauf. */
(function (global) {
  'use strict';
  const ED = global.ED, A = EBS.TooMany.Art, { TAU, P, D, DR, EGG, SP, DRUM, BOX } = ED, { clamp, lerp, smooth, mix, H, lin, ell, rr } = A, INK = '#150c2e';
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rad = (g, x, y, r0, r1, ...c) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const PARTS = [['wing', -1], ['wing', 1], ['tail', 0], ['horn', -1], ['horn', 1], ['frill', -1], ['frill', 1], ['crest', 0], ['body', 0], ['foot', -1], ['foot', 1], ['head', 0]];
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
    if (n === 'body') { g.lineWidth = 4; g.beginPath(); g.ellipse(0, 640, 104, 200, 0, 0, TAU); g.stroke(); g.save(); g.beginPath(); g.ellipse(0, 640, 104, 200, 0, 0, TAU); g.clip(); for (let y = 490; y < 840; y += 50) { g.beginPath(); g.moveTo(-120, y - 12); g.quadraticCurveTo(0, y + 18, 120, y - 12); g.stroke(); } g.restore(); }
    if (n === 'foot') { g.lineWidth = 5; for (const q of [-24, 24]) { g.beginPath(); g.moveTo(s * 114 + q, 822); g.lineTo(s * 114 + q, 850); g.stroke(); } }
    if (n === 'head') {
      g.fillStyle = col; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 27, 306, 7, 10, q * 0.4, 0, TAU); g.fill(); }
      if (wake < 0.5) { g.lineWidth = 8; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 82, 226, 38, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); g.lineWidth = 6; for (const a of [0.24, 0.5, 0.76]) { g.beginPath(); g.moveTo(q * 82 + 38 * Math.cos(a * Math.PI), 226 + 38 * Math.sin(a * Math.PI)); g.lineTo(q * 82 + 53 * Math.cos(a * Math.PI), 226 + 53 * Math.sin(a * Math.PI)); g.stroke(); } g.lineWidth = 8; } g.lineWidth = 6; g.beginPath(); g.arc(0, 318, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    }
    g.restore();
  }
  /** Alle Striche auf einem durchsichtigen Blatt (Bildmaß); vordere Körperteile verdecken die Linien dahinter. */
  function inkSheet(k, col) { const c = cnv(1920 * k, 1080 * k), g = c.getContext('2d'); g.scale(k, k); ED.toDragon(g); for (const p of PARTS) { g.save(); g.globalCompositeOperation = 'destination-out'; path(g, p); g.fill(); g.restore(); ink(g, p, col, 0); } return c; }
  function face(g) {   // wach: große Augen, offenes Maul
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 82, 226); A.shape(g, '#ffffff', 7, ell(0, 0, 52, 60), INK); g.save(); g.beginPath(); g.ellipse(0, 0, 51, 59, 0, 0, TAU); g.clip(); g.fillStyle = rad(g, -s * 6 - 4, 8, 4, 48, '#ffe45c', '#ff9a1f', '#d9480f'); g.beginPath(); g.ellipse(-s * 6 - 4, 6, 40, 46, 0, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(-s * 6 - 4, 8, 20, 32, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,8,46,0.28)'; g.fillRect(-60, -62, 120, 26); g.restore();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-s * 6 - 18, -16, 14, 17, 0.3, 0, TAU); g.fill(); g.beginPath(); g.arc(-s * 6 + 12, 26, 7, 0, TAU); g.fill(); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = '#0f6b4a'; g.beginPath(); g.moveTo(-s * 40, -66); g.quadraticCurveTo(0, -88, s * 48, -64); g.stroke(); g.restore();
    }
    A.shape(g, '#7a1236', 7, (z) => { z.moveTo(-62, 322); z.quadraticCurveTo(0, 340, 62, 322); z.bezierCurveTo(56, 392, -56, 392, -62, 322); z.closePath(); }, INK); g.save(); g.beginPath(); g.moveTo(-60, 324); g.quadraticCurveTo(0, 342, 60, 324); g.bezierCurveTo(54, 390, -54, 390, -60, 324); g.clip(); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(0, 382, 36, 22, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 50, 322); g.lineTo(q * 40, 348); g.lineTo(q * 26, 326); g.fill(); } g.restore();
  }

  // ------------------------------------------------------------------ Murmelfarben aus dem Endstand
  const COL = ['#ff8ad0', '#d673ea', '#b45cf5', '#8a4eea', '#6a3fe0', '#4526a8', '#fff6cf', '#ffe48c', '#ffcf4a', '#e09a22', '#ff7a3c', '#ffb84a', '#d6492c', '#1c9a66', '#2bb873', '#36cf80', '#5cf0a0', '#0f6b4a', '#b8f8bc', '#ff8fa8', '#fff0b4', '#eebf5c'];
  const RGB = COL.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  /** Der Lauf ist bekannt: Jede Murmel bekommt die Farbe ihres letzten Platzes. So entsteht das Bild von selbst. */
  function colours(last, n) {
    const c = cnv(1920, 1080), g = c.getContext('2d', { willReadFrequently: true }), m = cnv(1920, 1080), h = m.getContext('2d', { willReadFrequently: true }); ED.toDragon(g); ED.toDragon(h);
    PARTS.forEach((p, i) => { part(g, p); path(h, p); h.fillStyle = `rgb(${(i + 1) * 20},0,0)`; h.fill(); h.lineWidth = 6; h.strokeStyle = h.fillStyle; h.stroke(); });
    const d = g.getImageData(0, 0, 1920, 1080).data, e = h.getImageData(0, 0, 1920, 1080).data, col = new Uint8Array(n), reg = new Uint8Array(n); let inside = 0;
    for (let i = 0; i < n; i++) {
      let x = Math.round(last.x[i]), y = Math.round(last.y[i]), o = (y * 1920 + x) * 4; reg[i] = Math.round(e[o] / 20);
      if (d[o + 3] < 128) { let f = false; for (let r = 1; r < 5 && !f; r++) for (let a = 0; a < 8 && !f; a++) { const q = ((y + Math.round(r * Math.sin(a * 0.785))) * 1920 + x + Math.round(r * Math.cos(a * 0.785))) * 4; if (d[q + 3] > 128) { o = q; f = true; } } if (!f) { col[i] = [8, 15, 2, 10][i % 4]; continue; } }
      inside++; const jit = (H(i, 3) - 0.5) * 26; let b = 0, bd = 1e9; RGB.forEach((q, k) => { const v = (q[0] - d[o] - jit) ** 2 + (q[1] - d[o + 1] - jit) ** 2 + (q[2] - d[o + 2] - jit) ** 2; if (v < bd) { bd = v; b = k; } }); col[i] = b;
    }
    return { col, reg, inside };
  }
  /** Glasmurmel je Farbe in passender Auflösung. */
  function sprites(r, k) {
    return COL.map((c) => { const h = r + 0.35, s = cnv(Math.ceil(2 * h * k), Math.ceil(2 * h * k)), g = s.getContext('2d'); g.scale(s.width / (2 * h), s.width / (2 * h)); g.translate(h, h);
      g.fillStyle = mix(c, '#0a0420', 0.55); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = rad(g, -r * 0.3, -r * 0.35, r * 0.05, r * 1.15, mix(c, '#ffffff', 0.55), c, mix(c, '#12062e', 0.3)); g.beginPath(); g.arc(0, 0, r * 0.88, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-r * 0.32, -r * 0.4, r * 0.27, r * 0.18, -0.7, 0, TAU); g.fill(); return { s, h }; });
  }
  function balls(g, S, f, col, filter) { for (let i = 0; i < f.n; i++) if (filter(i)) { const q = S[col[i]]; g.drawImage(q.s, f.x[i] - q.h, f.y[i] - q.h, 2 * q.h, 2 * q.h); } }

  // ------------------------------------------------------------------ Hintergrund: Drachental in der Dämmerung, weich und ruhig
  function backdrop(g, k) {
    g.fillStyle = lin(g, 0, 0, 0, 1080, '#171242', '#3a2467', '#7a3c78', '#d27a72'); g.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 130; i++) { const s = 0.6 + 1.5 * H(i, 4) ** 3; g.fillStyle = `rgba(255,240,220,${0.25 + 0.6 * H(i, 5)})`; g.beginPath(); g.arc(1920 * H(i, 1), 560 * H(i, 2), s, 0, TAU); g.fill(); }
    g.fillStyle = rad(g, 1512, 480, 40, 620, 'rgba(255,214,160,0.55)', 'rgba(255,150,130,0.18)', 'rgba(255,120,120,0)'); g.fillRect(800, 0, 1120, 1080); g.fillStyle = rad(g, 285, 380, 40, 520, 'rgba(150,130,255,0.42)', 'rgba(120,90,230,0.14)', 'rgba(100,80,220,0)'); g.fillRect(0, 0, 860, 1000);
    const ridge = (y, amp, seed, c0, c1, blur, step) => { g.save(); g.filter = `blur(${blur * k}px)`; g.fillStyle = lin(g, 0, y - amp, 0, 1080, c0, c1); g.beginPath(); g.moveTo(-60, 1140); for (let x = -60, i = 0; x <= 1980; x += step, i++) g.lineTo(x, y - amp * (0.25 + 0.75 * H(i, seed)) * (i % 2 ? 1 : 0.35)); g.lineTo(1980, 1140); g.fill(); g.restore(); };
    ridge(800, 330, 21, '#6b3f88', '#a8566f', 7, 130); ridge(900, 230, 22, '#472d6e', '#7a4068', 5, 105); ridge(990, 130, 23, '#2c1c52', '#4a2a55', 3.5, 90);
    g.save(); g.filter = `blur(${3 * k}px)`; g.fillStyle = '#2a1a4e'; for (const [x, w, h] of [[652, 34, 190], [700, 46, 250], [752, 30, 170]]) { g.fillRect(x, 960 - h, w, h + 60); g.beginPath(); g.moveTo(x - 8, 960 - h); g.lineTo(x + w / 2, 960 - h - 62); g.lineTo(x + w + 8, 960 - h); g.fill(); } g.fillStyle = '#ffcf7a'; for (const [x, y] of [[665, 830], [716, 770], [716, 830], [762, 850]]) g.fillRect(x, y, 9, 15); g.restore();
    g.fillStyle = lin(g, 0, 1010, 0, 1080, '#3b2558', '#1a1034'); g.fillRect(0, 1022, 1920, 58); g.fillStyle = 'rgba(255,190,160,0.35)'; g.fillRect(0, 1022, 1920, 3); g.fillStyle = 'rgba(10,5,30,0.25)'; for (let i = 0; i < 26; i++) g.fillRect(i * 78 + (i % 2) * 8, 1025, 3, 55);
    const v = g.createRadialGradient(960, 520, 560, 960, 540, 1180); v.addColorStop(0, 'rgba(10,4,30,0)'); v.addColorStop(1, 'rgba(10,4,30,0.5)'); g.fillStyle = v; g.fillRect(0, 0, 1920, 1080);
  }

  // ------------------------------------------------------------------ Glas und Messing
  const VESSEL = [(g) => ED.eggPath(g), (g) => ED.boxPath(g), (g) => g.arc(DRUM.x, DRUM.y, DRUM.r, 0, TAU)];
  function each(g, w, layer, noDragon) {   // alle Umrisse einer Ebene um w verbreitert
    g.lineJoin = 'round'; for (const n in P) if ((P[n].layer || 0) === layer) { ED.trace(g, P[n].L); g.lineWidth = P[n].w + 2 * w; g.lineCap = 'butt'; g.stroke(); }
    if (layer) return; for (const f of VESSEL) { g.beginPath(); f(g); g.fill(); if (w) { g.lineWidth = 2 * w; g.stroke(); } }
    if (!noDragon) { g.save(); ED.toDragon(g); for (const p of PARTS) { path(g, p); g.fill(); if (w) { g.lineWidth = 2 * w / DR.s; g.stroke(); } } g.restore(); }
  }
  function shell(k, layer, noDragon) {   // Glaswand mit Loch, dahinter dunkler Innenraum
    const c = cnv(1920 * k, 1080 * k), g = c.getContext('2d'); g.scale(k, k); const pass = (w, col) => { g.fillStyle = g.strokeStyle = col; each(g, w, layer, noDragon); };
    pass(7.5, INK); pass(5.5, lin(g, 0, 40, 0, 1010, '#e9f1ff', '#a9b8f2', '#8f86d8', '#d9c6ff')); pass(2.2, '#5a55a0'); g.globalCompositeOperation = 'destination-out'; pass(0, '#000');
    const b = cnv(c.width, c.height), h = b.getContext('2d'); h.scale(k, k); h.fillStyle = h.strokeStyle = '#120a2c'; each(h, 0, layer, noDragon); h.globalCompositeOperation = 'source-atop'; h.fillStyle = rad(h, 285, 330, 20, 330, 'rgba(120,110,235,0.38)', 'rgba(120,100,230,0)'); h.fillRect(0, 0, 620, 760); h.fillStyle = rad(h, 1512, 600, 20, 420, 'rgba(120,110,235,0.34)', 'rgba(120,100,230,0)'); h.fillRect(1080, 150, 840, 860); h.fillStyle = rad(h, DRUM.x, DRUM.y, 10, 160, 'rgba(120,110,235,0.3)', 'rgba(120,100,230,0)'); h.fillRect(660, 570, 340, 330);
    return { rim: c, back: b };
  }
  const brass = (g, x, y, w, h) => lin(g, x, y, x + w, y + h, '#7a4a18', '#f0bd52', '#fff0b0', '#d8932c', '#6e4014');
  function clamps(g) {
    const ring = (x, y, w, a) => { g.save(); g.translate(x, y); g.rotate(a); A.shape(g, brass(g, -w / 2, 0, w, 0), 2, rr(-w / 2, -7, w, 14, 5), INK); g.restore(); };
    ring(285, 700, 44, 0); ring(285, 742, 44, 0); ring(285, 972, 44, 0); ring(830, 902, 42, 0); ring(830, 938, 42, 0); ring(830, 586, 56, 0);
    for (const y of [240, 470, 700, 900]) ring(575, y, 40, 0); for (const y of [200, 420, 640, 860]) ring(1085, y, 40, 0); for (const x of [420, 930]) ring(x, 992, 40, Math.PI / 2); ring(690, 120, 40, Math.PI / 2); for (const x of [1250, 1512, 1760]) ring(x, ED.top, 40, Math.PI / 2);
    ED.spX.forEach((x, i) => { ring(x, ED.top + (i === 3 ? 46 : 24), i === 3 ? 40 : 32, 0); ring(x, ED.spY[i] - 6, 32, 0); });
  }
  function stands(g) {   // Halterungen hinter dem Glas
    const leg = (pts, w) => { for (const [d, c] of [[7, INK], [0, brass(g, pts[0][0] - 20, 0, 60, 0)]]) { g.strokeStyle = c; g.lineWidth = w + d; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } };
    for (const s of [-1, 1]) { leg([[285 + s * 205, 540], [285 + s * 222, 640], [285 + s * 222, 1026]], 15); leg([[SP.x + s * 124, 200], [SP.x + s * 124, 1026]], 13); } leg([[72, 1000], [498, 1000]], 9); leg([[SP.x - 124, 512], [SP.x + 124, 512]], 11);
    A.shape(g, lin(g, 0, 928, 0, 1026, '#ffe39a', '#d8932c', '#7a4a18'), 4, (z) => { z.moveTo(1330, 936); z.lineTo(1700, 936); z.lineTo(1748, 1026); z.lineTo(1282, 1026); z.closePath(); }, INK); g.fillStyle = 'rgba(60,24,10,0.35)'; g.fillRect(1318, 966, 394, 6); for (const x of [1372, 1442, 1512, 1582, 1652]) { g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(x, 996, 7, 0, TAU); g.fill(); }
  }
  function shine(g) {   // Spiegelungen auf dem Glas
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2.6; for (const n in P) { if (P[n].layer || n.startsWith('sp')) continue; const L = P[n].L, o = P[n].w * 0.3; let on = false; g.beginPath(); for (let i = 3; i < L.length - 3; i += 2) { const dx = L[i + 3][0] - L[i - 3][0], dy = L[i + 3][1] - L[i - 3][1], l = Math.hypot(dx, dy) || 1; if (i % 74 > 50) { on = false; continue; } g[on ? 'lineTo' : 'moveTo'](L[i][0] + dy / l * o, L[i][1] - dx / l * o); on = true; } g.stroke(); }
    const e = g.createLinearGradient(80, 100, 300, 300); e.addColorStop(0, 'rgba(255,255,255,0.5)'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = e; g.lineWidth = 26; g.beginPath(); g.ellipse(285, 392, 196, 276, 0, 1.08 * Math.PI, 1.4 * Math.PI); g.stroke(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(285, 392, 214, 284, 0, 0.1 * Math.PI, 0.26 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 13; g.beginPath(); g.arc(DRUM.x, DRUM.y, DRUM.r - 17, 1.1 * Math.PI, 1.4 * Math.PI); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(DRUM.x, DRUM.y, DRUM.r - 12, 0.12 * Math.PI, 0.3 * Math.PI); g.stroke(); g.restore();
  }
  function pegs(g) { for (const [x, y, r] of ED.PEGS) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 0.6, 0, TAU); g.fill(); g.fillStyle = rad(g, x - 1.5, y - 1.8, 0.3, r + 0.5, '#fff6cf', '#f0bd52', '#a8661c'); g.beginPath(); g.arc(x, y, r - 0.6, 0, TAU); g.fill(); } }
  function drum(g, t) {
    for (let k = 0; k < DRUM.arms; k++) { const a = DRUM.om * t + k * TAU / DRUM.arms; g.save(); g.translate(DRUM.x, DRUM.y); g.rotate(a); A.shape(g, lin(g, 0, -6, 0, 6, '#fff0b0', '#e2a23a', '#8a5418'), 1.6, rr(0, -5, DRUM.len + 4, 10, 5), INK); g.restore(); }
    A.shape(g, rad(g, DRUM.x - 6, DRUM.y - 8, 2, 28, '#fff6cf', '#f0bd52', '#8a5418'), 3, ell(DRUM.x, DRUM.y, 24, 24), INK); A.shape(g, '#8a5418', 0, ell(DRUM.x, DRUM.y, 8, 8));
  }
  function hud(g, q, n, N) {
    const x = 830, w = 330, y = 74; A.text(g, `${A.fmt(n)} / ${A.fmt(N)}`, x, 34, 30, { sp: 1.5 }); A.shape(g, 'rgba(18,10,44,0.85)', 4, rr(x - w / 2, y - 11, w, 22, 11), INK); if (q > 0.02) A.shape(g, lin(g, x - w / 2, 0, x + w / 2, 0, '#b45cf5', '#ff8ad0', '#ffcf4a'), 0, rr(x - w / 2 + 3, y - 8, (w - 6) * Math.max(0.05, q), 16, 8));
    g.save(); g.translate(x - w / 2 - 30, y - 2); g.scale(0.07, 0.07); g.translate(-EGG.x, -EGG.y); g.beginPath(); ED.eggPath(g); g.lineWidth = 110; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#b45cf5'; g.fill(); g.restore(); g.save(); g.translate(x + w / 2 + 36, y - 30); g.scale(0.062, 0.062); g.strokeStyle = INK; g.lineWidth = 90; for (const p of PARTS) { path(g, p); g.stroke(); } for (const p of PARTS) part(g, p); g.restore();
  }
  /** Wacher Drache: Die Murmeln jedes Körperteils bewegen sich gemeinsam (Flügel, Kopf). */
  const POSE = (p, o) => { const [n, s] = p; if (n === 'wing') return [s * 100, 530, s * -(o.flap || 0), 1]; if (n === 'head' || n === 'crest' || n === 'horn' || n === 'frill') return [0, 370, o.tilt || 0, o.headSc || 1]; return [0, 700, 0, 1]; };
  const bend = (g, q) => { g.translate(q[0], q[1]); g.rotate(q[2]); g.scale(q[3], q[3]); g.translate(-q[0], -q[1]); };
  function awake(g, S, last, C, o) {
    PARTS.forEach((p, i) => { g.save(); ED.toDragon(g); bend(g, POSE(p, o)); path(g, p); g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.restore(); });
    PARTS.forEach((p, i) => { g.save(); ED.toDragon(g); bend(g, POSE(p, o)); part(g, p); path(g, p); g.fillStyle = 'rgba(20,8,50,0.35)'; g.fill(); g.save(); g.scale(1 / DR.s, 1 / DR.s); g.translate(-DR.x, -DR.y); balls(g, S, last, C.col, (j) => C.reg[j] === i + 1); g.restore(); ink(g, p, INK, 1); if (p[0] === 'head') face(g); g.restore(); });
  }
  function sparks(g, x, y, r, n, seed) { for (let i = 0; i < n; i++) { const a = TAU * H(i, seed), d = r * (0.55 + 0.6 * H(i, seed + 1)), q = 6 + 13 * H(i, seed + 2), X = x + d * Math.cos(a), Y = y + d * Math.sin(a) * 0.8; g.fillStyle = ['#fff6cf', '#ffd23a', '#ff8ad0', '#8ff0c0'][i % 4]; g.beginPath(); for (let k = 0; k < 8; k++) { const R = k % 2 ? q * 0.28 : q, b = k * TAU / 8; g[k ? 'lineTo' : 'moveTo'](X + R * Math.cos(b), Y + R * Math.sin(b)); } g.fill(); } }

  Object.assign(ED, { bild: { cnv, rad, PARTS, path, part, ink, inkSheet, pegs, face, colours, sprites, balls, backdrop, shell, clamps, stands, shine, drum, hud, awake, sparks, COL, INK, A } });
})(window);
