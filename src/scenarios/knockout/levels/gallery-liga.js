/* Marble Knockout · Murmel-Liga, Galerie der neuen Teile (Bauplan vom 05.12.2026, Welle 2).
 *
 * Jedes neue Teil ist hier eine einzelne Etappe im Hochformat (Turm 1080 breit, Wände bei 20 und 1060, r 28), die man
 * allein messen und ansehen kann: Level lg-<teil> = Startregal, kurzer Trichter, das Teil, Trichter und Schleuse, dann
 * ein Auffangbecken (Platzhalter, „in Arbeit“). Die Teile sind wiederverwendbar: Jedes ist eine Bauanleitung
 * part(b, c, y0) ab der Höhe y0, an der das Feld ankommt (unter dem Trichter oder unter der Schleuse davor), und gibt
 * { Fy, path } zurück: die Höhe, ab der der Trichter zur Schleuse beginnt, und die Ideallinie bis dorthin.
 * Später holen sich die Strecken (Welle 4) die Teile aus EBS.KnockoutLigaParts.
 * Je Charge ein Probe-Turm (lg-probe-<charge>) mit vier Teilen und dem Finale aus TRAP TOWER.
 * Stil wie von Stopp 1 abgenommen: Welt Uhrwerk, Anzeige A (kleine Karten am Ort), feine Teile.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const { PI } = EBS.KnockoutMath;
  const LV = EBS.KnockoutLevel;
  const { LEVELS, register } = EBS.KnockoutLevels;
  const CX = 540, X0 = 30, X1 = 1050;                         // Mitte und Innenkanten der Turmwände
  const rad = (deg) => deg * PI / 180;

  // ----------------------------------------------------------------------------------------------- Rahmen
  /** Trichter (12°) über die ganze Breite mit geschlossenem Hals in die Schleuse (wie CLOCK TOWER). */
  function funnel(b, c, Fy) {
    const d = c.d, k12 = tand(12), hw = 1.1 * d + b.rad, ny = Fy + (CX - hw - X0) * k12;
    b.track([[X0, Fy], [CX - hw, ny]]); b.track([[X1, Fy], [CX + hw, ny]]);
    const ex = CX + 2.2 * d, ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    b.wall([[ex, ny - (ex - CX - hw) * k12], [ex, ey]]);
    b.wall([[sch.fx, ny - (CX - hw - sch.fx) * k12], [sch.fx, sch.fy - 2.4 * d]]);
    return { sch, ny };
  }
  /** Höhe auf dem Trichter bei x (linke oder rechte Hälfte). */
  const funnelY = (Fy, x) => Fy + (x < CX ? x - X0 : X1 - x) * tand(12);

  /** Etappe aus einem Teil P. In der ersten Etappe: Turmwände, Startregal und ein kurzer Trichter, aus dem das Feld wie
   *  aus einer Schleuse in der Mitte herausfällt (P.spread: ohne diesen Trichter, das Feld fällt über die ganze Breite). */
  function stage(P) {
    return (b, c) => {
      const d = c.d;
      let y0, pre;
      if (!c.prev) {
        b.wall([[20, 110], [20, c.H]]); b.wall([[1060, 110], [1060, c.H]]);
        b.dropShelf({ x0: 78, x1: 1002, y: 280, n: c.n, flaps: 8, pad: 24, rows: c.n > 12 ? 2 : 1 });
        if (P.spread) { y0 = 430; pre = [[CX, 250]]; }
        else {
          const k = tand(15), hw = 1.5 * d, yn = 440 + (CX - hw - X0) * k;
          b.track([[X0, 440], [CX - hw, yn]]); b.track([[X1, 440], [CX + hw, yn]]);
          y0 = yn + 40; pre = [[CX, 250], [CX, yn]];
        }
      } else {
        const [x, y] = c.prev.exit;
        y0 = y + 140; pre = [[x, y + 10]];
      }
      const out = P.build(b, c, y0);
      const { sch, ny } = funnel(b, c, out.Fy);
      if (out.after) out.after(sch);
      const path = [...pre, ...out.path, [CX, out.Fy + 0.6 * d], [CX, ny], ...sch.path];
      return { path, sch, entry: c.prev ? c.prev.exit : undefined, exit: [sch.cx, sch.floorY] };
    };
  }
  /** Auffangbecken unter der letzten Schleuse (Platzhalter-Abschnitt, beendet das Level). */
  function catchBasin(b, c) {
    const [x, y] = c.prev.exit, d = c.d, fy = y + 5 * d;
    b.track([[X0, fy - 1.2 * d], [CX, fy], [X1, fy - 1.2 * d]], { hidden: false });
    return { path: [[x, y + 10], [x, fy - d]], entry: c.prev.exit, exit: null };
  }

  // ----------------------------------------------------------------------------------------------- B10 · Zonen (T3)
  // Jede Zone hat ihre Farbe (Designbuch 5.5): Rosa klebt, Hellblau rutscht, Orange federt, Violett ändert die
  // Schwerkraft, Pfeile beschleunigen. Die Physik steht in physics.js (addArea), der Baustein in elements.js (area).

  /** CARAMEL (U1 STICKY als Zone): Nagelwand mit Kaugummi an einigen Nägeln, dazu ein Kaugummi-Streifen auf der linken
   *  Trichterhälfte. Wer durch einen Klecks fällt, kriecht kurz; wer daran vorbeifällt, überholt. */
  function caramel(b, c, y0) {
    const d = c.d, Z = ZONES.caramel, top = y0 + 80;
    // Randnägel: Lücke zur Wand größer als eine Murmel (sonst klemmt sie zwischen Nagel und Wand)
    b.pegField({ x0: Z.px, y0: top, cols: 9, rows: Z.rows, dx: Z.dx, dy: Z.dy, rad: 0.17 * d });
    for (const [i, j] of Z.gum) {
      const x = Z.px + i * Z.dx + (j % 2) * Z.dx / 2, y = top + j * Z.dy;
      b.area({ kind: 'sticky', cx: x, cy: y, R: Z.R, vmax: Z.vmax, every: Z.every });
    }
    const Fy = top + Z.rows * Z.dy + 40, fy = (x) => funnelY(Fy, x), [g0, g1] = Z.strip;
    b.area({ kind: 'sticky', x0: g0, y0: fy(g0) - 1.6 * d, x1: g1, y1: fy(g1) + 14, vmax: Z.vmax, every: Z.every, surf: [[g0, fy(g0)], [g1, fy(g1)]] });
    b.sign(g0 - 30, fy(g0) - 6, 'WET PAINT', { size: 17, h: 40 });
    return { Fy, path: [[CX, top - d], [CX, Fy - d]] };
  }
  /** ICE BOWL (Designbuch N19 THE BOWL mit P3 ICE): Schüssel aus Eis. Ein Dach teilt das Feld auf beide Seiten, es
   *  rutscht ungebremst hin und her; unten in der Mitte gleitet im Takt eine Klappe zur Seite und lässt zwei, drei durch. */
  function iceBowl(b, c, y0) {
    const d = c.d, Z = ZONES.ice, k = tand(Z.slope), top = y0 + 150, hw = Z.hole / 2 * d, by = top + (CX - hw - X0) * k;
    LV.tent(b, CX, y0 + 30, 1.6 * d, 0.7 * d);
    b.track([[X0, top], [CX - hw, by]]); b.track([[X1, top], [CX + hw, by]]);
    // Klappe: liegt eine Bahnstärke tiefer als die Öffnung und gleitet nach links unter die Schüssel
    const w = 2 * hw + 0.6 * d, py = by + b.rad + 2;
    b.mover({ shapes: [{ ax: -w / 2, ay: 0, bx: w / 2, by: 0 }], period: Z.period, look: 'platform',
      keys: [[0, CX, py, 0], [Z.shut, CX, py, 0], [Z.shut + 0.18, CX - w - 0.4 * d, py, 0], [Z.period - 0.18, CX - w - 0.4 * d, py, 0]] });
    b.area({ kind: 'ice', x0: X0, y0: top - 3 * d, x1: X1, y1: py + 1.2 * d, surf: [[X0, top], [CX - hw, by], [CX + hw, by], [X1, top]] });
    const Fy = py + 2.2 * d;
    return { Fy, path: [[CX, y0 + 10], [CX - 4 * d, top + (CX - 4 * d - X0) * k - 0.7 * d], [CX, by - 0.7 * d], [CX, Fy - d]] };
  }
  /** BOUNCE HOUSE (Designbuch N10 mit P4 RUBBER ROOM): geschlossener Raum, in dem alles federt; der Boden sind zwei
   *  Trampoline, die zur Wand werfen. Ausgang sind zwei Fenster oben in den Ecken. */
  function bounceHouse(b, c, y0) {
    const d = c.d, Z = ZONES.bounce, xl = Z.xl, xr = 2 * CX - Z.xl, top = y0 + 60, fl = top + Z.h, win = top + Z.win, wh = Z.winH * d;
    // Dach mit Einlass in der Mitte, Wände mit Fenster oben, Boden aus zwei Trampolinen (Mitte hoch, zur Wand tiefer)
    b.wall([[xl, top], [CX - 1.6 * d, top]]); b.wall([[CX + 1.6 * d, top], [xr, top]]);
    b.wall([[xl, top], [xl, win]]); b.wall([[xl, win + wh], [xl, fl + 0.6 * d]]);
    b.wall([[xr, top], [xr, win]]); b.wall([[xr, win + wh], [xr, fl + 0.6 * d]]);
    const tw = (CX - xl) - 0.5 * d;
    b.trampoline({ x: (xl + CX) / 2 + 0.1 * d, y: fl, w: tw, ang: -Z.ang, kick: Z.kick, rest: 0.9 });
    b.trampoline({ x: (xr + CX) / 2 - 0.1 * d, y: fl, w: tw, ang: Z.ang, kick: Z.kick, rest: 0.9 });
    b.peg(CX, fl - 0.35 * d, 0.3 * d);
    b.area({ kind: 'rubber', x0: xl, y0: top, x1: xr, y1: fl + 0.6 * d });
    // Außen an den Fenstern: kurze Rutschen nach unten zur Wand
    b.track([[xl - 0.2 * d, win + wh + 0.2 * d], [X0 + 1.5 * d, win + wh + 1.8 * d]]);
    b.track([[xr + 0.2 * d, win + wh + 0.2 * d], [X1 - 1.5 * d, win + wh + 1.8 * d]]);
    const Fy = fl + 2.6 * d;
    return { Fy, path: [[CX, y0 + 10], [CX, top + 1.5 * d], [CX, fl - 2 * d], [xl + 1.5 * d, win + 0.5 * d], [xl - d, win + wh + d], [X0 + 2 * d, Fy - d]] };
  }
  /** SPEED STRIP (G7, P5): Rampe nach rechts mit Pfeilstreifen, dahinter ein Loch. Wer über den Streifen rollt, springt
   *  über das Loch und ist gleich am Trichter; wer hinter dem Streifen landet, fällt hinein auf den Umweg (DETOUR). */
  function speedJump(b, c, y0) {
    const d = c.d, Z = ZONES.speed, k = tand(Z.slope), top = y0 + 70, R1 = (x) => top + (x - Z.x0) * k;
    const [h0, h1] = Z.hole;
    b.track([[Z.x0, R1(Z.x0)], [h0, R1(h0)]]); b.track([[h1, R1(h1)], [X1 - 2.3 * d, R1(X1 - 2.3 * d)]]);
    b.wall([[Z.x0, R1(Z.x0)], [Z.x0, R1(Z.x0) - 1.6 * d]]);
    const [s0, s1] = Z.strip;
    b.area({ kind: 'speed', x0: s0, y0: R1(s0) - 1.4 * d, x1: s1, y1: R1(s1) + 12, ang: rad(Z.slope), every: 1.2, surf: [[s0, R1(s0)], [s1, R1(s1)]] });
    // Umweg: unter dem Loch nach links bis zur Wand, dann wieder nach rechts
    const y2 = R1(h1) + Z.drop, R2 = (x) => y2 + (Z.r2 - x) * k, y3 = R2(X0 + 2.3 * d) + Z.drop * 0.8, R3 = (x) => y3 + (x - X0) * k;
    b.track([[Z.r2, R2(Z.r2)], [X0 + 2.3 * d, R2(X0 + 2.3 * d)]]); b.wall([[Z.r2, R2(Z.r2)], [Z.r2, R2(Z.r2) - 1.4 * d]]);
    b.track([[X0, R3(X0)], [Z.r3, R3(Z.r3)]]);
    b.luckSpot({ x0: h0 - 0.5 * d, y0: R1(h0) + 0.6 * d, x1: h1 + 0.5 * d, y1: y2 - 0.2 * d, label: 'DETOUR', note: 'bad', cool: 4 });
    const Fy = R3(Z.r3) + 2.4 * d;
    return { Fy, path: [[CX, y0 + 10], [CX, R1(CX) - 0.7 * d], [h1 + d, R1(h1 + d) - 0.7 * d], [X1 - 1.6 * d, R1(X1 - 2.3 * d)], [X1 - 1.6 * d, Fy - d]] };
  }
  /** MOON ZONE (P8, Probe für die Schwerkraft je Zone): violetter Raum mit schwacher Schwerkraft über einer Nagelwand
   *  mit Bumpern. Alles schwebt langsam, jeder Stoß wird ein großer Sprung. */
  function moonZone(b, c, y0) {
    const d = c.d, Z = ZONES.moon, top = y0 + 60, h = Z.h;
    b.area({ kind: 'moon', x0: X0, y0: top, x1: X1, y1: top + h, g: Z.g, label: 'MOON ZONE' });
    b.pegField({ x0: 150, y0: top + 160, cols: 7, rows: Z.rows, dx: 130, dy: Z.dy, rad: 0.17 * d,
      skip: (x, y, i, j) => Z.bump.some(([bi, bj]) => bi === i && bj === j) });
    for (const [i, j] of Z.bump) b.bumper(150 + i * 130 + (j % 2) * 65, top + 160 + j * Z.dy, 0.5 * d);
    b.sign(X0 + 130, top + 40, 'MOON ZONE', { size: 22, h: 10 });         // links oben, nicht unter der Anzeige
    const Fy = top + h + 60;
    return { Fy, path: [[CX, top], [CX, top + h], [CX, Fy - d]] };
  }
  /** BLOWER (P9, Probe für die Kraft je Zone): Über einer Lücke pusten Gebläse nach oben, das Feld tanzt hinüber. Im
   *  Takt setzen sie kurz aus (die Lampe blinkt vorher); wer dann über der Lücke ist, fällt auf den Umweg darunter. */
  function blower(b, c, y0) {
    const d = c.d, Z = ZONES.blower, k = tand(Z.slope), top = y0 + Z.top, R1 = (x) => top + (x - Z.x0) * k, [g0, g1] = Z.gap;
    b.track([[Z.x0, R1(Z.x0)], [g0, R1(g0)]]); b.wall([[Z.x0, R1(Z.x0)], [Z.x0, R1(Z.x0) - 1.6 * d]]);
    const y2 = R1(g0) + 0.4 * d, R2 = (x) => y2 + (x - g1) * k;
    b.track([[g1, R2(g1)], [X1 - 2.3 * d, R2(X1 - 2.3 * d)]]);
    const vy = R1(g0) + Z.depth;                                   // Gitter mit den Düsen
    b.area({ kind: 'blower', x0: g0 + 0.3 * d, y0: R1(g0) - Z.band * d, x1: g1 - 0.3 * d, y1: vy, fx: Z.fx, fy: Z.fy, vcap: Z.vcap,
      period: Z.period, duty: Z.duty, warn: Z.warn, phase: 0 });
    // Umweg unter dem Gitter: nach links zur Wand, dann nach rechts
    const y3 = vy + 1.2 * d, R3 = (x) => y3 + (g1 + d - x) * k, y4 = R3(X0 + 2.3 * d) + 2.6 * d, R4 = (x) => y4 + (x - X0) * k;
    b.track([[g1 + d, R3(g1 + d)], [X0 + 2.3 * d, R3(X0 + 2.3 * d)]]); b.wall([[g1 + d, R3(g1 + d)], [g1 + d, R3(g1 + d) - 1.4 * d]]);
    b.track([[X0, R4(X0)], [Z.r4, R4(Z.r4)]]);
    b.luckSpot({ x0: g0, y0: vy - 0.2 * d, x1: g1, y1: y3, label: 'DETOUR', note: 'bad', cool: 4 });
    const Fy = Math.max(R4(Z.r4), R2(X1 - 2.3 * d)) + 2.4 * d;
    return { Fy, path: [[CX, y0 + 10], [g0 - d, R1(g0 - d) - 0.7 * d], [g1 + d, R2(g1 + d) - 0.7 * d], [X1 - 1.6 * d, R2(X1 - 2.3 * d)], [X1 - 1.6 * d, Fy - d]] };
  }
  const ZONES = {
    caramel: { px: 100, dx: 110, rows: 7, dy: 92, R: 46, vmax: 110, every: 2.5, gum: [[1, 1], [6, 1], [3, 3], [0, 4], [7, 4], [4, 5], [2, 6]], strip: [130, 330] },
    ice: { slope: 14, hole: 2.9, period: 1.6, shut: 0.8 },
    bounce: { xl: 170, h: 520, win: 60, winH: 3.2, ang: 12, kick: 1150 },
    speed: { x0: 250, slope: 8, strip: [300, 660], hole: [740, 836], drop: 260, r2: 900, r3: 760 },
    moon: { h: 760, g: 0.22, rows: 5, dy: 120, bump: [[1, 1], [4, 1], [2, 3], [5, 3]] },
    blower: { top: 180, x0: 210, slope: 9, gap: [500, 790], depth: 300, band: 3.2, fx: 700, fy: -3000, vcap: 420, period: 3.5, duty: 0.86, warn: 0.6, r4: 760 },
  };

  // ----------------------------------------------------------------------------------------------- Teile und Anmeldung
  // Je Teil: Feld und Quote so, wie es in einem Short stünde (Etappe 1: 24 → 14 oder 16, Etappe 2: 14 → 10,
  // Etappe 3: 10 → 7). tags wie in CLOCK TOWER (T8).
  const T = (luck, bad, out = ['late']) => ({ out, luck, bad, gag: ['words'], event: '' });
  const PARTS = [
    { id: 'caramel', title: 'CARAMEL', batch: 'B10', world: 'plum', field: 24, keep: 16, build: caramel, tags: T([], ['sticky']) },
    { id: 'icebowl', title: 'ICE BOWL', batch: 'B10', world: 'ice', field: 14, keep: 10, build: iceBowl, tags: T([], ['ice']) },
    { id: 'bouncehouse', title: 'BOUNCE HOUSE', batch: 'B10', world: 'dusk', field: 14, keep: 10, build: bounceHouse, tags: T(['bouncehouse'], []) },
    { id: 'speedstrip', title: 'SPEED STRIP', batch: 'B10', world: 'forest', field: 14, keep: 10, build: speedJump, tags: T(['speedstrip'], ['detour']) },
    { id: 'moonzone', title: 'MOON ZONE', batch: 'B10', world: 'violet', field: 14, keep: 10, build: moonZone, tags: T(['moon'], []) },
    { id: 'blower', title: 'BLOWER', batch: 'B10', world: 'petrol', field: 14, keep: 10, build: blower, tags: T([], ['detour']) },
  ];
  const BASE = LEVELS.clocktower;
  const finalBuild = LEVELS.trapkamin.sections.find((s) => s.id === 'final').build;
  for (const P of PARTS) {
    register({
      ...BASE, id: `lg-${P.id}`, title: P.title, hook: '', rules: { ...BASE.rules }, castN: P.field, gold: null, premiere: [P.id],
      bounds: { x0: 0, y0: 0, x1: 1080, y1: P.h || 3600 }, quota: [P.keep, P.keep],
      sections: [
        { id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, build: stage(P), tags: P.tags },
        { id: 'end', title: 'END', world: 'slate', placeholder: true, build: catchBasin, tags: T([], []) },
      ],
      menu: `Galerie ${P.batch} · ${P.title} (in Arbeit)`,
    });
  }
  /** Probe-Turm einer Charge: vier Teile hintereinander und das Finale aus TRAP TOWER (Drehbühne). */
  function probe(id, title, ids, menu) {
    const parts = ids.map((p) => PARTS.find((q) => q.id === p));
    return register({
      ...BASE, id, title, hook: 'PICK YOUR MARBLE!', rules: { ...BASE.rules }, gold: null, premiere: ids,
      bounds: { x0: 0, y0: 0, x1: 1080, y1: 9000 }, quota: [16, 12, 9, 6, 1],
      sections: [
        ...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, build: stage(P), tags: P.tags })),
        { id: 'final', title: 'FINAL', world: 'gold', build: finalBuild, tags: T([], ['turntable'], []) },
      ],
      menu,
    });
  }
  probe('lg-probe-zones', 'ZONE TOWER', ['caramel', 'speedstrip', 'moonzone', 'blower'], 'Galerie B10 · Probe-Turm Zonen (in Arbeit)');

  EBS.KnockoutLigaParts = { PARTS, ZONES, stage, funnel, funnelY, catchBasin, probe };
})(typeof window !== 'undefined' ? window : globalThis);
