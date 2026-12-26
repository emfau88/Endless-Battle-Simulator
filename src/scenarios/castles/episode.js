/*
 * Cats vs Dogs: Whose Castle Survives? · Ablauf des Langvideos und Bildregie.
 *
 * Teile: Auftakt (drei Blicke auf die größten Unglücke, die beiden Könige, Aufruf zum Mitraten, Countdown), Krieg durch vier Jahreszeiten,
 * Belagerung ohne Reparaturen, Siegerjubel mit Schlussbild. Die Blicke stammen aus demselben Krieg: eigene Läufe mit gleichem Seed.
 * Das Bild liest den Zustand nur; direct(sim) folgt allein aus Zustand und Zeit.
 */
(function () {
'use strict';
const C = EBS.Castles, { DT } = EBS, { fnv1a, clamp } = EBS.util, { TEAMS, CX, POP } = C;
const SHOT = 1.8, FACE = 1.65, PICK = 2.1, TICK = 0.7, INTRO = 3 * SHOT + 2 * FACE + PICK, PARTY = 12, END = 21, CHAPTERS = ['intro', 'war', 'finale'];
/** Blicke im Auftakt: Ereignis, Sekunde darin, Kamera. */
const TEASE = [['kitten', 7.05, 'swat'], ['puppy', 4.0, 'puppy'], ['dragon', 4.35, 'drake']];

// ---------------------------------------------------------------- Kameras: s = Seite, q = Fortschritt der Einstellung (sehr langsames Heranrücken)
const cam = (eye, at, fov, shift = 0) => ({ eye, at, fov, shift, close: true });
const CAMS = {
  main: () => ({ eye: [0, 11.4, 40], at: [0, 5.7, 0], fov: 32, shift: 0 }),
  half: (s, q) => cam([s * (CX - 2.6 - q * 0.5), 8.4, 27.5 - q * 0.8], [s * (CX - 0.2), 5.3, 0], 35, 0.06),
  top: (s, q) => cam([s * (CX - 5.4 + q * 0.5), 9.6, 20.5 - q * 0.8], [s * (CX - 0.2), 7.0, -0.5], 36),
  look: (s, q) => cam([s * (5.3 + q * 0.2), 3.5, 18.6 - q * 0.6], [s * 6.5, 2.75, 9.3], 27),
  face: (s, q) => cam([s * (3.5 + q * 0.2), 3.3, 18.4 - q * 0.6], [s * 4.75, 2.3, 9.3], 28),
  crew: (s, q) => cam([s * (CX + 2.6 - q * 0.7), 3.6, 19.0 - q * 0.6], [s * (CX - 0.4), 2.7, 4], 35),
  gun: (s, q) => cam([s * (10.8 - q * 0.4), 6.2, 18.0], [-s * 3.4, 4.0, 0], 43, 0.03),
  gary: (s, q) => cam([1.5, 3.3, 16.4 - q * 0.6], [0.35, 1.45, 7.2], 28),
  goat: (s, q) => cam([s * (CX + 0.6 + q * 0.4), 5.4, 23.0 - q * 0.8], [s * (CX + 3.4), 3.9, 0.8], 44, 0.09),
  mole: (s, q) => cam([s * (CX - 8.4 + q * 0.4), 5.2, 20.6 - q * 0.8], [s * (CX - 3.2), 3.9, 1], 41, 0.09),
  storm: (s, q) => cam([0, 7.2, 35.5 - q * 0.8], [0, 7.0, 0], 38),
  gift: (s, q) => cam([s * (CX - 5.4 + q * 0.4), 5.4, 25.0 - q * 0.8], [s * (CX - 0.4), 4.0, 2], 39, 0.09),
  storks: (s, q) => cam([s * (CX - 5.0), 7.0, 24.0 - q * 0.8], [s * (CX - 0.2), 7.2, 0], 41, 0.06),
  beavers: (s, q) => cam([s * (CX - 4.4), 4.2, 23.2 - q * 0.8], [s * (CX - 0.2), 3.6, 3], 39, 0.09),
  kitty: (s, q) => cam([s * (CX - 7.4 + q * 0.4), 7.8, 27.0 - q * 0.8], [s * (CX + 0.4), 7.6, -3], 44),
  swat: (s, q) => cam([s * (CX - 4.6 + q * 0.4), 6.6, 21.5 - q * 0.8], [s * (CX + 0.9), 8.3, -3], 45, 0.03),
  brave: (s, q) => cam([s * (CX - 6.2 + q * 0.3), 3.4, 26.0 - q * 0.6], [s * (CX + 0.4), 5.4, 0], 51),
  puppy: (s, q) => cam([s * (CX - 7.6 + q * 0.4), 4.8, 27.0 - q * 0.8], [s * (CX - 0.4), 4.9, 2], 38),
  fetch: (s, q) => cam([s * (CX - 11.0 + q * 0.3), 3.8, 25.0 - q * 0.6], [s * (CX - 3.0), 4.2, 5], 41),
  snow: (s, q) => cam([0, 14.5, 37.0 - q * 0.8], [0, 4.6, -4], 37),
  drake: (s, q) => cam([s * (5.0 + q * 0.6), 7.4, 28.5 - q * 0.8], [s * 12.4, 7.9, 0], 44),
  keep: (s) => cam([s * (CX - 1.6), 6.6, 23.5], [s * (CX - 0.2), 4.9, -1], 44, 0.02),
  fall: (s, q) => cam([s * (CX - 4.4), 6.4, 24.0 - q], [s * (CX - 0.4), 3.0, 1], 36),
  champ: (s, q) => cam([s * (CX - 8.4), 4.2, 23.4 - q * 0.8], [s * (CX - 2.6), 5.0, 3], 41, -0.12),
  end: (s) => cam([s * (CX - 7.3), 7.8, 28.5], [s * (CX - 7.3), 5.3, 0], 35, -0.15),
};
/** Schnitte je Ereignis: [von, bis, Kamera, Seite]; ohne Seite die betroffene Burg, 'f' = erste, 'g' = zweite Burg des Drachen. */
const CUTS = {
  goat: [[1.5, 9.6, 'goat']], mole: [[0.9, 6.8, 'mole']], storm: [[1.7, 6.0, 'storm', 1], [6.0, 8.0, 'gary', 1], [8.0, 11, 'storm', 1]], box: [[3.4, 11.4, 'gift']], bone: [[3.4, 11.4, 'gift']], storks: [[2.0, 6.6, 'storks']], beavers: [[2.2, 6.8, 'beavers']],
  puppy: [[1.3, 8.1, 'puppy'], [8.1, 12.3, 'fetch']], kitten: [[1.0, 6.2, 'kitty'], [6.2, 8.9, 'swat'], [8.9, 12.0, 'brave']], snow: [[1.0, 6.8, 'snow', 1]], dragon: [[1.5, 7.1, 'drake', 'f'], [7.1, 11.3, 'drake', 'g'], [11.6, 15, 'gary', 1]],
};
/** Ruhige Nahaufnahmen zwischen den Ereignissen: [von, bis, Kamera, Seite]; ein laufendes Ereignis geht immer vor. */
const ROLL = [[3.4, 7, 'gun', -1], [7, 10.6, 'gun', 1], [12.6, 16, 'crew', -1], [31, 35, 'crew', 1], [38, 42, 'look', -1], [57, 61, 'half', -1], [64, 67.6, 'gary', 1], [69, 72.4, 'look', 1], [88, 92, 'crew', 1], [95, 99, 'gun', -1], [119, 122.6, 'half', -1], [124.6, 128.2, 'look', 1], [144, 148, 'gun', 1], [150, 153.6, 'crew', -1], [171, 175, 'half', 1], [177, 180.3, 'look', -1], [196, 200, 'gun', -1], [202.6, 206.4, 'gary', 1], [224, 228, 'crew', -1], [231, 235, 'top', -1], [237.6, 241.2, 'look', 1], [258, 262, 'half', 1], [265, 269, 'gun', 1], [271.4, 275.2, 'crew', 1], [287, 291, 'half', -1], [293, 297, 'half', 1], [299.6, 303, 'gary', 1], [304, 307.4, 'look', -1], [325, 329, 'top', -1], [331, 335, 'top', 1], [338, 342, 'gun', -1]];
/** Belagerung, gezählt ab ihrem Beginn; w = Burg mit der niedrigeren Fahne. */
const SIEGE = [[5, 8.6, 'gun', -1], [8.6, 12.2, 'gun', 1], [16, 20, 'top', 'w'], [25, 28.6, 'gun', 1], [28.6, 32.2, 'gun', -1], [36, 40, 'top', 'w'], [45, 49, 'half', 'w'], [54, 58, 'top', 'w']];
/** Ab dieser Fahnenhöhe zeigt das geteilte Bild beide Bergfriede zugleich. */
const NARROW = 4;

class CastlesSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    this.seed = seed >>> 0; this.cfg = params; this.world = world; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = []; this.phase = 'run';
    this.war = new C.War(this.seed, { rubble: true }); this.part = 'intro'; this.u = 0; this.shot = -1; this.toast = null; this.narrowAt = 0;
    const c = params.chapter; this.tease = c === 'all' || c === 'intro' ? TEASE.map(([kind, at]) => this._until(kind, at)) : [];
    if (c === 'all' || c === 'intro') { this._chapter('Pick Your Side'); this._shot(0); } else { this._begin(); if (c === 'finale') { this._listen(this.war, false); while (this.war.phase === 'war') this.war.step(DT); this._listen(this.war, true); this._chapter('No More Repairs'); } }
  }
  /** Eigener Krieg mit demselben Seed bis zur Sekunde at des Ereignisses kind. */
  _until(kind, at) { const r = new C.War(this.seed, { rubble: true }); let e = null; while (r.phase === 'war' && !(e = r.active.find((x) => x.kind === kind))) r.step(DT); while (e && r.t < e.t0 + at) r.step(DT); return r; }
  _chapter(title) { this.chapterLog.push({ t: this.t, title }); }
  emit(type, d = {}) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: clamp(960 + (d.x || 0) * 44, 0, 1920), y: clamp(800 - (d.y || 0) * 46, 0, 1080), p: d.p === undefined ? 1 : d.p, c: d.c !== undefined ? d.c : d.team === undefined ? -1 : d.team }; this.eventSeq++; }
  _listen(r, on) { Object.defineProperty(r, 'emit', { value: on ? (type, d) => this._hear(type, d) : () => {}, configurable: true }); }
  _hear(type, d) {
    const r = this.war, live = this.part !== 'intro'; if (type === 'event') { if (live) this.emit('news', d); return; }
    if (type === 'lead') { if (live && r.phase === 'war' && r.t - (this.leadSaid || -99) > 9 && !r.active.length) { this.leadSaid = r.t; this.toast = { team: d.team, t: r.t }; this.emit('lead', d); } return; }
    if (type === 'pick') { this.emit('grab', d); return; } if (type === 'place') { this.emit(type, { ...d, c: Math.round(d.p * 11), p: 1 }); return; } this.emit(type, d);
  }
  _shot(k) { this.shot = k; if (k < 3) { this._listen(this.tease[k], true); this.emit('cut'); } }
  _begin() { this.part = 'war'; this.u = 0; this._listen(this.war, true); this.emit('go'); this._chapter('The War Begins'); }
  stepOnce() {
    if (this.phase === 'end') return; this.step++; this.t = this.step * this.dt; this.u += this.dt; const u = this.u, hit = (x) => u >= x - 1e-9 && u - this.dt < x - 1e-9, r = this.war;
    if (this.part === 'intro') {
      const k = Math.min(3, Math.floor(u / SHOT + 1e-9)); if (k !== this.shot) this._shot(k); if (k < 3) this.tease[k].step(this.dt);
      for (const i of [0, 1]) if (hit(3 * SHOT + i * FACE + 0.12)) this.emit('hero', { team: i, x: TEAMS[i].side * 8 }); if (hit(3 * SHOT + 2 * FACE + 0.1)) this.emit('pick'); for (let i = 0; i < 3; i++) if (hit(3 * SHOT + 2 * FACE + i * TICK)) this.emit('tick', { p: 1 });
      if (u >= INTRO - 1e-9) { if (this.cfg.chapter === 'intro') this.phase = 'end'; else this._begin(); } return;
    }
    const before = r.log.length, n0 = r.upcoming(), was = r.phase; r.step(this.dt); if (n0 && !n0.help) { const n1 = r.upcoming(); for (const x of [3, 2, 1]) if (n1 && n0.in > x && n1.in <= x) this.emit('warn', { p: 1 }); } if (r.log.length > before) { const e = r.log[r.log.length - 1], n = NEWS[e.kind]; if (n) this._chapter(n.chapter); }
    if (was === 'war' && r.phase === 'siege') this._chapter('No More Repairs'); if (r.phase === 'siege' && !this.narrowAt && Math.min(...r.teams.map((q) => q.flag.level)) <= NARROW) { this.narrowAt = r.t; this.emit('narrow'); }
    if (r.phase === 'won') { const a = r.t - r.wonAt; if (was !== 'won') this._chapter('The Winner'); if (a >= 1.7 && a - this.dt < 1.7) this.emit('victory', { x: TEAMS[r.winner].side * CX, y: 8 }); for (const x of [2.0, 4.4, 7.0, 9.6]) if (a >= x && a - this.dt < x) this.emit('cheer', { x: TEAMS[r.winner].side * CX, y: 8 }); for (let i = 0; i < 12; i++) { const x = 0.55 + i * 0.95; if (a >= x && a - this.dt < x) this.emit('boom', { x: TEAMS[r.winner].side * 9 + (i % 3 - 1) * 8, y: 9, p: 0.7 }); } if (a >= PARTY + END - 1e-9) this.phase = 'end'; }
  }
  /** Krieg, der gerade zu sehen ist. */
  get view() { return this.part === 'intro' && this.shot >= 0 && this.shot < 3 ? this.tease[this.shot] : this.war; }
  snapshot() { const r = this.war, q = r.teams; return { t: this.t, step: this.step, part: this.part, warTime: r.t, stones: q.map((x) => x.count), lost: q.map((x) => x.lost), share: q.map((x) => r.share(x)), flags: q.map((x) => x.flag.level), leads: r.leads, winner: r.winner, phase: this.phase, summary: this.part === 'intro' ? 'Auftakt' : r.phase === 'won' ? `Sieg: ${TEAMS[r.winner].name}` : `${r.phase === 'siege' ? 'Belagerung' : 'Krieg'} · ${Math.floor(r.t)} s · ${q.map((x) => r.share(x) + ' %').join(' : ')}` }; }
  checkInvariants() { const errors = this.view.check(); return { ok: errors.length === 0, errors: errors.slice(0, 8) }; }
  stateHash() { return fnv1a([C.VERSION, this.step, this.part, this.shot, this.eventSeq, this.view.digest(), this.war.digest()].join('|')).toString(16).padStart(8, '0'); }
  setParam(k, v) { this.cfg[k] = v; }
  destroy() { this.tease = []; }
}
const NEWS = {
  goat: { title: 'GIANT GOAT!', sub: 'IT HAS EXACTLY ONE IDEA: HEADBUTT', chapter: 'Giant Goat' }, mole: { title: 'GIANT MOLE!', sub: 'IT DUG STRAIGHT UP. WRONG PLACE.', chapter: 'Giant Mole' }, storm: { title: 'THUNDERSTORM!', sub: 'THE TALLEST STONE GETS IT FIRST', chapter: 'Thunderstorm' },
  box: { title: 'A FREE BOX!', sub: 'NO CAT CAN SAY NO TO A BOX', chapter: 'The Free Box' }, storks: { title: 'STORK DELIVERY!', sub: 'FREE STONES FOR THE CATS', chapter: 'Stork Delivery' }, bone: { title: 'A GIANT BONE!', sub: 'NO DOG CAN SAY NO TO A BONE', chapter: 'The Giant Bone' },
  beavers: { title: 'BEAVER BUILDERS!', sub: 'FREE STONES FOR THE DOGS', chapter: 'Beaver Builders' }, puppy: { title: 'GIANT PUPPY!', sub: 'IT JUST WANTS TO SAY HELLO', chapter: 'Giant Puppy' }, kitten: { title: 'GIANT KITTEN!', sub: 'IT KNOCKS THINGS OVER. ON PURPOSE.', chapter: 'Giant Kitten' },
  snow: { title: 'AVALANCHE!', sub: 'ONE GIANT SNOWBALL FOR EACH CASTLE', chapter: 'Avalanche' }, dragon: { title: 'DRAGON!', sub: 'IT BURNS BOTH SIDES. VERY FAIR.', chapter: 'The Dragon' },
};
/** Zweite Meldung im Ereignis: [von, bis, Titel, Unterzeile, Farbe (0/1 Team, -1 Feuer)]. */
const TWIST = {
  box: [POP + 0.15, POP + 3.0, 'IT WAS A TRAP!', 'THE DOGS WERE HIDING INSIDE', 1], bone: [POP + 0.15, POP + 3.0, 'IT WAS A TRAP!', 'THE CATS LEARN VERY QUICKLY', 0],
  puppy: [8.7, 11.4, 'CHONK HAS A PLAN!', 'GO FETCH! PLEASE!', 0], kitten: [9.1, 11.8, 'PIP TO THE RESCUE!', 'SMALLEST DOG, LOUDEST BARK', 1], dragon: [12.5, 14.9, 'GARY LIKES THE DRAGON', 'GRILLED CHEESE!', 2],
};
/**
 * Bildregie: { cams: [Kamera] oder [links, rechts] im engen Finale, name }. Nur aus Zustand und Zeit, damit Sprünge dasselbe Bild zeigen.
 */
