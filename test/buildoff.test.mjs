// Beach vs Desert (R55): Wiederholbarkeit, faire Teams, ausgesuchter Lauf, Ereignisse, Klänge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Im selben Rechenraum geladen: ein eigener vm-Kontext wäre hier rund zwanzigmal langsamer.
const root = new URL('../', import.meta.url); globalThis.window = globalThis;
for (const f of ['core', 'canvas-scene', 'scenarios/buildoff/race', 'scenarios/buildoff/episode', 'scenarios/buildoff']) (0, eval)(readFileSync(new URL(`src/${f}.js`, root), 'utf8'));
const B = globalThis.EBS.BuildOff, DT = globalThis.EBS.DT, plain = (v) => JSON.parse(JSON.stringify(v));
const make = (chapter = 'all', seed = B.SEED) => new B.Simulation({ seed, params: { chapter, closeups: true }, world: { w: 1920, h: 1080 } });
const race = (seed) => { const r = new B.Race(seed), bad = []; let n = 0; while (r.phase === 'build' && r.t < 900) { r.step(DT); if (++n % 600 === 0) bad.push(...r.check()); } return { r, bad }; };

test('gleicher Seed ergibt dasselbe Rennen, anderer Seed ein anderes', () => {
  const run = (seed) => { const r = new B.Race(seed); for (let i = 0; i < 5400; i++) r.step(DT); return r.digest(); }; assert.equal(run(5), run(5)); assert.notEqual(run(5), run(6));
});
test('Regeln: jedes Rennen endet mit voller Pyramide, beide Teams können gewinnen, alle Ereignisse kommen vor', () => {
  const wins = [0, 0]; for (let seed = 1; seed <= 8; seed++) { const { r, bad } = race(seed); assert.deepEqual(plain(bad), [], `Seed ${seed}`); assert.equal(r.phase, 'won', `Seed ${seed}`); assert.ok(r.t > 340 && r.t < 480, `Seed ${seed}: ${r.t} s`); assert.equal(r.teams[r.winner].count, B.TOTAL); wins[r.winner]++; for (const k of ['wave', 'tornado', 'cannon', 'gulls', 'beetle', 'whale', 'camels', 'crab', 'worm', 'megawave', 'twins', 'meteors']) assert.ok(r.log.some((e) => e.kind === k), `Seed ${seed}: ${k}`); }
  assert.ok(wins[0] > 0 && wins[1] > 0, wins.join(':'));
});
test('Ausgesuchter Ablauf: knapp bis zum Schluss, Länge 7 bis 8,5 Minuten, Kapitel ab 0', () => {
  const sim = make(), bad = [], cams = new Set(); let near = null; while (sim.phase !== 'end' && sim.t < 900) { sim.stepOnce(); const s = B.direct(sim); cams.add(s.name); if (!s.cams.every((c) => [...c.eye, ...c.at, c.fov].every(Number.isFinite))) bad.push(`Kamera ${s.name} bei ${sim.t}`); if (sim.step % 900 === 0) { const c = sim.checkInvariants(); if (!c.ok) bad.push(...c.errors); } if (!near && sim.lastSaid) near = sim.race.teams.map((q) => q.count); }
  assert.equal(sim.phase, 'end'); assert.deepEqual(plain(bad), []); assert.ok(sim.t > 420 && sim.t < 510, `${sim.t} s`); assert.ok(sim.race.leads >= 12, `${sim.race.leads} Führungswechsel`); assert.ok(Math.abs(near[0] - near[1]) <= 3, near.join(':')); assert.equal(sim.chapterLog[0].t, 0); assert.equal(sim.chapterLog.length, 17); for (const k of ['main', 'half', 'peak', 'face', 'look', 'lane', 'side', 'top', 'wave', 'tide', 'maw', 'worm', 'crab', 'brave', 'sorry', 'sky', 'split', 'champ', 'end']) assert.ok(cams.has(k), k);
});
test('Teile: Auftakt endet vor dem Rennen, der Schlussteil beginnt kurz vor den letzten Steinen', () => {
  const a = make('intro'); while (a.phase !== 'end') a.stepOnce(); assert.ok(a.t > 9 && a.t < 12.5, `Auftakt ${a.t} s`); const f = make('finale'); assert.equal(f.part, 'race'); assert.ok(f.race.teams.some((q) => q.count >= B.TOTAL - 14)); while (f.phase !== 'end' && f.t < 200) f.stepOnce(); assert.equal(f.phase, 'end');
});
test('Rettungen, Vorwarnung und Meteorschauer: Anführer kehren zurück, der Wurm gibt Steine wieder, beide Teams werden getroffen', () => {
  const r = new B.Race(B.SEED), got = new Set(), busy = new Set(), warned = new Set(); let before = null, back = null, m0 = null; r.emit = (type, d) => { if (type === 'spout' && d.team === 1) back = (back || 0) + 1; };
  while (r.phase === 'build' && r.t < 900) { r.step(DT); const u = r.upcoming(); if (u) { assert.ok(u.in >= -DT, u.kind); if (u.in < 3) warned.add(u.kind); } for (const e of r.active) { got.add(e.kind); if (e.kind === 'meteors' && !m0) m0 = r.teams.map((q) => q.lost); for (const q of r.teams) if (q.captain.busy) busy.add(e.kind + q.id); if (e.kind === 'worm') before = e.back; } }
  assert.deepEqual([...busy].sort().filter((k) => !k.startsWith('cannon')), ['crab0', 'worm1']); assert.ok([...busy].some((k) => k === 'cannon' + r.cannonFor)); assert.equal(back, before); assert.ok(before >= 10, `${before} Steine zurück`); for (const k of ['wave', 'tornado', 'gulls', 'beetle', 'crab', 'worm', 'megawave', 'meteors']) assert.ok(warned.has(k), k); r.teams.forEach((q, i) => { assert.ok(q.lost - m0[i] >= 5, `Meteore ${i}`); assert.ok(!q.captain.busy); });
});
test('Einstellungen: Unbekanntes fällt auf den ganzen Ablauf zurück; alle Klangdateien sind da', () => {
  assert.deepEqual(plain(B.normalizeParams({ chapter: 'quatsch' })), { chapter: 'all', closeups: true }); assert.deepEqual(plain(B.normalizeParams({ chapter: 'finale', closeups: false })), { chapter: 'finale', closeups: false });
  const kit = readFileSync(new URL('assets/audio/MARBLE_KIT_AUDIO.json', root), 'utf8'); for (const [id, e] of Object.entries(B.AUDIO_EVENTS)) for (const s of e.samples) { assert.ok(existsSync(new URL(`assets/audio/${s}.ogg`, root)), `${id}: ${s}`); assert.ok(kit.includes(`"${s}"`), s); }
});
