/*
 * 8 Animals, 1 Mountain: Who Reaches the Top? · Ablauf des Langvideos und Bildregie.
 *
 * Teile: Auftakt (drei Blicke voraus, die acht Kletterer, der ganze Berg mit Countdown), Rennen durch acht Zonen, der Berg wacht auf,
 * Gipfel mit Sieger und Schlussbild. Der Lauf ist vorab berechnet, deshalb stehen auch alle Schnitte von Anfang an fest:
 * direct(sim) liest nur die Schnittliste und die Zeit, Sprünge zeigen dasselbe Bild wie die Wiedergabe.
 */
(function () {
'use strict';
const M = EBS.Summit, { DT } = EBS, { fnv1a, clamp } = EBS.util, { LEDGES, ZONES, N, TOPY, FACE, mix, smooth, point, midZ, zAt, ANIMALS, A } = M;
const SHOT = 1.7, CARD = 0.42, ROW = CARD * A + 0.1, PICK = 2.2, TICK = 0.72, INTRO = 3 * SHOT + ROW + PICK, CHAPTERS = ['intro', 'race', 'finale'];
/** Blicke im Auftakt: Ereignis, Sekunde darin. Der erste ist zugleich das erste Bild des Videos. */
const TEASE = [['wake', 8.46], ['toad', 2.35], ['yeti', 13.7]];

// ---------------------------------------------------------------- Kameraspur: folgt den Führenden, über das ganze Rennen geglättet
const HZ = 10;
function gauss(a, sigma) { const n = Math.ceil(sigma * 3), w = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * sigma * sigma))), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let s = 0, q = 0; for (let j = -n; j <= n; j++) { const v = a[clamp(i + j, 0, a.length - 1)]; s += v * w[j + n]; q += w[j + n]; } o[i] = s / q; } return o; }
/** Bildmitte während großer Ereignisse, null = weiter den Führenden folgen. */
const FOCUS = {
  gorilla: (e, a) => (a > 0.6 && a < 12.5 ? LEDGES[2].y0 - 0.6 : null), toad: (e, a) => (a < 11.5 ? e.y + 1.5 : null), wake: (e, a) => (a > 0.4 && a < 12.5 ? LEDGES[31].y0 + 4.2 : null), flood: (e, a, r) => (a > 1.6 && a < 7 ? 0.5 * (point(r.floodFront(e, a)).y + 1.5) + 0.5 * r.pose(r.leaderAt(e.t0), e.t0 + a).y : null),
  yeti: (e, a) => (a < 12.6 ? e.p[1] + 5 : null), skunk: (e, a) => (a > 1 && a < 9 ? e.c[1] + 2 : null),
};
/** Rückt die Bildmitte eines Ereignisses so weit wie nötig zu den Tieren, bis mindestens vier davon sicher im Bild sind. */
function keep(y, L) { for (let d = 0; d < 40; d += 0.5) for (const g of [-1, 1]) if (L.filter((q) => q.y - y - g * d > -5.6 && q.y - y - g * d < 6.4).length >= 4) return y + g * d; return y; }
/** Bildmitte und Abstand: rahmt die Spitzengruppe (der Erste ist immer gut im Bild, die nächsten drei, soweit sie nah genug sind). */
function trackOf(r) {
  if (r.camTrack) return r.camTrack; const n = Math.ceil(r.len * HZ) + 1, ys = new Float32Array(n), xs = new Float32Array(n), ds = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / HZ, L = r.all(t).sort((a, b) => a.rank - b.rank), e = r.active(t), f = e && FOCUS[e.kind] ? FOCUS[e.kind](e, t - e.t0, r) : null, near = L.slice(1).filter((q) => L[0].y - q.y < 15).slice(0, 4), low = near.length ? Math.min(...near.map((q) => q.y)) : L[0].y - 4, span = Math.max(3, L[0].y - low); ys[i] = f === null ? clamp(L[0].y - span / 2, L[0].y - 5.4, L[0].y - 0.5) : keep(f, L); ds[i] = f === null ? clamp(17.5 + 1.2 * span, 21.5, 30) : 29.5; let x = 0.45 * L[0].x, q = 0.45; near.forEach((v, j) => { const w = 0.3 / (j + 1); x += w * v.x; q += w; }); xs[i] = clamp(x / q, -13, 13); }
  return (r.camTrack = { y: gauss(ys, 1.5 * HZ), x: gauss(xs, 2.2 * HZ), d: gauss(ds, 2.2 * HZ) });
}
/** Mitte der ersten vier auf den letzten Metern, geglättet. */
function packOf(r, t) { if (!r.packTrack) { const n = Math.ceil(r.len * HZ) + 1, x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { const L = r.all(i / HZ).sort((a, b) => a.rank - b.rank).slice(0, 4), w = [0.34, 0.28, 0.21, 0.17]; L.forEach((p, j) => { x[i] += w[j] * p.x; y[i] += w[j] * Math.max(p.y, L[0].y - 5); }); } r.packTrack = [gauss(x, 0.9 * HZ), gauss(y, 0.9 * HZ)]; } const i = clamp(t * HZ, 0, r.packTrack[0].length - 1.001), k = Math.floor(i); return r.packTrack.map((v) => mix(v[k], v[k + 1], i - k)); }
const track = (r, t) => { const T = trackOf(r), i = clamp(t * HZ, 0, T.y.length - 1.001), k = Math.floor(i), u = i - k; return [mix(T.x[k], T.x[k + 1], u), mix(T.y[k], T.y[k + 1], u), mix(T.d[k], T.d[k + 1], u)]; };
/** Geglätteter Ort eines Tieres, damit Nahaufnahmen ruhig mitgehen. */
const calm = (r, id, t, w = 0.55) => { const o = [0, 0, 0]; let q = 0; for (let i = -8; i <= 8; i++) { const p = r.pose(id, clamp(t + i / 8 * w * 1.6, 0, r.len)), g = Math.exp(-((i / 8 * 1.6) ** 2) * 1.4); o[0] += p.x * g; o[1] += p.y * g; o[2] += p.z * g; q += g; } return o.map((v) => v / q); };
// ---------------------------------------------------------------- Kameras: (r, t, q, c) mit q = Anteil der Einstellung, c = Eintrag der Schnittliste
const cam = (eye, at, fov, shift = 0) => ({ eye, at, fov, shift }), sway = (q, k = 1) => (q - 0.5) * k;
const CAMS = {
  main: (r, t) => { const [x, y, d] = track(r, t), z = zAt(y), k = clamp((30 - d) / 8.5, 0, 1), f = mix(0.32, 0.66, k), o = -1.0 - 0.6 * k; return cam([x * (f + 0.06) + o, y + 1.2 + d * 0.13, z + d], [x * f + o, y + 0.9, z], 33); },
  chase: (r, t, q, c) => { const p = calm(r, c.id, t); return cam([p[0] + sway(q, 1.2), p[1] + 2.7, p[2] + 11.4], [p[0] + 0.2, p[1] + 1.05, p[2]], 36); },
  nap: (r, t, q, c) => { const p = calm(r, c.id, t, 1.0); return cam([p[0] + 1.2 - 1.6 * q, p[1] + 2.4, p[2] + 13.5], [p[0] + 0.3, p[1] + 1.5, p[2]], 37); },
  tight: (r, t, q, c) => { const p = calm(r, c.id, t, 0.7); return cam([p[0] + sway(q, 0.8), p[1] + 2.0, p[2] + 8.6], [p[0], p[1] + 0.95, p[2]], 32); },
  duel: (r, t, q, c) => { const a = calm(r, c.id, t, 0.8), b = calm(r, c.id2, t, 0.8), m = a.map((v, i) => (v + b[i]) / 2), d = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.7); return cam([m[0] + sway(q, 1.4), m[1] + 3.0, m[2] + 12 + d * 0.8], [m[0], m[1] + 1.1, m[2]], 36); },
  low: (r, t, q, c) => { const p = calm(r, c.id, t, 1.0); return cam([p[0] * 0.6 + sway(q, 1), p[1] - 1.6, p[2] + 16.5], [p[0] * 0.8, p[1] + 2.6, p[2] - 0.5], 42); },
  gor: (r, t, q, c) => { const s = c.e.side, y = LEDGES[3].y1; return cam([s * (6.6 + q), y + 3.4, midZ(3, 13) + 17.5], [s * 11.9, y + 2.0, midZ(3, 13)], 39); },
  toad: (r, t, q, c) => { const m = c.e.mouth, s = c.e.side; return cam([m[0] - s * (13.5 - q), m[1] + 1.6, m[2] + 18], [m[0] - s * 4.4, m[1] - 0.5, m[2] - 1], 41); },
  gas: (r, t, q, c) => { const p = point(c.e.s); return cam([p.x - c.e.side * (3 - q), p.y + 2.8, p.z + 12.5], [p.x - c.e.side * 1.0, p.y + 1.3, p.z], 36); },
  ride: (r, t, q, c) => { const p = calm(r, c.id, t, 0.5); return cam([p[0] * 0.86, p[1] + 1.4, p[2] + 17.5], [p[0], p[1] + 1.6, p[2]], 40); },
  cloud: (r, t, q, c) => { const w = c.e.w, y = r.stormY(c.e), z = zAt(y); return cam([w * (2.4 - q), y + 1.0, z + 31], [w * 7.0, y - 0.4, z + 1], 41); },
  sleeper: (r, t, q) => cam([1.5 - 3 * q, FACE.eyeY - 9, FACE.eyeZ + 33 - q], [0, FACE.eyeY - 3.6, FACE.eyeZ], 37),
  yeti: (r, t, q, c) => { const p = c.e.p; return cam([p[0] + 8.6 - q, p[1] + 4.6, p[2] + 15.5], [p[0] + 3.6, p[1] + 2.9, p[2]], 40); },
  slide: (r, t, q, c) => { const y = Math.min(TOPY - 10, r.slideY(t - c.e.t0) + 1), z = zAt(y); return cam([3.4 - 2 * q, y - 5.5, z + 27], [0, y - 2.2, z], 40); },
  face: (r, t, q) => cam([1.4 * Math.sin(q * 2), FACE.noseY + 2.0, FACE.eyeZ + 31 - q * 1.4], [0, FACE.noseY + 3.0, FACE.eyeZ], 36),
  sneeze: (r, t, q) => cam([0, FACE.noseY + 0.2, FACE.eyeZ + 34 + 3 * q], [0, FACE.noseY + 0.9, FACE.eyeZ], 38),
  /** Zieleinlauf: folgt der ganzen Spitzengruppe, nie dem späteren Sieger. */
  last: (r, t, q) => { const [x, y] = packOf(r, t), k = smooth(q * 1.3), z = zAt(y), X = mix(x, -2.4, 0.35 + 0.35 * k); return cam([X + 0.8, y + 3.2, z + 17.5 - 1.8 * k], [X, y + 1.5, z], 38); },
  /** GARY zieht vorbei: die Kamera bleibt auf halber Strecke zwischen ihm und den Kletterern. */
  lift: (r, t, q, c) => { const y = c.e.y + 1.8 + 3.0 * (q - 0.5), z = zAt(y); return cam([c.e.x + 1.4 - 2.8 * q, y + 1.6, z + 18.5], [c.e.x, y + 0.6, z + 2], 36); },
  blast: (r, t, q) => cam([0.8 - 1.6 * q, FACE.noseY + 1.6, FACE.eyeZ + 27 + 2 * q], [0, FACE.noseY + 1.4, FACE.eyeZ], 44),
  champ: (r, t, q) => { const z = midZ(N - 1, 0); return cam([1.0 + q * 1.2, TOPY + 2.7, z + 11.8], [1.9, TOPY + 1.75, z], 36); },
  crew: (r, t, q) => { const z = midZ(N - 1, 0); return cam([1.4, TOPY + 4.0, z + 19 + 2 * q], [1.4, TOPY + 2.0, z], 38); },
  gary: () => { const g = M.GARY; return cam([g[0] + 1.2, g[1] + 1.6, g[2] + 7.8], [g[0] + 0.5, g[1] + 0.8, g[2]], 30); },
  end: (r, t, q, c) => { const k = smooth(q * 1.2), z = midZ(N - 1, 0), x = c.wide ? 0 : 8.8; return cam([mix(3, x, k), TOPY - 1 - 3 * k, z + mix(27, 44, k)], [mix(1.4, x, k), TOPY - 3.0 - 4.2 * k, z], 40); },
  /** Die acht nebeneinander am Fuß des Berges. */
  row: (r, t, q) => cam([-1.4 + 2.8 * q, M.GROUND + 3.0, 29.2 - 0.6 * q], [-0.4 + 0.8 * q, M.GROUND + 2.5, 14], 33),
  /** Flug den ganzen Berg hinauf, durch alle acht Zonen bis zur Glocke. */
  rise: (r, t, q) => { const k = q * q * (3 - 2 * q), y = mix(5, TOPY + 1.5, k), z = zAt(y), d = 34 + 12 * Math.sin(Math.PI * k); return cam([5 * Math.sin(k * 7), y + 3.5, z + d], [0, y + 0.5, z], 40); },
};
/** Schnitte je Ereignis: [von, bis, Kamera, wen]; wen = 'x' heißt e.x oder ein festes Tier. */
const CUTS = {
  gary: [[0.9, 5.3, 'lift']], gorilla: [[0.5, 3.6, 'gor'], [(e, r) => rideAt(e, r) - 0.5, (e, r) => rideAt(e, r) + 3.6, 'chase', () => M.MOJO]], flood: [[(e, r) => surfAt(e, r) - 0.7, (e, r) => surfAt(e, r) + 3.4, 'chase', () => M.HOPS]], toad: [[0.3, 6.4, 'toad'], [7.5, 9.6, 'toad']], bees: [[1.1, 4.4, 'chase', (e) => e.first], [4.7, 7.6, 'tight', () => M.BAO]],
  skunk: [[0.4, 3.7, 'gas'], [6.6, 9.8, 'chase', (e, r) => (r.boosts.some((b) => b.kind === 'mask') ? M.BANDIT : lead(r, e.t0 + 7))]], eagle: [[1.9, 7.3, 'ride', (e) => e.up], [8.4, 12.8, 'ride', (e) => (e.down === undefined ? e.up : e.down)]],
  rocks: [[0.5, 3.0, 'low', (e, r) => lead(r, e.t0)], [6.7, 9.6, 'chase', () => M.GUS]], storm: [[0.7, 5.2, 'cloud'], [8.2, 11.2, 'tight', (e, r) => (e.zap ? e.zap.id : lead(r, e.t0))]], snore: [[0.3, 4.2, 'sleeper'], [5.3, 9.3, 'nap', () => M.SPEEDY]],
  yeti: [[0.4, 3.7, 'yeti'], [5.6, 8.6, 'chase', (e) => { const b = e.balls.find((q) => q.hit && q.land > e.t0 + 5.2); return b ? b.id : M.WADDLES; }], [10.7, 12.7, 'yeti'], [12.7, 17.6, 'slide']], wake: [[0.9, 5.0, 'face'], [5.0, 10.0, 'sneeze'], [10.7, 13.6, 'face']],
};
const rideAt = (e, r) => { const b = r.boosts.find((q) => q.kind === 'coco'); return b ? b.t - e.t0 : 4.4; }, surfAt = (e, r) => { const b = r.boosts.find((q) => q.kind === 'surf'); return b ? b.t - e.t0 : 3.6; }, num = (v, e, r) => (typeof v === 'function' ? v(e, r) : v);
const lead = (r, t) => r.leaderAt(clamp(t, 0, r.len)), byRank = (r, t, k) => r.all(clamp(t, 0, r.len)).find((p) => p.rank === k).id;
/** Schnittliste des ganzen Laufs: Ereignisse, dazwischen ruhige Nahaufnahmen, am Ende der Zieleinlauf. */
function editOf(r) {
  if (r.edit) return r.edit; const L = [], add = (a, b, name, o = {}) => { if (b - a > 1.2) L.push({ a, b, name, ...o }); };
  for (const e of r.log) for (const [a, b, name, who] of CUTS[e.kind] || []) add(e.t0 + num(a, e, r), e.t0 + num(b, e, r), name, { e, id: who ? who(e, r) : -1 });
  // Ruhige Strecken: abwechselnd Zweikampf, Heimtier der Zone, Letzter, Blick nach oben
  // Nahaufnahmen gehen reihum: immer das Tier, das bisher am kürzesten allein im Bild war.
  const show = Array(A).fill(0); for (const c of L) if (c.id >= 0) show[c.id] += c.b - c.a; const least = (m) => { const P = r.all(clamp(m, 0, r.len)); const wall = (id) => [-1.4, 0, 1.4].filter((d) => M.segAt(r.pose(id, clamp(m + d, 0, r.len)).s).kind === 'climb').length * 7, cost = P.map((p) => show[p.id] + wall(p.id)); let b = -1; for (const p of P) if (p.act.kind === 'go' && (b < 0 || cost[p.id] < cost[b])) b = p.id; return b < 0 ? lead(r, m) : b; }, mark = (id) => { show[id] += 3.6; return id; };
  const end = r.wonAt - 9.5; let k = 0, free = 4.0; for (const e of [...r.log, { t0: end + 1.4, len: 0 }]) { let t = free; while (t + 3.6 < e.t0 - 1.3 && t + 3.6 < end) { const m = t + 1.8, ty = k % 4, p = { a: t, b: t + 3.6 }; const u = r.pose(byRank(r, m, 0), m), v = r.pose(byRank(r, m, 1), m), tight = Math.abs(u.y - v.y) < 3 && Math.abs(u.x - v.x) < 7; if (ty === 0 && tight) add(p.a, p.b, 'duel', { id: u.id, id2: v.id }); else if (ty === 0) add(p.a, p.b, 'chase', { id: u.id }); else if (ty === 1) add(p.a, p.b, 'chase', { id: mark(least(m)) }); else if (ty === 2) add(p.a, p.b, 'low', { id: lead(r, m) }); else add(p.a, p.b, 'chase', { id: mark(least(m)) }); k++; t += 7.6; } free = e.t0 + e.len + 1.6; }
  add(Math.max(end, r.log[r.log.length - 1].t0 + 3), r.wonAt + 0.7, 'last', { id: -1 }); add(r.wonAt + 0.7, r.wonAt + 5.4, 'champ'); add(r.wonAt + 5.4, r.wonAt + 8.4, 'gary'); add(r.wonAt + 8.4, r.wonAt + M.PARTY, 'crew'); L.sort((x, y) => x.a - y.a); return (r.edit = L);
}
/** Zeiten, zu denen der Erste eine neue Zone betritt. */
function zonesOf(r) { if (r.zoneLog) return r.zoneLog; const o = [{ zone: 0, t: 0 }]; for (let i = 0; i < r.steps; i += 6) { const t = i * DT; for (const p of r.all(t)) { const z = M.zoneAt(p.s); if (p.act.kind === 'go' && z > o[o.length - 1].zone) o.push({ zone: z, t }); } if (o.length === 8) break; } return (r.zoneLog = o); }

class SummitSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    this.seed = seed >>> 0; this.cfg = params; this.world = world; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = []; this.phase = 'run'; this.race = new M.Race(this.seed); this.part = 'intro'; this.u = 0; this.shot = -1; this.rt = 0; this.cursor = 0;
    const r = this.race; this.tease = TEASE.map(([kind, at]) => { const e = r.log.find((q) => q.kind === kind); if (kind === 'yeti') { const h = r.acts.find((q) => q.why === 'snow'); if (h) return h.t - 0.9; } return e ? e.t0 + at : 0; }); editOf(r); zonesOf(r); const c = params.chapter; if (c === 'all' || c === 'intro') { this._chapter('Pick Your Animal'); this._shot(0); } else { this._begin(c === 'finale' ? r.log.find((e) => e.kind === 'wake').t0 - 6 : 0); }
  }
  _chapter(title) { this.chapterLog.push({ t: this.t, title }); }
  emit(type, d = {}) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: clamp(960 + (d.x || 0) * 46, 0, 1920), y: 540, p: d.p === undefined ? 1 : d.p, c: d.c === undefined ? -1 : d.c }; this.eventSeq++; }
  /** Töne des Laufs zwischen zwei Zeitpunkten weitergeben. */
  _hear(t1) { const S = this.race.sounds, k = Math.round(t1 / DT); while (this.cursor < S.length && S[this.cursor].step <= k) { const s = S[this.cursor++]; if (this.part === 'intro' && (s.type === 'event' || M.SOFT.has(s.type))) continue; this.emit(s.type === 'event' ? 'news' : s.type, s); } }
  _seek(t) { this.rt = t; const S = this.race.sounds, k = Math.round(t / DT); let i = 0; while (i < S.length && S[i].step <= k) i++; this.cursor = i; }
  _shot(k) { this.shot = k; if (k < 3) { this._seek(this.tease[k]); this.emit('cut'); } else this._seek(0); }
  _begin(at = 0) { this.part = 'race'; this.u = 0; this._seek(at); if (at === 0) this.cursor = 0; this.emit('go'); this._chapter(at ? 'The Mountain Wakes Up' : 'The Jungle'); this.told = at ? 99 : 1; }
  stepOnce() {
    if (this.phase === 'end') return; this.step++; this.t = this.step * this.dt; this.u += this.dt; const u = this.u, r = this.race, hit = (x) => u >= x - 1e-9 && u - this.dt < x - 1e-9;
    if (this.part === 'intro') {
      const k = Math.min(3, Math.floor(u / SHOT + 1e-9)); if (k !== this.shot) this._shot(k); if (k < 3) { this.rt = Math.min(r.len, this.tease[k] + (u - k * SHOT)); this._hear(this.rt); }
      for (let i = 0; i < A; i++) if (hit(3 * SHOT + 0.1 + i * CARD)) this.emit('hero', { c: i, x: (i - 3.5) * 2.4 }); if (hit(3 * SHOT + ROW + 0.05)) this.emit('pick'); for (let i = 0; i < 3; i++) if (hit(3 * SHOT + ROW + i * TICK)) this.emit('tick'); if (u >= INTRO - 1e-9) { if (this.cfg.chapter === 'intro') this.phase = 'end'; else this._begin(); } return;
    }
    const t0 = this.rt; this.rt = Math.min(r.len, t0 + this.dt); const t = this.rt; this._hear(t); const n0 = r.upcoming(t0), n1 = r.upcoming(t), at = (x) => t >= x && t0 < x; if (n0 && n1) for (const x of [3, 2, 1]) if (n0.in > x && n1.in <= x) this.emit('warn');
    for (const e of r.log) if (at(e.t0) && NEWS[e.kind] && !(e.kind === 'hiccup' && r.log.find((q) => q.kind === 'hiccup') !== e)) this._chapter(NEWS[e.kind].chapter); if (this.told < 8 && r.zoneLog[this.told] && at(r.zoneLog[this.told].t)) { this.emit('zone', { p: 1, c: this.told }); this.told++; }
    if (r.wonAt >= 0 && t >= r.wonAt) { const a = t - r.wonAt, b = t0 - r.wonAt, h = (x) => a >= x && b < x; if (at(r.wonAt)) this._chapter('The Winner'); for (const x of [0.02, 1.0, 2.0, 3.0]) if (h(x)) this.emit('bell', { p: 1 }); if (h(0.9)) this.emit('victory'); for (const x of [1.6, 4.4, 7.0, 9.6]) if (h(x)) this.emit('cheer'); if (h(6.0)) this.emit('gary', { x: -5 }); for (let i = 0; i < 12; i++) if (h(0.55 + i * 0.95)) this.emit('boom', { x: (i % 2 ? 1 : -1) * 9, p: 0.7 }); if (a >= M.PARTY + M.END - 1e-9) this.phase = 'end'; }
  }
  snapshot() { const r = this.race, L = r.all(this.rt).sort((a, b) => a.rank - b.rank); return { t: this.t, step: this.step, part: this.part, raceTime: this.rt, leader: ANIMALS[L[0].id].name, meters: L.map((p) => M.meters(p.y)), order: L.map((p) => ANIMALS[p.id].name), leads: r.leadLog.filter((q) => q.t <= this.rt).length, winner: this.rt >= r.wonAt ? r.winner : -1, phase: this.phase, summary: this.part === 'intro' ? 'Auftakt' : this.rt >= r.wonAt ? `Sieg: ${ANIMALS[r.winner].name}` : `Rennen · ${Math.floor(this.rt)} s · ${ANIMALS[L[0].id].name} führt auf ${M.meters(L[0].y)} m` }; }
  checkInvariants() { const errors = this.race.check(this.rt); return { ok: errors.length === 0, errors: errors.slice(0, 8) }; }
  stateHash() { return fnv1a([M.VERSION, this.step, this.part, this.shot, this.eventSeq, this.race.digest(this.rt)].join('|')).toString(16).padStart(8, '0'); }
  setParam(k, v) { this.cfg[k] = v; }
  destroy() {}
}
const NEWS = {
  gorilla: { title: 'GORILLA!', sub: 'HE BOWLS WITH COCONUTS', chapter: 'Coconut Gorilla' }, flood: { title: 'FLASH FLOOD!', sub: 'ONE OF THEM LOVES THIS', chapter: 'Flash Flood' }, toad: { title: 'GIANT TOAD!', sub: 'IT IS LUNCHTIME', chapter: 'Giant Toad' }, bees: { title: 'ANGRY BEES!', sub: 'THEY ONLY CHASE THE LEADER', chapter: 'Angry Bees' }, quake: { title: 'EARTHQUAKE!', sub: '…OR WAS THAT A STOMACH?', chapter: 'Earthquake' },
  skunk: { title: 'NERVOUS SKUNK!', sub: 'NOBODY MOVE. NOBODY SCARE HER.', chapter: 'Nervous Skunk' }, eagle: { title: 'GIANT EAGLE!', sub: 'LAST PLACE GETS A FREE RIDE', chapter: 'Giant Eagle' }, rocks: { title: 'FALLING ROCKS!', sub: 'GUS HAS WAITED ALL DAY FOR THIS', chapter: 'Falling Rocks' }, storm: { title: 'THUNDERSTORM!', sub: 'HIDE BEHIND THE ELEPHANT', chapter: 'Thunderstorm' },
  snore: { title: 'STRANGE WIND…', sub: 'IN… AND OUT… AND IN… AND OUT…', chapter: 'Strange Wind' }, yeti: { title: 'YETI!', sub: 'SNOWBALL FIGHT! HE STARTED IT.', chapter: 'The Yeti' }, wake: { title: 'THE MOUNTAIN WAKES UP!', sub: 'SOMETHING IS TICKLING ITS NOSE', chapter: 'The Mountain Wakes Up' }, hiccup: { title: 'HIC!', sub: 'NOW THE MOUNTAIN HAS HICCUPS', chapter: 'Hiccups' },
};
/** GARYs drei Auftritte unterwegs: ruhige Zwischenspiele ohne Alarmfarbe. */
const GARYS = [['WHO IS THAT?', 'A MOUSE. IN A BASKET. WITH CHEESE.'], ['THE MOUSE AGAIN!', 'HE STILL HAS NOT CLIMBED A SINGLE STEP'], ['OF COURSE HE FLIES', 'HIS PICNIC IS AT THE TOP']];
/** Schübe, an denen die zweite Meldung hängt: Sie erscheint erst, wenn es wirklich passiert, und sonst gar nicht. */
const MOMENT = { gorilla: 'coco', flood: 'surf', bees: 'honey', skunk: 'mask' };
function twistOf(r, e) { const h = TWIST[e.kind], k = MOMENT[e.kind]; if (!h || !k) return h; const b = r.boosts.find((q) => q.kind === k && q.t >= e.t0 && q.t < e.t0 + e.len); if (!b) return null; const a = Math.max(3.95, b.t - e.t0 + 0.15); return [a, a + 2.8, ...h.slice(2)]; }
/** Zweite Meldung im Ereignis: [von, bis, Titel, Unterzeile, Tier (Farbe) oder -1]. */
const TWIST = {
  gorilla: [4.2, 7.0, 'MOJO RIDES IT!', 'HE GREW UP IN A CIRCUS', 0], snore: [5.9, 8.9, 'SPEEDY FELL ASLEEP!', '…AND IS STILL OVERTAKING', 7],
  flood: [5.2, 8.0, 'HOPS IS SURFING!', 'BEST DAY OF HIS LIFE', 1], toad: [8.5, 11.2, 'BUUUURP!', 'TASTES LIKE FUR', -1], bees: [5.0, 7.8, 'BAO FOUND THE HONEY!', 'SPEED BOOST!', 2], skunk: [7.0, 9.8, 'BANDIT BROUGHT A GAS MASK!', 'WHO CARRIES THAT AROUND?', 3], eagle: [8.6, 11.6, 'NOW IT TAKES THE LEADER!', 'WRONG DIRECTION, THOUGH', -1],
  storm: [9.1, 11.6, 'ZAP!', 'THE LEADER IS ALWAYS THE TALLEST', -1], yeti: [12.9, 15.9, 'HE YELLED TOO LOUD!', 'AVALANCHE!', -1],
};
/** Was der Berg sagt: [von, bis, Text] im Ereignis wake; beim Schnarchen Z. */
const SAYS = [[1.9, 4.6, 'WHO IS TICKLING MY NOSE?'], [5.4, 6.7, 'AH…'], [6.8, 8.15, 'AAAAH…'], [8.2, 9.6, 'CHOOOO!!!'], [11.0, 13.9, 'OOPS. SORRY.']];
/** Bildregie: { cam, name, t, lineup }. Nur aus Ablauf und Zeit. */
function direct(sim) {
  const r = sim.race, near = sim.cfg.closeups !== false, t = sim.rt, one = (c) => ({ name: c.name, cam: CAMS[c.name](r, t, clamp((t - c.a) / (c.b - c.a), 0, 1), c), t, shot: c }), wide = () => ({ name: 'main', cam: CAMS.main(r, t), t });
  if (sim.part === 'intro') { const u = sim.u; if (sim.shot < 3) { const k = sim.shot, e = r.log.find((q) => q.kind === TEASE[k][0]), a = sim.tease[k]; return { ...one({ name: ['blast', 'toad', 'slide'][k], a, b: a + SHOT, e }), tease: k }; } const v = u - 3 * SHOT; if (v < ROW) return { name: 'row', cam: CAMS.row(r, 0, clamp(v / ROW, 0, 1)), t: 0, lineup: v }; return { name: 'rise', cam: CAMS.rise(r, 0, clamp((v - ROW) / PICK, 0, 1)), t: 0 }; }
  const w = r.wonAt; if (t >= w + M.PARTY) return { name: 'end', cam: CAMS.end(r, t, clamp((t - w - M.PARTY) / 4, 0, 1), {}), t }; if (!near) { if (t < w) return wide(); return { name: 'crew', cam: CAMS.crew(r, t, clamp((t - w) / M.PARTY, 0, 1)), t }; } const c = r.edit.find((q) => t >= q.a && t < q.b); return c ? one(c) : wide();
}
Object.assign(M, { GARYS, VERSION: 'summit-2', Simulation: SummitSimulation, direct, NEWS, TWIST, twistOf, SAYS, CHAPTERS, CAMS, CUTS, editOf, zonesOf, trackOf, SHOT, CARD, ROW, PICK, TICK, INTRO, TEASE }); void ZONES;
})();
