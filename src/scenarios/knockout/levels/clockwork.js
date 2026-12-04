/* Marble Knockout · Murmel-Liga, Spieltag 1: CLOCKWORK (R46, Masterplan L8a)
 *
 * Welt „Uhrwerk“ (art.js, LOOKS.clock): im Inneren einer großen Uhr, alles dreht sich und hat einen Takt.
 * Entwurf: docs/LIGA_DESIGNBUCH_2026-12-04.md, Abschnitt 7.3. Zuerst der Sprint-Turm CLOCK TOWER (Short, 9:16) mit den
 * drei neuen Mechanismen; die lange Strecke CLOCKWORK (16:9) folgt.
 * Bauweise wie in levels-rush.js: jeder Abschnitt ist eine Bauanleitung build(b, c) in Welt-Koordinaten.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const LV = EBS.KnockoutLevel;
  const { LEVELS, register } = EBS.KnockoutLevels;
  const part = (lv, id) => LEVELS[lv].sections.find((s) => s.id === id).build;

  // ======================================================================= CLOCK TOWER (Short)
  // Maße wie TRAP TOWER: Turm so breit wie das Bild (1080), Wände bei 20 und 1060 (innen 30 bis 1050), r 28 (d 56).

  /** Trichter (12°) über die ganze Turmbreite mit Hals in der Mitte, darunter die Schleuse (wie FLIPPERS im TRAP TOWER).
   *  Neu: Der Hals ist bis zur Schleuse geschlossen. Die Räder werfen Murmeln schnell und schräg durch den Hals; ohne
   *  die beiden Wandstücke sprangen einzelne über die Einlaufwand am Becken vorbei, fielen ungezählt in die nächsten
   *  Abschnitte und die Schleuse schloss nie (3 von 16 Läufen, Abschnitt bis 90 s). */
  function funnel(b, c, Fy) {
    const d = c.d, cx = 540, k12 = tand(12), hw = 1.1 * d + b.rad, ny = Fy + (cx - hw - 30) * k12;
    b.track([[30, Fy], [cx - hw, ny]]); b.track([[1050, Fy], [cx + hw, ny]]);
    const ex = cx + 2.2 * d, ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    // Einlaufseite: Wand vom Trichter bis zur Beckenwand. Rückseite: nur bis zur Oberkante der Rückwand (2,4 d über
    // der Öffnung), darunter bleibt nach dem Schließen der Weg über den Deckel in die Aus-Rinne frei.
    b.wall([[ex, ny - (ex - cx - hw) * k12], [ex, ey]]);
    b.wall([[sch.fx, ny - (cx - hw - sch.fx) * k12], [sch.fx, sch.fy - 2.4 * d]]);
    return { sch, ny };
  }

  // 1 · TURNSTILE ROW (N3, 24 → TOP 14): Käfig mit zwei Reihen, darunter zwei versetzte Reihen Drehkreuze über die ganze
  // Breite (vier und drei). Nachbarn drehen gegenläufig wie Zahnräder: Zwischen zweien geht es abwechselnd abwärts und
  // aufwärts. Darunter ein Trichter (12°) mit Hals in der Mitte direkt in die Schleuse.
  function ctTurnstiles(b, c) {
    const d = c.d, cx = 540, T = TURN;
    b.wall([[20, 110], [20, c.H]]); b.wall([[1060, 110], [1060, c.H]]);   // Turmwände über alle Abschnitte
    b.dropShelf({ x0: 78, x1: 1002, y: 280, n: c.n, flaps: 8, pad: 24, rows: 2 });
    T.rows.forEach((row) => row.xs.forEach((x, i) => b.turnstile({ x, y: row.y, arm: T.arm, arms: T.arms, rps: row.rps * (i % 2 ? -1 : 1), phase: row.ph * i })));
    // Abweiser an den Wänden neben der Dreier-Reihe, sonst fiele man an der Wand vorbei
    const y2 = T.rows[1].y, nose = T.rows[1].xs[0] - T.arm - 30 - 0.5 * d;
    if (nose > 20) { b.wall([[20, y2 - 1.6 * d], [20 + nose, y2 - 0.2 * d]]); b.wall([[1060, y2 - 1.6 * d], [1060 - nose, y2 - 0.2 * d]]); }
    const Fy = y2 + T.arm + T.below, { sch, ny } = funnel(b, c, Fy);
    const path = [[cx, 250], ...T.rows.map((r) => [cx, r.y]), [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, exit: [sch.cx, sch.floorY] };
  }
  const TURN = {
    arm: 112, arms: 4, below: 110,
    rows: [
      { y: 640, xs: [157, 412, 668, 923], rps: 0.3, ph: 0.4 },
      { y: 930, xs: [285, 540, 795], rps: -0.3, ph: 0.4 },
    ],
  };

  // 2 · GEAR WALL (N4, 14 → TOP 10): drei große Zahnräder nebeneinander, darunter zwei weitere. Nachbarn drehen
  // gegenläufig wie ein echtes Getriebe: Zwischen zwei Rädern geht es entweder gemeinsam abwärts (die Murmeln fahren
  // in den Zahnlücken mit, jede Lücke nimmt eine) oder gemeinsam aufwärts (ein Springbrunnen, der sie zurückwirft).
  // An den Wänden bleibt neben den Rädern ein offener Schacht. Darunter ein Trichter in die Schleuse.
  // Maße: neben jedem Rad entweder kein Durchgang oder ein Schacht von gut einer Murmelbreite (G.gap), nichts dazwischen.
  function ctGears(b, c) {
    const d = c.d, cx = 540, [x0, y0] = c.prev.exit, G = GEAR;
    const yA = y0 + G.top, yB = yA + G.dy;
    // Reihe A: links im Uhrzeigersinn, Mitte dagegen, rechts wieder mit; zwischen links und Mitte geht es abwärts
    G.rowA.forEach((x, i) => b.wheel({ x, y: yA, R: G.R, hubR: G.hub, paddles: G.teeth, rps: G.rps * (i % 2 ? -1 : 1), gear: true }));
    // Reihe B: Die Außenseiten laufen abwärts, in der Mitte der Springbrunnen
    G.rowB.forEach((x, i) => b.wheel({ x, y: yB, R: G.R, hubR: G.hub, paddles: G.teeth, rps: G.rps * (i % 2 ? 1 : -1), gear: true }));
    // Abweiser an den Wänden neben der unteren Reihe: führen an die abwärts laufende Seite, Schacht G.gap breit
    const nose = G.rowB[0] - G.R - G.gap - b.rad - 20;
    b.wall([[20, yB - 2.6 * d], [20 + nose, yB - 0.9 * d]]); b.wall([[1060, yB - 2.6 * d], [1060 - nose, yB - 0.9 * d]]);
    const Fy = yB + G.R + G.below, { sch, ny } = funnel(b, c, Fy);
    const path = [[x0, y0 + 10], [cx, yA - G.R - d], [cx, yB], [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }
  const GEAR = { R: 140, hub: 68, teeth: 8, rps: 0.16, top: 320, dy: 350, below: 120, gap: 80, rowA: [240, 540, 840], rowB: [375, 705] };

  // 3 · PENDULUMS (N5, 10 → TOP 7, Sturz zählt): ein breites Deck nach rechts (8°) mit zwei Löchern über einem
  // Gefängnis, darüber drei große Pendel. Ein Treffer wirft zurück oder ins Loch. Nach trapsAt Stürzen fahren Deckel
  // in die Löcher und die Pendel parken. Am Ende des Decks fällt man rechts auf die Rampe nach links in die Schleuse.
  function ctPendulums(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, P = PEND, k = tand(P.slope);
    const yD = y0 + P.top, D = (x) => yD + (x - 30) * k, xe = P.end;
    // Deck in drei Stücken, dazwischen die Löcher
    let x = 30;
    for (const h of P.holes) { b.track([[x, D(x)], [h - P.holeW / 2, D(h - P.holeW / 2)]]); x = h + P.holeW / 2; }
    b.track([[x, D(x)], [xe, D(xe)]]);
    for (const h of P.holes) b.lid({ x0: h - P.holeW / 2, y0: D(h - P.holeW / 2), x1: h + P.holeW / 2, y1: D(h + P.holeW / 2), drop: 2.2 * d });
    // Gefängnis unter dem Deck: unsichtbarer Grund (3° nach links), Wände nur für Gefangene (Maske 4) bzw. beide (5)
    const xw = xe + 4, jail = (px) => yD + P.jail + (xw - px) * tand(3);
    b.track([[30, jail(30)], [xw, jail(xw)]], { hidden: true, rest: 0.1, fric: 0.5, mask: 5 });
    b.track([[xw, D(xe) + 8], [xw, jail(xw)]], { hidden: true, mask: 5 });
    b.track([[30, D(30) - 20], [30, jail(30)]], { hidden: true, mask: 4 });
    // Gruben unter dem ganzen Deck in vier überlappenden Stücken (das Deck ist geneigt, eine Grube ist ein Rechteck).
    // Nur unter den Löchern reichte nicht: Ein Pendel fegt Murmeln schräg ins Loch; sie flogen seitlich an der Grube
    // vorbei, lagen ungezählt im Gefängnis und brauchten Anstöße (2 von 16 Läufen).
    const xp = xe - 0.3 * d, wp = (xp - 30) / 4;
    for (let i = 0; i < 4; i++) { const pa = 30 + i * wp - (i ? 40 : 0), pb = 30 + (i + 1) * wp; b.pit(pa, pb, D(pa) + 14, jail(pb) - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true }); }
    b.decor.push({ kind: 'jail', x0: 30, x1: xw, ya: D(30), yb: D(xw), ja: jail(30), jb: jail(xw) });
    // Pendel: Drehpunkt über dem Deck, der Kopf streift knapp über die Bahn
    P.pend.forEach(([px, ph], i) => {
      const L = P.L, py = D(px) - b.rad - 0.2 * d - 0.42 * d - L;
      b.hammer({ px, py, L, amp: P.amp, period: P.period, phase: ph + i * 0, headW: 1.5 * d, headR: 0.42 * d });
    });
    // Rampe unter dem Gefängnis von der rechten Wand nach links (10°) in die Schleuse
    const kR = tand(10), yR = jail(xw) + 150, ramp = (px) => yR + (1050 - px) * kR, ex = 680;
    b.track([[1050, ramp(1050)], [ex, ramp(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: ramp(ex), dir: -1, slope: 10, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, D(x0) - o], [xe - 0.3 * d, D(xe - 0.3 * d) - o], [990, ramp(990) - o], [ex + 0.5 * d, ramp(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }
  const PEND = { slope: 8, top: 620, end: 930, holes: [400, 700], holeW: 100, jail: 330, L: 330, amp: 0.8, period: 2.4, pend: [[250, 0], [550, 0.8], [840, 1.6]] };

  register({
    ...LEVELS.trapkamin, id: 'clocktower', title: 'CLOCK TOWER', hook: 'PICK YOUR MARBLE!', rules: { ...LEVELS.trapkamin.rules },
    field: null, cast: 'league24', look: 'clockHoch',
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 6980 },   // Ziellinie bei y 6304 bis 6472, Abstand wie im TRAP TOWER
    gold: [540, 6388, 1100],
    quota: [14, 10, 7, 1],
    sections: [
      { id: 'turnstiles', title: 'TURNSTILE ROW', world: 'petrol', build: ctTurnstiles },
      { id: 'gears', title: 'GEAR WALL', world: 'forest', build: ctGears },
      { id: 'pendulums', title: 'PENDULUMS', world: 'dusk', hazard: true, trapsAt: 2, build: ctPendulums },
      { id: 'final', title: 'STRIKE TWELVE', world: 'gold', build: part('trapkamin', 'final') },
    ],
    menu: 'Spieltag 1 · Clock Tower (Short, in Arbeit)',
  });
  Object.assign(EBS.KnockoutLevels, { CLOCK: { TURN, GEAR, PEND } });
})(typeof window !== 'undefined' ? window : globalThis);
