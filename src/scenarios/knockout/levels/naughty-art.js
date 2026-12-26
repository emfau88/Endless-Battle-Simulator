/* Marble Knockout · NAUGHTY OR NICE?, Zeichnung (levels/naughty.js, 24.12.2026).
 *
 * Santas Werkstatt von innen: warme Holzwand, Fenster mit Schnee, Regale mit Spielzeug, Bahnen wie Zuckerstangen. An
 * jeder Kontrolle steht Santa groß hinter der Bahn und hält eine Tafel über die Murmel: Fragezeichen, dann NICE oder
 * NAUGHTY. Böse werden zu Kohle und fallen aus dem Bild, Brave tragen einen Heiligenschein, die Bestechung läuft über
 * einen Keks. Liest nur Zustand und Zeit (Seek-Regel); Kosmetik nur über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#2a1418';
  const COL = { good: '#43e67e', bad: '#ff4a3d', gold: '#ffd34d', red: '#e02c3a' };
  const BULB = ['#ff4a5e', '#4dff8f', '#ffd34d', '#5ab8ff', '#ff8be0'];
  let A = null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);

  // ------------------------------------------------------------------ Bausteine der Zeichnung
  function shape(g, fill, w, draw) { g.beginPath(); draw(g); g.lineWidth = w; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill(); }
  function line(g, pts, w, col, rim = 6) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [ww, c] of rim ? [[w + rim, OUT], [w, col]] : [[w, col]]) { g.lineWidth = ww; g.strokeStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  }
  function gift(g, x, y, s, box, band) {                                    // y: Unterkante
    shape(g, box, 5, (q) => q.roundRect(x - s, y - 1.7 * s, 2 * s, 1.7 * s, s * 0.12));
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x - s * 0.95, y - 1.66 * s, 1.9 * s, s * 0.3);
    g.fillStyle = band; g.fillRect(x - s * 0.18, y - 1.7 * s, s * 0.36, 1.7 * s); g.fillRect(x - s, y - s, 2 * s, s * 0.3);
    for (const k of [-1, 1]) shape(g, band, 4, (q) => q.ellipse(x + k * s * 0.4, y - 1.88 * s, s * 0.4, s * 0.22, k * 0.5, 0, TAU));
  }
  function cookie(g, x, y, r) {
    shape(g, '#d99a4e', 5, (q) => q.arc(x, y, r, 0, TAU));
    g.fillStyle = 'rgba(255,230,170,0.4)'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.5, 0, TAU); g.fill();
    g.fillStyle = '#4a2415'; for (const [a, b] of [[-0.4, -0.3], [0.3, -0.45], [0.05, 0.05], [-0.45, 0.35], [0.45, 0.3]]) { g.beginPath(); g.arc(x + a * r, y + b * r, r * 0.15, 0, TAU); g.fill(); }
  }
  function tick(g, x, y, s, col) { line(g, [x - s * 0.6, y, x - s * 0.15, y + s * 0.48, x + s * 0.68, y - s * 0.52], s * 0.3, col, 0); }
  function cross(g, x, y, s, col) { line(g, [x - s * 0.5, y - s * 0.5, x + s * 0.5, y + s * 0.5], s * 0.3, col, 0); line(g, [x + s * 0.5, y - s * 0.5, x - s * 0.5, y + s * 0.5], s * 0.3, col, 0); }

  // ------------------------------------------------------------------ Welt
  function toy(g, x, y, s, k) {                                            // ein Spielzeug auf dem Regal, y: Unterkante
    const c = BULB[Math.floor(H(k, 3) * 5)];
    if (k % 5 < 2) gift(g, x, y, s * 0.42, k % 2 ? '#c8323e' : '#2f8f56', '#ffe3a0');
    else if (k % 5 === 2) { shape(g, '#a56c40', 4, (q) => q.ellipse(x, y - s * 0.3, s * 0.32, s * 0.3, 0, 0, TAU)); for (const i of [-1, 1]) shape(g, '#a56c40', 4, (q) => q.arc(x + i * s * 0.2, y - s * 0.86, s * 0.11, 0, TAU)); shape(g, '#b97d4c', 4, (q) => q.arc(x, y - s * 0.7, s * 0.25, 0, TAU)); g.fillStyle = OUT; g.fillRect(x - s * 0.12, y - s * 0.75, 4, 5); g.fillRect(x + s * 0.08, y - s * 0.75, 4, 5); }
    else if (k % 5 === 3) { shape(g, c, 4, (q) => q.arc(x, y - s * 0.32, s * 0.31, 0, TAU)); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(x, y - s * 0.32, s * 0.1, s * 0.3, 0.5, 0, TAU); g.fill(); }
    else { shape(g, c, 4, (q) => q.rect(x - s * 0.4, y - s * 0.4, s * 0.5, s * 0.28)); shape(g, '#d8404a', 4, (q) => q.rect(x + s * 0.06, y - s * 0.66, s * 0.28, s * 0.54)); for (const i of [-0.26, 0, 0.26]) shape(g, '#3a2a30', 3, (q) => q.arc(x + i * s, y - s * 0.1, s * 0.1, 0, TAU)); }
  }
  function pane(g, x, y, w, h, t) {                                        // Fenster mit Schneenacht
    const gl = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 1.3); gl.addColorStop(0, 'rgba(150,190,255,0.28)'); gl.addColorStop(1, 'rgba(150,190,255,0)'); g.fillStyle = gl; g.fillRect(x - w, y - h, 3 * w, 3 * h);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, [w * 0.5, w * 0.5, 8, 8]); g.clip();
    const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#16285e'); s.addColorStop(1, '#4a66a8'); g.fillStyle = s; g.fillRect(x, y, w, h);
    g.fillStyle = '#e4efff'; g.beginPath(); g.ellipse(x + w * 0.5, y + h * 1.06, w * 0.8, h * 0.24, 0, 0, TAU); g.fill();
    for (let i = 0; i < 16; i++) { const p = (t * (0.1 + 0.08 * H(i, 2)) + H(i, 5)) % 1; g.beginPath(); g.arc(x + H(i, 7) * w + 6 * Math.sin(t + i), y + p * h, 2 + 2 * H(i, 1), 0, TAU); g.fill(); }
    g.restore();
    g.lineWidth = 12; g.strokeStyle = '#7a4426'; g.beginPath(); g.roundRect(x, y, w, h, [w * 0.5, w * 0.5, 8, 8]); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.55); g.lineTo(x + w, y + h * 0.55); g.stroke();
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.roundRect(x - 10, y + h - 5, w + 20, 14, 7); g.fill();
  }
  function track(g, pts, T) {                                             // Zuckerstange
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const go = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };
    g.save(); g.shadowColor = 'rgba(40,8,8,0.5)'; g.shadowBlur = 14; g.shadowOffsetY = 9; g.lineWidth = T + 7; g.strokeStyle = OUT; go(); g.restore();
    g.lineWidth = T; g.strokeStyle = '#fffaf2'; go();
    g.lineCap = 'butt'; g.setLineDash([24, 24]); g.strokeStyle = COL.red; go(); g.setLineDash([]);
    g.lineCap = 'round'; g.lineWidth = Math.max(2, T * 0.2); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.translate(0, -T * 0.24); go(); g.restore();
  }
  function peg(g, p) {
    const r = p.r || p.rad || 9; g.save(); shape(g, '#2fae62', 5, (q) => q.arc(p.x, p.y, r, 0, TAU));
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.32, 0, TAU); g.fill(); g.restore();
  }
  function install(art) {
    if (A) return;
    A = art;
    const B = A.LOOKS.snowday;
    A.LOOKS.workshop = {
      S: { ...B.S, vignette: 'rgba(50,10,5,0.42)', marbleShadow: 'rgba(50,14,8,0.42)' },
      depth: [[0, '#8f4a2a'], [0.5, '#9c5430'], [1, '#7d3a28']], gold: 0, outline: B.outline, eyes: true,
      far(g, v) {
        const w = 96;
        for (let c = Math.floor(v.x0 / w); c * w < v.x1; c++) {
          g.fillStyle = `rgba(${H(c, 4) < 0.5 ? '255,190,120' : '60,14,8'},${(0.05 + 0.09 * H(c, 9)).toFixed(3)})`; g.fillRect(c * w, v.y0, w, v.y1 - v.y0);
          g.fillStyle = 'rgba(50,14,8,0.4)'; g.fillRect(c * w, v.y0, 4, v.y1 - v.y0);
          for (let r = Math.floor(v.y0 / 420); r * 420 < v.y1; r++) { g.beginPath(); g.ellipse((c + 0.25 + 0.5 * H(c, r)) * w, (r + H(r, c + 5)) * 420, 7, 12, 0, 0, TAU); g.fill(); }
        }
      },
      mid(g, v, t) {
        for (let k = Math.floor((v.y0 - 60) / 560); k * 560 < v.y1 + 300; k++) {
          const y = k * 560 + 250, side = Math.abs(k) % 2;
          pane(g, side ? 90 : 780, y - 330, 210, 270, t);
          g.save(); g.globalAlpha = 0.72; const x0 = side ? 420 : 60, n = 6;
          for (let i = 0; i < n; i++) toy(g, x0 + 50 + i * 100, y - 60, 84 + 16 * H(i, k), Math.floor(H(k + 3, i + 1) * 97));
          shape(g, '#6b3a20', 5, (q) => q.roundRect(x0 - 10, y - 58, n * 100 + 20, 20, 5)); g.restore();
        }
      },
      track, peg,
    };
    A.LOOKS.workshopHoch = A.LOOKS.workshop;
  }

  // ------------------------------------------------------------------ Santa an der Kontrolle
  /** Laufendes oder letztes Urteil an Kontrolle gi: { v: Tafel (-1 Frage), a: Alter, bribe: Alter der Bestechung }. */
  function phase(el, sim, gi) {
    const N = EBS.KnockoutNaughty, t = sim.t;
    if (sim.winnerT >= 0 && gi === N.GATES.length - 1) return { v: 0, a: 9 };          // nach dem Sieg freut er sich
    if (el.cr >= 0 && el.cg === gi) {
      const a = t - el.ct, h = N.holdOf(el);
      if (el.cv === 2) return { v: a < 0.4 ? -1 : a < h - 0.3 ? 1 : 0, a: a < 0.4 ? a : a < h - 0.3 ? a - 0.4 : a - h + 0.3, br: a - 0.4 };
      return { v: -1, a, k: a / h };
    }
    for (let k = el.n - 1; k >= 0; k--) if (el['eg' + k] === gi) { const a = t - el['et' + k]; return a < 0.55 ? { v: el['ev' + k] === 1 ? 1 : 0, a, br: el['ev' + k] === 2 ? 9 : undefined } : { v: -2, a }; }
    return { v: -2, a: 9 };
  }
  function santa(g, q, ph, sim, gi) {
    const t = sim.t, s = 1.34, x = q.x + q.dir * 205, y = q.ramp.at(x) + 6, face = -q.dir, happy = ph.v === 0, mad = ph.v === 1, chew = ph.br !== undefined && ph.br > 0.5 && ph.v !== -1;
    g.save(); g.translate(x, y + 3 * Math.sin(t * 2.2 + gi)); g.scale(face * s, s);
    // Körper, Gürtel
    shape(g, COL.red, 7, (c) => { c.moveTo(-88, 10); c.bezierCurveTo(-104, -84, -62, -136, 0, -138); c.bezierCurveTo(62, -136, 104, -84, 88, 10); c.closePath(); });
    g.fillStyle = '#fff'; g.fillRect(-9, -120, 18, 126); g.fillStyle = '#2a1a1a'; g.fillRect(-93, -44, 186, 22); shape(g, COL.gold, 5, (c) => c.roundRect(-20, -50, 40, 34, 5));
    // Kopf
    shape(g, '#ffd3ae', 6, (c) => c.arc(4, -172, 50, 0, TAU));
    shape(g, '#ffffff', 6, (c) => { c.moveTo(-48, -170); c.bezierCurveTo(-58, -92, -22, -66, 8, -64); c.bezierCurveTo(44, -68, 66, -100, 54, -170); c.quadraticCurveTo(30, -140, 4, -142); c.quadraticCurveTo(-24, -140, -48, -170); });
    // Mund, Nase, Augen, Brauen
    const mo = chew ? 5 + 5 * Math.abs(Math.sin(t * 16)) : happy ? 11 : 5;
    shape(g, mad ? '#7a1f22' : '#8c2a2a', 3, (c) => { if (mad) c.ellipse(8, -112, 13, 8, 0, Math.PI, TAU); else c.ellipse(8, -121, 13, mo, 0, 0, Math.PI); c.closePath(); });
    shape(g, '#ffffff', 4, (c) => { c.moveTo(8, -140); c.quadraticCurveTo(36, -146, 44, -124); c.quadraticCurveTo(20, -120, 8, -132); c.quadraticCurveTo(-6, -120, -28, -124); c.quadraticCurveTo(-20, -146, 8, -140); });
    shape(g, '#ff9d86', 4, (c) => c.arc(10, -150, 11, 0, TAU));
    if (happy) line(g, [-20, -172, -12, -180, -4, -172], 5, OUT, 0), line(g, [20, -172, 28, -180, 36, -172], 5, OUT, 0);
    else for (const ex of [-12, 28]) { shape(g, '#fff', 3, (c) => c.arc(ex, -174, 11, 0, TAU)); g.fillStyle = OUT; g.beginPath(); g.arc(ex + 4, -169, 5.5, 0, TAU); g.fill(); }
    const b = mad ? 9 : happy ? -5 : ph.v === -1 ? 4 * Math.sin(t * 9) : 0;
    line(g, [-26, -192 - b, 0, -192 + b], 9, '#fff', 4); line(g, [18, -192 + b, 44, -192 - b], 9, '#fff', 4);
    // Mütze
    shape(g, COL.red, 6, (c) => { c.moveTo(-46, -198); c.bezierCurveTo(-34, -262, 20, -272, 48, -248); c.bezierCurveTo(84, -236, 92, -206, 88, -184); c.bezierCurveTo(74, -206, 62, -212, 50, -208); c.lineTo(52, -198); c.closePath(); });
    shape(g, '#ffffff', 5, (c) => c.roundRect(-54, -212, 114, 25, 12)); shape(g, '#ffffff', 5, (c) => c.arc(88, -176, 15, 0, TAU));
    g.restore();
  }
  /** Tafel über der Murmel, mit Arm zu Santa. */
  function board(g, q, ph, sim) {
    const x = q.x - q.dir * 4, y = q.y - 214 - (ph.v >= 0 ? 12 * Math.max(0, 1 - ph.a / 0.15) : 0), sx = q.x + q.dir * 118, sy = q.ramp.at(sx) - 116;
    line(g, [sx, sy, (sx + x) / 2 + q.dir * 26, y + 84, x + q.dir * 14, y + 62], 26, COL.red, 8); shape(g, '#ffffff', 5, (c) => c.arc(x + q.dir * 14, y + 60, 17, 0, TAU));
    line(g, [x, y + 66, x, y + 20], 11, '#8a5530');
    const pop = ph.v >= 0 ? 1 + 0.32 * Math.max(0, 1 - ph.a / 0.18) : 1, w = ph.v === 1 ? 214 : 186, col = ph.v === 0 ? '#1fae58' : ph.v === 1 ? '#e0282c' : '#f7e6c2';
    g.save(); g.translate(x, y - 14); g.scale(pop, pop); g.rotate(ph.v === 1 ? -0.05 * q.dir : 0.03 * Math.sin(sim.t * 3));
    if (ph.v >= 0) { g.shadowColor = ph.v ? COL.bad : COL.good; g.shadowBlur = 34; }
    shape(g, col, 8, (c) => c.roundRect(-w / 2, -52, w, 104, 20)); g.shadowBlur = 0;
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.roundRect(-w / 2 + 8, -44, w - 16, 88, 14); g.stroke();
    if (ph.v >= 0) { (ph.v ? cross : tick)(g, 0, -20, 38, '#ffffff'); A.text(g, ph.v ? 'NAUGHTY' : 'NICE', 0, 36, ph.v ? 40 : 46, { align: 'center', weight: 900, spacing: 1, color: '#ffffff' }); }
    else if (ph.v === -1) { const n = 1 + Math.floor(ph.a * 9) % 3; A.text(g, '?'.repeat(n), 0, 28, 84, { align: 'center', weight: 900, spacing: 0, color: '#7a3a22' }); }
    else A.text(g, 'NEXT!', 0, 17, 50, { align: 'center', weight: 900, spacing: 1, color: '#7a3a22' });
    g.restore();
  }
  function gateBack(g, sim, q, gi, ph) {
    // Lichtkegel auf die Murmel, am letzten Tor kräftiger
    const y = q.y, col = ph.v === 0 ? '80,255,140' : ph.v === 1 ? '255,80,60' : '255,236,170', a = ph.v === -2 ? 0.1 : 0.34, gr = g.createLinearGradient(0, y - 260, 0, y);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},${a * 0.35})`); g.fillStyle = gr;
    g.beginPath(); g.moveTo(q.x - 24, y - 200); g.lineTo(q.x + 24, y - 200); g.lineTo(q.x + 78, y); g.lineTo(q.x - 78, y); g.closePath(); g.fill();
    // Podest-Platte, auf der geprüft wird
    shape(g, ph.v === 0 ? COL.good : ph.v === 1 ? COL.bad : COL.gold, 6, (c) => c.roundRect(q.x - 44, y + 12, 88, 18, 8));
  }
  /** Ziel hinter der letzten Kontrolle und der Boden der Werkstatt. */
  function room(g, sim) {
    const N = EBS.KnockoutNaughty, q = N.LAST, W = N.W, fy = q.yb + 330, t = sim.t;
    const fl = g.createLinearGradient(0, fy, 0, fy + 600); fl.addColorStop(0, '#b5622f'); fl.addColorStop(1, '#6b2f1c'); g.fillStyle = fl; g.fillRect(-400, fy, W + 800, 1200);
    g.fillStyle = 'rgba(60,18,8,0.35)'; for (let i = 0; i < 9; i++) g.fillRect(-400, fy + 14 * i * (i + 3), W + 800, 4);
    shape(g, '#c4303c', 6, (c) => c.ellipse(W / 2, fy + 120, 440, 62, 0, 0, TAU)); g.lineWidth = 6; g.strokeStyle = '#ffe3a0'; g.beginPath(); g.ellipse(W / 2, fy + 120, 404, 48, 0, 0, TAU); g.stroke();
    // Kohlekiste links, Geschenkberg rechts
    const cx = 215, cy = fy + 90;
    for (let i = 0; i < 9; i++) coal(g, cx - 92 + 46 * (i % 5) + (i > 4 ? 24 : 0), cy - 148 - (i > 4 ? 34 : 0), 32, i);
    shape(g, '#7a4426', 7, (c) => c.roundRect(cx - 135, cy - 140, 270, 150, 10)); g.fillStyle = 'rgba(40,10,5,0.35)'; for (let i = 1; i < 4; i++) g.fillRect(cx - 135, cy - 140 + i * 37, 270, 5);
    A.text(g, 'COAL', cx, cy - 46, 64, { align: 'center', weight: 900, spacing: 4, color: '#ffe3a0' });
    [[640, 62, 0], [900, 66, 2], [770, 76, 3], [700, 46, 1, 128], [846, 48, 4, 126], [772, 40, 0, 205]].forEach(([x, s, c, up = 0]) => gift(g, x, fy + 96 - up, s, BULB[c], c === 2 ? COL.red : '#fff6da'));
    // Tor NICE LIST am Ziel
    const x = N.FX, y = q.at(x), pulse = 0.5 + 0.5 * Math.sin(t * 5);
    for (const k of [-1, 1]) line(g, [x + k * 74, q.at(x + k * 74) - 4, x + k * 74, y - 176], 16, k < 0 ? '#fffaf2' : COL.red, 7);
    shape(g, '#1fae58', 7, (c) => c.roundRect(x - 82, y - 250, 220, 78, 18));
    g.lineWidth = 4; g.strokeStyle = `rgba(255,226,122,${(0.5 + 0.5 * pulse).toFixed(2)})`; g.beginPath(); g.roundRect(x - 74, y - 242, 204, 62, 13); g.stroke();
    A.text(g, 'NICE LIST', x + 28, y - 197, 36, { align: 'center', weight: 900, spacing: 1, color: '#ffffff' });
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : COL.gold; g.globalAlpha = 0.85; g.fillRect(x - 9 + (i % 2) * 9, y - 14 - (i + 1) * 24, 9, 24); } g.globalAlpha = 1;
  }
  function coal(g, x, y, r, k, eyes) {
    shape(g, '#2e2a33', 5, (c) => { for (let i = 0; i < 9; i++) { const a = TAU * i / 9, q = r * (0.86 + 0.26 * H(i, k)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); });
    g.fillStyle = '#565062'; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.3); g.lineTo(x - r * 0.1, y - r * 0.72); g.lineTo(x + r * 0.2, y - r * 0.4); g.lineTo(x - r * 0.2, y - r * 0.1); g.closePath(); g.fill();
    if (eyes) for (const e of [-0.3, 0.32]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + e * r, y - r * 0.05, r * 0.22, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + e * r, y + r * 0.03, r * 0.11, 0, TAU); g.fill(); }
  }

  function back(g, sim, v) {
    const N = EBS.KnockoutNaughty, el = sim.stage.elements.find((e) => e.type === 'judge'); g.save();
    if (v.y1 > N.LAST.ya - 100) room(g, sim);
    N.GATES.forEach((q, gi) => { if (q.y < v.y0 - 100 || q.y - 400 > v.y1) return; const ph = phase(el, sim, gi); gateBack(g, sim, q, gi, ph); santa(g, q, ph, sim, gi); });
    g.restore();
  }

  // ------------------------------------------------------------------ vor den Murmeln
  function front(g, sim) {
    const N = EBS.KnockoutNaughty, el = sim.stage.elements.find((e) => e.type === 'judge'), r = sim.r, t = sim.t; if (!el) return;
    g.save();
    // Heiligenschein für alle, die eine Kontrolle bestanden haben
    for (const u of sim.runners) {
      if (u.out || !u.pm.active) continue; let a = -1; for (let k = 0; k < el.n; k++) if (el['er' + k] === u.rid && a < 0) a = t - el['et' + k];
      if (a < 0) continue; const k = Math.min(1, a / 0.2), y = u.pm.y - r * 1.42 - 14 * (1 - k); g.save(); g.globalAlpha = k; g.shadowColor = COL.gold; g.shadowBlur = 16;
      g.lineWidth = 9; g.strokeStyle = '#8a5a10'; g.beginPath(); g.ellipse(u.pm.x, y, r * 0.68, r * 0.24, 0, 0, TAU); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffe27a'; g.stroke(); g.restore();
    }
    N.GATES.forEach((q, gi) => { const cy = sim.cam.y; if (Math.abs(q.y - cy) < 1300) board(g, q, phase(el, sim, gi), sim); });
    for (let k = 0; k < el.n; k++) {
      const a = t - el['et' + k], q = N.GATES[el['eg' + k]], v = el['ev' + k]; if (a > 1.7) continue; const y0 = q.y - r;
      if (v === 1) {
        // Puff, dann fällt die Kohle vor der Bahn aus dem Bild
        const d = H(k, 5) < 0.5 ? -1 : 1, x = q.x + d * 90 * a, y = y0 - 520 * a + 1500 * a * a;
        g.save(); g.translate(x, y); g.rotate(d * a * 5); coal(g, 0, 0, r * (1.05 + 0.35 * Math.min(1, a)), k, true); g.restore();
        if (a < 0.55) for (let i = 0; i < 11; i++) { const an = TAU * i / 11, dd = 20 + 90 * (1 - (1 - a / 0.55) ** 2); g.fillStyle = `rgba(60,50,62,${(0.75 * (1 - a / 0.55)).toFixed(2)})`; g.beginPath(); g.arc(q.x + Math.cos(an) * dd, y0 + Math.sin(an) * dd * 0.8, 24 * (0.6 + 0.6 * H(i, k)), 0, TAU); g.fill(); }
      } else if (a < 0.6) {
        g.fillStyle = '#fff3a8'; for (let i = 0; i < 9; i++) { const an = TAU * i / 9 + k, dd = 34 + 80 * a, s = 13 * (1 - a / 0.6); g.save(); g.translate(q.x + Math.cos(an) * dd, y0 + Math.sin(an) * dd); g.rotate(an); g.beginPath(); g.moveTo(-s, 0); g.lineTo(0, -s * 0.35); g.lineTo(s, 0); g.lineTo(0, s * 0.35); g.closePath(); g.fill(); g.restore(); }
      }
    }
    // Bestechung: Der Keks fliegt von der Murmel in Santas Mund
    if (el.cr >= 0 && el.cv === 2) {
      const q = N.GATES[el.cg], a = t - el.ct - 0.4 - 0.12, sx = q.x + q.dir * 200, sy = q.ramp.at(sx) - 160;
      if (a > 0) { const p = smooth((a - 0.3) / 0.38), pop = Math.min(1, a / 0.12); if (p < 1) cookie(g, q.x - q.dir * 10 + (sx - q.x + q.dir * 10) * p, y(q, r) + (sy - y(q, r)) * p - 150 * Math.sin(Math.PI * p), 36 * pop); }
      if (a > 0.66) { g.fillStyle = '#d99a4e'; for (let i = 0; i < 10; i++) { const w = a - 0.66; g.globalAlpha = Math.max(0, 1 - w / 0.45); g.fillRect(sx + (H(i, 1) - 0.5) * 260 * w, sy + (H(i, 6) - 0.6) * 160 * w + 500 * w * w, 9, 9); } g.globalAlpha = 1; }
    }
    g.restore();
  }
  const y = (q, r) => q.y - 2 * r - 44;

  // ------------------------------------------------------------------ Texte
  function overlay(P, g) { g.save(); try { texts(P, g); } finally { g.restore(); } }
  function texts(P, g) {
    const sim = P.sim, W = sim.W, Hh = sim.H, cam = sim.cam, t = sim.t, SF = EBS.KnockoutHunt.SAFE, sw = W - SF.right, el = sim.stage.elements.find((e) => e.type === 'judge');
    if (t < 2.7) {
      const k = fade(t + 0.01, 0.01, 2.2, 0.4), y0 = 330;
      A.text(g, 'NAUGHTY', W / 2, y0, 150, { align: 'center', weight: 900, spacing: 2, outline: true, color: '#ff6a5c', alpha: k });
      A.text(g, 'OR NICE?', W / 2, y0 + 136, 150, { align: 'center', weight: 900, spacing: 2, outline: true, color: '#6dff9c', alpha: k });
    }
    const win = sim.winnerT >= 0 ? Math.max(0, 1 - (t - sim.winnerT) / 0.3) : 1, X = (x) => W / 2 + (x - cam.x) * cam.z, Y = (y1) => Hh / 2 + (y1 - cam.y) * cam.z;
    for (let k = Math.max(0, el.n - 2); k < el.n; k++) {
      const v = el['ev' + k], a = t - el['et' + k], q = EBS.KnockoutNaughty.GATES[el['eg' + k]]; if (v === 0) continue;
      const al = fade(a, 0.08, v === 2 ? 1.3 : 0.95, 0.3) * win; if (al <= 0) continue;
      P.outTag(g, sim.roster[el['er' + k]], v === 2 ? 'BRIBED SANTA!' : 'TURNED INTO COAL', X(q.x), clamp(Y(q.y) + 150, 560, Hh - SF.bottom - 10), al, false, v === 2 ? COL.gold : COL.bad);
    }
    if (sim.winnerT >= 0 && sim.winner >= 0) {
      const a = t - sim.winnerT, k = fade(a, 0.15, 99, 0.3), pop = 1 + 0.3 * Math.max(0, 1 - a / 0.25), y0 = 400, br = sim.winner === el.br;
      A.text(g, sim.roster[sim.winner].name, W / 2, y0, 170 * pop, { align: 'center', weight: 900, spacing: 3, outline: true, alpha: k, color: '#ffffff', max: W * 0.86 });
      A.text(g, br ? 'WINS WITH A COOKIE!' : 'IS THE NICE ONE!', W / 2, y0 + 104, 86, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: k, color: '#ffe27a', max: sw * 0.94 });
    }
  }
  EBS.KnockoutNaughtyArt = { install, back, front, overlay, shape, line, gift };
})(typeof window !== 'undefined' ? window : globalThis);
