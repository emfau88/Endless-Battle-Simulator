#!/usr/bin/env node
// Marble Knockout · Casting (R43/M7, M8). Reine Simulation ohne Bild und Ton.
//
// Short (M7): ganzes Rennen je Seed. Ein Seed ist vollständig, wenn
//   1. das Video höchstens 40 s lang ist         2. das Finale knapp ist (Platz 1 und 2 unter 0,8 s, Zeitlupe)
//   3. die Führung im Finale mindestens einmal wechselt
//   4. auf der Gefahrenbahn mindestens eine Murmel abstürzt (nur Fassungen mit Gefahrenbahn)
//   5. Fassung B: GOLD erreicht das Finale       6. keine Murmel sitzt fest und keine braucht einen Anstoß
// Reihenfolge: kurz und knapp zuerst (0,1 s Abstand im Finale wiegen wie 1 s Videolänge).
//   node scripts/knockout-casting.mjs --short A [--from 1 --to 200 --top 12 --list --best 24]
//
// Langvideo (M8): Drehbuch Bahn für Bahn für die Geschichte aus dem Plan (Abschnitt 4), je Grund-Seed:
//   node scripts/knockout-casting.mjs --long [--from 1 --to 3 --tries 30]
//
// Gesamtlevel (R43 Teil 2): ganzes Level je Seed, Prüfpunkte unten bei castLevelMain:
//   node scripts/knockout-casting.mjs --level tower [--from 1 --to 200]
//   node scripts/knockout-casting.mjs --level gauntlet [--from 1 --to 20 --photo 0.3]
// Sprint-Türme der neuen Vorlage (Fahrplan Shorts P0.6, Level mit show): zusätzlich drei Arten auszuscheiden im Lauf,
// ein sichtbares Glück und das erste Ereignis in den ersten 6 s; Länge bis 42 s. --tempo 0.9 wie im Export (Zeiten in
// Videozeit), --maxlen 40 eigene Grenze für die Länge:
//   node scripts/knockout-casting.mjs --level sp-probe --tempo 0.9 [--from 1 --to 200 --list]
//
// Gesamtlevel-Drehbuch (G6): THE GAUNTLET Abschnitt für Abschnitt mit Sichern und Laden, je Grund-Seed; seit R44 R4
// auch THE AVALANCHE (--level avalanche):
//   node scripts/knockout-casting.mjs --story [--level avalanche] [--from 1 --to 3 --tries 16 --photo 0.15 --escapes 3]
// --keep N: die ersten N Abschnitte wie im vorhandenen Drehbuch des Grund-Seeds (AVALANCHE_CAST bzw. GAUNTLET_CAST),
// gesucht wird erst ab Abschnitt N + 1 (nach einem Umbau weiter hinten, R4: Drehbühne mit Einstieg durch die Lücken)
//
// Zwei Rennen (G9): jede Paarung (Rennen 1, Rennen 2) aus GAUNTLET_CAST (mit --level avalanche aus AVALANCHE_CAST) mit
// Gesamtwertung; gut ist eine Paarung, in der das Fotofinish von Rennen 2 die Gesamtwertung entscheidet. Gegenprobe der
// ersten Paarung aus SERIES_CAST (bzw. AVALANCHE_SERIES_CAST) am Stück:
//   node scripts/knockout-casting.mjs --series [--level avalanche]
// Zwei Rennen auf einem angemeldeten Level (R50, --levelId): erst einzelne Rennen messen (mit Einstiegsflug wie im Video;
// Rennen 2 fliegt immer), dann daraus alle Paarungen nur zusammenzählen und die gewählte am Stück nachrechnen:
//   node scripts/knockout-casting.mjs --series --levelId avalanche-winter --measure --from 1 --to 13 --json output/x/a.json
//   node scripts/knockout-casting.mjs --series --levelId avalanche-winter --runs output/x/a.json,output/x/b.json [--avoid COCOA,GHOST] [--verify 7,12]
import { loadKnockout, loadKnockoutScenario, makeSim, measureAction } from './knockout-lab.mjs';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const from = Number(arg('from', 1)), to = Number(arg('to', argv.includes('--long') || argv.includes('--story') ? 3 : 200)), top = Number(arg('top', 12));

const EBS = loadKnockout(), P = EBS.KnockoutSim.KnockoutSimulation.prototype;
// Anstöße und Festsitzen mitzählen (die Simulation selbst bleibt unverändert)
let nudges = 0, nudgeAt = {};
const oN = P.nudge, oS = P.stuckOut;
P.nudge = function (u) { nudges++; nudgeAt[this.stageNo] = (nudgeAt[this.stageNo] || 0) + 1; return oN.call(this, u); };
P.stuckOut = function (u) { nudges += 10; return oS.call(this, u); };

// ===================================================================== Short (M7)
function castShortMain() {
  const short = arg('short', 'A'), MAX_LEN = 40, GAP = 0.8, rows = [];
  for (let seed = from; seed <= to; seed++) {
    nudges = 0;
    const sim = makeSim(EBS, { seed, aspect: '9:16', params: { short } });
    const hazard = sim.list.some((s) => s.hazard);
    let falls = 0, goldFinal = false, t1 = -1, t2 = -1, leads = 0, lastLead = -1, cand = -1, held = 0, sample = 0, seen = -1;
    while (sim.phase !== 'end' && sim.t < 120) {
      sim.stepOnce();
      if (sim.stageNo !== seen) {
        seen = sim.stageNo;
        if (sim.final) goldFinal = sim.runners.some((u) => sim.roster[u.rid].name === 'GOLD');
      }
      if (sim.phase === 'result' && sim.spec.hazard && !falls) falls = sim.runners.filter((u) => u.fell).length;
      if (!sim.final || sim.phase !== 'race') continue;
      const rt = sim.world.t - sim.raceStart;
      if (t1 < 0 && sim.placeCount >= 1) t1 = rt;
      if (t2 < 0 && sim.placeCount >= 2) t2 = rt;
      // Führung alle 0,25 s ab 1,5 s Rennzeit ansehen (das Gedränge am Start zählt nicht). Ein Wechsel zählt erst,
      // wenn die neue Spitze eine Sekunde lang vorn bleibt (in den Ringen springt die Rangfolge sonst hin und her).
      if (rt >= 1.5 && sim.placeCount === 0 && ++sample % 15 === 0) {
        if (sim.leader === cand) held++; else { cand = sim.leader; held = 1; }
        if (held === 4 && cand !== lastLead) { if (lastLead >= 0) leads++; lastLead = cand; }
      }
    }
    const len = sim.phase === 'end' ? sim.t : Infinity, gap = t1 >= 0 && t2 >= 0 ? t2 - t1 : Infinity;
    const win = sim.runners.find((u) => u.place === 1);
    const checks = [len <= MAX_LEN, gap < GAP || sim.slow.finalDone, leads >= 1, !hazard || falls >= 1, short !== 'B' || goldFinal, nudges === 0];
    rows.push({ seed, len, gap, leads, falls, goldFinal, slow: sim.slow.finalDone, nudges, winner: win ? sim.roster[win.rid].name : '-', checks, complete: checks.every(Boolean),
      ok: sim.checkInvariants().ok });
  }

  const good = rows.filter((r) => r.complete), pct = (n) => `${n} von ${rows.length} (${Math.round(n / rows.length * 100)} %)`;
  console.log(`Short ${short}, Seeds ${from}–${to}: vollständig bei ${pct(good.length)}.`);
  [`Länge bis ${MAX_LEN} s`, `Finale knapp (< ${GAP} s oder Zeitlupe)`, 'Führungswechsel im Finale', 'Sturz auf der Gefahrenbahn', 'GOLD im Finale (nur B)', 'ohne Anstoß und Festsitzen']
    .forEach((l, i) => console.log(`  ${l.padEnd(36)} ${pct(rows.filter((r) => r.checks[i]).length)}`));
  const lens = rows.map((r) => r.len).filter(Number.isFinite).sort((a, b) => a - b);
  console.log(`  Länge Median ${lens[lens.length >> 1]?.toFixed(1)} s (kürzeste ${lens[0]?.toFixed(1)} s) · Invarianten verletzt: ${rows.filter((r) => !r.ok).length}`);
  // Beste zuerst: kurz und knapp (0,1 s Abstand im Finale wiegen wie 1 s Videolänge)
  const score = (r) => r.len + 10 * Math.min(r.gap, 2);
  good.sort((a, b) => score(a) - score(b));
  // --list: die besten N vollständigen Seeds aufsteigend (für SHORT_CAST in src/scenarios/knockout.js)
  const best = Number(arg('best', 24));
  if (argv.includes('--list')) console.log(`\nBeste ${best} Seeds (für SHORT_CAST.${short} in src/scenarios/knockout.js):\n` + JSON.stringify(good.slice(0, best).map((r) => r.seed).sort((a, b) => a - b)));
  const f = (v) => (Number.isFinite(v) ? v.toFixed(2).padStart(5) : '  –  ');
  console.log('\n Seed | Länge | Abstand 1–2 | Wechsel | Stürze | Sieger');
  for (const r of good.slice(0, top)) console.log(`${String(r.seed).padStart(5)} | ${r.len.toFixed(1).padStart(5)} | ${f(r.gap)} s${r.slow ? ' Z' : '  '}  | ${String(r.leads).padStart(7)} | ${String(r.falls).padStart(6)} | ${r.winner}`);
}

