#!/usr/bin/env node
// Egg Into a Dragon · Werkbank (R59): lädt die Spiellogik in Node und rechnet Läufe ohne Bild.
//   node scripts/eggdragon-lab.mjs --sec 60 [--every 20] [--n 14999] [--fast 2] [--snap output/egg-dragon/lauf] [--direct] [--scale 0.772]
//   --direct: nur das Füllen des Drachen; die Murmeln kommen ohne Maschine gleich im letzten Rohr an (48 je Sekunde)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import vm from 'node:vm';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const FILES = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|knockout\/detmath|scenarios\/eggdragon\/(plan|solver|home|episode)\.js/.test(f));
export function load(files = FILES) {
  globalThis.window = globalThis;   // gleicher Bereich statt eigener Umgebung: So rechnet der Löser deutlich schneller
  for (const f of files) vm.runInThisContext(readFileSync(join(ROOT, f), 'utf8'), { filename: f });
  return globalThis.EBS;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  if (arg('scale')) (globalThis.window = globalThis).EBS = { EggDragon: { labScale: +arg('scale') } };
  const direct = process.argv.includes('--direct'), E = load(['src/core.js', 'src/scenarios/knockout/detmath.js', 'src/scenarios/eggdragon/plan.js', 'src/scenarios/eggdragon/solver.js']).EggDragon;
  E.LEAN = +arg('lean', E.LEAN); const fast = +arg('fast', 1); if (fast !== 1) for (const k of E.NAMES) E.PIPES[k].v *= fast; E.DRUM.om *= fast;
  const m = new E.Machine({ n: +arg('n', 14999), seed: +arg('seed', 1) }), sec = +arg('sec', 60), every = +arg('every', 20), snap = arg('snap', ''), t0 = performance.now(); let last = t0;
  for (let fr = 0; fr <= sec * 60 && m.home < m.n; fr++) {
    if (fr % (every * 60) === 0) { const o = m.overlap(), now = performance.now(); console.log(`t ${fr / 60}s Ei ${m.left} Kasten ${m.inBox} Drache ${m.home} schläft ${m.slept} Höhe ${m.level} Klappe ${m.gate}${m.last ? '!' : ''} Rohre ${[...m.spout].join('/')} Platz ${(m.room || []).map((v) => Math.round(v)).join('/')} Überlappung ${o.w.toFixed(2)} bei ${o.x.toFixed(0)},${o.y.toFixed(0)} (${o.big} über 1) ${((now - last) / every).toFixed(0)} ms/s`); last = performance.now(); if (snap) { const b = Buffer.alloc(m.n * 9); for (let i = 0; i < m.n; i++) { const q = m.id[i] * 9; b.writeFloatLE(m.x[i], q); b.writeFloatLE(m.y[i], q + 4); b[q + 8] = m.st[i]; } writeFileSync(`${snap}-${fr / 60}.bin`, b); } }
    if (direct && fr === 0) for (let i = 0; i < m.n; i++) m.st[i] = E.SLEEP;
    if (direct && fr % 20 === 0) { let k = 0; for (let i = m.n - 1; i >= 0 && k < 16; i--) if (m.st[i] === E.SLEEP) { m.st[i] = 0; m.x[i] = m.px[i] = m.qx[i] = 1078 + (k % 4) * 4.6; m.y[i] = m.py[i] = m.qy[i] = 420 + Math.floor(k / 4) * 5; m.vx[i] = 0; m.vy[i] = -84; k++; } }
    m.step({ valve: fr > 120, run: 1, jam: false, plug: null });
  }
  { const a = new Int32Array(13), c = new Int32Array(13); for (let y = 150; y < 930; y++) for (let x = 1150; x < 1880; x++) a[E.partPixel(x, y)]++; for (let i = 0; i < m.n; i++) if (m.st[i] & E.HOME) c[E.partAt(m.x[i], m.y[i])]++; console.log('Füllung ' + E.PARTS.map(([p, q], i) => `${p}${q || ''} ${(c[i + 1] * 13.854 / a[i + 1]).toFixed(2)}`).join(' ') + ` außerhalb ${c[0]}`); const o = m.overlap(); console.log(`Überlappung ${o.w.toFixed(2)} (${o.big} über 1)`); const w = new Map(), few = []; for (let i = 0; i < m.n; i++) if (!(m.st[i] & E.HOME)) few.push(`${m.x[i].toFixed(2)},${m.y[i].toFixed(2)} v ${m.vx[i].toFixed(1)},${m.vy[i].toFixed(1)}`); if (few.length < 6) console.log('Einzeln: ' + few.join(' | ')); for (let i = 0; i < m.n; i++) if (!(m.st[i] & E.HOME)) { const q = `${Math.round(m.x[i] / 40) * 40},${Math.round(m.y[i] / 40) * 40}`; w.set(q, (w.get(q) || 0) + 1); } console.log('Noch unterwegs: ' + [...w].map(([k, v]) => `${k} ×${v}`).join(' ') + ' · Platz ' + m.room.map((v) => Math.round(v)).join('/') + ' · Fläche ' + a.reduce((x, y) => x + y) + ' · Dichte ' + (m.home * 13.854 / (a.reduce((x, y) => x + y) - a[0])).toFixed(3)); }
  console.log(`fertig nach ${(m.frame / 60).toFixed(1)} s, zu Hause ${m.home}/${m.n}, Rechenzeit ${((performance.now() - t0) / 1000).toFixed(0)} s, Prüfwert ${m.hash().toString(16)}`);
}
