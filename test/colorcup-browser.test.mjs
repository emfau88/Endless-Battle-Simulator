// 8 Colors, 1 Cup im Browser: gleiche Rechnung wie in Node, Zeichnen verändert nichts, Sprung-Regel.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { load } from '../scripts/colorcup-run.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = { scenario: 'colorcup', seed: 1, params: {}, video: { aspect: '16:9', resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: true } };

test('Browser und Node rechnen dieselben Bits; Zeichnen verändert die Simulation nicht', async () => {
  const C = load(), sim = new C.Simulation({ seed: 1, params: {}, world: { w: 1920, h: 1080 } }); while (sim.t < 9 - 1e-9) sim.stepOnce();
  const { page, errors, info } = await openExportPage(browser, config);
  try {
    assert.deepEqual([info.scenario, info.width, info.height], ['colorcup', 1280, 720]);
    const r = await page.evaluate(() => { exportAPI.simulate(8.8); const f = exportAPI.renderFrames(6, 0.7); return { a: exportAPI.hash(), moved: f[0] !== f.at(-1), bytes: f[0].length, check: exportAPI.check() }; });
    assert.equal(r.a, sim.stateHash()); assert.ok(r.moved && r.bytes > 30000); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  for (const n of [70, 540, 900]) {   // Kamerafahrt am Anfang, Runde 1, Umbau und Runde 2
    const { page, errors } = await openExportPage(browser, config);
    try {
      const r = await page.evaluate((n) => { exportAPI.simulate((n - 45) / 30); const run = exportAPI.renderFrames(45, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate((n - 1) / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; }, n);
      assert.equal(r.run, r.jump, `Bild ${n}`); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
