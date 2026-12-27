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
  const N = 5, PW = 926, SW = PW / N, GEO = { W: 1920, H: 1080, GROUND: 1012, SEAM: 960, TOP: 98, SLOT_Y: 316, PLATE: 330, STRIP: 388, OUT: 346, R: 32, N, PW, SW, ROWS: [146, 202, 258], PEG: 9, FORT: [212, 1708], K: 1 };
  /** U: Maß aller Festungsteile, Y: Höhe über dem Boden im selben Maß (Zahlen stammen aus dem Entwurf mit K = 1,3). */
  const U = GEO.K / 1.3, Y = (v) => GEO.GROUND - (GEO.GROUND - v) * U;
  /** Schlachtreihen: drei Bahnen in der Tiefe, je Bahn einer hinter dem anderen. GAP: Abstand in der Reihe. */
  const LANES = [-74, -14, 46], GAP = 82, STAND = { walk: 1, fight: 1, siege: 1 }, SEEN = { walk: 1, fight: 1, siege: 1, chase: 1, flee: 1, dizzy: 1, cheer: 1, ride: 1 };
  const SLOTS = ['bomb', 'evo', 't1', 't2', 't5'], px0 = (s) => (s ? GEO.W - 22 - PW : 22), slotX = (id, s) => { const i = SLOTS.indexOf(id); return px0(s) + ((s ? N - 1 - i : i) + 0.5) * SW; };
  /** Außen fehlt in jeder zweiten Reihe je ein Nagel: Sonst passt keine Murmel an der Wand vorbei. Alle Lücken sind mindestens
   *  15 Pixel breiter als eine Murmel, sonst klemmt sie. */
  const pegs = (s, w) => { const out = []; GEO.ROWS.forEach((y, j) => { const off = j % 2 ? 0 : SW / 2; for (let i = j % 2 ? 1 : 0; i < N; i++) if (!(w === 'room' && j === 1 && (i === 1 || i === N - 1)) && !(j % 2 === 0 && (i === 0 || i === N - 1))) out.push([px0(s) + off + i * SW, y]); }); return out; };
  const crosses = (s, w) => (w === 'room' ? [1, N - 1].map((i, k) => ({ x: px0(s) + i * SW, y: GEO.ROWS[1], a: 0.5 + k * 0.9 + (s ? 0.4 : 0), v: (k ? -1 : 1) * 1.2, l: 32 })) : []);

  const C = {
    POW: 0.65, EDGE: 0.06, EXIT: 1.1, HP: 1000, FLOOR: 130, MAX: 10, RESERVE: 5,
    STUCK: 0.9, WAVE: 6.6, PER: 4, BEHIND: 12,                                   // Sekunden je Welle, Murmeln je Welle, Rückstand für die Zusatzmurmel
    NEED: [0, 4.4, 9.4, 11, 9.8, 7.5], CATCH: 1.5,                        // Sterne bis zur nächsten Stufe; wer eine Stufe zurückliegt, füllt schneller
    ROOM: 162, MOON: 358, LASER: 88, SQUIRREL: 240, VACUUM: 283, STORM: 393, DUEL: 430,
    CUT: 1.7, STORM_SEC: 10, LURE: 7, LURE_CATS: 7, VAC: 13, DUEL_SEC: 9.5, LAST: 180, RIDE: 4.2, FALL: 3.6,
    BOMB: 11, SIEGE: 3, ATK: [0, 5, 16, 6, 23, 21, 32], CD: [0, 11, 13, 13, 13.5, 13.5, 13], REST: 1.8, SPEED: 82, HP1: 4.2, HPH: 14, ARMY: [0.26, 0.36], DUEL_HIT: 110, RIDE_HIT: 85,
    REACH: [0, 74, 76, 80, 176, 190, 206],
    GRAV: { yard: 430, room: 480, moon: 300 }, FALLG: { yard: 1050, room: 1050, moon: 600 },
  };
  /** Wucht aller Treffer: wächst langsam, im Garten schwach, auf dem Mond stark. */
  const power = (t) => (t < C.ROOM ? C.POW * lerp(0.5, 0.72, t / C.ROOM) : t < C.MOON ? C.POW * lerp(0.72, 0.85, (t - C.ROOM) / (C.MOON - C.ROOM)) : C.POW * (0.85 + 0.0075 * (t - C.MOON)));

  /** Weg des Laserpunkts (0) und des Eichhörnchens (1), q Sekunden nach Beginn. */
  function lure(kind, q) {
    if (kind === 0) return { x: 740 + 230 * sin(q * 1.6 + 0.4) + 60 * sin(q * 3.6), y: 20 + 26 * sin(q * 2.3) };
    const k = q / C.LURE; return { x: 1330 + 220 * sin(q * 1.5 + 0.5) + 50 * sin(q * 3.4) + (k > 0.9 ? (k - 0.9) * 9000 : 0) + (q < 0.7 ? (0.7 - q) * 1100 : 0), y: 18 + 30 * sin(q * 2.4 + 1) };
  }
  /** Ort des Staubsaugers: kommt aus der Tiefe nach vorn, saugt erst links, dann rechts, spuckt alles aus und haut ab. */
  function vacuum(q) {
    const a = smooth(q / 1.5), b = smooth((q - (C.VAC - 1.6)) / 1.5), turn = q < 5.4 ? 1 : q > 6 ? -1 : 1 - 2 * smooth((q - 5.4) / 0.6);
    return { x: 960 + 70 * sin(q * 1.1) * a + 1500 * b * b, y: lerp(916, 1036, a), k: lerp(0.28, 0.86, a), f: b > 0 ? -1 : turn, suck: q > 1.6 && q < C.VAC - 3.4 && Math.abs(turn) === 1, burp: q >= C.VAC - 3 };
  }
  /** Rakete des Helden: Aufsitzen, Anlauf, Flug zur gegnerischen Festung. */
  function ride(q, s) {
    const d = s ? -1 : 1, x0 = GEO.FORT[s] + d * 260, x1 = GEO.FORT[1 - s] - d * 118, k = clamp((q - 1.5) / 1.35); const e = k * k * (1.6 - 0.6 * k);
    return { x: lerp(x0, x1, e) - d * 60 * smooth(q / 1.4) * (1 - k), y: lerp(944, 858, e) - 190 * 4 * e * (1 - e) * 0.62 + (k > 0 ? 0 : 4 * sin(q * 38)), k, rot: -0.2 + 0.55 * e };
  }
  /** Rohre und Arme der sechs Stufen im Maß der Festung (Gegner bei +x). */
  const TIP = [null, [30, -232], [246, -118], [122, -82], [240, -192], [150, -176], [240, -166]];
  const tip = (s, lv, off = 0) => [GEO.FORT[s] + (s ? -1 : 1) * (GEO.K * TIP[lv][0] + off), GEO.GROUND + GEO.K * TIP[lv][1]];
  /** Vorrollen des Panzers, q Sekunden nach Beginn. */
  const roll = (q) => 230 * (smooth(q / 1.15) - smooth((q - 2) / 1.35));
  /** Reichweite der Kralle, q Sekunden nach Beginn (0 bis 1). */
  const reach = (q) => smooth((q - 0.35) / 0.55) - smooth((q - 1.15) / 0.7);
  const ATK_SEC = [0, 1.9, 2.7, 2.5, 3.5, 2.3, 2.7];

  class Game {
    constructor({ seed, hear }) {
      const rng = (n) => new EBS.RNG(EBS.util.hashSeed(seed, 'catsdogs', n)); this.seed = seed; this.hear = hear || (() => {});
      this.rb = rng('brett'); this.rk = rng('kampf'); this.rz = rng('zierde');
      this.t = 0; this.step = 0; this.world = 'yard'; this.no = 0; this.phase = 'run'; this.winner = -1;
      this.sides = [0, 1].map((s) => ({ s, hp: C.HP, was: C.HP, hp0: C.HP, lv: 1, xp: 0, charge: 0, evo: null, atk: null, cd: s ? 10 : 6, res: [], out: 0, hitAt: -9, hit: 0, drops: [], wave: 0, bonk: -9, hero: null, n: 0, nAt: -9, hits: [0, 0, 0, 0, 0], hurt: { bomb: 0, atk: 0, siege: 0, big: 0 } }));
      this.F = []; this.shots = []; this.fx = []; this.notes = []; this.ms = [];
      this.rest = 0; this.mass = 0.5; this.cut = null; this.lure = null; this.vac = null; this.duel = null; this.last = null; this.over = null; this.said = {};
      this.lead = -1; this.leads = 0; this.board = new EBS.TooMany.World({ sub: 4, bounce: 0.4, bounceMin: 50, drag: 0.03, y1: 700, y0: -300, x0: -40, x1: 1960, reach: 42 }); this._board();
      for (const s of [0, 1]) this.sides[s].hero = this._fighter(s, { hero: true, lane: s ? 2 : 0, x: s ? 1150 : 770 });
      for (const s of [0, 1]) for (let i = 0; i < 2; i++) this._fighter(s, { lane: s ? i : 1 + i, x: s ? 1250 + i * 60 : 670 - i * 60 });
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
        for (const c of crosses(s, room)) { const b = w.body(c.x, c.y, c.a, [0, TAU / 4].map((q) => ({ ax: -c.l * cos(q), ay: -c.l * sin(q), bx: c.l * cos(q), by: c.l * sin(q), rad: 7, bounce: 0.4 }))); this.cross.push({ ...c, b, s }); }
        for (const x of [x0 - 8, x0 + PW + 8]) w.seg(x, -500, x, 700, 8, { bounce: 0.4 }); for (let i = 1; i < N; i++) w.seg(x0 + i * SW, GEO.SLOT_Y + 6, x0 + i * SW, 700, 9, { bounce: 0.25 });
      }
    }
    _drop(s) {
      const r = this.rb, w = this.board, u = r.next(), x = px0(s) + PW * (C.EDGE + (1 - 2 * C.EDGE) * u), m = { s, i: r.int(0, 3), id: ++this.no, t: this.t, low: 0, since: this.t };
      let i = this.ms.findIndex((q, j) => !w.on[j]); if (i < 0) { i = w.marble(x, 58, GEO.R, 0, 0, 0); this.ms.push(m); }
      else { w.x[i] = x; w.y[i] = 58; w.a[i] = 0; w.on[i] = 1; this.ms[i] = m; } w.vx[i] = r.range(-80, 80); w.vy[i] = 80;
    }
    _boards() {
      const quiet = this.over || (this.cut && this.t < this.cut.t + C.CUT) || this._soonCut(2.2);
      for (const S of this.sides) {
        if (this.t >= S.wave) { const n = C.PER * (this.t > C.STORM && this.t < C.STORM + C.STORM_SEC ? 2 : 1) + (S.hp < this.foe(S.s).hp - C.BEHIND ? 1 : 0); if (!quiet) for (let i = 0; i < n; i++) S.drops.push(this.t + (i + 0.35 * this.rb.next() + (S.s ? 0.5 : 0)) * C.WAVE / n); S.wave += C.WAVE; }
        while (S.drops.length && S.drops[0] <= this.t) { S.drops.shift(); if (!quiet) this._drop(S.s); }
      }
      const w = this.board; for (const c of this.cross) { c.a += c.v * DT; c.b.ga = c.a; } w.step(DT);
      for (let k = 0; k < w.hits.length; k += 2) { const i = w.hits[k]; if (w.hits[k + 1] > 190 && w.y[i] < GEO.SLOT_Y) this.emit('peg', w.x[i], w.y[i], clamp(w.hits[k + 1] / 600)); }
      for (let i = 0; i < this.ms.length; i++) {
        if (!w.on[i]) continue; const m = this.ms[i], y = w.y[i]; if (y < -20) { w.y[i] = -20; if (w.vy[i] < 60) w.vy[i] = 60; }
        // Wer nicht tiefer kommt, bekommt einen Schubs: Keine Murmel darf hängen bleiben
        if (y > m.low + 5) { m.low = y; m.since = this.t; } else if (this.t > m.since + C.STUCK) { w.vx[i] = (this.rb.next() < 0.5 ? -1 : 1) * this.rb.range(90, 180); w.vy[i] = 30; m.since = this.t - C.STUCK * 0.4; }
        if (w.y[i] < GEO.OUT) continue; w.on[i] = 0; const q = clamp(Math.floor((w.x[i] - px0(m.s)) / SW), 0, N - 1); this._slot(m.s, SLOTS[m.s ? N - 1 - q : q]);
      }
    }
    _slot(s, id) {
      const S = this.sides[s], x = slotX(id, s); S.hits[SLOTS.indexOf(id)]++; this.add('slot', x, GEO.PLATE + 24, 0.7, { s, slot: id });
      if (this.over) return; if (this.duel && !this.duel.done) { const v = { bomb: 3, evo: 2, t1: 1, t2: 2, t5: 4 }[id] * 0.1; this.duel.v = clamp(this.duel.v + (s ? -1 : 1) * v, -1, 1); this.add('push', x, 470, 0.7, { s }); }
      if (id === 'bomb') { this.shots.push({ k: 'bomb', s, t: this.t, pre: 0.4, sec: 1.35, x0: x, y0: GEO.STRIP + 18, xm: GEO.FORT[s] + (s ? -50 : 50), ym: 660, x1: GEO.FORT[1 - s] + (s ? 70 : -70), y1: Y(800), h: 90, dmg: C.BOMB, id: ++this.no }); this.emit('fuse', x, 400); return; }
      if (id === 'evo') { this.add('star', x, GEO.STRIP + 6, 0.9, { s }); this.emit('star', x, 400, S.lv < 6 ? Math.round(S.xp * 12) : 6); if (S.lv < 6) S.xp += (S.lv < this.foe(s).lv ? C.CATCH : 1) * (this.t > C.DUEL - 40 ? 2 : 1) / C.NEED[S.lv]; else S.charge = Math.min(1, S.charge + 0.3); return; }
      const n = +id.slice(1); for (let i = 0; i < n && S.res.length < C.RESERVE; i++) S.res.push({ x, t: this.t }); this.add('plus', x, GEO.STRIP + 58, 1.1, { s, n }); this.emit(n === 5 ? 'ten' : 'plus', x, 400, n);
    }

    // ---------------------------------------------------------------- Kämpfer
    _fighter(s, o = {}) {
      const r = this.rk, hp = o.hero ? C.HPH : C.HP1, lane = o.lane ?? this._lane(s), f = { id: ++this.no, s, i: r.int(0, 3), hero: false, lane, rank: 0, jy: r.range(-3, 3), x: 0, y: LANES[lane], z: 0, vx: 0, vz: 0, rot: 0, vr: 0, st: 'walk', tt: this.t, hp, max: hp, sp: r.range(0.94, 1.08), mv: true, next: 0, sw: -9, ow: -9, foe: 0, n: 0, bn: 0, face: s ? -1 : 1, plaster: false, ...o };
      this.F.push(f); return f;
    }
    _set(f, st) { f.st = st; f.tt = this.t; }
    onGround(s) { let n = 0; for (const f of this.F) if (f.s === s && !f.hero && f.st !== 'fly' && f.st !== 'gone') n++; return n; }
    /** Bahn mit den wenigsten eigenen Kämpfern; bei Gleichstand die mittlere, dann hinten, dann vorn. */
    _lane(s) { const n = [0, 0, 0]; for (const f of this.F) if (f.s === s && (STAND[f.st] || f.st === 'drop' || f.st === 'dizzy')) n[f.lane]++; return [1, 0, 2].reduce((a, q) => (n[q] < n[a] ? q : a), 1); }
    /** Stellt jede Bahn der Reihe nach auf (vorn zuerst) und gleicht ungleiche Bahnen aus. */
    _ranks() {
      const P = [0, 1].map(() => [[], [], []]); for (const f of this.F) if (STAND[f.st]) P[f.s][f.lane].push(f);
      for (const s of [0, 1]) {
        const d = s ? -1 : 1, L = P[s]; for (const q of L) q.sort((a, b) => (b.x - a.x) * d || a.id - b.id);
        if (this.step % 24 === 0) { const hi = [0, 1, 2].reduce((a, q) => (L[q].length > L[a].length ? q : a), 0), lo = [0, 1, 2].reduce((a, q) => (L[q].length < L[a].length ? q : a), 0); if (L[hi].length - L[lo].length > 1) { const f = L[hi].pop(); f.lane = lo; L[lo].push(f); L[lo].sort((a, b) => (b.x - a.x) * d || a.id - b.id); } }
        for (const q of L) q.forEach((f, i) => { f.rank = i; });
      }
      return P;
    }
    /** Landeplatz hinter der eigenen Reihe: nie weiter vorn als das Fach, nie hinter dem Festungstor. */
    _land(s, lane, x) { const d = s ? -1 : 1, door = GEO.FORT[s] + d * 150; let u = x * d, n = 0, tail = 1e9; for (const f of this.F) if (f.s !== s) { if (STAND[f.st]) u = Math.min(u, f.x * d - 150); } else if (f.lane === lane) { if (STAND[f.st]) tail = Math.min(tail, f.x * d); else if (f.st === 'drop') n++; } u = Math.min(u - GAP * n, tail - GAP * (1 + n)); return Math.max(u, door * d) * d; }
    _spawn() {
      const G = C.FALLG[this.world];
      for (const S of this.sides) {
        if (!S.res.length || this.t < S.out || this.over || (this.cut && this.t < this.cut.t + C.CUT) || this.onGround(S.s) >= C.MAX) continue; const q = S.res.shift(), fresh = this.t - q.t < 2.6, d = S.s ? -1 : 1, r = this.rk, lane = this._lane(S.s);
        if (fresh) { const x = q.x + r.range(-34, 34), z = GEO.GROUND + LANES[lane] - GEO.STRIP - 44, vz = -40, T = (vz + Math.sqrt(vz * vz + 2 * G * z)) / G; this._fighter(S.s, { lane, x, z, vz, vx: (this._land(S.s, lane, q.x) - x) / T, st: 'drop' }); }
        else this._fighter(S.s, { lane, x: GEO.FORT[S.s] + d * r.range(120, 150), z: 10, vz: 260, vx: d * 90, st: 'drop' }); S.out = this.t + (fresh ? 0.2 : C.EXIT);
      }
      for (const S of this.sides) { const h = S.hero; if (h.st === 'gone' && this.t >= h.back && !this.over && !this._soonCut(1) && !(this.vac)) { const d = S.s ? -1 : 1; Object.assign(h, { hp: h.max, lane: this._lane(S.s), x: GEO.FORT[S.s] + d * 150, z: 10, vz: 300, vx: d * 120, rot: 0, plaster: true, bn: 0 }); h.y = LANES[h.lane]; this._set(h, 'drop'); this.emit('hero', h.x, 900); this.add('back', h.x, GEO.GROUND + h.y - 100, 1.4, { s: S.s }); } }
    }
    /** Weggeschlagen: fliegt im Bogen davon. */
    _knock(f, dir, k = 1) { if (f.st === 'fly' || f.st === 'gone' || f.st === 'ride') return; const r = this.rk; f.vx = dir * r.range(190, 300) * k; f.vz = r.range(330, 460) * (0.7 + 0.3 * k) * (this.world === 'moon' ? 0.86 : 1); f.vr = dir * r.range(6, 9); f.z = Math.max(f.z, 4); this._set(f, 'fly'); }
    _hurt(f, dmg, dir) { f.hp -= dmg; f.ow = this.t; if (f.hp <= 0) { this._knock(f, dir); this.emit('ko', f.x, 900, f.hero ? 1 : 0.6); if (f.hero) this.add('ouch', f.x, 900, 0.8, { s: f.s }); return true; } return false; }
    _fighters() {
      const F = this.F, G = C.FALLG[this.world], r = this.rk, lure = this.lure && this.t < this.lure.t + (this.lure.kind ? C.LURE : C.LURE_CATS) ? this.lure : null, vac = this.vac ? vacuum(this.t - this.vac.t) : null, P = this._ranks(), nth = [0, 0];
      for (const f of F) {
        const d = f.s ? -1 : 1, S = this.sides[f.s], E = this.foe(f.s), sp = C.SPEED * f.sp * (1 + 0.03 * (S.lv - 1)); f.face = d;
        if (f.st === 'drop' || f.st === 'toss') {
          f.vz -= G * DT; f.z += f.vz * DT; f.x += f.vx * DT; if (f.st === 'toss') f.rot += f.vr * DT;
          if (f.z <= 0) { f.z = 0; f.rot = 0; f.vx = 0; if (f.bn < 1) this.add('dust', f.x, GEO.GROUND + f.y, 0.45); if (f.st === 'toss') this._set(f, 'dizzy'); else if (f.bn++ < 1) f.vz = this.world === 'moon' ? 150 : 140; else this._set(f, 'walk'); } continue;
        }
        if (f.st === 'fly') {
          f.vz -= G * DT; f.z += f.vz * DT; f.x += f.vx * DT; f.rot += f.vr * DT;
          if (f.thrown && (d > 0 ? f.x > GEO.FORT[f.s] : f.x < GEO.FORT[f.s])) { /* zurückgeworfen, siehe _claw */ }
          if (f.z <= 0 && this.t - f.tt > 0.2) { this.add('poof', clamp(f.x, 20, 1900), GEO.GROUND + f.y, 0.55, { s: f.s }); f.z = 0; if (f.hero) { f.back = this.t + 10; this._set(f, 'gone'); } else f.st = 'dead'; } continue;
        }
        if (f.st === 'gone' || f.st === 'dead' || f.st === 'grab' || f.st === 'ride' || f.st === 'in') continue;
        if (f.st === 'suck') { const v = vac || { x: 960, y: 1036, k: 0.86, f: 1 }, nx = v.x - v.f * 240 * v.k, k = clamp((this.t - f.tt) / 0.42); f.x += (nx - f.x) * 0.2; f.z += (24 - f.z) * 0.2; f.rot += 0.22; if (k >= 1) { this._set(f, 'in'); this.vac.in.push(f.id); this.emit('gulp', nx, 950); } continue; }
        if (f.st === 'dizzy') { if (this.t - f.tt > 1.3) this._set(f, 'walk'); continue; }
        if (this.over) { if (this.over.s === f.s) { f.x -= d * 190 * DT; f.face = -d; f.st = 'flee'; } else if (f.st !== 'cheer') this._set(f, 'cheer'); continue; }
        // Staubsauger: Wer vor der Düse steht, wird eingesaugt, alle anderen rennen heim
        if (vac && this.t - this.vac.t < C.VAC - 2) {
          if (f.st !== 'flee') this._set(f, 'flee'); const nx = vac.x - vac.f * 250 * vac.k, dx = nx - f.x, side = vac.f * dx > -30; f.face = -d;
          if (vac.suck && side && Math.abs(dx) < 380) { const pull = 290 * (1 - Math.abs(dx) / 420); f.x += (dx > 0 ? 1 : -1) * pull * DT * (f.hero ? 0.35 : 1); f.y += (24 - f.y) * 0.02; if (Math.abs(dx) < 46 && !f.hero) { this._set(f, 'suck'); continue; } }
          const home = GEO.FORT[f.s] + d * (165 + 80 * (f.rank % 5) + (f.lane === 1 ? 40 : 0)); if (Math.abs(home - f.x) > 6) f.x += (home > f.x ? 1 : -1) * Math.min(150 * f.sp * DT, Math.abs(home - f.x)); continue;
        }
        if (f.st === 'flee') this._set(f, 'walk');
        if (lure && lure.kind === f.s) {                              // laufen im Rudel mit, jeder an seinem Platz, damit man sie zählen kann
          const q = this.t - lure.t, L = X.lure(lure.kind, q), j = nth[f.s]++; if (f.st !== 'chase') this._set(f, 'chase');
          const back = lure.kind ? (X.lure(1, q + 0.05).x >= L.x ? -1 : 1) * (96 + (j >> 1) * 74 + (j % 2 ? 37 : 0)) : ((j % 5) - 2) * 78 + (j % 10 > 4 ? 39 : 0), gx = L.x + back, dx = gx - f.x; f.face = dx > 0 ? 1 : -1; f.x += clamp(dx, -300 * f.sp * DT, 300 * f.sp * DT); f.y += clamp((lure.kind ? (j % 2 ? 38 : -40) : LANES[Math.floor(j / 5) % 3]) - f.y, -80 * DT, 80 * DT); continue;
        }
        if (f.st === 'chase') this._set(f, 'walk');
        // Platz in der Reihe: Wer nicht vorn steht, rückt nur auf
        f.y += clamp(LANES[f.lane] + f.jy - f.y, -80 * DT, 80 * DT); f.mv = false; const row = P[f.s][f.lane], door = GEO.FORT[f.s] + d * 150; if (row[f.rank] !== f) continue;       // steht erst seit diesem Schritt, die Reihe kennt ihn ab dem nächsten
        if (f.rank > 0) {
          const h = row[0], gap = clamp((h.x - door) * d / (row.length - 1), 30, GAP) * (f.lane === 1 && f.rank === 1 ? 1.5 : 1), want = (row[f.rank - 1].x - f.x) * d - gap; if (f.st !== 'walk') this._set(f, 'walk');
          if (want > 3) { f.x += d * Math.min(sp * 1.25 * DT, want); f.mv = want > 8; } else if (want < -6) f.x -= d * Math.min(70 * DT, -want); continue;
        }
        // Der Vorderste sucht den nächsten Gegner, auch in der Nachbarbahn
        let e = null, bd = 1e9; for (const L of P[1 - f.s]) for (const o of L) { if (!STAND[o.st]) continue; const dx = (o.x - f.x) * d, q = (dx < 0 ? -dx * 1.4 : dx) + Math.abs(o.lane - f.lane) * 34; if (dx > -700 && q < bd) { bd = q; e = o; } }
        const wall = GEO.FORT[1 - f.s] - d * (186 + f.lane * 14), dx = e ? e.x - f.x : 0;
        if (e && Math.abs(dx) < C.REACH[S.lv]) {
          if (f.st !== 'fight') { this._set(f, 'fight'); f.next = Math.max(f.next, this.t + r.range(0.2, 0.7)); } f.foe = e.id; f.face = dx > 0 ? 1 : -1;
          if (this.t >= f.next) { f.next = this.t + r.range(1.45, 1.9); f.sw = this.t; const k = (C.ARMY[0] + C.ARMY[1] * S.n) * clamp(1 + 0.15 * (S.lv - E.lv), 0.7, 1.5) * r.range(0.75, 1.3) * (f.hero ? 1.25 : 1), far = S.lv > 3 && Math.abs(dx) > 84; this._hurt(e, k, f.face); if (far) this.add('zap', f.x, GEO.GROUND + f.y - 36, 0.24, { x1: e.x, y1: GEO.GROUND + e.y - 38, s: f.s, lv: S.lv }); this.add('hit', far ? e.x - f.face * 24 : (f.x + e.x) / 2, GEO.GROUND + (f.y + e.y) / 2 - 40, 0.3); this.emit(far ? 'pew' : 'hit', f.x, 900, 0.5); }
          continue;
        }
        if (f.st === 'fight') this._set(f, 'walk'); f.mv = true;
        if (e && dx * d < 0) { f.face = -d; f.x -= d * sp * DT; continue; }
        if ((wall - f.x) * d <= 0) {
          f.mv = false; if (f.st !== 'siege') { this._set(f, 'siege'); f.next = this.t + 0.3; f.n = 0; }
          if (this.t >= f.next) { f.next = this.t + 1; f.sw = this.t; f.n++; this.damage(1 - f.s, C.SIEGE * (f.hero ? 1.6 : 1), 'siege', f.x + d * 46, 910); this.add('hit', f.x + d * 42, GEO.GROUND + f.y - 46, 0.3); this.emit('siege', f.x, 900, 0.5); if (f.n >= (f.hero ? 4 : 3)) { E.bonk = this.t; this._knock(f, -d, 1.15); this.emit('swat', f.x, 860, 0.7); } }
          continue;
        }
        if (f.st !== 'walk') this._set(f, 'walk'); f.x += d * sp * DT;
      }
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
        if (q.aim) { const f = this.F.find((o) => o.id === q.aim && (o.st === 'walk' || o.st === 'fight' || o.st === 'siege')); this.add('splat', q.x1, q.y1, 0.4, { s: q.s }); this.emit('hit', q.x1, 900, 1); if (f && Math.abs(f.x - q.x1) < 110) this._hurt(f, 6, q.s ? -1 : 1); continue; }
        this.add('boom', q.x1, q.y1, 0.75, { r: q.k === 'bomb' ? 54 : q.k === 'ball' ? 52 : q.k === 'shell' ? 68 : 40, s: q.s }); this.damage(1 - q.s, q.dmg, q.k === 'bomb' ? 'bomb' : 'atk', q.x1, q.y1 - 70, q.k === 'shell'); this.emit(q.k === 'bomb' || q.k === 'shell' ? 'boom' : 'crash', q.x1, q.y1, q.k === 'shell' ? 1 : 0.8);
        if (q.k === 'ball') for (const f of this.F) if (f.s !== q.s && Math.abs(f.x - q.x1) < 190 && f.st !== 'gone') this._hurt(f, 2, q.s ? -1 : 1);
      }
    }
    _busy() { return !!(this.over || this.vac || (this.duel && !this.duel.done) || (this.last && this.t < this.last.t + C.RIDE) || (this.cut && this.t < this.cut.t + C.CUT + 0.6) || this._soonCut(3)); }
    _soonCut(sec) { return (this.world === 'yard' && this.t > C.ROOM - sec) || (this.world === 'room' && this.t > C.MOON - sec); }
    _attacks() {
      const busy = this._busy(); for (const S of this.sides) {
        const s = S.s, d = s ? -1 : 1, lv = S.lv; if (!S.atk) {
          if (S.lv === 6 && S.charge >= 1 && !busy && !S.evo && S.cd > 0.6) { S.charge = 0; S.cd = 0; } if (!busy) S.cd -= DT; if (S.cd > 0 || busy || S.evo || this.t < this.rest || this.foe(s).atk || this.foe(s).evo) continue;
          S.atk = { lv, t: this.t, n: 0, grab: [], aim: 0 }; S.cd = C.CD[lv] * this.rk.range(0.92, 1.08); this.rest = this.t + ATK_SEC[lv] + C.REST; this.note('atk', { s, lv }); if (lv === 4 || lv === 5) this.emit('atk' + lv, GEO.FORT[s], 800); if (lv === 5) { let far = 0; for (const f of this.F) if (f.s !== s && ['walk', 'fight', 'siege'].includes(f.st) && !f.hero) { const q = (f.x - GEO.FORT[s]) * d; if (q < 1060 && q > far) far = q; } S.atk.far = far ? Math.max(360, far + 24) : 1322; S.atk.fort = !far; } continue;
        }
        const A = S.atk, q = this.t - A.t, at = (sec) => q >= sec && q - DT < sec, [mx, my] = tip(s, A.lv, A.lv === 4 ? roll(q) : 0), T = GEO.FORT[1 - s];
        if (A.lv === 1) for (const [i, sec] of [0.3, 0.7].entries()) if (at(sec)) { const near = this.F.filter((f) => f.s !== s && ['walk', 'fight', 'siege'].includes(f.st) && !f.hero).sort((a, b) => (a.x - b.x) * d || a.id - b.id)[i], x1 = near ? near.x - d * 16 : T - d * 54; this.shots.push({ k: 'throw', s, t: this.t, sec: near ? 0.8 : 1.2, x0: mx, y0: my, x1, y1: near ? 958 + near.y : Y(850), h: near ? 60 : 120, dmg: C.ATK[1], aim: near ? near.id : 0, id: ++this.no }); this.emit('throw', mx, my); }
        if (A.lv === 2 && at(0.95)) { this.shots.push({ k: 'ball', s, t: this.t, sec: 1.3, x0: mx, y0: my - 70, x1: T - d * 62, y1: Y(780), h: 150, dmg: C.ATK[2], id: ++this.no }); this.emit('sling', mx, my); }
        if (A.lv === 3) for (const [i, sec] of [0.45, 0.85, 1.25].entries()) if (at(sec)) { this.shots.push({ k: 'cannon', s, t: this.t, sec: 1.05, x0: mx - d * i * 80, y0: my, x1: T - d * (46 + 31 * i), y1: Y(770 + 46 * i), h: 70, dmg: C.ATK[3], id: ++this.no }); this.add('muzzle', mx - d * i * 80, my, 0.5, { s }); this.emit('cannon', mx, my); }
        if (A.lv === 4) { if (at(1.35)) { this.shots.push({ k: 'shell', s, t: this.t, sec: 0.75, x0: mx, y0: my, x1: T - d * 70, y1: Y(800), h: 40, dmg: C.ATK[4], id: ++this.no }); this.add('muzzle', mx, my, 0.55, { s, big: 1 }); this.emit('tankshot', mx, my); } const front = GEO.FORT[s] + d * (192 + roll(q)); if (q < 1.3) for (const f of this.F) if (f.s !== s && f.z < 30 && (f.x - front) * d < 20 && (f.x - GEO.FORT[s]) * d > 0 && !['fly', 'gone', 'ride', 'grab', 'suck', 'in'].includes(f.st)) { this._hurt(f, 9, d); } }
        if (A.lv === 5) {
          const cx = mx + d * (A.far - 115) * reach(q); if (q > 0.4 && q < 1.15 && !A.fort) for (const f of this.F) if (A.grab.length < 3 && f.s !== s && !f.hero && ['walk', 'fight', 'siege'].includes(f.st) && Math.abs(f.x - cx) < 62) { this._set(f, 'grab'); A.grab.push(f.id); this.emit('snap', f.x, 860); }
          if (A.fort && at(0.92)) { this.damage(1 - s, C.ATK[5], 'atk', T - d * 70, Y(720), true); this.add('boom', T - d * 92, Y(800), 0.6, { r: 52, s }); this.emit('crash', T, 800, 1); }
          for (const [i, id] of A.grab.entries()) { const f = this.F.find((o) => o.id === id); if (!f || f.st !== 'grab') continue; f.x = cx + d * (31 - i * 28); f.z = 54 + 38 * i + 150 * smooth((q - 1.1) / 0.6); f.rot = 0.4 * sin(q * 22 + i * 2); if (at(1.82)) { this._set(f, 'fly'); f.vx = d * (this.world === 'moon' ? 820 : 1010) * (1 + 0.07 * i); f.vz = this.world === 'moon' ? 330 : 520; f.vr = d * 13; f.z = 200; f.thrown = true; } }
          if (at(1.82) && A.grab.length) { this.emit('throw', mx, my); this.shots.push({ k: 'none', s, t: this.t, sec: 1.05, x0: mx, y0: my, x1: T - d * 85, y1: Y(860), h: 0, dmg: C.ATK[5] * 0.42 * A.grab.length, id: ++this.no }); }
        }
        if (A.lv === 6) { if (at(0.85)) this.emit('beam', mx, my); for (let i = 0; i < 5; i++) if (at(1.05 + i * 0.27)) this.damage(1 - s, C.ATK[6] / 5, 'atk', T - d * (46 + 14 * i), Y(740) - 12 * i, i === 0); }
        if (q >= ATK_SEC[A.lv]) S.atk = null;
      }
    }
    _evolve() {
      for (const S of this.sides) {
        if (!S.evo) { if (S.lv < 6 && S.xp >= 1 && !S.atk && !this.over && !this.vac && !this._soonCut(3.2) && !(this.cut && this.t < this.cut.t + C.CUT + 0.4) && !this.foe(S.s).evo) { S.evo = { t: this.t, to: S.lv + 1 }; S.xp = 0; this.note('evo', { s: S.s, lv: S.lv + 1 }); this.emit('evolve', GEO.FORT[S.s], 800, S.lv + 1); } continue; }
        const q = this.t - S.evo.t; if (q >= 0.8 && S.lv < S.evo.to) {
          S.lv = S.evo.to; S.hp0 = S.hp; S.cd = Math.max(1.4, Math.min(S.cd, 2.6)); this.emit('grown', GEO.FORT[S.s], 800, S.lv); const d = S.s ? -1 : 1;
          for (const f of this.F) if (f.s === S.s) f.hp = f.max; else if ((f.x - GEO.FORT[S.s]) * d < 400 && ['walk', 'fight', 'siege'].includes(f.st)) this._knock(f, d, 1.2);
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
        for (const S of this.sides) { S.drops = []; S.wave = t + 0.5; S.atk = null; } for (const f of this.F) { if (f.st === 'gone') continue; if (f.st === 'fly' && !f.hero) { f.st = 'dead'; continue; } const d = f.s ? -1 : 1; Object.assign(f, { x: GEO.FORT[f.s] + d * (520 - 80 * (f.rank % 5) - (f.lane === 1 && f.rank ? 40 : 0)), y: LANES[f.lane], z: r.range(140, 300), vz: 0, vx: 0, rot: 0, bn: 0 }); this._set(f, 'drop'); }
      }
      once('laser', C.LASER, () => { this.lure = { kind: 0, t }; this.note('laser'); this.emit('laser', 700, 900); }); once('squirrel', C.SQUIRREL, () => { this.lure = { kind: 1, t }; this.note('squirrel'); this.emit('squirrel', 1400, 900); });
      if (this.lure && t > this.lure.t + (this.lure.kind ? C.LURE : C.LURE_CATS)) this.lure = null;
      once('storm', C.STORM, () => { this.note('storm'); this.emit('storm', 960, 300); });
      once('vacuum', C.VACUUM, () => { this.vac = { t, in: [], burp: false }; this.note('vacuum'); this.emit('vacuum', 960, 900); for (const S of this.sides) S.atk = null; });
      if (this.vac) {
        const q = t - this.vac.t; if (q >= C.VAC - 3 && !this.vac.burp) { this.vac.burp = true; this.emit('burp', 960, 900); this.note('burp', { n: this.vac.in.length }); const v = vacuum(q), r = this.rk; for (const f of this.F) if (f.st === 'in' || f.st === 'suck') { const d = f.s ? -1 : 1, home = GEO.FORT[f.s] + d * r.range(190, 420), vz = r.range(520, 690), T = 2 * vz / C.FALLG[this.world]; Object.assign(f, { x: v.x, z: 90, vz, vx: (home - v.x) / T, vr: -d * r.range(4, 7), y: LANES[f.lane] }); this._set(f, 'toss'); } }
        if (q >= C.VAC) this.vac = null;
      }
      // Strahl gegen Strahl: Jede Murmel drückt
      const [a, b] = this.sides; if (!this.duel && t >= C.DUEL && a.lv === 6 && b.lv === 6 && !a.evo && !b.evo && !this._busy()) { a.atk = b.atk = null; this.duel = { t, p: 0, v: 0, done: false }; this.note('duel'); this.emit('duel', 960, 800); }
      if (this.duel && !this.duel.done) { const D = this.duel, q = t - D.t; const lim = q < 3.5 ? 0.45 : q < 6 ? 0.7 : 1; if (q > 1) D.p += (clamp(D.v, -lim, lim) - D.p) * 0.03; if (q > 6 && (Math.abs(D.p) >= 0.95 || q >= C.DUEL_SEC)) { D.done = true; D.end = t; D.win = D.p > 0 || (D.p === 0 && this.rk.next() < 0.5) ? 0 : 1; const s = 1 - D.win, d = D.win ? -1 : 1; this.add('boom', GEO.FORT[s] - d * 46, Y(800), 1, { r: 112, s: D.win }); this.damage(s, C.DUEL_HIT / Math.max(1, power(t)) * 1.1, 'big', GEO.FORT[s] - d * 46, Y(680), true); this.emit('bigboom', GEO.FORT[s], 800); for (const S of this.sides) { S.cd = 5 + S.s * 3; S.charge = 0; } } }
      // Letzte Chance: Der Held der schwächeren Seite reitet los
      const w = a.hp <= b.hp ? a : b; if (!this.said.last && t > C.MOON + 12 && w.hp <= C.LAST && !this._busy() && !w.evo) { this.said.last = true; this.last = { s: w.s, t, hit: false }; this.note('last', { s: w.s }); this.emit('last', 960, 800); for (const S of this.sides) S.atk = null; const h = w.hero; h.hp = h.max; h.rot = 0; h.z = 0; this._set(h, 'ride'); }
      if (this.last && !this.last.done) { const L = this.last, h = this.sides[L.s].hero, q = t - L.t, R = ride(q, L.s), d = L.s ? -1 : 1; h.x = R.x; h.z = 1012 - R.y; h.y = 0; if (q >= 1.5 && !L.go) { L.go = true; this.emit('rocket', R.x, R.y); } if (R.k > 0) for (const f of this.F) if (f.s !== L.s && Math.abs(f.x - R.x) < 90 && ['walk', 'fight', 'siege'].includes(f.st)) this._knock(f, d, 1.2);
        if (R.k >= 1) { L.done = true; const x = GEO.FORT[1 - L.s] - d * 70; this.add('boom', x, Y(800), 1, { r: 104, s: L.s }); this.damage(1 - L.s, C.RIDE_HIT, 'big', x, Y(670), true); this.emit('bigboom', x, 800); h.vx = -d * 420; h.vz = 560; h.vr = -d * 8; h.z = 230; h.x = x; this._set(h, 'fly'); } }
    }
    _fall(s) { this.over = { s, t: this.t }; this.winner = 1 - s; this.note('over', { s: 1 - s }); this.emit('fall', GEO.FORT[s], 800); this.shots = []; for (const S of this.sides) { S.atk = null; S.res = []; S.evo = null; } this.vac = null; this.lure = null; for (let i = 0; i < 9; i++) this.fx.push({ k: 'boom', x: GEO.FORT[s] + this.rz.range(-130, 130), y: 1012 - this.rz.range(30, 300), t: this.t + i * 0.24, sec: 0.8, r: this.rz.range(46, 98), s: 1 - s, id: ++this.no }); }

    stepOnce() {
      if (this.phase === 'done') return; this.step++; this.t = this.step * DT; this._director(); this._boards(); this._spawn(); this._fighters(); this._attacks(); this._shots(); this._evolve();
      for (const S of this.sides) { let n = 0; for (const f of this.F) if (f.s === S.s && SEEN[f.st]) n++; if (n !== S.n) { S.n = n; S.nAt = this.t; } } { const [a, b] = this.sides; this.mass += ((a.n + 0.5) / (a.n + b.n + 1) - this.mass) * 0.06; }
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
  Object.assign(X, { DT, GEO, U, Y, LANES, SLOTS, C, Game, px0, slotX, pegs, crosses, power, lure, vacuum, ride, tip, TIP, roll, reach, ATK_SEC, clamp, lerp, smooth });
})(typeof window !== 'undefined' ? window : globalThis);
