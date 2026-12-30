#!/usr/bin/env node
// 8 Colors, 1 Cup · Läufe ohne Bild (R61): Messen und Lauf aussuchen.
//   node scripts/colorcup-run.mjs --from 1 --to 8 [--log] [--until 120] [--fast: ohne Auszählung, Ergebnis steht dann schon fest]     je Seed eine Zeile, parallel auf mehreren Kernen
//   node scripts/colorcup-run.mjs --summary output/cup/laeufe.jsonl          Auswertung (Siege je Farbe, Länge, Führungswechsel)
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import vm from 'node:vm';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, flag = (k) => process.argv.includes('--' + k);
export function load() { globalThis.window = globalThis; for (const f of ['src/core.js', 'src/scenarios/knockout/detmath.js', ...['solver', 'stage', 'episode'].map((n) => `src/scenarios/colorcup/${n}.js`)]) vm.runInThisContext(readFileSync(join(ROOT, f), 'utf8'), { filename: f }); return globalThis.EBS.ColorCup; }
export function run(C, seed, { until = 1e9, log = false, fast = false } = {}) {
  const sim = new C.Simulation({ seed, params: {}, world: { w: 1920, h: 1080 } }), t0 = performance.now(), rounds = [], lines = []; let seq = 0, was = '', mark = 0, lost = 0;
  while (sim.phase !== 'end' && sim.t < until && !(fast && sim.final)) {
    sim.stepOnce(); const key = sim.phase + sim.sub + sim.round; if (key !== was) { if (was.startsWith('playopen')) rounds.push({ id: C.ROUNDS[+was.slice(8)][0], sec: +(sim.t - mark).toFixed(1), lost: sim.lost - lost }); was = key; mark = sim.t; lost = sim.lost; }
    if (log) for (; seq < sim.eventSeq; seq++) { const e = sim.events[seq % 512]; if (!['pour', 'bump', 'boing'].includes(e.type)) lines.push(`${e.t.toFixed(1)} ${e.type}${e.c >= 0 ? ' ' + e.c : ''}`); }
  }
  const f = sim.final || Array.from(sim.score), o = f.map((v, c) => [v, c]).sort((a, b) => b[0] - a[0]), c = sim.checkInvariants();
  return { seed, sec: +sim.t.toFixed(1), final: f, win: C.NAMES[o[0][1]], margin: o[0][0] - o[1][0], spread: o[0][0] - o[7][0], leads: sim.leadLog.length, leadLog: sim.leadLog, history: sim.history, rounds, wins: sim.roundWins, ok: c.ok, err: c.errors, hash: sim.stateHash(), cpu: +((performance.now() - t0) / 1000).toFixed(0), lines };
}
if (!isMainThread) { const C = load(); for (const s of workerData.seeds) parentPort.postMessage(run(C, s, workerData.opt)); }
else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (arg('summary')) {
    const L = readFileSync(arg('summary'), 'utf8').trim().split('\n').map(JSON.parse), wins = {}; for (const r of L) wins[r.win] = (wins[r.win] || 0) + 1; const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
    console.log(`${L.length} Läufe · Siege ${Object.entries(wins).map(([k, v]) => k + ' ' + v).join(', ')} · Länge ${med(L.map((r) => r.sec))} s · Vorsprung ${med(L.map((r) => r.margin))} · Abstand 1–8 ${med(L.map((r) => r.spread))} · Führungswechsel ${med(L.map((r) => r.leads))}`);
    L[0].rounds.forEach((_, k) => console.log(L[0].rounds[k].id.padEnd(8), 'Sekunden', med(L.map((r) => r.rounds[k].sec)), 'verfehlt', med(L.map((r) => r.rounds[k].lost))));
  } else {
    const a = +arg('from', 1), b = +arg('to', a), all = []; for (let s = a; s <= b; s++) all.push(s); const jobs = Math.min(all.length, +arg('jobs', Math.max(1, cpus().length - 2))), out = arg('out', ''), opt = { until: +arg('until', 1e9), log: flag('log'), fast: flag('fast') }; if (out) mkdirSync(dirname(out), { recursive: true });
    await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok, bad) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seeds: all.filter((_, i) => i % jobs === j), opt } }); w.on('message', (r) => { const { lines, leadLog, ...q } = r; if (out) appendFileSync(out, JSON.stringify({ ...q, leadLog }) + '\n'); console.log(`#${r.seed} ${r.sec}s ${r.win} +${r.margin} (1–8: ${r.spread}) Wechsel ${r.leads} | ${r.final.join('/')} | ${r.rounds.map((x) => `${x.id} ${x.sec}s/${x.lost}`).join(' ')} | ${r.ok ? 'ok' : r.err.join(';')} ${r.cpu}s`); if (lines.length) console.log(lines.join(' | ')); }); w.on('error', bad); w.on('exit', ok); })));
  }
}
