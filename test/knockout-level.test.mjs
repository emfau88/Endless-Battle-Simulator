// Marble Knockout · Gesamtlevel (R43 Teil 2, ab Paket G1): Level-Bau, Schleuse mit Quote, Ziel und Sieger, Kamera
// und Wiederholbarkeit.
// Plan: docs/MARBLE_KNOCKOUT_GESAMTLEVEL_PLAN_2026-11-25.md, Abschnitte 4 bis 6. Läuft ohne Browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { FILES } from '../scripts/knockout-lab.mjs';

// Ein Zeichenkontext, der alles annimmt und nichts tut: Damit läuft der Painter in Node.
const stub = () => new Proxy(function () {}, {
  get: (_t, k) => (k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : stub()),
  set: () => true, apply: () => stub(),
});
const canvas = () => ({ width: 1, height: 1, getContext: () => stub() });

function load() {
  const context = vm.createContext({ console, document: { createElement: canvas } }); context.window = context;
  const root = new URL('../', import.meta.url);
  for (const p of [...FILES, 'src/canvas-scene.js', 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js', 'src/scenarios/knockout.js', 'src/production-presets.js']) {
    vm.runInContext(readFileSync(new URL(p, root), 'utf8'), context, { filename: p });
  }
  return context.EBS;
}
const EBS = load(), sc = EBS.getScenario('knockout'), CAM = EBS.KnockoutCamera;
const PORT = { w: 1080, h: 1920 }, LAND = { w: 1920, h: 1080 };
const create = (seed, params, world) => sc.create({ seed, params: sc.normalizeParams({ mode: 'level', ...params }), world, timeScale: 1 });

test('Einstellungen: Gesamtlevel mit Kamera-Fassung, Format wählt das Level', () => {
  assert.equal(sc.normalizeParams({ mode: 'level' }).cam, 'ride');
  assert.equal(sc.normalizeParams({ mode: 'level', cam: 'sections' }).cam, 'sections');
  assert.equal(sc.normalizeParams({ mode: 'level', cam: 'x' }).cam, 'ride');
  assert.equal(sc.normalizeParams({ mode: 'race', cam: 'sections' }).cam, undefined, 'Kamera-Schalter nur im Gesamtlevel');
  const t = create(1, {}, PORT), g = create(1, {}, LAND);
  assert.deepEqual([t.mode, t.level.id, t.roster.length, t.cam.mode], ['level', 'tower', 16, 'ride']);
  assert.deepEqual([g.mode, g.level.id, g.roster.length], ['level', 'gauntlet', 20]);
  // Short hat nur die Fahrt; „Abschnitte“ gilt im Querformat
  assert.equal(create(1, { cam: 'sections' }, PORT).cam.mode, 'ride');
  assert.equal(create(1, { cam: 'sections' }, LAND).cam.mode, 'sections');
});

test('Level-Bau: Abschnitte schließen an, Ideallinie steigt, jede Schleuse hat Platz für ihre Quote', () => {
  for (const [world, params] of [[PORT, {}], [LAND, {}], [PORT, { level: 'rush' }], [LAND, { level: 'rush' }]]) {
    const s = create(3, params, world), secs = s.sections;
    assert.ok(secs.length >= 2);
    for (let i = 0; i < secs.length; i++) {
      const sec = secs[i];
      assert.ok(sec.p1 > sec.p0, `${s.level.id} ${sec.id}: Ideallinie`);
      if (i > 0) assert.ok(sec.p0 >= secs[i - 1].p1 - 1e-6, 'Fortschritt fällt nicht zurück');
      if (sec.fin) {
        // Finale: Ziellinie statt Schleuse, nur als letzter Abschnitt
        assert.equal(i, secs.length - 1, `${s.level.id}: Finale ist der letzte Abschnitt`);
        assert.equal(sec.sch, null);
        assert.equal(sec.keep, 1);
      } else if (!sec.placeholder) {
        assert.ok(sec.els[1] > sec.els[0], `${s.level.id} ${sec.id}: Bausteine`);
        assert.ok(sec.sch, `${sec.id}: Schleuse`);
        assert.equal(sec.sch.lamps.length, sec.keep);
        assert.ok(sec.sch.sense.ay > sec.sch.mouthY, 'Lichtschranke unter der Öffnung');
      }
    }
    // Alles liegt innerhalb der Weltgrenzen
    const b = s.bounds;
    for (const p of s.lv.path.pts) assert.ok(p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.y0 && p[1] <= b.y1, `Ideallinie ${p}`);
  }
});

/** Lauf bis zum Ende mit Prüfung von Ablauf und Kamera in jedem Schritt. */
function run(seed, params, world) {
  const s = create(seed, params, world), cam = s.cam, o = cam.o, dt = s.dt;
  const first = s.sections[0], n = s.roster.length, keep = Math.min(first.keep, n);
  let closedAt = -1, releasedAt = -1, alive0 = -1, px = cam.x, py = cam.y, pz = cam.z, maxV = 0;
  while (s.phase !== 'end' && s.t < 300) {
    s.stepOnce();
    // Einstiegsflug (Langvideo): eigene Bahn, eigener Test; hier nur: Bild in der Welt
    if (s.phase === 'intro') {
      const v = CAM.view(cam), b = s.bounds;
      // THE AVALANCHE (feste Breite): die Welt ist knapp schmaler als das Bild, die Kamera steht dann mittig
      if (b.x1 - b.x0 >= v.x1 - v.x0) assert.ok(v.x0 >= b.x0 - 1e-6 && v.x1 <= b.x1 + 1e-6, 'Flug links/rechts außerhalb der Welt');
      else assert.ok(Math.abs(cam.x - (b.x0 + b.x1) / 2) < 1e-6, 'Flug: schmale Welt, Kamera mittig');
      assert.ok(v.y0 >= b.y0 - 1e-6 && v.y1 <= b.y1 + 1e-6, 'Flug oben/unten außerhalb der Welt');
      px = cam.x; py = cam.y; pz = cam.z;
      continue;
    }
    // Kamera: Zoom im Rahmen und langsam, Tempo begrenzt, Bild nie außerhalb der Welt
    assert.ok(cam.z >= o.zmin - 1e-9 && cam.z <= o.zmax + 1e-9, `Zoom ${cam.z}`);
    assert.ok(Math.abs(cam.z - pz) <= o.zrate * dt + 1e-9, 'Zoom zu schnell');
    // erlaubter Weg: Höchsttempo plus die Verschiebung, die eine Zoomänderung an der Klemme bewirkt
    const shiftX = Math.abs(cam.W / (2 * cam.z) - cam.W / (2 * pz)), shiftY = Math.abs(cam.H / (2 * cam.z) - cam.H / (2 * pz));
    const vx = Math.abs(cam.x - px), vy = Math.abs(cam.y - py);
    assert.ok(vx <= o.vmax[0] * cam.W / Math.min(cam.z, pz) * dt + shiftX + 1e-6, `Kamera x zu schnell bei ${s.t.toFixed(2)} s`);
    assert.ok(vy <= o.vmax[1] * cam.H / Math.min(cam.z, pz) * dt + shiftY + 1e-6, `Kamera y zu schnell bei ${s.t.toFixed(2)} s`);
    maxV = Math.max(maxV, vx / dt, vy / dt);
    const v = CAM.view(cam), b = s.bounds;
    if (b.x1 - b.x0 >= v.x1 - v.x0) assert.ok(v.x0 >= b.x0 - 1e-6 && v.x1 <= b.x1 + 1e-6, 'Bild links/rechts außerhalb');
    else assert.ok(Math.abs(cam.x - (b.x0 + b.x1) / 2) < 1e-6, 'schmale Welt: Kamera mittig');
    if (b.y1 - b.y0 >= v.y1 - v.y0) assert.ok(v.y0 >= b.y0 - 1e-6 && v.y1 <= b.y1 + 1e-6, 'Bild oben/unten außerhalb');
    px = cam.x; py = cam.y; pz = cam.z;
    if (s.secNo === 0 && s.closeT >= 0 && closedAt < 0) {
      closedAt = s.t;
      // Beim Schließen sind genau keep Murmeln im Becken, alle anderen sind raus
      assert.equal(s.placeCount, Math.min(keep, n - s.outHere));
      assert.equal(s.roster.filter((m) => m.alive).length, s.placeCount, 'nur die im Becken sind weiter');
      alive0 = s.placeCount;
    }
    if (releasedAt < 0 && s.secNo === 1) releasedAt = s.t;
    if (s.step % 120 === 0) { const c = s.checkInvariants(); assert.ok(c.ok, `${s.t.toFixed(1)} s: ${c.errors.join(', ')}`); }
  }
  return { s, closedAt, releasedAt, alive0, maxV };
}

for (const [name, world, params, seeds] of [['Turm (9:16)', PORT, {}, [1, 2]], ['Gauntlet Fahrt (16:9)', LAND, {}, [1]], ['Gauntlet Abschnitte (16:9)', LAND, { cam: 'sections' }, [1]],
  ['Trap Tower (9:16, Rush)', PORT, { level: 'rush' }, [1, 2]], ['Avalanche (16:9, Rush)', LAND, { level: 'rush' }, [1]]]) {
  test(`Ablauf ${name}: Schleuse schließt bei voller Quote, gibt frei, Kamera zeigt jedes Aus`, () => {
    for (const seed of seeds) {
      const { s, closedAt, releasedAt, alive0 } = run(seed, params, world);
      const keep = s.sections[0].keep, locks = s.sections.filter((x) => x.sch), fin = s.sections.find((x) => x.fin);
      const left = locks[locks.length - 1].keep;                        // so viele kommen hinter der letzten Schleuse an
      assert.equal(s.phase, 'end', `Seed ${seed} endet`);
      assert.ok(closedAt > 0, 'Schleuse geschlossen');
      assert.ok(releasedAt >= closedAt + s.R.release - 1e-9, 'Freigabe nach der Pause');
      assert.equal(alive0, keep, `Seed ${seed}: TOP ${keep}`);
      assert.equal(s.roster.filter((m) => m.alive).length, left);
      assert.equal(s.outList.length, s.roster.length - left);
      assert.equal(s.stats.stuck, 0, 'niemand bleibt hängen');
      assert.equal(s.stats.timeUp, 0, 'kein Zeitlimit nötig');
      // THE AVALANCHE (feste Breite): Im Drehlabyrinth trägt der Ring Nachzügler beim Schließen manchmal über den
      // oberen Bildrand, die Kamera folgt verzögert; höchstens ein solches Aus je Lauf (im Bericht vermerkt)
      const miss = s.level.cam ? 1 : 0;
      assert.ok(s.camStats.outs - s.camStats.outsIn <= miss, `jedes Aus im Bild (${s.camStats.outsIn} von ${s.camStats.outs})`);
      assert.ok(s.camStats.leaderIn / s.camStats.frames > 0.9, `Spitze im Bild ${(100 * s.camStats.leaderIn / s.camStats.frames).toFixed(0)} %`);
      assert.ok(s.cuts.length >= 1 && s.cuts.length <= locks.length);
      if (fin) {
        assert.ok(s.winner >= 0 && s.roster[s.winner].alive, `Seed ${seed}: Sieger`);
        if (s.R.podium) {
          // Langvideo (ab G5): Podest mit den drei im Ziel, das Video endet nach dem Podest
          assert.equal(s.podium.length, Math.min(3, left), 'drei auf dem Podest');
          assert.equal(s.podium[0], s.winner);
          assert.ok(s.podiumT >= s.winnerT && Math.abs(s.t - (s.podiumT + s.R.podium)) < 2 * s.dt, 'Ende nach dem Podest');
          assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0), 0, 'kein Anstoß');
        } else {
          // Short: Das Video endet kurz nach dem Sieg, höchstens 45 s
          assert.ok(Math.abs(s.t - (s.winnerT + s.R.endHold)) < 2 * s.dt, 'Ende nach dem Halt');
          assert.ok(s.t < 45, `Länge ${s.t.toFixed(1)} s`);
        }
      } else assert.ok(s.t < 24 * locks.length, `Länge bis zur letzten fertigen Schleuse ${s.t.toFixed(1)} s`);
    }
  });
}

