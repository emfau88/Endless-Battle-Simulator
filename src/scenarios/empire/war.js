/*
 * 4 Kingdoms, 3 Wars, 1 Emperor · Regeln eines Krieges (Regelversion empire-v1).
 *
 * Kampf, Nachschub, Märsche und Zielwahl kommen unverändert aus der Territory-Simulation. Neu sind drei Karten, je Karte
 * ein neutrales Ungeheuer und drei Regeln:
 *   - Wer eine Burg nimmt, bekommt das ganze Reich (wie auf der Short-Karte).
 *   - Ab CRUMBLE bröckeln die Burgmauern aller Reiche gleich schnell. So endet jeder Krieg in wenigen Minuten.
 *   - Die Sitzplätze der vier Reiche werden je Krieg aus dem Seed gemischt.
 * Ungeheuer: eine Mammutherde trampelt über die Front, der Krake bricht Eisfelder auf, der Drache verbrennt das größte Reich.
 * Alle Zeiten sind Rundensekunden, aller Zufall kommt aus eigenen Seed-Strömen.
 */
(function () {
'use strict';
const T = EBS.Territory, { distance, DIRS } = HexSim, { clamp, hashSeed } = EBS.util;
const VERSION = 'empire-v1', ANGLE = 0.16, CO = Math.cos(ANGLE), SI = Math.sin(ANGLE);
const CORNERS = [[-0.66, -0.58], [0.66, -0.58], [0.66, 0.58], [-0.66, 0.58]], DIAMOND = [[-0.74, 0], [0, -0.66], [0.74, 0], [0, 0.66]];
const RULES = { crumbleAt: 100, crumbleFor: 70, wall: 0.78, field: 0.5, retreat: 0.6, speed: { incomeMultiplier: 1.3, aggression: 0.8, offensiveInterval: 2.5, marchDuration: 2.2 }, kraken: { warn: 4, open: 20, first: [14, 18], every: [19, 25], arms: 3, drown: 0.45 },
  dragon: { first: [16, 20], every: [22, 29], burn: 0.7, fields: 5, speed: 7.5, flame: 7 }, herd: { warn: 3, first: [15, 19], every: [21, 29], stride: 0.62, size: 5, gap: 1.05, crush: 0.4 } };
/** Gelände je Karte. a, b laufen über die Karte von -1 bis 1, n ist punktsymmetrischer Zufall. */
const MAPS = [
  { id: 'valley', title: 'THE RIVER VALLEY', monster: 'herd', halfU: 14.6, halfV: 9.9, corner: 7, seats: CORNERS,
    ground: (a, b, n) => (Math.abs(b) > 0.86 && Math.abs(a) < 0.62) || (Math.abs(a) > 0.9 && Math.abs(b) < 0.5 && n < 0.8) ? 'mountain' : n < 0.24 ? 'forest' : n < 0.36 ? 'hill' : 'plain' },
  { id: 'sea', title: 'THE FROZEN SEA', monster: 'kraken', halfU: 14.6, halfV: 9.9, corner: 2.6, seats: DIAMOND,
    ground: (a, b, n) => { const d = Math.hypot(a / 0.66, b / 0.62) + (n - 0.5) * 0.18; return d < 1 ? 'ice' : Math.hypot(a, b) > 0.93 && n < 0.45 ? 'mountain' : n < 0.3 ? 'forest' : n < 0.4 ? 'hill' : 'plain'; } },
  { id: 'volcano', title: 'THE BURNING CROWN', monster: 'dragon', halfU: 14.6, halfV: 9.9, corner: 5, seats: CORNERS,
    ground: (a, b, n) => (Math.abs(a) > 0.88 || Math.abs(b) > 0.86) && n < 0.5 ? 'mountain' : n < 0.14 ? 'forest' : n < 0.34 ? 'hill' : 'plain' },
];
const uOf = (t) => t.x * CO - t.z * SI, vOf = (t) => t.x * SI + t.z * CO;
const GARRISON = { plain: 1, bridge: 2, ice: 1, forest: 2, hill: 3, outpost: 9 };
const passable = (t) => GARRISON[t.terrain] !== undefined;

function neighborsOf(r, t) { return DIRS.map(([dq, dr]) => r.lookup.get(`${t.q + dq},${t.r + dr}`)).filter((id) => id !== undefined && passable(r.tiles[id])); }
function detach(r, t) { for (const id of t.neighbors) r.tiles[id].neighbors = r.tiles[id].neighbors.filter((n) => n !== t.id); t.neighbors = []; }
function attach(r, t) {
  const open = (id) => !r.holes.some((h) => h.closed && h.tile === id);
  t.neighbors = neighborsOf(r, t).filter(open);
  for (const id of t.neighbors) r.tiles[id].neighbors = neighborsOf(r, r.tiles[id]).filter(open);
}
/** Je Reihe das Feld, das einer Linie am nächsten liegt: ein geschlossener Lauf ohne Lücken. */
function course(r, curve) {
  const rows = new Map();
  for (const t of r.tiles) { const d = Math.abs(uOf(t) - curve(vOf(t) / r.mapBounds.halfV)), best = rows.get(t.r); if (!best || d < best.d) rows.set(t.r, { t, d }); }
  return [...rows.values()].map((x) => x.t);
}
function buildBoard(r, map) {
  const { halfU, halfV, corner } = map, noise = new EBS.RNG(hashSeed(VERSION, map.id, r.seed, 'land')), cache = new Map();
  r.mapBounds = { halfU, halfV, angle: ANGLE }; r.tiles = []; r.lookup = new Map();
  for (let row = -18; row <= 18; row++) for (let q = -28; q <= 28; q++) {
    const t = { id: r.tiles.length, q, r: row, x: Math.sqrt(3) * (q + row / 2), z: 1.5 * row }, a = uOf(t) / halfU, b = vOf(t) / halfV;
    if (Math.abs(a) ** corner + Math.abs(b) ** corner > 1) continue;
    const sign = q < 0 || (q === 0 && row < 0) ? -1 : 1, key = `${q * sign},${row * sign}`;
    if (!cache.has(key)) cache.set(key, noise.next());
    const terrain = map.ground(a, b, cache.get(key));
    Object.assign(t, { terrain, height: 0.28, owner: -1, units: 0, hq: -1, bunker: false, neighbors: [], supplied: false, lastCapture: -100, lastBattle: -100, lastAttacker: -1,
      lastAttackAmount: 0, cooldown: 0, builtAt: -100, burnAt: -100 });
    r.tiles.push(t); r.lookup.set(`${q},${row}`, t.id);
  }
  const center = r.tiles[r.lookup.get('0,0')];
  if (map.id === 'valley') {
    for (const t of course(r, (b) => 1.5 * Math.sin(b * 4.2))) t.terrain = Math.abs(Math.abs(vOf(t)) / halfV - 0.5) < 0.08 ? 'bridge' : 'water';
    center.terrain = 'outpost';
  } else if (map.id === 'sea') center.terrain = 'outpost';
  else {
    for (const t of course(r, () => 0)) t.terrain = Math.abs(Math.abs(vOf(t)) / halfV - 0.6) < 0.09 ? 'bridge' : 'lava';
    for (const t of r.tiles) if (t.r === 0) t.terrain = Math.abs(Math.abs(uOf(t)) / halfU - 0.58) < 0.09 ? 'bridge' : 'lava';
    for (const t of r.tiles) if (distance(t, center) <= 1) t.terrain = 'volcano';
    // Zwei Goldminen am Fuß des Vulkans statt einer Zitadelle in der Mitte.
    for (const [q, row] of [[2, 1], [-2, -1]]) r.tiles[r.lookup.get(`${q},${row}`)].terrain = 'outpost';
  }
  // Sitzplätze: Burg, erster Ring und zweiter Ring gehören von Anfang an dem Reich, damit die Fronten schnell aufeinandertreffen.
  const cast = new EBS.RNG(hashSeed(VERSION, map.id, r.seed, 'seats')), seatOf = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = cast.int(0, i); [seatOf[i], seatOf[j]] = [seatOf[j], seatOf[i]]; }
  const seatCost = (t, [a, b]) => (uOf(t) - a * halfU) ** 2 + (vOf(t) - b * halfV) ** 2, home = (t) => ['plain', 'forest', 'hill', 'mountain', 'ice'].includes(t.terrain);
  for (const f of r.factions) f.hq = r.tiles.filter(home).reduce((best, t) => (seatCost(t, map.seats[seatOf[f.id]]) < seatCost(best, map.seats[seatOf[f.id]]) ? t : best)).id;
  for (const f of r.factions) for (const t of r.tiles) {
    const d = distance(t, r.tiles[f.hq]);
    if (d > 2 || !home(t) || (d === 2 && t.terrain === 'mountain')) continue;
    if (d < 2) { t.terrain = d ? (t.terrain === 'mountain' || t.terrain === 'ice' ? 'plain' : t.terrain) : 'plain'; }
    Object.assign(t, { owner: f.id, hq: d ? -1 : f.id, units: d === 0 ? 26 : d === 1 ? 5 : 3 });
  }
  for (const t of r.tiles) { if (!passable(t)) { t.units = 0; t.height = t.terrain === 'mountain' ? 0.57 : t.terrain === 'volcano' ? 0.5 : 0.12; } else if (t.owner < 0) t.units = GARRISON[t.terrain]; }
  for (const t of r.tiles) t.neighbors = passable(t) ? neighborsOf(r, t) : [];
  // Abgeschnittene Randfelder werden zu Gebirge, damit nie ein unerreichbares Feld übrig bleibt.
  const seen = new Set([r.factions[0].hq]), queue = [...seen];
  for (let i = 0; i < queue.length; i++) for (const n of r.tiles[queue[i]].neighbors) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  for (const t of r.tiles) if (passable(t) && !seen.has(t.id)) { detach(r, t); t.terrain = 'mountain'; t.height = 0.57; t.units = 0; t.owner = -1; }
  r.land = r.tiles.filter(passable).length;
}
function pathBetween(r, from, to) {
  const parent = new Map([[from.id, -1]]), queue = [from.id];
  for (let i = 0; i < queue.length && !parent.has(to.id); i++) for (const id of r.tiles[queue[i]].neighbors) { if (parent.has(id) || r.tiles[id].hq >= 0) continue; parent.set(id, queue[i]); queue.push(id); }
  if (!parent.has(to.id)) return [];
  const out = []; for (let id = to.id; id !== -1; id = parent.get(id)) out.push(id);
  return out.reverse();
}

let pending = null;
class War extends T.ObservedRound {
  constructor({ map = 0, ...options }) { pending = MAPS[map]; super(options); pending = null; }
  reset(seed = this.seed) {
    this.map = pending || this.map; this.holes = []; this.falls = []; this.herd = null; this.flight = null; this.fx = [];
    super.reset(seed);
    this.rules = VERSION; this.moves = []; this.events = []; this.milestones = []; this.eventId = 0;
    buildBoard(this, this.map);
    this.beast = new EBS.RNG(hashSeed(VERSION, this.map.id, this.seed, 'beast'));
    const first = this.map.monster && RULES[this.map.monster].first;
    this.nextBeast = this.beast.range(first[0], first[1]); this.caves = this.map.monster === 'herd' ? this._caves() : null; this.herdPlan = null; this._planHerd();
    for (const t of this.tiles) { t.shown = t.owner; t.prev = t.owner; t.flipAt = -100; }
    this._supply(); this._event('start', -1, this.map.title, this.lookup.get('0,0'));
    return this;
  }
  get center() { return this.tiles[this.lookup.get('0,0')]; }
  /** Wie weit die Mauern schon bröckeln: 0 fest, 1 ganz mürbe. */
  crumble(time = this.time) { return clamp((time - RULES.crumbleAt) / RULES.crumbleFor, 0, 1); }
  defense(t) {
    if (typeof t === 'number') t = this.tiles[t];
    const base = super.defense(t); if (!t || !Number.isFinite(base)) return base;
    const k = this.crumble();
    return t.hq >= 0 ? base * (1 - RULES.wall * k) : t.owner >= 0 ? base * (1 - RULES.field * k) : base;
  }
  counts() { const n = [0, 0, 0, 0]; for (const t of this.tiles) if (t.owner >= 0) n[t.owner]++; return n; }
  leader() { const n = this.counts(); let best = -1; for (const f of this.factions) if (f.alive && (best < 0 || n[f.id] > n[best])) best = f.id; return best; }
  _tick() {
    super._tick(); this._mark(); if (this.phase !== 'running') return;
    if (this.map.monster === 'herd') this._herd(); else if (this.map.monster === 'kraken') this._kraken(); else this._dragon();
  }
  /** Farbwechsel fürs Bild merken: alte Farbe und Zeitpunkt. Ein erobertes Reich färbt sich von der Burg aus nach außen um. */
  _mark() {
    const fall = this.falls[this.falls.length - 1], wave = fall && fall.time > this.time - 0.15 ? this.tiles[fall.tile] : null;
    for (const t of this.tiles) if (t.owner !== t.shown) { t.prev = t.shown; t.shown = t.owner; t.flipAt = this.time + (wave && t.id !== wave.id && t.prev === fall.id ? distance(t, wave) * 0.16 : 0); }
    while (this.fx.length && this.fx[0].t < this.time - 9) this.fx.shift();
  }
  _fx(k, tile, o = {}) { this.fx.push({ k, t: this.time, tile, ...o }); }
  /** Wer eine Burg nimmt, bekommt das Reich: gleiche Einheitenbilanz, nur die Farbe wechselt. */
  _eliminate(id, by, tile) {
    const alive = this.factions[id].alive, realm = alive ? this.tiles.filter((t) => t.owner === id).map((t) => t.id) : [];
    super._eliminate(id, by, tile); if (!alive) return;
    for (const n of realm) this.tiles[n].owner = by;
    this.falls.push({ id, by, time: this.time, fields: realm.length, tile }); this._fx('fall', tile, { team: id, by });
  }
  _retreat(t, share, avoid = -1) {
    if (t.owner < 0 || t.hq >= 0) return 0;
    const amount = Math.floor(t.units * share); if (amount < 1) return 0;
    const safe = t.neighbors.map((id) => this.tiles[id]).filter((n) => n.owner === t.owner && n.id !== avoid && !this.holes.some((h) => h.tile === n.id));
    safe.sort((a, b) => a.units - b.units || a.id - b.id);
    return safe.length && T.ObservedRound.prototype._dispatch.call(this, t.id, safe[0].id, t.owner, amount, 'supply') ? amount : 0;
  }
  _dispatch(from, to, owner, amount, kind) {
    if (this.holes.some((h) => h.tile === from || h.tile === to)) return false;
    return super._dispatch(from, to, owner, amount, kind);
  }
  // ---------------------------------------------------------------- Mammutherde
  /** Höhlen: Randgebirge mit einem freien Feld davor, weit genug von jeder Burg. */
  _caves() {
    const out = [];
    for (const t of this.tiles) {
      if (t.neighbors.length < 3 || t.hq >= 0 || t.terrain === 'bridge' || this.factions.some((f) => distance(t, this.tiles[f.hq]) < 3)) continue;
      const rim = DIRS.map(([dq, dr]) => this.tiles[this.lookup.get(`${t.q + dq},${t.r + dr}`)]).filter((n) => n && n.terrain === 'mountain' && Math.max(Math.abs(uOf(n)) / this.mapBounds.halfU, Math.abs(vOf(n)) / this.mapBounds.halfV) > 0.8);
      if (rim.length && !out.some((o) => distance(this.tiles[o.land], t) < 3)) out.push({ land: t.id, cave: rim[0].id });
    }
    return out;
  }
  /** Der nächste Weg steht vorher fest, damit das Bild die Warnung an der richtigen Höhle zeigt. */
  _planHerd() {
    if (!this.caves || this.caves.length < 2) return;
    const at = (c) => this.tiles[c.land], from = this.caves[this.beast.int(0, this.caves.length - 1)], far = this.caves.filter((c) => c !== from).sort((a, b) => distance(at(b), at(from)) - distance(at(a), at(from)) || a.land - b.land);
    this.herdPlan = { from, to: far[this.beast.int(0, Math.min(2, far.length - 1))] };
  }
  _herd() {
    const H = RULES.herd, h = this.herd;
    if (!h) {
      if (!this.herdPlan || this.time < this.nextBeast) return;
      // Sie laufen über die Front des größten Reiches.
      const top = this.leader(), { from, to } = this.herdPlan, front = this.tiles.filter((t) => t.owner === top && t.hq < 0 && t.neighbors.some((n) => this.tiles[n].owner >= 0 && this.tiles[n].owner !== top));
      const via = front.length ? front[this.beast.int(0, front.length - 1)] : this.center, a = pathBetween(this, this.tiles[from.land], via), b = pathBetween(this, via, this.tiles[to.land]);
      if (!a.length || !b.length) { this.nextBeast = this.time + 4; this._planHerd(); return; }
      this.herd = { start: this.time, stride: H.stride, route: [from.cave, ...a, ...b.slice(1), to.cave], visited: 0 };
      this._event('stampede', -1, 'The stampede', from.land); return;
    }
    const last = h.route.length - 1, index = Math.min(last - 1, Math.floor((this.time - h.start + 1e-8) / h.stride));
    while (h.visited < index) {
      const t = this.tiles[h.route[++h.visited]]; if (t.owner < 0 || t.hq >= 0) continue;
      const team = t.owner, lost = t.units * H.crush; t.units -= lost; this.roundStats.unitsLost += lost; t.bunker = false;
      const amount = this._retreat(t, RULES.retreat, h.route[h.visited + 1]);
      if (lost + amount > 1) { this._fx('trample', t.id, { team, n: Math.min(4, 1 + Math.floor(lost / 2)) }); this._event('trample', -1, 'Trampled', t.id, { faction: team, amount: Math.floor(lost) }); }
    }
    if (this.time > h.start + h.stride * (last + H.size * H.gap)) { this.herd = null; this.nextBeast = this.time + this.beast.range(H.every[0], H.every[1]); this._planHerd(); }
  }
  // ---------------------------------------------------------------- Krake
  _kraken() {
    const K = RULES.kraken;
    for (const h of [...this.holes]) {
      const t = this.tiles[h.tile];
      if (!h.closed && this.time + 1e-8 >= h.breakAt) {
        h.closed = true; h.owner = t.owner; h.lost = t.units; this.roundStats.unitsLost += t.units; t.units = 0; t.owner = -1; t.bunker = false; t.lastCapture = this.time; detach(this, t);
        this._supply(); this._fx('ice', t.id, { team: h.owner, n: Math.min(4, Math.ceil(h.lost / 3)) }); this._event('ice_break', -1, 'The ice breaks', t.id, { faction: h.owner, amount: Math.floor(h.lost), lead: h.lead });
      } else if (h.closed && this.time + 1e-8 >= h.until) {
        this.holes.splice(this.holes.indexOf(h), 1); attach(this, t); this._supply(); this._event('ice_close', -1, 'The ice is back', t.id, { lead: h.lead });
      }
    }
    if (this.time < this.nextBeast) return;
    const ice = this.tiles.filter((t) => t.terrain === 'ice' && t.hq < 0 && !this.holes.some((h) => h.tile === t.id));
    const busy = ice.filter((t) => t.owner >= 0 && t.neighbors.some((n) => this.tiles[n].owner >= 0 && this.tiles[n].owner !== t.owner));
    const pool = busy.length ? busy : ice; if (!pool.length) { this.nextBeast = this.time + 5; return; }
    const lead = pool[this.beast.int(0, pool.length - 1)], arms = [lead];
    const near = ice.filter((t) => t !== lead && distance(t, lead) <= 3).sort((a, b) => Number(b.owner >= 0) - Number(a.owner >= 0) || a.id - b.id);
    while (arms.length < K.arms && near.length) { const t = near.splice(this.beast.int(0, Math.min(5, near.length - 1)), 1)[0]; if (arms.every((o) => distance(o, t) >= 2)) arms.push(t); }
    arms.forEach((t, i) => this.holes.push({ tile: t.id, start: this.time, breakAt: this.time + K.warn + i * 0.5, until: this.time + K.warn + K.open + i * 0.5, closed: false, owner: -1, lost: 0, lead: i === 0, arm: i }));
    for (const t of arms) this._retreat(t, 1 - K.drown);
    this._event('kraken', -1, 'The kraken', lead.id); this.nextBeast = this.time + this.beast.range(K.every[0], K.every[1]);
  }
  // ---------------------------------------------------------------- Drache
  _dragon() {
    const D = RULES.dragon, f = this.flight;
    if (f) {
      for (const h of f.hits) if (!h.done && this.time + 1e-8 >= h.at) {
        h.done = true; const t = this.tiles[h.tile]; if (t.hq >= 0) continue;
        const lost = t.owner >= 0 ? t.units * D.burn : 0; t.units -= lost; this.roundStats.unitsLost += lost; t.bunker = false; t.burnAt = this.time; t.cooldown = Math.max(t.cooldown, this.time + 2); this._fx('burn', t.id, { team: t.owner, n: Math.min(3, Math.ceil(lost / 3)) });
        this._event('burn', -1, 'Dragon fire', t.id, { faction: t.owner, amount: Math.floor(lost), first: h === f.hits[0] });
      }
      if (this.time >= f.until) { this.flight = null; this.nextBeast = this.time + this.beast.range(D.every[0], D.every[1]); }
      return;
    }
    if (this.time < this.nextBeast) return;
    const top = this.leader(), realm = this.tiles.filter((t) => t.owner === top && t.hq < 0), share = realm.length / this.land;
    if (!realm.length) { this.nextBeast = this.time + 5; return; }
    // Ziel: ein Feld mit viel eigener Besatzung in der Nähe. Von dort brennt eine Schneise in Flugrichtung.
    const mass = (t) => realm.reduce((s, o) => s + (distance(o, t) <= 2 ? o.units : 0), 0), picks = realm.map((t) => ({ t, m: mass(t) })).sort((a, b) => b.m - a.m || a.t.id - b.t.id);
    const aim = picks[this.beast.int(0, Math.min(5, picks.length - 1))].t, c = this.center, len = Math.hypot(aim.x - c.x, aim.z - c.z) || 1, dx = (aim.x - c.x) / len, dz = (aim.z - c.z) / len;
    const along = (t) => (t.x - c.x) * dx + (t.z - c.z) * dz, off = (t) => Math.abs((t.x - c.x) * dz - (t.z - c.z) * dx);
    const n = Math.round(D.fields + 5 * clamp((share - 0.3) / 0.5, 0, 1)), lane = realm.filter((t) => off(t) < 1.9 && along(t) > 0).sort((a, b) => Math.abs(along(a) - len) - Math.abs(along(b) - len) || a.id - b.id).slice(0, n);
    if (!lane.length) lane.push(aim);
    lane.sort((a, b) => along(a) - along(b) || a.id - b.id);
    const start = this.time, reach = Math.max(...lane.map(along)) + 3, wake = 1.6;
    this.flight = { start, wake, dx, dz, reach, target: top, until: start + wake + 2 * reach / D.speed + 1.2, hits: lane.map((t) => ({ tile: t.id, at: start + wake + along(t) / D.speed, done: false })) };
    this._event('dragon', -1, 'The dragon', aim.id, { faction: top });
  }
}
EBS.Empire = { War, pathBetween, MAPS, RULES, VERSION, uOf, vOf, distance, passable };
})();
