/* 4 Kingdoms, 3 Wars, 1 Emperor · 3D-Formen (nur Darstellung). Alles entsteht hier aus Dreiecken, ohne fremde Modelle.
 * Ein Eckpunkt hat zwölf Zahlen: Ort, Normale, Farbe (linear), Material, Feld, Zusatz (Bein, Kante, Tuchlänge). */
(function () {
'use strict';
const E = EBS.Empire, TAU = Math.PI * 2;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); };
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => a + (b - a) * t, blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Materialien: siehe Bildprogramm in view.js. */
const MAT = { matte: 0, top: 1, water: 2, lava: 3, ice: 4, glow: 5, sea: 6, edge: 7, icewall: 8, cloth: 10 };

class Mesh {
  constructor() { this.a = []; this.k = 0; this.t = -1; this.x = 0; this.f = null; }
  get count() { return this.a.length / 12; }
  /** Folgende Formen verschieben, um die Hochachse drehen und vergrößern. */
  place(x, y, z, rot = 0, s = 1, sy = s) { const c = Math.cos(rot), n = Math.sin(rot); this.f = (p) => [x + (p[0] * c + p[2] * n) * s, y + p[1] * sy, z + (p[2] * c - p[0] * n) * s]; return this; }
  free() { this.f = null; return this; }
  mat(k, x = 0) { this.k = k; this.x = x; return this; }
  tri(a, b, c, col, n = null, aux = null) {
    if (this.f) { a = this.f(a); b = this.f(b); c = this.f(c); n = null; } n = n || norm(cross(sub(b, a), sub(c, a)));
    const { k, t } = this; for (let i = 0; i < 3; i++) { const p = i === 0 ? a : i === 1 ? b : c; this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], k, t, aux ? aux[i] : this.x); }
  }
  quad(a, b, c, d, col, n = null, aux = null) { this.tri(a, b, c, col, n, aux && [aux[0], aux[1], aux[2]]); this.tri(a, c, d, col, n, aux && [aux[0], aux[2], aux[3]]); }
  box(x, y, z, w, h, d, col, rot = 0, taper = 1) {
    const c = Math.cos(rot), s = Math.sin(rot), P = (a, b, e, k) => [x + (a * c + e * s) * k, y + b, z + (e * c - a * s) * k], i = w / 2, j = d / 2;
    const A = [P(-i, 0, -j, 1), P(i, 0, -j, 1), P(i, 0, j, 1), P(-i, 0, j, 1)], B = [P(-i, h, -j, taper), P(i, h, -j, taper), P(i, h, j, taper), P(-i, h, j, taper)];
    this.quad(B[0], B[3], B[2], B[1], mul(col, 1.08)); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; this.quad(A[k], B[k], B[m], A[m], col); }
  }
  /** Drehkörper aus Ringen [Radius, Höhe]. */
  lathe(x, y, z, rings, n, col, phase = 0, tint = 0) {
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) {
      const a = phase + i * TAU / n, b = phase + (i + 1) * TAU / n, [r0, h0] = rings[r], [r1, h1] = rings[r + 1], p = (q, e, h) => [x + Math.cos(q) * e, y + h, z + Math.sin(q) * e], c = tint ? mul(col, 1 - tint / 2 + tint * hash(i * 7 + r * 13 + n)) : col;
      if (r0 < 1e-4) this.tri(p(a, 0, h0), p(b, r1, h1), p(a, r1, h1), c); else if (r1 < 1e-4) this.tri(p(a, r0, h0), p(b, r0, h0), p(a, 0, h1), c); else this.quad(p(a, r0, h0), p(b, r0, h0), p(b, r1, h1), p(a, r1, h1), c);
    }
  }
  tower(x, y, z, r0, r1, h, n, col, phase = 0) { this.lathe(x, y, z, [[r0, 0], [r1, h], [0, h]], n, col, phase); }
  cone(x, y, z, r, h, n, col, phase = 0) { this.lathe(x, y, z, [[r, 0], [0, h]], n, col, phase); }
  /** Runder Körper mit Kanten. */
  blob(x, y, z, rx, ry, rz, col, n = 7, m = 4, seed = 0, rough = 0) {
    const p = (i, j) => { const e = Math.PI * j / m, q = i * TAU / n + (j % 2) * Math.PI / n, k = 1 - rough / 2 + rough * hash(seed + (i % n) * 5 + j * 31); return [x + Math.cos(q) * Math.sin(e) * rx * k, y - Math.cos(e) * ry * k, z + Math.sin(q) * Math.sin(e) * rz * k]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = mul(col, 0.93 + 0.14 * hash(seed + i * 3 + j * 17)); if (j === 0) this.tri(p(0, 0), p(i, 1), p(i + 1, 1), c); else if (j === m - 1) this.tri(p(i, j), p(0, m), p(i + 1, j), c); else { this.tri(p(i, j), p(i, j + 1), p(i + 1, j), c); this.tri(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1), c); } }
  }
  /** Schlauch entlang von Punkten [x, y, z, Radius]. */
  tube(pts, n, col, stripe = null) {
    const rings = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u); return Array.from({ length: n }, (_, k) => { const q = k * TAU / n, c = Math.cos(q) * p[3], s = Math.sin(q) * p[3]; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; }); });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n; this.quad(rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k], stripe && i % 2 ? stripe : col); }
  }
}

