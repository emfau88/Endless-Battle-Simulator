/* Marble Knockout · Murmel-Liga, Weihnachts-Short NAUGHTY OR NICE? (24.12.2026).
 *
 * Acht Murmeln rollen durch die Werkstatt, an drei Kontrollen prüft Santa jede einzeln: NICE rollt mit Heiligenschein
 * weiter, NAUGHTY wird zu einem Stück Kohle und fällt aus dem Bild. Einmal zeigt er schon NAUGHTY, dann besticht ihn die
 * Murmel mit einem Keks und darf weiter. An der letzten Kontrolle stehen drei, nur eine ist brav.
 *
 * Baustein judge: Zustand nur in einfachen Feldern (keys: Sichern, Laden, Hash). Laufende Prüfung cr (Murmel), cg
 * (Kontrolle), ct (Beginn), cv (Urteil); fertige Urteile je k: er Murmel, eg Kontrolle, et Zeit, ev Urteil (0 brav,
 * 1 böse, 2 bestochen). Verdeckte Regie: Der Plan je Kontrolle (an welcher Stelle der Schlange die Bösen stehen) kommt
 * aus dem Seed; die Bestecherin kommt immer durch und ist am Ende die eine Brave. Bild: levels/naughty-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;

  const N = 8, R = 28, D = 2 * R, W = 1080;
  const O = { ...HK.FMT.short, slope: 11.5, gap: 5.5, hole: 3.2 };
  /** Räume je Rampe; gate: Kontrolle auf dieser Rampe (bei start hinter den Stiften). */
  const ROOMS = ['start', 'speed', 'gate', 'speed', 'gate'];
  /** Kontrollen: Rampe i, Stelle f auf der Rampe, wie viele ankommen (IN) und wie viele davon böse sind (bad), hold: Dauer
   *  einer Prüfung (s). */
  const GATES = [
    { i: 0, f: 0.7, IN: 8, bad: 2, hold: 0.34 },
    { i: 2, f: 0.62, IN: 6, bad: 3, hold: 0.42 },
    { i: 4, f: 0.5, IN: 3, bad: 2, hold: 1.15 },
  ];
  const J = { kick: 250, bribe: 1.15, quick: 0.35, finish: 6.5, max: 18 };
  const KEYS = ['cr', 'cg', 'ct', 'cv', 'n', 'br'];
  for (let k = 0; k < J.max; k++) KEYS.push('er' + k, 'eg' + k, 'et' + k, 'ev' + k);

  const RAMPS = HK.ramps(O, ROOMS.length, D);
  GATES.forEach((q) => { const r = RAMPS[q.i]; q.x = r.mid(q.f); q.y = r.at(q.x); q.dir = r.dir; q.ramp = r; });
  const LAST = RAMPS[RAMPS.length - 1], G4 = GATES[GATES.length - 1], FX = G4.x + LAST.dir * J.finish * D;

  function judge(b) {
    const el = { type: 'judge', bodies: [], keys: KEYS, box: { x0: -400, y0: -900, x1: W + 400, y1: LAST.yb + 900 } };
    for (const k of KEYS) el[k] = -1;
    el.n = 0;
    el.state = () => KEYS.map((k) => el[k]);
    /** Plan aus dem Seed: je Kontrolle, welche Stellen der Schlange böse sind; dazu die Stelle der Bestechung. */
    el.plan = (sim) => {
      if (el._pl && el._pl.seed === sim.seed) return el._pl;
      const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'naughty', sim.level.id)), rows = GATES.map((q, g) => {
        const row = Array(q.IN).fill(0), from = g === 0 ? 2 : 0;
        for (let k = 0; k < q.bad; k++) {
          let s = from + Math.floor(rg.next() * (q.IN - from));
          // an der ersten Kontrolle nie zwei Böse hintereinander (dort lernt man die Regel)
          for (let n = 0; n < 30 && (row[s] || (g === 0 && (row[s - 1] || row[s + 1]))); n++) s = from + Math.floor(rg.next() * (q.IN - from));
          row[s] = 1;
        }
        return row;
      });
      return (el._pl = { seed: sim.seed, rows, bribeAt: 2 + Math.floor(rg.next() * 3) });
    };
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }
  const seenAt = (el, rid, g) => { for (let k = 0; k < el.n; k++) if (el['er' + k] === rid && el['eg' + k] === g) return true; return false; };

  function verdict(el, sim, rid, g) {
    const q = GATES[g], row = el.plan(sim).rows[g]; let done = 0, bad = 0, brSeen = false;
    for (let k = 0; k < el.n; k++) if (el['eg' + k] === g) { done++; if (el['ev' + k] === 1) bad++; if (el['er' + k] === el.br) brSeen = true; }
    if (g === 1 && el.br < 0 && done >= el.plan(sim).bribeAt) return 2;
    if (rid === el.br) return 0;
    const need = q.bad - bad, rest = q.IN - done - (el.br >= 0 && g > 1 && !brSeen ? 1 : 0);
    return need <= 0 ? 0 : need >= rest ? 1 : row[done];
  }

  function tick(el, sim) {
    const t = sim.t, find = (rid) => sim.runners.find((u) => u.rid === rid);
    // 1 · laufende Prüfung: festhalten, am Ende das Urteil
    if (el.cr >= 0) {
      const u = find(el.cr), m = u.pm, q = GATES[el.cg];
      if (u.out || !m.active) el.cr = -1;
      else {
        m.x = q.x; m.vx = 0; m.vy = Math.max(0, Math.min(m.vy, 60)); u.idle = 0;
        if (t >= el.ct + holdOf(el)) {
          const k = el.n++, v = el.cv, place = sim.runners.filter((w) => seenAt(el, w.rid, el.cg)).length;
          el['er' + k] = u.rid; el['eg' + k] = el.cg; el['et' + k] = t; el['ev' + k] = v; el.cr = -1;
          if (v === 1) {
            u.out = true; sim.markOut(u, 'naughty'); m.active = false; m.vx = 0; m.vy = 0;
            sim.emit('knockout', m.x, m.y, 2, u.rid); if (sim.tone !== 'classic') sim.emit('kit_thud', m.x, m.y, 0, -1);
          } else {
            m.vx = q.dir * (J.kick + 26 * place); u.best = u.prog; u.idle = 0;
            if (v === 2) el.br = u.rid;
            sim.notes.push({ kind: 'luck', what: v === 2 ? 'COOKIE' : 'NICE', rid: u.rid, t, x: m.x, y: m.y });
          }
        } else if (el.cv === 2 && t - sim.dt < el.ct + 0.4 && t >= el.ct + 0.4) sim.emit('cue_bad', m.x, m.y, 0, -1);
      }
    }
    // 2 · Schlange: Wer noch nicht geprüft ist, kommt an der Kontrolle nicht vorbei
    for (const u of sim.runners) {
      const m = u.pm; if (u.out || u.finished || !m.active || u.rid === el.cr) continue;
      for (let g = 0; g < GATES.length; g++) {
        const q = GATES[g], up = q.ramp.at(m.x) - m.y;
        if (up < -0.5 * D || up > 4.6 * D || q.dir * (m.x - q.x) < -6 * D) continue;
        if (q.dir * (m.x - q.x) > 2 * D || seenAt(el, u.rid, g)) break;
        u.idle = 0;
        if (q.dir * (m.x - q.x) >= -4) {
          // Eine Kontrolle öffnet erst, wenn die davor alle geprüft hat: So bleibt das Feld zusammen und im Bild
          if (el.cr < 0 && up < 1.35 * D && (g === 0 || sim.runners.every((w) => w.out || seenAt(el, w.rid, g - 1)))) { el.cr = u.rid; el.cg = g; el.ct = t; el.cv = verdict(el, sim, u.rid, g); }
          m.x = q.x; if (q.dir * m.vx > 0) m.vx = 0;
        }
        break;
      }
    }
  }
  /** Dauer der laufenden Prüfung: Bestechung länger; steht die Brave am Ende schon fest, geht der Rest schnell. */
  function holdOf(el) {
    const q = GATES[el.cg]; if (el.cv === 2) return 0.4 + J.bribe;
    const g = GATES.length - 1; if (el.cg === g) for (let k = 0; k < el.n; k++) if (el['eg' + k] === g && el['ev' + k] !== 1) return J.quick;
    return q.hold;
  }

  function build(b, c) {
    const d = c.d, rad = b.rad;
    b.wall([[20, -500], [20, LAST.yb + 2 * d]]); b.wall([[W - 20, -500], [W - 20, LAST.yb + 2 * d]]);
    let head = null;
    RAMPS.forEach((q, i) => {
      const room = HK.ROOMS[ROOMS[i]], res = (room && room(b, c, q, i ? O : { ...O, rows: 2 })) || {};      // Start: zwei Reihen links, die erste Kontrolle rechts daneben
      if (i === 0) head = res;
      b.track([[q.xa, q.ya], [q.xb, q.yb]]);
    });
    const lo = LAST.at(FX) - rad, hi = lo - 3.2 * d;
    b.finishLine(LAST.dir > 0 ? { ax: FX, ay: lo, bx: FX, by: hi } : { ax: FX, ay: hi, bx: FX, by: lo });
    const o7 = 0.7 * d, path = [[head.x, head.y]];
    for (const r of RAMPS) path.push([r.xa + r.dir * 1.2 * d, r.at(r.xa + r.dir * 1.2 * d) - o7], r.last ? [FX, r.at(FX) - o7] : [r.xb, r.at(r.xb) - o7]);
    judge(b);
    return { path, fin: b.finish, exit: null };
  }

  register({
    id: 'naughtynice', title: 'NAUGHTY OR NICE?', format: 'short', xmas: 'Naughty',
    r: R, T: O.T, field: null, cast: 'league24', castN: N, quota: [1], stages: 1,
    rules: { ready: 0.1, release: 0.35, look: 0.22, endHold: 2.2, lateMax: 4, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'NAUGHTY OR NICE?', hud: 'liga', show: { win: 'IS THE NICE ONE!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1, lag: 0.6, dz: [0, 0], vmax: [0.7, 0.7] },
    safe: true, fx: true, gags: true, look: 'workshop', gold: null,
    bounds: { x0: 0, y0: -560, x1: W, y1: LAST.yb + 900 },
    sections: [{ id: 'naughtynice', title: 'NAUGHTY OR NICE?', world: 'toy', build, rule: 'SANTA CHECKS EVERYONE' }],
    menu: 'Weihnachten · Naughty or Nice? (Short, in Arbeit)',
  });

  /** Kamera (levelsim focus): das Feld im sicheren Bereich; an der letzten Kontrolle steht sie auf Santa. */
  function focus(sim) {
    const H = sim.H, x = W / 2, live = sim.runners.filter((u) => !u.out && u.pm.active), el = sim.stage.elements.find((e) => e.type === 'judge');
    const end = G4.y + 0.03 * H;
    if (sim.winnerT >= 0) return { x, y: end, z: 1, hold: true, lag: 0.5 };
    let ya = Infinity, yb = -Infinity;
    for (const u of live) { ya = Math.min(ya, u.pm.y); yb = Math.max(yb, u.pm.y); }
    // Wer schon weit voraus ist, zieht die Kamera erst mit, wenn die laufende Prüfung noch im Bild bleibt
    if (el && el.cr >= 0) ya = Math.min(ya, GATES[el.cg].y - 330);
    let y = (ya + yb) / 2 - 0.02 * H;
    y = Math.max(y, yb - (H - 560) + H / 2); y = Math.min(y, ya - 420 + H / 2);
    return { x, y: Math.min(y, end), z: 1, hold: true };
  }

  EBS.KnockoutNaughty = { N, D, W, O, ROOMS, GATES, J, RAMPS, LAST, FX, holdOf, focus };
})(typeof window !== 'undefined' ? window : globalThis);
