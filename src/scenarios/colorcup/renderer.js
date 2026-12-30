/* 8 Colors, 1 Cup · Bild (R61). Zeichnet ein ganzes Bild aus dem Zustand; gespeichert werden nur feste Bildteile. Nach einem Sprung entsteht dasselbe. */
(function (global) {
  'use strict';
  const EBS = global.EBS, C = EBS.ColorCup, R0 = C.Art, { A, INK, COL, TONE, cnv, rad } = R0, { TAU, CX, SX, CUPS, COUNTER, NAMES, CAP, ROUNDS, T, TUBE, TX, PIPE, TANK, OFF } = C, { clamp, lerp, smooth, pop, mix, H, lin, ell, rr, shape, text } = A, sin = Math.sin, cos = Math.cos;
  const seg = (t, a, b) => clamp((t - a) / (b - a)), fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const PIP = { x: 268, y: 978, r: 42 }, CHONK = { x: 138, y: 934, r: 86 }, LIDCAT = { x: CX, y: 508, r: 146 };

  class Painter {
    constructor(sim, k = 1, view = {}) { this.sim = sim; this.k = k; this.view = view; this.S = Math.min(2.2, k * 1.4); this.c = {}; EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    once(key, f) { return this.c[key] || (this.c[key] = f()); }
    /** Festes Bildteil in voller Größe; in der Übersicht genau in Bildgröße, bei naher Kamera größer gerechnet. */
    fixed(g, key, f) { const s = this.flat ? this.k : this.S, c = this.once(key + (this.flat ? '1' : 'Z'), () => { const q = cnv(1920 * s, 1080 * s), h = q.getContext('2d'); h.scale(s, s); f(h, s); return q; }); if (this.flat && c.width === g.canvas.width) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, 0, 0, 1920, 1080); }
    /** Kleines Bildteil (x, y, w, h) einmal zeichnen und wiederverwenden. */
    sprite(g, key, x, y, w, h, f, ox = 0, oy = 0) { const s = this.S * 1.1, c = this.once(key, () => { const q = cnv(w * s, h * s), z = q.getContext('2d'); z.scale(s, s); z.translate(-x, -y); f(z); return q; }); g.drawImage(c, x + ox, y + oy, w, h); }

    // ---------------------------------------------------------------- Kamera: wenige langsame Fahrten, Anzeige bleibt fest
    camera() {
      const { sim } = this, k = sim.marks, t = sim.now, l = [[-99, 1, 960, 397, 1.36], [1.7, 3.0, 960, 540, 1]]; if (this.view.camera === false) return { x: 960, y: 540, z: 1 };
      if (k.leak) l.push([k.leak + 0.3, 1.9, 862, 790, 1.27]); if (k.plug) l.push([k.plug + 1.6, 3, 960, 540, 1]); if (k.lid) l.push([k.lid + 0.2, 2.6, 960, 612, 1.26]); if (k.count) l.push([k.count, 0.01, 960, 540, 1]);
      if (k.duel) { const [a, b] = sim.places, x = (TX[a] + TX[b]) / 2, z = clamp(1150 / (Math.abs(TX[a] - TX[b]) + 520), 1, 1.75), top = TUBE.bottom - (sim.final[b] * 58 / TUBE.w) * 1.02, y = clamp(top + 30, 540 / z, 1080 - 540 / z); l.push([k.duel, 3.6, clamp(x + 235 / z, 960 / z, 1920 - 960 / z), y, z]); } if (k.win) l.push([k.win + 0.5, 2.4, 960, 540, 1]);
      let x = 960, y = 540, z = 1; for (const [a, d, X, Y, Z] of l) { if (t < a) break; const q = Math.min(1, (t - a) / d), s = q * q * q * (q * (6 * q - 15) + 10); x += (X - x) * s; y += (Y - y) * s; z += (Z - z) * s; } return { x: clamp(x, 960 / z, 1920 - 960 / z), y: clamp(y, 540 / z, 1080 - 540 / z), z };
    }
    paint(g) {
      const { sim } = this, c = this.camera(); this.flat = c.z === 1 && c.x === 960 && c.y === 540; g.save(); if (!this.flat) { g.translate(960, 540); g.scale(c.z, c.z); g.translate(-c.x, -c.y); }
      const counting = sim.tw && ['count', 'win', 'outro', 'end'].includes(sim.phase); if (counting) this.countScene(g); else this.machine(g); g.restore(); if (counting) this.countHud(g); else this.hud(g); this.overlay(g);
    }
    soft(cellar) { return this.once('soft' + cellar, () => { const c = cnv(960, 540), h = c.getContext('2d'); h.scale(0.5, 0.5); R0.backdrop(h, 0.5, cellar); return c; }); }
    get rid() { return ROUNDS[this.sim.round][0]; }

    // ---------------------------------------------------------------- Maschine
    machine(g) {
      const { sim } = this, { w, now: t } = sim, cup = w.cup, u = t - sim.modAt;
      this.fixed(g, 'bg', (h) => { h.drawImage(this.soft(false), 0, 0, 1920, 1080); R0.panel(h); for (const p of R0.LOOP) R0.tube(h, p, 15, 'back'); });
      // Licht der Runde
      const tone = (id, a) => { if (a <= 0) return; g.globalAlpha = a; this.sprite(g, 'tone-' + id, 360, 300, 1200, 730, (z) => { z.fillStyle = rad(z, 960, 700, 40, 620, TONE[id] + '66', TONE[id] + '1c', TONE[id] + '00'); z.fillRect(360, 300, 1200, 730); }); g.globalAlpha = 1; }, sw = sim.phase === 'play' && sim.sub === 'swap' ? smooth(sim.u / 2.8) : 1; if (sw < 1) tone(ROUNDS[sim.round - 1][0], 1 - sw); tone(this.rid, sw);
      for (let c = 0; c < 8; c++) { g.save(); g.translate(sim.tankX[c], 0); R0.tankBack(g, c); g.restore(); }
      this.module(g, u); const dir = w.cup.dx < 0 ? -1 : 1, run = Math.abs(cup.dx) > 0.02 ? cup.x / 13 : 0; g.save(); g.translate(cup.x, CUPS.y); shape(g, 'rgba(8,3,24,0.4)', 0, ell(0, 360, 250, 12)); R0.cupLegs(g, run, dir); this.sprite(g, 'cupB', -345, -20, 690, 360, R0.cupBack); g.restore();
      this.marbles(g, w, w.n, (i) => w.st[i] === OFF, (i) => w.st[i] === PIPE && sim.pipePos(i));
      this.fixed(g, 'loopF', (h) => { for (const p of R0.LOOP) R0.tube(h, p, 15, 'front'); R0.clamps(h); });
      const order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => sim.tankX[a] - sim.tankX[b]); for (const c of order) { const x = sim.tankX[c]; this.sprite(g, 'tankF' + c, -80, -30, 160, 330, (z) => R0.tankFront(z, c), x, 0); R0.gateFlap(g, x, c, sim.sub !== 'swap' && sim.open[sim.slot[c]]); }
      this.cupFront(g); for (const c of order) this.keeper(g, c); this.lid(g); this.cat(g); this.fixed(g, 'counter', (h) => R0.counter(h)); this.pip(g); this.ticker(g);
    }
    marbles(g, w, n, skip, move) {
      const M = g.getTransform(), W = g.canvas.width, Hh = g.canvas.height, L = this.once('screen', () => new C.Blit(W, Hh)); L.scale(M.a, M.e, M.f); L.clear(); const { x, y, c } = w;
      for (let i = 0; i < n; i++) { if (skip && skip(i)) continue; const p = move ? move(i) : false; if (p) L.ball(p[0], p[1], c[i]); else if (p !== null) L.ball(x[i], y[i], c[i]); }
      const cv = L.put(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0);
      // weicher Schein: verkleinertes Bild hell darübergelegt
      const b = this.once('bloom', () => cnv(W / 12, Hh / 12)), h = b.getContext('2d'); h.clearRect(0, 0, b.width, b.height); h.imageSmoothingQuality = 'medium'; h.drawImage(cv, 0, 0, b.width, b.height); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2; g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, W, Hh); g.restore();
    }
    module(g, u) {
      const { sim } = this, swap = sim.phase === 'play' && sim.sub === 'swap', draw = (id, st, dy, a) => { g.save(); g.beginPath(); g.rect(C.POST[0], 292, C.POST[1] - C.POST[0], 740); g.clip(); g.translate(0, dy); R0.MODS[id](g, st, a, sim); g.restore(); };
      if (swap) { const s = sim.u, out = seg(s, 0, 0.8), inn = seg(s, 1.7, T.SLIDE[1]); if (out < 1 && sim.round) draw(ROUNDS[sim.round - 1][0], sim.oldState, -760 * out * out, 0); if (inn > 0) { const m = C.MODS[this.rid], st = sim.mod ? sim.modState : m.init ? this.once('st-' + this.rid, () => { const q = m.init({ next: () => 0.5 }); return q; }) : null, q = 1 - inn; draw(this.rid, st, sim.mod ? 0 : 760 * q * q * q - 26 * sin(Math.PI * inn), 0); } return; }
      if (sim.mod) draw(sim.mod, sim.modState, 0, Math.max(0, u)); else if (sim.phase === 'leak' || sim.phase === 'lid') { const out = seg(sim.now - sim.at, 0, 0.9); if (out < 1 && sim.phase === 'lid') draw('last', null, -760 * out * out, 0); }
    }
    /** Kapitän vor dem Trichter seines Tanks. */
    keeper(g, c) {
      const { sim } = this, { now: t } = sim, k = sim.slot[c], open = sim.sub === 'open' && sim.phase === 'play' && sim.open[k], place = sim.rank.indexOf(c), hid = sim.hidden, x = sim.tankX[c], moving = Math.abs(x - SX[k]) > 2, cheer = sim.phase === 'intro' ? Math.max(0, sin(t * 6 - k * 0.7)) : 0, win = !hid && sim.scored && sim.roundWins[sim.roundWins.length - 1] === c;
      const mood = sim.phase === 'leak' && t > (sim.marks.pop || 1e9) ? 'fear' : hid ? '' : win ? 'happy' : sim.phase === 'intro' ? 'happy' : place === 7 && sim.total > 300 ? 'sad' : place === 0 && sim.total > 300 ? 'happy' : ''; const hop = win ? 11 * Math.abs(sin(t * 7)) : 15 * cheer;
      R0.captain(g, c, x, 243 - hop - (open ? 3 : 0), 29, t, { mood, crown: !hid && place === 0 && sim.total > 300, mouth: open ? 0.5 : 0, look: moving ? [Math.sign(SX[k] - x), 0] : [clamp((sim.w.cup.x - x) / 300, -0.9, 0.9), 0.8], rot: moving ? 0.1 * Math.sign(SX[k] - x) : 0.05 * sin(t * 2 + c) });
    }
    cupFront(g) {
      const { sim } = this, { w, now: t, phase } = sim, k = sim.marks, x = w.cup.x, running = Math.abs(w.cup.dx) > 0.02, lk = phase === 'leak' ? t - k.leak : -1, ld = k.lid ? t - k.lid : -1, bob = running ? 5 * Math.abs(sin(x / 13)) : 0;
      let mood = '', mouth = 0.18, look = [0.25 * sin(t * 0.7), -0.75]; if (phase === 'intro') { mouth = 0.55 + 0.35 * Math.abs(sin(t * 3)); look = [0.4 * sin(t * 1.3), -1]; } else if (phase === 'play' && sim.sub === 'open' && sim.free > 6) mouth = 0.3 + 0.35 * Math.abs(sin(t * 5.2)); if (sim.rid === undefined && this.rid === 'run' && sim.sub === 'open') { mood = running ? 'panic' : ''; mouth = running ? 0.5 : 0.35; look = [running ? Math.sign(w.cup.dx) : 0.6 * sin(t * 3), running ? -0.2 : -0.9]; }
      if (this.catOnCup()) { mood = 'squeeze'; mouth = 0; } if (lk > 0.2) { mood = 'panic'; mouth = lk > T.POP ? 0.75 : 0.25; look = [-0.9, 0.9]; if (k.plug && t > k.plug + 0.6) { mood = 'full'; mouth = 0.2; look = [-0.6, 0.3]; } } if (sim.hidden && ld < 0) { look = [0.8 * sin(t * 1.4), -0.9]; } if (ld > 0) { mood = ld > T.LAND && ld < T.LAND + 0.9 ? 'squeeze' : 'full'; mouth = ld > T.LAND + 1 && ld < T.LAND + 1.7 ? 0.9 : 0.1; look = [0, -0.3]; }
      const sq = ld > T.LAND && ld < T.LAND + 0.5 ? 0.05 * sin((ld - T.LAND) / 0.5 * Math.PI) : 0, sh = lk > 0 && lk < T.POP ? 3 * sin(t * 40) * seg(lk, 0.2, T.POP) : 0; g.save(); g.translate(x + sh, CUPS.y + 322); g.scale(1 + sq, 1 - sq); g.translate(0, -322); this.sprite(g, 'cupF', -345, -24, 690, 370, R0.cupFront);
      // Pflaster links
      const bx = -304, by = 268, pop1 = k.pop ? t - k.pop : -1, fixed = k.plug && t >= k.plug; if (pop1 < 0) R0.bandage(g, bx, by, 1.04 + (lk > 0 ? 0.12 * sin(t * 30) : 0), 0.86); else { if (!fixed || t - k.plug < 0.2) { g.strokeStyle = '#1a0b30'; g.lineWidth = 9; g.beginPath(); g.moveTo(-326, 232); g.lineTo(-311, 246); g.moveTo(-296, 290); g.lineTo(-280, 304); g.stroke(); } if (pop1 < 1.4) { g.save(); g.globalAlpha = 1 - seg(pop1, 0.9, 1.4); R0.bandage(g, bx - 210 * pop1, by - 190 * pop1 + 330 * pop1 * pop1, 1.04 + pop1 * 9, 0.86); g.restore(); } if (fixed) { const q = pop(t - k.plug, 0.3); R0.bandage(g, bx, by, 0.62, 1.05 * q); R0.bandage(g, bx, by, 1.46, 1.05 * q); } }
      g.translate(0, -bob); g.save(); g.scale(0.92, 0.92); g.translate(0, 12); R0.cupFace(g, t, { mood, mouth, look }); g.restore(); g.restore();
      if (ld > T.LAND + 1 && ld < T.LAND + 2.2) text(g, 'BUUURP', x + 330, CUPS.y + 60, 54, { rot: -0.14, sc: pop(ld - T.LAND - 1), a: (T.LAND + 2.2 - ld) * 4, col: '#ffe27a' });
    }
    catOnCup() { const { sim } = this; return this.rid === 'chonk' && sim.phase === 'play' && (sim.sub !== 'swap' || sim.u > 2.35); }
    lid(g) { const { sim } = this; if (sim.phase !== 'lid') return; const s = sim.now - sim.at; if (s < 1.35) return; const x = sim.lidX - 212, y = 650; shape(g, lin(g, 0, y - 10, 0, y + 8, '#ffe9a6', '#ffc23a', '#d98a1e'), 4, rr(x - 212, y - 9, 424, 17, 8), INK); shape(g, '#ffd76a', 4, rr(x - 26, y - 24, 52, 16, 8), INK); }
    // ---------------------------------------------------------------- CHONK und PIP
    cat(g) {
      const { sim } = this, { now: t, phase } = sim, B = C.CAT, u = sim.u; let x = CHONK.x, y = CHONK.y, r = CHONK.r, o = { mood: 'sleep' }, cushion = true; const fly = (q, a, b) => { const e = q; x = lerp(a.x, b.x, e); r = lerp(a.r, b.r, e); y = lerp(a.y, b.y, e) - 4 * 210 * e * (1 - e); };
      const next = ROUNDS[sim.round][0], prev = sim.round ? ROUNDS[sim.round - 1][0] : ''; o.look = [0.3, 0];
      if (phase === 'play' && sim.sub === 'swap' && next === 'chonk') { const q = seg(u, 1.0, 2.35); if (u > 0.2) o = { mood: 'awake', look: [0.9, -0.5], mouth: 'o', rot: 0.16 * sin(q * Math.PI) }; fly(q, CHONK, B); } else if (phase === 'play' && next === 'chonk') { const w = sim.modState ? sim.modState.wig : 0, s = seg(u, 0, 0.4); x = sim.modState ? sim.modState.x : B.x; y = B.y; r = B.r; o = { mood: 'awake', look: [0.7 * sin(t * 0.9), -0.4 + 0.3 * sin(t * 0.6)], mouth: Math.abs(w) > 0.05 ? 'o' : 'smile', rot: 0.12 * w, quiet: true }; if (sim.sub === 'open' && s < 1) y += 9 * sin(s * Math.PI); }
      else if (phase === 'play' && sim.sub === 'swap' && prev === 'chonk') { const q = seg(u, 0.35, 1.55); fly(q, B, CHONK); o = { mood: q < 1 ? 'awake' : 'sleep', look: [-0.9, 0.2], mouth: 'o', rot: -0.16 * sin(q * Math.PI) }; }
      else if (phase === 'lid') { const s = t - sim.at, q = seg(s, T.JUMP, T.LAND); fly(q, CHONK, LIDCAT); const im = s > T.LAND ? Math.exp(-(s - T.LAND) * 5) * cos((s - T.LAND) * 18) : 0; o = { mood: s > 1.2 ? 'awake' : 'sleep', look: q < 1 ? [0.9, -0.5] : [0, 0.3], mouth: q > 0 && q < 1 ? 'o' : 'smile', rot: 0.14 * sin(q * Math.PI), quiet: true }; y += 14 * im; }
      else if (phase === 'intro') o = { mood: 'sleep' };
      shape(g, '#5b33c9', 4, ell(CHONK.x, 1012, 104, 17), INK); shape(g, '#7d55ea', 0, ell(CHONK.x, 1007, 92, 10)); A.chonk(g, x, y, r, t, { ...o, noShadow: true }); if (phase === 'lid' && t - sim.at > T.LAND && t - sim.at < T.LAND + 0.5) { const a = (t - sim.at - T.LAND) / 0.5; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) shape(g, `rgba(255,255,255,${0.7 * (1 - a)})`, 0, ell(CX + s * (190 + 130 * a + i * 22), 655 - i * 9 * a, 16 - 9 * a, 13 - 8 * a)); }
    }
    pip(g) {
      const { sim } = this, { now: t, phase, marks: k } = sim; let { x, y, r } = PIP, look = [0.9, -0.6], mouth = 'smile', mood = '', wag = 0.4, board = true, dirRun = 0; const lk = phase === 'leak' ? t - k.leak : -1, back = k.leakEnd ? t - k.leakEnd : 99, X = 586;
      if (lk > T.POP + 0.3) { board = false; const go = smooth(seg(lk, T.PIP - 1.6, T.PIP + 0.6)); x = lerp(PIP.x, X, go); dirRun = go > 0 && go < 1 ? 1 : 0; look = [0.9, go < 1 ? -0.2 : -0.5]; mouth = lk < T.PIP - 1.2 ? 'o' : lk < T.PLUG ? 'line' : 'open'; mood = lk > T.PLUG ? 'win' : ''; if (lk > T.PLUG + 0.4) y -= 12 * Math.abs(sin(t * 7)); } else if (back < 1.8) { x = lerp(X, PIP.x, smooth(back / 1.7)); board = back > 1.7; dirRun = 1; look = [-0.8, 0]; }
      if (dirRun) y -= 8 * Math.abs(sin(t * 13)); if (phase === 'intro') { look = [0.4, -0.9]; const q = seg(t, T.INTRO - 1.2, T.INTRO - 0.2); if (q > 0) { mouth = 'open'; y -= 16 * sin(q * Math.PI); } } if (this.catOnCup()) mouth = 'o';
      A.pip(g, x, y, r, t, { board, look, mouth, mood, wag }); if (lk > T.PIP - 1.6 && lk < T.PLUG) { const q = seg(lk, T.PLUG - 0.5, T.PLUG); R0.bandage(g, x + lerp(40, sim.w.cup.x - 304 - x, q), y + lerp(6, CUPS.y + 266 - y, q), lerp(0.2, 1.2, q), 0.8); }
      if (lk > T.PIP - 2.4 && lk < T.PIP - 1.0) A.bubble(g, 'I GOT THIS!', 330, 830, x, y - 40, lk - T.PIP + 2.4, 34);
    }
    ticker(g) {
      const { sim } = this, q = sim.ticker && sim.ticker.text ? sim.ticker : { text: 'MOST MARBLES IN THE CUP WINS', t: C.T.INTRO, c: -1 }; if (sim.phase === 'intro') return; const a = sim.now - q.t, y = COUNTER + 31; g.save(); g.beginPath(); g.roundRect(562, COUNTER + 9, 796, 42, 13); g.clip(); text(g, q.text, 960 + (1 - smooth(seg(a, 0, 0.35))) * 520, y - 1, 29, { lw: 0, col: q.c >= 0 ? mix(COL[q.c], '#ffffff', 0.25) : '#ffe27a', max: 740, sp: 1 }); g.restore();
    }

    // ---------------------------------------------------------------- Anzeige
    hud(g) {
      const { sim } = this, { now: t } = sim, s = smooth(seg(t, 2.6, 3.6)); if (this.view.hud === false || s <= 0) return; g.save(); g.translate(-330 * (1 - s), 0); this.left(g); g.restore(); g.save(); g.translate(330 * (1 - s), 0); this.board(g); g.restore();
    }
    left(g) {
      const { sim } = this, { now: t } = sim, r = sim.round, m = C.MODS[this.rid], leak = sim.phase === 'leak', lid = sim.phase === 'lid', tone = leak ? '#ff5470' : TONE[this.rid];
      R0.card(g, 14, 16, 292, 176, { rim: tone + 'aa' }); shape(g, tone, 3.5, rr(34, 32, 252, 44, 22), INK); text(g, leak ? 'OH NO!' : lid ? 'TIME IS UP' : `ROUND ${r + 1} OF 8`, 160, 53, 28, { lw: 0, col: INK, max: 230 }); text(g, leak ? 'A LEAK!' : lid ? 'CUP IS FULL' : m.name, 160, 114, 42, { max: 262, lw: 8 }); text(g, leak ? 'Quick, plug it!' : lid ? 'Lid on!' : m.rule, 160, 161, 25, { max: 262, lw: 5, col: '#d9ccff' });
      // Rundenliste: Kommendes bleibt geheim
      R0.card(g, 14, 208, 292, 380); const swap = sim.sub === 'swap' && sim.phase === 'play'; for (let k = 0; k < 8; k++) { const y = 238 + k * 45.5, done = k < sim.roundWins.length && (k < r || sim.phase === 'lid' || leak || sim.scored), now = k === r && !done, seen = k <= r; if (now) { shape(g, tone + '44', 0, rr(24, y - 20, 272, 40, 12)); } text(g, String(k + 1), 46, y, 25, { lw: 0, col: seen ? '#ffffff' : 'rgba(200,185,255,0.45)' }); text(g, seen ? C.MODS[ROUNDS[k][0]].name : '? ? ?', 68, y, 23, { align: 'left', lw: 0, col: now ? '#ffffff' : seen ? 'rgba(225,215,255,0.8)' : 'rgba(200,185,255,0.4)', max: 176 }); if (done && k < 7) this.face(g, sim.roundWins[k], 272, y, 16); }
      if (swap || sim.phase === 'play') { /* Platz für Figuren */ }
    }
    /** Kleiner Kapitän für die Anzeige (einmal gezeichnet). */
    face(g, c, x, y, r, mood = '') { const key = `face-${c}-${mood}`, q = r / 30; const s = this.k * 1.6, cv = this.once(key, () => { const v = cnv(110 * s, 130 * s), h = v.getContext('2d'); h.scale(s, s); h.translate(55, 80); R0.captain(h, c, 0, 0, 30, 0.2, { mood, look: [0, 0] }); return v; }); g.drawImage(cv, x - 55 * q, y - 80 * q, 110 * q, 130 * q); }
    board(g) {
      const { sim } = this, { now: t, total, hidden } = sim, X = 1614, W = 292; R0.card(g, X, 16, W, 118); text(g, 'IN THE CUP', X + 22, 42, 25, { align: 'left', lw: 0, col: '#d9ccff' }); text(g, fmt(Math.min(total, CAP)), X + 22, 80, 46, { align: 'left', lw: 7 }); text(g, `/ ${fmt(CAP)}`, X + W - 20, 82, 28, { align: 'right', lw: 0, col: '#d9ccff' }); shape(g, '#0c0620', 3, rr(X + 20, 106, W - 40, 14, 7), INK); const q = clamp(total / CAP); if (q > 0.02) shape(g, lin(g, X + 20, 0, X + W - 20, 0, '#7c8cff', '#ff7ccb', '#ffd426'), 0, rr(X + 20, 106, (W - 40) * q, 14, 7));
      const s = sim.score, lead = sim.rank[0], order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => sim.row[b] - sim.row[a]), hi = Math.max(60, s[lead]);
      for (const c of order) {
        const y = 150 + sim.row[c] * 108, first = c === lead && !hidden && total >= 110, a = t - sim.gain8[c], bump = !hidden && a < 0.25 ? 1 - a / 0.25 : 0; shape(g, first ? '#3a2470' : '#1b1040', first ? 5 : 4, rr(X, y, W, 98, 18), first ? '#ffd426' : INK); shape(g, COL[c] + (first ? '55' : '33'), 0, rr(X + 5, y + 5, W - 10, 88, 14)); this.face(g, c, X + 48, y + 52, 33, first ? 'happy' : ''); if (first) R0.crown(g, X + 48, y + 14, 0.95);
        text(g, NAMES[c], X + 94, y + 31, 25, { align: 'left', lw: 5, col: mix(COL[c], '#ffffff', 0.45), max: 88 }); text(g, hidden ? '?' : String(s[c]), X + W - 18, y + 39, hidden ? 54 : 46, { align: 'right', lw: 7, sc: 1 + 0.12 * bump }); shape(g, '#0c0620', 0, rr(X + 94, y + 70, W - 112, 13, 6)); if (!hidden && s[c] > 4) shape(g, COL[c], 0, rr(X + 94, y + 70, (W - 112) * clamp(s[c] / hi), 13, 6));
        if (sim.scored && !hidden && sim.phase === 'play' && sim.gain[c] > 0) { const z = pop(t - (sim.marks.result || 0) - 0.1 * sim.rank.indexOf(c), 0.3); if (z > 0) text(g, '+' + sim.gain[c], X - 34, y + 50, 34, { sc: z, col: mix(COL[c], '#ffffff', 0.35), lw: 8 }); }
      }
    }

    // ---------------------------------------------------------------- Große Schriften
    overlay(g) {
      const { sim } = this, { now: t, phase, marks: k } = sim, say = (s, x, y, size, a, len, o = {}) => { if (a < 0 || a > len) return; text(g, s, x, y, size, { sc: pop(a, 0.3), a: clamp((len - a) * 4), lw: size * 0.24, ...o }); };
      if (phase === 'intro') { say('8 COLORS', 960, 560, 170, t + 0.4, 2.45); say('1 CUP', 960, 740, 170, t - 0.75, 1.35, { col: '#ffe27a' }); say('PICK YOUR COLOR!', 960, 470, 128, t - 2.1, 3, { col: '#ffe27a', max: 1160 }); say('Most marbles in the cup wins', 960, 590, 66, t - 2.7, 2.4, { max: 1100 }); return; }
      if (phase === 'play' && sim.sub === 'swap') { const u = sim.u; say(`ROUND ${sim.round + 1}`, 960, 420, 74, u - 0.75, 2.9, { col: '#ffe27a' }); say(C.MODS[this.rid].name, 960, 520, 112, u - 0.95, 2.7, { max: 1100 }); }
      if (phase === 'play' && sim.sub === 'open') { const u = sim.u; if (sim.round === 0) say('GO!', 960, 520, 190, u, 0.9, { col: '#7dff9a' }); if (this.rid === 'last') { say('NO MORE SCORES!', 960, 470, 104, t - (k.hidden || 1e9), 2.2, { max: 1100, col: '#ffe27a' }); } }
      if (phase === 'leak') { const s = t - k.leak; say('OH NO...', 960, 250, 96, s - 0.5, 1.7); say('IT\'S LEAKING!', 960, 250, 124, s - T.POP, 2.6, { col: '#ff7d8f', max: 1200 }); if (k.plug) { say(`${sim.leak0 - sim.total} MARBLES GONE`, 960, 250, 104, t - k.plug - 1, 2.6, { col: '#ffe27a', max: 1200 }); } }
      if (phase === 'lid') { const s = t - k.lid; say('FULL!', 960, 330, 170, s - 0.35, 2.4, { col: '#ffe27a' }); say('BUT WHO HAS THE MOST?', 960, 250, 92, s - T.LAND - 1.6, 4, { max: 1200 }); }
    }

    // ---------------------------------------------------------------- Auszählung
    countScene(g) {
      const { sim } = this, { now: t, tw } = sim, s = t - sim.marks.count, up = 1 - smooth(seg(s, 0, 1.1)), won = sim.marks.win !== undefined, W = sim.places[0], f = sim.final; this.fixed(g, 'cellar', (h) => { h.drawImage(this.soft(true), 0, 0, 1920, 1080); });
      g.save(); g.translate(0, 900 * up); g.fillStyle = rad(g, 795, 620, 60, 760, 'rgba(124,107,255,0.42)', 'rgba(124,107,255,0.12)', 'rgba(124,107,255,0)'); g.fillRect(0, 0, 1920, 1080);
      for (let c = 0; c < 8; c++) { const x = TX[c], win = won && c === W; if (win) { g.fillStyle = rad(g, x, 560, 20, 260, COL[c] + 'aa', COL[c] + '00'); g.fillRect(x - 260, 100, 520, 900); } shape(g, INK, 0, rr(x - 31, -40, 62, 1002, 16)); shape(g, mix(COL[c], '#ffffff', 0.32), 0, rr(x - 27, -40, 54, 998, 14)); shape(g, mix(COL[c], '#120a2c', 0.86), 0, rr(x - 21, -40, 42, 992, 9)); g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; for (let q = 100; q <= 400; q += 100) { const y = TUBE.bottom - q * 58.5 / TUBE.w; g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.stroke(); } }
      this.marbles(g, tw, sim.tn); this.fixed; for (let c = 0; c < 8; c++) { const x = TX[c]; g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.roundRect(x - 15, 60, 6, 860, 3); g.fill(); }
      g.fillStyle = lin(g, 0, 962, 0, 1080, '#c97a4a', '#8c4632', '#5e2a2e'); g.fillRect(-20, 966, 1960, 130); g.fillStyle = INK; g.fillRect(-20, 960, 1960, 6); g.fillStyle = 'rgba(255,230,190,0.55)'; g.fillRect(-20, 966, 1960, 4);
      for (let c = 0; c < 8; c++) { const x = TX[c], place = sim.places.indexOf(c), out = sim.done[c] >= 0 && place > 0, win = won && c === W, two = sim.marks.duel && place < 2 && !won, n = sim.arrived[c], hop = win ? 26 * Math.abs(sin(t * 6)) : 0; R0.captain(g, c, x, 1004 - hop, win ? 40 : 34, t, { mood: win ? 'happy' : out ? 'sad' : two ? 'fear' : '', crown: win, mouth: win ? 0.8 : 0, look: [0, -0.9] });
        const y = clamp(TUBE.bottom - n * 58.5 / TUBE.w - 74, 110, 900); if (n > 0) { const z = out ? pop(t - sim.done[c], 0.3) : 1; text(g, String(n), x, y, out ? 44 : 50, { lw: 11, col: out ? 'rgba(235,228,255,0.95)' : '#ffffff' }); if (out) { text(g, ['', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][place], x, y - 50, 40, { sc: z, lw: 10, col: place < 3 ? '#ffe27a' : mix(COL[c], '#ffffff', 0.4) }); } else if (win) { text(g, '1ST', x, y - 58, 56, { sc: pop(t - sim.done[c], 0.3), lw: 13, col: '#ffe27a' }); } } }
      g.restore();
    }
    countHud(g) {
      const { sim } = this, { now: t } = sim, k = sim.marks, s = t - k.count, W = sim.places[0], say = (q, x, y, size, a, len, o = {}) => { if (a < 0 || a > len) return; text(g, q, x, y, size, { sc: pop(a, 0.3), a: clamp((len - a) * 4), lw: size * 0.24, ...o }); };
      if (sim.phase === 'count') { say('THE COUNT', 795, 420, 150, s - 0.9, 2.3, { col: '#ffe27a' }); say('Last tube growing wins', 795, 560, 62, s - 1.4, 1.9);
        // rechts: wer noch wächst
        const a = smooth(seg(s, 3.4, 4.4)) * (1 - smooth(seg(t, (k.duel || 1e9), (k.duel || 1e9) + 1))); if (a > 0) { g.save(); g.translate(520 * (1 - a), 0); R0.card(g, 1432, 60, 460, 640, { rim: 'rgba(170,150,255,0.5)' }); const live = sim.done.filter((d) => d < 0).length; text(g, 'STILL GROWING', 1662, 110, 40, { lw: 0, col: '#d9ccff' }); text(g, String(live), 1662, 210, 150, { lw: 22, col: '#ffe27a' }); for (let c = 0; c < 8; c++) { const x = 1510 + (c % 4) * 101, y = 400 + Math.floor(c / 4) * 150, out = sim.done[c] >= 0; g.save(); g.globalAlpha = out ? 0.3 : 1; R0.captain(g, c, x, y - (out ? 0 : 7 * Math.abs(sin(t * 5 + c))), 40, t, { mood: out ? 'sad' : '', look: [-0.9, 0.2] }); g.restore(); if (out) { g.strokeStyle = '#ff5470'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, y - 26); g.lineTo(x + 26, y + 26); g.moveTo(x + 26, y - 26); g.lineTo(x - 26, y + 26); g.stroke(); } } g.restore(); }
        // Duell der letzten zwei: beide groß, Zahlen laufen mit
        const d = k.duel ? smooth(seg(t, k.duel + 0.6, k.duel + 1.5)) : 0; if (d > 0) { g.save(); g.translate(520 * (1 - d), 0); R0.card(g, 1432, 60, 460, 880, { rim: 'rgba(255,226,122,0.6)' }); const [p, q] = sim.places.slice(0, 2).sort((x, y) => x - y); [[p, 250], [q, 700]].forEach(([c, y]) => { g.fillStyle = rad(g, 1570, y, 30, 170, COL[c] + '77', COL[c] + '00'); g.fillRect(1440, y - 170, 300, 340); R0.captain(g, c, 1562, y + 10 + 4 * sin(t * 9 + c), 86, t, { mood: 'fear', look: [-0.6, -0.5] }); text(g, NAMES[c], 1770, y - 48, 50, { col: mix(COL[c], '#ffffff', 0.4), max: 200 }); text(g, String(sim.arrived[c]), 1770, y + 32, 96, { lw: 18 }); }); text(g, 'VS', 1662, 480, 92, { col: '#ffe27a' }); g.restore(); } return; }
      const w = t - k.win, out = k.outro ? t - k.outro : -1; if (out < 0) { this.confetti(g, w); this.champ(g, W, 1630, 510 - 24 * Math.abs(sin(t * 5)), 132 * pop(w - 0.3, 0.45), t); say(NAMES[W], 1630, 735, 150, w - 0.5, 9.5, { col: mix(COL[W], '#ffffff', 0.3), max: 480 }); say('WINS!', 1630, 850, 130, w - 0.8, 9, { col: '#ffe27a' }); if (sim.final[W] - sim.final[sim.places[1]] < 25) say(`BY ${sim.final[W] - sim.final[sim.places[1]]} MARBLE${sim.final[W] - sim.final[sim.places[1]] > 1 ? 'S' : ''}`, 1630, 120, 84, w - 1.6, 8, { max: 480 }); return; }
      const d = smooth(seg(out, 0.2, 1.4)); g.fillStyle = `rgba(16,8,38,${0.86 * d})`; g.fillRect(0, 0, 1920, 1080); this.confetti(g, w); const a = smooth(seg(out, 1.2, 2)); text(g, 'DID YOU PICK THE WINNER?', 960, 96, 88, { sc: pop(out - 1.4, 0.35), col: '#ffe27a', max: 1500 }); this.champ(g, W, 960, 560 - 22 * Math.abs(sin(t * 4)), 150 * a, t); text(g, NAMES[W], 960, 782, 104, { sc: pop(out - 1.7, 0.3), col: mix(COL[W], '#ffffff', 0.3), max: 420 }); text(g, 'Tell us your color!', 960, 880, 50, { sc: pop(out - 2.3, 0.3), max: 460 });
      for (const x of [84, 1184]) { g.save(); g.globalAlpha = a; shape(g, 'rgba(255,255,255,0.07)', 4, rr(x, 330, 652, 367, 22), 'rgba(255,255,255,0.45)'); g.restore(); text(g, x < 900 ? 'WATCH NEXT' : 'ONE MORE', x + 326, 272, 56, { sc: pop(out - 2 - (x > 900 ? 0.2 : 0), 0.3) }); }
    }
    champ(g, c, x, y, r, t) { if (r < 2) return; g.fillStyle = rad(g, x, y, r * 0.5, r * 2.3, COL[c] + '88', COL[c] + '00'); g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8); R0.captain(g, c, x, y, r, t, { mood: 'happy', crown: true, mouth: 0.8, look: [-0.2, 0.1], rot: 0.08 * sin(t * 3) }); }
    confetti(g, a) { if (a < 0.2) return; for (let i = 0; i < 150; i++) { const d = 0.2 + H(i, 3) * 2.4 + Math.floor(H(i, 9) * 3) * 3.1, s = a - d; if (s < 0 || s > 7) continue; const x = 1920 * H(i, 1) + 60 * sin(s * 2 + i), y = -40 + s * (150 + 130 * H(i, 2)), c = Math.cos(s * 7 + i); if (y > 1100) continue; g.save(); g.translate(x, y); g.rotate(s * 2 + i); g.scale(1, c); g.fillStyle = COL[i % 8]; g.fillRect(-10, -6, 20, 12); g.restore(); } }
    dispose() { for (const q of Object.values(this.c)) { if (q instanceof C.Blit) q.free && q.free(); else if (q && q.getContext) q.width = q.height = 1; } this.c = {}; }
  }
  C.Painter = Painter;
  C.makeRenderer = (ctx) => { class ColorCupRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1920, c.world.h / 1080), c.view); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = INK; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new ColorCupRenderer(ctx); };
})(typeof window !== 'undefined' ? window : globalThis);
