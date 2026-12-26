/* How Many Is Too Many · Zeichenwerkzeug (R53): Papier, Schrift, Murmeln, PIP und CHONK, Anzeige.
 * Liest den Zustand nur; alles hängt an der Kapitelzeit u und an festen Hashwerten (Seek-Regel). */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.TooMany, TAU = Math.PI * 2, INK = '#1d1430', K = EBS.KnockoutArt;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  /** Aufploppen: 0 → etwas über 1 → 1. */
  const pop = (a, d = 0.35) => { const k = clamp(a / d); return k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
  const H = (a, b = 0) => K.hash(a * 7 + 3, b * 13 + 5);
  const PAL = ['#ff4d5e', '#ff9a2e', '#ffd23a', '#4fd06a', '#2fc4d8', '#4a86ff', '#a565f2', '#ff7ac0'], OPT = ['#ffd23a', '#ff6f9d', '#45cfe8'];
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
  function shape(g, fill, lw, path, line = INK) { g.beginPath(); path(g); if (lw) { g.lineJoin = 'round'; g.lineWidth = lw * 2; g.strokeStyle = line; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }
  const ell = (x, y, a, b, rot = 0) => (z) => z.ellipse(x, y, a, b, rot, 0, TAU), rr = (x, y, w, h, r) => (z) => z.roundRect(x, y, w, h, r);
  const poly = (P) => (z) => { P.forEach(([x, y], i) => z[i ? 'lineTo' : 'moveTo'](x, y)); z.closePath(); };
  /** Lage aus Papier: weicher Schatten nach unten, helle Schnittkante. Nur in festen Bildern (Schatten ist teuer). */
  function paper(g, fill, path, o = {}) { g.save(); g.shadowColor = o.shade || 'rgba(30,14,50,0.34)'; g.shadowBlur = (o.blur ?? 22) * (g._k || 1); g.shadowOffsetY = (o.dy ?? 7) * (g._k || 1); g.fillStyle = fill; g.beginPath(); path(g); g.fill(); g.restore(); g.save(); g.beginPath(); path(g); g.clip(); if (o.edge !== 0) { g.lineWidth = o.edge ?? 6; g.strokeStyle = 'rgba(255,255,255,0.42)'; g.beginPath(); path(g); g.stroke(); } if (o.grain !== 0) grain(g, o.box || [0, 0, 1920, 1080], o.seed || 1, o.grain || 0.05); g.restore(); }
  function grain(g, [x, y, w, h], seed, a) { for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? `rgba(255,255,255,${a})` : `rgba(40,10,50,${a})`; const px = x + w * H(i, seed), py = y + h * H(i, seed + 1); g.fillRect(px, py, 14 + 50 * H(i, seed + 2), 1.6); } }
  function lin(g, x0, y0, x1, y1, ...c) { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => (Array.isArray(v) ? q.addColorStop(v[0], v[1]) : q.addColorStop(i / Math.max(1, c.length - 1), v))); return q; }
  /** Schrift mit dickem dunklen Rand. */
  function text(g, s, x, y, size, o = {}) {
    if (o.a !== undefined && o.a <= 0) return; const sc = (o.sc === undefined ? 1 : o.sc) * (o.a !== undefined && !o.soft ? smooth(o.a) : 1); if (sc <= 0.01) return;   // Ausblenden durch Schrumpfen: durchsichtige Ränder überlappen sonst
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(sc, sc); g.globalAlpha *= o.a === undefined || !o.soft ? 1 : clamp(o.a); g.font = `900 ${size}px ${K.S.font}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = (o.sp || 0) + 'px'; g.lineJoin = 'round';
    if (o.max) { const w = g.measureText(s).width; if (w > o.max) g.scale(o.max / w, o.max / w); }
    if (o.lw !== 0) { g.lineWidth = o.lw || size * 0.2; g.strokeStyle = o.line || INK; g.strokeText(s, 0, size * 0.06 + (o.drop ?? size * 0.05)); g.strokeText(s, 0, size * 0.06); }
    g.fillStyle = o.col || '#ffffff'; g.fillText(s, 0, size * 0.06); g.restore();
  }
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // ------------------------------------------------------------------ Murmeln
  /** Vorgezeichnete Murmeln je Radius und Maßstab: Glas mit Band, dunkler Rand. */
  class Marbles {
    constructor(k) { this.k = k; this.m = new Map(); }
    get(r, c) {
      const key = r * 100 + c; let s = this.m.get(key); if (s) return s; const h = r + 2, px = Math.ceil(2 * h * this.k), cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'); g.scale(px / (2 * h), px / (2 * h)); g.translate(h, h); const col = PAL[c % 8], q = g.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.05, 0, 0, r);
      q.addColorStop(0, mix(col, '#ffffff', 0.72)); q.addColorStop(0.38, mix(col, '#ffffff', 0.12)); q.addColorStop(0.82, mix(col, '#1a0a3a', 0.2)); q.addColorStop(1, mix(col, '#1a0a3a', 0.5)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r - 0.4, 0, TAU); g.fill();
      if (c % 3 === 0) { g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(0, 0, r * 1.1, r * 0.2, 0.3, 0, TAU); g.fill(); g.restore(); }
      g.lineWidth = Math.max(1.1, r * 0.14); g.strokeStyle = mix(col, '#120624', 0.72); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2 + 0.3, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.42, r * 0.24, r * 0.15, -0.7, 0, TAU); g.fill();
      s = { cv, h }; this.m.set(key, s); return s;
    }
    draw(g, w, filter) {
      const { x, y, r, c, a, on } = w; for (let i = 0; i < x.length; i++) {
        if (!on[i] || y[i] < -40 || y[i] > 1130 || (filter && !filter(i))) continue; const s = this.get(r[i], c[i]);
        if (r[i] >= 11 && c[i] % 3 === 0) { g.save(); g.translate(x[i], y[i]); g.rotate(a[i]); g.drawImage(s.cv, -s.h, -s.h, 2 * s.h, 2 * s.h); g.restore(); } else g.drawImage(s.cv, x[i] - s.h, y[i] - s.h, 2 * s.h, 2 * s.h);
      }
    }
    dispose() { for (const s of this.m.values()) s.cv.width = s.cv.height = 1; this.m.clear(); }
  }

  // ------------------------------------------------------------------ Figuren
  const CH = { name: 'CHONK', color: '#fff0dc' }, PP = { name: 'PIP', color: '#ffc861' };
  /** CHONK. mood 'sleep' mit atmendem Bauch und Zzz. */
  function chonk(g, x, y, r, t, o = {}) {
    const sleep = !o.mood || o.mood === 'sleep', b = sleep ? 0.022 * Math.sin(t * 1.9) : 0; g.save(); g.translate(x, y + r); g.scale(1 + b, 1 - b); g.translate(0, -r);
    if (!o.noShadow) shape(g, 'rgba(20,8,40,0.26)', 0, ell(r * 0.05, r * 0.98, r * 1.05, r * 0.13));
    EBS.KnockoutTugwarArt.critter(g, { x: 0, y: 0, r, M: CH, dog: false, look: o.look || [0, 0.1], mood: sleep ? 'sleep' : o.mood === 'awake' ? '' : o.mood, mouth: o.mouth || 'line', brow: o.brow || 0, t, id: 0, wag: sleep ? 0.12 : 0.5, noShadow: true, rot: o.rot || 0, flop: o.flop || 0, sc: o.sc || 1 }); g.restore();
    if (sleep && !o.quiet) for (let i = 0; i < 3; i++) { const q = (t * 0.42 + i / 3) % 1; text(g, 'Z', x + r * (0.78 + 0.62 * q) + 10 * Math.sin(q * 7 + i), y - r * (0.95 + 0.95 * q), r * (0.24 + 0.26 * q), { soft: true, a: Math.min(1, q * 5) * (1 - q) * 1.3, col: '#ffffff', rot: 0.2 * Math.sin(q * 5 + i), sc: Math.min(1, 0.4 + q * 2) }); }
  }
  function helmet(g, r, rot = -0.1) { g.save(); g.rotate(rot); shape(g, lin(g, 0, -r * 1.35, 0, -r * 0.5, '#fff0a0', '#ffc21f', '#f09a10'), r * 0.05, (z) => { z.moveTo(-r * 0.8, -r * 0.52); z.bezierCurveTo(-r * 0.8, -r * 1.42, r * 0.8, -r * 1.42, r * 0.8, -r * 0.52); z.closePath(); }); shape(g, '#ffd84a', r * 0.045, rr(-r * 0.14, -r * 1.24, r * 0.28, r * 0.68, r * 0.1)); shape(g, '#ffb81c', r * 0.05, rr(-r * 1.0, -r * 0.62, r * 2.0, r * 0.2, r * 0.1)); shape(g, 'rgba(255,255,255,0.75)', 0, ell(-r * 0.44, -r * 0.94, r * 0.12, r * 0.2, 0.5)); g.restore(); }
  /** PIP mit Bauhelm, auf Wunsch mit Klemmbrett (board) und Beinen. */
  function pip(g, x, y, r, t, o = {}) {
    if (!o.noShadow) shape(g, 'rgba(20,8,40,0.24)', 0, ell(x, y + r * 1.0, r * 0.9, r * 0.13)); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
    EBS.KnockoutTugwarArt.critter(g, { x: 0, y: 0, r, M: PP, dog: true, look: o.look || [0, 0], mood: o.mood || '', mouth: o.mouth || 'line', brow: o.brow || 0, t, id: 5, wag: o.wag ?? 0.4, noShadow: true, flop: o.flop || 0, sad: o.sad || 0 });
    if (!o.bare) helmet(g, r); if (o.board) { g.save(); g.translate(-r * 0.86, r * 0.62); g.rotate(-0.16 + 0.05 * Math.sin(t * 9) * (o.busy || 0)); shape(g, '#b8743a', r * 0.05, rr(-r * 0.42, -r * 0.5, r * 0.84, r * 1.0, r * 0.08)); shape(g, '#ffffff', 0, rr(-r * 0.34, -r * 0.38, r * 0.68, r * 0.8, r * 0.04)); g.strokeStyle = '#7f8fb8'; g.lineWidth = r * 0.05; g.beginPath(); for (const q of [-0.2, -0.04, 0.12, 0.28]) { g.moveTo(-r * 0.24, r * q); g.lineTo(r * (0.22 - 0.1 * H(q * 100)), r * q); } g.stroke(); shape(g, '#cfd6e6', r * 0.035, rr(-r * 0.16, -r * 0.6, r * 0.32, r * 0.18, r * 0.05)); g.restore(); shape(g, '#ffe2a6', r * 0.05, ell(-r * 0.5, r * 0.72, r * 0.18, r * 0.15), mix(PP.color, INK, 0.75)); }
    g.restore();
  }
  /** Sprechblase, Spitze zeigt auf (tx, ty). */
  function bubble(g, s, x, y, tx, ty, a, size = 46) {
    const k = pop(a, 0.28); if (k <= 0) return; g.save(); g.font = `900 ${size}px ${K.S.font}`; const w = g.measureText(s).width + size * 1.1, h = size * 1.7; g.translate(x, y); g.scale(k, k);
    const body = rr(-w / 2, -h / 2, w, h, h * 0.42), dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1, sd = clamp(dx * 0.3, -w * 0.3, w * 0.3), tip = poly([[sd - 18, dy > 0 ? h * 0.36 : -h * 0.36], [sd + 18, dy > 0 ? h * 0.36 : -h * 0.36], [sd + dx / l * 40, (dy > 0 ? 1 : -1) * (h * 0.5 + 34)]]);
    for (const lw of [6, 0]) { shape(g, '#ffffff', lw, body); shape(g, '#ffffff', lw, tip); } text(g, s, 0, 0, size, { col: INK, lw: 0 }); g.restore();
  }
  /** Gelber Einlauf, aus dem die Murmeln kommen; pipe: Rohr zur Seite (Ballon). */
  function chute(g, x, y, r, o = {}) {
    const w = Math.max(30, r * 3.4), pc = '#ffb81c', dk = '#e08a10';
    if (o.pipe) { shape(g, lin(g, 0, y - 78, 0, y - 22, '#ffe07a', pc, dk), 5, rr(x - w * 0.6, y - 78, 2100 - x, 56, 26)); for (let q = 1960; q > x + 60; q -= 170) shape(g, '#ffd04a', 5, rr(q, y - 86, 22, 72, 9)); }
    else { shape(g, lin(g, x - w * 2, 0, x + w * 2, 0, '#ffe07a', pc, dk), 6, poly([[x - w * 1.9, -30], [x + w * 1.9, -30], [x + w * 0.72, y - 34], [x - w * 0.72, y - 34]])); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 1.45, 0); g.lineTo(x - w * 0.62, y - 46); g.stroke(); }
    shape(g, lin(g, x - w, 0, x + w, 0, '#ffe07a', pc, dk), 6, rr(x - w * 0.72, y - 42, w * 1.44, 44, 8)); shape(g, '#5a3510', 0, ell(x, y + 1, w * 0.62, 7));
  }

  // ------------------------------------------------------------------ Anzeige
  const note = (R, k) => { for (let i = R.sim.notes.length - 1; i >= 0; i--) if (R.sim.notes[i].k === k) return R.sim.notes[i]; return null; };
  const rank = (def, n) => { let b = 0, bd = 1e9; def.opts.forEach((o, i) => { const m = Math.max(1, n), q = o > m ? o / m : m / o; if (q < bd) { bd = q; b = i; } }); return b; };
  /** Antwortfeld. st: '' offen, 'out' überholt, 'win' richtig. */
  function chip(g, x, y, w, h, i, val, st, a = 1) {
    g.save(); g.translate(x, y); g.globalAlpha *= a; const c = st === 'out' ? '#8d8aa6' : OPT[i]; shape(g, 'rgba(20,8,40,0.3)', 0, rr(-w / 2, -h / 2 + 8, w, h, h * 0.28)); shape(g, lin(g, 0, -h / 2, 0, h / 2, mix(c, '#ffffff', 0.4), c), h * 0.05, rr(-w / 2, -h / 2, w, h, h * 0.28));
    shape(g, INK, 0, ell(-w / 2 + h * 0.46, 0, h * 0.32, h * 0.32)); text(g, 'ABC'[i], -w / 2 + h * 0.46, 0, h * 0.42, { lw: 0, col: c }); text(g, fmt(val), h * 0.36, 0, h * 0.5, { lw: 0, col: INK, max: w - h * 1.05 });
    if (st === 'out') { g.strokeStyle = '#ff3b4e'; g.lineWidth = h * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w * 0.42, h * 0.2); g.lineTo(w * 0.42, -h * 0.2); g.stroke(); } if (st === 'win') { g.strokeStyle = '#ffffff'; g.lineWidth = h * 0.07; g.beginPath(); g.roundRect(-w / 2 - h * 0.1, -h / 2 - h * 0.1, w + h * 0.2, h * 1.2, h * 0.34); g.stroke(); } g.restore();
  }
  function hud(g, R, no, of) {
    const { def } = R, u = R.u, L = def.hud || { x: 52, chips: 1400 }, card = T.CARD, inn = smooth((u - card + 0.45) / 0.4), res = R.broke >= 0 ? u - R.broke - def.after : -1, off = res > 0 ? 1 - smooth(res / 0.25) : 1; if (inn <= 0) return;
    g.save(); g.globalAlpha = off * inn;
    // Zähler
    const n = R.broke >= 0 ? R.num : R.count, ad = note(R, 'add'), bump = ad ? 0.1 * Math.max(0, 1 - (u - ad.u) / 0.3) : 0;
    text(g, `TEST ${no}`, L.x, 62, 34, { align: 'left', col: '#ffe27a', sp: 2 }); text(g, def.head, L.x + 142, 62, 34, { align: 'left', sp: 1 });
    text(g, fmt(n), L.x - 4, 158, 150, { align: 'left', sc: 1 + bump, col: R.broke >= 0 ? '#ffe14a' : '#ffffff', lw: 26 }); text(g, def.unit, L.x + 2, 250, 32, { align: 'left', sp: 1 });
    // Belastung
    const k = clamp(R.ratio), x = L.chips, y = 176, w = 470, c = k > 0.9 ? '#ff3b4e' : k > 0.7 ? '#ff9a2e' : k > 0.45 ? '#ffd23a' : '#4fd06a', pu = k > 0.9 && R.broke < 0 ? 0.5 + 0.5 * Math.sin(u * 16) : 0; shape(g, '#2a1f48', 6, rr(x, y, w, 30, 15)); if (k > 0.01) shape(g, mix(c, '#ffffff', 0.35 * pu), 0, rr(x + 4, y + 4, Math.max(22, (w - 8) * k), 22, 11)); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); for (let i = 1; i < 10; i++) { g.moveTo(x + w * i / 10, y + 5); g.lineTo(x + w * i / 10, y + 25); } g.stroke(); text(g, 'STRESS', x + w / 2, y + 54, 28, { sp: 3 });
    g.restore();
    // Antworten: fliegen aus der Karte an ihren Platz und werden durchgestrichen, sobald sie überholt sind
    const now = R.broke >= 0 ? rank(def, R.num) : rank(def, R.count); g.save(); g.globalAlpha = off; def.opts.forEach((v, i) => { const q = smooth((u - card + 0.5) / 0.5), hx = L.chips + 74 + 161 * i, hy = 100, w0 = lerp(360, 148, q), h0 = lerp(150, 76, q); if (q > 0) chip(g, lerp(960 + (i - 1) * 420, hx, q), lerp(700, hy, q), w0, h0, i, v, i < now ? 'out' : ''); }); g.restore();
    // Welle
    if (ad && R.broke < 0) { const a = u - ad.u, [cx, cy] = L.add || [550, 172]; if (a < 1.15) text(g, '+' + fmt(ad.n), cx, cy - 26 * smooth(a / 1.1), ad.n > 9 ? 110 : 84, { col: '#ffe14a', sc: pop(a, 0.25), a: 1 - smooth((a - 0.75) / 0.4) }); }
    const tr = note(R, 'trickle'); if (tr && u - tr.u < 2.2) text(g, def.drip ? 'CAREFUL NOW…' : 'ONE BY ONE…', ...(L.say || [960, 330]), 72, { col: '#ffffff', sc: pop(u - tr.u, 0.3), a: 1 - smooth((u - tr.u - 1.8) / 0.4) });
  }
  /** Karte vor dem Test. */
  function card(g, R, no, of) {
    const u = R.u, { def } = R, C = T.CARD; if (u >= C) return; const o = 1 - smooth((u - C + 0.55) / 0.35), k = pop(u, 0.4); g.save(); g.fillStyle = `rgba(24,14,52,${0.5 * o * Math.min(1, u * 4)})`; g.fillRect(0, 0, 1920, 1080);
    if (o > 0) {
      g.globalAlpha = o; g.save(); g.translate(960, 380); g.scale(k, k); g.rotate(-0.012); shape(g, 'rgba(10,4,30,0.4)', 0, rr(-700, -238, 1400, 500, 40)); shape(g, '#fdf6e6', 9, rr(-700, -252, 1400, 500, 40)); g.save(); g.beginPath(); g.roundRect(-700, -252, 1400, 500, 40); g.clip(); g.strokeStyle = 'rgba(80,130,220,0.16)'; g.lineWidth = 3; g.beginPath(); for (let q = -660; q < 700; q += 44) { g.moveTo(q, -260); g.lineTo(q, 260); } for (let q = -240; q < 250; q += 44) { g.moveTo(-700, q); g.lineTo(700, q); } g.stroke(); g.restore();
      shape(g, '#ff4d5e', 7, rr(-250, -300, 500, 92, 46)); text(g, `TEST ${no} OF ${of}`, 0, -254, 52, { sp: 3 }); text(g, def.ask[0], 0, -92, 118, { max: 1280, col: '#ffffff', lw: 30 }); text(g, def.ask[1], 0, 62, 132, { max: 1300, col: '#ffe14a', lw: 32 }); g.restore();
      const left = clamp((C - 0.55 - u) / (C - 2.9)), a = u - 2; if (a > 0) { text(g, 'PICK ONE!', 960, 890, 64, { sc: pop(a, 0.3) * (1 + 0.04 * Math.sin(u * 9)), a: o }); shape(g, '#2a1f48', 6, rr(660, 950, 600, 26, 13)); shape(g, '#ffe14a', 0, rr(664, 954, Math.max(18, 592 * left), 18, 9)); }
    }
    g.globalAlpha = 1; if (u < C - 0.5) def.opts.forEach((v, i) => { const a = u - 0.95 - 0.32 * i; if (a > 0) { g.save(); const x = 960 + (i - 1) * 420; g.translate(x, 700); g.scale(pop(a, 0.32), pop(a, 0.32)); chip(g, 0, 0, 360, 150, i, v, ''); g.restore(); } }); g.restore();
  }
  /** Ergebnis: Zahl und richtige Antwort. */
  function result(g, R) {
    if (R.broke < 0) return; const { def } = R, a = R.u - R.broke - def.after; if (a <= 0) return; const b = rank(def, R.num), k = pop(a, 0.4); g.save(); g.fillStyle = `rgba(24,14,52,${0.42 * smooth(a / 0.3)})`; g.fillRect(0, 0, 1920, 1080);
    g.save(); g.translate(960, 380); g.scale(k, k); for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * TAU + a * 0.12); g.fillStyle = `rgba(255,226,110,${i % 2 ? 0.2 : 0.34})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(720, -66); g.lineTo(720, 66); g.fill(); g.restore(); } g.restore();
    text(g, 'IT TOOK', 960, 190, 66, { sc: pop(a, 0.3) }); text(g, fmt(R.num), 960, 380, 330, { sc: pop(a - 0.25, 0.4), col: '#ffe14a', lw: 50 }); text(g, 'MARBLES', 960, 560, 92, { sc: pop(a - 0.55, 0.3) });
    def.opts.forEach((v, i) => { const q = a - 0.9, w = i === b && a > 1.6; if (q > 0) { g.save(); g.translate(960 + (i - 1) * 400, 760); const s = pop(q - i * 0.1, 0.3) * (w ? 1.16 + 0.03 * Math.sin(a * 8) : a > 1.6 ? 0.88 : 1); g.scale(s, s); chip(g, 0, 0, 330, 138, i, v, w ? 'win' : a > 1.6 ? 'out' : '', a > 1.6 && !w ? 0.7 : 1); g.restore(); } });
    if (a > 1.9) text(g, `${'ABC'[b]} WAS CLOSEST!`, 960, 930, 78, { sc: pop(a - 1.9, 0.3), col: OPT[b] }); g.restore();
  }
  T.Art = { TAU, INK, PAL, OPT, clamp, lerp, smooth, pop, H, mix, shape, ell, rr, poly, paper, lin, text, fmt, Marbles, chonk, pip, helmet, bubble, chute, note, rank, chip, hud, card, result };
})(typeof window !== 'undefined' ? window : globalThis);
