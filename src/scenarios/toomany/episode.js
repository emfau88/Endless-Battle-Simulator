/* How Many Is Too Many · Ablauf (R53)
 *
 * Auftakt, sechs Tests, Schlusstafel. Jeder Test ist eine eigene kleine Welt mit eigenem Seed (hashSeed aus Grund-Seed
 * und Kapitel, oder script[i]); die Kapitel beeinflussen sich nicht. Ablauf eines Tests:
 *   Karte (CARD s)  Frage und drei Antworten, noch fällt nichts
 *   Test            Wellen: Zielzahlen des Kapitels nacheinander, dazwischen setzt sich alles; ab TRICKLE Last kommen
 *                   die Murmeln einzeln, so bricht es wegen einer bestimmten Murmel
 *   Bruch           sobald die gemessene Last über 1 liegt (Kapitel: load); danach after Sekunden Folgen
 *   Ergebnis        RESULT s: Zahl und richtige Antwort
 * notes: Meldungen für das Bild { k, u (Kapitelzeit), x, y, … }. events: Ringpuffer für den Ton. Beides liest das Bild nur.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = (EBS.TooMany = EBS.TooMany || {}), { DT } = EBS, { hashSeed, fnv1a } = EBS.util;
  const CARD = 6.4, RESULT = 6.2, TRICKLE = 0.9, INTRO = 11.5, OUTRO = 32;
  const CH = (T.CHAPTERS = T.CHAPTERS || []);                       // die Kapitel melden sich in ihrer Datei an
  const order = () => ['bridge', 'trampoline', 'boat', 'balloon', 'dam', 'chonk'].map((id) => CH.find((c) => c.id === id)).filter(Boolean);

  /** Laufzeit eines Tests. */
  class Run {
    constructor(def, seed, sim) {
      this.def = def; this.sim = sim; this.rng = new EBS.RNG(seed); this.seed = seed; this.u = 0; this.w = new T.World(def.world || {}); this.s = {};
      this.n = 0; this.count = 0; this.wave = 0; this.left = 0; this.acc = 0; this.wait = 0; this.ratio = 0; this.over = 0; this.broke = -1; this.num = 0; this.trick = 0; this.steps = 0; this.last = -1; this.done = false; this.beat = 0; this.passed = 0;
      def.setup(this);
    }
    note(k, x = 960, y = 540, o = {}) { this.sim.notes.push({ k, u: this.u, x, y, ...o }); }
    emit(type, x = 960, y = 540, p = 1, c = -1) { this.sim.emit(type, x, y, p, c); }
    /** Murmel einwerfen: Lage und Tempo gibt das Kapitel. */
    drop() { const d = this.def.drop(this, this.n), i = this.w.marble(d.x, d.y, d.r || this.def.r, Math.floor(this.rng.next() * 24), d.vx || 0, d.vy || 0, 0); this.n++; this.last = i; return i; }
    tick() {
      const { def, w } = this; this.u += DT; this.steps++;
      if (def.waves && this.u < CARD) for (let i = 0; i < 3; i++) if (this.steps === 58 + 19 * i) this.emit('opt', 540 + 420 * i, 700, 1, i);
      if (def.waves && this.u >= CARD && this.broke < 0) this.pour();
      if (def.tick) def.tick(this);
      w.step(DT);
      if (def.zone) for (let i = 0; i < w.x.length; i++) if (w.on[i] && !w.tag[i] && def.zone(this, i)) { w.tag[i] = 1; if (this.broke < 0) { this.count++; const o = this.sim.answer(def, this.count); if (o > this.passed) { this.passed = o; this.emit('passed'); } } }
      if (def.load && this.broke < 0 && this.u >= CARD) {
        const q = def.load(this); this.ratio += (q - this.ratio) * 0.12; const b = this.ratio > 0.92 ? 4 : this.ratio > 0.78 ? 3 : this.ratio > 0.6 ? 2 : this.ratio > 0.4 ? 1 : 0;
        if (b > this.beat) { this.beat = b; this.note('beat', 960, 540, { b }); this.emit(b > 2 ? 'crack' : 'creak', 960, 600, 1, b); }
        this.over = this.ratio > 1 ? this.over + 1 : 0;
        if (this.over >= 5) { this.broke = this.u; this.num = this.count; this.note('break'); def.snap(this); }
      }
      if (this.broke >= 0) {
        const v = this.u - this.broke; if (v >= def.after && v - DT < def.after) { this.note('result'); this.emit('stamp'); }
        if (v >= def.after + RESULT) this.done = true;
      }
      if (w.hits.length) { let m = 0, x = 960, y = 540; for (let i = 0; i < w.hits.length; i += 2) if (w.hits[i + 1] > m) { m = w.hits[i + 1]; x = w.x[w.hits[i]]; y = w.y[w.hits[i]]; } if (this.steps % 3 === 0) this.emit(def.hit || 'hit', x, y, Math.min(1, m / 900)); }
    }
    pour() {
      const { def } = this;
      if (this.wait > 0) { this.wait -= DT; if (this.wait > 0) return; this.next(); return; }
      if (this.left <= 0 && !this.wave) { this.next(); return; }
      if (this.left > 0) { this.acc += this.rate * DT; while (this.acc >= 1 && this.left > 0) { this.acc--; this.left--; this.drop(); if (this.left === 0) { this.wait = this.gap; break; } } if (this.rate > 12 && this.steps % 14 === 0) this.emit('pour', 960, 200, Math.min(1, this.rate / 60)); }
    }
    /** Nächste Welle; nah an der Grenze nur noch einzeln. */
    next() {
      const { def } = this; this.acc = 0.999;
      if (this.ratio > TRICKLE) { const one = def.drip || 1; this.trick++; this.left = this.trick < 9 ? one : one * 3; this.rate = this.left > 1 ? 30 : 9; this.gap = this.trick < 9 ? 0.75 : 0.9; if (this.trick === 1) { this.note('trickle'); this.gap = 1.2; } this.note('add', 0, 0, { n: this.left, to: this.n + this.left }); this.emit('tick1'); return; }
      const goal = this.wave < def.waves.length ? def.waves[this.wave] : this.n + (def.more || 25), k = Math.max(1, goal - this.n); this.wave++; this.left = k; this.rate = Math.min(def.rate, Math.max(6, k / (def.pourSec || 1.7))); this.gap = def.gap || 2; if (this.wave === 1) this.gap = 2.6;
      this.note('add', 0, 0, { n: k, to: goal }); this.emit('tick1');
    }
  }

  class TooManySimulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.notes = []; this.results = []; this.chapterLog = []; this.phase = 'run';
      const all = order(), one = params.chapter && params.chapter !== 'all' ? all.filter((c) => c.id === params.chapter) : null;
      this.plan = one ? one.map((def) => ({ kind: 'test', def })) : [{ kind: 'intro' }, ...all.map((def) => ({ kind: 'test', def })), { kind: 'outro' }]; this.at = -1; this.nextPart();
    }
    emit(type, x, y, p = 1, c = -1) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, p, c }; this.eventSeq++; }
    nextPart() {
      if (this.run && this.part.kind === 'test') this.results.push({ id: this.part.def.id, n: this.run.num, letter: this.answer(this.part.def, this.run.num) });
      this.at++; if (this.at >= this.plan.length) { this.phase = 'end'; return; }
      const p = (this.part = this.plan[this.at]); this.notes = []; this.partT = this.t; const all = order(), idx = p.def ? all.indexOf(p.def) : -1, scr = this.cfg.script || [];
      const def = p.kind === 'test' ? p.def : p.kind === 'intro' ? T.INTRO : T.OUTRO, seed = p.kind === 'test' && Number.isInteger(scr[idx]) ? hashSeed(scr[idx], 'toomany', def.id) : hashSeed(this.seed, 'toomany', def.id);
      this.run = new Run(def, seed, this); this.no = idx + 1; this.chapterLog.push({ t: this.t, title: p.kind === 'intro' ? 'Can We Lift CHONK?' : p.kind === 'outro' ? 'The Results' : def.title }); if (p.kind === 'test') this.emit('card', 960, 540);
    }
    /** Richtige Antwort: der nächste Wert (im Verhältnis), Index 0 bis 2. */
    answer(def, n) { let b = 0, bd = 1e9; def.opts.forEach((o, i) => { const q = o > n ? o / n : n / o; if (q < bd) { bd = q; b = i; } }); return b; }
    stepOnce() {
      if (this.phase === 'end') return; this.step++; this.t = this.step * DT;
      this.run.tick(); const len = this.part.kind === 'intro' ? INTRO : this.part.kind === 'outro' ? OUTRO : 0; if (len ? this.run.u >= len - 1e-9 : this.run.done) this.nextPart();
    }
    snapshot() { const r = this.run, d = this.part.def; return { t: this.t, step: this.step, part: this.at, title: d ? d.title : this.part.kind, count: r.count, ratio: r.ratio, broke: r.broke, results: this.results.map((q) => q.n), summary: `${d ? d.title : this.part.kind} · ${r.count} Murmeln · Last ${(r.ratio * 100).toFixed(0)} %${this.results.length ? ' · Ergebnisse ' + this.results.map((q) => q.n).join(', ') : ''}` }; }
    checkInvariants() { const e = [], w = this.run.w; for (let i = 0; i < w.x.length; i++) if (!Number.isFinite(w.x[i] + w.y[i] + w.vx[i] + w.vy[i])) { e.push('Murmel ' + i + ': Lage ungültig'); break; } for (let i = 0; i < w.nx.length; i++) if (!Number.isFinite(w.nx[i] + w.ny[i])) { e.push('Knoten ' + i + ': Lage ungültig'); break; } if (this.notes.length > 400) e.push('zu viele Meldungen'); return { ok: !e.length, errors: e }; }
    stateHash() { const r = this.run, w = r.w; return fnv1a([this.step, this.at, r.u, r.n, r.count, r.ratio, r.rng.s, r.broke, r.num, w.x.join(), w.y.join(), w.vx.join(), w.vy.join(), w.on.join(''), w.nx.join(), w.ny.join(), w.bodies.map((b) => [b.x, b.y, b.a].join()).join(';'), this.results.map((q) => q.n).join()].join('|')).toString(16).padStart(8, '0'); }
    setParam(k, v) { this.cfg[k] = v; }
    destroy() {}
  }
  Object.assign(T, { Simulation: TooManySimulation, Run, CARD, RESULT, INTRO_SEC: INTRO, OUTRO_SEC: OUTRO, TRICKLE, order });
})(typeof window !== 'undefined' ? window : globalThis);
