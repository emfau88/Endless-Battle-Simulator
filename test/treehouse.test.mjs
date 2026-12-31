// 24 Marbles Build One Treehouse (R62): Wiederholbarkeit, Drehbuch der sechs Level, Wendung, ruhige Kamera, sparsamer Ton.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../lib/browser.mjs';
import { load, FILES } from '../scripts/treehouse-lab.mjs';

const EBS = load(FILES); let def = null; EBS.registerScenario = (d) => { def = d; };
new Function('EBS', readFileSync(join(ROOT, 'src/scenarios/treehouse.js'), 'utf8'))(EBS);
const T = EBS.Treehouse;
/** Ganzer Lauf mit allen Ereignissen; seen: Zustand am Ende jedes Levels. */
function play(seed, start = 'all') {
  const sim = new T.Simulation({ seed, params: { start } }), events = [], seen = {}, cams = []; let seq = 0;
  while (sim.phase !== 'end') { sim.stepOnce(); assert.ok(sim.t < 1200, 'Ablauf endet nicht'); for (; seq < sim.eventSeq; seq++) events.push({ ...sim.events[seq % 512] }); if (sim.phase === 'play') seen[sim.level.lv] = { parts: sim.level.parts, men: sim.level.men.length }; cams.push(sim.cameraAt()); if (sim.step % 120 === 0) { const r = sim.checkInvariants(); assert.ok(r.ok, r.errors.join(', ')); } }
  return { sim, events, seen, cams };
}
const one = play(1);

test('gleicher Seed ergibt denselben Lauf, ein anderer nicht', () => {
  const again = play(1); assert.equal(again.sim.stateHash(), one.sim.stateHash()); assert.equal(again.events.length, one.events.length); assert.notEqual(play(2).sim.stateHash(), one.sim.stateHash());
});
test('Länge 6 bis 7 Minuten, elf Kapitel', () => {
  assert.ok(one.sim.t > 360 && one.sim.t < 420, `${one.sim.t.toFixed(1)} s`); assert.equal(one.sim.chapterLog.length, 11);
});
test('Drehbuch: Level 1 bis 5 fallen, Level 6 hält, je Level vier Murmeln mehr', () => {
  for (const { seen } of [one, play(3)]) for (let lv = 1; lv <= 6; lv++) {
    const L = seen[lv], standing = L.parts.filter((p) => p.gone === null).length; assert.equal(L.men, 4 * lv); if (lv < 6) assert.equal(standing, 0, `Level ${lv}: ${standing} Teile stehen noch`); else assert.ok(standing > L.parts.length / 2, `Level 6: nur ${standing} Teile stehen`);
  }
});
test('Wendung in fester Reihenfolge, am Ende sind 100 Enten Freunde', () => {
  assert.equal(one.sim.friends, 100); let at = -1; for (const w of ['hush', 'door', 'bread', 'gasp', 'sorry', 'dawn', 'kingyum', 'win', 'uhoh']) { const i = one.events.findIndex((e, k) => k > at && e.type === w); assert.ok(i > at, `${w} fehlt oder kommt zu früh`); at = i; }
});
test('Kamera: langsam und ohne Sprung', () => {
  for (let i = 1; i < one.cams.length; i++) { const a = one.cams[i - 1], b = one.cams[i], t = i / 60; if ([T.TIME.hook, T.TIME.hook + T.TIME.meet].some((c) => Math.abs(t - c) < 0.2)) continue; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 6 && Math.abs(a.z - b.z) < 0.02, `Sprung bei ${t.toFixed(1)} s`); }
});
test('Ton: jedes Ereignis hat einen Klang, jede Datei ist da, nichts wiederholt sich zu schnell', async () => {
  const A = def.audio.events; for (const e of one.events) assert.ok(A[e.type], `${e.type} ohne Klang`); for (const k of Object.values(A)) for (const s of k.samples) await access(join(ROOT, 'assets/audio', s + '.ogg'));
  const plan = def.createAudioMixPlan(one.events, { cfg: { video: {} } }), on = one.events.filter((e, i) => plan.events[i].gain > 0), last = {}; assert.equal(plan.events.length, one.events.length); assert.ok(on.length < 520, `${on.length} Klänge`);
  for (const e of on) { if (last[e.type] !== undefined) assert.ok(e.step - last[e.type] >= A[e.type].minGap * 60 - 1e-9, `${e.type} zu dicht`); last[e.type] = e.step; }
  for (let i = 0; i < on.length; i++) assert.ok(on.filter((e) => e.step >= on[i].step && e.step < on[i].step + 60).length <= 7, `zu voll bei ${on[i].t.toFixed(1)} s`);
  for (let i = 1; i < plan.bed.length; i++) assert.ok(plan.bed[i][0] >= plan.bed[i - 1][0]);
});
