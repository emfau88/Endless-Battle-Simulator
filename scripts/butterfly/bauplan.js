/* Caterpillar Into a Butterfly · Bauplan (Vorschau, R60): Formen, Rohre, Laufrichtungen im Bild 1920 × 1080.
 * Physik (Node) und Bild (Chromium) benutzen dieselben Formen. Freie Flächen sind alles, worin Murmeln laufen. */
(function (global) {
  'use strict';
  const BF = (global.BF = global.BF || {}), TAU = Math.PI * 2, { sin, cos, sqrt, hypot } = Math;
  function even(raw, step = 2) {
    const out = []; let rest = 0;
    for (let i = 1; i < raw.length; i++) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], l = hypot(bx - ax, by - ay); if (l < 1e-9) continue; let s = rest; for (; s < l; s += step) out.push([ax + (bx - ax) * s / l, ay + (by - ay) * s / l, (bx - ax) / l, (by - ay) / l]); rest = s - l; }
    return out;
  }
  /** Linienzug mit runden Ecken, alle 2 px ein Punkt [x, y, tx, ty]. */
  function line(pts, rad = 28) {
    const raw = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = hypot(a[0] - b[0], a[1] - b[1]), lc = hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(rad, la / 2, lc / 2);
      const p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], r = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
      for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; raw.push([u * u * p[0] + 2 * u * t * b[0] + t * t * r[0], u * u * p[1] + 2 * u * t * b[1] + t * t * r[1]]); }
    }
    raw.push(pts[pts.length - 1]); return even(raw);
  }

  // ---------------------------------------------------------------- Raupe: sechs Kugeln, unten durch Tangenten verbunden, damit alles zum Abfluss rollt
  const CAT = [[104, 236, 82], [186, 344, 102], [318, 418, 112], [456, 398, 110], [566, 312, 106], [612, 186, 134]].map((c) => c.map((v) => v * 1.045)), HEADC = CAT[5];
  const catParts = CAT.map(([x, y, r]) => (g) => { g.moveTo(x + r, y); g.ellipse(x, y, r, r, 0, 0, TAU); g.closePath(); });
  const belly = []; for (let i = 0; i < 5; i++) { const [ax, ay, ar] = CAT[i], [bx, by, br] = CAT[i + 1], d = hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, s = (ar - br) / d, c = sqrt(1 - s * s), nx = ux * s - uy * c, ny = uy * s + ux * c; belly.push((g) => { g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx + nx * br, by + ny * br); g.lineTo(ax + nx * ar, ay + ny * ar); g.closePath(); }); }

  // ---------------------------------------------------------------- Puppe
  const PUP = { x: 932, y0: 166, y1: 640, w: 110 };
  const pupPath = (g) => { const { x, y0, y1, w } = PUP; g.moveTo(x - 24, y0); g.lineTo(x + 24, y0); g.bezierCurveTo(x + 62, y0 + 16, x + w, y0 + 78, x + w, y0 + 176); g.bezierCurveTo(x + w, y0 + 290, x + 46, y0 + 380, x + 13, y1); g.lineTo(x - 13, y1); g.bezierCurveTo(x - 46, y0 + 380, x - w, y0 + 290, x - w, y0 + 176); g.bezierCurveTo(x - w, y0 + 78, x - 62, y0 + 16, x - 24, y0); g.closePath(); };

  // ---------------------------------------------------------------- Schmetterling, eigenes Maß: Mitte 0
  const FLY = { x: 1508, y: 130, s: 0.754 };
  const m2 = (g, s) => ({ M: (x, y) => g.moveTo(s * x, y), C: (a, b, c, d, e, f) => g.bezierCurveTo(s * a, b, s * c, d, s * e, f), L: (x, y) => g.lineTo(s * x, y), Z: () => g.closePath() });
  const F = {
    fore: (g, s) => { const p = m2(g, s); p.M(20, 452); p.C(92, 390, 214, 250, 318, 176); p.C(352, 154, 384, 164, 390, 200); p.C(400, 268, 392, 350, 366, 428); p.C(344, 498, 296, 548, 226, 560); p.C(140, 574, 66, 566, 20, 556); p.Z(); },
    hind: (g, s) => { const p = m2(g, s); p.M(18, 520); p.C(120, 508, 250, 500, 296, 560); p.C(332, 618, 312, 722, 262, 790); p.C(228, 836, 176, 850, 140, 812); p.C(92, 760, 44, 690, 18, 640); p.Z(); },
    body: (g) => { g.moveTo(0, 380); g.bezierCurveTo(30, 380, 46, 420, 46, 480); g.bezierCurveTo(46, 600, 32, 720, 8, 782); g.lineTo(-8, 782); g.bezierCurveTo(-32, 720, -46, 600, -46, 480); g.bezierCurveTo(-46, 420, -30, 380, 0, 380); g.closePath(); },
    head: (g) => { g.moveTo(84, 334); g.ellipse(0, 334, 84, 76, 0, 0, TAU); g.closePath(); },
  };
  const PARTS = [['hind', -1], ['hind', 1], ['fore', -1], ['fore', 1], ['body', 0], ['head', 0]];

  // ---------------------------------------------------------------- Maschine
  const W = 23, TOP = 70, SHELL = { x: 360, y: 818, r: 158, pitch: 38, turns: 3.45 }, MILL = { x: 932, y: 812, r: 124, arms: 5, len: 98, om: 0.55, hub: 20 }, RISE = 797, RISE2 = 1092;
  const spiral = [[SHELL.x, SHELL.y - 8]]; for (let i = 0; i <= 700; i++) { const k = i / 700, a = -TAU / 4 - (1 - k) * SHELL.turns * TAU, r = SHELL.r - SHELL.pitch * SHELL.turns * (1 - k); spiral.push([SHELL.x + r * cos(a), SHELL.y + r * sin(a)]); }
  const lift = line([[SHELL.x, SHELL.y - SHELL.r], [RISE, SHELL.y - SHELL.r], [RISE, TOP], [PUP.x, TOP], [PUP.x, PUP.y0 + 6]], 32).map((p) => [p[0], p[1]]);
  const spX = [-352, -196, 0, 196, 352].map((x) => FLY.x + x * FLY.s), spY = [172, 268, 262, 268, 172].map((y) => FLY.y + y * FLY.s), OUT = CAT[2][0], outY = CAT[2][1] + CAT[2][2];
  /** Rohre: L Mittellinie, w Innenweite, v Tempo (0: freier Fall). layer 1 liegt davor (Fallrohr in das Schneckenhaus). */
  const P = {
    neck: { L: line([[OUT, outY - 10], [OUT, outY + 34]]), w: 19, v: 46 },
    drop: { L: line([[OUT, outY + 30], [OUT, 640], [SHELL.x, 690], [SHELL.x, SHELL.y]], 40), w: 27, v: 150, layer: 1 },
    belt1: { L: even(spiral.concat(lift.slice(1))), w: W, v: 100 },
    neck2: { L: line([[PUP.x, PUP.y1 - 8], [PUP.x, 700]]), w: 19, v: 50 },
    neck3: { L: line([[MILL.x, MILL.y + MILL.r - 8], [MILL.x, 962]]), w: 21, v: 62 },
    belt2: { L: line([[MILL.x, 952], [MILL.x, 994], [RISE2, 994], [RISE2, TOP], [spX[4], TOP], [spX[4], TOP + 40]], 32), w: W, v: 100 },
  };
  for (let i = 0; i < 5; i++) P['sp' + i] = { L: line([[spX[i], TOP + (i === 4 ? 36 : 0)], [spX[i], spY[i] + 14]]), w: 17, v: 0 };
  const NAMES = Object.keys(P);

  // ---------------------------------------------------------------- Rastern (Node, für die Physik)
  class Flat {
    constructor(k = 1, dx = 0, dy = 0) { this.k = k; this.dx = dx; this.dy = dy; this.polys = []; }
    put(x, y) { this.cur.push([x * this.k + this.dx, y * this.k + this.dy]); this.x = x; this.y = y; }
    moveTo(x, y) { this.cur = []; this.polys.push(this.cur); this.put(x, y); }
    lineTo(x, y) { this.put(x, y); }
    bezierCurveTo(a, b, c, d, x, y) { const x0 = this.x, y0 = this.y; for (let i = 1; i <= 28; i++) { const t = i / 28, u = 1 - t; this.put(u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y); } }
    ellipse(x, y, a, b) { for (let i = 1; i <= 90; i++) this.put(x + a * cos(i / 90 * TAU), y + b * sin(i / 90 * TAU)); }
    closePath() {}
  }
  const K = 2, GW = 1920 * K, GH = 1080 * K;
  function fill(m, poly, v = 1) {
    let y0 = 1e9, y1 = -1e9; for (const p of poly) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.max(0, Math.floor(y0 * K)); j <= Math.min(GH - 1, Math.ceil(y1 * K)); j++) { const y = (j + 0.5) / K, X = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((a[1] <= y) !== (b[1] <= y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] * K - 0.5)); x <= Math.min(GW - 1, X[i + 1] * K - 0.5); x++) m[j * GW + x] = v; }
  }
  const disc = (m, x, y, r) => { for (let j = Math.max(0, Math.floor((y - r) * K)); j <= (y + r) * K; j++) for (let i = Math.max(0, Math.floor((x - r) * K)); i <= (x + r) * K; i++) if (((i + 0.5) / K - x) ** 2 + ((j + 0.5) / K - y) ** 2 <= r * r) m[j * GW + i] = 1; };
  const draw = (m, f, k = 1, dx = 0, dy = 0) => { const q = new Flat(k, dx, dy); f(q); for (const p of q.polys) if (p.length > 2) fill(m, p); };
  const flyInto = (m) => { for (const [n, s] of PARTS) draw(m, (q) => F[n](q, s), FLY.s, FLY.x, FLY.y); }, catInto = (m) => { for (const f of [...catParts, ...belly]) draw(m, f); };
  /** Freie Flächen einer Ebene als Bytes. */
  function mask(layer) {
    const m = new Uint8Array(GW * GH); for (const n of NAMES) if ((P[n].layer || 0) === layer) for (const p of P[n].L) disc(m, p[0], p[1], P[n].w / 2);
    if (layer) { disc(m, SHELL.x, SHELL.y, 14); disc(m, OUT, outY + 34, 14); return m; }
    catInto(m); draw(m, pupPath); disc(m, MILL.x, MILL.y, MILL.r); disc(m, SHELL.x, SHELL.y, 21); flyInto(m); return m;
  }
  const area = (f) => { const m = new Uint8Array(GW * GH); f(m); let n = 0; for (const v of m) n += v; return n / K / K; };
  Object.assign(BF, { TAU, line, CAT, HEADC, catParts, belly, PUP, pupPath, FLY, F, PARTS, W, TOP, SHELL, MILL, RISE, RISE2, P, NAMES, spX, spY, OUT, outY, K, GW, GH, mask, area, flyInto, catInto, draw });
})(typeof window !== 'undefined' ? window : globalThis);
