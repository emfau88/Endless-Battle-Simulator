#!/usr/bin/env node
// Don't Push It, CHONK! · Labor (R65): Läufe in Node ohne Browser.
//   node scripts/dontpush-lab.mjs --from 1 --to 12 [--trace]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

export const FILES = ['src/core.js', 'src/scenarios/knockout/detmath.js', 'src/scenarios/toomany/solver.js', 'src/scenarios/dontpush/episode.js'];
export function loadDontPush(root = new URL('../', import.meta.url)) {
  const context = vm.createContext({ console }); context.window = context;
  for (const p of FILES) vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  return context.EBS;
}
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const D = loadDontPush().DontPush, a = +arg('from', 1), b = +arg('to', a), trace = process.argv.includes('--trace');
  for (let s = a; s <= b; s++) {
    const t0 = performance.now(), sim = new D.Simulation({ seed: s, params: {}, world: { w: 1080, h: 1920 } }); let bad = '', high = 9999;
    while (sim.phase !== 'end') {
      sim.stepOnce(); if (sim.step % 20 === 0) { const c = sim.checkInvariants(); if (!c.ok && !bad) bad = sim.t.toFixed(1) + ' s: ' + c.errors[0]; }
      if (sim.t > D.A.BURST) high = Math.min(high, sim.chonk.y);
      if (trace && sim.step % 30 === 0) { const w = sim.w, on = w.on.reduce((n, o) => n + o, 0), low = w.on.reduce((n, o, i) => n + (o && w.y[i] > 1200 ? 1 : 0), 0); console.log(sim.t.toFixed(1), 'an', on, 'unten', low, 'im Gefäß', sim.caughtNow || 0, 'CHONK', sim.chonk.x.toFixed(0), sim.chonk.y.toFixed(0), 'PIP', sim.pip.x.toFixed(0), sim.pip.y.toFixed(0), 'Murmel1', w.x[0].toFixed(0), w.y[0].toFixed(0), 'ms', (performance.now() - t0).toFixed(0)); }
    }
    const w = sim.w, left = w.on.reduce((n, o, i) => n + (o && w.y[i] < 1560 ? 1 : 0), 0);
    console.log(JSON.stringify({ seed: s, gefangen: sim.caught, rest: left, chonkHoch: Math.round(high), chonk: [sim.chonk.x, sim.chonk.y].map(Math.round), pip: [sim.pip.x, sim.pip.y].map(Math.round), ok: bad || 1, s: +((performance.now() - t0) / 1000).toFixed(1) }));
  }
}
