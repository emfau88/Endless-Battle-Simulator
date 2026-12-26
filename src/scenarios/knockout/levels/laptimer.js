/* Marble Knockout · Murmel-Liga, Langvideo 10 MINUTE TIMER: MOST LAPS WINS (Plan docs/LANGVIDEOS_PLAN_2026-12-24.md, Abschnitt 4).
 *
 * Ein festes Bild, 16:9: In der Mitte steht eine echte Uhr. Um sie dreht sich ein großes Mühlrad, das zwölf Murmeln links
 * hinauf trägt. Oben rollen sie durch den Rundenbogen, rechts durch das Tal wieder hinunter und unten zurück ins Rad.
 * Niemand scheidet aus. Jede volle Minute klappt das Tal um (zehn Aufbauten, SETS), zur halben Minute läuft das Rad
 * zehn Sekunden schneller. Zweimal je Minute erscheint ein Stern: Wer ihn zuerst berührt, bekommt
 * eine Runde geschenkt. In der letzten Minute zählt alles doppelt. Genau bei 0:00 wird gewertet: meiste Runden,
 * bei Gleichstand wer weiter ist. Danach rund 20 s Feuerwerk, rechts bleibt eine ruhige Fläche.
 *
 * Einstellung minutes (5, 10, 15; Standard 10). Aufbauten sind reine Funktionen der Zeit: Welche Körper gerade fest sind,
 * hängt nur an der Schrittzahl (Seek-Regel).
 *
 * Baustein laptimer, Zustand (keys: Sichern, Laden, Hash): je Murmel laps Runden, pts gezählte Runden (letzte Minute
 * doppelt), way Weg in der Runde (0 bis 1), ck war links am Rad, ax/ay/at Ankerpunkt für Stau, lapT letzte Runde;
 * done gewertet, long längster Halt, kicks Anstöße; rk/rf/rt Platz auf der Tafel, vorheriger Platz, Zeit des Wechsels;
 * lead/leadT Führende und seit wann. Bild: levels/laptimer-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos, PI, TAU } = EBS.KnockoutMath;

  /** Zwölf, die man auch klein sofort auseinanderhält. */
  const CAST = ['RUBY', 'TIGER', 'SUNNY', 'LIME', 'FERN', 'AQUA', 'COBALT', 'VIOLET', 'ROSIE', 'CANDY', 'PANDA', 'COCOA'];
  const N = 12, R = 23, D = 2 * R, H = 8;                                          // Murmeln, Radius, halbe Bahnstärke
  /** Mühlrad: Mitte, Innenring, Schaufelspitze, Verkleidung (Mitte), Zahl der Schaufeln, Dauer einer Umdrehung. */
  const W = { x: 960, y: 505, r0: 336, r1: 397, rc: 416, n: 24, turn: 17, turbo: 0.75, at: 30, len: 10 };
  const TOP = { x0: 984, y0: 171, x1: 1784, k: 0.062 }, FLOOR = { x: 960, y: 913, k: 0.062 }, WALL = 1900, ARCH = 1236;
  const topY = (x) => TOP.y0 + (x - TOP.x0) * TOP.k, floorY = (x) => FLOOR.y - (x - FLOOR.x) * FLOOR.k;   // Oberkanten
  /** Keil in der Ecke rechts unten: Wer herunterfällt, rollt sofort weg, statt die Nächsten aufzuhalten. */
  const WEDGE = [[WALL, floorY(WALL) - 34], [WALL - 104, floorY(WALL - 104)]];
  /** Rechte Außenkante der Verkleidung in der Höhe y (linker Rand des Tals). */
  const sx = (y) => W.x + Math.sqrt(Math.max(0, (W.rc + H) * (W.rc + H) - (y - W.y) * (y - W.y)));
  const ON = 0.75, STEP = 0.11;                                                    // Umbau: neue Teile ab ON s, je Reihe STEP später
  /** Sterne: Zeitpunkte in jeder Minute; wer zuerst dran ist, bekommt eine Runde geschenkt. Reichweite über den Radius hinaus. */
  const STAR = { at: [14, 44], reach: 25 };
  const NUDGE = 2.6, STAY = 70;                                                    // Stau: so lange im Umkreis STAY, dann ein Schubs

  /** Bahn mit steilem Anlauf (sonst staut sich das Feld, wo es herunterfällt), dann sanft: drei Punkte der Oberkante. */
  const lanePts = (d) => [[d.x0, d.y0 - 22], [d.x0 + 76 * d.dir, d.y0 + 11], [d.x1, d.y1]];
  const laneY = (d, x) => { const [a, k, z] = lanePts(d), f = (x - a[0]) / (k[0] - a[0]); return f < 1 ? a[1] + (k[1] - a[1]) * f : k[1] + (z[1] - k[1]) * (x - k[0]) / (z[0] - k[0]); };

  /** Aufbauten vom letzten zum ersten: SETS[0] ist die Schlussminute, SETS[9] der Anfang der 10-Minuten-Fassung. */
  const SETS = [
    { id: 'express', title: 'FINAL MINUTE', rule: 'LAPS COUNT DOUBLE' },
    { id: 'lights', title: 'TRAFFIC LIGHTS', rule: 'RED MEANS WAIT' },
    { id: 'bridges', title: 'DRAWBRIDGES', rule: 'WAIT FOR THE DROP' },
    { id: 'holes', title: 'TRAPDOORS', rule: 'FALLING IS FASTER' },
    { id: 'belts', title: 'TREADMILLS', rule: 'FORWARD, THEN BACK' },
    { id: 'forest', title: 'MUSHROOM WOODS', rule: 'PURE LUCK' },
    { id: 'waves', title: 'BIG WAVES', rule: 'RIDE THEM' },
    { id: 'bounce', title: 'TRAMPOLINES', rule: 'BOING' },
    { id: 'mills', title: 'WINDMILLS', rule: 'WAIT FOR YOUR SLOT' },
    { id: 'roll', title: 'ZIG ZAG', rule: 'NO TRICKS, JUST SPEED' },
  ];
  /** Welcher Aufbau steht in der e-ten Minute (e ab 0)? */
  const setOf = (e, minutes) => { const rem = minutes - e; return rem <= SETS.length ? rem - 1 : ((rem - 2) % (SETS.length - 1)) + 1; };
  const minutesOf = (sim) => { const m = Math.round(Number(sim.cfg && sim.cfg.minutes)); return m === 5 || m === 15 ? m : 10; };
  const lenOf = (sim) => minutesOf(sim) * 60;
  /** Laufende Minute: e Nummer ab 0, u Sekunden darin, cur und prev Aufbau (prev −1 in der ersten Minute). */
  function minute(t, minutes) {
    const e = Math.min(minutes - 1, Math.floor(t / 60 + 1e-9)), u = t - 60 * e;
    return { e, u, cur: setOf(e, minutes), prev: e > 0 ? setOf(e - 1, minutes) : -1 };
  }
  /** Ist ein Teil der Reihe row im Aufbau set zur Zeit t fest? */
  function active(p, q) {
    if (p.set === q.cur) return q.e === 0 || q.u >= ON + STEP * p.row;
    return p.set === q.prev && q.u < STEP * 0.5 * p.row + 0.02;
  }

  /** Winkel des Rads zur Weltzeit t: zur halben Minute zehn Sekunden lang schneller. */
  function wheelA(t, ph) {
    const e = Math.floor(t / 60), u = t - 60 * e, v = Math.max(0, Math.min(W.len, u - W.at));
    return ph + TAU / W.turn * (t + W.turbo * (e * W.len + v));
  }
  const turbo = (t) => { const u = t - 60 * Math.floor(t / 60); return u >= W.at && u < W.at + W.len; };

  const KEYS = ['laps', 'pts', 'way', 'ck', 'ax', 'ay', 'at', 'lapT', 'done', 'long', 'kicks', 'gate', 'rk', 'rf', 'rt', 'lead', 'leadT', 'star', 'stX', 'stY', 'stT', 'stN', 'stars'];

  function build(b, c) {
    const wld = b.world, parts = [], el = { type: 'laptimer', bodies: [], keys: KEYS, parts, box: { x0: 0, y0: 0, x1: 1920, y1: 1080 } };
    const zero = (v) => Array.from({ length: N }, () => v);
    Object.assign(el, { laps: zero(0), pts: zero(0), way: zero(0), ck: zero(0), ax: zero(0), ay: zero(0), at: zero(-1), lapT: zero(-1), done: 0, long: 0, kicks: 0, gate: 1, rk: zero(0).map((_, i) => i), rf: zero(0).map((_, i) => i), rt: zero(-9), lead: 0, leadT: -9, star: 0, stX: 0, stY: 0, stT: -9, stN: 0, stars: zero(0) });
    // Nur die festen Teile rechnen mit (von rund 200 sind immer nur wenige fest). Die Liste folgt aus den Schaltern der
    // Körper; nach dem Laden stößt das Setzen von gate sie neu an.
    let gate = 1; el.near = () => { wld.near = wld.bodies.filter((q) => q.enabled); };
    Object.defineProperty(el, 'gate', { enumerable: true, get: () => gate, set: (v) => { gate = v; el.near(); } });
    // ---- feste Teile: Rampe oben, Boden unten, Wand rechts, Verkleidung des Rads
    const hid = { rad: H, hidden: true };
    b.track([[TOP.x0, topY(TOP.x0) + H], [TOP.x1, topY(TOP.x1) + H]], hid);
    b.track([[WALL, floorY(WALL) + H], [FLOOR.x - 20, FLOOR.y + H + 0.4]], hid);
    b.track(WEDGE.map(([x, y]) => [x, y + H]), hid);
    b.track([[WALL, -220], [WALL, floorY(WALL) + 20]], { ...hid, rest: 0.25 });
    const arc = EBS.KnockoutElements.arcPts, deg = PI / 180;
    b.track(arc(W.x, W.y, W.rc, 90 * deg, 262 * deg, 62), { ...hid, fric: 0.12, rest: 0.05 });
    b.track(arc(W.x, W.y, W.rc, -45 * deg, 50 * deg, 34), { ...hid, rest: 0.25 });
    // ---- Mühlrad
    const ph = b.phase(W.turn) * TAU / W.turn, sh = [{ ax: 0, ay: 0, bx: 0, by: 0, rad: W.r0, fric: 0.1 }];
    for (let i = 0; i < W.n; i++) { const a = i * TAU / W.n; sh.push({ ax: W.r0 * cos(a), ay: W.r0 * sin(a), bx: W.r1 * cos(a), by: W.r1 * sin(a), rad: 5, fric: 0.12, rest: 0.05 }); }
    b._body(sh, (t) => ({ x: W.x, y: W.y, a: wheelA(t, ph) }), { tag: 'wheel' });
    el.phase0 = ph;
    // ---- Starttor am Ende der Rampe
    el.gateB = wld.addBody({ shapes: [{ ax: 0, ay: 0, bx: 0, by: -70, rad: 6 }], pose: () => ({ x: TOP.x1 - 6, y: topY(TOP.x1) - 4, a: 0, vx: 0, vy: 0, w: 0 }), tag: 'gate' });

    // ---- Bauhilfen fürs Tal
    let S = 0;
    const still = (shapes, x = 0, y = 0, tag = '') => wld.addBody({ shapes, pose: () => ({ x, y, a: 0, vx: 0, vy: 0, w: 0 }), tag, enabled: false });
    const put = (row, kind, body, o = {}) => { const p = { set: S, row, kind, body, ...o }; if (body) body.enabled = false; parts.push(p); return p; };
    const take = (e) => { b.elements.pop(); return e; };
    const seg = (x0, y0, x1, y1, o = {}) => ({ ax: x0, ay: y0 + H, bx: x1, by: y1 + H, rad: H, ...o });
    /** Reihe k (1 bis 4) des Zickzacks: Punkte der Oberkante von oben nach unten; ungerade laufen nach links. */
    const Y0 = [0, 314, 442, 570, 698], DROP = 40;
    const deck = (k) => {
      const y0 = Y0[k], y1 = y0 + DROP;
      return k % 2 ? { x0: WALL - 4, y0, x1: sx(y1) + 108, y1, dir: -1 } : { x0: sx(y0) - 6, y0, x1: 1784, y1, dir: 1 };
    };
    const at = (d, f) => { const x = d.x0 + (d.x1 - d.x0) * f; return [x, laneY(d, x)]; };
    const lane = (row, d, o = {}) => { const [a, k, z] = lanePts(d); return put(row, 'lane', still([seg(...a, ...k), seg(...k, ...z)]), { d, ...o }); };
    const plain = (row) => lane(row, deck(row));
    const spin = (row, d, f, rps, o = {}) => {
      const [x, y] = at(d, f), arm = o.arm || 42, gap = 0.76 * D, e = take(b.turnstile({ x, y: y - arm - gap, arm, arms: o.arms || 4, rps: rps * -d.dir, rad: 5 }));
      return put(row, 'spin', e.bodies[0], { x, y: y - arm - gap, arm, arms: o.arms || 4 });
    };
    /** Laufband: v entlang der Laufrichtung; half > 0 wechselt alle half Sekunden die Richtung (langsamer zurück). */
    const belt = (row, d, v, half = 0, back = 0.55, shift = 0) => {
      const body = still([seg(d.x0, d.y0, d.x1, d.y1, { fric: 0.6 })], 0, 0, 'belt');
      return put(row, 'belt', body, { d, v, half, back, shift });
    };

    // 9 · Anfang: ein klarer Zickzack
    S = 9; for (let k = 1; k <= 4; k++) plain(k);
    // 8 · Windmühlen über jeder Bahn
    S = 8; for (let k = 1; k <= 4; k++) { const d = deck(k); lane(k, d); spin(k, d, k % 2 ? 0.55 : 0.5, 0.6 + 0.04 * k); }
    // 7 · Sprungtücher
    S = 7;
    for (const k of [1, 3]) {
      const d = deck(k), n = 5, w = (d.x1 - d.x0) / n, pads = [], ang = 9 * deg * d.dir;
      for (let i = 0; i < n; i++) { const cx = d.x0 + (i + 0.5) * w, cy = d.y0 + 17 + i * 5, l = Math.abs(w) / 2 - 7; pads.push({ ax: cx - l * cos(ang), ay: cy - l * sin(ang), bx: cx + l * cos(ang), by: cy + l * sin(ang), rad: H, rest: 0.6, kick: 300, tag: 'tramp' }); }
      put(k, 'pads', still(pads, 0, 0, 'tramp'), { pads });
      lane(k + 1, deck(k + 1));
    }
    // 6 · Wellen
    S = 6;
    for (const k of [1, 2, 3, 4]) {
      const d = deck(k);
      if (k % 2 === 0) { lane(k, d); continue; }
      const n = 8, w = Math.abs(d.x1 - d.x0) / n, e = take(b.wave({ x0: d.x1, y0: d.y1 - 2, n, w, slope: -3.5, amp: 40, len: 5, period: 1.7, dir: -1 }));
      e.bodies.forEach((q) => put(k, 'wave', q, { w }));
    }
    // 5 · Pilzwald: Stifte und federnde Pilze
    S = 5;
    for (let j = 0; j < 4; j++) {
      const y = 316 + j * 92, x0 = sx(y), wide = WALL - x0, n = 4, sp = (wide - 14) / n;
      for (let i = 0; i < n + j % 2; i++) {                                        // ungerade Reihen: Stifte direkt an den Rändern, sonst klemmt dort eine Murmel
        const odd = j % 2, x = x0 + 7 + (i + (odd ? 0 : 0.5)) * sp, cap = i > 0 && i < n - 1 + odd && (i * 2 + j) % 3 === 0, rad = cap ? 21 : 11;
        put(j, cap ? 'cap' : 'peg', still([{ ax: 0, ay: 0, bx: 0, by: 0, rad, rest: cap ? 0.9 : 0.35, kick: cap ? 340 : 0, tag: cap ? 'bumper' : 'peg' }], x, y, cap ? 'bumper' : 'peg'), { x, y, rad });
      }
    }
    { const d = deck(4); d.y0 = 718; d.y1 = 758; d.x0 = sx(718) - 6; lane(4, d); }
    // 4 · Laufbänder: vorwärts, dann zurück
    S = 4;
    belt(1, deck(1), 330); belt(2, deck(2), 300, 2.6); belt(3, deck(3), 330); belt(4, deck(4), 300, 2.6, 0.55, 2.6);
    // 3 · Falltüren: Wer fällt, ist schneller
    S = 3;
    for (let k = 1; k <= 4; k++) {
      const d = deck(k), f0 = k % 2 ? 0.36 : 0.4, f1 = f0 + 0.24, [xa, ya] = at(d, f0), [xb, yb] = at(d, f1);
      put(k, 'lane', still([seg(...lanePts(d)[0], ...lanePts(d)[1]), seg(...lanePts(d)[1], xa, ya), seg(xb, yb, d.x1, d.y1)]), { d, cut: [f0, f1] });
      put(k, 'trap', still([seg(xa, ya, xb, yb)]), { xa, ya, xb, yb, dir: d.dir, period: 4.4, open: 1.5, shift: 1.1 * k });
    }
    // 2 · Zugbrücken
    S = 2;
    for (let k = 1; k <= 4; k++) {
      const d = deck(k); if (k % 2 === 0) { lane(k, d); continue; }
      const hx = WALL - 20, hy = d.y0 + 6, len = hx - d.x1 - 4, pp = 4.2 + 0.4 * k, q0 = b.phase(pp) + k;                    // Scharnier an der Wand, das linke Ende hebt und senkt sich
      put(k, 'rock', b._body([{ ax: 0, ay: 0, bx: -len, by: 0, rad: H }], (t) => ({ x: hx, y: hy, a: -(6.5 + 6 * sin(TAU * (t + q0) / pp)) * deg }), { tag: 'rock' }), { x: hx, y: hy, len });
    }
    // 1 · Ampeln: Schranken in jeder Bahn
    S = 1;
    for (let k = 1; k <= 4; k++) {
      const d = deck(k), [x, y] = at(d, 0.62); lane(k, d);
      put(k, 'gate', still([{ ax: 0, ay: 0, bx: 0, by: -58, rad: 6 }], x, y - 4, 'gate'), { x, y, period: 3.4, open: 1.9, shift: 0.85 * k });
    }
    // 0 · Schlussminute: vier Express-Bänder, die Runden werden kürzer
    S = 0;
    belt(1, deck(1), 640); belt(2, deck(2), 640); belt(3, deck(3), 640); belt(4, deck(4), 640);

    b._add(el);
    el.world = null;
    el.state = () => [...el.laps, ...el.pts, ...el.way, ...el.ck, ...el.ax, ...el.ay, ...el.at, ...el.lapT, el.done, el.long, el.kicks, el.gate, ...el.rk, ...el.rf, ...el.rt, el.lead, el.leadT, el.star, el.stX, el.stY, el.stT, el.stN, ...el.stars];
    el.tick = (sim) => tick(el, sim);
    toggle(el, 0, minute(0, 10));
    const slots = []; for (let i = 0; i < N; i++) { const x = TOP.x1 - 31 - i * (D + 0.8); slots.push([x, topY(x) - R]); }
    b.start = { x: TOP.x1, y: topY(TOP.x1), dir: 1, slots, gate: { x: TOP.x1, y: topY(TOP.x1), setOpen() {} } };
    void c;
    return { path: [[200, 100], [1700, 1000]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  const fm = (a, m) => a - Math.floor(a / m) * m;
  /** Klappe offen (Falltür, Ampel)? reine Funktion der Zeit. */
  const isOpen = (p, t) => fm(t + p.shift, p.period) < p.open;
  /** Tempo eines Laufbands entlang seiner Richtung. */
  const beltV = (p, t) => { if (!p.half) return p.v; const u = fm(t + p.shift, 2 * p.half), f = u < p.half; const k = Math.min(1, (f ? u : u - p.half) / 0.5); return f ? p.v * (-p.back + (1 + p.back) * k) : p.v * (1 - (1 + p.back) * k); };

  /** Teile für den Schritt ab Zeit t fest oder weich schalten; Bänder bekommen ihr Tempo. */
  function toggle(el, t, q) {
    let turned = false;
    for (const p of el.parts) {
      let on = active(p, q);
      if (on && (p.kind === 'trap' || p.kind === 'gate')) on = !isOpen(p, t);
      if (p.body.enabled !== on) { p.body.enabled = on; turned = true; }
      if (on && p.kind === 'belt') for (const s of p.body.shapes) s.speed = beltV(p, t);
    }
    if (turned) el.near();
  }

  /** Weg in der Runde, 0 am Bogen bis 1 wieder am Bogen (nur Vergleiche und Grundrechenarten). */
  function wayOf(m) {
    if (m.y < topY(m.x) + 6 && m.x >= W.x) return m.x >= ARCH ? 0.14 * Math.min(1, (m.x - ARCH) / (WALL - ARCH)) : 0.94 + 0.06 * (m.x - W.x) / (ARCH - W.x);
    if (m.x < W.x) return 0.7 + 0.24 * Math.max(0, Math.min(1, (FLOOR.y - R - m.y) / (2 * W.r0)));
    if (m.y > floorY(m.x) - 62 || m.x < 1262) return 0.58 + 0.12 * Math.max(0, Math.min(1, (WALL - m.x) / (WALL - W.x)));
    return 0.14 + 0.44 * Math.max(0, Math.min(1, (m.y - 230) / (floorY(m.x) - 292)));
  }

  /** Laufrichtung an dieser Stelle (−1 links, 1 rechts, 0 offen), damit ein Schubs weiterhilft: Boden links, Reihen im Wechsel. */
  function onward(m, set) {
    if (m.x < 1262) return 0; if (m.y > floorY(m.x) - 100) return -1; if (m.y < topY(m.x) + 6) return 1;
    return SETS[set].id === 'forest' ? 0 : Math.floor((m.y - 270) / 128) % 2 ? 1 : -1;
  }

  function tick(el, sim) {
    const T = lenOf(sim), minutes = minutesOf(sim), t1 = (sim.step + 1) / 60, q = minute(t1, minutes), rt = sim.world.t;
    sim.secRt = rt;                                                              // keine Zeitgrenze je Abschnitt
    // Ansagen und Töne am Minutenwechsel und zum schnellen Rad
    if (!el.done) {
      const e0 = Math.floor((t1 - 1 / 60) / 60 + 1e-9), u = q.u;
      if (q.e > 0 && q.e !== e0 && q.e < minutes) { sim.notes.push({ kind: 'lt', what: 'set', t: sim.t, rid: -1, set: q.cur, rem: minutes - q.e }); sim.emit(q.cur === 0 ? 'lt_final' : 'lt_shift', 1640, 500, 0, -1); }
      if (u - 1 / 60 < W.at && u >= W.at) { sim.notes.push({ kind: 'lt', what: 'turbo', t: sim.t, rid: -1 }); sim.emit('lt_turbo', W.x, W.y, 0, -1); }
      const left = T - t1; if (left < 10.001 && left > -0.001) { const s = Math.ceil(left - 1e-6); if (s !== Math.ceil(left + 1 / 60 - 1e-6) && s > 0) sim.emit('lt_tick', W.x, W.y, 0, s <= 3 ? 1 : 0); }
    }
    if (el.gate && t1 >= 0.35) { el.gateB.enabled = false; el.gate = 0; sim.emit('gate', TOP.x1, topY(TOP.x1), 0, -1); }
    if (el.done) { const a = t1 - sim.winnerT; for (let i = 0; i < FIRE.n; i++) { const b = fireAt(i) + FIRE.up; if (a >= b && a - 1 / 60 < b) sim.emit('lt_fire', 960, 200, 0, -1); } }
    toggle(el, t1, q);
    for (const u of sim.runners) {
      const m = u.pm, i = u.rid === undefined ? 0 : sim.runners.indexOf(u);
      if (m.x < W.x - 40) el.ck[i] = 1;
      const top = m.y < topY(m.x) + 6 && m.x >= ARCH;
      if (el.ck[i] && top) {
        el.ck[i] = 0;
        if (!el.done) {
          const two = T - t1 < 60; el.laps[i]++; el.pts[i] += two ? 2 : 1; el.lapT[i] = sim.t;
          sim.notes.push({ kind: 'lt', what: 'lap', t: sim.t, rid: u.rid, n: el.pts[i], two: two ? 1 : 0 }); sim.emit('lt_lap', m.x, m.y, 0, two ? 1 : 0);
        }
      }
      if (!el.done) el.way[i] = el.ck[i] ? Math.max(0.69, wayOf(m)) : Math.min(0.71, wayOf(m));
      // Stau: Wer zu lange im selben Umkreis bleibt, bekommt einen Schubs
      const dx = m.x - el.ax[i], dy = m.y - el.ay[i];
      if (el.at[i] < 0 || dx * dx + dy * dy > STAY * STAY) { if (el.at[i] >= 0 && t1 - el.at[i] > el.long) el.long = t1 - el.at[i]; el.ax[i] = m.x; el.ay[i] = m.y; el.at[i] = t1; }
      else if (t1 - el.at[i] > NUDGE && fm(sim.step + i * 7, 36) === 0) {
        el.kicks++; const h = EBS.util.hashSeed(sim.seed, 'lt', i, sim.step) >>> 0; const k = Math.min(2, 1 + 0.5 * (t1 - el.at[i] - NUDGE)); m.vx += (onward(m, q.cur) || (h % 2 ? 1 : -1)) * (120 + h % 90) * k; m.vy -= (200 + h % 120) * k;   // je länger, desto kräftiger
        if (t1 - el.at[i] > el.long) el.long = t1 - el.at[i];
      }
      u.prog = 1000 * (el.pts[i] + el.way[i]); u.best = u.prog; u.idle = 0; u.nudges = 0; u.seg = 0;
    }
    if (!el.done && ((sim.step + 1) % 30 === 0 || T - t1 < 10)) board(el, sim, 15);     // zuletzt sofort: Da zählt jede Runde
    if (!el.done) stars(el, sim, t1, q, T);
    // 0:00: werten. Der Stand der zwölf bleibt danach stehen.
    if (!el.done && sim.step + 1 >= T * 60) {
      el.done = 1; let win = sim.runners[0]; for (const u of sim.runners) if (u.prog > win.prog) win = u;
      board(el, sim, 0);
      sim.arrive(win, rt); sim.emit('lt_bell', W.x, W.y, 0, -1);
    }
  }

  /** Feuerwerk nach dem Sieg: Rakete Nummer i steigt nach so vielen Sekunden und platzt FIRE.up später (Bild und Ton). */
  const FIRE = { n: 30, up: 0.55 }, fireAt = (i) => 0.15 + 0.62 * i + 0.3 * fm(i * 0.618, 1);
  /** Stern Nummer n: Ort aus dem Seed, eine Handbreit über Rampe, Boden oder einer der vier Reihen. */
  function starAt(sim, n, set) {
    const g = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'star', n)), k0 = Math.floor(g.next() * 6), f = g.next(), k = SETS[set].id === 'forest' ? (k0 < 3 ? 0 : 5) : k0;     // im Pilzwald nur auf Rampe und Boden, sonst fällt das Feld daran vorbei
    if (k === 0) { const x = 1420 + 320 * f; return [x, topY(x) - 30]; }
    if (k === 5) { const x = 1400 + 420 * f; return [x, floorY(x) - 30]; }
    const y0 = 314 + 128 * (k - 1), x = 1480 + 300 * f, u = (x - 1400) / 480; return [x, y0 + 8 + 32 * (k % 2 ? 1 - u : u) - 34];
  }
  function stars(el, sim, t1, q, T) {
    for (const at of STAR.at) if (!el.star && q.u >= at && q.u - 1 / 60 < at) {
      const [x, y] = starAt(sim, 2 * q.e + (at === STAR.at[0] ? 0 : 1), q.cur); el.star = 1; el.stX = x; el.stY = y; el.stT = sim.t; el.stN++; sim.emit('lt_star', x, y, 0, 0);
    }
    if (!el.star || sim.t - el.stT < 0.5) return;
    let best = -1, bd = (R + STAR.reach) * (R + STAR.reach);
    sim.runners.forEach((u, i) => { const dx = u.pm.x - el.stX, dy = u.pm.y - el.stY, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = i; } });
    if (best < 0) return;
    const two = T - t1 < 60, u = sim.runners[best]; el.star = 0; el.stars[best]++; el.pts[best] += two ? 2 : 1; el.lapT[best] = sim.t; u.prog = 1000 * (el.pts[best] + el.way[best]);
    sim.notes.push({ kind: 'lt', what: 'star', t: sim.t, rid: u.rid, x: el.stX, y: el.stY, two: two ? 1 : 0 }); sim.emit('lt_star', el.stX, el.stY, 0, 1);
  }
  /** Tafel: Plätze alle halbe Sekunde neu ordnen, in den letzten zehn Sekunden sofort. slack: So viel (Tausendstel Runde) muss eine bei gleichem Stand weiter
   *  sein, sonst flackert die Reihenfolge, wenn zwei nebeneinander rollen. */
  function board(el, sim, slack) {
    const P = sim.runners.map((u) => u.prog), o = []; el.rk.forEach((k, i) => { o[k] = i; });
    for (let n = 0; n < N; n++) for (let j = 0; j < N - 1; j++) {
      const a = o[j], c = o[j + 1]; if (el.pts[c] > el.pts[a] || (el.pts[c] === el.pts[a] && P[c] > P[a] + slack)) { o[j] = c; o[j + 1] = a; }
    }
    o.forEach((i, k) => { if (el.rk[i] !== k) { el.rf[i] = el.rk[i]; el.rk[i] = k; el.rt[i] = sim.t; } });
    if (o[0] !== el.lead) { el.lead = o[0]; el.leadT = sim.t; sim.notes.push({ kind: 'lt', what: 'lead', t: sim.t, rid: sim.runners[o[0]].rid }); if (!el.done && sim.t > 25) sim.emit('lt_lead', 250, 100, 0, -1); }
  }

  register({
    id: 'laptimer', title: '10 MINUTE TIMER', format: 'long', xmas: 'Laptimer', noCrown: true,
    r: R, T: 16, field: null, cast: 'league24', castPick: CAST, quota: [1], stages: 1, phys: { gravity: 1600 },
    rules: { ready: 0, release: 0.4, look: 0.22, endHold: 20, lateMax: 9, lateAny: true, quietStart: 9999, slowFinal: false, slowCut: false },
    hook: 'MOST LAPS WINS', hud: 'liga', sound: 'cues', kit: 'marble-kit-v1', kitGainDb: 5,
    cam: { zmin: 1, zmax: 1 }, fx: false, gags: true, look: 'laptimer', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1920, y1: 1080 },
    sections: [{ id: 'laptimer', title: '10 MINUTE TIMER', world: 'dusk', build, rule: 'MOST LAPS WINS' }],
    menu: 'Langvideo · 10 Minute Timer, Most Laps Wins (in Arbeit)',
  });
  const focus = () => ({ x: 960, y: 540, z: 1, hold: true });

  EBS.KnockoutLaptimer = { N, R, H, W, TOP, FLOOR, WALL, WEDGE, ARCH, ON, STEP, SETS, STAR, FIRE, fireAt, setOf, minutesOf, lenOf, minute, active, isOpen, beltV, wheelA, turbo, topY, floorY, sx, lanePts, laneY, focus };
})(typeof window !== 'undefined' ? window : globalThis);
