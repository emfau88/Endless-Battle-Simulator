#!/usr/bin/env node
// Marble Knockout · Aktionswerte der Gesamtlevel (R44): nur Simulation in Node, kein Bild.
//   node scripts/knockout-action.mjs --level tower|gauntlet|trap|trapkamin|avalanche|toytower|toyavalanche [--seeds 1-8] [--script 3,0,7] [--intro off]
//
// Je Lauf und als Median über die Läufe:
//   im Spiel        Murmeln, die noch nicht ausgeschieden sind (Durchschnitt über das Rennen bis zum Sieg)
//   bewegt im Bild  davon im Bildausschnitt der Kamera, schneller als 120 E/s und nicht im Becken
//   ruhig           Summe der halben Sekunden im Rennen mit weniger als zwei bewegten Murmeln im Bild
//   Anstöße         Läufe, in denen eine Murmel angestoßen werden musste (Hänger)
// Je Abschnitt zusätzlich (Murmel-Liga, Designbuch 9.1): Stürze nach Familie „fall“ (liga.js, nicht nur FELL),
// nur mitfahren (längste Zeit auf einem bewegten Körper, ohne dass etwas passiert) und Platzwechsel unter denen, die
// noch unterwegs sind.
// Gezählt wird nur in der Phase „race“ bis zum Sieg; Platzhalter-Abschnitte (in Arbeit) zählen nicht mit.
// Für THE TOWER und THE GAUNTLET (Seeds 1 bis 8, ohne Drehbuch) gibt das Skript die Ausgangswerte des Plans wieder:
// docs/MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md, Abschnitt 1.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadKnockout, makeSim, measureAction } from './knockout-lab.mjs';

const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const LEVEL = { tower: ['9:16', 'standard'], trap: ['9:16', 'rush'], trapkamin: ['9:16', 'kamin'], gauntlet: ['16:9', 'standard'], avalanche: ['16:9', 'rush'], toytower: ['9:16', 'kids'], toyavalanche: ['16:9', 'kids'] };
const id = arg('level', 'tower');
const [from, to = from] = String(arg('seeds', '1-8')).split('-').map(Number);
const script = arg('script') ? arg('script').split(',').map(Number) : null;

const EBS = loadKnockout();
// Murmel-Liga (L1): Neben den festen Namen geht jedes angemeldete Level (--level clocktower); das Format bestimmt das Bild
const REG = EBS.KnockoutLevels.LEVELS[id];
if (!LEVEL[id] && !REG) { console.error(`Unbekanntes Level ${id}; erlaubt: ${Object.keys(LEVEL).join(', ')} und jedes angemeldete`); process.exit(1); }
const [aspect, level] = LEVEL[id] || [REG.format === 'short' ? '9:16' : '16:9', 'standard'];
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '–');

// Lange Messungen in Teilen (R4: 100 ganze Läufe THE AVALANCHE): --json schreibt die Läufe in eine Datei, --merge
// liest mehrere solche Dateien und gibt nur die Zusammenfassung aus
//   node scripts/knockout-action.mjs --level avalanche --seeds 1-25 --json output/knockout-lab/a.json
//   node scripts/knockout-action.mjs --level avalanche --merge output/knockout-lab/a.json,output/knockout-lab/b.json
const line = (r) => `  seed ${String(r.seed).padStart(3)} | Video ${f1(r.len)} s | im Spiel ${f1(r.live)} | bewegt im Bild ${f1(r.mIn)} | ruhig ${f1(r.quiet)} s | `
  + `Anstöße ${r.nudges} fest ${r.stuck} Zeit ${r.timeUp} | Stürze ${r.falls} | 1–2 ${r.gap >= 0 ? r.gap.toFixed(2) : '–'} s | ok ${r.ok}`;
const rows = [];
if (arg('merge')) {
  for (const f of arg('merge').split(',')) rows.push(...JSON.parse(readFileSync(f, 'utf8')));
  rows.sort((a, b) => a.seed - b.seed).forEach((r) => console.log(line(r)));
} else {
  for (let seed = from; seed <= to; seed++) {
    const params = { mode: 'level', level, slowmo: 'on', intro: arg('intro', 'on'), cam: 'ride' };
    if (!LEVEL[id]) params.levelId = id;
    if (script) params.script = script;
    const r = measureAction(EBS, makeSim(EBS, { seed, aspect, params, tempo: Number(arg('tempo', 1)) }));   // --tempo 0.9: wie im Export
    rows.push({ seed, ...r });
    console.log(line(rows[rows.length - 1]));
  }
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(rows));
}
const real = rows[0].secs.filter((s) => !s.placeholder);
console.log(`\n${id} (${level}, ${aspect}), Seeds ${rows[0].seed}–${rows[rows.length - 1].seed} (${rows.length} Läufe)${script ? `, Drehbuch ${script.join(',')}` : ''}${Number(arg('tempo', 1)) !== 1 ? `, Tempo ${arg('tempo')} (Zeiten in Videozeit)` : ''}`);
console.log(`  Median: Video ${f1(med(rows.map((r) => r.len)))} s · im Spiel ${f1(med(rows.map((r) => r.live)))} · bewegt im Bild ${f1(med(rows.map((r) => r.mIn)))}`
  + ` · ruhig ${f1(med(rows.map((r) => r.quiet)))} s · Läufe mit Anstoß ${rows.filter((r) => r.nudges).length}/${rows.length}`);
console.log('  Abschnitt              | Dauer (Median) | längster Lauf | bewegt im Bild | Stürze (Median) | nur mitfahren (Median / max) | Platzwechsel (Median)');
real.forEach((s, i) => {
  const d = rows.map((r) => r.secs[i].dur), rd = rows.map((r) => r.secs[i].ride);
  console.log(`  ${`${i + 1} ${s.title}`.padEnd(22)} | ${f1(med(d)).padStart(12)} s | ${f1(Math.max(...d)).padStart(11)} s | ${f1(med(rows.map((r) => r.secs[i].mIn))).padStart(14)} | ${f1(med(rows.map((r) => r.secs[i].falls))).padStart(15)}`
    + ` | ${`${f1(med(rd))} / ${f1(Math.max(...rd.filter(Number.isFinite), 0))} s`.padStart(28)} | ${f1(med(rows.map((r) => r.secs[i].swaps))).padStart(5)}`);
});
const longest = med(rows.map((r) => Math.max(...r.secs.filter((s) => !s.placeholder).map((s) => s.dur))));
console.log(`  Längster Abschnitt je Lauf (Median): ${f1(longest)} s`);
