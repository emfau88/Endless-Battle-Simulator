// Murmel-Liga (R46): Level-Register (L1), Kader (L2) und Prüfstand. Reine Simulation in Node, ohne Browser.
//   node --test test/knockout-liga.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadKnockout } from '../scripts/knockout-lab.mjs';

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
