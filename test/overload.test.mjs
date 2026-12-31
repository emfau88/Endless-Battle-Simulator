// Wake Up CHONK (R63): ehrliche Zahlen, Reihenfolge, nahtlose Schleife, keine verlorene Murmel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadOverload } from '../scripts/overload-lab.mjs';

const O = loadOverload().Overload;
function run(seed) {
  const sim = new O.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } }), first = sim.cur.key(), seen = [], bad = []; let most = 0;
  while (sim.phase !== 'end' && sim.t < 40) { const from = sim.eventSeq; sim.stepOnce(); for (let s = from; s < sim.eventSeq; s++) seen.push(sim.events[s % 512]); const c = sim.step % 10 ? { ok: true } : sim.checkInvariants(); if (!c.ok) bad.push(...c.errors); if (sim.main.broke < 0) most = Math.max(most, sim.main.w.on.filter((o, i) => !o && sim.main.w.c[i] < 100).length); }
  return { sim, first, seen, bad, most };
}
const A = run(21);

test('Jeder Boden bricht erst, wenn mehr Murmeln auf ihm liegen, als er trägt; CHONK wacht genau bei seiner Zahl auf', () => {
  const r = A.sim.main; assert.equal(A.sim.phase, 'end'); assert.deepEqual([...r.nums, r.count], [39, 103, 205, 382]); r.nums.forEach((n, k) => assert.ok(n >= r.caps[k], `Boden ${k}`)); assert.equal(r.count, r.caps[3]); assert.equal(r.n, r.count);
});
test('Keine Murmel geht verloren, bevor CHONK alles hinauspustet; danach ist der Schacht leer', () => {
  assert.deepEqual(A.bad, []); assert.equal(A.most, 0); const r = A.sim.main; assert.equal(r.w.on.filter(Boolean).length, 0); assert.equal(r.fly.length, r.w.x.length); for (const f of r.fly) { const [x, y] = r.at2(f); assert.ok(y > 1930 || x < -13 || x > 1093, 'Murmel noch im letzten Bild'); }
});
test('Das Ende ist genau der Anfang, Länge zwischen 20 und 25 Sekunden', () => {
  assert.equal(A.sim.cur.key(), A.first); assert.ok(A.sim.t >= 20 && A.sim.t <= 25, String(A.sim.t));
});
test('Reihenfolge der Ereignisse; gleicher Seed gleicher Lauf, anderer Seed andere Zahlen', () => {
  const types = A.seen.map((e) => e.type); let at = -1; for (const w of ['title', 'paper', 'cookie', 'ice', 'peek', 'single', 'hush', 'eyes', 'meow', 'stamp', 'yawn', 'floors']) { const i = types.indexOf(w, at + 1); assert.ok(i > at, `${w} fehlt oder kommt zu früh`); at = i; }
  assert.equal(types.filter((t) => t === 'single').length, O.SINGLES); const b = run(21), c = run(4); assert.equal(b.sim.stateHash(), A.sim.stateHash()); assert.notDeepEqual([...c.sim.main.nums, c.sim.main.count], [39, 103, 205, 382]); assert.equal(c.sim.cur.key(), c.first);
});
