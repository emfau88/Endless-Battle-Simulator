// Murmel-Liga (R46): Level-Register (L1), Kader (L2) und Prüfstand. Reine Simulation in Node, ohne Browser.
//   node --test test/knockout-liga.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadKnockout, loadKnockoutScenario, makeSim } from '../scripts/knockout-lab.mjs';
import { AUDIO_DIR, synthSample } from '../lib/audio.mjs';

const EBS = loadKnockout();
const { LEVELS, register, resolve, menu } = EBS.KnockoutLevels;
const Sim = EBS.KnockoutLevelSim.KnockoutLevelSimulation;
const PORTRAIT = { w: 1080, h: 1920 }, LANDSCAPE = { w: 1920, h: 1080 };
const run = (seed, params, world) => {
  const sim = new Sim({ seed, params: { mode: 'level', level: 'standard', intro: 'off', ...params }, world });
  for (let n = 0; sim.phase !== 'end' && n < 60 * 600; n++) sim.stepOnce();
  return sim;
};

test('Register: bisherige Zuordnung über level bleibt, levelId geht vor', () => {
  const old = [['standard', true, 'tower'], ['standard', false, 'gauntlet'], ['rush', true, 'trap'], ['rush', false, 'avalanche'],
    ['kamin', true, 'trapkamin'], ['kamin', false, 'avalanche'], ['kids', true, 'toytower'], ['kids', false, 'toyavalanche']];
  for (const [level, portrait, id] of old) assert.equal(resolve({ level }, portrait).id, id, `${level} ${portrait ? 'hoch' : 'quer'}`);
  // levelId: das Gegenstück der Strecke, wenn das Format nicht zum Bild passt
  assert.equal(resolve({ level: 'rush', levelId: 'bench-avalanche' }, false).id, 'bench-avalanche');
  assert.equal(resolve({ level: 'rush', levelId: 'bench-avalanche' }, true).id, 'bench-tower');
  assert.equal(resolve({ level: 'rush', levelId: 'bench-tower' }, false).id, 'bench-avalanche');
  assert.equal(resolve({ level: 'kids', levelId: 'gibt-es-nicht' }, true).id, 'toytower');
  assert.throws(() => register({ id: 'tower' }), /schon angemeldet/);
  assert.throws(() => register({}), /ohne id/);
  assert.ok(menu().some(([id]) => id === 'bench-avalanche'));
});

test('Kader: 24 Murmeln, Namen und Nummern eindeutig, Farbe oder Muster unterscheiden jede', () => {
  const cast = EBS.KnockoutCast.get('league24');
  assert.equal(cast.members.length, 24);
  assert.equal(new Set(cast.field).size, 24);
  assert.deepEqual(Array.from(cast.members, (m) => m.no), Array.from({ length: 24 }, (_, i) => i + 1));
  const look = cast.members.map((m) => [m.color, m.pat || '', m.c2 || '', m.metal || ''].join('|'));
  assert.equal(new Set(look).size, 24);
  for (const m of cast.members) assert.match(m.name, /^[A-Z]{3,8}$/);
});

test('Alte Level: Feld und Farben wie bisher, kein Kader an der Murmel', () => {
  for (const id of ['tower', 'gauntlet', 'trap', 'trapkamin', 'avalanche', 'toytower']) {
    const sim = new Sim({ seed: 1, params: { mode: 'level', levelId: id }, world: LEVELS[id].format === 'short' ? PORTRAIT : LANDSCAPE });
    assert.equal(sim.level.id, id);
    assert.deepEqual(Array.from(sim.roster, (m) => m.name), Array.from(LEVELS[id].field));
    assert.ok(sim.roster.every((m) => !('cm' in m)), id);
  }
});

test('Prüfstand: Trap Tower und The Avalanche laufen mit dem Kader bis zum Sieg', () => {
  for (const [id, world, seeds] of [['bench-tower', PORTRAIT, [1, 2, 3]], ['bench-avalanche', LANDSCAPE, [1]]]) {
    for (const seed of seeds) {
      const sim = run(seed, { levelId: id }, world), s = sim.snapshot();
      assert.equal(s.level, id);
      assert.equal(sim.roster.length, 24);
      assert.ok(sim.roster.every((m) => m.cm && m.cm.name === m.name && m.color === m.cm.color));
      assert.ok(s.ended && s.winner, `${id} Seed ${seed} endet mit Siegerin`);
      assert.equal(sim.stats.stuck, 0, `${id} Seed ${seed} ohne festsitzende Murmel`);
    }
  }
  // gleicher Seed, gleiches Rennen
  assert.equal(run(5, { levelId: 'bench-tower' }, PORTRAIT).stateHash(), run(5, { levelId: 'bench-tower' }, PORTRAIT).stateHash());
});

test('CLOCK TOWER: läuft mit dem Kader bis zum Sieg, jede Murmel wird an der Schleuse gezählt', () => {
  const lv = LEVELS.clocktower;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['TURNSTILE ROW', 'GEAR WALL', 'PENDULUMS', 'STRIKE TWELVE']);
  assert.deepEqual(Array.from(lv.quota), [14, 10, 7, 1]);
  // Seed 5, 8, 11: Im ersten Entwurf sprangen hier Murmeln am Becken der Zahnradwand vorbei; Seed 13: lag ungezählt im Gefängnis
  for (const seed of [5, 8, 11, 13]) {
    const sim = run(seed, { levelId: 'clocktower' }, PORTRAIT), s = sim.snapshot();
    assert.equal(s.level, 'clocktower');
    assert.ok(s.ended && s.winner, `Seed ${seed} endet mit Siegerin`);
    assert.equal(sim.stats.stuck, 0, `Seed ${seed} ohne festsitzende Murmel`);
    assert.equal(sim.stats.timeUp, 0, `Seed ${seed} ohne Zeitablauf`);
    assert.ok(sim.t < 60, `Seed ${seed} dauert ${sim.t.toFixed(1)} s`);
  }
  assert.equal(run(7, { levelId: 'clocktower' }, PORTRAIT).stateHash(), run(7, { levelId: 'clocktower' }, PORTRAIT).stateHash());
});

test('Sprint-Turm LUCKY TOWER (R48): drei Galerie-Teile und Finale, Seed 18 wie im Short', () => {
  const lv = LEVELS.luckytower;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['LUCKY SLOTS', 'ROULETTE', 'FREEZE RAY', 'FINAL']);
  assert.deepEqual(Array.from(lv.quota), [14, 10, 7, 1]);
  assert.equal(lv.cast, 'league24');
  assert.ok(!/in Arbeit/.test(lv.menu), 'fertiges Level, kein Probe-Turm');
  // Seed 18 ist der veröffentlichte Short (Vorspann an): EMBER gewinnt, je zwei Aus an Schlitz, Roulette und Strahl
  const sim = run(18, { levelId: 'luckytower', intro: 'on' }, PORTRAIT), s = sim.snapshot();
  assert.ok(s.ended && s.winner, 'endet mit Siegerin');
  assert.equal(sim.roster[sim.winner].name, 'EMBER');
  assert.equal(sim.stats.stuck + sim.stats.timeUp, 0);
  const outs = Array.from(sim.notes.filter((n) => n.kind === 'out' && n.how !== 'late'), (n) => n.how);
  assert.deepEqual(outs, ['door', 'door', 'roulette', 'roulette', 'frozen', 'frozen']);
});

test('Neue Vorlage für Shorts (Fahrplan P0): Probe-Turm mit Vorschau, Regelzeilen und Tempo; LUCKY TOWER bleibt wie erschienen', () => {
  const old = LEVELS.luckytower, lv = LEVELS['sp-probe'];
  // LUCKY TOWER ist so erschienen und bleibt bei der alten Vorlage
  assert.equal(old.rules.release, 0.5); assert.equal(old.rules.peek, undefined); assert.equal(old.show, undefined);
  assert.ok(Array.from(old.sections).every((s) => s.rule === undefined));
  // Probe: Freigabe später, Kamera schaut voraus, Regelzeile je Teil (höchstens vier Wörter, englisch, groß)
  assert.equal(lv.rules.release, 1); assert.equal(lv.rules.peek, 0.3);
  assert.deepEqual({ ...lv.show }, { rule: 'mid', outT: 3, maxTags: 2 });
  for (const s of Array.from(lv.sections).slice(0, -1)) assert.ok(s.rule && s.rule.split(' ').length <= 4 && s.rule === s.rule.toUpperCase(), `Regelzeile ${s.id}`);
  assert.equal(lv.sections[lv.sections.length - 1].rule, undefined, 'das Finale hat keine Regelzeile');
  assert.ok(/in Arbeit/.test(lv.menu));
  // Läuft bei Tempo 1 und 0,9 bis zum Sieg. Tempo ändert das Rennen, bleibt aber reproduzierbar
  const go = (tempo) => {
    const sim = makeSim(EBS, { seed: 6, aspect: '9:16', params: { mode: 'level', levelId: 'sp-probe', intro: 'on' }, tempo });
    for (let n = 0; sim.phase !== 'end' && n < 60 * 600; n++) sim.stepOnce();
    return sim;
  };
  const a = go(1), b = go(0.9), b2 = go(0.9);
  for (const sim of [a, b]) {
    assert.ok(sim.snapshot().ended && sim.winner >= 0, 'endet mit Siegerin');
    assert.equal(sim.stats.stuck + sim.stats.timeUp, 0);
    assert.ok(sim.checkInvariants().ok);
  }
  assert.equal(b.dt, EBS.DT * 0.9);
  assert.ok(EBS.TEMPO_OPTIONS.includes(0.9), 'der Export nimmt Tempo 0,9 an');
  assert.equal(b.stateHash(), b2.stateHash(), 'gleiches Tempo, gleicher Seed, gleicher Lauf');
  assert.notEqual(a.stateHash(), b.stateHash(), 'anderes Tempo ist ein anderes Rennen');
  // Vorschau: 0,6 s nach dem Schließen der ersten Schleuse liegt der Brennpunkt schon unter dem Becken
  const p = makeSim(EBS, { seed: 6, aspect: '9:16', params: { mode: 'level', levelId: 'sp-probe', intro: 'on' } });
  for (let n = 0; !(p.closeT >= 0 && p.t >= p.closeT + 0.6) && n < 60 * 60; n++) p.stepOnce();
  assert.ok(p.secNo === 0 && p.closeT >= 0 && p.releaseT < 0, 'Schleuse zu, noch nicht freigegeben');
  assert.ok(p.focus().y > p.sec.sch.box.y1, 'Kamera schaut in die nächste Etappe');
  // Frage im ersten Bild: vom Level, eine Folge darf sie ersetzen (nur Darstellung, gleicher Lauf)
  const mk = (hook) => new Sim({ seed: 3, params: { mode: 'level', levelId: 'clocktower', intro: 'off', ...(hook ? { hook } : {}) }, world: PORTRAIT });
  const h0 = mk(), h1 = mk('WHO SURVIVES THE REEF?');
  assert.equal(h0.hook, 'PICK YOUR MARBLE!'); assert.equal(h1.hook, 'WHO SURVIVES THE REEF?');
  for (let n = 0; n < 600; n++) { h0.stepOnce(); h1.stepOnce(); }
  assert.equal(h0.stateHash(), h1.stateHash());
});

test('Staffel 1 (Fahrplan P2): SMASH TOWER und UFO TOWER mit Zusatzteilen; die gewählten Seeds laufen wie gemessen', () => {
  const sm = LEVELS.smashtower, uf = LEVELS.ufotower;
  assert.deepEqual(Array.from(sm.sections, (s) => s.title), ['CARAMEL', 'WRECKING BALL', 'FREEZE RAY', 'FINAL']);
  assert.deepEqual(Array.from(uf.sections, (s) => s.title), ['MOON ZONE', 'UFO', 'BLACK HOLE', 'FINAL']);
  for (const lv of [sm, uf]) {
    assert.deepEqual(Array.from(lv.quota), [14, 10, 7, 1]);
    assert.equal(lv.cast, 'league24'); assert.equal(lv.sound, 'cues');
    assert.equal(lv.rules.release, 1); assert.equal(lv.rules.peek, 0.3);
    assert.deepEqual({ ...lv.show }, { rule: 'mid', outT: 3, maxTags: 2 });
    for (const s of Array.from(lv.sections).slice(0, -1)) assert.ok(s.rule && s.rule.split(' ').length <= 4 && s.rule === s.rule.toUpperCase(), `Regelzeile ${s.id}`);
    assert.ok(/in Arbeit/.test(lv.menu), 'in Arbeit, bis der Bilderbogen abgenommen ist');
  }
  const go = (levelId, seed) => {
    const sim = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId, intro: 'on' } });
    for (let n = 0; sim.phase !== 'end' && n < 60 * 600; n++) sim.stepOnce();
    return sim;
  };
  const kinds = (sim) => [...new Set(sim.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort();
  const what = (sim, kind, label) => sim.notes.filter((n) => n.kind === kind && n.what === label);
  // SMASH TOWER, Seed 174: COMET nimmt zweimal den letzten Platz, erwischt den goldenen Zahn und gewinnt
  const a = go('smashtower', 174);
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.roster[a.winner].name, 'COMET'); assert.equal(a.stateHash(), '053bcc74');
  assert.deepEqual(kinds(a), ['frozen', 'knocked', 'late']);
  assert.equal(what(a, 'luck', 'GOLDEN TOOTH').length, 3, 'Zahn in CARAMEL und in FREEZE RAY');
  assert.ok(what(a, 'bad', 'STICKY').length >= 1);
  // Kein Glück für eine, die im selben Augenblick ausscheidet (der Zahn sitzt nicht unter einer Grube)
  for (const n of what(a, 'luck', 'GOLDEN TOOTH')) assert.ok(!a.notes.some((o) => o.kind === 'out' && o.rid === n.rid && Math.abs(o.t - n.t) < 0.5));
  // UFO TOWER, Seed 300: GHOST gewinnt; Zahn und Kaugummi schon in der ersten Etappe, damit früh etwas passiert
  const b = go('ufotower', 300);
  assert.ok(b.snapshot().ended && b.checkInvariants().ok); assert.equal(b.stats.stuck + b.stats.timeUp, 0);
  assert.equal(b.roster[b.winner].name, 'GHOST'); assert.equal(b.stateHash(), '2b6134f1');
  assert.deepEqual(kinds(b), ['late', 'space', 'ufo']);
  assert.equal(what(b, 'luck', 'GOLDEN TOOTH').length, 6);
  const first = Math.min(...b.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad').map((n) => n.t));
  assert.ok(first < 6, 'erstes Ereignis in den ersten sechs Sekunden');
  for (const n of what(b, 'luck', 'GOLDEN TOOTH')) assert.ok(!b.notes.some((o) => o.kind === 'out' && o.how !== 'late' && o.rid === n.rid && Math.abs(o.t - n.t) < 0.5));
  // Ohne Zusatzteil bleibt eine Etappe wie bisher: LUCKY TOWER und die Galerie haben keinen Zahn am Trichter
  const c = run(18, { levelId: 'luckytower', intro: 'on' }, PORTRAIT);
  assert.equal(what(c, 'luck', 'GOLDEN TOOTH').length, 0);
});

