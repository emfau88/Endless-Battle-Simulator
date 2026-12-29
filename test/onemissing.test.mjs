// 1 Marble Is Missing (R60): Lauf passt zur Endlage, Ablauf, Rücklauf endet im ersten Bild, sparsamer Ton.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../scripts/eggdragon-lab.mjs';

const part = (dir, names) => names.map((n) => `src/scenarios/${dir}/${n}.js`);
const EBS = load(['src/core.js', 'src/scenarios/knockout/detmath.js', ...part('eggdragon', ['plan', 'solver', 'home', 'episode']), ...part('onemissing', ['plan', 'solver', 'home', 'episode'])]), O = EBS.OneMissing, E = EBS.EggDragon;
const sim = new O.Simulation({ seed: 1, params: {}, world: { w: 1080, h: 1920 } }), seen = [], first = sim.shot(), counts = [sim.count]; let maxTau = 0, end = 0;
while (sim.phase !== 'end' && sim.t < 60) { const before = sim.eventSeq; sim.stepOnce(); for (let s = before; s < sim.eventSeq; s++) seen.push(sim.events[s % 512]); if (sim.phase === 'run') counts.push(sim.count); maxTau = Math.max(maxTau, sim.tau); end = sim.tau; }

test('Der Lauf ist wiederholbar und passt zur gespeicherten Endlage', () => {
  const { probe, hash, data } = O.FINAL, m = new O.Machine({ seed: 1 }); for (let i = 0; i < probe.frames; i++) m.step(); assert.equal(m.hash(), probe.hash, 'Physik oder Bauplan geändert: scripts/onemissing-run.mjs --write-home ausführen');
  while (m.frame < O.FINAL.frames) m.step(); assert.equal(m.hash(), hash); assert.equal(Buffer.from(data, 'base64').length, 4 * O.start().ids.length); assert.equal(m.n, E.N - 1);
});
test('Alle 14.999 Murmeln kommen an, bevor es heißt, dass eine fehlt; keine verlässt das Glas', () => {
  assert.equal(sim.phase, 'end'); assert.equal(sim.m.home, 14999); assert.ok(sim.checkInvariants().ok, sim.checkInvariants().errors.join('; '));
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1]); assert.equal(counts[Math.round(O.T.FULL * 60) + 2], 14999); assert.equal(counts.at(-1), 15000);
});
test('Drehbuch: Reihenfolge stimmt, Länge zwischen 20 und 25 Sekunden', () => {
  const want = ['title', 'ask', 'tick', 'missing', 'bark', 'yawn', 'found', 'kick', 'click', 'beat', 'crack', 'eyes', 'glass', 'roar', 'cheer', 'win', 'back'], types = seen.map((e) => e.type); let at = -1; for (const w of want) { const i = types.indexOf(w, at + 1); assert.ok(i > at, `${w} fehlt oder kommt zu früh`); at = i; } assert.ok(O.T.END >= 20 && O.T.END <= 25);
});
test('Der Rücklauf endet genau im ersten Bild: gleiche Murmeln, gleicher Zählerstand', () => {
  assert.ok(maxTau > O.T.ROAR + 1); assert.equal(end, 0); assert.equal(sim.count, counts[0]); assert.deepEqual(sim.tape[0].p, first.p); assert.ok(sim.tape.length * O.TAPE >= O.T.FULL * 60);
});