// ---------------------------------------------------------------- Farben
const TEAM = E.TEAMS.map((t) => lin(t.col)), DARK = E.TEAMS.map((t) => lin(t.dark));
const GOLD = lin('#ffcf4a'), WOOD = lin('#8a5a35'), WOOD2 = lin('#6b4327'), STONE = lin('#d8dde2'), STONE2 = lin('#a9b4bf'), BLACK = lin('#2b2430'), BLACK2 = lin('#443846'), SAND = lin('#ecc88a'), SAND2 = lin('#d3a566'), SKIN = lin('#f2c79c'), WHITE = lin('#fbf6ea'), LEAF = lin('#2f8f3f'), LEAF2 = lin('#46ab4d'), IRON = lin('#c3ccd4');
const THEMES = {
  valley: { plain: '#b9cf7f', forest: '#a3c070', hill: '#c6c489', rock: '#98a0a4', rockTop: '#f2f5f7', cliff: '#9a7a58', cliff2: '#7c5f45', tree: ['#3f8f45', '#55a34a', '#2f7a42'], trunk: '#7a5232', side: '#8c9a55',
    sky: ['#8fd0f2', '#e6f6ff'], sun: [1.24, 1.13, 0.92], dir: [-0.55, 1, 0.42], up: [0.50, 0.58, 0.68], down: [0.32, 0.30, 0.24], seaA: '#0f6f96', seaB: '#3fb4c6', foam: '#f4ffff', haze: '#bfe6f5' },
  sea: { plain: '#eaf1f8', forest: '#dfe9f3', hill: '#d5e0ec', rock: '#7f90a8', rockTop: '#ffffff', cliff: '#7f93ad', cliff2: '#5e7391', tree: ['#3d7a72', '#4d8f86', '#2f665f'], trunk: '#5b4638', side: '#c3d3e4', ice: '#8fd6ee', snow: true,
    sky: ['#23386b', '#7f9fd0'], sun: [0.98, 1.0, 1.12], dir: [-0.62, 0.86, 0.4], up: [0.44, 0.52, 0.76], down: [0.26, 0.31, 0.46], seaA: '#0c2f56', seaB: '#2f7ea8', foam: '#eaf8ff', haze: '#8fb0d8' },
  volcano: { plain: '#7d6a66', forest: '#6f5f5c', hill: '#87706a', rock: '#4b4048', rockTop: '#6d5a5e', cliff: '#4a3638', cliff2: '#35262b', tree: ['#4b3a3a', '#5a4440', '#3c2f33'], trunk: '#2c2226', side: '#54444a', ash: true,
    sky: ['#2a1230', '#b4472f'], sun: [1.22, 0.93, 0.74], dir: [-0.6, 0.92, 0.3], up: [0.48, 0.34, 0.42], down: [0.42, 0.20, 0.14], seaA: '#250f1f', seaB: '#6d2430', foam: '#ff9a4a', haze: '#c05a3a' },
};
for (const t of Object.values(THEMES)) for (const k of ['plain', 'forest', 'hill', 'rock', 'rockTop', 'cliff', 'cliff2', 'trunk', 'side', 'ice', 'seaA', 'seaB', 'foam', 'haze']) if (t[k]) t[k] = lin(t[k]);
for (const t of Object.values(THEMES)) t.tree = t.tree.map(lin);

