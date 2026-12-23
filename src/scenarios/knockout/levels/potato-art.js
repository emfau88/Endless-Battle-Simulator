/* Marble Knockout · HOT POTATO, Zeichnung (levels/potato.js, 26.12.2026).
 *
 * Küche von oben: helle Fliesen, eine große Bratpfanne mit zwei Spiegeleiern. Die Kartoffel sitzt mit Grinsen auf ihrer
 * Trägerin, ein Ring darum zeigt die Restzeit, am Ende zählt sie 3, 2, 1. Wer platzt, landet als Pommes-Tüte auf der
 * Arbeitsplatte, die Pommes bleiben in der Pfanne liegen. Die Siegerin bekommt eine Sonnenbrille.
 * Liest nur Zustand und Zeit (Seek-Regel); Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#2a1a1c', UP = 74, BIG = 1.4;                // Kartoffel: so hoch über der Murmel, so groß
  let A = null, still = null;                                                // still: festes Bild (Küche und Pfanne), hängt nur am Maßstab
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);
  const mix = (a, b, k) => { const p = (s, i) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(',')})`; };
  const X = () => EBS.KnockoutPotato;
  /** Baustein; vor dem ersten Schritt (erstes Bild) hält schon die in der Mitte die Kartoffel. */
  const elOf = (sim) => {
    const el = sim.stage.elements.find((e) => e.type === 'potato'); if (el.bt >= 0 || el.rn > 0) return el;
    const P = X().PAN, u = sim.runners.slice().sort((a, b) => Math.hypot(a.pm.x - P.cx, a.pm.y - P.cy) - Math.hypot(b.pm.x - P.cx, b.pm.y - P.cy))[0];
    return { ...el, st0: 2, hr0: u.rid, pr0: -1, ht0: sim.t - 1, fx0: u.pm.x, fy0: u.pm.y, bt: sim.t + X().ROUNDS[0].T };
  };
  const byRid = (sim, rid) => sim.runners.find((u) => u.rid === rid);

  function shape(g, fill, w, draw, line = OUT) { g.beginPath(); draw(g); if (w) { g.lineWidth = w; g.strokeStyle = line; g.lineJoin = 'round'; g.stroke(); } g.fillStyle = fill; g.fill(); }
  function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.45, `rgba(${col},${a * 0.4})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function blob(q, x, y, R, amp, seed, n = 18) { for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R * (1 + amp * (H(seed, i % n) - 0.5)), a2 = (i - 0.5) / n * TAU, r2 = R * (1 + amp * 0.6 * (H(seed + 1, i % n) - 0.3)); if (!i) q.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else q.quadraticCurveTo(x + Math.cos(a2) * r2 * 1.03, y + Math.sin(a2) * r2 * 1.03, x + Math.cos(a) * r, y + Math.sin(a) * r); } q.closePath(); }

  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.kitchen = { S: { vignette: 'rgba(40,15,0,0.28)', marbleShadow: 'rgba(0,0,0,0.42)' }, depth: [[0, '#cfeee6'], [1, '#a9dcd2']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {} };
    A.LOOKS.kitchenHoch = A.LOOKS.kitchen;
  }

  // ------------------------------------------------------------------ festes Bild: Küche, Pfanne, Spiegeleier
  function kitchen(g) {
    const P = X().PAN, { cx, cy, R } = P;
    g.fillStyle = '#8cc9bd'; g.fillRect(0, 0, 1080, 1920);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#c9ece4' : '#b9e3d9'; g.beginPath(); g.roundRect(c * 144 - 38, r * 144 - 48, 138, 138, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.roundRect(c * 144 - 28, r * 144 - 40, 118, 14, 7); g.fill(); }
    // Tuch oben links
    g.save(); g.translate(-30, 150); g.rotate(-0.3); g.shadowColor = 'rgba(20,50,50,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 12; shape(g, '#fff6ea', 0, (q) => q.roundRect(-160, -150, 380, 330, 16)); g.shadowColor = 'transparent';
    g.beginPath(); g.roundRect(-160, -150, 380, 330, 16); g.clip(); g.fillStyle = 'rgba(226,64,58,0.55)'; for (let i = 0; i < 6; i++) { g.fillRect(-160 + i * 68, -160, 34, 360); g.fillRect(-170, -150 + i * 68, 420, 34); } g.restore();
    // Schneidebrett unten rechts, halbe Kartoffeln
    g.save(); g.translate(800, 1700); g.rotate(-0.16); g.shadowColor = 'rgba(20,50,50,0.4)'; g.shadowBlur = 26; g.shadowOffsetY = 14; shape(g, '#d59a5b', 0, (q) => q.roundRect(-330, -110, 760, 380, 40)); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-310, -70 + i * 60); g.quadraticCurveTo(40, -90 + i * 60 + 24 * H(i, 2), 420, -66 + i * 60); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = -230 + i * 128, y = -20 + 40 * H(i, 9); shape(g, '#b07a3c', 6, (q) => q.ellipse(x, y, 56, 44, 0.3 * i, 0, TAU)); shape(g, '#f6dd8e', 0, (q) => q.ellipse(x - 2, y - 3, 46, 35, 0.3 * i, 0, TAU)); } g.restore();
    // Salzstreuer rechts oben
    shape(g, 'rgba(20,50,50,0.25)', 0, (q) => q.ellipse(1024, 130, 74, 70, 0, 0, TAU)); shape(g, '#f4f7fb', 7, (q) => q.arc(1016, 116, 66, 0, TAU)); shape(g, '#c4ced8', 5, (q) => q.arc(1016, 116, 44, 0, TAU)); g.fillStyle = OUT; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i === 5 ? 1016 : 1016 + 22 * Math.cos(i * TAU / 5), i === 5 ? 116 : 116 + 22 * Math.sin(i * TAU / 5), 5, 0, TAU); g.fill(); }
    // Griff nach links unten
    g.save(); g.translate(cx, cy); g.rotate(2.27); g.shadowColor = 'rgba(20,50,50,0.45)'; g.shadowBlur = 30; g.shadowOffsetY = 18; shape(g, '#3a3f4b', 9, (q) => q.roundRect(R + 10, -34, 150, 68, 20)); shape(g, '#e2622c', 9, (q) => q.roundRect(R + 110, -50, 640, 100, 46)); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,220,170,0.5)'; g.beginPath(); g.roundRect(R + 140, -34, 560, 18, 9); g.fill(); g.restore();
    // Pfanne: Schatten, Rand, Boden
    g.save(); g.shadowColor = 'rgba(15,40,45,0.55)'; g.shadowBlur = 46; g.shadowOffsetY = 26; const e = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); e.addColorStop(0, '#ff9a4a'); e.addColorStop(0.5, '#e2622c'); e.addColorStop(1, '#a93c18'); shape(g, e, 10, (q) => q.arc(cx, cy, R + 36, 0, TAU)); g.restore();
    shape(g, '#565d6c', 7, (q) => q.arc(cx, cy, R + 14, 0, TAU));
    const b = g.createRadialGradient(cx - 90, cy - 120, 40, cx, cy, R + 6); b.addColorStop(0, '#5a6273'); b.addColorStop(0.62, '#434a59'); b.addColorStop(0.93, '#353b48'); b.addColorStop(1, '#22262f'); g.fillStyle = b; g.beginPath(); g.arc(cx, cy, R + 6, 0, TAU); g.fill();
    g.lineWidth = 3; for (let i = 1; i < 11; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)'; g.beginPath(); g.arc(cx, cy, i * 40, 0, TAU); g.stroke(); }
    g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.arc(cx, cy, R - 20, 3.55, 4.35); g.stroke(); g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R - 20, 4.45, 4.6); g.stroke();
    g.lineWidth = 8; g.strokeStyle = 'rgba(255,240,210,0.75)'; g.beginPath(); g.arc(cx, cy, R + 26, 3.5, 4.6); g.stroke();
    // Spiegeleier
    P.eggs.forEach(([x, y], i) => { shape(g, 'rgba(0,0,0,0.3)', 0, (q) => blob(q, x + 5, y + 10, 104, 0.4, 30 + 9 * i)); shape(g, '#e8c48a', 5, (q) => blob(q, x, y, 104, 0.4, 30 + 9 * i), '#8a5a2a'); shape(g, '#fffdf6', 0, (q) => blob(q, x, y, 94, 0.38, 30 + 9 * i)); });
  }
  /** Festes Bild einmal je Maßstab; bei Stummel-Kontexten (Tests) wird direkt gezeichnet. */
  function stillImage(g) {
    const m = g.getTransform ? g.getTransform() : null, k = m && typeof m.a === 'number' ? m.a : 0;
    if (!(k > 0)) { kitchen(g); return; }
    if (!still || still.k !== k) { const c = document.createElement('canvas'); c.width = Math.ceil(1080 * k); c.height = Math.ceil(1920 * k); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, 0, 0); kitchen(q); still = { k, c }; }
    g.drawImage(still.c, 0, 0, still.c.width / k, still.c.height / k);
  }

  // ------------------------------------------------------------------ hinter den Murmeln
  function fry(g, x, y, a, s, k) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); shape(g, k > 0.5 ? '#e9b43a' : '#f5c750', 4, (q) => q.roundRect(-34, -8, 68, 16, 4), '#8a5410'); g.fillStyle = 'rgba(255,240,180,0.6)'; g.fillRect(-28, -5, 56, 4); g.restore(); }
  function back(g, sim) {
    const el = elOf(sim), P = X().PAN, t = sim.t; g.save(); stillImage(g);
    // Fett brutzelt
    for (let i = 0; i < 34; i++) { const T = 0.7 + 0.8 * H(i, 1), n = Math.floor(t / T + H(i, 2)), k = (t / T + H(i, 2)) % 1, a = TAU * H(i, n + 3), r = P.R * 0.94 * Math.sqrt(H(n, i + 7)); g.strokeStyle = `rgba(255,236,190,${(0.4 * (1 - k)).toFixed(2)})`; g.lineWidth = 3; g.beginPath(); g.arc(P.cx + r * Math.cos(a), P.cy + r * Math.sin(a), 3 + 10 * k, 0, TAU); g.stroke(); }
    // Dotter (wackeln leicht)
    P.eggs.forEach(([x, y, q], i) => { const w = 1 + 0.025 * Math.sin(t * 5 + i * 2); const c = g.createRadialGradient(x - 14, y - 16, 4, x, y, q * 1.1); c.addColorStop(0, '#ffe06a'); c.addColorStop(0.7, '#ffb81f'); c.addColorStop(1, '#ef8f0c'); shape(g, c, 6, (z) => z.ellipse(x, y, q * w, q / w, 0, 0, TAU), '#a85a08'); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - 14, y - 17, 11, 7, -0.6, 0, TAU); g.fill(); });
    // Brandfleck, Brei und Pommes je Geplatzter
    g.save(); g.beginPath(); g.arc(P.cx, P.cy, P.R + 6, 0, TAU); g.clip();
    for (let k = 0; k < el.ne; k++) {
      const a = t - el['et' + k], x = el['ex' + k], y = el['ey' + k], q = smooth(a / 0.18);
      g.globalAlpha = 0.5; shape(g, '#17141c', 0, (z) => blob(z, x, y, 88 * q, 0.42, 60 + k)); g.globalAlpha = 0.85 * Math.max(0, 1 - a / 2.2); shape(g, '#f7e2a0', 0, (z) => blob(z, x, y, 82 * q, 0.6, 80 + k)); g.globalAlpha = 1;
    }
    g.restore();
    for (let k = 0; k < el.ne; k++) for (let j = 0; j < 11; j++) {
      const [x, y, r, h] = fryAt(el, k, j, t); if (h > 0.02) continue; fry(g, x, y, r, 0.95, H(k, j));
    }
    // Restzeit: Ring um die Trägerin
    for (let p = 0; p < X().NP; p++) {
      if (el['st' + p] !== 2 || el.bt < 0) continue; const u = byRid(sim, el['hr' + p]), left = Math.max(0, el.bt - t), k = clamp(left / X().ROUNDS[el.rn].T, 0, 1), m = u.pm, r = sim.r * 1.46, hot = 1 - clamp(left / 2.6, 0, 1), beat = left < 1.2 ? 0.5 + 0.5 * Math.sin(t * 26) : 0;
      glow(g, m.x, m.y, sim.r * (2.7 + 0.5 * beat), '255,110,30', 0.55 + 0.35 * hot);
      g.lineCap = 'round'; g.lineWidth = 17; g.strokeStyle = 'rgba(20,10,10,0.75)'; g.beginPath(); g.arc(m.x, m.y, r, 0, TAU); g.stroke();
      g.lineWidth = 11; g.strokeStyle = mix('#ffd34d', '#ff3a22', hot); g.beginPath(); g.arc(m.x, m.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke();
    }
    g.restore();
  }
  /** Pommes j der Geplatzten k: fliegt vom Knall weg und bleibt in der Pfanne liegen. → [x, y, Winkel, Höhe] */
  function fryAt(el, k, j, t) {
    const P = X().PAN, x0 = el['ex' + k], y0 = el['ey' + k], a = TAU * (j + 0.8 * H(k, j + 20)) / 11, d = 80 + 190 * H(j + 3, k), T = 0.38 + 0.22 * H(j, k + 9), q = clamp((t - el['et' + k]) / T, 0, 1);
    let x = x0 + d * Math.cos(a), y = y0 + d * Math.sin(a); const dx = x - P.cx, dy = y - P.cy, l = Math.hypot(dx, dy), m = P.R - 34; if (l > m) { x = P.cx + dx / l * m; y = P.cy + dy / l * m; }
    const e = 1 - (1 - q) * (1 - q); return [x0 + (x - x0) * e, y0 + (y - y0) * e, TAU * H(k + 5, j) + 7 * (1 - q), Math.sin(q * Math.PI)];
  }

  // ------------------------------------------------------------------ vor den Murmeln
  /** Die Kartoffel: heat 0…1 färbt sie von braun zu weißglühend; mood grin oder yell. */
  function spud(g, x, y, s, heat, t, rot) {
    g.save(); g.translate(x, y); glow(g, 0, 0, 100 * s, '255,120,30', 0.45 + 0.45 * heat); g.rotate(rot); g.scale(s, s);
    const c = g.createRadialGradient(-12, -14, 4, 0, 0, 46); c.addColorStop(0, mix('#ffc46a', '#fffbe0', heat)); c.addColorStop(0.55, mix('#e08a35', '#ffb02e', heat)); c.addColorStop(1, mix('#a8521c', '#f0341a', heat));
    shape(g, c, 6, (q) => { q.moveTo(-42, 4); q.bezierCurveTo(-46, -26, -18, -34, 4, -31); q.bezierCurveTo(32, -32, 48, -12, 43, 8); q.bezierCurveTo(40, 30, 12, 34, -8, 31); q.bezierCurveTo(-28, 32, -40, 22, -42, 4); q.closePath(); });
    g.fillStyle = mix('#8a4416', '#d8401a', heat); for (const [a, b] of [[-28, 16], [30, -14], [12, 23], [-14, -23]]) { g.beginPath(); g.ellipse(a, b, 3.6, 2.6, 0.4, 0, TAU); g.fill(); }
    // freches Gesicht
    for (const e of [-1, 1]) { shape(g, '#ffffff', 3.5, (q) => q.ellipse(e * 13 + 2, -5, 9.5, 11, 0, 0, TAU)); g.fillStyle = OUT; g.beginPath(); g.arc(e * 11 + 2, -3, 4.6, 0, TAU); g.fill(); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = OUT; g.beginPath(); g.moveTo(e * 25 + 2, -21); g.lineTo(e * 6 + 2, -13); g.stroke(); }
    const o = heat > 0.55 ? 6 + 3 * Math.sin(t * 24) : 0; shape(g, '#7a1010', 4, (q) => { q.moveTo(-14, 9); q.quadraticCurveTo(2, 14, 19, 8); q.quadraticCurveTo(16, 22 + o, 3, 22 + o); q.quadraticCurveTo(-10, 22 + o, -14, 9); q.closePath(); }); g.fillStyle = '#ffffff'; g.fillRect(-7, 11, 18, 4.5);
    g.restore();
  }
  function steam(g, x, y, t, k) { for (let i = 0; i < 4; i++) { const p = (t * 1.1 + i / 4) % 1; g.fillStyle = `rgba(255,255,255,${(0.42 * k * (1 - p) * Math.min(1, p * 5)).toFixed(2)})`; g.beginPath(); g.arc(x - 24 + 16 * i + 9 * Math.sin(t * 4 + i * 2), y - 30 - 66 * p, 8 + 13 * p, 0, TAU); g.fill(); } }
  /** Wo sitzt Kartoffel p gerade? → { x, y, s, rot, flying } oder null */
  function spudAt(sim, el, p) {
    const C = X().C, st = el['st' + p], t = sim.t; if (st < 1) return null; const m = byRid(sim, el['hr' + p]).pm, a = t - el['ht' + p], ty = m.y - UP;
    if (st === 1) { const k = clamp(a / C.fly, 0, 1); return { x: el['fx' + p] + (m.x - el['fx' + p]) * k, y: el['fy' + p] + (ty - el['fy' + p]) * k - 260 * Math.sin(k * Math.PI), s: 1.75 - 0.75 * k, rot: (1 - k) * 9 * (p ? 1 : -1), fly: 1 - k, m }; }
    const k = clamp(a / C.hop, 0, 1), hop = el['pr' + p] >= 0 && k < 1; return { x: hop ? el['fx' + p] + (m.x - el['fx' + p]) * k : m.x, y: (hop ? el['fy' + p] - UP + (ty - el['fy' + p] + UP) * k - 60 * Math.sin(k * Math.PI) : ty) - 9 * Math.abs(Math.sin(t * 9)), s: 1 + 0.25 * Math.max(0, 1 - a / 0.3), rot: hop ? k * TAU : 0.12 * Math.sin(t * 11), fly: 0, m };
  }
  function burst(g, x, y, R, n, seed) { g.beginPath(); for (let i = 0; i < 2 * n; i++) { const a = i * Math.PI / n, r = i % 2 ? R * 0.56 : R * (0.82 + 0.34 * H(seed, i)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
  /** Pommes-Tüte der Geplatzten k: fliegt auf die Arbeitsplatte unter der Pfanne. */
  function bag(g, sim, el, k) {
    const a = sim.t - el['et' + k] - 0.22; if (a < 0) return; const M = sim.roster[el['er' + k]], x1 = 262 + k * 98, y1 = 1432, q = clamp(a / 0.62, 0, 1), e = smooth(q), x = el['ex' + k] + (x1 - el['ex' + k]) * e, y = el['ey' + k] + (y1 - el['ey' + k]) * e - 330 * Math.sin(q * Math.PI);
    const s = (1.1 - 0.2 * e) * smooth(a / 0.1), land = a > 0.62 ? 0.22 * Math.exp(-(a - 0.62) * 9) * Math.cos((a - 0.62) * 24) : 0;
    if (q >= 1) { g.fillStyle = 'rgba(20,60,55,0.3)'; g.beginPath(); g.ellipse(x, y + 50, 48, 13, 0, 0, TAU); g.fill(); }
    g.save(); g.translate(x, y + 48 * s); g.rotate((1 - e) * -8); g.scale(s * (1 + land), s * (1 - land)); g.translate(0, -48);
    for (let j = 0; j < 7; j++) { g.save(); g.translate(-30 + j * 10, -34 - 12 * H(j, k)); g.rotate(-0.24 + 0.08 * j); shape(g, j % 2 ? '#f5c750' : '#e9b43a', 4, (z) => z.roundRect(-6.5, -22, 13, 66, 3), '#8a5410'); g.restore(); }
    shape(g, M.color, 6, (z) => { z.moveTo(-42, -26); z.quadraticCurveTo(0, -4, 42, -26); z.lineTo(33, 48); z.lineTo(-33, 48); z.closePath(); }); g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(-36, -18); g.lineTo(-22, -12); g.lineTo(-18, 44); g.lineTo(-29, 44); g.closePath(); g.fill();
    // traurige Augen auf der Tüte
    for (const d of [-1, 1]) { shape(g, '#ffffff', 3.5, (z) => z.ellipse(d * 13, 14, 10.5, 12, 0, 0, TAU)); g.fillStyle = OUT; g.beginPath(); g.arc(d * 12, 18, 4.4, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(d * 22, 3); g.lineTo(d * 6, -3); g.stroke(); }
    g.restore();
  }
  function shades(g, x, y, r, k) {
    const e = back1(k); g.save(); g.translate(x, y - r * 0.14 - (1 - e) * 260); g.rotate((1 - e) * 1.2 - 0.05); const w = r * 0.5, h = r * 0.4;
    g.strokeStyle = '#0d0d14'; g.lineCap = 'round'; g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(-r * 0.95, -h * 0.5); g.lineTo(r * 0.95, -h * 0.5); g.stroke();
    for (const s of [-1, 1]) { shape(g, '#14141f', r * 0.07, (q) => { q.moveTo(s * r * 0.07, -h * 0.62); q.lineTo(s * (r * 0.07 + w * 1.6), -h * 0.62); q.quadraticCurveTo(s * (r * 0.07 + w * 1.6), h * 0.95, s * (r * 0.07 + w * 0.8), h * 0.95); q.quadraticCurveTo(s * r * 0.07, h * 0.8, s * r * 0.07, -h * 0.62); q.closePath(); }, '#0d0d14'); g.fillStyle = 'rgba(150,215,255,0.75)'; g.beginPath(); g.moveTo(s * r * 0.45 - w * 0.4, -h * 0.4); g.lineTo(s * r * 0.45 + w * 0.05, -h * 0.4); g.lineTo(s * r * 0.45 - w * 0.25, h * 0.45); g.lineTo(s * r * 0.45 - w * 0.5, h * 0.2); g.closePath(); g.fill(); }
    g.restore();
  }
  function front(g, sim) {
    const el = elOf(sim), t = sim.t, P = X().PAN; g.save();
    for (let k = 0; k < el.ne; k++) bag(g, sim, el, k);
    // fliegende Pommes und Brei, dazu der Knall
    for (let k = 0; k < el.ne; k++) {
      const a = t - el['et' + k], x = el['ex' + k], y = el['ey' + k]; if (a > 0.9) continue;
      for (let j = 0; j < 11; j++) { const [fx, fy, r, h] = fryAt(el, k, j, t); if (h > 0.02) fry(g, fx, fy - 70 * h, r, 1 + 0.6 * h, H(k, j)); }
      if (a < 0.42) {
        const q = 1 - Math.pow(1 - a / 0.42, 3), al = clamp((0.42 - a) / 0.2, 0, 1); g.globalAlpha = al; glow(g, x, y, 420, '255,170,60', 0.8 * al);
        for (const [f, c] of [[1, '#ff4a22'], [0.76, '#ffb02e'], [0.48, '#fffbe0']]) { burst(g, x, y, (70 + 170 * q) * f, 11, k * 3 + 1); if (f === 1) { g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = c; g.fill(); }
      }
      if (a < 0.5) { g.globalAlpha = 1 - a / 0.5; g.lineWidth = 16 * (1 - a / 0.5) + 2; g.strokeStyle = '#fff3c4'; g.beginPath(); g.arc(x, y, 90 + 620 * a, 0, TAU); g.stroke(); }
      g.globalAlpha = 1; for (let j = 0; j < 12; j++) { const an = TAU * H(j, k + 30), d = (120 + 300 * H(k, j + 4)) * (1 - Math.pow(1 - clamp(a / 0.7, 0, 1), 2)), s = (15 + 13 * H(j, 8)) * Math.max(0, 1 - a / 0.8); g.fillStyle = '#ffeeb0'; g.beginPath(); g.arc(x + d * Math.cos(an), y + d * Math.sin(an) - 60 * Math.sin(clamp(a / 0.7, 0, 1) * Math.PI), s, 0, TAU); g.fill(); }
      if (a > 0.1) for (let j = 0; j < 7; j++) { const an = TAU * (j + H(k, j)) / 7, d = 50 + 130 * a; g.fillStyle = `rgba(245,240,235,${(0.5 * clamp((0.9 - a) / 0.6, 0, 1)).toFixed(2)})`; g.beginPath(); g.arc(x + d * Math.cos(an), y + d * Math.sin(an) - 70 * a, 26 + 50 * a, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    // Kartoffeln mit Dampf und Zahl
    for (let p = 0; p < X().NP; p++) {
      const q = spudAt(sim, el, p); if (!q) continue; const left = el.bt - t, heat = q.fly ? 0.15 : clamp(1 - left / 3.2, 0, 1), swell = left < 1 ? 1 + 0.42 * (1 - left) * (1 - left) + 0.05 * Math.sin(t * 40) : 1;
      if (q.fly) { g.lineWidth = 9; g.strokeStyle = 'rgba(255,70,40,0.95)'; const r = sim.r * (1.25 + 1.6 * q.fly); g.setLineDash([26, 18]); g.lineDashOffset = t * 90; g.beginPath(); g.arc(q.m.x, q.m.y, r, 0, TAU); g.stroke(); g.setLineDash([]); }
      steam(g, q.x, q.y, t, 1 - q.fly); spud(g, q.x, q.y, BIG * q.s * swell, heat, t, q.rot);
      if (!q.fly && left > 0 && left <= 3) { const n = Math.ceil(left), z = n - left, pop = 1 + 0.55 * Math.max(0, 1 - z / 0.2), y = Math.max(P.cy - P.R + 10, q.y - 78); A.text(g, String(n), q.x, y, 118 * pop, { align: 'center', weight: 900, spacing: 0, outline: true, color: n === 1 ? '#ff5a3c' : '#ffe27a' }); }
    }
    if (sim.winnerT >= 0 && sim.winner >= 0 && t - sim.winnerT > 0.35) { const m = byRid(sim, sim.winner).pm; shades(g, m.x, m.y, sim.r, (t - sim.winnerT - 0.35) / 0.4); }
    g.restore();
  }
  /** Blick und Ausdruck: alle schauen zur nächsten Kartoffel, nahe dran mit Angst; wer sie eben los ist, freut sich. */
  function mood(sim, u) {
    const el = elOf(sim), t = sim.t; let best = null, bd = Infinity, me = false, mood = '';
    for (let p = 0; p < X().NP; p++) {
      if (el['st' + p] === 2 && el['hr' + p] === u.rid) me = true;
      if (el['st' + p] === 2 && el['pr' + p] === u.rid && t - el['ht' + p] < 0.7) mood = 'win';
      const q = spudAt(sim, el, p); if (!q || (el['st' + p] === 2 && el['hr' + p] === u.rid)) continue; const d = Math.hypot(q.x - u.pm.x, q.y - u.pm.y); if (d < bd) { bd = d; best = q; }
    }
    if (me) return { look: [0, -1], fear: true };
    if (!best) return null;
    return { look: [(best.x - u.pm.x) / (bd || 1), (best.y - u.pm.y) / (bd || 1)], fear: bd < 330, mood };
  }

  // ------------------------------------------------------------------ Texte
  const WORDS = ['YOURS!', 'NOPE!', 'TAKE IT!', 'HOT! HOT!', 'BYE!', 'NOT ME!', 'CATCH!'];
  function overlay(P, g) { g.save(); try { texts(P, g); } finally { g.restore(); } }
  function texts(P, g) {
    const sim = P.sim, t = sim.t, el = elOf(sim), SF = EBS.KnockoutHunt.SAFE, cx = X().PAN.cx;
    const line = (s, y, size, col, k, pop = 1) => A.text(g, s, cx, y, size * pop, { align: 'center', weight: 900, spacing: 2, outline: true, color: col, alpha: k, max: 860 });
    if (t < 3) { const k = fade(t + 0.01, 0.01, 2.5, 0.4); line('HOT POTATO', 226, 138, '#ffffff', k); line('DON\'T HOLD IT!', 322, 78, '#ffd34d', k); }
    // Wörter beim Weitergeben
    const last = el.ne ? el['et' + (el.ne - 1)] : -1;
    for (const q of sim.notes) if (q.what === 'pass' && t >= q.t && t - q.t < 0.75 && q.t > last) { const a = t - q.t, k = fade(a, 0.04, 0.45, 0.26), s = 1 + 0.5 * Math.max(0, 1 - a / 0.12); A.text(g, WORDS[(q.n * 3 + sim.seed) % WORDS.length], clamp(q.x, 170, 780), clamp(q.y + 92 - 34 * a, 440, 1330), 50 * s, { align: 'center', weight: 900, spacing: 1, outline: true, color: '#ffffff', alpha: k }); }
    for (const q of sim.notes) {
      const a = t - q.t; if (a < 0 || q.kind !== 'potato') continue;
      if (q.what === 'double' && a < 2.1) line('DOUBLE POTATO!', 270, 118, '#ff7a3c', fade(a, 0.06, 1.7, 0.3), 1 + 0.45 * Math.max(0, 1 - a / 0.2));
      if (q.what === 'final' && a < 2.1) line('FINAL TWO!', 270, 126, '#ffe27a', fade(a, 0.06, 1.7, 0.3), 1 + 0.45 * Math.max(0, 1 - a / 0.2));
    }
    const win = sim.winnerT >= 0 ? Math.max(0, 1 - (t - sim.winnerT) / 0.25) : 1; let n = 0;
    for (let k = el.ne - 1; k >= 0; k--) { const a = t - el['et' + k] - 0.3; if (a < 0 || a > 1.75) continue; const q = fade(a, 0.1, 1.3, 0.3) * win; if (q > 0) P.outTag(g, sim.roster[el['er' + k]], 'TURNED INTO FRIES', el['ex' + k], clamp(el['ey' + k] + 40, 520, SF.bottom ? 1310 : 1500) + (n && Math.abs(el['ey' + k] - el['ey' + (k + 1)]) < 90 ? 90 : 0), q); n++; }
    if (sim.winnerT >= 0 && sim.winner >= 0) { const a = t - sim.winnerT, k = fade(a, 0.12, 99, 0.3); line(sim.roster[sim.winner].name, 226, 142, '#ffffff', k, 1 + 0.35 * Math.max(0, 1 - a / 0.25)); line('STAYS COOL!', 322, 88, '#8fe9ff', k); }
  }
  EBS.KnockoutPotatoArt = { install, back, front, overlay, mood };
})(typeof window !== 'undefined' ? window : globalThis);
