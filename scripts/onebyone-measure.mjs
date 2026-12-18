#!/usr/bin/env node
// Langvideo ONE BY ONE (R51, Paket O4): Messung und Seed-Wahl, nur Simulation (Querformat 1920 × 1080).
//   node scripts/onebyone-measure.mjs --from 1 --runs 50 [--workers 4] [--out output/langvideo-onebyone/messung.json]
//   node scripts/onebyone-measure.mjs --summary output/langvideo-onebyone/messung.json [weitere.json]   (Auswertung)
// Je Lauf: Länge bis zum Ende, je Raum Dauer, Zahl der Ausgeschiedenen, Anstöße und Hänger, Gründe des Aus, Abstand im
// Finale, Siegerin und wann die Favoritin (am längsten vorn) ausschied, Anteil der Zeit mit der Führenden im Bild.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { cpus } from 'node:os';
import { loadKnockout, makeSim } from './knockout-lab.mjs';

function runOne(EBS, seed, level = 'onebyone') {
  const sim = makeSim(EBS, { seed, aspect: '16:9', params: { mode: 'level', levelId: level, slowmo: 'off' } });
  const rooms = [], nudgeSum = () => sim.runners.reduce((s, u) => s + u.nudges, 0);
  let sec = sim.secNo, id = sim.sec.id, t0 = sim.t, n0 = 0, outs0 = 0, stuck0 = 0, lead = new Map();
  const outRoom = new Map();
  const close = () => {
    const outs = sim.outList.length - outs0;
    for (const rid of sim.outList.slice(outs0)) outRoom.set(rid, rooms.length + 1);
    rooms.push({ id, dur: +(sim.t - t0).toFixed(2), outs, nudges: nudgeSum() - n0, stuck: sim.stats.stuck - stuck0, timeUp: sim.stats.timeUp,
      how: sim.outList.slice(outs0).map((rid) => sim.roster[rid].how) });
    t0 = sim.t; n0 = nudgeSum(); outs0 = sim.outList.length; stuck0 = sim.stats.stuck;
  };
  while (sim.phase !== 'end' && sim.t < 900) {
    sim.stepOnce();
    if (sim.phase === 'race' && sim.leader >= 0) lead.set(sim.leader, (lead.get(sim.leader) || 0) + 1);
    if (sim.secNo !== sec) { close(); sec = sim.secNo; id = sim.sec.id; }
  }
  close();
  const fav = [...lead.entries()].sort((a, b) => b[1] - a[1])[0];
  const favRid = fav ? fav[0] : -1, favM = favRid >= 0 ? sim.roster[favRid] : null;
  const kinds = new Set(rooms.flatMap((r) => r.how).filter(Boolean));
  return {
    seed, len: +sim.t.toFixed(1), end: sim.phase === 'end', winner: sim.winner >= 0 ? sim.roster[sim.winner].name : '',
    finalGap: +sim.finalGap.toFixed(3), nudges: nudgeSum(), stuck: sim.stats.stuck, timeUp: sim.stats.timeUp,
    roomsOk: rooms.slice(0, -1).every((r) => r.outs === 1), kinds: [...kinds],
    fav: favM ? favM.name : '', favOutRoom: favM && !favM.alive ? outRoom.get(favRid) : (favM && sim.winner === favRid ? 'WIN' : 'FINAL'),
    leaderIn: +(sim.camStats.leaderIn / Math.max(1, sim.camStats.frames)).toFixed(3), rooms,
  };
}

if (!isMainThread) {
  const EBS = loadKnockout();
  if (workerData.rooms) EBS.KnockoutOneByOne.build(workerData.level, workerData.rooms.split(','));
  for (const seed of workerData.seeds) parentPort.postMessage(runOne(EBS, seed, workerData.level));
} else if (process.argv.includes('--summary')) {
  // Auswertung einer oder mehrerer Messdateien: Kennzahlen je Raum und Seeds, die alle Ziele aus Paket O4 erfüllen
  const { readFileSync } = await import('node:fs');
  const files = process.argv.slice(process.argv.indexOf('--summary') + 1), R = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')));
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
  const ids = R[0].rooms.map((r) => r.id);
  console.log(`${R.length} Läufe; Länge Median ${med(R.map((r) => r.len))} s (${Math.min(...R.map((r) => r.len))} bis ${Math.max(...R.map((r) => r.len))})`);
  console.log(`ohne Anstoß ${R.filter((r) => r.nudges === 0).length}, je Raum genau eine ${R.filter((r) => r.roomsOk).length}, ohne Hänger ${R.filter((r) => !r.stuck && !r.timeUp).length}, Abstand im Finale < 0,5 s ${R.filter((r) => r.finalGap >= 0 && r.finalGap < 0.5).length}`);
  ids.forEach((id, i) => {
    const xs = R.map((r) => r.rooms[i]).filter(Boolean);
    console.log(`${String(i + 1).padStart(2)} ${id.padEnd(13)} Dauer ${med(xs.map((x) => x.dur)).toFixed(1)} s | Anstöße ${xs.reduce((s, x) => s + x.nudges, 0)} | Hänger ${xs.reduce((s, x) => s + x.stuck, 0)} | nicht genau eine ${xs.filter((x) => id !== 'final' && x.outs !== 1).length}`);
  });
  // Ziele O4: ganzes Video 4:15 bis 5:00 (255 bis 300 s), kein Anstoß, je Raum eine, mindestens sechs Arten auszuscheiden,
  // Favoritin scheidet spät aus (ab Raum 15) oder ist im Finale ohne zu gewinnen, Finale unter 0,5 s
  const ok = R.filter((r) => r.len >= 255 && r.len <= 300 && r.nudges === 0 && !r.stuck && !r.timeUp && r.roomsOk && r.kinds.length >= 6
    && (r.favOutRoom === 'FINAL' || (typeof r.favOutRoom === 'number' && r.favOutRoom >= 15)) && r.finalGap >= 0 && r.finalGap < 0.5);
  console.log(`alle Ziele: ${ok.length}`);
  for (const r of ok) console.log(`  Seed ${r.seed}: ${r.len} s, ${r.winner}, Abstand ${r.finalGap} s, Arten ${r.kinds.length}, Favoritin ${r.fav} raus ${r.favOutRoom}, Führende im Bild ${r.leaderIn}`);
} else {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const from = Number(arg('from', 1)), runs = Number(arg('runs', 50)), nw = Math.max(1, Number(arg('workers', Math.min(4, cpus().length - 2))));
  const out = arg('out', 'output/langvideo-onebyone/messung.json'), rooms = arg('rooms', ''), level = rooms ? 'obo-test' : arg('level', 'onebyone');
  const seeds = Array.from({ length: runs }, (_, i) => from + i), parts = Array.from({ length: nw }, (_, k) => seeds.filter((_, i) => i % nw === k));
  const res = [];
  await Promise.all(parts.map((list) => new Promise((ok, bad) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { seeds: list, level, rooms } });
    w.on('message', (r) => { res.push(r); console.log(`seed ${r.seed}: ${r.len} s, ${r.winner}, Abstand ${r.finalGap}, Anstöße ${r.nudges}, Hänger ${r.stuck}, je Raum eine ${r.roomsOk}, Arten ${r.kinds.length}, Favoritin ${r.fav} raus ${r.favOutRoom}`); });
    w.on('error', bad); w.on('exit', ok);
  })));
  res.sort((a, b) => a.seed - b.seed);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(`geschrieben: ${out} (${res.length} Läufe)`);
}
