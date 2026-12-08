#!/usr/bin/env node
// Marble Knockout · Vielfalts-Prüfung (Murmel-Liga T8, Bauplan Abschnitt 2). Reine Simulation ohne Bild und Ton.
// Prüft die Pflichten eines Levels auf zwei Wegen:
//   1. aus den Etiketten der Etappen (tags in der Level-Datei): was die Strecke enthält
//   2. aus den Meldungen vieler Läufe: was in einem Rennen wirklich vorkommt
//   node scripts/knockout-variety.mjs --level clocktower [--seeds 1-100] [--history output/folgen.json] [--json datei]
// --history: Liste der letzten Folgen, je Folge { parts: [...] } (kommt mit der Folgen-Datei, Paket B18). Ohne sie
// gilt jedes Teil aus premiere als neu.
import { readFile, writeFile } from 'node:fs/promises';
import { loadKnockout, makeSim } from './knockout-lab.mjs';

const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const levelId = arg('level', 'clocktower'), [from, to = from] = String(arg('seeds', '1-100')).split('-').map(Number);
const med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);

// Meldung → Etikett
const LUCK = { SHORTCUT: 'shortcut', 'BOUNCED BACK': 'bounce', 'IS BACK': 'secondchance' };
const BAD = { STICKY: 'sticky' };
const CAN = new Set([...Object.values(LUCK), ...Object.values(BAD)]);   // Etiketten, die eine Meldung haben
const EVENT = { hurry: 'hurry', double: 'mysterybox', safe: 'mysterybox', frenzy: 'mysterybox', confetti: 'mysterybox' };

const probe = makeSim(loadKnockout(), { seed: from, aspect: '9:16', params: { mode: 'level', levelId, intro: 'off' } });
const level = probe.level, long = level.format === 'long', aspect = long ? '16:9' : '9:16';
const NEED = long ? { out: 6, luck: 5, bad: 5, event: 2, premiere: 3, fired: 20 } : { out: 3, luck: 2, bad: 2, event: 1, premiere: 1, fired: 6 };
const secs = level.sections.filter((s) => !s.placeholder), tagOf = (s) => s.tags || { out: [], luck: [], bad: [], gag: [], event: '' };
const uni = (k) => [...new Set(secs.flatMap((s) => tagOf(s)[k] || []))];

// ---------------------------------------------------------------- Läufe
const perRun = [], seen = {}, count = (k) => { seen[k] = (seen[k] || 0) + 1; };
for (let seed = from; seed <= to; seed++) {
  const sim = makeSim(loadKnockout(), { seed, aspect, params: { mode: 'level', levelId, intro: 'off' }, tempo: Number(arg('tempo', 1)) });   // --tempo wie im Export
  while (sim.phase !== 'end' && sim.t < 600) sim.stepOnce();
  const kinds = new Set(), marks = new Set(); let fired = 0;
  for (const n of sim.notes) {
    if (n.kind === 'out') { kinds.add(n.how); marks.add(`out:${n.how}`); if (n.how !== 'late' && n.how !== 'last') fired++; }
    else if (n.kind === 'luck') { marks.add(`luck:${LUCK[n.what] || n.what}`); fired++; }
    else if (n.kind === 'bad') { marks.add(`bad:${BAD[n.what] || n.what}`); fired++; }
    else if (n.kind === 'event' && EVENT[n.id]) marks.add(`event:${EVENT[n.id]}`);
  }
  for (const m of marks) count(m);
  perRun.push({ seed, kinds: kinds.size, fired, winner: !!sim.snapshot().winner });
  if ((seed - from + 1) % 10 === 0) process.stderr.write(`  ${seed - from + 1} Läufe\n`);
}
const N = perRun.length, share = (k) => `${seen[k] || 0}/${N}`;

