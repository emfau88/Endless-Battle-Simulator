/* Marble Knockout · Murmel-Liga, Galerie der neuen Teile, Bündel 2 (Bauplan vom 05.12.2026, Welle 2: B12 bis B14).
 *
 * Wie gallery-liga.js: Jedes Teil ist eine Bauanleitung part(b, c, y0) ab der Höhe, an der das Feld ankommt, und wird
 * als eigenes Level lg-<teil> angemeldet (Startregal, Zulauf, das Teil, Trichter und Schleuse, Auffangbecken). Die Teile
 * kommen in dieselbe Liste EBS.KnockoutLigaParts.PARTS, damit Probe-Türme und Tests sie wie die übrigen finden.
 *   B12 Charge B  Greifer in vielen Gesichtern (Greifarm, Ufo, Rüssel, Truhe, Frosch, Kran, Haken, Rohrpost, Leitern)
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const G = EBS.KnockoutLigaParts;
  const { CX, X0, X1, T, feedLeft } = G;

  /** Rampe von der Wand bei xa bis xb (Gefälle slope Grad) ab Höhe y; gibt die Höhe bei x zurück. */
  const rampY = (xa, y, slope) => (x) => y + Math.abs(x - xa) * tand(slope);

  // ----------------------------------------------------------------------------------------------- B12 · Charge B
  // Greifer (T2) in vielen Gesichtern. mode 'out': Im Takt greift der Kopf an einer Stelle zu, wer am nächsten liegt, ist
  // raus und wird weggetragen (away). mode 'carry': Wer den Eingang berührt, wird getragen und wieder losgelassen.

  /** THE CLAW (N24, A13): Das Feld rollt über ein langes, flaches Deck. Darüber fährt ein Greifarm wie im
   *  Spielzeugautomaten an einer Schiene, senkt sich im Takt, packt die nächste Murmel und lässt sie oben rechts in die
   *  Preiskiste fallen. Nach trapsAt Fängen hängt er still. */
  function claw(b, c, y0) {
    const d = c.d, r = c.r, Z = CHARGE_B.claw, feed = feedLeft(b, d, y0);
    const top = feed.yEnd + Z.drop * d, D = rampY(X0, top, Z.slope), xe = X1 - 2.3 * d, yr = top - Z.rail * d;
    b.track([[X0, D(X0)], [xe, D(xe)]]);
    const spots = Z.at.map((x) => [x, D(x) - b.rad - r]), prize = [X1 - 1.7 * d, yr + 0.5 * d];
    b.grabber({ mode: 'out', spots, order: Z.order, period: Z.period, warn: Z.warn, open: Z.open, reach: Z.reach * d, how: 'claw', max: Z.max, dur: 0.3,
      away: spots.map(([x]) => [[x, yr + 1.4 * d], [prize[0], yr + 1.4 * d], [prize[0], prize[1] + 0.4 * d]]), awayDur: Z.carry, skin: 'claw',
      look: { rail: [X0 + 0.6 * d, X1 - 0.6 * d, yr], prize, box: [[X0, yr], [X1, yr]] } });
    b.sign(X0 + 2.6 * d, top - 1.5 * d, 'THE CLAW', { size: 18, h: 8 });
    const Fy = D(xe) + 2.4 * d;
    return { Fy, path: [...feed.path, [X0 + 0.7 * d, D(X0) - 1.4 * d], [xe - d, D(xe - d) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] };
  }

  /** UFO (A14): Nagelwand, über der ein kleines Ufo schwebt. Im Takt fliegt es zu einer Stelle, der Lichtkegel wird
   *  hell, und wer darin ist, wird hochgezogen (ABDUCTED). */
  function ufo(b, c, y0) {
    const d = c.d, Z = CHARGE_B.ufo, top = y0 + 90;
    b.pegField({ x0: Z.px, y0: top, cols: 9, rows: Z.rows, dx: Z.dx, dy: Z.dy, rad: 0.17 * d });
    const spots = Z.at.map(([i, j]) => [Z.px + (i + 0.5) * Z.dx, top + (j + 0.5) * Z.dy]);
    const hover = Z.hover * d;
    b.grabber({ mode: 'out', spots, order: Z.order, period: Z.period, warn: Z.warn, open: Z.open, reach: Z.reach * d, how: 'ufo', max: Z.max, dur: 0.25,
      away: spots.map(([x, y]) => [[x, y - hover + 0.3 * d]]), awayDur: Z.lift, skin: 'ufo',
      look: { hover, box: spots.map(([x, y]) => [x, y - hover - d]) } });
    b.sign(X0 + 2.4 * d, top - 1.4 * d, 'UFO', { size: 18, h: 8 });
    const Fy = top + Z.rows * Z.dy + 40;
    return { Fy, path: [[CX, y0 + 10], [CX, top], [CX, Fy - d]] };
  }

  /** Zickzack aus n Rampen ab y (die erste nach rechts, mit dir0 -1 nach links); je Rampe ruft at(i, R, xa, xb, dir)
   *  für Teile darauf. */
  function zigzag(b, d, y, n, slope, drop, at, dir0 = 1) {
    const gap = 2.3 * d, path = [];
    for (let i = 0; i < n; i++) {
      const dir = (i % 2 ? -1 : 1) * dir0, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - gap : X0 + gap, R = rampY(xa, y, slope);
      b.track([[xa, R(xa)], [xb, R(xb)]]);
      if (at) at(i, R, xa, xb, dir);
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d], [dir > 0 ? X1 - 1.2 * d : X0 + 1.2 * d, R(xb) + d]);
      y = R(xb) + drop * d;
    }
    return { y, path };
  }

  /** VACUUM (A15): drei Rampen im Zickzack; oben rechts steht ein Staubsauger, sein Rüssel schwenkt im Takt über die
   *  Bahn und saugt eine ein. Man sieht sie durch den Schlauch zur Maschine wandern (VACUUMED). Kurze Fassung
   *  (o.short, COZY TOWER): Werte aus vac.short, zwei Rampen, der Rüssel greift öfter. */
  function vacuum(b, c, y0, o) {
    const d = c.d, r = c.r, Z = o && o.short ? { ...CHARGE_B.vac, ...CHARGE_B.vac.short } : CHARGE_B.vac, spots = [];
    const zz = zigzag(b, d, y0 + 60, Z.n || 3, Z.slope, Z.drop, (i, R, xa, xb, dir) => {
      for (const q of Z.at[i]) { const x = xa + dir * q * (X1 - X0); spots.push([x, R(x) - b.rad - r]); }
    });
    const mach = [X1 - 1.9 * d, y0 - 0.2 * d];
    b.grabber({ mode: 'out', spots, order: Z.order, period: Z.period, warn: Z.warn, open: Z.open, reach: Z.reach * d, how: 'vacuum', max: Z.max, dur: 0.22,
      away: spots.map(([x, y]) => [[x, y - 2.2 * d], [(x + mach[0]) / 2, Math.min(y - 3 * d, mach[1] + 2 * d)], [mach[0], mach[1] + 0.9 * d]]), awayDur: Z.suck, skin: 'vacuum',
      look: { mach, box: [mach] } });
    b.sign(X0 + 2.4 * d, y0 + 60 - 1.2 * d, 'VACUUM', { size: 18, h: 8 });
    const Fy = zz.y - (Z.drop - 1.6) * d;
    return { Fy, path: [[CX, y0 + 10], ...zz.path, [CX, Fy - d]] };
  }

  /** Maul (A16): drei Rampen im Zickzack; in den Ecken, wo das Feld auf die nächste Rampe fällt, sitzt eine Truhe
   *  (EATEN BY THE CHEST) oder ein Frosch auf einem Seerosenblatt (CAUGHT BY THE FROG). Das Maul geht im Takt auf und
   *  schnappt zu; der Frosch holt mit der Zunge auch eine weiter entfernte. Danach ein kleines Bäuerchen (J16). */
  function mouth(face) {
    return (b, c, y0) => {
      const d = c.d, r = c.r, Z = CHARGE_B[face], spots = [];
      const zz = zigzag(b, d, y0 + 60, 3, Z.slope, Z.drop, (i, R, xa, xb, dir) => {
        if (i === 0) return;
        const x = xa + dir * Z.in * d;
        spots.push([x, R(x) - b.rad - r]);
      });
      b.grabber({ mode: 'out', spots, order: Z.order, period: Z.period, warn: Z.warn, open: Z.open, reach: Z.reach * d, how: face, max: Z.max, dur: Z.dur,
        skin: face, look: { side: spots.map(([x]) => (x < CX ? -1 : 1)) } });
      b.sign(X0 + 2.4 * d, y0 + 60 - 1.2 * d, face === 'frog' ? 'THE FROG' : 'THE CHEST', { size: 18, h: 8 });
      const Fy = zz.y - (Z.drop - 1.6) * d;
      return { Fy, path: [[CX, y0 + 10], ...zz.path, [CX, Fy - d]] };
    };
  }

  /** HELPING HAND (G11): Das Feld rollt nach links und fällt in einen langen Zickzack aus fünf kurzen Rampen hinter einer
   *  Trennwand. Ein goldener Kran packt, wer gerade durch die Lücke am Ende des Zulaufs fällt, und hebt sie über die Wand
   *  bis über den Trichter (Abkürzung, HELPING HAND). Danach braucht er einen Moment, bis er wieder bereit ist. */
  function helpingHand(b, c, y0) {
    const d = c.d, Z = CHARGE_B.hand, feed = feedLeft(b, d, y0), xw = X0 + Z.wall * d, gap = 2.0 * d;
    let y = feed.yEnd + 2.4 * d, Rl = null;
    const path = [...feed.path];
    for (let i = 0; i < Z.n; i++) {
      const last = i === Z.n - 1, dir = i % 2 ? -1 : 1, xa = dir > 0 ? X0 : xw, xb = last ? X1 - 2.3 * d : dir > 0 ? xw - gap : X0 + gap, R = rampY(xa, y, Z.slope);
      b.track([[xa, R(xa)], [xb, R(xb)]]);
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d]);
      if (!last) path.push([dir > 0 ? xw - 1.0 * d : X0 + 1.1 * d, R(xb) + d]);
      y = R(xb) + Z.drop * d; Rl = R;
    }
    // Trennwand: von unter dem Zulauf bis gut eine Murmel über der letzten Rampe (die unter ihr nach rechts weiterläuft)
    b.wall([[xw, feed.yEnd + 1.2 * d], [xw, Rl(xw) - 1.5 * d]]);
    const Fy = y - (Z.drop - 1.6) * d;
    // Kran: Haken wartet in der Lücke unter dem Zulauf, trägt hoch, über die Wand und senkt sich über dem Trichter
    const pk = [X0 + 0.75 * d, feed.yEnd + 0.5 * d], hi = feed.yEnd - 0.6 * d, dx = X1 - 3.4 * d;
    b.grabber({ mode: 'carry', path: [pk, [pk[0] + 0.5 * d, hi], [xw + 2 * d, hi - 0.6 * d], [dx, hi], [dx, Fy - 3.2 * d]], reach: Z.reach * d, dur: Z.dur, cool: Z.cool,
      out: [0, 120], skin: 'crane', label: 'HELPING HAND', look: { rail: [pk[0] - 0.6 * d, dx + 0.9 * d, hi - 1.8 * d], box: [[pk[0], hi - 2.6 * d], [dx, hi - 2.6 * d]] } });
    b.sign(X1 - 2.6 * d, Fy - 5.2 * d, 'HELPING HAND', { size: 18, h: 8 });
    path.push([X1 - 1.2 * d, Fy - d]);
    return { Fy, path };
  }

  /** CABLE HOOKS (N36): Das Feld rollt eine lange Bahn nach rechts hinab. Darüber läuft ein Seil mit vier Haken: Wer
   *  unter einem freien Haken durchrollt, wird mitgenommen, über die Trennwand getragen und in den Schacht rechts
   *  gesetzt (Abkürzung, HOOKED). Der rote Haken lässt früh los und bringt seine Murmel zurück an den Anfang (LET GO!).
   *  Die anderen nehmen den Zickzack. Jeder Haken braucht nach einer Fahrt einen Moment, bis er wieder unten ist. */
  function cableHooks(b, c, y0) {
    const d = c.d, r = c.r, Z = CHARGE_B.hooks, feed = feedLeft(b, d, y0), xs = X1 - 2.4 * d;
    const top = feed.yEnd + Z.down * d, R1 = rampY(X0, top, Z.slope), x1 = xs - 2.3 * d, on = (x) => R1(x) - b.rad - r;
    b.track([[X0, R1(X0)], [x1, R1(x1)]]);
    // Umweg zwischen linker Wand und Schacht: eine Rampe nach links; der Schacht rechts endet auf dem Trichter
    const yA = R1(x1) + Z.drop * d, RA = rampY(xs, yA, Z.slope2), xa1 = X0 + 2.3 * d;
    b.track([[xs, RA(xs)], [xa1, RA(xa1)]]);
    b.wall([[xs, R1(x1) - Z.wallUp * d], [xs, RA(xs)]]);
    const yc = top - Z.cable * d;
    Z.at.forEach((x, i) => {
      const red = Z.red === i, p = [x, on(x)];
      const pth = red ? [p, [x, yc + 0.6 * d], [X0 + 2.2 * d, yc + 0.6 * d], [X0 + 2.2 * d, on(X0 + 2.2 * d) - 0.8 * d]]
        : [p, [x, yc + 0.6 * d], [X1 - 1.2 * d, yc + 0.6 * d], [X1 - 1.2 * d, yc + 2.2 * d]];
      b.grabber({ mode: 'carry', path: pth, reach: Z.reach * d, dur: red ? Z.durRed : Z.dur, cool: Z.cool, out: [red ? 80 : 0, 60],
        skin: 'hook', note: red ? 'bad' : 'luck', label: red ? 'LET GO!' : 'HOOKED', look: { red, cable: yc, wire: i === 0 ? [X0 + 1.4 * d, X1 - 1.4 * d] : null, box: [[X0, yc - d], [X1, yc - d]] } });
    });
    const Fy = RA(xa1) + 2.4 * d;
    b.sign(X0 + 2.8 * d, yc - 0.9 * d, 'CABLE HOOKS', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + 0.7 * d, R1(X0) - 1.4 * d], [x1 - d, R1(x1 - d) - 0.7 * d], [xs - 1.2 * d, R1(x1) + d],
      [xa1 + d, RA(xa1 + d) - 0.7 * d], [X0 + 1.2 * d, Fy - d]] };
  }

  /** TUBE MAIL (N21): lange Bahn nach rechts mit drei gläsernen Rohren; man sieht, wo sie enden. EXPRESS führt bis über
   *  den Trichter, RETURN TO SENDER zurück an den Anfang der Bahn, LOOP einmal im Kreis. Wer an den Rohren vorbeirollt,
   *  nimmt den Zickzack. Jedes Rohr nimmt eine und ist dann kurz zu. */
  function tubeMail(b, c, y0) {
    const d = c.d, r = c.r, Z = CHARGE_B.tube, feed = feedLeft(b, d, y0);
    const top = feed.yEnd + 2.6 * d, R1 = rampY(X0, top, Z.slope), xe = X1 - 2.3 * d;
    b.track([[X0, R1(X0)], [xe, R1(xe)]]);
    const zz = zigzag(b, d, R1(xe) + Z.drop * d, 1, Z.slope2, Z.drop, null, -1);
    const Fy = zz.y - (Z.drop - 1.6) * d, on = (x) => R1(x) - b.rad - r;
    const [xl, xm, xr] = Z.at;
    const tubes = [
      { x: xm, label: 'EXPRESS', note: 'luck', pth: (p) => [p, [p[0] + 0.8 * d, p[1] + 1.4 * d], [X1 - 0.9 * d, p[1] + 2.2 * d], [X1 - 0.9 * d, Fy - 2.6 * d], [X1 - 2.0 * d, Fy - 1.6 * d]], out: [-120, 0], dur: Z.durX },
      { x: xr, label: 'RETURN TO SENDER', note: 'bad', pth: (p) => [p, [p[0] - 0.4 * d, p[1] - 2.2 * d], [X0 + 2.2 * d, R1(X0 + 2.2 * d) - 3.4 * d], [X0 + 2.2 * d, on(X0 + 2.2 * d) - 0.9 * d]], out: [80, 0], dur: Z.durR },
      { x: xl, label: 'LOOP', note: 'bad', pth: (p) => { const R = 1.4 * d, cx = p[0] + 0.4 * d, cy = p[1] - R - 0.2 * d, pts = [p]; for (let a = 0.5; a <= 6.7; a += 0.55) pts.push([cx + R * Math.sin(a), cy + R * Math.cos(a)]); pts.push([p[0] + 1.6 * d, on(p[0] + 1.6 * d) - 0.3 * d]); return pts; }, out: [200, 0], dur: Z.durL },
    ];
    for (const tb of tubes) {
      const p = [tb.x, on(tb.x)];
      b.grabber({ mode: 'carry', path: tb.pth(p), reach: Z.reach * d, dur: tb.dur, cool: Z.cool, out: tb.out, skin: 'glass', label: tb.label, note: tb.note });
    }
    b.sign(X0 + 2.6 * d, top - 1.3 * d, 'TUBE MAIL', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + 0.7 * d, R1(X0) - 1.4 * d], [xe - d, R1(xe - d) - 0.7 * d], [X1 - 1.2 * d, R1(xe) + d], ...zz.path, [CX, Fy - d]] };
  }

  /** SNAKES & LADDERS (N22): fünf Rampen im Zickzack. Goldene Leitern bringen, wer an ihrem Fuß vorbeirollt, zwei Ebenen
   *  tiefer (LADDER, Glück); rosa Schlangen schlucken, wer in ihr Maul rollt, und spucken sie zwei Ebenen höher wieder aus
   *  (SNAKE, Pech). */
  function snakesLadders(b, c, y0) {
    const d = c.d, r = c.r, Z = CHARGE_B.snakes, ramps = [];
    const zz = zigzag(b, d, y0 + 60, 3, Z.slope, Z.drop, (i, R, xa, xb, dir) => ramps.push({ R, xa, xb, dir }));
    const on = (i, q) => { const g = ramps[i], x = g.xa + g.dir * q * (X1 - X0); return [x, g.R(x) - b.rad - r]; };
    for (const [kind, i0, q0, i1, q1] of Z.links) {
      const a = on(i0, q0), e = on(i1, q1), lad = kind === 'ladder';
      const g1 = ramps[i1], mid = lad ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : [(a[0] + e[0]) / 2 + (a[0] < CX ? 1.6 : -1.6) * d, (a[1] + e[1]) / 2];
      b.grabber({ mode: 'carry', path: [a, mid, [e[0], e[1] - 0.8 * d]], reach: Z.reach * d, dur: lad ? Z.durL : Z.durS, cool: lad ? Z.coolL : Z.coolS,
        out: [g1.dir * 160, 0], skin: lad ? 'ladder' : 'snake', label: lad ? 'LADDER' : 'SNAKE', note: lad ? 'luck' : 'bad' });
    }
    b.sign(X0 + 2.8 * d, y0 + 60 - 1.2 * d, 'SNAKES & LADDERS', { size: 18, h: 8 });
    const Fy = zz.y - (Z.drop - 1.6) * d;
    return { Fy, path: [[CX, y0 + 10], ...zz.path, [CX, Fy - d]] };
  }

  const CHARGE_B = {
    claw: { slope: 3.2, drop: 5.0, rail: 3.4, at: [230, 420, 610, 800], order: [0, 2, 1, 3], period: 1.2, warn: 0.55, open: 0.4, reach: 1.6, max: 2, carry: 1.1 },
    ufo: { px: 100, dx: 110, dy: 92, rows: 9, at: [[3, 1], [4, 3], [3, 5], [5, 6]], order: [0, 3, 1, 2], period: 1.0, warn: 0.6, open: 0.35, reach: 2.1, max: 2, hover: 3.2, lift: 1.0 },
    vac: { slope: 15, drop: 2.6, at: [[0.62], [0.3, 0.7], [0.5]], order: [0, 2, 1, 3], period: 1.15, warn: 0.5, open: 0.35, reach: 1.7, max: 2, suck: 1.0,
      short: { n: 2, slope: 17, at: [[0.5], [0.3, 0.72]], order: [0, 2, 1], period: 0.9 } },
    chest: { slope: 15, drop: 2.6, in: 2.2, order: [0, 1], period: 1.2, warn: 0.5, open: 0.4, reach: 1.6, max: 2, dur: 0.3 },
    frog: { slope: 15, drop: 2.6, in: 3.2, order: [0, 1], period: 1.2, warn: 0.5, open: 0.4, reach: 2.4, max: 2, dur: 0.32 },
    hand: { wall: 9.4, n: 3, slope: 19, drop: 2.0, reach: 1.2, dur: 1.5, cool: 0.9 },
    hooks: { down: 2.6, slope: 8, slope2: 21, drop: 2.6, wallUp: 2.0, cable: 2.2, at: [250, 420, 590, 760], red: 2, reach: 1.0, dur: 1.3, durRed: 1.1, cool: 2.6 },
    tube: { slope: 11, slope2: 17, drop: 2.6, at: [300, 560, 820], reach: 1.0, cool: 2.4, durX: 1.6, durR: 1.6, durL: 1.2 },
    snakes: { slope: 17, drop: 2.2, reach: 0.8, coolL: 2.6, coolS: 4.5, durL: 0.9, durS: 1.2,
      links: [['ladder', 0, 0.35, 2, 0.35], ['ladder', 1, 0.62, 2, 0.75], ['snake', 2, 0.55, 1, 0.2], ['snake', 1, 0.33, 0, 0.45]] },
  };

  // ----------------------------------------------------------------------------------------------- Teile und Anmeldung
  const NEW = [
    { id: 'claw', title: 'THE CLAW', batch: 'B12', world: 'night', field: 14, keep: 10, hazard: true, trapsAt: 2, build: claw, tags: T([], [], ['claw', 'late']) },
    { id: 'ufo', title: 'UFO', batch: 'B12', world: 'violet', field: 14, keep: 10, hazard: true, trapsAt: 2, build: ufo, tags: T([], [], ['ufo', 'late']) },
    { id: 'vacuum', title: 'VACUUM', batch: 'B12', world: 'slate', field: 14, keep: 10, hazard: true, trapsAt: 2, build: vacuum, tags: T([], [], ['vacuum', 'late']) },
    { id: 'chest', title: 'THE CHEST', batch: 'B12', world: 'gold', field: 14, keep: 10, hazard: true, trapsAt: 2, build: mouth('chest'), tags: T([], [], ['chest', 'late']) },
    { id: 'frog', title: 'THE FROG', batch: 'B12', world: 'forest', field: 14, keep: 10, hazard: true, trapsAt: 2, build: mouth('frog'), tags: T([], [], ['frog', 'late']) },
    { id: 'helpinghand', title: 'HELPING HAND', batch: 'B12', world: 'sand', field: 14, keep: 10, build: helpingHand, tags: T(['helpinghand'], []) },
    { id: 'hooks', title: 'CABLE HOOKS', batch: 'B12', world: 'petrol', field: 14, keep: 10, build: cableHooks, tags: T([], ['letgo']) },
    { id: 'tubemail', title: 'TUBE MAIL', batch: 'B12', world: 'dusk', field: 14, keep: 10, build: tubeMail, tags: T(['express'], ['return', 'loop']) },
    { id: 'snakes', title: 'SNAKES & LADDERS', batch: 'B12', world: 'plum', field: 14, keep: 10, build: snakesLadders, tags: T(['ladder'], ['snake']) },
  ];
  for (const P of NEW) { G.PARTS.push(P); G.registerPart(P); }
  G.probe('lg-probe-b', 'GRABBER TOWER', ['snakes', 'claw', 'tubemail', 'frog'], 'Galerie B12 · Probe-Turm Charge B (in Arbeit)', 'forestHoch');

  Object.assign(G, { CHARGE_B, zigzag, rampY });
})(typeof window !== 'undefined' ? window : globalThis);