// ===================================================================== Langvideo: Drehbuch Bahn für Bahn (M8)
// Geschichte: Eine Außenseiterin entkommt dreimal knapp und erreicht das Finale (Podest), der frühe Spitzenreiter
// stürzt auf Bahn 7 am Hammer, das Finale entscheidet ein Fotofinish. Je Bahn werden Kandidaten-Seeds der Reihe nach
// probiert; das Rennen davor steht durch das Drehbuch fest (gleiche Seeds, gleiche Bits). Pflicht auf jeder Bahn:
// niemand sitzt fest, kein Zeitlimit, höchstens ein Stoß.
//   Außenseiterin: die erste knapp Gerettete auf Bahn 1 bis 3 (als Letzte durch, weniger als 2,5 Murmelbreiten vor
//                  der Ausgeschiedenen); danach muss sie noch zweimal so knapp entkommen
//   Spitzenreiter: eine der drei besten Platzsummen auf Bahn 1 bis 3 (ohne die Außenseiterin), stürzt auf Bahn 7
//   Fotofinish:    Platz 1 und 2 im Finale weniger als 0,3 s auseinander. Knapper wird es kaum: In 80 Finals lag
//                  der kleinste Abstand bei 0,23 s, weil das Drehkreuz vor dem Ziel das Feld auseinanderzieht.
const ESCAPE_D = 2.5, PHOTO = 0.3, HAZARD = [3, 6];

/** Rennen mit dem Drehbuch bis zum Beginn von Bahn i (Vorlage für alle Kandidaten dieser Bahn). */
function stageStart(base, script, i) {
  const sim = makeSim(EBS, { seed: base, params: { script } });
  while (sim.stageNo < i && sim.phase !== 'end') sim.stepOnce();
  return sim;
}
/** Neues Rennen mit Kandidaten-Seed, das genau dort weitermacht, wo die Vorlage Bahn i betreten hat. Zwischen den
 *  Bahnen trägt das Rennen nur Aufstellung, Ausgeschiedene, Zeit und Zeitlupen-Zähler; die Bahn wird neu gebaut.
 *  Die Gegenprobe am Ende rechnet das ganze Rennen am Stück und prüft die Geschichte noch einmal. */
function fork(tpl, base, script, i) {
  const sim = makeSim(EBS, { seed: base, params: { script } }), copy = (v) => JSON.parse(JSON.stringify(v));
  sim.roster = copy(tpl.roster); sim.lineup = tpl.lineup.slice(); sim.outList = tpl.outList.slice(); sim.notes = copy(tpl.notes);
  sim.slow = copy(tpl.slow); sim.t = tpl.t; sim.step = tpl.step; sim.safeNext = tpl.safe; sim.chapterLog = copy(tpl.chapterLog.slice(0, -1));
  sim.enterStage(i); sim.phase = tpl.phase; sim.phaseT = tpl.phaseT;
  return sim;
}
/** Kennzahlen von Bahn i für einen Kandidaten (tpl: Rennen am Beginn von Bahn i, oder null für Bahn 1). */
function runStage(base, script, i, tpl) {
  nudgeAt = {};
  const sim = tpl ? fork(tpl, base, script, i) : makeSim(EBS, { seed: base, params: { script } }), d = 2 * sim.r;
  let gapD = Infinity, lastSurv = -1;
  while (sim.phase !== 'end' && sim.t < 900) {
    sim.stepOnce();
    if (sim.stageNo < i) continue;
    if (sim.stageNo > i) return null;
    // Knapp entkommen: Abstand in Murmelbreiten zwischen der letzten Überlebenden und der Ausgeschiedenen im Moment
    // des Aus durch die Klappe
    if (sim.phase === 'race' && gapD === Infinity) {
      const hatched = sim.runners.filter((u) => u.out && !u.fell);
      if (hatched.length) {
        const fin = sim.runners.filter((u) => u.finished && !u.out && u.place < 500).sort((a, b) => b.place - a.place)[0];
        if (fin) { lastSurv = fin.rid; gapD = (fin.prog - Math.max(...hatched.map((u) => u.prog))) / d; }
      }
    }
    if (sim.phase === 'result' || sim.phase === 'podium') {
      const fin = sim.runners.filter((u) => !u.out).sort((a, b) => a.place - b.place);
      return {
        order: fin.map((u) => u.rid), out: sim.runners.filter((u) => u.out).map((u) => ({ rid: u.rid, how: sim.roster[u.rid].how })),
        stuck: sim.stats.stuck, timeUp: sim.stats.timeUp, nudges: nudgeAt[i] || 0, safe: sim.safe,
        lastSurv, gapD, photo: sim.final && fin.length > 1 ? fin[1].finishT - fin[0].finishT : Infinity,
      };
    }
  }
  return null;
}

