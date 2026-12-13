/* Marble Knockout · Murmel-Liga, Finale-Baukasten (Plan Kurzformat vom 11.12.2026, Abschnitt 3).
 *
 * Ein Finale ist der Bau des letzten Abschnitts eines Sprint-Turms im Kurzformat (sprint.js, o.v 3): vier Murmeln,
 * 5 bis 6 s, und jedes Mal ein anderes Ende. Jeder Eintrag in FINALES nennt Bau, Kennzeichen, Regelzeile und den Text
 * der Siegerkarte.
 *
 * F1 SNOWBALL!: drei Abfahrten im Zickzack. Oben links wartet ein Riesenschneeball hinter einem Holzkeil; kurz nachdem
 * die Vier unten sind, rollt er los. Wen er berührt, der steckt im Ball und ist raus (SNOWBALLED); der Ball wird dabei
 * etwas größer. Die Erste im Ziel gewinnt. Der Ball ist nur Bild und Regel, kein Körper: Er schiebt niemanden.
 * Drehbuch (verdeckt, per Seed reproduzierbar): Er bleibt dicht hinter der Letzten und darf erst zu festen Zeiten
 * zuschnappen (when, Sekunden nach seinem Start), vor dem Sieg höchstens zweimal; die Führende holt er nie. Liegt er
 * weit zurück, rollt er schneller, damit er im Bild bleibt. Nach dem Sieg holt er, wer noch nicht im Ziel ist.
 *
 * F3 FINAL JUMP: Fangbahn nach rechts, an der Wand hinab auf einen steilen Anlauf nach links, eine runde Skischanze,
 * dann eine Lücke über einem Schokoladensee und eine Landebahn mit dem Ziel. Wer zu kurz springt, fällt in die
 * Schokolade und ist raus (INTO THE CHOCOLATE). Die Erste über der Ziellinie gewinnt.
 * Drehbuch (verdeckt, per Seed reproduzierbar): Der Plan steht beim Bau fest. Die Ersten am Tor vor dem Bogen springen
 * zu kurz (eine oder zwei), die Nächste knapp über die Kante, die danach oft weit; so fällt die Entscheidung erst in
 * der letzten Sekunde, manchmal mit Überholen in der Luft. Auf dem Bogen geht das Tempo leise zum Ziel des Plans.
 *
 * F6 THE CLAW: Die Vier fallen in einen Greifautomaten auf einen Berg aus Plüschspielzeug. Der Greifer fährt über
 * eine von ihnen, senkt sich, packt zu und trägt sie zum Preisschacht links hinter der Glaswand. Wen er dort
 * fallen lässt, die gewinnt (GOT PICKED!). Drehbuch (verdeckt, per Seed reproduzierbar): Der erste Griff rutscht
 * immer ab, früh (SLIPPED!) oder knapp vor der Glaswand (SO CLOSE!), manchmal auch der zweite; danach greift er die
 * Abgerutschte noch einmal oder die Nächste. Die Logik steht in levelsim.js (clawLogic), das Bild in art.js.
 *
 * F5 MUSICAL CUPS: Die Vier fallen auf ein Muffinblech mit drei Bechern, das auf einem Tortenständer schaukelt. Solange
 * die Musik spielt (Grammophon), rollen sie als Reihe hin und her; die Becher sind zu. MUSIC STOPS!: Alle stürzen zu den
 * Bechern, ein Becher öffnet sich erst unter seiner Murmel. Wer übrig ist, rollt ans Ende, das Blech kippt, das Tor
 * klappt auf, sie fällt in die Teigschüssel (NO CUP). Runde 2: Die Becher werfen die Drei wieder hoch, nur der mittlere
 * bleibt; die Musik stoppt, sobald er zwischen zwei Murmeln liegt. Beide stürzen hin, wer zuerst drinsitzt, gewinnt
 * (GOT THE CUP!). Drehbuch (verdeckt, per Seed reproduzierbar): wann die Musik in Runde 1 stoppt und wer das Duell
 * gewinnt. Die Logik steht in levelsim.js (cupsLogic), das Bild in art.js.
 *
 * F2 LAST DOOR (Riff, als Truhe): Die Vier rollen eine kurze Bahn nach rechts, fallen an der Wand auf die lange Bahn
 * nach links. Dort geht die Tür zur Schatzkammer langsam zu, und kurz davor lauert unter der Bahn eine Truhe mit
 * Zähnen. Sie schnappt einmal nach einer von ihnen (EATEN BY THE CHEST). Wer zuerst unter der Tür durch ist, gewinnt
 * (MADE IT IN!); gleich danach fällt die Tür zu, knapp vor der Nächsten, die abprallt.
 * Drehbuch (verdeckt, per Seed reproduzierbar): nach wem die Truhe schnappt, wie schnell die Tür schließt und dass die
 * Verfolgerinnen vor der Tür etwas Abstand halten. Die Logik steht in levelsim.js (doorLogic), das Bild in art.js.
 *
 * F7 THIN ICE (Winter): Die Vier fallen auf eine Eisscholle aus sieben Platten über dem Eiswasser. Die Scholle
 * schaukelt, die Murmeln rutschen mit. Immer wieder neigt sie sich zu einer Seite, dort reißt die äußere Platte und
 * kippt ins Wasser; wer darauf liegt, ist raus (THE ICE BROKE). Manchmal rutscht die Murmel im letzten Moment herunter
 * (CLOSE CALL). Die Scholle wird so Stück für Stück kleiner; die Letzte auf dem Eis gewinnt (SURVIVED!).
 * Drehbuch (verdeckt, per Seed reproduzierbar): Reihenfolge der Brüche (Seite je Bruch) und welche davon knapp
 * ausgehen (ein- oder zweimal, nie der letzte). Wer fällt, ergibt sich aus der Reihe auf der Scholle. Die Logik steht
 * in levelsim.js (iceLogic), das Bild in art.js.
 *
 * F4 ROULETTE (Kaminzimmer): Ein großes Roulette-Rad steht vor dem Kamin. Die Vier fallen von vorn hinein und rollen
 * innen auf dem Ring. Das Rad dreht sich, wird langsamer und kriecht zum Halt; im Rand sitzt eine rote Tasche. Wer
 * beim Halt über ihr liegt, fällt hinaus in die Schublade darunter (RED POCKET). Kriecht die Tasche vorher knapp unter
 * einer anderen durch, ist das ein CLOSE CALL. Dreimal, dann ist die Letzte im Rad Siegerin (LAST ONE IN!); zum Schluss
 * dreht das Rad die Tasche langsam unter ihr weg.
 * Drehbuch (verdeckt, per Seed reproduzierbar): Auf welchem Platz der Reihe am Boden die Tasche je Drehung hält (von
 * vorn in Drehrichtung gezählt; ab Platz 2 kriecht sie vorher unter einer anderen durch). Wer dort liegt, ergibt sich
 * aus dem Rollen im Rad. Die Logik steht in levelsim.js (roulLogic), das Bild in art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const G = EBS.KnockoutLigaParts;

  /** Startwerte F1 (Längen in Murmeln d, Tempo in E/s): Ball r0 (wächst je Fang um grow), Gefälle der drei Bahnen in
   *  Grad, Abstand der Bahnen gap, Fallhöhe aus der Schleuse fall (E), Start delay s nach der Freigabe, Anlauf acc bis
   *  vmax, far: so weit hinter der Letzten rollt er mit boost mal vmax, Ziel bei x xf, when: ab diesen Zeiten nach dem
   *  Start darf er die nächste holen (so viele vor dem Sieg; im Finale gibt es keine Quote, trapsAt greift dort nicht),
   *  keep: so viel Luft (d) lässt er vor Geschützten. */
  const SNOW = { r0: 1.5, grow: 0.12, kA: 11, kB: 12, kC: 8, gap: 4.2, fall: 230, delay: 0.6, acc: 1500, vmax: 900, far: 5, boost: 1.3, xf: 760, when: [1.6, 3.6], keep: 0.5 };

  /** Bahn des Balls: Punkte, Länge bis zu jedem Punkt, Drehsinn je Stück (rechts +1, links -1). */
  function rail(pts, R0) {
    const cum = [0], dir = [], rot = [0];
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      cum.push(cum[i - 1] + l); dir.push(pts[i][0] >= pts[i - 1][0] ? 1 : -1); rot.push(rot[i - 1] + dir[i - 1] * l / R0);
    }
    const seg = (s) => { let i = 0; while (i < pts.length - 2 && s > cum[i + 1]) i++; return i; };
    const at = (s) => {
      const i = seg(s), l = cum[i + 1] - cum[i], f = l > 0 ? Math.min(1, Math.max(0, (s - cum[i]) / l)) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    };
    const turn = (s) => { const i = seg(s); return rot[i] + dir[i] * (Math.min(s, cum[i + 1]) - cum[i]) / R0; };
    /** Nächster Punkt der Bahn zu (x, y), als Länge s. */
    const proj = (x, y) => {
      let best = Infinity, bs = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], ay = pts[i][1], ex = pts[i + 1][0] - ax, ey = pts[i + 1][1] - ay, ll = ex * ex + ey * ey;
        let t = ll > 0 ? ((x - ax) * ex + (y - ay) * ey) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - ax - ex * t, dy = y - ay - ey * t, d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; bs = cum[i] + (cum[i + 1] - cum[i]) * t; }
      }
      return bs;
    };
    return { cum, len: cum[cum.length - 1], at, turn, proj };
  }

  /** Startwerte F3 (Längen in Murmeln d, Winkel in Grad): Fallhöhe aus der Schleuse fall (E), Fangbahn kA bis edge
   *  vor der rechten Wand, darunter (step) der Anlauf mit slope bis xk, Bogen mit Radius R bis lip aufwärts, Lücke gap (E)
   *  über dem Schokoladensee (pool tief), Landebahn drop (E) tiefer mit land, Ziel xf hinter der Landekante.
   *  Drehbuch: mit two zwei Fehlsprünge, sonst einer; die Nächste landet safe hinter der Kante, die danach mit long weit
   *  (far), spätere fallen mit late. short: Ein Fehlsprung erreicht die Höhe der Kante schon nach diesem Anteil der
   *  Lücke. safe und far sind Zielpunkte der Rechnung; die Murmel löst sich etwas vor der Lippe und landet rund 0,7 d
   *  davor (gemessen: safe 1,7 bis 2,1 d, far 3,1 bis 4,1 d hinter der Kante). gain: so schnell (1/s) geht das Tempo
   *  auf dem Bogen zum Ziel; ab 60 ist es in jedem Schritt genau das Ziel. crowd: Folgt einer, die zu kurz springen soll,
   *  eine andere näher als crowd (d), springt die auch zu kurz (levelsim, jumpLogic). */
  const JUMP = { fall: 230, kA: 9, edge: 2.4, step: 2.4, slope: 34, xk: 870, R: 190, lip: 22, gap: 300, drop: 60, land: 20, xf: 4.6, pool: 2.2,
    two: 0.45, long: 0.6, late: 0.5, safe: 2.4, far: 3.9, short: 0.8, gain: 60, crowd: 2.5 };

  function jumpFinal(b, c) {
    const d = c.d, Z = JUMP, [x0, y0] = c.prev.exit, rad = b.rad, r = d / 2, deg = (a) => a * Math.PI / 180;
    // Fangbahn nach rechts; an ihrem Ende fällt das Feld an der Wand hinab auf den Anlauf
    const kA = tand(Z.kA), A = (x) => y0 + Z.fall + (x - x0) * kA, xa1 = 1050 - Z.edge * d;
    b.track([[30, A(30)], [xa1, A(xa1)]]);
    // Anlauf von der rechten Wand nach links, dann der Bogen bis zur Lippe (wie BIG JUMP in TOY TOWER)
    const yB = A(xa1) + Z.step * d, B = (x) => yB + (1050 - x) * tand(Z.slope), run = [[1050, yB], [Z.xk, B(Z.xk)]];
    const s0 = deg(Z.slope), s1 = -deg(Z.lip), n = 10, ds = Z.R * (s0 - s1) / n;
    for (let k = 1; k <= n; k++) {
      const f = s0 - (s0 - s1) * (k - 0.5) / n, [px, py] = run[run.length - 1];
      run.push([px - ds * Math.cos(f), py + ds * Math.sin(f)]);
    }
    b.track(run);
    const [xt, yt] = run[run.length - 1];
    // Landebahn bis an die linke Wand; Ziel xf hinter der Kante (Fahrt nach links: a oben, b unten)
    const xl = xt - Z.gap, yl = yt + Z.drop, kC = tand(Z.land), C = (x) => yl + (xl - x) * kC;
    b.track([[xl, yl], [30, C(30)]]);
    const xf = xl - Z.xf * d, lo = C(xf) - rad;
    b.finishLine({ ax: xf, ay: lo - 3 * d, bx: xf, by: lo });
    // Schokoladensee unter der Lücke: Wer tiefer als depth sinkt, ist raus; Grund und Seiten unsichtbar
    const top = Math.max(yt, yl) + 0.6 * d, bot = top + Z.pool * d;
    b.pit(xl + 4, xt - 4, top, bot, { kill: true, depth: 0.9 * d, how: 'choco', stripes: false, look: 'choc', tagBelow: top + 3.1 * d });   // Karten unter der Schüssel (art.js chocBowl)
    b.track([[xl, yl + rad], [xl, bot]], { hidden: true }); b.track([[xt, yt + rad], [xt, bot]], { hidden: true });
    b.track([[xl, bot], [xt, bot]], { hidden: true });
    G.deco(b, 'water', { x0: xl - d, y0: top - 3 * d, x1: xt + d, y1: bot + d }, { x0: xl, x1: xt, y: top + 0.4 * d, y1: bot, choc: true });
    // Ziel-Tempo an der Lippe: Wurfparabel der Murmelmitte durch einen Punkt (X, Y)
    const g = b.world.o.gravity, th = deg(Z.lip), cs = Math.cos(th), cx = xt + r * Math.sin(th), cy = yt - r * cs;
    const vAt = (X, Y) => { const D = cx - X; return Math.sqrt(g * D * D / (2 * cs * cs * (Y - cy + D * Math.tan(th)))); };
    const onC = (x) => C(x) - r / Math.cos(deg(Z.land));
    const vt = [vAt(xt - Z.short * Z.gap, yl + r), vAt(xl - Z.safe * d, onC(xl - Z.safe * d)), vAt(xl - Z.far * d, onC(xl - Z.far * d))];
    // Plan: 0 zu kurz, 1 knapp sicher, 2 weit; in der Reihenfolge am Tor
    const rn = b.rng, plan = [], two = rn.next() < Z.two;
    plan.push(0); if (two) plan.push(0);
    plan.push(1); plan.push(rn.next() < Z.long ? 2 : 1);
    while (plan.length < 4) plan.push(rn.next() < Z.late ? 0 : 1);
    const el = { type: 'jumper', gx: Z.xk + 0.5 * d, gy: A(xa1) + d, xt, yt, vt, gain: Z.gain, crowd: Z.crowd * d, n: 0, bodies: [],
      box: { x0: 0, y0: yB - d, x1: 1080, y1: bot + d } };
    for (let i = 0; i < 4; i++) { el['p' + i] = plan[i]; el['rid' + i] = -1; }
    b._add(el);
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [xa1, A(xa1) - o], [1050 - 1.2 * d, B(1050 - 1.2 * d) - o],
      ...run.slice(1).map(([x, y]) => [x, y - o]), [xl, yl - o], [xf, C(xf) - o]];
    return { path, fin: b.finish, entry: c.prev.exit, exit: null };
  }

  /** Startwerte F6 (Längen in Murmeln d, Tempo in E/s, Zeiten in s): Fallhöhe aus der Schleuse fall, Boden als flache
   *  Mulde mit slope Grad, Glaswand guard hoch, Preisschacht chute breit, sein Boden tray unter der Mulde, Ziellinie finY
   *  unter der Glaswand-Oberkante; Schiene rail über der Glaswand, Traghöhe lift (Murmelmitte über der Glaswand).
   *  Greifer: wartet wait, fährt mit vx, senkt sich mit down, schließt in close, hebt mit up, trägt mit carry, öffnet in
   *  open, nach dem Abrutschen pause. reach: so weit um den Griffpunkt packt er zu. Drehbuch: two Anteil mit zwei
   *  Abrutschern, late Anteil knapp vor der Glaswand, same Anteil, bei dem er danach dieselbe noch einmal greift. */
  const CLAW = { fall: 8.5, slope: 8, guard: 3.0, chute: 6.0, tray: 3.2, finY: 1.2, rail: 3.0, lift: 1.6,
    wait: 0.5, vx: 950, down: 1300, close: 0.2, up: 1100, carry: 760, open: 0.12, pause: 0.2, reach: 1.6,
    two: 0.3, late: 0.5, same: 0.3 };

  function clawFinal(b, c) {
    const d = c.d, Z = CLAW, [x0, y0] = c.prev.exit, { X0, X1 } = G;
    // Preisschacht links (die Schleuse liegt rechts der Mitte), Becken rechts davon bis an die Wand
    const xg = X0 + Z.chute * d, k = tand(Z.slope), xm = (xg + X1) / 2, yb = y0 + Z.fall * d;
    if (x0 < xg + 3 * d) throw new Error('THE CLAW: Schleuse zu weit links');
    const F = (x) => yb - Math.abs(x - xm) * k, yg = F(xg) - Z.guard * d, yT = yb + Z.tray * d;
    // Mulde (der Berg aus Plüschspielzeug zeichnet art.js), Glaswand bis hinab zum Schacht, Schachtboden
    b.track([[xg, F(xg)], [xm, yb], [X1, F(X1)]], { hidden: true });
    b.wall([[xg, yg], [xg, yT]]);
    b.track([[X0, yT], [xg, yT + 0.3 * d]]);
    const yF = yg + Z.finY * d;
    b.finishLine({ ax: X0 + 6, ay: yF, bx: xg - 6, by: yF });
    // Drehbuch: wie oft er abrutscht, wo und wen er danach greift (je Abrutscher)
    const rn = b.rng, slips = rn.next() < Z.two ? 2 : 1;
    const yr = yg - Z.rail * d, yUp = yg - Z.lift * d, xh = (X0 + xg) / 2;
    const el = { type: 'claw', xg, xm, yb, k, x0: X0, x1: X1, xh, yr, yUp, yg, yT, yF, wait: Z.wait, vx: Z.vx, down: Z.down, close: Z.close, up: Z.up,
      carry: Z.carry, open: Z.open, pause: Z.pause, reach: Z.reach * d, nSlip: slips,
      ph: 0, t0: 0, hx: xh, gy: yUp, n: 0, rid: -1, tid: -1, sx: 0, last: -1, win: -1, bodies: [],
      box: { x0: 0, y0: yr - 2 * d, x1: 1080, y1: yT + 2 * d }, calm: { x0: xg, y0: yg - 2 * d, x1: X1, y1: yb + d } };
    for (let i = 0; i < 2; i++) { el['late' + i] = rn.next() < Z.late ? 1 : 0; el['same' + i] = rn.next() < Z.same ? 1 : 0; }
    el.first = Math.floor(rn.next() * 4);
    el.state = () => [el.ph, el.t0, el.hx, el.gy, el.n, el.rid, el.tid, el.sx, el.last, el.win];
    b._add(el);
    // Kurzer Weg an der Schleuse: Die Kamera (Vorausblick über das Wegende hinaus) steht so das ganze Finale still, die
    // Schiene knapp unter der Bildmitte, frei von der Regelzeile. Rang und Krone regelt der Greifer (levelsim.js).
    const path = [[x0, y0 + 10], [x0, y0 + 12]];
    return { path, fin: b.finish, entry: c.prev.exit, exit: null };
  }

  /** Startwerte F5 (Längen in Murmeln d, Winkel in rad, Zeiten in s): Fallhöhe aus der Schleuse fall, Blech bis edge
   *  vor den Wänden, Kamera cam unter der Schleuse, Lager des Tortenständers pivot unter der Oberfläche, Becher bei cups (Mitte des Blechs 0), Öffnung
   *  w, Tiefe deep, Tore an den Enden gate hoch, Teigschüsseln unter den Enden (Rand bowl unter dem Blech, raus ab kill
   *  tiefer). Tanz: Reihe mit Abstand sp schwingt
   *  mit amp um die Mitte im Takt beat, das Blech neigt sich dazu mit rock; in Runde 2 mit Abstand sp2, damit die beiden
   *  am Becher je gut eine Murmel weit laufen. Runde 1 stoppt nach einer der Zeiten stop (Seed), das Blech kippt um
   *  tilt; Runde 2 stoppt frühestens min2, spätestens max2 nach dem Wiederanlauf. Drehbuch: pick3 (Seed) ist die
   *  Murmel in der Reihe (von links), die in Runde 2 den Becher bekommt. */
  const CUPS = { fall: 5.0, cam: 4.5, edge: 2.7, pivot: 1.8, cups: [-2.5, 0, 2.5], w: 1.55, deep: 1.0, gate: 1.3, bowl: 3.4, kill: 0.9,
    sp: 1.25, sp2: 2.2, amp: 2.0, beat: 1.5, rock: 0.09, stop: [1.9, 2.1, 2.3], tilt: 0.4, min2: 0.8, max2: 1.8 };

  function cupsFinal(b, c) {
    const d = c.d, Z = CUPS, [x0, y0] = c.prev.exit, { X0, X1, CX } = G, rad = b.rad;
    const cx = CX, cy = y0 + Z.fall * d, P = Z.pivot * d, py = cy + P, Lh = CX - X0 - Z.edge * d, hw = Z.w * d / 2, D = Z.deep * d, cxs = Z.cups.map((q) => q * d);
    if (Math.abs(x0 - cx) > Lh - 2 * d) throw new Error('MUSICAL CUPS: Schleuse zu weit außen');
    const rn = b.rng, s01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), TW = 2 * Math.PI;
    const el = { type: 'cupsf', cx, cy, P, py, Lh, hw, D, cxs, rad, gateH: Z.gate * d, K: Z.tilt, rock: Z.rock, beat: Z.beat, amp: Z.amp * d, sp: Z.sp * d, sp2: Z.sp2 * d,
      S1: Z.stop[Math.floor(rn.next() * Z.stop.length)], pick: rn.next() < 0.5 ? 0 : 1, pick3: Math.floor(rn.next() * 3), min2: Z.min2, max2: Z.max2, yb: cy + Z.bowl * d,
      xl: cx - Lh + 0.8 * d, xr: cx + Lh - 0.8 * d, X0, X1, gx: X0 + 2.0 * d, gy: cy - 5.2 * d,
      ph: 0, t0: -1, tS1: -1, tTilt: -1, tBack: -1, tPop: -1, tS2: -1, o0: -1, o1: -1, o2: -1, q1: -1, side: 0, win: -1,
      g0: -1, g1: -1, g2: -1, lz: -1, w2: -1, r2: -1, x2: 0, bodies: [],
      box: { x0: 0, y0: y0 - 2 * d, x1: 1080, y1: cy + 9 * d }, calm: { x0: cx - Lh - d, y0: cy - 3 * d, x1: cx + Lh + d, y1: cy + D + 2 * d } };
    // Neigung des Blechs: Tanz (schwingt gegen die Reihe, so scheint sie zu rollen), Halt, Kippen zur Übrigen, zurück,
    // Tanz in Runde 2, Halt. Jede Stufe beginnt mit dem Wert, bei dem die vorige stand (keine Sprünge).
    const dance = (t, tm) => -el.rock * Math.sin(TW * (t - tm) / el.beat) * s01((t - tm) / 0.3);
    el.ang = (t) => {
      if (el.t0 < 0 || t < el.t0) return 0;
      if (el.tS1 < 0 || t < el.tS1) return dance(t, el.t0);
      if (el.tTilt < 0 || t < el.tTilt) return dance(el.tS1, el.t0) * (1 - s01((t - el.tS1) / 0.2));
      if (el.tBack < 0 || t < el.tBack) return el.side * el.K * s01((t - el.tTilt) / 0.3);
      if (el.tPop < 0 || t < el.tPop) return el.side * el.K * s01((el.tBack - el.tTilt) / 0.3) * (1 - s01((t - el.tBack) / 0.3));
      if (el.tS2 < 0 || t < el.tS2) return dance(t, el.tPop);
      return dance(el.tS2, el.tPop) * (1 - s01((t - el.tS2) / 0.2));
    };
    // Boden eines Bechers: bündig (zu), öffnet in 0,12 s unter seiner Murmel, wirft sie in 0,2 s wieder hoch (tPop);
    // der mittlere öffnet in Runde 2 noch einmal (q1)
    el.floor = (j, t) => {
      let f = 0;
      const o = el['o' + j];
      if (o >= 0 && t >= o) f = s01((t - o) / 0.12);
      if (el.tPop >= 0 && t >= el.tPop) f *= 1 - s01((t - el.tPop) / 0.2);
      if (j === 1 && el.q1 >= 0 && t >= el.q1) f = Math.max(f, s01((t - el.q1) / 0.12));
      return f * D;
    };
    // Tor am Ende der Übrigen: klappt beim Kippen nach außen, beim Zurückkippen wieder hoch
    el.gate = (s, t) => {
      if (el.side !== s || el.tTilt < 0 || t < el.tTilt) return 0;
      const u = s01((t - el.tTilt) / 0.2);
      return el.tBack >= 0 && t >= el.tBack ? u * (1 - s01((t - el.tBack) / 0.2)) : u;
    };
    // Blech-Koordinaten (lx längs, ly nach unten, 0 = Mitte der Oberfläche) in die Welt; gedreht wird um das Lager
    const at = (lx, ly, t) => { const a = el.ang(t), ca = Math.cos(a), sa = Math.sin(a); return { x: cx + lx * ca - (ly - P) * sa, y: py + lx * sa + (ly - P) * ca, a }; };
    // Blech: Oberfläche mit drei Öffnungen, darunter die Becherwände
    const sh = [], edges = [-Lh];
    for (const q of cxs) edges.push(q - hw, q + hw);
    edges.push(Lh);
    for (let i = 0; i < edges.length; i += 2) sh.push({ ax: edges[i], ay: 0, bx: edges[i + 1], by: 0, rad });
    for (const q of cxs) for (const s of [-1, 1]) sh.push({ ax: q + s * hw, ay: 0, bx: q + s * hw, by: D + rad, rad });
    el.bodies.push(b._body(sh, (t) => at(0, 0, t), { look: 'tin', tag: 'platform' }));
    cxs.forEach((q, j) => el.bodies.push(b._body([{ ax: -(hw - rad), ay: 0, bx: hw - rad, by: 0, rad }], (t) => at(q, el.floor(j, t), t), { look: 'tin', tag: 'platform' })));
    for (const s of [-1, 1]) {
      el.bodies.push(b._body([{ ax: 0, ay: 0, bx: 0, by: -el.gateH, rad: 0.8 * rad }], (t) => { const p = at(s * Lh, 0, t); p.a += s * (Math.PI / 2) * el.gate(s, t); return p; },
        { look: 'tin', tag: 'platform' }));
    }
    // Teigschüsseln unter beiden Enden: wer hineinfällt, ist raus (NO CUP); ohne Wände, das Bild zeichnet art.js
    el.bowls = [[X0 + 0.3 * d, el.xl + 4], [el.xr - 4, X1 - 0.3 * d]];
    for (const [xa, xb] of el.bowls) b.pit(xa, xb, el.yb, el.yb + 3 * d, { kill: true, depth: Z.kill * d, how: 'cup', stripes: false, look: 'batter' });
    el.state = () => [el.ph, el.t0, el.tS1, el.tTilt, el.tBack, el.tPop, el.tS2, el.o0, el.o1, el.o2, el.q1, el.side, el.win, el.g0, el.g1, el.g2, el.lz, el.w2, el.r2, el.x2];
    b._add(el);
    // Ziel: Es gewinnt, wer im letzten Becher sitzt (levelsim.js). Die Linie liegt nur pro forma weit unter dem Ständer,
    // dort kommt niemand hin. Kurzer Weg unter der Schleuse: Die Kamera steht das ganze Finale still (wie THE CLAW), so
    // tief, dass Blech und Schüsseln über dem unteren Fünftel liegen (dort blendet YouTube Titel und Knöpfe ein).
    const fin = { ax: cx - 1, ay: cy + 12 * d, bx: cx + 1, by: cy + 12 * d }, yc = y0 + Z.cam * d;
    return { path: [[x0, yc], [x0, yc + 2]], fin, entry: c.prev.exit, exit: null };
  }

  function snowballFinal(b, c) {
    const d = c.d, Z = SNOW, [x0, y0] = c.prev.exit, rad = b.rad, R0 = Z.r0 * d, gw = 2 * R0 + 0.6 * d;
    const kA = tand(Z.kA), kB = tand(Z.kB), kC = tand(Z.kC);
    // Drei Bahnen; am Ende jeder Bahn bleibt eine Lücke, durch die auch der Ball passt (gw)
    const xa0 = 30, xa1 = 1060 - gw, A = (x) => y0 + Z.fall + (x - x0) * kA;
    const xb0 = 1050, xb1 = 20 + gw, yB = A(xa1) + Z.gap * d, B = (x) => yB + (xb0 - x) * kB;
    const xc0 = 30, xc1 = 1050, yC = B(xb1) + Z.gap * d, C = (x) => yC + (x - xc0) * kC;
    b.track([[xa0, A(xa0)], [xa1, A(xa1)]]);
    b.track([[xb0, B(xb0)], [xb1, B(xb1)]]);
    b.track([[xc0, C(xc0)], [xc1, C(xc1)]]);
    b.wall([[xc1, C(xc1)], [xc1, C(xc1) - 2.4 * d]]);
    // Ziel auf der letzten Bahn (Fahrt nach rechts: a unten, b oben)
    const lo = C(Z.xf) - rad, hi = lo - 3 * d;
    b.finishLine({ ax: Z.xf, ay: lo, bx: Z.xf, by: hi });
    // Bahn des Balls: Mittelpunkt R0 über der Bahn (senkrecht gemessen), vom Keil oben links bis an die Wand unten rechts
    const lift = (k) => (R0 + rad) * Math.sqrt(1 + k * k);
    const xp = 20 + R0 + 0.3 * d, xr = 1060 - R0 - 6, xl = 20 + R0 + 6, xe = xc1 - R0 - rad;
    const pts = [
      [xp, A(xp) - lift(kA)], [xa1 + 0.5 * R0, A(xa1) - lift(kA) + 0.15 * R0],
      [xr, B(xr) - lift(kB)], [xb1 - 0.5 * R0, B(xb1) - lift(kB) + 0.15 * R0],
      [xl, C(xl) - lift(kC)], [xe, C(xe) - lift(kC)],
    ];
    const R = rail(pts, R0), k0 = xp + R0 + 0.15 * d;
    const el = { type: 'chaser', skin: 'snowball', R0, grow: Z.grow * d, len: R.len, at: R.at, turn: R.turn, proj: R.proj,
      delay: Z.delay, when: Z.when.slice(), keep: Z.keep * d, acc: Z.acc, vmax: Z.vmax, far: Z.far * d, boost: Z.boost, chock: [k0, A(k0) - rad], kA,
      s: 0, v: 0, startAt: -1, endAt: -1, n: 0, bodies: [], box: { x0: 0, y0: A(xa0) - 3 * R0, x1: 1080, y1: C(xc1) + 2 * d } };
    for (let i = 0; i < 4; i++) { el['rid' + i] = -1; el['a' + i] = 0; el['ct' + i] = -1; }
    b._add(el);
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [xa1, A(xa1) - o], [1060 - 1.2 * d, B(1060 - 1.2 * d) - o], [xb1, B(xb1) - o],
      [20 + 1.2 * d, C(20 + 1.2 * d) - o], [Z.xf, C(Z.xf) - o]];
    return { path, fin: b.finish, entry: c.prev.exit, exit: null };
  }

  /** Startwerte F2 (Längen in Murmeln d, Winkel in Grad, Zeiten in s): Fallhöhe aus der Schleuse fall, obere Bahn mit
   *  kA nach rechts bis edge vor der Wand (links ein Anschlag stop neben der Schleuse), darunter (step) die lange Bahn mit kB nach links bis an
   *  die Wand. Die Tür steht xd vom linken Rand, die Ziellinie fin dahinter in der Schatzkammer; die Kamera steht cam
   *  unter der Schleuse. Tür: Platte hd hoch, anfangs gap0 über der Bahn offen; ab wait schließt sie langsam (base je s),
   *  sobald die Erste auf der langen Bahn ist so, dass bei ihrer Ankunft noch low offen bleibt; ist die Erste durch,
   *  fällt sie zu und ist margin vor der Nächsten zu (dauert zwischen slam und shut). Truhe: chest vor der Tür unter der
   *  Bahn, schnappt in reach um die Stelle über ihr, Ansage warn vorher, zieht in dur hinein. Drehbuch (verdeckt, per
   *  Seed): Sie schnappt einmal vor der Tür, nach der Führenden oder der Zweiten (Anteile odds). Auf der langen Bahn
   *  halten Verfolgerinnen keep Abstand zur Murmel vor ihnen; liegt eine mehr als pack zurück, holt sie mit acc auf
   *  (höchstens boost mal deren Tempo), und hängt die Gruppe, rollt die Erste mit hold gebremst (nicht unter vmin
   *  px/s). So bleiben die Vier beisammen, und die Tür fällt knapp vor der Nächsten zu. */
  const DOOR = { fall: 4.1, stop: 1.3, kA: 9, edge: 2.3, step: 2.6, kB: 6, xd: 5.0, fin: 1.4, cam: 5.5, hd: 4.2, hr: 0.32, gap0: 2.8, low: 1.2,
    wait: 0.4, base: 0.35, slam: 0.1, shut: 0.7, margin: 0.3, chest: 5.5, reach: 1.5, warn: 0.45, dur: 0.3, odds: [0.45, 0.55],
    keep: 3.2, pack: 4.2, acc: 700, boost: 1.5, hold: 260, vmin: 300 };

  function doorFinal(b, c) {
    const d = c.d, Z = DOOR, [x0, y0] = c.prev.exit, { X0, X1 } = G, rad = b.rad, r = d / 2;
    const kA = tand(Z.kA), kB = tand(Z.kB);
    // Obere Bahn nach rechts mit Anschlag links; an ihrem Ende fällt das Feld an der Wand hinab
    const xa0 = x0 - Z.stop * d, xa1 = X1 - Z.edge * d, A = (x) => y0 + Z.fall * d + (x - x0) * kA;
    b.track([[xa0, A(xa0)], [xa1, A(xa1)]]); b.wall([[xa0, A(xa0) - 1.6 * d], [xa0, A(xa0)]]);
    // Lange Bahn nach links bis an die Wand: Tür bei xD, dahinter die Schatzkammer mit der Ziellinie
    const yB = A(xa1) + Z.step * d, B = (x) => yB + (X1 - x) * kB, xD = X0 + Z.xd * d, xF = xD - Z.fin * d;
    b.track([[X1, B(X1)], [X0, B(X0)]]);
    b.finishLine({ ax: xF, ay: B(xF) - rad - 3 * d, bx: xF, by: B(xF) - rad });
    // Tür: senkrechte Platte; ihr Spalt über der Bahn (gap) hängt nur am Zustand und an der Zeit (Seek-Regel)
    const hr = Z.hr * d, yb0 = B(xD) - rad - hr, xC = xD + Z.chest * d;
    const rn = b.rng, bite = rn.next() < Z.odds[0] ? 0 : 1;
    const el = { type: 'doorf', xD, yb0, hr, Hd: Z.hd * d, gap0: Z.gap0 * d, low: Z.low * d, base: Z.base * d, slam: Z.slam, wait: Z.wait,
      shut: Z.shut, margin: Z.margin * d, rad, xC, ct: B(xC) + rad + 0.55 * d, sx: xC, sy: B(xC) - rad - r, mx: xC, my: B(xC) + 1.25 * d, reach: Z.reach * d, warn: Z.warn, dur: Z.dur, bite,
      keep: Z.keep * d, pack: Z.pack * d, acc: Z.acc, boost: Z.boost, hold: Z.hold, vmin: Z.vmin, xa0, xa1, yA0: A(xa0), yA1: A(xa1), yB, kB, X0, X1, xF, yT: A(xa1) + 0.8 * d, LA: xa1 - xa0 + 2 * d,
      dt0: -1, dg0: 0, drate: 0, slamAt: -1, slamG: 0, slamD: 0.12, wAt: -1, vic: -1, n: 0, eat: -1, eT: -1, eX: 0, eY: 0, lead: -1, bodies: [],
      box: { x0: 0, y0: y0 - 2 * d, x1: 1080, y1: B(X0) + 4 * d }, calm: { x0: xD - 1.5 * d, y0: B(xD) - 3 * d, x1: xD + 5 * d, y1: B(xD) + d } };
    el.gap = (t) => {
      if (el.slamAt >= 0 && t >= el.slamAt) { const u = Math.min(1, (t - el.slamAt) / el.slamD); return el.slamG * (1 - u * u); }   // fällt immer schneller
      if (el.dt0 < 0 || t < el.dt0) return el.gap0;
      return Math.max(el.low, el.dg0 - el.drate * (t - el.dt0));
    };
    el.bodies.push(b._body([{ ax: 0, ay: 0, bx: 0, by: -el.Hd, rad: hr }], (t) => ({ x: xD, y: yb0 - el.gap(t), a: 0 }), { look: 'door', tag: 'platform' }));
    el.state = () => [el.dt0, el.dg0, el.drate, el.slamAt, el.slamG, el.slamD, el.wAt, el.vic, el.n, el.eat, el.eT, el.eX, el.eY, el.lead];
    b._add(el);
    // Kurzer Weg unter der Schleuse: Die Kamera steht das ganze Finale still (wie THE CLAW); Rang und Krone regelt die Tür
    const yc = y0 + Z.cam * d;
    return { path: [[x0, yc], [x0, yc + 2]], fin: b.finish, entry: c.prev.exit, exit: null };
  }

  /** Startwerte F7 (Längen in Murmeln d, Zeiten in s): Fallhöhe fall bis zur Scholle, Kamera cam unter der Schleuse,
   *  K Platten zu je w, Spalt gp (E) an jedem Plattenende, Wasserspiegel water unter der Oberfläche, Tötungstiefe kill.
   *  Schaukeln rock (rad) im Takt beat, Neigung tilt zur belasteten Seite, Wiegen amp (Anteil von w). Brüche ab t1 nach
   *  der Landung der Ersten im Abstand gap; lean0 s vorher neigt sich die Scholle zur Bruchseite, warn s vorher reißt
   *  die Platte, beim knappen Entkommen rutscht die Reihe esc s vorher eine Platte nach innen. Die Platte kippt in tipT
   *  s um tip (rad) und sinkt dann in sinkT s um sink (d). miss: Wahrscheinlichkeit für ein zweites knappes Entkommen. */
  const ICE = { fall: 4.5, cam: 5.0, K: 7, w: 2.2, gp: 3, water: 1.0, kill: 0.6, rock: 0.03, beat: 1.7, tilt: 0.07, amp: 0.16,
    t1: 1.75, gap: 1.3, lean0: 1.15, warn: 0.55, esc: 0.3, tip: 1.15, tipT: 0.3, sink: 1.7, sinkT: 0.6, miss: 0.25 };

  function iceFinal(b, c) {
    const d = c.d, Z = ICE, [x0, y0] = c.prev.exit, { X0, X1, CX } = G, rad = b.rad, rn = b.rng, K = Z.K, w = Z.w * d;
    const cx = CX, cy = y0 + Z.fall * d, P = 0.6 * d, py = cy + P, Lh = K * w / 2, TW = 2 * Math.PI;
    if (Math.abs(x0 - cx) > 3 * d) throw new Error('THIN ICE: Schleuse zu weit außen');
    const s01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    // Drehbuch: drei Brüche mit Opfer (V), dazwischen ein knapper (N), selten zwei, in verschiedenen Lücken; der letzte immer V.
    // Seite je Bruch (wechselt meist); daraus steht schon beim Bau fest, welche Platte wann bricht (lo von links, hi von rechts).
    const nm = rn.next() < Z.miss ? 2 : 1, gaps = [0, 1, 2];
    const pickN = []; for (let i = 0; i < nm; i++) pickN.push(gaps.splice(Math.floor(rn.next() * gaps.length), 1)[0]);
    const seq = [];
    for (let k = 0; k < 3; k++) { if (pickN.includes(k)) seq.push('N'); seq.push('V'); }
    while (seq.length < K - 2) seq.push('V');                           // Reserve, falls unterwegs eine zu viel fällt
    const order = [], side = [];
    let lo = 0, hi = K - 1, s = rn.next() < 0.5 ? -1 : 1;
    for (let k = 0; k < seq.length; k++) {
      if (k) s = rn.next() < 0.7 ? -s : s;
      side.push(s); order.push(s > 0 ? hi-- : lo++);
    }
    const sideOf = []; for (let j = 0; j < K; j++) { const k = order.indexOf(j); sideOf.push(k >= 0 ? side[k] : (j - (K - 1) / 2 >= 0 ? 1 : -1)); }
    const el = { type: 'icef', cx, cy, P, py, w, K, Lh, rad, gp: Z.gp, seq, order, side, sideOf, yw: cy + Z.water * d, X0, X1,
      t1: Z.t1, gap: Z.gap, lean0: Z.lean0, warn: Z.warn, esc: Z.esc, amp: Z.amp * w, beat: Z.beat, tipT: Z.tipT, sinkT: Z.sinkT,
      t0: -1, ev: 0, lo: 0, hi: K - 1, lean: 0, leanP: 0, leanT: -1, nudge: 0, nmr: -1, win: -1, bodies: [],
      box: { x0: 0, y0: y0 - 2 * d, x1: 1080, y1: cy + 9 * d }, calm: { x0: cx - Lh - d, y0: cy - 3 * d, x1: cx + Lh + d, y1: cy + d } };
    for (let j = 0; j < K; j++) { el['wt' + j] = -1; el['bt' + j] = -1; }
    el.lx = (j) => (j - (K - 1) / 2) * w;
    // Neigung: Schaukeln ab der Landung, dazu weich zur belasteten Seite (lean, von leanP in 0,4 s)
    el.leanAt = (t) => (el.leanT < 0 || t < el.leanT ? el.leanP : el.leanP + (el.lean - el.leanP) * s01((t - el.leanT) / 0.4));
    el.ang = (t) => (el.t0 < 0 || t < el.t0 ? 0 : Z.rock * Math.sin(TW * (t - el.t0) / Z.beat) * s01((t - el.t0) / 0.5) + Z.tilt * el.leanAt(t));
    // Schollen-Koordinaten (lx längs, ly nach unten, 0 = Mitte der Oberfläche) in die Welt; gedreht wird um py
    const at = (lx, ly, t) => { const a = el.ang(t), ca = Math.cos(a), sa = Math.sin(a); return { x: cx + lx * ca - (ly - P) * sa, y: py + lx * sa + (ly - P) * ca, a }; };
    el.at = at;
    // Platte j: Scharnier an der inneren Kante, kippt beim Bruch nach außen (Seite des Bruchs) und sinkt
    el.plate = (j, t) => {
      const sj = sideOf[j], bt = el['bt' + j], u = bt >= 0 && t > bt ? t - bt : 0;
      const p = at(el.lx(j) - sj * (w / 2 - Z.gp), Z.sink * d * s01((u - 0.15) / Z.sinkT), t);
      p.a += sj * Z.tip * s01(u / Z.tipT);
      return p;
    };
    for (let j = 0; j < K; j++) el.bodies.push(b._body([{ ax: 0, ay: 0, bx: sideOf[j] * (w - 2 * Z.gp), by: 0, rad }], (t) => el.plate(j, t), { look: 'ice', tag: 'platform' }));
    // Eiswasser über die ganze Breite: wer hineinfällt, ist raus (THE ICE BROKE); vorn zeichnet art.js die Oberfläche
    b.pit(X0 + 2, X1 - 2, el.yw, el.yw + 4 * d, { kill: true, depth: Z.kill * d, how: 'ice', stripes: false, look: 'lake' });
    el.state = () => { const a = [el.t0, el.ev, el.lo, el.hi, el.lean, el.leanP, el.leanT, el.nudge, el.nmr, el.win]; for (let j = 0; j < K; j++) a.push(el['wt' + j], el['bt' + j]); return a; };
    b._add(el);
    // Ziel: Es gewinnt die Letzte auf dem Eis (levelsim.js). Die Linie liegt nur pro forma tief unter dem Wasser. Die
    // Kamera steht still, so tief, dass Scholle und Wasser über dem unteren Fünftel liegen.
    const fin = { ax: cx - 1, ay: cy + 14 * d, bx: cx + 1, by: cy + 14 * d }, yc = y0 + Z.cam * d;
    return { path: [[x0, yc], [x0, yc + 2]], fin, entry: c.prev.exit, exit: null };
  }

  /** Startwerte F4 (Längen in Murmeln d, Winkel in rad, Zeiten in s): Radmitte fall unter der Schleuse, Ring R
   *  (Mittellinie) mit halber Wandstärke wall und Reibung fric, Kamera cam unter der Schleuse. Die Tasche steht anfangs
   *  links (oben fielen die Murmeln durch sie hinein). Erste Drehung first s, nachdem alle im Rad sind (spätestens wait s nach der Ersten). Jede Drehung: mindestens
   *  minA weit, Anlauf in d1 s (so lang, dass höchstens wmax rad/s), dann kriecht die Tasche creep mal den Abstand der
   *  Reihe in c2 s zum Halt (letzte Drehung cL in cLT s). hold s nach dem Halt geht die Tasche auf; die Murmel ist in
   *  open s durch den Rand und fällt in die Schublade (tray d unter dem Ring); next s nach dem Öffnen beginnt die nächste
   *  Drehung. Reihe am Boden: Abstand gap (d) längs des Rings; gelenkt wird, solange das Rad langsamer als steer rad/s
   *  dreht. Drehbuch: Gewichte für den Platz in der Reihe, auf dem die Tasche hält, bei vier, drei und zwei Murmeln. */
  const ROUL = { fall: 6.2, R: 4.1, wall: 0.25, fric: 0.18, cam: 5.0, first: 0.15, wait: 0.9, minA: 2.8, wmax: 7, d1: [0.6, 1.4],
    creep: 1.25, c2: 0.4, cL: 1.6, cLT: 0.7, hold: 0.2, open: 0.14, tray: 1.7, next: 0.2, gap: 1.03, steer: 3.0,
    w4: [1, 3, 3, 2], w3: [1, 3, 2], w2: [1, 3] };

  function rouletteFinal(b, c) {
    const d = c.d, Z = ROUL, [x0, y0] = c.prev.exit, { X0, X1, CX } = G, r = d / 2, rn = b.rng, TW = 2 * Math.PI;
    const cx = CX, cy = y0 + Z.fall * d, R = Z.R * d, wr = Z.wall * d, Ri = R - wr, Rm = Ri - r;
    if (Math.abs(x0 - cx) > Rm - 0.8 * d) throw new Error('ROULETTE: Schleuse zu weit außen');
    const pick = (w) => { let s = 0; for (const v of w) s += v; let q = rn.next() * s; for (let i = 0; i < w.length; i++) { q -= w[i]; if (q < 0) return i; } return w.length - 1; };
    const el = { type: 'roulf', cx, cy, R, wr, Ri, Rm, X0, X1, ph: Math.PI, dl: 2 * Math.asin(Z.gap * d / 2 / Rm), yt: cy + R + Z.tray * d,
      first: Z.first, wait: Z.wait, minA: Z.minA, wmax: Z.wmax, d1: Z.d1, creep: Z.creep, c2: Z.c2, cL: Z.cL, cLT: Z.cLT, hold: Z.hold, open: Z.open,
      next: Z.next, steer: Z.steer, iv0: pick(Z.w4), iv1: pick(Z.w3), iv2: pick(Z.w2),
      t0: -1, k: 0, sT: -1, sA: 0, D1: 1, A1: 0, D2: 1, A2: 0, m: 0, stopT: -1, oT: -1, vic: -1, cc: -1, nextT: -1, win: -1,
      eR: -1, eT: -1, eX: 0, eY: 0, eA: 0, bodies: [],
      box: { x0: 0, y0: y0 - 2 * d, x1: 1080, y1: cy + R + 5 * d }, calm: { x0: cx - Ri, y0: cy - Ri, x1: cx + Ri, y1: cy + Ri } };
    // Winkel des Rads: steht bis zur Drehung (sA); Anlauf als kubische Kurve, die mit dem Kriech-Tempo endet, dann
    // gleichmäßig gebremst bis zum Halt. Hängt nur an der Zeit und am Zustand der laufenden Drehung (Seek-Regel).
    el.angAt = (t) => {
      if (el.sT < 0 || t <= el.sT) return el.sA;
      const u = t - el.sT;
      if (u < el.D1) { const q = u / el.D1, m = el.m; return el.sA + el.A1 * ((m - 2) * q * q * q + (3 - m) * q * q); }
      const q = Math.min(1, (u - el.D1) / el.D2);
      return el.sA + el.A1 + el.A2 * (1 - (1 - q) * (1 - q));
    };
    // Ring aus 56 Stücken; er stößt nur mit Murmeln, die schon im Rad sind (Ebene 2, levelsim.js setzt sie beim Eintritt)
    const sh = [], N = 56;
    for (let i = 0; i < N; i++) { const a0 = (i * TW) / N, a1 = ((i + 1) * TW) / N; sh.push({ ax: R * Math.cos(a0), ay: R * Math.sin(a0), bx: R * Math.cos(a1), by: R * Math.sin(a1), rad: wr, mask: 2, fric: Z.fric }); }
    el.bodies.push(b._body(sh, (t) => ({ x: cx, y: cy, a: el.angAt(t) }), { look: 'roulette', tag: 'wheel' }));
    el.state = () => [el.t0, el.k, el.sT, el.sA, el.D1, el.A1, el.D2, el.A2, el.m, el.stopT, el.oT, el.vic, el.cc, el.nextT, el.win, el.eR, el.eT, el.eX, el.eY, el.eA];
    b._add(el);
    // Ziel: Es gewinnt die Letzte im Rad (levelsim.js). Die Linie liegt nur pro forma tief unter dem Rad. Die Kamera
    // steht still, so tief, dass Rad und Schublade über dem unteren Fünftel liegen.
    const fin = { ax: cx - 1, ay: cy + 14 * d, bx: cx + 1, by: cy + 14 * d }, yc = y0 + Z.cam * d;
    return { path: [[x0, yc], [x0, yc + 2]], fin, entry: c.prev.exit, exit: null };
  }

  /** Finale-Baukasten: build, Kennzeichen, Regelzeile (höchstens vier Wörter), Siegerkarte (`NAME win`). */
  const FINALES = {
    snowball: { id: 'snowball', title: 'SNOWBALL!', build: snowballFinal, tags: G.T([], ['snowball'], ['snowball']), rule: 'OUTRUN THE SNOWBALL', win: 'ESCAPED!' },
    jump: { id: 'jump', title: 'FINAL JUMP', build: jumpFinal, tags: G.T([], [], ['choco']), rule: 'STICK THE LANDING', win: 'LANDED IT!' },
    claw: { id: 'claw', title: 'THE CLAW', build: clawFinal, tags: G.T([], [], []), rule: 'GET PICKED TO WIN', win: 'GOT PICKED!' },
    cups: { id: 'cups', title: 'MUSICAL CUPS', build: cupsFinal, tags: G.T([], [], ['cup']), rule: 'NO CUP = OUT', win: 'GOT THE CUP!' },
    door: { id: 'door', title: 'LAST DOOR', build: doorFinal, tags: G.T([], [], ['chest']), rule: 'BEAT THE CLOSING DOOR', win: 'MADE IT IN!' },
    ice: { id: 'ice', title: 'THIN ICE', build: iceFinal, tags: G.T([], [], ['ice']), rule: 'STAY ON THE ICE', win: 'SURVIVED!' },
    roulette: { id: 'roulette', title: 'ROULETTE', build: rouletteFinal, tags: G.T([], [], ['roulette']), rule: 'RED POCKET = OUT', win: 'LAST ONE IN!' },
  };

  G.FINALES = FINALES; G.SNOW = SNOW; G.JUMPF = JUMP; G.CLAWF = CLAW; G.CUPSF = CUPS; G.DOORF = DOOR; G.ICEF = ICE; G.ROULF = ROUL;
})(typeof window !== 'undefined' ? window : globalThis);
