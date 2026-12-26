/*
 * Beach vs Desert · Regeln des Wettbaus (nur Simulation, nur Seed-Zufall).
 *
 * Zwei Teams bauen je eine Stufenpyramide aus N Lagen (100 + 81 + … + 4 Steine und ein Schlussstein). Jeder Stein wird einzeln
 * geholt, getragen und gesetzt. Strand: schnell, verliert bei Unglücken aber viele Steine. Wüste: langsam, verliert wenige.
 * Unglücke und Helfer kommen nach festem Plan, der Meteorschauer trifft kurz vor Schluss beide. PINCHY verjagt die Riesenkrabbe, FENNO holt Steine vom
 * Sandwurm zurück, und wer die Kanone gewinnt, bedient sie selbst. Wer zuerst Lage CANNON_LAYER fertig hat, bekommt die Kanone.
 * Den Schlussstein trägt der Anführer selbst hinauf; wer ihn zuerst setzt, gewinnt.
 *
 * Koordinaten: x rechts, y oben, z zur Kamera, 1 = Steinbreite. Je Pyramide zusätzlich (u, v): u zeigt zur äußeren sichtbaren
 * Seite (Aufstieg), v zur inneren sichtbaren Seite (Abstieg). Gebaut wird von der hinteren Ecke nach vorn, damit der Weg frei bleibt.
 */
(function () {
'use strict';
const { RNG } = EBS, { clamp, hashSeed } = EBS.util, B = (EBS.BuildOff = EBS.BuildOff || {});
const N = 10, H = 0.72, HALF = N / 2, TH = 0.7, CO = Math.cos(TH), SI = Math.sin(TH), CX = 8.7, WORKERS = 12, CANNON_LAYER = 5, G = 13;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
Object.assign(B, { smooth, mix });
const TEAMS = [
  { name: 'BEACH', captain: 'PINCHY', col: '#19b9c9', dark: '#0b5f73', side: -1, speed: 3.09, hurt: 1.12, trip: 0.075 },
  { name: 'DESERT', captain: 'FENNO', col: '#ff9a2b', dark: '#94480c', side: 1, speed: 2.62, hurt: 0.6, trip: 0.04 },
];
/** Zellen in Baureihenfolge: Lage für Lage, von der hinteren Ecke (0, 0) nach vorn. */
const OFFSET = [], CELLS = [];
for (let k = 0, o = 0; k < N; k++) { OFFSET.push(o); const n = N - k; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) CELLS.push({ id: o + i * n + j, k, i, j, u: i - (n - 1) / 2, v: j - (n - 1) / 2 }); o += n * n; }
const TOTAL = CELLS.length, TOP = TOTAL - 1, ORDER = CELLS.map((c) => c.id).sort((a, b) => CELLS[a].k - CELLS[b].k || (CELLS[a].i + CELLS[a].j) - (CELLS[b].i + CELLS[b].j) || CELLS[a].i - CELLS[b].i);
const at = (k, i, j) => OFFSET[k] + i * (N - k) + j, inside = (k, i, j) => k >= 0 && k < N && i >= 0 && j >= 0 && i < N - k && j < N - k;
const BELOW = CELLS.map((c) => (c.k ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => at(c.k - 1, c.i + a, c.j + b)) : []));
const ABOVE = CELLS.map((c) => [[-1, -1], [-1, 0], [0, -1], [0, 0]].filter(([a, b]) => inside(c.k + 1, c.i + a, c.j + b)).map(([a, b]) => at(c.k + 1, c.i + a, c.j + b)));
const LAYER_SIZE = Array.from({ length: N }, (_, k) => (N - k) ** 2);

/** (u, v) einer Pyramide in Weltkoordinaten und zurück. */
const toWorld = (s, u, v) => [s * (CX + u * CO - v * SI), v * CO + u * SI];
const toLocal = (s, x, z) => { const d = s * x - CX; return [d * CO + z * SI, z * CO - d * SI]; };
const cellPos = (s, id) => { const c = CELLS[id], [x, z] = toWorld(s, c.u, c.v); return [x, c.k * H, z]; };
const DEPOT = (s) => [s * (CX + 5.1), 6.3], BYPASS = (s) => [s * (CX + 0.6), 8.0], PODIUM = (s) => [s * 3.0, 7.0];

/**
 * Fester Plan: [Bauzeit, Team, Art, Stärke, ab Steinzahl]. Ein Ereignis wartet, bis das vorige vorbei ist. Der Meteorschauer trifft
 * beide Teams und kommt WARN Sekunden, nachdem das erste Team die angegebene Steinzahl erreicht hat.
 */
const WARN = 10, PLAN = [
  [17.5, 0, 'wave', 10], [45, 1, 'tornado', 17], [72, -1, 'cannonNews', 0], [93, 0, 'gulls', 13], [122, 1, 'beetle', 16], [152, 0, 'whale', 12], [178, 1, 'camels', 18],
  [212, 0, 'crab', 9], [250, 1, 'worm', 44], [290, 0, 'megawave', 22], [320, 1, 'twins', 32], [Infinity, -1, 'meteors', 17, 348],
];
const LENGTH = { wave: 9, megawave: 10, tornado: 10, twins: 11, gulls: 9, beetle: 9.5, whale: 11, camels: 13, crab: 14, worm: 14.6, cannonNews: 5, cannon: 9.5, meteors: 11.6 };
/** Einsätze der Anführer: Sekunde des Loslaufens, Sekunde des Rückwegs, Laufzeit, Platz (Seite × x, z). */
const ERRAND = { crab: { go: 7.0, back: 11.8, run: 1.3, spot: (s) => [s * (CX + 1.7), 10.4] }, worm: { go: 7.0, back: 12.7, run: 1.2, spot: (s) => [s * (CX - 5.2), 9.6] }, cannon: { go: 0.5, back: 8.0, run: 1.1, spot: (s) => [s * 1.75, 5.5] } };