// Rückschau: Wer am Hammer stürzt und wie knapp das Finale wird, hängt vor allem an der Aufstellung, also an der
// Zielreihenfolge der Bahn davor. Scheitert Bahn 7 oder das Finale, probiert die Suche darum auf Bahn 6 bzw. Bahn 9
// weitere gültige Varianten (BRANCH). Höchstens BUDGET Probeläufe je Grund-Seed.
const BRANCH = { 5: 6, 8: 10 }, BUDGET = 2500;

function castLong(base, K) {
  const name = (rid) => EBS.KnockoutSim.LONG_FIELD[rid];
  let tried = 0, deepest = 0;
  /** Gültige Kandidaten für Bahn i im Zustand st, beste zuerst. */
  function candidates(st, i) {
    // Sturz am Hammer und Fotofinish sind selten: dort viermal so viele Versuche
    const tpl = i ? stageStart(base, st.script, i) : null, tries = i === 6 || i === 9 ? 4 * K : K, list = [];
    const want = st.escapes < 3 && i < 9 && !HAZARD.includes(i) ? 12 : 2, many = (BRANCH[i] || 1) > 1;
    for (let k = 0; k < tries && tried < BUDGET; k++) {
      const cand = EBS.util.hashSeed(base, 'cast', i, k) >>> 0, rec = runStage(base, [...st.script, cand], i, tpl);
      tried++;
      if (!rec || rec.stuck || rec.timeUp || rec.nudges > 1) continue;
      if (st.U >= 0 && !rec.order.includes(st.U)) continue;                               // Außenseiterin überlebt
      if (i >= 3 && i <= 5 && !st.L.some((rid) => rec.order.includes(rid))) continue;      // ein Spitzenreiter bleibt
      const fallen = i === 6 ? st.L.filter((rid) => rec.out.some((o) => o.rid === rid && o.how === 'fell')) : [];
      if (i === 6 && !fallen.length) continue;                                            // Bahn 7: Sturz am Hammer
      if (i === 9 && !(rec.photo < PHOTO)) continue;                                      // Fotofinish
      // Knappe Rettung der Außenseiterin; die erste auf Bahn 1 bis 3 bestimmt, wer sie ist
      const esc = rec.gapD < ESCAPE_D && (st.U < 0 ? i <= 2 : rec.lastSurv === st.U);
      let s = (rec.nudges ? 0 : 2) + (esc && st.escapes < 3 ? 10 : 0);
      if (i === 9) s += 5 * (PHOTO - rec.photo) / PHOTO;
      list.push({ cand, rec, s, esc, fallen });
      if (!many && s >= want) break;
    }
    return list.sort((a, b) => b.s - a.s);
  }
  /** Zustand nach Bahn i mit Kandidat c (neue Kopie; der alte bleibt für die Rückschau). */
  function apply(st, i, c) {
    const n = { ...st, script: [...st.script, c.cand], sum: { ...st.sum }, expectOut: { ...st.expectOut }, log: [...st.log] }, r = c.rec;
    if (n.U < 0 && c.esc) n.U = r.lastSurv;
    if (c.esc) n.escapes++;
    r.out.forEach((o) => { n.expectOut[o.rid] = i; });
    if (i <= 2) r.order.forEach((rid, p) => { n.sum[rid] = (n.sum[rid] || 0) + p + 1; });
    // Frühe Spitzenreiter: die drei besten Platzsummen auf Bahn 1 bis 3 (ohne die Außenseiterin)
    if (i === 2) n.L = r.order.filter((rid) => rid !== n.U).sort((a, b) => n.sum[a] - n.sum[b] || a - b).slice(0, 3);
    if (i === 6) n.leader = c.fallen.slice().sort((a, b) => n.sum[a] - n.sum[b] || a - b)[0];
    n.log.push(`Bahn ${String(i + 1).padStart(2)}: Seed ${c.cand}${c.esc ? ` · ${name(n.U)} entkommt (${r.gapD.toFixed(1)} Breiten)` : ''}`
      + `${r.out.length ? ' · raus ' + r.out.map((o) => `${name(o.rid)} (${o.how})`).join(', ') : ''}${r.safe ? ' · sichere Bahn' : ''}`
      + `${i === 2 ? ` · frühe Spitze ${n.L.map(name).join(', ')}` : ''}${i === 6 ? ` · ${name(n.leader)} stürzt am Hammer` : ''}`
      + `${i === 9 ? ` · Fotofinish ${r.photo.toFixed(3)} s, Sieger ${name(r.order[0])}` : ''}${r.nudges ? ' · 1 Stoß' : ''}`);
    return n;
  }
  function dfs(st, i) {
    if (i === 10) return st.escapes >= 3 ? st : null;
    if (i === 3 && st.U < 0) return null;
    deepest = Math.max(deepest, i);
    for (const c of candidates(st, i).slice(0, BRANCH[i] || 1)) {
      const r = dfs(apply(st, i, c), i + 1);
      if (r || tried >= BUDGET) return r;
    }
    return null;
  }
  const done = dfs({ script: [], U: -1, L: [], leader: -1, escapes: 0, sum: {}, expectOut: {}, log: [] }, 0);
  if (!done) return { ok: false, failedAt: deepest + 1, tried, log: [] };
  return { ok: true, script: done.script, underdog: name(done.U), leader: name(done.leader), escapes: done.escapes, log: done.log, tried, expectOut: done.expectOut };
}

/** Gegenprobe: ganzes Rennen am Stück mit Drehbuch; dieselben Ausgeschiedenen je Bahn und die Geschichte. */
function verifyLong(base, r) {
  nudges = 0;
  const sim = makeSim(EBS, { seed: base, params: { script: r.script } }), errors = [];
  let stuck = 0;
  while (sim.phase !== 'end' && sim.t < 900) {
    sim.stepOnce();
    if (sim.phase === 'result' && sim.phaseT < sim.dt * 1.5) stuck += sim.stats.stuck + sim.stats.timeUp;
  }
  sim.roster.forEach((m) => { if ((r.expectOut[m.id] ?? -1) !== m.outStage) errors.push(`${m.name}: raus auf Bahn ${m.outStage + 1} statt ${(r.expectOut[m.id] ?? -1) + 1}`); });
  const id = (n) => sim.roster.findIndex((m) => m.name === n), L = sim.roster[id(r.leader)];
  const fin = sim.runners.filter((u) => !u.out).sort((a, b) => a.place - b.place), photo = fin[1].finishT - fin[0].finishT;
  if (!sim.podium || !sim.podium.includes(id(r.underdog))) errors.push('Außenseiterin nicht auf dem Podest');
  if (L.outStage !== 6 || L.how !== 'fell') errors.push('Spitzenreiter stürzt nicht auf Bahn 7');
  if (!(photo < PHOTO)) errors.push(`kein Fotofinish (${photo.toFixed(3)} s)`);
  if (stuck) errors.push(`${stuck} festgefahren oder Zeitlimit`);
  return { errors, len: sim.t, nudges, photo, podium: (sim.podium || []).map((i) => sim.roster[i].name) };
}

