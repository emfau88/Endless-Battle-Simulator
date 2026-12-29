/* 1 Marble Is Missing · Ablauf (R60): Short zum Langvideo „Egg Into a Dragon“, 20 Sekunden, Hochformat.
 *
 * 0 … FULL   Die letzten rund 4.400 Murmeln rauschen in den schlafenden Drachen. Das goldene Herz liegt die ganze Zeit unter CHONK und lugt hervor.
 * … CLICK    Zähler bleibt bei 14.999 stehen. PIP bellt, CHONK steht auf, das Herz fliegt in die Brust.
 * … BACK     Herzschlag, Risse im Glas, Augen auf, das Glas springt weg, Konfetti. Das Feuer zeigt erst das Langvideo.
 * … END      Rücklauf: Dieselbe Geschichte läuft in gut einer Sekunde zurück bis zum ersten Bild. So schließt die Schleife ohne Naht.
 *
 * tau ist die Zeit in der Geschichte. Bis BACK gilt tau = t, danach läuft tau zurück. Alles außer den Murmeln hängt allein an tau;
 * die Murmeln des Rücklaufs kommen aus dem Band (tape), das die Simulation beim Füllen mitschreibt. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, O = EBS.OneMissing, { DT } = EBS, { fnv1a } = EBS.util, { HEART, DR } = E;
  /** PRE: Bilder, die vor dem ersten Bild schon gerechnet sind (die Rohre sind gleich voll). CALM: ab hier ruht alles. */
  const PRE = 96, CALM = 660, TAPE = 6;
  const T = { ASK: 2.4, COUNT: 4.65, FULL: 6.85, MISS: 7.1, HUH: 7.6, BARK: [8.4, 8.85], RISE: 9.3, FOUND: 9.85, KICK: 10.8, CLICK: 11.9, BEAT: [12.3, 13.3], CRACK: 13.3, EYES: 14.4, GLASS: 15.6, ROAR: 16.0, PARTY: 17.4, BACK: 18.9, END: 20.1 };
  /** Tausender, bei denen ein Ton erklingt. */
  const MILES = [11000, 12000, 13000, 14000];
  /** Die letzten Murmeln ticken: Zählerstände mit einem leisen, steigenden Ton. */
  const TICKS = [14300, 14400, 14500, 14600, 14700, 14800, 14850, 14900, 14930, 14960, 14970, 14980, 14990, 14999];
  let home = null;
  /** Endlage aller Murmeln: Liegende aus dem Langvideo, Gefallene aus home.js. */
  function homes() {
    if (home || !O.FINAL) return home; const { h, ids } = O.start(), x = h.x.slice(), y = h.y.slice(), b = atob(O.FINAL.data); if (b.length !== ids.length * 4) return null;
    ids.forEach((q, k) => { x[q] = (b.charCodeAt(4 * k) * 256 + b.charCodeAt(4 * k + 1)) / 32; y[q] = (b.charCodeAt(4 * k + 2) * 256 + b.charCodeAt(4 * k + 3)) / 32; }); return (home = { n: h.n, x, y });
  }

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.tau = 0; this.events = new Array(512); this.eventSeq = 0; this.phase = 'run'; this.mile = 0; this.tick = 0;
      this.m = new O.Machine({ seed: 1 }); this.slot = new Int32Array(O.N).fill(-1); O.start().ids.forEach((q, k) => { this.slot[q] = k; }); for (let i = 0; i < PRE; i++) this.m.step(); this.tape = [this.shot()]; this.count = this.m.home;
    }
    /** Lage der fallenden Murmeln und Zählerstand festhalten. */
    shot() { const { m, slot } = this, p = new Float32Array(m.move * 2); for (let i = 0; i < m.n; i++) { const k = slot[m.id[i]]; if (k >= 0) { p[2 * k] = m.x[i]; p[2 * k + 1] = m.y[i]; } } return { p, home: m.home, shut: m.shut.slice() }; }
    emit(type, x = 540, v = 1, c = -1) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y: 960, v, c }; this.eventSeq++; }
    stepOnce() {
      if (this.phase === 'end') return; const was = this.t; this.step++; this.t += this.dt; const t = this.t, m = this.m, on = (x) => was < x && t >= x;
      while (m.frame < CALM && m.frame < PRE + Math.round(t * 60)) { m.step(); if ((m.frame - PRE) % TAPE === 0 && this.tape.length * TAPE <= CALM - PRE) this.tape.push(this.shot()); }
      if (t < T.BACK) {
        this.tau = t; this.count = m.home + (t >= T.CLICK ? 1 : 0); while (this.mile < MILES.length && m.home >= MILES[this.mile]) this.emit('mile', 540, 1, this.mile++);
        while (this.tick < TICKS.length && m.home >= TICKS[this.tick]) this.emit('tick', 540, 1, this.tick++);
        if (m.left && this.step % 66 === 1) this.emit('pour', 540, Math.min(1, m.left / 2600), (this.step / 66 | 0) % 3);
        if (on(0.05)) this.emit('title'); if (on(T.ASK)) this.emit('ask'); if (on(T.MISS)) this.emit('missing'); if (on(T.HUH)) this.emit('huh', 200); for (const b of T.BARK) if (on(b)) this.emit('bark', 200); if (on(T.RISE)) this.emit('yawn', 300); if (on(T.FOUND)) this.emit('found', 300);
        if (on(T.KICK)) this.emit('kick', 260); if (on(T.KICK + 0.08)) this.emit('fly', 400); if (on(T.CLICK)) this.emit('click'); T.BEAT.forEach((b, i) => { if (on(b)) this.emit('beat', 540, 0.85 + 0.15 * i); }); for (const q of [0.25, 0.75, 1.35]) if (on(T.CRACK + q)) this.emit('crack', 540, 0.6 + 0.25 * q);
        if (on(T.EYES)) this.emit('eyes'); if (on(T.GLASS)) this.emit('glass'); if (on(T.ROAR)) this.emit('roar'); if (on(T.ROAR + 0.25)) this.emit('cheer'); if (on(T.PARTY - 0.15)) this.emit('win');
      } else {
        if (on(T.BACK)) { this.phase = 'back'; this.emit('back'); } const q = Math.min(1, (t - T.BACK) / (T.END - T.BACK)), k = 1 - q; this.tau = T.BACK * k * k * (3 - 2 * k); const f = this.tau * 60 / TAPE; this.count = this.tau >= T.CLICK ? O.N + 1 : f >= this.tape.length ? m.home : this.tape[Math.floor(f)].home; if (t >= T.END - 1e-9) this.phase = 'end';
      }
    }
    snapshot() { return { phase: this.phase, count: this.count, egg: this.m.left, asleep: this.m.slept, t: this.t }; }
    checkInvariants() {
      const errors = [], { m } = this; let lost = 0, nan = 0; for (let i = 0; i < m.n; i++) { if (!Number.isFinite(m.x[i] + m.y[i])) nan++; else if (!(m.wall(m.x[i], m.y[i]) > 0)) lost++; }
      if (nan) errors.push(nan + ' Murmeln ohne Ort'); if (lost) errors.push(lost + ' Murmeln außerhalb des Glases'); if (new Set(m.id).size !== m.n) errors.push('Kennung doppelt'); return { ok: !errors.length, errors };
    }
    stateHash() { return fnv1a([this.phase, this.step, this.m.hash(), this.m.home, this.m.slept, this.eventSeq].join('|')); }
    setParam() {}
    destroy() { this.tape = []; }
  }
  Object.assign(O, { Simulation, T, PRE, CALM, TAPE, homes });
})(typeof window !== 'undefined' ? window : globalThis);
