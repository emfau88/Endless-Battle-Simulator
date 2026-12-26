/*
 * Beach vs Desert · Formen-Baukasten (nur Darstellung): runde, glatt schattierte Körper aus Dreiecken, ohne fremde Modelle.
 * Ein Eckpunkt hat zwölf Zahlen: Ort, Normale, Farbe (linear), Material, Körperteil, Zusatzwert.
 */
(function () {
'use strict';
const B = (EBS.BuildOff = EBS.BuildOff || {}), TAU = Math.PI * 2;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); };
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), shade = (c, k) => c.map((v) => v * k);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]) || 1, norm = (a) => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Materialien, siehe Bildprogramm in view.js. */
const MAT = { soft: 0, shiny: 1, ground: 2, stone: 3, sea: 4, glow: 5, cloth: 6, leaf: 7, block: 8, gold: 9, wave: 10, wood: 11, flat: 12, pearl: 13, puff: 14 };
/** Körperteile der Figuren, siehe vsChar in view.js. */
const PART = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, head: 5, eye: 6, ear: 7, mouth: 8, tail: 9, legL2: 10, legR2: 11 };

class Geo {
  constructor() { this.a = []; this.s = []; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.c = [1, 1, 1]; this.k = 0; this.p = 0; this.x = 0; }
  get count() { return this.a.length / 12; }
  // Lage: Spalten x, y, z der Achsen und Verschiebung
  save() { this.s.push(this.m.slice()); return this; } back() { this.m = this.s.pop(); return this; }
  move(x, y, z) { const m = this.m; for (let i = 0; i < 3; i++) m[9 + i] += m[i] * x + m[3 + i] * y + m[6 + i] * z; return this; }
  size(x, y = x, z = x) { const m = this.m; for (let i = 0; i < 3; i++) { m[i] *= x; m[3 + i] *= y; m[6 + i] *= z; } return this; }
  _turn(a, b, r) { const m = this.m, c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < 3; i++) { const u = m[a + i], v = m[b + i]; m[a + i] = u * c + v * s; m[b + i] = v * c - u * s; } return this; }
  rx(r) { return this._turn(3, 6, r); } ry(r) { return this._turn(6, 0, r); } rz(r) { return this._turn(0, 3, r); }
  at(x, y, z, f) { this.save().move(x, y, z); f(this); return this.back(); }
  col(c) { this.c = typeof c === 'string' ? lin(c) : c; return this; } mat(k, x = 0) { this.k = k; this.x = x; return this; } part(p) { this.p = p; return this; }
  v(p, n, x) {
    const m = this.m, c = typeof this.c === 'function' ? this.c(p, n) : this.c, sx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], sy = m[3] * m[3] + m[4] * m[4] + m[5] * m[5], sz = m[6] * m[6] + m[7] * m[7] + m[8] * m[8];
    const nx = n[0] / sx, ny = n[1] / sy, nz = n[2] / sz, q = norm([m[0] * nx + m[3] * ny + m[6] * nz, m[1] * nx + m[4] * ny + m[7] * nz, m[2] * nx + m[5] * ny + m[8] * nz]);
    this.a.push(m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11], q[0], q[1], q[2], c[0], c[1], c[2], this.k, this.p, x === undefined ? this.x : x);
  }
  tri(a, b, c, na, nb, nc) { na = na || norm(cross(sub(b, a), sub(c, a))); this.v(a, na); this.v(b, nb || na); this.v(c, nc || na); return this; }
  quad(a, b, c, d, na, nb, nc, nd) { na = na || norm(cross(sub(b, a), sub(d, a))); this.tri(a, b, c, na, nb || na, nc || na); return this.tri(a, c, d, na, nc || na, nd || na); }
  /** Netz aus Punkten f(u, v) → [Ort, Normale]. */
  net(nu, nv, f) { const g = []; for (let i = 0; i <= nu; i++) { g.push([]); for (let j = 0; j <= nv; j++) g[i].push(f(i / nu, j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1]; this.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); } return this; }
  /** Kugel oder Ellipsoid; v0 und v1 begrenzen die Höhe (0 unten, 1 oben). */
  ball(x, y, z, rx, ry = rx, rz = rx, n = 16, m = 10, v0 = 0, v1 = 1) { return this.net(n, m, (u, w) => { const q = -u * TAU, e = Math.PI * (v0 + (v1 - v0) * w), s = Math.sin(e), a = [Math.cos(q) * s, -Math.cos(e), Math.sin(q) * s]; return [[x + a[0] * rx, y + a[1] * ry, z + a[2] * rz], norm([a[0] / rx, a[1] / ry, a[2] / rz])]; }); }
  /** Drehkörper aus Ringen [Radius, Höhe], glatt schattiert (hart: jede Stufe mit eigener Kante). */
  lathe(rings, n = 20, hard = false, wob = null) {
    const nr = (i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)]; return norm([b[1] - a[1], a[0] - b[0], 0]); };
    for (let r = 0; r + 1 < rings.length; r++) { const [r0, h0] = rings[r], [r1, h1] = rings[r + 1], f = norm([h1 - h0, r0 - r1, 0]), a = hard ? f : nr(r), b = hard ? f : nr(r + 1); if (Math.hypot(r1 - r0, h1 - h0) < 1e-6) continue;
      this.net(n, 1, (u, w) => { const q = -u * TAU, k = w ? r1 : r0, e = w ? b : a, o = wob ? wob(u * TAU, w ? h1 : h0) : 1; return [[Math.cos(q) * k * o, w ? h1 : h0, Math.sin(q) * k * o], [Math.cos(q) * e[0], e[1], Math.sin(q) * e[0]]]; }); }
    return this;
  }
  cone(r, h, n = 16) { return this.lathe([[0, 0], [r, 0]], n, true).lathe([[r, 0], [0, h]], n, true); }
  drum(r0, r1, h, n = 20) { return this.lathe([[0, 0], [r0, 0]], n, true).lathe([[r0, 0], [r1, h]], n, true).lathe([[r1, h], [0, h]], n, true); }
  /** Schlauch durch Punkte [x, y, z, Radius] mit runden Enden. */
  tube(pts, n = 10, ends = true, flat = 1) {
    const N = pts.length, R = pts.map((p, i) => { const d = norm(sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)])), h = Math.abs(d[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], u = norm(cross(h, d)), v = cross(d, u); return { p, d, u, v, r: p[3] }; });
    const pt = (o, q, k = 1, off = 0) => { const c = Math.cos(q), s = Math.sin(q), e = Math.sqrt(Math.max(0, 1 - k * k)) * Math.sign(off || 1), nn = [0, 1, 2].map((i) => (o.u[i] * c + o.v[i] * s) * k + o.d[i] * (off ? e : 0)); return [[0, 1, 2].map((i) => o.p[i] + (o.u[i] * c + o.v[i] * s * flat) * o.r * k + o.d[i] * (off ? e * o.r : 0)), norm(nn)]; };
    this.net(n, N - 1, (u, w) => pt(R[Math.round(w * (N - 1))], u * TAU));
    if (ends) { if (R[0].r > 0.004) this.net(n, 3, (u, w) => pt(R[0], u * TAU, Math.sin(w * Math.PI / 2), -1)); if (R[N - 1].r > 0.004) this.net(n, 3, (u, w) => pt(R[N - 1], u * TAU, Math.cos(w * Math.PI / 2), 1)); }
    return this;
  }
  /** Quader mit runden Kanten, Mitte im Ursprung. */
  rbox(w, h, d, r = 0.06, seg = 2) {
    const S = [w / 2, h / 2, d / 2], cut = (e) => { const o = []; for (let i = 0; i <= seg; i++) o.push(-e + r * (1 - Math.cos(i / seg * Math.PI / 2))); return [...o, ...o.map((v) => -v).reverse()]; };
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, U = cut(S[a]), V = cut(S[b]), P = (i, j) => { const p = [0, 0, 0]; p[ax] = sg * S[ax]; p[a] = U[i]; p[b] = V[j]; const q = p.map((v, k) => Math.max(-(S[k] - r), Math.min(S[k] - r, v))), n = norm(sub(p, q)); return [q.map((v, k) => v + n[k] * r), n]; }; for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) { const [A, C, D, E] = sg > 0 ? [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]; this.quad(A[0], C[0], D[0], E[0], A[1], C[1], D[1], E[1]); } }
    return this;
  }
  ring(R, r, n = 22, m = 10, arc = 1) { return this.net(n, m, (u, w) => { const a = -u * TAU * arc, b = w * TAU, e = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; return [[Math.cos(a) * R + e[0] * r, e[1] * r, Math.sin(a) * R + e[2] * r], e]; }); }
  /** Beidseitiges Blatt oder Tuch entlang z: Breite w(t), Höhe y(t). Zusatzwert = t (weht zur Spitze hin stärker). */
  leaf(L, w, y, n = 7, fold = 0.25) { const P = (t, s) => [s * w(t), y(t) - Math.abs(s) * fold * w(t), t * L]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, b = (i + 1) / n, q = [[a, 0], [a, s], [b, s], [b, 0]].map(([t, e]) => P(t, e)), nn = norm(cross(sub(q[2], q[0]), sub(q[1], q[0]))), up = nn[1] < 0 ? shade(nn, -1) : nn; [[0, a], [1, a], [2, b], [0, a], [2, b], [3, b]].forEach(([j, t]) => this.v(q[j], up, t)); } return this; }
}

