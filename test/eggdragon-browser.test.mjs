// Egg Into a Dragon im Browser: gleiche Rechnung wie in Node, das Bild verändert nichts, Sprung-Regel, Mischplan.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { load, FILES } from '../scripts/eggdragon-lab.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = (start = 'all') => ({ scenario: 'eggdragon', seed: 1, params: { start }, video: { aspect: '16:9', resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: true } });

test('Browser und Node rechnen dieselben Bits; Zeichnen verändert die Simulation nicht', async () => {
  const E = load(FILES).EggDragon, sim = new E.Simulation({ seed: 1, params: { start: 'all' }, world: { w: 1920, h: 1080 } }); while (sim.t < 14 - 1e-9) sim.stepOnce();
  const { page, errors, info } = await openExportPage(browser, config());
  try {
    assert.deepEqual([info.scenario, info.width, info.height], ['eggdragon', 1280, 720]);
    const r = await page.evaluate(() => { exportAPI.simulate(13.8); const f = exportAPI.renderFrames(6, 0.7); return { a: exportAPI.hash(), moved: f[0] !== f.at(-1), bytes: f[0].length, check: exportAPI.check() }; });
    assert.equal(r.a, sim.stateHash()); assert.ok(r.moved && r.bytes > 30000); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  for (const [start, n] of [['all', 200], ['finale', 700]]) {
    const { page, errors } = await openExportPage(browser, config(start));
    try {
      const r = await page.evaluate((n) => { exportAPI.simulate((n - 60) / 30); const run = exportAPI.renderFrames(60, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate((n - 1) / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; }, n);
      assert.equal(r.run, r.jump, start); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Ton: höchstens drei Klänge auf einmal, nichts wiederholt sich dicht, vor dem Aufwachen schweigt die Musik', async () => {
  const { page } = await openExportPage(browser, config('finale'));
  try {
    const { events, plan } = await page.evaluate(() => { const all = []; for (let i = 0; i < 56; i++) { exportAPI.simulate(1); all.push(...exportAPI.events(all.length ? all.at(-1).seq + 1 : 0)); } return { events: all, plan: exportAPI.audioMixPlan(all) }; });
    const on = events.filter((e, i) => plan.events[i].gain > 0 && e.type !== 'pour'); assert.ok(on.length > 12); for (const e of on) { assert.ok(on.filter((o) => Math.abs(o.step - e.step) <= 12).length <= 3); assert.ok(on.filter((o) => o.type === e.type && o.seq !== e.seq && Math.abs(o.step - e.step) < 24).length === 0, e.type); }
    const click = events.find((e) => e.type === 'click').step / 60, i = plan.bed.findIndex(([t, g]) => t > click && g === 0); assert.ok(i > 0 && plan.bed.at(-1)[1] > 1);
  } finally { await page.close(); }
});
