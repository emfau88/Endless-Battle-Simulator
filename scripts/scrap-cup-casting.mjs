#!/usr/bin/env node
// Casting für den Scrap-Pokal: ganzer Pokal je Seed, reine Simulation ohne Bild und Ton, gerechnet in Chromium wie der
// Export. Gesucht ist ein Pokal, der bis zum Schluss offen bleibt:
//   1. ein Sieger, keine Runde ohne Sieger
//   2. vor Runde 12 ist der zweite Finalplatz noch offen (der Dritte liegt höchstens einen Punkt dahinter)
//   3. jeder der vier Roboter gewinnt mindestens eine Arena-Runde
//   4. das Finale geht über drei Runden, und der Sieger hat am Ende höchstens 35 % Leben
//   5. jede Runde dauert 11–50 s, das Video 9:00–10:30 Minuten
//   6. kein Hänger ab 2 s (alle stehen, niemand schießt)
//   node scripts/scrap-cup-casting.mjs --from 1 --to 250 --top 12
//   node scripts/scrap-cup-casting.mjs --story 111,136   Drehbuch einzelner Seeds, Runde für Runde
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launchBrowser, openExportPage } from '../lib/browser.mjs';

export const PARAMS = { episodeMode: 'cup', endPauseSec: 4 };

// Läuft im Browser: ein Pokal je Seed, Kennzahlen aus Rundenprotokoll und Rundenzustand.
export function castCups(EBS, seeds, params) {
  const world = { w: 1920, h: 1080 };
  return seeds.map(seed => {
    const sim = EBS.Scrap.createEpisode({ seed, params, world, view: { camera: false }, timeScale: 1 });
    let shots = 0, still = 0, hang = 0, round = null;
    while (sim.phase !== 'ended' && sim.step < 20 * 60 * 60) {
      sim.stepOnce();
      if (sim.phase !== 'running') continue;
      if (sim.roundSim !== round) { round = sim.roundSim; shots = 0; still = 0; }
      const living = round.robots.filter(r => r.alive), fired = round.stats.shots !== shots; shots = round.stats.shots;
      still = !fired && living.length > 1 && living.every(r => !r.caged && Math.hypot(r.vx, r.vy) < 8) ? still + 1 : 0;
      hang = Math.max(hang, still / 60);
    }
    const row = { seed, rounds: sim.cupLog.map(l => ({ ...l })), wins: [...sim.wins], finalists: sim.cup.finalists, finalWins: [...sim.cup.finalWins], champion: sim.cup.champion,
      length: sim.step / 60, hang, ended: sim.phase === 'ended', ok: sim.checkInvariants().ok, chapters: sim.chapters() };
    sim.destroy(); return row;
  });
}

export function judgeCup(r) {
  const arena = r.rounds.filter(x => x.kind === 'arena'), finals = r.rounds.filter(x => x.kind === 'final'), last = r.rounds.at(-1);
  const before = arena[10]?.points || [9, 0, 0, 0], order = [...before].sort((a, b) => b - a);
  r.open = order[1] - order[2]; r.changes = 0; let leader = null;
  for (const x of arena) { const best = Math.max(...x.points), top = x.points.map((p, id) => p === best ? id : -1).filter(id => id >= 0); if (top.length === 1 && top[0] !== leader) { if (leader !== null) r.changes++; leader = top[0]; } }
  const sec = x => x.end - x.start;
  r.checks = [r.champion !== null && r.rounds.every(x => x.winner !== null), r.open <= 1, r.wins.every(w => w >= 1), finals.length === 3 && last.hp <= .35,
    r.rounds.every(x => sec(x) >= 11 && sec(x) <= 50) && r.length >= 540 && r.length <= 630, r.hang < 2];
  r.complete = r.checks.every(Boolean) && r.ok && r.ended;
  // Je höher, desto besser erzählt: Aufholjagd des Siegers, knappes Ende, Wechsel an der Spitze, Abwechslung
  const late = arena[7]?.points || [0, 0, 0, 0], behind = Math.max(...late) - (late[r.champion] ?? 0), streak = r.rounds.some((x, i) => i > 1 && x.winner === r.rounds[i - 1].winner && x.winner === r.rounds[i - 2].winner);
  r.playoff = r.rounds.some(x => x.kind === 'playoff'); r.comeback = finals.length === 3 && finals[0].winner !== r.champion;
  r.score = behind * 1.2 + r.changes * .7 + (r.comeback ? 1.5 : 0) + (r.playoff ? 1 : 0) + (arena[11]?.winner === r.champion ? 1.5 : 0) + (.35 - last.hp) * 5 - (streak ? 1.5 : 0) - Math.max(0, Math.max(...r.wins) - 4) + (r.open === 0 ? .5 : 0);
  return r;
}