test('Vorgezogen aus Staffel 3: FAIRYTALE TOWER und SNOWBALL TOWER, ungekürzte Teile; die gewählten Seeds laufen wie gemessen', () => {
  const fa = LEVELS.fairytower, sn = LEVELS.snowtower;
  assert.deepEqual(Array.from(fa.sections, (s) => s.title), ['SNAKES & LADDERS', 'THE FROG', 'DRAWBRIDGE', 'FINAL']);
  assert.deepEqual(Array.from(sn.sections, (s) => s.title), ['CATAPULT', 'HALFPIPE', 'SUDDEN DROP', 'FINAL']);
  assert.equal(fa.look, 'forestHoch'); assert.equal(sn.look, 'snowdayHoch');
  for (const lv of [fa, sn]) {
    assert.deepEqual(Array.from(lv.quota), [14, 10, 7, 1]);
    assert.equal(lv.cast, 'league24'); assert.equal(lv.sound, 'cues');
    assert.deepEqual({ ...lv.show }, { rule: 'mid', outT: 3, maxTags: 2 });
    for (const s of Array.from(lv.sections).slice(0, -1)) assert.ok(s.rule && s.rule.split(' ').length <= 4 && s.rule === s.rule.toUpperCase(), `Regelzeile ${s.id}`);
    assert.ok(/in Arbeit/.test(lv.menu), 'in Arbeit, bis der Bilderbogen abgenommen ist');
  }
  const go = (levelId, seed) => {
    const sim = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId, intro: 'on' } });
    for (let n = 0; sim.phase !== 'end' && n < 60 * 600; n++) sim.stepOnce();
    return sim;
  };
  const kinds = (sim) => [...new Set(sim.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort();
  const what = (sim, kind, label) => sim.notes.filter((n) => n.kind === kind && n.what === label);
  const firstEv = (sim) => Math.min(...sim.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t));
  // FAIRYTALE TOWER, Seed 182: TIGER nimmt erst die Leiter, dann die Schlange und gewinnt im Zielfoto
  const a = go('fairytower', 182);
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.roster[a.winner].name, 'TIGER'); assert.equal(a.stateHash(), 'c296ea75');
  assert.deepEqual(kinds(a), ['frog', 'late', 'moat']);
  assert.ok(what(a, 'luck', 'LADDER').length >= 3 && what(a, 'bad', 'SNAKE').length >= 3);
  assert.ok(firstEv(a) < 6, 'erstes Ereignis in den ersten sechs Sekunden');
  assert.ok(a.notes.some((n) => n.kind === 'photo'), 'Zielfoto');
  // SNOWBALL TOWER, Seed 131: FERN fliegt über den Graben, fällt in der HALFPIPE durch die Klappe und gewinnt trotzdem
  const b = go('snowtower', 131);
  assert.ok(b.snapshot().ended && b.checkInvariants().ok); assert.equal(b.stats.stuck + b.stats.timeUp, 0);
  assert.equal(b.roster[b.winner].name, 'FERN'); assert.equal(b.stateHash(), 'e927e297');
  assert.deepEqual(kinds(b), ['behind', 'late', 'moat']);
  assert.ok(what(b, 'luck', 'LAUNCHED').length >= 3 && what(b, 'luck', 'OVER THE TOP').length >= 3 && what(b, 'bad', 'DROPPED').length >= 3);
  assert.ok(firstEv(b) < 6, 'erstes Ereignis in den ersten sechs Sekunden');
  // Der Graben am Katapult ist nur im SNOWBALL TOWER Eiswasser (nur Bild); in der Galerie bleibt er ein Schacht
  const moat = (sim) => Array.from(sim.killPits.filter((p) => p.how === 'moat'), (p) => p.look || '');
  assert.deepEqual(moat(b), ['icewater']); assert.deepEqual(moat(a), ['water']);
  assert.deepEqual(moat(run(1, { levelId: 'lg-catapult' }, PORTRAIT)), ['']);
});

test('Kurzformat (K0): SNOWBALL TOWER neu mit zwei Teilen und Finale SNOWBALL!; Seed 78 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.snowball;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['SPEED STRIP', 'ICE BOWL', 'SNOWBALL!']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.cast, 'league24');
  assert.equal(lv.rules.release, 0.5); assert.equal(lv.rules.endHold, 1.2); assert.equal(lv.show.win, 'ESCAPED!');
  for (const s of Array.from(lv.sections)) assert.ok(s.rule && s.rule.split(' ').length <= 4 && s.rule === s.rule.toUpperCase(), `Regelzeile ${s.id}`);
  assert.equal(lv.sections[2].finale, 'snowball'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'snowball', intro: 'on' } });
  const a = make(78);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'GOLDIE'); assert.equal(a.stateHash(), '66d3bdf3');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['late', 'snowball']);
  assert.ok(Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t)) < 3, 'erstes Ereignis in 3 s');
  assert.ok(a.notes.some((n) => n.kind === 'photo'), 'Zielfoto');
  // Der Ball holt vor dem Sieg genau zwei, die letzte in den letzten 2,5 s, und nie die Siegerin
  const z = a.chasers[0], caught = [0, 1, 2, 3].filter((i) => z['ct' + i] >= 0 && z['ct' + i] <= a.winnerT);
  assert.equal(caught.length, 2); assert.ok(a.winnerT - z['ct' + caught[1]] < 2.5);
  assert.ok(![0, 1, 2, 3].some((i) => z['rid' + i] === a.winner));
  // Sichern mitten in der Verfolgung und in eine neue Simulation laden: gleiches Rennen, gleicher Ball
  const b = make(78);
  while (!(b.final && b.chasers[0].startAt >= 0 && b.chasers[0].n === 1)) b.stepOnce();
  const c = make(78); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), '66d3bdf3'); assert.equal(c.chasers[0].s, z.s); assert.equal(c.chasers[0].n, z.n);
  // Die alten Sprint-Türme behalten die Drehbühne und die Siegerkarte WINS!
  assert.equal(LEVELS.snowtower.show.win, undefined); assert.equal(LEVELS.snowtower.sections[3].title, 'FINAL');
});

test('Kurzformat (K1): CANDY TOWER mit kurzen Teilen und Finale FINAL JUMP; Seed 184 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.candy;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['COIN PUSHER', 'MOGULS', 'FINAL JUMP']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.show.win, 'LANDED IT!');
  assert.equal(lv.sections[2].finale, 'jump'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'candy', intro: 'on' } });
  const a = make(184);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'MINT'); assert.equal(a.stateHash(), 'b169e384');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['choco', 'late', 'pushed']);
  assert.ok(Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t)) < 3, 'erstes Ereignis in 3 s');
  assert.ok(a.notes.some((n) => n.kind === 'photo'), 'Zielfoto');
  // Drehbuch: die ersten beiden springen zu kurz, die dritte landet sicher und gewinnt; der letzte Sturz in den letzten 2 s
  const z = a.jumpers[0], choco = a.notes.filter((n) => n.kind === 'out' && n.how === 'choco' && n.t <= a.winnerT);
  assert.equal([0, 1, 2, 3].map((i) => z['p' + i]).join(''), '0012'); assert.equal(z.rid2, a.winner);
  assert.equal(choco.length, 2); assert.ok(a.winnerT - choco[1].t < 2);
  // Sichern nach dem ersten Sprung und in eine neue Simulation laden: gleiches Rennen, gleiches Drehbuch
  const b = make(184);
  while (!(b.final && b.jumpers[0].n === 1)) b.stepOnce();
  const c = make(184); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), 'b169e384'); assert.equal(c.jumpers[0].rid2, z.rid2);
  // Die Galerie behält die langen Fassungen (drei Abfahrten, alter Schieber)
  for (const [id, hash] of [['lg-moguls', '28b323cf'], ['lg-coinpusher', '231843ba']]) {
    const g = makeSim(EBS, { seed: 1, aspect: '9:16', params: { mode: 'level', levelId: id, intro: 'on' } });
    for (let n = 0; g.phase !== 'end' && n < 60 * 600; n++) g.stepOnce();
    assert.equal(g.stateHash(), hash, id);
  }
});

test('Kurzformat (K1): PRIZE TOWER mit kurzen Teilen und Finale THE CLAW; Seed 249 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.prize;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['KICKBACKS', 'CROSSING', 'THE CLAW']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.show.win, 'GOT PICKED!');
  assert.equal(lv.sections[2].finale, 'claw'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'prize', intro: 'on' } });
  const a = make(249);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'SUNNY'); assert.equal(a.stateHash(), '67e62a3b');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['hit', 'late']);
  const first = Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t));
  assert.ok(first < 3, `erstes Ereignis ${first}`);
  assert.equal(a.notes.find((n) => n.t === first).what, 'KICKED BACK');
  // Drehbuch: zweimal knapp vor der Glaswand abgerutscht (VIOLET, dann SUNNY), dann greift er SUNNY noch einmal; sie
  // gewinnt, weil der Greifer sie in den Schacht fallen lässt (nicht durch einen Zufallssprung)
  const z = a.claws[0], slips = a.notes.filter((n) => n.what === 'SLIPPED' || n.what === 'SO CLOSE');
  assert.deepEqual(Array.from(slips, (n) => `${n.what}:${a.roster[n.rid].name}`), ['SO CLOSE:VIOLET', 'SO CLOSE:SUNNY']);
  assert.equal(z.nSlip, 2); assert.equal(z.win, a.winner); assert.equal(z.ph, 7);
  assert.ok(a.winnerT - slips[1].t < 2, 'Entscheidung in den letzten 2 s');
  // Sichern nach dem ersten Abrutscher und in eine neue Simulation laden: gleiches Rennen, gleiches Drehbuch
  const b = make(249);
  while (!(b.final && b.claws[0].n === 1)) b.stepOnce();
  const c = make(249); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), '67e62a3b'); assert.equal(c.claws[0].win, a.winner);
  // Die Galerie behält die langen Fassungen
  for (const [id, hash] of [['lg-kickbacks', '1c92a195'], ['lg-crossing', '83a3c5a8']]) {
    const g = makeSim(EBS, { seed: 1, aspect: '9:16', params: { mode: 'level', levelId: id, intro: 'on' } });
    for (let n = 0; g.phase !== 'end' && n < 60 * 600; n++) g.stepOnce();
    assert.equal(g.stateHash(), hash, id);
  }
});

test('Kurzformat (K1): CUPCAKE TOWER mit kurzen Teilen und Finale MUSICAL CUPS; Seed 60 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.cupcake;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['ROULETTE', 'TOASTER', 'MUSICAL CUPS']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.show.win, 'GOT THE CUP!');
  assert.equal(lv.sections[2].finale, 'cups'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'cupcake', intro: 'on' } });
  const a = make(60);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'AQUA'); assert.equal(a.stateHash(), '3c03befc');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['cup', 'late', 'roulette']);
  const first = Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t));
  assert.ok(first < 3, `erstes Ereignis ${first}`);
  assert.equal(a.notes.find((n) => n.t === first).how, 'roulette');
  assert.ok(a.notes.some((n) => n.kind === 'luck' && n.what === 'GREEN POCKET'), 'Glück sichtbar');
  // Drehbuch: zweimal MUSIC STOPS!; in Runde 1 bleibt COBALT ohne Becher und fällt in die Teigschüssel, in Runde 2
  // stoppt die Musik, als AQUA näher am letzten Becher liegt als STEEL; AQUA sitzt darin und gewinnt
  const z = a.cupsF[0], cup = a.notes.filter((n) => n.kind === 'out' && n.how === 'cup');
  assert.equal(a.notes.filter((n) => n.kind === 'event' && n.what === 'MUSIC STOPS!').length, 2);
  assert.deepEqual(Array.from(cup, (n) => a.roster[n.rid].name), ['COBALT']); assert.equal(z.side, 1);
  assert.equal(z.win, a.winner); assert.equal(z.ph, 7); assert.equal(a.roster[z.r2].name, 'STEEL');
  assert.ok(z.tS2 - z.tPop < z.max2, 'Runde 2 stoppt im gesuchten Moment, nicht erst am Ende der Wartezeit');
  assert.ok(a.winnerT - z.tS2 < 2, 'Entscheidung in den letzten 2 s');
  // Sichern nach dem ersten MUSIC STOPS! und in eine neue Simulation laden: gleiches Rennen, gleiches Drehbuch
  const b = make(60);
  while (!(b.final && b.cupsF[0].ph === 2)) b.stepOnce();
  const c = make(60); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), '3c03befc'); assert.equal(c.cupsF[0].win, a.winner);
  // Die Galerie behält die langen Fassungen
  for (const [id, hash] of [['lg-roulette', 'f7417566'], ['lg-toaster', '56d4edcd']]) {
    const g = makeSim(EBS, { seed: 1, aspect: '9:16', params: { mode: 'level', levelId: id, intro: 'on' } });
    for (let n = 0; g.phase !== 'end' && n < 60 * 600; n++) g.stepOnce();
    assert.equal(g.stateHash(), hash, id);
  }
});

test('Kurzformat (K1): REEF TOWER mit Strudel, kurzen GEYSERS und Finale LAST DOOR; Seed 240 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.reef;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['WHIRLPOOL', 'GEYSERS', 'LAST DOOR']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.show.win, 'MADE IT IN!');
  assert.equal(lv.sections[2].finale, 'door'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'reef', intro: 'on' } });
  const a = make(240);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'ONYX'); assert.equal(a.stateHash(), '860b318e');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['chest', 'drain', 'late']);
  const first = Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t));
  assert.ok(first < 3, `erstes Ereignis ${first}`);
  assert.equal(a.notes.find((n) => n.t === first).how, 'drain');
  assert.ok(a.notes.some((n) => n.kind === 'bad' && n.what === 'SENT FLYING'), 'Geysir-Flug als Pech');
  // Drehbuch: Die Truhe beißt einmal (LIME, die Führende), knapp vor dem Sieg; ONYX rückt nach; die Tür fällt hinter der Siegerin zu, die Nächste
  // prallt an der geschlossenen Tür ab und bleibt draußen
  const z = a.doors[0], eaten = a.notes.filter((n) => n.kind === 'out' && n.how === 'chest');
  assert.deepEqual(Array.from(eaten, (n) => a.roster[n.rid].name), ['LIME']); assert.equal(z.bite, 0);
  assert.ok(eaten[0].t < a.winnerT && a.winnerT - eaten[0].t < 2, 'Biss in den letzten 2 s vor dem Sieg');
  assert.ok(z.slamAt >= 0 && z.slamAt <= a.world.t); assert.equal(z.lead, a.winner);
  const out = a.runners.filter((u) => !u.out && u.rid !== a.winner && u.pm.active && u.pm.y > z.yT);
  assert.ok(out.length >= 1 && out.every((u) => u.pm.x > z.xD), 'alle anderen vor der Tür');
  // Sichern nach dem Biss und in eine neue Simulation laden: gleiches Rennen, gleiches Drehbuch
  const b = make(240);
  while (!(b.final && b.doors[0].n === 1)) b.stepOnce();
  const c = make(240); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), '860b318e'); assert.equal(c.doors[0].lead, a.winner);
  // Die Galerie behält das schwarze Loch und die langen GEYSERS
  for (const [id, hash] of [['lg-blackhole', '4a5a2055'], ['lg-geysers', 'b87a8c11']]) {
    const g = makeSim(EBS, { seed: 1, aspect: '9:16', params: { mode: 'level', levelId: id, intro: 'on' } });
    for (let n = 0; g.phase !== 'end' && n < 60 * 600; n++) g.stepOnce();
    assert.equal(g.stateHash(), hash, id);
  }
});

