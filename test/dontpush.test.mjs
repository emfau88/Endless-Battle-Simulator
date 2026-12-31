// Don't Push It, CHONK! (R65): vier Stupser, ehrlich gezählter Fang, nahtlose Schleife.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDontPush } from '../scripts/dontpush-lab.mjs';

const D = loadDontPush().DontPush, { A } = D, make = (seed) => new D.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } });
function run(seed, end = 40) { const sim = make(seed), seen = [], bad = [], top = {}; const start = { pawX: sim.pawX, x: sim.chonk.x, y: sim.chonk.y, item: { ...sim.item } }; while (sim.phase !== 'end' && sim.t < end) { const from = sim.eventSeq; sim.stepOnce(); for (let s = from; s < sim.eventSeq; s++) seen.push(sim.events[s % 256]); if (sim.step % 10 === 0) bad.push(...sim.checkInvariants().errors); if (sim.t > A.BURST) { top.chonk = Math.min(top.chonk ?? 9e9, sim.chonk.y); top.pip = Math.min(top.pip ?? 9e9, sim.pip.shown); } } return { sim, seen, bad, top, start }; }
const X = run(1), at = (t) => X.seen.find((e) => e.type === t)?.step;

test('Reihenfolge: stupsen, fallen, zählen; die Säule kippt erst nach dem kleinen Stups', () => {
  const o = ['push', 'drop', 'land', 'no', 'pour2', 'creak', 'pour3', 'thud', 'heave', 'phew', 'tilt', 'burst', 'flood', 'oops', 'flush', 'sweep'].map((t) => [t, at(t)]);
  o.forEach(([t, s], i) => { assert.ok(s > 0, `${t} fehlt`); if (i) assert.ok(s > o[i - 1][1], `${t} kommt nicht nach ${o[i - 1][0]}`); }); assert.equal(X.seen.filter((e) => e.type === 'score').length, 4);
});
test('Der Fang ist gezählt, nicht behauptet: 1 von 1, die meisten von 50 und 500, fast nichts von 5.000', () => {
  const [a, b, c, d] = X.sim.caught; assert.equal(a, 1); assert.ok(b >= 25 && b <= 50, `50: ${b}`); assert.ok(c >= 300 && c <= 500, `500: ${c}`); assert.ok(d > 0 && d < 100, `5.000: ${d}`);
  const sim = make(1); while (sim.t < A.DONE2 - 1e-9) sim.stepOnce(); const n = sim.w.tag.filter((k) => k === 2).length; assert.equal(n, 50);
  while (sim.t < A.POKE3 - 1e-9) sim.stepOnce(); assert.equal(sim.w.tag.filter((k) => k === 3).length, 500); while (sim.t < A.BURST + 0.1) sim.stepOnce(); assert.equal(sim.w.tag.filter((k) => k === 4).length, 5000);
});
test('Die Flut hebt beide an und bleibt im Bild', () => { assert.ok(X.top.chonk > 380 && X.top.chonk < D.TY - D.CR - 80, String(X.top.chonk)); assert.ok(X.top.pip > 560 && X.top.pip < 1100, String(X.top.pip)); });
test('Ende gleich Anfang: alle Murmeln weg bis auf die erste, CHONK und Pfote wie im ersten Bild', () => {
  const { sim, start } = X; assert.deepEqual(X.bad, []); assert.ok(sim.t >= 20 && sim.t <= 25, String(sim.t)); const left = []; for (let i = 0; i < sim.w.x.length; i++) if (sim.w.on[i] && sim.w.y[i] < D.FLOOR + 24) left.push(i);
  assert.deepEqual(left, [sim.first]); assert.ok(Math.abs(sim.w.x[sim.first] - start.item.x) < 2 && Math.abs(sim.w.y[sim.first] - start.item.y) < 2); assert.ok(Math.abs(sim.pawX - start.pawX) < 2 && Math.abs(sim.chonk.x - start.x) < 2 && Math.abs(sim.chonk.y - start.y) < 1);
});
test('Gleicher Seed, gleicher Lauf; anderer Seed, anderer Lauf', () => { const h = (s) => run(s, 8).sim.stateHash(); assert.equal(h(1), h(1)); assert.notEqual(h(1), h(2)); });
