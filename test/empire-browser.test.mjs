// 4 Kingdoms, 3 Wars, 1 Emperor im Browser: jeder Teil zeichnet ohne Fehler, der Renderer verändert nichts, Sprung-Regel.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = (chapter) => ({ scenario: 'empire', seed: 1, params: { chapter }, video: { aspect: '16:9', resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: false } });

test('jeder Teil zeichnet, ohne die Simulation zu verändern', async () => {
  for (const [id, at] of [['intro', 2], ['war1', 24], ['war2', 24], ['war3', 24], ['crown', 8]]) {
    const { page, errors, info } = await openExportPage(browser, config(id));
    try {
      assert.deepEqual([info.scenario, info.width, info.height], ['empire', 1280, 720]);
      const r = await page.evaluate((at) => { exportAPI.simulate(at); const f = exportAPI.renderFrames(3, 0.7), a = exportAPI.hash(); exportAPI.restart(); exportAPI.simulate(at + 0.1); return { a, b: exportAPI.hash(), bytes: f[0].length, moved: f[0] !== f.at(-1), check: exportAPI.check() }; }, at);
      assert.equal(r.a, r.b, `${id}: Renderer verändert die Simulation`); assert.ok(r.moved && r.bytes > 20000, id); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  const { page, errors } = await openExportPage(browser, config('war3'));
  try {
    const r = await page.evaluate(() => { exportAPI.simulate(23); const run = exportAPI.renderFrames(30, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate(23 + 29 / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; });
    assert.equal(r.run, r.jump); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
