// Marble Knockout, Gesamtlevel (R43 Teil 2): Prüfung im Browser. Plan: docs/MARBLE_KNOCKOUT_GESAMTLEVEL_PLAN_2026-11-25.md.
// Chromium rechnet dieselben Bits wie Node; das Bild nach einem Sprung gleicht dem nach durchgehender Wiedergabe, auch
// mit Kamera, Kacheln und Gruben. Gemeinsamer Teil von knockout-level-browser.test.mjs und
// knockout-level-browser-2.test.mjs: Alle sechs Fälle in einer Datei erreichten in der CI ohne Grafikkarte die
// Zeitgrenze von 20 Minuten, darum je drei Fälle in zwei Dateien mit eigenem CI-Job.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';
import { loadKnockout, makeSim } from '../scripts/knockout-lab.mjs';

const FPS = 30;
const open = async (browser, seed, aspect, params = {}) => (await openExportPage(browser, { scenario: 'knockout', seed, params, video: { resolution: 360, aspect, fps: FPS } })).page;
const sha = (b64) => createHash('sha256').update(b64).digest('hex');

// Ein Gesamtlevel-Bild kostet ohne Grafikkarte knapp 3 s; darum sechs Zeitpunkte je Format und drei Bilder Vorlauf.
// Turm (ab G3): zwei Zeitpunkte im Finale, der letzte kurz nach dem Sieg (Seed 3 gewinnt bei 31,1 s: Ziel, Glitzern,
// Siegerzeile). Gauntlet: Einstiegsflug (0,4 s und 4,1 s, ab G5), Titelkarte, Start, Hebe-Rad (49 s) und
// einbrechende Brücke (61 s); seit G5 liegt alles um die 7 s des Flugs später. TRAP TOWER (Rush, R44): Start, offene
// Falltüren, Gefängnis mit Gefangenen, Kehrarme, Drehbühne, Ziel (Seed 3 gewinnt bei rund 28,7 s). THE AVALANCHE (Rush,
// seit R4 mit Einstiegsflug von 4 s): beide Karten im Flug, Falltüren mit Gefängnis, Klappweichen, Wellenboden, Ziel
// kurz nach dem Sieg (seit R6 zwölf Abschnitte; Seed 2 gewinnt bei rund 155 s: goldener Schimmer, Siegerzeile). TRAP
// TOWER neu (R5 Teil 2, Kaminzimmer hochkant, seit R6 mit THE WAVE und FLIPPERS): Start, Falltüren, Wellenboden,
// Klappweichen, Murmeln auf dem Ring, Konfetti nach dem Sieg (Seed 7 gewinnt bei rund 35,9 s). TOY TOWER (R7,
// Kinder-Level, Spielzeug-Optik mit Augen): Start, Trampoline mit „BOING“ und eingedrückter Matte, Sturz ins Bällebad
// an der Schanze, Klappweichen, Finale, Konfetti nach dem Sieg (Seed 16 gewinnt bei rund 32,2 s).
export const CASES = [
  ['9:16', 3, [0.4, 5.2, 10.2, 12.6, 26.0, 31.4]],
  ['16:9', 3, [0.4, 4.1, 10.3, 16.6, 49.0, 61.0]],
  ['9:16', 3, [0.4, 4.6, 8.0, 14.5, 23.0, 30.5], { level: 'rush' }],
  ['16:9', 2, [0.4, 3.0, 24.0, 36.0, 108.0, 156.0], { level: 'rush' }],
  ['9:16', 7, [0.4, 5.4, 12.5, 19.5, 27.0, 36.6], { level: 'kamin' }],
  ['9:16', 16, [0.4, 2.0, 10.7, 19.0, 26.0, 33.0], { level: 'kids' }],
];
/** Teil 1 und 2 zusammen prüfen jeden Fall genau einmal; je Teil ein Querformat, weil es am längsten rechnet. */
export const PARTS = [[0, 1, 4], [2, 3, 5]];

export async function checkLevels(part) {
  const EBS = loadKnockout(), browser = await launchBrowser({ gpu: false });
  try {
  for (const [aspect, seed, marks, extra = {}] of PARTS[part].map((i) => CASES[i])) {
    const params = { mode: 'level', ...extra }, name = extra.level ? `${aspect} ${extra.level}` : aspect;
    const sim = makeSim(EBS, { seed, aspect, params }), node = [];
    for (const t of [5, 12]) { while (sim.step < t * 60) sim.stepOnce(); node.push(sim.stateHash()); }
    const a = await open(browser, seed, aspect, params), web = [];
    await a.evaluate(() => window.exportAPI.simulate(5)); web.push(await a.evaluate(() => window.exportAPI.hash()));
    await a.evaluate(() => window.exportAPI.simulate(7)); web.push(await a.evaluate(() => window.exportAPI.hash()));
    await a.close();
    assert.deepEqual(web, node, `${name}: Node und Chromium`);
    // Durchgehend: vor jedem Zeitpunkt jedes Bild zeichnen (Kachel-Speicher füllt sich); Sprung: nur rechnen
    const c = await open(browser, seed, aspect, params), cont = [];
    let at = 0;
    for (const t of marks) {
      const lead = Math.min(0.1, t - at);
      await c.evaluate((s) => window.exportAPI.simulate(s), t - lead - at);
      const frames = await c.evaluate((n) => window.exportAPI.renderFrames(n, 1, 'image/png'), Math.round(lead * FPS));
      cont.push(sha(frames[frames.length - 1])); at = t;
    }
    await c.close();
    const j = await open(browser, seed, aspect, params), jump = [];
    at = 0;
    for (const t of marks) {
      await j.evaluate((s) => window.exportAPI.simulate(s), t - 1 / FPS - at);
      jump.push(sha((await j.evaluate(() => window.exportAPI.renderFrames(1, 1, 'image/png')))[0])); at = t;
    }
    await j.close();
    marks.forEach((t, i) => assert.equal(jump[i], cont[i], `${name}: Bild bei ${t} s weicht ab`));
  }
  } finally { await browser.close(); }
}
