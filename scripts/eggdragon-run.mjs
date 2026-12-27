#!/usr/bin/env node
// Egg Into a Dragon · ganzer Ablauf ohne Bild (R59): prüft den Lauf, legt Zwischenstände ab und schreibt die Endlage.
//   node scripts/eggdragon-run.mjs [--at 5,40,120] [--from 120] [--write-home]   Zwischenstände (Videosekunden) nach output/egg-dragon/snap/
// Die Endlage (src/scenarios/eggdragon/home.js) gehört zu genau einem Aufbau: nach jeder Änderung an Physik oder Bauplan neu schreiben.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, ROOT, FILES } from './eggdragon-lab.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, flag = (k) => process.argv.includes('--' + k);
const order = ['src/core.js', 'src/scenarios/knockout/detmath.js', ...['plan', 'solver', 'home', 'episode'].map((n) => `src/scenarios/eggdragon/${n}.js`)].filter((f) => !f.endsWith('home.js') || !flag('no-home'));
if (arg('scale')) { load(['src/core.js']); globalThis.EBS.EggDragon = { labScale: +arg('scale') }; order.shift(); }   // Drachengröße ausprobieren
const E = load(order).EggDragon, dir = join(ROOT, 'output/egg-dragon/snap'); mkdirSync(dir, { recursive: true });
/** Zustand als Text; der Bildblatt-Helfer setzt ihn im Browser wieder ein. */
const pack = (v) => ArrayBuffer.isView(v) ? { $: v.constructor.name, d: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') } : Array.isArray(v) ? v.map(pack) : v;
const freeze = (sim) => { const m = {}; for (const [k, v] of Object.entries(sim.m)) if (k !== 'f' && k !== 'V') m[k] = pack(v); const s = {}; for (const [k, v] of Object.entries(sim)) if (!['m', 'world', 'cfg', 'events'].includes(k)) s[k] = pack(v); return JSON.stringify({ s, m }); };
const sim = new E.Simulation({ seed: 1, params: { start: 'all' }, world: { w: 1920, h: 1080 } }), at = (arg('at', '') || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b), log = [], t0 = performance.now(); let seq = 0, idle = 0, had = 0;
const open = (v) => (v && v.$ ? new globalThis[v.$](Uint8Array.from(Buffer.from(v.d, 'base64')).buffer) : Array.isArray(v) ? v.map(open) : v);
if (arg('from')) { const d = JSON.parse(readFileSync(join(dir, arg('from') + '.json'), 'utf8')); for (const [k, v] of Object.entries(d.s)) sim[k] = open(v); for (const [k, v] of Object.entries(d.m)) sim.m[k] = open(v); seq = sim.eventSeq; }   // ab einem Zwischenstand weiterrechnen
const stray = () => { const { m } = sim, a = []; for (let i = 0; i < m.n; i++) if (!(m.st[i] & E.HOME)) a.push(`${m.id[i]}: ${m.x[i].toFixed(1)},${m.y[i].toFixed(1)} v ${m.vx[i].toFixed(1)},${m.vy[i].toFixed(1)} st ${m.st[i]}`); console.log(`Unterwegs ${a.length}: ${a.slice(0, 12).join(' | ')} · Klappe ${m.gate} ${[...m.open].join('')} Platz ${m.room.map((v) => Math.round(v)).join('/')}`); };
const filled = () => { const area = new Int32Array(13), sum = new Int32Array(13), { m } = sim; for (let y = 200; y < 930; y++) for (let x = 1150; x < 1880; x++) { const q = E.partPixel(x, y); if (q) area[q]++; } for (let i = 0; i < m.n; i++) if (m.st[i] & E.HOME) sum[E.partAt(m.x[i], m.y[i])]++; console.log('Füllung', E.PARTS.map(([n, s], i) => `${n}${s || ''} ${(sum[i + 1] * 13.854 / area[i + 1]).toFixed(2)}`).join(' '), 'außerhalb', sum[0]); const o = m.overlap(); console.log(`Überlappung ${o.w.toFixed(2)}, ${o.big} über 1, zu Hause ${m.home}`); };
while (sim.phase !== 'end' && sim.t < +arg('until', 1200)) {
  sim.stepOnce(); for (; seq < sim.eventSeq; seq++) { const e = sim.events[seq % 512]; if (e.type !== 'pour') { log.push(`${e.t.toFixed(1)} ${e.type}${e.c >= 0 ? ' ' + e.c : ''}`); } }
  while (at.length && sim.t >= at[0] - 1e-9) { writeFileSync(join(dir, `${arg('tag', '')}${at.shift()}.json`), freeze(sim)); filled(); }
  if (sim.m.home !== had) { had = sim.m.home; idle = 0; } else if (had && sim.phase === 'run' && ++idle > 2700) { console.log('Abbruch: seit 45 s keine Murmel mehr angekommen'); stray(); break; }
  if (sim.step % 2400 === 0) console.log(`${sim.t.toFixed(0)}s ${sim.phase} Ei ${sim.m.left} Kasten ${sim.m.inBox} Drache ${sim.m.home} schläft ${sim.m.slept} Höhe ${sim.m.level} Rohre ${[...sim.m.spout].join('/')} ${((performance.now() - t0) / 1000).toFixed(0)}s`);
  if (sim.phase === 'missing' && flag('write-home') && !sim.wrote) { const { m } = sim, b = Buffer.alloc(m.n * 4); for (let i = 0; i < m.n; i++) { const q = m.id[i] * 4; b.writeUInt16BE(Math.round(m.x[i] * 32), q); b.writeUInt16BE(Math.round(m.y[i] * 32), q + 2); } sim.wrote = { hash: m.hash(), frames: m.frame, data: b.toString('base64') };

  }
}
filled();
if (sim.wrote && !arg('scale')) { const w = sim.wrote, q = new E.Machine({ seed: 1 }); for (let i = 0; i < 900; i++) q.step({ valve: i > 120, run: 1, jam: false, plug: null });   // kurze Probe für den Test
  writeFileSync(join(ROOT, 'src/scenarios/eggdragon/home.js'), `/* Egg Into a Dragon · Endlage der ${sim.m.n} Murmeln nach Kennung (je zwei Zahlen x, y in 1/32 Bildpunkt, base64), Prüfwert und Länge des Laufs. Erzeugt von scripts/eggdragon-run.mjs --write-home. */\n(function (global) { 'use strict'; (global.EBS.EggDragon = global.EBS.EggDragon || {}).FINAL = { hash: ${w.hash}, frames: ${w.frames}, endSec: ${sim.t.toFixed(4)}, probe: { frames: 900, hash: ${q.hash()} }, data: '${w.data}' }; })(typeof window !== 'undefined' ? window : globalThis);\n`); console.log('Endlage geschrieben'); }
console.log(log.join(' | ')); console.log('Kapitel', sim.chapterLog.map((c) => `${c.t.toFixed(0)} ${c.title}`).join(' | ')); const c = sim.checkInvariants(); console.log(`Ende ${sim.t.toFixed(1)} s, ${sim.phase}, Zähler ${sim.count}, ${c.ok ? 'in Ordnung' : c.errors.join('; ')}, Prüfwert ${sim.stateHash().toString(16)}, Rechenzeit ${((performance.now() - t0) / 1000).toFixed(0)} s`);
