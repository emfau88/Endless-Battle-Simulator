/* Wake Up CHONK · Bild (R63). Hochformat, Werkstatt auf Blaupause wie im Langvideo (toomany/art.js: Murmeln, CHONK, PIP, Schrift).
 * Liest den Zustand nur; alles hängt an der Rundenzeit tau und an festen Hashwerten (Seek-Regel).
 * Unter Bildzeile 1540 liegt nur Boden: Dort stehen bei YouTube Titel und Kanalname. */
(function (global) {
  'use strict';
  const EBS = global.EBS, O = EBS.Overload, A = EBS.TooMany.Art, { TAU, INK, clamp, lerp, smooth, pop, H, mix, shape, ell, rr, poly, lin, text } = A, { XL, XR, CX, TOP, MOUTH, GROUND, FLOORS, CAT, W, PRE, NODES } = O, sin = Math.sin, cos = Math.cos;
  const START = -PRE / 60, LIFT = [660, 900, 1140, 1424], PX = 85, NAMES = ['PAPER', 'COOKIE', 'ICE'], WORDS = [['RIP!', '#ffffff'], ['CRUNCH!', '#ffc56e'], ['CRACK!', '#aef0ff']], END = W.RESET - 0.16;
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }, seg = (t, a, b) => clamp((t - a) / (b - a));

  // ---------------------------------------------------------------- Feste Bilder
  function back(g) {
    g.fillStyle = lin(g, 0, 0, 0, 1920, '#3566c4', '#5c9aec', '#4a83dc', '#2f58b0'); g.fillRect(0, 0, 1080, 1920);
    for (const [q, w, a] of [[40, 1.5, 0.13], [200, 3.5, 0.17]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= 1080; x += q) { g.moveTo(x, 0); g.lineTo(x, 1560); } for (let y = 0; y <= 1560; y += q) { g.moveTo(0, y); g.lineTo(1080, y); } g.stroke(); }
    const glow = g.createRadialGradient(CX, 980, 120, CX, 980, 900); glow.addColorStop(0, 'rgba(190,228,255,0.6)'); glow.addColorStop(1, 'rgba(190,228,255,0)'); g.fillStyle = glow; g.fillRect(0, 0, 1080, 1920);
    // Zeichnung auf der Blaupause: Maße und Zahnräder neben dem Schacht
    g.save(); g.globalAlpha = 0.5; g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 4; for (const [x, y, r] of [[985, 640, 46], [1030, 712, 30], [968, 1330, 40]]) { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = r * (i % 6 < 3 ? 1.2 : 0.95); g[i ? 'lineTo' : 'moveTo'](x + q * cos(a), y + q * sin(a)); } g.moveTo(x + r * 0.4, y); g.arc(x, y, r * 0.4, 0, TAU); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); for (const [a, b] of [[FLOORS[0].y, FLOORS[1].y], [FLOORS[1].y, FLOORS[2].y], [FLOORS[2].y, GROUND]]) { g.moveTo(926, a + 14); g.lineTo(926, b - 14); for (const y of [a + 14, b - 14]) { g.moveTo(914, y); g.lineTo(938, y); } } g.stroke(); g.setLineDash([14, 12]); g.beginPath(); g.arc(CX, 960, 505, -0.55, 0.55); g.stroke(); g.beginPath(); g.arc(CX, 960, 505, Math.PI - 0.3, Math.PI + 0.62); g.stroke(); g.restore();
    // Boden der Werkstatt
    A.paper(g, '#e0a765', rr(-40, 1552, 1160, 420, 0), { blur: 34, dy: -8, seed: 4 }); g.strokeStyle = 'rgba(70,34,14,0.36)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(CX + (i - 4) * 150, 1558); g.lineTo(CX + (i - 4) * 238, 1930); } for (const y of [1640, 1762]) { g.moveTo(-10, y); g.lineTo(1090, y); } g.stroke();
    const sh = lin(g, 0, 1552, 0, 1920, 'rgba(60,20,30,0)', 'rgba(60,20,40,0.42)'); g.fillStyle = sh; g.fillRect(0, 1552, 1080, 368); g.fillStyle = 'rgba(40,14,40,0.3)'; g.beginPath(); g.ellipse(CX, 1588, 470, 30, 0, 0, TAU); g.fill();
    // Rückwand des Schachts
    shape(g, lin(g, 0, TOP, 0, GROUND, '#2a4d9e', '#3f74cc', '#24468f'), 0, rr(XL - 10, TOP - 6, XR - XL + 20, GROUND - TOP + 20, 10)); g.save(); g.beginPath(); g.rect(XL, TOP, XR - XL, GROUND - TOP); g.clip(); const lamp = g.createRadialGradient(CX, 1330, 40, CX, 1330, 430); lamp.addColorStop(0, 'rgba(255,222,150,0.5)'); lamp.addColorStop(1, 'rgba(255,222,150,0)'); g.fillStyle = lamp; g.fillRect(XL, 880, XR - XL, 640);
    g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 3; g.beginPath(); for (let y = TOP + 40; y < GROUND; y += 80) { g.moveTo(XL, y); g.lineTo(XR, y); } g.stroke(); for (const [x, a] of [[XL, 0.34], [XR, -0.34]]) { g.fillStyle = lin(g, x, 0, x + a * 260, 0, 'rgba(14,16,60,0.42)', 'rgba(14,16,60,0)'); g.fillRect(Math.min(x, x + a * 260), TOP, 90, GROUND - TOP); } g.fillStyle = lin(g, 0, TOP, 0, TOP + 120, 'rgba(14,16,60,0.5)', 'rgba(14,16,60,0)'); g.fillRect(XL, TOP, XR - XL, 120); g.restore();
    // Schiene für PIPs Aufzug
    shape(g, lin(g, PX - 11, 0, PX + 11, 0, '#8b97c4', '#e9eeff', '#7480b0'), 5, rr(PX - 10, 560, 20, 990, 8)); g.fillStyle = 'rgba(40,40,90,0.45)'; for (let y = 590; y < 1540; y += 44) { g.beginPath(); g.arc(PX, y, 4, 0, TAU); g.fill(); }
    const vg = g.createRadialGradient(CX, 900, 620, CX, 900, 1240); vg.addColorStop(0, 'rgba(12,10,60,0)'); vg.addColorStop(1, 'rgba(12,10,60,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, 1080, 1920);
  }
  function front(g) {
    // Glaswände mit Fassung, Sockel mit Namensschild
    for (const s of [-1, 1]) { const x = s < 0 ? XL - 13 : XR + 13; shape(g, lin(g, x - 13, 0, x + 13, 0, '#a9cdf5', '#f2fbff', '#8fb6ea'), 7, rr(x - 11, TOP - 10, 22, GROUND - TOP + 40, 8)); }
    g.save(); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(XL + 26, TOP + 20, 30, GROUND - TOP - 60); g.fillRect(XL + 66, TOP + 20, 10, GROUND - TOP - 60); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(XR - 60, TOP + 20, 22, GROUND - TOP - 60); g.restore();
    for (const s of [-1, 1]) { const x = s < 0 ? XL - 13 : XR + 13; shape(g, lin(g, 0, TOP - 24, 0, TOP + 14, '#ffe07a', '#ffb81c', '#d8860e'), 6, rr(x - 26, TOP - 22, 52, 34, 9)); for (const f of FLOORS) { shape(g, lin(g, 0, f.y - 4, 0, f.y + 40, '#ffe07a', '#ffb81c', '#d8860e'), 5, rr(x - 19, f.y - 4, 38, 44, 8)); shape(g, '#8a5208', 0, ell(x, f.y + 18, 6, 6)); } }
    shape(g, lin(g, 0, GROUND, 0, GROUND + 60, '#ffe07a', '#ffb81c', '#d8860e'), 7, rr(XL - 58, GROUND + 1, XR - XL + 116, 54, 14)); g.save(); g.beginPath(); g.roundRect(XL - 58, GROUND + 1, XR - XL + 116, 54, 14); g.clip(); g.fillStyle = 'rgba(120,60,0,0.24)'; for (let x = XL - 80; x < XR + 90; x += 74) { if (Math.abs(x + 20 - CX) < 175) continue; g.beginPath(); g.moveTo(x, GROUND + 56); g.lineTo(x + 34, GROUND); g.lineTo(x + 66, GROUND); g.lineTo(x + 32, GROUND + 56); g.fill(); } g.restore();
    shape(g, '#2a1f48', 5, rr(CX - 124, GROUND + 3, 248, 50, 14)); text(g, 'CHONK', CX, GROUND + 27, 38, { lw: 0, col: '#ffe14a', sp: 5 });
  }
  /** Einfülltrichter. */
  function hopper(g) {
    const c = ['#ffe07a', '#ffb81c', '#d8860e']; shape(g, lin(g, CX - 290, 0, CX + 290, 0, ...c), 8, poly([[CX - 300, -30], [CX + 300, -30], [CX + 78, 398], [CX - 78, 398]])); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(CX - 246, 10); g.lineTo(CX - 92, 330); g.stroke();
    shape(g, lin(g, CX - 78, 0, CX + 78, 0, ...c), 7, rr(CX - 74, 384, 148, 66, 10)); shape(g, '#5a3510', 0, ell(CX, 449, 60, 8)); }
  /** Zählwerk vor dem Trichter; solange die Frage im Bild steht, ist es eingeklappt. */
  function board(g) {
    shape(g, 'rgba(20,8,40,0.32)', 0, rr(CX - 200, 150, 400, 204, 30)); shape(g, lin(g, 0, 138, 0, 340, '#3a2c66', '#21173f'), 8, rr(CX - 200, 138, 400, 202, 30)); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 4; g.beginPath(); g.roundRect(CX - 187, 151, 374, 176, 20); g.stroke();
    for (const [x, y] of [[-176, 162], [176, 162], [-176, 316], [176, 316]]) shape(g, '#c9b8ff', 0, ell(CX + x, y, 6, 6));
  }
  /** Keks und Eisplatte als Streifen, 700 breit, Oberkante bei 0. */
  function cookie(g) {
    shape(g, lin(g, 0, 0, 0, 46, '#f6c98a', '#dd9a50', '#b06a2c'), 5, rr(XL + 2, 0, XR - XL - 4, 46, 16)); g.save(); g.beginPath(); g.roundRect(XL + 2, 0, XR - XL - 4, 46, 16); g.clip(); g.fillStyle = 'rgba(255,240,205,0.6)'; g.fillRect(XL, 3, XR - XL, 6); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(120,60,20,0.22)' : 'rgba(255,236,200,0.35)'; g.beginPath(); g.arc(XL + 700 * H(i, 3), 46 * H(i, 4), 1.5 + 3 * H(i, 5), 0, TAU); g.fill(); }
    for (let i = 0; i < 15; i++) { const x = XL + 30 + 46 * i + 14 * H(i, 7), y = 14 + 20 * H(i, 8), r = 8 + 5 * H(i, 9); shape(g, '#5a2c16', 2.5, ell(x, y, r * 1.15, r, H(i, 6)), '#34160c'); shape(g, 'rgba(255,220,190,0.5)', 0, ell(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.2, -0.5)); } g.restore();
  }
  function ice(g) {
    shape(g, lin(g, 0, 0, 0, 50, '#e6fbff', '#a5e4fb', '#62b6ea'), 5, rr(XL + 2, 0, XR - XL - 4, 50, 9)); g.save(); g.beginPath(); g.roundRect(XL + 2, 0, XR - XL - 4, 50, 9); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(XL, 2, XR - XL, 8); for (let i = 0; i < 16; i++) { const x = XL + 44 * i + 24 * H(i, 21); g.beginPath(); g.ellipse(x, 9, 15 + 14 * H(i, 22), 5 + 6 * H(i, 23), 0, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.42)'; for (let i = 0; i < 9; i++) { const x = XL + 30 + 78 * i + 30 * H(i, 24); g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 26, 12); g.lineTo(x + 40, 12); g.lineTo(x + 14, 50); g.fill(); } for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(XL + 700 * H(i, 25), 20 + 24 * H(i, 26), 2 + 2.5 * H(i, 27), 0, TAU); g.fill(); } g.restore();
  }
  /** Zackiger Comic-Stern. */
  function star(g, x, y, r, col, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); shape(g, col, 7, (z) => { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = i % 2 ? r * 0.72 : r * (0.96 + 0.16 * H(i, 41)); z[i ? 'lineTo' : 'moveTo'](q * 1.45 * cos(a), q * 0.8 * sin(a)); } z.closePath(); }); g.restore(); }

  class Painter {
    constructor(sim, k = 1) { this.sim = sim; this.k = k; this.m = new A.Marbles(k * 1.3); this.kept = new Map(); EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    sheet(key, f, y = 0, h = 1920) { let c = this.kept.get(key); if (!c) { c = cnv(1080 * this.k, h * this.k); const g = c.getContext('2d'); g._k = this.k; g.scale(this.k, this.k); g.translate(0, -y); f(g); this.kept.set(key, c); } return c; }
    ball(g, x, y, r, c, a) { if (c >= 100) return this.bit(g, x, y, r, c, a); const s = this.m.get(r, c); if (c % 3 === 0) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(s.cv, -s.h, -s.h, 2 * s.h, 2 * s.h); g.restore(); } else g.drawImage(s.cv, x - s.h, y - s.h, 2 * s.h, 2 * s.h); }
    /** Brocken aus Keks (c ab 100) oder Eis (ab 200), die mit den Murmeln fallen. */
    bit(g, x, y, r, c, a) {
      g.save(); g.translate(x, y); g.rotate(a); if (c < 200) { shape(g, lin(g, 0, -r, 0, r, '#f3c385', '#c98440'), 3, (z) => { for (let i = 0; i < 8; i++) { const q = r * (0.84 + 0.3 * H(i, c)), b = i / 8 * TAU; z[i ? 'lineTo' : 'moveTo'](q * cos(b), q * sin(b)); } z.closePath(); }, '#6b3714'); shape(g, '#5a2c16', 0, ell(r * 0.15, -r * 0.1, r * 0.34, r * 0.28)); shape(g, '#5a2c16', 0, ell(-r * 0.45, r * 0.4, r * 0.18, r * 0.15)); }
      else { shape(g, lin(g, -r, -r, r, r, '#f2fdff', '#a9e6fb', '#6cbdec'), 3, rr(-r * 0.86, -r * 0.8, r * 1.72, r * 1.6, r * 0.3), '#2c5f9e'); shape(g, 'rgba(255,255,255,0.75)', 0, poly([[-r * 0.6, r * 0.2], [r * 0.1, -r * 0.6], [r * 0.4, -r * 0.6], [-r * 0.6, r * 0.5]])); } g.restore();
    }
    /** Risse: q 0 bis 3 Stufen. */
    cracks(g, k, q, y, h) { if (!q) return; g.save(); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < q * 3; i++) { const x0 = CX + (i % 2 ? 1 : -1) * (24 + 88 * Math.floor((i + 1) / 2)) * 0.8 + 30 * (H(i, 50 + k) - 0.5), P = [[x0, y + h]]; for (let j = 1; j < 5; j++) P.push([x0 + 34 * (H(i * 9 + j, 60 + k) - 0.5), y + h - h * j / 4.2]); for (const [w, c] of k === 1 ? [[7, '#5a2c16'], [2.5, '#2e1208']] : [[8, 'rgba(40,90,170,0.7)'], [3.5, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); P.forEach(([x, z], j) => g[j ? 'lineTo' : 'moveTo'](x, z)); if (i % 3 === 0) { g.moveTo(...P[2]); g.lineTo(P[2][0] + 34 * (i % 2 ? 1 : -1), P[2][1] - 12); } g.stroke(); } } g.restore(); }
    floors(g, R) {
      const u = R.tau, { w } = R, slide = (k) => (1 - smooth((u - START - 0.07 * k) / 0.32)) * (k % 2 ? -1000 : 1000);
      // Papier: Blatt aus dem Seil der Physik, nach dem Reißen zwei Lappen
      const dx = slide(0), P = R.id.map((n) => [w.nx[n] + dx, w.ny[n]]), broke = R.at[0] >= 0, parts = broke ? [P.slice(0, 6), P.slice(NODES - 5)] : [P]; g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; if (broke) { g.beginPath(); g.rect(XL, TOP, XR - XL, GROUND - TOP); g.clip(); }   // Fetzen bleiben hinter dem Glas
      parts.forEach((L, side) => { const T = broke ? 16 : 24, path = (z) => { L.forEach(([x, y], i) => z[i ? 'lineTo' : 'moveTo'](x, y - 6)); if (broke) { const e = L[side ? 0 : L.length - 1]; if (side) { for (let i = L.length - 1; i >= 0; i--) z.lineTo(L[i][0] - T, L[i][1] + 6 + (i ? 0 : 14)); } else { z.lineTo(e[0] + T * 0.6, e[1] + 14); for (let i = L.length - 1; i >= 0; i--) z.lineTo(L[i][0] + T, L[i][1] + 6); } } else for (let i = L.length - 1; i >= 0; i--) z.lineTo(L[i][0], L[i][1] - 6 + T); z.closePath(); };
        shape(g, lin(g, 0, 680, 0, 900, '#ffffff', '#dfe8ff'), 5, path); if (!broke) { g.lineWidth = 2.5; g.strokeStyle = 'rgba(70,120,230,0.55)'; for (const d of [3, 10]) { g.beginPath(); L.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + d)); g.stroke(); } g.strokeStyle = 'rgba(255,80,100,0.7)'; g.beginPath(); g.moveTo(L[2][0], L[2][1] - 5); g.lineTo(L[2][0], L[2][1] + 17); g.stroke(); } }); g.restore();
      [cookie, ice].forEach((f, i) => { const k = i + 1, y = FLOORS[k].y, h = k === 1 ? 46 : 50, im = this.sheet(NAMES[k], f, -10, 80); if (R.at[k] < 0) { const q = R.crack(k), d = slide(k) + (q > 2 ? 1.6 * sin(u * 70) : 0); g.fillStyle = 'rgba(10,14,60,0.22)'; if (!d || Math.abs(d) < 3) g.fillRect(XL, y + h, XR - XL, 16); g.drawImage(im, d, y - 10, 1080, 80); if (Math.abs(d) < 3) this.cracks(g, k, q, y, h); }
        else for (const s of [-1, 1]) { const e = s < 0 ? XL : XR, P2 = [[e, y + 2], [e - s * 40, y + 3], [e - s * 26, y + h * 0.3], [e - s * 48, y + h * 0.55], [e - s * 20, y + h * 0.75], [e - s * 30, y + h], [e, y + h]]; shape(g, k === 1 ? lin(g, 0, y, 0, y + h, '#f6c98a', '#b06a2c') : lin(g, 0, y, 0, y + h, '#e6fbff', '#62b6ea'), 5, poly(P2)); } });
    }
    /** Schilder unter den Böden: erst der Name, nach dem Bruch die Zahl. */
    labels(g, R) {
      FLOORS.forEach((f, k) => { const a = R.since(k), u = R.tau - START - 0.35 - 0.08 * k, y = f.y + 84, x = XL + 22, sc = a >= 0.45 ? pop(a - 0.45, 0.3) : a >= 0 ? 0 : pop(u, 0.25); if (sc <= 0) return; const s = a >= 0.45 ? `${NAMES[k]} ${R.nums[k]}` : NAMES[k], w = 30 + s.length * 26; g.save(); g.translate(x + w / 2, y); g.scale(sc, sc); shape(g, a >= 0 ? 'rgba(36,24,72,0.92)' : 'rgba(22,30,92,0.55)', 0, rr(-w / 2, -30, w, 60, 18)); text(g, s, 0, 0, 40, { lw: 0, col: a >= 0 ? '#ffe14a' : '#ffffff', max: w - 26 }); g.restore(); });
    }
    cat(g, R, fresh) {
      const v = R.v, nap = fresh || v >= W.NAP, tt = !fresh && v >= W.NAP ? v - W.RESET + START : R.tau, pk = R.peek >= 0 && R.broke < 0 ? (R.frame - R.peek) / 60 : -1, r = CAT.r; let o = { mood: 'sleep' }, sx = 1, sy = 1, dy = 0;
      if (!nap && v >= W.BLOW) { const b = v - W.BLOW, q = Math.max(0, 1 - b / 0.5); o = b < 0.95 ? { mood: 'awake', mouth: 'open', brow: 1, look: [0, -0.8] } : v < W.NAP - 0.55 ? { mood: 'awake', mouth: 'line', brow: 0.8, look: [0.1 * sin(v * 2), 0.1] } : { mood: 'win', mouth: 'open' }; sy = 1 + 0.16 * q; sx = 1 - 0.06 * q; dy = -14 * q; }
      else if (!nap && v >= W.EYES) { const q = smooth((v - W.EYES) / 0.7); o = { mood: 'awake', brow: v > W.EYES + 0.35 ? 0.6 + 0.4 * q : 0, look: [0, -0.9], mouth: v > W.EYES + 0.5 ? 'grit' : 'line' }; if (v > W.BLOW - 0.3) { const p = seg(v, W.BLOW - 0.3, W.BLOW); sy = 1 - 0.13 * p; sx = 1 + 0.08 * p; } else dy = -10 * Math.max(0, sin(seg(v, W.EYES, W.EYES + 0.3) * Math.PI)); }
      else if (pk >= 0 && pk < 0.85) o = { mood: 'awake', look: [0.5 * sin(pk * 7), -0.6], mouth: 'line' };
      shape(g, 'rgba(20,8,40,0.3)', 0, ell(CX, GROUND - 6, 180, 14)); shape(g, lin(g, 0, GROUND - 40, 0, GROUND, '#9a78e0', '#6a4aae'), 6, rr(CX - 172, GROUND - 34, 344, 32, 16)); g.save(); if (R.at[2] < 0 && R.tau > START + 0.42) { g.beginPath(); g.rect(XL, FLOORS[2].y + 30, XR - XL, 400); g.clip(); }   // Schwanzspitze ragt nicht durchs Eis
      g.translate(CX, GROUND - 14); g.scale(sx, sy); A.chonk(g, 0, -r + dy, r, tt, { noShadow: true, quiet: true, ...o }); g.restore(); this.dream = o.mood === 'sleep' ? tt : null;
    }
    pip(g, R, fresh) {
      const u = R.tau; let y = LIFT[0]; FLOORS.forEach((_, k) => { const a = R.since(k); if (a >= 0) y = lerp(y, LIFT[k + 1], smooth((a - 0.4) / 0.6)); }); if (fresh) y = lerp(LIFT[3], LIFT[0], smooth((u - START) / 0.9));
      const v = R.v, r = 47, hit = Math.max(...FLOORS.map((_, k) => { const a = R.since(k); return a >= 0 && a < 0.55 ? sin(a / 0.55 * Math.PI) : 0; })), pk = R.peek >= 0 ? (R.frame - R.peek) / 60 : -1, lone = R.loneAt >= 0 ? (R.frame - R.loneAt) / 60 : -1, ang = { look: [0.95, 0.35], mouth: 'line' }; let o = ang;
      if (hit) o = { look: [0.9, 0.5], mouth: 'open' }; else if (v >= W.BLOW && !fresh) o = v < W.BLOW + 1 ? { mood: 'fear', mouth: 'open' } : { mood: 'win', mouth: 'happy', wag: 1 }; else if (v >= W.EYES && !fresh) o = { mood: 'fear', mouth: 'open' }; else if (lone >= 0) o = { look: [0.95, -0.2], mouth: 'line', brow: 0 }; else if (pk >= 0 && pk < 1) o = { look: [0.95, 0.1], mouth: 'open' };
      shape(g, lin(g, 0, y + 48, 0, y + 74, '#ffe07a', '#ffb81c', '#d8860e'), 6, rr(PX - 68, y + 48, 136, 24, 10)); shape(g, '#dfe6f4', 4, ell(PX, y + 60, 9, 9)); A.pip(g, PX, y + 1 - 20 * hit, r, u, { noShadow: true, board: !(v >= W.EYES), busy: 1, wag: 0.4, ...o });
      const say = (s, a, len, size) => { if (a > 0 && a < len) { g.save(); g.globalAlpha *= clamp((len - a) * 7); A.bubble(g, s, PX + 128, y - 104, PX + 30, y - 40, a, size); g.restore(); } }; if (!fresh) { say('HE MOVED!', pk - 0.25, 1.2, 38); if (R.broke < 0) say('SHHH!', lone - 0.15, 1.5, 46); }
    }
    paint(g) {
      const { sim } = this, C = sim.cur, M = sim.main, fresh = !!sim.old, v = M.v, u = C.tau, k = M.stage - 1, a = k >= 0 && k < 3 ? M.since(k) : -1, bl = v - W.BLOW, q = fresh ? 0 : a >= 0 && a < 0.32 ? 7 * (1 - a / 0.32) : bl >= 0 && bl < 0.7 ? 13 * (1 - bl / 0.7) : v >= W.EYES && bl < 0 ? 1.5 : 0;
      g.fillStyle = '#2f58b0'; g.fillRect(0, 0, 1080, 1920); g.save(); if (q) { g.translate(540 + q * sin(M.frame * 1.9), 960 + q * cos(M.frame * 1.6)); g.scale(1.015, 1.015); g.translate(-540, -960); }
      g.drawImage(this.sheet('back', back), 0, 0, 1080, 1920); this.labels(g, C); this.cat(g, C, fresh); this.floors(g, C);
      const { w } = C; for (let i = 0; i < w.x.length; i++) if (w.on[i]) this.ball(g, w.x[i], w.y[i], w.r[i], w.c[i], w.a[i]);
      this.dust(g, C); g.drawImage(this.sheet('front', front, 440, 1130), 0, 440, 1080, 1130); g.drawImage(this.sheet('hopper', hopper, 0, 480), 0, 0, 1080, 480);
      const t0 = 2.1, on = u >= 0 ? clamp((t0 - u) * 6) : pop(u + 0.42, 0.3), won = v >= W.NUM, bn = clamp(1 - on) * (won && !fresh ? 0 : 1); if (bn > 0) { g.save(); g.translate(CX, 239); g.scale(bn, bn); g.translate(-CX, -239); g.drawImage(this.sheet('board', board, 120, 250), 0, 120, 1080, 250); g.restore(); const f = C.stage === 3 && C.loneAt >= 0, bump = f && C.broke < 0 ? 0.1 * Math.max(0, 1 - ((C.frame - C.loneAt - O.HOLD) % O.EACH) / 14) : 0; text(g, A.fmt(C.count), CX, 226, 150, { lw: 0, sc: bn * (1 + (C.frame - C.loneAt > O.HOLD ? bump : 0)), col: f ? '#ffe14a' : '#ffffff', max: 350 }); text(g, 'MARBLES', CX, 312, 30, { lw: 0, sc: bn, col: '#b9a8ff', sp: 5 }); }
      this.pip(g, C, fresh); if (this.dream !== null && u > START + 0.3) this.zzz(g, C, this.dream);
      for (const f of M.fly) { const [x, y] = M.at2(f); if (y > -30 && y < 1950 && x > -30 && x < 1110) this.ball(g, x, y, f.r, f.c, f.a + 5 * (M.frame - f.f) / 60); } g.restore();
      // Wörter bei den großen Schlägen
      if (a >= 0.02 && a < 0.95) { const [s, c] = WORDS[k], z = pop(a, 0.18), e = clamp((0.95 - a) * 6); g.save(); g.translate(CX, FLOORS[k].y + 6); g.rotate(-0.06); g.scale(z * e, z * e); star(g, 0, 0, 128, '#ff5a4e', 0.05); star(g, 0, 0, 104, '#ffd23a', -0.03); text(g, s, 0, 0, 88, { col: c, max: 300 }); g.restore(); }
      if (bl >= 0.02 && bl < 1.0 && !fresh) { const z = pop(bl, 0.2) * clamp((1 - bl) * 6); g.save(); g.translate(CX, 1044); g.rotate(-0.05); g.scale(z, z); star(g, 0, 0, 190, '#ff5a4e', 0.04); star(g, 0, 0, 156, '#ffd23a', -0.03); text(g, 'MEOW!!', 0, 0, 126, { max: 460 }); g.restore(); }
      if (on > 0) { text(g, 'HOW MANY MARBLES', 540, 214, 104, { max: 960, sc: on, lw: 25 }); text(g, 'WAKE UP CHONK?', 540, 346, 128, { max: 980, sc: on, lw: 30, col: '#ffe14a' }); }
      const n = v - W.NUM; if (n > 0 && v < END + 0.16 && !fresh) { const e = clamp((END - v) * 7); text(g, A.fmt(M.count), 540, 246, 250, { sc: pop(n, 0.32) * e, col: '#ffe14a', lw: 48 }); text(g, 'WAS TOO MANY!', 540, 424, 108, { max: 940, sc: pop(n - 0.28, 0.3) * e, lw: 26 }); }
    }
    /** Staub und Krümel beim Bruch, kurz und klein. */
    dust(g, R) { FLOORS.forEach((f, k) => { const a = R.since(k); if (a < 0 || a > 0.75) return; const c = ['255,255,255', '246,205,150', '225,248,255'][k]; for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = CX + s * (40 + 290 * H(i, 91 + k)) + s * 60 * a, y = f.y + 26 + (H(i, 93) - 0.3) * 150 * a, r = (18 + 26 * H(i, 94)) * (0.4 + 1.1 * a); g.fillStyle = `rgba(${c},${0.42 * (1 - a / 0.75)})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }); }
    /** Zzz steigt neben CHONK auf, vor den Murmeln. */
    zzz(g, R, t) { for (let i = 0; i < 3; i++) { const q = (((t * 0.4 + i / 3) % 1) + 1) % 1; text(g, 'Z', CX + 112 + 88 * q + 10 * sin(q * 7 + i), 1284 - 150 * q, 38 + 34 * q, { soft: true, a: Math.min(1, q * 5) * Math.min(1, (1 - q) * 3), rot: 0.2 * sin(q * 5 + i) }); } }
    dispose() { this.m.dispose(); for (const c of this.kept.values()) c.width = c.height = 1; this.kept.clear(); }
  }
  Object.assign(O, { Painter, makeRenderer: (ctx) => { class OverloadRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1080, c.world.h / 1920)); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1080, h / 1920); g.fillStyle = '#1b2f6e'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1080 * k) / 2, (h - 1920 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1080, 1920); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new OverloadRenderer(ctx); } });
})(typeof window !== 'undefined' ? window : globalThis);
