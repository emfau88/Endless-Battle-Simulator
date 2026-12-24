/* Marble Knockout · 10 MINUTE TIMER, Zeichnung (levels/laptimer.js).
 *
 * Ein Miniatur-Tal im Tageslauf: links die Tafel mit Runden, in der Mitte die Uhr im Mühlrad, rechts die Felswand mit der
 * Strecke, vorn Dorf, Mühlbach und eine kleine Bahn, die jede volle Minute durchfährt. Der Himmel wandert von Morgen bis
 * Nacht. Die Landschaft liegt einmal gemalt in einer eigenen Fläche und wird nur noch nach der Tageszeit eingefärbt.
 * Alles hängt an Zustand und Zeit (Seek-Regel): kein Zufall, kein Zähler gemalter Bilder.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, TAU = Math.PI * 2, INK = '#141a36', CREAM = '#fff3d6', GOLD = '#ffc83d', RED = '#ff5b4a';
  let A = null;
  const X = () => EBS.KnockoutLaptimer;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const back1 = (k) => { const q = clamp(k) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const fm = (a, m) => a - Math.floor(a / m) * m;

  // ------------------------------------------------------------------ Farben nach Tageszeit (k 0 bis 1)
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  /** Himmel oben, Mitte, Horizont; Tönung der Landschaft (Farbe, Stärke); Nacht 0 bis 1. */
  const DAY = [
    [0.00, '#5f77c2', '#f2a58c', '#ffdf9e', '#ff9c6b', 0.26, 0.25],
    [0.08, '#5b97dc', '#f8cfa6', '#fff0c4', '#ffc27a', 0.14, 0],
    [0.20, '#4aa0e6', '#a5dafa', '#f3f8e4', '#ffffff', 0.00, 0],
    [0.52, '#3a93e2', '#86cdf7', '#e6f6fb', '#ffffff', 0.00, 0],
    [0.68, '#4b8fd2', '#ffdca0', '#ffe9bb', '#ffb765', 0.12, 0],
    [0.80, '#5a559f', '#f5875c', '#ffc56a', '#ff7f4e', 0.30, 0.1],
    [0.90, '#2c2f74', '#99508c', '#ef8a62', '#5c3b8c', 0.46, 0.6],
    [1.00, '#0c1438', '#1a2760', '#34468c', '#141d55', 0.62, 1],
  ];
  function dayAt(k) {
    let i = 1; while (i < DAY.length - 1 && DAY[i][0] < k) i++;
    const a = DAY[i - 1], b = DAY[i], f = clamp((k - a[0]) / (b[0] - a[0]));
    const mix = (p, q) => { const x = rgb(p), y = rgb(q); return x.map((v, j) => Math.round(v + (y[j] - v) * f)); };
    return { top: mix(a[1], b[1]), mid: mix(a[2], b[2]), low: mix(a[3], b[3]), tint: mix(a[4], b[4]), s: a[5] + (b[5] - a[5]) * f, night: a[6] + (b[6] - a[6]) * f };
  }
  const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  /** Akzentfarbe je Aufbau (SETS 0 bis 9): Bahn, Kante. */
  const TONE = [['#ff6a4d', '#b32c1c'], ['#ffcf3f', '#b9811a'], ['#c58bff', '#7440b8'], ['#ff9c4a', '#b9581a'], ['#5fd4e8', '#1d8299'], ['#8fdc6a', '#3f8f34'], ['#6db7ff', '#2467b8'], ['#ff8fc0', '#b83f7c'], ['#ffe27a', '#b98f25'], ['#f3d29a', '#a8743a']];

  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.laptimer = {
      S: {
        track: { base: '#e8c48a', top: '#fff0cc', bottom: '#8a5a2c', grain: 'rgba(0,0,0,0)', shadow: 'rgba(10,14,40,0.35)' },
        wall: { base: '#c9d2e6', top: '#ffffff', bottom: '#8490b4' }, metal: { light: '#ffffff', base: '#dfe6f7', dark: INK, accent: RED },
        rope: '#ffffff', vignette: 'rgba(8,12,40,0.16)', marbleShadow: 'rgba(8,10,34,0.34)', pit: 'rgba(8,10,34,0.5)', pitDeep: 'rgba(8,10,34,0.8)',
      },
      depth: [[0, '#5b97dc'], [1, '#e6f6fb']], gold: 0, outline: INK, eyes: true, far() {}, mid() {}, track() {}, peg() {},
    };
  }

  // ------------------------------------------------------------------ Grundformen
  const line = (g, pts, w, c, cap = 'round') => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); };
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
  /** Spielzeug-Bohle: dunkler Rand, Farbe, helle Oberkante. */
  function plank(g, x0, y0, x1, y1, w, c, edge) {
    line(g, [[x0, y0], [x1, y1]], w + 6, INK); line(g, [[x0, y0], [x1, y1]], w, edge);
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, s = ny > 0 ? -1 : 1, o = w * 0.16 * s;
    line(g, [[x0 + nx * o, y0 + ny * o], [x1 + nx * o, y1 + ny * o]], w * 0.66, c);
    const q = w * 0.3 * s; line(g, [[x0 + nx * q, y0 + ny * q], [x1 + nx * q, y1 + ny * q]], w * 0.16, 'rgba(255,255,255,0.75)');
  }

  /** Bohle mit Knick: alle Punkte in einem Zug, damit am Knick keine Naht steht. */
  function board2(g, pts, w, c, edge) {
    const up = (k) => pts.map(([x, y]) => [x, y - w * k]); line(g, pts, w + 6, INK); line(g, pts, w, edge); line(g, up(0.16), w * 0.66, c); line(g, up(0.3), w * 0.16, 'rgba(255,255,255,0.75)');
  }

  // ------------------------------------------------------------------ Landschaft (einmal gemalt)
  const land = new Map();
  function landscape(scale) {
    const key = scale.toFixed(4); let c = land.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = Math.ceil(1920 * scale); c.height = Math.ceil(1080 * scale);
    const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); drawLand(g);
    if (land.size > 3) land.delete(land.keys().next().value);
    land.set(key, c); return c;
  }
  function ridge(g, y0, amp, step, seed, col, col2) {
    const pts = []; for (let x = -40; x <= 1960; x += step) pts.push([x, y0 - amp * (0.35 + 0.65 * A.hash(seed, x)) * (0.75 + 0.25 * Math.sin(x * 0.004 + seed))]);
    const p = () => { g.beginPath(); g.moveTo(-60, 1100); g.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2; g.bezierCurveTo(mx, a[1], mx, b[1], b[0], b[1]); } g.lineTo(1980, 1100); g.closePath(); };
    const gr = g.createLinearGradient(0, y0 - amp, 0, y0 + 160); gr.addColorStop(0, col); gr.addColorStop(1, col2); g.fillStyle = gr; p(); g.fill();
  }
  function peak(g, x, y, w, h, c, snow) {
    poly(g, [[x - w, y], [x - w * 0.42, y - h * 0.52], [x - w * 0.24, y - h * 0.6], [x, y - h], [x + w * 0.22, y - h * 0.66], [x + w * 0.5, y - h * 0.45], [x + w, y]], c);
    poly(g, [[x, y - h], [x + w * 0.22, y - h * 0.66], [x + w * 0.5, y - h * 0.45], [x + w, y], [x + w * 0.16, y]], 'rgba(40,60,110,0.16)');
    poly(g, [[x - w * 0.2, y - h * 0.67], [x, y - h], [x + w * 0.18, y - h * 0.72], [x + w * 0.09, y - h * 0.66], [x + w * 0.02, y - h * 0.74], [x - w * 0.08, y - h * 0.62]], snow);
  }
  function fir(g, x, y, h, c) {
    box(g, x - h * 0.05, y - h * 0.18, h * 0.1, h * 0.2, 1, '#6b4527');
    for (const [q, w] of [[0.12, 0.34], [0.36, 0.27], [0.6, 0.19]]) { poly(g, [[x - h * w, y - h * q], [x, y - h * (q + 0.42)], [x + h * w, y - h * q]], c); poly(g, [[x, y - h * (q + 0.42)], [x + h * w, y - h * q], [x + h * w * 0.2, y - h * q]], 'rgba(0,20,30,0.16)'); }
  }
  function tree(g, x, y, h, c) { box(g, x - h * 0.05, y - h * 0.4, h * 0.1, h * 0.42, 2, '#7a5230'); disc(g, x, y - h * 0.62, h * 0.3, c); disc(g, x - h * 0.2, y - h * 0.48, h * 0.2, c); disc(g, x + h * 0.2, y - h * 0.5, h * 0.21, c); disc(g, x - h * 0.08, y - h * 0.72, h * 0.14, 'rgba(255,255,255,0.18)'); }
  /** Häuser im Dorf: [x, Boden, Breite, Höhe, Wand, Dach]; die Fenster leuchten abends (lights). */
  const HOUSES = [[62, 1004, 74, 48, '#fff0d8', '#d8553f'], [152, 1012, 62, 42, '#f7d7a0', '#4f7fc4'], [318, 1008, 80, 50, '#ffe3c2', '#c9443a'], [408, 1016, 64, 44, '#eaf0f6', '#e08a3a'], [492, 1002, 58, 40, '#ffe9b0', '#7d5bbd'],
    [1392, 1012, 70, 46, '#fff0d8', '#3f8f7d'], [1486, 1004, 60, 42, '#f7d7a0', '#d8553f'], [1716, 1010, 78, 50, '#ffe3c2', '#4f7fc4'], [1812, 1002, 60, 42, '#eaf0f6', '#c9443a']];
  const CHURCH = [236, 1004];
  function house(g, [x, y, w, h, wall, roof]) {
    box(g, x - w / 2, y - h, w, h, 3, wall); g.fillStyle = 'rgba(40,40,80,0.12)'; g.fillRect(x + w * 0.22, y - h, w * 0.28, h);
    poly(g, [[x - w * 0.6, y - h + 3], [x - w * 0.34, y - h - h * 0.62], [x + w * 0.34, y - h - h * 0.62], [x + w * 0.6, y - h + 3]], roof);
    g.fillStyle = 'rgba(255,255,255,0.22)'; poly(g, [[x - w * 0.6, y - h + 3], [x - w * 0.34, y - h - h * 0.62], [x - w * 0.2, y - h - h * 0.62], [x - w * 0.4, y - h + 3]], 'rgba(255,255,255,0.2)');
    box(g, x + w * 0.16, y - h - h * 0.84, w * 0.12, h * 0.36, 1, '#8a5a44');
    box(g, x - w * 0.08, y - h * 0.52, w * 0.18, h * 0.52, 2, '#7a4b2a');
    for (const f of [-0.32, 0.26]) box(g, x + w * f - w * 0.08, y - h * 0.7, w * 0.17, h * 0.32, 2, '#7fa9c9');
  }
  function drawLand(g) {
    // Berge und Hügel
    for (const [x, y, w, h, c] of [[120, 760, 330, 330, '#a9c0e0'], [520, 760, 300, 250, '#b7cbe6'], [860, 760, 360, 300, '#a9c0e0'], [1240, 760, 300, 260, '#b7cbe6']]) peak(g, x, y, w, h, c, '#ffffff');
    ridge(g, 742, 90, 170, 3, '#a8d08a', '#8cbf72');
    for (let i = 0; i < 34; i++) { const x = 1300 * A.hash(i, 5); fir(g, x, 742 + 26 * A.hash(i, 7), 34 + 20 * A.hash(i, 9), '#5f9e63'); }
    ridge(g, 842, 86, 210, 8, '#86c165', '#69aa50');
    for (let i = 0; i < 24; i++) { const x = 1330 * A.hash(i, 15); (A.hash(i, 21) < 0.6 ? fir : tree)(g, x, 846 + 34 * A.hash(i, 17), 46 + 26 * A.hash(i, 19), A.hash(i, 23) < 0.5 ? '#3f8a4c' : '#5aa04a'); }
    ridge(g, 928, 40, 260, 13, '#6fb552', '#4f9a42');
    // Felswand rechts: trägt die Strecke, ruhiger dunkler Grund, damit jede Murmel gut zu sehen ist
    const cl = () => { g.beginPath(); g.moveTo(1240, 1100); g.quadraticCurveTo(1262, 985, 1312, 900); g.quadraticCurveTo(1338, 820, 1336, 700); g.quadraticCurveTo(1392, 520, 1330, 330); g.quadraticCurveTo(1300, 250, 1392, 206); g.quadraticCurveTo(1470, 120, 1560, 122); g.quadraticCurveTo(1650, 60, 1742, 78); g.quadraticCurveTo(1830, 24, 1960, 40); g.lineTo(1960, 1100); g.closePath(); };
    const rk = g.createLinearGradient(1300, 60, 1500, 1000); rk.addColorStop(0, '#7186ab'); rk.addColorStop(0.5, '#566990'); rk.addColorStop(1, '#465679'); g.fillStyle = rk; cl(); g.fill();
    g.save(); cl(); g.clip();
    for (let i = 0; i < 11; i++) { const y = 150 + i * 82; g.beginPath(); g.moveTo(1180, y + 40 * A.hash(i, 31)); for (let x = 1240; x <= 1980; x += 90) g.lineTo(x, y + 34 * A.hash(i, x)); g.lineTo(1980, y + 70); g.lineTo(1180, y + 74); g.closePath(); g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(18,24,60,0.10)'; g.fill(); }
    for (let i = 0; i < 26; i++) { const x = 1290 + 620 * A.hash(i, 41), y = 200 + 700 * A.hash(i, 43), w = 10 + 26 * A.hash(i, 47); g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.ellipse(x, y, w, w * 0.34, 0.2, 0, TAU); g.fill(); }
    g.restore();
    line(g, [[1330, 330], [1392, 206]], 0.01, 'rgba(0,0,0,0)');
    // Grüne Kante oben auf dem Fels
    g.beginPath(); g.moveTo(1322, 262); g.quadraticCurveTo(1330, 226, 1392, 200); g.quadraticCurveTo(1470, 114, 1560, 116); g.quadraticCurveTo(1650, 54, 1742, 72); g.quadraticCurveTo(1830, 18, 1960, 34);
    g.lineTo(1960, 66); g.quadraticCurveTo(1840, 50, 1750, 102); g.quadraticCurveTo(1656, 88, 1572, 142); g.quadraticCurveTo(1480, 142, 1404, 222); g.quadraticCurveTo(1350, 240, 1322, 262); g.closePath(); g.fillStyle = '#79bd58'; g.fill();
    for (const [x, y, h] of [[1444, 150, 62], [1500, 122, 78], [1540, 118, 56], [1626, 84, 80], [1672, 74, 60], [1790, 54, 82], [1838, 38, 64], [1884, 38, 76]]) fir(g, x, y, h, '#3f8a4c');
    // Vordergrund: Wiese, Mühlbach, Gleis
    const me = g.createLinearGradient(0, 930, 0, 1080); me.addColorStop(0, '#78bf57'); me.addColorStop(1, '#4c9140'); g.fillStyle = me;
    g.beginPath(); g.moveTo(0, 962); g.quadraticCurveTo(300, 926, 640, 948); g.quadraticCurveTo(960, 966, 1280, 944); g.quadraticCurveTo(1600, 924, 1920, 952); g.lineTo(1920, 1080); g.lineTo(0, 1080); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(640, 950); g.quadraticCurveTo(960, 966, 1240, 946); g.quadraticCurveTo(1300, 1000, 1220, 1024); g.lineTo(690, 1024); g.quadraticCurveTo(600, 1000, 640, 950); g.closePath(); g.fillStyle = '#3f9fd8'; g.fill();
    g.lineWidth = 5; g.strokeStyle = '#d9c79a'; g.stroke();
    for (const h of HOUSES) house(g, h);
    // Kirche mit spitzem Turm
    { const [x, y] = CHURCH; box(g, x - 8, y - 46, 62, 46, 2, '#fff5e4'); poly(g, [[x - 14, y - 44], [x + 20, y - 82], [x + 60, y - 44]], '#b9483c'); box(g, x - 34, y - 88, 32, 88, 2, '#ffffff'); poly(g, [[x - 40, y - 86], [x - 18, y - 142], [x + 4, y - 86]], '#b9483c'); disc(g, x - 18, y - 70, 9, '#2d3560'); disc(g, x - 18, y - 70, 6.5, '#fff5e4'); }
    for (const [x, y, h] of [[18, 1020, 60], [108, 1024, 46], [198, 1026, 40], [366, 1030, 48], [452, 1024, 52], [548, 1016, 60], [590, 1026, 46], [1338, 1022, 58], [1440, 1026, 44], [1560, 1020, 62], [1606, 1028, 48], [1662, 1018, 56], [1766, 1028, 42], [1868, 1024, 58]]) (h % 4 ? fir : tree)(g, x, y, h, '#3f8a4c');
    // Schafe
    for (const [x, y] of [[1296, 1006], [1318, 1018], [1642, 1012], [560, 1000]]) { disc(g, x, y, 9, '#ffffff'); disc(g, x + 8, y - 3, 5, '#2d3048'); disc(g, x - 6, y + 2, 7, '#ffffff'); }
    // Gleis
    g.fillStyle = '#b79a72'; g.fillRect(0, 1056, 1920, 12); g.fillStyle = '#6b4527'; for (let x = 4; x < 1920; x += 22) g.fillRect(x, 1055, 10, 14);
    g.fillStyle = '#dfe6f2'; g.fillRect(0, 1054, 1920, 3.4); g.fillStyle = '#8c96b0'; g.fillRect(0, 1064, 1920, 3);
  }
  /** Getönte Fassung der Landschaft; wechselt in feinen Stufen, hängt also nur an der Zeit. */
  const toned = new Map();
  function landAt(scale, day, k) {
    const src = landscape(scale), q = Math.round(k * 600), key = scale.toFixed(4); let e = toned.get(key);
    if (!e) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; toned.set(key, (e = { c, q: -1 })); }
    if (e.q !== q) {
      const d = dayAt(q / 600), g = e.c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, src.width, src.height); g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(d.tint, d.s); g.fillRect(0, 0, src.width, src.height); e.q = q;
    }
    void day; return e.c;
  }

  // ------------------------------------------------------------------ Himmel
  function sky(g, k, day, t) {
    const lg = g.createLinearGradient(0, 0, 0, 860); lg.addColorStop(0, css(day.top)); lg.addColorStop(0.55, css(day.mid)); lg.addColorStop(1, css(day.low)); g.fillStyle = lg; g.fillRect(0, 0, 1920, 1080);
    if (k > 0.86) for (let i = 0; i < 120; i++) { const a = clamp((k - 0.86) / 0.12) * (0.45 + 0.4 * Math.sin(t * (0.8 + A.hash(i, 3)) + i)); disc(g, 1920 * A.hash(i, 61), 620 * A.hash(i, 67), 1 + 1.6 * A.hash(i, 71), `rgba(255,250,225,${Math.max(0, a).toFixed(3)})`); }
    // Sonne: von links unten über die Uhr nach rechts; danach steigt links der Mond auf
    const s = clamp(k / 0.88), sxx = 500 + 1000 * s, sy = 330 - 292 * Math.sin(Math.PI * clamp(0.1 + 0.8 * s)) + 60 * Math.pow(Math.abs(2 * s - 1), 3);
    if (k < 0.9) { const gl = g.createRadialGradient(sxx, sy, 20, sxx, sy, 230); gl.addColorStop(0, 'rgba(255,244,190,0.75)'); gl.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gl; g.fillRect(sxx - 230, sy - 230, 460, 460); disc(g, sxx, sy, 40, '#fff3b8'); disc(g, sxx, sy, 33, '#ffe27a'); }
    const m = clamp((k - 0.88) / 0.12);
    if (m > 0) { const mx = 540 + 90 * m, my = 330 - 226 * smooth(m), gl = g.createRadialGradient(mx, my, 20, mx, my, 150); gl.addColorStop(0, 'rgba(220,230,255,0.45)'); gl.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = gl; g.fillRect(mx - 150, my - 150, 300, 300); disc(g, mx, my, 34, '#f4f1dc'); disc(g, mx - 10, my - 8, 7, '#ddd8bd'); disc(g, mx + 12, my + 6, 5, '#ddd8bd'); disc(g, mx - 2, my + 16, 4, '#ddd8bd'); }
    // Wolken ziehen langsam durch
    for (let i = 0; i < 7; i++) {
      const w = 90 + 80 * A.hash(i, 81), x = fm(1920 * A.hash(i, 83) + t * (5 + 6 * A.hash(i, 85)), 2300) - 190, y = 60 + 330 * A.hash(i, 87), a = 0.82 - 0.62 * day.night;
      g.fillStyle = css([255, 255 - 40 * clamp((k - 0.7) * 5), 255 - 60 * clamp((k - 0.7) * 5)].map(Math.round), a.toFixed(3));
      g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, TAU); g.ellipse(x - w * 0.3, y - w * 0.13, w * 0.34, w * 0.22, 0, 0, TAU); g.ellipse(x + w * 0.2, y - w * 0.18, w * 0.42, w * 0.28, 0, 0, TAU); g.fill();
    }
  }
  /** Heißluftballon und Vögel: kleine Bewegung am Himmel, tagsüber. */
  function flyers(g, k, t) {
    const a = 1 - clamp((k - 0.8) / 0.06); if (a <= 0) return; g.save(); g.globalAlpha = a;
    const bx = 500 + fm(t * 3.1 + 40, 900), by = 128 + 26 * Math.sin(t * 0.35), hid = bx > 700 && bx < 1230;
    if (!hid || by < 90) { const c = ['#ff6f5e', '#fff3d6']; g.save(); g.translate(bx, by); for (let i = -2; i <= 2; i++) { g.fillStyle = c[Math.abs(i) % 2]; g.beginPath(); g.ellipse(i * 9, 0, 11 - Math.abs(i), 34 - 3 * Math.abs(i), 0, 0, TAU); g.fill(); } line(g, [[-14, 26], [-7, 46]], 1.4, INK); line(g, [[14, 26], [7, 46]], 1.4, INK); box(g, -8, 45, 16, 11, 2, '#8a5a34'); g.restore(); }
    for (let i = 0; i < 5; i++) { const x = fm(t * 38 + i * 26 + 700 * Math.floor(i / 5), 2600) - 200, y = 250 + 18 * Math.sin(t * 0.6 + i) + i * 11, f = 6 * Math.sin(t * 9 + i * 1.7); line(g, [[x - 9, y - f], [x, y], [x + 9, y - f]], 2.6, 'rgba(24,30,64,0.7)'); }
    g.restore();
  }
  /** Lichter in den Häusern und Sterne auf dem Wasser, wenn es dunkel wird; Rauch aus zwei Schornsteinen. */
  function village(g, day, t) {
    const n = clamp((day.night - 0.15) / 0.6);
    if (n > 0) {
      for (const [i, [x, y, w, h]] of HOUSES.entries()) { if (n < 0.25 + 0.6 * A.hash(i, 91)) continue; for (const f of [-0.32, 0.26]) { const px = x + w * f, py = y - h * 0.54, gl = g.createRadialGradient(px, py, 1, px, py, 26); gl.addColorStop(0, 'rgba(255,210,110,0.7)'); gl.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gl; g.fillRect(px - 26, py - 26, 52, 52); box(g, px - w * 0.08, y - h * 0.7, w * 0.17, h * 0.32, 2, '#ffe08a'); } }
      disc(g, CHURCH[0] - 18, CHURCH[1] - 70, 6.5, '#ffe9a8');
    }
    for (const [i, x, y] of [[0, 78, 930], [1, 334, 926], [2, 1732, 926]]) for (let j = 0; j < 4; j++) { const q = fm(t * 0.24 + j / 4 + i * 0.13, 1); disc(g, x + 9 + 16 * q * q + 3 * Math.sin(t + j), y - 2 - 52 * q, 4 + 8 * q, `rgba(255,255,255,${(0.34 * (1 - q)).toFixed(3)})`); }
    // Bach: helle Streifen, unter dem Rad schäumt es
    g.lineCap = 'round'; for (let i = 0; i < 13; i++) { const q = fm(A.hash(i, 101) + t * 0.03 * (1 + A.hash(i, 103)), 1), x = 1220 - 540 * q, y = 968 + 48 * A.hash(i, 107); line(g, [[x, y], [x - 24 - 20 * A.hash(i, 109), y]], 3, `rgba(255,255,255,${(0.42 * Math.sin(Math.PI * q)).toFixed(3)})`); }
  }

  // ------------------------------------------------------------------ Kleine Bahn: bringt jede Minute die Restzeit
  function train(g, sim, t, T, day) {
    const e = Math.floor(t / 60 + 1e-9), u = t - 60 * e, rem = Math.round((T - 60 * e) / 60); if (t >= T || e === 0 || u > 17) return;
    const txt = rem === 1 ? 'FINAL MINUTE' : `${rem} MIN LEFT`, cars = txt.length, cw = 46, x0 = -80 + 148 * u, y = 1053;             // Spitze der Lok
    const wheel = (x) => { disc(g, x, y - 6, 7, INK); disc(g, x, y - 6, 3, '#dfe6f2'); };
    const lx = x0, col = rem === 1 ? RED : '#e0503f';
    for (let j = 0; j < 5; j++) { const q = fm(t * 0.9 + j / 5, 1); disc(g, lx - 18 - 70 * q, y - 62 - 34 * q, 6 + 12 * q, `rgba(255,255,255,${(0.6 * (1 - q)).toFixed(3)})`); }
    box(g, lx - 66, y - 48, 34, 40, 5, INK); box(g, lx - 63, y - 45, 28, 34, 4, col); box(g, lx - 58, y - 40, 18, 14, 3, day.night > 0.3 ? '#ffe08a' : '#bfe4ff'); box(g, lx - 36, y - 36, 44, 28, 8, INK); box(g, lx - 34, y - 33, 39, 22, 7, col); box(g, lx - 22, y - 56, 12, 22, 3, INK); disc(g, lx + 6, y - 24, 5, '#ffe9a8'); for (const w of [-54, -26, -4]) wheel(lx + w);
    for (let i = 0; i < cars; i++) {
      const cx = lx - 72 - cw * (i + 1), ch = txt[cars - 1 - i]; line(g, [[cx + cw - 4, y - 12], [cx + cw + 4, y - 12]], 4, INK);
      if (ch === ' ') { box(g, cx + 2, y - 20, cw - 6, 12, 3, INK); box(g, cx + 5, y - 30, cw - 12, 12, 4, '#b07a45'); } else { box(g, cx + 1, y - 46, cw - 4, 38, 6, INK); box(g, cx + 4, y - 43, cw - 10, 32, 4, rem === 1 ? GOLD : CREAM); g.font = `900 30px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(ch, cx + cw / 2 - 1, y - 26); }
      wheel(cx + 11); wheel(cx + cw - 13);
    }
  }

  // ------------------------------------------------------------------ Mühlrad und Uhr
  function wheelBack(g, el, t, day) {
    const { W, H } = X(), a = X().wheelA(t, el.phase0), c = W.x, d = W.y, fast = X().turbo(t);
    // Streben zum Boden
    for (const s of [-1, 1]) { plank(g, c + s * 210, 1016, c + s * 96, d + 300, 20, '#c98f56', '#7d4f28'); }
    // Rückwand des Kanals
    g.beginPath(); g.arc(c, d, W.rc + 4, 0, TAU); g.arc(c, d, W.r0 - 4, 0, TAU, true); g.fillStyle = 'rgba(24,22,48,0.62)'; g.fill();
    // Wasser läuft außen mit, wenn das Rad schneller dreht
    if (fast) { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const q = a * 1.6 + i * TAU / 26, r = W.r0 + 12 + 46 * A.hash(i, 113); g.beginPath(); g.arc(c, d, r, q, q + 0.12); g.lineWidth = 4; g.strokeStyle = 'rgba(150,225,255,0.5)'; g.stroke(); } }
    for (let i = 0; i < W.n; i++) {
      const q = a + i * TAU / W.n, x = Math.cos(q), y = Math.sin(q);
      line(g, [[c + (W.r0 - 2) * x, d + (W.r0 - 2) * y], [c + W.r1 * x, d + W.r1 * y]], 14, INK); line(g, [[c + W.r0 * x, d + W.r0 * y], [c + (W.r1 - 0.5) * x, d + (W.r1 - 0.5) * y]], 9, i % 2 ? '#e0a865' : '#c98a4a');
    }
    // Felge innen: Holzring mit Messingnägeln und Laternen, dreht mit
    g.beginPath(); g.arc(c, d, W.r0, 0, TAU); g.arc(c, d, 306, 0, TAU, true); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(c, d, W.r0 - 3, 0, TAU); g.arc(c, d, 311, 0, TAU, true); const wd = g.createLinearGradient(c, d - W.r0, c, d + W.r0); wd.addColorStop(0, '#f0bd7c'); wd.addColorStop(1, '#a9682f'); g.fillStyle = wd; g.fill();
    for (let i = 0; i < W.n; i++) { const q = a + (i + 0.5) * TAU / W.n, x = c + 322 * Math.cos(q), y = d + 322 * Math.sin(q); if (i % 3 === 0) { const n = day.night; if (n > 0.1) { const gl = g.createRadialGradient(x, y, 2, x, y, 30); gl.addColorStop(0, `rgba(255,214,120,${(0.8 * n).toFixed(3)})`); gl.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gl; g.fillRect(x - 30, y - 30, 60, 60); } disc(g, x, y, 8, INK); disc(g, x, y, 5.6, n > 0.1 ? '#ffe9a8' : GOLD); } else disc(g, x, y, 3, 'rgba(70,40,14,0.75)'); }
    void H;
  }
  /** Verkleidung links (trägt die Murmeln hinauf) und Schutzblech rechts: Kupferrinne. */
  function casing(g) {
    const { W } = X(), deg = Math.PI / 180, arc = (a0, a1, w, c) => { g.beginPath(); g.arc(W.x, W.y, W.rc, a0 * deg, a1 * deg); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
    for (const [a0, a1] of [[88, 262], [-45, 50]]) { arc(a0, a1, 22, INK); arc(a0, a1, 16, '#b8703a'); g.beginPath(); g.arc(W.x, W.y, W.rc + 3, a0 * deg, a1 * deg); g.lineWidth = 5; g.strokeStyle = '#eaa868'; g.stroke(); }
    for (let i = 0; i <= 11; i++) { const q = (92 + i * 15.2) * deg; disc(g, W.x + W.rc * Math.cos(q), W.y + W.rc * Math.sin(q), 4, '#6b3714'); }
    for (let i = 0; i <= 6; i++) { const q = (-42 + i * 15) * deg; disc(g, W.x + W.rc * Math.cos(q), W.y + W.rc * Math.sin(q), 4, '#6b3714'); }
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  /** Ziffern in festen Zellen: Die Uhr zappelt nicht, wenn eine 1 kommt. */
  function digits(g, s, x, y, size, color) {
    const cw = size * 0.585, co = size * 0.3, w = [...s].reduce((n, c) => n + (c === ':' ? co : cw), 0); let px = x - w / 2;
    g.font = `900 ${size}px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = color;
    for (const c of s) { const q = c === ':' ? co : cw; g.fillText(c, px + q / 2, y - (c === ':' ? size * 0.05 : 0)); px += q; }
  }
  function clock(g, sim, el, t, T) {
    const { W } = X(), c = W.x, d = W.y, left = Math.max(0, T - t), s = Math.ceil(left - 1e-6), last = left <= 60 && !el.done, frac = left / T, beat = last && left <= 10 && left > 0 ? Math.max(0, 1 - 4 * (s - left)) : 0;
    const face = g.createRadialGradient(c - 60, d - 100, 40, c, d, 312); face.addColorStop(0, last ? '#4a1f3e' : '#273a78'); face.addColorStop(1, last ? '#240d26' : '#121b40'); disc(g, c, d, 307, INK); g.fillStyle = face; g.beginPath(); g.arc(c, d, 303, 0, TAU); g.fill();
    // Ring: verbleibende Zeit, ein Feld je Minute
    const r = 283, n = Math.round(T / 60), a0 = -Math.PI / 2; g.lineCap = 'butt';
    g.beginPath(); g.arc(c, d, r, 0, TAU); g.lineWidth = 24; g.strokeStyle = last ? '#4d2246' : '#2b3c7c'; g.stroke();
    if (frac > 0) { g.beginPath(); g.arc(c, d, r, a0, a0 + TAU * frac); g.lineWidth = 24; g.strokeStyle = last ? RED : GOLD; g.stroke(); g.beginPath(); g.arc(c, d, r + 6, a0, a0 + TAU * frac); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.stroke(); }
    for (let i = 0; i < n; i++) { const q = a0 + i * TAU / n; line(g, [[c + (r - 13) * Math.cos(q), d + (r - 13) * Math.sin(q)], [c + (r + 13) * Math.cos(q), d + (r + 13) * Math.sin(q)]], 5, last ? '#240d26' : '#121b40', 'butt'); }
    if (frac > 0 && frac < 1) { const q = a0 + TAU * frac; disc(g, c + r * Math.cos(q), d + r * Math.sin(q), 17, INK); disc(g, c + r * Math.cos(q), d + r * Math.sin(q), 13, '#ffffff'); }
    if (beat > 0) { g.beginPath(); g.arc(c, d, r, 0, TAU); g.lineWidth = 24; g.strokeStyle = `rgba(255,110,90,${(0.85 * beat).toFixed(3)})`; g.stroke(); }
    if (el.done && sim.t - sim.winnerT > 2.6) return winnerFace(g, sim, el, sim.t - sim.winnerT - 2.6);
    const txt = mmss(s), five = txt.length > 4, size = (five ? 202 : 240) * (1 + 0.025 * beat); g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; digits(g, txt, c, d + size * 0.355, size, last ? '#fff1e4' : CREAM); g.restore();
    A.text(g, el.done ? 'TIME IS UP' : 'MOST LAPS WINS', c, d - 128, 36, { align: 'center', weight: 900, spacing: 3, color: last ? '#ffb9a6' : GOLD, max: 400 });
    // Unter der Zeit: wie die Strecke gerade heißt, kurz vor dem Umbau die nächste
    const q = X().minute(t, X().minutesOf(sim)), S = X().SETS, next = !el.done && q.u >= 50 && q.e + 1 < X().minutesOf(sim);
    if (el.done) return;
    const nm = next ? S[X().setOf(q.e + 1, X().minutesOf(sim))] : S[q.cur], k = next ? smooth((q.u - 50) / 0.4) : smooth(q.u / 0.4);
    if (last) { A.text(g, 'LAPS COUNT DOUBLE', c, d + 156, 36, { align: 'center', weight: 900, spacing: 1, color: GOLD, max: 400 }); return; }
    A.text(g, next ? 'NEXT' : 'COURSE', c, d + 132, 22, { align: 'center', weight: 800, spacing: 5, color: '#9fb0ea', alpha: k }); A.text(g, next && q.e + 1 === X().minutesOf(sim) - 1 ? 'FINAL MINUTE' : nm.title, c, d + 172, 36, { align: 'center', weight: 900, spacing: 1, alpha: k, max: 360 });
  }
  function winnerFace(g, sim, el, a) {
    const { W } = X(), M = sim.roster[sim.winner], i = sim.runners.findIndex((u) => u.rid === sim.winner), k = back1(a / 0.45), c = W.x, d = W.y;
    g.save(); g.translate(c, d); for (let j = 0; j < 12; j++) { const q = j * TAU / 12 + a * 0.12; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 262, q, q + TAU / 24); g.closePath(); g.fillStyle = 'rgba(255,214,110,0.13)'; g.fill(); } g.restore();
    const y = d - 62 + 5 * Math.sin(a * 2.4); A.marble(g, c, y, 104 * k, M.name, M.color, 0.12 * Math.sin(a * 1.7), { noShadow: true, cm: M.cm, mood: 'win', t: sim.t, id: M.id, crown: true });
    const f = clamp((a - 0.25) / 0.3); A.text(g, `${M.name} WINS!`, c, d + 118, 74, { align: 'center', weight: 900, spacing: 1, color: '#fff3c4', alpha: f, max: 470 });
    const tie = el.pts.some((v, j) => j !== i && v === el.pts[i]), f2 = clamp((a - 0.6) / 0.3); A.text(g, `${el.pts[i]} LAPS`, c, d + 172, 42, { align: 'center', weight: 900, spacing: 3, color: GOLD, alpha: f2 }); if (tie) A.text(g, 'TIED, BUT FURTHER AHEAD', c, d + 214, 23, { align: 'center', weight: 800, spacing: 1, color: '#cfd8ff', alpha: f2, max: 330 });
  }

  // ------------------------------------------------------------------ Strecke im Tal
  /** Wie weit ein Teil da ist (0 weg, 1 fest) und wie weit es beim Kommen und Gehen versetzt ist. */
  function showing(p, q) {
    const { ON, STEP } = X();
    if (p.set === q.cur) return q.e === 0 ? 1 : clamp((q.u - (ON + STEP * p.row - 0.38)) / 0.4);
    return p.set === q.prev ? -clamp(1 - (q.u - STEP * 0.5 * p.row) / 0.3) : 0;
  }
  function part(g, p, t, el) {
    const [c, e] = TONE[p.set], H = X().H, b = p.body;
    if (p.kind === 'lane') {
      const d = p.d, at = (f) => { const x = d.x0 + (d.x1 - d.x0) * f; return [x, X().laneY(d, x) + H]; }, knee = X().lanePts(d).map(([x, y]) => [x, y + H]);
      for (const f of [0.18, 0.82]) { const [x, y] = at(f); box(g, x - 7, y, 14, 30, 3, INK); box(g, x - 4, y, 8, 27, 2, '#8b99bd'); }
      if (p.cut) { const [a, z] = p.cut; board2(g, [knee[0], knee[1], at(a)], 16, c, e); board2(g, [at(z), knee[2]], 16, c, e); } else board2(g, knee, 16, c, e);
    } else if (p.kind === 'belt') {
      const d = p.d, l = Math.hypot(d.x1 - d.x0, d.y1 - d.y0), v = X().beltV(p, t), pos = p.v * t * (p.half ? 0 : 1) + (p.half ? beltPos(p, t) : 0), ux = (d.x1 - d.x0) / l, uy = (d.y1 - d.y0) / l;
      const lay = (w, c0, dy) => line(g, [[d.x0, d.y0 + H + dy], [d.x1, d.y1 + H + dy]], w, c0), rev = v < 0; lay(36, INK, 7); lay(29, rev ? '#7a2f38' : e, 7); lay(18, INK, 0); lay(13, rev ? '#ff7d6b' : c, 0);      // Band vorn, Kasten darunter
      g.save(); g.lineCap = 'round'; for (let s = fm(pos, 40); s < l - 6; s += 40) { const x = d.x0 + ux * s, y = d.y0 + uy * s + H + 7, w = rev ? -1 : 1; line(g, [[x - 5 * ux * w, y - 8], [x + 6 * ux * w, y], [x - 5 * ux * w, y + 8]], 5, '#ffffff'); } g.restore();
      for (const q of [0, 1]) { const x = d.x0 + (d.x1 - d.x0) * q, y = d.y0 + (d.y1 - d.y0) * q + H + 7, w = pos / 14; disc(g, x, y, 18, INK); disc(g, x, y, 13, '#dfe6f2'); for (let j = 0; j < 3; j++) { const q1 = w * d.dir + j * TAU / 3; disc(g, x + 7 * Math.cos(q1), y + 7 * Math.sin(q1), 2.6, INK); } disc(g, x, y, 3, INK); }
    } else if (p.kind === 'spin') {
      line(g, [[p.x, p.y], [p.x, p.y + 60]], 0.01, INK);
      for (let i = 0; i < p.arms; i++) { const a = b.a + i * TAU / p.arms, x = p.x + p.arm * Math.cos(a), y = p.y + p.arm * Math.sin(a); line(g, [[p.x, p.y], [x, y]], 15, INK); line(g, [[p.x, p.y], [x, y]], 9, i % 2 ? '#ffffff' : p.set === 0 ? '#ffd34d' : '#ff7d5e'); }
      disc(g, p.x, p.y, 13, INK); disc(g, p.x, p.y, 9, GOLD); disc(g, p.x - 2, p.y - 3, 3, '#fff7d8');
    } else if (p.kind === 'pads') {
      for (const s of p.pads) { const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2; line(g, [[mx, my + 6], [mx - 7, my + 16], [mx + 7, my + 24], [mx, my + 34]], 4, '#c3cde6'); line(g, [[s.ax, s.ay], [s.bx, s.by]], 22, INK); line(g, [[s.ax, s.ay], [s.bx, s.by]], 16, c); line(g, [[s.ax, s.ay - 3], [s.bx, s.by - 3]], 5, '#ffffff'); }
    } else if (p.kind === 'wave') {
      const q = b.shapes[0], hx = Math.abs(q.bx), x = b.x, y = b.y, l = p.w / 2 - 1; void hx;
      g.save(); g.translate(x, y); g.rotate(b.a); box(g, -l - 1, -H - 3, 2 * l + 2, 78, 5, INK); const w = g.createLinearGradient(0, -H, 0, 72); w.addColorStop(0, c); w.addColorStop(1, e); g.fillStyle = w; g.beginPath(); g.roundRect(-l + 2, -H, 2 * l - 4, 72, 4); g.fill(); box(g, -l + 2, -H, 2 * l - 4, 6, 3, '#ffffff'); g.restore();
    } else if (p.kind === 'cap') {
      const hit = 0; box(g, p.x - 8, p.y + 4, 16, 30, 6, INK); box(g, p.x - 5, p.y + 6, 10, 25, 4, '#fff3dc'); disc(g, p.x, p.y, p.rad + 2 + hit, INK); disc(g, p.x, p.y, p.rad - 1, '#ff6458'); disc(g, p.x - 8, p.y - 7, 5, '#fff'); disc(g, p.x + 8, p.y - 3, 4.4, '#fff'); disc(g, p.x - 1, p.y + 9, 3.6, '#fff');
    } else if (p.kind === 'peg') { for (const [r, o, w] of [[7, INK, 6.6], [7, '#ffffff', 4.6]]) for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + 0.3; disc(g, p.x + r * Math.cos(q), p.y + r * Math.sin(q), w, o); } disc(g, p.x, p.y, 5.4, '#ffb52e');      // Blüte, damit niemand sie für eine Murmel hält
   
    } else if (p.kind === 'trap') {
      const op = X().isOpen(p, t), u = fm(t + p.shift, p.period), k = op ? Math.min(1, u / 0.16, (p.open - u) / 0.16) : 0, warn = !op && p.period - u < 0.6, l = Math.hypot(p.xb - p.xa, p.yb - p.ya), a0 = Math.atan2(p.yb - p.ya, p.xb - p.xa), a = a0 + (p.dir > 0 ? 1 : -1) * k * 1.35;
      const x = p.xa, y = p.ya + H, jit = warn ? 1.6 * Math.sin(t * 60) : 0; plank(g, x, y + jit, x + l * Math.cos(a), y + l * Math.sin(a) + jit, 13, warn ? '#ff6a55' : '#ffffff', warn ? '#b32c1c' : '#a9b4d0'); disc(g, x, y, 8, INK); disc(g, x, y, 5, GOLD);
    } else if (p.kind === 'rock') {
      const co = Math.cos(b.a), si = Math.sin(b.a), at = (l) => [p.x - l * co, p.y - l * si], [ex, ey] = at(p.len - 26), wx = ex + 14, wy = p.y - 62;
      line(g, [[wx, wy], [ex, ey]], 5, INK); line(g, [[wx, wy], [ex, ey]], 2.4, '#dfe6f2'); disc(g, wx, wy, 12, INK); disc(g, wx, wy, 8, GOLD); disc(g, wx, wy, 3, INK);      // Winde und Kette
      plank(g, ...at(p.len), ...at(0), 16, c, e); for (const f of [0.2, 0.4, 0.6, 0.8]) { const [x, y] = at(p.len * f); disc(g, x, y + 1, 2.6, e); } disc(g, p.x, p.y, 11, INK); disc(g, p.x, p.y, 7, GOLD);
    } else if (p.kind === 'gate') {
      const op = X().isOpen(p, t), u = fm(t + p.shift, p.period), k = op ? Math.min(1, u / 0.14, (p.open - u) / 0.14) : 0, y = p.y - 4;
      box(g, p.x - 9, y - 96, 18, 12, 3, INK); const h = 58 * (1 - 0.82 * k); line(g, [[p.x, y - 84], [p.x, y - 84 + h]], 15, INK); g.save(); g.beginPath(); g.rect(p.x - 5, y - 86, 10, h + 4); g.clip(); for (let s = 0; s < 6; s++) { g.fillStyle = s % 2 ? '#fff' : RED; g.fillRect(p.x - 5, y - 86 + s * 12, 10, 12); } g.restore();
      box(g, p.x + 10, y - 104, 22, 40, 6, INK); disc(g, p.x + 21, y - 94, 7, op ? '#4a2230' : '#ff5348'); disc(g, p.x + 21, y - 76, 7, op ? '#5cf08c' : '#1f4a34');
    }
    void el;
  }
  /** Weg des Bandes bis zur Zeit t (für die Pfeile): Summe des Tempos, als reine Funktion der Zeit. */
  function beltPos(p, t) {
    const P = 2 * p.half, half = (u, a, z) => { const r = Math.min(u, 0.5); return a * r + (z - a) * r * r + z * Math.max(0, u - 0.5); };      // Rampe 0,5 s, dann gleichmäßig
    const f = half(p.half, -p.back * p.v, p.v), b = half(p.half, p.v, -p.back * p.v), n = Math.floor((t + p.shift) / P), u = t + p.shift - n * P;
    return n * (f + b) + (u < p.half ? half(u, -p.back * p.v, p.v) : f + half(u - p.half, p.v, -p.back * p.v));
  }
  function course(g, sim, el, t) {
    const min = X().minutesOf(sim), q = X().minute(Math.min(t, min * 60 - 1e-6), min), { TOP, WALL, topY, floorY, H, W } = X();
    // Boden, Rampe und rechte Wand: helles Holz auf Stelzen
    for (const x of [1440, 1640, 1840]) { box(g, x - 9, floorY(x) + 8, 18, 1000 - floorY(x), 3, INK); box(g, x - 6, floorY(x) + 8, 12, 996 - floorY(x), 2, '#8b99bd'); }
    { const w = X().WEDGE, p = () => { g.beginPath(); g.moveTo(w[0][0], w[0][1] + H); g.lineTo(w[1][0], w[1][1] + H); g.lineTo(w[0][0], floorY(WALL) + H); g.closePath(); }; p(); g.fillStyle = '#7d5128'; g.fill(); plank(g, ...w.flatMap(([x, y]) => [x, y + H]), 16, '#f0cd96', '#a06c36'); }      // Keil in der Ecke
    plank(g, WALL, floorY(WALL) + H, 948, floorY(960) + H + 0.4, 16, '#f0cd96', '#a06c36');
    for (const p of el.parts) {
      const k = showing(p, q); if (k === 0) continue; const a = Math.abs(k); g.save();
      if (a < 1) { g.globalAlpha = a; const cx = 1640, cy = 560, s = k > 0 ? 0.86 + 0.14 * back1(a) : 1 + 0.1 * (1 - a); g.translate(cx, cy + (k > 0 ? -26 * (1 - a) : 50 * (1 - a))); g.scale(s, s); g.translate(-cx, -cy); }
      part(g, p, t, el); g.restore();
    }
    line(g, [[WALL + 1, 40], [WALL + 1, floorY(WALL) + 16]], 22, INK); line(g, [[WALL + 1, 40], [WALL + 1, floorY(WALL) + 14]], 15, '#c9d2e6'); line(g, [[WALL - 2, 40], [WALL - 2, floorY(WALL) + 12]], 4, '#ffffff');
    plank(g, TOP.x0 + 4, topY(TOP.x0 + 4) + H, TOP.x1, topY(TOP.x1) + H, 16, '#f0cd96', '#a06c36');
    void W;
  }
  /** Rundenbogen über der Rampe: Jede Durchfahrt zählt; ein „+1“ springt heraus. */
  function arch(g, sim, two) {
    const x = X().ARCH + 10, y = X().topY(X().ARCH), c = two ? RED : '#3fbf78';
    for (const s of [-1, 1]) { box(g, x + s * 46 - 8, y - 92, 16, 94, 4, INK); box(g, x + s * 46 - 5, y - 89, 10, 88, 3, '#ffffff'); for (let i = 0; i < 4; i++) { g.fillStyle = c; g.fillRect(x + s * 46 - 5, y - 80 + i * 22, 10, 11); } }
    box(g, x - 66, y - 126, 132, 42, 10, INK); box(g, x - 62, y - 122, 124, 34, 8, c); A.text(g, two ? 'LAP ×2' : 'LAP', x, y - 95, 28, { align: 'center', weight: 900, spacing: 2, color: '#fff' });
  }
  function laps(g, sim) {
    const list = sim.notes.filter((n) => n.kind === 'lt' && n.what === 'lap' && sim.t - n.t < 0.95 && sim.t >= n.t).slice(-4), x = X().ARCH + 10, y = X().topY(X().ARCH) - 138;
    list.forEach((n) => { const a = sim.t - n.t, M = sim.roster[n.rid], k = back1(a / 0.18), al = clamp((0.95 - a) / 0.25), o = list.filter((m) => m.t > n.t).length; g.save(); g.globalAlpha = al; g.translate(x + 92 + o * 92, y + 26 - 30 * a); g.scale(k, k); disc(g, -18, 0, 17, INK); A.marble(g, -18, 0, 15, M.name, M.color, 0, { noShadow: true, cm: M.cm, mood: 'win', t: 0, id: M.id }); A.text(g, n.two ? '+2' : '+1', 4, 13, 36, { weight: 900, color: n.two ? '#ffd34d' : '#ffffff' }); g.restore(); });
  }

  // ------------------------------------------------------------------ Sterne: eine Runde geschenkt
  function star(g, x, y, r, rot = 0, rim = 4, flat = '') {
    const p = () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * 0.5 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); };
    g.lineJoin = 'round'; p(); g.lineWidth = rim * 2; g.strokeStyle = INK; g.stroke(); const gr = g.createLinearGradient(x, y - r, x, y + r); gr.addColorStop(0, '#fff0a0'); gr.addColorStop(1, '#ffb31f'); g.fillStyle = flat || gr; g.fill();
    if (r > 12) { g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.2, y + r * 0.02, r * 0.075, r * 0.13, 0, 0, TAU); g.fill(); } g.lineWidth = r * 0.07; g.strokeStyle = INK; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + r * 0.14, r * 0.15, 0.3, Math.PI - 0.3); g.stroke(); }
  }
  function starArt(g, sim, el, two) {
    if (el.star) {
      const a = sim.t - el.stT, k = back1(a / 0.4), x = el.stX, y = el.stY - 5 * Math.sin(sim.t * 3.2), gl = g.createRadialGradient(x, y, 6, x, y, 74); gl.addColorStop(0, 'rgba(255,226,120,0.75)'); gl.addColorStop(1, 'rgba(255,210,90,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 74, 0, TAU); g.fill();
      if (a < 0.7) { g.beginPath(); g.arc(x, y, 30 + 130 * a, 0, TAU); g.lineWidth = 6 * (1 - a / 0.7); g.strokeStyle = 'rgba(255,236,160,0.9)'; g.stroke(); }
      star(g, x, y, 27 * k, 0.12 * Math.sin(sim.t * 2.4)); if (a > 0.25) { const f = clamp((a - 0.25) / 0.2); g.save(); g.globalAlpha = f; box(g, x - 50, y - 66, 100, 32, 9, INK); box(g, x - 47, y - 63, 94, 26, 7, two ? RED : GOLD); g.font = `900 20px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = two ? '#fff' : INK; g.fillText(two ? '+2 LAPS' : '+1 LAP', x, y - 49); g.restore(); }
    }
    for (const n of sim.notes) {
      if (n.kind !== 'lt' || n.what !== 'star') continue; const a = sim.t - n.t; if (a < 0 || a > 1.5) continue; const M = sim.roster[n.rid], al = clamp((1.5 - a) / 0.35);
      g.save(); g.globalAlpha = al; for (let i = 0; i < 10; i++) { const q = i * TAU / 10 + 0.3, r = 26 + 92 * (1 - Math.pow(1 - clamp(a / 0.7), 3)); star(g, n.x + r * Math.cos(q), n.y + r * Math.sin(q), 9 * (1 - 0.6 * clamp(a / 0.9)), a * 4 + i, 2); }
      const k = back1(a / 0.22), y = n.y - 58 - 18 * a; g.translate(clamp(n.x, 1420, 1770), y); g.scale(k, k); const s = `${M.name} +${n.two ? '2' : '1'}`; g.font = `900 34px ${A.S.font}`; const w = g.measureText(s).width + 74; box(g, -w / 2 - 4, -29, w + 8, 58, 16, INK); box(g, -w / 2, -25, w, 50, 13, GOLD); A.marble(g, -w / 2 + 28, 0, 18, M.name, M.color, 0, { noShadow: true, cm: M.cm, mood: 'win', t: 0, id: M.id }); g.font = `900 34px ${A.S.font}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(s, -w / 2 + 54, 2); g.restore();
    }
  }

  // ------------------------------------------------------------------ Tafel links
  const ROW = 63, BX = 26, BY = 34, BW = 448;
  function board(g, sim, el, t, T) {
    const last = T - t <= 60 && !el.done, h = 74 + 12 * ROW + 12; box(g, BX - 4, BY - 4, BW + 8, h + 8, 24, INK); box(g, BX, BY, BW, h, 20, 'rgba(26,36,80,0.97)'); box(g, BX, BY, BW, 66, 20, last ? '#c23a34' : '#33498f'); g.fillStyle = last ? '#c23a34' : '#33498f'; g.fillRect(BX, BY + 40, BW, 26);
    A.text(g, el.done ? 'FINAL RESULT' : last ? 'LAPS ×2' : 'LAPS', BX + 24, BY + 46, 36, { weight: 900, spacing: 2 }); A.text(g, el.done ? '' : 'LIVE', BX + BW - 24, BY + 44, 26, { weight: 900, spacing: 3, align: 'right', color: '#ffd9d0' }); if (!el.done) disc(g, BX + BW - 104, BY + 35, 7 + Math.sin(t * 4), '#ff6458');
    const n = sim.runners.length, order = sim.runners.map((u, i) => i).sort((a, b) => el.rk[b] - el.rk[a]);
    for (const i of order) {
      const M = sim.roster[sim.runners[i].rid], a = sim.t - el.rt[i], k = smooth(a / 0.4), pos = el.rf[i] + (el.rk[i] - el.rf[i]) * k, y = BY + 74 + pos * ROW, first = el.rk[i] === 0, up = el.rk[i] < el.rf[i] && a < 1.1 ? 1 - clamp((a - 0.7) / 0.4) : 0;
      const win = el.done && first; g.fillStyle = win ? 'rgba(255,200,61,0.95)' : first ? 'rgba(255,200,61,0.24)' : Math.round(pos) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)'; g.beginPath(); g.roundRect(BX + 8, y, BW - 16, ROW - 6, 12); g.fill();
      if (up > 0) { g.fillStyle = `rgba(110,240,160,${(0.26 * up).toFixed(3)})`; g.beginPath(); g.roundRect(BX + 8, y, BW - 16, ROW - 6, 12); g.fill(); }
      const cy = y + 25, ink = win ? INK : '#ffffff', txt = (s, x, yy, z, o) => { g.font = `900 ${z}px ${A.S.font}`; g.textAlign = o && o.r ? 'right' : 'left'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '0px'; g.fillStyle = (o && o.c) || ink; g.fillText(s, x, yy); };
      txt(String(Math.round(pos) + 1), BX + 46, cy + 2, 26, { r: 1, c: win ? INK : first ? GOLD : '#a9b7ea' });
      A.marble(g, BX + 78, cy + 1, 20, M.name, M.color, 0.1, { noShadow: true, cm: M.cm, mood: first ? 'lead' : '', t: sim.t, id: M.id });
      if (first) A.crown(g, BX + 78, cy - 17, 17);
      txt(M.name, BX + 110, cy + 2, 32); const lapA = sim.t - el.lapT[i], pop = el.lapT[i] >= 0 && lapA < 0.5 ? 1 + 0.28 * Math.sin(Math.PI * lapA / 0.5) : 1;
      g.save(); g.translate(BX + BW - 26, cy + 1); g.scale(pop, pop); txt(String(el.pts[i]), 0, 0, 40, { r: 1, c: win ? INK : lapA < 0.5 && el.lapT[i] >= 0 ? '#ffe27a' : '#ffffff' }); g.restore();
      if (el.stars[i]) { const wn = String(el.stars[i]); star(g, BX + BW - 116, cy + 1, 11, 0, 2.5, win ? '#ffffff' : ''); txt(wn, BX + BW - 100, cy + 2, 22, { c: win ? INK : '#ffe27a' }); }
      // schmaler Balken: wie weit sie in dieser Runde ist
      const bx = BX + 110, bw = BW - 200, by = y + ROW - 16; box(g, bx, by, bw, 5, 2.5, win ? 'rgba(20,26,54,0.25)' : 'rgba(255,255,255,0.14)'); if (el.way[i] > 0.01) box(g, bx, by, Math.max(5, bw * clamp(el.way[i])), 5, 2.5, win ? INK : M.name === 'PANDA' ? '#ffffff' : M.color);
    }
    void n;
  }

  // ------------------------------------------------------------------ Ansagen
  function banner(g, x, y, a, hold, head, sub, big, col) {
    const k = fade(a, 0.14, hold, 0.3); if (k <= 0) return; const z = big ? 66 : 48, s = 0.8 + 0.2 * back1(a / 0.24); g.save(); g.globalAlpha = k; g.translate(x, y); g.scale(s, s);
    g.font = `900 ${z}px ${A.S.font}`; const w = Math.max(g.measureText(head).width, big ? 620 : 300) + (big ? 110 : 70), h = big ? 132 : 118; box(g, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 24, INK); box(g, -w / 2, -h / 2, w, h, 20, col);
    A.text(g, head, 0, big ? 8 : 0, z, { align: 'center', weight: 900, spacing: 1 }); A.text(g, sub, 0, big ? 48 : 40, big ? 32 : 27, { align: 'center', weight: 900, spacing: 2, color: big ? '#ffe9a8' : '#ffffff' }); g.restore();
  }
  function announce(g, sim, el, t) {
    const S = X().SETS, set = sim.notes.filter((n) => n.kind === 'lt' && n.what === 'set').pop();
    if (set && !el.done) { const a = sim.t - set.t, s = S[set.set]; if (set.set === 0) banner(g, 960, 1000, a, 3, 'FINAL MINUTE', 'EVERY LAP COUNTS DOUBLE', true, '#d2382f'); else banner(g, 1632, 500, a, 1.7, s.title, s.rule, false, TONE[set.set][1]); }
    const tu = sim.notes.filter((n) => n.kind === 'lt' && n.what === 'turbo').pop(); if (tu && !el.done) { const a = sim.t - tu.t; banner(g, 960, 962, a, 1.5, 'TURBO WHEEL', '10 SECONDS FASTER', false, '#1f7fc0'); }
    const le = el.leadT > 24 && !el.done ? sim.t - el.leadT : -1; if (le >= 0 && le < 1.9) { const M = sim.roster[sim.runners[el.lead].rid], k = fade(le, 0.15, 1.3, 0.4), x = BX + BW + 14 + 10 * Math.sin(le * 9) * Math.max(0, 1 - le * 2); g.save(); g.globalAlpha = k; poly(g, [[x - 14, BY + 102], [x + 8, BY + 86], [x + 8, BY + 118]], INK); box(g, x + 4, BY + 74, 190, 56, 14, INK); box(g, x + 8, BY + 78, 182, 48, 11, GOLD); g.font = `900 24px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('NEW LEADER', x + 99, BY + 103); g.restore(); void M; }
    if (t < 3.4) { const k = fade(t + 0.3, 0.01, 2.9, 0.5); g.save(); g.globalAlpha = k; box(g, 1412, 560, 436, 150, 24, INK); box(g, 1418, 566, 424, 138, 20, '#33498f'); A.text(g, 'PICK YOUR', 1630, 622, 50, { align: 'center', weight: 900, spacing: 1 }); A.text(g, 'MARBLE!', 1630, 682, 60, { align: 'center', weight: 900, spacing: 1, color: GOLD }); g.restore(); }
  }

  // ------------------------------------------------------------------ Schluss: Feuerwerk links und Mitte, rechts Ruhe
  const SPARK = ['#ffd34d', '#ff7d6b', '#7fe3ff', '#b7f07a', '#ff9bd2', '#ffffff'];
  /** Große Blüten vor dem Rad, aber hinter Uhr, Tafel und Strecke. Alles folgt allein aus der Zeit a seit 0:00. */
  function fireworks(g, a) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < X().FIRE.n; i++) {
      const b = a - X().fireAt(i), up = X().FIRE.up, life = 2; if (b < 0 || b > up + life) continue;
      const k = (i * 2) % 3, h = (n) => A.hash(i, 200 + n), px = k === 0 ? 510 + 130 * h(3) : k === 1 ? 800 + 320 * h(3) : 1190 + 130 * h(3), y = k === 1 ? 50 + 60 * h(9) : 90 + 230 * h(9);
      if (b < up) { const q = b / up, e = 1 - (1 - q) * (1 - q), ry = 930 - (930 - y) * e, tail = 90 * (1 - q) + 14, gr = g.createLinearGradient(0, ry, 0, ry + tail); gr.addColorStop(0, 'rgba(255,240,190,0.95)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = gr; g.beginPath(); g.moveTo(px, ry); g.lineTo(px + 3 * Math.sin(b * 30), ry + tail); g.stroke(); continue; }
      const q = (b - up) / life, open = 1 - Math.pow(1 - q, 4), R = 165 + 85 * h(11), c0 = SPARK[Math.floor(5 * h(13))], c1 = SPARK[(Math.floor(5 * h(13)) + 2) % 5], al = Math.pow(1 - q, 0.75), fall = 95 * q * q;
      const gl = g.createRadialGradient(px, y, 4, px, y, R * 1.25); gl.addColorStop(0, c0); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5 * Math.pow(1 - q, 3); g.fillStyle = gl; g.beginPath(); g.arc(px, y, R * 1.25, 0, TAU); g.fill();
      if (q < 0.07) { g.globalAlpha = 1 - q / 0.07; disc(g, px, y, 34, '#ffffff'); }
      for (const [n, z, col, w0] of [[30, 1, c0, 5], [18, 0.6, c1, 4.4], [9, 0.28, '#ffffff', 3.6]]) for (let j = 0; j < n; j++) {
        const w = (j + 0.35 * A.hash(i * 40 + j, 215)) * TAU / n + i, r1 = R * z * open * (0.9 + 0.2 * A.hash(i * 40 + j, 217)), r0 = r1 * (0.45 + 0.5 * q), co = Math.cos(w), si = Math.sin(w), tw = q > 0.55 ? 0.55 + 0.45 * Math.sin(b * 34 + j * 2.1) : 1;
        g.globalAlpha = al * 0.9; line(g, [[px + r0 * co, y + r0 * si + fall * 0.8], [px + r1 * co, y + r1 * si + fall]], w0 * (1 - 0.55 * q), col); g.globalAlpha = al * tw; disc(g, px + r1 * co, y + r1 * si + fall, w0 * 0.95, '#fff8e0');
      }
    }
    g.restore();
  }
  function party(g, a) {
    for (let i = 0; i < 130; i++) { const b = a - 3 * A.hash(i, 221); if (b < 0) continue; const x0 = 1320 * A.hash(i, 223), v = 130 + 130 * A.hash(i, 225), y = -30 + v * b; if (y > 1100) continue; const x = x0 + 30 * Math.sin(b * 2 + i); g.save(); g.translate(x, y); g.rotate(b * 3 + i); g.scale(1, Math.cos(b * 5 + i)); g.fillStyle = SPARK[i % 5]; g.fillRect(-7, -4, 14, 8); g.restore(); }
  }
  /** Rechts legt sich eine ruhige Nachtfläche über das Tal: Platz für zwei Videokarten. */
  function calm(g, a) {
    const k = smooth((a - 2.2) / 1.4); if (k <= 0) return; g.save(); g.globalAlpha = k; const gr = g.createLinearGradient(1296, 0, 1400, 0); gr.addColorStop(0, 'rgba(16,24,64,0)'); gr.addColorStop(1, 'rgba(16,24,64,0.94)'); g.fillStyle = gr; g.fillRect(1296, 0, 624, 1080); g.restore();
  }

  // ------------------------------------------------------------------ Einhängen
  const elOf = (sim) => sim.stage.elements.find((e) => e.type === 'laptimer');
  function back(g, sim) {
    const el = elOf(sim), t = sim.t, T = X().lenOf(sim), k = clamp(t / T), day = dayAt(k), m = g.getTransform(), scale = Math.max(0.2, Math.min(2, Math.hypot(m.a, m.b)));
    sky(g, k, day, t); flyers(g, k, t); g.drawImage(landAt(scale, day, k), 0, 0, 1920, 1080); village(g, day, t);
    wheelBack(g, el, sim.world.t, day); if (el.done) fireworks(g, t - sim.winnerT); clock(g, sim, el, t, T); course(g, sim, el, sim.world.t); train(g, sim, t, T, day);
    const lead = sim.runners[el.lead]; if (lead && t > 20) A.leaderGlow(g, lead.pm.x, lead.pm.y, sim.r, clamp((t - el.leadT) / 0.5), t);
  }
  function front(g, sim) {
    const el = elOf(sim), t = sim.t, T = X().lenOf(sim), two = T - t <= 60 && !el.done;
    casing(g);
    if (X().turbo(t)) for (let i = 0; i < 18; i++) { const q = fm(t * 1.7 + A.hash(i, 131), 1), x = 1010 + 130 * A.hash(i, 133) - 50 * q, y = 930 - 60 * Math.sin(Math.PI * q) * (0.5 + A.hash(i, 137)); disc(g, x, y, 3 + 4 * (1 - q), `rgba(190,236,255,${(0.8 * (1 - q)).toFixed(3)})`); }
    starArt(g, sim, el, two); arch(g, sim, two); if (!el.done || t - sim.winnerT < 1) laps(g, sim);
    const lead = sim.runners[el.lead]; if (lead && t > 20) A.crown(g, lead.pm.x, lead.pm.y - sim.r - 3, 17 * back1((t - el.leadT) / 0.35));
  }
  function overlay(p, g) {
    const sim = p.sim, el = elOf(sim), t = sim.t, T = X().lenOf(sim), a = el.done ? t - sim.winnerT : -1;
    if (a >= 0) calm(g, a);
    board(g, sim, el, t, T); announce(g, sim, el, t);
    if (a >= 0) { party(g, a); if (a < 0.5) { g.fillStyle = `rgba(255,250,225,${(0.5 * (1 - a / 0.5)).toFixed(3)})`; g.fillRect(0, 0, 1920, 1080); } }
  }
  /** Gesichter: Die Führende strahlt, in der Schlussminute strengen sich alle an, im Rad schauen sie nach oben. */
  function mood(sim, u) {
    const el = elOf(sim), i = sim.runners.indexOf(u), first = el.lead === i && sim.t > 20, W = X().W;
    return { mood: first ? 'lead' : '', look: u.pm.x < W.x - 60 ? [0.5, -0.85] : null };
  }

  EBS.KnockoutLaptimerArt = { install, back, front, overlay, mood, dayAt };
})(typeof window !== 'undefined' ? window : globalThis);
