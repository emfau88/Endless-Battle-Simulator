// Murmel-Liga, Teil 2 von 2: Langvideos, Geburtsmonate, Weihnachts-Shorts und spätere Shorts. Reine Simulation in Node.
//   node --test test/knockout-liga-2.test.mjs
// Eigene Datei mit eigenem CI-Job: Alle 49 Liga-Tests in einer Datei erreichten auf langsamen Runnern die Zeitgrenze von
// 10 Minuten je Datei. Auf dem langsamsten gemessenen Runner brauchen beide Teile je rund 5 Minuten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadKnockout, loadKnockoutScenario, makeSim } from '../scripts/knockout-lab.mjs';

const EBS = loadKnockout();
const { LEVELS, resolve, menu } = EBS.KnockoutLevels;
const Sim = EBS.KnockoutLevelSim.KnockoutLevelSimulation;
const LANDSCAPE = { w: 1920, h: 1080 };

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
