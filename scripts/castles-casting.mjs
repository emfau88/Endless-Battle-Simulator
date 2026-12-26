#!/usr/bin/env node
// Cats vs Dogs: Whose Castle Survives? · Läufe suchen. Rechnet nur die Regeln (ohne Trümmer), rendert nichts.
//   node scripts/castles-casting.mjs --from 1 --to 60 [--out datei.json] [--log]
import { readFileSync, writeFileSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] ?? true : d; };
globalThis.window = globalThis; for (const f of ['core', 'scenarios/castles/war']) (0, eval)(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'));
const C = globalThis.EBS.Castles; Object.assign(C.TUNE, JSON.parse(arg('tune', '{}'))); const out = [], log = process.argv.includes('--log');
for (let seed = +arg('from', 1); seed <= +arg('to', 20); seed++) {
  const w = new C.War(seed), curve = [], rows = []; let bad = null, seen = 0, since = 0, dry = 0, first = 0, level = [0, 0], topples = [0, 0], small = 0; w.emit = (type, d) => { if (type === 'topple') topples[d.team]++; };
  while (w.phase !== 'won' && w.t < 700) {
    w.step(1 / 60); if (w.leads !== seen) { dry = Math.max(dry, w.t - since); since = w.t; seen = w.leads; } const s = Math.round(w.t * 60); if (s % 900 === 0) curve.push(w.teams.map((q) => w.share(q)).join('/')); if (s % 60 === 0) { const g = w.teams.map((q) => q.count); if (Math.abs(g[0] - g[1]) < 12) small++; if (!first && Math.min(...g) < C.TOTAL * 0.9) first = w.t; }
    if (s % 300 === 0 && !bad) { const e = w.check(); if (e.length) bad = `${w.t.toFixed(1)} s ${e[0]}`; } if (w.phase === 'siege') level = w.teams.map((q) => q.flag.level);
  }
  const o = { seed, time: w.t, winner: w.winner, leads: w.leads, dry, close: small, end: w.teams.map((q) => w.share(q)), level, siege: w.t - (w.siegeAt || w.t), low: w.teams.map((q) => q.low), topples, lost: w.teams.map((q) => q.lost), fixed: w.teams.map((q) => q.fixed), gary: w.gary.hits, bad, curve, log: w.log.map((e) => [Math.round(e.t), e.kind]) }; out.push(o);
  console.log(`${String(seed).padStart(4)} ${o.time.toFixed(0)} s ${o.winner < 0 ? '----' : C.TEAMS[o.winner].name} Führung ${o.leads} trocken ${dry.toFixed(0)} s Belagerung ${o.siege.toFixed(0)} s Fahnen ${level.join('/')} Ende ${o.end.join('/')} tief ${o.low.join('/')} Türme ${topples.join('/')} verloren ${o.lost.join('/')} repariert ${o.fixed.join('/')} Gary ${o.gary}${bad ? ' FEHLER ' + bad : ''}`); void rows; if (log) console.log('   ', curve.join(' '));
}
if (arg('out')) writeFileSync(arg('out'), JSON.stringify(out));
