/* Ball Drop · Bild (R64). Hochformat, Nacht über der Stadt; Murmeln, CHONK, PIP und Schrift aus toomany/art.js.
 * Liest den Zustand nur; alles hängt an der Rundenzeit und an festen Hashwerten (Seek-Regel).
 * Unter Bildzeile 1540 liegt nur Platz und Publikum: Dort stehen bei YouTube Titel und Kanalname. */
(function (global) {
  'use strict';
  const EBS = global.EBS, B = EBS.BallDrop, T = EBS.TooMany.Art, { TAU, INK, clamp, lerp, smooth, pop, H, mix, shape, ell, rr, poly, lin, text } = T, { P, CX, HALF, R, T0, FALL, G, STEEL, GROUND, A, breakAt, floorY } = B, sin = Math.sin, cos = Math.cos;
  const XL = CX - HALF, XR = CX + HALF, TH = 54, PARTS = 9, CR = 74, TOP = -1010, NUM_Y = 330;
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const glow = (g, x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };

  // ---------------------------------------------------------------- Kulisse
  function sky(g) {
    g.fillStyle = lin(g, 0, 0, 0, 1920, [0, '#0b1140'], [0.42, '#27247c'], [0.74, '#6a3aa0'], [1, '#c2589a']); g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 130; i++) { const y = 1250 * H(i, 2) ** 1.3, r = 1 + 2.2 * H(i, 3) ** 3; g.fillStyle = `rgba(255,250,225,${0.35 + 0.6 * H(i, 4)})`; g.beginPath(); g.arc(1080 * H(i, 1), y, r, 0, TAU); g.fill(); }
    glow(g, 905, 560, 330, '255,240,200', 0.32); shape(g, lin(g, 850, 500, 960, 620, '#fffbe6', '#ffe9a8'), 0, ell(905, 560, 66, 66)); for (const [x, y, r] of [[884, 540, 13], [926, 578, 17], [912, 528, 8]]) shape(g, 'rgba(214,178,110,0.4)', 0, ell(x, y, r, r));
  }
  /** Häuserzeile: h Gesamthöhe der Tafel, base Fuß, hohe Häuser bis top. */
  function houses(g, seed, n, top, low, h, col, win, line) {
    for (let i = 0; i < n; i++) {
      const w = 1080 / n * (1.05 + 0.5 * H(i, seed)), x = 1080 * (i + 0.5) / n - w / 2 + 40 * (H(i, seed + 1) - 0.5), y = lerp(top, low, H(i, seed + 2)), c = mix(col[0], col[1], H(i, seed + 3)); const k = Math.floor(3 * H(i, seed + 4));
      if (k === 1) shape(g, c, line, poly([[x + w * 0.2, y + 4], [x + w / 2, y - w * 0.55], [x + w * 0.8, y + 4]])); if (k === 2) { shape(g, c, line, rr(x + w * 0.24, y - 46, w * 0.52, 60, 4)); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x + w / 2, y - 46); g.lineTo(x + w / 2, y - 130); g.stroke(); shape(g, '#ff5a6a', 0, ell(x + w / 2, y - 132, 6, 6)); }
      shape(g, lin(g, 0, y, 0, y + 900, mix(c, '#ffffff', 0.06), mix(c, '#0a0a30', 0.25)), line, rr(x, y, w, h - y + 40, 5));
      const s = win, nx = Math.max(2, Math.floor((w - s) / (s * 1.75))), dx = (w - s * 0.9) / nx; for (let b = 0; y + 26 + b * s * 2 < h; b++) for (let a = 0; a < nx; a++) { const q = H(a + 31 * b, seed + 40 + i); if (q < 0.56) continue; g.fillStyle = q > 0.9 ? 'rgba(150,225,255,0.85)' : `rgba(255,${200 + Math.round(40 * H(b, a))},120,${0.4 + 0.5 * H(a, b + i)})`; g.fillRect(x + s * 0.8 + a * dx, y + 24 + b * s * 2, s * 0.82, s * 1.15); }
    }
  }
  /** Platz unter dem Turm, Ursprung am Boden. */
  function plaza(g) {
    g.fillStyle = lin(g, 0, 0, 0, 520, '#5b3f96', '#33225f', '#1d1440'); g.fillRect(0, 0, 1080, 560); g.fillStyle = 'rgba(255,190,240,0.4)'; g.fillRect(0, 0, 1080, 5); g.strokeStyle = 'rgba(20,10,50,0.32)'; g.lineWidth = 5; g.beginPath(); for (let i = -5; i <= 5; i++) { g.moveTo(CX + i * 150, 6); g.lineTo(CX + i * 300, 520); } for (const y of [70, 170, 310]) { g.moveTo(0, y); g.lineTo(1080, y); } g.stroke(); glow(g, CX, 20, 420, '255,205,130', 0.4);
  }
  /** Ein Stockwerk des Turms von Boden zu Boden: Rückwand, Säulen, Lampenfassungen. */
  function storey(g) {
    g.fillStyle = 'rgba(16,12,60,0.62)'; g.fillRect(XL, 0, 2 * HALF, P); g.strokeStyle = 'rgba(150,140,255,0.14)'; g.lineWidth = 3; g.beginPath(); for (let i = 1; i < 5; i++) { g.moveTo(XL + i * 2 * HALF / 5, 0); g.lineTo(XL + i * 2 * HALF / 5, P); } g.moveTo(XL, P / 2); g.lineTo(XR, P / 2); g.stroke();
    for (const s of [-1, 1]) { const x = s < 0 ? XL : XR, q = g.createLinearGradient(x, 0, x - s * 130, 0); q.addColorStop(0, 'rgba(255,196,110,0.2)'); q.addColorStop(1, 'rgba(255,196,110,0)'); g.fillStyle = q; g.fillRect(s < 0 ? XL : XR - 130, 0, 130, P); }
  }
  function pillars(g) { for (const s of [-1, 1]) { const x = s < 0 ? XL - 17 : XR + 17; g.fillStyle = INK; g.fillRect(x - 24, 0, 48, P); g.fillStyle = lin(g, x - 18, 0, x + 18, 0, '#ffe58a', '#ffbf2e', '#c97a10'); g.fillRect(x - 18, 0, 36, P); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - 12, 0, 5, P); } }

  // ---------------------------------------------------------------- Zehn Böden, jeder aus etwas anderem
  const FLOOR = {
    10: { bit: ['#ff4d6a', '#ffd23a'], f(g, w) { stripe(g, w, '#ff6b80', '#e8304e'); for (let i = 0; i < 14; i++) shape(g, 'rgba(255,255,255,0.85)', 0, ell(22 + i * w / 13.6, 15 + 24 * (i % 2), 6, 6)); shape(g, lin(g, 0, 0, 0, TH, '#ffe57a', '#f0a81a'), 4, rr(w / 2 - 26, 0, 52, TH, 2)); } },
    9: { bit: ['#eab566', '#c98436'], f(g, w) { stripe(g, w, '#f5cf86', '#d9953f'); g.strokeStyle = 'rgba(138,78,22,0.75)'; g.lineWidth = 5; g.beginPath(); for (let x = -TH; x < w + TH; x += 38) { g.moveTo(x, TH); g.lineTo(x + TH, 0); g.moveTo(x, 0); g.lineTo(x + TH, TH); } g.stroke(); } },
    8: { bit: ['#7a4526', '#54290f'], f(g, w) { stripe(g, w, '#8a5230', '#54290f'); for (let i = 0; i < 9; i++) { const x = i * w / 9 + 7; shape(g, lin(g, 0, 8, 0, TH - 8, '#a5683f', '#6b3a1c'), 0, rr(x, 9, w / 9 - 14, TH - 18, 7)); shape(g, 'rgba(255,225,190,0.35)', 0, rr(x + 5, 12, w / 9 - 24, 6, 3)); } } },
    7: { bit: ['#ffffff', '#ff4256'], f(g, w) { stripe(g, w, '#ffffff', '#dfe3f5'); g.fillStyle = '#ff4256'; for (let x = -60; x < w; x += 74) { g.beginPath(); g.moveTo(x, TH); g.lineTo(x + 46, 0); g.lineTo(x + 82, 0); g.lineTo(x + 36, TH); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 7, w, 8); } },
    6: { bit: ['#ffd23f', '#f0a015'], f(g, w) { stripe(g, w, '#ffe066', '#f3ab1e'); for (let i = 0; i < 17; i++) { const r = 6 + 9 * H(i, 9); shape(g, 'rgba(196,118,8,0.8)', 0, ell(18 + i * w / 16.8, 12 + 32 * H(i, 8), r, r * 0.85)); } } },
    5: { bit: ['#8df0c4', '#36bd8c'], f(g, w) { stripe(g, w, '#a8f7d5', '#3fc492'); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 8; i++) { const x = i * w / 7.6 + 30 * H(i, 5); g.beginPath(); g.moveTo(x, TH); g.lineTo(x + 30, 6); g.lineTo(x + 48, 6); g.lineTo(x + 18, TH); g.fill(); } } },
    4: { bit: ['#ff5d6c', '#43b85a'], f(g, w) { stripe(g, w, '#ff7480', '#f0455a'); g.fillStyle = '#e9ffd6'; g.fillRect(0, TH - 18, w, 7); g.fillStyle = '#35a24e'; g.fillRect(0, TH - 11, w, 11); for (let i = 0; i < 18; i++) shape(g, '#34141c', 0, ell(16 + i * w / 17.6, 12 + 15 * (i % 2), 4, 7, 0.3)); } },
    3: { bit: ['#c98a4e', '#8d5423'], f(g, w) { stripe(g, w, '#d99a5a', '#9a5e2a'); g.strokeStyle = 'rgba(80,40,12,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, TH / 2); g.lineTo(w, TH / 2); for (const [x, y] of [[120, 0], [340, 0], [500, 0], [60, 1], [230, 1], [430, 1]]) { g.moveTo(x, y * TH / 2); g.lineTo(x, (y + 1) * TH / 2); } g.stroke(); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(80,40,12,0.25)'; g.fillRect(w * H(i, 6), 8 + 38 * H(i, 7), 50, 3); } } },
    2: { bit: ['#d5634a', '#e9ded2'], f(g, w) { stripe(g, w, '#e8ded4', '#cbbdb0'); for (let j = 0; j < 2; j++) for (let i = -1; i < 8; i++) shape(g, mix('#d5634a', '#a63c2c', H(i + 9 * j, 3)), 0, rr(i * 82 + 41 * j + 3, 3 + j * 26, 75, 22, 3)); } },
    1: { bit: ['#a9b8d6', '#6c7ca3'], f(g, w) { stripe(g, w, '#dbe6fa', '#7788ad'); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 6, w, 7); g.fillStyle = 'rgba(40,50,90,0.3)'; g.fillRect(0, TH - 12, w, 12); for (let i = 0; i < 13; i++) shape(g, '#eef4ff', 3, ell(26 + i * (w - 52) / 12, TH / 2 + 2, 6.5, 6.5), '#45537c'); } },
  };
  function stripe(g, w, a, b) { g.fillStyle = lin(g, 0, 0, 0, TH, a, b); g.fillRect(0, 0, w, TH); }
  /** Zackiger Comic-Stern. */
  function star(g, x, y, r, col, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); shape(g, col, 7, (z) => { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = i % 2 ? r * 0.72 : r * (0.96 + 0.16 * H(i, 41)); z[i ? 'lineTo' : 'moveTo'](q * 1.45 * cos(a), q * 0.8 * sin(a)); } z.closePath(); }); g.restore(); }
  function hat(g, x, y, r, rot, a = '#ff5f8f', b = '#ffd23a') { g.save(); g.translate(x, y); g.rotate(rot); const c = poly([[-r * 0.46, 0], [0, -r * 1.15], [r * 0.46, 0]]); shape(g, a, r * 0.07, c); g.save(); g.beginPath(); c(g); g.clip(); g.fillStyle = b; for (const q of [-0.2, -0.62]) { g.beginPath(); g.moveTo(-r, r * (q + 0.12)); g.lineTo(r, r * (q - 0.2)); g.lineTo(r, r * (q - 0.02)); g.lineTo(-r, r * (q + 0.3)); g.fill(); } g.restore(); shape(g, '#ffffff', r * 0.06, ell(0, -r * 1.16, r * 0.15, r * 0.15)); g.restore(); }

  class Painter {
    constructor(sim, k = 1) { this.sim = sim; this.k = k; this.m = new T.Marbles(k * 1.4); this.kept = new Map(); EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    sheet(key, w, h, f, ox = 0, oy = 0) { let c = this.kept.get(key); if (!c) { c = cnv(w * this.k, h * this.k); const g = c.getContext('2d'); g._k = this.k; g.scale(this.k, this.k); g.translate(ox, oy); f(g); this.kept.set(key, c); } return c; }
    city(g, cam, u) {
      g.drawImage(this.sheet('sky', 1080, 1920, sky), 0, 0, 1080, 1920); for (let i = 0; i < 9; i++) { const q = 0.5 + 0.5 * sin(u * TAU / B.A.END * (5 + i % 4) + i * 1.7), x = 1080 * H(i, 71), y = 60 + 900 * H(i, 72); g.fillStyle = `rgba(255,255,255,${0.75 * q})`; g.fillRect(x - 1.5, y - 8 * q, 3, 16 * q); g.fillRect(x - 8 * q, y - 1.5, 16 * q, 3); }
      const rel = GROUND - cam - 1490;   // 0 unten auf dem Platz
      const L = [['far', 0.1, 1500, 11, 9, 640, 1000, 11, ['#3c2f86', '#54409c'], 0], ['mid', 0.2, 2300, 23, 7, 900, 1420, 15, ['#2a2370', '#3a2c84'], 0], ['near', 0.36, 2700, 37, 5, 1250, 1900, 21, ['#1b1852', '#272061'], 3]];
      for (const [id, q, h, seed, n, top, low, win, col, line] of L) { const y = 1490 - h + 40 + rel * q; g.drawImage(this.sheet(id, 1080, h, (z) => houses(z, seed, n, top, low, h, col, win, line)), 0, y, 1080, h); }
      const y0 = GROUND - cam; if (y0 < 1920) g.drawImage(this.sheet('plaza', 1080, 560, plaza), 0, y0, 1080, 560);
    }
    /** Boden n; dip: Durchbiegung in der Mitte, d: seitlicher Versatz. */
    floor(g, n, y, dip, crack, d = 0) {
      const w = 2 * HALF, im = this.sheet('f' + n, w, TH, (z) => FLOOR[n].f(z, w)), N = 20, q = w / N, k = this.k, dy = (i) => dip * (1 - ((i / N - 0.5) * 2) ** 2); g.save(); g.translate(d, 0);
      shape(g, null, 6, (z) => { for (let i = 0; i <= N; i++) z[i ? 'lineTo' : 'moveTo'](XL + i * q, y + dy(i)); for (let i = N; i >= 0; i--) z.lineTo(XL + i * q, y + TH + dy(i)); z.closePath(); });
      if (dip < 0.2) g.drawImage(im, XL, y, w, TH); else for (let i = 0; i < N; i++) g.drawImage(im, i * q * k, 0, q * k, im.height, XL + i * q, y + dy(i + 0.5), q + 0.8, TH);
      if (crack > 0) { g.strokeStyle = 'rgba(30,14,50,0.85)'; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, l = (36 + 62 * H(i, n)) * crack, x = CX + s * 10 * i; g.lineWidth = 5 - 0.5 * i; g.beginPath(); g.moveTo(x, y + dip); g.lineTo(x + s * l * 0.45, y + dip + TH * 0.4 * crack); g.lineTo(x + s * l * 0.6, y + dip * 0.9 + TH * 0.62 * crack); g.lineTo(x + s * l * 1.2, y + dip * 0.8 + TH * crack); g.stroke(); } } g.restore();
    }
    /** Stücke des gebrochenen Bodens fallen vor dem Turm nach unten; a Sekunden seit dem Bruch. */
    shards(g, n, y, a) {
      const w = 2 * HALF, im = this.sheet('f' + n, w, TH, (z) => FLOOR[n].f(z, w)), k = this.k, q = w / PARTS;
      for (let i = 0; i < PARTS; i++) {
        const mid = (i + 0.5) / PARTS * 2 - 1, edge = i === 0 || i === PARTS - 1; if (edge) { const s = i ? 1 : -1, r = s * -0.5 * smooth(a / 0.18) * (1 + 0.25 * sin(a * 16) * Math.exp(-4 * a)); g.save(); g.translate(s < 0 ? XL : XR, y); g.rotate(r * 0.55); shape(g, null, 5, rr(s < 0 ? 0 : -q * 0.8, 0, q * 0.8, TH, 2)); g.drawImage(im, (s < 0 ? 0 : w - q * 0.8) * k, 0, q * 0.8 * k, im.height, s < 0 ? 0 : -q * 0.8, 0, q * 0.8, TH); g.restore(); continue; }
        if (a > 1.7) continue; const x = CX + mid * HALF + (mid * 210 + 130 * (H(i, n) - 0.5)) * a, z = y + TH / 2 - (150 + 170 * H(i, n + 20)) * a + 0.5 * G * a * a, sc = 1 + 0.16 * a; g.save(); g.translate(x, z); g.rotate((H(i, n + 40) - 0.5) * 9 * a); g.scale(sc, sc); shape(g, null, 5, rr(-q / 2, -TH / 2, q, TH, 3)); g.drawImage(im, i * q * k, 0, q * k, im.height, -q / 2, -TH / 2, q, TH); g.restore();
      }
      if (a < 1.3) for (let i = 0; i < 16; i++) { const s = H(i, n + 60) * 2 - 1, r = 5 + 8 * H(i, n + 61), x = CX + s * 210 + s * 330 * a, z = y + 20 - (180 + 380 * H(i, n + 62)) * a + 0.5 * G * a * a; shape(g, FLOOR[n].bit[i % 2], 2.5, i % 3 ? rr(x - r, z - r, 2 * r, 2 * r, 3) : ell(x, z, r, r)); }
    }
    /** Glaskugel voller Murmeln mit Goldband. */
    ball(g, x, y, sx, sy, rot) {
      const q = R + 8, im = this.sheet('ball', 2 * q, 2 * q, (z) => {
        shape(z, INK, 0, ell(0, 0, R + 6, R + 6)); z.save(); z.beginPath(); z.arc(0, 0, R, 0, TAU); z.clip(); z.fillStyle = '#2c1c5c'; z.fillRect(-R, -R, 2 * R, 2 * R); const cs = [2, 7, 4, 3, 1, 0, 5, 2]; let n = 0; for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const px = i * 13.4 + (j & 1 ? 6.7 : 0), py = j * 11.6; if (px * px + py * py > (R + 6) ** 2) continue; const s = this.m.get(7.2, cs[Math.floor(H(n++, 77) * 8)]); z.drawImage(s.cv, px - s.h, py - s.h, 2 * s.h, 2 * s.h); } z.restore();
      }, q, q);
      g.save(); g.translate(x, y + R * (1 - sy)); g.scale(sx, sy); g.save(); g.rotate(rot); g.drawImage(im, -q, -q, 2 * q, 2 * q); g.restore();
      g.drawImage(this.sheet('glass', 2 * q, 2 * q, (z) => { z.save(); z.beginPath(); z.arc(0, 0, R, 0, TAU); z.clip(); const c = z.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R); c.addColorStop(0, 'rgba(255,255,255,0.34)'); c.addColorStop(0.5, 'rgba(255,255,255,0)'); c.addColorStop(0.8, 'rgba(40,10,90,0.18)'); c.addColorStop(1, 'rgba(20,5,60,0.62)'); z.fillStyle = c; z.fillRect(-R, -R, 2 * R, 2 * R); z.restore(); z.strokeStyle = '#bfe6ff'; z.lineWidth = 5; z.beginPath(); z.arc(0, 0, R - 1, 0, TAU); z.stroke(); shape(z, 'rgba(255,255,255,0.88)', 0, ell(-R * 0.46, -R * 0.52, R * 0.24, R * 0.11, -0.75)); shape(z, 'rgba(255,255,255,0.7)', 0, ell(-R * 0.7, -R * 0.2, R * 0.06, R * 0.1, 0.25)); }, q, q), -q, -q, 2 * q, 2 * q); g.restore();
    }
    /** CHONK reitet auf der Kugel; new: er sitzt schon auf der nächsten. */
    rider(g, u, by, dip, air, cam) {
      const s = this.sim, sit = by - R - CR * 0.84; let y = sit + 0.9 * dip, rot = 0, sx = 1, sy = 1, o = { mood: 'awake', mouth: 'line', look: [0, 0.5] }; const n = s.number(u), a = u < T0 ? -1 : u - breakAt(n + 1);
      if (u < T0) { const w = u - (T0 - 0.55); o = w > 0 ? { mood: 'awake', mouth: 'open', look: [0, 0.9] } : { mood: 'awake', mouth: 'happy', look: [0.25 * sin(u * TAU / 2.4), 0.05] }; y += -3 * Math.abs(sin(u * TAU / 1.2)); }
      else if (u < A.LAND) { y -= a < FALL ? 34 * sin(clamp(a / FALL) * Math.PI) : 0; const q = a >= FALL ? Math.exp(-9 * (a - FALL)) : 0; sy = 1 - 0.2 * q; sx = 1 + 0.14 * q; rot = (n % 2 ? 1 : -1) * 0.13 * sin(clamp(a / FALL) * Math.PI); o = a < FALL ? { mood: 'fear', mouth: 'open' } : { mood: 'fear', mouth: 'grit', look: [0, 0.8] }; }
      else if (u < A.JUMP) { const b = u - A.LAND, q = Math.exp(-8 * b); sy = 1 - 0.22 * q; sx = 1 + 0.16 * q; o = b < 0.35 ? { mood: 'fear', mouth: 'grit' } : u < A.CALL + 0.2 ? { mood: 'awake', mouth: 'line', look: [0, 0.95] } : u < A.NOPE ? { mood: 'awake', mouth: 'line', look: [-0.9, 0.7] } : { mood: 'awake', mouth: 'line', brow: 0.9, look: [0, 0.1] }; const c = clamp((u - A.JUMP + 0.3) / 0.3); if (c > 0) { sy = 1 - 0.24 * smooth(c); sx = 1 + 0.14 * smooth(c); o = { mood: 'awake', mouth: 'grit', brow: 0.9, look: [0, -0.8] }; } }
      else if (u < A.FLOP + 0.05) { const b = (u - A.JUMP) / (A.FLOP - A.JUMP), h = 4 * b * (1 - b) * B.JUMP; y = sit - Math.max(0, h) + (b > 1 ? dip : 0); rot = b < 1 ? TAU * smooth((b - 0.1) / 0.72) : 0; sy = b < 0.15 ? 1.12 : b > 1 ? 0.7 : 1.02; sx = b > 1 ? 1.25 : 1; o = { mood: 'awake', mouth: 'open', brow: 0.8, look: [0, 0.8] }; }
      else if (u < A.BURST) { const b = u - A.FLOP - 0.05; y -= 26 * sin(clamp(b / (A.BURST - A.FLOP)) * Math.PI); sy = 0.8 + 0.2 * smooth(b / 0.25); sx = 1.15 - 0.15 * smooth(b / 0.25); o = { mood: 'win', mouth: 'open' }; }
      else { const b = u - A.BURST, h = Math.max(0, 230 * b - 0.5 * 1500 * b * b); y = lerp(sit, GROUND - CR * 0.98, smooth(b / 0.26)) - Math.max(0, 90 * sin(clamp(b / 0.5) * Math.PI)); const hop = b > 1.4 ? Math.abs(sin((b - 1.4) * Math.PI / 0.62)) : 0; y -= 22 * hop; const q = b > 0.5 ? Math.exp(-7 * (b - 0.5)) : 0; sy = 1 - 0.16 * q; sx = 1 + 0.12 * q; o = { mood: 'win', mouth: b < 0.6 ? 'open' : 'happy' }; if (h < 0) y += 0; }
      const X = CX, Y = y - cam; if (Y < -260 || Y > 2100) return null; g.save(); g.translate(X, Y + CR); g.scale(sx, sy); g.translate(0, -CR); g.rotate(rot); T.chonk(g, 0, 0, CR, u, { noShadow: true, quiet: true, ...o }); const lift = u >= T0 && u < A.LAND && air > 0 ? 16 * sin(clamp(air) * Math.PI) : 0; hat(g, CR * 0.1, -CR * 0.83 - lift, CR * 0.78, 0.14); g.restore(); return Y;
    }
    tower(g, u, cam, next) {
      const im = this.sheet('storey', 1080, P, storey), pl = this.sheet('pillars', 1080, P, pillars), first = Math.max(0, Math.floor(cam / P)), last = Math.min(9, Math.floor((cam + 1920) / P)), num = this.sim.number(u);
      for (let i = first; i <= last; i++) g.drawImage(im, 0, i * P - cam, 1080, P);
      for (let n = 10; n >= 1; n--) { const y = floorY(n) - P / 2 + 20 - cam; if (y < -200 || y > 2100) continue; const hide = !next && u >= T0 && n >= num; if (!hide) { g.save(); g.shadowColor = '#7f6bff'; g.shadowBlur = 26 * this.k; text(g, String(n), CX, y, 250, { lw: 20, line: 'rgba(120,96,255,0.9)', col: '#1c1555', drop: 0 }); g.restore(); } }
      for (let i = first; i <= last; i++) g.drawImage(pl, 0, i * P - cam, 1080, P);
      for (const s of [-1, 1]) { const x = s < 0 ? XL - 17 : XR + 17, y = STEEL - cam; if (y < 1920) { shape(g, lin(g, x - 18, 0, x + 18, 0, '#ffe58a', '#ffbf2e', '#c97a10'), 6, rr(x - 18, y, 36, GROUND - STEEL + 6, 0)); shape(g, lin(g, 0, GROUND - cam - 40, 0, GROUND - cam, '#ffe58a', '#c97a10'), 6, rr(x - 46, GROUND - cam - 34, 92, 40, 8)); } }
      const k0 = Math.floor(cam / 86), beat = Math.floor(u * 2); for (let k = k0; k < k0 + 25; k++) { const y = k * 86 + 43; if (y < 0 || y > GROUND - 60) continue; const on = (k + beat) % 2 === 0; for (const x of [XL - 17, XR + 17]) { if (on) g.drawImage(this.sheet('lamp', 80, 80, (z) => glow(z, 40, 40, 40, '255,244,190', 0.75)), x - 40, y - cam - 40, 80, 80); shape(g, on ? '#fffbe0' : '#a8641a', 2.5, ell(x, y - cam, 8.5, 8.5), '#6b3a08'); } }
    }
    /** Dach mit Falltür, darauf wartet die Kugel. */
    roof(g, u, cam) {
      const y = -cam; if (y > 2000 || y < -300) return; const a = u - T0, k = a <= 0 ? 0 : 1.42 * (1 - Math.exp(-9 * a) * cos(13 * a)); for (const s of [-1, 1]) { shape(g, lin(g, 0, y, 0, y + 44, '#ffe58a', '#ffb81c', '#c97a10'), 6, rr(s < 0 ? XL - 62 : XR - 60, y, 122, 44, 8)); g.save(); g.translate(CX + s * (HALF - 62), y + 6); g.rotate(-s * k); const w = HALF - 64; shape(g, lin(g, 0, 0, 0, 34, '#ff7a9c', '#d92e60'), 6, rr(s < 0 ? 0 : -w, 0, w, 34, 5)); g.save(); g.beginPath(); g.rect(s < 0 ? 0 : -w, 0, w, 34); g.clip(); g.fillStyle = 'rgba(255,255,255,0.88)'; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(i * 60, 34); g.lineTo(i * 60 + 24, 0); g.lineTo(i * 60 + 50, 0); g.lineTo(i * 60 + 26, 34); g.fill(); } g.restore(); g.restore(); shape(g, '#eef4ff', 4, ell(CX + s * (HALF - 62), y + 22, 10, 10)); }
    }
    crowd(g, u, cam, happy) {
      const y0 = GROUND - cam; if (y0 > 1960) return; const cs = ['#ff6b7a', '#ffb03a', '#5ad06f', '#45c8e0', '#6d8dff', '#b77af5', '#ff8cc8', '#ffd84a']; for (let i = 0; i < 9; i++) { const r = 52 + 8 * H(i, 81), x = 40 + 125 * i, hop = happy ? 34 * Math.abs(sin(u * 5 + i * 1.3)) : 3 * sin(u * 2 + i), y = y0 + 250 + 46 * (i % 2) - hop, c = cs[i % 8], look = happy ? -0.5 : -0.8; const b = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); b.addColorStop(0, mix(c, '#ffffff', 0.6)); b.addColorStop(0.5, c); b.addColorStop(1, mix(c, '#1a0a3a', 0.45)); shape(g, b, 5, ell(x, y, r, r)); for (const s of [-1, 1]) { shape(g, '#ffffff', 2.5, ell(x + s * r * 0.3, y - r * 0.2, r * 0.22, r * 0.27)); shape(g, INK, 0, ell(x + s * r * 0.3 + (CX - x) / 540 * r * 0.08, y - r * 0.2 + look * r * 0.12, r * 0.11, r * 0.13)); } if (happy) shape(g, '#5a1430', 3, (z) => { z.arc(x, y + r * 0.16, r * 0.3, 0, Math.PI); z.closePath(); }); else { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(x, y + r * 0.32, r * 0.13, 0, TAU); g.stroke(); } hat(g, x, y - r * 0.86, r * 0.72, (H(i, 83) - 0.5) * 0.4, cs[(i + 3) % 8], '#ffffff'); }
    }
    pip(g, u, cam) {
      const y = GROUND - cam - 54; if (y > 2000) return; const call = u - A.CALL, done = u >= A.BURST, hop = done ? 30 * Math.abs(sin((u - A.BURST) * Math.PI / 0.55)) : call > 0 && call < 0.9 ? 18 * Math.abs(sin(call * 12)) : 0, o = done ? { mood: 'win', mouth: 'happy', wag: 1 } : call > 0 && call < 0.95 ? { mouth: 'open', look: [0.7, -0.9] } : u > A.JUMP ? { mood: 'fear', mouth: 'open', look: [0.6, -0.9] } : { mouth: 'line', look: [0.6, -0.95] };
      shape(g, 'rgba(20,8,40,0.35)', 0, ell(140, GROUND - cam + 2, 52, 10)); T.pip(g, 140, y - hop, 54, u, { noShadow: true, bare: true, busy: 0, ...o }); hat(g, 142, y - hop - 46, 44, -0.12, '#45c8e0', '#ffffff');
    }
    /** Feuerwerk hinter der Jahreszahl. */
    rockets(g, a) { for (const [t, x, y, r, col] of B.ROCKETS) { const b = a - t; if (b < -0.45 || b > 1.5) continue; if (b < 0) { const q = 1 + b / 0.45; g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(x, y + 420 * (1 - q) ** 1.5 + 34); g.lineTo(x, y + 420 * (1 - q) ** 1.5); g.stroke(); g.globalAlpha = 1; continue; } const q = 1 - (1 - clamp(b / 1.1)) ** 3, f = clamp((1.5 - b) / 0.8); g.globalAlpha = f; glow(g, x, y, r * 1.2, '255,240,210', 0.3 * clamp(1 - b * 2)); for (let j = 0; j < 2; j++) for (let i = 0; i < 18; i++) { const w = i / 18 * TAU + j * 0.17, d = r * q * (j ? 0.62 : 1), px = x + d * cos(w), py = y + d * sin(w) + 60 * b * b; g.fillStyle = j ? '#ffffff' : col; g.beginPath(); g.arc(px, py, (j ? 4.5 : 7.5) * (0.5 + 0.5 * f), 0, TAU); g.fill(); } g.globalAlpha = 1; } }
    marbles(g, a, cam) {
      const { sim } = this, r = sim.size, wave = (a - 1.7) * 620; for (const m of sim.m) { const [x, y] = sim.at(m, a), sy = y - cam; if (sy < -20 || sy > 1940 || x < -20 || x > 1100) continue; const s = this.m.get(Math.round(r * 1.08 * 10) / 10, m.c), d = Math.abs(((x + 0.6 * (y - 4000)) - wave) % 1500), z = a > 1.7 && d < 60 ? 1 + 0.35 * (1 - d / 60) : 1; g.drawImage(s.cv, x - s.h * z, sy - s.h * z, 2 * s.h * z, 2 * s.h * z); }
    }
    paint(g) {
      const { sim } = this, u = sim.t, cam = sim.camera(), b = sim.ball(), next = u >= A.RESET, a = u - A.BURST, n = sim.number(u), hit = u >= T0 && u < A.FLOP ? u - breakAt(n + 1) - FALL : -1;
      const q = u >= A.FLOP && u < A.FLOP + 0.4 ? 11 * (1 - (u - A.FLOP) / 0.4) : a >= 0 && a < 0.5 ? 12 * (1 - a / 0.5) : u >= A.LAND && u < A.LAND + 0.3 ? 8 * (1 - (u - A.LAND) / 0.3) : hit >= 0 && hit < 0.16 ? 3 * (1 - hit / 0.16) : 0; g.save(); if (q) { g.translate(540 + 0.5 * q * sin(u * 97), 960 + q * cos(u * 83)); g.scale(1.014, 1.014); g.translate(-540, -960); }
      this.city(g, cam, u); this.tower(g, u, cam, next);
      for (let k = 10; k >= 1; k--) { const y = floorY(k) - cam, s = u - breakAt(k); if (y > 1960 || y < -140) continue; if (s < 0 || next) { const now = k === n && u >= T0 && !next, back = next && k === 1 ? 700 * (1 - smooth((u - A.RESET) / 0.22)) : 0; this.floor(g, k, y, now ? b.dip : 0, now && hit >= 0 && k > 1 ? clamp(hit / 0.2) : 0, back); } }
      if (a < 0) this.pip(g, u, cam); if (next) { this.roof(g, u - A.END, cam); this.ball(g, CX, -R - cam, 1, 1, 0); this.rider(g, u - A.END, -R, 0, 0, cam); } else this.roof(g, u, cam);
      if (a < 0) { const sq = hit >= 0 ? 0.09 * Math.exp(-8 * hit) * cos(hit * 22) : 0, fl = u >= A.FLOP && u < A.FLOP + 0.12 ? 0.12 : 0, w = sin(clamp(b.air) * Math.PI) * 0.05; if (u > T0) for (let i = 1; i < 4 && b.air > 0.35 && b.air < 1.001; i++) { g.strokeStyle = `rgba(255,255,255,${0.34 - 0.08 * i})`; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * (R * 0.55 + 26 * i), b.y - cam - 70 - 20 * i); g.lineTo(CX + s * (R * 0.55 + 26 * i), b.y - cam - 150 - 34 * i * b.air); g.stroke(); } } this.ball(g, CX, b.y - cam, 1 + sq + fl - w, 1 - sq - fl + w, u < T0 ? 0 : 0.5 * sin((u - T0) * 1.3)); }
      if (!next) for (let k = 10; k >= 1; k--) { const s = u - breakAt(k), y = floorY(k) - cam; if (s >= 0 && s < 12 && (y > -160 || s < 1.7) && y < 2000) this.shards(g, k, y, s); }
      if (a < 0.02) this.rider(g, u, b.y, b.dip, b.air, cam); if (hit >= 0 && hit < 0.24 && u < A.LAND) { const y = b.y + R - cam; g.strokeStyle = '#fff3b0'; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = 0.15 + 0.42 * i, d0 = 104 + 90 * hit / 0.24, d1 = d0 + 40 * (1 - hit / 0.24); g.beginPath(); g.moveTo(CX + s * d0 * cos(w), y - 8 - d0 * 0.6 * sin(w)); g.lineTo(CX + s * d1 * cos(w), y - 8 - d1 * 0.6 * sin(w)); g.stroke(); } }
      this.crowd(g, u, cam, a >= 0);
      if (a >= 0) { const dark = smooth((a - 0.5) / 0.7) * (1 - smooth((u - A.RESET + 0.1) / 0.45)); if (dark > 0) { g.save(); const z = g.createRadialGradient(540, 700, 300, 540, 700, 1000); z.addColorStop(0, `rgba(12,8,50,${0.86 * dark})`); z.addColorStop(0.62, `rgba(12,8,50,${0.66 * dark})`); z.addColorStop(1, `rgba(12,8,50,0)`); g.fillStyle = z; g.fillRect(-20, -20, 1120, 1960); g.restore(); } if (!next) this.rockets(g, a); this.pip(g, u, cam); this.rider(g, u, GROUND - R, 0, 0, cam); if (a < 0.35) { const y = GROUND - R - cam; glow(g, CX, y, 260 + 900 * a, '255,244,196', 0.95 * (1 - a / 0.35)); } this.marbles(g, a, cam); } g.restore();
      this.words(g, u, a, n, b.y - cam);
    }
    words(g, u, a, n, by) {
      const w = (t0, len, s, x, y, r, size, col) => { const t = u - t0; if (t < 0.01 || t > len) return; const z = pop(t, 0.18) * clamp((len - t) * 7); g.save(); g.translate(x, y); g.rotate(-0.06); g.scale(z, z); star(g, 0, 0, r, '#ff5a4e', 0.05); star(g, 0, 0, r * 0.82, '#ffd23a', -0.03); text(g, s, 0, 0, size, { col, max: r * 2.4 }); g.restore(); };
      w(A.LAND, 0.75, 'CLANG!', CX + 196, 900, 118, 82, '#ffffff'); w(A.FLOP + 0.02, 0.8, 'WHAM!', CX + 226, 866, 138, 98, '#ffffff');
      const say = (t0, len, s, x, y, tx, ty, size) => { const t = u - t0; if (t > 0 && t < len) { g.save(); g.globalAlpha *= clamp((len - t) * 8); T.bubble(g, s, x, y, tx, ty, t, size); g.restore(); } }; say(A.CALL, 1.55, 'JUMP, CHONK!', 262, 1270, 150, 1370, 56); say(A.NOPE - 0.02, 0.72, '…FINE.', 786, 560, 640, 590, 58);
      if (u >= T0 && u < A.FLOP + 0.1) { const t = u - breakAt(n + 1), z = pop(t + 0.03, 0.22), stuck = u > A.LAND + 0.2 ? 0.035 * sin((u - A.LAND) * 7) : 0, e = clamp((A.FLOP + 0.1 - u) * 10); const side = smooth((u - A.LAND - 0.45) / 0.45); text(g, String(n), lerp(540, 124, side), lerp(NUM_Y, 300, side), 360, { sc: z * e * (1 - 0.36 * side) * (1 + 0.05 * Math.max(0, 1 - t * 3)), rot: stuck, col: n <= 3 ? '#ffe14a' : '#ffffff', lw: 58 }); }
      const l = u >= A.END - 0.32 ? pop(u - A.END + 0.32, 0.3) : u < T0 - 0.02 ? clamp((T0 - 0.02 - u) * 7) : 0; if (l > 0) { text(g, "NEW YEAR'S BALL DROP", 540, 214, 112, { max: 980, sc: l, lw: 27 }); text(g, 'WITH 2,027 MARBLES!', 540, 344, 112, { max: 980, sc: l, lw: 27, col: '#ffe14a' }); }
      if (a > 0) { const e = clamp((A.RESET + 0.1 - u) * 6); text(g, 'HAPPY', 540, 300, 150, { sc: pop(a - 0.95, 0.35) * e, col: '#ffffff', lw: 34, sp: 6 }); text(g, 'NEW YEAR!', 540, 432, 150, { sc: pop(a - 1.15, 0.35) * e, col: '#ffe14a', lw: 34, sp: 4 }); }
    }
    dispose() { this.m.dispose(); for (const c of this.kept.values()) c.width = c.height = 1; this.kept.clear(); }
  }
  B.JUMP = 300;
  Object.assign(B, { Painter, makeRenderer: (ctx) => { class BallDropRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1080, c.world.h / 1920)); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1080, h / 1920); g.fillStyle = '#120e3c'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1080 * k) / 2, (h - 1920 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1080, 1920); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new BallDropRenderer(ctx); } });
})(typeof window !== 'undefined' ? window : globalThis);
