/* 24 Marbles Build One Treehouse · Regeln eines Levels (R62).
 *
 * Zeit t zählt ab Beginn der Welle; davor (t < 0) wird gebaut. Gerechnet werden Wege, Stapel, Flugbahnen, Treffer, Bisse und
 * Trümmer aus dem Seed. Fest steht je Level nur der Schluss: RINGO, die Ente im Schwimmring, bringt Level 1 bis 5 zu Fall,
 * Level 6 hält. Jedes Level hat eigene Zufallsströme (Welle, Bau), damit der Vorgriff am Anfang genau die spätere Szene zeigt.
 * Ente: x, y = Füße. Murmel: x, y = Mitte. Bild und Ton lesen nur. */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.Treehouse, { DT, RNG } = EBS, { fnv1a, hashSeed } = EBS.util, { F1, F2, F3, LV, GIANT, PARTS, SPOT, ARMS, R } = T;
  const GRAV = 1500, POND = 1120, EDGE = -1000, SLOT = 74, EARLY = 5, RD = 44, GROUND = -R + 5, DOOR = 130, WIND = 0.32, PUNCH = 0.13;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, out = (k) => { k = 1 - clamp(k); return 1 - k * k * k; };
  /** Was auf einem anderen Teil steht und mit ihm fällt. */
  const RESTS = { roof: ['hut', 'cabin'], flag: ['roof'] }, LAND = /^(shade|roof|f\d|tower|cabin|hut|box)/, WALK = /^(f\d|box)/;

  class Level {
    constructor({ lv, seed, hear, prev = null, built = false }) {
      const L = LV[lv]; Object.assign(this, { lv, L, hear: hear || (() => {}), t: built ? -EARLY : -L.build, seed, rng: new RNG(hashSeed('treehouse', seed, lv, 'welle')), bau: new RNG(hashSeed('treehouse', seed, lv, 'bau')) });
      this.ducks = []; this.shots = []; this.pieces = prev ? prev.pieces.map((p) => ({ ...p, old: true })) : []; this.fx = []; this.notes = []; this.left = L.ducks; this.made = 0; this.nextDuck = -EARLY; this.lean = 0; this.jolt = [-9, 0]; this.giant = null; this.glove = null; this.ringo = null; this.jet = [-9, -9]; this.dashAt = 3; this.down = false; this.stats = { fly: 0, eat: 0, bites: 0, broken: 0, shots: 0, dash: 0 };
      const n = PARTS[lv].length, step = (L.build - 4.6) / Math.max(1, n - 1);
      this.parts = PARTS[lv].map(([id, x, y, w, h, hp, solid], i) => ({ id, i, x, y, w, h, hp, hp0: hp, solid: !!solid, at: built ? -99 : -L.build + (lv === 1 ? 2.4 : 1.4) + i * step, gone: null, hit: -9 }));
      this.by = {}; for (const p of this.parts) this.by[p.id] = p;
      this.arms = ARMS[lv].map(([part, kind, x, y, s, beat, first]) => ({ part, kind, x, y, s, beat, next: first, shot: -9 }));
      this.men = SPOT[lv].map((home, i) => { const p = prev && prev.men[i]; return { i, x: p ? p.x : -900 - 74 * (i % 4), y: p ? p.y : GROUND, home, st: built ? 'home' : 'job', q: [], a: 0, p: null, hat: !built && lv > 1, carry: 0, until: 0, vx: 0, vy: 0, on: '', roll: p ? p.roll : 0, leg: i % 2 }; });
      if (built) for (const m of this.men) this.seat(m);
      if (prev) for (const d of prev.ducks.concat(prev.ringo ? [prev.ringo] : [])) if (d.st === 'home') this.ducks.push({ ...d, guest: true });
    }
    rnd(a = 0, b = 1) { return a + (b - a) * this.rng.next(); }
    say(k, o = {}) { this.notes.push({ k, t: this.t, ...o }); }
    boom(k, x, y, o = {}) { this.fx.push({ k, x, y, t: this.t, ...o }); if (this.fx.length > 60) this.fx.shift(); }
    up(id) { const p = this.by[id]; return !!p && p.gone === null && this.t >= p.at; }
    shake(p) { const q = this.jolt[1] * clamp(1 - (this.t - this.jolt[0]) / 0.6); if (p >= q) this.jolt = [this.t, p]; }
    seat(m) { m.x = m.home[0]; m.y = m.home[1]; m.on = m.home[2]; m.st = 'home'; m.q = []; m.p = null; m.carry = 0; m.hat = false; }

    // ------------------------------------------------------------------ Bögen
    arc(o, x, y, h, dur) { o.p = { x0: o.x, y0: o.y, x1: x, y1: y, h, t0: this.t, T: dur }; }
    ride(o) { const p = o.p, k = clamp((this.t - p.t0) / p.T); o.x = lerp(p.x0, p.x1, k); o.y = lerp(p.y0, p.y1, k) - 4 * p.h * k * (1 - k); if (k >= 1) { o.p = null; return true; } return false; }
    /** Oberkante unter dem Punkt (x, y): Boden 0 oder das höchste passende Bauteil. */
    surface(x, y, what) { let best = { y: 0, part: null }; for (const p of this.parts) if (p.gone === null && this.t >= p.at && what.test(p.id) && Math.abs(x - p.x) <= p.w / 2) { const top = p.id[0] === 'f' && p.id.length === 2 ? p.y - 14 : p.y - p.h / 2; if (top >= y - 6 && top < best.y) best = { y: top, part: p }; } return best; }

    // ------------------------------------------------------------------ Schaden und Trümmer
    chips(p, n, kick = 1) {
      const nx = p.w > p.h * 1.8 ? n : Math.max(1, Math.round(n / 2)), ny = Math.max(1, Math.round(n / nx)), r = () => this.rnd(-1, 1);
      for (let i = 0; i < nx * ny; i++) this.pieces.push({ lv: this.lv, part: p.i, c: i, nx, ny, x: p.x + p.w * ((i % nx + 0.5) / nx - 0.5), y: p.y + p.h * ((Math.floor(i / nx) + 0.5) / ny - 0.5), vx: r() * 150 * kick + p.x * 0.28 * kick, vy: -60 * kick + r() * 140 * kick, rot: 0, vr: r() * 3.2 * kick, z: this.rnd(-8, 34), born: this.t, rest: false, low: Math.min(p.h / ny, p.w / nx) * 0.36, stay: this.down });
      if (this.pieces.length > 150) this.pieces.splice(0, this.pieces.length - 150);
    }
    breakPart(p, force = false) {
      if (!p || p.gone !== null || (p.solid && !force)) return; p.gone = this.t; p.hp = 0; this.stats.broken++; this.chips(p, p.w * p.h > 14000 ? 6 : 4); this.boom('dust', p.x, p.y, { r: 60 }); this.hear('crack', p.x, p.y, clamp(p.w * p.h / 20000, 0.4, 1));
      for (const m of this.men) if (m.on === p.id && m.st !== 'fall') this.drop(m); for (const [id, base] of Object.entries(RESTS)) if (base.includes(p.id) && this.by[id]) this.breakPart(this.by[id]);
    }
    hurt(p, n) { if (!p || p.gone !== null) return; p.hit = this.t; p.hp = Math.max(p.solid ? 1 : 0, p.hp - n); if (p.hp <= 0) this.breakPart(p); }
    /** Alles stürzt ein. Danach liegen die Trümmer bis zum nächsten Bau. */
    collapse() {
      this.down = true; this.shake(1.4); this.hear('collapse', 0, F1, 1); for (const p of this.parts) if (p.gone === null) { p.gone = this.t; p.hp = 0; this.chips(p, p.w * p.h > 9000 ? 6 : 3, 1.25); for (const m of this.men) if (m.on === p.id && m.st !== 'fall') this.drop(m); }
      for (const m of this.men) if (m.st !== 'fall' && m.y < GROUND - 4) this.drop(m); for (let i = 0; i < 9; i++) this.boom('dust', -320 + 80 * i, -20 - 30 * this.rnd(), { r: 90 + 50 * this.rnd() });
      for (const d of this.ducks) if (d.st !== 'fly' && d.st !== 'home') { d.st = d.y < -8 ? 'drop' : 'party'; d.vy = 0; d.at = this.t; d.until = this.t + 1.6 + 1.2 * this.rnd(); } if (this.giant) { this.giant.st = 'party'; this.giant.at = this.t; }
    }
    drop(m) { m.st = 'fall'; m.q = []; m.p = null; m.on = ''; m.vx = this.rnd(-70, 70) + (this.down ? m.x * 0.35 : 0); m.vy = -120 * this.rnd(); }
    piecesStep() {
      for (const p of this.pieces) {
        if (p.rest || p.old) continue; p.vy += GRAV * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.rot += p.vr * DT; const g = p.z - p.low;
        if (p.y > g) { p.y = g; if (p.vy > 170) { p.vy *= -0.24; p.vx *= 0.55; p.vr *= 0.5; } else { p.rest = true; p.vx = p.vy = p.vr = 0; } }
      }
      if (this.pieces.length && this.t < 0 && this.t > -this.L.build + 3.4) this.pieces = this.pieces.filter((p) => !p.old); if (!this.down) this.pieces = this.pieces.filter((p) => p.old || p.stay || this.t - p.born < 5);
    }

    // ------------------------------------------------------------------ Murmeln
    /** Bauzeit: zum Stapel, Brett holen, zum Baum; sobald der eigene Platz steht, hinaufhüpfen. */
    job(m) {
      const p = m.home[2] ? this.by[m.home[2]] : null, ready = Math.min(-1.7, (p ? p.at : -this.L.build + 2) + 0.7) - (m.home[1] < F2 ? 0.5 : 0), pile = m.i % 2 ? 500 : -500;
      if (this.t >= ready + 0.05 * (m.i % 7)) { this.climb(m); return; } m.leg++; const at = m.leg % 2 ? pile + 60 * (this.bau.next() - 0.5) : (m.i % 2 ? 1 : -1) * (120 + 90 * this.bau.next()); m.carry = m.leg % 2 || this.lv === 1 ? 0 : 1; m.q.push([at, GROUND, 0, Math.max(0.35, Math.abs(at - m.x) / 330)]);
    }
    climb(m) {
      const [x, y] = m.home, floors = [F1, F2, F3].filter((f) => y < f - 10 && f - 14 - R > y + 30).map((f) => f - 14 - R); m.carry = 0; m.st = 'climb'; const x0 = clamp(x, -230, 230), go = [];
      if (y >= GROUND - 2) go.push([x, GROUND, 0, Math.max(0.3, Math.abs(x - m.x) / 340)]); else { if (Math.abs(m.x - x0) > 60) go.push([x0, GROUND, 0, Math.abs(x0 - m.x) / 340]); for (const f of floors) go.push([x0 * 0.9, f, 60, 0.46]); go.push([x, y, 60, 0.46]); } m.q = go;
    }
    /** Heruntergefallene Murmeln rollen langsam auseinander, damit keine die andere verdeckt. */
    spread() {
      const L = this.men.filter((m) => m.on === '' && Math.abs(m.y - GROUND) < 3 && (m.st === 'dizzy' || (m.st === 'home' && this.fellAt))).sort((a, b) => a.x - b.x || a.i - b.i);
      for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], w = 40 - (b.x - a.x); if (w <= 0) continue; const v = Math.min(w / 2, 45 * DT); if (a.x > -620) a.x -= v; if (b.x < 620) b.x += v; }
    }
    menStep() {
      for (const m of this.men) {
        const x0 = m.x; if (m.p) { if (this.ride(m) && m.p === null) { if (m.st === 'climb' && !m.q.length) { this.seat(m); this.boom('tick', m.x, m.y + R); this.hear('hop', m.x, m.y, 0.6); } else if (m.st === 'dash') { const d = m.foe; if (d && d.st === 'roof') { this.boom('bam', d.x, d.y - 50, { r: 1 }); this.hear('hit', d.x, d.y, 1); this.kick(d); this.stats.dash++; } m.foe = null; m.st = 'back'; const s = m.on && !this.up(m.on) ? null : m.home; if (s) this.arc(m, s[0], s[1], 60, 0.5); else this.drop(m); } else if (m.st === 'back') { if (m.home[2] && !this.up(m.home[2])) this.drop(m); else { m.st = 'home'; m.on = m.home[2]; } } } }
        else if (m.st === 'fall') { m.vy += GRAV * DT; const y0 = m.y; m.x += m.vx * DT; m.y += m.vy * DT; const s = this.surface(m.x, y0 + R, WALK), floor = s.part ? s.y - R : GROUND; if (m.vy > 0 && m.y >= floor) { m.y = floor; if (m.vy > 260) { m.vy *= -0.3; m.vx *= 0.6; } else { m.st = 'dizzy'; m.until = this.t + 2; m.on = s.part ? s.part.id : ''; this.hear('thud', m.x, m.y, 0.5); } } }
        else if (m.st === 'dizzy') { if (this.t > m.until) m.st = 'home'; }
        else if (m.st === 'job' || m.st === 'climb') { if (!m.q.length && m.st === 'job' && this.t < 0) this.job(m); }
        if (!m.p && m.q.length) { const [x, y, h, d] = m.q.shift(); this.arc(m, x, y, h, d); } m.roll += (m.x - x0) / R;
      }
      if (this.t >= 0 && this.t - DT < 0) for (const m of this.men) if (m.st === 'job' || m.st === 'climb') this.seat(m);
    }
    /** Eine Murmel springt eine Ente vom Dach. */
    dash() {
      if (this.t < this.dashAt || this.down) return; const d = this.ducks.find((q) => q.st === 'roof' && this.t - q.at > 1.5); if (!d) return; let best = null, bd = 330; for (const m of this.men) if (m.st === 'home') { const e = Math.abs(m.x - d.x) + Math.abs(m.y - d.y + 40); if (e < bd) { bd = e; best = m; } }
      if (!best) return; best.st = 'dash'; best.foe = d; this.arc(best, d.x, d.y - 40, 50, 0.4); this.dashAt = this.t + 2.7; this.hear('dash', best.x, best.y, 0.8);
    }

    // ------------------------------------------------------------------ Enten
    spawn() {
      const { L, lv } = this, floats = this.ducks.filter((d) => d.st === 'float').length, air = !!L.air && this.t > 3 && floats < (lv === 4 ? 4 : 3) && this.rng.next() < L.air, s = lv > 1 && this.t > 4 && this.rng.next() < (this.giant ? 0.66 : L.left) ? -1 : 1, id = this.made++, pot = !air && this.rng.next() < (L.pot || 0);
      const d = { id, s, st: 'walk', x: 0, y: 0, at: this.t, hp: pot ? 2 : 1, pot, z: [-12, 10, 26, -2, 34][id % 5], v: this.rnd(68, 80), vx: 0, vy: 0, rot: 0, bite: 0, slot: 0, wet: -9, boss: false };
      if (air) { d.st = 'float'; d.x = s * this.rnd(400, 820); d.y = -1040; d.goal = s * this.rnd(-60, 230); d.c = id % 3; } else if (s > 0) { d.st = 'rise'; d.x = POND + this.rnd(-90, 40); this.boom('splash', d.x, -20, { r: 0.6 }); if (id % 3 === 0) this.hear('quack', d.x, 0, 0.6); } else d.x = EDGE - this.rnd(0, 60);
      this.ducks.push(d);
    }
    gone(d) { if (!d.guest && !d.counted) { d.counted = true; this.left--; } }
    /** Treffer: in hohem Bogen zurück in den Teich (links aus dem Bild). */
    kick(d) { this.gone(d); d.st = 'fly'; d.at = this.t; d.pot = false; this.stats.fly++; const x = d.s > 0 || d.x > 0 ? POND + this.rnd(-80, 60) : EDGE - 60, far = Math.abs(x - d.x); this.arc(d, x, 0, 170 + 0.2 * far, 0.95 + far / 1500); d.spin = (x > d.x ? 1 : -1) * this.rnd(5, 9); }
    strike(d, x, y) { if (d.pot) { d.pot = false; d.hp = 1; d.st2 = this.t; this.boom('pot', x, y - 40, { s: d.s }); this.boom('pow', x, y - 34, { r: 0.8, w: 'BONK!' }); this.hear('clang', x, y, 1); return; } this.boom('bam', x, y, { r: 0.95 }); this.hear('hit', x, y, 1); this.kick(d); }
    walkers(s) { return this.ducks.filter((d) => d.s === s && !d.guest && (d.st === 'walk' || d.st === 'climb')); }
    stack(s) { return this.ducks.filter((d) => d.s === s && d.st === 'stack').sort((a, b) => a.slot - b.slot); }
    line(s) {
      const { L } = this, S = this.stack(s), W = this.walkers(s).filter((d) => d.st === 'walk').sort((a, b) => Math.abs(a.x) - Math.abs(b.x)), C = this.walkers(s).filter((d) => d.st === 'climb'), room = (this.tower && s > 0 ? 5 : L.stack) - S.length - C.length;
      S.forEach((d, i) => { d.slot = i; const y = -SLOT * i; if (d.y < y - 1) { d.vy += GRAV * DT; d.y = Math.min(y, d.y + d.vy * DT); if (d.y === y) d.vy = 0; } else { d.y = y; d.vy = 0; } this.nibble(d); });
      for (const d of C) if (this.ride(d)) { d.st = 'stack'; d.slot = S.length; d.at = this.t; d.bite = this.t + 0.5 + 0.8 * this.rnd(); this.hear('hop', d.x, d.y, 0.5); }
      let lim = L.col + (S.length || C.length ? 88 : 0); W.forEach((d, i) => {
        const a = Math.abs(d.x), slow = this.t - (d.st2 || -9) < 0.7 ? 0 : 1; if (a > lim) { d.x = s * Math.max(lim, a - d.v * slow * DT); d.go = this.t; } else if (i === 0 && room > 0 && this.t < L.wave - 1.4) { if (!S.length && !C.length) { d.st = 'stack'; d.slot = 0; d.at = this.t; d.bite = this.t + 0.6; } else { d.st = 'climb'; this.arc(d, s * L.col, -SLOT * (S.length + C.length), 70, 0.62); this.hear('flap', d.x, d.y, 0.5); } } lim = Math.max(lim, Math.abs(d.x)) + 84;
      });
    }
    /** Bissen: das nächste erreichbare Teil. Tragendes wird nur angeknabbert. */
    nibble(d) {
      if (this.t < d.bite || this.down) return; d.bite = this.t + this.L.bite * (0.85 + 0.3 * this.rnd()); const bx = d.x - d.s * 56, by = d.y - 62; let best = null, bd = 1e9; for (const p of this.parts) { if (p.gone !== null || this.t < p.at || p.id === 'glove' || p.id === 'lights') continue; const dx = Math.max(0, Math.abs(p.x - bx) - p.w / 2), dy = Math.max(0, Math.abs(p.y - by) - p.h / 2); if (dx > 90 || dy > 92) continue; const e = dx + dy + (p.solid ? 70 : 0); if (e < bd) { bd = e; best = p; } }
      d.snap = this.t; if (best) { this.stats.bites++; this.hurt(best, best.solid ? 1 : 2); this.hear('bite', bx, by, 0.7); this.boom('chip', bx, by, { s: d.s }); }
    }
    homeward(d) { d.y = 0; d.x += (d.x > -120 || d.fed ? 1 : -1) * (d.ring ? 290 : 205) * DT; if (d.x > POND - 20) { d.st = 'gone'; this.boom('splash', d.x, -14, { r: 0.6 }); this.hear('splash', d.x, 0, 0.6); } else if (d.x < EDGE) d.st = 'gone'; }
    ducksStep() {
      const { t, L } = this, busy = this.ducks.filter((d) => !d.guest && d.st !== 'fly' && d.st !== 'home' && d.st !== 'eat').length;
      if (t >= this.nextDuck && t < L.wave - (this.lv === 6 ? 1 : 7) && this.made < L.ducks && busy < (L.cap || 9)) { if (this.lv > 1) this.spawn(); this.nextDuck = t + (L.every || 9) * (0.8 + 0.4 * this.rnd()); }
      if (!this.down && !this.calm) { this.line(1); this.line(-1); }
      for (const d of this.ducks) {
        const a = t - d.at; if (d.st === 'rise') { if (a >= 0.9) { d.st = this.calm ? 'stare' : 'walk'; d.at = t; } }
        else if (d.st === 'float') { d.y += 68 * DT; const far = d.goal - d.x; d.x += clamp(far, -1, 1) * Math.min(46, Math.abs(far)) * DT; const s = this.surface(d.x, d.y - 70 * DT, LAND); if (d.y >= s.y) { d.y = s.y; d.st = s.part ? 'roof' : 'walk'; d.at = t; d.bite = t + 0.8; d.part = s.part; if (!s.part) d.s = d.x > 0 ? 1 : -1; else this.hear('land', d.x, d.y, 0.8); } }
        else if (d.st === 'roof') { if (d.part.gone !== null) { d.st = 'tumble'; d.vy = 0; } else if (t >= d.bite) { d.bite = t + L.bite * 0.8; d.snap = t; this.stats.bites++; this.hurt(d.part, 2); this.hear('bite', d.x, d.y, 0.7); this.boom('chip', d.x, d.y, { s: 1 }); } }
        else if (d.st === 'tumble' || d.st === 'drop') { const y0 = d.y; d.vy += GRAV * DT; d.y += d.vy * DT; const s = d.st === 'tumble' ? this.surface(d.x, y0, LAND) : { y: 0, part: null }; if (d.y >= s.y) { d.y = s.y; d.vy = 0; d.at = t; if (d.st === 'drop') d.st = this.calm ? 'stare' : 'party'; else if (s.part) { d.st = 'roof'; d.part = s.part; d.bite = t + 0.7; } else { d.s = d.x > 0 ? 1 : -1; d.st = 'walk'; } } }
        else if (d.st === 'wash') { d.vx *= 0.965; d.x += d.vx * DT; d.y = Math.min(0, d.y + 420 * DT); if (a > 1.1) { d.st = 'walk'; d.at = t; d.y = 0; } }
        else if (d.st === 'eat') { if (!d.stay && a > 3.6) { d.st = 'home'; d.at = t; d.s = 1; } }
        else if (d.st === 'party') { if (t > d.until) { d.st = 'home'; d.at = t; d.z = 26; } }
        else if (d.st === 'home') this.homeward(d);
        else if (d.st === 'fly') { d.rot += d.spin * DT; if (this.ride(d)) { d.st = 'gone'; if (d.x > 0) { this.boom('splash', d.x, -14, { r: 1 }); this.hear('splash', d.x, 0, 1); } } }
      }
      this.ducks = this.ducks.filter((d) => d.st !== 'gone');
    }

    // ------------------------------------------------------------------ Geschosse
    aim(A) {
      const hit = (d) => !d.boss && !d.guest && (d.st === 'walk' || d.st === 'stack' || d.st === 'float') && !d.mark, L = this.ducks.filter((d) => hit(d) && (d.st === 'float' ? A.kind === 'pop' && d.y > -800 : d.s === A.s && d.x * A.s > A.x * A.s + 40 && Math.abs(d.x) < this.L.range)); if (!L.length) return null;
      const score = (d) => (d.st === 'float' ? -500 : 0) + (d.st === 'stack' ? -60 * d.slot + 60 : 0) + Math.abs(Math.abs(d.x - A.x) - 260); return L.sort((a, b) => score(a) - score(b) || a.id - b.id)[0];
    }
    armsStep() {
      const { t, L } = this; if (t > L.wave - (this.lv === 6 ? 0.5 : 2.4)) return;
      for (const A of this.arms) {
        if (t < A.next || !this.up(A.part)) continue; if (A.kind === 'water') { if (this.stack(A.s).length < 3) { A.next = t + 0.5; continue; } A.next = t + A.beat; A.shot = t; this.jet[A.s > 0 ? 1 : 0] = t; this.hear('water', A.x, A.y, 1); continue; }
        const K = this.giant, king = this.lv === 6 && A.s > 0 && A.kind === 'pop' && K && K.st === 'stand' && !K.gulp && t > 25; const d = king ? K : this.aim(A); if (!d) { A.next = t + 0.3; continue; } A.next = t + A.beat * (0.9 + 0.2 * this.rnd()); A.shot = t; this.stats.shots++;
        const far0 = Math.abs(d.x - A.x), flight = 0.55 + far0 / 1150, vx = d.st === 'walk' ? -d.s * d.v : d.st === 'float' ? clamp(d.goal - d.x, -46, 46) : 0, vy = d.st === 'float' ? 68 : 0, miss = this.rnd(-1, 1) * (king ? 4 : d.st === 'float' ? 125 : d.st === 'stack' ? 78 : 88); d.mark = true;
        this.shots.push({ kind: A.kind, x0: A.x, y0: A.y, x1: king ? d.x - 150 : d.x + vx * flight + miss, y1: king ? -300 : d.y - 52 + vy * flight, h: 46 + 0.17 * far0, t0: t, T: flight, id: d.id, king, seed: this.stats.shots }); this.hear(A.kind === 'pop' ? 'pop' : 'twang', A.x, A.y, 1);
      }
    }
    shotsStep() {
      const { t } = this;
      for (const s of this.shots) {
        const k = (t - s.t0) / s.T; s.x = lerp(s.x0, s.x1, k); s.y = lerp(s.y0, s.y1, k) - 4 * s.h * k * (1 - k); const free = () => { for (const d of this.ducks) if (d.id === s.id) d.mark = false; };
        if (s.king) { if (k >= 1) { s.done = true; this.giant.gulp = t; this.hear('gulp', s.x, s.y, 1); } continue; }
        if (k > 0.35) { const area = s.kind === 'pop' ? 74 : 46, hits = this.ducks.filter((d) => !d.boss && !d.guest && /walk|stack|float|climb/.test(d.st) && (d.x - s.x) ** 2 + (d.y - 52 - s.y) ** 2 < area * area).slice(0, s.kind === 'pop' ? 2 : 1); if (hits.length) { s.done = true; free(); if (s.kind === 'pop') this.boom('corn', s.x, s.y, { seed: s.seed }); for (const d of hits) { if (d.st === 'float') { this.boom('brolly', d.x, d.y - 130, { s: d.s, c: d.c }); this.boom('bam', d.x, d.y - 60, { r: 0.85 }); this.hear('flip', d.x, d.y, 1); this.kick(d); } else if (s.kind === 'toast') this.feed(d); else this.strike(d, d.x, d.y - 52); } continue; } }
        if (k >= 1 || s.y > 0) { s.done = true; free(); this.boom(s.kind === 'pop' ? 'corn' : 'puff', s.x, s.y, { seed: s.seed }); }
      }
      this.shots = this.shots.filter((s) => !s.done);
      for (const s of [-1, 1]) if (t - this.jet[s > 0 ? 1 : 0] < 1.3) for (const d of this.ducks) if (d.s === s && !d.guest && !d.boss && /walk|stack|climb/.test(d.st) && Math.abs(d.x) < 640 && Math.abs(d.x) > 300 && d.y > -170) { d.st = 'wash'; d.p = null; d.at = t; d.vx = s * this.rnd(300, 460); d.wet = t; }
    }
    /** Toast gefangen: hinsetzen, fressen, zufrieden nach Hause. */
    feed(d, stay = false) { this.gone(d); d.st = 'eat'; d.at = this.t; d.p = null; d.pot = false; d.fed = true; d.stay = stay; d.y0 = d.y; d.z = 30; if (!stay) { d.y = 0; d.x += d.s * 50; } this.stats.eat++; this.hear('yum', d.x, d.y, 1); if (this.stats.eat === 1 && this.lv === 3) this.say('eat'); }

    // ------------------------------------------------------------------ Riesenente
    giantStep() {
      const G = GIANT[this.lv], { t } = this; if (!G || t < G.in) return; if (!this.giant) { this.giant = { x: 1360, r: G.r, st: 'walk', at: t, peck: -9, next: 0, step: 0, king: this.lv === 6 }; this.say('giant'); this.hear('roar', 900, -200, 1); }
      const g = this.giant, now = (q) => t >= q && t - DT < q; if (this.down || this.calm) return;
      for (const q of G.punch) if (now(q)) this.glove = { at: t, k: 'punch', len: 210 }; for (const q of G.butt || []) if (now(q - 1.15)) { g.st = 'charge'; g.at = t; g.from = g.x; }
      const v = this.glove, b = v ? t - v.at - (v.k === 'punch' ? WIND : 0) : -1; if (v && v.k !== 'snap' && b >= 0 && !v.go) { v.go = true; if (v.k === 'punch') { v.len = clamp((g.x - 0.86 * g.r - 306) / 0.95 - 74, 90, 330); this.hear('spring', 400, F1, 1); } } if (v && v.k !== 'snap' && b >= 0 && b < 0.24) this.sweep();
      if (v && v.k === 'punch' && b >= PUNCH && !v.hit) { v.hit = true; if (g.x < G.x + 90) { g.st = 'back'; g.at = t; g.from = g.x; this.boom('pow', 306 + 0.95 * (v.len + 76), F1 - 60, { r: 1.7, w: 'POW!', under: true }); this.hear('punch', g.x, -200, 1); this.shake(0.4); } }
      if (G.grab && now(G.grab)) { this.glove = { at: t, k: 'grab' }; g.st = 'grab'; g.at = t; g.from = G.x; this.hear('grab', 500, F1, 1); } if (G.snap && now(G.snap)) { this.glove = { at: t, k: 'snap' }; g.st = 'party'; g.at = t; this.hear('snap', 300, F1, 1); }
      if (G.snap && now(G.snap + 0.12)) { this.shake(1.2); this.boom('pow', 330, F1 - 70, { r: 1.9, w: 'WHACK!' }); for (const id of ['boxR', 'popR', 'gearR', 'glove']) this.breakPart(this.by[id], true); }
      const a = t - g.at; // erst hier: ein neuer Zustand beginnt bei null
      if (g.st === 'walk') { g.x -= 95 * DT; g.step += DT; if (g.step > 0.78) { g.step -= 0.78; this.hear('stomp', g.x, 0, 0.8); this.boom('dust', g.x, 0, { r: 50 }); this.shake(0.12); } if (g.x <= G.x) { g.x = G.x; g.st = 'stand'; g.at = t; g.next = t + 1; } }
      else if (g.st === 'back') { g.x = g.from + 190 * out(a / 0.55); if (a > 2) { g.st = 'walk'; g.at = t; } }
      else if (g.st === 'grab') g.x = G.x + 26 + 150 * smooth((a - 0.5) / 3);
      else if (g.st === 'charge') { const x1 = G.x - 40; g.x = a < 0.9 ? lerp(g.from, G.x + 130, smooth(a / 0.9)) : lerp(G.x + 130, x1, clamp((a - 0.9) / 0.25)); if (a >= 1.15) { g.x = x1; g.st = 'stand'; g.at = t; g.next = t + 2.2; this.shake(1); this.boom('pow', 400, F1 - 60, { r: 1.8, w: 'WHAM!', under: true }); this.hear('butt', 400, F1, 1); this.reach(5); } }
      else if (g.st === 'stand') { g.x += (G.x - g.x) * 0.05; if (t > g.next) { g.next = t + 2.6; g.peck = t; this.hear('peck', 480, F1, 1); const p = this.reach(3); this.boom('bam', Math.min(440, p.x + p.w / 2 + 12), p.y, { r: 1.1 }); this.shake(0.3); } }
      if (g.gulp && t - g.gulp > 2.4 && !g.burp) { g.burp = t; this.hear('burp', g.x, -300, 1); this.boom('burp', g.x - 210, -330, {}); for (const d of this.ducks.filter((q) => !q.guest && q.s > 0 && /walk|stack|climb/.test(q.st) && q.x < 640)) this.kick(d); }
    }
    /** Die Riesenente trifft das äußerste Teil rechts. */
    reach(n) { let best = null; for (const p of this.parts) if (p.gone === null && !p.solid && p.x > 0 && p.id !== 'lights' && (!best || p.x + p.w / 2 > best.x + best.w / 2)) best = p; this.hurt(best || this.by.f1, n); this.hurt(this.by.f1, 1); this.boom('chip', 330, F1 - 40, { s: 1 }); return best || this.by.f1; }
    /** Der Handschuh fegt Enten weg, die auf seiner Höhe im Weg sind. */
    sweep() { const tip = 306 + 0.95 * (this.gloveLen() + 84); for (const d of this.ducks) if (d.s > 0 && !d.guest && !d.boss && /stack|climb|walk/.test(d.st) && d.x > 300 && d.x - 34 < tip && Math.abs(d.y - 52 - (F1 - 60)) < 74) { this.boom('bam', d.x + 10, d.y - 56, { r: 1 }); this.hear('hit', d.x, d.y, 1); this.kick(d); } }

    // ------------------------------------------------------------------ RINGO: der Schluss jedes Levels
    ringoStep() {
      const { t, L, lv } = this, w = L.wave, now = (q) => t >= q && t - DT < q, r = this.ringo || (this.ringo = { id: 900, s: 1, st: 'off', x: POND, y: 0, at: t, rot: 0, z: 14, v: 92, boss: true, ring: true, snap: -9 }), hop = (x, y, h, d) => { this.arc(r, x, y, h, d); r.st = 'hop'; r.at = t; this.hear('boing', r.x, r.y, 1); }, walk = (x) => { r.st = 'walk'; r.goal = x; };
      if (r.p && this.ride(r)) { r.st = 'sit'; r.at = t; r.land = t; } if (r.st === 'walk') { const q = r.goal - r.x; r.x += clamp(q, -1, 1) * Math.min(Math.abs(q), r.v * DT); if (Math.abs(q) < 1) { r.st = 'sit'; r.at = t; } }
      if (lv === 1) {
        if (now(-2)) { r.x = 830; r.st = 'sit'; walk(430); [[640, 1], [735, 0]].forEach(([x, k]) => this.ducks.push({ id: this.made++, s: 1, st: 'come', x, y: 0, at: t, goal: 250 + 96 * k, v: 74, z: k ? -10 : 18, hp: 9, rot: 0, bite: 9e9, boss: true })); this.hear('quack', 700, 0, 0.7); }
        for (const d of this.ducks) if (d.st === 'come') { if (d.x > d.goal) { d.x -= d.v * DT; d.go = t; } else { const k = Math.floor((t + d.id * 0.45) / 1.3); if (k !== d.hopK) { d.hopK = k; d.snap = t; } } }
        if (now(5.4)) hop(300, 0, 70, 0.6); if (now(6.4)) hop(130, 0, 150, 0.75); if (now(7.7)) { hop(-178, -330, 120, 0.95); this.say('jump'); } if (now(8.65)) { this.hurt(this.by.blanket, 6); this.shake(0.5); this.hear('creak', -178, -330, 1); } if (now(9.9)) this.hear('creak', -178, -330, 1);
        if (now(w - 2.3)) { this.down = true; const p = this.by.blanket; p.gone = t; this.hear('snap', -178, -370, 1); for (const m of this.men) if (m.on) this.drop(m); r.st = 'sink'; r.vy = 0; } if (r.st === 'sink') { r.vy += GRAV * DT; r.y += r.vy * DT; if (r.y >= -34) { r.y = -34; r.st = 'sit'; r.at = t; this.hear('squash', -178, 0, 1); this.boom('dust', -260, 0, { r: 90 }); this.boom('dust', -90, 0, { r: 90 }); this.shake(0.8); this.say('squash'); for (const d of this.ducks) { d.st = 'party'; d.at = t; d.until = w + 2.4 + d.id * 0.7; } } }
      } else if (lv === 2) {
        if (now(w - 11)) { r.st = 'sit'; r.x = POND - 60; this.boom('splash', r.x, -10, { r: 1 }); walk(450); this.hear('quack', r.x, 0, 1); this.say('ringo'); } if (now(w - 5.6)) hop(228, F1 - 14, 130, 0.85); if (now(w - 4.7)) this.creak(0.03); if (now(w - 3.9)) hop(228, F1 - 8, 100, 0.7); if (now(w - 3.15)) this.creak(0.055); if (now(w - 2.4)) hop(228, F1 - 4, 170, 0.85); if (now(w - 1.5)) { this.creak(0.09); this.breakPart(this.by.braceR, true); } if (t > w - 1.5 && !this.down) this.lean += 0.13 * DT;
      } else if (lv === 3) {
        if (now(w - 10)) { this.tower = true; this.say('tower'); } if (this.tower && !this.down) for (const d of this.ducks) if (d.s > 0 && /walk|stack|climb/.test(d.st) && !d.guest && !this.toppled) d.boss = true;
        if (now(w - 11)) { r.x = POND - 60; this.boom('splash', r.x, -10, { r: 1 }); walk(610); } if (now(w - 4.6)) { const n = this.stack(1).length; this.topN = n; hop(L.col, -SLOT * n, 90, 0.95); }
        if (r.st === 'sit' && this.topN && !this.toppled) { r.y = -SLOT * this.stack(1).length; } if (now(w - 1.35)) { this.toppled = true; this.hear('topple', 300, F2, 1); const S = this.stack(1); S.concat(r).forEach((d, i) => { d.boss = true; d.st = 'toss'; const x = 210 - 95 * i, y = i < 2 ? F1 - 14 : F2 - 14; this.arc(d, x, i === S.length ? F1 - 130 : y, 60 + 30 * i, 0.7 + 0.12 * i); }); }
        if (this.toppled) for (const d of this.ducks) if (d.st === 'toss' && d.p) this.ride(d); for (const [k, id] of [[0.5, 'slingB'], [0.4, 'slingA'], [0.25, 'rail'], [0.12, 'hut']]) if (now(w - k)) { this.breakPart(this.by[id]); this.shake(0.7); }
      } else if (lv === 4) {
        if (now(w - 10.2)) { r.x = 330; r.y = -1090; r.st = 'glide'; r.at = t; this.say('ringo'); this.hear('quack', 300, -400, 1); } if (r.st === 'glide') { r.y += 62 * DT; r.x += (16 - r.x) * 0.006; const top = this.up('shadeM') ? -738 : F2 - 14; if (r.y >= top) { r.st = 'sink'; r.vy = 90; this.flipped = t; this.hear('flip', 16, top, 1); this.hear('crack', 16, top, 1); this.boom('brolly', r.x, r.y - 120, { s: 1, c: 1 }); this.breakPart(this.by.shadeM, true); } }
        if (now(w - 2.6) && r.st === 'glide') r.y = Math.max(r.y, -745); if (r.st === 'sink') { const y0 = r.y; r.vy += GRAV * 0.55 * DT; r.y += r.vy * DT; for (const id of ['f2', 'f1']) { const p = this.by[id]; if (p.gone === null && y0 <= p.y - 14 && r.y > p.y - 14) { r.vy = 40; this.breakPart(p, true); this.shake(1); this.hear('smash', 0, p.y, 1); if (id === 'f2') this.boom('pow', 262, p.y - 24, { r: 1.3, w: 'CRASH!' }); this.boom('dust', 0, p.y, { r: 120 }); if (id === 'f1') this.fallNow = t + 0.25; } } if (r.y >= 0) { r.y = 0; r.st = 'sit'; r.at = t; this.hear('squash', r.x, 0, 1); } }
      } else { const g = this.giant; if (!g) { r.st = 'off'; r.x = POND; } else if (!this.down && !this.calm) { r.st = 'ride'; } }
    }
    creak(a) { this.lean = a; this.shake(0.7); this.hear('creak', 200, F1, 1); this.boom('dust', 228, F1, { r: 40 }); this.hurt(this.by.braceR, 4); this.hurt(this.by.f1, 5); }
    /** Nach dem Einsturz: RINGO sucht an CHONKs Tür nach Krümeln und geht heim. */
    sniff() {
      const r = this.ringo, { t } = this, a = t - this.fellAt; if (!r || r.st === 'home' || r.st === 'off') return; if (r.st === 'ride') { r.x = this.giant.x - 110; r.y = -430; r.st = 'drop'; r.vy = -200; } if (r.st === 'drop' || r.y < -40 || r.st === 'toss' || r.st === 'sink') { r.p = null; r.st = 'drop'; r.vy = (r.vy || 0) + GRAV * DT; r.y += r.vy * DT; if (r.y >= 0) { r.y = 0; r.vy = 0; r.st = 'sit'; } return; }
      if (a < 1.4) return; r.y = 0; const q = DOOR + 20 - r.x; if (!r.sniffAt) { r.st = 'walk'; r.goal = DOOR + 20; if (Math.abs(q) > 2) { r.x += Math.sign(q) * Math.min(Math.abs(q), 150 * DT); r.s = q > 0 ? -1 : 1; } else { r.sniffAt = t; r.st = 'peck'; r.s = 1; this.say('sniff'); } } else if (t - r.sniffAt > 1.9) { r.st = 'home'; r.at = t; r.s = 1; }
      if (r.st === 'peck') for (const k of [0.2, 0.75, 1.3]) if (t - r.sniffAt >= k && t - DT - r.sniffAt < k) { r.snap = t; this.hear('peckle', r.x, 0, 0.7); }
    }

    // ------------------------------------------------------------------ Ein Schritt
    stepOnce() {
      this.t += DT; const { t, L } = this; if (t < 0) for (const p of this.parts) if (t >= p.at && t - DT < p.at) { this.boom('build', p.x, p.y + p.h / 2, { r: p.w }); this.hear('place', p.x, p.y, 0.6 + 0.4 * clamp(p.w / 400)); }
      this.menStep(); this.spread(); if (t >= -EARLY) { if (!this.calm) { this.ducksStep(); this.armsStep(); this.shotsStep(); this.dash(); this.giantStep(); } else { this.ducksStep(); this.shotsStep(); } if (!this.fellAt) this.ringoStep(); } else { for (const d of this.ducks) if (d.st === 'home') this.homeward(d); this.ducks = this.ducks.filter((d) => d.st !== 'gone'); }
      const g = this.giant, r = this.ringo; if (g && r && r.st === 'ride') { r.x = g.x - 0.62 * g.r; r.y = -g.r * (g.king ? 3.25 : 2.86); r.s = 1; }
      if (this.lv < 6 && !this.fellAt && (t >= L.wave || (this.fallNow && t >= this.fallNow))) { this.fellAt = t; if (this.lv > 1) this.collapse(); this.say('fell'); } if (this.fellAt) this.sniff(); if (r && r.st === 'home') { r.x += 290 * DT; if (r.x > POND) { r.st = 'off'; this.boom('splash', r.x, -14, { r: 1 }); this.hear('splash', r.x, 0, 1); } }
      if (g && this.down && t - g.at > 2.6) { g.st = 'leave'; g.x += 120 * DT; g.step += DT; } this.piecesStep(); while (this.fx.length && t - this.fx[0].t > 3) this.fx.shift();
    }
    /** Länge der Schere des Boxhandschuhs. */
    gloveLen() { const g = this.glove, base = 56; if (!g) return base; const a = this.t - g.at, G = this.giant, far = G ? Math.max(base, G.x - 0.86 * G.r - 306 - 70) : 190; if (g.k === 'punch') { const b = a - WIND; return b < 0 ? lerp(base, 20, smooth(a / WIND)) : b < PUNCH ? lerp(20, g.len, b / PUNCH) : lerp(g.len, base, smooth((b - 0.5) / 0.9)); } if (g.k === 'grab') return a < 0.2 ? lerp(base, far, a / 0.2) : far; return lerp(300, 10, clamp(a / 0.12)); }
    errors() { const e = []; for (const d of this.ducks) if (!Number.isFinite(d.x + d.y)) e.push('Ente ohne Ort'); for (const m of this.men) if (!Number.isFinite(m.x + m.y) || m.y > 40 || Math.abs(m.x) > 1300) e.push(`Murmel ${m.i} verloren`); if (this.left < 0 || this.left > this.L.ducks) e.push('Zähler falsch'); if (this.ducks.length > 60 || this.shots.length > 30) e.push('zu viele Objekte'); return e; }
    key() { const n = (v) => Math.round(v * 1000), a = [this.lv, n(this.t), this.left, this.made, this.rng.s, this.bau.s, n(this.lean)]; for (const d of this.ducks) a.push(d.id, d.st, n(d.x), n(d.y)); for (const m of this.men) a.push(m.st, n(m.x), n(m.y)); for (const p of this.parts) a.push(p.hp, p.gone === null ? 1 : 0); for (const p of this.pieces) a.push(n(p.x), n(p.y)); return a.join(','); }
  }
  Object.assign(T, { Level, WIND, PUNCH, SLOT, POND, EDGE, RD, EARLY, GROUND, DOOR, smooth, clamp, lerp, out, hash: (s) => fnv1a(s) });
})(typeof window !== 'undefined' ? window : globalThis);