test('Kurzformat (K1): ICE TOWER mit kurzem FREEZE RAY, BLOWER und Finale THIN ICE; Seed 155 läuft wie gemessen, Laden gleich', () => {
  const lv = LEVELS.ice;
  assert.deepEqual(Array.from(lv.sections, (s) => s.title), ['FREEZE RAY', 'BLOWER', 'THIN ICE']);
  assert.deepEqual(Array.from(lv.quota), [8, 4, 1]); assert.equal(lv.castN, 16); assert.equal(lv.show.win, 'SURVIVED!');
  assert.equal(lv.sections[2].finale, 'ice'); assert.ok(/in Arbeit/.test(lv.menu));
  const make = (seed) => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'ice', intro: 'on' } });
  const a = make(155);
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) a.stepOnce();
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.equal(a.roster[a.winner].name, 'VIOLET'); assert.equal(a.stateHash(), '9746b4df');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`); assert.ok(a.t - a.winnerT < 1.5, 'Sieg in den letzten 2 s');
  assert.deepEqual([...new Set(a.notes.filter((n) => n.kind === 'out').map((n) => n.how))].sort(), ['frozen', 'ice', 'late']);
  const first = Math.min(...a.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || n.kind === 'out').map((n) => n.t));
  assert.ok(first < 3, `erstes Ereignis ${first}`); assert.equal(a.notes.find((n) => n.t === first).how, 'frozen');
  // Drehbuch: Die Scholle bricht fünfmal; VIOLET entkommt zweimal knapp (CLOSE CALL), COCOA, STEEL und LIME fallen ins
  // Wasser, die Letzte auf dem Eis gewinnt und bleibt oben
  const z = a.ices[0], name = (n) => a.roster[n.rid].name;
  assert.equal(z.seq.slice(0, 5).join(''), 'NVNVV'); assert.equal(z.ev, 5); assert.equal(z.win, a.winner);
  assert.deepEqual(Array.from(a.notes.filter((n) => n.kind === 'out' && n.how === 'ice'), name), ['COCOA', 'STEEL', 'LIME']);
  assert.deepEqual(Array.from(a.notes.filter((n) => n.kind === 'luck' && n.what === 'CLOSE CALL'), name), ['VIOLET', 'VIOLET']);
  assert.ok(!a.runners.find((u) => u.rid === a.winner).out, 'die Siegerin bleibt auf dem Eis');
  // Sichern nach dem zweiten Bruch und in eine neue Simulation laden: gleiches Rennen, gleiches Drehbuch
  const b = make(155);
  while (!(b.secNo === b.ices[0].secNo && b.ices[0].ev === 2)) b.stepOnce();
  const c = make(155); c.loadState(b.saveState());
  for (const s of [b, c]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(c.stateHash(), '9746b4df'); assert.equal(c.ices[0].win, a.winner);
  // Die Galerie behält FREEZE RAY und BLOWER in voller Länge
  for (const [id, hash] of [['lg-freezeray', '56e3d435'], ['lg-blower', 'f15e60e7']]) {
    const g = makeSim(EBS, { seed: 1, aspect: '9:16', params: { mode: 'level', levelId: id, intro: 'on' } });
    for (let n = 0; g.phase !== 'end' && n < 60 * 600; n++) g.stepOnce();
    assert.equal(g.stateHash(), hash, id);
  }
});

test('Aus-Arten (T1): jede Meldung nennt Grund und Ort, jeder Grund hat einen englischen Text', () => {
  const { OUT_KINDS, outKind } = EBS.KnockoutLiga;
  for (const [how, k] of Object.entries(OUT_KINDS)) {
    assert.match(k.text, /^[A-Z ]+$/, `${how}: Text in Großbuchstaben`);
    assert.ok(['gate', 'fall', 'grab', 'morph', 'hunt', 'luck', 'arena', 'other'].includes(k.fam), `${how}: Familie`);
  }
  assert.equal(outKind('gibt-es-nicht').text, 'OUT');
  assert.equal(outKind('fell', true).text, 'LOCKED UP');
  const sim = run(3, { levelId: 'clocktower' }, PORTRAIT), outs = sim.notes.filter((n) => n.kind === 'out');
  assert.equal(outs.length, 17);   // 10 + 4 + 3; im Finale scheidet niemand aus
  for (const n of outs) {
    assert.ok(OUT_KINDS[n.how], `Grund ${n.how} steht in der Tabelle`);
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), 'Ort der Meldung');
    assert.equal(sim.roster[n.rid].how, n.how);
  }
  assert.ok(outs.some((n) => n.jail), 'Sturz ins Gefängnis ist markiert');
});

test('Greifer (T2): Kuckuck zählt als Aus, das Rohr trägt und lässt wieder los, Sichern und Laden bleibt gleich', () => {
  let cuckoo = 0, tube = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const sim = run(seed, { levelId: 'clocktower' }, PORTRAIT), outs = sim.notes.filter((n) => n.kind === 'out');
    const caught = outs.filter((n) => n.how === 'cuckoo').length;
    assert.ok(sim.snapshot().winner, `Seed ${seed} endet mit Siegerin`);
    assert.equal(outs.length - sim.notes.filter((n) => n.kind === 'luck' && n.back).length, 17, `Seed ${seed}: jede Murmel wird genau einmal gezählt`);
    assert.ok(caught <= 1, `Seed ${seed}: höchstens ein Fang je Rennen`);
    assert.ok(!sim.runners.some((u) => u.carried), `Seed ${seed}: niemand bleibt im Rohr`);
    cuckoo += caught; tube += sim.notes.filter((n) => n.kind === 'luck' && n.what === 'SHORTCUT').length;
  }
  assert.ok(cuckoo >= 1, 'der Kuckuck fängt in sechs Läufen mindestens einmal');
  assert.ok(tube >= 6, 'das Rohr hilft im Schnitt mindestens einer je Lauf');
  // Sichern, während eine Murmel im Rohr fährt, und in eine neue Simulation laden: gleiches Rennen
  const make = () => new Sim({ seed: 3, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT });
  const a = make();
  while (!a.runners.some((u) => u.carried) && a.t < 30) a.stepOnce();
  assert.ok(a.runners.some((u) => u.carried), 'Seed 3: eine Murmel fährt im Rohr');
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Auslöser (T4): die Kiste löst genau einmal aus, HURRY UP! macht die Zahnräder schneller, Laden bleibt gleich', () => {
  const ids = new Set();
  for (const seed of [1, 2, 4, 8]) {
    const sim = run(seed, { levelId: 'clocktower' }, PORTRAIT), ev = sim.notes.filter((n) => n.kind === 'event');
    assert.equal(ev.filter((n) => n.title === 'MYSTERY BOX!').length, 1, `Seed ${seed}: eine Kiste`);
    assert.equal(ev.filter((n) => n.id === 'hurry').length, 1, `Seed ${seed}: einmal HURRY UP!`);
    for (const n of ev) { assert.match(n.what, /^[A-Z !]+$/); ids.add(n.id); }
    const gears = sim.stage.elements.filter((el) => el.type === 'wheel' && el.gear);
    assert.ok(gears.length === 5 && gears.every((el) => el.warpK === 1.5), 'alle Zahnräder laufen nach HURRY UP! anderthalbmal so schnell');
    assert.ok(sim.snapshot().winner);
  }
  assert.ok(ids.has('double') && ids.has('safe') && ids.has('frenzy') && ids.has('confetti'), 'jede Folge der Kiste kommt vor');
  // Sichern kurz nach der Kiste (Pendel laufen doppelt so schnell) und in eine neue Simulation laden
  const make = () => new Sim({ seed: 2, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT });
  const a = make();
  while (!a.notes.some((n) => n.id === 'double') && a.t < 40) a.stepOnce();
  for (let n = 0; n < 30; n++) a.stepOnce();
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Rückkehr (T5): SECOND CHANCE bringt eine Gefangene zurück, die Zählung stimmt; BOUNCED BACK kostet kein Aus', () => {
  let backs = 0, bounces = 0;
  for (const seed of [4, 5, 8, 9, 10, 11]) {
    const sim = run(seed, { levelId: 'clocktower' }, PORTRAIT);
    const outs = sim.notes.filter((n) => n.kind === 'out').length, back = sim.notes.filter((n) => n.kind === 'luck' && n.back);
    assert.ok(sim.snapshot().winner, `Seed ${seed} endet mit Siegerin`);
    assert.ok(back.length <= 1, `Seed ${seed}: höchstens eine Rückkehr`);
    assert.equal(outs - back.length, 17, `Seed ${seed}: Aus minus Rückkehr`);
    assert.equal(sim.roster.filter((m) => m.alive).length, 7, `Seed ${seed}: sieben im Finale`);
    assert.equal(sim.outList.length, 17, `Seed ${seed}: Liste der Ausgeschiedenen`);
    assert.equal(sim.stats.stuck, 0); assert.equal(sim.stats.timeUp, 0);
    backs += back.length; bounces += sim.notes.filter((n) => n.kind === 'luck' && n.what === 'BOUNCED BACK').length;
  }
  assert.ok(backs >= 2, 'Rückkehr kommt in den sechs Läufen mindestens zweimal vor');
  assert.ok(bounces >= 2, 'das Trampolin im Loch wirft mindestens zweimal zurück');
  // Sichern gleich nach der Rückkehr und in eine neue Simulation laden
  const make = () => new Sim({ seed: 8, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT });
  const a = make();
  while (!a.notes.some((n) => n.back) && a.t < 40) a.stepOnce();
  assert.ok(a.notes.some((n) => n.back), 'Seed 8: Rückkehr');
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let n = 0; s.phase !== 'end' && n < 60 * 120; n++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('STICKY (U1): der Kaugummi bremst, meldet höchstens alle 2,5 s und kostet kein Aus; Laden bleibt gleich', () => {
  let n = 0;
  for (const seed of [1, 2, 3]) {
    const sim = run(seed, { levelId: 'clocktower' }, PORTRAIT);
    const bad = sim.notes.filter((q) => q.kind === 'bad');
    for (let i = 0; i < bad.length; i++) {
      assert.equal(bad[i].what, 'STICKY');
      if (i) assert.ok(bad[i].t - bad[i - 1].t > 2.5, `Seed ${seed}: Abstand der Meldungen`);
    }
    assert.ok(sim.snapshot().winner, `Seed ${seed} endet mit Siegerin`);
    n += bad.length;
  }
  assert.ok(n >= 3, 'der Kaugummi greift in drei Läufen mindestens dreimal');
  // Auf dem Fleck ist keine Murmel schneller als die Grenze
  const make = () => new Sim({ seed: 3, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT });
  const a = make(), gum = a.stage.elements.find((el) => el.type === 'sticky');
  assert.ok(gum, 'Fleck in der ersten Etappe');
  let seen = 0;
  while (!a.notes.some((q) => q.kind === 'bad') && a.t < 20) a.stepOnce();
  for (let k = 0; k < 20; k++) {
    a.stepOnce();
    // gleich nach dem Schritt geprüft: die Logik deckelt nach der Physik
    for (const u of a.runners) if (u.pm.active && u.pm.collide && gum.on(u.pm.x, u.pm.y)) { seen++; assert.ok(Math.hypot(u.pm.vx, u.pm.vy) <= gum.max + 1e-6); }
  }
  assert.ok(seen > 0, 'mindestens eine Murmel lag auf dem Fleck');
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Gags (B8): PHEW! meldet je Schleuse genau die Murmel auf dem letzten freien Platz; alte Level melden nichts', () => {
  const sim = run(3, { levelId: 'clocktower' }, PORTRAIT), ph = sim.notes.filter((q) => q.kind === 'phew');
  assert.equal(ph.length, 3, 'drei Schleusen, drei Meldungen');
  for (const q of ph) assert.ok(sim.roster[q.rid], 'Meldung nennt eine Murmel');
  assert.ok(!sim.notes.some((q) => q.kind === 'out' && q.t <= ph[0].t && q.rid === ph[0].rid), 'wer PHEW! hat, ist an dieser Schleuse nicht raus');
  const old = run(1, { levelId: 'bench-avalanche' }, PORTRAIT);
  assert.ok(!old.notes.some((q) => q.kind === 'phew' || q.kind === 'bad'));
});

test('Zonen (T3): Kleber deckelt, Eis rutscht, Mond fällt langsam, Gebläse hebt und setzt im Takt aus, Pfeile schieben', () => {
  const { World } = EBS.KnockoutPhysics, H = 1 / 60;
  const fall = (area, s = 0.5) => { const w = new World(); if (area) w.addArea(area); const m = w.addMarble({ x: 500, y: 500, r: 28 }); for (let t = 0; t < s; t += H) w.step(H); return m; };
  const big = { x0: 0, y0: 0, x1: 1000, y1: 3000 };
  // Mond: ein Viertel der Schwerkraft; Kleber: nie schneller als vmax; Gebläse: steigt, höchstens vcap schnell
  const free = fall(null), moon = fall({ ...big, g: 0.25 });
  assert.ok(Math.abs(moon.vy / free.vy - 0.25) < 0.02, `Mond ${moon.vy} zu frei ${free.vy}`);
  assert.ok(fall({ ...big, vmax: 150 }).vy <= 150 + 1e-9);
  const up = fall({ ...big, y0: -5000, fy: -3000, vcap: 420 }, 2);
  assert.ok(up.vy < -380 && up.vy > -440, `Gebläse ${up.vy}`);
  assert.ok(fall({ ...big, y0: -5000, fx: 700, fy: -3000, vcap: 420 }, 1).vx > 100, 'Gebläse mit Seitenschub');
  // im Takt: aus heißt freier Fall
  assert.equal(fall({ ...big, fy: -3000, vcap: 420, on: () => false }).vy, free.vy);
  // Pfeile: schieben in ihre Richtung
  assert.ok(fall({ ...big, fx: 2600, fy: 0, vcap: 950 }).vx > 500);
  // Eis: auf einer schiefen Bahn rutscht die Murmel schneller als sie rollt (Rollen kostet Schwung)
  const ramp = (area) => {
    const w = new World(); w.addStatic({ ax: 0, ay: 0, bx: 1000, by: 577, rad: 10 }); if (area) w.addArea(area);
    const m = w.addMarble({ x: 100, y: 57.7 - 39, r: 28 }); for (let t = 0; t < 0.8; t += H) w.step(H); return Math.hypot(m.vx, m.vy);
  };
  assert.ok(ramp({ ...big, y0: -500, fric: 0.01 }) > 1.2 * ramp(null), 'Eis schneller als Holz');
  // Gummi: springt höher zurück
  const drop = (area) => { const w = new World(); w.addStatic({ ax: 0, ay: 800, bx: 1000, by: 800, rad: 10 }); if (area) w.addArea(area); const m = w.addMarble({ x: 500, y: 400, r: 28 });
    let top = 800; for (let t = 0; t < 1.6; t += H) { w.step(H); if (t > 0.6) top = Math.min(top, m.y); } return top; };
  assert.ok(drop({ ...big, rest: 0.92 }) < drop(null) - 100, 'Gummi wirft höher');
  // Zonen kommen nur in Leveln vor, die sie bauen
  assert.equal(new Sim({ seed: 1, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT }).world.areas.length, 0);
});

test('Galerie Zonen (B10): jedes Teil läuft durch, die Quote stimmt, Meldungen mit Pause; Laden mitten im Gebläse bleibt gleich', () => {
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B10');
  assert.equal(parts.length, 6);
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    assert.equal(sim.notes.filter((n) => n.kind === 'out').length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0); assert.equal(sim.stats.timeUp, 0);
    assert.ok(sim.world.areas.length >= 1, `${P.id}: Zone gebaut`);
    for (const [what, gap] of [['STICKY', 2.4], ['SPEED STRIP', 1.1]]) {
      const q = sim.notes.filter((n) => n.what === what);
      for (let i = 1; i < q.length; i++) assert.ok(q[i].t - q[i - 1].t > gap, `${P.id}: ${what} mit Pause`);
    }
  }
  assert.ok(run(1, { levelId: 'lg-caramel' }, PORTRAIT).notes.some((n) => n.kind === 'bad' && n.what === 'STICKY'));
  assert.ok(run(1, { levelId: 'lg-speedstrip' }, PORTRAIT).notes.some((n) => n.kind === 'luck' && n.what === 'SPEED STRIP'));
  const make = () => new Sim({ seed: 2, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'lg-blower' }, world: PORTRAIT });
  const a = make();
  while (!a.runners.some((u) => u.pm.area) && a.t < 20) a.stepOnce();
  assert.ok(a.runners.some((u) => u.pm.area), 'eine Murmel ist im Gebläse');
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Galerie Charge A (B11): jedes Teil läuft durch, Quote stimmt, Gruben nennen ihren Grund; Laden mitten in der Presse bleibt gleich', () => {
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B11');
  assert.equal(parts.length, 7);
  const how = {};
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    const outs = sim.notes.filter((n) => n.kind === 'out');
    assert.equal(outs.length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0); assert.equal(sim.stats.timeUp, 0);
    for (const n of outs) (how[P.id] = how[P.id] || new Set()).add(n.how);
  }
  // Die Gefahren-Teile werfen über ihre eigene Grube hinaus (Grund steht auf der Karte), die anderen nur am Ende
  assert.ok(how.luckyslots.has('door'), 'LUCKY SLOTS: WRONG DOOR');
  assert.ok(how.coinpusher.has('pushed'), 'COIN PUSHER: PUSHED OFF');
  assert.ok(how.wreckingball.has('knocked'), 'WRECKING BALL: KNOCKED OUT');
  assert.ok(EBS.KnockoutLiga.OUT_KINDS.pushed, 'PUSHED OFF ist ein Aus-Grund');
  const make = () => new Sim({ seed: 3, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'lg-press' }, world: PORTRAIT });
  const a = make();
  while (a.t < 4.3) a.stepOnce();
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Galerie Charge E (B15): jedes Teil läuft durch, Quote stimmt, Gondeln und Flug melden sich; Strudel, Durchfall-Zone, Laden mitten im Riesenrad', () => {
  // Strudel dreht gegen den Uhrzeigersinn (oben nach links); Zone pass: die Murmel fällt durch einen bewegten Körper
  const { World } = EBS.KnockoutPhysics, H = 1 / 60;
  const w1 = new World(); w1.addArea({ x0: 0, y0: 0, x1: 1000, y1: 1200, g: 0, swirl: { x: 500, y: 600, a: 900 } });
  const m1 = w1.addMarble({ x: 500, y: 500, r: 28 }); for (let t = 0; t < 0.2; t += H) w1.step(H);
  assert.ok(m1.vx < -150 && Math.abs(m1.vy) < 40, `Strudel ${m1.vx} ${m1.vy}`);
  const plate = (pass) => { const w = new World(); w.addBody({ shapes: [{ ax: -200, ay: 0, bx: 200, by: 0, rad: 10 }], pose: () => ({ x: 500, y: 700, a: 0 }) });
    if (pass) w.addArea({ x0: 0, y0: 0, x1: 1000, y1: 2000, pass: true }); const m = w.addMarble({ x: 500, y: 500, r: 28 }); for (let t = 0; t < 0.8; t += H) w.step(H); return m.y; };
  assert.ok(plate(false) < 700 && plate(true) > 900, 'pass fällt durch');
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B15');
  assert.equal(parts.length, 8);
  const what = new Set(), how = new Set();
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    const outs = sim.notes.filter((n) => n.kind === 'out');
    assert.equal(outs.length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0, `${P.id} Seed ${seed}: fest`); assert.equal(sim.stats.timeUp, 0);
    for (const n of sim.notes) { if (n.what) what.add(n.what); if (n.how) how.add(n.how); }
  }
  for (const w of ['TRAPDOOR', 'GOLD CAR', 'BULLSEYE', 'SHORT SHOT', 'OVER THE TOP', 'DROPPED', 'GEYSER RIDE', 'GOLDEN TOOTH']) assert.ok(what.has(w), w);
  assert.ok(how.has('space'), 'BLACK HOLE: LOST IN SPACE');
  // Alte Level kennen keine Gondel-Arten; Laden mitten in der Fahrt bleibt gleich (Falltür und Kippen hängen nur an der Zeit)
  assert.ok(!new Sim({ seed: 1, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'clocktower' }, world: PORTRAIT }).wheels.length);
  const make = () => new Sim({ seed: 3, params: { mode: 'level', level: 'standard', intro: 'off', levelId: 'lg-ferris' }, world: PORTRAIT });
  const a = make();
  while (a.t < 6.2) a.stepOnce();
  const b = make(); b.loadState(a.saveState());
  for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
  assert.equal(a.stateHash(), b.stateHash());
});

test('Galerie Charge B (B12): Greifer in vielen Gesichtern; jedes Teil läuft durch, Quote stimmt, Laden mitten im Griff', () => {
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B12');
  assert.equal(parts.length, 9);
  const what = new Set(), how = new Set();
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    const outs = sim.notes.filter((n) => n.kind === 'out');
    assert.equal(outs.length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0, `${P.id} Seed ${seed}: fest`); assert.equal(sim.stats.timeUp, 0);
    for (const n of sim.notes) { if (n.what) what.add(n.what); if (n.how) how.add(n.how); }
  }
  for (const w of ['HELPING HAND', 'HOOKED', 'LET GO!', 'EXPRESS', 'RETURN TO SENDER', 'LOOP', 'LADDER', 'SNAKE']) assert.ok(what.has(w), w);
  for (const h of ['claw', 'ufo', 'vacuum', 'chest', 'frog']) assert.ok(how.has(h), h);
  // Laden, während der Greifarm eine Murmel zur Preiskiste trägt und während ein Haken eine trägt: gleicher Ausgang
  for (const [id, until] of [['lg-claw', (s) => s.grabbers.some((g) => g.heldRid >= 0 && s.world.t - g.heldT > g.dur)], ['lg-hooks', (s) => s.grabbers.some((g) => g.heldRid >= 0)]]) {
    const make = () => new Sim({ seed: 4, params: { mode: 'level', level: 'standard', intro: 'off', levelId: id }, world: PORTRAIT });
    const a = make();
    for (let k = 0; !until(a) && k < 60 * 60; k++) a.stepOnce();
    assert.ok(until(a), `${id}: Griff erreicht`);
    const b = make(); b.loadState(a.saveState());
    for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
    assert.equal(a.stateHash(), b.stateHash(), id);
  }
});

test('Galerie Charge C (B13): Ereignis-Teile; jedes Teil läuft durch, Quote stimmt, Laden mitten im Ereignis', () => {
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B13');
  assert.equal(parts.length, 9);
  const what = new Set(), how = new Set();
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    const outs = sim.notes.filter((n) => n.kind === 'out');
    assert.equal(outs.length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0, `${P.id} Seed ${seed}: fest`); assert.equal(sim.stats.timeUp, 0);
    for (const n of sim.notes) { if (n.what) what.add(n.what); if (n.how) how.add(n.how); }
    if (P.id === 'goldrush') assert.ok(sim.notes.filter((n) => n.what === 'GOLD RUSH').length <= 1, `GOLD RUSH Seed ${seed}: höchstens eine Meldung`);
  }
  for (const w of ['OPEN SESAME!', 'OPEN SESAME', 'LAUNCHED', 'GREEN POCKET', 'MUSIC STOPS!', 'REVERSE!', 'GOLD RUSH!', 'GOLD RUSH']) assert.ok(what.has(w), w);
  for (const h of ['moat', 'roulette', 'cup']) assert.ok(how.has(h), h);
  // Laden, während ein Eimer kippt, während die Klappe nach der Druckplatte offen steht und nachdem die Musik stoppt
  const tipped = (s) => s.stage.elements.some((e) => e.type === 'bucket' && e.tipAt >= 0 && s.world.t - e.tipAt > 0.2);
  const fired = (s) => s.triggers.some((g) => g.firedAt >= 0 && s.world.t - g.firedAt > 0.3);
  for (const [id, until] of [['lg-bucketline', tipped], ['lg-pressureplate', fired], ['lg-musicalcups', fired]]) {
    const make = () => new Sim({ seed: 4, params: { mode: 'level', level: 'standard', intro: 'off', levelId: id }, world: PORTRAIT });
    const a = make();
    for (let k = 0; !until(a) && k < 60 * 60; k++) a.stepOnce();
    assert.ok(until(a), `${id}: Ereignis erreicht`);
    const b = make(); b.loadState(a.saveState());
    for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
    assert.equal(a.stateHash(), b.stateHash(), id);
  }
});

test('Galerie Charge D (B14): neue Siebe; jedes Teil läuft durch, Quote stimmt, jede Grube nennt ihren Grund; Laden mitten im Sieb', () => {
  const parts = EBS.KnockoutLigaParts.PARTS.filter((P) => P.batch === 'B14');
  assert.equal(parts.length, 7);
  const what = new Set(), how = new Set();
  for (const P of parts) for (const seed of [1, 2]) {
    const sim = run(seed, { levelId: `lg-${P.id}` }, PORTRAIT);
    assert.equal(sim.phase, 'end', `${P.id} Seed ${seed} endet`);
    const outs = sim.notes.filter((n) => n.kind === 'out');
    assert.equal(outs.length, P.field - P.keep, `${P.id} Seed ${seed}: Aus`);
    assert.equal(sim.stats.stuck, 0, `${P.id} Seed ${seed}: fest`); assert.equal(sim.stats.timeUp, 0);
    for (const n of sim.notes) { if (n.what) what.add(n.what); if (n.how) how.add(n.how); }
  }
  for (const h of ['ice', 'rejected', 'hit', 'moat', 'frozen', 'behind', 'last']) { assert.ok(how.has(h), h); assert.ok(EBS.KnockoutLiga.OUT_KINDS[h], `${h} hat einen Text`); }
  assert.ok(what.has('DERAILED'), 'CROSSING: DERAILED');
  // Laden, während eine Eisplatte bricht, nachdem der Strahler eingefroren hat und während Murmeln die rote Kiste passieren
  const el = (s, type) => s.stage.elements.filter((e) => e.type === type);
  const cases = [
    ['lg-thinice', (s) => el(s, 'iceplate').some((e) => e.brokeAt >= 0 && s.world.t - e.brokeAt > 0.1)],
    ['lg-freezeray', (s) => el(s, 'freezer').some((e) => e.count > 0)],
    ['lg-redbox', (s) => el(s, 'redbox').some((e) => e.npassed >= 4)],
  ];
  for (const [id, until] of cases) {
    const make = () => new Sim({ seed: 4, params: { mode: 'level', level: 'standard', intro: 'off', levelId: id }, world: PORTRAIT });
    const a = make();
    for (let k = 0; !until(a) && k < 60 * 60; k++) a.stepOnce();
    assert.ok(until(a), `${id}: Ereignis erreicht`);
    const b = make(); b.loadState(a.saveState());
    for (const s of [a, b]) for (let k = 0; s.phase !== 'end' && k < 60 * 120; k++) s.stepOnce();
    assert.equal(a.stateHash(), b.stateHash(), id);
  }
});

test('Ton für Shorts (Fahrplan P1): Klänge zu Meldungen und Grundgeräusch nur auf Wahl; das Rennen bleibt gleich', () => {
  const C = EBS.KnockoutCues, sc = loadKnockoutScenario().getScenario('knockout');
  // Zuordnung Meldung → Klang
  assert.equal(C.cueOf({ kind: 'luck' }), 'cue_luck'); assert.equal(C.cueOf({ kind: 'luck', back: true }), 'cue_back');
  assert.equal(C.cueOf({ kind: 'bad' }), 'cue_bad'); assert.equal(C.cueOf({ kind: 'event', id: 'hurry' }), 'cue_hurry');
  assert.equal(C.cueOf({ kind: 'event', id: 'double' }), 'cue_event'); assert.equal(C.cueOf({ kind: 'event', id: 'back' }), '');
  assert.equal(C.cueOf({ kind: 'out', how: 'frozen' }), 'cue_freeze'); assert.equal(C.cueOf({ kind: 'out', how: 'late' }), '');
  assert.equal(C.cueOf({ kind: 'winner' }), 'cue_outro'); assert.equal(C.cueOf({ kind: 'leader' }), '');
  for (const how of Object.keys(C.OUT)) assert.ok(EBS.KnockoutLiga.OUT_KINDS[how], `Aus-Grund ${how} ist bekannt`);
  // Jeder Klang lässt sich erzeugen, jede Schleife liegt in assets/audio
  for (const [key, def] of Object.entries(C.EVENTS)) for (const s of def.samples) assert.ok(synthSample(s).length > 1000, `${key}: ${s}`);
  for (const [world, bed] of Object.entries(C.BEDS)) assert.ok(existsSync(join(AUDIO_DIR, bed.file)), `${world}: ${bed.file}`);
  // Wahl: alte Level und der erschienene LUCKY TOWER wie bisher, die neue Vorlage mit Klängen ohne Grundgeräusch
  // (Entscheidung nach der Hörprobe, 08.12.2026); das Grundgeräusch bleibt als Einstellung full
  const audio = (p) => sc.audioForParams(sc.normalizeParams({ mode: 'level', ...p }));
  assert.equal(audio({ levelId: 'luckytower' }), sc.audio); assert.equal(audio({ levelId: 'clocktower', look: 'reef' }), sc.audio);
  assert.equal(sc.audioForParams(sc.normalizeParams({ mode: 'race' })), sc.audio);
  assert.deepEqual([sc.audio.fixedGainDb, sc.audio.ceilingDb, sc.audio.background, Object.keys(sc.audio.events).length], [1, -6, undefined, 15]);
  const full = audio({ levelId: 'sp-probe', tone: 'full' }), cues = audio({ levelId: 'sp-probe' }), loud = audio({ levelId: 'clocktower', look: 'reef', tone: 'loud' });
  assert.equal(EBS.KnockoutLevels.LEVELS['sp-probe'].sound, 'cues');
  assert.equal(full.background.file, 'liga-bed-oven.ogg'); assert.equal(cues.background, undefined);
  assert.deepEqual([full.fixedGainDb, full.ceilingDb, full.mixProfile], [1, -6, 'marbleworks-soft-v1']);
  assert.deepEqual([loud.fixedGainDb, loud.ceilingDb, loud.background.file, loud.background.gainDb], [4, -3, 'liga-bed-reef.ogg', C.BEDS.reef.gainDb + 3]);
  // Vorrang: Sieg, Aus und Ziel zuerst, dann die neuen Klänge, dann der Aufprall
  const order = Object.keys(full.events);
  assert.deepEqual(order.slice(0, 3), ['winner', 'knockout', 'finish']);
  assert.ok(order.indexOf('cue_luck') > order.indexOf('fall') && order.indexOf('cue_void') < order.indexOf('hit_track'));
  // Gleicher Lauf mit und ohne Klänge; ohne Wahl entsteht kein einziges neues Klang-Ereignis
  const go = (levelId, tone) => {
    const sim = makeSim(EBS, { seed: 6, aspect: '9:16', params: { mode: 'level', levelId, intro: 'on', ...(tone ? { tone } : {}) } }), types = new Set();
    for (let n = 0, seen = 0; sim.t < 16 && n < 60 * 60; n++) { sim.stepOnce(); for (; seen < sim.eventSeq; seen++) types.add(sim.events[seen % sim.events.length].type); }
    return { sim, cues: [...types].filter((t) => t.startsWith('cue_')) };
  };
  const a = go('sp-probe', 'classic'), b = go('sp-probe'), c = go('luckytower');
  assert.equal(a.sim.stateHash(), b.sim.stateHash(), 'Klänge ändern das Rennen nicht');
  assert.deepEqual(a.cues, []); assert.deepEqual(c.cues, []); assert.equal(c.sim.tone, 'classic'); assert.equal(b.sim.tone, 'cues');
  assert.ok(b.cues.includes('cue_luck') || b.cues.includes('cue_bad'), `Klänge im Lauf: ${b.cues}`);
  assert.ok(b.sim.eventSeq > a.sim.eventSeq);
  // Mischplan: ein neuer Klang bekommt vollen Pegel, auch wenn im selben Schritt Aufprall anliegt
  const ev = (seq, type) => ({ seq, step: 100, t: 1, type, x: 500, y: 900, p: 0.5, c: 0 });
  const plan = sc.createAudioMixPlan([ev(0, 'hit_track'), ev(1, 'hit_marble'), ev(2, 'peg'), ev(3, 'cue_luck')],
    { cfg: { params: sc.normalizeParams({ mode: 'level', levelId: 'sp-probe' }), video: { aspect: '9:16', volume: {} } } });
  assert.equal(plan.events[3].gain, 1); assert.equal(plan.events.filter((d) => d.gain > 0).length, 3);
});

test('Jagd (J1): Probe-Strecke in beiden Formaten, genau escape am Ausgang, Abstand der Fänge; Laden mitten in der Jagd bleibt gleich', () => {
  const HK = EBS.KnockoutHunt;
  assert.equal(EBS.KnockoutLiga.OUT_KINDS.eaten.fam, 'hunt'); assert.equal(EBS.KnockoutLiga.OUT_KINDS.zapped.fam, 'hunt');
  assert.equal(EBS.KnockoutLiga.OUT_KINDS.slimed.fam, 'hunt');
  assert.ok(/in Arbeit/.test(LEVELS['jagd-probe'].menu)); assert.ok(menu().some(([id]) => id === 'jagd-probe'));
  assert.equal(resolve({ levelId: 'jagd-probe' }, true).id, 'jagd-probe-hoch');
  assert.equal(resolve({ levelId: 'jagd-probe-hoch' }, false).id, 'jagd-probe');
  assert.deepEqual(Array.from(HK.STATE).filter((k) => !/^(rid|ct|sa|sx|sy|sv)\d+$|^sk$/.test(k)).length, 16);
  for (const [aspect, levelId, seed] of [['9:16', 'jagd-probe-hoch', 1], ['16:9', 'jagd-probe', 1]]) {
    const make = () => makeSim(EBS, { seed, aspect, params: { mode: 'level', levelId: 'jagd-probe', intro: 'off' } });
    const a = make(); let left = -1, winT = -1;
    assert.equal(a.level.id, levelId); assert.ok(a.hunter && a.hunt);
    for (let n = 0; a.phase !== 'end' && n < 60 * 300; n++) {
      a.stepOnce();
      if (left < 0 && a.winnerT >= 0) { left = a.runners.filter((u) => !u.out).length; winT = a.t; }
    }
    assert.ok(a.snapshot().ended && a.checkInvariants().ok, aspect); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
    assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
    const H = a.hunt, z = a.hunter;
    assert.equal(left, H.escape, `${aspect}: genau ${H.escape} am Ausgang`);
    const ct = []; for (let i = 0; i < z.n; i++) ct.push(z['ct' + i]);
    const hunt = ct.filter((t) => t < winT - 1e-9);
    for (let i = 1; i < hunt.length; i++) assert.ok(hunt[i] - hunt[i - 1] >= H.gapMin - 1e-9, `${aspect}: Abstand ${hunt[i] - hunt[i - 1]}`);
    const outs = a.notes.filter((n) => n.kind === 'out');
    assert.ok(outs.length > 0 && outs.every((n) => n.how === 'eaten'), `${aspect}: Aus-Grund eaten`);
    assert.ok(![...Array(z.n).keys()].some((i) => z['rid' + i] === a.winner), 'die Siegerin wird nie gefressen');
    // Sichern nach dem ersten Fang, in eine neue Simulation laden: gleiches Rennen, gleicher Jäger
    const b = make();
    while (!(b.hunter.n === 1)) b.stepOnce();
    const c = make(); c.loadState(b.saveState());
    for (let n = 0; c.phase !== 'end' && n < 60 * 300; n++) c.stepOnce();
    assert.equal(c.stateHash(), a.stateHash(), `${aspect}: Laden gleich`);
    for (const k of HK.STATE) assert.equal(c.hunter[k], z[k], `${aspect}: Jäger ${k}`);
  }
  // Alte Level kennen keinen Jäger
  const old = run(3, { levelId: 'clocktower' }, PORTRAIT);
  assert.equal(old.hunt, null); assert.equal(old.hunter, null);
});

test('Jagd (J2): Gewitterwolke und STORM TOWER: Länge, erster Fang, Kante steigt nie, Marke springt, Laden gleich', () => {
  const HK = EBS.KnockoutHunt, L = LEVELS.stormtower;
  assert.equal(L.format, 'short'); assert.equal(L.castN, 12); assert.equal(L.rules.hunt.kind, 'storm'); assert.equal(L.rules.hunt.escape, 1);
  assert.deepEqual([L.rules.hunt.first, L.rules.hunt.beat], [3.5, 1.8]); assert.equal(L.sound, 'cues'); assert.ok(/in Arbeit/.test(L.menu));
  for (const room of ['shortcut', 'alley', 'gum', 'bounce', 'speed']) assert.ok(HK.STORM_ROOMS.includes(room), room);
  assert.equal(EBS.KnockoutCues.cueOf({ kind: 'out', how: 'zapped' }), 'cue_zap');
  // Seed 164 (Seed-Suche J2): Die Marke springt viermal, die Siegerin COCOA war vorher markiert
  const make = () => makeSim(EBS, { seed: 164, aspect: '9:16', params: { mode: 'level', levelId: 'stormtower', intro: 'off' } });
  const a = make(), marked = new Set(), cues = new Set();
  let ey = a.hunter.ey, rose = 0, seen = 0;
  for (let n = 0; a.phase !== 'end' && n < 60 * 40; n++) {
    a.stepOnce();
    if (a.hunter.ey < ey - 1e-9) rose++;
    ey = a.hunter.ey;
    if (a.hunter.mark >= 0) marked.add(a.hunter.mark);
    for (; seen < a.eventSeq; seen++) cues.add(a.events[seen % a.events.length].type);
  }
  const z = a.hunter;
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.ok(z.ct0 < 4, `erster Fang ${z.ct0}`);
  assert.equal(rose, 0, 'die Kante steigt nie');
  assert.equal(z.n, 11); assert.equal(a.runners.filter((u) => !u.out).length, 1);
  assert.ok(a.notes.filter((q) => q.kind === 'out').every((q) => q.how === 'zapped'));
  assert.ok(z.jumps >= 2 && marked.has(a.winner), `Sprünge ${z.jumps}, Siegerin markiert ${marked.has(a.winner)}`);
  assert.equal(a.roster[a.winner].name, 'COCOA');
  assert.ok(cues.has('cue_rumble') && cues.has('cue_zap'), 'Grollen und Blitz im Ton');
  // Sichern nach dem dritten Fang, in eine neue Simulation laden: gleiches Rennen, gleiche Wolke
  const b = make();
  while (b.hunter.n < 3) b.stepOnce();
  const c = make(); c.loadState(b.saveState());
  for (let n = 0; c.phase !== 'end' && n < 60 * 40; n++) c.stepOnce();
  assert.equal(c.stateHash(), a.stateHash());
  for (const k of HK.STATE) assert.equal(c.hunter[k], z[k], `Wolke ${k}`);
  // Die Probe-Strecke nimmt die Wolke auch quer (Jäger wählbar)
  const q = makeSim(EBS, { seed: 2, aspect: '16:9', params: { mode: 'level', levelId: 'jagd-probe', intro: 'off', hunter: 'storm' } });
  for (let n = 0; q.phase !== 'end' && n < 60 * 120; n++) q.stepOnce();
  assert.ok(q.snapshot().ended && q.hunter.n > 0 && q.notes.filter((x) => x.kind === 'out').every((x) => x.how === 'zapped'));
});

test('Jagd (J9): THE MAP IS BURNING: Länge, erster Fang bis 3 s, Kamera folgt dem Blatt (Schutzzone), Funkenflug, Duell am Tor, Laden gleich', () => {
  const HK = EBS.KnockoutHunt, L = LEVELS.papermap, S = HK.SAFE;
  assert.equal(L.format, 'short'); assert.equal(L.castN, 12); assert.equal(L.rules.hunt.kind, 'burn'); assert.equal(L.rules.hunt.escape, 1);
  assert.equal(L.sound, 'cues'); assert.ok(/in Arbeit/.test(L.menu)); assert.ok(L.paper && L.safe && L.cam.follow);
  assert.deepEqual({ ...S }, { top: 180, bottom: 420, right: 150 });
  assert.equal(HK.KIND.burn.how, 'burned'); assert.equal(EBS.KnockoutCues.cueOf({ kind: 'out', how: 'burned' }), 'cue_whoosh');
  // Seed 8 (Seed-Suche J9, zweite Nachbesserung): drei Funken; am Tor trifft einer die führende RUBY, LIME führt 5 s vor
  // dem Ziel nicht und entkommt, ROSIE verbrennt im selben Augenblick
  const make = () => makeSim(EBS, { seed: 8, aspect: '9:16', params: { mode: 'level', levelId: 'papermap', intro: 'off' } });
  const a = make(), marked = new Set(), cues = new Set();
  // Erstes Bild: das ganze Blatt
  assert.deepEqual([a.cam.x, a.cam.y, a.cam.z], [540, 960, 1]);
  const scr = (x, y) => [(x - a.cam.x) * a.cam.z + 540, (y - a.cam.y) * a.cam.z + 960], safe = ([x, y]) => x > 0 && x < 1080 - S.right && y > S.top && y < 1920 - S.bottom;
  let ey = a.hunter.ey, rose = 0, seen = 0, fast = 0, zmax = 0, px = a.cam.x, py = a.cam.y, winSafe = null, holdZ = 0, lead = [];
  for (let n = 0; a.phase !== 'end' && n < 60 * 40; n++) {
    a.stepOnce();
    if (a.hunter.ey < ey - 1e-9) rose++;
    ey = a.hunter.ey;
    // ruhige Kamera: höchstens 600 Bildpunkte je Sekunde, Murmel höchstens 110 Bildpunkte groß
    if (Math.hypot(a.cam.x - px, a.cam.y - py) * a.cam.z / a.dt > 600) fast++;
    px = a.cam.x; py = a.cam.y; zmax = Math.max(zmax, a.cam.z);
    if (a.holdT >= 0 && a.winnerT < 0) holdZ = Math.max(holdZ, a.cam.z);
    const live = a.runners.filter((u) => !u.out); if (live.length) lead.push([a.t, live.reduce((p, q) => (q.prog > p.prog ? q : p)).rid]);
    if (a.winnerT >= 0 && winSafe === null) { const w = a.runners.find((u) => u.rid === a.winner); winSafe = safe(scr(w.pm.x, w.pm.y)); }
    if (a.hunter.mark >= 0) marked.add(a.hunter.mark);
    for (; seen < a.eventSeq; seen++) cues.add(a.events[seen % a.events.length].type);
  }
  const z = a.hunter;
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.ok(z.ct0 <= 3, `erster Fang ${z.ct0}`);
  assert.equal(fast, 0, 'keine schnellen Schwenks'); assert.ok(zmax > 1.3 && zmax * 2 * a.r <= 110 + 1e-6, `Zoom ${zmax}`);
  assert.ok(winSafe, 'Siegerin im sicheren Feld');
  assert.equal(rose, 0, 'die Brandkante steigt nie');
  assert.equal(z.n, 11); assert.equal(a.runners.filter((u) => !u.out).length, 1);
  assert.ok(a.notes.filter((q) => q.kind === 'out').every((q) => q.how === 'burned'));
  assert.ok(z.jumps >= 2 && marked.size >= 3, `Sprünge ${z.jumps}, Markierte ${marked.size}`);
  assert.equal(a.roster[a.winner].name, 'LIME');
  // Funkenflug: drei Funken, einer am Tor (Duell), die Führende fällt ins Brandloch
  const sv = [0, 1, 2, 3, 4, 5].map((k) => z['sv' + k]).filter((r) => r >= 0);
  assert.ok(z.sk >= 3 && sv.length >= 1, `Funken ${z.sk}, Opfer ${sv.length}`);
  assert.ok(a.holdOpen, 'das Tor vor dem Ausgang hat geöffnet');
  const at5 = lead.filter(([t]) => t <= a.winnerT - 5).pop();
  assert.notEqual(at5[1], a.winner, 'die Siegerin führt 5 s vor dem Ziel nicht');
  // Duell: das Bild zoomt schon vor dem Sieg heran (erste Fassung: erst beim Sieg)
  assert.ok(holdZ > 1.25, `Zoom im Duell ${holdZ}`);
  assert.ok(cues.has('cue_crackle') && cues.has('cue_whoosh'), 'Knistern und Auffauchen im Ton');
  // Sichern nach dem vierten Fang, in eine neue Simulation laden: gleiches Rennen, gleicher Brandrand
  const b = make();
  while (b.hunter.n < 4) b.stepOnce();
  const c = make(); c.loadState(b.saveState());
  for (let n = 0; c.phase !== 'end' && n < 60 * 40; n++) c.stepOnce();
  assert.equal(c.stateHash(), a.stateHash());
  for (const k of HK.STATE) assert.equal(c.hunter[k], z[k], `Brandrand ${k}`);
  // Sichern mitten im Funkenflug (0,4 s nach dem ersten Abflug): gleiches Rennen
  const d = make();
  while (!(d.hunter.sk >= 1 && d.t >= d.hunter.sa0 + 0.4)) d.stepOnce();
  const e = make(); e.loadState(d.saveState());
  for (let n = 0; e.phase !== 'end' && n < 60 * 40; n++) e.stepOnce();
  assert.equal(e.stateHash(), a.stateHash());
});
test('Jagd (J10): THE LAVA IS RISING: Länge, erster Fang bis 3 s, Kamera steigt mit, Fänge im sicheren Feld, Lavabomben, ruhige Lava, Mini-Ereignisse, Duell am Tor, Laden gleich', () => {
  const HK = EBS.KnockoutHunt, L = LEVELS.lavarise, S = HK.SAFE;
  assert.equal(L.format, 'short'); assert.equal(L.castN, 12); assert.equal(L.rules.hunt.kind, 'lava'); assert.equal(L.rules.hunt.escape, 1);
  assert.equal(L.sound, 'cues'); assert.ok(/in Arbeit/.test(L.menu)); assert.ok(L.lava && L.safe && L.cam.rise);
  assert.equal(HK.KIND.lava.how, 'melted'); assert.equal(EBS.KnockoutCues.cueOf({ kind: 'out', how: 'melted' }), 'cue_hiss');
  // Seed 96 (Seed-Suche J10, Regel 5 vom 14.12.: eine Kapsel auf einmal, BOOST und TURBO als Stoß): 5 s vor dem Ziel
  // führt VIOLET, EMBER gewinnt; eine Lavabombe trifft die Führende; elf Kapseln liegen von Anfang an, acht werden
  // eingesammelt, jede mit kräftigem Stoß
  const make = () => makeSim(EBS, { seed: 96, aspect: '9:16', params: { mode: 'level', levelId: 'lavarise', intro: 'off' } });
  const a = make(), marked = new Set(), cues = new Set();
  const scr = (x, y) => [(x - a.cam.x) * a.cam.z + 540, (y - a.cam.y) * a.cam.z + 960], safe = ([x, y]) => x > 0 && x < 1080 - S.right && y > S.top && y < 1920 - S.bottom;
  const St = L.rules.hunt.steady, h = a.dt;
  let ev = a.hunter.ev, jerk = 0, slow = 0;
  const evA = a.stage.elements.find((e) => e.type === 'lavaev'), caps = evA.plan(a).caps;
  let fewCaps = 0, twice = 0; const kicks = [], seenCap = [], glow = (k) => [EBS.KnockoutLava.EV.boost.T, EBS.KnockoutLava.EV.turbo.T, EBS.KnockoutLava.EV.rocket.T + 0.5][k];
  let ey = a.hunter.ey, sank = 0, seen = 0, fast = 0, px = a.cam.x, py = a.cam.y, winSafe = null, outSafe = 0, outN = 0, lead = [];
  for (let n = 0; a.phase !== 'end' && n < 60 * 40; n++) {
    const v0 = new Map(a.runners.map((u) => [u.rid, u.pm.vx]));
    a.stepOnce();
    // Regel 5: Stoß beim Nehmen (BOOST und TURBO mindestens 300 schneller in Bodenrichtung); nie zwei wirkende Kapseln
    caps.forEach((c, k) => {
      if (evA['ct' + k] < 0 || seenCap[k]) return;
      seenCap[k] = 1; const u = a.runners.find((q) => q.rid === evA['cr' + k]);
      kicks.push([c.kind, c.dir * (u.pm.vx - v0.get(u.rid))]);
      if (caps.some((q, j) => j !== k && evA['cr' + j] === u.rid && evA['ct' + j] >= 0 && evA['ct' + j] < evA['ct' + k] && evA['ct' + k] - evA['ct' + j] < glow(q.kind))) twice++;
    });
    if (a.hunter.ey > ey + 1e-9) sank++;
    ey = a.hunter.ey;
    // ruhige Lava: Tempo ändert sich je Schritt höchstens um acc·h und fällt nach dem Anlaufen nie unter vmin
    if (Math.abs(a.hunter.ev - ev) > St.acc * h + 1e-6) jerk++;
    if (a.hunter.t0 >= 0 && a.t > a.hunter.t0 + 2 && a.hunter.ev < St.vmin - 1e-6) slow++;
    ev = a.hunter.ev;
    // Kapseln: in den ersten 15 s liegen immer mindestens zwei im Bild
    if (a.t <= 15) { const n = caps.filter((c, k) => evA['ct' + k] < 0 && (([x, y]) => x > 0 && x < 1080 && y > 0 && y < 1920)(scr(c.x, c.y))).length; if (n < 2) fewCaps++; }
    if (Math.hypot(a.cam.x - px, a.cam.y - py) * a.cam.z / a.dt > 600) fast++;
    px = a.cam.x; py = a.cam.y;
    const live = a.runners.filter((u) => !u.out); if (live.length) lead.push([a.t, live.reduce((p, q) => (q.prog > p.prog ? q : p)).rid]);
    if (a.winnerT >= 0 && winSafe === null) { const w = a.runners.find((u) => u.rid === a.winner); winSafe = safe(scr(w.pm.x, w.pm.y)); }
    if (a.hunter.mark >= 0) marked.add(a.hunter.mark);
    for (; seen < a.eventSeq; seen++) {
      const ev = a.events[seen % a.events.length]; cues.add(ev.type);
      if (ev.type === 'knockout') { outN++; if (safe([ev.x, ev.y])) outSafe++; }
    }
  }
  const z = a.hunter;
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Schubs');
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.ok(z.ct0 <= 3, `erster Fang ${z.ct0}`);
  assert.equal(fast, 0, 'keine schnellen Schwenks'); assert.ok(a.cam.z * 2 * a.r >= 70 && a.cam.z * 2 * a.r <= 110, `Murmel ${a.cam.z * 2 * a.r} Bildpunkte`);
  assert.ok(winSafe, 'Siegerin im sicheren Feld');
  assert.equal(outN, 11); assert.equal(outSafe, outN, 'jeder Fang im sicheren Feld');
  assert.equal(sank, 0, 'die Lava sinkt nie');
  assert.equal(jerk, 0, 'die Lava steigt ohne Ruck');
  assert.ok(caps.length >= 8 && caps.length <= 12, `Kapseln ${caps.length}`); assert.equal(fewCaps, 0, 'immer mindestens zwei Kapseln im Bild');
  assert.ok(caps.filter((_, k) => evA['ct' + k] >= 0).length >= 4, 'mindestens vier eingesammelt');
  assert.equal(twice, 0, 'nie zwei wirkende Kapseln an einer Murmel');
  for (const [kind, dv] of kicks) if (kind < 2) assert.ok(dv >= 300, `Stoß ${dv}`); assert.equal(slow, 0, 'die Lava steigt immer');
  const what = new Set(a.notes.filter((q) => q.kind === 'phew' || q.kind === 'luck' || q.kind === 'bad').map((q) => q.what || 'PHEW'));
  for (const w of ['BOOST', 'TURBO', 'ROCKET', 'CRUMBLE', 'BOING']) assert.ok(what.has(w), `Ereignis ${w}`);
  assert.equal(z.n, 11); assert.equal(a.runners.filter((u) => !u.out).length, 1);
  assert.ok(a.notes.filter((q) => q.kind === 'out').every((q) => q.how === 'melted'));
  assert.ok(marked.size >= 3, `Markierte ${marked.size}`);
  assert.equal(a.roster[a.winner].name, 'EMBER');
  const sv = [0, 1, 2, 3, 4, 5].map((k) => z['sv' + k]).filter((r) => r >= 0);
  assert.ok(z.sk >= 3 && sv.length >= 1, `Bomben ${z.sk}, Opfer ${sv.length}`);
  assert.ok(a.holdOpen, 'das Tor vor dem Ausgang hat geöffnet');
  const at5 = lead.filter(([t]) => t <= a.winnerT - 5).pop();
  assert.notEqual(at5[1], a.winner, 'die Siegerin führt 5 s vor dem Ziel nicht');
  assert.ok(cues.has('cue_bubble'), 'Blubbern im Ton');
  // Sichern nach dem vierten Fang und mitten im Bombenflug, in eine neue Simulation laden: gleiches Rennen, gleiche Lava
  // dazu mitten im Bröckeln (Boden offen), mitten im TURBO und mit einer gezündeten, noch liegenden Kapsel
  const evOf = (s) => s.stage.elements.find((e) => e.type === 'lavaev');
  for (const stop of [(s) => s.hunter.n >= 4, (s) => s.hunter.sk >= 1 && s.t >= s.hunter.sa0 + 0.4, (s) => evOf(s).open(0, s.t) || evOf(s).open(1, s.t) || evOf(s).open(2, s.t),
    (s) => s.notes.some((q) => q.what === 'TURBO' && s.t >= q.t + 0.5),
    (s) => s.t > 6 && evOf(s).plan(s).caps.some((_, k) => evOf(s)['ca' + k] >= 0 && evOf(s)['ct' + k] < 0)]) {
    const b = make();
    while (!stop(b)) b.stepOnce();
    const c = make(); c.loadState(b.saveState());
    for (let n = 0; c.phase !== 'end' && n < 60 * 40; n++) c.stepOnce();
    assert.equal(c.stateHash(), a.stateHash());
    for (const k of HK.STATE) assert.equal(c.hunter[k], z[k], `Lava ${k}`);
    for (const k of evOf(a).keys) assert.equal(evOf(c)[k], evOf(a)[k], `Ereignis ${k}`);
  }
});

test('Jagd (J11): SNAKE PIT: Draufsicht ohne Schwerkraft, Kopf läuft ab dem ersten Bild, erster Fang bis 3 s, Fänge und Siegerin im sicheren Feld, Abtauchen, Wirbel, Kapseln, OOPS und PHEW, Laden gleich', () => {
  const HK = EBS.KnockoutHunt, L = LEVELS.snakepit, S = HK.SAFE, AR = EBS.KnockoutArena;
  assert.equal(L.format, 'short'); assert.equal(L.castN, 12); assert.equal(L.rules.hunt.kind, 'snake'); assert.equal(L.rules.hunt.escape, 1);
  assert.equal(L.kit, 'marble-kit-v1'); assert.equal(L.sound, 'cues'); assert.ok(L.arena && L.safe); assert.ok(/in Arbeit/.test(L.menu));
  assert.equal(L.phys.gravity, 0); assert.equal(HK.KIND.snake.how, 'eaten');
  // Seed 93 (Seed-Suche J11 nach dem Verkleinern, 280 Läufe): LIME überlebt, 5 s vor dem Ende ist eine andere am sichersten; BOOST kurz vor Schluss
  const make = () => makeSim(EBS, { seed: 93, aspect: '9:16', params: { mode: 'level', levelId: 'snakepit', intro: 'off' } });
  const a = make(), pit = (s) => s.stage.elements.find((e) => e.type === 'snakepit'), el = pit(a), cues = new Set();
  const safe = ([x, y]) => x > 0 && x < 1080 - S.right && y > S.top && y < 1920 - S.bottom;
  const hx0 = el.hx, hy0 = el.hy;
  a.stepOnce(); a.stepOnce();   // Schritt 1 ist der Wechsel ready → race, ab Schritt 2 läuft der Kopf (nach 1/30 s)
  assert.ok(Math.hypot(el.hx - hx0, el.hy - hy0) > 3, 'die Schlange bewegt sich ab dem ersten Bild');
  let seen = 0, outN = 0, outSafe = 0, winSafe = null, lead = [], dove = 0, under = 0, out = 0;
  for (let n = 0; a.phase !== 'end' && n < 60 * 40; n++) {
    a.stepOnce();
    if (a.hunter.t0 >= 0 && a.winnerT < 0) lead.push([a.t, a.leader]);
    if (el.dv === 2) under++;
    if (AR.wallDist(el.hx, el.hy).d < AR.CFG.head.R * 1.5 - 1e-6) out++;
    if (a.winnerT >= 0 && winSafe === null) { const w = a.runners.find((u) => u.rid === a.winner); winSafe = safe([w.pm.x, w.pm.y]); }
    for (; seen < a.eventSeq; seen++) {
      const ev = a.events[seen % a.events.length]; cues.add(ev.type);
      if (ev.type === 'knockout') { outN++; if (safe([ev.x, ev.y])) outSafe++; }
    }
  }
  dove = a.notes.filter((q) => q.kind === 'arena' && q.what === 'dive').length;
  const z = a.hunter;
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`);
  assert.ok(z.ct0 <= 3, `erster Fang ${z.ct0}`);
  assert.equal(z.n, 11); assert.equal(el.nAte, 11, 'elf Beulen im Körper'); assert.equal(a.runners.filter((u) => !u.out).length, 1);
  assert.ok(a.notes.filter((q) => q.kind === 'out').every((q) => q.how === 'eaten'));
  assert.equal(a.roster[a.winner].name, 'LIME');
  assert.ok(winSafe, 'Siegerin im sicheren Feld'); assert.equal(outN, 11); assert.equal(outSafe, outN, 'jeder Fang im sicheren Feld');
  assert.equal(out, 0, 'der Kopf bleibt ganz im Sand');
  assert.ok(dove >= 3 && under > 0, `Abtauchen ${dove}`);
  const what = new Set(a.notes.map((q) => (q.kind === 'phew' ? 'PHEW' : q.kind === 'arena' ? q.what : q.what)).filter(Boolean));
  for (const w of ['SAND WHIRL', 'BOOST', 'TURBO', 'oops', 'PHEW', 'dive']) assert.ok(what.has(w), `Ereignis ${w}`);
  const at5 = lead.filter(([t]) => t <= a.winnerT - 5).pop();
  assert.notEqual(at5[1], a.winner, 'die Siegerin ist 5 s vor dem Ende nicht die Sicherste');
  for (const t of ['kit_hiss', 'kit_snap', 'kit_gulp', 'kit_dig', 'kit_burst', 'kit_whoosh', 'winner']) assert.ok(cues.has(t), t);
  // Sichern nach dem vierten Fang, mitten unter dem Sand, mitten im Biss und im Wirbel: gleiches Rennen, gleicher Körper
  for (const stop of [(s) => s.hunter.n >= 4, (s) => pit(s).dv === 2 && s.t > 5, (s) => pit(s).sk >= 0 && s.t > 8,
    (s) => pit(s).wa >= 0 && s.t > pit(s).wa + 0.8]) {
    const b = make();
    while (!stop(b)) b.stepOnce();
    const c = make(); c.loadState(b.saveState());
    for (let n = 0; c.phase !== 'end' && n < 60 * 40; n++) c.stepOnce();
    assert.equal(c.stateHash(), a.stateHash());
    for (const k of HK.STATE) assert.equal(c.hunter[k], z[k], `Jäger ${k}`);
    for (const k of el.keys) assert.equal(pit(c)[k], el[k], `Grube ${k}`);
  }
});


