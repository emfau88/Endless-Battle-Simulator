/* Marble Knockout · SANTA IS DROPPING GIFTS, Zeichnung (levels/santa.js, 23.12.2026).
 *
 * Weihnachtsnacht: Sternenhimmel mit Mond, Hügel mit Tannen und Hütten, Lichterketten unter den Rampen. Der Schlitten mit
 * zwei Rentieren hängt oben im Bild, das Geschenk fliegt zum Ziel (Bahn aus Abwurf, Ziel und Zeit), dort Wirkung je Art.
 * Unter der letzten Rampe steht das Haus im Schnitt: Kamin, Stube, Weihnachtsbaum.
 *
 * Liest nur Zustand, Plan und Zeit (Seek-Regel); kosmetischer Zufall nur über A.hash. Wird vor art.js geladen; install(A)
 * ruft der Renderer (meldet die Welt xmasNight an).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#16203a';
  const COL = { good: '#4dff8f', bad: '#ff5648', gold: '#ffd34d', ice: '#a8ecff' };
  const BULB = ['#ff4a5e', '#4dff8f', '#ffd34d', '#5ab8ff', '#ff8be0'];
  let A = null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);
  const colorOf = (kind) => (kind === 5 ? COL.gold : EBS.KnockoutSanta.GOOD[kind] ? COL.good : COL.bad);

  // ------------------------------------------------------------------ Welt
  function flakes(g, v, t, cell, share, vy, r0, r1, a) {
    const oy = vy * t, r = Math.floor((v.y0 - oy) / cell) - 1, r2 = Math.floor((v.y1 - oy) / cell) + 1, c = Math.floor(v.x0 / cell) - 1, c2 = Math.floor(v.x1 / cell) + 1;
    g.fillStyle = `rgba(255,255,255,${a})`;
    for (let y = r; y <= r2; y++) for (let x = c; x <= c2; x++) {
      const h = H(x * 13 + cell, y * 7 + 3); if (h > share) continue;
      const px = (x + H(x * 3 + 1, y * 5 + cell)) * cell + 16 * Math.sin(t * (0.6 + h) + h * 40), py = (y + H(y * 11 + cell, x + 2)) * cell + oy;
      g.beginPath(); g.arc(px, py, r0 + (r1 - r0) * H(x, y), 0, TAU); g.fill();
    }
  }
  function fir(g, x, y, h, snow) {
    for (let i = 0; i < 3; i++) {
      const ty = y - i * h * 0.26, tw = h * 0.34 * (1 - i * 0.22), th = h * 0.42;
      g.fillStyle = i % 2 ? '#1b4a4c' : '#163f43'; g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x, ty - th); g.lineTo(x + tw, ty); g.closePath(); g.fill();
      if (snow) { g.fillStyle = 'rgba(205,226,250,0.8)'; g.beginPath(); g.moveTo(x - tw * 0.45, ty - th * 0.55); g.lineTo(x, ty - th); g.lineTo(x + tw * 0.45, ty - th * 0.55); g.quadraticCurveTo(x, ty - th * 0.4, x - tw * 0.45, ty - th * 0.55); g.fill(); }
    }
  }
  function hut(g, x, y, s) {
    const gl = g.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.3, s * 1.5); gl.addColorStop(0, 'rgba(255,196,100,0.4)'); gl.addColorStop(1, 'rgba(255,196,100,0)');
    g.fillStyle = gl; g.fillRect(x - s * 1.5, y - s * 1.8, s * 3, s * 3);
    g.fillStyle = '#4c2f2c'; g.fillRect(x - s * 0.5, y - s * 0.55, s, s * 0.6);
    g.fillStyle = '#dfeaff'; g.beginPath(); g.moveTo(x - s * 0.68, y - s * 0.48); g.lineTo(x, y - s); g.lineTo(x + s * 0.68, y - s * 0.48); g.closePath(); g.fill();
    g.fillStyle = '#ffd27a'; g.fillRect(x - s * 0.32, y - s * 0.36, s * 0.22, s * 0.2); g.fillRect(x + s * 0.1, y - s * 0.36, s * 0.22, s * 0.2);
  }
  const ridge = (x, k) => k * 900 + 60 * Math.sin(x / 210 + k * 1.7) + 26 * Math.sin(x / 90 + k * 3.1);
  function install(art) {
    if (A) return;
    A = art;
    const B = A.LOOKS.snowday;
    A.LOOKS.xmasNight = {
      S: { ...B.S, vignette: 'rgba(4,8,30,0.5)', marbleShadow: 'rgba(5,10,35,0.45)', track: { ...B.S.track, shadow: 'rgba(3,8,30,0.5)' } },
      depth: [[0, '#0b1740'], [0.45, '#16275c'], [0.8, '#2b2b66'], [1, '#3a2a5c']], gold: 0, outline: B.outline, eyes: true,
      far(g, v, t) {
        const c0 = Math.floor(v.x0 / 90), c1 = Math.floor(v.x1 / 90), r0 = Math.floor(v.y0 / 90), r1 = Math.floor(v.y1 / 90);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const h = H(c * 17 + 3, r * 29 + 5); if (h > 0.55) continue;
          g.fillStyle = `rgba(255,250,225,${(0.35 + 0.5 * Math.abs(Math.sin(t * (0.5 + h) + h * 60))).toFixed(2)})`;
          g.beginPath(); g.arc((c + H(c, r)) * 90, (r + H(r, c + 7)) * 90, 1.2 + 2 * H(c + 4, r), 0, TAU); g.fill();
        }
        flakes(g, v, t, 170, 0.75, 34, 1.5, 3, 0.55);
      },
      mid(g, v, t) {
        for (let k = Math.floor((v.y0 - 700) / 900); k * 900 < v.y1 + 120; k++) {
          const top = k * 900 - 90, gr = g.createLinearGradient(0, top, 0, top + 620);
          gr.addColorStop(0, 'rgba(92,120,186,0.75)'); gr.addColorStop(0.4, 'rgba(60,82,146,0.5)'); gr.addColorStop(1, 'rgba(40,50,110,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(v.x0 - 20, top + 640);
          for (let x = v.x0 - 20; x <= v.x1 + 20; x += 18) g.lineTo(x, ridge(x, k));
          g.lineTo(v.x1 + 20, top + 640); g.closePath(); g.fill();
          for (let c = Math.floor(v.x0 / 150) - 1; c * 150 < v.x1 + 150; c++) {
            const h = H(c * 7 + k, k * 5 + 2), x = (c + 0.2 + 0.6 * H(c, k + 9)) * 150;
            if (h < 0.18) hut(g, x, ridge(x, k) + 8, 62); else if (h < 0.8) fir(g, x, ridge(x, k) + 10, 90 + 90 * H(k + 3, c), true);
          }
        }
        flakes(g, v, t, 260, 0.8, 74, 3, 5.5, 0.8);
      },
      track: B.track, peg: B.peg,
    };
    A.LOOKS.xmasNightHoch = A.LOOKS.xmasNight;
  }

  // ------------------------------------------------------------------ Bausteine der Zeichnung
  /** Fläche mit dunklem Rand. */
  function shape(g, fill, w, draw) { g.beginPath(); draw(g); g.lineWidth = w; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill(); }
  function line(g, pts, w, col, rim = 5) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [ww, c] of rim ? [[w + rim, OUT], [w, col]] : [[w, col]]) { g.lineWidth = ww; g.strokeStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  }
  function gift(g, x, y, s, rot, box, band) {
    g.save(); g.translate(x, y); g.rotate(rot);
    shape(g, box, 6, (q) => q.roundRect(-s, -s * 0.8, 2 * s, 1.8 * s, s * 0.14));
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(-s * 0.94, -s * 0.76, 1.88 * s, s * 0.34);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(s * 0.5, -s * 0.76, s * 0.44, 1.7 * s);
    g.fillStyle = band; g.fillRect(-s * 0.2, -s * 0.8, s * 0.4, 1.8 * s); g.fillRect(-s, -s * 0.06, 2 * s, s * 0.34);
    for (const k of [-1, 1]) shape(g, band, 4, (q) => q.ellipse(k * s * 0.42, -s * 1.02, s * 0.42, s * 0.24, k * 0.5, 0, TAU));
    shape(g, band, 4, (q) => q.arc(0, -s * 0.9, s * 0.18, 0, TAU));
    g.restore();
  }
  const giftFor = (g, x, y, s, rot, kind) => (kind === 5 ? gift(g, x, y, s, rot, '#ffcf3a', '#ff4a5e') : EBS.KnockoutSanta.GOOD[kind] ? gift(g, x, y, s, rot, '#22b45a', '#fff3b0') : gift(g, x, y, s, rot, '#e2293a', '#ffffff'));
  function star(g, x, y, s, a) { g.globalAlpha = a; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, r = i % 2 ? s * 0.28 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r, y + Math.sin(q) * r); } g.closePath(); g.fill(); g.globalAlpha = 1; }

  function deer(g, x, y, t, ph, red) {
    const q = t * 9 + ph, hop = 5 * Math.sin(q);
    g.save(); g.translate(x, y + hop);
    for (const [lx, p] of [[-30, 0], [-20, 2.4], [22, 1.2], [32, 3.6]]) { const a = 0.75 * Math.sin(q + p); line(g, [lx, 12, lx + 20 * Math.sin(a), 32, lx + 32 * Math.sin(a) - 8, 50], 8, '#7b4a2a'); }
    shape(g, '#9a6238', 6, (c) => c.ellipse(0, 4, 46, 21, -0.06, 0, TAU));
    shape(g, '#f6ead8', 4, (c) => c.ellipse(-46, -4, 9, 7, 0.6, 0, TAU));
    line(g, [34, -2, 52, -34], 20, '#9a6238');
    line(g, [48, -48, 42, -70, 30, -80], 5, '#d9b27a', 4); line(g, [42, -66, 52, -82], 5, '#d9b27a', 4);
    line(g, [58, -48, 62, -72, 54, -88], 5, '#d9b27a', 4); line(g, [61, -66, 74, -80], 5, '#d9b27a', 4);
    shape(g, '#a56c40', 6, (c) => c.ellipse(64, -40, 21, 14, 0.25, 0, TAU));
    shape(g, '#9a6238', 4, (c) => c.ellipse(46, -46, 10, 5, 0.7, 0, TAU));
    g.fillStyle = OUT; g.beginPath(); g.arc(64, -45, 3.4, 0, TAU); g.fill();
    if (red) { const gl = g.createRadialGradient(84, -36, 0, 84, -36, 34); gl.addColorStop(0, 'rgba(255,60,50,0.85)'); gl.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = gl; g.fillRect(50, -70, 68, 68); }
    shape(g, red ? '#ff3b30' : '#2b1a14', 3, (c) => c.arc(84, -36, red ? 8 : 5, 0, TAU));
    line(g, [16, -14, 20, 22], 6, '#d92b3c', 3); g.fillStyle = COL.gold; g.beginPath(); g.arc(21, 22, 5, 0, TAU); g.fill();
    g.restore();
  }
  function sleigh(g, el, sim) {
    const t = sim.t, k = clamp(el.vx / 110, -1, 1), flip = Math.abs(k) < 0.18 ? 0.18 * el.dir : k;
    let throwK = 0, kind = 0;
    for (let i = 0; i < el.n; i++) { const a = t - el['ga' + i]; if (a >= 0 && a < 0.45) { throwK = 1 - a / 0.45; } }
    const next = el.n < EBS.KnockoutSanta.G.max ? el.plan(sim).list[el.n] : null; if (next) kind = next.kind;
    g.save(); g.translate(el.sx, el.sy);
    // Sternenstaub hinter dem Schlitten
    g.fillStyle = '#ffe9a0';
    for (let i = 0; i < 16; i++) { const p = (t * 0.9 + i / 16) % 1, s = 5 + 9 * H(i, 3); star(g, -flip * (120 + 210 * p), 44 + 40 * (H(i, 8) - 0.5) + 46 * p, s * (1 - 0.6 * p), 0.95 * (1 - p)); }
    g.scale(flip * 1.14, 1.14); g.rotate(clamp(el.vy / 2600, -0.12, 0.12) - 0.05);
    line(g, [60, 22, 128, 8, 240, 2], 4, '#ffd98a', 3);
    deer(g, 228, 4, t, 1.6, true); deer(g, 142, 10, t, 0, false);
    // Sack
    shape(g, '#2f8f4e', 6, (q) => { q.moveTo(-104, 22); q.bezierCurveTo(-142, -34, -112, -82, -72, -84); q.bezierCurveTo(-34, -84, -22, -30, -34, 22); q.closePath(); });
    gift(g, -92, -86, 17, -0.3, '#e2293a', '#ffffff'); gift(g, -56, -92, 15, 0.25, '#ffcf3a', '#e2293a');
    // Santa
    shape(g, '#e02c3a', 6, (q) => { q.moveTo(-30, 26); q.bezierCurveTo(-38, -28, -14, -54, 10, -54); q.bezierCurveTo(38, -52, 48, -14, 42, 26); q.closePath(); });
    g.fillStyle = '#2a1a1a'; g.fillRect(-32, 0, 76, 10); g.fillStyle = COL.gold; g.fillRect(2, -2, 16, 14);
    shape(g, '#ffd9b8', 5, (q) => q.arc(12, -68, 21, 0, TAU));
    shape(g, '#ffffff', 5, (q) => { q.moveTo(-10, -66); q.bezierCurveTo(-12, -34, 6, -24, 18, -26); q.bezierCurveTo(36, -30, 38, -52, 33, -64); q.quadraticCurveTo(14, -54, -10, -66); });
    shape(g, '#e02c3a', 5, (q) => { q.moveTo(-12, -78); q.quadraticCurveTo(0, -116, 26, -104); q.quadraticCurveTo(-18, -112, -34, -86); q.quadraticCurveTo(-20, -96, 34, -80); q.closePath(); });
    shape(g, '#e02c3a', 5, (q) => { q.moveTo(-10, -80); q.bezierCurveTo(-6, -112, -26, -112, -38, -92); q.bezierCurveTo(-26, -122, 26, -122, 34, -80); q.closePath(); });
    shape(g, '#ffffff', 4, (q) => q.arc(-39, -88, 9, 0, TAU)); shape(g, '#ffffff', 4, (q) => q.roundRect(-14, -86, 50, 12, 6));
    g.fillStyle = OUT; g.beginPath(); g.arc(14, -68, 3, 0, TAU); g.arc(26, -67, 3, 0, TAU); g.fill();
    g.fillStyle = '#ff9d86'; g.beginPath(); g.arc(23, -61, 5, 0, TAU); g.fill();
    // Arm: hält das nächste Geschenk hoch, wirft es nach unten
    const ax = 36 + 26 * throwK, ay = -84 + 84 * throwK;
    line(g, [18, -36, (18 + ax) / 2 + 12, (-36 + ay) / 2 + 4, ax, ay], 17, '#e02c3a');
    shape(g, '#ffffff', 4, (q) => q.arc(ax, ay, 10, 0, TAU));
    if (throwK < 0.35 && next && sim.winnerT < 0) giftFor(g, ax + 6, ay - 28, 20, -0.15, kind);
    // Schlitten
    line(g, [-116, 74, 66, 74, 96, 62, 100, 44], 8, COL.gold); line(g, [-74, 54, -80, 74], 6, COL.gold, 4); line(g, [36, 54, 40, 74], 6, COL.gold, 4);
    shape(g, '#c81f33', 7, (q) => { q.moveTo(-122, -12); q.quadraticCurveTo(-134, 58, -78, 60); q.lineTo(48, 60); q.quadraticCurveTo(90, 56, 84, 6); q.quadraticCurveTo(62, 8, 54, 22); q.lineTo(-78, 22); q.quadraticCurveTo(-104, 20, -102, -14); q.closePath(); });
    g.strokeStyle = COL.gold; g.lineWidth = 5; g.beginPath(); g.moveTo(-94, 36); g.quadraticCurveTo(-20, 52, 62, 34); g.stroke();
    for (let i = 0; i < 6; i++) { g.fillStyle = Math.floor(t * 3 + i) % 2 ? BULB[i % 5] : '#fff6d0'; g.beginPath(); g.arc(-86 + i * 28, 40 + 6 * Math.sin(i / 5 * Math.PI), 5, 0, TAU); g.fill(); }
    g.restore();
  }

  // ------------------------------------------------------------------ Haus und Stube (hinter den Murmeln)
  function bricks(g, x0, y0, x1, y1) {
    g.fillStyle = '#8c3b32'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    for (let y = y0, r = 0; y < y1; y += 22, r++) for (let x = x0 - (r % 2 ? 22 : 0), i = 0; x < x1; x += 44, i++) { g.fillStyle = `rgba(${H(r, i) < 0.5 ? '255,170,130' : '60,10,20'},${(0.06 + 0.12 * H(i, r)).toFixed(2)})`; g.fillRect(x + 1.5, y + 1.5, 41, 19); g.strokeStyle = 'rgba(50,16,22,0.7)'; g.lineWidth = 3; g.strokeRect(x, y, 44, 22); }
    g.restore();
  }
  function tree(g, x, y, h, t) {
    const gl = g.createRadialGradient(x, y - h * 0.5, 0, x, y - h * 0.5, h * 0.8); gl.addColorStop(0, 'rgba(255,220,130,0.4)'); gl.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = gl; g.fillRect(x - h, y - h * 1.3, 2 * h, h * 1.5);
    shape(g, '#6b4226', 6, (q) => q.rect(x - 16, y - 40, 32, 40));
    for (let i = 0; i < 4; i++) { const ty = y - 32 - i * h * 0.2, w = h * 0.36 * (1 - i * 0.21); shape(g, i % 2 ? '#1f8a4c' : '#187a42', 6, (q) => { q.moveTo(x - w, ty); q.quadraticCurveTo(x, ty + 22, x + w, ty); q.lineTo(x, ty - h * 0.33); q.closePath(); }); }
    for (let i = 0; i < 26; i++) { const f = H(i, 5), yy = y - 44 - f * h * 0.78, w = h * 0.33 * (1 - f) * 0.86, xx = x + (2 * H(i, 9) - 1) * w, on = Math.floor(t * 2.5 + i * 0.7) % 3; g.fillStyle = BULB[i % 5]; g.globalAlpha = on ? 1 : 0.45; g.shadowColor = BULB[i % 5]; g.shadowBlur = on ? 14 : 0; g.beginPath(); g.arc(xx, yy, 7.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = '#ffe27a'; g.shadowColor = '#ffe27a'; g.shadowBlur = 26; star(g, x, y - h * 0.97, 34, 1); g.shadowBlur = 0;
  }
  function house(g, sim) {
    const S = EBS.KnockoutSanta, { MOUTH: M, CEIL, FLOOR, RAMPS, D, W } = S, q = RAMPS[RAMPS.length - 1], t = sim.t, xa = 20, xb = W - 20;
    // Hauswand unter der letzten Rampe
    const gr = g.createLinearGradient(0, M.y - 200, 0, CEIL); gr.addColorStop(0, '#5b3040'); gr.addColorStop(1, '#43243a');
    g.fillStyle = gr; g.beginPath(); g.moveTo(xb, q.at(xb)); g.lineTo(M.x1, M.y); g.lineTo(M.x1, CEIL); g.lineTo(xb, CEIL); g.closePath(); g.fill();
    g.fillRect(xa, M.y - 10, M.x0 - xa, CEIL - M.y + 10);
    g.strokeStyle = 'rgba(20,8,24,0.35)'; g.lineWidth = 3; for (let y = M.y + 24; y < CEIL; y += 34) { g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke(); }
    for (const x of [600, 860]) { const y = M.y + 60; g.fillStyle = 'rgba(255,205,110,0.18)'; g.fillRect(x - 24, y - 24, 168, 148); shape(g, '#ffcf78', 8, (c) => c.roundRect(x, y, 120, 100, 8)); line(g, [x + 60, y, x + 60, y + 100], 5, '#3a2030', 0); line(g, [x, y + 50, x + 120, y + 50], 5, '#3a2030', 0); }
    // Stube
    const w = g.createLinearGradient(0, CEIL, 0, FLOOR); w.addColorStop(0, '#7d2f3c'); w.addColorStop(1, '#a34a45'); g.fillStyle = w; g.fillRect(xa, CEIL, xb - xa, FLOOR - CEIL + 40);
    g.fillStyle = 'rgba(255,220,170,0.07)'; for (let x = xa; x < xb; x += 72) g.fillRect(x, CEIL, 36, FLOOR - CEIL);
    const fl = g.createRadialGradient(S.CH.cx, FLOOR - 80, 20, S.CH.cx, FLOOR - 80, 620); fl.addColorStop(0, `rgba(255,170,70,${(0.42 + 0.06 * Math.sin(t * 11)).toFixed(3)})`); fl.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = fl; g.fillRect(xa, CEIL, xb - xa, FLOOR - CEIL + 40);
    // Kaminsims mit offener Feuerstelle unter dem Schacht
    const c = S.CH.cx, fw = 3.4 * D, fy = CEIL + 3.1 * D;
    bricks(g, c - fw, CEIL, c + fw, FLOOR + 10);
    g.fillStyle = '#1d0f16'; g.fillRect(M.x0, CEIL, M.x1 - M.x0, fy - CEIL + 4); g.beginPath(); g.moveTo(c - 2.3 * D, FLOOR + 10); g.lineTo(c - 2.3 * D, fy + 60); g.quadraticCurveTo(c, fy - 40, c + 2.3 * D, fy + 60); g.lineTo(c + 2.3 * D, FLOOR + 10); g.closePath(); g.fill();
    shape(g, '#7a4a28', 6, (p) => p.roundRect(c - fw - 26, fy - 34, fw + 26 - 1.4 * D, 26, 6)); shape(g, '#7a4a28', 6, (p) => p.roundRect(c + 1.4 * D, fy - 34, fw + 26 - 1.4 * D, 26, 6));
    [-2.9, -2, 2, 2.9].forEach((k, i) => { const x = c + k * D, y = fy - 8, s = Math.sin(t * 1.6 + i) * 0.06; g.save(); g.translate(x, y); g.rotate(s); shape(g, i % 2 ? '#22b45a' : '#e2293a', 5, (p) => { p.moveTo(-13, 6); p.lineTo(13, 6); p.lineTo(13, 46); p.quadraticCurveTo(34, 52, 28, 66); p.lineTo(-4, 66); p.quadraticCurveTo(-14, 62, -13, 46); p.closePath(); }); shape(g, '#fff', 4, (p) => p.roundRect(-17, 0, 34, 14, 6)); g.restore(); });
    tree(g, 790, FLOOR + 4, 430, t);
    gift(g, 650, FLOOR - 24, 30, 0, '#5ab8ff', '#ffffff'); gift(g, 905, FLOOR - 26, 32, 0.05, '#e2293a', '#ffe27a'); gift(g, 850, FLOOR - 18, 24, -0.05, '#22b45a', '#ffffff');
    // Boden und Teppich, darunter Schnee und Erde
    g.fillStyle = '#5a3324'; g.fillRect(xa, FLOOR + 6, xb - xa, 60); g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(xa, FLOOR + 6, xb - xa, 6);
    shape(g, '#c93a4c', 5, (p) => p.roundRect(170, FLOOR + 2, 420, 18, 9));
    g.fillStyle = '#dfeaff'; g.fillRect(-400, FLOOR + 66, W + 800, 40); g.fillStyle = '#26305f'; g.fillRect(-400, FLOOR + 104, W + 800, 900);
    // Schornstein außen: Ziegel links und rechts der Öffnung, dunkler Schacht
    g.fillStyle = '#1d0f16'; g.fillRect(M.x0, M.y - 0.4 * D, M.x1 - M.x0, CEIL - M.y + 0.4 * D);
    bricks(g, M.x0 - 62, M.y - S.CH.up * D, M.x0 - 4, CEIL); bricks(g, M.x1 + 4, M.y + 16, M.x1 + 62, CEIL);
    shape(g, '#ffffff', 6, (p) => p.roundRect(M.x0 - 76, M.y - S.CH.up * D - 24, 86, 32, 16));
    // Pfeil und Schild am Ziel
    const bob = 9 * Math.sin(t * 5), ax = (M.x0 + M.x1) / 2, ay = M.y - 2.6 * D + bob;
    if (sim.winnerT < 0) { g.shadowColor = COL.gold; g.shadowBlur = 22; shape(g, COL.gold, 6, (p) => { p.moveTo(ax - 16, ay - 50); p.lineTo(ax + 16, ay - 50); p.lineTo(ax + 16, ay); p.lineTo(ax + 40, ay); p.lineTo(ax, ay + 44); p.lineTo(ax - 40, ay); p.lineTo(ax - 16, ay); p.closePath(); }); g.shadowBlur = 0; }
    if (sim.winnerT < 0) A.text(g, 'FINISH', ax + 30, M.y - 4.9 * D, 52, { align: 'center', weight: 900, spacing: 3, outline: true, color: '#ffe9a8' });
  }
  /** Lichterketten unter den Rampen (im Bild). */
  function lights(g, sim, v) {
    for (const q of EBS.KnockoutSanta.RAMPS) {
      const x0 = Math.min(q.xa, q.xb) + 20, x1 = Math.max(q.xa, q.xb) - 20; if (q.last || Math.max(q.ya, q.yb) < v.y0 - 60 || Math.min(q.ya, q.yb) > v.y1 + 60) continue;
      const n = Math.floor((x1 - x0) / 58), y = (x) => q.at(x) + 22 + 9 * Math.abs(Math.sin((x - x0) / 58 / 3 * Math.PI));
      g.strokeStyle = 'rgba(10,30,30,0.9)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const x = x0 + i * 29; g[i ? 'lineTo' : 'moveTo'](x, y(x)); } g.stroke();
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * 58, c = BULB[(i + q.i) % 5], on = Math.floor(sim.t * 2 + i + q.i) % 3 !== 0;
        if (on) { const gl = g.createRadialGradient(x, y(x) + 8, 0, x, y(x) + 8, 26); gl.addColorStop(0, c + 'aa'); gl.addColorStop(1, c + '00'); g.fillStyle = gl; g.fillRect(x - 26, y(x) - 18, 52, 52); }
        g.globalAlpha = on ? 1 : 0.5; g.fillStyle = c; g.beginPath(); g.ellipse(x, y(x) + 8, 6, 9, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      }
    }
  }
  // save und restore: Strichenden und Ecken dürfen nicht ins nächste Bild durchschlagen (Seek-Regel)
  function back(g, sim, v) { g.save(); if (v.y1 > EBS.KnockoutSanta.RAMPS[EBS.KnockoutSanta.RAMPS.length - 1].ya - 300) house(g, sim); lights(g, sim, v); g.restore(); }

  // ------------------------------------------------------------------ Geschenke und Wirkung (vor den Murmeln)
  function effects(g, el, sim) {
    const S = EBS.KnockoutSanta, G = S.G, t = sim.t, r = sim.r;
    for (let k = 0; k < el.n; k++) {
      const u = sim.runners.find((q) => q.rid === el['gr' + k]), m = u.pm, kind = el['gk' + k], col = colorOf(kind), a = t - el['ga' + k];
      if (el['gt' + k] < 0) {
        // Marke am Ziel und Geschenk im Flug
        const q = clamp(a / G.fly, 0, 1), e = q * q * (1.6 - 0.6 * q), x = el['gx' + k] + (m.x - el['gx' + k]) * (1 - (1 - q) * (1 - q)), y = el['gy' + k] + 20 + (m.y - r - el['gy' + k] - 20) * e;
        const R = r * (2.7 - 1.1 * q), rot = t * 2;
        g.save(); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 16; g.lineCap = 'round';
        for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(m.x, m.y, R, rot + i * TAU / 4, rot + i * TAU / 4 + 0.95); g.stroke(); }
        g.shadowBlur = 0; g.fillStyle = col; for (let i = 1; i < 7; i++) { const p = clamp((a - i * 0.045) / G.fly, 0, 1); if (a < i * 0.045) continue; const pe = p * p * (1.6 - 0.6 * p); star(g, el['gx' + k] + (m.x - el['gx' + k]) * (1 - (1 - p) * (1 - p)), el['gy' + k] + 20 + (m.y - r - el['gy' + k] - 20) * pe, 13 - i, 0.75 - i * 0.1); }
        g.restore();
        g.save(); g.shadowColor = col; g.shadowBlur = 26; giftFor(g, x, y, 31, 0.5 * Math.sin(a * 9), kind); g.restore();
        continue;
      }
      const w = t - el['gt' + k]; if (w > 1.6) continue;
      const n = sim.notes.find((q) => q.t === el['gt' + k] && q.rid === el['gr' + k] && (q.kind === 'luck' || q.kind === 'bad')); if (!n) continue;
      // Papierfetzen beim Auspacken
      if (w < 0.6) { g.save(); for (let i = 0; i < 14; i++) { const an = TAU * H(i, k), sp = 130 + 260 * H(k, i + 4); g.globalAlpha = 1 - w / 0.6; g.fillStyle = i % 3 ? col : '#ffffff'; g.save(); g.translate(n.x + Math.cos(an) * sp * w, n.y + Math.sin(an) * sp * w + 500 * w * w); g.rotate(an + w * 12); g.fillRect(-8, -5, 16, 10); g.restore(); } g.restore(); }
      const live = m.active && !u.out;
      if (kind <= 1 && live) {
        const T = kind ? G.rocket.T + 0.5 : G.turbo.T, v = Math.hypot(m.vx, m.vy) || 1, dx = -m.vx / v, dy = -m.vy / v;
        if (w < T + 0.25) A.capAura(g, m, r, w, T, col);
        if (w < T) { const L = r * (kind ? 3.4 : 2.2) * (0.85 + 0.15 * Math.sin(t * 55)), bx = m.x + dx * r * 0.8, by = m.y + dy * r * 0.8, fg = g.createLinearGradient(bx, by, bx + dx * L, by + dy * L); fg.addColorStop(0, 'rgba(255,245,150,0.95)'); fg.addColorStop(0.45, 'rgba(255,150,40,0.8)'); fg.addColorStop(1, 'rgba(255,60,20,0)'); g.save(); g.globalAlpha = Math.min(1, (T - w) / 0.3); g.fillStyle = fg; g.beginPath(); g.moveTo(bx - dy * r * 0.6, by + dx * r * 0.6); g.quadraticCurveTo(bx + dx * L * 0.5, by + dy * L * 0.5, bx + dx * L, by + dy * L); g.quadraticCurveTo(bx + dx * L * 0.5, by + dy * L * 0.5, bx + dy * r * 0.6, by - dx * r * 0.6); g.closePath(); g.fill(); g.restore(); }
      } else if (kind === 2 && w < 0.75) {
        // Kastenteufel: Feder mit Boxhandschuh schnellt aus dem Paket in Wurfrichtung
        const d0 = m.vx < 0 ? -1 : 1, e = w < 0.1 ? w / 0.1 : 1 - 0.75 * smooth((w - 0.3) / 0.45), L = 96 * e, x0 = n.x - d0 * 74, y0 = n.y + 8;
        g.save(); g.globalAlpha = Math.min(1, (0.75 - w) / 0.2); gift(g, x0, y0 + 6, 24, 0, '#e2293a', '#ffffff');
        const pts = []; for (let i = 0; i <= 8; i++) pts.push(x0 + d0 * L * i / 8, y0 - 14 - L * 0.25 * i / 8 + (i % 2 ? 10 : -10)); line(g, pts, 5, '#dfe6f2', 4);
        const gx = x0 + d0 * (L + 16), gy = y0 - 14 - L * 0.25; shape(g, '#ff3b30', 6, (q) => q.arc(gx, gy, 24, 0, TAU)); shape(g, '#ff6a5e', 4, (q) => q.arc(gx - d0 * 4, gy - 15, 10, 0, TAU)); g.restore();
        if (w < 0.35) { g.save(); g.fillStyle = '#fff3a0'; star(g, n.x, n.y, 90 * (0.5 + w * 2), 1 - w / 0.35); g.restore(); }
      } else if (kind === 3 && w < 0.8) {
        const RB = G.bomb.R * 2 * r, e = 1 - (1 - Math.min(1, w / 0.4)) ** 2; g.save(); g.globalAlpha = 1 - smooth(w / 0.8);
        const gr = g.createRadialGradient(n.x, n.y, RB * e * 0.3, n.x, n.y, RB * e + 1); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.75, 'rgba(225,242,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(n.x, n.y, RB * e + 1, 0, TAU); g.fill();
        g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const an = TAU * (i + H(i, k)) / 26, d = RB * e * (0.55 + 0.6 * H(k, i)); g.beginPath(); g.arc(n.x + Math.cos(an) * d, n.y + Math.sin(an) * d + 120 * w * w, 7 + 14 * H(i, 2), 0, TAU); g.fill(); } g.restore();
      } else if (kind === 4 && live && w < G.ice.T + 0.35) {
        const melt = clamp((w - G.ice.T) / 0.35, 0, 1), s = r * 1.42 * (1 + 0.25 * Math.max(0, 1 - w / 0.12)) ; g.save(); g.globalAlpha = 1 - melt; g.translate(m.x, m.y); g.rotate(0.08 * Math.sin(k * 5));
        g.fillStyle = 'rgba(150,225,255,0.5)'; g.strokeStyle = '#eaffff'; g.lineWidth = 5; g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, 11); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * 0.62, -s * 0.2); g.lineTo(-s * 0.2, -s * 0.62); g.moveTo(-s * 0.62, s * 0.2); g.lineTo(-s * 0.42, 0); g.stroke();
        if (w > G.ice.T - 0.35) { g.strokeStyle = 'rgba(60,130,180,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-s, -s * 0.3); g.lineTo(-s * 0.2, 0); g.lineTo(0, s * 0.5); g.lineTo(s * 0.4, s); g.moveTo(-s * 0.2, 0); g.lineTo(s * 0.5, -s * 0.4); g.lineTo(s, -s * 0.3); g.stroke(); } g.restore();
      } else if (kind === 5 && el['gp' + k] >= 0 && w < 1.3) {
        const o = sim.runners.find((q) => q.rid === el['gp' + k]).pm, al = 1 - smooth((w - 0.5) / 0.8); g.save(); g.strokeStyle = COL.gold; g.shadowColor = COL.gold; g.shadowBlur = 24; g.lineCap = 'round'; g.globalAlpha = al;
        for (const p of [m, o]) { g.lineWidth = 8; g.beginPath(); g.arc(p.x, p.y, r * (1.5 + 1.2 * w), t * 9, t * 9 + 4.4); g.stroke(); }
        const cx = (m.x + o.x) / 2, cy = (m.y + o.y) / 2; for (const s of [-1, 1]) { g.lineWidth = 7; g.setLineDash([26, 22]); g.lineDashOffset = -s * t * 260; g.beginPath(); g.moveTo(m.x, m.y); g.quadraticCurveTo(cx + s * 190, cy, o.x, o.y); g.stroke(); } g.restore();
      }
    }
  }
  function front(g, sim) {
    const el = sim.stage.elements.find((e) => e.type === 'santa'); if (!el) return;
    g.save(); effects(g, el, sim); sleigh(g, el, sim); g.restore();
  }

  // ------------------------------------------------------------------ Texte
  function overlay(P, g) { g.save(); try { texts(P, g); } finally { g.restore(); } }
  function texts(P, g) {
    const sim = P.sim, W = sim.W, Hh = sim.H, cam = sim.cam, now = sim.t, SF = EBS.KnockoutHunt.SAFE, sw = W - SF.right, name = (r) => sim.roster[r].name;
    if (now < 2.7) {
      const k = fade(now + 0.01, 0.01, 2.2, 0.4);
      A.text(g, "SANTA'S DROPPING", W / 2, 585, 100, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: k, max: W * 0.86 });
      A.text(g, 'GIFTS!', W / 2, 700, 128, { align: 'center', weight: 900, spacing: 4, outline: true, color: '#ffe27a', alpha: k });
      const y = 1255, k2 = fade(now + 0.01, 0.01, 1.15, 0.3); g.save(); g.globalAlpha = k2; g.fillStyle = 'rgba(8,14,40,0.8)'; g.beginPath(); g.roundRect(W / 2 - 350, y - 52, 700, 104, 52); g.fill(); gift(g, W / 2 - 300, y + 4, 24, 0, '#22b45a', '#fff3b0'); gift(g, W / 2 + 18, y + 4, 24, 0, '#e2293a', '#ffffff'); g.restore();
      A.text(g, 'LUCKY', W / 2 - 254, y + 18, 50, { weight: 900, spacing: 2, color: COL.good, alpha: k2 }); A.text(g, 'TROUBLE', W / 2 + 62, y + 18, 50, { weight: 900, spacing: 1, color: '#ff8a7e', alpha: k2 });
    }
    const win = sim.winnerT >= 0 ? Math.max(0, 1 - (now - sim.winnerT) / 0.3) : 1, what = EBS.KnockoutSanta.KINDS, placed = [];
    const list = sim.notes.filter((q) => (q.kind === 'luck' || q.kind === 'bad') && what.includes(q.what) && now >= q.t && now - q.t < 1.7).slice(-2);
    for (const q of list) {
      const kind = what.indexOf(q.what), age = now - q.t, k = fade(age, 0.1, 1.15, 0.4) * win; if (k <= 0) continue;
      const x = W / 2 + (q.x - cam.x) * cam.z, up = Hh / 2 + (q.y - cam.y) * cam.z - 2.1 * sim.r - 24 * Math.min(1, age / 0.4), col = colorOf(kind), lab = kind === 5 ? 'SWAPPED WITH THE LEADER!' : `${q.what}!`;
      let sy = clamp(up, now < 2.9 ? 800 : 560, Hh - SF.bottom - 20), b = P.outTag(g, sim.roster[q.rid], lab, x, sy, k, true, col);
      for (let n = 0; n < 5 && placed.some((p) => b.x0 < p.x0 + p.w && p.x0 < b.x0 + b.w && b.y0 < p.y0 + p.h + 6 && p.y0 < b.y0 + b.h + 6); n++) { sy -= b.h + 8; b = P.outTag(g, sim.roster[q.rid], lab, x, sy, k, true, col); }
      placed.push(P.outTag(g, sim.roster[q.rid], lab, x, sy, k, false, col));
    }
    if (sim.winnerT >= 0 && sim.winner >= 0) {
      const k = fade(now - sim.winnerT, 0.15, 99, 0.3), pop = 1 + 0.3 * Math.max(0, 1 - (now - sim.winnerT) / 0.25), y = 560;
      A.text(g, name(sim.winner), W / 2, y, 170 * pop, { align: 'center', weight: 900, spacing: 3, outline: true, alpha: k, color: '#ffffff', max: W * 0.86 });
      A.text(g, 'WINS CHRISTMAS!', W / 2, y + 108, 92, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#ffe27a', max: sw * 0.94 });
    }
  }
  EBS.KnockoutSantaArt = { install, back, front, overlay };
})(typeof window !== 'undefined' ? window : globalThis);
