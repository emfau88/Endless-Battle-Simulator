// Marble Knockout · Kinder-Level (R7): TOY TOWER mit Trampolinen und Sprungschanze über ein Bällebad, Spielzeug-Optik.
// Läuft ohne Browser (Zeichnen gegen einen Kontext, der nichts tut).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { FILES } from '../scripts/knockout-lab.mjs';

const stub = () => new Proxy(function () {}, {
  get: (_t, k) => (k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : stub()),
  set: () => true, apply: () => stub(),
});
function load() {
  const context = vm.createContext({ console, document: { createElement: () => ({ width: 1, height: 1, getContext: () => stub() }) } }); context.window = context;
  const root = new URL('../', import.meta.url);
  for (const p of [...FILES, 'src/canvas-scene.js', 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js', 'src/scenarios/knockout.js', 'src/production-presets.js']) {
    vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  }
  return context.EBS;
}
const EBS = load(), sc = EBS.getScenario('knockout'), A = EBS.KnockoutArt;
const PORT = { w: 1080, h: 1920 }, LAND = { w: 1920, h: 1080 };
const create = (seed, params, world) => sc.create({ seed, params: sc.normalizeParams({ mode: 'level', ...params }), world, timeScale: 1 });

test('Kinder-Level (R7): Wahl „kids“, vier Abschnitte mit Trampolinen und Schanze, Spielzeug-Optik; die anderen Level bleiben', () => {
  assert.equal(sc.normalizeParams({ mode: 'level', level: 'kids' }).level, 'kids');
  const s = create(3, { level: 'kids' }, PORT);
  assert.deepEqual([s.level.id, s.level.look, s.roster.length], ['toytower', 'toyHoch', 24]);
  assert.deepEqual(Array.from(s.sections, (x) => x.id), ['tramps', 'jump', 'flippers', 'final']);
  assert.deepEqual(Array.from(s.sections, (x) => x.keep), [14, 10, 7, 1]);
  // Sieben Trampoline (vier und drei), jedes als Fläche mit Abstoß im Physik-Kern und gezeichnet über decor
  const tramps = s.stage.decor.filter((d) => d.kind === 'tramp'), shapes = s.world.statics.filter((x) => x.tag === 'tramp');
  assert.equal(tramps.length, 7);
  assert.equal(shapes.length, 7);
  assert.ok(shapes.every((x) => x.kick === EBS.KnockoutLevels.TRAMP.kick && x.kick > 700));
  // Schanze: Bällebad (Gefängnis-Grube mit Schild darunter) und ein Brett für die Lücke
  const pit = s.stage.decor.filter((d) => d.kind === 'jail');
  assert.equal(pit.length, 1);
  assert.ok(pit[0].signBelow && pit[0].x1 - pit[0].x0 > 5 * s.r * 2, 'Lücke mindestens fünf Murmeln breit');
  const jump = s.sections[1];
  assert.ok(s.stage.elements.slice(jump.els[0], jump.els[1]).some((e) => e.type === 'lid'), 'Brett schließt die Lücke');
  assert.ok(s.stage.tracks.every((t) => t.pts.every(([x, y]) => x >= 0 && x <= 1080 && y <= s.bounds.y1)));
  // Quer vorerst THE AVALANCHE in der Kinder-Optik; die anderen Wahlen unverändert
  assert.deepEqual([create(1, { level: 'kids' }, LAND).level.id, create(1, { level: 'kids' }, LAND).level.look], ['toyavalanche', 'toy']);
  assert.deepEqual([create(28, { level: 'kamin' }, PORT).level.id, create(1, { level: 'rush' }, PORT).level.id, create(1, {}, PORT).level.id], ['trapkamin', 'trap', 'tower']);
  // Beim Zeichnen gilt die Spielzeug-Optik, danach wieder der Grundstil
  const before = JSON.stringify(A.S), painter = new EBS.KnockoutRender.LevelPainter(s, 1), orig = A.levelDepth;
  let seen = null;
  A.levelDepth = function (...a) { seen = A.S.track.base; return orig.apply(this, a); };
  try { painter.paint(stub()); } finally { A.levelDepth = orig; }
  assert.equal(seen, A.LOOKS.toy.S.track.base);
  assert.equal(JSON.stringify(A.S), before);
  painter.dispose();
});

test('Kinder-Level (R7): Trampoline werfen hoch („tramp“-Ereignisse), die Schanze wirft ins Bällebad; Zeichnen verändert den Zustand nicht', () => {
  const s = create(EBS.Knockout.TOYTOWER_CAST[0], { level: 'kids' }, PORT), painter = new EBS.KnockoutRender.LevelPainter(s, 1), g = stub();
  let k = 0, tramp = 0, up = 0;
  while (s.phase !== 'end' && s.t < 45) {
    const seq = s.eventSeq;
    s.stepOnce();
    for (let q = seq; q < s.eventSeq; q++) if (s.events[q % s.events.length].type === 'tramp') tramp++;
    if (s.secNo === 0) up = Math.max(up, ...s.runners.map((u) => -u.pm.vy));
    if (++k % 300) continue;                                            // alle 5 s zeichnen
    const before = s.stateHash(), seq2 = s.eventSeq;
    painter.paint(g);
    assert.equal(s.stateHash(), before, `bei ${s.t.toFixed(1)} s`);
    assert.equal(s.eventSeq, seq2);
  }
  painter.dispose();
  assert.ok(tramp > 20, `Trampolin-Stöße ${tramp}`);
  assert.ok(up > 700, `höchster Abstoß nach oben ${up.toFixed(0)} E/s`);
  const pit = s.runners.filter((u) => u.jailed);
  assert.ok(pit.length >= 1 && pit.every((u) => s.roster[u.rid].outStage === 1), 'Stürze ins Bällebad nur an der Schanze');
});

test('Kinder-Level (R7): geprüfte Seeds ohne Anstoß bis zum Sieg unter 40 s, Fotofinish', () => {
  for (const seed of EBS.Knockout.TOYTOWER_CAST.slice(0, 2)) {
    const s = create(seed, { level: 'kids' }, PORT);
    while (s.phase !== 'end' && s.t < 45) s.stepOnce();
    assert.equal(s.phase, 'end');
    assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, `Seed ${seed}: kein Anstoß`);
    assert.ok(s.winner >= 0 && s.t <= 40 && s.finalGap < 0.3, `Seed ${seed}: ${s.t.toFixed(1)} s, Fotofinish ${s.finalGap.toFixed(2)} s`);
    assert.ok(s.checkInvariants().ok);
  }
});

