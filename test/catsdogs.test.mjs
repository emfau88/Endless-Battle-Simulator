// Cats vs Dogs (R56): Wiederholbarkeit, Regeln, Ablauf mit echtem Vorgriff, Klänge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

// runInThisContext statt eigenem vm-Kontext: dort ist Math rund dreißigmal langsamer.
const root = new URL('../', import.meta.url); globalThis.window = globalThis;
for (const f of ['core', 'canvas-scene', 'scenarios/knockout/detmath', 'scenarios/toomany/solver', 'scenarios/catsdogs/game', 'scenarios/catsdogs/episode', 'scenarios/catsdogs']) vm.runInThisContext(readFileSync(new URL(`src/${f}.js`, root), 'utf8'), { filename: f });
const X = globalThis.EBS.CatsDogs, C = X.C, play = (seed, look = () => {}) => { const heard = new Set(), g = new X.Game({ seed, hear: (type) => heard.add(type) }); while (g.phase === 'run' && g.t < 900) { g.stepOnce(); look(g); } return { g, heard }; };

test('gleicher Seed ergibt dasselbe Spiel, anderer Seed ein anderes', () => {
  const run = (seed) => { const g = new X.Game({ seed, hear() {} }); for (let i = 0; i < 6000; i++) g.stepOnce(); return g.key(); }; assert.equal(run(5), run(5)); assert.notEqual(run(5), run(6));
});
test('Spiele enden immer, alle Ereignisse und Attacken kommen vor, die Regeln bleiben heil', () => {
  for (const seed of [1, 2, 3, 4]) {
    const seen = new Set(), bad = []; let most = 0; const { g, heard } = play(seed, (q) => { if (q.lure) seen.add('lure' + q.lure.kind); if (q.vac) seen.add('vac'); if (q.duel) seen.add('duel'); if (q.last) seen.add('last'); seen.add(q.world); for (const S of q.sides) { if (S.atk) seen.add('atk' + S.atk.lv); assert.ok(S.hp >= 0 && S.hp <= C.HP && S.lv >= 1 && S.lv <= 6); } most = Math.max(most, q.F.length); if (q.step % 600 === 0) bad.push(...q.errors()); });
    assert.equal(g.phase, 'done', `Seed ${seed}`); assert.deepEqual(bad, []); assert.ok(g.t > 430 && g.t < 530, `Seed ${seed}: ${g.t} s`); assert.ok(g.winner === 0 || g.winner === 1); assert.equal(Math.min(g.sides[0].hp, g.sides[1].hp), 0);
    for (const k of ['lure0', 'lure1', 'vac', 'duel', 'last', 'yard', 'room', 'moon', 'atk1', 'atk2', 'atk3', 'atk4', 'atk5', 'atk6']) assert.ok(seen.has(k), `Seed ${seed}: ${k} fehlt`); assert.ok(most <= 60, `${most} Kämpfer`); for (const k of heard) assert.ok(X.AUDIO_EVENTS[k], `Klang ${k} nicht zugeordnet`);
  }
});
test('Murmeln: jede verlässt das Brett durch ein Fach, jedes Fach wird getroffen', () => {
  const hits = {}; play(11, (g) => { for (const e of g.fx) if (e.k === 'slot' && e.t === g.t) hits[e.slot] = (hits[e.slot] || 0) + 1; }); assert.deepEqual(Object.keys(hits).sort(), X.SLOTS.map((s) => (Array.isArray(s) ? s[0] : s.id || s)).sort()); for (const [k, n] of Object.entries(hits)) assert.ok(n > 15, `${k}: ${n}`);
});
test('Ablauf: Der Vorgriff zeigt genau das spätere Duell, Kapitel beginnen bei 0', () => {
  const s = new X.Simulation({ seed: 3, params: { start: 'all' } }); assert.equal(s.phase, 'hook'); s.stepOnce(); const teaser = s.pre.key(), at = s.pre.step; while (s.phase === 'hook') s.stepOnce(); while (s.game.step < at) s.stepOnce(); assert.equal(s.game.key(), teaser);
  while (s.phase !== 'end' && s.t < 700) s.stepOnce(); assert.equal(s.phase, 'end'); assert.ok(s.t > 450 && s.t < 560, `${s.t} s`); assert.equal(s.chapterLog[0].t, 0); assert.ok(s.chapterLog.length >= 5); for (let i = 1; i < s.chapterLog.length; i++) assert.ok(s.chapterLog[i].t - s.chapterLog[i - 1].t >= 10, 'Kapitel brauchen 10 Sekunden Abstand'); assert.ok(s.checkInvariants().ok);
});
test('Einstellungen: Unbekanntes fällt auf das ganze Video zurück; alle Klangdateien sind da und im Kit verzeichnet', () => {
  assert.deepEqual(X.normalizeParams({ start: 'quatsch' }), { start: 'all', music: 'on' }); assert.deepEqual(X.normalizeParams({ start: 'moon', music: 'off' }), { start: 'moon', music: 'off' });
  const kit = readFileSync(new URL('assets/audio/MARBLE_KIT_AUDIO.json', root), 'utf8'); for (const [id, e] of Object.entries(X.AUDIO_EVENTS)) for (const s of e.samples) { assert.ok(existsSync(new URL(`assets/audio/${s}.ogg`, root)), `${id}: ${s}`); assert.ok(kit.includes(s), s); }
});
test('Zähler: Die Anzeige nennt genau die Kämpfer, die gerade auf dem Feld zu sehen sind', () => {
  play(4, (g) => { if (g.step % 30) return; for (const S of g.sides) { const there = g.F.filter((f) => f.s === S.s && ['walk', 'fight', 'siege', 'chase', 'flee', 'dizzy', 'cheer', 'ride'].includes(f.st)).length; assert.equal(S.n, there); assert.ok(S.n <= 14, `${S.n} Kämpfer`); } assert.ok(g.mass >= 0 && g.mass <= 1); });
});
test('Ton bleibt ruhig: höchstens fünf Klänge je Sekunde, im Mittel höchstens zwei, Geschichte immer hörbar, Musik abschaltbar', () => {
  const sc = globalThis.EBS.scenarios.catsdogs || globalThis.EBS.getScenario('catsdogs'), s = new X.Simulation({ seed: 2, params: { start: 'all' } }), ev = []; let seen = 0; while (s.phase !== 'end') { s.stepOnce(); for (; seen < s.eventSeq; seen++) ev.push(s.events[seen % s.events.length]); }
  const plan = sc.createAudioMixPlan(ev, { cfg: { video: {} } }).events, on = ev.filter((e, i) => plan[i].gain > 0); assert.ok(on.length / s.t < 2, `${(on.length / s.t).toFixed(2)} je Sekunde`);
  for (const e of on) assert.ok(on.filter((q) => q.step >= e.step && q.step < e.step + 60).length <= 5, `zu dicht bei ${e.t} s`); for (const k of ['win', 'fall', 'last', 'duel', 'laser', 'squirrel', 'vacuum']) assert.ok(on.some((e) => e.type === k), `${k} stumm`);
  assert.equal(sc.audioForParams({ music: 'off' }).background, undefined); const bed = sc.audioForParams({ music: 'on' }).background; assert.ok(existsSync(new URL(`assets/audio/${bed.file}`, root)) && bed.loopEndSec > bed.loopStartSec);
});