test('Einstiegsflug (G5): Kamera fliegt vom Ziel zum Start, die Welt steht still; abschaltbar, nur im Querformat', () => {
  const s = create(2, {}, LAND), ref = create(2, { intro: 'off' }, LAND), fin = s.sections[s.sections.length - 1].fin;
  assert.deepEqual([s.phase, ref.phase, create(2, {}, PORT).phase], ['intro', 'ready', 'ready']);
  const v = CAM.view(s.cam);
  assert.ok(fin.ax > v.x0 && fin.ax < v.x1 && fin.ay > v.y0 && fin.ay < v.y1, 'Ziel im ersten Bild');
  let zMin = 1;
  while (s.phase === 'intro') {
    s.stepOnce(); zMin = Math.min(zMin, s.cam.z);
    if (s.phase === 'intro') assert.equal(s.world.t, 0, 'Welt steht während des Flugs');
  }
  assert.ok(Math.abs(s.t - s.R.intro) < 2 * s.dt, `Flug ${s.t.toFixed(2)} s`);
  assert.ok(zMin < 0.65, 'unterwegs herausgezoomt');
  // Danach steht die Kamera wie ohne Flug beim Start
  assert.ok(Math.abs(s.cam.x - ref.cam.x) < 1 && Math.abs(s.cam.y - ref.cam.y) < 1 && Math.abs(s.cam.z - ref.cam.z) < 1e-6, 'Übergang ohne Sprung');
  // Kapitel: Intro bei 0, Stage 1 nach dem Flug
  assert.deepEqual(JSON.parse(JSON.stringify(s.chapterLog.slice(0, 2))), [{ t: 0, title: 'Intro' }, { t: s.R.intro, title: 'Stage 1: The Drop' }]);
});

test('Vorlage „Short“ (seit G3): der Turm auf einem geprüften Seed mit Fotofinish, Datei gleich Oberfläche', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'short')));
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-short.json', import.meta.url), 'utf8')));
  assert.equal(p.params.mode, 'level');
  assert.ok(EBS.Knockout.TOWER_CAST.includes(p.seed));
  const s = create(p.seed, p.params, PORT);
  while (s.phase !== 'end' && s.t < 60) s.stepOnce();
  assert.ok(s.t <= 40, `Länge ${s.t.toFixed(1)} s`);
  assert.ok(s.finalGap >= 0 && s.finalGap < 0.3 && s.notes.some((n) => n.kind === 'photo'), `Fotofinish ${s.finalGap.toFixed(3)} s`);
  assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0), 0, 'kein Anstoß');
});

