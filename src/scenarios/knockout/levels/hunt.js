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
 * des nächsten Fangs, mark Markierte, rid0 bis rid23 und ct0 bis ct23 Gefangene und Zeit des Fangs, ey und ev Kante und
 * Tempo der Gewitterwolke. kind 'worm' ist bis J3 ein Platzhalter (rote Linie quer zur Bahn); kind 'storm' ist die
 * Gewitterwolke aus J2 (Zeichnung stormArt in art.js), erster Short STORM TOWER unten.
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
  /** Schutzzone der Shorts (J9, Plan Abschnitt 13, feste Regel für alle Shorts): Bei YouTube Shorts liegen unten Titel,
   *  Kanal und Beschreibung über dem Bild, rechts die Knöpfe, oben die Suchleiste (Bildpunkte bei 1080 × 1920). Dort
   *  passiert nichts Wichtiges (Ausgang, letzter Fang, Siegerin, Karten, Regelzeile); Bild und Brand laufen weiter, es
   *  gibt keinen Rahmen. Startwerte (die Quellen widersprechen sich), nur hier einstellen. */
  const SAFE = { top: 180, bottom: 420, right: 150 };
  /** Höchstzahl der Funken je Lauf (Funkenflug, J9). */
  const SPARKS = 6;

  const HUNT = {
    long: { kind: 'worm', first: 8, beat: 5.5, warn: 1.2, gapMin: 1.5, escape: 3 },
    short: { kind: 'worm', first: 3.5, beat: 1.8, warn: 0.7, gapMin: 0.9, escape: 1 },
    hidden: { keep: 5, vmax: 900, acc: 1500, sprint: 1.8, fit: 0.7, stable: 0.15, behind: 0.3, rest: 0.35, edge: 3.2, edgeHit: 1.5 },
  };
  // Gewitterwolke (J2, Plan Abschnitt 6.1): edge (d) so weit liegt die Unterkante über der Letzten; während der Marke
  // sinkt sie bis edgeHit (d) über die Markierte. Sie steigt nie wieder (Lage ey, Tempo ev am Baustein).
  /** Regelzeile im ersten Bild je Jäger (Stilbibel 4.1) und Grund des Aus (liga.js, Familie hunt). */
  const KIND = {
    worm: { rule: 'ESCAPE THE HUNGRY WORM', how: 'eaten', word: 'EATEN' },
    storm: { rule: 'STAY AHEAD OF THE STORM', how: 'zapped', word: 'ZAPPED' },
    slime: { rule: "DON'T GET SLIMED", how: 'slimed', word: 'SLIMED' },
    // Brandrand (J9, Plan Abschnitt 13): technisch wie die Wolke (Linie ey), Short THE MAP IS BURNING in paper.js
    burn: { rule: 'THE MAP IS BURNING', how: 'burned', word: 'BURNED' },
    // Lava (J10, Plan Abschnitt 13): Linie von unten, steigt; Short THE LAVA IS RISING in lava.js
    lava: { rule: 'THE LAVA IS RISING', how: 'melted', word: 'MELTED' },
    // Schlange (J11, Plan Abschnitt 13): Draufsicht, Short SNAKE PIT in arena.js (führt die Jagd selbst, rules.hunt.own)
    snake: { rule: 'SNAKE PIT', how: 'eaten', word: 'EATEN' },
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
    // BUMPER ALLEY breit (J2): wie bumpers, alle drei Pilze 0,55 d weiter von der Wand. In bumpers bleibt zwischen
    // Wand und erstem Pilz nur gut ein Murmeldurchmesser; dort klemmte in einem Versuch eine Murmel und hüpfte ohne Ende.
    alley(b, c, q, o) {
      const d = c.d, xh = q.xa + q.dir * o.hole * d / 2;
      for (const [dx, up] of [[0.55, 2.9], [2.85, 2.5], [5.15, 2.1]]) { const x = xh + q.dir * dx * d; b.bumper(x, q.at(x) - b.rad - up * d); }
    },
    // GUM PATCH (Pech, J2): Kaugummi auf dem mittleren Teil der Rampe; wer darauf rollt, kriecht (Zone sticky), und die
    // Wolke kommt näher
    gum(b, c, q) {
      const d = c.d, x0 = q.mid(0.34), x1 = q.mid(0.56), g0 = Math.min(x0, x1), g1 = Math.max(x0, x1);
      const ya = q.at(g0), yb = q.at(g1);
      b.area({ kind: 'sticky', x0: g0, y0: Math.min(ya, yb) - 1.6 * d, x1: g1, y1: Math.max(ya, yb) + 14, vmax: 190, every: 2.0,
        report: { kind: 'bad', label: 'STUCK IN GUM' }, surf: [[g0, ya], [g1, yb]] });
    },
    // SPEED STRIP (Glück, J2): Pfeile auf dem ersten Teil der Rampe schieben in Laufrichtung
    speed(b, c, q) {
      const d = c.d, x0 = q.mid(0.12), x1 = q.mid(0.42), g0 = Math.min(x0, x1), g1 = Math.max(x0, x1), ya = q.at(g0), yb = q.at(g1);
      const ang = q.dir > 0 ? Math.atan2(yb - ya, g1 - g0) : Math.PI - Math.atan2(ya - yb, g1 - g0);
      b.area({ kind: 'speed', x0: g0, y0: Math.min(ya, yb) - 1.4 * d, x1: g1, y1: Math.max(ya, yb) + 12, ang, acc: 1800, vcap: 820, every: 1.6, surf: [[g0, ya], [g1, yb]] });
    },
    // SHORTCUT (Glück, J2): schmale Lücke in der Rampe (zwei Bahnstücke). Wer langsam ist oder hineinspringt, fällt auf
    // die Rampe darunter und spart den Weg um die Kehre; wer schnell ist, springt darüber. own: Die Rampe baut der Raum.
    shortcut(b, c, q) {
      const d = c.d, xg = q.mid(0.6), w = 1.75 * d, xa = xg - q.dir * w / 2, xb = xg + q.dir * w / 2;
      b.track([[q.xa, q.ya], [xa, q.at(xa)]]); b.track([[xb, q.at(xb)], [q.xb, q.yb]]);
      const lo = Math.min(xa, xb), hi = Math.max(xa, xb);
      b.luckSpot({ x0: lo, y0: q.at(xg) + 0.7 * d, x1: hi, y1: q.at(xg) + 3.2 * d, label: 'SHORTCUT', cool: 3 });
      return { own: true };
    },
    // BOUNCE (Glück, J2): Trampolin in der Fallzone unter der Lücke darüber, schräg in Laufrichtung; wer darauf fällt,
    // fliegt ein Stück die Rampe hinab
    bounce(b, c, q, o) {
      const d = c.d, xh = q.xa + q.dir * (o.hole * d / 2 + 0.2 * d), y = q.at(xh) - b.rad - 1.5 * d;
      b.trampoline({ x: xh, y, w: 2.2 * d, ang: 24 * q.dir, kick: 640 });
      b.luckSpot({ x0: xh - 2.2 * d, y0: y - 3.5 * d, x1: xh + 2.2 * d, y1: y - 0.2 * d, label: 'BOUNCE', cool: 3, up: 260 });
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
      const own = [];
      R.forEach((q, i) => {
        if (!ROOMS[rooms[i]]) throw new Error(`zigzag: unbekannter Raum ${rooms[i]}`);
        const res = ROOMS[rooms[i]](b, c, q, o) || {};
        if (i === 0) head = res;
        if (q.last) xf = res.xf;
        own[i] = !!res.own;                                     // Raum hat seine Rampe selbst gebaut (SHORTCUT)
      });
      for (const q of R) {
        if (own[q.i]) continue;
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
      s: 0, v: 0, t0: -1, p0: 0, n: 0, next: -1, mark: -1, markT: -1, cand: -1, candT: -1, jumps: 0, lastT: -99, endT: -1, beat: 0, ey: 0, ev: 0 };
    for (let i = 0; i < 24; i++) { el['rid' + i] = -1; el['ct' + i] = -1; }
    el.state = () => [el.s, el.v, el.t0, el.p0, el.n, el.next, el.mark, el.markT, el.cand, el.candT, el.jumps, el.lastT, el.endT, el.beat, el.ey, el.ev];
    // Funkenflug (J9, zweite Nachbesserung): sk Funken abgeschossen; je Funke Abschuss sa, Ziel (sx, sy), erstes Opfer sv.
    // Nur für Level mit sparks: andere Jäger behalten ihren Zustand und Hash.
    if (o.sparks) {
      el.sk = 0;
      for (let i = 0; i < SPARKS; i++) { el['sa' + i] = -1; el['sx' + i] = 0; el['sy' + i] = 0; el['sv' + i] = -1; }
      const base = el.state;
      el.state = () => { const s = base(); s.push(el.sk); for (let i = 0; i < SPARKS; i++) s.push(el['sa' + i], el['sx' + i], el['sy' + i], el['sv' + i]); return s; };
    }
    return b._add(el);
  }
  /** Zustandsfelder des Jägers für Sichern und Laden (levelsim.js, STATE_KEYS). */
  const STATE = ['s', 'v', 't0', 'p0', 'n', 'next', 'mark', 'markT', 'cand', 'candT', 'jumps', 'lastT', 'endT', 'beat', 'ey', 'ev'];
  for (let i = 0; i < 24; i++) STATE.push('rid' + i, 'ct' + i);
  STATE.push('sk'); for (let i = 0; i < SPARKS; i++) STATE.push('sa' + i, 'sx' + i, 'sy' + i, 'sv' + i);

  // ======================================================================= Probe-Strecke (J1)
  // jagd-probe: vier Räume, beide Formate, Platzhalter-Jäger (Wurm als Regel, Bild nur eine rote Linie). In Arbeit.
  // Abweichung vom Plan (gemessen 12.12.2026): Die vier Räume sind kürzer als eine ganze Jagd. Der Sieg kommt nach rund
  // 11 s (hoch) und 23 s (quer); mit first, beat und gapMin aus dem Plan passen davor nur sechs (hoch) bzw. vier (quer)
  // Fänge. Darum startet die Probe mit PROBE_N = 7 Murmeln statt 12 bzw. 24; die Werte der Regel bleiben wie im Plan.
  const PROBE_N = 7;
  const PROBE = ['start', 'turnstiles', 'bumpers', 'exit'];
  /** Höhe der Welt: unter dem Ziel bleibt bottom frei. */
  const depth = (f, n, x = {}) => { const o = { ...FMT[f], ...x }, R = ramps(o, n, 2 * o.r); return R[R.length - 1].yb + o.bottom; };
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

  // ======================================================================= STORM TOWER (J2)
  // Erster Short mit der Gewitterwolke (Plan Abschnitt 6.1 und 7): 12 Murmeln, eine kommt durch, Welt Märchenwald mit
  // Regen. Abweichung vom Plan: neun statt sechs Räume, weil vier Räume in J1 nur rund 11 s trugen; der Takt bleibt
  // (first 3,5 s, beat 1,8 s), die Länge kommt über die Räume. Über dem Turm bleibt Platz für die Wolke (y0 < 0), damit
  // sie schon im ersten Bild bei rund 20 % der Höhe steht. In Arbeit bis Stopp 1.
  // SHORTCUT gleich nach dem Start: Wer hinten liegt, fällt eher hinein und kommt nach vorn. So kann die Siegerin vorher
  // markiert gewesen sein (Seed-Suche); mit SHORTCUT an sechster Stelle kam das in 250 Läufen nie vor.
  const STORM_ROOMS = ['start', 'shortcut', 'alley', 'gum', 'speed', 'turnstiles', 'bounce', 'alley', 'exit'];
  const STORM_SLOPE = 11.4;                                     // etwas steiler als 11°: 250 Läufe 21,2 bis 24,6 s, Median 22,6 s
  const stormShort = { ...HUNT.short, kind: 'storm' };
  register({
    id: 'stormtower', title: 'STORM TOWER', format: 'short', hunt: true,
    r: FMT.short.r, T: FMT.short.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: stormShort },
    hook: ruleFor(stormShort), hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues',
    cam: { zmin: 1, zmax: 1 }, fx: true, look: 'forestHoch', gold: null,
    bounds: { x0: 0, y0: -560, x1: FMT.short.W, y1: depth('short', STORM_ROOMS.length, { slope: STORM_SLOPE }) },
    sections: [{ id: 'hunt', title: 'STORM TOWER', world: 'forest', build: zigzag({ rooms: STORM_ROOMS, slope: STORM_SLOPE }), rule: ruleFor(stormShort) }],
    menu: 'Jagd · Storm Tower (Short, in Arbeit)',
  });

  EBS.KnockoutHunt = { FMT, SAFE, SPARKS, HUNT, KIND, ROOMS, STATE, STORM_ROOMS, ramps, zigzag, hunter };
})(typeof window !== 'undefined' ? window : globalThis);
