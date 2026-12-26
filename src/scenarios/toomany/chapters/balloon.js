/* Test 4 · THE BALLOON: Korb an vier Seilen unter einem Heißluftballon. Mit jeder Murmel sinkt er; die Seile tragen
 * verschieden viel. Reißt eins, tragen die anderen mehr. Kippt der Korb, schießt der Ballon mit PIP nach oben. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin, cos } = global.EBS.KnockoutMath, BX = 960, W2 = 165, H2 = 105, ROPES = [-150, -52, 52, 150];
  const FORM = [[-W2, -H2], [-W2 + 16, H2], [W2 - 16, H2], [W2, -H2]];
  T.CHAPTERS.push({
    id: 'balloon', title: 'The Balloon', head: 'THE BALLOON', ask: ['HOW MANY MARBLES', 'CAN IT CARRY?'], opts: [5, 20, 60], unit: 'IN THE BASKET', r: 18, hit: 'wicker',
    waves: [1, 2, 5, 10, 15, 20, 25, 30, 35, 40], more: 3, rate: 7, gap: 2.8, pourSec: 1.6, after: 5.4, world: { sub: 8, grav: 1500, fric: 0.3, bounce: 0.2 },
    BX, W2, H2, ROPES, FORM,
    setup(R) {
      const s = R.s; s.cap = ROPES.map(() => 0.86 + 0.34 * R.rng.next()); s.cut = ROPES.map(() => -1); s.wear = ROPES.map(() => 0); s.y = 560; s.vy = 0; s.a = 0; s.va = 0; s.m = 0; s.mx = 0; s.ph = 6.28 * R.rng.next(); s.up = 0; s.uv = 0; s.q = ROPES.map(() => 0);
      s.b = R.w.body(BX, s.y, 0, FORM.slice(1).map((p, i) => ({ ax: FORM[i][0], ay: FORM[i][1], bx: p[0], by: p[1], rad: 9 }))); R.w._place(s.b); R.w.seg(-300, 989, 2220, 989, 9, { bounce: 0.3 }); R.w.seg(610, 906, 611, 906, 74, { bounce: 0.3 });   // CHONK auf der Wiese
    },
    chute(R) { return { x: BX + 56 + 34 * sin(0.7 * R.u + R.s.ph), y: 330 }; },
    drop(R) { const c = this.chute(R); return { x: c.x + 10 * (R.rng.next() - 0.5), y: c.y + 6, vx: 20 * (R.rng.next() - 0.5), vy: 120 }; },
    zone: (R, i) => R.w.y[i] > R.s.b.y - 40 || (R.w.vy[i] < 60 && R.w.y[i] > 380),
    load(R) { let m = 0; for (let k = 0; k < 4; k++) if (R.s.cut[k] < 0) m = Math.max(m, R.s.q[k]); return R.s.left < 3 ? 1.2 : Math.min(0.99, m); },
    info(R) { return `Höhe ${R.s.y.toFixed(0)} Seile ${R.s.q.map((v, i) => (R.s.cut[i] < 0 ? v.toFixed(2) : 'x')).join(' ')}`; },
    snap(R) { R.emit('whoosh', BX, 400); R.emit('avalanche', BX, 900); },
    tick(R) {
      const { s, w } = R, h = 1 / 60, c = cos(s.a), q = sin(s.a); let m = 0, mx = 0;
      for (let i = 0; i < w.x.length; i++) { if (!w.on[i]) continue; const dx = w.x[i] - s.b.x, dy = w.y[i] - s.b.y, lx = dx * c + dy * q, ly = -dx * q + dy * c; if (lx > -W2 && lx < W2 && ly > -H2 - 70 && ly < H2 && w.vy[i] < 380) { m++; mx += lx; } }
      s.m += (m - s.m) * 0.09; s.mx += (mx - s.mx) * 0.09;
      // Last je Seil: Gewicht durch die Zahl der heilen Seile, dazu das Moment aus dem Schwerpunkt
      const live = [0, 1, 2, 3].filter((k) => s.cut[k] < 0), n = live.length; let sx = 0, sxx = 0; for (const k of live) sx += ROPES[k]; sx /= Math.max(1, n); for (const k of live) sxx += (ROPES[k] - sx) ** 2; const cx = s.m > 0.2 ? s.mx / s.m : 0; s.left = n;
      for (const k of live) { const f = s.m / n * (1 + n * (cx - sx) * (ROPES[k] - sx) / Math.max(1, sxx)); s.q[k] = Math.max(0, f) / (11.6 * s.cap[k]); }
      if (R.u > T.CARD) for (const k of live) { s.wear[k] = s.q[k] > 1 ? s.wear[k] + 1 : 0; if (s.wear[k] > 12) { s.cut[k] = R.u; s.wear[k] = 0; for (const j of live) s.wear[j] = -45; R.note('rope', BX + ROPES[k], s.b.y - H2, { rope: k }); R.emit('snap', BX + ROPES[k], s.b.y); break; } }
      const tilt = n >= 4 ? 0 : n === 3 ? sx * 0.0011 : 0, ga = R.broke >= 0 ? (sx > 0 ? -1.25 : 1.25) : -tilt + 0.02 * sin(1.1 * R.u);
      s.va += ((ga - s.a) * (R.broke >= 0 ? 16 : 8) - s.va * 3) * h; s.a += s.va * h;
      const goal = 545 + 6.1 * s.m + 7 * sin(0.9 * R.u); s.vy += ((goal - s.y) * 5 - s.vy * 3) * h; s.y += s.vy * h;
      if (R.broke >= 0 && R.u > R.broke + 0.9) { s.uv += 620 * h; s.up += s.uv * h; }
      s.b.gx = BX + 10 * sin(0.6 * R.u); s.b.gy = Math.max(-1400, s.y - s.up); s.b.ga = s.a;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
