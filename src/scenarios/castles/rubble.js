/*
 * Cats vs Dogs · Trümmer: jeder herausgeschlagene Stein fällt, prallt ab, rollt aus und bleibt liegen.
 *
 * Eigene kleine Starrkörper-Rechnung mit festem Schritt: Kugeln als Näherung für die Stöße (Boden, stehende Burgsteine, andere Trümmer),
 * echte Drehung als Quaternion; zur Ruhe legt sich der Stein auf seine nächste flache Seite. Eigener Zufallsstrom.
 * Die Regeln in war.js lesen die Trümmer nie: Mit und ohne sie verläuft der Krieg gleich.
 */
(function () {
'use strict';
const { RNG } = EBS, { clamp, hashSeed } = EBS.util, C = EBS.Castles, { CELLS, CX, BH, G, at, cellPos } = C;
const RAD = [0.47, 0.34, 0.52, 1.15, 0.7], HALF = [[0.5, 0.4, 0.5], [0.34, 0.3, 0.34], [0.5, 0.6, 0.3], [1.1, 0.9, 1.1], [0.5, 0.8, 0.14]], KEEP = 95;
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const qaxis = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
/** Bild der Körperachse i in der Welt. */
const axisOf = (q, i) => { const [x, y, z, w] = q; return i === 0 ? [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)] : i === 1 ? [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)] : [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; };

class Rubble {
  constructor(war) { this.war = war; this.rng = new RNG(hashSeed('castles-rubble', war.seed)); this.list = []; this.n = 0; this.quietAt = -9; }
  /** id = Bauplanstelle (Form und Farbe), k = kippendes Turmstück (übernimmt dessen Drehung). */
  add(q, id, p, v, k = null) {
    const r = this.rng, m = CELLS[id].mesh, rot = k ? qaxis(k.dir[1], 0, -k.dir[0], k.th) : qaxis(0, 1, 0, r.range(-0.1, 0.1)), sp = Math.hypot(v[0], v[1], v[2]); if (m === 4) p = [p[0], p[1], p[2] + 0.4];
    const w = k ? [k.dir[1] * k.om * 0.7 + r.range(-1.5, 1.5), r.range(-1.5, 1.5), -k.dir[0] * k.om * 0.7 + r.range(-1.5, 1.5)] : [r.range(-1, 1) * (1.5 + sp * 0.9), r.range(-1, 1) * (1 + sp * 0.4), r.range(-1, 1) * (1.5 + sp * 0.9)];
    this.list.push({ n: this.n++, team: q.id, id, m, r: RAD[m], p: [p[0], Math.max(p[1], RAD[m]), p[2]], v: v.slice(), q: rot, w, t: this.war.t, rest: false, still: 0, gone: -1 });
  }
  /** Der nächste liegende Stein verschwindet in den Pfoten; ohne Fund einer aus dem Vorrat. */
  take(q, x, z) { let best = null, low = 2.6; for (const b of this.list) if (b.team === q.id && b.gone < 0 && b.m === 0 && b.rest && b.p[1] < 1.4) { const d = Math.hypot(b.p[0] - x, b.p[2] - z); if (d < low) { low = d; best = b; } } if (!best) return (this.n * 7) % 60; best.gone = 0; best.taken = true; this.wake(best.p, 1.3); return best.id; }
  /** Was über oder neben p liegt, verliert den Halt und fällt nach. */
  wake(p, r) { for (const b of this.list) if (b.rest && b.gone < 0 && b.p[1] > p[1] - 0.1 && Math.hypot(b.p[0] - p[0], b.p[1] - p[1], b.p[2] - p[2]) < r) { b.rest = false; b.still = 0; } }
  /** An Stelle p steht jetzt wieder ein Burgstein: Trümmer darin weichen. */
  clear(p, big) { for (const b of this.list) if (b.gone < 0 && Math.hypot(b.p[0] - p[0], b.p[1] - p[1], b.p[2] - p[2]) < (big ? 1.7 : 0.8)) { if (b.rest || big) b.gone = 0; } }
  /** Liegt unter dem ruhenden Stein noch etwas: Boden, Burgstein oder ein anderes Trümmerteil? */
  _held(b, near) {
    if (b.p[1] < b.r + 0.35) return true; const q = this.war.teams[b.p[0] < 0 ? 0 : 1], u = CX - q.s * b.p[0], y = b.p[1] / BH - 0.5, ok = (x, py, z) => Math.abs(x - b.p[0]) < 0.96 && Math.abs(z - b.p[2]) < 0.96 && b.p[1] - py > 0.2 && b.p[1] - py < 1.45;
    for (let i = -1; i <= 1; i++) for (let j = -2; j <= 0; j++) for (let k = -1; k <= 1; k++) { const id = at(Math.round(u) + i, Math.round(y) + j, Math.round(b.p[2]) + k); if (id < 0 || q.placed[id] < 0) continue; const c = CELLS[id]; if (ok(q.s * (CX - c.u), (c.y + 0.5) * BH, c.z)) return true; }
    return near(b, (o) => o !== b && o.gone < 0 && ok(o.p[0], o.p[1], o.p[2]));
  }
  _cell(q, b) {
    // Stehende Steine der Burg: nächster Punkt des Quaders zur Kugel
    const s = q.s, u = CX - s * b.p[0], y = b.p[1] / BH - 0.5, z = b.p[2], R = b.r; if (Math.abs(u) > 6.4 || z < -6 || z > 3.4 || y > 13) return; const u0 = Math.round(u), y0 = Math.round(y), z0 = Math.round(z), span = b.m === 3 ? 2 : 1;
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) for (let k = -span; k <= span; k++) {
      const id = at(u0 + i, y0 + j, z0 + k); if (id < 0 || q.placed[id] < 0 || CELLS[id].mesh === 3) continue; const c = CELLS[id], w = s * (CX - c.u), cy = (c.y + 0.5) * BH, hy = c.mesh === 1 ? 0.3 : 0.4, nx = clamp(b.p[0], w - 0.5, w + 0.5), ny = clamp(b.p[1], cy - hy, cy + hy), nz = clamp(b.p[2], c.z - 0.5, c.z + 0.5), dx = b.p[0] - nx, dy = b.p[1] - ny, dz = b.p[2] - nz; let d = Math.hypot(dx, dy, dz); if (d >= R) continue;
      let n; if (d > 1e-5) n = [dx / d, dy / d, dz / d]; else { n = [0, 0, 1]; d = -0.3; } this._bounce(b, n, R - d, 0.28, 0.72);
    }
  }
  _bounce(b, n, depth, e, mu) {
    b.p[0] += n[0] * depth; b.p[1] += n[1] * depth; b.p[2] += n[2] * depth; const vn = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2]; if (vn > 0) return 0; const t = [b.v[0] - vn * n[0], b.v[1] - vn * n[1], b.v[2] - vn * n[2]], k = -vn > 1.2 ? e : 0;
    // Reibung koppelt Gleiten und Rollen: ω strebt gegen n × v / r
    for (let i = 0; i < 3; i++) b.v[i] = t[i] * mu - vn * k * n[i]; const want = [(n[1] * t[2] - n[2] * t[1]) / b.r, (n[2] * t[0] - n[0] * t[2]) / b.r, (n[0] * t[1] - n[1] * t[0]) / b.r]; for (let i = 0; i < 3; i++) b.w[i] += (want[i] - b.w[i]) * 0.45; return -vn;
  }
  step(dt) {
    const L = this.list, war = this.war, grid = new Map(), key = (x, y, z) => ((Math.floor(x) + 60) * 4096 + (Math.floor(z) + 60)) * 32 + clamp(Math.floor(y), 0, 30); for (const b of L) if (b.gone < 0) { const k = key(b.p[0], b.p[1], b.p[2]), g = grid.get(k); if (g) g.push(b); else grid.set(k, [b]); }
    const near = (b, f) => { const x = Math.floor(b.p[0]), y = Math.floor(b.p[1]), z = Math.floor(b.p[2]); for (let i = -1; i <= 1; i++) for (let j = -2; j <= 0; j++) for (let k = -1; k <= 1; k++) { const g = grid.get(key(x + i, y + j, z + k)); if (g && g.some(f)) return true; } return false; }; this.tick = (this.tick || 0) + 1;
    for (const b of L) {
      if (b.rest && b.gone < 0 && (b.n + this.tick) % 9 === 0 && !this._held(b, near)) { b.rest = false; b.still = 0; b.go = war.t; }
      if (b.gone >= 0 || b.rest) continue; b.v[1] -= G * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; const wl = Math.hypot(b.w[0], b.w[1], b.w[2]); if (wl > 1e-4) b.q = qnorm(qmul(qaxis(b.w[0], b.w[1], b.w[2], wl * dt), b.q));
      this._cell(war.teams[b.p[0] < 0 ? 0 : 1], b); const bx = Math.floor(b.p[0]), by = Math.floor(b.p[1]), bz = Math.floor(b.p[2]); let touch = false;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const g = grid.get(key(bx + i, by + j, bz + k)); if (!g) continue; for (const o of g) { if (o === b || o.gone >= 0) continue; const dx = b.p[0] - o.p[0], dy = b.p[1] - o.p[1], dz = b.p[2] - o.p[2], R = (b.r + o.r) * 0.94, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R || d2 < 1e-9) continue; const d = Math.sqrt(d2), n = [dx / d, dy / d, dz / d], hit = this._bounce(b, n, (R - d) * (o.rest ? 0.9 : 0.5), 0.18, 0.8); touch = touch || n[1] > 0.45; if (hit > 3.2 && o.rest) { o.rest = false; o.still = 0; o.v = [-n[0] * hit * 0.4, 0.6, -n[2] * hit * 0.4]; } } }
      // Boden: Auflagehöhe folgt der Seite, auf der er liegt
      let up = 1, low = -1; for (let i = 0; i < 3; i++) { const a = Math.abs(axisOf(b.q, i)[1]); if (a > low) { low = a; up = i; } } const lie = HALF[b.m][up], floor = Math.min(b.r, lie) + (b.r - Math.min(b.r, lie)) * clamp((1 - low) * 4, 0, 1); if (b.p[1] < floor) { const h = this._bounce(b, [0, 1, 0], floor - b.p[1], 0.3, 0.78); touch = true; if (h > 5 && war.t - this.quietAt > 0.09) { this.quietAt = war.t; war.emit('thud', { team: b.team, x: b.p[0], y: 0, z: b.p[2], p: clamp(h / 12, 0.2, 1) }); } }
      if (Math.abs(b.p[0]) < 2.1 && b.p[2] > -14) b.v[0] += (b.p[0] < 0 ? -1 : 1) * 9 * dt; const sp = Math.hypot(b.v[0], b.v[1], b.v[2]); if (touch && sp < 1.6) {
        const a = axisOf(b.q, up), sg = a[1] < 0 ? -1 : 1, ax = [a[2] * -sg, 0, a[0] * sg], l = Math.hypot(ax[0], ax[2]), ang = Math.asin(clamp(l, 0, 1)); if (l > 1e-4) b.q = qnorm(qmul(qaxis(ax[0], 0, ax[2], ang * Math.min(1, dt * 9)), b.q)); for (let i = 0; i < 3; i++) b.w[i] *= Math.max(0, 1 - 7 * dt); b.v[0] *= Math.max(0, 1 - 3 * dt); b.v[2] *= Math.max(0, 1 - 3 * dt); b.still += dt; if (sp < 0.45 && ang < 0.03 && b.still > 0.35) { b.rest = true; b.at = war.t; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
      } else b.still = 0; if (touch && war.t - Math.max(b.t, b.go || 0) > 9 && !b.rest) { b.rest = true; b.at = war.t; }
    }
    // Aufräumen: hinter der Burg bald, davor erst, wenn es zu viele werden; Liegendes ohne Halt weckt wake().
    const n = [0, 0]; for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; if (b.gone >= 0) { b.gone += dt; continue; } n[b.team]++; const age = war.t - b.t, back = b.p[2] < -4.8 || Math.abs(b.p[0]) > 19; if (b.rest && (n[b.team] > KEEP || (back && age > 7) || (b.m && b.m !== 1 && age > 12) || age > 70)) b.gone = 0; }
    if (L.length && L.some((b) => b.gone > 0.7 || (b.taken && b.gone > 0.02))) this.list = L.filter((b) => b.gone < 0.7 && !(b.taken && b.gone > 0.02));
  }
}
Object.assign(C, { Rubble, qmul, qnorm, qaxis, axisOf, HALF, RAD }); void cellPos;
})();
