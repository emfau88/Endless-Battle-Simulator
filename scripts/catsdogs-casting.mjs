#!/usr/bin/env node
// CATS VS DOGS · Läufe messen und suchen (R56, C1 und C5). Rechnet nur, rendert nichts.
//   node scripts/catsdogs-casting.mjs --from 1 --to 50              messen (Siege, Länge, Wechsel, Stufen, Pausen)
//   node scripts/catsdogs-casting.mjs --from 1 --to 250 --best 10   dazu die besten Läufe
//   node scripts/catsdogs-casting.mjs --seed 7                      Ablauf eines Laufs
import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; }, NAME = ['CATS', 'DOGS'];
globalThis.window = globalThis;                                   // gleicher Kontext: Math ist dort viel schneller als in einem eigenen vm-Kontext
for (const f of ['core', 'scenarios/knockout/detmath', 'scenarios/toomany/solver', 'scenarios/catsdogs/game']) vm.runInThisContext(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'), { filename: f });
const X = globalThis.EBS.CatsDogs; Object.assign(X.C, JSON.parse(arg('set', '{}')));               // --set '{"BOMB":8}': Startwerte nur für diese Messung
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, HOOK = 4.2;
function run(seed) {
  const log = [], g = new X.Game({ seed }); let seen = 0, ground = 0, n = 0, res = 0, peak = 0; const big = [0], hp = [];
  while (g.phase !== 'done' && g.t < 900) {
    g.stepOnce(); if (g.step % 60 === 0) { ground += g.F.length; res += g.sides[0].res.length + g.sides[1].res.length; n++; peak = Math.max(peak, g.F.length); if (g.step % 1800 === 0) hp.push(g.sides.map((S) => Math.round(S.hp)).join('/')); const e = g.errors(); if (e.length) throw new Error(`Seed ${seed}: ${e[0]}`); }
    for (const q of g.notes) if (q.t === g.t && q.k !== 'atk' && q.k !== 'burp') { log.push({ ...q }); if (q.t > seen) big.push(q.t); } seen = g.t;
  }
  let gap = 0, gapAt = 0; for (let i = 1; i < big.length; i++) if (big[i] - big[i - 1] > gap) { gap = big[i] - big[i - 1]; gapAt = big[i - 1]; } const lv = log.filter((q) => q.k === 'evo'), end = g.over ? g.over.t : g.t;
  return { seed, win: g.winner, end, leads: g.leads, gap, gapAt, lv, log, hp, left: g.winner >= 0 ? Math.round(g.sides[g.winner].hp) : 0, duel: g.duel, last: g.last, ground: ground / n, res: res / n, peak, hits: g.sides.map((S) => [...S.hits]), hurt: g.sides.map((S) => ({ ...S.hurt })), stages: g.sides.map((S) => S.lv) };
}
if (!isMainThread) { parentPort.postMessage(workerData.map(run)); }
else if (arg('seed')) { const r = run(+arg('seed')); for (const q of r.log) console.log(mmss(q.t + HOOK), q.k, q.s === undefined ? '' : NAME[q.s], q.lv || q.w || ''); console.log('Leben alle 30 s', r.hp.join('  ')); console.log(JSON.stringify({ ...r, log: undefined, lv: undefined, hp: undefined })); }
else {
  const t0 = process.hrtime.bigint(), all0 = []; for (let s = +arg('from', 1); s <= +arg('to', 50); s++) all0.push(s); const J = Math.min(+arg('jobs', 5), all0.length);
  const R = (await Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: all0.filter((_, i) => i % J === j), argv: process.argv.slice(2) }); w.once('message', ok); w.once('error', no); })))).flat().sort((a, b) => a.seed - b.seed); const avg = (f) => R.reduce((a, r) => a + f(r), 0) / R.length, sum = (f) => R.reduce((a, r) => a + f(r), 0);
  const ends = R.map((r) => r.end + HOOK).sort((a, b) => a - b), first = (lv, k) => avg((r) => { const l = r.lv.filter((q) => q.lv === lv).map((q) => q.t); return l[k] ?? r.end; });
  console.log(`${R.length} Läufe, ${(Number(process.hrtime.bigint() - t0) / 1e9 / R.length).toFixed(2)} s je Lauf`); console.log(`Siege Katzen ${sum((r) => (r.win === 0 ? 1 : 0))}, Hunde ${sum((r) => (r.win === 1 ? 1 : 0))}`); console.log(`Fall der Festung: ${mmss(ends[0])} bis ${mmss(ends.at(-1))}, Mitte ${mmss(ends[ends.length >> 1])}, Viertel ${mmss(ends[ends.length >> 2])} / ${mmss(ends[(ends.length * 3) >> 2])}`);
  console.log(`Führungswechsel ${avg((r) => r.leads).toFixed(1)}, unter 3: ${sum((r) => (r.leads < 3 ? 1 : 0))}; größte Pause ${avg((r) => r.gap).toFixed(0)} s, über 45 s: ${sum((r) => (r.gap > 45 ? 1 : 0))}; Rest des Siegers ${avg((r) => r.left).toFixed(0)}`);
  for (const l of [2, 3, 4, 5, 6]) console.log(`Stufe ${l}: erste ${mmss(first(l, 0) + HOOK)}, zweite ${mmss(first(l, 1) + HOOK)}`);
  console.log(`Kämpfer am Boden ${avg((r) => r.ground).toFixed(1)} (höchstens ${Math.max(...R.map((r) => r.peak))}), Wartende ${avg((r) => r.res).toFixed(1)}; Duell in ${sum((r) => (r.duel ? 1 : 0))}, letzte Chance in ${sum((r) => (r.last ? 1 : 0))}`);
  const bins = {}; for (const r of R) if (r.gap > 45) { const k = mmss(Math.floor((r.gapAt + HOOK) / 30) * 30); bins[k] = (bins[k] || 0) + 1; } console.log('Größte Pause über 45 s beginnt bei', Object.entries(bins).sort().map(([k, v]) => `${k} (${v})`).join(', '));
  const tot = X.SLOTS.map((_, i) => sum((r) => r.hits[0][i] + r.hits[1][i])), all = tot.reduce((a, b) => a + b, 0); console.log('Fächer', X.SLOTS.map((s, i) => `${s} ${(100 * tot[i] / all).toFixed(0)} %`).join(', '), `(${(all / R.length / 2).toFixed(0)} Murmeln je Seite)`); console.log('Schaden je Seite', Object.keys(R[0].hurt[0]).map((k) => `${k} ${avg((r) => (r.hurt[0][k] + r.hurt[1][k]) / 2).toFixed(0)}`).join(', '));
  if (arg('best')) {
    const near = (v, a, b, k) => k * Math.max(0, a - v, v - b), score = (r) => 20 + Math.min(8, r.leads) * 1.2 - near(r.end + HOOK, 480, 515, 0.25) - near(r.gap, 0, 40, 0.3) - near(r.left, 40, 190, 0.03) + (r.duel ? 4 : -8) + (r.last ? 4 : -8) + (r.last && r.last.s === r.win ? 5 : 0) + (r.duel && r.last && r.last.t > r.duel.t ? 2 : 0) + (r.stages[0] + r.stages[1] === 12 ? 2 : -4);
    for (const r of R.map((q) => ({ ...q, sc: score(q) })).sort((a, b) => b.sc - a.sc).slice(0, +arg('best'))) console.log(`Seed ${r.seed}: ${r.sc.toFixed(1)}  ${NAME[r.win]} ${mmss(r.end + HOOK)}  Wechsel ${r.leads}  Pause ${r.gap.toFixed(0)} s  Rest ${r.left}  Duell ${r.duel ? mmss(r.duel.t + HOOK) + ' ' + NAME[r.duel.win] : '–'}  letzte Chance ${r.last ? mmss(r.last.t + HOOK) + ' ' + NAME[r.last.s] : '–'}`);
  }
}