async function main() {
  const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] ? Number(process.argv[i + 1]) : fallback; };
  const from = arg('from', 1), to = arg('to', 250), top = arg('top', 12), at = process.argv.indexOf('--story'), story = at > 0 ? process.argv[at + 1].split(',').map(Number) : null,
    seeds = story || Array.from({ length: to - from + 1 }, (_, i) => from + i), rows = [], N = ['BLAZE', 'ZIGGY', 'NUGGET', 'PICKLE'];
  const browser = await launchBrowser({ gpu: false });
  try {
    const { page, errors } = await openExportPage(browser, { scenario: 'scrap', seed: 1, video: { aspect: '16:9', resolution: 720 } });
    await page.addScriptTag({ content: `window.castCups = ${castCups.toString()};` });
    for (let i = 0; i < seeds.length; i += 2) { rows.push(...await page.evaluate(([list, params]) => window.castCups(window.EBS, list, params), [seeds.slice(i, i + 2), PARAMS])); if (errors.length) throw errors[0]; }
  } finally { await browser.close(); }
  rows.forEach(judgeCup);
  if (story) {
    for (const r of rows) {
      console.log(`\nSeed ${r.seed} · ${r.length.toFixed(2)} s · Sieger ${N[r.champion]} · erfüllt ${r.checks.map(Number).join('')} · größter Hänger ${r.hang.toFixed(1)} s`);
      for (const x of r.rounds) console.log(`${String(x.round).padStart(2)} ${x.kind.padEnd(8)}${x.arena.padEnd(11)}${x.rush ? 'RUSH' : '    '} ${x.start.toFixed(1)}–${x.end.toFixed(1)} (${(x.end - x.start).toFixed(1)}) ${N[x.winner].padEnd(7)}${(x.hp * 100).toFixed(0).padStart(3)} % · K.o. ${x.ko.map(id => N[id][0]).join('')} · ${x.points.join('/')}`);
      console.log(r.chapters.map(c => `${Math.floor(c.timeSec / 60)}:${String(Math.floor(c.timeSec % 60)).padStart(2, '0')} ${c.title}`).join(' | '));
    }
    return;
  }
  const median = list => [...list].sort((a, b) => a - b)[list.length >> 1], champions = [0, 0, 0, 0], wins = [0, 0, 0, 0];
  for (const r of rows) { if (r.champion !== null) champions[r.champion]++; r.wins.forEach((w, i) => { wins[i] += w; }); }
  console.log(`${rows.length} Pokale · Länge Median ${median(rows.map(r => r.length)).toFixed(0)} s · Pokalsiege ${champions.join('/')} · Rundensiege ${wins.join('/')} · Stechen ${rows.filter(r => r.playoff).length} · größter Hänger ${Math.max(...rows.map(r => r.hang)).toFixed(1)} s`);
  console.log('Bedingungen 1–6 erfüllt:', [0, 1, 2, 3, 4, 5].map(i => rows.filter(r => r.checks[i]).length).join('/'), '· vollständig', rows.filter(r => r.complete).length);
  for (const r of rows.filter(x => x.complete).sort((a, b) => b.score - a.score).slice(0, top))
    console.log(`Seed ${r.seed} · ${r.score.toFixed(1)} · ${r.length.toFixed(1)} s · Punkte ${r.wins.join('/')} · Wechsel ${r.changes}${r.playoff ? ' · Stechen' : ''}${r.comeback ? ' · Aufholjagd' : ''} · Sieger ${N[r.champion]} mit ${(r.rounds.at(-1).hp * 100).toFixed(0)} % · ${r.rounds.map(x => (x.kind === 'arena' ? '' : x.kind[0].toUpperCase()) + N[x.winner][0]).join(' ')}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
