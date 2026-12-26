// Scrap Wars · Langvideo-Vorlage (R40, L1): Turnier in der Taktik-Arena, Kapitelzeiten aus den Rundenstarts
// in der JSON-Begleitdatei.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, launchBrowser, openExportPage } from '../lib/browser.mjs';
import { chapterList, exportVideo, verifyResult } from '../lib/exporter.mjs';
import { castTournaments, judge, PARAMS } from '../scripts/scrap-tournament-casting.mjs';
import { castCups, judgeCup, PARAMS as CUP_PARAMS } from '../scripts/scrap-cup-casting.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ebs-scrap-long-'));
let browser;
before(async () => { browser = await launchBrowser({ gpu: false }); });
after(async () => { await browser?.close(); rmSync(dir, { recursive: true, force: true }); });
const preset = kind => JSON.parse(readFileSync(join(ROOT, 'presets', 'production', `scrap-${kind}.json`), 'utf8'));

test('Kapitelliste: Zeitmarken abgerundet (m:ss, ab einer Stunde h:mm:ss), ungültige Einträge entfallen', () => {
  assert.equal(chapterList(null), null); assert.equal(chapterList([]), null);
  assert.equal(chapterList([{ timeSec: -1, title: 'x' }, { timeSec: 3 }, { timeSec: NaN, title: 'y' }]), null);
  assert.deepEqual(chapterList([{ timeSec: 0, title: 'Round 1' }, { timeSec: 41.983, title: 'Round 2' }, { timeSec: 3725.5, title: 'Late' }, { timeSec: 5, title: '' }]),
    [{ timeSec: 0, time: '0:00', title: 'Round 1' }, { timeSec: 41.983, time: '0:41', title: 'Round 2' }, { timeSec: 3725.5, time: '1:02:05', title: 'Late' }]);
});

test('Scrap-Langvideo-Vorlage: Turnier mit acht Runden in der Taktik-Arena; Kapitel = Rundenstarts; Short ohne Kapitel', async () => {
  const long = preset('long');
  assert.deepEqual([long.params.episodeMode, long.params.rulesVersion, long.params.arena, long.params.soundMix, long.video.aspect],
    ['tournament', 'v4', 'sunshine', 'soft-v1', '16:9']);
  // L2: Raketen-Regeln wie im Short, 4 s Ergebnis zwischen den Runden, geprüfter Turnier-Seed
  assert.deepEqual([long.params.items, long.params.endPauseSec, long.seed], ['rockets', 4, 458]);
  assert.deepEqual({ ...PARAMS, soundMix: 'soft-v1' }, long.params, 'Casting rechnet mit den Werten der Vorlage');
  const { page, errors } = await openExportPage(browser, long);
  try {
    const out = await page.evaluate(() => {
      const fromUi = EBS.productionPreset('scrap', 'long'), early = exportAPI.chapters();
      const starts = []; let seq = 0, snap;
      // Reine Simulation bis zum Turnierende; Rundenstarts aus dem Ereignisprotokoll mitschreiben
      do {
        snap = exportAPI.simulate(1);
        for (const e of exportAPI.events(seq)) { seq = e.seq + 1; if (e.type === 'round_start') starts.push(e.step / 60); }
      } while (snap.phase !== 'ended' && snap.step < 1200 * 60);
      return { fromUi, early, starts, chapters: exportAPI.chapters(), snap: { phase: snap.phase, completed: snap.completedRounds, sec: snap.step / 60 }, natural: exportAPI.info().naturalDuration };
    });
    assert.deepEqual(out.fromUi, long, 'Datei und Oberfläche');
    assert.equal(out.natural, true); assert.equal(out.early, null, 'eine einzelne Runde ergibt noch keine Kapitel');
    assert.deepEqual([out.snap.phase, out.snap.completed], ['ended', 8]);
    assert.ok(out.snap.sec > 200 && out.snap.sec < 420, `Turnier dauert ${out.snap.sec} s`);
    assert.equal(out.chapters.length, 8);
    assert.deepEqual(out.chapters.map(c => c.title), ['Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Round 6', 'Round 7', 'Round 8 – Final']);
    assert.equal(out.chapters[0].timeSec, 0);
    out.chapters.forEach((c, i) => {
      assert.ok(Math.abs(c.timeSec - out.starts[i]) < 1e-3, `Kapitel ${i + 1} liegt auf dem Rundenstart`);
      if (i) assert.ok(c.timeSec - out.chapters[i - 1].timeSec >= 10, 'Kapitel mindestens 10 s lang');
    });
    // Short: eine Runde, keine Kapitel
    await page.evaluate(c => exportAPI.restart(c), preset('short'));
    assert.equal(await page.evaluate(() => { exportAPI.simulate(40); return exportAPI.chapters(); }), null);
    assert.deepEqual(errors.map(e => e.message), []);
  } finally { await page.close(); }
});