function direct(sim) {
  const r = sim.view, near = sim.cfg.closeups !== false, one = (name, s, q) => ({ name, side: s, cams: [CAMS[name](s, clamp(q, 0, 1))] }), wide = { name: 'main', side: 0, cams: [CAMS.main()] }, side = (e, w) => (w === 'f' ? TEAMS[e.first].side : w === 'g' ? -TEAMS[e.first].side : w !== undefined ? w : e.team < 0 ? 1 : TEAMS[e.team].side);
  if (sim.part === 'intro') { const u = sim.u; if (sim.shot < 3) { const k = sim.shot, e = r.active.find((x) => x.kind === TEASE[k][0]); return one(TEASE[k][2], e ? side(e, TEASE[k][0] === 'dragon' ? 'f' : undefined) : 1, (u - k * SHOT) / SHOT); } const v = Math.max(0, u - 3 * SHOT); if (v < 2 * FACE) { const i = v < FACE ? 0 : 1; return one('face', TEAMS[i].side, (v - i * FACE) / FACE); } return wide; }
  if (r.phase === 'won') { const a = r.t - r.wonAt, s = TEAMS[r.winner].side; if (a >= PARTY) return one('end', s, 0); if (!near) return wide; return a < 1.9 ? one('fall', -s, a / 2) : a >= 4.8 && a < 8.8 ? one('champ', s, (a - 4.8) / 4) : wide; }
  if (!near) return wide; if (sim.narrowAt && r.phase === 'siege') return { name: 'split', side: 0, cams: [CAMS.keep(-1), CAMS.keep(1)] };
  for (const e of r.active) { const a = r.t - e.t0, c = (CUTS[e.kind] || []).find(([x, y]) => a >= x && a < y); if (c) return one(c[2], side(e, c[3]), (a - c[0]) / (c[1] - c[0])); } if (r.active.length) return wide;
  const siege = r.phase === 'siege', now = siege ? r.t - r.siegeAt : r.t, b = (siege ? SIEGE : ROLL).find(([x, y]) => now >= x && now < y); if (!b) return wide; const low = r.teams[0].flag.level <= r.teams[1].flag.level ? -1 : 1; return one(b[2], b[3] === 'w' ? low : b[3], (now - b[0]) / (b[1] - b[0]));
}
Object.assign(C, { VERSION: 'castles-1', Simulation: CastlesSimulation, direct, NEWS, TWIST, CHAPTERS, CAMS, CUTS, ROLL, SHOT, FACE, PICK, TICK, INTRO, PARTY, END, TEASE, NARROW });
})();
