/* Marble Knockout · Murmel-Liga, Jagd-Rennen (Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Paket J1).
 *
 * Ein Jagd-Rennen ist eine Rennform der Liga: Ein Jäger holt im Takt immer die Letzte, bis am Ausgang nur noch escape
 * Murmeln übrig sind. Die Regel steht im Level (rules.hunt), die Logik in levelsim.js (huntLogic), das Bild in art.js.
 *
 * zigzag({ rooms, slope, gap, hole }) baut einen Zickzack-Hang ohne Schleusen: Jeder Raum ist eine Rampe mit einem
 * Hindernis, am Ende jeder Rampe ist eine Lücke (hole) zur nächsten, die eine Rampe tiefer (gap) in die Gegenrichtung
 * läuft. START hat das Startregal mit Stiften darunter, EXIT die Ziellinie und keine Lücke: Wer durch ist, bleibt am
 * Ende der Rampe liegen. Die Ideallinie folgt den Rampen.
 *
 * hunter(b, o) legt den Baustein des Jägers an. Sein Zustand besteht nur aus einfachen Feldern (Zahlen), weil Sichern und
 * Laden nur einfache Werte mitnimmt (prim() in levelsim.js): s, v Lage und Tempo auf der Ideallinie, n Fänge, next Zeit
 * des nächsten Fangs, mark Markierte, rid0 bis rid23 und ct0 bis ct23 Gefangene und Zeit des Fangs. In J1 ist er nur ein
 * Platzhalter (rote Linie quer zur Bahn); Wurm und Wolke folgen in J2 und J3.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const { register, helpers } = EBS.KnockoutLevels;

  /** Maße je Format (Plan Abschnitt 7): Breite der Welt W, Murmel r, Bahn T, Neigung slope (Grad), Abstand der
   *  Rampen gap und Lücke hole (in Murmeln d), Regal shelfY mit rows Reihen, erste Rampe top, unter dem Ziel bottom frei. */
  const FMT = {
    long: { W: 2460, r: 24, T: 16, slope: 8, gap: 6.4, hole: 3.6, shelfY: 330, rows: 2, top: 720, bottom: 520 },
    short: { W: 1080, r: 28, T: 20, slope: 11, gap: 5.5, hole: 3.2, shelfY: 260, rows: 1, top: 700, bottom: 520 },
  };
  /** Startwerte der Jagd-Regel (Plan Abschnitt 5). kind: Jäger, first: Zeit bis zum ersten Fang ab dem Start, beat:
   *  Takt, warn: so lange vorher steht die Marke, gapMin: kleinster Abstand zweier Fänge, escape: so viele kommen durch.
   *  Verdeckt: keep (d) so weit bleibt der Jäger hinter der Letzten, vmax und acc sein Tempo, sprint Faktor beim Sprung
   *  zum Fang, fit Anteil der Restzeit, in dem das Gummiband die fälligen Fänge unterbringt, stable (s) so lange muss
   *  eine neue Letzte hinten liegen, bevor die Marke springt, behind (s) so lange hinter dem Jäger bis zum Sofort-Fang,
   *  rest (s) Abstand der Fänge nach dem Ende. fit 0,7 statt der reinen Rechnung (1,0) nach Messung: Das mittlere Tempo
   *  der Führenden unterschätzt die Fahrt auf der letzten, langen Rampe; mit 0,85 kamen im Querformat oft vier statt drei an. */
  const HUNT = {
    long: { kind: 'worm', first: 8, beat: 5.5, warn: 1.2, gapMin: 1.5, escape: 3 },
    short: { kind: 'worm', first: 3.5, beat: 1.8, warn: 0.7, gapMin: 0.9, escape: 1 },
    hidden: { keep: 5, vmax: 900, acc: 1500, sprint: 1.8, fit: 0.7, stable: 0.15, behind: 0.3, rest: 0.35 },
  };
  /** Regelzeile im ersten Bild je Jäger (Stilbibel 4.1) und Grund des Aus (liga.js, Familie hunt). */
  const KIND = {
    worm: { rule: 'ESCAPE THE HUNGRY WORM', how: 'eaten', word: 'EATEN' },
    storm: { rule: 'STAY AHEAD OF THE STORM', how: 'zapped', word: 'ZAPPED' },
    slime: { rule: "DON'T GET SLIMED", how: 'slimed', word: 'SLIMED' },
  };

  /** Rampen des Hangs: i, Richtung dir (+1 nach rechts), Anfang (xa, ya) an der Wand, Ende (xb, yb) vor der Lücke,
   *  Höhe at(x). Die letzte Rampe (EXIT) reicht ohne Lücke bis an die Wand. */
  function ramps(o, n, d) {
    const k = tand(o.slope), xl = 30, xr = o.W - 30, gw = o.hole * d, out = [];
    let y = o.top;
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? -1 : 1, last = i === n - 1, xa = dir > 0 ? xl : xr, xb = last ? (dir > 0 ? xr : xl) : dir > 0 ? xr - gw : xl + gw;
      const ya = y, yb = ya + Math.abs(xb - xa) * k;
      out.push({ i, dir, xa, ya, xb, yb, last, at: (x) => ya + Math.abs(x - xa) * k, mid: (f) => xa + (xb - xa) * f });
      y = yb + o.gap * d;
    }
    return out;
  }

  /** Raum-Katalog (Plan Abschnitt 7): je Raum genau ein Hindernis auf seiner Rampe q. */
  const ROOMS = {
    // START: Regal über der ersten Rampe, darunter zwei Reihen Stifte; das Feld verteilt sich
    start(b, c, q, o) {
      // Stifte erst 1,5 d unter den Spitzen der offenen Klappen (sie hängen eine Klappenbreite tief): Stifte zwischen
      // den Klappen hielten Murmeln fest; mit einer Klappe je Murmel klemmten sie zwischen den Klappen
      const d = c.d, per = Math.ceil(c.n / o.rows), x0 = 110, x1 = x0 + per * 1.3 * d;          // erste Rampe läuft nach rechts
      const k = Math.max(2, Math.round((x1 - x0) / (2.6 * d)));
      b.dropShelf({ x0, x1, y: o.shelfY, n: c.n, rows: o.rows, flaps: k, pad: 12 });
      const dx = 2.4 * d, y0 = o.shelfY + (x1 - x0) / k + 1.5 * d;
      for (let j = 0; j < 2; j++) for (let x = x0 + dx * (0.5 + 0.5 * j); x < x1 - 0.3 * dx; x += dx) b.peg(x, y0 + j * 1.3 * d, 0.16 * d);
      return { x: (x0 + x1) / 2, y: o.shelfY - 1.5 * d };
    },
    // TURNSTILES: zwei Drehkreuze mit dem Strom; sie stauen und werfen zurück
    turnstiles(b, c, q) {
      for (const f of [0.38, 0.7]) helpers.turnstileOn(b, c, q.at, q.mid(f), -q.dir * 0.45);
    },
    // BUMPER ALLEY: drei Bumper im Fallschacht unter der Lücke darüber und am Anfang der Rampe; wer aus der Lücke
    // fällt, wird zur Wand oder nach vorn geworfen. Rollende Murmeln passen unter allen hindurch (Bumper auf der
    // Rollhöhe hielten in der ersten Probe das ganze Feld auf).
    bumpers(b, c, q, o) {
      const d = c.d, xh = q.xa + q.dir * o.hole * d / 2;
      for (const [dx, up] of [[0, 2.9], [2.3, 2.5], [4.6, 2.1]]) { const x = xh + q.dir * dx * d; b.bumper(x, q.at(x) - b.rad - up * d); }
    },
    // EXIT: Ziellinie, dahinter flacher bis an die Wand (dort liegen alle, die durch sind)
    exit(b, c, q) {
      const d = c.d, xf = q.mid(0.72), lo = q.at(xf) - b.rad;
      b.finishLine(q.dir > 0 ? { ax: xf, ay: lo, bx: xf, by: lo - 3 * d } : { ax: xf, ay: lo - 3 * d, bx: xf, by: lo });
      return { xf };
    },
  };

  /** Zickzack-Hang aus Räumen (Plan Abschnitt 7). Gibt die Bauanleitung build(b, c) eines Abschnitts zurück. Werte ohne
   *  Angabe aus FMT nach c.short. */
  function zigzag({ rooms, slope, gap, hole, fmt }) {
    return function build(b, c) {
      const o = { ...FMT[fmt || (c.short ? 'short' : 'long')] };
      if (slope !== undefined) o.slope = slope; if (gap !== undefined) o.gap = gap; if (hole !== undefined) o.hole = hole;
      const d = c.d, R = ramps(o, rooms.length, d), last = R[R.length - 1];
      if (rooms[0] !== 'start' || rooms[rooms.length - 1] !== 'exit') throw new Error('zigzag: Räume beginnen mit start und enden mit exit');
      b.wall([[20, 60], [20, last.yb + 2 * d]]); b.wall([[o.W - 20, 60], [o.W - 20, last.yb + 2 * d]]);
      // Rampen; die letzte endet an der Wand flacher (3°), damit die Durchgekommenen dort liegen bleiben
      let head = null, xf = 0;
      R.forEach((q, i) => {
        const res = ROOMS[rooms[i]](b, c, q, o) || {};
        if (i === 0) head = res;
        if (q.last) xf = res.xf;
      });
      for (const q of R) {
        if (!q.last) { b.track([[q.xa, q.ya], [q.xb, q.yb]]); continue; }
        const xk = q.mid(0.86), yk = q.at(xk);
        b.track([[q.xa, q.ya], [xk, yk], [q.xb, yk + Math.abs(q.xb - xk) * tand(3)]]);
      }
      const o7 = 0.7 * d, path = [[head.x, head.y]];
      for (const q of R) {
        const xs = q.xa + q.dir * 1.2 * d, xe = q.last ? xf : q.xb;
        path.push([xs, q.at(xs) - o7], [xe, q.at(xe) - o7]);
      }
      hunter(b, { box:{ x0: 0, y0: 0, x1: o.W, y1: last.yb + 4 * d } });
      return { path, fin: b.finish, exit: null };
    };
  }

  /** Baustein des Jägers (Platzhalter, J1). Zuletzt angelegt: liegt im Bild über den Hindernissen, unter den Murmeln. */
  function hunter(b, o) {
    const el = { type: 'hunter', kind: o.kind || 'worm', bodies: [], box: o.box,
      s: 0, v: 0, t0: -1, p0: 0, n: 0, next: -1, mark: -1, markT: -1, cand: -1, candT: -1, jumps: 0, lastT: -99, endT: -1, beat: 0 };
    for (let i = 0; i < 24; i++) { el['rid' + i] = -1; el['ct' + i] = -1; }
    el.state = () => [el.s, el.v, el.t0, el.p0, el.n, el.next, el.mark, el.markT, el.cand, el.candT, el.jumps, el.lastT, el.endT, el.beat];
    return b._add(el);
  }
  /** Zustandsfelder des Jägers für Sichern und Laden (levelsim.js, STATE_KEYS). */
  const STATE = ['s', 'v', 't0', 'p0', 'n', 'next', 'mark', 'markT', 'cand', 'candT', 'jumps', 'lastT', 'endT', 'beat'];
  for (let i = 0; i < 24; i++) STATE.push('rid' + i, 'ct' + i);

  // ======================================================================= Probe-Strecke (J1)
  // jagd-probe: vier Räume, beide Formate, Platzhalter-Jäger (Wurm als Regel, Bild nur eine rote Linie). In Arbeit.
  // Abweichung vom Plan (gemessen 12.12.2026): Die vier Räume sind kürzer als eine ganze Jagd. Der Sieg kommt nach rund
  // 11 s (hoch) und 23 s (quer); mit first, beat und gapMin aus dem Plan passen davor nur sechs (hoch) bzw. vier (quer)
  // Fänge. Darum startet die Probe mit PROBE_N = 7 Murmeln statt 12 bzw. 24; die Werte der Regel bleiben wie im Plan.
  const PROBE_N = 7;
  const PROBE = ['start', 'turnstiles', 'bumpers', 'exit'];
  /** Höhe der Welt: unter dem Ziel bleibt bottom frei. */
  const depth = (f, n) => { const o = FMT[f], R = ramps(o, n, 2 * o.r); return R[R.length - 1].yb + o.bottom; };
  const ruleFor = (h) => (KIND[h.kind] || KIND.worm).rule;

  const probeLong = { ...HUNT.long };
  register({
    id: 'jagd-probe', title: 'HUNT TEST', format: 'long', hunt: true,
    r: FMT.long.r, T: FMT.long.T, field: null, cast: 'league24', castN: PROBE_N, quota: [1], stages: 1,
    rules: { ready: 1.5, release: 0.6, look: 0.25, endHold: 2.6, lateMax: 4, lateAny: true, quietStart: 3.8, podium: 8, podiumDelay: 1.5,
      slowFinal: false, slowCut: false, hunt: probeLong },
    hook: ruleFor(probeLong), cam: { zmin: 0.78, zmax: 0.78, lockX: true }, fx: true, look: 'forest', gold: null,
    bounds: { x0: 0, y0: 0, x1: FMT.long.W, y1: depth('long', PROBE.length) },
    sections: [{ id: 'hunt', title: 'HUNT TEST', world: 'forest', build: zigzag({ rooms: PROBE }), rule: ruleFor(probeLong) }],
    sprint: 'jagd-probe-hoch', menu: 'Jagd · Probe-Strecke (in Arbeit)',
  });
  const probeShort = { ...HUNT.short };
  register({
    id: 'jagd-probe-hoch', title: 'HUNT TEST', format: 'short', hunt: true,
    r: FMT.short.r, T: FMT.short.T, field: null, cast: 'league24', castN: PROBE_N, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: probeShort },
    hook: ruleFor(probeShort), hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues',
    cam: { zmin: 1, zmax: 1 }, fx: true, look: 'forestHoch', gold: null,
    bounds: { x0: 0, y0: 0, x1: FMT.short.W, y1: depth('short', PROBE.length) },
    sections: [{ id: 'hunt', title: 'HUNT TEST', world: 'forest', build: zigzag({ rooms: PROBE }), rule: ruleFor(probeShort) }],
    course: 'jagd-probe',
  });

  EBS.KnockoutHunt = { FMT, HUNT, KIND, ROOMS, STATE, ramps, zigzag, hunter };
})(typeof window !== 'undefined' ? window : globalThis);