test('Scrap-Langvideo (L2): Schalter „Waffen“, alle Turnier-Seeds bleiben in Chromium bis zur letzten Runde offen', async () => {
  const { page, errors } = await openExportPage(browser, preset('long'));
  try {
    await page.addScriptTag({ content: `window.castTournaments = ${castTournaments.toString()};` });
    const out = await page.evaluate(params => {
      const sc = EBS.getScenario('scrap'), control = sc.controls.find(c => c.key === 'items'), n = p => sc.normalizeParams(p);
      return { label: control.label, options: control.options.map(o => o[0]),
        enabled: [control.enabled({ rulesVersion: 'v4', layout: 'standard' }), control.enabled({ rulesVersion: 'v3', layout: 'standard' }), control.enabled({ rulesVersion: 'v4', layout: 'short' })],
        // Der Schlüssel gilt nur in der Taktik-Arena; die Episode kennt ihn nur, wenn er an ist (gleiche Zustands-Hashes)
        ui: [n({ rulesVersion: 'v4', items: 'rockets' }).items, n({ rulesVersion: 'v3', items: 'rockets' }).items, n({ rulesVersion: 'v4' }).items],
        episode: ['items' in EBS.Scrap.normalizeParams({ rulesVersion: 'v4', items: 'rockets' }), 'items' in EBS.Scrap.normalizeParams({ rulesVersion: 'v3', items: 'rockets' }), 'items' in EBS.Scrap.normalizeParams({ rulesVersion: 'v4' })],
        seeds: EBS.Scrap.LONG_SEEDS, picks: [1, 458, 459, 470, 99999].map(seed => EBS.Scrap.castTournamentSeed(seed)),
        rows: window.castTournaments(EBS, EBS.Scrap.LONG_SEEDS, params) };
    }, PARAMS);
    assert.equal(out.label, 'Waffen'); assert.deepEqual(out.options, ['classic', 'rockets']);
    assert.deepEqual(out.enabled, [true, false, false]);
    assert.deepEqual(out.ui, ['rockets', 'classic', 'classic']); assert.deepEqual(out.episode, [true, false, false]);
    assert.deepEqual(out.seeds, [458, 469, 489]); assert.deepEqual(out.picks, [458, 458, 469, 489, 458]);
    for (const r of out.rows.map(judge)) {
      assert.ok(r.complete, `Seed ${r.seed}: ${JSON.stringify({ checks: r.checks, wins: r.wins, before: r.before, length: r.length, hang: r.hang })}`);
      // Vor der letzten Runde liegen drei Roboter mit je zwei Siegen gleichauf
      assert.deepEqual([...r.before].sort(), [1, 2, 2, 2], `Seed ${r.seed}: Stand vor Runde 8`);
      assert.ok(r.length >= 280 && r.length <= 320, `Seed ${r.seed}: ${r.length} s`);
    }
    assert.deepEqual(errors.map(e => e.message), []);
  } finally { await page.close(); }
});