test('Ein Rennen (G6): THE GAUNTLET mit dem empfohlenen Drehbuch, die Geschichte hält', () => {
  const cast = EBS.Knockout.GAUNTLET_CAST[0];
  const s = create(cast.seed, { cam: 'ride', intro: 'on', script: cast.script }, LAND), id = (name) => s.roster.findIndex((m) => m.name === name);
  while (s.phase !== 'end' && s.t < 400) s.stepOnce();
  assert.equal(s.phase, 'end');
  assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, 'kein Anstoß, niemand sitzt fest');
  const fins = s.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place).map((u) => u.rid);
  assert.ok(fins.slice(0, 2).includes(id(cast.underdog)), `${cast.underdog} im Fotofinish`);
  const L = s.roster[id(cast.leader)];
  assert.deepEqual([s.sections[L.outStage].id, L.how], ['hammers', 'fell'], `${cast.leader} stürzt in der Hammergasse`);
  assert.ok(s.finalGap >= 0 && s.finalGap < 0.15, `Fotofinish ${s.finalGap.toFixed(3)} s`);
  assert.equal(s.podium.length, 3);
});

test('Zwei Rennen (G9): Einstellungen nur im Gesamtlevel, Serie nur im Querformat', () => {
  assert.equal(sc.normalizeParams({ mode: 'level' }).series, 'one');
  assert.equal(sc.normalizeParams({ mode: 'race', series: 'two' }).series, undefined, 'nur im Gesamtlevel');
  const p = sc.normalizeParams({ mode: 'level', series: 'two', seed2: 7, script2: [1, 2] });
  assert.deepEqual([p.series, p.seed2, [...p.script2]], ['two', 7, [1, 2]]);
  assert.equal(sc.normalizeParams({ mode: 'level', seed2: 7 }).seed2, undefined, 'Rennen 2 nur mit zwei Rennen');
  assert.equal(sc.normalizeParams({ mode: 'level', series: 'two', script2: [1, -2] }).script2, undefined);
  assert.equal(create(1, { series: 'two' }, LAND).series, true);
  assert.equal(create(1, { series: 'two' }, PORT).series, undefined, 'Short bleibt ein Rennen durch den Turm');
  assert.equal(create(1, { series: 'two' }, LAND).cur.seed, 1);
  assert.equal(create(1, { series: 'two' }, LAND).plan[1].seed, 2, 'ohne seed2 der nächste Seed');
});

test('Vorlage „Langvideo“ (seit G9): zwei Rennen mit Gesamtwertung, die Geschichte hält, Datei gleich Oberfläche', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'long')));
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-long.json', import.meta.url), 'utf8')));
  const cast = JSON.parse(JSON.stringify(EBS.Knockout.castSeries(p.seed)));
  assert.deepEqual([p.params.mode, p.params.series, p.seed, p.params.script, p.params.seed2, p.params.script2],
    ['level', 'two', cast.seed, cast.script, cast.seed2, cast.script2]);
  const s = create(p.seed, p.params, LAND), seen = [];
  let seq = 0;
  while (s.phase !== 'end' && s.t < 900) {
    s.stepOnce();
    for (; seq < s.eventSeq; seq++) seen.push(s.events[seq % s.events.length]);
  }
  assert.equal(s.phase, 'end');
  assert.ok(s.t > 360 && s.t < 480, `Länge ${s.t.toFixed(1)} s (6 bis 8 min)`);
  const names = s.runs[0].roster.map((m) => m.name), name = (rid) => names[rid];
  // Jedes Rennen ohne Anstoß, mit Fotofinish; alle 20 gewertet, je 101 Punkte
  for (const r of s.runs) {
    assert.equal(r.runners.reduce((a, u) => a + u.nudges, 0) + r.stats.stuck + r.stats.timeUp, 0, 'kein Anstoß');
    assert.ok(r.finalGap >= 0 && r.finalGap < 0.3, `Fotofinish ${r.finalGap.toFixed(3)} s`);
  }
  for (const o of s.results) assert.deepEqual(o.slice().sort((a, b) => a - b), names.map((_, i) => i));
  assert.equal(s.tables[1].reduce((a, r) => a + r.total, 0), 2 * 101);
  // Geschichte: BLACK gewinnt Rennen 1, scheidet in Rennen 2 im ersten Abschnitt aus; GREEN (Rennen 1: Zehnte)
  // gewinnt Rennen 2 im Fotofinish und damit die Gesamtwertung mit einem Punkt Vorsprung
  assert.deepEqual([name(s.runs[0].winner), name(s.runs[1].winner)], ['BLACK', 'GREEN']);
  assert.equal(s.runs[1].roster[names.indexOf('BLACK')].outStage, 0);
  const [a, b] = s.tables[1];
  assert.deepEqual([name(a.rid), a.total, name(b.rid), b.total], ['GREEN', 26, 'BLACK', 25]);
  assert.equal(s.snapshot().winner, 'GREEN');
  // Als Zweite in Rennen 2 wäre GREEN nicht Gesamtsiegerin: Das Fotofinish entscheidet die Wertung
  assert.ok(a.p[0] + EBS.KnockoutSeries.POINTS[1] < b.total);
  // Ereignisse fortlaufend in der Zeit des ganzen Videos; Kapitel ab 0:00, je mindestens 10 s
  assert.ok(seen.every((e, i) => i === 0 || (e.seq === seen[i - 1].seq + 1 && e.step >= seen[i - 1].step)));
  assert.ok(seen.some((e) => e.type === 'winner' && e.step > s.runs[0].t * 60 + 60), 'Ton beim Sieg in Rennen 2 und beim Gesamtsieg');
  const ch = sc.chapters(s);
  assert.equal(ch[0].timeSec, 0);
  assert.ok(ch.every((c, i) => i === 0 || c.timeSec - ch[i - 1].timeSec >= 10), 'Kapitel je mindestens 10 s');
  assert.ok(s.t - ch[ch.length - 1].timeSec >= 10);
  for (const t of ['Standings After Race 1', 'Race 2 · Winner', 'Final Standings']) assert.ok(ch.some((c) => c.title === t), t);
  // Zeichnen verändert den Zustand nicht (Painter der Serie mit leerem Zeichenkontext, auch im letzten Bild)
  const painter = new EBS.KnockoutRender.SeriesPainter(s, 1), h = s.stateHash();
  painter.paint(stub()); painter.paint(stub());
  assert.equal(s.stateHash(), h);
  painter.dispose();
});

test('Gleicher Seed ergibt denselben Lauf samt Kamera, anderer Seed einen anderen', () => {
  const go = (seed, world) => { const s = create(seed, {}, world); for (let i = 0; i < 60 * 12; i++) s.stepOnce(); return [s.stateHash(), s.placeCount, s.outList.join()]; };
  assert.deepEqual(go(5, PORT), go(5, PORT));
  assert.deepEqual(go(5, LAND), go(5, LAND));
  assert.notEqual(go(5, PORT)[0], go(6, PORT)[0]);
});

test('Sichern und Laden: Weiterrechnen ergibt denselben Hash wie am Stück, auch nach einem Sprung zurück', () => {
  // TRAP TOWER (R44): Sprung mitten in die Falltüren (Gefangene im Gefängnis, Ebene 4), weiter bis in SWEEPERS
  for (const [world, params] of [[PORT, {}], [LAND, {}], [PORT, { level: 'rush' }]]) {
    const a = create(9, params, world);
    while (a.t < 6) a.stepOnce();
    const snap = a.saveState(), mid = a.stateHash();
    while (a.t < 13) a.stepOnce();
    const end = [a.stateHash(), a.outList.join(), a.notes.length, a.secNo];
    // in eine neue Simulation laden
    const b = create(9, params, world);
    b.loadState(snap);
    assert.equal(b.stateHash(), mid, 'gleicher Zustand nach dem Laden');
    while (b.t < 13) b.stepOnce();
    assert.deepEqual([b.stateHash(), b.outList.join(), b.notes.length, b.secNo], end);
    // in dieselbe (schon weitergelaufene) Simulation zurückladen
    a.loadState(snap);
    while (a.t < 13) a.stepOnce();
    assert.deepEqual([a.stateHash(), a.outList.join(), a.notes.length, a.secNo], end);
  }
});

