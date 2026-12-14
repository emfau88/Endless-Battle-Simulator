/* Marble Knockout · Murmel-Liga, Jagd-Rennen: THE LAVA IS RISING (Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13,
 * Paket J10).
 *
 * Flucht nach oben: Die Lava steigt von unten (Jäger kind 'lava' in levelsim.js: Linie ey, Marke, Takt mit Gummiband,
 * Sofort-Fang unter der Linie). Wen sie erreicht, der ist raus (melted); die Letzte entkommt oben am Ausgang.
 *
 * Machbarkeit (Messung 14.12.2026, Plan Abschnitt 13): Trampoline allein tragen die Murmeln nicht zuverlässig nach oben
 * (Stau am Trampolin, Rückfälle über mehrere Ebenen). Zuverlässig ist eine Leiter mit Luftstrom: Jede Ebene ist ein
 * flacher Boden über die ganze Breite bis an die Wand; dort steigt eine breite Säule mit Aufwind (Zone blower, wie es sie
 * schon gibt) bis über das hohe Ende der nächsten Ebene, oben schiebt ein Querstrom hinüber. Der Strom wirkt auf alle
 * zugleich, darum staut nichts. Die Säulen wechseln die Seite (Zickzack nach oben).
 *
 * LAVA hält die Maße an einer Stelle (Welt; die Kamera zeigt die Strecke mit Zoom ZOOM so, dass sie links bündig im
 * sicheren Feld steht).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;

  /** Maße (Welt). xl, xr Wände der Strecke; cw Breite der Säulen; th Neigung der Böden (Grad); G Abstand der Ebenen an der
   *  Wand, G0 die erste (dort steht das Startregal); N Zahl der Säulen; fy, vcap Aufwind; px Querstrom oben; top (d) so weit
   *  reicht die Säule über das hohe Ende der nächsten Ebene, ph (d) Höhe des Querstroms. */
  const LAVA = {
    r: 28, T: 20, xl: 40, xr: 740, cw: 146, th: 5, G: 260, G0: 460, N: 8, bot: 3600,
    fy: 3400, vcap: 520, px: 1400, top: 1.0, ph: 1.6,
    shelf: { x0: 62, x1: 432 },
    // Ausgang oben (Duell wie J9): Wartebereich mit slope Grad bis zum Tor, dahinter sprint Grad, Drehkreuz, Ziel, Wand
    exit: { gate: 0.42, turn: 0.62, fin: 0.82, slope: 7, sprint: 9, settle: 0.45, wait: 1.5, maxLive: 3, turnV: 0.3 },
  };
  /** Zoom der Kamera: Die Strecke (xl bis xr) füllt das Bild links bündig bis vor den Streifen der Knöpfe rechts. */
  const ZOOM = 1.28;

  /** Ebenen von unten nach oben: dir +1 Säule rechts, Y Boden an der Wand (tiefes Ende), xf/yf hohes Ende neben der Säule
   *  der vorigen Ebene, xc Innenkante der Säule. */
  function levels(P = LAVA) {
    const k = Math.tan(P.th * Math.PI / 180), out = [];
    for (let i = 0; i <= P.N; i++) {
      const dir = i % 2 ? -1 : 1, Y = i === 0 ? P.bot : P.bot - P.G0 - (i - 1) * P.G;
      const xw = dir > 0 ? P.xr : P.xl, xc = xw - dir * P.cw;
      const xf = i === 0 ? (dir > 0 ? P.xl : P.xr) : dir > 0 ? P.xl + P.cw + 10 : P.xr - P.cw - 10;
      out.push({ i, dir, Y, xw, xc, xf, yf: Y - Math.abs(xw - xf) * k, k, last: i === P.N });
    }
    return out;
  }
  /** Höhe des Bodens einer Ebene an der Stelle x. */
  const floorAt = (L, x) => L.Y - Math.abs(L.xw - x) * L.k;

  function build(b, c) {
    const P = LAVA, d = c.d, rad = b.rad, lv = levels(P), X = lv[lv.length - 1];
    const top = X.Y - 900;
    b.wall([[P.xl, top], [P.xl, P.bot + 600]]); b.wall([[P.xr, top], [P.xr, P.bot + 600]]);
    // START: Regal links über dem untersten Boden (zwei Reihen), das Feld fällt hinab und rollt zur ersten Säule
    const L0 = lv[0], sy = floorAt(L0, P.shelf.x1) - 200;
    b.dropShelf({ x0: P.shelf.x0, x1: P.shelf.x1, y: sy, n: c.n, rows: 2, pad: 4, flaps: 4 });
    const path = [[(P.shelf.x0 + P.shelf.x1) / 2, sy - 1.2 * d]];
    for (const L of lv) {
      if (L.last) break;
      const { dir, Y, xw, xc, xf, yf } = L, N = lv[L.i + 1];
      b.track([[xf, yf], [xw, Y]]);
      // Säule mit Aufwind bis top d über das hohe Ende der nächsten Ebene, oben Querstrom hinüber
      const yTop = N.yf - P.top * d, x0 = Math.min(xw, xc), x1 = Math.max(xw, xc);
      b.area({ kind: 'blower', x0, y0: yTop, x1, y1: Y + 20, fy: -P.fy, vcap: P.vcap });
      const q0 = Math.min(xw, xc - dir * 1.5 * d), q1 = Math.max(xw, xc - dir * 1.5 * d);
      b.area({ kind: 'blower', x0: q0, y0: yTop - P.ph * d, x1: q1, y1: yTop, fx: -dir * P.px, fy: -1500, vcap: 600 });
      const xs = L.i === 0 ? P.shelf.x1 : xf + dir * 0.4 * d;
      path.push([xs, floorAt(L, xs) - 0.8 * d], [xw - dir * 0.6 * d, Y - 0.8 * d], [xw - dir * 0.6 * d, yTop - 0.5 * d]);
    }
    // AUSGANG: oberste Ebene vom hohen Ende bis an die Wand, flach bis zum Tor, dahinter steiler; Mischer; Ziel
    const E = P.exit, dir = X.dir, run = Math.abs(X.xw - X.xf), at = (f) => X.xf + dir * run * f;
    // Wartebereich mit slope Grad zum Tor hin (flacher blieben Murmeln nach dem Öffnen fast stehen), dahinter sprint Grad
    const xg = at(E.gate), y0 = X.yf, yg = y0 + Math.abs(xg - X.xf) * Math.tan(E.slope * Math.PI / 180), ks = Math.tan(E.sprint * Math.PI / 180), xfn = at(E.fin);
    const yE = (x) => (dir * (x - xg) <= 0 ? y0 + Math.abs(x - X.xf) * Math.tan(E.slope * Math.PI / 180) : yg + Math.abs(x - xg) * ks);
    const yfin = yE(xfn), yw = yfin + Math.abs(X.xw - xfn) * Math.tan(1 * Math.PI / 180);
    b.track([[X.xf, y0], [xg, yg], [xfn, yfin], [X.xw, yw]]);
    const lo = yfin - rad;
    b.finishLine(dir > 0 ? { ax: xfn, ay: lo, bx: xfn, by: lo - 3 * d } : { ax: xfn, ay: lo - 3 * d, bx: xfn, by: lo });
    const gate = b.gate({ x: xg, y: yg, h: 0.84 * d, mode: 'manual', open0: 0, kind: 'sprint' });
    const hx0 = Math.min(X.xf - dir * 2 * d, xg + dir * 10), hx1 = Math.max(X.xf - dir * 2 * d, xg + dir * 10);
    const hold = { gate, x0: hx0, x1: hx1, y0: yg - 1.6 * d, y1: yg + d, wait: E.wait, settle: E.settle, maxLive: E.maxLive };
    const xt = at(E.turn), arm = 1.25 * d;
    b.turnstile({ x: xt, y: yE(xt) - rad - 0.5 * d - arm, arm, arms: 3, rps: -dir * E.turnV });
    b._add({ type: 'calm', bodies: [], calm: { x0: Math.min(xt - dir * (arm + 3 * d), xt + dir * arm), y0: yE(xt) - 2.2 * d, x1: Math.max(xt - dir * (arm + 3 * d), xt + dir * arm), y1: yE(xt) + 0.4 * d } });
    path.push([X.xf + dir * 0.4 * d, yE(X.xf + dir * 0.4 * d) - 0.8 * d], [xg, yg - 0.8 * d], [xfn, yfin - 0.8 * d]);
    HK.hunter(b, { box: { x0: 0, y0: top, x1: P.xr + 200, y1: P.bot + 600 }, sparks: true });
    return { path, fin: b.finish, exit: null, hold };
  }

  const lv = levels();
  // Regel wie THE MAP IS BURNING (erster Fang früh: sofort Action); die Lava steht anfangs ey0 unter dem untersten Boden
  // Lavabomben (Glück und Pech, wie der Funkenflug in J9): Die Lava spuckt im Bogen eine Bombe vor die Führende; die Stelle
  // glüht warn Sekunden vor, dann ist sie life Sekunden flüssig (wer hineinrollt, schmilzt). Nur auf Böden (okAt), nicht in
  // den Säulen. Zeitpunkte als Anteil der Strecke der Führenden, dazu eine beim Öffnen des Tors.
  const D = 2 * LAVA.r, okAt = (p) => p[0] > LAVA.xl + LAVA.cw + 0.6 * D && p[0] < LAVA.xr - LAVA.cw - 0.6 * D;
  const spark = { at: [0.46, 0.6, 0.74], extra: 0.5, jit: 0.04, ahead: [0, 2], warn: 0.8, life: 1.3, R: 0.85, endGap: 1.5, gate: true, gateAhead: [1.5, 6], near: 7, okAt };
  const lavaShort = { ...HK.HUNT.short, kind: 'lava', first: 2.4, duel: 3, ey0: LAVA.bot + 1.6 * D, spark };
  register({
    id: 'lavarise', title: 'THE LAVA IS RISING', format: 'short', hunt: true,
    r: LAVA.r, T: LAVA.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: lavaShort },
    hook: HK.KIND.lava.rule, hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues',
    // Kamera steigt mit der Lava (levelsim focus, Zweig lava): Kante bei edge der Bildhöhe, Schacht im sicheren Feld
    cam: { zmin: ZOOM, zmax: ZOOM, lag: 0.6, dz: [0, 0], vmax: [0.3, 0.3], rise: { z: ZOOM, cx: (LAVA.xl + LAVA.xr) / 2, edge: 0.75, lag: 0.6 } },
    safe: true, fx: true, look: 'neon', lava: true, gold: null,
    bounds: { x0: 0, y0: lv[lv.length - 1].Y - 1100, x1: LAVA.xr + 300, y1: LAVA.bot + 700 },
    sections: [{ id: 'hunt', title: 'THE LAVA IS RISING', world: 'forest', build, rule: HK.KIND.lava.rule }],
    menu: 'Jagd · The Lava Is Rising (Short, in Arbeit)',
  });

  EBS.KnockoutLava = { LAVA, ZOOM, levels, floorAt };
})(typeof window !== 'undefined' ? window : globalThis);