// ---------------------------------------------------------------- Landschaft
function tree(m, x, y, z, s, seed, th) {
  m.lathe(x, y, z, [[0.05 * s, 0], [0.035 * s, 0.34 * s]], 5, th.trunk, seed);
  if (th.ash) { for (let i = 0; i < 4; i++) { const a = seed + i * 1.7, h = (0.35 + i * 0.13) * s; m.tube([[x, y + h * 0.7, z, 0.028 * s], [x + Math.cos(a) * 0.2 * s, y + h + 0.16 * s, z + Math.sin(a) * 0.2 * s, 0.008 * s]], 4, th.tree[i % 3]); } m.tube([[x, y + 0.3 * s, z, 0.035 * s], [x + 0.05 * s, y + 0.85 * s, z, 0.01 * s]], 4, th.tree[0]); return; }
  const c = th.tree[Math.floor(hash(seed) * 3)];
  for (const [r, h, l, k] of [[0.30, 0.2, 0.5, 0.86], [0.24, 0.44, 0.46, 1], [0.165, 0.68, 0.42, 1.14]]) { m.cone(x, y + h * s, z, r * s, l * s, 7, mul(c, k), seed + h); if (th.snow) m.cone(x, y + (h + l * 0.42) * s, z, r * 0.62 * s, l * 0.6 * s, 7, th.rockTop, seed + h); }
}
function peak(m, x, y, z, r, h, seed, th, lavaCracks = false) {
  const n = 7, ring = (k, e) => Array.from({ length: n }, (_, i) => { const a = seed + i * TAU / n, q = r * e * (0.8 + 0.36 * hash(seed + i * 5 + k * 11)); return [x + Math.cos(a) * q, y + h * [0, 0.36, 0.7, 1][k] * (k ? 0.93 + 0.14 * hash(seed + i + k * 3) : 1), z + Math.sin(a) * q]; });
  const R = [ring(0, 1), ring(1, 0.7), ring(2, 0.36)], top = [x + r * 0.06, y + h, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = (k) => mul(k > 1 ? th.rockTop : th.rock, 0.82 + 0.32 * hash(seed + i * 9 + k)); m.quad(R[0][i], R[1][i], R[1][j], R[0][j], c(0)); m.quad(R[1][i], R[2][i], R[2][j], R[1][j], blend(c(1), th.rockTop, i % 3 === 0 ? 0.55 : 0)); if (lavaCracks && i % 3 === 0) m.mat(MAT.glow); m.tri(R[2][i], top, R[2][j], lavaCracks && i % 3 === 0 ? [1.6, 0.42, 0.06] : c(2)); m.mat(MAT.matte); }
}
const corner = (t, i, r, y) => { const a = Math.PI / 6 + i * Math.PI / 3; return [t.x + Math.cos(a) * r, y, t.z + Math.sin(a) * r]; };
const EDGE = [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0]];
/** Fester Teil der Karte. Farben der Reiche, Risse und offene Eisfelder liest das Bildprogramm aus der Feldtabelle. */
function board(w) {
  const m = new Mesh(), th = THEMES[w.map.id], UP = [0, 1, 0], deep = -1.25, liquid = (t) => t.terrain === 'water' || t.terrain === 'lava' || t.terrain === 'bridge';
  const caves = new Map((w.caves || []).map((c) => [c.cave, c.land]));
  for (const t of w.tiles) {
    const seed = t.id * 17 + w.seed, h = t.height, wet = t.terrain === 'water' || t.terrain === 'lava', ice = t.terrain === 'ice', around = EDGE.map(([q, r]) => w.tiles[w.lookup.get(`${t.q + q},${t.r + r}`)]);
    m.t = t.id;
    const flow = w.map.id === 'volcano' ? MAT.lava : MAT.water, ground = ice ? th.ice : t.terrain === 'mountain' || t.terrain === 'volcano' ? th.rock : t.terrain === 'forest' ? th.forest : t.terrain === 'hill' ? th.hill : t.terrain === 'bridge' ? WOOD : th.plain;
    if (wet || t.terrain === 'bridge') { m.mat(flow); for (let i = 0; i < 6; i++) m.tri([t.x, 0.1, t.z], corner(t, i, 1.0, 0.1), corner(t, i + 1, 1.0, 0.1), [0.1, 0.1, 0.1], UP); }
    if (!wet && t.terrain !== 'bridge') {
      m.mat(ice ? MAT.ice : MAT.top);
      for (let i = 0; i < 6; i++) { const c = mul(ground, 0.97 + 0.06 * hash(seed + i)); m.tri([t.x, h, t.z], corner(t, i, 0.95, h), corner(t, i + 1, 0.95, h), c, UP); m.quad(corner(t, i, 0.95, h), corner(t, i, 1, h - 0.05), corner(t, i + 1, 1, h - 0.05), corner(t, i + 1, 0.95, h), mul(c, 0.8)); }
    }
    // Steilwände: am Rand der Insel, an Flüssen und zwischen Eisfeldern, die aufbrechen können.
    for (let i = 0; i < 6; i++) {
      const n = around[i]; if (n && !ice && n.terrain !== 'ice' && !(liquid(n) && !liquid(t))) continue; if (liquid(t) && n) continue;
      const top = liquid(t) ? 0.1 : h - 0.05, bottom = n ? (liquid(n) ? 0.05 : -0.35) : deep, mid = mix(top, bottom, 0.42);
      m.mat(ice ? MAT.icewall : MAT.matte); const a = ice ? mul(th.ice, 0.75) : th.side, b = mul(n ? th.cliff : th.cliff, 0.86 + 0.28 * hash(seed + i * 3));
      m.quad(corner(t, i, 1, top), corner(t, i, 1, top - 0.1), corner(t, i + 1, 1, top - 0.1), corner(t, i + 1, 1, top), a);
      m.quad(corner(t, i, 1, top - 0.1), corner(t, i, 0.985, mid), corner(t, i + 1, 0.985, mid), corner(t, i + 1, 1, top - 0.1), ice ? a : b); m.quad(corner(t, i, 0.985, mid), corner(t, i, 1.04, bottom), corner(t, i + 1, 1.04, bottom), corner(t, i + 1, 0.985, mid), ice ? mul(a, 0.7) : mul(th.cliff2, 0.86 + 0.28 * hash(seed + i * 5)));
      if (!n && hash(seed + i * 11) > 0.45) { const p = corner(t, i, 1.02, 0), q = corner(t, i + 1, 1.02, 0), k = hash(seed + i), s = 0.16 + 0.2 * hash(seed + i * 7); m.mat(MAT.matte); m.blob(mix(p[0], q[0], k), -0.98, mix(p[2], q[2], k), s * 1.2, s, s, blend(th.rock, th.cliff, 0.4), 6, 3, seed + i, 0.5); }
    }
    // Grenzen: je Kante ein Leuchtstreifen, sichtbar nur, wenn das Nachbarfeld jemand anderem gehört.
    if (E.passable(t)) for (let i = 0; i < 6; i++) { m.mat(MAT.edge, i); const y = (t.terrain === 'bridge' ? 0.34 : h) + 0.03; m.quad(corner(t, i, 0.98, y), corner(t, i + 1, 0.98, y), corner(t, i + 1, 0.87, y), corner(t, i, 0.87, y), WHITE, UP); }
    m.mat(MAT.matte); const rock = (x, z, s, k) => m.blob(t.x + x, h + s * 0.35, t.z + z, s, s * 0.8, s * 0.9, th.rock, 6, 3, seed + k, 0.5);
    if (t.terrain === 'mountain') {
      if (caves.has(t.id)) {
        const g = w.tiles[caves.get(t.id)], a = Math.atan2(g.x - t.x, g.z - t.z), l = [Math.sin(a), Math.cos(a)]; peak(m, t.x - l[0] * 0.3, h, t.z - l[1] * 0.3, 0.98, 1.95, seed, th); m.place(t.x + l[0] * 0.48, h - 0.12, t.z + l[1] * 0.48, a);
        for (let i = 0; i < 7; i++) { const q = Math.PI * (i + 0.5) / 7; m.blob(Math.cos(q) * 0.6, 0.08 + Math.sin(q) * 0.78, 0, 0.2, 0.2, 0.24, mul(th.rock, 1.12), 6, 3, seed + i, 0.35); } m.box(0, 0, -0.05, 1.1, 0.72, 0.12, [0.012, 0.01, 0.014]); m.lathe(0, 0.42, -0.08, [[0.5, 0], [0, 0.3]], 7, [0.012, 0.01, 0.014]); m.free();
      } else { peak(m, t.x - 0.12, h, t.z + 0.05, 0.74, 1.15 + hash(seed) * 0.75, seed, th, th.ash); peak(m, t.x + 0.42, h, t.z - 0.24, 0.46, 0.65 + hash(seed + 2) * 0.35, seed + 22, th); peak(m, t.x - 0.38, h, t.z - 0.42, 0.4, 0.55, seed + 9, th); }
    } else if (t.terrain === 'forest' && t.hq < 0) { const n = 3 + Math.floor(hash(seed) * 3); for (let i = 0; i < n; i++) { const a = 2.5 + i * 1.05 + hash(seed + i) * 0.4, r = 0.6 + hash(seed + i * 4) * 0.12; tree(m, t.x + Math.cos(a) * r, h, t.z + Math.sin(a) * r, 0.78 + hash(seed + i * 10) * 0.4, seed + i, th); } }
    else if (t.terrain === 'hill' && t.hq < 0) { rock(-0.46, -0.42, 0.3, 1); rock(0.02, -0.62, 0.2, 2); rock(0.55, -0.4, 0.17, 3); }
    else if (t.terrain === 'plain' && t.hq < 0) { if (hash(seed) > 0.72) tree(m, t.x - 0.55, h, t.z - 0.42, 0.7 + hash(seed + 3) * 0.3, seed, th); else if (hash(seed + 1) > 0.55) { for (let i = 0; i < 4; i++) { const a = hash(seed + i * 3) * TAU, r = 0.35 + hash(seed + i) * 0.35; m.mat(th.ash && i % 2 ? MAT.glow : MAT.matte); m.blob(t.x + Math.cos(a) * r, h + 0.03, t.z + Math.sin(a) * r, 0.05, 0.05, 0.05, th.snow ? th.rockTop : th.ash ? [1.3, 0.35, 0.05] : [lin('#fff3c9'), lin('#f48fb0'), lin('#fbd64c')][i % 3], 5, 3, seed + i); } m.mat(MAT.matte); } }
    if (t.terrain === 'bridge') {
      const a = Math.atan2(...(() => { const o = around.map((n, i) => (n && !liquid(n) ? i : -1)).filter((i) => i >= 0), i = o.length ? o[0] : 0, q = Math.PI / 6 + i * Math.PI / 3 + Math.PI / 6; return [Math.cos(q), Math.sin(q)]; })());
      m.place(t.x, 0, t.z, a); for (let i = -5; i <= 5; i++) m.box(0, 0.24 + 0.1 * (1 - (i / 6) ** 2), i * 0.185, 1.22, 0.07, 0.165, mul(i % 2 ? WOOD : WOOD2, 1.15)); for (const s of [-1, 1]) { for (const z of [-0.8, 0, 0.8]) m.box(s * 0.6, 0.02, z, 0.11, 0.66, 0.11, WOOD2); m.box(s * 0.6, 0.52, 0, 0.07, 0.07, 1.8, WOOD); } m.free();
    }
    if (t.terrain === 'outpost') {
      // Goldmine: Hügel mit Stolleneingang und Goldklumpen.
      m.blob(t.x, h, t.z - 0.12, 0.66, 0.62, 0.5, mul(th.rock, 1.1), 8, 4, seed, 0.3); m.box(t.x, h, t.z + 0.32, 0.42, 0.42, 0.12, [0.012, 0.01, 0.014]); for (const s of [-1, 1]) m.box(t.x + s * 0.24, h, t.z + 0.36, 0.08, 0.48, 0.1, WOOD); m.box(t.x, h + 0.44, t.z + 0.36, 0.6, 0.09, 0.12, WOOD2);
      m.mat(MAT.matte); for (let i = 0; i < 9; i++) { const a = i * 0.8 + 0.4, r = 0.62 + 0.16 * hash(seed + i); m.blob(t.x + Math.cos(a) * r, h + 0.08, t.z + Math.sin(a) * r * 0.9, 0.12, 0.11, 0.11, mul(GOLD, 1.15), 6, 3, seed + i, 0.3); } m.blob(t.x, h + 0.66, t.z - 0.12, 0.2, 0.16, 0.18, mul(GOLD, 1.25), 6, 3, seed, 0.3);
    }
  }
  if (w.map.id === 'volcano') {
    m.t = -1; const c = w.center, rock = THEMES.volcano.rock, n = 14, R = [[2.72, 0], [2.1, 0.62], [1.42, 1.55], [0.92, 2.35], [0.66, 2.25], [0.52, 1.95]];
    m.mat(MAT.matte); for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const p = (k, q) => { const a = q * TAU / n, e = R[k][0] * (k < 4 ? 0.9 + 0.2 * hash(q % n * 7 + k * 3) : 1); return [c.x + Math.cos(a) * e, 0.3 + R[k][1] * (k ? 0.95 + 0.1 * hash(q % n * 3 + k) : 1), c.z + Math.sin(a) * e]; }, vein = r < 4 && (i === 2 || i === 6 || i === 11); m.mat(vein ? MAT.lava : MAT.matte); m.quad(p(r, i), p(r + 1, i), p(r + 1, i + 1), p(r, i + 1), mul(rock, 0.75 + 0.4 * hash(i * 5 + r * 13))); }
    m.mat(MAT.lava); for (let i = 0; i < n; i++) { const a = i * TAU / n, b = (i + 1) * TAU / n; m.tri([c.x, 2.28, c.z], [c.x + Math.cos(a) * 0.62, 2.28, c.z + Math.sin(a) * 0.62], [c.x + Math.cos(b) * 0.62, 2.28, c.z + Math.sin(b) * 0.62], WHITE, UP); }
  }
  // Meer
  m.t = -1; m.mat(MAT.sea); const N = 24, L = 74; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (k) => -L + 2 * L * k / N; m.quad([x(i), -1.0, x(j)], [x(i), -1.0, x(j + 1)], [x(i + 1), -1.0, x(j + 1)], [x(i + 1), -1.0, x(j)], th.seaA, UP); }
  return m;
}