class Race {
  constructor(seed) {
    this.seed = seed >>> 0; this.rng = new RNG(hashSeed('buildoff', this.seed)); this.fx = new RNG(hashSeed('buildoff-fx', this.seed));
    this.t = 0; this.phase = 'build'; this.winner = -1; this.wonAt = -1; this.lead = -1; this.leadAt = -99; this.leads = 0; this.plan = PLAN.map(([t, team, kind, n, near]) => ({ t, team, kind, n, near })); this.active = []; this.freeAt = 0;
    this.cannonFor = -1; this.log = []; this.uid = 0;
    this.teams = TEAMS.map((T, id) => {
      const r = this.rng, s = T.side, q = { id, s, T, placed: new Float64Array(TOTAL).fill(-1), held: new Uint8Array(TOTAL), count: 0, layers: 0, layerAt: [], perLayer: new Array(N).fill(0), lost: 0, lossAt: -99, lossFrom: -99, lossN: 0, debris: [], air: [], pace: r.range(0.975, 1.025), full: -1, workers: [] };
      const d = DEPOT(s); for (let i = 0; i < WORKERS; i++) q.workers.push({ id: i, x: d[0] + s * (0.4 - (i % 4) * 1.15), z: d[1] + 1.7 - Math.floor(i / 4) * 0.9, y: 0, rot: 0, step: r.range(0, 6), walk: 0, mode: 'depot', path: [], wait: i * 0.42, load: -1, carry: false, lane: r.range(-1.35, 1.35), pace: r.range(0.93, 1.07), until: 0, tilt: 0, trips: r.range(6, 26), hitAt: -9 });
      const p = PODIUM(s); q.captain = { x: p[0], y: 0.62, z: p[1], rot: -s * 0.5, mode: 'watch', mood: 'calm', moodAt: -9, step: 0, walk: 0, path: [], carry: false }; return q;
    });
  }
  emit() {}
  _say(type, team, x, y, z, p = 1) { this.emit(type, { team, x, y, z, p }); }
  // ---------------------------------------------------------------- Bauwerk
  height(q, x, z) { const [u, v] = toLocal(q.s, x, z); if (Math.abs(u) > HALF || Math.abs(v) > HALF) return 0; for (let k = N - 1; k >= 0; k--) { const n = N - k, i = Math.floor(u + n / 2), j = Math.floor(v + n / 2); if (i >= 0 && j >= 0 && i < n && j < n && q.placed[at(k, i, j)] >= 0) return (k + 1) * H; } return 0; }
  solid(q, id) { return BELOW[id].every((b) => q.placed[b] >= 0); }
  bare(q, id) { return q.placed[id] >= 0 && ABOVE[id].every((a) => q.placed[a] < 0); }
  /** Nächste freie, noch nicht vergebene Zelle (ohne Schlussstein). */
  next(q, needSolid = false) { for (const id of ORDER) { if (id === TOP) return -1; if (q.placed[id] < 0 && !q.held[id] && (!needSolid || this.solid(q, id))) return id; } return -1; }
  set(q, id, how = 'place') {
    q.placed[id] = this.t; q.held[id] = 0; q.count++; const k = CELLS[id].k, p = cellPos(q.s, id); q.perLayer[k]++; this._say(how, q.id, p[0], p[1], p[2], clamp(0.5 + k / N, 0, 1));
    while (q.layers < N && q.perLayer[q.layers] === LAYER_SIZE[q.layers]) { if (q.layerAt[q.layers] === undefined) { q.layerAt[q.layers] = this.t; if (q.layers < N - 1) { this._mood(q, 'cheer'); this._say('layer', q.id, p[0], p[1], p[2], q.layers + 1); } if (q.layers + 1 === CANNON_LAYER && this.cannonFor < 0) this.cannonFor = q.id; } q.layers++; }
  }
  /** Einen Stein lösen; er fliegt mit Geschwindigkeit vel davon. */
  loosen(q, id, vel) { const p = cellPos(q.s, id); q.placed[id] = -1; q.count--; q.lost++; if (this.t - q.lossAt > 3.3) { q.lossFrom = this.t; q.lossN = 0; } q.lossN++; q.lossAt = this.t; q.perLayer[CELLS[id].k]--; q.layers = Math.min(q.layers, CELLS[id].k); q.full = -1; this.junk(q, [p[0], p[1] + H / 2, p[2]], vel); }
  junk(q, p, vel) { q.debris.push({ n: this.uid++, team: q.id, t: this.t, p, vel, rot: this.fx.range(0, 6.28), spin: this.fx.range(-7, 7) }); }
  /** n freiliegende Steine lösen, die mit der kleinsten Wertung zuerst. */
  knock(q, n, score, vel, top = N) {
    let done = 0; for (; done < n; done++) { let best = -1, low = Infinity; for (const c of CELLS) if (c.k < top && c.id !== TOP && this.bare(q, c.id)) { const p = cellPos(q.s, c.id), w = score(p, c); if (w < low) { low = w; best = c.id; } } if (best < 0) break; this.loosen(q, best, vel(cellPos(q.s, best))); }
    return done;
  }
  peak(q) { for (let k = N - 1; k >= 0; k--) if (q.perLayer[k] > 0) return (k + 1) * H; return 0; }
  _mood(q, mood) { q.captain.mood = mood; q.captain.moodAt = this.t; }
  // ---------------------------------------------------------------- Träger
  _go(w, pts, mode) { w.path = pts; w.mode = mode; }
  _up(q, w) { const c = CELLS[w.load], e = HALF + 0.55, lane = clamp(w.lane, -HALF + 0.6, HALF - 0.6), side = c.v > lane ? -1 : 1, pts = [toWorld(q.s, e, lane)]; if (Math.abs(c.v - lane) > 0.8) pts.push(toWorld(q.s, c.u, lane), toWorld(q.s, c.u, c.v + side * 0.72)); else pts.push(toWorld(q.s, Math.min(e, c.u + 0.72), lane)); this._go(w, pts, 'up'); }
  _down(q, w) { const [u, v] = toLocal(q.s, w.x, w.z), e = HALF + 0.55, l = clamp(u * 0.55 + w.lane * 0.5, -HALF + 0.6, HALF - 0.6), b = BYPASS(q.s), d = DEPOT(q.s); this._go(w, [toWorld(q.s, l, Math.max(v, 0.2)), toWorld(q.s, l, e), [b[0] - q.s * (1.4 - w.lane * 0.4), b[1] + w.lane * 0.32], [d[0] - q.s * 1.1, d[1] + 1.15 + w.lane * 0.25], [d[0], d[1] + 0.9 + w.lane * 0.2]], 'home'); }
  _home(q, w) { const d = DEPOT(q.s); this._go(w, [[d[0], d[1] + 0.9 + w.lane * 0.2]], 'home'); }
  _drop(q, w, vel) { if (w.load >= 0) q.held[w.load] = 0; if (w.carry) this.junk(q, [w.x, w.y + 1.5, w.z], vel); w.load = -1; w.carry = false; }
  /** Träger wegschleudern: er verliert seinen Stein, landet, sieht Sterne und läuft weiter. */
  fling(q, w, vx, vy, vz) { if (w.mode === 'fly') return; this._drop(q, w, [vx * 0.7, vy * 0.9, vz * 0.7]); w.mode = 'fly'; w.vel = [vx, vy, vz]; w.hitAt = this.t; w.y = Math.max(w.y, 0.1); }
  _worker(q, w, dt) {
    const s = q.s; if (w.mode === 'fly') {
      w.vel[1] -= G * dt; w.x = s * clamp(s * (w.x + w.vel[0] * dt), 1.4, 16.2); w.z = clamp(w.z + w.vel[2] * dt, -6.5, 9.6); w.y += w.vel[1] * dt; w.tilt += 7.5 * dt; const g = this.height(q, w.x, w.z); if (w.y <= g && w.vel[1] < 0) { w.y = g; w.mode = 'dizzy'; w.until = this.t + 0.9 + 0.5 * w.pace; w.tilt = 0; this._say('bonk', q.id, w.x, w.y, w.z); } return;
    }
    if (w.mode === 'dizzy') { w.walk = 0; if (this.t >= w.until) this._down(q, w); return; }
    if (w.mode === 'spin') { const c = w.eye(); const a = (this.t - w.hitAt) * 6 + w.id; w.x = s * clamp(s * (c[0] + Math.cos(a) * 1.5), 1.4, 16.2); w.z = c[1] + Math.sin(a) * 1.5; w.y = Math.min(w.y + 2.6 * dt, 5.5); w.rot = -a; if (this.t >= w.until) { w.mode = 'x'; this.fling(q, w, Math.cos(a) * 4, 3.4, Math.sin(a) * 3 + 1.5); } return; }
    if (w.mode === 'party' || w.mode === 'sad') { w.walk = 0; const g = this.height(q, w.x, w.z); w.y += clamp(g - w.y, -6 * dt, 6 * dt); return; }
    if (w.mode === 'depot') {
      w.walk = Math.max(0, w.walk - dt * 6); w.wait -= dt; w.rot = s * 0.4; if (w.wait > 0 || this.phase !== 'build') return;
      const id = this.next(q); if (id < 0) { w.wait = 0.4; return; } w.load = id; q.held[id] = 1; w.carry = true; const d = DEPOT(s); this._say('pick', q.id, d[0], 0.5, d[1]); this._up(q, w); return;
    }
    if (w.mode === 'set') {
      w.walk = Math.max(0, w.walk - dt * 6); w.wait -= dt; if (w.wait > 0) return; const id = w.load;
      if (q.placed[id] < 0 && this.solid(q, id)) { w.load = -1; w.carry = false; this.set(q, id); this._down(q, w); return; }
      if (q.placed[id] >= 0 || w.wait < -2.2) { const other = this.next(q, true); if (other >= 0) { if (q.placed[id] < 0) q.held[id] = 0; w.load = other; q.held[other] = 1; const c = CELLS[other], [u, v] = toLocal(s, w.x, w.z), a = Math.hypot(u - c.u, v - c.v) || 1; this._go(w, [toWorld(s, c.u + (u - c.u) / a * 0.72, c.v + (v - c.v) / a * 0.72)], 'up'); } else if (q.placed[id] >= 0) { w.load = -1; w.carry = false; this._down(q, w); } else w.wait = 0; } return;
    }
    // gehen
    const goal = w.path[0]; if (!goal) { if (w.mode === 'up') { w.mode = 'set'; w.wait = 0.16; } else if (w.mode === 'flee') { if (this.t >= w.until) { if (w.carry) this._up(q, w); else this._home(q, w); } else { w.walk = Math.max(0, w.walk - dt * 5); } } else { w.mode = 'depot'; w.wait = 0.12; } return; }
    const dx = goal[0] - w.x, dz = goal[1] - w.z, d = Math.hypot(dx, dz), g = this.height(q, w.x + (d > 0.01 ? dx / d : 0) * 0.32, w.z + (d > 0.01 ? dz / d : 0) * 0.32), here = this.height(q, w.x, w.z), climb = Math.max(g, here) - w.y;
    let v = q.T.speed * q.pace * w.pace * (w.carry ? 0.94 : 1.12) * (climb > 0.12 ? 0.5 : 1) * (w.mode === 'flee' ? 1.35 : 1);
    if (w.mode !== 'flee') for (const o of q.workers) if (o !== w && Math.abs(o.y - w.y) < 0.9) { const ox = o.x - w.x, oz = o.z - w.z, l = Math.hypot(ox, oz); if (l < 0.78 && ox * dx + oz * dz > 0.35 * l * d && (o.mode === w.mode || o.mode === 'set')) { v *= 0.4; break; } }
    const m = Math.min(d, v * dt); if (d > 1e-6) { w.x += dx / d * m; w.z += dz / d * m; const want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - w.rot), Math.cos(want - w.rot)); w.rot += clamp(da, -9 * dt, 9 * dt); } if (d - m < 0.05) w.path.shift();
    const y = Math.max(climb > 0 ? g : 0, this.height(q, w.x, w.z)); w.y += clamp(y - w.y, -6.5 * dt, 5.2 * dt); w.step += v * dt * 4.6; w.walk = Math.min(1, w.walk + dt * 6);
    if (w.mode === 'up' && this.phase === 'build') { w.trips -= dt * q.T.trip * 10; if (w.trips <= 0) { w.trips = this.rng.range(16, 60); if (w.y > 0.5) { const [ox, oz] = toWorld(s, HALF + 3, w.lane), l = Math.hypot(ox - w.x, oz - w.z) || 1; this._say('trip', q.id, w.x, w.y, w.z); this.fling(q, w, (ox - w.x) / l * 2.4, 3.2, (oz - w.z) / l * 2.4); } } }
  }
  /** Alle (oder die nahen) Träger rennen kurz nach vorn weg. */
  _scare(q, x, z, r, sec) { for (const w of q.workers) { if (w.mode === 'fly' || w.mode === 'spin' || w.mode === 'dizzy' || w.mode === 'depot' || Math.hypot(w.x - x, w.z - z) > r) continue; if (w.mode === 'set' || w.mode === 'up') { if (w.load >= 0) { q.held[w.load] = 1; } } const b = BYPASS(q.s); this._go(w, [[b[0] + q.s * (w.id % 6 - 2.6) * 0.95, 7.7 + (w.id % 3) * 0.55]], 'flee'); w.until = this.t + sec; } }
  _captain(q, dt) {
    const c = q.captain, s = q.s; if (c.mode === 'watch') { c.walk = Math.max(0, c.walk - dt * 6); if (this.phase === 'build' && q.count === TOTAL - 1) { c.mode = 'climb'; c.carry = true; c.path = [toWorld(s, 0, HALF + 1.0), toWorld(s, 0, 0.45)]; this._mood(q, 'proud'); this._say('laststone', q.id, c.x, c.y, c.z); } return; }
    if (c.mode !== 'climb' || this.phase !== 'build') { if (c.mode === 'climb') { c.walk = 0; } return; }
    const goal = c.path[0], dx = goal[0] - c.x, dz = goal[1] - c.z, d = Math.hypot(dx, dz), last = c.path.length === 1, g = this.height(q, c.x + dx / (d || 1) * 0.4, c.z + dz / (d || 1) * 0.4), here = this.height(q, c.x, c.z), climb = Math.max(g, here) - c.y;
    const v = (climb > 0.1 ? 0.22 : c.y > 0.3 ? 0.75 : 1.5) * q.pace, m = Math.min(d, v * dt); if (d > 1e-6) { c.x += dx / d * m; c.z += dz / d * m; const want = Math.atan2(dx, dz); c.rot += clamp(Math.atan2(Math.sin(want - c.rot), Math.cos(want - c.rot)), -6 * dt, 6 * dt); } c.y += clamp(Math.max(climb > 0 ? g : 0, this.height(q, c.x, c.z)) - c.y, -5 * dt, 0.95 * q.pace * dt); c.step += (climb > 0.1 ? 1.3 : 1.6) * dt * 4.4; c.walk = Math.min(1, c.walk + dt * 6);
    if (d - m < 0.05) { if (!last) c.path.shift(); else if (q.count === TOTAL - 1 && c.y > (N - 1) * H - 0.12) { c.mode = 'top'; c.carry = false; c.walk = 0; this.set(q, TOP, 'capstone'); this._win(q); } }
  }
  _win(q) {
    this.phase = 'won'; this.winner = q.id; this.wonAt = this.t; this._mood(q, 'win'); const o = this.teams[1 - q.id]; this._mood(o, 'lose'); q.captain.y = N * H; q.captain.rot = 0;
    for (const w of q.workers) { if (w.carry) { w.carry = false; if (w.load >= 0) q.held[w.load] = 0; w.load = -1; } if (w.mode !== 'fly' && w.mode !== 'spin') { w.mode = 'party'; w.rot = 0; } } for (const w of o.workers) if (w.mode !== 'fly' && w.mode !== 'spin') w.mode = 'sad'; this._say('win', q.id, q.captain.x, q.captain.y, q.captain.z);
  }
  // ---------------------------------------------------------------- Ereignisse
  _start(e) { e.t0 = this.t; e.len = LENGTH[e.kind]; e.said = {}; e.id = this.uid++; e.seed = this.rng.int(1, 1e6); if (e.team >= 0) { e.n = Math.max(3, Math.round(e.n * (B.HELPERS.includes(e.kind) ? 1 : this.teams[e.team].T.hurt * this.rng.range(0.82, 1.2)))); } this.active.push(e); this.freeAt = this.t + e.len; this.log.push({ t: this.t, kind: e.kind, team: e.team }); this.emit('event', { team: e.team, kind: e.kind, x: e.team < 0 ? 0 : TEAMS[e.team].side * CX, y: 0, z: 0, p: 1 }); if (e.kind === 'meteors') { e.each = this.teams.map((q) => Math.max(5, Math.round(e.n * q.T.hurt * this.rng.range(0.85, 1.15)))); e.hits = []; for (const q of this.teams) this._mood(q, 'panic'); } if (e.team >= 0 && e.kind !== 'cannon') { const help = B.HELPERS.includes(e.kind); this._mood(this.teams[e.team], help ? 'cheer' : 'panic'); if (!help) this._mood(this.teams[1 - e.team], 'laugh'); } }
  /** Nächstes geplantes Ereignis: { in: Sekunden, kind, help } oder null (für Anzeige und Bildregie). */
  upcoming() { const p = this.plan[0]; if (!p || this.phase !== 'build' || this.active.length || !Number.isFinite(p.t) || (this.cannonFor >= 0 && !this.cannonDone) || (p.kind === 'cannonNews' && this.cannonFor >= 0) || !this.teams.every((q) => q.captain.mode === 'watch')) return null; return { in: Math.max(p.t, this.freeAt) - this.t, kind: p.kind, help: B.HELPERS.includes(p.kind) }; }
  _events(dt) {
    const p0 = this.plan[0]; if (p0 && p0.near && p0.t === Infinity && this.phase === 'build' && this.teams.some((q) => q.count >= p0.near)) p0.t = Math.max(this.t, this.freeAt) + WARN;
    if (this.phase === 'build' && this.t >= this.freeAt) {
      const calm = this.teams.every((q) => q.captain.mode === 'watch');
      if (this.cannonFor >= 0 && !this.cannonDone) { this.cannonDone = true; this._start({ kind: 'cannon', team: 1 - this.cannonFor, by: this.cannonFor, n: 12 }); } else if (this.plan.length && this.t >= this.plan[0].t && calm) { const e = this.plan.shift(); if (e.kind !== 'cannonNews' || this.cannonFor < 0) this._start(e); }
    }
    for (const e of this.active) this._run(e, this.t - e.t0, dt); this.active = this.active.filter((e) => this.t - e.t0 < e.len);
  }
  /** Der Anführer läuft zu seinem Einsatzort und wieder auf seinen Sockel. */
  _errand(q, kind, a, dt, face) {
    const c = q.captain, E = ERRAND[kind], p = PODIUM(q.s), g = E.spot(q.s); if (c.mode !== 'watch' || a < E.go) return; const k = smooth((a - E.go) / E.run) * (1 - smooth((a - E.back) / E.run)), run = (a < E.go + E.run) || (a > E.back && a < E.back + E.run);
    if (a >= E.back + E.run) { if (c.busy) { c.busy = false; c.x = p[0]; c.z = p[1]; c.y = 0.62; c.rot = -q.s * 0.5; } return; }
    c.busy = true; c.x = mix(p[0], g[0], k); c.z = mix(p[1], g[1], k); c.y = 0.62 * (1 - smooth(k * 7)); c.walk = run ? 1 : Math.max(0, c.walk - dt * 6); if (run) c.step += dt * 13; const d = a > E.back ? -1 : 1, want = run ? Math.atan2((g[0] - p[0]) * d, (g[1] - p[1]) * d) : face; c.rot += clamp(Math.atan2(Math.sin(want - c.rot), Math.cos(want - c.rot)), -8 * dt, 8 * dt);
  }
  /** Stein durch die Luft auf den nächsten freien Platz. */
  _throw(q, from, dur, arc, how) { if (this.phase !== 'build') return; const id = this.next(q); if (id < 0) return; q.held[id] = 1; q.air.push({ n: this.uid++, id, from, t: this.t, dur, arc }); this._say(how, q.id, from[0], from[1], from[2], 0.6); }
  _run(e, a, dt) {
    const hit = (x) => a >= x && a - dt < x, q = this.teams[Math.max(0, e.team)], s = q.s, r = this.fx, f = B.motion[e.kind]; if (this.phase === 'won' && !['wave', 'megawave'].includes(e.kind) && a < 0) return;
    if (e.kind === 'wave' || e.kind === 'megawave') {
      const mega = e.kind === 'megawave', reach = mega ? 7 : 3, z = f(e, a).z; if (hit(0.1)) this._say('swell', q.id, s * CX, 0, -9, mega ? 1 : 0.7); if (hit(2.3)) this._say('wave', q.id, s * CX, 0, -5, mega ? 1 : 0.75);
      if (hit(2.75)) { const n = this.knock(q, e.n, (p, c) => p[2] * 0.5 - c.k * 0.35 + r.range(0, 1.6), () => [r.range(-1.8, 1.8), r.range(3, 6), r.range(5, 9)], reach); e.done = n; this._say('crash', q.id, s * CX, 1, 0, n / 24); }
      if (a > 2.2 && a < 4.6) for (const w of q.workers) if (w.mode !== 'fly' && w.mode !== 'dizzy' && w.y < (mega ? 4.2 : 1.7) && w.z < z && w.z > z - 1.8) this.fling(q, w, r.range(-1.4, 1.4), r.range(2.6, 4.6), r.range(3.5, 6));
    } else if (e.kind === 'tornado' || e.kind === 'twins') {
      if (hit(0.1)) this._say('wind', q.id, s * 15, 0, -6, 1); const eyes = e.kind === 'twins' ? [0, 1] : [0];
      for (const i of eyes) { const c = f(e, a, i), eye = () => f(e, this.t - e.t0, i); if (a > 2.6 && a < 7.6) for (const w of q.workers) if (w.mode !== 'fly' && w.mode !== 'spin' && w.mode !== 'dizzy' && Math.hypot(w.x - c[0], w.z - c[1]) < 1.55) { this._drop(q, w, [r.range(-2, 2), 6, r.range(-2, 2)]); w.mode = 'spin'; w.eye = eye; w.hitAt = this.t; w.until = this.t + 1.3; } }
      const hits = 10; for (let i = 0; i < hits; i++) if (hit(3.1 + i * 0.36)) { const c = f(e, a, i % eyes.length), n = Math.round(e.n * (i + 1) / hits) - Math.round(e.n * i / hits), k = this.knock(q, n, (p) => Math.hypot(p[0] - c[0], p[2] - c[1]) - p[1] * 0.5, (p) => { const w = Math.atan2(p[2] - c[1], p[0] - c[0]) + 1.4; return [Math.cos(w) * 5, r.range(6, 9), Math.sin(w) * 4]; }); if (k) this._say('rip', q.id, c[0], 2, c[1], 0.6); }
    } else if (e.kind === 'gulls') {
      for (let i = 0; i < e.n; i++) { if (hit(1.4 + i * 0.55 - 0.5)) this._say('gull', q.id, s * 14, 5, 0, 0.8); if (hit(1.4 + i * 0.55 + 0.7)) { let best = -1, w = -1; for (const c of CELLS) if (this.bare(q, c.id) && c.id !== TOP && c.k * 10 + q.placed[c.id] / 1000 > w) { best = c.id; w = c.k * 10 + q.placed[c.id] / 1000; } if (best >= 0) { e.grab = e.grab || []; e.grab[i] = { p: cellPos(s, best), t: this.t }; this.loosen(q, best, [0, 0, 0]); q.debris.pop(); this._say('steal', q.id, e.grab[i].p[0], e.grab[i].p[1], e.grab[i].p[2]); } } if (e.grab && !e.grab[i]) e.grab[i] = null; }
    } else if (e.kind === 'beetle') {
      if (hit(0.1)) this._say('roll', q.id, s * 16, 0, 0); if (hit(3.6)) { const p = f(e, 3.6), n = this.knock(q, e.n, (b) => Math.hypot(b[0] - p[0], b[2] - p[1]) + b[1] * 0.35, () => [-s * r.range(-1, 4), r.range(4, 8), r.range(0, 5)]); e.done = n; this._say('smash', q.id, p[0], 1, p[1], 1); for (const w of q.workers) if (Math.hypot(w.x - p[0], w.z - p[1]) < 3.6) this.fling(q, w, -s * r.range(1, 3), r.range(4, 6.5), r.range(1, 4)); }
    } else if (e.kind === 'whale' || e.kind === 'camels') {
      const whale = e.kind === 'whale', first = whale ? 3.2 : 4.8, gap = whale ? 0.5 : 0.42; if (hit(0.3)) this._say(whale ? 'whale' : 'camel', q.id, s * (whale ? 9.5 : 14), 0, whale ? -13 : 9);
      for (let i = 0; i < e.n; i++) if (hit(first + i * gap)) this._throw(q, whale ? [s * 9.4, 3.6, -13.4] : [B.motion.camels(e, a, i % 6)[0], 2.2, B.motion.camels(e, a, i % 6)[1]], whale ? 1.6 : 1.15, whale ? 5 : 3.4, whale ? 'spout' : 'toss');
    } else if (e.kind === 'crab') {
      if (hit(0.2)) this._say('crab', q.id, s * 17, 0, 2); for (let i = 0; i < 9; i++) if (hit(0.5 + i * 0.42)) this._say('clack', q.id, f(e, a)[0], 0, f(e, a)[1], 0.5);
      if (hit(3)) this._scare(q, s * (CX + 3), 1, 9, 6.4); this._errand(q, 'crab', a, dt, -1.75); if (hit(8.5)) { this._mood(q, 'brave'); this._say('snap', q.id, s * (CX + 4), 1, 9); } if (hit(9.5)) this._mood(this.teams[1 - q.id], 'panic');
      for (let i = 0; i < 3; i++) if (hit(4.6 + i * 1.15)) { const c = f(e, a), n = Math.round(e.n * (i + 1) / 3) - Math.round(e.n * i / 3); this.knock(q, n, (p) => Math.hypot(p[0] - c[0], p[2] - c[1]) - p[1] * 0.75 + r.range(0, 0.8), () => [-s * r.range(-3, 3), r.range(6, 9.5), r.range(2, 7)]); this._say('pinch', q.id, c[0], 3, c[1], 0.8); }
    } else if (e.kind === 'worm') {
      if (hit(0.1)) { this._say('quake', q.id, s * 13, 0, -4); this._scare(q, s * CX, 0, 7, 4.4); } if (hit(2.6)) this._say('worm', q.id, s * 14, 1, -4); for (let i = 0; i < 6; i++) if (hit(3.3 + i * 0.13)) { const n = Math.round(e.n * (i + 1) / 6) - Math.round(e.n * i / 6), c = f(e, a), k = this.knock(q, n, (p) => -p[1] * 2 + Math.hypot(p[0] - c[0], p[2] - c[2]) * 0.6, () => [-s * r.range(-2, 5), r.range(3, 8), r.range(1, 6)]); if (k && i % 2 === 0) this._say('chomp', q.id, c[0], c[1], c[2]); } if (hit(4.6)) this._say('dive', q.id, s * (CX - 3), 0, 8);
      // FENNO ruft den Wurm zurück, und der spuckt einen Teil der Steine wieder aus.
      this._errand(q, 'worm', a, dt, 1.45); if (hit(8.3)) { this._mood(q, 'brave'); this._say('yip', q.id, s * (CX - 5), 1, 9); } if (hit(9.0)) this._say('quake', q.id, s * (CX - 2), 0, 8, 0.6); const back = Math.max(6, Math.round(e.n * 0.7)); e.back = back; for (let i = 0; i < back; i++) if (hit(10.3 + i * 0.15)) this._throw(q, B.motion.spit(e, a).slice(0, 3), 1.05, 3.4, 'spout');
    } else if (e.kind === 'cannon') {
      if (hit(0.1)) { this._mood(this.teams[e.by], 'laugh'); this._mood(q, 'panic'); this._say('gotcannon', e.by, 0, 0, 5); } e.shots = e.shots || []; this._errand(this.teams[e.by], 'cannon', a, dt, s * 1.9);
      for (let i = 0; i < 3; i++) {
        if (hit(3 + i * 1.7)) { let best = null, w = -1e9; for (const c of CELLS) if (this.bare(q, c.id) && c.id !== TOP) { const v = c.k * 0.8 + c.v * 0.5 + c.u * 0.1 + r.range(0, 1.5); if (v > w) { w = v; best = c.id; } } const p = best === null ? [s * CX, 1, 0] : cellPos(s, best); e.shots[i] = { t: this.t, to: [p[0], p[1] + H / 2, p[2]] }; this._say('shot', e.by, 0, 1.4, 5); }
        if (hit(3 + i * 1.7 + 0.95) && e.shots[i]) { const p = e.shots[i].to, n = Math.round(e.n * (i + 1) / 3) - Math.round(e.n * i / 3); this.knock(q, n, (b) => Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]), () => [s * r.range(-1, 5), r.range(4, 8), r.range(-1, 5)]); this._say('blast', q.id, p[0], p[1], p[2]); for (const o of q.workers) if (Math.hypot(o.x - p[0], o.z - p[2]) < 1.9) this.fling(q, o, s * r.range(1, 3), r.range(4, 6), r.range(0, 3)); }
      }
    } else if (e.kind === 'meteors') {
      // Abwechselnd auf beide Pyramiden, je Team sieben Treffer
      if (hit(0.1)) this._say('shower', -1, 0, 9, -8); for (let i = 0; i < 14; i++) {
        const o = this.teams[i % 2], T0 = 2.4 + i * 0.5; if (hit(T0)) { let best = null, w = -1e9; for (const c of CELLS) if (c.id !== TOP && this.bare(o, c.id)) { const v = c.k * 0.55 + (c.u + c.v) * 0.3 + r.range(0, 3.2); if (v > w) { w = v; best = c.id; } } const p = best === null ? [o.s * CX, 0, 0] : cellPos(o.s, best); e.hits[i] = { t: this.t, team: o.id, to: [p[0], p[1] + H / 2, p[2]] }; this._say('fall', o.id, p[0], 8, p[2], 0.7); }
        if (hit(T0 + 1) && e.hits[i]) { const p = e.hits[i].to, j = i >> 1, n = Math.round(e.each[o.id] * (j + 1) / 7) - Math.round(e.each[o.id] * j / 7); this.knock(o, n, (b) => Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]), () => [r.range(-4, 4), r.range(5, 9), r.range(0, 6)]); this._say('impact', o.id, p[0], p[1], p[2], 1); for (const v of o.workers) if (Math.hypot(v.x - p[0], v.z - p[2]) < 1.7) this.fling(o, v, r.range(-3, 3), r.range(4, 6), r.range(1, 4)); }
      }
    }
  }
  step(dt) {
    this.t += dt; this._events(dt);
    for (const q of this.teams) {
      for (const w of q.workers) this._worker(q, w, dt); this._captain(q, dt);
      for (const a of q.air) if (!a.done && this.t >= a.t + a.dur) { a.done = true; let id = a.id; if (q.placed[id] >= 0 || !this.solid(q, id)) { if (q.placed[id] < 0) q.held[id] = 0; id = this.next(q, true); } const p = cellPos(q.s, a.id); if (id >= 0 && this.phase === 'build') this.set(q, id, 'airdrop'); else { q.held[a.id] = 0; this.junk(q, [p[0], p[1] + 1, p[2]], [q.s * 2, 3, 3]); } }
      q.air = q.air.filter((a) => !a.done); if (q.debris.length && this.t - q.debris[0].t > 3.4) q.debris = q.debris.filter((d) => this.t - d.t <= 3.4);
      if (q.count >= TOTAL - 1 && q.full < 0) { q.full = this.t; if (this.phase === 'build') for (const w of q.workers) if (w.carry) { w.carry = false; w.load = -1; } }
    }
    if (this.phase === 'build') { const d = this.teams[0].count - this.teams[1].count, l = d > 2 ? 0 : d < -2 ? 1 : this.lead; if (l !== this.lead) { if (this.lead >= 0) { this.leads++; this.emit('lead', { team: l, x: TEAMS[l].side * CX, y: 0, z: 0, p: 1 }); } this.lead = l; this.leadAt = this.t; } }
  }
  check() {
    const errors = []; for (const q of this.teams) { let n = 0; for (const c of CELLS) { if (q.placed[c.id] < 0) continue; n++; if (!this.solid(q, c.id)) errors.push(`${q.T.name}: Stein ${c.id} schwebt`); } if (n !== q.count) errors.push(`${q.T.name}: Zählung ${q.count} statt ${n}`); const sum = q.perLayer.reduce((a, b) => a + b, 0); if (sum !== n) errors.push(`${q.T.name}: Lagen zählen ${sum} statt ${n}`); for (const w of q.workers) if (![w.x, w.y, w.z].every(Number.isFinite) || w.y < -0.5 || w.y > 12) errors.push(`${q.T.name}: Träger ${w.id} außerhalb`); if (q.workers.length !== WORKERS) errors.push('Trägerzahl'); }
    return errors;
  }
  digest() { return [this.t.toFixed(4), this.rng.s, this.fx.s, this.lead, this.winner, this.plan.length, ...this.teams.map((q) => [q.count, q.lost, q.captain.x.toFixed(4), q.captain.y.toFixed(4), q.workers.map((w) => [w.x.toFixed(4), w.y.toFixed(4), w.z.toFixed(4), w.mode, w.load].join(':')).join(','), q.placed.map((v) => (v >= 0 ? 1 : 0)).join('')].join(';'))].join('|'); }
}
Object.assign(B, { Race, TEAMS, CELLS, TOTAL, TOP, N, H, HALF, TH, CO, SI, CX, WORKERS, CANNON_LAYER, LAYER_SIZE, PLAN, LENGTH, HELPERS: ['whale', 'camels'], ERRAND, WARN, toWorld, toLocal, cellPos, DEPOT, BYPASS, PODIUM, G });

