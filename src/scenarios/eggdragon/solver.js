/* Egg Into a Dragon · Murmelphysik (R59): 14.999 Murmeln, Lage-Korrektur mit Raster, Wände aus dem Abstandsfeld.
 *
 * Nur +, −, ×, ÷ und sqrt: Node und Chromium rechnen dieselben Bits, und jede Murmel landet jedes Mal am selben Platz.
 * Rohre geben das Tempo vor, nicht der Druck dahinter. Wer liegt, wiegt weniger als wer fällt: Sonst drückt der hohe
 * Haufen die unteren Murmeln ineinander. Was tief im Drachen zur Ruhe kommt, schläft und wird nicht mehr gerechnet. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, { sin, cos } = EBS.KnockoutMath, { TAU, GW, GH, DRUM, DROP, PEGS } = E, sqrt = Math.sqrt;
  const R = 2.1, D1 = 2 * R, D2 = D1 * D1, SUB = 4, DT = 1 / 60 / SUB, FALL = 430, LIE = 95, VMAX = 360, DRAG = 0.99896, KB = 0.0567;
  const LAYER = 1, HOME = 2, SLEEP = 4, CS = D1 * 1.002, CW = Math.ceil(1920 / CS) + 2, CH = Math.ceil(1080 / CS) + 2;
  /** Zug nach unten im obersten Rohr: Dort fallen die Murmeln durch die Einfüllstelle, die gerade offen ist. */
  E.LEAN = 160;
  const ID = Object.fromEntries(E.NAMES.map((n, i) => [n, i]));
  /** Regel zum Einschlafen: so lange still (Bilder) und nicht eingeklemmt, so tief unter der Oberfläche (Bildpunkte). */
  const STILL = 60, DEEP = 64, EPS = 0.09;
  /** Klappen im obersten Rohr: Eine Einfüllstelle nach der anderen bekommt alle Murmeln, höchstens DWELL Bilder lang und nur, solange unter
   *  ihr Platz ist. ROOM: Höhe, bis zu der dort gemessen wird, und halbe Breite (Bildpunkte). SPARE: Reserve in Murmeln, sonst bliebe zum
   *  Schluss etwas im Rohr stehen. GAP: Anteil am
   *  Raum, der ganz am Ende frei bleibt. LOOK: Abstand der Prüfungen. */
  const SP = E.spX.length, DWELL = 216, LOOK = 12, ROOM = [[230, 100], [200, 46], [200, 40], [200, 46], [230, 100], [120, 90]], SPARE = [50, 5, -50, 5, 50, 45], GAP = [0.24, 0.12, 0.12, 0.12, 0.24, 0.16], DENSE = 0.0585;
  let caps = null;
  /** Fassungsvermögen unter jeder Einfüllstelle in Murmeln. */
  function room() { if (caps) return caps; const { F } = E.field(); caps = ROOM.map(([h, w], k) => { let a = 0; for (let y = Math.floor(E.spY[k]) + 6; y < E.spY[k] + h; y++) for (let x = Math.floor(E.spX[k] - w); x < E.spX[k] + w; x++) if (E.partPixel(x, y) && F[y * 2 * GW + x * 2] > 0) a++; return a * DENSE - SPARE[k]; }); return caps; }

  class Machine {
    constructor({ n = 14999, seed = 1 } = {}) {
      const f = E.field(); this.f = f; this.n = n; this.frame = 0; this.level = E.FLOOR; this.home = 0; this.slept = 0; this.first = -1; this.spout = new Int32Array(SP); this.open = new Uint8Array(SP); this.open[2] = 1; this.since = 0; this.way = 1; this.last = 0; this.left = n; this.inBox = 0; this.turn = 0; this.gate = 2; this.awake = n;
      for (const k of ['x', 'y', 'vx', 'vy', 'px', 'py', 'qx', 'qy']) this[k] = new Float64Array(n);
      this.st = new Uint8Array(n); this.hit = new Uint8Array(n); this.still = new Uint8Array(n); this.id = new Int32Array(n); this.seq = new Int32Array(n);   // seq: Reihenfolge des Einschlafens (1, 2, …) nach Kennung
      this.bed = []; this.bx = new Float64Array(n); this.by = new Float64Array(n);   // Bett: Kennungen in der Reihenfolge des Einschlafens, Lage je Kennung
      this.cell = new Int32Array(n); this.start = new Int32Array(CW * CH + 2); this.list = new Int32Array(n);
      const rng = new EBS.RNG(EBS.util.hashSeed('egg-dragon', seed)), { EGG } = E, s = R * 2.004; let k = 0;
      for (let row = 0; k < n && row < 420; row++) { const y = EGG.y + EGG.b - 3 - row * s * 0.8661; for (let i = -80; i <= 80 && k < n; i++) { const x = EGG.x + (i + (row % 2) / 2) * s; if (y > EGG.y - EGG.b && x > EGG.x - EGG.a - 20 && x < EGG.x + EGG.a + 20 && f.F[Math.floor(y * 2) * GW + Math.floor(x * 2)] > R) { this.x[k] = x + (rng.next() - 0.5) * 0.02; this.y[k] = y; k++; } } }
      if (k < n) throw new Error(`Egg Into a Dragon: Das Ei fasst nur ${k} Murmeln.`); for (let i = 0; i < n; i++) this.id[i] = i;
    }
    /** Im Speicher nach Raster ordnen, Schlafende ans Ende: Nachbarn liegen beieinander, das rechnet deutlich schneller. */
    sort() {
      const { n, x, y, st, id } = this, key = new Float64Array(n), ord = new Array(n); for (let i = 0; i < n; i++) { key[i] = (st[i] & SLEEP ? 1e8 : 0) + ((y[i] / CS) | 0) * CW + ((x[i] / CS) | 0); ord[i] = i; } ord.sort((a, b) => key[a] - key[b] || id[a] - id[b]);
      for (const k of ['x', 'y', 'vx', 'vy', 'px', 'py', 'qx', 'qy', 'st', 'hit', 'still', 'id']) { const A = this[k], c = A.slice(); for (let i = 0; i < n; i++) A[i] = c[ord[i]]; }
      let a = 0; while (a < n && !(st[a] & SLEEP)) a++; this.awake = a;
    }
    /** Höhe der Oberfläche im Rumpf: oberste Zeile, die zu zwei Dritteln gefüllt ist. */
    measure() {
      const { n, x, y } = this, h = new Int32Array(140), x0 = E.DR.x - 60, x1 = E.DR.x + 60; for (let i = 0; i < n; i++) if (x[i] > x0 && x[i] < x1 && y[i] > 150) h[Math.min(139, (y[i] / 8) | 0)]++;
      let j = Math.floor((E.DR.y + 800 * E.DR.s) / 8); while (j > 0 && (h[j] > 38 || Math.abs(j * 8 + 4 - E.HEART.y) < 34)) j--; this.level = (j + 1) * 8;
    }
    /** Alle Murmeln an ihren letzten Platz setzen (Beginn mit dem Finale). */
    settle(h) { const { n } = this; for (let i = 0; i < n; i++) { this.id[i] = i; this.x[i] = this.px[i] = this.qx[i] = this.bx[i] = h.x[i]; this.y[i] = this.py[i] = this.qy[i] = this.by[i] = h.y[i]; this.st[i] = HOME | SLEEP; this.bed.push(i); this.seq[i] = i + 1; } this.bed.sort((a, b) => h.y[b] - h.y[a] || a - b); this.home = this.slept = n; this.left = this.inBox = this.awake = 0; this.first = 0; }
    /** Ein Bild (1/60 s). c: valve offen?, run Bandtempo 0…1, jam Knäuel steckt?, plug {x, y, r} oder null, om Drehung der Trommel. */
    step(c) {
      if (this.frame % 20 === 0) this.sort(); if (this.frame % 30 === 0) this.measure(); if (this.frame % LOOK === 0) this.flaps();
      for (let s = 0; s < SUB; s++) this.sub(c, s); this.rest(); this.frame++;
    }
    rest() {
      const { x, y, qx, qy, still, st, n, id, seq } = this, deep = this.level + DEEP, a = this.awake, { zone, pid } = this.f;
      let left = 0, box = 0;
      for (let i = 0; i < a; i++) {
        const dx = x[i] - qx[i], dy = y[i] - qy[i]; if (x[i] < 540) { if (y[i] < 690) left++; else if (y[i] < 962) box++; }
        if (!(st[i] & HOME)) { if (x[i] > 1150 && y[i] > 130) { const z = zone[(y[i] | 0) * 1920 + (x[i] | 0)], f = z && pid[z] === ID.sp5 ? 5 : this.spoutOf(x[i]); if (y[i] > E.spY[f] + 4) { st[i] |= HOME; this.home++; this.spout[f]++; if (this.first < 0) this.first = this.frame; } } qx[i] = x[i]; qy[i] = y[i]; continue; }
        if (dx * dx + dy * dy < EPS) { if (still[i] < 250) still[i]++; } else { still[i] = 0; qx[i] = x[i]; qy[i] = y[i]; }
        if (still[i] >= STILL && y[i] > deep && !(st[i] & SLEEP)) { st[i] |= SLEEP; this.vx[i] = 0; this.vy[i] = 0; const q = id[i]; seq[q] = ++this.slept; this.bed.push(q); this.bx[q] = x[i]; this.by[q] = y[i]; }
      }
      this.left = left; this.inBox = box;
    }
    /** Klappen stellen: zählt je Einfüllstelle, was unter ihr liegt, in ihr fällt und noch im Rohr zu ihr unterwegs ist. */
    flaps() {
      const { x, y, st, n, open } = this, cap = room(), got = new Int32Array(SP), belt = new Int32Array(SP + 1), { zone, pid } = this.f, top = E.TOP + E.W / 2 + 2;
      for (let i = 0; i < n; i++) {
        const X = x[i], Y = y[i]; if (X < 1096) continue; if (Y < top) { let k = 0; while (k < 5 && X > E.spX[k] + 10) k++; belt[k]++; continue; }   // belt[k]: im waagrechten Rohr kurz vor Stelle k
        const z = zone[(Y | 0) * 1920 + (X | 0)], p = z ? pid[z] : -1; if (X > E.XR - 14 && Y < E.spY[4] + 60 || p === ID.sp5 || p === ID.belt2) { got[5]++; continue; }
        for (let k = 0; k < SP; k++) if (X > E.spX[k] - ROOM[k][1] && X < E.spX[k] + ROOM[k][1] && Y < E.spY[k] + ROOM[k][0] && (Y >= E.spY[k] || (k < 5 && X > E.spX[k] - 9 && X < E.spX[k] + 9))) { got[k]++; break; }
      }
      const way = (a, b) => { let s = 0; for (let k = a + 1; k <= b; k++) s += belt[k]; return s; }, free = (k) => cap[k] - got[k] - (k > this.gate && (open[k] || k === 5) ? way(this.gate, k) : 0);
      this.room = cap.map((v, k) => free(k));
      let most = 0; for (let k = 0; k < SP; k++) most = Math.max(most, free(k) / cap[k]);   // wer deutlich voller ist als die anderen, wartet
      const next = () => { for (let turn = 0; turn < 2; turn++) { for (let k = this.gate + this.way; k >= 0 && k < SP; k += this.way) if (free(k) > (k === 5 ? 40 : 60) && (k === 5 || free(k) / cap[k] > most - 0.2)) return k; this.way = -this.way; } let b = this.gate; for (let k = 0; k < SP; k++) if (free(k) > free(b) + 12) b = k; return b; };
      // Schluss: Sobald der Rest genau in die Spitzen passt, werden sie von links nach rechts gefüllt. So kommt nichts mehr hinterher.
      const all = this.room.reduce((p, q) => p + q, 0), rest = n - this.home; const end = !this.last && rest <= all; if (end && (this.gate === 0 || free(this.gate) > way(0, this.gate) + 30)) { this.last = 1; this.gate = 0; open[0] = 1; this.since = 0; }
      if (this.last) { let sum = 0, gap = 0; for (let k = this.gate; k < SP; k++) { sum += free(k); gap += GAP[k]; } if (this.gate < SP - 1 && free(this.gate) < 10 + Math.max(0, sum - rest) * GAP[this.gate] / gap) { this.gate++; open[this.gate] = 1; } }
      else if (end) { if (this.gate < 4 && free(4) > free(this.gate)) { this.gate = 4; open[4] = 1; } }   // unter dieser Klappe ist kein Platz mehr für den Nachlauf: erst weiter nach rechts
      else { const turn = this.way, to = next(), late = to < this.gate ? way(to, this.gate) : 0; if (to !== this.gate && (this.since >= DWELL || free(this.gate) < 14 + late)) { this.gate = to; open[to] = 1; this.since = 0; } else this.way = turn; this.since += LOOK; }   // late: kommt beim Umschalten zurück noch hinterher
      for (let k = 0; k < SP; k++) if (k !== this.gate) open[k] = open[k] && k > this.gate && way(this.gate, k) > 0 ? 1 : 0;
    }
    spoutOf(x) { let b = 0, d = 1e9; for (let k = 0; k < 5; k++) { const e = Math.abs(x - E.spX[k]); if (e < d) { d = e; b = k; } } return b; }
    sub(c, s) {
      const { x, y, vx, vy, px, py, st, hit, still, cell, start, list, n, awake: A } = this, { F, zone, tx, ty, pid } = this.f, V = this.V || (this.V = new Float64Array(tx.length)), G = GW, h1 = 1 / DT;
      if (s === 0) for (let q = 1; q < V.length; q++) { const p = pid[q], pipe = E.PIPES[E.NAMES[p]]; V[q] = pipe.v * (p === ID.belt1 && c.jam && q < this.plugAt() ? 0 : p === ID.neck ? 1 : c.run); }
      // Bewegen
      for (let i = 0; i < A; i++) {
        if (st[i] & SLEEP) continue; const z = st[i] & LAYER ? 0 : zone[(y[i] | 0) * 1920 + (x[i] | 0)], v = z ? V[z] : 0;
        if (z && E_belt[pid[z]]) { vx[i] += (tx[z] * v - vx[i]) * KB; vy[i] += (ty[z] * v - vy[i]) * KB; if (x[i] > 1120 && x[i] < E.XR - 40 && y[i] < 110) vy[i] += E.LEAN * DT; } else vy[i] += (hit[i] && y[i] > 130 ? (x[i] > 1150 || x[i] < 540 ? LIE : 210) : FALL) * DT;
        if (hit[i]) hit[i]--; let a = vx[i] * DRAG, b = vy[i] * DRAG; const w = a * a + b * b; if (w > VMAX * VMAX) { const q = VMAX / sqrt(w); a *= q; b *= q; }
        px[i] = x[i]; py[i] = y[i]; x[i] += a * DT; y[i] += b * DT;
      }
      // Raster
      start.fill(0); for (let i = 0; i < n; i++) { const q = ((y[i] / CS) | 0) * CW + ((x[i] / CS) | 0); cell[i] = q; start[q + 1]++; } for (let q = 1; q < start.length; q++) start[q] += start[q - 1]; for (let i = n - 1; i >= 0; i--) list[--start[cell[i] + 1]] = i;
      // Paare: jede wache Murmel gegen alle Nachbarn mit höherem Platz (Schlafende stehen am Ende und geben nicht nach)
      for (let i = 0; i < A; i++) {
        const si = st[i], c0 = cell[i], sl = si & SLEEP;
        for (let r = -1; r < 2; r++) { const q = c0 + r * CW, e = start[q + 3]; for (let k = start[q]; k < e; k++) {
          const j = list[k]; if (j <= i) continue; const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2) continue; const sj = st[j]; if ((si ^ sj) & LAYER || (sl && sj & SLEEP)) continue;
          if (d2 < 1e-6) { x[i] -= 0.3; if (!(sj & SLEEP)) x[j] += 0.3; continue; }
          const d = sqrt(d2), o = (D1 - d) / d; hit[i] = hit[j] = 24; if (D1 - d > 0.55) still[i] = still[j] = 0; if (sj & SLEEP) { x[i] -= dx * o; y[i] -= dy * o; } else if (sl) { x[j] += dx * o; y[j] += dy * o; } else { const p = o * 0.5; x[i] -= dx * p; y[i] -= dy * p; x[j] += dx * p; y[j] += dy * p; }
        } }
      }
      // Wände, Rührwerk, Ventil, Knäuel, Wechsel der Ebene
      const t = (this.turn += DRUM.om * c.run * DT), arm = []; for (let k = 0; k < DRUM.arms; k++) arm.push(cos(t + k * TAU / DRUM.arms), sin(t + k * TAU / DRUM.arms));
      const open = this.open, lid = E.TOP + E.W / 2 - R, plug = c.plug, rr = plug ? plug.r + R : 0, y0 = 690 - R, xl = DROP.x - DROP.w / 2 + R, xr = DROP.x + DROP.w / 2 - R, hub = DRUM.hub + R;
      for (let i = 0; i < A; i++) {
        if (st[i] & SLEEP) continue; let X = x[i], Y = y[i];
        if (st[i] & LAYER) {   // Fallrohr hinter der Spirale
          if (X < xl) X = xl; else if (X > xr) X = xr;
          if (Y > DROP.y1) { x[i] = X; y[i] = Y; if (this.free(i, X, Y, 0)) st[i] &= ~LAYER; else Y = DROP.y1; }
        } else {
          const ex = X - DRUM.x, ey = Y - DRUM.y, dd = ex * ex + ey * ey;
          if (dd < DRUM.r * DRUM.r) { for (let k = 0; k < arm.length; k += 2) { let u = ex * arm[k] + ey * arm[k + 1]; u = u < 0 ? 0 : u > DRUM.len ? DRUM.len : u; const ax = ex - arm[k] * u, ay = ey - arm[k + 1] * u, q = ax * ax + ay * ay; if (q < 50.41 && q > 1e-9) { const p = (7.1 - sqrt(q)) / sqrt(q); X += ax * p; Y += ay * p; hit[i] = 24; } } if (dd < hub * hub && dd > 1e-9) { const p = (hub - sqrt(dd)) / sqrt(dd); X += ex * p; Y += ey * p; } }
          if (Y < lid + 3 && X > 1150) for (let k = 0; k < 5; k++) if (X > E.spX[k] - 10 && X < E.spX[k] + 12) { if (!open[k]) { if (Y > lid && X < E.spX[k] + 10) { Y = lid; const go = px[i] + 60 * c.run * DT; if (X < go) X = go; } } else if (X > E.spX[k] + 9.6 - R && px[i] <= E.spX[k] + 9.6) { X = E.spX[k] + 9.6 - R; hit[i] = 24; } break; }   // Klappe zu: Boden, der mitläuft; Klappe auf: Loch, und sie sperrt das Rohr dahinter
          if (!c.valve && X < 540 && Y > y0 && Y < 720) Y = y0;
          if (plug) { const ax = X - plug.x, ay = Y - plug.y, q = ax * ax + ay * ay; if (q < rr * rr && q > 1e-9) { const p = (rr - sqrt(q)) / sqrt(q); X += ax * p; Y += ay * p; hit[i] = 24; } }
          if (F[((Y * 2) | 0) * G + ((X * 2) | 0)] <= R + 1) for (let q = 0; q < 2; q++) {
            let gx = X * 2 - 0.5, gy = Y * 2 - 0.5; gx = gx < 2 ? 2 : gx > GW - 4 ? GW - 4 : gx; gy = gy < 2 ? 2 : gy > GH - 4 ? GH - 4 : gy; const ix = gx | 0, iy = gy | 0, o = iy * G + ix, u = gx - ix, w = gy - iy, d = (F[o] * (1 - u) + F[o + 1] * u) * (1 - w) + (F[o + G] * (1 - u) + F[o + G + 1] * u) * w; if (d >= R) break;
            const nx = F[o + 3] - F[o - 2] + F[o + G + 3] - F[o + G - 2], ny = F[o + 2 * G] - F[o - G] + F[o + 2 * G + 1] - F[o - G + 1], l = sqrt(nx * nx + ny * ny); if (l < 1e-6) break; X += nx / l * (R - d); Y += ny / l * (R - d); hit[i] = 24;
          }
          if (F[((Y * 2) | 0) * G + ((X * 2) | 0)] < 0.6) { X = px[i]; Y = py[i]; }   // zwischen Knäuel und Glas eingeklemmt: stehen bleiben statt durch die Wand
          const z = zone[(Y | 0) * 1920 + (X | 0)]; if (z && E_belt[pid[z]]) { const q = (X - px[i]) * tx[z] + (Y - py[i]) * ty[z], m = V[z] * 1.15 * DT; if (q > m) { X -= tx[z] * (q - m); Y -= ty[z] * (q - m); } }
          const ax = X - DROP.x, ay = Y - DROP.y0; if (ax * ax + ay * ay < 90) { x[i] = X; y[i] = Y; if (this.free(i, X, Y, LAYER)) { st[i] |= LAYER; hit[i] = 0; } }
        }
        let a = (X - px[i]) * h1, b = (Y - py[i]) * h1; if (hit[i]) { a *= 0.996; b *= 0.996; } vx[i] = a; vy[i] = b; x[i] = X; y[i] = Y;
      }
    }
    /** Ist an dieser Stelle auf der anderen Ebene Platz? */
    free(i, X, Y, layer) { const { start, list, cell, x, y, st } = this, c = cell[i]; for (let r = -1; r < 2; r++) for (let k = start[c + r * CW]; k < start[c + r * CW + 3]; k++) { const j = list[k]; if (j !== i && (st[j] & LAYER) === layer) { const dx = x[j] - X, dy = y[j] - Y; if (dx * dx + dy * dy < D2 * 0.94) return false; } } return true; }
    /** Nummer des Rohrpunkts, an dem das Knäuel steckt. */
    plugAt() { if (this.pq) return this.pq; const L = E.PIPES.belt1.L; let k = 0; while (!(L[k][0] > 570 && L[k][1] <= E.PLUG.y)) k++; this.pq = 1 + E.PIPES.neck.L.length + k; return this.pq; }
    overlap() { const { x, y, st, n } = this; let w = 0, wx = 0, wy = 0, big = 0; const g = new Map(); for (let i = 0; i < n; i++) { const c = ((y[i] / CS) | 0) * CW + ((x[i] / CS) | 0); for (let r = -1; r < 2; r++) for (let q = -1; q < 2; q++) for (const j of g.get(c + r * CW + q) || []) if (!((st[i] ^ st[j]) & LAYER)) { const o = D1 - Math.hypot(x[i] - x[j], y[i] - y[j]); if (o > 1) big++; if (o > w) { w = o; wx = x[i]; wy = y[i]; } } if (!g.has(c)) g.set(c, []); g.get(c).push(i); } return { w, x: wx, y: wy, big }; }
    hash() { let h = 2166136261; const { x, y, id, n } = this; for (let i = 0; i < n; i++) { h = Math.imul(h ^ id[i], 16777619); h = Math.imul(h ^ Math.round(x[i] * 4096), 16777619); h = Math.imul(h ^ Math.round(y[i] * 4096), 16777619); } return h >>> 0; }
  }
  const E_belt = E.NAMES.map((n) => !n.startsWith('sp'));
  Object.assign(E, { Machine, R, LAYER, HOME, SLEEP, room });
})(typeof window !== 'undefined' ? window : globalThis);
