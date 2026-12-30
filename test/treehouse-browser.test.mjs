// 24 Marbles Build One Treehouse im Browser: gleiche Rechnung wie in Node, das Bild verändert nichts, Sprung-Regel.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { load, FILES } from '../scripts/treehouse-lab.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = (start = 'all') => ({ scenario: 'treehouse', seed: 1, params: { start }, video: { aspect: '16:9', resolution: 720, fps: 30, durationSec: 60, tempo: 1 }, view: { hud: true, camera: true } });

test('Browser und Node rechnen dieselben Bits; Zeichnen verändert die Simulation nicht', async () => {
  const T = load(FILES).Treehouse, sim = new T.Simulation({ seed: 1, params: { start: 'all' } }); for (let i = 0; i < 24 * 60; i++) sim.stepOnce();
  const { page, errors, info } = await openExportPage(browser, config());
  try {
    assert.deepEqual([info.scenario, info.width, info.height], ['treehouse', 1280, 720]);
    const r = await page.evaluate(() => { exportAPI.simulate(23.8); const f = exportAPI.renderFrames(6, 0.7); return { a: exportAPI.hash(), moved: f[0] !== f.at(-1), bytes: f[0].length, check: exportAPI.check() }; });
    assert.equal(r.a, sim.stateHash()); assert.ok(r.moved && r.bytes > 30000); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
// Einsturz mit Trümmern in Level 2, Handschuh und Riesenente in Level 5, Fest mit Tageszeitenwechsel am Schluss
for (const [start, sec] of [['L2', 41], ['L5', 50], ['end', 21]]) test(`Sprung-Regel ab ${start}: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe`, async () => {
  const { page, errors } = await openExportPage(browser, config(start));
  try {
    const r = await page.evaluate((n) => { exportAPI.simulate((n - 30) / 30); const run = exportAPI.renderFrames(30, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate((n - 1) / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; }, sec * 30);
    assert.equal(r.run, r.jump); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