test('Sound-Kit marble-kit-v1: nur per kit-Zeile, alle Dateien da, Lava bekommt eigene Klänge, Rennen unverändert', () => {
  const K = EBS.MarbleKit, sc = loadKnockoutScenario().getScenario('knockout');
  for (const [type, def] of Object.entries(K.EVENTS)) for (const s of def.samples) {
    if (s.startsWith('synth:')) assert.ok(synthSample(s).length > 0, type);
    else assert.ok(existsSync(join(AUDIO_DIR, s + '.ogg')), `${type}: ${s}.ogg fehlt`);
  }
  // nur Level mit kit-Zeile; alle anderen behalten ihre Tabelle und ihr Mischprofil
  const kitLevels = Object.values(LEVELS).filter((l) => l.kit).map((l) => l.id);
  assert.deepEqual(kitLevels.sort(), ['avalanche-winter', 'birthmonths', 'chonk', 'hotpotato', 'laptimer', 'lastplace', 'lavamonths', 'lavarise', 'multiply', 'naughtynice', 'onebyone', 'redlight', 'santa', 'snakepit', 'tugwar', 'xmastree']);   // J11: SNAKE PIT mit eigenen Schlangen-Klängen
  assert.equal(sc.audioForParams({ mode: 'level', levelId: 'lavarise' }).mixProfile, 'marble-kit-v1');
  assert.equal(sc.audioForParams({ mode: 'level', levelId: 'stormtower' }).mixProfile, 'marbleworks-soft-v1');
  // eigener Pegelzuschlag nur beim Timer, alle anderen behalten 5 dB
  assert.deepEqual(kitLevels.filter((id) => sc.audioForParams({ mode: 'level', levelId: id }).fixedGainDb !== 5), ['laptimer']);
  // Lava Seed 96: Kapseln, Polster, Bröckeln, Bomben und Sieg klingen; gleiche Simulation mit und ohne Kit
  const types = new Set(), a = new Sim({ seed: 96, params: { mode: 'level', levelId: 'lavarise', intro: 'off' }, world: PORTRAIT });
  let seq = 0;
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) { a.stepOnce(); for (; seq < a.eventSeq; seq++) types.add(a.events[seq % a.events.length].type); }
  for (const t of ['kit_pickup', 'kit_boost', 'kit_turbo', 'kit_rocket', 'kit_spring', 'kit_crumble', 'kit_whoosh', 'kit_thud', 'kit_confetti', 'winner', 'cue_hiss'])
    assert.ok(types.has(t), t);
  // was bisher klang, klingt auch im Kit (stage u. ä. waren schon immer stumm)
  const old = sc.audioForParams({ mode: 'level', levelId: 'stormtower' }).events;
  for (const t of types) assert.ok(K.EVENTS[t] || !old[t], `${t} ohne Klang im Kit`);
  const spec = LEVELS.lavarise, kit = spec.kit;
  spec.kit = undefined;
  try { assert.equal(run(96, { levelId: 'lavarise' }, PORTRAIT).stateHash(), a.stateHash()); } finally { spec.kit = kit; }
});

