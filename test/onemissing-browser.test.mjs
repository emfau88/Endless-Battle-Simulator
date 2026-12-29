// 1 Marble Is Missing im Browser: gleiche Rechnung wie in Node, Sprung-Regel auch im Rücklauf, nahtlose Schleife, Mischplan.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { load } from '../scripts/eggdragon-lab.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = { scenario: 'onemissing', seed: 1, params: {}, video: { aspect: '9:16', resolution: 720, fps: 30, durationSec: 20, tempo: 1 }, view: { hud: true, camera: true } };

test('Browser und Node rechnen dieselben Bits; Zeichnen verändert die Simulation nicht', async () => {
  const O = load(['src/core.js', 'src/scenarios/knockout/detmath.js', ...['eggdragon', 'onemissing'].flatMap((d) => ['plan', 'solver', 'home', 'episode'].map((n) => `src/scenarios/${d}/${n}.js`))]).OneMissing, sim = new O.Simulation({ seed: 1, params: {}, world: { w: 1080, h: 1920 } }); while (sim.t < 3 - 1e-9) sim.stepOnce();
  const { page, errors, info } = await openExportPage(browser, config);
  try {
    assert.deepEqual([info.scenario, info.width, info.height], ['onemissing', 720, 1280]);
    const r = await page.evaluate(() => { exportAPI.simulate(2.8); const f = exportAPI.renderFrames(6, 0.7); return { a: exportAPI.hash(), moved: f[0] !== f.at(-1), bytes: f[0].length, check: exportAPI.check() }; });
    assert.equal(r.a, sim.stateHash()); assert.ok(r.moved && r.bytes > 30000); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  for (const n of [130, 400, 505, 590]) {   // Füllen, Flug des Herzens, Glas springt, Rücklauf
    const { page, errors } = await openExportPage(browser, config);
    try {
      const r = await page.evaluate((n) => { exportAPI.simulate((n - 24) / 30); const run = exportAPI.renderFrames(24, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate((n - 1) / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; }, n);
      assert.equal(r.run, r.jump, `Bild ${n}`); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Ton: ohne Musik, höchstens drei Klänge auf einmal, das Rauschen endet mit den Murmeln', async () => {
  const { page } = await openExportPage(browser, config);
  try {
    const { events, plan, music } = await page.evaluate(() => { const all = []; for (let i = 0; i < 21; i++) { exportAPI.simulate(1); all.push(...exportAPI.events(all.length ? all.at(-1).seq + 1 : 0)); } return { events: all, plan: exportAPI.audioMixPlan(all), music: !!EBS.scenarios?.onemissing?.audio?.background }; });
    assert.equal(music, false); const on = events.filter((e, i) => plan.events[i].gain > 0 && e.type !== 'pour'); assert.ok(on.length > 14); for (const e of on) assert.ok(on.filter((o) => Math.abs(o.step - e.step) <= 12).length <= 3, e.type); assert.ok(events.filter((e) => e.type === 'pour').every((e) => e.step < 8 * 60));
  } finally { await page.close(); }
});
