#!/usr/bin/env node
// 24 Marbles Build One Treehouse · Werkbank (R62): rechnet Level oder den ganzen Ablauf ohne Bild und druckt Kennzahlen.
//   node scripts/treehouse-lab.mjs [--seeds 1,2,3] [--lv 4]     Kennzahlen je Level
//   node scripts/treehouse-lab.mjs --run [--seed 1]             ganzer Ablauf mit Kapiteln und Ereignissen
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import vm from 'node:vm';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const FILES = ['src/core.js', ...['plan', 'game', 'episode'].map((n) => `src/scenarios/treehouse/${n}.js`)];
export function load(files = FILES) {
  globalThis.window = globalThis; for (const f of files) vm.runInThisContext(readFileSync(join(ROOT, f), 'utf8'), { filename: f }); return globalThis.EBS;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, run = process.argv.includes('--run'), T = load(run ? FILES : FILES.slice(0, 3)).Treehouse;
  if (run) {
    const sim = new T.Simulation({ seed: +arg('seed', 1), params: { start: 'all' } }), n = {}, t0 = performance.now(); let seq = 0, last = '';
    while (sim.phase !== 'end' && sim.t < 900) { sim.stepOnce(); for (; seq < sim.eventSeq; seq++) { const e = sim.events[seq % 512]; n[e.type] = (n[e.type] || 0) + 1; } if (sim.phase !== last) { last = sim.phase; console.log(`${sim.t.toFixed(1).padStart(6)}  ${sim.phase}${sim.phase === 'play' ? ' Level ' + sim.level.lv : ''}`); } const q = sim.checkInvariants(); if (!q.ok) { console.log('FEHLER bei', sim.t.toFixed(2), q.errors.slice(0, 3)); break; } }
    console.log('Kapitel', sim.chapterLog.map((c) => `${Math.floor(c.t / 60)}:${String(Math.floor(c.t % 60)).padStart(2, '0')} ${c.title}`).join(' | ')); console.log('Ereignisse', JSON.stringify(n)); console.log(`Länge ${sim.t.toFixed(1)} s, Prüfwert ${sim.stateHash()}, Rechenzeit ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  } else for (const seed of arg('seeds', '1,2,3').split(',').map(Number)) for (const lv of arg('lv') ? [+arg('lv')] : [1, 2, 3, 4, 5, 6]) {
    const g = new T.Level({ lv, seed, built: true }), top = { alive: 0, stack: 0, roof: 0, fly: 0 }, err = new Set(), breaks = []; let near = 0, sum = 0;
    while (g.t < g.L.wave + g.L.fall + g.L.talk) { const n0 = g.stats.broken; g.stepOnce(); if (g.stats.broken !== n0 && !g.fellAt) breaks.push(g.t.toFixed(0)); const on = (s) => g.ducks.filter((d) => d.st === s).length; if (g.t < g.L.wave) { const a = g.ducks.length; sum += a; near++; top.alive = Math.max(top.alive, a); top.stack = Math.max(top.stack, on('stack')); top.roof = Math.max(top.roof, on('roof')); top.fly = Math.max(top.fly, on('fly')); } g.errors().forEach((e) => err.add(e)); }
    console.log(`Seed ${seed} L${lv}  Enten ${g.made}/${g.L.ducks}, übrig ${g.left}, zugleich ${top.alive} (Mittel ${(sum / near).toFixed(1)}), Stapel ${top.stack}, Dach ${top.roof}, Flug ${top.fly} | Schüsse ${g.stats.shots} weg ${g.stats.fly} satt ${g.stats.eat} Sprung ${g.stats.dash} Bisse ${g.stats.bites} | kaputt vor dem Schluss ${breaks.length} von ${g.parts.length}: ${breaks.join(' ')} | gefallen ${g.fellAt ? g.fellAt.toFixed(1) : 'nein'} | Reste ${g.pieces.length}${err.size ? ' FEHLER ' + [...err].slice(0, 3).join('; ') : ''}`);
  }
}
