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
    T.rows.forEach((row) => row.xs.forEach((x, i) => b.turnstile({ x, y: row.y, arm: T.arm, arms: T.arms, rps: row.rps * (i % 2 ? -1 : 1), phase: row.ph * i, warp: true })));
    // Abweiser an den Wänden neben der Dreier-Reihe, sonst fiele man an der Wand vorbei
    const y2 = T.rows[1].y, nose = T.rows[1].xs[0] - T.arm - 30 - 0.5 * d;
    if (nose > 20) { b.wall([[20, y2 - 1.6 * d], [20 + nose, y2 - 0.2 * d]]); b.wall([[1060, y2 - 1.6 * d], [1060 - nose, y2 - 0.2 * d]]); }
    // Dritte Reihe (Bauplan B7): Mit zwei Reihen war die Etappe nach 6,5 s vorbei, das volle Feld zu kurz im Bild
    const yL = T.rows[T.rows.length - 1].y, Fy = yL + T.arm + T.below, { sch, ny } = funnel(b, c, Fy);
    // U1 STICKY (Bauplan B7): rosa Kaugummi auf dem linken Trichter. Wer links herunterkommt und darauf landet, kriecht
    // ein Stück; die rechte Seite ist frei.
    const fy = (x) => Fy + (x - 30) * tand(12), G = T.gum;
    b.sticky({ ax: G.x0, ay: fy(G.x0), bx: G.x1, by: fy(G.x1), max: G.max });
    b.sign(G.sign, fy(G.sign) - 6, 'WET PAINT', { size: 17, h: 40 });   // Schild mit Witz (J14)
    const path = [[cx, 250], ...T.rows.map((r) => [cx, r.y]), [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, exit: [sch.cx, sch.floorY] };
  }
  const TURN = {
    arm: 112, arms: 4, below: 110,
    rows: [
      { y: 640, xs: [157, 412, 668, 923], rps: 0.3, ph: 0.4 },
      { y: 930, xs: [285, 540, 795], rps: -0.3, ph: 0.4 },
      { y: 1220, xs: [157, 412, 668, 923], rps: 0.3, ph: 0.4 },
    ],
    gum: { x0: 150, x1: 290, max: 150, sign: 96 },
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
    // G1 SHORTCUT (Bauplan B3): goldenes Rohr im linken Schacht neben dem unteren Rad. Dort kommen sechs von zehn
    // Murmeln vorbei (gemessen; an der Wand selbst kaum eine). Wer bei grüner Lampe ankommt, fährt durchs Rohr am Rad
    // vorbei und schießt unten auf den Trichter. Danach ist das Rohr 1,6 s zu (rote Lampe).
    const S = G.tube, fy = (x) => Fy + (x - 30) * tand(12);
    b.grabber({ mode: 'carry', path: [[S.x, yB - S.up], [S.wall, yB + 70], [S.wall, yB + 185], [S.out, fy(S.out) - 46]], reach: S.reach * d, dur: S.dur, cool: S.cool, out: S.v, label: 'SHORTCUT' });
    const path = [[x0, y0 + 10], [cx, yA - G.R - d], [cx, yB], [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }
  const GEAR = { R: 140, hub: 68, teeth: 8, rps: 0.16, top: 320, dy: 350, below: 120, gap: 80, rowA: [240, 540, 840], rowB: [375, 705],
    tube: { x: 190, up: 30, wall: 84, out: 250, reach: 0.85, dur: 0.6, cool: 1.6, v: [460, 140] } };

  // 3 · PENDULUMS (N5, 10 → TOP 7, Sturz zählt): Das Feld fällt zweimal durch ein Pendel hindurch.
  //   Sims A (nach rechts) → Fallraum mit Pendel A → Sims B (von der rechten Wand nach links) → Fallraum mit Pendel B
  //   → Deck C (von der linken Wand nach rechts) → Rampe in die Schleuse.
  // Die Pendel schwingen den ganzen Abschnitt durch und stoßen immer, Stab und Kopf (B1, Rückmeldung des Nutzers).
  // Ein Treffer schlägt die fallende Murmel zur Seite: zurück auf den Sims (Zeit verloren) oder weit an die Wand.
  // Dort hat der nächste Boden ein Loch über einer kleinen Zelle (Sturz zählt). Nach trapsAt Stürzen schließen Deckel.
  // Messung zum ersten Umbau: Pendel, die knapp über einem Deck schwingen, sind eine Wand. In 20 von 20 Läufen kam
  // niemand durch (Zeitgrenze), bei jeder Neigung (12° bis 25°) und jedem Takt (2 bis 3 s): Wer in den Schwung rollt,
  // wird zurückgeschlagen und kommt im selben Takt wieder. Im freien Fall zieht die Schwerkraft jede Murmel durch.
  function ctPendulums(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, P = PEND, o = 0.7 * d, Q = P.pend;
    const kA = tand(P.A.slope), kB = tand(P.B.slope), kC = tand(P.C.slope);
    // Sims A mit Rückwand
    const yA = (x) => y0 + P.A.y + (x - P.A.x0) * kA, a1 = P.A.x1;
    b.track([[P.A.x0, yA(P.A.x0)], [a1, yA(a1)]]);
    b.wall([[P.A.x0, yA(P.A.x0)], [P.A.x0, yA(P.A.x0) - 1.6 * d]]);
    // Sims B: Loch an der rechten Wand, dann nach links bis b1
    const yB0 = yA(a1) + P.B.drop, B = (x) => yB0 + (1050 - x) * kB, hB = 1050 - P.B.hole, b1 = P.B.x1;
    b.track([[hB, B(hB)], [b1, B(b1)]]);
    b.sign(1050 - P.B.sign[0], B(hB) - P.B.sign[1], 'MIND THE GAP', { size: 16, h: 6 });   // Schild mit Witz (J14), an der Wand über dem Loch
    // Deck C: Loch an der linken Wand, dann nach rechts bis xe
    const yC0 = B(b1) + P.C.drop, C = (x) => yC0 + (x - 30) * kC, hC = 30 + P.C.hole, xe = P.C.end;
    b.track([[hC, C(hC)], [xe, C(xe)]]);
    // Pendel im Fallraum: Der Kopf schwingt 2,6 Murmeln über dem Boden darunter, der Stab kreuzt die Fallbahn
    const pend = (px, floorY, ph) => {
      const py = floorY - b.rad - Q.clear * d - 0.42 * d - Q.L;
      b.hammer({ px, py, L: Q.L, amp: Q.amp, period: Q.period, phase: ph, headW: Q.headW * d, headR: 0.42 * d, keep: true, rod: Q.rod });
    };
    pend(Q.ax, B(Q.ax), 0); pend(Q.bx, C(Q.bx), Q.period * 0.37);
    // Rampe von der rechten Wand nach links (10°) in die Schleuse
    const kR = tand(10), yR = C(xe) + P.rampDrop, ramp = (px) => yR + (1050 - px) * kR, ex = 680;
    b.track([[1050, ramp(1050)], [ex, ramp(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: ramp(ex), dir: -1, slope: 10, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    // N20 CUCKOO DOORS (Bauplan B3): drei Türchen in der Rückwand, eines je Boden. Im Takt geht reihum eines auf; die
    // Murmel davor ist raus. Höchstens ein Fang je Rennen; er zählt wie ein Sturz zu trapsAt. Reihenfolge und Versatz
    // nach Seed. Steht am Ende des Abschnitts, damit der Zufall der Teile davor gleich bleibt.
    const K = P.cuckoo, mc = b.rad + c.r, spots = [[K.xa, yA(K.xa) - mc], [K.xb, B(K.xb) - mc], [K.xc, C(K.xc) - mc]], order = [0, 1, 2];
    for (let i = 2; i > 0; i--) { const j = Math.floor(b.rng.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    b.grabber({ mode: 'out', spots, order, period: K.period, phase: K.phase + b.rng.next() * K.period, warn: 0.6, open: 0.5, reach: K.reach * d, how: 'cuckoo', max: 1, dur: 0.35 });
    // N38 MYSTERY BOX (Bauplan B4): goldene Kiste am Ende von Sims B (am Ende von Sims A käme die Meldung noch in die
    // Karte der Etappe). Die Erste, die dort vom Sims fällt, öffnet sie. Eine
    // von vier Folgen nach Seed: Pendel doppelt so schnell, Löcher zu, der Kuckuck dreht durch, nur Konfetti.
    // Verworfen nach Messung: „Pendel stehen still“. Ein stehender Stab versperrte den Fallraum, das Feld staute sich
    // auf Sims A und brauchte Anstöße (4 von 40 Läufen).
    const bx = b1 - P.box.dx, by = B(b1) + P.box.dy;
    b.trigger({ x0: bx - P.box.w, y0: by - P.box.h, x1: bx + P.box.w, y1: by + P.box.h, title: 'MYSTERY BOX!', outcomes: P.box.outcomes });
    // Löcher (Bauplan B5): je Rennen eine von vier Fassungen nach Seed. Steht am Ende, siehe oben.
    //   escape  Zelle A hat eine Falltür: G3 SECOND CHANCE. Die Gefangene fällt nach delay Sekunden an der rechten Wand
    //           hinunter auf die Rampe und liegt damit wieder vorn. (Unter Zelle B liegt die Schleuse, dort geht das nicht.)
    //   trampA  im Loch A liegt ein Trampolin statt der Zelle: G4 BOUNCED BACK, kein Aus in diesem Loch
    //   trampB  dasselbe im Loch B
    //   plain   zwei Zellen ohne Extras
    const V = P.holes, u = b.rng.next(), mode = u < V.escape ? 'escape' : u < V.escape + V.tramp ? 'trampA' : u < V.escape + 2 * V.tramp ? 'trampB' : 'plain';
    const hole = (xa, xb, top, wallX, kind, lid) => {
      const inner = wallX === xa ? xb : xa, sgn = wallX === xa ? 1 : -1;
      if (kind === 'tramp') {
        // Schräg zur offenen Seite: wirft zurück auf den Boden neben dem Loch. Kein Deckel, das Loch bleibt harmlos offen.
        // Flach unter dem Boden (depth 64): Lag es eine Murmel tief (100) und 20° schräg, prallte der Wurf an die
        // Lochkante und das Feld sammelte sich im Loch (6 von 40 Läufen mit festsitzenden Murmeln).
        const ty = top + V.depth;
        b.track([[inner, top + 18], [inner, ty + 34]]);
        b.trampoline({ x: (xa + xb) / 2, y: ty, w: xb - xa - 16, ang: sgn * V.ang, kick: V.kick });
        b.luckSpot({ x0: xa, y0: top + 6, x1: xb, y1: ty + 20, label: 'BOUNCED BACK' });
        return;
      }
      // Zelle: unsichtbarer Grund und Wände für Gefangene (Maske 4) bzw. beide (5); eine Grube; Deckel fürs Loch
      const fy = top + P.cell;
      // Der Deckel ist dünner als die Bahn (0,8-fach). Seine Oberkante liegt darum 0,2 Bahnstärken höher, sonst blieb
      // eine langsame Murmel an der Stufe zur Bahn liegen (2 von 40 Läufen mit Anstoß).
      b.lid({ ...lid, y0: lid.y0 - 0.2 * b.rad, y1: lid.y1 - 0.2 * b.rad, drop: 2.2 * d });
      b.track([[xa, fy], [xb, fy]], { hidden: true, rest: 0.1, fric: 0.5, mask: kind === 'escape' ? 4 : 5 });
      b.track([[inner, top + 18], [inner, fy]], { hidden: true, mask: 5 });
      b.track([[wallX, top - 20], [wallX, fy]], { hidden: true, mask: 4 });
      b.pit(Math.min(xa, xb) + (wallX === xa ? -2 : 4), Math.max(xa, xb) + (wallX === xa ? -4 : 2), top + 14, fy - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
      b.decor.push({ kind: 'jail', x0: xa, x1: xb, ya: top, yb: top, ja: fy, jb: fy, style: P.jail });
      if (kind === 'escape') b.release({ x0: xa, y0: top, x1: xb, y1: fy + 6, delay: V.delay });
    };
    hole(hB - 10, 1050, B(hB), 1050, mode === 'trampA' ? 'tramp' : mode === 'escape' ? 'escape' : 'cell', { x0: hB, y0: B(hB), x1: 1050, y1: B(1050) });
    hole(30, hC + 10, C(hC), 30, mode === 'trampB' ? 'tramp' : 'cell', { x0: 30, y0: C(30), x1: hC, y1: C(hC) });
    const path = [[x0, y0 + 10], [x0, yA(x0) - o], [a1, yA(a1) - o], [a1 + 220, B(a1 + 220) - o], [b1, B(b1) - o], [b1 - 220, C(b1 - 220) - o],
      [xe - 0.3 * d, C(xe - 0.3 * d) - o], [990, ramp(990) - o], [ex + 0.5 * d, ramp(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }
  const PEND = {
    A: { x0: 330, x1: 650, y: 200, slope: 10 },
    B: { x1: 430, drop: 330, slope: 8, hole: 105, sign: [64, 150] },
    C: { drop: 330, slope: 12, end: 930, hole: 105 },
    pend: { L: 300, amp: 0.75, period: 1.7, rod: 9, headW: 0.6, clear: 2.6, ax: 800, bx: 280 },
    cell: 170, rampDrop: 200, jail: 'clock',   // Gefängnis: 'clock' = Uhrgehäuse mit Mützen (B6, Fassung B, vom Nutzer gewählt am 05.12.), '' = schlicht (A)
    holes: { escape: 0.35, tramp: 0.25, depth: 64, ang: 12, kick: 900, delay: 2.0 },
    cuckoo: { xa: 520, xb: 640, xc: 620, period: 1.4, phase: 0.6, reach: 1.1 },
    box: { dx: 70, dy: 30, w: 60, h: 70, outcomes: [
      { id: 'double', text: 'DOUBLE SPEED!', target: 'hammer', k: 2, dur: 5 },
      { id: 'safe', text: 'HOLES CLOSED!', close: 'lid' },
      { id: 'frenzy', text: 'CUCKOO FRENZY!', target: 'grabber', k: 3, dur: 6 },
      { id: 'confetti', text: 'JUST CONFETTI!' },
    ] },
  };

  register({
    ...LEVELS.trapkamin, id: 'clocktower', title: 'CLOCK TOWER', hook: 'PICK YOUR MARBLE!', rules: { ...LEVELS.trapkamin.rules },
    // Vom Nutzer an Stopp 1 gewählt (05.12.2026): Anzeige A (hud 'liga', kleine Karten am Ort), Teile B (parts 'fine')
    field: null, cast: 'league24', look: 'clockHoch', hud: 'liga', parts: 'fine', gags: true, words: ['TICK', 'TOCK', 'CLANK', 'BONK'],
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 7565 },   // Ziellinie bei y 6889 bis 7057, Abstand wie im TRAP TOWER
    gold: [540, 6973, 1100],
    quota: [14, 10, 7, 1],
    sections: [
      // hurry (Bauplan B4, S1 HURRY UP!): Sind nur noch zwei Plätze frei, laufen die Teile der Etappe so viel schneller.
      // Nur an der GEAR WALL: an jeder Etappe wäre es dreimal dieselbe Einblendung in 40 Sekunden
      // tags (T8, Bauplan Abschnitt 2): Was die Etappe enthält; scripts/knockout-variety.mjs prüft damit die Pflichten
      { id: 'turnstiles', title: 'TURNSTILE ROW', world: 'petrol', build: ctTurnstiles,
        tags: { out: ['late'], luck: [], bad: ['sticky'], gag: ['wetpaint', 'words', 'phew'], event: '' } },
      { id: 'gears', title: 'GEAR WALL', world: 'forest', hurry: 1.5, build: ctGears,
        tags: { out: ['late'], luck: ['shortcut'], bad: [], gag: ['dizzy', 'words', 'phew'], event: 'hurry' } },
      { id: 'pendulums', title: 'PENDULUMS', world: 'dusk', hazard: true, trapsAt: 2, build: ctPendulums,
        tags: { out: ['late', 'fell', 'cuckoo'], luck: ['secondchance', 'bounce'], bad: ['pendulum'], gag: ['prisoners', 'cuckoocall', 'mindthegap'], event: 'mysterybox' } },
      // Finale vorerst aus dem TRAP TOWER (Drehbühne mit Einstieg durch die Lücken); ein eigenes Finale folgt später
      { id: 'final', title: 'STRIKE TWELVE', world: 'gold', build: part('trapkamin', 'final'),
        tags: { out: [], luck: [], bad: ['turntable'], gag: ['words'], event: '' } },
    ],
    premiere: ['cuckoo', 'shortcut', 'mysterybox', 'secondchance', 'sticky'],   // Teile, die es vorher nicht gab (T8)
    menu: 'Spieltag 1 · Clock Tower (Short, in Arbeit)',
  });
  Object.assign(EBS.KnockoutLevels, { CLOCK: { TURN, GEAR, PEND } });
})(typeof window !== 'undefined' ? window : globalThis);
