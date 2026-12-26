/* Scrap Wars, Pokal: die vier Figuren, der Pokal und kleine Requisiten.
 * Jede Figur gibt es zweimal: von oben für die Arena (Trefferkreis 24 Einheiten) und von vorn für Auftakt, Werkstatt
 * und Siegerbild. Zustandslos: Alles folgt aus den übergebenen Werten (Weg, Zeit, Stimmung), nichts aus der Zahl der
 * gezeichneten Bilder. Feste Texturen werden je Figur und Schaden einmal erzeugt. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, INK = '#10161f';
  const rgb = c => { const v = parseInt(c.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`; };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const noise = (seed, i) => { let n = Math.imul(seed + 1, 374761393) ^ Math.imul(i + 1, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };
  const oval = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); };
  const rect = (g, x, y, w, h, r = 4) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const line = (g, x, y, xx, yy, color, width) => { g.beginPath(); g.moveTo(x, y); g.lineTo(xx, yy); g.strokeStyle = color; g.lineWidth = width; g.stroke(); };
  const lin = (g, x0, y0, x1, y1, ...stops) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => f.addColorStop(p, c)); return f; };
  const rad = (g, x, y, r, x1, y1, ...stops) => { const f = g.createRadialGradient(x1, y1, 0, x, y, r); stops.forEach(([p, c]) => f.addColorStop(p, c)); return f; };
  const paint = (g, fill, width = 0, color = INK) => { g.fillStyle = fill; g.fill(); if (width) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); } };
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const steel = (g, x0, y0, x1, y1) => lin(g, x0, y0, x1, y1, [0, '#eef4f6'], [.35, '#b4c1c9'], [.7, '#7d8d98'], [1, '#55636e']);
  const gold = (g, x0, y0, x1, y1) => lin(g, x0, y0, x1, y1, [0, '#fff3b8'], [.3, '#ffd34d'], [.65, '#f0a51f'], [1, '#b56a10']);

  // Farben: base/light/dark der Figur, text = Schrift- und Schussfarbe wie bisher
  const LOOK = [
    { base: '#f2452f', light: '#ff9170', dark: '#9c1f1c', trim: '#ffc83d', text: '#ff725e' },
    { base: '#22aee6', light: '#98ebff', dark: '#125f96', trim: '#fff06a', text: '#54dce8' },
    { base: '#ffb822', light: '#ffe794', dark: '#bd6f10', trim: '#7d431d', text: '#ffce63' },
    { base: '#62c238', light: '#bdf284', dark: '#2c6e25', trim: '#ee4438', text: '#b0e779' },
  ];

  // ---- Augen. Gezeichnet wie von vorn: oben = −y. side = −1 links, 1 rechts (für schräge Lider).
  function eye(g, x, y, r, o = {}) {
    const { mood = 'normal', iris = '#2a3440', look = [0, 0], blink = 0, side = 1, lid = '#444444', w = .17 } = o;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (mood === 'dead') {
      circle(g, x, y, r); paint(g, '#dfe4e6', r * w); const d = r * .45;
      line(g, x - d, y - d, x + d, y + d, INK, r * .3); line(g, x + d, y - d, x - d, y + d, INK, r * .3); g.restore(); return;
    }
    if (mood === 'joy' && !o.single) {
      g.beginPath(); g.arc(x, y + r * .42, r * .82, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = INK; g.lineWidth = r * .42; g.stroke(); g.restore(); return;
    }
    const R = mood === 'shock' ? r * 1.12 : r;
    circle(g, x, y, R); paint(g, '#ffffff'); g.save(); g.clip();
    g.fillStyle = rgba('#7fa0b8', .35); g.beginPath(); g.ellipse(x, y - R * 1.02, R * 1.1, R * .55, 0, 0, TAU); g.fill();
    const ix = x + look[0] * R * .4, iy = y + look[1] * R * .4, ir = R * (mood === 'shock' ? .4 : .62);
    circle(g, ix, iy, ir); paint(g, rad(g, ix, iy, ir, ix, iy + ir * .4, [0, mix(iris, '#ffffff', .45)], [.7, iris], [1, mix(iris, '#000000', .45)]));
    circle(g, ix, iy, ir * .56); paint(g, '#0b0f15');
    circle(g, ix - ir * .34, iy - ir * .4, ir * .3); paint(g, '#ffffff'); circle(g, ix + ir * .34, iy + ir * .36, ir * .14); paint(g, rgba('#ffffff', .8));
    // Lid: zornig zur Mitte hin tief, besorgt außen tief
    const slope = mood === 'angry' ? .5 : mood === 'worried' ? -.42 : 0, base = mood === 'angry' ? -.38 : mood === 'worried' ? -.5 : mood === 'shock' ? -2 : o.sleepy ? -.3 : -.92;
    const inner = y + R * (base + slope), outer = y + R * (base - slope), yl = side < 0 ? outer : inner, yr = side < 0 ? inner : outer, down = blink * R * 2.2;
    g.beginPath(); g.moveTo(x - R * 1.3, y - R * 1.6); g.lineTo(x + R * 1.3, y - R * 1.6); g.lineTo(x + R * 1.3, yr + down); g.lineTo(x - R * 1.3, yl + down); g.closePath();
    paint(g, lid, r * w);
    if (mood === 'joy') { g.beginPath(); g.ellipse(x, y + R * 1.25, R * 1.25, R * .75, 0, 0, TAU); paint(g, lid, r * w); star(g, ix - ir * .1, iy - ir * .25, ir * .5); paint(g, '#ffffff'); }
    g.restore(); circle(g, x, y, R); g.strokeStyle = INK; g.lineWidth = r * w; g.stroke(); g.restore();
  }
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .34 : r; g.lineTo(x + Math.cos(i * Math.PI / 4 - Math.PI / 2) * q, y + Math.sin(i * Math.PI / 4 - Math.PI / 2) * q); } g.closePath(); };
  const blinkAt = (t, id) => { const p = 3.1 + id * .37, u = (t + id * 1.13) % p; return u < .14 ? Math.sin(Math.PI * u / .14) : 0; };

  // ---- Von oben. x zeigt nach vorn; Maß wie in der Arena.
  const BOX = 60, RES = 5;
  const bodies = new Map();
  const TOP = [
    { // BLAZE: Kettenpanzer mit Räumschild und Flammenlack
      body(g, C) {
        rect(g, -31, -13, 9, 7, 2); paint(g, steel(g, 0, -13, 0, -6), 1.4); rect(g, -31, 6, 9, 7, 2); paint(g, steel(g, 0, 6, 0, 13), 1.4);
        poly(g, [[-25, -17], [-20, -20], [17, -20], [25, -12], [25, 12], [17, 20], [-20, 20], [-25, 17]]);
        paint(g, lin(g, -10, -22, 12, 22, [0, C.light], [.3, C.base], [.7, C.base], [1, C.dark]), 2.4);
        g.save(); poly(g, [[-25, -17], [-20, -20], [17, -20], [25, -12], [25, 12], [17, 20], [-20, 20], [-25, 17]]); g.clip();
        for (const [c, back, k] of [[C.trim, 0, 1], ['#fff1a6', 7, .62]]) {
          g.beginPath(); g.moveTo(30, -24);
          for (const [y, tip] of [[-15, -12], [-5, 0], [5, 0], [15, -12]]) { g.quadraticCurveTo(16 + back, y - 6 * k, tip + back, y - 1); g.quadraticCurveTo(14 + back, y + 1, 17 + back, y + 5); }
          g.lineTo(30, 24); g.closePath(); paint(g, c);
        }
        g.restore();
        line(g, -21, -17, 15, -17, rgba('#ffffff', .55), 1.4);
        for (const [x, y] of [[-20, -14], [-20, 14]]) { circle(g, x, y, 1.7); paint(g, '#e9eef0', .8); }
        // Räumschild mit Zähnen
        for (let i = -2; i <= 2; i++) { poly(g, [[31, i * 10 - 4], [39, i * 10], [31, i * 10 + 4]]); paint(g, '#fffbe9', 1.5); }
        g.beginPath(); g.moveTo(24, -27); g.quadraticCurveTo(31, -22, 32, 0); g.quadraticCurveTo(31, 22, 24, 27); g.lineTo(29, 28); g.quadraticCurveTo(35, 18, 35, 0); g.quadraticCurveTo(35, -18, 29, -28); g.closePath();
        paint(g, steel(g, 0, -28, 0, 28), 2);
        for (const y of [-19, -10, 0, 10, 19]) line(g, 28.5, y - 2.5, 33, y + 2.5, '#f0a51f', 2);
      },
      under(g, s) {
        for (const y of [-31, 18]) {
          rect(g, -28, y, 53, 13, 6); paint(g, '#222a33', 2);
          g.save(); rect(g, -27, y + 1, 51, 11, 5); g.clip();
          const off = ((s.odo * .8) % 7 + 7) % 7;
          for (let x = -35; x < 30; x += 7) { g.fillStyle = '#4c5966'; g.fillRect(x + off, y + 1, 3.6, 11); g.fillStyle = '#6d7c8a'; g.fillRect(x + off, y + 1, 1.2, 11); }
          g.restore();
        }
      },
      head(g, s, C) {
        for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-9, d * 9); g.quadraticCurveTo(-8, d * 21, 6, d * 20); g.quadraticCurveTo(-1, d * 16, 0, d * 10); g.closePath(); paint(g, '#fff3d6', 1.8); }
        circle(g, -2, 0, 14.5); paint(g, rad(g, -2, 0, 15, -7, -5, [0, C.light], [.5, C.base], [1, C.dark]), 2.2);
        face(g, () => { for (const d of [-1, 1]) eye(g, d * 6.1, 4, 6, { ...s.eyes, mood: s.mood === 'normal' ? 'angry' : s.mood, side: d, iris: '#7a1d12', lid: C.dark }); });
      },
    },
    { // ZIGGY: Spinne mit einem großen Auge
      body(g, C) {
        oval(g, -16, 0, 14, 12.5); paint(g, lin(g, 0, -13, 0, 13, [0, C.light], [.4, C.base], [1, C.dark]), 2.2);
        g.beginPath(); g.moveTo(-27, 2); g.lineTo(-20, -5); g.lineTo(-18, 1); g.lineTo(-11, -6); g.lineTo(-13, 0); g.lineTo(-7, 0); g.lineTo(-15, 7); g.lineTo(-17, 2); g.lineTo(-23, 7); g.closePath(); paint(g, C.trim, 1.4);
        circle(g, 1, 0, 17); paint(g, rad(g, 1, 0, 18, -5, -7, [0, C.light], [.45, C.base], [1, C.dark]), 2.4);
        circle(g, 1, 0, 12.8); g.strokeStyle = rgba('#ffffff', .5); g.lineWidth = 1.6; g.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; circle(g, 1 + Math.cos(a) * 14.8, Math.sin(a) * 14.8, 1.2); paint(g, '#dff6ff', .5); }
      },
      under(g, s, C) {
        // Sechs Beine, je drei im Wechselschritt; der Weg treibt den Schritt an
        for (let i = 0; i < 6; i++) {
          const side = i < 3 ? -1 : 1, k = i % 3, tri = (i + (side > 0 ? 1 : 0)) % 2, ph = s.odo * .085 + tri * Math.PI;
          const base = [.62, 1.57, 2.45][k], step = Math.sin(ph) * 6.5, lift = Math.max(0, Math.cos(ph)), splay = s.dead ? 1.18 : 1;
          const fx = Math.cos(base) * 34 * splay + (s.dead ? 0 : step), fy = side * Math.sin(base) * 33 * splay, hx = Math.cos(base) * 13, hy = side * Math.sin(base) * 13;
          const kx = (hx + fx) / 2 + Math.cos(base) * 4 - 2, ky = (hy + fy) / 2 + side * (5 - lift * 3);
          g.lineJoin = 'round'; g.lineCap = 'round';
          g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(fx, fy); g.strokeStyle = INK; g.lineWidth = 7.4; g.stroke(); g.strokeStyle = s.dead ? '#3d5564' : C.dark; g.lineWidth = 4; g.stroke();
          g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.strokeStyle = s.dead ? '#567483' : C.base; g.lineWidth = 4; g.stroke();
          circle(g, kx, ky, 3.3 + lift * .6); paint(g, s.dead ? '#8b979c' : '#d9f4ff', 1.4); circle(g, fx, fy, 3 + lift); paint(g, '#2a3742', 1.4);
        }
      },
      head(g, s, C) {
        for (const d of [-1, 1]) { const sw = Math.sin(s.t * 5 + d) * 1.5; line(g, -6, d * 8, -13, d * 17 + sw, INK, 2.4); circle(g, -13, d * 17 + sw, 3.1); paint(g, C.trim, 1.4); }
        circle(g, 0, 0, 13); paint(g, steel(g, -10, -12, 10, 12), 2.2);
        face(g, () => { eye(g, 0, 1.6, 9.6, { ...s.eyes, single: true, iris: '#0a78b8', lid: C.base, w: .15 }); });
      },
    },
    { // NUGGET: Kugelbauch mit Propellermütze
      body(g, C) {
        circle(g, 0, 0, 25.5); paint(g, rad(g, 0, 0, 27, -9, -10, [0, '#fff3c0'], [.4, '#ffc936'], [.85, mix(C.base, C.dark, .25)], [1, mix(C.base, C.dark, .7)]), 2.6);
        g.save(); circle(g, 0, 0, 24.5); g.clip(); g.beginPath(); g.ellipse(-6, 0, 7, 27, 0, 0, TAU); g.strokeStyle = C.trim; g.lineWidth = 6; g.stroke(); g.strokeStyle = rgba('#ffffff', .28); g.lineWidth = 1.2; g.stroke(); g.restore();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; circle(g, Math.cos(a) * 21.6, Math.sin(a) * 21.6, 1.35); paint(g, '#fff6d2', .7); }
        oval(g, -12, -12, 6, 3.4, -.8); paint(g, rgba('#ffffff', .75));
      },
      under(g, s) {
        for (const d of [-1, 1]) { const st = Math.sin(s.odo * .11 + (d > 0 ? Math.PI : 0)) * 8; oval(g, st + 2, d * 20, 11, 8); paint(g, '#6b3a1a', 2.2); oval(g, st + 5, d * 19.5, 5, 3.4); paint(g, '#9b5c2c'); }
      },
      head(g, s, C) {
        circle(g, 1, 0, 14.5); paint(g, rad(g, 1, 0, 15, -4, -5, [0, '#ffffff'], [.4, '#fff0c8'], [1, '#e2b56a']), 2.2);
        face(g, () => {
          for (const d of [-1, 1]) { eye(g, d * 6.4, 4.4, 5.3, { ...s.eyes, side: d, iris: '#6b3a1a', lid: '#f0c987' }); if (s.mood !== 'dead') { oval(g, d * 10.6, 10.2, 2.5, 1.7); paint(g, rgba('#ff7d62', .75)); } }
        });
        // Propellermütze
        circle(g, -6, 0, 6.6); paint(g, lin(g, -12, -6, 0, 6, [0, '#ff6a52'], [1, '#c12c23']), 1.8);
        g.save(); g.translate(-6, 0); g.rotate(s.dead ? .5 : s.t * 7); for (const d of [-1, 1]) { oval(g, d * 7.5, 0, 7, 2.9); paint(g, d > 0 ? '#37a7e0' : '#ffffff', 1.4); } circle(g, 0, 0, 2.2); paint(g, C.trim, 1); g.restore();
      },
    },
    { // PICKLE: Einrad mit Fliegerbrille und Schal
      body(g, C) {
        oval(g, -1, 0, 20, 16.5); paint(g, lin(g, -4, -17, 4, 17, [0, C.light], [.35, C.base], [1, C.dark]), 2.4);
        for (const [x, y, r] of [[-13, -7, 2.3], [-15, 4, 2], [-7, 11.5, 2.3], [-4, -11.5, 2], [9, -9, 2], [11, 8, 2.2], [3, 12.5, 1.7]]) { circle(g, x, y, r); paint(g, mix(C.base, C.dark, .6)); circle(g, x - .7, y - .8, r * .45); paint(g, C.light); }
        g.beginPath(); g.ellipse(-2, -9.5, 11, 3, -.08, Math.PI, TAU); g.strokeStyle = rgba('#ffffff', .6); g.lineWidth = 1.8; g.stroke();
      },
      under(g, s, C) {
        // Schal weht hinterher
        for (const d of [-1, 1]) {
          g.beginPath(); g.moveTo(-10, d * 4);
          for (let i = 1; i <= 5; i++) g.lineTo(-10 - i * 5.4, d * (4 + i * .8) + Math.sin(s.t * 9 - i * 1.1 + d) * i * (s.dead ? 0 : 1.05));
          g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 9.4; g.stroke(); g.strokeStyle = d > 0 ? C.trim : mix(C.trim, '#000000', .22); g.lineWidth = 5.8; g.stroke();
        }
        // Balancierarme
        for (const d of [-1, 1]) { const sw = Math.sin(s.odo * .06 + s.t * 3) * 4 * d; line(g, 0, d * 12, 3 + sw, d * 25, INK, 6); line(g, 0, d * 12, 3 + sw, d * 25, C.dark, 3); circle(g, 3 + sw, d * 26, 4.6); paint(g, '#fff6e2', 1.8); }
        rect(g, -29, -7.5, 58, 15, 7.5); paint(g, '#1d242c', 2.2);
        g.save(); rect(g, -28, -6.5, 56, 13, 6.5); g.clip(); const off = ((s.odo) % 8 + 8) % 8;
        for (let x = -40; x < 34; x += 8) { poly(g, [[x + off, -7], [x + off + 3.4, -7], [x + off + 6.4, 0], [x + off + 3.4, 7], [x + off, 7], [x + off + 3, 0]]); paint(g, '#586673'); } g.restore();
      },
      head(g, s, C) {
        circle(g, 0, 0, 13); paint(g, rad(g, 0, 0, 14, -5, -5, [0, C.light], [.5, C.base], [1, C.dark]), 2.2);
        g.save(); circle(g, 0, 0, 12.2); g.clip(); g.fillStyle = '#6d4022'; g.fillRect(-2.5, -14, 7, 28); g.fillStyle = '#94603a'; g.fillRect(-2.5, -14, 2, 28); g.restore();
        for (const d of [-1, 1]) { circle(g, 4.6, d * 6.5, 7.2); paint(g, gold(g, -2, d * 6.5 - 7, 10, d * 6.5 + 7), 1.6); circle(g, 4.6, d * 6.5, 5.2); paint(g, '#e6f6d8', .9); }
        face(g, () => { for (const d of [-1, 1]) eye(g, d * 6.5, 4.6, 5.2, { ...s.eyes, side: d, iris: '#2c6e25', lid: '#c9f29b' }); });
      },
    },
  ];
  // Gesicht in Vorderansicht zeichnen, während x nach vorn zeigt: Kinn = Blickrichtung
  function face(g, draw) { g.save(); g.rotate(-Math.PI / 2); draw(); g.restore(); }

  // Feste Rümpfe als Textur: id, Schadensstufe 0–2, Wrack
  function topBody(id, stage = 0, dead = false) {
    const key = `${id}:${dead ? 'w' : stage}`;
    if (bodies.has(key)) return bodies.get(key);
    const c = canvasOf(BOX * 2 * RES, BOX * 2 * RES), g = c.getContext('2d'); g.scale(RES, RES); g.translate(BOX, BOX); g.lineJoin = 'round'; g.lineCap = 'round';
    TOP[id].body(g, LOOK[id]);
    // Kratzer, Ruß und Pflaster nur auf dem Lack
    g.save(); g.globalCompositeOperation = 'source-atop';
    if (dead) { g.fillStyle = rgba('#1b1f24', .62); g.fillRect(-BOX, -BOX, BOX * 2, BOX * 2); }
    if (stage > 0 || dead) for (let i = 0; i < (stage > 1 || dead ? 9 : 4); i++) {
      const x = -20 + noise(id + 31, i) * 38, y = -17 + noise(id + 37, i) * 34, a = noise(id + 41, i) * 3, l = 5 + noise(id + 43, i) * 6;
      line(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, rgba('#1a1f26', .8), 1.7); line(g, x + .6, y + .9, x + .6 + Math.cos(a) * l, y + .9 + Math.sin(a) * l, rgba('#ffffff', .5), .8);
    }
    if (stage > 1 || dead) for (let i = 0; i < 4; i++) { const x = -18 + noise(id + 51, i) * 32, y = -15 + noise(id + 53, i) * 30, r = 6 + noise(id + 57, i) * 5; circle(g, x, y, r); paint(g, rad(g, x, y, r, x, y, [0, rgba('#14181d', .75)], [1, rgba('#14181d', 0)])); }
    g.restore();
    if (stage > 0 && !dead) { const [x, y] = [[-13, -12], [-19, 5], [-14, 14], [8, -11]][id]; g.save(); g.translate(x, y); g.rotate(.6); rect(g, -6, -2.4, 12, 4.8, 2); paint(g, '#ffe3c2', 1.1); g.fillStyle = '#e0a87a'; g.fillRect(-2, -2.2, 4, 4.4); g.restore(); }
    const m = canvasOf(c.width, c.height), mg = m.getContext('2d'); mg.drawImage(c, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = '#04080c'; mg.fillRect(0, 0, m.width, m.height);
    const sh = canvasOf(c.width / 4, c.height / 4), sg = sh.getContext('2d'); sg.filter = 'blur(3px)'; sg.drawImage(m, 0, 0, sh.width, sh.height);
    c.shadow = sh; bodies.set(key, c); return c;
  }
  // Ausbauteile von oben (im Koordinatensystem des Rumpfs)
  function topModules(g, id, mods, s) {
    const wide = [21, 15, 22, 15][id], back = [-27, -28, -24, -21][id];
    if (mods.includes('drive')) for (const d of [-1, 1]) {
      const y = d * 9; if (!s.dead && s.speed > 15) { const f = 9 + 4 * Math.sin(s.t * 40 + d) + s.speed * .05; poly(g, [[back - 6, y - 4], [back - 6 - f, y], [back - 6, y + 4]]); paint(g, '#ff9a2e'); poly(g, [[back - 6, y - 2.2], [back - 6 - f * .55, y], [back - 6, y + 2.2]]); paint(g, '#fff3b0'); }
      rect(g, back - 7, y - 5, 14, 10, 3.5); paint(g, steel(g, 0, y - 5, 0, y + 5), 1.8); g.fillStyle = '#e8483a'; g.fillRect(back - 1, y - 4.2, 3, 8.4);
    }
    if (mods.includes('plating')) for (const d of [-1, 1]) {
      g.beginPath(); g.moveTo(-15, d * wide); g.lineTo(12, d * wide); g.quadraticCurveTo(18, d * wide, 17, d * (wide + 6)); g.lineTo(11, d * (wide + 10)); g.lineTo(-13, d * (wide + 10)); g.quadraticCurveTo(-19, d * (wide + 8), -15, d * wide); g.closePath();
      paint(g, steel(g, 0, wide * d - 4, 0, (wide + 10) * d), 2); for (const x of [-10, 0, 10]) { circle(g, x, d * (wide + 5), 1.6); paint(g, '#46535e'); }
    }
    if (mods.includes('capacitor')) {
      const x = back + 9; circle(g, x, 0, 7.5); paint(g, '#46307c', 1.8); circle(g, x, 0, 5.2); g.strokeStyle = '#c49bff'; g.lineWidth = 1.7; g.stroke();
      circle(g, x, 0, 3.2); paint(g, s.dead ? '#7b7288' : '#fff6b0', 1);
      if (!s.dead) { const k = Math.floor(s.t * 14); if (noise(k + id, 3) > .35) for (let i = 0; i < 2; i++) { const a = noise(k, i + id * 7) * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(x + Math.cos(a + .5) * 8, Math.sin(a + .5) * 8); g.lineTo(x + Math.cos(a) * 13, Math.sin(a) * 13); g.strokeStyle = '#e6d4ff'; g.lineWidth = 1.5; g.stroke(); } }
    }
  }
  // Waffen entlang +x: kurzer Blaster und dickes Raketenrohr mit sichtbarer Rakete
  function gun(g, id, kind, loaded) {
    const C = LOOK[id]; g.save(); g.lineJoin = 'round';
    if (kind === 'rocket') {
      if (loaded) { rect(g, 24, -5, 14, 10, 2); paint(g, '#f6f1e2', 1.8); poly(g, [[37, -6], [48, 0], [37, 6]]); paint(g, '#ee3f30', 1.8); }
      rect(g, 6, -9.5, 27, 19, 6); paint(g, lin(g, 0, -10, 0, 10, [0, '#aebbc4'], [.35, '#6c7d89'], [1, '#33414c']), 2.2);
      rect(g, 27, -11, 6.5, 22, 3); paint(g, C.base, 2); rect(g, 12, -10, 5, 20, 2); paint(g, C.base, 1.8); line(g, 8, -6, 26, -6, rgba('#ffffff', .5), 1.6);
    } else {
      rect(g, 22, -4.2, 17, 8.4, 3); paint(g, lin(g, 0, -4, 0, 4, [0, '#dfe7ec'], [.5, '#8c9ba6'], [1, '#4c5a65']), 2);
      rect(g, 36, -5.6, 6, 11.2, 2.4); paint(g, '#26313a', 1.8); rect(g, 8, -7.2, 17, 14.4, 4.5); paint(g, lin(g, 0, -8, 0, 8, [0, C.light], [.4, C.base], [1, C.dark]), 2.2); line(g, 11, -4, 21, -4, rgba('#ffffff', .6), 1.5);
    }
    g.restore();
  }
  /* Figur von oben am Ursprung. s: heading, aim, odo, t, speed, stage, dead, mood, modules, hurt (0..1), kick (0..1),
   * lift, squash, gun(g) zeichnet die Waffe, pop = Sekunden seit dem K.o. */
  function top(g, id, s) {
    const C = LOOK[id], tex = topBody(id, s.stage, s.dead), P = TOP[id];
    s.eyes = { mood: s.mood === 'normal' ? 'normal' : s.mood, look: s.look || [0, .45], blink: s.dead ? 0 : blinkAt(s.t, id) };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const lift = s.lift || 0;
    g.save(); g.globalAlpha *= .42 - lift * .006; g.translate(4 + lift * .3, 7 + lift * .5); g.rotate(s.heading); g.drawImage(tex.shadow, -BOX, -BOX, BOX * 2, BOX * 2); g.restore();
    g.translate(0, -lift);
    if (s.squash) g.scale(1 + s.squash, 1 - s.squash);
    g.save(); g.rotate(s.heading);
    P.under(g, s, C); topModules(g, id, (s.modules || []).filter(m => m === 'drive'), s);
    g.drawImage(tex, -BOX, -BOX, BOX * 2, BOX * 2); topModules(g, id, (s.modules || []).filter(m => m !== 'drive'), s);
    if (s.hurt > 0) { g.globalAlpha = .75 * s.hurt; g.drawImage(EBS.ScrapEffectsArt.whiteOf(tex), -BOX, -BOX, BOX * 2, BOX * 2); g.globalAlpha = 1; }
    g.restore();
    if (!s.dead) { g.save(); g.rotate(s.aim); g.save(); g.translate(-6 * (s.kick || 0), 0); s.gun?.(g); g.restore(); g.translate(-1.5 * (s.kick || 0), 0); P.head(g, s, C); g.restore(); }
    else {
      // Der Kopf springt ab, dreht sich und bleibt mit Kreuzaugen neben dem Rumpf liegen
      const u = Math.min(1, (s.pop ?? 9) / .75), k = 1 - (1 - u) ** 2, dir = s.popDir || 0, hop = Math.sin(Math.PI * u) * 34;
      circle(g, 0, 0, 8); paint(g, '#23292f', 1.8); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.quadraticCurveTo(Math.cos(a + .6) * 9, Math.sin(a + .6) * 9, Math.cos(a) * 12, Math.sin(a) * 12); g.strokeStyle = ['#f2b23a', '#e34b3c', '#4bb0e0'][i]; g.lineWidth = 1.7; g.stroke(); }
      const hx = Math.cos(dir) * 38 * k, hy = Math.sin(dir) * 38 * k;
      circle(g, hx + 4, hy + 6, 12); paint(g, rgba('#05090d', .3)); g.save(); g.translate(hx, hy - hop); g.rotate(s.aim + (s.popSpin || 6) * k); g.scale(1 + hop * .008, 1 + hop * .008); P.head(g, { ...s, eyes: { ...s.eyes, mood: 'dead' }, mood: 'dead' }, C); g.restore();
    }
    g.restore();
  }

  // ---- Von vorn: Ursprung am Boden zwischen den Füßen, rund 240 Einheiten hoch
  const mouth = (g, x, y, w, mood, teeth = true) => {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (mood === 'joy' || mood === 'shock') {
      const h = mood === 'joy' ? w * .55 : w * .5; g.beginPath();
      if (mood === 'joy') { g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y + 2, x + w / 2, y); g.quadraticCurveTo(x + w * .42, y + h * 1.35, x, y + h * 1.4); g.quadraticCurveTo(x - w * .42, y + h * 1.35, x - w / 2, y); } else g.ellipse(x, y + h * .5, w * .28, h * .62, 0, 0, TAU);
      g.closePath(); paint(g, '#5a1420', 8); g.save(); g.clip(); g.fillStyle = '#5a1420'; g.fill(); oval(g, x, y + h * 1.45, w * .3, h * .6); paint(g, '#ff7d7a'); if (teeth && mood === 'joy') { g.fillStyle = '#ffffff'; g.fillRect(x - w, y - 4, w * 2, h * .38 + 4); } g.restore();
    } else { g.beginPath(); const c = mood === 'worried' ? -w * .22 : w * .3; g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y + c, x + w / 2, y); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); }
    g.restore();
  };
  const arm = (g, x, y, hx, hy, color, glove = '#fff6e2', width = 13) => {
    const mx = (x + hx) / 2 + (hy - y) * .18, my = (y + hy) / 2 + Math.abs(hx - x) * .16;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, hx, hy); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = width + 7; g.stroke(); g.strokeStyle = color; g.lineWidth = width; g.stroke();
    circle(g, hx, hy, width * 1.05); paint(g, rad(g, hx, hy, width * 1.1, hx - 4, hy - 5, [0, '#ffffff'], [.6, glove], [1, mix(glove, '#8a6a4a', .45)]), 4);
  };
  const FRONT = [
    { height: 208, half: 104, plates: [[-96, -118, -1], [96, -118, 1]], jets: [[-60, -128], [60, -128]], coil: [0, -196], reach: [84, -118],
      draw(g, s, C) {
        for (const d of [-1, 1]) { rect(g, d * 40 - 9, -186, 18, 70, 6); paint(g, lin(g, d * 40 - 9, 0, d * 40 + 9, 0, [0, '#e9eef0'], [.5, '#9dabb4'], [1, '#56646f']), 4); oval(g, d * 40, -186, 9, 4); paint(g, '#2b1712', 3.5);
          if (s.puff !== false) for (let i = 0; i < 3; i++) { const u = (s.t * .8 + i / 3 + (d > 0 ? .17 : 0)) % 1; circle(g, d * 40 + Math.sin(u * 5 + d) * 7, -194 - u * 46, 5 + u * 11); paint(g, rgba('#d8dee2', .4 * (1 - u))); } }
        for (const d of [-1, 1]) { rect(g, d * 82 - 25, -96, 50, 96, 22); paint(g, '#232b34', 5); g.save(); rect(g, d * 82 - 21, -92, 42, 88, 18); g.clip(); const off = ((s.odo || 0) % 16 + 16) % 16; for (let y = -112; y < 10; y += 16) { rect(g, d * 82 - 22, y + off, 44, 9, 3); paint(g, '#5a6875'); g.fillStyle = '#8394a1'; g.fillRect(d * 82 - 22, y + off, 44, 2.5); } g.restore(); }
        arm(g, -64, -104, ...hand(s, -1, [-112, -128]), C.dark); arm(g, 64, -104, ...hand(s, 1, [112, -128]), C.dark);
        rect(g, -66, -132, 132, 108, 20); paint(g, lin(g, 0, -132, 0, -24, [0, C.light], [.3, C.base], [1, C.dark]), 5);
        g.save(); rect(g, -63, -129, 126, 102, 18); g.clip();
        for (const [c, k] of [[C.trim, 1], ['#fff1a6', .55]]) { g.beginPath(); g.moveTo(-70, -20); for (let i = 0; i < 5; i++) { const x = -56 + i * 28, h = (i % 2 ? 50 : 34) * k; g.quadraticCurveTo(x - 12, -62 - h * .5, x, -68 - h); g.quadraticCurveTo(x + 4, -68 - h * .3, x + 14, -66); } g.lineTo(70, -20); g.closePath(); paint(g, c); }
        g.restore();
        // Kopf mit Hörnern
        for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 40, -178); g.quadraticCurveTo(d * 78, -178, d * 74, -222); g.quadraticCurveTo(d * 58, -200, d * 34, -200); g.closePath(); paint(g, lin(g, 0, -220, 0, -176, [0, '#ffffff'], [1, '#e8cf9c']), 4.5); }
        g.beginPath(); g.moveTo(-54, -122); g.lineTo(-54, -160); g.quadraticCurveTo(-52, -206, 0, -208); g.quadraticCurveTo(52, -206, 54, -160); g.lineTo(54, -122); g.closePath(); paint(g, lin(g, -20, -208, 20, -122, [0, C.light], [.35, C.base], [1, C.dark]), 5);
        g.beginPath(); g.ellipse(-20, -192, 20, 7, -.35, 0, TAU); paint(g, rgba('#ffffff', .5));
        for (const d of [-1, 1]) eye(g, d * 23, -158, 21, { ...s.eyes, mood: s.mood === 'normal' ? 'angry' : s.mood, side: d, iris: '#8a2414', lid: C.dark });
        // Räumschild als Unterkiefer
        for (let i = -3; i <= 3; i++) { if (!i) continue; poly(g, [[i * 25 - 9, -58], [i * 25, -82 - (Math.abs(i) === 3 ? 10 : 0)], [i * 25 + 9, -58]]); paint(g, '#fffbe9', 4); }
        g.beginPath(); g.moveTo(-104, -66); g.lineTo(104, -66); g.lineTo(90, -8); g.quadraticCurveTo(0, 2, -90, -8); g.closePath(); paint(g, steel(g, 0, -66, 0, 0), 5);
        g.save(); poly(g, [[-102, -63], [102, -63], [98, -46], [-98, -46]]); g.clip(); g.fillStyle = '#ffc21f'; g.fillRect(-110, -66, 220, 24); for (let x = -120; x < 120; x += 28) { poly(g, [[x, -44], [x + 14, -44], [x + 26, -66], [x + 12, -66]]); paint(g, '#20262d'); } g.restore(); line(g, -99, -45, 99, -45, INK, 3.5);
        for (const x of [-74, 74]) { circle(g, x, -26, 5); paint(g, '#46535e', 2); }
      } },
    { height: 200, half: 128, plates: [[-58, -128, -1], [58, -128, 1]], jets: [[-46, -84], [46, -84]], coil: [0, -172], reach: [52, -92],
      draw(g, s, C) {
        // Hinterleib mit Blitz ist von vorn verdeckt; sechs Beine wippen
        const legs = [[70, -176, 116, -8], [104, -146, 154, -2], [66, -108, 82, 4]], st = s.odo || 0;
        for (const back of [true, false]) for (const d of [-1, 1]) legs.forEach(([kx, ky, fx, fy], i) => {
          if ((i === 0) !== back) return; const ph = st * .09 + i * 2.1 + (d > 0 ? Math.PI : 0), up = Math.max(0, Math.sin(ph)) * (s.step ?? 0) * 26;
          g.beginPath(); g.moveTo(d * 30, -104); g.lineTo(d * kx, ky - up * .5); g.lineTo(d * fx, fy - up); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 19; g.stroke(); g.strokeStyle = back ? mix(C.dark, '#000000', .25) : C.dark; g.lineWidth = 11; g.stroke();
          g.beginPath(); g.moveTo(d * 30, -104); g.lineTo(d * kx, ky - up * .5); g.strokeStyle = back ? C.dark : C.base; g.lineWidth = 11; g.stroke(); circle(g, d * kx, ky - up * .5, 10); paint(g, back ? '#9ec7d8' : '#e2f7ff', 4); oval(g, d * fx, fy - up, 13, 8); paint(g, '#2a3742', 4);
        });
        for (const d of [-1, 1]) { const sw = Math.sin(s.t * 4 + d) * 5; g.beginPath(); g.moveTo(d * 20, -146); g.quadraticCurveTo(d * 24, -178, d * 42 + sw, -188); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); circle(g, d * 42 + sw, -188, 9); paint(g, C.trim, 3.5); }
        circle(g, 0, -106, 56); paint(g, rad(g, 0, -106, 58, -20, -132, [0, C.light], [.45, C.base], [1, C.dark]), 5);
        oval(g, 0, -72, 34, 17); paint(g, mix(C.light, '#ffffff', .4)); 
        circle(g, 0, -114, 43); paint(g, steel(g, -30, -150, 30, -74), 5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, Math.cos(a) * 36.5, -114 + Math.sin(a) * 36.5, Math.cos(a) * 40, -114 + Math.sin(a) * 40, '#33404a', 2.6); }
        eye(g, 0, -114, 33, { ...s.eyes, single: true, iris: '#0b84c6', lid: C.base, w: .12 });
        mouth(g, 8, -65, 30, s.mood);
        if (s.hands) for (const d of [-1, 1]) if (s.hands[d < 0 ? 0 : 1]) arm(g, d * 48, -98, ...s.hands[d < 0 ? 0 : 1], C.dark);
      } },
    { height: 226, half: 92, plates: [[-86, -112, -1], [86, -112, 1]], jets: [[-70, -46], [70, -46]], coil: [40, -160], reach: [80, -104],
      draw(g, s, C) {
        for (const d of [-1, 1]) { const up = Math.max(0, Math.sin((s.odo || 0) * .12 + (d > 0 ? Math.PI : 0))) * (s.step ?? 0) * 14; oval(g, d * 36, -10 - up, 32, 15); paint(g, lin(g, 0, -24 - up, 0, 4 - up, [0, '#9b5c2c'], [1, '#5a2f14']), 5); }
        arm(g, -76, -112, ...hand(s, -1, [-112, -84]), mix(C.base, C.dark, .45)); arm(g, 76, -112, ...hand(s, 1, [112, -84]), mix(C.base, C.dark, .45));
        circle(g, 0, -92, 82); paint(g, rad(g, 0, -92, 84, -30, -134, [0, '#fff3c0'], [.35, '#ffc936'], [.85, mix(C.base, C.dark, .25)], [1, mix(C.base, C.dark, .7)]), 5.5);
        for (let i = 0; i < 9; i++) { const a = Math.PI * (.1 + i * .1); circle(g, Math.cos(a) * 71, -92 + Math.sin(a) * 71, 3.2); paint(g, '#fff6d2', 1.4); }
        // Bullauge im Bauch: der Raketenvorrat
        circle(g, 0, -68, 41); paint(g, lin(g, -30, -108, 30, -30, [0, '#a5662f'], [1, '#5a2f14']), 5); circle(g, 0, -68, 32); paint(g, lin(g, 0, -100, 0, -36, [0, '#1c4458'], [1, '#2e7f97']), 4);
        g.save(); circle(g, 0, -68, 30); g.clip(); const jig = Math.sin(s.t * 6) * 1.5; for (const [x, y, a] of [[-14, -58, -.35], [3, -62, .1], [17, -55, .45]]) { g.save(); g.translate(x, y + jig * (x > 0 ? 1 : -1)); g.rotate(a); rect(g, -6, -8, 12, 26, 4); paint(g, '#f4f0e2', 2.4); poly(g, [[-6, -8], [0, -20], [6, -8]]); paint(g, '#e8483a', 2.4); g.fillStyle = '#e8483a'; g.fillRect(-5, 4, 10, 4); g.restore(); } g.beginPath(); g.ellipse(-11, -84, 13, 5, -.5, 0, TAU); paint(g, rgba('#ffffff', .55)); g.restore();
        // Kopf
        g.beginPath(); g.ellipse(0, -164, 58, 44, 0, 0, TAU); paint(g, rad(g, 0, -164, 60, -20, -190, [0, '#ffffff'], [.45, '#fff0c8'], [1, '#dfb067']), 5);
        for (const d of [-1, 1]) { eye(g, d * 25, -166, 17, { ...s.eyes, side: d, iris: '#6b3a1a', lid: '#f0c987' }); oval(g, d * 43, -147, 9, 6); paint(g, rgba('#ff7d62', .7)); }
        mouth(g, 0, -145, 34, s.mood === 'normal' ? 'smile' : s.mood);
        g.beginPath(); g.moveTo(-38, -196); g.quadraticCurveTo(-34, -226, 0, -227); g.quadraticCurveTo(34, -226, 38, -196); g.quadraticCurveTo(0, -210, -38, -196); g.closePath(); paint(g, lin(g, -30, 0, 30, 0, [0, '#ff6a52'], [.5, '#ff6a52'], [.5, '#37a7e0'], [1, '#1f7db4']), 5);
        line(g, 0, -226, 0, -240, INK, 6); const sp = Math.cos(s.t * 13); for (const d of [-1, 1]) { oval(g, d * 23 * sp, -242, Math.abs(23 * sp) + 2, 6.5); paint(g, d > 0 ? '#ffd24a' : '#ffffff', 3.6); } circle(g, 0, -242, 5.5); paint(g, C.trim, 3);
      } },
    { height: 232, half: 74, plateScale: .72, plates: [[-52, -122, -1], [52, -122, 1]], jets: [[-38, -96], [38, -96]], coil: [0, -226], reach: [44, -132],
      draw(g, s, C) {
        rect(g, -21, -88, 42, 90, 20); paint(g, '#1d242c', 5); g.save(); rect(g, -18, -85, 36, 84, 17); g.clip(); const off = ((s.odo || 0) % 18 + 18) % 18; for (let y = -106; y < 10; y += 18) { poly(g, [[-20, y + off], [0, y + off + 9], [20, y + off], [20, y + off + 7], [0, y + off + 16], [-20, y + off + 7]]); paint(g, '#5f6e7b'); } g.restore();
        for (const d of [-1, 1]) { rect(g, d * 29 - 6, -96, 12, 58, 5); paint(g, steel(g, d * 29 - 6, 0, d * 29 + 6, 0), 4); circle(g, d * 29, -44, 9); paint(g, '#ffd24a', 4); }
        const wb = Math.sin(s.t * 3) * 8;
        // Schalende weht zur Seite
        g.beginPath(); g.moveTo(24, -108); for (let i = 1; i <= 6; i++) g.lineTo(24 + i * 13, -104 + i * 2 + Math.sin(s.t * 6 - i * .9) * i * 1.8); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 27; g.stroke(); g.strokeStyle = C.trim; g.lineWidth = 18; g.stroke(); g.setLineDash([7, 13]); g.lineCap = 'butt'; g.strokeStyle = '#fff3d6'; g.stroke(); g.setLineDash([]);
        arm(g, -38, -126, ...hand(s, -1, [-88, -138 + wb]), C.dark, '#fff6e2', 11); arm(g, 38, -126, ...hand(s, 1, [88, -138 - wb]), C.dark, '#fff6e2', 11);
        g.beginPath(); g.moveTo(-46, -124); g.bezierCurveTo(-52, -200, -34, -236, 2, -236); g.bezierCurveTo(40, -236, 52, -194, 46, -124); g.bezierCurveTo(42, -76, -42, -76, -46, -124); g.closePath(); paint(g, lin(g, -46, 0, 46, 0, [0, C.light], [.3, C.base], [.75, C.base], [1, C.dark]), 5.5);
        for (const [x, y, r] of [[-30, -120, 4], [-20, -214, 4.4], [27, -216, 4], [32, -112, 4.4], [6, -226, 3.4], [36, -148, 3.6], [-38, -150, 3.6]]) { circle(g, x, y, r); paint(g, mix(C.base, C.dark, .65)); circle(g, x - 1.4, y - 1.6, r * .42); paint(g, C.light); }
        g.beginPath(); g.moveTo(2, -234); g.quadraticCurveTo(4, -250, 18, -252); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#8a5a2c'; g.lineWidth = 5; g.stroke();
        g.beginPath(); g.moveTo(-46, -108); g.quadraticCurveTo(0, -86, 46, -108); g.lineTo(44, -92); g.quadraticCurveTo(0, -70, -44, -92); g.closePath(); paint(g, lin(g, 0, -108, 0, -76, [0, mix(C.trim, '#ffffff', .25)], [1, mix(C.trim, '#000000', .2)]), 5);
        g.save(); g.beginPath(); g.moveTo(-50, -190); g.lineTo(50, -190); g.lineTo(49, -166); g.lineTo(-49, -166); g.closePath(); paint(g, lin(g, 0, -190, 0, -166, [0, '#a06a3e'], [1, '#5e3519']), 4.5); g.restore();
        for (const d of [-1, 1]) { circle(g, d * 22, -178, 25); paint(g, gold(g, -20, -204, 30, -152), 5); circle(g, d * 22, -178, 18); paint(g, '#e6f6d8', 3); eye(g, d * 22, -178, 18, { ...s.eyes, side: d, iris: '#2c6e25', lid: '#c9f29b' }); }
        mouth(g, 0, -137, 44, s.mood === 'normal' ? 'joy' : s.mood);
      } },
  ];
  // Hand: Vorgabe der Szene oder Ruhelage
  function hand(s, d, rest) { return s.hands?.[d < 0 ? 0 : 1] || rest; }
  function frontModules(g, id, mods, s, layer) {
    const F = FRONT[id];
    const show = name => { const m = mods.find(x => (x.key || x) === name); return m ? (m.k ?? 1) : 0; };
    if (layer === 'back') {
      const k = show('drive'); if (k > 0) for (const [x, y] of F.jets) { const d = Math.sign(x); g.save(); g.translate(x + d * 26, y); g.scale(k, k); const f = 26 + 9 * Math.sin(s.t * 31 + x); poly(g, [[-12, 24], [0, 24 + f], [12, 24]]); paint(g, '#ff9a2e'); poly(g, [[-6, 24], [0, 24 + f * .6], [6, 24]]); paint(g, '#fff3b0'); rect(g, -16, -30, 32, 56, 12); paint(g, steel(g, -16, 0, 16, 0), 5); g.fillStyle = '#e8483a'; g.fillRect(-13.5, -14, 27, 9); poly(g, [[-13, -28], [0, -46], [13, -28]]); paint(g, '#e8483a', 5); g.restore(); }
      const c = show('capacitor'); if (c > 0) { const [x, y] = F.coil; g.save(); g.translate(x, y); g.scale(c, c); rect(g, -9, -34, 18, 42, 4); paint(g, '#46307c', 4.5); for (let i = 0; i < 3; i++) { oval(g, 0, -6 - i * 11, 17 - i * 2.5, 5.5); paint(g, '#b58aff', 3.5); } circle(g, 0, -44, 13); paint(g, rad(g, 0, -44, 14, -4, -49, [0, '#ffffff'], [.5, '#fff0a0'], [1, '#e0a92f']), 4.5);
        const n = Math.floor(s.t * 13); for (let i = 0; i < 3; i++) { if (noise(n, i + 9) < .3) continue; const a = -Math.PI * noise(n, i + id * 5); g.beginPath(); g.moveTo(Math.cos(a) * 14, -44 + Math.sin(a) * 14); g.lineTo(Math.cos(a + .4) * 24, -44 + Math.sin(a + .4) * 24); g.lineTo(Math.cos(a - .1) * 38, -44 + Math.sin(a - .1) * 38); g.lineJoin = 'round'; g.strokeStyle = '#8a5cff'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.6; g.stroke(); } g.restore(); }
    } else { const k = show('plating'); if (k > 0) for (const [x, y, d] of F.plates) { g.save(); g.translate(x, y); const z = k * (F.plateScale || 1); g.scale(d * z, z); g.beginPath(); g.moveTo(-26, 6); g.quadraticCurveTo(-24, -30, 8, -30); g.quadraticCurveTo(32, -26, 34, 10); g.lineTo(26, 26); g.quadraticCurveTo(2, 14, -22, 20); g.closePath(); paint(g, steel(g, -10, -30, 18, 24), 5); g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-14, -21, 8, -21); g.strokeStyle = rgba('#ffffff', .8); g.lineWidth = 3.4; g.stroke(); for (const [a, b] of [[-12, 8], [6, 6], [24, 12]]) { circle(g, a, b, 3.4); paint(g, '#46535e'); } g.restore(); } }
  }
  /* Figur von vorn. s: t, mood, look, odo, step, squash, hands [links, rechts], modules (Name oder {key,k}), dim */
  function front(g, id, x, y, scale, s = {}) {
    const t = s.t || 0, st = { ...s, t, mood: s.mood || 'normal' };
    st.eyes = { mood: st.mood, look: s.look || [0, .1], blink: blinkAt(t, id) };
    g.save(); g.translate(x, y); g.scale(scale, scale);
    if (s.shadow !== false) { oval(g, 0, 4, FRONT[id].half * 1.12 * (1 - (s.lift || 0) * .0025), 17); paint(g, rgba('#05090d', .34)); }
    g.translate(0, -(s.lift || 0)); if (s.tilt) g.rotate(s.tilt); const q = s.squash || 0; g.scale(1 + q, 1 - q); g.lineJoin = 'round';
    frontModules(g, id, s.modules || [], st, 'back'); FRONT[id].draw(g, st, LOOK[id]); frontModules(g, id, s.modules || [], st, 'front');
    g.restore();
  }
  // Kopfbild für Karten, je Stimmung einmal gezeichnet
  const portraits = new Map();
  function portrait(id, mood = 'normal') {
    const key = `${id}:${mood}`; if (portraits.has(key)) return portraits.get(key);
    const c = canvasOf(240, 240), g = c.getContext('2d'), v = [[-160, 1.24], [-116, 1.44], [-168, 1.3], [-176, 1.42]][id];
    circle(g, 120, 120, 112); paint(g, rad(g, 120, 120, 114, 90, 70, [0, mix(LOOK[id].dark, '#ffffff', .22)], [1, mix(LOOK[id].dark, '#0a1118', .55)]));
    g.save(); circle(g, 120, 120, 112); g.clip(); front(g, id, 120, 128 - v[0] * v[1], v[1], { t: .5, mood, shadow: false, puff: false }); g.restore();
    circle(g, 120, 120, 112); g.strokeStyle = LOOK[id].text; g.lineWidth = 10; g.stroke(); if (mood === 'dead') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba('#141b22', .5); g.fillRect(0, 0, 240, 240); }
    portraits.set(key, c); return c;
  }

  // Pokal: Fuß am Ursprung, rund 200 Einheiten hoch
  function trophy(g, x, y, scale, t = 0) {
    g.save(); g.translate(x, y); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
    rect(g, -52, -30, 104, 30, 6); paint(g, lin(g, 0, -30, 0, 0, [0, '#5c3a26'], [1, '#2c1810']), 5); rect(g, -34, -23, 68, 16, 3); paint(g, gold(g, 0, -23, 0, -7), 2.5);
    g.beginPath(); g.moveTo(-32, -30); g.quadraticCurveTo(-9, -40, -9, -72); g.lineTo(9, -72); g.quadraticCurveTo(9, -40, 32, -30); g.closePath(); paint(g, gold(g, -20, 0, 22, 0), 5);
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 58, -176); g.bezierCurveTo(d * 108, -184, d * 104, -112, d * 40, -104); g.strokeStyle = INK; g.lineWidth = 20; g.stroke(); g.strokeStyle = '#f0a51f'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#ffe58a'; g.lineWidth = 3.5; g.stroke(); }
    g.beginPath(); g.moveTo(-66, -196); g.bezierCurveTo(-64, -112, -36, -72, 0, -70); g.bezierCurveTo(36, -72, 64, -112, 66, -196); g.closePath(); paint(g, lin(g, -62, 0, 62, 0, [0, '#c67c14'], [.18, '#ffd34d'], [.36, '#fff8d2'], [.55, '#ffcf46'], [1, '#b56a10']), 5.5);
    oval(g, 0, -196, 67, 14); paint(g, lin(g, 0, -210, 0, -182, [0, '#8a4d0c'], [1, '#e79c1c']), 5.5);
    // Zahnrad mit Stern als Zeichen des Pokals
    g.save(); g.translate(0, -138); g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, r = i % 2 ? 31 : 25; g.lineTo(Math.cos(a - .12) * r, Math.sin(a - .12) * r); g.lineTo(Math.cos(a + .12) * r, Math.sin(a + .12) * r); } g.closePath(); paint(g, '#c9790f', 3.5); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 19; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); paint(g, '#fff6cc', 2.5); g.restore();
    const u = (t % 2.6) / .7; if (u < 1) { const k = Math.sin(Math.PI * u); g.save(); g.translate(-38, -168); g.rotate(u); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 * k : 24 * k; g.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } g.closePath(); paint(g, '#ffffff'); g.restore(); }
    g.restore();
  }
  // Ausbauteil allein, für Greifarm und Anzeige
  function part(g, key, x, y, k, t = 0) {
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round';
    if (key === 'plating') { g.beginPath(); g.moveTo(-28, -24); g.quadraticCurveTo(0, -34, 28, -24); g.quadraticCurveTo(28, 14, 0, 32); g.quadraticCurveTo(-28, 14, -28, -24); g.closePath(); paint(g, steel(g, -20, -30, 20, 30), 5); g.beginPath(); g.moveTo(-18, -16); g.quadraticCurveTo(0, -23, 18, -16); g.strokeStyle = '#ffffff'; g.lineWidth = 3.4; g.stroke(); for (const [a, b] of [[-15, -6], [15, -6], [0, 19]]) { circle(g, a, b, 3.6); paint(g, '#46535e'); } }
    else if (key === 'drive') { poly(g, [[-9, 20], [0, 40 + 5 * Math.sin(t * 30)], [9, 20]]); paint(g, '#ff9a2e'); rect(g, -15, -18, 30, 40, 11); paint(g, steel(g, -15, 0, 15, 0), 5); g.fillStyle = '#e8483a'; g.fillRect(-12.5, -5, 25, 8); poly(g, [[-13, -16], [0, -36], [13, -16]]); paint(g, '#e8483a', 5); }
    else { rect(g, -8, -10, 16, 38, 4); paint(g, '#46307c', 4.5); for (let i = 0; i < 3; i++) { oval(g, 0, 20 - i * 10, 17 - i * 2.5, 5); paint(g, '#b58aff', 3.4); } circle(g, 0, -18, 13); paint(g, rad(g, 0, -18, 14, -4, -23, [0, '#ffffff'], [.5, '#fff0a0'], [1, '#e0a92f']), 4.5); }
    g.restore();
  }
  // Konfetti als reine Funktion der Zeit: fällt endlos aus [x0, x1] und hält Abstand zu allem rechts von x1
  function confetti(g, t, x0, x1, h, count, colors) {
    for (let i = 0; i < count; i++) {
      const speed = 150 + noise(5, i) * 170, born = noise(7, i) * 2.6, span = (h + 80) / speed, age = t - born; if (age < 0) continue;
      const y = -40 + (age % span) * speed, x = x0 + noise(11, i + Math.floor(age / span) * 97) * (x1 - x0) + Math.sin(t * (1.4 + noise(13, i)) + i) * 26, s = 9 + noise(17, i) * 9;
      g.save(); g.translate(x, y); g.rotate(t * (2 + noise(19, i) * 4) + i); g.scale(1, Math.cos(t * (4 + noise(23, i) * 4) + i)); g.fillStyle = colors[i % colors.length]; if (i % 3) g.fillRect(-s / 2, -s / 3, s, s * .66); else { circle(g, 0, 0, s * .42); g.fill(); } g.restore();
    }
  }
  EBS.ScrapCupArt = { LOOK, INK, star, gun, top, front, portrait, trophy, part, confetti, eye, noise, rgba, mix, circle, oval, rect, poly, line, lin, rad, paint, steel, gold, FRONT, canvasOf };
})();