test('Drehbuch: ein anderer Seed für einen späteren Abschnitt ändert nichts davor', () => {
  const s1 = create(4, { script: [0, 11] }, PORT), s2 = create(4, { script: [0, 99] }, PORT);
  for (let i = 0; i < 60 * 9; i++) { s1.stepOnce(); s2.stepOnce(); }
  assert.equal(s1.stateHash(), s2.stateHash());
  assert.notEqual(create(4, { script: [5] }, PORT).sections.length, 0);
});

test('Zeichnen verändert den Zustand nicht (LevelPainter mit leerem Zeichenkontext)', () => {
  for (const world of [PORT, LAND]) {
    const sim = create(4, {}, world), painter = new EBS.KnockoutRender.LevelPainter(sim, 1), g = stub();
    // bis ins Finale (Turm: Ziel, Sieger, PHOTO FINISH aus dem Zustand)
    const check = (t) => {
      const before = sim.stateHash(), seq = sim.eventSeq;
      painter.paint(g); painter.paint(g);
      assert.equal(sim.stateHash(), before, `bei ${t} s`);
      assert.equal(sim.eventSeq, seq);
    };
    for (const t of [0.5, 5, 11, 14, 30, 39]) {
      while (sim.t < t && sim.phase !== 'end') sim.stepOnce();
      check(t);
    }
    // Gauntlet (ab G5): Starttor im Finale (FINAL SPRINT), Podest, letztes Bild
    if (world === LAND) {
      for (const at of [() => sim.holdAllT >= 0, () => sim.podiumOn, () => sim.phase === 'end']) {
        while (!at() && sim.phase !== 'end') sim.stepOnce();
        check(sim.t.toFixed(1));
      }
      assert.ok(sim.podiumOn && sim.notes.some((n) => n.kind === 'sprint'), 'Tor und Podest erreicht');
    }
    if (painter.dispose) painter.dispose();
  }
});

// ---------------------------------------------------------------- Rush (R44)
test('Rush (R44): Schalter „level“ nur im Gesamtlevel; ohne ihn und mit „standard“ bitgleich, quer THE AVALANCHE', () => {
  assert.equal(sc.normalizeParams({ mode: 'level' }).level, 'standard');
  assert.equal(sc.normalizeParams({ mode: 'level', level: 'rush' }).level, 'rush');
  assert.equal(sc.normalizeParams({ mode: 'level', level: 'x' }).level, 'standard');
  assert.equal(sc.normalizeParams({ mode: 'race', level: 'rush' }).level, undefined, 'nur im Gesamtlevel');
  const go = (params, world) => { const s = new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed: 7, params: { mode: 'level', ...params }, world }); for (let i = 0; i < 60 * 8; i++) s.stepOnce(); return [s.level.id, s.stateHash()]; };
  assert.deepEqual(go({ level: 'standard' }, PORT), go({}, PORT));
  assert.deepEqual(go({ level: 'standard' }, LAND), go({}, LAND));
  assert.equal(go({ level: 'rush' }, LAND)[0], 'avalanche');
  assert.equal(go({ level: 'rush' }, PORT)[0], 'trap');
  // Zwei Rennen gibt es seit R4 auch durch THE AVALANCHE; hochkant bleibt es ein Rennen
  const two = (level, world = LAND) => create(1, { level, series: 'two' }, world).constructor.name;
  assert.deepEqual([two('rush'), two('standard'), two('rush', PORT)], ['KnockoutSeriesScenarioSim', 'KnockoutSeriesScenarioSim', 'KnockoutLevelScenarioSim']);
});

test('THE AVALANCHE (R44, R3/R4/R6): 28 Farben, Käfig mit zwei Reihen, zwölf Abschnitte, feste Breite', () => {
  const s = create(1, { level: 'rush' }, LAND);
  assert.deepEqual([s.level.id, s.level.title, s.roster.length], ['avalanche', 'THE AVALANCHE', 28]);
  assert.equal(new Set(s.roster.map((m) => m.color)).size, 28, 'jede Farbe einmal');
  // Käfig: zwei Reihen zu je 14 (528 bis 1728), keine zwei Murmeln überlappen
  const slots = s.stage.start.slots, r = s.r;
  assert.equal(slots.length, 28);
  assert.equal(new Set(slots.map((p) => p[1].toFixed(1))).size, 2, 'zwei Reihen');
  for (const [x] of slots) assert.ok(x - r >= 528 && x + r <= 1728, `Platz ${x} im Käfig`);
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
    assert.ok(Math.hypot(slots[i][0] - slots[j][0], slots[i][1] - slots[j][1]) >= 2 * r, `Plätze ${i} und ${j} überlappen`);
  }
  // Seit R6 zwölf: FLIPPERS nach TRAPDOORS, THE WAVE nach SHIFTING FLOORS
  assert.deepEqual(Array.from(s.sections, (q) => [q.id, !!q.hazard, q.keep, !!q.placeholder]), [
    ['avalanche', false, 25, false], ['trapdoors', true, 22, false], ['flippers', false, 20, false], ['stairs', false, 18, false],
    ['bigdrop', false, 16, false], ['sweepers', true, 14, false], ['pinball', false, 12, false],
    ['floors', true, 10, false], ['wave', false, 9, false], ['maze', false, 8, false], ['split', false, 6, false], ['final', false, 1, false]]);
  assert.ok(s.sections[11].fin && s.sections[11].hold, 'Finale mit Ziel und Starttor');
  const els = (q) => s.stage.elements.slice(q.els[0], q.els[1]);
  assert.equal(els(s.sections[1]).filter((e) => e.type === 'trapdoors').map((e) => e.n).join(), '8,8');
  // FLIPPERS: sechs Reihen, abwechselnd 13 und 12 Balken; THE WAVE: 41 Leisten über die ganze Breite
  assert.equal(els(s.sections[2]).find((e) => e.type === 'flippers').bodies.length, 75);
  assert.equal(els(s.sections[8]).find((e) => e.type === 'wave').n, 41);
  // Drei Kehrarme, einer gegen den Strom mit Parken
  const arms = els(s.sections[5]).filter((e) => e.type === 'turnstile');
  assert.deepEqual(Array.from(arms, (e) => [e.arms, e.arm / s.r / 2, 'closedAt' in e]), [[2, 3.6, false], [2, 3.6, true], [2, 3.6, false]]);
  // Drehbühne (R4, nach der Rückmeldung): kein Einstieg von vorn mehr. Ring und Speichen stoßen mit jeder Murmel
  // zusammen, keine Zone um die Bühne, die zwei Trichterbahnen enden auf dem Ring (weniger als eine Murmelbreite Luft)
  const mz = els(s.sections[9]).find((e) => e.type === 'maze');
  assert.ok(mz.bodies[0].shapes.every((q) => q.mask & 1), 'Ring und Speichen auf der Ebene der Bahnen');
  assert.ok(!s.stage.zones.some((z) => Math.hypot(z.x - mz.x, z.y - mz.y) < 1), 'keine Zone: kein Einstieg von vorn');
  const ends = s.stage.tracks.flatMap((t) => [t.pts[0], t.pts[t.pts.length - 1]]).map(([x, y]) => Math.hypot(x - mz.x, y - mz.y) - mz.R);
  assert.equal(ends.filter((e) => e > 0 && e < 2 * s.r).length, 2, 'zwei Trichterbahnen enden am Ring');
  // Feste Breite: Der Zoom des Levels (seit Nachtrag 2: 0,78, vorher 0,85) zeigt die ganze Welt (2256 E) und etwas
  // Wand daneben, die Kamera steht waagerecht in der Mitte
  const v = CAM.view(s.cam);
  assert.ok(Math.abs(s.cam.z - s.level.cam.zmin) < 1e-9 && Math.abs(s.cam.x - 1128) < 1e-6, `Kamera ${s.cam.x} ${s.cam.z}`);
  assert.ok(v.x0 <= 1 && v.x1 >= 2255, 'ganze Breite im Bild');
  assert.ok(s.stage.tracks.every((t) => t.pts.every(([x, y]) => x >= 0 && x <= 2256 && y <= s.bounds.y1)));
  // Die Kamera-Einstellung „Abschnitte“ ändert hier nichts: das Level hat eigene Kamera-Werte
  assert.equal(create(1, { level: 'rush', cam: 'sections' }, LAND).cam.mode, 'ride');
});