test('Langvideo (R50): THE AVALANCHE im Winter: gleiche Strecke, Kader, Winterwelt, Kit auch bei zwei Rennen, läuft bis zur Siegerin, gleicher Seed gleicher Hash', () => {
  const L = LEVELS['avalanche-winter'], A0 = LEVELS.avalanche;
  // Strecke und Regeln unverändert (nur Feld, Quote, Welt, Ton und Anzeige sind anders)
  assert.equal(L.sections, A0.sections); assert.deepEqual(L.rules, A0.rules); assert.deepEqual(L.bounds, A0.bounds); assert.deepEqual(L.cam, A0.cam);
  assert.deepEqual([L.cast, L.look, L.kit, L.sound, L.pitStyle, L.hudLand, L.title], ['league24', 'snowday', 'marble-kit-v1', 'cues', 'ice', 'liga', 'THE AVALANCHE']);
  assert.deepEqual(Array.from(L.quota), [22, 20, 18, 16, 14, 12, 11, 10, 8, 7, 6, 1]);
  assert.ok(/in Arbeit/.test(L.menu) && menu().some(([id]) => id === 'avalanche-winter'));
  assert.equal(A0.look, 'kamin'); assert.equal(LEVELS['bench-avalanche'].look, 'kamin');   // alte Fassungen bleiben, wie sie waren
  // Ton: Kit auch im Ablauf mit zwei Rennen
  const sc = loadKnockoutScenario().getScenario('knockout');
  assert.equal(sc.audioForParams(sc.normalizeParams({ mode: 'level', levelId: 'avalanche-winter', series: 'two' })).mixProfile, 'marble-kit-v1');
  // Ein Rennen mit Einstiegsflug (wie im Video) bis zur Siegerin, ohne Hänger
  const go = (id, steps) => { const s = new Sim({ seed: 1, params: { mode: 'level', levelId: id, intro: 'on' }, world: LANDSCAPE }); for (let n = 0; n < steps; n++) s.stepOnce(); return s; };
  const sim = new Sim({ seed: 1, params: { mode: 'level', levelId: 'avalanche-winter', intro: 'on' }, world: LANDSCAPE });
  let h30 = '';
  for (let n = 0; sim.phase !== 'end' && n < 60 * 600; n++) { if (n === 1800) h30 = sim.stateHash(); sim.stepOnce(); }
  const s = sim.snapshot();
  assert.ok(s.ended && s.winner, 'endet mit Siegerin');
  assert.equal(sim.roster.length, 24); assert.ok(sim.roster.every((m) => m.cm));
  assert.equal(sim.stats.stuck, 0);
  assert.ok(sim.t > 140 && sim.t < 185, `Länge ${sim.t.toFixed(1)} s`);
  // gleicher Seed, gleicher Hash
  assert.equal(go('avalanche-winter', 1800).stateHash(), h30);
  // dieselbe Strecke wie der Prüfstand: gleiche Bahnen, Stifte und Gruben (der Ablauf hängt auch an der Level-Kennung)
  const geo = (id) => { const st = go(id, 0).stage; return JSON.stringify([st.tracks.map((t) => t.pts), st.pegs.map((q) => [q.x, q.y]), st.pits.map((q) => [q.x0, q.y0, q.x1, q.y1])]); };
  assert.equal(geo('avalanche-winter'), geo('bench-avalanche'));
});

