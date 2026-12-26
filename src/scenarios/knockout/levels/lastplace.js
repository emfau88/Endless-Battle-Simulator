/* Marble Knockout · Murmel-Liga, Langvideo LAST PLACE IS OUT! (24.12.2026).
 *
 * 24 Murmeln, 20 Runden, in jeder Runde fliegt die Letzte raus (dreimal die letzten zwei). Volle Bildbreite: Jede Runde
 * ist genau ein Bild hoch, die Kamera steht und gleitet nur zwischen den Runden eine Bildhöhe tiefer. Rechts läuft die
 * Rangliste mit (levels/lastplace-art.js), die Strecke liegt links daneben zwischen XL und XR.
 *
 * Eine Runde besteht aus Reihen (rows). lane: Bahn von Wand zu Wand mit Teilen darauf (f), am Ende eine Lücke zur
 * nächsten Reihe; dazu Nagelfeld, wandernde Böden, Kippbrett, Ringe, Trommeln, Labyrinth. Die letzte Bahn führt in die
 * Schleuse, deren Boden genau über der nächsten Runde aufgeht. Die Neigung aller Bahnen einer Runde ergibt sich aus der
 * Höhe, die übrig bleibt. Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register, helpers } = EBS.KnockoutLevels, LV = EBS.KnockoutLevel, { tand } = EBS.KnockoutHelpers;

  const S = 1080, R = 20, N = 24;                                   // Höhe einer Runde, Murmelradius, Feld
  const XL = 30, XR = 1632, PANEL = 1660;                           // Mitte der Außenwände, linker Rand der Rangliste
  const TOP = 172, GAP = 2.6;                                       // erste Bahn unter dem Rundenanfang; Abstand Bahnende → nächste Reihe (d)

  /** Maße der Schleuse für keep Murmeln: { L Murmeln je Lage, wi Breite, D Tiefe, w Breite mit Aus-Rinne }. */
  function basin(d, rad, keep) {
    const L = Math.max(2, Math.ceil(keep / 2.5)), wi = (L + 0.4) * d, D = (Math.ceil(keep / L) * 0.9 + 2.6) * d;
    return { L, wi, D, w: wi + 2 * rad + 3.4 * d + 8 };
  }

  const SLOPES = [];                                                // Neigung je Runde in Grad (nur für die Messung)
  /** Baut eine Runde. spec.rows: Reihen, letzte ist immer eine lane; spec.fin: Finale mit Ziellinie. */
  function room(spec, total) {
    return (b, c) => {
      const d = c.d, rad = b.rad, Y = S * c.i, xl = XL + rad, xr = XR - rad, cx = (xl + xr) / 2, o = 0.7 * d, gap = GAP * d;
      if (c.i === 0) {
        b.wall([[XL, 96], [XL, S * total - 40]]); b.wall([[XR, 96], [XR, S * total - 40]]);   // Außenwände über alle Runden
        b.dropShelf({ x0: 260, x1: 1402, y: 176, n: c.n, flaps: 16, pad: 12 });               // kurze Klappen: hängen nicht bis auf die erste Bahn
      }
      const entry = c.prev ? c.prev.exit : [cx, 150], y0 = Y + (c.i ? TOP : 306);
      let dir = c.i ? (entry[0] < cx ? 1 : -1) : 1;
      const rows = spec.rows, B = basin(d, rad, c.keep), kE = tand(7), fin = !!spec.fin;
      // Höhe verteilen: feste Reihen und Lücken abziehen, der Rest wird Gefälle
      const yEnd = fin ? Y + S - 150 : Y + S - 16 - B.D - (B.wi + 2 * rad) * kE;
      let fixed = 0, len = 0, di = dir;
      rows.forEach((q, i) => {
        const last = i === rows.length - 1;
        if (q.t === 'lane') { q._len = last ? xr - xl - (fin ? 0 : B.w) : q.to ? Math.abs((di > 0 ? xl : xr) - q.to) : xr - xl - (q.end || 2.5) * d; len += q._len; }
        else fixed += TYPE[q.t].h(q, d, xr - xl);
        if (!last) fixed += (q.gap || GAP) * d;
        if (q.t === 'lane') di = -di; else if (TYPE[q.t].flips) di = TYPE[q.t].flips(q) ? -di : di;
      });
      let k = (yEnd - y0 - fixed) / len; const kMax = tand(spec.max || 6), extra = k > kMax ? (k - kMax) * len / Math.max(1, rows.length - 1) : 0;
      if (k > kMax) k = kMax;
      SLOPES[c.i] = +(k * 57.3).toFixed(2);
      if (k < tand(1.9)) console.error(`LAST PLACE: Runde ${c.i + 1} ${spec.id} ist zu hoch (Neigung ${(k * 57.3).toFixed(2)}°)`);
      const M = { b, c, d, rad, Y, xl, xr, cx, k, o, gap: gap + extra, path: [[entry[0], c.i ? entry[1] + 10 : 150]], hold: null };
      let y = y0, at = null, ex = 0;
      rows.forEach((q, i) => {
        const last = i === rows.length - 1;
        if (q.t === 'lane') {
          const a = dir > 0 ? xl : xr, e = a + dir * q._len, yy = y, f = (x) => yy + (x - a) * dir * k;
          at = f; ex = e; lane(M, q, a, e, dir, f);
          if (i === 0) M.path.push([entry[0], f(entry[0]) - o]); else M.path.push([a + dir * 1.2 * d, f(a + dir * 1.2 * d) - o]);
          M.path.push([e, f(e) - o]);
          y = f(e) + (q.gap || GAP) * d + extra; if (!last) dir = -dir;
        } else {
          TYPE[q.t].build(M, q, y, dir);
          y += TYPE[q.t].h(q, d, xr - xl) + (q.gap || GAP) * d + extra; if (TYPE[q.t].flips && TYPE[q.t].flips(q)) dir = -dir;
        }
      });
      const ret = { entry: c.prev ? c.prev.exit : undefined, frame: { x0: 0, y0: Y, x1: 1920, y1: Y + S } };
      if (fin) {
        const xf = ex - dir * 4.2 * d, lo = at(xf) - rad; b.finishLine(dir > 0 ? { ax: xf, ay: lo, bx: xf, by: lo - 3.4 * d } : { ax: xf, ay: lo - 3.4 * d, bx: xf, by: lo });
        M.path.pop(); M.path.push([xf, at(xf) - o]);
        return { ...ret, path: M.path, fin: b.finish, hold: M.hold, exit: null };
      }
      const sch = LV.schleuse(b, c, { ex, ey: at(ex), dir, slope: 7, keep: c.keep, perLayer: B.L, outLen: 1.4 * d, pitW: 2.0, sign: 'out' });
      return { ...ret, path: [...M.path, ...sch.path], sch, exit: [sch.cx, sch.floorY] };
    };
  }

  // ------------------------------------------------------------------ Bahn mit Teilen
  /** Bahn von a (Wand) nach e in Richtung dir; q.f: Liste [Teil, Anteil u, Werte]. Löcher, Bänder, Falltüren und Wellen
   *  ersetzen ein Stück der Bahn, alles andere steht darauf. */
  function lane(M, q, a, e, dir, at) {
    const { b, c, d } = M, len = Math.abs(e - a), X = (u) => a + dir * u * len, cuts = [];
    for (const [t, u, v = {}] of q.f || []) {
      const x = X(u);
      if (t === 'spin') spin(M, at, x, dir * (v.rps || 0.52), v.arm || 1.15, v.raise || 0.18);
      else if (t === 'gate') b.gate({ x, y: at(x), h: 0.95 * d, open: v.open || 2, period: v.period || 3.2, phase: v.phase || 0 });
      else if (t === 'wave') { const w = 1.5 * d, n = Math.floor((v.to - u) * len / w), amp = (v.amp || 0.9) * d; cuts.push([u * len, u * len + n * w, (p, r) => { const l = dir > 0 ? p : r, q1 = dir * M.k; b.wave({ x0: l[0], y0: l[1] - M.rad + 0.8 * amp, n, w, slope: (q1 - q1 * q1 * q1 / 3) * 180 / Math.PI, amp, len: 9, period: v.period || 1.3, dir }); }]); }
      else if (t === 'hold') { const g = b.gate({ x, y: at(x), h: 1.1 * d, mode: 'manual', open0: 0, kind: 'sprint' }); M.hold = { gate: g, x0: x - (dir > 0 ? 7 * d : 10), x1: x + (dir > 0 ? 10 : 7 * d), y0: at(x) - 4 * d, y1: at(x) + 2 * d, wait: 12, settle: 0.9 }; }
      else if (t === 'hole') { const w = (v.w || 1.5) * d + 2 * M.rad; cuts.push([u * len - w / 2, u * len + w / 2, null]); }   // lichte Weite: die Bahnenden sind rund
      else if (t === 'belt') cuts.push([u * len, v.to * len, (p, r) => b.conveyor({ pts: dir > 0 ? [p, r] : [p, r], v: v.v || 420, half: v.half || 3, constant: !!v.constant, phase: v.phase || 0 })]);
      else if (t === 'trap') { const n = v.n || 5, w = (v.w || 2.6) * d; cuts.push([u * len, u * len + n * w, (p, r) => {
        const l = dir > 0 ? p : r, q1 = dir * M.k, sl = (q1 - q1 * q1 * q1 / 3) * 180 / Math.PI;   // Neigung in Grad (Reihe statt atan: Node und Chromium rechnen gleich)
        b.trapdoors({ x0: l[0] + 1, y: l[1], n, w, interval: v.interval || 0.8, blink: 0.5, open: v.open || 0.7, start: 0, slope: sl }); }]); }
      else if (t === 'step') cuts.push([u * len, u * len, 'step', v.h || 12]);
      else throw new Error('LAST PLACE: unbekanntes Teil ' + t);
    }
    cuts.sort((p, r) => p[0] - r[0]);
    let s = 0; const P = (l) => [a + dir * l, at(a + dir * l)];
    for (const [l0, l1, fn] of cuts) { if (l0 > s) b.track([P(s), P(l0)]); if (typeof fn === 'function') fn(P(l0), P(l1)); s = l1; }
    b.track([P(s), P(len)]);
    void c;
  }
  /** Drehkreuz über der Bahn mit Dach, etwas kleiner als in den Türmen. */
  function spin(M, at, x, rps, armD, raise) {
    const { b, d, rad } = M, arm = armD * d, hy = at(x) - rad - (0.5 + raise) * d - arm;
    b.turnstile({ x, y: hy, arm, arms: 4, rps: -rps }); LV.tent(b, x, hy - arm - 0.4 * d, arm + 0.45 * d, 0.45 * d);
  }

  // ------------------------------------------------------------------ andere Reihen: Höhe h, Bau build(M, q, y, dir)
  const TYPE = {
    /** Nagelfeld über die ganze Breite; q.bump: Bumper [Anteil x, Reihe]. */
    pegs: {
      h: (q, d) => (q.rows - 1) * (q.dy || 1.7) * d + 0.6 * d,
      build(M, q, y) {
        const { b, d, xl, xr } = M, dx = (q.dx || 2.5) * d, cols = Math.floor((xr - xl - 2.4 * d) / dx) + 1, x0 = (xl + xr) / 2 - (cols - 1) * dx / 2, dy = (q.dy || 1.7) * d;
        const bump = (q.bump || []).map(([u, j]) => [xl + u * (xr - xl), y + j * dy]);
        b.pegField({ x0, y0: y, cols, rows: q.rows, dx, dy, rad: 0.17 * d, skip: (x, yy) => bump.some(([p, r]) => (x - p) ** 2 + (yy - r) ** 2 < (1.75 * d) ** 2) });
        for (const [x, yy] of bump) b.bumper(x, yy, 0.62 * d);
        const mid = y + (q.rows - 1) * dy / 2; M.path.push([M.cx, mid]);
      },
    },
    /** Klappweichen über die ganze Breite. */
    flippers: {
      h: (q, d) => (q.rows - 1) * 2.1 * d + 0.8 * d,
      build(M, q, y) {
        const { b, d, xl, xr } = M, dx = 3.1 * d, cols = Math.floor((xr - xl - 3.4 * d) / dx) + 1, x0 = (xl + xr) / 2 - (cols - 1) * dx / 2;
        b.flippers({ x0, y0: y, cols, rows: q.rows, dx, dy: 2.1 * d, len: 1.9 * d, ang: 0.62, period: 1.7 }); M.path.push([M.cx, y + (q.rows - 1) * 1.05 * d]);
      },
    },
    /** Wandernde Böden mit Loch, n Stück. */
    floors: {
      h: (q, d, w) => q.n * w * tand(q.slope || 3.6) + (q.n - 1) * 2.7 * d,
      flips: (q) => q.n % 2 === 1,
      build(M, q, y, dir) {
        const { b, d, xl, xr, cx, o } = M, w = xr - xl, sl = q.slope || 3.6, st = w * tand(sl) + 2.7 * d, lv = [];
        for (let i = 0; i < q.n; i++) lv.push({ y: y + i * st + w / 2 * tand(sl), dir: i % 2 ? -dir : dir, slope: sl, hole: (q.holes || [])[i] === undefined ? undefined : q.holes[i] * w / 2 });
        b.floors({ xl, xr, travel: (q.travel || 3.4) * d, periods: [2.6, 3.1, 2.8], levels: lv, holeW: 1.5 * d });
        for (const f of lv) M.path.push([cx - f.dir * (w / 2 - 1.5 * d), f.y - (w / 2 - 1.5 * d) * tand(sl) - o], [cx + f.dir * (w / 2 - 1.5 * d), f.y + (w / 2 - 1.5 * d) * tand(sl) - o]);
      },
    },
    /** Kippbrett: Grundneigung in Laufrichtung, hinten an die Wand angeschlossen. */
    tilt: {
      h: (q, d, w) => (q.len || 0.66) * w * 0.15 + 0.4 * d,
      flips: () => true,
      build(M, q, y, dir) {
        const { b, d, xl, xr, o } = M, w = xr - xl, len = (q.len || 0.66) * w, x = dir > 0 ? xl + len / 2 - 4 : xr - len / 2 + 4, yc = y + len / 2 * 0.15 + 0.2 * d;
        b.tilt({ x, y: yc, len, amp: q.amp || 0.09, period: q.period || 5, bias: dir * (q.bias || 0.06), posts: (q.posts || []).map((u) => u * len / 2), postH: 0.3 });
        M.path.push([x - dir * (len / 2 - d), yc - o], [x + dir * (len / 2 - d), yc - o]);
      },
    },
    /** Trichter in die Mitte, darunter ein rundes Teil: rings, drum oder maze, q.at: Mitten (Anteile). */
    round: {
      h: (q, d) => 2.6 * d + 2 * (q.R || 5) * d + 0.4 * d,
      build(M, q, y) {
        const { b, d, xl, xr } = M, Ro = (q.R || 5) * d, w = xr - xl, n = q.at.length, hw = 1.27 * d, ky = 1.5 * d;
        q.at.forEach((u, i) => {
          const x = xl + u * w, l = i ? xl + (q.at[i - 1] + u) / 2 * w : xl, r = i < n - 1 ? xl + (u + q.at[i + 1]) / 2 * w : xr, yn = y + ky, cy = yn + 1.1 * d + Ro;
          b.track([[l, yn - Math.min(ky, (x - hw - l) * 0.2)], [x - hw, yn]]); b.track([[r, yn - Math.min(ky, (r - x - hw) * 0.2)], [x + hw, yn]]);
          b.wall([[x - hw, yn], [x - hw, cy - 0.6 * d]], { front: true }); b.wall([[x + hw, yn], [x + hw, cy - 0.6 * d]], { front: true });
          const s = i % 2 ? -1 : 1;
          if (q.kind === 'rings') b.rings({ x, y: cy, radii: [2.2 * d, Ro], rps: [0.3 * s, -0.2 * s], slots: [2, 3], slotW: 1.6 * d });
          else if (q.kind === 'drum') b.drum({ x, y: cy, R: Ro, gaps: [0, Math.PI * 2 / 3, Math.PI * 4 / 3], gapW: 1.7 * d, rps: 0.16 * s, fins: 3, finL: 0.8 * d, rock: { amp: 0.5, period: 4.3 } });
          else b.maze({ x, y: cy, R: Ro, rps: 0.09 * s, rings: [0.52], spokes: 3, gapW: 1.7 * d, exits: 3 });
        });
        const x = xl + q.at[0] * w; M.path.push([x, y + ky], [x, y + ky + 1.1 * d + Ro]);
      },
    },
    /** Sprungtücher über die ganze Breite: werfen das Feld in Laufrichtung weiter. */
    bounce: {
      h: () => 150, flips: () => true,
      build(M, q, y, dir) {
        const { b, d, xl, xr } = M, w = xr - xl - 2.6 * d, n = q.n || 9, st = w / n, a = dir > 0 ? xl : xr;
        for (let i = 0; i < n; i++) b.trampoline({ x: a + dir * (i + 0.5) * st, y: y + 105 + 4 * i, w: st - 0.5 * d < 2 ? st : st - 6, ang: dir * (q.ang || 9), kick: q.kick || 470, rest: 0.55 });
        M.path.push([a + dir * d, y + 60], [a + dir * w, y + 60 + 4 * n]);
      },
    },
  };

  const L = (...f) => ({ t: 'lane', f }), G = (gap, ...f) => ({ t: 'lane', f, gap });   // G: eigene Lücke zur nächsten Reihe
  /** Die 20 Runden. out: wie viele rausfliegen (Standard 1). */
  const ROUNDS = [
    { id: 'zigzag', title: 'ZIG ZAG', rule: 'DO NOT BE LAST', rows: [L(['hole', 0.62]), L(['hole', 0.5]), L()] },
    { id: 'spinners', title: 'SPINNERS', rule: 'WAIT FOR YOUR SLOT', rows: [L(['spin', 0.62]), L(['spin', 0.55], ['spin', 0.85]), L(['spin', 0.6], ['hole', 0.35]), L(['spin', 0.6])] },
    { id: 'pegrain', title: 'PEG RAIN', rule: 'PURE LUCK', rows: [L(['hole', 0.2], ['hole', 0.4], ['hole', 0.6], ['hole', 0.8]), { t: 'pegs', rows: 3, gap: 2.4 }, L(), L()] },
    { id: 'gates', title: 'TRAFFIC GATES', rule: 'RUN WHEN IT OPENS', rows: [L(['gate', 0.75]), L(['gate', 0.6, { phase: 1.5 }]), L(['gate', 0.7, { phase: 0.8 }]), L()] },
    { id: 'floors', title: 'SHIFTING FLOORS', rule: 'LAST TWO ARE OUT', out: 2, rows: [{ t: 'floors', n: 3, slope: 2.7, gap: 2.2, holes: [0.2, -0.25, 0.3] }, L()] },
    { id: 'trapdoors', title: 'TRAPDOORS', rule: 'FALLING IS FASTER', rows: [L(['trap', 0.35]), L(['trap', 0.3], ['trap', 0.65]), L(['trap', 0.4]), L()] },
    { id: 'pinball', title: 'PINBALL', rule: 'WATCH THE BUMPERS', rows: [L(['hole', 0.25], ['hole', 0.5], ['hole', 0.75]), { t: 'pegs', rows: 3, gap: 2.4, bump: [[0.12, 1], [0.31, 1], [0.5, 1], [0.69, 1], [0.88, 1]] }, L(), L()] },
    { id: 'treadmill', title: 'TREADMILLS', rule: 'FAST THEN SLOW', rows: [L(['belt', 0.3, { to: 0.7 }]), L(['belt', 0.2, { to: 0.5 }], ['belt', 0.6, { to: 0.9, phase: 2 }]), L(['belt', 0.3, { to: 0.7 }]), L()] },
    { id: 'waves', title: 'BIG WAVES', rule: 'LAST TWO ARE OUT', out: 2, rows: [L(['wave', 0.3, { to: 0.75 }]), L(['hole', 0.5]), L(['wave', 0.3, { to: 0.75 }]), L()] },
    { id: 'flippers', title: 'FLIPPERS', rule: 'LEFT OR RIGHT', rows: [L(['hole', 0.2], ['hole', 0.4], ['hole', 0.6], ['hole', 0.8]), { t: 'flippers', rows: 3, gap: 2 }, L(), L()] },
    { id: 'tilt', title: 'TILT', rule: 'HOLD ON', rows: [{ t: 'tilt' }, { t: 'tilt', period: 5.6 }, L()] },
    { id: 'rings', title: 'RING ESCAPE', rule: 'FIND THE GAP', rows: [G(1.5, ['hole', 0.27, { w: 2.2 }]), { t: 'round', kind: 'rings', at: [0.27, 0.73], R: 3.6, gap: 1.7 }, L(['gate', 0.45])] },
    { id: 'bounce', title: 'BOUNCY FLOOR', rule: 'LAST TWO ARE OUT', out: 2, rows: [L(), { t: 'bounce' }, L(['spin', 0.6]), L()] },
    { id: 'floors2', title: 'MOVING DAY', rule: 'MIND THE HOLES', rows: [L(['gate', 0.7]), { t: 'floors', n: 2, holes: [-0.2, 0.2] }, L(['gate', 0.7])] },
    { id: 'drums', title: 'TWIN DRUMS', rule: 'SPIN AND PRAY', rows: [G(1.5, ['hole', 0.3, { w: 2.2 }]), { t: 'round', kind: 'drum', at: [0.3, 0.7], R: 3.7, gap: 1.7 }, L(['gate', 0.5])] },
    { id: 'rush', title: 'RUSH HOUR', rule: 'SPIN, STOP, GO', rows: [L(['spin', 0.6]), L(['gate', 0.5], ['spin', 0.8]), L(['gate', 0.6]), L(['spin', 0.6])] },
    { id: 'maze', title: 'TURNING MAZE', rule: 'FIND THE WAY OUT', rows: [G(1.5), { t: 'round', kind: 'maze', at: [0.5], R: 4, gap: 1.7 }, L()] },
    { id: 'combo', title: 'TRAPS AND WAVES', rule: 'FOUR LEFT', rows: [L(['trap', 0.4]), L(['wave', 0.2, { to: 0.7 }]), L(['trap', 0.3], ['spin', 0.75]), L()] },
    { id: 'semi', title: 'SEMI FINAL', rule: 'LOSER GOES HOME', rows: [L(['spin', 0.6]), L(['gate', 0.7]), { t: 'pegs', rows: 3 }, L(['spin', 0.6])] },
    { id: 'final', title: 'GRAND FINAL', rule: 'FIRST ONE WINS', fin: true, rows: [L(['hold', 0.5]), L(['trap', 0.35]), { t: 'pegs', rows: 3 }, L(['spin', 0.5])] },
  ];
  /** Level aus einer Liste von Runden; für Messungen auch einzelne Runden mit n Murmeln. */
  function make(id, rounds, n, menu) {
   const quota = []; { let left = n; for (const q of rounds) { left -= q.fin ? left - 1 : q.out || 1; quota.push(left); } }
   return register({
    id, title: 'LAST PLACE IS OUT', format: 'long', xmas: 'Last',
    r: R, T: 12, field: null, cast: 'league24', castN: n, quota, stages: rounds.length, phys: { gravity: 1400 }, bands: S,
    rules: { ready: 3.2, release: 2.2, look: 0.25, endHold: 7, lateMax: 1.3, lateAny: true, quietStart: 999, slowFinal: false, slowCut: false },
    hook: 'LAST PLACE IS OUT', hud: 'liga', sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1, dz: [0, 0], lag: 0.7, vmax: [1, 1.6] }, fx: true, gags: true, look: 'lastplace', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1920, y1: S * rounds.length },
    sections: rounds.map((q) => ({ id: q.id, title: q.title, world: 'dusk', build: room(q, rounds.length), rule: q.rule })), menu,
   });
  }
  const quota = make('lastplace', ROUNDS, N, 'Langvideo · Last Place Is Out (in Arbeit)').quota;
  /** Feste Kamera: eine Runde, ein Bild. Kurz vor der Freigabe gleitet sie zur nächsten. */
  function focus(sim) {
    const n = sim.secNo + (sim.closeT >= 0 && sim.releaseT < 0 && sim.t >= sim.closeT + 1.55 && sim.secNo + 1 < sim.sections.length ? 1 : 0);
    return { x: 960, y: S * n + S / 2, z: 1, hold: true };
  }
  void helpers;
  EBS.KnockoutLast = { N, R, S, XL, XR, PANEL, ROUNDS, SLOPES, quota, make, focus };
})(typeof window !== 'undefined' ? window : globalThis);
