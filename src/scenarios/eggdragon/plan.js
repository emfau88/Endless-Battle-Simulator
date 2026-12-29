/* Egg Into a Dragon · Bauplan (R59): Formen, Rohre und Laufrichtungen im Bild 1920 × 1080.
 * Physik und Bild benutzen dieselben Formen. Für die Physik werden sie hier selbst gerastert (nur +, −, ×, ÷, sqrt und
 * detmath): Node und Chromium kommen auf dieselben Bits, und davon hängt ab, wo jede Murmel am Ende liegt. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = (EBS.EggDragon = EBS.EggDragon || {}), { sin, cos, TAU } = EBS.KnockoutMath, sqrt = Math.sqrt;
  const len = (x, y) => sqrt(x * x + y * y);
  /** Punktfolge mit gleichem Abstand: [x, y, tx, ty]. */
  function even(raw, step = 2) {
    const out = []; let rest = 0;
    for (let i = 1; i < raw.length; i++) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], l = len(bx - ax, by - ay); if (l < 1e-9) continue; let s = rest; for (; s < l; s += step) out.push([ax + (bx - ax) * s / l, ay + (by - ay) * s / l, (bx - ax) / l, (by - ay) / l]); rest = s - l; }
    return out;
  }
  /** Linienzug mit runden Ecken. */
  function line(pts, rad = 26) {
    const raw = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = len(a[0] - b[0], a[1] - b[1]), lc = len(c[0] - b[0], c[1] - b[1]), q = Math.min(rad, la / 2, lc / 2);
      const p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], r = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
      for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; raw.push([u * u * p[0] + 2 * u * t * b[0] + t * t * r[0], u * u * p[1] + 2 * u * t * b[1] + t * t * r[1]]); }
    }
    raw.push(pts[pts.length - 1]); return even(raw);
  }

  // ---------------------------------------------------------------- Ei
  const EGG = { x: 285, y: 372, a: 236, b: 318 };
  const eggPath = (g) => { for (let i = 0; i <= 120; i++) { const t = i / 120 * TAU, s = sin(t), w = 1 + 0.115 * s; g[i ? 'lineTo' : 'moveTo'](EGG.x + EGG.a * cos(t) * w, EGG.y + EGG.b * s); } g.closePath(); };

  // ---------------------------------------------------------------- Drache, eigenes Maß: Mitte 0, oben 0, unten 860
  const FLOOR = 921, DR = { x: 1512, y: 0, s: E.labScale || 0.778 }; DR.y = FLOOR - 860 * DR.s;
  const m2 = (g, s) => ({ M: (x, y) => g.moveTo(s * x, y), C: (a, b, c, d, e, f) => g.bezierCurveTo(s * a, b, s * c, d, s * e, f), L: (x, y) => g.lineTo(s * x, y), Z: () => g.closePath() });
  const D = {
    horn: (g, s) => { const p = m2(g, s); p.M(56, 126); p.C(66, 84, 74, 58, 104, 26); p.C(124, 6, 140, -14, 148, -40); p.C(154, -50, 170, -50, 174, -38); p.C(184, 14, 172, 64, 140, 104); p.L(146, 166); p.Z(); },
    crest: (g) => { g.moveTo(-74, 112); g.lineTo(-50, 50); g.quadraticCurveTo(-41, 62, -29, 67); g.lineTo(-13, 40); g.lineTo(13, 40); g.lineTo(29, 67); g.quadraticCurveTo(41, 62, 50, 50); g.lineTo(74, 112); g.closePath(); },
    frill: (g, s) => { const p = m2(g, s); p.M(156, 190); p.C(204, 184, 246, 214, 266, 262); p.C(244, 262, 236, 272, 232, 294); p.C(212, 286, 196, 294, 184, 314); p.L(150, 320); p.Z(); },
    wing: (g, s) => { const p = m2(g, s); p.M(84, 470); p.C(180, 440, 262, 360, 300, 262); p.C(316, 214, 346, 172, 380, 140); p.C(388, 134, 402, 136, 404, 146); p.C(402, 232, 414, 320, 428, 404); p.C(388, 402, 356, 424, 344, 468); p.C(308, 458, 276, 482, 264, 528); p.C(226, 520, 190, 544, 176, 592); p.L(100, 620); p.Z(); },
    head: (g) => { g.moveTo(0, 92); g.bezierCurveTo(74, 90, 130, 114, 156, 166); g.bezierCurveTo(186, 200, 194, 246, 180, 290); g.bezierCurveTo(166, 344, 116, 378, 0, 380); g.bezierCurveTo(-116, 378, -166, 344, -180, 290); g.bezierCurveTo(-194, 246, -186, 200, -156, 166); g.bezierCurveTo(-130, 114, -74, 90, 0, 92); g.closePath(); },
    body: (g) => { g.moveTo(0, 330); g.bezierCurveTo(70, 330, 104, 372, 116, 428); g.bezierCurveTo(134, 492, 178, 552, 184, 648); g.bezierCurveTo(188, 742, 150, 820, 86, 832); g.lineTo(-86, 832); g.bezierCurveTo(-150, 820, -188, 742, -184, 648); g.bezierCurveTo(-178, 552, -134, 492, -116, 428); g.bezierCurveTo(-104, 372, -70, 330, 0, 330); g.closePath(); },
    foot: (g, s) => { g.moveTo(s * 114 + 88, 806); g.ellipse(s * 114, 806, 88, 48, 0, 0, TAU); g.closePath(); },
    tail: (g) => { g.moveTo(96, 716); g.bezierCurveTo(180, 790, 268, 806, 318, 782); g.bezierCurveTo(344, 768, 352, 742, 350, 712); g.lineTo(308, 716); g.bezierCurveTo(330, 676, 352, 640, 382, 606); g.bezierCurveTo(412, 640, 436, 676, 456, 716); g.lineTo(412, 712); g.bezierCurveTo(414, 790, 374, 846, 300, 858); g.bezierCurveTo(210, 872, 120, 858, 60, 830); g.closePath(); },
  };
  /** Körperteile von hinten nach vorn. */
  const PARTS = [['wing', -1], ['wing', 1], ['tail', 0], ['horn', -1], ['horn', 1], ['frill', -1], ['frill', 1], ['crest', 0], ['body', 0], ['foot', -1], ['foot', 1], ['head', 0]];

  // ---------------------------------------------------------------- Maschine
  const W = 21, TOP = 92, SP = { x: 830, y: 285, r: 165, pitch: 40, turns: 3.5 }, DRUM = { x: 830, y: 735, r: 150, arms: 3, len: 126, om: 0.5, hub: 24 }, DROP = { x: 830, y0: 310, y1: 596, w: 30 };
  const BOX = { x0: 128, x1: 442, y0: 750, y1: 872, fy: 966, fx: 12 }, PEGS = [];
  for (let r = 0; r < 5; r++) for (let i = 0; i < (r % 2 ? 9 : 8); i++) PEGS.push([285 + (i - (r % 2 ? 4 : 3.5)) * 34, 782 + r * 25, 5]);
  const boxPath = (g) => { const b = BOX, c = 285; g.moveTo(b.x0 + 16, b.y0); g.lineTo(b.x1 - 16, b.y0); g.quadraticCurveTo(b.x1, b.y0, b.x1, b.y0 + 16); g.lineTo(b.x1, b.y1); g.lineTo(c + b.fx, b.fy); g.lineTo(c - b.fx, b.fy); g.lineTo(b.x0, b.y1); g.lineTo(b.x0, b.y0 + 16); g.quadraticCurveTo(b.x0, b.y0, b.x0 + 16, b.y0); g.closePath(); };
  const spiral = []; for (let i = 0; i <= 700; i++) { const k = i / 700, a = -TAU / 4 + k * SP.turns * TAU, r = SP.r - SP.pitch * SP.turns * k; spiral.push([SP.x + r * cos(a), SP.y + r * sin(a)]); }
  const lead = line([[285, 962], [285, 992], [575, 992], [575, SP.y - SP.r], [SP.x, SP.y - SP.r]], 30).map((p) => [p[0], p[1]]);
  /** Einfüllstellen: Flügel, Horn, Kamm, Horn, Flügel und Schwanzspitze; XR: Rohr außen herum zum Schwanz. */
  const spX = [-392, -161, 0, 161, 392, 382].map((x) => DR.x + x * DR.s), spY = [150, -32, 48, -32, 150, 624].map((y) => DR.y + y * DR.s), XR = DR.x + 471 * DR.s;
  /** Rohre: L Mittellinie, w Innenweite, v Tempo (0: freier Fall). Reihenfolge = Nummer im Löser. */
  const PIPES = { neck: { L: line([[285, 684], [285, 752]]), w: 18, v: 47 }, belt1: { L: even(lead.concat(spiral)), w: W, v: 84 }, neck2: { L: line([[830, 878], [830, 940]]), w: 17, v: 51 }, belt2: { L: line([[830, 934], [830, 992], [1085, 992], [1085, TOP], [XR, TOP], [XR, TOP + 46]], 30), w: W, v: 84 } };
  for (let i = 0; i < 5; i++) PIPES['sp' + i] = { L: line([[spX[i], TOP], [spX[i], spY[i] + 14]]), w: 15, v: 0 };
  PIPES.sp5 = { L: line([[XR, TOP + 44], [XR, spY[5] - 118], [spX[5], spY[5] - 48], [spX[5], spY[5] + 14]], 22), w: 15, v: 0 };
  const NAMES = Object.keys(PIPES);
  /** Fassung für die goldene Murmel (das Herz): Aussparung in der Brust, bleibt bis zum Schluss sichtbar leer. */
  const HEART = { x: DR.x, y: DR.y + 560 * DR.s, r: 19 };
  /** Wollknäuel: Weg durch den Nagelkasten und das Rohr bis zu der Stelle, an der es stecken bleibt. */
  const PLUG = { r: 9.6, x: 575, y: 560, inBox: line([[183, 724], [183, 782], [200, 807], [217, 832], [234, 857], [251, 882], [285, 930], [285, 962]], 8), hatch: 183 };

  // ---------------------------------------------------------------- Rastern
  /** Nimmt Zeichenbefehle wie ein Canvas entgegen und sammelt Vielecke. */
  class Flat {
    constructor(sx = 1, dx = 0, dy = 0) { this.k = sx; this.dx = dx; this.dy = dy; this.polys = []; }
    put(x, y) { this.cur.push([x * this.k + this.dx, y * this.k + this.dy]); this.x = x; this.y = y; }
    moveTo(x, y) { this.cur = []; this.polys.push(this.cur); this.put(x, y); }
    lineTo(x, y) { this.put(x, y); }
    quadraticCurveTo(a, b, x, y) { const x0 = this.x, y0 = this.y; for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; this.put(u * u * x0 + 2 * u * t * a + t * t * x, u * u * y0 + 2 * u * t * b + t * t * y); } }
    bezierCurveTo(a, b, c, d, x, y) { const x0 = this.x, y0 = this.y; for (let i = 1; i <= 28; i++) { const t = i / 28, u = 1 - t; this.put(u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y); } }
    ellipse(x, y, a, b) { for (let i = 1; i <= 64; i++) this.put(x + a * cos(i / 64 * TAU), y + b * sin(i / 64 * TAU)); }
    closePath() {}
  }
  const K = 2, GW = 1920 * K, GH = 1080 * K;
  function fill(m, poly, v = 1, K = 2, GW = 1920 * K, GH = 1080 * K) {   // Zeilenweise, gerade-ungerade; Messpunkt ist die Mitte der Zelle
    let y0 = 1e9, y1 = -1e9; for (const p of poly) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (let j = Math.max(0, Math.floor(y0 * K)); j <= Math.min(GH - 1, Math.ceil(y1 * K)); j++) { const y = (j + 0.5) / K, X = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((a[1] <= y) !== (b[1] <= y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] * K - 0.5)); x <= Math.min(GW - 1, X[i + 1] * K - 0.5); x++) m[j * GW + x] = v; }
  }
  const disc = (m, x, y, r, v) => { for (let j = Math.floor((y - r) * K); j <= (y + r) * K; j++) for (let i = Math.floor((x - r) * K); i <= (x + r) * K; i++) { const dx = (i + 0.5) / K - x, dy = (j + 0.5) / K - y; if (dx * dx + dy * dy <= r * r && i >= 0 && j >= 0 && i < GW && j < GH) m[j * GW + i] = v; } };
  /** Abstand jeder freien Zelle zur nächsten Wand in Bildpunkten. */
  function distance(m, GW, GH) {
    const F = new Float32Array(GW * GH), INF = 1e9; for (let i = 0; i < F.length; i++) F[i] = m[i] ? INF : 0;
    const v = new Int32Array(Math.max(GW, GH)), z = new Float64Array(Math.max(GW, GH) + 1), a = new Float64Array(Math.max(GW, GH));
    const pass = (n, at, st) => { for (let q = 0; q < n; q++) a[q] = F[at + q * st]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = ((a[q] + q * q) - (a[p] + p * p)) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; F[at + q * st] = (q - v[k]) * (q - v[k]) + a[v[k]]; } };
    for (let x = 0; x < GW; x++) pass(GH, x, GW); for (let y = 0; y < GH; y++) pass(GW, y * GW, 1); for (let i = 0; i < F.length; i++) F[i] = sqrt(F[i]) / K - 0.25;
    return F;
  }
  let memo = null;
  /** Abstandsfeld der freien Flächen (Bildpunkte bis zur Wand) und Karte der Rohre. Einmal je Seite gerechnet. */
  function field() {
    if (memo) return memo; const m = new Uint8Array(GW * GH), draw = (f, k, dx, dy) => { const q = new Flat(k, dx, dy); f(q); for (const p of q.polys) if (p.length > 2) fill(m, p); };
    draw(eggPath); draw(boxPath); disc(m, DRUM.x, DRUM.y, DRUM.r, 1); for (const [n, s] of PARTS) draw((q) => D[n](q, s), DR.s, DR.x, DR.y); for (const n of NAMES) for (const p of PIPES[n].L) disc(m, p[0], p[1], PIPES[n].w / 2, 1); for (const [x, y, r] of PEGS) disc(m, x, y, r, 0); disc(m, HEART.x, HEART.y, HEART.r, 0);
    const F = distance(m, GW, GH);
    // Rohrkarte: je Bildpunkt der nächste Punkt der Mittellinie; Hälse und Einfüllrohre haben Vorrang
    const zone = new Uint16Array(1920 * 1080), near = new Float32Array(1920 * 1080).fill(1e9), tx = [0], ty = [0], pid = [-1];
    NAMES.forEach((n, id) => { const p = PIPES[n], own = !n.startsWith('belt'), r = p.w / 2 + 1; for (const [x, y, ax, ay] of p.L) { tx.push(ax); ty.push(ay); pid.push(id); const q = tx.length - 1; for (let j = Math.ceil(y - r); j <= y + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) { const d = (i - x) * (i - x) + (j - y) * (j - y), o = j * 1920 + i; if (d > r * r || (own ? near[o] < 0 && d >= near[o] + 1e6 : d >= near[o])) continue; near[o] = own ? d - 1e6 : d; zone[o] = q; } } });
    memo = { F, zone, tx: Float64Array.from(tx), ty: Float64Array.from(ty), pid: Int8Array.from(pid) }; return memo;
  }
  let parts = null;
  /** Körperteil je Bildpunkt (Nummer in PARTS + 1, 0 = keiner); das vorderste gewinnt. */
  function partMap() { if (!parts) { parts = new Uint8Array(1920 * 1080); PARTS.forEach(([n, s], i) => { const q = new Flat(DR.s, DR.x, DR.y); D[n](q, s); for (const p of q.polys) if (p.length > 2) fill(parts, p, i + 1, 1); }); } return parts; }
  /** Körperteil einer Murmel; am Rand entscheidet der nächste Bildpunkt innerhalb von 4. */
  function partAt(x, y) { const m = partMap(), X = Math.round(x), Y = Math.round(y); if (m[Y * 1920 + X]) return m[Y * 1920 + X]; for (let r = 1; r < 5; r++) for (const [a, b] of [[0, r], [r, 0], [-r, 0], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) { const v = m[(Y + b) * 1920 + X + a]; if (v) return v; } return 0; }
  const partPixel = (x, y) => partMap()[y * 1920 + x];
  Object.assign(E, { partAt, partPixel, Flat, fill, distance, line, TAU, EGG, eggPath, DR, FLOOR, D, PARTS, W, TOP, SP, DRUM, DROP, BOX, boxPath, PEGS, PIPES, NAMES, HEART, PLUG, spX, spY, XR, field, K, GW, GH });
})(typeof window !== 'undefined' ? window : globalThis);