test('Scrap-Langvideo: Export der letzten zwei Sekunden schreibt die Kapitelzeiten in die JSON-Begleitdatei', async () => {
  const long = preset('long');
  const { page } = await openExportPage(browser, long);
  let planned;
  try { planned = await page.evaluate(() => { let p; do p = exportAPI.planEpisode(); while (!p.done); return p.durationSec; }); } finally { await page.close(); }
  const r = await exportVideo({ ...long, video: { ...long.video, durationSec: 1, resolution: 720, audio: false } },
    { out: join(dir, 'turnier-ende.mp4'), gpu: false, encoder: { preset: 'ultrafast' }, clip: { startSec: planned - 2, durationSec: 2 } });
  assert.deepEqual(verifyResult(r), []);
  assert.equal(r.cfg.video.durationSec, planned); assert.deepEqual([r.snapshot.phase, r.snapshot.completedRounds], ['ended', 8]);
  const meta = JSON.parse(readFileSync(r.sidecar, 'utf8'));
  assert.deepEqual(meta.chapters, r.chapters); assert.equal(meta.chapters.length, 8);
  assert.deepEqual(meta.chapters[0], { timeSec: 0, time: '0:00', title: 'Round 1' });
  assert.equal(meta.chapters[7].title, 'Round 8 – Final'); assert.match(meta.chapters[7].time, /^\d:\d\d$/);
  assert.equal(meta.chaptersText.split('\n').length, 8); assert.ok(meta.chaptersText.startsWith('0:00 Round 1\n'));
  assert.equal(meta.chaptersScope, 'full-episode');
  // Die Begleitdatei bleibt ein gültiges Rezept
  assert.equal(meta.config.params.episodeMode, 'tournament');
});

const cupPreset = () => JSON.parse(readFileSync(join(ROOT, 'presets', 'production', 'scrap-cup.json'), 'utf8'));

test('Scrap-Pokal: eigener Ablauf nur mit episodeMode cup; alte Abläufe bekommen keine neuen Schlüssel', async () => {
  const { page, errors } = await openExportPage(browser, preset('long'));
  try {
    const out = await page.evaluate(() => {
      const sc = EBS.getScenario('scrap'), world = { w: 1920, h: 1080 }, make = params => EBS.Scrap.createEpisode({ seed: 5, params, world, view: { camera: false }, timeScale: 1 });
      const control = key => sc.controls.find(c => c.key === key), cup = sc.normalizeParams({ episodeMode: 'cup' }), sim = make({ episodeMode: 'cup' });
      const soft = { soundMix: 'soft-v1' };
      return { modes: control('episodeMode').options.map(o => o[0]), locked: ['rulesVersion', 'arena', 'items', 'layout'].map(k => control(k).enabled(cup)),
        plain: ['endless', 'tournament'].map(episodeMode => { const s = make({ rulesVersion: 'v4', episodeMode }); return [s instanceof EBS.ScrapCup.Episode, 'cup' in s, Object.keys(s.cfg).includes('cup')]; }),
        cup: [sim instanceof EBS.ScrapCup.Episode, sim.phase, sim.cfg.rulesVersion, sim.cfg.items, sim.cfg.arena], names: sim.roundSim.robots.map(r => r.name), oldNames: make({ rulesVersion: 'v4' }).roundSim.robots.map(r => r.name),
        sounds: ['cup', 'tournament'].map(episodeMode => Object.keys(sc.audioForParams({ ...soft, episodeMode }).events).filter(k => k.startsWith('cup_'))) };
    });
    assert.deepEqual(out.modes, ['endless', 'tournament', 'cup']); assert.deepEqual(out.locked, [false, false, false, false]);
    assert.deepEqual(out.plain, [[false, false, false], [false, false, false]]);
    assert.deepEqual(out.cup, [true, 'scene', 'v4', 'rockets', 'yard']);
    assert.deepEqual(out.names, ['BLAZE', 'ZIGGY', 'NUGGET', 'PICKLE']); assert.ok(out.oldNames.every(n => !out.names.includes(n)));
    assert.deepEqual(out.sounds, [['cup_step', 'cup_part', 'cup_note'], []]);
    assert.deepEqual(errors.map(e => e.message), []);
  } finally { await page.close(); }
});

