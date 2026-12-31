// Ball Drop (R64): Countdown auf die Sekunde, genau 2.027 Murmeln, nahtlose Schleife.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBallDrop } from '../scripts/balldrop-lab.mjs';

const B = loadBallDrop().BallDrop, make = (seed) => new B.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } });
function run(seed) { const sim = make(seed), seen = [], bad = []; while (sim.phase !== 'end' && sim.t < 40) { const from = sim.eventSeq; sim.stepOnce(); for (let s = from; s < sim.eventSeq; s++) seen.push(sim.events[s % 256]); if (sim.step % 10 === 0) bad.push(...sim.checkInvariants().errors); } return { sim, seen, bad }; }
const X = run(1);

test('Der Countdown geht nach der Uhr: Boden 10 bis 2 brechen genau im Sekundentakt, der Stahl erst nach dem Sprung', () => {
  const at = X.seen.filter((e) => /^break/.test(e.type)); assert.deepEqual(at.map((e) => e.type), [10, 9, 8, 7, 6, 5, 4, 3, 2].map((n) => 'break' + n)); at.forEach((e, i) => { if (i) assert.equal(e.step - at[i - 1].step, 60); });
  assert.equal(X.seen.filter((e) => e.type === 'count').length, 10); const s = (t) => X.seen.find((e) => e.type === t).step; assert.ok(s('clang') > at.at(-1).step && s('flop') > s('jump') && s('steel') > s('flop') && s('burst') > s('steel') && s('win') > s('burst'));
});
test('Kugel liegt auf jedem Boden auf und bleibt bis zum Platzen im Bild', () => {
  const sim = make(1); for (let n = 10; n >= 1; n--) assert.ok(Math.abs(sim.ball(B.breakAt(n) - 0.055).y + B.R - B.floorY(n)) < 3, `Boden ${n}`); for (let u = 0; u < B.A.BURST; u += 1 / 60) { const y = sim.ball(u).y - sim.camera(u); assert.ok(y > 500 && y < 1420, `${u}: ${y}`); }
});
test('Genau 2.027 Murmeln, jede auf einem eigenen Platz der Jahreszahl und im Bild', () => {
  const { sim } = X; assert.equal(sim.m.length, 2027); assert.equal(new Set(sim.m.map((m) => m.tx.toFixed(2) + '|' + m.ty.toFixed(2))).size, 2027); const cam = sim.camera(B.A.READ);
  for (const m of sim.m) { const [x, y] = sim.at(m, B.A.READ - B.A.BURST); assert.ok(Math.abs(x - m.tx) < 0.01 && Math.abs(y - m.ty) < 0.01); assert.ok(x > 40 && x < 1040 && y - cam > 520 && y - cam < 980); const [a, b] = sim.at(m, 0); assert.ok(Math.hypot(a - B.CX, b - B.GROUND + B.R) < B.R); }
});
test('Ende gleich Anfang, Länge zwischen 20 und 25 Sekunden, gleicher Seed gleicher Lauf', () => {
  assert.deepEqual(X.bad, []); assert.ok(X.sim.t >= 20 && X.sim.t <= 25, String(X.sim.t)); assert.ok(Math.abs(X.sim.camera(B.A.END) - X.sim.camera(0)) < 1e-6); assert.equal(run(1).sim.stateHash(), X.sim.stateHash()); assert.notEqual(run(2).sim.stateHash(), X.sim.stateHash());
});
