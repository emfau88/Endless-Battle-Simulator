/*
 * 8 Animals, 1 Mountain · Regeln des Wettkletterns (nur Simulation, nur Seed-Zufall).
 *
 * Der ganze Lauf wird beim Anlegen einmal durchgerechnet und Schritt für Schritt aufgezeichnet; Bild und Ton lesen danach nur noch
 * die Spuren. So sieht jeder Zeitpunkt nach einem Sprung genauso aus, und Blicke voraus kosten nichts.
 *
 * Niemand scheidet aus. In jeder Zone hat ein anderes Tier Heimvorteil, wer zurückliegt, klettert etwas schneller. Ereignisse kommen
 * nach festem Plan, sobald der Erste eine Stelle erreicht. Kurz vor dem Gipfel wacht der Berg auf und niest alle wieder hinunter.
 * Auf der letzten Rampe liegt GARYs Käse: Wer dort als Erster ankommt, rutscht aus.
 */
(function () {
'use strict';
const { RNG, DT } = EBS, { clamp, hashSeed, fnv1a } = EBS.util, M = EBS.Summit, { smooth, mix, LEDGES, TOP, N, point, ledgeAt, zoneAt, sOn, sAt, ZONES } = M;
/** Reihenfolge = Heimatzone. */
const ANIMALS = [
  { name: 'MOJO', kind: 'MONKEY', trait: 'KING OF THE JUNGLE' }, { name: 'HOPS', kind: 'FROG', trait: 'NOT AFRAID OF WATER' }, { name: 'BAO', kind: 'PANDA', trait: 'POWERED BY SNACKS' }, { name: 'BANDIT', kind: 'RACCOON', trait: 'TRUST NOBODY' },
  { name: 'GUS', kind: 'GOAT', trait: 'WALLS ARE FLOORS' }, { name: 'PEANUT', kind: 'ELEPHANT', trait: 'WIND? WHAT WIND?' }, { name: 'WADDLES', kind: 'PENGUIN', trait: 'SLIDES UPHILL' }, { name: 'SPEEDY', kind: 'SLOTH', trait: 'VERY SLOW. VERY LUCKY.' },
];
const A = ANIMALS.length, SPEEDY = 7, PEANUT = 5, BAO = 2, HOPS = 1, MOJO = 0, BANDIT = 3, GUS = 4, WADDLES = 6;
/** Stellgrößen: pace Grundtempo, home Heimvorteil, rubber Aufholhilfe, ahead wie stark ein großer Vorsprung bremst, noise Tagesform, thin dünne Luft am Gipfel, sloth Tempo des Faultiers. */
/** Tiefe auf der letzten Stufe je Tier (−1 hinten an der Wand … 1 vorn) */
const DEPTH = [0.35, 0.95, -0.6, -0.05, -0.3, -0.95, 0.7, 0.1];
const TUNE = (M.TUNE = { pace: 3.3, home: 0.18, rubber: 0.58, ahead: 1.3, noise: 0.2, thin: 0.72, sloth: 0.86, fall: 1, tired: 0.016, brake: 0.032, brakeAt: 5, tight: 0.09, tightAt: 2.2, end: 26 });
/** Eine Schwerkraft für alle Flüge: Scheitel und Dauer folgen aus Höhe und Schwung. */
const G = 22, HOP = 0.62, flight = (h, up) => { const a = up + Math.max(0, h), b = a - h, p = Math.sqrt(a), q = Math.sqrt(b); return { a, b, k: p / (p + q), dur: (p + q) * Math.sqrt(2 / G) }; };
/** Grundtempo je Tier, damit am Ende alle ähnlich oft gewinnen (gemessen mit scripts/summit-casting.mjs). */
const BASE = (M.BASE = [0.968, 0.951, 1.006, 1.017, 0.916, 0.913, 1.027, 1.202]), LAST = (M.LAST = [1.003, 1.036, 1.038, 1.039, 1.002, 1.035, 1.008, 0.798]);
/** Neigung zu Zonen außerhalb der Heimat: Tier → Zone → Aufschlag. */
const TASTE = [[0, 0, 0.05, 0.04, 0, -0.06, -0.1, 0], [0.03, 0, 0, 0, -0.04, 0, -0.08, 0], [0.04, -0.05, 0, 0.05, -0.05, 0, 0, 0], [0, 0, 0.04, 0, 0.02, -0.04, -0.03, 0], [-0.05, -0.07, 0, 0.03, 0, 0.03, 0, 0.02], [-0.03, 0.04, -0.04, 0, -0.06, 0, -0.03, 0], [-0.08, 0.05, -0.04, -0.03, -0.05, 0, 0, 0.03], [0, 0, 0, 0, 0, 0, 0, 0]];
const WAIT = 5.2, WARN = 9, PARTY = 12, END = 21, TAIL = PARTY + END + 1;
/** Fester Plan: Ereignis, Stelle (Fortschritt des Ersten), Dauer. */
const PLAN = [
  { kind: 'gorilla', at: () => sOn(1, 8), len: 14 }, { kind: 'flood', at: () => sAt(5, 0.4), len: 12.5 }, { kind: 'gary', n: 0, wait: 6.5, at: () => 0, len: 6.4 }, { kind: 'toad', at: () => sAt(7, 0.75), len: 12.5 }, { kind: 'bees', at: () => sAt(9, 0.35), len: 13 }, { kind: 'quake', at: () => sAt(11, 0.6), len: 5.5 }, { kind: 'skunk', at: () => sAt(13, 0.3), len: 13.5 },
  { kind: 'eagle', at: () => sAt(16, 0.7), len: 15 }, { kind: 'rocks', at: () => sAt(19, 0.2), len: 12 }, { kind: 'storm', at: () => sAt(22, 0.3), len: 15 }, { kind: 'gary', n: 1, wait: 6.5, at: () => 0, len: 6.4 }, { kind: 'snore', at: () => sAt(24, 0.45), len: 11 }, { kind: 'yeti', at: () => sAt(27, 0.1), len: 22 },
  { kind: 'gary', n: 2, wait: 6.5, at: () => 0, len: 6.4 }, { kind: 'wake', at: () => sAt(31, 0.62), len: 15 }, { kind: 'hiccup', at: () => sAt(31, 0.25), len: 5 }, { kind: 'hiccup', at: () => sAt(33, 0.1), len: 5 },
];
const GUSTS = [3.0, 6.4, 9.8], GUST = 1.9, BOLT = 8.75, SNEEZE = 8.2, ROAR = 11.2, SLIDE = 12.8, BREATH = [[1.2, 2.9], [3.3, 5.0], [5.6, 7.3], [7.7, 9.4]], PSST = 3.1, GULPS = [2.5, 4.1, 5.7], BURP = 8.4, HIVE = 1.5;
Object.assign(M, { SOFT: new Set(['leaf', 'stone', 'snow', 'bird', 'hoot', 'breeze']), GUSTS, GUST, BOLT, SNEEZE, ROAR, SLIDE, BREATH, PSST, HIVE, GULPS, BURP });
/** Feste Stellen am Weg: Hilfen und Fallen je Zone, p = Wirkung je Tier, sonst d. */
const SPOTS = [];
{ const put = (k, x, kind) => { const L = LEDGES[k]; SPOTS.push({ k, x, s: sOn(k, x), kind, dir: L.dir }); }; const near = (k, d) => LEDGES[k].xb - LEDGES[k].dir * d;
  for (const [k, d] of [[1, 8], [3, 6], [4, 9]]) put(k, near(k, d), 'vine'); for (const k of [5, 6, 7, 8]) put(k, LEDGES[k].dir * 0.4, 'stream'); for (const [k, d] of [[9, 7], [11, 6.5], [12, 8]]) put(k, near(k, d), 'bend'); for (const [k, d] of [[13, 7], [15, 8], [16, 6]]) put(k, near(k, d), 'shroom'); for (const [k, d] of [[17, 7], [18, 9], [20, 7]]) put(k, near(k, d), 'crack'); for (const k of [22, 24]) put(k, near(k, 6), 'puddle'); for (const [k, d] of [[26, 9], [27, 12], [29, 9], [30, 12]]) put(k, near(k, d), 'slick'); SPOTS.sort((a, b) => a.s - b.s); }
const LUCK = { vine: [[0, 0.95]], bend: [[2, 0.85]], shroom: [[3, 0.75], [1, 0.5]], crack: [[4, 0.7]], stream: [[1, 0], [5, 0.02]], puddle: [[5, 0]], slick: [[6, 0.75]] }, DEF = { vine: 0.2, bend: 0.24, shroom: 0.24, crack: 0.14, stream: 0.13, puddle: 0.2, slick: 0.3 };
const chance = (kind, id) => { const f = LUCK[kind].find((q) => q[0] === id); return f ? f[1] : DEF[kind]; };

/** Klang der Schritte und Naturlaute je Zone. */
const FEET = ['leaf', 'leaf', 'leaf', 'leaf', 'stone', 'stone', 'snow', 'snow'], CALLS = ['bird', 'bird', 'bird', 'hoot', 'breeze', 'breeze', 'breeze', 'breeze'];
/** Hier liegt der Käse: kurz hinter GARYs Platz auf der letzten Rampe. */
const CHEESE = sOn(N - 1, M.GARY[0] + 1.35);

class Race {
  constructor(seed) {
    this.seed = seed >>> 0; this.rng = new RNG(hashSeed('summit', this.seed)); this.t = 0; this.step = 0; this.log = []; this.sounds = []; this.calls = 3; this.acts = [{ kind: 'go', a: -1, t: -1, dur: 0 }]; this.next = 0; this.quiet = 0; this.leads = 0; this.leader = -1; this.leadAt = 0; this.order = []; this.winner = -1; this.wonAt = -1; this.falls = 0; this.leadLog = []; this.touches = ANIMALS.map(() => []); this.moments = []; this.cheese = null; this.gap = 0;
    const r = this.rng, lanes = [-0.85, 0.3, -0.35, 0.8, 0.0, 0.55, -0.6, 0.12];
    this.a = ANIMALS.map((_, id) => ({ id, s: 6.4 - ((id * 3) % 8) * 0.85, lane: lanes[id], base: lanes[id], mode: 'go', act: 0, until: 0, boost: 1, boostEnd: 0, boostKind: '', hop: -9, phase: id * 1.3, seedA: r.range(0, 90), seedB: r.range(0, 90), spot: 0, done: -1, falls: 0, lifts: 0, coco: 0, yaw: 0, best: 0 })); for (const a of this.a) { while (a.spot < SPOTS.length && SPOTS[a.spot].s <= a.s) a.spot++; }
    this.run();
  }
  emit(type, d = {}) { this.sounds.push({ step: this.step, type, x: d.x || 0, p: d.p === undefined ? 1 : d.p, c: d.c === undefined ? -1 : d.c }); }
  say(type, a, p = 1) { this.emit(type, { x: a.x === undefined ? 0 : a.x, p, c: a.id }); }
  // ---------------------------------------------------------------- Aktionen
  act(a, kind, dur, data = {}) { const e = { kind, a: a.id, t: this.t, dur, ...data }; this.acts.push(e); a.act = this.acts.length - 1; a.mode = kind; a.until = this.t + dur; a.cur = e; return e; }
  /** Bodenkontakt nach Flug oder Hüpfer; p = Wucht. Nur für Bild und Staub. */
  touch(a, p, t = this.t, hop = false) { this.touches[a.id].push({ t, p, hop }); }
  hop(a) { if (this.t - a.hop < HOP) return; a.hop = this.t; this.touch(a, 0.35, this.t + HOP, true); }
  free(a) { a.mode = 'go'; a.act = 0; a.cur = null; }
  boost(a, kind, mult, dur) { a.boost = mult; a.boostEnd = this.t + dur; a.boostKind = kind; a.boostAt = this.t; }
  /** Flug von hier nach s1: Bogen up, Schwung nach vorn out, danach Zustand then. */
  fly(a, s1, dur, o = {}) { const lane = a.lane, p0 = [a.x, a.y, a.z], q = point(s1, lane), up = o.up === undefined ? 1.5 : o.up, F = up > 0 && o.why !== 'vine' ? flight(q.y - a.y, up) : null; this.act(a, o.kind || 'air', F ? F.dur : dur, { F, from: p0, to: [q.x, q.y, q.z], s0: a.s, s1, up, out: o.out === undefined ? 1.2 : o.out, spin: o.spin === undefined ? 1 : o.spin, why: o.why || '', then: o.then || null, thenDur: o.thenDur || 0 }); a.seenTo = s1; }
  /** Sturz um n Absätze: Landung an derselben Stelle weiter unten. */
  drop(a, n, why, dizzy = 1.6) { const k = Math.max(0, ledgeAt(a.s) - n), s1 = Math.max(2, sOn(k, clamp(a.x, -Math.abs(LEDGES[k].xb || 9) + 1, Math.abs(LEDGES[k].xb || 9) - 1))); this.falls++; a.falls++; this.fly(a, Math.min(s1, a.s), 0.75 + 0.33 * n, { up: 1.6, out: 2.0, spin: 1 + n, why, then: 'dizzy', thenDur: dizzy }); this.say('fall', a, Math.min(1, 0.6 + 0.2 * n)); }
  back(a, d, why, dizzy = 1.1) { this.fly(a, Math.max(2, a.s - d), 0.62, { up: 1.3, out: 0.6, spin: 1, why, then: 'dizzy', thenDur: dizzy }); this.say('bonk', a); }
  lift(a, s1, why, dur = 1.15, o = {}) { a.lifts++; this.fly(a, Math.min(s1, TOP - 14), dur, { up: 2.4, out: 0.8, spin: 1, why, ...o }); }
  // ---------------------------------------------------------------- Lauf
  form(a) { const t = this.t; return 1 + TUNE.noise * (0.6 * Math.sin(t * 0.21 + a.seedA) + 0.4 * Math.sin(t * 0.47 + a.seedB)); }
  pace(a, ref) {
    const z = zoneAt(a.s), id = a.id; let v = TUNE.pace * (this.final ? LAST : BASE)[id] * (1 + (z === id && z < 7 ? TUNE.home * (this.final ? 0.1 : 1) : 0) + TASTE[id][z]) * this.form(a); if (id === SPEEDY) v *= z === 7 ? 0.98 : TUNE.sloth; if (z === 7 && id !== SPEEDY) v *= TUNE.thin;
    const lag = clamp((ref - a.s) / 70, -TUNE.ahead, 1); if (this.final) v *= clamp(1 + 0.75 * clamp((ref - a.s) / TUNE.end, -0.6, 0.6), 0.6, 1.5); else v *= 1 + TUNE.rubber * lag; if (a.s === this.top) v *= 1 - (this.final ? clamp((this.gap - TUNE.tightAt) * TUNE.tight, 0, 0.42) : clamp((this.gap - TUNE.brakeAt) * TUNE.brake, 0, 0.45)); if (M.segAt(a.s).kind === 'climb') v *= id === GUS || id === MOJO ? 0.8 : 0.66; if (this.t < a.boostEnd) v *= a.boost;
    // Wer lange führt, wird müde
    if (id === this.leader && !this.final) v *= 1 - clamp((this.t - this.leadAt - 14) * TUNE.tired, 0, 0.4);
    // Platz lassen: hinter einem Läufer in derselben Spur kurz bremsen, über Liegende springen
    for (const b of this.a) if (b !== a && b.done < 0) { const d = b.s - a.s; if (d <= 0 || d > 1.5 || Math.abs(b.lane - a.lane) > 0.6) continue; if (b.mode === 'go') v *= 0.80 + 0.13 * d; else if (['dizzy', 'cough', 'wobble', 'zap', 'buried'].includes(b.mode) && M.segAt(a.s).kind === 'walk') this.hop(a); } return v;
  }
  tick() {
    const dt = DT, live = this.a.filter((a) => a.done < 0), ref = live.length ? live.reduce((q, a) => q + a.s, 0) / live.length : TOP, front = live.map((a) => a.s).sort((x, y) => y - x); this.top = front[0]; this.gap = front.length > 1 ? front[0] - front[1] : 0;
    // Seitlicher Abstand: wer dicht beieinander läuft, weicht aus
    // Auf der letzten Stufe laufen die Großen hinten und die Kleinen vorn, damit niemand den Führenden verdeckt
    for (const a of this.a) { if (a.mode !== 'go') continue; const fin = a.s > LEDGES[N - 1].s0 - 2.5; let push = ((fin ? DEPTH[a.id] : a.base) - a.lane) * (fin ? 1.7 : 0.6); for (const b of this.a) if (b !== a) { const d = Math.abs(a.s - b.s); if (d < 2.0) { const e = a.lane - b.lane; if (Math.abs(e) < 0.8) push += (e === 0 ? (a.id < b.id ? -1 : 1) : Math.sign(e)) * (0.8 - Math.abs(e)) * (1 - d / 2.0) * (fin ? 1.0 : 3.2); } } a.lane = clamp(a.lane + clamp(push, -1.4, 1.4) * dt, -1.0, 1.0); }
    this.events(dt); this.picnic(); this.nature();
    for (const a of this.a) {
      if (a.mode === 'go') { if (a.done < 0) { const v = this.t < 0.05 ? 0 : this.pace(a, ref); a.s = Math.min(TOP, a.s + v * dt); const f0 = Math.floor(a.phase / Math.PI); a.phase += v * dt * 3.1; a.v = v; if (a.rank < 3 && Math.floor(a.phase / Math.PI) !== f0) this.say(FEET[zoneAt(a.s)], a); if (M.segAt(a.s).kind !== 'climb') a.gripped = false; else if (!a.gripped) { a.gripped = true; if (this.a.filter((b) => b.s > a.s).length < 4) this.say('grip', a); } this.spots(a); if (a.s >= TOP - 1e-6) this.finish(a); } }
      else if (a.mode === 'nap' && this.t < a.until - 1e-9) a.s = mix(a.cur.s0, a.cur.s1, smooth((this.t - a.cur.t) / a.cur.dur));
      else if (a.until !== Infinity && this.t >= a.until - 1e-9) { const e = a.cur; if (e.s1 !== undefined) { a.s = e.s1; while (a.spot > 0 && SPOTS[a.spot - 1].s > a.s) a.spot--; while (a.spot < SPOTS.length && SPOTS[a.spot].s <= a.s) a.spot++; this.touch(a, e.F ? clamp(Math.sqrt(e.F.b) / 2.4, 0.4, 1.25) : e.kind === 'slip' ? 0.3 : 0.7); if (e.then) { this.say('land', a); this.act(a, e.then, e.thenDur, { why: e.why }); } else this.free(a); } else this.free(a); }
      this.place(a);
    }
    this.rank();
  }
  /** Ort und Blickrichtung aus Fortschritt und Zustand. */
  place(a) {
    const e = a.cur, t = this.t; let walk = 0, yaw; if (e && e.s1 !== undefined) { const u = clamp((t - e.t) / e.dur, 0, 1), f = e.from, g = e.to; if (e.path) { const p = e.path(u, t); a.x = p[0]; a.y = p[1]; a.z = p[2]; a.yaw = p[3] === undefined ? 0 : p[3]; } else { a.x = mix(f[0], g[0], u); a.z = mix(f[2], g[2], smooth(u * 1.35)) + e.out * 4 * u * (1 - u); const F = e.F; a.y = F ? f[1] + F.a - (u < F.k ? F.a * (1 - u / F.k) ** 2 : F.b * ((u - F.k) / (1 - F.k)) ** 2) : mix(f[1], g[1], smooth(u)) + e.up * 4 * u * (1 - u); a.yaw = 0.3 * (a.id % 2 ? 1 : -1); } a.walk = 0; return; }
    const p = point(a.s, a.lane), hx = Math.cos(p.h), hz = Math.sin(p.h); a.x = p.x; a.y = p.y; a.z = p.z; a.k = p.k; a.climb = p.kind === 'climb' ? 1 : 0; yaw = Math.atan2(hx, hz + (p.kind === 'walk' ? 0.42 : 0)); if (a.mode === 'go' && a.done < 0) walk = clamp(a.v / 3, 0.4, 1.3); const h = (t - a.hop) / HOP; if (h >= 0 && h < 1) a.y += 1.05 * 4 * h * (1 - h);
    if (a.mode === 'panic') { const q = t - e.t; a.x = clamp(a.x + 1.7 * Math.sin(q * 5.2), -12.4, 12.4); yaw = Math.cos(q * 5.2) > 0 ? 1.2 : -1.2; walk = 1.4; a.phase += 0.3; } if (a.done >= 0) { const b = smooth((t - a.done) / 1.6), g = M.podium(a.place); a.x = mix(p.x, g[0], b); a.y = mix(p.y, g[1], b); a.z = mix(p.z, g[2], b); yaw = mix(1.2, 0, smooth((t - a.done - 1.0) / 0.6)); walk = b < 1 ? 1 : 0; if (b < 1) a.phase += 0.1; }
    let d = yaw - a.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a.yaw += d * Math.min(1, DT * 11); a.walk = walk;
  }
  spots(a) {
    while (a.spot < SPOTS.length && SPOTS[a.spot].s <= a.s) { const q = SPOTS[a.spot++], r = this.rng.next(), p = this.final ? 0.1 : chance(q.kind, a.id); if (this.t < a.boostEnd && a.boostKind === 'surf') continue; if (this.log.length && this.busyWith(a)) continue; if (r >= p) { if (q.kind === 'stream' || (q.kind === 'puddle' && r < 0.6)) this.hop(a); continue; }
      const k = Math.min(N - 2, q.k + 1); if (q.kind === 'vine') { this.lift(a, sOn(k, a.x - q.dir * 1.5), 'vine', 1.35, { spin: 0 }); this.say('vine', a); } else if (q.kind === 'bend' || q.kind === 'shroom') { this.lift(a, sOn(k, a.x - q.dir), q.kind, 1.15); this.say(q.kind === 'bend' ? 'twang' : 'boing', a); } else if (q.kind === 'crack') { this.lift(a, sOn(k, a.x - q.dir * 1.2), 'crack', 1.2, { spin: 0, up: 1.0, out: 0.2 }); this.say('hoof', a); }
      else if (q.kind === 'stream') { this.drop(a, 1, 'stream', 1.2); this.say('splash', a); } else if (q.kind === 'puddle') { this.act(a, 'dizzy', 1.2, { why: 'puddle' }); this.say('slip', a); } else if (q.kind === 'slick') { if (a.id === WADDLES && !this.final) { this.boost(a, 'belly', a.rank === 0 ? 1.45 : 1.9, 2.6); this.say('whee', a); } else { this.fly(a, Math.max(2, a.s - 6.5), 1.0, { kind: 'slip', up: 0.0, out: 0, spin: 0, why: 'slick' }); this.say('slip', a); } } }
  }
  /** Während großer Ereignisse bleiben kleine Zufälle aus, damit nichts doppelt passiert. */
  busyWith(a) { const e = this.now; return !!e && (e.kind === 'wake' || (e.kind === 'eagle' && e.grab === a.id)); }
  /** Einzelne Naturlaute (Vogel, Eule, Böe) in unregelmäßigem Abstand; ohne Zufallsstrom, damit das Rennen gleich bleibt. */
  nature() { if (this.winner >= 0 || this.t < this.calls) return; const h = (Math.imul(this.step, 2654435761) >>> 0) / 2 ** 32; this.calls = this.t + 4.2 + 3.6 * h; this.emit(CALLS[zoneAt(this.top)], { x: (h < 0.5 ? -1 : 1) * 9 }); }
  finish(a) { a.done = this.t; a.place = this.order.length; this.order.push(a.id); if (this.winner < 0) { this.winner = a.id; this.wonAt = this.t; this.emit('win', { x: a.x }); } else this.say('arrive', a); }
  rank() {
    const l = [...this.a].sort((x, y) => (x.done >= 0 || y.done >= 0 ? (x.done < 0 ? 1e9 : x.done) - (y.done < 0 ? 1e9 : y.done) : 0) || y.s - x.s || x.id - y.id); l.forEach((a, i) => (a.rank = i)); this.list = l; const f = l[0].id;
    if (f !== this.leader) { if (this.cand !== f) { this.cand = f; this.candAt = this.t; } if (this.t - this.candAt > 0.6 || this.leader < 0) { if (this.leader >= 0 && this.winner < 0) { this.leads++; this.leadLog.push({ t: this.t, id: f }); if (!this.now) this.say('lead', this.a[f]); } this.leader = f; this.leadAt = this.t; } } else this.cand = f;
  }
  // ---------------------------------------------------------------- Ereignisse
  events(dt) {
    if (this.now && this.t >= this.now.t0 + this.now.len) { this.now = null; this.quiet = this.t; } if (this.winner >= 0) return; const top = Math.max(...this.a.map((a) => a.s));
    if (!this.now && this.next < PLAN.length) { const P = PLAN[this.next]; const idle = this.t - this.quiet; if (top >= P.at() - clamp((idle - 9) * 1.9, 0, 17) && idle > (P.wait || WAIT)) { this.next++; this.now = { kind: P.kind, t0: this.t, i0: this.step, len: P.len, k: ledgeAt(top) }; this.log.push(this.now); this.emit('event'); this['begin_' + P.kind]?.(this.now); } }
    if (this.now) this['on_' + this.now.kind](this.now, this.t - this.now.t0, dt); void dt;
  }
  /** Genau einmal je Ereignis, in ganzen Schritten gezählt. */
  at(e, a, x) { void a; return this.step - e.i0 === Math.round(x / DT); }
  ready(a) { return a.mode === 'go' && a.done < 0; }
  sorted(f = () => true) { return this.a.filter((a) => a.done < 0 && f(a)).sort((x, y) => y.s - x.s); }
  begin_gorilla(e) { e.k = 3; e.side = Math.sign(LEDGES[3].xb); e.s = LEDGES[3].s1 - 0.4; e.balls = []; this.emit('gorilla', { x: e.side * 13 }); }
  on_gorilla(e, a) {
    for (let i = 0; i < 10; i++) if (this.at(e, a, 2.4 + i * 0.95)) { e.balls.push({ t: this.t, s0: e.s, v: 11.5, end: -1, hit: -1 }); this.emit('coco', { x: e.side * 12 }); }
    if (this.at(e, a, 9.4) && !e.ride && this.ready(this.a[MOJO])) this.circus(e, this.a[MOJO]);
    for (const b of e.balls) { if (b.end >= 0) continue; const s = b.s0 - b.v * (this.t - b.t); if (s < 3) { b.end = this.t; b.s1 = s; continue; } for (const q of this.a) if (this.ready(q) && b.end < 0 && !(b.seen || (b.seen = {}))[q.id] && s < q.s + 1.0 && s > q.s - 1.5) { b.seen[q.id] = 1; const r = this.rng.next(); if (q.id === PEANUT) { b.end = this.t; b.s1 = s; b.kick = 1; this.say('kick', q); } else if (q.id === MOJO && !e.ride && a > 3.6) { b.end = this.t; b.s1 = s; b.ride = 1; this.circus(e, q); } else if (r < (q.id === MOJO ? 0.02 : q.id === HOPS ? 0.07 : 0.17)) { b.end = this.t; b.s1 = s; if (this.rng.next() < 0.4) this.drop(q, 1, 'coco'); else this.back(q, 7, 'coco'); } else { this.hop(q); this.say('jump', q, 0.6); } } }
  }
  circus(e, q) { e.ride = 1; this.boost(q, 'coco', 1.62, 5.6); this.moments.push({ kind: 'coco', t: this.t }); this.say('boing', q); }
  // Zwischenspiel: GARY überholt alle ohne Mühe (Aufzug, Regenschirm, Adler). Er stört niemanden.
  begin_gary(e) { e.n = this.log.filter((q) => q.kind === 'gary').length - 1; const L = this.sorted(); e.y = L[0].y; e.x = clamp(L[0].x + (L[0].x > 0 ? -5.5 : 5.5), -5, 5); this.emit('garygo', { x: e.x }); }
  on_gary() {}
  // Der Käse auf der letzten Rampe: Der Erste rutscht aus, das Rad rollt hinunter, alle anderen springen darüber.
  picnic() {
    const C = this.cheese; if (!C) { const q = this.final && this.a.find((a) => a.mode === 'go' && a.done < 0 && a.s >= CHEESE); if (!q) return; this.cheese = { t: this.t, id: q.id, s: q.s, hop: { [q.id]: 1 } }; this.falls++; q.falls++; this.fly(q, q.s - 4.2, 0.95, { kind: 'slip', up: 0, out: 0, spin: 0, why: 'cheese', then: 'dizzy', thenDur: 0.7 }); this.say('slip', q); this.emit('cheese', { x: q.x }); return; }
    const s = this.wheel(this.t); if (s !== null) for (const q of this.a) if (!C.hop[q.id] && this.ready(q) && q.s < s && s - q.s < 1.3) { C.hop[q.id] = 1; this.hop(q); this.say('jump', q, 0.6); }
  }
  /** Fortschritt des rollenden Käserads, null = noch da oder schon weg. */
  wheel(t) { const C = this.cheese; if (!C || t < C.t) return null; const a = t - C.t, s = C.s - 1.2 * a - 1.9 * a * a; return s > LEDGES[N - 1].s0 - 6 ? s : null; }
  begin_flood(e) { e.s0 = LEDGES[7].s1 - 1; e.v = 17; e.stop = LEDGES[2].s0; e.done = {}; this.emit('floodwarn'); }
  floodFront(e, a) { return a < 1.9 ? e.s0 + 1 : Math.max(e.stop, e.s0 - e.v * (a - 1.9)); }
  on_flood(e, a) {
    if (this.at(e, a, 1.9)) this.emit('flood'); if (a < 1.9 || a > 9.4) return; const f = this.floodFront(e, a); for (const q of this.a) { if (e.done[q.id] || q.done >= 0 || q.s < f || q.s > e.s0 + 1 || q.s < e.stop + 2) continue; if (!this.ready(q)) continue; e.done[q.id] = 1;
      if (q.id === HOPS) { this.boost(q, 'surf', 1.75, 6.5); this.say('ribbit', q); } else if (q.id === PEANUT) { this.act(q, 'snorkel', 3.6); this.say('trumpet', q, 0.7); } else { const d = this.rng.range(11, 27), s1 = Math.max(e.stop - 6, q.s - d); this.act(q, 'swept', d / 9.5, { s1, s0: q.s, from: [q.x, q.y, q.z], to: [0, 0, 0], path: ((s0, l) => (u) => { const p = point(mix(s0, s1, u), l * (1 - u) + u * 0.6 * Math.sin(u * 9)); return [p.x, p.y + 0.35 + 0.12 * Math.sin(u * 26), p.z, u * 9]; })(q.s, q.lane), then: 'dizzy', thenDur: 0.9, why: 'flood' }); q.falls++; this.falls++; this.say('splash', q); } }
  }
  // Die Riesenkröte schnappt drei Tiere, hat den Mund voll und spuckt alle in verschiedene Richtungen wieder aus. HOPS ist ihr Enkel.
  begin_toad(e) { e.side = LEDGES[e.k].dir; e.y = LEDGES[e.k].y1 + 0.2; e.z = M.midZ(e.k, 11) + 1.6; e.mouth = [e.side * 12.6, e.y + 2.5, e.z + 2.0]; e.eaten = []; this.emit('toad', { x: e.side * 13 }); }
  on_toad(e, a) {
    for (const x of GULPS) if (this.at(e, a, x)) { const L = this.sorted((q) => q.id !== HOPS && this.ready(q) && Math.abs(q.y - e.mouth[1]) < 15); if (!L.length) continue; const q = L[Math.floor(this.rng.next() * Math.min(L.length, 5))], p0 = [q.x, q.y, q.z]; e.eaten.push({ id: q.id, t: this.t, p: p0 }); this.act(q, 'eaten', BURP - x + 0.1, { s0: q.s, s1: q.s, from: p0, to: e.mouth, path: (u, t) => { const v = smooth((t - e.t0 - x - 0.22) / 0.3); return [mix(p0[0], e.mouth[0], v), mix(p0[1], e.mouth[1], v), mix(p0[2], e.mouth[2], v), v * 5]; } }); this.say('tongue', q); }
    if (this.at(e, a, BURP)) { this.emit('burp', { x: e.side * 13 }); const o = e.eaten.map((q) => q.id), up = this.rng.int(0, Math.max(0, o.length - 1)); o.forEach((id, i) => { const q = this.a[id], n = i === up ? 2 : -1, k = clamp(ledgeAt(q.s) + n, 3, 12), s1 = sOn(k, -e.side * (2 + i * 3.4)); if (n > 0) q.lifts++; else { q.falls++; this.falls++; } this.fly(q, s1, 1.35 + 0.15 * i, { up: 3.4, out: 2.2, spin: 2, why: 'toad', then: 'dizzy', thenDur: 0.8 }); }); }
  }
  begin_bees(e) { e.hunts = []; const L = this.sorted((q) => q.id !== BAO); e.first = L[0].id; e.s = L[0].s + 3; }
  on_bees(e, a) {
    if (this.at(e, a, HIVE)) this.emit('hive', { x: point(e.s).x }); const hunt = (at, dur, id) => { const q = this.a[id]; if (!this.ready(q)) return false; e.hunts.push({ id, t0: this.t, t1: this.t + dur }); this.act(q, 'panic', dur, { why: 'bees' }); this.say('bees', q); return true; };
    if (this.at(e, a, 2.4)) hunt(2.4, 3.7, e.first); if (this.at(e, a, 2.6)) for (const q of this.a) if (q.id !== e.first && this.ready(q) && Math.abs(q.s - this.a[e.first].s) < 16) this.boost(q, 'flee', 1.2, 3); if (this.at(e, a, 6.6)) { const L = this.sorted((q) => q.id !== BAO && q.id !== e.first && this.ready(q)); if (L[0]) hunt(6.6, 3.2, L[0].id); } if (this.at(e, a, 4.0)) { const q = this.a[BAO]; if (this.ready(q)) { this.boost(q, 'honey', 1.55, 7); this.say('yum', q); } }
  }
  on_quake(e, a) { if (this.at(e, a, 0.1)) this.emit('quake'); if (this.at(e, a, 1.4)) for (const q of this.a) if (this.ready(q)) { const r = this.rng.next(); if (q.id !== PEANUT && r < 0.2) this.drop(q, 1, 'quake'); else this.act(q, 'wobble', 1.7); } }
  begin_skunk(e) { e.k = 14; const L = LEDGES[14]; e.side = Math.sign(L.xb); e.s = L.s1 - 3; const p = point(e.s); e.c = [p.x - e.side * 1.5, p.y + 1.2, p.z]; e.done = {}; this.emit('skunk', { x: p.x }); }
  gasR(a) { return a < PSST ? 0 : 11.5 * smooth((a - PSST) / 2.4); }
  on_skunk(e, a) {
    if (this.at(e, a, PSST)) this.emit('psst', { x: e.c[0] }); const R = this.gasR(a); if (R > 0 && a < 10.4) for (const q of this.a) { if (e.done[q.id] || !this.ready(q)) continue; const d = Math.hypot(q.x - e.c[0], (q.y - e.c[1]) * 1.35); if (d > R) continue; e.done[q.id] = 1; if (q.id === BANDIT) { this.boost(q, 'mask', 1.5, 6); this.say('snicker', q); } else { const dur = this.rng.range(2.8, 4.4); this.act(q, 'cough', dur); this.say('cough', q); } }
  }
  begin_eagle(e) { const L = this.sorted(); e.up = L[L.length - 1].id; e.grab = -1; e.rides = []; this.emit('eagle'); }
  on_eagle(e, a) {
    const ride = (id, s1, dur) => { const q = this.a[id], p0 = [q.x, q.y, q.z], g = point(s1, q.lane), hi = Math.max(p0[1], g.y) + 4.2; e.grab = id; e.rides.push({ id, t0: this.t, t1: this.t + dur, p0, p1: [g.x, g.y, g.z] }); this.act(q, 'carried', dur, { s0: q.s, s1, from: p0, to: [g.x, g.y, g.z], path: (u) => M.rideAt(p0, [g.x, g.y, g.z], hi, u), then: 'dizzy', thenDur: 0.5, why: 'eagle' }); this.say('grab', q); };
    if (this.at(e, a, 3.0)) { const L = this.sorted((q) => this.ready(q)); if (L.length > 1) { const q = L[L.length - 1], s1 = Math.min(L[0].s + this.rng.range(6, 13), LEDGES[21].s1 - 3); e.up = q.id; q.lifts++; ride(q.id, s1, 4.0); } } if (this.at(e, a, 7.05)) e.grab = -1;
    if (this.at(e, a, 9.2)) { const L = this.sorted((q) => this.ready(q) && q.id !== e.up); if (L.length) { const q = L[0]; e.down = q.id; q.falls++; this.falls++; ride(q.id, Math.max(LEDGES[14].s0, q.s - this.rng.range(34, 46)), 3.4); } } if (this.at(e, a, 12.7)) e.grab = -1;
  }
  begin_rocks(e) { e.stones = []; e.k0 = Math.min(23, e.k + 3); e.k1 = Math.max(13, e.k - 5); this.emit('rockwarn'); }
  /** Lage eines Felsens: springt von Absatz zu Absatz. */
  on_rocks(e, a) {
    for (let i = 0; i < 12; i++) if (this.at(e, a, 1.6 + i * 0.68)) { const L = this.sorted((q) => this.ready(q) && ledgeAt(q.s) <= e.k0 && ledgeAt(q.s) >= e.k1); let x = this.rng.range(-10, 10); if (L.length) { const q = L[Math.min(L.length - 1, Math.floor(this.rng.next() * L.length))], n = e.k0 - ledgeAt(q.s), dir = LEDGES[ledgeAt(q.s)].dir; x = clamp(q.x + dir * n * M.ROCKSTEP * 3.1 + this.rng.range(-2.2, 2.2), -11, 11); } e.stones.push({ t: this.t, x, k0: e.k0, k1: e.k1, r: this.rng.range(0.75, 1.15), hit: {}, n: i }); this.emit('rock', { x }); }
    for (const b of e.stones) { const n = (this.t - b.t) / M.ROCKSTEP, j = Math.floor(n), k = b.k0 - j; if (k < b.k1 || n - j > 0.14) continue; for (const q of this.a) if (this.ready(q) && !b.hit[q.id] && ledgeAt(q.s) === k && Math.abs(q.x - b.x) < 1.45) { b.hit[q.id] = 1; const r = this.rng.next(); if (q.id === GUS) { this.lift(q, sOn(Math.min(N - 3, k + 1), q.x), 'rock', 1.1, { spin: 0 }); this.say('hoof', q); } else if (r < (q.id === PEANUT ? 0.4 : 0.72)) this.drop(q, r < 0.2 ? 2 : 1, 'rock'); else { this.hop(q); this.say('jump', q, 0.6); } } }
    if (this.at(e, a, 3.4) || this.at(e, a, 6.9)) { const q = this.a[GUS]; if (this.ready(q) && ledgeAt(q.s) < 23 && (q.rank > 0 || this.gap < 4)) { e.gus = this.t; this.lift(q, sOn(ledgeAt(q.s) + 1, q.x), 'rock', 1.25, { spin: 0, up: 3.0 }); this.say('hoof', q); } }
  }
  begin_storm(e) { e.w = -1; e.kites = []; this.emit('storm'); }
  on_storm(e, a) {
    const P = this.a[PEANUT]; for (const g of GUSTS) if (this.at(e, a, g)) { this.emit('gust'); for (const q of this.a) { if (!this.ready(q) || q.id === PEANUT) continue; if (P.done < 0 && Math.abs(q.s - P.s) < 5.5) { this.boost(q, 'shelter', 0.8, GUST); continue; } const r = this.rng.next(); if (r < 0.2) { const n = r < 0.05 ? 2 : 1, k = Math.max(0, ledgeAt(q.s) - n), s1 = sOn(k, clamp(q.x, -9, 9)), p0 = [q.x, q.y, q.z], t = point(s1, q.lane), p1 = [t.x, t.y, t.z]; q.falls++; this.falls++; this.act(q, 'kite', 2.6, { s0: q.s, s1, from: p0, to: p1, path: (u) => M.kiteAt(p0, p1, e.w, u), then: 'dizzy', thenDur: 1.1, why: 'storm' }); this.say('kite', q); } else this.act(q, 'cling', GUST, { w: e.w }); } }
    if (this.at(e, a, BOLT)) { const L = this.sorted((q) => this.ready(q) && q.id !== PEANUT); if (L.length) { const q = L[0]; e.zap = { t: this.t, id: q.id, p: [q.x, q.y + 2, q.z] }; this.act(q, 'zap', 2.4); this.say('bolt', q); } }
  }
  on_snore(e, a, dt) {
    // SPEEDY schläft ein und lässt sich vom Atem auf dem Kissen nach oben ziehen
    if (this.at(e, a, 5.5)) { const q = this.a[SPEEDY]; if (this.ready(q)) { const s0 = q.s, s1 = Math.min(Math.max(s0 + 9, Math.min(s0 + 22, this.sorted()[0].s + 5)), LEDGES[30].s0 - 4), l = q.lane, p0 = [q.x, q.y, q.z], p1 = point(s1, l); this.act(q, 'nap', 3.9, { s0, s1, from: p0, to: [p1.x, p1.y, p1.z], path: (u) => { const v = smooth(u), p = point(mix(s0, s1, v), l), c = Math.sin(Math.PI * u); return [p.x, p.y + 0.9 * smooth(u * 5) * smooth((1 - u) * 5) + 0.25 * Math.sin(u * 15), p.z + 1.4 * c, 0.5 * Math.sin(u * 7)]; }, why: 'nap' }); q.lifts++; this.moments.push({ kind: 'nap', t: this.t }); this.say('nap', q); } }
    if (this.at(e, a, 0.05)) this.emit('snore'); if (this.at(e, a, 5.5)) this.emit('snore'); BREATH.forEach(([x, y], i) => { if (a >= x && a < y) for (const q of this.a) if (this.ready(q)) q.s = clamp(q.s + (i % 2 ? -4.4 : 3.2) * (q.id === PEANUT ? 0.5 : 1) * dt * bellow((a - x) / (y - x)), 0, LEDGES[30].s0); }); }
  begin_yeti(e) { e.k = Math.min(29, e.k + 1); e.side = -1; e.balls = []; const p = point(sAt(e.k, 0.5)); e.p = [e.side * 15.2, M.ledgeY(e.k, 11 * e.side) - 1.2, M.midZ(e.k, 10 * e.side) + 1.2]; void p; e.hit = {}; e.swept = {}; this.emit('yeti', { x: e.p[0] }); }
  slideY(a) { return M.LEDGES[34].y0 - 7.8 * (a - SLIDE); }
  on_yeti(e, a) {
    for (let i = 0; i < 8; i++) if (this.at(e, a, 2.5 + i * 1.02)) { const L = this.sorted((q) => this.ready(q) && zoneAt(q.s) >= 5 && !e.balls.some((b) => b.id === q.id && b.land > this.t)); if (!L.length) continue; const q = L[Math.min(L.length - 1, Math.floor(this.rng.next() ** 2 * L.length))], hit = this.rng.next() < (q.id === WADDLES ? 0.5 : 0.68); e.balls.push({ t: this.t, land: this.t + 0.85, id: q.id, hit }); this.emit('throw', { x: e.p[0] }); }
    for (const b of e.balls) if (!b.done && this.t >= b.land) { b.done = true; const q = this.a[b.id]; b.to = [q.x, q.y, q.z]; if (b.hit && this.ready(q)) { this.act(q, 'snowman', 3.0); this.say('snowhit', q); } else this.say('poof', q, 0.6); }
    if (this.at(e, a, ROAR)) this.emit('roar', { x: e.p[0] }); if (this.at(e, a, SLIDE - 0.6)) this.emit('avalanche');
    if (a > SLIDE && a < SLIDE + 7) { const y = this.slideY(a); for (const q of this.a) { if (e.swept[q.id] || q.done >= 0 || q.y < y || zoneAt(q.s) < 5) continue; if (q.mode !== 'go' && q.mode !== 'snowman' && q.mode !== 'dizzy') continue; e.swept[q.id] = 1; if (q.id === WADDLES && q.rank > 1) { this.lift(q, sOn(Math.min(30, ledgeAt(q.s) + 1), q.x), 'surf', 1.9, { up: 3.2, out: 3, spin: 1 }); this.boost(q, 'belly', 1.5, 5); this.say('whee', q); } else { const n = this.rng.next() < 0.45 || q.id === PEANUT || q.id === WADDLES ? 1 : 2, k = Math.max(20, ledgeAt(q.s) - n), s1 = Math.min(q.s, sOn(k, clamp(q.x, -9, 9))); q.falls++; this.falls++; this.fly(q, s1, 1.2 + 0.4 * n, { up: 0.6, out: 1.6, spin: n + 1, why: 'snow', then: 'buried', thenDur: 1.5 }); this.say('fall', q, 0.7); } } }
  }
  begin_wake(e) { e.base = sAt(29, 0.3); this.final = true; this.emit('rumble'); }
  on_wake(e, a) {
    if (this.at(e, a, 1.3)) this.emit('eyes'); if (this.at(e, a, 5.0)) this.emit('inhale'); if (this.at(e, a, SNEEZE)) this.emit('sneeze'); if (this.at(e, a, 11.0)) this.emit('sorry');
    if (this.at(e, a, 1.5)) for (const q of this.a) if (this.ready(q) && q.y > 118) this.act(q, 'stare', 3.4 + 0.25 * (q.id % 3)); // Beim Einatmen zieht es alle in die Nase, auch die ganz hinten.
    if (this.at(e, a, 5.3)) for (const q of this.a) if (q.done < 0) { const p0 = [q.x, q.y, q.z], g = M.noseAt(q.id); this.act(q, 'sucked', SNEEZE - 5.3 + 0.1, { from: p0, path: (u, t) => M.suckAt(p0, g, q.id, u, t), s0: q.s, s1: q.s, to: g }); }
    // Der Nieser wirft alle auf denselben Absatz zurück: Das Rennen beginnt neu, der alte Vorsprung zählt nur noch wenig.
    if (this.at(e, a, SNEEZE)) { const L = this.sorted(); L.forEach((q, i) => { const s1 = clamp(e.base + (3.5 - i) * 1.0 + this.rng.range(-6, 6), 0, TOP); { const p0 = [q.x, q.y, q.z], n = 2.1 + 0.12 * (q.id % 4), g = point(s1, q.base); q.lane = q.base; this.act(q, 'blown', n, { s0: q.s, s1, from: p0, to: [g.x, g.y, g.z], path: (u) => M.blownAt(p0, [g.x, g.y, g.z], q.id, u), then: 'dizzy', thenDur: 1.1 + 0.3 * this.rng.next(), why: 'sneeze' }); q.falls++; this.falls++; } }); }
  }
  begin_hiccup(e) { const L = this.sorted(), i = this.rng.next() < 0.5 ? 0 : 1; e.down = L[i].id; e.up = L[Math.min(L.length - 1, 2 + this.rng.int(0, 2))].id; }
  on_hiccup(e, a) { if (this.at(e, a, 0.9)) { this.emit('hiccup'); for (const q of this.a) if (this.ready(q) && q.y > 122) { if (q.id === e.down) this.back(q, 6.5, 'hiccup', 0.9); else if (q.id === e.up && ledgeAt(q.s) < 33) this.lift(q, q.s + 8, 'hiccup', 0.9); else this.hop(q); } } }
  // ---------------------------------------------------------------- Aufzeichnung
  run() {
    const cap = 60 * 900, F = ['x', 'y', 'z', 'yaw', 'walk', 'phase', 's'], T = (this.track = Object.fromEntries(F.map((f) => [f, new Float32Array(A * cap)]))), act = (this.trackAct = new Int32Array(A * cap)), rank = (this.trackRank = new Uint8Array(A * cap)), boost = (this.trackBoost = new Float32Array(A * cap)); this.boosts = []; for (const a of this.a) this.place(a); this.rank();
    for (let i = 0; i < cap; i++) {
      for (const a of this.a) { const j = i * A + a.id; for (const f of F) T[f][j] = a[f]; act[j] = a.act; rank[j] = a.rank; boost[j] = this.t < a.boostEnd ? this.boostId(a) : 0; } this.steps = i + 1;
      if (this.wonAt >= 0 && this.t > this.wonAt + TAIL) break; this.step++; this.t = this.step * DT; this.tick();
    }
    this.len = this.t; this.list = null;
  }
  boostId(a) { if (a.boostRef !== a.boostAt) { this.boosts.push({ kind: a.boostKind, t: a.boostAt, end: a.boostEnd, id: a.id }); a.boostRef = a.boostAt; a.boostNo = this.boosts.length; } return a.boostNo; }
  index(t) { return clamp(Math.round(t / DT), 0, this.steps - 1); }
  /** Lesender Zugriff: Zustand des Tieres id zur Zeit t. */
  pose(id, t) { const j = this.index(t) * A + id, T = this.track, b = this.trackBoost[j]; return { id, x: T.x[j], y: T.y[j], z: T.z[j], yaw: T.yaw[j], walk: T.walk[j], phase: T.phase[j], s: T.s[j], act: this.acts[this.trackAct[j]], rank: this.trackRank[j], boost: b ? this.boosts[b - 1] : null }; }
  all(t) { return Array.from({ length: A }, (_, id) => this.pose(id, t)); }
  active(t) { return this.log.find((e) => t >= e.t0 && t < e.t0 + e.len) || null; }
  /** Nächstes Ereignis für die Uhr; der Schluckauf kommt ohne Ankündigung. */
  upcoming(t) { const e = this.log.find((q) => q.t0 > t); return e && e.kind !== 'hiccup' && e.kind !== 'gary' && !this.active(t) ? { kind: e.kind, in: e.t0 - t } : null; }
  /** Letzter Bodenkontakt vor t. */
  touchAt(id, t) { const L = this.touches[id]; for (let i = L.length - 1; i >= 0; i--) if (L[i].t <= t) return L[i]; return null; }
  leaderAt(t) { let id = -1; for (const p of this.all(t)) if (p.rank === 0) id = p.id; return id; }
  check(t) { const errors = []; for (const p of this.all(t)) { if (![p.x, p.y, p.z, p.s, p.yaw].every(Number.isFinite)) errors.push(`${ANIMALS[p.id].name}: Ort ungültig`); if (p.s < -1e-6 || p.s > TOP + 1e-6) errors.push(`${ANIMALS[p.id].name}: Fortschritt außerhalb des Weges`); if (p.y < -0.5 || p.y > M.TOPY + 26) errors.push(`${ANIMALS[p.id].name}: Höhe außerhalb des Berges`); if (Math.abs(p.x) > 34) errors.push(`${ANIMALS[p.id].name}: zu weit neben dem Berg`); } return errors; }
  digest(t) { const i = this.index(t); return fnv1a(this.all(t).map((p) => [p.x, p.y, p.z, p.s].map((v) => Math.round(v * 1000)).join(',') + p.act.kind + p.rank).join('|') + i); }
}
const bellow = (u) => Math.sin(clamp(u, 0, 1) * Math.PI) * 1.5;
Object.assign(M, {
  ANIMALS, A, SPEEDY, PEANUT, BAO, HOPS, MOJO, BANDIT, GUS, WADDLES, Race, PLAN, SPOTS, WARN, PARTY, END, TAIL, ROCKSTEP: 0.46, CHEESE, HOP,
  /** Plätze am Gipfel: der Sieger an der Glocke, die anderen daneben. */
  podium: (i) => { const x = i === 0 ? 1.7 : [3.7, 5.2, 6.6, 7.9, 4.4, 5.9, 7.3][i - 1], back = i === 0 ? 0.5 : i < 5 ? 0.35 : -1.2; return [x, M.TOPY, M.midZ(N - 1, 0) + back - 0.012 * x * x]; },
  /** Flug mit dem Adler: hoch, hinüber, absetzen. */
  rideAt: (p, q, hi, u) => { const v = smooth(u); return [mix(p[0], q[0], v), u < 0.35 ? mix(p[1], hi, smooth(u / 0.35)) : u < 0.7 ? hi + 0.3 * Math.sin((u - 0.35) * 18) : mix(hi, q[1], smooth((u - 0.7) / 0.3)), mix(p[2], q[2], v) + 5.5 * Math.sin(Math.PI * smooth(u)), (q[0] > p[0] ? 1 : -1) * 0.9]; },
  /** Vom Wind verweht: Bogen neben den Berg und zurück. */
  kiteAt: (p, q, w, u) => { const v = smooth(u), k = Math.sin(Math.PI * u); return [mix(p[0], q[0], v) + w * 9.5 * k * (1 - 0.3 * u), mix(p[1], q[1], v) + 3.4 * k + 0.5 * Math.sin(u * 19), mix(p[2], q[2], v) + 6 * k, u * 9]; },
  /** In der Nase: vier je Nasenloch, dicht gedrängt. */
  noseAt: (id) => { const s = id % 2 ? 1 : -1, r = id >> 1; return [s * 0.95 + ((r % 2) - 0.5) * 0.5, M.LEDGES[31].y0 + 3.6 + (r >> 1) * 0.55, M.midZ(31, 0) + 1.6 + (r % 2) * 0.35]; },
  suckAt: (p, g, id, u, t) => { const v = clamp((u - 0.05 * (id % 3)) / 0.62, 0, 1), k = v * v, sh = v >= 1 ? 0.07 : 0; return [mix(p[0], g[0], k) + 1.6 * Math.sin(v * 9 + id) * (1 - v) * v * 2 + sh * Math.sin(t * 61 + id), mix(p[1], g[1], k) + 2.0 * Math.sin(Math.PI * v) + sh * Math.sin(t * 47 + id * 2), mix(p[2], g[2], smooth(v * 1.3)) + 3.5 * Math.sin(Math.PI * v), v * 7 + id]; },
  /** Vom Nieser verweht: weit nach vorn zur Kamera und zurück auf den Bart. */
  blownAt: (p, q, id, u) => { const k = Math.sin(Math.PI * u ** 0.8), n = (id * 5) % 8, side = (n - 3.5) * 1.9; return [mix(p[0], q[0], smooth(u)) + side * k, mix(p[1], q[1], u ** 1.7) + (1.2 + (n % 3) * 2.3) * k, mix(p[2], q[2], smooth(u)) + (8.5 + (id % 4) * 1.9) * k, 0.5 * Math.sin(u * 8 + id)]; },
});
/** Höhe der Gewitterwolke: Mitte der vorderen vier. */
M.Race.prototype.stormY = function (e) { if (e.cy === undefined) { const L = this.all(e.t0 + 5).map((p) => p.y).sort((a, b) => b - a); e.cy = (L[0] + L[1] + L[2] + L[3]) / 4 + 2.5; } return e.cy; };
})();