// ---------------------------------------------------------------- Burgen, je Reich eine eigene Bauart
function flag(m, x, y, z, h, col, w = 0.62) { m.mat(MAT.matte).lathe(x, y, z, [[0.022, 0], [0.016, h]], 5, IRON); m.blob(x, y + h, z, 0.045, 0.045, 0.045, GOLD, 5, 3); m.mat(MAT.cloth); const n = 6, H = 0.3; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, top = y + h - 0.05; m.quad([x + a * w, top, z], [x + b * w, top, z], [x + b * w, top - H * (1 - b * 0.3), z], [x + a * w, top - H * (1 - a * 0.3), z], mul(col, i % 2 ? 1.1 : 0.98), [0, 0.3, 1], [a, b, b, a]); } m.mat(MAT.matte); }
function windowGlow(m, x, y, z, w, h, d, col = [1.5, 0.95, 0.32]) { m.mat(MAT.glow).box(x, y, z, w, h, d, col); m.mat(MAT.matte); }
const CASTLES = [
  function azur(m) {
    m.lathe(0, 0, 0, [[1.24, 0], [1.18, 0.14], [0, 0.14]], 12, STONE2, 0, 0.12);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * TAU / 6, x = Math.cos(a) * 0.93, z = Math.sin(a) * 0.93, b = a + TAU / 6, x2 = Math.cos(b) * 0.93, z2 = Math.sin(b) * 0.93; m.box((x + x2) / 2, 0.1, (z + z2) / 2, 0.86, 0.46, 0.13, STONE, -(a + b) / 2 + Math.PI / 2); m.tower(x, 0.1, z, 0.2, 0.175, 0.78, 9, STONE); m.lathe(x, 0.86, z, [[0.175, 0], [0.235, 0.06], [0.235, 0.13], [0, 0.13]], 9, STONE2); m.cone(x, 0.98, z, 0.25, 0.5, 9, TEAM[0]); }
    m.box(0, 0.1, 0.84, 0.36, 0.56, 0.2, STONE2); m.box(0, 0.1, 0.945, 0.2, 0.36, 0.02, WOOD2);
    m.tower(0, 0.1, -0.05, 0.47, 0.4, 1.35, 10, STONE); m.lathe(0, 1.42, -0.05, [[0.4, 0], [0.52, 0.1], [0.52, 0.24], [0, 0.24]], 10, STONE2); for (let i = 0; i < 10; i += 1) { const a = i * TAU / 10; m.box(Math.cos(a) * 0.47, 1.64, -0.05 + Math.sin(a) * 0.47, 0.11, 0.12, 0.11, STONE, -a); }
    m.tower(0, 1.6, -0.05, 0.3, 0.28, 0.4, 9, STONE); m.cone(0, 1.98, -0.05, 0.42, 0.82, 9, TEAM[0]);
    for (const [x, y, z] of [[0, 1.02, 0.37], [-0.18, 0.72, 0.35], [0.18, 0.72, 0.35], [0, 1.74, 0.2]]) windowGlow(m, x, y, z, 0.09, 0.17, 0.05); flag(m, 0, 2.72, -0.05, 0.62, TEAM[0]);
  },
  function ember(m) {
    m.lathe(0, 0, 0, [[1.3, 0], [1.18, 0.16], [0, 0.16]], 8, BLACK, Math.PI / 8, 0.2); const four = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const [x, z] = four[i], [x2, z2] = four[(i + 1) % 4]; m.box((x + x2) * 0.39, 0.12, (z + z2) * 0.39, i % 2 ? 0.16 : 1.4, 0.52, i % 2 ? 1.4 : 0.16, BLACK2); m.lathe(x * 0.78, 0.12, z * 0.78, [[0.29, 0], [0.2, 0.95], [0.27, 1.02], [0, 1.02]], 4, BLACK, Math.PI / 4); m.cone(x * 0.78, 1.1, z * 0.78, 0.17, 0.62, 4, DARK[1], Math.PI / 4); windowGlow(m, x * 0.78, 0.62, z * 0.78 + 0.17, 0.08, 0.2, 0.05, [2.4, 0.42, 0.06]); }
    m.box(0, 0.12, 0.8, 0.44, 0.62, 0.24, BLACK); windowGlow(m, 0, 0.12, 0.915, 0.24, 0.38, 0.02, [2.2, 0.5, 0.08]);
    m.lathe(0, 0.12, 0, [[0.62, 0], [0.4, 1.3], [0.54, 1.46], [0.5, 1.6], [0, 1.6]], 6, BLACK2, 0, 0.18); for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = Math.cos(a), s = Math.sin(a); m.tube([[c * 0.46, 1.62, s * 0.46, 0.09], [c * 0.64, 1.9, s * 0.64, 0.07], [c * 0.58, 2.24, s * 0.58, 0.012]], 5, TEAM[1]); }
    m.mat(MAT.lava).lathe(0, 1.74, 0, [[0.42, 0], [0, 0.03]], 8, WHITE); m.mat(MAT.matte); for (const x of [-0.16, 0.16]) windowGlow(m, x, 1.02, 0.4, 0.13, 0.1, 0.06, [2.6, 0.5, 0.06]); windowGlow(m, 0, 0.72, 0.5, 0.3, 0.07, 0.05, [2.6, 0.5, 0.06]);
    flag(m, 0.78, 1.7, 0.78, 0.5, TEAM[1], 0.5); flag(m, -0.78, 1.7, 0.78, 0.5, TEAM[1], 0.5);
  },
  function jade(m) {
    m.lathe(0, 0, 0, [[1.24, 0], [1.14, 0.12], [0, 0.12]], 11, mul(LEAF2, 0.9), 0, 0.2); for (let i = 0; i < 20; i++) { const a = i * TAU / 20; if (i === 5) continue; m.lathe(Math.cos(a) * 1.04, 0.08, Math.sin(a) * 1.04, [[0.115, 0], [0.105, 0.5 + 0.08 * (i % 3)], [0, 0.66 + 0.08 * (i % 3)]], 5, i % 2 ? WOOD : WOOD2, i); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; m.tube([[Math.cos(a) * 0.72, 0.06, Math.sin(a) * 0.72, 0.07], [Math.cos(a) * 0.38, 0.24, Math.sin(a) * 0.38, 0.15], [0, 0.7, 0, 0.2]], 5, WOOD2); }
    m.tube([[0, 0.1, 0, 0.42], [0.04, 0.8, 0, 0.3], [-0.03, 1.5, 0, 0.26], [0, 2.1, 0, 0.2]], 8, WOOD); const hut = (x, y, z, s) => { m.lathe(x, y, z, [[0.34 * s, 0], [0.34 * s, 0.06]], 8, WOOD2); m.tower(x, y + 0.05, z, 0.22 * s, 0.22 * s, 0.3 * s, 7, lin('#e2c48d')); m.lathe(x, y + 0.32 * s, z, [[0.36 * s, 0], [0.13 * s, 0.24 * s], [0, 0.46 * s]], 7, TEAM[2]); windowGlow(m, x, y + 0.13 * s, z + 0.2 * s, 0.09 * s, 0.12 * s, 0.05); };
    m.lathe(0, 0.82, 0, [[0.3, -0.1], [0.62, 0], [0.62, 0.07], [0, 0.07]], 10, WOOD2); hut(0.62, 0.72, 0.3, 1.05); hut(-0.6, 0.98, 0.26, 1); hut(0.05, 1.18, 0.4, 1.1);
    for (const [x, y, z, r, k] of [[0, 2.42, -0.08, 0.66, 1], [-0.56, 2.1, -0.2, 0.46, 0.86], [0.56, 2.12, -0.22, 0.48, 0.9], [0.3, 2.66, 0.1, 0.42, 1.14], [-0.32, 2.62, 0.08, 0.4, 1.1], [0, 2.08, -0.5, 0.46, 0.8]]) m.blob(x, y, z, r, r * 0.78, r, mul(blend(LEAF, TEAM[2], 0.45), k), 8, 5, x * 50 + 9, 0.22);
    flag(m, 0.02, 2.9, 0, 0.62, TEAM[2]);
  },
  function solar(m) {
    m.box(0, 0, 0, 2.24, 0.2, 2.24, SAND2, 0, 0.97); m.box(0, 0.2, 0, 1.74, 0.34, 1.74, SAND, 0, 0.93); m.box(0, 0.54, 0, 1.24, 0.34, 1.24, mul(SAND, 1.06), 0, 0.93); m.box(0, 0.88, 0, 0.86, 0.08, 0.86, SAND2);
    for (let i = 0; i < 7; i++) m.box(0, 0.12 + i * 0.11, 1.13 - i * 0.085, 0.46, 0.1, 0.12, WHITE); for (const x of [-1, 1]) { m.box(x * 0.29, 0.1, 0.9, 0.1, 0.42, 0.52, SAND2, 0, 1); }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.lathe(x * 0.98, 0.18, z * 0.98, [[0.17, 0], [0.105, 1.02]], 4, SAND, Math.PI / 4); m.cone(x * 0.98, 1.2, z * 0.98, 0.11, 0.2, 4, GOLD, Math.PI / 4); m.tower(x * 0.31, 0.94, z * 0.31, 0.065, 0.06, 0.5, 7, WHITE); }
    m.box(0, 1.42, 0, 0.88, 0.09, 0.88, SAND2); windowGlow(m, 0, 0.95, 0, 0.42, 0.42, 0.42, [1.7, 1.0, 0.25]);
    m.lathe(0, 1.5, 0, [[0.42, 0], [0.44, 0.12], [0.36, 0.32], [0.2, 0.5], [0.05, 0.6], [0, 0.78]], 12, TEAM[3], 0, 0.12); m.mat(MAT.glow); m.lathe(0, 2.48, 0, [[0, -0.17], [0.17, 0], [0, 0.17]], 10, [1.7, 1.15, 0.3]); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; m.tube([[Math.cos(a) * 0.2, 2.48 + Math.sin(a) * 0.2, 0, 0.045], [Math.cos(a) * 0.36, 2.48 + Math.sin(a) * 0.36, 0, 0.006]], 4, [1.6, 0.95, 0.2]); } m.mat(MAT.matte);
    flag(m, -0.62, 0.86, 0.62, 0.86, TEAM[3], 0.5); flag(m, 0.62, 0.86, 0.62, 0.86, TEAM[3], 0.5);
  },
];
/** Trümmer mit der Fahne des Eroberers. */
function ruin(m, by) { m.lathe(0, 0, 0, [[1.16, 0], [1.05, 0.1], [0, 0.1]], 9, BLACK2, 0, 0.2); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.25 + 0.75 * hash(i * 3 + 1), s = 0.12 + 0.17 * hash(i * 7); m.blob(Math.cos(a) * r, 0.14, Math.sin(a) * r, s * 1.2, s, s, mul(i % 3 ? STONE2 : STONE, 0.62 + 0.3 * hash(i)), 6, 3, i, 0.5); } m.box(-0.45, 0.08, -0.3, 0.3, 0.7, 0.26, mul(STONE2, 0.7), 0.3, 0.8); m.box(0.5, 0.08, -0.42, 0.24, 0.5, 0.24, mul(STONE2, 0.62), -0.4, 0.75); flag(m, 0, 0.1, 0.1, 1.75, TEAM[by], 0.95); }