test('Langvideo ONE BY ONE (R51): 21 Räume, je Raum genau eine raus, Finale zu dritt, Kamera 1080 breit, Laden gleich', () => {
  const OBO = EBS.KnockoutOneByOne, spec = LEVELS.onebyone, SEED = OBO.SEED;
  assert.equal(resolve({ levelId: 'onebyone' }, false).id, 'onebyone');
  assert.equal(spec.sections.length, 22); assert.equal(spec.castN, 24); assert.equal(spec.kit, 'marble-kit-v1'); assert.equal(spec.sound, 'cues');
  assert.deepEqual([...spec.quota], [...Array.from({ length: 21 }, (_, i) => 23 - i), 1]);
  assert.ok(!spec.sections.some((s) => ['blackhole', 'geysers', 'cannon'].includes(s.id)), 'BLACK HOLE, GEYSERS und CANNON bleiben draußen');
  for (const s of spec.sections) if (s.hazard) assert.equal(s.trapsAt, 1, s.id);
  const make = () => new Sim({ seed: SEED, params: { mode: 'level', levelId: 'onebyone' }, world: LANDSCAPE });
  const a = make(), outs = new Array(22).fill(0);
  assert.equal(a.cam.W, 1080); assert.equal(a.W, 1920);
  let zRoom = 0, zFin = 0, sec = 0, n0 = 0, saved = null;
  for (let n = 0; a.phase !== 'end' && n < 60 * 600; n++) {
    a.stepOnce();
    if (a.sec.fin) zFin = Math.max(zFin, a.cam.z); else zRoom = Math.max(zRoom, a.cam.z);
    if (a.secNo !== sec) { outs[sec] = a.outList.length - n0; n0 = a.outList.length; sec = a.secNo; }
    if (!saved && a.t >= 120) saved = a.saveState();
  }
  assert.equal(a.phase, 'end');
  assert.deepEqual(outs.slice(0, 21), new Array(21).fill(1), 'je Raum genau eine raus');
  assert.equal(a.runners.filter((u) => !u.out).length, 3, 'Finale zu dritt');
  assert.equal(a.roster[a.winner].name, OBO.WINNER);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0, 'kein Anstoß');
  assert.equal(a.stats.stuck, 0); assert.equal(a.stats.timeUp, 0);
  assert.ok(Math.abs(a.t - OBO.LENGTH) < 0.05, `Länge ${a.t}`);
  // In den Räumen nie näher als Zoom 1: der ganze Raum (1080 breit) bleibt zwischen den Seitenflächen; im Finale näher
  assert.ok(zRoom <= 1 + 1e-9, `Zoom im Raum ${zRoom}`); assert.ok(zFin > 1.05 && zFin <= 1.25 + 1e-9, `Zoom im Finale ${zFin}`);
  // Laden mitten im Lauf ergibt denselben Ausgang
  const b = make(); b.loadState(saved);
  for (let n = 0; b.phase !== 'end' && n < 60 * 600; n++) b.stepOnce();
  assert.equal(b.stateHash(), a.stateHash());
});
test('Sonderfolge Geburtsmonate: Kader months12 mit Schildern, eigene Frage, Seed 254 ohne Hänger, Laden gleich, Lava-Rennen unverändert', () => {
  const L = LEVELS.lavamonths, C = EBS.KnockoutCast.get('months12');
  assert.equal(C.members.length, 12); assert.ok(C.members.every((m) => /^[A-Z]{3}$/.test(m.tag) && m.name.startsWith(m.tag)));
  assert.equal(new Set(C.members.map((m) => m.color)).size, 12);
  const make = () => makeSim(EBS, { seed: 254, aspect: '9:16', params: { mode: 'level', levelId: 'lavamonths', intro: 'off' } });
  const a = make(); assert.equal(a.hook, L.hook); assert.ok(/BIRTH MONTH/.test(a.hook));
  let saved = null;
  for (let n = 0; a.phase !== 'end' && n < 60 * 40; n++) { a.stepOnce(); if (!saved && a.t >= 7) saved = a.saveState(); }
  assert.ok(a.snapshot().ended && a.checkInvariants().ok); assert.equal(a.stats.stuck + a.stats.timeUp, 0);
  assert.ok(a.t >= 20 && a.t <= 25, `Länge ${a.t}`); assert.equal(a.runners.filter((u) => !u.out).length, 1);
  const b = make(); b.loadState(saved);
  for (let n = 0; b.phase !== 'end' && n < 60 * 40; n++) b.stepOnce();
  assert.equal(b.stateHash(), a.stateHash());
  assert.equal(makeSim(EBS, { seed: 96, aspect: '9:16', params: { mode: 'level', levelId: 'lavarise', intro: 'off' } }).hook, 'THE LAVA IS RISING');
});

