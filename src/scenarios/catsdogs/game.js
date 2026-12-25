/* CATS VS DOGS · Spielregeln (R56, C1 und C3)
 *
 * Zwei Nagelbretter, je Seite fünf Fächer, darunter die Schlacht. Jede Murmel löst genau das Fach aus, in das sie fällt:
 * BOMB (trifft die gegnerische Festung), STAR (füllt den Ring zur nächsten Stufe), +1, +3, +10 (Kämpfer).
 * Für beide Seiten gelten dieselben Regeln; wer beim Leben zurückliegt, bekommt eine Murmel mehr je Welle.
 *
 * Regie, die beide Seiten gleich trifft: Uhrzeiten der drei Orte und der Ereignisse, die Wucht wächst mit der Zeit, und
 * vor dem Mond fällt keine Festung (Leben bleibt mindestens bei C.FLOOR). Wer gewinnt, entscheidet der Lauf.
 * Laserpunkt (lockt die Katzen) und Eichhörnchen (lockt die Hunde) kommen je einmal, der Murmelsturm verdoppelt für beide.
 *
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Drei Zufallsströme: Bretter, Kampf, Zierde.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, X = (EBS.CatsDogs = EBS.CatsDogs || {}), { sin, cos, TAU } = EBS.KnockoutMath, DT = 1 / 60;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

  /** Maße des Bildes, gemeinsam mit der Darstellung. */
  const N = 5, PW = 926, SW = PW / N, GEO = { W: 1920, H: 1080, GROUND: 1012, SEAM: 960, TOP: 98, SLOT_Y: 408, PLATE: 426, STRIP: 492, R: 44, N, PW, SW, ROWS: [160, 244, 328], PEG: 11, FORT: [268, 1652], K: 1.3 };
  const SLOTS = ['bomb', 'evo', 't1', 't3', 't10'], px0 = (s) => (s ? GEO.W - 22 - PW : 22), slotX = (id, s) => { const i = SLOTS.indexOf(id); return px0(s) + ((s ? N - 1 - i : i) + 0.5) * SW; };
  /** Außen fehlt in jeder zweiten Reihe je ein Nagel: Sonst passt keine Murmel an der Wand vorbei. Alle Lücken sind mindestens
   *  15 Pixel breiter als eine Murmel, sonst klemmt sie. */
  const pegs = (s, w) => { const out = []; GEO.ROWS.forEach((y, j) => { const off = j % 2 ? 0 : SW / 2; for (let i = j % 2 ? 1 : 0; i < N; i++) if (!(w === 'room' && j === 1 && (i === 1 || i === N - 1)) && !(j % 2 === 0 && (i === 0 || i === N - 1))) out.push([px0(s) + off + i * SW, y]); }); return out; };
  const crosses = (s, w) => (w === 'room' ? [1, N - 1].map((i, k) => ({ x: px0(s) + i * SW, y: GEO.ROWS[1], a: 0.5 + k * 0.9 + (s ? 0.4 : 0), v: (k ? -1 : 1) * 1.5, l: 42 })) : []);

  const C = {
    POW: 0.65, EDGE: 0.2, EXIT: 1.1, HP: 1000, FLOOR: 130, MAX: 10, RESERVE: 24,
    STUCK: 0.8, WAVE: 5.2, PER: 8, BEHIND: 12,                                   // Sekunden je Welle, Murmeln je Welle, Rückstand für die Zusatzmurmel
    NEED: [0, 10, 27, 24, 27, 20], CATCH: 1.5,                        // Sterne bis zur nächsten Stufe; wer eine Stufe zurückliegt, füllt schneller
    ROOM: 162, MOON: 358, LASER: 88, SQUIRREL: 240, VACUUM: 283, STORM: 393, DUEL: 430,
    CUT: 1.7, STORM_SEC: 10, LURE: 7, LURE_CATS: 7, VAC: 13, DUEL_SEC: 9.5, LAST: 125, RIDE: 4.2, FALL: 3.6,
    BOMB: 4.4, SIEGE: 0.8, ATK: [0, 4, 13, 5, 19, 17, 26], CD: [0, 9.5, 11, 11, 11.5, 11.5, 11], DUEL_HIT: 110, RIDE_HIT: 85,
    REACH: [0, 98, 100, 104, 200, 220, 240],
    GRAV: { yard: 680, room: 800, moon: 560 }, FALLG: { yard: 1500, room: 1500, moon: 760 },
  };
  /** Wucht aller Treffer: wächst langsam, im Garten schwach, auf dem Mond stark. */
  const power = (t) => (t < C.ROOM ? C.POW * lerp(0.5, 0.72, t / C.ROOM) : t < C.MOON ? C.POW * lerp(0.72, 0.85, (t - C.ROOM) / (C.MOON - C.ROOM)) : C.POW * (0.85 + 0.0075 * (t - C.MOON)));

  /** Weg des Laserpunkts (0) und des Eichhörnchens (1), q Sekunden nach Beginn. */
  function lure(kind, q) {
    if (kind === 0) return { x: 690 + 250 * sin(q * 1.9 + 0.4) + 90 * sin(q * 4.3), y: 26 + 26 * sin(q * 2.7) };
    const k = q / C.LURE; return { x: 1330 + 210 * sin(q * 1.75 + 0.5) + 60 * sin(q * 4.1) + (k > 0.9 ? (k - 0.9) * 9000 : 0) + (q < 0.7 ? (0.7 - q) * 1100 : 0), y: 18 + 30 * sin(q * 2.4 + 1) };
  }
  /** Ort des Staubsaugers: kommt aus der Tiefe nach vorn, saugt erst links, dann rechts, spuckt alles aus und haut ab. */
  function vacuum(q) {
    const a = smooth(q / 1.5), b = smooth((q - (C.VAC - 1.6)) / 1.5), turn = q < 5.4 ? 1 : q > 6 ? -1 : 1 - 2 * smooth((q - 5.4) / 0.6);
    return { x: 960 + 70 * sin(q * 1.1) * a + 1500 * b * b, y: lerp(916, 1036, a), k: lerp(0.34, 1.1, a), f: b > 0 ? -1 : turn, suck: q > 1.6 && q < C.VAC - 3.4 && Math.abs(turn) === 1, burp: q >= C.VAC - 3 };
  }
  /** Rakete des Helden: Aufsitzen, Anlauf, Flug zur gegnerischen Festung. */
  function ride(q, s) {
    const d = s ? -1 : 1, x0 = GEO.FORT[s] + d * 300, x1 = GEO.FORT[1 - s] - d * 150, k = clamp((q - 1.5) / 1.35); const e = k * k * (1.6 - 0.6 * k);
    return { x: lerp(x0, x1, e) - d * 60 * smooth(q / 1.4) * (1 - k), y: lerp(930, 812, e) - 190 * 4 * e * (1 - e) * 0.62 + (k > 0 ? 0 : 4 * sin(q * 38)), k, rot: -0.2 + 0.55 * e };
  }
  /** Rohre und Arme der sechs Stufen im Maß der Festung (Gegner bei +x). */
  const TIP = [null, [30, -232], [246, -118], [122, -82], [240, -192], [150, -176], [240, -166]];
  const tip = (s, lv, off = 0) => [GEO.FORT[s] + (s ? -1 : 1) * (GEO.K * TIP[lv][0] + off), GEO.GROUND + GEO.K * TIP[lv][1]];
  /** Vorrollen des Panzers, q Sekunden nach Beginn. */
  const roll = (q) => 250 * (smooth(q / 1.15) - smooth((q - 2) / 1.35));
  /** Reichweite der Kralle, q Sekunden nach Beginn (0 bis 1). */
  const reach = (q) => smooth((q - 0.35) / 0.55) - smooth((q - 1.15) / 0.7);
  const ATK_SEC = [0, 1.7, 2.5, 2.2, 3.5, 2.3, 2.7];

  class Game {
    constructor({ seed, hear }) {
      const rng = (n) => new EBS.RNG(EBS.util.hashSeed(seed, 'catsdogs', n)); this.seed = seed; this.hear = hear || (() => {});
      this.rb = rng('brett'); this.rk = rng('kampf'); this.rz = rng('zierde');
      this.t = 0; this.step = 0; this.world = 'yard'; this.no = 0; this.phase = 'run'; this.winner = -1;
      this.sides = [0, 1].map((s) => ({ s, hp: C.HP, was: C.HP, hp0: C.HP, lv: 1, xp: 0, charge: 0, evo: null, atk: null, cd: s ? 10 : 6, res: [], out: 0, hitAt: -9, hit: 0, drops: [], wave: 0, bonk: -9, hero: null, hits: [0, 0, 0, 0, 0], hurt: { bomb: 0, atk: 0, siege: 0, big: 0 } }));
      this.F = []; this.shots = []; this.fx = []; this.notes = []; this.ms = [];
      this.cut = null; this.lure = null; this.vac = null; this.duel = null; this.last = null; this.over = null; this.said = {};
      this.lead = -1; this.leads = 0; this.board = new EBS.TooMany.World({ sub: 4, bounce: 0.42, bounceMin: 60, drag: 0.03, y1: 700, y0: -300, x0: -40, x1: 1960, reach: 52 }); this._board();
      for (const s of [0, 1]) this.sides[s].hero = this._fighter(s, { hero: true, x: s ? 1130 : 790, y: 18 });
      for (const s of [0, 1]) for (let i = 0; i < 2; i++) this._fighter(s, { x: s ? 1330 + i * 70 : 590 - i * 70, y: i ? 38 : -20 });
      this.note('start');
    }
    emit(type, x = 960, y = 800, p = 1) { this.hear(type, x, y, p); }
    note(k, o = {}) { this.notes.push({ k, t: this.t, ...o }); if (this.notes.length > 24) this.notes.shift(); }
    add(k, x, y, sec, o = {}) { this.fx.push({ k, x, y, t: this.t, sec, id: ++this.no, ...o }); }
    foe(s) { return this.sides[1 - s]; }

    // ---------------------------------------------------------------- Bretter
    _board() {
      const w = this.board, room = this.world; w.grav = C.GRAV[room]; w.segs = []; w.bodies = []; this.cross = [];
      for (const s of [0, 1]) {
        const x0 = px0(s); for (const [x, y] of pegs(s, room)) w.seg(x, y, x + 0.1, y, GEO.PEG, { bounce: room === 'moon' ? 0.75 : 0.45 });
        for (const c of crosses(s, room)) { const b = w.body(c.x, c.y, c.a, [0, TAU / 4].map((q) => ({ ax: -c.l * cos(q), ay: -c.l * sin(q), bx: c.l * cos(q), by: c.l * sin(q), rad: 8, bounce: 0.4 }))); this.cross.push({ ...c, b, s }); }
        for (const x of [x0 - 8, x0 + PW + 8]) w.seg(x, -500, x, 700, 8, { bounce: 0.4 }); for (let i = 1; i < N; i++) w.seg(x0 + i * SW, GEO.SLOT_Y + 6, x0 + i * SW, 700, 9, { bounce: 0.25 });
      }
    }
    _drop(s) {
      const r = this.rb, w = this.board, u = r.next(), x = px0(s) + PW * (C.EDGE + (1 - 2 * C.EDGE) * u), m = { s, i: r.int(0, 3), id: ++this.no, t: this.t, low: 0, since: this.t };
      let i = this.ms.findIndex((q, j) => !w.on[j]); if (i < 0) { i = w.marble(x, 30, GEO.R, 0, 0, 0); this.ms.push(m); }
      else { w.x[i] = x; w.y[i] = 30; w.a[i] = 0; w.on[i] = 1; this.ms[i] = m; } w.vx[i] = r.range(-110, 110); w.vy[i] = 110;
    }
    _boards() {
      const quiet = this.over || (this.cut && this.t < this.cut.t + C.CUT) || this._soonCut(2.2);
      for (const S of this.sides) {
        if (this.t >= S.wave) { const n = C.PER * (this.t > C.STORM && this.t < C.STORM + C.STORM_SEC ? 2 : 1) + (S.hp < this.foe(S.s).hp - C.BEHIND ? 1 : 0); if (!quiet) for (let i = 0; i < n; i++) S.drops.push(this.t + (i + 0.35 * this.rb.next() + (S.s ? 0.5 : 0)) * C.WAVE / n); S.wave += C.WAVE; }
        while (S.drops.length && S.drops[0] <= this.t) { S.drops.shift(); if (!quiet) this._drop(S.s); }
      }
      const w = this.board; for (const c of this.cross) { c.a += c.v * DT; c.b.ga = c.a; } w.step(DT);
      for (let k = 0; k < w.hits.length; k += 2) { const i = w.hits[k]; if (w.hits[k + 1] > 330 && w.y[i] < 400) this.emit('peg', w.x[i], w.y[i], clamp(w.hits[k + 1] / 900)); }
      for (let i = 0; i < this.ms.length; i++) {
        if (!w.on[i]) continue; const m = this.ms[i], y = w.y[i]; if (y < -20) { w.y[i] = -20; if (w.vy[i] < 60) w.vy[i] = 60; }
        // Wer nicht tiefer kommt, bekommt einen Schubs: Keine Murmel darf hängen bleiben
        if (y > m.low + 5) { m.low = y; m.since = this.t; } else if (this.t > m.since + C.STUCK) { w.vx[i] = (this.rb.next() < 0.5 ? -1 : 1) * this.rb.range(120, 230); w.vy[i] = 40; m.since = this.t - C.STUCK * 0.4; }
        if (w.y[i] < 440) continue; w.on[i] = 0; const q = clamp(Math.floor((w.x[i] - px0(m.s)) / SW), 0, N - 1); this._slot(m.s, SLOTS[m.s ? N - 1 - q : q]);
      }
    }
    _slot(s, id) {
      const S = this.sides[s], x = slotX(id, s); S.hits[SLOTS.indexOf(id)]++; this.add('slot', x, 456, 0.6, { s, slot: id });
      if (this.over) return; if (this.duel && !this.duel.done) { const v = { bomb: 3, evo: 2, t1: 1, t3: 2, t10: 4 }[id] * 0.055; this.duel.v = clamp(this.duel.v + (s ? -1 : 1) * v, -1, 1); this.add('push', x, 470, 0.7, { s }); }
      if (id === 'bomb') { this.shots.push({ k: 'bomb', s, t: this.t, pre: 0.3, sec: 1.15, x0: x, y0: 512, xm: GEO.FORT[s] + (s ? -60 : 60), ym: 690, x1: GEO.FORT[1 - s] + (s ? 90 : -90), y1: 800, h: 96, dmg: C.BOMB, id: ++this.no }); this.emit('fuse', x, 500); return; }
      if (id === 'evo') { this.add('star', x, 500, 0.75, { s }); this.emit('star', x, 500, S.lv < 6 ? Math.round(S.xp * 12) : 6); if (S.lv < 6) S.xp += (S.lv < this.foe(s).lv ? C.CATCH : 1) * (this.t > C.DUEL - 40 ? 2 : 1) / C.NEED[S.lv]; else S.charge = Math.min(1, S.charge + 0.17); return; }
      const n = +id.slice(1); for (let i = 0; i < n && S.res.length < C.RESERVE; i++) S.res.push({ x, t: this.t }); this.add('plus', x, 548, 1, { s, n }); this.emit(n === 10 ? 'ten' : 'plus', x, 500, n);
    }

    // ---------------------------------------------------------------- Kämpfer
    _fighter(s, o = {}) {
      const r = this.rk, f = { id: ++this.no, s, i: r.int(0, 3), hero: false, x: 0, y: r.range(-30, 46), z: 0, vx: 0, vz: 0, rot: 0, vr: 0, st: 'walk', tt: this.t, hp: o.hero ? 7 : 1.7, max: o.hero ? 7 : 1.7, sp: r.range(0.88, 1.14), next: 0, sw: -9, ow: -9, foe: 0, n: 0, bn: 0, face: s ? -1 : 1, plaster: false, ...o };
      this.F.push(f); return f;
    }
    _set(f, st) { f.st = st; f.tt = this.t; }
    onGround(s) { let n = 0; for (const f of this.F) if (f.s === s && !f.hero && f.st !== 'fly' && f.st !== 'gone') n++; return n; }
    _spawn() {
      for (const S of this.sides) {
        if (!S.res.length || this.t < S.out || this.over || (this.cut && this.t < this.cut.t + C.CUT) || this.onGround(S.s) >= C.MAX) continue; const q = S.res.shift(), fresh = this.t - q.t < 2.2, d = S.s ? -1 : 1, r = this.rk;
        if (fresh) this._fighter(S.s, { x: q.x + r.range(-52, 52), z: 420, vz: -60, st: 'drop' }); else this._fighter(S.s, { x: GEO.FORT[S.s] + d * r.range(190, 230), z: 10, vz: 330, vx: d * 150, st: 'drop' }); S.out = this.t + (fresh ? 0.12 : C.EXIT);
      }
      for (const S of this.sides) { const h = S.hero; if (h.st === 'gone' && this.t >= h.back && !this.over && !this._soonCut(1) && !(this.vac)) { const d = S.s ? -1 : 1; Object.assign(h, { hp: h.max, x: GEO.FORT[S.s] + d * 210, y: 20, z: 10, vz: 360, vx: d * 170, rot: 0, plaster: true, bn: 0 }); this._set(h, 'drop'); this.emit('hero', h.x, 900); this.add('back', h.x, 900, 1.2, { s: S.s }); } }
    }
    /** Weggeschlagen: fliegt im Bogen davon. */
    _knock(f, dir, k = 1) { if (f.st === 'fly' || f.st === 'gone' || f.st === 'ride') return; const r = this.rk; f.vx = dir * r.range(230, 380) * k; f.vz = r.range(430, 620) * (0.7 + 0.3 * k) * (this.world === 'moon' ? 0.86 : 1); f.vr = dir * r.range(7, 12); f.z = Math.max(f.z, 4); this._set(f, 'fly'); }
    _hurt(f, dmg, dir) { f.hp -= dmg; f.ow = this.t; if (f.hp <= 0) { this._knock(f, dir); this.emit('ko', f.x, 900, f.hero ? 1 : 0.6); if (f.hero) this.add('ouch', f.x, 900, 0.8, { s: f.s }); return true; } return false; }
    _fighters() {
      const F = this.F, G = C.FALLG[this.world], r = this.rk, lure = this.lure && this.t < this.lure.t + (this.lure.kind ? C.LURE : C.LURE_CATS) ? this.lure : null, vac = this.vac ? vacuum(this.t - this.vac.t) : null, fight = (f) => f.st === 'walk' || f.st === 'fight' || f.st === 'siege';
      for (const f of F) {
        const d = f.s ? -1 : 1, S = this.sides[f.s], E = this.foe(f.s), sp = 92 * f.sp * (1 + 0.04 * (S.lv - 1)) * (this.world === 'moon' ? 0.9 : 1); f.face = d;
        if (f.st === 'drop' || f.st === 'toss') {
          f.vz -= G * DT; f.z += f.vz * DT; f.x += f.vx * DT; if (f.st === 'toss') f.rot += f.vr * DT;
          if (f.z <= 0) { f.z = 0; f.rot = 0; f.vx = 0; this.add('dust', f.x, GEO.GROUND + f.y, 0.45); if (f.st === 'toss') this._set(f, 'dizzy'); else if (f.bn++ < 1) f.vz = this.world === 'moon' ? 230 : 210; else this._set(f, 'walk'); } continue;
        }
        if (f.st === 'fly') {
          f.vz -= G * DT; f.z += f.vz * DT; f.x += f.vx * DT; f.rot += f.vr * DT;
          if (f.thrown && (d > 0 ? f.x > GEO.FORT[f.s] : f.x < GEO.FORT[f.s])) { /* zurückgeworfen, siehe _claw */ }
          if (f.z <= 0 && this.t - f.tt > 0.2) { this.add('poof', clamp(f.x, 20, 1900), GEO.GROUND + f.y, 0.55, { s: f.s }); f.z = 0; if (f.hero) { f.back = this.t + 10; this._set(f, 'gone'); } else f.st = 'dead'; } continue;
        }
        if (f.st === 'gone' || f.st === 'dead' || f.st === 'grab' || f.st === 'ride' || f.st === 'in') continue;
        if (f.st === 'suck') { const v = vac || { x: 960, y: 1036, k: 1.1, f: 1 }, nx = v.x - v.f * 240 * v.k, k = clamp((this.t - f.tt) / 0.42); f.x += (nx - f.x) * 0.2; f.z += (24 - f.z) * 0.2; f.rot += 0.22; if (k >= 1) { this._set(f, 'in'); this.vac.in.push(f.id); this.emit('gulp', nx, 950); } continue; }
        if (f.st === 'dizzy') { if (this.t - f.tt > 1.3) this._set(f, 'walk'); continue; }
        if (this.over) { if (this.over.s === f.s) { f.x -= d * 190 * DT; f.face = -d; f.st = 'flee'; } else if (f.st !== 'cheer') this._set(f, 'cheer'); continue; }
        // Staubsauger: Wer vor der Düse steht, wird eingesaugt, alle anderen rennen heim
        if (vac && this.t - this.vac.t < C.VAC - 2) {
          if (f.st !== 'flee') this._set(f, 'flee'); const nx = vac.x - vac.f * 250 * vac.k, dx = nx - f.x, side = vac.f * dx > -30; f.face = -d;
          if (vac.suck && side && Math.abs(dx) < 420) { const pull = 300 * (1 - Math.abs(dx) / 460); f.x += (dx > 0 ? 1 : -1) * pull * DT * (f.hero ? 0.35 : 1); f.y += (24 - f.y) * 0.02; if (Math.abs(dx) < 46 && !f.hero) { this._set(f, 'suck'); continue; } }
          const home = GEO.FORT[f.s] + d * (230 + 26 * (f.id % 9)); if (Math.abs(home - f.x) > 6) f.x += (home > f.x ? 1 : -1) * Math.min(150 * f.sp * DT, Math.abs(home - f.x)); continue;
        }
        if (f.st === 'flee') this._set(f, 'walk');
        if (lure && lure.kind === f.s) { const q = this.t - lure.t, L = X.lure(lure.kind, q), k = (f.id * 7) % 5; if (f.st !== 'chase') this._set(f, 'chase'); const back = lure.kind ? (X.lure(1, q + 0.05).x >= L.x ? -1 : 1) * (120 + k * 40) : (k - 2) * 46, gx = L.x + back, gy = clamp(L.y + ((f.id * 3) % 5 - 2) * 13, -34, 48), dx = gx - f.x; f.face = dx > 0 ? 1 : -1; f.x += clamp(dx, -330 * f.sp * DT, 330 * f.sp * DT); f.y += clamp(gy - f.y, -60 * DT, 60 * DT); continue; }
        if (f.st === 'chase') this._set(f, 'walk');
        // Gegner suchen
        let e = null, bd = 1e9; for (const o of F) { if (o.s === f.s || !fight(o)) continue; const dx = (o.x - f.x) * d, q = (dx < 0 ? -dx * 2.2 : dx) + Math.abs(o.y - f.y) * 0.8; if (dx > -130 && q < bd) { bd = q; e = o; } }
        const wall = GEO.FORT[1 - f.s] - d * (252 + (f.id % 3) * 22), dx = e ? e.x - f.x : 0;
        if (e && Math.abs(dx) < C.REACH[S.lv] && Math.abs(e.y - f.y) < 40) {
          if (f.st !== 'fight') { this._set(f, 'fight'); f.next = Math.max(f.next, this.t + r.range(0.12, 0.4)); } f.foe = e.id; f.face = dx > 0 ? 1 : -1;
          if (this.t >= f.next) { f.next = this.t + r.range(0.6, 0.88); f.sw = this.t; const k = clamp(1 + 0.22 * (S.lv - E.lv), 0.6, 1.7) * r.range(0.75, 1.3) * (f.hero ? 1.25 : 1); this._hurt(e, k, f.face); if (S.lv > 3 && Math.abs(dx) > 100) this.add('zap', f.x, GEO.GROUND + f.y - 46, 0.2, { x1: e.x, y1: GEO.GROUND + e.y - 50, s: f.s, lv: S.lv }); this.add('hit', S.lv > 3 ? e.x - f.face * 30 : (f.x + e.x) / 2, GEO.GROUND + (f.y + e.y) / 2 - 52, 0.28); this.emit(S.lv > 3 && Math.abs(dx) > 100 ? 'pew' : 'hit', f.x, 900, 0.5); }
          continue;
        }
        if (f.st === 'fight') this._set(f, 'walk');
        if (e && Math.abs(dx) < 300) { f.y += clamp(e.y - f.y, -42 * DT, 42 * DT); if (dx * d < 0) { f.face = -d; f.x -= d * sp * DT; continue; } }
        if ((wall - f.x) * d <= 0) {
          if (f.st !== 'siege') { this._set(f, 'siege'); f.next = this.t + 0.25; f.n = 0; }
          if (this.t >= f.next) { f.next = this.t + 0.72; f.sw = this.t; f.n++; this.damage(1 - f.s, C.SIEGE * (f.hero ? 1.6 : 1), 'siege', f.x + d * 60, 900); this.add('hit', f.x + d * 56, GEO.GROUND + f.y - 60, 0.28); this.emit('siege', f.x, 900, 0.5); if (f.n >= (f.hero ? 4 : 3)) { E.bonk = this.t; this._knock(f, -d, 1.25); this.emit('swat', f.x, 860, 0.7); } }
          continue;
        }
        if (f.st !== 'walk') this._set(f, 'walk'); f.x += d * sp * DT;
      }
      // Kämpfer derselben Seite stehen sich nicht auf den Füßen
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (a.s !== b.s || a.z > 5 || b.z > 5 || !(fight(a) || a.st === 'chase' || a.st === 'flee') || !(fight(b) || b.st === 'chase' || b.st === 'flee')) continue; const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 50 || Math.abs(dy) > 17) continue; const p = (50 - Math.abs(dx)) * 0.04, q = dx > 0 || (dx === 0 && b.id > a.id) ? 1 : -1; a.x -= q * p; b.x += q * p; const v = (17 - Math.abs(dy)) * 0.03, w = dy > 0 || (dy === 0 && b.id > a.id) ? 1 : -1; a.y = clamp(a.y - w * v, -36, 50); b.y = clamp(b.y + w * v, -36, 50); }
      for (let i = F.length - 1; i >= 0; i--) if (F[i].st === 'dead') F.splice(i, 1);
    }

    // ---------------------------------------------------------------- Leben, Geschosse, Attacken
    damage(s, d, why, x, y, big = false) {
      const S = this.sides[s]; if (this.over || S.hp <= 0) return; d *= power(this.t); if (S.evo) d *= 0.3; const safe = !this.said.last || this._riding(s), low = this.t < C.MOON + 12 ? C.FLOOR : safe ? 60 : 0, was = S.hp; S.hp = Math.max(Math.min(S.hp, low), S.hp - d); const q = was - S.hp;
      S.hurt[why] += q; if (why !== 'siege') { S.hitAt = this.t; S.hit = big ? 1 : 0.6; } if (q >= 1.2) this.add('num', x, y, 1, { n: Math.round(q * 10), s }); if (S.hp <= 0) this._fall(s);
    }
    _riding(s) { return this.last && this.last.s === s && this.t < this.last.t + C.RIDE + 1.5; }
    _shots() {
      for (let i = this.shots.length - 1; i >= 0 && !this.over; i--) {                              // ein Treffer kann die Festung fällen, dann ist die Liste leer
        const q = this.shots[i], a = this.t - q.t - (q.pre || 0); if (a >= 0 && !q.go) { q.go = true; if (q.k === 'bomb') this.emit('throw', q.xm, 700); } if (a < q.sec) continue; this.shots.splice(i, 1);
        if (q.aim) { const f = this.F.find((o) => o.id === q.aim && (o.st === 'walk' || o.st === 'fight' || o.st === 'siege')); this.add('splat', q.x1, q.y1, 0.4, { s: q.s }); this.emit('hit', q.x1, 900, 1); if (f && Math.abs(f.x - q.x1) < 110) this._hurt(f, 4, q.s ? -1 : 1); continue; }
        this.add('boom', q.x1, q.y1, 0.75, { r: q.k === 'bomb' ? 74 : q.k === 'ball' ? 66 : q.k === 'shell' ? 92 : 52, s: q.s }); this.damage(1 - q.s, q.dmg, q.k === 'bomb' ? 'bomb' : 'atk', q.x1, q.y1 - 90, q.k === 'shell'); this.emit(q.k === 'bomb' || q.k === 'shell' ? 'boom' : 'crash', q.x1, q.y1, q.k === 'shell' ? 1 : 0.8);
        if (q.k === 'ball') for (const f of this.F) if (f.s !== q.s && Math.abs(f.x - q.x1) < 230 && f.st !== 'gone') this._hurt(f, 1.5, q.s ? -1 : 1);
      }
    }
    _busy() { return !!(this.over || this.vac || (this.duel && !this.duel.done) || (this.last && this.t < this.last.t + C.RIDE) || (this.cut && this.t < this.cut.t + C.CUT + 0.6) || this._soonCut(3)); }
    _soonCut(sec) { return (this.world === 'yard' && this.t > C.ROOM - sec) || (this.world === 'room' && this.t > C.MOON - sec); }
    _attacks() {
      const busy = this._busy(); for (const S of this.sides) {
        const s = S.s, d = s ? -1 : 1, lv = S.lv; if (!S.atk) {
          if (S.lv === 6 && S.charge >= 1 && !busy && !S.evo && S.cd > 0.6) { S.charge = 0; S.cd = 0; } if (!busy) S.cd -= DT; if (S.cd > 0 || busy || S.evo) continue;
          S.atk = { lv, t: this.t, n: 0, grab: [], aim: 0 }; S.cd = C.CD[lv] * this.rk.range(0.92, 1.08); this.note('atk', { s, lv }); if (lv === 4 || lv === 5) this.emit('atk' + lv, GEO.FORT[s], 800); if (lv === 5) { let far = 0; for (const f of this.F) if (f.s !== s && ['walk', 'fight', 'siege'].includes(f.st) && !f.hero) { const q = (f.x - GEO.FORT[s]) * d; if (q < 960 && q > far) far = q; } S.atk.far = far ? Math.max(420, far + 30) : 1120; S.atk.fort = !far; } continue;
        }
        const A = S.atk, q = this.t - A.t, at = (sec) => q >= sec && q - DT < sec, [mx, my] = tip(s, A.lv, A.lv === 4 ? roll(q) : 0), T = GEO.FORT[1 - s];
        if (A.lv === 1) for (const [i, sec] of [0.3, 0.7].entries()) if (at(sec)) { const near = this.F.filter((f) => f.s !== s && ['walk', 'fight', 'siege'].includes(f.st) && !f.hero).sort((a, b) => (a.x - b.x) * d || a.id - b.id)[i], x1 = near ? near.x - d * 20 : T - d * 70; this.shots.push({ k: 'throw', s, t: this.t, sec: near ? 0.62 : 1, x0: mx, y0: my, x1, y1: near ? 940 + near.y : 850, h: near ? 60 : 130, dmg: C.ATK[1], aim: near ? near.id : 0, id: ++this.no }); this.emit('throw', mx, my); }
        if (A.lv === 2 && at(0.95)) { this.shots.push({ k: 'ball', s, t: this.t, sec: 1.1, x0: mx, y0: my - 90, x1: T - d * 80, y1: 780, h: 150, dmg: C.ATK[2], id: ++this.no }); this.emit('sling', mx, my); }
        if (A.lv === 3) for (const [i, sec] of [0.45, 0.75, 1.05].entries()) if (at(sec)) { this.shots.push({ k: 'cannon', s, t: this.t, sec: 0.85, x0: mx - d * i * 104, y0: my, x1: T - d * (60 + 40 * i), y1: 770 + 46 * i, h: 70, dmg: C.ATK[3], id: ++this.no }); this.add('muzzle', mx - d * i * 104, my, 0.5, { s }); this.emit('cannon', mx, my); }
        if (A.lv === 4) { if (at(1.35)) { this.shots.push({ k: 'shell', s, t: this.t, sec: 0.6, x0: mx, y0: my, x1: T - d * 90, y1: 800, h: 40, dmg: C.ATK[4], id: ++this.no }); this.add('muzzle', mx, my, 0.55, { s, big: 1 }); this.emit('tankshot', mx, my); } const front = GEO.FORT[s] + d * (250 + roll(q)); if (q < 1.3) for (const f of this.F) if (f.s !== s && f.z < 30 && (f.x - front) * d < 26 && (f.x - GEO.FORT[s]) * d > 0 && !['fly', 'gone', 'ride', 'grab', 'suck', 'in'].includes(f.st)) { this._hurt(f, 9, d); } }
        if (A.lv === 5) {
          const cx = mx + d * (A.far - 150) * reach(q); if (q > 0.4 && q < 1.15 && !A.fort) for (const f of this.F) if (A.grab.length < 3 && f.s !== s && !f.hero && ['walk', 'fight', 'siege'].includes(f.st) && Math.abs(f.x - cx) < 74) { this._set(f, 'grab'); A.grab.push(f.id); this.emit('snap', f.x, 860); }
          if (A.fort && at(0.92)) { this.damage(1 - s, C.ATK[5], 'atk', T - d * 90, 720, true); this.add('boom', T - d * 120, 800, 0.6, { r: 66, s }); this.emit('crash', T, 800, 1); }
          for (const [i, id] of A.grab.entries()) { const f = this.F.find((o) => o.id === id); if (!f || f.st !== 'grab') continue; f.x = cx + d * (40 - i * 34); f.z = 70 + 46 * i + 150 * smooth((q - 1.1) / 0.6); f.rot = 0.4 * sin(q * 22 + i * 2); if (at(1.82)) { this._set(f, 'fly'); f.vx = d * (this.world === 'moon' ? 820 : 1010) * (1 + 0.07 * i); f.vz = this.world === 'moon' ? 330 : 520; f.vr = d * 13; f.z = 200; f.thrown = true; } }
          if (at(1.82) && A.grab.length) { this.emit('throw', mx, my); this.shots.push({ k: 'none', s, t: this.t, sec: 1.05, x0: mx, y0: my, x1: T - d * 110, y1: 860, h: 0, dmg: C.ATK[5] * 0.42 * A.grab.length, id: ++this.no }); }
        }
        if (A.lv === 6) { if (at(0.85)) this.emit('beam', mx, my); for (let i = 0; i < 5; i++) if (at(1.05 + i * 0.27)) this.damage(1 - s, C.ATK[6] / 5, 'atk', T - d * (60 + 18 * i), 740 - 14 * i, i === 0); }
        if (q >= ATK_SEC[A.lv]) S.atk = null;
      }
    }
    _evolve() {
      for (const S of this.sides) {
        if (!S.evo) { if (S.lv < 6 && S.xp >= 1 && !S.atk && !this.over && !this.vac && !this._soonCut(3.2) && !(this.cut && this.t < this.cut.t + C.CUT + 0.4) && !this.foe(S.s).evo) { S.evo = { t: this.t, to: S.lv + 1 }; S.xp = 0; this.note('evo', { s: S.s, lv: S.lv + 1 }); this.emit('evolve', GEO.FORT[S.s], 800, S.lv + 1); } continue; }
        const q = this.t - S.evo.t; if (q >= 0.8 && S.lv < S.evo.to) {
          S.lv = S.evo.to; S.hp0 = S.hp; S.cd = Math.max(1.4, Math.min(S.cd, 2.6)); this.emit('grown', GEO.FORT[S.s], 800, S.lv); const d = S.s ? -1 : 1;
          for (const f of this.F) if (f.s === S.s) f.hp = f.max; else if ((f.x - GEO.FORT[S.s]) * d < 520 && ['walk', 'fight', 'siege'].includes(f.st)) this._knock(f, d, 1.2);
        }
        if (q >= 2.6) S.evo = null;
      }
    }

    // ---------------------------------------------------------------- Regie: Orte und Ereignisse
    _director() {
      const t = this.t, once = (k, sec, f) => { if (!this.said[k] && t >= sec) { this.said[k] = true; f(); } };
      const go = (w) => { this.cut = { t, to: w, done: false }; this.note('place', { w }); this.emit('swipe', 960, 600); }; once('room', C.ROOM, () => go('room')); once('moon', C.MOON, () => go('moon'));
      if (this.cut && !this.cut.done && t >= this.cut.t + 0.8) {
        this.cut.done = true; this.world = this.cut.to; const w = this.board; for (let i = 0; i < w.on.length; i++) w.on[i] = 0; this._board(); this.shots = []; this.fx = []; const r = this.rk;
        for (const S of this.sides) { S.drops = []; S.wave = t + 0.5; S.atk = null; } for (const f of this.F) { if (f.st === 'gone') continue; if (f.st === 'fly' && !f.hero) { f.st = 'dead'; continue; } const d = f.s ? -1 : 1; Object.assign(f, { x: GEO.FORT[f.s] + d * r.range(260, 560), z: r.range(140, 360), vz: 0, vx: 0, rot: 0, bn: 0 }); this._set(f, 'drop'); }
      }
      once('laser', C.LASER, () => { this.lure = { kind: 0, t }; this.note('laser'); this.emit('laser', 700, 900); }); once('squirrel', C.SQUIRREL, () => { this.lure = { kind: 1, t }; this.note('squirrel'); this.emit('squirrel', 1400, 900); });
      if (this.lure && t > this.lure.t + (this.lure.kind ? C.LURE : C.LURE_CATS)) this.lure = null;
      once('storm', C.STORM, () => { this.note('storm'); this.emit('storm', 960, 300); });
      once('vacuum', C.VACUUM, () => { this.vac = { t, in: [], burp: false }; this.note('vacuum'); this.emit('vacuum', 960, 900); for (const S of this.sides) S.atk = null; });
      if (this.vac) {
        const q = t - this.vac.t; if (q >= C.VAC - 3 && !this.vac.burp) { this.vac.burp = true; this.emit('burp', 960, 900); this.note('burp', { n: this.vac.in.length }); const v = vacuum(q), r = this.rk; for (const f of this.F) if (f.st === 'in' || f.st === 'suck') { const d = f.s ? -1 : 1, home = GEO.FORT[f.s] + d * r.range(250, 420), vz = r.range(620, 820), T = 2 * vz / C.FALLG[this.world]; Object.assign(f, { x: v.x, z: 90, vz, vx: (home - v.x) / T, vr: -d * r.range(5, 9), y: r.range(-26, 44) }); this._set(f, 'toss'); } }
        if (q >= C.VAC) this.vac = null;
      }
      // Strahl gegen Strahl: Jede Murmel drückt
      const [a, b] = this.sides; if (!this.duel && t >= C.DUEL && a.lv === 6 && b.lv === 6 && !a.evo && !b.evo && !this._busy()) { a.atk = b.atk = null; this.duel = { t, p: 0, v: 0, done: false }; this.note('duel'); this.emit('duel', 960, 800); }
      if (this.duel && !this.duel.done) { const D = this.duel, q = t - D.t; const lim = q < 3.5 ? 0.45 : q < 6 ? 0.7 : 1; if (q > 1) D.p += (clamp(D.v, -lim, lim) - D.p) * 0.03; if (q > 6 && (Math.abs(D.p) >= 0.95 || q >= C.DUEL_SEC)) { D.done = true; D.end = t; D.win = D.p > 0 || (D.p === 0 && this.rk.next() < 0.5) ? 0 : 1; const s = 1 - D.win, d = D.win ? -1 : 1; this.add('boom', GEO.FORT[s] - d * 60, 800, 1, { r: 150, s: D.win }); this.damage(s, C.DUEL_HIT / Math.max(1, power(t)) * 1.1, 'big', GEO.FORT[s] - d * 60, 680, true); this.emit('bigboom', GEO.FORT[s], 800); for (const S of this.sides) { S.cd = 5 + S.s * 3; S.charge = 0; } } }
      // Letzte Chance: Der Held der schwächeren Seite reitet los
      const w = a.hp <= b.hp ? a : b; if (!this.said.last && t > C.MOON + 12 && w.hp <= C.LAST && !this._busy() && !w.evo) { this.said.last = true; this.last = { s: w.s, t, hit: false }; this.note('last', { s: w.s }); this.emit('last', 960, 800); for (const S of this.sides) S.atk = null; const h = w.hero; h.hp = h.max; h.rot = 0; h.z = 0; this._set(h, 'ride'); }
      if (this.last && !this.last.done) { const L = this.last, h = this.sides[L.s].hero, q = t - L.t, R = ride(q, L.s), d = L.s ? -1 : 1; h.x = R.x; h.z = 1012 - R.y; h.y = 0; if (q >= 1.5 && !L.go) { L.go = true; this.emit('rocket', R.x, R.y); } if (R.k > 0) for (const f of this.F) if (f.s !== L.s && Math.abs(f.x - R.x) < 90 && ['walk', 'fight', 'siege'].includes(f.st)) this._knock(f, d, 1.2);
        if (R.k >= 1) { L.done = true; const x = GEO.FORT[1 - L.s] - d * 90; this.add('boom', x, 800, 1, { r: 138, s: L.s }); this.damage(1 - L.s, C.RIDE_HIT, 'big', x, 670, true); this.emit('bigboom', x, 800); h.vx = -d * 420; h.vz = 560; h.vr = -d * 8; h.z = 230; h.x = x; this._set(h, 'fly'); } }
    }
    _fall(s) { this.over = { s, t: this.t }; this.winner = 1 - s; this.note('over', { s: 1 - s }); this.emit('fall', GEO.FORT[s], 800); this.shots = []; for (const S of this.sides) { S.atk = null; S.res = []; S.evo = null; } this.vac = null; this.lure = null; for (let i = 0; i < 9; i++) this.fx.push({ k: 'boom', x: GEO.FORT[s] + this.rz.range(-170, 170), y: 1012 - this.rz.range(40, 400), t: this.t + i * 0.24, sec: 0.8, r: this.rz.range(60, 130), s: 1 - s, id: ++this.no }); }

    stepOnce() {
      if (this.phase === 'done') return; this.step++; this.t = this.step * DT; this._director(); this._boards(); this._spawn(); this._fighters(); this._attacks(); this._shots(); this._evolve();
      for (const S of this.sides) if (S.was > S.hp && this.t - S.hitAt > 0.35) S.was = Math.max(S.hp, S.was - 130 * DT);
      for (let i = this.fx.length - 1; i >= 0; i--) if (this.t > this.fx[i].t + this.fx[i].sec) this.fx.splice(i, 1);
      const df = this.sides[0].hp - this.sides[1].hp, l = df > 12 ? 0 : df < -12 ? 1 : this.lead; if (l !== this.lead) { if (this.lead >= 0) this.leads++; this.lead = l; }
      if (this.over && this.t >= this.over.t + C.FALL) this.phase = 'done';
    }
    errors() {
      const e = []; for (const S of this.sides) { if (!(S.hp >= 0 && S.hp <= C.HP)) e.push(`Leben ${S.s}: ${S.hp}`); if (S.lv < 1 || S.lv > 6) e.push(`Stufe ${S.s}: ${S.lv}`); if (this.onGround(S.s) > C.MAX + 2) e.push(`zu viele Kämpfer ${S.s}`); }
      for (const f of this.F) if (!Number.isFinite(f.x + f.y + f.z)) e.push(`Kämpfer ${f.id} ohne Ort`); for (let i = 0; i < this.ms.length; i++) if (this.board.on[i] && !Number.isFinite(this.board.x[i] + this.board.y[i])) e.push(`Murmel ${i} ohne Ort`); return e;
    }
    key() { const w = this.board; return [this.step, this.world, this.phase, this.rb.s, this.rk.s, this.rz.s, this.leads, ...this.sides.map((S) => [S.hp, S.lv, S.xp, S.res.length, S.hits].join()), ...this.F.map((f) => [f.id, f.st, f.x, f.y, f.z, f.hp].join()), ...this.ms.map((m, i) => (w.on[i] ? [w.x[i], w.y[i]].join() : ''))].join('|'); }
  }
  Object.assign(X, { DT, GEO, SLOTS, C, Game, px0, slotX, pegs, crosses, power, lure, vacuum, ride, tip, TIP, roll, reach, ATK_SEC, clamp, lerp, smooth });
})(typeof window !== 'undefined' ? window : globalThis);