test('THE AVALANCHE (R44, R3): bis zur Schleuse nach SWEEPERS ohne Anstoß, Stürze in den Gefahren, Kehrarm parkt; Sichern, Laden, Zeichnen', () => {
  // Seit R4 mit Einstiegsflug (4 s) und weiteren Abschnitten: geprüft wird bis zur Freigabe nach SWEEPERS (seit R6
  // Abschnitt 6)
  const s = create(2, { level: 'rush' }, LAND), painter = new EBS.KnockoutRender.LevelPainter(s, 1), g = stub();
  const arm = s.stage.elements.find((e) => e.type === 'turnstile' && 'closedAt' in e);
  let snap = null, at = -1, ref = null;
  const marks = [0.2, 10, 22, 34, 49], paint = () => {
    const before = s.stateHash(), seq = s.eventSeq;
    painter.paint(g); painter.paint(g);
    assert.equal(s.stateHash(), before, `Zeichnen bei ${s.t.toFixed(1)} s`);
    assert.equal(s.eventSeq, seq);
  };
  while (s.phase !== 'end' && s.secNo < 6 && s.t < 120) {
    s.stepOnce();
    if (marks.length && s.t >= marks[0]) { marks.shift(); paint(); }
    if (s.phase !== 'intro') assert.ok(Math.abs(s.cam.z - s.level.cam.zmin) < 1e-9 && Math.abs(s.cam.x - 1128) < 1e-6, 'feste Breite');
    // Kurz nach dem Parken sichern, 4 s später den Hash merken
    if (!snap && arm.closedAt >= 0 && s.t >= arm.closedAt + 0.5) { snap = s.saveState(); at = s.t + 4; paint(); }
    if (snap && !ref && s.t >= at) ref = s.stateHash();
  }
  assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, 'kein Anstoß, niemand sitzt fest');
  const falls = (i) => s.roster.filter((m) => m.how === 'fell' && m.outStage === i).length;
  assert.ok(falls(1) >= 3 && falls(5) >= 2, `Stürze ${falls(1)} und ${falls(5)}`);
  assert.equal(s.notes.filter((n) => n.kind === 'traps').length, 2, 'TRAPS CLOSED zweimal');
  // Stürzen zwei fast gleichzeitig, als die Deckel schließen, kommen weniger als 14 an (Seed 2: 13)
  const alive = s.roster.filter((m) => m.alive).length;
  assert.ok(alive >= 12 && alive <= 14, `${alive} weiter`);
  assert.ok(snap && ref, 'Kehrarm hat geparkt');
  const b = create(2, { level: 'rush' }, LAND);
  b.loadState(snap);
  while (b.t < at) b.stepOnce();
  assert.equal(b.stateHash(), ref, 'nach dem Laden gleich weiter');
  assert.ok(s.checkInvariants().ok);
  if (painter.dispose) painter.dispose();
});

test('THE AVALANCHE (R44, R4): Flug mit beiden Karten, keine Einblendung kurz nach dem Start, goldener Schimmer', () => {
  const s = create(1, { level: 'rush' }, LAND), painter = new EBS.KnockoutRender.LevelPainter(s, 1), texts = [];
  // Zeichenkontext, der nur die geschriebenen Texte mitschreibt
  const rec = () => new Proxy(function () {}, {
    get: (_t, k) => (k === 'fillText' ? (x) => texts.push(x) : k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : rec()),
    set: () => true, apply: () => rec(),
  });
  const at = (t) => { while (s.t < t) s.stepOnce(); texts.length = 0; painter.paint(rec()); return texts.slice(); };
  assert.deepEqual([s.introT, s.R.ready, s.level.gold.length], [4, 1.5, 3]);
  const first = at(1), second = at(3), ready = at(4.8), race = at(6.5);
  assert.ok(first.includes('28 MARBLES. ONE COURSE.') && !first.includes('12 STAGES. ONE CHAMPION.') && !first.includes(undefined), 'erste Karte im Flug, einzeilig');
  assert.ok(second.includes('12 STAGES. ONE CHAMPION.') && !second.includes('28 MARBLES. ONE COURSE.'), 'zweite Karte ab der Mitte des Flugs');
  assert.ok(ready.includes('12 STAGES. ONE CHAMPION.'), 'zweite Karte bis zum Start');
  assert.ok(!race.includes('12 STAGES. ONE CHAMPION.') && race.includes('STAGE 1'), 'nach dem Start die Stufe');
  // quietStart zählt ab dem Ende des Flugs: in den ersten 2,3 s des Rennens keine Führung und kein Sprung
  at(s.introT + s.R.quietStart + 0.5);
  assert.equal(s.notes.filter((n) => (n.kind === 'leader' || n.kind === 'jump') && n.t < s.introT + s.R.quietStart).length, 0);
  // Der Schimmer liegt ums Ziel
  const fin = s.sections[11].fin, [gx, gy] = s.level.gold;
  assert.ok(Math.hypot(gx - fin.bx, gy - fin.by) < 50, `Schimmer ${gx} ${gy}`);
  if (painter.dispose) painter.dispose();
});

test('THE AVALANCHE (R44, R4): eigene Optik „Kaminzimmer“ nur beim Zeichnen, danach wieder der Grundstil', () => {
  const A = EBS.KnockoutArt, before = JSON.stringify(A.S), s = create(1, { level: 'rush' }, LAND);
  assert.equal(s.level.look, 'kamin');
  assert.equal(create(1, {}, LAND).level.look, undefined, 'THE GAUNTLET ohne eigene Optik');
  // Farbe der Bahnen, während der Hintergrund gezeichnet wird
  const painter = new EBS.KnockoutRender.LevelPainter(s, 1), orig = A.levelDepth;
  let seen = null;
  A.levelDepth = function (...a) { seen = A.S.track.base; return orig.apply(this, a); };
  try { painter.paint(stub()); } finally { A.levelDepth = orig; }
  assert.equal(seen, A.LOOKS.kamin.S.track.base, 'beim Zeichnen Kaminzimmer');
  assert.equal(JSON.stringify(A.S), before, 'danach wieder der Grundstil');
  painter.dispose();
});

