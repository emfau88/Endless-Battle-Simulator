/* CATS VS DOGS · Ablauf (R56, C4): Vorgriff auf das Duell am Ende, das ganze Spiel, Siegerbild mit Platz für zwei Videokarten.
 *
 * Der Vorgriff ist echt: Dasselbe Spiel (gleicher Seed) läuft still bis zum Duell der Strahlen und zeigt davon vier Sekunden.
 * Danach beginnt es von vorn und kommt später genau dort wieder an. */
(function (global) {
  'use strict';
  const EBS = global.EBS, X = EBS.CatsDogs, { DT, C, Game } = X, HOOK = 4.2, WIN = 21.5, NAME = ['CATS', 'DOGS'];
  const START = { all: 0, room: C.ROOM - 3, moon: C.MOON - 3 };

  class Simulation {
    constructor({ seed, params }) {
      this.seed = seed; this.params = { ...params }; this.t = 0; this.step = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = []; this.at0 = 0; this.phase = 'hook'; this.u = 0; this.chapterLog.push({ t: 0, title: 'The garden: box vs kennel' });
      this.game = new Game({ seed, hear: (...a) => this._hear(...a) }); this.pre = null;
      const from = this.params.start; if (from === 'all') { this.pre = new Game({ seed, hear: (...a) => this.phase === 'hook' && this.u > 0 && this._hear(...a) }); while (this.pre.phase === 'run' && !this.pre.duel && this.pre.t < 560) this.pre.stepOnce(); for (let i = 0; i < 100; i++) this.pre.stepOnce(); }
      else { const g = this.game, hear = g.hear; g.hear = () => {}; if (from === 'win') while (g.phase !== 'done' && g.t < 900) g.stepOnce(); else while (g.t < START[from]) g.stepOnce(); g.hear = hear; this._phase(from === 'win' ? 'win' : 'run'); }
    }
    /** Das Spiel, das gerade zu sehen ist. */
    get view() { return this.phase === 'hook' ? this.pre : this.game; }
    _hear(type, x, y, p) { const i = this.eventSeq % this.events.length; this.events[i] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, p }; this.eventSeq++; }
    _phase(p) { this.phase = p; this.u = 0; if (p === 'win') { this.chapterLog.push({ t: this.t, title: 'The winner' }); this._hear('win', 560, 600, 1); } }
    stepOnce() {
      if (this.phase === 'end') return; this.step++; this.t = this.step * DT; this.u += DT; const g = this.view;
      if (this.phase === 'hook') { g.stepOnce(); if (this.u >= HOOK - 1e-9) { this.pre = null; this._phase('run'); } return; }
      if (this.phase === 'run') { const last = g.notes.at(-1); g.stepOnce(); const q = g.notes.at(-1); if (q !== last && q.t === g.t) { if (q.k === 'place') this.chapterLog.push({ t: this.t, title: q.w === 'room' ? 'The living room' : 'The moon' }); if (q.k === 'last') this.chapterLog.push({ t: this.t, title: 'Last chance!' }); } if (g.phase === 'done') this._phase('win'); return; }
      const at = (sec) => this.u >= sec && this.u - DT < sec; if (at(0.5) || at(2.6) || at(5.4) || at(9)) this._hear('confetti', 560, 300, 1); for (const q of [1.4, 7.2, 12.6, 17.4]) if (at(q)) this._hear(g.winner ? 'bark' : 'meow', 560, 700, 1); if (Math.floor(this.u * 3.4 / Math.PI) > Math.floor((this.u - DT) * 3.4 / Math.PI)) this._hear('hop', 560, 960, 1); if (at(3.6)) this._hear(g.winner ? 'meow' : 'bark', 1100, 900, 0.5);
      if (this.u >= WIN) this.phase = 'end';
    }
    snapshot() {
      const g = this.game, [a, b] = g.sides, title = { hook: 'Einstieg', run: { yard: 'Garten', room: 'Wohnzimmer', moon: 'Mond' }[g.world], win: 'Siegerbild', end: 'Ende' }[this.phase];
      return { phase: this.phase, title, hp: [Math.round(a.hp), Math.round(b.hp)], lv: [a.lv, b.lv], leads: g.leads, winner: g.winner, summary: this.phase === 'hook' ? 'Vier Sekunden Vorgriff auf das Duell, dann beginnt das Spiel.' : g.winner >= 0 ? `${NAME[g.winner]} gewinnen mit ${Math.round(g.sides[g.winner].hp)} von ${C.HP} Leben.` : `Katzen Stufe ${a.lv}, Hunde Stufe ${b.lv}. Wer gewinnt, entscheidet der Lauf.` };
    }
    checkInvariants() { const errors = this.game.errors(); if (this.pre) errors.push(...this.pre.errors()); return { ok: !errors.length, errors }; }
    stateHash() { const h = EBS.util.fnv1a([this.phase, this.step, this.game.key(), this.pre ? this.pre.key() : ''].join('#')); return (h >>> 0).toString(16).padStart(8, '0'); }
    setParam() {}
    destroy() {}
  }
  Object.assign(X, { Simulation, HOOK, WIN, NAME });
})(typeof window !== 'undefined' ? window : globalThis);