// ---------------------------------------------------------------- Krieger (Blick nach +z). Zusatz: 1 und 2 Beine, 3 Waffenarm.
const SOLDIERS = [0, 1, 2, 3].map((id) => () => {
  const m = new Mesh(), c = TEAM[id], d = DARK[id], boot = lin('#3a2c2a'), leg = [d, lin('#3a2530'), WOOD2, WHITE][id];
  for (const s of [-1, 1]) { m.mat(0, s < 0 ? 1 : 2); m.box(s * 0.055, 0.03, 0, 0.075, 0.13, 0.085, leg); m.box(s * 0.055, 0, 0.015, 0.085, 0.05, 0.12, boot); }
  m.mat(0, 0); m.lathe(0, 0.14, 0, [[0.125, 0], [0.135, 0.08], [0.095, 0.21], [0, 0.21]], 8, c); m.lathe(0, 0.2, 0, [[0.139, 0], [0.137, 0.035]], 8, id === 3 ? GOLD : id === 2 ? WHITE : d); m.blob(0, 0.43, 0, 0.115, 0.115, 0.11, SKIN, 8, 5, id);
  for (const s of [-1, 1]) m.box(s * 0.045, 0.42, 0.098, 0.024, 0.036, 0.02, [0.01, 0.01, 0.015]);
  if (id === 0) { m.lathe(0, 0.45, 0, [[0.128, 0], [0.125, 0.09], [0.07, 0.14], [0, 0.15]], 8, IRON); m.box(0, 0.36, 0.115, 0.026, 0.13, 0.02, IRON); m.tube([[0, 0.58, -0.02, 0.035], [0, 0.68, -0.07, 0.045], [0, 0.66, -0.17, 0.02]], 5, c); }
  if (id === 1) { m.lathe(0, 0.44, 0, [[0.13, 0], [0.12, 0.09], [0, 0.15]], 6, BLACK2); for (const s of [-1, 1]) m.tube([[s * 0.11, 0.51, 0, 0.035], [s * 0.21, 0.56, 0, 0.028], [s * 0.22, 0.68, 0.01, 0.006]], 5, WHITE); }
  if (id === 2) { m.lathe(0, 0.4, -0.015, [[0.145, 0], [0.13, 0.1], [0.06, 0.19], [0, 0.32]], 7, lin('#a6f06a')); m.tube([[0.08, 0.52, -0.03, 0.03], [0.16, 0.66, -0.1, 0.006]], 4, WHITE); m.box(0, 0.14, -0.125, 0.22, 0.24, 0.05, lin('#8fe05a')); }
  if (id === 3) { m.lathe(0, 0.47, 0, [[0.125, 0], [0.155, 0.05], [0.13, 0.12], [0, 0.16]], 8, WHITE); m.blob(0, 0.56, 0.12, 0.035, 0.035, 0.03, [1, 0.12, 0.08], 5, 3); m.tube([[0, 0.61, 0.06, 0.02], [0, 0.72, 0.04, 0.008]], 4, GOLD); }
  // Schild links
  if (id !== 2) { m.place(-0.175, 0.24, 0.05, -0.35); m.lathe(0, 0, 0, [[0, -0.12], [0.1, -0.03], [0.1, 0.07], [0, 0.1]], id === 1 ? 4 : 8, mul(c, 1.15)); m.blob(0, 0, 0.09, 0.035, 0.035, 0.03, GOLD, 5, 3); m.free(); } else m.tube([[-0.13, 0.3, 0.02, 0.035], [-0.17, 0.26, 0.12, 0.03]], 5, c);
  m.mat(0, 3); m.tube([[0.12, 0.31, 0, 0.035], [0.165, 0.24, 0.08, 0.032]], 5, id === 3 ? WHITE : c);
  if (id === 0) { m.tube([[0.17, 0.02, 0.09, 0.013], [0.17, 0.74, 0.09, 0.013]], 4, WOOD); m.cone(0.17, 0.72, 0.09, 0.035, 0.13, 4, IRON); }
  if (id === 1) { m.tube([[0.17, 0.12, 0.09, 0.015], [0.17, 0.62, 0.09, 0.015]], 4, WOOD2); m.box(0.17, 0.5, 0.15, 0.03, 0.15, 0.13, IRON); }
  if (id === 2) { m.tube([[0.17, 0.02, 0.06, 0.008], [0.17, 0.12, 0.14, 0.016], [0.17, 0.28, 0.17, 0.018], [0.17, 0.44, 0.14, 0.016], [0.17, 0.54, 0.06, 0.008]], 4, WOOD); }
  if (id === 3) { m.tube([[0.17, 0.26, 0.1, 0.018], [0.17, 0.4, 0.15, 0.026], [0.17, 0.53, 0.13, 0.022], [0.17, 0.62, 0.05, 0.004]], 4, IRON); }
  return m;
});
/** Mammut (Blick nach +z), Zusatz 1 und 2 für die schräg gegenüberliegenden Beinpaare. */
function mammoth() {
  const m = new Mesh(), fur = lin('#8a5634'), fur2 = lin('#6c4127'), ivory = lin('#fff3d8');
  for (const [x, z, k] of [[-0.24, 0.36, 1], [0.24, 0.36, 2], [-0.24, -0.4, 2], [0.24, -0.4, 1]]) { m.mat(0, k); m.lathe(x, 0, z, [[0.15, 0], [0.14, 0.3], [0.19, 0.5]], 7, fur2); m.lathe(x, 0, z, [[0.16, 0], [0.155, 0.06]], 7, ivory); }
  m.mat(0, 0); m.blob(0, 0.76, -0.1, 0.44, 0.4, 0.66, fur, 9, 6, 3, 0.1); m.blob(0, 0.98, 0.16, 0.36, 0.36, 0.36, mul(fur, 1.1), 8, 5, 8, 0.12); m.lathe(0, 0.36, -0.05, [[0.36, 0], [0.45, 0.24]], 9, fur2, 0, 0.3);
  m.blob(0, 0.98, 0.62, 0.29, 0.32, 0.28, mul(fur, 1.16), 8, 5, 12, 0.08); m.blob(0, 1.27, 0.58, 0.17, 0.13, 0.17, fur2, 7, 4, 5, 0.2); for (const s of [-1, 1]) { m.blob(s * 0.3, 1.0, 0.52, 0.07, 0.19, 0.15, fur2, 6, 4, 6); m.blob(s * 0.14, 1.04, 0.86, 0.045, 0.05, 0.03, [0.9, 0.9, 0.88], 6, 4); m.blob(s * 0.135, 1.035, 0.885, 0.026, 0.032, 0.02, [0.01, 0.01, 0.01], 5, 3); m.tube([[s * 0.17, 0.8, 0.8, 0.055], [s * 0.3, 0.55, 1.0, 0.05], [s * 0.3, 0.5, 1.24, 0.038], [s * 0.18, 0.66, 1.38, 0.008]], 6, ivory); }
  m.tube([[0, 0.92, 0.86, 0.12], [0, 0.66, 1.0, 0.095], [0, 0.38, 1.02, 0.075], [0, 0.22, 1.12, 0.06], [0, 0.26, 1.22, 0.05]], 7, mul(fur, 1.05)); m.tube([[0, 0.86, -0.74, 0.035], [0, 0.6, -0.86, 0.02], [0, 0.5, -0.86, 0.04]], 5, fur2); return m;
}

