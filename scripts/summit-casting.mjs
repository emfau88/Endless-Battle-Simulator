#!/usr/bin/env node
// 8 Animals, 1 Mountain · Läufe suchen und Fairness messen. Rechnet nur die Regeln, rendert nichts.
//   node scripts/summit-casting.mjs --from 1 --to 60 [--out datei.json] [--log] [--tune '{"pace":3.4}']
import { readFileSync, writeFileSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] ?? true : d; };
globalThis.window = globalThis; for (const f of ['core', 'scenarios/summit/route', 'scenarios/summit/race']) (0, eval)(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'));
const M = globalThis.EBS.Summit, out = [], log = process.argv.includes('--log'), wins = Array(8).fill(0), places = Array(8).fill(0); Object.assign(M.TUNE, JSON.parse(arg('tune', '{}'))); JSON.parse(arg('base', '[]')).forEach((v, i) => (M.BASE[i] = v));
for (let seed = +arg('from', 1); seed <= +arg('to', 20); seed++) {
  const r = new M.Race(seed), n = r.a.map((a) => a.name), gap = r.order.length > 1 ? r.a[r.order[1]].done - r.wonAt : 99, third = r.order.length > 2 ? r.a[r.order[2]].done - r.wonAt : 99, led = new Set(r.leadLog.map((q) => q.id)), dry = Math.max(...r.log.slice(1).map((e, i) => e.t0 - r.log[i].t0 - r.log[i].len)); void n; let bad = null, spread = 0, k = 0; for (let t = 5; t < r.wonAt; t += 5) { const y = r.all(t); spread += Math.max(...y.map((p) => p.y)) - Math.min(...y.map((p) => p.y)); k++; const e = r.check(t); if (e.length && !bad) bad = `${t} s ${e[0]}`; }
  wins[r.winner]++; r.order.forEach((id, i) => (places[id] += i + 1)); r.a.forEach((a) => { if (!r.order.includes(a.id)) places[a.id] += 8; }); const late = r.leadLog.filter((q) => q.t > r.wonAt - 60).length;
  const o = { seed, time: r.wonAt, winner: r.winner, name: M.ANIMALS[r.winner].name, gap, third, leads: r.leads, led: led.size, late, falls: r.falls, dry, spread: spread / k, arrived: r.order.length, bad, order: r.order, log: r.log.map((e) => [Math.round(e.t0), e.kind]) }; out.push(o);
  if (!process.argv.includes('--still')) console.log(`${String(seed).padStart(4)} ${o.time.toFixed(0)} s ${o.name.padEnd(8)} Abstand ${gap.toFixed(2)}/${third.toFixed(2)} Führung ${o.leads} (${led.size} Tiere, letzte Minute ${late}) Stürze ${o.falls} trocken ${dry.toFixed(0)} s Streuung ${o.spread.toFixed(1)} am Ziel ${o.arrived}${bad ? ' FEHLER ' + bad : ''}`); if (log) console.log('    ', o.log.map((e) => e.join(' ')).join(', '));
}
console.log('Siege', wins.map((w, i) => `${M.ANIMALS[i].name} ${w}`).join(' · ')); console.log('mittlerer Platz', places.map((w, i) => `${M.ANIMALS[i].name} ${(w / out.length).toFixed(2)}`).join(' · ')); if (arg('out')) writeFileSync(arg('out'), JSON.stringify(out));
