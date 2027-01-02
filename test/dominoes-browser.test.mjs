// 1 Marble vs 1,000 Dominoes im Browser: gleiche Rechnung wie in Node, Sprung-Regel, nahtlose Schleife im Bild, sparsamer Ton.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { loadDominoes } from '../scripts/dominoes-lab.mjs';

let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); });
const config = { scenario: 'dominoes', seed: 1, params: {}, video: { aspect: '9:16', resolution: 720, fps: 30, durationSec: 24.2, tempo: 1 }, view: { hud: true, camera: true } };

test('Browser und Node rechnen dieselben Bits; Zeichnen verändert die Simulation nicht', async () => {
  const O = loadDominoes().Dominoes, sim = new O.Simulation({ seed: 1, params: {}, world: { w: 1080, h: 1920 } }); while (sim.t < 5 - 1e-9) sim.stepOnce();
  const { page, errors, info } = await openExportPage(browser, config);
  try {
    assert.deepEqual([info.scenario, info.width, info.height], ['dominoes', 720, 1280]);
    const r = await page.evaluate(() => { exportAPI.simulate(4.8); const f = exportAPI.renderFrames(6, 0.7); return { a: exportAPI.hash(), moved: f[0] !== f.at(-1), bytes: f[0].length, check: exportAPI.check() }; });
    assert.equal(r.a, sim.stateHash()); assert.ok(r.moved && r.bytes > 30000); assert.ok(r.check.ok, r.check.errors.join('; ')); assert.deepEqual(errors.map((e) => e.message), []);
  } finally { await page.close(); }
});
test('Sprung-Regel: Bild nach einem Zeitsprung gleicht dem Bild bei durchgehender Wiedergabe', async () => {
  for (const n of [60, 330, 585, 660]) {   // erste Steine, Schenkel, Loch, Rücklauf (Bildzahl bei 30 fps)
    const { page, errors } = await openExportPage(browser, config);
    try {
      const r = await page.evaluate((n) => { exportAPI.simulate((n - 12) / 30); const run = exportAPI.renderFrames(12, 0.9).at(-1); exportAPI.restart(); exportAPI.simulate((n - 1) / 30); return { run, jump: exportAPI.renderFrames(1, 0.9).at(-1) }; }, n);
      assert.equal(r.run, r.jump, `Bild ${n}`); assert.deepEqual(errors.map((e) => e.message), []);
    } finally { await page.close(); }
  }
});
test('Ton: ohne Musik, höchstens drei wichtige Klänge auf einmal, kein Klang wiederholt sich schnell', async () => {
  const { page } = await openExportPage(browser, config);
  try {
    const { events, plan, music, gaps, files } = await page.evaluate(() => { const all = []; for (let i = 0; i < 25; i++) { exportAPI.simulate(1); all.push(...exportAPI.events(all.length ? all.at(-1).seq + 1 : 0)); } return { events: all, plan: exportAPI.audioMixPlan(all), music: !!EBS.scenarios?.dominoes?.audio?.background, gaps: Object.fromEntries(Object.entries(EBS.Dominoes.AUDIO_EVENTS).map(([k, v]) => [k, v.minGap])), files: Object.values(EBS.Dominoes.AUDIO_EVENTS).flatMap((v) => v.samples) }; });
    for (const f of files) assert.ok(existsSync(new URL(`../assets/audio/${f}.ogg`, import.meta.url)), `Klangdatei ${f} fehlt`); assert.equal(music, false); const on = events.filter((e, i) => plan.events[i].gain > 0), last = {}; assert.equal(on.length, events.length); assert.equal(new Set(on.map((e) => e.type)).size, on.length, 'jeder Klang genau einmal'); assert.ok(on.length < 20);
    for (const e of on) { if (last[e.type] !== undefined) assert.ok(e.step - last[e.type] >= gaps[e.type] * 60 - 1e-6, e.type); last[e.type] = e.step; }
    const main = on.filter((e) => e.type !== 'pour' && !e.type.startsWith('hit')); for (const e of main) assert.ok(main.filter((o) => e.step - o.step >= 0 && e.step - o.step < 24).length <= 3, e.type);
  } finally { await page.close(); }
});
