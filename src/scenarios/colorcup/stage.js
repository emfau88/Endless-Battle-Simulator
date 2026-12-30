/* 8 Colors, 1 Cup · Bühne (R61): Maße, Tanks, Becher und die Aufbauten der acht Runden. Physik und Bild benutzen dieselben Maße. */
(function (global) {
  'use strict';
  const EBS = global.EBS, C = EBS.ColorCup, { cap } = C, { sin, cos, TAU } = EBS.KnockoutMath;
  const NAMES = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'AQUA', 'BLUE', 'PURPLE', 'PINK'], NC = 8;
  const CX = 960, SW = 152, SX = Array.from({ length: 8 }, (_, k) => CX + (k - 3.5) * SW), GATE = 284, PER = 520, CAP = 3000;
  /** Rückleitung: links und rechts hoch, oben quer über die Tanks. */
  const POST = [350, 1570], PIPEX = [330, 1590], PIPEY = 20, COUNTER = 1022;
  /** Becher: bauchig mit enger Öffnung; was die Schulter trifft, rollt außen herunter. Umriss bezogen auf Mitte und Rand. LEAK: Stück unter dem Pflaster. */
  const SIDE = [[190, -4], [196, 26], [292, 84], [324, 134], [328, 186], [318, 238], [284, 296], [232, 322]], MOUTH = 190;
  const CUP = { y: 662, h: 322, w: 328, P: SIDE.map(([x, y]) => [-x, y]).concat(SIDE.slice().reverse()), LEAK: 5 };
  const cupWalls = () => CUP.P.slice(1).map((p, i) => cap(CUP.P[i][0], CUP.P[i][1], p[0], p[1], 6, { b: 0.15 }));
  /** Halbe Innenweite des Bechers in der Tiefe d unter dem Rand. */
  const half = (d) => { for (let k = 1; k < SIDE.length; k++) if (d <= SIDE[k][1]) { const [a, b] = SIDE[k - 1], [c, e] = SIDE[k]; return a + (c - a) * (d < b ? 0 : (d - b) / (e - b)) - 6; } return SIDE[SIDE.length - 1][0] - 6; };

  const frame = [cap(POST[0], 250, POST[0], 1100, 6), cap(POST[1], 250, POST[1], 1100, 6)];
  for (const x of SX) frame.push(cap(x - 75, -60, x - 75, 226, 5), cap(x + 75, -60, x + 75, 226, 5), cap(x - 75, 226, x - 21, 279, 5), cap(x + 75, 226, x + 21, 279, 5));
  const gate = (k) => cap(SX[k] - 24, GATE, SX[k] + 24, GATE, 4, { b: 0.05 });

  // ------------------------------------------------------------------ Aufbauten. fixed: feste Teile, movers(u, s): bewegte Teile zur Rundenzeit u; s ist der eigene Zustand der Runde.
  const mirror = (l) => l.concat(l.map((s) => ({ ...s, ax: 2 * CX - s.ax, bx: 2 * CX - s.bx })));
  const BUMP = []; for (const [y, xs, r, id] of [[372, [504, 656, 808, 960, 1112, 1264, 1416], 13, 0], [452, [428, 580, 732, 884, 1036, 1188, 1340, 1492], 27, 1], [540, [504, 656, 808, 960, 1112, 1264, 1416], 13, 0], [606, [428, 580, 1340, 1492], 27, 1]]) for (const x of xs) BUMP.push({ x, y, r, big: id });
  const WHEEL = { x: CX, y: 516, len: 128, arms: 5, hub: 24, r: 8 }, CAT = { x: CX, y: 572, r: 120 }, BELT = { y: 428, r: 11, a: [404, 902], b: [1018, 1516], v: 235 };
  const TRAMP = { ax: 366, ay: 556, bx: 584, by: 642, kick: 640 }, ROOF = [960, 322, 648, 398];
  const MODS = {
    funnel: { name: 'THE FUNNEL', rule: 'Everybody in!', gates: [0.15, 3.5], fixed: mirror([cap(360, 330, 862, 566, 7), cap(862, 566, 862, 612, 7)]) },
    pinball: { name: 'PINBALL', rule: 'Bounce your way down', gates: [0.27, 3.5], fixed: BUMP.map((b, k) => cap(b.x, b.y, b.x, b.y, b.r, b.big ? { kick: 330, id: 100 + k } : { b: 0.4 })) },
    jump: { name: 'TRAMPOLINES', rule: 'Jump into the cup', gates: [0.3, 3.8], fixed: mirror([cap(...ROOF, 7), cap(TRAMP.ax, TRAMP.ay, TRAMP.bx, TRAMP.by, 6, { kick: TRAMP.kick, id: 10 })]) },
    wheel: { name: 'SPIN CYCLE', rule: 'Hold on tight', gates: [0.16, 3.4], fixed: mirror([cap(360, 314, 872, 372, 7)]).concat(cap(WHEEL.x, WHEEL.y, WHEEL.x, WHEEL.y, WHEEL.hub)),
      init: () => ({ a: 0, om: 0 }), move(s, u, h) { const q = (u % 14) / 14, dir = q < 0.5 ? 1 : -1, f = q < 0.5 ? q * 2 : q * 2 - 1, goal = dir * (f < 0.12 ? 0 : 1.2 + 4.6 * (f - 0.12) / 0.88); s.om += (goal - s.om) * 1.6 * h; s.a += s.om * h; },
      movers(s) { const l = []; for (let k = 0; k < WHEEL.arms; k++) { const c = cos(s.a + k * TAU / WHEEL.arms), d = sin(s.a + k * TAU / WHEEL.arms); l.push(cap(WHEEL.x, WHEEL.y, WHEEL.x + WHEEL.len * c, WHEEL.y + WHEEL.len * d, WHEEL.r, { b: 0.1 })); } return l; } },
    run: { name: 'THE CUP RUNS AWAY', rule: 'Hit a moving cup', gates: [0.29, 3.5], fixed: [] },
    chonk: { name: 'CHONK MOVED IN', rule: 'Squeeze past the cat', gates: [0.34, 3.0], fixed: [], init: () => ({ x: CAT.x, wig: 0 }), move(s, u) { const q = u % 7, w = q > 4.6 && q < 6.1 ? sin((q - 4.6) / 1.5 * TAU * 3) * sin((q - 4.6) / 1.5 * TAU / 2) : 0; s.wig = w; s.x = CAT.x + 26 * w; }, movers: (s) => [cap(s.x, CAT.y, s.x, CAT.y, CAT.r, { b: 0.35, id: 11 })] },
    belts: { name: 'REVERSE!', rule: 'Pray for the right direction', gates: [0.2, 3.5], fixed: [], init: (rng) => ({ v: [1, -1], next: [5 + rng.next() * 2, 6 + rng.next() * 2.5], d: [1, -1], p: [0, 0], flips: [] }),
      move(s, u, h, sim) { for (const k of [0, 1]) { if (u > s.next[k]) { s.d[k] = -s.d[k]; s.next[k] = u + 3.6 + sim.rng.next() * 3; s.flips.push([k, u]); sim.emit('reverse', k ? 1267 : 653, BELT.y, 1, k); } s.v[k] += (s.d[k] - s.v[k]) * 5 * h; s.p[k] += s.v[k] * 235 * h; } },
      movers: (s) => [cap(BELT.a[0], BELT.y, BELT.a[1], BELT.y, BELT.r, { b: 0.05, belt: BELT.v * s.v[0] }), cap(BELT.b[0], BELT.y, BELT.b[1], BELT.y, BELT.r, { b: 0.05, belt: BELT.v * s.v[1] })] },
    last: { name: 'LAST CALL', rule: 'Everything goes', gates: [0.3, 3.6], fixed: [] },
  };
  MODS.last.fixed = MODS.funnel.fixed;
  /** Runden: Aufbau und Plätze im Becher, die in dieser Runde vergeben werden (die letzte läuft bis zum Rand). */
  const ROUNDS = [['funnel', 300], ['pinball', 350], ['jump', 350], ['wheel', 350], ['run', 400], ['chonk', 350], ['belts', 400], ['last', 0]];
  Object.assign(C, { MOUTH, NAMES, NC, CX, SW, SX, GATE, PER, CAP, POST, PIPEX, PIPEY, COUNTER, CUPS: CUP, cupWalls, half, frameParts: frame, gate, MODS, ROUNDS, BUMP, WHEEL, CAT, BELT, TRAMP, ROOF, TAU });
})(typeof window !== 'undefined' ? window : globalThis);
