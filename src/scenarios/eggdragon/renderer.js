/* Egg Into a Dragon · Bild (R59). Zeichnet ein ganzes Bild aus dem Zustand.
 * Zwischengespeichert wird nur, was allein aus dem Zustand folgt: feste Bildteile, das Bett der schlafenden Murmeln
 * (in der Reihenfolge des Einschlafens) und die Körperteile des fertigen Drachen. Nach einem Sprung entsteht dasselbe. */
(function (global) {
  'use strict';
  const EBS = global.EBS, E = EBS.EggDragon, R0 = E.Art, { A, INK, cnv, rad } = R0, { TAU, DR, DRUM, HEART, PLUG, T, PARTS, FLOOR } = E, { clamp, lerp, smooth, pop } = A, sin = Math.sin, cos = Math.cos;
  const BX = 1150, BY = 190, BW = 730, BH = 740;                    // Ausschnitt des Drachen
  const CHX = 1196, PIPX = 664, LADDER = 622, LEVER = 908, SEAT = { x: CHX, y: 1016 };
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  class Painter {
    constructor(sim, k = 1, view = {}) {
      this.sim = sim; this.k = k; this.view = view; this.S = Math.min(2, k * 1.5); this.c = {}; this.bedN = 0; EBS.KnockoutTugwarArt.install(EBS.KnockoutArt);
      const h = E.homes(); this.home = h && h.n === sim.m.n ? h : null; this.col = R0.colours(this.home, sim.m.n);
    }
    once(key, f) { return this.c[key] || (this.c[key] = f()); }
    layer(key, s, f) { return this.once(key, () => { const c = cnv(1920 * s, 1080 * s), g = c.getContext('2d'); g.scale(s, s); f(g, s); return c; }); }
    /** Ganzes Bild auflegen; passt die Größe genau, wird Punkt für Punkt kopiert. */
    full(g, c) { if (this.flat && g === this.main && c.width === g.canvas.width && c.height === g.canvas.height) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, 0, 0, 1920, 1080); }
    /** Festes Teilbild passend zur Kamera: in der Übersicht genau in Bildgröße (schnell und scharf), sonst größer gerechnet. */
    fixed(g, key, f) { const s = this.flat ? this.k : this.S; this.full(g, this.layer(key + (this.flat ? '-1' : ''), s, f)); }
    blit(key, w, h) { return this.once(key, () => new E.Blit(Math.round(w), Math.round(h))); }

    // ---------------------------------------------------------------- Hintergrund: Abend, Nacht, Morgen
    sky(g) {
      const { sim, k } = this, m = sim.marks, sky = (i) => this.layer('sky' + i, k, (h, s) => R0.backdrop(h, s, i)); let a = 0, b = 0, q = 0;
      if (sim.phase === 'tease') a = b = 2; else { const night = seg(sim.t, m.run + 95, m.run + 135), dawn = m.empty ? seg(sim.t, m.empty + 40, m.empty + 85) : 0; if (dawn > 0) { a = 1; b = 2; q = dawn; } else { b = 1; q = night; } }
      this.full(g, q >= 1 ? sky(b) : sky(a)); if (q > 0 && q < 1) { g.globalAlpha = q; this.full(g, sky(b)); g.globalAlpha = 1; }
    }
    // ---------------------------------------------------------------- Drache im Glas
    bed() {   // schlafende Murmeln: wächst mit, entsteht nach einem Rücksprung neu
      const { m } = this.sim, s = this.S, b = this.blit('bed', BW * s, BH * s); b.scale(s, -BX * s, -BY * s); if (m.bed.length < this.bedN) { b.clear(); this.bedN = 0; } for (; this.bedN < m.bed.length; this.bedN++) { const i = m.bed[this.bedN]; b.ball(m.bx[i], m.by[i], this.col[i]); } return b;
    }
    inkSheet(key, col, alpha) { return this.once(key, () => { const s = this.S, c = cnv(BW * s, BH * s), g = c.getContext('2d'); g.scale(s, s); g.translate(-BX, -BY); R0.toDragon(g); for (const p of PARTS) { g.save(); g.globalCompositeOperation = 'destination-out'; R0.path(g, p); g.fill(); g.restore(); R0.ink(g, p, col, 0); } return c; }); }
    glassDragon(g) {
      const { m, t } = this.sim, s = this.S, w = this.blit('work', BW * s, BH * s); w.u.set(this.bed().u); w.scale(s, -BX * s, -BY * s); for (let i = 0; i < m.awake; i++) if (m.st[i] & E.HOME && !(m.st[i] & E.SLEEP)) w.ball(m.x[i], m.y[i], this.col[m.id[i]]);
      const c = w.put(), h = w.g; h.globalCompositeOperation = 'source-atop'; h.globalAlpha = 0.85; h.drawImage(this.inkSheet('inkD', INK), 0, 0); h.globalAlpha = 1; h.globalCompositeOperation = 'source-over'; g.drawImage(c, BX, BY, BW, BH); this.glow(g, (put) => { for (const i of m.bed) put(m.bx[i], m.by[i], this.col[i]); for (let i = 0; i < m.awake; i++) if (m.st[i] & E.HOME && !(m.st[i] & E.SLEEP)) put(m.x[i], m.y[i], this.col[m.id[i]]); });
    }
    /** Weicher Schein: Farben der Murmeln auf einem groben Raster sammeln, weichzeichnen und hell darüberlegen. */
    glow(g, each) {
      const W = 37, H = 37, q = 20, f = new Float32Array(W * H * 3), R = this.rgb || (this.rgb = R0.COL.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))), c = this.once('glow', () => cnv(W, H)), h = c.getContext('2d'), d = this.once('glowD', () => new ImageData(W, H));
      each((x, y, k) => { if (x < BX || y < BY || x >= BX + BW || y >= BY + BH) return; const o = (Math.min(H - 1, Math.max(0, ((y - BY) / q) | 0)) * W + Math.min(W - 1, Math.max(0, ((x - BX) / q) | 0))) * 3, v = R[k]; f[o] += v[0]; f[o + 1] += v[1]; f[o + 2] += v[2]; });
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let m = 0; m < 3; m++) { let a = 0; for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const J = j + b, I = i + e; if (J >= 0 && I >= 0 && J < H && I < W) a += f[(J * W + I) * 3 + m] * (2 - Math.abs(b)) * (2 - Math.abs(e)); } d.data[(j * W + i) * 4 + m] = Math.min(255, a / 16 / 26); d.data[(j * W + i) * 4 + 3] = 255; }
      h.putImageData(d, 0, 0); g.save(); g.beginPath(); g.rect(BX, BY, BW, BH); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.24; g.drawImage(c, BX, BY, W * q, H * q); g.restore();
    }

    // ---------------------------------------------------------------- Wacher Drache aus Körperteilen
    partSheets(src) {
      return this.once('parts-' + src, () => {
        const s = this.S, { m } = this.sim, h = this.home, pos = src === 'home' ? h : { x: m.bx, y: m.by }, n = m.n, by = PARTS.map(() => []); if (src !== 'home') { const q = new Float64Array(n), w = new Float64Array(n); for (let i = 0; i < n; i++) { q[m.id[i]] = m.x[i]; w[m.id[i]] = m.y[i]; } pos.x = q; pos.y = w; }
        if (pos) for (let i = 0; i < n; i++) { const p = E.partAt(pos.x[i], pos.y[i]); if (p) by[p - 1].push(i); }
        return PARTS.map((p, i) => [0, 1].map((what) => { const c = cnv(BW * s, BH * s), g = c.getContext('2d'); g.scale(s, s); g.translate(-BX, -BY); g.save(); R0.toDragon(g); g.lineJoin = 'round'; if (!what) { R0.path(g, p); g.lineWidth = 19; g.strokeStyle = INK; g.stroke(); g.restore(); return c; } R0.part(g, p); R0.path(g, p); g.fillStyle = 'rgba(20,8,50,0.14)'; g.fill(); g.restore(); { const b = this.blit('sheet', BW * s, BH * s); b.clear(); b.scale(s, -BX * s, -BY * s); for (const j of by[i]) b.ball(pos.x[j], pos.y[j], this.col[j]); g.drawImage(b.put(), BX, BY, BW, BH); } g.save(); R0.toDragon(g); { const q = cnv(BW * s, BH * s), h = q.getContext('2d'); h.scale(s, s); h.translate(-BX, -BY); R0.toDragon(h); R0.part(h, p); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.24; g.drawImage(q, 0, 0); g.restore(); q.width = q.height = 1; } R0.ink(g, p, INK, 1); g.restore(); return c; }));
      });
    }
    /** Drache nach dem Aufwachen. w: { eyes, glass, roar, fire } Zeitpunkte, s jetzt. */
    awake(g, src, s, w) {
      const parts = this.partSheets(src), free = smooth(seg(s, w.glass, w.glass + 0.5)), ro = smooth(seg(s, w.roar, w.roar + 0.45)) * (1 - smooth(seg(s, w.fire + 0.9, w.fire + 1.5))), jump = s > w.glass && s < w.glass + 0.7 ? sin((s - w.glass) / 0.7 * Math.PI) : 0, party = seg(s, w.fire + 1.6, w.fire + 2.2);
      const flap = free * (0.1 + 0.13 * sin(s * 3.1) + 0.1 * jump) + ro * 0.16, tilt = free * (0.05 * sin(s * 1.9)) * (1 - ro) - ro * 0.02, hs = 1 + 0.05 * ro + 0.012 * sin(s * 2.4), hop = -26 * jump - party * 9 * Math.abs(sin(s * 3.1));
      const pose = ([n, d]) => (n === 'wing' ? [d * 100, 530, -d * flap, 1] : n === 'head' || n === 'crest' || n === 'horn' || n === 'frill' ? [0, 370, tilt, hs] : n === 'tail' ? [80, 780, free * 0.05 * sin(s * 2.7), 1] : [0, 830, 0, 1]);
      g.save(); g.translate(0, hop); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, DR.x, 560, 30, 480, `rgba(255,220,150,${0.5 * free})`, `rgba(255,140,160,${0.18 * free})`, 'rgba(255,120,160,0)'); g.fillRect(1000, 60, 920, 1000); g.restore();
      const at = (p, f) => { const q = pose(p), X = DR.x + q[0] * DR.s, Y = DR.y + q[1] * DR.s; g.save(); g.translate(X, Y); g.rotate(q[2]); g.scale(q[3], q[3]); g.translate(-X, -Y); f(); g.restore(); };
      PARTS.forEach((p, i) => at(p, () => g.drawImage(parts[i][0], BX, BY, BW, BH))); PARTS.forEach((p, i) => at(p, () => { g.drawImage(parts[i][1], BX, BY, BW, BH);
        if (p[0] === 'body') R0.heart(g, HEART.x, HEART.y, HEART.r - 2, s, 0.7 + 0.5 * Math.max(0, sin(s * 5.2)) ** 3);
        if (p[0] === 'head') { g.save(); R0.toDragon(g); const bl = (s * 0.31) % 1 > 0.955 ? 0.06 : 1; R0.face(g, { open: smooth(seg(s, w.eyes, w.eyes + 0.55)) * (s > w.eyes + 1 ? bl : 1), look: s < w.glass ? [0.9 * sin((s - w.eyes) * 2.6), 0.2] : [-0.55 * free + 0.3 * sin(s * 0.9), 0.35], mouth: Math.max(ro, party * (0.45 + 0.12 * sin(s * 6.2))), brow: ro }); g.restore(); } }));
      g.restore(); return { x: DR.x, y: DR.y + 350 * DR.s + hop };
    }

    // ---------------------------------------------------------------- Maschine
    machine(g, o = {}) {
      const { sim } = this, { m, t } = sim, u = sim.phase === 'tease' ? 0 : sim.u, dragon = !o.open, sh = (s, what) => this.once('shell-' + what + s, () => R0.shell(s, what));
      this.fixed(g, dragon ? 'back' : 'backO', (h, s) => { R0.stands(h); h.globalAlpha = 0.86; this.full(h, sh(s, 'machine').back); if (dragon) { this.full(h, sh(s, 'dragon').back); h.globalAlpha = 0.36; h.drawImage(this.inkSheet('inkL', '#cfc6ff'), BX, BY, BW, BH); } h.globalAlpha = 1; R0.pegs(h); });
      if (dragon && !o.inside) { this.glassDragon(g); R0.socket(g, t); }
      // Murmeln in Ei, Rohren und Trommel, dann die im Fallrohr davor
      const { x, y, st, id } = m, col = this.col, M = g.getTransform(), L = this.blit('screen', g.canvas.width, g.canvas.height), place = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.put(), 0, 0); g.restore(); }; L.scale(M.a, M.e, M.f);
      if (m.home < m.n) { L.clear(); for (let i = 0; i < m.awake; i++) if (!(st[i] & 3)) L.ball(x[i], y[i], col[id[i]]); place(); }
      if (sim.plug) R0.wool(g, sim.plug.x, sim.plug.y, PLUG.r, sim.pq * 0.12 + (sim.jam ? 0.12 * sin(t * 9) : 0)); R0.drum(g, m.turn / DRUM.om); if (o.inside) o.inside();
      this.fixed(g, dragon ? 'front' : 'frontO', (h, s) => { this.full(h, sh(s, 'machine').rim); if (dragon) this.full(h, sh(s, 'dragon').rim); R0.shine(h); h.globalAlpha = 0.8; this.full(h, sh(s, 'drop').back); h.globalAlpha = 1; this.full(h, sh(s, 'drop').rim); R0.clamps(h); });
      if (m.home < m.n) { let any = false; for (let i = 0; i < m.awake; i++) if (st[i] & 1 && (y[i] < 577 || y[i] > 595)) { if (!any) { L.clear(); any = true; } L.ball(x[i], y[i], col[id[i]]); } if (any) place(); }
      R0.flaps(g, m.open, m.home > 0 && m.home < m.n);
      const v = sim.marks.valve ? smooth(seg(t, sim.marks.valve - 0.1, sim.marks.valve + 0.35)) : 0; R0.valve(g, v); R0.lever(g, LEVER, smooth(seg(u, T.LEAN, T.VALVE)) * (sim.phase === 'tease' ? 0 : 1)); R0.ladder(g, LADDER, 604, 1022);
      // Fertige Körperteile leuchten kurz auf
      for (const [name, list] of E.GROUPS) { const a = sim.full[name] ? t - sim.full[name] : -1; if (a >= 0 && a < 2.6 && dragon) { g.save(); g.globalAlpha = sin(Math.PI * Math.min(1, a / 2.6)); R0.toDragon(g); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#ffe9a0'; for (const p of list) { R0.path(g, PARTS[p - 1]); g.stroke(); } g.restore(); } }
    }

    // ---------------------------------------------------------------- PIP, CHONK, Herz und Wollknäuel
    crew(g) {
      const { sim } = this, { t, marks: k, phase } = sim, u = phase === 'tease' ? 0 : sim.u, ms = k.missing !== undefined ? t - k.missing : -1, wk = k.wake !== undefined ? t - k.wake : -1, done = ms >= 0;
      const rise = done ? smooth(seg(ms, T.RISE + 0.6, T.RISE + 1.6)) : 0, on = u >= T.SIT, blast = wk >= 0 ? seg(wk, T.FIRE + 0.4, T.FIRE + 0.7) : 0, soot = blast * (1 - 0.35 * seg(wk, T.FIRE + 7, T.FIRE + 12)), party = wk > T.FIRE + 2 || phase === 'outro' || phase === 'end';
      // Kissen mit dem goldenen Herz
      const sat = on && rise < 0.5; R0.cushion(g, SEAT.x, SEAT.y, 40, sat ? 1 : 0); const fly = done ? (ms - T.KICKOFF) / (T.CLICK - T.KICKOFF) : -1; if (!sat && fly < 0) R0.heart(g, SEAT.x, SEAT.y - 26 - (done ? 3 * Math.abs(sin(t * 4)) : 0), 15, t, done ? 1 : 0.55);
      // CHONK: lehnt sich an den Hebel, geht zum Kissen, schläft; am Ende steht er auf
      const lean = seg(u, 1.4, T.LEAN) * (1 - seg(u, T.WALK - 0.8, T.WALK)), walk = smooth(seg(u, T.WALK, T.SIT - 0.5)), step = u > T.WALK && u < T.SIT - 0.5 ? sin(u * 11) : 0, up = Math.sin(Math.PI * seg(u, T.SIT - 0.5, T.SIT)), sleep = on && rise <= 0 && !done, kick = k.kick ? Math.max(0, 1 - Math.abs(t - k.kick) * 4) : 0;
      const wakeUp = done && ms > T.BARK[0] + 0.6, cx = lerp(966, CHX, walk) - 14 * lean + 98 * rise, cy = 972 - (on && rise < 1 ? 12 * (1 - rise) : 0) - 4 * Math.abs(step) - 26 * up - (party ? 7 * Math.abs(sin(t * 3.1 + 1)) : 0);
      R0.A.chonk(g, cx, cy, 44, t, { mood: sleep || (done && !wakeUp) ? 'sleep' : 'awake', rot: -0.16 * lean + 0.05 * step + 0.14 * kick, look: wk >= 0 || rise >= 1 ? [0.9, -0.7] : done ? [-0.6, 0.1] : u < T.LEAN ? [-0.8, 0.1] : [0.8, 0.2], mouth: wakeUp && ms < T.RISE + 0.5 && ms > T.RISE - 0.3 ? 'o' : party ? 'smile' : blast ? 'o' : 'line', quiet: false }); if (soot > 0) this.soot(g, cx, cy, 44, soot);
      // Wollknäuel: neben CHONK, fliegt in die Maschine, kommt zurück
      const fl = k.kick ? (t - k.kick) / T.FLY : -1, back = k.pop ? (t - k.pop) / 1.7 : -1; let bx = 1262, by = 1003, br = 17, rot = 0; if (fl >= 0 && fl < 1) { bx = lerp(1262, PLUG.hatch, fl); by = lerp(1000, 742, fl) - 4 * 560 * fl * (1 - fl); br = lerp(17, PLUG.r, smooth(fl)); rot = -fl * 14; } else if (back >= 0 && back < 1) { bx = lerp(PLUG.x, 1262, back); by = lerp(PLUG.y, 1003, back) - 4 * 330 * back * (1 - back); br = lerp(PLUG.r, 17, back); rot = back * 12; } else if (fl >= 1 && back < 0) br = 0; if (br) R0.wool(g, bx, by, br, rot);
      // PIP
      const j = k.stuck ? t - k.stuck : -1, wt = T.CLIMB - 1.6, climb = j < 0 ? 0 : smooth(seg(j, wt, T.CLIMB + 1.4)) * (1 - smooth(seg(j, T.DOWN, T.DOWN + 2.2))), side = j < 0 ? 0 : smooth(seg(j, 3.4, wt)) * (1 - smooth(seg(j, T.DOWN + 2.2, T.DOWN + 3))), run = done ? smooth(seg(ms, T.RUN, T.RUN + 1.4)) : 0;
      let px = lerp(lerp(PIPX, LADDER, side), 1062, run), py = 984 - climb * 372, look = [-0.4, -0.7], mouth = 'smile', mood = '', wag = 0.4, moving = (climb > 0 && climb < 1) || (run > 0 && run < 1) || (side > 0 && side < 1); if (moving) py -= 4 * Math.abs(sin(t * 12));
      if (j > 0 && j < T.DOWN) { look = j < 3.4 ? [-0.8, -0.8] : [-0.9, -0.1]; mouth = j < 5 ? 'o' : 'line'; } else if (done && ms < T.RUN) { look = [sin(ms * 2.3), -0.2]; mouth = 'o'; } else if (done) { look = ms < T.KICKOFF ? [0.9, 0.2] : [0.8, -0.8]; for (const b of T.BARK) if (ms > b && ms < b + 0.35) { mouth = 'open'; py -= 9 * sin((ms - b) / 0.35 * Math.PI); } if (wk >= 0) { mouth = 'open'; mood = 'win'; wag = 1; if (party) py -= 13 * Math.abs(sin(t * 4.2)); } } else if (u < 6) look = [0.8, 0]; else if (k.first && t - k.first < 9) { look = [0.9, -0.4]; mouth = 'open'; }
      const hit = j < 0 ? 0 : Math.max(...T.KNOCK.map((b) => (j > b - 0.5 && j < b + 0.3 ? (j < b ? smooth(seg(j, b - 0.5, b)) : 1 - seg(j, b, b + 0.3)) : 0))); const kk = done && ms > T.KICKOFF - 0.4 && ms < T.KICKOFF + 0.3 ? sin(seg(ms, T.KICKOFF - 0.4, T.KICKOFF + 0.3) * Math.PI) : 0;
      R0.A.pip(g, px + 74 * kk, py, 34, t, { board: !side && !run && j < 0, look, mouth, mood, wag, noShadow: climb > 0.02, rot: 0.12 * kk }); if (soot > 0) this.soot(g, px, py, 34, soot * 0.8);
      if (j > 3.4 && j < T.DOWN + 2) R0.hammer(g, px - 24, py + 8, -0.5 - 1.0 * hit + (hit > 0.95 ? 0.1 : 0), 1); if (j > 0) for (const b of T.KNOCK) if (j > b && j < b + 0.4) { const a = (j - b) / 0.4; g.strokeStyle = `rgba(255,240,180,${1 - a})`; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU; g.moveTo(577 + (13 + 12 * a) * cos(q), 562 + (13 + 12 * a) * sin(q)); g.lineTo(577 + (18 + 24 * a) * cos(q), 562 + (18 + 24 * a) * sin(q)); } g.stroke(); }
      if (j > T.NOTICE && j < T.NOTICE + 1.5) A.bubble(g, '!', px + 62, py - 88, px + 12, py - 34, j - T.NOTICE, 40); if (done && ms > T.LOOK && ms < T.RUN + 0.2) A.bubble(g, '?', px + 62, py - 88, px + 12, py - 34, ms - T.LOOK, 40); if (done) for (const b of T.BARK) if (ms > b && ms < b + 0.6) A.bubble(g, 'WOOF!', px + 34, py - 96, px + 14, py - 34, ms - b, 30);
      // Das Herz fliegt in die Brust
      if (fly >= 0 && fly < 1) { const q = smooth(fly) * 0.35 + fly * 0.65; for (let i = 7; i >= 0; i--) { const f = clamp(q - i * 0.018, 0, 1), X = lerp(SEAT.x, HEART.x, f), Y = lerp(SEAT.y - 26, HEART.y, f) - 4 * 330 * f * (1 - f) * (1 - 0.4 * f); if (i) { g.fillStyle = `rgba(255,214,90,${0.3 * (1 - i / 8)})`; g.beginPath(); g.arc(X, Y, 14 - i, 0, TAU); g.fill(); } else R0.heart(g, X, Y, lerp(15, HEART.r - 2, f), t, 1); } }
    }
    soot(g, x, y, r, a) { g.save(); g.globalAlpha = 0.6 * a; g.fillStyle = '#2a2140'; for (const [X, Y, q] of [[-0.35, -0.2, 0.34], [0.35, 0.1, 0.3], [0, 0.35, 0.3], [0.1, -0.45, 0.24], [-0.5, 0.3, 0.2]]) { g.beginPath(); g.ellipse(x + X * r, y + Y * r, q * r, q * r * 0.7, X * 3, 0, TAU); g.fill(); } g.restore(); }

    // ---------------------------------------------------------------- Szenen
    paint(g) {
      this.main = g; const { sim } = this, { t, phase } = sim, cam = phase === 'tease' ? { x: 1420, y: 590, z: 1.3 + 0.03 * smooth(seg(t, 0, 6)) } : this.view.camera === false ? { x: 960, y: 540, z: 1 } : sim.cameraAt();
      const z = cam.z, x0 = clamp(cam.x, 960 / z, 1920 - 960 / z), y0 = clamp(cam.y, 540 / z, 1080 - 540 / z), wk = sim.marks.wake ? t - sim.marks.wake : -1, shake = phase === 'tease' ? seg(t, 2.45, 2.6) * (1 - seg(t, 2.6, 3.3)) : wk > T.FIRE - 1 && wk < T.FIRE + 1 ? seg(wk, T.FIRE - 0.05, T.FIRE + 0.1) * (1 - seg(wk, T.FIRE + 0.1, T.FIRE + 0.8)) : 0;
      this.flat = z === 1 && !shake; g.save(); g.translate(960 + 7 * shake * sin(t * 71), 540 + 7 * shake * cos(t * 63)); g.scale(z, z); g.translate(-x0, -y0); this.sky(g);
      if (phase === 'tease') this.dragonScene(g, 'home', t, { eyes: 0.9, glass: 1.55, roar: 1.95, fire: 2.55 }, false);
      else if (wk >= 0) this.dragonScene(g, 'sim', wk, { eyes: T.EYES, glass: T.GLASS, roar: T.ROAR, fire: T.FIRE }, true); else { this.machine(g); if (sim.marks.heart) { const a = t - sim.marks.heart; R0.heart(g, HEART.x, HEART.y, HEART.r - 2, t, 1); this.ring(g, a); } else if (sim.marks.missing !== undefined && t - sim.marks.missing > 0.9) R0.socket(g, t, Math.min(1, t - sim.marks.missing - 0.9)); this.crew(g); }
      g.restore(); this.overlay(g);
    }
    ring(g, a) { if (a < 0 || a > 0.8) return; g.strokeStyle = `rgba(255,236,160,${1 - a / 0.8})`; g.lineWidth = 9 * (1 - a / 0.8) + 1; g.beginPath(); g.arc(HEART.x, HEART.y, 20 + 170 * smooth(a / 0.8), 0, TAU); g.stroke(); }
    dragonScene(g, src, s, w, crew) {
      const eyes = s >= w.eyes, open = s >= w.glass; let mouth = { x: DR.x, y: DR.y + 350 * DR.s };
      if (!eyes) { if (src === 'home') this.machine(g, { inside: () => this.still(g, src) }); else this.machine(g); R0.heart(g, HEART.x, HEART.y, HEART.r - 2, s, 1); const beats = src === 'home' ? [0.1] : T.BEAT; for (const b of beats) this.wave(g, s - b); }
      else if (!open) { this.machine(g, { inside: () => { mouth = this.awake(g, src, s, w); } }); } else { this.machine(g, { open: true }); mouth = this.awake(g, src, s, w); }
      R0.shards(g, s - w.glass); if (open) R0.sparks(g, DR.x, 540, 400, 22, 71, s); if (crew) this.crew(g); R0.fire(g, mouth.x, mouth.y, s - w.fire, 1);
      if (crew) R0.confetti(g, s - w.fire - 1.2);
    }
    /** Fertiger, schlafender Drache im Glas (Vorgriff). */
    still(g, src) { const h = this.home, s = this.S; if (!h) return; const c = this.once('still', () => { const b = cnv(BW * s, BH * s), q = b.getContext('2d'), w = new E.Blit(b.width, b.height); w.scale(s, -BX * s, -BY * s); for (let i = 0; i < h.n; i++) w.ball(h.x[i], h.y[i], this.col[i]); q.drawImage(w.put(), 0, 0); w.free(); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.85; q.drawImage(this.inkSheet('inkD', INK), 0, 0); return b; }); g.drawImage(c, BX, BY, BW, BH); this.glow(g, (put) => { for (let i = 0; i < h.n; i++) put(h.x[i], h.y[i], this.col[i]); }); }
    /** Lichtwelle vom Herzen durch den ganzen Drachen. */
    wave(g, a) {
      if (a < 0 || a > 1.3) return; const mask = this.once('mask', () => { const c = cnv(BW, BH), h = c.getContext('2d'); h.translate(-BX, -BY); R0.toDragon(h); for (const p of PARTS) { R0.path(h, p); h.fill(); } return c; }), c = this.once('wave', () => cnv(BW, BH)), h = c.getContext('2d');
      const r = 30 + 430 * smooth(a / 1.1), k = 0.62 * (1 - a / 1.3), q = h.createRadialGradient(HEART.x - BX, HEART.y - BY, Math.max(0, r - 130), HEART.x - BX, HEART.y - BY, r + 30); q.addColorStop(0, 'rgba(255,190,90,0)'); q.addColorStop(0.7, `rgba(255,214,120,${k})`); q.addColorStop(1, 'rgba(255,240,190,0)');
      h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, BW, BH); h.drawImage(mask, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = q; h.fillRect(0, 0, BW, BH); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(c, BX, BY); g.restore();
    }

    overlay(g) {
      const { sim } = this, { t, phase, marks: k } = sim, icon = this.once('icons', () => R0.icons()), say = (s, x, y, size, a, len, o = {}) => { if (a < 0 || a > len) return; A.text(g, s, x, y, size, { sc: pop(a, 0.32), a: clamp((len - a) * 3, 0, 1), lw: size * 0.24, ...o }); };
      if (phase === 'tease') { say('MADE OF', 420, 400, 92, t - 3.5, 3.4); say('15,000 MARBLES', 480, 520, 118, t - 3.9, 3.0, { col: '#ffe27a', max: 860 }); const q = seg(t, T.TEASE - 0.55, T.TEASE); if (q > 0) this.iris(g, 1 - q, 1160, 700); return; }
      const u = sim.u; if (u < 0.6) this.iris(g, seg(u, 0, 0.6), 285, 372); say('IT ALL STARTS', 1130, 330, 96, u - 0.7, 4.0); say('IN THIS EGG', 1130, 440, 96, u - 1.0, 3.7, { col: '#ffe27a' });
      const ms = k.missing !== undefined ? t - k.missing : -1, big = ms >= 0 ? smooth(seg(ms, 0.2, 1)) * (k.wake ? 1 - smooth(seg(t - k.wake, 8, 9.5)) : 1) : 0, hb = k.heart ? Math.max(0, 1 - (t - k.heart) / 0.5) : 0; if (this.view.hud !== false && !(phase === 'outro' || phase === 'end')) { g.save(); g.globalAlpha = smooth(seg(u, 4.6, 5.6)); R0.hud(g, sim.count, E.N, icon, { big, bump: hb }); g.restore(); }
      if (ms >= 0) { say('1 MARBLE IS MISSING!', 700, 260, 104, ms - 0.9, 3.4, { col: '#ffe27a', max: 1050 }); }
      if (k.wake) { const s = t - k.wake; say('15,000 MARBLES', 560, 300, 116, s - T.FIRE - 1.5, 6.4, { max: 900 }); say('1 DRAGON', 560, 430, 132, s - T.FIRE - 2.1, 5.8, { col: '#ffe27a' }); }
      if (phase === 'outro' || phase === 'end') this.outro(g, t - k.outro);
    }
    /** Blende: runder Ausschnitt um (x, y), q 0 zu … 1 ganz offen. */
    iris(g, q, x, y) { const r = 1900 * q * q; g.fillStyle = '#0d0722'; g.beginPath(); g.rect(0, 0, 1920, 1080); g.arc(x, y, Math.max(0.01, r), 0, TAU, true); g.fill(); }
    outro(g, s) {
      const d = smooth(seg(s, 1, 2.4)); g.fillStyle = `rgba(13,7,34,${0.72 * d})`; g.fillRect(0, 0, 1085, 1080); const e = g.createLinearGradient(1085, 0, 1260, 0); e.addColorStop(0, `rgba(13,7,34,${0.72 * d})`); e.addColorStop(1, 'rgba(13,7,34,0)'); g.fillStyle = e; g.fillRect(1085, 0, 175, 1080);
      const roll = seg(s, T.ROLL, T.HALT), q = 1 - (1 - roll) * (1 - roll), x = lerp(-190, 905, q), w = s > T.HALT ? 0.16 * sin((s - T.HALT) * 7) * Math.exp(-(s - T.HALT) * 1.1) + [T.HALT + 1.6, T.HALT + 7].reduce((a, b) => a + (s > b && s < b + 1 ? 0.13 * sin((s - b) * 26) * (1 - (s - b)) : 0), 0) : 0; R0.nextEgg(g, x, 872, 150, (q - 1) * 1095 / 132 + w, s);
      A.text(g, 'WHAT HATCHES NEXT?', 470, 96, 76, { sc: pop(s - 2.2, 0.35), col: '#ffe27a', max: 820 }); const a = smooth(seg(s, 2.6, 3.4)); for (const y of [170, 566]) { g.save(); g.globalAlpha = 0.9 * a; A.shape(g, 'rgba(255,255,255,0.06)', 4, A.rr(110, y, 624, 351, 22), 'rgba(255,255,255,0.4)'); g.restore(); }
    }
    dispose() { for (const q of Object.values(this.c)) { if (q instanceof E.Blit) q.free(); for (const c of [q, q && q.rim, q && q.back, ...(Array.isArray(q) ? q.flat() : [])]) if (c && c.getContext) c.width = c.height = 1; } this.c = {}; }
  }
  E.Painter = Painter;
  E.makeRenderer = (ctx) => { class EggDragonRenderer extends EBS.CanvasScene {
    constructor(c) { super(c); this.p = new Painter(c.sim, this.scale * Math.min(c.world.w / 1920, c.world.h / 1080), c.view); }
    paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#171242'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); }
    destroy() { this.p.dispose(); super.destroy(); }
  } return new EggDragonRenderer(ctx); };
})(typeof window !== 'undefined' ? window : globalThis);
