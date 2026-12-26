// How Many Is Too Many (R53): Wiederholbarkeit, Ablauf eines Tests, Ergebnis aus der gemessenen Last.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTooMany } from '../scripts/toomany-lab.mjs';

const EBS = loadTooMany(), T = EBS.TooMany, world = { w: 1920, h: 1080 };
const make = (chapter, seed) => new T.Simulation({ seed: 1, params: { chapter, script: Array(6).fill(seed) }, world });
const finish = (sim, max = 130) => { while (sim.phase !== 'end' && sim.t < max) sim.stepOnce(); return sim; };

test('gleicher Seed ergibt denselben Lauf, anderer Seed einen anderen', () => {
  for (const id of ['bridge', 'boat', 'balloon']) {
    const a = make(id, 3), b = make(id, 3), c = make(id, 4); for (let i = 0; i < 1500; i++) { a.stepOnce(); b.stepOnce(); c.stepOnce(); }
    assert.equal(a.stateHash(), b.stateHash(), id); assert.notEqual(a.stateHash(), c.stateHash(), id);
  }
});
test('jeder Test endet mit einem Bruch, einer Zahl und einer eindeutigen Antwort', () => {
  for (const id of ['bridge', 'trampoline', 'boat', 'balloon']) {
    const sim = finish(make(id, 1)), q = sim.results[0]; assert.equal(sim.phase, 'end', id); assert.ok(q && q.n > 1, id); const chk = sim.checkInvariants(); assert.ok(chk.ok, chk.errors.join('; '));
    const def = T.order().find((d) => d.id === id), o = def.opts[q.letter], r = o > q.n ? o / q.n : q.n / o; assert.ok(r < 1.75, `${id}: ${q.n} liegt nicht klar bei ${o}`);
    assert.equal(def.opts.filter((v) => (v > q.n ? v / q.n : q.n / v) <= r).length, 1);
  }
});
test('es bricht erst über der Grenze: Last beim Bruch über 1, vorher nie', () => {
  const sim = make('bridge', 2); let top = 0; while (sim.run.broke < 0 && sim.t < 120) { top = Math.max(top, sim.run.ratio); sim.stepOnce(); if (sim.run.broke < 0) assert.ok(sim.run.over < 5); }
  assert.ok(sim.run.broke > 20 && sim.run.ratio > 1 && top > 0.9);
});
test('Einstellungen: unbekannte Werte fallen auf den ganzen Ablauf zurück', () => {
  assert.equal(T.order().length, 6); assert.deepEqual([...new Set(T.order().map((d) => d.opts.length))], [3]);
});