// ---------------------------------------------------------------- Pflichten
let history = null;
if (arg('history')) history = JSON.parse(await readFile(arg('history'), 'utf8'));
const old = new Set((history || []).slice(-6).flatMap((f) => f.parts || [])), fresh = (level.premiere || []).filter((p) => !old.has(p));
const kindsMed = med(perRun.map((r) => r.kinds)), kindsMin = Math.min(...perRun.map((r) => r.kinds)), kindsOk = perRun.filter((r) => r.kinds >= NEED.out).length;
const firedMed = med(perRun.map((r) => r.fired));
const empty = secs.filter((s) => { const t = tagOf(s); return !(t.luck.length || t.bad.length || t.out.some((o) => o !== 'late' && o !== 'last')); });
const noGag = secs.filter((s) => !(tagOf(s).gag || []).length);
const events = secs.map((s) => tagOf(s).event).filter(Boolean);
const rows = [
  ['Arten auszuscheiden, die im Rennen vorkommen', `Median ${kindsMed}, kleinster Wert ${kindsMin}, ${kindsOk}/${N} Läufe mit ${NEED.out}`, `mindestens ${NEED.out}`, kindsMed >= NEED.out],
  ['Arten auszuscheiden auf der Strecke (Etiketten)', uni('out').join(', '), `mindestens ${NEED.out}`, uni('out').length >= NEED.out],
  ['Glücks-Stellen', uni('luck').join(', ') || '–', `mindestens ${NEED.luck}`, uni('luck').length >= NEED.luck],
  ['Pech-Stellen (ohne Aus)', uni('bad').join(', ') || '–', `mindestens ${NEED.bad}`, uni('bad').length >= NEED.bad],
  ['Gag in jeder Etappe', noGag.length ? `fehlt in: ${noGag.map((s) => s.title).join(', ')}` : 'ja', 'jede', !noGag.length],
  ['Streckenereignis mit Ansage', events.join(', ') || '–', `mindestens ${NEED.event}`, events.length >= NEED.event],
  ['Premiere', fresh.join(', ') || '–', `mindestens ${NEED.premiere}${history ? '' : ' (ohne Folgen-Datei: alles neu)'}`, fresh.length >= NEED.premiere],
  ['Etappe ohne Glück, Pech oder Gefahr', empty.length ? empty.map((s) => s.title).join(', ') : 'keine', 'keine', !empty.length],
  ['Ausgelöste Ereignisse je Rennen (Median)', String(firedMed), `mindestens ${NEED.fired}`, firedMed >= NEED.fired],
];
console.log(`\n${level.title} (${long ? 'Langvideo' : 'Short'}), Seeds ${from}–${to} (${N} Läufe)`);
for (const [what, is, need, ok] of rows) console.log(`  ${ok ? 'ok    ' : 'FEHLT '} ${what.padEnd(48)} | ${String(is).padEnd(52)} | Pflicht: ${need}`);
console.log('\n  In wie vielen Läufen kommt ein Etikett wirklich vor?');
for (const k of ['out', 'luck', 'bad']) for (const t of uni(k)) console.log(`    ${k.padEnd(5)} ${t.padEnd(14)} ${k === 'out' || CAN.has(t) ? share(`${k}:${t}`) : 'ohne Meldung (nicht zählbar)'}`);
for (const e of [...new Set(events)]) console.log(`    event ${e.padEnd(14)} ${share(`event:${e}`)}`);
const bad = perRun.filter((r) => !r.winner);
if (bad.length) console.log(`  Läufe ohne Siegerin: ${bad.map((r) => r.seed).join(', ')}`);
const allOk = rows.every((r) => r[3]) && !bad.length;
console.log(allOk ? '\nAlle Pflichten erfüllt.' : '\nNicht alle Pflichten erfüllt.');
if (arg('json')) await writeFile(arg('json'), JSON.stringify({ level: levelId, seeds: [from, to], rows: rows.map(([what, is, need, ok]) => ({ what, is, need, ok })), seen, perRun }, null, 1));
process.exitCode = allOk ? 0 : 1;
