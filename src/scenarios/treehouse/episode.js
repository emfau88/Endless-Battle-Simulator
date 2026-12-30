/* 24 Marbles Build One Treehouse · Ablauf (R62).
 *
 * hook    Vorgriff: dieselbe Welle 6 (eigener Zufallsstrom), gut sieben Sekunden aus der Mitte.
 * meet    Alle 24 groß im Bild.
 * play    Level 1 bis 6, je Bau, Welle, Einsturz, nächste Idee. Nach Level 5 die Ruhe (calm) bei Nacht.
 * twist   Die Tür geht auf: CHONK hat das Brot der Enten gefressen. RINGO bekommt den ersten Toast.
 * feast   Toast für alle, es wird Morgen.
 * outro   Platz für zwei Videokarten; RINGO kann es nicht lassen. */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.Treehouse, { DT } = EBS, { fnv1a } = EBS.util, { LV, TIME, Level, POND, EDGE, GROUND, F1, smooth, clamp } = T;
  const HOOK_FROM = 26.6, EATER = 0, SCREEN = (x, y) => [760 + 0.9 * x, 950 + 0.9 * y];
  /** Kamera: Mitte und Vergrößerung im Grundbild. */
  const CAM = { all: [960, 540, 1], small: [768, 648, 1.25], door: [872, 700, 1.42], calm: [790, 640, 1.2] };
  /** Plätze der Enten beim Fest: rechts drei Reihen zu zehn, links drei zu fünf. */
  const SEATS = Array.from({ length: 45 }, (_, i) => (i < 30 ? { x: 430 + 78 * (i % 10) + 26 * (Math.floor(i / 10) % 2), z: [-24, 12, 48][Math.floor(i / 10)] } : { x: -390 - 84 * ((i - 30) % 5) - 30 * (Math.floor((i - 30) / 5) % 2), z: [-20, 14, 48][Math.floor((i - 30) / 5)] }));

  class Simulation {
    constructor({ seed, params }) {
      this.seed = seed >>> 0; this.params = { ...params }; this.t = 0; this.step = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = []; this.cam = [[-99, 1, ...CAM.all]]; this.phase = ''; this.at = 0; this.loaves = []; this.toasts = []; this.friends = 0; this.door = -1; this.level = null; this.old = null;
      const from = this.params.start; if (from === 'all') { this.pre = this.make(6, null, true); this.mute = true; while (this.pre.t < HOOK_FROM - 1e-9) this.pre.stepOnce(); this.mute = false; this.enter('hook'); this.chapter('Can they save one tree?'); }
      else if (from === 'end') { this.level = this.make(6, null, true); this.mute = true; while (this.level.t < LV[6].wave - 1e-9) this.level.stepOnce(); this.mute = false; this.begin('twist'); } else { const lv = clamp(+String(from).slice(1) || 1, 1, 6); this.enter('play'); this.next(lv); }
    }
    get view() { return this.phase === 'hook' ? this.pre : this.level; }
    make(lv, prev, built) { return new Level({ lv, seed: this.seed, prev, built, hear: (type, x, y, v) => { if (!this.mute) this.emit(type, ...SCREEN(x, y), v); } }); }
    emit(type, x = 960, y = 540, v = 1) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, v }; this.eventSeq++; }
    chapter(title) { this.chapterLog.push({ t: this.t, title }); }
    enter(phase) { this.phase = phase; this.at = this.t; }
    go(name, dur = 4) { this.cam.push([this.t, dur, ...CAM[name]]); if (this.cam.length > 40) this.cam.splice(1, 1); }
    next(lv) { const L = LV[lv]; this.level = this.make(lv, this.level); this.levelAt = this.t; this.chapter(lv === 6 ? 'Level MAX: tree castle' : `Level ${lv}: ${L.name.toLowerCase()}`); this.emit('level', 1500, 200); if (lv === 1) this.go('small', 0.1); else this.go('all', 5); }
    begin(phase) { this.enter(phase); if (phase === 'twist') { const g = this.level; g.calm = true; g.shots = []; for (const A of g.arms) A.next = 1e9; for (const m of g.men) if (m.st === 'fall' || m.st === 'dizzy') m.until = 0; for (const d of g.ducks) if (!d.guest) { d.p = null; if (d.st === 'fly') d.st = 'gone'; else { d.st = d.y < -2 ? 'drop' : d.st === 'rise' ? 'rise' : 'stare'; d.vy = 0; d.at = g.t; } } g.ducks = g.ducks.filter((d) => d.st !== 'gone'); if (g.giant) { g.giant.st = 'stare'; g.giant.at = g.t; } this.chapter('Behind the red door'); } else if (phase === 'feast') this.chapter('Toast for everyone'); else if (phase === 'outro') this.go('all', 4); }

    stepOnce() {
      if (this.phase === 'end') return; const before = this.t; this.step++; this.t = this.step * DT; const s = this.t - this.at, was = before - this.at, on = (x) => was < x && s >= x; this[this.phase + 'Step'](s, on);
    }
    hookStep(s, on) { this.pre.stepOnce(); if (on(0.1)) this.emit('title', 1560, 200); if (on(TIME.hook - 0.5)) this.emit('whoosh'); if (s >= TIME.hook) { this.pre = null; this.enter('meet'); this.chapter('Find your marble'); } }
    meetStep(s, on) { for (let i = 0; i < 4; i++) if (on(0.25 + i * 0.32)) this.emit('pop', 500 + 300 * i, 500, 0.7); if (on(1.9)) this.emit('title', 960, 200); if (on(TIME.meet - 0.6)) this.emit('whoosh'); if (s >= TIME.meet) { this.enter('play'); this.next(1); } }
    playStep() {
      const g = this.level, L = g.L; g.stepOnce(); const now = (q) => g.t >= q && g.t - DT < q;
      if (g.lv > 1 && now(-3.2)) this.emit('warn', 1700, 900); if (now(0)) this.emit('start', 1500, 200); if (g.lv === 6) { if (g.t >= L.wave) this.begin('twist'); return; }
      if (now(L.wave + 0.5)) this.emit('fail', 960, 200); const over = L.wave + L.fall; if (L.talk && now(over)) this.emit('idea', 700, 700);
      if (g.lv === 5 && g.t >= over) { this.enter('calm'); this.chapter('One last try'); this.go('calm', 6); return; } if (g.t >= over + L.talk) this.next(g.lv + 1);
    }
    /** Stille nach Level 5: Alle liegen verstreut im Mondlicht. Eine Murmel fängt an, dann kommen alle zum Baum, auch die letzten vier. */
    calmStep(s, on) {
      const g = this.level; g.stepOnce(); if (on(0.05)) for (let i = 20; i < 24; i++) g.men.push({ ...g.men[0], i, x: -980 - 70 * (i - 20), y: GROUND, home: [0, GROUND, ''], st: 'home', on: '', q: [], p: null, roll: 0, hat: false, carry: 0 });
      const spot = (i) => [(i % 2 ? 1 : -1) * (112 + 46 * Math.floor(i / 2)) - (i % 2 ? 0 : 20), GROUND], call = (m) => { const [x, y] = spot(m.i); m.st = 'home'; m.on = ''; m.q = []; m.p = null; if (m.y < GROUND - 4) m.q.push([m.x + (m.x < 0 ? -30 : 30), GROUND, 40, 0.5]); m.q.push([x, y, 0, Math.max(0.5, Math.abs(x - m.x) / 210)]); };
      if (on(3.2)) this.emit('hope', 700, 900); g.men.forEach((m) => { if (on(m.i === 0 ? 3.2 : 4.6 + 0.17 * m.i)) call(m); }); if (on(8.6)) this.emit('title', 960, 240); if (on(10.6)) { this.emit('cheerup', 760, 800); for (const m of g.men) if (!m.p) m.q.push([m.x, GROUND, 46, 0.5], [m.x, GROUND, 34, 0.45]); } if (s >= TIME.calm) { this.enter('play'); this.next(6); }
    }

    // ------------------------------------------------------------------ Wendung und Fest
    throwToast(x0, y0, x1, y1, T0, o = {}) { this.toasts.push({ x0, y0, x1, y1, h: 90 + 0.12 * Math.abs(x1 - x0), t0: this.t, T: T0, ...o }); }
    toastStep() { for (const q of this.toasts) if (!q.done && this.t - q.t0 >= q.T) { q.done = true; if (q.duck) this.heal(q.duck); if (q.king) { this.level.giant.nice = this.level.t; this.emit('kingyum', ...SCREEN(700, -200)); } } this.toasts = this.toasts.filter((q) => !q.done); }
    heal(d) { d.ate = this.level.t; this.friends++; this.emit('yum', ...SCREEN(d.x, d.y), 0.8); if (this.friends % 12 === 5) this.emit('heal', ...SCREEN(d.x, d.y), 0.8); }
    twistStep(s, on) {
      const g = this.level, r = g.ringo; if (on(0.06)) { this.emit('hush'); this.go('door', 3.6); } if (on(0.7)) { this.door = this.t; this.emit('door', 764, 890); }
      for (let i = 0; i < 12; i++) if (on(0.95 + 0.15 * i)) { const x = [104, 176, 248, 140, 212, 176, 300, 92, 268, 336, 60, 232][i], y = [0, 0, 0, -31, -31, -62, 0, -4, -30, 0, -2, -58][i]; this.loaves.push({ x0: 6, y0: -40, x1: x, y1: y, h: 70 + 6 * (i % 4), t0: this.t, T: 0.62, i }); if (i % 3 === 0) this.emit('bread', ...SCREEN(x, y), 0.8); }
      if (on(3.1)) this.emit('gasp', 960, 300); if (on(5.9)) this.emit('burp', 764, 880); if (on(6.6) && r) { r.p = null; r.st = 'hop'; g.arc(r, 392, 0, 130, 1.0); this.emit('boing', ...SCREEN(500, -300)); } if (r && r.st === 'hop' && r.p) { if (g.ride(r)) { r.st = 'sit'; r.s = 1; } }
      const m = g.men[EATER]; if (on(7.4)) { m.st = 'home'; m.on = ''; m.q = [[m.x * 0.6, F1 - 41, 40, 0.5], [60, GROUND, 50, 0.6], [150, GROUND, 0, 0.5]]; } if (on(9.9)) { m.q.push([150, GROUND, 40, 0.45]); this.throwToast(150, -60, 338, -96, 0.95, { duck: r }); this.emit('twang', ...SCREEN(150, -60), 0.6); } if (on(12.1)) this.emit('heal', ...SCREEN(392, -60));
      g.stepOnce(); this.toastStep(); if (s >= TIME.twist) this.begin('feast');
    }
    /** Jede Ente bekommt ihren Platz und ihren Toast; die zurückgeworfenen kommen aus dem Teich dazu. */
    feastStep(s, on) {
      const g = this.level; if (on(0.02)) { this.go('all', 6); const list = g.ducks.filter((d) => !d.guest).sort((a, b) => a.x - b.x || a.id - b.id), left = list.filter((d) => d.x < 0), right = list.filter((d) => d.x >= 0); this.crowd = []; right.slice(0, 30).forEach((d, i) => this.crowd.push([d, SEATS[i]])); left.slice(0, 15).forEach((d, i) => this.crowd.push([d, SEATS[30 + i]])); const free = SEATS.filter((q) => !this.crowd.some((c) => c[1] === q)); free.forEach((q, i) => { const s1 = q.x > 0 ? 1 : -1, d = { id: 500 + i, s: s1, st: 'late', x: s1 > 0 ? POND + 20 : EDGE, y: 0, z: q.z, at: g.t, from: 0.4 + 0.22 * i, v: 150, hp: 1, wet: -9, rot: 0, bite: 9e9 }; g.ducks.push(d); this.crowd.push([d, q]); }); for (const [d, q] of this.crowd) { d.goal = q.x; d.z1 = q.z; } this.queue = this.crowd.map((c) => c[0]).sort((a, b) => Math.abs(a.goal) - Math.abs(b.goal) || a.id - b.id); }
      if (this.crowd) for (const [d] of this.crowd) { if (d.st === 'late') { if (s >= d.from) { d.st = 'stare'; if (d.s > 0 && d.id % 3 === 0) this.emit('splash', ...SCREEN(d.x, 0), 0.5); } else continue; } if (d.st !== 'stare') continue; const q = d.goal - d.x; if (Math.abs(q) > 2) { d.x += Math.sign(q) * Math.min(Math.abs(q), 150 * DT); d.go = g.t; d.s = q < 0 ? 1 : -1; } else d.s = d.x > 0 ? 1 : -1; d.z += (d.z1 - d.z) * 0.03; }
      if (s > 1.2 && s < 10.2 && this.step % 11 === 0) { const d = this.queue && this.queue.find((q) => q.st === 'stare' && !q.due); if (d) { d.due = true; const M = g.men[(this.step / 11) % 24], x1 = clamp(d.x, d.goal - 90, d.goal + 90); this.throwToast(M.x, M.y - 30, x1 - d.s * 26, -90 + d.z * 0.5, 0.95, { duck: d }); if (this.step % 33 === 0) this.emit('twang', ...SCREEN(M.x, M.y), 0.4); } }
      if (on(3)) this.emit('sorry', 764, 880); if (on(6.2) && g.giant) { this.throwToast(150, -60, g.giant.x - 170, -330, 1.1, { king: true, big: true }); this.emit('twang', 890, 900, 1); } if (on(4.5)) this.emit('dawn'); if (on(9.3)) this.emit('win', 960, 300); for (const q of [9.7, 12.2]) if (on(q)) this.emit('cheer', 700, 300); if (s > 9.4 && this.friends < 100 && this.step % 3 === 0) this.friends++;
      g.stepOnce(); this.toastStep(); if (s >= TIME.feast) { this.friends = 100; this.begin('outro'); }
    }
    outroStep(s, on) {
      const g = this.level, r = g.ringo, hop = (x, y, h, d) => { r.p = null; r.st = 'hop'; g.arc(r, x, y, h, d); this.emit('boing', ...SCREEN(r.x, r.y)); }; if (on(0.4)) this.emit('title', 1530, 200); for (const q of [2.4, 6.2]) if (on(q)) this.emit('cheer', 700, 300, 0.6);
      if (on(11.2)) hop(330, 0, 60, 0.6); if (on(12.3)) hop(228, F1 - 14, 150, 0.95); if (on(13.4)) { this.creak = this.t; g.shake(0.6); this.emit('creak', ...SCREEN(228, F1)); } if (on(14.4)) hop(228, F1 - 10, 90, 0.7); if (on(15.2)) { this.creak = this.t; g.shake(0.8); this.emit('creak', ...SCREEN(228, F1)); this.emit('uhoh', 760, 700); }
      if (r && r.st === 'hop' && r.p && g.ride(r)) r.st = 'sit'; g.lean = s > 13.4 ? 0.022 * smooth((s - 13.4) / 0.5) + (s > 15.2 ? 0.03 * smooth((s - 15.2) / 0.6) : 0) : 0; g.stepOnce(); if (s >= TIME.outro) this.phase = 'end';
    }

    /** Kamera zur Zeit t: jede Fahrt beginnt dort, wo die vorige gerade steht. */
    cameraAt(t = this.t) { let [x, y, z] = CAM.all; for (const [a, d, X, Y, Z] of this.cam) { if (t < a) break; const q = Math.min(1, (t - a) / d), s = q * q * q * (q * (6 * q - 15) + 10); x += (X - x) * s; y += (Y - y) * s; z += (Z - z) * s; } return { x, y, z }; }
    snapshot() {
      const g = this.view, name = { hook: 'Einstieg', meet: 'Alle 24', play: g ? (g.t < 0 ? 'Bau' : g.fellAt ? 'Einsturz' : 'Welle') : '', calm: 'Ruhe', twist: 'Wendung', feast: 'Fest', outro: 'Schluss', end: 'Ende' }[this.phase];
      return { phase: this.phase, part: name, lv: g ? g.lv : 0, men: g ? g.men.length : 24, ducks: g ? g.left : 0, friends: this.friends, broken: g ? g.stats.broken : 0, summary: 'Level 1 bis 5 fallen laut Drehbuch, Level 6 hält. Wege, Treffer und Schäden sind gerechnet.' };
    }
    checkInvariants() { const errors = []; for (const g of [this.pre, this.level]) if (g) errors.push(...g.errors()); return { ok: !errors.length, errors }; }
    stateHash() { return (fnv1a([this.phase, this.step, this.eventSeq, this.friends, this.pre ? this.pre.key() : '', this.level ? this.level.key() : ''].join('#')) >>> 0).toString(16).padStart(8, '0'); }
    setParam() {}
    destroy() {}
  }
  Object.assign(T, { Simulation, CAM, HOOK_FROM, SEATS });
})(typeof window !== 'undefined' ? window : globalThis);
