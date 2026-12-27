/* Egg Into a Dragon · Ablauf (R59)
 *
 * tease    Vorgriff: Der fertige Drache wacht auf (Lage der Murmeln aus home.js, demselben Lauf).
 * run      Die Maschine läuft, u zählt ab hier. CHONK öffnet den Hahn und setzt sich auf das goldene Herz. Im Traum kickt
 *          CHONK das Wollknäuel in die Maschine, es verstopft das Steigrohr, PIP klopft es frei. Ende: Alle 14.999 sind im Drachen.
 * missing  Eine fehlt. PIP weckt CHONK, darunter liegt das Herz und fliegt in die Brust.
 * wake     Herzschlag, Augen, das Glas springt weg, Feuer, Konfetti.
 * outro    Ein neues Ei rollt herein; Platz für zwei Videokarten.
 * marks: Zeitpunkte (Videozeit) für Bild und Ton; cam: Kamerafahrten. Beides folgt allein aus dem Zustand. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, { DT } = EBS, { fnv1a } = EBS.util, { PLUG, PIPES, HEART, DR } = E, N = 15000;
  const T = { TEASE: 7.4, LEAN: 2.4, VALVE: 3.2, WALK: 6.6, SIT: 10.2, KICK: 196, FLY: 2.8, NOTICE: 2.6, CLIMB: 6.4, KNOCK: [9.4, 11.2, 13.4], DOWN: 16.4, REST: 3.2,
    MISSING: 17.2, LOOK: 4.4, RUN: 5.6, BARK: [7.4, 8.1], RISE: 9.2, KICKOFF: 12.6, CLICK: 15.0, WAKE: 15.5, BEAT: [0.7, 1.9], EYES: 3.0, GLASS: 4.6, ROAR: 6.6, FIRE: 7.3, OUTRO: 21, ROLL: 0.6, HALT: 4.4 };
  /** Kameraeinstellungen: Mitte und Vergrößerung. */
  const CAM = { all: [960, 540, 1], box: [400, 790, 1.62], spiral: [820, 330, 1.62], drum: [830, 700, 1.62], feet: [1430, 720, 1.5], jam: [470, 720, 1.5], plug: [640, 612, 2.3], egg: [420, 560, 1.4], dragon: [1330, 560, 1.18], face: [1420, 450, 1.5], crew: [1220, 648, 1.25], hero: [1380, 640, 1.25], end: [960, 540, 1] };
  /** Körperteile, die mit einem Klang fertig werden: Nummern aus PARTS + 1. */
  const GROUPS = [['FEET', [10, 11]], ['TAIL', [3]], ['BELLY', [9]], ['HEAD', [12, 6, 7]], ['LEFT WING', [1]], ['RIGHT WING', [2]], ['HORNS', [4, 5, 8]]];
  const PATH = PLUG.inBox.concat(PIPES.belt1.L), STEP_BOX = 58 * DT / 2, STEP_BELT = PIPES.belt1.v * DT / 2;

  let home = null;
  /** Endlage aller Murmeln aus home.js: { x, y } nach Kennung; null, solange die Datei nicht zum Aufbau passt. */
  function homes() {
    if (home || !E.FINAL) return home; const b = atob(E.FINAL.data), n = b.length / 4, x = new Float64Array(n), y = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = (b.charCodeAt(4 * i) * 256 + b.charCodeAt(4 * i + 1)) / 32; y[i] = (b.charCodeAt(4 * i + 2) * 256 + b.charCodeAt(4 * i + 3)) / 32; }
    const part = new Uint8Array(n), sum = new Int32Array(E.PARTS.length + 1); for (let i = 0; i < n; i++) sum[(part[i] = E.partAt(x[i], y[i]))]++; return (home = { n, x, y, part, sum });
  }

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = [];
      this.m = new E.Machine({ n: N - 1, seed: this.seed }); this.marks = { run: T.TEASE }; this.cam = [[-99, 1, ...CAM.all]]; this.full = {}; this.plug = null; this.jam = false; this.pq = 0; this.shots = 0; this.rate = [0, 0]; this.was = [N - 1, 0]; this.phase = 'tease'; this.at = 0; this.chapter('The dragon');
      if (params.start === 'finale' && homes()) { this.m.settle(homes()); this.marks.run = -600; this.phase = 'missing'; Object.assign(this.marks, { valve: -590, sit: -585, first: -500, empty: -200, missing: 0 }); this.cam = [[-99, 1, ...CAM.dragon]]; }
    }
    emit(type, x = 960, y = 540, v = 1, c = -1) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, v, c }; this.eventSeq++; }
    chapter(title) { this.chapterLog.push({ t: this.t, title }); }
    enter(phase) { this.phase = phase; this.at = this.t; this.marks[phase] = this.t; }
    /** Kamera langsam zu einer Einstellung bewegen. */
    go(name, dur = 4) { this.cam.push([this.t, dur, ...CAM[name]]); }
    get u() { return this.t - this.marks.run; }
    stepOnce() {
      if (this.phase === 'end') return; const before = this.t; this.step++; this.t += this.dt; const s = this.t - this.at, was = before - this.at, on = (x) => was < x && s >= x; this[this.phase + 'Step'](s, on);
    }
    teaseStep(s, on) {
      if (on(0.1)) this.emit('beat', 1512, 560, 0.8); if (on(0.9)) this.emit('eyes', 1512, 400); if (on(1.9)) this.emit('roar', 1512, 500, 0.9); if (on(2.5)) this.emit('fire', 1512, 500, 0.8); if (on(3.5)) this.emit('title', 960, 900); if (on(T.TEASE - 0.7)) this.emit('whoosh');
      if (s >= T.TEASE) { this.enter('run'); this.chapter('15,000 marbles leave the egg'); }
    }
    runStep(u, on) {
      const m = this.m, k = this.marks;
      if (on(T.LEAN)) this.emit('lever', 1150, 960); if (on(T.VALVE)) { k.valve = this.t; this.emit('valve', 285, 690); } if (on(T.SIT)) { k.sit = this.t; this.emit('sit', 1240, 980); }
      // Kamera: wenige, langsame Fahrten, dazwischen immer wieder die ganze Maschine
      if (on(8)) this.go('box', 5); if (on(24)) this.go('spiral', 5); if (on(47)) this.go('drum', 5); if (on(62)) this.go('all', 5); if (on(118)) this.go('box', 5); if (on(134)) this.go('all', 5); if (on(166)) this.go('drum', 5); if (on(182)) this.go('all', 5);
      if (on(T.KICK)) { k.kick = this.t; this.emit('kick', 1240, 980, 0.8); } if (on(T.KICK + T.FLY)) { this.pq = 0; this.plug = { x: PATH[0][0], y: PATH[0][1], r: PLUG.r }; k.land = this.t; this.emit('plop', 183, 740); this.chapter('Something is stuck'); this.go('jam', 5); }
      if (this.plug && !this.jam) {
        const last = this.end(); this.pq += this.pq < PLUG.inBox.length ? STEP_BOX : STEP_BELT; if (this.pq >= last) { this.pq = last; this.jam = true; k.stuck = this.t; this.emit('stuck', PLUG.x, PLUG.y); }
        const q = Math.floor(this.pq), f = this.pq - q, a = PATH[q], b = PATH[Math.min(q + 1, PATH.length - 1)]; this.plug.x = a[0] + (b[0] - a[0]) * f; this.plug.y = a[1] + (b[1] - a[1]) * f;
      }
      if (this.jam) {
        const j = this.t - k.stuck, jp = j - this.dt, at = (x) => jp < x && j >= x; if (at(T.NOTICE)) this.emit('huh', 660, 960); if (at(T.CLIMB - 2)) this.go('plug', 4.5); if (at(T.CLIMB - 1.6)) this.emit('climb', 620, 900); T.KNOCK.forEach((x, i) => { if (at(x)) this.emit('knock', 575, 560, 0.8 + 0.1 * i, i); });
        if (j >= T.KNOCK[2] + 0.12) { this.jam = false; this.plug = null; k.pop = this.t; this.emit('pop', 575, 560); this.chapter('Back to work'); }
      }
      if (k.pop && this.after('pop', 1.7)) this.emit('catch', 1240, 960); if (k.pop && this.after('pop', 3)) this.go('all', 6);
      const flow = this.phase === 'run' && u > 0.02; if (flow) m.step({ valve: !!k.valve, run: 1, jam: this.jam, plug: this.plug });
      if (m.first >= 0 && !k.first) { k.first = this.t; this.emit('first', 1512, 880); this.go('feet', 5); this.chapter('The dragon fills up'); } if (k.first && this.after('first', 17)) this.go('all', 5);
      if (!k.low && m.left < 460) { k.low = this.t; this.go('egg', 5); } if (!k.empty && m.left === 0) { k.empty = this.t; this.emit('empty', 285, 400); this.chapter('The egg is empty'); } if (k.empty && this.after('empty', 4)) this.go('dragon', 9);
      if (!k.near && m.home > 14100 && k.empty && this.t - k.empty > 16) { k.near = this.t; this.go('face', 8); }
      if (this.step % 30 === 0) this.parts();
      if (this.step % 96 === 0) { const a = this.was[0] - m.left, b = m.home - this.was[1]; this.was = [m.left, m.home]; const v = Math.min(1, (a + b) / 150); if (v > 0.02) this.emit('pour', a > b ? 500 : 1400, 600, v, (this.step / 96) % 3); }
      for (const q of [5000, 10000]) if (!k['m' + q] && m.home >= q) { k['m' + q] = this.t; this.emit('mile', 960, 60, 1, q / 5000 - 1); }
      if (m.home === m.n) { if (!k.all) { k.all = this.t; } else if (this.t - k.all >= T.REST) { this.enter('missing'); this.chapter('One is missing'); } }
    }
    /** Ist seit der Marke gerade diese Zeit vergangen? */
    after(mark, sec) { const a = this.t - this.marks[mark]; return a >= sec && a - this.dt < sec; }
    /** Rohrpunkt, an dem das Knäuel stecken bleibt. */
    end() { return PLUG.inBox.length + this.m.plugAt() - 1 - PIPES.neck.L.length; }
    /** Ein Körperteil gilt als voll, wenn fast alle seine Murmeln da sind (Soll aus home.js). */
    parts() {
      const h = homes(); if (!h || this.full.HORNS) return; const { m } = this, c = new Int32Array(E.PARTS.length + 1); for (let i = 0; i < m.n; i++) if (m.st[i] & E.HOME) c[E.partAt(m.x[i], m.y[i])]++;
      GROUPS.forEach(([name, list], i) => { if (this.full[name]) return; let a = 0, b = 0; for (const q of list) { a += c[q]; b += h.sum[q]; } if (b && a >= 0.985 * b) { this.full[name] = this.t; this.emit('part', 1512, 600, 1, Object.keys(this.full).length - 1); } });
    }
    missingStep(s, on) {
      if (on(0.02)) this.go('crew', 5); if (on(0.9)) this.emit('missing', 1512, 560); if (on(T.LOOK)) this.emit('huh', 700, 960); for (const b of T.BARK) if (on(b)) this.emit('bark', 1120, 960); if (on(T.RISE)) this.emit('yawn', 1240, 960); if (on(T.RISE + 1.5)) this.emit('found', 1240, 980);
      if (on(T.KICKOFF)) this.emit('kick', 1220, 980); if (on(T.KICKOFF + 0.1)) this.emit('fly', 1300, 700); if (on(T.CLICK)) { this.marks.heart = this.t; this.emit('click', HEART.x, HEART.y); }
      if (s >= T.MISSING) { this.enter('wake'); this.chapter('It wakes up'); }
    }
    wakeStep(s, on) {
      if (on(0.02)) this.go('hero', 5); T.BEAT.forEach((b, i) => { if (on(b)) this.emit('beat', HEART.x, HEART.y, 0.9 + 0.1 * i); }); if (on(T.EYES)) this.emit('eyes', DR.x, 400); if (on(T.GLASS)) this.emit('glass', DR.x, 560); if (on(T.ROAR)) this.emit('roar', DR.x, 500); if (on(T.FIRE)) this.emit('fire', DR.x, 480);
      if (on(T.FIRE + 1.2)) this.emit('win', 960, 400); if (on(T.FIRE + 1.7)) this.emit('cheer', 960, 300); if (on(T.FIRE + 4)) this.emit('cheer', 700, 300, 0.7);
      if (s >= T.WAKE) { this.enter('outro'); this.chapter('A new egg'); }
    }
    outroStep(s, on) {
      if (on(0.02)) this.go('end', 5); if (on(T.ROLL)) this.emit('roll', 300, 960); if (on(T.HALT)) this.emit('halt', 700, 960); if (on(T.HALT + 1.6)) this.emit('wobble', 700, 900); if (on(T.HALT + 7)) this.emit('wobble', 700, 900, 0.8); if (s >= T.OUTRO) this.phase = 'end';
    }
    /** Kamera zur Zeit t: jede Fahrt beginnt dort, wo die vorige gerade steht. */
    cameraAt(t = this.t) { let x = 960, y = 540, z = 1; for (const [a, d, X, Y, Z] of this.cam) { if (t < a) break; const q = Math.min(1, (t - a) / d), s = q * q * q * (q * (6 * q - 15) + 10); x += (X - x) * s; y += (Y - y) * s; z += (Z - z) * s; } return { x, y, z }; }
    get count() { return this.m.home + (this.marks.heart ? 1 : 0); }
    snapshot() { return { phase: this.phase, count: this.count, egg: this.m.left, asleep: this.m.slept, t: this.t }; }
    checkInvariants() {
      const errors = [], { m } = this; let lost = 0, nan = 0; for (let i = 0; i < m.n; i++) { if (!Number.isFinite(m.x[i] + m.y[i])) nan++; else if (!(m.st[i] & E.LAYER) && !(m.f.F[Math.floor(m.y[i] * 2) * E.GW + Math.floor(m.x[i] * 2)] > 0)) lost++; }
      if (nan) errors.push(nan + ' Murmeln ohne Ort'); if (lost) errors.push(lost + ' Murmeln außerhalb des Glases'); if (new Set(m.id).size !== m.n) errors.push('Kennung doppelt'); return { ok: !errors.length, errors };
    }
    stateHash() { return fnv1a([this.phase, this.step, this.m.hash(), this.m.home, this.m.slept, this.eventSeq].join('|')); }
    setParam() {}
    destroy() {}
  }
  Object.assign(E, { Simulation, N, T, CAM, GROUPS, homes });
})(typeof window !== 'undefined' ? window : globalThis);
