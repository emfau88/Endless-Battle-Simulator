/* Test 6 · CHONK: riesige Wippe. Links schläft CHONK, rechts ein Kübel für Murmeln. Heben sie ihn, wacht er auf, hüpft
 * und landet wieder auf der Wippe: Der Kübel schleudert alles in die Luft. Dazu Auftakt (eine Murmel) und Schluss. */
(function (global) {
  'use strict';
  const T = global.EBS.TooMany, { sin, cos } = global.EBS.KnockoutMath, PX = 960, PY = 800, ARM = 600, A0 = 0.145, BIN = [[-300, -520], [-268, 0], [268, 0], [300, -520]];
  const shapes = () => { const q = [{ ax: -ARM - 90, ay: -10, bx: ARM + 260, by: -10, rad: 12 }], ox = ARM - 30, oy = -26; for (let i = 0; i < 3; i++) q.push({ ax: ox + BIN[i][0], ay: oy + BIN[i][1], bx: ox + BIN[i + 1][0], by: oy + BIN[i + 1][1], rad: 10, bounce: 0.05 }); return q; };
  const base = {
    PX, PY, ARM, A0, BIN,
    world: { sub: 6, grav: 1500, drag: 0.03, fric: 0.1, bounce: 0.2, x0: -400, x1: 2320, y0: -2400, y1: 1300 },
    setup(R) {
      const s = R.s; s.a = -A0; s.va = 0; s.m = 0; s.need = 1800 * (0.94 + 0.12 * R.rng.next()); s.ph = 6.28 * R.rng.next(); s.cy = 0; s.cv = 0; s.air = false; s.land = -1; s.jump = -1; s.wake = -1; s.top = false;
      s.b = R.w.body(PX, PY, s.a, shapes()); R.w._place(s.b); R.w.seg(-400, 1000, 2320, 1000, 10, { bounce: 0.25 });
    },
    chute(R) { return { x: PX + ARM - 40 + 90 * sin(0.45 * R.u + R.s.ph), y: 120 }; },
  };
  /** Lage eines Punkts der Wippe in der Welt. */
  const at = (s, x, y) => { const c = cos(s.b.a), q = sin(s.b.a); return [PX + x * c - y * q, PY + x * q + y * c]; };
  T.CHAPTERS.push({
    ...base, id: 'chonk', title: 'Lifting CHONK', head: 'CHONK', ask: ['HOW MANY MARBLES', 'LIFT CHONK?'], opts: [500, 2000, 8000], unit: 'IN THE BIN', r: 6, hit: 'tin', drip: 14, at, hud: { x: 52, chips: 520, add: [1130, 190] },
    waves: [1, 10, 100, 250, 500, 750, 1000, 1250, 1450, 1600], more: 40, rate: 140, gap: 1.9, pourSec: 2, after: 13.5,
    drop(R, i) { const c = this.chute(R), q = i % 4; return { x: c.x - 24 + 16 * q + 3 * (R.rng.next() - 0.5), y: c.y + 6 - 9 * (q & 1), vx: 50 * (R.rng.next() - 0.5), vy: 330 }; },
    zone: (R, i) => R.w.vy[i] < 220 || R.w.y[i] > 700,
    load(R) { return R.s.m / R.s.need; },
    info(R) { return `m ${R.s.m.toFixed(0)}/${R.s.need.toFixed(0)} a ${(R.s.a * 57.3).toFixed(1)}° chonk ${R.s.cy.toFixed(0)}`; },
    snap(R) { R.note('lift', 300, 700); R.emit('groan', 400, 700); },
    tick(R) {
      const { s, w } = R, h = 1 / 60, c = cos(s.b.a), q = sin(s.b.a), ox = ARM - 30; let m = 0;
      for (let i = 0; i < w.x.length; i++) { if (!w.on[i]) continue; const dx = w.x[i] - PX, dy = w.y[i] - PY, lx = dx * c + dy * q, ly = -dx * q + dy * c; if (lx > ox - 300 && lx < ox + 300 && ly < 0 && ly > -570 && w.vy[i] < 300) m++; }
      s.m += (m - s.m) * 0.1; const v = R.broke < 0 ? -1 : R.u - R.broke;
      if (R.broke < 0) { const tr = R.ratio > 0.85 ? (R.ratio - 0.85) * 0.05 : 0; s.b.ga = s.a = -A0 + tr * (1 + sin(21 * R.u)) * 0.5; return; }
      // Heben: langsam aus dem Gleichgewicht, unten bremst der Boden; oben wacht CHONK auf (wake), hüpft (jump), landet (land)
      if (s.land < 0) { s.va += (0.028 + 0.3 * Math.max(0, s.a + A0)) * h; s.va *= 0.995; s.a = Math.min(A0, s.a + s.va * h); if (s.a >= A0 && !s.top) { s.top = true; s.wake = v; R.note('top', 360, 620); R.emit('thud', 1500, 950); R.emit('thud', 1500, 950); } }
      if (s.wake >= 0 && s.jump < 0 && v > s.wake + 2.6) { s.jump = v; s.cv = -900; s.air = true; R.note('jump', 360, 600); R.emit('bigmeow', 360, 560); R.emit('boing', 360, 600); }
      if (s.air) { s.cv += 1300 * h; s.cy += s.cv * h; if (s.cy >= 0 && s.land < 0) { s.land = v; s.air = false; s.cy = 0; s.va = -2.7; R.note('slam', 360, 700); R.emit('slam', 360, 800); R.emit('avalanche', 1400, 500); } }
      if (s.land >= 0 && s.a > -A0) {
        s.a = Math.max(-A0, s.a + s.va * h); if (s.a <= -A0) { s.va = 0; R.note('fling', 1500, 500);
          for (let i = 0; i < w.x.length; i++) if (w.on[i]) { const dx = w.x[i] - PX, dy = w.y[i] - PY, lx = dx * c + dy * q, ly = -dx * q + dy * c; if (lx > ox - 312 && lx < ox + 312 && ly < 10 && ly > -590) { const k = 0.8 + 0.2 * Math.min(1, -ly / 520); w.vy[i] = -(1120 + 330 * R.rng.next()) * k; w.vx[i] = -(20 + 520 * R.rng.next() * Math.min(1, -ly / 300)) + 60 * (R.rng.next() - 0.5); } } }
      }
      s.b.ga = s.a;
    },
  });
  T.INTRO = { ...base, id: 'intro', r: 16, opts: [1, 2, 3],
    chute: () => ({ x: PX + ARM - 40, y: 120 }), drop() { return { x: PX + ARM - 40, y: 126, vx: 0, vy: 120 }; }, at,
    tick(R) { const { s } = R; if (R.steps === 150) { R.drop(); R.note('add', 0, 0, { n: 1, to: 1 }); } s.b.ga = s.a; if (R.steps === 285) R.note('nothing'); if (R.steps === 60 || R.steps === 330) R.emit('snore', 330, 700); if (R.steps === 470) { R.note('back'); R.emit('tick1'); } } };
  /** Schluss: CHONK und PIP schlafen auf einem Berg Murmeln, ab und zu kullert noch eine herunter. */
  T.OUTRO = { ...base, id: 'outro', r: 15, opts: [1, 2, 3], world: { sub: 6, grav: 1500, fric: 0.5, bounce: 0.2 },
    setup(R) { const w = R.w; w.seg(-300, 1010, 2220, 1010, 10); w.seg(30, 200, 30, 1010, 8); w.seg(1010, 760, 1010, 1010, 8); for (let i = 0; i < 230; i++) R.drop(); for (let i = 0; i < 200; i++) w.step(1 / 60); },
    drop(R, i) { return { x: 90 + (i % 28) * 32 + 6 * R.rng.next(), y: 940 - Math.floor(i / 28) * 34, vx: 0, vy: 0 }; },
    tick(R) { if (R.steps === 6) R.emit('win'); if (R.steps % 380 === 200) R.emit('snore', 400, 700); for (let k = 0; k < 6; k++) if (R.steps === 60 + k * 66) { R.note('row', 0, 0, { i: k }); R.emit('stamp'); } if (R.steps === 520) { R.note('score'); R.emit('win'); } } };
})(typeof window !== 'undefined' ? window : globalThis);
