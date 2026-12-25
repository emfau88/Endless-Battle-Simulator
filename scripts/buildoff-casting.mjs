#!/usr/bin/env node
// Beach vs Desert · Läufe suchen. Rechnet nur, rendert nichts.
//   node scripts/buildoff-casting.mjs --from 1 --to 60 [--out datei.json] [--log]
import { readFileSync, writeFileSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] ?? true : d; };
globalThis.window = globalThis; for (const f of ['core', 'scenarios/buildoff/race']) (0, eval)(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'));
const B = globalThis.EBS.BuildOff, out = [], log = process.argv.includes('--log');
for (let seed = +arg('from', 1); seed <= +arg('to', 20); seed++) {
  const r = new B.Race(seed); let gap = 0, bad = null, seen = 0, since = 0, dry = 0; const curve = [];
  while (r.phase === 'build' && r.t < 900) { r.step(1 / 60); if (r.leads !== seen) { dry = Math.max(dry, r.t - since); since = r.t; seen = r.leads; } const s = Math.round(r.t * 60); if (s % 600 === 0) curve.push(r.teams.map((q) => q.count)); if (s % 120 === 0) { gap = Math.max(gap, Math.abs(r.teams[0].count - r.teams[1].count)); if (!bad) { const e = r.check(); if (e.length) bad = `${r.t.toFixed(1)} s ${e[0]}`; } } }
  const l = r.teams[1 - Math.max(0, r.winner)], c = l.captain, top = (B.N - 1) * B.H, left = c.mode === 'climb' ? top - c.y : 99;
  out.push({ seed, time: r.t, winner: r.winner, leads: r.leads, dry, gap, left, rest: B.TOTAL - l.count, lost: r.teams.map((q) => q.lost), layers: r.teams.map((q) => q.layerAt), cannon: r.cannonFor, bad, log: r.log.map((e) => [Math.round(e.t), e.kind]), curve });
  const o = out.at(-1); console.log(`${String(seed).padStart(4)} ${o.time.toFixed(0)} s ${B.TEAMS[Math.max(0, o.winner)].name.padEnd(6)} Führung ${o.leads} ohne Wechsel ${o.dry.toFixed(0)} s Abstand ${gap} Rest ${o.rest} Höhe fehlt ${o.left.toFixed(1)} verloren ${o.lost.join('/')} Kanone ${o.cannon}${bad ? ' FEHLER ' + bad : ''}`);
  if (log) { console.log('  Lagen', o.layers.map((l) => l.map((v) => Math.round(v)).join(' ')).join(' | ')); console.log('  ', o.log.map((e) => e.join(' ')).join(', ')); console.log('  ', curve.map((c) => c.join('/')).join(' ')); }
}
if (arg('out')) writeFileSync(arg('out'), JSON.stringify(out));
