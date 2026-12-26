/* Scrap Wars, Pokal: Darstellung. Baut auf der Szene der Taktik-Arena auf (scrap.js) und ersetzt Figuren, Kopfleiste und
 * Rundenbanner; dazu kommen Auftakt, Werkstatt, Finalisten und Siegerbild. Liest die Simulation nur und bleibt
 * zustandslos: Jede Bewegung folgt aus Episodenschritt, Rundenzeit und Ereignisprotokoll (Seek-Regel). */
(function () {
  'use strict';
  const { ArenaRenderer, ScrapRenderer } = EBS.ScrapRender, A = EBS.ScrapCupArt, CUP = EBS.ScrapCup;
  const { LOOK, INK, noise, rgba, mix, circle, oval, rect, poly, line, lin, rad, paint } = A;
  const TAU = Math.PI * 2, HEAVY = '"Segoe UI Black", "Segoe UI", Arial, sans-serif', LABEL = 1.35;
  const clamp01 = v => Math.max(0, Math.min(1, v)), ease = u => 1 - (1 - clamp01(u)) ** 3;
  // Einschwingen mit leichtem Überschießen
  const pop = u => { u = clamp01(u); return u === 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
  const ARENA_NAMES = { yard: 'SCRAPYARD', foundry: 'FOUNDRY', crossroads: 'CROSSROADS', sunshine: 'SUNNY YARD' };
  const FLOOR = { yard: ['#7d6340', '#5f4a30', '#3b2d1f', 'rgba(255,190,110,.35)'], foundry: ['#3a302e', '#2a2325', '#191619', 'rgba(255,170,120,.14)'], crossroads: ['#6a5f94', '#4d4574', '#2b2746', 'rgba(190,160,255,.28)'] };
  // Wirkung der Ausbauteile in Worten, die man in einer Sekunde versteht
  const PART_TEXT = { plating: ['MORE ARMOR', 'a bit slower'], drive: ['MORE SPEED', 'less armor'], capacitor: ['FASTER FIRE', 'less armor'] };
  const PARTY = ['#ff725e', '#54dce8', '#ffce63', '#b0e779', '#ffffff', '#c49bff'];

  function write(g, value, x, y, size, color = '#ffffff', align = 'center', outline = .2) {
    g.save(); g.font = `900 ${size}px ${HEAVY}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (outline) { g.strokeStyle = INK; g.lineWidth = size * outline; g.strokeText(value, x, y); }
    g.fillStyle = color; g.fillText(value, x, y); g.restore();
  }
  const widthOf = (g, value, size) => { g.save(); g.font = `900 ${size}px ${HEAVY}`; const w = g.measureText(value).width; g.restore(); return w; };

  const star5 = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

  class CupArena extends ArenaRenderer {
    _robot(g, robot, t) {
      if (robot.out) return;
      const s = this.episode, fx = EBS.ScrapEffectsArt, now = s.step / 60, dead = robot.alive === false || robot.hp <= 0;
      const share = robot.hp / robot.maxHp, stage = share > 2 / 3 ? 0 : share > 1 / 3 ? 1 : 2, C = LOOK[robot.id];
      const shotAge = t - ((robot.flashUntil || -1) - .11), hurtAge = t - ((robot.hurtUntil || 0) - .22);
      const cheer = this.cheer && this.cheer.id === robot.id ? this.cheer.sec - .35 : -1;
      const state = { heading: robot.heading ?? robot.angle, aim: robot.angle, odo: robot.odo || 0, t: now, speed: dead ? 0 : Math.hypot(robot.vx, robot.vy), stage, dead,
        modules: robot.modules, mood: dead ? 'dead' : cheer > 0 ? 'joy' : hurtAge >= 0 && hurtAge < .3 ? 'shock' : stage === 2 ? 'worried' : 'normal',
        hurt: hurtAge >= 0 && hurtAge < .1 ? 1 - hurtAge / .1 : 0, kick: dead ? 0 : fx.recoil(shotAge),
        gun: robot.weapon ? q => { A.gun(q, robot.id, robot.weapon.kind, robot.weapon.ammo > 0); fx.muzzle(q, robot.weapon.kind === 'rocket' ? 44 : 42, shotAge, C.text, this.sunny); } : null };
      if (dead) {
        let ko = null;
        for (let i = s.events.length - 1; i >= 0 && s.events[i].round === s.roundNumber; i--) if (s.events[i].type === 'ko' && s.events[i].team === robot.id) { ko = s.events[i]; break; }
        if (ko) { state.pop = Math.max(0, now - ko.step / 60); state.popDir = noise(ko.seq, 7) * TAU; state.popSpin = (noise(ko.seq, 9) < .5 ? -1 : 1) * (6 + 5 * noise(ko.seq, 10)); }
      }
      // Siegestanz: jeder feiert auf seine Art
      if (cheer > 0) {
        const e = cheer, k = clamp01(e / .3);
        if (robot.id === 0) { state.heading += e * 6; state.odo += e * 260; state.speed = 90; }
        else if (robot.id === 1) { state.lift = Math.abs(Math.sin(e * 6.5)) * 20 * k; state.odo += e * 150; state.aim += Math.sin(e * 5) * .5; }
        else if (robot.id === 2) { state.squash = Math.sin(e * 13) * .15 * k; state.lift = Math.max(0, Math.sin(e * 6.5)) * 9; state.odo += e * 60; }
        else { state.aim += e * 9; state.heading += e * 9; state.lift = 8 * k; state.odo += e * 200; }
      }
      g.save(); g.translate(robot.x + (robot.nudgeX || 0) * 1.4, robot.y + (robot.nudgeY || 0) * 1.4);
      // Ring in der eigenen Farbe am Boden: Man findet seinen Roboter auch im Getümmel
      if (!dead) { circle(g, 0, 0, 36); g.fillStyle = rgba(C.text, .15); g.fill(); g.strokeStyle = rgba(C.text, .75); g.lineWidth = 2.6; g.stroke(); }
      g.scale(1.1, 1.1); A.top(g, robot.id, state);
      // Qualm und Funken bei wenig Leben
      if (!dead && stage === 2) for (let i = 0; i < 3; i++) { const u = (now * .7 + i / 3 + robot.id * .13) % 1; circle(g, -12 + Math.sin(u * 5 + i) * 5, -10 - u * 34, 4 + u * 9); g.fillStyle = rgba('#59626a', (1 - u) * .38); g.fill(); }
      g.restore();
    }
    _pickup(g, p, t) { EBS.ScrapDaylightArt.coin(g, p, t); }
    _labels(g, robots, width, height) {
      const k = LABEL;
      for (const { robot, x, y, ammoY } of this._labelLayout(robots, width, height, k)) {
        const color = LOOK[robot.id].text, hp = clamp01(robot.hp / robot.maxHp);
        rect(g, x, y, 58 * k, 16.5 * k, 4 * k); g.fillStyle = rgba('#0c1820', .9); g.fill();
        write(g, robot.name, x + 29 * k, y + 5.8 * k, 9.6 * k, color, 'center', 0);
        rect(g, x + 4 * k, y + 11.6 * k, 50 * k, 3.4 * k, 1.5 * k); g.fillStyle = '#03080c'; g.fill();
        if (hp > 0) { rect(g, x + 4 * k, y + 11.6 * k, 50 * k * hp, 3.4 * k, Math.min(1.5, 25 * hp) * k); g.fillStyle = hp < .3 ? '#ff5a3c' : color; g.fill(); }
        if (robot.weapon) {
          const rocket = robot.weapon.kind === 'rocket', count = Math.min(12, robot.weapon.maxAmmo), n = clamp01(robot.weapon.ammo / robot.weapon.maxAmmo) * count, w = (rocket ? 9 : 3) * k, gap = 1.7 * k, total = count * w + (count - 1) * gap;
          for (let i = 0; i < count; i++) { rect(g, robot.x - total / 2 + i * (w + gap), ammoY, w, 3.2 * k, k); g.fillStyle = i < n ? rocket ? '#ff7a45' : '#dff1f5' : rgba('#0c1820', .55); g.fill(); }
        }
      }
    }
  }

  class CupRenderer extends ScrapRenderer {
    constructor(ctx) {
      super(ctx);
      const size = this.arenaCanvas.width || 1; this.arena.destroy?.();
      this.arena = new CupArena(this.arenaCanvas, { dpr: 1, quality: 1 });
      this.arena.episode = this.sim; this.arena.materialArena = true; this.arena.setSize(size, size);
      this.res = Math.max(.5, Math.min(2, ctx.renderScale || 1)); this.stages = new Map();
    }
    // Banner und Kopfleiste zeichnet der Pokal auf jeder Karte selbst
    _usesDarkMaterialArt() { return true; }
    workshopPanel() {}
    _fxScene(mapPoint, robots) { const scene = super._fxScene(mapPoint, robots); scene.turrets = []; return scene; }
    _weaponBadges(g, robots, width, height) {
      for (const { robot, x, y } of this.arena._labelLayout(robots, width, height, LABEL)) if (robot.weapon && robot.weapon.kind === 'rocket') EBS.ScrapDaylightArt.badge(g, x - 8 * LABEL, y + 8 * LABEL, 'rocket', .55 * LABEL, 1);
    }
    // Startkisten mit dem Gesicht des Roboters auf dem Deckel
    _paintCrates(g, r, portrait, sunny, layer) {
      super._paintCrates(g, r, portrait, sunny, layer);
      if (layer !== 'top') return;
      for (const c of r.crates) {
        if (c.open || r.t < c.landAt) continue;
        const x = c.x + c.w / 2, y = c.y + c.h / 2, left = c.openAt - r.t, px = portrait ? r.bounds.h - y : x, py = portrait ? x : y;
        g.save(); g.translate(px, py); if (left < .45) g.rotate(.06 * (1 - left / .45) * Math.sin(r.t * 52 + c.id));
        g.drawImage(A.portrait(c.id, left < .45 ? 'joy' : 'normal'), -23, -23, 46, 46); g.restore();
      }
    }
    paint(g) {
      const s = this.sim, c = s.cup, { w, h } = this.world;
      this.arena.sunny = s.cfg.arena === 'sunshine';
      const winner = s.phase === 'pause' ? s.roundSim.winner : null;
      this.arena.cheer = winner === null ? null : { id: winner, sec: this._pauseSec() };
      if (c.scene) {
        // Szenen sind für 1920 × 1080 entworfen und werden in jedes Format eingepasst
        const k = Math.min(w / 1920, h / 1080), t = (s.step - c.sceneStart) / 60;
        g.fillStyle = '#0d1420'; g.fillRect(0, 0, w, h);
        g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); g.lineJoin = 'round'; g.lineCap = 'round';
        this['_' + c.scene](g, t, (c.sceneUntil - c.sceneStart) / 60); g.restore();
        const left = (c.sceneUntil - s.step) / 60;
        if (c.scene !== 'intro' && t < .3) this._iris(g, t / .3); else if (c.scene !== 'ceremony' && left < .3) this._iris(g, left / .3);
        return;
      }
      this._floorMood(); this.paintMaterialArena(g);
      const start = s.roundStarts.length ? (s.step - s.roundStarts.at(-1).step) / 60 : 9, left = s.phase === 'pause' ? (s.pauseUntil - s.step) / 60 : 9;
      if (s.phase === 'running') { this._koWords(g); this._roundTitle(g, start); }
      if (start < .3) this._iris(g, start / .3); else if (left < .28) this._iris(g, left / .28);
    }
    // Jede Industriekarte bekommt eine eigene Farbstimmung (heller Sand, dunkles Gusseisen, Violett: Farben, die kein Roboter trägt). Nur der Boden wird
    // eingefärbt; Deckung, Roboter und Effekte bleiben, wie sie sind.
    _floorMood() {
      const s = this.sim, l = this.layout, arena = s.cfg.arena, mood = FLOOR[arena]; if (!mood) return;
      const key = `map:${l.arenaW}:${l.arenaH}:${arena}`; if (this.materialFloorKey === key) return;
      const base = EBS.ScrapMaterialArt.floor(s.roundSim.seed, l.arenaW, l.arenaH, false, arena), c = A.canvasOf(base.width, base.height), g = c.getContext('2d'), { width: w, height: h } = c;
      g.drawImage(base, 0, 0); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, w / 2, h / 2, Math.hypot(w, h) / 2, w / 2, h / 2, [0, mood[0]], [.6, mood[1]], [1, mood[2]]); g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = mood[3]; g.fillRect(0, 0, w, h);
      this.materialFloor = c; this.materialFloorKey = key;
    }
    _pauseSec() { return this.sim.cfg.endPauseSec - (this.sim.pauseUntil - this.sim.step) / 60; }
    _iris(g, k) {
      const { w, h } = this.world, R = Math.hypot(w, h) / 2 * ease(clamp01(k));
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h / 2, Math.max(0, R), 0, TAU, true); g.fillStyle = '#0d1420'; g.fill('evenodd');
      if (R > 4) { circle(g, w / 2, h / 2, R); g.strokeStyle = '#ffd34d'; g.lineWidth = 14; g.stroke(); } g.restore();
    }
    // Bildschirmpunkt zu einem Punkt der Arena
    _screen(x, y) { const l = this.layout, r = this.sim.roundSim; return l.kind === 'portrait' ? [l.x + (r.bounds.h - y) * l.scale, l.y + x * l.scale] : [l.x + x * l.scale, l.y + y * l.scale]; }
    _koWords(g) {
      const s = this.sim, words = ['BONK!', 'KABOOM!', 'OUCH!', 'CRUNCH!', 'POW!'];
      for (let i = s.events.length - 1; i >= 0 && s.events[i].round === s.roundNumber; i--) {
        const e = s.events[i]; if (e.type !== 'ko') continue; const age = (s.step - e.step) / 60; if (age > 1.1) continue;
        const [x, y] = this._screen(e.arenaX, e.arenaY), k = pop(age / .2) * (1 - ease((age - .8) / .3) * .9), l = this.layout;
        const xx = Math.max(l.x + 170, Math.min(l.x + l.width - 170, x)), yy = Math.max(l.y + 70, y - 78 - 24 * ease(age));
        g.save(); g.globalAlpha = clamp01((1.1 - age) / .25); g.translate(xx, yy); g.rotate(-.1 + noise(e.seq, 3) * .2); g.scale(k, k);
        g.beginPath(); for (let j = 0; j < 22; j++) { const a = j / 22 * TAU, r = (j % 2 ? .74 : 1); g.lineTo(Math.cos(a) * 158 * r, Math.sin(a) * 70 * r); } g.closePath(); paint(g, '#ffe14d', 6);
        write(g, words[e.seq % words.length], 0, 2, 50, LOOK[e.team].base, 'center', .22); g.restore();
      }
    }
    _roundTitle(g, t) {
      const s = this.sim, c = s.cup, l = this.layout, x = l.x + l.width / 2, y = l.y + l.height * .42; let head, sub, color = '#ffffff', stay = 1.35;
      if (c.kind === 'arena') {
        if (c.roundInArena === 1) { head = ARENA_NAMES[s.cfg.arena]; sub = `ARENA ${c.arenaIndex + 1} OF 3`; stay = 2.1; color = '#ffd34d'; }
        else if (s.roundSim.cup.rush) { head = 'ROCKET RUSH!'; sub = c.arenaIndex === 2 ? 'LAST CHANCE TO SCORE' : 'ROCKETS THREE TIMES FASTER'; stay = 1.9; color = '#ff8a4d'; }
        else { head = `ROUND ${c.roundInArena}`; }
      } else if (c.kind === 'playoff') { head = 'TIEBREAK!'; sub = c.slots === 1 ? 'ONLY ONE GOES TO THE FINAL' : 'LAST TWO GO TO THE FINAL'; stay = 2.2; color = '#ff8a4d'; }
      else if (Math.max(...c.finalWins) === 0) { head = 'THE FINAL'; sub = 'FIRST TO 2 WINS THE CUP'; stay = 2.1; color = '#ffd34d'; }
      else if (Math.min(...c.finalists.map(id => c.finalWins[id])) === 1) { head = 'LAST ROUND!'; sub = 'WINNER TAKES THE CUP'; stay = 2.2; color = '#ff5a3c'; }
      else { const id = c.finalists.find(f => c.finalWins[f] === 1); head = `FINAL ROUND ${c.finals + 1}`; sub = id === undefined ? '' : `MATCH POINT ${CUP.NAMES[id]}`; stay = 1.9; }
      if (t > stay) return;
      const k = pop(t / .28), out = clamp01((stay - t) / .22), size = this.world.w > this.world.h ? 118 : 88;
      g.save(); g.globalAlpha = out; g.translate(x + (1 - out) * 90, y); g.scale(k, k);
      const wide = Math.max(widthOf(g, head, size), sub ? widthOf(g, sub, size * .36) : 0) / 2 + 74, tall = sub ? size * .98 : size * .66;
      poly(g, [[-wide + 24, -tall], [wide + 24, -tall], [wide - 24, tall], [-wide - 24, tall]]); paint(g, rgba('#101a26', .88)); poly(g, [[-wide + 24, -tall], [-wide + 40, -tall], [-wide - 8, tall], [-wide - 24, tall]]); paint(g, color); poly(g, [[wide + 8, -tall], [wide + 24, -tall], [wide - 24, tall], [wide - 40, tall]]); paint(g, color);
      write(g, head, 0, sub ? -size * .2 : 0, size, color, 'center', .12); if (sub) write(g, sub, 0, size * .56, size * .36, '#ffffff', 'center', 0); g.restore();
    }
    // Stand während der Ergebnispause: Der neue Punkt zählt erst, wenn der Stern angekommen ist
    _points(id) { const s = this.sim, c = s.cup, late = s.phase === 'pause' && s.roundSim.winner === id && this._pauseSec() < 1.25 ? 1 : 0; return (c.kind === 'final' ? c.finalWins[id] : s.wins[id]) - (c.kind === 'playoff' ? 0 : late); }
    _story() {
      const s = this.sim, c = s.cup, id = s.roundSim.winner, log = s.cupLog, now = log.at(-1);
      if (id === null) return 'NOBODY SCORES';
      if (c.kind === 'final') return c.champion !== null ? 'THE CUP IS MINE!' : Math.min(...c.finalists.map(f => c.finalWins[f])) === 1 ? 'IT\'S ALL TIED UP!' : 'ONE MORE WIN FOR THE CUP';
      if (c.kind === 'playoff') return 'GOES TO THE FINAL!';
      const before = s.wins.map((v, i) => v - (i === id ? 1 : 0)), best = Math.max(...before.filter((_, i) => i !== id));
      if (now.hp < .08) return 'BARELY ALIVE!';
      if (log.length > 2 && log.at(-2).winner === id && log.at(-3).winner === id) return 'THREE IN A ROW!';
      if (log.length > 1 && s.wins[id] > best && before[id] <= best) return 'TAKES THE LEAD!';
      if (log.length > 1 && s.wins[id] === best) return 'TIED FOR FIRST!';
      if (before[id] === 0) return log.length === 1 ? 'SCORES FIRST!' : 'FINALLY SCORES!';
      if (log.length > 1 && log.at(-2).winner === id) return 'TWO IN A ROW!';
      return 'SCORES AGAIN!';
    }
    materialRoundBanner(g) {
      const s = this.sim, c = s.cup, l = this.layout, r = s.roundSim, t = this._pauseSec(), id = r.winner;
      if (s.phase !== 'pause') return;
      const [wx, wy] = id === null ? [l.x + l.width / 2, 0] : this._screen(r.robots[id].x, r.robots[id].y);
      // Konfetti rund um den Sieger
      if (id !== null && t > .3 && t < 2.6) for (let i = 0; i < 46; i++) {
        const a = noise(s.roundNumber, i) * TAU, u = t - .3, v = 190 + noise(s.roundNumber + 5, i) * 260, x = wx + Math.cos(a) * v * ease(u / 1.1), y = wy + Math.sin(a) * v * .75 * ease(u / 1.1) + 190 * u * u - 40;
        g.save(); g.globalAlpha = clamp01((2.6 - t) / .6); g.translate(x, y); g.rotate(u * 7 + i); g.scale(1, Math.cos(u * 9 + i)); g.fillStyle = i % 2 ? LOOK[id].text : PARTY[i % PARTY.length]; g.fillRect(-8, -5, 16, 10); g.restore();
      }
      if (t < .45) return;
      const k = pop((t - .45) / .3), W = Math.min(940, l.width - 40), H = 214, scale = W / 940, y = wy > l.y + l.height / 2 ? l.y + 142 : l.y + l.height - 138;
      g.save(); g.translate(l.x + l.width / 2, y); g.scale(k * scale, k * scale);
      rect(g, -470, -H / 2, 940, H, 30); paint(g, rgba('#121d2a', .95), 6, id === null ? '#c2c9c6' : LOOK[id].text);
      if (id === null) { write(g, 'DOUBLE K.O.!', 0, -18, 84); write(g, 'NOBODY SCORES', 0, 54, 34, '#c8d4da', 'center', 0); g.restore(); return; }
      g.save(); rect(g, -466, -H / 2 - 120, 330, H + 116, 26); g.clip(); circle(g, -316, 20, 150); paint(g, rgba(LOOK[id].text, .2));
      A.front(g, id, -316, H / 2 - 8 + [0, 0, 0, 0][id], [1.16, 1.02, 1.12, 1.1][id], { t: s.step / 60, mood: 'joy', modules: r.robots[id].modules, shadow: false, squash: Math.sin(t * 11) * .035, odo: t * 60, step: .5, hands: id === 1 ? null : [[-FRONT_HAND[id], -190], [FRONT_HAND[id], -190]] }); g.restore();
      const name = `${CUP.NAMES[id]} WINS!`, size = Math.min(82, 82 * 520 / widthOf(g, name, 82)); write(g, name, -150, -52, size, LOOK[id].text, 'left', .14);
      write(g, this._story(), -148, 8, 34, '#ffffff', 'left', 0);
      // Stand aller Beteiligten, der neue Stern fliegt ein
      const field = r.cup.field, gap = 142, x0 = -112;
      if (c.kind !== 'playoff') field.forEach((f, i) => {
        const x = x0 + i * gap, fresh = f === id && t > 1.25 ? 1 + .5 * Math.max(0, 1 - (t - 1.25) / .35) : 1;
        g.drawImage(A.portrait(f, f === id ? 'joy' : 'normal'), x - 34, 32, 64, 64); g.save(); g.translate(x + 60, 65); g.scale(fresh, fresh); write(g, String(this._points(f)), 0, 0, 50, f === id ? '#ffd34d' : '#e6eef1', 'center', .12); g.restore();
        if (f === id && t > .75 && t < 1.25) { const u = ease((t - .75) / .5); g.save(); g.translate(-316 + (x + 60 + 316) * u, -60 + 125 * u - Math.sin(Math.PI * u) * 90); g.rotate(u * 5); star5(g, 0, 0, 40 - 12 * u); paint(g, '#ffd34d', 5); g.restore(); }
      });
      g.restore();
    }
    // Kopfleiste: links Arena und Runde, rechts je Roboter Gesicht, Name, Leben, Teile und Punkte
    materialHud(g) {
      const s = this.sim, c = s.cup, r = s.roundSim, { w, h } = this.world, wide = w > h, field = r.cup.field;
      const bar = wide ? 80 : 130; g.fillStyle = '#0e1722'; g.fillRect(0, 0, w, bar); g.fillStyle = '#1d2c3b'; g.fillRect(0, bar - 3, w, 3);
      const head = c.kind === 'arena' ? ARENA_NAMES[s.cfg.arena] : c.kind === 'final' ? 'THE FINAL' : 'TIEBREAK', sub = c.kind === 'arena' ? `ROUND ${c.roundInArena} OF 4` : c.kind === 'final' ? 'FIRST TO 2' : 'ONE LAST SPOT';
      write(g, head, 24, wide ? 28 : 24, 31, '#ffffff', 'left', 0); write(g, c.kind === 'playoff' && c.slots === 2 ? 'TWO SPOTS LEFT' : sub, wide ? 25 : 420, wide ? 58 : 25, 18, '#ffd34d', 'left', 0);
      if (c.kind === 'arena') for (let i = 0; i < 4; i++) { const x = (wide ? 208 : 610) + i * 21; circle(g, x, wide ? 58 : 25, 6.5); g.fillStyle = i < c.roundInArena - 1 ? '#ffd34d' : i === c.roundInArena - 1 ? '#ffffff' : '#33475a'; g.fill(); }
      const x0 = wide ? 318 : 10, y0 = wide ? 7 : 52, gap = 10, H = wide ? 64 : 70, W = (w - x0 - 12 - gap * (field.length - 1)) / field.length, top = Math.max(...field.map(f => this._points(f)));
      field.forEach((f, i) => {
        const robot = r.robots[f], x = x0 + i * (W + gap), C = LOOK[f], alive = robot.alive, hp = clamp01(robot.hp / robot.maxHp), won = s.phase === 'pause' && r.winner === f;
        rect(g, x, y0, W, H, 14); g.fillStyle = alive ? mix(C.dark, '#0e1722', .52) : '#19222c'; g.fill(); if (won) { g.strokeStyle = C.text; g.lineWidth = 4; g.stroke(); }
        g.drawImage(A.portrait(f, !alive ? 'dead' : won ? 'joy' : hp < 1 / 3 ? 'worried' : 'normal'), x + 4, y0 + H / 2 - 32, 64, 64);
        const compact = W < 300, nx = x + 76, size = compact ? 21 : 26; write(g, CUP.NAMES[f], nx, y0 + 19, size, alive ? C.text : '#73828c', 'left', 0);
        if (!compact) robot.modules.forEach((m, j) => { g.globalAlpha = alive ? 1 : .45; A.part(g, m, nx + widthOf(g, CUP.NAMES[f], size) + 26 + j * 31, y0 + 18, .4, 0); g.globalAlpha = 1; });
        const bw = W - 76 - (compact ? 56 : c.kind === 'final' ? 136 : 84); rect(g, nx, y0 + H - 25, bw, 14, 7); g.fillStyle = '#060c12'; g.fill();
        if (alive && hp > 0) { rect(g, nx, y0 + H - 25, Math.max(8, bw * hp), 14, Math.min(7, bw * hp / 2)); g.fillStyle = hp < .3 ? '#ff5a3c' : C.text; g.fill(); rect(g, nx + 4, y0 + H - 23, Math.max(0, bw * hp - 8), 4, 2); g.fillStyle = rgba('#ffffff', .4); g.fill(); }
        else write(g, 'K.O.', nx + bw / 2, y0 + H - 18, 16, '#93a1aa', 'center', 0);
        const px = x + W - (compact ? 26 : 40);
        if (c.kind === 'final') for (let j = 0; j < 2; j++) { star5(g, px - 40 + j * 50, y0 + H / 2 + 1, 24); paint(g, j < this._points(f) ? '#ffd34d' : '#2b3c4d', 3.5, j < this._points(f) ? INK : '#5f7486'); }
        else { const p = this._points(f), lead = p === top && p > 0; write(g, String(p), px, y0 + H / 2 + 1, compact ? 38 : 46, lead ? '#ffd34d' : '#ffffff', 'center', .1); }
      });
    }

    // ---- Kulissen, je einmal gezeichnet
    _stage(name, draw) {
      if (!this.stages.has(name)) { const c = A.canvasOf(1920 * this.res, 1080 * this.res), g = c.getContext('2d'); g.scale(this.res, this.res); g.lineJoin = 'round'; g.lineCap = 'round'; draw(g); this.stages.set(name, c); }
      return this.stages.get(name);
    }
    _stadium(g, t, beams = 1) {
      g.drawImage(this._stage('hall', q => {
        q.fillStyle = lin(q, 0, 0, 0, 780, [0, '#1a2450'], [.55, '#3b3f8f'], [1, '#7a4f9e']); q.fillRect(0, 0, 1920, 1080);
        for (let i = 0; i < 13; i++) { q.fillStyle = rgba('#0d1433', .28); q.fillRect(i * 160 - 8, 0, 16, 700); } for (const y of [70, 128]) { q.fillStyle = rgba('#0d1433', .5); q.fillRect(0, y, 1920, 14); } for (let x = 0; x < 1920; x += 64) { line(q, x, 77, x + 32, 135, rgba('#0d1433', .5), 7); line(q, x + 32, 135, x + 64, 77, rgba('#0d1433', .5), 7); }
        for (let i = 0; i < 25; i++) { const x = i * 80, y = 190 + Math.sin(i / 24 * Math.PI) * 46; poly(q, [[x - 24, y], [x + 24, y], [x, y + 50]]); paint(q, [LOOK[0].base, LOOK[1].base, LOOK[2].base, LOOK[3].base][i % 4], 4); }
        q.beginPath(); for (let i = 0; i <= 24; i++) q.lineTo(i * 80, 190 + Math.sin(i / 24 * Math.PI) * 46); q.strokeStyle = INK; q.lineWidth = 6; q.stroke();
      }), 0, 0, 1920, 1080);
      // Publikum: kleine Roboterköpfe in zwei Reihen, wippen gegeneinander
      for (const row of [0, 1]) g.drawImage(this._stage('crowd' + row, q => { for (let i = -1; i < 27; i++) {
        const x = i * 76 + row * 38, y = 600 + row * 74 + noise(row + 3, i + 2) * 16, tone = mix(row ? '#2c2a63' : '#252a5e', '#4c4a97', noise(row + 9, i + 2) * .5), kind = Math.floor(noise(row + 21, i + 2) * 3);
        if (kind === 0) rect(q, x - 30, y - 34, 60, 100, 14); else if (kind === 1) circle(q, x, y, 34); else { q.beginPath(); q.moveTo(x - 32, y + 60); q.lineTo(x - 32, y - 6); q.quadraticCurveTo(x, y - 62, x + 32, y - 6); q.lineTo(x + 32, y + 60); q.closePath(); } paint(q, tone, 5, '#171a40');
        line(q, x, y - 36, x, y - 52, '#171a40', 5); circle(q, x, y - 54, 6); paint(q, PARTY[(i + 9) % 4], 3, '#171a40'); for (const d of [-1, 1]) { circle(q, x + d * 12, y - 4, 8); paint(q, '#ffeeb0', 3, '#171a40'); circle(q, x + d * 12, y - 2, 3.4); paint(q, '#171a40'); }
      } }), 0, -9 * Math.abs(Math.sin(t * 4.2 + row * 1.6)), 1920, 1080);
      g.drawImage(this._stage('deck', q => {
        q.fillStyle = lin(q, 0, 730, 0, 1080, [0, '#4a3b6e'], [.12, '#6d5897'], [1, '#2b2450']); q.fillRect(0, 730, 1920, 350); q.fillStyle = '#ffd34d'; q.fillRect(0, 730, 1920, 10); q.fillStyle = INK; q.fillRect(0, 740, 1920, 5);
        for (let i = -12; i <= 12; i++) line(q, 960 + i * 78, 746, 960 + i * 190, 1080, rgba('#1c1840', .4), 4); for (const y of [790, 860, 960]) line(q, 0, y, 1920, y, rgba('#1c1840', .4), 4); q.fillStyle = rad(q, 960, 860, 900, 960, 840, [0, rgba('#ffe7a6', .34)], [1, rgba('#ffe7a6', 0)]); q.fillRect(0, 745, 1920, 335);
      }), 0, 0, 1920, 1080);
      for (let i = 0; i < 4 * beams; i++) { const x = 240 + i * 480, a = Math.sin(t * .8 + i * 1.7) * .3 + (i < 2 ? .18 : -.18); g.save(); g.translate(x, -20); g.rotate(-a); g.fillStyle = lin(g, 0, 0, 0, 900, [0, rgba('#fff3c4', .3)], [1, rgba('#fff3c4', 0)]); poly(g, [[-26, 0], [26, 0], [170, 940], [-170, 940]]); g.fill(); g.restore(); }
    }
    _rays(g, x, y, r, t, color = '#fff0b0') { g.save(); g.translate(x, y); g.rotate(t * .25); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); poly(g, [[0, 0], [-r * .13, -r], [r * .13, -r]]); g.fillStyle = lin(g, 0, 0, 0, -r, [0, rgba(color, .4)], [1, rgba(color, 0)]); g.fill(); } g.restore(); }
    _plate(g, id, x, y, size = 40, note) { const w = Math.max(widthOf(g, CUP.NAMES[id], size), note ? widthOf(g, note, size * .5) : 0) / 2 + 28, h = note ? size * 1.05 : size * .72; rect(g, x - w, y - h, w * 2, h * 2, 18); paint(g, rgba('#101a26', .93), 5, LOOK[id].text); write(g, CUP.NAMES[id], x, y - (note ? size * .34 : 0) + 1, size, LOOK[id].text, 'center', 0); if (note) write(g, note, x, y + size * .52, size * .5, '#ffffff', 'center', 0); }
    _pedestal(g, x, y, w, h) { rect(g, x - w / 2, y, w, h, 10); paint(g, lin(g, x - w / 2, 0, x + w / 2, 0, [0, '#8d7fc0'], [.4, '#c9bdf0'], [1, '#5b4d8f']), 6); rect(g, x - w / 2 - 16, y - 24, w + 32, 34, 10); paint(g, lin(g, 0, y - 24, 0, y + 10, [0, '#fff3b8'], [.5, '#ffd34d'], [1, '#c67c14']), 6); }

    // Auftakt: alle vier ab dem ersten Bild, dann jeder kurz im Licht, zuletzt die Frage an den Zuschauer
    _intro(g, t) {
      const T = CUP.Episode.INTRO, xs = [262, 668, 1252, 1658], y = 948; this._stadium(g, t);
      this._rays(g, 960, 360, 520, t); this._pedestal(g, 960, 540, 190, 400); A.trophy(g, 960, 516 + Math.sin(t * 2.4) * 5, 1.42, t);
      const active = T.steps.findIndex((at, i) => t >= at && t < at + .9), call = t >= T.call;
      const robot = id => {
        const u = active === id ? (t - T.steps[id]) / .9 : 0, k = active === id ? Math.sin(Math.PI * Math.min(1, u * 1.15)) ** .5 : 0, beat = Math.sin(t * 7 + id * 1.4);
        const hop = active === id ? Math.max(0, Math.sin(Math.PI * clamp01(u / .35))) * 90 : call ? Math.abs(Math.sin((t - T.call) * 6.5 + id * .8)) * 34 : 0;
        A.front(g, id, xs[id], y - 34 * (1 - k), 1.36 + .34 * k, { t, mood: active === id || call ? 'joy' : 'normal', look: [active >= 0 && active !== id ? Math.sign(active - id) * .8 : id < 2 ? .5 : -.5, 0], squash: active === id && u > .35 && u < .6 ? .1 * Math.sin((u - .35) * 25) : beat * .014, lift: hop, step: 1, odo: t * (active === id ? 130 : 30),
          hands: id === 1 ? null : active === id || call ? [[-FRONT_HAND[id], -200], [FRONT_HAND[id], -200]] : null });
      };
      for (const id of [0, 1, 2, 3]) if (id !== active) robot(id);
      if (active >= 0) { const v = clamp01((t - T.steps[active]) / .12) * clamp01((T.steps[active] + .9 - t) / .12); g.fillStyle = rgba('#080d1c', .52 * v); g.fillRect(0, 0, 1920, 1080); const x = xs[active]; g.fillStyle = lin(g, 0, 0, 0, 980, [0, rgba('#fff6d2', .5 * v)], [1, rgba('#fff6d2', .12 * v)]); poly(g, [[x - 60, 0], [x + 60, 0], [x + 260, 985], [x - 260, 985]]); g.fill(); robot(active); }
      for (const id of [0, 1, 2, 3]) if (id !== active) this._plate(g, id, xs[id], 1022, 38);
      if (active >= 0) { const w = 330, x = Math.max(w + 20, Math.min(1900 - w, xs[active])); g.save(); g.translate(x, 1004); const k = .8 + .2 * pop((t - T.steps[active]) / .2); g.scale(k, k); this._plate(g, active, 0, 0, 62, CUP.TRAITS[active]); g.restore(); }
      if (t < T.steps[0]) { const o = clamp01((T.steps[0] - t) / .2); g.save(); g.globalAlpha = o; write(g, '4 ROBOTS · 4 ARENAS · 1 CHAMPION', 960, 116, 88, '#ffffff', 'center', .18); g.restore(); }
      else if (call) { const k = pop((t - T.call) / .3) * (1 + .03 * Math.sin((t - T.call) * 9)); g.save(); g.translate(960, 122); g.scale(k, k); write(g, 'PICK YOUR ROBOT!', 0, 0, 138, '#ffd34d', 'center', .18); g.restore(); }
    }
    _garage(g) {
      g.drawImage(this._stage('garage', q => {
        q.fillStyle = lin(q, 0, 0, 0, 800, [0, '#23504f'], [1, '#3f7d76']); q.fillRect(0, 0, 1920, 1080);
        for (let y = 0; y < 13; y++) for (let x = -1; x < 17; x++) { rect(q, x * 124 + (y % 2) * 62 + 3, y * 60 + 3, 118, 54, 6); q.fillStyle = rgba(noise(y, x + 3) < .5 ? '#ffffff' : '#0b2a2a', .045 + noise(y + 7, x + 5) * .05); q.fill(); }
        // Werkzeugwand
        for (const x of [120, 1330]) { rect(q, x, 250, 470, 200, 14); paint(q, '#a9713c', 6); for (let i = 0; i < 60; i++) { circle(q, x + 26 + (i % 12) * 38, 276 + Math.floor(i / 12) * 38, 3); q.fillStyle = '#6d4522'; q.fill(); }
          const tools = [q2 => { rect(q2, -7, -10, 14, 84, 6); paint(q2, '#c6d0d6', 4); circle(q2, 0, -26, 23); paint(q2, '#c6d0d6', 4); poly(q2, [[-9, -52], [9, -52], [7, -24], [-7, -24]]); paint(q2, '#a9713c', 3); }, q2 => { rect(q2, -7, -14, 14, 88, 5); paint(q2, '#8a5a2c', 4); rect(q2, -32, -44, 64, 32, 7); paint(q2, '#8fa0ab', 4); }, q2 => { rect(q2, -11, 14, 22, 60, 9); paint(q2, '#e8483a', 4); rect(q2, -4, -48, 8, 62, 2); paint(q2, '#c6d0d6', 4); }, q2 => { circle(q2, 0, 10, 40); paint(q2, '#ffb822', 5); circle(q2, 0, 10, 17); paint(q2, '#a9713c', 4); }];
          tools.forEach((f, i) => { q.save(); q.translate(x + 70 + i * 110, 340); f(q); q.restore(); }); }
        q.fillStyle = lin(q, 0, 790, 0, 1080, [0, '#6b6f78'], [1, '#3c4049']); q.fillRect(0, 790, 1920, 290); q.fillStyle = INK; q.fillRect(0, 786, 1920, 6); for (let i = -9; i <= 9; i++) line(q, 960 + i * 110, 792, 960 + i * 230, 1080, rgba('#1d2027', .35), 4);
        rect(q, -20, 196, 1960, 30, 6); paint(q, '#ffc21f', 6); for (let x = -20; x < 1940; x += 62) { poly(q, [[x, 223], [x + 26, 223], [x + 48, 199], [x + 22, 199]]); paint(q, '#20262d'); }
        q.fillStyle = rad(q, 960, 500, 1250, 960, 460, [0, rgba('#fff3c4', .24)], [1, rgba('#08201f', .4)]); q.fillRect(0, 0, 1920, 1080);
      }), 0, 0, 1920, 1080);
    }
    // Werkstatt: Greifer bringen jedem Roboter sein Teil
    _workshop(g, t) {
      const s = this.sim, c = s.cup, W = CUP.Episode.WORKSHOP, xs = [270, 730, 1190, 1650], y = 806, order = s.ranking(), top = s.wins[order[0]]; this._garage(g);
      write(g, `WORKSHOP ${c.arenaIndex + 1}`, 960, 74, 96, '#ffd34d', 'center', .18); write(g, 'ONE NEW PART FOR EVERY ROBOT', 960, 150, 34, '#ffffff', 'center', .2);
      c.awards.forEach((a, i) => {
        const id = a.team, x = xs[id], at = W.first + i * W.gap, done = t >= at, u = t - at, [plus, minus] = PART_TEXT[a.module];
        oval(g, x, y + 16, 196, 40); paint(g, '#23282f', 6); oval(g, x, y + 4, 196, 40); paint(g, lin(g, x - 190, 0, x + 190, 0, [0, '#8b95a0'], [.4, '#dbe2e7'], [1, '#69737e']), 6); oval(g, x, y + 4, 168, 31); g.strokeStyle = LOOK[id].base; g.lineWidth = 9; g.stroke();
        const old = c.parts[id].filter(p => p !== a.module);
        A.front(g, id, x, y + 6, 1.36, { t, mood: done ? 'joy' : t > at - .8 ? 'shock' : 'normal', look: done ? [0, 0] : [0, t > at - 1 ? -1 : 0], squash: u > 0 && u < .7 ? .13 * Math.exp(-u * 5) * Math.cos(u * 24) : Math.sin(t * 6 + id) * .012, lift: u > .7 ? Math.abs(Math.sin(u * 6)) * 14 * clamp01(2 - u) : 0,
          modules: [...old, ...(done ? [{ key: a.module, k: pop(u / .3) }] : [])], hands: done && id !== 1 ? [[-FRONT_HAND[id], -195], [FRONT_HAND[id], -195]] : null });
        // Greifer
        const down = u < 0 ? ease(1 + u / .8) : 1 - ease(u / .6), cy = 215 + (y - 330 - 215) * down; if (t > at - .85) { line(g, x, 212, x, cy - 24, INK, 13); line(g, x, 212, x, cy - 24, '#8fa0ab', 6); for (const d of [-1, 1]) { const o = done ? 24 : 9; g.beginPath(); g.moveTo(x, cy - 24); g.lineTo(x + d * (24 + o * .5), cy + 2); g.lineTo(x + d * (12 + o), cy + 34); g.strokeStyle = INK; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#ffc21f'; g.lineWidth = 9; g.stroke(); } circle(g, x, cy - 24, 15); paint(g, '#e8483a', 5); if (!done) A.part(g, a.module, x, cy + 36, 1.35, t); }
        rect(g, x - 42, 192, 84, 40, 9); paint(g, '#33414c', 6);
        if (u > 0 && u < .5) for (let j = 0; j < 14; j++) { const a2 = j / 14 * TAU + noise(id, j), d0 = 60 + 190 * ease(u / .5); line(g, x + Math.cos(a2) * d0, y - 150 + Math.sin(a2) * d0 * .8, x + Math.cos(a2) * (d0 + 34 * (1 - u * 2)), y - 150 + Math.sin(a2) * (d0 + 34 * (1 - u * 2)) * .8, j % 2 ? '#fff3b0' : '#ff9a2e', 9 * (1 - u * 2)); }
        this._plate(g, id, x - 38, 902, 40); g.save(); circle(g, x + 128, 902, 36); paint(g, '#101a26', 5, s.wins[id] === top ? '#ffd34d' : '#7d8f9d'); write(g, String(s.wins[id]), x + 128, 903, 44, s.wins[id] === top ? '#ffd34d' : '#ffffff', 'center', 0); g.restore();
        if (done) { g.save(); g.globalAlpha = clamp01(u / .2); write(g, plus, x, 974 - 10 * (1 - ease(u / .3)), 42, '#b9f36b', 'center', .2); write(g, minus.toUpperCase(), x, 1020, 26, '#ffb3a3', 'center', .2); g.restore(); }
      });
      const from = W.first + 3 * W.gap + 1.1; if (t > from) { const last = c.arenaIndex === 2, line2 = s.wins[order[1]], tie = s.wins.filter(v => v >= line2).length > 2, label = last ? tie ? 'IT\'S A TIE! TIEBREAK NEXT' : 'NEXT: THE FINAL!' : `NEXT: ${ARENA_NAMES[CUP.CUP.arenas[c.arenaIndex + 1]]}`; const k = pop((t - from) / .3); g.save(); g.translate(960, 500); g.scale(k, k); const w = widthOf(g, label, 92) / 2 + 60; poly(g, [[-w + 26, -76], [w + 26, -76], [w - 26, 76], [-w - 26, 76]]); paint(g, rgba('#101a26', .94), 7, '#ffd34d'); write(g, label, 0, 2, 92, '#ffffff', 'center', 0); g.restore(); }
    }
    // Finalisten treten vor, danach Nase an Nase
    _finalists(g, t) {
      const s = this.sim, c = s.cup, [a, b] = c.finalists, home = [262, 668, 1252, 1658], at = [.9, 1.7], duel = ease((t - 2.5) / .5); this._stadium(g, t);
      if (duel > 0) this._rays(g, 960, 470, 700 * duel, t); this._pedestal(g, 960, 500, 170, 300); A.trophy(g, 960, 478 + Math.sin(t * 2.4) * 5, 1.2, t);
      for (const id of [0, 1, 2, 3]) if (id !== a && id !== b) { const sad = clamp01((t - 1.7) / .5); g.save(); A.front(g, id, home[id] + (id < 2 ? -1 : 1) * 60 * duel, 910 - 60 * sad, 1.3 - .35 * sad, { t, mood: t > 1.7 ? 'worried' : 'normal', look: [0, t > 1.7 ? .7 : 0], squash: sad * .05 }); if (sad > 0) { g.globalAlpha = .001; } g.restore(); }
      if (duel > 0) { g.fillStyle = rgba('#0a1024', .42 * duel); g.fillRect(0, 0, 1920, 1080); }
      [a, b].forEach((id, i) => { const d = i ? 1 : -1, u = t - at[i], step = ease(u / .4), x = home[id] + (960 + d * 330 - home[id]) * duel, push = t > 3 ? Math.sin(t * 9) * 7 : 0;
        A.front(g, id, x - d * push, 930 + 40 * duel, 1.3 + .25 * step + .5 * duel, { t, mood: t > 2.5 ? 'normal' : u > 0 ? 'joy' : 'normal', look: [t > 2.4 ? -d : 0, 0], lift: u > 0 && u < .4 ? Math.sin(Math.PI * u / .4) * 80 : 0, modules: c.parts[id], odo: t * 60, step: 1, tilt: -d * .06 * duel });
        if (duel > .5) this._plate(g, id, 960 + d * 480, 1018, 62); });
      if (duel === 0) for (const id of [0, 1, 2, 3]) { this._plate(g, id, home[id] - 14, 1012, 38); circle(g, home[id] + 146, 1012, 34); paint(g, '#101a26', 5, LOOK[id].text); write(g, String(s.wins[id]), home[id] + 146, 1013, 40, '#ffffff', 'center', 0); }
      if (t < 2.5) write(g, 'WHO GOES TO THE FINAL?', 960, 116, 92, '#ffffff', 'center', .18);
      else { const k = pop((t - 2.6) / .3); if (k > 0) { g.save(); g.translate(960, 780); g.rotate(-.06); g.scale(k, k); write(g, 'VS', 0, 0, 170, '#ffd34d', 'center', .2); g.restore(); } write(g, 'THE FINAL', 960, 92, 116, '#ffd34d', 'center', .18); write(g, 'FIRST TO 2 WINS THE CUP', 960, 182, 44, '#ffffff', 'center', .2); }
    }
    // Siegerbild: links gefeiert, rechts bleibt ab x = 1010 alles ruhig und frei für zwei Videokarten
    _ceremony(g, t) {
      const s = this.sim, c = s.cup, id = c.champion, x = 505, y = 935, k = 1.95; this._stadium(g, t, .5);
      g.fillStyle = lin(g, 840, 0, 1120, 0, [0, rgba('#141a3a', 0)], [1, rgba('#141a3a', .93)]); g.fillRect(840, 0, 1080, 1080);
      this._rays(g, x, 420, 640, t); const second = c.finalists.find(f => f !== id), rest = s.ranking().filter(f => f !== id && f !== second);
      A.front(g, second, 868, 868, .92, { t, mood: 'normal', modules: c.parts[second], look: [-1, -.4], lift: Math.abs(Math.sin(t * 5)) * 8, odo: 0 }); A.front(g, rest[0], 142, 852, .72, { t, mood: 'joy', look: [1, -.4], lift: Math.abs(Math.sin(t * 5 + 1)) * 14 });
      const jump = t < 5 ? Math.abs(Math.sin(t * 5.2)) * 46 : Math.abs(Math.sin(t * 2.6)) * 16, F = A.FRONT[id], hold = F.height + 26 + [10, 6, 34, 26][id];
      oval(g, x, y + 8, 300, 44); paint(g, '#c67c14', 6); oval(g, x, y - 8, 300, 44); paint(g, lin(g, x - 300, 0, x + 300, 0, [0, '#e79c1c'], [.4, '#fff3b8'], [1, '#c67c14']), 6);
      A.front(g, id, x, y, k, { t, mood: 'joy', modules: c.parts[id].filter(m => m !== 'capacitor'), lift: jump / k, squash: Math.sin(t * 10.4) * .02, odo: t * 40, step: .6, hands: [[-46, -hold], [46, -hold]] });
      A.trophy(g, x, y - jump - hold * k + 22, 1.02, t);
      A.confetti(g, t, 0, 960, 1080, 130, PARTY);
      const p = pop(t / .35); g.save(); g.translate(x, 80); g.scale(p, p); write(g, CUP.NAMES[id], 0, 0, 118, LOOK[id].text, 'center', .18); g.restore(); const q = pop((t - .5) / .35); if (q > 0) { g.save(); g.translate(x, 1022); g.scale(q, q); write(g, 'WINS THE CUP!', 0, 0, 84, '#ffd34d', 'center', .2); g.restore(); }
    }
    destroy() { for (const c of this.stages.values()) c.width = c.height = 1; this.stages.clear(); super.destroy(); }
  }
  // Handabstand beim Jubeln, je Figur
  const FRONT_HAND = [104, 60, 106, 78];
  EBS.ScrapCupRenderer = CupRenderer;
})();
