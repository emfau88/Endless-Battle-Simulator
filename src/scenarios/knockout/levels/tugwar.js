/* Marble Knockout · Murmel-Liga, Short TUG OF WAR: CATS VS DOGS (28.12.2026).
 *
 * Schräge Draufsicht (keine Schwerkraft). Vier Katzen und vier Hunde ziehen an einem Seil, dazwischen liegt ein
 * Schlammgraben. Niemand scheidet vorher aus: Wer verliert, landet am Ende als ganzes Team im Schlamm.
 *
 * Drehbuch: E1 lenkt das führende Team ab (Laserpunkt für Katzen, Eichhörnchen für Hunde), E2 danach das andere.
 * E3 bringt dem führenden Team einen Riesen. Hängt das andere fast im Schlamm, kommt dort ein winziger Helfer (E4).
 * Wie stark jeder Zug ist, wie viele sich ablenken lassen und was der Winzling kann, kommt aus dem Seed; ob es reicht,
 * entscheidet das Seil.
 *
 * Baustein tugwar: Rechnet im Bezug des Seils: q quer, s längs (minus = Katzen, plus = Hunde), Mitte = Graben. Zustand
 * nur in einfachen Feldern (keys: Sichern, Laden, Hash). ph Phase (1 ziehen, 2 Atempause vor dem Zug des Winzlings,
 * 3 entschieden), D Weg des Seils, V Tempo, bn/bt Zug und Beginn, ek/et/eg Ereignis, Zeitpunkt, Team, dig0/dig1 wie
 * lange sich ein Team schon am Rand festkrallt. Figuren c: 0 bis 3 Katzen, 4 bis 7 Hunde (0 und 4 vorn), 8 Riese,
 * 9 Winzling; st Zustand (0 am Seil, 1 jagt der Ablenkung nach, 2 rennt zurück, 3 fliegt, 4 im Schlamm, 5 noch nicht da,
 * 6 kommt an, 7 jubelt), tt seit wann, q/s Ort, vq/vs Tempo.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Bild: levels/tugwar-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;

  const N = 8, R = 60, PI = Math.PI, BIG = 8, TINY = 9;
  /** Seil im Bild: Mitte und Neigung (Bogenmaß); die Katzen ziehen nach rechts oben, die Hunde nach links unten. */
  const AX = { cx: 500, cy: 975, a: 22 * PI / 180 };
  const CA = cos(AX.a), SA = sin(AX.a);
  const world = (q, s) => [AX.cx + q * CA - s * SA, AX.cy + q * SA + s * CA];
  /** Graben (halbe Breite), Plätze am Seil: vorderster, Abstand, quer; Riese dahinter, Winzling am Seilende; w: Dort
   *  sitzt der Winzling beider Teams von Anfang an und will mitmachen. */
  const PIT = 100, SLOT = { s0: 270, d: 90, q: 54, big: 698, tiny: 652, w: [425, 322] }, L = SLOT.s0 - PIT;
  const RAD = (c) => (c === BIG ? 108 : c === TINY ? 34 : R);
  const C = {
    go: 0.4, beat: [0.6, 0.46], fast: 14,                                       // Pfiff, Zeit je Zug am Anfang und nach fast Sekunden
    k: 232, c: 3.1, hold: 0.36, pull: 1.12, amp: 0.34, lean: 0.55,               // Seil: Kraft, Reibung; Haltekraft, Zug, Streuung je Zug; wer zurückliegt, stemmt sich dagegen
    dig: 0.5, digF: 2.8, tire: 4.5,                                             // ab hier krallen sie sich fest, wie stark, wie lange
    e1: 3.2, lure: 1.95, e2: 7.2, e3: 10.6,                                     // Zeitpunkte der Ereignisse, Dauer der Ablenkung
    alone: 1.35, gone: [0.05, 0.42],                                            // wer allein hält, gibt alles; Loslassen nacheinander
    big: 2.1, drop: 0.5, wait: [1.7, 3.1], near: 0.66, run: 1.0, hush: 0.62,     // Riese: Kraft, Fall; Winzling kommt nach, wenn so nah am Rand; Anlauf; Stille
    tiny: [3.5, 12], yank: 0.44,                                                // Kraft des Winzlings, Zeit je Zug danach
    fall: 0.15, fly: 0.44, bigLate: 0.3, cheer: 0.45,                           // Sturz nacheinander, Flug, Riese später; Jubel ab
    shake: 2.35, wipe: 2.95, end: 3.9,                                          // nach dem Sieg: Schütteln, Schlamm auf der Linse, Ende
  };
  const KEYS = ['ph', 'pt', 'D', 'V', 'bn', 'bt', 'bl', 'half', 'ek', 'et', 'eg', 'bg', 'bT', 'kg', 'kT', 'dig0', 'dig1', 'dmin', 'dmax', 'win', 'wT', 'Dw', 'sh', 'ns'];
  for (let c = 0; c < 10; c++) for (const k of ['st', 'tt', 'q', 's', 'vq', 'vs']) KEYS.push(k + c);

  const team = (el, c) => (c < 4 ? 0 : c < 8 ? 1 : c === BIG ? el.bg : el.kg);
  const sgn = (g) => (g ? 1 : -1);                                              // Katzen ziehen nach minus, Hunde nach plus
  /** Platz einer Figur am Seil (ohne Seilweg): [quer, längs]. */
  function slot(el, c) {
    if (c === BIG) return [-86 * sgn(el.bg), sgn(el.bg) * SLOT.big];
    if (c === TINY) return [26 * sgn(el.kg), sgn(el.kg) * SLOT.tiny];
    const j = c & 3; return [(j % 2 ? -1 : 1) * SLOT.q * (c < 4 ? 1 : -1), (c < 4 ? -1 : 1) * (SLOT.s0 + j * SLOT.d)];
  }
  /** Weg der Ablenkung (Laserpunkt oder Eichhörnchen) a Sekunden nach dem Auftauchen, im Feld neben dem Seil. */
  function lure(g, a) {
    const k = a / C.lure, w = a * 4.6;
    // Eichhörnchen: quer hinter dem Team vorbei, Haken schlagen und wieder zurück; Laserpunkt: kreist unruhig
    return g ? [k < 0.6 ? 620 - 1250 * k : -130 + 1150 * (k - 0.6), 470 + 34 * sin(w * 1.5) - 60 * (k < 0.2 ? 1 - 5 * k : 0)] : [-300 + 112 * sin(w) + 38 * sin(w * 2.3), -(400 + 104 * cos(w * 0.8) + 26 * sin(w * 3.1))];
  }

  function tugwar(b) {
    const el = { type: 'tugwar', bodies: [], keys: KEYS, box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } };
    for (const k of KEYS) el[k] = 0;
    Object.assign(el, { ph: 1, bn: -1, bt: -1, bl: C.beat[0], ek: 0, et: -1, eg: -1, bg: -1, bT: -1, kg: -1, kT: -1, win: -1, wT: -1, sh: -1 });
    for (let c = 0; c < 8; c++) { const [q, s] = slot(el, c); el['q' + c] = q; el['s' + c] = s; }
    el.st8 = 5; el.st9 = 5;
    el.state = () => KEYS.map((k) => el[k]);
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }
  /** Plan aus dem Seed: Kraft je Zug und Team, wer sich ablenken lässt, was der Winzling kann. */
  function plan(el, sim) {
    if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'tugwar', sim.level.id)), beats = [], ev = [];
    for (let i = 0; i < 32; i++) { const a = C.amp * (2 * rg.next() - 1), b = C.amp * (2 * rg.next() - 1); beats.push([1 + a, 1 + b], [1 - 0.6 * a, 1 - 0.6 * b]); }   // auf einen starken Zug folgt eher ein schwacher
    for (let i = 0; i < 2; i++) ev.push({ n: rg.next() < 0.55 ? 3 : 2, dt: 0.5 * (rg.next() - 0.5), off: [rg.next(), rg.next(), rg.next(), rg.next()] });
    return (el._pl = { seed: sim.seed, beats, ev, bias: 0.16 * (2 * rg.next() - 1), wait: C.wait[0] + (C.wait[1] - C.wait[0]) * rg.next(), tiny: C.tiny[0] + (C.tiny[1] - C.tiny[0]) * rg.next(), e3: 0.6 * (rg.next() - 0.5) });
  }
  const bump = (p) => { if (p <= 0 || p >= 0.62) return 0; const v = sin(PI * p / 0.62); return v * v; };
  /** Zug 0…1 eines Teams gerade jetzt: Die Teams ziehen abwechselnd, Katzen auf den Schlag, Hunde dazwischen. */
  function heave(el, g, t) {
    if (el.bt < 0 || el.ph !== 1) return 0;
    const p = (t - el.bt) / el.bl; return g ? bump(p - 0.5 < 0 ? p + 0.5 : p - 0.5) : bump(p);
  }
  const lead = (el) => (el.D > 0 ? 1 : 0);

  function tick(el, sim, h) {
    const t = sim.t, pl = plan(el, sim), say = (what, o) => sim.notes.push({ kind: 'tug', what, t, rid: -1, ...o });
    if (el.ph === 3) { after(el, sim, h, say); place(el, sim); return; }
    // Takt der Züge
    if (el.ph === 1) {
      if (el.bt < 0 ? t >= C.go : t >= el.bt + el.bl) {
        const first = el.bt < 0; el.bt = first ? t : el.bt + el.bl; el.bn++; el.half = 0;
        el.bl = el.kT >= 0 && el.st9 === 0 ? C.yank : C.beat[0] + (C.beat[1] - C.beat[0]) * Math.min(1, t / C.fast);
        if (first) { say('go'); sim.emit('kit_whistle', AX.cx, AX.cy, 0, -1); }
        say('beat', { g: 0, n: el.bn }); sim.emit('kit_heave', AX.cx, AX.cy, 0, 0);
      } else if (el.bt >= 0 && !el.half && t >= el.bt + el.bl / 2) { el.half = 1; say('beat', { g: 1, n: el.bn }); sim.emit('kit_heave', AX.cx, AX.cy, 0, 1); }
    }
    events(el, sim, t, pl, say);
    // Kräfte: Halten plus Zug, je Figur am Seil
    const F = [0, 0], held = [0, 0], q = pl.beats[Math.max(0, el.bn) % 64];
    for (let c = 0; c < 10; c++) if (el['st' + c] === 0 && c !== TINY && c !== BIG) held[team(el, c)]++;
    for (let g = 0; g < 2; g++) {
      const p = heave(el, g, t), e = C.hold + C.pull * p, m = held[g] + (el.st8 === 0 && el.bg === g ? C.big : 0), few = held[g] < 3 ? C.alone : 1;
      F[g] = m * few * e * q[g] * (1 + (g ? pl.bias : -pl.bias));
      if (el.st9 === 0 && el.kg === g) F[g] += pl.tiny * (0.2 + 1.5 * p);
      // am Rand krallen sie sich fest, bis die Kraft nachlässt
      const x = -sgn(g) * el.D / L, near = Math.max(0, Math.min(1, (x - C.dig) / (1 - C.dig)));
      if (near > 0) el['dig' + g] += h; else el['dig' + g] = Math.max(0, el['dig' + g] - 0.8 * h);
      if (!(el.st9 === 0 && el.kg !== g)) F[g] *= 1 + C.lean * Math.max(0, x) + C.digF * near * Math.max(0, 1 - el['dig' + g] / C.tire);   // gegen den Winzling hilft kein Festkrallen
    }
    if (el.ph === 2) el.V -= 9 * el.V * h; else if (el.bt >= 0) el.V += (C.k * (F[1] - F[0]) - C.c * el.V) * h;
    el.D += el.V * h; el.dmin = Math.min(el.dmin, el.D); el.dmax = Math.max(el.dmax, el.D);
    if (el.D >= L || el.D <= -L) { decide(el, sim, t, say); place(el, sim); return; }
    move(el, sim, h);
    place(el, sim);
  }

  function events(el, sim, t, pl, say) {
    // E1 und E2: Ablenkung, erst für die Führenden, dann für die anderen
    for (const i of [0, 1]) if (el.ek === i && t >= (i ? C.e2 : C.e1) + pl.ev[i].dt) {
      const g = i ? 1 - el.eg : lead(el), pool = [1, 2, 3, 0].slice(0, 4).sort((a, b) => pl.ev[i].off[a] - pl.ev[i].off[b]).filter((j) => j > 0);
      el.ek = i + 1; el.et = t; el.eg = g;
      pool.slice(0, pl.ev[i].n).forEach((j, n) => { const c = g * 4 + j; el['st' + c] = 1; el['tt' + c] = t + C.gone[0] + C.gone[1] * n / 2 + 0.12; });
      const [q, s] = lure(g, 0), [x, y] = world(q, s); say('lure', { g, x, y }); sim.emit(g ? 'kit_chitter' : 'kit_laser', x, y, 0, -1);
    }
    if (el.et >= 0 && t >= el.et + C.lure) {
      for (let c = el.eg * 4; c < el.eg * 4 + 4; c++) if (el['st' + c] === 1) { el['st' + c] = 2; el['tt' + c] = t; }
      say('back', { g: el.eg }); el.et = -1;
    }
    // E3: Riese für das führende Team
    if (el.ek === 2 && el.et < 0 && t >= C.e3 + pl.e3) { el.ek = 3; el.bg = lead(el); el.bT = t; el.st8 = 6; el.tt8 = t; const [q, s] = slot(el, BIG); el.q8 = q; el.s8 = s + el.D; say('big', { g: el.bg }); sim.emit('kit_whoosh', AX.cx, AX.cy, 0, -1); }
    if (el.st8 === 6 && t >= el.bT + C.drop) { el.st8 = 0; el.tt8 = t; const [x, y] = world(el.q8, el.s8); say('stomp', { g: el.bg, x, y }); sim.emit('kit_thud', x, y, 1, -1); sim.emit(el.bg ? 'kit_bigwoof' : 'kit_bigmeow', x, y, 0, -1); }
    // E4: Winzling für die anderen, sobald sie am Rand hängen
    if (el.ek === 3 && el.st8 === 0) {
      const g = 1 - el.bg, x = -sgn(g) * el.D / L;
      if ((t >= el.bT + pl.wait && x > C.near) || (x > 0.86 && t >= el.bT + 1.1)) { el.ek = 4; el.kg = g; el.kT = t; el.st9 = 6; el.tt9 = t; el.q9 = sgn(g) * SLOT.w[0]; el.s9 = sgn(g) * SLOT.w[1]; say('tiny', { g }); sim.emit(g ? 'kit_yip' : 'kit_mew', ...world(el.q9, el.s9), 0, -1); }
    }
    if (el.st9 === 6 && t >= el.kT + C.run) { el.st9 = 0; el.tt9 = t; el.ph = 2; el.pt = t; say('grip', { g: el.kg }); sim.emit('kit_pickup', ...world(el.q9, el.s9), 0, -1); }
    if (el.ph === 2 && t >= el.pt + C.hush) { el.ph = 1; el.pt = t; el.bt = t - (el.kg ? C.yank / 2 : 0); el.half = el.kg ? 1 : 0; el.bl = C.yank; el.bn++; el.V = 0; say('yank', { g: el.kg, power: pl.tiny }); sim.emit('kit_rocket', ...world(el.q9, el.s9), 0, -1); }
  }

  /** Figuren, die nicht am Seil sind: der Ablenkung nach, zurück ans Seil, Winzling im Anlauf. */
  function move(el, sim, h) {
    const t = sim.t;
    for (let c = 0; c < 10; c++) {
      const st = el['st' + c], [q0, s0] = c === BIG && el.bg < 0 || c === TINY && el.kg < 0 ? [0, 0] : slot(el, c), s1 = s0 + el.D;
      if (st === 0) { el['q' + c] = q0; el['s' + c] = s1; el['vq' + c] = 0; el['vs' + c] = el.V; continue; }
      if (st === 5) continue;
      if (c === BIG) { el.s8 = s1; continue; }
      if (st === 1 && t < el['tt' + c]) { el['q' + c] = q0; el['s' + c] = s1; continue; }
      let tq = q0, ts = s1, v = 620, k = 9;
      if (st === 1) { const j = c & 3, [lq, ls] = lure(el.eg, Math.max(0, t - el.et - (el.eg ? 0.17 * j : 0.05 * j))); tq = lq + 84 * sin(j * 2.1 + 0.5); ts = ls + (el.eg ? 62 * (j - 2) : 84 * cos(j * 2.1 + 0.5)); v = 640; k = 7; }
      if (c === TINY) { v = 9999; const a = (t - el.kT) / C.run, e = a < 1 ? a * (2 - a) : 1; el.q9 = q0 + (sgn(el.kg) * SLOT.w[0] - q0) * (1 - e); el.s9 = s1 + (sgn(el.kg) * SLOT.w[1] - s1) * (1 - e); continue; }
      const dq = tq - el['q' + c], ds = ts - el['s' + c], d = Math.sqrt(dq * dq + ds * ds) || 1, sp = Math.min(v, d * k);
      el['vq' + c] += (dq / d * sp - el['vq' + c]) * Math.min(1, 14 * h); el['vs' + c] += (ds / d * sp - el['vs' + c]) * Math.min(1, 14 * h);
      el['q' + c] += el['vq' + c] * h; el['s' + c] += el['vs' + c] * h;
      if (st === 2 && d < 16) { el['st' + c] = 0; el['tt' + c] = t; }
    }
  }

  /** Das Seil ist über der Kante: Das ganze Team fliegt nacheinander in den Schlamm. */
  function decide(el, sim, t, say) {
    const g = el.D > 0 ? 1 : 0, lose = 1 - g;                                   // Weg nach plus = Hunde haben gezogen
    el.ph = 3; el.pt = t; el.win = g; el.wT = t; el.Dw = el.D;
    for (let c = 0; c < 10; c++) {
      if (el['st' + c] === 5) continue;
      if (team(el, c) === lose) { const j = c < 8 ? c & 3 : 4; el['st' + c] = 3; el['tt' + c] = t + j * C.fall + (c === BIG ? C.bigLate : 0); }
      else { el['st' + c] = 7; el['tt' + c] = t; }
    }
    if (el.et >= 0) el.et = -1;
    say('win', { g, tiny: el.kg === g, margin: el.kg === g ? (g ? -el.dmin : el.dmax) : 0 });
    const u = sim.runners.filter((r) => Math.floor(r.rid / 4) === g)[0]; sim.arrive(u, sim.world.t);
  }
  /** Platz im Schlamm: vorn die Ersten, der Riese in der Mitte. */
  const mudAt = (el, c) => (c === BIG ? [40, -4] : c === TINY ? [440, 10] : [[206, 20], [-128, -22], [336, -22], [-244, 24]][c & 3]);
  function after(el, sim, h, say) {
    const t = sim.t, a = t - el.wT, lose = 1 - el.win;
    el.V = sgn(el.win) * 520 * Math.max(0, 1 - a / 0.55); el.D += el.V * h; el.dmin = Math.min(el.dmin, el.D); el.dmax = Math.max(el.dmax, el.D);
    for (let c = 0; c < 10; c++) {
      if (el['st' + c] !== 3) continue;
      if (t < el['tt' + c]) { el['s' + c] = slot(el, c)[1] + el.D; continue; }
      if (t < el['tt' + c] + C.fly) continue;
      const [q, s] = mudAt(el, c), [x, y] = world(q, s); el['st' + c] = 4; el['q' + c] = q; el['s' + c] = s; el['tt' + c] = t;
      say('splash', { c, k: el.ns, x, y, big: c === BIG }); sim.emit('kit_plop', x, y, 0, c === BIG ? 0 : 1 + Math.min(4, el.ns)); if (c === BIG) sim.emit('kit_thud', x, y, 1, -1); el.ns++;
      if (c < 8) for (const u of sim.runners) if (u.rid === ridOf(sim, c)) { u.pm.x = x; u.pm.y = y; u.out = true; sim.markOut(u, 'mud'); u.pm.active = false; }
    }
    if (el.sh < 0 && a >= C.shake) { el.sh = t; const c = el.st8 === 4 ? BIG : lose * 4, [x, y] = world(el['q' + c], el['s' + c]); say('shake', { c, x, y }); sim.emit('kit_shake', x, y, 0, -1); }
    if (a >= C.wipe && a - h < C.wipe) sim.emit('kit_plop', AX.cx, AX.cy, 0, 0);
  }

  /** Welche Murmel spielt Figur c? Reihenfolge je Team aus der Aufstellung (Seed). */
  function ridOf(sim, c) { const g = c < 4 ? 0 : 1, l = sim.runners.filter((u) => Math.floor(u.rid / 4) === g); return l[c & 3].rid; }
  /** Körper der Welt mitführen (nur für Rang und Meldungen, ohne Stöße). */
  function place(el, sim) {
    for (let c = 0; c < 8; c++) {
      const rid = ridOf(sim, c), u = sim.runners.find((r) => r.rid === rid); if (u.out) continue;
      const [x, y] = world(el['q' + c], el['s' + c]); u.pm.collide = false; u.pm.x = x; u.pm.y = y; u.pm.vx = 0; u.pm.vy = 0; u.prog = 1; u.best = 1; u.idle = 0;
    }
  }

  function build(b) {
    const el = tugwar(b);
    b.start = { x: AX.cx, y: AX.cy, dir: 0, slots: Array.from({ length: N }, (_, c) => world(...slot(el, c))), gate: { x: AX.cx, y: AX.cy, setOpen() {} } };
    return { path: [[AX.cx, 200], [AX.cx, 1600]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  register({
    id: 'tugwar', title: 'TUG OF WAR', format: 'short', xmas: 'Tugwar', ownMarbles: true, noCrown: true,
    r: R, T: 20, field: null, cast: 'league24', castPick: ['RUBY', 'EMBER', 'SUNNY', 'ROSIE', 'COBALT', 'AQUA', 'MINT', 'FERN'], quota: [1], stages: 1, phys: { gravity: 0, reach: 56 },
    rules: { ready: 0, release: 0.5, look: 0.22, endHold: C.end, lateMax: 4, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'CATS VS DOGS', hud: 'liga', show: { win: 'WIN!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, fx: true, gags: true, look: 'mudfield', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'tugwar', title: 'TUG OF WAR', world: 'bakery', build, rule: 'LAST TEAM STANDING' }],
    menu: 'Arena · Tug of War, Cats vs Dogs (Short, in Arbeit)',
  });
  const focus = () => ({ x: 540, y: 960, z: 1, hold: true });

  EBS.KnockoutTugwar = { N, R, AX, PIT, SLOT, L, C, BIG, TINY, RAD, world, slot, team, sgn, lure, heave, mudAt, ridOf, focus };
})(typeof window !== 'undefined' ? window : globalThis);
