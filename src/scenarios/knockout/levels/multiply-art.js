/* Marble Knockout · ×2 OR ×3: WHO BREAKS OUT FIRST?, Zeichnung (levels/multiply.js, 29.12.2026).
 *
 * Sonnengelber Süßwarenladen: Markise, Leuchtschild mit der Frage, zwei Kaugummi-Automaten aus Emaille. CANDY ist ein
 * eingewickeltes Pfefferminzbonbon, GALAXY ein dicker Planet mit Ring. Die Babys sind fertige kleine Bilder (Sprites) mit
 * Augen; sie schauen nach oben, wenn der Tritt kommt. Das Schild sagt alles an, es schwebt keine Schrift im Bild.
 * Alles Wichtige liegt oberhalb von y 1440 (darunter liegt in der Shorts-Ansicht der Titel).
 *
 * Alles hängt an der Bildzeit tv (Seek-Regel): In der Feier läuft sie mit, danach rückwärts bis null. Lage der Babys dann
 * aus el.hist, sonst aus dem Zustand. Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#3a1030', WARM = '#ff3b57', COOL = '#4a4be0', GOLD = '#ffd23a', CREAM = '#fff6e6';
  /** Farben je Automat: Emaille hell, mittel, dunkel; Schrift. */
  const SKIN = [{ hi: '#ff8a95', mid: '#f5304f', lo: '#a8123a', ink: '#ff3b57', glow: '#ff9fa8' }, { hi: '#9a9cff', mid: '#4d4fe6', lo: '#26229a', ink: '#5556f2', glow: '#a9b4ff' }];
  /** Baby-Farben: warm für ×2, kühl für ×3; s: weißer Streifen oder Punkt wie bei der Großen. */
  const BABY = [[['#ff4660'], ['#ff7fa6'], ['#ff8a3c'], ['#fff3f0', '#f5304f'], ['#e02247'], ['#ffb3c6']], [['#5a5cf0'], ['#8a55ee'], ['#35b4f5'], ['#5b35c0', '#ffe9a8'], ['#3b86f0'], ['#b79cff']]];
  let A = null, still = null, sprites = new Map(), sprK = 0;                 // Bilder-Vorrat: hängt nur am Maßstab
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const H = (a, b) => A.hash(a, b);
  const X = () => EBS.KnockoutMultiply;
  const elOf = (sim) => sim.stage.elements.find((e) => e.type === 'multiply');
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
  function shape(g, fill, w, draw, line = OUT) { g.beginPath(); draw(g); if (w) { g.lineWidth = w; g.strokeStyle = line; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }
  const lin = (g, x0, y0, x1, y1, ...st) => { const c = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, q]) => c.addColorStop(p, q)); return c; };
  const rad = (g, x, y, r0, r1, ...st) => { const c = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([p, q]) => c.addColorStop(p, q)); return c; };
  function letters(g, s, x, y, size, fill, line, w, o = {}) {
    g.font = `900 ${size}px ${A.S.font}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = (o.sp || 0) + 'px';
    if (o.max) { const m = g.measureText(s).width; if (m > o.max) { size *= o.max / m; g.font = `900 ${size}px ${A.S.font}`; } }
    g.lineJoin = 'round'; if (w) { g.lineWidth = w; g.strokeStyle = line; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.candyshop = { S: { vignette: 'rgba(120,40,0,0.10)', marbleShadow: 'rgba(70,30,40,0.35)' }, depth: [[0, '#ffd84a'], [1, '#ffb52e']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {} };
    A.LOOKS.candyshopHoch = A.LOOKS.candyshop;
  }

  // ------------------------------------------------------------------ Bildzeit und Lage
  /** Alles, was das Bild braucht, zur Bildzeit tv. */
  function scene(sim) {
    const el = elOf(sim), M = X(), tv = M.viewTime(el, sim.t), back = tv < sim.t - 1e-9, notes = sim.notes.filter((n) => n.kind === 'mul' && n.t <= tv + 1e-9), pl = M.plan(sim).side;
    const h = back ? el.hist[clamp(Math.round(tv / M.C.hist), 0, el.hist.length - 1)] : null, n = h ? h.length / 3 : el.bx.length, open = [0, 1].map((g) => el['b' + g] >= 0 && tv >= el['b' + g]);
    const at = h ? (i) => [h[3 * i] / 4, h[3 * i + 1] / 4, h[3 * i + 2] >> 4, h[3 * i + 2] & 15] : (i) => [el.bx[i], el.by[i], el.bs[i], el.bg[i]], num = [0, 0]; for (let i = 0; i < n; i++) num[h ? h[3 * i + 2] >> 4 : el.bs[i]]++;
    return { el, tv, back, notes, pl, n, at, num, open, won: el.win >= 0 && tv >= el.wT ? el.win : -1, fly: back ? 0 : 1 };
  }
  const lastOf = (S, what, g) => { for (let i = S.notes.length - 1; i >= 0; i--) if (S.notes[i].what === what && (g === undefined || S.notes[i].g === g)) return S.notes[i]; return null; };
  const since = (S, what, g) => { const q = lastOf(S, what, g); return q ? S.tv - q.t : 99; };

  // ------------------------------------------------------------------ festes Bild: Laden, Schild, Theke
  function room(g) {
    g.fillStyle = lin(g, 0, 0, 0, 1440, [0, '#ffd23f'], [0.6, '#ffc42c'], [1, '#ffab1f']); g.fillRect(0, 0, 1080, 1440);
    g.save(); g.translate(540, 760); for (let i = 0; i < 28; i += 2) { g.fillStyle = 'rgba(255,240,170,0.42)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1500, i / 28 * TAU, (i + 1) / 28 * TAU); g.fill(); } g.restore();
    g.fillStyle = rad(g, 540, 760, 60, 900, [0, 'rgba(255,250,220,0.75)'], [1, 'rgba(255,250,220,0)']); g.fillRect(0, 0, 1080, 1440);
    g.fillStyle = 'rgba(232,120,10,0.16)'; for (let y = 0; y < 26; y++) for (let x = 0; x < 20; x++) { const r = 9 * clamp((y - 8) / 18, 0, 1); if (r > 0.6) { g.beginPath(); g.arc(28 + x * 56 + (y % 2) * 28, 420 + y * 42, r, 0, TAU); g.fill(); } }
    // Lutscher und Zuckerstangen am Rand
    for (const [x, y, r, a, c] of [[34, 1110, 58, -0.12, '#ff5f8a'], [1050, 930, 60, 0.14, '#6a6cff'], [540, 1160, 52, 0, '#2fc6b4']]) {
      g.save(); g.translate(x, y); g.rotate(a); shape(g, CREAM, 8, (z) => z.roundRect(-8, r - 6, 16, 420, 8)); shape(g, c, 9, (z) => z.arc(0, 0, r, 0, TAU)); g.save(); g.beginPath(); g.arc(0, 0, r - 4, 0, TAU); g.clip();
      g.lineWidth = r * 0.2; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60, b = q * TAU * 2.4, d = q * r; g[i ? 'lineTo' : 'moveTo'](d * Math.cos(b), d * Math.sin(b)); } g.stroke(); g.restore();
      shape(g, 'rgba(255,255,255,0.7)', 0, (z) => z.ellipse(-r * 0.4, -r * 0.5, r * 0.24, r * 0.12, -0.7, 0, TAU)); g.restore();
    }
    // Riesige Schrift auf der Wand: ×2 und ×3
    for (const s of [0, 1]) { g.save(); g.translate(X().CX[s], 462); g.rotate(s ? 0.05 : -0.05); letters(g, s ? '×3' : '×2', 7, 12, 238, 'rgba(160,70,0,0.28)', 'rgba(160,70,0,0.28)', 34); letters(g, s ? '×3' : '×2', 0, 0, 238, SKIN[s].ink, '#ffffff', 34);
      g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); g.restore(); }
    // „OR“ dazwischen
    g.save(); g.translate(540, 492); g.rotate(-0.08); shape(g, 'rgba(160,70,0,0.25)', 0, (z) => z.arc(5, 9, 58, 0, TAU)); shape(g, '#ffffff', 9, (z) => z.arc(0, 0, 56, 0, TAU)); letters(g, 'OR', 0, 4, 62, OUT); g.restore();
    counter(g);
  }
  function counter(g) {
    const y = X().FLOOR; g.fillStyle = lin(g, 0, y - 6, 0, 1920, [0, '#7d1650'], [0.35, '#65103f'], [1, '#3d0828']); g.fillRect(0, y - 6, 1080, 500);
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect(i * 80 - 20, y + 60, 80, 500); }
    showcase(g, y + 92);
    // Spitzenborte unter der Platte
    for (let i = 0; i < 16; i++) shape(g, i % 2 ? '#ffe4ee' : '#ffffff', 6, (z) => { z.moveTo(i * 72 - 36, y + 34); z.arc(i * 72, y + 34, 36, Math.PI, 0, true); z.closePath(); });
    shape(g, lin(g, 0, y - 8, 0, y + 40, [0, '#ffffff'], [0.5, '#ffe3ec'], [1, '#ffb9cf']), 8, (z) => z.rect(-20, y - 4, 1120, 42)); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, y + 1, 1080, 7);
  }
  /** Vitrine unter der Theke: zwei Böden mit Gebäck, bewusst gedämpft (hier liegt in der Shorts-Ansicht der Titel). */
  function showcase(g, y) {
    shape(g, '#2c0620', 8, (z) => z.roundRect(28, y, 1024, 430, 26)); g.save(); g.beginPath(); g.roundRect(28, y, 1024, 430, 26); g.clip(); g.fillStyle = lin(g, 0, y, 0, y + 400, [0, '#8a2a58'], [0.5, '#6a1a46'], [1, '#4a0f32']); g.fillRect(28, y, 1024, 430);
    for (const x of [200, 540, 880]) { g.fillStyle = rad(g, x, y + 8, 6, 330, [0, 'rgba(255,220,150,0.42)'], [1, 'rgba(255,220,150,0)']); g.fillRect(28, y, 1024, 430); }
    for (let row = 0; row < 2; row++) { const by = y + 186 + row * 204; for (let i = 0; i < 7; i++) sweet(g, 116 + i * 141, by, (i * 3 + row * 2) % 4, i + row * 7); shape(g, lin(g, 0, by, 0, by + 20, [0, '#ffd9e6'], [1, '#d4849f']), 6, (z) => z.rect(20, by, 1040, 18)); }
    g.fillStyle = 'rgba(255,255,255,0.10)'; for (const [x, w] of [[120, 90], [250, 34], [760, 120]]) { g.beginPath(); g.moveTo(x + 150, y); g.lineTo(x + 150 + w, y); g.lineTo(x + w - 60, y + 430); g.lineTo(x - 60, y + 430); g.fill(); } g.fillStyle = 'rgba(60,8,40,0.30)'; g.fillRect(28, y, 1024, 430); g.restore();
    shape(g, null, 9, (z) => z.roundRect(28, y, 1024, 430, 26), '#ffc22e');
  }
  function sweet(g, x, y, kind, n) {
    const c = ['#ff8fb4', '#7fd8c8', '#ffcf5a', '#b79cff'][(n * 7 + 1) % 4]; g.save(); g.translate(x, y);
    if (kind === 0) { shape(g, '#e0a25a', 7, (z) => z.arc(0, -54, 54, 0, TAU)); shape(g, c, 0, (z) => { for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 46 + 4 * Math.sin(a * 6 + n); z.lineTo(r * Math.cos(a), -54 + r * Math.sin(a)); } }); shape(g, '#7a2a50', 6, (z) => z.arc(0, -54, 17, 0, TAU)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + n; g.save(); g.translate(32 * Math.cos(a), -54 + 32 * Math.sin(a)); g.rotate(a * 3); g.fillStyle = ['#ffffff', '#f5304f', '#4d4fe6'][i % 3]; g.fillRect(-7, -2.5, 14, 5); g.restore(); } }
    else if (kind === 1) { shape(g, '#ffe4c2', 7, (z) => { z.moveTo(-34, 0); z.lineTo(-46, -52); z.lineTo(46, -52); z.lineTo(34, 0); z.closePath(); }); g.lineWidth = 4; g.strokeStyle = 'rgba(160,80,40,0.45)'; for (const q of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(q * 60, -4); g.lineTo(q * 80, -48); g.stroke(); } for (const [w, h] of [[54, -58], [40, -82], [24, -104]]) shape(g, c, 6, (z) => z.ellipse(0, h, w, 19, 0, 0, TAU)); shape(g, '#f5304f', 5, (z) => z.arc(0, -126, 12, 0, TAU)); }
    else if (kind === 2) { for (let i = 0; i < 3; i++) { const by = -20 - i * 36; shape(g, c, 6, (z) => z.roundRect(-46, by - 16, 92, 34, 17)); g.fillStyle = '#fff3e0'; g.fillRect(-44, by - 3, 88, 8); } }
    else { shape(g, 'rgba(255,255,255,0.22)', 6, (z) => z.roundRect(-44, -110, 88, 110, [12, 12, 20, 20]), '#ffe4ec'); for (let i = 0; i < 14; i++) shape(g, ['#f5304f', '#5a5cf0', '#ffcf5a', '#7fd8c8', '#ff8fb4'][(i + n) % 5], 3, (z) => z.arc(-28 + (i % 4) * 19 + (Math.floor(i / 4) % 2) * 7, -14 - Math.floor(i / 4) * 18, 10, 0, TAU)); shape(g, '#ffc22e', 6, (z) => z.roundRect(-48, -126, 96, 20, 8)); }
    g.restore();
  }
  function awning(g) {
    for (let i = 0; i < 12; i++) { const x = i * 98 - 48; shape(g, i % 2 ? '#ffffff' : '#ff4f74', 7, (z) => { z.moveTo(x, -20); z.lineTo(x + 98, -20); z.lineTo(x + 98, 74); z.arc(x + 49, 74, 49, 0, Math.PI); z.closePath(); }); g.fillStyle = 'rgba(90,10,50,0.10)'; g.fillRect(x + 66, -20, 32, 98); }
    g.fillStyle = lin(g, 0, 0, 0, 60, [0, 'rgba(90,10,50,0.35)'], [1, 'rgba(90,10,50,0)']); g.fillRect(0, 0, 1080, 60);
  }
  function stillImage(g) {
    const k = g.getTransform().a, key = k.toFixed(4); if (!still || still.key !== key) { const c = document.createElement('canvas'); c.width = Math.ceil(1200 * k); c.height = Math.ceil(2040 * k); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, 60 * k, 60 * k); q.fillStyle = '#ffc42c'; q.fillRect(-60, -60, 1200, 1500); q.fillStyle = '#4a0a30'; q.fillRect(-60, 1440, 1200, 600); room(q); still = { key, c }; }
    g.drawImage(still.c, -60, -60, 1200, 2040);
  }
  /** Leuchtschild: stellt die Frage und sagt alles Wichtige an. */
  function sign(g, S) {
    const M = X(), t = S.tv, x = 540, y = 214, w = 430, h = 108, near = S.num[0] >= 200 && S.num[1] >= 200, wt = S.won >= 0 ? t - S.el.wT : -1, fresh = S.won >= 0 ? wt : near ? Math.min(since(S, 'crack', 0), since(S, 'crack', 1)) : 9, z = 1 + 0.13 * Math.max(0, 1 - fresh / 0.2) * (S.back ? 0 : 1);
    for (const s of [-1, 1]) { g.lineWidth = 12; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x + s * 300, 60); g.lineTo(x + s * 300, y - h); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffd9a0'; g.stroke(); }
    awning(g);
    g.save(); g.translate(x, y); g.scale(z, z); shape(g, 'rgba(150,60,0,0.28)', 0, (q) => q.roundRect(-w + 8, -h + 16, 2 * w, 2 * h, 46));
    const c = S.won < 0 ? '#f5304f' : SKIN[S.won].mid; shape(g, lin(g, 0, -h, 0, h, [0, mix(c.startsWith('#') ? c : '#f5304f', '#ffffff', 0.3)], [0.5, c], [1, mix(c, '#3a0020', 0.35)]), 10, (q) => q.roundRect(-w, -h, 2 * w, 2 * h, 46)); shape(g, lin(g, 0, -h, 0, h, [0, '#3a0f3c'], [1, '#5a1650']), 6, (q) => q.roundRect(-w + 30, -h + 30, 2 * w - 60, 2 * h - 60, 26));
    // Glühbirnen laufen um das Schild; beim Sieg blinken alle
    const N = 34, P = 4 * (w + h) - 60; for (let i = 0; i < N; i++) { let d = i / N * P, bx, by; const W2 = 2 * w - 30, H2 = 2 * h - 30; if (d < W2) { bx = -w + 15 + d; by = -h + 15; } else if (d < W2 + H2) { bx = w - 15; by = -h + 15 + d - W2; } else if (d < 2 * W2 + H2) { bx = w - 15 - (d - W2 - H2); by = h - 15; } else { bx = -w + 15; by = h - 15 - (d - 2 * W2 - H2); }
      const on = S.won >= 0 || near ? Math.floor(t * 9 + i) % 2 === 0 : (Math.floor(t * 7) + i) % 3 === 0; if (on) { g.fillStyle = rad(g, bx, by, 2, 24, [0, 'rgba(255,236,150,0.75)'], [1, 'rgba(255,220,120,0)']); g.fillRect(bx - 24, by - 24, 48, 48); } shape(g, on ? '#fffbe0' : '#e8a93c', 3, (q) => q.arc(bx, by, 8.5, 0, TAU)); }
    const say = (a, b, col, s1 = 88, s2 = 88) => { g.shadowColor = col === '#ffffff' ? 'rgba(255,120,180,0.9)' : 'rgba(255,200,80,0.8)'; g.shadowBlur = 22 * g.getTransform().a; letters(g, a, 0, b ? -34 : 4, s1, col, null, 0, { max: 730, sp: 2 }); if (b) letters(g, b, 0, 41, s2, '#ffffff', null, 0, { max: 730, sp: 2 }); g.shadowBlur = 0; };
    if (S.won >= 0) say(S.won ? '×3 WINS!' : '×2 WINS!', wt > 0.5 ? (S.won ? 'SLOW BUT STRONG' : 'FAST BEATS BIG') : '', '#ffe14a', wt > 0.5 ? 96 : 134, 50);
    else if (S.num[0] >= M.CAP || S.num[1] >= M.CAP) say("IT'S ABOUT", 'TO BLOW!', Math.floor(t * 12) % 2 ? '#ffe14a' : '#ffffff'); else if (near) say('ONE MORE', 'STOMP!', Math.floor(t * 9) % 2 ? '#ffe14a' : '#ffffff');
    else say('WHO BREAKS', 'OUT FIRST?', '#ffe14a');
    g.restore();
  }

  // ------------------------------------------------------------------ Babys
  /** Fertiges Bild eines Babys: Farbe, Blick (n normal, u nach oben, x zugekniffen, o erschrocken, h fröhlich). */
  function sprite(k, side, v, r, mood) {
    if (k !== sprK) { sprites = new Map(); sprK = k; } const key = side * 100000 + v * 10000 + Math.round(r * 10) * 10 + 'nuxoh'.indexOf(mood); let c = sprites.get(key); if (c) return c;
    const p = 3, d = 2 * (r + p); c = document.createElement('canvas'); c.width = c.height = Math.ceil(d * k); const g = c.getContext('2d'); g.scale(c.width / d, c.width / d); g.translate(r + p, r + p);
    const [a, b] = BABY[side][v], q = g.createRadialGradient(-r * 0.36, -r * 0.42, r * 0.06, 0, 0, r * 1.05); q.addColorStop(0, mix(a, '#ffffff', 0.62)); q.addColorStop(0.42, a); q.addColorStop(1, mix(a, '#2a0030', 0.36)); shape(g, q, 0, (z) => z.arc(0, 0, r, 0, TAU));
    if (b) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = b; if (side) for (const [x, y, s] of [[-0.55, 0.5, 0.17], [0.6, -0.5, 0.15], [0.2, 0.72, 0.12], [-0.1, -0.78, 0.12]]) { g.beginPath(); g.arc(x * r, y * r, s * r, 0, TAU); g.fill(); } else for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / 3 * TAU + 0.3, i / 3 * TAU + 1.25); g.fill(); } g.restore(); }
    g.lineWidth = Math.max(1.3, r * 0.1); g.strokeStyle = mix(a, '#33052c', 0.68); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2 + 0.6, 0, TAU); g.stroke();
    shape(g, 'rgba(255,255,255,0.85)', 0, (z) => z.ellipse(-r * 0.42, -r * 0.56, r * 0.22, r * 0.11, -0.62, 0, TAU));
    const ey = -r * 0.02; for (const s of [-1, 1]) { const ex = s * r * 0.36;
      if (mood === 'x' || mood === 'h') { g.lineWidth = Math.max(1.3, r * 0.13); g.strokeStyle = OUT; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); if (mood === 'x') { g.moveTo(ex - s * -0.16 * r, ey - r * 0.18); g.lineTo(ex - s * 0.12 * r, ey); g.lineTo(ex + s * 0.16 * r, ey + r * 0.18); } else g.arc(ex, ey + r * 0.12, r * 0.2, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); continue; }
      const er = r * (mood === 'o' ? 0.33 : 0.29); shape(g, '#ffffff', 0, (z) => z.ellipse(ex, ey, er * 0.92, er, 0, 0, TAU)); shape(g, '#200a2a', 0, (z) => z.arc(ex + (mood === 'u' ? 0 : s * -0.04 * r), ey + (mood === 'u' ? -r * 0.13 : r * 0.03), r * (mood === 'o' ? 0.12 : 0.16), 0, TAU)); }
    if (r > 9) { g.lineWidth = Math.max(1.1, r * 0.09); g.strokeStyle = OUT; g.lineCap = 'round'; if (mood === 'o' || mood === 'u') shape(g, '#7a1030', 0, (z) => z.ellipse(0, r * 0.52, r * 0.12, r * (mood === 'o' ? 0.17 : 0.1), 0, 0, TAU)); else { g.beginPath(); g.arc(0, r * (mood === 'x' ? 0.68 : 0.36), r * 0.19, mood === 'x' ? Math.PI * 1.15 : 0.2, mood === 'x' ? Math.PI * 1.85 : Math.PI - 0.2); g.stroke(); } }
    sprites.set(key, c); return c;
  }
  function babies(g, S, side, loose) {
    const M = X(), k = g.getTransform().a, mood = side === null ? null : moodOf(S, side), born = S.el;
    for (let i = 0; i < S.n; i++) {
      const [x, y, s, gen] = S.at(i); if (loose ? !S.open[s] : s !== side || S.open[s]) continue;
      const r = M.RB[s][gen], a = S.tv - (born['w' + s] < 0 ? -9 : splitTime(S, s, gen, y)), pop = a < 0.2 && !loose ? 0.72 + 0.28 * back1(a / 0.2) : 1, v = Math.floor(H(i, 5 + s) * 6) % 6;
      const m = loose ? (S.tv - S.el['b' + s] < 0.55 ? 'o' : H(i, 8) < 0.72 ? 'h' : 'n') : mood === 'n' && S.tv > 1 && H(i, Math.floor(S.tv * 0.9 + H(i, 3))) < 0.06 ? 'x' : mood, c = sprite(k, s, v, r, m), d = (r + 3) * pop;
      const px = Math.round((x - d) * k) / k, py = Math.round((y - d) * k) / k; g.drawImage(c, px, py, 2 * d, 2 * d);
    }
  }
  /** Beginn der laufenden Teilung an der Höhe y (nur für das Aufploppen). */
  function splitTime(S, g, gen, y) { const M = X(), q = lastOf(S, 'stomp', g); return q && q.up === gen ? q.t + M.C.wave * clamp((y - M.JAR.y0) / (M.JAR.y1 - M.JAR.y0), 0, 1) : -9; }
  function moodOf(S, g) { const a = Math.min(since(S, 'stomp', g), since(S, 'jam', g)), P = pose(S, g); if (a < 0.24) return 'x'; if (S.num[g] >= 200) return 'o'; return P.z > 26 ? 'u' : 'n'; }

  // ------------------------------------------------------------------ Automat
  function machine(g, S, i) {
    const M = X(), { JAR, BTN } = M, cx = M.CX[i], K = SKIN[i], t = S.tv, open = S.open[i], n = S.num[i], bt = open ? t - S.el['b' + i] : -1, full = n >= M.CAP && !open;
    const P = pose(S, i), hit = Math.min(since(S, 'stomp', i), since(S, 'jam', i)), stress = clamp((n - 60) / 200, 0, 1), jig = open || S.back ? 0 : hit < 0.3 ? 5 * (1 - hit / 0.3) * Math.sin(hit * 62) : full ? 5 * Math.sin(t * 88) : stress > 0.8 ? 1.3 * Math.sin(t * 66 + i) : 0, bulge = full && !S.back ? M.bulge(S.el, i, t) : 0;
    g.save(); g.translate(cx + jig, 0);
    g.fillStyle = rad(g, 0, 1436, 20, 280, [0, 'rgba(120,40,10,0.45)'], [1, 'rgba(120,40,10,0)']); g.save(); g.translate(0, 1436); g.scale(1, 0.14); g.translate(0, -1436); g.fillRect(-300, 1150, 600, 580); g.restore();
    const steel = lin(g, -190, 0, 190, 0, [0, '#8c93b5'], [0.18, '#f6f8ff'], [0.5, '#b9c0dc'], [0.8, '#eef1ff'], [1, '#7f86a8']), enamel = lin(g, -212, 0, 212, 0, [0, K.lo], [0.14, K.mid], [0.3, K.hi], [0.42, K.mid], [0.86, K.mid], [1, K.lo]);
    // Rückwand hält den Kopf, auch wenn das Glas weg ist
    shape(g, steel, 8, (z) => z.rect(-34, JAR.y0 - 30, 68, JAR.y1 - JAR.y0 + 60)); g.fillStyle = 'rgba(40,20,70,0.2)'; g.fillRect(-34, JAR.y0 - 6, 68, 30);
    const x0 = -JAR.w - 11 - bulge, w = 2 * (JAR.w + 11 + bulge), jar = (z, p = 0) => z.roundRect(x0 + p, JAR.y0 - 10 + p, w - 2 * p, JAR.y1 - JAR.y0 + 20 - 2 * p, [34, 34, 52, 52]);
    if (!open) {
      shape(g, lin(g, 0, JAR.y0, 0, JAR.y1, [0, i ? '#1d1a5c' : '#5c1238'], [1, i ? '#34309a' : '#8c1d4c']), 0, (z) => jar(z)); g.save(); g.beginPath(); jar(g); g.clip(); g.fillStyle = rad(g, 0, 1090, 20, 300, [0, i ? 'rgba(130,150,255,0.4)' : 'rgba(255,150,170,0.42)'], [1, 'rgba(0,0,0,0)']); g.fillRect(-260, 860, 520, 480); g.restore();
      g.save(); g.translate(-cx - jig, 0); babies(g, S, i, false); g.restore();
      glass(g, S, i, jar, x0, w);
    } else jagged(g, S, i);
    // Fuß mit Schild
    shape(g, enamel, 9, (z) => { z.moveTo(-196, 1330); z.lineTo(196, 1330); z.quadraticCurveTo(206, 1400, 222, 1436); z.lineTo(-222, 1436); z.quadraticCurveTo(-206, 1400, -196, 1330); z.closePath(); }); shape(g, steel, 7, (z) => z.roundRect(-212, 1318, 424, 24, 12));
    shape(g, CREAM, 6, (z) => z.roundRect(-172, 1354, 344, 64, 20)); letters(g, 'BREAKS AT 500', 0, 1388, 39, OUT, null, 0, { sp: 1 });
    // Kopf: Emaille, Chromrand, Zähler
    shape(g, enamel, 9, (z) => z.roundRect(-214, 752, 428, 134, [44, 44, 18, 18])); shape(g, 'rgba(255,255,255,0.4)', 0, (z) => z.roundRect(-190, 762, 380, 12, 6)); shape(g, steel, 7, (z) => z.roundRect(-222, 872, 444, 26, 13));
    for (const s of [-1, 1]) shape(g, '#fff3d0', 4, (z) => z.arc(s * 188, 826, 8, 0, TAU));
    const pop = hit < 0.32 && !(since(S, 'jam', i) < 0.32) ? 1 + 0.2 * Math.sin(Math.PI * clamp(hit / 0.32, 0, 1)) : 1, jam = since(S, 'jam', i), jm = jam < next(S, i, 'jam'), hot = n >= 200;
    shape(g, lin(g, 0, 784, 0, 866, [0, '#1a0a22'], [1, '#34123e']), 7, (z) => z.roundRect(-160, 782, 320, 86, 22)); g.save(); g.beginPath(); g.roundRect(-160, 782, 320, 86, 22); g.clip(); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 786; y < 868; y += 8) g.fillRect(-160, y, 320, 3); g.restore();
    g.save(); g.translate(0, 827); g.scale(pop, pop); g.shadowColor = hot ? 'rgba(255,190,40,0.95)' : K.glow; g.shadowBlur = 20 * g.getTransform().a; const txt = jm ? 'JAMMED' : String(n); if (!jm || (jam * 2.6) % 1 < 0.76) letters(g, txt, 0, 2, jm ? 57 : 88, jm ? '#ffcf4a' : hot ? '#ffe14a' : '#ffffff', null, 0, { sp: 2 }); g.restore();
    button(g, S, i, P, K); g.restore();
  }
  /** Dauer bis zum nächsten Tritt nach einem Patzer (so lange klemmt der Knopf). */
  function next(S, g, what) { const q = lastOf(S, what, g); if (!q) return -1; const e = S.pl[g][q.n + 1]; return e ? e.t - q.t : 0; }
  function button(g, S, i, P, K) {
    const y = X().BTN + P.press, w = 118; shape(g, '#2a1030', 0, (z) => z.ellipse(0, 756, w + 20, 17, 0, 0, TAU)); shape(g, lin(g, -w, 0, w, 0, [0, '#c98410'], [0.3, '#ffe98a'], [0.6, '#ffc22e'], [1, '#b06c08']), 8, (z) => z.roundRect(-w - 14, 742, 2 * w + 28, 22, 11));
    shape(g, lin(g, -w, 0, w, 0, [0, '#d99a14'], [0.25, '#fff0a0'], [0.6, '#ffc833'], [1, '#c07c10']), 8, (z) => { z.moveTo(-w, y + 16); z.lineTo(-w, 750); z.lineTo(w, 750); z.lineTo(w, y + 16); z.closePath(); });
    shape(g, rad(g, -30, y + 6, 6, 150, [0, '#fffbd8'], [0.5, '#ffdf55'], [1, '#f5ab1c']), 8, (z) => z.ellipse(0, y + 15, w, 19, 0, 0, TAU)); shape(g, 'rgba(255,255,255,0.75)', 0, (z) => z.ellipse(-46, y + 9, 40, 5, -0.05, 0, TAU));
  }
  /** Glas vor den Babys: Glanz, Rand, Risse je nach Druck. */
  function glass(g, S, i, jar, x0, w) {
    const { JAR } = X(), n = S.num[i]; g.save(); g.beginPath(); jar(g); g.clip();
    g.fillStyle = lin(g, x0, 0, x0 + w, 0, [0, 'rgba(255,255,255,0.36)'], [0.07, 'rgba(255,255,255,0.06)'], [0.9, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0.28)']); g.fillRect(x0, 860, w, 500);
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(x0 + 34, 900); g.quadraticCurveTo(x0 + 22, 1090, x0 + 36, 1290); g.lineTo(x0 + 62, 1290); g.quadraticCurveTo(x0 + 48, 1090, x0 + 66, 900); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 82, 900, 14, 380);
    const lev = n >= 500 ? 3 : n >= 200 ? 2 : n >= 100 ? 1 : 0; if (lev) cracks(g, i, lev, S.back ? 1 : clamp(Math.min(since(S, 'crack', i), 9) / 0.12, 0, 1), n >= 500 ? clamp(1 - (S.el['b' + i] - S.tv) / X().C.bulge, 0, 1) : 0); g.restore();
    shape(g, null, 17, (z) => jar(z)); shape(g, null, 9, (z) => jar(z), i ? '#dfe4ff' : '#ffe4ec'); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(x0 + 3, 930); g.lineTo(x0 + 3, 1230); g.stroke();
  }
  function cracks(g, i, lev, fresh, end) {
    const spots = [[90, 1210], [-110, 1120], [30, 1000], [-60, 1270], [130, 960]], m = lev === 1 ? 1 : lev === 2 ? 3 : 5;
    for (const [w, c] of [[9, 'rgba(50,10,60,0.55)'], [4.5, 'rgba(255,255,255,0.96)']]) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
      for (let s = 0; s < m; s++) { const [x, y] = spots[s], nw = s === m - 1 || lev === 2 && s ? fresh : 1, R = (lev === 1 ? 74 : 122 + 60 * (lev - 2) + 70 * end) * nw, arms = 6; for (let a = 0; a < arms; a++) { let px = (i ? -1 : 1) * x, py = y, an = a / arms * TAU + H(s, a + 9 * i); g.moveTo(px, py); for (let q = 0; q < 4; q++) { an += 1.1 * (H(s * 7 + a, q + 20) - 0.5); const l = R / 4 * (0.7 + 0.6 * H(a, q + s)); px += l * Math.cos(an); py += l * Math.sin(an); g.lineTo(px, py); } } }
      g.stroke(); }
  }
  /** Was vom Glas stehen bleibt: Zacken am Fuß und am Kopf. */
  function jagged(g, S, i) {
    const { JAR } = X(); for (const s of [0, 1]) shape(g, 'rgba(235,240,255,0.55)', 6, (z) => { const y = s ? JAR.y1 + 12 : JAR.y0 - 4, d = s ? -1 : 1; z.moveTo(-208, y); for (let q = 0; q <= 12; q++) z.lineTo(-208 + q * 416 / 12, y + d * (q % 2 ? 26 + 62 * H(q, 30 + s + 2 * i) * (q < 3 || q > 9 ? 1.5 : 0.7) : 8)); z.lineTo(208, y); z.closePath(); }, 'rgba(90,40,110,0.75)');
  }
  function shards(g, S) {
    for (const i of [0, 1]) { if (!S.open[i]) continue; const a = S.tv - S.el['b' + i]; if (a > 1.5) continue; const { CX, JAR } = X();
      for (let q = 0; q < 30; q++) { const x0 = CX[i] + 200 * (2 * H(q, 41 + i) - 1), y0 = lerp(JAR.y0, JAR.y1, H(q, 43 + i)), vx = (x0 - CX[i]) * 3.4 + 260 * (H(q, 45) - 0.5), vy = -520 - 700 * H(q, 47), x = x0 + vx * a, y = y0 + vy * a + 1150 * a * a; if (y > 1470) continue; const r = 16 + 30 * H(q, 49); g.save(); g.translate(x, y); g.rotate(TAU * H(q, 51) + a * 9 * (H(q, 53) - 0.5)); g.scale(1, Math.cos(a * 8 + q)); shape(g, 'rgba(240,245,255,0.72)', 4, (z) => { z.moveTo(-r, r * 0.5); z.lineTo(r * 0.2, -r); z.lineTo(r * 0.9, r * 0.7); z.closePath(); }, i ? '#5a5cf0' : '#f5304f'); g.restore(); }
      if (a < 0.16) { g.save(); g.globalAlpha = 1 - a / 0.16; g.fillStyle = rad(g, CX[i], 1100, 40, 620, [0, '#ffffff'], [0.4, 'rgba(255,250,210,0.8)'], [1, 'rgba(255,240,180,0)']); g.fillRect(-60, 300, 1200, 1300); g.restore(); }
      if (a < 0.5) { const p = 1 - (1 - a / 0.5) ** 3; g.lineWidth = 34 * (1 - p); g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - p)})`; g.beginPath(); g.arc(CX[i], 1100, 180 + 420 * p, 0, TAU); g.stroke(); } }
  }

  // ------------------------------------------------------------------ Die zwei Großen
  const JUMP = [0.5, 0.84], HIGH = [128, 214];
  /** Haltung zur Bildzeit: Ort über dem Knopf (x, z hoch), Drehung, Stauchung, Knopfdruck, Ausdruck. */
  function pose(S, g) {
    if (S['p' + g]) return S['p' + g]; const M = X(), L = S.pl[g], t = S.tv, every = M.C.every[g]; let k = -1; while (k + 1 < L.length && L[k + 1].t <= t + 1e-9) k++;
    const cur = k >= 0 ? L[k] : null, nx = L[k + 1], a = cur ? t - cur.t : t - L[0].t + every, b = nx ? nx.t - t : 99, J = JUMP[g], R = M.HR[g], o = { x: 0, z: 0, rot: 0, sq: 0, press: 0, mouth: 'smile', eye: 'n', brow: 0, look: [0, 0.3], arms: 0, k, a, b };
    // Knopf federt nach dem Tritt
    const push = (q) => (q < 0.05 ? q / 0.05 : Math.exp(-(q - 0.05) * 9) * (0.55 + 0.45 * Math.cos((q - 0.05) * 30))); if (cur) o.press = cur.k ? 34 * push(a) : g ? 34 : 0;
    if (nx && b < J) {                                                         // Sprung
      const p = 1 - b / J, miss = !g && !nx.k; if (g) { const u = p < 0.42 ? 1 - (1 - p / 0.42) ** 2 : p < 0.7 ? 1 + 0.05 * Math.sin((p - 0.42) / 0.28 * Math.PI) : 1 - ((p - 0.7) / 0.3) ** 2.2; o.z = HIGH[1] * u; o.rot = p > 0.36 && p < 0.72 ? TAU * smooth((p - 0.36) / 0.36) : 0; o.sq = p > 0.72 ? -0.16 : p < 0.2 ? -0.1 : 0; o.eye = p > 0.7 ? 'grit' : 'wide'; o.mouth = p > 0.7 ? 'grit' : 'open'; o.brow = p > 0.7 ? 1 : 0; }
      else { o.z = HIGH[0] * 4 * p * (1 - p); o.rot = TAU * smooth(p) * (H(k + 5, 2) < 0.5 ? 1 : -1); o.sq = p > 0.8 || p < 0.15 ? -0.1 : 0; o.eye = 'wide'; o.mouth = 'open'; if (miss) { o.x = 152 * smooth(p); o.z = lerp(0, -52, p) + 178 * 4 * p * (1 - p); } }
      o.look = [0, 1]; o.arms = 1; if (!(cur && !cur.k && g)) o.press = 0; else o.press = p > 0.98 ? 34 : 34;
    } else {
      const c = nx ? clamp(1 - (b - J) / 0.16, 0, 1) : 0; o.sq = a < 0.3 && cur ? 0.3 * Math.exp(-a * 11) * Math.cos(a * 34) : 0; o.sq += 0.24 * smooth(c); if (c > 0) { o.brow = 0.8; o.look = [0, 0.8]; o.mouth = 'line'; if (!(cur && !cur.k && g)) o.press = 8 * c; }
      if (cur && !cur.k) {
        if (g) { o.eye = a < 0.25 ? 'grit' : 'wide'; o.look = [0.5 * Math.sin(a * 9), 1]; o.mouth = 'o'; o.brow = -0.6; const s = a - 0.55; if (s > 0 && s < 0.36 && c <= 0) o.z = 24 * Math.abs(Math.sin(s / 0.18 * Math.PI)); o.q = a > 0.2 ? 1 : 0; }
        else if (a < 0.5) { o.x = 152 + 13 * Math.sin(a * 26) * (1 - a); o.z = -52; o.rot = 0.42 * Math.sin(a * 21); o.eye = 'wide'; o.mouth = 'o'; o.look = [0.6, 1]; o.sweat = 1; o.brow = -0.8; }
        else if (a < 0.74 && b > J) { const p = (a - 0.5) / 0.24; o.x = 152 * (1 - smooth(p)); o.z = lerp(-52, 0, p) + 70 * 4 * p * (1 - p); o.eye = 'n'; o.mouth = 'line'; }
      } else if (!g && nx && c <= 0 && a > 0.16) { o.z = 20 * Math.abs(Math.sin((a - 0.16) * 13)); o.look = [0.7 * Math.sin(a * 6), 0.2]; }          // CANDY kann nicht stillstehen
      else if (!cur && c <= 0) { o.brow = 0.8; o.look = [0, 0.8]; o.mouth = 'line'; }                                                                  // erstes Bild: beide zielen schon
      else if (g && nx && c <= 0) { o.sq += 0.035 * Math.sin(a * 7); o.look = [-0.6, 0.35]; o.eye = 'sleepy'; o.mouth = 'line'; }                    // GALAXY schnauft, schaut hinüber
    }
    if (S.num[g] >= 200 && nx && o.eye === 'n') o.eye = 'wide';
    const el = S.el, fin = el['b' + g] >= 0 && t >= el['b' + g];
    if (!nx && !fin) { o.eye = 'wide'; o.mouth = 'o'; o.look = [0, 1]; o.brow = -0.5; o.x = 3 * Math.sin(t * 70); }
    if (fin) { const f = t - el['b' + g], w = el.win === g, j = Math.max(0, f - 0.35); o.press = 0; o.z = f < 0.7 ? 210 * Math.sin(Math.PI * f / 0.7) : (w ? 74 : 34) * Math.abs(Math.sin((f - 0.7) * 6.6)); o.rot = f < 0.7 ? TAU * 2 * smooth(f / 0.7) : 0.12 * Math.sin(j * 6); o.eye = f < 0.5 ? 'wide' : 'happy'; o.mouth = 'open'; o.brow = 0; o.arms = 1; o.crown = w ? smooth((f - 0.55) / 0.3) : 0; o.look = [0, -0.2]; }
    else if (el.win >= 0 && t >= el.wT && el.win !== g) { o.look = [g ? -1 : 1, 0.2]; }
    if (t < 0.0001 && false) o.z = 0; o.y = M.BTN + o.press - R - o.z; S['p' + g] = o; return o;
  }
  function eyes(g, r, o) {
    const [lx, ly] = o.look; for (const s of [-1, 1]) {
      const x = s * r * 0.36, y = -r * 0.1, w = r * 0.29, h = r * (o.eye === 'wide' ? 0.4 : 0.34);
      if (o.eye === 'grit' || o.eye === 'happy') { g.lineWidth = r * 0.13; g.strokeStyle = OUT; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); if (o.eye === 'grit') { g.moveTo(x + s * r * 0.2, y - r * 0.2); g.lineTo(x - s * r * 0.14, y); g.lineTo(x + s * r * 0.2, y + r * 0.2); } else g.arc(x, y + r * 0.16, r * 0.25, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); continue; }
      shape(g, '#ffffff', r * 0.09, (z) => z.ellipse(x, y, w, h, 0, 0, TAU)); const px = x + lx * w * 0.36, py = y + ly * h * 0.36, pr = r * (o.eye === 'wide' ? 0.14 : 0.18); shape(g, '#200a2a', 0, (z) => z.arc(px, py, pr, 0, TAU)); shape(g, '#ffffff', 0, (z) => z.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.36, 0, TAU));
      if (o.eye === 'sleepy') { g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.clip(); g.fillStyle = o.lid; g.fillRect(x - w, y - h, 2 * w, h * 0.92); g.restore(); g.lineWidth = r * 0.07; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x - w, y - h * 0.08); g.lineTo(x + w, y - h * 0.08); g.stroke(); }
      if (o.brow) { g.lineWidth = r * 0.12; g.strokeStyle = OUT; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s * r * 0.24, y - h - r * (o.brow > 0 ? 0.02 : 0.2)); g.lineTo(x + s * r * 0.24, y - h - r * (o.brow > 0 ? 0.2 : 0.06)); g.stroke(); }
    }
    const y = r * 0.42; g.lineWidth = r * 0.1; g.strokeStyle = OUT; g.lineCap = 'round';
    if (o.mouth === 'open') { shape(g, '#7a1030', r * 0.08, (z) => { z.moveTo(-r * 0.3, y - r * 0.08); z.quadraticCurveTo(0, y - r * 0.02, r * 0.3, y - r * 0.08); z.quadraticCurveTo(r * 0.24, y + r * 0.36, 0, y + r * 0.36); z.quadraticCurveTo(-r * 0.24, y + r * 0.36, -r * 0.3, y - r * 0.08); z.closePath(); }); shape(g, '#ff7f9a', 0, (z) => z.ellipse(0, y + r * 0.23, r * 0.15, r * 0.09, 0, 0, TAU)); }
    else if (o.mouth === 'grit') shape(g, '#ffffff', r * 0.08, (z) => z.roundRect(-r * 0.27, y - r * 0.08, r * 0.54, r * 0.2, r * 0.07));
    else if (o.mouth === 'o') shape(g, '#7a1030', r * 0.08, (z) => z.ellipse(0, y + r * 0.06, r * 0.13, r * 0.17, 0, 0, TAU));
    else { g.beginPath(); if (o.mouth === 'line') { g.moveTo(-r * 0.2, y); g.lineTo(r * 0.2, y); } else g.arc(0, y - r * 0.18, r * 0.27, 0.35, Math.PI - 0.35); g.stroke(); }
    for (const s of [-1, 1]) shape(g, 'rgba(255,90,130,0.5)', 0, (z) => z.ellipse(s * r * 0.66, r * 0.26, r * 0.15, r * 0.09, 0, 0, TAU));
  }
  /** CANDY: Pfefferminzbonbon im Papier, die Enden flattern. */
  function candy(g, r, o, t) {
    for (const s of [-1, 1]) { const f = 0.16 * Math.sin(t * 15 + s) + (o.z > 20 ? -0.3 * s * 0 + 0.24 * Math.sin(t * 34) : 0); g.save(); g.scale(s, 1); g.translate(r * 0.86, 0); g.rotate(f);
      shape(g, lin(g, 0, 0, r, 0, [0, '#ff6d84'], [0.35, '#ffd7de'], [1, '#ffffff']), r * 0.1, (z) => { z.moveTo(0, -r * 0.16); z.quadraticCurveTo(r * 0.3, -r * 0.24, r * 0.78, -r * 0.62); for (let i = 0; i < 4; i++) { const y0 = -0.62 + i * 0.31; z.lineTo(r * 0.66, r * (y0 + 0.155)); z.lineTo(r * 0.8, r * (y0 + 0.31)); } z.quadraticCurveTo(r * 0.3, r * 0.24, 0, r * 0.16); z.closePath(); });
      g.lineWidth = r * 0.055; g.strokeStyle = 'rgba(200,30,70,0.55)'; for (const q of [-0.36, 0, 0.36]) { g.beginPath(); g.moveTo(r * 0.12, q * r * 0.24); g.lineTo(r * 0.58, q * r); g.stroke(); } g.restore(); }
    shape(g, '#ffffff', r * 0.17, (z) => z.arc(0, 0, r, 0, TAU)); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.save(); g.rotate(o.rot); for (let i = 0; i < 6; i++) { g.fillStyle = '#f5304f'; g.beginPath(); g.moveTo(0, 0); const a = i / 6 * TAU; g.quadraticCurveTo(r * 0.6 * Math.cos(a - 0.35), r * 0.6 * Math.sin(a - 0.35), r * 1.05 * Math.cos(a), r * 1.05 * Math.sin(a)); g.arc(0, 0, r * 1.05, a, a + TAU / 12); g.quadraticCurveTo(r * 0.6 * Math.cos(a + 0.17), r * 0.6 * Math.sin(a + 0.17), 0, 0); g.fill(); } g.restore();
    shape(g, 'rgba(255,250,248,0.93)', 0, (z) => z.ellipse(0, r * 0.1, r * 0.76, r * 0.62, 0, 0, TAU)); g.fillStyle = rad(g, -r * 0.25, -r * 0.3, r * 0.3, r * 1.15, [0, 'rgba(120,0,50,0)'], [1, 'rgba(120,0,50,0.4)']); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  }
  /** GALAXY: dicker Planet mit Sternen und Ring (hinterer Teil vor dem Körper gezeichnet). */
  function galaxy(g, r, o, t, part) {
    const ring = (from, to) => { g.save(); g.rotate(-0.2 + 0.05 * Math.sin(t * 3)); for (const [w, c] of [[r * 0.36, OUT], [r * 0.22, '#ffcf5a'], [r * 0.08, '#fff0b8']]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'butt'; g.beginPath(); g.ellipse(0, r * 0.36, r * 1.5, r * 0.42, 0, from, to); g.stroke(); } g.restore(); };
    if (part === 'back') { ring(Math.PI, TAU); return; } if (part === 'ring') { ring(0, Math.PI); return; }
    shape(g, rad(g, -r * 0.35, -r * 0.4, r * 0.08, r * 1.5, [0, '#b9a4ff'], [0.3, '#7650e8'], [0.65, '#4a2ab0'], [1, '#24106a']), r * 0.15, (z) => z.arc(0, 0, r, 0, TAU)); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.rotate(o.rot);
    g.lineCap = 'round'; for (const [q, c, w] of [[0.72, 'rgba(255,120,210,0.4)', 0.2], [0.48, 'rgba(90,190,255,0.36)', 0.13]]) { g.lineWidth = r * w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r * q, 2.4, 5.2); g.stroke(); }
    for (let i = 0; i < 9; i++) { const a = TAU * H(i, 71), d = r * (0.55 + 0.38 * H(i, 72)), s = r * (0.05 + 0.06 * H(i, 73)); g.fillStyle = '#ffe9a8'; g.beginPath(); for (let q = 0; q < 8; q++) { const e = q % 2 ? s * 0.42 : s * 1.5; g.lineTo(d * Math.cos(a) + e * Math.cos(q / 8 * TAU), d * Math.sin(a) + e * Math.sin(q / 8 * TAU)); } g.fill(); } g.restore();
  }
  function hero(g, S, i) {
    const M = X(), o = pose(S, i), r = M.HR[i], x = M.CX[i] + o.x, t = S.tv; o.lid = '#6a48d8';
    // Schatten auf dem Knopf, Tempostriche beim schweren Tritt
    if (o.z > 4) { const k = clamp(1 - o.z / 420, 0.3, 1); shape(g, `rgba(90,30,10,${0.34 * k})`, 0, (z) => z.ellipse(x, M.BTN + 14 + o.press, r * 0.9 * k, 9 * k, 0, 0, TAU)); }
    if (i && o.eye === 'grit' && o.z > 8 && o.b < 0.2) for (let q = -1; q <= 1; q++) { g.lineWidth = 11; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + q * r * 0.7, o.y - r * 1.25 + 14 * Math.abs(q)); g.lineTo(x + q * r * 0.7, o.y - r * 1.25 - 86 + 26 * Math.abs(q)); g.stroke(); }
    g.save(); g.translate(x, o.y + r); g.scale(1 + 0.8 * o.sq, 1 - o.sq); g.translate(0, -r); if (!i && o.x > 100) g.rotate(o.rot);
    if (i) { galaxy(g, r, o, t, 'back'); galaxy(g, r, o, t); } else candy(g, r, o, t);
    shape(g, 'rgba(255,255,255,0.9)', 0, (z) => z.ellipse(-r * 0.44, -r * 0.66, r * 0.24, r * 0.11, -0.62, 0, TAU)); g.save(); if (i) g.translate(0, -r * 0.12); eyes(g, r, o); g.restore(); if (i) galaxy(g, r, o, t, 'ring');
    if (o.crown) crown(g, 0, -r * 0.94, r * 0.86 * back1(o.crown)); g.restore();
    if (o.sweat) for (let q = 0; q < 3; q++) { const p = (t * 2.2 + q / 3) % 1; shape(g, '#8fe0ff', 4, (z) => z.ellipse(x + (q - 1) * 34, o.y - r - 12 - 34 * p, 6 * (1 - p) + 2, 9 * (1 - p) + 2, 0, 0, TAU)); }
    if (o.q) { g.save(); g.translate(x - r - 26, o.y - r + 14); g.rotate(0.16 * Math.sin(t * 8)); letters(g, '?', 0, 0, 92, '#ffffff', OUT, 18); g.restore(); }
  }
  function crown(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-0.1); shape(g, lin(g, 0, -r, 0, 0, [0, '#fff0a0'], [1, '#ffb91f']), Math.max(4, r * 0.15), (z) => { z.moveTo(-r * 0.7, 0); z.lineTo(-r * 0.82, -r * 0.8); z.lineTo(-r * 0.36, -r * 0.42); z.lineTo(0, -r); z.lineTo(r * 0.36, -r * 0.42); z.lineTo(r * 0.82, -r * 0.8); z.lineTo(r * 0.7, 0); z.closePath(); }); for (const q of [-0.36, 0, 0.36]) shape(g, q ? '#4d9bff' : '#ff4f74', 0, (z) => z.arc(q * r, -r * 0.18, r * 0.1, 0, TAU)); g.restore(); }
  /** Aufkleber FAST und SLOW neben den Automaten, damit die Frage wirklich offen ist. */
  function stickers(g, S) {
    for (const i of [0, 1]) { const x = i ? 982 : 104, y = 598, k = 1 + 0.03 * Math.sin(S.tv * (i ? 3 : 11)); g.save(); g.translate(x, y); g.rotate(i ? 0.12 : -0.12); g.scale(k, k); shape(g, 'rgba(150,60,0,0.25)', 0, (z) => z.roundRect(-84, -30, 176, 74, 22)); shape(g, i ? '#ffffff' : '#ffffff', 8, (z) => z.roundRect(-90, -37, 180, 74, 22)); letters(g, i ? 'SLOW' : 'FAST', 0, 3, 56, SKIN[i].ink, null, 0, { sp: 1 }); g.restore(); }
  }
  /** Druckwellen und Plus-Ringe beim Tritt. */
  function puffs(g, S) {
    for (const n of S.notes) { const a = S.tv - n.t; if ((n.what !== 'stomp' && n.what !== 'jam') || a > 0.42) continue; const p = 1 - (1 - a / 0.42) ** 3, x = X().CX[n.g], big = n.g ? 1.3 : 1;
      for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, q = i % 5, d = 112 + (40 + 26 * q) * p * big, r = (17 - 2.4 * q) * (1 - p) * big; if (r > 0.5) shape(g, 'rgba(255,255,255,0.95)', 0, (z) => z.arc(x + s * d, 742 - (6 + 9 * q) * p * big, r, 0, TAU)); }
      if (n.what === 'stomp') { g.lineWidth = 13 * (1 - p); g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.beginPath(); g.ellipse(x, 726, 118 + 90 * p * big, 24 + 22 * p * big, 0, 0, TAU); g.stroke(); } }
  }
  /** Wackeln des Bildes: schwere Tritte und das Platzen. */
  function jolt(S) {
    if (S.back) return [0, 0]; let x = 0, y = 0; for (const n of S.notes) { const p = n.what === 'burst' ? 26 : n.what === 'stomp' && n.g ? 9 : n.what === 'jam' ? 7 : n.what === 'stomp' ? 3 : 0, a = S.tv - n.t; if (!p || a > 0.5) continue; const k = p * Math.exp(-a * 9); x += k * 0.5 * Math.sin(a * 71 + n.g); y += k * Math.cos(a * 63); }
    return [clamp(x, -28, 28), clamp(y, -28, 28)];
  }

  function back(g, sim) {
    const S = scene(sim); g.save(); const [jx, jy] = jolt(S); g.translate(jx, jy); stillImage(g); sign(g, S); stickers(g, S);
    for (const i of [0, 1]) machine(g, S, i); for (const i of [0, 1]) hero(g, S, i); puffs(g, S);
    if (S.open[0] || S.open[1]) { babies(g, S, null, true); shards(g, S); }
    g.restore();
  }
  function front() {}
  function overlay() {}
  /** Ganz zuletzt: Konfetti der Feier, dann das Zurückspulen (Streifen wie bei einer alten Kassette). */
  function last(g, sim) {
    const S = scene(sim); g.save();
    try {
      if (S.won >= 0) { const a = S.tv - S.el.wT - 0.1; if (a > 0) { g.save(); g.beginPath(); g.rect(0, 0, 1080, 1440); g.clip(); A.confetti(g, 1080, 1920, a * 1.5, 5); A.confettiBurst(g, X().CX[S.won], 760, a, 9); g.restore(); } }
      if (S.back) { const p = clamp((sim.t - S.el.wT - X().C.show) / X().C.rew, 0, 1), k = smooth(p / 0.1) * (1 - smooth((p - 0.86) / 0.12)); if (k > 0) {
        g.globalAlpha = k; g.fillStyle = 'rgba(40,10,60,0.16)'; g.fillRect(0, 0, 1080, 1920); for (let i = 0; i < 7; i++) { const y = ((H(i, 61) + sim.t * (0.7 + 0.9 * H(i, 62))) % 1) * 2000 - 40, h = 6 + 30 * H(i, 63); g.fillStyle = 'rgba(255,255,255,0.26)'; g.fillRect(0, y, 1080, h); g.fillStyle = 'rgba(80,220,255,0.18)'; g.fillRect(0, y + h, 1080, 5); }
        g.save(); g.translate(540, 980); const z = 1 + 0.06 * Math.sin(sim.t * 22); g.scale(z, z); for (const s of [0, 1]) shape(g, '#ffffff', 20, (q) => { const x = -118 + s * 122; q.moveTo(x, 0); q.lineTo(x + 112, -84); q.lineTo(x + 112, 84); q.closePath(); }); g.restore(); } }
    } finally { g.restore(); }
  }
  EBS.KnockoutMultiplyArt = { install, back, front, overlay, last };
})(typeof window !== 'undefined' ? window : globalThis);
