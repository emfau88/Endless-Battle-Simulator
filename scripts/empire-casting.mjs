#!/usr/bin/env node
// 4 Kingdoms, 3 Wars, 1 Emperor · Läufe suchen. Rechnet nur, rendert nichts.
//   node scripts/empire-casting.mjs --map 0 --from 1 --to 90 --out output/kaiser/cast/0a.json   (eine Karte messen, parallel startbar)
//   node scripts/empire-casting.mjs --pick output/kaiser/cast                                     (drei Kriege zusammenstellen)
// Gesucht: Krieg 2 endet genau umgekehrt wie Krieg 1. Dann haben alle vier Reiche drei Kronen und der letzte Krieg entscheidet.
import vm from 'node:vm'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; }, NAMES = ['AZUR', 'EMBER', 'JADE', 'SOLAR'];
function score(r) {
  let s = 0; const first = r.map === 0 ? [40, 80] : [55, 125], near = (v, a, b, k) => { s -= k * Math.max(0, a - v, v - b); }; near(r.time, ...(r.map === 2 ? [215, 285] : [165, 240]), 0.12); near(r.falls[0], ...first, 0.14); // Krieg 1: Das erste Reich fällt früh, damit in den ersten zwei Minuten etwas entschieden wird.
  near(r.falls[1] - r.falls[0], 25, 90, 0.05); near(r.falls[2] - r.falls[1], 30, 85, 0.08);
  s += Math.min(6, r.leads) * 0.5 + Math.min(4, r.duelLeads) * 1.4 + (r.low <= 12 ? 3 : r.low <= 18 ? 1.5 : 0) + Math.min(6, r.strikes) * 0.4 - Math.max(0, r.lull - 22) * 0.15; return s;
}
if (arg('pick')) {
  const all = [[], [], []]; for (const f of readdirSync(arg('pick'))) if (f.endsWith('.json')) for (const r of JSON.parse(readFileSync(`${arg('pick')}/${f}`, 'utf8'))) all[r.map].push({ ...r, s: score(r) });
  for (const l of all) l.sort((a, b) => b.s - a.s); const pairs = []; for (const a of all[0].slice(0, 90)) for (const b of all[1]) if (b.order.join() === [...a.order].reverse().join()) pairs.push({ a, b, s: a.s + b.s }); pairs.sort((x, y) => y.s - x.s);
  const show = (r) => `${String(r.seed).padStart(4)} ${r.s.toFixed(1).padStart(5)} ${r.time.toFixed(0)} s Fälle ${r.falls.map((x) => x.toFixed(0)).join('/')} ${r.order.map((i) => NAMES[i]).join(' > ')} Führung ${r.leads}/${r.duelLeads} Tief ${r.low} Schläge ${r.strikes} Flaute ${r.lull.toFixed(0)}`;
  console.log('Läufe', all.map((l) => l.length).join(' / '), 'Paare', pairs.length); for (const p of pairs.slice(0, 8)) { console.log(p.s.toFixed(1), '\n  1', show(p.a), '\n  2', show(p.b)); } console.log('Krieg 3:'); for (const r of all[2].slice(0, 16)) console.log('  ', show(r));
} else {
  const env = vm.createContext({ console }); env.window = env; for (const f of ['core', 'canvas-scene', 'scenarios/territory/simulation', 'scenarios/territory/episode', 'scenarios/empire/war', 'scenarios/empire/episode']) vm.runInContext(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'), env, { filename: f });
  const E = env.EBS.Empire, map = +arg('map', 0), out = [];
  for (let seed = +arg('from', 1); seed <= +arg('to', 30); seed++) {
    const w = E.newWar(map, seed), low = [99, 99, 99, 99]; let last = -1, leads = 0, duelLeads = 0, strikes = 0, busy = 0, lull = 0; Object.defineProperty(w, 'emit', { value: (t) => { if (['trample', 'ice_break', 'burn', 'hq', 'outpost'].includes(t)) { strikes += t !== 'outpost' ? 0.2 : 0; lull = Math.max(lull, w.time - busy); busy = w.time; } } });
    while (w.phase === 'running' && w.time < 420) { w.step(0.1); if (w.ticks % 10 === 0) { const n = w.counts(), l = w.leader(); w.factions.forEach((f) => { if (f.alive && w.time > 20) low[f.id] = Math.min(low[f.id], n[f.id]); }); if (l !== last) { leads++; if (w.falls.length === 2) duelLeads++; last = l; } } }
    if (w.phase === 'finished') out.push({ map, seed, time: w.time, falls: w.falls.map((f) => f.time), order: E.orderOf(w), leads, duelLeads, low: low[w.winner], strikes, lull });
  }
  writeFileSync(arg('out'), JSON.stringify(out)); console.log(map, out.length, 'Läufe fertig');
}