function castLongMain() {
  const K = Number(arg('tries', 30));
  for (let base = from; base <= to; base++) {
    const r = castLong(base, K);
    console.log(`\nGrund-Seed ${base}: ${r.ok ? 'Geschichte vollständig' : r.failedAt ? `scheitert auf Bahn ${r.failedAt}` : `nur ${r.escapes} knappe Rettungen`} (${r.tried} Probeläufe)`);
    for (const l of r.log) console.log('  ' + l);
    if (r.ok) {
      const v = verifyLong(base, r);
      console.log(`  Gegenprobe am Stück: ${v.errors.length ? 'FEHLER ' + v.errors.join('; ') : 'Geschichte hält'} · Video ${v.len.toFixed(1)} s, Stöße ${v.nudges}, Fotofinish ${v.photo.toFixed(3)} s, Podest ${v.podium.join(', ')}`);
      if (!v.errors.length) console.log(`  { seed: ${base}, script: ${JSON.stringify(r.script)}, underdog: '${r.underdog}', leader: '${r.leader}' },`);
    }
  }
}

// ===================================================================== Gesamtlevel (R43 Teil 2, G3 und G6)
// Ein Seed ist vollständig, wenn
//   1. das Video höchstens 40 s lang ist (Short)   2. eine Schleuse knapp schließt (unter CUT d) oder jemand stürzt
//   3. das Finale knapp ist (Platz 1 und 2 unter 0,8 s oder Zeitlupe)   4. die Führung im Finale wechselt
//   5. niemand einen Anstoß braucht oder festsitzt     6. mit --gold: GOLD erreicht das Finale
//   8. (seit R5 Teil 2) keine Ausgeschiedene kommt vor dem Sieg an die Ziellinie
//   node scripts/knockout-casting.mjs --level tower [--from 1 --to 200 --top 12 --cut 1.5 --gold --list --best 24]
// Langvideo (gauntlet): Länge bis 600 s, Finale knapp mit --photo (Standard 0,8 s). Ein Lauf rechnet rund eine Minute.
// Rush (R44, trap): Level-Schalter „rush“, Finale knapp unter 0,3 s (oder Zeitlupe), dazu 7. die Aktionswerte aus dem
// Rush-Plan, Abschnitt 2 (im Spiel, bewegt im Bild, ruhige Zeit, längster Abschnitt):
//   node scripts/knockout-casting.mjs --level trap [--from 1 --to 200 --list]
// THE AVALANCHE (R4): Werte aus dem Rush-Plan, Abschnitt 2 (längster Abschnitt 18 s wie beim längsten Lauf erlaubt)
// TRAP TOWER neu (R5 Teil 2, trapkamin): Schalter „kamin“, sonst dieselben Werte wie TRAP TOWER
//   node scripts/knockout-casting.mjs --level trapkamin [--from 1 --to 200 --list]
// TRAP TOWER neu seit R6 mit vier Abschnitten (THE WAVE und FLIPPERS statt SWEEPERS, eine Schleuse mehr): im Median
// 8,6 statt 9,5 Murmeln in Bewegung im Bild und 1,5 statt 1,0 s ruhig. Mit den Schwellen von TRAP TOWER bestanden nur 5
// von 50 Läufen (Casting: 1 von 100 Seeds vollständig), mit 8,5 und 2,5 s bestehen 36 von 50.
// TOY TOWER (R7, Kinder-Level, Schalter „kids“): im Median 12,7 Murmeln im Spiel (zwei Stürze ins Bällebad schon im
// zweiten Abschnitt), sonst dieselben Werte wie TRAP TOWER neu
//   node scripts/knockout-casting.mjs --level toytower [--from 1 --to 200 --list]
const RUSH_ACTION = { trap: { live: 13, mIn: 9, quiet: 2, sec: 13 }, trapkamin: { live: 13, mIn: 8.5, quiet: 2.5, sec: 13 }, avalanche: { live: 15, mIn: 8, quiet: 12, sec: 18 },
  toytower: { live: 12.5, mIn: 8.5, quiet: 2.5, sec: 13 },
  // CLOCK TOWER (Murmel-Liga): Schwellen nach der Messung über 100 Läufe, siehe docs/LIGA_CLOCK_TOWER_2026-12-04.md
  clocktower: { live: 11.5, mIn: 7.5, quiet: 3, sec: 13 } };
