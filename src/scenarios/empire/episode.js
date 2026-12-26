/*
 * 4 Kingdoms, 3 Wars, 1 Emperor · Ablauf des Langvideos.
 *
 * Teile: Auftakt (drei kurze Blicke in die Kriege, dann die vier Herrscher), drei Kriege, Krönung. Jeder Krieg: Karte (CARD),
 * Kampf, Jubel (HOLD), Zwischenstand (TABLE). Der letzte Krieg geht nach dem Jubel direkt in die Krönung über.
 * Punkte: Wer länger steht, bekommt mehr Kronen (3, 2, 1, 0). Bei Gleichstand zählt der Platz im letzten Krieg.
 * script: ein Seed je Krieg. Ein gewähltes Kapitel rechnet die Kriege davor still mit, damit der Punktestand stimmt.
 * Das Bild liest den Zustand nur; now ist die Kriegszeit einschließlich des angefangenen Takts.
 */
(function () {
'use strict';
const E = EBS.Empire, { DT } = EBS, { fnv1a, clamp } = EBS.util, TICK = 0.1;
const CARD = 5.4, HOLD = 5.6, TABLE = 8.6, SHOT = 2.3, INTRO = 3 * SHOT + 6.4, CROWN = 33.4;
const POINTS = [3, 2, 1, 0], CHAPTERS = ['intro', 'war1', 'war2', 'war3', 'crown'];
/** Endstand eines Krieges, bester Platz zuerst. */
const orderOf = (w) => [w.winner, ...w.falls.map((f) => f.id).reverse()];
const newWar = (map, seed) => new E.War({ seed, map, ...E.RULES.speed });
function standings(results) {
  const pts = [0, 0, 0, 0]; for (const r of results) r.order.forEach((id, i) => { pts[id] += POINTS[i]; });
  const last = results[results.length - 1], rank = (id) => (last ? last.order.indexOf(id) : id);
  return { pts, order: [0, 1, 2, 3].sort((a, b) => pts[b] - pts[a] || rank(a) - rank(b)) };
}
/** Zeitpunkt des ersten Schlags des Ungeheuers, für die Blicke im Auftakt. */
function strikeTime(map, seed) {
  const w = newWar(map, seed), hit = { herd: 'trample', kraken: 'ice', dragon: 'burn' }[w.map.monster];
  while (w.phase === 'running' && w.time < 120) { w.step(TICK); if (w.fx.some((f) => f.k === hit)) return w.time; }
  return 20;
}

class EmpireSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0;
    this.events = new Array(512); this.eventSeq = 0; this.results = []; this.chapterLog = []; this.phase = 'run'; this.war = null;
    const at = CHAPTERS.indexOf(params.chapter), all = CHAPTERS.map((id, i) => ({ id, kind: i === 0 ? 'intro' : i === 4 ? 'crown' : 'war', no: i }));
    this.plan = at < 0 ? all : [all[at]];
    if (at > 1) for (let i = 1; i < at && i < 4; i++) { const w = newWar(i - 1, this.script[i - 1]); while (w.phase === 'running') w.step(TICK); this._book(w, i); }
    this.at = -1; this._next();
  }
  get script() { return this.cfg.script; }
  get part() { return this.plan[this.at]; }
  get now() { return this.war ? this.war.time + this.acc : 0; }
  emit(type, tile = null, p = 1, c = -1) {
    let x = 960, y = 540; const t = tile !== null && this.war ? this.war.tiles[tile] : null;
    if (t) { x = clamp(0.5 + E.uOf(t) / 30, 0, 1) * 1920; y = clamp(0.5 + E.vOf(t) / 22, 0, 1) * 1080; }
    this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, p, c }; this.eventSeq++;
  }
  note(text, sub = '', team = -1, sec = 3) { this.notes.push({ text, sub, team, u: this.u, sec }); }
  _book(w, no) { this.results.push({ no, order: orderOf(w), time: w.time, falls: w.falls.map((f) => ({ ...f })) }); }
  _load(map, seed, from = 0) {
    this.war = newWar(map, seed); while (this.war.time < from - 1e-6) this.war.step(TICK);
    this.acc = 0; Object.defineProperty(this.war, 'emit', { value: (...a) => this._hear(...a), configurable: true });
  }
  /** Blick k im Auftakt: kurz vor dem ersten Schlag des Ungeheuers; k = 3 zeigt die Aufstellung hinter den Herrschern. */
  _shot(k) {
    this.shot = k; if (k < 3) { this._load(k, this.script[k], strikeTime(k, this.script[k]) - 1.2); this.emit('cut'); } else { this._load(0, this.script[0]); this.emit('horn'); }
  }
  _next() {
    this.at++; if (this.at >= this.plan.length) { this.at = this.plan.length - 1; this.phase = 'end'; return; }
    const p = this.part; this.u = 0; this.notes = []; this.endAt = -1; this.shot = -1; this.said = {}; this.acc = 0; this.duel = null; this.duelAt = null;
    if (p.kind === 'intro') this._shot(0);
    if (p.kind === 'war') { this._load(p.no - 1, this.script[p.no - 1]); this.emit('horn'); }
    if (p.kind === 'crown') this.table = standings(this.results);
    this.chapterLog.push({ t: this.t, title: p.kind === 'intro' ? 'Pick Your Ruler' : p.kind === 'crown' ? 'The Emperor' : `War ${p.no}: ${title(this.war.map.title)}` });
  }
  /** Meldungen des Krieges werden zu Klängen und Einblendungen. */
  _hear(type, tile, d) {
    const w = this.war, name = (id) => E.TEAMS[id].name, show = this.part.kind === 'war';
    if (type === 'dispatch' && d.p >= 9 && this.t - (this.marched || -9) > 0.4) { this.marched = this.t; this.emit('march', tile, clamp(d.p / 30, 0.2, 1), d.team); }
    if (type === 'battle') this.emit(w.tiles[tile].owner === d.team ? 'clash' : 'block', tile, clamp(d.p / 24, 0.2, 1), d.team);
    if (type === 'capture' && d.previous < 0) this.emit('claim', tile, 0.5, d.team);
    if (type === 'outpost') this.emit('gold', tile, 1, d.team);
    if (type === 'hq') {
      this.emit('fall', tile, 1, d.team); if (!show) return;
      const left = w.factions.filter((f) => f.alive).map((f) => f.id);
      this.note(`${name(d.eliminated)} HAS FALLEN!`, `${name(d.team)} TAKES THE LAND`, d.eliminated, 4.2);
      if (left.length === 2) this.duel = { u: this.u + 4.4, a: left[0], b: left[1] };
    }
    if (type === 'stampede') { this.emit('rumble', tile); }
    if (type === 'trample') this.emit('stomp', tile);
    if (type === 'kraken') this.emit('kraken', tile);
    if (type === 'ice_break') this.emit(d.lead ? 'crack' : 'crack2', tile);
    if (type === 'dragon') { this.emit('roar', tile); if (show) this.note(`THE DRAGON HUNTS ${name(d.faction)}!`, 'IT ALWAYS ATTACKS THE BIGGEST KINGDOM', d.faction, 3.6); }
    if (type === 'burn') this.emit(d.first ? 'fire' : 'burn', tile);
  }
  _fight() {
    const w = this.war; this.acc += this.dt;
    while (this.acc >= TICK - 1e-9) { this.acc = Math.max(0, this.acc - TICK); w.step(TICK); if (w.phase === 'finished') { this.acc = 0; break; } }
    if (this.part.kind !== 'war') return;
    const once = (k, on, f) => { if (on && !this.said[k]) { this.said[k] = 1; f(); } };
    const warn = { herd: E.RULES.herd.warn, kraken: 0, dragon: 0 }[w.map.monster], key = `beast${w.nextBeast}`;
    if (w.map.monster === 'herd') once(key, !w.herd && w.herdPlan && w.nextBeast - w.time < warn, () => { this.note('STAMPEDE!', 'MAMMOTHS CRUSH EVERYTHING ON THEIR PATH', -1, 3.4); this.emit('warn', w.herdPlan.from.land); });
    if (w.map.monster === 'kraken') once(key, w.holes.some((h) => !h.closed), () => this.note('THE KRAKEN IS BELOW!', 'WHOEVER STANDS ON CRACKED ICE GOES DOWN', -1, 3.4));
    once('crumble', w.time > E.RULES.crumbleAt && w.phase === 'running', () => { this.note('THE CASTLE WALLS ARE CRUMBLING!', 'NOW ANY KINGDOM CAN FALL', -1, 3.6); this.emit('crumble'); });
    if (this.duel && this.u >= this.duel.u && !this.said.duel && w.phase === 'running') { this.said.duel = 1; this.duelAt = this.u; this.emit('duel'); }
  }
  stepOnce() {
    if (this.phase === 'end') return;
    this.step++; this.t = this.step * this.dt; this.u += this.dt; const p = this.part, u = this.u, hit = (x) => u >= x && u - this.dt < x;
    if (p.kind === 'intro') {
      const k = Math.min(3, Math.floor(u / SHOT + 1e-9));
      if (k !== this.shot) this._shot(k);
      if (k < 3) this._fight(); for (let i = 0; i < 4; i++) if (hit(3 * SHOT + 0.5 + i * 0.45)) this.emit('king', null, 1, i);
      if (u >= INTRO - 1e-9) this._next();
    } else if (p.kind === 'war') {
      if (u < CARD) return;
      if (this.endAt < 0) {
        this._fight();
        if (this.war.phase === 'finished') { this.endAt = u; this.notes = []; this.duel = null; this._book(this.war, p.no); this.table = standings(this.results); this.emit('won', this.war.factions[this.war.winner].hq, 1, this.war.winner); }
        return;
      }
      const v = u - this.endAt; if (p.no < 3) for (let i = 0; i < 6; i++) if (v >= HOLD + 1.6 + i * 0.5 && v - this.dt < HOLD + 1.6 + i * 0.5) this.emit('crownpoint', null, 1, i);
      if (v >= HOLD + (p.no < 3 ? TABLE : 0) - 1e-9) this._next();
    } else {
      if (hit(2.2)) this.emit('drum'); if (hit(5.4)) this.emit('crowned', null, 1, this.table.order[0]); if (hit(6.4) || hit(8.2) || hit(10.4)) this.emit('cheer');
      if (u >= CROWN - 1e-9) this._next();
    }
  }
  snapshot() {
    const w = this.war, p = this.part, n = w ? w.counts() : [0, 0, 0, 0];
    return { t: this.t, step: this.step, part: p.id, warTime: w ? w.time : 0, alive: w ? w.factions.filter((f) => f.alive).length : 0, fields: n, points: standings(this.results).pts, phase: this.phase,
      summary: p.kind === 'war' ? `Krieg ${p.no} · ${w.map.title} · ${Math.floor(w.time)} s · Felder ${n.join(' / ')}` : p.kind === 'intro' ? 'Auftakt' : 'Krönung' };
  }
  checkInvariants() {
    const e = [], w = this.war; if (!w) return { ok: true, errors: e };
    for (const t of w.tiles) {
      if (!Number.isFinite(t.units) || t.units < -1e-9) e.push(`Feld ${t.id}: Einheiten ungültig`);
      if (t.owner >= 0 && !E.passable(t)) e.push(`Feld ${t.id}: ${t.terrain} darf niemandem gehören`);
      if (t.owner >= 0 && !w.factions[t.owner].alive) e.push(`Feld ${t.id}: gehört einem gefallenen Reich`);
      if (t.hq >= 0 && t.owner !== t.hq) e.push(`Burg ${t.id}: Besitzer falsch`);
      for (const n of t.neighbors) if (!w.tiles[n].neighbors.includes(t.id)) e.push(`Feld ${t.id}: Nachbarschaft einseitig`);
    }
    for (const h of w.holes) if (h.closed && w.tiles[h.tile].neighbors.length) e.push(`Loch ${h.tile}: noch begehbar`);
    return { ok: e.length === 0, errors: e.slice(0, 8) };
  }
  stateHash() {
    const w = this.war, m = w ? [w.time, w.rng.s, w.beast.s, w.nextBeast, w.tiles.map((t) => [t.owner, t.units, t.hq, +t.bunker].join(':')).join(','), w.moves.map((x) => [x.from, x.to, x.owner, x.amount, x.start].join(':')).join(','), w.falls.map((f) => f.id + '@' + f.time).join()] : [];
    return fnv1a([E.VERSION, this.step, this.at, this.u, this.acc, this.eventSeq, this.results.map((r) => r.order.join('')).join(), ...m].join('|')).toString(16).padStart(8, '0');
  }
  setParam(k, v) { this.cfg[k] = v; }
  destroy() { this.war = null; }
}
const title = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
Object.assign(E, { Simulation: EmpireSimulation, standings, orderOf, newWar, strikeTime, POINTS, CHAPTERS, CARD, HOLD, TABLE, SHOT, INTRO, CROWN, TICK,
  TEAMS: [{ name: 'AZUR', ruler: 'KING AZUR', col: '#3b9dff', dark: '#1b4f9c' }, { name: 'EMBER', ruler: 'QUEEN EMBER', col: '#ff5340', dark: '#8f1d1d' }, { name: 'JADE', ruler: 'LORD JADE', col: '#35c566', dark: '#14663a' }, { name: 'SOLAR', ruler: 'SULTAN SOLAR', col: '#ffc42b', dark: '#a86a08' }] });
})();
