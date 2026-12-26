/* Test 1 · THE BRIDGE: Hängebrücke über der Schlucht. Deck aus 24 Bohlen an einem Seil; reißt an der Stelle mit dem größten Zug. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin } = global.EBS.KnockoutMath, N = 24, X0 = 430, X1 = 1490, Y = 610;
  T.CHAPTERS.push({
    id: 'bridge', title: 'The Bridge', head: 'THE BRIDGE', ask: ['HOW MANY MARBLES', 'BREAK THE BRIDGE?'], opts: [50, 200, 800], unit: 'ON THE BRIDGE', r: 14, hit: 'wood',
    waves: [1, 5, 10, 25, 50, 75, 100, 125, 150, 170], more: 12, rate: 26, gap: 2.1, after: 4.4, world: { sub: 10, linkIter: 6, grav: 1500, nd: 1.6, fric: 0.12 },
    X0, X1, Y, N,
    setup(R) {
      const w = R.w, id = (R.s.id = []); for (let i = 0; i <= N; i++) id.push(w.node(X0 + (X1 - X0) * i / N, Y + 34 * sin(Math.PI * i / N), i === 0 || i === N ? 0 : 0.22));
      R.s.L = []; for (let i = 0; i < N; i++) R.s.L.push(w.link(id[i], id[i + 1], { rad: 9, up: true, soft: 3.2e-6 }));
      w.seg(-300, Y, X0 - 6, Y, 9); w.seg(X1 + 6, Y, 2220, Y, 9); w.seg(X0 - 6, Y, X0 - 40, 1500, 9); w.seg(X1 + 6, Y, X1 + 40, 1500, 9);
      R.s.cap = 505000 * (0.94 + 0.12 * R.rng.next()); R.s.ph = 6.28 * R.rng.next(); R.s.cut = -1; for (let i = 0; i < 90; i++) w.step(1 / 60);   // Brücke hängt schon ruhig
    },
    chute(R) { return { x: 960 + 190 * sin(0.55 * R.u + R.s.ph), y: 120 }; },
    drop(R) { const c = this.chute(R); return { x: c.x + 26 * (R.rng.next() - 0.5), y: c.y + 6, vx: 60 * (R.rng.next() - 0.5), vy: 260 }; },
    zone: (R, i) => R.w.y[i] > Y - 60 || R.w.vy[i] < 150,
    load(R) { let m = 0; for (const l of R.s.L) if (l.load > m) m = l.load; const e = R.s.e0 || (R.s.e0 = m); return (m - e) / (R.s.cap - e); },
    snap(R) { let k = 0, m = 0; R.s.L.forEach((l, i) => { const q = l.load * (0.97 + 0.06 * R.rng.next()); if (q > m && i > 5 && i < N - 6) { m = q; k = i; } }); R.s.L[k].cut = true; R.s.cut = k; const w = R.w, a = R.s.id[k]; R.note('snap', w.nx[a], w.ny[a]); R.emit('snap', w.nx[a], w.ny[a]); R.emit('avalanche', w.nx[a], 900); w.nd = 0.5; },
    tick(R) { if (R.broke >= 0) { const w = R.w; for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.tag[i] < 2 && w.y[i] > 1010) { w.tag[i] = 2; if (R.sim.notes.length < 200 && i % 3 === 0) { R.note('splash', w.x[i], 1030); } if (R.steps % 5 === 0) R.emit('splash', w.x[i], 1000, 0.5); } } },
  });
})(typeof window !== 'undefined' ? window : globalThis);
