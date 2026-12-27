// 8 Animals, 1 Mountain im Browser: Auftakt und Rennen zeichnen ohne Fehler, der Renderer verändert nichts, Sprung-Regel.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = (chapter) => ({ scenario: 'summit', seed: 101, params: { chapter, closeups: true }, video: { aspect: '16:9', resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: false } });

// Der mittlere Teil läuft in der Sprungprobe mit: Ohne Grafikkarte kostet jede neue Seite rund 40 s.
test('Auftakt und Schluss zeichnen, ohne die Simulation zu verändern', async () => {
  for (const [id, at] of [['intro', 3], ['finale', 18]]) {
    const { page, errors, info } = await openExportPage(browser, config(id));
    try {
      assert.deepEqual([info.scenario, info.width, info.height], ['summit', 1280, 720]);
      const r = await page.evaluate((at) => { exportAPI.simulate(at); const f = exportAPI.renderFrames(2, 0.7), a = exportAPI.hash(); exportAPI.restart(); exportAPI.simulate(at + 2 / 30); return { a, b: exportAPI.hash(), bytes: f[0].length, moved: f[0] !== f.at(-1), check: exportAPI.check() }; }, at);
      assert.equal(r.a, r.b, `${id}: Renderer verändert die Simulation`); assert.ok(r.moved && r.bytes > 20000, id); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Rennen: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe, die Simulation bleibt unberührt', async () => {
  const { page, errors } = await openExportPage(browser, config('race'));
  try {
    const r = await page.evaluate(() => { exportAPI.simulate(33); const f = exportAPI.renderFrames(3, 0.9), a = exportAPI.hash(), check = exportAPI.check(); exportAPI.restart(); exportAPI.simulate(33 + 2 / 30); const jump = exportAPI.renderFrames(1, 0.9).at(-1); return { first: f[0], run: f.at(-1), jump, a, b: exportAPI.hash(), check }; });
    assert.equal(r.run, r.jump); assert.notEqual(r.first, r.run); assert.equal(r.a, r.b, 'Renderer verändert die Simulation'); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