test('THE AVALANCHE (R44, R4/R5): weiter heraus, keine Zeitlupe, Schein, Konfetti und Effekte nur mit spec.fx', () => {
  const A = EBS.KnockoutArt, c = EBS.Knockout.castAvalanche(2), s = create(2, { level: 'rush', script: c.script }, LAND);
  assert.deepEqual([s.level.fx, s.R.slowFinal, s.R.slowCut, s.cam.o.zmin, s.cam.o.zmax], [true, false, false, 0.78, 0.78]);
  assert.equal(create(1, {}, LAND).level.fx, undefined, 'THE GAUNTLET ohne Effekte');
  // Seit R5 auch TRAP TOWER (Short) ohne Zeitlupe und mit Effekten
  const tr = create(1, { level: 'rush' }, PORT);
  assert.deepEqual([tr.level.id, tr.level.fx, tr.R.slowFinal, tr.R.slowCut], ['trap', true, false, false]);
  // Mitschreiben, welche Effekte gezeichnet werden (Zeichnen ändert den Zustand nicht)
  const names = ['leaderGlow', 'confetti', 'confettiBurst', 'fxEvents'], calls = {}, orig = {};
  for (const n of names) { orig[n] = A[n]; calls[n] = 0; A[n] = function (...a) { calls[n]++; return orig[n].apply(this, a); }; }
  const painter = new EBS.KnockoutRender.LevelPainter(s, 1);
  const paint = () => { const h = s.stateHash(); painter.paint(stub()); assert.equal(s.stateHash(), h); };
  try {
    while (s.t < s.introT + 12) s.stepOnce();
    // Feste Breite: Das Bild ist breiter als die Welt und steht auf ihrer Mitte
    const v = CAM.view(s.cam);
    assert.ok(v.x0 < -90 && v.x1 > s.bounds.x1 + 90 && Math.abs(s.cam.x - s.bounds.x1 / 2) < 1e-9, `Ausschnitt ${v.x0.toFixed(0)} bis ${v.x1.toFixed(0)}`);
    paint();
    assert.ok(calls.leaderGlow === 1 && calls.fxEvents === 1 && calls.confetti === 0, 'Schein und Effekte im Rennen, noch kein Konfetti');
    while (s.winnerT < 0 && s.phase !== 'end') s.stepOnce();
    while (s.t < s.winnerT + 1) s.stepOnce();
    paint();
    assert.ok(calls.confetti === 1 && calls.confettiBurst === 1, 'Konfetti nach dem Sieg');
    // Das Fotofinish läuft ohne Zeitlupe, die Geschichte hält; seit R5 auch keine Zeitlupe an den Schleusen
    assert.equal(s.stats.slowmo, 0, 'keine Zeitlupe');
    assert.ok(!s.slow.finalDone && s.finalGap < 0.15, `Fotofinish ${s.finalGap.toFixed(3)} s ohne Zeitlupe`);
    while (s.podiumT < 0 || s.t < s.podiumT + 2) s.stepOnce();
    paint();
    // THE GAUNTLET zeichnet keine der neuen Effekte
    for (const n of names) calls[n] = 0;
    const g = create(1, {}, LAND), pg = new EBS.KnockoutRender.LevelPainter(g, 1);
    while (g.t < 20) g.stepOnce();
    pg.paint(stub()); pg.dispose();
    assert.deepEqual(names.map((n) => calls[n]), [0, 0, 0, 0]);
  } finally { for (const n of names) A[n] = orig[n]; painter.dispose(); }
});

test('TRAP TOWER (R44): 24 Farben, Käfig mit zwei Reihen ohne Überlappung, Falltür-Boden und Schleuse TOP 14', () => {
  const s = create(1, { level: 'rush' }, PORT), L = EBS.KnockoutLevels;
  assert.deepEqual([s.level.id, s.level.title, s.roster.length], ['trap', 'TRAP TOWER', 24]);
  assert.equal(new Set(s.roster.map((m) => m.name)).size, 24);
  assert.equal(new Set(s.roster.map((m) => m.color)).size, 24, 'jede Farbe einmal');
  assert.ok(s.roster.every((m) => /^#[0-9a-f]{6}$/.test(m.color)));
  assert.equal(L.FIELD28.length, 28); assert.equal(new Set(L.FIELD28).size, 28);
  assert.ok(L.FIELD28.every((n) => L.COLORS[n]), 'alle 28 Farben bekannt');
  // Startplätze: zwei Reihen im Käfig (78 bis 1002), keine zwei Murmeln überlappen
  const slots = s.stage.start.slots, r = s.r;
  assert.equal(slots.length, 24);
  assert.equal(new Set(slots.map((p) => p[1].toFixed(1))).size, 2, 'zwei Reihen');
  for (const [x] of slots) assert.ok(x - r >= 78 && x + r <= 1002, `Platz ${x} im Käfig`);
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
    assert.ok(Math.hypot(slots[i][0] - slots[j][0], slots[i][1] - slots[j][1]) >= 2 * r, `Plätze ${i} und ${j} überlappen`);
  }
  // Drei Abschnitte (R2): Falltür-Boden aus sieben Platten (Gefahr, TOP 14), zwei Kehrarme (TOP 7), Drehbühne mit drei
  // Ausgängen und Ziel; kein Platzhalter mehr
  const [a, b, f] = s.sections, els = (q) => s.stage.elements.slice(q.els[0], q.els[1]);
  assert.deepEqual(Array.from(s.sections, (q) => [q.id, !!q.hazard, q.keep, !!q.placeholder]),
    [['trapdoors', true, 14, false], ['sweepers', false, 7, false], ['final', false, 1, false]]);
  assert.deepEqual([a.sch.lamps.length, b.sch.lamps.length, !!f.fin], [14, 7, true]);
  assert.equal(els(a).filter((e) => e.type === 'trapdoors').map((e) => e.n).join(), '7');
  assert.deepEqual(Array.from(els(b).filter((e) => e.type === 'turnstile'), (e) => [e.arms, e.arm / s.r / 2]), [[2, 3.6], [2, 3.6]]);
  assert.equal(els(f).filter((e) => e.type === 'maze').length, 1);
  // Alles innerhalb der Welt: Ziel und Bahnen über dem unteren Rand
  assert.ok(s.stage.finish.by < s.bounds.y1 - 400 && s.stage.tracks.every((t) => t.pts.every(([x, y]) => x >= 0 && x <= 1080 && y <= s.bounds.y1)));
  // Ohne Rush bleibt das Startregal der alten Level wie vorher: eine Reihe
  assert.equal(new Set(create(1, {}, PORT).stage.start.slots.map((p) => p[1])).size, 1);
});

test('TRAP TOWER (R44): Stürze auf dem Falltür-Boden, nach fünf schließen die Fallen, kein Anstoß', () => {
  for (const seed of [1, 2, 3]) {
    const s = create(seed, { level: 'rush' }, PORT);
    while (s.phase !== 'end' && s.t < 40) s.stepOnce();
    const falls = s.roster.filter((m) => m.how === 'fell').length;
    assert.equal(s.phase, 'end');
    assert.ok(falls >= 5 && falls <= 10, `Seed ${seed}: ${falls} Stürze`);
    assert.ok(s.notes.some((n) => n.kind === 'traps'), 'TRAPS CLOSED');
    // Gefängnis: Jede Gestürzte liegt am Ende sichtbar darin (aktiv, zwischen Boden und Grund), sonst niemand
    const j = s.stage.decor.find((q) => q.kind === 'jail');
    for (const u of s.runners) {
      const fell = s.roster[u.rid].how === 'fell', m = u.pm;
      assert.equal(!!u.jailed, fell, `Seed ${seed}: ${s.roster[u.rid].name} gefangen = gestürzt`);
      if (!fell) continue;
      assert.ok(m.active && m.x > j.x0 && m.x < j.x1 && m.y > Math.min(j.ya, j.yb) && m.y < Math.max(j.ja, j.jb), `Seed ${seed}: ${s.roster[u.rid].name} im Gefängnis (${m.x.toFixed(0)}, ${m.y.toFixed(0)})`);
    }
    assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, 'kein Anstoß, niemand sitzt fest');
    assert.ok(s.winner >= 0 && s.t <= 40, `Seed ${seed}: Sieger nach ${s.t.toFixed(1)} s`);
    assert.ok(s.checkInvariants().ok);
  }
});

