/* 8 Colors, 1 Cup · Murmelphysik (R61): einige Tausend gleich große Murmeln, Lage-Korrektur mit Raster.
 *
 * Nur +, −, ×, ÷ und sqrt (sin/cos aus detmath.js): Node und Chromium rechnen dieselben Bits, jeder Lauf endet überall gleich.
 * Feste Teile sind Kapseln in groben Fächern, bewegte Teile (Rad, Bänder, CHONK, Deckel) werden je Teilschritt neu gestellt.
 * Was im Becher tief unten zur Ruhe kommt, schläft; läuft der Becher weg, reist sein Inhalt mit. */
(function (global) {
  'use strict';
  const EBS = global.EBS, C = (EBS.ColorCup = EBS.ColorCup || {}), sqrt = Math.sqrt;
  const R = 4, D1 = 2 * R, D2 = D1 * D1, SUB = 4, H = 1 / 60 / SUB, GRAV = 900, VMAX = 1150, FRIC = 0.1;
  const PIPE = 0, TANK = 1, FREE = 2, CUP = 3, OFF = 4;
  const CS = D1 * 1.003, Y0 = -60, CW = Math.ceil(1920 / CS) + 3, CH = Math.ceil(1220 / CS) + 3;
  const BS = 48, BW = 41, BH = 26;

  /** Kapsel: von (ax, ay) nach (bx, by) mit Radius r. b Rückprall, kick Sprungtuch (fester Abstoß), belt Bandtempo, id für Meldungen. */
  const cap = (ax, ay, bx, by, r = 5, o = {}) => ({ ax, ay, bx, by, r, b: 0.25, kick: 0, belt: 0, id: 0, ...o });

  class World {
    constructor({ n, rng }) {
      this.n = n; this.rng = rng; for (const k of ['x', 'y', 'vx', 'vy', 'px', 'py', 'qx', 'qy', 'nx', 'ny', 'nb']) this[k] = new Float64Array(n);
      this.c = new Uint8Array(n); this.st = new Uint8Array(n).fill(OFF); this.zz = new Uint8Array(n); this.still = new Uint8Array(n); this.kick = new Float64Array(n); this.kid = new Int16Array(n);
      this.hold = false; this.A = new Int32Array(n); this.na = 0; this.S = new Int32Array(n); this.ns = 0;
      this.cell = new Int32Array(n); this.start = new Int32Array(CW * CH + 4); this.list = new Int32Array(n);
      this.fixed = []; this.bin = new Int32Array(BW * BH + 1); this.binList = new Int32Array(0); this.movers = []; this.kicks = [];
      this.cup = null; this.level = 9999; this.frame = 0;
    }
    /** Feste Teile setzen (Gerüst + Aufbau der Runde + Klappen). */
    setFixed(list) {
      this.fixed = list; const rows = Array.from({ length: BW * BH }, () => []); list.forEach((s, k) => { const g = s.r + R + 6, x0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - g) / BS)), x1 = Math.min(BW - 1, Math.floor((Math.max(s.ax, s.bx) + g) / BS)), y0 = Math.max(0, Math.floor((Math.min(s.ay, s.by) - g - Y0) / BS)), y1 = Math.min(BH - 1, Math.floor((Math.max(s.ay, s.by) + g - Y0) / BS)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) rows[j * BW + i].push(k); });
      let m = 0; for (let i = 0; i < rows.length; i++) { this.bin[i] = m; m += rows[i].length; } this.bin[rows.length] = m; this.binList = new Int32Array(m); m = 0; for (const r of rows) for (const k of r) this.binList[m++] = k;
    }
    /** Ein Bild (1/60 s). move(h) stellt die bewegten Teile je Teilschritt; cup: { x, dx } Lage und Weg je Teilschritt. */
    step(move) {
      const { st, zz, n, A, S } = this; let a = 0, s = 0; this.kicks.length = 0;
      for (let i = 0; i < n; i++) { const q = st[i]; if (q === PIPE || q === OFF || (this.hold && q === TANK)) continue; if (zz[i]) S[s++] = i; else A[a++] = i; } this.na = a; this.ns = s;
      for (let k = 0; k < SUB; k++) { if (move) move(H); this.sub(); } this.rest(); this.frame++;
    }
    /** Zur Ruhe gekommen? Schlafen nur tief im Becher (level + 60) oder in den Tanks bei geschlossener Klappe. */
    rest() {
      const { x, y, qx, qy, still, zz, st, A, na, level } = this;
      for (let k = 0; k < na; k++) { const i = A[k], dx = x[i] - qx[i], dy = y[i] - qy[i]; if (dx * dx + dy * dy < 0.12) { if (still[i] < 250) still[i]++; } else { still[i] = 0; qx[i] = x[i]; qy[i] = y[i]; } if (still[i] > 45 && st[i] === CUP && y[i] > level + 60) { zz[i] = 1; this.vx[i] = this.vy[i] = 0; } }
    }
    wake() { this.zz.fill(0); this.still.fill(0); }
    sub() {
      const { x, y, vx, vy, px, py, st, A, S, na, ns, cell, start, list, zz, nx, ny, nb, kick, kid } = this, h1 = 1 / H, cup = this.cup, dx0 = cup ? cup.dx : 0;
      if (dx0) for (let k = 0; k < ns; k++) if (st[S[k]] === CUP) x[S[k]] += dx0;
      for (let k = 0; k < na; k++) { const i = A[k]; if (dx0 && st[i] === CUP) x[i] += dx0; vy[i] += GRAV * H; px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * H; y[i] += vy[i] * H; nb[i] = 0; kick[i] = 0; }
      // Raster
      start.fill(0); const cellOf = (i) => { let cx = (x[i] / CS) | 0, cy = ((y[i] - Y0) / CS) | 0; cx = cx < 1 ? 1 : cx > CW - 2 ? CW - 2 : cx; cy = cy < 1 ? 1 : cy > CH - 2 ? CH - 2 : cy; return cy * CW + cx; };
      for (let k = 0; k < na; k++) { const i = A[k], q = cellOf(i); cell[i] = q; start[q + 1]++; } for (let k = 0; k < ns; k++) { const i = S[k], q = cellOf(i); cell[i] = q; start[q + 1]++; }
      for (let q = 1; q < start.length; q++) start[q] += start[q - 1]; for (let k = ns - 1; k >= 0; k--) { const i = S[k]; list[--start[cell[i] + 1]] = i; } for (let k = na - 1; k >= 0; k--) { const i = A[k]; list[--start[cell[i] + 1]] = i; }
      // Paare: danach zeigt start[q + 1] auf den Anfang der Zelle q
      for (let k = 0; k < na; k++) {
        const i = A[k], c0 = cell[i];
        for (let r = -1; r < 2; r++) { const q = c0 + r * CW, e = start[q + 3]; for (let m = start[q]; m < e; m++) {
          const j = list[m], sl = zz[j]; if (!sl && j <= i) continue; const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2) continue;
          if (d2 < 1e-6) { x[i] -= 0.3; if (!sl) x[j] += 0.3; continue; }
          const d = sqrt(d2), o = (D1 - d) / d; if (sl) { x[i] -= dx * o; y[i] -= dy * o; continue; }
          const p = o * 0.5, tx = -dy / d, ty = dx / d, f = ((x[j] - px[j] - x[i] + px[i]) * tx + (y[j] - py[j] - y[i] + py[i]) * ty) * 0.5 * FRIC; x[i] += tx * f - dx * p; y[i] += ty * f - dy * p; x[j] += dx * p - tx * f; y[j] += dy * p - ty * f;
        } }
      }
      // Wände
      const { bin, binList, fixed, movers } = this;
      for (let k = 0; k < na; k++) { const i = A[k]; let bx = (x[i] / BS) | 0, by = ((y[i] - Y0) / BS) | 0; if (bx < 0 || by < 0 || bx >= BW || by >= BH) continue; const q = by * BW + bx; for (let m = bin[q]; m < bin[q + 1]; m++) this.touch(i, fixed[binList[m]]); }
      for (const s of movers) { const g = s.r + R, x0 = Math.min(s.ax, s.bx) - g, x1 = Math.max(s.ax, s.bx) + g, y0 = Math.min(s.ay, s.by) - g, y1 = Math.max(s.ay, s.by) + g; for (let k = 0; k < na; k++) { const i = A[k]; if (x[i] > x0 && x[i] < x1 && y[i] > y0 && y[i] < y1) this.touch(i, s); } }
      if (cup) { const x0 = cup.x - 350, x1 = cup.x + 350, y0 = cup.y - 20, y1 = cup.y + 350; for (let k = 0; k < na; k++) { const i = A[k]; if (x[i] > x0 && x[i] < x1 && y[i] > y0 && y[i] < y1) for (const s of cup.walls) if (!s.off) this.touch(i, s, cup.x, cup.y); } }
      // Tempo aus dem Weg, Rückprall
      for (let k = 0; k < na; k++) {
        const i = A[k], ux = vx[i], uy = vy[i]; let a = (x[i] - px[i]) * h1, b = (y[i] - py[i]) * h1;
        if (kick[i]) { const w = kick[i] * (0.62 + 0.5 * this.rng.next()), now = a * nx[i] + b * ny[i]; a += (w - now) * nx[i]; b += (w - now) * ny[i]; if (this.kicks.length < 60) this.kicks.push([kid[i], x[i], y[i], i]); }
        else if (nb[i]) { const vn = ux * nx[i] + uy * ny[i]; if (vn < -70) { const w = -vn * nb[i], now = a * nx[i] + b * ny[i]; if (now < w) { a += (w - now) * nx[i]; b += (w - now) * ny[i]; } } }
        const v2 = a * a + b * b; if (v2 > VMAX * VMAX) { const q = VMAX / sqrt(v2); a *= q; b *= q; } vx[i] = a * 0.9995; vy[i] = b * 0.9995;
      }
    }
    touch(i, s, ox = 0, oy = 0) {
      const { x, y, px, py } = this, ax = s.ax + ox, ay = s.ay + oy, ex = s.bx - s.ax, ey = s.by - s.ay, ll = ex * ex + ey * ey, X = x[i] - ax, Y = y[i] - ay; let t = ll > 0 ? (X * ex + Y * ey) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = X - ex * t, dy = Y - ey * t, m = R + s.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || d2 < 1e-9) return;
      const d = sqrt(d2), ux = dx / d, uy = dy / d; x[i] += ux * (m - d); y[i] += uy * (m - d); this.nx[i] = ux; this.ny[i] = uy; this.nb[i] = s.b || 0.001; this.kid[i] = s.id;
      if (s.kick) this.kick[i] = s.kick; if (s.belt && ll) { const l = sqrt(ll), tx = ex / l, ty = ey / l, up = uy < 0.2 ? 1 : 0, f = (s.belt * H - ((x[i] - px[i]) * tx + (y[i] - py[i]) * ty)) * 0.12 * up; x[i] += tx * f; y[i] += ty * f; }
    }
    /** Ist hier Platz für eine Murmel? */
    freeAt(X, Y) { const { x, y, st, n } = this; for (let i = 0; i < n; i++) if (st[i] !== PIPE && st[i] !== OFF) { const dx = x[i] - X, dy = y[i] - Y; if (dx * dx + dy * dy < D2) return false; } return true; }
    hash() { let h = 2166136261; const { x, y, st, n } = this; for (let i = 0; i < n; i++) { h = Math.imul(h ^ st[i], 16777619); h = Math.imul(h ^ Math.round(x[i] * 4096), 16777619); h = Math.imul(h ^ Math.round(y[i] * 4096), 16777619); } return h >>> 0; }
  }
  Object.assign(C, { World, cap, R, SUB, H, GRAV, PIPE, TANK, FREE, CUP, OFF });
})(typeof window !== 'undefined' ? window : globalThis);
