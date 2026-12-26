// Cats vs Dogs: Whose Castle Survives? (R57): Wiederholbarkeit, Regeln, ausgesuchter Lauf, Trümmer nur fürs Bild, Klänge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Im selben Rechenraum geladen: ein eigener vm-Kontext wäre hier rund zwanzigmal langsamer.
const root = new URL('../', import.meta.url); globalThis.window = globalThis;
for (const f of ['core', 'canvas-scene', 'scenarios/castles/war', 'scenarios/castles/rubble', 'scenarios/castles/episode', 'scenarios/castles']) (0, eval)(readFileSync(new URL(`src/${f}.js`, root), 'utf8'));
const C = globalThis.EBS.Castles, DT = globalThis.EBS.DT, plain = (v) => JSON.parse(JSON.stringify(v));
const make = (chapter = 'all', seed = C.SEED) => new C.Simulation({ seed, params: { chapter, closeups: true }, world: { w: 1920, h: 1080 } });
const KINDS = ['goat', 'mole', 'storm', 'box', 'storks', 'bone', 'beavers', 'puppy', 'kitten', 'snow', 'dragon'];

test('gleicher Seed ergibt denselben Krieg, anderer Seed einen anderen; Trümmer ändern die Regeln nicht', () => {
  const run = (seed, o) => { const w = new C.War(seed, o); for (let i = 0; i < 5400; i++) w.step(DT); return w.digest(); };
  assert.equal(run(5), run(5)); assert.equal(run(5), run(5, { rubble: true })); assert.notEqual(run(5), run(6));
});
test('Regeln: jeder Krieg endet mit einer gefallenen Fahne, beide Seiten können gewinnen, alle Ereignisse kommen vor', () => {
  const wins = [0, 0]; for (let seed = 1; seed <= 8; seed++) { const w = new C.War(seed), bad = []; let n = 0; while (w.phase !== 'won' && w.t < 700) { w.step(DT); if (++n % 600 === 0) bad.push(...w.check()); } assert.deepEqual(plain(bad), [], `Seed ${seed}`); assert.equal(w.phase, 'won', `Seed ${seed}`); assert.ok(w.t > 355 && w.t < 430, `Seed ${seed}: ${w.t} s`); assert.ok(w.teams[1 - w.winner].flag.down); assert.ok(!w.teams[w.winner].flag.down); wins[w.winner]++; assert.deepEqual(plain(w.log.map((e) => e.kind)), KINDS, `Seed ${seed}`); }
  assert.ok(wins[0] > 0 && wins[1] > 0, wins.join(':'));
});
test('Ausgesuchter Ablauf: viele Führungswechsel, Fahnen am Ende gleich hoch, 7 bis 8 Minuten, Kapitel ab 0', () => {
  const sim = make(), bad = [], cams = new Set(); let last = null, most = 0; while (sim.phase !== 'end' && sim.t < 700) { sim.stepOnce(); const s = C.direct(sim); cams.add(s.name); if (!s.cams.every((c) => [...c.eye, ...c.at, c.fov].every(Number.isFinite))) bad.push(`Kamera ${s.name} bei ${sim.t}`); if (sim.war.phase === 'siege') last = sim.war.teams.map((q) => q.flag.level); if (sim.step % 900 === 0) { const c = sim.checkInvariants(); if (!c.ok) bad.push(...c.errors); } most = Math.max(most, sim.war.rubble ? sim.war.rubble.list.length : 0); }
  assert.equal(sim.phase, 'end'); assert.deepEqual(plain(bad), []); assert.ok(sim.t > 420 && sim.t < 480, `${sim.t} s`); assert.ok(sim.war.leads >= 15, `${sim.war.leads} Führungswechsel`); assert.ok(Math.abs(last[0] - last[1]) <= 1, last.join(':')); assert.equal(sim.chapterLog[0].t, 0); assert.equal(sim.chapterLog.length, 15); assert.ok(most < 420, `${most} Trümmer`);
  for (const k of ['main', 'face', 'goat', 'mole', 'gift', 'puppy', 'swat', 'brave', 'snow', 'drake', 'gary', 'gun', 'top', 'split', 'fall', 'champ', 'end']) assert.ok(cams.has(k), `${k} fehlt in ${[...cams].join(' ')}`);
});
test('Teile: Auftakt endet vor dem Krieg, der Schlussteil beginnt mit der Belagerung', () => {
  const a = make('intro'); while (a.phase !== 'end') a.stepOnce(); assert.ok(a.t > 9 && a.t < 12.5, `Auftakt ${a.t} s`); const f = make('finale'); assert.equal(f.war.phase, 'siege'); while (f.phase !== 'end' && f.t < 200) f.stepOnce(); assert.equal(f.phase, 'end');
});
test('Ton: jedes gehörte Ereignis hat einen Klang, wichtige Klänge verdrängen den Kriegslärm', () => {
  const sim = make(), heard = new Set(), ev = []; let seen = 0; while (sim.phase !== 'end' && sim.t < 700) { sim.stepOnce(); for (; seen < sim.eventSeq; seen++) { const e = { ...sim.events[seen % sim.events.length] }; heard.add(e.type); ev.push(e); } }
  const silent = new Set(['grab', 'fling']); for (const k of heard) assert.ok(C.AUDIO_EVENTS[k] || silent.has(k), `ohne Klang: ${k}`); for (const k of ['paw', 'crash', 'bigmeow', 'bark', 'bigbark', 'snowhit', 'roar', 'pop', 'siege', 'narrow', 'win', 'victory', 'gary', 'garyhappy']) assert.ok(heard.has(k), k);
  const plan = globalThis.EBS.getScenario('castles').createAudioMixPlan(ev, { cfg: { video: {} } }).events, on = ev.filter((e, i) => plan[i].gain > 0); assert.ok(on.length > 600 && on.length < 2600, `${on.length} Klänge`); for (const k of ['win', 'victory', 'siege', 'roar', 'bigmeow']) assert.ok(on.some((e) => e.type === k), k);
});
test('Einstellungen: Unbekanntes fällt auf den ganzen Ablauf zurück; alle Klangdateien sind da', () => {
  assert.deepEqual(plain(C.normalizeParams({ chapter: 'quatsch' })), { chapter: 'all', closeups: true }); assert.deepEqual(plain(C.normalizeParams({ chapter: 'finale', closeups: false })), { chapter: 'finale', closeups: false });
  const kit = readFileSync(new URL('assets/audio/MARBLE_KIT_AUDIO.json', root), 'utf8'); for (const [id, e] of Object.entries(C.AUDIO_EVENTS)) for (const s of e.samples) { assert.ok(existsSync(new URL(`assets/audio/${s}.ogg`, root)), `${id}: ${s}`); assert.ok(kit.includes(`"${s}"`), s); }
});