test('Langvideo Geburtsmonate: zwei Leben je Monat, je Raum genau eine raus, erster Monat spät verloren, Los ändert das Rennen nicht', () => {
  const BM = EBS.KnockoutMonths, spec = LEVELS.birthmonths, cast = EBS.KnockoutCast.get('months24');
  assert.equal(spec.sections.length, 22); assert.ok(/in Arbeit/.test(spec.menu));
  assert.ok(BM.ROOMS.filter((r) => !EBS.KnockoutOneByOne.ROOMS.includes(r)).length >= 19, 'fast nur andere Räume als ONE BY ONE');
  const count = {}; for (const n of EBS.KnockoutCast.lineup(cast, spec)) count[n] = (count[n] || 0) + 1;
  assert.equal(Object.keys(count).length, 12); assert.ok(Object.values(count).every((n) => n === 2));
  const make = () => new Sim({ seed: BM.SEED, params: { mode: 'level', levelId: 'birthmonths' }, world: LANDSCAPE });
  // Los: nur Namen, dasselbe Rennen
  const p = make(), draw = spec.draw; spec.draw = 5; let q; try { q = make(); } finally { spec.draw = draw; }
  assert.notDeepEqual(p.roster.map((m) => m.name), q.roster.map((m) => m.name));
  for (let i = 0; i < 60 * 12; i++) { p.stepOnce(); q.stepOnce(); }
  assert.deepEqual(p.outList, q.outList); assert.deepEqual(p.runners.map((u) => [u.pm.x, u.pm.y]), q.runners.map((u) => [u.pm.x, u.pm.y]));
  // Ganzer Lauf; Laden kurz vor dem Finale gibt denselben Ausgang
  const a = make(), outs = []; let sec = 0, n0 = 0, saved = null, first = -1;
  while (a.phase !== 'end' && a.t < 600) {
    a.stepOnce();
    if (a.secNo !== sec) { outs.push(a.outList.length - n0); n0 = a.outList.length; sec = a.secNo; }
    if (first < 0 && BM.lives(a).some((m) => !m.alive)) first = a.t;
    if (!saved && a.t >= 300) saved = a.saveState();
  }
  assert.deepEqual(outs, new Array(21).fill(1)); assert.ok(first > 120, `erster Monat raus ${first}`);
  assert.equal(a.roster[a.winner].name, BM.WINNER); assert.ok(Math.abs(a.t - BM.LENGTH) < 0.05, `Länge ${a.t}`); assert.ok(a.finalGap < 0.2);
  assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0) + a.stats.stuck + a.stats.timeUp, 0);
  assert.equal(new Set(a.runners.filter((u) => !u.out).map((u) => a.roster[u.rid].name)).size, 3);
  const b = make(); b.loadState(saved); while (b.phase !== 'end') b.stepOnce();
  assert.equal(b.stateHash(), a.stateHash());
});

test('Weihnachts-Short SANTA: Rennen ohne Ausscheiden, Geschenke treffen, Rakete entscheidet, Laden gleich', () => {
  const L = LEVELS.santa, S = EBS.KnockoutSanta;
  assert.equal(L.castN, 12); assert.ok(/in Arbeit/.test(L.menu)); assert.equal(L.rules.hunt, undefined);
  const make = () => makeSim(EBS, { seed: 100, aspect: '9:16', params: { mode: 'level', levelId: 'santa', intro: 'off' } });
  const a = make(); let saved = null;
  while (a.phase !== 'end' && a.t < 40) { a.stepOnce(); if (!saved && a.t >= 8) saved = JSON.parse(JSON.stringify(a.saveState())); }
  assert.equal(a.phase, 'end'); assert.ok(a.t > 20 && a.t < 25, `Länge ${a.t}`);
  assert.equal(a.outList.length, 0); assert.equal(a.stats.stuck, 0); assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0);
  assert.equal(a.roster[a.winner].name, 'SUNNY'); assert.ok(a.finalGap >= 0 && a.finalGap < 0.1);
  const g = a.notes.filter((q) => S.KINDS.includes(q.what));
  assert.deepEqual([...new Set(g.map((q) => q.what))].sort(), [...S.KINDS].sort());                  // alle sechs Arten
  const last = g.filter((q) => q.t < a.winnerT).pop(); assert.equal(last.what, 'ROCKET'); assert.equal(last.rid, a.winner);
  const el = a.stage.elements.find((e) => e.type === 'santa');
  for (let k = 0; k < el.n; k++) assert.ok(el['gt' + k] < 0 || Math.abs(el['gt' + k] - el['ga' + k] - S.G.fly) < 0.02);
  const b = make(); b.loadState(saved); while (b.phase !== 'end') b.stepOnce();
  assert.equal(b.stateHash(), a.stateHash());
});

/** Ein Level zu Ende rechnen, unterwegs bei Sekunde at sichern und den Rest aus dem gesicherten Stand noch einmal. */
function twice(levelId, seed, at) {
  const make = () => makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId, intro: 'off' } });
  const a = make(); let saved = null;
  while (a.phase !== 'end' && a.t < 40) { a.stepOnce(); if (!saved && a.t >= at) saved = JSON.parse(JSON.stringify(a.saveState())); }
  const b = make(); b.loadState(saved); while (b.phase !== 'end' && b.t < 40) b.stepOnce();
  assert.equal(a.phase, 'end'); assert.equal(b.stateHash(), a.stateHash());
  assert.equal(a.stats.stuck, 0); assert.equal(a.runners.reduce((s, u) => s + u.nudges, 0), 0);
  return a;
}

test('Weihnachts-Short NAUGHTY OR NICE: jede wird geprüft, sieben werden Kohle, die Bestecherin gewinnt, Laden gleich', () => {
  const X = EBS.KnockoutNaughty, a = twice('naughtynice', 216, 11), el = a.stage.elements.find((e) => e.type === 'judge');
  assert.ok(a.t > 20 && a.t < 25, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.naughtynice.menu));
  X.GATES.forEach((q, g) => {                                                                        // je Kontrolle genau so viele wie geplant
    const v = []; for (let k = 0; k < el.n; k++) if (el['eg' + k] === g) v.push(el['ev' + k]);
    assert.equal(v.length, q.IN); assert.equal(v.filter((x) => x === 1).length, q.bad);
  });
  assert.equal(a.outList.length, X.N - 1); assert.ok(a.notes.filter((q) => q.how).every((q) => q.how === 'naughty'));
  assert.ok(a.notes.find((q) => q.how).t > 3); assert.equal(a.winner, el.br); assert.equal(a.roster[a.winner].name, 'FERN');
});

test('Weihnachts-Short WHO LIGHTS THE TREE: niemand scheidet aus, kaputte Lampen treffen je einmal, RUBY am Schalter, Laden gleich', () => {
  const X = EBS.KnockoutXmasTree, a = twice('xmastree', 12, 9), el = a.stage.elements.find((e) => e.type === 'bulbs');
  assert.ok(a.t > 20 && a.t < 25.5, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.xmastree.menu));
  assert.equal(a.outList.length, 0); assert.equal(a.roster[a.winner].name, 'RUBY'); assert.ok(a.finalGap > 0 && a.finalGap < 0.4);
  const zaps = a.notes.filter((q) => q.what === 'ZAPPED'); assert.ok(zaps.length >= 4 && zaps.length <= X.ZAP.on.length);
  assert.equal(zaps.length, X.ZAP.on.filter((i) => el['zr' + i] >= 0).length);
  assert.ok(new Set(X.LAMPS.map((_, k) => el['br' + k]).filter((r) => r >= 0)).size >= 5);            // Lampen in vielen Farben
  assert.ok(a.cam.z < 0.4, `Zoom ${a.cam.z}`);                                                       // am Ende ist der ganze Baum im Bild
});

