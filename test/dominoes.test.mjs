// 1 Marble vs 1,000 Dominoes (R66): genau 1.000 wachsende Steine, richtige Geometrie, der letzte trifft mit dem Loch, nahtlose Schleife.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadDominoes } from '../scripts/dominoes-lab.mjs';

const D = loadDominoes().Dominoes, { A, S, T, N } = D, make = (seed) => new D.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } });
function run(seed, end = 40) { const sim = make(seed), seen = [], bad = []; let most = 0; while (sim.phase !== 'end' && sim.t < end) { const from = sim.eventSeq; sim.stepOnce(); for (let s = from; s < sim.eventSeq; s++) seen.push(sim.events[s % 256]); if (sim.step % 20 === 0) bad.push(...sim.checkInvariants().errors); most = Math.max(most, sim.fallen); } return { sim, seen, bad, most }; }
const X = run(1);

test('Es sind genau 1.000 Steine, jeder größer als der vorige, von 4,5 cm bis 6,4 m', () => {
  assert.equal(S.length, 1000); for (let i = 1; i < N; i++) assert.ok(S[i].h > S[i - 1].h, `Stein ${i + 1}`); assert.ok(Math.abs(S[0].h - 0.045) < 1e-6 && S[N - 1].h === 6.4);
});
test('Die Kette passt zusammen: jeder Stein erreicht den nächsten, keiner steckt im anderen', () => {
  for (let i = 0; i < N - 1; i++) { const free = S[i].gap - D.TH * S[i + 1].h; assert.ok(free > 0.2 * S[i].h && free < 0.7 * S[i].h, `Abstand ${i + 1}: ${free / S[i].h}`); }
  // Abstand zwischen benachbarten Windungen: kein Stein berührt eine andere Windung.
  for (let i = 0; i < D.FIRST_BIG; i += 3) for (let j = i + 40; j < D.FIRST_BIG; j += 3) assert.ok(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > 1.2 * S[j].h, `${i + 1} und ${j + 1}`);
});
test('Alle fallen der Reihe nach, keiner kippt auf dem Hinweg zurück', () => {
  for (let i = 1; i <= N; i++) assert.ok(T[i] > T[i - 1]); let last = D.angles(A.HIT).out.slice(); for (let q = A.HIT; q <= A.SLAM; q += 1 / 30) { const { out, front } = D.angles(q); for (let i = 0; i < N; i++) assert.ok(out[i] >= last[i] - 1e-6, `Stein ${i + 1} bei ${q.toFixed(2)} s`); for (let i = front + 1; i < N; i++) assert.equal(out[i], 0); last = out.slice(); }
  assert.equal(X.most, N); assert.deepEqual(X.bad, []);
});
test('Der letzte Stein fällt mit seinem Loch genau um die Murmel und die ganze Rampe', () => {
  const s = S[N - 1], r = D.HOLE.r * s.h, x = s.x + s.dx * D.HOLE.at * s.h, z = s.z + s.dz * D.HOLE.at * s.h, m = D.marble(A.SLAM), a = S[0], b = D.RAMP.top - 0.04; assert.ok(Math.hypot(m.x - x, m.z - z) + D.MR < r - 0.2);
  for (const w of [-0.05, 0.05]) assert.ok(Math.hypot(a.x + a.dx * b - a.dz * w - x, a.z + a.dz * b + a.dx * w - z) < r - 0.02, 'Rampe ragt unter den Stein');
});
test('Ende gleich Anfang: alle Steine stehen, die Murmel liegt wieder oben', () => {
  assert.ok(X.sim.t >= 20 && X.sim.t <= 25, String(X.sim.t)); assert.ok(D.angles(D.chainTime(A.END)).out.every((v) => v === 0)); const p = D.marble(D.chainTime(A.END)), q = D.marble(0); assert.ok(Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9);
});
test('Der Zufall wählt nur Farben: gleicher Seed gleicher Lauf, anderer Seed gleiche Kette', () => { const h = (s) => run(s, 6).sim; assert.equal(h(1).stateHash(), h(1).stateHash()); assert.notEqual(h(1).stateHash(), h(2).stateHash()); assert.equal(h(1).fallen, h(2).fallen); });
test('Das Rattern in den Klangdateien gehört zu genau diesen Fallzeiten', () => {
  const m = JSON.parse(readFileSync(new URL('../assets/audio/DOMINO_AUDIO.json', import.meta.url), 'utf8')); assert.equal(m.chunks, D.chunks); assert.equal(m.chunkSeconds, D.CHUNK); assert.ok(Math.abs(m.lastHit - A.LASTHIT) < 1e-3, 'Zeiten geändert: node scripts/build-domino-audio.mjs');
});
