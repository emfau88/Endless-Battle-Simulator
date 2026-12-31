/* Don't Push It, CHONK! · Regeln und Ablauf (R65), Short im Hochformat.
 *
 * CHONK schiebt nacheinander 1, 50, 500 und 5.000 Murmeln über die Tischkante, PIP fängt unten mit Tasse, Eimer, Wanne und wieder
 * der Tasse. Wann CHONK schiebt, steht im Drehbuch (A); wie viele Murmeln PIP fängt, zählt die Physik (toomany/solver.js, unverändert).
 * Am Ende trägt die Murmelflut beide hinauf, PIP zieht an der Spülung, und die letzte Murmel liegt wieder da wie im ersten Bild.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, D = (EBS.DontPush = EBS.DontPush || {}), { DT } = EBS, { fnv1a, hashSeed } = EBS.util, { sin, cos } = EBS.KnockoutMath;
  const TY = 880, EX = 520, FLOOR = 1540, CR = 95, CX0 = 115, PR = 52, RAD = Math.PI / 180, CHAIN = { x: 880, y: 625 };
  /** Drehbuch in Sekunden: ab 2 je Aufgabe Beginn, danach die Momente darin. */
  const A = {
    PUSH1: 0.45, EDGE1: 1.6, DONE1: 2.75,
    IN2: 3.0, PUSH2: 4.0, NO2: 4.65, GO2: 5.75, EDGE2: 6.2, LET2: 7.4, DONE2: 7.9,
    IN3: 8.3, PUSH3: 9.4, EDGE3: 10.4, POKE3: 11.85, LET3: 13.1, DONE3: 13.8,
    IN4: 14.3, LAND4: 15.3, PUSH4: 15.65, TIRED4: 16.65, TAP4: 17.8, TIP4: 17.9, BURST: 18.75, OOPS: 20.2, DONE4: 21.0,
    GRAB: 21.3, FLUSH: 21.75, SWEEP: 22.5, IN1: 23.2, BACK1: 23.7, END: 24.0,
  };
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  /** Weiche Kurve durch Stützpunkte [Zeit, Wert, …]. */
  const key = (t, P) => { if (t <= P[0]) return P[1]; for (let i = 2; i < P.length; i += 2) if (t < P[i]) return P[i - 1] + (P[i + 1] - P[i - 1]) * smooth((t - P[i - 2]) / (P[i] - P[i - 2])); return P[P.length - 1]; };
  /** Murmeln je Aufgabe, Radius; Gefäß: Murmel selbst, Glas, Kugelglas, Säule. */
  const JOBS = [{ n: 1, r: 18 }, { n: 50, r: 10, hw: 64, h: 196 }, { n: 500, r: 6.5, R: 172 }, { n: 5000, r: 7, hw: 240, h: 1900 }];
  /** Womit PIP fängt: halbe Breite, Höhe; x: Standplatz. */
  const CATCH = [{ id: 'cup', hw: 40, h: 58, x: 668 }, { id: 'bucket', hw: 86, h: 132, x: 786 }, { id: 'tub', hw: 192, h: 158, x: 742 }, { id: 'cup', hw: 40, h: 58, x: 700 }];
  const HEAD = PR + 13;   // Boden des Gefäßes über PIPs Mitte

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(256); this.eventSeq = 0; this.phase = 'run';
      const rng = (this.rng = new EBS.RNG(hashSeed(seed, 'dontpush'))), w = (this.w = new EBS.TooMany.World({ sub: 8, grav: 1500, fric: 0.08, bounce: 0.24, x0: -420, x1: 1500, y0: -2600, y1: 2150, maxV: 1900, reach: 24 }));
      this.wall = [w.seg(-40, -2600, -40, 2300, 40, { bounce: 0.1 }), w.seg(1120, -2600, 1120, 2300, 40, { bounce: 0.1 })];
      this.floor = w.seg(-60, FLOOR + 30, 1140, FLOOR + 30, 30, { bounce: 0.2 }); this.table = [w.seg(54, TY + 18, 104, TY + 18, 18, { bounce: 0.15 }), w.seg(104, TY + 18, EX - 18, TY + 18, 18, { bounce: 0.15 })];
      this.caught = [0, 0, 0, 0]; this.held = null; this.count = 0; this.level = FLOOR;
      this.color = Math.floor(rng.next() * 8); this.first = w.marble(352, TY - 18, 18, this.color, 0, 0, 1);
      this.chonk = { x: CX0, y: TY - CR, vy: 0, lift: 0 }; this.cat = w.body(CX0, TY - CR, 0, [{ ax: 0, ay: 0, bx: 0, by: 0, rad: CR, bounce: 0.05 }]);
      this.pip = { x: CATCH[0].x, y: FLOOR - PR, vy: 0, lift: 0, k: 0, on: 1 }; this.paw = w.body(330, TY - 18, 0, [{ ax: -80, ay: 0, bx: -15, by: 0, rad: 15, bounce: 0.01 }]);
      this.net = CATCH.map((c, i) => { const b = w.body(c.x, FLOOR - PR, 0, [{ ax: 0, ay: 0, bx: 0, by: 0, rad: PR }, { ax: -c.hw, ay: -HEAD, bx: c.hw, by: -HEAD, rad: 6, bounce: 0.05 }, { ax: -c.hw, ay: -HEAD, bx: -c.hw, by: -HEAD - c.h, rad: 6, bounce: 0.05 }, { ax: c.hw, ay: -HEAD, bx: c.hw, by: -HEAD - c.h, rad: 6, bounce: 0.05 }]); b.off = i !== 0; return b; });
      this.jar = null; this.bowl = null; this.tank = null; this.item = { k: 0, x: 352, y: TY - 18, a: 0 }; this.load = null;   // load: Murmeln, die noch fest im Gefäß liegen
      this.cats(0);
    }
    emit(type, x = 540, v = 1, c = 0) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y: 960, v, c }; this.eventSeq++; }
    /** Genau einmal, wenn die Zeit a überschreitet. */
    on(a) { return this.t >= a - 1e-9 && this.t - DT < a - 1e-9; }
    within(k, b, i) { const { w } = this, c = CATCH[k], dx = w.x[i] - b.x, dy = w.y[i] - b.y; return dx > -c.hw && dx < c.hw && dy < -HEAD && dy > -HEAD - c.h - 26; }
    /** Zählt, was im Gefäß liegt. */
    tally(k) { const b = this.net[k], { w } = this; let n = 0; for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.tag[i] === k + 1 && this.within(k, b, i)) n++; return n; }
    /** Der Fang gehört ab jetzt fest zum Gefäß und geht mit PIP aus dem Bild. */
    hold(k, keep = false) { const { w } = this, b = this.net[k], list = []; for (let i = 0; i < w.x.length; i++) if (w.on[i] && this.within(k, b, i)) { list.push([w.x[i] - b.x, w.y[i] - b.y, w.r[i], w.c[i], w.a[i]]); w.on[i] = 0; } this.held = { k, list }; if (!keep) b.off = true; }
    /** Füllt ein Gefäß in dichten Reihen; at(x, y) sagt, ob dort Platz ist. */
    fill(k, x0, x1, y1, at) { const { n, r } = JOBS[k], out = [], dx = 2 * r + 0.35, dy = 1.74 * r + 0.3; for (let row = 0; out.length < n && row < 400; row++) for (let x = x0 + (row & 1 ? dx / 2 : 0); x <= x1 && out.length < n; x += dx) { const y = y1 - row * dy; if (at(x, y)) out.push([x + 0.3 * (this.rng.next() - 0.5), y, Math.floor(this.rng.next() * 24)]); } return out; }
    /** Das Gefäß steht: Ab jetzt rechnet die Physik jede Murmel darin. */
    pourIn(k) { for (const [x, y, c] of this.load) this.w.marble(this.item.x + x, this.item.y + y, JOBS[k].r, c, 0, 0, k + 1); this.load = null; }
    stepOnce() {
      if (this.phase === 'end') return; const { w } = this; this.step++; this.t = this.step * DT; const t = this.t;
      this.props(t); this.cats(t); w.step(DT); this.after(t); if (t >= A.END - 1e-9) this.phase = 'end';
    }
    /** Glas, Kugelglas und Säule: kommen am Haken, rutschen, kippen. */
    props(t) {
      const { w, item } = this;
      if (this.on(A.PUSH1)) this.emit('push', 352, 0.8); if (this.on(A.EDGE1 + 0.12)) this.emit('drop', EX, 1);
      if (t < A.IN2) return;
      if (t < A.IN3) {
        const { hw, h } = JOBS[1]; item.k = 1; if (!this.jar) { this.jar = w.body(330, TY - 1100, 0, [{ ax: -hw, ay: -6, bx: hw, by: -6, rad: 6, bounce: 0.02 }, { ax: -hw, ay: -6, bx: -hw, by: -h, rad: 6, bounce: 0.02 }, { ax: hw, ay: -6, bx: hw, by: -h, rad: 6, bounce: 0.02 }]); this.load = this.fill(1, -hw + 17, hw - 17, -23, () => true); }
        const b = this.jar, x = key(t, [A.PUSH2, 330, A.NO2, 402, A.GO2, 402, A.EDGE2, EX + 3]), y = TY - 1100 * (1 - smooth((t - A.IN2) / 0.78)); let a = 0;
        if (t > A.EDGE2) { const q = t - A.EDGE2; a = RAD * 132 * smooth(q / 1.05); }
        if (t < A.LET2) { const d = x - EX; b.gx = a ? EX + d * cos(a) : x; b.gy = a ? TY + d * sin(a) : y; b.ga = a; } else { const q = t - A.LET2; b.off = true; b.gx = EX + 60 * q + 330 * q; b.gy = TY + 40 * q - 260 * q + 900 * q * q; b.ga = RAD * (132 + 300 * q); }
        Object.assign(item, { x: b.gx, y: b.gy, a: b.ga }); if (this.on(A.IN2 + 0.8)) this.pourIn(1);
        if (this.on(A.IN2 + 0.7)) this.emit('set', 330, 0.6); if (this.on(A.PUSH2)) this.emit('push', 330, 0.9); if (this.on(A.NO2)) this.emit('no', 700, 0.9); if (this.on(A.GO2)) this.emit('push', 420, 1); if (this.on(A.EDGE2 + 0.6)) this.emit('pour2', 640, 1); return;
      }
      if (t < A.IN4) {
        const R = JOBS[2].R, G = R + 7; item.k = 2; if (!this.bowl) { if (this.jar) this.jar.off = true; const S = [], a0 = 36 * RAD, n = 18; for (let i = 0; i < n; i++) { const p = a0 + (2 * Math.PI - 2 * a0) * i / n, q = a0 + (2 * Math.PI - 2 * a0) * (i + 1) / n; S.push({ ax: R * sin(p), ay: -R * cos(p), bx: R * sin(q), by: -R * cos(q), rad: 7, bounce: 0.02 }); } this.bowl = w.body(388, TY - G - 1250, 0, S); this.load = this.fill(2, -R, R, R - 15, (x, y) => x * x + y * y < (R - 14.5) * (R - 14.5) && y > -R * 0.92); }
        const b = this.bowl, x = key(t, [A.PUSH3, 388, A.EDGE3, EX - 2]), y = TY - G - 1250 * (1 - smooth((t - A.IN3) / 0.85)); let th = 0, al = 0;
        if (t > A.EDGE3) { const q = t - A.EDGE3; th = al = q < A.POKE3 - A.EDGE3 ? RAD * 9 * sin(q * 2 * Math.PI / 0.72) * smooth(q / 0.25) * (1 - 0.35 * q) : 0; if (t > A.POKE3) { const f = clamp((t - A.POKE3) / 0.8), g = f * f * (1.6 - 0.6 * f); th = RAD * 116 * g; al = RAD * 168 * g; } }
        if (t < A.LET3) { b.gx = t > A.EDGE3 ? EX - 2 + G * sin(th) : x; b.gy = t > A.EDGE3 ? TY - G * cos(th) : y; b.ga = al; } else { const q = t - A.LET3; b.off = true; b.gx = EX - 2 + G * sin(116 * RAD) + 760 * q; b.gy = TY - G * cos(116 * RAD) - 420 * q + 900 * q * q; b.ga = RAD * (168 + 260 * q); }
        Object.assign(item, { x: b.gx, y: b.gy, a: b.ga }); if (this.on(A.IN3 + 0.87)) this.pourIn(2);
        if (this.on(A.IN3 + 0.78)) this.emit('set', 388, 0.85); if (this.on(A.PUSH3)) this.emit('push', 330, 1); if (this.on(A.EDGE3 + 0.1)) this.emit('creak', 520, 0.8); if (this.on(A.EDGE3 + 0.82)) this.emit('creak', 520, 1); if (this.on(A.EDGE3 + 0.45)) this.emit('no', 740, 1); if (this.on(A.POKE3)) this.emit('tap', 420, 1); if (this.on(A.POKE3 + 0.55)) this.emit('pour3', 720, 1); return;
      }
      if (t < A.BURST) {
        const { hw, h } = JOBS[3]; item.k = 3; if (!this.tank) { this.bowl.off = true; this.tank = { list: this.fill(3, -hw + 15, hw - 15, -20, () => true) }; for (const m of this.tank.list) m[2] = (((-m[1] + 26 * (this.rng.next() - 0.5)) / 215 | 0) * 3 + 3 & 7) + 8 * (m[2] % 3); }
        const x = key(t, [A.PUSH4, 455, A.PUSH4 + 0.35, 466, A.PUSH4 + 0.6, 469, A.TIRED4 - 0.1, 484]), q = clamp((t - A.TIP4) / (A.BURST - A.TIP4)), a = RAD * 9 * q * q, d = x - EX, y = TY - 2300 * (1 - smooth((t - A.IN4) / (A.LAND4 - A.IN4)));
        Object.assign(item, { x: a ? EX + d * cos(a) : x, y: a ? TY + d * sin(a) : y, a });
        if (this.on(A.LAND4 - 0.06)) this.emit('thud', 455, 1); if (this.on(A.PUSH4)) this.emit('heave', 200, 0.8); if (this.on(A.PUSH4 + 0.55)) this.emit('heave', 200, 1); if (this.on(A.TIRED4 + 0.15)) this.emit('phew', 700, 1); if (this.on(A.TAP4)) this.emit('tap', 230, 1); if (this.on(A.TIP4 + 0.12)) this.emit('tilt', 520, 1); return;
      }
      if (this.on(A.BURST)) {   // die Säule platzt: jede Murmel übernimmt ihre Lage und Drehung
        const { x, y, a } = item, c = cos(a), s = sin(a), om = 2 * 9 * RAD / (A.BURST - A.TIP4); for (const [lx, ly, col] of this.tank.list) { const rx = lx * c - ly * s, ry = lx * s + ly * c, px = x + rx, py = y + ry; w.marble(px, py, 7, col, -om * (py - TY) * 0.55, om * (px - EX) * 0.55, 4); } this.emit('burst', 540, 1); item.k = 4;
      }
      if (this.on(A.BURST + 0.35)) this.emit('flood', 540, 1); if (this.on(A.BURST + 1.5)) this.emit('flood2', 540, 1); if (this.on(A.OOPS)) this.emit('oops', 200, 1);
      if (this.on(A.FLUSH)) { w.grav = 3300; w.maxV = 2700; this.floor.off = true; this.table[0].off = true; this.emit('flush', 860, 1); this.emit('chain', 870, 1); }
      if (this.on(A.SWEEP)) this.emit('sweep', 300, 1);
      if (t > A.FLUSH + 0.35 && t < A.BACK1) for (let i = 0; i < w.x.length; i++) if (w.on[i] && (w.x[i] < 60 || w.x[i] > 1020 || t > A.SWEEP + 0.5)) { w.vy[i] = Math.max(w.vy[i], w.x[i] < EX && w.y[i] < TY && t < A.SWEEP + 0.5 ? w.vy[i] : 1100); w.vx[i] += w.x[i] < 60 ? 40 : w.x[i] > 1020 ? -40 : 0; }
      if (t >= A.IN1) { item.k = 0; item.a = 0; item.x = 352; item.y = TY - 18 - 1000 * (1 - smooth((t - A.IN1) / (A.BACK1 - A.IN1))); if (this.on(A.BACK1)) { this.first = w.marble(352, TY - 18, 18, this.color, 0, 0, 1); w.grav = 1500; this.emit('set', 352, 0.5); } }
    }
    /** CHONK, Pfote, PIP mit Gefäß. */
    cats(t) {
      const { w, chonk, pip } = this, flood = t >= A.BURST;
      this.pawX = key(t, [A.PUSH1, 332, A.EDGE1, 508, A.EDGE1 + 0.35, 508, A.IN2 - 0.2, 210, A.PUSH2 - 0.35, 210, A.PUSH2, 258, A.NO2, 330, A.NO2 + 0.4, 300, A.GO2 - 0.15, 330, A.EDGE2, 452, A.EDGE2 + 0.2, 456, A.IN3, 210, A.PUSH3 - 0.35, 200, A.PUSH3, 222, A.EDGE3, 352, A.EDGE3 + 0.35, 262, A.POKE3 - 0.2, 262, A.POKE3, 372, A.POKE3 + 0.3, 330, A.IN4 - 0.4, 200, A.PUSH4 - 0.3, 190, A.PUSH4, 214, A.PUSH4 + 0.35, 226, A.PUSH4 + 0.6, 229, A.TIRED4 - 0.1, 244, A.TIRED4 + 0.15, 170, A.TAP4 - 0.3, 170, A.TAP4, 246, A.TAP4 + 0.25, 170, A.BACK1 - 0.1, 170, A.END, 332]);
      const lean = Math.max(CX0, this.pawX - 205), p = this.paw; p.gx = this.pawX; p.gy = TY - 18; p.off = t > A.EDGE1 + 0.3 && t < A.END;
      // Auftrieb: oben auf den Murmeln bleiben
      let cx = lean, px = CATCH[pip.k].x;
      if (flood) {
        const out = smooth((t - A.BURST - 0.5) / 1.6) * (1 - smooth((t - A.FLUSH - 0.1) / 0.7)); cx = CX0 + 150 * out + 12 * sin(3.1 * t) * out; cx = Math.max(cx, key(t, [A.SWEEP, CX0, A.SWEEP + 0.42, 446, A.SWEEP + 0.95, CX0])); if (t > A.BACK1) cx = Math.max(CX0, lean);
        this.float(chonk, cx, CR, TY - CR, t); px = key(t, [A.BURST + 0.6, CATCH[3].x, A.GRAB, 806, A.FLUSH, 822, A.FLUSH + 1.1, 822, A.IN1 + 0.3, CATCH[0].x]);
        const hang = smooth((t - A.GRAB) / (A.FLUSH - A.GRAB)) * (1 - smooth((t - A.FLUSH - 0.95) / 0.42)), base = FLOOR - PR; this.float(pip, px, PR, base, t); this.hang = hang; pip.shown = pip.y + (CHAIN.y + 104 + 26 * smooth((t - A.FLUSH) / 0.15) * (1 - smooth((t - A.FLUSH - 0.2) / 0.3)) - pip.y) * hang;
      } else { chonk.y = TY - CR; pip.y = FLOOR - PR; pip.shown = pip.y; this.hang = 0; }
      chonk.x = cx; this.cat.gx = cx; this.cat.gy = chonk.y;
      // PIP bringt den Fang weg und kommt mit dem nächsten Gefäß
      for (const [k, t0] of [[0, A.IN2], [1, A.IN3], [2, A.IN4]]) {
        if (this.on(t0)) this.hold(k); if (t < t0 || t > t0 + 1.05) continue; const q = t - t0, away = 1080 + CATCH[2].hw + 40;
        if (q < 0.5) px = CATCH[k].x + (away - CATCH[k].x) * smooth(q / 0.5) * smooth(q / 0.5); else { if (pip.k !== k + 1) { pip.k = k + 1; this.held = null; } px = away + (CATCH[k + 1].x - away) * (1 - (1 - (q - 0.5) / 0.55) ** 2); if (q > 0.55 && this.net[k + 1].off && q > 1.0) this.net[k + 1].off = false; }
      }
      if (this.on(A.DONE4)) { this.score(3); this.hold(3, true); } if (this.on(A.SWEEP + 0.3)) { this.held = null; this.net[3].off = true; }
      pip.x = px; const sag = this.caughtNow ? Math.min(12, 0.04 * this.caughtNow) : 0; pip.sag = sag; for (const b of this.net) { b.gx = px; b.gy = pip.y + sag; if (b.off) { b.x = px; b.y = b.gy; } }
      if (this.on(A.DONE1)) this.score(0); if (this.on(A.DONE2)) this.score(1); if (this.on(A.DONE3)) this.score(2);
    }
    score(k) { this.caught[k] = this.tally(k); this.emit('score', this.pip.x, 1, k); }
    /** Höhe der Murmeln links und rechts neben einer Figur: von base aufwärts, solange die Schichten dicht liegen. */
    surface(x, r, base) {
      const { w } = this, B = 30, N = 48, top = (s) => { const a = x + s * (r + 34), x0 = Math.max(0, a - 30), x1 = Math.min(1080, a + 30), n = new Float64Array(N); if (x1 - x0 < 30) return null; for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.x[i] > x0 && w.x[i] < x1) { const k = Math.floor((base - w.y[i]) / B); if (k >= 0 && k < N) n[k] += w.r[i] * w.r[i] * 3.14159; } let k = 0; while (k < N && (n[k] > 0.42 * B * (x1 - x0) || (k + 1 < N && n[k + 1] > 0.55 * B * (x1 - x0)))) k++; return base - k * B; };
      const a = top(-1), b = top(1); return a === null ? b : b === null ? a : (a + b) / 2;
    }
    /** Lässt eine Figur auf den Murmeln schwimmen, die um sie herum liegen. */
    float(o, x, r, base, t) {
      const lvl = t < A.FLUSH + 0.12 ? this.surface(x, r, base + r) : base + r; o.lvl = o.lvl === undefined ? base + r : o.lvl + (lvl - o.lvl) * 0.09; const goal = Math.min(base, o.lvl - 0.2 * r);
      if (t > A.FLUSH + 0.12) { o.vy = Math.min(1500, o.vy + 2300 * DT); o.y = Math.min(base, o.y + o.vy * DT); } else { o.vy += ((goal - o.y) * 60 - o.vy * 15) * DT; o.vy = clamp(o.vy, -620, 900); o.y = Math.min(base, o.y + o.vy * DT); } if (o.y >= base) { o.y = base; o.vy = 0; }
    }
    after(t) {
      const { w } = this; if (this.step % 3 === 0) { const k = this.pip.k; this.caughtNow = t < A.BURST && !this.net[k].off ? this.tally(k) : 0; if (!k && this.caughtNow && !this.landed && t < A.IN2) { this.landed = 1; this.emit('land', this.pip.x, 1); } }
      if (w.hits.length && this.step % 5 === 0) { let q = 0, x = 540; for (let i = 0; i < w.hits.length; i += 2) if (w.hits[i + 1] > q) { q = w.hits[i + 1]; x = w.x[w.hits[i]]; } this.emit('hit', x, Math.min(1, q / 900)); }
    }
    snapshot() { return { t: this.t, step: this.step, job: Math.min(3, this.pip.k), marbles: JOBS[Math.min(3, this.pip.k)].n, caught: this.caught.slice(), inNet: this.caughtNow || 0, burst: this.t >= A.BURST }; }
    checkInvariants() { const e = [], { w } = this; for (let i = 0; i < w.x.length; i++) if (!Number.isFinite(w.x[i] + w.y[i] + w.vx[i] + w.vy[i])) { e.push(`Murmel ${i}: Lage ungültig`); break; } if (this.t < A.FLUSH) { let out = 0; for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.y[i] > FLOOR + 14) out++; if (out) e.push(`${out} Murmeln unter dem Boden`); } return { ok: !e.length, errors: e }; }
    stateHash() { const { w } = this; return fnv1a([this.step, this.phase, this.rng.s, this.caught.join(), this.chonk.x, this.chonk.y, this.pip.x, this.pip.y, this.item.x, this.item.y, this.item.a, w.x.join(), w.y.join(), w.vx.join(), w.vy.join(), w.on.join('')].join('|')).toString(16).padStart(8, '0'); }
    setParam(k, v) { this.cfg[k] = v; }
    destroy() {}
  }
  Object.assign(D, { Simulation, A, JOBS, CATCH, TY, EX, FLOOR, CR, CX0, PR, HEAD, CHAIN, key, smooth });
})(typeof window !== 'undefined' ? window : globalThis);
