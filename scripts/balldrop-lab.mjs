#!/usr/bin/env node
// Ball Drop · Labor (R64): Ablauf in Node ohne Browser.
//   node scripts/balldrop-lab.mjs [--seed 1]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

export const FILES = ['src/core.js', 'src/scenarios/knockout/detmath.js', 'src/scenarios/balldrop/episode.js'];
export function loadBallDrop(root = new URL('../', import.meta.url)) {
  const context = vm.createContext({ console }); context.window = context;
  for (const p of FILES) vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  return context.EBS;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--seed'), B = loadBallDrop().BallDrop, sim = new B.Simulation({ seed: i > 0 ? +process.argv[i + 1] : 1, params: {}, world: { w: 1080, h: 1920 } });
  console.log('Zeiten', JSON.stringify(B.A), 'Murmeln', sim.m.length, 'Radius', sim.size.toFixed(2)); let lo = 9e9, hi = -9e9, x0 = 9e9, x1 = -9e9; for (const m of sim.m) { x0 = Math.min(x0, m.tx); x1 = Math.max(x1, m.tx); } console.log('Jahreszahl x', x0.toFixed(0), x1.toFixed(0));
  while (sim.phase !== 'end') { sim.stepOnce(); const y = sim.ball().y - sim.camera(); if (sim.t < B.A.BURST) { lo = Math.min(lo, y); hi = Math.max(hi, y); } if (sim.step % 30 === 0) console.log(sim.t.toFixed(1), 'Zahl', sim.number(), 'Kugel im Bild', y.toFixed(0), 'Kamera', sim.camera().toFixed(0)); }
  console.log('Kugel im Bild von', lo.toFixed(0), 'bis', hi.toFixed(0), 'Länge', sim.t.toFixed(2), 'Meldungen', sim.phases.length);
}
