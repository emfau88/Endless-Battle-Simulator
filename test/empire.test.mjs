// 4 Kingdoms, 3 Wars, 1 Emperor (R54): Wiederholbarkeit, Kronenregel, Ungeheuer, ausgesuchter Ablauf, Klänge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url), env = vm.createContext({ console }); env.window = env;
for (const f of ['core', 'canvas-scene', 'scenarios/territory/simulation', 'scenarios/territory/episode', 'scenarios/empire/war', 'scenarios/empire/episode', 'scenarios/empire']) vm.runInContext(readFileSync(new URL(`src/${f}.js`, root), 'utf8'), env, { filename: f });
const E = env.EBS.Empire, make = (chapter, script = E.SCRIPT) => new E.Simulation({ seed: 1, params: { chapter, script }, world: { w: 1920, h: 1080 } }), plain = (v) => JSON.parse(JSON.stringify(v));
const war = (map, seed, max = 420) => { const w = E.newWar(map, seed); while (w.phase === 'running' && w.time < max) w.step(0.1); return w; };

test('gleicher Seed ergibt denselben Krieg, anderer Seed einen anderen', () => {
  for (const map of [0, 1, 2]) { const run = (seed) => { const w = E.newWar(map, seed); for (let i = 0; i < 700; i++) w.step(0.1); return JSON.stringify([w.counts(), w.tiles.map((t) => [t.owner, Math.round(t.units * 1e6)])]); }; assert.equal(run(5), run(5), `Karte ${map}`); assert.notEqual(run(5), run(6), `Karte ${map}`); }
});
test('Kronen: 3, 2, 1, 0 nach Überlebensdauer; bei Gleichstand entscheidet der letzte Krieg', () => {
  const r = (no, order) => ({ no, order }); assert.deepEqual(plain(E.standings([r(1, [2, 1, 3, 0])]).pts), [0, 2, 3, 1]);
  const t = E.standings([r(1, [3, 2, 1, 0]), r(2, [0, 1, 2, 3])]); assert.deepEqual(plain(t.pts), [3, 3, 3, 3]); assert.deepEqual(plain(t.order), [0, 1, 2, 3]);
});
test('Ausgesuchter Ablauf: Gleichstand nach zwei Kriegen, der letzte Krieg krönt, Länge 12 bis 14 Minuten', () => {
  const sim = make('all'); let tied = null, bad = []; while (sim.phase !== 'end' && sim.t < 1500) { sim.stepOnce(); if (sim.results.length === 2 && !tied) tied = plain(sim.table.pts); if (sim.step % 600 === 0) { const c = sim.checkInvariants(); if (!c.ok) bad.push(...c.errors); } }
  assert.equal(sim.phase, 'end'); assert.deepEqual(bad, []); assert.deepEqual(tied, [3, 3, 3, 3]); assert.ok(sim.t > 720 && sim.t < 840, `${sim.t} s`); assert.equal(sim.results.length, 3); assert.equal(sim.table.order[0], sim.results[2].order[0]); assert.equal(sim.chapterLog.length, 5); assert.equal(sim.chapterLog[0].t, 0);
  assert.ok(sim.results[0].falls[0].time < 90, 'Das erste Reich fällt früh');
});
test('Jede Karte hat ihr Ungeheuer, und es greift wirklich ein', () => {
  const kinds = [['trample', 'herd'], ['ice', 'kraken'], ['burn', 'dragon']]; for (const [map, [k, monster]] of kinds.entries()) { const w = E.newWar(map, 7); assert.equal(w.map.monster, monster); let seen = 0; for (let i = 0; i < 500; i++) { w.step(0.1); seen = Math.max(seen, w.fx.filter((q) => q.k === k).length); } assert.ok(seen > 0, monster); }
  assert.ok(war(0, E.SCRIPT[0]).phase === 'finished');
});
test('Einstellungen: Unbekanntes fällt auf den ganzen Ablauf zurück; alle Klangdateien sind da', () => {
  assert.deepEqual(plain(E.normalizeParams({ chapter: 'quatsch', script: [1] })), plain({ chapter: 'all', script: E.SCRIPT })); assert.deepEqual(plain(E.normalizeParams({ chapter: 'war2', script: [1, 2, 3] })), { chapter: 'war2', script: [1, 2, 3] });
  const kit = JSON.parse(readFileSync(new URL('assets/audio/MARBLE_KIT_AUDIO.json', root), 'utf8')); for (const [id, e] of Object.entries(E.AUDIO_EVENTS)) for (const s of e.samples) { assert.ok(existsSync(new URL(`assets/audio/${s}.ogg`, root)), `${id}: ${s}`); assert.ok(JSON.stringify(kit).includes(s), s); }
});