test('Short HOT POTATO: Berührung gibt weiter, wer sie beim Knall hat, ist raus, zwei Kartoffeln in Runde 3, Laden gleich', () => {
  const X = EBS.KnockoutPotato, a = twice('hotpotato', 168, 10), el = a.stage.elements.find((e) => e.type === 'potato');
  assert.ok(a.t > 20 && a.t < 25, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.hotpotato.menu));
  const pass = a.notes.filter((q) => q.what === 'pass'), out = a.notes.filter((q) => q.how);
  assert.equal(a.outList.length, X.N - 1); assert.ok(out.every((q) => q.how === 'fries')); assert.ok(out[0].t > 4);  // erster Knall erst nach 4 s
  assert.equal(X.ROUNDS.map((q) => q.n).join(), '1,1,2,1,1,1'); assert.equal(new Set(out.map((q) => q.t)).size, X.ROUNDS.length);
  for (const q of pass) assert.ok(q.rid !== q.to && q.left > -0.02);
  for (const q of out) { const last = pass.filter((p) => p.t <= q.t && (p.to === q.rid || p.rid === q.rid)).pop(); assert.ok(!last || last.to === q.rid, 'raus ist, wer sie zuletzt bekam'); }
  assert.equal(a.roster[a.winner].name, 'EMBER'); assert.equal(pass[pass.length - 1].rid, a.winner);                  // im letzten Moment losgeworden
  // kein Startplatz liegt auf einem Eigelb
  const s = makeSim(EBS, { seed: 168, aspect: '9:16', params: { mode: 'level', levelId: 'hotpotato', intro: 'off' } });
  for (const u of s.runners) for (const [x, y, r] of X.PAN.eggs) assert.ok(Math.hypot(u.pm.x - x, u.pm.y - y) > r + X.R);
});

test('Langvideo LAST PLACE IS OUT: 20 Runden, je Runde genau die Letzten raus, nur nahe Teile rechnen ändert nichts, Laden gleich', () => {
  const X = EBS.KnockoutLast, L = LEVELS.lastplace, make = () => makeSim(EBS, { seed: 37, aspect: '16:9', params: { mode: 'level', levelId: 'lastplace', intro: 'off' } });
  assert.ok(/in Arbeit/.test(L.menu)); assert.equal(X.ROUNDS.length, 20); assert.equal(X.quota.length, 20); assert.equal(X.quota[18], 2);
  assert.equal(X.ROUNDS.filter((q) => q.out === 2).map((q) => q.id).join(), 'floors,waves,bounce');
  const a = make(); assert.equal(a.runners.length, X.N); assert.ok(X.SLOPES.every((k) => k >= 1.9), 'jede Bahn hat Gefälle: ' + X.SLOPES);
  // zwei Runden: genau die Letzte ist raus, niemand hängt
  let mid = null; while (a.secNo < 2 && a.t < 90) { a.stepOnce(); if (!mid && a.t > 30) mid = a.saveState(); }
  assert.equal(a.secNo, 2); assert.equal(a.outList.length, 2); assert.equal(a.stats.stuck, 0); assert.ok(a.world.near.length < a.world.bodies.length / 3);
  const at = (s) => s.runners.map((u) => u.pm.x + ',' + u.pm.y).join(' ');
  const b = make(); b.loadState(mid); while (b.t < a.t - 1e-9) b.stepOnce(); assert.equal(at(b), at(a), 'geladener Lauf gleich');
  // mit allen Teilen gerechnet kommt dasselbe heraus
  const p = make(), q = make(), bands = L.bands; for (let i = 0; i < 480; i++) p.stepOnce();
  try { L.bands = 0; for (let i = 0; i < 480; i++) q.stepOnce(); } finally { L.bands = bands; } assert.equal(at(p), at(q));
});

test('Langvideo 10 MINUTE TIMER: 0:00 genau bei 600 s, danach steht die Wertung, niemand scheidet aus, Laden gleich', () => {
  const X = EBS.KnockoutLaptimer, make = (minutes, seed = 35) => makeSim(EBS, { seed, aspect: '16:9', params: { mode: 'level', levelId: 'laptimer', intro: 'off', minutes } });
  assert.ok(/in Arbeit/.test(LEVELS.laptimer.menu)); assert.equal(X.SETS.length, 10);
  // je Minute ein anderer Aufbau, zuletzt immer die Schlussminute; 15 Minuten wiederholen Aufbauten, aber nie zwei gleiche hintereinander
  for (const m of [5, 10, 15]) { const o = Array.from({ length: m }, (_, e) => X.setOf(e, m)); assert.equal(o[m - 1], 0); assert.ok(o.every((s, i) => s >= 0 && s < 10 && (!i || s !== o[i - 1])), o.join()); if (m <= 10) assert.equal(new Set(o).size, m); }
  const el = (s) => s.stage.elements.find((e) => e.type === 'laptimer'), at = (s) => s.runners.map((u) => u.pm.x + ',' + u.pm.y).join(' ');
  const a = make(10), A = el(a); assert.equal(a.runners.length, 12); let mid = null;
  while (a.step < 36000 - 1) { a.stepOnce(); if (!mid && a.step === 33000) mid = a.saveState(); }          // ohne Umweg über JSON: Der laufende Stand darf den gesicherten nicht mehr ändern
  assert.equal(A.done, 0); assert.equal(a.winner, -1); a.stepOnce();                                                  // Schritt 36.000 = 600,0 s
  assert.ok(Math.abs(a.t - 600) < 1e-6, `Zeit ${a.t}`); assert.equal(A.done, 1); assert.equal(a.outList.length, 0);
  // meiste Runden gewinnt, bei Gleichstand wer weiter ist; Runden und Sterne ergeben die Punkte, die letzte Minute zählt doppelt
  const win = a.runners.findIndex((u) => u.rid === a.winner), sc = (i) => A.pts[i] + A.way[i]; assert.ok(A.pts.every((_, i) => i === win || sc(i) < sc(win))); assert.equal(A.rk[win], 0);
  const plus = Array(12).fill(0), two = (q) => (q.two ? 2 : 1); for (const q of a.notes) if (q.kind === 'lt' && (q.what === 'lap' || q.what === 'star')) { assert.equal(!!q.two, q.t >= 540 - 0.02, `doppelt bei ${q.t}`); plus[a.runners.findIndex((u) => u.rid === q.rid)] += two(q); }
  assert.equal(plus.join(), A.pts.join());
  const b = make(10); b.loadState(mid); while (b.step < a.step) b.stepOnce(); assert.equal(at(b), at(a), 'geladener Lauf gleich'); assert.equal(el(b).pts.join(), A.pts.join()); assert.equal(b.stateHash(), a.stateHash());
  // danach steht die Wertung, und das Video endet rund 20 s später
  const end = A.pts.join() + A.rk.join() + a.winner; while (a.phase !== 'end' && a.t < 640) a.stepOnce(); assert.equal(A.pts.join() + A.rk.join() + a.winner, end); assert.ok(a.t > 619 && a.t < 622, `Länge ${a.t}`);
});

test('Short RED LIGHT, GREEN LIGHT: Wer bei Rot rollt, ist raus; Ente, Niesen und Gier kommen vor, Laden gleich', () => {
  const X = EBS.KnockoutRedlight, a = twice('redlight', 116, 10), el = a.stage.elements.find((e) => e.type === 'redlight'), of = (w) => a.notes.filter((q) => q.what === w);
  assert.ok(a.t > 20 && a.t < 25, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.redlight.menu));
  const red = of('red'), green = of('green'), hit = of('caught'), out = a.notes.filter((q) => q.how);
  assert.ok(out.length === hit.length && out.every((q) => q.how === 'cat')); assert.ok(out[0].t > 5);               // erster Hieb erst nach 5 s
  // erwischt wird nur bei Rot und nach der Schonfrist; vor dem nächsten Grün ist der Hieb vorbei
  for (const q of hit) { const r = red.filter((x) => x.t <= q.t).pop(), g = green.find((x) => x.t > q.t); assert.ok(q.t - r.t >= X.C.grace - 0.02 && g.t > out.find((o) => o.rid === q.rid).t); }
  assert.deepEqual([...new Set(hit.map((q) => q.why))].sort().join(), 'greedy,late,push,sneeze'); assert.equal(of('squeak').length, 1); assert.equal(of('achoo').length, 1);
  const gr = hit.find((q) => q.why === 'greedy'); assert.ok(gr.left > 0 && gr.left < 12, `knapp vor dem Ziel: ${gr.left}°`);
  assert.equal(a.roster[a.winner].name, 'LIME'); assert.ok(el['an' + a.runners.findIndex((u) => u.rid === a.winner)] >= 360);
  // die letzte Freie bleibt immer im Spiel: jeder Lauf hat eine Siegerin
  for (const seed of [8, 41, 90]) { const s = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'redlight', intro: 'off' } }); while (s.phase !== 'end' && s.t < 40) s.stepOnce(); assert.ok(s.winner >= 0, `Seed ${seed}`); }
});

test('Short ×2 OR ×3: jeder Tritt vervielfacht genau, das Glas platzt ab 500, das Bild spult zum Anfang zurück, Laden gleich', () => {
  const X = EBS.KnockoutMultiply, a = twice('multiply', 93, 9), el = a.stage.elements.find((e) => e.type === 'multiply'), N = a.notes.filter((q) => q.kind === 'mul'), of = (w) => N.filter((q) => q.what === w);
  assert.ok(a.t > 16 && a.t < 19, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.multiply.menu)); assert.equal(a.roster.map((m) => m.name).join(), 'CANDY,GALAXY');
  // neun Tritte ×2 gegen sechs Tritte ×3, je ein Patzer; das Bonbon gewinnt knapp
  assert.equal(of('stomp').filter((q) => q.g === 0).length, 9); assert.equal(of('stomp').filter((q) => q.g === 1).length, 6); assert.equal(of('miss').length + of('jam').length, 2);
  assert.equal(X.count(el, 0), 512); assert.equal(X.count(el, 1), 729); const b = of('burst'); assert.ok(b.length === 2 && b[0].g === 0 && b[1].t - b[0].t > 0.15 && b[1].t - b[0].t < 0.75);
  assert.equal(a.winner, 0); assert.equal(a.runners.filter((u) => u.outT >= 0 && u.rid === 0).length, 0);
  // Schleife: am Ende zeigt das Bild wieder Zeit null; niemand liegt unter der Theke oder außerhalb des Bildes
  assert.ok(X.viewTime(el, a.t) < 0.02, `Bildzeit ${X.viewTime(el, a.t)}`); assert.equal(el.hist[0].length, 6);
  for (let i = 0; i < el.bx.length; i++) assert.ok(el.bx[i] > 0 && el.bx[i] < 1080 && el.by[i] < X.FLOOR);
  // jeder Lauf endet mit einer Siegerin, und der Zähler steht nur auf vollen Stufen, sobald die Teilung durch ist
  for (const seed of [6, 41]) { const s = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'multiply', intro: 'off' } }), e = s.stage.elements.find((q) => q.type === 'multiply'); while (s.phase !== 'end' && s.t < 30) { s.stepOnce(); for (const g of [0, 1]) if (e['w' + g] >= 0 && s.t > e['w' + g] + X.C.wave + 0.02) assert.equal(X.count(e, g), X.MUL[g] ** e['g' + g]); } assert.ok(s.winner >= 0, `Seed ${seed}`); }
});

test('Short CAN CHONK FIT THROUGH?: sechs Engstellen der Reihe nach, Fläche bleibt, PIP hilft im Mauseloch, Schleife passt', () => {
  const X = EBS.KnockoutChonk, a = twice('chonk', 242, 9), el = a.stage.elements.find((e) => e.type === 'chonk'), N = a.notes.filter((q) => q.kind === 'chonk'), of = (w) => N.filter((q) => q.what === w);
  assert.ok(a.t > 20 && a.t < 21, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.chonk.menu)); assert.equal(a.notes.filter((q) => q.how).length, 0);
  // Drehbuch: jede Engstelle erst aufkommen, dann hindurch; im Mauseloch steckt er, bis PIP springt; dann Karton, dann reißt der Boden
  assert.equal(N.filter((q) => ['land', 'tube', 'jump', 'stomp', 'through', 'sit', 'rip'].includes(q.what)).map((q) => q.what + (['land', 'through'].includes(q.what) ? q.s : '')).join(), 'land0,through0,land1,through1,land2,tube,through2,land3,through3,land4,jump,stomp,through4,land5,sit,rip,through5');
  assert.ok(of('push').filter((q) => q.s === 4).length === 3 && of('stomp')[0].t - of('land')[4].t > 2.8); assert.ok(of('through')[0].t < 2.2, 'erstes Loch schnell geschafft');
  // Schleife: Haus und Kamera stehen am Ende genau eine Haushöhe tiefer, CHONK fehlt nur noch ein Bild Fallweg
  const cy = el.py.reduce((u, v) => u + v, 0) / X.N - X.P; assert.ok(Math.abs(el.cam - X.P - X.CAM0) < 0.01, `Kamera ${el.cam}`); assert.ok(Math.abs(cy - X.Y0 + X.V0 / 60) < 0.5, `Höhe ${cy}`);
  // jeder Lauf kommt durch; dabei bleibt die Fläche (kein Schrumpfen) und er bleibt in der Mitte
  for (const seed of [6, 41]) { const s = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'chonk', intro: 'off' } }), e = s.stage.elements.find((q) => q.type === 'chonk'); while (s.phase !== 'end' && s.t < 40) { s.stepOnce(); assert.ok(Math.abs(X.areaBelow(e, -1e9) / X.A0 - 1) < 0.05, `Fläche Seed ${seed} bei ${s.t}`); } assert.ok(s.t < 24, `Seed ${seed}: ${s.t}`); assert.ok(Math.abs(e.px.reduce((u, v) => u + v, 0) / X.N - X.CX) < 60); }
});

test('Short TUG OF WAR: Niemand fliegt vor der Entscheidung, das Seil entscheidet, der Winzling dreht es, Laden gleich', () => {
  const X = EBS.KnockoutTugwar, a = twice('tugwar', 153, 14), el = a.stage.elements.find((e) => e.type === 'tugwar'), tug = a.notes.filter((q) => q.kind === 'tug' && q.what !== 'beat'), of = (w) => tug.filter((q) => q.what === w);
  assert.ok(a.t > 20 && a.t < 22, `Länge ${a.t}`); assert.ok(/in Arbeit/.test(LEVELS.tugwar.menu));
  assert.equal(a.roster.map((m) => m.name).join(), 'RUBY,EMBER,SUNNY,ROSIE,COBALT,AQUA,MINT,FERN');                   // castPick: vier Katzen, vier Hunde
  // Drehbuch: erst lenkt es die Katzen ab, dann die Hunde, dann kommt der Riese zu den Katzen und der Winzling zu den Hunden
  assert.equal(tug.filter((q) => ['go', 'lure', 'big', 'tiny', 'yank', 'win', 'shake'].includes(q.what)).map((q) => q.what + (q.g === undefined ? '' : q.g)).join(), 'go,lure0,lure1,big0,tiny1,yank1,win1,shake');
  const win = of('win')[0], out = a.notes.filter((q) => q.how);
  assert.ok(out.length === 4 && out.every((q) => q.how === 'mud' && q.t > win.t && q.rid < 4)); assert.equal(of('splash').length, 5); assert.ok(of('splash')[4].big);
  assert.ok(win.tiny && win.margin > 0.85 * X.L && el.Dw >= X.L, `Rand ${win.margin}`); assert.ok(a.winner >= 4);           // Hunde hingen fast im Schlamm
  // jeder Lauf hat eine Entscheidung, und sie fällt immer am Rand
  for (const seed of [8, 41, 90]) { const s = makeSim(EBS, { seed, aspect: '9:16', params: { mode: 'level', levelId: 'tugwar', intro: 'off' } }), e = s.stage.elements.find((q) => q.type === 'tugwar'); while (s.phase !== 'end' && s.t < 45) s.stepOnce(); assert.ok(s.winner >= 0 && Math.abs(e.Dw) >= X.L, `Seed ${seed}`); assert.equal(e.Dw > 0, s.winner >= 4); }
});
