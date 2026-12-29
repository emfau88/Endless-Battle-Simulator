/* 1 Marble Is Missing · Bauplan (R60): Hochformat zum Langvideo „Egg Into a Dragon“. Derselbe Glasdrache an derselben Stelle,
 * darüber ein Ei mit fünf Glasrohren. Maß wie im Langvideo, nur liegt das Fenster im Hochformat: x 1120 … 1904, y −320 … 940.
 * Gerastert wird selbst (nur +, −, ×, ÷, sqrt und detmath), damit Node und Chromium dieselben Bits rechnen. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, O = (EBS.OneMissing = EBS.OneMissing || {}), { sin, cos, TAU } = EBS.KnockoutMath, { DR, D, PARTS, HEART, Flat, fill, distance, line } = E, sqrt = Math.sqrt;
  const X0 = 1120, Y0 = -320, W = 784, H = 1260, K = 2, GW = W * K, GH = H * K;
  /** Ei über dem Drachen. */
  const EGG = { x: DR.x, y: -86, a: 148, b: 196 };
  const eggAt = (t) => { const s = sin(t); return [EGG.x + EGG.a * cos(t) * (1 + 0.115 * s), EGG.y + EGG.b * s]; };
  const eggPath = (g) => { for (let i = 0; i <= 120; i++) { const [x, y] = eggAt(i / 120 * TAU); g[i ? 'lineTo' : 'moveTo'](x, y); } g.closePath(); };
  /** Fünf Rohre von links nach rechts: Flügel, Horn, Kamm, Horn, Flügel. t: Stelle am Ei, w: Innenweite, v: Tempo. */
  const dx = [-392, -161, 0, 161, 392].map((x) => x * DR.s), dy = [150, -32, 48, -32, 150].map((y) => DR.y + y * DR.s), T0 = [0.345, 0.287, 0.25, 0.213, 0.155], WIDE = [22, 15, 16, 15, 22], TEMPO = [480, 230, 110, 230, 480];
  const PIPES = dx.map((x, k) => {
    const [hx, hy] = eggAt(T0[k] * TAU), [ax, ay] = eggAt((T0[k] - 0.004) * TAU), [bx, by] = eggAt((T0[k] + 0.004) * TAU), l = sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), nx = (by - ay) / l, ny = -(bx - ax) / l, s = ny < 0 ? -1 : 1, X = DR.x + x, far = k % 4 === 0;
    const pts = k === 2 ? [[hx, hy - 3], [X, dy[k] + 12]] : [[hx - nx * s * 3, hy - ny * s * 3], [hx + nx * s * (far ? 26 : 18), hy + ny * s * (far ? 26 : 18)], [X, dy[k] - (far ? 172 : 60)], [X, dy[k] + 14]];
    return { L: line(pts, far ? 44 : 20), w: WIDE[k], v: TEMPO[k], x: X, y: dy[k], hole: [hx, hy], n: [nx * s, ny * s] };
  });
  /** Klappe am Rohranfang: Strecke quer über das Loch, [x0, y0, x1, y1]. */
  const LIDS = PIPES.map(({ hole: [x, y], n: [nx, ny], w }) => { const h = w / 2 + 3; return [x - ny * h, y + nx * h, x + ny * h, y - nx * h]; });

  let memo = null;
  /** Abstandsfeld und Karte der Rohre: zone 0 = kein Rohr, sonst Nummer des nächsten Punkts der Mittellinie. */
  function field() {
    if (memo) return memo; const m = new Uint8Array(GW * GH), draw = (f, k, a, b) => { const q = new Flat(k, a - X0, b - Y0); f(q); for (const p of q.polys) if (p.length > 2) fill(m, p, 1, K, GW, GH); };
    const disc = (x, y, r, v) => { x -= X0; y -= Y0; for (let j = Math.max(0, Math.floor((y - r) * K)); j <= Math.min(GH - 1, (y + r) * K); j++) for (let i = Math.max(0, Math.floor((x - r) * K)); i <= Math.min(GW - 1, (x + r) * K); i++) { const a = (i + 0.5) / K - x, b = (j + 0.5) / K - y; if (a * a + b * b <= r * r) m[j * GW + i] = v; } };
    draw(eggPath, 1, 0, 0); for (const [n, s] of PARTS) draw((q) => D[n](q, s), DR.s, DR.x, DR.y); for (const p of PIPES) for (const [x, y] of p.L) disc(x, y, p.w / 2, 1); disc(HEART.x, HEART.y, HEART.r, 0);
    const F = distance(m, GW, GH), zone = new Uint16Array(W * H), near = new Float32Array(W * H).fill(1e9), tx = [0], ty = [0], pid = [-1], at = [0];
    PIPES.forEach((p, id) => { const r = p.w / 2 + 1; p.L.forEach(([x, y, ax, ay], i) => { tx.push(ax); ty.push(ay); pid.push(id); at.push(i); const q = tx.length - 1; for (let j = Math.ceil(y - Y0 - r); j <= y - Y0 + r; j++) for (let c = Math.ceil(x - X0 - r); c <= x - X0 + r; c++) { const d = (c + X0 - x) * (c + X0 - x) + (j + Y0 - y) * (j + Y0 - y), o = j * W + c; if (d <= r * r && d < near[o]) { near[o] = d; zone[o] = q; } } }); });
    memo = { F, zone, tx: Float64Array.from(tx), ty: Float64Array.from(ty), pid: Int8Array.from(pid), at: Int32Array.from(at) }; return memo;
  }
  Object.assign(O, { X0, Y0, W, H, K, GW, GH, EGG, eggAt, eggPath, PIPES, LIDS, field });
})(typeof window !== 'undefined' ? window : globalThis);
