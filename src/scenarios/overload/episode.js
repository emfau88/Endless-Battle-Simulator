/* Wake Up CHONK · Regeln und Ablauf (R63), Begleit-Short zu „How Many Is Too Many“ (R53).
 *
 * Ein Schacht mit drei Böden (Papier, Keks, Eis), darunter schläft CHONK. Murmeln fallen hinein; ein Boden gibt nach, wenn
 * mehr Murmeln auf ihm liegen, als er in diesem Lauf trägt (Belastbarkeit aus dem Seed, gezählt wird in der Physik).
 * Liegen zu viele auf CHONK, wacht er auf und pustet alles aus dem Schacht. Die letzten SINGLES Murmeln fallen einzeln.
 *
 * Schleife: Eine Runde beginnt PRE Schritte vor dem ersten Bild. Am Ende läuft dieselbe Runde noch einmal an und das Video
 * endet genau dort, wo es begonnen hat. Physik: toomany/solver.js, unverändert.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, O = (EBS.Overload = EBS.Overload || {}), { DT } = EBS, { fnv1a, hashSeed } = EBS.util, { sin } = EBS.KnockoutMath;
  const XL = 170, XR = 870, CX = 520, TOP = 470, MOUTH = 452, GROUND = 1500, RAD = 13, NODES = 16, PRE = 104, SINGLES = 5, HOLD = 60, EACH = 36;   // vor der ersten Einzelnen und je Einzelner, in Schritten
  const CAT = { x: CX, y: 1362, r: 124 };
  /** y Oberkante, cap Belastbarkeit (kleinste, Spanne), rate Murmeln je s, solange dieser Boden der unterste ganze ist. */
  const FLOORS = [{ id: 'paper', y: 690, cap: [29, 9], rate: 12.5 }, { id: 'cookie', y: 930, cap: [92, 20], rate: 26 }, { id: 'ice', y: 1170, cap: [196, 32], rate: 37 }];
  const LAST = { cap: [356, 44], rate: 54 };
  /** Zeiten nach dem Aufwachen. */
  const W = { EYES: 0.4, BLOW: 1.35, NUM: 1.7, NAP: 4.0, RESET: 4.35 };

  class Round {
    constructor(seed, emit) {
      const rng = (this.rng = new EBS.RNG(hashSeed(seed, 'overload'))), draw = ([a, b]) => a + Math.floor(rng.next() * (b + 1)); this.emit = emit; this.frame = -PRE; this.n = 0; this.count = 0; this.stage = 0; this.acc = 0.99; this.rest = 0; this.load = 0; this.over = 0; this.broke = -1; this.lone = 0; this.loneAt = -1; this.peek = -1; this.fly = [];   // fly: aus dem Schacht geflogene Murmeln, ab dann reine Wurfbahn
     
      this.caps = [...FLOORS, LAST].map((f) => draw(f.cap)); this.at = [-1, -1, -1]; this.nums = [0, 0, 0]; this.ph = 6.28 * rng.next();
      const w = (this.w = new EBS.TooMany.World({ sub: 8, linkIter: 6, grav: 1500, fric: 0.12, nd: 2.2, bounce: 0.26, x0: -500, x1: 1580, y0: -1300, y1: 2050, maxV: 2700, reach: 60 }));
      w.seg(XL - 40, TOP + 30, XL - 40, GROUND, 40); w.seg(XR + 40, TOP + 30, XR + 40, GROUND, 40); w.seg(XL - 10, GROUND + 10, XR + 10, GROUND + 10, 10, { bounce: 0.1 }); this.cat = w.seg(CAT.x, CAT.y, CAT.x, CAT.y, CAT.r, { bounce: 0.18 });
      this.id = []; for (let i = 0; i <= NODES; i++) this.id.push(w.node(XL + (XR - XL) * i / NODES, FLOORS[0].y, i === 0 || i === NODES ? 0 : 0.5)); this.L = []; for (let i = 0; i < NODES; i++) this.L.push(w.link(this.id[i], this.id[i + 1], { rad: 6, up: true, soft: 1.6e-5, bounce: 0.02 }));
      this.slab = [null, ...FLOORS.slice(1).map((f) => w.seg(XL, f.y + 16, XR, f.y + 16, 16, { bounce: 0.16 }))];
    }
    get tau() { return this.frame / 60; }
    /** Zeit seit dem Aufwachen, vorher negativ. */
    get v() { return this.broke < 0 ? -1 : (this.frame - this.broke) / 60; }
    since(k) { return this.at[k] < 0 ? -1 : (this.frame - this.at[k]) / 60; }
    /** Drei Spuren nebeneinander, damit keine Murmel in einer anderen entsteht. */
    drop() { const { rng } = this, a = this.n % 3 - 1; this.w.marble(CX + 29 * a, MOUTH, RAD, Math.floor(rng.next() * 24), 95 * a + 70 * (rng.next() - 0.5) + 60 * sin(0.9 * this.tau + this.ph), 560, 0); this.n++; }
    pour() {
      if (this.broke >= 0) return; if (this.rest > 0) { this.rest--; return; } const last = this.stage === 3, stop = this.caps[3] - SINGLES;
      if (last && this.n >= stop) { if (this.lone++ === 0) { this.rest = HOLD; this.loneAt = this.frame; return; } if (this.n < this.caps[3]) { this.drop(); this.emit('single', CX, 1, this.n - stop - 1); this.rest = EACH - 1; } else this.rest = 5; return; }
      this.acc += (last ? LAST : FLOORS[this.stage]).rate / 60; while (this.acc >= 1 && !(last && this.n >= stop)) { this.acc--; this.drop(); }
      if ((this.frame + PRE) % 62 === 8) this.emit('pour', CX, (last ? LAST.rate : FLOORS[this.stage].rate) / LAST.rate, (this.frame + PRE) / 62 | 0);
    }
    /** Boden k gibt nach. */
    snap(k) {
      const { w, rng } = this, f = FLOORS[k]; this.at[k] = this.frame; this.nums[k] = this.count; this.stage++; this.rest = 34; this.load = 0; this.over = 0; this.emit(f.id, CX, 1); this.emit('fall', CX, 0.5 + 0.25 * k);
      if (!k) { this.L.forEach((l, i) => { l.rad = 0; if (i >= 5 && i < NODES - 5) l.cut = true; }); for (let i = 6; i < NODES - 5; i++) w.nw[this.id[i]] = 0; return; }   // Mitte reißt heraus, zwei Lappen bleiben hängen und stoßen nichts mehr an
      this.slab[k].off = true; for (let i = 0; i < 15; i++) w.marble(XL + 40 + (XR - XL - 80) * (i + 0.2 + 0.6 * rng.next()) / 15, f.y + 22, 12 + 11 * rng.next(), 100 * k + Math.floor(rng.next() * 9), 160 * (rng.next() - 0.5), 60 + 160 * rng.next(), 1);
    }
    step() {
      const { w, cat } = this, h = DT; this.frame++; this.pour(); const v = this.v, blow = v >= W.BLOW && v < W.BLOW + 1.1;
      cat.rad = CAT.r * (v < W.EYES ? 1 + 0.018 * sin(1.9 * this.tau) : v < W.BLOW - 0.3 ? 1.05 : v < W.BLOW ? 0.95 : v < W.BLOW + 0.25 ? 1.16 : 1);
      if (blow) for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.tag[i] < 3 && w.y[i] > TOP - 40) { const q = w.vy[i] - 8200 * h; w.vy[i] = q < -2450 ? -2450 : q; }
      w.step(h); let m = 0; for (let i = 0; i < w.x.length; i++) if (w.on[i] && w.tag[i] < 3 && w.y[i] > TOP) { const a = XL + w.r[i], b = XR - w.r[i], c = GROUND - w.r[i]; if (w.x[i] < a) { w.x[i] = a; w.vx[i] = 0; } else if (w.x[i] > b) { w.x[i] = b; w.vx[i] = 0; } if (w.y[i] > c) w.y[i] = c; }   // keine Murmel drückt sich durch die Wand
      for (let i = 0; i < w.x.length; i++) {
        if (!w.on[i]) continue;
        if (v >= W.BLOW && w.tag[i] < 3 && w.y[i] < TOP - 34) { const r = this.rng, up = 760 + 640 * r.next(), s = w.x[i] < CX ? -1 : 1; this.fly.push({ x: w.x[i], y: w.y[i], vx: (CX + s * (440 + 330 * r.next()) - w.x[i]) * 1500 / (2 * up), vy: -up, f: this.frame, r: w.r[i], c: w.c[i], a: w.a[i] }); w.tag[i] = 3; w.on[i] = 0; continue; }   // draußen: fliegt im Bogen am Schacht vorbei
        if (w.c[i] < 100 && w.tag[i] < 3 && w.vy[i] < 300) { m++; if (!w.tag[i]) { w.tag[i] = 1; this.count++; } }
      }
      if (this.broke < 0) {
        this.load += (m - this.load) * 0.14; this.over = this.load > this.caps[this.stage] - 0.5 ? this.over + 1 : 0;
        if (this.stage === 3 && this.peek < 0 && this.load > 0.7 * this.caps[3]) { this.peek = this.frame; this.emit('peek', CX); }
        if (this.over >= 4) { if (this.stage < 3) this.snap(this.stage); else { this.broke = this.frame; this.emit('hush', CX); } } else if (this.stage && this.stage < 3) { const b = this.crack(this.stage); if (b > (this.b || 0) && this.frame > 0) this.emit('crack', CX, 0.7 + 0.1 * b); this.b = b; }
      } else { const on = (x) => v >= x && v - h < x - 1e-9; if (on(W.EYES)) this.emit('eyes', CX); if (on(W.BLOW)) { this.emit('meow', CX); this.emit('blow', CX); } if (on(W.NUM)) this.emit('stamp', CX); if (on(W.NUM + 0.35)) this.emit('win', CX); if (on(W.NAP - 0.5)) this.emit('yawn', CX); }
      if (w.hits.length && this.broke < 0 && this.frame % 4 === 0) { let q = 0, x = CX; for (let i = 0; i < w.hits.length; i += 2) if (w.hits[i + 1] > q) { q = w.hits[i + 1]; x = w.x[w.hits[i]]; } this.emit('hit' + Math.min(2, this.stage), x, Math.min(1, q / 900)); }
    }
    /** Lage einer herausgeflogenen Murmel. */
    at2(q) { const a = (this.frame - q.f) / 60; return [q.x + q.vx * a, q.y + q.vy * a + 750 * a * a]; }
    /** Risse in Keks und Eis: 0 bis 3. */
    crack(k) { const q = this.at[k] >= 0 ? 1 : this.stage === k ? this.load / this.caps[k] : 0; return q > 0.93 ? 3 : q > 0.8 ? 2 : q > 0.62 ? 1 : 0; }
    key() { const { w } = this; return [this.frame, this.n, this.count, this.stage, this.load, this.broke, this.rng.s, w.x.join(), w.y.join(), w.vx.join(), w.vy.join(), w.on.join(''), w.nx.join(), w.ny.join()].join('|'); }
  }

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.phase = 'run'; this.old = null; this.loud = false;
      this.cur = this.begin(); while (this.cur.frame < 0) this.cur.step(); this.loud = true;
    }
    begin() { return new Round(this.seed, (type, x, v = 1, c = 0) => this.emit(type, x, v, c)); }
    emit(type, x = CX, v = 1, c = 0) { if (!this.loud) return; this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y: 960, v, c }; this.eventSeq++; }
    stepOnce() {
      if (this.phase === 'end') return; this.step++; this.t = this.step * DT; if (this.step === 3) this.emit('title');
      if (this.old) this.old.step(); this.cur.step();
      if (!this.old && this.cur.v >= W.RESET - 1e-9) { this.old = this.cur; this.cur = this.begin(); this.emit('floors'); }
      if (this.old && this.cur.frame >= 0) this.phase = 'end';
    }
    /** Runde, deren Ergebnis gerade gilt. */
    get main() { return this.old || this.cur; }
    snapshot() { const r = this.main; return { t: this.t, step: this.step, stage: r.stage, count: r.count, load: r.load, cap: r.caps[Math.min(3, r.stage)], nums: r.nums.slice(), result: r.broke >= 0 ? r.count : 0, loop: !!this.old }; }
    checkInvariants() {
      const e = []; for (const r of [this.cur, this.old]) { if (!r) continue; const { w } = r; let out = 0; for (let i = 0; i < w.x.length; i++) { if (!Number.isFinite(w.x[i] + w.y[i] + w.vx[i] + w.vy[i])) { e.push(`Murmel ${i}: Lage ungültig`); break; } if (w.on[i] && w.tag[i] < 3 && w.y[i] > TOP && (w.x[i] < XL - 6 || w.x[i] > XR + 6 || w.y[i] > GROUND + 6)) out++; } if (out) e.push(`${out} Murmeln außerhalb des Schachts`); }
      return { ok: !e.length, errors: e };
    }
    stateHash() { return fnv1a([this.step, this.phase, this.cur.key(), this.old ? this.old.key() : ''].join('#')).toString(16).padStart(8, '0'); }
    setParam(k, v) { this.cfg[k] = v; }
    destroy() {}
  }
  Object.assign(O, { Simulation, Round, FLOORS, CAT, W, PRE, SINGLES, HOLD, EACH, XL, XR, CX, TOP, MOUTH, GROUND, RAD, NODES });
})(typeof window !== 'undefined' ? window : globalThis);
