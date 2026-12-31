#!/usr/bin/env node
// Wake Up CHONK · Labor (R63): Läufe in Node ohne Browser.
//   node scripts/overload-lab.mjs --from 1 --to 40 [--trace]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

export const FILES = ['src/core.js', 'src/scenarios/knockout/detmath.js', 'src/scenarios/toomany/solver.js', 'src/scenarios/overload/episode.js'];
export function loadOverload(root = new URL('../', import.meta.url)) {
  const context = vm.createContext({ console }); context.window = context;
  for (const p of FILES) vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  return context.EBS;
}
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const O = loadOverload().Overload, a = +arg('from', 1), b = +arg('to', a), trace = process.argv.includes('--trace');
  for (let s = a; s <= b; s++) {
    const t0 = process.hrtime.bigint(), sim = new O.Simulation({ seed: s, params: {}, world: { w: 1080, h: 1920 } }), first = sim.cur.key(), t = []; let bad = '', top = 9999, stage = 0;
    while (sim.phase !== 'end' && sim.t < 30) {
      sim.stepOnce(); const r = sim.main; if (r.stage !== stage) { stage = r.stage; t.push(+sim.t.toFixed(1)); } if (sim.step % 30 === 0) { const c = sim.checkInvariants(); if (!c.ok && !bad) bad = sim.t.toFixed(1) + ' s: ' + c.errors[0]; }
      if (r.broke < 0 && r.stage === 3 && r.loneAt > 0) for (let i = 0; i < r.w.x.length; i++) if (r.w.vy[i] < 60 && r.w.y[i] > 600) top = Math.min(top, r.w.y[i]);
      if (trace && sim.step % 30 === 0) { let low = 0; for (let i = 1; i < O.NODES; i++) low = Math.max(low, r.w.ny[r.id[i]]); const v = r.w.vy.filter((_, i) => r.w.on[i]).map(Math.abs).sort((p, q) => q - p); console.log(sim.t.toFixed(1), 'Stufe', r.stage, 'n', r.n, 'gezählt', r.count, 'Last', r.load.toFixed(1), '/', r.caps[Math.min(3, r.stage)], 'Papier', low.toFixed(0), 'im Bild', r.w.on.filter((o, i) => o && r.w.y[i] < 1920 && r.w.y[i] > -20).length, 'v', (v[0] || 0).toFixed(0)); }
    }
    const r = sim.main, left = r.w.on.filter((o) => o).length + r.fly.filter((f) => { const [x, y] = r.at2(f); return y < 1935 && x > -15 && x < 1095; }).length;
    console.log(JSON.stringify({ seed: s, zahlen: r.nums, chonk: r.count, soll: r.caps[3], bruch: t, wach: +((r.broke) / 60).toFixed(1), len: +sim.t.toFixed(2), hoch: Math.round(top), rest: left, schleife: sim.cur.key() === first ? 1 : 0, ok: bad || 1, ms: Number((process.hrtime.bigint() - t0) / 1000000n) }));
  }
}
