/* 1 Marble Is Missing · Murmelphysik (R60): Der Drache ist bis zu einer Höhe schon voll (Lage aus dem Langvideo), der Rest rauscht aus dem Ei.
 *
 * Lage-Korrektur mit Raster und Abstandsfeld wie im Langvideo, aber im Zeitraffer: stärkere Schwerkraft, mehr Teilschritte.
 * Jedes Rohr hat eine Klappe und eine feste Zahl an Murmeln. Ist sie erreicht, klappt es zu, und der Rest rollt zur Mitte.
 * Nur +, −, ×, ÷ und sqrt: Jede Murmel landet jedes Mal am selben Platz. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, O = EBS.OneMissing, { DR, HEART } = E, { X0, Y0, W, GW, EGG, PIPES, LIDS } = O, sqrt = Math.sqrt;
  const N = 14999, R = E.R, D1 = 2 * R, D2 = D1 * D1, SUB = 8, DT = 1 / 60 / SUB, FALL = 1500, LIE = 420, EGGG = 1300, VMAX = 560, DRAG = 0.9994, KB = 0.05, HOME = E.HOME, SLEEP = E.SLEEP;
  const CS = D1 * 1.002, CW = Math.ceil(W / CS) + 3, CH = Math.ceil(O.H / CS) + 3, STILL = 26, EPS = 0.1;
  /** Bis zu dieser Höhe (Maß des Drachen) ist er zu Beginn voll: Flügel, Kopf mit Krause; Hörner und Kamm sind leer. */
  const CUT = { wing: 440, head: 262, horn: 400, crest: 400 };
  /** Murmeln je Rohr von links nach rechts; das mittlere bekommt den Rest. Es macht nach HOLD Murmeln Pause, bis im Ei nur noch LAST liegen:
   *  So werden erst die Hörner voll, und die allerletzten Murmeln fallen in den Kamm, mit Tempo RUSH. */
  const HOLD = 640, LAST = 160, RUSH = 340;
  const QUOTA = [1360, 1090, 0, 1090, 1340];
  /** Welche Murmeln fehlen zu Beginn? Alle, die in der Endlage des Langvideos über diesen Höhen liegen. */
  let memo = null;
  function start() {
    if (memo) return memo; const h = E.homes(), quota = QUOTA.slice(), ids = [];
    for (let i = 0; i < N; i++) { const [n] = E.PARTS[h.part[i] - 1], cut = n === 'wing' ? CUT.wing : n === 'horn' ? CUT.horn : n === 'crest' ? CUT.crest : CUT.head;
      if ((h.y[i] - DR.y) / DR.s < cut) ids.push(i); }
    quota[2] = ids.length;   // nimmt alles, was übrig bleibt
    return (memo = { h, quota, ids });
  }

  class Machine {
    constructor({ seed = 1 } = {}) {
      const f = O.field(), s0 = start(), { h, ids } = s0, move = ids.length; this.f = f; this.n = N; this.move = move; this.frame = 0; this.home = N - move; this.slept = 0; this.left = move; this.quota = s0.quota.slice(); this.got = [0, 0, 0, 0, 0]; this.shut = [0, 0, 0, 0, 0]; this.awake = move; this.wait = this.late = false;
      for (const k of ['x', 'y', 'vx', 'vy', 'px', 'py', 'qx', 'qy']) this[k] = new Float64Array(N);
      this.st = new Uint8Array(N); this.hit = new Uint8Array(N); this.still = new Uint8Array(N); this.lane = new Int8Array(N).fill(-1); this.id = new Int32Array(N); this.bed = []; this.bx = new Float64Array(N); this.by = new Float64Array(N);
      this.cell = new Int32Array(N); this.start = new Int32Array(CW * CH + 3); this.list = new Int32Array(N);
      const rng = new EBS.RNG(EBS.util.hashSeed('one-missing', seed)), s = R * 2.004; let k = 0;
      for (let row = 0; k < move && row < 420; row++) { const y = EGG.y + EGG.b - 3 - row * s * 0.8661; for (let i = -80; i <= 80 && k < move; i++) { const x = EGG.x + (i + (row % 2) / 2) * s; if (y > EGG.y - EGG.b && y < O.eggAt(0.25 * E.TAU)[1] - 2 && this.wall(x, y) > R && ((x - EGG.x) / EGG.a) ** 2 + ((y - EGG.y) / EGG.b) ** 2 < 1.03 && !LIDS.some(([a, b, c, d], q) => (x - PIPES[q].hole[0]) * PIPES[q].n[0] + (y - PIPES[q].hole[1]) * PIPES[q].n[1] > -R)) { this.x[k] = x + (rng.next() - 0.5) * 0.05; this.y[k] = y; k++; } } }
      this.fits = k; if (k < move) throw new Error(`1 Marble Is Missing: Das Ei fasst nur ${k} von ${move} Murmeln.`);
      for (let i = 0; i < move; i++) this.id[i] = ids[i]; const moving = new Set(ids), rest = []; for (let i = 0; i < N; i++) if (!moving.has(i)) rest.push(i); rest.sort((a, b) => h.y[b] - h.y[a] || a - b);
      for (const i of rest) { this.id[k] = i; this.x[k] = this.px[k] = this.qx[k] = this.bx[i] = h.x[i]; this.y[k] = this.py[k] = this.qy[k] = this.by[i] = h.y[i]; this.st[k] = HOME | SLEEP; this.bed.push(i); k++; } this.kept = rest.length;
    }
    wall(x, y) { return this.f.F[Math.floor((y - Y0) * 2) * GW + Math.floor((x - X0) * 2)]; }
    /** Im Speicher nach Raster ordnen, Schlafende ans Ende. */
    sort() {
      const { n, x, y, st, id } = this, key = new Float64Array(n), ord = new Array(n); for (let i = 0; i < n; i++) { key[i] = (st[i] & SLEEP ? 1e8 : 0) + (((y[i] - Y0) / CS) | 0) * CW + (((x[i] - X0) / CS) | 0); ord[i] = i; } ord.sort((a, b) => key[a] - key[b] || id[a] - id[b]);
      for (const k of ['x', 'y', 'vx', 'vy', 'px', 'py', 'qx', 'qy', 'st', 'hit', 'still', 'id', 'lane']) { const A = this[k], c = A.slice(); for (let i = 0; i < n; i++) A[i] = c[ord[i]]; } let a = 0; while (a < n && !(st[a] & SLEEP)) a++; this.awake = a;
    }
    /** Ein Bild (1/60 s). */
    step() { if (this.awake) { if (this.frame % 10 === 0) this.sort(); for (let s = 0; s < SUB && this.awake; s++) this.sub(); this.rest(); } this.frame++; }
    rest() {
      const { x, y, qx, qy, still, st, id, lane } = this; let left = 0;
      for (let i = 0; i < this.awake; i++) {
        if (st[i] & SLEEP) continue; if (lane[i] < 0) left++; else if (!(st[i] & HOME) && y[i] > PIPES[lane[i]].y + 4) { st[i] |= HOME; this.home++; }
        const dx = x[i] - qx[i], dy = y[i] - qy[i]; if (dx * dx + dy * dy < EPS) { if (still[i] < 250) still[i]++; } else { still[i] = 0; qx[i] = x[i]; qy[i] = y[i]; }
        if (st[i] & HOME && still[i] >= STILL) { st[i] |= SLEEP; this.vx[i] = this.vy[i] = 0; const q = id[i]; this.slept++; this.bed.push(q); this.bx[q] = x[i]; this.by[q] = y[i]; }
      }
      this.left = left; this.wait = this.got[2] >= HOLD && left > LAST; if (this.got[2] >= HOLD && !this.wait) this.late = true; if (!left) this.shut[2] = this.shut[2] || this.frame;
    }
    sub() {
      const { x, y, vx, vy, px, py, st, hit, still, cell, start, list, n, lane, awake: A } = this, { F, zone, tx, ty, pid } = this.f, G = GW, h1 = 1 / DT;
      for (let i = 0; i < A; i++) {
        if (st[i] & SLEEP) continue; const z = lane[i] >= 0 && !(st[i] & HOME) ? zone[((y[i] - Y0) | 0) * W + ((x[i] - X0) | 0)] : 0;
        if (z) { const v = pid[z] === 2 && this.late ? RUSH : PIPES[pid[z]].v; vx[i] += (tx[z] * v - vx[i]) * KB; vy[i] += (ty[z] * v - vy[i]) * KB; } else vy[i] += (lane[i] < 0 ? EGGG : hit[i] ? LIE : FALL) * DT;
        if (hit[i]) hit[i]--; let a = vx[i] * DRAG, b = vy[i] * DRAG; const w = a * a + b * b; if (w > VMAX * VMAX) { const q = VMAX / sqrt(w); a *= q; b *= q; } px[i] = x[i]; py[i] = y[i]; x[i] += a * DT; y[i] += b * DT;
      }
      start.fill(0); for (let i = 0; i < n; i++) { const q = (((y[i] - Y0) / CS) | 0) * CW + (((x[i] - X0) / CS) | 0); cell[i] = q; start[q + 1]++; } for (let q = 1; q < start.length; q++) start[q] += start[q - 1]; for (let i = n - 1; i >= 0; i--) list[--start[cell[i] + 1]] = i;
      for (let i = 0; i < A; i++) {
        const c0 = cell[i], sl = st[i] & SLEEP;
        for (let r = -1; r < 2; r++) { const q = c0 + r * CW, e = start[q + 3]; for (let k = start[q]; k < e; k++) {
          const j = list[k]; if (j <= i) continue; const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2) continue; const sj = st[j] & SLEEP; if (sl && sj) continue;
          if (d2 < 1e-6) { if (!sl) x[i] -= 0.3; if (!sj) x[j] += 0.3; continue; }
          const d = sqrt(d2), o = (D1 - d) / d; hit[i] = hit[j] = 24; if (D1 - d > 0.55) still[i] = still[j] = 0; if (sj) { x[i] -= dx * o; y[i] -= dy * o; } else if (sl) { x[j] += dx * o; y[j] += dy * o; } else { const p = o * 0.5; x[i] -= dx * p; y[i] -= dy * p; x[j] += dx * p; y[j] += dy * p; }
        } }
      }
      for (let i = 0; i < A; i++) {
        if (st[i] & SLEEP) continue; let X = x[i], Y = y[i];
        if (lane[i] < 0) for (let k = 0; k < 5; k++) {   // Rohranfang: durchlassen und zählen, oder die geschlossene Klappe ist der Boden
          const P = PIPES[k], ax = X - P.hole[0], ay = Y - P.hole[1], on = ax * P.n[0] + ay * P.n[1], q = ax * -P.n[1] + ay * P.n[0], h = P.w / 2 + 3; if (q > h || q < -h || on < -R || on > 30) continue;
          if (this.got[k] >= this.quota[k] || (k === 2 && this.wait)) { X -= P.n[0] * (on + R); Y -= P.n[1] * (on + R); hit[i] = 24; } else if (on > 0) { lane[i] = k; if (++this.got[k] === this.quota[k]) this.shut[k] = this.frame + 1; } break;
        }
        for (let q = 0; q < 2; q++) {
          let gx = (X - X0) * 2 - 0.5, gy = (Y - Y0) * 2 - 0.5; gx = gx < 2 ? 2 : gx > GW - 4 ? GW - 4 : gx; gy = gy < 2 ? 2 : gy > O.GH - 4 ? O.GH - 4 : gy; const ix = gx | 0, iy = gy | 0, o = iy * G + ix; if (F[o] > R + 1) break; const u = gx - ix, w = gy - iy, d = (F[o] * (1 - u) + F[o + 1] * u) * (1 - w) + (F[o + G] * (1 - u) + F[o + G + 1] * u) * w; if (d >= R) break;
          const nx = F[o + 3] - F[o - 2] + F[o + G + 3] - F[o + G - 2], ny = F[o + 2 * G] - F[o - G] + F[o + 2 * G + 1] - F[o - G + 1], l = sqrt(nx * nx + ny * ny); if (l < 1e-6) break; X += nx / l * (R - d); Y += ny / l * (R - d); hit[i] = 24;
        }
        if (F[(((Y - Y0) * 2) | 0) * G + (((X - X0) * 2) | 0)] < 0.6) { X = px[i]; Y = py[i]; }
        let a = (X - px[i]) * h1, b = (Y - py[i]) * h1; if (hit[i]) { a *= 0.997; b *= 0.997; } vx[i] = a; vy[i] = b; x[i] = X; y[i] = Y;
      }
    }
    hash() { let h = 2166136261; const { x, y, id, n } = this; for (let i = 0; i < n; i++) { h = Math.imul(h ^ id[i], 16777619); h = Math.imul(h ^ Math.round(x[i] * 4096), 16777619); h = Math.imul(h ^ Math.round(y[i] * 4096), 16777619); } return h >>> 0; }
  }
  Object.assign(O, { Machine, N, start });
})(typeof window !== 'undefined' ? window : globalThis);
