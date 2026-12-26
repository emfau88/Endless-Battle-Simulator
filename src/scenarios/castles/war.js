/*
 * Cats vs Dogs: Whose Castle Survives? · Regeln des Burgenkriegs (nur Simulation, nur Seed-Zufall).
 *
 * Zwei gleich gebaute Burgen aus einzelnen Steinen: zwei Türme, Torwall und Bergfried mit der Fahne. Katapulte schießen Steine heraus,
 * Trupps sammeln sie auf und werfen sie zurück an ihren Platz. Ein Stein hält, wenn er auf einem anderen steht oder höchstens zwei
 * Plätze neben einem getragenen liegt; verliert ein Turm auf einer Seite den Halt, kippt alles darüber als Ganzes um.
 * Ereignisse kommen nach festem Plan durch vier Jahreszeiten. Ab REPAIR_END wird nicht mehr repariert: Fällt die Fahne, ist es vorbei.
 *
 * Koordinaten: x rechts, y oben, z zur Kamera, 1 = Steinbreite. Je Burg (u, y, z): u zeigt zum Gegner, Welt-x = s * (CX - u).
 */
(function () {
'use strict';
const { RNG } = EBS, { clamp, hashSeed } = EBS.util, C = (EBS.Castles = EBS.Castles || {});
const CX = 11.4, BH = 0.8, G = 14, CARRIERS = 8, REPAIR_END = 346, SPAN = 2, WARN = 10;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
Object.assign(C, { smooth, mix });
/** Stellgrößen des Gleichgewichts: gun Schusswirkung, event Ereignisse, repair Tempo der Trupps, siege Wirkung im Schlussteil, help Ausgleich für die schwächere Seite, ramp Zunahme über das Spiel, cats Ausgleich der leichteren Geschosse. */
const TUNE = (C.TUNE = { gun: 0.65, event: 0.65, repair: 0.95, siege: 0.4, help: 0.45, ramp: 0.2, cats: 1.2 });
/** Katzen: schnell, viele leichte Schüsse. Hunde: langsamer, dafür schwere. */
const TEAMS = [
  { name: 'CATS', king: 'CHONK', side: -1, reload: 4.1, power: 4.6, speed: 3.25, ammo: ['yarn', 'fish', 'milk'] },
  { name: 'DOGS', king: 'PIP', side: 1, reload: 5.2, power: 5.9, speed: 3.0, ammo: ['ball', 'bone', 'hydrant'] },
];
// ---------------------------------------------------------------- Bauplan
/** Formen: 0 Stein, 1 Zinne, 2 Ohr, 3 Turmdach, 4 Tor. */
const MESH = { stone: 0, merlon: 1, ear: 2, roof: 3, door: 4 }, CELLS = [], KEY = new Map(), k3 = (u, y, z) => (u + 9) * 10000 + (y + 1) * 100 + z + 20;
const PARTS = { tin: { u: 4, z: 1, h: 7 }, tout: { u: -4, z: 1, h: 9 }, wall: { u: 0, z: 1, h: 5 }, keep: { u: 0, z: -3, h: 11 } };
const put = (part, u, y, z, mesh = 0, face = 0) => { const c = { id: CELLS.length, part, u, y, z, mesh, face }; CELLS.push(c); KEY.set(k3(u, y, z), c.id); };
for (const part of ['tin', 'tout']) { const P = PARTS[part]; for (let y = 0; y < P.h; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) put(part, P.u + a, y, P.z + b, 0, b === 1 && a === 0 && y > 1 && y % 3 === 2 ? 2 : 0); for (const a of [-1, 1]) for (const b of [-1, 1]) put(part, P.u + a, P.h, P.z + b, 1); put(part, P.u, P.h, P.z, 3); }
for (let y = 0; y < 5; y++) for (let u = -2; u <= 2; u++) if (u || y > 1) put('wall', u, y, 1, 0, y === 3 && u ? 1 : 0); for (const u of [-2, 0, 2]) put('wall', u, 5, 1, 1); put('wall', 0, 0, 1, 4);
/** Der Bergfried trägt vorn ein Gesicht: Augen, Nase und Mund als eigene Steine. */
const FACE = { '-1,8': 3, '1,8': 3, '0,7': 4 };
for (let y = 0; y < 11; y++) for (let u = -2; u <= 2; u++) for (let z = -4; z <= -2; z++) if (Math.abs(u) === 2 || z !== -3 || y === 10) put('keep', u, y, z, 0, z === -2 ? FACE[`${u},${y}`] || 0 : z === -3 && Math.abs(u) === 2 && y % 3 === 1 ? 2 : 0);
for (const [u, z, m] of [[-2, -2, 2], [2, -2, 2], [0, -2, 1], [-2, -4, 1], [0, -4, 1], [2, -4, 1]]) put('keep', u, 11, z, m);
const TOTAL = CELLS.length, at = (u, y, z) => { const i = KEY.get(k3(u, y, z)); return i === undefined ? -1 : i; };
const BELOW = CELLS.map((c) => (c.y ? at(c.u, c.y - 1, c.z) : -2)), SIDE = CELLS.map((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at(c.u + a, c.y, c.z + b)).filter((i) => i >= 0 && CELLS[i].mesh === 0));
const RING = Object.fromEntries(['tin', 'tout'].map((p) => [p, CELLS.filter((c) => c.part === p && c.mesh === 0 && c.y === PARTS[p].h - 1).map((c) => c.id)])), LEVELS = 12, BYLEVEL = Array.from({ length: LEVELS }, (_, y) => CELLS.filter((c) => c.y === y).map((c) => c.id)), OFPART = Object.fromEntries(Object.keys(PARTS).map((p) => [p, CELLS.filter((c) => c.part === p).map((c) => c.id)]));
const cellPos = (s, id) => { const c = CELLS[id]; return [s * (CX - c.u), (c.y + (c.mesh === 4 ? 1 : 0.5)) * BH, c.z]; }, worldX = (s, u) => s * (CX - u);
const PODIUM = (s) => [s * 6.7, 9.3], GUN = (s) => [s * 3.7, 5.6], QUARRY = (s) => [s * (CX + 5.2), 6.4], HOME = (s, i) => [s * (CX - 3.6 + (i % 4) * 2.3), 6.0 + Math.floor(i / 4) * 1.5];

/** Fester Plan: [Zeit, Team (-1 beide), Art, Stärke]. Beide Burgen trifft über das ganze Spiel gleich viel. */
const PLAN = [
  [17, 1, 'goat', 11], [44, 0, 'mole', 20], [73, -1, 'storm', 8], [103, 0, 'box', 10], [129, 0, 'storks', 20], [155, 1, 'bone', 10], [181, 1, 'beavers', 20],
  [208, 0, 'puppy', 6], [242, 1, 'kitten', 14], [276, -1, 'snow', 24], [308, -1, 'dragon', 7],
];
const LENGTH = { goat: 12.5, mole: 11, storm: 13, box: 14.5, bone: 14.5, storks: 13, beavers: 13.5, kitten: 14, puppy: 14, snow: 9.5, dragon: 15 }, HELPERS = ['storks', 'beavers'];

class War {
  /** o.rubble: Trümmer mitrechnen (nur fürs Bild; die Regeln lesen sie nie). */
  constructor(seed, o = {}) {
    this.seed = seed >>> 0; this.rng = new RNG(hashSeed('castles', this.seed)); this.t = 0; this.phase = 'war'; this.winner = -1; this.wonAt = -1; this.lead = -1; this.leads = 0; this.uid = 0; this.log = []; this.active = []; this.freeAt = 0; this.shots = []; this.chunks = [];
    this.plan = PLAN.map(([t, team, kind, n]) => ({ t, team, kind, n })); this.gary = { mode: 'tea', t: -9, hits: 0, from: 0 }; this.rubble = o.rubble && C.Rubble ? new C.Rubble(this) : null;
    this.teams = TEAMS.map((T, id) => {
      const r = this.rng, s = T.side, q = { id, s, T, placed: new Float64Array(TOTAL).fill(0), held: new Uint8Array(TOTAL), count: TOTAL, lost: 0, fixed: 0, lossAt: -99, lossFrom: -99, lossN: 0, quiet: { tin: 0, tout: 0, wall: 0, keep: 0 }, air: [], heap: [0, 0, 0, 0, 0, 0], workers: [], low: 100 };
      for (let i = 0; i < CARRIERS; i++) { const h = HOME(s, i); q.workers.push({ id: i, x: h[0], z: h[1], y: 0, rot: Math.PI * 0.9 * -s * 0.2, step: r.range(0, 6), walk: 0, mode: 'rest', path: [], wait: 0.6 + r.range(0, 2.2), carry: false, stone: 0, pace: r.range(0.92, 1.08), until: 0, tilt: 0, hitAt: -9, target: -1 }); }
      const p = PODIUM(s); q.king = { x: p[0], y: 0.72, z: p[1], rot: -s * 0.45, mood: 'calm', moodAt: -9, step: 0, walk: 0, busy: false }; q.gun = { next: id ? 3.4 : 2.0, last: -99, kind: T.ammo[0], big: false, n: 0 }; q.flag = { x: s * CX, y: 11 * BH, z: -3, vy: 0, down: false, level: 11 }; return q;
    });
  }
  emit() {}
  _say(type, team, x, y, z, p = 1) { this.emit(type, { team, x, y, z, p }); }
  _mood(q, mood) { q.king.mood = mood; q.king.moodAt = this.t; }
  /** Rückstand in Steinen, 0 bis 1: Wer hinten liegt, arbeitet und schießt etwas eifriger. */
  lag(q) { return clamp((this.teams[1 - q.id].count - q.count) / 70, 0, 1); }
  share(q) { return Math.round(q.count / TOTAL * 100); }
  // ---------------------------------------------------------------- Tragfähigkeit
  /** Abstand jedes Steins zum nächsten getragenen; 99 = hält nicht. */
  support(q, out = new Uint8Array(TOTAL)) {
    out.fill(99); for (let y = 0; y < LEVELS; y++) {
      const L = BYLEVEL[y]; for (const i of L) { if (q.placed[i] < 0) continue; const c = CELLS[i]; if (c.mesh === 3) { let n = 0; for (const j of RING[c.part]) if (q.placed[j] >= 0 && out[j] < 99) n++; if (n >= 4) out[i] = 0; } else if (BELOW[i] === -2 || (BELOW[i] >= 0 && q.placed[BELOW[i]] >= 0 && out[BELOW[i]] < 99)) out[i] = 0; }
      for (let d = 1; d <= SPAN; d++) for (const i of L) if (q.placed[i] >= 0 && out[i] === 99 && CELLS[i].mesh === 0) for (const j of SIDE[i]) if (q.placed[j] >= 0 && out[j] === d - 1) { out[i] = d; break; }
    } return out;
  }
  /** Darf hier ein Stein hin? Unten etwas, oder ein Nachbar trägt ihn (Sturz, Decke). */
  fits(q, id) { const c = CELLS[id]; if (c.mesh === 3) { let n = 0; for (const j of RING[c.part]) if (q.placed[j] >= 0) n++; return n >= 7; } const b = BELOW[id]; if (b === -2 || (b >= 0 && q.placed[b] >= 0)) return true; return b === -1 && c.mesh === 0 && SIDE[id].some((j) => q.placed[j] >= 0 && BELOW[j] !== -1 && (BELOW[j] === -2 || q.placed[BELOW[j]] >= 0)); }
  next(q) {
    let best = -1, low = Infinity; for (const c of CELLS) { if (q.placed[c.id] >= 0 || q.held[c.id] || this.t < q.quiet[c.part]) continue; const w = c.y + (c.part === 'keep' ? -1.4 : c.part === 'wall' ? 0.4 : 0) + (c.id * 37 % 11) * 0.05 + (c.mesh === 4 ? 2 : 0); if (w < low && this.fits(q, c.id)) { low = w; best = c.id; } } return best;
  }
  set(q, id) { q.placed[id] = this.t; q.held[id] = 0; q.count++; q.fixed++; const p = cellPos(q.s, id); if (this.rubble) this.rubble.clear(p, CELLS[id].mesh === 3); this._say(CELLS[id].mesh === 3 ? 'roof' : 'place', q.id, p[0], p[1], p[2], CELLS[id].y / 11); }
  _count(q, id) { if (this.rubble) this.rubble.wake(cellPos(q.s, id), 1.35); q.placed[id] = -1; q.held[id] = 0; q.count--; q.lost++; if (this.t - q.lossAt > 2.6) { q.lossFrom = this.t; q.lossN = 0; } q.lossN++; q.lossAt = this.t; q.heap[clamp(Math.round((CELLS[id].u + 5) / 2), 0, 5)]++; }
  /** Einen Stein lösen; vel = Geschwindigkeit in der Welt. */
  loosen(q, id, vel) { const p = cellPos(q.s, id); this._count(q, id); if (this.rubble) this.rubble.add(q, id, p, vel); }
  /** Bis zu n Steine nahe p herausschlagen; danach fällt oder kippt, was keinen Halt mehr hat. */
  hit(q, p, n, dir, o = {}) {
    const r = this.rng, list = []; for (const c of CELLS) if (q.placed[c.id] >= 0 && (!o.part || c.part === o.part)) { const w = cellPos(q.s, c.id), d = Math.hypot(w[0] - p[0], (w[1] - p[1]) * 1.05, w[2] - p[2]); if (d < (o.reach || 4.2)) list.push([d, c.id, w]); }
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const k = Math.min(n, list.length); for (let i = 0; i < k; i++) { const [d, id, w] = list[i], f = 1 / (0.7 + d * 0.45), out = [w[0] - p[0], w[1] - p[1], w[2] - p[2]]; this.loosen(q, id, [dir[0] * f + out[0] * 1.6 + r.range(-1.3, 1.3), dir[1] * f + Math.max(-0.5, out[1]) * 1.4 + r.range(0.6, 3.4), dir[2] * f + out[2] * 1.6 + r.range(-0.6, 2.2)]); }
    return k + this.settle(q, dir);
  }
  settle(q, dir) {
    let fell = 0; for (let round = 0; round < 6; round++) {
      let again = false; for (const part of ['tin', 'tout', 'keep']) { const L = this._weak(q, part); if (L) { fell += this.topple(q, part, L.level, Math.hypot(L.x, L.z) > 0.2 ? [L.x, L.z] : [dir[0] || q.s, Math.max(0.3, dir[2])]); again = true; } }
      const d = this.support(q, this._sup = this._sup || new Uint8Array(TOTAL)); for (const c of CELLS) if (q.placed[c.id] >= 0 && d[c.id] === 99) { const r = this.rng; this.loosen(q, c.id, [r.range(-0.7, 0.7) + dir[0] * 0.08, r.range(-0.6, 0.2), r.range(-0.3, 1.0) + dir[2] * 0.08]); fell++; again = true; } if (!again) break;
    } return fell;
  }
  /** Tiefste Lage, auf der ein Bauteil nicht mehr steht: Schwerpunkt darüber zu weit neben dem Rest oder zu wenig Rest. */
  _weak(q, part) {
    const P = PARTS[part], lim = part === 'keep' ? 1.15 : 0.7, few = part === 'keep' ? 3 : 2; for (let y = 0; y < P.h - 1; y++) {
      let n = 0, u = 0, z = 0, m = 0, U = 0, Z = 0; for (const id of OFPART[part]) { if (q.placed[id] < 0) continue; const c = CELLS[id]; if (c.y === y && c.mesh === 0) { n++; u += c.u; z += c.z; } else if (c.y > y) { m++; U += c.u; Z += c.z; } } if (!n) return m ? { level: y, x: 0, z: 0 } : null; if (m < 6) return null;
      const du = U / m - u / n, dz = Z / m - z / n; if (n <= few || Math.hypot(du, dz) > lim) return { level: y, x: -q.s * du, z: dz };
    } return null;
  }
  /** Alles über Lage y als Ganzes kippen lassen, Richtung (dx, dz) in der Welt. */
  topple(q, part, y, d) {
    const l = Math.hypot(d[0], d[1]) || 1, dir = [d[0] / l, d[1] / l], cells = []; let cx = 0, cy = 0, cz = 0; for (const id of OFPART[part]) if (q.placed[id] >= 0 && CELLS[id].y > y) { const p = cellPos(q.s, id); cells.push({ id, p }); cx += p[0]; cy += p[1]; cz += p[2]; } if (!cells.length) return 0;
    if (cells.length < 5) { for (const c of cells) this.loosen(q, c.id, [dir[0] * 1.6, 0.4, dir[1] * 1.6]); return cells.length; }
    const n = cells.length, base = (y + 1) * BH, half = part === 'keep' ? 1.7 : 1.2, pv = [cx / n + dir[0] * half, base, cz / n + dir[1] * half]; for (const c of cells) this._count(q, c.id);
    this.chunks.push({ n: this.uid++, team: q.id, part, t: this.t, cells: cells.map((c) => ({ id: c.id, p: [c.p[0] - pv[0], c.p[1] - pv[1], c.p[2] - pv[2]] })), pivot: pv, dir, th: 0.02, om: 0.22, h: Math.max(1.2, cy / n - base) }); q.quiet[part] = this.t + 2.6; this._say('topple', q.id, cx / n, cy / n, cz / n, clamp(n / 40, 0.4, 1)); return n;
  }
  _chunks(dt) {
    for (const k of this.chunks) {
      k.om += G / (k.h * 1.25) * Math.sin(k.th + 0.10) * dt; k.th += k.om * dt; const c = Math.cos(k.th), s = Math.sin(k.th); let low = 9; for (const b of k.cells) { const a = b.p[0] * k.dir[0] + b.p[2] * k.dir[1]; low = Math.min(low, k.pivot[1] + b.p[1] * c - a * s); } if (low > 0.55 && k.th < 1.5) continue;
      k.done = true; const q = this.teams[k.team]; let mx = 0, my = 0, mz = 0; for (const b of k.cells) { const w = C.swing(k, b.p), v = [w[0] - k.pivot[0], w[1] - k.pivot[1], w[2] - k.pivot[2]], a = v[0] * k.dir[0] + v[2] * k.dir[1], vel = [k.dir[0] * v[1] * k.om, -a * k.om, k.dir[1] * v[1] * k.om]; mx += w[0]; my += w[1]; mz += w[2]; if (this.rubble) { const j = (b.id * 7 % 13) / 13 - 0.5; this.rubble.add(q, b.id, w, [vel[0] * 0.62 + j * 2.2, Math.max(-3, vel[1] * 0.25) + 1.4 + j, vel[2] * 0.62 + ((b.id * 5 % 11) / 11 - 0.4) * 2.2], k); } }
      const m = k.cells.length, land = [mx / m, my / m, mz / m]; this._say('crash', q.id, land[0], 0.5, land[2], clamp(m / 40, 0.4, 1)); for (const w of q.workers) if (Math.hypot(w.x - land[0], w.z - land[2]) < 2.6) this.fling(q, w, k.dir[0] * 2.5 + (w.x - land[0]) * 0.8, 5 + (w.id % 3), 1.5 + k.dir[1] * 2);
      // Kippt ein Turm gegen einen anderen Teil der Burg, reißt er dort Steine mit.
      let near = null, dist = 1.5; for (const c2 of CELLS) if (q.placed[c2.id] >= 0 && c2.part !== k.part) { const p = cellPos(q.s, c2.id), d = Math.hypot(p[0] - land[0], p[1] - land[1], p[2] - land[2]); if (d < dist) { dist = d; near = p; } } if (near) this.hit(q, near, Math.min(7, Math.ceil(m / 6)), [k.dir[0] * 3, 1, k.dir[1] * 3]);
    } if (this.chunks.some((k) => k.done)) this.chunks = this.chunks.filter((k) => !k.done);
  }
  // ---------------------------------------------------------------- Trupps
  /** Wegschleudern: Stein weg, Flug, Sterne sehen, weiter. */
  fling(q, w, vx, vy, vz) { if (w.mode === 'fly') return; this._free(q, w); w.mode = 'fly'; w.vel = [vx, vy, vz]; w.hitAt = this.t; w.y = Math.max(w.y, 0.1); this._say('fling', q.id, w.x, w.y, w.z); }
  _free(q, w) { if (w.target >= 0) { q.held[w.target] = 0; w.target = -1; } if (w.carry) { w.carry = false; if (this.rubble) this.rubble.add(q, w.stone, [w.x, w.y + 1.6, w.z], [0, 2, 1.5]); } }
  blast(q, x, z, r, up = 5) { for (const w of q.workers) { const dx = w.x - x, dz = w.z - z, d = Math.hypot(dx, dz); if (d < r) this.fling(q, w, dx / (d + 0.3) * 3, up + (w.id % 3) * 0.7, Math.max(0.5, dz / (d + 0.3) * 3)); } }
  scare(q, x, z, r, sec) { for (const w of q.workers) { if (w.mode === 'fly' || w.mode === 'dizzy' || Math.hypot(w.x - x, w.z - z) > r) continue; if (w.target >= 0) { q.held[w.target] = 0; w.target = -1; } w.mode = 'flee'; w.until = this.t + sec; w.path = [[q.s * (5.4 + (w.id % 4) * 1.25), 8.2 + (w.id % 3) * 0.7]]; } }
  _search(q, w) {
    const r = this.rng; let z = -1, sum = 0; for (const h of q.heap) sum += h; if (sum > 0) { let k = r.range(0, sum); for (z = 0; z < 5; z++) { k -= q.heap[z]; if (k < 0) break; } } if (z >= 0) { q.heap[z] = Math.max(0, q.heap[z] - 1); w.path = [[worldX(q.s, z * 2 - 5 + r.range(-0.8, 0.8)), r.range(3.9, 6.9)]]; } else { const d = QUARRY(q.s); w.path = [[d[0] - q.s * r.range(0.9, 1.7), d[1] + r.range(-0.6, 0.9)]]; } w.mode = 'search';
  }
  _worker(q, w, dt) {
    const s = q.s; if (w.mode === 'fly') { w.vel[1] -= G * dt; w.x = s * clamp(s * (w.x + w.vel[0] * dt), 2.6, CX + 6.4); w.z = clamp(w.z + w.vel[2] * dt, 3.2, 9.4); w.y += w.vel[1] * dt; w.tilt += 7.5 * dt; if (w.y <= 0 && w.vel[1] < 0) { w.y = 0; w.mode = 'dizzy'; w.until = this.t + 1.0 + 0.4 * w.pace; w.tilt = 0; this._say('bonk', q.id, w.x, 0, w.z); } return; }
    if (w.mode === 'dizzy') { w.walk = 0; if (this.t >= w.until) { w.mode = 'rest'; w.wait = 0.1; } return; } if (w.mode === 'party' || w.mode === 'sad') { w.walk = 0; return; }
    if (w.mode === 'rest') { w.walk = Math.max(0, w.walk - dt * 6); w.wait -= dt; if (w.wait <= 0 && this.phase === 'war') this._search(q, w); return; }
    if (w.mode === 'pick') { w.walk = 0; w.wait -= dt; if (w.wait <= 0) { w.carry = true; w.stone = this.rubble ? this.rubble.take(q, w.x, w.z) : 0; const id = this.next(q); this._say('pick', q.id, w.x, 0.3, w.z); if (id < 0) { w.target = -1; w.mode = 'hold'; w.wait = 0.5; } else this._bring(q, w, id); } return; }
    if (w.mode === 'hold') { w.walk = Math.max(0, w.walk - dt * 6); w.wait -= dt; if (w.wait <= 0) { const id = this.next(q); if (id < 0) w.wait = 0.4; else this._bring(q, w, id); } return; }
    if (w.mode === 'throw') { w.walk = 0; const want = Math.PI; w.rot += clamp(Math.atan2(Math.sin(want - w.rot), Math.cos(want - w.rot)), -11 * dt, 11 * dt); w.wait -= dt; if (w.wait <= 0) { let id = w.target; if (id < 0 || q.placed[id] >= 0 || !this.fits(q, id)) { if (id >= 0 && q.placed[id] < 0) q.held[id] = 0; id = this.next(q); } if (id >= 0) { q.held[id] = 1; q.air.push({ n: this.uid++, id, from: [w.x, w.y + 1.7, w.z - 0.2], t: this.t, dur: 0.5 + CELLS[id].y * 0.055, arc: 1.4 + CELLS[id].y * 0.16, stone: w.stone }); w.carry = false; w.target = -1; w.mode = 'rest'; w.wait = 0.25 + (w.id % 3) * 0.12; this._say('toss', q.id, w.x, 1.5, w.z); } else { w.target = -1; w.mode = 'hold'; w.wait = 0.4; } } return; }
    const goal = w.path[0]; if (!goal) { if (w.mode === 'search') { w.mode = 'pick'; w.wait = 0.32; } else if (w.mode === 'bring') { w.mode = 'throw'; w.wait = 0.3; } else if (w.mode === 'flee' && this.t >= w.until) { if (w.carry) { w.mode = 'hold'; w.wait = 0.05; } else { w.mode = 'rest'; w.wait = 0.1; } } else w.walk = Math.max(0, w.walk - dt * 5); return; }
    const dx = goal[0] - w.x, dz = goal[1] - w.z, d = Math.hypot(dx, dz); let v = q.T.speed * w.pace * TUNE.repair * (1 + TUNE.help * this.lag(q)) * (w.carry ? 0.86 : 1.08) * (w.mode === 'flee' ? 1.4 : 1); for (const o of q.workers) if (o.id < w.id) { const ox = o.x - w.x, oz = o.z - w.z, l = Math.hypot(ox, oz); if (l < 0.8 && ox * dx + oz * dz > 0.3 * l * d) { v *= 0.45; break; } }
    const m = Math.min(d, v * dt); if (d > 1e-6) { w.x += dx / d * m; w.z += dz / d * m; const want = Math.atan2(dx, dz); w.rot += clamp(Math.atan2(Math.sin(want - w.rot), Math.cos(want - w.rot)), -9 * dt, 9 * dt); } if (d - m < 0.05) w.path.shift(); w.y = Math.max(0, w.y - 6 * dt); w.step += v * dt * 4.6; w.walk = Math.min(1, w.walk + dt * 6);
  }
  _bring(q, w, id) { const c = CELLS[id]; q.held[id] = 1; w.target = id; w.mode = 'bring'; w.path = [[worldX(q.s, clamp(c.u, -4.6, 4.6)) + ((w.id * 0.37) % 1 - 0.5) * 1.1, 3.5 + (w.id % 3) * 0.55]]; }
  // ---------------------------------------------------------------- Katapulte
  aim(o, siege) {
    const r = this.rng, live = Object.keys(PARTS).filter((p) => OFPART[p].some((i) => o.placed[i] >= 0 && CELLS[i].mesh !== 4)), W = siege ? { keep: 0.72, tin: 0.12, tout: 0.08, wall: 0.08 } : { tin: 0.3, wall: 0.18, tout: 0.22, keep: 0.3 }; if (!live.length) return null; let k = r.range(0, live.reduce((a, p) => a + W[p], 0)), part = live[0]; for (const p of live) { part = p; k -= W[p]; if (k <= 0) break; }
    let best = null, low = -Infinity; for (const id of OFPART[part]) if (o.placed[id] >= 0 && CELLS[id].mesh !== 4) { const c = CELLS[id], v = c.z * 0.35 + c.u * 0.18 + r.range(0, 4) + (siege ? c.y * 0.10 : c.y * 0.16); if (v > low) { low = v; best = id; } } return best === null ? null : cellPos(o.s, best);
  }
  _gun(q, dt) {
    const g = q.gun, o = this.teams[1 - q.id], r = this.rng, siege = this.phase === 'siege'; if (this.phase === 'won' || this.t < g.next) return; void dt;
    g.last = this.t; g.n++; const big = siege || g.n % 5 === 0, behind = 1 + TUNE.help * this.lag(q), to = this.aim(o, siege), miss = !siege && r.range(0, 1) < 0.07, p = miss || !to ? [o.s * r.range(6, 10), 0.3, r.range(4.2, 6.6)] : to, n = Math.max(2, Math.round(q.T.power * r.range(0.65, 1.35) * (siege ? 1.75 * TUNE.siege : (big ? 2.3 : 1) * TUNE.gun * mix(1 - TUNE.ramp, 1 + TUNE.ramp, this.t / REPAIR_END)) * (q.id ? 1 : TUNE.cats) * behind)), f = GUN(q.s);
    // Ab und zu landet ein Schuss mitten im Picknick.
    const oops = !siege && !big && this.gary.mode === 'tea' && g.n % 9 === (q.id ? 4 : 7); if (oops) { p[0] = 0; p[1] = 0.8; p[2] = 7.2; }
    this.shots.push({ n: this.uid++, by: q.id, team: o.id, t: this.t, dur: oops ? 1.15 : 1.42 + (big ? 0.12 : 0), from: [f[0] - q.s * 0.7, 3.0, f[1]], to: p, arc: oops ? 4.2 : 5.4 + (big ? 1.2 : 0), kind: g.kind, big, hit: n, miss: miss || !to, oops, spin: r.range(4, 9) }); this._say(big ? 'bigshot' : 'shot', q.id, f[0], 2, f[1], big ? 1 : 0.7);
    g.kind = q.T.ammo[r.int(0, q.T.ammo.length - 1)]; g.next = this.t + (siege ? 2.5 : q.T.reload) * r.range(0.9, 1.1);
  }
  _land(k) {
    const o = this.teams[k.team], s = o.s, p = k.to; if (k.oops) { this._oops(k.kind); this._say('thud', -1, 0, 0.5, 7, 0.7); return; } if (k.miss) { this.blast(o, p[0], p[2], 2.0); this._say('thud', o.id, p[0], 0.3, p[2], 0.8); return; }
    if (this.phase === 'won') return; const from = this.teams[k.by].s, big = k.big ? 1.5 : 1, n = this.hit(o, p, k.hit, k.dir || [-from * 4.6 * big, 1.2, 1.6], { reach: 3.4 }); this._say(k.kind === 'bomb' ? 'bomb' : k.big ? 'bighit' : 'hit', o.id, p[0], p[1], p[2], clamp(n / 14, 0.4, 1)); void s; if (p[1] < 2.2 && p[2] > 0) this.blast(o, p[0], 3.6, 1.7);
  }
  // ---------------------------------------------------------------- Gary, die Maus auf der Brücke, will nur Käse essen
  _oops(why) { const g = this.gary; if (g.mode !== 'tea' && g.mode !== 'grill') return; g.mode = 'fly'; g.t = this.t; g.why = why; g.hits++; this._say('gary', -1, 0, 1, 7); }
  _garyStep() { const g = this.gary, a = this.t - g.t; if (g.mode === 'fly' && a > 3.4) { g.mode = 'setup'; g.t = this.t; } else if (g.mode === 'setup' && a > 1.6) { g.mode = 'tea'; g.t = this.t; } }
  // ---------------------------------------------------------------- Ereignisse
  upcoming() { const p = this.plan[0]; if (this.phase !== 'war' || this.active.length) return null; if (!p) { const t = REPAIR_END - this.t; return t > 0 ? { in: t, kind: 'siege', help: false } : null; } return { in: Math.max(p.t, this.freeAt) - this.t, kind: p.kind, team: p.team, help: HELPERS.includes(p.kind) }; }
  _start(e) {
    const r = this.rng; e.t0 = this.t; e.len = LENGTH[e.kind]; e.id = this.uid++; e.seed = r.int(1, 1e6); e.k = r.range(0.88, 1.14); this.active.push(e); this.freeAt = this.t + e.len; this.log.push({ t: this.t, kind: e.kind, team: e.team }); const help = HELPERS.includes(e.kind); if (e.kind === 'dragon') e.first = r.int(0, 1); if (e.kind === 'storm') e.first = r.int(0, 1);
    for (const q of this.teams) if (e.team < 0) this._mood(q, 'panic'); else if (q.id === e.team) this._mood(q, help || e.kind === 'box' || e.kind === 'bone' ? 'cheer' : 'panic'); else this._mood(q, help ? 'calm' : 'laugh'); this.emit('event', { team: e.team, kind: e.kind, x: e.team < 0 ? 0 : TEAMS[e.team].side * CX, y: 0, z: 0, p: 1 });
  }
  _events(dt) {
    if (this.phase === 'war' && this.t >= this.freeAt && this.plan.length && this.t >= this.plan[0].t) this._start(this.plan.shift());
    if (this.phase === 'war' && this.t >= REPAIR_END && !this.active.length) { this.phase = 'siege'; this.siegeAt = this.t; this.emit('siege', { team: -1, x: 0, y: 0, z: 0, p: 1 }); for (const q of this.teams) { q.gun.next = this.t + 2.6 + q.id * 1.25 * (this.seed % 2 ? 1 : -1) + (this.seed % 2 ? 0 : 1.25); this._mood(q, 'brave'); for (const a of q.air) q.held[a.id] = 0; q.air = []; for (const w of q.workers) if (w.mode !== 'fly' && w.mode !== 'dizzy') { this._free(q, w); w.mode = 'flee'; w.until = 1e9; w.path = [[q.s * (4.6 + (w.id % 4) * 1.15), 7.4 + (w.id >> 2) * 0.95]]; } } }
    for (const e of this.active) this._run(e, this.t - e.t0, dt); this.active = this.active.filter((e) => this.t - e.t0 < e.len);
  }
  /** Der König läuft zu seinem Einsatz und zurück. */
  _errand(q, a, go, back, to, dt, face) { const c = q.king, p = PODIUM(q.s), run = 1.15; if (a < go) return; if (a >= back + run) { if (c.busy) { c.busy = false; c.x = p[0]; c.z = p[1]; c.y = 0.72; c.rot = -q.s * 0.45; } return; } const k = smooth((a - go) / run) * (1 - smooth((a - back) / run)), on = a < go + run || a > back, d = a > back ? -1 : 1, want = on ? Math.atan2((to[0] - p[0]) * d, (to[1] - p[1]) * d) : face; c.busy = true; c.x = mix(p[0], to[0], k); c.z = mix(p[1], to[1], k); c.y = 0.72 * (1 - smooth(k * 7)); c.walk = on ? 1 : Math.max(0, c.walk - dt * 6); if (on) c.step += dt * 13; c.rot += clamp(Math.atan2(Math.sin(want - c.rot), Math.cos(want - c.rot)), -8 * dt, 8 * dt); }
  /** Stein durch die Luft auf den nächsten freien Platz (Helfer). */
  _gift(q, from, dur, arc, how) { const id = this.next(q); if (id < 0) return; q.held[id] = 1; q.air.push({ n: this.uid++, id, from, t: this.t, dur, arc, stone: id }); this._say(how, q.id, from[0], from[1], from[2], 0.6); }
  _top(q, part) { let y = -1; for (const id of OFPART[part]) if (q.placed[id] >= 0 && CELLS[id].mesh === 0) y = Math.max(y, CELLS[id].y); return y; }
  _run(e, a, dt) {
    const hit = (x) => a >= x && a - dt < x, q = this.teams[Math.max(0, e.team)], s = q.s, r = this.rng, M = C.motion[e.kind], n = Math.max(2, Math.round(e.n * (e.k || 1) * TUNE.event)); if (this.phase === 'won') return;
    if (e.kind === 'goat') {
      if (hit(0.2)) this._say('goat', q.id, s * 17, 2, 1); if (hit(1.2)) this.scare(q, s * (CX + 5), 4, 7, 6); for (const [i, x] of C.RAMS.entries()) { if (hit(x - 0.95)) this._say('gallop', q.id, s * 17, 1, 1); if (hit(x)) { const c = [s * (CX + 5.4 - i * 1.0), 1.0 + i * 0.35, 1.2]; this.hit(q, c, n + i * 2, [-s * 7, 2.4, 2.4], { reach: 5 }); this._say('ram', q.id, c[0], 1, 1); } } if (hit(9.4)) this._say('goat', q.id, s * 17, 2, 1, 0.8);
    } else if (e.kind === 'mole') {
      if (hit(0.1)) this._say('dig', q.id, s * 4, 0, 2); if (hit(2.6)) this.scare(q, worldX(s, 4), 3, 5, 4.5); if (hit(3.4)) { const p = [worldX(s, 4), 0.2, 1]; this.hit(q, p, n + 4, [-s * 0.6, 8.5, 2.0], { part: 'tin', reach: 4 }); this.hit(q, [worldX(s, 2.2), 1, 1], 6, [s * 1, 6, 3]); this._say('mole', q.id, p[0], 1, 1); } if (hit(5.6)) this._say('squeak', q.id, worldX(s, 4), 2, 2, 0.6); if (hit(8.2)) this._say('dig', q.id, worldX(s, 4), 0, 2, 0.6);
    } else if (e.kind === 'storm') {
      if (hit(0.1)) this._say('rumble', -1, 0, 9, -8); e.bolts = e.bolts || []; C.BOLTS.forEach((x, i) => { if (!hit(x)) return; const o = this.teams[(i + e.first) % 2], part = ['tout', 'keep', 'tin', 'keep'][Math.floor(i / 2) % 4]; let top = null; for (const id of OFPART[part]) if (o.placed[id] >= 0 && (!top || CELLS[id].y > CELLS[top.id].y || (CELLS[id].y === CELLS[top.id].y && r.range(0, 1) > 0.6))) top = { id }; const p = top ? cellPos(o.s, top.id) : [o.s * CX, 1, 0]; e.bolts.push({ t: this.t, to: p, team: o.id }); this.hit(o, p, n + 1, [r.range(-2, 2), 4.5, 3], { reach: 4 }); this._say('bolt', o.id, p[0], p[1], p[2]); this.blast(o, p[0], 4, 1.6); }); if (hit(6.3)) { e.gary = this.t; this._oops('storm'); this._say('bolt', -1, 0, 1, 7, 0.6); }
    } else if (e.kind === 'box' || e.kind === 'bone') {
      const o = this.teams[1 - q.id]; if (hit(0.2)) this._say('gift', q.id, 0, 1, 6); if (hit(1.15)) this._oops('gift'); if (hit(5.4)) this.scare(q, s * CX, 5, 9, 1.4); if (hit(C.POP - 1.1)) this._say('shake', q.id, s * CX, 1, 5); if (hit(C.POP)) { this._say('pop', q.id, s * CX, 2, 5); this._mood(q, 'panic'); this._mood(o, 'laugh'); this.scare(q, s * CX, 5, 9, 5); }
      [[0.2, 'wall', 2], [0.95, 'tin', 2], [1.7, 'tout', 3], [2.5, 'keep', 6], [3.3, 'keep', 3]].forEach(([x, part, y]) => { if (!hit(C.POP + x)) return; const P = PARTS[part], p = [worldX(s, P.u + (part === 'keep' ? 1.2 : 0)), Math.min(y, Math.max(0, this._top(q, part))) * BH + 0.4, P.z + (part === 'wall' ? 0 : 1)]; this.shots.push({ n: this.uid++, by: o.id, team: q.id, t: this.t, dur: 0.72, from: [s * CX, 3.0, 5.6], to: p, arc: 1.7, kind: 'bomb', big: false, hit: n, dir: [r.range(-2, 2), 3.2, 4.2], spin: 7 }); this._say('toss', o.id, s * CX, 3, 5); });
    } else if (HELPERS.includes(e.kind)) {
      if (hit(0.2)) this._say(e.kind, q.id, s * 15, 4, 2); const m = Math.round(e.n * e.k); e.count = m; for (let i = 0; i < m; i++) if (hit(C.FIRSTGIFT + i * C.GIFTGAP)) { const p = M(e, a, i % (e.kind === 'storks' ? 4 : 3), s); this._gift(q, [p[0], p[1] + (e.kind === 'storks' ? -1.2 : 1.0), p[2]], e.kind === 'storks' ? 0.8 : 1.05, e.kind === 'storks' ? 0.4 : 3.2, e.kind === 'storks' ? 'drop' : 'slap'); }
    } else if (e.kind === 'kitten') {
      if (hit(0.8)) this._say('bigmeow', q.id, s * 13, 6, -6); if (hit(2.4)) this.scare(q, s * CX, 4, 9, 6); if (hit(4.7)) { const y = Math.max(1, Math.min(3, this._top(q, 'tout') - 3)); if (this._top(q, 'tout') > 3) this.topple(q, 'tout', y, [s * 0.35, 1]); else this.hit(q, [worldX(s, -4), 1, 1], n, [0, 2, 5]); this.settle(q, [0, 1, 1]); this._say('paw', q.id, worldX(s, -4), 4, 1); }
      if (hit(7.7)) { const y = this._top(q, 'keep'); if (y > 5) { this.topple(q, 'keep', y - 4, [s * 0.5, 1]); this.settle(q, [0, 1, 1]); } else this.hit(q, [s * CX, y * BH, -2], n + 6, [0, 2, 6]); this._say('paw', q.id, s * CX, 7, -2); } this._errand(q, a, 7.6, 12.2, [s * (CX - 1.6), 8.6], dt, 2.9); if (hit(9.2)) { this._mood(q, 'brave'); this._say('bark', q.id, s * CX, 1, 8); } if (hit(10.4)) { this._say('eek', q.id, s * 13, 7, -6); this._mood(this.teams[1 - q.id], 'panic'); }
    } else if (e.kind === 'puppy') {
      if (hit(0.3)) this._say('bigbark', q.id, s * 16, 3, 8); if (hit(1.2)) this.scare(q, s * CX, 5, 9, 8); for (let i = 0; i < 9; i++) if (hit(C.WAG + i * 0.62)) { const part = i % 2 ? 'tin' : 'tout', top = this._top(q, part), P = PARTS[part]; this.hit(q, [worldX(s, P.u - Math.sign(P.u) * 0.7), clamp(top - 1.6 - (i % 3), 0, 6) * BH + 0.4, 1.8], n + 1, [i % 2 ? -s * 5 : s * 5, 1.8, 0.8], { reach: 3.6 }); this._say('wag', q.id, worldX(s, P.u), 3, 2, 0.8); }
      this._errand(q, a, 8.0, 12.2, [s * (CX - 5.6), 8.9], dt, -s * 0.9); if (hit(9.3)) { this._mood(q, 'brave'); this._say('fetch', q.id, s * 6, 2, 9); } if (hit(10.3)) this._say('bigbark', q.id, s * 10, 3, 7, 0.7);
    } else if (e.kind === 'snow') {
      if (hit(0.2)) this._say('roll', -1, 0, 5, -20); if (hit(2.6)) for (const o of this.teams) this.scare(o, o.s * CX, 4, 9, 3.4); if (hit(C.SNOWHIT)) for (const o of this.teams) { const y = clamp(this._top(o, 'keep') - 5, 1, 5); this.hit(o, [o.s * CX, y * BH, -3.6], n, [r.range(-2, 2), 4, 6.5], { reach: 6 }); this._say('snowhit', o.id, o.s * CX, 3, -3); this._oops('snow'); } if (hit(C.SNOWHIT + 0.45)) for (const o of this.teams) { this.hit(o, [o.s * CX, 1.6, 1], 9, [r.range(-3, 3), 4, 6], { part: 'wall', reach: 5 }); this.blast(o, o.s * CX, 4.4, 3.2, 6); }
    } else if (e.kind === 'dragon') {
      if (hit(0.3)) this._say('roar', -1, 0, 9, -14); if (hit(2.8)) for (const o of this.teams) this.scare(o, o.s * CX, 4, 9, 8.5); for (const w of [0, 1]) { const o = this.teams[(w + e.first) % 2], T0 = C.FIRE[w]; if (hit(T0 - 0.5)) this._say('flame', o.id, o.s * CX, 5, 0); for (let i = 0; i < 6; i++) if (hit(T0 + i * 0.4)) { const u = -4.4 + i * 1.76, part = u < -2.4 ? 'tout' : u > 2.4 ? 'tin' : 'keep', top = Math.max(1, this._top(o, part)); this.hit(o, [worldX(o.s, u), top * BH, PARTS[part].z], n, [r.range(-1, 1), 3, 4], { reach: 4 }); this._say('burn', o.id, worldX(o.s, u), 4, 0, 0.6); } }
      if (hit(12.2)) { const g = this.gary; if (g.mode !== 'fly') { g.mode = 'grill'; g.t = this.t; } e.toast = this.t; this._say('flame', -1, 0, 1, 7, 0.4); } if (hit(13.4)) this._say('garyhappy', -1, 0, 1, 7);
    }
  }
  // ---------------------------------------------------------------- Fahne und Ende
  /** Die Fahne steht auf der höchsten Lage des Bergfrieds, die noch mindestens drei Steine hat. */
  _flag(q, dt) {
    const f = q.flag; if (f.down) { f.fall = Math.min(1, (f.fall || 0) + dt * 1.1); f.y = Math.max(0.05, f.y - (f.vy += G * dt) * dt); return; } const n = new Array(LEVELS).fill(0); for (const id of OFPART.keep) if (q.placed[id] >= 0 && CELLS[id].mesh === 0) n[CELLS[id].y]++; let L = -1; for (let y = 10; y >= 0; y--) if (n[y] >= 3) { L = y; break; }
    let best = null, low = 1e9; if (L >= 0) for (const id of OFPART.keep) { const c = CELLS[id]; if (c.y === L && c.mesh === 0 && q.placed[id] >= 0) { const d = Math.abs(c.u) + Math.abs(c.z + 3) * 0.9; if (d < low) { low = d; best = c; } } } const top = best ? (best.y + 1) * BH : 0, tx = best ? worldX(q.s, best.u) : f.x, tz = best ? best.z : f.z; f.level = L + 1; f.x += (tx - f.x) * Math.min(1, dt * 5); f.z += (tz - f.z) * Math.min(1, dt * 5); if (f.y > top + 0.01) { f.vy += G * dt; f.y = Math.max(top, f.y - f.vy * dt); if (f.y === top) { if (f.vy > 2.5) this._say('flagdrop', q.id, f.x, f.y, f.z, 0.6); f.vy = 0; } } else { f.vy = 0; f.y += Math.min(top - f.y, 2.2 * dt); }
    if (this.phase === 'siege' && L < 1) { f.down = true; f.vy = 0; f.fell = this.t; this._win(this.teams[1 - q.id]); }
  }
  _win(q) { if (this.phase === 'won') return; this.phase = 'won'; this.winner = q.id; this.wonAt = this.t; const o = this.teams[1 - q.id]; this._mood(q, 'win'); this._mood(o, 'lose'); for (const [x, m] of [[q, 'party'], [o, 'sad']]) for (const w of x.workers) { this._free(x, w); w.mode = w.mode === 'fly' ? 'fly' : m; w.rot = 0; } this._say('win', q.id, q.s * CX, 8, 0); }
  step(dt) {
    this.t += dt; this._events(dt); for (const q of this.teams) this._gun(q, dt);
    for (const k of this.shots) if (!k.done && this.t >= k.t + k.dur) { k.done = true; k.at = this.t; this._land(k); } if (this.shots.length && this.t - this.shots[0].t > 4) this.shots = this.shots.filter((k) => this.t - k.t <= 4);
    this._chunks(dt); for (const q of this.teams) {
      for (const w of q.workers) this._worker(q, w, dt); for (const a of q.air) if (!a.done && this.t >= a.t + a.dur) { a.done = true; let id = a.id; if (q.placed[id] >= 0 || !this.fits(q, id) || this.t < q.quiet[CELLS[id].part]) { if (q.placed[id] < 0) q.held[id] = 0; id = this.next(q); } if (id >= 0 && this.phase === 'war') this.set(q, id); else { const p = cellPos(q.s, a.id); if (q.placed[a.id] < 0) q.held[a.id] = 0; if (this.rubble) this.rubble.add(q, a.stone, [p[0], p[1] + 0.6, p[2]], [0, 1, 3]); } } q.air = q.air.filter((a) => !a.done); this._flag(q, dt); q.low = Math.min(q.low, this.share(q));
    }
    this._garyStep(); if (this.rubble) this.rubble.step(dt);
    if (this.phase !== 'won') { const d = this.teams[0].count - this.teams[1].count, l = d > 4 ? 0 : d < -4 ? 1 : this.lead; if (l !== this.lead) { if (this.lead >= 0) { this.leads++; this.emit('lead', { team: l, x: TEAMS[l].side * CX, y: 0, z: 0, p: 1 }); } this.lead = l; this.leadAt = this.t; } }
  }
  check() {
    const errors = []; for (const q of this.teams) { let n = 0; const d = this.support(q, new Uint8Array(TOTAL)); for (const c of CELLS) { if (q.placed[c.id] < 0) continue; n++; if (d[c.id] === 99) errors.push(`${q.T.name}: Stein ${c.id} (${c.part} ${c.u},${c.y},${c.z}) schwebt`); } if (n !== q.count) errors.push(`${q.T.name}: Zählung ${q.count} statt ${n}`); if (q.workers.length !== CARRIERS) errors.push('Truppzahl'); for (const w of q.workers) if (![w.x, w.y, w.z].every(Number.isFinite) || w.y < -0.5 || w.y > 14) errors.push(`${q.T.name}: Träger ${w.id} außerhalb`); if (!Number.isFinite(q.flag.y)) errors.push('Fahne'); }
    return errors;
  }
  /** Fingerabdruck der Regeln; die Trümmer gehören nicht dazu. */
  digest() { return [this.t.toFixed(4), this.rng.s, this.phase, this.lead, this.winner, this.plan.length, this.gary.hits, ...this.teams.map((q) => [q.count, q.lost, q.fixed, q.flag.y.toFixed(3), q.workers.map((w) => [w.x.toFixed(3), w.y.toFixed(3), w.z.toFixed(3), w.mode].join(':')).join(','), Array.from(q.placed, (v) => (v >= 0 ? 1 : 0)).join('')].join(';'))].join('|'); }
}
/** Ort eines Steins im kippenden Turmstück: p relativ zum Drehpunkt. */
C.swing = (k, p) => { const a = p[0] * k.dir[0] + p[2] * k.dir[1], c = Math.cos(k.th), s = Math.sin(k.th), b = a * c + p[1] * s; return [k.pivot[0] + p[0] + (b - a) * k.dir[0], k.pivot[1] + p[1] * c - a * s, k.pivot[2] + p[2] + (b - a) * k.dir[1]]; };
Object.assign(C, { War, TEAMS, CELLS, PARTS, MESH, TOTAL, RING, OFPART, BELOW, CX, BH, G, CARRIERS, REPAIR_END, WARN, PLAN, LENGTH, HELPERS, cellPos, worldX, at, PODIUM, GUN, QUARRY });

// ---------------------------------------------------------------- Wege der Ereignisse (Regeln und Bild lesen dieselben)
Object.assign(C, { RAMS: [3.6, 6.1, 8.6], BOLTS: [2.6, 3.6, 4.7, 5.6, 7.4, 8.3, 9.4, 10.3], POP: 6.7, FIRSTGIFT: 3.0, GIFTGAP: 0.4, WAG: 3.3, SNOWHIT: 4.3, FIRE: [4.4, 8.4] });
const bell = (a, b, c, d, t) => Math.min(smooth((t - a) / (b - a)), smooth((d - t) / (d - c)));
C.bell = bell;
C.motion = {
  /** Abstand des Ziegenkopfs zur Burg und ob sie rennt. */
  goat: (e, a) => { const R = C.RAMS; let d = mix(15, 6, smooth(a / 2.4)), run = a < 2.4 ? 0.6 : 0; for (let i = 0; i < 3; i++) { const x = R[i], from = i ? 5.2 : 6; if (a >= x - 1 && a < x) { const u = a - x + 1; d = from * (1 - u * u); run = 1; } else if (a >= x && a < (i < 2 ? R[i + 1] - 1 : 99)) { const u = clamp((a - x - 0.35) / 0.95, 0, 1); d = 5.2 * smooth(u) - i * 0.2; run = u > 0 && u < 1 ? 0.5 : 0; } } if (a > 10.4) { d = 5.2 + (a - 10.4) * 7; run = 1; } return { d, run, away: a > 10.4 }; },
  /** Welle im Boden: Weg von der Mitte unter den inneren Turm. */
  mole: (e, a, s) => { const k = smooth(a / 3.2); return [mix(s * 2.2, worldX(s, 4), k), mix(6.4, 1.2, k)]; },
  gift: (e, a, s) => { const k = smooth(a / 4.8), x = mix(-s * 6.5, s * CX, k); return [x, 5.6 + 1.6 * Math.exp(-((x / 3.4) ** 2)), k > 0 && k < 1 ? 1 : 0]; },
  storks: (e, a, i, s) => { const g = i * 0.9, k = smooth((a - g * 0.6) / 3.0), out = smooth((a - 11.2 + g * 0.2) / 1.8); return [s * (CX + mix(17, -3.6 + i * 2.3, k)) + s * out * 18, 10.6 + 0.4 * Math.sin(a * 2 + i) + (1 - k) * 4 + out * 5, 1.6 - i * 0.8]; },
  beavers: (e, a, i, s) => { const k = smooth(a / 2.6), out = smooth((a - 11.6) / 1.8); return [s * (CX + mix(11, -2.7 + i * 2.7, k) + out * 12), 0, 8.0 + (i % 2) * 0.5]; },
  kitten: (e, a) => ({ up: smooth(a / 2.2) * (1 - smooth((a - 11.0) / 1.3)), push: Math.max(bell(3.7, 4.6, 5.0, 5.8, a), 0), push2: bell(6.7, 7.6, 8.0, 8.8, a), scared: smooth((a - 10.3) / 0.25) }),
  puppy: (e, a, s) => { const k = smooth(a / 2.3), out = clamp((a - 10.7) / 2.6, 0, 1); return { x: s * mix(CX + 13, CX, k) + -s * out * out * 26, z: 7.6 + 0.8 * out, sit: smooth((a - 2.3) / 0.5) * (1 - smooth((a - 10.3) / 0.35)), run: a < 2.3 || a > 10.7 ? 1 : 0, wag: smooth((a - 2.6) / 0.6) * (1 - smooth((a - 9.4) / 0.6)), out }; },
  snow: (e, a, s) => { const k = clamp(a / C.SNOWHIT, 0, 1), z = mix(-46, -4.6, k * k * 0.55 + k * 0.45), b = a - C.SNOWHIT; return { x: s * (CX + 6 * (1 - k)), z: b > 0 ? -4.6 + b * 13 : z, r: mix(0.6, 2.7, k), y: C.hillY ? 0 : 0, gone: smooth((b - 0.35) / 0.35) }; },
  /** Drache: Ort, Blickrichtung (yaw) und Schräglage. */
  dragon: (e, a) => { const f = e.first ? 1 : -1, P = [[0, f * 34, 21, -46], [2.8, f * 21, 13.5, -10], [4.2, f * 17.6, 11.6, 2.2], [6.8, f * 5.4, 11.4, 2.6], [8.2, -f * 5.4, 11.6, 2.2], [10.8, -f * 17.6, 11.6, 2.4], [12.4, -f * 12, 9.2, 4.5], [13.4, -f * 1, 12, -2], [15, f * 22, 25, -40]]; let i = 0; while (i < P.length - 2 && a > P[i + 1][0]) i++; const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], u = clamp((a - p1[0]) / (p2[0] - p1[0]), 0, 1), cr = (k) => { const v0 = (p2[k] - p0[k]) / Math.max(0.1, p2[0] - p0[0]) * (p2[0] - p1[0]), v1 = (p3[k] - p1[k]) / Math.max(0.1, p3[0] - p1[0]) * (p2[0] - p1[0]), t2 = u * u, t3 = t2 * u; return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + u) * v0 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * v1; }; return [cr(1), cr(2), cr(3)]; },
};
})();
