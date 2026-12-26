/* Marble Knockout · Ablauf Gesamtlevel (R43 Teil 2, Paket G1)
 *
 * Ein Lauf durch ein großes Level in einer einzigen Physikwelt: THE TOWER im Hochformat, THE GAUNTLET im Querformat.
 * Jeder Abschnitt endet in einer Schleuse mit Quote (level.js): Wer durch die Lichtschranke ins Becken fällt, ist
 * weiter; ist das Becken voll, schließt der Deckel, und alle übrigen sind raus. Nach der Freigabe fällt das Feld in den
 * nächsten Abschnitt. Der bisherige Ablauf „Bahn für Bahn“ (simulation.js) bleibt unberührt.
 * Der letzte Abschnitt (ab G3) endet statt in einer Schleuse an einer Ziellinie: Platz 1 ist Sieger, Platz 2 unter
 * 0,3 s dahinter gibt PHOTO FINISH, das Video endet endHold Sekunden nach dem Sieg. Im Langvideo (ab G5) folgt
 * stattdessen das Podest für Platz 1 bis 3; davor fliegt die Kamera zum Einstieg einmal über das ganze Level, und im
 * Finale hält ein Starttor (hold) das Feld, bis alle davor warten.
 *
 * Die Kamera ist Simulationszustand (camera.js) und folgt dem Rennstand: in der ersten Hälfte eines Abschnitts der
 * Spitzengruppe mit Vorschau, in der zweiten Hälfte dem Kampf an der Schnittlinie samt Becken, beim Schließen hält sie
 * auf der Schleuse. Querformat wahlweise „Abschnitte“: feste Einstellung je Abschnitt, Gleiten bei der Freigabe.
 * Ereignisse tragen ihre Lage im Bild (für das Stereo-Panorama), die Welt-Lage steht in wx, wy.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const P = EBS.KnockoutPhysics, E = EBS.KnockoutElements, KS = EBS.KnockoutSim, LV = EBS.KnockoutLevel, CAM = EBS.KnockoutCamera;
  const { LEVELS, COLORS, BANDS } = EBS.KnockoutLevels;
  const BASE = KS.KnockoutSimulation.prototype, RULES = KS.RULES, crossing = KS.crossing;
  const PHYS = { gravity: 1600, maxSpeed: 1500 };

  class KnockoutLevelSimulation {
    constructor({ seed, params, world }) {
      this.seed = seed >>> 0; this.cfg = params; this.view = world;
      this.W = world.w; this.H = world.h; this.portrait = world.h > world.w;
      this.format = this.portrait ? 'short' : 'long';
      // Level-Wahl (R44): params.level 'rush' nimmt TRAP TOWER bzw. THE AVALANCHE (levels-rush.js); solange ein Rush-Level
      // fehlt, gilt das bisherige. Ohne Angabe wie vorher THE TOWER und THE GAUNTLET. 'kamin' (R5 Teil 2) nimmt hochkant
      // TRAP TOWER neu (Kaminzimmer, Drehbühne wie im Langvideo), quer wie 'rush' THE AVALANCHE.
      // 'kids' (R7): Kinder-Level TOY TOWER bzw. TOY AVALANCHE (levels-kids.js) in der Spielzeug-Optik
      // Seit L1 (Murmel-Liga) steht die Zuordnung in levels.js (resolve); params.levelId nimmt ein angemeldetes Level
      const spec = EBS.KnockoutLevels.resolve(params, this.portrait);
      this.level = spec; this.R = spec.rules; this.r = spec.r; this.T = spec.T;
      this.dt = EBS.DT; this.step = 0; this.t = 0;
      this.events = new Array(512); this.eventSeq = 0;
      // Ton (Fahrplan Shorts P1): Klänge zu Meldungen nur, wenn Einstellung oder Level sie wählen; sonst wie bisher
      this.tone = EBS.KnockoutCues.toneOf(params, spec); this.cueN = 0;
      // Sound-Kit „Murmel“ (marblekit.js): nur für Level mit kit-Zeile und Ton ab cues; ändert nur Klang-Ereignisse
      this.kit = this.tone !== 'classic' && !!EBS.MarbleKit && EBS.MarbleKit.on(spec);
      this.mode = 'level';
      this.slow = { on: false, from: 0, until: 0, count: 0, rate: 1, finalDone: false };
      // hook: Frage im ersten Bild, vom Level; eine Folge darf sie per Einstellung ersetzen (nur Darstellung)
      this.notes = []; this.outList = []; this.chapterLog = []; this.hook = (typeof params.hook === 'string' && params.hook) || spec.hook || '';
      this.stats = { nearMiss: 0, slowmo: 0, stuck: 0, timeUp: 0 };
      this.camStats = { frames: 0, leaderIn: 0, outs: 0, outsIn: 0 };
      this.cuts = [];                                            // je Schleuse: Abstand Letzte drinnen ↔ Erste draußen
      // Feld und Aufstellung
      // Kader der Murmel-Liga (L2): spec.cast nennt einen Kader aus cast.js; sein Eintrag hängt als cm an der Murmel und
      // trägt Muster und Augen (nur Darstellung). Level ohne cast nehmen wie bisher spec.field und die Farbliste
      const cast = spec.cast ? EBS.KnockoutCast.get(spec.cast) : null;
      if (spec.cast && !cast) throw new Error(`Marble Knockout: Level ${spec.id} nennt den unbekannten Kader ${spec.cast}`);
      // castN (Galerie der Murmel-Liga): nur die ersten castN Murmeln des Kaders, um ein Teil mit kleinerem Feld zu messen
      // castPick (TUG OF WAR): bestimmte Murmeln des Kaders in fester Reihenfolge, zum Beispiel für zwei Teams
      this.roster = (cast ? spec.castPick || EBS.KnockoutCast.lineup(cast, spec) : spec.field).map((name, i) => {
        const m = { id: i, name, color: cast ? cast.byName[name].color : COLORS[name], band: !cast && BANDS.includes(name), alive: true, outStage: -1, how: '', place: 0 };
        if (cast) m.cm = cast.byName[name];
        return m;
      });
      const rng = new EBS.RNG(EBS.util.hashSeed(this.seed, 'lineup')), order = this.roster.map((m) => m.id);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      this.lineup = order;
      // Welt: alle Abschnitte in einem Physik-Kern
      // phys (J11 SNAKE PIT, Draufsicht): eigene Werte der Welt, etwa ohne Schwerkraft; ohne Angabe wie bisher
      const bo = spec.bounds, d = 2 * this.r, wld = new P.World(spec.phys ? { ...PHYS, ...spec.phys } : PHYS);
      const b = new E.Builder(wld, { r: this.r, T: this.T, W: bo.x1, H: bo.y1, rng: new EBS.RNG(EBS.util.hashSeed(this.seed, 'level', spec.id)) });
      // Drehbuch: ein Seed je Abschnitt (params.script); ohne Eintrag oder mit 0 gilt der Grund-Seed (seit G6: So
      // lässt das Casting einen Abschnitt, der schon passt, wie ohne Drehbuch)
      const script = Array.isArray(params.script) ? params.script : null;
      this.script = script;
      const rngFor = (i) => new EBS.RNG(EBS.util.hashSeed(this.seed, 'section', spec.id, i, script && script[i] ? script[i] : ''));
      this.lv = LV.build(spec, b, { W: bo.x1, H: bo.y1, r: this.r, d, T: this.T, n: this.roster.length, short: this.format === 'short', rngFor });
      this.world = wld; this.stage = b.result(); this.sections = this.lv.sections; this.bounds = bo;
      this.killPits = this.stage.pits.filter((p) => p.kill);
      // Greifer (Murmel-Liga T2): Liste und Abschnitt je Greifer; ohne Greifer läuft nichts davon
      this.grabbers = this.stage.elements.filter((el) => el.type === 'grabber');
      // Auslöser (T4): ebenso; hurryT = Zeitpunkt von HURRY UP! im laufenden Abschnitt
      this.triggers = this.stage.elements.filter((el) => el.type === 'trigger');
      this.stickies = this.stage.elements.filter((el) => el.type === 'sticky');   // klebrige Flecken (U1)
      this.areas = this.stage.elements.filter((el) => el.type === 'area' && el.report);   // Zonen mit Meldung (T3)
      // Rückkehr (T5): Zellen mit Falltür und Glücks-Stellen
      this.backs = this.stage.elements.filter((el) => el.type === 'release' || el.type === 'luckspot');
      this.wheels = this.stage.elements.filter((el) => el.type === 'ferris' && el.kinds);             // Gondel-Arten
      this.calms = this.stage.elements.filter((el) => el.calm).map((el) => el.calm);   // Warteplätze ohne Stoß (Charge C)
      this.freezers = this.stage.elements.filter((el) => el.type === 'freezer');         // Eisstrahler (Charge D, T6)
      this.chasers = this.stage.elements.filter((el) => el.type === 'chaser');           // Jäger im Finale (F1 SNOWBALL!)
      this.jumpers = this.stage.elements.filter((el) => el.type === 'jumper');           // Drehbuch der Schanze (F3 FINAL JUMP)
      this.claws = this.stage.elements.filter((el) => el.type === 'claw');               // Greifautomat (F6 THE CLAW)
      this.cupsF = this.stage.elements.filter((el) => el.type === 'cupsf');              // Muffinblech (F5 MUSICAL CUPS)
      // Jagd-Rennen (J1, levels/hunt.js): nur mit rules.hunt und einem Baustein hunter. Verdeckte Werte aus HUNT.hidden;
      // params.hunter wählt für eine Probe einen anderen Jäger (in J1 ändert das nur den Grund des Aus).
      const HK = EBS.KnockoutHunt, hunters = this.stage.elements.filter((el) => el.type === 'hunter');
      this.hunter = this.R.hunt && hunters.length ? hunters[0] : null;
      this.hunt = this.hunter ? { ...HK.HUNT.hidden, ...this.R.hunt } : null;
      if (this.hunt && HK.KIND[params.hunter]) this.hunt.kind = params.hunter;
      if (this.hunter) this.hunter.kind = this.hunt.kind;
      // Funkenflug (J9, zweite Nachbesserung): Der Plan der Funken kommt aus dem Seed (eigener Strom, daher nicht im
      // Zustand); was geschieht (Abschuss, Ziel, Opfer), steht am Jäger.
      if (this.hunt && this.hunt.spark && this.hunter && 'sk' in this.hunter) {
        const S = this.hunt.spark, rg = new EBS.RNG(EBS.util.hashSeed(this.seed, 'spark', this.level.id)), list = [];
        const n = S.at.length - 1 + (rg.next() < S.extra ? 1 : 0);
        for (let i = 0; i < n; i++) list.push({ f: S.at[i] + S.jit * (2 * rg.next() - 1), a: S.ahead[0] + (S.ahead[1] - S.ahead[0]) * rg.next() });
        if (S.gate) list.push({ f: -1, a: S.gateAhead[0] + (S.gateAhead[1] - S.gateAhead[0]) * rg.next() });
        this.sparkPlan = list.slice(0, HK.SPARKS);
      }
      // Bausteine mit eigenem Schritt (J10: Mini-Ereignisse der Lava), laufen nach der Jagd
      this.ticks = this.stage.elements.filter((el) => typeof el.tick === 'function');
      // Regelzeile im ersten Bild je Jäger, wenn keine Folge eine eigene Frage setzt (nur Darstellung)
      if (this.hunt && !spec.ownHook && !(typeof params.hook === 'string' && params.hook)) this.hook = HK.KIND[this.hunt.kind].rule;
      this.doors = this.stage.elements.filter((el) => el.type === 'doorf');              // Tür und Truhe (F2 LAST DOOR)
      this.ices = this.stage.elements.filter((el) => el.type === 'icef');                // Eisscholle (F7 THIN ICE)
      for (const g of [...this.grabbers, ...this.triggers, ...this.backs, ...this.wheels, ...this.freezers, ...this.chasers, ...this.jumpers, ...this.claws, ...this.cupsF, ...this.doors, ...this.ices]) g.secNo = this.sections.findIndex((s) => g.id >= s.els[0] && g.id < s.els[1]);
      this.hurryT = -1;
      const jr = new EBS.RNG(EBS.util.hashSeed(this.seed, 'jitter'));
      this.runners = order.map((rid, k) => {
        const [sx, sy] = this.stage.start.slots[k];
        const pm = wld.addMarble({ x: sx + (jr.next() * 2 - 1), y: sy, r: this.r });
        pm.rid = rid; pm.px = pm.x; pm.py = pm.y; pm.zone = -1;
        return { rid, pm, seg: 0, prog: 0, best: 0, idle: 0, finished: false, finishT: 0, place: 0, rank: 0, hatchT: -1, out: false, late: false, fell: false, nudges: 0, nudgeT: -1, nx: 0, ny: 0 };
      });
      this.runners.forEach((u) => { this.progress(u); u.best = u.prog; });
      if (this.hunt) for (const u of this.runners) u.hb = -1;     // Jagd: seit wann hinter dem Jäger (Sofort-Fang)
      // Gewitterwolke (J2): Die Unterkante steht von Anfang an edge d über der Höchsten im Startregal
      // Brandrand (J9) ebenso: die Linie steht über dem Startregal
      if (this.hunt && (this.hunt.kind === 'storm' || this.hunt.kind === 'burn')) this.hunter.ey = Math.min(...this.runners.map((u) => u.pm.y)) - this.hunt.edge * d;
      // Lava (J10): die Linie steht von Anfang an edge d unter der Tiefsten im Startregal und steigt nur
      // (ey0: Level gibt die Anfangshöhe vor, zum Beispiel unter dem Boden, auf den das Startregal fällt)
      if (this.hunt && this.hunt.kind === 'lava') this.hunter.ey = this.hunt.ey0 !== undefined ? this.hunt.ey0 : Math.max(...this.runners.map((u) => u.pm.y)) + this.hunt.edge * d;
      this.leader = -1; this.leadChanges = 0; this.order = []; this.cut = Infinity; this.endAt = -1; this.noteLeader = -2; this.leaderSince = 0;
      this.winnerRt = 0; this.finalGap = -1; this.podium = null; this.podiumT = -1; this.podiumOn = false;
      // Einstieg (Langvideo, Plan 3): Die Kamera fliegt vom Ziel über das ganze Level zum Start. Die Welt steht dabei
      // still. Das Rennen danach ist trotzdem nicht bitgleich mit dem ohne Flug (die Videozeit ist um introT
      // verschoben, Rundungen in Zeitvergleichen kippen einzelne Schritte); gecastet wird mit Flug.
      this.introT = this.R.intro && params.intro !== 'off' ? this.R.intro : 0;
      this.cam = null; this.phase = this.introT ? 'intro' : 'ready'; this.phaseT = 0; this.raceStart = 0;
      if (this.introT) this.chapterLog.push({ t: 0, title: 'Intro' });
      this.enterSection(0);
      // Kamera: steht zu Beginn schon richtig (kein Anfahren im ersten Bild)
      // Ein Level mit eigener Kamera (spec.cam, R44: THE AVALANCHE mit fester Breite) fährt immer mit
      const mode = this.format === 'long' && params.cam === 'sections' && !spec.cam ? 'sections' : 'ride';
      // „Abschnitte“ zeigt einen ganzen Abschnitt auf einmal und darf dafür weiter herauszoomen (bis 0,62)
      // spec.cam (R44): eigene Kamera-Werte je Level; ohne Angabe die bisherigen
      const co = mode === 'sections' ? { ...CAM.PRESETS.long, zmin: 0.62 } : spec.cam ? { ...CAM.PRESETS[this.format], ...spec.cam } : CAM.PRESETS[this.format];
      // spec.cam.viewW (R51 ONE BY ONE, Querformat Weg A): Die Kamera rechnet mit einem schmaleren Bildausschnitt in der
      // Bildmitte (die Seiten sind feste Anzeige); ohne Angabe die volle Bildbreite wie bisher
      const vw = spec.cam && spec.cam.viewW && !this.portrait ? spec.cam.viewW : this.W;
      this.cam = CAM.create({ W: vw, H: this.H, bounds: (spec.cam && spec.cam.bounds) || bo, o: co, x: bo.x0, y: bo.y0, z: 1 });
      this.cam.mode = mode;
      const f = this.focus();
      this.cam.z = Math.max(this.cam.o.zmin, Math.min(this.cam.o.zmax, f.z)); this.cam.x = f.x; this.cam.y = f.y;
      CAM.fit(this.cam); this.cam.gx = this.cam.x; this.cam.gy = this.cam.y;
      if (this.introT) { this.fly = this.flightPath(this.cam.x, this.cam.y, this.cam.z); this.flyCam(0); }
      this.ranking();
    }

    // ------------------------------------------------------------ Abschnitte
    /** spec.bands (LAST PLACE): Höhe eines Abschnitts. Bewegte Teile rechnen nur im laufenden Abschnitt und seinen Nachbarn;
     *  bei 20 Runden mit eigenen Drehkreuzen, Trommeln und Böden dauerte ein Lauf sonst sechsmal so lange. */
    physics(h) {
      const S = this.level.bands, W = this.world;
      if (S && this.nearNo !== this.secNo) {
        this.nearNo = this.secNo;
        for (const b of W.bodies) if (b.band === undefined) b.band = Math.floor(b.pose(0).y / S);
        W.near = W.bodies.filter((b) => Math.abs(b.band - this.secNo) <= 1);
      }
      BASE.physics.call(this, h);
    }
    enterSection(i) {
      const sec = this.sections[i];
      this.secNo = i; this.stageNo = i; this.sec = sec; this.spec = sec;
      const n = this.runners.filter((u) => !u.out).length;
      // Finale (Ziellinie statt Schleuse): niemand muss raus, gewertet wird die Reihenfolge im Ziel
      this.nIn = n; this.keep = sec.placeholder || sec.fin ? n : Math.min(sec.keep, n); this.needOut = n - this.keep;
      this.outHere = 0; this.placeCount = 0; this.closeT = -1; this.releaseT = -1;
      this.secT = this.t; this.secRt = this.world.t; this.final = !!sec.fin; this.winnerT = -1; this.winner = -1;
      this.sampleNo = -1; for (const u of this.runners) u.hist = [];  // Ränge der letzten 2 s (für `+n PLACES!`)
      for (const g of this.grabbers) if (g.secNo === i) g.arm(this.world.t);
      for (const g of this.triggers) if (g.secNo === i) g.arm(this.world.t);
      this.hurryT = -1;
      this.holdT = -1; this.holdAllT = -1; this.holdOpen = false;      // Starttor im Abschnitt (Finale: FINAL SPRINT)
      this.trapsClosed = this.needOut === 0;
      if (this.trapsClosed) this.closeTrapsOf(sec);
      if (sec.placeholder) this.endAt = this.t + this.R.endHold;
      else this.chapterLog.push({ t: i === 0 ? this.introT : this.t, title: `Stage ${i + 1}: ${titleCase(sec.title)}` });
      this.emit('stage', this.camX(), this.camY(), i, -1);
    }
    closeTrapsOf(sec) {
      const els = this.stage.elements.slice(sec.els[0], sec.els[1]);
      for (const el of els) if (el.closeTraps) el.closeTraps(this.world.t);
      return els.some((el) => el.closeTraps);
    }

    // ------------------------------------------------------------ Schritt
    stepOnce() {
      const dt = this.dt;
      switch (this.phase) {
        case 'intro':
          if (this.phaseT < this.introT) break;
          this.setPhase('ready');
          // falls through: Der erste Schritt der Vorbereitung rechnet schon, wie ohne Flug
        case 'ready':
          this.physics(dt);
          if (this.phaseT >= this.R.ready) {
            this.stage.start.gate.setOpen(this.world.t, true);
            this.emit('gate', this.stage.start.x, this.stage.start.y, 0, -1);
            this.raceStart = this.world.t; this.setPhase('race');
          }
          break;
        case 'race': {
          const rate = this.slowRate();
          this.physics(dt * rate);
          this.raceLogic(dt * rate);
          break;
        }
        default: break;
      }
      if (this.tone !== 'classic') this.cueNotes();
      this.camera(dt);
      this.t += dt; this.step++; this.phaseT += dt;
    }
    /** Klänge zu neuen Meldungen (cues.js). Liest die Meldungen nur; Klang-Ereignisse zählen nicht zum Zustands-Hash. */
    cueNotes() {
      for (; this.cueN < this.notes.length; this.cueN++) {
        const n = this.notes[this.cueN], types = this.kit ? EBS.MarbleKit.cuesOf(n) : [EBS.KnockoutCues.cueOf(n)];
        for (const type of types) if (type) this.emit(type, n.x === undefined ? this.camX() : n.x, n.y === undefined ? this.camY() : n.y, 0, n.rid === undefined ? -1 : n.rid);
      }
    }
    setPhase(p) { this.phase = p; this.phaseT = 0; }

    raceLogic(h) {
      const sec = this.sec, sch = sec.sch, fin = sec.fin, rt = this.world.t, R = this.r;
      for (const u of this.runners) {
        const m = u.pm;
        if (!m.active) continue;
        if (u.out) {
          // Ausgeschiedene: verschwinden in der Grube OUT, am Rand der Welt oder unter ihrer Klappe; Gefangene (jailed)
          // bleiben im Gefängnis liegen
          if (!u.jailed && (u.hatchT >= 0 ? m.y > u.hy + 3 * R : this.inKill(m) || this.outside(m))) m.active = false;
          continue;
        }
        // Ankunft: Kreuzung der Lichtschranke im Becken
        if (!u.finished && sch && m.collide) {
          const s = sch.sense, f = crossing(m.px, m.py, m.x, m.y, s.ax, s.ay, s.bx, s.by);
          if (f >= 0) {
            if (this.closeT >= 0) { this.hatch(u, 'late'); continue; }   // erst nach dem Schließen hineingefallen (selten)
            u.finished = true; u.finishT = rt - h + f * h; u.place = ++this.placeCount;
            this.emit('finish', m.x, m.y, u.place, Math.min(11, u.place - 1)); this.phew(u);
          }
        } else if (!u.finished && fin && m.collide) {
          // Ziel im Finale: Kreuzung der Ziellinie (Zeit genau interpoliert)
          const s = fin.sense || fin, f = crossing(m.px, m.py, m.x, m.y, s.ax, s.ay, s.bx, s.by);
          if (f >= 0) {
            // Jagd-Rennen: Sind schon escape Murmeln durch, holt der Jäger jede weitere an der Linie
            if (this.hunt && this.placeCount >= this.hunt.escape) { this.huntCatch(u); continue; }
            this.arrive(u, rt - h + f * h);
          }
        }
        if (!u.finished) {
          this.progress(u);
          const v2 = m.vx * m.vx + m.vy * m.vy;
          if (u.prog > u.best + RULES.stuckMin) { u.best = u.prog; u.idle = 0; }
          else if (m.collide && m.zone < 0 && v2 < RULES.stillSpeed * RULES.stillSpeed && !this.waiting(m) && !this.calmAt(m)) u.idle += h;
          if (m.collide && u.idle > RULES.stuckWindow * (u.nudges + 1) && u.nudges < 3) {
            // Liegt sie schon im Becken, nur oben auf den anderen über der Lichtschranke (das Becken ist voll, weil
            // genau so viele übrig sind, wie weiterkommen), zählt sie als angekommen statt einen Stoß zu bekommen.
            // Läufe ohne Stoß ändert das nicht.
            if (sch && this.closeT < 0 && this.inBasin(m)) {
              u.finished = true; u.finishT = rt; u.place = ++this.placeCount;
              this.emit('finish', m.x, m.y, u.place, Math.min(11, u.place - 1)); this.phew(u);
            } else { u.nudges++; this.nudge(u); }
          }
          if (m.collide && u.idle > RULES.stuckOut) { this.stats.stuck++; this.hatch(u, 'stuck'); continue; }
        }
        // backT (T5): Wer gerade aus der Zelle zurückkommt, liegt noch in deren Grube und fällt erst hinaus
        if ((this.inKill(m) && !(u.backT >= 0 && this.t - u.backT < 1.5)) || this.outside(m)) this.fell(u);
      }
      if (this.grabbers.length) this.grabLogic();
      if (this.freezers.length) this.freezeLogic();
      if (this.chasers.length) this.chaseLogic(h);
      if (this.sparkPlan) this.sparkLogic();
      if (this.hunt) this.huntLogic(h);
      for (const el of this.ticks) el.tick(this, h);
      if (this.jumpers.length) this.jumpLogic(h);
      if (this.claws.length) this.clawLogic(h);
      if (this.cupsF.length) this.cupsLogic(h);
      if (this.doors.length) this.doorLogic(h);
      if (this.ices.length) this.iceLogic(h);
      if (this.triggers.length || this.level.sections[this.secNo].hurry) this.triggerLogic();
      if (this.backs.length) this.backLogic();
      if (this.wheels.length) this.ferrisLogic();
      if (this.stickies.length) this.stickyLogic();
      if (this.areas.length) this.areaLogic();
      this.ranking();
      this.headlines();
      if (sec.hold && !this.holdOpen) this.holdGate();
      if (sch && this.closeT < 0) {
        if (this.placeCount >= this.cut) this.close();
        else if (rt - this.secRt > RULES.stageLimit) { this.stats.timeUp++; this.close(); }
        else this.checkSlow();
      }
      if (fin && this.winnerT < 0) {
        if (rt - this.secRt > RULES.stageLimit) { this.stats.timeUp++; this.endAt = this.t; }
        else this.checkSlowFinal();
      }
      // Podest: kommen Platz 2 oder 3 nicht an, steht es spätestens 10 s nach dem Sieg mit denen, die da sind
      if (fin && this.R.podium && this.winnerT >= 0 && this.podiumT < 0 && this.t > this.winnerT + 10) this.startPodium();
      if (this.podiumT >= 0 && !this.podiumOn && this.t >= this.podiumT) {
        this.podiumOn = true;
        this.emit('podium', this.camX(), this.camY(), 0, this.podium[0]);
      }
      if (sch && this.closeT >= 0 && this.releaseT < 0 && this.t >= this.closeT + this.R.release) this.release();
      // Nachzügler, die lange nach dem Schließen noch unterwegs sind, verschwinden durch eine Klappe
      if (this.closeT >= 0) for (const u of this.runners) if (u.late && u.hatchT < 0 && u.pm.active && this.t > this.closeT + this.R.lateMax) this.hatch(u, 'late');
      // lateAny (R44, Regel im Level): auch Nachzügler früherer Abschnitte. Wer bei der Freigabe noch in einer Drehbühne
      // steckte, rollte sonst als Ausgeschiedene weiter bis auf die Zielgerade und blockierte dort das Feld.
      if (this.R.lateAny) for (const u of this.runners) if (u.late && u.hatchT < 0 && u.pm.active && this.t > u.lateT + this.R.lateMax) this.hatch(u, 'late');
      if (this.endAt >= 0 && this.t >= this.endAt) this.setPhase('end');
    }
    /** Liegt die Murmel im Becken der Schleuse (zwischen den Wänden, unter der Öffnung, über der Lichtschranke)? */
    inBasin(m) {
      const sch = this.sec.sch, s = sch.sense;
      return m.x > s.ax && m.x < s.bx && m.y > Math.min(sch.ey, sch.fy) && m.y <= s.ay;
    }
    /** Wartet die Murmel vor einem geschlossenen Starttor? (Dann zählt Stillstand nicht als Hängen.) */
    waiting(m) {
      const hd = this.sec.hold;
      return !!hd && !this.holdOpen && m.x > hd.x0 && m.x < hd.x1 && m.y > hd.y0 && m.y < hd.y1;
    }
    /** Warteplatz eines Bausteins (el.calm, Rechteck): Wer dort liegt, wartet gewollt (Mulden der Wippe) und bekommt
     *  keinen Stoß. Ohne solche Bausteine ist die Liste leer, ältere Level laufen gleich. */
    calmAt(m) {
      for (const z of this.calms) if (m.x > z.x0 && m.x < z.x1 && m.y > z.y0 && m.y < z.y1) return true;
      return false;
    }
    /** Starttor: öffnet settle Sekunden, nachdem alle im Rennen davor warten, spätestens wait Sekunden nach der
     *  Ersten. Dazu die Einblendung FINAL SPRINT. */
    holdGate() {
      const hd = this.sec.hold, live = this.runners.filter((u) => !u.out && !u.finished && u.pm.active);
      const n = live.filter((u) => this.waiting(u.pm)).length;
      if (n && this.holdT < 0) this.holdT = this.t;
      if (n && n === live.length && this.holdAllT < 0) { this.holdAllT = this.t; this.notes.push({ kind: 'sprint', t: this.t }); }
      // maxLive (J9 Duell): Das Tor wartet, bis höchstens maxLive übrig sind (das Feuer holt die Hinteren der Schlange),
      // und öffnet settle nach dem letzten Fang; wait bleibt die Grenze
      const full = hd.maxLive ? this.runners.filter((u) => !u.out).length > hd.maxLive : false;
      const from = hd.maxLive && this.hunter ? Math.max(this.holdAllT, this.hunter.lastT) : this.holdAllT;
      if ((this.holdAllT >= 0 && !full && this.t >= from + hd.settle) || (this.holdT >= 0 && this.t >= this.holdT + hd.wait)) {
        this.holdOpen = true; hd.gate.setOpen(this.world.t, true);
        this.emit('gate', hd.gate.x, hd.gate.y, 1, -1);
        if (this.holdAllT < 0) this.notes.push({ kind: 'sprint', t: this.t });
      }
    }
    inKill(m) {
      if (!m.collide) return false;
      for (const p of this.killPits) if (m.x > p.x0 && m.x < p.x1 && m.y > p.y0 + p.depth && m.y < p.y1) return true;
      return false;
    }
    outside(m) { const b = this.bounds, R = this.r; return m.y > b.y1 + 3 * R || m.x < b.x0 - 4 * R || m.x > b.x1 + 4 * R; }

    /** Becken voll (oder Zeit um): Deckel zu, alle Übrigen sind raus und rollen über den Deckel ins Aus. */
    close() {
      const sch = this.sec.sch;
      this.closeT = this.t; sch.close(this.world.t);
      this.emit('gate', sch.fx, sch.mouthY, 0, -1);
      const late = this.runners.filter((u) => !u.out && !u.finished).sort((a, b) => b.prog - a.prog);
      const lastIn = this.runners.filter((u) => u.finished && !u.out).sort((a, b) => b.place - a.place)[0];
      // Schnittkampf: wie weit lag die Erste draußen hinter der Letzten drinnen (in Murmeln Ideallinie)?
      if (lastIn && late.length) this.cuts.push({ sec: this.secNo, gap: (this.sec.p1 - late[0].prog) / (2 * this.r), t: this.t });
      late.forEach((u, i) => { u.out = true; u.late = true; u.lateT = this.t; this.markOut(u, 'late', i > 0); });
      if (late.length) this.emit('knockout', late[0].pm.x, late[0].pm.y, 0, late[0].rid);
      this.ranking();
    }
    /** Zieleinlauf im Finale (t in Bahnzeit). Platz 1 ist Sieger; liegt Platz 2 weniger als 0,3 s dahinter, gibt es
     *  die Einblendung PHOTO FINISH. Ohne Podest endet das Video endHold Sekunden nach dem Sieg; mit Podest (Langvideo)
     *  erscheint es podiumDelay Sekunden nach Platz 3 und steht podium Sekunden. */
    arrive(u, t) {
      const m = u.pm;
      u.finished = true; u.finishT = t; u.place = ++this.placeCount;
      this.emit('finish', m.x, m.y, u.place, Math.min(11, u.place - 1));
      if (u.place === 1) {
        this.winner = u.rid; this.winnerT = this.t; this.winnerRt = t;
        if (!this.R.podium) this.endAt = this.t + this.R.endHold;
        this.emit('winner', m.x, m.y, 1, u.rid); this.notes.push({ kind: 'winner', t: this.t, rid: u.rid });
        this.chapterLog.push({ t: this.t, title: 'Winner' });
      } else if (u.place === 2) {
        const gap = t - this.winnerRt;
        this.finalGap = gap;
        if (gap < 0.3) this.notes.push({ kind: 'photo', t: this.t, gap });
      }
      if (this.R.podium && this.podiumT < 0 && u.place >= Math.min(3, this.nIn)) this.startPodium();
    }
    /** Podest mit den ersten drei im Ziel (Plätze aus der Zielreihenfolge). */
    startPodium() {
      const top = this.runners.filter((u) => u.finished && !u.out).sort((a, b) => a.place - b.place).slice(0, 3);
      this.podium = top.map((u) => u.rid);
      this.podiumT = this.t + this.R.podiumDelay; this.endAt = this.podiumT + this.R.podium;
      this.chapterLog.push({ t: this.podiumT, title: 'Podium' });
    }
    /** Zeitlupe im Finale: die beiden Ersten liegen kurz vor dem Ziel weniger als slowGapFinal auseinander.
     *  rules.slowFinal false (R44, THE AVALANCHE, Wunsch des Nutzers): keine Zeitlupe im Finale, dafür Konfetti. */
    checkSlowFinal() {
      if (this.cfg.slowmo === 'off' || this.R.slowFinal === false || this.placeCount > 0) return;
      const live = this.runners.filter((u) => !u.out && !u.finished).sort((a, b) => b.prog - a.prog);
      if (live.length < 2) return;
      const [a, b] = live, end = this.sec.p1, D = RULES.slowZone * 2 * this.r;
      const va = Math.sqrt(a.pm.vx * a.pm.vx + a.pm.vy * a.pm.vy) + 1;
      if (end - a.prog < D && end - b.prog < D && (a.prog - b.prog) / va < RULES.slowGapFinal) this.triggerSlow('final');
    }
    /** Freigabe: Boden auf, das Feld fällt in den nächsten Abschnitt. */
    release() {
      const sch = this.sec.sch;
      this.releaseT = this.t; sch.release(this.world.t);
      this.emit('gate', sch.cx, sch.floorY, 1, -1);
      // Jeder Abschnitt beginnt mit der Grundmaske: Nach einer Trommel (Zone) stießen die Murmeln sonst auch mit den
      // Ringen des nächsten Ringausbruchs zusammen und blieben außen auf ihnen liegen, statt von vorn hineinzufallen.
      for (const u of this.runners) if (!u.out) { u.finished = false; u.place = 0; u.idle = 0; u.best = u.prog; u.pm.mask = 1; u.pm.zone = -1; }
      if (this.secNo + 1 < this.sections.length) this.enterSection(this.secNo + 1);
      this.ranking();
    }
    fell(u) {
      // Gefängnis (R44, Grube mit jail): Wer dort hineinfällt, ist raus, bleibt aber im Spiel und liegt sichtbar auf
      // dessen Grund. Sie wechselt auf Ebene 4 (nur Gefängnis-Wände und andere Murmeln): Sonst schlug eine Klappe beim
      // Schließen sie zurück auf den Boden, und sie rollte als Ausgeschiedene weiter. Sonst verschwindet die Murmel wie bisher.
      const m = u.pm, jail = this.killPits.some((p) => p.jail && m.x > p.x0 && m.x < p.x1 && m.y > p.y0 + p.depth && m.y < p.y1);
      if (jail) { u.jailed = true; u.jailT = this.t; m.mask = 4; } else m.active = false;
      if (u.out) return;
      // Murmel-Liga T1: Eine Grube kann ihren Grund selbst nennen (o.how, zum Beispiel 'moat'); sonst wie bisher 'fell'
      const pit = this.killPits.find((p) => p.how && m.x > p.x0 && m.x < p.x1 && m.y > p.y0 + p.depth && m.y < p.y1);
      u.fell = true; u.out = true; this.markOut(u, pit ? pit.how : 'fell');
      this.emit('knockout', m.x, m.y, 1, u.rid);
      this.hazardCap();
    }
    /** trapsAt (R44, je Abschnitt in der Level-Beschreibung): Die Fallen schließen schon nach so vielen Stürzen, der
     *  Rest wird an der Schleuse entschieden. Ohne Angabe wie bisher erst, wenn genug raus sind. Seit T2 zählt jedes
     *  Aus durch eine Gefahr mit (Sturz, Greifer). */
    hazardLeft() { return Math.min(this.level.sections[this.secNo].trapsAt || this.needOut, this.needOut) - this.outHere; }
    hazardCap() {
      if (this.hazardLeft() <= 0 && !this.trapsClosed) {
        this.trapsClosed = true;
        if (this.closeTrapsOf(this.sec)) { this.emit('traps', this.camX(), this.camY(), 0, -1); this.notes.push({ kind: 'traps', t: this.t }); }
      }
    }
    /** J2 PHEW! (Murmel-Liga, Gags): Wer den letzten freien Platz einer Schleuse nimmt, wird gemeldet. Nur für die
     *  Anzeige; Meldungen gehören nicht zum Zustands-Hash. */
    phew(u) {
      if (this.level.gags && this.cut > 1 && u.place === this.cut) this.notes.push({ kind: 'phew', rid: u.rid, t: this.t, x: u.pm.x, y: u.pm.y });
    }
    /** U1 STICKY (Murmel-Liga): Auf einem klebrigen Fleck wird das Tempo jeder Murmel gedeckelt. */
    stickyLogic() {
      for (const g of this.stickies) {
        for (const u of this.runners) {
          const m = u.pm;
          if (!m.active || !m.collide || !g.on(m.x, m.y)) continue;
          const v = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
          if (v > g.max) { const k = g.max / v; m.vx *= k; m.vy *= k; }
          if (!u.out && !u.finished && this.phase === 'race' && this.t - g.lastT > g.every) {
            g.lastT = this.t; this.notes.push({ kind: 'bad', what: g.label, rid: u.rid, t: this.t, x: m.x, y: m.y });
          }
        }
      }
    }
    /** T3 Zonen (Murmel-Liga): Die Physik der Zone wirkt im Kern (physics.js); hier nur die Meldung, höchstens alle
     *  every Sekunden eine Murmel, die gerade in der Zone liegt (m.area aus dem letzten Teilschritt). */
    areaLogic() {
      if (this.phase !== 'race') return;
      for (const g of this.areas) {
        if (this.t - g.lastT <= g.every) continue;
        const u = this.runners.find((q) => !q.out && !q.finished && q.pm.active && q.pm.collide && q.pm.area === g.z);
        if (!u) continue;
        // Zonen mit gleicher Meldung teilen sich die Pause (sonst eine Karte je Klecks)
        for (const q of this.areas) if (q.report.label === g.report.label) q.lastT = this.t;
        this.notes.push({ kind: g.report.kind, what: g.report.label, rid: u.rid, t: this.t, x: u.pm.x, y: u.pm.y });
      }
    }
    /** Gondel-Arten am Riesenrad (Murmel-Liga): Meldung, wenn unter jemandem die Falltür aufgeht (TRAPDOOR, Pech) oder
     *  die goldene Gondel ausschüttet (GOLD CAR, Glück). Nur Meldungen; die Physik macht das Rad selbst. */
    ferrisLogic() {
      if (this.phase !== 'race' || this.closeT >= 0) return;
      const d = 2 * this.r, t = this.world.t;
      for (const g of this.wheels) {
        if (g.secNo !== this.secNo) continue;
        for (const b of g.bodies) {
          const k = b.kind === 'trap' ? g.trapOpen(b.a0, t) : b.kind === 'gold' ? g.dumping(b.a0, t) : 0;
          if (k < 0.3) continue;
          for (const u of this.runners) {
            const m = u.pm;
            if (u.out || u.finished || !m.active || Math.abs(m.x - b.x) > g.cw / 2 + 0.3 * d || m.y > b.y + 0.8 * d || m.y < b.y - 1.6 * d) continue;
            if (this.t - (u.luckT >= 0 ? u.luckT : -9) < 2) continue;
            u.luckT = this.t;
            this.notes.push({ kind: b.kind === 'trap' ? 'bad' : 'luck', what: b.kind === 'trap' ? 'TRAPDOOR' : 'GOLD CAR', rid: u.rid, t: this.t, x: m.x, y: m.y });
          }
        }
      }
    }
    /** T5 Rückkehr (Murmel-Liga): SECOND CHANCE (release) und Glücks-Stellen, die nur melden (luckspot). */
    backLogic() {
      if (this.phase !== 'race' || this.closeT >= 0) return;
      for (const g of this.backs) {
        if (g.secNo !== this.secNo) continue;
        const inside = (m) => m.x > g.x0 && m.x < g.x1 && m.y > g.y0 && m.y < g.y1;
        if (g.type === 'luckspot') {
          // max: höchstens so viele Meldungen je Abschnitt; gezählt wird in den Meldungen selbst (kein eigener Zustand)
          let left = g.max ? g.max - this.notes.filter((q) => q.what === g.label && q.t >= this.secT).length : Infinity;
          for (const u of this.runners) {
            if (left <= 0) break;
            if (u.out || u.finished || !u.pm.active || !inside(u.pm) || this.t - (u.luckT >= 0 ? u.luckT : -9) < g.cool) continue;
            if (g.up && u.pm.vy > -g.up) continue;
            u.luckT = this.t; this.notes.push({ kind: g.note || 'luck', what: g.label, rid: u.rid, t: this.t, x: u.pm.x, y: u.pm.y }); left--;
          }
          continue;
        }
        if (g.openAt >= 0) continue;
        const u = this.runners.find((q) => q.jailed && q.out && inside(q.pm) && this.t - q.jailT >= g.delay);
        if (!u) continue;
        g.openAt = this.world.t; g.rid = u.rid;
        this.comeBack(u, g.label);
      }
    }
    /** Gegenstück zu markOut: Eine Ausgeschiedene ist wieder im Rennen. Die Quote des Abschnitts bleibt gleich; an der
     *  Schleuse ist also ein Platz weniger frei, als Murmeln unterwegs sind. Die alte Aus-Meldung bleibt stehen. */
    comeBack(u, title) {
      const M = this.roster[u.rid], m = u.pm;
      M.alive = true; M.outStage = -1; M.how = ''; this.outHere--;
      this.outList = this.outList.filter((rid) => rid !== u.rid);
      u.out = false; u.jailed = false; u.fell = false; u.late = false; u.idle = 0; u.best = 0; u.backT = this.t;
      m.mask = 1; m.active = true; m.collide = true;
      this.notes.push({ kind: 'luck', what: 'IS BACK', back: true, rid: u.rid, t: this.t, x: m.x, y: m.y });
      this.notes.push({ kind: 'event', title: title || 'SECOND CHANCE!', what: `${M.name} IS BACK!`, id: 'back', rid: u.rid, t: this.t, x: m.x, y: m.y });
      this.emit('finish', m.x, m.y, 1, 0);
    }
    /** T4 Auslöser (Murmel-Liga): Kiste und Zeit-Ereignisse; dazu HURRY UP! (sections[i].hurry = Faktor): Sind nur noch
     *  zwei Plätze frei, laufen alle Teile des Abschnitts, die es können (warpable), bis zum Schluss schneller. */
    triggerLogic() {
      const rt = this.world.t, sec = this.sec;
      if (this.phase !== 'race' || this.closeT >= 0) return;
      const speed = (type, k, dur) => { for (const el of this.stage.elements.slice(sec.els[0], sec.els[1])) if (el.setWarp && (!type || el.type === type)) el.setWarp(rt, k, dur); };
      for (const g of this.triggers) {
        if (g.secNo !== this.secNo || g.t0 < 0) continue;
        if (g.firedAt >= 0 && !(g.again && rt - g.firedAt >= g.again)) continue;   // again: Druckplatte (Charge C)
        let who = null;
        if (g.on === 'time') { if (rt - g.t0 < g.at) continue; }
        else {
          who = this.runners.find((u) => !u.out && !u.finished && u.pm.active && u.pm.collide && u.pm.x > g.x0 && u.pm.x < g.x1 && u.pm.y > g.y0 && u.pm.y < g.y1);
          if (!who) continue;
        }
        g.firedAt = rt;
        if (g.again) g.count++;
        const e = g.effect || {};
        if (e.target) speed(e.target, e.k, e.dur);
        if (e.close) for (const el of this.stage.elements.slice(sec.els[0], sec.els[1])) if (el.type === e.close && el.closeTraps) el.closeTraps(rt);
        if (!g.again || g.count === 1) this.notes.push({ kind: 'event', what: e.text || '', title: g.title, id: e.id || '', rid: who ? who.rid : -1, t: this.t, x: g.x, y: g.y });
        this.emit('gate', g.x, g.y, 1, who ? who.rid : -1);
      }
      const hurry = this.level.sections[this.secNo].hurry;
      if (hurry && this.hurryT < 0 && sec.sch && this.placeCount > 0 && this.cut - this.placeCount <= 2) {
        this.hurryT = this.t; speed(null, hurry, 60);
        this.notes.push({ kind: 'event', what: 'HURRY UP!', title: '', id: 'hurry', rid: -1, t: this.t, x: this.camX(), y: this.camY() });
      }
    }
    /** T2 Greifer (Murmel-Liga): Kuckuck (mode 'out') und Rohr (mode 'carry'). Läuft nach der Physik und überschreibt
     *  die Lage der gepackten Murmel; sie stößt so lange nicht (collide aus) und zählt darum nicht als festsitzend. */
    grabLogic() {
      const rt = this.world.t, live = this.phase === 'race' && this.closeT < 0;
      for (const g of this.grabbers) {
        if (g.heldRid >= 0) {
          const u = this.runners.find((x) => x.rid === g.heldRid), m = u.pm, k = Math.min(1, (rt - g.heldT) / g.dur);
          if (g.mode === 'carry') {
            // Die ersten 15 % zieht es sie vom Ort der Berührung in den Eingang, dann den Weg entlang
            const [px, py] = g.at(k), f = Math.min(1, k / 0.15);
            m.x = g.hx + (px - g.hx) * f; m.y = g.hy + (py - g.hy) * f; m.vx = 0; m.vy = 0;
            if (k >= 1) { m.collide = true; m.vx = g.out[0]; m.vy = g.out[1]; u.carried = false; g.heldRid = -1; g.readyAt = rt + g.cool; }
          } else if (k < 1 || !g.away) {
            const s = g.spots[g.heldSpot], e = k * k * (3 - 2 * k);
            m.x = g.hx + (s[0] - g.hx) * e; m.y = g.hy + (s[1] - g.hy) * e; m.vx = 0; m.vy = 0;
            if (k >= 1) { m.active = false; g.heldRid = -1; }
          } else {
            // Charge B: danach den Weg away entlang (zur Preiskiste, nach oben, durch den Schlauch), dann weg
            const q = (rt - g.heldT - g.dur) / g.awayDur, [px, py] = g.awayAt(g.heldSpot, q);
            m.x = px; m.y = py; m.vx = 0; m.vy = 0;
            if (q >= 1) { m.active = false; g.heldRid = -1; }
          }
          continue;
        }
        if (!live || g.secNo !== this.secNo || g.t0 < 0) continue;
        let si = 0;
        if (g.mode === 'out') {
          const k = Math.floor((g.tau(rt) - g.t0 - g.phase) / g.period);
          if (k <= g.lastK) continue;
          g.lastK = k;                                             // genau ein Zugriff je Takt
          if (k < 0 || g.closedAt >= 0 || g.count >= g.max || this.hazardLeft() <= 0) continue;
          si = g.order[k % g.order.length];
        } else if (rt < g.readyAt) continue;
        const s = g.spots[si];
        let best = null, bd = g.reach * g.reach;
        for (const u of this.runners) {
          const m = u.pm;
          if (u.out || u.finished || u.carried || !m.active || !m.collide) continue;
          const d2 = (m.x - s[0]) * (m.x - s[0]) + (m.y - s[1]) * (m.y - s[1]);
          if (d2 < bd) { bd = d2; best = u; }
        }
        if (!best) continue;
        const m = best.pm;
        g.count++; g.heldRid = best.rid; g.heldT = rt; g.heldSpot = si; g.hx = m.x; g.hy = m.y; m.collide = false;
        if (g.mode === 'out') {
          best.out = true; best.grabbed = true; this.markOut(best, g.how);
          this.emit('knockout', m.x, m.y, 2, best.rid);
          this.hazardCap();
        } else {
          best.carried = true; best.idle = 0;
          if (!g.silent) this.notes.push({ kind: g.note || 'luck', what: g.label || 'SHORTCUT', rid: best.rid, t: this.t, x: m.x, y: m.y });
          this.emit('bumper', m.x, m.y, 0.6, best.rid);
        }
      }
    }
    /** T6 Verwandlung (Murmel-Liga, Charge D, FREEZE RAY): Blitzt der Strahl, wird die erste Murmel auf seinem Weg zum
     *  Eisblock, höchstens eine je Blitz. Sie ist raus (FROZEN SOLID) und verschwindet aus der Physik; an ihrer Stelle
     *  liegt ein fester Kreis gleicher Größe, an dem andere abprallen. Gibt die Schleuse ihres Abschnitts frei, schmilzt
     *  er. Der Strahl wirkt nur, wo der Baustein es erlaubt (z.ok: im Feld der Höhle, fern von Wand, Pollern und Blöcken). */
    freezeLogic() {
      const rt = this.world.t;
      for (const z of this.freezers) {
        if (z.meltAt < 0 && z.count > 0 && this.secNo > z.secNo) { z.meltAt = rt; for (const b of z.bodies) b.enabled = false; }
        if (z.secNo !== this.secNo || this.phase !== 'race' || this.closeT >= 0 || z.closedAt >= 0 || z.count >= z.n || this.hazardLeft() <= 0) continue;
        if (!z.zapping(rt)) continue;
        const k = z.zapK(rt);
        if (k <= z.lastK) continue;
        const [ex, ey, ux, uy, len] = z.ray(rt), lim = this.r + z.beamR;
        let best = null, bs = len;
        for (const u of this.runners) {
          const m = u.pm;
          if (u.out || u.finished || u.carried || !m.active || !m.collide) continue;
          const dx = m.x - ex, dy = m.y - ey, s = dx * ux + dy * uy, q = dx * uy - dy * ux;
          if (s > 0 && s < bs && q < lim && q > -lim && z.ok(m.x, m.y)) { bs = s; best = u; }
        }
        if (!best) continue;
        z.lastK = k;
        const m = best.pm, i = z.count++;
        z['fx' + i] = m.x; z['fy' + i] = m.y; z['rid' + i] = best.rid; z['ft' + i] = rt; z.bodies[i].enabled = true;
        best.out = true; this.markOut(best, 'frozen');
        m.active = false; m.vx = 0; m.vy = 0;
        this.emit('knockout', m.x, m.y, 2, best.rid);
        this.hazardCap();
      }
    }
    /** Jäger (Finale F1 SNOWBALL!, finales.js): Der Ball rollt sdelay s nach der Freigabe los, erst schneller werdend
     *  bis vmax; liegt er mehr als far hinter der Letzten, mit boost mal vmax. Wen er berührt, die steckt im Ball und ist
     *  raus (SNOWBALLED). Verdecktes Drehbuch: Vor dem Sieg darf er die nächste erst ab der Zeit when[n] nach seinem
     *  Start holen, höchstens when.length, nie die Führende und nur eine je Schritt; vor Geschützten bleibt er keep
     *  dahinter. Nach dem Sieg holt er, wer noch nicht im Ziel ist. */
    chaseLogic(h) {
      const r = this.r;
      for (const z of this.chasers) {
        if (z.secNo !== this.secNo || z.endAt >= 0) continue;
        if (z.startAt < 0) {
          if (this.t - this.secT < z.delay) continue;
          z.startAt = this.t; this.emit('gate', z.chock[0], z.chock[1], 1, -1);
        }
        const R = z.R0 + z.grow * z.n, after = this.winnerT >= 0;
        let open = !after && z.n < z.when.length && this.t - z.startAt >= z.when[z.n];
        const live = [];
        let lead = null, ls = -Infinity, last = Infinity;
        for (const u of this.runners) {
          const m = u.pm;
          if (u.out || !m.active) continue;
          const s = z.proj(m.x, m.y - (z.R0 - r));
          live.push([u, s]);
          if (!u.finished && s > ls) { ls = s; lead = u; }
          if (!u.finished && s < last) last = s;
        }
        const safe = (u) => u.finished || (!after && (!open || u === lead));
        let cap = z.len;
        for (const [u, s] of live) if (safe(u)) cap = Math.min(cap, s - (R + r + z.keep));
        let v = Math.min(z.vmax, z.v + z.acc * h);
        if (last < Infinity && last - z.s > z.far) v = Math.max(v, z.vmax * z.boost);
        let s = z.s + v * h;
        if (s > cap) { s = Math.max(z.s, cap); v = (s - z.s) / h; }
        z.v = v; z.s = s;
        if (s >= z.len) { z.endAt = this.t; this.emit('gate', ...z.at(z.len), 1, -1); continue; }
        const [bx, by] = z.at(s), cy = by - (R - z.R0);
        for (const [u] of live) {
          if (safe(u) || z.n >= 4) continue;
          const m = u.pm, dx = m.x - bx, dy = m.y - cy, lim = R + 0.7 * r;
          if (dx * dx + dy * dy > lim * lim) continue;
          const i = z.n++;
          z['rid' + i] = u.rid; z['a' + i] = Math.atan2(dy, dx) - z.turn(s); z['ct' + i] = this.t;
          u.out = true; this.markOut(u, 'snowball');
          m.active = false; m.vx = 0; m.vy = 0;
          this.emit('knockout', m.x, m.y, 2, u.rid);
          open = false;
        }
      }
    }
    /** Jagd-Rennen (J1, Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 5; Baustein in levels/hunt.js). Ein Jäger holt
     *  im Takt immer die Letzte (kleinster Fortschritt auf der Ideallinie, Gleichstand: kleinere Kader-Nummer):
     *   1. Marke: warn Sekunden vor dem Fang bekommt die Letzte die Marke. Liegt eine andere stable Sekunden lang hinten,
     *      springt die Marke auf sie (so fällt keine Murmel in der Luft über einer Lücke kurz auf).
     *   2. Fang zum Takt (next). Der erste kommt first Sekunden nach dem Start, danach rechnet das Gummiband den Takt
     *      aus dem Stand: Reststrecke der Führenden durch ihr mittleres Tempo ist die Restzeit; die noch fälligen Fänge
     *      verteilen sich gleichmäßig auf fit mal diese Zeit, begrenzt auf das 0,6- bis 1,6-Fache von beat.
     *   3. Sofort-Fang: Wer behind Sekunden hinter dem Jäger liegt, ist dran, wenn seit dem letzten Fang gapMin vergangen ist.
     *   4. Die Führende ist nie dran; sind nur noch escape übrig, fängt er nicht mehr.
     *   5. Ende: Sind escape durch den Ausgang, holt er den Rest im Abstand rest.
     *  Der Jäger selbst ist eine Stelle s auf der Ideallinie: keep d hinter der Letzten, beim Sprung zum Fang bis zur
     *  Markierten; er fährt nie zurück. Alles rechnet nur mit dem Zustand (reproduzierbar, sicherbar). */
    huntLogic(h) {
      // own (J11 SNAKE PIT): Der Baustein des Levels führt die Jagd selbst (tick), hier läuft nichts
      if (this.hunt.own) return;
      const z = this.hunter, H = this.hunt, t = this.t, d = 2 * this.r, end = this.sec.p1;
      const live = [];
      let alive = 0;
      for (const u of this.runners) { if (u.out) continue; alive++; if (!u.finished && u.pm.active) live.push(u); }
      live.sort((a, b) => a.prog - b.prog || a.rid - b.rid);                  // die Letzte zuerst
      const lead = live.length ? live[live.length - 1] : null;
      if (z.t0 < 0) { z.t0 = t; z.next = t + H.first; z.p0 = lead ? lead.prog : 0; }
      // storm: Jäger mit waagerechter Kante ey (Gewitterwolke J2, Brandrand J9)
      // duel (J9): Bis das Tor vor dem Ausgang aufgeht, plant das Gummiband nur bis auf duel Murmeln (das Duell)
      const ended = this.placeCount >= H.escape, need = alive - (H.duel && this.sec.hold && !this.holdOpen ? H.duel : H.escape), storm = H.kind === 'storm' || H.kind === 'burn';
      const lava = H.kind === 'lava';                                         // J10: Linie von unten, steigt
      const byRid = (rid) => live.find((u) => u.rid === rid) || null;
      let mk = z.mark >= 0 ? byRid(z.mark) : null;
      if (z.mark >= 0 && !mk) { z.mark = -1; z.cand = -1; }
      // Takt: bis zur Marke aus dem Gummiband neu, danach fest
      if (!ended && z.mark < 0 && z.n > 0 && need > 0 && lead) {
        const run = t - z.t0, v = run > 1 ? (lead.prog - z.p0) / run : 0;
        let beat = H.beat;
        if (v > 1) beat = (t - z.lastT + H.fit * Math.max(0, end - lead.prog) / v) / need;
        beat = Math.max(0.6 * H.beat, Math.min(1.6 * H.beat, beat));
        z.beat = beat; z.next = Math.max(z.lastT + beat, z.lastT + H.gapMin, t + H.warn);
      }
      // Marke
      if (!ended && need > 0 && live.length >= 2 && t >= z.next - H.warn - 1e-9) {
        const last = live[0];
        if (!mk) {
          z.mark = last.rid; z.markT = t; z.cand = -1; mk = last;
          // Ton (J2): weiches Grollen, wenn die Wolke sich eine aussucht (nur Klang, zählt nicht zum Zustand)
          // J9: leises Knistern, wenn das Feuer sich eine aussucht
          if (storm && this.tone !== 'classic') this.emit(H.kind === 'burn' ? 'cue_crackle' : 'cue_rumble', last.pm.x, z.ey, 0, last.rid);
          // J10: tiefes, weiches Blubbern, wenn die Lava sich eine aussucht
          if (lava && this.tone !== 'classic') this.emit('cue_bubble', last.pm.x, z.ey, 0, last.rid);
        }
        else if (last !== mk) {
          if (z.cand !== last.rid) { z.cand = last.rid; z.candT = t; }
          else if (t - z.candT >= H.stable - 1e-9) { z.mark = last.rid; z.markT = t; z.cand = -1; z.jumps++; mk = last; }
        } else z.cand = -1;
      } else if (z.mark >= 0 && (ended || need <= 0)) { z.mark = -1; z.cand = -1; mk = null; }
      // Lage des Jägers: hinter der Letzten, beim Sprung zur Markierten
      const tail = live.length ? live[0] : null, warnK = mk ? Math.max(0, Math.min(1, 1 - (z.next - t) / H.warn)) : 0;
      const target = mk ? mk.prog - d * (H.keep * (1 - warnK) + 0.8 * warnK) : tail ? tail.prog - H.keep * d : z.s;
      const vlim = H.vmax * (mk ? H.sprint : target - z.s > 6 * d ? 1.5 : 1);
      const want = Math.max(0, Math.min(vlim, (target - z.s) * 3));
      z.v = want > z.v ? Math.min(want, z.v + H.acc * h) : Math.max(want, z.v - 2 * H.acc * h);
      z.s = Math.min(end, z.s + z.v * h);
      // Gewitterwolke (J2, Plan 6.1): waagerechte Kante edge d über der Letzten; während der Marke sinkt sie bis edgeHit d
      // über die Markierte. Sie fährt nur nach unten (steigt nie wieder), mit denselben Grenzen wie der Jäger.
      if (storm) {
        // Ist keiner mehr fällig oder die Siegerin durch, bleibt die Kante stehen (sonst sänke sie der Siegerin nach)
        const ty = ended || need <= 0 ? z.ey : mk ? mk.pm.y - d * (H.edge * (1 - warnK) + H.edgeHit * warnK) : tail ? tail.pm.y - H.edge * d : z.ey;
        const ew = Math.max(0, Math.min(H.vmax * (mk ? H.sprint : 1), (ty - z.ey) * 3));
        z.ev = ew > z.ev ? Math.min(ew, z.ev + H.acc * h) : Math.max(ew, z.ev - 2 * H.acc * h);
        z.ey += z.ev * h;
      }
      // Lava (J10, Plan Abschnitt 13): waagerechte Kante edge d unter der Letzten; während der Marke steigt sie bis edgeHit d
      // unter die Markierte. Sie fährt nur nach oben (sinkt nie), mit denselben Grenzen wie der Jäger.
      if (lava && H.steady) {
        // Nachbesserung J10 (Nutzer: gleichmäßiger, nicht ruckartig): Ziel edge d unter der Letzten, Tempo zwischen vmin und
        // vmax, Änderung höchstens acc je Sekunde; kein Sprint zur Markierten (der Fang kommt als Fontäne)
        const S = H.steady, ty = tail ? tail.pm.y + H.edge * d : z.ey;
        const ew = ended || need <= 0 ? S.vmin : Math.max(S.vmin, Math.min(S.vmax, (z.ey - ty) * S.gain));
        z.ev = ew > z.ev ? Math.min(ew, z.ev + S.acc * h) : Math.max(ew, z.ev - S.acc * h);
        z.ey -= z.ev * h;
      } else if (lava) {
        const ty = ended || need <= 0 ? z.ey : mk ? mk.pm.y + d * (H.edge * (1 - warnK) + H.edgeHit * warnK) : tail ? tail.pm.y + H.edge * d : z.ey;
        const ew = Math.max(0, Math.min(H.vmax * (mk ? H.sprint : 1), (z.ey - ty) * 3));
        z.ev = ew > z.ev ? Math.min(ew, z.ev + H.acc * h) : Math.max(ew, z.ev - 2 * H.acc * h);
        z.ey -= z.ev * h;
      }
      // Ende: der Rest im Abstand rest
      if (ended) {
        if (z.endT < 0) z.endT = t;
        if (live.length && t - z.lastT >= H.rest - 1e-9) this.huntCatch(live[0]);
        return;
      }
      // Fang zum Takt (frühestens gapMin nach dem letzten)
      if (mk && t >= z.next - 1e-9) {
        if (t - z.lastT >= H.gapMin - 1e-9) { this.huntCatch(mk); return; }
        z.next = z.lastT + H.gapMin;
      }
      // Sofort-Fang: hinter dem Jäger, nie die Führende
      if (need <= 0 || live.length < 2) return;
      for (const u of live) {
        if (u === lead) continue;
        // hinter dem Jäger: Wurm und Platzhalter auf der Ideallinie, Wolke über der Kante (Mitte der Murmel darüber)
        // Lava (J10): unter der Linie (Mitte der Murmel darunter)
        if (lava ? u.pm.y <= z.ey : storm ? u.pm.y >= z.ey : u.prog >= z.s - 0.5 * d) { u.hb = -1; continue; }
        if (u.hb < 0) u.hb = t;
        if (t - u.hb >= H.behind - 1e-9 && t - z.lastT >= H.gapMin - 1e-9) { this.huntCatch(u); return; }
      }
    }
    /** Funkenflug (J9, zweite Nachbesserung; Regel rules.hunt.spark): Ab etwa der Hälfte fliegt ab und zu ein Funke über
     *  die Brandkante hinaus. Ziel ist die Stelle, an der die Führende nach warn Sekunden wäre, plus a d auf der
     *  Ideallinie (a aus dem Plan, auch negativ). Fliegt der Funke, glimmt die Stelle vor (warn); danach ist dort life
     *  Sekunden ein Brandloch: Wer mit der Mitte näher als R d herankommt, ist raus (burned, zählt als Fang). Die
     *  Funken f >= 0 starten, wenn die Führende den Anteil f der Strecke geschafft hat (nicht mehr, sobald jemand am Tor
     *  wartet: dann zählen sie als verpufft); der letzte (f < 0) fliegt, wenn das Tor vor dem Ausgang aufgeht. Nie,
     *  wenn nur noch escape + 1 übrig sind (das Finale bleibt ein Duell); der Funke am Tor trifft bis auf escape. Alles aus Zustand und Plan. */
    sparkLogic() {
      const S = this.hunt.spark, z = this.hunter, t = this.t, d = 2 * this.r, plan = this.sparkPlan, end = this.sec.p1, E = this.hunt.escape;
      if (z.t0 < 0) return;
      const live = [];
      let alive = 0;
      for (const u of this.runners) { if (u.out) continue; alive++; if (!u.finished && u.pm.active) live.push(u); }
      // mindestens zwei fürs Finale; der Funke am Tor darf bis auf eine treffen
      // (near: nur, wenn die Nächste höchstens near d hinter der Ersten liegt, sonst rollte sie lange allein)
      const gap = () => { let p1 = -Infinity, p2 = -Infinity; for (const u of live) if (!u.out) { if (u.prog > p1) { p2 = p1; p1 = u.prog; } else if (u.prog > p2) p2 = u.prog; } return p1 - p2; };
      const open = (k) => this.placeCount < E && (alive > E + 1 || (alive > E && plan[k] && plan[k].f < 0 && gap() <= S.near * d));
      while (z.sk < plan.length && plan[z.sk].f >= 0 && this.holdT >= 0) z.sk++;          // verpufft: das Finale läuft schon
      if (z.sk < plan.length && live.length && open(z.sk)) {
        let lead = live[0];
        for (const u of live) if (u.prog > lead.prog || (u.prog === lead.prog && u.rid < lead.rid)) lead = u;
        const p = plan[z.sk], go = p.f < 0 ? this.holdOpen : (lead.prog - z.p0) / Math.max(1, end - z.p0) >= p.f;
        if (go) {
          const v = Math.sqrt(lead.pm.vx * lead.pm.vx + lead.pm.vy * lead.pm.vy);
          let s = Math.min(end - S.endGap * d, Math.max(lead.prog + 2 * d, lead.prog + v * S.warn + p.a * d));
          // nicht unter die Knöpfe rechts (xmax): dann ein Stück weiter vorn
          if (S.xmax) while (s < end - S.endGap * d && LV.pointAt(this.lv.path, s)[0] > S.xmax) s += d;
          // Lavabomben (J10): nur auf einem Boden, nicht in einer Säule mit Aufwind (okAt aus dem Level)
          if (S.okAt) while (s < end - S.endGap * d && !S.okAt(LV.pointAt(this.lv.path, s))) s += d;
          const [x, y] = LV.pointAt(this.lv.path, s), k = z.sk++;
          z['sa' + k] = t; z['sx' + k] = x; z['sy' + k] = y; z['sv' + k] = -1;
          if (this.tone !== 'classic') this.emit(this.kit ? 'kit_whoosh' : this.hunt.kind === 'lava' ? 'cue_bubble' : 'cue_crackle', x, y, 0, -1);
        }
      }
      // Brandlöcher
      const R2 = S.R * d * S.R * d;
      for (let k = 0; k < z.sk; k++) {
        const a = z['sa' + k];
        if (a < 0 || t < a + S.warn || t > a + S.warn + S.life) continue;
        const x = z['sx' + k], y = z['sy' + k];
        // Sound-Kit: dumpfer Einschlag im ersten Schritt nach der Landung (nur Klang)
        if (this.kit && t - this.dt < a + S.warn) this.emit('kit_thud', x, y, 0, -1);
        for (const u of live) {
          if (u.out || !open(k)) continue;
          const dx = u.pm.x - x, dy = u.pm.y - y;
          if (dx * dx + dy * dy > R2) continue;
          this.huntCatch(u); alive--;
          if (z['sv' + k] < 0) z['sv' + k] = u.rid;
        }
      }
    }
    /** Fang: Die Murmel ist raus (Grund je Jäger, liga.js) und verschwindet; Kader-Nummer und Zeit stehen am Jäger. */
    huntCatch(u) {
      const z = this.hunter, m = u.pm, i = z.n++;
      if (i < 24) { z['rid' + i] = u.rid; z['ct' + i] = this.t; }
      z.lastT = this.t;
      if (z.mark === u.rid) z.mark = -1;
      z.cand = -1;
      u.out = true; this.markOut(u, EBS.KnockoutHunt.KIND[z.kind].how);
      m.active = false; m.vx = 0; m.vy = 0;
      this.emit('knockout', m.x, m.y, 2, u.rid);
    }
    /** Schanze (Finale F3 FINAL JUMP, finales.js): verdecktes Drehbuch. Wer das Tor vor dem Bogen (x = gx) passiert,
     *  bekommt in dieser Reihenfolge den nächsten Platz im Plan (p0 bis p3: 0 zu kurz, 1 knapp sicher, 2 weit). Auf dem
     *  Bogen geht ihr Tempo mit gain zum Ziel-Tempo vt dieses Plans; so springt sie in den Schokoladensee, knapp über
     *  die Kante oder weit. Wer keinen Platz hat, springt, wie sie kommt. Folgt einer, die zu kurz springen soll, eine
     *  andere dichter als crowd, springt die Folgende auch zu kurz (gleiches Tempo, sie schiebt nicht); die Letzte landet
     *  immer. Wäre die Folgende schon die Letzte, tauschen die beiden ihren Plan. */
    jumpLogic(h) {
      for (const z of this.jumpers) {
        if (z.secNo !== this.secNo) continue;
        for (const u of this.runners) {
          const m = u.pm;
          if (u.out || !m.active || m.y < z.gy) continue;
          let i = -1;
          for (let k = 0; k < z.n; k++) if (z['rid' + k] === u.rid) { i = k; break; }
          if (i < 0 && z.n < 4 && m.x <= z.gx && m.px > z.gx) {
            i = z.n++; z['rid' + i] = u.rid;
            if (z['p' + i] === 0 && i < 3 && this.runners.some((w) => w !== u && !w.out && w.pm.active && w.pm.y > z.gy && w.pm.x > m.x &&
              Math.hypot(w.pm.x - m.x, w.pm.y - m.y) < z.crowd)) {
              if (i < 2) { z['p' + (i + 1)] = 0; if (z.p2 === 0 && z.p3 === 0) z.p3 = 1; }
              else { z.p2 = z.p3; z.p3 = 0; }
            }
          }
          if (i < 0 || m.x < z.xt || m.x > z.gx) continue;
          const vT = z.vt[z['p' + i]], v = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
          if (v < 1) continue;
          const f = 1 + (vT / v - 1) * Math.min(1, z.gain * h);
          m.vx *= f; m.vy *= f;
        }
      }
    }
    /** Greifautomat (Finale F6 THE CLAW, finales.js): verdecktes Drehbuch, Schritt für Schritt (ph): 0 warten, 1 über
     *  die Zielmurmel fahren, 2 senken, 3 schließen und packen, 4 heben, 5 tragen, 6 über dem Schacht loslassen, 7 fertig,
     *  8 kurz warten nach dem Abrutschen. Die ersten nSlip Griffe rutschen beim Tragen ab (bei sx), früh oder knapp vor
     *  der Glaswand; der letzte Griff kommt im Schacht an und fällt durch die Ziellinie. Ziel des ersten Griffs ist die
     *  first-te Murmel im Becken von der Glaswand aus, danach dieselbe noch einmal (same) oder die nächste am Greifer.
     *  Der Schacht liegt links (xg Glaswand, xh über dem Schacht); getragen wird nach links. Die gepackte
     *  Murmel stößt nicht (collide aus) und hängt am Griffpunkt (hx, gy). */
    clawLogic(h) {
      const r = this.r, d = 2 * r;
      for (const z of this.claws) {
        if (z.secNo !== this.secNo || z.ph === 7) continue;
        const t = this.t, held = z.rid >= 0 ? this.runners.find((u) => u.rid === z.rid) : null;
        const inBowl = (u) => !u.out && !u.finished && !u.carried && u.pm.active && u.pm.collide && u.pm.x > z.xg && u.pm.y > z.yg - d;
        const pin = () => { if (held) { const m = held.pm; m.x = z.hx; m.y = z.gy; m.vx = 0; m.vy = 0; held.idle = 0; } };
        const pick = () => {
          const bowl = this.runners.filter(inBowl);
          if (!bowl.length) return null;
          if (z.n === 0) { bowl.sort((a, b) => a.pm.x - b.pm.x || a.rid - b.rid); return bowl[Math.min(z.first, bowl.length - 1)]; }
          const same = z['same' + Math.min(1, z.n - 1)] && bowl.find((u) => u.rid === z.last);
          if (same) return same;
          const rest = bowl.filter((u) => u.rid !== z.last), list = rest.length ? rest : bowl;
          list.sort((a, b) => Math.abs(a.pm.x - z.hx) - Math.abs(b.pm.x - z.hx) || a.rid - b.rid);
          return list[0];
        };
        switch (z.ph) {
          case 0: if (t - this.secT >= z.wait) { z.ph = 1; z.t0 = t; } break;
          case 1: {
            let tg = z.tid >= 0 ? this.runners.find((u) => u.rid === z.tid) : null;
            if (!tg || !inBowl(tg)) { tg = pick(); z.tid = tg ? tg.rid : -1; }
            if (!tg) break;
            const tx = Math.max(z.xg + 1.2 * d, Math.min(z.x1 - 0.8 * d, tg.pm.x)), dx = tx - z.hx, st = z.vx * h;
            z.hx += Math.abs(dx) <= st ? dx : Math.sign(dx) * st;
            if (Math.abs(tx - z.hx) < 0.5 && t - z.t0 > 0.15) { z.ph = 2; z.t0 = t; }
            break;
          }
          case 2: {
            // Beim Senken folgt er der Zielmurmel noch (halbes Tempo) und hält auf ihrer Höhe an, sonst am Boden
            const tg = z.tid >= 0 ? this.runners.find((u) => u.rid === z.tid) : null, ok = tg && inBowl(tg);
            if (ok) {
              const tx = Math.max(z.xg + 1.2 * d, Math.min(z.x1 - 0.8 * d, tg.pm.x)), dx = tx - z.hx, st = 0.5 * z.vx * h;
              z.hx += Math.abs(dx) <= st ? dx : Math.sign(dx) * st;
            }
            const floor = z.yb - Math.abs(z.hx - z.xm) * z.k - this.T / 2 - r;
            const low = ok && Math.abs(tg.pm.x - z.hx) < d ? Math.min(floor, tg.pm.y) : floor;
            z.gy = Math.min(low, z.gy + z.down * h);
            if (z.gy >= low - 0.5) { z.ph = 3; z.t0 = t; }
            break;
          }
          case 3: {
            if (t - z.t0 < z.close) break;
            // Die Zielmurmel zuerst, wenn sie in Reichweite liegt, sonst die nächste
            let best = null, bd = z.reach * z.reach;
            for (const u of this.runners) {
              if (!inBowl(u)) continue;
              const m = u.pm, d2 = (m.x - z.hx) * (m.x - z.hx) + (m.y - z.gy) * (m.y - z.gy) - (u.rid === z.tid ? 0.5 * z.reach * z.reach : 0);
              if (d2 < bd) { bd = d2; best = u; }
            }
            if (best) {
              z.rid = best.rid; best.carried = true; best.idle = 0; best.pm.collide = false;
              this.emit('bumper', best.pm.x, best.pm.y, 0.6, best.rid);
            }
            z.ph = 4; z.t0 = t;
            break;
          }
          case 4: {
            z.gy = Math.max(z.yUp, z.gy - z.up * h); pin();
            if (z.gy <= z.yUp) {
              z.t0 = t;
              if (!held) { z.ph = 1; z.tid = -1; break; }
              const late = z['late' + Math.min(1, z.n)], top = z.xg + 0.9 * d;
              z.sx = late ? top : Math.max(top, z.hx - 0.25 * Math.max(0, z.hx - top));
              z.ph = 5;
            }
            break;
          }
          case 5: {
            const slip = z.n < z.nSlip, goal = slip ? z.sx : z.xh;
            z.hx = Math.max(goal, z.hx - z.carry * h); pin();
            if (z.hx > goal) break;
            const m = held.pm;
            m.collide = true; held.carried = false; z.rid = -1; z.t0 = t;
            if (slip) {
              // Fällt gerade hinab, wenn sie spät oder nahe der Glaswand abrutscht (sonst flöge sie über die Wand in den Schacht)
              m.vx = z['late' + Math.min(1, z.n)] || z.hx - z.xg < 3.4 * d ? 0 : -0.3 * z.carry; m.vy = 0; z.last = held.rid; z.n++; z.tid = -1; z.ph = 8;
              this.notes.push({ kind: 'bad', what: z['late' + Math.min(1, z.n - 1)] ? 'SO CLOSE' : 'SLIPPED', rid: held.rid, t, x: m.x, y: m.y });
            } else { m.vx = 0; m.vy = 0; z.win = held.rid; z.ph = 6; }
            break;
          }
          case 6: if (t - z.t0 >= z.open) z.ph = 7; break;
          case 8: if (t - z.t0 >= z.pause) { z.ph = 1; z.t0 = t; } break;
        }
      }
    }
    /** Muffinblech (Finale F5 MUSICAL CUPS, finales.js): verdecktes Drehbuch in Schritten (ph): 1 Tanz, 2 zu den
     *  Bechern, 3 Kippen, 4 zurück, 5 Tanz um den letzten Becher, 6 Duell, 7 fertig. Solange die Musik spielt, rollt
     *  das Feld als Reihe hin und her. MUSIC STOPS! (Runde 1 nach S1 s): Jede bekommt in ihrer Reihenfolge einen Becher;
     *  bei mehr Murmeln als Bechern bleibt eine Randmurmel übrig (die, bei der die Wege der anderen kürzer sind) und
     *  rollt ans nähere Ende. Ein Becher öffnet sich erst, wenn seine Murmel genau darüber steht; dann kippt das Blech
     *  zum Ende der Übrigen und sie fällt in die Schüssel. Runde 2: nur der mittlere Becher. Die Musik stoppt, sobald
     *  die Murmel pick3 (Seed, in der Reihe von links) 0,85 bis 1,6 Murmeln neben dem Becher liegt, ihre Nachbarin auf
     *  der anderen Seite etwas weiter weg (frühestens min2 nach dem Wiederanlauf). Beide stürzen hin, die Nähere bekommt
     *  ihn, die andere kommt knapp daneben zum Stehen. Kommt der Moment bis max2 nicht, stoppt sie trotzdem, und die
     *  Nähere links oder rechts gewinnt (bei gleichem Weg pick). Gelenkt wird nur das Tempo längs des Blechs. Es gewinnt,
     *  wer im letzten Becher am tiefsten sitzt. */
    cupsLogic(h) {
      const r = this.r, d = 2 * r, rt = this.world.t;
      for (const z of this.cupsF) {
        if (z.secNo !== this.secNo || z.ph >= 7) continue;
        if (z.t0 < 0) { z.t0 = rt; z.ph = 1; }
        const a = z.ang(rt), ca = Math.cos(a), sa = Math.sin(a), top = -(z.rad + r);
        const loc = (m) => { const dx = m.x - z.cx, dy = m.y - z.py; return [dx * ca + dy * sa, -dx * sa + dy * ca + z.P]; };   // Blech-Koordinaten (finales.js)
        const lx = (u) => loc(u.pm)[0], vl = (u) => u.pm.vx * ca + u.pm.vy * sa;
        const live = this.runners.filter((u) => !u.out && u.pm.active && u.pm.collide).sort((p, q) => lx(p) - lx(q) || p.rid - q.rid);
        const onTray = (u) => { const [x, y] = loc(u.pm); return Math.abs(x) < z.Lh && y > top - 0.5 * d && y < top + 0.5 * d; };
        const inCup = (u, j) => { const [x, y] = loc(u.pm); return Math.abs(x - z.cxs[j]) < z.hw && y > top + 0.5 * d; };
        // Lenken längs des Blechs: Feder zum Ziel tx (k), Dämpfung (c), Grenze der Beschleunigung (cap)
        const drive = (u, tx, k, c, cap) => {
          let acc = k * (tx - lx(u)) - c * vl(u);
          acc = acc > cap ? cap : acc < -cap ? -cap : acc;
          u.pm.vx += acc * h * ca; u.pm.vy += acc * h * sa; u.idle = 0;
        };
        const row = (tm, sp) => {
          const on = live.filter(onTray), n = on.length, c0 = z.amp * Math.min(1, (rt - tm) / 0.3) * Math.sin(2 * Math.PI * (rt - tm) / z.beat);
          on.forEach((u, i) => drive(u, c0 + (i - (n - 1) / 2) * sp, 40, 10, 1100));
          return on;
        };
        const byRid = (rid) => (rid >= 0 ? this.runners.find((u) => u.rid === rid && !u.out && u.pm.active) : null) || null;
        const ready = (u, x) => Math.abs(lx(u) - x) < 0.18 * d && Math.abs(vl(u)) < 220 && Math.abs(a) < 0.05;
        switch (z.ph) {
          case 1: {
            if (rt - z.t0 < z.S1) { row(z.t0, z.sp); break; }
            z.tS1 = rt; z.ph = 2; this.musicStops(z);
            // Zuteilung in der Reihenfolge; übrig bleiben Randmurmeln (links l, rechts der Rest)
            const C = z.cxs, n = live.length, X = live.map(lx), k = Math.min(n, C.length);
            let best = null;
            if (n > C.length) {
              for (let l = 0; l <= n - C.length; l++) {
                let cost = 0; for (let j = 0; j < C.length; j++) cost += Math.abs(X[l + j] - C[j]);
                if (!best || cost < best.cost) best = { cost, l, cups: C.map((_, j) => j) };
              }
            } else {
              const sets = k === 3 ? [[0, 1, 2]] : k === 2 ? [[0, 1], [0, 2], [1, 2]] : k === 1 ? [[0], [1], [2]] : [[]];
              for (const s of sets) { let cost = 0; s.forEach((j, i) => { cost += Math.abs(X[i] - C[j]); }); if (!best || cost < best.cost) best = { cost, l: 0, cups: s }; }
            }
            best.cups.forEach((j, i) => { z['g' + j] = live[best.l + i].rid; });
            const lost = [...live.slice(0, best.l), ...live.slice(best.l + best.cups.length)];
            z.lz = lost.length ? lost[0].rid : -1; z.side = lost.length ? (best.l > 0 ? -1 : 1) : 0;
            break;
          }
          case 2: {
            let all = true;
            for (let j = 0; j < z.cxs.length; j++) {
              const u = byRid(z['g' + j]);
              if (!u) continue;
              if (z['o' + j] < 0) { all = false; drive(u, z.cxs[j], 70, 14, 2200); if (ready(u, z.cxs[j])) z['o' + j] = rt; }
              else if (!inCup(u, j)) { all = false; drive(u, z.cxs[j], 40, 10, 1500); }
            }
            const lu = byRid(z.lz);
            if (lu) drive(lu, z.side * (z.Lh - 0.9 * d), 40, 10, 1500);
            if ((all && rt - z.tS1 >= 0.55) || rt - z.tS1 >= 1.2) { z.tTilt = rt; z.ph = z.side ? 3 : 4; if (!z.side) z.tBack = rt; }
            break;
          }
          case 3: {
            const lu = byRid(z.lz);
            if (rt - z.tTilt >= 0.45 && (!lu || rt - z.tTilt >= 1.3)) { z.tBack = rt; z.ph = 4; }
            break;
          }
          case 4: {
            if (rt - z.tBack < 0.3) break;
            z.tPop = rt; z.ph = 5;
            if (live.length === 1) this.cupsWin(z, live[0]);
            break;
          }
          case 5: {
            const on = row(z.tPop, z.sp2), u2 = rt - z.tPop, cw = z.cxs[1];
            if (u2 < z.min2) break;
            const pi = Math.min(z.pick3, on.length - 1), P = on[pi];
            let w = null, ru = null;
            if (P) {
              const dP = Math.abs(lx(P) - cw);
              for (const q of [on[pi - 1], on[pi + 1]]) {
                if (!q || (lx(P) - cw) * (lx(q) - cw) >= 0) continue;
                const dQ = Math.abs(lx(q) - cw);
                if (dP >= 0.85 * d && dP <= 1.6 * d && dQ >= dP + 0.15 * d && dQ <= 2.4 * d) { w = P; ru = q; }
              }
            }
            if (!w && u2 < z.max2) break;
            z.tS2 = rt; z.ph = 6; this.musicStops(z);
            // Ohne den Moment: die Nächste links und rechts vom Becher; liegen alle auf einer Seite, gewinnt die vordere
            const left = live.filter((u) => lx(u) < cw), right = live.filter((u) => lx(u) >= cw), lc = left[left.length - 1], rc = right[0];
            if (w) { /* Drehbuch */ } else if (lc && rc) {
              const dl = cw - lx(lc), dr = lx(rc) - cw;
              w = Math.abs(dl - dr) < 0.05 * d ? (z.pick ? rc : lc) : dl < dr ? lc : rc; ru = w === lc ? rc : lc;
            } else if (lc) { w = lc; ru = left[left.length - 2]; } else if (rc) { w = rc; ru = right[1]; }
            z.w2 = w ? w.rid : -1; z.r2 = ru ? ru.rid : -1;
            z.x2 = ru ? (lx(ru) < cw ? -1 : 1) : 0;
            break;
          }
          case 6: {
            const w = byRid(z.w2), cw = z.cxs[1];
            for (const u of live) {
              if (u === w) { if (z.q1 < 0) { drive(u, cw, 70, 14, 2200); if (ready(u, cw)) z.q1 = rt; } else drive(u, cw, 40, 10, 1500); }
              else if (u.rid === z.r2) drive(u, cw + z.x2 * (z.q1 < 0 ? 0.95 : 1.25) * d, 70, 14, 2200);   // knapp daneben, nach dem Öffnen ein Stück zurück
              else drive(u, lx(u), 0, 8, 900);
            }
            if (z.q1 < 0 && rt - z.tS2 > 1.6) z.q1 = rt;          // Notfall: Becher auf, wer hineinfällt, gewinnt
            if (z.q1 >= 0) {
              let u = null; for (const q of live) if (inCup(q, 1) && (!u || loc(q.pm)[1] > loc(u.pm)[1])) u = q;
              if (u) this.cupsWin(z, u);
            }
            break;
          }
        }
      }
    }
    /** MUSIC STOPS! als Band (wie ein Ereignis), mit Klang. */
    /** Eisscholle (Finale F7 THIN ICE, finales.js): verdecktes Drehbuch. Ab der Landung der Ersten (t0) schaukelt sie;
     *  die Murmeln liegen als Reihe auf benachbarten Platten (Lenken längs der Scholle wie bei MUSICAL CUPS) und wiegen
     *  mit. Bruch k kommt t1 + k gap nach t0: lean0 s vorher neigt sich die Scholle zur Seite des Bruchs, die Reihe
     *  rutscht an diese Kante; warn s vorher reißt die äußere Platte. Beim knappen Entkommen (N) rutscht die Reihe esc s
     *  vorher eine Platte nach innen, die Platte bricht leer (CLOSE CALL). Sonst fällt, wer auf ihr liegt (THE ICE BROKE,
     *  über die Grube im Wasser). Ist nur noch eine im Rennen, gewinnt sie (SURVIVED!) und rollt zur Mitte des Rests. */
    iceLogic(h) {
      const r = this.r, d = 2 * r, rt = this.world.t;
      for (const z of this.ices) {
        if (z.secNo !== this.secNo) continue;
        const a = z.ang(rt), ca = Math.cos(a), sa = Math.sin(a), top = -(z.rad + r);
        const loc = (m) => { const dx = m.x - z.cx, dy = m.y - z.py; return [dx * ca + dy * sa, -dx * sa + dy * ca + z.P]; };   // Schollen-Koordinaten (finales.js)
        const lx = (u) => loc(u.pm)[0], vl = (u) => u.pm.vx * ca + u.pm.vy * sa;
        const onIce = (u) => { const [x, y] = loc(u.pm); return Math.abs(x) < z.Lh + 0.3 * d && y > top - 0.6 * d && y < top + 0.6 * d; };
        // Lenken längs der Scholle: Feder zum Ziel tx (k), Dämpfung (c), Grenze der Beschleunigung (cap)
        const drive = (u, tx, k, c, cap) => {
          let acc = k * (tx - lx(u)) - c * vl(u);
          acc = acc > cap ? cap : acc < -cap ? -cap : acc;
          u.pm.vx += acc * h * ca; u.pm.vy += acc * h * sa; u.idle = 0;
        };
        const setLean = (v) => { z.leanP = z.leanAt(rt); z.lean = v; z.leanT = rt; };
        if (z.win >= 0) { const u = this.runners.find((q) => q.rid === z.win); if (u.pm.active && onIce(u)) drive(u, (z.lx(z.lo) + z.lx(z.hi)) / 2, 40, 12, 1500); continue; }
        const alive = this.runners.filter((u) => !u.out && u.pm.active);
        if (z.t0 < 0) { if (alive.some(onIce)) z.t0 = rt; else continue; }
        if (alive.length === 1) { z.win = alive[0].rid; this.arrive(alive[0], rt); if (z.lean) setLean(0); continue; }
        // Auf dem Eis: über einer heilen Platte (wer über einer gebrochenen liegt, fällt gerade und wird nicht gelenkt)
        const inSpan = (u) => { const x = lx(u); return x > z.lx(z.lo) - z.w / 2 && x < z.lx(z.hi) + z.w / 2; };
        const live = alive.filter((u) => u.pm.collide && onIce(u) && inSpan(u)).sort((p, q) => lx(p) - lx(q) || p.rid - q.rid);
        const n = live.length, P = z.hi - z.lo + 1;
        // Platz der Reihe (erste Platte L): mittig; bei Neigung an der Kante der Bruchseite; beim Entkommen eine nach innen
        let L = z.lo + Math.floor((P - n) / 2);
        if (z.nudge > 0) L = z.hi - n; else if (z.nudge < 0) L = z.lo + 1;
        else if (z.lean > 0) L = z.hi - n + 1; else if (z.lean < 0) L = z.lo;
        L = Math.max(z.lo, Math.min(z.hi - n + 1, L));
        const sw = z.amp * Math.sin(2 * Math.PI * (rt - z.t0) / z.beat) * Math.min(1, (rt - z.t0) / 0.5) * (z.lean || z.nudge ? 0.3 : 1);
        // Beim Rutschen zur Kante schneller (Eis ist glatt), beim Entkommen am schnellsten
        const [kk, kc, kcap] = z.nudge ? [90, 16, 3200] : z.lean ? [80, 16, 3000] : [40, 10, 1100];
        live.forEach((u, i) => drive(u, z.lx(L + i) + sw, kk, kc, kcap));
        const k = z.ev;
        if (k >= z.seq.length || n < 2) continue;                      // Die Letzte fällt noch: kein neuer Bruch
        const j = z.order[k], s = z.side[k], T = z.t0 + z.t1 + k * z.gap, miss = z.seq[k] === 'N';
        if (z['wt' + j] < 0 && rt >= T - z.lean0 && z.leanT < T - z.lean0 - 1e-6) setLean(s);
        if (z['wt' + j] < 0 && rt >= T - z.warn) {
          z['wt' + j] = rt;
          if (miss) { const q = s > 0 ? live[n - 1] : live[0]; z.nmr = q ? q.rid : -1; }
        }
        if (miss && z['wt' + j] >= 0 && !z.nudge && rt >= T - z.esc) { z.nudge = s; setLean(0); }
        if (z['bt' + j] < 0 && rt >= T) {
          z['bt' + j] = rt;
          if (s > 0) z.hi--; else z.lo++;
          // Wer noch über der Platte liegt, fällt mit ihr (ab jetzt außerhalb des heilen Stücks, nicht mehr gelenkt)
          const q = miss && z.nmr >= 0 ? live.find((u) => u.rid === z.nmr) : null;
          if (q && inSpan(q)) this.notes.push({ kind: 'luck', what: 'CLOSE CALL', rid: q.rid, t: this.t, x: q.pm.x, y: q.pm.y });
          z.nudge = 0; z.nmr = -1; setLean(0); z.ev++;
        }
      }
    }
    /** Tür und Truhe (Finale F2 LAST DOOR, finales.js): verdecktes Drehbuch. Reihenfolge nach dem Weg (obere Bahn, dann
     *  lange Bahn). Die Tür schließt ab wait langsam; ist die Erste auf der langen Bahn, so schnell, dass bei ihrer
     *  Ankunft noch low offen bleibt. Ist die Erste ganz durch und steht keine andere in der Tür, fällt sie zu, und zwar
     *  so, dass sie zu ist, kurz bevor die Nächste ankommt (zwischen slam und shut s). Die Truhe schnappt einmal vor dem
     *  Sieg nach der Murmel auf Rang bite: Ansage, sobald diese warn s vor der Stelle über ihr ist, dann packt sie die
     *  Geplante (oder die nächste in Reichweite) und zieht sie hinein (EATEN BY THE CHEST). Auf der langen Bahn hält jede
     *  Verfolgerin mindestens keep Abstand zur Murmel vor ihr (nur Tempo); liegt sie mehr als pack zurück, rollt sie
     *  mit bis zu acc etwas schneller (höchstens boost mal deren Tempo). Hängt die Gruppe dahinter (vor dem Biss die
     *  Dritte, danach die Zweite) weiter zurück, wird die Erste mit hold gebremst (nicht unter vmin). */
    doorLogic(h) {
      const r = this.r, d = 2 * r, rt = this.world.t;
      for (const z of this.doors) {
        if (z.secNo !== this.secNo) continue;
        // Wird gerade gefressen: zur Truhe ziehen, dann weg
        if (z.eat >= 0) {
          const m = this.runners.find((q) => q.rid === z.eat).pm, k = Math.min(1, (rt - z.eT) / z.dur), e = k * k * (3 - 2 * k);
          m.x = z.eX + (z.mx - z.eX) * e; m.y = z.eY + (z.my - z.eY) * e; m.vx = 0; m.vy = 0;
          if (k >= 1) { m.active = false; z.eat = -1; }
        }
        const onB = (m) => m.y > z.yT, sOf = (m) => (onB(m) ? z.LA + (z.X1 - m.x) : m.x - z.xa0);
        const live = this.runners.filter((u) => !u.out && !u.finished && u.pm.active).sort((a, b) => sOf(b.pm) - sOf(a.pm) || a.rid - b.rid);
        z.lead = this.winner >= 0 ? this.winner : live.length ? live[0].rid : -1;
        // Biss vor dem Sieg
        if (this.winner < 0 && z.n < 1 && z.eat < 0 && live.length >= 2) {
          if (z.wAt < 0) {
            const tg = live[Math.min(z.bite, live.length - 1)], m = tg.pm;
            if (onB(m) && m.x > z.sx && (m.x - z.sx) / Math.max(80, -m.vx) <= z.warn) { z.wAt = rt; z.vic = tg.rid; }
          } else if (rt - z.wAt >= z.warn) {
            let best = null, bd = z.reach * z.reach;
            for (const u of live) {
              const m = u.pm, d2 = (m.x - z.sx) * (m.x - z.sx) + (m.y - z.sy) * (m.y - z.sy) - (u.rid === z.vic ? 0.5 * z.reach * z.reach : 0);
              if (d2 < bd) { bd = d2; best = u; }
            }
            z.n = 1;
            if (best) this.chestEat(z, best, rt);
          }
        }
        if (z.slamAt >= 0) continue;
        // Tür
        const ld = live[0], gap = z.gap(rt);
        if (ld && this.t - this.secT >= z.wait) {
          const m = ld.pm;
          let rate = z.base;
          if (onB(m) && m.x > z.xD) { const tt = (m.x - z.xD) / Math.max(120, -m.vx); if (tt > 0.04) rate = Math.max(0, (gap - z.low) / tt); }
          z.dt0 = rt; z.dg0 = gap; z.drate = rate;
        }
        const past = this.runners.some((u) => !u.out && u.pm.active && onB(u.pm) && u.pm.x < z.xD - r - z.hr - 2);
        const inDoor = live.some((u) => onB(u.pm) && Math.abs(u.pm.x - z.xD) < r + z.hr + 0.5 * d);
        if (past && !inDoor) {
          const nx = live.find((u) => onB(u.pm) && u.pm.x > z.xD);
          let T = z.shut;
          if (nx) T = Math.min(z.shut, Math.max(z.slam, (nx.pm.x - z.xD - r - z.hr - z.margin) / Math.max(120, -nx.pm.vx)));
          z.slamAt = rt; z.slamG = gap; z.slamD = T;
          this.emit('gate', z.xD, z.yb0, 0, -1);
          continue;
        }
        // Gruppe auf der langen Bahn vor der Tür (nur Tempo längs der Bahn)
        const slow = (q, vx) => { if (vx !== q.vx) { q.vy *= q.vx !== 0 ? vx / q.vx : 1; q.vx = vx; } };
        for (let i = 1; i < live.length; i++) {
          const L = live[i - 1].pm, m = live[i].pm;
          if (!onB(m) || !onB(L) || L.x < z.xD - r) continue;
          const dx = m.x - L.x;
          if (dx < z.keep && m.vx < L.vx) slow(m, L.vx + (m.vx - L.vx) * (1 - Math.min(1, 14 * h)));
          else if (dx > z.pack && -m.vx < z.boost * -L.vx) slow(m, m.vx - z.acc * h);
        }
        const nt = z.n < 1 ? 2 : 1, tl = live[Math.min(nt, live.length - 1)];
        if (ld && tl !== ld && onB(ld.pm) && ld.pm.x > z.xD && (!onB(tl.pm) || tl.pm.x - ld.pm.x > nt * z.pack) && -ld.pm.vx > z.vmin)
          slow(ld.pm, Math.min(-z.vmin, ld.pm.vx + z.hold * h));
      }
    }
    /** Die Truhe packt u: raus (EATEN BY THE CHEST), stößt nicht mehr und wird in dur s in die Truhe gezogen. */
    chestEat(z, u, rt) {
      const m = u.pm;
      u.out = true; u.grabbed = true; m.collide = false;
      z.eat = u.rid; z.eT = rt; z.eX = m.x; z.eY = m.y;
      this.markOut(u, 'chest');
      this.emit('knockout', m.x, m.y, 2, u.rid);
    }
    musicStops(z) {
      this.notes.push({ kind: 'event', what: 'MUSIC STOPS!', title: '', id: 'music', rid: -1, t: this.t, x: z.cx, y: z.cy });
      this.emit('gate', z.cx, z.cy, 1, -1);
    }
    cupsWin(z, u) {
      z.win = u.rid; z.ph = 7;
      this.arrive(u, this.world.t);
    }
    hatch(u, how) {
      const m = u.pm;
      if (u.hatchT >= 0) return;
      if (!u.out) { u.out = true; this.markOut(u, how); this.emit('knockout', m.x, m.y, 0, u.rid); }
      u.hatchT = this.t; u.hx = m.x; u.hy = m.y + this.r; m.collide = false; m.vy = Math.max(m.vy, 60);
    }
    markOut(u, how, group) {
      BASE.markOut.call(this, u, how);
      // Murmel-Liga T1: Die Meldung trägt Grund und Ort für die Anzeige (notes zählen nicht zum Zustands-Hash)
      const note = this.notes[this.notes.length - 1];
      note.how = how; note.x = u.pm.x; note.y = u.pm.y; if (u.jailed) note.jail = true;
      // Kamera-Kennzahl: Ist das Aus im Bild? Schließt die Schleuse, zählt das als ein Aus: die Erste draußen (der
      // Kampf um den letzten Platz). Nachzügler weit dahinter (im Hebe-Rad, am anderen Brettende) passen nicht mit ins Bild.
      if (this.cam && !group) {
        const v = CAM.view(this.cam), m = u.pm;
        this.camStats.outs++;
        if (m.x > v.x0 && m.x < v.x1 && m.y > v.y0 && m.y < v.y1) this.camStats.outsIn++;
      }
    }
    ranking() {
      const list = this.runners.filter((u) => !u.out).sort((a, b) =>
        (a.finished !== b.finished ? (a.finished ? -1 : 1) : a.finished ? a.place - b.place : b.prog - a.prog) || a.rid - b.rid);
      list.forEach((u, i) => { u.rank = i + 1; });
      let lead = list.length ? list[0].rid : -1;
      // F6 THE CLAW: Die Krone trägt, wen der Greifer gerade hält, und am Ende die Gewinnerin; sonst niemand (im Becken
      // gibt es keine Führende). Ränge und Reihenfolge bleiben.
      const cz = this.claws && this.claws.find((z) => z.secNo === this.secNo);
      if (cz) lead = cz.rid >= 0 ? cz.rid : cz.win;
      // F5 MUSICAL CUPS: Die Krone bekommt erst, wer den letzten Becher hat
      const mz = this.cupsF && this.cupsF.find((z) => z.secNo === this.secNo);
      if (mz) lead = mz.win;
      // F2 LAST DOOR: Rang nach dem Weg über beide Bahnen (der Weg der Kamera ist nur ein Punkt)
      const dz = this.doors && this.doors.find((z) => z.secNo === this.secNo);
      if (dz) lead = dz.lead;
      // F7 THIN ICE: Die Krone bekommt erst die Letzte auf dem Eis
      const iz = this.ices && this.ices.find((z) => z.secNo === this.secNo);
      if (iz) lead = iz.win;
      if (lead !== this.leader && this.leader >= 0 && this.phase === 'race') this.leadChanges++;
      if (lead !== this.leader) this.leaderSince = this.t;
      this.leader = lead; this.order = list.map((u) => u.rid);
      this.cut = this.sec.sch && this.closeT < 0 ? Math.min(this.keep, this.nIn - this.outHere) : Infinity;
      this.lastPlace = list.length > 1 ? list[list.length - 1].rid : -1;
    }
    /** Kurze Einblendungen (Plan 1.2, Regel 10): `NEW LEADER: BLUE` oder `+6 PLACES!`, höchstens eine je 4 s, nur
     *  solange die Schleuse offen ist. Ränge werden alle 0,5 s verglichen (Sprung = Gewinn über die letzten 2 s). */
    headlines() {
      if (this.phase !== 'race' || this.closeT >= 0 || this.sec.placeholder || this.winnerT >= 0) return;
      const no = Math.floor((this.t - this.secT) / 0.5);
      if (no === this.sampleNo) return;
      this.sampleNo = no;
      const live = this.runners.filter((u) => !u.out);
      let jump = null;
      for (const u of live) {
        u.hist.push(u.rank); if (u.hist.length > 5) u.hist.shift();
        const gain = u.hist.length === 5 ? u.hist[0] - u.rank : 0;
        if (!u.finished && gain >= (this.format === 'short' ? 4 : 5) && (!jump || gain > jump.gain)) jump = { rid: u.rid, gain };
      }
      const last = this.notes.reduce((m, x) => (x.kind === 'leader' || x.kind === 'jump' ? Math.max(m, x.t) : m), -99);
      // quietStart (R44, Regel im Level): im ersten Abschnitt so lange keine Einblendung (mit 24 Murmeln im Nagelfeld
      // springen die Ränge zufällig, und der Spruch zum Start steht noch); sonst wie bisher 1,5 s. Mit Einstiegsflug zählt
      // die Ruhe erst ab dessen Ende (secT ist dann 0, introT bei allen Leveln ohne Flug 0)
      const calm = this.secNo === 0 && this.R.quietStart ? this.R.quietStart + this.introT : 1.5;
      if (this.t - last < 4 || this.t - this.secT < calm) return;
      if (this.leader >= 0 && this.leader !== this.noteLeader && this.t - this.leaderSince >= 1) {
        if (this.noteLeader !== -2) this.notes.push({ kind: 'leader', t: this.t, rid: this.leader });
        this.noteLeader = this.leader;
      } else if (jump) this.notes.push({ kind: 'jump', t: this.t, rid: jump.rid, n: jump.gain });
    }

    /** Zeitlupe, wenn um den letzten freien Platz zwei Murmeln knapp vor dem Becken liegen.
     *  rules.slowCut false (R44 R5, Rush, Wunsch des Nutzers): keine Zeitlupe an den Schleusen. */
    checkSlow() {
      if (this.cfg.slowmo === 'off' || this.R.slowCut === false) return;
      const free = this.cut - this.placeCount;
      if (free < 1) return;
      const waiting = this.runners.filter((u) => !u.out && !u.finished).sort((a, b) => b.prog - a.prog);
      if (waiting.length <= free) return;
      const a = waiting[free - 1], b = waiting[free], end = this.sec.p1, D = RULES.slowZone * 2 * this.r;
      const va = Math.sqrt(a.pm.vx * a.pm.vx + a.pm.vy * a.pm.vy) + 1;
      if (end - a.prog < D && end - b.prog < D && (a.prog - b.prog) / va < RULES.slowGap) this.triggerSlow('cut');
    }

    // ------------------------------------------------------------ Kamera
    camX() { return this.cam ? this.cam.x : this.bounds.x1 / 2; }
    camY() { return this.cam ? this.cam.y : this.H / 2; }
    /** Zoom im Finale: spec.cam.finalZ (R51 ONE BY ONE: näher an die drei Finalistinnen), sonst 1 wie bisher. */
    finalZ() { return (this.level.cam && this.level.cam.finalZ) || 1; }
    /** Brennpunkt { x, y, z, hold, lag } aus dem Rennstand (Plan Abschnitt 4). */
    focus() {
      const sec = this.sec, sch = sec.sch, path = this.lv.path, cam = this.cam;
      const zfit = (w, h) => CAM.zoomFor(cam || { W: this.W, H: this.H }, w, h, 1.05);
      // „Abschnitte“: feste Einstellung je Abschnitt; Abschnitte mit freiem Fall oder Hebe-Rad (ride) fahren mit, ebenso
      // Abschnitte, die auch ganz herausgezoomt nicht ins Bild passen (seit G5 die meisten ab Abschnitt 6)
      if (cam && cam.mode === 'sections' && !sec.ride) {
        const fr = sec.frame || sch.box, z = zfit(fr.x1 - fr.x0, fr.y1 - fr.y0);
        if (z >= cam.o.zmin) return { x: (fr.x0 + fr.x1) / 2, y: (fr.y0 + fr.y1) / 2, z, hold: true, lag: 0.75 };
      }
      // SANTA IS DROPPING GIFTS (levels/santa.js): eigene Kamera, das ganze Feld im sicheren Bereich
      if (this.level.santa) return EBS.KnockoutSanta.focus(this);
      // Weitere Weihnachts-Shorts (level.xmas: Name des Bausteins, levels/naughty.js und xmastree.js): eigene Kamera
      if (this.level.xmas) return EBS['Knockout' + this.level.xmas].focus(this);
      const span = this.format === 'long' ? this.W : this.H, look = this.R.look * span;
      // Gewitterwolke (J2, Plan Abschnitt 5): Die Kante steht von Anfang an fest bei 20 % (Hochformat) bzw. 30 %
      // (Querformat) der Bildhöhe, das Startregal darunter; die Kamera folgt ihr ohne Ruhezone (hold), damit die Wolke
      // ruhig steht. Nach dem Sieg zeigt sie wie sonst das Ziel.
      // Brandrand (J9, THE MAP IS BURNING): Die Kamera folgt dem Rest des Blatts. Anfangs das ganze Blatt, dann fährt sie
      // langsam heran, sodass das unverbrannte Papier (Brandkante bis Ausgang) mit allen Murmeln das sichere Feld füllt
      // (Schutzzone der Shorts, KnockoutHunt.SAFE). Ziel nur aus dem Zustand; Feder, Höchsttempo und zrate glätten.
      // Die Kamera ändert die Fahrt nicht (nur Kennzahlen und die Lage der Ereignisse im Bild).
      if (this.hunt && this.hunt.kind === 'burn' && cam && this.level.cam && this.level.cam.follow) {
        const F = this.level.cam.follow, S = EBS.KnockoutHunt.SAFE, d = 2 * this.r, W = this.W, H = this.H;
        const sw = W - S.right, sh = H - S.top - S.bottom, sx = sw / 2, sy = S.top + sh / 2;
        const yt = Math.max(this.hunter ? this.hunter.ey : 0, F.top) - F.pad, yb = F.bottom, h = yb - yt;
        // Feld der Laufenden mit Vorlauf in Fahrtrichtung (0,6 s), damit die Feder nicht hinterherhinkt
        let xa = Infinity, xb = -Infinity, xl = Infinity, ylo = -Infinity, near = false;
        for (const u of this.runners) if (!u.out) {
          const m = u.pm, xf = m.x + 0.6 * m.vx;
          xa = Math.min(xa, m.x, xf); xb = Math.max(xb, m.x, xf); xl = Math.min(xl, m.x); if (!u.finished) ylo = Math.max(ylo, m.y);
          if (F.exit && !u.finished && m.y > F.exit[1] && m.x < F.exit[2]) near = true;
        }
        // Finale: Nähert sich eine auf dem letzten Brett dem Ausgang, gehört er (Schild EXIT) mit ins Bild
        if (near) xa = Math.min(xa, F.exit[0]);
        if (!(xb >= xa)) { xa = xl = this.bounds.x0; xb = this.bounds.x1; }
        // Duell (zweite Nachbesserung): Wartet die Erste am Tor oder rollt sie aufs letzte Brett, rückt die Kamera
        // schneller heran: alle Laufenden und das Schild EXIT groß im sicheren Feld
        if (F.duel && (this.holdT >= 0 || ylo > F.duel[1])) {
          // alle Übrigen im Bild (wer zurückfällt, verbrennt sichtbar); die Vorderste gibt den Blick zum Ausgang vor
          let ya = Infinity, lead = null;
          for (const u of this.runners) if (!u.out) { ya = Math.min(ya, u.pm.y); if (!lead || u.prog > lead.prog) lead = u; }
          // der Ausgang kommt erst ins Bild, wenn die Vorderste nah genug ist (Blick look d voraus): so zoomt das Bild früher
          const dx0 = Math.min(xa - d, Math.max(F.duel[0] - 2 * d, lead.pm.x - (F.duelLook || 6) * d)), dx1 = xb + 2 * d, dy0 = Math.min(ya, F.duel[2]) - 3 * d, dy1 = F.duel[3];
          const zd = Math.max(cam.o.zmin, Math.min(cam.o.zmax, sw / (dx1 - dx0), sh / (dy1 - dy0)));
          const xd = Math.max(this.bounds.x0 + W / (2 * zd), (dx0 + dx1) / 2 + (W / 2 - sx) / zd), yd = (dy0 + dy1) / 2 + (H / 2 - sy) / zd;
          // nach dem Sieg ruhiger (das Feld schrumpft auf eine, das Bild soll nicht nachspringen)
          const won = this.winnerT >= 0;
          return { x: xd, y: yd, z: zd, hold: true, lag: won ? 2 * F.duelLag : F.duelLag, zr: won ? F.duelRate / 2 : F.duelRate };
        }
        xa -= 3 * d; xb += 3 * d;
        const z = Math.max(cam.o.zmin, Math.min(cam.o.zmax, sh / h, W / (xb - xa))), span = (xb - xa) * z, hw = W / (2 * z);
        // Mitte des Felds im sicheren Streifen; passt es nicht hinein, rückt es nur so weit wie nötig nach rechts.
        // Ohne Not bleibt das Bild auf dem Blatt (Start: das ganze Blatt, kein Tisch am Rand).
        const cs = Math.min(W - span / 2, Math.max(sx, span / 2));
        let x = Math.max(this.bounds.x0 + hw, Math.min(this.bounds.x1 - hw, (xa + xb) / 2 + (W / 2 - cs) / z));
        // Die Markierte (der nächste Fang) steht nicht unter den Knöpfen rechts, solange links niemand aus dem Bild fällt
        const mk = this.hunter && this.hunter.mark >= 0 ? this.runners.find((u) => u.rid === this.hunter.mark && !u.out) : null;
        if (mk) x = Math.max(x, Math.min(mk.pm.x + 1.5 * d - (sw - W / 2) / z, xl - d + hw));
        // Passt der Rest des Blatts ins sichere Feld, steht er in dessen Mitte; sonst oben bündig (Start: ganzes Blatt),
        // aber die Unterste nie in der Zone unten (dort liegen im Finale Ausgang und Siegerin)
        let y = h * z <= sh ? (yt + yb) / 2 + (H / 2 - sy) / z : yt + (H / 2 - S.top) / z;
        if (ylo > -Infinity) y = Math.max(y, ylo + 2 * d - (H / 2 - S.bottom) / z);
        return { x, y, z, hold: true };
      }
      // Lava (J10, THE LAVA IS RISING): fester Zoom und feste Breite (der Schacht füllt das sichere Feld), die Kamera
      // steigt mit der Lava: deren Kante steht bei edge der Bildhöhe knapp über der Schutzzone unten. Die Vorderste
      // bleibt unter der Zone oben, solange die Unterste dabei über der Zone unten bleibt. Nur aus dem Zustand.
      if (this.hunt && this.hunt.kind === 'lava' && cam && this.level.cam && this.level.cam.rise && this.hunter) {
        const R = this.level.cam.rise, S = EBS.KnockoutHunt.SAFE, d = 2 * this.r, W = this.W, H = this.H, z = R.z;
        const x = R.cx + (W / 2 - (W - S.right) / 2) / z;
        let ya = Infinity, yb = -Infinity;
        for (const u of this.runners) if (!u.out) { ya = Math.min(ya, u.pm.y); if (!u.finished) yb = Math.max(yb, u.pm.y); }
        let y = this.hunter.ey - (R.edge - 0.5) * H / z;
        if (ya < Infinity) y = Math.min(y, ya - 1.2 * d + (H / 2 - S.top) / z);
        if (yb > -Infinity) y = Math.max(y, yb + 1.2 * d - (H / 2 - S.bottom) / z);
        return { x, y, z, hold: true, lag: R.lag };
      }
      if (this.hunt && this.hunt.kind === 'storm' && this.winnerT < 0 && this.hunter) {
        const zw = this.level.cam ? this.level.cam.zmax : 1;
        return { x: (this.bounds.x0 + this.bounds.x1) / 2, y: this.hunter.ey + (this.portrait ? 0.3 : 0.2) * this.H / zw, z: zw, hold: true };
      }
      if (this.phase === 'intro' || this.phase === 'ready' || this.phase === 'race' && this.world.t - this.raceStart < 0.8) {
        // Start: Regal und Anfang der Strecke
        // (Querformat: das Regal steht ein Viertel unter dem oberen Rand, frei von der Anzeige oben)
        const s = this.stage.start, [px] = LV.pointAt(path, look);
        return { x: (s.x + px) / 2, y: s.y + 0.25 * this.H, z: 1, hold: false };
      }
      if (sch && this.closeT >= 0 && this.releaseT < 0) {
        // Vorschau auf das nächste Hindernis (Fahrplan Shorts P0.3, Regel peek, nur wo ein Level sie nennt): 0,3 s nach
        // dem Schließen schaut die Kamera schon ein Stück in die nächste Etappe, das Feld fällt dann ins fertige Bild.
        if (this.R.peek && this.secNo + 1 < this.sections.length && this.t >= this.closeT + 0.3) {
          const nx = this.sections[this.secNo + 1], [x, y] = LV.pointAt(path, Math.min(nx.p0 + this.R.peek * span, nx.p1));
          return { x, y, z: 1, hold: false };
        }
        const bx = sch.box;
        return { x: (bx.x0 + bx.x1) / 2, y: (bx.y0 + bx.y1) / 2, z: Math.min(1, zfit(bx.x1 - bx.x0, bx.y1 - bx.y0)), hold: true };
      }
      if (sec.fin && this.winnerT >= 0) {
        // Nach dem Sieg: Ziel und Schiene stehen still im Bild
        const f = sec.fin, [qx, qy] = LV.pointAt(path, sec.p1);
        return { x: (qx + f.ax) / 2, y: qy - 0.1 * this.H, z: this.finalZ(), hold: true };
      }
      const live = this.runners.filter((u) => !u.out && !u.finished && u.pm.active).sort((a, b) => b.prog - a.prog);
      if (!live.length) {
        if (sch) return { x: sch.cx, y: sch.cy, z: 1, hold: false };
        const [ex, ey] = LV.pointAt(path, sec.p1);
        return { x: ex, y: ey, z: 1, hold: false };
      }
      if (this.hunt) {
        // Jagd-Rennen (J1, Plan Abschnitt 5): Jäger und die letzten sechs im Bild, die Spitze darf hinauslaufen. Fest in
        // der Breite (Querformat wie THE AVALANCHE, Hochformat Zoom 1); der Jäger steht mindestens bei f der Bildhöhe
        // von oben (Hochformat ein Viertel, Querformat 30 %).
        const [, hy] = LV.pointAt(path, this.hunter.s), tail = live.slice(-6), zf = this.level.cam ? this.level.cam.zmax : 1;
        let y0 = hy, y1 = hy;
        for (const u of tail) { y0 = Math.min(y0, u.pm.y); y1 = Math.max(y1, u.pm.y); }
        const vh = this.H / zf, f = this.portrait ? 0.25 : 0.3;
        return { x: (this.bounds.x0 + this.bounds.x1) / 2, y: Math.min((y0 + y1) / 2, hy + (0.5 - f) * vh), z: zf, hold: false };
      }
      if (sec.hold && this.holdT >= 0 && !this.holdOpen) {
        // Starttor: Wartende und die Letzte, die noch kommt, zugleich im Bild
        const hd = sec.hold, q = live[live.length - 1].pm;
        const x0 = Math.min(hd.x0, q.x), x1 = Math.max(hd.x1, q.x), y0 = Math.min(hd.y0, q.y), y1 = Math.max(hd.y1, q.y);
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(1, zfit(x1 - x0 + 400, y1 - y0 + 300)), hold: false };
      }
      if (sec.fin && cam && this.level.cam && this.level.cam.finalZ) {
        // Finale mit finalZ (R51 ONE BY ONE): alle im Rennen und ein Stück Strecke vor der Ersten im Bild, so nah wie
        // möglich, höchstens finalZ
        const [ax, ay] = LV.pointAt(path, Math.min(live[0].prog + 0.5 * look, sec.p1)), pad = 4 * this.r;
        let x0 = ax, x1 = ax, y0 = ay, y1 = ay;
        for (const u of live) { x0 = Math.min(x0, u.pm.x); x1 = Math.max(x1, u.pm.x); y0 = Math.min(y0, u.pm.y); y1 = Math.max(y1, u.pm.y); }
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(this.finalZ(), zfit(x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)), hold: false };
      }
      const top = live.slice(0, 3), lp = top.reduce((s, u) => s + u.prog, 0) / top.length;
      if (!sch || lp < (sec.p0 + sec.p1) / 2) {
        const [x, y] = LV.pointAt(path, Math.min(lp + look, sec.p1));
        return { x, y, z: 1, hold: false };
      }
      // Zweite Hälfte: Kampf um den letzten freien Platz, Becken und Schnittlinie zugleich im Bild
      const free = Math.max(1, this.cut - this.placeCount), pair = live.slice(Math.max(0, free - 1), free + 1);
      const cp = pair.reduce((s, u) => s + u.prog, 0) / pair.length, [qx, qy] = LV.pointAt(path, cp);
      const bx = sch.box;
      let x0 = Math.min(qx, bx.x0), x1 = Math.max(qx, bx.x1), y0 = Math.min(qy, bx.y0), y1 = Math.max(qy, bx.y1);
      // dazu die Murmeln selbst mit Rand (auf Böden im Zickzack liegt die Stelle der Ideallinie weit neben der Murmel)
      const pad = 3 * this.r;
      for (const u of pair) { x0 = Math.min(x0, u.pm.x - pad); x1 = Math.max(x1, u.pm.x + pad); y0 = Math.min(y0, u.pm.y - pad); y1 = Math.max(y1, u.pm.y + pad); }
      // Feste Bildbreite (spec.cam, THE AVALANCHE): Passt das nicht ins Bild, bleibt der Kampf oben im Bild und das Becken
      // wird unten angeschnitten (sonst lag eine Murmel im Drehlabyrinth beim Schließen knapp über dem Bildrand)
      if (this.level.cam && cam && y1 - y0 > cam.H / cam.o.zmin) y1 = y0 + cam.H / cam.o.zmin;
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(1, zfit(x1 - x0, y1 - y0)), hold: false };
    }
    /** Flugbahn des Einstiegs: vom Ziel rückwärts über die Mitte jedes Abschnitts bis zur Einstellung beim Start
     *  (ex, ey, ez), viermal an den Ecken geglättet. Rechnet nur mit +, −, ×, ÷ und Math.sqrt (wie camera.js). */
    flightPath(ex, ey, ez) {
      const secs = this.sections, last = secs[secs.length - 1], f = last.fin;
      let P = [f ? [f.ax, (f.ay + f.by) / 2] : LV.pointAt(this.lv.path, last.p1)];
      for (let i = secs.length - 2; i >= 1; i--) { const fr = secs[i].frame || secs[i].sch.box; P.push([(fr.x0 + fr.x1) / 2, (fr.y0 + fr.y1) / 2]); }
      P.push([ex, ey]);
      for (let it = 0; it < 4; it++) {
        const Q = [P[0]];
        for (let i = 0; i < P.length - 1; i++) {
          const [ax, ay] = P[i], [bx, by] = P[i + 1];
          Q.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
        }
        Q.push(P[P.length - 1]); P = Q;
      }
      const acc = [0];
      for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1]; acc.push(acc[i - 1] + Math.sqrt(dx * dx + dy * dy)); }
      return { P, acc, ez };
    }
    /** Kamera im Einstieg zur Zeit s: weich anfahren und abbremsen (smootherstep), unterwegs bis 0,6 herausgezoomt. */
    flyCam(s) {
      const cam = this.cam, { P, acc, ez } = this.fly, k = Math.min(1, s / this.introT);
      const e = k * k * k * (10 + k * (6 * k - 15)), L = e * acc[acc.length - 1];
      let i = 1;
      while (i < P.length - 1 && acc[i] < L) i++;
      const seg = acc[i] - acc[i - 1], q = seg > 0 ? (L - acc[i - 1]) / seg : 1;
      // Feste Bildbreite (spec.cam.lockX, THE AVALANCHE): Flug mit dem Zoom des Levels, kein Herauszoomen
      const lock = this.level.cam && this.level.cam.lockX, zs = lock ? this.level.cam.zmin : 0.85;
      const w = Math.min(1, 6 * k * (1 - k)), sw = w * w * (3 - 2 * w), z0 = zs + (ez - zs) * k;
      const zf = lock ? z0 : 0.6;
      cam.z = z0 + (zf - z0) * sw;
      cam.x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q; cam.y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q;
      CAM.fit(cam);
      cam.gx = cam.x; cam.gy = cam.y; cam.vx = 0; cam.vy = 0;
    }
    camera(dt) {
      if (this.phase === 'intro') { this.flyCam(this.phaseT + dt); return; }
      const f = this.focus(), cam = this.cam;
      CAM.update(cam, f.x, f.y, f.z, dt, f.hold, f.lag, f.zr);
      if (this.phase === 'race') {
        this.camStats.frames++;
        const u = this.runners.find((q) => q.rid === this.leader), v = CAM.view(cam);
        if (u && u.pm.active && u.pm.x > v.x0 && u.pm.x < v.x1 && u.pm.y > v.y0 && u.pm.y < v.y1) this.camStats.leaderIn++;
      }
    }

    // ------------------------------------------------------------ Ereignisse, Prüfung, Hash
    /** Ereignis in Welt-Koordinaten; gespeichert wird die Lage im Bild (x, y) und in der Welt (wx, wy). */
    emit(type, x, y, p, c) {
      const cam = this.cam, sx = cam ? (x - cam.x) * cam.z + this.W / 2 : x, sy = cam ? (y - cam.y) * cam.z + this.H / 2 : y;
      this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: sx, y: sy, p, c, wx: x, wy: y };
      this.eventSeq++;
    }
    stateNumbers() {
      const out = [this.step, this.secNo, this.world.t, this.slow.count, this.outHere, this.placeCount, this.closeT, this.releaseT];
      for (const m of this.world.marbles) out.push(m.x, m.y, m.vx, m.vy, m.a, m.w, m.mask, m.active ? 1 : 0, m.collide ? 1 : 0);
      for (const el of this.stage.elements) if (el.state) out.push(...el.state());
      out.push(...CAM.state(this.cam));
      return out;
    }
    stateHash() { return P.hashNumbers(this.stateNumbers()); }

    /** Zustand sichern (Plan, Abschnitt 6): Murmeln, Rennstand, Kamera, Zustand der Bausteine und der bewegten
     *  Körper. Zum Laden in eine neue Simulation mit demselben Grund-Seed; die Abschnitte ab dem aktuellen dürfen
     *  dort andere Drehbuch-Seeds haben (gesichert werden nur Zustandswerte, nie Bauwerte wie der Takt-Versatz). */
    saveState() {
      const json = (v) => JSON.parse(JSON.stringify(v));
      return {
        sim: prim(this), slow: { ...this.slow }, stats: { ...this.stats }, camStats: { ...this.camStats },
        notes: json(this.notes), outList: this.outList.slice(), chapterLog: json(this.chapterLog), cuts: json(this.cuts),
        order: this.order.slice(), roster: this.roster.map((m) => ({ ...m })), podium: this.podium ? this.podium.slice() : null,
        runners: this.runners.map((u) => ({ ...prim(u), hist: u.hist.slice() })),
        marbles: this.world.marbles.map((m) => prim(m)), worldT: this.world.t,
        bodies: this.world.bodies.map((b) => [b.enabled, b.x, b.y, b.a, b.vx, b.vy, b.w, b.c, b.s, b.shapes.map((s) => [s.wax, s.way, s.wbx, s.wby, s.ux, s.uy, s.speed])]),
        elements: this.stage.elements.map((el) => stateOf(el)),
        cam: prim(this.cam), events: this.events.map((e) => (e ? { ...e } : e)),
      };
    }
    loadState(s) {
      Object.assign(this, s.sim);
      this.slow = { ...s.slow }; this.stats = { ...s.stats }; this.camStats = { ...s.camStats };
      this.notes = JSON.parse(JSON.stringify(s.notes)); this.outList = s.outList.slice(); this.chapterLog = JSON.parse(JSON.stringify(s.chapterLog));
      this.cuts = JSON.parse(JSON.stringify(s.cuts)); this.order = s.order.slice(); this.roster = s.roster.map((m) => ({ ...m }));
      this.podium = s.podium ? s.podium.slice() : null;
      this.runners.forEach((u, i) => { Object.assign(u, s.runners[i]); u.hist = s.runners[i].hist.slice(); });
      this.world.marbles.forEach((m, i) => Object.assign(m, s.marbles[i]));
      this.world.t = s.worldT;
      this.world.bodies.forEach((b, i) => {
        const q = s.bodies[i];
        [b.enabled, b.x, b.y, b.a, b.vx, b.vy, b.w, b.c, b.s] = q;
        // Das Drehbuch-Casting lädt in eine Simulation mit anderem Abschnitts-Seed: Der verschiebt die Lücken einer
        // Drehbühne, die Zahl der Stücke kann dann abweichen. Deren Lage rechnet der nächste Schritt ohnehin neu.
        b.shapes.forEach((sh, k) => { if (q[9][k]) [sh.wax, sh.way, sh.wbx, sh.wby, sh.ux, sh.uy, sh.speed] = q[9][k]; });
      });
      this.stage.elements.forEach((el, i) => { for (const k of Object.keys(s.elements[i])) el[k] = copyList(s.elements[i][k]); });
      // Bänder liegen in den festen Bahnteilen: Ohne diese Zeile lief das Band nach dem Laden einen Schritt lang mit dem
      // Tempo vom Start (gefunden am 23.12. mit LAST PLACE). nearNo: die Auswahl naher Teile gehört zur Simulation, nicht zum Stand.
      for (const el of this.stage.elements) if (el.type === 'conveyor') for (const sh of el.shapes) sh.speed = el.speed;
      this.nearNo = -1;
      Object.assign(this.cam, s.cam);
      this.events = s.events.map((e) => (e ? { ...e } : e));
      this.sec = this.spec = this.sections[this.secNo];
    }
    snapshot() {
      const alive = this.roster.filter((m) => m.alive).length;
      return {
        t: this.t, step: this.step, phase: this.phase, stage: this.secNo, stages: this.level.stages || this.sections.length, title: this.sec.title,
        alive, rt: this.world.t, out: this.outList.map((i) => this.roster[i].name), order: this.order.map((i) => this.roster[i].name),
        ended: this.phase === 'end', level: this.level.id, winner: this.winner >= 0 ? this.roster[this.winner].name : null,
        // „in Arbeit“, solange das Level noch einen Platzhalter-Abschnitt hat; nach dem Sieg der Name
        summary: `Gesamtlevel ${this.level.title}${this.sections.some((s) => s.placeholder) ? ' (in Arbeit)' : ''} · Abschnitt ${this.secNo + 1} · ${this.sec.title} · `
          + (this.winner >= 0 ? `${this.roster[this.winner].name} gewinnt` : `${alive} im Rennen`),
      };
    }
    destroy() {}
  }
  // Aus dem bisherigen Ablauf übernommen (rechnen mit this.stage.path, this.world, this.slow, this.roster)
  for (const k of ['sounds', 'slowRate', 'slowAt', 'triggerSlow', 'progress', 'nudge', 'checkInvariants']) KnockoutLevelSimulation.prototype[k] = BASE[k];

  const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  /** Alle einfachen Werte eines Objekts (Zahlen, Wahrheitswerte, Texte). */
  const prim = (o) => {
    const r = {};
    for (const k of Object.keys(o)) { const v = o[k], t = typeof v; if (v === null || t === 'number' || t === 'boolean' || t === 'string') r[k] = v; }
    return r;
  };
  /** Zustandswerte je Baustein-Art. Bauwerte (Lage, Takt, Versatz) bleiben aus der neuen Welt. Eine neue Art mit
   *  Zustand muss hier eingetragen werden, sonst bricht das Sichern ab. */
  const STATE_KEYS = {
    gate: ['s0', 's1', 'at'], lid: ['closedAt'], flipflop: ['side', 'from', 'at', 'cool'], hammer: ['closedAt', 'park', 'warpOff', 'warpAt', 'warpUntil', 'warpK'],
    conveyor: ['pos', 'speed'], trapdoors: ['closedAt'], bridge: ['startT', 'closedAt', 'passed', 'npassed'],
    schleuse: ['closedAt', 'openAt'], turnstile: ['closedAt', 'warpOff', 'warpAt', 'warpUntil', 'warpK'], wheel: ['warpOff', 'warpAt', 'warpUntil', 'warpK'],
    grabber: ['t0', 'lastK', 'count', 'closedAt', 'heldRid', 'heldT', 'heldSpot', 'hx', 'hy', 'readyAt', 'warpOff', 'warpAt', 'warpUntil', 'warpK'],
    trigger: ['t0', 'firedAt', 'count'], release: ['openAt', 'rid'], bucket: ['tipAt', 'fillT', 'count'], sticky: ['lastT'], area: ['lastT'],
    // Charge D (B14): Eisplatte, rote Kiste, Teile mit Ruhelage nach closeTraps, Eisstrahler mit drei Blöcken
    iceplate: ['stress', 'brokeAt', 'closedAt'], redbox: ['passed', 'npassed', 'openAt', 'closedAt'], ligatrap: ['closedAt'],
    chaser: ['s', 'v', 'startAt', 'endAt', 'n', 'rid0', 'a0', 'ct0', 'rid1', 'a1', 'ct1', 'rid2', 'a2', 'ct2', 'rid3', 'a3', 'ct3'],
    jumper: ['n', 'rid0', 'rid1', 'rid2', 'rid3', 'p0', 'p1', 'p2', 'p3'],
    claw: ['ph', 't0', 'hx', 'gy', 'n', 'rid', 'tid', 'sx', 'last', 'win'],
    cupsf: ['ph', 't0', 'tS1', 'tTilt', 'tBack', 'tPop', 'tS2', 'o0', 'o1', 'o2', 'q1', 'side', 'win', 'g0', 'g1', 'g2', 'lz', 'w2', 'r2', 'x2'],
    doorf: ['dt0', 'dg0', 'drate', 'slamAt', 'slamG', 'slamD', 'wAt', 'vic', 'n', 'eat', 'eT', 'eX', 'eY', 'lead'],
    icef: ['t0', 'ev', 'lo', 'hi', 'lean', 'leanP', 'leanT', 'nudge', 'nmr', 'win', 'wt0', 'bt0', 'wt1', 'bt1', 'wt2', 'bt2', 'wt3', 'bt3', 'wt4', 'bt4', 'wt5', 'bt5', 'wt6', 'bt6'],
    freezer: ['count', 'lastK', 'meltAt', 'closedAt', 'fx0', 'fy0', 'rid0', 'ft0', 'fx1', 'fy1', 'rid1', 'ft1', 'fx2', 'fy2', 'rid2', 'ft2'],
    hunter: EBS.KnockoutHunt ? EBS.KnockoutHunt.STATE : [],          // Jagd-Rennen (J1, levels/hunt.js)
  };
  /** Listen im Zustand kopieren: Als Verweis änderte der laufende Stand den gesicherten mit (gefunden am 24.12. mit laptimer). */
  const copyList = (v) => (Array.isArray(v) ? v.map(copyList) : v);
  const stateOf = (el) => {
    const keys = STATE_KEYS[el.type] || el.keys;                    // el.keys: Baustein bringt seine Liste mit (J10 lavaev)
    if (!keys) { if (el.state || el.update) throw new Error(`Sichern: Baustein „${el.type}“ hat Zustand, aber keine Liste`); return {}; }
    const r = {}; for (const k of keys) if (k in el) r[k] = copyList(el[k]); return r;   // Drehkreuz: closedAt nur beim Parken
  };

  EBS.KnockoutLevelSim = { KnockoutLevelSimulation };
})(typeof window !== 'undefined' ? window : globalThis);
