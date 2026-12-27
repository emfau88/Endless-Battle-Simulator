/* Egg Into a Dragon · Murmeln schnell zeichnen (R59): 15.000 Glasmurmeln je Bild direkt in einen Bildspeicher.
 * Je Größe entsteht einmal ein Satz Vorlagen (Farbe × 8 × 8 Teilpunkte), damit langsame Murmeln nicht ruckeln. */
(function (global) {
  'use strict';
  const E = global.EBS.EggDragon, PH = 8;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), sets = new Map();
  /** Vorlagen für Radius r (Bildpunkte): q Kantenlänge, d Farbe und Deckung je Punkt. */
  function stamps(r, cols) {
    const key = Math.round(r * 50); if (sets.has(key)) return sets.get(key); if (sets.size > 40) sets.clear();
    r = key / 50; const q = Math.ceil(2 * r + 2), n = q * q, d = new Uint32Array(cols.length * PH * PH * n), mid = q / 2 - 0.5, c = cols.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))), W = 0.55, dark = [10, 4, 32], low = [18, 6, 46];
    for (let fy = 0; fy < PH; fy++) for (let fx = 0; fx < PH; fx++) for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
      const x = i - mid - fx / PH + 0.0, y = j - mid - fy / PH, l = Math.sqrt(x * x + y * y), a = clamp(r + 0.35 - l + 0.5); if (a <= 0) continue; const ring = clamp(l - 0.86 * r + 0.5), ux = x + 0.3 * r, uy = y + 0.35 * r, g = Math.min(1, Math.sqrt(ux * ux + uy * uy) / (1.15 * r)), ca = 0.765, sa = -0.644, ex = (x + 0.32 * r) * ca + (y + 0.4 * r) * sa, ey = -(x + 0.32 * r) * sa + (y + 0.4 * r) * ca, h = 0.95 * clamp((1 - Math.sqrt((ex / (0.3 * r)) ** 2 + (ey / (0.2 * r)) ** 2)) * 0.2 * r + 0.5);
      for (let k = 0; k < c.length; k++) { let v = Math.round(a * 255) << 24; for (let m = 0; m < 3; m++) { const b = c[k][m], body = g < 0.5 ? b + (255 - b) * W * (1 - 2 * g) : b + (low[m] - b) * 0.3 * (2 * g - 1); let o = body + (b + (dark[m] - b) * 0.55 - body) * ring; o += (255 - o) * h; v |= Math.round(o) << (8 * m); } d[((k * PH + fy) * PH + fx) * n + j * q + i] = v >>> 0; }
    }
    const set = { q, n, d, mid }; sets.set(key, set); return set;
  }
  class Blit {
    constructor(w, h) { this.w = w; this.h = h; this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h; this.g = this.canvas.getContext('2d'); this.img = new ImageData(w, h); this.u = new Uint32Array(this.img.data.buffer); }
    clear() { this.u.fill(0); }
    /** Bildmaß → Bildspeicher: a Vergrößerung, e/f Verschiebung. */
    scale(a, e, f) { this.a = a; this.e = e; this.f = f; this.set = stamps(E.R * a, E.Art.COL); }
    ball(x, y, c) {
      const { q, n, d, mid } = this.set, { w, h, u } = this, X = this.a * x + this.e - 0.5 - mid, Y = this.a * y + this.f - 0.5 - mid; let ix = Math.floor(X), iy = Math.floor(Y), fx = Math.round((X - ix) * PH), fy = Math.round((Y - iy) * PH); if (fx === PH) { fx = 0; ix++; } if (fy === PH) { fy = 0; iy++; }
      if (ix < 0 || iy < 0 || ix + q > w || iy + q > h) return; let s = ((c * PH + fy) * PH + fx) * n;
      for (let j = 0; j < q; j++) { let o = (iy + j) * w + ix; for (let i = 0; i < q; i++, o++, s++) {
        const v = d[s]; if (v === 0) continue; const A = v >>> 24, z = u[o]; if (A === 255 || z === 0) { u[o] = v; continue; }
        const B = z >>> 24, k = B * (255 - A) / 255, T = A + k, p = A / T, m = 1 - p; u[o] = ((Math.round(T) << 24) | (Math.round(((v >>> 16) & 255) * p + ((z >>> 16) & 255) * m) << 16) | (Math.round(((v >>> 8) & 255) * p + ((z >>> 8) & 255) * m) << 8) | Math.round((v & 255) * p + (z & 255) * m)) >>> 0;
      } }
    }
    put() { this.g.putImageData(this.img, 0, 0); return this.canvas; }
    free() { this.canvas.width = this.canvas.height = 1; this.u = this.img = null; }
  }
  E.Blit = Blit;
})(typeof window !== 'undefined' ? window : globalThis);