test('Vorlage „Short · Toy Tower“ (R7): empfohlener Seed, Datei gleich Oberfläche', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'short-kids'))), list = EBS.Knockout.TOYTOWER_CAST;
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-short-kids.json', import.meta.url), 'utf8')));
  assert.deepEqual([p.params.mode, p.params.level, p.video.aspect, p.seed], ['level', 'kids', '9:16', list[0]]);
  if (list.length > 1) assert.equal(EBS.productionPreset('knockout', 'short-kids', list[1]).seed, list[1]);
  assert.throws(() => EBS.productionPreset('scrap', 'short-kids'));
  assert.equal(create(p.seed, p.params, PORT).level.id, 'toytower');
});

test('TOY AVALANCHE (R45): quer zwölf Abschnitte wie THE AVALANCHE, TRAMPOLINES und BIG JUMP statt THE STAIRS und SWEEPERS', () => {
  const s = create(1, { level: 'kids' }, LAND), av = create(1, { level: 'rush' }, LAND);
  assert.deepEqual([s.level.id, s.level.look, s.roster.length], ['toyavalanche', 'toy', 28]);
  assert.deepEqual(Array.from(s.sections, (x) => x.id),
    ['avalanche', 'trapdoors', 'flippers', 'tramps', 'bigdrop', 'jump', 'pinball', 'floors', 'wave', 'maze', 'split', 'final']);
  assert.deepEqual(Array.from(s.sections, (x) => x.keep), Array.from(av.sections, (x) => x.keep));
  // Die Nachbarn passen unverändert: Ausgänge wie bei THE STAIRS und SWEEPERS
  for (const i of [3, 5]) assert.ok(Math.abs(s.sections[i].sch.cx - av.sections[i].sch.cx) < 1, `Abschnitt ${i + 1}`);
  assert.equal(s.world.statics.filter((x) => x.tag === 'tramp').length, 11);
  const pits = s.stage.decor.filter((d) => d.kind === 'jail');
  assert.deepEqual([pits.length, pits.filter((d) => d.signBelow).length], [3, 1], 'zwei Falltür-Gruben und das Bällebad');
  // THE AVALANCHE selbst bleibt
  assert.deepEqual([av.level.id, av.sections[3].id, av.sections[5].id], ['avalanche', 'stairs', 'sweepers']);
});

test('Vorlage „Langvideo · Toy Avalanche“ (R45): ein Rennen nach Drehbuch, Datei gleich Oberfläche, Geschichte hält', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'long-kids'))), cast = EBS.Knockout.castToyAvalanche(p.seed);
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-long-kids.json', import.meta.url), 'utf8')));
  assert.deepEqual([p.params.level, p.params.series, p.video.aspect, p.seed], ['kids', undefined, '16:9', EBS.Knockout.TOYAVALANCHE_CAST[0].seed]);
  assert.deepEqual(p.params.script, Array.from(cast.script));
  const s = create(p.seed, p.params, LAND);
  while (s.phase !== 'end' && s.t < 400) s.stepOnce();
  const id = (n) => s.roster.findIndex((m) => m.name === n), fins = s.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place).map((u) => u.rid);
  assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, 'kein Anstoß');
  assert.ok(fins.slice(0, 2).includes(id(cast.underdog)), 'Außenseiterin im Fotofinish');
  const L = s.roster[id(cast.leader)];
  assert.ok(L.how === 'fell' && ['jump', 'floors'].includes(s.sections[L.outStage].id), 'Spitzenreiter stürzt ins Bällebad oder in SHIFTING FLOORS');
  assert.ok(s.finalGap >= 0 && s.finalGap < 0.15 && s.checkInvariants().ok);
});
