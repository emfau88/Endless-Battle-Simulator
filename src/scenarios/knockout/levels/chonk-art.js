/* Marble Knockout · CAN CHONK FIT THROUGH?, Zeichnung (levels/chonk.js, 30.12.2026).
 *
 * Ein Haus im Schnitt: Wohnzimmer, Backstube, Bad mit Glasrohr, Nudelküche, Käsekeller, Schlafzimmer. Räume (hinten) und
 * Böden (vorn) sind zwei feste Bilder in ganzer Haushöhe, sie wiederholen sich alle P Pixel.
 * CHONK fließt: Aus dem Umriss wird je Zeile links, rechts und die Fläche darüber bestimmt. Fell, Halsband, Pfoten, Ohren
 * und Gesicht hängen an dieser Flächen-Höhe und rutschen so mit durch das Loch; wird er lang, bleibt der Kopf oben.
 * PIP (mit Prüfhelm) schaut im ersten Raum zu und springt ihm beim Mauseloch auf den Kopf, die Maus hält „NOPE“ hoch und
 * schläft später in seinem Bett. Alles Wichtige liegt oberhalb von y 1440 (darunter liegt in Shorts der Titel).
 *
 * Zeit tau: läuft mit; nach dem Reißen des Kartons zählt sie auf null zu, damit letztes und erstes Bild gleich sind.
 * Liest nur Zustand, Meldungen und Zeit (Seek-Regel); Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#3a1a3c', LINE = '#4a2f3c', CREAM = '#fff0dc', FURB = '#ff9a35', FURD = '#54404c', R = 200, CX = 540;
  const PIP = { name: 'PIP', color: '#ffc861', cm: { name: 'PIP', color: '#ffc861' } };
  const PC = { 75: '#59e08a', 55: '#c6ee4e', 40: '#ffd83a', 25: '#ff9f36', 10: '#ff4a5a' };
  let A = null, still = null;                                                // Bilder-Vorrat: hängt nur am Maßstab
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const mod1 = (v) => ((v % 1) + 1) % 1;
  const H = (a, b) => A.hash(a, b);
  const X = () => EBS.KnockoutChonk;
  const elOf = (sim) => sim.stage.elements.find((e) => e.type === 'chonk');
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  function shape(g, fill, w, draw, line = OUT) { g.beginPath(); draw(g); if (w) { g.lineWidth = w; g.strokeStyle = line; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }
  const lin = (g, x0, y0, x1, y1, ...st) => { const c = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, q]) => c.addColorStop(p, q)); return c; };
  const rad = (g, x, y, r0, r1, ...st) => { const c = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([p, q]) => c.addColorStop(p, q)); return c; };
  const ell = (x, y, a, b, rot = 0) => (z) => z.ellipse(x, y, a, b, rot, 0, TAU), rr = (x, y, w, h, r) => (z) => z.roundRect(x, y, w, h, r);
  const poly = (P) => (z) => { P.forEach(([x, y], i) => z[i ? 'lineTo' : 'moveTo'](x, y)); z.closePath(); };
  function letters(g, s, x, y, size, fill, o = {}) {
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.font = `900 ${size}px ${A.S.font}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = (o.sp || 0) + 'px';
    if (o.max) { const m = g.measureText(s).width; if (m > o.max) g.scale(o.max / m, o.max / m); }
    g.lineJoin = 'round'; const w = o.w === undefined ? size * 0.24 : o.w; if (w) { g.lineWidth = w; g.strokeStyle = o.line || OUT; g.strokeText(s, 0, size * 0.06 + (o.drop === undefined ? size * 0.07 : o.drop)); g.strokeText(s, 0, size * 0.06); }
    g.fillStyle = fill; g.fillText(s, 0, size * 0.06); g.restore();
  }
  function install(art) {
    if (A) return;
    A = art; EBS.KnockoutTugwarArt.install(art);
    A.LOOKS.chonkhouse = { S: { vignette: 'rgba(60,20,70,0.12)', marbleShadow: 'rgba(70,30,40,0.35)' }, depth: [[0, '#2fcdb8'], [1, '#1ba597']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {} };
    A.LOOKS.chonkhouseHoch = A.LOOKS.chonkhouse;
  }

  // ------------------------------------------------------------------ Räume (hinteres festes Bild, Weltmaß)
  function wall(g, y0, y1, a, b) { g.fillStyle = lin(g, 0, y0, 0, y1, [0, a], [1, b]); g.fillRect(-20, y0, 1120, y1 - y0); }
  /** Schatten der Decke und Licht in der Mitte: gibt jedem Raum Tiefe. */
  function mood(g, y0, y1, glow = 'rgba(255,255,235,0.42)') {
    const my = lerp(y0, y1, 0.62); g.save(); g.beginPath(); g.rect(-20, y0, 1120, y1 - y0); g.clip(); g.fillStyle = rad(g, CX, my, 40, 640, [0, glow], [1, 'rgba(255,255,235,0)']); g.fillRect(-20, y0, 1120, y1 - y0);
    g.fillStyle = lin(g, 0, y0, 0, y0 + 110, [0, 'rgba(40,8,60,0.42)'], [1, 'rgba(40,8,60,0)']); g.fillRect(-20, y0, 1120, 110); g.fillStyle = lin(g, 0, y1 - 90, 0, y1, [0, 'rgba(40,8,60,0)'], [1, 'rgba(40,8,60,0.2)']); g.fillRect(-20, y1 - 90, 1120, 90); g.restore();
  }
  function skirting(g, y, c) { shape(g, c, 8, (z) => z.rect(-30, y - 44, 1140, 60)); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(-20, y - 38, 1120, 8); }
  function frame(g, x, y, w, h, c, draw, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(30,6,50,0.25)'; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 14, w, h, 14); g.fill(); shape(g, c, 9, rr(-w / 2, -h / 2, w, h, 14)); shape(g, '#fff8ea', 6, rr(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36, 6)); draw(); g.restore(); }
  function fish(g, x, y, r, c, o = {}) { g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.f) g.scale(-1, 1); shape(g, c, r * 0.14, (z) => { z.moveTo(-r, 0); z.quadraticCurveTo(-r * 0.2, -r * 0.8, r * 0.6, 0); z.lineTo(r * 1.15, -r * 0.46); z.lineTo(r * 1.0, 0); z.lineTo(r * 1.15, r * 0.46); z.lineTo(r * 0.6, 0); z.quadraticCurveTo(-r * 0.2, r * 0.8, -r, 0); z.closePath(); }, o.line || OUT); shape(g, '#ffffff', r * 0.08, ell(-r * 0.56, -r * 0.08, r * 0.15, r * 0.15), o.line || OUT); g.restore(); }
  function plant(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); for (const [a, l, c] of [[-0.95, 150, '#1f9a58'], [0.95, 150, '#1f9a58'], [-0.5, 190, '#36c46e'], [0.55, 185, '#36c46e'], [0.02, 215, '#5fe08a']]) { g.save(); g.translate(0, -70); g.rotate(a); shape(g, c, 9, (z) => { z.moveTo(-10, 0); z.bezierCurveTo(-52, -l * 0.4, -30, -l * 0.8, 0, -l); z.bezierCurveTo(30, -l * 0.8, 52, -l * 0.4, 10, 0); z.closePath(); }); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, -l * 0.8); g.stroke(); g.restore(); } shape(g, lin(g, -60, 0, 60, 0, [0, '#ff8a5a'], [1, '#e8553a']), 9, poly([[-58, -84], [58, -84], [42, 0], [-42, 0]])); shape(g, '#ffa074', 9, rr(-66, -98, 132, 30, 8)); g.restore(); }

  function room1(g) {
    const y0 = -220, y1 = 900; wall(g, y0, y1, '#3fdcc6', '#1fb7a8'); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let i = 0; i < 7; i++) g.fillRect(-20 + i * 168, y0, 84, y1 - y0);
    g.fillStyle = 'rgba(255,255,255,0.26)'; for (let i = 0; i < 7; i++) for (let j = -1; j < 6; j++) { const x = 106 + i * 168, y = 30 + j * 170; g.beginPath(); g.ellipse(x, y, 17, 14, 0, 0, TAU); g.fill(); for (const [a, b] of [[-19, -15], [-7, -25], [8, -25], [20, -15]]) { g.beginPath(); g.arc(x + a, y + b, 6.5, 0, TAU); g.fill(); } }      // Pfotentapete
    mood(g, y0, y1); letters(g, 'CAN CHONK', CX, 118, 126, '#ffffff', { max: 780, w: 32, rot: -0.02 }); letters(g, 'FIT THROUGH?', CX, 240, 126, '#ffe13a', { max: 850, w: 32, rot: -0.02 });
    frame(g, 118, 520, 176, 150, '#ffb52e', () => fish(g, 0, 2, 50, '#ff7d5a'), -0.05); frame(g, 962, 520, 176, 150, '#ff7ab0', () => { shape(g, '#ffd94a', 7, poly([[-50, 34], [50, 34], [50, -4], [-50, -36]])); for (const [x, y, r] of [[-22, 12, 9], [18, 14, 12], [30, -2, 0]]) if (r) shape(g, '#e8a51e', 0, ell(x, y, r, r)); }, 0.04);
    skirting(g, y1, '#fff6e4'); plant(g, 968, y1, 0.95);
  }
  function cup(g, x, y, c, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); shape(g, '#ffe9c8', 8, poly([[-34, 0], [-46, -54], [46, -54], [34, 0]])); g.strokeStyle = 'rgba(190,90,60,0.4)'; g.lineWidth = 5; for (const q of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(q * 60, -4); g.lineTo(q * 80, -48); g.stroke(); } for (const [w, h] of [[56, -60], [41, -86], [24, -108]]) shape(g, c, 8, ell(0, h, w, 21)); shape(g, 'rgba(255,255,255,0.65)', 0, ell(-20, -66, 14, 6, -0.3)); shape(g, '#ff3350', 7, ell(0, -132, 14, 14)); g.restore(); }
  function room2(g) {
    const y0 = 1010, y1 = 1730; wall(g, y0, y1, '#ff9fc4', '#ff7aae'); g.fillStyle = 'rgba(255,255,255,0.3)'; for (let y = 0; y < 11; y++) for (let x = 0; x < 14; x++) { g.beginPath(); g.arc(20 + x * 84 + (y % 2) * 42, y0 + 30 + y * 68, 13, 0, TAU); g.fill(); }
    mood(g, y0, y1); for (let i = 0; i < 12; i++) { const x = i * 98 - 44, q = x + 45, y = y0 + 40 + 46 * Math.sin((q / 1080) * Math.PI); shape(g, ['#ffe13a', '#4fd8ff', '#ffffff', '#8b6bff'][i % 4], 7, poly([[x, y], [x + 90, y], [x + 45, y + 78]])); }
    for (const [x0, x1, L] of [[-30, 268, [[64, '#8ff0d8'], [190, '#ffe37a']]], [812, 1110, [[890, '#b79cff'], [1012, '#ff8fb4']]]]) { shape(g, '#fff6ea', 9, rr(x0, y0 + 372, x1 - x0, 30, 8)); g.fillStyle = 'rgba(120,10,70,0.18)'; g.fillRect(Math.max(-20, x0 + 6), y0 + 408, x1 - x0 - 12, 16); for (const [x, c] of L) cup(g, x, y0 + 372, c, 1.02); }
    skirting(g, y1, '#fff6e4');
  }
  function duck(g, x, y, k, f = 1) { g.save(); g.translate(x, y); g.scale(k * f, k); shape(g, '#ffd52e', 10, (z) => { z.moveTo(-70, -34); z.quadraticCurveTo(-92, -78, -58, -70); z.quadraticCurveTo(-20, -48, 2, -66); z.bezierCurveTo(-28, -140, 74, -150, 62, -78); z.bezierCurveTo(74, -30, 56, 0, 0, 0); z.quadraticCurveTo(-52, 0, -70, -34); z.closePath(); }); shape(g, '#ff8a2a', 8, (z) => { z.moveTo(58, -92); z.quadraticCurveTo(98, -92, 96, -78); z.quadraticCurveTo(80, -66, 58, -72); z.closePath(); }); shape(g, OUT, 0, ell(36, -94, 8, 11)); shape(g, '#ffffff', 0, ell(33, -98, 3.5, 3.5)); g.strokeStyle = '#e8a51e'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(-14, -40, 24, 0.2, 2.2); g.stroke(); shape(g, 'rgba(255,255,255,0.7)', 0, ell(8, -114, 11, 6, -0.5)); g.restore(); }
  function bubbleAt(g, x, y, r, a = 1) { g.save(); g.globalAlpha *= a; shape(g, 'rgba(255,255,255,0.28)', Math.max(3, r * 0.13), ell(x, y, r, r), 'rgba(255,255,255,0.9)'); shape(g, '#ffffff', 0, ell(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.15, -0.7)); g.restore(); }
  function room3(g) {
    const y0 = 1890, y1 = 2600; wall(g, y0, y1, '#7fdcff', '#46bdf6'); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 7; for (let y = y0 + 20; y < y1; y += 96) { g.beginPath(); g.moveTo(-20, y); g.lineTo(1100, y); g.stroke(); } for (let r = 0, y = y0 - 76; y < y1; y += 96, r++) for (let x = (r % 2) * 80 - 60; x < 1100; x += 160) { g.beginPath(); g.moveTo(x, Math.max(y0, y)); g.lineTo(x, Math.min(y1, y + 96)); g.stroke(); if (H(x, r) > 0.86) { g.fillStyle = 'rgba(20,90,200,0.14)'; g.fillRect(x + 5, Math.max(y0, y + 5), 150, 86); } }
    mood(g, y0, y1); frame(g, 142, 2196, 190, 230, '#ffffff', () => { shape(g, lin(g, -60, -90, 60, 90, [0, '#d9f6ff'], [0.5, '#a9e4ff'], [1, '#e9fbff']), 0, rr(-77, -97, 154, 194, 6)); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(-50, 90); g.lineTo(26, -90); g.lineTo(52, -90); g.lineTo(-24, 90); g.fill(); });
    g.lineCap = 'round'; for (const [w, c] of [[40, OUT], [24, '#e9eef6']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(1100, 2010); g.lineTo(960, 2010); g.quadraticCurveTo(916, 2010, 916, 2056); g.stroke(); } shape(g, '#ffffff', 9, (z) => { z.moveTo(850, 2112); z.quadraticCurveTo(916, 2016, 982, 2112); z.closePath(); }); for (let i = 0; i < 9; i++) shape(g, 'rgba(255,255,255,0.9)', 0, ell(866 + i * 12.5, 2140 + 60 * H(i, 3) + (i % 3) * 60, 5, 17));
    for (let i = 0; i < 9; i++) bubbleAt(g, 40 + 1000 * H(i, 71), 2330 + 210 * H(i, 72), 14 + 26 * H(i, 73)); skirting(g, y1, '#ffffff'); duck(g, 176, y1, 1.02); duck(g, 942, y1, 0.8, -1);
    // Rohrkeller unter dem Bad
    const z0 = 2700, z1 = 3170; wall(g, z0, z1, '#3f63e6', '#2c46b8'); g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 6; for (let y = z0 + 60; y < z1; y += 78) { g.beginPath(); g.moveTo(-20, y); g.lineTo(1100, y); g.stroke(); } mood(g, z0, z1, 'rgba(190,220,255,0.3)');
    for (const [P, c] of [[[[-30, 2830], [150, 2830], [150, 3060], [320, 3060], [320, 3200]], '#ff8f5a'], [[[1110, 2800], [900, 2800], [900, 2990], [740, 2990], [740, 3200]], '#ffc23a'], [[[1110, 3090], [960, 3090], [960, 3200]], '#45d6b8']]) { g.lineJoin = 'round'; for (const [w, col, o] of [[58, OUT, 0], [42, c, 0], [10, 'rgba(255,255,255,0.55)', -9]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + o, y + o)); g.stroke(); } for (const [x, y] of P.slice(1, -1)) shape(g, mix(c, '#ffffff', 0.25), 8, rr(x - 34, y - 34, 68, 68, 14)); }
    shape(g, '#ffffff', 10, ell(216, 2900, 56, 56)); g.strokeStyle = '#ff4a5a'; g.lineWidth = 9; g.beginPath(); g.arc(216, 2900, 40, -0.9, 0.5); g.stroke(); g.strokeStyle = OUT; g.lineWidth = 9; g.beginPath(); g.moveTo(216, 2900); g.lineTo(244, 2876); g.stroke();
  }
  function room4(g) {
    const y0 = 3170, y1 = 3830; wall(g, y0, y1, '#ffb347', '#ff8f3c'); for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) { g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.15)' : 'rgba(200,50,10,0.09)'; g.fillRect(-20 + x * 88, y0 + y * 88, 88, 88); } mood(g, y0, y1);
    g.lineCap = 'round'; g.lineWidth = 26; g.strokeStyle = OUT; g.beginPath(); g.moveTo(-20, y0 + 96); g.lineTo(1100, y0 + 96); g.stroke(); g.lineWidth = 12; g.strokeStyle = '#ffe9c8'; g.stroke();
    for (const [x, r, c, l] of [[92, 66, '#e8434e', 120], [262, 48, '#48515f', 90], [842, 50, '#2fb98f', 96], [998, 68, '#48515f', 126]]) { const y = y0 + 96; g.lineWidth = 24; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); g.lineWidth = 11; g.strokeStyle = '#c98a4a'; g.stroke(); shape(g, c, 9, ell(x, y + l + r, r, r)); shape(g, mix(c, '#ffffff', 0.2), 0, ell(x, y + l + r, r * 0.72, r * 0.72)); shape(g, 'rgba(255,255,255,0.6)', 0, ell(x - r * 0.3, y + l + r * 0.62, r * 0.24, r * 0.1, -0.6)); }
    skirting(g, y1 + 20, '#fff6e4');
    // Glas mit Spaghetti, Tomaten, Mehl
    g.save(); g.translate(112, 3852); for (let i = 0; i < 9; i++) shape(g, '#ffe28a', 5, rr(-42 + i * 9.4, -236 - 16 * H(i, 4), 8, 230, 3), '#d9962a'); shape(g, 'rgba(255,255,255,0.32)', 8, rr(-56, -186, 112, 186, 16)); shape(g, '#e8434e', 7, rr(-46, -116, 92, 56, 8)); letters(g, 'PASTA', 0, -90, 25, '#ffffff', { w: 0 }); g.restore();
    for (const [x, r] of [[916, 42], [992, 48]]) { shape(g, '#ff4a3c', 9, ell(x, 3850 - r, r * 1.08, r)); shape(g, '#35b45c', 6, (z) => { for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 7 : 25; z.lineTo(x + q * Math.cos(a), 3850 - 1.86 * r + q * 0.5 * Math.sin(a)); } z.closePath(); }); shape(g, 'rgba(255,255,255,0.75)', 0, ell(x - r * 0.42, 3850 - r * 1.35, 10, 6, -0.6)); }
  }
  function room5(g) {
    const y0 = 4090, y1 = 4760; wall(g, y0, y1, '#8a62ee', '#6a45d2'); for (let r = 0, y = y0; y < y1; y += 74, r++) for (let x = (r % 2) * 70 - 90; x < 1100; x += 140) { const q = H(x + 3, r + 9); if (q > 0.45) shape(g, q > 0.8 ? 'rgba(255,255,255,0.13)' : 'rgba(30,0,90,0.13)', 0, rr(x + 5, y + 5, 130, 64, 12)); } mood(g, y0, y1, 'rgba(225,200,255,0.42)');
    shape(g, '#251355', 12, rr(56, 4222, 196, 222, [98, 98, 14, 14]), '#ffd98a'); for (let i = 0; i < 8; i++) shape(g, '#ffffff', 0, ell(76 + 156 * H(i, 21), 4260 + 160 * H(i, 22), 3.5, 3.5)); shape(g, '#fff0a8', 0, ell(160, 4316, 42, 42)); shape(g, '#251355', 0, ell(178, 4304, 36, 36)); g.lineWidth = 9; g.strokeStyle = '#ffd98a'; g.beginPath(); g.moveTo(56, 4350); g.lineTo(252, 4350); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2; g.beginPath(); g.moveTo(1084, y0); g.lineTo(1084 + 230 * Math.cos(a), y0 + 230 * Math.sin(a)); g.stroke(); } for (const r of [70, 125, 185]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2, b = a + Math.PI / 8, c = a + Math.PI / 4 * 0.5 * 2; if (!i) g.moveTo(1084 + r * Math.cos(a), y0 + r * Math.sin(a)); g.quadraticCurveTo(1084 + r * 0.86 * Math.cos(b), y0 + r * 0.86 * Math.sin(b), 1084 + r * Math.cos(a + Math.PI / 8 * 2 * 0.5 * 2 / 2), y0 + r * Math.sin(a + Math.PI / 8)); void c; } g.stroke(); }
    g.translate(0, -108); shape(g, '#c98a4a', 9, rr(806, 4400, 320, 30, 8)); for (const [x, w, h] of [[868, 96, 62], [1000, 120, 84]]) { shape(g, '#ffd23a', 8, (z) => { z.moveTo(x - w / 2, 4396); z.lineTo(x - w / 2, 4396 - h * 0.5); z.quadraticCurveTo(x, 4396 - h * 1.3, x + w / 2, 4396 - h * 0.5); z.lineTo(x + w / 2, 4396); z.closePath(); }); shape(g, '#e8a51e', 0, ell(x - 14, 4396 - h * 0.32, 11, 9)); shape(g, '#e8a51e', 0, ell(x + 22, 4396 - h * 0.6, 8, 7)); } g.translate(0, 108);
  }
  function mouseHead(g, x, y, r, o = {}) {
    const c = '#b9b4c9'; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); for (const s of [-1, 1]) { shape(g, c, r * 0.16, ell(s * r * 0.78, -r * 0.82, r * 0.52, r * 0.52)); shape(g, '#ffb0c4', 0, ell(s * r * 0.78, -r * 0.8, r * 0.32, r * 0.32)); }
    shape(g, lin(g, 0, -r, 0, r, [0, '#d2cede'], [1, '#a19bb6']), r * 0.17, ell(0, 0, r, r * 0.92)); shape(g, 'rgba(255,255,255,0.6)', 0, ell(0, r * 0.46, r * 0.5, r * 0.34));
    if (o.sleep) { g.strokeStyle = OUT; g.lineWidth = r * 0.12; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.36, -r * 0.14, r * 0.2, 0.3, Math.PI - 0.3); g.stroke(); } } else for (const s of [-1, 1]) { shape(g, '#ffffff', r * 0.1, ell(s * r * 0.34, -r * 0.16, r * 0.27, r * (o.fear ? 0.36 : 0.3))); shape(g, '#20122e', 0, ell(s * r * 0.34 + (o.lx || 0) * r * 0.1, -r * 0.16 + (o.ly || 0) * r * 0.13, r * (o.fear ? 0.08 : 0.15), r * (o.fear ? 0.09 : 0.17))); }
    if (o.open) shape(g, '#6d1226', r * 0.09, ell(0, r * 0.62, r * 0.17, r * 0.22)); shape(g, '#ff6f91', r * 0.08, ell(0, r * 0.24, r * 0.15, r * 0.11)); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = r * 0.055; for (const s of [-1, 1]) for (const d of [-0.08, 0.12]) { g.beginPath(); g.moveTo(s * r * 0.3, r * (0.34 + d)); g.lineTo(s * r * 1.15, r * (0.26 + d * 2.2)); g.stroke(); } g.restore();
  }
  function room6(g) {
    const y0 = 4860, y1 = 5630; wall(g, y0, y1, '#ffd27a', '#ffb066'); g.fillStyle = 'rgba(255,255,255,0.3)'; for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const x = 30 + i * 132 + (r % 2) * 66, y = y0 + 60 + r * 86; g.beginPath(); for (let q = 0; q <= 10; q++) { const a = q / 10 * TAU - Math.PI / 2, d = q % 2 ? 7 : 16; g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a)); } g.fill(); } mood(g, y0, y1);
    frame(g, 866, 5072, 330, 190, '#e8434e', () => { letters(g, 'IF I FITS,', 0, -30, 50, '#e8434e', { w: 0, max: 262 }); letters(g, 'I SITS', 0, 32, 58, '#e8434e', { w: 0, max: 262 }); g.setLineDash([9, 8]); g.lineWidth = 4; g.strokeStyle = '#4fb6d8'; g.strokeRect(-138, -68, 276, 136); g.setLineDash([]); }, 0.035);
    skirting(g, y1, '#fff6e4');
    // Das Riesenbett, das er nicht nimmt: Krone, Name, Fischdecke; darin schläft die Maus
    shape(g, lin(g, 0, 5150, 0, 5600, [0, '#ff6f9a'], [1, '#d83a72']), 11, (z) => { z.moveTo(-60, 5620); z.lineTo(-60, 5240); z.quadraticCurveTo(150, 5110, 366, 5240); z.lineTo(366, 5620); z.closePath(); }); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) shape(g, '#b82a5e', 0, ell(10 + i * 64, 5310 + j * 62, 7, 7));
    shape(g, '#ffd23a', 9, poly([[96, 5168], [80, 5086], [122, 5122], [156, 5066], [190, 5122], [232, 5086], [216, 5168]])); letters(g, 'CHONK', 156, 5246, 78, '#ffffff', { max: 300, w: 20 });
    shape(g, '#ffffff', 10, rr(-60, 5334, 330, 120, 54)); mouseHead(g, 118, 5372, 40, { sleep: true, rot: -0.12 }); shape(g, lin(g, 0, 5400, 0, 5630, [0, '#5fc4ff'], [1, '#2f8ff0']), 11, (z) => { z.moveTo(-60, 5424); z.bezierCurveTo(60, 5392, 250, 5392, 384, 5436); z.quadraticCurveTo(414, 5540, 392, 5628); z.lineTo(-60, 5628); z.closePath(); }); shape(g, '#ffffff', 8, (z) => { z.moveTo(-60, 5424); z.bezierCurveTo(60, 5392, 250, 5392, 384, 5436); z.lineTo(390, 5474); z.bezierCurveTo(250, 5430, 60, 5430, -60, 5462); z.closePath(); }); for (const [x, y, f] of [[56, 5530, 0], [186, 5506, 1], [306, 5560, 0]]) fish(g, x, y, 34, '#ffe13a', { f, rot: 0.1 });
    // Kartonklappen hinten
    for (const s of [-1, 1]) shape(g, '#c98d50', 9, poly([[CX + s * 108, 5486], [CX + s * 190, 5450], [CX + s * 196, 5468], [CX + s * 118, 5506]])); shape(g, '#8f5c2e', 9, (z) => z.rect(CX - 118, 5476, 236, 210));
  }

  // ------------------------------------------------------------------ Böden (vorderes festes Bild)
  function half(F, s, o = 6) { const w = F.w - 2 * o, t = F.top, b = F.slab || F.bot, r = Math.min(F.rc, (b - t) / 2 - 1), x = CX + s * w / 2; return (z) => { z.moveTo(CX + s * 580, t); z.lineTo(x + s * r, t); z.quadraticCurveTo(x, t, x, t + r); z.lineTo(x, b - r); z.quadraticCurveTo(x, b, x + s * r, b); z.lineTo(CX + s * 580, b); z.closePath(); }; }
  function plate(g, s, F, y, size) { letters(g, s + '%', 172, y, size, PC[s], { max: 280, w: size * 0.3 }); letters(g, 'OF CHONK', 906, y, size * 0.56, '#ffffff', { max: 280, w: size * 0.2 }); void F; }
  function fronts(g) {
    const FL = X().FL;
    { const F = FL[0]; for (const s of [-1, 1]) { shape(g, null, 14, half(F, s)); g.save(); g.beginPath(); half(F, s)(g); g.clip(); g.fillStyle = lin(g, 0, F.top, 0, F.bot, [0, '#d98d4e'], [1, '#a85a2c']); g.fillRect(-20, F.top, 1120, 120); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,34,10,0.3)'; g.lineWidth = 4; const y = F.top + 22 + i * 11; g.beginPath(); g.moveTo(-20, y); for (let x = 0; x <= 1100; x += 110) g.quadraticCurveTo(x + 55, y + 12 * (H(x, i) - 0.5), x + 110, y); g.stroke(); } g.fillStyle = '#ffc07e'; g.fillRect(-20, F.top, 1120, 15); g.restore(); } plate(g, 75, F, F.top + 60, 92); }
    { const F = FL[1]; for (const s of [-1, 1]) { shape(g, null, 14, half(F, s)); g.save(); g.beginPath(); half(F, s)(g); g.clip(); g.fillStyle = '#ffcf7d'; g.fillRect(-20, F.top, 1120, 170); for (let i = 0; i < 60; i++) shape(g, 'rgba(214,132,40,0.4)', 0, ell(1080 * H(i, 31), F.top + 30 + 130 * H(i, 32), 7, 4)); shape(g, '#fff6ea', 0, (z) => z.rect(-20, F.top + 92, 1120, 13)); shape(g, '#ff4668', 0, (z) => z.rect(-20, F.top + 102, 1120, 13));
      shape(g, '#ff86b6', 0, (z) => { z.moveTo(-20, F.top - 8); z.lineTo(1100, F.top - 8); z.lineTo(1100, F.top + 30); for (let i = 0, x = 1100; x > -40; i++, x -= 54) { const d = 16 + 40 * H(i, 33); z.bezierCurveTo(x - 6, F.top + 36 + d, x - 48, F.top + 36 + d, x - 54, F.top + 30); } z.closePath(); }); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(-20, F.top + 5, 1120, 7); g.restore(); }
      for (let i = 0; i < 44; i++) { const x = 1080 * H(i, 34); if (Math.abs(x - CX) < 140) continue; g.save(); g.translate(x, F.top + 8 + 22 * H(i, 35)); g.rotate(3 * H(i, 36)); g.fillStyle = ['#ffffff', '#4fd8ff', '#ffe13a', '#7b5cff'][i % 4]; g.beginPath(); g.roundRect(-9, -3.5, 18, 7, 3.5); g.fill(); g.restore(); } plate(g, 55, F, F.top + 98, 96); }
    { const F = FL[2]; for (const s of [-1, 1]) { shape(g, null, 14, half(F, s)); g.save(); g.beginPath(); half(F, s)(g); g.clip(); g.fillStyle = '#eafaff'; g.fillRect(-20, F.top, 1120, 110); for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { g.fillStyle = '#4aa9f0'; g.fillRect(-20 + i * 52, F.top + j * 50, 52, 50); } g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-20, F.top, 1120, 10); g.restore(); } plate(g, 40, F, F.top + 54, 90); tube(g, F); }
    { const F = FL[3]; for (const s of [-1, 1]) { const x0 = CX + s * 212, x1 = CX + s * 580; shape(g, null, 14, (z) => z.roundRect(Math.min(x0, x1), 3850, 368, 222, 18)); g.save(); g.beginPath(); g.roundRect(Math.min(x0, x1), 3850, 368, 222, 18); g.clip(); g.fillStyle = lin(g, 0, 3850, 0, 4072, [0, '#ff6a5c'], [0.5, '#e8434e'], [1, '#b3263f']); g.fillRect(-60, 3850, 1200, 222); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-60, 3858, 1200, 10); g.restore(); } letters(g, '25%', 118, 3964, 88, PC[25], { max: 172, w: 26 }); }
    { const F = FL[4]; for (const s of [-1, 1]) { shape(g, null, 14, half(F, s, 3)); g.save(); g.beginPath(); half(F, s, 3)(g); g.clip(); g.fillStyle = lin(g, 0, F.top, 0, F.bot, [0, '#ffdf52'], [1, '#ffb92a']); g.fillRect(-20, F.top, 1120, 110); for (let i = 0; i < 15; i++) { const x = 1080 * (i + H(i, 41)) / 15, y = F.top + 24 + 60 * H(i, 42), r = 8 + 13 * H(i, 43); if (Math.abs(x - CX) < 60) continue; shape(g, '#e8982a', 0, ell(x, y, r * 1.25, r)); shape(g, '#c97a18', 0, ell(x, y - r * 0.3, r, r * 0.6)); } g.fillStyle = 'rgba(255,255,255,0.65)'; g.fillRect(-20, F.top, 1120, 10); g.restore(); } }
    { const F = FL[5]; for (const s of [-1, 1]) { const x0 = CX + s * 112, x1 = CX + s * 580; shape(g, lin(g, 0, 5630, 0, 5690, [0, '#d98d4e'], [1, '#a85a2c']), 14, (z) => z.rect(Math.min(x0, x1), 5630, 468, 60)); g.fillStyle = '#ffc07e'; g.fillRect(Math.min(x0, x1), 5631, 468, 11); }
      const y = F.top, h = F.bot - y; shape(g, lin(g, 0, y, 0, F.bot, [0, '#e8b071'], [1, '#cf9150']), 13, (z) => z.rect(CX - 121, y, 242, h - 2)); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(CX - 116, y + 6, 232, 7); g.fillStyle = 'rgba(120,66,24,0.16)'; for (let i = 0; i < 15; i++) g.fillRect(CX - 112 + i * 16, y + 14, 4, h - 20); letters(g, 'NOT FOR', CX, y + 92, 40, '#8f3f22', { w: 0, max: 200, rot: -0.03 }); letters(g, 'CATS', CX, y + 146, 66, '#8f3f22', { w: 0, max: 200, rot: -0.03 }); }
  }
  /** Glasrohr vor CHONK: Rand, Lichtstreifen, Messingringe. */
  function tube(g, F) {
    const x0 = CX - F.w / 2, x1 = CX + F.w / 2, y0 = F.slab, y1 = F.bot; g.fillStyle = lin(g, x0, 0, x1, 0, [0, 'rgba(190,240,255,0.42)'], [0.22, 'rgba(200,240,255,0.08)'], [0.8, 'rgba(200,240,255,0.06)'], [1, 'rgba(150,210,255,0.4)']); g.fillRect(x0, y0 - 80, F.w, y1 - y0 + 80);
    for (const s of [-1, 1]) { const x = CX + s * (F.w / 2 + 5); g.lineCap = 'butt'; for (const [w, c] of [[24, OUT], [12, '#d6f5ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y0 - 6); g.lineTo(x, y1); g.stroke(); } }
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x0 + 24, y0 + 50); g.lineTo(x0 + 24, y1 - 90); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(x0 + 42, y0 + 80); g.lineTo(x0 + 42, y0 + 250); g.stroke();
    for (const [y, h] of [[y0 - 4, 34], [y1 - 32, 36]]) for (const s of [-1, 1]) shape(g, lin(g, 0, y, 0, y + h, [0, '#ffe58a'], [1, '#e8a01e']), 9, rr(s < 0 ? x0 - 38 : x1 - 2, y, 40, h, 9));
  }
  function stills(g) {
    const k = g.getTransform().a, key = k.toFixed(4); if (still && still.key === key) return; const P = X().P, mk = (draw) => { const c = document.createElement('canvas'); c.width = Math.ceil(1100 * k); c.height = Math.ceil((P + 20) * k); const q = c.getContext('2d'); for (const o of [-P, 0, P]) { q.setTransform(k, 0, 0, k, 10 * k, (230 + o) * k); draw(q); } return c; };
    still = { key, back: mk((q) => { room6(q); room5(q); room4(q); room3(q); room2(q); room1(q); }), front: mk(fronts) };
  }
  function tower(g, c, cam) { const P = X().P; for (const o of [-P, 0, P]) { const y = -230 + o - cam; if (y < 1920 && y + P + 20 > 0) g.drawImage(c, -10, y, 1100, P + 20); } }

  // ------------------------------------------------------------------ Umriss als Zeilen: links, rechts, Fläche darüber
  const K = 96;
  function rows(el) {
    const N = el.px.length, L = new Float64Array(K).fill(1e9), Q = new Float64Array(K).fill(-1e9), cum = new Float64Array(K + 1); let y0 = 1e9, y1 = -1e9; for (const y of el.py) { if (y < y0) y0 = y; if (y > y1) y1 = y; } const dy = (y1 - y0) / K;
    for (let i = 0, j = N - 1; i < N; j = i++) { let ax = el.px[j], ay = el.py[j], bx = el.px[i], by = el.py[i]; if (ay > by) { [ax, bx] = [bx, ax]; [ay, by] = [by, ay]; } for (let k = Math.max(0, Math.ceil((ay - y0) / dy - 0.5)); k < K && y0 + (k + 0.5) * dy <= by; k++) { const u = (y0 + (k + 0.5) * dy - ay) / ((by - ay) || 1), x = ax + (bx - ax) * u; if (x < L[k]) L[k] = x; if (x > Q[k]) Q[k] = x; } }
    for (let k = 0; k < K; k++) { if (L[k] > Q[k]) { L[k] = k ? L[k - 1] : CX; Q[k] = k ? Q[k - 1] : CX; } cum[k + 1] = cum[k] + (Q[k] - L[k]); } const T = cum[K];
    const at = (s) => { const w = clamp(s, 0, 1) * T; let a = 0, b = K; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= w) a = m; else b = m; } const u = (w - cum[a]) / ((cum[a + 1] - cum[a]) || 1), y = y0 + (a + u) * dy, q = clamp(a + u - 0.5, 0, K - 1), i = Math.floor(q), j = Math.min(K - 1, i + 1), f = q - i; return { y, l: L[i] + (L[j] - L[i]) * f, r: Q[i] + (Q[j] - Q[i]) * f }; };
    return { y0, y1, at };
  }
  /** Flächenanteil oberhalb der Höhe Y in der Einheitskugel. */
  const above = (Y) => { const y = clamp(Y, -1, 1); return (y * Math.sqrt(1 - y * y) + Math.asin(y) + Math.PI / 2) / Math.PI; };

  // ------------------------------------------------------------------ Schauspiel
  function scene(sim) {
    const el = elOf(sim), M = X(), end = el.wT >= 0 ? el.wT + M.C.sit + M.C.out + M.LOOP : 1e9, t = sim.t, tau = el.rip >= 0 ? t - end : t, notes = sim.notes.filter((n) => n.kind === 'chonk'), last = (w, s) => { for (let i = notes.length - 1; i >= 0; i--) if (notes[i].what === w && (s === undefined || notes[i].s === s)) return notes[i]; return null; };
    const G = M.GATE[el.pl], ef = M.effort(el, sim, t), S = { sim, el, M, t, tau, end, notes, last, G, st: G ? G.s : 6, ef, since: (w, s) => { const n = last(w, s); return n ? t - n.t : 99; } };
    S.row = rows(el); S.long = clamp(((S.row.y1 - S.row.y0) / (2 * R) - 1.06) / 0.5, 0, 1); S.tl = el.on ? t - el.tE : 0; return S;
  }
  function acting(S) {
    const { el, ef, t, tl } = S, o = { mood: '', mouth: 'line', look: [0, 0.2], brow: 0 };
    if (!el.on) { o.mood = 'fear'; o.mouth = 'open'; o.look = [0, 0.9]; return o; }
    if (el.rip >= 0) { o.mood = 'fear'; o.mouth = 'open'; o.look = [0, 0.5]; return o; }
    if (el.wT >= 0) { const a = t - el.wT; if (a < 0.35) { o.look = [0, 0]; } else if (a < 1.5) { o.mood = 'win'; o.mouth = 'happy'; } else { o.mood = 'sleep'; } return o; }
    if (tl < 0.2 && el.pl !== 3) { o.mood = 'hit'; o.mouth = 'open'; return o; }
    if (el.pl === 5 && el.pT >= 0) { if (el.pL < 0) { o.mood = 'fear'; o.mouth = 'open'; o.look = [0, -1]; } else { o.mood = 'hit'; o.mouth = 'open'; } return o; }
    if (ef.k > 0.12) { o.brow = 1; o.mouth = 'grit'; o.mood = ef.k > 0.7 ? 'hit' : ''; return o; }
    if (el.f > 0.6 && el.pl !== 3) { o.mood = 'fear'; o.mouth = 'open'; o.look = [0, 0.8]; return o; }
    if (el.pl === 0) o.look = [0, 1]; else if (el.pl === 1) { o.mouth = 'happy'; o.look = [tl < 0.8 ? -0.9 : 0.9, 0.3]; } else if (el.pl === 2) o.look = [0, tl < 0.5 ? 1 : 0]; else if (el.pl === 3) { o.look = [0, 0]; }
    else if (el.pl === 4) { o.mood = tl > 0.7 ? 'dizzy' : 'fear'; o.mouth = 'open'; } else if (el.pl === 5) { const n = S.notes.filter((q) => q.what === 'push' && q.s === 4).length; o.look = n === 0 ? [0, 1] : n === 1 ? [0.9, 0.2] : n === 2 ? [-0.9, 0.2] : [0, 0]; if (n > 2) { o.mood = 'sad'; o.mouth = 'sad'; } } else o.look = tl < 0.65 ? [-1, 0.2] : [0, 0.9];
    return o;
  }

  // ------------------------------------------------------------------ CHONK
  function paw(g, x, y, r, rot = 0, toes = 1) { g.save(); g.translate(x, y); g.rotate(rot); shape(g, lin(g, 0, -r, 0, r, [0, '#ffffff'], [1, '#ffe3c6']), r * 0.34, ell(0, 0, r * 1.06, r * 0.86), LINE); if (toes) { g.strokeStyle = LINE; g.lineWidth = r * 0.15; g.lineCap = 'round'; for (const k of [-0.34, 0.34]) { g.beginPath(); g.moveTo(k * r, r * 0.22); g.lineTo(k * r, r * 0.62); g.stroke(); } } g.restore(); }
  function outline(g, el) { const N = el.px.length; g.moveTo((el.px[N - 1] + el.px[0]) / 2, (el.py[N - 1] + el.py[0]) / 2); for (let i = 0; i < N; i++) { const j = (i + 1) % N; g.quadraticCurveTo(el.px[i], el.py[i], (el.px[i] + el.px[j]) / 2, (el.py[i] + el.py[j]) / 2); } g.closePath(); }
  function cat(g, S, o) {
    const { el, row, long, tau, tl, G } = S, T = EBS.KnockoutTugwarArt.parts, B = T.BREED.CHONK, p = 1 + 1.55 * long, warp = (Y) => Math.pow(above(Y), p), on = el.on && el.rip < 0;
    /** Punkt der Einheitskugel (X, Y) auf den Körper. */
    const map = (x, Y) => { const a = row.at(warp(Y)), u = x / Math.sqrt(Math.max(0.04, 1 - Y * Y)); return [(a.l + a.r) / 2 + clamp(u, -1.1, 1.1) * (a.r - a.l) / 2, a.y]; };
    const head = row.at(warp(0.12)), hw = (head.r - head.l) / 2, span = (row.at(warp(0.62)).y - row.at(warp(-0.5)).y) / (1.12 * R), sx = clamp(hw / R, 0.17, 1.12), sy = clamp(clamp(span, sx * 0.72, sx * 2.3), 0.2, 1.12), fx = (head.l + head.r) / 2, es = clamp(Math.sqrt(sx * sy), 0.34, 1.04), air = !el.on || el.rip >= 0;
    const f = el.on && G ? el.f : 0, hang = air ? 1 : el.pl === 3 ? 1 : smooth((f - 0.02) / 0.1) * (G && G.cap ? 0 : 1), kick = on ? S.ef.k : 0, wave = (w, q) => Math.sin(tau * w + q);
    // Schwanz
    { const [x, y] = map(0.86, 0.56), w = 0.35 * wave(5, 0.4), q = clamp(es * 1.05, 0.5, 1); g.lineCap = 'round'; const tip = (c) => { g.beginPath(); g.moveTo(x - 30, y); g.bezierCurveTo(x + 96 * q, y + 34 * q, x + 166 * q, y - (50 - 46 * w) * q, x + (104 + 44 * w) * q, y - (air ? 230 : 168) * q * c); g.stroke(); }; for (const [a, c] of [[104 * q, LINE], [72 * q, CREAM]]) { g.lineWidth = a; g.strokeStyle = c; tip(1); } g.lineWidth = 60 * q; g.strokeStyle = FURB; g.beginPath(); g.moveTo(x + (107 + 42 * w) * q, y - (air ? 206 : 146) * q); g.lineTo(x + (104 + 44 * w) * q, y - (air ? 230 : 168) * q); g.stroke(); g.lineWidth = 15 * q; g.strokeStyle = 'rgba(255,255,255,0.8)'; tip(0.9); }
    // Hinterpfoten baumeln unter dem Bauch
    if (hang > 0.02) for (const s of [-1, 1]) { const a = map(s * 0.4, 0.86), b = map(s * 0.42, 0.97), half1 = Math.abs(a[0] - CX), q = clamp(half1 / 70, 0.34, 1) * hang, kx = kick * 26 * wave(30, s * 1.6) + (air ? 9 * wave(15, s) : 0), ky = 30 * q + (kick * 20 + (air ? 8 : 3)) * wave(air ? 17 : 28, s * 2); g.lineCap = 'round'; for (const [w, c] of [[66 * q, LINE], [40 * q, CREAM]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + kx, b[1] + ky); g.stroke(); } paw(g, b[0] + kx, b[1] + ky + 8 * q, 36 * q, s * -0.12); }
    // Ohren und Backenfell hinter dem Körper
    for (const s of [-1, 1]) { const [x, y] = map(s * 0.6, -0.8), flop = air ? -0.24 + 0.09 * wave(21, s) : 0.12 * (S.ef.k || 0) * wave(40, s) + (o.mood === 'sad' ? 0.42 : 0) + 0.16 * long, c = s < 0 ? FURB : FURD, r = R * es, l = air ? 0.96 : 0.84; g.save(); g.translate(x, y); g.rotate(s * (0.56 + flop)); shape(g, lin(g, 0, -r * 0.7, 0, 0, [0, mix(c, '#2a0a30', 0.12)], [1, mix(c, '#ffffff', 0.12)]), 18 * clamp(es, 0.6, 1), (z) => { z.moveTo(-r * 0.44, r * 0.16); z.quadraticCurveTo(-r * 0.32, -r * l * 0.6, s * r * 0.08, -r * l); z.quadraticCurveTo(r * 0.34, -r * l * 0.55, r * 0.44, r * 0.16); z.closePath(); }, LINE); shape(g, '#ff9db4', 0, (z) => { z.moveTo(-r * 0.23, r * 0.04); z.quadraticCurveTo(-r * 0.17, -r * l * 0.45, s * r * 0.05, -r * l * 0.72); z.quadraticCurveTo(r * 0.2, -r * l * 0.42, r * 0.25, r * 0.04); z.closePath(); }); g.restore(); }
    for (const s of [-1, 1]) { const a = row.at(warp(0.2)), x = s < 0 ? a.l : a.r, r = R * es * clamp(1.25 - 0.9 * long, 0.5, 1); g.save(); g.translate(x, a.y); shape(g, '#fff6ea', 17 * es, (z) => { z.moveTo(-s * r * 0.2, -r * 0.34); z.lineTo(s * r * 0.22, -r * 0.12); z.lineTo(s * r * 0.06, 0); z.lineTo(s * r * 0.3, r * 0.2); z.lineTo(s * r * 0.04, r * 0.24); z.lineTo(s * r * 0.14, r * 0.48); z.lineTo(-s * r * 0.3, r * 0.5); z.closePath(); }, LINE); g.restore(); }
    // Körper: Rand, Fell, Flecken, Bauch, Licht
    g.beginPath(); outline(g, el); g.lineWidth = 18; g.lineJoin = 'round'; g.strokeStyle = LINE; g.stroke(); g.fillStyle = lin(g, 0, row.y0, 0, row.y1, [0, '#fffaf0'], [0.5, CREAM], [1, '#ffdcb8']); g.fill();
    g.save(); g.beginPath(); outline(g, el); g.clip();
    const patch = (c, x, y, a, b, rot = 0) => shape(g, c, 0, (z) => { for (let i = 0; i <= 26; i++) { const q = i / 26 * TAU, u = a * Math.cos(q), v = b * Math.sin(q), X1 = x + u * Math.cos(rot) - v * Math.sin(rot), Y1 = y + u * Math.sin(rot) + v * Math.cos(rot), m = map(X1, clamp(Y1, -0.999, 0.999)); z[i ? 'lineTo' : 'moveTo'](m[0], m[1]); } z.closePath(); });
    patch(FURB, -0.55, -0.46, 0.56, 0.6, 0.5); patch(FURD, 0.68, -0.56, 0.46, 0.5, -0.5); patch(FURB, 0.9, 0.42, 0.34, 0.36); patch(FURD, -0.94, 0.5, 0.28, 0.34); patch('rgba(255,255,255,0.6)', 0, 0.72, 0.42, 0.24); patch(FURB, 0.3, 0.94, 0.2, 0.05);
    g.lineJoin = 'round'; for (const [w, a] of [[120, 0.055], [74, 0.07], [36, 0.09]]) { g.lineWidth = w; g.strokeStyle = `rgba(96,24,70,${a})`; g.beginPath(); outline(g, el); g.stroke(); }
    // Lichtstreifen an der linken Seite, fließt mit
    g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = row.at(lerp(0.1, 0.34, i / 14)), h = (a.r - a.l) / 2; g[i ? 'lineTo' : 'moveTo'](a.l + Math.min(h * 0.5, 40), a.y); } g.stroke(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = row.at(lerp(0.62, 0.86, i / 14)), h = (a.r - a.l) / 2; g[i ? 'lineTo' : 'moveTo'](a.r - Math.min(h * 0.4, 30), a.y); } g.stroke();
    // Halsband mit Fischmarke: rutscht unter das Kinn, wenn er lang wird
    const cs = lerp(0.9, Math.min(0.72, warp(0.62) + 0.1), smooth(long * 1.3)), ca = row.at(cs), cw = (ca.r - ca.l) / 2, cm = (ca.l + ca.r) / 2, sag = clamp(cw * 0.16, 4, 26), ch = clamp(cw * 0.26, 12, 34); for (const [w, c] of [[ch + 16, LINE], [ch, '#d8283c']]) { g.lineCap = 'butt'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(ca.l - 14, ca.y - sag); g.quadraticCurveTo(cm, ca.y + sag * 1.4, ca.r + 14, ca.y - sag); g.stroke(); }
    g.restore(); { const r = clamp(cw * 0.2, 9, 27); shape(g, '#ffd23a', r * 0.5, ell(cm, ca.y + sag * 0.3 + ch * 0.7, r, r), LINE); fish(g, cm - r * 0.08, ca.y + sag * 0.3 + ch * 0.7, r * 0.48, '#b8741a', { line: '#b8741a' }); }
    // Gesicht: am Stück gestaucht, wie die Fläche es vorgibt
    g.save(); g.translate(fx, head.y); g.rotate(kick * 0.05 * wave(34, 0)); g.scale(sx, sy); g.translate(0, -0.12 * R); const fo = { ...o, t: tau, id: 0 };
    if (o.mouth === 'grit' || (el.pl === 3 && !air) || o.mood === 'win') for (const s of [-1, 1]) shape(g, 'rgba(255,90,120,0.42)', 0, ell(s * R * 0.66, R * 0.32, R * 0.17, R * 0.12));
    T.muzzle(g, R, B, fo, CREAM, '#fff6ea', false); T.eyesOf(g, R, B, fo, CREAM, false); g.restore();
    // Sitzt er auf dem Boden, liegen die Hinterpfoten vorn
    if (!air && hang < 0.98 && !(G && (G.cap || el.pl === 5))) for (const s of [-1, 1]) { const [x, y] = map(s * 0.52, 0.93); g.save(); g.globalAlpha = 1 - hang; paw(g, x + s * 12, Math.min(y + 4, X().FL[S.st].top - 30), 44, 0); g.restore(); }
    // Vorderpfoten: an der Kante festgekrallt, sonst am Körper
    const grip = on && G && el.pl !== 3 ? smooth(tl / 0.18) * (G.cap ? 1 : 1 - smooth((f - 0.7) / 0.14)) : 0, F = G && X().FL[S.st]; S.paws = [];
    for (const s of [-1, 1]) { const b = map(s * 0.96, 0.4), bx = b[0] + s * (air ? 34 : 6) * es, by = b[1] + (air ? -96 + 22 * wave(19, s * 1.3) : 6), gx = G ? (G.cap ? CX + s * 98 : F.k === 'roll' ? CX + s * 150 : F.k === 'mouse' ? CX + s * 142 : CX + s * (G.w / 2 + 48)) : 0, gy = G ? (G.cap ? F.top + 4 : F.k === 'roll' ? F.top - 4 : F.top - 12) : 0, slip = kick * 9 * wave(38, s); S.paws.push({ x: lerp(bx, gx + slip, grip), y: lerp(by, gy, grip), r: lerp(40 * clamp(es, 0.42, 1), 42, grip), rot: s * lerp(air ? 0.9 : 0.5, 0.06, grip), front: grip > 0.5, s }); }
    for (const q of S.paws) if (!q.front) { if (air) { g.lineCap = 'round'; const b = map(q.s * 0.82, 0.36); for (const [w, c] of [[70 * es, LINE], [42 * es, CREAM]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(q.x, q.y); g.stroke(); } } paw(g, q.x, q.y, q.r, q.rot); }
    S.head = [fx, head.y, sx, sy];
  }

  // ------------------------------------------------------------------ PIP, Maus, bewegte Teile
  function helmet(g, r) { g.save(); g.rotate(-0.1); shape(g, lin(g, 0, -r * 1.35, 0, -r * 0.5, [0, '#fff0a0'], [0.5, '#ffc21f'], [1, '#f09a10']), r * 0.1, (z) => { z.moveTo(-r * 0.8, -r * 0.52); z.bezierCurveTo(-r * 0.8, -r * 1.42, r * 0.8, -r * 1.42, r * 0.8, -r * 0.52); z.closePath(); }); shape(g, '#ffd84a', r * 0.08, rr(-r * 0.14, -r * 1.24, r * 0.28, r * 0.68, r * 0.1)); shape(g, '#ffb81c', r * 0.1, rr(-r, -r * 0.62, r * 2, r * 0.22, r * 0.11)); g.restore(); }
  function pip(g, x, y, r, t, o = {}) {
    if (!o.air) shape(g, 'rgba(30,6,50,0.28)', 0, ell(x, y + r * 0.98, r * 0.95, r * 0.14)); g.save(); g.translate(x, y + r); g.scale(o.sx || 1, o.sy || 1); g.translate(0, -r); if (o.rot) g.rotate(o.rot);
    EBS.KnockoutTugwarArt.critter(g, { x: 0, y: 0, r, M: PIP, dog: true, look: o.look || [0, 0], mood: o.mood || '', mouth: o.mouth || 'line', brow: 0, t, id: 5, wag: 0.5, noShadow: true, flop: o.flop || 0 }); helmet(g, r);
    if (o.board) { g.save(); g.translate(r * 0.92, r * 0.5); g.rotate(0.14); shape(g, '#b8743a', r * 0.1, rr(-r * 0.42, -r * 0.5, r * 0.84, r, r * 0.08)); shape(g, '#ffffff', 0, rr(-r * 0.33, -r * 0.37, r * 0.66, r * 0.78, r * 0.04)); g.strokeStyle = '#ff4a5a'; g.lineWidth = r * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.18, -r * 0.18); g.lineTo(r * 0.18, r * 0.18); g.moveTo(r * 0.18, -r * 0.18); g.lineTo(-r * 0.18, r * 0.18); g.stroke(); shape(g, '#d9dfe8', r * 0.06, rr(-r * 0.16, -r * 0.6, r * 0.32, r * 0.17, r * 0.05)); g.restore(); } g.restore();
  }
  const lookAt = (x, y, S) => { const dx = S.head[0] - x, dy = S.head[1] - y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  function pips(g, S) {
    const { el, t, tau, M } = S, r = 62, P = M.P, FL = M.FL;
    // Erster Raum (und seine Wiederholung am Ende): Klemmbrett, staunt
    for (const o of [0, P]) { const y = FL[0].top - r + o; if (Math.abs(y - el.cam - 960) > 1200) continue; const u = o ? Math.min(0, t - S.end) : t, near = u < 0.12, jump = o ? 0 : 34 * Math.max(0, Math.sin(clamp(S.since('land', 0) / 0.32, 0, 1) * Math.PI)); pip(g, 158, y - jump, r, u, { board: true, look: S.head ? lookAt(158, y, S) : [1, -0.5], mood: near || S.since('land', 0) < 0.5 ? 'fear' : '', mouth: near || S.since('land', 0) < 0.5 ? 'open' : 'line' }); }
    // Käsekeller: fällt aus den Walzen und landet auf CHONKs Kopf
    if (el.pT >= 0) { const n = S.last('stomp'), y0 = FL[3].mid + 60, yl = n ? n.y : S.row.y0, gone = S.since('through', 4), a = t - el.pT; let x = CX, y, o = { air: true, mood: 'win', mouth: 'happy', look: [0, 1] };
      if (el.pL < 0) { const u = clamp(a / 0.55, 0, 1); y = lerp(y0, yl - r + 8, u * u); o.rot = 0.5 * (1 - u); o.sx = 0.94; o.sy = 1.08; }
      else if (gone > 90) { const b = t - el.pL, q = Math.exp(-b * 9) * Math.cos(b * 30); y = S.row.y0 - r + 10; o.sx = 1 + 0.26 * q; o.sy = 1 - 0.3 * q; }
      else { const top = FL[4].top - r, b = clamp(gone / 0.2, 0, 1), q = gone > 0.2 ? Math.exp(-(gone - 0.2) * 10) * Math.cos((gone - 0.2) * 32) : 0; y = lerp(top - 46, top, b * b); o = { air: gone < 0.2, mood: gone < 0.8 ? 'fear' : '', mouth: 'open', look: [0, 1], sx: 1 + 0.2 * q, sy: 1 - 0.22 * q }; }
      pip(g, x, y, r, t, o); }
  }
  function mouse(g, S) {
    const { el, t } = S, y = S.M.FL[4].top, a = S.since('land', 4), gone = S.since('through', 4) < 90, sc = a < 0.4 ? 1 : 0, hop = a < 90 ? 0 : 12 * Math.abs(Math.sin(t * 7)), pushT = S.since('push', 4), wig = pushT < 0.6 || a > 90 ? 0.16 * Math.sin(t * 22) : 0.04 * Math.sin(t * 4);
    g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = OUT; g.beginPath(); g.moveTo(928, y - 18); g.quadraticCurveTo(990, y - 4, 996, y - 52 + 8 * Math.sin(t * 6)); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffb0c4'; g.stroke();
    g.save(); g.translate(948, y - 40 - hop); g.rotate(gone ? 0.5 : 0.6 * wig); g.lineWidth = 18; g.strokeStyle = OUT; g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -262); g.stroke(); g.lineWidth = 8; g.strokeStyle = '#d9a066'; g.stroke(); shape(g, '#ffffff', 10, rr(-98, -352, 196, 98, 14)); letters(g, 'NOPE!', 0, -303, 62, '#ff3a4e', { w: 0, max: 160 }); g.restore();
    shape(g, lin(g, 0, y - 80, 0, y, [0, '#c4bfd2'], [1, '#9b95b0']), 9, ell(884, y - 32 - hop, 40, 34)); mouseHead(g, 880, y - 88 - hop, 42, { fear: a < 90, open: sc || gone, lx: -1, ly: gone ? 0.8 : a < 90 ? -0.6 : -0.4 }); shape(g, '#c4bfd2', 7, ell(926, y - 48 - hop, 12, 12)); void el;
  }
  function percent(g, S) { const F = S.M.FL[4], y = F.top + 52, a = S.since('push', 4), n = Math.min(a, S.since('land', 4)), k = Math.max(0, 1 - n / 0.45), x = 172 + 13 * k * Math.sin(S.t * 60), z = 1 + 0.16 * k; g.save(); g.translate(x, y); g.scale(z, z); letters(g, '10%', 0, 0, 96, PC[10], { w: 30, line: '#ffffff', drop: 0 }); g.restore(); letters(g, 'OF CHONK', 872, y, 52, '#ffffff', { max: 280, w: 20 }); }
  /** Nudelwalzen und Kurbel: drehen, solange er drin ist. */
  function rollers(g, S) {
    const F = S.M.FL[3], n = S.last('land', 3), q = S.last('through', 3), run = n ? Math.min(S.t, q ? q.t + 0.4 : 1e9) - n.t : 0, a = 2.9 * run;
    for (const s of [-1, 1]) { const x = CX + s * (F.w / 2 + F.rc); g.save(); g.translate(x, F.mid); g.rotate(-s * a); shape(g, rad(g, 0, 0, 10, 130, [0, '#ffffff'], [0.6, '#dbe4ee'], [1, '#aab8c8']), 16, ell(0, 0, 122, 122)); g.strokeStyle = 'rgba(60,40,90,0.3)'; g.lineWidth = 7; for (let i = 0; i < 12; i++) { const b = i / 12 * TAU; g.beginPath(); g.moveTo(100 * Math.cos(b), 100 * Math.sin(b)); g.lineTo(119 * Math.cos(b), 119 * Math.sin(b)); g.stroke(); } shape(g, '#7f93ab', 11, ell(0, 0, 62, 62)); shape(g, '#a9bbce', 0, ell(-6, -8, 44, 44)); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU; shape(g, '#5b6c84', 0, ell(42 * Math.cos(b), 42 * Math.sin(b), 7, 7)); } shape(g, '#ff6a5c', 9, (z) => { for (let i = 0; i < 6; i++) { const b = i / 6 * TAU; z[i ? 'lineTo' : 'moveTo'](23 * Math.cos(b), 23 * Math.sin(b)); } z.closePath(); }); g.restore(); shape(g, 'rgba(255,255,255,0.75)', 0, ell(x - 52, F.mid - 78, 30, 11, -0.7)); }
    g.save(); g.translate(958, 3964); shape(g, '#5b6676', 11, ell(0, 0, 34, 34)); g.rotate(a); g.lineCap = 'round'; for (const [w, c] of [[34, OUT], [19, '#dbe4ee']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -92); g.stroke(); } shape(g, '#ffc23a', 10, ell(0, -98, 27, 27)); g.restore();
  }
  /** Kartonboden: zwei Klappen, vom Klebeband gehalten, bis es reißt. */
  function flaps(g, S, oy) {
    const F = S.M.FL[5], a = oy ? 9 : S.since('rip'), open = a > 90 ? 0 : 1.75 - 1.75 * Math.exp(-a * 9) * Math.cos(a * 11) + 0.1 * Math.sin(a * 13) * Math.exp(-a * 2.5), y = F.bot - 8 + oy;
    for (const s of [-1, 1]) { g.save(); g.translate(CX + s * 113, y); g.rotate(-s * open); shape(g, '#dba262', 11, rr(s < 0 ? 0 : -112, -8, 112, 17, 4)); if (open) shape(g, '#fff1c2', 6, poly([[-s * 112, -8], [-s * 96, -8], [-s * 100, 0], [-s * 94, 9], [-s * 112, 9]])); g.restore(); } if (!open) shape(g, '#fff1c2', 6, rr(CX - 34, y - 10, 68, 20, 4));
  }

  // ------------------------------------------------------------------ Teilchen und Zeichen
  function bits(g, S, behind) {
    const FL = S.M.FL;
    for (const n of S.notes) { const a = S.t - n.t; if ((n.what === 'through') !== !!behind) continue;
      if (n.what === 'land' && a < 0.45) { const F = FL[n.s], p = 1 - (1 - a / 0.45) ** 3; for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, q = i % 5, r = (30 - 4 * q) * (1 - p); if (r > 0.6) shape(g, n.s === 3 ? '#fffdf5' : 'rgba(255,255,255,0.92)', 0, ell(CX + s * (150 + (60 + 34 * q) * p), F.top - 8 - (8 + 14 * q) * p, r, r)); } }
      if (n.what === 'push' && a < 0.6) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, u = a / 0.6, x = CX + s * (120 + 34 * (i >> 1) + 150 * u), y = FL[n.s].top - 330 + 40 * (i >> 1) - 90 * u + 250 * u * u, r = 15 * (1 - u); if (r > 0.6) { g.save(); g.translate(x, y); g.rotate(s * (0.9 + u)); shape(g, '#8fe3ff', 6, (z) => { z.moveTo(0, -r * 1.7); z.quadraticCurveTo(r * 1.1, 0, 0, r); z.quadraticCurveTo(-r * 1.1, 0, 0, -r * 1.7); z.closePath(); }); g.restore(); } }
      if (n.what === 'through' && a < 0.9 && n.s < 5) { const F = FL[n.s], u = a / 0.9, p = 1 - (1 - u) ** 2.4, y0 = F.bot + 10;
        if (a < 0.34) { const q = a / 0.34; g.lineWidth = 26 * (1 - q); g.strokeStyle = `rgba(255,255,255,${0.95 * (1 - q)})`; g.beginPath(); g.ellipse(CX, y0 + 20, 90 + 320 * q, 30 + 120 * q, 0, 0, TAU); g.stroke(); }
        for (let i = 0; i < 26; i++) { const an = TAU * H(i, 51 + n.s), v = 170 + 330 * H(i, 52 + n.s), x = CX + v * Math.cos(an) * p * 1.1, y = y0 + v * 0.55 * Math.sin(an) * p + 520 * u * u, sz = (1 - u) * (0.7 + 0.8 * H(i, 53)); g.save(); g.translate(x, y); g.rotate(an + 7 * u * (i % 2 ? 1 : -1));
          if (n.s === 0) shape(g, i % 2 ? '#ffc07e' : '#c9743a', 5 * sz, (z) => z.rect(-15 * sz, -5 * sz, 30 * sz, 10 * sz)); else if (n.s === 1) { if (i % 4) shape(g, ['#4fd8ff', '#ffe13a', '#ff4668', '#ffffff'][i % 4], 0, rr(-14 * sz, -5 * sz, 28 * sz, 10 * sz, 5 * sz)); else shape(g, '#ffcf7d', 6 * sz, ell(0, 0, 15 * sz, 12 * sz)); }
          else if (n.s === 2) bubbleAt(g, 0, 0, 24 * sz); else if (n.s === 3) shape(g, 'rgba(255,253,245,0.9)', 0, ell(0, 0, 30 * sz, 26 * sz)); else shape(g, i % 3 ? '#ffd23a' : '#ffffff', 6 * sz, (z) => { for (let q = 0; q <= 10; q++) { const b = q / 10 * TAU, d = (q % 2 ? 9 : 21) * sz; z.lineTo(d * Math.cos(b), d * Math.sin(b)); } z.closePath(); }); g.restore(); } }
      if (n.what === 'stomp' && a < 0.5) { const q = a / 0.5; for (let i = 0; i < 9; i++) { const an = Math.PI + i / 8 * Math.PI, d = 90 + 150 * (1 - (1 - q) ** 3); g.lineCap = 'round'; g.lineWidth = 15 * (1 - q); g.strokeStyle = '#ffe13a'; g.beginPath(); g.moveTo(CX + d * Math.cos(an), n.y + d * 0.8 * Math.sin(an)); g.lineTo(CX + (d + 54 * (1 - q)) * Math.cos(an), n.y + (d + 54 * (1 - q)) * 0.8 * Math.sin(an)); g.stroke(); } }
      if (n.what === 'rip' && a < 0.8) { const u = a / 0.8; for (let i = 0; i < 16; i++) { const s = H(i, 61) - 0.5, sz = 1 - u; g.save(); g.translate(CX + s * (240 + 420 * u), FL[5].bot + 20 - 190 * u * H(i, 62) + 620 * u * u); g.rotate(s * 20 * u); shape(g, i % 3 ? '#dba262' : '#fff1c2', 5 * sz, (z) => z.rect(-16 * sz, -10 * sz, 32 * sz, 20 * sz)); g.restore(); } } }
    // Herzen und Schlaf im Karton
    if (!behind && S.el.wT >= 0 && S.el.rip < 0) { const a = S.t - S.el.wT; for (let i = 0; i < 7; i++) { const u = (a - 0.25 - 0.2 * i) / 1.3; if (u <= 0 || u >= 1) continue; const s = i % 2 ? 1 : -1, x = CX + s * (120 + 26 * (i >> 1)) + 22 * Math.sin(u * 7 + i), y = FL[5].top - 230 - 250 * u, z = 30 * Math.min(1, u * 6) * (1 - u * u * u); g.save(); g.translate(x, y); g.rotate(0.2 * Math.sin(u * 6 + i)); shape(g, '#ff4a78', 9, (q) => { q.moveTo(0, z * 0.9); q.bezierCurveTo(-z * 1.5, -z * 0.2, -z * 0.7, -z * 1.2, 0, -z * 0.4); q.bezierCurveTo(z * 0.7, -z * 1.2, z * 1.5, -z * 0.2, 0, z * 0.9); q.closePath(); }); g.restore(); }
      if (a > 1.5) for (let i = 0; i < 2; i++) { const u = clamp((a - 1.55 - 0.45 * i) / 1, 0, 1); if (u > 0 && u < 1) letters(g, 'Z', CX + 190 + 70 * u, FL[5].top - 220 - 150 * u, 40 + 46 * u, '#ffffff', { rot: 0.16 }); } }
  }
  /** Fahrtwind im freien Fall. */
  function wind(g, S) {
    let v = 0; for (const q of S.el.vy) v += q; v /= S.el.vy.length; const k = S.el.on && S.el.rip < 0 ? 0 : smooth((v - 620) / 420); if (k < 0.02) return; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = CX + s * (236 + 250 * H(i, 81)), y = 1920 * mod1(H(i, 82) - S.tau * (1.5 + 0.7 * H(i, 83))), l = 130 + 170 * H(i, 84); g.lineWidth = 9 + 6 * H(i, 85); g.strokeStyle = `rgba(255,255,255,${0.5 * k})`; g.beginPath(); g.moveTo(x, S.el.cam + y); g.lineTo(x, S.el.cam + y + l); g.stroke(); }
  }
  function jolt(S) { let y = 0; for (const n of S.notes) { const p = n.what === 'land' ? 15 : n.what === 'stomp' ? 20 : n.what === 'through' && n.s === 4 ? 12 : 0, a = S.t - n.t; if (p && a < 0.5) y += p * Math.exp(-a * 9) * Math.cos(a * 60); } return clamp(y, -24, 24); }

  function back(g, sim) {
    stills(g); const S = scene(sim), o = acting(S), cam = S.el.cam - jolt(S), FL = S.M.FL, P = S.M.P, show = (y, h = 700) => y - cam > -h && y - cam < 1920 + h;
    g.fillStyle = '#2b1240'; g.fillRect(0, 0, 1080, 1920); tower(g, still.back, cam); g.save(); g.translate(0, -cam); S.head = [CX, S.row.y0 + 200, 1, 1]; wind(g, S);
    if (show(FL[4].top)) mouse(g, S);
    bits(g, S, true);
    // Schatten auf der Wand
    g.save(); g.translate(26, 34); g.fillStyle = 'rgba(40,6,60,0.2)'; g.beginPath(); outline(g, S.el); g.fill(); g.restore();
    cat(g, S, o); g.restore(); tower(g, still.front, cam); g.save(); g.translate(0, -cam);
    if (show(FL[3].mid)) rollers(g, S); if (show(FL[4].top)) percent(g, S); for (const y of [0, -P]) if (show(FL[5].bot + y)) flaps(g, S, y);
    for (const q of S.paws) if (q.front) paw(g, q.x, q.y, q.r, q.rot); pips(g, S); bits(g, S); g.restore();
  }
  function front() {}
  function overlay() {}
  /** Ganz zuletzt: Konfetti, wenn er im Karton sitzt. */
  function last(g, sim) { const el = elOf(sim); if (el.wT < 0) return; const a = sim.t - el.wT, k = el.rip >= 0 ? 1 - smooth((sim.t - el.rip) / 0.5) : 1; if (k <= 0) return; g.save(); g.globalAlpha = k; for (const [x, n] of [[190, 9], [890, 10], [540, 11]]) { g.save(); g.translate(x, 860); g.scale(1.75, 1.75); A.confettiBurst(g, 0, 0, a, n); g.restore(); } g.restore(); }
  EBS.KnockoutChonkArt = { install, back, front, overlay, last };
})(typeof window !== 'undefined' ? window : globalThis);
