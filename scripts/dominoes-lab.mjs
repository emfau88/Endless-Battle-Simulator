#!/usr/bin/env node
// 1 Marble vs 1,000 Dominoes · Labor (R66): Weg, Größen, Zeiten und Winkel in Node ohne Browser.
//   node scripts/dominoes-lab.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

export const FILES = ['src/core.js', 'src/scenarios/dominoes/episode.js'];
export function loadDominoes(root = new URL('../', import.meta.url)) {
  const context = vm.createContext({ console }); context.window = context;
  for (const p of FILES) vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  return context.EBS;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const D = loadDominoes().Dominoes, { S, T, A } = D, f = (v, n = 2) => v.toFixed(n);
  console.log('Weg', f(D.path.len), 'm, Feld bis', f(D.path.field), 'm; Abstand', f(D.GAP, 3), '· Höhe; erster großer Stein', D.FIRST_BIG + 1, ', Wackelstein', D.STALL + 1);
  console.log(Object.entries(A).map(([k, v]) => k + ' ' + f(v)).join('  '));
  for (const i of [0, 1, 10, 50, 100, 300, 500, 700, 850, 900, 920, 940, 950, 960, 970, 980, 985, 988, 990, 992, 994, 995, 996, 997, 998, 999]) { const s = S[i], p = S[Math.max(0, i - 1)], w = Math.acos(Math.min(1, s.dx * p.dx + s.dz * p.dz)) * 57.3; console.log(String(i + 1).padStart(4), 'h', f(s.h, 3), 'x', f(s.x), 'z', f(s.z), 'Abstand', f(s.gap, 3), 'Knick', f(w, 1), 'T', f(T[i]), 'dt', f(D.dt[i], 3)); }
  const rest = D.angles(A.SLAM).out; console.log('Ruhewinkel', [0, 500, 900, 960, 990, 997, 998, 999].map((i) => f(rest[i] * 57.3, 1)).join(' ')); let max = 0; for (let q = A.HIT; q < A.SLAM; q += 1 / 60) { const a = D.angles(q).out, b = D.angles(q + 1 / 60).out; for (let i = 0; i < D.N; i++) if (b[i] < a[i] - 1e-6) max = Math.max(max, a[i] - b[i]); } console.log('größter Rücklauf', f(max * 57.3, 3), 'Grad');
}