// ---------------------------------------------------------------- Wege der Ereignisse (Regeln und Bild lesen dieselben)
const wave = (e, a) => ({ z: a < 2.2 ? -10.5 + a * 0.35 : -9.7 + (a - 2.2) * 8.2, k: e.kind === 'megawave' ? 1 : 0.5 });
B.motion = {
  wave, megawave: wave,
  tornado: (e, a) => { const q = clamp(a / 10, 0, 1); return [CX + mix(8.5, -1.5, smooth(q * 1.1)) + Math.sin(a * 1.3 + e.seed) * 0.9, mix(-6, 8.5, q) + Math.cos(a * 1.1) * 0.8]; },
  twins: (e, a, i) => { const q = clamp(a / 11, 0, 1), o = Math.PI * i + a * 0.85; return [CX + mix(8, -0.5, smooth(q * 1.15)) + Math.cos(o) * 2.3, mix(-6, 8, q) + Math.sin(o) * 2]; },
  beetle: (e, a) => { const q = Math.min(1, a / 3.6), g = q * q; return a < 3.6 ? [mix(CX + 11.5, CX + 4.6, g), mix(-3.6, 1.6, g)] : [CX + 4.6 + (a - 3.6) * 1.9, 1.6 + (a - 3.6) * 1.1]; },
  camels: (e, a, i) => { const back = a > 10 ? smooth((a - 10) / 3) * 13 : 0, go = smooth(a / 4.4); return [CX + mix(15 + i * 1.9, -2.2 + i * 1.95, go) + back, 10.4 + (i % 2) * 0.55]; },
  crab: (e, a) => { const q = a < 4 ? smooth(a / 4) : a < 9.6 ? 1 : 1 - smooth((a - 9.6) / 3.4); return [-(CX + mix(10.5, 5.6, q)), mix(-1, 2.2, q)]; },
  /** Kopf des Wurms: aus dem Boden hinten rechts, über die Spitze, vorn wieder hinein. */
  worm: (e, a, top = 7.6) => { const q = (a - 2.5) / 2.2; return [CX + mix(5.6, -2.4, q), -1.4 + (top + 1.4) * Math.sin(Math.PI * clamp(q, -0.2, 1.2)), mix(-6.4, 8.6, q)]; },
  /** Kopf des Wurms beim Zurückgeben: [x, y, z, Blickrichtung]. Er schaut erst zu FENNO, dann nach oben und spuckt. */
  spit: (e, a) => { const k = smooth((a - 8.9) / 0.9) * (1 - smooth((a - 13.3) / 1.1)), n = smooth((a - 9.95) / 0.35) * (1 - smooth((a - 13.0) / 0.4)); return [CX - 2.4 - mix(0.95, 0.15, n) * k, -2.8 + 6.3 * k + 0.1 * Math.sin(a * 5), 8.4 + mix(0.45, 0.1, n) * k, mix(-0.78, 0.1, n), mix(0.12, 1, n), mix(0.62, 0.3, n)]; },
};
})();
