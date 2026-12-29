#!/usr/bin/env node
// 1 Marble Is Missing · Lauf ohne Bild (R60): misst das Füllen und schreibt die Endlage der fallenden Murmeln.
//   node scripts/onemissing-run.mjs [--write-home]   Nach jeder Änderung an plan.js oder solver.js neu schreiben, sonst passen die Farben nicht.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, ROOT } from './eggdragon-lab.mjs';
const flag = (k) => process.argv.includes('--' + k), EBS = load(['src/core.js', 'src/scenarios/knockout/detmath.js', ...['plan', 'solver', 'home', 'episode'].map((n) => `src/scenarios/eggdragon/${n}.js`), 'src/scenarios/onemissing/plan.js', 'src/scenarios/onemissing/solver.js']), O = EBS.OneMissing, E = EBS.EggDragon;
const t0 = performance.now(), m = new O.Machine({ seed: 1 }), ms = () => Math.round(performance.now() - t0); console.log(`fallen ${m.move}, liegen ${m.kept}, je Rohr ${m.quota.join('/')}, Aufbau ${ms()} ms`);
while (m.awake && m.frame < 900) { m.step(); if (m.frame % 60 === 0) console.log(`${m.frame / 60}s Ei ${m.left} Drache ${m.home} wach ${m.awake} je Rohr ${m.got.join('/')} zu ${m.shut.map((s) => (s ? (s / 60).toFixed(1) : '-')).join('/')} ${ms()} ms`); }
const c = new Int32Array(13), a = new Int32Array(13); let lost = 0, low = 0; for (let i = 0; i < m.n; i++) { if (!(m.st[i] & E.HOME)) low++; const p = E.partAt(Math.max(0, m.x[i]), Math.max(0, m.y[i])); c[p]++; if (!(m.wall(m.x[i], m.y[i]) > 0)) lost++; } for (let y = 150; y < 930; y++) for (let x = 1150; x < 1880; x++) a[E.partPixel(x, y)]++;
console.log(`fertig ${(m.frame / 60).toFixed(2)} s, zu Hause ${m.home}, unterwegs ${low}, außerhalb ${lost}, Prüfwert ${m.hash()}, ${ms()} ms`); console.log('Füllung ' + E.PARTS.map(([p, q], i) => `${p}${q || ''} ${(c[i + 1] * 13.854 / a[i + 1]).toFixed(2)}`).join(' '));
if (low) { const w = {}; for (let i = 0; i < m.n; i++) if (!(m.st[i] & E.HOME)) { const k = `${m.lane[i]}:${Math.round(m.x[i] / 20) * 20},${Math.round(m.y[i] / 20) * 20}`; w[k] = (w[k] || 0) + 1; } console.log(Object.entries(w).slice(0, 20).map(([k, v]) => k + ' ×' + v).join(' ')); }
if (flag('write-home')) {
  if (low || lost) throw new Error('Lauf nicht sauber, Endlage nicht geschrieben.'); const ids = O.start().ids, at = new Map(); for (let i = 0; i < m.n; i++) at.set(m.id[i], i); const b = Buffer.alloc(ids.length * 4); ids.forEach((q, k) => { const i = at.get(q); b.writeUInt16BE(Math.round(m.x[i] * 32), 4 * k); b.writeUInt16BE(Math.round((m.y[i]) * 32), 4 * k + 2); });
  const q = new O.Machine({ seed: 1 }); for (let i = 0; i < 120; i++) q.step();
  writeFileSync(join(ROOT, 'src/scenarios/onemissing/home.js'), `/* 1 Marble Is Missing · Endlage der ${ids.length} fallenden Murmeln (je zwei Zahlen x, y in 1/32 Bildpunkt, base64), Prüfwert und Länge des Laufs. Erzeugt von scripts/onemissing-run.mjs --write-home. */\n(function (global) { 'use strict'; (global.EBS.OneMissing = global.EBS.OneMissing || {}).FINAL = { hash: ${m.hash()}, frames: ${m.frame}, probe: { frames: 120, hash: ${q.hash()} }, data: '${b.toString('base64')}' }; })(typeof window !== 'undefined' ? window : globalThis);\n`); console.log('Endlage geschrieben');
}
