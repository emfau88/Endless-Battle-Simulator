// How Many Is Too Many im Browser: jede Welt zeichnet ohne Fehler, der Renderer verändert nichts, Sprung-Regel.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = (chapter, aspect = '16:9') => ({ scenario: 'toomany', seed: 1, params: { chapter }, video: { aspect, resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: false } });

test('jede Welt zeichnet, ohne die Simulation zu verändern', async () => {
  for (const id of ['bridge', 'trampoline', 'boat', 'balloon', 'dam', 'chonk']) {
    const { page, errors, info } = await openExportPage(browser, config(id));
    try {
      assert.deepEqual([info.scenario, info.width, info.height], ['toomany', 1280, 720]);
      const r = await page.evaluate(() => { exportAPI.simulate(14); const f = exportAPI.renderFrames(6, 0.7), a = exportAPI.hash(); exportAPI.restart(); exportAPI.simulate(14.2); return { a, b: exportAPI.hash(), bytes: f[0].length, moved: f[0] !== f.at(-1), check: exportAPI.check() }; });
      assert.equal(r.a, r.b, `${id}: Renderer verändert die Simulation`); assert.ok(r.moved && r.bytes > 20000, id); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  const { page, errors } = await openExportPage(browser, config('balloon'));
  try {
    const r = await page.evaluate(() => { const run = exportAPI.renderFrames(300, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate(299 / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; });
    assert.equal(r.run, r.jump); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
