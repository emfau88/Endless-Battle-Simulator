/* How Many Is Too Many · Löser (R53, H1)
 *
 * Viele kleine Kreise (Murmeln), dazu Seile und Tücher aus Knoten und Gliedern, feste Kapseln und geführte Körper
 * (Boot, Korb, Wippe). Verfahren wie levels/multiply.js: Lage-Korrektur mit Raster, hier mit vielen kleinen
 * Teilschritten statt vieler Durchgänge. Glieder sind nachgiebige Seile (XPBD): Sie halten nur Zug, und ihr Zug ist die
 * gemessene Last. Reißt etwas, dann weil diese Last zu groß wurde, nie nach Drehbuch.
 *
 * Geführte Körper bewegen sich nach Regeln ihres Kapitels (Last rein, Lage raus) und schieben die Murmeln.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js: Node und Chromium kommen auf dieselben Bits.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = (EBS.TooMany = EBS.TooMany || {});
  const { sin, cos } = EBS.KnockoutMath;

  class World {
    constructor(o = {}) {
      Object.assign(this, { grav: 1500, sub: 8, linkIter: 3, drag: 0.02, fric: 0, bounce: 0.3, bounceMin: 130, maxV: 1500, x0: -300, x1: 2220, y0: -900, y1: 1500 }, o);
      this.x = []; this.y = []; this.vx = []; this.vy = []; this.r = []; this.c = []; this.a = []; this.on = []; this.tag = [];   // tag: frei für das Kapitel (0 fällt, 1 zählt, …)
      this.nx = []; this.ny = []; this.nvx = []; this.nvy = []; this.nw = []; this.nd = 1.2;                                  // Knoten; nw: 1/Masse, 0 fest; nd: Dämpfung je s
      this.links = []; this.segs = []; this.bodies = []; this.hits = [];
    }
    marble(x, y, r, c, vx = 0, vy = 0, tag = 0) { this.x.push(x); this.y.push(y); this.vx.push(vx); this.vy.push(vy); this.r.push(r); this.c.push(c); this.a.push(0); this.on.push(1); this.tag.push(tag); return this.x.length - 1; }
    node(x, y, w = 1) { this.nx.push(x); this.ny.push(y); this.nvx.push(0); this.nvy.push(0); this.nw.push(w); return this.nx.length - 1; }
    /** Glied a–b: L Ruhelänge, soft Nachgiebigkeit, rad Dicke (0: stößt nicht), both: hält auch Druck. */
    link(a, b, o = {}) { const dx = this.nx[b] - this.nx[a], dy = this.ny[b] - this.ny[a]; const l = { a, b, L: Math.sqrt(dx * dx + dy * dy), soft: 0, rad: 0, both: false, cut: false, f: 0, load: 0, ...o }; this.links.push(l); return l; }
    seg(ax, ay, bx, by, rad = 8, o = {}) { const s = { ax, ay, bx, by, rad, bounce: this.bounce, off: false, ...o }; this.segs.push(s); return s; }
    /** Geführter Körper: shapes in eigener Lage; das Kapitel setzt x, y, a je Schritt (goal), dazwischen wird gerade geführt. */
    body(x, y, a, shapes) { const b = { x, y, a, gx: x, gy: y, ga: a, shapes, off: false, w: null }; this.bodies.push(b); return b; }

    /** Ein Schritt (1/60 s) in sub Teilen. */
    step(dt) {
      const h = dt / this.sub, n = this.x.length, { x, y, vx, vy, r, a, on } = this;
      if (!this._cap || this._cap < n) { this._cap = 2 * n + 256; this._px = new Float64Array(this._cap); this._py = new Float64Array(this._cap); this._cx = new Float64Array(this._cap); this._cy = new Float64Array(this._cap); this._cv = new Float64Array(this._cap); this._next = new Int32Array(this._cap); }
      const px = this._px, py = this._py, cx = this._cx, cy = this._cy, cv = this._cv, nn = this.nx.length;
      const qx = this._qx && this._qx.length >= nn ? this._qx : (this._qx = new Float64Array(nn + 32)), qy = this._qy && this._qy.length >= nn ? this._qy : (this._qy = new Float64Array(nn + 32));
      for (const b of this.bodies) { b.hx = (b.gx - b.x) / this.sub; b.hy = (b.gy - b.y) / this.sub; b.ha = (b.ga - b.a) / this.sub; }
      for (const l of this.links) l.f = 0;
      const kd = 1 - this.drag * h * 10, kn = 1 - this.nd * h; this.hits.length = 0;
      for (let s = 0; s < this.sub; s++) {
        for (let i = 0; i < n; i++) if (on[i]) { vy[i] += this.grav * h; px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * h; y[i] += vy[i] * h; cv[i] = 0; }
        for (let i = 0; i < nn; i++) { qx[i] = this.nx[i]; qy[i] = this.ny[i]; if (this.nw[i]) { this.nvy[i] += this.grav * h; this.nx[i] += this.nvx[i] * h; this.ny[i] += this.nvy[i] * h; } }
        for (const b of this.bodies) { b.x += b.hx; b.y += b.hy; b.a += b.ha; if (!b.off) this._place(b); }
        this._links(h); this._pairs(); this._links2(h); this._fixed();
        for (let i = 0; i < n; i++) {
          if (!on[i]) continue; const ux0 = vx[i], uy0 = vy[i]; let ux = (x[i] - px[i]) / h, uy = (y[i] - py[i]) / h;
          if (cv[i] > 0) { const vn = ux0 * cx[i] + uy0 * cy[i]; if (vn < -this.bounceMin) { const q = -vn * cv[i], now = ux * cx[i] + uy * cy[i]; if (now < q) { ux += (q - now) * cx[i]; uy += (q - now) * cy[i]; } if (vn < -260 && this.hits.length < 24) this.hits.push(i, -vn); } }
          const v2 = ux * ux + uy * uy, m = this.maxV; if (v2 > m * m) { const f = m / Math.sqrt(v2); ux *= f; uy *= f; }
          vx[i] = ux * kd; vy[i] = uy * kd; a[i] += ux * h / r[i];
        }
        for (let i = 0; i < nn; i++) if (this.nw[i]) { this.nvx[i] = (this.nx[i] - qx[i]) / h * kn; this.nvy[i] = (this.ny[i] - qy[i]) / h * kn; }
      }
      for (const b of this.bodies) { b.x = b.gx; b.y = b.gy; b.a = b.ga; this._place(b); }
      for (const l of this.links) l.load += (l.f / this.sub - l.load) * 0.06;
      for (let i = 0; i < n; i++) if (on[i] && (y[i] > this.y1 || x[i] < this.x0 || x[i] > this.x1)) on[i] = 0;
    }
    _place(b) { const c = cos(b.a), s = sin(b.a); b.w = b.shapes.map((q) => ({ ax: b.x + q.ax * c - q.ay * s, ay: b.y + q.ax * s + q.ay * c, bx: b.x + q.bx * c - q.by * s, by: b.y + q.bx * s + q.by * c, rad: q.rad, bounce: q.bounce === undefined ? this.bounce * 0.6 : q.bounce })); }
    /** Seile straffen. */
    _links(h) {
      const { nx, ny, nw } = this; for (const l of this.links) l.la = 0;
      for (let it = 0; it < this.linkIter; it++) for (let k = 0; k < this.links.length; k++) {
        const l = this.links[it & 1 ? this.links.length - 1 - k : k]; if (l.cut) continue; const w = nw[l.a] + nw[l.b]; if (!w) continue;
        const dx = nx[l.b] - nx[l.a], dy = ny[l.b] - ny[l.a], d = Math.sqrt(dx * dx + dy * dy) || 1e-6, C = d - l.L; if (C <= 0 && !l.both) continue;
        const al = l.soft / (h * h), dl = (-C - al * l.la) / (w + al), px = dx / d * dl, py = dy / d * dl; l.la += dl;
        nx[l.a] -= px * nw[l.a]; ny[l.a] -= py * nw[l.a]; nx[l.b] += px * nw[l.b]; ny[l.b] += py * nw[l.b];
      }
      for (const l of this.links) l.f += Math.abs(l.la) / (h * h);
    }
    /** Murmeln gegen Glieder: beide weichen aus (Hebel nach Lage auf dem Glied). */
    _links2() {
      const { x, y, r, on, nx, ny, nw } = this, n = x.length, cx = this._cx, cy = this._cy, cv = this._cv;
      for (const l of this.links) {
        if (l.cut || !l.rad) continue; const ax = nx[l.a], ay = ny[l.a], ex = nx[l.b] - ax, ey = ny[l.b] - ay, ll = ex * ex + ey * ey || 1, x0 = Math.min(ax, ax + ex) - 40, x1 = Math.max(ax, ax + ex) + 40, y0 = Math.min(ay, ay + ey) - 40, y1 = Math.max(ay, ay + ey) + 40;
        for (let i = 0; i < n; i++) {
          if (!on[i] || x[i] < x0 || x[i] > x1 || y[i] < y0 || y[i] > y1) continue;
          let t = ((x[i] - nx[l.a]) * ex + (y[i] - ny[l.a]) * ey) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = nx[l.a] + (nx[l.b] - nx[l.a]) * t, qy = ny[l.a] + (ny[l.b] - ny[l.a]) * t; let dx = x[i] - qx, dy = y[i] - qy; const m = r[i] + l.rad, d2 = dx * dx + dy * dy; if (d2 >= m * m) continue;
          let d = Math.sqrt(d2) || 1e-6; if (l.up && dx * ey - dy * ex < 0 && dy > 0) { dx = -dx; dy = -dy; d = -d; }                               // up: Murmeln bleiben auf der Oberseite, auch wenn sie durchgedrückt werden
          const wa = nw[l.a] * (1 - t) * (1 - t), wb = nw[l.b] * t * t, w = 1 + wa + wb, pen = (m - d) / w, ux = dx / Math.abs(d), uy = dy / Math.abs(d);
          x[i] += ux * pen; y[i] += uy * pen; nx[l.a] -= ux * pen * nw[l.a] * (1 - t); ny[l.a] -= uy * pen * nw[l.a] * (1 - t); nx[l.b] -= ux * pen * nw[l.b] * t; ny[l.b] -= uy * pen * nw[l.b] * t;
          cx[i] = ux; cy[i] = uy; cv[i] = l.bounce === undefined ? this.bounce : l.bounce;
        }
      }
    }
    /** Murmel gegen Murmel über ein Raster. */
    _pairs() {
      const { x, y, r, on } = this, n = x.length; if (!n) return; let R = 0; for (let i = 0; i < n; i++) if (on[i] && r[i] > R) R = r[i]; if (!R) return;
      const q = 2 * R, ox = this.x0 - 40, oy = this.y0 - 40, gw = Math.ceil((this.x1 - ox + 40) / q) + 1, gh = Math.ceil((this.y1 - oy + 200) / q) + 1, next = this._next; if (!this._cell || this._cell.length < gw * gh) this._cell = new Int32Array(gw * gh);
      const cell = this._cell, used = this._used || (this._used = []); for (const k of used) cell[k] = 0; used.length = 0;                       // 0 leer, sonst Nummer + 1
      for (let i = n - 1; i >= 0; i--) { if (!on[i]) continue; let gx = Math.floor((x[i] - ox) / q), gy = Math.floor((y[i] - oy) / q); gx = gx < 0 ? 0 : gx >= gw ? gw - 1 : gx; gy = gy < 0 ? 0 : gy >= gh ? gh - 1 : gy; const k = gy * gw + gx; if (!cell[k]) used.push(k); next[i] = cell[k]; cell[k] = i + 1; }
      const fr = this.fric, px = this._px, py = this._py;
      for (const k of used) for (let i = cell[k] - 1; i >= 0; i = next[i] - 1) for (let z = 0; z < 5; z++) {
        const gx = k % gw, kk = z === 0 ? k : z === 1 ? (gx + 1 < gw ? k + 1 : -1) : (gx + z - 3 < 0 || gx + z - 3 >= gw ? -1 : k + gw + z - 3); if (kk < 0 || kk >= gw * gh) continue;
        for (let j = (z ? cell[kk] : next[i]) - 1; j >= 0; j = next[j] - 1) {
          const dx = x[j] - x[i], dy = y[j] - y[i], m = r[i] + r[j], d2 = dx * dx + dy * dy; if (d2 >= m * m) continue; const d = Math.sqrt(d2) || 0.01, p = 0.5 * (m - d) / d, ux = (dx || 0.01) * p, uy = dy * p; x[i] -= ux; y[i] -= uy; x[j] += ux; y[j] += uy;
          if (fr) { const tx = -dy / d, ty = dx / d, s = ((x[j] - px[j] - x[i] + px[i]) * tx + (y[j] - py[j] - y[i] + py[i]) * ty) * 0.5 * fr; x[i] += tx * s; y[i] += ty * s; x[j] -= tx * s; y[j] -= ty * s; }
        }
      }
    }
    /** Murmeln gegen feste Kapseln und geführte Körper. */
    _fixed() {
      for (const s of this.segs) if (!s.off) this._capsule(s);
      for (const b of this.bodies) if (!b.off) for (const s of b.w) this._capsule(s);
    }
    _capsule(s) {
      const { x, y, r, on } = this, n = x.length, cx = this._cx, cy = this._cy, cv = this._cv, ex = s.bx - s.ax, ey = s.by - s.ay, ll = ex * ex + ey * ey || 1, g = s.rad + (this.reach || 40), x0 = Math.min(s.ax, s.bx) - g, x1 = Math.max(s.ax, s.bx) + g, y0 = Math.min(s.ay, s.by) - g, y1 = Math.max(s.ay, s.by) + g;
      for (let i = 0; i < n; i++) {
        const xi = x[i], yi = y[i]; if (xi < x0 || xi > x1 || yi < y0 || yi > y1 || !on[i]) continue; let t = ((xi - s.ax) * ex + (yi - s.ay) * ey) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = xi - s.ax - ex * t, dy = yi - s.ay - ey * t, m = r[i] + s.rad, d2 = dx * dx + dy * dy; if (d2 >= m * m) continue; const d = Math.sqrt(d2) || 0.01, ux = dx / d, uy = dy / d; x[i] += ux * (m - d); y[i] += uy * (m - d);
        cx[i] = ux; cy[i] = uy; cv[i] = s.bounce || 0.001;
      }
    }
  }
  T.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
