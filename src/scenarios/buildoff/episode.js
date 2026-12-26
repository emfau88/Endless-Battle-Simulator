/*
 * Beach vs Desert · Ablauf des Langvideos und Bildregie.
 *
 * Teile: Auftakt (drei Blicke auf die größten Unglücke, die beiden Anführer, Aufruf zum Mitraten, Countdown), Rennen, Siegerjubel mit
 * Schlussbild. Die Blicke stammen aus demselben Lauf: eigene Rennen mit gleichem Seed, bis kurz vor das Ereignis vorgerechnet.
 * Das Bild liest den Zustand nur; camera(sim) und dayAt(t) folgen allein aus Zustand und Zeit.
 */
(function () {
'use strict';
const B = EBS.BuildOff, { DT } = EBS, { fnv1a, clamp } = EBS.util, { TEAMS, CX, N, H, TOTAL, smooth, mix } = B;
const SHOT = 1.8, FACE = 1.65, PICK = 2.1, TICK = 0.7, INTRO = 3 * SHOT + 2 * FACE + PICK, PARTY = 12, END = 21, CHAPTERS = ['intro', 'race', 'finale'];
/** Blicke im Auftakt: Ereignis, Sekunde darin, Kamera. */
const TEASE = [['worm', 3.52, 'maw'], ['megawave', 1.45, 'tide'], ['meteors', 3.75, 'sky']];
const DAY = [[0, 0], [85, 0.24], [178, 0.44], [246, 0.62], [292, 0.75], [328, 0.86], [360, 0.95], [384, 1]];
const dayAt = (t) => { if (t <= 0) return 0; for (let i = 1; i < DAY.length; i++) if (t <= DAY[i][0]) return mix(DAY[i - 1][1], DAY[i][1], (t - DAY[i - 1][0]) / (DAY[i][0] - DAY[i - 1][0])); return 1; };

// ---------------------------------------------------------------- Kameras: s = Seite, q = Fortschritt der Einstellung (sehr langsames Heranrücken)
const cam = (eye, at, fov, shift = 0) => ({ eye, at, fov, shift, close: true });
const CAMS = {
  main: () => ({ eye: [0, 13.4, 34.5], at: [0, 3.0, 0.4], fov: 32.5, shift: 0.17 }),
  half: (s, q) => cam([s * (CX - 3.2 - q * 0.5), 9.6, 25.5 - q * 0.8], [s * (CX - 0.1), 2.9, 0.6], 33, 0.08),
  peak: (s, q) => cam([s * (CX - 4.4 + q * 0.4), 8.8, 15.4 - q * 0.6], [s * (CX - 0.1), 5.4, 0.3], 34, 0.04),
  tide: (s, q) => cam([s * (3.5 - q * 0.4), 2.2, 17.6 - q * 0.5], [s * (CX + 0.8), 5.0, -3], 46),
  maw: (s, q) => cam([s * (CX - 4.2 + q * 0.4), 2.7, 17.2 - q * 0.8], [s * (CX + 0.4), 4.9, 0], 39),
  sky: (s, q) => cam([0, 5.2, 27.5 - q * 0.8], [0, 5.5, 0], 41.5, 0.02),
  brave: (s, q) => cam([s * (CX - 2.2 + q * 0.3), 3.9, 22.4 - q * 0.8], [s * (CX + 3.2), 1.9, 4], 34, 0.02),
  sorry: (s, q) => cam([s * (CX - 5.4 + q * 0.3), 3.1, 21.6 - q * 0.8], [s * (CX - 2.0), 3.0, 4], 34, 0.10),
  side: (s, q) => cam([s * (CX + 5.5 - q * 1.2), 4.6, 19.5 - q], [s * (CX - 0.2), 3.3, 0], 38, 0.05),
  wave: (s, q) => cam([s * (CX + 4.4 - q * 0.8), 3.6, 18.6 - q * 0.8], [s * (CX - 0.4), 4.0, -2], 40, 0.02),
  worm: (s, q) => cam([s * (CX - 5.2 + q * 0.6), 3.6, 18.6 - q * 0.8], [s * (CX + 0.6), 4.2, 0], 40, 0.02),
  ball: (s, q) => cam([s * (CX - 3.0), 4.0, 18.4 - q * 0.6], [s * (CX + 3.6), 2.6, -1], 40),
  crab: (s, q) => cam([s * (CX - 2.6), 4.4, 17.8 - q * 0.8], [s * (CX + 3.2), 3.4, 1], 40),
  whale: (s, q) => cam([s * (CX - 1.6), 6.6, 15.6 - q * 0.8], [s * (CX + 0.4), 3.2, -6], 40),
  camel: (s, q) => cam([s * (CX - 1.6), 3.9, 21.4 - q * 0.6], [s * (CX + 1.8), 2.5, 6], 40),
  gun: (s, q) => cam([-s * (4.6 - q * 0.4), 3.7, 13.4], [s * 3.6, 3.2, 0], 46),
  prize: (s, q) => cam([s * 1.6, 3.0, 13.0 - q * 0.5], [0, 1.9, 4.2], 32),
  look: (s, q) => cam([s * (2.0 + q * 0.2), 2.75, 15.9 - q * 0.6], [s * 2.75, 2.06, 5], 23),
  face: (s, q) => cam([s * (2.0 + q * 0.2), 2.6, 15 - q * 0.6], [s * 2.75, 1.75, 5], 23),
  lane: (s, q) => cam([s * (CX + 3.6 - q * 0.8), 2.5, 16.4], [s * (CX + 2.6 - q * 0.8), 1.5, 6], 31),
  top: (s, q) => cam([s * (CX - 5), 8.4, 17.6 - q * 0.6], [s * (CX - 0.2), 3.6, 0], 32),
  climb: (s) => cam([s * (CX - 4.4), 7.4, 18.2], [s * (CX - 0.9), 5.0, 1.0], 44, 0.06),
  champ: (s, q) => cam([s * (CX - 2.6), 7.6, 13.6 - q * 0.6], [s * CX, 7.3, 0], 34),
  end: (s) => cam([s * (CX - 5.6), 7.4, 28], [s * (CX - 5.6), 5.5, 0], 35, 0.0),
};
/** Schnitte je Ereignis: [von, bis, Kamera]; Seite = betroffenes Team. */
const CUTS = {
  wave: [[1.5, 5.4, 'wave']], megawave: [[1.0, 5.8, 'tide'], [7.6, 10, 'half']], tornado: [[2.2, 6.8, 'side']], twins: [[2.0, 7.4, 'worm']], gulls: [[1.4, 5.6, 'top']], beetle: [[0.9, 5.6, 'ball']], whale: [[1.6, 5.6, 'whale'], [7.6, 11, 'half']],
  camels: [[3.0, 7.6, 'camel']], crab: [[1.8, 6.9, 'crab'], [6.9, 11.6, 'brave']], worm: [[1.4, 6.0, 'maw'], [7.0, 13.6, 'sorry']], cannonNews: [[0.5, 4.6, 'prize']], cannon: [[0.5, 3.8, 'gun'], [3.8, 8.6, 'worm']], meteors: [[1.2, 10.4, 'sky']],
};
/** Ruhige Nahaufnahmen zwischen den Ereignissen: [von, bis, Kamera, Seite]; ein laufendes Ereignis geht immer vor. */
const ROLL = [[4, 7.6, 'lane', -1], [7.6, 11.2, 'lane', 1], [28.5, 33, 'half', -1], [36, 40, 'side', 1], [57, 61, 'look', 1], [64, 68.5, 'half', 1], [79, 83, 'lane', -1], [86, 90, 'top', 1], [104.5, 109, 'half', 1], [112, 116, 'lane', 1], [134, 138, 'look', 1], [141, 145.5, 'half', -1], [165, 169, 'top', -1], [172, 175.5, 'lane', 1], [193.5, 198, 'half', 1], [201, 205, 'look', -1], [228, 232, 'look', -1], [235, 239.5, 'top', 1], [242, 246.5, 'half', -1], [267, 271, 'look', 1], [274, 278, 'top', -1], [281, 285.5, 'half', 1], [302, 306, 'top', 1], [309, 313.5, 'half', -1], [333, 337, 'look', 1], [340, 344.5, 'half', -1], [348, 352, 'top', 1], [355, 359, 'look', -1], [362, 366, 'top', -1], [369, 373, 'top', 1]];
/** Dasselbe nach dem Meteorschauer, gezählt ab seinem Ende: die letzten Steine auf beiden Seiten. */
const LAST = [[1.5, 5.5, 'peak', -1], [5.5, 9.5, 'peak', 1], [13, 17, 'half', -1], [17, 21, 'half', 1], [24, 27.5, 'peak', -1], [27.5, 31, 'peak', 1]];

class BuildOffSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    this.seed = seed >>> 0; this.cfg = params; this.world = world; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = []; this.phase = 'run';
    this.race = new B.Race(this.seed); this.part = 'intro'; this.u = 0; this.shot = -1; this.toast = null; this.cutAt = 0; this.high = [0, 0];
    const c = params.chapter; this.tease = c === 'all' || c === 'intro' ? TEASE.map(([kind, at]) => this._until(kind, at)) : [];
    if (c === 'all' || c === 'intro') { this._chapter('Pick Your Side'); this._shot(0); } else { this._race(); if (c === 'finale') { const r = this.race; while (r.phase === 'build' && !r.teams.some((q) => q.count >= TOTAL - 14)) r.step(DT); this._hook(); } }
  }
  /** Eigenes Rennen mit demselben Seed bis zur Sekunde at des Ereignisses kind. */
  _until(kind, at) { const r = new B.Race(this.seed); let e = null; while (r.phase === 'build' && !(e = r.active.find((x) => x.kind === kind))) r.step(DT); while (e && r.t < e.t0 + at) r.step(DT); return r; }
  _chapter(title) { this.chapterLog.push({ t: this.t, title }); }
  emit(type, d = {}) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: clamp(960 + (d.x || 0) * 48, 0, 1920), y: clamp(760 - (d.y || 0) * 40, 0, 1080), p: d.p === undefined ? 1 : d.p, c: d.c !== undefined ? d.c : d.team === undefined ? -1 : d.team }; this.eventSeq++; }
  _listen(r, on) { Object.defineProperty(r, 'emit', { value: on ? (type, d) => this._hear(type, d) : () => {}, configurable: true }); }
  _hook() { this._listen(this.race, true); }
  _hear(type, d) {
    const r = this.race, live = this.part !== 'intro'; if (type === 'event') { if (live) this.emit('news', d); return; }
    if (type === 'lead') { if (live && r.t - (this.leadSaid || -99) > 9 && !r.active.length) { this.leadSaid = r.t; this.toast = { team: d.team, t: r.t }; this.emit('lead', d); } return; }
    if (type === 'pick') { this.emit('pick2', d); return; } if ((type === 'place' || type === 'layer') && d.team >= 0) { this.emit(type, { ...d, c: Math.min(10, r.teams ? r.teams[d.team].layers : 0) }); return; } this.emit(type, d);
  }
  _shot(k) { this.shot = k; if (k < 3) { this._listen(this.tease[k], true); this.emit('cut'); } }
  _race() { this.part = 'race'; this.u = 0; this._hook(); this.emit('go'); this._chapter('The Race Begins'); }
  stepOnce() {
    if (this.phase === 'end') return; this.step++; this.t = this.step * this.dt; this.u += this.dt; const u = this.u, hit = (x) => u >= x - 1e-9 && u - this.dt < x - 1e-9, r = this.race;
    if (this.part === 'intro') {
      const k = Math.min(3, Math.floor(u / SHOT + 1e-9)); if (k !== this.shot) this._shot(k); if (k < 3) this.tease[k].step(this.dt); const v = u - 3 * SHOT;
      for (const i of [0, 1]) if (hit(3 * SHOT + i * FACE + 0.12)) this.emit('hero', { team: i, x: TEAMS[i].side * 8 }); if (hit(3 * SHOT + 2 * FACE + 0.1)) this.emit('pick'); for (let i = 0; i < 3; i++) if (hit(3 * SHOT + 2 * FACE + i * TICK)) this.emit('tick', { p: 1 });
      void v; if (u >= INTRO - 1e-9) { if (this.cfg.chapter === 'intro') this.phase = 'end'; else this._race(); } return;
    }
    const before = r.log.length, n0 = r.upcoming(); r.step(this.dt); if (n0 && !n0.help && n0.kind !== 'cannonNews') { const n1 = r.upcoming(); for (const x of [3, 2, 1]) if (n1 && n0.in > x && n1.in <= x) this.emit('warn', { p: 1 }); } if (r.log.length > before) { const e = r.log[r.log.length - 1], title = NEWS[e.kind] && NEWS[e.kind].chapter; if (title) this._chapter(title); }
    if (!this.lastSaid && r.teams.some((q) => q.captain.mode === 'climb')) { this.lastSaid = r.t; this._chapter('The Last Stone'); }
    if (r.phase === 'build') r.teams.forEach((q, i) => { const lv = q.captain.mode === 'climb' ? Math.floor(q.captain.y / H + 1e-6) : 0; if (lv > this.high[i]) { this.high[i] = lv; this.emit('rise', { team: i, x: q.s * CX, y: q.captain.y, c: Math.min(10, lv) }); } });
    if (r.phase === 'won') { const a = r.t - r.wonAt; if (!this.wonSaid) { this.wonSaid = true; this._chapter('The Winner'); } for (const x of [0.5, 2.6, 4.7, 7.0, 9.4]) if (a >= x && a - this.dt < x) this.emit('cheer', { x: TEAMS[r.winner].side * CX, y: 8 }); for (let i = 0; i < 12; i++) { const x = 0.7 + i * 0.95; if (a >= x && a - this.dt < x) this.emit('boom', { x: (i % 3 - 1) * 9, y: 9, p: 0.7 }); } if (a >= PARTY + END - 1e-9) this.phase = 'end'; }
  }
  /** Rennen, das gerade zu sehen ist. */
  get view() { return this.part === 'intro' && this.shot >= 0 && this.shot < 3 ? this.tease[this.shot] : this.race; }
  snapshot() { const r = this.race, q = r.teams; return { t: this.t, step: this.step, part: this.part, raceTime: r.t, stones: q.map((x) => x.count), lost: q.map((x) => x.lost), layers: q.map((x) => x.layers), leads: r.leads, winner: r.winner, phase: this.phase, summary: this.part === 'intro' ? 'Auftakt' : r.phase === 'won' ? `Sieg: ${TEAMS[r.winner].name}` : `Rennen · ${Math.floor(r.t)} s · ${q.map((x) => x.count).join(' : ')}` }; }
  checkInvariants() { const errors = this.view.check(); return { ok: errors.length === 0, errors: errors.slice(0, 8) }; }
  stateHash() { return fnv1a([B.VERSION, this.step, this.part, this.shot, this.eventSeq, this.view.digest(), this.race.digest()].join('|')).toString(16).padStart(8, '0'); }
  setParam(k, v) { this.cfg[k] = v; }
  destroy() { this.tease = []; }
}
const NEWS = {
  wave: { title: 'BIG WAVE!', sub: 'TEAM BEACH BUILT A LITTLE TOO CLOSE', chapter: 'Big Wave' }, tornado: { title: 'SANDSTORM!', sub: 'TEAM DESERT, HOLD ON TO YOUR HATS', chapter: 'Sandstorm' }, cannonNews: { title: 'A CANNON!', sub: 'THE FIRST TEAM WITH 5 LAYERS GETS IT', chapter: 'Who Gets the Cannon?' },
  gulls: { title: 'THIEVES!', sub: 'THE SEAGULLS STEAL STONE AFTER STONE', chapter: 'Seagull Thieves' }, beetle: { title: 'GIANT BEETLE!', sub: 'IT PUSHES. IT DOES NOT STEER.', chapter: 'Giant Beetle' }, whale: { title: 'A WHALE HELPS!', sub: 'FREE STONES FOR TEAM BEACH', chapter: 'Whale Delivery' },
  camels: { title: 'CAMEL EXPRESS!', sub: 'FREE STONES FOR TEAM DESERT', chapter: 'Camel Express' }, crab: { title: 'GIANT CRAB!', sub: 'IT REALLY HATES THIS PYRAMID', chapter: 'Giant Crab' }, worm: { title: 'SAND WORM!', sub: 'IT IS VERY, VERY HUNGRY', chapter: 'Sand Worm' },
  cannon: { title: (e) => `TEAM ${TEAMS[e.by].name} GETS THE CANNON!`, sub: (e) => `THREE SHOTS AT TEAM ${TEAMS[e.team].name}`, chapter: 'The Cannon Fires' }, megawave: { title: 'MONSTER WAVE!', sub: 'THE BIGGEST ONE OF THE DAY', chapter: 'Monster Wave' }, twins: { title: 'DOUBLE TORNADO!', sub: 'THIS IS GOING TO HURT', chapter: 'Double Tornado' },
  meteors: { title: 'METEOR SHOWER!', sub: 'THIS TIME IT HITS BOTH TEAMS', chapter: 'Meteor Shower' },
};
/** Meldungen der Rettungen: [von, bis, Titel, Unterzeile]. */
const RESCUE = { crab: [7.1, 10.2, 'PINCHY TO THE RESCUE!', 'NOBODY TOUCHES HIS PYRAMID'], worm: [7.4, 10.2, 'FENNO WANTS THEM BACK!', 'AND THE WORM ACTUALLY LISTENS'] };
/**
 * Bildregie: { cams: [Kamera] oder [links, rechts] im Finale, name }. Nur aus Zustand und Zeit, damit Sprünge dasselbe Bild zeigen.
 */
