/* Marble Knockout · Murmel-Liga, Jagd-Rennen: THE MAP IS BURNING (Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13,
 * Paket J9).
 *
 * Ein Blatt kariertes Papier mit einer Kritzelei als Strecke; das Blatt brennt von oben ab (Jäger kind 'burn', Logik wie
 * die Gewitterwolke in levelsim.js: Brandlinie ey, Marke, Takt mit Gummiband, Sofort-Fang über der Linie). Feste Kamera:
 * Das ganze Blatt ist von Anfang an im Bild (Welt = Bild, 1080 x 1920 bei Zoom 1). Die Strecke ist kein Zickzack-Turm:
 * Bretter unterschiedlicher Länge und Höhe, dazwischen Feder (Trampolin), Tintenklecks (klebrig), Schüssel mit Loch im
 * Boden, Drehkreuz, Nagelfeld und Trichter. Dieselben Bausteine und dieselbe Physik wie sonst; gezeichnet wird alles
 * als Tinte (art.js, paperLevel und burnArt).
 *
 * PAPER hält die Maße an einer Stelle, damit Zeichnung (Wörter, Pfeile, Sterne) und Physik zusammenpassen.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;

  /** Maße des Blatts (Welt = Bild). Wände an den Blatträndern, Bretter als [xa, ya, xb, yb] (Laufrichtung a nach b). */
  const PAPER = {
    W: 1080, H: 1920, r: 28, T: 20, xl: 34, xr: 1046, top: 120, bottom: 1880,
    shelf: { x0: 250, x1: 1010, y: 220 },
    A: [1046, 470, 196, 515],                     // Startbrett: nach links, Loch an der linken Wand
    tramp: { x: 112, y: 650, w: 124, ang: 26, kick: 600 },   // Feder unter dem Loch, wirft nach rechts
    B: [34, 750, 892, 795],                       // zweites Brett: nach rechts, mit Tintenklecks
    blot: [0.34, 0.68], blotV: 260,               // Klecks auf B (Anteile der Länge), Kriechtempo
    bowl: { x: 790, y: 850, R: 250, a0: 0.12, a1: Math.PI - 0.1, gap: 0.17 },   // Schüssel, Loch im Boden (± gap rad)
    D: [1046, 1200, 262, 1242],                    // Brett unter der Schüssel: nach links, Drehkreuz
    turn: 0.72, turnV: 0.7,                      // Lage des Drehkreuzes auf D (weit weg von der Schüssel, sonst staut es bis unter das Loch), Tempo
    nails: { x0: 140, y0: 1320, cols: 3, rows: 3, dx: 130, dy: 64 },
    funnel: { l: [34, 1510, 196, 1572], r: [480, 1500, 306, 1572] },
    E: [34, 1630, 930, 1716],                     // Brett unter dem Trichter: nach rechts, Loch an der rechten Wand
    F: [920, 1806, 34, 1840], F0: [1046, 1784],   // Ausgangsbrett: nach links, Ziel bei fin; Anfang F0 steiler (in der Ecke blieb sonst eine fast stehen)
    fin: 0.51,
    // Duell (zweite Nachbesserung): Tor auf dem Ausgangsbrett hält die Ersten, bis höchstens maxLive übrig sind; dahinter
    // ein Drehkreuz, das die Reihenfolge noch einmal mischt, dann EXIT
    gate: { x: 720, slope: 840, settle: 0.45, wait: 1.5, maxLive: 3, sprint: 8 },   // ab slope steiler (sprint °): Wartebereich und Sprint
    duelTurn: { x: 610, v: 0.8 },
  };

  /** Höhe auf einem Brett q = [xa, ya, xb, yb] an der Stelle x und Punkt bei Anteil f. */
  const yAt = (q, x) => q[1] + (q[3] - q[1]) * (x - q[0]) / (q[2] - q[0]);
  const ptAt = (q, f) => [q[0] + (q[2] - q[0]) * f, q[1] + (q[3] - q[1]) * f];
  /** Bogenpunkte der Schüssel von Winkel a0 bis a1 (y nach unten, Winkel 0 = rechts). */
  const arc = (o, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [o.x + Math.cos(a) * o.R, o.y + Math.sin(a) * o.R]; });

  function build(b, c) {
    const P = PAPER, d = c.d, rad = b.rad;
    b.wall([[P.xl, P.top], [P.xl, P.bottom]]); b.wall([[P.xr, P.top], [P.xr, P.bottom]]);
    // START: Regal mit zwölf Plätzen, darunter direkt das Startbrett (kein Stiftfeld: sofort Action)
    b.dropShelf({ x0: P.shelf.x0, x1: P.shelf.x1, y: P.shelf.y, n: c.n, rows: 1, pad: 12 });
    b.track([[P.A[0], P.A[1]], [P.A[2], P.A[3]]]);
    // Feder: Trampolin unter dem Loch, schräg nach rechts
    b.trampoline({ x: P.tramp.x, y: P.tramp.y, w: P.tramp.w, ang: P.tramp.ang, kick: P.tramp.kick });
    b.luckSpot({ x0: P.tramp.x - 1.4 * d, y0: P.tramp.y - 3 * d, x1: P.tramp.x + 1.4 * d, y1: P.tramp.y - 0.2 * d, label: 'BOING', cool: 3, up: 200 });
    // zweites Brett mit Tintenklecks (Pech: wer hineinrollt, kriecht)
    b.track([[P.B[0], P.B[1]], [P.B[2], P.B[3]]]);
    const [g0] = ptAt(P.B, P.blot[0]), [g1] = ptAt(P.B, P.blot[1]), ya = yAt(P.B, g0), yb = yAt(P.B, g1);
    b.area({ kind: 'sticky', x0: g0, y0: Math.min(ya, yb) - 1.6 * d, x1: g1, y1: Math.max(ya, yb) + 14, vmax: P.blotV, every: 2.0,
      report: { kind: 'bad', label: 'WET INK' }, surf: [[g0, ya], [g1, yb]] });
    // Schüssel: zwei Bögen mit einem Loch im Boden; wer schnell ist, schwingt darüber hinweg
    const o = P.bowl;
    b.track(arc(o, o.a0, Math.PI / 2 - o.gap)); b.track(arc(o, Math.PI / 2 + o.gap, o.a1));
    // Brett unter der Schüssel mit Drehkreuz (dreht mit dem Strom, hält auf und wirft zurück)
    b.track([[P.D[0], P.D[1]], [P.D[2], P.D[3]]]);
    const [tx] = ptAt(P.D, P.turn), arm = 1.25 * d;
    b.turnstile({ x: tx, y: yAt(P.D, tx) - rad - 0.5 * d - arm, arm, arms: 3, rps: P.turnV });
    // Schlange vor dem Drehkreuz bis an die Wand: Wer dort wartet, wartet gewollt und bekommt keinen Stoß (Messung: einzelne Anstöße)
    b._add({ type: 'calm', bodies: [], calm: { x0: tx - arm, y0: P.D[1] - 2.2 * d, x1: P.xr, y1: yAt(P.D, tx) + 0.4 * d } });
    // Nagelfeld (Stifte), darunter der Trichter
    const nl = P.nails;
    b.pegField({ x0: nl.x0, y0: nl.y0, cols: nl.cols, rows: nl.rows, dx: nl.dx, dy: nl.dy, rad: 0.17 * d });
    b.track([[P.funnel.l[0], P.funnel.l[1]], [P.funnel.l[2], P.funnel.l[3]]]); b.track([[P.funnel.r[0], P.funnel.r[1]], [P.funnel.r[2], P.funnel.r[3]]]);
    b.track([[P.E[0], P.E[1]], [P.E[2], P.E[3]]]);
    // Ausgangsbrett mit Ziel; dahinter flacher bis an die Wand (dort liegen alle, die durch sind)
    // Ausgangsbrett: Anfang F0 steiler, flach bis zum Tor, dahinter steiler zum Ziel (Sprint), danach 1° bis an die Wand
    const xs = P.gate.slope, ys = yAt(P.F, xs), ks = Math.tan(P.gate.sprint * Math.PI / 180), xg = P.gate.x, ygF = ys + (xs - xg) * ks, [xf] = ptAt(P.F, P.fin), yf = ys + (xs - xf) * ks;
    const FP = [P.F0, [P.F[0], P.F[1]], [xs, ys], [xf, yf], [P.F[2], yf + (xf - P.F[2]) * Math.tan(1 * Math.PI / 180)]];
    b.track(FP);
    const fy = (x) => { for (let i = 1; i < FP.length; i++) { const [ax, ay] = FP[i - 1], [bx, by] = FP[i]; if (x <= ax && x >= bx) return ay + (by - ay) * (x - ax) / (bx - ax); } return FP[FP.length - 1][1]; };
    const lo = fy(xf) - rad;
    b.finishLine({ ax: xf, ay: lo - 3 * d, bx: xf, by: lo });
    // Duell: Tor, davor der Wartebereich bis an die Wand (nur Murmeln auf dem Ausgangsbrett, nicht auf E darüber)
    const yg = ygF;
    const gate = b.gate({ x: xg, y: yg, h: 0.84 * d, mode: 'manual', open0: 0, kind: 'sprint' });
    const hold = { gate, x0: xg - 10, x1: P.xr, y0: yg - 1.4 * d, y1: yg + d, wait: P.gate.wait, settle: P.gate.settle, maxLive: P.gate.maxLive };
    const txd = P.duelTurn.x, tyd = fy(txd), armd = 1.25 * d;
    b.turnstile({ x: txd, y: tyd - rad - 0.5 * d - armd, arm: armd, arms: 3, rps: P.duelTurn.v });
    b._add({ type: 'calm', bodies: [], calm: { x0: txd - armd, y0: tyd - 2.2 * d, x1: txd + armd + 3 * d, y1: tyd + 0.4 * d } });
    // Ideallinie: 0,7 d über den Brettern
    const o7 = 0.7 * d, on = (q, f) => { const [x, y] = ptAt(q, f); return [x, y - o7]; };
    const path = [[(P.shelf.x0 + P.shelf.x1) / 2, P.shelf.y - 1.5 * d], on(P.A, 0.05), on(P.A, 1), [P.tramp.x, P.tramp.y - 1.2 * d],
      on(P.B, 0.25), on(P.B, 1), [P.xr - 0.8 * d, P.B[3] + 1.5 * d], [o.x + 0.55 * o.R, o.y + 0.75 * o.R], [o.x, o.y + o.R - o7],
      on(P.D, 0.2), on(P.D, 1), [nl.x0 + 2 * nl.dx, nl.y0 + 1.5 * nl.dy], [(P.funnel.l[2] + P.funnel.r[2]) / 2, P.funnel.l[3] - 0.2 * d],
      on(P.E, 0.18), on(P.E, 1), [P.xr - 0.8 * d, P.E[3] + 1.5 * d], [P.F0[0] - 1.5 * d, P.F0[1] + 0.4 * d - o7], [xs, ys - o7], [xf, fy(xf) - o7]];
    HK.hunter(b, { box: { x0: 0, y0: 0, x1: P.W, y1: P.H }, sparks: true });
    return { path, fin: b.finish, exit: null, hold };
  }

  // Regel (Plan Abschnitt 13): wie STORM TOWER, nur der erste Fang früher (sofort Action: spätestens nach 3 s)
  // Funkenflug (zweite Nachbesserung): at Anteile der Strecke für die Funken vor dem Finale (der letzte nur mit Wahrscheinlichkeit
  // extra), jit Streuung, ahead (d) Ziel vor der Führenden, warn Vorwarnung, life Brandloch, R (d) Reichweite, endGap (d)
  // Abstand zum Ausgang; gate: ein letzter Funke, wenn das Tor aufgeht (gateAhead d vor der Ersten)
  const spark = { at: [0.46, 0.6, 0.74], extra: 0.5, jit: 0.04, ahead: [1, 6], warn: 0.8, life: 1.0, R: 0.85, endGap: 1.5, gate: true, gateAhead: [1.5, 6], near: 7, xmax: PAPER.W - HK.SAFE.right - 2 * PAPER.r };
  const burnShort = { ...HK.HUNT.short, kind: 'burn', first: 2.4, spark, duel: 3 };
  register({
    id: 'papermap', title: 'THE MAP IS BURNING', format: 'short', hunt: true,
    r: PAPER.r, T: PAPER.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: burnShort },
    hook: HK.KIND.burn.rule, hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues',
    // Kamera folgt dem Rest des Blatts (Nachbesserung J9): Start mit dem ganzen Blatt, dann langsam heran, höchstens bis
    // 110 Bildpunkte Murmel-Durchmesser; die Kamera darf über das Blatt hinaus nach unten und rechts (dort liegt die
    // Schutzzone, zu sehen ist der Schreibtisch). safe: Karten, Regelzeile und Finale meiden die Schutzzone (HK.SAFE).
    cam: { zmin: 1, zmax: 110 / (2 * PAPER.r), follow: { top: 150, bottom: 1890, pad: 50, exit: [60, 1700, 520], duel: [280, 1700, 1700, 1870], duelLag: 0.45, duelRate: 0.45, duelLook: 7 }, lag: 0.6, vmax: [0.45, 0.45], zrate: 0.2, dz: [0, 0], lockX: false,
      bounds: { x0: 0, y0: 0, x1: PAPER.W + HK.SAFE.right, y1: PAPER.H + HK.SAFE.bottom } },
    safe: true, fx: true, look: 'paper', gold: null, paper: true,
    bounds: { x0: 0, y0: 0, x1: PAPER.W, y1: PAPER.H },
    sections: [{ id: 'hunt', title: 'THE MAP IS BURNING', world: 'forest', build, rule: HK.KIND.burn.rule }],
    menu: 'Jagd · The Map Is Burning (Short, in Arbeit)',
  });

  EBS.KnockoutPaper = { PAPER, yAt, ptAt, arc };
})(typeof window !== 'undefined' ? window : globalThis);
