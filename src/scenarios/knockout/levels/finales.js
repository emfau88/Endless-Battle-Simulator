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

  /** Finale-Baukasten: build, Kennzeichen, Regelzeile (höchstens vier Wörter), Siegerkarte (`NAME win`). */
  const FINALES = {
    snowball: { id: 'snowball', title: 'SNOWBALL!', build: snowballFinal, tags: G.T([], ['snowball'], ['snowball']), rule: 'OUTRUN THE SNOWBALL', win: 'ESCAPED!' },
    jump: { id: 'jump', title: 'FINAL JUMP', build: jumpFinal, tags: G.T([], [], ['choco']), rule: 'STICK THE LANDING', win: 'LANDED IT!' },
  };

  G.FINALES = FINALES; G.SNOW = SNOW; G.JUMPF = JUMP;
})(typeof window !== 'undefined' ? window : globalThis);
