/* 8 Colors, 1 Cup · Ablauf (R61)
 *
 * intro  volle Tanks, leerer Becher, „Pick your color!“
 * play   acht Runden. Je Runde: sub 'open' (Klappen im Takt), 'clear' (Klappen zu, Rest fällt, Runde wird gewertet), 'swap' (Tanks tauschen, Umbau).
 *        Jede Farbe steht in acht Runden genau einmal auf jedem Platz. Nach Runde 4 platzt das Pflaster ab ('leak').
 * lid    Der Becher ist voll: Deckel drauf, CHONK setzt sich.
 * count  Alle Murmeln aus dem Becher fallen nach Farben sortiert in acht Röhren; eine Farbe nach der anderen hört auf zu wachsen.
 * win    Sieger. outro: Platz für zwei Videokarten.
 * Alles folgt allein aus dem Zustand; marks sind Zeitpunkte (Videozeit) für Bild und Ton. */
(function (global) {
  'use strict';
  const EBS = global.EBS, C = EBS.ColorCup, { DT } = EBS, { fnv1a, hashSeed } = EBS.util, { World, R, PIPE, TANK, FREE, CUP, OFF, NC, SX, PER, CAP, PIPEX, PIPEY, CUPS, half, MODS, ROUNDS, NAMES } = C;
  const N = NC * PER, SPEED = 640, UP = 1040 - PIPEY;
  const T = { INTRO: 5.2, SWAP: 3.9, SLIDE: [0.7, 2.7], CLEAR: 2.6, RESULT: 3.2, READ: 2, OPENMAX: 75, LEAK: 21, POP: 2.2, PIP: 5.9, PLUG: 8.1, LID: 8.2, SLAM: 2.6, JUMP: 3.4, LAND: 4.3, COUNT0: 3.2, WIN: 9, OUTRO: 21 };
  const TUBE = { w: 40, top: 190, bottom: 948, dx: 146 }, TX = Array.from({ length: 8 }, (_, k) => 795 + (k - 3.5) * TUBE.dx);
  const WILLIAMS = [0, 1, 7, 2, 6, 3, 5, 4];
  const ease = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params || {}; this.world = world; this.dt = DT * timeScale; this.step = 0; this.now = 0; this.events = new Array(512); this.eventSeq = 0; this.chapterLog = [];
      const rng = this.rng = new EBS.RNG(hashSeed('color-cup', this.seed)), mix = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const who = mix(8), turn = mix(8); this.order = ROUNDS.map((_, r) => WILLIAMS.map((w) => who[(w + turn[r]) % 8]));   // order[r][Platz] = Farbe
      this.w = new World({ n: N, rng }); this.w.cup = { x: 960, y: CUPS.y, dx: 0, walls: C.cupWalls() }; this.cupGoal = 960; this.cupFrom = [960, 0, 0]; this.runAt = 0;
      this.round = 0; this.sub = 'open'; this.phase = 'intro'; this.at = 0; this.subAt = 0; this.marks = {}; this.slot = new Array(8); this.order[0].forEach((c, k) => { this.slot[c] = k; }); this.tankX = this.slot.map((k) => SX[k]);
      this.score = new Int32Array(8); this.total = 0; this.base = new Int32Array(8); this.gain = new Int32Array(8); this.rank = this.order[0].slice().sort((a, b) => a - b); this.row = Float64Array.from(this.rank.map((_, c) => this.rank.indexOf(c)));
      this.leader = -1; this.leadLog = []; this.history = []; this.roundWins = []; this.ticker = null; this.hidden = false; this.pt = new Float64Array(N); this.side = new Uint8Array(N); this.pipeNext = [0, 0]; this.inPipe = 0; this.flash = new Float64Array(C.BUMP.length).fill(-9); this.boing = [-9, -9]; this.last = new Int32Array(8); this.gain8 = new Float64Array(8).fill(-9); this.open = new Uint8Array(8); this.key = ''; this.mod = null; this.modState = null; this.lost = 0;
      // Tanks füllen und kurz setzen lassen
      const { w } = this; let i = 0; for (let c = 0; c < 8; c++) { const x0 = SX[this.slot[c]]; let k = 0; for (let row = 0; k < PER; row++) { const y = 274 - row * 6.96, hw = y > 226 ? 15 + (279 - y) * 1.0 : 70, m = Math.floor((hw - R) / 8.03); for (let q = -m - 1; q <= m && k < PER; q++) { const x = q * 8.03 + (row % 2 ? 4.01 : 0); if (Math.abs(x) > hw - R) continue; w.x[i] = x0 + x + (rng.next() - 0.5) * 0.05; w.y[i] = y; w.c[i] = c; w.st[i] = TANK; i++; k++; } } }
      this.setModule('funnel'); this.gates([0, 0, 0, 0, 0, 0, 0, 0]); for (let q = 0; q < 70; q++) w.step(); w.frame = 0; this.chapter('Pick your color');
    }
    emit(type, x = 960, y = 540, v = 1, c = -1) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x, y, v, c }; this.eventSeq++; }
    chapter(title) { this.chapterLog.push({ t: this.t, title }); }
    say(text, c = -1) { this.ticker = { text, c, t: this.now }; }
    enter(phase) { this.phase = phase; this.at = this.now; this.marks[phase] = this.now; }
    go(sub) { this.wave = -1; this.sub = sub; this.subAt = this.now; }
    after(mark, sec) { const m = this.marks[mark]; if (m === undefined) return false; const a = this.now - m; return a >= sec && a - this.dt < sec; }
    setModule(id) { this.mod = id; const m = MODS[id]; this.modState = m && m.init ? m.init(this.rng) : null; this.modAt = this.now; this.key = ''; }
    /** Klappen stellen; nur bei einer Änderung werden die festen Teile neu verteilt. */
    gates(open) {
      const key = this.mod + open.join(''); if (key === this.key) return; this.key = key; this.open = Uint8Array.from(open);
      this.w.setFixed(C.frameParts.concat(this.mod ? MODS[this.mod].fixed : [], open.map((o, k) => (o ? null : C.gate(k))).filter(Boolean)));
    }
    /** Zeit im Video. Die Spieluhr `now` läuft ihr voraus, sobald eine Standzeit übersprungen wurde (idle). */
    get t() { return this.step * this.dt; }
    get u() { return this.now - this.subAt; }

    stepOnce() {
      if (this.phase === 'end') return; this.step++; this.advance(); if (this.idle()) { this.skipping = true; while (this.idle()) this.advance(); this.skipping = false; }
    }
    /** Runde vorbei, Ergebnis gelesen, und nur noch ruhende Murmeln halten sie auf: Diese Zeit rechnet das Spiel weiter, das Video zeigt sie nicht. */
    idle() {
      if (this.phase !== 'play' || this.sub !== 'clear' || this.u < (this.round === ROUNDS.length - 1 ? T.CLEAR + 0.2 : T.CLEAR + T.READ) || this.inPipe > 10) return false;
      const { w } = this; for (let i = 0; i < N; i++) if (w.st[i] === FREE && Math.abs(w.vx[i]) + Math.abs(w.vy[i]) > 12) return false; return true;
    }
    advance() {
      const before = this.now; this.now += this.dt; const s = this.now - this.at, was = before - this.at, on = (x) => was < x && s >= x;
      this[this.phase + 'Step'](s, on); for (let c = 0; c < 8; c++) { const d = (this.hidden || this.total < 110 ? c : this.rank.indexOf(c)) - this.row[c]; this.row[c] += d * 0.12; }
    }
    introStep(s, on) {
      if (on(0.1)) this.emit('title'); if (on(1.0)) this.emit('title', 960, 540, 0.8); if (on(2.1)) this.emit('pick'); if (on(T.INTRO - 1)) this.emit('lever', 250, 940);
      this.physics(); if (s >= T.INTRO) { this.enter('play'); this.go('open'); this.modAt = this.now; this.chapter('Round 1: The funnel'); this.emit('gates', 960, 290); this.marks.open = this.now; }
    }

    // ---------------------------------------------------------------- Runden
    playStep() {
      const r = this.round, [id, quota] = ROUNDS[r], m = MODS[id], u = this.u, last = r === ROUNDS.length - 1;
      if (this.sub === 'open') {
        const [a, p] = m.gates, open = [], n = Math.floor(u / p), v = u - n * p; for (let k = 0; k < 8; k++) { const q = v - 0.075 * (n % 2 ? 7 - k : k); open.push(q >= 0 && q < a ? 1 : 0); } if (n !== this.wave && v < 0.1) { this.wave = n; this.emit('wave', n % 2 ? 1500 : 420, 290, 1, n); } this.gates(open);   // La Ola: abwechselnd von links und von rechts
        if (id === 'run') this.runCup(u); this.physics();
        const left = last ? CAP - this.total : this.goal(r) - this.total; if (last && !this.hidden && u > 1.2) { this.hidden = true; this.marks.hidden = this.now; this.emit('hide', 1758, 500); this.say('SCORES HIDDEN!'); }
        if (left <= 0 || (!last && u > T.OPENMAX) || (last && u > 60)) { this.gates([0, 0, 0, 0, 0, 0, 0, 0]); this.emit('gates', 960, 290, 0.7); this.go('clear'); this.marks.stop = this.now; if (id === 'run') { this.cupFrom = [this.w.cup.x, this.now, 960]; this.running = false; } }
      } else if (this.sub === 'clear') {
        if (id === 'run') this.moveCup(1.4); this.physics(); if (!this.scored && u >= T.CLEAR) this.finish(r);
        const calm = u > T.CLEAR + 0.4 && !this.moving() && !this.inPipe; if (u >= T.RESULT + T.CLEAR && calm || u > 9) { this.sweep(); this.scored = false; if (last) { this.enter('lid'); this.chapter('The cup is full'); } else if (id === 'wheel') { this.enter('leak'); this.chapter('A leak!'); } else this.swap(); }
      } else {   // swap
        const q = ease((u - T.SLIDE[0]) / (T.SLIDE[1] - T.SLIDE[0])), { w } = this; if (this.wasSlot) for (let c = 0; c < 8; c++) { const a = SX[this.wasSlot[c]], b = SX[this.slot[c]], x = a + (b - a) * q, d = x - this.tankX[c]; if (d) { this.tankX[c] = x; for (let i = 0; i < N; i++) if (w.st[i] === TANK && w.c[i] === c) w.x[i] += d; } }
        w.hold = u < T.SLIDE[1] + 0.02; if (u >= T.SLIDE[1] + 0.02 && this.wasSlot) { this.wasSlot = null; this.setModule(id); this.gates([0, 0, 0, 0, 0, 0, 0, 0]); this.emit('build', 960, 460); }
        this.physics(); if (u >= T.SWAP) { this.go('open'); this.modAt = this.now; this.marks.open = this.now; this.emit('gates', 960, 290); }
      }
    }
    goal(r) { return this.base0 + ROUNDS[r][1]; }
    get base0() { return this._b0 || 0; }
    swap() {
      this.round++; this._b0 = this.total; const id = ROUNDS[this.round][0]; this.go('swap'); this.wasSlot = this.slot.slice(); this.order[this.round].forEach((c, k) => { this.slot[c] = k; }); this.oldState = this.modState; this.mod = null; this.modState = null; this.gates([0, 0, 0, 0, 0, 0, 0, 0]); this.emit('shuffle', 960, 150);
      this.chapter(`Round ${this.round + 1}: ${MODS[id].name[0] + MODS[id].name.slice(1).toLowerCase()}`); this.base.set(this.score);
    }
    finish(r) {
      this.scored = true; for (let c = 0; c < 8; c++) this.gain[c] = this.score[c] - this.base[c]; let b = 0; for (let c = 1; c < 8; c++) if (this.gain[c] > this.gain[b]) b = c; this.roundWins.push(b); this.history.push(Array.from(this.score));
      if (r < ROUNDS.length - 1) { this.marks.result = this.now; this.emit('round', 1758, 300, 1, r); this.say(`${NAMES[b]} WINS ROUND ${r + 1}: +${this.gain[b]}`, b); }
    }
    moving() { const { w } = this; for (let i = 0; i < N; i++) if (w.st[i] === FREE) return true; return false; }
    /** Liegen gebliebenes in die Rückleitung geben. */
    sweep() { const { w } = this; for (let i = 0; i < N; i++) if (w.st[i] === FREE) this.toPipe(i); }

    /** Der Becher läuft: kurze Spurts zu zufälligen Plätzen, dazwischen Verschnaufpausen. */
    runCup(u) {
      if (!this.running) { this.running = true; this.runAt = this.now + 0.8; this.cupFrom = [this.w.cup.x, this.now, this.w.cup.x]; this.runDur = 1; }
      if (this.now >= this.runAt) { const from = this.w.cup.x; let to = from; for (let q = 0; q < 8 && Math.abs(to - from) < 130; q++) to = 688 + this.rng.next() * 544; this.runDur = 0.55 + Math.abs(to - from) / 330; this.cupFrom = [from, this.now, to]; this.runAt = this.now + this.runDur + 0.9 + this.rng.next() * 0.9; this.emit('run', to, 990, Math.abs(to - from) / 500); }
      this.moveCup(this.runDur);
    }
    moveCup(dur) { const [a, t0, b] = this.cupFrom, x = a + (b - a) * ease((this.now - t0) / dur); this.w.cup.dx = (x - this.w.cup.x) / C.SUB; }

    // ---------------------------------------------------------------- Leck, Deckel
    leakStep(s, on) {
      const { cup } = this.w; if (on(0.2)) this.emit('creak', 660, 890); if (on(1.2)) this.emit('creak', 660, 890, 1.2);
      if (on(T.POP)) { cup.walls[CUPS.LEAK].off = true; this.w.wake(); this.marks.pop = this.now; this.leak0 = this.total; this.emit('pop', 660, 890); this.say('THE CUP IS LEAKING!'); } if (on(T.POP + 1.0)) this.emit('panic', 960, 830); if (on(T.PIP - 2.2)) this.emit('bark', 240, 940);
      if (on(T.PLUG)) { cup.walls[CUPS.LEAK].off = false; this.marks.plug = this.now; this.emit('plug', 660, 890); this.w.wake(); } if (on(T.PLUG + 1.0)) this.emit('hide', 660, 890, 0.8); if (on(T.PLUG + 2.7)) this.emit('sigh', 960, 830); if (on(T.PLUG + 1.2)) this.say(`${this.leak0 - this.total} MARBLES GONE`);
      this.gates([0, 0, 0, 0, 0, 0, 0, 0]); this.physics(); if (s > T.PLUG + 4 && !this.moving() && !this.inPipe || s > T.LEAK) { this.sweep(); this.phase = 'play'; this.marks.leakEnd = this.now; this.swap(); }
    }
    lidStep(s, on) {
      if (on(0.3)) { this.emit('full', 960, 700); this.say('THE CUP IS FULL!'); } if (on(1.4)) this.emit('slide', 700, 650); if (on(T.JUMP)) this.emit('jump', 300, 900); if (on(T.LAND)) { this.emit('land', 960, 560); this.marks.land = this.now; } if (on(T.LAND + 1)) this.emit('burp', 960, 830);
      this.mod = null; this.modState = null; this.gates([0, 0, 0, 0, 0, 0, 0, 0]); this.lidX = 740 + 424 * ease((s - 1.4) / (T.SLAM - 1.4)); this.physics();
      if (s >= T.LID) { this.final = Array.from(this.score); this.startCount(); }
    }

    // ---------------------------------------------------------------- Auszählung
    startCount() {
      this.enter('count'); this.chapter('The count'); this.emit('whoosh'); const f = this.final, n = f.reduce((a, b) => a + b, 0), order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => f[a] - f[b] || b - a), w = this.tw = new World({ n, rng: this.rng });
      const walls = []; for (const x of TX) walls.push(C.cap(x - TUBE.w / 2 - 5, -80, x - TUBE.w / 2 - 5, TUBE.bottom + 5, 5), C.cap(x + TUBE.w / 2 + 5, -80, x + TUBE.w / 2 + 5, TUBE.bottom + 5, 5), C.cap(x - TUBE.w / 2, TUBE.bottom + 5, x + TUBE.w / 2, TUBE.bottom + 5, 5)); w.setFixed(walls); w.level = -1000;
      this.dropped = new Int32Array(8); this.arrived = new Int32Array(8); this.tn = 0; this.places = order.slice().reverse(); this.done = new Array(8).fill(-1);
      // Zeitplan: erst schnell bis kurz vor die kleinste Zahl, danach zu jeder nächsten Zahl in fester Zeit
      const plan = [[T.COUNT0, 0]]; let t = T.COUNT0, was = 0; const add = (count, sec) => { if (count > was) { t += sec; plan.push([t, count]); was = count; } }; add(Math.max(0, f[order[0]] - 14), Math.max(5, (f[order[0]] - 14) / 34));
      order.forEach((c, k) => { const gap = f[c] - was; if (gap > 0) add(f[c], k === 7 ? Math.min(5, Math.max(2.4, gap / 5)) : k === 6 ? Math.min(4.5, Math.max(2.8, gap / 5)) : Math.min(3.4, Math.max(1.5, gap / 9))); }); this.plan = plan; this.countEnd = t; this.lastOrder = order;
    }
    wanted(s) { const p = this.plan; if (s <= p[0][0]) return 0; for (let k = 1; k < p.length; k++) if (s < p[k][0]) return p[k - 1][1] + (p[k][1] - p[k - 1][1]) * (s - p[k - 1][0]) / (p[k][0] - p[k - 1][0]); return p[p.length - 1][1]; }
    countStep(s, on) {
      if (on(0.9)) this.emit('title'); const want = this.wanted(s); this.tubes(want);
      const f = this.final; for (const c of this.lastOrder) if (this.done[c] < 0 && this.arrived[c] >= f[c] && this.dropped[c] >= f[c]) { const place = this.places.indexOf(c); this.done[c] = this.now; if (place > 0) { this.emit('place', TX[c], 500, 1, 7 - place); this.say(`${NAMES[c]} IS ${['', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][place]} WITH ${f[c]}`, c); } }
      if (s > this.countEnd - 4.5 && !this.marks.duel) { this.marks.duel = this.now; }
      if (this.done[this.places[0]] >= 0) { this.enter('win'); this.chapter('The champion'); this.emit('win', 960, 400, 1, this.places[0]); this.say(`${NAMES[this.places[0]]} WINS!`, this.places[0]); }
    }
    tubes(want) {
      const w = this.tw, f = this.final; for (let c = 0; c < 8; c++) { const goal = Math.min(f[c], Math.floor(want)); if (this.dropped[c] < goal) { const i = this.tn; w.x[i] = TX[c] + (this.rng.next() - 0.5) * (TUBE.w - 10); w.y[i] = -40 + 6 * this.rng.next(); w.vy[i] = 520; w.c[i] = c; w.st[i] = CUP; this.tn++; this.dropped[c]++; if (this.dropped[c] < goal && this.dropped[c] % 2) { const j = this.tn; w.x[j] = w.x[i] > TX[c] ? TX[c] - 12 : TX[c] + 12; w.y[j] = -52; w.vy[j] = 520; w.c[j] = c; w.st[j] = CUP; this.tn++; this.dropped[c]++; } } }
      w.step(); this.arrived.fill(0); for (let i = 0; i < this.tn; i++) if (w.y[i] > TUBE.top) this.arrived[w.c[i]]++; if (this.step % 5 === 0) { const d = this.arrived.reduce((a, b) => a + b, 0), v = d - (this.arrWas || 0); this.arrWas = d; if (v > 0) this.emit('pour', 800, 700, Math.min(1, v / 14)); }
    }
    winStep(s, on) { this.tubes(1e9); if (on(0.7)) this.emit('cheer', 960, 300); if (on(3)) this.emit('cheer', 600, 300, 0.7); if (on(5.8)) this.emit('cheer', 1300, 300, 0.6); if (s >= T.WIN) { this.enter('outro'); this.chapter('Did you pick the winner?'); } }
    outroStep(s, on) { this.tubes(1e9); if (on(0.3)) this.emit('whoosh', 960, 500, 0.7); if (on(1.4)) this.emit('title', 960, 200, 0.7); if (on(1.8)) this.emit('pick', 960, 500, 0.8); if (on(4.4)) this.emit('cheer', 1200, 300, 0.5); if (on(8) || on(14)) this.emit('purr', 300, 900); if (s >= T.OUTRO) this.phase = 'end'; }

    // ---------------------------------------------------------------- Physik, Wertung, Rückleitung
    physics() {
      const { w } = this, m = this.mod && MODS[this.mod], st = this.modState; let u = this.now - this.modAt - this.dt; const live = this.sub !== 'swap' && this.phase !== 'intro';
      w.step((h) => { u += h; if (m && m.movers && st) { if (live) m.move(st, u, h, this); w.movers = m.movers(st, u); } else if (this.phase === 'lid') w.movers = [C.cap(this.lidX - 424, 650, this.lidX, 650, 6), C.cap(this.lidX, 540, this.lidX, 650, 6)]; else w.movers = []; if (w.cup.dx) w.cup.x += w.cup.dx; });
      if (w.cup.dx && Math.abs(w.cup.dx) < 1e-7) w.cup.dx = 0; if (this.sub !== 'open' && this.sub !== 'clear') w.cup.dx = 0;
      for (const [id, x, y] of w.kicks) { if (id >= 100) { if (this.now - this.flash[id - 100] > 0.12) this.emit('bump', x, y, 1, (id - 100) % 5); this.flash[id - 100] = this.now; } else if (id === 10) { const k = x < 960 ? 0 : 1; if (this.now - this.boing[k] > 0.1) this.emit('boing', x, y, 1, k); this.boing[k] = this.now; } }
      const cx = w.cup.x, { x, y } = w; let free = 0; this.last.set(this.score); this.score.fill(0); let total = 0; this.inPipe = 0;
      for (let i = 0; i < N; i++) {
        const s = w.st[i]; if (s === OFF) continue; if (s === PIPE) { this.inPipe++; if (this.sub !== 'swap') this.pipe(i); continue; } if (s === TANK) { if (y[i] > C.GATE + 5) w.st[i] = FREE; continue; }
        const d = y[i] - CUPS.y, dx = Math.abs(x[i] - cx); if (s === FREE) { free++; if (d > 9 && d < 318 && dx < half(d) + 1) { w.st[i] = CUP; this.gain8[w.c[i]] = this.now; } else if (y[i] > 1046) { this.toPipe(i); this.lost++; continue; } } else if (d < -10 || dx > half(d) + 9) { w.st[i] = FREE; w.zz[i] = 0; }
        if (w.st[i] === CUP) { this.score[w.c[i]]++; total++; }
      }
      this.total = total; this.free = free; if (w.frame % 20 === 0) this.measure(); if (w.frame % 6 === 0) this.ranking(); if (!this.skipping && this.step % 24 === 0 && free > 3) this.emit('pour', 960, 600, Math.min(1, free / 160));
    }
    toPipe(i) { const { w } = this, k = w.x[i] < w.cup.x ? 0 : 1; w.st[i] = PIPE; w.zz[i] = 0; this.side[i] = k; this.pt[i] = Math.max(this.now + 0.12, this.pipeNext[k]); this.pipeNext[k] = this.pt[i] + 9.4 / SPEED; }
    /** Weg in der Rückleitung (Bildpunkte seit dem Eintritt). */
    pipePos(i, t = this.now) { const d = (t - this.pt[i]) * SPEED, k = this.side[i], x0 = PIPEX[k]; if (d < 0) return null; if (d < UP) return [x0, 1040 - d]; return [x0 + (k ? -1 : 1) * (d - UP), PIPEY]; }
    pipe(i) { const { w } = this, d = (this.now - this.pt[i]) * SPEED, x = SX[this.slot[w.c[i]]]; if (d < UP + Math.abs(x - PIPEX[this.side[i]])) return; const X = x + (this.rng.next() - 0.5) * 60; if (!w.freeAt(X, 34)) return; w.st[i] = TANK; w.x[i] = X; w.y[i] = 34; w.vx[i] = 0; w.vy[i] = 40; w.still[i] = 0; }
    /** Oberfläche im Becher: oberste Zeile, die gut zur Hälfte gefüllt ist. */
    measure() { const { w } = this, h = new Int32Array(60); for (let i = 0; i < N; i++) if (w.st[i] === CUP) h[Math.min(59, Math.max(0, ((w.y[i] - CUPS.y) / 7) | 0))]++; let j = 45; while (j > 0 && h[j] < 40) j--; while (j > 0 && h[j - 1] >= 40) j--; w.level = this.total > 60 ? CUPS.y + j * 7 : CUPS.y + 322; }
    ranking() {
      const s = this.score, was = this.rank.slice(); this.rank.sort((a, b) => s[b] - s[a] || was.indexOf(a) - was.indexOf(b)); const b = this.rank[0]; if (b !== this.leader && s[b] > s[this.rank[1]] && this.total > 40) { const first = this.leader < 0; this.leader = b; this.leadLog.push([+this.now.toFixed(1), b]); if (!first && !this.hidden && this.phase === 'play' && (!this.ticker || this.now - this.ticker.t > 3.2)) { this.say(`${NAMES[b]} TAKES THE LEAD!`, b); this.emit('lead', 1758, 120, 1, b); } }
      if (this.phase === 'play' && this.sub === 'open' && !this.hidden && this.ticker && this.now - this.ticker.t > 9) { const l = this.rank[7], gap = s[b] - s[this.rank[1]], q = Math.floor(this.now / 9) % 3; if (q === 0) this.say(`ONLY ${String(CAP - this.total).replace(/(\d)(\d{3})$/, "$1,$2")} PLACES LEFT`); else if (q === 1 && gap < 12) this.say(`${NAMES[b]} LEADS BY JUST ${Math.max(1, gap)}`, b); else this.say(`${NAMES[l]} IS LAST... FOR NOW`, l); }
    }
    snapshot() { return { phase: this.phase, round: this.round + 1, sub: this.sub, total: this.total, score: Array.from(this.score), t: this.t }; }
    checkInvariants() { const errors = [], { w } = this; let nan = 0; const per = new Int32Array(8); for (let i = 0; i < N; i++) { if (!Number.isFinite(w.x[i] + w.y[i])) nan++; per[w.c[i]]++; } if (nan) errors.push(nan + ' Murmeln ohne Ort'); if (per.some((v) => v !== PER)) errors.push('Farben ungleich verteilt'); const n = w.st.reduce((a, s) => a + (s === CUP ? 1 : 0), 0); if (n !== this.total) errors.push('Zähler stimmt nicht'); return { ok: !errors.length, errors }; }
    stateHash() { return fnv1a([this.phase, this.sub, this.round, this.step, this.w.hash(), this.tw ? this.tw.hash() : 0, this.total, this.eventSeq].join('|')); }
    setParam() {}
    destroy() {}
  }
  Object.assign(C, { Simulation, N, T, TUBE, TX, ease, UP, SPEED });
})(typeof window !== 'undefined' ? window : globalThis);
