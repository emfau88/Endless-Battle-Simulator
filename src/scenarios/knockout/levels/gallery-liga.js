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
  const { PI, cos, sin } = EBS.KnockoutMath;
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
  /** Zusatzteile am Trichter vor der Schleuse (Fahrplan Shorts, Abschnitt 7), für Türme mit drei Teilen, denen Glück
   *  oder Pech fehlt. extra.tooth 'left' | 'right': goldener Zahn an dieser Wand, wirft zur Mitte (GOLDEN TOOTH, Glück).
   *  extra.gum 'left' | 'right': Kaugummi-Klecks auf dieser Schräge, bremst kurz (STICKY, Pech). */
  function addons(b, c, Fy, extra) {
    const d = c.d;
    if (extra.tooth) {
      const Z = CHARGE_E.tooth, s = extra.tooth === 'right' ? 1 : -1, tw = Z.w * d, xw = s > 0 ? X1 : X0, xl = xw - s * tw;
      const yl = funnelY(Fy, xl) - 0.12 * d, yw = yl - tw * tand(Z.ang);
      b.world.addStatic({ ax: xl, ay: yl, bx: xw, by: yw, rad: b.rad, rest: 0.85, kick: Z.kick, tag: 'tramp' });
      b.area({ kind: 'tooth', x0: Math.min(xw, xl), x1: Math.max(xw, xl), y0: yw, y1: yl + 0.2 * d, surf: [[xl, yl], [xw, yw]] });
      b.luckSpot({ x0: Math.min(xw, xl) - 0.2 * d, x1: Math.max(xw, xl) + 0.2 * d, y0: yw - 1.0 * d, y1: yl, label: 'GOLDEN TOOTH', cool: 4 });
    }
    if (extra.gum) {
      const Z = ZONES.caramel, g0 = extra.gum === 'right' ? X1 - 330 : X0 + 130, g1 = g0 + 200, ya = funnelY(Fy, g0), yb = funnelY(Fy, g1);
      b.area({ kind: 'sticky', x0: g0, y0: Math.min(ya, yb) - 1.6 * d, x1: g1, y1: Math.max(ya, yb) + 14, vmax: Z.vmax, every: Z.every, surf: [[g0, ya], [g1, yb]] });
    }
  }

  function stage(P, extra) {
    return (b, c) => {
      const d = c.d;
      let y0, pre;
      if (!c.prev) {
        b.wall([[20, 110], [20, c.H]]); b.wall([[1060, 110], [1060, c.H]]);
        // extra.pad (Kurzformat, 16 Murmeln): Startplätze weiter weg von den Wänden; mit 24 dicht genug, sonst verkeilten
        // sich die beiden äußersten links über dem Scharnier der ersten Klappe
        b.dropShelf({ x0: 78, x1: 1002, y: 280, n: c.n, flaps: 8, pad: (extra && extra.pad) || 24, rows: c.n > 12 ? 2 : 1 });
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
      const n0 = b.pits.length;
      // extra.short (Kurzformat): Teile mit kurzer Fassung bauen sich kürzer; alle anderen übergehen den Schalter
      const out = P.build(b, c, y0, extra);
      // extra.moat 'water' | 'icewater' (nur Bild): der Graben des Teils wird als Wasser gezeichnet statt als Schacht
      if (extra && extra.moat) for (const p of b.pits.slice(n0)) if (p.how === 'moat') {
        p.look = extra.moat; p.stripes = false;
        EBS.KnockoutLigaParts.deco(b, 'water', { x0: p.x0 - d, y0: p.y0 - 3 * d, x1: p.x1 + d, y1: p.y1 + d },
          { x0: p.x0, x1: p.x1, y: p.y0 + 0.4 * d, y1: p.y1, ice: extra.moat === 'icewater' });
      }
      const { sch, ny } = funnel(b, c, out.Fy);
      if (extra) addons(b, c, out.Fy, extra);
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

  // ----------------------------------------------------------------------------------------------- B11 · Charge A
  // Aus vorhandenen Bausteinen (Bauplan Abschnitt 13). BOUNCE HOUSE (N10) steht schon bei den Zonen.

  /** Schräger Deckel über einem Fach (E4 lid): liegt verborgen und fährt nach trapsAt Stürzen hoch. Das tiefe Ende
   *  liegt auf der Trennwand zum Nachbarfach (side +1: rechts), wer danach hineinfällt, rollt dorthin. */
  function slotLid(b, d, xa, xb, ys, side) {
    const hi = side > 0 ? [xa + 6, ys - 0.95 * d] : [xb - 6, ys - 0.95 * d], lo = side > 0 ? [xb + 0.15 * d, ys - 0.2 * d] : [xa - 0.15 * d, ys - 0.2 * d];
    b.lid({ x0: hi[0], y0: hi[1], x1: lo[0], y1: lo[1], drop: 2.4 * d });
  }
  /** LUCKY SLOTS (N1 mit A26 WRONG DOOR): Ein Dach teilt den Strom, darunter eine Nagelwand und sieben Fächer mit
   *  Schildern. FAST schießt nach unten (Pfeile), SLOW kriecht (Kaugummi), OUT ist die falsche Tür: Grube, das Aus.
   *  Nach trapsAt Stürzen legen sich Deckel über die OUT-Fächer. */
  function luckySlots(b, c, y0) {
    const d = c.d, Z = CHARGE_A.slots, top = y0 + 90, w = (X1 - X0) / 7;
    LV.tent(b, CX, y0 + 20, 1.6 * d, 0.6 * d);
    b.pegField({ x0: 100, y0: top, cols: 9, rows: Z.rows, dx: 110, dy: 92, rad: 0.17 * d });
    const ys = top + (Z.rows - 1) * 92 + Z.gap * d, yb = ys + Z.h * d;
    for (let k = 1; k < 7; k++) b.wall([[X0 + k * w, ys], [X0 + k * w, yb]]);
    Z.kinds.forEach((kind, k) => {
      const xa = X0 + k * w, xb = xa + w, xm = (xa + xb) / 2;
      b.sign(xm, yb + 0.5 * d, kind, { size: 18, h: 6 });
      if (kind === 'FAST') b.area({ kind: 'speed', x0: xa, y0: ys, x1: xb, y1: yb + 0.8 * d, ang: PI / 2, acc: 2400, vcap: 1000, report: { kind: 'luck', label: 'FAST LANE' }, every: 2.5 });
      else if (kind === 'SLOW') b.area({ kind: 'sticky', x0: xa, y0: ys, x1: xb, y1: yb, vmax: Z.slow, report: { kind: 'bad', label: 'SLOW LANE' }, every: 2.5 });
      else { b.pit(xa + 6, xb - 6, ys + 0.4 * d, yb + 1.6 * d, { kill: true, depth: 1.1 * d, how: 'door' }); slotLid(b, d, xa, xb, ys, k < 3 ? 1 : -1); }
    });
    const Fy = yb + 1.8 * d;
    return { Fy, path: [[CX, y0 + 10], [CX - 3 * d, top], [CX - 3 * d, ys], [CX - 3 * d, yb], [CX, Fy - d]] };
  }
  /** Buckelpiste: Linienzug von (xa, ya) nach xb, im Mittel mit Gefälle slope. Je Buckel (Abstand lam) erst ein
   *  steiles Stück (wer neben der Wand landet, rollt sofort an), dann eine fast flache Kante (lip Grad, Anteil part):
   *  Über die Kante hebt das Feld ab. Nirgends geht es bergauf, es gibt also keine Mulde, in der eine langsame Murmel
   *  liegen bleibt. */
  function bumps(xa, ya, xb, slope, lam, lip, part) {
    const dir = xb > xa ? 1 : -1, len = Math.abs(xb - xa), n = Math.max(1, Math.round(len / lam)), L = len / n, k = tand(slope), kl = tand(lip), pts = [[xa, ya]];
    for (let i = 0; i < n; i++) {
      const s0 = i * L, y1 = ya + (s0 + L) * k;
      pts.push([xa + dir * (s0 + (1 - part) * L), y1 - part * L * kl], [xa + dir * (s0 + L), y1]);
    }
    return pts;
  }
  /** MOGULS (N16): drei steile, breite Abfahrten mit Buckeln, abwechselnd nach rechts und links. Das Feld hebt immer
   *  wieder ab und überholt in der Luft. Kurze Fassung (o.short): zwei Abfahrten. */
  function moguls(b, c, y0, o) {
    const d = c.d, Z = CHARGE_A.moguls, gap = 2.3 * d, runs = o && o.short ? Z.short.runs : 3;
    let y = y0 + 60;
    const path = [[CX, y0 + 10]];
    for (let i = 0; i < runs; i++) {
      // Die Bahn beginnt an der Turmwand (eine eigene Wand davor ließ einen Schlitz, in dem Murmeln klemmten)
      const dir = i % 2 ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - gap : X0 + gap;
      const pts = bumps(xa, y, xb, Z.slope, Z.lam * d, Z.lip, Z.part);
      b.track(pts);
      const ye = pts[pts.length - 1][1];
      path.push([xa + dir * d, y - 0.7 * d], [xb, ye - 0.7 * d], [dir > 0 ? X1 - 1.2 * d : X0 + 1.2 * d, ye + d]);
      y = ye + Z.drop * d;
    }
    b.sign(X0 + 2.4 * d, y0 + 30, 'MOGULS', { size: 20, h: 10 });
    const Fy = y - (Z.drop - 1.6) * d;
    path.push([CX, Fy - d]);
    return { Fy, path };
  }
  /** THE PRESS (N6): breite Bahn nach rechts, drei Stempel senken sich im Takt nacheinander. Sie sperren, sie quetschen
   *  nicht: unten bleibt ein Spalt knapp unter einer Murmel, wer darunter liegt, wird zur Seite gedrückt. Dann eine
   *  zweite Bahn zurück. */
  function press(b, c, y0) {
    const d = c.d, Z = CHARGE_A.press, k = tand(Z.slope), top = y0 + Z.top, R1 = (x) => top + (x - X0) * k, xe = X1 - 2.3 * d;
    b.track([[X0, R1(X0) - 0.4 * d], [xe, R1(xe)]]);
    // Platte unten, darüber ein Dach, damit oben keine Murmel liegen bleibt, und der Stiel
    const pw = Z.w * d, sh = [{ ax: -pw / 2, ay: 0, bx: pw / 2, by: 0, rad: 0.35 * d }, { ax: -pw / 2, ay: 0, bx: 0, by: -0.9 * d, rad: 0.2 * d },
      { ax: pw / 2, ay: 0, bx: 0, by: -0.9 * d, rad: 0.2 * d }, { ax: 0, ay: -0.9 * d, bx: 0, by: -3.2 * d, rad: 0.22 * d }];
    Z.at.forEach((x, i) => {
      const surf = R1(x) - b.rad, dn = surf - Z.gap * d - 0.35 * d, up = dn - Z.lift * d, P = Z.period, t0 = i * P / 3;
      const keys = [[0, x, up, 0], [Z.fall, x, dn, 0], [Z.fall + Z.hold, x, dn, 0], [Z.fall + Z.hold + Z.rise, x, up, 0]];
      b.mover({ shapes: sh, keys, period: P, look: 'piston', phase: t0 });
    });
    b.sign(Z.at[0] - 1.4 * d, top - 2.6 * d, 'THE PRESS', { size: 20, h: 10 });
    const Fy = R1(xe) + 2.4 * d;
    return { Fy, path: [[CX, y0 + 10], [X0 + 2 * d, R1(X0 + 2 * d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] };
  }
  /** POPCORN (N25): flacher Boden aus Platten, die in Seed-Reihenfolge hochschnellen; das ganze Feld poppt und
   *  hüpft langsam zum Ausgang am tiefen Ende. Kurze Fassung (o.short, COZY TOWER): Werte aus pop.short. */
  function popcorn(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_A.pop, ...CHARGE_A.pop.short } : CHARGE_A.pop, k = tand(Z.slope), top = y0 + 220, n = Z.n, w = (X1 - X0 - 2.4 * d) / n;
    b.wall([[X0, top - 3 * d], [X0, top + 0.5 * d]]);
    for (let i = 0; i < n; i++) {
      const xa = X0 + i * w, xm = xa + w / 2, y = top + (xm - X0) * k;
      const sh = [{ ax: -w / 2 + 3, ay: -w / 2 * k, bx: w / 2 - 3, by: w / 2 * k }];
      b.mover({ shapes: sh, period: Z.period, look: 'platform', phase: 0,
        keys: [[0, xm, y, 0], [Z.up, xm, y - Z.h * d, Z.tilt], [Z.up + Z.down, xm, y, 0]] });
    }
    const ye = top + (X1 - X0) * k;
    b.sign(CX, top - 3.4 * d, 'POPCORN!', { size: 22, h: 10 });
    const Fy = ye + 1.6 * d;
    return { Fy, path: [[CX, y0 + 10], [X0 + 2 * d, top - 0.8 * d], [X1 - 3.4 * d, ye - 0.8 * d - 2.4 * d * k], [X1 - 1.2 * d, Fy - d]] };
  }
  /** COIN PUSHER (N28): Ablage, leicht zur Wand geneigt, ein Schieber fährt vor und zurück und drückt das Feld in
   *  Schüben über die Kante. Hinter der Kante ein Spalt (PUSHED OFF, das Aus), wer Schwung hat, fliegt darüber.
   *  Kurze Fassung (o.short): Werte aus pusher.short. */
  function coinPusher(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_A.pusher, ...CHARGE_A.pusher.short } : CHARGE_A.pusher, k = tand(Z.slope), top = y0 + Z.top, R1 = (x) => top - (x - X0) * k, xe = Z.edge;
    b.track([[X0, R1(X0)], [xe, R1(xe)]]);
    // Dach über dem Weg des Schiebers: Niemand fällt hinter ihn (sonst klemmt er sie an der Wand ein)
    const rx = Z.reach + 0.7 * d, ry = R1(rx) - 2.7 * d;
    b.track([[X0, ry - (rx - X0) * tand(7)], [rx, ry]]);
    const ph = 1.6 * d, sh = [{ ax: 0, ay: -ph, bx: 0, by: -0.2 * d, rad: 0.3 * d }];
    b.mover({ shapes: sh, period: Z.period, look: 'piston', phase: 0,
      keys: [[0, X0 + 0.5 * d, R1(X0) - b.rad - 0.25 * d, 0], [Z.push, Z.reach, R1(Z.reach) - b.rad - 0.25 * d, 0], [Z.push + 0.25, Z.reach, R1(Z.reach) - b.rad - 0.25 * d, 0], [Z.push + 0.25 + Z.back, X0 + 0.5 * d, R1(X0) - b.rad - 0.25 * d, 0]] });
    const g0 = xe, g1 = xe + Z.gap * d, y2 = R1(xe) + 0.6 * d, R2 = (x) => y2 + (x - g1) * tand(10);
    b.pit(g0 + 4, g1 - 4, R1(xe) + 0.5 * d, R1(xe) + 2.3 * d, { kill: true, depth: 1.1 * d, how: 'pushed' });
    b.lid({ x0: g0 - 0.1 * d, y0: R1(xe) + 0.05 * d, x1: g1 + 0.15 * d, y1: y2 + 0.05 * d, drop: 2.2 * d });
    b.track([[g1, R2(g1)], [X1 - 1.5 * d, R2(X1 - 1.5 * d)]]);
    b.sign(Z.reach, top - 3.2 * d, 'COIN PUSHER', { size: 20, h: 10 });
    const Fy = R2(X1 - 1.5 * d) + 2.2 * d;
    return { Fy, path: [[CX, y0 + 10], [CX, R1(CX) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [g1 + d, R2(g1 + d) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] };
  }
  /** WRECKING BALL (N31): ein Riesenpendel über die ganze Breite fegt durch eine Nagelwand. Unten an beiden Wänden
   *  eine Grube (KNOCKED OUT); nach trapsAt Stürzen schließen Deckel sie. */
  function wreckingBall(b, c, y0) {
    const d = c.d, Z = CHARGE_A.ball, top = y0 + 120, py = top - Z.up * d;
    b.pegField({ x0: 155, y0: top + 2.4 * d, cols: 8, rows: Z.rows, dx: 110, dy: 96, rad: 0.17 * d });
    b.hammer({ px: CX, py, L: Z.L * d, amp: Z.amp, period: Z.period, headW: 0.2 * d, headR: Z.head * d, keep: true, rod: 0.16 * d });
    const yb = top + 2.4 * d + (Z.rows - 1) * 96 + 1.4 * d, pw = Z.pit * d;
    for (const [xa, xb] of [[X0, X0 + pw], [X1 - pw, X1]]) {
      b.pit(xa + 4, xb - 4, yb + 0.3 * d, yb + 2.0 * d, { kill: true, depth: 1.1 * d, how: 'knocked' });
      b.lid({ x0: xa < CX ? xa : xb, y0: yb - 0.2 * d, x1: xa < CX ? xb + 0.2 * d : xa - 0.2 * d, y1: yb + 0.25 * d, drop: 2.2 * d });
    }
    b.track([[X0 + pw, yb + 0.4 * d], [CX - 1.6 * d, yb + 0.4 * d + (CX - 1.6 * d - X0 - pw) * tand(12)]]);
    b.track([[X1 - pw, yb + 0.4 * d], [CX + 1.6 * d, yb + 0.4 * d + (CX - 1.6 * d - X0 - pw) * tand(12)]]);
    const Fy = yb + 0.4 * d + (CX - 1.6 * d - X0 - pw) * tand(12) + 1.4 * d;
    return { Fy, path: [[CX, y0 + 10], [CX, yb], [CX, Fy - d]] };
  }
  /** KICKBACKS (N18): Trichter, dessen untere Stücke Schläger sind. Sie sind am Hals gelagert und schlagen im Takt mit
   *  dem äußeren Ende hoch: Wer darauf liegt und fast durch war, fliegt zurück ins Gewimmel. Wer genau dann von oben
   *  kommt, fällt durch die Lücke darunter und ist schneller unten. Unter den Schlägern ist nichts, also klemmt dort
   *  niemand. Ein Dach oben teilt den Strom auf beide Seiten. Kurze Fassung (o.short): Werte aus kick.short, dazu eine
   *  Meldung KICKED BACK!, wenn ein Schläger jemanden hochwirft (erstes Ereignis früh). */
  function kickbacks(b, c, y0, o) {
    const sh = !!(o && o.short), Z = sh ? { ...CHARGE_A.kick, ...CHARGE_A.kick.short } : CHARGE_A.kick;
    const d = c.d, k = tand(Z.slope), top = y0 + (Z.top || 150), hw = Z.neck / 2 * d, yn = top + (CX - hw - X0) * k;
    LV.tent(b, CX, y0 + 20, 1.6 * d, 0.6 * d);
    const L = Z.len * d, a0 = Z.slope * PI / 180, Lx = L * cos(a0), xp = CX - hw - Lx;
    b.track([[X0, top], [xp - 3, top + (xp - 3 - X0) * k]]); b.track([[X1, top], [2 * CX - xp + 3, top + (xp - 3 - X0) * k]]);
    for (const sx of [-1, 1]) {
      const x = CX + sx * hw, rest = sx < 0 ? PI + a0 : -a0, kickA = sx < 0 ? PI + a0 + Z.swing : -a0 - Z.swing, P = Z.period;
      b.mover({ shapes: [{ ax: 0, ay: 0, bx: L, by: 0, rad: b.rad }], period: P, look: 'piston', phase: sx > 0 ? P / 2 : 0,
        keys: [[0, x, yn, rest], [Z.snap, x, yn, kickA], [Z.snap + 0.1, x, yn, kickA], [Z.snap + 0.1 + Z.back, x, yn, rest]] });
    }
    // Kurze Fassung: Wer über den Schlägern schnell nach oben fliegt, wurde zurückgeworfen (nur Meldung, kein Körper)
    if (sh) b.luckSpot({ x0: xp - d, y0: yn - Lx * k - Z.kz * d, x1: 2 * CX - xp + d, y1: yn + 0.5 * d, label: 'KICKED BACK', note: 'bad', cool: 3, max: Z.kmax, up: Z.up });
    b.sign(X0 + 2.6 * d, top - 1.4 * d, 'KICKBACKS', { size: 20, h: 10 });
    const Fy = yn + 2.2 * d;
    return { Fy, path: [[CX, y0 + 10], [CX - 2.5 * d, y0 + 1.2 * d], [X0 + 3 * d, top + 2 * d * k], [CX, yn - 0.7 * d], [CX, Fy - d]] };
  }
  const CHARGE_A = {
    slots: { rows: 4, h: 3.0, gap: 2.5, slow: 120, kinds: ['FAST', 'SLOW', 'OUT', 'SLOW', 'OUT', 'SLOW', 'FAST'] },
    moguls: { slope: 22, lam: 3.4, lip: 2, part: 0.4, drop: 2.6, short: { runs: 2 } },
    press: { top: 340, slope: 7, w: 2.0, gap: 0.82, lift: 3.0, period: 2.4, fall: 0.18, hold: 0.7, rise: 0.4, at: [300, 560, 820] },
    pop: { n: 8, slope: 6, period: 1.3, up: 0.09, down: 0.3, h: 0.7, tilt: 0.22, short: { slope: 11 } },
    pusher: { top: 330, slope: 4, edge: 800, reach: 560, period: 3.0, push: 1.1, back: 0.9, gap: 1.6,
      short: { top: 300, edge: 660, reach: 520, period: 1.8, push: 0.7, back: 0.5, slope: 2 } },
    ball: { rows: 6, L: 11.0, up: 0.8, amp: 0.95, period: 3.6, head: 1.15, pit: 2.2 },
    kick: { slope: 16, neck: 2.2, len: 3.5, swing: 0.6, period: 1.4, snap: 0.12, back: 0.45,
      short: { top: 330, slope: 20, period: 1.1, kz: 1.2, kmax: 2, up: 450 } },
  };

  // ----------------------------------------------------------------------------------------------- B15 · Charge E
  // Heber und Flug. Das Feld fährt nach oben oder fliegt, und unterwegs passiert etwas (Designbuch 2.5 und 5.4).

  /** FERRIS WHEEL (Riesenrad mit Gondel-Arten, Designbuch 5.4): Zulauf oben nach rechts, an der rechten Wand hinab zur
   *  Warteschlange. Das Rad dreht gegen den Uhrzeigersinn, die Gondeln steigen rechts senkrecht auf und nehmen die
   *  Wartenden mit (wie THE WHEEL in THE GAUNTLET). Oben links laufen sie durch die Ausstiegsrinne, von dort geht es
   *  links an der Wand hinab. Unterwegs: Die Falltür-Gondel öffnet auf halber Höhe, wer drin sitzt, fällt zurück in die
   *  Schlange; die Trampolin-Gondel wirft hoch, wer nach innen hüpft, fällt durchs Rad nach unten (schnell), wer nach
   *  außen hüpft, muss neu einsteigen; die goldene Gondel kippt vor dem Scheitel nach innen aus: Abkürzung durchs Rad.
   *  In der unteren Hälfte sind die Gondeln immer leer; dort fällt man durch sie hindurch (Zone pass), damit niemand
   *  von unten noch einmal eine ganze Runde fährt. */
  function ferrisWheel(b, c, y0) {
    const d = c.d, Z = CHARGE_E.ferris, R = Z.R * d, cw = Z.cw * d, cx = Z.cx, k5 = tand(5), k7 = tand(7), deg = PI / 180;
    const cy = y0 + Z.top, ae = -110 * deg;
    // Zulauf: Bahn nach rechts bis kurz vor die Wand, mit Anschlag links
    const fy0 = y0 + Z.fy0, fx0 = 330, fx1 = X1 - 1.6 * d, F = (x) => fy0 + (x - fx0) * tand(Z.feed);
    b.track([[fx0, F(fx0)], [fx1, F(fx1)]]); b.wall([[fx0, F(fx0) - 1.2 * d], [fx0, F(fx0)]]);
    // Warteschlange von der rechten Wand bis in die Gondelbahn (Anschlag in der Gondel)
    const P = (x) => cy + (cx + R - x) * k5, xs = cx + R - cw / 2 + 0.3 * d;
    b.track([[X1, P(X1)], [xs, P(xs)]]); b.wall([[xs, P(xs)], [xs, P(xs) - 0.6 * d]]);
    b.ferris({ x: cx, y: cy, R, n: Z.n, rps: Z.rps, cw, tilt: Z.tilt * deg, hang: 1.2 * d, kinds: Z.kinds,
      trapAt: Z.trapAt.map((a) => a * deg), dumpAt: Z.dumpAt.map((a) => a * deg), kick: Z.kick });
    // Ausstieg oben links, Rinne bis kurz vor die linke Wand; eine Wand trennt den Schacht von den Gondeln
    const ux = cx + R * cos(ae), uy = cy + R * sin(ae), xc = ux + cw / 2 - 0.3 * d, yc = uy - (xc - ux) * k7;
    const ex = X0 + 1.3 * d, ey = yc + (xc - ex) * k7, gx = cx - R - cw / 2 - 0.2 * d;
    b.track([[xc, yc], [ex, ey]]);
    const Fy = cy + Z.floor * d;
    b.wall([[gx, ey + 1.4 * d], [gx, cy + 0.45 * R]]);
    // Untere Hälfte: leere Gondeln lassen Fallende durch
    b.area({ kind: 'pass', x0: X0, y0: cy + 0.3 * R, x1: X1, y1: Fy + 3 * d, pass: true });
    b.sign(X1 - 2.4 * d, F(X1 - 2.4 * d) - 1.3 * d, 'FERRIS WHEEL', { size: 18, h: 8 });
    const path = [[CX, y0 + 10], [CX + 3 * d, F(CX + 3 * d) - 0.7 * d], [fx1, F(fx1) - 0.7 * d], [X1 - 0.8 * d, P(X1) - 1.5 * d], [xs + d, P(xs + d) - 0.7 * d]];
    for (let a = 0; a > ae; a -= 15 * deg) path.push([cx + R * cos(a), cy + R * sin(a) - 0.7 * d]);
    path.push([ux, uy - 0.7 * d], [ex + 0.5 * d, ey - 0.7 * d], [X0 + 1.1 * d, ey + 2 * d], [X0 + 1.1 * d, Fy - d]);
    return { Fy, path };
  }
  /** Gemeinsamer Zulauf der Charge E: Bahn von rechts der Mitte nach links bis kurz vor die Wand, mit Anschlag rechts.
   *  Das Feld fällt aus der Mitte darauf und links an der Wand hinab. Gibt die Höhe am linken Ende zurück. */
  function feedLeft(b, d, y0, slope = 12) {
    const fa = CX + 2 * d, fb = X0 + 1.4 * d, k = tand(slope), FA = (x) => y0 + 40 + (fa - x) * k;
    b.track([[fa, FA(fa)], [fb, FA(fb)]]); b.wall([[fa, FA(fa) - 1.2 * d], [fa, FA(fa)]]);
    return { yEnd: FA(fb), path: [[CX, y0 + 10], [fb + d, FA(fb + d) - 0.7 * d], [X0 + 0.7 * d, FA(fb) + d]] };
  }
  /** Bewegter Körper ohne Takt-Versatz (für Teile, deren Stücke genau zueinander laufen müssen). */
  function kinBody(b, shapes, pose, look = 'platform') {
    const body = b._body(shapes.map((s) => ({ rad: b.rad, ...s })), pose, { look, tag: 'platform' });
    b._add({ type: 'mover', bodies: [body] });
    return body;
  }
  const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  /** 0 bis 1: offen zwischen a und e (Bruchteile des Takts), mit weichen Rändern der Breite s. */
  const window01 = (u, a, e, s) => (u < a || u > e ? 0 : Math.min(1, smooth((u - a) / s), smooth((e - u) / s)));

  /** GEYSERS (N39): lange Bahn nach rechts mit drei Düsen im Boden, darüber eine obere Bahn mit Lücken über den Düsen.
   *  Die Düsen stoßen im Takt hoch (Zone wie das Gebläse, nur kurz und stark): Wer gerade darüber rollt, fliegt durch
   *  die Lücke auf die obere Bahn und fällt rechts direkt in den Trichter. Die anderen rollen unten weiter und nehmen den
   *  Rückweg nach links. Vor dem Ausbruch blubbert es. Kurze Fassung (o.short): Werte aus geyser.short; wer hochfliegt,
   *  hüpft dort meist von Düse zu Düse und verliert Zeit, darum meldet sie Pech (SENT FLYING) statt Glück. */
  function geysers(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_E.geyser, ...CHARGE_E.geyser.short } : CHARGE_E.geyser, feed = feedLeft(b, d, y0, Z.f1 || 12);
    const L = (x) => y0 + Z.yl + (x - X0) * tand(Z.slope), U = (x) => L(x) - Z.up * d, xe = X1 - Z.xe * d, hg = Z.gap / 2 * d, hw = Z.w / 2 * d;
    b.track([[X0, L(X0)], [xe, L(xe)]]);
    Z.at.forEach((x, i) => {
      const xa = x + hg, xb = i + 1 < Z.at.length ? Z.at[i + 1] - hg : X1 - 1.6 * d;
      b.track([[xa, U(xa)], [xb, U(xb)]]);
      b.luckSpot({ x0: xa + 0.4 * d, y0: U(xa) - 1.3 * d, x1: xb, y1: U(xb) - 0.3 * d, label: Z.ride || 'GEYSER RIDE', cool: 6, ...(Z.bad ? { note: 'bad' } : {}) });
      b.area({ kind: 'geyser', x0: x - hw, x1: x + hw, y0: U(x) - 0.6 * d, y1: L(x), fy: Z.fy, vcap: Z.vcap, period: Z.period, duty: Z.duty,
        phase: i * Z.period / 3, warn: Z.warn });
    });
    // Rückweg: eine Wand trennt ihn vom Schacht rechts, dann nach links und an der Wand hinab
    const gx = X1 - 2.0 * d, ry0 = L(xe) + 1.6 * d, RR = (x) => ry0 + (gx - x) * tand(Z.rs), rx1 = CX - Z.ret * d;
    b.wall([[gx, L(xe) - 1.6 * d], [gx, ry0]]);
    b.track([[gx, ry0], [rx1, RR(rx1)]]);
    const Fy = RR(rx1) + 2.4 * d;
    b.sign(X1 - 2.6 * d, U(X1 - 2.6 * d) - 1.4 * d, 'GEYSERS', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + 0.8 * d, L(X0) - 1.5 * d], [xe - d, L(xe - d) - 0.7 * d], [gx - d, ry0 - 0.2 * d],
      [rx1 + d, RR(rx1 + d) - 0.7 * d], [X0 + 0.8 * d, Fy - d]] };
  }

  /** BLACK HOLE (N41): Ein Ring im All (keine Schwerkraft), oben ein Einlass. Ein Strudel treibt das Feld gegen den
   *  Uhrzeigersinn, ein Sog zieht zur Mitte. Wer schnell ist, fährt außen am Ring entlang und fliegt unten links durch
   *  den Ausgang; wer zu langsam wird oder angerempelt nach innen gerät, verschwindet in der Mitte (LOST IN SPACE),
   *  bis die Fallen zu sind. Danach legt sich ein Deckel über das Loch. Als Strudel (o.whirl, Riff): gleiche Physik,
   *  gezeichnet als Wasserwirbel, Aus DOWN THE DRAIN, Schild WHIRLPOOL. */
  function blackHole(b, c, y0, o) {
    const whirl = !!(o && o.whirl);
    const d = c.d, Z = CHARGE_E.hole, Rw = Z.R * d, cx = CX, deg = PI / 180, g0 = Z.gate, gw = Rw * sin(g0 * deg), ka = tand(Z.funnel);
    const ytop = y0 + 30 + (cx - gw - X0) * ka, cy = ytop + Rw * cos(g0 * deg);
    b.track([[X0, y0 + 30], [cx - gw, ytop]]); b.track([[X1, y0 + 30], [cx + gw, ytop]]);
    const arc = (a0, a1) => { const pts = [], n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 8)); for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * deg; pts.push([cx + Rw * cos(a), cy + Rw * sin(a)]); } return pts; };
    b.track(arc(-90 + g0, Z.exitA[0])); b.track(arc(Z.exitA[1], 270 - g0));
    // Spiralarm hinter dem Ausgang: Wer ihn verpasst, wird nach innen gelenkt, zum Loch oder (wenn es zu ist) eine
    // Bahn enger um den Deckel herum; ohne ihn kreisten Einzelne lange am Rand
    if (Z.guide) { const [r0, a0, r1, a1] = Z.guide, pts = []; for (let i = 0; i <= 6; i++) { const q = i / 6, rr = (r0 + (r1 - r0) * q) * Rw, a = (a0 + (a1 - a0) * q) * deg; pts.push([cx + rr * cos(a), cy + rr * sin(a)]); } b.track(pts); }
    const hole = b.area({ kind: 'blackhole', cx, cy, R: Rw - 0.1 * d, g: Z.g, pull: { x: cx, y: cy, a: Z.pull }, swirl: { x: cx, y: cy, a: Z.swirl } });
    if (whirl) hole.whirl = true;
    const k = Z.kill * d;
    b.pit(cx - k, cx + k, cy - k, cy + k, { kill: true, depth: 0.001, how: whirl ? 'drain' : 'space', stripes: false });
    b.lid({ x0: cx - 0.75 * d, y0: cy, x1: cx + 0.75 * d, y1: cy, drop: 0.9 * d });
    const Fy = cy + Rw + Z.floor * d;
    b.sign(X0 + 2.6 * d, y0 + 30 + 1.2 * d * ka - 1.0 * d, whirl ? 'WHIRLPOOL' : 'BLACK HOLE', { size: 18, h: 8 });
    const path = [[CX, y0 + 10], [cx, ytop - 0.5 * d]];
    for (const a of [-60, -20, 20, 60, 100]) path.push([cx + (Rw - d) * cos(a * deg), cy + (Rw - d) * sin(a * deg)]);
    path.push([cx + (Rw + d) * cos(125 * deg), cy + (Rw + d) * sin(125 * deg)], [X0 + 2 * d, Fy - d]);
    return { Fy, path };
  }

  /** HALFPIPE (N37): flache Schüssel. Der Zulauf führt links hinein, rechts geht es über die Kante hinaus, aber nur mit
   *  genug Schwung. Wer zurückrollt, pendelt; unten im Boden geht im Takt eine Klappe auf, durch die man auf den langen
   *  Umweg fällt (wer gerade schnell darüber rollt, fällt auch). */
  function halfpipe(b, c, y0) {
    const d = c.d, Z = CHARGE_E.half, R = Z.R * d, cx = Z.cx, deg = PI / 180, feed = feedLeft(b, d, y0);
    const cy = feed.yEnd + Z.below * d, P = (a) => [cx + R * cos(a * deg), cy + R * sin(a * deg)];
    const [ex, ey] = P(180 - Z.edge), ke = tand(Z.edge), sx = X0 + 0.2 * d;
    b.track([[sx, ey - (ex - sx) * ke], [ex, ey]]);                   // Zulauf tangential in die linke Seite
    const hole = Z.hole, arc = (a0, a1) => { const pts = [], n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 6)); for (let i = 0; i <= n; i++) pts.push(P(a0 + (a1 - a0) * i / n)); return pts; };
    b.track(arc(180 - Z.edge, 90 + hole)); b.track(arc(90 - hole, Z.rim));
    // Ausgang über die rechte Kante: Bahn nach rechts bis kurz vor die Wand
    const [rx, ry] = P(Z.rim), xo = X1 - 1.6 * d, O = (x) => ry + (x - rx) * tand(8);
    b.track([[rx, ry], [xo, O(xo)]]);
    b.luckSpot({ x0: rx + 0.4 * d, y0: O(rx) - 1.6 * d, x1: xo, y1: O(xo) - 0.2 * d, label: 'OVER THE TOP', cool: 6 });
    // Klappe im Boden, links gelagert; im Takt nach unten offen
    const [hx, hy] = P(90 + hole), L = 2 * R * sin(hole * deg), ph = b.phase(Z.period);
    kinBody(b, [{ ax: 0, ay: 0, bx: L, by: 0, rad: b.rad * 0.8 }], (t) => {
      const u = ((t + ph) % Z.period + Z.period) % Z.period / Z.period;
      return { x: hx, y: hy, a: window01(u, 0, Z.open / Z.period, 0.06) * PI / 2 };
    }, 'piston');
    b.luckSpot({ x0: cx - 1.2 * d, y0: hy + 0.6 * d, x1: cx + 1.2 * d, y1: hy + 2.2 * d, label: 'DROPPED', note: 'bad', cool: 6 });
    // Umweg: nach links bis zur Wand, dort hinab
    const y1 = hy + 2.4 * d, D1 = (x) => y1 + (cx + 1.5 * d - x) * tand(9), x1 = X0 + 1.4 * d;
    b.track([[cx + 1.5 * d, y1], [x1, D1(x1)]]);
    const Fy = Math.max(D1(x1), O(xo)) + 2.6 * d;
    b.sign(X0 + 2.4 * d, ey - (ex - sx) * ke - 1.2 * d, 'HALFPIPE', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [sx + d, ey - (ex - sx - d) * ke - 0.7 * d], P(150), [cx, cy + R - 0.7 * d], P(30), [rx, ry - 0.7 * d],
      [xo, O(xo) - 0.7 * d], [X1 - 0.8 * d, Fy - d]] };
  }

  /** CANNON (G9, Designbuch P1): links ein schräges Rohr. Die Murmeln rollen seitlich am Verschluss hinein und sammeln
   *  sich auf dem Kolben; der stößt im Takt zu und schießt zwei bis drei auf einmal hinaus, abwechselnd stark und
   *  schwach. Weit fliegt nach vorn (BULLSEYE), kurz landet hinten (SHORT SHOT). Während des Stoßes verschließt der
   *  Kolbenrock die Öffnung, die Wartenden bleiben draußen. Gelandet wird auf einer langen Bahn zum Ausgang rechts. */
  function cannon(b, c, y0) {
    const d = c.d, Z = CHARGE_E.cannon, deg = PI / 180, feed = feedLeft(b, d, y0, Z.f1 || 12);
    const al = Z.aim * deg, ux = cos(al), uy = -sin(al), nx = -sin(al), ny = -cos(al);   // u: Rohrachse, n: Seite oben links
    const hw = Z.hw * d, L = Z.L * d, op = Z.op * d, st = Z.stroke * d, B = [X0 + Z.bx * d, y0 + Z.top * d];
    const at = (s, q) => [B[0] + ux * s + nx * q, B[1] + uy * s + ny * q], off = (s, q) => [ux * s + nx * q, uy * s + ny * q];
    // Zulauf von der linken Wand zur Öffnung
    const [ox, oy] = at(0, hw), E = [ox - 0.2 * d, oy - 0.1 * d], k = tand(Z.feed), R2 = (x) => E[1] - (E[0] - x) * k;
    b.track([[X0, R2(X0)], E]);
    // Rohr: unten rechts geschlossen und länger (Hülse für den Kolben), oben links erst ab der Öffnung
    b.wall([at(-st - 0.4 * d, -hw), at(L, -hw)]); b.wall([at(op, hw), at(L, hw)]);
    // Kolben mit Rock; ein starker und ein schwacher Stoß je Doppeltakt
    const P = Z.period, ph = b.phase(2 * P), md = (x, m) => ((x % m) + m) % m;
    const H = Z.hold, shot = (u, dur) => (u < 0 ? 0 : u < dur ? u / dur : u < dur + H ? 1 : u < dur + H + Z.back ? 1 - smooth((u - dur - H) / Z.back) : 0);
    const push = (t) => { const u = md(t + ph, 2 * P); return st * (u < P ? shot(u, Z.fast) : shot(u - P, Z.slow)); };
    const [p0x, p0y] = off(0, -hw + 0.15 * d), [p1x, p1y] = off(0, hw), [s1x, s1y] = off(-st - 0.3 * d, hw);
    kinBody(b, [{ ax: p0x, ay: p0y, bx: p1x, by: p1y, rest: 0.1 }, { ax: p1x, ay: p1y, bx: s1x, by: s1y }],
      (t) => { const p = push(t); return { x: B[0] + ux * p, y: B[1] + uy * p, a: 0 }; }, 'piston');
    // Landebahn: beginnt außen am Rohr eine Murmel unter der Mündung und fällt leicht nach rechts zum Ausgang
    const M = at(L, 0), yr = M[1] + Z.under * d, sr = (B[1] - ny * hw - yr) / sin(al), xr = at(sr, -hw)[0] + 0.1 * d;
    const lx1 = X1 - 1.6 * d, LB = (x) => yr + (x - xr) * tand(5);
    b.track([[xr, LB(xr)], [lx1, LB(lx1)]]);
    const fx = (q) => M[0] + q * d;
    b.luckSpot({ x0: lx1 - 4.5 * d, y0: LB(lx1 - 4.5 * d) - 3.2 * d, x1: lx1 - 0.4 * d, y1: LB(lx1) - 1.2 * d, label: 'BULLSEYE', cool: 6 });
    b.luckSpot({ x0: fx(Z.short[0]), y0: LB(fx(Z.short[0])) - 1.7 * d, x1: fx(Z.short[1]), y1: LB(fx(Z.short[1])) - 0.9 * d, label: 'SHORT SHOT', note: 'bad', cool: 6 });
    const Fy = LB(lx1) + 2.4 * d;
    b.sign(X0 + 2.4 * d, R2(X0 + 2.4 * d) - 1.3 * d, 'CANNON', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + 0.8 * d, R2(X0 + 0.8 * d) - 0.7 * d], [E[0], E[1] - 0.7 * d], at(L * 0.5, 0), [M[0] + 3 * d, M[1] - 2 * d],
      [CX + 2 * d, LB(CX + 2 * d) - 1.6 * d], [lx1 - 2 * d, LB(lx1 - 2 * d) - 0.7 * d], [X1 - 0.8 * d, Fy - d]] };
  }

  /** STAIR LIFT (N9): breite Stufen links unten bis rechts oben, die sich abwechselnd heben und senken. Oben angekommen
   *  rollt man auf die nächste, die gerade unten ist (eine halbe Murmel tiefer); so wandert das Feld treppauf. Oben
   *  rechts geht es an der Wand hinab. */
  function stairLift(b, c, y0) {
    const d = c.d, Z = CHARGE_E.stair, W = Z.w * d, sp = W + 0.12 * d, tl = Z.tilt * PI / 180, feed = feedLeft(b, d, y0);
    const yb = y0 + Z.base, x0 = X0 + 1.5 * d, ph0 = b.phase(Z.period);
    b.track([[X0, yb - 1.5 * d], [x0 - 0.15 * d, yb - 0.3 * d]]);       // Auffang zur ersten Stufe
    let xr = 0, yTop = 0;
    for (let i = 0; i < Z.n; i++) {
      const xc = x0 + i * sp + W / 2, yd = yb - i * Z.step * d, yu = yd - Z.stroke * d, ph = ph0 + (i % 2) * Z.period / 2;
      kinBody(b, [{ ax: -W / 2, ay: 0, bx: W / 2, by: 0 }, { ax: -W / 2, ay: 0, bx: -W / 2, by: 1.8 * d }, { ax: W / 2, ay: 0, bx: W / 2, by: 1.8 * d }], (t) => {
        const u = ((t + ph) % Z.period + Z.period) % Z.period / Z.period;
        const a = Z.rise, up = u < a ? smooth(u / a) : u < 0.5 ? 1 : u < 0.5 + a ? 1 - smooth((u - 0.5) / a) : 0;
        return { x: xc, y: yd - (yd - yu) * up, a: tl };
      }, 'platform');
      xr = xc + W / 2; yTop = yu;
    }
    // Ausgang oben rechts
    const ex = xr + 0.2 * d, ey = yTop + W / 2 * tand(Z.tilt) + 0.5 * d, xo = X1 - 1.6 * d, E = (x) => ey + (x - ex) * tand(6);
    b.track([[ex, ey], [xo, E(xo)]]);
    const Fy = yb + 2.6 * d;
    b.sign(X0 + 2.4 * d, yb - 2.6 * d, 'STAIR LIFT', { size: 18, h: 8 });
    const path = [...feed.path, [X0 + 0.8 * d, yb - 1.6 * d]];
    for (let i = 0; i < Z.n; i++) path.push([x0 + i * sp + W / 2, yb - i * Z.step * d - Z.stroke * d * 0.5 - 0.7 * d]);
    path.push([xo, E(xo) - 0.7 * d], [X1 - 0.8 * d, Fy - d]);
    return { Fy, path };
  }

  /** ESCAPEMENT (N17): Doppeltrichter mit zwei Hälsen. Unter jedem Hals eine Klappe; ein Anker wippt im Takt und öffnet
   *  abwechselnd links und rechts (tick, tack). Je Öffnung kommen ein bis zwei Murmeln durch. */
  function escapement(b, c, y0) {
    const d = c.d, Z = CHARGE_E.esc, k = tand(Z.slope), kt = tand(Z.tent), gx = Z.gapx * d, hn = Z.neck / 2 * d, nh = Z.neckH * d;
    const yN = y0 + Z.top, xL = CX - gx, xR = CX + gx;
    b.track([[X0, yN - (xL - hn - X0) * k], [xL - hn, yN]]); b.track([[X1, yN - (X1 - xR - hn) * k], [xR + hn, yN]]);
    b.track([[xL + hn, yN], [CX, yN - (CX - xL - hn) * kt], [xR - hn, yN]]);
    for (const x of [xL - hn, xL + hn, xR - hn, xR + hn]) b.wall([[x, yN], [x, yN + nh]]);
    const P = Z.period, ph = b.phase(P), op = Z.open / P;
    const openAt = (t, s) => { const u = ((t + ph) % P + P) % P / P; return s < 0 ? window01(u, 0, op, 0.06) : window01(u, 0.5, 0.5 + op, 0.06); };
    for (const s of [-1, 1]) {
      const hx = s < 0 ? xL - hn : xR + hn;
      kinBody(b, [{ ax: 0, ay: 0, bx: -s * 2 * hn, by: 0, rad: b.rad * 0.8 }], (t) => ({ x: hx, y: yN + nh, a: -s * openAt(t, s) * PI / 2 }), 'piston');
    }
    // Anker (nur Bild, Maske 8): wippt zur offenen Seite
    const ay = yN + nh + 1.7 * d, arm = gx - hn;
    kinBody(b, [{ ax: 0, ay: 0, bx: -arm, by: -1.3 * d, mask: 8 }, { ax: 0, ay: 0, bx: arm, by: -1.3 * d, mask: 8 }, { ax: 0, ay: -0.3 * d, bx: 0, by: 1.1 * d, mask: 8 }],
      (t) => ({ x: CX, y: ay, a: 0.22 * (openAt(t, 1) - openAt(t, -1)) }), 'piston');
    const Fy = yN + nh + 3.4 * d;
    b.sign(X0 + 2.4 * d, yN - (xL - hn - X0 - 2.4 * d) * k - 1.4 * d, 'ESCAPEMENT', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], [CX, yN - (CX - xL - hn) * kt - 0.7 * d], [xL, yN - 0.5 * d], [xL, yN + nh + d], [CX, Fy - d]] };
  }

  /** GOLDEN TOOTH (G2): vier Rampen im Zickzack. Wo man von einer Rampe auf die nächste fällt, steht an der Wand ein
   *  goldener Zahn: Wer auf ihn fällt, wird im Bogen nach vorn geworfen (Abstoß wie ein Trampolin, 35° nach vorn) und
   *  überholt in der Luft. Wer daneben landet, rollt normal weiter. */
  function goldenTooth(b, c, y0) {
    const d = c.d, Z = CHARGE_E.tooth, k = tand(Z.slope), tw = Z.w * d, ta = tand(Z.ang);
    let y = y0 + 40, path = [[CX, y0 + 10]];
    for (let i = 0; i < Z.n; i++) {
      const dir = i % 2 ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - Z.gap * d : X0 + Z.gap * d, Rp = (x) => y + Math.abs(x - xa) * k;
      b.track([[xa, Rp(xa)], [xb, Rp(xb)]]);
      if (i > 0) {
        // Zahn an der Wand, wo man von der Rampe darüber landet; Fläche zeigt 35° nach vorn (in Laufrichtung) nach oben
        const xl = xa + dir * tw, yl = Rp(xl) - 0.12 * d, yw = yl - tw * ta;
        b.world.addStatic({ ax: xl, ay: yl, bx: xa, by: yw, rad: b.rad, rest: 0.85, kick: Z.kick, tag: 'tramp' });
        b.area({ kind: 'tooth', x0: Math.min(xa, xl), x1: Math.max(xa, xl), y0: yw, y1: yl + 0.2 * d, surf: [[xl, yl], [xa, yw]] });
        b.luckSpot({ x0: Math.min(xa, xl) - 0.2 * d, x1: Math.max(xa, xl) + 0.2 * d, y0: yw - 1.0 * d, y1: yl, label: 'GOLDEN TOOTH', cool: 4 });
      }
      path.push([xa + dir * 1.2 * d, Rp(xa + dir * 1.2 * d) - 0.7 * d], [xb - dir * 0.8 * d, Rp(xb - dir * 0.8 * d) - 0.7 * d]);
      y = Rp(xb) + Z.drop * d;
    }
    const Fy = y + 0.6 * d;
    b.sign(X0 + 2.4 * d, y0 + 40 - 1.2 * d, 'GOLDEN TOOTH', { size: 18, h: 8 });
    path.push([CX, Fy - d]);
    return { Fy, path };
  }
  const CHARGE_E = {
    ferris: { cx: 535, R: 5.0, n: 6, cw: 3.2, rps: -0.18, tilt: 6, top: 470, floor: 9.5, fy0: 70, feed: 13, kick: 520,
      kinds: ['normal', 'trap', 'tramp', 'normal', 'gold', 'tramp'], trapAt: [-50, -30], dumpAt: [-80, -60] },
    geyser: { yl: 400, slope: 12, f1: 20, xe: 4.4, rs: 14, ret: -2.5, up: 3.6, at: [330, 560, 790], gap: 2.6, w: 1.8, fy: -5200, vcap: 650, period: 1.4, duty: 0.45, warn: 0.45,
      short: { slope: 15, rs: 18, ret: -5.0, ride: 'SENT FLYING', bad: true } },
    hole: { R: 4.6, gate: 14, funnel: 18, g: 0, pull: 650, swirl: 900, kill: 0.45, exitA: [100, 140], guide: [0.6, 50, 0.93, 98], floor: 2.2 },
    half: { cx: 590, R: 5.0, below: 3.2, edge: 25, hole: 15, rim: 25, period: 1.5, open: 0.5 },
    cannon: { bx: 4.0, top: 7.0, f1: 16, feed: 18, aim: 40, hw: 0.85, L: 3.4, op: 1.9, stroke: 2.1, period: 0.8, fast: 0.07, slow: 0.13, hold: 0.05, back: 0.18, under: 1.0, short: [3.5, 6.5] },
    stair: { n: 3, w: 3.0, stroke: 1.6, step: 1.0, period: 2.0, rise: 0.22, tilt: 15, base: 480 },
    esc: { slope: 14, tent: 28, gapx: 2.6, neck: 1.75, neckH: 0.9, top: 230, period: 0.9, open: 0.4 },
    tooth: { n: 4, slope: 16, gap: 2.6, drop: 2.2, w: 1.3, ang: 35, kick: 700 },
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
    { id: 'luckyslots', title: 'LUCKY SLOTS', batch: 'B11', world: 'gold', field: 14, keep: 10, hazard: true, trapsAt: 2, build: luckySlots, tags: T(['fastlane'], ['slowlane'], ['door', 'late']) },
    { id: 'moguls', title: 'MOGULS', batch: 'B11', world: 'ice', field: 24, keep: 16, build: moguls, tags: T(['moguls'], []) },
    { id: 'press', title: 'THE PRESS', batch: 'B11', world: 'slate', field: 14, keep: 10, build: press, tags: T([], ['press']) },
    { id: 'popcorn', title: 'POPCORN', batch: 'B11', world: 'sand', field: 14, keep: 10, build: popcorn, tags: T(['popcorn'], ['popcorn']) },
    { id: 'coinpusher', title: 'COIN PUSHER', batch: 'B11', world: 'gold', field: 14, keep: 10, hazard: true, trapsAt: 2, build: coinPusher, tags: T([], ['pusher'], ['pushed', 'late']) },
    { id: 'wreckingball', title: 'WRECKING BALL', batch: 'B11', world: 'dusk', field: 14, keep: 10, hazard: true, trapsAt: 2, build: wreckingBall, tags: T([], ['ball'], ['knocked', 'late']) },
    { id: 'kickbacks', title: 'KICKBACKS', batch: 'B11', world: 'night', field: 14, keep: 10, build: kickbacks, tags: T([], ['kickback']) },
    { id: 'ferris', title: 'FERRIS WHEEL', batch: 'B15', world: 'dusk', field: 14, keep: 10, build: ferrisWheel, tags: T(['goldcar'], ['trapdoor']) },
    { id: 'escapement', title: 'ESCAPEMENT', batch: 'B15', world: 'gold', field: 14, keep: 10, build: escapement, tags: T([], ['tick']) },
    { id: 'stairlift', title: 'STAIR LIFT', batch: 'B15', world: 'slate', field: 14, keep: 10, build: stairLift, tags: T([], ['stairs']) },
    { id: 'cannon', title: 'CANNON', batch: 'B15', world: 'night', field: 14, keep: 10, build: cannon, tags: T(['bullseye'], ['shortshot']) },
    { id: 'halfpipe', title: 'HALFPIPE', batch: 'B15', world: 'petrol', field: 14, keep: 10, build: halfpipe, tags: T(['overthetop'], ['dropped']) },
    { id: 'geysers', title: 'GEYSERS', batch: 'B15', world: 'forest', field: 14, keep: 10, build: geysers, tags: T(['geyser'], []) },
    { id: 'blackhole', title: 'BLACK HOLE', batch: 'B15', world: 'violet', field: 14, keep: 10, hazard: true, trapsAt: 2, build: blackHole, tags: T([], ['blackhole'], ['space', 'late']) },
    { id: 'goldentooth', title: 'GOLDEN TOOTH', batch: 'B15', world: 'gold', field: 14, keep: 10, build: goldenTooth, tags: T(['goldtooth'], []) },
  ];
  const BASE = LEVELS.clocktower;
  const finalBuild = LEVELS.trapkamin.sections.find((s) => s.id === 'final').build;
  /** Ein Teil als eigenes Level lg-<id> anmelden (auch für die Teile aus gallery-liga2.js). P.hurry: HURRY UP! in
   *  der Etappe (Faktor), P.events: zusätzliche Felder des Abschnitts. */
  function registerPart(P) {
    register({
      ...BASE, id: `lg-${P.id}`, title: P.title, hook: '', rules: { ...BASE.rules }, castN: P.field, gold: null, premiere: [P.id],
      bounds: { x0: 0, y0: 0, x1: 1080, y1: P.h || 3600 }, quota: [P.keep, P.keep],
      sections: [
        { id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, hurry: P.hurry, build: stage(P), tags: P.tags },
        { id: 'end', title: 'END', world: 'slate', placeholder: true, build: catchBasin, tags: T([], []) },
      ],
      menu: `Galerie ${P.batch} · ${P.title} (in Arbeit)`,
    });
  }
  for (const P of PARTS) registerPart(P);
  /** Probe-Turm einer Charge: vier Teile hintereinander und das Finale aus TRAP TOWER (Drehbühne). look: Themenwelt
   *  (06.12.2026), sonst die Optik von CLOCK TOWER. */
  /** h: Höhe des Turms (Rahmen fürs Aus); hohe Teile wie in Charge C brauchen mehr als die üblichen 9000. */
  function probe(id, title, ids, menu, look, h = 9000) {
    const parts = ids.map((p) => PARTS.find((q) => q.id === p));
    return register({
      ...BASE, id, title, hook: 'PICK YOUR MARBLE!', rules: { ...BASE.rules }, gold: null, premiere: ids, look: look || BASE.look,
      bounds: { x0: 0, y0: 0, x1: 1080, y1: h }, quota: [16, 12, 9, 6, 1],
      sections: [
        ...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, hurry: P.hurry, build: stage(P), tags: P.tags })),
        { id: 'final', title: 'FINAL', world: 'gold', build: finalBuild, tags: T([], ['turntable'], []) },
      ],
      menu,
    });
  }
  probe('lg-probe-zones', 'ZONE TOWER', ['caramel', 'speedstrip', 'moonzone', 'blower'], 'Galerie B10 · Probe-Turm Zonen (in Arbeit)', 'reefHoch');
  probe('lg-probe-a', 'FUNFAIR TOWER', ['moguls', 'luckyslots', 'press', 'wreckingball'], 'Galerie B11 · Probe-Turm Charge A (in Arbeit)', 'bakeryHoch');
  probe('lg-probe-e', 'SKY TOWER', ['blackhole', 'cannon', 'ferris', 'geysers'], 'Galerie B15 · Probe-Turm Charge E (in Arbeit)', 'snowdayHoch');

  EBS.KnockoutLigaParts = { PARTS, ZONES, CHARGE_A, CHARGE_E, stage, funnel, funnelY, catchBasin, probe, registerPart, T,
    feedLeft, kinBody, smooth, window01, bumps, slotLid, CX, X0, X1 };
})(typeof window !== 'undefined' ? window : globalThis);