// ---------------------------------------------------------------- Krake und Drache, je Bild neu geformt
/** Ein Fangarm am Ort c. grow 0 bis 1 hebt ihn aus dem Loch. */
function tentacle(m, c, grow, time, seed, big = 1) {
  const n = 15, skin = lin('#b0418f'), skin2 = lin('#8a2f7c'), pale = lin('#ffb3d0'), H = 2.5 * big * grow, dir = seed * 2.4, pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n, sway = Math.sin(time * 1.9 + seed * 3 - k * 2.6) * 0.5 * k * k, curl = k > 0.55 ? (k - 0.55) / 0.45 : 0, a = dir + sway, r = 0.95 * big * k * k * (0.55 + 0.45 * Math.sin(time * 1.1 + seed)) * grow; pts.push([c.x + Math.cos(a) * r + Math.cos(a + 1.6) * curl * 0.3 * Math.sin(time * 2.2 + seed), c.y - 0.45 + H * Math.sin(k * Math.PI * 0.62) / 0.93, c.z + Math.sin(a) * r, 0.31 * big * Math.pow(1 - k * 0.94, 0.8)]); }
  m.mat(0); m.tube(pts, 8, skin, skin2); for (let i = 2; i < n - 1; i++) { const p = pts[i], a = dir + 0.2; m.blob(p[0] + Math.cos(a) * p[3] * 0.9, p[1], p[2] + Math.sin(a) * p[3] * 0.9, p[3] * 0.34, p[3] * 0.34, p[3] * 0.34, pale, 5, 3); }
}
function krakenHead(m, c, grow, time) {
  if (grow <= 0.02) return; c = { ...c }; const y = c.y - 1.7 + 1.85 * grow, K = 1.38, skin = lin('#b0418f'), pulse = 1 + 0.03 * Math.sin(time * 3); m.mat(0); m.place(c.x, y, c.z, 0.16, K); c.x = 0; c.z = 0; m.blob(0, 0.45, 0, 0.68 * pulse, 0.92, 0.66 * pulse, skin, 11, 7, 4, 0.06); for (let i = 0; i < 5; i++) m.blob(c.x - 0.3 + i * 0.16, 0.95 + 0.14 * Math.sin(i * 2), c.z + 0.36 - 0.05 * Math.abs(i - 2), 0.07, 0.07, 0.05, lin('#8a2f7c'), 5, 3, i);
  const blink = (time % 4.2) < 0.14 ? 0.15 : 1; for (const s of [-1, 1]) { m.blob(c.x + s * 0.27, 0.42, c.z + 0.55, 0.2, 0.22 * blink, 0.13, [1, 0.94, 0.7], 9, 6); m.blob(c.x + s * 0.27 + 0.03 * Math.sin(time), 0.4, c.z + 0.66, 0.07, 0.15 * blink, 0.05, [0.01, 0.01, 0.02], 7, 5); m.tube([[c.x + s * 0.06, 0.6, c.z + 0.66, 0.045], [c.x + s * 0.46, 0.76, c.z + 0.56, 0.05]], 5, lin('#7a2468')); } m.free(); }
