#!/usr/bin/env node
// How Many Is Too Many · Labor (R53): Läufe in Node ohne Browser.
//   node scripts/toomany-lab.mjs --chapter bridge --from 1 --to 20 [--trace]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

export const FILES = ['src/core.js', 'src/scenarios/knockout/detmath.js', 'src/scenarios/toomany/solver.js', 'src/scenarios/toomany/episode.js',
  ...['bridge', 'trampoline', 'boat', 'balloon', 'dam', 'chonk'].map((n) => `src/scenarios/toomany/chapters/${n}.js`)];
export function loadTooMany(root = new URL('../', import.meta.url)) {
  const context = vm.createContext({ console }); context.window = context;
  for (const p of FILES) { let src; try { src = readFileSync(new URL(p, root), 'utf8'); } catch { continue; } vm.runInContext(src, context, { filename: p }); }
  return context.EBS;
}
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const EBS = loadTooMany(), T = EBS.TooMany, a = +arg('from', 1), b = +arg('to', a), id = arg('chapter', 'bridge'), trace = process.argv.includes('--trace'), max = +arg('max', 170);
  for (let s = a; s <= b; s++) {
    const t0 = process.hrtime.bigint(), sim = new T.Simulation({ seed: 1, params: { chapter: id, script: [s, s, s, s, s, s] }, world: { w: 1920, h: 1080 } }), R = sim.run; let maxV = 0;
    while (sim.phase !== 'end' && sim.t < max) { sim.stepOnce(); if (trace && sim.step % 120 === 0) { const w = R.w; let v = 0; for (let i = 0; i < w.x.length; i++) if (w.on[i]) v += Math.abs(w.vx[i]) + Math.abs(w.vy[i]); console.log(sim.t.toFixed(0) + 's n', R.n, 'zählt', R.count, 'Last', R.ratio.toFixed(3), 'v', (v / Math.max(1, w.x.length)).toFixed(0), R.def.info ? R.def.info(R) : ''); } }
    const q = sim.results[0] || { n: -1, letter: -1 }, ok = sim.checkInvariants(); console.log(JSON.stringify({ seed: s, n: q.n, antwort: 'ABC'[q.letter], bruch: +R.broke.toFixed(1), len: +sim.t.toFixed(1), einzeln: R.trick, lose: R.n - R.count, ok: ok.ok ? 1 : ok.errors[0], ms: Number((process.hrtime.bigint() - t0) / 1000000n) }));
  }
}