function castLevelMain() {
  const id = arg('level', 'tower'), spec = EBS.KnockoutLevels.LEVELS[id], aspect = spec.format === 'short' ? '9:16' : '16:9';
  const act0 = RUSH_ACTION[id], level = id === 'trapkamin' ? 'kamin' : id === 'toytower' || id === 'toyavalanche' ? 'kids' : act0 ? 'rush' : 'standard';
  const LIGA = !!spec.cast;   // Murmel-Liga (L1): angemeldete Strecken mit Kader laufen über levelId
  const NEW = !!spec.show, tempo = Number(arg('tempo', 1));   // neue Vorlage für Shorts; Tempo wie im Export
  const MAX_LEN = Number(arg('maxlen', spec.format === 'short' ? (NEW ? 90 : 40) : 600)), GAP = Number(arg('photo', act0 ? 0.3 : 0.8)), CUT = Number(arg('cut', 1.5)), gold = argv.includes('--gold'), rows = [];
  for (let seed = from; seed <= to; seed++) {
    const sim = makeSim(EBS, { seed, aspect, params: { mode: 'level', level, ...(LIGA ? { levelId: id } : {}) }, tempo });
    const last = sim.sections.length - 1, fl = sim.sections[last].fin, fs = fl && (fl.sense || fl);
    let leads = 0, lastLead = -1, cand = -1, held = 0, sample = 0, f0 = -1, ghost = false;
    // Geist (R5 Teil 2): Eine Ausgeschiedene rollt vor dem Sieg an der Ziellinie (weniger als eine Murmelbreite davon)
    // und sähe im Video aus wie die Siegerin
    const nearLine = (m) => {
      const dx = fs.bx - fs.ax, dy = fs.by - fs.ay, q = Math.max(0, Math.min(1, ((m.x - fs.ax) * dx + (m.y - fs.ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(m.x - fs.ax - q * dx, m.y - fs.ay - q * dy) < 2 * sim.r;
    };
    const act = measureAction(EBS, sim, () => {
      if (sim.secNo !== last || sim.winnerT >= 0) return;
      if (fs && !ghost) ghost = sim.runners.some((u) => u.out && !u.finished && !u.jailed && u.pm.active && nearLine(u.pm));
      if (f0 < 0) f0 = sim.t;
      // Führung alle 0,25 s ab 1,5 s im Finale; ein Wechsel zählt, wenn die neue Spitze 1 s vorn bleibt (wie M7)
      if (sim.t - f0 >= 1.5 && ++sample % 15 === 0) {
        if (sim.leader === cand) held++; else { cand = sim.leader; held = 1; }
        if (held === 4 && cand !== lastLead) { if (lastLead >= 0) leads++; lastLead = cand; }
      }
    });
    const len = sim.phase === 'end' ? sim.t / tempo : Infinity, gap = sim.finalGap >= 0 ? sim.finalGap / tempo : Infinity;
    // Neue Vorlage: was im Lauf wirklich vorkommt (aus den Meldungen)
    const outN = sim.notes.filter((n) => n.kind === 'out'), kinds = new Set(outN.map((n) => n.how)).size, lucks = sim.notes.filter((n) => n.kind === 'luck').length;
    const firstEv = Math.min(Infinity, ...sim.notes.filter((n) => n.kind === 'luck' || n.kind === 'bad' || (n.kind === 'out' && n.how !== 'late')).map((n) => n.t)) / tempo;
    const falls = sim.roster.filter((m) => m.how === 'fell').length, cut = Math.min(...sim.cuts.map((c) => c.gap), Infinity);
    const nudges = sim.runners.reduce((a, u) => a + u.nudges, 0) + 10 * (sim.stats.stuck + sim.stats.timeUp);
    const goldIn = sim.roster.some((m) => m.name === 'GOLD' && m.alive);
    const longest = Math.max(...act.secs.filter((s) => !s.placeholder).map((s) => s.dur));
    const action = !act0 || (act.live >= act0.live && act.mIn >= act0.mIn && act.quiet <= act0.quiet && longest <= act0.sec);
    const checks = [len <= MAX_LEN, cut < CUT || falls >= 1, gap < GAP || sim.slow.finalDone, leads >= 1, nudges === 0, !gold || goldIn, action, !ghost,
      !NEW || kinds >= 3, !NEW || lucks >= 1, !NEW || firstEv <= 6];
    rows.push({ seed, len, gap, cut, leads, falls, goldIn, kinds, lucks, firstEv, slow: sim.slow.finalDone, winner: sim.winner >= 0 ? sim.roster[sim.winner].name : '-', checks, complete: checks.every(Boolean), ok: sim.checkInvariants().ok });
  }
  const good = rows.filter((r) => r.complete), pct = (n) => `${n} von ${rows.length} (${Math.round(n / rows.length * 100)} %)`;
  console.log(`Gesamtlevel ${spec.title}, Seeds ${from}–${to}: vollständig bei ${pct(good.length)}.${tempo !== 1 ? ` Tempo ${tempo}, Zeiten in Videozeit.` : ''}`);
  [`Länge bis ${MAX_LEN} s`, `knapper Schnitt (< ${CUT} d) oder Sturz`, `Finale knapp (< ${GAP} s oder Zeitlupe)`, 'Führungswechsel im Finale', 'ohne Anstoß und Festsitzen', 'GOLD im Finale (nur --gold)', 'Aktionswerte (nur Rush)', 'keine Ausgeschiedene am Ziel vor dem Sieg',
    ...(NEW ? ['drei Arten auszuscheiden im Lauf', 'mindestens ein sichtbares Glück', 'erstes Ereignis in 6 s'] : [])]
    .forEach((l, i) => console.log(`  ${l.padEnd(36)} ${pct(rows.filter((r) => r.checks[i]).length)}`));
  const lens = rows.map((r) => r.len).filter(Number.isFinite).sort((a, b) => a - b);
  console.log(`  Länge Median ${lens[lens.length >> 1]?.toFixed(1)} s (kürzeste ${lens[0]?.toFixed(1)} s) · Invarianten verletzt: ${rows.filter((r) => !r.ok).length}`);
  const score = (r) => r.len + 10 * Math.min(r.gap, 2);
  good.sort((a, b) => score(a) - score(b));
  const best = Number(arg('best', 24));
  if (argv.includes('--list')) console.log(`\nBeste ${best} Seeds:\n` + JSON.stringify(good.slice(0, best).map((r) => r.seed).sort((a, b) => a - b)));
  const f = (v) => (Number.isFinite(v) ? v.toFixed(2).padStart(5) : '  –  ');
  console.log(`\n Seed | Länge | Abstand 1–2 | Schnitt | Wechsel | Stürze | GOLD | Sieger${NEW ? ' | Arten | Glück | erstes Ereignis' : ''}`);
  for (const r of good.slice(0, top)) console.log(`${String(r.seed).padStart(5)} | ${r.len.toFixed(1).padStart(5)} | ${f(r.gap)} s${r.slow ? ' Z' : '  '}  | ${f(r.cut)} d | ${String(r.leads).padStart(7)} | ${String(r.falls).padStart(6)} | ${r.goldIn ? ' ja ' : ' –  '} | ${r.winner}${NEW ? ` | ${r.kinds} | ${r.lucks} | ${r.firstEv.toFixed(1)} s` : ''}`);
}

// ===================================================================== Gesamtlevel-Drehbuch (G6)
// Geschichte wie in M8, auf THE GAUNTLET übertragen:
//   Außenseiterin: die erste knapp Gerettete in Abschnitt 1 bis 3 (als Letzte ins Becken, weniger als 2,5
//                  Murmelbreiten vor der Ersten draußen); danach entkommt sie noch zweimal so knapp und kämpft im
//                  Finale im Fotofinish um den Sieg (Platz 1 oder 2)
//   Spitzenreiter: eine der drei besten Platzsummen in Abschnitt 1 bis 3 (ohne die Außenseiterin), stürzt in der
//                  Hammergasse (Abschnitt 7); in THE AVALANCHE in einem der Gefahren-Abschnitte aus spec.story.fall
//                  (SWEEPERS oder SHIFTING FLOORS)
//   Fotofinish:    Platz 1 und 2 weniger als --photo Sekunden auseinander (Standard 0,15 s, Plan Abschnitt 8)
// Anders als in M8 rechnet ein Kandidat nur seinen Abschnitt: Der Zustand an der Freigabe (saveState) wird in eine
// neue Simulation mit dem Kandidaten-Seed für diesen Abschnitt geladen (loadState). Drehbuch-Wert 0 heißt Grund-Seed;
// Kandidat 0 kommt zuerst, so bleibt ein Abschnitt, der schon passt, wie ohne Drehbuch. Pflicht in jedem Abschnitt:
// kein Anstoß, niemand sitzt fest, kein Zeitlimit. Die Gegenprobe rechnet das ganze Rennen am Stück.
// Level fürs Drehbuch: gauntlet (Standard) oder avalanche (Rush); Verzweigungen je Level vor den letzten Abschnitten
// (THE AVALANCHE seit R6 mit zwölf Abschnitten: ROTATING MAZE und SPLIT sind 9 und 10, vorher 7 und 8)
const STORY_ID = arg('level', 'gauntlet'), STORY_LEVEL = STORY_ID === 'avalanche' ? 'rush' : 'standard';
const STORY = { escD: 2.5, branch: STORY_ID === 'avalanche' ? { 9: 6, 10: 10 } : { 5: 6, 8: 10 }, budget: Number(arg('budget', 900)), keep: Number(arg('keep', 0)) };

/** Abschnitt i rechnen: aus dem Zustand snap (null: von vorn) mit dem Drehbuch script bis zur nächsten Freigabe. */
function runSection(base, script, i, snap) {
  const sim = makeSim(EBS, { seed: base, aspect: '16:9', params: { mode: 'level', level: STORY_LEVEL, script } });
  if (snap) sim.loadState(snap);
  const nud = () => sim.runners.reduce((a, u) => a + u.nudges, 0), bad = () => sim.stats.stuck + sim.stats.timeUp;
  const n0 = nud(), b0 = bad(), c0 = sim.cuts.length;
  let lastIn = -1, order = null;
  while (sim.phase !== 'end' && sim.t < 600) {
    const closed = sim.closeT >= 0;
    sim.stepOnce();
    if (sim.secNo > i) break;
    if (!closed && sim.closeT >= 0) {
      // Schleuse zu: Reihenfolge im Becken und die Letzte drinnen
      const inside = sim.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place);
      order = inside.map((u) => u.rid); lastIn = inside.length ? inside[inside.length - 1].rid : -1;
    }
  }
  const last = sim.secNo === sim.sections.length - 1 && sim.phase === 'end';
  if (sim.secNo === i && !last) return null;
  const fins = last ? sim.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place).map((u) => u.rid) : [];
  return {
    order: last ? fins : order || [], alive: sim.runners.filter((u) => !u.out).map((u) => u.rid),
    out: sim.roster.filter((m) => m.outStage === i).map((m) => ({ rid: m.id, how: m.how })),
    nudges: nud() - n0, stuck: bad() - b0, lastIn, gapD: sim.cuts.length > c0 ? sim.cuts[sim.cuts.length - 1].gap : Infinity,
    photo: last && sim.finalGap >= 0 ? sim.finalGap : Infinity, snap: last ? null : sim.saveState(), t: sim.t,
  };
}

function castStory(base, K, PHOTO, ESC_N) {
  const spec = EBS.KnockoutLevels.LEVELS[STORY_ID], N = spec.sections.length, LAST = N - 1, name = (rid) => spec.field[rid];
  // Gefahren-Abschnitte für den Sturz aus der Level-Beschreibung (THE GAUNTLET ohne story: die Hammergasse)
  const FALL = (spec.story ? spec.story.fall : ['hammers']).map((id) => spec.sections.findIndex((s) => s.id === id)).sort((a, b) => a - b);
  const LASTFALL = FALL[FALL.length - 1];
  let tried = 0, deepest = 0;
  const K0 = STORY.keep ? loadKnockoutScenario().Knockout : null, fixed = K0 ? (STORY_ID === 'avalanche' ? K0.castAvalanche(base) : K0.castGauntlet(base)) : null;
  if (fixed && fixed.seed !== base) throw new Error(`--keep: kein Drehbuch für Grund-Seed ${base}`);
  function candidates(st, i) {
    const HAM = FALL.includes(i) && st.leader < 0;                                              // hier darf er stürzen
    const tries = HAM || i === LAST ? 4 * K : K, list = [];
    const want = HAM || (st.escapes < ESC_N && i < LAST) ? 12 : 2, many = (STORY.branch[i] || 1) > 1;
    for (let k = 0; k < tries && tried < STORY.budget; k++) {
      if (fixed && i < STORY.keep && k > 0) break;                                                // übernommen: nur dieser Wert
      const cand = fixed && i < STORY.keep ? fixed.script[i] || 0 : k === 0 ? 0 : EBS.util.hashSeed(base, 'cast', i, k) >>> 0, rec = runSection(base, [...st.script, cand], i, st.snap);
      tried++;
      if (!rec || rec.stuck || rec.nudges) continue;
      if (st.U >= 0 && !rec.alive.includes(st.U)) continue;                                     // Außenseiterin bleibt
      if (i >= 3 && st.leader < 0 && i < LASTFALL && !st.L.some((rid) => rec.alive.includes(rid))) continue; // ein Spitzenreiter bleibt
      const fallen = HAM ? st.L.filter((rid) => rec.out.some((o) => o.rid === rid && o.how === 'fell')) : [];
      if (HAM && i === LASTFALL && !fallen.length) continue;                                    // Sturz spätestens hier
      if (i === LAST && !(rec.photo < PHOTO && rec.order.slice(0, 2).includes(st.U))) continue; // Fotofinish mit ihr
      const esc = i < LAST && rec.gapD < STORY.escD && (st.U < 0 ? i <= 2 && rec.lastIn >= 0 : rec.lastIn === st.U);
      let s = 2 + (esc && st.escapes < ESC_N ? 10 : 0) + (fallen.length ? 10 : 0);
      if (i === LAST) s += 5 * (PHOTO - rec.photo) / PHOTO;
      list.push({ cand, rec, s, esc, fallen });
      if (!many && s >= want) break;
    }
    return list.sort((a, b) => b.s - a.s);
  }
  function apply(st, i, c) {
    const r = c.rec, n = { ...st, script: [...st.script, c.cand], snap: r.snap, sum: { ...st.sum }, expectOut: { ...st.expectOut }, log: [...st.log] };
    if (n.U < 0 && c.esc) n.U = r.lastIn;
    if (c.esc) n.escapes++;
    r.out.forEach((o) => { n.expectOut[o.rid] = i; });
    if (i <= 2) r.order.forEach((rid, p) => { n.sum[rid] = (n.sum[rid] || 0) + p + 1; });
    if (i === 2) n.L = r.order.filter((rid) => rid !== n.U).sort((a, b) => n.sum[a] - n.sum[b] || a - b).slice(0, 3);
    if (c.fallen.length) n.leader = c.fallen.slice().sort((a, b) => n.sum[a] - n.sum[b] || a - b)[0];
    n.log.push(`Abschnitt ${String(i + 1).padStart(2)}: Seed ${c.cand}${c.esc ? ` · ${name(n.U)} entkommt (${r.gapD.toFixed(1)} Breiten)` : ''}`
      + `${r.out.length ? ' · raus ' + r.out.map((o) => `${name(o.rid)} (${o.how})`).join(', ') : ''}`
      + `${i === 2 ? ` · frühe Spitze ${n.L.map(name).join(', ')}` : ''}${c.fallen.length ? ` · ${name(n.leader)} stürzt in ${spec.sections[i].title}` : ''}`
      + `${i === LAST ? ` · Fotofinish ${r.photo.toFixed(3)} s, Sieger ${name(r.order[0])}` : ''} · bis ${r.t.toFixed(1)} s`);
    return n;
  }
  function dfs(st, i) {
    if (i === N) return st.escapes >= ESC_N ? st : null;
    if (i === 3 && st.U < 0) return null;
    deepest = Math.max(deepest, i);
    const list = candidates(st, i);
    // Fortschritt auf stderr (die Ausgabe selbst bleibt kurz)
    console.error(`  Grund-Seed ${base} · Abschnitt ${i + 1}: ${list.length} gültig · ${tried} Probeläufe · knapp entkommen ${st.escapes}`);
    for (const c of list.slice(0, STORY.branch[i] || 1)) {
      const r = dfs(apply(st, i, c), i + 1);
      if (r || tried >= STORY.budget) return r;
    }
    return null;
  }
  const done = dfs({ script: [], snap: null, U: -1, L: [], leader: -1, escapes: 0, sum: {}, expectOut: {}, log: [] }, 0);
  if (!done) return { ok: false, failedAt: deepest + 1, tried, log: [] };
  // Abschnitte, deren Kandidat der Grund-Seed ist, brauchen keinen Eintrag; Nullen am Ende fallen weg
  const script = done.script.slice();
  while (script.length && !script[script.length - 1]) script.pop();
  return { ok: true, script, underdog: name(done.U), leader: name(done.leader), escapes: done.escapes, log: done.log, tried, expectOut: done.expectOut };
}

/** Gegenprobe: ganzes Rennen am Stück mit Drehbuch. */
function verifyStory(base, r, PHOTO) {
  const sim = makeSim(EBS, { seed: base, aspect: '16:9', params: { mode: 'level', level: STORY_LEVEL, script: r.script } }), errors = [];
  const spec = EBS.KnockoutLevels.LEVELS[STORY_ID], fall = spec.story ? spec.story.fall : ['hammers'];
  while (sim.phase !== 'end' && sim.t < 600) sim.stepOnce();
  sim.roster.forEach((m) => { if ((r.expectOut[m.id] ?? -1) !== m.outStage) errors.push(`${m.name}: raus in Abschnitt ${m.outStage + 1} statt ${(r.expectOut[m.id] ?? -1) + 1}`); });
  const id = (n) => sim.roster.findIndex((m) => m.name === n), L = sim.roster[id(r.leader)];
  const fins = sim.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place).map((u) => u.rid);
  const nud = sim.runners.reduce((a, u) => a + u.nudges, 0) + sim.stats.stuck + sim.stats.timeUp;
  if (!fins.slice(0, 2).includes(id(r.underdog))) errors.push('Außenseiterin nicht im Fotofinish');
  if (L.how !== 'fell' || !fall.includes(sim.sections[L.outStage].id)) errors.push(`Spitzenreiter stürzt nicht in ${fall.join(' oder ')}`);
  if (!(sim.finalGap >= 0 && sim.finalGap < PHOTO)) errors.push(`kein Fotofinish (${sim.finalGap.toFixed(3)} s)`);
  if (nud) errors.push(`${nud} Anstöße oder Festsitzen`);
  return { errors, len: sim.t, photo: sim.finalGap, podium: (sim.podium || []).map((i) => sim.roster[i].name) };
}

function castStoryMain() {
  const K = Number(arg('tries', 16)), PHOTO = Number(arg('photo', 0.15)), ESC_N = Number(arg('escapes', 3));
  for (let base = from; base <= to; base++) {
    const r = castStory(base, K, PHOTO, ESC_N);
    console.log(`\nGrund-Seed ${base}: ${r.ok ? 'Geschichte vollständig' : `scheitert in Abschnitt ${r.failedAt}`} (${r.tried} Probeläufe)`);
    for (const l of r.log) console.log('  ' + l);
    if (!r.ok) continue;
    const v = verifyStory(base, r, PHOTO);
    console.log(`  Gegenprobe am Stück: ${v.errors.length ? 'FEHLER ' + v.errors.join('; ') : 'Geschichte hält'} · Video ${v.len.toFixed(1)} s, Fotofinish ${v.photo.toFixed(3)} s, Podest ${v.podium.join(', ')}`);
    if (!v.errors.length) console.log(`  { seed: ${base}, script: ${JSON.stringify(r.script)}, underdog: '${r.underdog}', leader: '${r.leader}' },`);
  }
}

// ===================================================================== Zwei Rennen auf einem Level (R50)
/** Ein Rennen wie im Video (Szenario-Klasse, Querformat, mit Einstiegsflug) bis zum Ende: Länge, Reihenfolge, Abstand
 *  im Finale, Anstöße und Hänger, Aus je Etappe, Führende nach jeder Etappe. */
function seriesRun(sc, levelId, seed) {
  const sim = sc.create({ seed, params: { mode: 'level', levelId, intro: 'on' }, world: { w: 1920, h: 1080 } });
  const leadAt = [];
  let sec = sim.secNo;
  while (sim.phase !== 'end' && sim.t < 600) {
    sim.stepOnce();
    if (sim.secNo !== sec) { leadAt.push(sim.leader); sec = sim.secNo; }
  }
  const S = sc.__series, outs = sim.sections.map(() => 0);
  for (const m of sim.roster) if (!m.alive && m.outStage >= 0) outs[m.outStage]++;
  return { seed, len: +sim.t.toFixed(2), order: S.classify(sim), gap: +sim.finalGap.toFixed(3), nudges: sim.runners.reduce((a, u) => a + u.nudges, 0),
    stuck: sim.stats.stuck, timeUp: sim.stats.timeUp, outs, leadAt, leadChanges: sim.leadChanges, names: sim.roster.map((m) => m.name) };
}
async function seriesLevelMain(levelId) {
  const { writeFileSync, readFileSync, mkdirSync } = await import('node:fs'), { dirname } = await import('node:path');
  const X = loadKnockoutScenario(), sc = X.getScenario('knockout'), S = X.KnockoutSeries;
  sc.__series = S;
  if (argv.includes('--measure')) {
    const out = [], file = arg('json', `output/knockout-lab/${levelId}-runs.json`);
    for (let seed = from; seed <= to; seed++) {
      const t0 = Date.now(), r = seriesRun(sc, levelId, seed);
      out.push(r);
      console.log(`Seed ${seed}: ${r.len} s · ${r.names[r.order[0]]} vor ${r.names[r.order[1]]} (${r.gap} s) · Anstöße ${r.nudges} · Hänger ${r.stuck + r.timeUp} · ${((Date.now() - t0) / 1000).toFixed(0)} s Rechenzeit`);
      mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify({ levelId, runs: out }, null, 1));
    }
    return;
  }
  const runs = arg('runs', '').split(',').filter(Boolean).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).runs).sort((a, b) => a.seed - b.seed);
  const avoid = new Set(arg('avoid', '').split(',').filter(Boolean)), names = runs[0].names;
  const pts = (o, rid) => S.POINTS[o.indexOf(rid)] || 0;
  const table = (o1, o2) => names.map((_, rid) => ({ rid, t: pts(o1, rid) + pts(o2, rid), q: o2.indexOf(rid) })).sort((a, b) => b.t - a.t || a.q - b.q);
  const clean = (r) => r.nudges === 0 && r.stuck === 0 && r.timeUp === 0;
  console.log(`${runs.length} Rennen · ohne Anstoß und Hänger ${runs.filter(clean).length} · Finale unter 0,3 s ${runs.filter((r) => r.gap >= 0 && r.gap < 0.3).length} · Länge ${Math.min(...runs.map((r) => r.len))} bis ${Math.max(...runs.map((r) => r.len))} s`);
  const pairs = [];
  for (const a of runs) for (const b of runs) {
    if (a === b) continue;
    const tab = table(a.order, b.order), swap = b.order.slice(); [swap[0], swap[1]] = [swap[1], swap[0]];
    const champ = tab[0].rid, decides = table(a.order, swap)[0].rid !== champ;
    // Fällt der Titel erst im letzten Rennen? Vor dem Finale von Rennen 2 (Plätze 1 und 2 vertauscht) wäre er anders
    // ausgegangen, oder die Führende nach Rennen 1 ist nicht die Siegerin
    const lead1 = a.order[0], late = decides || champ !== lead1;
    const p = { r1: a.seed, r2: b.seed, len: +(a.len + S.HOLD1 + b.len + S.TABLE2 + S.CHAMP).toFixed(1), clean: clean(a) && clean(b), gap2: b.gap,
      close: b.gap >= 0 && b.gap < 0.3, late, decides, diffWin: a.order[0] !== b.order[0], champ: names[champ], margin: tab[0].t - tab[1].t,
      w1: names[a.order[0]], w2: names[b.order[0]], fresh: !avoid.has(names[champ]) };
    p.score = (p.clean ? 8 : 0) + (p.close ? 4 : 0) + (p.late ? 4 : 0) + (p.decides ? 2 : 0) + (p.diffWin ? 2 : 0) + (p.fresh ? 1 : 0) - (p.margin === 0 ? 3 : p.margin * 0.05); // Punktgleichstand an der Spitze braucht eine unsichtbare Wertung: abwerten
    pairs.push(p);
  }
  pairs.sort((x, y) => y.score - x.score || x.gap2 - y.gap2);
  const full = pairs.filter((p) => p.clean && p.close && p.late && p.diffWin);
  console.log(`${pairs.length} Paarungen · alle Bedingungen ${full.length} · davon Fotofinish entscheidet den Titel ${full.filter((p) => p.decides).length} · dazu neue Siegerin ${full.filter((p) => p.fresh).length}`);
  for (const p of pairs.slice(0, Number(arg('show', 12)))) {
    console.log(`  R1 ${p.r1} + R2 ${p.r2} · ${p.len} s · Sieg ${p.w1} / ${p.w2} · Titel ${p.champ} (+${p.margin}) · Finale R2 ${p.gap2} s · ${[p.clean ? 'sauber' : 'ANSTOSS', p.late ? 'spät entschieden' : 'früh', p.decides ? 'Fotofinish entscheidet' : '', p.fresh ? '' : 'Siegerin neulich schon'].filter(Boolean).join(' · ')}`);
  }
  const outFile = arg('json');
  if (outFile) writeFileSync(outFile, JSON.stringify({ levelId, runs: runs.length, best: pairs.slice(0, 30) }, null, 1));
  // Gegenprobe: gewählte (oder beste) Paarung als Serie am Stück, Reihenfolge wie in den Einzelläufen?
  const [s1, s2] = arg('verify') ? arg('verify').split(',').map(Number) : [pairs[0].r1, pairs[0].r2];
  const sim = sc.create({ seed: s1, params: { mode: 'level', levelId, series: 'two', seed2: s2 }, world: { w: 1920, h: 1080 } });
  while (sim.phase !== 'end' && sim.t < 900) sim.stepOnce();
  const A = runs.find((r) => r.seed === s1), B = runs.find((r) => r.seed === s2);
  const same = JSON.stringify(sim.results[0]) === JSON.stringify(A.order) && JSON.stringify(sim.results[1]) === JSON.stringify(B.order);
  console.log(`\nGegenprobe am Stück ${s1} + ${s2}: ${sim.t.toFixed(1)} s · Reihenfolge wie einzeln: ${same ? 'ja' : 'NEIN'} · ` + sim.tables[1].slice(0, 3).map((r, i) => `${i + 1}.${names[r.rid]} ${r.total}`).join(' · '));
  if (!same) process.exitCode = 1;
}