test('Vorlage „Short · Trap Tower“ (R44): geprüfter Seed, Datei gleich Oberfläche, Rennen bis zum Sieg unter 40 s', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'short-rush')));
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-short-rush.json', import.meta.url), 'utf8')));
  assert.deepEqual([p.params.mode, p.params.level, p.video.aspect], ['level', 'rush', '9:16']);
  assert.ok(EBS.Knockout.TRAP_CAST.includes(p.seed));
  assert.equal(EBS.productionPreset('knockout', 'short-rush', EBS.Knockout.TRAP_CAST[1]).seed, EBS.Knockout.TRAP_CAST[1]);
  assert.throws(() => EBS.productionPreset('scrap', 'short-rush'));
  const s = create(p.seed, p.params, PORT);
  assert.equal(s.level.id, 'trap');
  const ghosts = runWatchingFinish(s);
  assert.ok(s.winner >= 0 && s.t <= 40, `Länge ${s.t.toFixed(1)} s`);
  assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, 'kein Anstoß');
  assert.deepEqual(ghosts, [], 'keine Ausgeschiedene vor dem Sieg an der Ziellinie');
});

/** Rechnet bis zum Ende und gibt die Ausgeschiedenen zurück, die vor dem Sieg an die Ziellinie kamen (R5 Teil 2: Ohne
 *  die Regel lateAny rollten Nachzügler als „Geister“ durch das Level und sahen im Ziel aus wie die Siegerin). */
function runWatchingFinish(s, tmax = 60) {
  const last = s.sections.length - 1, f = s.sections[last].fin, fs = f.sense || f, seen = new Set();
  const dx = fs.bx - fs.ax, dy = fs.by - fs.ay;
  const near = (m) => { const q = Math.max(0, Math.min(1, ((m.x - fs.ax) * dx + (m.y - fs.ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(m.x - fs.ax - q * dx, m.y - fs.ay - q * dy) < 2 * s.r; };
  while (s.phase !== 'end' && s.t < tmax) {
    s.stepOnce();
    if (s.secNo === last && s.winnerT < 0) for (const u of s.runners) if (u.out && !u.finished && !u.jailed && u.pm.active && near(u.pm)) seen.add(s.roster[u.rid].name);
  }
  return [...seen];
}

test('Vorlage „Langvideo · The Avalanche“ (R44, R4/R5/R6): zwei Rennen nach Drehbuch, die Geschichte hält, Datei gleich Oberfläche', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'long-rush')));
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-long-rush.json', import.meta.url), 'utf8')));
  const cast = JSON.parse(JSON.stringify(EBS.Knockout.castSeries(p.seed, 'rush')));
  assert.deepEqual([p.params.mode, p.params.level, p.params.series, p.video.aspect, p.seed, p.params.script, p.params.seed2, p.params.script2],
    ['level', 'rush', 'two', '16:9', cast.seed, cast.script, cast.seed2, cast.script2]);
  assert.ok(EBS.Knockout.AVALANCHE_CAST.some((c) => c.seed === p.seed) && EBS.Knockout.AVALANCHE_CAST.some((c) => c.seed === p.params.seed2));
  assert.throws(() => EBS.productionPreset('scrap', 'long-rush'));
  const s = create(p.seed, p.params, LAND);
  assert.deepEqual([s.cur.level.id, ...s.cur.labels.ready], ['avalanche', 'THE AVALANCHE', 'RACE 1 OF 2 · 12 STAGES']);
  while (s.phase !== 'end' && s.t < 600) s.stepOnce();
  assert.equal(s.phase, 'end');
  // Seit R6 mit zwölf Abschnitten rund 5:41 min (vorher 4:57 min)
  assert.ok(s.t > 300 && s.t < 380, `Länge ${s.t.toFixed(1)} s (5 bis 6,3 min)`);
  const names = s.runs[0].roster.map((m) => m.name), name = (rid) => names[rid];
  // Jedes Rennen ohne Anstoß und ohne Zeitlupe, Fotofinish unter 0,15 s, die Außenseiterin unter den ersten zwei; alle 28
  // gewertet, je 101 Punkte
  s.runs.forEach((r, i) => {
    const c = EBS.Knockout.castAvalanche(i ? p.params.seed2 : p.seed);
    assert.equal(r.runners.reduce((a, u) => a + u.nudges, 0) + r.stats.stuck + r.stats.timeUp, 0, 'kein Anstoß');
    assert.ok(r.finalGap >= 0 && r.finalGap < 0.15, `Fotofinish ${r.finalGap.toFixed(3)} s`);
    assert.equal(r.stats.slowmo, 0, 'keine Zeitlupe');
    assert.ok(r.podium.slice(0, 2).map(name).includes(c.underdog), 'Außenseiterin im Fotofinish');
    const L = r.roster[names.indexOf(c.leader)];
    assert.ok(L.how === 'fell' && ['sweepers', 'floors'].includes(r.sections[L.outStage].id), `${c.leader} stürzt in SWEEPERS oder SHIFTING FLOORS`);
  });
  for (const o of s.results) assert.deepEqual(o.slice().sort((a, b) => a - b), names.map((_, i) => i));
  assert.equal(s.tables[1].reduce((a, r) => a + r.total, 0), 2 * 101);
  // ROSE (Rennen 1 ohne Punkte) gewinnt Rennen 2 knapp vor OLIVE und ist punktgleich mit MAROON (Siegerin von Rennen 1),
  // aber im letzten Rennen vorn; als Zweite hätte ROSE den Titel verloren (seit R6, vorher ORANGE vor PEACH)
  const [a, b, c] = s.tables[1];
  assert.deepEqual([name(a.rid), a.total, name(b.rid), b.total, name(c.rid), c.total], ['ROSE', 25, 'MAROON', 25, 'OLIVE', 18]);
  assert.ok(a.p[0] + EBS.KnockoutSeries.POINTS[1] < b.total, 'das Fotofinish entscheidet die Wertung');
  // Zeichnen verändert den Zustand nicht
  const painter = new EBS.KnockoutRender.SeriesPainter(s, 1), h = s.stateHash();
  painter.paint(stub()); painter.paint(stub());
  assert.equal(s.stateHash(), h);
  painter.dispose();
});

test('TRAP TOWER (R44): Zeichnen verändert den Zustand nicht', () => {
  const sim = create(2, { level: 'rush' }, PORT), painter = new EBS.KnockoutRender.LevelPainter(sim, 1), g = stub();
  for (const t of [0.2, 3.5, 5.5, 8, 11, 15, 20, 26, 31]) {
    while (sim.t < t && sim.phase !== 'end') sim.stepOnce();
    const before = sim.stateHash(), seq = sim.eventSeq;
    painter.paint(g); painter.paint(g);
    assert.equal(sim.stateHash(), before, `bei ${t} s`);
    assert.equal(sim.eventSeq, seq);
  }
  if (painter.dispose) painter.dispose();
});