// ---------------------------------------------------------------- Figuren
// Blick nach +z, Höhe rund 1,3 bis 1,6. Jede Figur meldet ihre Drehpunkte: Hüfte, Schulter, Kopf, Augen, Mund.
const eyes = (g, y, z, gap, r, o = {}) => {
  g.part(PART.eye); for (const s of [-1, 1]) g.at(s * gap, y, z, (q) => { q.ry(s * (o.out || 0.22)); q.mat(MAT.shiny).col('#fffdf8').ball(0, 0, 0, r, r * 1.12, r * 0.62, 14, 9); q.col(o.iris || '#2a1a1c').ball(-s * r * 0.12, 0, r * 0.32, r * 0.62, r * 0.72, r * 0.42, 12, 8); q.mat(MAT.glow).col([1.5, 1.5, 1.5]).ball(-s * r * 0.1 + r * 0.2, r * 0.32, r * 0.66, r * 0.17, r * 0.17, r * 0.1, 8, 6); });
  g.mat(MAT.soft).part(PART.head);
};
const mouth = (g, y, z, w, tongue = '#e0566a') => { g.part(PART.mouth).mat(MAT.soft).col('#5a1420').ball(0, y, z, w, w * 0.8, w * 0.42, 12, 8); g.col(tongue).ball(0, y - w * 0.32, z + w * 0.16, w * 0.62, w * 0.36, w * 0.34, 10, 6); g.part(PART.head); };
const cheeks = (g, y, z, gap, r, c = '#ff8f8a') => { g.mat(MAT.soft).col(c); for (const s of [-1, 1]) g.ball(s * gap, y, z, r, r * 0.7, r * 0.35, 10, 6); };
/** Kopfbedeckungen: Ursprung = Scheitel, r = Kopfradius an dieser Stelle. */
const HATS = {
  none() {},
  straw(g, r, c) { g.mat(MAT.wood).col('#f1cf7c').lathe([[0, 0.02], [r * 1.75, -0.02], [r * 1.78, 0.02], [r * 0.95, 0.07], [r * 0.86, r * 0.7], [r * 0.5, r * 0.86], [0, r * 0.88]], 22); g.mat(MAT.soft).col(c).lathe([[r * 0.98, 0.05], [r * 0.95, r * 0.34]], 22, true); },
  band(g, r, c) { g.mat(MAT.soft).col(c); g.at(0, -r * 0.42, 0, (q) => { q.size(1, 1.5, 1).ring(r * 0.95, 0.045, 22, 8); }); g.at(0, -r * 0.4, -r * 0.98, (q) => { q.rx(-0.5).ball(0.05, -0.1, 0, 0.04, 0.14, 0.02, 8, 6).ball(-0.05, -0.12, 0, 0.04, 0.15, 0.02, 8, 6); }); },
  cap(g, r, c) { g.mat(MAT.soft).col(c).ball(0, -r * 0.16, 0, r * 1.02, r * 0.72, r * 1.02, 18, 8, 0.45, 1); g.at(0, -0.02, r * 0.8, (q) => { q.rx(0.12).size(1, 0.16, 1.1).ball(0, 0, 0.06, r * 0.72, r * 0.5, r * 0.62, 14, 6); }); g.col('#ffffff').ball(0, r * 0.55, 0, 0.04, 0.03, 0.04, 8, 6); },
  bucket(g, r, c) { g.mat(MAT.shiny).col(c).lathe([[r * 1.02, -0.04], [r * 1.06, 0], [r * 0.82, r * 0.95], [0, r * 0.97]], 20); g.mat(MAT.shiny).col('#ffffff'); g.at(0, 0, 0, (q) => q.ring(r * 1.04, 0.03, 22, 6)); },
  snorkel(g, r, c) { g.mat(MAT.shiny).col(c).tube([[r * 0.98, -r * 1.35, r * 0.35, 0.035], [r * 1.14, -r * 1.1, r * 0.2, 0.035], [r * 1.12, r * 0.3, 0, 0.035], [r * 1.05, r * 0.5, 0, 0.035]], 8); g.col('#ff5a3c').tube([[r * 1.12, r * 0.18, 0, 0.042], [r * 1.05, r * 0.5, 0, 0.042]], 8); },
  fez(g, r, c) { g.mat(MAT.soft).col(c).lathe([[r * 0.72, -0.03], [r * 0.56, r * 0.88], [0, r * 0.9]], 18); g.col('#ffd24a').tube([[0, r * 0.92, 0, 0.018], [r * 0.4, r * 0.95, 0.05, 0.018], [r * 0.66, r * 0.6, 0.08, 0.018]], 6).ball(r * 0.68, r * 0.5, 0.08, 0.04, 0.08, 0.04, 8, 6); },
  turban(g, r, c) { const k = lin(c); g.mat(MAT.soft); for (let i = 0; i < 4; i++) g.at(0, i * r * 0.17 - 0.02, 0, (q) => { q.col(shade(k, 1 - (i % 2) * 0.14)).rz((i % 2 ? 1 : -1) * 0.16).ring(r * (0.78 - i * 0.13), r * 0.25, 20, 8); }); g.col(k).ball(0, r * 0.52, 0, r * 0.42, r * 0.3, r * 0.42, 14, 8); g.mat(MAT.gold).col('#ff4a5c').ball(0, r * 0.26, r * 0.92, 0.06, 0.075, 0.04, 10, 8); },
  helmet(g, r, c) { g.mat(MAT.soft).col(c).lathe([[r * 1.4, -0.06], [r * 1.42, -0.03], [r * 0.98, 0.03], [r * 0.92, r * 0.3], [r * 0.66, r * 0.68], [r * 0.3, r * 0.84], [0, r * 0.87]], 22); g.col('#8a5a2c').lathe([[r * 1.0, 0.02], [r * 0.97, r * 0.2]], 22, true); g.col(c).ball(0, r * 0.88, 0, 0.045, 0.03, 0.045, 8, 6); },
  goggles(g, r, c) { g.mat(MAT.wood).col('#6b4327'); g.at(0, -r * 0.3, 0, (q) => q.ring(r * 0.99, 0.035, 22, 6)); for (const s of [-1, 1]) g.at(s * r * 0.36, -r * 0.2, r * 0.9, (q) => { q.rx(Math.PI / 2 - 0.25).mat(MAT.gold).col('#e9a93a').lathe([[0.115, -0.03], [0.12, 0.05], [0.085, 0.06]], 14); q.mat(MAT.shiny).col(c).lathe([[0.1, 0.045], [0, 0.06]], 14); }); },
  nemes(g, r, c) { nemes(g, r, c); },
  flower(g, r, c) { g.at(r * 0.62, -r * 0.1, r * 0.4, (q) => { q.rz(-0.7).rx(0.5).mat(MAT.soft); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; q.col(c).ball(Math.cos(a) * 0.085, 0.02, Math.sin(a) * 0.085, 0.07, 0.028, 0.07, 10, 6); } q.col('#ffd24a').ball(0, 0.04, 0, 0.045, 0.035, 0.045, 8, 6); }); },
};
function nemes(g, r, c) {
  const gold = lin('#ffc02e'), blue = lin(c), stripe = (w, o = 0) => (p) => ((((p[1] + o) / w) % 1 + 1) % 1 < 0.5 ? gold : blue); g.mat(MAT.soft); const n = 9, w = r * 0.29;
  for (let i = 0; i < n; i++) { const a = 0.60 + 0.40 * i / n, b = 0.60 + 0.40 * (i + 1) / n; g.col(i % 2 ? gold : blue).ball(0, -r * 0.3, -r * 0.06, r * 1.13, r * 0.98, r * 1.1, 28, 3, a, b); } void w; void stripe;
  g.col(blue).at(0, -r * 0.3, -r * 0.42, (q) => q.ball(0, 0, 0, r * 1.02, r * 0.95, r * 0.75, 24, 14, 0.2, 0.75));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9, R = (t) => r * (0.30 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.1))), P = (t) => [s * r * (1.0 + 0.1 * t), -r * (0.35 + 1.55 * t), r * (0.10 + 0.34 * t), R(t)]; g.col(i % 2 ? gold : blue).tube([P(a), P(b)], 14, i === 0 || i === 8); }
  g.mat(MAT.gold).col('#ffcf4a').at(0, r * 0.06, -r * 0.05, (q) => q.rx(-0.16).ring(r * 1.06, 0.042, 28, 8)); g.at(0, r * 0.24, r * 0.98, (q) => { q.tube([[0, 0, 0, 0.045], [0, 0.10, 0.09, 0.06], [0, 0.2, 0.06, 0.04], [0, 0.25, 0.13, 0.03]], 10); q.ball(0, 0.11, 0.09, 0.09, 0.09, 0.035, 12, 8); }); }
