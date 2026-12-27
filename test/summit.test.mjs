// 8 Animals, 1 Mountain (R58): Wiederholbarkeit, Regeln, ausgesuchter Lauf, Bildregie, Klänge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url); globalThis.window = globalThis;
for (const f of ['core', 'canvas-scene', 'scenarios/summit/route', 'scenarios/summit/race', 'scenarios/summit/episode', 'scenarios/summit']) (0, eval)(readFileSync(new URL(`src/${f}.js`, root), 'utf8'));
const M = globalThis.EBS.Summit, plain = (v) => JSON.parse(JSON.stringify(v));
const make = (chapter = 'all', seed = M.SEED, closeups = true) => new M.Simulation({ seed, params: { chapter, closeups }, world: { w: 1920, h: 1080 } });
const KINDS = ['gorilla', 'flood', 'toad', 'bees', 'quake', 'skunk', 'eagle', 'rocks', 'storm', 'snore', 'yeti', 'wake', 'hiccup', 'gary'];

test('gleicher Seed ergibt dasselbe Rennen, anderer Seed ein anderes', () => {
  const run = (seed) => { const r = new M.Race(seed); return [r.digest(60), r.digest(200), r.digest(r.wonAt), r.order.join('')].join('|'); };
  assert.equal(run(5), run(5)); assert.notEqual(run(5), run(6));
});
test('Weg: 35 Absätze führen lückenlos vom Dschungel zum Gipfel', () => {
  assert.equal(M.N, 35); assert.equal(M.ZONES.length, 8); let last = M.point(0); for (let s = 0.25; s <= M.TOP; s += 0.25) { const p = M.point(s); assert.ok(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < 0.9, `Sprung bei ${s}`); assert.ok([p.x, p.y, p.z].every(Number.isFinite)); last = p; } assert.ok(Math.abs(last.y - M.TOPY) < 0.6);
});
test('Regeln: jedes Rennen endet am Gipfel, alle Ereignisse kommen vor, niemand scheidet aus, mehrere Tiere gewinnen', () => {
  const wins = new Set(); for (let seed = 1; seed <= 12; seed++) { const r = new M.Race(seed), bad = []; for (let t = 5; t < r.len; t += 5) bad.push(...r.check(t)); assert.deepEqual(plain(bad), [], `Seed ${seed}`); assert.ok(r.wonAt > 355 && r.wonAt < 460, `Seed ${seed}: ${r.wonAt} s`); assert.equal(r.all(r.len).length, 8); assert.deepEqual([...new Set(r.log.map((e) => e.kind))].sort(), [...KINDS].sort(), `Seed ${seed}`); wins.add(r.winner); }
  assert.ok(wins.size >= 4, [...wins].join(' '));
});
test('Ausgesuchter Lauf: alle acht einmal vorn, letzter Führungswechsel kurz vor dem Ziel, 7 bis 8 Minuten, Kapitel ab 0', () => {
  const sim = make(), bad = [], cams = new Set(); while (sim.phase !== 'end' && sim.t < 700) { sim.stepOnce(); const s = M.direct(sim); cams.add(s.name); if (![...s.cam.eye, ...s.cam.at, s.cam.fov, s.t].every(Number.isFinite)) bad.push(`Kamera ${s.name} bei ${sim.t}`); if (sim.step % 900 === 0) { const c = sim.checkInvariants(); if (!c.ok) bad.push(...c.errors); } }
  const r = sim.race; assert.equal(sim.phase, 'end'); assert.deepEqual(plain(bad), []); assert.ok(sim.t > 420 && sim.t < 480, `${sim.t} s`); assert.ok(r.leads >= 20, `${r.leads} Führungswechsel`); assert.equal(new Set(r.leadLog.map((q) => q.id)).size, 8); assert.equal(r.order.length, 8); assert.ok(r.wonAt - r.leadLog.at(-1).t < 4, 'letzter Führungswechsel'); assert.ok(r.a[r.order[1]].done - r.wonAt < 1.5, 'Zieleinlauf'); assert.equal(sim.chapterLog[0].t, 0); assert.equal(sim.chapterLog.length, 16);
  for (const k of ['main', 'row', 'rise', 'sneeze', 'toad', 'slide', 'gor', 'chase', 'tight', 'duel', 'gas', 'ride', 'cloud', 'sleeper', 'yeti', 'face', 'last', 'champ', 'gary', 'crew', 'end', 'blast', 'lift', 'nap']) assert.ok(cams.has(k), `${k} fehlt in ${[...cams].join(' ')}`);
  assert.deepEqual(plain(M.direct(sim)), plain(M.direct(sim)));
});
test('GARY, MOJO und SPEEDY: drei Korbfahrten, ein Ritt auf der Kokosnuss, ein Nickerchen, der Käse trifft den Führenden', () => {
  for (const seed of [M.SEED, 3, 7]) {
    const r = new M.Race(seed), act = (k) => r.acts.filter((q) => q.kind === k); assert.equal(r.log.filter((e) => e.kind === 'gary').length, 3, `Seed ${seed}: Korbfahrten`);
    assert.ok(r.cheese && r.cheese.t < r.wonAt && r.wonAt - r.cheese.t < 6, `Seed ${seed}: Käse ${r.cheese && r.wonAt - r.cheese.t} s vor dem Ziel`); assert.equal(r.all(r.cheese.t - 0.05).find((p) => p.rank === 0).id, r.cheese.id, `Seed ${seed}: Der Führende rutscht aus`);
    assert.ok(act('nap').every((q) => q.a === 7 && q.s1 > q.s0), `Seed ${seed}: Nickerchen`); assert.ok(r.moments.filter((m) => m.kind === 'coco').length <= 1);
  }
  const r = new M.Race(M.SEED); assert.ok(r.moments.some((m) => m.kind === 'coco') && r.moments.some((m) => m.kind === 'nap'));
});
test('Teile: Auftakt endet vor dem Rennen, der Schlussteil beginnt kurz vor dem Aufwachen; ohne Nahaufnahmen bleibt die Übersicht', () => {
  const a = make('intro'); while (a.phase !== 'end') a.stepOnce(); assert.ok(a.t > 9 && a.t < 12.5, `Auftakt ${a.t} s`); const f = make('finale'), wake = f.race.log.find((e) => e.kind === 'wake'); assert.ok(wake.t0 - f.rt > 4 && wake.t0 - f.rt < 8); while (f.phase !== 'end' && f.t < 200) f.stepOnce(); assert.equal(f.phase, 'end');
  const q = make('race', M.SEED, false), cams = new Set(); while (q.phase !== 'end' && q.t < 700) { q.stepOnce(); cams.add(M.direct(q).name); } assert.deepEqual([...cams], ['main', 'crew', 'end']);
});
test('Ton: jedes gehörte Ereignis hat einen Klang, der Berg und die Riesen gehen vor', () => {
  const sim = make(), heard = new Set(), ev = []; let seen = 0; while (sim.phase !== 'end' && sim.t < 700) { sim.stepOnce(); for (; seen < sim.eventSeq; seen++) { const e = { ...sim.events[seen % sim.events.length] }; heard.add(e.type); ev.push(e); } }
  const silent = new Set(['win']); for (const k of heard) assert.ok(M.AUDIO_EVENTS[k] || silent.has(k), `ohne Klang: ${k}`); for (const k of ['gorilla', 'flood', 'toad', 'burp', 'bees', 'quake', 'psst', 'eagle', 'rock', 'bolt', 'snore', 'yeti', 'avalanche', 'inhale', 'sneeze', 'sorry', 'hiccup', 'bell', 'victory', 'gary', 'garygo', 'cheese', 'nap']) assert.ok(heard.has(k), k);
  const plan = globalThis.EBS.getScenario('summit').createAudioMixPlan(ev, { cfg: { video: {} } }).events, on = ev.filter((e, i) => plan[i].gain > 0), loud = on.filter((e) => !M.SOFT.has(e.type)); assert.ok(loud.length > 180 && loud.length < 900, `${loud.length} Klänge`);
  // Schritte und Naturlaute halten das Klettern hörbar und liegen nie auf einem Ereignis
  const go = on.filter((e) => e.type === 'go')[0].t, end = on.find((e) => e.type === 'bell').t, T = on.map((e) => e.t).filter((t) => t >= go && t <= end); for (let i = 1; i < T.length; i++) assert.ok(T[i] - T[i - 1] < 4, `stumm ab ${T[i - 1].toFixed(1)} s`); const steps = loud.filter((e) => M.AUDIO_EVENTS[e.type] && Object.keys(M.AUDIO_EVENTS).indexOf(e.type) < Object.keys(M.AUDIO_EVENTS).indexOf('rock')).map((e) => e.step); assert.ok(on.filter((e) => M.SOFT.has(e.type)).every((e) => !steps.some((s) => e.step - s > -12 && e.step - s < 36))); for (const k of ['bell', 'victory', 'sneeze', 'avalanche', 'burp']) assert.ok(on.some((e) => e.type === k), k);
});
test('Einstellungen: Unbekanntes fällt auf den ganzen Ablauf zurück; alle Klangdateien sind da', () => {
  assert.deepEqual(plain(M.normalizeParams({ chapter: 'quatsch' })), { chapter: 'all', closeups: true }); assert.deepEqual(plain(M.normalizeParams({ chapter: 'finale', closeups: false })), { chapter: 'finale', closeups: false });
  const kit = readFileSync(new URL('assets/audio/MARBLE_KIT_AUDIO.json', root), 'utf8'); for (const [id, e] of Object.entries(M.AUDIO_EVENTS)) for (const s of e.samples) { assert.ok(existsSync(new URL(`assets/audio/${s}.ogg`, root)), `${id}: ${s}`); assert.ok(kit.includes(`"${s}"`), s); }
});
test('Übersicht: die Kamera bleibt bei den Tieren, auch wenn ein Riese oder die Flut im Bild ist', () => {
  // Lage im Bild: -1 bis 1 in beiden Richtungen
  const lage = (c, p) => { const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, f = unit(sub(c.at, c.eye)), rt = unit([-f[2], 0, f[0]]), u = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]], q = sub([p.x, p.y + 0.9, p.z], c.eye), z = dot(q, f) * Math.tan(c.fov * Math.PI / 360); return [dot(q, rt) / z / (16 / 9), dot(q, u) / z]; };
  const sim = make(); let n = 0, sum = 0, leer = 0; while (sim.phase !== 'end' && sim.t < 700) { sim.stepOnce(); if (sim.part !== 'race' || sim.step % 30 || sim.rt < 1 || sim.rt > sim.race.wonAt) continue; const d = M.direct(sim); if (d.name !== 'main') continue; const v = sim.race.all(sim.rt).filter((a) => { const [x, y] = lage(d.cam, a); return Math.abs(x) < 0.92 && y > -0.86 && y < 0.92; }).length; n++; sum += v; if (v < 2) leer++; }
  assert.ok(n > 300, `${n} Proben`); assert.ok(sum / n > 5.5, `im Mittel ${sum / n} Tiere im Bild`); assert.ok(leer <= 4, `${leer} von ${n} Proben fast ohne Tiere`);
});