// ---------------------------------------------------------------- TRAP TOWER neu (R5 Teil 2)
test('TRAP TOWER neu (R5 Teil 2, R6): eigene Wahl „kamin“, THE WAVE, FLIPPERS, Drehbühne mit Einstieg durch die Lücken, altes TRAP TOWER bleibt', () => {
  assert.equal(sc.normalizeParams({ mode: 'level', level: 'kamin' }).level, 'kamin');
  const s = create(1, { level: 'kamin' }, PORT), old = create(1, { level: 'rush' }, PORT);
  assert.deepEqual([s.level.id, old.level.id, create(1, { level: 'kamin' }, LAND).level.id], ['trapkamin', 'trap', 'avalanche']);
  // Gleich wie TRAP TOWER: Feld, Regeln und der erste Abschnitt. Seit R6 statt SWEEPERS die Abschnitte THE WAVE (17
  // Leisten) und FLIPPERS (fünf Reihen, abwechselnd fünf und vier Balken); im Finale die neue Drehbühne
  assert.deepEqual([s.roster.length, s.level.rules], [24, old.level.rules]);
  assert.deepEqual(Array.from(s.sections, (q) => [q.id, !!q.hazard, q.keep]), [['trapdoors', true, 14], ['wave', false, 10], ['flippers', false, 7], ['final', false, 1]]);
  assert.deepEqual(Array.from(old.sections, (q) => q.id), ['trapdoors', 'sweepers', 'final']);
  const els = (sim, q) => sim.stage.elements.slice(q.els[0], q.els[1]);
  assert.deepEqual(els(s, s.sections[0]).map((e) => e.type), els(old, old.sections[0]).map((e) => e.type));
  assert.equal(els(s, s.sections[1]).find((e) => e.type === 'wave').n, 17);
  assert.equal(els(s, s.sections[2]).find((e) => e.type === 'flippers').bodies.length, 23);
  // Drehbühne wie in THE AVALANCHE: vier Lücken, 0,12 U/s, Ring und Speichen auf der Ebene der Bahnen, keine Zone, die
  // zwei Trichterbahnen enden auf dem Ring. Das alte Finale behält den Einstieg von vorn (Zone).
  const mz = els(s, s.sections[3]).find((e) => e.type === 'maze'), mo = els(old, old.sections[2]).find((e) => e.type === 'maze');
  assert.deepEqual([mz.rps, mo.rps], [0.12, 0.2]);
  assert.ok(mz.bodies[0].shapes.every((q) => q.mask & 1), 'Ring und Speichen auf der Ebene der Bahnen');
  assert.ok(!s.stage.zones.some((z) => Math.hypot(z.x - mz.x, z.y - mz.y) < 1), 'keine Zone: kein Einstieg von vorn');
  assert.ok(old.stage.zones.some((z) => Math.hypot(z.x - mo.x, z.y - mo.y) < 1), 'altes Finale unverändert');
  const ends = s.stage.tracks.flatMap((t) => [t.pts[0], t.pts[t.pts.length - 1]]).map(([x, y]) => Math.hypot(x - mz.x, y - mz.y) - mz.R);
  assert.equal(ends.filter((e) => e > 0 && e < 2 * s.r).length, 2, 'zwei Trichterbahnen enden am Ring');
  // Ziel und Bahnen in der Welt; unter dem Ziel rund 500 frei wie im alten Turm
  const free = s.bounds.y1 - s.stage.finish.by, freeOld = old.bounds.y1 - old.stage.finish.by;
  assert.ok(Math.abs(free - freeOld) < 5 && s.stage.tracks.every((t) => t.pts.every(([x, y]) => x >= 0 && x <= 1080 && y <= s.bounds.y1)), `frei ${free} / ${freeOld}`);
  // Kaminzimmer hochkant: die Wandlampen ganz in Ebene 2 (bei 1080 Bildbreite rund x −270 bis 810), quer wie bisher
  const A = EBS.KnockoutArt, vx0 = s.cam.x * 0.5 - 540, vx1 = s.cam.x * 0.5 + 540;
  assert.equal(s.level.look, 'kaminHoch');
  for (const [a, w] of A.LOOKS.kaminHoch.lamps) assert.ok(a - 40 >= vx0 && a + w + 40 <= vx1, `Lampe ${a}+${w} in ${vx0}…${vx1}`);
  assert.equal(JSON.stringify(A.LOOKS.kamin.lamps), '[[260,520],[900,520]]');
  const before = JSON.stringify(A.S), painter = new EBS.KnockoutRender.LevelPainter(s, 1), orig = A.levelDepth;
  let seen = null;
  A.levelDepth = function (...a) { seen = A.S.track.base; return orig.apply(this, a); };
  try { painter.paint(stub()); } finally { A.levelDepth = orig; }
  assert.equal(seen, A.LOOKS.kamin.S.track.base, 'beim Zeichnen Kaminzimmer');
  assert.equal(JSON.stringify(A.S), before, 'danach wieder der Grundstil');
  painter.dispose();
});

test('TRAP TOWER neu (R5 Teil 2): geprüfte Seeds ohne Anstoß und ohne Geist im Ziel unter 40 s, Fotofinish; Zeichnen verändert den Zustand nicht', () => {
  for (const seed of EBS.Knockout.TRAPKAMIN_CAST.slice(0, 2)) {
    const s = create(seed, { level: 'kamin' }, PORT), painter = new EBS.KnockoutRender.LevelPainter(s, 1), g = stub();
    let k = 0;
    while (s.phase !== 'end' && s.t < 45) {
      s.stepOnce();
      if (++k % 300) continue;                                          // alle 5 s zeichnen
      const before = s.stateHash(), seq = s.eventSeq;
      painter.paint(g);
      assert.equal(s.stateHash(), before, `Seed ${seed} bei ${s.t.toFixed(1)} s`);
      assert.equal(s.eventSeq, seq);
    }
    painter.dispose();
    // Dasselbe Rennen noch einmal: keine Ausgeschiedene vor dem Sieg an der Ziellinie
    assert.deepEqual(runWatchingFinish(create(seed, { level: 'kamin' }, PORT), 45), [], `Seed ${seed}: kein Geist im Ziel`);
    assert.equal(s.phase, 'end');
    assert.equal(s.runners.reduce((a, u) => a + u.nudges, 0) + s.stats.stuck + s.stats.timeUp, 0, `Seed ${seed}: kein Anstoß`);
    assert.ok(s.winner >= 0 && s.t <= 40 && s.finalGap < 0.3, `Seed ${seed}: ${s.t.toFixed(1)} s, Fotofinish ${s.finalGap.toFixed(2)} s`);
    assert.equal(s.stats.slowmo, 0, 'keine Zeitlupe');
    assert.ok(s.checkInvariants().ok);
  }
});

test('Vorlage „Short · Trap Tower neu“ (R5 Teil 2): empfohlener Seed, Datei gleich Oberfläche; die alte Vorlage bleibt', () => {
  const p = JSON.parse(JSON.stringify(EBS.productionPreset('knockout', 'short-kamin'))), list = EBS.Knockout.TRAPKAMIN_CAST;
  assert.deepEqual(p, JSON.parse(readFileSync(new URL('../presets/production/knockout-short-kamin.json', import.meta.url), 'utf8')));
  assert.deepEqual([p.params.mode, p.params.level, p.video.aspect, p.seed], ['level', 'kamin', '9:16', list[0]]);
  if (list.length > 1) assert.equal(EBS.productionPreset('knockout', 'short-kamin', list[1]).seed, list[1]);
  assert.equal(EBS.productionPreset('knockout', 'short-rush').params.level, 'rush');
  assert.throws(() => EBS.productionPreset('scrap', 'short-kamin'));
  assert.equal(create(p.seed, p.params, PORT).level.id, 'trapkamin');
});