/** Brille: vor den Augen, Teil des Kopfes. */
const shades = (g, y, z, gap, r, c = '#17171f') => { g.part(PART.head).mat(MAT.shiny).col(c); for (const s of [-1, 1]) g.at(s * gap, y, z, (q) => q.ry(s * 0.2).rbox(r * 2.3, r * 1.75, r * 0.4, r * 0.2)); g.tube([[-gap * 0.5, y + r * 0.3, z + 0.02, 0.025], [gap * 0.5, y + r * 0.3, z + 0.02, 0.025]], 6); };
const swimRing = (g, y, R, a, b) => { const A = lin(a), C = lin(b); g.part(PART.body).mat(MAT.shiny).col((p) => (Math.sin(Math.atan2(p[2], p[0]) * 4) > 0 ? A : C)); g.at(0, y, 0, (q) => q.ring(R, 0.125, 32, 10)); };
const scarf = (g, y, R, c) => { g.part(PART.body).mat(MAT.soft).col(c); g.at(0, y, 0, (q) => q.size(1, 1.3, 1).ring(R, 0.07, 20, 8)); g.at(R * 0.5, y - 0.12, R * 0.8, (q) => q.rz(0.2).ball(0, 0, 0, 0.07, 0.17, 0.035, 10, 8)); };