/** Drache; pos Ort, rot Flugrichtung um die Hochachse, flap Flügelstellung, fire 0 bis 1 öffnet das Maul. */
function dragon(m, pos, rot, time, fire, s = 1) {
  const red = lin('#c8321f'), dark = lin('#7d1a1c'), belly = lin('#ffc46b'), horn = lin('#fff0cf'), f = Math.sin(time * 5.2), wave = (z) => 0.09 * Math.sin(time * 5.2 - z * 1.3);
  m.place(pos[0], pos[1] + 0.12 * -f, pos[2], rot, s); m.mat(0);
  m.tube([[0, wave(-3.4) + 0.12, -3.3, 0.02], [0, wave(-2.7), -2.6, 0.12], [0, wave(-1.9), -1.8, 0.22], [0, 0, -0.95, 0.38], [0, 0.02, -0.2, 0.53], [0, 0.05, 0.5, 0.48], [0, 0.18, 1.05, 0.3], [0, 0.42, 1.5, 0.23], [0, 0.6, 1.85, 0.24]], 9, red); m.tube([[0, -0.32, -0.9, 0.12], [0, -0.38, -0.1, 0.26], [0, -0.3, 0.6, 0.22], [0, 0, 1.1, 0.12]], 6, belly);
  m.cone(0, wave(-3.4) - 0.1, -3.42, 0.24, 0.42, 4, dark); for (let i = 0; i < 9; i++) { const z = 1.4 - i * 0.48, y = z > 0.8 ? 0.62 : z > -1 ? 0.56 : 0.3 + wave(z); m.cone(0, y - 0.04, z, 0.1, 0.3, 4, dark); }
  m.blob(0, 0.74, 2.12, 0.29, 0.25, 0.36, red, 8, 5, 3); m.box(0, 0.62, 2.5, 0.34, 0.17, 0.48, red, 0, 0.86); m.box(0, 0.5 - 0.13 * fire, 2.42, 0.28, 0.08, 0.44, dark); for (const e of [-1, 1]) { m.tube([[e * 0.16, 0.9, 1.98, 0.075], [e * 0.3, 1.14, 1.72, 0.05], [e * 0.3, 1.32, 1.5, 0.01]], 6, horn); m.mat(MAT.glow).blob(e * 0.2, 0.84, 2.3, 0.075, 0.075, 0.07, [2.3, 1.7, 0.3], 6, 4); m.mat(0); m.tube([[e * 0.34, -0.25, 0.35, 0.09], [e * 0.4, -0.55, 0.15, 0.06], [e * 0.38, -0.62, 0.36, 0.02]], 5, dark); m.tube([[e * 0.3, -0.25, -0.7, 0.11], [e * 0.36, -0.55, -1.0, 0.07], [e * 0.34, -0.66, -0.8, 0.02]], 5, dark); }
  // Flügel: Schulter, Ellenbogen und drei Finger, dazwischen Haut
  for (const e of [-1, 1]) { const up = 0.62 * f + 0.18, out = 0.62 * Math.sin(time * 5.2 - 0.9) + 0.05, sh = [e * 0.4, 0.3, 0.35], el = [e * (0.4 + 1.25 * Math.cos(up)), 0.3 + 1.25 * Math.sin(up), 0.62], tip = (l, z) => [el[0] + e * l * Math.cos(out), el[1] + l * Math.sin(out), z], T = [tip(1.95, 0.2), tip(1.6, -0.72), tip(0.95, -1.32)], root = [e * 0.3, 0.14, -1.05];
    m.tube([[...sh, 0.13], [...el, 0.09]], 6, dark); for (const t of T) m.tube([[...el, 0.06], [...t, 0.012]], 5, dark); const skin = lin('#ff8a3c'), skin2 = lin('#f06a2c'), sag = (a, b) => [(a[0] + b[0]) / 2 * 0.985 + el[0] * 0.015, (a[1] + b[1]) / 2 - 0.04, (a[2] + b[2]) / 2 + 0.2];
    for (const [a, b, c] of [[T[0], T[1], skin], [T[1], T[2], skin2], [T[2], root, skin]]) { const g = sag(a, b); m.tri(el, a, g, c); m.tri(el, g, b, c); } m.tri(sh, el, root, skin2); }
  m.free();
}
Object.assign(E, { Mesh, MAT, THEMES, TEAM, DARK, EDGE, models: { board, CASTLES, ruin, SOLDIERS, mammoth, tentacle, krakenHead, dragon }, hash, lin });
})();