// ===================================================================== Zwei Rennen (G9)
function castSeriesMain() {
  if (arg('levelId')) return seriesLevelMain(arg('levelId'));
  const X = loadKnockoutScenario(), S = X.KnockoutSeries, races = [], av = STORY_ID === 'avalanche';
  const name = (rid) => races[0].names[rid];
  for (const c of av ? X.Knockout.AVALANCHE_CAST : X.Knockout.GAUNTLET_CAST) {
    const sim = makeSim(X, { seed: c.seed, params: { mode: 'level', level: STORY_LEVEL, script: c.script } });
    while (sim.phase !== 'end' && sim.t < 600) sim.stepOnce();
    races.push({ seed: c.seed, len: sim.t, order: S.classify(sim), names: sim.roster.map((m) => m.name), gap: sim.finalGap });
    console.log(`Seed ${c.seed}: ${sim.t.toFixed(1)} s · ` + races.at(-1).order.slice(0, 10).map((r, i) => `${i + 1}.${name(r)}`).join(' '));
  }
  const pts = (o, rid) => S.POINTS[o.indexOf(rid)] || 0;
  const table = (o1, o2) => races[0].names.map((_, rid) => ({ rid, t: pts(o1, rid) + pts(o2, rid), q: o2.indexOf(rid) })).sort((a, b) => b.t - a.t || a.q - b.q);
  for (const a of races) for (const b of races) {
    if (a === b) continue;
    const tab = table(a.order, b.order), swap = b.order.slice(); [swap[0], swap[1]] = [swap[1], swap[0]];
    // Entscheidet das Fotofinish? Mit vertauschten Plätzen 1 und 2 in Rennen 2 hätte eine andere gewonnen
    const decides = table(a.order, swap)[0].rid !== tab[0].rid;
    console.log(`\nRennen 1 Seed ${a.seed}, Rennen 2 Seed ${b.seed} · Video rund ${(a.len + S.HOLD1 + b.len + S.TABLE2 + S.CHAMP).toFixed(0)} s · ` +
      `vorn nach Rennen 1 ${name(a.order[0])} · Fotofinish entscheidet: ${decides ? 'ja' : 'nein'} (${b.gap.toFixed(3)} s)`);
    console.log('  ' + tab.slice(0, 5).map((r, i) => `${i + 1}.${name(r.rid)} ${r.t}`).join(' · '));
  }
  // Gegenprobe: die empfohlene Paarung als Serie am Stück
  const c = X.Knockout.castSeries(0, STORY_LEVEL), sim = makeSim(X, { seed: c.seed, params: { mode: 'level', level: STORY_LEVEL, series: 'two', ...c } });
  while (sim.phase !== 'end' && sim.t < 900) sim.stepOnce();
  const nud = sim.runs.reduce((s, r) => s + r.runners.reduce((a, u) => a + u.nudges, 0) + r.stats.stuck + r.stats.timeUp, 0);
  console.log(`\nGegenprobe Serie ${c.seed} + ${c.seed2}: ${sim.t.toFixed(1)} s · ` + sim.tables[1].slice(0, 3).map((r, i) => `${i + 1}.${name(r.rid)} ${r.total}`).join(' · ') + ` · Anstöße ${nud}`);
}

// --story und --series vor --level: beide nehmen --level als Wahl des Gesamtlevels (seit R44 R4)
if (argv.includes('--long')) castLongMain(); else if (argv.includes('--story')) castStoryMain(); else if (argv.includes('--series')) castSeriesMain();
else if (argv.includes('--level')) castLevelMain(); else castShortMain();
