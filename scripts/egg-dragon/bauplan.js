/* Egg Into a Dragon · Bauplan (Vorschau): Formen, Rohre und Laufrichtungen. Von Physik und Bild gemeinsam genutzt.
 * Koordinaten im Bild 1920 × 1080. Freie Flächen sind alles, worin Murmeln laufen; der Rest ist Wand. */
(function (global) {
  'use strict';
  const ED = (global.ED = global.ED || {}), TAU = Math.PI * 2;
  /** Linienzug mit runden Ecken, alle 2 px ein Punkt [x, y, tx, ty]. */
  function line(pts, rad = 26) {
    const raw = [], put = (x, y) => raw.push([x, y]);
    put(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(rad, la / 2, lc / 2);
      const p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], r = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
      for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; put(u * u * p[0] + 2 * u * t * b[0] + t * t * r[0], u * u * p[1] + 2 * u * t * b[1] + t * t * r[1]); }
    }
    put(...pts[pts.length - 1]); return even(raw);
  }
  function even(raw, step = 2) {
    const out = []; let rest = 0;
    for (let i = 1; i < raw.length; i++) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], l = Math.hypot(bx - ax, by - ay); if (l < 1e-9) continue; let s = rest; for (; s < l; s += step) out.push([ax + (bx - ax) * s / l, ay + (by - ay) * s / l, (bx - ax) / l, (by - ay) / l]); rest = s - l; }
    return out;
  }
  const trace = (g, L) => { g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); };

  // ---------------------------------------------------------------- Ei
  const EGG = { x: 285, y: 372, a: 236, b: 318 };
  const eggPath = (g, d = 0) => { for (let i = 0; i <= 120; i++) { const t = i / 120 * TAU, s = Math.sin(t), w = 1 + 0.115 * s; g[i ? 'lineTo' : 'moveTo'](EGG.x + (EGG.a + d) * Math.cos(t) * w, EGG.y + (EGG.b + d) * s); } g.closePath(); };

  // ---------------------------------------------------------------- Drache, eigenes Maß: Mitte 0, oben 0, unten 860
  const DR = { x: 1512, y: 283, s: 0.742 };
  const toDragon = (g) => { g.translate(DR.x, DR.y); g.scale(DR.s, DR.s); };
  const m2 = (g, s) => ({ M: (x, y) => g.moveTo(s * x, y), C: (a, b, c, d, e, f) => g.bezierCurveTo(s * a, b, s * c, d, s * e, f), L: (x, y) => g.lineTo(s * x, y), Z: () => g.closePath() });
  const D = {
    horn: (g, s) => { const p = m2(g, s); p.M(56, 126); p.C(66, 84, 74, 58, 104, 26); p.C(124, 6, 140, -14, 148, -40); p.C(154, -50, 170, -50, 174, -38); p.C(184, 14, 172, 64, 140, 104); p.L(146, 166); p.Z(); },
    crest: (g) => { g.moveTo(-74, 112); g.lineTo(-50, 50); g.quadraticCurveTo(-40, 74, -26, 84); g.lineTo(0, 22); g.lineTo(26, 84); g.quadraticCurveTo(40, 74, 50, 50); g.lineTo(74, 112); g.closePath(); },
    frill: (g, s) => { const p = m2(g, s); p.M(156, 190); p.C(204, 184, 246, 214, 266, 262); p.C(244, 262, 236, 272, 232, 294); p.C(212, 286, 196, 294, 184, 314); p.L(150, 320); p.Z(); },
    wing: (g, s) => { const p = m2(g, s); p.M(84, 470); p.C(180, 440, 262, 360, 300, 262); p.C(316, 214, 346, 172, 380, 140); p.C(388, 134, 402, 136, 404, 146); p.C(402, 232, 414, 320, 428, 404); p.C(388, 402, 356, 424, 344, 468); p.C(308, 458, 276, 482, 264, 528); p.C(226, 520, 190, 544, 176, 592); p.L(100, 620); p.Z(); },
    head: (g) => { for (const s of [1]) { g.moveTo(0, 92); g.bezierCurveTo(74, 90, 130, 114, 156, 166); g.bezierCurveTo(186, 200, 194, 246, 180, 290); g.bezierCurveTo(166, 344, 116, 378, 0, 380); g.bezierCurveTo(-116, 378, -166, 344, -180, 290); g.bezierCurveTo(-194, 246, -186, 200, -156, 166); g.bezierCurveTo(-130, 114, -74, 90, 0, 92); g.closePath(); } },
    body: (g) => { g.moveTo(0, 330); g.bezierCurveTo(70, 330, 104, 372, 116, 428); g.bezierCurveTo(134, 492, 178, 552, 184, 648); g.bezierCurveTo(188, 742, 150, 820, 86, 832); g.lineTo(-86, 832); g.bezierCurveTo(-150, 820, -188, 742, -184, 648); g.bezierCurveTo(-178, 552, -134, 492, -116, 428); g.bezierCurveTo(-104, 372, -70, 330, 0, 330); g.closePath(); },
    foot: (g, s) => { g.moveTo(s * 114 + 88, 806); g.ellipse(s * 114, 806, 88, 48, 0, 0, TAU); },
    tail: (g) => { g.moveTo(96, 716); g.bezierCurveTo(180, 790, 268, 806, 318, 782); g.bezierCurveTo(344, 768, 352, 742, 350, 712); g.lineTo(308, 716); g.bezierCurveTo(330, 676, 352, 640, 382, 606); g.bezierCurveTo(412, 640, 436, 676, 456, 716); g.lineTo(412, 712); g.bezierCurveTo(414, 790, 374, 846, 300, 858); g.bezierCurveTo(210, 872, 120, 858, 60, 830); g.closePath(); },
  };
  const outline = (g) => { D.tail(g); for (const s of [-1, 1]) { D.wing(g, s); D.horn(g, s); D.frill(g, s); D.foot(g, s); } D.body(g); D.crest(g); D.head(g); };

  // ---------------------------------------------------------------- Maschine
  const W = 21, SP = { x: 830, y: 285, r: 165, pitch: 40, turns: 3.5 }, DRUM = { x: 830, y: 735, r: 150, arms: 3, len: 126, om: 0.9 };
  const spiral = []; for (let i = 0; i <= 700; i++) { const k = i / 700, a = -Math.PI / 2 + k * SP.turns * TAU, r = SP.r - SP.pitch * SP.turns * k; spiral.push([SP.x + r * Math.cos(a), SP.y + r * Math.sin(a)]); }
  const lead = line([[285, 962], [285, 992], [575, 992], [575, SP.y - SP.r], [SP.x, SP.y - SP.r]], 30).map((p) => [p[0], p[1]]);
  const top = 92, spX = [DR.x - 392 * DR.s, DR.x - 161 * DR.s, DR.x + 161 * DR.s, DR.x + 392 * DR.s], spY = [DR.y + 150 * DR.s, DR.y - 32 * DR.s, DR.y - 32 * DR.s, DR.y + 150 * DR.s];
  const P = {
    neck: { L: line([[285, 684], [285, 752]]), w: 18, v: 80 },
    belt1: { L: even(lead.concat(spiral)), w: W, v: 100 },
    drop: { L: line([[830, 310], [830, 592]]), w: 30, v: 0, layer: 1 },
    neck2: { L: line([[830, 878], [830, 940]]), w: 17, v: 72 },
    belt2: { L: line([[830, 934], [830, 992], [1085, 992], [1085, top], [spX[3], top], [spX[3], top + 46]], 30), w: W, v: 100 },
    sp0: { L: line([[spX[0], top], [spX[0], spY[0] + 14]]), w: 15, v: 0 }, sp1: { L: line([[spX[1], top], [spX[1], spY[1] + 14]]), w: 15, v: 0 },
    sp2: { L: line([[spX[2], top], [spX[2], spY[2] + 14]]), w: 15, v: 0 }, sp3: { L: line([[spX[3], top + 44], [spX[3], spY[3] + 14]]), w: 15, v: 0 },
  };
  const BOX = { x0: 128, x1: 442, y0: 750, y1: 872, fy: 966, fx: 12 };
  const boxPath = (g) => { const b = BOX, c = 285; g.moveTo(b.x0 + 16, b.y0); g.lineTo(b.x1 - 16, b.y0); g.quadraticCurveTo(b.x1, b.y0, b.x1, b.y0 + 16); g.lineTo(b.x1, b.y1); g.lineTo(c + b.fx, b.fy); g.lineTo(c - b.fx, b.fy); g.lineTo(b.x0, b.y1); g.lineTo(b.x0, b.y0 + 16); g.quadraticCurveTo(b.x0, b.y0, b.x0 + 16, b.y0); g.closePath(); };
  const PEGS = []; for (let r = 0; r < 5; r++) for (let i = 0; i < (r % 2 ? 9 : 8); i++) PEGS.push([285 + (i - (r % 2 ? 4 : 3.5)) * 34, 782 + r * 25, 5]);
  const PORTAL = { x: 830, y: 310, r: 12 };

  /** Freie Flächen einer Ebene weiß malen. */
  function free(g, layer) {
    g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const k in P) if ((P[k].layer || 0) === layer) { trace(g, P[k].L); g.lineWidth = P[k].w; g.lineCap = 'butt'; g.stroke(); }
    if (layer === 1) { g.beginPath(); g.arc(PORTAL.x, PORTAL.y, 15, 0, TAU); g.arc(830, 592, 17, 0, TAU); g.fill(); return; }
    g.beginPath(); eggPath(g); g.fill(); g.beginPath(); boxPath(g); g.fill(); g.beginPath(); g.arc(DRUM.x, DRUM.y, DRUM.r, 0, TAU); g.fill();
    g.save(); toDragon(g); for (const f of [(z) => D.tail(z), (z) => D.body(z), (z) => D.head(z), (z) => D.crest(z), ...[-1, 1].flatMap((s) => ['wing', 'horn', 'frill', 'foot'].map((n) => (z) => D[n](z, s)))]) { g.beginPath(); f(g); g.fill(); } g.restore();
    g.fillStyle = '#000'; for (const [x, y, r] of PEGS) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  Object.assign(ED, { TAU, line, even, trace, EGG, eggPath, DR, toDragon, D, outline, W, SP, DRUM, P, BOX, boxPath, PEGS, PORTAL, free, spX, spY, top });
})(typeof window !== 'undefined' ? window : globalThis);
