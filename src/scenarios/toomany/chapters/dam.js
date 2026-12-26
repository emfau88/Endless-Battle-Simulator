/* Test 5 · THE DAM: Staumauer aus 13 Balken, jeder hängt an einer Strebe. Die Murmeln drücken wie Wasser; reißt eine
 * Strebe, tragen die Nachbarn mehr, dann bricht alles. Unten im Tal schläft CHONK auf einer Luftmatratze. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin } = global.EBS.KnockoutMath, N = 13, DX = 900, TOP = 330, BOT = 890;
  T.CHAPTERS.push({
    id: 'dam', title: 'The Dam', head: 'THE DAM', ask: ['HOW MANY MARBLES', 'BREAK THE DAM?'], opts: [1000, 3000, 10000], unit: 'BEHIND THE DAM', r: 10, hit: 'wood', drip: 4, hud: { x: 950, chips: 1400, add: [1130, 330], say: [1290, 455] },
    waves: [1, 10, 50, 100, 250, 400, 550, 700, 850, 950, 1050, 1120], more: 30, rate: 110, gap: 1.8, pourSec: 1.8, after: 6.2, world: { sub: 6, linkIter: 5, grav: 1500, nd: 2.5, drag: 0.03, x0: -120, x1: 2060, y0: -200, y1: 1200 },
    DX, TOP, BOT, N,
    setup(R) {
      const w = R.w, s = R.s; s.id = []; s.an = []; s.L = []; s.S = []; s.cut = []; s.sx = 1420; s.sv = 0; s.sy = 0;
      for (let i = 0; i <= N; i++) { const y = BOT - (BOT - TOP) * i / N; s.id.push(w.node(DX, y, i === 0 ? 0 : 0.35)); s.an.push(w.node(DX + 60, y, 0)); s.cut.push(-1); }
      for (let i = 0; i < N; i++) s.L.push(w.link(s.id[i], s.id[i + 1], { rad: 13, soft: 1e-7, both: true, bounce: 0.1 }));
      for (let i = 1; i <= N; i++) { const l = w.link(s.id[i], s.an[i], { soft: 2.4e-5, both: true }); l.k = 0.93 + 0.14 * R.rng.next(); s.S.push(l); }
      w.seg(40, -200, 40, BOT, 10); w.seg(40, BOT + 10, DX + 30, BOT + 10, 10, { bounce: 0.1 }); w.seg(DX + 30, BOT + 10, 1240, BOT + 72, 10, { bounce: 0.1 }); w.seg(1240, BOT + 72, 2200, BOT + 92, 10, { bounce: 0.1 });
      s.cap = 262000 * (0.95 + 0.1 * R.rng.next()); s.ph = 6.28 * R.rng.next();
    },
    chute(R) { return { x: 230 + 60 * sin(0.4 * R.u + R.s.ph), y: 130 }; },
    drop(R, i) { const c = this.chute(R), q = i % 4; return { x: c.x - 33 + 22 * q + 6 * (R.rng.next() - 0.5), y: c.y + 6 - 10 * (q & 1), vx: 130 + 90 * R.rng.next(), vy: 330 }; },
    zone: (R, i) => R.w.y[i] > BOT - 60 || R.w.vy[i] < 200,
    load(R) { const { s } = R; let m = 0; for (const l of s.S) m += l.load; if (s.e0 === undefined) s.e0 = m; s.m = m; return s.broken ? 1.3 : (m - s.e0) / (s.cap - s.e0); },
    info(R) { return 'Summe ' + (R.s.m || 0).toFixed(0) + ' x ' + Math.max(...R.s.id.map((i) => R.w.nx[i])).toFixed(0) + ' oben ' + Math.min(...R.w.y.filter((v, i) => R.w.on[i] && R.w.vy[i] < 100).concat(999)).toFixed(0); },
    snap(R) { const { s } = R; s.next = R.u; R.emit('snap', DX, 700); R.emit('avalanche', DX, 700); },
    tick(R) {
      const { s, w } = R; if (R.broke < 0) return;
      // Kettenbruch: alle 0,07 s reißt die am stärksten belastete Strebe, danach lösen sich die Balken
      if (s.next !== undefined && R.u >= s.next) { let k = -1, m = -1; s.S.forEach((l, i) => { if (!l.cut && l.load / l.k > m) { m = l.load / l.k; k = i; } }); if (k >= 0) { s.S[k].cut = true; s.cut[k + 1] = R.u; const a = s.id[k + 1]; R.note('strut', w.nx[a], w.ny[a], { i: k + 1 }); if (k % 3 === 0) R.emit('crack', DX, w.ny[a]); if (s.L[k]) s.L[k].cut = true; } s.next = R.u + 0.07; }
      // CHONKs Luftmatratze treibt mit der Flut: Tempo der Murmeln darunter
      let n = 0, v = 0, top = 1e9; for (let i = 0; i < w.x.length; i++) if (w.on[i] && Math.abs(w.x[i] - s.sx) < 130 && w.y[i] > 840) { n++; v += w.vx[i]; if (w.y[i] < top) top = w.y[i]; }
      const lift = n > 25 ? Math.max(0, Math.min(120, 962 - top)) : 0; s.sy += (lift - s.sy) * 0.08; const g = n > 25 ? Math.max(0, v / n) * 0.75 : 0; s.sv += (g - s.sv) * 0.05; s.sx += s.sv / 60;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
