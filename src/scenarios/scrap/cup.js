/* Scrap Wars: Pokal (episodeMode 'cup'). Vier Roboter, vier Arenen, ein Sieger.
 * Auftakt, drei Arenen mit je vier Runden (ein Punkt je Sieg), nach jeder Arena eine Werkstatt mit einem Ausbauteil je
 * Roboter, bei Gleichstand ein Stechen, dann das Finale der besten zwei und das Siegerbild. Baut auf der Taktik-Arena
 * (v4) mit Raketen-Regeln auf. Alles hier gilt nur im Pokal: Endlos, Turnier und Short rechnen unverändert. */
(function () {
  'use strict';
  const { clamp, hashSeed, fnv1a, angleDiff } = EBS.util;
  const T = EBS.ScrapTactics, MODULES = EBS.ScrapRules.modules, KEYS = Object.keys(MODULES);
  const CUP = {
    arenas: ['yard', 'foundry', 'crossroads'], playoffArena: 'crossroads', finalArena: 'sunshine',
    rounds: 4, finalWins: 2, maxFinals: 5, maxPlayoffs: 3,
    introSec: 8, workshopSec: 8, finalistsSec: 7, ceremonySec: 22,
  };
  // Neue Namen nur im Pokal (Reihenfolge wie die Roboternummern der Runde)
  const NAMES = ['BLAZE', 'ZIGGY', 'NUGGET', 'PICKLE'];
  const TRAITS = ['SMASHES EVERYTHING', 'ONE EYE, NEVER BLINKS', 'BIG BELLY, BIG ROCKETS', 'TOO FAST TO CATCH'];
  // Geprüfte Seeds (scripts/scrap-cup-casting.mjs, gerechnet in Chromium). Nach jeder Änderung an Regeln oder Fahren neu suchen.
  const SEEDS = [226, 144, 54];
  // Fahren im Pokal: kürzer stehen, dafür mehr unterwegs sein. Kurze Wege nach hinten fährt der Roboter rückwärts,
  // statt sich jedes Mal ganz umzudrehen (gemessen auf allen vier Karten, siehe Bericht).
  // Dazu ein flüssiger Fahrstil: Wer eine Stellung gewählt hat, fährt sie zu Ende und schießt dabei, statt bei jeder
  // Bewegung des Gegners neu zu wählen. `near` AE vor dem Ziel wird schon die nächste Stellung gewählt, möglichst in
  // Fahrtrichtung (`ahead`) und `leg` AE entfernt; `patience` Sekunden Zugabe, dann gilt das Ziel als verpasst.
  const DRIVING = { dwell: .7, backAngle: 1.9, backExit: 1.2, backMax: 190, backSpeed: .8, near: 46, ahead: 1.1, leg: 190, patience: 1.2,
    // Stau: Wer `jamSec` lang Nase an Nase mit einem anderen Roboter steht, setzt zurück und fährt woanders hin
    jamSec: .25, jamNear: 64, avoidSec: 1.4 };
  // Letzte Runde jeder Arena: Raketen von Anfang an und dreimal so schnell nachgeliefert
  const RUSH = { first: [1.8, 1.8], period: 3 };
  // Schaden, gemessen mit dem flüssigen Fahrstil: Runden zu viert rund 32 s, Duelle und Stechen rund 20 s
  const PACE = { 4: { opening: 1.55, damage: .34, duel: .66 }, 3: { damage: .85, duel: .7 }, 2: { duel: .55 } };

  class CupRound extends T.Round {
    constructor(options) {
      super(options);
      const field = options.field || [0, 1, 2, 3];
      this.cup = { rush: !!options.rush, field: [...field] };
      this.pace = { ...this.pace, dwell: DRIVING.dwell, ...(PACE[field.length] || {}) };
      if (options.rush) {
        this.items = { ...this.items, ...RUSH };
        this.pads.forEach((pad, i) => { pad.readyIn = RUSH.first[i]; pad.period = RUSH.period; });
      }
      for (const r of this.robots) {
        r.name = NAMES[r.id]; r.odo = 0; r.backing = false; r.jam = 0; r.avoid = null; r.avoidUntil = 0;
        r.modules = [...(options.parts?.[r.id] || [])]; r.reloadFactor = 1;
        for (const key of r.modules) {
          const m = MODULES[key];
          r.maxHp *= m.hp; r.speed *= m.speed; r.reloadFactor *= m.cooldown;
        }
        r.hp = r.maxHp;
      }
      if (field.length < 4) this._reduceField(field);
    }
    // Finale und Stechen: Wer nicht mitspielt, fehlt von Anfang an. Die Startplätze der Übrigen liegen möglichst weit
    // auseinander und ähnlich weit von der nächsten Raketenstation entfernt.
    _reduceField(field) {
      const spots = this.crates.map(c => [c.x + c.w / 2, c.y + c.h / 2]);
      const toPad = spots.map(([x, y]) => Math.min(...this.pads.map(p => this._travel(x, y, p.x, p.y))));
      let best = null, score = -Infinity;
      const pick = (from, chosen) => {
        if (chosen.length === field.length) {
          let near = Infinity;
          for (const a of chosen) for (const b of chosen) if (a < b) near = Math.min(near, Math.hypot(spots[a][0] - spots[b][0], spots[a][1] - spots[b][1]));
          const d = chosen.map(i => toPad[i]), v = near - .8 * (Math.max(...d) - Math.min(...d));
          if (v > score) { score = v; best = chosen; }
          return;
        }
        for (let i = from; i < spots.length; i++) pick(i + 1, [...chosen, i]);
      };
      pick(0, []);
      // Startplätze und Reihenfolge der Kisten auslosen: Wer zuletzt herauskam, gewann das Stechen sonst zu 84 %
      const rng = new EBS.RNG((this.seed ^ 0x2f6e2b1) >>> 0), { w, h } = this.bounds;
      const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
      best = shuffle([...best]);
      const first = this.crates.map(c => c.openAt).sort((a, b) => a - b)[0], times = shuffle(field.map((_, i) => Number((first + i * .4).toFixed(4))));
      for (const r of this.robots) {
        const c = this.crates[r.id], slot = field.indexOf(r.id);
        if (slot < 0) {
          r.alive = false; r.hp = 0; r.weapon = null; r.caged = false; r.out = true;
          c.landed = c.open = true; c.landAt = c.openAt = -9; continue;
        }
        const [x, y] = spots[best[slot]];
        r.x = r.lastX = x; r.y = r.lastY = y; r.angle = r.heading = Math.atan2(h / 2 - y, w / 2 - x);
        c.x = x - c.w / 2; c.y = y - c.h / 2; c.openAt = times[slot];
      }
    }
    // Nächste Stellung: Punkte rund um den Gegner, freie Sicht, gut erreichbar, möglichst geradeaus weiter
    _flowGoal(r, target) {
      const band = T.BEHAVIOUR.range[r.weapon.kind], scale = T.CHARACTERS[r.id % 4].range, lo = band[0] * scale, hi = band[1] * scale;
      const now = Math.hypot(r.x - target.x, r.y - target.y), bearing = Math.atan2(r.y - target.y, r.x - target.x), D = DRIVING;
      const others = this.robots.filter(o => o !== r && o !== target && o.alive && !o.caged);
      const avoid = r.avoid !== null && this.t < r.avoidUntil ? this.robots[r.avoid] : null, away = avoid ? Math.atan2(r.y - avoid.y, r.x - avoid.x) : 0;
      let best = null, score = Infinity;
      for (const [ring, extra] of [[clamp(now, lo, hi), 0], [clamp(now, lo, hi) * .72, .2], [Math.max(90, lo * .5), .45]]) for (let k = 0; k < 16; k++) {
        const a = bearing + k * Math.PI / 8, x = target.x + Math.cos(a) * ring, y = target.y + Math.sin(a) * ring;
        if (!this._freeAt(x, y)) continue;
        const far = Math.hypot(x - r.x, y - r.y); if (far < D.near + 30) continue;
        let v = extra + Math.abs(far - D.leg) / 260 + D.ahead * Math.abs(angleDiff(Math.atan2(y - r.y, x - r.x), r.heading)) / Math.PI;
        if (this._blocked(x, y, target.x, target.y, T.PATH.smooth)) v += 1;
        if (!this._walkable(r.x, r.y, x, y)) v += .35;
        if (others.some(o => Math.hypot(o.x - x, o.y - y) < 90)) v += .3;
        if (avoid) v += 1.2 * Math.max(0, Math.abs(angleDiff(Math.atan2(y - r.y, x - r.x), away)) - .9);
        if (v < score - 1e-9) { score = v; best = [x, y]; }
      }
      return best || [target.x, target.y];
    }
    // Entscheiden im Pokal: Rakete holen geht vor, sonst gilt das gewählte Ziel, bis es erreicht oder verpasst ist
    _think(r) {
      if (!r.weapon) { super._think(r); return; }
      r.thinkIn = .3 + this.rng.next() * .15;
      const now = this.t, { w, h, edge } = this.bounds, rocket = now < r.avoidUntil ? null : this._rocketGoal(r), target = this._chooseTarget(r);
      if (rocket) { r.mode = 'fetch'; r.goalUntil = 0; r.goalX = rocket.x; r.goalY = rocket.y; }
      else if (!target) r.mode = 'idle';
      else {
        const low = r.hp / r.maxHp < T.CHARACTERS[r.id % 4].coverHp, left = Math.hypot(r.goalX - r.x, r.goalY - r.y);
        const going = (r.mode === 'attack' || r.mode === 'cover') && now < r.goalUntil && left > DRIVING.near && !r.nudge;
        if (!going) {
          // Angeschlagen: einmal hinter Deckung fahren, danach wieder angreifen
          const cover = low && r.mode !== 'cover' && now >= r.coverBlock ? this._coverGoal(r) : null;
          const goal = cover || this._flowGoal(r, target);
          r.mode = cover ? 'cover' : 'attack'; r.nudge = false; if (cover) r.coverBlock = now + this.pace.coverPause;
          [r.goalX, r.goalY] = goal; r.goalFor = target.id;
          r.goalUntil = now + this._travel(r.x, r.y, r.goalX, r.goalY) / r.speed + DRIVING.patience;
        }
      }
      r.goalX = clamp(r.goalX, edge + r.r + 5, w - edge - r.r - 5); r.goalY = clamp(r.goalY, edge + r.r + 5, h - edge - r.r - 5);
      this._plan(r, !r.path);
    }
    _shoot(r) {
      const shots = this.stats.shots;
      super._shoot(r);
      if (this.stats.shots !== shots && r.reloadFactor !== 1) r.cooldown *= r.reloadFactor;
    }
    // Wie in der Taktik-Arena, dazu ein Rückwärtsgang für kurze Wege nach hinten und ein Wegzähler für Beine,
    // Ketten und Rad (nur Anzeige).
    _steer(r, dt) {
      if (r.caged) return;
      if (r.mode !== 'fetch' && Math.hypot(r.vx, r.vy) < 8 && this.t - Math.max(r.shotAt ?? -9, r.nudgedAt ?? -9) > this.pace.idleSec) {
        r.nudge = true; r.nudgedAt = this.t; r.thinkIn = 0;
      }
      // Kurz vor dem Ziel gleich weiterplanen: Der Roboter rollt durch, statt anzuhalten
      if (r.mode !== 'fetch' && r.weapon && r.thinkIn < .28 && Math.hypot(r.goalX - r.x, r.goalY - r.y) < DRIVING.near) r.thinkIn = 0;
      if (r.thinkIn <= 0) this._think(r);
      r.thinkIn -= dt;
      const D = T.DRIVE, want = this._desired(r);
      if (want.speed <= 0 && this.t >= r.reverseUntil) { r.stuck.x = r.x; r.stuck.y = r.y; r.stuck.t = this.t; }
      const along = r.vx * Math.cos(r.heading) + r.vy * Math.sin(r.heading), x = r.x, y = r.y, h = r.heading;
      let drive = (along < 0 ? -1 : 1) * Math.hypot(r.vx, r.vy), target = 0;
      if (this.t < r.reverseUntil) { target = -D.reverse * r.speed; r.backing = false; }
      else if (want.speed > 0) {
        const to = Math.atan2(want.dy, want.dx), ahead = angleDiff(to, r.heading), left = this._pathLeft(r);
        if (!r.backing && Math.abs(ahead) > DRIVING.backAngle && left < DRIVING.backMax) r.backing = true;
        else if (r.backing && (Math.abs(ahead) < DRIVING.backExit || left > DRIVING.backMax * 1.3)) r.backing = false;
        const diff = r.backing ? angleDiff(to + Math.PI, r.heading) : ahead, turn = D.turn * dt;
        r.heading += clamp(diff, -turn, turn);
        if (r.heading > Math.PI) r.heading -= 2 * Math.PI; else if (r.heading < -Math.PI) r.heading += 2 * Math.PI;
        target = r.speed * want.speed * (Math.abs(diff) > D.spinAngle ? D.spinSpeed : 1) * (r.backing ? -DRIVING.backSpeed : 1);
      } else r.backing = false;
      drive = drive < target ? Math.min(target, drive + (drive < 0 ? D.brake : D.accel) * dt) : Math.max(target, drive - (drive > 0 ? D.brake : D.accel) * dt);
      r.vx = Math.cos(r.heading) * drive; r.vy = Math.sin(r.heading) * drive;
      r.x += r.vx * dt; r.y += r.vy * dt;
      this._resolveRobot(r);
      this._checkStuck(r);
      const block = want.speed > 0 && Math.hypot(r.vx, r.vy) < 14 && this.t >= r.avoidUntil ? this.robots.find(o => o !== r && o.alive && !o.caged && Math.hypot(o.x - r.x, o.y - r.y) < DRIVING.jamNear) : null;
      r.jam = block ? r.jam + dt : 0;
      if (block && r.jam > DRIVING.jamSec) { r.jam = 0; r.avoid = block.id; r.avoidUntil = this.t + DRIVING.avoidSec; r.nudge = true; r.thinkIn = 0; if (r.mode === 'fetch') r.mode = 'attack'; }
      r.odo += (drive < 0 ? -1 : 1) * Math.hypot(r.x - x, r.y - y) + Math.abs(angleDiff(r.heading, h)) * 14;
    }
    _pathLeft(r) {
      if (!r.path || !r.path.length) return 0;
      let d = 0, x = r.x, y = r.y;
      for (let i = r.pathIndex; i < r.path.length; i++) { d += Math.hypot(r.path[i][0] - x, r.path[i][1] - y); [x, y] = r.path[i]; }
      return d;
    }
  }

  const ObservedCupRound = EBS.Scrap.observe(CupRound);

  class CupEpisode extends EBS.Scrap.Episode {
    // Wird schon vom Konstruktor der Basis gerufen: Beim ersten Mal entsteht der Pokal, und statt der Runde
    // läuft zuerst der Auftakt.
    _startRound() {
      const first = !this.cup;
      if (first) {
        const rng = new EBS.RNG(hashSeed('scrap-cup-parts-v1', this.seed)), order = [0, 1, 2, 3];
        for (let i = 3; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        const turn = rng.next() < .5 ? 1 : 2, plan = [];
        // Jeder bekommt in drei Werkstätten alle drei Teile, nur in anderer Reihenfolge: im Finale ist alles gleich
        order.forEach((id, i) => { plan[id] = [0, 1, 2].map(w => KEYS[(i + w * turn) % 3]); });
        this.cup = { kind: 'arena', arenaIndex: 0, roundInArena: 0, parts: [[], [], [], []], plan, awards: null,
          finalists: null, contenders: null, slots: 0, playoffs: 0, finalWins: [0, 0, 0, 0], finals: 0, champion: null,
          koOrder: [], scene: null, sceneStart: 0, sceneUntil: 0, cues: 0 };
        // Nur für Kapitel und Auswertung, nicht Teil des Zustands-Hashes
        this.cupLog = []; this.cupMarks = [{ step: 0, title: 'Arena 1 – Scrapyard' }];
      }
      const c = this.cup;
      this.roundNumber++;
      this.roundSeed = hashSeed('scrap-cup-round-v1', this.seed, this.roundNumber);
      if (c.kind === 'arena') { c.roundInArena++; this.cfg.arena = CUP.arenas[c.arenaIndex]; }
      else this.cfg.arena = c.kind === 'final' ? CUP.finalArena : CUP.playoffArena;
      const field = c.kind === 'arena' ? [0, 1, 2, 3] : c.kind === 'final' ? c.finalists : c.contenders;
      c.koOrder = [];
      this.roundSim = new ObservedCupRound({ seed: this.roundSeed, rulesVersion: 'v4', arena: this.cfg.arena, items: 'rockets',
        portrait: this.world.h > this.world.w, short: false, upgrades: [], parts: c.parts, field, rush: c.kind === 'arena' && c.roundInArena === CUP.rounds });
      Object.defineProperty(this.roundSim, 'emit', { value: (...args) => { if (args[0] === 'ko') c.koOrder.push(args[3].team); this._event(...args); } });
      this.pauseUntil = 0; this.accumulator = 0;
      this.camera = { x: this.roundSim.bounds.w / 2, y: this.roundSim.bounds.h / 2, zoom: 1 };
      if (first) this._scene('intro', CUP.introSec); else this._beginRound();
    }
    _beginRound() {
      const c = this.cup;
      this.phase = 'running';
      this._event('round_start');
      this.roundStarts.push({ round: this.roundNumber, step: this.eventStep });
      if (c.kind === 'arena' && c.roundInArena === 1 && c.arenaIndex > 0) this._mark(`Arena ${c.arenaIndex + 1} – ${['Scrapyard', 'Foundry', 'Crossroads'][c.arenaIndex]}`);
      if (c.kind === 'playoff' && c.playoffs === 1) this._mark('Tiebreak');
      this.cupLog.push({ round: this.roundNumber, kind: c.kind, arena: this.cfg.arena, rush: this.roundSim.cup.rush, field: [...this.roundSim.cup.field], start: this.step / 60 });
    }
    _mark(title) { this.cupMarks.push({ step: this.eventStep, title }); }
    _scene(name, seconds) {
      const c = this.cup;
      c.scene = name; c.sceneStart = this.step; c.sceneUntil = this.step + Math.round(seconds * 60); c.cues = 0; this.phase = name === 'ceremony' ? 'outro' : 'scene';
      if (name === 'ceremony') this.outroUntil = c.sceneUntil;
    }
    // Töne der Szenen: [Sekunde, Art, Angaben]. Die Zeiten stehen auch der Zeichnung zur Verfügung.
    _cues() {
      const c = this.cup;
      if (c.scene === 'intro') return CupEpisode.INTRO.steps.map((at, team) => [at, 'cup_step', { team }]).concat([[CupEpisode.INTRO.call, 'cup_note', { note: 1 }]]);
      if (c.scene === 'workshop') return c.awards.map((a, i) => [CupEpisode.WORKSHOP.first + i * CupEpisode.WORKSHOP.gap, 'cup_part', { team: a.team }]);
      if (c.scene === 'finalists') return [[.9, 'cup_step', { team: c.finalists[0] }], [1.7, 'cup_step', { team: c.finalists[1] }], [2.6, 'cup_note', { note: 1 }]];
      return [[.35, 'cup_note', { note: 0 }], [.6, 'cup_note', { note: 1 }], [.85, 'cup_note', { note: 2 }], [1.3, 'cup_note', { note: 3 }]];
    }
    stepOnce() {
      const c = this.cup;
      if (this.phase === 'scene' || this.phase === 'outro') {
        this.step++; this.eventStep = this.step; this._updateCamera();
        const cues = this._cues();
        while (c.cues < cues.length && this.step - c.sceneStart >= cues[c.cues][0] * 60) {
          const [, type, details] = cues[c.cues++];
          this._event(type, details.team === undefined ? undefined : this.roundSim.bounds.w * (.14 + .24 * details.team), undefined, details);
        }
        if (this.step >= c.sceneUntil) this._sceneDone();
        return;
      }
      if (this.phase === 'pause' && this.step + 1 >= this.pauseUntil) { this.step++; this.eventStep = this.step; this._updateCamera(); this._advance(); return; }
      const before = this.completedRounds;
      super.stepOnce();
      if (this.completedRounds !== before) this._roundEnded();
    }
    _roundEnded() {
      const c = this.cup, winner = this.roundSim.winner, log = this.cupLog.at(-1);
      this.phase = 'pause'; this.pauseUntil = this.step + this.cfg.endPauseSec * 60;
      // Punkte gibt es nur in den Arenen; Stechen und Finale zählen getrennt
      if (c.kind !== 'arena') { if (winner === null) this.draws--; else this.wins[winner]--; }
      if (c.kind === 'final') {
        c.finals++;
        if (winner !== null) c.finalWins[winner]++;
        const [a, b] = c.finalists;
        if (Math.max(...c.finalWins) >= CUP.finalWins) c.champion = c.finalWins[a] > c.finalWins[b] ? a : b;
        else if (c.finals >= CUP.maxFinals) c.champion = c.finalWins[b] > c.finalWins[a] || (c.finalWins[b] === c.finalWins[a] && this.wins[b] > this.wins[a]) ? b : a;
      }
      if (winner !== null) this._event('cup_note', undefined, undefined, { note: 0, team: winner });
      Object.assign(log, { end: this.step / 60, winner, points: [...this.wins], ko: [...c.koOrder], hp: winner === null ? 0 : this.roundSim.robots[winner].hp / this.roundSim.robots[winner].maxHp });
    }
    // Nach der Ergebnispause: nächste Runde, Werkstatt, Stechen, Finale oder Siegerbild
    _advance() {
      const c = this.cup;
      if (c.kind === 'arena') {
        if (c.roundInArena < CUP.rounds) { this._startRound(); return; }
        c.awards = this.roundSim.robots.map(r => ({ team: r.id, module: c.plan[r.id][c.arenaIndex] }));
        for (const a of c.awards) c.parts[a.team].push(a.module);
        this._scene('workshop', CUP.workshopSec);
      } else if (c.kind === 'playoff') this._settlePlayoff();
      else if (c.champion !== null) { this._mark('The Trophy'); this._scene('ceremony', CUP.ceremonySec); }
      else this._startRound();
    }
    _sceneDone() {
      const c = this.cup, scene = c.scene;
      if (scene === 'ceremony') { this.phase = 'ended'; return; }
      c.scene = null;
      if (scene === 'intro') { this._beginRound(); return; }
      if (scene === 'workshop') {
        if (c.arenaIndex < CUP.arenas.length - 1) { c.arenaIndex++; c.roundInArena = 0; this._startRound(); return; }
        this._qualify(); return;
      }
      c.kind = 'final'; this._startRound();
    }
    ranking() { return [0, 1, 2, 3].sort((a, b) => this.wins[b] - this.wins[a] || a - b); }
    // Die besten zwei kommen weiter. Ist die Grenze nicht eindeutig, spielen die Punktgleichen ein Stechen.
    _qualify() {
      const c = this.cup, order = this.ranking(), line = this.wins[order[1]];
      const safe = order.filter(id => this.wins[id] > line), tied = order.filter(id => this.wins[id] === line);
      c.slots = 2 - safe.length;
      if (tied.length === c.slots) { this._finalists([...safe, ...tied]); return; }
      c.contenders = [...tied].sort((a, b) => a - b); c.kind = 'playoff'; c.playoffs = 1; this._startRound();
    }
    _settlePlayoff() {
      const c = this.cup, winner = this.roundSim.winner;
      if (winner === null && c.playoffs < CUP.maxPlayoffs) { c.playoffs++; this._startRound(); return; }
      const places = [...(winner === null ? [] : [winner]), ...c.koOrder.slice().reverse()].filter((id, i, all) => all.indexOf(id) === i);
      const line = this.wins[c.contenders[0]];
      this._finalists([...this.ranking().filter(id => this.wins[id] > line), ...places.slice(0, c.slots)]);
    }
    _finalists(ids) { this.cup.finalists = [...ids]; this._mark('The Final – Sunny Yard'); this._scene('finalists', CUP.finalistsSec); }
    champions() { return this.cup.champion === null ? super.champions() : [this.cup.champion]; }
    snapshot() {
      const s = super.snapshot(), c = this.cup;
      return { ...s, cup: JSON.parse(JSON.stringify(c)), summary: c.champion !== null ? `Pokal · ${NAMES[c.champion]} gewinnt`
        : c.scene ? `Pokal · ${{ intro: 'Auftakt', workshop: 'Werkstatt', finalists: 'Finalisten', ceremony: 'Siegerbild' }[c.scene]}` : `Runde ${this.roundNumber} · ${s.alive} Roboter` };
    }
    stateHash() { return fnv1a(super.stateHash() + JSON.stringify(this.cup)).toString(16).padStart(8, '0'); }
    checkInvariants() {
      const c = this.cup, skip = ['Rundensummen inkonsistent', 'Rundenzähler inkonsistent'];
      const errors = super.checkInvariants().errors.filter(e => !skip.includes(e));
      const arenaRounds = Math.min(this.completedRounds, CUP.rounds * CUP.arenas.length);
      if (this.wins.reduce((a, b) => a + b, this.draws) !== arenaRounds) errors.push('Pokal: Punktesumme');
      if (this.roundNumber !== this.completedRounds + (this.phase === 'running' || c.scene === 'intro' ? 1 : 0)) errors.push('Pokal: Rundenzähler');
      if (c.parts.some(p => p.length > CUP.arenas.length || new Set(p).size !== p.length)) errors.push('Pokal: Ausbauteile');
      if (c.finalists && (c.finalists.length !== 2 || c.finalists[0] === c.finalists[1])) errors.push('Pokal: Finalisten');
      if (c.champion !== null && !c.finalists.includes(c.champion)) errors.push('Pokal: Sieger');
      return { ok: !errors.length, errors };
    }
    // Kapitel für die Videobeschreibung, ohne den Sieger zu verraten
    chapters() { return this.cupMarks.length > 1 ? this.cupMarks.map(m => ({ timeSec: Number((m.step / 60).toFixed(3)), title: m.title })) : null; }
  }
  // Zeiten der Szenen in Sekunden, gemeinsam für Ton und Zeichnung
  CupEpisode.INTRO = { steps: [1.9, 2.8, 3.7, 4.6], call: 5.6 };
  CupEpisode.WORKSHOP = { first: 1.3, gap: 1.05 };

  EBS.ScrapCup = { CUP, NAMES, TRAITS, SEEDS, DRIVING, RUSH, PACE, Round: CupRound, Episode: CupEpisode };
})();