test('Scrap-Pokal: gewählter Lauf bleibt offen, Kapitel und Ablauf stimmen, zweimal gerechnet gleich', async () => {
  const cup = cupPreset();
  assert.deepEqual({ ...CUP_PARAMS, soundMix: 'soft-v1' }, cup.params, 'Casting rechnet mit den Werten der Vorlage');
  assert.deepEqual([cup.video.aspect, cup.video.fps, cup.view.camera], ['16:9', 60, false]);
  const { page, errors } = await openExportPage(browser, cup);
  try {
    await page.addScriptTag({ content: `window.castCups = ${castCups.toString()};` });
    const [a, b] = await page.evaluate(([seed, params]) => window.castCups(EBS, [seed, seed], params), [cup.seed, CUP_PARAMS]), r = judgeCup(a);
    assert.deepEqual(judgeCup(b), r, 'gleicher Seed, gleicher Pokal');
    assert.ok(r.complete, JSON.stringify({ checks: r.checks, wins: r.wins, length: r.length, hang: r.hang }));
    const arena = r.rounds.filter(x => x.kind === 'arena');
    assert.deepEqual(arena.map(x => x.arena), ['yard', 'foundry', 'crossroads'].flatMap(x => [x, x, x, x]));
    assert.deepEqual(arena.map(x => x.rush), Array.from({ length: 12 }, (_, i) => i % 4 === 3));
    assert.ok(r.rounds.filter(x => x.kind === 'final').every(x => x.arena === 'sunshine' && x.field.length === 2));
    assert.equal(r.wins.reduce((x, y) => x + y), 12); assert.equal(r.finalWins[r.champion], 2);
    const titles = r.chapters.map(c => c.title).filter(x => x !== 'Tiebreak');
    assert.deepEqual(titles, ['Arena 1 – Scrapyard', 'Arena 2 – Foundry', 'Arena 3 – Crossroads', 'The Final – Sunny Yard', 'The Trophy']);
    assert.equal(r.chapters[0].timeSec, 0); r.chapters.forEach((c, i) => { if (i) assert.ok(c.timeSec - r.chapters[i - 1].timeSec >= 10, 'Kapitel mindestens 10 s lang'); });
    assert.deepEqual(errors.map(e => e.message), []);
  } finally { await page.close(); }
});

test('Scrap-Pokal: Sprung an fünf Zeitpunkte zeigt dasselbe Bild wie durchgehende Wiedergabe', async () => {
  const cup = cupPreset(), cfg = { ...cup, video: { ...cup.video, resolution: 720 } };
  const { page, errors } = await openExportPage(browser, cfg);
  try {
    const rows = await page.evaluate(({ cfg, params }) => {
      // Auftakt, Kampf, Werkstatt, Finale, Siegerbild
      const probe = EBS.Scrap.createEpisode({ seed: cfg.seed, params, world: { w: 1920, h: 1080 }, view: { camera: false }, timeScale: 1 });
      const at = { intro: 3.1 }; while (probe.phase !== 'ended') { probe.stepOnce(); const s = probe.cup.scene, t = probe.step / 60;
        if (!at.fight && probe.phase === 'running' && t - probe.cupLog[0].start > 14) at.fight = t; if (!at.workshop && s === 'workshop') at.workshop = t + 3.6;
        if (!at.final && probe.phase === 'pause' && probe.cup.kind === 'final') at.final = t + 1.1; if (!at.ceremony && s === 'ceremony') at.ceremony = t + 6; }
      const picture = () => exportAPI.renderFrames(1, 1, 'image/png')[0];
      return Object.entries(at).map(([name, t]) => {
        const frames = Math.round(t * 60), images = [];
        for (const drawn of [0, 45]) { exportAPI.restart(cfg); exportAPI.simulate((frames - drawn) / 60); if (drawn) exportAPI.renderFrames(drawn); images.push(picture()); }
        return [name, images[0] === images[1], images[0].length];
      });
    }, { cfg, params: CUP_PARAMS });
    assert.deepEqual(rows.map(r => r[0]).sort(), ['ceremony', 'fight', 'final', 'intro', 'workshop']);
    for (const [name, same, size] of rows) { assert.ok(size > 40000, name + ': Bild ist leer'); assert.ok(same, name + ': Sprung zeigt ein anderes Bild'); }
    assert.deepEqual(errors.map(e => e.message), []);
  } finally { await page.close(); }
});
