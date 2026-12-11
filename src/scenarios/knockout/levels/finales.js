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
  };

  G.FINALES = FINALES; G.SNOW = SNOW;
})(typeof window !== 'undefined' ? window : globalThis);
