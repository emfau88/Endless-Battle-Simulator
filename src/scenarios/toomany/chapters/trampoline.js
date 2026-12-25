/* Test 2 · THE TRAMPOLINE: Tuch aus 28 weichen Gliedern zwischen zwei Rahmen, Netze links und rechts. Es sackt immer
 * tiefer; reißt, wenn der Zug zu groß wird. Am Anfang springen die Murmeln noch. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin } = global.EBS.KnockoutMath, N = 28, X0 = 560, X1 = 1360, Y = 590, GROUND = 930;
  T.CHAPTERS.push({
    id: 'trampoline', title: 'The Trampoline', head: 'THE TRAMPOLINE', ask: ['HOW MANY MARBLES', 'RIP THE TRAMPOLINE?'], opts: [50, 150, 400], unit: 'ON THE TRAMPOLINE', r: 13, hit: 'cloth',
    waves: [1, 3, 10, 25, 50, 100, 150, 200, 250, 300, 340], more: 20, rate: 40, gap: 2.1, after: 4.4, world: { sub: 10, linkIter: 5, grav: 1500, nd: 0.9, fric: 0.08, bounce: 0.35 },
    X0, X1, Y, N, GROUND,
    setup(R) {
      const w = R.w, id = (R.s.id = []); for (let i = 0; i <= N; i++) id.push(w.node(X0 + (X1 - X0) * i / N, Y, i === 0 || i === N ? 0 : 0.5));
      R.s.L = []; for (let i = 0; i < N; i++) R.s.L.push(w.link(id[i], id[i + 1], { rad: 6, up: true, soft: 1.5e-5, bounce: 0.86 }));
      R.s.net = [w.seg(X0 - 14, Y - 330, X0 - 14, Y - 4, 5, { bounce: 0.1 }), w.seg(X1 + 14, Y - 330, X1 + 14, Y - 4, 5, { bounce: 0.1 })]; w.seg(-300, GROUND + 9, 2220, GROUND + 9, 9, { bounce: 0.35 }); w.seg(960, GROUND - 62, 961, GROUND - 62, 62, { bounce: 0.3 });   // CHONK schläft unter dem Tuch
      R.s.cap = 268000 * (0.94 + 0.12 * R.rng.next()); R.s.ph = 6.28 * R.rng.next(); R.s.cut = -1; for (let i = 0; i < 90; i++) w.step(1 / 60);
    },
    chute(R) { return { x: 960 + 210 * sin(0.62 * R.u + R.s.ph), y: 120 }; },
    drop(R) { const c = this.chute(R); return { x: c.x + 34 * (R.rng.next() - 0.5), y: c.y + 6, vx: 50 * (R.rng.next() - 0.5), vy: 260 }; },
    zone: (R, i) => R.w.y[i] > Y - 30 || R.w.vy[i] < 150,
    load(R) { let m = 0; for (const l of R.s.L) if (l.load > m) m = l.load; const e = R.s.e0 || (R.s.e0 = m); return (m - e) / (R.s.cap - e); },
    info(R) { return 'e0 ' + (R.s.e0 || 0).toFixed(0) + ' Tiefe ' + Math.max(...R.w.ny).toFixed(0); },
    snap(R) { let k = 0, m = 0; R.s.L.forEach((l, i) => { const q = l.load * (0.96 + 0.08 * R.rng.next()); if (q > m && i > 8 && i < N - 9) { m = q; k = i; } }); const w = R.w; R.s.L[k].cut = true; R.s.cut = k; const a = R.s.id[k]; R.note('snap', w.nx[a], w.ny[a]); R.emit('rip', w.nx[a], w.ny[a]); R.emit('avalanche', w.nx[a], 900); w.nd = 0.4; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
