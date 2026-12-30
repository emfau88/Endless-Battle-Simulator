// 8 Colors, 1 Cup (R61): faire Plätze, Wiederholbarkeit, Ablauf des ausgesuchten Laufs, sparsamer Ton. Rechnet ohne Bild.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { load } from '../scripts/colorcup-run.mjs';
import { ROOT } from '../lib/browser.mjs';

const C = load(), world = { w: 1920, h: 1080 }, make = (seed) => new C.Simulation({ seed, params: {}, world }); let SC = null;
globalThis.EBS.registerScenario = (s) => { SC = s; }; vm.runInThisContext(readFileSync(join(ROOT, 'src/scenarios/colorcup.js'), 'utf8'), { filename: 'colorcup.js' });

test('faire Plätze: jede Farbe steht in den acht Runden genau einmal auf jedem Platz', () => {
  for (const seed of [1, 2, 77]) { const { order } = make(seed); assert.equal(order.length, 8); for (let r = 0; r < 8; r++) assert.equal(new Set(order[r]).size, 8); for (let k = 0; k < 8; k++) assert.equal(new Set(order.map((o) => o[k])).size, 8, `Platz ${k}`); }
});
test('gleicher Seed ergibt denselben Lauf, anderer Seed einen anderen', () => {
  const run = (seed) => { const s = make(seed); while (s.t < 11) s.stepOnce(); return s.stateHash(); }; const a = run(3); assert.equal(a, run(3)); assert.notEqual(a, run(4));
});
test('nur Seed-Zufall, und die Zeichnung ruft keinen Zufall der Simulation ab', () => {
  for (const f of ['solver', 'stage', 'episode', 'art', 'renderer']) { const s = readFileSync(join(ROOT, `src/scenarios/colorcup/${f}.js`), 'utf8'); assert.ok(!/Math\.random|Date\.now/.test(s), f); if (f === 'art' || f === 'renderer') assert.ok(!/rng\.next\(/.test(s), f); }
});
test('ausgesuchter Lauf: Länge, Ergebnis, Leck, Auszählung und Ton', () => {
  const F = C.FINAL, sim = make(F.seed), ev = []; let seq = 0; while (sim.phase !== 'end' && sim.t < 600) { sim.stepOnce(); for (; seq < sim.eventSeq; seq++) ev.push({ ...sim.events[seq % 512] }); }
  assert.equal(sim.phase, 'end'); assert.ok(Math.abs(sim.t - F.endSec) < 1e-6, `Länge ${sim.t} statt ${F.endSec}: Regeln geändert? Lauf neu aussuchen`); assert.deepEqual(sim.final, F.final); const inv = sim.checkInvariants(); assert.ok(inv.ok, inv.errors.join('; '));
  const top = sim.final.slice().sort((a, b) => b - a); assert.ok(top[0] > top[1], 'Gleichstand'); assert.ok(sim.final.reduce((a, b) => a + b) >= C.CAP); assert.equal(sim.places[0], sim.final.indexOf(top[0])); assert.deepEqual(Array.from(sim.arrived), sim.final, 'Auszählung zeigt andere Zahlen');
  assert.ok(sim.leak0 > 1200 && sim.marks.plug > sim.marks.pop); assert.ok(sim.marks.duel < sim.marks.win); assert.equal(sim.chapterLog[0].t, 0);
  // Standzeiten sind übersprungen: Nach der letzten Bewegung einer Runde kommt die nächste zügig, und die Videouhr zählt nur gezeigte Bilder
  assert.ok(Math.abs(sim.t - sim.step / 60) < 1e-6 && sim.now - sim.t > 15, 'nichts übersprungen'); const rounds = sim.chapterLog.filter((c) => /^Round/.test(c.title)); assert.equal(rounds.length, 8); assert.ok(rounds[1].t < 20, 'Runde 2 beginnt zu spät');
  const plan = SC.createAudioMixPlan(ev, { cfg: { video: {} } }).events, on = ev.filter((e, i) => plan[i].gain > 0), loud = on.filter((e) => e.type !== 'pour'); assert.ok(ev.every((e) => C.AUDIO_EVENTS[e.type]), 'Ereignis ohne Klang');
  for (const e of loud) assert.ok(loud.filter((o) => o.step >= e.step && o.step - e.step <= 24).length <= 3, `zu dicht bei ${e.t}`); let last = 0; for (const e of on) { assert.ok(e.t - last < (e.t < sim.t - 21 ? 4.5 : 6.5), `stumm ab ${last.toFixed(1)} s`); last = e.t; }
  const p = SC.createExportPlan({ seed: F.seed, params: {}, video: { fps: 60 } }, world).advance(); assert.ok(p.done && Math.abs(p.durationSec - F.endSec) < 0.05);
});
