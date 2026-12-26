/* How Many Is Too Many · Welten (R53). Je Test: still (festes Bild, einmal gezeichnet), back (hinter den Murmeln),
 * front (davor), say (PIPs Sprüche nach Belastung), word (Ausruf beim Bruch). Liest nur. */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.TooMany, A = T.Art, { TAU, INK, clamp, lerp, smooth, pop, H, mix, shape, ell, rr, poly, paper, lin, text, chonk, pip, helmet, bubble, chute, note } = A, S = (T.Scenes = {});
  const wood = (g, x0, y0, x1, y1) => lin(g, x0, y0, x1, y1, '#e0a765', '#b97a3f', '#94592a');
  /** Laune von PIP aus der Belastung. */
  const mood = (R) => { const v = R.broke >= 0 ? R.u - R.broke : -1, k = R.ratio; if (v >= 0) return v < R.def.after ? { mood: 'fear', mouth: 'open', flop: 0.8 } : { mood: 'win', mouth: 'happy', wag: 1 }; return k > 0.92 ? { mood: 'fear', mouth: 'open', flop: 0.4 } : k > 0.75 ? { mood: 'fear', mouth: 'grit' } : k > 0.45 ? { mouth: 'open' } : { mouth: R.u % 7 < 1.4 ? 'happy' : 'line' }; };
  /** Sprechblase zum letzten Takt. */
  const say = (g, R, lines, x, y, tx, ty) => { const b = note(R, 'beat'); if (b && R.broke < 0 && R.u - b.u < 2.4 && lines[b.b - 1]) bubble(g, lines[b.b - 1], x, y, tx, ty, R.u - b.u); };
  const plank = (g, x0, y0, x1, y1, th, c, seed) => { const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1; g.save(); g.translate(x0, y0); g.rotate(Math.atan2(dy, dx)); shape(g, c || lin(g, 0, -th, 0, th, '#e6b071', '#b97a3f'), 4, rr(-1, -th, l + 2, 2 * th, 5)); g.strokeStyle = 'rgba(90,48,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(l * 0.2, -th * 0.2 + 3 * H(seed)); g.lineTo(l * 0.8, th * 0.2 - 3 * H(seed, 2)); g.stroke(); g.restore(); };
  const rope = (g, P, w, c) => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [lw, col] of [[w + 7, INK], [w, c]]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); } };
  /** Jede Ellipse beginnt mit moveTo; sonst verbindet der Pfad sie mit Linien und die Wolke bekommt Kerben. */
  const cloud = (g, x, y, s, c = '#ffffff') => paper(g, c, (z) => { for (const [dx, dy, rx, ry] of [[0, 0, 90, 40], [-60, 14, 60, 30], [66, 12, 64, 32], [12, -26, 54, 42]]) { z.moveTo(x + (dx + rx) * s, y + dy * s); z.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, TAU); } }, { edge: 0, grain: 0 });
  const hills = (g, y, amp, col, seed, o) => paper(g, col, (z) => { z.moveTo(-20, 1100); for (let x = -20; x <= 1940; x += 40) z.lineTo(x, y + amp * (Math.sin(x * 0.0043 + seed) + 0.5 * Math.sin(x * 0.011 + seed * 2.3))); z.lineTo(1940, 1100); z.closePath(); }, o);
  const tree = (g, x, y, s, c, seed) => { paper(g, '#8a5a34', rr(x - 9 * s, y - 60 * s, 18 * s, 70 * s, 4), { grain: 0 }); for (let i = 0; i < 3; i++) paper(g, mix(c, '#ffffff', i * 0.1), poly([[x - (70 - 16 * i) * s, y - (46 + 52 * i) * s], [x + (70 - 16 * i) * s, y - (46 + 52 * i) * s], [x, y - (150 + 56 * i) * s]]), { grain: 0, blur: 12 }); };
  /** Spritzer: kurze Bögen aus Meldungen. */
  const splashes = (g, R, y, col) => { for (const n of R.sim.notes) { if (n.k !== 'splash') continue; const a = R.u - n.u; if (a < 0 || a > 0.7) continue; for (let i = 0; i < 5; i++) { const vx = (i - 2) * 46, q = a / 0.7, px = n.x + vx * q * 1.4, py = y - (150 + 60 * H(i, n.x)) * q * (1 - q) * 2.4; shape(g, col, 2.5, ell(px, py, 8 * (1 - q) + 2, 8 * (1 - q) + 2), 'rgba(20,40,90,0.5)'); } } };
  const fall = (R, d) => (R.broke >= 0 ? clamp((R.u - R.broke) / d) : 0);

  // ------------------------------------------------------------------ 1 THE BRIDGE: Schlucht im Abendlicht
  S.bridge = {
    say: ['CREAK?', "IT'S BENDING…", 'UH-OH…', "DON'T BREATHE!"], word: ['SNAP!', '#ff4d5e'],
    still(g, d) {
      const { X0, X1, Y } = d; g.fillStyle = lin(g, 0, 0, 0, 900, '#ffe9b8', '#ffc07a', '#ff8f73', '#e2607c'); g.fillRect(0, 0, 1920, 1080);
      for (const [r, c] of [[300, 'rgba(255,255,255,0.14)'], [230, 'rgba(255,255,255,0.2)'], [165, '#fff4cf']]) shape(g, c, 0, ell(960, 470, r, r)); cloud(g, 640, 250, 0.9, '#fff1dc'); cloud(g, 1300, 330, 0.7, '#ffe6cf');
      const mesa = (P, c, s) => paper(g, c, poly(P), { seed: s }); mesa([[380, 1100], [430, 560], [500, 520], [640, 520], [700, 590], [760, 1100]], '#e58a86', 1); mesa([[1080, 1100], [1130, 600], [1190, 480], [1370, 480], [1430, 560], [1560, 1100]], '#e08088', 2); mesa([[560, 1100], [620, 720], [720, 690], [820, 760], [900, 1100]], '#c9637a', 3); mesa([[1000, 1100], [1080, 740], [1210, 700], [1300, 780], [1360, 1100]], '#c05a78', 4);
      const wall = (s) => { const f = (x) => (s < 0 ? x : 1920 - x), E = s < 0 ? X0 - 6 : 1920 - X1 - 6, P = [[-40, Y - 8], [E, Y - 8], [E - 14, Y + 60], [E + 6, Y + 130], [E - 30, Y + 230], [E - 10, Y + 330], [E - 60, Y + 420], [E - 40, 1100], [-40, 1100]].map(([x, y]) => [f(x), y]); paper(g, '#b9553f', poly(P), { blur: 34, dy: 10, seed: 5 }); g.save(); g.beginPath(); poly(P)(g); g.clip(); ['#cf6a48', '#a84838', '#d87e52', '#9c3f36', '#c25f45'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); const y = Y + 40 + 88 * i; g.moveTo(f(-60), y); for (let x = -60; x <= 520; x += 30) g.lineTo(f(x), y + 10 * Math.sin(x * 0.03 + i * 2)); g.lineTo(f(520), y + 52); g.lineTo(f(-60), y + 46); g.closePath(); g.fill(); }); g.restore(); paper(g, '#7fc06a', (z) => { z.moveTo(f(-40), Y - 26); z.lineTo(f(E + 4), Y - 14); z.quadraticCurveTo(f(E + 20), Y + 12, f(E - 10), Y + 26); for (let x = E - 30; x > -60; x -= 46) z.quadraticCurveTo(f(x + 22), Y + 54, f(x), Y + 24); z.lineTo(f(-40), Y - 26); z.closePath(); }, { blur: 10, seed: 6 }); };
      wall(-1); wall(1); g.fillStyle = lin(g, 0, 980, 0, 1080, '#4fc4d6', '#2a86b8'); g.fillRect(0, 985, 1920, 100);
      for (const [x, s] of [[60, 0.7], [1850, 0.8]]) { paper(g, '#4fa35a', rr(x - 24 * s, Y - 26 - 150 * s, 48 * s, 160 * s, 24 * s), { grain: 0 }); paper(g, '#4fa35a', rr(x + 14 * s, Y - 26 - 110 * s, 60 * s, 26 * s, 13 * s), { grain: 0 }); paper(g, '#4fa35a', rr(x + 50 * s, Y - 26 - 150 * s, 26 * s, 62 * s, 13 * s), { grain: 0 }); }
    },
    back(g, R) {
      const { X0, X1, Y, N } = R.def, w = R.w, id = R.s.id, cut = R.s.cut, P = id.map((i) => [w.nx[i], w.ny[i]]), k = clamp(R.ratio), c = mix('#e9bd7c', '#ff4d3e', smooth((k - 0.5) / 0.5)), shiver = R.broke < 0 && k > 0.75 ? (k - 0.75) * 10 : 0;
      chonk(g, 215, Y - 22 - 100, 100, R.u);
      // hintere Posten, Handlauf und Hänger; der Handlauf reißt mit dem Deck
      const top = P.map(([x, y], i) => [x + shiver * Math.sin(R.u * 70 + i), y - 92 - (i === 0 || i === N ? 46 : 0)]); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#8a5a34'; g.beginPath(); for (let i = 1; i < N; i++) { g.moveTo(P[i][0], P[i][1]); g.lineTo(top[i][0], top[i][1]); } g.stroke();
      if (cut < 0) rope(g, top, 7, c); else { rope(g, top.slice(0, cut + 1), 7, c); rope(g, top.slice(cut + 1), 7, c); }
      for (const x of [X0 - 6, X1 + 6]) shape(g, wood(g, x - 16, 0, x + 16, 0), 6, rr(x - 17, Y - 158, 34, 176, 9)); 
    },
    front(g, R) {
      const { X0, X1, Y, N } = R.def, w = R.w, id = R.s.id, k = clamp(R.ratio), c = mix('#e9bd7c', '#ff4d3e', smooth((k - 0.5) / 0.5)); let m = 0; for (const l of R.s.L) if (l.load > m) m = l.load;
      R.s.L.forEach((l, i) => { const ax = w.nx[id[i]], ay = w.ny[id[i]], bx = w.nx[id[i + 1]], by = w.ny[id[i + 1]]; if (l.cut) return; const hot = k > 0.6 ? smooth((l.load / m - 0.9) / 0.1) * (k - 0.6) * 1.6 : 0; plank(g, ax, ay, bx, by, 11, lin(g, 0, -11, 0, 11, mix('#e6b071', '#ff8a5e', hot), mix('#b97a3f', '#c8402e', hot)), i); if (k > 0.72 && H(i, 3) < (k - 0.7) * 2.6) { g.strokeStyle = INK; g.lineWidth = 3.5; const x = lerp(ax, bx, 0.3 + 0.4 * H(i)), y = lerp(ay, by, 0.5); g.beginPath(); g.moveTo(x - 4, y - 11); g.lineTo(x + 5, y - 3); g.lineTo(x - 3, y + 3); g.lineTo(x + 4, y + 11); g.stroke(); } });
      const run = (a, b) => rope(g, id.slice(a, b).map((i) => [w.nx[i], w.ny[i] + 12]), 6, c); if (R.s.cut < 0) run(0, N + 1); else { run(0, R.s.cut + 1); run(R.s.cut + 1, N + 1); }
      // Fluss vor den fallenden Murmeln
      splashes(g, R, 1012, '#c8f4ff'); g.fillStyle = 'rgba(58,164,200,0.86)'; g.beginPath(); g.moveTo(-10, 1100); for (let x = -10; x <= 1930; x += 30) g.lineTo(x, 1014 + 7 * Math.sin(x * 0.02 + R.u * 2.2) + 4 * Math.sin(x * 0.047 - R.u * 3)); g.lineTo(1930, 1100); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5; g.beginPath(); for (let x = -10; x <= 1930; x += 30) g[x < 0 ? 'moveTo' : 'lineTo'](x, 1014 + 7 * Math.sin(x * 0.02 + R.u * 2.2) + 4 * Math.sin(x * 0.047 - R.u * 3)); g.stroke();
      const mo = mood(R), jit = k > 0.9 && R.broke < 0 ? 3 * Math.sin(R.u * 50) : 0; pip(g, 1690 + jit, Y - 22 - 66, 66, R.u, { look: [-0.9, 0.2], board: true, busy: 1, ...mo }); say(g, R, this.say, 1650, 380, 1690, 460);
    },
  };

  // ------------------------------------------------------------------ 2 THE TRAMPOLINE: Garten am Mittag, CHONK darunter
  S.trampoline = {
    say: ['BOING!', 'SO SAGGY…', 'CHONK, MOVE!', 'WAKE UP!!'], word: ['RIIIP!', '#ff6f9d'],
    still(g, d) {
      g.fillStyle = lin(g, 0, 0, 0, 800, '#7fd0ff', '#bdeaff', '#eefbff'); g.fillRect(0, 0, 1920, 1080); for (const [x, y, s] of [[620, 170, 0.9], [1330, 300, 1.1], [250, 420, 0.8], [1780, 420, 0.7]]) cloud(g, x, y, s);
      hills(g, 720, 30, '#a6dd8a', 1); hills(g, 780, 22, '#86cc72', 4, { seed: 3 });
      paper(g, '#fff3e2', rr(1560, 520, 250, 300, 6)); paper(g, '#ff7a5e', poly([[1530, 530], [1685, 400], [1840, 530]])); paper(g, '#7fc6ea', rr(1600, 600, 66, 70, 6), { grain: 0 }); paper(g, '#7fc6ea', rr(1706, 600, 66, 70, 6), { grain: 0 }); tree(g, 1450, 800, 1.1, '#5cb565', 1); tree(g, 420, 800, 1.3, '#4fa85e', 2);
      for (let x = -20; x < 1940; x += 62) paper(g, x % 124 ? '#ffffff' : '#fbf4ea', poly([[x, 900], [x, 748], [x + 25, 724], [x + 50, 748], [x + 50, 900]]), { blur: 10, grain: 0 }); for (const y of [780, 850]) { g.fillStyle = '#e6dccd'; g.fillRect(0, y, 1920, 12); }
      hills(g, 905, 5, '#6cc25e', 2, { blur: 26, seed: 7 }); g.fillStyle = lin(g, 0, 930, 0, 1080, '#5fb653', '#3f9246'); g.fillRect(0, 932, 1920, 160); for (let i = 0; i < 150; i++) { const x = 1920 * H(i, 1), y = 930 + 140 * H(i, 2); g.strokeStyle = i % 2 ? '#7fd068' : '#357f3e'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * (H(i, 3) - 0.5), y - 14 - 10 * H(i, 4)); g.stroke(); if (i % 9 === 0) { for (let j = 0; j < 5; j++) shape(g, ['#ffffff', '#ffd23a', '#ff9ac6'][i % 3], 0, ell(x + 7 * Math.cos(j * 1.26), y - 24 + 7 * Math.sin(j * 1.26), 5, 5)); shape(g, '#ff9a2e', 0, ell(x, y - 24, 4, 4)); } }
    },
    back(g, R) {
      const { X0, X1, Y, GROUND } = R.def; chonk(g, 960, GROUND - 62, 62, R.u, { quiet: R.ratio > 0.97 && R.broke < 0 });
      // hintere Beine und Netz
      for (const x of [X0 + 60, X1 - 60]) shape(g, '#5a6a94', 5, rr(x - 7, Y - 8, 14, GROUND - Y, 6)); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); for (const s of [X0 - 14, X1 + 14]) for (let i = 0; i < 12; i++) { g.moveTo(s, Y - 330 + 28 * i); g.lineTo(s + (s < 960 ? -44 : 44), Y - 320 + 28 * i); } g.stroke();
    },
    front(g, R) {
      const { X0, X1, Y, N, GROUND } = R.def, w = R.w, id = R.s.id, k = clamp(R.ratio), hot = smooth((k - 0.6) / 0.4), P = id.map((i) => [w.nx[i], Math.min(GROUND + 2, w.ny[i])]), cut = R.s.cut;
      const part = (Q) => { if (Q.length < 2) return; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [lw, c, dy] of [[26, INK, 2], [15, mix('#3d55c4', '#d83a5a', hot), 2], [4, mix('#8fa6ff', '#ffb0a8', hot), -2]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); Q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + dy)); g.stroke(); } };
      const A0 = P.slice(2, N - 1); if (cut < 0) part(A0); else { part(P.slice(2, cut + 1)); part(P.slice(cut + 1, N - 1)); }
      // Federn
      const spring = (a, b) => { const n = 9; g.lineCap = 'round'; for (const [lw, c] of [[10, INK], [5, mix('#dfe6f4', '#ff8a7a', hot)]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, s = i === 0 || i === n ? 0 : (i % 2 ? 9 : -9); g[i ? 'lineTo' : 'moveTo'](a[0] + dx * q - dy / l * s, a[1] + dy * q + dx / l * s); } g.stroke(); } }; spring([X0 - 10, Y], P[2]); spring([X1 + 10, Y], P[N - 2]);
      // Risse im Tuch
      if (k > 0.7 && cut < 0) for (let i = 9; i < N - 8; i++) if (H(i, 5) < (k - 0.68) * 2.6) { const [x, y] = P[i]; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < 4; j++) { g.moveTo(x + j * 7 - 10, y - 6); g.lineTo(x + j * 7 - 7, y + 8); } g.stroke(); }
      for (const s of [-1, 1]) { const x = s < 0 ? X0 - 14 : X1 + 14; shape(g, lin(g, x - 9, 0, x + 9, 0, '#8fa2d8', '#4a5a90'), 6, rr(x - 9, Y - 340, 18, GROUND - Y + 345, 9)); shape(g, '#ffd23a', 6, ell(x, Y - 346, 17, 17)); shape(g, '#4a5a90', 6, rr(x - 44, GROUND - 6, 88, 18, 9)); shape(g, lin(g, 0, Y - 14, 0, Y + 14, '#ff8ab0', '#e0407a'), 6, rr(x - 34, Y - 13, 68, 28, 13)); }
      shape(g, wood(g, 1580, 0, 1720, 0), 6, rr(1588, GROUND - 92, 124, 100, 10)); pip(g, 1650, GROUND - 92 - 62, 62, R.u, { look: [-0.9, k > 0.75 ? 0.5 : 0.1], board: true, busy: 1, ...mood(R) }); say(g, R, this.say, 1640, 640, 1650, 710);
    },
  };

  // ------------------------------------------------------------------ 3 THE BOAT: Hafen am Morgen
  const wave = (x, u, d = 0) => 5 * Math.sin(1.7 * u + x * 0.006 + d) + 5 * Math.sin(x * 0.019 - 1.4 * u + d);
  S.boat = {
    say: ['SPLISH!', 'RATHER LOW…', 'SHE TIPS!', 'BAIL! BAIL!'], word: ['GLUG!', '#45cfe8'],
    still(g, d) {
      g.fillStyle = lin(g, 0, 0, 0, 720, '#ffd9c0', '#ffeccf', '#d5f3ec'); g.fillRect(0, 0, 1920, 1080); shape(g, '#fff6da', 0, ell(1240, 420, 90, 90)); for (const [x, y, s, c] of [[700, 330, 0.8, '#ffffff'], [1090, 210, 0.7, '#fff6ec'], [1500, 480, 0.8, '#ffffff']]) cloud(g, x, y, s, c);
      hills(g, 640, 26, '#9fd0c4', 2, { grain: 0 }); for (let i = 0; i < 9; i++) { const x = 560 + i * 74, h = 70 + 60 * H(i, 4), c = ['#ff9a7a', '#ffd07a', '#8fd0c0', '#f7a8c0', '#fff0d8'][i % 5]; paper(g, c, rr(x, 690 - h, 62, h + 40, 3), { blur: 10, grain: 0 }); paper(g, '#c8505a', poly([[x - 6, 692 - h], [x + 31, 660 - h], [x + 68, 692 - h]]), { blur: 8, grain: 0 }); g.fillStyle = 'rgba(60,40,90,0.45)'; for (const q of [12, 36]) g.fillRect(x + q, 706 - h, 13, 18); }
      const X = 1770; paper(g, '#8d8296', poly([[1600, 760], [1660, 690], [1880, 680], [1960, 760]]), { seed: 8 }); paper(g, '#ffffff', poly([[X - 52, 696], [X - 34, 390], [X + 34, 390], [X + 52, 696]]), { grain: 0 }); g.save(); g.beginPath(); poly([[X - 52, 696], [X - 34, 390], [X + 34, 390], [X + 52, 696]])(g); g.clip(); g.fillStyle = '#ff5a5e'; for (const y of [440, 550, 660]) g.fillRect(X - 60, y, 120, 52); g.restore(); paper(g, '#ffe27a', rr(X - 28, 340, 56, 52, 6), { grain: 0 }); paper(g, '#c8404e', poly([[X - 44, 342], [X, 296], [X + 44, 342]]), { grain: 0 });
      g.fillStyle = lin(g, 0, 715, 0, 1080, '#5fd0d0', '#2a93b4', '#1a5f94'); g.fillRect(0, 716, 1920, 370);
    },
    back(g, R) {
      const { SEA } = R.def; for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,255,255,${0.12 + 0.05 * i})`; g.beginPath(); const y = SEA - 2 + 12 * i; for (let x = 0; x <= 1920; x += 40) g[x ? 'lineTo' : 'moveTo'](x, y + wave(x, R.u, i * 2) * 0.6); g.lineTo(1920, y + 7); g.lineTo(0, y + 7); g.fill(); }
      const b = R.s.b; g.save(); g.translate(b.x, b.y); g.rotate(b.a); shape(g, lin(g, 0, -100, 0, 70, '#b46a34', '#7d4320'), 7, poly([[-306, -104], [-246, 66], [236, 66], [338, -120]])); g.strokeStyle = 'rgba(60,28,10,0.45)'; g.lineWidth = 4; g.beginPath(); for (const x of [-170, -60, 60, 170]) { g.moveTo(x, -96); g.lineTo(x * 0.92, 60); } g.stroke(); g.restore();
    },
    front(g, R) {
      const { SEA } = R.def, b = R.s.b, u = R.u, fl = R.s.flood;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); const hull = (z) => { z.moveTo(-318, -34); z.quadraticCurveTo(-290, 66, -236, 80); z.lineTo(226, 80); z.quadraticCurveTo(300, 60, 344, -52); z.quadraticCurveTo(0, 14, -318, -34); z.closePath(); }; shape(g, lin(g, 0, -60, 0, 84, '#ff7a5e', '#e0483e', '#a82a3a'), 7, hull); g.save(); g.beginPath(); hull(g); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(-340, 34, 700, 14); g.restore(); rope(g, [[-306, -102], [-316, -36]], 9, '#ffe0a8'); rope(g, [[338, -118], [346, -54]], 9, '#ffe0a8'); g.lineCap = 'round'; for (const [w, c] of [[26, INK], [14, '#ffd98a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-318, -36); g.quadraticCurveTo(0, 12, 346, -54); g.stroke(); } text(g, 'S.S. SMALL', 0, 14, 40, { lw: 0, col: '#ffffff', sp: 2 }); g.restore();
      if (fl > 0) for (let i = 0; i < 22; i++) { const q = (u * 0.9 + H(i, 1)) % 1; if (fl > 0.1) shape(g, 'rgba(220,250,255,0.75)', 2, ell(b.x - 260 + 520 * H(i, 2), SEA + 8 - 10 * q + 90 * (1 - q) * H(i, 4), 5 + 12 * H(i, 3) * q, 5 + 12 * H(i, 3) * q), 'rgba(30,110,160,0.6)'); }
      splashes(g, R, SEA, '#dffaff');
      // Wasser vor dem Boot, durchsichtig; dahinter bleibt alles zu sehen
      g.beginPath(); for (let x = -10; x <= 1930; x += 24) g[x < 0 ? 'moveTo' : 'lineTo'](x, SEA + wave(x, u)); g.lineTo(1930, 1100); g.lineTo(-10, 1100); g.closePath(); g.fillStyle = lin(g, 0, SEA, 0, 1080, 'rgba(70,196,206,0.55)', 'rgba(38,138,184,0.72)', 'rgba(20,84,146,0.86)'); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.beginPath(); for (let x = -10; x <= 1930; x += 24) g[x < 0 ? 'moveTo' : 'lineTo'](x, SEA + wave(x, u)); g.stroke();
      for (let i = 0; i < 12; i++) { const x = (H(i, 6) * 2000 + u * (14 + 10 * H(i, 7))) % 2000 - 40, y = 800 + 250 * H(i, 8); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x, y - 10, x + 34, y); g.stroke(); }
      // Quietscheente taucht nach dem Untergang auf
      const v = R.broke >= 0 ? u - R.broke : -1; if (v > 3) { const y = SEA + wave(960, u) + 60 * (1 - pop(v - 3, 0.6)) - 26; g.save(); g.translate(960, y); g.rotate(0.08 * Math.sin(u * 3)); shape(g, '#ffd23a', 6, (z) => { z.moveTo(-54, 0); z.quadraticCurveTo(-74, -34, -52, -44); z.quadraticCurveTo(-30, -20, 4, -26); z.quadraticCurveTo(-8, -84, 32, -84); z.quadraticCurveTo(66, -80, 56, -40); z.quadraticCurveTo(70, 30, 0, 32); z.quadraticCurveTo(-44, 32, -54, 0); z.closePath(); }); shape(g, '#ff8a2e', 5, poly([[56, -62], [84, -52], [56, -44]])); shape(g, INK, 0, ell(38, -62, 5, 7)); g.restore(); }
      // Steg mit CHONK, Boje mit PIP
      for (const x of [60, 200, 340]) shape(g, wood(g, x - 14, 0, x + 14, 0), 6, rr(x - 15, 640, 30, 330, 8)); shape(g, lin(g, 0, 628, 0, 664, '#e6b071', '#a86a34'), 6, rr(-30, 628, 440, 36, 8)); g.strokeStyle = 'rgba(80,40,14,0.5)'; g.lineWidth = 3; g.beginPath(); for (let x = 30; x < 400; x += 62) { g.moveTo(x, 632); g.lineTo(x, 660); } g.stroke(); chonk(g, 190, 628 - 92, 92, u);
      const bx = 1530, by = SEA + 1.4 * wave(bx, u), tl = 0.06 * Math.sin(1.6 * u); g.save(); g.translate(bx, by); g.rotate(tl); shape(g, lin(g, -80, 0, 80, 0, '#ff8a7a', '#e23c4c', '#a82440'), 7, (z) => { z.moveTo(-88, 6); z.lineTo(-58, -58); z.lineTo(58, -58); z.lineTo(88, 6); z.quadraticCurveTo(0, 60, -88, 6); z.closePath(); }); shape(g, '#ffffff', 0, poly([[-74, -24], [-66, -42], [66, -42], [74, -24]])); pip(g, 0, -58 - 60, 60, u, { look: [-0.95, 0.1], board: true, busy: 1, noShadow: true, ...mood(R) }); g.restore(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 5; g.beginPath(); g.ellipse(bx, by + 22, 104, 14, 0, 0.1, Math.PI - 0.1); g.stroke(); say(g, R, this.say, 1500, 440, bx, 530);
    },
  };

  // ------------------------------------------------------------------ 4 THE BALLOON: Morgenrot über den Wolken
  S.balloon = {
    say: ['UP WE GO!', 'WE SINK…', 'THE ROPES!', 'HOLD ON!'], word: ['WHEEE!', '#ffb03a'],
    still(g, d) {
      g.fillStyle = lin(g, 0, 0, 0, 1000, '#4a4fb8', '#8a6cd8', '#e58ac8', '#ffc3a0'); g.fillRect(0, 0, 1920, 1080); for (let i = 0; i < 50; i++) shape(g, `rgba(255,255,255,${0.3 + 0.6 * H(i, 3)})`, 0, ell(1920 * H(i, 1), 330 * H(i, 2), 2 + 2 * H(i, 4), 2 + 2 * H(i, 4)));
      for (const [x, y, s, c] of [[330, 480, 1.3, '#f6c0e4'], [1580, 560, 1.5, '#ffd0dc'], [1320, 760, 0.9, '#ffe0d8'], [120, 700, 1, '#ffd6e6'], [600, 700, 0.7, '#ffe6e0'], [1840, 740, 0.9, '#ffe6e6']]) cloud(g, x, y, s, c); hills(g, 860, 34, '#7c6fd0', 1); hills(g, 910, 24, '#6a9ad0', 3, { seed: 3 }); hills(g, 965, 6, '#5fbf8a', 2, { seed: 5, blur: 26 }); g.fillStyle = lin(g, 0, 980, 0, 1080, '#4fb07c', '#34845f'); g.fillRect(0, 984, 1920, 100); tree(g, 1500, 985, 0.8, '#3f9a78', 1); tree(g, 1640, 990, 1.05, '#348a6c', 2); tree(g, 250, 988, 0.95, '#3f9a78', 3);
    },
    /** Ballon: hängt am Korb, nach dem Bruch steigt er allein. */
    air(R) { const { s } = R; return [s.b.x + 8 * Math.sin(0.5 * R.u), s.b.gy - 430 - 16 * smooth(R.ratio)]; },
    back(g, R) {
      const [cx, cy] = this.air(R), k = clamp(R.ratio), sq = 1 + 0.06 * k; g.save(); g.translate(cx, cy); g.scale(1 / Math.sqrt(sq), sq); const C = ['#ff5a6e', '#ffd84a', '#4ac8e8', '#ffffff']; g.save(); g.beginPath(); const env = (z) => { z.moveTo(-58, 262); z.bezierCurveTo(-130, 190, -310, 110, -310, -50); z.bezierCurveTo(-310, -230, -160, -330, 0, -330); z.bezierCurveTo(160, -330, 310, -230, 310, -50); z.bezierCurveTo(310, 110, 130, 190, 58, 262); z.closePath(); };
      shape(g, '#ff5a6e', 8, env); g.beginPath(); env(g); g.clip(); for (let i = 7; i >= 1; i--) { const w = 310 * Math.sin(i / 7 * Math.PI / 2) , q = (i % 4); shape(g, C[q], 4, (z) => { z.moveTo(-w * 0.2, 262); z.bezierCurveTo(-w * 0.44, 190, -w, 110, -w, -50); z.bezierCurveTo(-w, -230, -w * 0.52, -330, 0, -330); z.bezierCurveTo(w * 0.52, -330, w, -230, w, -50); z.bezierCurveTo(w, 110, w * 0.44, 190, w * 0.2, 262); z.closePath(); }, 'rgba(60,20,70,0.35)'); } g.fillStyle = lin(g, -310, 0, 310, 0, 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)', 'rgba(60,10,80,0.35)'); g.fillRect(-320, -340, 640, 620); g.restore(); shape(g, '#7a4a9a', 6, rr(-66, 252, 132, 24, 10)); g.restore();
      // Brennerring mit PIP
      const { s, def } = R, rx = cx, ry = s.b.gy - 196; for (const q of [-1, 1]) rope(g, [[cx + q * 56, cy + 268 * sq], [rx + q * 74, ry + 36]], 5, '#e9bd7c'); if (Math.sin(R.u * 1.7) > 0.3 || R.broke >= 0) { const f = 0.8 + 0.3 * Math.sin(R.u * 40); shape(g, '#ff9a2e', 0, ell(cx, cy + 236, 17 * f, 44 * f)); shape(g, '#fff0a0', 0, ell(cx, cy + 248, 9 * f, 25 * f)); }
      const c = Math.cos(s.b.a), q = Math.sin(s.b.a), at = (x, y) => [s.b.x + x * c - y * q, s.b.y + x * q + y * c]; def.ROPES.forEach((x, i) => { const top = [rx + x * 0.55, ry + 42], bot = at(x, -def.H2); if (s.cut[i] < 0) { const h = clamp(s.q[i]); const j = h > 0.85 ? 3 * Math.sin(R.u * 60 + i) : 0; rope(g, [top, [(top[0] + bot[0]) / 2 + j, (top[1] + bot[1]) / 2], bot], 8 - 3 * smooth((h - 0.6) / 0.4), mix('#f0cc8a', '#ff3b3e', smooth((h - 0.55) / 0.4))); if (h > 0.8) { g.strokeStyle = '#f0cc8a'; g.lineWidth = 3; const mx = (top[0] + bot[0]) / 2, my = (top[1] + bot[1]) / 2; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(mx, my + e * 6); g.lineTo(mx + e * 14, my + e * 16); } g.stroke(); } } else { const a = R.u - s.cut[i], sw = Math.sin(a * 7) * Math.exp(-a) * 40; rope(g, [top, [top[0] + sw * 0.5, top[1] + 30], [top[0] + sw, top[1] + 58]], 6, '#f0cc8a'); rope(g, [bot, [bot[0] + 10 + sw * 0.3, bot[1] + 26], [bot[0] + 16, bot[1] + 52]], 6, '#f0cc8a'); } });
      if (!(R.w.y.length > 1e9)) { shape(g, lin(g, 0, ry + 26, 0, ry + 52, '#ffd98a', '#b8783a'), 6, rr(rx - 96, ry + 28, 192, 22, 11)); }
      shape(g, 'rgba(255,255,255,0.0)', 0, ell(0, 0, 1, 1)); const { b } = { b: s.b }; g.save(); g.translate(b.x, b.y); g.rotate(b.a); shape(g, '#7d4a20', 6, poly([[-def.W2 - 4, -def.H2], [def.W2 + 4, -def.H2], [def.W2 - 14, def.H2], [-def.W2 + 14, def.H2]])); g.restore(); chonk(g, 610, 906, 74, R.u);
    },
    front(g, R) {
      const { s, def } = R, { W2, H2 } = def, b = s.b; g.save(); g.translate(b.x, b.y); g.rotate(b.a); const F = [[-W2 + 6, -H2 + 136], [W2 - 6, -H2 + 136], [W2 - 13, H2 + 9], [-W2 + 13, H2 + 9]]; shape(g, lin(g, -W2, 0, W2, 0, '#eeb768', '#cf8a3e', '#a4632a'), 7, poly(F)); g.save(); g.beginPath(); poly(F)(g); g.clip(); g.lineWidth = 4; for (let y = -H2 + 142, j = 0; y < H2 + 10; y += 20, j++) for (let x = -W2 - 10 + (j % 2) * 20; x < W2 + 10; x += 40) { g.strokeStyle = 'rgba(94,48,14,0.55)'; g.beginPath(); g.moveTo(x, y + 9); g.quadraticCurveTo(x + 10, y - 3, x + 20, y + 9); g.stroke(); } g.restore(); for (const q of [-1, 1]) { g.save(); g.translate(q * (W2 + 2), -H2 - 6); g.rotate(q * 0.076); shape(g, '#e0a050', 6, rr(-10, 0, 20, 2 * H2 + 8, 8)); g.restore(); } for (const y of [-H2 + 132, H2 - 4]) shape(g, '#ffd08a', 6, rr(-W2 - 3 + (y > 60 ? 10 : 0), y - 9, 2 * W2 + 6 - (y > 60 ? 20 : 0), 20, 10)); g.restore();
      const px = this.air(R)[0] - 70, py = b.gy - 196 + 28 - 46, v = R.broke >= 0 ? R.u - R.broke : -1; pip(g, px, py, 46, R.u, { look: [0.4, 0.8], noShadow: true, ...mood(R), ...(v > 0.9 && v < def.after ? { mood: 'fear', mouth: 'open', rot: 0.2 * Math.sin(R.u * 9) } : {}) }); say(g, R, this.say, px - 290, py - 20, px - 40, py + 60);
      if (v > def.after - 3.2) { const a = v - def.after + 3.2; helmetFall(g, R, a, 960, 975); }
    },
  };
  /** PIPs Helm fällt noch herunter. */
  function helmetFall(g, R, a, x, floor) { const y = Math.min(floor - 6, -80 + 700 * a * a), on = y >= floor - 6; g.save(); g.translate(x + 40 * a, y); g.rotate(on ? 0.3 : a * 7); g.translate(0, 48); helmet(g, 50, 0); g.restore(); }

  // ------------------------------------------------------------------ 5 THE DAM: Herbsttal, CHONK auf der Luftmatratze
  S.dam = {
    say: ['FILL IT UP!', 'IT LEANS…', 'CRACKS!', 'RUN, CHONK!'], word: ['CRAAACK!', '#ff9a2e'],
    floor: (x) => (x < 930 ? 890 : x < 1240 ? 890 + (x - 930) / 310 * 62 : 952 + (x - 1240) / 960 * 20),
    still(g, d) {
      const { DX, TOP, BOT } = d; g.fillStyle = lin(g, 0, 0, 0, 900, '#a8dcf2', '#d8f0ea', '#fff0cf'); g.fillRect(0, 0, 1920, 1080); for (const [x, y, s] of [[620, 160, 0.8], [1210, 420, 0.7], [1560, 330, 0.9]]) cloud(g, x, y, s); hills(g, 520, 60, '#b9c98a', 1); hills(g, 620, 44, '#e0b45e', 3, { seed: 2 }); hills(g, 720, 34, '#dd8a48', 5, { seed: 3 });
      for (let i = 0; i < 15; i++) tree(g, 990 + 66 * i + 20 * H(i, 1), 850 + 24 * H(i, 2), 0.72 + 0.4 * H(i, 3), ['#e0663a', '#f0a13a', '#c9484a', '#8fae4e'][i % 4], i); hills(g, 868, 10, '#8fb45a', 2, { seed: 6 });
      // Becken: Rückwand aus dunklem Fels, links die Felswand
      paper(g, '#6f7fa6', poly([[-20, TOP - 60], [DX - 6, TOP - 20], [DX - 6, BOT + 20], [-20, BOT + 20]]), { blur: 0, seed: 7 }); g.fillStyle = lin(g, 0, TOP, 0, BOT, 'rgba(40,50,100,0.1)', 'rgba(30,30,80,0.5)'); g.fillRect(0, TOP - 40, DX - 8, BOT - TOP + 50); for (let i = 0; i < 26; i++) shape(g, 'rgba(255,255,255,0.06)', 0, ell(60 + 800 * H(i, 1), TOP + 20 + 520 * H(i, 2), 30 + 50 * H(i, 3), 16 + 20 * H(i, 4)));
      paper(g, '#8a6a5a', poly([[-40, 200], [20, 214], [34, 420], [22, 640], [38, 900], [-40, 900]]), { seed: 8 });
      paper(g, '#a87a4e', (z) => { z.moveTo(-20, BOT + 10); z.lineTo(930, BOT + 1); z.lineTo(1240, BOT + 63); z.lineTo(1940, BOT + 78); z.lineTo(1940, 1100); z.lineTo(-20, 1100); z.closePath(); }, { blur: 24, seed: 9 }); paper(g, '#7cbf58', (z) => { z.moveTo(930, BOT + 1); z.lineTo(1240, BOT + 63); z.lineTo(1940, BOT + 78); z.lineTo(1940, BOT + 104); z.lineTo(1240, BOT + 92); z.lineTo(930, BOT + 34); z.closePath(); }, { blur: 8, grain: 0 });
      const x = 1690; for (const q of [-46, 46]) paper(g, '#9a6234', rr(x + q - 9, 560, 18, 410, 4), { grain: 0 }); for (const y of [640, 740, 840]) paper(g, '#b97a3f', rr(x - 54, y, 108, 14, 4), { grain: 0 }); paper(g, '#c98a4a', rr(x - 96, 548, 192, 26, 8), { grain: 0 });
    },
    back(g, R) {
      const { DX, TOP, BOT } = R.def, w = R.w, { s } = R, k = clamp(R.ratio); // Felsanker und Streben
      s.S.forEach((l, i) => { const a = s.id[i + 1], h = l.cut ? 0 : smooth((k - 0.5) / 0.5); if (l.cut) { const v = R.u - s.cut[i + 1], y = w.ny[s.an[i + 1]] + 400 * v * v; if (y < 1100) { g.save(); g.translate(DX + 70 + 120 * v, y); g.rotate(v * 6 * (i % 2 ? 1 : -1)); shape(g, wood(g, 0, -9, 0, 9), 5, rr(-34, -9, 68, 18, 5)); g.restore(); } } else { const y0 = w.ny[a], y1 = w.ny[s.an[i + 1]], x0 = w.nx[a]; rope(g, [[x0 + 8, y0], [DX + 74, y1 + 16]], 13, mix('#c98a4a', '#ff4d3e', h)); } });
    },
    front(g, R) {
      const { DX, TOP, BOT, N } = R.def, w = R.w, { s } = R, k = clamp(R.ratio), h = smooth((k - 0.5) / 0.5), P = s.id.map((i) => [w.nx[i], w.ny[i]]);
      const gone = R.broke >= 0 ? smooth((R.u - R.broke) / 0.8) : 0; g.save(); g.globalAlpha = 1; shape(g, wood(g, DX + 64, 0, DX + 100, 0), 6, rr(DX + 64, TOP - 40, 34, BOT - TOP + 70, 8)); g.restore();
      s.L.forEach((l, i) => { const [ax, ay] = P[i], [bx, by] = P[i + 1]; if (l.cut && R.broke >= 0) { const v = R.u - (s.cut[i + 1] >= 0 ? s.cut[i + 1] : R.broke); g.save(); g.translate((ax + bx) / 2, (ay + by) / 2); g.rotate(Math.PI / 2 + v * (i % 2 ? 1.6 : -1.3)); if (v < 6) shape(g, wood(g, 0, -13, 0, 13), 5, rr(-20, -13, 40, 26, 5)); g.restore(); return; } const dx = bx - ax, dy = by - ay, q = Math.hypot(dx, dy) || 1; g.save(); g.translate((ax + bx) / 2, (ay + by) / 2); g.rotate(Math.atan2(dy, dx) + Math.PI / 2); shape(g, lin(g, -16, 0, 16, 0, mix('#e6b071', '#ff9a70', h), mix('#a86a34', '#c23a2e', h)), 5, rr(-15, -q / 2 + 1, 30, q - 2, 5)); if (k > 0.7 && H(i, 8) < (k - 0.66) * 2.8) { g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-14, -8); g.lineTo(-2, 2); g.lineTo(3, -5); g.lineTo(14, 8); g.stroke(); } g.restore(); });
      // Luftmatratze mit CHONK
      const x = s.sx, y = this.floor(Math.min(x, 1919)) - s.sy - 14 + 4 * Math.sin(R.u * 1.6), tl = s.sy > 8 ? 0.07 * Math.sin(R.u * 5) : 0; if (x < 2150) { g.save(); g.translate(x, y); g.rotate(tl); chonk(g, 0, -20 - 74, 76, R.u, { noShadow: true }); for (let i = 0; i < 5; i++) shape(g, i % 2 ? '#ffffff' : '#ff6f9d', 6, rr(-120 + 48 * i, -24, 50, 38, 17)); shape(g, 'rgba(255,255,255,0.6)', 0, rr(-108, -19, 210, 6, 3)); g.restore(); }
      pip(g, 1690, 548 - 60, 60, R.u, { look: [-0.95, 0.3], board: true, busy: 1, ...mood(R) }); say(g, R, this.say, 1600, 330, 1690, 420);
    },
  };

  // ------------------------------------------------------------------ 6 CHONK: Werkstatt auf Blaupause (auch Auftakt)
  const shop = (g, night) => {
    const c = night ? ['#1c2a66', '#24387e', '#1a2456'] : ['#3f74d0', '#5c96e8', '#3a68c4']; g.fillStyle = lin(g, 0, 0, 0, 1080, ...c); g.fillRect(0, 0, 1920, 1080); g.strokeStyle = night ? 'rgba(160,190,255,0.09)' : 'rgba(255,255,255,0.15)'; for (const [q, w] of [[40, 1.5], [200, 3.5]]) { g.lineWidth = w; g.beginPath(); for (let x = 0; x <= 1920; x += q) { g.moveTo(x, 0); g.lineTo(x, 1080); } for (let y = 0; y <= 1080; y += q) { g.moveTo(0, y); g.lineTo(1920, y); } g.stroke(); }
    g.save(); g.globalAlpha = night ? 0.3 : 0.55; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.setLineDash([16, 12]); for (const [x, y, r] of [[960, 520, 230], [960, 520, 330]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.setLineDash([]); for (const [x, y, r] of [[700, 560, 46], [776, 612, 32]]) { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = r * (i % 6 < 3 ? 1.2 : 0.95); g[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.moveTo(x + r * 0.4, y); g.arc(x, y, r * 0.4, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(1090, 250); g.lineTo(1180, 250); g.moveTo(1090, 240); g.lineTo(1090, 260); g.moveTo(1180, 240); g.lineTo(1180, 260); g.stroke(); g.restore();
  };
  const floor = (g, night) => { paper(g, night ? '#5a3f58' : '#e0a765', rr(-40, 988, 2000, 140, 0), { blur: 30, dy: -6, seed: 4 }); g.strokeStyle = 'rgba(70,34,14,0.4)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 12; i++) { g.moveTo(170 * i + 40, 992); g.lineTo(170 * i - 20 + (i - 6) * 14, 1080); } g.stroke(); };
  const PX = 960, PY = 800;
  /** PIP nach dem Aufprall: fliegt hoch, dreht sich, landet auf CHONKs Kopf. */
  const pipShot = (R) => { const n = note(R, 'fling'); if (!n) return null; const a = R.u - n.u, D = 2.1, q = clamp(a / D); return { a, q, x: lerp(PX, 372, q), y: lerp(PY - 82, 452, q) - 2300 * q * (1 - q), rot: q < 1 ? -TAU * 2 * q : 0 }; };
  S.chonk = {
    say: ['ZZZ…', 'KEEP GOING!', 'HE MOVED?', 'ALMOST!!'], word: ["HE'S UP!", '#ffe14a'],
    still(g) { shop(g, false); floor(g, false); },
    seesaw(g, R) {
      const s = R.s, a = s.b.a; shape(g, 'rgba(20,8,40,0.22)', 0, ell(PX, 996, 190, 15)); shape(g, lin(g, PX - 140, 0, PX + 140, 0, '#ff8a6a', '#e0483e', '#a82a3a'), 8, (z) => { z.moveTo(PX - 40, PY + 6); z.lineTo(PX + 40, PY + 6); z.lineTo(PX + 150, 992); z.lineTo(PX - 150, 992); z.closePath(); }); shape(g, '#ffffff', 0, poly([[PX - 82, 880], [PX + 82, 880], [PX + 98, 908], [PX - 98, 908]]));
      g.save(); g.translate(PX, PY); g.rotate(a); shape(g, lin(g, 0, -24, 0, 6, '#ffe07a', '#ffb81c', '#d8860e'), 7, rr(-706, -23, 1580, 27, 12)); for (let x = -640; x < 860; x += 120) shape(g, 'rgba(120,60,0,0.28)', 0, poly([[x, -20], [x + 34, -20], [x + 12, 1], [x - 22, 1]])); shape(g, '#dfe6f4', 6, ell(0, -9, 21, 21)); shape(g, '#7a86a8', 0, ell(0, -9, 8, 8)); shape(g, '#6a4a9a', 6, rr(-790 + 90, -50, 250, 30, 14)); g.restore();
    },
    back(g, R) { const { s, def } = R, ox = def.ARM - 30; g.save(); g.translate(PX, PY); g.rotate(s.b.a); shape(g, 'rgba(120,190,255,0.32)', 0, poly(def.BIN.map(([x, y]) => [ox + x, y - 26]))); g.restore(); },
    front(g, R, idle) {
      const { s, def } = R, u = R.u, v = R.broke >= 0 ? u - R.broke : -1, ox = def.ARM - 30; this.seesaw(g, R);
      g.save(); g.translate(PX, PY); g.rotate(s.b.a); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[22, INK], [11, '#dff2ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); def.BIN.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](ox + x, y - 26)); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(ox - 268, -500); g.lineTo(ox - 226, -500); g.lineTo(ox - 208, -60); g.lineTo(ox - 244, -60); g.fill(); g.restore();
      // CHONK
      const [cx, cy] = def.at(s, -def.ARM + 20, -46), wk = s.wake >= 0 ? v - s.wake : -1, jp = s.jump >= 0 && s.land < 0, ld = s.land >= 0 ? v - s.land : -1; let o = {}; if (wk > 0.5 && !jp && ld < 0) o = { mood: wk > 1.6 ? 'fear' : 'awake', mouth: wk > 1.6 ? 'open' : 'line', look: [wk < 1.6 ? 0.8 * Math.sin((wk - 0.5) * 5) : 0.2, wk > 1.2 ? 0.8 : 0] }; if (jp) o = { mood: 'fear', mouth: 'open', flop: 1 }; if (ld >= 0) o = ld < 0.7 ? { mood: 'hit', mouth: 'grit', flop: 1 } : ld < 2.6 ? { mood: 'awake', mouth: 'line', look: [0.7, -0.5] } : { mood: 'sleep' };
      const trem = R.broke < 0 && R.ratio > 0.9 ? 2 * Math.sin(u * 42) : 0, r = 168, sq = ld >= 0 && ld < 0.3 ? 1 - 0.14 * Math.sin(ld / 0.3 * Math.PI) : 1; g.save(); g.translate(cx + trem, cy + s.cy); g.rotate(jp ? 0 : s.b.a * 0.8); g.scale(1 / sq, sq); chonk(g, 0, -r, r, u, { noShadow: true, ...o }); g.restore();
      if (wk > 0.5 && wk < 1.5) text(g, '?', cx + 190, cy - 380, 130, { sc: pop(wk - 0.5, 0.3), col: '#ffe14a' }); if (jp) text(g, 'NOPE!', cx + 330, 330, 120, { sc: pop(v - s.jump, 0.25), col: '#ff6f9d', rot: -0.08 });
      // PIP steht auf der Achse, bis CHONK landet
      const p = pipShot(R), up = smooth((R.ratio - 0.6) / 0.4); if (p) { const b = p.q >= 1 ? 6 * Math.abs(Math.sin(p.a * 3)) * Math.exp(-(p.a - 2.1) * 2) : 0; pip(g, p.x, p.y - b, 56, u, { rot: p.rot, noShadow: true, bare: true, mood: p.q < 1 ? 'fear' : 'dizzy', mouth: p.q < 1 ? 'open' : 'line', flop: 0.8 }); const hq = clamp(p.a / 2.7), hx = lerp(PX, 1150, hq), hy = Math.min(964, lerp(PY - 100, 964, hq * hq) - 1900 * hq * (1 - hq)); g.save(); g.translate(hx, hy); g.rotate(hq < 1 ? hq * 14 : 0.12); g.translate(0, 38); helmet(g, 56, 0); g.restore(); }
      else pip(g, PX, PY - 26 - 56 - (v > 1.6 && s.jump < 0 ? 26 * Math.abs(Math.sin(u * 9)) : 0), 56, u, { look: [v < 0 ? (R.steps % 480 < 240 ? 0.8 : -0.8) : -0.9, -0.2], noShadow: true, board: v < 0, busy: 1, ...(v < 0 ? { mouth: up > 0.7 ? 'open' : 'line', mood: up > 0.95 ? 'fear' : '' } : s.jump >= 0 ? { mood: 'fear', mouth: 'open' } : { mood: 'win', mouth: 'happy', wag: 1 }) });
      if (!idle) say(g, R, this.say, PX + 20, 560, PX, 650); if (s.top && s.jump < 0) text(g, 'WE DID IT!', 960, 330, 130, { sc: pop(v - s.wake, 0.35), col: '#ffe14a', a: 1 - smooth((v - s.wake - 2.2) / 0.3) });
      const fl = note(R, 'fling'); if (fl && u - fl.u < 1.6) text(g, 'BOOM!', 960, 360, 230, { sc: pop(u - fl.u, 0.25), col: '#ff9a2e', rot: -0.06, a: 1 - smooth((u - fl.u - 1.2) / 0.4) });
    },
  };
  S.intro = {
    still: S.chonk.still, back: S.chonk.back,
    front(g, R) {
      S.chonk.front.call(S.chonk, g, R, true); const u = R.u, L = (s, a0, a1, y, size, o = {}) => { if (u > a0 && u < a1) text(g, s, 960, y, size, { sc: pop(u - a0, 0.32), a: 1 - smooth((u - a1 + 0.25) / 0.25), ...o }); };
      if (u < 0.4 || u < 3.1) { text(g, 'HOW MANY MARBLES', 960, 118, 112, { max: 1500, a: 1 - smooth((u - 2.8) / 0.3) }); text(g, 'LIFT CHONK?', 960, 252, 150, { col: '#ffe14a', a: 1 - smooth((u - 2.8) / 0.3) }); }
      L('ONE?', 3.1, 4.7, 190, 170, { col: '#ffe14a' }); L('NOPE.', 4.9, 6.7, 190, 170, { col: '#ff6f9d' }); if (u > 6.9) { const k = (i) => pop(u - 7 - i * 0.55, 0.32); text(g, "WE'LL BE BACK.", 960, 120, 96, { sc: k(0) }); text(g, 'FIRST: 5 SMALLER TESTS', 960, 236, 104, { sc: k(1.2), col: '#ffe14a' }); text(g, 'CAN YOU GUESS ALL 6?', 960, 352, 84, { sc: k(3.4), col: '#45cfe8' }); }
    },
  };
  // ------------------------------------------------------------------ Schluss: Nacht in der Werkstatt; rechts frei für die Videokarten
  S.outro = {
    still(g) { shop(g, true); floor(g, true); paper(g, '#ffe9a8', ell(560, 190, 74, 74), { grain: 0, shade: 'rgba(255,230,150,0.6)', blur: 60, dy: 0 }); for (let i = 0; i < 40; i++) shape(g, `rgba(255,255,255,${0.2 + 0.6 * H(i, 3)})`, 0, ell(1920 * H(i, 1), 640 * H(i, 2), 2 + 2 * H(i, 4), 2 + 2 * H(i, 4))); shape(g, 'rgba(255,255,255,0.08)', 0, rr(24, 640, 992, 360, 12)); },
    back(g, R) { chonk(g, 440, 742, 138, R.u); pip(g, 690, 800, 54, R.u, { mood: 'sleep', noShadow: true, wag: 0.1 }); },
    front(g, R) {
      const u = R.u, D = T.order(), res = R.sim.results; for (const x of [24, 1010]) shape(g, '#dff2ff', 6, rr(x - 6, 640, 14, 366, 6)); const out = 1 - smooth((u - 11.6) / 0.6); g.save(); g.globalAlpha = out; if (out > 0) {
        text(g, 'THE ANSWERS', 1450, 96, 84, { sc: pop(u - 0.3, 0.35), col: '#ffe14a' }); D.forEach((d, i) => { const a = u - 1 - 1.1 * i, y = 214 + 104 * i, q = res.find((z) => z.id === d.id); if (a <= 0) return; g.save(); g.translate(1450, y); g.scale(pop(a, 0.3), pop(a, 0.3)); shape(g, 'rgba(20,12,50,0.6)', 5, rr(-420, -44, 840, 88, 24)); text(g, d.head, -390, 0, 40, { align: 'left', lw: 0, max: 420 }); text(g, q ? A.fmt(q.n) : '?', 232, 0, 54, { align: 'right', lw: 0, col: '#ffe14a' }); const w = q ? q.letter : 0; shape(g, A.OPT[w], 5, ell(340, 0, 34, 34)); text(g, 'ABC'[w], 340, 0, 42, { lw: 0, col: INK }); g.restore(); });
        if (u > 8.6) text(g, 'HOW MANY DID YOU GET?', 1450, 884, 66, { sc: pop(u - 8.6, 0.35), col: '#45cfe8', max: 780 }); } g.restore();
      if (u > 12) text(g, 'HOW MANY DID YOU GET?', 520, 400, 66, { sc: pop(u - 12, 0.35), col: '#ffe14a' }); if (u > 13) text(g, 'TELL US IN THE COMMENTS', 520, 480, 40, { sc: pop(u - 13, 0.35) });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
