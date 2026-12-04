/* Marble Knockout · Kinder-Level (R7): TOY TOWER (Short, 9:16) und TOY AVALANCHE (Langvideo, 16:9)
 *
 * Wunsch des Nutzers (04.12.2026): ein eigenes Unter-Szenario, das in Farben „kids-mäßiger“ aussieht, mit lustigen
 * Elementen wie Sprüngen. Gewählt über den Schalter params.level = 'kids'; alle anderen Level bleiben unverändert.
 * Optik: Spielzeug-Kugelbahn (art.js, LOOKS.toy). Neue Elemente: Trampolin (elements.js, trampoline) und die
 * Sprungschanze über ein Bällebad (hier gebaut aus Bahnen, Bällebad-Grube und einem Deckel, der die Lücke schließt).
 * Bauweise wie in levels-rush.js: jeder Abschnitt ist eine Bauanleitung build(b, c) in Welt-Koordinaten.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const LV = EBS.KnockoutLevel;
  const { LEVELS } = EBS.KnockoutLevels;
  const part = (lv, id) => LEVELS[lv].sections.find((s) => s.id === id).build;

  // ======================================================================= TOY TOWER (Short)
  // Maße wie TRAP TOWER: Turm so breit wie das Bild (1080), Wände bei 20 und 1060 (innen 30 bis 1050), r 28 (d 56).

  // 1 · TRAMPOLINES (24 → TOP 14): Käfig mit zwei Reihen wie in TRAP TOWER, darunter zwei versetzte Reihen Trampoline
  // (vier und drei, abwechselnd geneigt), dann ein Trichter (12°) mit Hals in der Mitte direkt in die Schleuse.
  function toyTramps(b, c) {
    const d = c.d, cx = 540, k12 = tand(12);
    b.wall([[20, 110], [20, c.H]]); b.wall([[1060, 110], [1060, c.H]]);   // Turmwände über alle Abschnitte
    b.dropShelf({ x0: 78, x1: 1002, y: 280, n: c.n, flaps: 8, pad: 24, rows: 2 });
    const W = TRAMP.w, rows = TRAMP.rows;
    rows.forEach((row) => row.xs.forEach((x, i) => b.trampoline({ x, y: row.y, w: W, ang: row.ang[i], kick: TRAMP.kick })));
    const Fy = rows[rows.length - 1].y + TRAMP.below, hw = 1.1 * d + b.rad, ny = Fy + (cx - hw - 30) * k12;
    b.track([[30, Fy], [cx - hw, ny]]); b.track([[1050, Fy], [cx + hw, ny]]);
    const ex = cx + 2.2 * d, ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const path = [[cx, 250], ...rows.map((r) => [cx, r.y - d]), [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, exit: [sch.cx, sch.floorY] };
  }
  // Breite 2,6 d, Abstoß 820 E/s (rund 3,8 d hoch). Abweichung nach Messung (je 8 Läufe): Mit drei Reihen dauerte der
  // Abschnitt 10,7 s (längster 13,3 s), mit zwei Reihen 7,1 s (längster 8,3 s); dafür springen sie höher (760 → 820).
  const TRAMP = {
    w: 146, kick: 820, below: 200,
    rows: [
      { y: 620, xs: [170, 413, 657, 900], ang: [12, -12, 12, -12] },
      { y: 880, xs: [292, 540, 788], ang: [-14, 0, 14] },
    ],
  };

  // 2 · BIG JUMP (14 → TOP 10, Sturz zählt): Fangbahn nach rechts, an der Wand hinab auf den steilen Anlauf nach links,
  // ein runder Absprung wie bei einer Skischanze (Bogen bis J.lip Grad aufwärts), dann eine Lücke über dem Bällebad und
  // eine steile Landebahn. Wer zu langsam ist, fällt ins Bällebad und ist raus (bleibt aber sichtbar liegen). Nach
  // trapsAt Stürzen fährt ein Brett in die Lücke, den Rest entscheidet die Schleuse. Darunter eine Bahn nach rechts in
  // die Schleuse.
  function toyJump(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, J = JUMP, rad = (a) => a * Math.PI / 180;
    // Fangbahn unter der Schleuse nach rechts (8°), Ende 100 vor der Wand. 240 unter dem Becken: Die offenen Klappen
    // hängen gut 110 herunter; mit 140 sperrten sie die Murmeln auf der Fangbahn ein.
    const kA = tand(8), A = (x) => y0 + 240 + (x - 150) * kA, aEnd = 950;
    b.wall([[150, A(150) - 2 * d], [150, A(150)]]); b.track([[150, A(150)], [aEnd, A(aEnd)]]);
    // Anlauf von der rechten Wand nach links (J.slope) bis xk, dann ein Bogen mit Radius J.R bis J.lip Grad aufwärts
    const yB = A(aEnd) + 150, B = (x) => yB + (1050 - x) * tand(J.slope), xk = J.xk, run = [[1050, yB], [xk, B(xk)]];
    const s0 = rad(J.slope), s1 = -rad(J.lip), n = 10, ds = J.R * (s0 - s1) / n;
    for (let k = 1; k <= n; k++) {
      const f = s0 - (s0 - s1) * (k - 0.5) / n, [px, py] = run[run.length - 1];
      run.push([px - ds * Math.cos(f), py + ds * Math.sin(f)]);
    }
    b.track(run);
    const [xt, yt] = run[run.length - 1];
    // Lücke bis xl, steile Landebahn nach links (J.land Grad) bis 110 vor der linken Wand
    const xl = xt - J.gap, yl = yt + J.drop, C = (x) => yl + (xl - x) * tand(J.land), cEnd = 110;
    b.track([[xl, yl], [cEnd, C(cEnd)]]);
    // Bällebad unter der Lücke (etwas breiter als die Lücke, unter dem Rand der Bahnen): Wer tiefer als 1 d fällt, ist
    // raus. Gefangene liegen auf Ebene 4 (levelsim, fell); Grund und Seiten gelten für beide Ebenen (Maske 5).
    const px0 = xl - 30, px1 = xt + 30, top = Math.max(yt, yl) + 24, gr = top + J.depth;
    b.track([[px0, gr], [px1, gr]], { hidden: true, rest: 0.1, fric: 0.6, mask: 5 });
    b.track([[px0, C(px0) + b.rad + 2], [px0, gr]], { hidden: true, mask: 5 });
    b.track([[px1, yt + 30], [px1, gr]], { hidden: true, mask: 5 });
    b.pit(xl, xt, top, gr - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
    b.decor.push({ kind: 'jail', x0: px0, x1: px1, ya: top - 24, yb: top - 24, ja: gr, jb: gr, signBelow: true });
    // Brett, das nach trapsAt Stürzen von unten in die Lücke fährt
    b.lid({ x0: xt, y0: yt, x1: xl, y1: yl, drop: 2.2 * d });
    // Bahn unter allem nach rechts (10°) in die Schleuse
    const kD = tand(10), yD = Math.max(gr + 120, C(cEnd) + 150), D = (x) => yD + (x - 30) * kD, ex = J.ex;
    b.track([[30, yD], [ex, D(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: D(ex), dir: 1, slope: 10, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [aEnd, A(aEnd) - o], [1000, B(1000) - o], ...run.slice(1).map(([x, y]) => [x, y - o]),
      [xl, yl - o], [cEnd + 20, C(cEnd + 20) - o], [60, D(60) - o], [ex - 0.5 * d, D(ex - 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], jump: { xt, yt, xl, yl } };
  }
  const JUMP = { slope: 36, xk: 760, R: 220, lip: 14, gap: 290, drop: 40, land: 22, depth: 200, ex: 520 };

  LEVELS.toytower = {
    ...LEVELS.trapkamin, id: 'toytower', title: 'TOY TOWER', hook: 'PICK YOUR COLOR!', rules: { ...LEVELS.trapkamin.rules },
    look: 'toyHoch',
    // Unter dem Ziel bleiben rund 590 frei wie in TRAP TOWER neu (das Ziel steht am Ende bei drei Vierteln der Bildhöhe)
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 6892 },
    gold: [540, 6301, 1100],                                             // goldener Schimmer ums Ziel
    quota: [14, 10, 7, 1],
    sections: [
      { id: 'tramps', title: 'TRAMPOLINES', world: 'petrol', build: toyTramps },
      { id: 'jump', title: 'BIG JUMP', world: 'dusk', hazard: true, trapsAt: 2, build: toyJump },
      { id: 'flippers', title: 'FLIPPERS', world: 'ice', build: part('trapkamin', 'flippers') },
      { id: 'final', title: 'FINAL', world: 'gold', build: part('trapkamin', 'final') },
    ],
  };
  // ======================================================================= TOY AVALANCHE (Langvideo, ein Rennen)
  // THE AVALANCHE in der Spielzeug-Optik; zwei Abschnitte sind ersetzt: THE STAIRS durch TRAMPOLINES (Feld über die
  // ganze Breite) und SWEEPERS durch BIG JUMP (Schanze über ein Bällebad). Maße wie THE AVALANCHE: Welt 2256 breit,
  // Wände bei 120 und 2136 (innen 128 bis 2128), r 24 (d 48). Ein- und Ausgang wie bei den ersetzten Abschnitten,
  // damit die Nachbarn unverändert passen (TRAMPOLINES endet wie THE STAIRS in der Schleuse bei 1520 nach rechts über
  // dem Schacht von BIG DROP, BIG JUMP wie SWEEPERS in der Schleuse bei 700 nach links).
  const IL = 128, IR = 2128, AX = 1128;

  // 4 · TRAMPOLINES (20 → TOP 18): Fangbahn unter der Schleuse nach rechts (10°) auf ein Dach in der Mitte, das den
  // Strom nach links und rechts teilt (wie in PINBALL). Darunter zwei versetzte Reihen Trampoline über die ganze Breite
  // (sechs und fünf; die obere abwechselnd geneigt, die untere wirft zum Hals), dann ein Trichter (12°) zum Hals über
  // der Schleuse.
  function toyAvTramps(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, Q = TRAMPQ, k10 = tand(10), k12 = tand(Q.funnel), k14 = tand(14);
    const xs = 200, xe = 820, C = (x) => y0 + 230 + (x - xs) * k10;
    b.wall([[xs, C(xs) - 2 * d], [xs, C(xs)]]); b.track([[xs, C(xs)], [xe, C(xe)]]);
    const ay = y0 + Q.roof, tl = 760, tr = 1496, roof = (x) => ay + Math.abs(x - AX) * k14;
    b.track([[tl, roof(tl)], [AX, ay], [tr, roof(tr)]]);
    Q.rows.forEach((row) => row.xs.forEach((x, i) => b.trampoline({ x, y: y0 + row.y, w: Q.w, ang: row.ang[i], kick: Q.kick })));
    // Trichter: links lang, rechts kurz, beide 12°, Hals bei N (innen 2,2 d); die Schleuse liegt wie bei THE STAIRS
    const ex = 1520, N = ex + 2.2 * d, hw = 1.1 * d + b.rad, Fy = y0 + Q.rows[Q.rows.length - 1].y + Q.below;
    const ny = Fy + (N - hw - IL) * k12, F = (x) => ny - Math.max(0, Math.abs(x - N) - hw) * k12;
    b.track([[IL, Fy], [N - hw, ny]]); b.track([[IR, F(IR)], [N + hw, ny]]);
    const ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: 1, slope: 6, keep: c.keep, perLayer: 8, outLen: 1.4 * d, pitW: 2.0 });
    // Wände unter dem Hals wie in FLIPPERS (schnelle Murmeln flogen sonst quer durch den Hals)
    b.wall([[ex, F(ex)], [ex, ey]]);
    b.wall([[sch.fx, F(sch.fx)], [sch.fx, sch.fy - 2.4 * d]]);
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, C(x0) - o], [xe, C(xe) - o], [AX, ay - o], [AX, y0 + Q.rows[0].y - d], [AX, Fy - d], [N, ny], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }
  // Abweichung nach Messung (je 4 bis 6 Läufe bis zum Ende des Abschnitts): Der Abschnitt dauert in allen Fassungen 13 bis
  // 15 s (THE STAIRS: 12,9 s), bestimmt vom Takt der Schleusen. Breitere Trampoline mit mehr Abstoß (170, 860)
  // brauchten 20,8 s, weil die Murmeln immer weiter hüpften; ein steilerer Trichter (16°) änderte nichts. Gewählt ist die
  // ruhigste Fassung: Abstoß 700, die untere Reihe wirft zum Hals (Median 13,5 s, längstens 14,6 s).
  const TRAMPQ = {
    w: 130, kick: 700, roof: 430, below: 190, funnel: 12,
    rows: [
      { y: 700, xs: [300, 640, 980, 1276, 1616, 1956], ang: [-12, 12, -12, 12, -12, 12] },
      { y: 930, xs: [470, 810, 1128, 1446, 1786], ang: [14, 14, 14, 14, -14] },
    ],
  };

  // 6 · BIG JUMP (16 → TOP 14, Sturz zählt): wie im Short. Fangbahn unter der Schleuse nach rechts (8°), an der Wand
  // hinab auf den steilen Anlauf nach links, runder Absprung, Lücke über dem Bällebad, steile Landebahn, die flach in
  // die Schleuse bei 700 ausläuft. Nach trapsAt Stürzen schließt ein Brett die Lücke.
  function toyAvJump(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, J = JUMPQ, rad = (a) => a * Math.PI / 180;
    const kA = tand(8), xa = 900, aEnd = IR - 100, A = (x) => y0 + 240 + (x - xa) * kA;
    b.wall([[xa, A(xa) - 2 * d], [xa, A(xa)]]); b.track([[xa, A(xa)], [aEnd, A(aEnd)]]);
    const yB = A(aEnd) + 150, B = (x) => yB + (IR - x) * tand(J.slope), xk = IR - J.run, run = [[IR, yB], [xk, B(xk)]];
    const s0 = rad(J.slope), s1 = -rad(J.lip), n = 10, ds = J.R * (s0 - s1) / n;
    for (let k = 1; k <= n; k++) {
      const f = s0 - (s0 - s1) * (k - 0.5) / n, [px, py] = run[run.length - 1];
      run.push([px - ds * Math.cos(f), py + ds * Math.sin(f)]);
    }
    b.track(run);
    const [xt, yt] = run[run.length - 1];
    // Landebahn (J.land Grad) bis xm, dann flach (8°) in die Schleuse
    const xl = xt - J.gap, yl = yt + J.drop, xm = 1000, ym = yl + (xl - xm) * tand(J.land), ex = 700, ey = ym + (xm - ex) * kA;
    const C = (x) => (x > xm ? yl + (xl - x) * tand(J.land) : ym + (xm - x) * kA);
    b.track([[xl, yl], [xm, ym], [ex, ey]]);
    // Bällebad unter der Lücke (wie im Short): Grund und Seiten für beide Ebenen (Maske 5)
    const px0 = xl - 30, px1 = xt + 30, top = Math.max(yt, yl) + 24, gr = top + J.depth;
    b.track([[px0, gr], [px1, gr]], { hidden: true, rest: 0.1, fric: 0.6, mask: 5 });
    b.track([[px0, C(px0) + b.rad + 2], [px0, gr]], { hidden: true, mask: 5 });
    b.track([[px1, yt + 30], [px1, gr]], { hidden: true, mask: 5 });
    b.pit(xl, xt, top, gr - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
    b.decor.push({ kind: 'jail', x0: px0, x1: px1, ya: top - 24, yb: top - 24, ja: gr, jb: gr, signBelow: true });
    b.lid({ x0: xt, y0: yt, x1: xl, y1: yl, drop: 2.2 * d });
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 8, keep: c.keep, perLayer: 6, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [aEnd, A(aEnd) - o], [IR - 60, B(IR - 60) - o], ...run.slice(1).map(([x, y]) => [x, y - o]),
      [xl, yl - o], [xm, ym - o], [ex + 0.5 * d, ey - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], jump: { xt, yt, xl, yl },
      frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: Math.max(sch.floorY, gr) + 150 } };
  }
  const JUMPQ = { slope: 36, run: 290, R: 220, lip: 14, gap: 270, drop: 40, land: 22, depth: 200 };

  const swap = { stairs: { id: 'tramps', title: 'TRAMPOLINES', build: toyAvTramps },
    sweepers: { id: 'jump', title: 'BIG JUMP', hazard: true, trapsAt: 2, build: toyAvJump } };
  LEVELS.toyavalanche = {
    ...LEVELS.avalanche, id: 'toyavalanche', title: 'TOY AVALANCHE', hook: 'PICK YOUR COLOR!', rules: { ...LEVELS.avalanche.rules },
    look: 'toy',
    // story: Der frühe Spitzenreiter stürzt ins Bällebad oder in SHIFTING FLOORS
    story: { fall: ['jump', 'floors'] },
    // TRAMPOLINES und BIG JUMP sind zusammen 797 E höher als THE STAIRS und SWEEPERS; unter dem Ziel bleiben wie in THE
    // AVALANCHE 817 E frei
    bounds: { x0: 0, y0: 0, x1: 2256, y1: 20157 },
    gold: [540, 19340, 1100],                                            // goldener Schimmer ums Ziel
    sections: LEVELS.avalanche.sections.map((s) => (swap[s.id] ? { world: s.world, ...swap[s.id] } : s)),
  };
  Object.assign(EBS.KnockoutLevels, { TRAMP, JUMP, TRAMPQ, JUMPQ });
})(typeof window !== 'undefined' ? window : globalThis);