/** Bauart je Tier. o: c Grundfarbe, d dunkel, l hell, hat, hatCol, wear. Rückgabe: Drehpunkte. */
const SPECIES = {
  crab(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l), top = (p) => blend(p[1] < 0.42 ? l : c, d, Math.max(0, Math.min(0.5, (p[1] - 0.72) * 1.6))); g.mat(MAT.soft).part(PART.body);
    g.col(top).ball(0, 0.58, 0, 0.5, 0.34, 0.4, 24, 14); g.col(d); for (let i = 0; i < 5; i++) g.ball(-0.26 + i * 0.13, 0.86 - Math.abs(i - 2) * 0.025, -0.12, 0.035, 0.022, 0.035, 8, 5);
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(c); for (let i = 0; i < 3; i++) g.tube([[s * 0.34, 0.42, -0.14 + i * 0.14, 0.055], [s * 0.6, 0.4, -0.2 + i * 0.2, 0.05], [s * 0.66, 0.05, -0.24 + i * 0.24, 0.028]], 8);
      g.part(s < 0 ? PART.armL : PART.armR).col(c).tube([[s * 0.4, 0.56, 0.12, 0.07], [s * 0.66, 0.5, 0.26, 0.065], [s * 0.66, 0.34, 0.4, 0.07]], 9); g.at(s * 0.66, 0.24, 0.46, (q) => { q.rx(0.4).col(c).ball(0, 0, 0, 0.155, 0.19, 0.12, 14, 10); q.col(d).at(0, -0.14, 0, (w) => { w.at(-0.07, -0.06, 0.02, (e) => e.rz(-0.25).ball(0, 0, 0, 0.055, 0.14, 0.06, 10, 8)); w.at(0.08, -0.05, 0.02, (e) => e.rz(0.3).ball(0, 0, 0, 0.045, 0.115, 0.05, 10, 8)); }); }); }
    g.part(PART.head).col(c); for (const s of [-1, 1]) g.tube([[s * 0.15, 0.82, 0.14, 0.05], [s * 0.17, 1.02, 0.17, 0.042]], 8); eyes(g, 1.1, 0.2, 0.17, 0.135, { out: 0.12 }); if (o.wear === 'shades') shades(g, 1.1, 0.32, 0.17, 0.125);
    cheeks(g, 0.56, 0.38, 0.27, 0.07, o.blush || '#ff9d8a'); mouth(g, 0.6, 0.385, 0.1); if (o.wear === 'ring') swimRing(g, 0.42, 0.56, '#ffffff', '#ff5a3c'); if (o.wear === 'scarf') scarf(g, 0.3, 0.42, o.hatCol);
    g.part(PART.head).at(0, 1.27, 0.12, (q) => HATS[o.hat || 'none'](q, 0.27, o.hatCol)); return { hip: 0.42, shoulder: [0.42, 0.56, 0.12], neck: 0.8, eye: 1.1, mouth: [0.6, 0.385], load: 1.32, grip: 0.62 };
  },
  turtle(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l), s1 = lin(o.shell), s2 = shade(s1, 0.62); g.mat(MAT.soft).part(PART.body);
    g.col((p) => (Math.max(Math.sin(p[1] * 17), Math.sin(Math.atan2(p[0], -p[2]) * 5)) > 0.86 ? s2 : s1)).ball(0, 0.56, -0.12, 0.4, 0.42, 0.34, 26, 16); g.col(l).ball(0, 0.54, 0.06, 0.31, 0.36, 0.24, 18, 12); g.mat(MAT.soft).col(shade(l, 0.86)); g.at(0, 0.54, -0.02, (q) => q.rx(Math.PI / 2).ring(0.37, 0.05, 24, 8));
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(c).tube([[s * 0.17, 0.3, 0, 0.12], [s * 0.18, 0.1, 0.02, 0.12]], 10); g.col(d).ball(s * 0.18, 0.06, 0.07, 0.12, 0.06, 0.16, 12, 8); g.part(s < 0 ? PART.armL : PART.armR).col(c).tube([[s * 0.32, 0.72, 0.06, 0.085], [s * 0.46, 0.55, 0.12, 0.085], [s * 0.5, 0.38, 0.18, 0.09]], 9); }
    g.part(PART.tail).col(c).tube([[0, 0.26, -0.36, 0.07], [0, 0.2, -0.52, 0.02]], 8); g.part(PART.head).col((p) => blend(c, l, p[2] > 0.18 && p[1] < 1.08 ? 0.55 : 0)).ball(0, 1.12, 0.1, 0.31, 0.29, 0.3, 22, 14); g.col(d); for (const s of [-1, 1]) g.ball(s * 0.05, 1.12, 0.41, 0.016, 0.012, 0.01, 6, 4);
    eyes(g, 1.2, 0.3, 0.155, 0.105); if (o.wear === 'shades') shades(g, 1.2, 0.39, 0.155, 0.1); cheeks(g, 1.04, 0.31, 0.2, 0.06); mouth(g, 1.0, 0.355, 0.085); if (o.wear === 'ring') swimRing(g, 0.5, 0.46, '#ffffff', o.hatCol); if (o.wear === 'scarf') scarf(g, 0.86, 0.24, o.hatCol);
    g.part(PART.head).at(0, 1.35, 0.06, (q) => HATS[o.hat || 'none'](q, 0.25, o.hatCol)); return { hip: 0.32, shoulder: [0.32, 0.72, 0.06], neck: 0.86, eye: 1.2, mouth: [1.0, 0.355], load: 1.5, grip: 0.5 };
  },
  flamingo(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l); g.mat(MAT.soft).part(PART.body).col((p) => blend(c, l, Math.max(0, 0.7 - p[1]) * 1.6)).ball(0, 0.68, -0.04, 0.29, 0.27, 0.35, 22, 14); g.part(PART.tail).col(d).ball(0, 0.76, -0.38, 0.13, 0.12, 0.17, 12, 8); g.part(PART.body).col(c).tube([[0, 0.8, 0.18, 0.115], [0, 0.98, 0.29, 0.1], [0, 1.14, 0.26, 0.095], [0, 1.3, 0.2, 0.1]], 12, false);
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(d).tube([[s * 0.12, 0.52, 0, 0.038], [s * 0.12, 0.27, -0.03, 0.045], [s * 0.12, 0.05, 0, 0.034]], 8); g.ball(s * 0.12, 0.03, 0.08, 0.075, 0.03, 0.12, 10, 6); g.part(s < 0 ? PART.armL : PART.armR).col(d); g.at(s * 0.28, 0.74, 0, (q) => q.rz(s * 0.28).ball(s * 0.03, -0.16, -0.02, 0.07, 0.25, 0.17, 14, 10)); }
    g.part(PART.head).col(c).ball(0, 1.42, 0.2, 0.2, 0.19, 0.21, 20, 14); g.col(l).tube([[0, 1.4, 0.36, 0.085], [0, 1.39, 0.5, 0.07], [0, 1.33, 0.58, 0.055]], 10); g.col('#2a2228').tube([[0, 1.34, 0.575, 0.056], [0, 1.27, 0.61, 0.035]], 9); eyes(g, 1.47, 0.33, 0.125, 0.085, { out: 0.5 }); if (o.wear === 'shades') shades(g, 1.48, 0.4, 0.12, 0.085, '#2b2b3a');
    if (o.wear === 'ring') swimRing(g, 0.6, 0.42, '#ffe14a', '#ffffff'); if (o.wear === 'scarf') scarf(g, 0.98, 0.16, o.hatCol); g.part(PART.mouth).col('#5a1420').ball(0, 1.32, 0.47, 0.045, 0.05, 0.07, 8, 6); g.part(PART.head).at(0, 1.58, 0.18, (q) => HATS[o.hat || 'none'](q, 0.18, o.hatCol)); return { hip: 0.52, shoulder: [0.28, 0.76, 0], neck: 1.2, eye: 1.47, mouth: [1.32, 0.47], load: 1.68, grip: 0.46 };
  },
  fennec(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l); g.mat(MAT.soft).part(PART.body).col((p, n) => (n[2] > 0.45 && Math.abs(p[0]) < 0.2 ? l : c)).ball(0, 0.5, 0, 0.27, 0.33, 0.24, 22, 14);
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(c).tube([[s * 0.13, 0.3, 0, 0.1], [s * 0.14, 0.11, 0.01, 0.085]], 10); g.col(d).ball(s * 0.14, 0.06, 0.06, 0.095, 0.06, 0.135, 12, 8); g.part(s < 0 ? PART.armL : PART.armR).col(c).tube([[s * 0.23, 0.67, 0.02, 0.07], [s * 0.35, 0.52, 0.06, 0.066], [s * 0.38, 0.38, 0.12, 0.062]], 9); g.col(d).ball(s * 0.385, 0.35, 0.13, 0.07, 0.07, 0.07, 10, 7); }
    g.part(PART.tail).col((p) => (p[2] < -0.62 ? l : c)).tube([[0, 0.34, -0.2, 0.07], [0, 0.36, -0.42, 0.14], [0, 0.52, -0.6, 0.155], [0, 0.72, -0.68, 0.09], [0, 0.82, -0.68, 0.02]], 12);
    g.part(PART.head).col((p, n) => (p[1] < 0.98 && p[2] > 0.12 ? l : c)).ball(0, 1.05, 0.05, 0.33, 0.28, 0.29, 24, 16); g.col(l).ball(0, 0.96, 0.3, 0.13, 0.095, 0.15, 14, 10); g.mat(MAT.shiny).col('#2a1a1c').ball(0, 1.0, 0.44, 0.045, 0.035, 0.035, 10, 7); g.mat(MAT.soft);
    g.part(PART.ear); for (const s of [-1, 1]) g.at(s * 0.23, 1.22, 0.0, (q) => { q.rz(-s * 0.42); const ear = (w, h, e) => q.net(14, 8, (u, t) => { const a = -u * TAU, r = w * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * t)), 0.75) * (1 - 0.15 * t); return [[Math.cos(a) * r, t * h, Math.sin(a) * r * 0.42 + e], norm([Math.cos(a) * 0.42, 0.15, Math.sin(a)])]; }); q.col(c); ear(0.17, 0.56, 0); q.col('#ffb9a0'); q.at(0, 0.05, 0.042, () => ear(0.115, 0.43, 0)); });
    eyes(g, 1.1, 0.27, 0.15, 0.1, { iris: o.iris || '#3a2010' }); if (o.wear === 'shades') shades(g, 1.1, 0.36, 0.15, 0.1); cheeks(g, 0.95, 0.27, 0.21, 0.055); mouth(g, 0.89, 0.34, 0.075); if (o.wear === 'scarf') scarf(g, 0.78, 0.2, o.hatCol); g.part(PART.head).at(0, 1.33, 0.06, (q) => HATS[o.hat || 'none'](q, o.hat === 'nemes' ? 0.33 : 0.2, o.hatCol)); return { hip: 0.32, shoulder: [0.23, 0.67, 0.02], neck: 0.8, eye: 1.1, mouth: [0.89, 0.34], load: 1.48, grip: 0.42 };
  },
  meerkat(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l); g.mat(MAT.soft).part(PART.body).col((p, n) => (n[2] > 0.5 && Math.abs(p[0]) < 0.17 ? l : Math.sin(p[1] * 30) > 0.72 && n[2] < 0 ? d : c)).lathe([[0, 0.2], [0.2, 0.24], [0.25, 0.42], [0.21, 0.72], [0.15, 0.98], [0, 1.04]], 22);
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(c).tube([[s * 0.12, 0.3, 0, 0.095], [s * 0.13, 0.1, 0.01, 0.075]], 10); g.col(d).ball(s * 0.13, 0.05, 0.07, 0.08, 0.05, 0.14, 12, 8); g.part(s < 0 ? PART.armL : PART.armR).col(c).tube([[s * 0.17, 0.84, 0.02, 0.06], [s * 0.29, 0.68, 0.06, 0.055], [s * 0.31, 0.52, 0.12, 0.052]], 9); g.col(d).ball(s * 0.31, 0.49, 0.13, 0.055, 0.055, 0.055, 10, 7); }
    g.part(PART.tail).col((p) => (p[2] < -0.56 ? d : c)).tube([[0, 0.3, -0.18, 0.06], [0, 0.16, -0.42, 0.05], [0, 0.2, -0.66, 0.025]], 8); g.part(PART.head).col(c).ball(0, 1.18, 0.05, 0.235, 0.22, 0.24, 22, 14); g.col(l).tube([[0, 1.12, 0.2, 0.115], [0, 1.1, 0.35, 0.065]], 12); g.mat(MAT.shiny).col('#2a1a1c').ball(0, 1.12, 0.41, 0.04, 0.034, 0.03, 10, 7); g.mat(MAT.soft).col(d); for (const s of [-1, 1]) g.at(s * 0.115, 1.225, 0.215, (q) => q.ry(s * 0.45).ball(0, 0, 0, 0.1, 0.105, 0.05, 14, 8));
    g.part(PART.ear).col(d); for (const s of [-1, 1]) g.ball(s * 0.23, 1.27, 0.0, 0.055, 0.075, 0.04, 10, 7); eyes(g, 1.23, 0.255, 0.115, 0.075, { out: 0.42 }); if (o.wear === 'shades') shades(g, 1.23, 0.32, 0.11, 0.08); mouth(g, 1.03, 0.28, 0.055); if (o.wear === 'scarf') scarf(g, 0.96, 0.155, o.hatCol); g.part(PART.head).at(0, 1.37, 0.03, (q) => HATS[o.hat || 'none'](q, 0.2, o.hatCol)); return { hip: 0.32, shoulder: [0.17, 0.84, 0.02], neck: 1.0, eye: 1.23, mouth: [1.03, 0.28], load: 1.55, grip: 0.36 };
  },
  gecko(g, o) {
    const c = lin(o.c), d = lin(o.d), l = lin(o.l), spot = (p) => (Math.sin(p[0] * 19 + 1) * Math.sin(p[1] * 17) * Math.sin(p[2] * 19 + 2) > 0.32 ? d : c); g.mat(MAT.soft).part(PART.body).col((p, n) => (n[2] > 0.4 && Math.abs(p[0]) < 0.19 ? l : spot(p))).ball(0, 0.52, 0, 0.25, 0.32, 0.22, 22, 14);
    for (const s of [-1, 1]) { g.part(s < 0 ? PART.legL : PART.legR).col(c).tube([[s * 0.13, 0.3, 0, 0.09], [s * 0.17, 0.1, 0.02, 0.075]], 10); g.col(l).ball(s * 0.18, 0.045, 0.09, 0.12, 0.045, 0.14, 12, 8); g.part(s < 0 ? PART.armL : PART.armR).col(c).tube([[s * 0.21, 0.7, 0.02, 0.066], [s * 0.35, 0.55, 0.07, 0.06], [s * 0.38, 0.4, 0.14, 0.055]], 9); for (let i = 0; i < 3; i++) g.col(l).ball(s * (0.34 + i * 0.045), 0.35, 0.16, 0.032, 0.05, 0.035, 8, 6); }
    g.part(PART.tail).col(spot).tube([[0, 0.34, -0.16, 0.13], [0, 0.18, -0.4, 0.11], [0, 0.1, -0.66, 0.075], [0.08, 0.16, -0.86, 0.03]], 12); g.part(PART.head).col((p) => (p[1] < 0.98 ? l : spot(p))).ball(0, 1.05, 0.1, 0.33, 0.235, 0.32, 24, 16); g.col(d); for (const s of [-1, 1]) g.ball(s * 0.05, 1.07, 0.415, 0.015, 0.012, 0.01, 6, 4);
    g.col(c); for (const s of [-1, 1]) g.ball(s * 0.2, 1.2, 0.14, 0.145, 0.14, 0.14, 16, 10); eyes(g, 1.22, 0.205, 0.205, 0.115, { out: 0.35, iris: '#30240c' }); if (o.wear === 'shades') shades(g, 1.21, 0.33, 0.2, 0.11); cheeks(g, 0.98, 0.35, 0.2, 0.05); mouth(g, 0.94, 0.375, 0.09); if (o.wear === 'scarf') scarf(g, 0.8, 0.2, o.hatCol); g.part(PART.head).at(0, 1.27, 0.0, (q) => HATS[o.hat || 'none'](q, 0.23, o.hatCol)); return { hip: 0.32, shoulder: [0.21, 0.7, 0.02], neck: 0.82, eye: 1.22, mouth: [0.94, 0.375], load: 1.5, grip: 0.42 };
  },
};
/** Zwölf verschiedene Träger je Team und der Anführer (Platz 12). */
const CAST = [
  [
    ['crab', { c: '#ff5b3e', d: '#b92a1c', l: '#ffd2a8', hat: 'straw', hatCol: '#1fb0c4' }], ['turtle', { c: '#7cc653', d: '#4a8c34', l: '#fff0b8', shell: '#c77b38', wear: 'shades' }], ['flamingo', { c: '#ff8cae', d: '#e7527f', l: '#ffe3ea', hat: 'flower', hatCol: '#ffffff' }],
    ['turtle', { c: '#4fc3a1', d: '#25836c', l: '#fdf3c8', shell: '#3f7fc4', hat: 'cap', hatCol: '#ff5a3c' }], ['crab', { c: '#ff9a3d', d: '#c65c14', l: '#ffe6b8', wear: 'ring' }], ['flamingo', { c: '#ff6f92', d: '#c93465', l: '#ffd6e0', wear: 'shades' }],
    ['crab', { c: '#e8487a', d: '#9b1f4d', l: '#ffd0dc', hat: 'bucket', hatCol: '#ffd23c' }], ['flamingo', { c: '#ffb0a0', d: '#ef7a66', l: '#fff1e8', wear: 'ring', hat: 'straw', hatCol: '#ff5a7c' }], ['turtle', { c: '#a6d14a', d: '#6b9422', l: '#fff6cc', shell: '#8d5fc0', hat: 'snorkel', hatCol: '#ffd23c' }],
    ['crab', { c: '#3fa7d8', d: '#1a628f', l: '#d8f2ff', blush: '#ffb0c0', wear: 'shades' }], ['turtle', { c: '#66b84a', d: '#38752a', l: '#ffeeb4', shell: '#e0554a', wear: 'ring', hatCol: '#22a7e0' }], ['flamingo', { c: '#ff7fb8', d: '#d8458c', l: '#ffe0f0', hat: 'band', hatCol: '#22c1a8' }],
    ['crab', { c: '#ff4630', d: '#a81a14', l: '#ffcfa2', hat: 'captain', hatCol: '#ffffff' }],
  ],
  [
    ['fennec', { c: '#f0b366', d: '#a5642c', l: '#fff0d6', hat: 'fez', hatCol: '#c62f3a' }], ['meerkat', { c: '#c9975e', d: '#6d4526', l: '#f7e3bf', wear: 'shades' }], ['gecko', { c: '#8fcf3f', d: '#4f8f1e', l: '#fbf3b0', hat: 'goggles', hatCol: '#7fe0ff' }],
    ['meerkat', { c: '#d9a86c', d: '#805230', l: '#fcebcb', hat: 'turban', hatCol: '#3a78d6' }], ['fennec', { c: '#e59a4a', d: '#8d4b1c', l: '#ffe8c4', wear: 'scarf', hatCol: '#2f9f8f' }], ['gecko', { c: '#ffc23a', d: '#d0761a', l: '#fff4c4', wear: 'shades' }],
    ['fennec', { c: '#f7cf94', d: '#b87f4a', l: '#fffaf0', hat: 'goggles', hatCol: '#ffa23a' }], ['meerkat', { c: '#b78149', d: '#5b371c', l: '#efd6ac', hat: 'helmet', hatCol: '#efe0b8' }], ['gecko', { c: '#4fc0a6', d: '#1f7f72', l: '#eafbd2', wear: 'scarf', hatCol: '#e24a3a' }],
    ['meerkat', { c: '#e2b67c', d: '#8f6238', l: '#fff1d4', wear: 'scarf', hatCol: '#8a4fc4' }], ['fennec', { c: '#d98a52', d: '#7d3f1e', l: '#ffe3c8', hat: 'turban', hatCol: '#f4f0e4' }], ['gecko', { c: '#e2703a', d: '#a13c18', l: '#ffe6b0', hat: 'fez', hatCol: '#3f4fa8' }],
    ['fennec', { c: '#f6b75c', d: '#a8642a', l: '#fff3dc', hat: 'nemes', hatCol: '#1f56c8', iris: '#1c3a2a' }],
  ],
];
HATS.captain = (g, r, c) => { g.mat(MAT.soft).col(c).lathe([[r * 0.98, 0], [r * 1.02, r * 0.28], [r * 1.34, r * 0.72], [r * 1.2, r * 0.92], [0, r * 1.02]], 24); g.col('#16233f').lathe([[r * 1.0, -0.02], [r * 1.04, r * 0.28]], 24, true); g.at(0, 0, r * 0.85, (q) => q.rx(0.3).size(1, 0.14, 1).ball(0, 0, 0.08, r * 0.75, r * 0.5, r * 0.55, 14, 6)); g.mat(MAT.gold).col('#ffcf4a').at(0, r * 0.5, r * 1.12, (q) => { q.ring(0.045, 0.018, 12, 6); q.rx(Math.PI / 2); q.tube([[0, -0.02, 0.05, 0.018], [0, -0.02, -0.12, 0.018]], 6).tube([[-0.08, -0.02, 0.06, 0.016], [0, -0.02, 0.11, 0.016], [0.08, -0.02, 0.06, 0.016]], 6); }); };
const figure = (team, i) => { const g = new Geo(), [kind, o] = CAST[team][i], piv = SPECIES[kind](g, o); return { g, piv, kind }; };

Object.assign(B, { Geo, MAT, PART, CAST, SPECIES, HATS, figure, eyes, mouth, cheeks, shades, scarf, hash, lin, blend, shade, norm, cross, sub });
})();