function direct(sim) {
  const r = sim.view, near = sim.cfg.closeups !== false, one = (name, s, q) => ({ name, side: s, cams: [CAMS[name](s, clamp(q, 0, 1))] }), wide = { name: 'main', side: 0, cams: [CAMS.main()] };
  if (sim.part === 'intro') { const u = sim.u; if (sim.shot < 3) { const k = sim.shot, e = r.active.find((x) => x.kind === TEASE[k][0]); return one(TEASE[k][2], e && e.team >= 0 ? TEAMS[e.team].side : 1, (u - k * SHOT) / SHOT); } const v = Math.max(0, u - 3 * SHOT); if (v < 2 * FACE) { const i = v < FACE ? 0 : 1; return one('face', TEAMS[i].side, (v - i * FACE) / FACE); } return wide; }
  if (r.phase === 'won') { const a = r.t - r.wonAt, s = TEAMS[r.winner].side; if (a >= PARTY) return one('end', s, 0); if (!near) return wide; return a < 1.3 || (a >= 4.8 && a < 8.6) ? one('champ', s, a < 2 ? a / 5 : (a - 4.8) / 5) : wide; }
  if (!near) return wide; const climb = r.teams.filter((q) => q.captain.mode === 'climb'); if (climb.length && sim.lastSaid && r.t - sim.lastSaid > 2.2) return { name: 'split', side: 0, cams: [CAMS.climb(-1), CAMS.climb(1)] };
  for (const e of r.active) { const a = r.t - e.t0, c = (CUTS[e.kind] || []).find(([x, y]) => a >= x && a < y); if (c) return one(c[2], e.team < 0 ? 1 : TEAMS[e.team].side, (a - c[0]) / (c[1] - c[0])); } if (climb.length || (r.active.length && !(r.active[0].kind === 'meteors' && r.t - r.active[0].t0 > 10.4))) return wide;
  const m = r.log[r.log.length - 1], end = m && m.kind === 'meteors' ? m.t + B.LENGTH.meteors : 0, now = r.t - end, b = (end ? LAST : ROLL).find(([x, y]) => now >= x && now < y); return b ? one(b[2], b[3], (now - b[0]) / (b[1] - b[0])) : wide;
}
Object.assign(B, { VERSION: 'buildoff-1', Simulation: BuildOffSimulation, direct, dayAt, NEWS, RESCUE, CHAPTERS, CAMS, SHOT, FACE, PICK, TICK, INTRO, PARTY, END, TEASE });
})();
