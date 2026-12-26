/* Test 3 · THE BOAT: Holzboot im Hafen. Tiefgang nach Last, Schräglage nach Schwerpunkt, dazu leichte Dünung. Läuft Wasser
 * über den Rand, sinkt es. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin, cos } = global.EBS.KnockoutMath, SEA = 720, BX = 960;
  /** Rumpf in eigener Lage: Bug rechts. */
  const HULL = [[-300, -96], [-236, 62], [228, 62], [330, -112]], RIM = [[-300, -96], [330, -112]];
  const swell = (u) => 5 * sin(1.7 * u) + 3 * sin(2.9 * u + 1);
  T.CHAPTERS.push({
    id: 'boat', title: 'The Boat', head: 'THE BOAT', ask: ['HOW MANY MARBLES', 'SINK THE BOAT?'], opts: [100, 300, 1000], unit: 'IN THE BOAT', r: 15, hit: 'wood',
    waves: [1, 3, 10, 20, 35, 50, 65, 80, 90, 100], more: 8, rate: 14, gap: 2.4, after: 5.2, world: { sub: 8, grav: 1500, fric: 0.25, bounce: 0.25 },
    SEA, HULL, RIM, swell,
    setup(R) {
      const s = R.s; s.k = 0.94 + 0.12 * R.rng.next(); s.ph = 6.28 * R.rng.next(); s.y = 640; s.vy = 0; s.a = 0; s.va = 0; s.flood = 0; s.m = 0; s.mx = 0;
      s.b = R.w.body(BX, s.y, 0, HULL.slice(1).map((p, i) => ({ ax: HULL[i][0], ay: HULL[i][1], bx: p[0], by: p[1], rad: 8 }))); R.w._place(s.b); R.w.y1 = 1300;
    },
    chute(R) { return { x: BX + 10 + 120 * sin(0.5 * R.u + R.s.ph) + 40 * sin(1.3 * R.u), y: 120 }; },
    drop(R) { const c = this.chute(R); return { x: c.x + 20 * (R.rng.next() - 0.5), y: c.y + 6, vx: 30 * (R.rng.next() - 0.5), vy: 240 }; },
    zone: (R, i) => (R.w.y[i] > R.s.y - 150 && R.w.y[i] < SEA + 20) || R.w.vy[i] < 130,
    /** Abstand Rand – Wasser an der niedrigsten Stelle. */
    free(R) { const { s } = R, c = cos(s.b.a), q = sin(s.b.a); let f = 1e9; for (const [x, y] of RIM) f = Math.min(f, SEA + 0.6 * swell(R.u) - (s.b.y + x * q + y * c)); return f; },
    load(R) { const f = this.free(R), e = R.s.f0 || (R.s.f0 = 170); return 1 - f / e; },
    info(R) { return `Rand ${this.free(R).toFixed(0)} Lage ${(R.s.a * 57.3).toFixed(1)}°`; },
    snap(R) { R.note('swamp', BX + 300, SEA); R.emit('gulp', BX, SEA); R.emit('bigsplash', BX, SEA); },
    tick(R) {
      const { s, w } = R, h = 1 / 60, c = cos(s.a), q = sin(s.a); let m = 0, mx = 0;
      for (let i = 0; i < w.x.length; i++) {
        if (!w.on[i]) continue; const dx = w.x[i] - s.b.x, dy = w.y[i] - s.b.y, lx = dx * c + dy * q, ly = -dx * q + dy * c, inside = lx > -300 && lx < 330 && ly > -170 && ly < 62;
        if (inside && w.vy[i] < 240) { m++; mx += lx; }
        if (w.y[i] > SEA + 6 && (!inside || s.flood > 0.35)) { if (w.tag[i] < 2) { w.tag[i] = 2; if (R.sim.notes.length < 260) R.note('splash', w.x[i], SEA); if (R.steps % 4 === 0) R.emit('splash', w.x[i], SEA, 0.5); } w.vy[i] -= 1150 * h; w.vy[i] *= 0.955; w.vx[i] *= 0.95; }   // im Wasser: sinkt langsam
      }
      s.m += (m - s.m) * 0.08; s.mx += (mx - s.mx) * 0.08; if (R.broke >= 0) s.flood = Math.min(1, s.flood + h / 3.3);
      const load = s.m / (68 * s.k), sink = s.flood * s.flood * 520, goal = 640 + 104 * load + sink, ga = 0.0000505 / s.k * s.mx * (1 - 0.2 * load) + (R.broke >= 0 ? 0.42 * s.flood * (s.side || (s.side = s.a >= 0 ? 1 : -1)) : 0);
      s.vy += ((goal - s.y) * 9 - s.vy * 3.4) * h; s.y += s.vy * h; s.va += ((ga - s.a) * 7 - s.va * 2.4) * h; s.a += s.va * h;
      s.b.gy = s.y + swell(R.u) * (1 - s.flood); s.b.ga = s.a + 0.012 * sin(1.3 * R.u + 0.6);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
