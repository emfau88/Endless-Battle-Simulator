/* Marble Knockout · Zeichnung im Stil A „Holz & Abendlicht“ (R43/M5)
 *
 * Werte nach der Stilbibel (docs/MARBLE_KNOCKOUT_PLAN_2026-11-25.md, Abschnitt 6) und der Vorschau
 * docs/reference/knockout-vorschau.js. Liest die Simulation nur. Feste Bahnteile einer Bahn werden einmal in eine
 * Textur gezeichnet; alles Bewegte kommt jedes Bild neu aus dem Zustand (Seek-Regel). Kein Zufall: Details über
 * eine Hash-Funktion.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, PI_2 = Math.PI / 2;

  const S = {
    glow: 'rgba(255,186,110,0.16)', vignette: 'rgba(0,0,0,0.5)', dots: 'rgba(255,255,255,0.045)',
    pit: 'rgba(2,10,12,0.5)', pitDeep: 'rgba(0,4,6,0.8)', dust: [236, 205, 160],
    track: { base: '#cf9752', top: '#efc584', bottom: '#93602b', grain: 'rgba(96,54,20,0.28)', shadow: 'rgba(0,0,0,0.42)' },
    wall: { base: '#b77f40', top: '#d9a868', bottom: '#7e5223' },
    metal: { light: '#eef2f5', base: '#aeb8bf', dark: '#5f6c75', accent: '#d4a537' },
    rope: '#8a5c34', marbleShadow: 'rgba(0,0,0,0.45)',
    text: '#ffffff', textShadow: 'rgba(0,0,0,0.6)', sub: 'rgba(255,255,255,0.8)',
    tube: { glass: 'rgba(200,232,240,0.10)', edge: 'rgba(225,242,250,0.6)', cap: '#a8743e' },
    font: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
  };
  // Hintergrund je Bahn („eine Welt pro Bahn“): oben, unten
  const WORLDS = {
    night: ['#1a2c47', '#0c1626'], forest: ['#1b3b2c', '#0c1f16'], sand: ['#4a3a24', '#221a0f'], petrol: ['#1b3b41', '#0e2226'],
    dusk: ['#4a2430', '#1c0d14'], plum: ['#3a2142', '#170c1c'], slate: ['#2c343c', '#12171c'], ice: ['#21405a', '#0d1c2a'],
    violet: ['#2c1f52', '#110b24'], gold: ['#4a3816', '#1c1407'],
  };

  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mixA = (hex, to, t, a = 1) => { const p = rgb(hex), q = rgb(to); return `rgba(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')},${a})`; };
  const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;

  function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
  function stroke(g, pts, w, color, dx = 0, dy = 0, cap = 'round') {
    g.save(); g.translate(dx, dy); path(g, pts);
    g.lineWidth = w; g.strokeStyle = color; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); g.restore();
  }
  /** o.max: höchste Breite in px; längere Zeilen werden kleiner gesetzt (Hochformat, lange Namen). */
  function text(g, s, x, y, size, o = {}) {
    g.save();
    g.font = `${o.weight || 800} ${size}px ${S.font}`;
    g.textAlign = o.align || 'left'; g.textBaseline = o.baseline || 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = (o.spacing || 0) + 'px';
    if (o.max) {
      const w = g.measureText(s).width;
      if (w > o.max) { size = Math.floor(size * o.max / w); g.font = `${o.weight || 800} ${size}px ${S.font}`; }
    }
    g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    g.shadowColor = S.textShadow; g.shadowBlur = size * 0.35; g.shadowOffsetY = size * 0.05;
    // Kinder-Optik: Auf dem hellen Himmel bekommt jede Schrift einen dunklen Rand (sonst kaum lesbar)
    const toon = LOOK && LOOK.eyes;
    if (o.outline || toon) { g.lineWidth = size * (toon ? 0.16 : 0.14); g.strokeStyle = toon ? alpha(LOOK.outline, 0.8) : 'rgba(0,0,0,0.55)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = o.color || S.text; g.fillText(s, x, y);
    g.restore();
  }

  // ---------------------------------------------------------------- Hintergrund
  function background(g, W, H, world) {
    const bg = WORLDS[world] || WORLDS.petrol;
    const lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, bg[0]); lg.addColorStop(1, bg[1]);
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.fillStyle = S.dots;
    for (let row = 0, y = 14; y < H; row++, y += 28) for (let x = 14 + (row % 2) * 14; x < W; x += 28) { g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); }
    const gx = 0.16 * W, gy = -0.06 * H, R = Math.max(W, H) * 0.85, rg = g.createRadialGradient(gx, gy, 0, gx, gy, R);
    rg.addColorStop(0, S.glow); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, S.vignette);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  /** Gesamtlevel: Hintergrund in Welt-Koordinaten für den Ausschnitt (x0, y0)–(x1, y1) einer Kachel. Er hängt nur an
   *  der Lage in der Welt, nie an der Kachel: Nachbarkacheln passen nahtlos. Tiefe: oben warmes Abendlicht, in der Mitte
   *  Petrol, unten tiefes Blau (Plan Teil 2, Abschnitt 7). */
  const DEPTH = [[0, '#3c2433'], [0.3, '#1d3a42'], [0.7, '#0f2131'], [1, '#0a1220']];
  // ---- Gesamtlevel in Ebenen (Paket G2). Alle drei hängen nur an der Lage (Welt bzw. Ebene), nie an der Bildzahl.
  /** Ebene 0, in Welt-Koordinaten: Tiefenverlauf über die ganze Höhe LH; ganz unten ein goldener Schimmer (Finale). */
  function levelDepth(g, v, LH, gold) {
    const lg = g.createLinearGradient(0, 0, 0, Math.max(LH, 2400));
    for (const [k, c] of LOOK ? LOOK.depth : DEPTH) lg.addColorStop(k, c);
    g.fillStyle = lg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    if (gold) {
      const [gx, gy, R] = gold;
      if (gx + R > v.x0 && gx - R < v.x1 && gy + R > v.y0 && gy - R < v.y1) {
        const rg = g.createRadialGradient(gx, gy, 0, gx, gy, R);
        rg.addColorStop(0, `rgba(255,200,90,${LOOK ? LOOK.gold : 0.20})`); rg.addColorStop(1, 'rgba(255,200,90,0)');
        g.fillStyle = rg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      }
    }
  }
  /** Ebene 1, weit hinten (läuft 0,15-fach mit): Punktraster und weiche Lichtflecken. v in Ebenen-Koordinaten;
   *  pat: Muster des Punktrasters (aus dotPattern); t: Zeit für sanfte Bewegung (nur Themenwelten). */
  function levelFar(g, v, pat, t) {
    if (LOOK) { LOOK.far(g, v, t || 0); return; }
    g.fillStyle = pat; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const cell = 700, gx0 = Math.floor(v.x0 / cell) - 1, gx1 = Math.floor(v.x1 / cell) + 1, gy0 = Math.floor(v.y0 / cell) - 1, gy1 = Math.floor(v.y1 / cell) + 1;
    for (let cy = gy0; cy <= gy1; cy++) for (let cx = gx0; cx <= gx1; cx++) {
      const hx = hash(cx + 101, cy + 7), hy = hash(cy + 13, cx + 211), hr = hash(cx * 3 + 1, cy * 5 + 2);
      const px = (cx + hx) * cell, py = (cy + hy) * cell, R = 300 + 330 * hr;
      if (px + R < v.x0 || px - R > v.x1 || py + R < v.y0 || py - R > v.y1) continue;
      const rg = g.createRadialGradient(px, py, 0, px, py, R);
      rg.addColorStop(0, `rgba(255,186,110,${(0.05 + 0.06 * hr).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,186,110,0)');
      g.fillStyle = rg; g.fillRect(px - R, py - R, 2 * R, 2 * R);
    }
  }
  /** Muster für das Punktraster (28 E Abstand, versetzte Reihen). */
  function dotPattern(g) {
    const c = document.createElement('canvas'); c.width = 28; c.height = 56;
    const q = c.getContext('2d'); q.fillStyle = S.dots;
    for (const [x, y] of [[14, 14], [0, 42], [28, 42]]) { q.beginPath(); q.arc(x, y, 1.4, 0, TAU); q.fill(); }
    return g.createPattern(c, 'repeat');
  }
  /** Ebene 2, Gerüst (läuft 0,5-fach mit): Stützen und Querbalken in dunklem Holz, 38 % Deckkraft, ohne Glanz. Lage
   *  der Teile aus der Hash-Funktion: Mal fehlt ein Balken, mal kreuzt eine Strebe. v in Ebenen-Koordinaten. */
  function scaffold(g, v, t) {
    if (LOOK) { g.save(); LOOK.mid(g, v, t || 0); g.restore(); return; }
    const px = 640, py = 470, pw = 24, bh = 14;
    g.save(); g.globalAlpha = 0.38;
    const c0 = Math.floor(v.x0 / px) - 1, c1 = Math.floor(v.x1 / px) + 1, r0 = Math.floor(v.y0 / py) - 1, r1 = Math.floor(v.y1 / py) + 1;
    // Streben zuerst (hinter Stützen und Balken). Als gefülltes Viereck, nicht als dicker Strich: Einen Strich glättete
    // Chromium im ersten Bild einer neuen Gegend etwas anders als in den Bildern danach (Seek-Regel, G3).
    g.fillStyle = '#4a321d';
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const h = hash(c * 17 + 3, r * 29 + 11);
      if (h > 0.34) continue;
      const x0 = c * px, y0 = r * py, flip = h < 0.17;
      const ax = x0 + pw / 2, ay = flip ? y0 + bh : y0 + py, bx = x0 + px - pw / 2, by = flip ? y0 + py : y0 + bh;
      const L = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / L) * 6, ny = ((bx - ax) / L) * 6;
      g.beginPath(); g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny); g.lineTo(bx - nx, by - ny); g.lineTo(ax - nx, ay - ny); g.closePath(); g.fill();
    }
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (hash(c * 5 + 41, r * 13 + 7) < 0.22) continue;                 // fehlender Querbalken
      const lg = g.createLinearGradient(0, r * py, 0, r * py + bh);
      lg.addColorStop(0, '#6b4a2b'); lg.addColorStop(1, '#4a321d');
      g.fillStyle = lg; g.fillRect(c * px, r * py, px, bh);
    }
    for (let c = c0; c <= c1; c++) {
      const lg = g.createLinearGradient(c * px - pw / 2, 0, c * px + pw / 2, 0);
      lg.addColorStop(0, '#5a3d22'); lg.addColorStop(0.5, '#6b4a2b'); lg.addColorStop(1, '#4a321d');
      g.fillStyle = lg; g.fillRect(c * px - pw / 2, v.y0, pw, v.y1 - v.y0);
    }
    g.restore();
  }
  function levelBackground(g, x0, y0, x1, y1, LH) {
    const lg = g.createLinearGradient(0, 0, 0, Math.max(LH, 2400));
    for (const [k, c] of DEPTH) lg.addColorStop(k, c);
    g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = S.dots;
    const s = 28, r0 = Math.floor(y0 / s), r1 = Math.ceil(y1 / s), c0 = Math.floor(x0 / s) - 1, c1 = Math.ceil(x1 / s);
    for (let row = r0; row <= r1; row++) {
      const y = 14 + row * s, off = ((row % 2) + 2) % 2 * 14;
      for (let col = c0; col <= c1; col++) { const x = 14 + col * s + off; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); }
    }
    // Weiche Lichtflecken auf einem festen Raster (Lage und Größe aus der Hash-Funktion)
    const cell = 900, gx0 = Math.floor(x0 / cell) - 1, gx1 = Math.floor(x1 / cell) + 1, gy0 = Math.floor(y0 / cell) - 1, gy1 = Math.floor(y1 / cell) + 1;
    for (let cy = gy0; cy <= gy1; cy++) for (let cx = gx0; cx <= gx1; cx++) {
      const hx = hash(cx + 101, cy + 7), hy = hash(cy + 13, cx + 211), hr = hash(cx * 3 + 1, cy * 5 + 2);
      const px = (cx + hx) * cell, py = (cy + hy) * cell, R = 380 + 420 * hr;
      if (px + R < x0 || px - R > x1 || py + R < y0 || py - R > y1) continue;
      const rg = g.createRadialGradient(px, py, 0, px, py, R);
      rg.addColorStop(0, `rgba(255,186,110,${(0.05 + 0.06 * hr).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,186,110,0)');
      g.fillStyle = rg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  // ---- Eigene Optik je Gesamtlevel (R44 R4). THE AVALANCHE soll sich vom bisherigen Stil abheben, gemütlich, aber
  // nicht kitschig; der Nutzer hat aus drei gerenderten Vorschlägen „Kaminzimmer“ gewählt. Der Painter stellt vor dem
  // Zeichnen mit useLook(id) die Farben in S um und danach mit useLook(null) zurück; die drei Hintergrund-Ebenen fragen
  // LOOK. Alles hängt nur an der Lage (Hash), nie an der Bildzahl (Seek-Regel).
  const BASE = JSON.parse(JSON.stringify(S));
  let LOOK = null;
  /** Warme Lichtinseln auf einem festen Raster (Lage, Größe und Stärke aus der Hash-Funktion). */
  function glowSpots(g, v, cell, rmin, rmax, rgb, amin, amax) {
    const gx0 = Math.floor(v.x0 / cell) - 1, gx1 = Math.floor(v.x1 / cell) + 1, gy0 = Math.floor(v.y0 / cell) - 1, gy1 = Math.floor(v.y1 / cell) + 1;
    for (let cy = gy0; cy <= gy1; cy++) for (let cx = gx0; cx <= gx1; cx++) {
      const hx = hash(cx + 101, cy + 7), hy = hash(cy + 13, cx + 211), hr = hash(cx * 3 + 1, cy * 5 + 2);
      const px = (cx + hx) * cell, py = (cy + hy) * cell, R = rmin + (rmax - rmin) * hr;
      if (px + R < v.x0 || px - R > v.x1 || py + R < v.y0 || py - R > v.y1) continue;
      const rg = g.createRadialGradient(px, py, 0, px, py, R);
      rg.addColorStop(0, `rgba(${rgb},${(amin + (amax - amin) * hr).toFixed(3)})`); rg.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = rg; g.fillRect(px - R, py - R, 2 * R, 2 * R);
    }
  }
  const LOOKS = {
    // Kaminzimmer: warmes dunkles Holz statt Blau, Wandlampen, Messing statt Stahl, Bahnen in Honigholz
    kamin: {
      S: {
        track: { base: '#d9a65f', top: '#f4d396', bottom: '#9c6c34', grain: 'rgba(110,64,24,0.28)', shadow: 'rgba(20,8,2,0.5)' },
        wall: { base: '#c08a4a', top: '#e2b676', bottom: '#83552a' },
        metal: { light: '#fff0c4', base: '#c99a4a', dark: '#5e3f17', accent: '#d9733f' },
        rope: '#7a4a28', vignette: 'rgba(22,8,2,0.6)',
      },
      depth: [[0, '#4a2a1e'], [0.35, '#3a2119'], [0.75, '#2a1712'], [1, '#1e100c']],
      gold: 0.22,
      // Ebene 1 (0,15-fach): Tapete mit feinen senkrechten Streifen und warmen Lichtinseln
      far(g, v) {
        g.fillStyle = 'rgba(255,214,160,0.035)';
        const s = 46, c0 = Math.floor(v.x0 / s) - 1, c1 = Math.ceil(v.x1 / s);
        for (let c = c0; c <= c1; c++) if (((c % 2) + 2) % 2 === 0) g.fillRect(c * s, v.y0, s * 0.5, v.y1 - v.y0);
        glowSpots(g, v, 760, 320, 620, '255,170,90', 0.07, 0.15);
      },
      // Ebene 2 (0,5-fach): Holzvertäfelung mit Fugen, alle 1400 E eine Leiste mit zwei Wandlampen. Die Lampen bleiben
      // blass (Schirm 45 % Deckkraft), damit sie niemand für ein Hindernis hält; ihr Licht macht die Stimmung.
      // lamps: je Lampe [linker Rand, Spielraum] der Lage in Ebenen-Koordinaten (Lage aus der Hash-Funktion)
      lamps: [[260, 520], [900, 520]],
      mid(g, v) {
        const bw = 150, c0 = Math.floor(v.x0 / bw) - 1, c1 = Math.ceil(v.x1 / bw) + 1;
        for (let c = c0; c <= c1; c++) {
          const h = hash(c * 7 + 3, 19);
          g.fillStyle = `rgba(${h > 0.5 ? '120,70,40' : '70,38,20'},${(0.10 + 0.08 * h).toFixed(3)})`; g.fillRect(c * bw, v.y0, bw, v.y1 - v.y0);
          g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(c * bw - 1.5, v.y0, 3, v.y1 - v.y0);
          g.fillStyle = 'rgba(255,210,160,0.06)'; g.fillRect(c * bw + 1.5, v.y0, 2, v.y1 - v.y0);
        }
        const rh = 1400, r0 = Math.floor(v.y0 / rh) - 1, r1 = Math.ceil(v.y1 / rh) + 1;
        for (let r = r0; r <= r1; r++) {
          const y = r * rh;
          g.fillStyle = 'rgba(30,14,6,0.55)'; g.fillRect(v.x0, y, v.x1 - v.x0, 26);
          g.fillStyle = 'rgba(255,200,140,0.12)'; g.fillRect(v.x0, y, v.x1 - v.x0, 4);
          for (const k of [0, 1]) {
            const x = this.lamps[k][0] + this.lamps[k][1] * hash(r * 3 + k, 41), ly = y + 300;
            const halo = g.createRadialGradient(x, ly, 0, x, ly, 380);
            halo.addColorStop(0, 'rgba(255,190,110,0.30)'); halo.addColorStop(0.4, 'rgba(255,170,90,0.10)'); halo.addColorStop(1, 'rgba(255,170,90,0)');
            g.fillStyle = halo; g.fillRect(x - 380, ly - 380, 760, 760);
            g.globalAlpha = 0.45;
            g.fillStyle = '#3c220e'; g.fillRect(x - 5, ly + 22, 10, 50);
            g.beginPath(); g.moveTo(x - 28, ly + 20); g.lineTo(x + 28, ly + 20); g.lineTo(x + 18, ly - 18); g.lineTo(x - 18, ly - 18); g.closePath();
            g.fillStyle = '#f6d396'; g.fill();
            g.globalAlpha = 1;
          }
        }
      },
    },
  };
  // Kaminzimmer hochkant (TRAP TOWER neu): Die Ebene 2 zeigt bei 1080 Bildbreite nur rund x −270 bis 810. Mit den Lagen
  // aus dem Querformat stand die zweite Lampe halb am rechten Rand oder fehlte; hier beide Lampen ganz im Bild.
  LOOKS.kaminHoch = { ...LOOKS.kamin, lamps: [[-140, 220], [460, 220]] };

  // ---- Uhrwerk (Murmel-Liga, Strecke CLOCKWORK; vom Nutzer nach zwei Vorschauen als „A · Messing & Grün“ geplant):
  // Nussholz mit Messingkante, Messingteile, dunkelgrüner Grund. Dahinter große Zifferblätter (Ebene 1) und Zahnräder
  // (Ebene 2); Lage, Größe und Stellung aus der Hash-Funktion (Seek-Regel), sie stehen still.
  function gear(g, x, y, R, teeth, rot, fill) {
    const r0 = R * 0.9, tw = TAU / teeth;
    g.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = rot + i * tw;
      for (const [k, rr] of [[0, r0], [0.18, R], [0.42, R], [0.6, r0]]) {
        const px = x + Math.cos(a + k * tw) * rr, py = y + Math.sin(a + k * tw) * rr;
        if (i === 0 && k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
    }
    g.closePath();
    const sp = 5, r1 = R * 0.26, r2 = R * 0.72, gap = 0.16;
    for (let i = 0; i < sp; i++) {
      const a0 = rot + i * TAU / sp + gap, a1 = rot + (i + 1) * TAU / sp - gap;
      g.moveTo(x + Math.cos(a0) * r2, y + Math.sin(a0) * r2);
      g.arc(x, y, r2, a0, a1); g.arc(x, y, r1, a1, a0, true); g.closePath();
    }
    g.moveTo(x + R * 0.09, y); g.arc(x, y, R * 0.09, 0, TAU);
    g.fillStyle = fill; g.fill('evenodd');
  }
  function gearLayer(g, v, rgbv, a0, a1) {
    const cell = 640, c0 = Math.floor(v.x0 / cell) - 1, c1 = Math.floor(v.x1 / cell) + 1, r0 = Math.floor(v.y0 / cell) - 1, r1 = Math.floor(v.y1 / cell) + 1;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const h = hash(cx * 5 + 11, cy * 3 + 29); if (h < 0.22) continue;
      const hx = hash(cx + 301, cy + 17), hy = hash(cy + 43, cx + 121), hr = hash(cx * 7 + 2, cy * 11 + 5);
      const R = 130 + 250 * hr, x = (cx + 0.2 + 0.6 * hx) * cell, y = (cy + 0.2 + 0.6 * hy) * cell;
      gear(g, x, y, R, Math.max(10, Math.round(R / 13)), h * TAU, `rgba(${rgbv},${(a0 + (a1 - a0) * h).toFixed(3)})`);
    }
  }
  function dial(g, v, rgbv, a) {
    const cell = 1700, c0 = Math.floor(v.x0 / cell) - 1, c1 = Math.floor(v.x1 / cell) + 1, r0 = Math.floor(v.y0 / cell) - 1, r1 = Math.floor(v.y1 / cell) + 1;
    g.strokeStyle = `rgba(${rgbv},${a})`; g.lineCap = 'butt';
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const x = (cx + 0.3 + 0.4 * hash(cx + 7, cy + 91)) * cell, y = (cy + 0.3 + 0.4 * hash(cy + 5, cx + 63)) * cell, R = 520;
      g.lineWidth = 8; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(x, y, R * 0.86, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) {
        const an = i * TAU / 12; g.lineWidth = i % 3 === 0 ? 14 : 6;
        g.beginPath(); g.moveTo(x + Math.cos(an) * R * 0.88, y + Math.sin(an) * R * 0.88); g.lineTo(x + Math.cos(an) * R * 0.98, y + Math.sin(an) * R * 0.98); g.stroke();
      }
    }
  }
  LOOKS.clock = {
    S: {
      track: { base: '#96673a', top: '#e3bb58', bottom: '#57381c', grain: 'rgba(40,22,8,0.30)', shadow: 'rgba(2,10,6,0.55)' },
      wall: { base: '#7c5530', top: '#b99152', bottom: '#4a2f17' },
      metal: { light: '#fff3c9', base: '#e0b64a', dark: '#7a5a1c', accent: '#c2364a' },
      rope: '#6b4a2b', vignette: 'rgba(3,12,8,0.62)',
    },
    depth: [[0, '#1d3d31'], [0.35, '#152b22'], [0.75, '#0f201a'], [1, '#0a1512']],
    gold: 0.22,
    far(g, v) { dial(g, v, '240,214,150', 0.045); glowSpots(g, v, 820, 320, 640, '255,205,120', 0.05, 0.11); },
    mid(g, v) { gearLayer(g, v, '224,182,74', 0.07, 0.13); },
  };
  LOOKS.clockHoch = LOOKS.clock;

  // ---- Kinder-Optik (R7, Wunsch des Nutzers: „kids-mäßiger“, bunte Farben). Wie eine Spielzeug-Kugelbahn: Bahnstücke
  // aus buntem Kunststoff mit dunklem Rand (wie gezeichnet), bunte Stifte, gelbe Teile statt Stahl, heller Himmel mit
  // Wolken, Murmeln mit Augen. Farbe je Bahnstück und Stift aus der Hash-Funktion über die Lage (Seek-Regel).
  /** Weiche Wolke aus fünf Kreisen um (x, y), Breite etwa 2,6 R. */
  function cloud(g, x, y, R, a) {
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    g.beginPath();
    for (const [dx, dy, k] of [[-0.9, 0.18, 0.55], [-0.35, -0.12, 0.78], [0.3, -0.25, 0.9], [0.95, 0.12, 0.6], [0.1, 0.25, 0.7]]) {
      g.moveTo(x + dx * R + k * R, y + dy * R); g.arc(x + dx * R, y + dy * R, k * R, 0, TAU);
    }
    g.fill();
  }
  /** Funkelstern mit vier Spitzen. */
  function sparkle(g, x, y, s) {
    g.beginPath(); g.moveTo(x, y - s);
    g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s);
    g.fill();
  }
  const TOY_PAL = ['#ff5b5b', '#ffb52e', '#3fa9f5', '#4ccf6a', '#a46cf5', '#ff7ac0'];
  LOOKS.toy = {
    S: {
      track: { base: '#ff9b3d', top: '#ffd08a', bottom: '#d0661c', grain: 'rgba(0,0,0,0)', shadow: 'rgba(40,30,90,0.28)' },
      wall: { base: '#ffffff', top: '#ffffff', bottom: '#c9d3f2' },
      metal: { light: '#fff8d6', base: '#ffcf33', dark: '#3a2a6a', accent: '#ff5fa8' },
      rope: '#6b4bb5', vignette: 'rgba(40,30,110,0.32)', marbleShadow: 'rgba(40,30,90,0.32)',
      pit: 'rgba(40,30,90,0.35)', pitDeep: 'rgba(30,20,70,0.6)',
    },
    // Himmel von Hellblau über Flieder nach Rosa; unten (Finale) warm
    depth: [[0, '#6cc8ff'], [0.3, '#7fb1ff'], [0.55, '#a39cff'], [0.8, '#d796f0'], [1, '#ffa8c8']],
    gold: 0.30,
    plastic: TOY_PAL, outline: '#2b2160', eyes: true,
    // Ebene 1 (0,15-fach): Wolken und Funkelsterne
    far(g, v) {
      const cell = 520, gx0 = Math.floor(v.x0 / cell) - 1, gx1 = Math.floor(v.x1 / cell) + 1, gy0 = Math.floor(v.y0 / cell) - 1, gy1 = Math.floor(v.y1 / cell) + 1;
      for (let cy = gy0; cy <= gy1; cy++) for (let cx = gx0; cx <= gx1; cx++) {
        const h1 = hash(cx + 31, cy + 5), h2 = hash(cy + 77, cx + 3), h3 = hash(cx * 5 + 2, cy * 3 + 9);
        if (h3 < 0.55) cloud(g, (cx + h1) * cell, (cy + h2) * cell, 60 + 70 * h3, 0.30 + 0.25 * h3);
        g.fillStyle = 'rgba(255,255,255,0.75)';
        sparkle(g, (cx + hash(cx, cy + 50)) * cell, (cy + hash(cy, cx + 90)) * cell, 7 + 9 * h2);
      }
    },
    // Ebene 2 (0,5-fach): große, blasse Seifenblasen in Pastell (deutlich größer als jede Murmel, ohne Kante)
    mid(g, v) {
      const cell = 600, gx0 = Math.floor(v.x0 / cell) - 1, gx1 = Math.floor(v.x1 / cell) + 1, gy0 = Math.floor(v.y0 / cell) - 1, gy1 = Math.floor(v.y1 / cell) + 1;
      for (let cy = gy0; cy <= gy1; cy++) for (let cx = gx0; cx <= gx1; cx++) {
        const h = hash(cx * 11 + 4, cy * 7 + 1);
        if (h > 0.6) continue;
        const x = (cx + hash(cx + 9, cy)) * cell, y = (cy + hash(cy + 9, cx)) * cell, R = 110 + 140 * hash(cx, cy * 3);
        const col = TOY_PAL[Math.floor(hash(cy, cx * 13) * TOY_PAL.length)];
        const rg = g.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R);
        rg.addColorStop(0, 'rgba(255,255,255,0.20)'); rg.addColorStop(0.6, alpha(col, 0.10)); rg.addColorStop(1, alpha(col, 0.16));
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
      }
    },
  };
  // Süßigkeiten (zweiter Vorschlag): Pastell-Rosa und Minze, Bahnen wie Zuckerstangen, Streusel im Hintergrund
  const CANDY_PAL = ['#ff6fa5', '#47c9b5', '#ff9a52', '#9b7bff', '#ffd23f'];
  LOOKS.candy = {
    ...LOOKS.toy,
    S: { ...LOOKS.toy.S, wall: { base: '#fff4fa', top: '#ffffff', bottom: '#f2c6dc' }, metal: { light: '#ffffff', base: '#7fe0cf', dark: '#5a2448', accent: '#ff6fa5' },
      vignette: 'rgba(110,30,80,0.30)', marbleShadow: 'rgba(90,30,70,0.32)' },
    depth: [[0, '#ffd6e8'], [0.35, '#ffc4dc'], [0.65, '#d8c4ff'], [1, '#b9ecdf']],
    plastic: CANDY_PAL, outline: '#5a2448', stripes: true,
    far(g, v) {
      const s = 90, c0 = Math.floor(v.x0 / s) - 1, c1 = Math.ceil(v.x1 / s), r0 = Math.floor(v.y0 / s) - 1, r1 = Math.ceil(v.y1 / s);
      g.lineCap = 'round'; g.lineWidth = 7;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const h = hash(c * 3 + 1, r * 5 + 2);
        if (h > 0.5) continue;
        const x = (c + hash(c, r + 4)) * s, y = (r + hash(r, c + 4)) * s, a = h * 12, L = 9;
        g.strokeStyle = alpha(CANDY_PAL[Math.floor(hash(r, c) * CANDY_PAL.length)], 0.45);
        g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
      }
    },
  };
  // Hochkant: dieselben Optiken (die Ebenen hängen nicht an der Bildbreite)
  LOOKS.toyHoch = LOOKS.toy; LOOKS.candyHoch = LOOKS.candy;

  // ---- Themenwelten (Murmel-Liga, 06.12.2026; Wunsch des Nutzers nach Vorschau: „Alle vier einbauen“). Wie die
  // Spielzeug-Optik gehören Hintergrund, Bahnen, Wände, Stifte und Teile zu einer Szenerie: Winterwunderland,
  // Lebkuchen-Bäckerei, Unterwasser-Riff, Märchenwald. Bahnen mit dunklem Rand, damit sie klar vor dem Hintergrund
  // stehen; der Hintergrund bleibt weich und blasser. Eigene Bahn- und Stift-Zeichnung über LOOK.track und LOOK.peg.
  // Alles hängt nur an der Lage (Hash) und an der Zelle, nie an der Bildzahl (Seek-Regel).

  // Weiche Ebenen: Der Inhalt einer Zelle wird einmal in halber Auflösung scharf gezeichnet, dann einmal weichgezeichnet
  // (wie Tiefenschärfe) und danach nur noch kopiert. Unschärfe je Zeichenbefehl wäre viel zu langsam (6 min statt 5 s
  // je Bild in der Vorschau). Der Inhalt hängt nur an Schlüssel und Zelle, also ist es gleich, wann er entsteht.
  const SOFT = new Map(), SOFT_MAX = 96, SOFT_RES = 0.5;
  function softCells(g, v, key, cell, pad, blur, drawCell) {
    const c0 = Math.floor((v.x0 - pad) / cell), c1 = Math.floor((v.x1 + pad) / cell);
    const r0 = Math.floor((v.y0 - pad) / cell), r1 = Math.floor((v.y1 + pad) / cell), sz = cell + 2 * pad;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const k = key + ':' + cx + ':' + cy;
      let c = SOFT.get(k);
      if (c) SOFT.delete(k);
      else {
        const n = Math.ceil(sz * SOFT_RES), raw = document.createElement('canvas'); raw.width = raw.height = n;
        const q = raw.getContext('2d');
        q.setTransform(SOFT_RES, 0, 0, SOFT_RES, (pad - cx * cell) * SOFT_RES, (pad - cy * cell) * SOFT_RES);
        drawCell(q, cx, cy, cell);
        if (blur) {
          c = document.createElement('canvas'); c.width = c.height = n;
          const cq = c.getContext('2d'); cq.filter = `blur(${blur * SOFT_RES}px)`; cq.drawImage(raw, 0, 0);
          raw.width = raw.height = 1;
        } else c = raw;
        while (SOFT.size >= SOFT_MAX) { const old = SOFT.keys().next().value; SOFT.get(old).width = 1; SOFT.delete(old); }
      }
      SOFT.set(k, c);
      g.drawImage(c, cx * cell - pad, cy * cell - pad, sz, sz);
    }
  }
  /** Spitzes Blatt vom Ansatz (x, y) in Richtung a, Länge L, halbe Breite w. */
  function leafShape(q, x, y, L, w, a) {
    const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca, tx = x + ca * L, ty = y + sa * L;
    const mx = x + ca * L * 0.45, my = y + sa * L * 0.45;
    q.beginPath(); q.moveTo(x, y);
    q.quadraticCurveTo(mx + px * w * 1.6, my + py * w * 1.6, tx, ty);
    q.quadraticCurveTo(mx - px * w * 1.6, my - py * w * 1.6, x, y);
    q.fill();
  }
  /** Herzförmiges Blatt mit Stiel (Philodendron). */
  function heartLeaf(q, x, y, L, a) {
    q.save(); q.translate(x, y); q.rotate(a);
    q.fillRect(0, -1.5, L * 0.35, 3);
    q.translate(L * 0.35, 0);
    const l = L * 0.65, w = l * 0.5;
    q.beginPath(); q.moveTo(0, 0);
    q.bezierCurveTo(-l * 0.18, -w * 1.15, l * 0.62, -w * 1.05, l, 0);
    q.bezierCurveTo(l * 0.62, w * 1.05, -l * 0.18, w * 1.15, 0, 0);
    q.fill(); q.restore();
  }
  // Rand, damit sie sich klar vom Hintergrund abheben; der Hintergrund bleibt weich und blasser. Lage nur aus Hash.
  const trackDir = (pts) => { let vx = 0, vy = 0; for (let i = 1; i < pts.length; i++) { vx += Math.abs(pts[i][0] - pts[i - 1][0]); vy += Math.abs(pts[i][1] - pts[i - 1][1]); } return vy > vx * 1.4; };
  const offY = (pts) => { const vt = trackDir(pts); return (d) => (vt ? [d, 0] : [0, d]); };
  /** Punkte entlang der Polylinie im Abstand step: [x, y, nx, ny, ux, uy], Normale nach oben. */
  function alongPts(pts, step, off = 0) {
    const out = []; let acc = off;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); if (L < 1) continue;
      const ux = (bx - ax) / L, uy = (by - ay) / L; let nx = uy, ny = -ux; if (ny > 0) { nx = -nx; ny = -ny; }
      while (acc < L) { out.push([ax + ux * acc, ay + uy * acc, nx, ny, ux, uy]); acc += step; }
      acc -= L;
    }
    return out;
  }
  function themeBase(g, pts, T, outline, fill) {
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = T * 0.7; g.shadowOffsetX = T * 0.25; g.shadowOffsetY = T * 0.45;
    stroke(g, pts, T + 5, outline); g.restore();
    stroke(g, pts, T, fill);
  }
  function discOutline(g, p, outline, extra = 0) {
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    g.fillStyle = outline; g.beginPath(); g.arc(p.x, p.y, p.rad + 2.5 + extra, 0, TAU); g.fill(); g.restore();
  }
  function peppermint(g, x, y, R, red) {
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.fillStyle = red;
    for (let i = 0; i < 6; i++) {
      const a0 = i * TAU / 6;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a0 + 0.5) * R * 0.6, y + Math.sin(a0 + 0.5) * R * 0.6, x + Math.cos(a0) * R * 0.95, y + Math.sin(a0) * R * 0.95);
      g.arc(x, y, R * 0.95, a0, a0 + TAU / 12);
      g.quadraticCurveTo(x + Math.cos(a0 + 0.75) * R * 0.5, y + Math.sin(a0 + 0.75) * R * 0.5, x, y);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(x - R * 0.35, y - R * 0.42, R * 0.28, R * 0.14, -0.6, 0, TAU); g.fill();
  }
  function starPath(q, x, y, R, r, n, rot) {
    q.beginPath();
    for (let i = 0; i < 2 * n; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; if (i) q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    q.closePath();
  }
  function heartPath(q, x, y, s) {
    q.beginPath(); q.moveTo(x, y + s * 0.55);
    q.bezierCurveTo(x - s * 1.15, y - s * 0.2, x - s * 0.5, y - s * 1.0, x, y - s * 0.4);
    q.bezierCurveTo(x + s * 0.5, y - s * 1.0, x + s * 1.15, y - s * 0.2, x, y + s * 0.55);
    q.closePath();
  }
  /** Schräge, weiche Lichtbänder von oben (Ebene 1). */
  function skewRays(g, v, rgb, amin, amax, every = 420) {
    g.save(); g.transform(1, 0, 0.28, 1, 0, 0);
    const px0 = v.x0 - 0.28 * v.y1, px1 = v.x1 - 0.28 * v.y0, c0 = Math.floor(px0 / every) - 1, c1 = Math.ceil(px1 / every) + 1;
    for (let c = c0; c <= c1; c++) {
      const h = hash(c * 3 + 1, 77); if (h < 0.35) continue;
      const x = c * every + every * hash(c, 78), w = 70 + 140 * h;
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.5, `rgba(${rgb},${(amin + (amax - amin) * h).toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x, v.y0, w, v.y1 - v.y0);
    }
    g.restore();
  }

  // ---- A · Winterwunderland: heller Wintertag, verschneite Hügel mit Tannen und Hütten; Bahnen aus Holz mit Schnee
  // und Eiszapfen, Wände aus Eis, Stifte als Schneebälle, Bumper als Pfefferminz
  const W_OUT = '#283a58';
  const ridgeY = (x, k) => k * 1300 + 50 * Math.sin(x * 0.0045 + k * 1.7) + 26 * Math.sin(x * 0.013 + k * 0.6);
  function snowFir(q, x, y, h) {
    const w = h * 0.36;
    q.fillStyle = 'rgba(110,80,62,0.8)'; q.fillRect(x - h * 0.035, y - h * 0.14, h * 0.07, h * 0.14);
    for (let i = 0; i < 3; i++) {
      const ty = y - h * 0.1 - i * h * 0.26, tw = w * (1 - i * 0.22), th = h * 0.42;
      q.fillStyle = i % 2 ? 'rgba(86,146,136,0.9)' : 'rgba(74,132,124,0.9)';
      q.beginPath(); q.moveTo(x - tw, ty); q.lineTo(x, ty - th); q.lineTo(x + tw, ty); q.closePath(); q.fill();
      q.fillStyle = 'rgba(255,255,255,0.96)';
      q.beginPath(); q.moveTo(x - tw * 0.5, ty - th * 0.52); q.lineTo(x, ty - th); q.lineTo(x + tw * 0.5, ty - th * 0.52); q.closePath(); q.fill();
      for (let j = -2; j <= 2; j++) { q.beginPath(); q.arc(x + j * tw * 0.2, ty - th * 0.52 + Math.abs(j) * 1.5, tw * 0.12, 0, TAU); q.fill(); }
      q.beginPath(); q.ellipse(x, ty - 2, tw * 0.95, h * 0.025, 0, 0, TAU); q.fill();
    }
  }
  function cabin(q, x, y, s) {
    const glow = q.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.3, s * 1.4);
    glow.addColorStop(0, 'rgba(255,200,110,0.28)'); glow.addColorStop(1, 'rgba(255,200,110,0)');
    q.fillStyle = glow; q.fillRect(x - s * 1.4, y - s * 1.7, s * 2.8, s * 2.8);
    q.fillStyle = 'rgba(160,96,62,0.95)'; q.fillRect(x - s * 0.5, y - s * 0.55, s, s * 0.55);
    q.fillStyle = 'rgba(120,70,45,0.95)'; q.fillRect(x + s * 0.18, y - s * 1.02, s * 0.14, s * 0.3);
    q.fillStyle = '#ffffff'; q.beginPath(); q.moveTo(x - s * 0.66, y - s * 0.5); q.lineTo(x, y - s * 0.98); q.lineTo(x + s * 0.66, y - s * 0.5); q.quadraticCurveTo(x, y - s * 0.42, x - s * 0.66, y - s * 0.5); q.fill();
    q.fillStyle = '#ffd27a'; q.fillRect(x - s * 0.34, y - s * 0.38, s * 0.22, s * 0.18); q.fillRect(x + s * 0.12, y - s * 0.38, s * 0.22, s * 0.18);
    q.fillStyle = 'rgba(80,46,30,0.9)'; q.fillRect(x - s * 0.08, y - s * 0.3, s * 0.16, s * 0.3);
    q.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 3; i++) { q.beginPath(); q.arc(x + s * (0.28 + i * 0.12), y - s * (1.12 + i * 0.16), s * (0.07 + i * 0.03), 0, TAU); q.fill(); }
  }
  LOOKS.snowday = {
    S: {
      track: { base: '#a8723f', top: '#d9a56a', bottom: '#6e4522', grain: 'rgba(0,0,0,0)', shadow: 'rgba(40,60,100,0.28)' },
      wall: { base: '#cfe9f7', top: '#ffffff', bottom: '#9cc6df' },
      metal: { light: '#ffffff', base: '#e65b5b', dark: '#283a58', accent: '#3aa36b' },
      rope: '#7a4a28', vignette: 'rgba(70,100,150,0.22)', marbleShadow: 'rgba(40,60,100,0.30)',
      pit: 'rgba(40,60,100,0.30)', pitDeep: 'rgba(30,45,80,0.55)',
    },
    depth: [[0, '#a9d8f0'], [0.35, '#c6e4f4'], [0.7, '#e6e2f2'], [1, '#f8e2d6']],
    gold: 0.25, outline: W_OUT, eyes: true,
    far(g, v, t) {
      softCells(g, v, 'sdfar', 512, 140, 3, (q, cx, cy, cell) => {
        if (hash(cx + 3, cy + 5) < 0.55) cloud(q, (cx + 0.15 + 0.7 * hash(cx, cy + 1)) * cell, (cy + 0.2 + 0.6 * hash(cy, cx + 1)) * cell, 60 + 50 * hash(cx + 9, cy), 0.55);
      });
      snowFall(g, v, t, false);                                          // Teil 2: fallender Schnee (aus der Zeit)
    },
    mid(g, v, t) {
      const k0 = Math.floor((v.y0 - 760) / 1300), k1 = Math.ceil((v.y1 + 120) / 1300), x0 = v.x0 - 20, x1 = v.x1 + 20;
      for (let k = k0; k <= k1; k++) {
        const top = k * 1300 - 90, gr = g.createLinearGradient(0, top, 0, top + 760);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.3, 'rgba(240,248,255,0.7)'); gr.addColorStop(1, 'rgba(230,242,252,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, ridgeY(x0, k));
        for (let x = x0; x <= x1; x += 16) g.lineTo(x, ridgeY(x, k));
        g.lineTo(x1, ridgeY(x1, k)); g.lineTo(x1, top + 760); g.lineTo(x0, top + 760); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(140,180,215,0.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, ridgeY(x0, k));
        for (let x = x0; x <= x1; x += 16) g.lineTo(x, ridgeY(x, k));
        g.stroke();
      }
      softCells(g, v, 'sdtrees', 512, 250, 1.2, (q, cx, cy, cell) => {
        const y0 = cy * cell, x0c = cx * cell;
        for (let k = Math.ceil(y0 / 1300); k * 1300 < y0 + cell; k++) {
          const n = 2 + Math.floor(3 * hash(cx * 5 + k, 17));
          const hut = hash(cx * 7 + k * 3, 23) < 0.3 ? Math.floor(n * hash(k, cx + 2)) : -1;
          for (let i = 0; i < n; i++) {
            const x = x0c + cell * (i + 0.2 + 0.6 * hash(cx * 11 + i, k * 13 + 1)) / n;
            if (i === hut) cabin(q, x, ridgeY(x, k) + 8, 70 + 20 * hash(i, k));
            else snowFir(q, x, ridgeY(x, k) + 10, 110 + 120 * hash(cx + i * 3, k + 7));
          }
        }
      });
      snowFall(g, v, t, true);
    },
    track(g, pts, T, kind) {
      const o = offY(pts), vert = trackDir(pts);
      if (kind === 'wall') {
        themeBase(g, pts, T, W_OUT, '#cfe9f7');
        stroke(g, pts, T * 0.2, '#9cc6df', ...o(T * 0.28), 'butt');
        stroke(g, pts, T * 0.22, 'rgba(255,255,255,0.9)', ...o(-T * 0.22), 'butt');
        return;
      }
      const bumps = vert ? [] : alongPts(pts, 30, 9).filter((p) => hash(Math.round(p[0] * 3), Math.round(p[1] * 5)) < 0.6);
      g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = T * 0.7; g.shadowOffsetX = T * 0.25; g.shadowOffsetY = T * 0.45;
      stroke(g, pts, T + 5, W_OUT);
      for (const [x, y, nx, ny] of bumps) { g.fillStyle = W_OUT; g.beginPath(); g.arc(x + nx * T * 0.36, y + ny * T * 0.36, T * 0.34 + 2.5, 0, TAU); g.fill(); }
      g.restore();
      stroke(g, pts, T, '#a8723f');
      stroke(g, pts, T * 0.25, '#6e4522', ...o(T * 0.3), 'butt');
      if (vert) { stroke(g, pts, T * 0.2, 'rgba(255,255,255,0.8)', ...o(-T * 0.22), 'butt'); return; }
      for (const [x, y, nx, ny, ux, uy] of alongPts(pts, 23, 5)) {
        const h = hash(Math.round(x * 3), Math.round(y * 7)); if (h > 0.4) continue;
        const bx = x - nx * T * 0.48, by = y - ny * T * 0.48, L = 7 + 26 * h;
        g.beginPath(); g.moveTo(bx - ux * 4, by - uy * 4); g.lineTo(bx + ux * 4, by + uy * 4); g.lineTo(bx - nx * L, by - ny * L); g.closePath();
        g.fillStyle = '#eaf7ff'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = W_OUT; g.stroke();
      }
      stroke(g, pts, T * 0.52, '#ffffff', ...o(-T * 0.24));
      for (const [x, y, nx, ny] of bumps) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + nx * T * 0.36, y + ny * T * 0.36, T * 0.34, 0, TAU); g.fill(); }
      stroke(g, pts, T * 0.1, 'rgba(160,200,232,0.95)', ...o(T * 0.02), 'butt');
    },
    peg(g, p) {
      discOutline(g, p, W_OUT);
      if (p.kind === 'bumper') { peppermint(g, p.x, p.y, p.rad, '#e04848'); return; }
      const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.4, p.rad * 0.1, p.x, p.y, p.rad);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#eef6fc'); gr.addColorStop(1, '#b4cfe6');
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
    },
  };

  // ---- B · Lebkuchen-Bäckerei: warme Küche mit Tupfen, schwebende Plätzchen; Bahnen aus Lebkuchen mit Zuckerguss und
  // Streuseln, Wände als Zuckerstangen, Stifte als Gummibonbons, Bumper als Pfefferminz
  const GB_OUT = '#4a2a18', SPRINKLES = ['#e8455a', '#3fbf6a', '#ffc93c', '#5aa0f0', '#ff7ac0', '#ffffff'], GUM = ['#e8455a', '#3fbf6a', '#ffc93c', '#ff7ac0', '#8a6cf0', '#ff9a3c'];
  function gingerMan(q, x, y, s, rot) {
    q.save(); q.translate(x, y); q.rotate(rot);
    q.fillStyle = 'rgba(196,128,70,0.48)'; q.strokeStyle = 'rgba(196,128,70,0.48)'; q.lineCap = 'round';
    q.beginPath(); q.arc(0, -s * 0.62, s * 0.3, 0, TAU); q.fill();
    q.lineWidth = s * 0.34;
    for (const [ax, ay, bx, by] of [[0, -0.3, 0, 0.25], [-0.05, -0.2, -0.55, 0.0], [0.05, -0.2, 0.55, 0.0], [-0.08, 0.2, -0.32, 0.75], [0.08, 0.2, 0.32, 0.75]]) {
      q.beginPath(); q.moveTo(ax * s, ay * s); q.lineTo(bx * s, by * s); q.stroke();
    }
    q.strokeStyle = 'rgba(255,250,240,0.85)'; q.lineWidth = s * 0.05;
    for (const [bx, by] of [[-0.42, -0.04], [0.42, -0.04], [-0.27, 0.62], [0.27, 0.62]]) { q.beginPath(); q.arc(bx * s, by * s, s * 0.09, 0, TAU); q.stroke(); }
    q.fillStyle = 'rgba(255,250,240,0.9)'; for (const by of [-0.1, 0.1]) { q.beginPath(); q.arc(0, by * s, s * 0.05, 0, TAU); q.fill(); }
    q.fillStyle = 'rgba(80,40,20,0.7)'; for (const ex of [-0.1, 0.1]) { q.beginPath(); q.arc(ex * s, -s * 0.66, s * 0.04, 0, TAU); q.fill(); }
    q.strokeStyle = 'rgba(80,40,20,0.6)'; q.lineWidth = s * 0.03; q.beginPath(); q.arc(0, -s * 0.6, s * 0.12, 0.3, Math.PI - 0.3); q.stroke();
    q.restore();
  }
  LOOKS.bakery = {
    S: {
      track: { base: '#b9773d', top: '#e2a76a', bottom: '#7d4a22', grain: 'rgba(0,0,0,0)', shadow: 'rgba(90,50,20,0.28)' },
      wall: { base: '#ffffff', top: '#ffffff', bottom: '#f0d6d6' },
      metal: { light: '#ffffff', base: '#f28fb0', dark: '#4a2a18', accent: '#e2475a' },
      rope: '#8a5a34', vignette: 'rgba(120,70,30,0.22)', marbleShadow: 'rgba(90,50,20,0.3)',
      pit: 'rgba(90,50,20,0.3)', pitDeep: 'rgba(70,35,15,0.55)',
    },
    depth: [[0, '#fbe6cc'], [0.4, '#f5d8b8'], [0.8, '#efcba6'], [1, '#e9c09a']],
    gold: 0.25, outline: GB_OUT, eyes: true,
    far(g, v) {
      const s = 74, r0 = Math.floor(v.y0 / s) - 1, r1 = Math.ceil(v.y1 / s) + 1, c0 = Math.floor(v.x0 / s) - 1, c1 = Math.ceil(v.x1 / s) + 1;
      g.fillStyle = 'rgba(214,160,110,0.22)';
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { g.beginPath(); g.arc(c * s + (r % 2 ? s / 2 : 0), r * s, 6, 0, TAU); g.fill(); }
      glowSpots(g, v, 760, 300, 560, '255,240,215', 0.18, 0.32);
    },
    mid(g, v, t) {
      softCells(g, v, 'gbmid', 512, 150, 1.4, (q, cx, cy, cell) => {
        const h = (a, b) => hash(cx * 71 + a, cy * 37 + b), n = 1 + Math.floor(1.8 * h(1, 1));
        for (let i = 0; i < n; i++) {
          const x = (cx + 0.15 + 0.7 * h(i + 2, 3)) * cell, y = (cy + 0.15 + 0.7 * h(5, i + 4)) * cell, s = 38 + 24 * h(i, 9), kind = h(i + 7, 11), rot = (h(i, 13) - 0.5) * 0.8;
          if (kind < 0.4) gingerMan(q, x, y, s * 1.3, rot);
          else {
            if (kind < 0.7) starPath(q, x, y, s, s * 0.5, 5, rot - Math.PI / 2); else heartPath(q, x, y, s * 0.9);
            q.fillStyle = 'rgba(196,128,70,0.45)'; q.fill();
            q.lineWidth = 4; q.strokeStyle = 'rgba(255,250,240,0.6)'; q.setLineDash([7, 5]); q.stroke(); q.setLineDash([]);
          }
        }
      });
      sprinkleFall(g, v, t);                                             // Teil 2: rieselnde Streusel
    },
    track(g, pts, T, kind) {
      const o = offY(pts), vert = trackDir(pts);
      if (kind === 'wall') {
        themeBase(g, pts, T, GB_OUT, '#fff6ee');
        g.save(); g.setLineDash([T * 0.6, T * 1.4]); stroke(g, pts, T, '#f2a3ae', 0, 0, 'butt'); g.restore();
        stroke(g, pts, T * 0.18, 'rgba(255,255,255,0.75)', ...o(-T * 0.24), 'butt');
        return;
      }
      themeBase(g, pts, T, GB_OUT, '#b9773d');
      stroke(g, pts, T * 0.25, '#7d4a22', ...o(T * 0.3), 'butt');
      for (const [x, y, nx, ny] of alongPts(pts, 12, 4)) {
        const h = hash(Math.round(x * 5), Math.round(y * 3)); if (h > 0.5) continue;
        g.save(); g.translate(x - nx * T * 0.1, y - ny * T * 0.1); g.rotate(h * 40);
        g.fillStyle = SPRINKLES[Math.floor(h * 2 * SPRINKLES.length) % SPRINKLES.length]; g.fillRect(-3.2, -1.2, 6.4, 2.4); g.restore();
      }
      if (vert) { stroke(g, pts, T * 0.22, '#fffaf2', ...o(-T * 0.2)); return; }
      stroke(g, pts, T * 0.3, '#fffaf2', ...o(-T * 0.3));
      for (const [x, y, nx, ny] of alongPts(pts, 16, 6)) {
        const h = hash(Math.round(x * 7), Math.round(y * 5)); if (h > 0.55) continue;
        const L = 4 + 8 * h, ex = x + nx * (T * 0.16 - L * 0.5), ey = y + ny * (T * 0.16 - L * 0.5);
        g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(ex, ey, 2.6, L * 0.55, Math.atan2(-nx, ny), 0, TAU); g.fill();
      }
    },
    peg(g, p) {
      discOutline(g, p, GB_OUT);
      if (p.kind === 'bumper') { peppermint(g, p.x, p.y, p.rad, '#e2475a'); return; }
      const col = GUM[Math.floor(hash(Math.round(p.x), Math.round(p.y) + 5) * GUM.length)];
      const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.4, p.rad * 0.1, p.x, p.y, p.rad);
      gr.addColorStop(0, mixA(col, '#ffffff', 0.55)); gr.addColorStop(0.6, col); gr.addColorStop(1, mixA(col, '#000000', 0.25));
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 5; i++) { const a = hash(i, Math.round(p.x)) * TAU, rr = p.rad * 0.6 * hash(Math.round(p.y), i); g.beginPath(); g.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, 1.2, 0, TAU); g.fill(); }
    },
  };

  // ---- C · Unterwasser-Riff: türkises Wasser mit Lichtstrahlen und Blasen, Seegras, Fische und Quallen; Bahnen aus
  // Koralle mit Tupfen, Wände aus Fels, Stifte als Perlen, Bumper als Seesterne, Teile in Schatzgold
  const REEF_OUT = '#15324d', FISH = ['#ffb347', '#ff6f91', '#ffe066', '#7ee0c3', '#c89bff'];
  function fishShape(q, x, y, s, dir, col) {
    q.fillStyle = col; q.beginPath(); q.ellipse(x, y, s, s * 0.55, 0, 0, TAU); q.fill();
    q.beginPath(); q.moveTo(x - dir * s * 0.8, y); q.lineTo(x - dir * s * 1.55, y - s * 0.5); q.lineTo(x - dir * s * 1.55, y + s * 0.5); q.closePath(); q.fill();
    q.fillStyle = 'rgba(20,40,60,0.7)'; q.beginPath(); q.arc(x + dir * s * 0.5, y - s * 0.1, s * 0.11, 0, TAU); q.fill();
  }
  function jelly(q, x, y, s, col) {
    q.fillStyle = col; q.beginPath(); q.arc(x, y, s, Math.PI, 0); q.quadraticCurveTo(x, y + s * 0.35, x - s, y); q.fill();
    q.strokeStyle = col; q.lineWidth = s * 0.08; q.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const tx = x - s * 0.7 + i * s * 0.35; q.beginPath(); q.moveTo(tx, y + s * 0.1);
      q.bezierCurveTo(tx + s * 0.2, y + s * 0.6, tx - s * 0.2, y + s * 1.0, tx + s * 0.1, y + s * 1.5); q.stroke();
    }
  }
  LOOKS.reef = {
    S: {
      track: { base: '#ff8f7a', top: '#ffd0c4', bottom: '#d9604f', grain: 'rgba(0,0,0,0)', shadow: 'rgba(10,40,70,0.3)' },
      wall: { base: '#8ea0b8', top: '#c5d2e2', bottom: '#5e6f88' },
      metal: { light: '#fff6d6', base: '#ffd166', dark: '#15324d', accent: '#ff6b6b' },
      rope: '#3d5a6e', vignette: 'rgba(10,40,80,0.30)', marbleShadow: 'rgba(10,40,70,0.32)',
      pit: 'rgba(10,40,70,0.32)', pitDeep: 'rgba(5,25,50,0.6)',
    },
    depth: [[0, '#72d8e8'], [0.35, '#44b6d8'], [0.7, '#2b8cc0'], [1, '#1e68a3']],
    gold: 0.25, outline: REEF_OUT, eyes: true,
    far(g, v, t) {
      skewRays(g, v, '255,255,255', 0.06, 0.13);
      // Teil 2: aufsteigende Blasen (aus der Zeit)
      drift(g, v, t, 53, 200, 2, 0.75, 0, -34, 9, 16, (x, y, h) => putSprite(g, bubble(4 + Math.round(9 * h)), x, y, 0.55));
    },
    mid(g, v, t) {
      const cw = 280, c0 = Math.floor(v.x0 / cw) - 1, c1 = Math.ceil(v.x1 / cw) + 1;
      for (let c = c0; c <= c1; c++) {
        if (hash(c * 5 + 2, 41) < 0.4) continue;
        const bx = c * cw + cw * hash(c, 43), ph = hash(c, 47) * 6, col = hash(c, 49) < 0.5 ? 'rgba(46,160,120,0.38)' : 'rgba(70,175,110,0.32)';
        // Teil 2: Seegras wiegt sich langsam (aus der Zeit)
        const kx = (y) => bx + 20 * Math.sin(y * 0.008 + ph) + 8 * Math.sin(t * 0.7 + ph + y * 0.003);
        g.strokeStyle = col; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath();
        for (let y = v.y0 - 40; y <= v.y1 + 40; y += 24) { const x = kx(y); if (y === v.y0 - 40) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
        g.fillStyle = col;
        for (let y = Math.floor(v.y0 / 80) * 80; y <= v.y1 + 80; y += 80) {
          const x = kx(y), sd = Math.round(y / 80) % 2 ? 1 : -1;
          leafShape(g, x, y, 46 + 20 * hash(c, Math.round(y / 80)), 9, (sd > 0 ? -0.5 : Math.PI + 0.5) + 0.12 * Math.sin(t * 0.9 + ph + y));
        }
      }
      // Teil 2: Quallen schweben, Fischschwärme ziehen nach links und rechts (aus der Zeit)
      drift(g, v, t, 67, 700, 1, 0.3, 0, -8, 0, 140, (x, y, h, ph) => putSprite(g, jellySpr(34 + 8 * Math.floor(3 * h)), x, y + 16 * Math.sin(t * 0.8 + ph), 0.42));
      fishSchools(g, v, t);
    },
    track(g, pts, T, kind) {
      const o = offY(pts);
      if (kind === 'wall') {
        themeBase(g, pts, T, REEF_OUT, '#8ea0b8');
        stroke(g, pts, T * 0.22, '#5e6f88', ...o(T * 0.28), 'butt');
        stroke(g, pts, T * 0.18, 'rgba(220,232,245,0.8)', ...o(-T * 0.24), 'butt');
        return;
      }
      themeBase(g, pts, T, REEF_OUT, '#ff8f7a');
      stroke(g, pts, T * 0.26, '#d9604f', ...o(T * 0.3), 'butt');
      stroke(g, pts, T * 0.18, '#ffd0c4', ...o(-T * 0.26), 'butt');
      for (const [x, y, nx, ny] of alongPts(pts, 14, 5)) {
        const h = hash(Math.round(x * 3), Math.round(y * 11)); if (h > 0.55) continue;
        const d = (h - 0.27) * T * 0.9;
        g.fillStyle = h < 0.2 ? '#fff0ea' : '#ffbfae'; g.beginPath(); g.arc(x + nx * d, y + ny * d, 1.8 + 2.2 * h, 0, TAU); g.fill();
      }
    },
    peg(g, p) {
      if (p.kind === 'bumper') {
        g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
        starPath(g, p.x, p.y, p.rad * 1.12 + 2.5, p.rad * 0.55 + 2.5, 5, -Math.PI / 2 + hash(Math.round(p.x), 3)); g.fillStyle = REEF_OUT; g.fill(); g.restore();
        starPath(g, p.x, p.y, p.rad * 1.12, p.rad * 0.55, 5, -Math.PI / 2 + hash(Math.round(p.x), 3)); g.fillStyle = '#ff9f43'; g.fill();
        g.fillStyle = 'rgba(255,230,180,0.9)'; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.beginPath(); g.arc(p.x + Math.cos(a) * p.rad * 0.3, p.y + Math.sin(a) * p.rad * 0.3, 1.8, 0, TAU); g.fill(); }
        return;
      }
      discOutline(g, p, REEF_OUT);
      const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.4, p.rad * 0.05, p.x, p.y, p.rad);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#f3eefb'); gr.addColorStop(0.85, '#d6cdee'); gr.addColorStop(1, '#f7d6e6');
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
    },
  };

  // ---- D · Märchenwald: sonniger Wald mit Lichtstrahlen, Stämmen, Efeu, Schmetterlingen und Lichtpunkten; Bahnen als
  // Äste mit Moos und Blättchen, Wände als Birkenstämme, Stifte als Fliegenpilze, Teile in Honiggold
  const F_OUT = '#2e2416';
  const trunkAt = (c) => ({ on: hash(c * 7 + 3, 61) < 0.55, x: c * 380 + 380 * (0.2 + 0.6 * hash(c, 63)), w: 70 + 60 * hash(c, 65) });
  function butterfly(q, x, y, s, col, rot) {
    q.save(); q.translate(x, y); q.rotate(rot); q.fillStyle = col;
    for (const sd of [-1, 1]) {
      q.beginPath(); q.ellipse(sd * s * 0.55, -s * 0.25, s * 0.6, s * 0.45, sd * 0.5, 0, TAU); q.fill();
      q.beginPath(); q.ellipse(sd * s * 0.4, s * 0.35, s * 0.38, s * 0.3, -sd * 0.4, 0, TAU); q.fill();
    }
    q.fillStyle = 'rgba(60,40,30,0.7)'; q.fillRect(-s * 0.07, -s * 0.5, s * 0.14, s * 1.0);
    q.restore();
  }
  function toadstool(g, p, big) {
    discOutline(g, p, F_OUT);
    const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.4, p.rad * 0.1, p.x, p.y, p.rad);
    gr.addColorStop(0, '#ff8a73'); gr.addColorStop(0.6, '#e2483b'); gr.addColorStop(1, '#a8281f');
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
    g.fillStyle = '#fff8ec';
    const n = big ? 6 : 3;
    for (let i = 0; i < n; i++) { const a = i * TAU / n + hash(Math.round(p.x), Math.round(p.y)) * 3, rr = p.rad * (big ? 0.6 : 0.45); g.beginPath(); g.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, p.rad * (big ? 0.14 : 0.2), 0, TAU); g.fill(); }
    if (big) { g.beginPath(); g.arc(p.x, p.y, p.rad * 0.2, 0, TAU); g.fill(); }
  }
  LOOKS.forest = {
    S: {
      track: { base: '#8f5e36', top: '#c48f5e', bottom: '#5e3b1f', grain: 'rgba(0,0,0,0)', shadow: 'rgba(30,50,20,0.3)' },
      wall: { base: '#efeadf', top: '#ffffff', bottom: '#c9c2b2' },
      metal: { light: '#fff1c2', base: '#e3b23c', dark: '#2e2416', accent: '#d9483b' },
      rope: '#6b4a2b', vignette: 'rgba(30,60,30,0.25)', marbleShadow: 'rgba(30,50,20,0.3)',
      pit: 'rgba(30,50,20,0.3)', pitDeep: 'rgba(20,35,15,0.55)',
    },
    depth: [[0, '#d6ebbd'], [0.35, '#b6dba0'], [0.7, '#8fc58f'], [1, '#68a681']],
    gold: 0.25, outline: F_OUT, eyes: true,
    far(g, v, t) {
      skewRays(g, v, '255,246,190', 0.10, 0.2, 380);
      // Teil 2: Lichtpunkte steigen langsam und atmen (aus der Zeit)
      drift(g, v, t, 71, 230, 2, 0.8, 0, -9, 22, 30, (x, y, h, ph) => putSprite(g, mote(8 + 3 * Math.floor(5 * h)), x, y, 0.3 + 0.2 * Math.sin(t * 0.9 + ph)));
    },
    mid(g, v, t) {
      const c0 = Math.floor(v.x0 / 380) - 1, c1 = Math.ceil(v.x1 / 380) + 1;
      for (let c = c0; c <= c1; c++) {
        const t = trunkAt(c); if (!t.on) continue;
        g.fillStyle = 'rgba(122,98,66,0.34)'; g.fillRect(t.x - t.w / 2, v.y0, t.w, v.y1 - v.y0);
        g.fillStyle = 'rgba(90,70,45,0.18)'; g.fillRect(t.x + t.w * 0.15, v.y0, t.w * 0.2, v.y1 - v.y0);
        g.fillStyle = 'rgba(255,240,200,0.10)'; g.fillRect(t.x - t.w * 0.4, v.y0, t.w * 0.14, v.y1 - v.y0);
      }
      softCells(g, v, 'formid', 512, 170, 1.4, (q, cx, cy, cell) => {
        const y0 = cy * cell, h = (a, b) => hash(cx * 43 + a, cy * 67 + b);
        for (let c = Math.floor((cx * cell - 100) / 380); c <= Math.floor((cx * cell + cell + 100) / 380); c++) {
          const t = trunkAt(c); if (!t.on || t.x < cx * cell || t.x >= cx * cell + cell) continue;
          for (let k = 0; k < 2; k++) {
            const yy = y0 + cell * (0.2 + 0.6 * hash(c * 5 + k, cy)), sd = hash(c, cy * 3 + k) < 0.5 ? -1 : 1;
            if (hash(c + k, cy * 7) < 0.5) {
              q.fillStyle = 'rgba(214,150,80,0.6)';
              for (let j = 0; j < 3; j++) { q.beginPath(); q.ellipse(t.x + sd * t.w * 0.5, yy + j * 16, 26 - j * 5, 9, 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0 ? Math.PI / 2 : Math.PI * 1.5); q.fill(); }
            } else {
              q.fillStyle = 'rgba(70,140,60,0.55)';
              for (let j = 0; j < 7; j++) heartLeaf(q, t.x + (hash(j, c) - 0.5) * t.w, yy + j * 22, 34, sd * 0.9 + (hash(c, j) - 0.5));
            }
          }
        }
        if (h(13, 14) < 0.45) {
          const bx = (cx + 0.1 + 0.8 * h(15, 16)) * cell, by = (cy + 0.1 + 0.8 * h(17, 18)) * cell;
          for (let j = 0; j < 9; j++) { q.fillStyle = j % 2 ? 'rgba(90,160,70,0.42)' : 'rgba(60,130,60,0.42)'; leafShape(q, bx, by, 60 + 30 * hash(j, cx), 14, j * TAU / 9 + h(19, 20)); }
        }
      });
      // Teil 2: fallende Blätter und flatternde Schmetterlinge (aus der Zeit)
      drift(g, v, t, 79, 460, 1, 0.45, 0, 30, 36, 30, (x, y, h, ph) => putSprite(g, leafSpr(Math.floor(3 * h)), x, y, 0.55, ph + 0.8 * Math.sin(t * 1.1 + ph)));
      drift(g, v, t, 73, 620, 1, 0.4, 22, -6, 50, 40, (x, y, h, ph) => putSprite(g, bflySpr(h < 0.5 ? 1 : 0), x, y + 22 * Math.sin(t * 1.3 + ph), 0.75, 0.25 * Math.sin(t * 0.9 + ph), 0.45 + 0.55 * Math.abs(Math.sin(t * 6 + ph))));
    },
    track(g, pts, T, kind) {
      const o = offY(pts), vert = trackDir(pts);
      if (kind === 'wall') {
        themeBase(g, pts, T, F_OUT, '#efeadf');
        g.save(); g.setLineDash([3, 34, 6, 46]); stroke(g, pts, T * 0.45, 'rgba(70,64,56,0.55)', ...o(T * 0.1), 'butt'); g.restore();
        stroke(g, pts, T * 0.16, 'rgba(255,255,255,0.8)', ...o(-T * 0.26), 'butt');
        return;
      }
      const tufts = vert ? [] : alongPts(pts, 26, 7).filter((p) => hash(Math.round(p[0] * 5), Math.round(p[1] * 3)) < 0.5);
      g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = T * 0.7; g.shadowOffsetX = T * 0.25; g.shadowOffsetY = T * 0.45;
      stroke(g, pts, T + 5, F_OUT);
      for (const [x, y, nx, ny] of tufts) { g.fillStyle = F_OUT; g.beginPath(); g.arc(x + nx * T * 0.36, y + ny * T * 0.36, T * 0.26 + 2.5, 0, TAU); g.fill(); }
      g.restore();
      stroke(g, pts, T, '#8f5e36');
      stroke(g, pts, T * 0.26, '#5e3b1f', ...o(T * 0.3), 'butt');
      g.save(); g.setLineDash([14, 9, 5, 12]); stroke(g, pts, 1.6, 'rgba(60,36,18,0.7)', ...o(T * 0.08), 'butt'); g.restore();
      if (vert) { stroke(g, pts, T * 0.2, '#6fb446', ...o(-T * 0.24), 'butt'); return; }
      for (const [x, y, nx, ny, ux, uy] of alongPts(pts, 44, 18)) {
        const h = hash(Math.round(x * 3), Math.round(y * 9)); if (h > 0.4) continue;
        const bx = x - nx * T * 0.45, by = y - ny * T * 0.45, a = Math.atan2(-ny, -nx) + (h < 0.2 ? -0.7 : 0.7);
        g.fillStyle = F_OUT; leafShape(g, bx, by, 18 + 8 * h + 2, 5.5, a);
        g.fillStyle = '#5aa83a'; leafShape(g, bx, by, 16 + 8 * h, 4.2, a);
      }
      stroke(g, pts, T * 0.3, '#6fb446', ...o(-T * 0.3));
      for (const [x, y, nx, ny] of tufts) { g.fillStyle = '#6fb446'; g.beginPath(); g.arc(x + nx * T * 0.36, y + ny * T * 0.36, T * 0.26, 0, TAU); g.fill(); }
      stroke(g, pts, T * 0.08, '#a8db6e', ...o(-T * 0.4), 'butt');
    },
    peg(g, p) { toadstool(g, p, p.kind === 'bumper'); },
  };
  LOOKS.snowdayHoch = LOOKS.snowday; LOOKS.bakeryHoch = LOOKS.bakery; LOOKS.reefHoch = LOOKS.reef; LOOKS.forestHoch = LOOKS.forest;

  // ---- Themenwelten, Teil 2 (06.12.2026, Wunsch des Nutzers): OUT-Kiste, Gefängnis, Trampolin und Lampen je Welt,
  // dazu sanfte Bewegung im Hintergrund (Schnee, Streusel, Blasen, Fische, Quallen, Lichtpunkte, Blätter,
  // Schmetterlinge). Bewegung nur aus der Zeit t und der Lage (Hash), nie aus der Bildzahl (Seek-Regel): Ein
  // treibendes Feld ist ein festes Muster, das sich als Ganzes mit der Zeit verschiebt.

  /** Weiches Einzelbild (Flocke, Fisch, Blatt …), einmal gezeichnet und weichgezeichnet, danach nur kopiert. Der Inhalt
   *  hängt nur am Schlüssel. Ursprung beim Zeichnen ist die Bildmitte. */
  const SPR = new Map();
  function sprite(key, w, h, blur, draw) {
    let c = SPR.get(key);
    if (c) return c;
    const pad = Math.ceil(blur * 3) + 2, cw = Math.ceil(w) + 2 * pad, ch = Math.ceil(h) + 2 * pad;
    const raw = document.createElement('canvas'); raw.width = cw; raw.height = ch;
    const q = raw.getContext('2d'); q.translate(cw / 2, ch / 2); draw(q);
    if (blur) {
      c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const cq = c.getContext('2d'); cq.filter = `blur(${blur}px)`; cq.drawImage(raw, 0, 0); raw.width = raw.height = 1;
    } else c = raw;
    SPR.set(key, c);
    return c;
  }
  function putSprite(g, c, x, y, a, rot = 0, sx = 1) {
    g.save(); g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1) g.scale(sx, 1);
    g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
  }
  /** Treibendes Feld: Zellen der Größe cell mit je n Teilchen (Anteil share); das ganze Muster wandert um (vx, vy)·t,
   *  jedes Teilchen pendelt zusätzlich seitlich um sway. draw(x, y, h, ph): h fester Zufall, ph Phase des Teilchens. */
  function drift(g, v, t, key, cell, n, share, vx, vy, sway, pad, draw) {
    const ox = vx * t, oy = vy * t;
    const c0 = Math.floor((v.x0 - pad - sway - ox) / cell), c1 = Math.floor((v.x1 + pad + sway - ox) / cell);
    const r0 = Math.floor((v.y0 - pad - oy) / cell), r1 = Math.floor((v.y1 + pad - oy) / cell);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) for (let i = 0; i < n; i++) {
      if (hash(cx * 19 + i * 7 + key, cy * 23 + 1) >= share) continue;
      const h = hash(cx * 31 + i * 11 + key, cy * 17 + 3), ph = TAU * hash(cy * 13 + i * 5 + key, cx * 29 + 11);
      const x = (cx + hash(cx * 7 + i + key, cy * 3 + 5)) * cell + ox + sway * Math.sin(t * (0.5 + 0.4 * h) + ph);
      const y = (cy + hash(cy * 11 + i + key, cx * 5 + 7)) * cell + oy;
      if (x < v.x0 - pad || x > v.x1 + pad || y < v.y0 - pad || y > v.y1 + pad) continue;
      draw(x, y, h, ph);
    }
  }
  const flake = (r) => sprite('flake' + r, 2 * r, 2 * r, r * 0.35, (q) => { q.fillStyle = '#ffffff'; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fill(); });
  /** Fallender Schnee: hinten klein und langsam (Ebene 1), vorn größer und weich (Ebene 2). */
  function snowFall(g, v, t, near) {
    if (near) drift(g, v, t, 41, 300, 1, 0.8, 6, 58, 26, 12, (x, y, h) => putSprite(g, flake(3 + Math.round(3 * h)), x, y, 0.8));
    else drift(g, v, t, 43, 180, 2, 0.8, 3, 26, 14, 6, (x, y, h) => {
      g.fillStyle = `rgba(255,255,255,${(0.5 + 0.35 * h).toFixed(2)})`; g.beginPath(); g.arc(x, y, 1.6 + 2.2 * h, 0, TAU); g.fill();
    });
  }
  /** Rieselnde Streusel, die sich langsam drehen. */
  function sprinkleFall(g, v, t) {
    drift(g, v, t, 47, 230, 2, 0.9, 0, 26, 12, 10, (x, y, h, ph) => {
      g.save(); g.translate(x, y); g.rotate(ph + t * (h - 0.5) * 1.6);
      g.fillStyle = alpha(SPRINKLES[Math.floor(h * 5)], 0.55); g.beginPath(); g.roundRect(-7, -2.5, 14, 5, 2.5); g.fill(); g.restore();
    });
  }
  const bubble = (r) => sprite('bub' + r, 2 * r + 4, 2 * r + 4, 0.6, (q) => {
    q.strokeStyle = 'rgba(255,255,255,0.8)'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke();
    q.fillStyle = 'rgba(255,255,255,0.9)'; q.beginPath(); q.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, TAU); q.fill();
  });
  const fishSpr = (s, dir, ci) => sprite(`fish${s}:${dir}:${ci}`, s * 3.4, s * 1.3, 1.1, (q) => fishShape(q, dir * s * 0.35, 0, s, dir, FISH[ci]));
  const jellySpr = (s) => sprite('jelly' + s, s * 2.2, s * 3.2, 1.3, (q) => jelly(q, 0, -s * 0.3, s, 'rgb(255,150,200)'));
  /** Fischschwärme: zwei Felder, eines zieht nach rechts, eines nach links; jeder Fisch schwingt leicht auf und ab. */
  function fishSchools(g, v, t) {
    for (const dir of [1, -1]) drift(g, v, t, dir > 0 ? 59 : 61, 560, 1, 0.33, dir * 34, 0, 0, 260, (x, y, h, ph) => {
      const n = 3 + Math.floor(4 * h), k = Math.round(ph * 1000), ci = Math.floor(hash(k, 5) * FISH.length);
      for (let i = 0; i < n; i++) {
        const fx = x + (hash(i, k) - 0.5) * 170, fy = y + (hash(k, i + 3) - 0.5) * 110 + 6 * Math.sin(t * 1.6 + ph + i);
        putSprite(g, fishSpr(16 + 4 * Math.floor(3 * hash(i + 9, k)), dir, ci), fx, fy, 0.62);
      }
    });
  }
  const mote = (r) => sprite('mote' + r, 2 * r, 2 * r, 0, (q) => {
    const gr = q.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, 'rgba(255,252,220,0.95)'); gr.addColorStop(0.55, 'rgba(255,252,220,0.5)'); gr.addColorStop(1, 'rgba(255,252,220,0)');
    q.fillStyle = gr; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fill();
  });
  const leafSpr = (k) => sprite('fleaf' + k, 40, 40, 0.8, (q) => { q.fillStyle = ['rgb(110,170,70)', 'rgb(214,150,70)', 'rgb(90,150,60)'][k]; leafShape(q, -16, 0, 32, 7, 0); });
  const bflySpr = (blue) => sprite('bfly' + blue, 50, 36, 0.8, (q) => butterfly(q, 0, 0, 20, blue ? 'rgb(150,170,255)' : 'rgb(255,170,60)', 0));

  // OUT-Kiste je Welt: hinten ein dunkler Innenraum in der Farbe der Welt, vorn eine eigene Kiste mit dunklem Rand.
  // Die Oberkante vorn liegt wie bei der Holzkiste so hoch, dass eine Murmel ganz dahinter ist.
  const crateGeo = (p) => { const u = p.depth / 1.2; return { u, x0: p.x0, x1: p.x1, w: p.x1 - p.x0, yt: p.y0 + 0.42 * u, yb: p.y1 + 0.14 * u }; };
  function crateBackT(g, p, c0, c1, c2, line, rim) {
    const u = p.depth / 1.2, x0 = p.x0, x1 = p.x1, w = x1 - x0, yr = p.y0 + 0.02 * u, yb = p.y1 + 0.14 * u;
    g.save(); g.translate((x0 + x1) / 2, yb + 0.08 * u); g.scale(1, 0.2);
    const sh = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.62);
    sh.addColorStop(0, S.marbleShadow); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.beginPath(); g.arc(0, 0, w * 0.62, 0, TAU); g.fill(); g.restore();
    const v = g.createLinearGradient(0, yr, 0, yb);
    v.addColorStop(0, c0); v.addColorStop(0.35, c1); v.addColorStop(1, c2);
    g.fillStyle = v; g.fillRect(x0, yr, w, yb - yr);
    g.fillStyle = line;
    for (let y = yr + 0.5 * u; y < yb - 4; y += 0.5 * u) g.fillRect(x0, y, w, 2);
    g.fillStyle = LOOK.outline; g.fillRect(x0 - 2, yr - 4, w + 4, 6);
    g.fillStyle = rim; g.fillRect(x0, yr - 3, w, 3);
  }
  function outlinedBox(g, x, y, w, h, out, fill, r) {
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 8; g.shadowOffsetY = 3;
    g.fillStyle = out; g.beginPath(); g.roundRect(x - 2.5, y - 2.5, w + 5, h + 5, r + 2.5); g.fill(); g.restore();
    g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  }
  /** Schneehaube von xa bis xb auf der Höhe y, Dicke th (dunkler Rand, weißer Schnee, bläuliche Unterkante). */
  function snowCap(g, xa, xb, y, th) {
    const n = Math.max(3, Math.round((xb - xa) / (th * 1.6)));
    for (const [pad, col] of [[2.5, W_OUT], [0, '#ffffff']]) {
      g.fillStyle = col; g.beginPath(); g.roundRect(xa - pad, y - th * 0.55 - pad, xb - xa + 2 * pad, th + 2 * pad, th * 0.5 + pad);
      for (let i = 0; i <= n; i++) {
        const x = xa + (xb - xa) * i / n, r = th * (0.42 + 0.22 * hash(Math.round(x), Math.round(y)));
        g.moveTo(x + r + pad, y - th * 0.35); g.arc(x, y - th * 0.35, r + pad, 0, TAU);
      }
      g.fill();
    }
    g.fillStyle = 'rgba(160,200,232,0.8)'; g.fillRect(xa + 3, y + th * 0.3, xb - xa - 6, 2);
  }
  /** Zuckerguss von xa bis xb auf der Höhe y mit Tropfen, Dicke th. */
  function icing(g, xa, xb, y, th, out) {
    const n = Math.max(3, Math.round((xb - xa) / (th * 1.4))), drips = [];
    for (let i = 0; i < n; i++) { const h = hash(i * 7 + Math.round(xa), Math.round(y)); if (h < 0.6) drips.push([xa + (xb - xa) * (i + 0.5) / n, th * (0.5 + 1.1 * h)]); }
    for (const [pad, col] of [[2.5, out], [0, '#fffaf2']]) {
      g.fillStyle = col; g.beginPath(); g.roundRect(xa - pad, y - th * 0.55 - pad, xb - xa + 2 * pad, th + 2 * pad, th * 0.45 + pad);
      for (const [x, L] of drips) g.roundRect(x - th * 0.28 - pad, y, th * 0.56 + 2 * pad, L + pad, th * 0.28 + pad);
      g.fill();
    }
  }
  /** Winterwunderland: Holzkiste mit Schneehaube. */
  function snowCrate(g, p, front) {
    if (!front) { crateBackT(g, p, '#5a3a20', '#3e2614', '#24160c', 'rgba(0,0,0,0.35)', '#ffffff'); return; }
    const { u, x0, x1, w, yt, yb } = crateGeo(p), pw = 0.3 * u;
    outlinedBox(g, x0, yt, w, yb - yt, W_OUT, '#a8723f', 4);
    const n = Math.max(2, Math.round((yb - yt) / (0.62 * u))), bh = (yb - yt) / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#a8723f' : '#b57d47'; g.fillRect(x0, yt + i * bh, w, bh - 2);
      g.fillStyle = 'rgba(255,230,190,0.35)'; g.fillRect(x0, yt + i * bh, w, 2);
      g.fillStyle = 'rgba(60,35,15,0.45)'; g.fillRect(x0, yt + (i + 1) * bh - 2, w, 2);
    }
    g.save(); g.beginPath(); g.rect(x0 + pw, yt, w - 2 * pw, yb - yt); g.clip();
    const sa = [x0 + pw, yb - 0.1 * u], sb = [x1 - pw, yt + 0.1 * u];
    stroke(g, [sa, sb], 0.3 * u + 5, W_OUT, 0, 0, 'butt'); stroke(g, [sa, sb], 0.3 * u, '#c48a52', 0, 0, 'butt');
    g.restore();
    for (const px of [x0, x1 - pw]) { g.fillStyle = W_OUT; g.fillRect(px - 1, yt, pw + 2, yb - yt); g.fillStyle = '#8e5c30'; g.fillRect(px + 1.5, yt + 1.5, pw - 3, yb - yt - 3); }
    snowCap(g, x0 - 4, x1 + 4, yt, 0.16 * u);
  }
  /** Lebkuchen-Bäckerei: rosa Tortenschachtel mit Streifen, Streuseln und Zuckerguss. */
  function cakeCrate(g, p, front) {
    if (!front) { crateBackT(g, p, '#7a4a2a', '#5a3220', '#3a2014', 'rgba(0,0,0,0.3)', '#fff6ee'); return; }
    const { u, x0, x1, w, yt, yb } = crateGeo(p);
    outlinedBox(g, x0, yt, w, yb - yt, GB_OUT, '#f6a8bf', 8);
    g.save(); g.beginPath(); g.roundRect(x0, yt, w, yb - yt, 8); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.3)'; for (let x = x0 + 0.25 * u; x < x1; x += 0.7 * u) g.fillRect(x, yt, 0.25 * u, yb - yt);
    for (let i = 0; i < 14; i++) {
      const h = hash(Math.round(x0) + i * 7, Math.round(yt) + i), sx = x0 + w * hash(i, Math.round(x0)), sy = yt + 0.35 * u + (yb - yt - 0.5 * u) * hash(Math.round(yt), i * 3);
      g.save(); g.translate(sx, sy); g.rotate(h * 6); g.fillStyle = SPRINKLES[i % 5]; g.fillRect(-4, -1.4, 8, 2.8); g.restore();
    }
    g.restore();
    icing(g, x0 - 3, x1 + 3, yt, 0.22 * u, GB_OUT);
  }
  /** Unterwasser-Riff: Schatztruhe mit Goldbändern, Nieten und Schlossblech. */
  function chestCrate(g, p, front) {
    if (!front) { crateBackT(g, p, '#3a2a1c', '#2a1c12', '#140e08', 'rgba(0,0,0,0.35)', '#ffd166'); return; }
    const { u, x0, x1, w, yt, yb } = crateGeo(p), bw = 0.22 * u;
    outlinedBox(g, x0, yt, w, yb - yt, REEF_OUT, '#8a5a32', 6);
    const n = Math.max(2, Math.round((yb - yt) / (0.5 * u))), bh = (yb - yt) / n;
    for (let i = 1; i < n; i++) { g.fillStyle = 'rgba(40,20,8,0.55)'; g.fillRect(x0, yt + i * bh - 1.5, w, 3); }
    g.fillStyle = 'rgba(255,220,170,0.18)'; for (let i = 0; i < n; i++) g.fillRect(x0, yt + i * bh + 2, w, 2);
    const band = (x, y, bw2, bh2) => { g.fillStyle = REEF_OUT; g.fillRect(x - 2, y - 2, bw2 + 4, bh2 + 4); g.fillStyle = '#ffd166'; g.fillRect(x, y, bw2, bh2); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x, y, bw2, 2); };
    band(x0 + 0.18 * u, yt, bw, yb - yt); band(x1 - 0.18 * u - bw, yt, bw, yb - yt); band(x0, yt, w, bw);
    g.fillStyle = '#fff6d6';
    for (const x of [x0 + 0.18 * u + bw / 2, x1 - 0.18 * u - bw / 2]) for (let y = yt + bw + 0.25 * u; y < yb - 0.1 * u; y += 0.4 * u) { g.beginPath(); g.arc(x, y, 0.045 * u, 0, TAU); g.fill(); }
    const cx = (x0 + x1) / 2, cy = (yt + bw + yb) / 2, pwh = 0.24 * u, phh = Math.min(0.28 * u, (yb - yt - bw) * 0.42);
    g.fillStyle = REEF_OUT; g.beginPath(); g.roundRect(cx - pwh - 2, cy - phh - 2, 2 * pwh + 4, 2 * phh + 4, 6); g.fill();
    g.fillStyle = '#ffd166'; g.beginPath(); g.roundRect(cx - pwh, cy - phh, 2 * pwh, 2 * phh, 5); g.fill();
    g.fillStyle = REEF_OUT; g.beginPath(); g.arc(cx, cy - 0.04 * u, 0.07 * u, 0, TAU); g.fill(); g.fillRect(cx - 0.03 * u, cy - 0.02 * u, 0.06 * u, 0.14 * u);
  }
  /** Märchenwald: geflochtener Korb mit gedrehtem Rand und Blättern. */
  function basketCrate(g, p, front) {
    if (!front) { crateBackT(g, p, '#5a4020', '#3e2a14', '#22160a', 'rgba(0,0,0,0.3)', '#c99a5a'); return; }
    const { u, x0, x1, w, yt, yb } = crateGeo(p);
    outlinedBox(g, x0, yt, w, yb - yt, F_OUT, '#c99a5a', 10);
    g.save(); g.beginPath(); g.roundRect(x0, yt, w, yb - yt, 10); g.clip();
    const rh = 0.2 * u, cw = 0.36 * u;
    for (let r = 0, y = yt + 0.16 * u; y < yb; r++, y += rh) {
      g.fillStyle = 'rgba(90,60,25,0.55)'; g.fillRect(x0, y + rh - 1.5, w, 1.5);
      for (let x = x0 + (r % 2 ? cw / 2 : 0) - cw; x < x1 + cw; x += cw) {
        g.fillStyle = 'rgba(255,235,190,0.35)'; g.beginPath(); g.ellipse(x + cw / 2, y + rh / 2, cw * 0.38, rh * 0.32, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(110,72,30,0.5)'; g.fillRect(x, y + 1, 2, rh - 2);
      }
    }
    g.restore();
    const ry = yt + 0.06 * u;
    stroke(g, [[x0 - 3, ry], [x1 + 3, ry]], 0.2 * u + 5, F_OUT);
    stroke(g, [[x0 - 3, ry], [x1 + 3, ry]], 0.2 * u, '#a8743c');
    g.save(); g.setLineDash([0.12 * u, 0.1 * u]); stroke(g, [[x0, ry - 0.03 * u], [x1, ry - 0.03 * u]], 0.07 * u, 'rgba(255,225,170,0.6)', 0, 0, 'butt'); g.restore();
    for (const [x, a] of [[x0 + 0.25 * u, -2.3], [x0 + 0.42 * u, -1.9], [x1 - 0.3 * u, -0.9]]) {
      g.fillStyle = F_OUT; leafShape(g, x, ry - 2, 0.42 * u + 2, 0.11 * u + 1.5, a);
      g.fillStyle = '#5aa83a'; leafShape(g, x, ry - 2, 0.4 * u, 0.1 * u, a);
    }
  }

  /** Gefängnis je Welt im Aufbau der Fassung B (Rahmen, drei Stäbe, Querband mit Schloss, Schild JAIL an zwei Bändern);
   *  o: back (drei Farben), wall (Muster der Rückwand), bar (ein Stab), frame (Farbe), frameDeco, hang (Bänder),
   *  hangDash, sign, signDeco, signText. */
  function themeJail(o) {
    return {
      back(g, j) {
        const top = Math.min(j.ya, j.yb), bot = Math.max(j.ja, j.jb), w = j.x1 - j.x0;
        g.save(); jailShape(g, j); g.clip();
        const v = g.createLinearGradient(0, top, 0, bot);
        v.addColorStop(0, o.back[0]); v.addColorStop(0.55, o.back[1]); v.addColorStop(1, o.back[2]);
        g.fillStyle = v; g.fillRect(j.x0, top, w, bot - top + 20);
        o.wall(g, j, top, bot);
        const s = g.createLinearGradient(0, top, 0, top + 70);
        s.addColorStop(0, 'rgba(0,0,0,0.55)'); s.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = s; g.fillRect(j.x0, top, w, 70);
        g.restore();
      },
      front(g, j, cache) {
        const top = Math.min(j.ya, j.yb) + 10, bot = Math.max(j.ja, j.jb) + 8, w = j.x1 - j.x0 + 24, h = bot - top + 78;
        const img = cache.front || (cache.front = layerImg(w, h, 2, (q) => {
          q.translate(12 - j.x0, -top);
          const L = j.x1 - j.x0, y0 = top, y1 = bot - 4, out = LOOK.outline, cx = (j.x0 + j.x1) / 2;
          for (let i = 1; i <= 3; i++) o.bar(q, j.x0 + i * L / 4, y0, y1, i);
          q.save(); q.shadowColor = S.track.shadow; q.shadowBlur = 8; q.shadowOffsetY = 3;
          q.lineWidth = 10; q.strokeStyle = out; q.beginPath(); q.roundRect(j.x0 + 3, y0, L - 6, y1 - y0, 10); q.stroke(); q.restore();
          q.lineWidth = 5; q.strokeStyle = o.frame; q.beginPath(); q.roundRect(j.x0 + 3, y0, L - 6, y1 - y0, 10); q.stroke();
          if (o.frameDeco) o.frameDeco(q, j.x0 + 3, j.x1 - 3, y0, y1);
          const by = y0 + (y1 - y0) * 0.42;
          stroke(q, [[j.x0 + 5, by], [j.x1 - 5, by]], 10, out); stroke(q, [[j.x0 + 5, by], [j.x1 - 5, by]], 5, o.frame);
          q.lineWidth = 6.5; q.strokeStyle = out; q.beginPath(); q.arc(cx, by + 8, 8, Math.PI, 0); q.stroke();
          q.lineWidth = 3.5; q.strokeStyle = '#d6dce2'; q.beginPath(); q.arc(cx, by + 8, 8, Math.PI, 0); q.stroke();
          q.fillStyle = out; q.beginPath(); q.roundRect(cx - 14.5, by + 5.5, 29, 25, 6); q.fill();
          q.fillStyle = '#ffd166'; q.beginPath(); q.roundRect(cx - 12, by + 8, 24, 20, 4); q.fill();
          q.fillStyle = out; q.beginPath(); q.arc(cx, by + 16, 3, 0, TAU); q.fill(); q.fillRect(cx - 1.2, by + 16, 2.4, 7);
          const sy = y1 + 34, sw = Math.min(L - 14, 104), sh = 36;
          q.strokeStyle = o.hang; q.lineWidth = 2.6; q.setLineDash(o.hangDash || []); q.beginPath();
          q.moveTo(cx - sw / 2 + 10, y1 + 4); q.lineTo(cx - sw / 2 + 10, sy - sh / 2 + 2); q.moveTo(cx + sw / 2 - 10, y1 + 4); q.lineTo(cx + sw / 2 - 10, sy - sh / 2 + 2); q.stroke(); q.setLineDash([]);
          q.save(); q.translate(cx, sy); q.rotate(-0.04);
          q.save(); q.shadowColor = S.track.shadow; q.shadowBlur = 8; q.shadowOffsetY = 3;
          q.fillStyle = out; q.beginPath(); q.roundRect(-sw / 2 - 2.5, -sh / 2 - 2.5, sw + 5, sh + 5, 9); q.fill(); q.restore();
          q.fillStyle = o.sign; q.beginPath(); q.roundRect(-sw / 2, -sh / 2, sw, sh, 7); q.fill();
          if (o.signDeco) o.signDeco(q, sw, sh);
          q.fillStyle = o.signText; q.font = `900 24px ${S.font}`; q.textAlign = 'center'; q.textBaseline = 'middle';
          if ('letterSpacing' in q) q.letterSpacing = '4px';
          q.fillText('JAIL', 2, 2); q.restore();
        }, 1, 0));
        g.drawImage(img, j.x0 - 12, top, w, h);
      },
    };
  }
  const barLine = (q, x, y0, y1, out, col, wid) => { stroke(q, [[x, y0], [x, y1]], wid + 4, out); stroke(q, [[x, y0], [x, y1]], wid, col); };
  const lampRing = (g, x, y, r) => { g.fillStyle = LOOK.outline; g.beginPath(); g.arc(x, y, r + 2.2, 0, TAU); g.fill(); };

  // Winterwunderland: Eishöhle mit Eiszapfen-Stäben, Schild aus Holz mit Schnee
  Object.assign(LOOKS.snowday, {
    crate: snowCrate,
    jail: themeJail({
      back: ['#1f3654', '#2f5279', '#28466a'],
      wall(g, j, top, bot) {
        g.fillStyle = 'rgba(200,235,255,0.22)';
        for (let r = 0, y = bot; y > top; r++, y -= 26) { g.fillRect(j.x0, y - 1.5, j.x1 - j.x0, 1.5); for (let x = j.x0 + (r % 2) * 22; x < j.x1; x += 44) g.fillRect(x, y - 26, 1.5, 26); }
      },
      bar(q, x, y0, y1) { barLine(q, x, y0, y1, W_OUT, '#d6effa', 6); stroke(q, [[x - 1.5, y0 + 4], [x - 1.5, y1 - 4]], 1.6, 'rgba(255,255,255,0.95)'); },
      frame: '#cfe9f7', frameDeco(q, xa, xb, y0) { snowCap(q, xa - 2, xb + 2, y0, 12); },
      hang: '#7a4a28', sign: '#a8723f', signText: '#fff8ee',
      signDeco(q, sw, sh) { snowCap(q, -sw / 2 - 2, sw / 2 + 2, -sh / 2, 9); },
    }),
    tramp: { cols: ['#e04848', '#3aa36b'], leg: '#d9a56a', mat: '#2d4f86',
      deco(g, w) { for (const s of [-1, 1]) { g.fillStyle = W_OUT; g.beginPath(); g.arc(s * w / 2, -1, 6.5, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(s * w / 2, -1, 4.5, 0, TAU); g.fill(); } } },
    lamp(g, x, y, r, front) {
      if (!front) { lampRing(g, x, y, r); return; }
      g.fillStyle = W_OUT; g.beginPath(); g.ellipse(x, y - r * 0.72, r * 0.95 + 1.6, r * 0.45 + 1.6, 0, Math.PI, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y - r * 0.72, r * 0.95, r * 0.45, 0, Math.PI, TAU); g.fill();
    },
  });
  // Lebkuchen-Bäckerei: Käfig aus Zuckerstangen vor Schokolade, Rahmen aus Lebkuchen mit Zuckerguss
  Object.assign(LOOKS.bakery, {
    crate: cakeCrate,
    jail: themeJail({
      back: ['#3a2014', '#5a3220', '#4a2a18'],
      wall(g, j, top, bot) {
        for (let y = bot - 36; y > top - 36; y -= 36) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(j.x0, y, j.x1 - j.x0, 2.5); g.fillStyle = 'rgba(255,220,180,0.08)'; g.fillRect(j.x0, y + 2.5, j.x1 - j.x0, 1.5); }
        for (let x = j.x0 + 36; x < j.x1; x += 36) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, top, 2.5, bot - top); }
      },
      bar(q, x, y0, y1) {
        barLine(q, x, y0, y1, GB_OUT, '#ffffff', 7);
        q.save(); q.beginPath(); q.rect(x - 3.5, y0, 7, y1 - y0); q.clip(); q.fillStyle = '#e2475a';
        for (let y = y0 - 10; y < y1 + 10; y += 14) { q.beginPath(); q.moveTo(x - 4, y); q.lineTo(x + 4, y - 6); q.lineTo(x + 4, y - 1); q.lineTo(x - 4, y + 5); q.closePath(); q.fill(); }
        q.restore();
      },
      frame: '#b9773d',
      frameDeco(q, xa, xb, y0, y1) { q.lineWidth = 1.8; q.strokeStyle = '#fffaf2'; q.setLineDash([5, 4]); q.beginPath(); q.roundRect(xa, y0, xb - xa, y1 - y0, 10); q.stroke(); q.setLineDash([]); },
      hang: '#f28fb0', sign: '#f6a8bf', signText: GB_OUT,
      signDeco(q, sw, sh) { q.lineWidth = 2; q.strokeStyle = '#ffffff'; q.setLineDash([5, 4]); q.beginPath(); q.roundRect(-sw / 2 + 4, -sh / 2 + 4, sw - 8, sh - 8, 5); q.stroke(); q.setLineDash([]); },
    }),
    tramp: { cols: ['#f28fb0', '#7fd6b8', '#ffc93c'], leg: '#fff6ee', mat: '#5a3220' },
    lamp(g, x, y, r, front) {
      if (!front) { lampRing(g, x, y, r); return; }
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.5; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, Math.max(0.8, r * 0.13), 0, TAU); g.fill(); }
    },
  });
  // Unterwasser-Riff: versunkener Käfig aus Messing vor dunklem Fels, Seegras am Rahmen, Schild aus Treibholz
  Object.assign(LOOKS.reef, {
    crate: chestCrate,
    jail: themeJail({
      back: ['#0c2236', '#173c5c', '#11304c'],
      wall(g, j, top, bot) {
        for (let i = 0; i < 14; i++) {
          const x = j.x0 + (j.x1 - j.x0) * hash(i, Math.round(j.x0)), y = top + (bot - top) * hash(Math.round(j.ja), i), r = 10 + 16 * hash(i, 7);
          g.fillStyle = 'rgba(160,210,240,0.07)'; g.beginPath(); g.ellipse(x, y, r * 1.4, r, 0, 0, TAU); g.fill();
        }
      },
      bar(q, x, y0, y1, i) {
        barLine(q, x, y0, y1, REEF_OUT, '#d9a441', 6); stroke(q, [[x - 1.3, y0 + 4], [x - 1.3, y1 - 4]], 1.4, 'rgba(255,240,200,0.75)');
        q.fillStyle = '#e8e0d0'; for (let k = 0; k < 3; k++) { const y = y0 + 8 + (y1 - y0 - 16) * hash(i * 5 + k, 91); q.beginPath(); q.arc(x + (k % 2 ? 2 : -2), y, 2.2, 0, TAU); q.fill(); }
      },
      frame: '#ffd166',
      frameDeco(q, xa, xb, y0, y1) {
        for (const [x, s] of [[xa + 4, 1], [xb - 4, -1]]) for (let k = 0; k < 2; k++) {
          const pts = [[x + s * k * 6, y1], [x + s * (10 + k * 4), y1 - 22], [x + s * (2 + k * 6), y1 - 44 + k * 10]];
          stroke(q, pts, 7, REEF_OUT); stroke(q, pts, 3.5, '#46b07a');
        }
      },
      hang: '#3d5a6e', hangDash: [4, 3], sign: '#c9a77e', signText: REEF_OUT,
      signDeco(q, sw, sh) { q.strokeStyle = 'rgba(90,60,30,0.35)'; q.lineWidth = 1.4; for (const y of [-sh * 0.25, sh * 0.28]) { q.beginPath(); q.moveTo(-sw / 2 + 6, y); q.quadraticCurveTo(0, y + 3, sw / 2 - 6, y - 1); q.stroke(); } },
    }),
    tramp: { cols: ['#ff8f7a', '#ffd166'], leg: '#c5d2e2', mat: '#15607a' },
    lamp(g, x, y, r, front) {
      if (!front) { lampRing(g, x, y, r); return; }
      // wie eine Perle: Glanzbogen und eine kleine Blase daneben
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(1, r * 0.18); g.lineCap = 'round';
      g.beginPath(); g.arc(x, y, r * 0.68, Math.PI * 1.08, Math.PI * 1.45); g.stroke();
      g.lineWidth = 1; g.beginPath(); g.arc(x + r * 0.95, y - r * 1.3, Math.max(1.3, r * 0.24), 0, TAU); g.stroke();
    },
  });
  // Märchenwald: hohler Baum mit Jahresringen, Stäbe aus Zweigen mit Blättchen, Moos auf Rahmen und Schild
  Object.assign(LOOKS.forest, {
    crate: basketCrate,
    jail: themeJail({
      back: ['#24180c', '#3e2a18', '#2e2010'],
      wall(g, j, top, bot) {
        const cx = (j.x0 + j.x1) / 2; g.strokeStyle = 'rgba(255,220,160,0.09)'; g.lineWidth = 2.5;
        for (let r = 24; r < (j.x1 - j.x0) * 0.9; r += 22) { g.beginPath(); g.arc(cx, bot + 10, r, Math.PI, TAU); g.stroke(); }
      },
      bar(q, x, y0, y1, i) {
        const pts = [[x, y0], [x + 2.5, (y0 * 2 + y1) / 3], [x - 2, (y0 + y1 * 2) / 3], [x, y1]];
        stroke(q, pts, 10, F_OUT); stroke(q, pts, 6, '#8f5e36'); stroke(q, pts, 1.5, 'rgba(255,220,170,0.5)', -1.3, 0);
        const ly = y0 + (y1 - y0) * (0.25 + 0.5 * hash(i, 97)), a = i % 2 ? -0.6 : Math.PI + 0.6;
        q.fillStyle = F_OUT; leafShape(q, x, ly, 18, 5.5, a); q.fillStyle = '#5aa83a'; leafShape(q, x, ly, 16, 4.2, a);
      },
      frame: '#8f5e36',
      frameDeco(q, xa, xb, y0) { stroke(q, [[xa + 10, y0 - 2], [xb - 10, y0 - 2]], 7, '#6fb446'); for (let x = xa + 16; x < xb - 12; x += 17) { q.fillStyle = '#6fb446'; q.beginPath(); q.arc(x, y0 - 4, 4, 0, TAU); q.fill(); } },
      hang: '#4f8a32', sign: '#c48f5e', signText: F_OUT,
      signDeco(q, sw, sh) { q.fillStyle = '#6fb446'; q.beginPath(); q.roundRect(-sw / 2 + 2, -sh / 2 - 3, sw - 4, 7, 3.5); q.fill(); },
    }),
    tramp: { cols: ['#e2483b', '#e3b23c'], leg: '#8f5e36', mat: '#4f7a2e' },
    lamp(g, x, y, r, front) {
      if (!front) { lampRing(g, x, y, r); return; }
      for (const a of [-Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6]) {
        g.fillStyle = F_OUT; leafShape(g, x, y - r * 0.85, r * 1.35 + 1.5, r * 0.36 + 1, a);
        g.fillStyle = '#5aa83a'; leafShape(g, x, y - r * 0.85, r * 1.25, r * 0.3, a);
      }
    },
  });

  /** Bahnstück aus Kunststoff (Kinder-Optik): Farbe aus der Palette nach der Lage, dunkler Rand, Glanz oben. */
  function plasticTrack(g, pts, T, kind) {
    const L = LOOK, a = pts[0], z = pts[pts.length - 1];
    const col = kind === 'wall' ? S.wall.base : L.plastic[Math.floor(hash(Math.round(a[0]) + 7 * Math.round(z[0]), Math.round(a[1]) + 3 * Math.round(z[1])) * L.plastic.length)];
    let vx = 0, vy = 0;
    for (let i = 1; i < pts.length; i++) { vx += Math.abs(pts[i][0] - pts[i - 1][0]); vy += Math.abs(pts[i][1] - pts[i - 1][1]); }
    const vert = vy > vx * 1.4, o = (d) => (vert ? [d, 0] : [0, d]);
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = T * 0.7; g.shadowOffsetX = T * 0.25; g.shadowOffsetY = T * 0.45;
    stroke(g, pts, T + 5, L.outline); g.restore();
    stroke(g, pts, T, col);
    if (L.stripes && kind !== 'wall') { g.save(); g.setLineDash([T * 0.8, T * 0.8]); stroke(g, pts, T, 'rgba(255,255,255,0.85)', 0, 0, 'butt'); g.restore(); }
    stroke(g, pts, T * 0.26, mixA(col, '#000000', 0.2, 0.8), ...o(T * 0.3), 'butt');
    stroke(g, pts, T * 0.2, 'rgba(255,255,255,0.6)', ...o(-T * 0.22), 'butt');
  }
  /** Augen für die Kinder-Optik: aufrecht (drehen nicht mit), Pupillen schauen in Fahrtrichtung, ab und zu ein
   *  Blinzeln (nur aus der Zeit t und der Nummer, Seek-Regel). */
  function eyes(g, x, y, r, o) {
    const sp = Math.hypot(o.vx || 0, o.vy || 0), k = Math.min(1, sp / 260), lx = sp > 1 ? (o.vx / sp) * k : 0, ly = sp > 1 ? (o.vy / sp) * k : -0.3;
    const blink = o.t !== undefined && ((o.t * 0.31 + hash(o.id || 0, 17)) % 1) < 0.03;
    const ex = r * 0.34, ey = -r * 0.14, rx = r * 0.27, ry = r * 0.33;
    for (const s of [-1, 1]) {
      const cx = x + s * ex + lx * r * 0.06, cy = y + ey + ly * r * 0.05;
      if (blink) { g.lineWidth = Math.max(1.2, r * 0.08); g.strokeStyle = LOOK.outline; g.beginPath(); g.moveTo(cx - rx, cy); g.lineTo(cx + rx, cy); g.stroke(); continue; }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
      g.lineWidth = Math.max(1, r * 0.06); g.strokeStyle = LOOK.outline; g.stroke();
      g.fillStyle = '#1a1433'; g.beginPath(); g.arc(cx + lx * rx * 0.45, cy + ly * ry * 0.4, r * 0.14, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + lx * rx * 0.45 - r * 0.05, cy + ly * ry * 0.4 - r * 0.06, r * 0.045, 0, TAU); g.fill();
    }
  }
  /** Optik eines Gesamtlevels einstellen (id aus spec.look) oder mit null zurück zum Grundstil. */
  function useLook(id) {
    const L = (id && LOOKS[id]) || null;
    if (L === LOOK) return;
    for (const k of Object.keys(BASE)) {
      const b = BASE[k];
      if (Array.isArray(b)) S[k] = b.slice(); else if (b && typeof b === 'object') Object.assign(S[k], b); else S[k] = b;
    }
    if (L) for (const k of Object.keys(L.S)) { const o = L.S[k]; if (o && typeof o === 'object') Object.assign(S[k], o); else S[k] = o; }
    LOOK = L;
    Object.assign(NEON, NEON_BASE, (L && L.neon) || {});
  }
  function pit(g, p, H) {
    const x1 = p.x0, x2 = p.x1, y1 = p.y0, y2 = Math.min(p.y1, H + 40), w = Math.ceil(x2 - x1), h = Math.ceil(y2 - y1);
    if (w <= 0 || h <= 0) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const q = c.getContext('2d'), v = q.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.28, S.pit); v.addColorStop(1, S.pitDeep);
    q.fillStyle = v; q.fillRect(0, 0, w, h);
    const s = q.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.16, 'rgba(0,0,0,1)'); s.addColorStop(0.84, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = s; q.fillRect(0, 0, w, h);
    g.drawImage(c, x1, y1);
  }
  /** Gefahren-Grube vor den Murmeln: ein weicher Abgrund ohne harte Kanten. Wer tiefer als p.depth fällt, ist dort
   *  schon fast unsichtbar (die Simulation nimmt die Murmel dann heraus). Seitlich und unten läuft er weich aus. */
  function killPit(g, p) {
    const pad = 26, dh = p.y1 - p.y0, w = Math.ceil(p.x1 - p.x0 + 2 * pad), h = Math.ceil(dh + pad);
    if (w <= 0 || dh <= 0) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const q = c.getContext('2d'), v = q.createLinearGradient(0, 0, 0, h), k = Math.min(0.8, p.depth / h), e = Math.max(k + 0.05, (dh - 8) / h);
    v.addColorStop(0, 'rgba(3,5,9,0)'); v.addColorStop(k * 0.5, 'rgba(3,5,9,0.72)'); v.addColorStop(k, 'rgba(3,5,9,0.97)');
    v.addColorStop(e, 'rgba(3,5,9,0.97)'); v.addColorStop(1, 'rgba(3,5,9,0)');
    q.fillStyle = v; q.fillRect(0, 0, w, h);
    const s = q.createLinearGradient(0, 0, w, 0), f = (1.2 * pad) / w;
    s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(f, 'rgba(0,0,0,1)'); s.addColorStop(1 - f, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = s; q.fillRect(0, 0, w, h);
    g.drawImage(c, p.x0 - pad, p.y0);
  }
  /** Hinter allem: Unter einer Gefahren-Grube öffnet sich ein dunkler Schacht bis zum Bildrand (Bahnen darunter
   *  bleiben davor sichtbar). Seitlich weich. */
  function shaft(g, p, H) {
    const pad = 70, w = Math.ceil(p.x1 - p.x0 + 2 * pad), h = Math.ceil(H - p.y0);
    if (w <= 0 || h <= 0) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const q = c.getContext('2d'), v = q.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,2,5,0)'); v.addColorStop(Math.min(0.5, 90 / h), 'rgba(0,2,5,0.55)'); v.addColorStop(1, 'rgba(0,2,5,0.3)');
    q.fillStyle = v; q.fillRect(0, 0, w, h);
    const s = q.createLinearGradient(0, 0, w, 0), f = (1.6 * pad) / w;
    s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(f, 'rgba(0,0,0,1)'); s.addColorStop(1 - f, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = s; q.fillRect(0, 0, w, h);
    g.drawImage(c, p.x0 - pad, p.y0);
  }

  // ---------------------------------------------------------------- Gruben im Gesamtlevel (R43 Teil 2, Paket G8)
  // Statt schwarzer Flecken: an den Schleusen eine offene Holzkiste (OUT), an den Fallstellen ein Schacht mit
  // Holzrahmen und Warnband, unter der Einsturz-Brücke ein Abgrund. Je ein Teil liegt hinter den Murmeln (in den festen
  // Kacheln) und eines davor (jedes Bild neu, hängt nur an der Grube). Das Rennen Bahn für Bahn zeichnet weiter mit
  // killPit. Maß u ist eine Murmelbreite, abgeleitet aus der Tötungstiefe (Kiste 1,2, Schacht 1,1, Abgrund 1,0).
  const DEEP = '7,5,4', DEEP_WARM = DEEP;
  const ICE_DEEP = '12,36,68';                                         // Grund der Eisspalte (R50): tiefes Blau statt Schwarz

  /** Zwischen-Leinwand w × h (lokale Einheiten, Auflösung res): draw(q) zeichnet hinein, danach unten ab fadeY (Anteil
   *  der Höhe) weich ausblenden und seitlich auf soft Einheiten weich auslaufen lassen. */
  function layerImg(w, h, res, draw, fadeY, soft) {
    const cw = Math.max(1, Math.ceil(w * res)), ch = Math.max(1, Math.ceil(h * res));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const q = c.getContext('2d'); q.scale(res, res); draw(q);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in';
    if (fadeY < 1) {
      const m = q.createLinearGradient(0, 0, 0, ch);
      m.addColorStop(0, '#000'); m.addColorStop(fadeY, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = m; q.fillRect(0, 0, cw, ch);
    }
    if (soft) {
      const f = Math.min(0.45, soft / w), m = q.createLinearGradient(0, 0, cw, 0);
      m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(f, '#000'); m.addColorStop(1 - f, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = m; q.fillRect(0, 0, cw, ch);
    }
    return c;
  }
  const resOf = (g) => { const m = g.getTransform(); return Math.max(0.5, Math.min(4, Math.hypot(m.a, m.b) || 1)); };
  /** Holzbrett als Rechteck, Licht von oben links (Maserung über die Hash-Funktion, nie Zufall). */
  function plank(g, x, y, w, h, seed, vertical) {
    const W = S.wall, gr = vertical ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, S.track.top); gr.addColorStop(0.2, W.top); gr.addColorStop(0.55, W.base); gr.addColorStop(1, W.bottom);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = S.track.grain;
    for (let j = 0; j < 3; j++) {
      const a = hash(seed * 7 + j, 31), b = hash(seed + 17, j * 13 + 5), c = hash(seed * 3 + j, 77);
      if (vertical) g.fillRect(x + w * (0.25 + 0.5 * a), y + h * 0.5 * b, 1.2, h * (0.25 + 0.35 * c));
      else g.fillRect(x + w * 0.5 * b, y + h * (0.25 + 0.5 * a), w * (0.25 + 0.35 * c), 1.2);
    }
  }
  function nail(g, x, y, r) {
    g.fillStyle = '#3a2c20'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,215,0.55)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); g.fill();
  }

  /** OUT-Kiste, hinterer Teil: Schatten darunter, Rückwand aus waagerechten Brettern in warmem Dunkel, hinterer Rand. */
  function crateBack(g, p) {
    const u = p.depth / 1.2, x0 = p.x0, x1 = p.x1, w = x1 - x0, yr = p.y0 + 0.02 * u, yb = p.y1 + 0.14 * u;
    g.save(); g.translate((x0 + x1) / 2, yb + 0.08 * u); g.scale(1, 0.2);
    const sh = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.62);
    sh.addColorStop(0, 'rgba(0,0,0,0.42)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.beginPath(); g.arc(0, 0, w * 0.62, 0, TAU); g.fill(); g.restore();
    const v = g.createLinearGradient(0, yr, 0, yb);
    v.addColorStop(0, '#6a3f1d'); v.addColorStop(0.35, '#432612'); v.addColorStop(1, '#24140a');
    g.fillStyle = v; g.fillRect(x0, yr, w, yb - yr);
    for (let y = yr + 0.5 * u; y < yb - 4; y += 0.5 * u) {
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x0, y, w, 2);
      g.fillStyle = 'rgba(255,205,150,0.07)'; g.fillRect(x0, y + 2, w, 1.5);
    }
    const s = g.createLinearGradient(x0, 0, x1, 0);
    s.addColorStop(0, 'rgba(0,0,0,0.5)'); s.addColorStop(0.2, 'rgba(0,0,0,0)'); s.addColorStop(0.8, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = s; g.fillRect(x0, yr, w, yb - yr);
    g.fillStyle = S.wall.top; g.fillRect(x0, yr - 3, w, 4);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, yr + 1, w, 3);
  }
  /** OUT-Kiste, vorderer Teil vor den Murmeln: Latten, schräge Strebe, Eckpfosten, Nägel. Die Oberkante liegt so
   *  hoch, dass eine Murmel ganz dahinter ist, bevor die Simulation sie herausnimmt (Tiefe 1,2 u, Radius 0,5 u). */
  function crateFront(g, p) {
    const u = p.depth / 1.2, x0 = p.x0, x1 = p.x1, w = x1 - x0, yt = p.y0 + 0.42 * u, yb = p.y1 + 0.14 * u, pw = 0.3 * u;
    const n = Math.max(2, Math.round((yb - yt) / (0.62 * u))), gap = 0.05 * u, bh = (yb - yt - (n - 1) * gap) / n, s0 = Math.round(x0);
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 0.3 * u; g.shadowOffsetY = 0.1 * u;
    g.fillStyle = '#2b170b'; g.fillRect(x0 + pw - 1, yt, w - 2 * pw + 2, yb - yt);
    g.restore();
    for (let i = 0; i < n; i++) plank(g, x0 + pw, yt + i * (bh + gap), w - 2 * pw, bh, s0 + i, false);
    // Schräge Strebe von unten links nach oben rechts, nur zwischen den Pfosten
    g.save(); g.beginPath(); g.rect(x0 + pw, yt, w - 2 * pw, yb - yt); g.clip();
    const sa = [x0 + pw, yb - 0.12 * u], sb = [x1 - pw, yt + 0.12 * u];
    stroke(g, [sa, sb], 0.34 * u, S.wall.base, 0, 0, 'butt');
    stroke(g, [sa, sb], 0.07 * u, S.wall.top, 0, -0.12 * u, 'butt');
    stroke(g, [sa, sb], 0.08 * u, S.wall.bottom, 0, 0.12 * u, 'butt');
    g.restore();
    for (const px of [x0, x1 - pw]) {
      plank(g, px, yt - 0.08 * u, pw, yb - yt + 0.08 * u, s0 + px, true);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px === x0 ? px + pw - 1.5 : px, yt, 1.5, yb - yt);
      for (let i = 0; i < n; i++) nail(g, px + pw / 2, yt + i * (bh + gap) + bh / 2, 0.055 * u);
    }
    g.fillStyle = 'rgba(255,232,190,0.4)'; g.fillRect(x0, yt - 0.08 * u, w, 1.5);
  }

  /** Oberkante (Linie durch die Bahn-Enden an der Öffnung p.mouth) eines Schachts. */
  const shaftTop = (p) => {
    const m = p.mouth;
    if (!m) return () => p.y0 - 6;
    const k = (m.yb - m.ya) / (m.xb - m.xa);
    return (x) => m.ya + (x - m.xa) * k;
  };
  /** Schacht, hinterer Teil: Rückwand aus senkrechten Brettern (oben warm-dunkel, nach unten schwarz) und unter den
   *  Bahn-Enden ein Balken mit schmalem Warnband. Läuft unten weich aus (eine Öffnung in die Tiefe). */
  function shaftBack(g, p) {
    const u = p.depth / 1.1, x0 = p.x0, x1 = p.x1, w = x1 - x0, bw = 0.28 * u, top = shaftTop(p);
    const yT = Math.min(top(x0), top(x1)) - 4, h = p.y1 - yT, m = p.mouth;
    const img = layerImg(w + 2, h, resOf(g), (q) => {
      q.translate(1 - x0, -yT);
      q.save(); q.beginPath(); q.moveTo(x0, top(x0)); q.lineTo(x1, top(x1)); q.lineTo(x1, p.y1); q.lineTo(x0, p.y1); q.closePath(); q.clip();
      const v = q.createLinearGradient(0, p.y0, 0, p.y1);
      v.addColorStop(0, 'rgba(74,43,20,0.97)'); v.addColorStop(0.42, 'rgba(26,15,8,0.98)'); v.addColorStop(1, `rgba(${DEEP},0.98)`);
      q.fillStyle = v; q.fillRect(x0, yT, w, h);
      const n = Math.max(3, Math.round((w - 2 * bw) / (0.5 * u)));
      for (let i = 1; i < n; i++) {
        const x = x0 + bw + i * (w - 2 * bw) / n;
        q.fillStyle = 'rgba(0,0,0,0.34)'; q.fillRect(x - 1, yT, 2, h);
        q.fillStyle = 'rgba(255,200,140,0.06)'; q.fillRect(x + 1, yT, 1.5, h);
      }
      const s = q.createLinearGradient(x0, 0, x1, 0);
      s.addColorStop(0, 'rgba(0,0,0,0.55)'); s.addColorStop(0.24, 'rgba(0,0,0,0)'); s.addColorStop(0.76, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.55)');
      q.fillStyle = s; q.fillRect(x0, yT, w, h);
      q.restore();
      // Balken unter den Bahn-Enden links und rechts der Öffnung, mit Warnband (die Bahn liegt darüber)
      if (m) {
        const ang = Math.atan2(m.yb - m.ya, m.xb - m.xa), bh = 0.36 * u;
        for (const [xa, xe] of [[x0, m.xa], [m.xb, x1]]) {
          if (xe - xa < 4) continue;
          const L = (xe - xa) / Math.cos(ang);
          q.save(); q.translate(xa, top(xa)); q.rotate(ang);
          q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 0.2 * u; q.shadowOffsetY = 0.08 * u;
          q.fillStyle = S.wall.bottom; q.fillRect(0, 0, L, bh);
          q.shadowColor = 'rgba(0,0,0,0)';
          plank(q, 0, 0, L, bh, Math.round(xa) + 3, false);
          hazard(q, 0, bh * 0.42, L, bh * 0.36);
          q.restore();
        }
      }
    }, 0.62, 0);
    g.drawImage(img, x0 - 1, yT, w + 2, h);
  }
  /** Schacht, vorderer Teil: Dunkel vor den Murmeln, damit eine fallende Murmel in der Tiefe verschwindet, bevor die
   *  Simulation sie herausnimmt, und davor die Seitenbretter (zur Tiefe hin dunkler). Gleicher Ausklang unten wie die
   *  Rückwand. Die Bretter liegen als kleines Bild im Zwischenspeicher c (hängt nur an der Grube). */
  function shaftFront(g, p, c) {
    const u = p.depth / 1.1, h = p.y1 - p.y0, f = (y) => Math.max(0, Math.min(1, (y - p.y0) / h));
    const v = g.createLinearGradient(0, p.y0, 0, p.y1), a = f(p.y0 + 0.16 * u), b = f(p.y0 + 0.6 * u), e = Math.max(b + 0.01, f(p.y0 + 0.8 * u));
    v.addColorStop(0, `rgba(${DEEP},0)`); v.addColorStop(a, `rgba(${DEEP},0)`); v.addColorStop(b, `rgba(${DEEP},0.88)`);
    v.addColorStop(e, `rgba(${DEEP},0.97)`); v.addColorStop(Math.max(e, 0.62), `rgba(${DEEP},0.97)`); v.addColorStop(1, `rgba(${DEEP},0)`);
    g.fillStyle = v; g.fillRect(p.x0, p.y0, p.x1 - p.x0, h);
    const top = shaftTop(p), bw = 0.28 * u, yT = Math.min(top(p.x0), top(p.x1)) - 4, H = p.y1 - yT, w = p.x1 - p.x0;
    const img = c.walls || (c.walls = layerImg(w + 2, H, 2, (q) => {
      q.translate(1 - p.x0, -yT);
      for (const bx of [p.x0, p.x1 - bw]) {
        const y = top(bx + bw / 2) + 2;
        q.save(); q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 0.25 * u; q.shadowOffsetX = bx === p.x0 ? 0.08 * u : -0.08 * u;
        q.fillStyle = S.wall.bottom; q.fillRect(bx, y, bw, p.y1 - y); q.restore();
        plank(q, bx, y, bw, p.y1 - y, Math.round(bx), true);
        nail(q, bx + bw / 2, y + 0.3 * u, 0.05 * u);
      }
      q.globalCompositeOperation = 'source-atop';
      const d = q.createLinearGradient(0, yT, 0, p.y1);
      d.addColorStop(0, `rgba(${DEEP},0)`); d.addColorStop(0.3, `rgba(${DEEP},0.15)`); d.addColorStop(0.75, `rgba(${DEEP},0.7)`); d.addColorStop(1, `rgba(${DEEP},0.85)`);
      q.fillStyle = d; q.fillRect(p.x0 - 1, yT, w + 2, H);
    }, 0.62, 0));
    g.drawImage(img, p.x0 - 1, yT, w + 2, H);
  }

  /** Eisspalte (R50, spec.pitStyle 'ice'): Schacht in der Winterwelt. Hinten eine Spalte im Eis, oben hell, nach
   *  unten tiefblau, mit gezackten Eiswänden, Rissen und eisigen Balken unter den Bahn-Enden (mit Schneehaube statt
   *  Warnband). Vorn wie der Schacht ein Verlauf, in dem die fallende Murmel verschwindet, nur blau statt schwarz, und
   *  durchscheinende Eiswände. Fest, ohne Zeit (Seek-Regel). */
  function iceShaftBack(g, p) {
    const u = p.depth / 1.1, x0 = p.x0, x1 = p.x1, w = x1 - x0, top = shaftTop(p), sd = Math.round(x0);
    const yT = Math.min(top(x0), top(x1)) - 4, h = p.y1 - yT, m = p.mouth;
    const img = layerImg(w + 2, h, resOf(g), (q) => {
      q.translate(1 - x0, -yT);
      q.save(); q.beginPath(); q.moveTo(x0, top(x0)); q.lineTo(x1, top(x1)); q.lineTo(x1, p.y1); q.lineTo(x0, p.y1); q.closePath(); q.clip();
      const v = q.createLinearGradient(0, p.y0, 0, p.y1);
      v.addColorStop(0, 'rgba(178,224,246,0.97)'); v.addColorStop(0.35, 'rgba(74,146,200,0.98)'); v.addColorStop(1, `rgba(${ICE_DEEP},0.98)`);
      q.fillStyle = v; q.fillRect(x0, yT, w, h);
      // gezackte Eiswände links und rechts (Zacken aus der Hash-Funktion)
      for (const side of [-1, 1]) {
        const xe = side < 0 ? x0 : x1, n = Math.max(4, Math.round(h / (0.32 * u)));
        q.beginPath(); q.moveTo(xe, yT);
        for (let i = 0; i <= n; i++) { const y = yT + h * i / n, d = (0.12 + 0.22 * hash(i + 3, sd + (side > 0 ? 17 : 0))) * u; q.lineTo(xe - side * d, y); q.lineTo(xe - side * 0.06 * u, y + h / n / 2); }
        q.lineTo(xe, p.y1); q.closePath();
        const s = q.createLinearGradient(0, yT, 0, p.y1);
        s.addColorStop(0, 'rgba(236,248,255,0.95)'); s.addColorStop(0.5, 'rgba(140,196,230,0.9)'); s.addColorStop(1, 'rgba(40,90,140,0.9)');
        q.fillStyle = s; q.fill();
        q.lineWidth = 1.5; q.strokeStyle = 'rgba(255,255,255,0.55)'; q.stroke();
      }
      // Risse im Eis
      q.lineWidth = 1.6; q.strokeStyle = 'rgba(230,246,255,0.45)';
      for (let k = 0; k < 3; k++) {
        let x = x0 + w * (0.25 + 0.25 * k), y = yT + 0.15 * u;
        q.beginPath(); q.moveTo(x, y);
        for (let j = 0; j < 4; j++) { x += (hash(k * 7 + j, sd) - 0.5) * 0.35 * u; y += 0.18 * u; q.lineTo(x, y); }
        q.stroke();
      }
      q.restore();
      // eisige Balken unter den Bahn-Enden links und rechts der Öffnung, mit Schneehaube
      if (m) {
        const ang = Math.atan2(m.yb - m.ya, m.xb - m.xa), bh = 0.36 * u;
        for (const [xa, xe] of [[x0, m.xa], [m.xb, x1]]) {
          if (xe - xa < 4) continue;
          const L = (xe - xa) / Math.cos(ang);
          q.save(); q.translate(xa, top(xa)); q.rotate(ang);
          q.shadowColor = 'rgba(20,50,90,0.45)'; q.shadowBlur = 0.2 * u; q.shadowOffsetY = 0.08 * u;
          const b = q.createLinearGradient(0, 0, 0, bh); b.addColorStop(0, '#e6f6ff'); b.addColorStop(1, '#8fc6e6');
          q.fillStyle = b; q.beginPath(); q.roundRect(0, 0, L, bh, bh * 0.3); q.fill();
          q.shadowColor = 'rgba(0,0,0,0)';
          q.lineWidth = 2; q.strokeStyle = W_OUT; q.stroke();
          snowCap(q, 2, L - 2, 2, Math.max(6, bh * 0.4));
          q.restore();
        }
      }
    }, 0.62, 0);
    g.drawImage(img, x0 - 1, yT, w + 2, h);
  }
  function iceShaftFront(g, p, c) {
    const u = p.depth / 1.1, h = p.y1 - p.y0, f = (y) => Math.max(0, Math.min(1, (y - p.y0) / h));
    const v = g.createLinearGradient(0, p.y0, 0, p.y1), a = f(p.y0 + 0.16 * u), b = f(p.y0 + 0.6 * u), e = Math.max(b + 0.01, f(p.y0 + 0.8 * u));
    // Oben hell (Eis), erst in der Tiefe dunkelblau: Die Murmel taucht hinab und verschwindet, bevor sie herausgenommen wird
    v.addColorStop(0, 'rgba(120,190,232,0)'); v.addColorStop(a, 'rgba(120,190,232,0.2)'); v.addColorStop(b, 'rgba(58,126,186,0.78)');
    v.addColorStop(e, `rgba(${ICE_DEEP},0.95)`); v.addColorStop(Math.max(e, 0.62), `rgba(${ICE_DEEP},0.95)`); v.addColorStop(1, `rgba(${ICE_DEEP},0)`);
    g.fillStyle = v; g.fillRect(p.x0, p.y0, p.x1 - p.x0, h);
    // Eiszapfen an der Oberkante der Spalte (Länge aus der Hash-Funktion)
    const tp = shaftTop(p), n = Math.max(4, Math.round((p.x1 - p.x0) / (0.16 * u)));
    for (let i = 0; i < n; i++) {
      const x = p.x0 + (i + 0.5) * (p.x1 - p.x0) / n, y = tp(x) + 2, L = (0.12 + 0.28 * hash(i, Math.round(p.x0))) * u, hw = 0.045 * u;
      const ig = g.createLinearGradient(0, y, 0, y + L); ig.addColorStop(0, 'rgba(245,252,255,0.95)'); ig.addColorStop(1, 'rgba(170,220,245,0.6)');
      g.fillStyle = ig; g.beginPath(); g.moveTo(x - hw, y); g.lineTo(x + hw, y); g.lineTo(x, y + L); g.closePath(); g.fill();
    }
    const top = shaftTop(p), bw = 0.22 * u, yT = Math.min(top(p.x0), top(p.x1)) - 4, H = p.y1 - yT, w = p.x1 - p.x0;
    const img = c.iceWalls || (c.iceWalls = layerImg(w + 2, H, 2, (q) => {
      q.translate(1 - p.x0, -yT);
      for (const bx of [p.x0, p.x1 - bw]) {
        const y = top(bx + bw / 2) + 2, s = q.createLinearGradient(bx, 0, bx + bw, 0);
        s.addColorStop(0, 'rgba(210,238,252,0.9)'); s.addColorStop(0.5, 'rgba(160,210,238,0.75)'); s.addColorStop(1, 'rgba(210,238,252,0.9)');
        q.fillStyle = s; q.beginPath(); q.roundRect(bx, y, bw, p.y1 - y, bw * 0.3); q.fill();
        q.lineWidth = 2; q.strokeStyle = W_OUT; q.stroke();
        q.fillStyle = 'rgba(255,255,255,0.7)'; q.fillRect(bx + bw * 0.25, y + 4, 2, p.y1 - y - 8);
      }
      q.globalCompositeOperation = 'source-atop';
      const d = q.createLinearGradient(0, yT, 0, p.y1);
      d.addColorStop(0, `rgba(${ICE_DEEP},0)`); d.addColorStop(0.3, `rgba(${ICE_DEEP},0.1)`); d.addColorStop(0.75, `rgba(${ICE_DEEP},0.6)`); d.addColorStop(1, `rgba(${ICE_DEEP},0.8)`);
      q.fillStyle = d; q.fillRect(p.x0 - 1, yT, w + 2, H);
    }, 0.62, 0));
    g.drawImage(img, p.x0 - 1, yT, w + 2, H);
  }

  /** Abgrund unter der Einsturz-Brücke (mehrere Gruben zu einer zusammengefasst, p.k: Neigung der Oberkante).
   *  Gezeichnet in einem gescherten Rahmen, damit die Verläufe der schrägen Brücke folgen. */
  // Seitlich läuft er weich aus; der Rand reicht 0,6 u über die Grube hinaus, damit eine Murmel auch am Rand im
  // vollen Dunkel verschwindet.
  const chasmBox = (p) => {
    const pad = 0.6 * p.depth, w = p.x1 - p.x0 + 2 * pad;
    return { x: p.x0 - pad, y: p.y0 - p.k * pad, w, h: p.y1 - p.y0 - p.k * (p.x1 - p.x0) / 2, soft: 1.2 * p.depth };
  };
  function chasmFrame(g, c, k) { g.translate(c.x, c.y); g.transform(1, k, 0, 1, 0, 0); }
  function chasmBack(g, p, _c, ice) {
    const u = p.depth, c = chasmBox(p), w = c.w, h = c.h, DEEP = ice ? ICE_DEEP : DEEP_WARM, top = ice ? 'rgba(150,205,235,0.92)' : 'rgba(74,43,20,0.92)', mid = ice ? 'rgba(40,96,150,0.9)' : 'rgba(22,13,7,0.9)';
    // Unter der Brücke warm-dunkel, nach unten lichter: Die untere Bahn bleibt sichtbar, es bleibt kein schwarzer Block.
    const img = layerImg(w, h, resOf(g), (q) => {
      const f = (y) => Math.max(0, Math.min(1, y / h)), v = q.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, top); v.addColorStop(f(1.2 * u), mid); v.addColorStop(Math.max(f(1.2 * u) + 0.01, f(3.4 * u)), `rgba(${DEEP},0.4)`);
      v.addColorStop(1, `rgba(${DEEP},0.15)`);
      q.fillStyle = v; q.fillRect(0, 0, w, h);
    }, 0.7, c.soft);
    g.save(); chasmFrame(g, c, p.k); g.drawImage(img, 0, 0, w, h); g.restore();
  }
  function chasmFront(g, p, cache, ice) {
    const u = p.depth, c = chasmBox(p), w = c.w, h = c.h, DEEP = ice ? ICE_DEEP : DEEP_WARM;
    const img = cache.front || (cache.front = layerImg(w, h, 1, (q) => {
      // Nur so tief dunkel, wie eine Murmel bis zum Herausnehmen fällt (1 u), dann weich aus
      const f = (y) => Math.max(0, Math.min(1, y / h)), b = f(0.6 * u), e = Math.max(b + 0.01, f(0.85 * u)), z = Math.max(e + 0.01, f(1.4 * u));
      const v = q.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, `rgba(${DEEP},0)`); v.addColorStop(f(0.14 * u), `rgba(${DEEP},0)`); v.addColorStop(b, `rgba(${DEEP},0.88)`);
      v.addColorStop(e, `rgba(${DEEP},0.97)`); v.addColorStop(z, `rgba(${DEEP},0.97)`); v.addColorStop(Math.max(z + 0.01, f(3 * u)), `rgba(${DEEP},0)`);
      v.addColorStop(1, `rgba(${DEEP},0)`);
      q.fillStyle = v; q.fillRect(0, 0, w, h);
    }, 1, c.soft));
    g.save(); chasmFrame(g, c, p.k); g.drawImage(img, 0, 0, w, h); g.restore();
  }
  /** Gefängnis unter einem Falltür-Boden (R44), j = { x0, x1, ya, yb (Boden oben links/rechts), ja, jb (Grund
   *  links/rechts) } aus decor 'jail'. Hinten (in den Kacheln): dunkle Steinwand mit Fugen, Grund aus Metall. Vorn (vor
   *  den Murmeln): Gitterstäbe, zwei Querbänder mit Nieten und das Schild JAIL; einmal gezeichnet, dann aus cache. */
  // ---- Bällebad (R7, Kinder-Optik): statt des Gefängnisses ein Becken voller bunter Bälle. Wer hineinfällt, liegt
  // sichtbar zwischen den Bällen (hinten Bälle bis knapp unter die Murmelmitte, vorn eine Reihe, die sie halb verdeckt).
  /** Bälle in Reihen über dem Grund ga(x); rows Reihen, rb Radius; Lage und Farbe aus der Hash-Funktion. */
  function pitBalls(g, j, ga, rows, rb, row0 = 0) {
    const L = LOOK, n = Math.floor((j.x1 - j.x0 - 2 * rb) / (1.85 * rb));
    for (let k = row0; k < row0 + rows; k++) for (let i = 0; i <= n; i++) {
      const x = j.x0 + rb + i * 1.85 * rb + (k % 2) * 0.9 * rb + (hash(i, k + 31) - 0.5) * 0.5 * rb;
      if (x > j.x1 - rb) continue;
      const y = ga(x) - rb * (1 + 1.55 * k) - hash(k, i + 7) * 0.4 * rb, col = L.plastic[Math.floor(hash(i * 3 + 1, k * 5 + 2) * L.plastic.length)];
      g.fillStyle = L.outline; g.beginPath(); g.arc(x, y, rb + 1.8, 0, TAU); g.fill();
      const gr = g.createRadialGradient(x - rb * 0.35, y - rb * 0.4, rb * 0.1, x, y, rb);
      gr.addColorStop(0, mixA(col, '#ffffff', 0.6)); gr.addColorStop(0.6, col); gr.addColorStop(1, mixA(col, '#000000', 0.2));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rb, 0, TAU); g.fill();
    }
  }
  function ballPitBack(g, j) {
    const top = Math.min(j.ya, j.yb), bot = Math.max(j.ja, j.jb), L = j.x1 - j.x0, ga = (x) => j.ja + (x - j.x0) * (j.jb - j.ja) / L;
    g.save(); jailShape(g, j); g.clip();
    const v = g.createLinearGradient(0, top, 0, bot);
    v.addColorStop(0, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,214,236,0.85)');
    g.fillStyle = v; g.fillRect(j.x0, top, L, bot - top + 20);
    pitBalls(g, j, ga, 2, 15);
    g.restore();
  }
  function ballPitFront(g, j, cache) {
    const top = Math.min(j.ya, j.yb) - 70, bot = Math.max(j.ja, j.jb) + (j.signBelow ? 80 : 14), w = Math.max(j.x1 - j.x0, 200) + 40, h = bot - top;
    const img = cache.front || (cache.front = layerImg(w, h, 2, (q) => {
      q.translate(20 - j.x0, -top);
      const L = j.x1 - j.x0, ga = (x) => j.ja + (x - j.x0) * (j.jb - j.ja) / L, at = (x) => j.ya + (x - j.x0) * (j.yb - j.ya) / L;
      pitBalls(q, { x0: j.x0 + 8, x1: j.x1 - 8 }, ga, 1, 14);
      // Polsterrand: links, unten, rechts (dick, bunt, dunkler Rand)
      const rim = [[j.x0, at(j.x0) + 6], [j.x0, ga(j.x0) + 4], [j.x1, ga(j.x1) + 4], [j.x1, at(j.x1) + 6]];
      stroke(q, rim, 19, LOOK.outline); stroke(q, rim, 14, '#ff7ac0'); stroke(q, rim, 4, 'rgba(255,255,255,0.6)', -2, -2);
      // Schild BALL PIT über der Mitte
      // signBelow: Schild unter dem Becken (über der Öffnung fliegen die Murmeln der Schanze)
      const cx = (j.x0 + j.x1) / 2, cy = j.signBelow ? ga(cx) + 44 : at(cx) + 52, sw = 190, sh = 50;
      q.save(); q.shadowColor = 'rgba(40,30,90,0.35)'; q.shadowBlur = 8; q.shadowOffsetY = 3;
      q.beginPath(); q.roundRect(cx - sw / 2, cy - sh / 2, sw, sh, 25); q.fillStyle = '#ffcf33'; q.fill(); q.restore();
      q.lineWidth = 4; q.strokeStyle = LOOK.outline; q.beginPath(); q.roundRect(cx - sw / 2, cy - sh / 2, sw, sh, 25); q.stroke();
      q.fillStyle = LOOK.outline; q.font = `900 30px ${S.font}`; q.textAlign = 'center'; q.textBaseline = 'middle';
      if ('letterSpacing' in q) q.letterSpacing = '3px';
      q.fillText('BALL PIT', cx + 2, cy + 2);
    }, 1, 0));
    g.drawImage(img, j.x0 - 20, top, w, h);
  }
  // ---- Trampolin (R7): Beine, bunter Rahmen und dunkle Matte; sq (0 bis 1) lässt die Matte kurz einfedern
  function tramp(g, t, sq) {
    // Optik ohne Kunststoff-Farben (Uhrwerk): Rahmen aus Messing; Themenwelt: eigene Farben (LOOK.tramp)
    const TT = LOOK && LOOK.tramp;
    const L = TT ? { outline: LOOK.outline, plastic: TT.cols } : !LOOK ? { outline: '#1d1830', plastic: ['#e8574a'] } : LOOK.plastic ? LOOK : { outline: '#2a1a0c', plastic: ['#d4a53a'] }, w = t.w, col = L.plastic[Math.floor(hash(Math.round(t.x), Math.round(t.y) + 9) * L.plastic.length)];
    g.save(); g.translate(t.x, t.y); g.rotate(t.a); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {                                          // Beine
      g.lineWidth = 9; g.strokeStyle = L.outline; g.beginPath(); g.moveTo(s * 0.36 * w, 10); g.lineTo(s * 0.44 * w, 34); g.stroke();
      g.lineWidth = 5; g.strokeStyle = TT ? TT.leg : '#9aa3c7'; g.beginPath(); g.moveTo(s * 0.36 * w, 10); g.lineTo(s * 0.44 * w, 34); g.stroke();
    }
    g.lineWidth = 15; g.strokeStyle = L.outline; g.beginPath(); g.moveTo(-w / 2, 9); g.lineTo(w / 2, 9); g.stroke();   // Rahmen
    g.lineWidth = 10; g.strokeStyle = col; g.beginPath(); g.moveTo(-w / 2, 9); g.lineTo(w / 2, 9); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.moveTo(-w / 2 + 3, 7); g.lineTo(w / 2 - 3, 7); g.stroke();
    const dip = 12 * sq;                                                // Matte
    g.lineWidth = 2 * t.rad + 3; g.strokeStyle = L.outline; g.beginPath(); g.moveTo(-w / 2 + 4, 1); g.quadraticCurveTo(0, 1 + 2 * dip, w / 2 - 4, 1); g.stroke();
    g.lineWidth = 2 * t.rad - 2; g.strokeStyle = TT ? TT.mat : '#3b4fb8'; g.beginPath(); g.moveTo(-w / 2 + 4, 1); g.quadraticCurveTo(0, 1 + 2 * dip, w / 2 - 4, 1); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = L.outline; g.beginPath(); g.arc(s * w / 2, 5, 8, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(s * w / 2, 5, 5, 0, TAU); g.fill(); }
    if (TT && TT.deco) TT.deco(g, w);
    g.restore();
  }
  /** Einfedern eines Trampolins aus den Ereignissen (Stoß in den letzten 0,3 s auf seiner Fläche), Seek-Regel. */
  function trampSquash(sim, t) {
    let sq = 0;
    const c = Math.cos(t.a), s = Math.sin(t.a);
    for (const e of sim.events) {
      if (!e || e.type !== 'tramp') continue;
      const age = sim.t - e.t;
      if (!(age >= 0 && age < 0.3)) continue;
      const dx = e.wx - t.x, dy = e.wy - t.y, u = dx * c + dy * s, n = -dx * s + dy * c;
      if (Math.abs(u) < t.w / 2 + 10 && Math.abs(n) < 50) sq = Math.max(sq, (1 - age / 0.3) * Math.min(1, 0.4 + e.p));
    }
    return sq;
  }
  function jailShape(g, j) {
    g.beginPath(); g.moveTo(j.x0, j.ya + 10); g.lineTo(j.x1, j.yb + 10); g.lineTo(j.x1, j.jb); g.lineTo(j.x0, j.ja); g.closePath();
  }
  /** Gefängnis im Uhrgehäuse (Bauplan B6, Fassung B, j.style 'clock'): Rückwand aus dunklem Holz mit Strichliste. */
  function clockJailBack(g, j) {
    const top = Math.min(j.ya, j.yb), bot = Math.max(j.ja, j.jb), w = j.x1 - j.x0;
    g.save(); jailShape(g, j); g.clip();
    const v = g.createLinearGradient(0, top, 0, bot);
    v.addColorStop(0, '#1c120a'); v.addColorStop(0.55, '#3a2616'); v.addColorStop(1, '#2a1a0e');
    g.fillStyle = v; g.fillRect(j.x0, top, w, bot - top + 20);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = j.x0 + 22; x < j.x1; x += 28) g.fillRect(x, top, 2, bot - top);          // Bretter
    // Strichliste an der Wand: vier Striche und einer quer
    const tx = j.x0 + w * 0.5 - 20, ty = bot - 64;
    g.strokeStyle = 'rgba(255,240,210,0.55)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < 4; i++) { g.moveTo(tx + i * 9, ty); g.lineTo(tx + i * 9 + 1, ty + 22); }
    g.moveTo(tx - 5, ty + 17); g.lineTo(tx + 33, ty + 5); g.stroke();
    const s = g.createLinearGradient(0, top, 0, top + 70);
    s.addColorStop(0, 'rgba(0,0,0,0.8)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(j.x0, top, w, 70);
    g.restore();
  }
  /** Fassung B, Vorderseite: Messingrahmen mit Nieten, drei schlanke Stäbe, Querband mit Vorhängeschloss, darunter ein
   *  Schild JAIL an zwei Ketten. */
  function clockJailFront(g, j, cache) {
    const top = Math.min(j.ya, j.yb) + 10, bot = Math.max(j.ja, j.jb) + 8, w = j.x1 - j.x0 + 24, h = bot - top + 78;
    const img = cache.front || (cache.front = layerImg(w, h, 2, (q) => {
      q.translate(12 - j.x0, -top);
      const L = j.x1 - j.x0, y0 = top, y1 = bot - 4, brass = '#e0b040';   // Messing; S.metal.accent ist im Uhrwerk rot
      // Stäbe
      for (let i = 1; i <= 3; i++) {
        const x = j.x0 + i * L / 4;
        q.save(); q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 5; q.shadowOffsetX = 2;
        stroke(q, [[x, y0], [x, y1]], 7, '#6a4a0c'); stroke(q, [[x, y0], [x, y1]], 4.5, brass); q.restore();
        stroke(q, [[x - 1.2, y0 + 4], [x - 1.2, y1 - 4]], 1.2, 'rgba(255,245,200,0.7)');
      }
      // Rahmen mit Nieten
      q.save(); q.shadowColor = 'rgba(0,0,0,0.55)'; q.shadowBlur = 8; q.shadowOffsetY = 3;
      q.lineWidth = 9; q.strokeStyle = '#6a4a0c'; q.beginPath(); q.roundRect(j.x0 + 3, y0, L - 6, y1 - y0, 10); q.stroke(); q.restore();
      q.lineWidth = 5.5; q.strokeStyle = brass; q.beginPath(); q.roundRect(j.x0 + 3, y0, L - 6, y1 - y0, 10); q.stroke();
      q.fillStyle = '#fff2c2';
      for (const [cx, cy] of [[j.x0 + 8, y0 + 5], [j.x1 - 8, y0 + 5], [j.x0 + 8, y1 - 5], [j.x1 - 8, y1 - 5]]) { q.beginPath(); q.arc(cx, cy, 2.6, 0, TAU); q.fill(); }
      // Querband und Vorhängeschloss
      const by = y0 + (y1 - y0) * 0.42, cx = (j.x0 + j.x1) / 2;
      stroke(q, [[j.x0 + 5, by], [j.x1 - 5, by]], 8, '#6a4a0c'); stroke(q, [[j.x0 + 5, by], [j.x1 - 5, by]], 5, brass);
      q.lineWidth = 4; q.strokeStyle = '#c9cfd4'; q.beginPath(); q.arc(cx, by + 8, 8, Math.PI, 0); q.stroke();
      q.fillStyle = '#e0b040'; q.beginPath(); q.roundRect(cx - 12, by + 8, 24, 20, 4); q.fill();
      q.lineWidth = 1.5; q.strokeStyle = '#6a4a0c'; q.stroke();
      q.fillStyle = '#3b2412'; q.beginPath(); q.arc(cx, by + 16, 3, 0, TAU); q.fill(); q.fillRect(cx - 1.2, by + 16, 2.4, 7);
      // Schild an zwei Ketten unter dem Boden
      const sy = y1 + 34, sw = Math.min(L - 14, 104), sh = 36;
      q.strokeStyle = '#9a7a2c'; q.lineWidth = 2.2; q.setLineDash([4, 3]); q.beginPath();
      q.moveTo(cx - sw / 2 + 10, y1 + 4); q.lineTo(cx - sw / 2 + 10, sy - sh / 2 + 2); q.moveTo(cx + sw / 2 - 10, y1 + 4); q.lineTo(cx + sw / 2 - 10, sy - sh / 2 + 2); q.stroke(); q.setLineDash([]);
      q.save(); q.translate(cx, sy); q.rotate(-0.04); q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 8; q.shadowOffsetY = 3;
      q.fillStyle = '#f4efe6'; q.beginPath(); q.roundRect(-sw / 2, -sh / 2, sw, sh, 7); q.fill(); q.restore();
      q.save(); q.translate(cx, sy); q.rotate(-0.04);
      q.lineWidth = 2.5; q.strokeStyle = '#1d1d22'; q.beginPath(); q.roundRect(-sw / 2 + 3, -sh / 2 + 3, sw - 6, sh - 6, 5); q.stroke();
      q.fillStyle = '#1d1d22'; q.font = `900 24px ${S.font}`; q.textAlign = 'center'; q.textBaseline = 'middle';
      if ('letterSpacing' in q) q.letterSpacing = '4px';
      q.fillText('JAIL', 2, 2); q.restore();
    }, 1, 0));
    g.drawImage(img, j.x0 - 12, top, w, h);
  }
  function jailBack(g, j) {
    if (LOOK && LOOK.jail) { LOOK.jail.back(g, j); return; }             // Themenwelt: eigenes Gefängnis
    if (LOOK && LOOK.plastic) { ballPitBack(g, j); return; }
    if (j.style === 'clock') { clockJailBack(g, j); return; }
    const top = Math.min(j.ya, j.yb), bot = Math.max(j.ja, j.jb), u = 56;
    g.save(); jailShape(g, j); g.clip();
    const v = g.createLinearGradient(0, top, 0, bot);
    v.addColorStop(0, '#15131a'); v.addColorStop(0.5, '#262230'); v.addColorStop(1, '#1b1822');
    g.fillStyle = v; g.fillRect(j.x0, top, j.x1 - j.x0, bot - top + 20);
    // Steinfugen: Reihen 0,55 u hoch, Stoßfugen versetzt
    for (let r = 0, y = bot; y > top; r++, y -= 0.55 * u) {
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(j.x0, y - 2, j.x1 - j.x0, 2.5);
      g.fillStyle = 'rgba(255,240,220,0.05)'; g.fillRect(j.x0, y + 0.5, j.x1 - j.x0, 1.5);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      for (let x = j.x0 + (r % 2) * 0.6 * u; x < j.x1; x += 1.2 * u) g.fillRect(x, y - 0.55 * u, 2.5, 0.55 * u);
    }
    // Schatten unter dem Boden
    const s = g.createLinearGradient(0, top, 0, top + 1.6 * u);
    s.addColorStop(0, 'rgba(0,0,0,0.75)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(j.x0, top, j.x1 - j.x0, 1.6 * u + Math.abs(j.yb - j.ya));
    g.restore();
    metalBar(g, j.x0, j.ja + 4, j.x1, j.jb + 4, 14);                    // Grund: Metallschiene
  }
  function jailFront(g, j, cache) {
    if (LOOK && LOOK.jail) { LOOK.jail.front(g, j, cache); return; }
    if (LOOK && LOOK.plastic) { ballPitFront(g, j, cache); return; }
    if (j.style === 'clock') { clockJailFront(g, j, cache); return; }
    const top = Math.min(j.ya, j.yb) + 10, bot = Math.max(j.ja, j.jb) + 8, w = j.x1 - j.x0 + 24, h = bot - top + 4;
    const img = cache.front || (cache.front = layerImg(w, h, 2, (q) => {
      q.translate(12 - j.x0, -top);
      const L = j.x1 - j.x0, at = (x) => j.ya + 10 + (x - j.x0) * (j.yb - j.ya) / L, gr = (x) => j.ja + (x - j.x0) * (j.jb - j.ja) / L;
      const n = Math.round(L / 52), barX = (i) => j.x0 + 10 + i * (L - 20) / n;
      for (let i = 0; i <= n; i++) {
        const x = barX(i);
        q.save(); q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 6; q.shadowOffsetX = 3; metalBar(q, x, at(x) - 2, x, gr(x) + 4, 7); q.restore();
      }
      // Querbänder: oben unter dem Boden und auf halber Höhe, Nieten an jedem Stab
      for (const f of [0.08, 0.55]) {
        const ya = at(j.x0) + (gr(j.x0) - at(j.x0)) * f, yb = at(j.x1) + (gr(j.x1) - at(j.x1)) * f;
        q.save(); q.shadowColor = 'rgba(0,0,0,0.5)'; q.shadowBlur = 6; q.shadowOffsetY = 3; metalBar(q, j.x0, ya, j.x1, yb, 10); q.restore();
        q.fillStyle = S.metal.dark;
        for (let i = 0; i <= n; i++) { const x = barX(i); q.beginPath(); q.arc(x, ya + (x - j.x0) * (yb - ya) / L, 3.2, 0, TAU); q.fill(); }
      }
      // Schild JAIL in der Mitte, eine Murmelbreite unter dem Boden
      const cx = (j.x0 + j.x1) / 2, cy = at(cx) + 56, sw = 150, sh = 54;
      q.save(); q.shadowColor = 'rgba(0,0,0,0.45)'; q.shadowBlur = 10; q.shadowOffsetY = 4;
      q.beginPath(); q.roundRect(cx - sw / 2, cy - sh / 2, sw, sh, 8); q.fillStyle = '#2a2f37'; q.fill(); q.restore();
      q.lineWidth = 3; q.strokeStyle = '#f2c230'; q.beginPath(); q.roundRect(cx - sw / 2 + 4, cy - sh / 2 + 4, sw - 8, sh - 8, 6); q.stroke();
      q.fillStyle = '#f4efe6'; q.font = `900 34px ${S.font}`; q.textAlign = 'center'; q.textBaseline = 'middle';
      if ('letterSpacing' in q) q.letterSpacing = '4px';
      q.fillText('JAIL', cx + 2, cy + 2);
    }, 1, 0));
    g.drawImage(img, j.x0 - 12, top, w, h);
  }
  /** Grube im Gesamtlevel, h = { type, p, cache } vom Painter: type 'crate' (OUT-Kiste), 'shaft' (Schacht), 'chasm'
   *  (Abgrund); front: der Teil vor den Murmeln. cache nimmt feste Zwischenbilder auf (hängen nur an der Grube). */
  function hole(g, h, front) {
    const p = h.p, c = h.cache || (h.cache = {});
    if (h.type === 'water') { if (front) waterFront(g, p); return; }
    if (h.type === 'crate') { if (LOOK && LOOK.crate) LOOK.crate(g, p, front); else (front ? crateFront : crateBack)(g, p); }   // Themenwelt: eigene Kiste
    else if (h.type === 'shaft') { if (h.style === 'ice') (front ? iceShaftFront : iceShaftBack)(g, p, c); else (front ? shaftFront : shaftBack)(g, p, c); }
    else (front ? chasmFront : chasmBack)(g, p, c, h.style === 'ice');
  }
  /** Wassergrube (B14, pit look 'water' / 'icewater'): vor den Murmeln nur die Oberfläche ab halber Tötungstiefe,
   *  durchsichtig und nach unten dichter; wer hineinfällt, taucht sichtbar ein. Das Becken mit Wellen zeichnet die
   *  Deko 'water' dahinter. Fest, ohne Zeit (Seek-Regel). */
  function waterFront(g, p) {
    if (p.look === 'lake') return;                                     // See der Eisscholle: Wasser zeichnet iceFront (F7)
    if (p.look === 'choc' || p.look === 'batter') { const d = p.depth / 0.9; chocFront(g, chocBowl(p.x0 - 4, p.x1 + 4, p.y0 + 0.4 * d, d), p.look === 'batter' ? BATTER : CHOC); return; }
    const y = p.y0 + 0.5 * p.depth, ice = p.look === 'icewater', gr = g.createLinearGradient(0, y, 0, p.y1);
    gr.addColorStop(0, ice ? 'rgba(150,215,245,0.3)' : 'rgba(84,152,166,0.3)');
    gr.addColorStop(1, ice ? 'rgba(18,48,90,0.85)' : 'rgba(14,40,46,0.85)');
    g.fillStyle = gr; g.fillRect(p.x0, y, p.x1 - p.x0, p.y1 - y);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(p.x0, y, p.x1 - p.x0, 2);
  }
  /** Teile vor den Murmeln (Gruben, Zulaufrinnen vorn) in eine durchsichtige Leinwand. */
  function paintFront(g, sim, st) {
    for (const p of st.pits) if (p.kill) killPit(g, p);
    for (const tr of st.tracks) if (tr.front) drawTrack(g, tr);
  }
  function hazard(g, x, y, w, h) {
    g.save();
    g.beginPath(); g.roundRect(x, y, w, h, Math.min(4, h / 3)); g.fillStyle = '#f2c230'; g.fill(); g.clip();
    g.fillStyle = '#1d1d1f';
    const s = h * 0.9;
    for (let k = -2 * h; k < w + 2 * h; k += s * 2) {
      g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.lineTo(x + k + h + s, y); g.lineTo(x + k + s, y + h); g.closePath(); g.fill();
    }
    g.restore();
  }
  function lamp(g, x, y, r, on) {
    const c = on === 'red' ? [255, 70, 50] : on === 'amber' ? [255, 190, 60] : [70, 230, 120];
    const halo = g.createRadialGradient(x, y, 0, x, y, r * 4.2);
    halo.addColorStop(0, `rgba(${c},0.55)`); halo.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 4.2, 0, TAU); g.fill();
    const LL = LOOK && LOOK.lamp;                                       // Themenwelt: Fassung um die Lampe
    if (LL) LL(g, x, y, r, false);
    const body = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.35, `rgb(${c})`); body.addColorStop(1, `rgb(${c.map((v) => v * 0.55 | 0)})`);
    g.fillStyle = body; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (LL) LL(g, x, y, r, true);
  }

  // ---------------------------------------------------------------- feste Bahnteile
  /** Holzbahn als Polylinie: Licht oben, Schatten unten (Richtung nach der Steilheit). */
  function woodTrack(g, pts, T, kind) {
    if (LOOK && LOOK.track) { LOOK.track(g, pts, T, kind); return; }      // Themenwelt: eigene Bahn
    if (LOOK && LOOK.plastic) { plasticTrack(g, pts, T, kind); return; }
    const t = kind === 'wall' ? { ...S.track, ...S.wall } : S.track;
    let vx = 0, vy = 0;
    for (let i = 1; i < pts.length; i++) { vx += Math.abs(pts[i][0] - pts[i - 1][0]); vy += Math.abs(pts[i][1] - pts[i - 1][1]); }
    const vert = vy > vx * 1.4, o = (d) => (vert ? [d, 0] : [0, d]);
    g.save();
    g.shadowColor = t.shadow; g.shadowBlur = T * 0.8; g.shadowOffsetX = T * 0.3; g.shadowOffsetY = T * 0.5;
    stroke(g, pts, T, t.base); g.restore();
    stroke(g, pts, T * 0.3, t.bottom, ...o(T * 0.35), 'butt');
    stroke(g, pts, T * 0.2, t.top, ...o(-T * 0.3), 'butt');
    if (kind !== 'wall') { g.save(); g.setLineDash([T * 4, T * 0.35, T * 1.7, T * 0.3]); stroke(g, pts, 1.3, t.grain, ...o(T * 0.04), 'butt'); g.restore(); }
  }
  function netTrack(g, pts, T) {
    stroke(g, pts, T * 0.5, 'rgba(40,25,12,0.8)');
    g.save(); g.setLineDash([3, 5]); stroke(g, pts, T * 1.6, 'rgba(210,180,130,0.5)'); g.restore();
    stroke(g, pts, 2, '#c9a46a');
  }
  function beltTrack(g, pts, T, pos) {
    stroke(g, pts, T + 4, '#2b2f35');
    stroke(g, pts, T, '#40464f');
    g.save(); g.setLineDash([T * 0.6, T * 0.9]); g.lineDashOffset = -(pos || 0); stroke(g, pts, T * 0.55, '#6a727d', 0, 0, 'butt'); g.restore();
    for (const p of [pts[0], pts[pts.length - 1]]) { g.fillStyle = S.metal.dark; g.beginPath(); g.arc(p[0], p[1], T * 0.7, 0, TAU); g.fill(); g.fillStyle = S.metal.accent; g.beginPath(); g.arc(p[0], p[1], T * 0.25, 0, TAU); g.fill(); }
  }
  /** Stift und Bumper in der Kinder-Optik: bunte Knöpfe mit dunklem Rand; Bumper als dicker Ring mit Stern. */
  function toyPeg(g, p) {
    const L = LOOK, col = L.plastic[Math.floor(hash(Math.round(p.x), Math.round(p.y) + 5) * L.plastic.length)];
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    g.fillStyle = L.outline; g.beginPath(); g.arc(p.x, p.y, p.rad + 2.5, 0, TAU); g.fill(); g.restore();
    const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.4, p.rad * 0.1, p.x, p.y, p.rad);
    gr.addColorStop(0, mixA(col, '#ffffff', 0.6)); gr.addColorStop(0.55, col); gr.addColorStop(1, mixA(col, '#000000', 0.25));
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill();
    if (p.kind === 'bumper') {
      g.lineWidth = p.rad * 0.22; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(p.x, p.y, p.rad * 0.66, 0, TAU); g.stroke();
      g.fillStyle = '#ffffff'; sparkle(g, p.x, p.y, p.rad * 0.38);
    }
  }
  function peg(g, p) {
    if (LOOK && LOOK.peg) { LOOK.peg(g, p); return; }                     // Themenwelt: eigene Stifte
    if (LOOK && LOOK.plastic) { toyPeg(g, p); return; }
    if (p.kind === 'bumper') {
      const gr = g.createRadialGradient(p.x - p.rad * 0.3, p.y - p.rad * 0.35, p.rad * 0.1, p.x, p.y, p.rad);
      gr.addColorStop(0, '#fff0d0'); gr.addColorStop(0.4, S.metal.accent); gr.addColorStop(1, '#7a5a16');
      g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill(); g.restore();
      g.lineWidth = p.rad * 0.18; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(p.x, p.y, p.rad * 0.62, 0, TAU); g.stroke();
      return;
    }
    g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 5; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    const gr = g.createRadialGradient(p.x - p.rad * 0.35, p.y - p.rad * 0.35, p.rad * 0.1, p.x, p.y, p.rad);
    gr.addColorStop(0, S.metal.light); gr.addColorStop(0.55, S.metal.base); gr.addColorStop(1, S.metal.dark);
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill(); g.restore();
  }
  function sign(g, s) {
    metalBar(g, s.x, s.y, s.x, s.y - s.h, 6);
    g.font = `900 ${s.size}px ${S.font}`;
    const w = g.measureText(s.text).width + s.size * 1.1, bh = s.size * 1.6, y = s.y - s.h - bh;
    g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
    g.beginPath(); g.roundRect(s.x - w / 2, y, w, bh, 7); g.fillStyle = S.metal.base; g.fill(); g.restore();
    g.lineWidth = 2.5; g.strokeStyle = S.metal.accent; g.stroke();
    g.save(); g.fillStyle = '#1b2129'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${s.size}px ${S.font}`; g.fillText(s.text, s.x, y + bh / 2 + 1); g.restore();
  }
  function metalBar(g, x1, y1, x2, y2, w) {
    stroke(g, [[x1, y1], [x2, y2]], w + 2, S.metal.dark);
    stroke(g, [[x1, y1], [x2, y2]], w, S.metal.base);
    stroke(g, [[x1, y1], [x2, y2]], Math.max(1, w * 0.35), S.metal.light, -w * 0.12, -w * 0.12);
  }

  /** Feste Teile einer Bahn in eine Leinwand (Ausgabeauflösung). */
  function paintStatic(g, sim, st, world) {
    const W = sim.W, H = sim.H;
    background(g, W, H, world);
    for (const p of st.pits) if (p.kill) shaft(g, p, H);
    for (const p of st.pits) { if (p.kill) continue; pit(g, p, H); if (p.stripes) hazard(g, p.x0 + 8, Math.min(p.y1, H) - 22, p.x1 - p.x0 - 16, 14); }
    for (const tr of st.tracks) if (!tr.front && tr.kind !== 'belt') drawTrack(g, tr);
    for (const p of st.pegs) peg(g, p);
    for (const s of st.signs) sign(g, s);
  }
  function drawTrack(g, tr, beltPos) {
    if (tr.kind === 'net') netTrack(g, tr.pts, tr.w);
    else if (tr.kind === 'belt') beltTrack(g, tr.pts, tr.w, beltPos);
    else woodTrack(g, tr.pts, tr.w, tr.kind);
  }

  // ---------------------------------------------------------------- bewegte Teile
  function capsule(g, s, w, color) { stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], w, color); }
  function metalShapes(g, b, o = {}) {
    for (const s of b.shapes) capsule(g, s, 2 * s.rad + 2, S.metal.dark);
    for (const s of b.shapes) capsule(g, s, 2 * s.rad, o.base || S.metal.base);
    for (const s of b.shapes) if (s.rad > 2.5) stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], Math.max(1, s.rad * 0.55), S.metal.light, -s.rad * 0.25, -s.rad * 0.3);
  }
  /** Zahnrad (wheel mit gear, Murmel-Liga): dieselbe Form wie in der Physik (Scheibe mit Radius hubR, Zähne als Stege
   *  bis R), gezeichnet als Rad eines Uhrwerks mit Kranz, fünf Durchbrüchen und Lagerstein. Das Licht kommt fest von
   *  links oben, nur Durchbrüche und Zähne drehen mit dem Körper (Seek-Regel: alles aus der Lage des Körpers). */
  function gearWheel(g, el) {
    const b = el.bodies[0], [hub, ...teeth] = b.shapes, x = b.x, y = b.y, R0 = hub.rad, rot = b.a;
    for (const s of teeth) capsule(g, s, 2 * s.rad + 4, S.metal.dark);
    for (const s of teeth) capsule(g, s, 2 * s.rad, S.metal.base);
    for (const s of teeth) stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], Math.max(1, s.rad * 0.55), S.metal.light, -s.rad * 0.25, -s.rad * 0.3);
    const sp = 5, r1 = R0 * 0.36, r2 = R0 * 0.74, gap = 0.2;
    g.save();
    g.beginPath(); g.arc(x, y, R0, 0, TAU);
    for (let i = 0; i < sp; i++) {
      const a0 = rot + i * TAU / sp + gap, a1 = rot + (i + 1) * TAU / sp - gap;
      g.moveTo(x + Math.cos(a0) * r2, y + Math.sin(a0) * r2);
      g.arc(x, y, r2, a0, a1); g.arc(x, y, r1, a1, a0, true); g.closePath();
    }
    const gr = g.createRadialGradient(x - R0 * 0.35, y - R0 * 0.4, R0 * 0.1, x, y, R0 * 1.05);
    gr.addColorStop(0, S.metal.light); gr.addColorStop(0.45, S.metal.base); gr.addColorStop(1, S.metal.dark);
    g.shadowColor = S.track.shadow; g.shadowBlur = 14; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
    g.fillStyle = gr; g.fill('evenodd');
    g.restore();
    g.lineWidth = 3; g.strokeStyle = S.metal.dark; g.beginPath(); g.arc(x, y, R0, 0, TAU); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R0 * 0.86, 0, TAU); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = S.metal.light; g.beginPath(); g.arc(x, y, R0 - 5, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
    // Nieten am Kranz zwischen den Zähnen
    g.fillStyle = S.metal.dark;
    for (let i = 0; i < teeth.length; i++) { const a = rot + (i + 0.5) * TAU / teeth.length; g.beginPath(); g.arc(x + Math.cos(a) * R0 * 0.93, y + Math.sin(a) * R0 * 0.93, 2.6, 0, TAU); g.fill(); }
    hubDot(g, x, y, R0 * 0.17);
  }
  /** Feine Fassung der Uhrwerk-Teile (Bauplan B7, parts 'fine'): nur Zeichnung, die Form der Physik bleibt.
   *  Wahl über das Level (parts) oder für eine Vorschau über den Parameter parts ('fine' oder 'plain'). */
  function fineParts(sim) { const p = sim.cfg && sim.cfg.parts; return p ? p === 'fine' : !!sim.level && sim.level.parts === 'fine'; }   // alte Rennen haben kein Level
  /** Roter Lagerstein in Messingfassung. */
  function jewel(g, x, y, r) {
    hubDot(g, x, y, r);
    const gr = g.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.05, x, y, r * 0.62);
    gr.addColorStop(0, '#ffd0d0'); gr.addColorStop(0.45, '#e03048'); gr.addColorStop(1, '#7a1024');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.22, r * 0.14, 0, TAU); g.fill();
  }
  /** Drehkreuz, feine Fassung: Arme mit Manschette und Knauf, Nabe als Messingscheibe mit Nieten und Lagerstein. Die
   *  Nabe bleibt so klein, dass eine Murmel im Winkel zweier Arme sie nicht berührt. */
  function fineTurnstile(g, el, sim) {
    for (const b of el.bodies) {
      metalShapes(g, b);
      const rad = b.shapes[0].rad, hubR = Math.max(rad + 3, (rad + sim.r) * 1.414 - sim.r - 1);
      for (const s of b.shapes) {
        const dx = s.wbx - s.wax, dy = s.wby - s.way, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        const band = (k, w) => {
          const cx = s.wax + ux * L * k, cy = s.way + uy * L * k;
          g.lineCap = 'butt';
          g.lineWidth = 2 * rad + 5; g.strokeStyle = S.metal.dark; g.beginPath(); g.moveTo(cx - ux * (w + 1.5), cy - uy * (w + 1.5)); g.lineTo(cx + ux * (w + 1.5), cy + uy * (w + 1.5)); g.stroke();
          g.lineWidth = 2 * rad + 2; g.strokeStyle = '#e0b040'; g.beginPath(); g.moveTo(cx - ux * w, cy - uy * w); g.lineTo(cx + ux * w, cy + uy * w); g.stroke();
          g.lineWidth = 2; g.strokeStyle = 'rgba(255,245,200,0.75)'; g.beginPath(); g.moveTo(cx - ux * w - uy * -rad * 0.5, cy - uy * w + ux * -rad * 0.5); g.lineTo(cx + ux * w - uy * -rad * 0.5, cy + uy * w + ux * -rad * 0.5); g.stroke();
        };
        band(0.42, 3.5); band(0.86, 2.5);
        hubDot(g, s.wbx, s.wby, rad + 1.2);
      }
      // Nabe
      g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
      g.fillStyle = S.metal.dark; g.beginPath(); g.arc(b.x, b.y, hubR + 1.5, 0, TAU); g.fill(); g.restore();
      const gr = g.createRadialGradient(b.x - hubR * 0.35, b.y - hubR * 0.4, hubR * 0.1, b.x, b.y, hubR);
      gr.addColorStop(0, '#fff2c2'); gr.addColorStop(0.5, '#e0b040'); gr.addColorStop(1, '#8a6a1c');
      g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, hubR, 0, TAU); g.fill();
      g.fillStyle = '#6a4a0c';
      const n = b.shapes.length;
      for (let i = 0; i < n; i++) { const a = b.a + (i + 0.5) * TAU / n; g.beginPath(); g.arc(b.x + Math.cos(a) * hubR * 0.68, b.y + Math.sin(a) * hubR * 0.68, 1.9, 0, TAU); g.fill(); }
      jewel(g, b.x, b.y, hubR * 0.42);
    }
  }
  /** Zahnrad, feine Fassung: zusätzlich helle Zahnköpfe, Minutenstriche am Kranz, Schrauben auf den Speichen und ein
   *  Lagerstein in der Mitte. */
  function fineGear(g, el) {
    gearWheel(g, el);
    const b = el.bodies[0], [hub, ...teeth] = b.shapes, x = b.x, y = b.y, R0 = hub.rad, rot = b.a;
    for (const s of teeth) {
      const dx = s.wbx - s.wax, dy = s.wby - s.way, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      stroke(g, [[s.wbx - ux * 10, s.wby - uy * 10], [s.wbx, s.wby]], 2 * s.rad - 3, '#f0c860');
      stroke(g, [[s.wbx - ux * 2, s.wby - uy * 2], [s.wbx, s.wby]], Math.max(2, s.rad * 0.7), 'rgba(255,248,214,0.85)', -s.rad * 0.2, -s.rad * 0.25);
    }
    g.save(); g.strokeStyle = 'rgba(40,24,6,0.75)'; g.lineCap = 'butt';
    for (let i = 0; i < 60; i++) {
      const a = rot + i * TAU / 60, big = i % 5 === 0, r0 = R0 * (big ? 0.88 : 0.91), r1 = R0 * 0.965;
      g.lineWidth = big ? 2.4 : 1.2; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke();
    }
    g.restore();
    for (let i = 0; i < 5; i++) {
      const a = rot + i * TAU / 5, sx = x + Math.cos(a) * R0 * 0.55, sy = y + Math.sin(a) * R0 * 0.55;
      g.fillStyle = '#6a4a0c'; g.beginPath(); g.arc(sx, sy, 5, 0, TAU); g.fill();
      g.fillStyle = '#f0c860'; g.beginPath(); g.arc(sx, sy, 3.8, 0, TAU); g.fill();
      g.strokeStyle = '#6a4a0c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx - Math.cos(a + 0.8) * 3.2, sy - Math.sin(a + 0.8) * 3.2); g.lineTo(sx + Math.cos(a + 0.8) * 3.2, sy + Math.sin(a + 0.8) * 3.2); g.stroke();
    }
    jewel(g, x, y, R0 * 0.22);
  }
  function hubDot(g, x, y, r) {
    g.fillStyle = S.metal.dark; g.beginPath(); g.arc(x, y, r * 1.15, 0, TAU); g.fill();
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gr.addColorStop(0, '#fff2c2'); gr.addColorStop(0.5, S.metal.accent); gr.addColorStop(1, '#8a6a1c');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function woodShapes(g, b, danger, plank) {
    for (const s of b.shapes) {
      // Planke: so lang wie ihr Abstand, mit kleiner Fuge zur nächsten (sonst sähe die Brücke aus wie eine Bahn)
      const dx = s.wbx - s.wax, dy = s.wby - s.way, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), h = 2 * s.rad, w = plank ? len - 3 : len + h;
      g.save(); g.translate((s.wax + s.wbx) / 2, (s.way + s.wby) / 2); g.rotate(ang);
      g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = h * 0.8; g.shadowOffsetX = h * 0.3; g.shadowOffsetY = h * 0.5;
      g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.min(4, h / 3)); g.fillStyle = S.track.base; g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.min(4, h / 3)); g.clip();
      g.fillStyle = S.track.top; g.fillRect(-w / 2, -h / 2, w, h * 0.26);
      g.fillStyle = S.track.bottom; g.fillRect(-w / 2, h * 0.2, w, h * 0.3);
      g.strokeStyle = S.track.grain; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(-w / 2, 0); g.bezierCurveTo(-w / 6, -h * 0.1, w / 6, h * 0.1, w / 2, 0); g.stroke();
      if (plank) { g.fillStyle = 'rgba(70,40,15,0.55)'; for (const x of [-w / 2 + 4, w / 2 - 4]) { g.beginPath(); g.arc(x, -h * 0.05, 1.6, 0, TAU); g.fill(); } }
      g.restore();
      if (danger > 0) {
        g.save(); g.shadowColor = 'rgba(255,70,50,0.95)'; g.shadowBlur = 16 * danger;
        g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.min(4, h / 3)); g.lineWidth = 3; g.strokeStyle = `rgba(255,90,70,${0.95 * danger})`; g.stroke(); g.restore();
      }
      g.restore();
    }
  }

  /** Ein bewegtes Element zeichnen (Bahnzeit rt, Videozeit t). */
  /** Kuckuck-Türchen (Murmel-Liga T2): je Stelle ein Türchen in der Rückwand. Alles aus dem Zustand des Bausteins und
   *  der Zeit: zu, Ansage (wackelt, ein Spalt geht auf), offen mit Kuckuck, schlafend (z Z) nach dem letzten Fang. */
  function cuckooDoors(g, el, rt, r) {
    const d = 2 * r, w = 1.5 * d, h = 1.7 * d, n = el.order.length, armed = el.t0 >= 0;
    const asleep = armed && el.heldRid < 0 && (el.closedAt >= 0 || el.count >= el.max);
    const ph = armed ? (el.tau(rt) - el.t0 - el.phase) / el.period : -1, kf = Math.floor(ph), since = (ph - kf) * el.period, toNext = el.period - since;
    el.spots.forEach(([x, y], i) => {
      let open = 0, shake = 0;
      if (el.heldRid >= 0 && el.heldSpot === i) open = 1;
      else if (armed && !asleep) {
        if (kf >= 0 && el.order[kf % n] === i && since < el.open) open = Math.min(1, since / 0.08) * Math.min(1, (el.open - since) / 0.15);
        else if (el.order[(kf + 1) % n] === i && toNext < el.warn) { shake = Math.sin(rt * 46) * 3; open = 0.14 * (1 - toNext / el.warn); }
      }
      const cy = y - 0.25 * d, x0 = x - w / 2 + shake, y0 = cy - h / 2, arch = w / 2;
      const frame = () => { g.beginPath(); g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + arch); g.arc(x0 + w / 2, y0 + arch, arch, Math.PI, 0); g.lineTo(x0 + w, y0 + h); g.closePath(); };
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
      frame(); g.fillStyle = '#160c06'; g.fill();
      g.restore();
      g.save(); frame(); g.clip();
      // Kuckuck im Dunkeln: Kopf, Auge, Schnabel, Kamm
      if (open > 0.2) {
        const s = Math.min(1, (open - 0.2) / 0.5), bx = x0 + w / 2, by = cy + 0.12 * d + (1 - s) * 0.5 * d, R = 0.78 * r * (0.6 + 0.4 * s);
        g.fillStyle = '#d0392b'; g.beginPath(); g.ellipse(bx - R * 0.1, by - R * 0.95, R * 0.28, R * 0.42, -0.3, 0, TAU); g.fill();
        const gr = g.createRadialGradient(bx - R * 0.3, by - R * 0.35, R * 0.1, bx, by, R);
        gr.addColorStop(0, '#fff3a8'); gr.addColorStop(0.6, '#f2c230'); gr.addColorStop(1, '#b8860b');
        g.fillStyle = gr; g.beginPath(); g.arc(bx, by, R, 0, TAU); g.fill();
        g.fillStyle = '#f08a1c'; g.beginPath(); g.moveTo(bx + R * 0.1, by + R * 0.05); g.lineTo(bx + R * 0.1, by + R * 0.62); g.lineTo(bx + R * 0.95, by + R * 0.5); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + R * 0.1, by - R * 0.3, R * 0.3, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(bx + R * 0.18, by - R * 0.26, R * 0.15, 0, TAU); g.fill();
      }
      // Flügel der Tür: schieben sich zur Seite
      const leaf = (w / 2) * (1 - open), wood = g.createLinearGradient(x0, 0, x0 + w, 0);
      wood.addColorStop(0, '#9a6a36'); wood.addColorStop(0.5, '#cf9a5e'); wood.addColorStop(1, '#9a6a36');
      g.fillStyle = wood; g.fillRect(x0, y0, leaf, h); g.fillRect(x0 + w - leaf, y0, leaf, h);
      g.strokeStyle = '#5a3a1c'; g.lineWidth = 2.5; g.beginPath();
      g.moveTo(x0 + leaf, y0); g.lineTo(x0 + leaf, y0 + h); g.moveTo(x0 + w - leaf, y0); g.lineTo(x0 + w - leaf, y0 + h);
      for (const q of [0.35, 0.7]) { g.moveTo(x0, y0 + h * q); g.lineTo(x0 + leaf, y0 + h * q); g.moveTo(x0 + w - leaf, y0 + h * q); g.lineTo(x0 + w, y0 + h * q); }
      g.stroke();
      if (leaf > 12) { g.fillStyle = S.metal.accent; for (const kx of [x0 + leaf - 9, x0 + w - leaf + 9]) { g.beginPath(); g.arc(kx, cy + 0.1 * d, 3.6, 0, TAU); g.fill(); } }
      g.restore();
      frame(); g.lineWidth = 5; g.strokeStyle = S.metal.accent; g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = '#6a4a0c'; g.stroke();
      // Dach-Schmuck: kleines Blatt aus Messing über dem Bogen; schlafend: z Z
      hubDot(g, x0 + w / 2, y0 - 3, 5);
      if (asleep) text(g, 'z Z', x0 + w * 0.62, y0 - 12, 26, { weight: 900, color: '#cfe8ff', alpha: 0.9 });
      else if (shake) text(g, '!', x0 + w / 2, y0 - 16, 40, { weight: 900, align: 'center', color: '#ffd24a', outline: true });
    });
  }
  /** STICKY (U1): rosa Kaugummi auf der Bahn, mit Klecksen und Glanz; von jeder Murmel darauf zieht ein Faden zur Bahn.
   *  Kleckse aus der Hash-Funktion über die Lage, Fäden aus dem Zustand der Murmeln (Seek-Regel). */
  function stickyGum(g, el, sim) {
    const dx = el.bx - el.ax, dy = el.by - el.ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = uy, ny = -ux, off = el.lim - sim.r - 16;
    const P = (s, h) => [el.ax + ux * s + nx * (off + h), el.ay + uy * s + ny * (off + h)];
    g.save(); g.lineCap = 'round';
    stroke(g, [P(0, 0), P(L, 0)], 26, '#8a2f62'); stroke(g, [P(0, 1), P(L, 1)], 21, '#f06aa8');
    for (let s = 14, i = 0; s < L - 8; s += 26, i++) {
      const R = 9 + 8 * hash(Math.round(el.ax) + i, 3), [cx, cy] = P(s, 5 + 4 * hash(i, Math.round(el.ay)));
      g.fillStyle = '#8a2f62'; g.beginPath(); g.arc(cx, cy, R + 2.5, 0, TAU); g.fill();
      g.fillStyle = '#f582b6'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(cx - R * 0.3, cy - R * 0.35, R * 0.32, R * 0.18, -0.5, 0, TAU); g.fill();
    }
    // Tropfen an der Unterseite
    for (let i = 0; i < 3; i++) { const s = L * (0.2 + 0.3 * i), [qx, qy] = P(s, -14); g.fillStyle = '#f06aa8'; g.beginPath(); g.ellipse(qx, qy + 6, 5, 9 + 4 * hash(i, 7), 0, 0, TAU); g.fill(); }
    // Fäden zu den Murmeln auf dem Fleck
    for (const u of sim.runners) {
      const m = u.pm;
      if (!m.active || !m.collide || !el.on(m.x, m.y)) continue;
      const s = Math.max(6, Math.min(L - 6, (m.x - el.ax) * ux + (m.y - el.ay) * uy));
      for (const d of [-9, 9]) { const [qx, qy] = P(s + d - 6 * Math.sign(m.vx || 1), 6); g.lineWidth = 4; g.strokeStyle = '#f582b6'; g.beginPath(); g.moveTo(qx, qy); g.lineTo(m.x + d * 0.6, m.y + sim.r * 0.55); g.stroke(); }
    }
    g.restore();
  }
  /** Comic-Wort: springt auf, steigt und blendet aus (q von 0 bis 1). */
  function popWord(g, word, x, y, sz, q, rot, color) {
    const k = q < 0.2 ? 0.6 + 2.5 * q : 1.1 - 0.1 * q, s = sz * k;
    g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = 1 - q * q;
    g.font = `900 ${s.toFixed(1)}px ${S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = s * 0.24; g.strokeStyle = (LOOK && LOOK.outline) || '#1d1830'; g.strokeText(word, 0, 0);
    g.fillStyle = color; g.fillText(word, 0, 0); g.restore();
  }
  /** J3 CUCKOO! (Gags): Bei jedem zweiten Schlag ruft der Kuckuck aus seiner Tür, auch wenn er nichts fängt. Aus dem
   *  Takt des Greifers gerechnet (Seek-Regel); nach dem Fang schläft er und ruft nicht mehr. */
  function cuckooCall(g, el, rt, r) {
    if (el.t0 < 0 || el.closedAt >= 0 || el.count >= el.max) return;
    const ph = (el.tau(rt) - el.t0 - el.phase) / el.period, kf = Math.floor(ph), since = (ph - kf) * el.period;
    if (kf < 0 || kf % 2 !== 0 || since > 0.8) return;
    const [x, y] = el.spots[el.order[kf % el.order.length]], q = since / 0.8;
    popWord(g, 'CUCKOO!', x, y - 4.6 * r - 16 * q, r * 0.95, q, -0.1, '#fff3a8');
  }
  /** J4 Comic-Wörter (Gags): Bei rund jedem achten harten Treffer auf ein Teil der Bahn springt ein Wort der Welt auf
   *  (im Uhrwerk TICK, TOCK, CLANK, BONK). Aus den Ereignissen der Simulation, Auswahl über die Hash-Funktion. */
  function comicWords(g, sim, v, words) {
    const now = sim.t, r = sim.r;
    for (const e of sim.events) {
      if (!e || e.wx === undefined || e.type !== 'hit_track' || e.p < 0.5) continue;
      const age = now - e.t;
      if (!(age >= 0 && age < 0.6) || hash(e.seq, 11) >= 0.125) continue;
      if (e.wx < v.x0 - 100 || e.wx > v.x1 + 100 || e.wy < v.y0 - 100 || e.wy > v.y1 + 100) continue;
      const q = age / 0.6, word = words[Math.floor(hash(e.seq, 2) * words.length) % words.length];
      popWord(g, word, e.wx + (hash(e.seq, 9) - 0.5) * r, e.wy - r * 1.9 - 34 * q, r * 0.9, q, (hash(e.seq, 5) - 0.5) * 0.5, '#ffe14d');
    }
  }
  /** J2 PHEW!: Schweißtropfen an der Stirn und ein kleines Wort, das aufsteigt (Alter in Sekunden, 0 bis 1,2). */
  function phew(g, x, y, r, age) {
    const q = Math.min(1, age / 1.2), a = q < 0.12 ? q / 0.12 : 1 - Math.max(0, (q - 0.65) / 0.35);
    g.save(); g.globalAlpha = a;
    const dx = x + r * 0.98, dy = y - r * 0.7 + r * 0.9 * q, s = r * 0.26;
    g.fillStyle = '#8fd8ff'; g.strokeStyle = '#1b3a5c'; g.lineWidth = Math.max(1, r * 0.06);
    g.beginPath(); g.moveTo(dx, dy - s * 1.6); g.quadraticCurveTo(dx + s * 1.15, dy + s * 0.2, dx, dy + s); g.quadraticCurveTo(dx - s * 1.15, dy + s * 0.2, dx, dy - s * 1.6); g.fill(); g.stroke();
    g.restore();
    popWord(g, 'PHEW!', x, y - r * 1.9 - 18 * q, r * 0.8, Math.min(1, q * 0.9), -0.12, '#bfe9ff');
  }
  /** MYSTERY BOX (Murmel-Liga T4): goldene Kiste mit Fragezeichen, schwebt leicht auf und ab. Nach dem Auslösen platzt
   *  sie in Konfetti und ist weg. Alles aus Zustand und Zeit. */
  function mysteryBox(g, el, rt, r) {
    if (el.firedAt >= 0) { if (rt - el.firedAt < 1.4) confettiBurst(g, el.x, el.y, rt - el.firedAt, 31 + el.id); return; }
    const s = 1.25 * r, x = el.x, y = el.y + Math.sin(rt * 2.6) * 6, tilt = Math.sin(rt * 1.7) * 0.06;
    g.save(); g.translate(x, y); g.rotate(tilt);
    g.shadowColor = 'rgba(255,214,102,0.55)'; g.shadowBlur = 26;
    const gr = g.createLinearGradient(-s, -s, s, s); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.5, '#f2b632'); gr.addColorStop(1, '#b8780c');
    g.fillStyle = gr; g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, s * 0.28); g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 4; g.strokeStyle = '#6a4a0c'; g.stroke();
    g.fillStyle = '#6a4a0c'; for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(cx * s * 0.72, cy * s * 0.72, 3.2, 0, TAU); g.fill(); }
    g.restore();
    text(g, '?', x, y + s * 0.5, s * 1.5, { weight: 900, align: 'center', color: '#fff8dc', outline: true });
  }
  /** Goldenes Rohr (Murmel-Liga T2, mode 'carry'): dunkles Inneres, Messingrand, Ringe an beiden Enden, Lampe am
   *  Eingang (grün = offen, rot = gerade benutzt). Die Murmel fährt sichtbar darin. */
  function tubeGrabber(g, el, rt) {
    const pts = el.spots, w = 74, ready = el.heldRid < 0 && rt >= el.readyAt, a = pts[0], z = pts[pts.length - 1];
    g.save(); g.lineJoin = 'round';
    stroke(g, pts, w + 12, '#6a4a0c'); stroke(g, pts, w + 6, '#e0b040'); stroke(g, pts, w - 6, '#1c150a');
    stroke(g, pts, 5, 'rgba(255,240,190,0.55)', -w * 0.5 - 0.5, 0);
    for (const [px, py] of [a, z]) { g.lineWidth = 9; g.strokeStyle = '#f2cf6a'; g.beginPath(); g.arc(px, py, w / 2 + 3, 0, TAU); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#6a4a0c'; g.beginPath(); g.arc(px, py, w / 2 + 8, 0, TAU); g.stroke(); }
    g.restore();
    lamp(g, a[0], a[1] - w / 2 - 22, 7, ready ? 'green' : 'red');
  }
  // ---------------------------------------------------------------- Greifer in vielen Gesichtern (Charge B, Welle 2)
  // Alles aus Bauwerten, dem Zustand des Greifers (t0, Takt, heldRid, heldT, heldSpot, readyAt, count, closedAt) und der
  // Lage der gepackten Murmel (Seek-Regel). Der Kopf fährt zwischen den Stellen im Takt: Nach dem Zugriff hebt er sich,
  // fährt zur nächsten Stelle und senkt sich in den letzten warn Sekunden davor (das ist die Ansage).
  const smooth01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  /** Takt eines Greifers (mode 'out'): Stelle jetzt, nächste Stelle, Zeit seit dem Zugriff, schlafend. */
  function grabClock(el, rt) {
    const n = el.order.length, armed = el.t0 >= 0, asleep = armed && el.heldRid < 0 && (el.closedAt >= 0 || el.count >= el.max);
    const ph = armed ? (el.tau(rt) - el.t0 - el.phase) / el.period : -1, kf = Math.floor(ph), since = (ph - kf) * el.period;
    const at = (k) => el.order[((k % n) + n) % n];
    return { armed, asleep, kf, since, toNext: el.period - since, cur: at(kf), nxt: at(kf + 1) };
  }
  /** Lage des Kopfs (x, Tiefe 0 bis 1) nach dem Takt; nach dem Loslassen gleitet er 0,6 s zurück in den Takt. */
  function grabHead(el, rt, noBack = false) {
    const c = grabClock(el, rt), P = el.period, A = el.spots[c.cur], B = el.spots[c.nxt];
    let x = A[0], y = A[1], depth = 0;
    if (!c.armed) return { x: el.spots[el.order[0]][0], y: el.spots[el.order[0]][1], depth: 0, c };
    if (c.asleep) return { x: A[0], y: A[1], depth: 0, c };
    const u0 = 0.22 * P, u1 = P - el.warn, f = smooth01((c.since - u0) / Math.max(0.05, u1 - u0));
    x = A[0] + (B[0] - A[0]) * f; y = A[1] + (B[1] - A[1]) * f;
    depth = c.since < u0 ? 1 - smooth01(c.since / u0) : c.toNext < el.warn ? smooth01(1 - c.toNext / el.warn) : 0;
    const relT = el.heldT >= 0 ? el.heldT + el.dur + (el.away ? el.awayDur : 0) : -9;
    if (!noBack && el.heldRid < 0 && rt - relT < 0.6 && el.away) {
      const q = smooth01((rt - relT) / 0.6), [rx, ry] = el.awayAt(el.heldSpot, 1);
      return { x: rx + (x - rx) * q, y: ry + (y - ry) * q, depth: depth * q, c, back: true };
    }
    return { x, y, depth, c };
  }
  const heldMarble = (el, sim) => (el.heldRid >= 0 ? sim.runners.find((u) => u.rid === el.heldRid) : null);

  /** THE CLAW: Schiene mit Laufkatze, Seil, Greifer mit drei Fingern; oben rechts die Preiskiste. */
  function clawGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, L = el.look, [xa, xb, yr] = L.rail, H = grabHead(el, rt), u = heldMarble(el, sim);
    // Preiskiste
    const [px, py] = L.prize;
    g.save(); g.fillStyle = '#5a1f3a'; g.beginPath(); g.roundRect(px - 1.0 * d, py - 0.2 * d, 2.0 * d, 1.5 * d, 8); g.fill();
    g.fillStyle = '#e84a7f'; g.beginPath(); g.roundRect(px - 0.92 * d, py - 0.12 * d, 1.84 * d, 0.5 * d, 6); g.fill(); g.restore();
    text(g, 'PRIZES', px, py + 0.95 * d, r * 0.55, { weight: 900, align: 'center', color: '#ffe3f0', outline: true });
    // Schiene
    stroke(g, [[xa, yr], [xb, yr]], 14, '#2a2f36'); stroke(g, [[xa, yr], [xb, yr]], 8, '#c9d2d9'); stroke(g, [[xa, yr - 2], [xb, yr - 2]], 2, '#ffffff');
    // Kopf: gepackt → über der Murmel; sonst nach dem Takt
    let hx = H.x, hy;
    const low = H.y - 0.9 * r, high = yr + 1.6 * d;
    if (u) { hx = u.pm.x; hy = u.pm.y - 1.25 * r; } else hy = high + (low - high) * H.depth;
    // Laufkatze und Seil
    g.save(); g.fillStyle = '#e8c048'; g.beginPath(); g.roundRect(hx - 0.55 * d, yr - 0.32 * d, 1.1 * d, 0.5 * d, 6); g.fill();
    g.lineWidth = 2; g.strokeStyle = '#6a4a0c'; g.stroke(); g.restore();
    stroke(g, [[hx, yr + 0.18 * d], [hx, hy - 0.45 * d]], 4, '#3a3f45');
    // Greifer: Nabe und drei Finger; offen beim Senken, zu beim Tragen
    const open = u ? 0.15 : 0.25 + 0.65 * H.depth, fl = 1.25 * r;
    g.save(); g.translate(hx, hy);
    for (const s of [-1, 0, 1]) {
      const a = PI_2 + s * (0.25 + 0.55 * open);
      const kx = Math.cos(a) * fl, ky = Math.sin(a) * fl;
      stroke(g, [[0, -0.1 * r], [kx, ky], [kx - s * 0.4 * r, ky + 0.55 * r]], 10, '#3a3f45'); stroke(g, [[0, -0.1 * r], [kx, ky], [kx - s * 0.4 * r, ky + 0.55 * r]], 5, '#c9d2d9');
    }
    g.fillStyle = '#e8c048'; g.beginPath(); g.arc(0, -0.35 * r, 0.62 * r, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#6a4a0c'; g.stroke();
    g.restore();
    lamp(g, hx, yr - 0.32 * d - 10, 5, H.c.asleep ? 'red' : H.c.toNext < el.warn && Math.floor(rt * 10) % 2 ? 'amber' : 'green');
    if (H.c.asleep && !u) text(g, 'z Z', hx + 0.5 * d, yr - 0.5 * d, 24, { weight: 900, color: '#cfe8ff', alpha: 0.9 });
  }

  /** UFO: Untertasse mit Kuppel und Lichtern; vor dem Zugriff wird der Lichtkegel heller, beim Tragen hell und fest. */
  function ufoGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, H = grabHead(el, rt, true), u = heldMarble(el, sim), hov = el.look.hover;
    const bob = Math.sin(rt * 2.4) * 5, ux = u ? el.spots[el.heldSpot][0] : H.x, uy = (u ? el.spots[el.heldSpot][1] : H.y) - hov + bob - (H.c.asleep ? 0.8 * d : 0);
    // Lichtkegel
    const beam = u ? 1 : H.c.asleep ? 0 : H.depth;
    if (beam > 0.05) {
      const ty = u ? Math.max(u.pm.y + r, uy + d) : uy + hov + 0.6 * d, w0 = 0.55 * d, w1 = 1.4 * d;
      const gr = g.createLinearGradient(0, uy, 0, ty); gr.addColorStop(0, `rgba(170,255,200,${0.55 * beam})`); gr.addColorStop(1, `rgba(170,255,200,${0.12 * beam})`);
      g.save(); g.fillStyle = gr; g.beginPath(); g.moveTo(ux - w0, uy + 0.2 * d); g.lineTo(ux + w0, uy + 0.2 * d); g.lineTo(ux + w1, ty); g.lineTo(ux - w1, ty); g.closePath(); g.fill(); g.restore();
    }
    // Untertasse
    g.save(); g.translate(ux, uy); g.scale(1.3, 1.3);
    const dome = g.createRadialGradient(-0.15 * d, -0.45 * d, 2, 0, -0.3 * d, 0.6 * d); dome.addColorStop(0, '#e8fbff'); dome.addColorStop(1, 'rgba(120,200,230,0.75)');
    g.fillStyle = dome; g.beginPath(); g.ellipse(0, -0.2 * d, 0.55 * d, 0.5 * d, 0, Math.PI, 0); g.fill();
    // Kleiner Pilot: grünes Köpfchen mit zwei Augen
    g.fillStyle = '#7ad66a'; g.beginPath(); g.arc(0, -0.38 * d, 0.2 * d, 0, TAU); g.fill();
    g.fillStyle = '#111'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.08 * d, -0.4 * d, 0.045 * d, 0, TAU); g.fill(); }
    const body = g.createLinearGradient(0, -0.25 * d, 0, 0.25 * d); body.addColorStop(0, '#dfe6ec'); body.addColorStop(1, '#6d7a86');
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, 1.15 * d, 0.3 * d, 0, 0, TAU); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#3a434c'; g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = rt * 3 + i * TAU / 6, lx = Math.cos(a) * 0.85 * d, on = Math.sin(a) > -0.2;
      if (!on) continue;
      g.fillStyle = H.c.asleep ? '#7b7f86' : i % 2 ? '#ffd24a' : '#7cf0ff'; g.beginPath(); g.arc(lx, 0.08 * d, 0.08 * d, 0, TAU); g.fill();
    }
    g.restore();
    if (H.c.asleep && !u) text(g, 'z Z', ux + 0.9 * d, uy - 0.5 * d, 24, { weight: 900, color: '#cfe8ff', alpha: 0.9 });
  }

  /** VACUUM: Maschine oben in der Ecke mit Anzeige, Schlauch zur Düse; vor dem Zugriff ziehen Luftstriche zur Düse. */
  function vacuumGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, [mx, my] = el.look.mach, H = grabHead(el, rt), u = heldMarble(el, sim);
    const s = u ? el.spots[el.heldSpot] : [H.x, H.y], nx = s[0], ny = s[1] - (1.3 - 0.75 * (u ? 1 : H.depth)) * d;
    // Schlauch: weicher Bogen von der Maschine zur Düse, Rillen quer
    const c1 = [mx, my + 2.2 * d], c2 = [nx, ny - 2.4 * d], pts = [];
    for (let i = 0; i <= 24; i++) { const q = i / 24, a = (1 - q) ** 3, b = 3 * (1 - q) ** 2 * q, cc = 3 * (1 - q) * q * q, e = q ** 3; pts.push([a * mx + b * c1[0] + cc * c2[0] + e * nx, a * (my + 0.9 * d) + b * c1[1] + cc * c2[1] + e * ny]); }
    stroke(g, pts, 30, '#2b3a46'); stroke(g, pts, 22, '#5d7a8c');
    g.save(); g.strokeStyle = 'rgba(20,30,38,0.6)'; g.lineWidth = 2;
    for (let i = 1; i < pts.length - 1; i += 2) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, qx = -dy / L * 11, qy = dx / L * 11, [cx, cy] = pts[i]; g.beginPath(); g.moveTo(cx - qx, cy - qy); g.lineTo(cx + qx, cy + qy); g.stroke(); }
    g.restore();
    // Düse
    g.save(); g.translate(nx, ny); g.scale(1.5, 1.5); g.fillStyle = '#2b3a46'; g.beginPath(); g.moveTo(-0.32 * d, -0.2 * d); g.lineTo(0.32 * d, -0.2 * d); g.lineTo(0.6 * d, 0.35 * d); g.lineTo(-0.6 * d, 0.35 * d); g.closePath(); g.fill();
    g.fillStyle = '#e8c048'; g.fillRect(-0.62 * d, 0.3 * d, 1.24 * d, 0.1 * d); g.restore();
    if (!H.c.asleep && !u && H.depth > 0.1) {
      g.save(); g.strokeStyle = `rgba(220,240,255,${0.5 * H.depth})`; g.lineWidth = 3;
      for (let i = 0; i < 5; i++) { const q = (rt * 2.5 + hash(i, el.id)) % 1, a = Math.PI * (0.15 + 0.7 * hash(i, 3)), R = (1.6 - 1.1 * q) * d; g.beginPath(); g.moveTo(nx + Math.cos(a) * R, ny + 0.4 * d + Math.sin(a) * R * 0.6); g.lineTo(nx + Math.cos(a) * (R - 0.3 * d), ny + 0.4 * d + Math.sin(a) * (R - 0.3 * d) * 0.6); g.stroke(); }
      g.restore();
    }
    // Maschine
    g.save(); g.translate(mx, my); g.scale(1.35, 1.35); g.translate(-mx, -my); g.fillStyle = '#c23b3b'; g.beginPath(); g.roundRect(mx - 1.1 * d, my - 0.4 * d, 2.2 * d, 1.5 * d, 12); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#5a1414'; g.stroke();
    g.fillStyle = '#f5f0e6'; g.beginPath(); g.arc(mx - 0.45 * d, my + 0.3 * d, 0.32 * d, 0, TAU); g.fill();
    const needle = -2.4 + (u ? 1.8 : H.c.asleep ? 0 : 1.4 * H.depth); g.strokeStyle = '#1b1b1b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx - 0.45 * d, my + 0.3 * d); g.lineTo(mx - 0.45 * d + Math.cos(needle) * 0.26 * d, my + 0.3 * d + Math.sin(needle) * 0.26 * d); g.stroke();
    g.restore();
    lamp(g, mx + 0.74 * d, my + 0.14 * d, 7, H.c.asleep ? 'red' : 'green');
    text(g, 'VAC', mx + 0.6 * d, my + 1.0 * d, r * 0.68, { weight: 900, align: 'center', color: '#fff3e0' });
  }

  /** Maul an einer festen Stelle (Truhe oder Frosch): zu, Ansage (wackelt, Spalt), offen, schnappt; danach Bäuerchen. */
  function mouthGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, c = grabClock(el, rt), n = el.order.length;
    el.spots.forEach(([x, y], i) => {
      let open = 0, shake = 0;
      const mine = el.heldRid >= 0 && el.heldSpot === i;
      if (mine) open = Math.max(0, 1 - (rt - el.heldT) / el.dur) * 0.9 + 0.1;
      else if (c.armed && !c.asleep) {
        if (c.kf >= 0 && el.order[((c.kf % n) + n) % n] === i && c.since < el.open) open = Math.min(1, c.since / 0.06) * Math.min(1, (el.open - c.since) / 0.12);
        else if (c.nxt === i && c.toNext < el.warn) { shake = Math.sin(rt * 46) * 2.5; open = 0.35 * (1 - c.toNext / el.warn); }
      }
      const burp = el.heldSpot === i && el.heldT >= 0 && !mine ? rt - el.heldT - el.dur : -1;
      if (el.skin === 'chest') chestFace(g, x + shake, y - 0.15 * d, d, open, c.asleep && !mine, rt, burp);
      else frogFace(g, x + shake, y - 0.75 * d, d, open, c.asleep && !mine, rt, burp, mine ? heldMarble(el, sim) : null);
    });
  }
  function chestFace(g, x, y, d, open, asleep, rt, burp) {
    const w = 2.1 * d, h = 1.1 * d, lid = open * 0.95;
    g.save(); g.translate(x, y);
    // Kasten
    const wood = g.createLinearGradient(0, -h / 2, 0, h / 2); wood.addColorStop(0, '#a8692e'); wood.addColorStop(1, '#6b3f17');
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, h / 2 + 4, w * 0.55, 8, 0, 0, TAU); g.fill();
    g.fillStyle = wood; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3d2208'; g.stroke();
    g.fillStyle = '#e0b040'; for (const s of [-1, 1]) g.fillRect(s * w * 0.32 - 5, -h / 2, 10, h);
    // Inneres mit Zähnen, wenn offen
    if (lid > 0.05) {
      g.fillStyle = '#2a0c0c'; g.beginPath(); g.ellipse(0, -h / 2, w * 0.44, h * 0.55 * lid, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#fff6e0'; for (let k = 0; k < 5; k++) { const tx = -w * 0.36 + k * w * 0.18; g.beginPath(); g.moveTo(tx, -h / 2); g.lineTo(tx + w * 0.09, -h / 2); g.lineTo(tx + w * 0.045, -h / 2 - h * 0.22 * lid); g.closePath(); g.fill(); }
    }
    // Deckel klappt nach hinten auf
    g.save(); g.translate(0, -h / 2); g.scale(1, Math.max(0.12, 1 - lid * 1.6));
    g.fillStyle = '#b8783a'; g.beginPath(); g.roundRect(-w / 2 - 3, -h * 0.42, w + 6, h * 0.42, [12, 12, 2, 2]); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3d2208'; g.stroke();
    g.restore();
    // Augen am Kasten
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * w * 0.16, -h * 0.05, d * 0.13, asleep ? d * 0.02 : d * 0.15, 0, 0, TAU); g.fill();
      if (!asleep) { g.fillStyle = '#111'; g.beginPath(); g.arc(s * w * 0.16 + 2, -h * 0.02, d * 0.06, 0, TAU); g.fill(); }
    }
    g.fillStyle = '#e0b040'; g.beginPath(); g.roundRect(-8, h * 0.12, 16, 18, 4); g.fill();
    g.restore();
    if (asleep) text(g, 'z Z', x + w * 0.45, y - h, 24, { weight: 900, color: '#cfe8ff', alpha: 0.9 });
    if (burp >= 0 && burp < 1.3) { const q = burp / 1.3; feather(g, x + 0.3 * d * Math.sin(q * 6), y - h - 0.9 * d * q, d * 0.42, 1 - q * q, q * 2.4); }
  }
  function feather(g, x, y, s, a, rot) {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot);
    g.fillStyle = '#f7f2ea'; g.beginPath(); g.ellipse(0, 0, s * 0.28, s, 0, 0, TAU); g.fill();
    g.strokeStyle = '#a89a86'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s * 1.2); g.stroke(); g.restore();
  }
  function frogFace(g, x, y, d, open, asleep, rt, burp, held) {
    const w = 1.9 * d, h = 1.2 * d;
    // Zunge zur gepackten Murmel (zieht sie heran)
    if (held) { stroke(g, [[x, y + 0.12 * d], [held.pm.x, held.pm.y]], 12, '#b0284a'); stroke(g, [[x, y + 0.12 * d], [held.pm.x, held.pm.y]], 7, '#ff6f91'); }
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(40,120,60,0.55)'; g.beginPath(); g.ellipse(0, h * 0.62, w * 0.8, h * 0.22, 0, 0, TAU); g.fill();    // Seerose
    const body = g.createRadialGradient(-w * 0.15, -h * 0.2, 4, 0, 0, w * 0.7); body.addColorStop(0, '#9be36a'); body.addColorStop(1, '#3f8f2c');
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#1f4f16'; g.stroke();
    // Maul: Linie, die sich öffnet
    const m = open * h * 0.32;
    g.fillStyle = '#5a1020'; g.beginPath(); g.ellipse(0, h * 0.12, w * 0.32, Math.max(2, m), 0, 0, TAU); g.fill();
    if (m > 4) { g.fillStyle = '#ff6f91'; g.beginPath(); g.ellipse(0, h * 0.12 + m * 0.4, w * 0.16, m * 0.45, 0, 0, TAU); g.fill(); }
    // Augen oben auf dem Kopf
    for (const s of [-1, 1]) {
      g.fillStyle = body; g.beginPath(); g.arc(s * w * 0.24, -h * 0.42, d * 0.2, 0, TAU); g.fill(); g.strokeStyle = '#1f4f16'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * w * 0.24, -h * 0.44, d * 0.13, asleep ? d * 0.02 : d * 0.14, 0, 0, TAU); g.fill();
      if (!asleep) { g.fillStyle = '#111'; g.beginPath(); g.arc(s * w * 0.24 + 2, -h * 0.42, d * 0.065, 0, TAU); g.fill(); }
    }
    g.restore();
    if (asleep) text(g, 'z Z', x + w * 0.5, y - h * 0.8, 24, { weight: 900, color: '#cfe8ff', alpha: 0.9 });
    if (burp >= 0 && burp < 1.3) {
      const q = burp / 1.3; g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#d8f6ff'; g.lineWidth = 3; g.fillStyle = 'rgba(200,240,255,0.25)';
      g.beginPath(); g.arc(x + 0.2 * d * Math.sin(q * 5), y - h * 0.6 - d * q, d * (0.18 + 0.12 * q), 0, TAU); g.fill(); g.stroke(); g.restore();
    }
  }

  /** Greifer zum Tragen (mode 'carry'): Kran mit weißem Handschuh, Haken am Seil, Glasrohr, Leiter, Schlange. */
  function carryHead(el, sim, rt) {
    const u = heldMarble(el, sim), end = el.spots[el.spots.length - 1];
    if (u) return { x: u.pm.x, y: u.pm.y, held: true };
    if (rt < el.readyAt && el.cool > 0) { const q = 1 - (el.readyAt - rt) / el.cool, [x, y] = el.at(1 - smooth01(q)); return { x, y, back: true }; }
    return { x: el.spots[0][0], y: el.spots[0][1], ready: true, end };
  }
  function craneGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, [x0, x1, py] = el.look.rail, H = carryHead(el, sim, rt), hy = H.y - (H.held ? 0.55 * r : 0.4 * r);
    // Goldene Laufschiene mit Fachwerk, an beiden Enden ein Lager
    stroke(g, [[x0, py], [x1, py]], 18, '#6a4a0c'); stroke(g, [[x0, py], [x1, py]], 12, '#f2c440'); stroke(g, [[x0, py - 3], [x1, py - 3]], 2.5, '#fff2b0');
    g.save(); g.strokeStyle = '#b8901c'; g.lineWidth = 2; g.beginPath();
    for (let x = x0 + 20; x < x1 - 20; x += 40) { g.moveTo(x, py - 6); g.lineTo(x + 20, py + 6); } g.stroke(); g.restore();
    for (const x of [x0, x1]) hubDot(g, x, py, 10);
    // Laufkatze, goldener Teleskoparm, großer weißer Handschuh
    g.fillStyle = '#f2c440'; g.beginPath(); g.roundRect(H.x - 0.5 * d, py - 0.3 * d, 1.0 * d, 0.6 * d, 8); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#6a4a0c'; g.stroke();
    const top = py + 0.3 * d, bot = hy - 1.0 * r;
    if (bot > top) { stroke(g, [[H.x, top], [H.x, bot]], 12, '#6a4a0c'); stroke(g, [[H.x, top], [H.x, bot]], 7, '#f2c440'); for (let y = top + 14; y < bot; y += 22) stroke(g, [[H.x - 7, y], [H.x + 7, y]], 3, '#b8901c'); }
    glove(g, H.x, hy, r * 1.7, H.held);
    lamp(g, H.x, py - 0.3 * d - 10, 6, H.ready ? 'green' : 'red');
  }
  function glove(g, x, y, r, closed) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2a2a'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-0.55 * r, -0.75 * r, 1.1 * r, 0.75 * r, 8); g.fill(); g.stroke();
    for (const s of [-1, 1]) {
      const a = PI_2 + s * (closed ? 0.25 : 0.6);
      g.beginPath(); g.ellipse(Math.cos(a) * 0.55 * r, Math.sin(a) * 0.3 * r, 0.22 * r, 0.42 * r, a - PI_2, 0, TAU); g.fill(); g.stroke();
    }
    g.fillStyle = '#f2c440'; g.fillRect(-0.6 * r, -0.95 * r, 1.2 * r, 0.25 * r);
    g.restore();
  }
  function hookGrabber(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, yc = el.look.cable, red = el.look.red, H = carryHead(el, sim, rt);
    const hy = H.held ? H.y - 1.1 * r : H.y - 1.5 * r;
    // Seil quer über die Etappe: nur der erste Haken trägt es (look.wire)
    if (el.look.wire) {
      const [wx0, wx1] = el.look.wire;
      stroke(g, [[wx0, yc], [wx1, yc]], 5, '#3a3f45'); stroke(g, [[wx0, yc - 1], [wx1, yc - 1]], 2, '#9aa4ad');
      for (const x of [wx0, wx1]) hubDot(g, x, yc, 10);
    }
    stroke(g, [[H.x, yc], [H.x, hy - 0.5 * r]], 3, '#3a3f45');
    g.fillStyle = red ? '#d83a3a' : '#e8c048'; g.beginPath(); g.roundRect(H.x - 0.5 * r, yc - 0.4 * r, 1.0 * r, 0.8 * r, 5); g.fill(); g.lineWidth = 2; g.strokeStyle = '#3a2a08'; g.stroke();
    g.save(); g.lineCap = 'round';
    for (const [w, c] of [[13, '#2a2f36'], [8, red ? '#e04848' : '#c9d2d9']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(H.x, hy - 0.5 * r); g.lineTo(H.x, hy + 0.3 * r); g.arc(H.x - 0.55 * r, hy + 0.3 * r, 0.55 * r, 0, Math.PI * 0.95); g.stroke(); }
    g.restore();
  }
  function glassGrabber(g, el, sim, rt) {
    const pts = el.spots, w = 68, ready = el.heldRid < 0 && rt >= el.readyAt, a = pts[0], z = pts[pts.length - 1];
    g.save(); g.lineJoin = 'round';
    stroke(g, pts, w + 8, 'rgba(225,242,250,0.55)'); stroke(g, pts, w, 'rgba(160,215,235,0.16)');
    stroke(g, pts, 4, 'rgba(255,255,255,0.7)', -w * 0.32, -w * 0.12);
    for (const [px, py] of [a, z]) { g.lineWidth = 8; g.strokeStyle = '#a8743e'; g.beginPath(); g.arc(px, py, w / 2 + 2, 0, TAU); g.stroke(); }
    g.restore();
    lamp(g, a[0], a[1] - w / 2 - 20, 6, ready ? 'green' : 'red');
    const col = el.note === 'bad' ? '#ffb3c8' : '#fff1a8';
    text(g, el.label, z[0], z[1] - w / 2 - 14, 20, { weight: 900, align: 'center', color: col, outline: true, max: 230 });
  }
  function ladderGrabber(g, el, sim, rt) {
    const [a, , z] = el.spots, ready = el.heldRid < 0 && rt >= el.readyAt, dx = z[0] - a[0], dy = z[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 22, ny = dx / L * 22;
    for (const s of [-1, 1]) { stroke(g, [[a[0] + s * nx, a[1] + s * ny], [z[0] + s * nx, z[1] + s * ny]], 9, '#7a5a10'); stroke(g, [[a[0] + s * nx, a[1] + s * ny], [z[0] + s * nx, z[1] + s * ny]], 5, '#f2c440'); }
    for (let q = 0.06; q < 1; q += 0.11) { const x = a[0] + dx * q, y = a[1] + dy * q; stroke(g, [[x - nx, y - ny], [x + nx, y + ny]], 5, '#f2c440'); }
    lamp(g, a[0] + nx * 1.6, a[1] + ny * 1.6 - 20, 5, ready ? 'green' : 'red');
  }
  function snakeGrabber(g, el, sim, rt) {
    const pts = el.spots, r = sim.r, ready = el.heldRid < 0 && rt >= el.readyAt, head = pts[0], tail = pts[pts.length - 1];
    // Körper als weiche Kurve mit leichter Welle
    const body = [];
    for (let i = 0; i <= 30; i++) { const q = i / 30, [x, y] = el.at(q), w = Math.sin(q * Math.PI * 3 + rt * 2) * 10 * Math.sin(q * Math.PI); body.push([x + w, y]); }
    stroke(g, body, 34, '#8a2f62'); stroke(g, body, 26, '#f06aa8');
    g.save(); g.fillStyle = '#ffd1e6'; for (let i = 2; i < 29; i += 3) { const [x, y] = body[i]; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } g.restore();
    stroke(g, [body[29], [tail[0], tail[1] + 6]], 10, '#f06aa8');
    // Kopf am Eingang: Maul offen, wenn bereit
    g.save(); g.translate(head[0], head[1] - 0.2 * r);
    g.fillStyle = '#f06aa8'; g.beginPath(); g.ellipse(0, 0, 1.0 * r, 0.8 * r, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a2f62'; g.stroke();
    if (ready) { g.fillStyle = '#4a0d26'; g.beginPath(); g.ellipse(0, 0.25 * r, 0.55 * r, 0.32 * r, 0, 0, TAU); g.fill(); }
    for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.38 * r, -0.4 * r, 0.24 * r, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(s * 0.38 * r + 2, -0.38 * r, 0.11 * r, 0, TAU); g.fill(); }
    g.restore();
  }
  /** Verteiler für die Gesichter der Greifer. */
  function ligaGrabber(g, el, sim, rt) {
    switch (el.skin) {
      case 'claw': clawGrabber(g, el, sim, rt); return true;
      case 'ufo': ufoGrabber(g, el, sim, rt); return true;
      case 'vacuum': vacuumGrabber(g, el, sim, rt); return true;
      case 'chest': case 'frog': mouthGrabber(g, el, sim, rt); return true;
      case 'crane': craneGrabber(g, el, sim, rt); return true;
      case 'hook': hookGrabber(g, el, sim, rt); return true;
      case 'glass': glassGrabber(g, el, sim, rt); return true;
      case 'ladder': ladderGrabber(g, el, sim, rt); return true;
      case 'snake': snakeGrabber(g, el, sim, rt); return true;
      default: return false;
    }
  }

  /** Gondel-Arten des Riesenrads (Murmel-Liga, Designbuch 5.4): Falltür gelb-schwarz mit Lämpchen (offen: zwei
   *  hängende Klappen), Trampolin orange mit Federn, Gold mit Stern. Alles aus der Lage der Gondel und der Zeit. */
  function cupKind(g, b, base, lips, el, rt) {
    const ax = base.wax, ay = base.way, bx = base.wbx, by = base.wby, mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay);
    if (b.kind === 'gold') {
      stroke(g, [[ax, ay], [bx, by]], 18, '#7a5a10'); stroke(g, [[ax, ay], [bx, by]], 12, '#f2c440'); stroke(g, [[ax, ay - 3], [bx, by - 3]], 3, '#fff2b0');
      for (const s of lips) { stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], 14, '#7a5a10'); stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], 9, '#f2c440'); }
      g.save(); g.translate(mx, my + 18); g.fillStyle = '#ffe27a'; g.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(r * Math.cos(a), r * Math.sin(a)); }
      g.closePath(); g.fill(); g.restore();
      return;
    }
    metalShapes(g, { shapes: lips });
    if (b.kind === 'tramp') {
      stroke(g, [[ax, ay], [bx, by]], 16, '#7a3a10'); stroke(g, [[ax, ay], [bx, by]], 10, '#ff9a3c');
      g.save(); g.strokeStyle = '#d9dde2'; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i <= 8; i++) { const u = i / 8; g.lineTo(ax + (bx - ax) * u, ay + (by - ay) * u + (i % 2 ? 16 : 9)); }
      g.stroke(); g.restore();
      return;
    }
    // Falltür: zwei Klappen (eigene Körper, ihre Lage kommt aus der Zeit), schwarz mit gelben Streifen; kurz vor dem
    // Öffnen blinkt das Lämpchen
    for (const f of b.flaps || []) {
      const s = f.shapes[0], fx = s.wax, fy = s.way, len = Math.hypot(s.wbx - fx, s.wby - fy);
      g.save(); g.translate(fx, fy); g.rotate(Math.atan2(s.wby - fy, s.wbx - fx));
      g.beginPath(); g.roundRect(0, -7, len, 14, 5); g.fillStyle = '#1e1e1e'; g.fill(); g.clip();
      g.strokeStyle = '#f2c440'; g.lineWidth = 6; g.beginPath();
      for (let x = -14; x < len + 14; x += 16) { g.moveTo(x, 9); g.lineTo(x + 10, -9); }
      g.stroke(); g.restore();
      hubDot(g, fx, fy, 4);
    }
    const open = el.trapOpen ? el.trapOpen(b.a0, rt) : 0, soon = !open && el.trapOpen && el.trapOpen(b.a0, rt + 0.45) > 0;
    lamp(g, b.x, b.y + 16, 5, open > 0 ? 'red' : soon && Math.floor(rt * 10) % 2 ? 'red' : 'amber');
  }
  /** T3 Zonen (Murmel-Liga): Farbe je Art nach Designbuch 5.5 (Rosa klebt, Hellblau rutscht, Orange federt, Violett
   *  ändert die Schwerkraft, Pfeile beschleunigen). Alles aus Bauwerten, Zeit und dem Zustand der Murmeln (Seek-Regel). */
  function areaZone(g, el, sim, rt) {
    const r = sim.r, on = el.isOn(rt), x0 = el.x0, y0 = el.y0, x1 = el.x1, y1 = el.y1, w = x1 - x0, h = y1 - y0, s = el.surf;
    const round = (fill, line, dash) => {
      g.save(); g.beginPath();
      if (el.R !== undefined) g.arc(el.cx, el.cy, el.R, 0, TAU); else g.roundRect(x0, y0, w, h, 18);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (line) { g.setLineDash(dash || []); g.lineWidth = 3; g.strokeStyle = line; g.stroke(); }
      g.restore();
    };
    switch (el.kind) {
      case 'sticky': {
        if (s) {
          // Streifen auf der Bahn: wie der Kaugummi in CLOCK TOWER (Kleckse, Tropfen, Fäden zu den Murmeln darauf)
          const [[ax, ay], [bx, by]] = s, L = Math.hypot(bx - ax, by - ay);
          stickyGum(g, { ax, ay, bx, by, lim: r + 10 + 14, on: (x, y) => { const t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L); return t >= 0 && t <= 1 && x > x0 && x < x1 && y > y0 && y < y1; } }, sim);
          return;
        }
        if (el.R === undefined) {
          // Rechteck ohne Bahn (zum Beispiel ein Fach): rosa Masse mit Blasen, Fäden zu den Murmeln darin
          g.save(); g.beginPath(); g.roundRect(x0 + 4, y0, w - 8, h, 12); g.fillStyle = alpha('#f06aa8', 0.32); g.fill();
          g.lineWidth = 3; g.strokeStyle = alpha('#8a2f62', 0.8); g.stroke();
          for (let i = 0; i < 9; i++) { const q = (rt * 0.25 + hash(el.id, i)) % 1, px = x0 + 14 + (w - 28) * hash(i, el.id + 3), py = y1 - 10 - (h - 20) * q;
            g.fillStyle = `rgba(255,170,210,${0.55 * (1 - q)})`; g.beginPath(); g.arc(px, py, 4 + 5 * hash(i, 9), 0, TAU); g.fill(); }
          g.lineWidth = 3; g.strokeStyle = '#f582b6';
          for (const u of sim.runners) { const m = u.pm; if (!m.active || !m.collide || m.area !== el.z) continue;
            for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx < 0 ? x0 + 6 : x1 - 6, m.y - 14); g.lineTo(m.x + sx * r * 0.7, m.y); g.stroke(); } }
          g.restore();
          return;
        }
        // Klecks um einen Nagel: rosa Kreis mit dunklem Rand, Glanz und zwei Tropfen; Fäden zu den Murmeln darin
        const cx = el.cx, cy = el.cy, R = el.R * 0.78;
        g.save();
        g.fillStyle = '#8a2f62'; g.beginPath(); g.arc(cx, cy, R + 3, 0, TAU); g.fill();
        g.fillStyle = '#f06aa8'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
        for (let i = 0; i < 5; i++) { const a = TAU * hash(el.id, i), q = R * (0.55 + 0.25 * hash(i, el.id)); g.fillStyle = '#f582b6'; g.beginPath(); g.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, R * 0.34, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.4, R * 0.3, R * 0.16, -0.5, 0, TAU); g.fill();
        for (const k of [-0.35, 0.3]) { g.fillStyle = '#f06aa8'; g.beginPath(); g.ellipse(cx + k * R, cy + R * 0.95, 4.5, 8 + 5 * hash(el.id, k > 0 ? 3 : 4), 0, 0, TAU); g.fill(); }
        g.lineWidth = 3.5; g.strokeStyle = '#f582b6';
        for (const u of sim.runners) {
          const m = u.pm;
          if (!m.active || !m.collide || m.area !== el.z) continue;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(m.x, m.y); g.stroke();
        }
        g.restore();
        return;
      }
      case 'ice': {
        // Hellblauer Schimmer über dem Bereich, auf der Bahn eine glänzende Eisschicht mit Lichtkanten und Glitzern
        round(alpha('#9fdcff', 0.07), null);
        if (s) {
          stroke(g, s, 22, 'rgba(150,215,250,0.85)', 0, -4); stroke(g, s, 6, 'rgba(240,252,255,0.9)', 0, -12);
          for (let i = 0; i < s.length - 1; i++) {
            const [ax, ay] = s[i], [bx, by] = s[i + 1], L = Math.hypot(bx - ax, by - ay);
            for (let q = 30; q < L; q += 70) {
              const u = q / L, px = ax + (bx - ax) * u, py = ay + (by - ay) * u - 10, tw = 0.5 + 0.5 * Math.sin(rt * 3 + q * 0.07 + i);
              g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * tw})`; g.beginPath(); g.arc(px, py, 2 + 2 * tw, 0, TAU); g.fill();
            }
          }
        }
        return;
      }
      case 'rubber': {
        // Orange federt: getönter Raum mit gestricheltem Rand und kleinen Federn an den Ecken
        round(alpha('#ff9a3c', 0.08), alpha('#ffb15c', 0.75), [14, 10]);
        g.save(); g.strokeStyle = '#ffb15c'; g.lineWidth = 3;
        for (const [px, py, sx] of [[x0 + 16, y0 + 16, 1], [x1 - 16, y0 + 16, -1]]) {
          g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(px + sx * (i % 2 ? 9 : 0), py + i * 6); g.stroke();
        }
        g.restore();
        return;
      }
      case 'speed': {
        // Pfeilstreifen auf der Bahn: gelbe Winkel laufen langsam in Fahrtrichtung. Ohne Bahn (Fach, Schacht): mitten
        // durch den Bereich in Pfeilrichtung
        let ln = s, lift = 14;
        if (!ln) {
          const ux0 = Math.cos(el.ang), uy0 = Math.sin(el.ang), half = Math.abs(ux0) * w / 2 + Math.abs(uy0) * h / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          ln = [[mx - ux0 * half, my - uy0 * half], [mx + ux0 * half, my + uy0 * half]]; lift = 0;
        }
        const [[ax, ay], [bx, by]] = ln, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = uy, ny = -ux;
        stroke(g, [[ax + nx * lift, ay + ny * lift], [bx + nx * lift, by + ny * lift]], 26, 'rgba(40,30,10,0.55)');
        const step = 46, off = ((rt * 90) % step + step) % step;
        g.save(); g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let q = off; q < L - 10; q += step) {
          const px = ax + ux * q + nx * lift, py = ay + uy * q + ny * lift, k = 0.55 + 0.45 * Math.sin((q - off) / L * PI_2 * 0.5);
          g.strokeStyle = `rgba(255,${180 + 50 * k | 0},40,${0.7 + 0.3 * k})`;
          g.beginPath(); g.moveTo(px - ux * 10 + nx * 9, py - uy * 10 + ny * 9); g.lineTo(px + ux * 6, py + uy * 6); g.lineTo(px - ux * 10 - nx * 9, py - uy * 10 - ny * 9); g.stroke();
        }
        g.restore();
        return;
      }
      case 'moon': {
        // Violett: weicher Schleier mit Sternen, die langsam funkeln
        const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, alpha('#a07bff', 0.16)); gr.addColorStop(1, alpha('#6a3fd8', 0.06));
        round(gr, alpha('#b99bff', 0.6), [10, 12]);
        for (let i = 0; i < 26; i++) {
          const px = x0 + 20 + (w - 40) * hash(i, 17), py = y0 + 20 + (h - 40) * hash(i, 29), tw = 0.5 + 0.5 * Math.sin(rt * 1.7 + i * 2.3);
          g.fillStyle = `rgba(230,220,255,${0.25 + 0.55 * tw})`; g.beginPath(); g.arc(px, py, 1.6 + 1.6 * tw, 0, TAU); g.fill();
        }
        return;
      }
      case 'blower': {
        // Gitter mit Düsen am Boden; an: Luftstreifen steigen auf; Lampe grün, vor dem Aussetzen blinkt sie rot
        const warn = el.warnAt ? el.warnAt(rt) : 0, gy = y1;
        g.save();
        g.fillStyle = '#2a3238'; g.fillRect(x0 - 6, gy, w + 12, 16);
        g.strokeStyle = '#8f9ba3'; g.lineWidth = 3; for (let x = x0; x <= x1; x += 18) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy + 16); g.stroke(); }
        if (on) {
          for (let i = 0; i < 9; i++) {
            const px = x0 + 14 + (w - 28) * (i + 0.5) / 9, ph = (rt * 1.6 + hash(i, 5)) % 1, top = gy - (gy - y0) * ph;
            g.strokeStyle = `rgba(210,240,255,${0.32 * (1 - ph)})`; g.lineWidth = 5;
            g.beginPath(); g.moveTo(px + 6 * Math.sin(rt * 5 + i), top + 70); g.lineTo(px + 6 * Math.sin(rt * 5 + i + 1), top); g.stroke();
          }
        }
        g.restore();
        const blink = warn > 0 && Math.floor(rt * 8) % 2 === 0;
        lamp(g, x0 - 22, gy - 14, 8, on && !blink ? 'green' : 'red');
        lamp(g, x1 + 22, gy - 14, 8, on && !blink ? 'green' : 'red');
        return;
      }
      case 'pass': return;                       // unsichtbar: leere Gondeln lassen Fallende durch (FERRIS WHEEL)
      case 'geyser': {
        // Düse im Boden; an: Wassersäule mit Gischt oben; kurz vorher blubbert es und die Lampe blinkt
        const gy = y1, soon = !on && !!el.warn && el.isOn(rt + el.warn), mx = (x0 + x1) / 2;
        g.save();
        g.fillStyle = '#2b2f33'; g.beginPath(); g.roundRect(x0 - 8, gy - 4, w + 16, 18, 5); g.fill();
        g.fillStyle = '#596670'; g.beginPath(); g.roundRect(x0 + 4, gy - 10, w - 8, 10, 3); g.fill();
        if (on) {
          const col = g.createLinearGradient(0, y0, 0, gy);
          col.addColorStop(0, 'rgba(225,245,255,0.15)'); col.addColorStop(0.25, 'rgba(200,235,255,0.55)'); col.addColorStop(1, 'rgba(150,210,245,0.75)');
          g.fillStyle = col; g.beginPath(); g.moveTo(x0 + 6, gy - 8);
          for (let k = 0; k <= 8; k++) { const yy = gy - (gy - y0) * k / 8; g.lineTo(x0 + 6 - 6 * k / 8 + 5 * Math.sin(rt * 9 + k), yy); }
          for (let k = 8; k >= 0; k--) { const yy = gy - (gy - y0) * k / 8; g.lineTo(x1 - 6 + 6 * k / 8 + 5 * Math.sin(rt * 9 + k + 2), yy); }
          g.closePath(); g.fill();
          for (let i = 0; i < 12; i++) {
            const q = (rt * 1.3 + hash(i, 17)) % 1, a = -Math.PI / 2 + (hash(i, 3) - 0.5) * 2.2, rr = 10 + 70 * q;
            g.fillStyle = `rgba(230,248,255,${0.7 * (1 - q)})`; g.beginPath(); g.arc(mx + rr * Math.cos(a), y0 + 10 + rr * Math.sin(a) + 60 * q * q, 3 + 3 * hash(i, 8), 0, TAU); g.fill();
          }
        } else if (soon) {
          for (let i = 0; i < 6; i++) {
            const q = (rt * 2.2 + hash(i, 4)) % 1;
            g.fillStyle = `rgba(200,235,255,${0.6 * (1 - q)})`; g.beginPath(); g.arc(x0 + 10 + (w - 20) * hash(i, 6), gy - 14 - 30 * q, 3 + 2 * hash(i, 2), 0, TAU); g.fill();
          }
        }
        g.restore();
        lamp(g, x0 - 18, gy - 12, 6, on ? 'green' : soon && Math.floor(rt * 10) % 2 ? 'amber' : 'red');
        return;
      }
      case 'blackhole': {
        if (el.whirl) { whirlArt(g, el, r, rt); return; }   // Riff-Fassung (REEF TOWER): Strudel mit Abfluss
        // All im Ring: dunkles Violett mit Sternen, Spiralarme drehen mit dem Strudel (gegen den Uhrzeigersinn), in der Mitte das Loch mit glühendem Rand
        const cx = el.cx, cy = el.cy, R = el.R;
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
        const sp = g.createRadialGradient(cx, cy, r * 0.6, cx, cy, R);
        sp.addColorStop(0, 'rgba(30,8,50,0.95)'); sp.addColorStop(0.6, 'rgba(40,18,80,0.78)'); sp.addColorStop(1, 'rgba(60,30,110,0.55)');
        g.fillStyle = sp; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
        for (let i = 0; i < 40; i++) {
          const a = hash(i, 21) * TAU, rr = R * Math.sqrt(hash(i, 22)), tw = 0.5 + 0.5 * Math.sin(rt * 3 + i);
          g.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * tw})`; g.beginPath(); g.arc(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 1.2 + 1.3 * hash(i, 23), 0, TAU); g.fill();
        }
        g.lineWidth = 7; g.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          g.strokeStyle = 'rgba(190,140,255,0.35)'; g.beginPath();
          for (let j = 0; j <= 24; j++) { const u = j / 24, rr = R * (0.95 - 0.8 * u), a = -rt * 1.4 + k * TAU / 3 - u * 3.2; j ? g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : g.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
          g.stroke();
        }
        g.restore();
        const glow = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.2);
        glow.addColorStop(0, 'rgba(0,0,0,1)'); glow.addColorStop(0.42, 'rgba(0,0,0,1)'); glow.addColorStop(0.55, 'rgba(255,190,110,0.95)'); glow.addColorStop(0.75, 'rgba(255,120,60,0.35)'); glow.addColorStop(1, 'rgba(255,120,60,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, r * 2.2, 0, TAU); g.fill();
        return;
      }
      case 'tooth': {
        // Goldener Zahn an der Wand: Dreieck aus Fläche und Wand, mit Glanz und einem kleinen Funkeln
        if (!s) return;
        const [[ax, ay], [bx, by]] = s;
        g.save(); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, ay); g.closePath();
        const gr = g.createLinearGradient(ax, by, bx, ay); gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.5, '#f2c440'); gr.addColorStop(1, '#a87a12');
        g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = '#6e4e0a'; g.stroke(); g.restore();
        stroke(g, [[ax, ay], [bx, by]], 5, '#fff6c8');
        const q = (rt * 0.7 + hash(el.id, 5)) % 1, sx = ax + (bx - ax) * 0.55, sy = ay + (by - ay) * 0.55 - 10, sz = 9 * Math.sin(Math.PI * q);
        if (sz > 1) { g.save(); g.strokeStyle = 'rgba(255,255,240,0.95)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sx - sz, sy); g.lineTo(sx + sz, sy); g.moveTo(sx, sy - sz); g.lineTo(sx, sy + sz); g.stroke(); g.restore(); }
        return;
      }
      default: round(alpha('#ffffff', 0.05), null);
    }
  }
  // ---------------------------------------------------------------- Ereignis-Teile (Charge C, Welle 2)
  // Alles aus der Lage der Körper und dem Zustand der Bausteine (tipAt, firedAt, count) und der Zeit: Seek-Regel.
  /** Stab mit Umriss und Glanz in eigener Farbe. */
  function bar(g, a, b, w, base, dark, light = 'rgba(255,255,255,0.5)') {
    stroke(g, [a, b], w + 4, dark); stroke(g, [a, b], w, base); stroke(g, [a, b], Math.max(1, w * 0.26), light, -w * 0.1, -w * 0.18);
  }
  /** Stab mit Warnstreifen (Riegel, Druckplatte). */
  function stripes(g, a, b, w, c1, c2, n) {
    stroke(g, [a, b], w + 4, '#241a10');
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, p = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], q = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1];
      stroke(g, [p, q], w, i % 2 ? c2 : c1, 0, 0, 'butt');
    }
  }
  /** Kippeimer (BUCKET LINE): Blecheimer mit dunklem Inneren und roten Randkappen, Lager in der Bodenmitte; am Zulauf
   *  der rot-weiße Riegel, der beim Kippen hochfährt. */
  function bucketArt(g, el) {
    const cup = el.bodies[0], [a, , c] = cup.shapes, P = [[a.wax, a.way], [a.wbx, a.wby], [c.wax, c.way], [c.wbx, c.wby]];
    if (el.bodies[1]) { const s = el.bodies[1].shapes[0]; stripes(g, [s.wax, s.way], [s.wbx, s.wby], 2 * s.rad + 3, '#e8e2d4', '#d23a2e', 4); }
    g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); g.closePath();
    const gr = g.createLinearGradient(P[1][0], P[1][1], P[0][0], P[0][1]); gr.addColorStop(0, 'rgba(24,16,8,0.62)'); gr.addColorStop(1, 'rgba(24,16,8,0.25)');
    g.fillStyle = gr; g.fill();
    for (const s of cup.shapes) capsule(g, s, 2 * s.rad + 6, '#3a2a18');
    for (const s of cup.shapes) capsule(g, s, 2 * s.rad + 2, '#c9d2da');
    for (const s of cup.shapes) stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], 2.2, 'rgba(255,255,255,0.75)', -1.5, -2);
    const rr = a.rad + 4;
    for (const [x, y] of [P[0], P[3]]) { g.fillStyle = '#5a1810'; g.beginPath(); g.arc(x, y, rr + 1.5, 0, TAU); g.fill(); g.fillStyle = '#d23a2e'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
    hubDot(g, cup.x, cup.y, 7);
  }
  /** Klappe in der Bahn (PRESSURE PLATE: Stahl mit Warnstreifen, GOLD RUSH!: Gold mit Glanz). */
  function flapArt(g, el) {
    const b = el.bodies[0], s = b.shapes[0], A = [s.wax, s.way], B = [s.wbx, s.wby];
    if (el.skin === 'goldflap') bar(g, A, B, 2 * s.rad + 2, '#f2c43d', '#6a4a0c', 'rgba(255,248,210,0.85)');
    else stripes(g, A, B, 2 * s.rad + 2, '#f2c230', '#2a2a2a', 7);
    hubDot(g, b.x, b.y, 6);
  }
  /** Druckplatte auf der Bahn (Auslöser skin 'plate'): gelb-schwarz, beim Auslösen kurz eingedrückt und hell; die
   *  Lampe daneben zeigt, ob sie sich wieder drücken lässt. */
  function plateArt(g, el, rt) {
    const R = el.R; if (!R) return;
    const age = el.firedAt < 0 ? -1 : rt - el.firedAt, hot = age >= 0 && age < 0.35, ready = el.firedAt < 0 || age >= (el.again || 0);
    const dy = hot ? -4 : -8, x0 = el.x0 + 6, x1 = el.x1 - 6, A = [x0, R(x0) + dy], B = [x1, R(x1) + dy];
    if (hot) { g.save(); g.shadowColor = 'rgba(255,214,80,0.95)'; g.shadowBlur = 22; stroke(g, [A, B], 12, '#ffd84a'); g.restore(); }
    stripes(g, A, B, 7, '#f2c230', '#2a2a2a', 9);
    lamp(g, el.x1 + 16, R(el.x1) - 34, 6, ready ? 'green' : 'red');
  }
  /** Leuchttafel eines Zeit-Auslösers (skin 'sign': GOLD RUSH!, MUSIC STOPS!, REVERSE!): vorher dunkel mit
   *  wanderndem Lauflicht, beim Auslösen hell und blinkend, danach bleibt sie halb hell. */
  function eventSign(g, el, rt, r) {
    const label = (el.effect && el.effect.text) || el.title, size = 0.62 * r, w = Math.max(el.x1 - el.x0, label.length * 0.44 * size + 1.6 * r), h = 1.5 * r;
    const age = el.firedAt < 0 ? -1 : rt - el.firedAt, armed = el.t0 >= 0, lit = age < 0 ? 0 : age < 2.4 ? 1 : 0.5;
    g.save(); g.translate(el.x, el.y);
    if (lit) { g.shadowColor = 'rgba(255,200,80,0.9)'; g.shadowBlur = 34 * lit; }
    g.fillStyle = lit ? '#4a1e3a' : '#22142a'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 4; g.strokeStyle = '#e0b040'; g.stroke();
    const nb = 2 * Math.round(w / (0.7 * r)) + 4, per = 2 * (w + h);
    for (let i = 0; i < nb; i++) {
      let u = i / nb * per, x, y;
      if (u < w) { x = -w / 2 + u; y = -h / 2; } else if ((u -= w) < h) { x = w / 2; y = -h / 2 + u; } else if ((u -= h) < w) { x = w / 2 - u; y = h / 2; } else { u -= w; x = -w / 2; y = h / 2 - u; }
      const on = lit ? (age < 2.4 ? (Math.floor(age * 7) + i) % 2 === 0 : true) : armed && (Math.floor(rt * 4) + i) % 5 === 0;
      g.fillStyle = on ? '#fff2b0' : '#6a5030'; g.beginPath(); g.arc(x, y, on ? 3.4 : 2.6, 0, TAU); g.fill();
    }
    g.restore();
    // Vorher nur ??? (Wunsch vom 07.12.2026): Die Tafel kündigt an, verrät aber nicht, was kommt
    text(g, lit ? label : '???', el.x, el.y + size * 0.36, size, { weight: 900, align: 'center', color: lit ? '#fff3c4' : '#9a7aa8', outline: !!lit });
  }
  /** Goldglitzern (Glücks-Stelle mit glitter, GOLD RUSH!): Wer durch die goldene Rinne rollt, funkelt, auch ohne
   *  Meldung. Hängt nur an Zeit und Lage der Murmeln. */
  function goldGlitter(g, el, sim, rt) {
    const r = sim.r;
    g.save(); g.fillStyle = '#fff0a0'; g.shadowColor = 'rgba(255,210,80,0.95)'; g.shadowBlur = 12;
    for (const u of sim.runners) {
      const m = u.pm;
      if (u.out || !m.active || m.x < el.x0 || m.x > el.x1 || m.y < el.y0 || m.y > el.y1) continue;
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4 + rt * 2.5 + u.rid, R = r * (1.45 + 0.25 * Math.sin(rt * 7 + 1.7 * i)), sz = r * (0.3 + 0.14 * Math.sin(rt * 11 + i + u.rid));
        sparkle(g, m.x + R * Math.cos(a), m.y + R * Math.sin(a), sz);
      }
    }
    g.restore();
  }
  /** Toaster (ligadeco 'toaster'): je Schlitz ein Chromgehäuse unter der Bahn mit dunklem Schacht, darin die
   *  Brotscheibe (die Platte aus der Physik) und seitlich der Hebel, der mit ihr fährt. */
  function toasterArt(g, el, r) {
    const d = 2 * r;
    for (const s of el.slots) {
      const b = s.body, sh = b.shapes[0], w = el.w, x0 = s.x - w / 2 - 0.42 * d, x1 = s.x + w / 2 + 0.42 * d, yt = s.y + 0.3 * d, yb = s.y + el.dep + 1.0 * d;
      g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 12; g.shadowOffsetX = 4; g.shadowOffsetY = 6;
      const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#7d8790'); gr.addColorStop(0.28, '#eef3f6'); gr.addColorStop(0.62, '#b4bec6'); gr.addColorStop(1, '#646e78');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, yt, x1 - x0, yb - yt, 0.28 * d); g.fill(); g.restore();
      g.lineWidth = 2.4; g.strokeStyle = '#3e464e'; g.beginPath(); g.roundRect(x0, yt, x1 - x0, yb - yt, 0.28 * d); g.stroke();
      g.fillStyle = '#1c1309'; g.fillRect(s.x - w / 2 + 4, yt - 0.3 * d, w - 8, el.dep + 0.62 * d);
      // Brotscheibe: Oberseite ist die Platte, die Scheibe hängt darunter
      const ang = Math.atan2(sh.wby - sh.way, sh.wbx - sh.wax), L = Math.hypot(sh.wbx - sh.wax, sh.wby - sh.way) + 2 * sh.rad;
      g.save(); g.translate((sh.wax + sh.wbx) / 2, (sh.way + sh.wby) / 2); g.rotate(ang);
      g.fillStyle = '#8a5222'; g.beginPath(); g.roundRect(-L / 2, -sh.rad - 1, L, 0.62 * d, 7); g.fill();
      g.fillStyle = '#e8b868'; g.beginPath(); g.roundRect(-L / 2 + 4, -sh.rad + 3, L - 8, 0.62 * d - 8, 5); g.fill();
      g.fillStyle = 'rgba(160,96,40,0.5)'; for (const [dx, dy] of [[-0.25, 0.3], [0.15, 0.45], [0.3, 0.2]]) { g.beginPath(); g.arc(dx * L, dy * d * 0.62, 2.2, 0, TAU); g.fill(); }
      g.restore();
      // Hebel an der Bergseite: fährt mit der Scheibe
      const up = s.y + el.dep - b.y, hx = s.sl > 0 ? x0 - 5 : x1 + 5, hy = yb - 0.32 * d - Math.max(0, Math.min(1, up / (0.9 * d))) * 0.42 * d;
      stroke(g, [[hx, yt + 0.25 * d], [hx, yb - 0.2 * d]], 4, '#3e464e');
      g.fillStyle = '#d23a2e'; g.beginPath(); g.roundRect(hx - 9, hy - 5, 18, 10, 4); g.fill();
      lamp(g, s.x, yb - 0.18 * d, 3.2, up > 0.3 * d ? 'amber' : 'red');
    }
  }
  /** Katapult (ligakin 'spoon'): Holzarm mit eisernem Löffel auf einem kurzen Bock. */
  function spoonArt(g, el, r) {
    const b = el.bodies[0], [lip, floor, back, arm] = b.shapes, px = b.x, py = b.y;
    stroke(g, [[px - 1.0 * r, py + 1.6 * r], [px, py], [px + 1.0 * r, py + 1.6 * r]], 11, '#3a2410');
    stroke(g, [[px - 1.0 * r, py + 1.6 * r], [px, py], [px + 1.0 * r, py + 1.6 * r]], 7, '#9a6a34');
    woodShapes(g, { shapes: [arm] }, 0);
    const cup = [[lip.wax, lip.way], [floor.wax, floor.way], [floor.wbx, floor.wby], [back.wbx, back.wby]];
    g.beginPath(); g.moveTo(cup[0][0], cup[0][1]); for (const p of cup.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = 'rgba(30,26,22,0.5)'; g.fill();
    for (const s of [lip, floor, back]) capsule(g, s, 2 * s.rad + 5, '#26262a');
    for (const s of [lip, floor, back]) capsule(g, s, 2 * s.rad + 1, '#7d848c');
    for (const s of [lip, floor, back]) stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], 2, 'rgba(255,255,255,0.45)', -1, -1.5);
    hubDot(g, px, py, 9);
  }
  /** Sanduhr (ligakin 'hourglass'): zwei Glasbecher, Holzrahmen mit zwei Säulen, Messingrand; dreht als Ganzes. */
  function hourglassArt(g, el, r) {
    const b = el.bodies[0], { wR, wB, H, s, n } = el, pxl = wB + 0.75 * r;
    g.save(); g.translate(b.x, b.y); g.rotate(b.a);
    for (const sy of [-1, 1]) {
      g.beginPath(); g.moveTo(-wR, sy * H); g.lineTo(-wB, sy * s); g.lineTo(-n, 0); g.lineTo(n, 0); g.lineTo(wB, sy * s); g.lineTo(wR, sy * H); g.closePath();
      const gr = g.createLinearGradient(-wB, 0, wB, 0); gr.addColorStop(0, 'rgba(190,225,255,0.10)'); gr.addColorStop(0.3, 'rgba(235,248,255,0.30)'); gr.addColorStop(1, 'rgba(150,195,230,0.08)');
      g.fillStyle = gr; g.fill();
    }
    for (const sx of [-1, 1]) {
      stroke(g, [[sx * pxl, -H - 0.3 * r], [sx * pxl, H + 0.3 * r]], 13, '#3a2410'); stroke(g, [[sx * pxl, -H - 0.3 * r], [sx * pxl, H + 0.3 * r]], 9, '#a8743a');
      for (const sy of [-1, 1]) { stroke(g, [[sx * pxl, sy * H], [sx * wR, sy * H]], 9, '#3a2410'); stroke(g, [[sx * pxl, sy * H], [sx * wR, sy * H]], 5, '#c08a48'); }
    }
    g.restore();
    for (const sh of b.shapes) capsule(g, sh, 2 * sh.rad + 4, 'rgba(70,110,140,0.85)');
    for (const sh of b.shapes) capsule(g, sh, 2 * sh.rad, 'rgba(225,242,255,0.9)');
    for (const sh of b.shapes) stroke(g, [[sh.wax, sh.way], [sh.wbx, sh.wby]], 1.6, '#ffffff', -1, -1);
    hubDot(g, b.x, b.y, 6);
  }
  /** Wippe mit Mulden (ligakin 'cups'): Partybalken in Pink auf einem Bock, unter dem Profil ein dunkler Träger. */
  function cupsArt(g, el, r) {
    const b = el.bodies[0], px = b.x, py = b.y;
    stroke(g, [[px - 1.3 * r, py + 3.0 * r], [px, py], [px + 1.3 * r, py + 3.0 * r]], 11, '#2a0e26');
    stroke(g, [[px - 1.3 * r, py + 3.0 * r], [px, py], [px + 1.3 * r, py + 3.0 * r]], 7, '#8a3a7a');
    g.save(); g.translate(px, py); g.rotate(b.a);
    g.fillStyle = '#4a1a44'; g.beginPath(); g.roundRect(-el.Lh, el.nd + 3, 2 * el.Lh, 0.55 * r, 5); g.fill();
    for (let i = 0; i < el.n; i++) { g.fillStyle = ['#ffd84a', '#5ad1ff', '#7aff8a', '#ff8ac8'][i % 4]; g.beginPath(); g.arc(-el.Lh + (i + 0.5) * el.p, el.nd + 3 + 0.27 * r, 3, 0, TAU); g.fill(); }
    g.restore();
    for (const s of b.shapes) capsule(g, s, 2 * s.rad + 4, '#3a1030');
    for (const s of b.shapes) capsule(g, s, 2 * s.rad, '#f07ab0');
    for (const s of b.shapes) stroke(g, [[s.wax, s.way], [s.wbx, s.wby]], 1.6, 'rgba(255,230,245,0.8)', -1, -1.4);
    hubDot(g, px, py, 8);
  }
  /** Roulette-Rad (wheel skin 'roulette'): Scheibe mit roten, schwarzen und einem grünen Feld hinter den goldenen
   *  Schaufeln; die Scheibe dreht mit dem Körper. */
  function rouletteWheel(g, el) {
    const b = el.bodies[0], [hub, ...pad] = b.shapes, R = Math.hypot(pad[0].bx, pad[0].by), x = b.x, y = b.y, n = 18;
    g.save(); g.translate(x, y); g.rotate(b.a);
    g.shadowColor = S.track.shadow; g.shadowBlur = 14; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
    g.fillStyle = '#5a3a1c'; g.beginPath(); g.arc(0, 0, R + 9, 0, TAU); g.fill(); g.shadowColor = 'transparent';
    for (let i = 0; i < n; i++) {
      const a0 = i * TAU / n, a1 = (i + 1) * TAU / n;
      g.fillStyle = i === 0 ? '#1f9a4c' : i % 2 ? '#c8283a' : '#1e1e24'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R + 2, a0, a1); g.closePath(); g.fill();
    }
    const gr = g.createRadialGradient(-R * 0.2, -R * 0.22, R * 0.05, 0, 0, R * 0.6); gr.addColorStop(0, '#f6dc8a'); gr.addColorStop(1, '#8a5a1c');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.6, 0, TAU); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#e0b040'; g.beginPath(); g.arc(0, 0, R + 8, 0, TAU); g.stroke();
    g.restore();
    for (const s of pad) capsule(g, s, 2 * s.rad + 4, '#5a3a0c');
    for (const s of pad) capsule(g, s, 2 * s.rad, '#e8c25a');
    hubDot(g, x, y, Math.min(hub.rad, 20));
  }
  /** Roulette-Fächer (ligadeco 'pockets'): Farbe je Fach, nach unten kräftiger. */
  function pocketsArt(g, el) {
    el.kinds.forEach((k, i) => {
      const x0 = el.edges[i] + 4, x1 = el.edges[i + 1] - 4, col = k === 'red' ? '200,40,58' : k === 'green' ? '31,154,76' : '24,24,30', top = k === 'black' ? 0.45 : 0.85;
      const gr = g.createLinearGradient(0, el.yb, 0, el.ybe); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.4, `rgba(${col},${top * 0.6})`); gr.addColorStop(1, `rgba(${col},${top})`);
      g.fillStyle = gr; g.fillRect(x0, el.yb, x1 - x0, el.ybe - el.yb);
    });
  }
  // ---------------------------------------------------------------- Neue Siebe (Charge D, Welle 2)
  // Alles aus der Lage der Körper, dem Zustand der Bausteine (stress, brokeAt, openAt, Eisblöcke) und der Zeit: Seek-Regel.
  /** Eisplatte (THIN ICE): helles Eis mit Glanzkante; die Risse wachsen mit der Last, beim Brechen fliegen Splitter. */
  function icePlateArt(g, el, rt) {
    const b = el.bodies[0], s = b.shapes[0], A = [s.wax, s.way], B = [s.wbx, s.wby], w = 2 * s.rad + 5;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    stroke(g, [A, B], w + 4, 'rgba(40,90,130,0.9)');
    stroke(g, [A, B], w, 'rgba(205,238,255,0.95)');
    stroke(g, [A, B], 2.2, 'rgba(255,255,255,0.95)', 0, -w * 0.22);
    const nc = el.brokeAt >= 0 ? 4 : Math.min(3, Math.floor(4 * el.stress / el.need));
    g.save(); g.strokeStyle = 'rgba(30,80,120,0.9)'; g.lineWidth = 1.6; g.lineJoin = 'round';
    for (let i = 0; i < nc; i++) {
      const u = 0.2 + 0.2 * i + 0.08 * (hash(el.id, i) - 0.5), cx = A[0] + dx * u, cy = A[1] + dy * u, h = w * 0.5;
      g.beginPath(); g.moveTo(cx - nx * h, cy - ny * h); g.lineTo(cx + ux * 4 - nx * h * 0.3, cy + uy * 4 - ny * h * 0.3);
      g.lineTo(cx - ux * 3 + nx * h * 0.3, cy - uy * 3 + ny * h * 0.3); g.lineTo(cx + ux * 2 + nx * h, cy + uy * 2 + ny * h); g.stroke();
    }
    g.restore();
    if (el.brokeAt >= 0) {
      const age = rt - el.brokeAt;
      if (age >= 0 && age < 0.7) for (let i = 0; i < 7; i++) {
        const a = hash(el.id, i + 11), c = hash(i + 5, el.id), x = A[0] + dx * (0.15 + 0.7 * a) + (c - 0.5) * 70 * age, y = A[1] + dy * (0.15 + 0.7 * a) + 480 * age * age - 40 * age * c;
        g.fillStyle = `rgba(220,245,255,${(0.9 * (1 - age / 0.7)).toFixed(3)})`;
        g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y + 3); g.lineTo(x - 4, y + 4); g.closePath(); g.fill();
      }
    }
  }
  /** Wasser unter Eis und Burggraben (ligadeco 'water'): Becken mit Wellen; am Graben zwei Pfosten für die Ketten. */
  function waterArt(g, el, rt, r) {
    const { x0, x1, y, y1 } = el, d = 2 * r;
    const gr = g.createLinearGradient(0, y, 0, y1);
    gr.addColorStop(0, el.ice ? 'rgba(130,200,236,0.88)' : 'rgba(64,128,140,0.88)');
    gr.addColorStop(1, el.ice ? 'rgba(18,48,90,0.96)' : 'rgba(14,40,46,0.96)');
    g.fillStyle = gr; g.fillRect(x0 + 4, y, x1 - x0 - 8, y1 - y);
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      for (let k = 0, x = x0 + 8; x <= x1 - 8; k++, x += 6) { const yy = y + 4 + i * 9 + 2.5 * Math.sin(x * 0.07 + rt * 3 + i * 2); if (k) g.lineTo(x, yy); else g.moveTo(x, yy); }
      g.stroke();
    }
    g.restore();
    if (el.towers) for (const [tx, ty, h] of el.towers) {
      const px = tx + (tx < (x0 + x1) / 2 ? -0.42 * d : 0.42 * d);
      stroke(g, [[px, ty - 0.15 * d], [px, ty - h]], 0.34 * d + 4, '#3a3026'); stroke(g, [[px, ty - 0.15 * d], [px, ty - h]], 0.34 * d, '#9a8a72');
      g.fillStyle = '#6a5a46'; g.beginPath(); g.roundRect(px - 0.3 * d, ty - h - 0.32 * d, 0.6 * d, 0.32 * d, 4); g.fill();
      hubDot(g, px, ty - h, 4.5);
    }
  }
  // ---------------------------------------------------------------- Schokoladenschüssel (F3 FINAL JUMP)
  // Bonbon-Schüssel, randvoll mit Schokolade. Hinten (ligadeco 'water' mit choc, hinter den Murmeln): Rand und
  // Oberfläche mit Glanz und langsamem Wirbel, Spritzer, wenn eine hineinfällt. Vorn (Grube look 'choc', vor den
  // Murmeln): Schüssel mit Streifen, Rand, Nasen über den Rand, Fuß. Alles aus Zeit und Meldungen (Seek-Regel).
  /** Maße: ys Höhe der Oberfläche, Schüssel etwas breiter als die Lücke, Körper H tief. */
  function chocBowl(x0, x1, ys, d) {
    const xa = x0 - 0.3 * d, xb = x1 + 0.3 * d, W = xb - xa;
    return { xa, xb, W, cx: (xa + xb) / 2, ys, d, ry: 0.3 * d, H: 2.0 * d };
  }
  const CHOC = { rim: '#fff6f9', line: '#a8456f', stripe: '#f8afcc', base: '#fff1f6', foot: '#ee8fb7', dark: '#52260f', mid: '#7c4220', milk: '#b0713f',
    swirl: 'rgba(176,113,63,0.85)', shade: '140,40,85', how: 'choco' };
  /** P: Farbsatz (Schokolade; die Teigschüssel im Muffin-Finale nutzt BATTER). */
  function chocBack(g, el, sim, rt, P = CHOC) {
    const B = chocBowl(el.x0, el.x1, el.y, 2 * sim.r), { xa, xb, W, cx, ys, ry, d } = B;
    g.save();
    // Rand hinten, dann die Oberfläche darin
    g.beginPath(); g.ellipse(cx, ys, W / 2, ry, 0, 0, 2 * Math.PI);
    g.lineWidth = 11; g.strokeStyle = P.line; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.rim; g.stroke();
    g.beginPath(); g.ellipse(cx, ys, W / 2 - 4, ry - 2.5, 0, 0, 2 * Math.PI);
    const gr = g.createLinearGradient(0, ys - ry, 0, ys + ry);
    gr.addColorStop(0, P.mid); gr.addColorStop(1, P.dark);
    g.fillStyle = gr; g.fill(); g.clip();
    // Wirbel aus Milchschokolade, dreht sich langsam
    g.lineCap = 'round'; g.lineWidth = 3.2; g.strokeStyle = P.swirl;
    for (let s = 0; s < 2; s++) {
      g.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = k / 40, th = rt * 0.5 + s * Math.PI + u * 3.4 * Math.PI, rr = 0.12 + 0.78 * u;
        const x = cx + Math.cos(th) * rr * (W / 2 - 10), y = ys + Math.sin(th) * rr * (ry - 3);
        if (k) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    // Glanz hinten links und zwei Lichtpunkte
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,232,205,0.6)';
    g.beginPath(); g.ellipse(cx - 0.08 * W, ys - 0.1 * ry, 0.34 * W, 0.55 * ry, 0, 1.12 * Math.PI, 1.62 * Math.PI); g.stroke();
    g.fillStyle = 'rgba(255,236,214,0.7)';
    g.beginPath(); g.ellipse(cx + 0.22 * W, ys - 0.35 * ry, 9, 3, 0, 0, 2 * Math.PI); g.fill();
    g.beginPath(); g.ellipse(cx + 0.29 * W, ys - 0.3 * ry, 4, 1.6, 0, 0, 2 * Math.PI); g.fill();
    // Ringe, wo eine hineingefallen ist
    const now = sim.t, hits = sim.notes.filter((n) => n.kind === 'out' && n.how === P.how && now - n.t >= 0 && now - n.t < 0.9 && n.x >= xa - d && n.x <= xb + d);
    for (const n of hits) {
      const age = now - n.t, xs = Math.max(xa + 0.15 * W, Math.min(xb - 0.15 * W, n.x)), rx = 16 + 130 * age;
      g.lineWidth = 3; g.strokeStyle = `rgba(255,226,196,${(0.75 * (1 - age / 0.9)).toFixed(3)})`;
      g.beginPath(); g.ellipse(xs, ys + 1, rx, rx * ry / (W / 2) * 2.2, 0, 0, 2 * Math.PI); g.stroke();
    }
    g.restore();
    // Spritzer: Krone aus spitzen Zacken mit Tropfen, dazu Tropfen, die auffliegen und zurückfallen
    for (const n of hits) {
      const age = now - n.t, xs = Math.max(xa + 0.15 * W, Math.min(xb - 0.15 * W, n.x));
      if (age < 0.4) {
        const k = Math.sin(Math.PI * age / 0.4), spread = 0.35 * d + 0.5 * d * age / 0.4;
        g.fillStyle = P.mid;
        g.beginPath(); g.ellipse(xs, ys + 1, spread + 6, 5 + 3 * k, 0, 0, 2 * Math.PI); g.fill();
        for (let i = 0; i < 7; i++) {
          const f = (i - 3) / 3, ang = f * 0.95, L = (0.55 + 0.35 * (1 - Math.abs(f))) * d * k, bx = xs + f * spread, w = 7 * (1 - 0.3 * Math.abs(f));
          const tx = bx + Math.sin(ang) * L, ty = ys - Math.cos(ang) * L;
          g.beginPath(); g.moveTo(bx - w, ys + 2); g.quadraticCurveTo(bx + Math.sin(ang) * L * 0.5 - w * 0.3, ys - Math.cos(ang) * L * 0.5, tx, ty);
          g.quadraticCurveTo(bx + Math.sin(ang) * L * 0.5 + w * 0.3, ys - Math.cos(ang) * L * 0.5, bx + w, ys + 2); g.closePath(); g.fill();
          g.beginPath(); g.arc(tx + Math.sin(ang) * 5, ty - Math.cos(ang) * 5, 4.2, 0, 2 * Math.PI); g.fill();
        }
      }
      for (let i = 0; i < 11; i++) {
        const a = hash(n.rid * 13 + i, 7), c = hash(i + 3, n.rid + 17), vx = (a - 0.5) * 460, vy = 300 + 280 * c;
        const x = xs + vx * age, y = ys - vy * age + 750 * age * age;
        if (y > ys + 2) continue;
        const rr = (3.5 + 4.5 * c) * (1 - 0.3 * age / 0.9);
        g.fillStyle = P.mid; g.beginPath(); g.arc(x, y, rr, 0, 2 * Math.PI); g.fill();
        g.fillStyle = 'rgba(255,224,196,0.65)'; g.beginPath(); g.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.3, 0, 2 * Math.PI); g.fill();
      }
    }
  }
  function chocFront(g, B, P = CHOC) {
    const { xa, xb, W, cx, ys, ry, H, d } = B, yb = ys + H;
    g.save();
    // Fuß
    g.beginPath(); g.roundRect(cx - 0.2 * W, yb - 6, 0.4 * W, 0.26 * d + 6, 8);
    g.fillStyle = P.foot; g.fill(); g.lineWidth = 3; g.strokeStyle = P.line; g.stroke();
    // Körper: Oberkante ist der vordere Bogen der Oberfläche
    const body = () => {
      g.beginPath(); g.moveTo(xb, ys);
      g.ellipse(cx, ys, W / 2, ry, 0, 0, Math.PI);
      g.bezierCurveTo(xa, ys + 0.8 * H, xa + 0.16 * W, yb, xa + 0.3 * W, yb);
      g.lineTo(xb - 0.3 * W, yb);
      g.bezierCurveTo(xb - 0.16 * W, yb, xb, ys + 0.8 * H, xb, ys);
      g.closePath();
    };
    body(); g.fillStyle = P.base; g.fill();
    g.save(); body(); g.clip();
    // Bonbon-Streifen, unten zur Mitte hin enger (Rundung der Schüssel)
    const sw = W / 9;
    g.fillStyle = P.stripe;
    for (let k = -5; k <= 5; k++) {
      const xt = cx + k * sw, xbm = cx + k * sw * 0.6, w1 = sw * 0.27, w2 = w1 * 0.6;
      g.beginPath(); g.moveTo(xt - w1, ys - ry); g.lineTo(xt + w1, ys - ry); g.lineTo(xbm + w2, yb + 4); g.lineTo(xbm - w2, yb + 4); g.closePath(); g.fill();
    }
    // Schatten an den Seiten und unten, Glanzstreif links
    const sh = g.createLinearGradient(xa, 0, xb, 0);
    sh.addColorStop(0, `rgba(${P.shade},0.34)`); sh.addColorStop(0.24, `rgba(${P.shade},0)`); sh.addColorStop(0.74, `rgba(${P.shade},0)`); sh.addColorStop(1, `rgba(${P.shade},0.4)`);
    g.fillStyle = sh; g.fillRect(xa, ys - ry, W, H + ry + 4);
    const sv = g.createLinearGradient(0, ys + 0.45 * H, 0, yb);
    sv.addColorStop(0, `rgba(${P.shade},0)`); sv.addColorStop(1, `rgba(${P.shade},0.28)`);
    g.fillStyle = sv; g.fillRect(xa, ys + 0.45 * H, W, 0.55 * H + 4);
    g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.beginPath(); g.moveTo(xa + 0.12 * W, ys + 0.32 * H); g.quadraticCurveTo(xa + 0.13 * W, ys + 0.62 * H, xa + 0.22 * W, ys + 0.8 * H); g.stroke();
    g.restore();
    body(); g.lineWidth = 3; g.strokeStyle = P.line; g.stroke();
    // Rand vorn
    g.beginPath(); g.ellipse(cx, ys, W / 2, ry, 0, 0, Math.PI);
    g.lineWidth = 11; g.strokeStyle = P.line; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.rim; g.stroke();
    // Nasen: Schokolade läuft über den Rand
    const drips = [[0.1, 0.5, 0.22], [0.26, 0.28, 0.18], [0.44, 0.72, 0.26], [0.6, 0.36, 0.2], [0.78, 0.56, 0.24], [0.91, 0.26, 0.17]];
    for (const [u, l, wd] of drips) {
      const x = xa + u * W, ph = Math.acos(Math.max(-1, Math.min(1, (x - cx) / (W / 2)))), y = ys + Math.sin(ph) * ry, L = l * d, w = wd * d;
      g.fillStyle = P.dark;
      g.beginPath(); g.moveTo(x - w / 2 - 3, y - 5); g.lineTo(x + w / 2 + 3, y - 5);
      g.lineTo(x + w / 2, y + 2); g.lineTo(x + w / 2, y + L - w / 2); g.arc(x, y + L - w / 2, w / 2, 0, Math.PI); g.lineTo(x - w / 2, y + 2); g.closePath(); g.fill();
      g.beginPath(); g.arc(x, y + L - w * 0.35, w * 0.6, 0, 2 * Math.PI); g.fill();
      g.lineCap = 'round'; g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,214,178,0.55)';
      g.beginPath(); g.moveTo(x - w * 0.2, y + 1); g.lineTo(x - w * 0.2, y + L - w * 0.5); g.stroke();
    }
    // Schokoladenkante am Rand entlang (die Oberfläche reicht bis an den Rand)
    g.beginPath(); g.ellipse(cx, ys, W / 2 - 4, ry - 2.5, 0, 0.04 * Math.PI, 0.96 * Math.PI);
    g.lineWidth = 3; g.strokeStyle = P.dark; g.stroke();
    g.restore();
  }
  /** Kiste REJECTED unter dem Bahnende (ligadeco 'rejectbin'). */
  function rejectBinArt(g, el, r) {
    const { x0, x1, y0, y1 } = el, cx = (x0 + x1) / 2, cy = y0 + (y1 - y0) * 0.5;
    g.fillStyle = 'rgba(44,16,12,0.88)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    hazard(g, x0 + 4, y1 - 10, x1 - x0 - 8, 7);
    g.lineWidth = 2.5; g.strokeStyle = '#e04a34'; g.strokeRect(cx - 1.6 * r, cy - 0.42 * r, 3.2 * r, 0.84 * r);
    text(g, 'REJECTED', cx, cy + 0.19 * r, 0.52 * r, { weight: 900, align: 'center', color: '#ff6a4c' });
  }
  /** Stößel des Sortierers (ligakin 'ram'): Stahlblock mit Warnstreifen an der Stirn; was in der Wand steckt, bleibt
   *  unsichtbar. */
  function ramArt(g, el) {
    const b = el.bodies[0], [face, top, bot] = b.shapes, xa = face.wax, xb = top.wbx, ya = top.way - face.rad, yb = bot.way + face.rad;
    g.save(); g.beginPath(); g.rect(20, ya - 10, 1040, yb - ya + 20); g.clip();
    const x0 = Math.min(xa, xb), w = Math.abs(xb - xa);
    const gr = g.createLinearGradient(0, ya, 0, yb); gr.addColorStop(0, '#dfe5ea'); gr.addColorStop(0.5, '#8f99a1'); gr.addColorStop(1, '#4c545c');
    g.fillStyle = gr; g.fillRect(x0, ya, w, yb - ya);
    g.lineWidth = 2; g.strokeStyle = '#272d33'; g.strokeRect(x0, ya, w, yb - ya);
    stripes(g, [face.wax, face.way], [face.wbx, face.wby], 2 * face.rad + 6, '#f2c230', '#2a2a2a', 4);
    g.restore();
  }
  /** Wagen des Zugs (ligakin 'wagon'): Spielzeugklötze in Rot, Gelb, Blau; vorn die Lok mit Schornstein. */
  function wagonArt(g, el) {
    const b = el.bodies[0], x = b.x, y = b.y, w = el.ww, h = el.wh;
    if (x > 1062 || x + w < 18) return;
    g.save(); g.beginPath(); g.rect(20, y - 1.5 * h, 1040, 3 * h); g.clip();
    g.fillStyle = ['#d23a2e', '#f2c230', '#2f7fd8'][el.i % 3]; g.beginPath(); g.roundRect(x, y - h / 2, w, h, 7); g.fill();
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(30,20,10,0.8)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 4, y - h / 2 + 3, w - 8, h * 0.16);
    if (el.i === 0) {
      g.fillStyle = '#26303a'; g.fillRect(x + w * 0.55, y - h * 0.3, w * 0.3, h * 0.3);
      g.fillStyle = '#2e2e32'; g.fillRect(x + w * 0.14, y - h / 2 - h * 0.3, w * 0.2, h * 0.32);
    } else { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.34); }
    for (const fx of [0.25, 0.75]) {
      g.fillStyle = '#1e1e22'; g.beginPath(); g.arc(x + w * fx, y + h / 2 - 2, h * 0.17, 0, TAU); g.fill();
      g.fillStyle = '#9aa2aa'; g.beginPath(); g.arc(x + w * fx, y + h / 2 - 2, h * 0.07, 0, TAU); g.fill();
    }
    g.restore();
  }
  /** Gleis mit Andreaskreuz über dem Schacht (ligadeco 'railway'); das Blinklicht geht an, wenn der Zug naht. */
  function railwayArt(g, el, rt, r) {
    const { yT, wh, xc0, xc1 } = el, yr = yT + wh / 2 + 5, d = 2 * r;
    for (const [a, z] of [[20, xc0 - 6], [xc1 + 6, 1060]]) {
      for (let x = a + 8; x < z - 4; x += 24) stroke(g, [[x, yr - 3], [x, yr + 5]], 3.5, 'rgba(96,64,36,0.7)');
      stroke(g, [[a, yr], [z, yr]], 3.5, 'rgba(70,72,78,0.9)');
    }
    const head = el.head(rt), tail = head + el.n * el.pitch, near = head < xc1 + el.v * 1.0 && tail > xc0 - d;
    const cx = xc1 + 1.15 * d, cy = yT - 1.5 * d;
    stroke(g, [[cx, cy - 0.5 * d], [cx, yT - 0.7 * d]], 5, '#3a3a40');
    for (const a of [0.62, -0.62]) {
      g.save(); g.translate(cx, cy - 0.62 * d); g.rotate(a);
      g.fillStyle = '#f4f0e6'; g.fillRect(-0.55 * d, -0.09 * d, 1.1 * d, 0.18 * d); g.lineWidth = 2; g.strokeStyle = '#d23a2e'; g.strokeRect(-0.55 * d, -0.09 * d, 1.1 * d, 0.18 * d);
      g.restore();
    }
    const on = near ? Math.floor(rt * 4) % 2 : -1;
    for (const k of [0, 1]) {
      const x = cx + (k ? 0.24 : -0.24) * d;
      if (on === k) lamp(g, x, cy, 4.5, 'red');
      else { g.fillStyle = '#4a1a16'; g.beginPath(); g.arc(x, cy, 4.5, 0, TAU); g.fill(); }
    }
  }
  /** Tunnel an beiden Wänden (ligadeco 'tunnels', nach den Wagen gezeichnet, damit sie darin verschwinden). */
  function tunnelsArt(g, el, r) {
    const { yT, wh } = el, d = 2 * r;
    for (const xw of [20, 1060]) {
      g.fillStyle = '#16110c'; g.beginPath(); g.ellipse(xw, yT, 0.8 * d, 0.62 * d + wh / 2, 0, 0, TAU); g.fill();
      g.lineWidth = 7; g.strokeStyle = '#7a6a58'; g.stroke();
    }
  }
  /** Zugbrücken-Klappe (ligakin 'leaf'): Holzplanke mit Eisenbeschlägen, Kette zum Pfosten am Ufer. */
  function leafArt(g, el) {
    const b = el.bodies[0], s = b.shapes[0];
    stroke(g, [[el.tx, el.ty], [s.wbx, s.wby]], 2.6, 'rgba(56,56,62,0.92)');
    woodShapes(g, b, 0);
    for (const u of [0.3, 0.7]) { const x = s.wax + (s.wbx - s.wax) * u, y = s.way + (s.wby - s.way) * u; g.fillStyle = '#3a3a40'; g.beginPath(); g.arc(x, y, s.rad * 0.55, 0, TAU); g.fill(); }
    hubDot(g, s.wax, s.way, s.rad * 0.7);
  }
  /** Eisstrahler und Eisblöcke (FREEZE RAY): Der Block zeigt die eingefrorene Murmel im Eis; bei der Freigabe schmilzt
   *  er zu einer Pfütze. Der Strahler an der Wand zielt mit einer gestrichelten Linie und blitzt im Takt. */
  // ======================================================================= Jagd-Rennen (J1, levels/hunt.js)
  /** Punkt und Richtung der Ideallinie bei s (für den Jäger). */
  function huntAt(sim, s) {
    const LV = EBS.KnockoutLevel, path = sim.lv.path, [x, y] = LV.pointAt(path, s), [ax, ay] = LV.pointAt(path, s - 6), [bx, by] = LV.pointAt(path, s + 6);
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return [x, y, (bx - ax) / l, (by - ay) / l];
  }
  /** Platzhalter-Jäger (type 'hunter', J1): rote Linie quer zur Bahn an der Stelle s, dahinter ein roter Schleier.
   *  Erscheint mit dem Start in 0,4 s. Dazu ein roter Ring, der sich an jeder Fangstelle 0,5 s lang weitet (aus den
   *  Meldungen). Liest nur den Zustand (Seek-Regel). Wurm und Wolke ersetzen das ab J2. */
  function hunterArt(g, el, sim) {
    if (el.t0 < 0) return;
    const d = 2 * sim.r, t = sim.t, k = Math.min(1, (t - el.t0) / 0.4), [x, y, ux, uy] = huntAt(sim, el.s);
    const nx = -uy, ny = ux, L = 1.9 * d, pulse = 0.85 + 0.15 * Math.sin(t * TAU * 1.4);
    g.save(); g.globalAlpha = k;
    // Schleier hinter der Linie (gegen die Laufrichtung)
    const sh = g.createLinearGradient(x, y, x - ux * 3 * d, y - uy * 3 * d);
    sh.addColorStop(0, 'rgba(220,30,40,0.32)'); sh.addColorStop(1, 'rgba(220,30,40,0)');
    g.fillStyle = sh; g.beginPath();
    g.moveTo(x + nx * L, y + ny * L); g.lineTo(x - nx * L, y - ny * L);
    g.lineTo(x - nx * L - ux * 3 * d, y - ny * L - uy * 3 * d); g.lineTo(x + nx * L - ux * 3 * d, y + ny * L - uy * 3 * d); g.closePath(); g.fill();
    g.lineCap = 'round';
    g.strokeStyle = `rgba(255,60,60,${(0.35 * pulse).toFixed(3)})`; g.lineWidth = 0.55 * d;
    g.beginPath(); g.moveTo(x + nx * L, y + ny * L); g.lineTo(x - nx * L, y - ny * L); g.stroke();
    g.strokeStyle = '#e8242c'; g.lineWidth = 0.2 * d; g.stroke();
    g.strokeStyle = '#ffd0d0'; g.lineWidth = 0.06 * d; g.stroke();
    g.restore();
    const kinds = { eaten: 1, zapped: 1, slimed: 1 };
    for (let i = sim.notes.length - 1; i >= 0; i--) {
      const q = sim.notes[i], age = t - q.t;
      if (age > 0.6) break;
      if (q.kind !== 'out' || !kinds[q.how] || age < 0) continue;
      const a = Math.min(1, age / 0.5);
      g.save(); g.globalAlpha = 1 - a; g.strokeStyle = '#ff3b3b'; g.lineWidth = 0.12 * d * (1 - a) + 2;
      g.beginPath(); g.arc(q.x, q.y, sim.r * (1 + 1.6 * a), 0, TAU); g.stroke(); g.restore();
    }
  }
  /** Ziel-Marke (J1): roter Ring um die Markierte und ein Ausrufezeichen darüber. k blendet 0,15 s nach dem Setzen
   *  ein; der Ring zieht sich zum Fang hin zusammen (warn 0 bis 1). */
  function huntMark(g, x, y, r, k, warn, t) {
    const p = 1 + 0.08 * Math.sin(t * TAU * 3), R = r * (1.75 - 0.35 * warn) * p;
    g.save(); g.globalAlpha = k;
    g.strokeStyle = 'rgba(40,0,0,0.45)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
    g.strokeStyle = '#ff3b3b'; g.lineWidth = 5; g.setLineDash([r * 0.55, r * 0.3]); g.lineDashOffset = -t * r * 2;
    g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.setLineDash([]);
    g.restore();
    text(g, '!', x, y - R - r * 0.25, r * 1.6, { align: 'center', weight: 900, color: '#ff3b3b', outline: true, alpha: k });
  }

  // ======================================================================= Gewitterwolke (J2, Stilbibel 4.3)
  /** Farben und Maße der Wolke (Startwerte aus dem Plan, Abschnitt 4.3; Vorlage drawStorm in docs/reference/jagd-vorschau.js). */
  const STORM = {
    top: '#17142b', mid: '#3d3960', low: '#5d5a86', rim: '#8f8cb8', line: '#120f24',
    hi: '#c6c3ec', deep: '#262243', iris: '#ffd83d', irisRim: '#c98a10',
    bolt: '#ffe45c', boltCore: '#fffbe0', boltEdge: '#ff9a2e', glow: 'rgba(255,228,92,0.55)',
    glowT: 0.25, sootT: 0.6, puffT: 0.35, boltT: 0.32, fear: 4,     // Getroffene: leuchtet, rußig, verpufft; Blitz; Angst (d unter der Kante)
    sparkT: 0.5, scorchT: 2.4,                                      // Funken am Einschlag; Rußfleck auf der Bahn
  };
  /** Unterkante der Wolke im Bild (Bildpunkte) und Maßstab k (1 bei 1080 Punkten kurzer Seite). */
  function stormEdge(sim, el) {
    const cam = sim.cam, k = Math.min(sim.W, sim.H) / 1080;
    return { ys: sim.H / 2 + (el.ey - cam.y) * cam.z, k, fx: sim.W * (sim.H > sim.W ? 0.5 : 0.4) };
  }
  /** Zickzack des Blitzes von (sx, sy) nach (bx, by): Knicke quer zur Richtung, Zahl und Ausschlag passend zur Länge;
   *  Form fest je Fang (id). */
  function boltPath(sx, sy, bx, by, k, id, seg = 62, sharp = 0.42) {
    const dx = bx - sx, dy = by - sy, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, P = [[sx, sy]];
    const n = Math.max(3, Math.min(9, Math.round(l / (seg * k)))), amp = sharp * l / n;
    for (let i = 1; i < n; i++) {
      const f = i / n, j = ((hash(id + 71, i) - 0.5) * 0.9 + (i % 2 ? 0.75 : -0.75)) * amp * (1 - 0.3 * f);
      const fl = f + (hash(id + 13, i) - 0.5) * 0.3 / n;
      P.push([sx + dx * fl + nx * j, sy + dy * fl + ny * j]);
    }
    P.push([bx, by]);
    return P;
  }
  /** Blitz aus dicken Stücken, die zur Spitze schmaler werden (Breite w0 → w1): weicher Schein, orange Kante, gelber
   *  Körper, weißer Kern. Kein dunkler Umriss, damit er leuchtet und nicht wie ein Aufkleber wirkt. */
  function boltDraw(g, P, k, a, w0 = 26, w1 = 9) {
    if (a <= 0) return;
    const C = STORM, n = P.length - 1;
    const pass = (s, color) => {
      g.strokeStyle = color;
      for (let i = 0; i < n; i++) {
        g.lineWidth = Math.max(1, s * (w0 + (w1 - w0) * ((i + 0.5) / n)) * k);
        g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i + 1][0], P[i + 1][1]); g.stroke();
      }
    };
    g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round';
    g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = 'rgba(255,232,140,0.95)'; g.shadowBlur = 40 * k; pass(1.5, 'rgba(255,232,140,0.4)'); g.restore();
    pass(1.36, C.boltEdge); pass(1, C.bolt); pass(0.42, C.boltCore);
    g.restore();
  }
  /** Seitenäste des Blitzes an drei Knicken, dünner und kürzer. */
  function boltBranches(g, P, k, a, id) {
    const n = P.length - 1;
    for (const [i, side] of [[1, 1], [2, -1], [4, 1], [6, -1]]) {
      if (i >= n - 1) continue;
      const [x, y] = P[i], [qx, qy] = P[i + 1], ang = Math.atan2(qy - y, qx - x) + side * (0.6 + 0.5 * hash(id, i + 40));
      const len = (120 + 100 * hash(id + 5, i)) * k * (1 - 0.3 * i / n);
      boltDraw(g, boltPath(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len, k, id + i * 17, 44, 0.34), k, a * 0.9, 10, 3);
    }
  }
  /** Ein Bausch mit eigenem Licht: hell oben links, dunkel am Rand unten rechts. */
  function stormPuff(g, x, y, q, c0, c1, c2) {
    const gr = g.createRadialGradient(x - q * 0.4, y - q * 0.48, q * 0.06, x - q * 0.08, y - q * 0.1, q * 1.1);
    gr.addColorStop(0, c0); gr.addColorStop(0.52, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
  }
  const stormArcs = (g, list, grow) => { for (const [x, y, q] of list) { g.moveTo(x + q + grow, y); g.arc(x, y, q + grow, 0, TAU); } };
  /** Gewitterwolke (type 'hunter', kind 'storm'), im Bild gezeichnet (nach den Murmeln, vor der Marke): füllt alles über
   *  der Kante el.ey mit drei Schichten runder Bäusche (jeder mit eigenem Licht, dunkle Unterseite, Fetzen am Rand),
   *  das Gesicht wächst als Wolkenklumpen heraus und sieht die nächste Beute an; Regen darunter. Vor dem Fang lädt sich
   *  die Wolke auf (Glimmen von innen, ein Vorblitz tastet sich zur Markierten). Zu jedem Fang (rid0…, ct0…) ein Blitz
   *  mit Ästen, Einschlag mit Strahlen, Ring und Funken, Licht auf Murmeln und Bahn, danach ein Rußfleck. Die
   *  Getroffene leuchtet, wird rußig mit Kreuz-Augen und verpufft. Reine Funktion aus Zustand und Zeit (Seek-Regel). */
  function stormArt(g, el, sim) {
    const C = STORM, t = sim.t, W = sim.W, H = sim.H, cam = sim.cam, r = sim.r * cam.z, seed = 4;
    const { ys, k, fx } = stormEdge(sim, el), yl = ys - 22 * k;           // yl: Linie der Vorlage; die Bäusche reichen bis ys
    const scr = (x, y) => [W / 2 + (x - cam.x) * cam.z, H / 2 + (y - cam.y) * cam.z];
    // Blick: die Markierte, sonst die Letzte im Rennen
    let prey = null;
    const live = sim.runners.filter((u) => !u.out && !u.finished && u.pm.active);
    if (el.mark >= 0) prey = live.find((u) => u.rid === el.mark) || null;
    const marked = !!prey;
    if (!prey && live.length) prey = live.reduce((a, b) => (b.prog < a.prog || (b.prog === a.prog && b.rid < a.rid) ? b : a));
    const [px0, py0] = prey ? scr(prey.pm.x, prey.pm.y) : [fx, H];
    // Aufladung vor dem Fang (0 bis 1) und kurzer Schein des neuesten Blitzes
    const charge = marked && sim.hunt ? Math.max(0, Math.min(1, 1 - (el.next - t) / sim.hunt.warn)) : 0;
    let flash = 0, flashX = fx;
    for (let i = 0; i < el.n && i < 24; i++) {
      const age = t - el['ct' + i]; if (age < 0 || age >= 0.2) continue;
      const f = 1 - age / 0.2; if (f > flash) { flash = f; const u = sim.runners.find((q) => q.rid === el['rid' + i]); if (u) flashX = scr(u.pm.x, u.pm.y)[0]; }
    }
    // Rußflecken auf der Bahn (unter Murmeln und Wolke gedacht, darum zuerst): nur wenn die Getroffene auf der Bahn lag
    for (let i = 0; i < el.n && i < 24; i++) {
      const age = t - el['ct' + i]; if (age < 0.05 || age > C.scorchT) continue;
      const u = sim.runners.find((q) => q.rid === el['rid' + i]); if (!u || !sim.lv || !sim.lv.path) continue;
      const [qx, qy, ux, uy] = huntAt(sim, u.prog), d = Math.hypot(u.pm.x - qx, u.pm.y - qy);
      if (d > 1.6 * sim.r) continue;
      const nx = ux >= 0 ? -uy : uy, ny = Math.abs(ux);                               // Normale nach unten (zur Bahn)
      const [x, y] = scr(u.pm.x + nx * sim.r * 0.98, u.pm.y + ny * sim.r * 0.98), a = Math.min(1, (age - 0.05) / 0.12) * Math.min(1, (C.scorchT - age) / 0.7);
      g.save(); g.translate(x, y); g.rotate(Math.atan2(uy, ux)); g.globalAlpha = a;
      const sg = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7); sg.addColorStop(0, 'rgba(22,16,24,0.85)'); sg.addColorStop(0.55, 'rgba(22,16,24,0.5)'); sg.addColorStop(1, 'rgba(22,16,24,0)');
      g.scale(1, 0.24); g.fillStyle = sg; g.beginPath(); g.arc(0, 0, r * 1.7, 0, TAU); g.fill();
      g.restore();
      for (let j = 0; j < 4; j++) {                                    // Glut: glimmt kurz nach
        const e = Math.max(0, 1 - (age - 0.1) / (0.5 + 0.5 * hash(i, j + 3))); if (e <= 0) continue;
        const ox = (hash(i + 9, j) - 0.5) * 2.4 * r;
        g.save(); g.globalAlpha = e * a; g.shadowColor = '#ff8a2a'; g.shadowBlur = 10 * k; g.fillStyle = '#ffb347';
        g.beginPath(); g.arc(x + ox * ux, y + ox * uy, (2 + 2 * hash(j, i)) * k, 0, TAU); g.fill(); g.restore();
      }
    }
    if (ys > -40) {
      // Schatten unter der Wolke (dichter und tiefer als der Regen)
      const sh = g.createLinearGradient(0, ys - 60 * k, 0, ys + 380 * k);
      sh.addColorStop(0, 'rgba(18,14,44,0.58)'); sh.addColorStop(0.45, 'rgba(18,14,44,0.2)'); sh.addColorStop(1, 'rgba(18,14,44,0)');
      g.fillStyle = sh; g.fillRect(0, ys - 60 * k, W, 440 * k);
    }
    g.save(); g.lineCap = 'round'; g.lineWidth = 2.5 * k;
    const span = Math.max(0, H - Math.max(0, yl)), y0 = Math.max(0, yl);
    for (const [a, from, to] of [[0.34, 0, 0.3], [0.2, 0.3, 1]]) {
      g.strokeStyle = `rgba(200,220,255,${a})`; g.beginPath();
      for (let i = 0; i < Math.round(W / (13 * k)); i++) {
        const x = hash(seed, i) * W, u = (hash(i, seed + 5) + t * 620 / Math.max(1, span) + hash(i, 3)) % 1;
        if (u < from || u >= to) continue;
        const y = y0 + u * span, l = (16 + 20 * hash(i, 9)) * k;
        g.moveTo(x, y); g.lineTo(x - 0.22 * l, y + l);
      }
      g.stroke();
    }
    g.restore();
    if (ys > -40) {
      const mkRow = (yy, rr, n, off, sway) => {
        const list = [];
        for (let i = 0; i <= n; i++) {
          const h1 = hash(seed + off, i), h2 = hash(i, seed + off + 31);
          list.push([W * (i / n) + (h1 - 0.5) * W / n * 0.5 + sway * k * Math.sin(t * 0.55 + i * 1.9), yy - rr * (0.25 + 0.35 * h2) + 5 * k * Math.sin(t * 1.3 + i), rr * (0.78 + 0.5 * h2)]);
        }
        return list;
      };
      const far = mkRow(yl - 175 * k, 140 * k, Math.round(W / (250 * k)), 23, 10);
      const mid = mkRow(yl - 105 * k, 120 * k, Math.round(W / (190 * k)), 0, 5);
      const front = mkRow(yl - 40 * k, 100 * k, Math.round(W / (165 * k)), 11, 0);
      // Gesicht als Wolkenklumpen: großer Bausch, Höcker dahinter, Kragen aus Bäuschen davor
      const fr = (H > W ? 185 : 150) * k, fy = yl - fr * 0.81;
      const bumps = [[-0.93, -0.18, 0.4], [-0.64, -0.66, 0.45], [-0.1, -0.93, 0.46], [0.5, -0.78, 0.44], [0.92, -0.24, 0.4]].map(([a, b, q], i) => [fx + a * fr, fy + b * fr + 3 * k * Math.sin(t * 1.1 + i * 2.1), q * fr]);
      const collar = [[-1.03, 0.52, 0.47], [1.04, 0.49, 0.49]].map(([a, b, q], i) => [fx + a * fr, fy + b * fr + 3 * k * Math.sin(t * 1.2 + i * 1.3), q * fr]);
      const cloudPath = () => { g.beginPath(); g.rect(0, 0, W, Math.max(0, yl - 40 * k)); stormArcs(g, far, 0); stormArcs(g, mid, 0); stormArcs(g, front, 0); stormArcs(g, bumps, 0); stormArcs(g, collar, 0); g.moveTo(fx + fr, fy); g.arc(fx, fy, fr, 0, TAU); };
      // Fetzen unter der Kante: machen den Rand weich und unruhig
      for (let i = 0; i < Math.round(W / (60 * k)); i++) {
        const x = hash(seed + 50, i) * W + 12 * k * Math.sin(t * 0.5 + i), y = ys + (-10 + 22 * hash(i, 77)) * k, q = (34 + 30 * hash(i, 78)) * k;
        const wg = g.createRadialGradient(x, y, q * 0.15, x, y, q);
        wg.addColorStop(0, 'rgba(46,42,80,0.6)'); wg.addColorStop(1, 'rgba(46,42,80,0)');
        g.fillStyle = wg; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
      }
      // Grund der Wolke und drei Schichten: hinten hell und dunstig, vorn dunkel mit Umriss
      const bg = g.createLinearGradient(0, yl - 520 * k, 0, yl - 40 * k);
      bg.addColorStop(0, C.top); bg.addColorStop(1, C.deep);
      g.fillStyle = bg; g.fillRect(0, 0, W, Math.max(0, yl - 40 * k));
      const light = (list, a) => { g.save(); g.strokeStyle = `rgba(214,212,246,${a})`; g.lineWidth = 4.5 * k; g.lineCap = 'round'; for (const [x, y, q] of list) { g.beginPath(); g.arc(x, y, q * 0.8, Math.PI * 1.08, Math.PI * 1.46); g.stroke(); } g.restore(); };
      const belly = (list, top, a) => {                                // dunkle Unterseite der Schicht
        g.save(); g.beginPath(); stormArcs(g, list, 0); g.clip();
        const bl = g.createLinearGradient(0, top, 0, ys + 10 * k); bl.addColorStop(0, 'rgba(16,12,36,0)'); bl.addColorStop(1, `rgba(16,12,36,${a})`);
        g.fillStyle = bl; g.fillRect(0, top, W, ys + 20 * k - top); g.restore();
      };
      for (const [x, y, q] of far) stormPuff(g, x, y, q, '#8a87b6', '#5a5786', C.mid);
      g.fillStyle = 'rgba(38,34,67,0.35)'; g.fillRect(0, 0, W, Math.max(0, yl - 150 * k));          // Dunst über der hinteren Reihe
      g.fillStyle = C.line; g.beginPath(); stormArcs(g, mid, 4 * k); g.fill();
      for (const [x, y, q] of mid) stormPuff(g, x, y, q, C.hi, C.rim, C.low);
      light(mid, 0.34); belly(mid, yl - 150 * k, 0.38);
      g.fillStyle = C.line; g.beginPath(); stormArcs(g, front, 5 * k); g.fill();
      for (const [x, y, q] of front) stormPuff(g, x, y, q, C.rim, C.low, C.mid);
      light(front, 0.3); belly(front, yl - 110 * k, 0.62);
      // Glimmen beim Aufladen: tief in der Wolke über der Markierten, hinter dem Gesicht (das Gesicht bleibt klar)
      if (charge > 0.05) {
        const fl = 0.8 + 0.2 * Math.sin(t * 43) * Math.sin(t * 17 + 1), cx = Math.max(60 * k, Math.min(W - 60 * k, px0)), cy = ys - 120 * k, cr = 250 * k;
        g.save(); g.beginPath(); g.rect(0, 0, W, Math.max(0, yl - 40 * k)); stormArcs(g, far, 0); stormArcs(g, mid, 0); stormArcs(g, front, 0); g.clip();
        g.globalCompositeOperation = 'lighter';
        const gl = g.createRadialGradient(cx, cy, 0, cx, cy, cr);
        gl.addColorStop(0, `rgba(255,238,160,${(0.55 * charge * fl).toFixed(3)})`); gl.addColorStop(0.5, `rgba(214,190,255,${(0.18 * charge * fl).toFixed(3)})`); gl.addColorStop(1, 'rgba(214,190,255,0)');
        g.fillStyle = gl; g.fillRect(cx - cr, cy - cr, 2 * cr, 2 * cr);
        g.restore();
      }
      // Gesicht
      g.fillStyle = C.line; g.beginPath(); stormArcs(g, bumps, 5 * k); g.moveTo(fx + fr + 5 * k, fy); g.arc(fx, fy, fr + 5 * k, 0, TAU); g.fill();
      for (const [x, y, q] of bumps) stormPuff(g, x, y, q, C.hi, C.rim, C.low);
      light(bumps, 0.36);
      const fg = g.createRadialGradient(fx - fr * 0.36, fy - fr * 0.5, fr * 0.08, fx - fr * 0.05, fy - fr * 0.05, fr * 1.12);
      fg.addColorStop(0, C.hi); fg.addColorStop(0.42, C.rim); fg.addColorStop(0.8, C.low); fg.addColorStop(1, C.mid);
      g.fillStyle = fg; g.beginPath(); g.arc(fx, fy, fr, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(fx, fy, fr, 0, TAU); g.clip();                                  // Kinn im Schatten, Glanz auf der Stirn
      const ch = g.createLinearGradient(0, fy + fr * 0.2, 0, fy + fr); ch.addColorStop(0, 'rgba(16,12,36,0)'); ch.addColorStop(1, 'rgba(16,12,36,0.5)');
      g.fillStyle = ch; g.fillRect(fx - fr, fy + fr * 0.2, 2 * fr, fr * 0.8);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(fx - fr * 0.42, fy - fr * 0.6, fr * 0.3, fr * 0.14, -0.5, 0, TAU); g.fill();
      g.restore();
      g.save(); g.strokeStyle = 'rgba(214,212,246,0.55)'; g.lineWidth = 5 * k; g.lineCap = 'round'; g.beginPath(); g.arc(fx, fy, fr * 0.9, Math.PI * 1.1, Math.PI * 1.42); g.stroke(); g.restore();
      const tx = px0 - fx, ty = py0 - fy, tl = Math.hypot(tx, ty) || 1;
      const blink = ((t * 0.23 + 0.4) % 1) < 0.025;                           // selten blinzeln, aus der Zeit
      for (const s of [-1, 1]) {
        const ex = fx + s * fr * 0.37, ey = fy + fr * 0.02, rx = fr * 0.25, ry = fr * 0.31;
        // Augenhöhle, Augapfel, gelbe Iris (glüht beim Aufladen), Pupille, Glanz
        g.fillStyle = 'rgba(16,12,36,0.45)'; g.beginPath(); g.ellipse(ex, ey + ry * 0.08, rx * 1.16, ry * 1.14, 0, 0, TAU); g.fill();
        const wg = g.createLinearGradient(0, ey - ry, 0, ey + ry); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, '#d7dcf7');
        g.fillStyle = wg; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill(); g.lineWidth = 5 * k; g.strokeStyle = C.line; g.stroke();
        g.save(); g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.clip();
        if (!blink) {
          const px = ex + tx / tl * rx * 0.36, py = ey + ty / tl * ry * 0.34 + ry * 0.12, ir = fr * 0.15;
          g.save(); g.shadowColor = C.bolt; g.shadowBlur = (8 + 30 * Math.max(charge, flash)) * k; g.fillStyle = C.iris; g.beginPath(); g.arc(px, py, ir, 0, TAU); g.fill(); g.restore();
          g.lineWidth = 3.5 * k; g.strokeStyle = C.irisRim; g.beginPath(); g.arc(px, py, ir, 0, TAU); g.stroke();
          g.fillStyle = C.top; g.beginPath(); g.arc(px, py, ir * (0.52 - 0.14 * charge), 0, TAU); g.fill();
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - ir * 0.4, py - ir * 0.45, ir * 0.3, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(px + ir * 0.42, py + ir * 0.4, ir * 0.13, 0, TAU); g.fill();
        }
        // Lid: schräg und böse, außen hoch, zur Mitte tief; beim Blinzeln zu
        const lo = blink ? ry * 1.1 : -ry * 0.98, li = blink ? ry * 1.1 : -ry * (0.22 - 0.2 * flash);
        g.fillStyle = C.low; g.beginPath(); g.moveTo(ex + s * rx * 1.3, ey + lo); g.lineTo(ex - s * rx * 1.3, ey + li); g.lineTo(ex - s * rx * 1.3, ey - ry * 1.3); g.lineTo(ex + s * rx * 1.3, ey - ry * 1.3); g.closePath(); g.fill();
        g.lineWidth = 6 * k; g.strokeStyle = C.line; g.beginPath(); g.moveTo(ex + s * rx * 1.3, ey + lo); g.lineTo(ex - s * rx * 1.3, ey + li); g.stroke();
        g.restore();
        // Braue: dicker dunkler Wulst mit hellerem Kern
        g.lineCap = 'round';
        const b0 = [ex + s * rx * 1.28, ey - ry * 1.42], b1 = [ex - s * rx * 0.95, ey - ry * (0.62 - 0.2 * flash)];
        g.lineWidth = fr * 0.15; g.strokeStyle = C.line; g.beginPath(); g.moveTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.stroke();
        g.lineWidth = fr * 0.075; g.strokeStyle = C.deep; g.beginPath(); g.moveTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.stroke();
      }
      // Mund: schiefes Grinsen mit Zahnreihe im dunklen Maul; beim Blitz lacht er weit auf
      const op = 1 + 0.9 * flash;
      g.save(); g.translate(fx, fy + fr * 0.54);
      const mouth = () => { g.beginPath(); g.moveTo(-fr * 0.4, -fr * 0.06); g.quadraticCurveTo(-fr * 0.02, fr * 0.36 * op, fr * 0.44, -fr * 0.14); g.quadraticCurveTo(fr * 0.02, fr * 0.06, -fr * 0.4, -fr * 0.06); g.closePath(); };
      mouth(); g.fillStyle = '#1b1533'; g.fill();
      g.save(); mouth(); g.clip();
      g.fillStyle = '#fffdf2'; g.strokeStyle = '#cfc9b4'; g.lineWidth = 2 * k;
      for (let i = 0; i < 6; i++) {                                    // Zähne hängen an der Oberlippe
        const u = 0.1 + i * 0.16, a = 1 - u, x = a * a * -fr * 0.4 + 2 * a * u * fr * 0.02 + u * u * fr * 0.44, y = a * a * -fr * 0.06 + 2 * a * u * fr * 0.06 + u * u * -fr * 0.14;
        g.beginPath(); g.roundRect(x - fr * 0.065, y - fr * 0.06, fr * 0.13, fr * (0.15 + 0.03 * op), fr * 0.03); g.fill(); g.stroke();
      }
      g.restore();
      mouth(); g.lineWidth = 5.5 * k; g.lineJoin = 'round'; g.strokeStyle = C.line; g.stroke();
      g.lineCap = 'round'; g.lineWidth = 5 * k; g.beginPath(); g.arc(fr * 0.47, -fr * 0.18, fr * 0.07, -0.3, 1.5); g.stroke();   // Grübchen
      g.restore();
      // Kragen: Bäusche vor Wange und Kinn, so wächst das Gesicht aus der Wolke
      g.fillStyle = C.line; g.beginPath(); stormArcs(g, collar, 5 * k); g.fill();
      for (const [x, y, q] of collar) stormPuff(g, x, y, q, C.rim, C.low, C.mid);
      light(collar, 0.34); belly(collar, fy + fr * 0.2, 0.42);
      // Wetterleuchten: beim Blitz leuchtet die ganze Wolke kurz auf
      if (flash > 0) {
        g.save(); cloudPath(); g.clip(); g.globalCompositeOperation = 'lighter';
        const gl = g.createRadialGradient(flashX, ys - 60 * k, 0, flashX, ys - 60 * k, 620 * k);
        gl.addColorStop(0, `rgba(255,246,200,${(0.55 * flash).toFixed(3)})`); gl.addColorStop(0.4, `rgba(200,186,255,${(0.2 * flash).toFixed(3)})`); gl.addColorStop(1, `rgba(170,160,240,${(0.05 * flash).toFixed(3)})`);
        g.fillStyle = gl; g.fillRect(0, 0, W, H);
        g.restore();
      }
      // Vorblitz: tastet sich von der Wolke zur Markierten, je näher der Fang, desto weiter (Form wechselt 20-mal je Sekunde)
      if (charge > 0.12 && prey) {
        const slot = Math.floor(t * 20), reach = 0.15 + 0.6 * charge * charge, sy = ys - 14 * k;
        const ex = px0 + (hash(slot, 5) - 0.5) * 30 * k, ey = sy + (py0 - sy) * reach;
        const P = boltPath(px0 + (hash(el.mark, 3) - 0.5) * 70 * k, sy, ex, ey, k, el.mark * 31 + (slot % 3), 40, 0.3);
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        const a = (0.3 + 0.5 * charge) * (hash(slot, 1) < 0.25 ? 0.35 : 1);
        g.strokeStyle = `rgba(206,190,255,${(0.5 * a).toFixed(3)})`; g.lineWidth = 9 * k; g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const [x, y] of P) g.lineTo(x, y); g.stroke();
        g.strokeStyle = `rgba(255,250,225,${a.toFixed(3)})`; g.lineWidth = 2.6 * k; g.stroke();
        g.fillStyle = `rgba(255,250,225,${a.toFixed(3)})`; g.shadowColor = C.bolt; g.shadowBlur = 16 * k; g.beginPath(); g.arc(ex, ey, 4.5 * k, 0, TAU); g.fill();
        g.restore();
      }
    }
    // Getroffene (aus den Fängen): Blitz mit Ästen, Einschlag, Licht, Leuchten, Ruß mit Kreuz-Augen, Verpuffen
    for (let i = 0; i < el.n && i < 24; i++) {
      const age = t - el['ct' + i], rid = el['rid' + i];
      if (age < 0 || age > C.sootT + C.puffT) continue;
      const u = sim.runners.find((q) => q.rid === rid), M = sim.roster[rid];
      if (!u || !M) continue;
      const [x, y] = scr(u.pm.x, u.pm.y), id = rid * 7 + i;
      if (age < C.sparkT) {
        // Licht des Einschlags auf Bahn und Murmeln in der Nähe
        const la = Math.max(0, 1 - age / 0.3);
        if (la > 0) {
          g.save(); g.globalCompositeOperation = 'lighter';
          const lg = g.createRadialGradient(x, y, 0, x, y, 380 * k);
          lg.addColorStop(0, `rgba(255,244,190,${(0.6 * la).toFixed(3)})`); lg.addColorStop(0.4, `rgba(255,226,120,${(0.22 * la).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,226,120,0)');
          g.fillStyle = lg; g.beginPath(); g.arc(x, y, 380 * k, 0, TAU); g.fill();
          g.lineCap = 'round'; g.lineWidth = 5 * k;
          for (const v of sim.runners) {                                // Lichtkante auf Nachbarn, zum Einschlag hin
            if (v === u || !v.pm.active || v.out) continue;
            const [mx, my] = scr(v.pm.x, v.pm.y), d = Math.hypot(mx - x, my - y); if (d > 440 * k || d < r) continue;
            const ang = Math.atan2(y - my, x - mx);
            g.strokeStyle = `rgba(255,246,200,${(0.9 * la * (1 - d / (440 * k))).toFixed(3)})`; g.beginPath(); g.arc(mx, my, r - 3 * k, ang - 0.85, ang + 0.85); g.stroke();
          }
          g.restore();
        }
      }
      if (age < C.boltT) {
        const from = Math.max(2 * r, Math.min(W - 2 * r, x + (x > fx ? 1 : -1) * 110 * k)), top = Math.min(ys - 24 * k, y - 150 * k);
        // zwei Schläge kurz nacheinander, dann klingt der Kern aus
        const a = age < 0.07 ? 1 : age < 0.1 ? 0.35 : age < 0.17 ? 0.95 : 1 - (age - 0.17) / (C.boltT - 0.17), thin = age < 0.17 ? 1 : 0.55;
        const P = boltPath(from, top, x, y, k, id);
        g.save(); g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(from, top, 0, from, top, 90 * k);
        eg.addColorStop(0, `rgba(255,246,200,${(0.8 * a).toFixed(3)})`); eg.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = eg; g.beginPath(); g.arc(from, top, 90 * k, 0, TAU); g.fill(); g.restore();
        if (age < 0.17) boltBranches(g, P, k, a, id);
        boltDraw(g, P, k, a, 26 * thin, 9 * thin);
      }
      const puff = Math.max(0, (age - C.sootT) / C.puffT), rr = r * (1 - 0.85 * puff);
      if (puff < 1) {
        if (age < C.glowT) {                                            // leuchtet: heller Ring mit Schein
          g.save(); g.shadowColor = C.bolt; g.shadowBlur = 26 * k; g.fillStyle = 'rgba(255,240,160,0.55)';
          g.beginPath(); g.arc(x, y, r * 1.45, 0, TAU); g.fill(); g.restore();
        }
        marble(g, x, y, rr, M.name, M.color, 0, { noShadow: true, cm: M.cm, band: M.band, mood: 'zap', t, id: rid });
        const soot = Math.min(1, Math.max(0, (age - 0.1) / 0.25));
        if (soot > 0) {                                                 // Ruß: dunkle Flecken über der Murmel, die Augen bleiben sichtbar
          g.save(); g.globalAlpha = 0.62 * soot; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.clip();
          g.fillStyle = '#231d2c'; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); g.restore();
          if (M.cm) castEyes(g, x, y, rr, { mood: 'zap', t }, '#231d2c');
        }
        if (age < C.glowT) { g.save(); g.lineWidth = 5 * k; g.strokeStyle = C.boltCore; g.shadowColor = C.bolt; g.shadowBlur = 22 * k; g.beginPath(); g.arc(x, y, rr + 4 * k, 0, TAU); g.stroke(); g.restore(); }
        // Rauchfähnchen steigen auf
        g.save(); g.fillStyle = 'rgba(90,86,104,0.55)';
        for (let j = 0; j < 3; j++) { const a = Math.max(0, age - 0.15 - j * 0.08); if (a <= 0) continue; g.globalAlpha = Math.max(0, 0.7 - a * 0.9); g.beginPath(); g.arc(x + (j - 1) * r * 0.5, y - r - a * 90 * k, r * (0.2 + 0.5 * a), 0, TAU); g.fill(); }
        g.restore();
      }
      if (puff > 0) {                                                   // Verpuffen: graue Wölkchen weiten sich und verblassen
        g.save(); g.globalAlpha = Math.max(0, 1 - puff); g.fillStyle = '#c9c4d6'; g.strokeStyle = '#4a4560'; g.lineWidth = 3 * k;
        for (let j = 0; j < 6; j++) { const a = j * TAU / 6 + hash(rid, j), d = r * (0.3 + 1.1 * puff); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.45 - 0.2 * puff), 0, TAU); g.fill(); g.stroke(); }
        g.restore();
      }
      // Einschlag: Strahlenkranz, Ring und Funken (über der Murmel)
      if (age < 0.2) {
        const e = age / 0.2, a = 1 - e * e;
        g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y);
        g.fillStyle = `rgba(255,250,225,${(0.95 * a).toFixed(3)})`;
        for (let j = 0; j < 8; j++) {
          const ang = j * TAU / 8 + hash(id, j + 20) * 0.6, len = r * (1.2 + 2.2 * hash(id + 3, j)) * (0.45 + 0.55 * Math.min(1, e * 3)), w = r * 0.3 * (1 - 0.6 * e);
          g.save(); g.rotate(ang); g.beginPath(); g.moveTo(r * 0.7, -w); g.lineTo(r * 0.7 + len, 0); g.lineTo(r * 0.7, w); g.closePath(); g.fill(); g.restore();
        }
        g.strokeStyle = `rgba(255,240,170,${(0.9 * a).toFixed(3)})`; g.lineWidth = (7 - 5 * e) * k; g.beginPath(); g.arc(0, 0, r * (1.3 + 3.4 * e), 0, TAU); g.stroke();
        g.restore();
      }
      if (age < C.sparkT) {
        g.save(); g.lineCap = 'round';
        for (let j = 0; j < 14; j++) {
          const life = 0.28 + 0.22 * hash(id + 11, j); if (age > life) continue;
          const ang = -Math.PI / 2 + (hash(id + 7, j) - 0.5) * 3.6, v = (300 + 420 * hash(id + 8, j)) * k, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, G = 1500 * k;
          const sx = x + vx * age, sy = y + vy * age + 0.5 * G * age * age, dx = vx, dy = vy + G * age, dl = Math.hypot(dx, dy) || 1, f = 1 - age / life;
          g.strokeStyle = `rgba(255,${Math.round(170 + 70 * f)},${Math.round(60 + 120 * f)},${f.toFixed(3)})`; g.lineWidth = (4.5 * f + 1.5) * k;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - dx / dl * 16 * k * f, sy - dy / dl * 16 * k * f); g.stroke();
        }
        g.restore();
      }
    }
    // Schein des Blitzes über dem ganzen Bild (kurz, weich; das meiste Licht sitzt jetzt am Einschlag und in der Wolke)
    if (flash > 0) { g.save(); g.fillStyle = `rgba(255,250,225,${(0.09 * flash).toFixed(3)})`; g.fillRect(0, 0, W, H); g.restore(); }
  }
  /** Ziel-Marke der Gewitterwolke: Die Markierte lädt sich auf. Dünner gelber Schein, kleine Funkenbögen, die um die
   *  Murmel springen (mehr und heller, je näher der Fang), darüber ein Blitz-Zeichen, das wächst. Weltkoordinaten wie
   *  huntMark; k blendet 0,15 s nach dem Setzen ein, warn läuft von 0 bis 1. */
  function stormMark(g, x, y, r, k, warn, t) {
    const C = STORM, slot = Math.floor(t * 16), p = 0.5 + 0.5 * Math.sin(t * TAU * 3);
    g.save(); g.globalAlpha = k; g.lineCap = 'round'; g.lineJoin = 'round';
    // Schein und Ring: auch im Standbild sofort lesbar
    const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.3), ga = (0.34 + 0.3 * warn).toFixed(3);
    gl.addColorStop(0, 'rgba(255,232,120,0)'); gl.addColorStop(0.43, 'rgba(255,232,120,0)'); gl.addColorStop(0.47, `rgba(255,232,120,${ga})`); gl.addColorStop(1, 'rgba(255,232,120,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.3, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,34,0,0.5)'; g.lineWidth = r * 0.2; g.beginPath(); g.arc(x, y, r * (1.36 + 0.05 * p), 0, TAU); g.stroke();
    g.strokeStyle = C.bolt; g.lineWidth = r * 0.1; g.stroke();
    // Funkenbögen: jeder springt 16-mal je Sekunde an eine neue Stelle
    const n = 3 + Math.round(3 * warn);
    for (let j = 0; j < n; j++) {
      if (hash(slot, j + 9) > 0.6 + 0.4 * warn) continue;
      const a0 = hash(slot, j) * TAU, da = 0.55 + 0.5 * hash(slot + 3, j), m = 5;
      g.beginPath();
      for (let q = 0; q <= m; q++) { const a = a0 + da * q / m, rad = r * (1.36 + (q % 2 ? 0.3 : -0.06) * (0.6 + 0.8 * hash(slot + q, j + 1))); const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad; if (q) g.lineTo(px, py); else g.moveTo(px, py); }
      g.strokeStyle = 'rgba(255,170,40,0.85)'; g.lineWidth = r * 0.2; g.stroke();
      g.strokeStyle = C.boltCore; g.lineWidth = r * 0.09; g.stroke();
    }
    // Blitz-Zeichen über der Murmel: wächst und wackelt, je näher der Fang
    const s = r * (0.95 + 0.45 * warn) * (1 + 0.06 * p), by = y - r * 2.05 - s * 0.9 - r * 0.08 * Math.sin(t * TAU * 2.2);
    g.translate(x, by); g.rotate(0.1 * Math.sin(t * 31) * warn);
    const icon = () => { g.beginPath(); g.moveTo(0.18 * s, -0.95 * s); g.lineTo(-0.5 * s, 0.12 * s); g.lineTo(-0.06 * s, 0.12 * s); g.lineTo(-0.24 * s, 0.95 * s); g.lineTo(0.52 * s, -0.2 * s); g.lineTo(0.06 * s, -0.2 * s); g.closePath(); };
    icon(); g.strokeStyle = '#3c2200'; g.lineWidth = r * 0.34; g.stroke();
    g.save(); g.shadowColor = C.bolt; g.shadowBlur = r * (0.3 + 0.6 * warn); g.fillStyle = C.bolt; icon(); g.fill(); g.restore();
    g.fillStyle = C.boltCore; g.save(); g.scale(0.5, 0.62); icon(); g.fill(); g.restore();
    g.restore();
  }

  // ======================================================================= Papier brennt (J9, THE MAP IS BURNING)
  // Plan Abschnitt 13, Vorlage paper() in docs/reference/buehnen-vorschau.js. Das Level ist eine Tinten-Kritzelei auf
  // kariertem Papier (paperSheet: einmal je Level in eine Leinwand), bewegte Teile in Tinte (paperElement, paperSpring),
  // darüber der Brandrand (burnArt: verkohlt, Brandsaum, glühende Kante, Flammen, Funken), nach den Murmeln Stichflamme
  // und Asche (burnFront), auf der Markierten das Glimmen (burnMark). Alles ist eine reine Funktion aus Level, Zustand des
  // Jägers (ey, n, rid, ct), Zeit t und hash (Seek-Regel); der Brand frisst im Bild zusätzlich von Seiten und Ecken
  // herein (nur Darstellung). Gezeichnet wird in Weltkoordinaten (die Kamera steht fest, Welt = Bild).
  const PAPER = {
    paper0: '#f6eed8', paper1: '#eadfc2', grid: 'rgba(120,160,200,0.42)', step: 58, margin: 'rgba(220,80,80,0.5)',
    ink: '#27324f', red: '#c2362b', font: '"Segoe Print", "Comic Sans MS", cursive', char: '#100b09', desk: '#3b281b',
    edge: '255,120,24', core: '255,236,170', glow: '#ff4a00',
    sheet: { x0: 22, y0: 118, x1: 1058, y1: 1906 },          // Blatt in der Welt; die Wände liegen bei 34 und 1046
    top0: 150,                                                // obere Kante im ersten Bild: oben bleibt Platz für die Regelzeile
    full: 22,                                                 // so viele Sekunden, bis Seiten und Ecken ganz angefressen sind
    jetT: 0.34, sootT: 0.62, puffT: 0.42,                     // Stichflamme, Verkohlen, Zerfallen zu Asche
  };
  LOOKS.paper = {
    S: { vignette: 'rgba(18,8,2,0.55)', marbleShadow: 'rgba(70,46,12,0.34)' },
    depth: [[0, PAPER.char], [1, PAPER.char]], gold: 0, far() {}, mid() {},
  };
  /** Schreibtisch unter dem Blatt (J9, Kamera folgt dem Rest): dunkles Holz mit Maserung, Schatten des Blatts. Nur aus
   *  Weltlage und hash (Seek-Regel); sichtbar vor allem in der Schutzzone unten und rechts. v: Ausschnitt der Welt. */
  function paperDesk(g, v, bare) {
    const sh = PAPER.sheet;
    g.fillStyle = PAPER.desk; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.save(); g.lineCap = 'round';
    for (let i = Math.floor(v.y0 / 34); i <= Math.ceil(v.y1 / 34); i++) {
      const y = i * 34 + 10 * hash(i, 81), a = 0.05 + 0.07 * hash(i, 82);
      g.strokeStyle = `rgba(0,0,0,${a.toFixed(3)})`; g.lineWidth = 3 + 5 * hash(i, 83); g.beginPath();
      for (let x = Math.floor(v.x0 / 60) * 60; x <= v.x1 + 60; x += 60) { const yy = y + 6 * Math.sin(x * 0.006 + 7 * hash(i, 84)); x === Math.floor(v.x0 / 60) * 60 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      g.stroke();
      if (i % 5 === 0) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(v.x0, i * 34); g.lineTo(v.x1, i * 34); g.stroke(); }
    }
    g.restore();
    if (bare) return;
    // weicher Schatten des Blatts auf dem Tisch
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = PAPER.desk;
    g.fillRect(sh.x0, sh.y0, sh.x1 - sh.x0, sh.y1 - sh.y0); g.restore();
  }
  /** Weiches Rauschen längs einer Kante (fest, ohne Zeit): -1 bis 1. */
  const edgeNoise = (x, s) => 0.5 * Math.sin(x * 0.011 + 1.3 + s) + 0.3 * Math.sin(x * 0.027 + 0.4 + 2.1 * s) + 0.2 * Math.sin(x * 0.061 + 2.1 + 3.3 * s);
  /** Tintenstrich wie gezeichnet: zwei leicht versetzte Striche, die Lage des Zitterns hängt nur an den Punkten. */
  function inkLine(g, pts, w = 9, col = PAPER.ink, wob = 4.5) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath();
      pts.forEach(([x, y], i) => { const jx = (hash(i + pass * 7, Math.round(x)) - 0.5) * wob, jy = (hash(Math.round(y), i + pass * 3) - 0.5) * wob; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); });
      g.strokeStyle = col; g.globalAlpha = pass ? 0.45 : 0.92; g.lineWidth = pass ? w * 0.45 : w; g.stroke();
    }
    g.globalAlpha = 1;
  }
  /** Linie in n Stücke (für wackelige Tinte). */
  const inkSeg = (x1, y1, x2, y2, step = 60) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / step)); return Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]); };
  const inkPoly = (pts, step) => { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push(...inkSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], step).slice(i ? 1 : 0)); return out; };
  function inkWord(g, s, x, y, size, rot = 0, col = PAPER.ink) {
    g.save(); g.translate(x, y); g.rotate(rot); g.font = `700 ${size}px ${PAPER.font}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
  }
  function inkStar(g, x, y, q) { const st = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, rr = i % 2 ? q * 0.45 : q; st.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } inkLine(g, st, 3.5); }
  function inkArrow(g, pts, col = PAPER.ink, w = 4) {
    inkLine(g, pts, w, col);
    const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1], a = Math.atan2(by - ay, bx - ax), L = 18;
    inkLine(g, [[bx - Math.cos(a - 0.5) * L, by - Math.sin(a - 0.5) * L], [bx, by], [bx - Math.cos(a + 0.5) * L, by - Math.sin(a + 0.5) * L]], w, col);
  }
  /** Brett in Tinte: Strich und kurze Schraffur darunter (auf der Seite, die von oben nicht berollt wird). */
  function inkBoard(g, pts, T) {
    inkLine(g, inkPoly(pts, 56), T * 0.62);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(L / 26);
      if (Math.abs(y2 - y1) > Math.abs(x2 - x1) * 1.4) continue;          // steile Stücke ohne Schraffur
      for (let k = 1; k < n; k++) { const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n; inkLine(g, [[x, y + T * 0.45], [x - 12, y + T * 0.45 + 17]], 3.2, PAPER.ink, 2); }
    }
  }
  /** Feste Kritzelei des Blatts in eine Leinwand (Welt-Ausschnitt des Blatts, px Bildpunkte je Welt-Einheit). Hängt nur
   *  am Level (Kacheln wie bei den anderen Leveln, nur ein Stück). */
  function paperSheet(sim, px) {
    const P = PAPER, sh = P.sheet, st = sim.stage, K = EBS.KnockoutPaper, L = K ? K.PAPER : null, T = sim.T;
    const c = document.createElement('canvas'); c.width = Math.ceil(sim.W * px); c.height = Math.ceil(sim.H * px);
    const g = c.getContext('2d'); g.setTransform(px, 0, 0, px, 0, 0);
    // Papier, Karos, Randlinie
    const pg = g.createLinearGradient(0, 0, sim.W, sim.H); pg.addColorStop(0, P.paper0); pg.addColorStop(1, P.paper1);
    g.fillStyle = pg; g.fillRect(sh.x0, sh.y0, sh.x1 - sh.x0, sh.y1 - sh.y0);
    g.save(); g.beginPath(); g.rect(sh.x0, sh.y0, sh.x1 - sh.x0, sh.y1 - sh.y0); g.clip();
    g.strokeStyle = P.grid; g.lineWidth = 2; g.beginPath();
    for (let y = 150; y < sh.y1; y += P.step) { g.moveTo(sh.x0, y); g.lineTo(sh.x1, y); }
    for (let x = 38; x < sh.x1; x += P.step) { g.moveTo(x, sh.y0); g.lineTo(x, sh.y1); }
    g.stroke();
    g.strokeStyle = P.margin; g.lineWidth = 3; g.beginPath(); g.moveTo(154, sh.y0); g.lineTo(154, sh.y1); g.stroke();
    // leichte Flecken und Knicke im Papier (fest aus hash)
    for (let i = 0; i < 9; i++) {
      const x = sh.x0 + hash(i, 61) * (sh.x1 - sh.x0), y = sh.y0 + hash(i, 62) * (sh.y1 - sh.y0), q = 90 + 160 * hash(i, 63), rg = g.createRadialGradient(x, y, 0, x, y, q);
      rg.addColorStop(0, `rgba(196,160,96,${(0.06 + 0.06 * hash(i, 64)).toFixed(3)})`); rg.addColorStop(1, 'rgba(196,160,96,0)'); g.fillStyle = rg; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    g.strokeStyle = 'rgba(150,120,70,0.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sh.x0, 1010); g.lineTo(sh.x1, 990); g.stroke();
    // Tintenklecks (WET INK, klebrig): Fleck mit Spritzern und Tropfen
    for (const el of st.elements) {
      if (el.type !== 'area' || el.kind !== 'sticky' || !el.surf) continue;
      const [[ax, ay], [bx, by]] = el.surf, mx = (ax + bx) / 2, my = (ay + by) / 2 - 4, w = Math.abs(bx - ax) / 2, a = Math.atan2(by - ay, bx - ax);
      g.save(); g.translate(mx, my); g.rotate(a);
      g.fillStyle = 'rgba(28,38,78,0.88)'; g.beginPath();
      for (let k = 0; k <= 28; k++) { const u = k / 28 * TAU, rr = 1 + 0.12 * Math.sin(5 * u + 1) + 0.08 * Math.sin(9 * u), ex = Math.cos(u) * w * rr, ey = Math.sin(u) * 22 * rr; k ? g.lineTo(ex, ey) : g.moveTo(ex, ey); }
      g.closePath(); g.fill();
      for (let k = 0; k < 9; k++) { const sx = (hash(k, 71) - 0.5) * 2.3 * w, sy = -26 - 30 * hash(k, 72), q = 4 + 9 * hash(k, 73); g.beginPath(); g.arc(sx, sy, q, 0, TAU); g.fill(); }
      for (let k = 0; k < 4; k++) { const sx = (hash(k, 74) - 0.5) * 1.6 * w, len = 22 + 40 * hash(k, 75); g.fillRect(sx - 4, 12, 8, len); g.beginPath(); g.arc(sx, 12 + len, 7, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-w * 0.3, -8, w * 0.28, 5, 0, 0, TAU); g.fill();
      g.restore();
      inkWord(g, 'wet ink!', mx, my - 92, 30, -0.06);
      inkArrow(g, [[mx + 70, my - 80], [mx + 52, my - 54], [mx + 28, my - 38]], PAPER.ink, 3);
    }
    // Bretter, Schüssel, Trichter: alle Bahnstücke außer den Wänden am Blattrand
    for (const tr of st.tracks) {
      if (tr.kind === 'wall' && tr.pts.every(([x]) => x < 60 || x > sim.W - 60)) continue;
      if (tr.kind === 'wall') { inkLine(g, inkPoly(tr.pts, 40), 7); continue; }
      inkBoard(g, tr.pts, T);
    }
    // Nägel: Kreise mit Kreuz
    for (const p of st.pegs) {
      g.fillStyle = 'rgba(39,50,79,0.22)'; g.beginPath(); g.arc(p.x, p.y, p.rad + 2, 0, TAU); g.fill();
      g.strokeStyle = P.ink; g.lineWidth = 4.5; g.beginPath(); g.arc(p.x + (hash(Math.round(p.x), 3) - 0.5) * 2, p.y, p.rad + 2, 0, TAU); g.stroke();
      g.lineWidth = 2.2; g.beginPath(); g.moveTo(p.x - 4, p.y - 4); g.lineTo(p.x + 4, p.y + 4); g.moveTo(p.x + 4, p.y - 4); g.lineTo(p.x - 4, p.y + 4); g.stroke();
    }
    // Ziel: rote gestrichelte Linie, Fähnchen und EXIT
    if (st.finish) {
      // Linie nur bis 1,6 d über das Brett (die Lichtschranke ist höher, ragt im Bild sonst bis ans Brett darüber)
      const f = st.finish, x = f.ax, y1 = Math.max(f.ay, f.by), y0 = y1 - 1.6 * 2 * sim.r;
      g.save(); g.setLineDash([12, 9]); inkLine(g, [[x, y1 + 6], [x, y0]], 5, P.red, 2); g.restore();
      g.fillStyle = 'rgba(194,54,43,0.75)'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x - 44, y0 + 12); g.lineTo(x, y0 + 24); g.closePath(); g.fill();
      inkWord(g, 'EXIT', x - 120, y0 + 4, 52, -0.04, P.red);
      inkArrow(g, [[x - 66, y0 + 30], [x - 40, y0 + 48], [x - 14, y0 + 56]], P.red, 4);
    }
    // Drehkreuz: Pfeil im Bogen um die Nabe (zeigt die Drehrichtung)
    for (const el of st.elements) {
      if (el.type !== 'turnstile') continue;
      const R = el.arm + 26, s = el.rps > 0 ? 1 : -1, a0 = -Math.PI / 2 - 1.1 * s, arcP = [];
      for (let i = 0; i <= 12; i++) { const a = a0 + s * 1.7 * i / 12; arcP.push([el.x + Math.cos(a) * R, el.y + Math.sin(a) * R]); }
      inkArrow(g, arcP, P.ink, 3.5);
    }
    // Wörter, Pfeile und Kritzeleien (nur an freien Stellen)
    if (L) {
      const sx = L.shelf.x0;
      inkWord(g, 'START', 128, L.shelf.y - 34, 42, -0.08);
      inkArrow(g, [[182, L.shelf.y - 8], [214, L.shelf.y + 12], [236, L.shelf.y + 34]], P.ink, 4);
      void sx;
      inkWord(g, 'RUN!!', 790, 1420, 50, 0.12, P.red);
      inkWord(g, 'no way back', 300, 960, 32, -0.05);
      inkArrow(g, [[300, 990], [300, 1040], [290, 1070]], P.ink, 3);
      inkWord(g, 'boing', 250, 600, 28, 0.2);
      for (const [x, y, q] of [[905, 1310, 20], [655, 1530, 16], [120, 1090, 18], [960, 380, 16], [430, 650, 14]]) inkStar(g, x, y, q);
      // kleine Spirale und eine Zickzack-Linie am Rand, wie beim Telefonieren gemalt
      const sp = []; for (let i = 0; i <= 40; i++) { const a = i * 0.42, rr = 3 + i * 0.75; sp.push([700 + Math.cos(a) * rr, 1590 + Math.sin(a) * rr]); } inkLine(g, sp, 3);
      const zz = []; for (let i = 0; i <= 8; i++) zz.push([880 + i * 18, 1560 + (i % 2 ? 14 : 0)]); inkLine(g, zz, 3);
    }
    g.restore();
    return c;
  }
  /** Bewegte Teile in Tinte: Klappen des Startregals, Drehkreuz (aus den Formen der Körper, wie in der Physik). */
  function paperElement(g, el, rt) {
    // Tor vor dem Ausgang (Duell): Tintenbalken, verschwindet beim Öffnen im Brett
    if (el.type === 'gate' && el.kind === 'sprint') {
      const f = el.frac(rt || 0);
      if (f > 0.97) return;
      g.save(); g.globalAlpha = 1 - f;
      for (const b of el.bodies) for (const s of b.shapes) inkLine(g, inkSeg(s.wax, s.way, s.wbx, Math.min(s.wby, el.y - 6), 20), Math.max(7, s.rad * 1.4), PAPER.red);
      g.restore();
      return;
    }
    if (!(el.type === 'gate' && el.kind === 'shelf') && el.type !== 'turnstile') return;
    for (const b of el.bodies) for (const s of b.shapes) inkLine(g, inkSeg(s.wax, s.way, s.wbx, s.wby, 40), Math.max(6, s.rad * 1.3));
    if (el.type === 'turnstile') { g.fillStyle = PAPER.ink; g.beginPath(); g.arc(el.x, el.y, 12, 0, TAU); g.fill(); g.fillStyle = PAPER.paper0; g.beginPath(); g.arc(el.x, el.y, 4, 0, TAU); g.fill(); }
  }
  /** Feder (Trampolin) in Tinte: Brettchen auf einer Zickzack-Feder; sq drückt sie kurz zusammen. */
  function paperSpring(g, t, sq) {
    const c = Math.cos(t.a), s = Math.sin(t.a), nx = s, ny = -c, dip = 10 * sq;   // Normale nach oben
    const ax = t.x - c * t.w / 2 + nx * -dip, ay = t.y - s * t.w / 2 + ny * -dip, bx = t.x + c * t.w / 2 + nx * -dip, by = t.y + s * t.w / 2 + ny * -dip;
    const base = 64 - 18 * sq, bxm = t.x - nx * base, bym = t.y - ny * base;
    for (const k of [-0.28, 0.28]) {
      const px = t.x + c * t.w * k - nx * dip, py = t.y + s * t.w * k - ny * dip, qx = bxm + c * t.w * k * 0.8, qy = bym + s * t.w * k * 0.8, z = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, w = (i % 2 ? 1 : -1) * 13 * (i && i < 8 ? 1 : 0); z.push([px + (qx - px) * u + c * w, py + (qy - py) * u + s * w]); }
      inkLine(g, z, 4.5);
    }
    inkLine(g, inkSeg(bxm - c * t.w * 0.45, bym - s * t.w * 0.45, bxm + c * t.w * 0.45, bym + s * t.w * 0.45, 30), 7);
    inkLine(g, inkSeg(ax, ay, bx, by, 30), 11);
  }

  /** Lage des Brandrands zur Zeit t: obere Kante, Seiten, unten. Alles aus ey, t und festen Rauschen (nur Bild). */
  function burnShape(sim, el) {
    const P = PAPER, sh = P.sheet, t = sim.t, k = Math.max(0, Math.min(1, t / P.full)), Y = Math.max(el.ey, P.top0);
    const top = (x) => Y + 20 * edgeNoise(x, 0) + 70 * Math.exp(-(x - sh.x0) / 120) + 70 * Math.exp(-(sh.x1 - x) / 120);
    // unten (Ausgang, dort liegen die Durchgekommenen an der Wand) frisst der Rand nur wenig herein
    const low = (y) => Math.max(0, Math.min(1, (sh.y1 - 260 - y) / 400));
    const side = (y, s) => Math.max(4, 10 + 18 * k + 10 * edgeNoise(y, s) + 110 * low(y) * Math.exp(-(y - Y) / 150) + 24 * k * Math.exp(-(sh.y1 - y) / 140));
    const bot = (x) => sh.y1 - Math.max(3, 6 + 26 * k + 10 * edgeNoise(x, 9));
    return { Y, top, side, bot, k };
  }
  /** Umriss des übrigen Papiers als Punkte mit festen Nummern (id) für Flammen und Funken. */
  function burnOutline(sim, el) {
    // Ecken ohne Stufen: oben und unten nur zwischen den Seitenkanten, die Seiten nur zwischen oberer und unterer Kante
    const sh = PAPER.sheet, B = burnShape(sim, el), pts = [], j = (id, a) => (hash(id, 9) - 0.5) * a;
    const xa = sh.x0 + B.side(B.top(sh.x0 + 60), 7), xb = sh.x1 - B.side(B.top(sh.x1 - 60), 3), ya = B.top(xa), yb = B.top(xb);
    const xc = sh.x0 + B.side(B.bot(sh.x0 + 60), 7), xd = sh.x1 - B.side(B.bot(sh.x1 - 60), 3), yc = B.bot(xc), yd = B.bot(xd);
    for (let i = 0, x = sh.x0; x <= sh.x1; i++, x += 16) if (x > xa && x < xb) pts.push([x, B.top(x) + j(1000 + i, 8), 1000 + i]);
    for (let i = 0, y = 0; y < sh.y1; i++, y += 20) if (y > yb && y < yd) pts.push([sh.x1 - B.side(y, 3) + j(2000 + i, 6), y, 2000 + i]);
    for (let i = Math.floor((sh.x1 - sh.x0) / 16); i >= 0; i--) { const x = sh.x0 + i * 16; if (x > xc && x < xd) pts.push([x, B.bot(x) + j(3000 + i, 5), 3000 + i]); }
    for (let i = Math.floor(sh.y1 / 20); i >= 0; i--) { const y = i * 20; if (y > ya && y < yc) pts.push([sh.x0 + B.side(y, 7) + j(4000 + i, 6), y, 4000 + i]); }
    return { pts, B };
  }
  const outlinePath = (g, pts) => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };

  /** Brandrand über Blatt und Kritzelei, unter den Murmeln. */
  function burnArt(g, el, sim) {
    const P = PAPER, t = sim.t, W = sim.W, H = sim.H, { pts, B } = burnOutline(sim, el);
    // 1 · Verkohlt: alles außerhalb des Umrisses, mit Glutflecken, die langsam atmen
    g.save();
    g.beginPath(); g.rect(-60, -60, W + 120, H + 120); outlinePath(g, pts);
    g.fillStyle = P.char; g.fill('evenodd');
    g.clip('evenodd');
    // Weit über der Kante ist das Papier zu Asche zerfallen: dort liegt der Schreibtisch frei, mit Ascheflecken;
    // nahe der Kante bleibt es verkohlt (Übergang 140 bis 420 über der Kante, nur aus Y und hash)
    const yd = B.Y - 140;
    if (yd > -60) {
      paperDesk(g, { x0: -60, y0: -60, x1: W + 60, y1: yd }, true);
      for (let i = 0; i < 16; i++) {
        const x = hash(i, 91) * W, y = hash(i, 92) * (yd + 60) - 60, rx = 40 + 90 * hash(i, 93), ry = rx * (0.3 + 0.3 * hash(i, 94));
        g.fillStyle = `rgba(150,140,132,${(0.08 + 0.1 * hash(i, 95)).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, rx, ry, 3 * hash(i, 96), 0, TAU); g.fill();
      }
      const cg = g.createLinearGradient(0, B.Y - 420, 0, yd);
      cg.addColorStop(0, 'rgba(16,11,9,0)'); cg.addColorStop(1, P.char);
      g.fillStyle = cg; g.fillRect(-60, B.Y - 420, W + 120, yd - B.Y + 420);
    }
    for (let i = 0; i < 30; i++) {
      const x = hash(i, 1) * W, y = hash(i, 2) * H, q = 100 + 220 * hash(i, 3), a = (0.1 + 0.14 * hash(i, 4)) * (0.8 + 0.2 * Math.sin(t * (0.9 + hash(i, 5)) + 6 * hash(i, 6)));
      const gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(120,34,8,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(120,34,8,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    // Rauch zieht langsam durch das Verkohlte (füllt die leere Fläche über der Kante; Lage aus Zeit und hash)
    for (let i = 0; i < 9; i++) {
      const per = 9 + 6 * hash(i, 81), u = (t / per + hash(i, 82)) % 1, x = W * (0.1 + 0.8 * hash(i, 83)) + 80 * Math.sin(t * 0.3 + 5 * hash(i, 84)), y = B.Y - 60 - u * 1100, q = 160 + 140 * hash(i, 85);
      const a = 0.16 * Math.sin(Math.PI * u), sg = g.createRadialGradient(x, y, 0, x, y, q);
      sg.addColorStop(0, `rgba(92,80,74,${a.toFixed(3)})`); sg.addColorStop(1, 'rgba(92,80,74,0)'); g.fillStyle = sg; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    // Glutpunkte in der Asche nahe der Kante
    for (let i = 0; i < 40; i++) {
      const p = pts[Math.floor(hash(i, 51) * pts.length)], up = 14 + 70 * hash(i, 52), fl = 0.5 + 0.5 * Math.sin(t * (2 + 3 * hash(i, 53)) + 7 * hash(i, 54));
      const x = p[0] + (hash(i, 55) - 0.5) * 50, y = p[2] < 2000 ? p[1] - up : p[1];
      const xx = p[2] >= 2000 && p[2] < 3000 ? p[0] + up : p[2] >= 4000 ? p[0] - up : x, yy = p[2] >= 3000 && p[2] < 4000 ? p[1] + up * 0.5 : y;
      g.fillStyle = `rgba(255,${Math.round(90 + 80 * fl)},30,${(0.25 + 0.5 * fl).toFixed(3)})`; g.beginPath(); g.arc(xx, yy, 1.5 + 2.5 * hash(i, 56), 0, TAU); g.fill();
    }
    g.restore();
    // 2 · Brandsaum innen: braun bis schwarz in vier weichen Stufen
    g.save(); g.beginPath(); outlinePath(g, pts); g.clip();
    g.lineJoin = 'round';
    for (const [w, col, bl] of [[210, 'rgba(150,96,34,0.26)', 30], [110, 'rgba(110,58,16,0.46)', 16], [50, 'rgba(52,24,8,0.78)', 7], [18, '#150c07', 2]]) {
      g.filter = `blur(${bl}px)`; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); outlinePath(g, pts); g.stroke();
    }
    g.filter = 'none';
    g.restore();
    // Brandlöcher der Funken (J9, zweite Nachbesserung)
    sparkHoles(g, el, sim);
    // 3 · Glühende Kante und Flammen, Funkenflug
    const fl = 0.85 + 0.15 * Math.sin(t * 9.3) * Math.sin(t * 5.1 + 1);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); outlinePath(g, pts);
    g.shadowColor = P.glow; g.shadowBlur = 24; g.strokeStyle = `rgba(${P.edge},${(0.8 * fl).toFixed(3)})`; g.lineWidth = 8; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = `rgba(${P.core},${(0.85 * fl).toFixed(3)})`; g.lineWidth = 2.5; g.stroke();
    for (const [x, y, id] of pts) {
      const h = hash(id, 21), topEdge = id < 2000, bottom = id >= 3000 && id < 4000;
      if (h < (topEdge ? 0.42 : bottom ? 0.82 : 0.66)) continue;
      const ph = 9 * hash(id, 24), sp = 6 + 6 * hash(id, 25), flick = 0.72 + 0.2 * Math.sin(t * sp + ph) + 0.08 * Math.sin(t * 2.3 * sp + 2 * ph);
      const s = (topEdge ? 30 + 70 * hash(id, 22) : bottom ? 14 + 24 * hash(id, 22) : 22 + 46 * hash(id, 22)) * flick;
      const lean = (hash(id, 23) - 0.5) * 0.8 + 0.18 * Math.sin(t * 2.1 + ph);
      const flame = (sc, c0, c1) => {
        const gr = g.createLinearGradient(x, y + 6, x, y - s * sc); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr;
        g.beginPath(); g.moveTo(x - s * 0.34 * sc, y + 6); g.quadraticCurveTo(x - s * 0.4 * sc, y - s * 0.45 * sc, x + lean * s * sc, y - s * sc);
        g.quadraticCurveTo(x + s * 0.4 * sc, y - s * 0.4 * sc, x + s * 0.34 * sc, y + 6); g.closePath(); g.fill();
      };
      flame(1, 'rgba(255,110,20,0.78)', 'rgba(255,60,0,0)'); flame(0.58, 'rgba(255,230,120,0.9)', 'rgba(255,170,40,0)');
    }
    // Funken: steigen von der oberen Kante auf (je Funke ein fester Kreislauf aus Zeit und hash)
    const sh = P.sheet;
    for (let i = 0; i < 80; i++) {
      const per = 1.2 + 1.1 * hash(i, 40), u = (t / per + hash(i, 41)) % 1, x0 = sh.x0 + (sh.x1 - sh.x0) * hash(i, 31), y0 = B.top(x0);
      const up = u * (60 + 380 * hash(i, 32)), x = x0 + (hash(i, 35) - 0.5) * 110 * u + 14 * Math.sin(t * 3 + 6 * hash(i, 36)), y = y0 - up, q = (1.4 + 3 * hash(i, 33)) * (1 - 0.5 * u);
      g.fillStyle = `rgba(255,${150 + Math.round(90 * hash(i, 34))},60,${(0.9 * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
    }
    g.restore();
  }
  /** Funkenflug (J9, zweite Nachbesserung): Funken aus dem Zustand am Jäger (sa Abschuss, sx/sy Ziel auf der Ideallinie)
   *  und der Regel (warn, life, R). Reine Funktionen aus Zustand, Zeit und hash (Seek-Regel). */
  function sparkList(sim, el) {
    const S = sim.hunt && sim.hunt.spark, out = [];
    if (!S || !(el.sk > 0)) return out;
    for (let k = 0; k < el.sk; k++) { const a = el['sa' + k]; if (a >= 0) out.push({ k, a, x: el['sx' + k], y: el['sy' + k], w: S.warn, l: S.life, R: S.R * 2 * sim.r, d: 2 * sim.r }); }
    return out;
  }
  /** Fang durch ein Brandloch? (Dann keine Stichflamme von der Kante.) */
  function sparkCatch(sim, el, ct, x, y) {
    for (const s of sparkList(sim, el)) {
      const dx = x - s.x, dy = y - s.y;
      if (ct >= s.a + s.w - 1e-6 && ct <= s.a + s.w + s.l + 1e-6 && dx * dx + dy * dy <= s.R * s.R * 1.05) return true;
    }
    return false;
  }
  /** Brandlöcher (über dem Blatt, unter den Murmeln): erst glimmt die Stelle und wird braun, dann ein Loch mit
   *  Glutrand und kleinen Flammen, danach bleibt ein verkohlter Fleck. */
  function sparkHoles(g, el, sim) {
    const t = sim.t, P = PAPER;
    for (const s of sparkList(sim, el)) {
      const u = t - s.a;
      if (u < 0.2 * s.w) continue;
      const cx = s.x, cy = s.y + 0.7 * s.d, R = s.R;
      if (u < s.w) {
        // Vorwarnung: brauner Fleck wächst, in der Mitte glimmt es
        const k = (u - 0.2 * s.w) / (0.8 * s.w), pulse = 0.6 + 0.4 * Math.sin(t * 15 + s.k);
        const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R * (0.45 + 0.6 * k));
        bg.addColorStop(0, `rgba(96,48,14,${(0.35 + 0.45 * k).toFixed(3)})`); bg.addColorStop(0.7, `rgba(150,92,34,${(0.25 * k).toFixed(3)})`); bg.addColorStop(1, 'rgba(150,92,34,0)');
        g.fillStyle = bg; g.beginPath(); g.ellipse(cx, cy, R * (0.45 + 0.6 * k), R * (0.3 + 0.4 * k), 0, 0, TAU); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter';
        const eg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.6);
        eg.addColorStop(0, `rgba(255,170,50,${(0.25 + 0.6 * k * pulse).toFixed(3)})`); eg.addColorStop(1, 'rgba(255,90,0,0)');
        g.fillStyle = eg; g.beginPath(); g.arc(cx, cy, R * 0.6, 0, TAU); g.fill();
        g.restore();
        continue;
      }
      const v = u - s.w, live = v < s.l;
      // Loch: verkohlt, das Brett fehlt dort
      const after = live ? 0 : Math.min(1, (v - s.l) / 1.2), rr = R * (0.95 - 0.15 * after);
      const hg = g.createRadialGradient(cx, cy, rr * 0.55, cx, cy, rr * 1.25);
      hg.addColorStop(0, live ? P.char : `rgba(34,18,9,${(0.9 - 0.25 * after).toFixed(3)})`); hg.addColorStop(0.75, live ? 'rgba(40,18,6,0.95)' : 'rgba(60,32,12,0.55)'); hg.addColorStop(1, 'rgba(90,50,16,0)');
      g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy, rr * 1.25, rr * 1.05, 0, 0, TAU); g.fill();
      const glow = live ? Math.min(1, v / 0.08) * (v > s.l - 0.25 ? (s.l - v) / 0.25 : 1) : Math.max(0, 1 - (v - s.l) / 1.5) * 0.4;
      if (glow > 0) {
        g.save(); g.globalCompositeOperation = 'lighter';
        g.shadowColor = P.glow; g.shadowBlur = 18; g.strokeStyle = `rgba(${P.edge},${(0.85 * glow).toFixed(3)})`; g.lineWidth = 6;
        g.beginPath();
        for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, q = rr * (1 + 0.1 * Math.sin(5 * a + s.k)); i ? g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.85) : g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.85); }
        g.closePath(); g.stroke(); g.shadowBlur = 0;
        if (live) for (let j = 0; j < 7; j++) {
          const a = -Math.PI + j / 6 * Math.PI, bx = cx + Math.cos(a) * rr, by = cy + Math.sin(a) * rr * 0.85;
          const hgt = rr * (0.5 + 0.5 * hash(s.k * 11 + j, 41)) * (0.75 + 0.25 * Math.sin(t * 14 + j * 1.7)) * glow;
          const fg = g.createLinearGradient(bx, by, bx, by - hgt); fg.addColorStop(0, 'rgba(255,214,120,0.9)'); fg.addColorStop(1, 'rgba(255,80,0,0)');
          g.fillStyle = fg; g.beginPath(); g.moveTo(bx - 7, by); g.quadraticCurveTo(bx - 4, by - hgt * 0.6, bx + 2 * Math.sin(t * 9 + j), by - hgt); g.quadraticCurveTo(bx + 5, by - hgt * 0.5, bx + 7, by); g.closePath(); g.fill();
        }
        g.restore();
      }
    }
  }
  /** Bogen des Funkens: Punkt bei Anteil q (0 Abflug im Feuer, 1 Aufschlag) und Anteil zur Zeit t. */
  function sparkArc(s) {
    const x0 = s.x + (hash(s.k, 31) - 0.5) * 260, y0 = s.y - 420 - 160 * hash(s.k, 32), mx = (x0 + s.x) / 2, my = Math.min(y0, s.y) - 200;
    return (q) => { const a = (1 - q) * (1 - q), b = 2 * q * (1 - q), c = q * q; return [a * x0 + b * mx + c * s.x, a * y0 + b * my + c * (s.y + 0.7 * s.d)]; };
  }
  const sparkQ = (u) => u * u * (3 - 2 * u) * 0.6 + u * 0.4;
  /** Kopf des Funkens zur Zeit t (Welt), bis zum Aufschlag; danach die Stelle selbst. */
  function sparkHead(s, t) { const u = Math.min(1, (t - s.a) / s.w); return u < 0 ? null : sparkArc(s)(sparkQ(u)); }
  /** Funke im Flug (über den Murmeln): aus dem Feuer im Bogen zur Stelle, mit Schweif. */
  function sparkFlight(g, el, sim) {
    const t = sim.t;
    for (const s of sparkList(sim, el)) {
      const u = (t - s.a) / s.w;
      if (u < 0 || u > 1) continue;
      const at = sparkArc(s), q = sparkQ(u);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let j = 12; j >= 1; j--) {
        const qj = q - 0.022 * j;
        if (qj < 0) continue;
        const [x, y] = at(qj), a = 0.5 * (1 - j / 13);
        g.fillStyle = `rgba(255,${120 + 8 * (12 - j)},40,${a.toFixed(3)})`; g.beginPath(); g.arc(x + (hash(s.k * 17 + j, 33) - 0.5) * 6, y, 2 + 5 * (1 - j / 13), 0, TAU); g.fill();
      }
      const [hx, hy] = at(q), hg = g.createRadialGradient(hx, hy, 0, hx, hy, 34);
      hg.addColorStop(0, 'rgba(255,240,190,1)'); hg.addColorStop(0.25, 'rgba(255,170,60,0.85)'); hg.addColorStop(1, 'rgba(255,90,0,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, 34, 0, TAU); g.fill();
      g.restore();
    }
  }
  /** Brandkante über der Stelle x (für Stichflamme und Blick der Murmeln). */
  function burnTop(sim, el, x) { return burnShape(sim, el).top(x); }
  /** Nach den Murmeln: Stichflamme zur Gefangenen, sie glüht, verkohlt und zerfällt zu Asche. */
  function burnFront(g, el, sim) {
    const P = PAPER, t = sim.t, r = sim.r, B = burnShape(sim, el);
    for (let i = 0; i < el.n && i < 24; i++) {
      const age = t - el['ct' + i], rid = el['rid' + i];
      if (age < 0 || age > P.sootT + P.puffT) continue;
      const u = sim.runners.find((q) => q.rid === rid), M = sim.roster[rid];
      if (!u || !M) continue;
      const x = u.pm.x, y = u.pm.y, id = rid * 7 + i, ys = Math.min(B.top(x) + 4, y - r * 0.5);
      // Stichflamme: Zunge von der Kante bis zur Murmel, wächst in 0,1 s heran und wird dann dünner (nicht im Brandloch)
      if (age < P.jetT && !sparkCatch(sim, el, el['ct' + i], x, y)) {
        const grow = Math.min(1, age / 0.1), fade = age < 0.16 ? 1 : 1 - (age - 0.16) / (P.jetT - 0.16), tip = ys + (y - ys) * grow, wob = Math.sin(t * 40 + id) * 6;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [sc, c0, c1] of [[1, `rgba(255,96,16,${(0.85 * fade).toFixed(3)})`, 'rgba(255,60,0,0)'], [0.55, `rgba(255,232,140,${(0.95 * fade).toFixed(3)})`, 'rgba(255,180,60,0)']]) {
          const w = r * 1.15 * sc, gr = g.createLinearGradient(x, tip + r, x, ys - 30);
          gr.addColorStop(0, c0); gr.addColorStop(0.75, c0); gr.addColorStop(1, c1); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - w * 0.5 + wob, ys - 30); g.quadraticCurveTo(x - w * 1.2, (ys + tip) / 2, x - w, tip);
          g.arc(x, tip, w, Math.PI, 0, true); g.quadraticCurveTo(x + w * 1.2, (ys + tip) / 2, x + w * 0.5 + wob, ys - 30); g.closePath(); g.fill();
        }
        const lg = g.createRadialGradient(x, y, 0, x, y, 260); lg.addColorStop(0, `rgba(255,170,60,${(0.5 * fade).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,140,40,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(x, y, 260, 0, TAU); g.fill();
        g.restore();
      }
      // die Murmel: glüht, verkohlt, Kreuz-Augen; dann zerfällt sie in Asche, die aufsteigt
      const puff = Math.max(0, (age - P.sootT) / P.puffT), rr = r * (1 - 0.8 * puff);
      if (puff < 1) {
        const glow = Math.max(0, 1 - age / 0.4);
        if (glow > 0) { g.save(); g.shadowColor = '#ff6a00'; g.shadowBlur = 30; g.fillStyle = `rgba(255,150,40,${(0.7 * glow).toFixed(3)})`; g.beginPath(); g.arc(x, y, r * 1.3, 0, TAU); g.fill(); g.restore(); }
        marble(g, x, y, rr, M.name, M.color, 0, { noShadow: true, cm: M.cm, band: M.band, mood: 'zap', t, id: rid });
        const soot = Math.min(1, Math.max(0, (age - 0.08) / 0.3));
        if (soot > 0) {
          g.save(); g.globalAlpha = 0.7 * soot; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.clip();
          g.fillStyle = '#1c120c'; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); g.restore();
          if (M.cm) castEyes(g, x, y, rr, { mood: 'zap', t }, '#1c120c');
        }
        // kleine Flammen auf der Murmel
        if (age < P.sootT) {
          const f = 1 - age / P.sootT;
          g.save(); g.globalCompositeOperation = 'lighter';
          for (let j = 0; j < 5; j++) {
            const a = -Math.PI / 2 + (j - 2) * 0.55, bx = x + Math.cos(a) * rr * 0.8, by = y + Math.sin(a) * rr * 0.8, hgt = rr * (0.7 + 0.6 * hash(id, j)) * (0.8 + 0.2 * Math.sin(t * 13 + j * 2)) * f;
            const gr = g.createLinearGradient(bx, by, bx, by - hgt); gr.addColorStop(0, 'rgba(255,200,90,0.9)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr;
            g.beginPath(); g.moveTo(bx - rr * 0.2, by); g.quadraticCurveTo(bx, by - hgt * 0.4, bx + Math.sin(t * 7 + j) * 4, by - hgt); g.quadraticCurveTo(bx + rr * 0.1, by - hgt * 0.4, bx + rr * 0.2, by); g.fill();
          }
          g.restore();
        }
        g.save(); g.fillStyle = 'rgba(70,62,58,0.5)';                    // Rauch steigt auf
        for (let j = 0; j < 3; j++) { const a = Math.max(0, age - 0.12 - j * 0.08); if (a <= 0) continue; g.globalAlpha = Math.max(0, 0.7 - a * 0.9); g.beginPath(); g.arc(x + (j - 1) * r * 0.45 + Math.sin(a * 6 + j) * 6, y - r - a * 110, r * (0.22 + 0.55 * a), 0, TAU); g.fill(); }
        g.restore();
      }
      if (puff > 0) {                                                   // Asche: dunkle Flocken mit Glut, steigen und verwehen
        g.save(); g.globalAlpha = Math.max(0, 1 - puff);
        for (let j = 0; j < 12; j++) {
          const a = hash(id, j + 30) * TAU, d = r * (0.2 + 1.3 * puff * hash(id, j + 31)), fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.6 - puff * 70 * (0.5 + hash(id, j + 32));
          g.fillStyle = j % 3 ? '#2a2420' : '#ff8a2a'; g.beginPath(); g.ellipse(fx, fy, r * 0.16, r * 0.1, a, 0, TAU); g.fill();
        }
        g.restore();
      }
    }
  }
  /** Marke im Papier-Level: Die Markierte glimmt (oranger Schein, Glutpunkte), aus ihr steigt ein Rauchfaden. Wie
   *  huntMark: k blendet ein, warn läuft von 0 bis 1 zum Fang hin. */
  function burnMark(g, x, y, r, k, warn, t) {
    const p = 0.5 + 0.5 * Math.sin(t * TAU * 2.4), slot = Math.floor(t * 12);
    g.save(); g.globalAlpha = k;
    // Rauchfaden: weiche graue Kringel, die sich nach oben schlängeln
    for (let j = 0; j < 9; j++) {
      const u = ((t * 0.9 + j / 9) % 1), yy = y - r * (0.9 + (2.2 + 1.6 * warn) * u), xx = x + Math.sin(u * 7 + t * 2.5) * r * 0.35 * u;
      g.fillStyle = `rgba(80,70,66,${((0.34 + 0.2 * warn) * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(xx, yy, r * (0.14 + 0.32 * u), 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    const R = r * (1.9 + 0.4 * warn), gl = g.createRadialGradient(x, y, r * 0.5, x, y, R);
    gl.addColorStop(0, `rgba(255,120,30,${(0.3 + 0.35 * warn).toFixed(3)})`); gl.addColorStop(0.55, `rgba(255,90,10,${(0.2 + 0.25 * warn) * (0.8 + 0.2 * p)})`); gl.addColorStop(1, 'rgba(255,80,0,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    // Glutrand unten an der Murmel und Glutpunkte, die aufblitzen
    g.strokeStyle = `rgba(255,150,50,${(0.45 + 0.45 * warn).toFixed(3)})`; g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y, r * 0.98, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    const n = 3 + Math.round(5 * warn);
    for (let j = 0; j < n; j++) {
      const a = hash(slot, j) * TAU, rr = r * (0.55 + 0.45 * hash(slot, j + 5)), q = r * (0.06 + 0.06 * hash(slot, j + 9));
      g.fillStyle = 'rgba(255,214,120,0.9)'; g.beginPath(); g.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, q, 0, TAU); g.fill();
    }
    g.restore();
  }

  // ---- Lava steigt (J10, THE LAVA IS RISING): dunkles Neon, Lava von unten. Plan Abschnitt 13, Vorlage lava() in
  // docs/reference/buehnen-vorschau.js. Bahnen als Neonröhren (neonStage), Aufwind-Säulen mit steigenden Pfeilen,
  // Lava mit Wellenkante, Schollen, Blasen und Funken (lavaArt), Fontäne beim Fang (lavaFront), Lavabomben aus dem
  // Funkenflug-Zustand (lavaBombs, lavaFlight). Alles nur aus Zustand, Zeit t und hash (Seek-Regel).
  const NEON = {
    cy: '#35e8ff', mg: '#ff4fd8', lm: '#b6ff3c', wall: '#7b6cff', dark: 'rgba(10,14,40,0.92)',
    hot: '#fff27a', jetT: 0.4, sinkT: 0.75, heat: 620, snow: false,
  };
  const NEON_BASE = { ...NEON };                                          // useLook setzt NEON je Stil (LOOKS[..].neon)
  LOOKS.neon = {
    S: { vignette: 'rgba(2,2,14,0.6)', marbleShadow: 'rgba(0,0,0,0.25)' },
    depth: [[0, '#050a1e'], [0.6, '#10092c'], [1, '#2a0714']], gold: 0,
    // Ebene 1 (0,15-fach): Neonraster 90 E und ferne Lichter (Stadt in der Tiefe), die langsam atmen
    far(g, v, t) {
      g.strokeStyle = 'rgba(90,130,255,0.085)'; g.lineWidth = 2; g.beginPath();
      for (let y = Math.floor(v.y0 / 90) * 90; y <= v.y1; y += 90) { g.moveTo(v.x0, y); g.lineTo(v.x1, y); }
      for (let x = Math.floor(v.x0 / 90) * 90; x <= v.x1; x += 90) { g.moveTo(x, v.y0); g.lineTo(x, v.y1); }
      g.stroke();
      const cell = 230, c0 = Math.floor(v.x0 / cell) - 1, c1 = Math.floor(v.x1 / cell) + 1, r0 = Math.floor(v.y0 / cell) - 1, r1 = Math.floor(v.y1 / cell) + 1;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const h = hash(c * 13 + 5, r * 7 + 3);
        if (h > 0.45) continue;
        const x = (c + hash(c, r + 50)) * cell, y = (r + hash(r, c + 70)) * cell, q = 2 + 3 * hash(c + 9, r);
        const col = h < 0.15 ? '53,232,255' : h < 0.3 ? '255,79,216' : '182,255,60', a = 0.25 + 0.2 * Math.sin(t * (0.6 + h) + 9 * h);
        const rg = g.createRadialGradient(x, y, 0, x, y, q * 6); rg.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); rg.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = rg; g.fillRect(x - q * 6, y - q * 6, q * 12, q * 12);
      }
    },
    // Ebene 2 (0,5-fach): große Pfeile nach oben, alle 520 E, in zwei Spalten versetzt
    mid(g, v) {
      g.lineWidth = 34; g.lineJoin = 'miter'; g.lineCap = 'butt';
      const sy = 520, r0 = Math.floor(v.y0 / sy) - 1, r1 = Math.ceil(v.y1 / sy) + 1;
      for (let r = r0; r <= r1; r++) {
        const x = 240 + 300 * (((r % 2) + 2) % 2), y = r * sy;
        g.strokeStyle = 'rgba(70,220,255,0.075)'; g.beginPath(); g.moveTo(x - 240, y + 130); g.lineTo(x, y); g.lineTo(x + 240, y + 130); g.stroke();
        g.strokeStyle = 'rgba(70,220,255,0.045)'; g.beginPath(); g.moveTo(x - 240, y + 260); g.lineTo(x, y + 130); g.lineTo(x + 240, y + 260); g.stroke();
      }
    },
  };
  LOOKS.neonHoch = LOOKS.neon;
  // Winterfassung (Sonderfolge Geburtsmonate, 22.12.2026): Lichterketten-Farben Rot, Grün, Gold, Schnee auf den Böden,
  // ferne Tannen und fallende Flocken. Nur Farben und Hintergrund, die Lava bleibt gleich
  LOOKS.neonXmas = {
    S: LOOKS.neon.S, gold: 0,
    depth: [[0, '#06182a'], [0.6, '#0a2233'], [1, '#2a0f14']],
    neon: { cy: '#3dff94', mg: '#ff4a5e', lm: '#ffd34d', wall: '#a9cdf5', snow: true },
    far(g, v, t) {
      // Flocken: Lage aus Zelle und Zeit, fallen langsam und pendeln
      const cell = 120, fall = t * 46, c0 = Math.floor(v.x0 / cell) - 1, c1 = Math.floor(v.x1 / cell) + 1;
      const r0 = Math.floor((v.y0 - fall) / cell) - 1, r1 = Math.floor((v.y1 - fall) / cell) + 1;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const h = hash(c * 11 + 3, r * 17 + 7), q = 2 + 4.5 * hash(c + 31, r + 5);
        const x = (c + h) * cell + 14 * Math.sin(t * (0.5 + h) + 20 * h), y = (r + hash(r + 9, c + 41)) * cell + fall;
        g.fillStyle = `rgba(235,246,255,${(0.16 + 0.34 * h).toFixed(3)})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
      }
    },
    mid(g, v) {
      const sy = 520, r0 = Math.floor(v.y0 / sy) - 1, r1 = Math.ceil(v.y1 / sy) + 1;
      for (let r = r0; r <= r1; r++) {
        const x = 240 + 300 * (((r % 2) + 2) % 2), y = r * sy;
        g.fillStyle = 'rgba(70,190,140,0.10)';
        for (let k = 0; k < 3; k++) { const w = 95 + 55 * k, y0 = y + 105 * k; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w, y0 + 165); g.lineTo(x - w, y0 + 165); g.closePath(); g.fill(); }
        g.fillRect(x - 22, y + 375, 44, 60);
      }
    },
  };
  /** Neonröhre entlang pts (Breite w wie die Bahn): Glühen in der Farbe, dunkler Kern, feine weiße Innenlinie. */
  function neonTube(g, pts, w, col, a = 1) {
    g.save(); g.globalAlpha = a; g.lineJoin = 'round'; g.lineCap = 'round';
    const line = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
    line(); g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = w; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = Math.max(2, w - 7); g.stroke();
    g.strokeStyle = NEON.dark; g.lineWidth = Math.max(1, w - 10); g.stroke();
    g.restore();
  }
  /** Bahnen des Lava-Levels: Wände violett und blasser, Böden abwechselnd Cyan und Magenta, der Ausgang Lime. */
  function neonStage(g, sim, v) {
    const tr = sim.stage.tracks;
    let k = 0;
    const floors = tr.filter((t) => t.kind !== 'wall'), top = floors.reduce((m, t) => Math.min(m, t.pts[0][1]), Infinity);
    for (const t of tr) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of t.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const wall = t.kind === 'wall', i = wall ? -1 : t.cont ? k - 1 : k++;        // cont: zweites Stück eines geteilten Bodens
      if (x1 + 40 < v.x0 || x0 - 40 > v.x1 || y1 + 40 < v.y0 || y0 - 40 > v.y1) continue;
      if (wall) { neonTube(g, t.pts, t.w, NEON.wall, 0.55); continue; }
      neonTube(g, t.pts, t.w, t.pts[0][1] === top ? NEON.lm : i % 2 ? NEON.mg : NEON.cy);
      if (NEON.snow) neonSnow(g, t.pts, t.w);
    }
  }
  /** Schnee auf einem Boden (neonXmas): weiße Kante mit Häufchen auf der Oberseite. */
  function neonSnow(g, pts, w) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#f4faff'; g.fillStyle = '#f4faff'; g.lineWidth = 6;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - w / 2 + 1) : g.moveTo(x, y - w / 2 + 1))); g.stroke();
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax), n = Math.floor(L / 38);
      for (let k = 0; k < n; k++) {
        const h = hash(Math.round(ax) + k * 7, Math.round(ay) + 3), f = (k + 0.2 + 0.6 * h) / n;
        g.beginPath(); g.ellipse(ax + (bx - ax) * f, ay + (by - ay) * f - w / 2 + 3, 9 + 11 * h, 3 + 3.5 * h, a, 0, TAU); g.fill();
      }
    }
    g.restore();
  }
  /** Bewegte Teile und Zonen in Neon: Aufwind-Säulen (steigende Pfeile), Querstrom (Pfeile zur Seite),
   *  Klappen des Startregals, Tor vor dem Ausgang (verblasst beim Öffnen), Drehkreuz. */
  function neonElement(g, el, sim, rt) {
    const t = sim.t;
    if (el.type === 'lavaev') { lavaEvents(g, el, sim); return; }
    if (el.type === 'area' && el.kind === 'blower') {
      const z = el.z || el, w = z.x1 - z.x0, h = z.y1 - z.y0, side = !!z.fx;
      if (side) {
        const dir = z.fx > 0 ? 1 : -1, cy = (z.y0 + z.y1) / 2, n = Math.max(1, Math.floor(w / 70));
        g.save(); g.strokeStyle = NEON.lm; g.shadowColor = NEON.lm; g.shadowBlur = 12; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 0; i < n; i++) {
          const u = ((i / n + t * 0.9) % 1), x = dir > 0 ? z.x0 + u * w : z.x1 - u * w, a = Math.sin(Math.PI * u);
          g.globalAlpha = 0.55 * a; g.beginPath(); g.moveTo(x - dir * 10, cy - 12); g.lineTo(x + dir * 4, cy); g.lineTo(x - dir * 10, cy + 12); g.stroke();
        }
        g.restore();
        return;
      }
      g.save();
      const cg = g.createLinearGradient(z.x0, 0, z.x1, 0);
      cg.addColorStop(0, 'rgba(53,232,255,0)'); cg.addColorStop(0.5, 'rgba(53,232,255,0.10)'); cg.addColorStop(1, 'rgba(53,232,255,0)');
      g.fillStyle = cg; g.fillRect(z.x0, z.y0, w, h);
      // steigende Pfeile: Lage nur aus t (Abstand 150 E, 260 E/s)
      g.beginPath(); g.rect(z.x0, z.y0, w, h); g.clip();
      g.strokeStyle = NEON.cy; g.shadowColor = NEON.cy; g.shadowBlur = 10; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
      const step = 150, off = (t * 260) % step, cx = (z.x0 + z.x1) / 2, hw = Math.min(22, w * 0.18);
      for (let y = z.y1 + step - off; y > z.y0 - step; y -= step) {
        const a = Math.max(0, Math.min(1, (z.y1 - y) / 120, (y - z.y0) / 160));
        g.globalAlpha = 0.5 * a; g.beginPath(); g.moveTo(cx - hw, y + hw * 0.7); g.lineTo(cx, y); g.lineTo(cx + hw, y + hw * 0.7); g.stroke();
      }
      g.restore();
      return;
    }
    if (el.type === 'gate' && el.kind === 'sprint') {
      const f = el.frac(rt || 0);
      if (f > 0.97) return;
      for (const b of el.bodies) for (const s of b.shapes) neonTube(g, [[s.wax, s.way], [s.wbx, s.wby]], Math.max(10, 2 * s.rad), '#ff3b5c', 1 - f);
      return;
    }
    if (el.type === 'gate' && el.kind === 'shelf') {
      for (const b of el.bodies) for (const s of b.shapes) neonTube(g, [[s.wax, s.way], [s.wbx, s.wby]], Math.max(10, 2 * s.rad), NEON.mg);
      return;
    }
    if (el.type === 'turnstile') {
      for (const b of el.bodies) for (const s of b.shapes) neonTube(g, [[s.wax, s.way], [s.wbx, s.wby]], Math.max(10, 2 * s.rad), NEON.lm);
      g.save(); g.shadowColor = NEON.lm; g.shadowBlur = 16; g.fillStyle = NEON.lm; g.beginPath(); g.arc(el.x, el.y, 13, 0, TAU); g.fill();
      g.fillStyle = NEON.dark; g.beginPath(); g.arc(el.x, el.y, 6, 0, TAU); g.fill(); g.restore();
    }
  }
  /** Ausgang (Ziellinie im Lava-Level): Neonrahmen mit Schild EXIT darüber, grün blinkend nach dem Sieg. */
  function neonExit(g, f, sim) {
    const x = f.ax, y0 = Math.min(f.ay, f.by), y1 = Math.max(f.ay, f.by), won = sim.winnerT >= 0;
    const a = won ? 0.75 + 0.25 * Math.sin((sim.t - sim.winnerT) * TAU * 2.5) : 0.85 + 0.15 * Math.sin(sim.t * TAU * 0.8);
    neonTube(g, [[x, y1 + 6], [x, y0 - 10]], 10, NEON.lm, a);
    g.save(); g.globalAlpha = a; g.shadowColor = NEON.lm; g.shadowBlur = 22;
    text(g, 'EXIT', x, y0 - 34, 46, { align: 'center', weight: 900, spacing: 4, color: NEON.lm, outline: true });
    g.restore();
  }
  /** Kante der Lava über x zur Zeit t (Welt): ey plus zwei Wellen. */
  const lavaWave = (ey, x, t) => ey + 11 * Math.sin(x / 92 + t * 1.4) + 6 * Math.sin(x / 37 - t * 2.3);
  /** Hitze über der Lava (hinter den Murmeln, über den Bahnen). */
  function lavaHeat(g, el, sim, v) {
    const y = el.ey, hg = g.createLinearGradient(0, y - NEON.heat, 0, y);
    hg.addColorStop(0, 'rgba(255,90,20,0)'); hg.addColorStop(1, 'rgba(255,90,20,0.42)');
    g.fillStyle = hg; g.fillRect(v.x0, y - NEON.heat, v.x1 - v.x0, NEON.heat + 20);
  }
  /** Lava (nach den Bahnen, vor den Murmeln): Wellenkante, Verlauf, Schollen und Adern, Blasen, helle Kante, Funken. */
  function lavaArt(g, el, sim, v) {
    const t = sim.t, ey = el.ey, x0 = v.x0 - 20, x1 = v.x1 + 20;
    if (ey - 30 > v.y1) return;
    const W = (x) => lavaWave(ey, x, t), step = 12, xs = Math.floor(x0 / step) * step;
    g.save();
    g.beginPath(); g.moveTo(xs, v.y1 + 40); for (let x = xs; x <= x1 + step; x += step) g.lineTo(x, W(x)); g.lineTo(x1 + step, v.y1 + 40); g.closePath();
    const lg = g.createLinearGradient(0, ey - 20, 0, ey + 460);
    lg.addColorStop(0, NEON.hot); lg.addColorStop(0.05, '#ffb62a'); lg.addColorStop(0.24, '#f2600f'); lg.addColorStop(0.6, '#b0200a'); lg.addColorStop(1, '#4a0806');
    g.fillStyle = lg; g.fill(); g.clip();
    // Schollen treiben langsam zur Seite (Lage aus Zelle, Zeit und hash); helle Adern darüber
    const cw = 260, c0 = Math.floor((x0 - 400) / cw), c1 = Math.ceil((x1 + 400) / cw);
    for (let c = c0; c <= c1; c++) for (let j = 0; j < 3; j++) {
      const h = hash(c * 5 + j, 41), dir = j % 2 ? 1 : -1, x = c * cw + cw * hash(c, j + 42) + dir * t * (6 + 8 * h), y = ey + 70 + j * 140 + 90 * hash(c, j + 43), q = 34 + 60 * hash(c, j + 44);
      if (y - q > v.y1 || x + 2 * q < x0 || x - 2 * q > x1) continue;
      g.fillStyle = `rgba(80,12,6,${(0.25 + 0.3 * h).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, q * 1.7, q * 0.42, (hash(c, j + 45) - 0.5) * 0.3, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,220,110,0.5)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 26, y - 22, q * 1.2, q * 0.2, 0, Math.PI, TAU); g.stroke();
    }
    // Blasen: wachsen an der Kante und platzen (Zyklus je Stelle, aus t)
    const bw = 64, b0 = Math.floor(x0 / bw), b1 = Math.ceil(x1 / bw);
    for (let c = b0; c <= b1; c++) {
      const per = 1.1 + 1.3 * hash(c, 51), u = (t / per + hash(c, 52)) % 1, x = c * bw + bw * hash(c, 53), y = W(x) + 10 + 40 * hash(c, 54), q = (6 + 16 * hash(c, 55)) * Math.min(1, u * 1.4);
      if (u > 0.85) { g.strokeStyle = `rgba(255,248,200,${(1 - (u - 0.85) / 0.15).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q * (1 + 2 * (u - 0.85)), Math.PI * 1.05, Math.PI * 1.95); g.stroke(); continue; }
      g.fillStyle = 'rgba(255,240,150,0.55)'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
      g.strokeStyle = '#fff8c8'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, q, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    }
    g.restore();
    // helle Kante und Funken
    g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#ffae00'; g.shadowBlur = 40; g.strokeStyle = '#fff3b0'; g.lineWidth = 7;
    g.beginPath(); for (let x = xs; x <= x1 + step; x += step) (x === xs ? g.moveTo(x, W(x)) : g.lineTo(x, W(x))); g.stroke();
    g.shadowBlur = 10; g.lineCap = 'round';
    const sw = 22, s0 = Math.floor(x0 / sw), s1 = Math.ceil(x1 / sw);
    for (let c = s0; c <= s1; c++) {
      const per = 0.9 + 1.4 * hash(c, 61), u = (t / per + hash(c, 62)) % 1, h2 = hash(c, 63), x = c * sw + sw * hash(c, 64) + (hash(c, 65) - 0.5) * 30 * u, y = W(x) - 6 - u * (60 + 420 * h2 * h2), l = 8 + 16 * hash(c, 66);
      g.strokeStyle = `rgba(255,${160 + Math.round(80 * hash(c, 67))},70,${(0.9 * (1 - u)).toFixed(3)})`; g.lineWidth = 2 + 3 * hash(c, 68);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(c, 69) - 0.5) * 8, y + l); g.stroke();
    }
    g.restore();
  }
  /** Lavabombe: Stelle (Vorwarnung) und Pfütze unter den Murmeln. Vorwarnung: rot blinkender Ring auf dem Boden, der
   *  sich zusammenzieht; dann liegt life Sekunden glühende Lava dort, danach kühlt sie zu dunkler Kruste ab. */
  function lavaBombs(g, el, sim) {
    const t = sim.t;
    for (const s of sparkList(sim, el)) {
      const u = t - s.a, cx = s.x, cy = s.y + 0.7 * s.d, R = s.R;
      if (u < 0) continue;
      if (u < s.w) {
        const k = u / s.w, on = Math.sin(t * TAU * (3 + 4 * k)) > -0.2 ? 1 : 0.35;
        g.save(); g.shadowColor = '#ff3b3b'; g.shadowBlur = 18; g.strokeStyle = `rgba(255,70,70,${(0.9 * on).toFixed(3)})`; g.lineWidth = 5;
        g.beginPath(); g.ellipse(cx, cy, R * (1.6 - 0.6 * k), R * (0.5 - 0.15 * k), 0, 0, TAU); g.stroke();
        g.fillStyle = `rgba(255,60,40,${(0.18 * on + 0.2 * k).toFixed(3)})`; g.fill(); g.restore();
        continue;
      }
      const v = u - s.w, live = v < s.l, cool = live ? 0 : Math.min(1, (v - s.l) / 1.0);
      if (cool >= 1 && v - s.l > 2.5) continue;
      const fade = live ? 1 : Math.max(0, 1 - (v - s.l - 1) / 1.5);
      g.save(); g.globalAlpha = fade;
      const pg = g.createRadialGradient(cx, cy - R * 0.2, 0, cx, cy, R * 1.25);
      if (cool < 1) { pg.addColorStop(0, `rgba(255,242,122,${(1 - cool).toFixed(3)})`); pg.addColorStop(0.45, `rgba(242,96,15,${(1 - 0.6 * cool).toFixed(3)})`); }
      else { pg.addColorStop(0, 'rgba(60,20,14,0.9)'); pg.addColorStop(0.45, 'rgba(50,16,12,0.85)'); }
      pg.addColorStop(1, cool < 1 ? `rgba(120,20,8,${(0.9 - 0.5 * cool).toFixed(3)})` : 'rgba(30,10,8,0)');
      g.fillStyle = pg; g.beginPath();
      for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI, q = R * (1.2 + 0.08 * Math.sin(5 * a + t * 3 + s.k)); g.lineTo(cx - Math.cos(a) * q, cy - Math.sin(a) * q * 0.55); }
      g.closePath(); g.fill();
      if (live) {
        g.globalCompositeOperation = 'lighter';
        const gl = g.createRadialGradient(cx, cy, 0, cx, cy, R * 2.4); gl.addColorStop(0, 'rgba(255,140,30,0.45)'); gl.addColorStop(1, 'rgba(255,90,0,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * 2.4, 0, TAU); g.fill();
        for (let j = 0; j < 5; j++) {
          const per = 0.5 + 0.4 * hash(s.k * 7 + j, 71), q = ((v / per) + hash(s.k, j + 72)) % 1, bx = cx + (hash(s.k * 3 + j, 73) - 0.5) * R * 1.8, by = cy - R * 0.3 - q * R * 1.4;
          g.fillStyle = `rgba(255,220,120,${(0.9 * (1 - q)).toFixed(3)})`; g.beginPath(); g.arc(bx, by, 2.5 + 2 * hash(j, s.k), 0, TAU); g.fill();
        }
      }
      g.restore();
    }
  }
  /** Bogen der Lavabombe: aus der Lava (unter der Stelle) hoch über die Stelle und hinab. */
  function bombArc(s, ey) {
    const x0 = s.x + (hash(s.k, 31) - 0.5) * 300, y0 = Math.max(ey, s.y + 200), mx = (x0 + s.x) / 2, my = Math.min(y0, s.y) - 360 - 120 * hash(s.k, 32);
    return (q) => { const a = (1 - q) * (1 - q), b = 2 * q * (1 - q), c = q * q; return [a * x0 + b * mx + c * s.x, a * y0 + b * my + c * (s.y + 0.7 * s.d)]; };
  }
  /** Kopf der Lavabombe zur Zeit t (Welt), bis zum Aufschlag; danach die Stelle selbst. */
  function bombHead(s, ey, t) { const u = Math.min(1, (t - s.a) / s.w); return u < 0 ? null : bombArc(s, ey)(u * u * (3 - 2 * u) * 0.6 + u * 0.4); }
  /** Lavabombe im Flug (über den Murmeln): glühender Klumpen mit dunkler Kruste und Schweif. */
  function lavaFlight(g, el, sim) {
    const t = sim.t;
    for (const s of sparkList(sim, el)) {
      const u = (t - s.a) / s.w;
      if (u < 0 || u > 1) continue;
      const at = bombArc(s, el.ey), q = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let j = 12; j >= 1; j--) {
        const qj = q - 0.025 * j;
        if (qj < 0) continue;
        const [x, y] = at(qj), a = 0.55 * (1 - j / 13);
        g.fillStyle = `rgba(255,${110 + 8 * (12 - j)},30,${a.toFixed(3)})`; g.beginPath(); g.arc(x + (hash(s.k * 17 + j, 33) - 0.5) * 8, y, 3 + 7 * (1 - j / 13), 0, TAU); g.fill();
      }
      const [hx, hy] = at(q), R = 0.42 * s.d, hg = g.createRadialGradient(hx, hy, 0, hx, hy, R * 2.6);
      hg.addColorStop(0, 'rgba(255,200,80,0.8)'); hg.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, R * 2.6, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
      const bg = g.createRadialGradient(hx - R * 0.3, hy - R * 0.3, 0, hx, hy, R);
      bg.addColorStop(0, NEON.hot); bg.addColorStop(0.5, '#ff7a1a'); bg.addColorStop(1, '#8a1a08');
      g.fillStyle = bg; g.beginPath(); g.arc(hx, hy, R, 0, TAU); g.fill();
      g.fillStyle = 'rgba(50,14,8,0.7)';
      for (let j = 0; j < 3; j++) { const a = t * 6 + j * 2.1 + s.k; g.beginPath(); g.ellipse(hx + Math.cos(a) * R * 0.45, hy + Math.sin(a) * R * 0.45, R * 0.3, R * 0.18, a, 0, TAU); g.fill(); }
      g.restore();
    }
  }
  /** Nach den Murmeln: Fontäne aus der Lava zur Gefangenen; sie glüht auf, fällt in die Lava und versinkt. Ein Fang
   *  durch eine Bombe zeigt keine Fontäne, die Murmel versinkt dort in der Pfütze. */
  function lavaFront(g, el, sim) {
    const t = sim.t, r = sim.r;
    for (let i = 0; i < el.n && i < 24; i++) {
      const ct = el['ct' + i], age = t - ct, rid = el['rid' + i];
      if (age < 0 || age > NEON.jetT + NEON.sinkT + 0.3) continue;
      const u = sim.runners.find((q) => q.rid === rid), M = sim.roster[rid];
      if (!u || !M) continue;
      const x = u.pm.x, y = u.pm.y, id = rid * 7 + i, bomb = sparkCatch(sim, el, ct, x, y), ys = lavaWave(el.ey, x, t);
      // Fontäne: Säule von der Kante bis über die Murmel, wächst in 0,12 s, fällt dann in sich zusammen
      if (!bomb && age < NEON.jetT + 0.25 && ys > y) {
        const grow = Math.min(1, age / 0.12), fall = age < NEON.jetT ? 0 : (age - NEON.jetT) / 0.25, tip = ys + (y - r * 1.6 - ys) * grow * (1 - fall), wob = Math.sin(t * 30 + id) * 5;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [sc, c0] of [[1.25, 'rgba(255,96,16,0.9)'], [0.6, 'rgba(255,242,150,0.95)']]) {
          const w = r * sc, gr = g.createLinearGradient(x, ys, x, tip);
          gr.addColorStop(0, c0); gr.addColorStop(1, 'rgba(255,160,40,0.55)'); g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - w * 1.3, ys + 6); g.quadraticCurveTo(x - w * 0.9 + wob, (ys + tip) / 2, x - w * 0.8, tip);
          g.arc(x, tip, w * 0.8, Math.PI, 0); g.quadraticCurveTo(x + w * 0.9 + wob, (ys + tip) / 2, x + w * 1.3, ys + 6); g.closePath(); g.fill();
        }
        for (let j = 0; j < 9; j++) {                                 // Spritzer an der Spitze
          const a = -Math.PI * (0.15 + 0.7 * hash(id, j)), d = r * (0.6 + 1.8 * hash(id, j + 9)) * Math.min(1, age / 0.25), q = Math.max(0, age - 0.05);
          g.fillStyle = `rgba(255,${180 + Math.round(60 * hash(id, j + 3))},80,${Math.max(0, 0.9 - age * 1.4).toFixed(3)})`;
          g.beginPath(); g.arc(x + Math.cos(a) * d, tip + Math.sin(a) * d + 900 * q * q, 3 + 4 * hash(id, j + 5), 0, TAU); g.fill();
        }
        const lg = g.createRadialGradient(x, y, 0, x, y, 280); lg.addColorStop(0, `rgba(255,150,40,${(0.5 * (1 - fall)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,120,30,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(x, y, 280, 0, TAU); g.fill();
        g.restore();
      }
      // die Murmel: glüht, dann fällt sie (bei der Bombe sinkt sie an Ort und Stelle), oberhalb der Lava sichtbar
      const k = Math.max(0, age - NEON.jetT * (bomb ? 0.2 : 1)), dy = bomb ? Math.min(2.2 * r, k * 3 * r) : 1600 * k * k, my = y + dy;
      const surf = bomb ? y + 0.9 * r : Math.min(ys, lavaWave(el.ey, x, t));
      if (my - r > surf) continue;
      g.save(); g.beginPath(); g.rect(x - 3 * r, my - 4 * r, 6 * r, surf - (my - 4 * r)); g.clip();
      g.shadowColor = '#ff7a00'; g.shadowBlur = 30; g.fillStyle = `rgba(255,140,30,${Math.min(0.9, 0.3 + age * 2).toFixed(3)})`; g.beginPath(); g.arc(x, my, r * 1.2, 0, TAU); g.fill();
      g.shadowBlur = 0;
      marble(g, x, my, r, M.name, M.color, 0, { noShadow: true, cm: M.cm, band: M.band, mood: 'fear', look: [0, 1], t, id: rid });
      const hot = Math.min(0.75, age * 1.6);
      g.globalAlpha = hot; g.globalCompositeOperation = 'source-atop';
      const hg = g.createLinearGradient(0, my + r, 0, my - r); hg.addColorStop(0, '#ffb62a'); hg.addColorStop(1, 'rgba(255,90,20,0.3)');
      g.fillStyle = hg; g.beginPath(); g.arc(x, my, r, 0, TAU); g.fill();
      g.restore();
    }
  }
  /** Marke im Lava-Level: Die Markierte glüht rot und schwitzt (Tropfen fliegen seitlich weg). Kein Warnschild.
   *  Wie huntMark: k blendet ein, warn läuft von 0 bis 1 zum Fang hin. */
  // ------------------------------------------------------------------ Mini-Ereignisse der Lava (J10 Nachbesserung)
  // Alles aus dem Zustand des Bausteins lavaev und der Zeit (Seek-Regel). Kapseln sind Neon-Kapseln mit Blitz (Inhalt
  // erst beim Aufnehmen: BOOST lime, TURBO cyan, ROCKET magenta); bröckelnder Boden blinkt, zerfällt und baut sich wieder auf;
  // Sprungpolster ist ein Lime-Federblech; die Tempo-Spuren zeichnet lavaEvFront.
  const EVC = ['#b6ff3c', '#35e8ff', '#ff4fd8'];
  /** Farbe eines Bodens wie in neonStage (Zählung der Böden ohne Fortsetzungsstücke). */
  function neonFloorCol(sim, ti) {
    const tr = sim.stage.tracks, floors = tr.filter((t) => t.kind !== 'wall'), top = floors.reduce((m, t) => Math.min(m, t.pts[0][1]), Infinity);
    let k = 0;
    for (let i = 0; i < ti; i++) if (tr[i].kind !== 'wall' && !tr[i].cont) k++;
    return tr[ti].pts[0][1] === top ? NEON.lm : k % 2 ? NEON.mg : NEON.cy;
  }
  const evHash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function lavaEvents(g, el, sim) {
    const t = sim.t, r = sim.r, E = el.EV;
    // 1 · Bröckelnder Boden
    el.segs.forEach((s, j) => {
      const ua = el['ua' + j], uc = el['uc' + j], col = neonFloorCol(sim, s.ti), pts = [[s.x0, s.ya], [s.x1, s.yb]];
      if (ua < 0 || t < ua) { neonTube(g, pts, 20, col); crackLines(g, s, 0.25, j); return; }
      const w = t - ua;
      if (w < E.warn) {                                    // Warnung: blinkt orange, Risse wachsen, zittert
        const bl = 0.5 + 0.5 * Math.sin(w * TAU * 7), jx = Math.sin(w * 91) * 1.6;
        g.save(); g.translate(jx, 0); neonTube(g, pts, 20, bl > 0.5 ? '#ff8a3c' : col); crackLines(g, s, 0.25 + 0.75 * w / E.warn, j); g.restore();
        return;
      }
      const gone = w - E.warn;
      // Bruchstücke fallen (sechs Stücke, je eigener Dreh aus festem Wert)
      if (gone < 1.4) {
        g.save();
        for (let i = 0; i < 6; i++) {
          const f = (i + 0.5) / 6, px = s.x0 + (s.x1 - s.x0) * f, py = s.ya + (s.yb - s.ya) * f, vx = (evHash(i, j) - 0.5) * 120;
          const x = px + vx * gone, y = py + 0.5 * 1500 * gone * gone, a = (evHash(j, i) - 0.5) * 8 * gone, L = (s.x1 - s.x0) / 6 * 0.9;
          g.globalAlpha = Math.max(0, 1 - gone / 1.4); g.save(); g.translate(x, y); g.rotate(a);
          g.shadowColor = col; g.shadowBlur = 12; g.strokeStyle = col; g.lineWidth = 12; g.lineCap = 'round';
          g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); g.restore();
        }
        g.restore();
      }
      // wieder da: baut sich von den Enden her auf (0,35 s)
      if (uc >= 0 && t >= uc) {
        const q = Math.min(1, (t - uc) / 0.35), mx = (s.x0 + s.x1) / 2, my = (s.ya + s.yb) / 2;
        neonTube(g, [[s.x0, s.ya], [s.x0 + (mx - s.x0) * q, s.ya + (my - s.ya) * q]], 20, col, q);
        neonTube(g, [[s.x1, s.yb], [s.x1 + (mx - s.x1) * q, s.yb + (my - s.yb) * q]], 20, col, q);
      } else {                                            // offen: gestrichelte Kante als Hinweis
        g.save(); g.setLineDash([8, 12]); g.strokeStyle = 'rgba(255,138,60,0.45)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(s.x0, s.ya); g.lineTo(s.x1, s.yb); g.stroke(); g.restore();
      }
    });
    // 2 · Sprungpolster (nur das aus dem Plan; die anderen Kandidaten bleiben unsichtbar)
    const pl = el.plan(sim), P = el.pads[pl.pad];
    if (P) {
      const used = el.pr >= 0, k = used ? Math.min(1, (t - el.pt) / 0.25) : 0, sq = used ? Math.max(0, 1 - (t - el.pt) / 0.18) : 0;
      g.save(); g.translate(P.x, P.y); g.rotate(P.a);
      const w = 1.5 * r, hh = r * (0.55 + 0.35 * (used ? Math.min(1, (t - el.pt) / 0.12) : 0)) * (1 - 0.6 * sq);
      g.globalAlpha = used ? 1 - 0.6 * k : 1;
      g.strokeStyle = NEON.lm; g.shadowColor = NEON.lm; g.shadowBlur = used ? 8 : 16 + 8 * Math.sin(t * TAU * 1.5); g.lineWidth = 4; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-w * 0.7, -6);
      for (let i = 1; i <= 4; i++) g.lineTo((i % 2 ? -1 : 1) * w * 0.5, -6 - hh * i / 4);   // Feder im Zickzack
      g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(-w, -6 - hh); g.lineTo(w, -6 - hh); g.stroke();
      if (!used) {                                         // Pfeil nach oben, atmet
        const b = 0.5 + 0.5 * Math.sin(t * TAU * 1.2);
        g.lineWidth = 3; g.globalAlpha = 0.5 + 0.4 * b; g.beginPath();
        g.moveTo(-r * 0.4, -hh - r * 0.6 - 6 * b); g.lineTo(0, -hh - r * 1.0 - 6 * b); g.lineTo(r * 0.4, -hh - r * 0.6 - 6 * b); g.stroke();
      }
      g.restore();
    }
    // 3 · Kapseln: liegen fest (Plan). Gesperrt klein, grau, mit Schloss und ohne Puls; beim Scharfwerden (ca) ploppen
    // sie auf und schweben dann pulsierend; beim Nehmen (ct) fliegen sie in 0,16 s in die Murmel und sind danach ganz weg
    const C = pl.caps;
    for (let c = 0; c < C.length; c++) {
      const q = C[c], ct = el['ct' + c], ca = el['ca' + c], y0 = q.y - r * 0.35;
      if (ct >= 0 && t >= ct) {
        const w = t - ct, u = w < CAP_SUCK ? sim.runners.find((p) => p.rid === el['cr' + c]) : null;
        if (!u) continue;
        const e = w / CAP_SUCK, ee = e * e;
        lavaCapsule(g, q.x + (u.pm.x - q.x) * ee, y0 + (u.pm.y - y0) * ee, r * 1.08 * (1 - 0.65 * e), t + c * 0.37, q.kind, q.dir, true, 9);
        continue;
      }
      const on = ca >= 0 && t >= ca, bob = on ? r * 0.12 * Math.sin(t * TAU * 0.8 + c * 1.7) * Math.min(1, (t - ca) / 0.4) : 0;
      lavaCapsule(g, q.x, y0 - bob, r * 1.08, t + c * 0.37, q.kind, q.dir, on, on ? t - ca : 0);
    }
  }
  function crackLines(g, s, k, j) {
    if (k <= 0) return;
    g.save(); g.strokeStyle = `rgba(255,180,90,${(0.35 + 0.5 * k).toFixed(3)})`; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const f = 0.15 + 0.7 * evHash(i + 3, j), x = s.x0 + (s.x1 - s.x0) * f, y = s.ya + (s.yb - s.ya) * f, L = 9 * k;
      g.beginPath(); g.moveTo(x, y - L); g.lineTo(x + 3, y - L * 0.2); g.lineTo(x - 2, y + L * 0.3); g.lineTo(x + 2, y + L); g.stroke();
    }
    g.restore();
  }
  /** Tempo-Kapsel (J10, vierte Fassung): Neon-Sechseck etwa in Murmelgröße, Farbe und Zeichen je Art (BOOST grün ein
   *  Pfeil, TURBO blau zwei Pfeile, ROCKET pink Rakete), Pfeile in Fahrtrichtung dir. Schwebt und pulsiert; bevor sie
   *  zündet (die Führende ist noch nicht vorbei), ruhiger und etwas blasser; beim Zünden ein kurzer Blitz. */
  // Kapsel (14.12., „für Zuschauer klar“): gesperrt LOCK_S der Größe, grau, Schloss; Aufploppen POP_T s; Sog CAP_SUCK s
  const LOCK_S = 0.68, POP_T = 0.32, CAP_SUCK = 0.16;
  function lavaCapsule(g, x, y, R, t, kind, dir, on, onAge) {
    if (!on) { lockedCapsule(g, x, y, R * LOCK_S, kind, dir); return; }
    const col = EVC[kind], p = 0.5 + 0.5 * Math.sin(t * TAU * 2.2), a0 = onAge;
    // Aufploppen: von der gesperrten Größe auf 1,35 und zurück auf 1; Puls blendet danach ein
    const pop = a0 < 0.1 ? LOCK_S + (1.35 - LOCK_S) * (1 - (1 - a0 / 0.1) ** 2) : a0 < POP_T ? 1.35 - 0.35 * smooth((a0 - 0.1) / (POP_T - 0.1)) : 1;
    const pk = Math.min(1, Math.max(0, (a0 - POP_T) / 0.3)), flash = Math.max(0, 1 - a0 / POP_T);
    if (a0 < 0.55) { const q = a0 / 0.55; g.save(); g.globalAlpha = 1 - q; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 18; g.lineWidth = 7 * (1 - q) + 1.5; g.beginPath(); g.arc(x, y, R * (1.1 + 2.6 * q), 0, TAU); g.stroke(); g.restore(); }
    g.save(); g.translate(x, y);
    const gR = R * (2.0 + 0.35 * p * pk + 1.2 * flash), gl = g.createRadialGradient(0, 0, R * 0.4, 0, 0, gR);
    gl.addColorStop(0, hexA(col, 0.5 + 0.4 * flash)); gl.addColorStop(1, hexA(col, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, gR, 0, TAU); g.fill();
    const s = R * pop * (1 + 0.07 * p * pk);
    capHex(g, s); g.fillStyle = 'rgba(16,12,44,0.94)'; g.fill();
    g.shadowColor = col; g.shadowBlur = 22; g.strokeStyle = col; g.lineWidth = R * 0.16 * pop; g.lineJoin = 'round'; g.stroke();
    capSign(g, R * pop, kind, dir, [[R * 0.22 * pop, col], [R * 0.09 * pop, '#ffffff']]);
    if (flash > 0) { g.globalAlpha = 0.7 * flash; capHex(g, s); g.fillStyle = '#ffffff'; g.fill(); }
    g.restore();
    if (a0 < 0.35) capBurst(g, x, y, R * 1.3, a0 * 1.3, col);                   // Zünden: Strahlen
    if (a0 < POP_T) {                                                            // das Schloss springt ab
      const q = a0 / POP_T;
      g.save(); g.globalAlpha = 1 - q; g.translate(x + R * LOCK_S * 0.66 + R * 0.6 * q, y + R * LOCK_S * 0.52 - R * 1.6 * q + R * 2.4 * q * q); g.rotate(0.9 * q);
      lockIcon(g, R * LOCK_S * 0.78); g.restore();
    }
  }
  const smooth = (k) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
  function capHex(g, s) { g.beginPath(); for (let i = 0; i < 6; i++) { const q = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * s, Math.sin(q) * s); } g.closePath(); }
  /** Zeichen der Art (BOOST ein Pfeil, TURBO zwei, ROCKET Rakete), Pfeile in Fahrtrichtung dir; layers [Breite, Farbe]. */
  function capSign(g, R, kind, dir, layers) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const a = R * 0.36, chev = (ox) => { g.beginPath(); g.moveTo(dir * (ox - a * 0.5), -a); g.lineTo(dir * (ox + a * 0.5), 0); g.lineTo(dir * (ox - a * 0.5), a); g.stroke(); };
    for (const [w, c] of layers) {
      g.strokeStyle = c; g.lineWidth = w;
      if (kind === 0) chev(0);
      else if (kind === 1) { chev(-a * 0.55); chev(a * 0.55); }
      else {                                                                          // Rakete schräg nach vorn oben
        g.save(); g.rotate(dir > 0 ? -0.7 : 0.7);
        g.beginPath(); g.moveTo(-a * 0.9 * dir, 0); g.lineTo(a * 0.6 * dir, 0); g.moveTo(a * 0.05 * dir, -a * 0.55); g.lineTo(a * 0.75 * dir, 0); g.lineTo(a * 0.05 * dir, a * 0.55); g.stroke();
        g.restore();
      }
    }
  }
  /** Gesperrte Kapsel: klein, grau, ohne Schein und Puls, Zeichen nur blass, kleines Schloss unten rechts. */
  function lockedCapsule(g, x, y, R, kind, dir) {
    g.save(); g.translate(x, y);
    capHex(g, R); g.fillStyle = 'rgba(24,22,36,0.9)'; g.fill();
    g.strokeStyle = '#7a7e94'; g.lineWidth = R * 0.16; g.lineJoin = 'round'; g.stroke();
    capSign(g, R, kind, dir, [[R * 0.16, '#686c82']]);
    g.translate(R * 0.66, R * 0.52); lockIcon(g, R * 0.78);
    g.restore();
  }
  /** Schloss, Mitte (0, 0), Höhe etwa 2 S. */
  function lockIcon(g, S) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(10,8,20,0.9)'; g.lineWidth = S * 0.62; g.beginPath(); g.arc(0, -S * 0.2, S * 0.48, Math.PI, 0); g.stroke();
    g.strokeStyle = '#cfd2de'; g.lineWidth = S * 0.26; g.beginPath(); g.arc(0, -S * 0.2, S * 0.48, Math.PI, 0); g.stroke();
    g.fillStyle = 'rgba(10,8,20,0.9)'; g.beginPath(); g.roundRect(-S * 0.85, -S * 0.32, S * 1.7, S * 1.32, S * 0.28); g.fill();
    g.fillStyle = '#cfd2de'; g.beginPath(); g.roundRect(-S * 0.7, -S * 0.18, S * 1.4, S * 1.04, S * 0.2); g.fill();
    g.fillStyle = '#4a4d60'; g.beginPath(); g.arc(0, S * 0.28, S * 0.17, 0, TAU); g.fill();
  }
  const hexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a.toFixed(3)})`;
  function capBurst(g, x, y, r, w, col) {
    if (w > 0.5) return;
    const q = w / 0.5;
    g.save(); g.globalAlpha = 1 - q; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.lineWidth = 5 * (1 - q) + 1;
    g.beginPath(); g.arc(x, y, r * (0.8 + 1.6 * q), 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, R0 = r * (0.9 + 1.2 * q), R1 = R0 + r * 0.5; g.beginPath(); g.moveTo(x + Math.cos(a) * R0, y + Math.sin(a) * R0); g.lineTo(x + Math.cos(a) * R1, y + Math.sin(a) * R1); g.stroke(); }
    g.restore();
  }
  /** Nach den Murmeln: Tempo-Spuren je Kapsel. BOOST Lime-Streifen, TURBO lange Cyan-Streifen mit Flamme, ROCKET
   *  Magenta-Feuerschweif und Knall beim Abheben. Alles aus Aufnahmezeit, Lage und Tempo der Murmel. */
  function lavaEvFront(g, el, sim) {
    const t = sim.t, r = sim.r, E = el.EV, T = [E.boost.T, E.turbo.T, E.rocket.T + 0.5];
    const C = el.plan(sim).caps;
    for (let c = 0; c < C.length; c++) {
      const ct = el['ct' + c];
      if (ct < 0 || t < ct) continue;
      const u = sim.runners.find((q) => q.rid === el['cr' + c]);
      if (!u || !u.pm.active || u.out) continue;
      const m = u.pm, kind = C[c].kind, w = t - ct, D = T[kind];
      // Schein für die Wirkdauer (Regel 5: eine Kapsel auf einmal, also nie zwei Scheine an einer Murmel)
      if (w < D + 0.25) capAura(g, m, r, w, D, EVC[kind]);
      if (w >= D + 0.3) continue;
      const v = Math.hypot(m.vx, m.vy) || 1, dx = -m.vx / v, dy = -m.vy / v, nx = -dy, ny = dx;
      const a = Math.min(1, w / 0.1) * Math.min(1, (D + 0.3 - w) / 0.3), col = EVC[kind];
      g.save(); g.lineCap = 'round';
      if (w < 0.4) capBurst(g, m.x, m.y, r * (kind === 1 ? 1.25 : 1.1), w * 1.25, col);   // Knall beim Stoß und Abheben
      if (kind >= 1) {                                                                 // Flamme hinter der Murmel
        const L = r * (kind === 2 ? 2.6 : 1.8) * (0.85 + 0.15 * Math.sin(t * TAU * 9)), bx = m.x + dx * r * 0.7, by = m.y + dy * r * 0.7;
        const fg = g.createLinearGradient(bx, by, bx + dx * L, by + dy * L);
        fg.addColorStop(0, 'rgba(255,242,122,0.95)'); fg.addColorStop(0.4, kind === 2 ? 'rgba(255,79,216,0.8)' : 'rgba(255,140,40,0.8)'); fg.addColorStop(1, 'rgba(255,60,20,0)');
        g.globalAlpha = a; g.fillStyle = fg; g.beginPath();
        g.moveTo(bx + nx * r * 0.55, by + ny * r * 0.55); g.quadraticCurveTo(bx + dx * L * 0.5 + nx * r * 0.4, by + dy * L * 0.5 + ny * r * 0.4, bx + dx * L, by + dy * L);
        g.quadraticCurveTo(bx + dx * L * 0.5 - nx * r * 0.4, by + dy * L * 0.5 - ny * r * 0.4, bx - nx * r * 0.55, by - ny * r * 0.55); g.closePath(); g.fill();
      }
      g.globalAlpha = a; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 12;
      const n = kind === 1 ? 2 : 1, len = kind === 1 ? 1.8 : 1.2;
      for (let i = -n; i <= n; i++) {
        if (kind >= 1 && i === 0) continue;                                            // die Mitte gehört der Flamme
        const ox = nx * i * r * 0.5, oy = ny * i * r * 0.5, ph = (t * 4 + i * 0.3 + 5) % 1, L = r * (len + 0.8 * ph);
        g.lineWidth = 4 - 0.8 * Math.abs(i); g.beginPath(); g.moveTo(m.x + ox + dx * r * 1.1, m.y + oy + dy * r * 1.1); g.lineTo(m.x + ox + dx * (r * 1.1 + L), m.y + oy + dy * (r * 1.1 + L)); g.stroke();
      }
      g.restore();
    }
  }

  /** Wirkung an der Murmel: Blitz beim Nehmen, Schein und Schweif in der Kapselfarbe, Ring mit der Restzeit (läuft im
   *  Uhrzeigersinn leer). Nur aus Aufnahmezeit, Lage und Tempo (Seek-Regel). */
  function capAura(g, m, r, w, D, col) {
    const k = Math.min(1, w / 0.08) * Math.min(1, (D + 0.25 - w) / 0.25), v = Math.hypot(m.vx, m.vy);
    g.save(); g.globalCompositeOperation = 'lighter';
    if (v > 60) {                                                                   // Schweif gegen die Fahrtrichtung
      const dx = -m.vx / v, dy = -m.vy / v, nx = -dy, ny = dx, L = r * (1.5 + 3.5 * Math.min(1, v / 1100)), bx = m.x + dx * r * 0.75, by = m.y + dy * r * 0.75;
      const tg = g.createLinearGradient(bx, by, bx + dx * L, by + dy * L);
      tg.addColorStop(0, hexA(col, 0.55 * k)); tg.addColorStop(1, hexA(col, 0));
      g.fillStyle = tg; g.beginPath(); g.moveTo(bx + nx * r * 0.7, by + ny * r * 0.7);
      g.quadraticCurveTo(bx + dx * L * 0.5 + nx * r * 0.45, by + dy * L * 0.5 + ny * r * 0.45, bx + dx * L, by + dy * L);
      g.quadraticCurveTo(bx + dx * L * 0.5 - nx * r * 0.45, by + dy * L * 0.5 - ny * r * 0.45, bx - nx * r * 0.7, by - ny * r * 0.7); g.closePath(); g.fill();
    }
    const fl = Math.max(0, 1 - w / 0.3), R = r * (1.9 + 1.3 * fl), gl = g.createRadialGradient(m.x, m.y, r * 0.98, m.x, m.y, R);
    gl.addColorStop(0, hexA(col, (0.42 + 0.5 * fl) * k)); gl.addColorStop(1, hexA(col, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(m.x, m.y, R, 0, TAU); g.arc(m.x, m.y, r * 0.98, 0, TAU, true); g.fill();   // Ring: die Murmel bleibt frei
    g.globalCompositeOperation = 'source-over';
    if (w < 0.3) { const q = w / 0.3; g.globalAlpha = 1 - q; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * (1 - q) + 1; g.beginPath(); g.arc(m.x, m.y, r * (1.05 + 0.9 * q), 0, TAU); g.stroke(); }
    const left = Math.max(0, 1 - w / D);
    if (left > 0) {
      g.globalAlpha = k; g.lineCap = 'round'; g.strokeStyle = 'rgba(10,8,24,0.55)'; g.lineWidth = 7; g.beginPath(); g.arc(m.x, m.y, r * 1.38, 0, TAU); g.stroke();
      g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 10; g.lineWidth = 4.5; g.beginPath(); g.arc(m.x, m.y, r * 1.38, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke();
    }
    g.restore();
  }

  function lavaMark(g, x, y, r, k, warn, t) {
    const p = 0.5 + 0.5 * Math.sin(t * TAU * (2 + 2 * warn));
    g.save(); g.globalAlpha = k; g.globalCompositeOperation = 'lighter';
    const R = r * (1.8 + 0.5 * warn), gl = g.createRadialGradient(x, y, r * 0.6, x, y, R);
    gl.addColorStop(0, `rgba(255,40,30,${(0.35 + 0.35 * warn * p).toFixed(3)})`); gl.addColorStop(1, 'rgba(255,30,20,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = `rgba(255,70,60,${(0.55 + 0.4 * warn).toFixed(3)})`; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r * 1.02, 0, TAU); g.stroke();
    // Schweißtropfen: je Zyklus einer links und rechts, fliegen im Bogen weg und fallen
    for (let j = 0; j < 4; j++) {
      const per = 0.55 - 0.15 * warn, u = ((t / per) + j * 0.25) % 1, side = j % 2 ? 1 : -1, a0 = -Math.PI / 2 + side * 0.7;
      const sx = x + Math.cos(a0) * r * 0.95 + side * u * r * 0.9, sy = y + Math.sin(a0) * r * 0.95 - u * r * 0.3 + u * u * r * 1.6, q = r * (0.16 - 0.06 * u);
      g.fillStyle = `rgba(190,235,255,${(0.95 * (1 - u)).toFixed(3)})`;
      g.beginPath(); g.moveTo(sx, sy - q * 1.8); g.quadraticCurveTo(sx + q, sy - q * 0.2, sx, sy + q); g.quadraticCurveTo(sx - q, sy - q * 0.2, sx, sy - q * 1.8); g.fill();
    }
    g.restore();
  }

  /** Riesenschneeball (type 'chaser', skin 'snowball', Finale F1): Vor dem Start liegt er hinter einem Holzkeil, der
   *  beim Start wegkippt. Gefangene Murmeln stecken im Ball und drehen mit; der Ball wächst je Fang. Am Ende der Bahn
   *  zerplatzt er an der Wand zu einem Schneehaufen. Liest nur den Zustand (s, n, rid, a, startAt, endAt). */
  function snowballArt(g, el, sim) {
    const r = sim.r, t = sim.t, R = el.R0 + el.grow * el.n, [px, py] = el.at(el.s), x = px, y = py - (R - el.R0), rot = el.turn(el.s);
    // Keil: steht vor dem Start, kippt in 0,3 s weg und ist dann fort
    const ka = el.startAt < 0 ? 0 : Math.min(1, (t - el.startAt) / 0.3);
    if (ka < 1) {
      const [kx, ky] = el.chock, s = 0.55 * r;
      g.save(); g.translate(kx, ky); g.rotate(Math.atan(el.kA) + ka * 1.6); g.globalAlpha = 1 - ka * 0.6;
      g.fillStyle = '#9a6a3c'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.9, 0); g.lineTo(-s * 0.6, -1.5 * s); g.closePath(); g.fill();
      g.lineWidth = 2; g.strokeStyle = '#5e3c1e'; g.stroke(); g.restore();
    }
    if (el.endAt >= 0) {
      // Schneehaufen und Brocken, die auseinanderfliegen
      const age = t - el.endAt, k = Math.min(1, age / 0.5);
      g.fillStyle = '#eef6fd'; g.beginPath(); g.ellipse(x + 0.2 * R, py + el.R0 - 0.35 * R, R * 1.15, R * 0.45, 0, Math.PI, TAU); g.fill();
      if (age < 0.8) for (let i = 0; i < 14; i++) {
        const a = Math.PI + Math.PI * hash(el.id, i), v = R * (0.8 + 1.6 * hash(el.id, i + 40)), cr = r * (0.25 + 0.4 * hash(el.id, i + 80));
        g.fillStyle = `rgba(240,248,255,${(1 - age / 0.8).toFixed(3)})`;
        g.beginPath(); g.arc(x + Math.cos(a) * v * k, y + Math.sin(a) * v * k + 1.5 * R * k * k, cr, 0, TAU); g.fill();
      }
      return;
    }
    g.save(); g.fillStyle = 'rgba(40,60,90,0.3)'; g.beginPath(); g.ellipse(x + 0.15 * R, y + R * 0.95, R * 0.95, R * 0.2, 0, 0, TAU); g.fill(); g.restore();
    // Schneestaub hinter dem rollenden Ball (hängt nur an s und v, nicht an der Zahl der Bilder)
    if (el.startAt >= 0 && el.v > 250) {
      const [ax, ay] = el.at(Math.max(0, el.s - 0.6 * R)), ux = Math.sign(x - ax) || 1, k = Math.min(1, (el.v - 250) / 500), q = Math.floor(el.s / 18);
      for (let i = 0; i < 7; i++) {
        const h1 = hash(q + i, el.id), h2 = hash(el.id, q + i + 99), back = R * (0.3 + 0.9 * h1);
        g.fillStyle = `rgba(245,250,255,${(0.75 * k * (1 - h1)).toFixed(3)})`;
        g.beginPath(); g.arc(x - ux * back, y + 0.75 * R - 0.5 * R * h2 * h1, r * (0.18 + 0.3 * h2), 0, TAU); g.fill();
      }
    }
    const gr = g.createRadialGradient(x - 0.35 * R, y - 0.4 * R, 0.08 * R, x, y, R);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#e8f1fa'); gr.addColorStop(1, '#93b1cf');
    g.save(); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.clip();
    // Schneeklumpen, drehen mit dem Ball
    for (let i = 0; i < 11; i++) {
      const a = rot + i * 2.39996, q = R * (0.2 + 0.72 * hash(el.id, i + 7)), cr = R * (0.07 + 0.06 * hash(el.id, i + 21));
      g.fillStyle = 'rgba(160,190,218,0.45)'; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, cr, 0, TAU); g.fill();
    }
    // gefangene Murmeln stecken im Ball (zur Hälfte sichtbar)
    for (let i = 0; i < el.n; i++) {
      const M = sim.roster[el['rid' + i]]; if (!M) continue;
      const a = el['a' + i] + rot, q = R - 0.55 * r, mx = x + Math.cos(a) * q, my = y + Math.sin(a) * q;
      marble(g, mx, my, r, M.name, M.color, 0, { cm: M.cm, band: M.band, mood: 'out', noShadow: true, t, id: el['rid' + i] });
      g.fillStyle = 'rgba(236,245,253,0.3)'; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
    }
    g.restore();
    g.lineWidth = 4.5; g.strokeStyle = '#5a7da3'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
    // Glanz oben links
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x - 0.42 * R, y - 0.5 * R, 0.22 * R, 0.12 * R, -0.6, 0, TAU); g.fill();
  }
  function freezerArt(g, el, sim, rt) {
    const r = sim.r, d = 2 * r;
    for (let i = 0; i < el.n; i++) {
      const ft = el['ft' + i];
      if (ft < 0 || rt < ft) continue;
      const x = el['fx' + i], y = el['fy' + i], M = sim.roster[el['rid' + i]], melt = el.meltAt >= 0 ? Math.min(1, Math.max(0, (rt - el.meltAt) / 0.7)) : 0;
      if (melt >= 1) continue;
      if (M && melt < 0.6) marble(g, x, y, r, M.name, M.color, 0, { cm: M.cm, band: M.band, mood: 'out', noShadow: true, t: sim.t, id: el['rid' + i] });
      const s = r * (1.16 - 0.35 * melt), a = 1 - melt;
      g.save(); g.translate(x, y + melt * r * 0.4); g.rotate(0.14 * (hash(el.id, i) - 0.5));
      g.fillStyle = `rgba(190,235,255,${(0.55 * a).toFixed(3)})`; g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, 0.3 * s); g.fill();
      g.lineWidth = 2.5; g.strokeStyle = `rgba(235,250,255,${(0.95 * a).toFixed(3)})`; g.stroke();
      g.strokeStyle = `rgba(255,255,255,${(0.85 * a).toFixed(3)})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-s * 0.6, -s * 0.72); g.lineTo(-s * 0.1, -s * 0.72); g.moveTo(-s * 0.72, -s * 0.6); g.lineTo(-s * 0.72, -s * 0.15); g.stroke();
      g.restore();
      const age = rt - ft;
      if (age < 0.35) {
        const k = 1 - age / 0.35, gl = g.createRadialGradient(x, y, 2, x, y, 2.2 * r);
        gl.addColorStop(0, `rgba(200,245,255,${(0.9 * k).toFixed(3)})`); gl.addColorStop(1, 'rgba(200,245,255,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(x, y, 2.2 * r, 0, TAU); g.fill();
      }
      if (melt > 0) { g.fillStyle = `rgba(150,210,240,${(0.5 * (1 - melt)).toFixed(3)})`; g.beginPath(); g.ellipse(x, y + r, r * (0.6 + melt), r * 0.25, 0, 0, TAU); g.fill(); }
    }
    const live = el.closedAt < 0, th = el.theta(live ? rt : el.closedAt), ux = Math.cos(th), uy = Math.sin(th), zap = live && el.zapping(rt);
    if (live) {
      const L = el.len;
      if (zap) {
        g.save(); g.shadowColor = 'rgba(120,220,255,0.95)'; g.shadowBlur = 24;
        stroke(g, [[el.ex, el.ey], [el.ex + ux * L, el.ey + uy * L]], 2 * el.beamR + 8, 'rgba(140,225,255,0.5)');
        stroke(g, [[el.ex, el.ey], [el.ex + ux * L, el.ey + uy * L]], 5, 'rgba(240,252,255,0.95)');
        g.restore();
      } else for (let s0 = 0.8 * d; s0 < L; s0 += 26) {
        const s1 = Math.min(L, s0 + 12);
        stroke(g, [[el.ex + ux * s0, el.ey + uy * s0], [el.ex + ux * s1, el.ey + uy * s1]], 2, 'rgba(150,228,255,0.45)');
      }
    }
    stroke(g, [[el.ex, el.ey], [1060, el.ey]], 9, '#3a4048');
    g.save(); g.translate(el.ex, el.ey); g.rotate(th);
    g.fillStyle = '#56687a'; g.beginPath(); g.roundRect(-0.45 * d, -0.3 * d, 0.95 * d, 0.6 * d, 8); g.fill();
    g.lineWidth = 2; g.strokeStyle = '#26303a'; g.stroke();
    g.fillStyle = '#9fd8f0'; g.beginPath(); g.roundRect(0.3 * d, -0.19 * d, 0.45 * d, 0.38 * d, 5); g.fill();
    g.fillStyle = zap ? '#ffffff' : '#bfefff'; g.beginPath(); g.arc(0.76 * d, 0, 0.13 * d, 0, TAU); g.fill();
    g.restore();
    hubDot(g, el.ex, el.ey, 7);
  }
  /** Rote Kiste (A2): rote Kiste unter dem Deckel, an der Kontrolllinie ein Pfosten mit Zielflagge und Lampe. */
  function redBoxArt(g, el, r) {
    const c = el.crate, d = 2 * r, s = el.bodies[0].shapes[0];
    g.save(); g.shadowColor = S.track.shadow; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
    g.fillStyle = '#9a1e1e'; g.fillRect(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0); g.restore();
    g.fillStyle = '#340808'; g.fillRect(c.x0 + 5, c.y0, c.x1 - c.x0 - 10, (c.y1 - c.y0) * 0.5);
    g.lineWidth = 3; g.strokeStyle = '#560c0c'; g.strokeRect(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0);
    text(g, 'LAST PLACE', (c.x0 + c.x1) / 2, c.y1 - 0.2 * d, 0.5 * r, { weight: 900, align: 'center', color: '#ffd8c8' });
    bar(g, [s.wax, s.way], [s.wbx, s.wby], 2 * s.rad + 2, '#d8343a', '#4a0c0c', 'rgba(255,220,210,0.7)');
    hubDot(g, s.wax, s.way, s.rad * 0.6);
    const xl = el.xl, yl = c.yl, h = 1.6 * d, fw = 0.6 * d, fh = 0.38 * d;
    stroke(g, [[xl, yl - 0.2 * d], [xl, yl - h]], 4, '#2a2a2e');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      g.fillStyle = (i + j) % 2 ? '#f4f4f4' : '#1a1a1a';
      g.fillRect(el.dir > 0 ? xl + i * fw / 4 : xl - (i + 1) * fw / 4, yl - h + j * fh / 3, fw / 4, fh / 3);
    }
    lamp(g, xl, yl - h - 9, 5, el.openAt >= 0 || el.closedAt >= 0 ? 'green' : 'red');
  }
  /** Bewegte Teile mit eigenem Bild (type 'ligakin', 'ligatrap'); false: wie alle übrigen Teile zeichnen. */
  function ligaKin(g, el, r) {
    switch (el.skin) {
      case 'plateflap': case 'goldflap': flapArt(g, el); return true;
      case 'toast': return true;                         // zeichnet der Toaster (ligadeco), damit die Scheibe im Schacht liegt
      case 'spoon': spoonArt(g, el, r); return true;
      case 'hourglass': hourglassArt(g, el, r); return true;
      case 'cups': cupsArt(g, el, r); return true;
      case 'cupgate': { const s = el.bodies[0].shapes[0]; bar(g, [s.wax, s.way], [s.wbx, s.wby], 2 * s.rad + 2, '#f07ab0', '#3a1030'); return true; }
      case 'ram': ramArt(g, el); return true;
      case 'wagon': wagonArt(g, el); return true;
      case 'leaf': leafArt(g, el); return true;
      default: return false;
    }
  }
  // ---------------------------------------------------------------- Greifautomat (Finale F6 THE CLAW)
  // Alles aus Bauwerten und dem Zustand des Greifers (ph, t0, hx, gy, rid) und sim.t (Seek-Regel). Der Kasten liegt
  // hinter den Murmeln, die Finger davor (clawFront), damit sie die Gepackte umschließen.
  const CLAWC = { panel0: '#33246e', panel1: '#4a2f8f', rim: '#ff7ac0', rim2: '#ffd34d', glass: 'rgba(190,235,255,0.35)' };
  /** Wie weit die Finger offen sind (0 zu, 1 ganz offen), und ein kurzes Zittern nach dem Abrutschen. */
  function clawOpen(el, sim) {
    const tt = sim.t - el.t0, s01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    switch (el.ph) {
      case 1: return 0.55 + 0.45 * s01(tt / 0.25);
      case 2: return 1;
      case 3: return 1 - 0.88 * s01(tt / el.close);
      case 4: case 5: return el.rid >= 0 ? 0.12 : 0.3;
      case 6: return 0.12 + 0.88 * s01(tt / el.open);
      case 8: return 0.12 + 0.6 * s01(tt / 0.1);
      default: return 0.55;
    }
  }
  // ---- Preisschacht (F6): wie im Greifautomaten, Wahl des Nutzers vom 12.12. aus drei Vorschauen ----
  function chuteBox(el, sim) {
    const d = 2 * sim.r, L = el.x0, R = el.xg, Tp = el.yg - 0.15 * d, Bt = el.yT + 0.5 * d;
    return { d, r: sim.r, L, R, W: R - L, Tp, Bt, cx: (L + R) / 2, t: sim.t, ht: sim.T / 2 };
  }
  function chromeBar(g, xa, xb, y, h) {
    g.save(); const cg = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, '#d5dde3'); cg.addColorStop(0.62, '#7d8893'); cg.addColorStop(1, '#e6ecf1');
    g.fillStyle = cg; g.beginPath(); g.roundRect(xa, y - h / 2, xb - xa, h, h / 2); g.fill();
    g.lineWidth = 2; g.strokeStyle = '#2a2f36'; g.stroke(); g.restore();
  }
  function bulbRow(g, xa, xb, y, n, t, rad) {
    const run = Math.floor(t * 8);
    for (let i = 0; i < n; i++) {
      const x = xa + (i + 0.5) * (xb - xa) / n, on = (i + run) % 3 === 0;
      g.save();
      if (on) { const gl = g.createRadialGradient(x, y, 1, x, y, rad * 3.2); gl.addColorStop(0, 'rgba(255,240,170,0.75)'); gl.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gl; g.fillRect(x - rad * 3.2, y - rad * 3.2, rad * 6.4, rad * 6.4); }
      g.fillStyle = on ? '#fffbe0' : '#ffb938'; g.beginPath(); g.arc(x, y, on ? rad * 1.15 : rad, 0, TAU); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(90,50,0,0.6)'; g.stroke(); g.restore();
    }
  }
  function neonText(g, s, x, y, size, core, glow) {
    g.save(); g.font = `900 ${size}px ${S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = (size * 0.12) + 'px';
    g.lineJoin = 'round'; g.shadowColor = glow; g.shadowBlur = size * 0.7;
    g.lineWidth = size * 0.2; g.strokeStyle = glow; g.strokeText(s, x, y);
    g.shadowBlur = size * 0.3; g.lineWidth = size * 0.08; g.strokeStyle = core; g.strokeText(s, x, y);
    g.restore();
  }
  /** Ziel beim Sieg: kurz golden (sim.winnerT nur gelesen). */
  function winFlash(sim) { return sim.winnerT !== undefined && sim.winnerT !== null && sim.t >= sim.winnerT ? Math.max(0, 1 - (sim.t - sim.winnerT) / 0.8) : 0; }
  /** Schacht mit Tiefe und Lichtkegel, Chromrand mit Lauflicht, Lichtschranke als Ziel, Pfeile im
   *  Lauflicht, Neon-Schild, Ausgabeklappe aus Rauchglas und Chromrampe. */
  function prizeChute(g, el, sim) {
    const { d, L, R, W, Tp, Bt, cx, t, ht } = chuteBox(el, sim);
    g.save(); g.beginPath(); g.roundRect(L, Tp, W, Bt - Tp, 16);
    const wg = g.createLinearGradient(0, Tp, 0, Bt); wg.addColorStop(0, '#2e2372'); wg.addColorStop(0.55, '#19124a'); wg.addColorStop(1, '#0b0824');
    g.fillStyle = wg; g.fill(); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.045)'; for (let x = L + 12; x < R - 6; x += 24) g.fillRect(x, Tp, 8, Bt - Tp);
    const ins = 0.42 * d;
    g.fillStyle = 'rgba(150,130,255,0.2)'; g.beginPath(); g.moveTo(L, Tp); g.lineTo(L + ins, Tp + ins); g.lineTo(L + ins, Bt); g.lineTo(L, Bt); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(R, Tp); g.lineTo(R - ins, Tp + ins); g.lineTo(R - ins, Bt); g.lineTo(R, Bt); g.fill();
    const lg = g.createRadialGradient(cx, Tp, 6, cx, Tp + 0.6 * d, 0.95 * W); lg.addColorStop(0, 'rgba(255,220,150,0.42)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = lg; g.fillRect(L, Tp, W, Bt - Tp);
    const sh = g.createLinearGradient(0, Tp, 0, Tp + 0.7 * d); sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(L, Tp, W, 0.7 * d);
    g.restore();
    // Pfeile nach unten im Lauflicht
    for (let i = 0; i < 3; i++) {
      const y = el.yF + 0.8 * d + i * 0.5 * d, on = (Math.floor(t * 5) + 3 - i) % 3 === 0;
      stroke(g, [[cx - 0.6 * d, y], [cx, y + 0.36 * d], [cx + 0.6 * d, y]], 10, on ? '#ffe680' : 'rgba(255,211,77,0.28)');
    }
    neonText(g, 'PRIZE', cx, el.yg + 4.35 * d, 0.92 * d, '#fff4fa', '#ff4f9a');
    // Ausgabeklappe aus Rauchglas
    const dx0 = L + 0.35 * d, dw = W - 0.7 * d, dy0 = el.yT - 1.75 * d, dh = 1.75 * d;
    g.save(); g.beginPath(); g.roundRect(dx0, dy0, dw, dh, 12);
    const dg = g.createLinearGradient(0, dy0, 0, dy0 + dh); dg.addColorStop(0, 'rgba(150,140,230,0.32)'); dg.addColorStop(1, 'rgba(60,45,130,0.5)');
    g.fillStyle = dg; g.fill(); g.lineWidth = 4; g.strokeStyle = '#aab4bd'; g.stroke(); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.12)';
    for (const o of [0.4, 1.5]) { g.beginPath(); g.moveTo(dx0 + o * d, dy0 + dh); g.lineTo(dx0 + (o + 0.7) * d, dy0); g.lineTo(dx0 + (o + 1.0) * d, dy0); g.lineTo(dx0 + (o + 0.3) * d, dy0 + dh); g.fill(); }
    g.restore();
    chromeBar(g, dx0 - 4, dx0 + dw + 4, dy0, 12);
    text(g, 'PUSH', dx0 + 0.75 * d, dy0 + 0.62 * d, 0.3 * d, { weight: 900, align: 'center', color: 'rgba(255,255,255,0.6)', spacing: 3 });
    // Lichtschranke als Ziel: Gehäuse links und rechts, Strahl pulsiert, beim Sieg golden
    const fy = el.yF, fl = winFlash(sim), pulse = 0.8 + 0.2 * Math.sin(t * 7);
    for (const [x, s] of [[L + 2, 1], [R - 2, -1]]) {
      g.save(); g.fillStyle = '#2a2f36'; g.beginPath(); g.roundRect(s > 0 ? x : x - 0.34 * d, fy - 0.32 * d, 0.34 * d, 0.64 * d, 6); g.fill();
      g.fillStyle = fl > 0 ? '#ffe680' : '#ff4f9a'; g.beginPath(); g.arc(x + s * 0.2 * d, fy, 0.09 * d, 0, TAU); g.fill(); g.restore();
    }
    const bc = fl > 0 ? [255, 214, 90] : [255, 80, 150];
    stroke(g, [[L + 0.36 * d, fy], [R - 0.36 * d, fy]], 18, `rgba(${bc},${(0.22 + 0.4 * fl) * pulse})`);
    stroke(g, [[L + 0.36 * d, fy], [R - 0.36 * d, fy]], 6, `rgba(${bc},${0.75 * pulse})`);
    stroke(g, [[L + 0.36 * d, fy], [R - 0.36 * d, fy]], 2, '#fff4fa');
    // Chromrampe als Boden
    const a = [L + 2, el.yT], b = [R - 2, el.yT + 0.3 * d];
    stroke(g, [a, b], 2 * ht + 4, '#2a2f36'); stroke(g, [a, b], 2 * ht - 3, '#b9c3cc'); stroke(g, [[a[0], a[1] - ht * 0.45], [b[0], b[1] - ht * 0.45]], 3, '#ffffff');
    // Chromrand oben mit Lauflicht
    chromeBar(g, L - 6, R + 6, Tp, 0.36 * d);
    bulbRow(g, L + 4, R - 4, Tp, 9, t, 0.075 * d);
  }
  function clawMachine(g, el, sim) {
    const r = sim.r, d = 2 * r, C = CLAWC, x0 = el.x0, x1 = el.x1, top = el.yr - 1.5 * d, bot = el.yT + 1.1 * d, xg = el.xg;
    const F = (x) => el.yb - Math.abs(x - el.xm) * el.k, T2 = sim.T / 2;
    // Rückwand des Kastens mit Rahmen
    g.save();
    const pg = g.createLinearGradient(0, top, 0, bot); pg.addColorStop(0, C.panel1); pg.addColorStop(1, C.panel0);
    g.fillStyle = pg; g.beginPath(); g.roundRect(x0 - 8, top, x1 - x0 + 16, bot - top, 26); g.fill();
    g.lineWidth = 10; g.strokeStyle = C.rim; g.stroke();
    g.lineWidth = 3; g.strokeStyle = C.rim2; g.beginPath(); g.roundRect(x0 + 2, top + 10, x1 - x0 - 4, bot - top - 20, 18); g.stroke();
    // Sterne auf der Rückwand (fest)
    for (let i = 0; i < 14; i++) {
      const sx = x0 + 40 + hash(i, 5) * (x1 - x0 - 80), sy = top + 1.6 * d + hash(i, 9) * (el.yb - top - 3 * d), s = 3 + 4 * hash(i, 13);
      g.fillStyle = `rgba(255,240,200,${(0.25 + 0.35 * hash(i, 17)).toFixed(2)})`; g.beginPath();
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? s * 0.4 : s; g.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); }
      g.fill();
    }
    g.restore();
    // Schild oben mit Lämpchen im Lauflicht
    const mx = (x0 + x1) / 2, my = top - 0.2 * d, mw = 7.6 * d, mh = 1.25 * d;
    g.save(); g.fillStyle = '#ff4f9a'; g.beginPath(); g.roundRect(mx - mw / 2, my - mh / 2, mw, mh, mh / 2); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#fff1a8'; g.stroke(); g.restore();
    const nb = 18, run = Math.floor(sim.t * 8);
    for (let i = 0; i < nb; i++) {
      const u = i / nb, bx = mx - mw / 2 + 0.35 * d + u * (mw - 0.7 * d) + 0.5 * (mw - 0.7 * d) / nb;
      for (const by of [my - mh / 2, my + mh / 2]) {
        const on = (i + run) % 3 === 0;
        g.fillStyle = on ? '#fffbe0' : '#ffc94d'; g.beginPath(); g.arc(bx, by, on ? 5.5 : 4, 0, TAU); g.fill();
      }
    }
    text(g, 'PRIZE CLAW', mx, my + 0.32 * r * 1.6, 0.95 * r * 1.6, { weight: 900, align: 'center', color: '#fffdf0', spacing: 3 });
    // Preisschacht links
    prizeChute(g, el, sim);
    // Berg aus Spielzeug unter dem Boden der Mulde: Würfel, Bälle und Sterne in gedämpften Farben, ohne Gesicht und
    // nach unten dunkler, damit die Murmeln davor klar herausstechen; oben eine helle Kante als Boden
    g.save(); g.beginPath(); g.roundRect(xg, top, x1 - xg + 8, bot - top, 26); g.clip();
    const R1 = 0.5 * d, dx = 0.92 * d;
    for (let row = 6; row >= 0; row--) {
      for (let i = 0; ; i++) {
        const cx = xg + 0.4 * d + i * dx + (row % 2) * dx / 2;
        if (cx > x1 + R1) break;
        const cy = F(Math.min(x1, Math.max(xg, cx))) - T2 + R1 * 0.95 + row * 0.7 * d, R = R1 * (0.9 + 0.2 * hash(i + 7, row));
        if (cy - R > bot) continue;
        const col = mixA(TOY_PAL[Math.floor(hash(i, row + 3) * TOY_PAL.length)], '#5b4a9e', 0.5 + 0.07 * row), kind = hash(i, row + 21);
        g.fillStyle = col; g.strokeStyle = 'rgba(27,20,70,0.45)'; g.lineWidth = 2.5;
        g.save(); g.translate(cx, cy); g.rotate((hash(i, row + 5) - 0.5) * 0.9); g.beginPath();
        if (kind < 0.4) g.roundRect(-R * 0.82, -R * 0.82, 1.64 * R, 1.64 * R, R * 0.28);
        else if (kind < 0.75) g.arc(0, 0, R * 0.9, 0, TAU);
        else for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? R * 0.48 : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        g.closePath(); g.fill(); g.stroke();
        if (kind < 0.4) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.roundRect(-R * 0.5, -R * 0.5, R, R, R * 0.18); g.fill(); }
        g.restore();
      }
    }
    const sh = g.createLinearGradient(0, el.yb - 1.5 * d, 0, bot); sh.addColorStop(0, 'rgba(27,20,70,0)'); sh.addColorStop(1, 'rgba(27,20,70,0.55)');
    g.fillStyle = sh; g.fillRect(xg, el.yb - 1.5 * d, x1 - xg, bot - el.yb + 1.5 * d);
    g.restore();
    stroke(g, [[xg, F(xg) - T2], [el.xm, el.yb - T2], [x1, F(x1) - T2]], 4, 'rgba(255,240,200,0.55)');
    // Bedienpult unter dem Kasten: Hebel, großer Knopf, Münzschlitz (Hebel neigt sich beim Tragen, Knopf leuchtet beim Greifen)
    const cy0 = bot - 6, ch = 2.4 * d;
    g.save(); const cg = g.createLinearGradient(0, cy0, 0, cy0 + ch); cg.addColorStop(0, '#ff7ac0'); cg.addColorStop(1, '#c2407e');
    g.fillStyle = cg; g.beginPath(); g.roundRect(x0 - 8, cy0, x1 - x0 + 16, ch, [8, 8, 26, 26]); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#fff1a8'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0 + 6, cy0 + 8, x1 - x0 - 12, 6); g.restore();
    const jx = x0 + 3.2 * d, jy = cy0 + 1.45 * d, tilt = el.ph === 5 ? -0.45 : el.ph === 1 ? 0.25 * Math.sin(sim.t * 9) : 0;
    g.save(); g.fillStyle = '#3a2a6a'; g.beginPath(); g.ellipse(jx, jy, 0.75 * d, 0.24 * d, 0, 0, TAU); g.fill(); g.restore();
    const kx = jx + Math.sin(tilt) * 1.05 * d, ky = jy - Math.cos(tilt) * 1.05 * d;
    stroke(g, [[jx, jy], [kx, ky]], 9, '#3a3f45');
    g.save(); const kb = g.createRadialGradient(kx - 6, ky - 7, 2, kx, ky, 0.42 * d); kb.addColorStop(0, '#ff9a9a'); kb.addColorStop(1, '#d0202a');
    g.fillStyle = kb; g.beginPath(); g.arc(kx, ky, 0.4 * d, 0, TAU); g.fill(); g.restore();
    const bxx = x1 - 3.2 * d, byy = cy0 + 1.15 * d, push = el.ph === 2 || el.ph === 3;
    g.save(); g.fillStyle = '#3a2a6a'; g.beginPath(); g.ellipse(bxx, byy + 0.22 * d, 0.78 * d, 0.3 * d, 0, 0, TAU); g.fill();
    if (push) { const gl = g.createRadialGradient(bxx, byy, 4, bxx, byy, 1.4 * d); gl.addColorStop(0, 'rgba(255,240,120,0.7)'); gl.addColorStop(1, 'rgba(255,240,120,0)'); g.fillStyle = gl; g.fillRect(bxx - 1.4 * d, byy - 1.4 * d, 2.8 * d, 2.8 * d); }
    const bb = g.createRadialGradient(bxx - 8, byy - 8 + (push ? 6 : 0), 2, bxx, byy + (push ? 6 : 0), 0.62 * d); bb.addColorStop(0, '#fff6a0'); bb.addColorStop(1, '#f0a400');
    g.fillStyle = bb; g.beginPath(); g.ellipse(bxx, byy + (push ? 6 : 0), 0.62 * d, 0.42 * d, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a2a6a'; g.stroke(); g.restore();
    text(g, 'GRAB', bxx, byy + (push ? 6 : 0) + 7, 0.36 * d, { weight: 900, align: 'center', color: '#5a2a00' });
    g.save(); g.fillStyle = '#3a2a6a'; g.beginPath(); g.roundRect(mx - 0.9 * d, cy0 + 0.55 * d, 1.8 * d, 1.1 * d, 10); g.fill();
    g.fillStyle = '#111'; g.fillRect(mx - 0.08 * d, cy0 + 0.72 * d, 0.16 * d, 0.62 * d); g.restore();
    text(g, 'INSERT COIN', mx, cy0 + 2.05 * d, 0.32 * d, { weight: 900, align: 'center', color: '#fff1a8', spacing: 2 });
    // Schiene, Laufkatze und Seil
    const xa = x0 + 0.4 * d, xb = x1 - 0.4 * d, yr = el.yr;
    stroke(g, [[xa, yr], [xb, yr]], 16, '#2a2f36'); stroke(g, [[xa, yr], [xb, yr]], 9, '#c9d2d9'); stroke(g, [[xa, yr - 2], [xb, yr - 2]], 2, '#ffffff');
    const hx = el.hx + (el.ph === 8 ? Math.sin((sim.t - el.t0) * 70) * 4 * Math.max(0, 1 - (sim.t - el.t0) / 0.2) : 0), hy = el.gy - 1.25 * r;
    g.save(); g.fillStyle = '#ffcf33'; g.beginPath(); g.roundRect(hx - 0.6 * d, yr - 0.34 * d, 1.2 * d, 0.56 * d, 8); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#3a2a6a'; g.stroke(); g.restore();
    stroke(g, [[hx, yr + 0.2 * d], [hx, hy - 0.7 * r]], 6, '#3a3f45'); stroke(g, [[hx, yr + 0.2 * d], [hx, hy - 0.7 * r]], 2, '#9aa3ab');
    lamp(g, hx, yr - 0.34 * d - 9, 5, el.ph === 8 ? 'red' : el.ph === 2 || el.ph === 3 ? (Math.floor(sim.t * 10) % 2 ? 'amber' : 'green') : 'green');
  }
  /** Finger und Nabe vor den Murmeln; dazu die Glaswand vor dem Schacht und ein leichter Glanz auf der Scheibe. */
  function clawFront(g, el, sim) {
    const r = sim.r, d = 2 * r, C = CLAWC;
    // Glaswand
    g.save(); g.fillStyle = C.glass; g.fillRect(el.xg - 7, el.yg - 4, 14, el.yT - el.yg + 8);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(el.xg - 3, el.yg, 3, el.yT - el.yg - 6); g.restore();
    stroke(g, [[el.xg - 9, el.yg - 4], [el.xg + 9, el.yg - 4]], 6, '#c9d2d9');
    // Greifer: drei Finger um den Griffpunkt (gy = Mitte der Gepackten)
    const hx = el.hx + (el.ph === 8 ? Math.sin((sim.t - el.t0) * 70) * 4 * Math.max(0, 1 - (sim.t - el.t0) / 0.2) : 0), hy = el.gy - 1.25 * r;
    const open = clawOpen(el, sim), fl = 1.6 * r;
    g.save(); g.translate(hx, hy);
    for (const s of [-1, 0, 1]) {
      const a = Math.PI / 2 + s * (0.3 + 0.62 * open), kx = Math.cos(a) * fl, ky = Math.sin(a) * fl * 0.85;
      const tip = [kx - s * (0.55 - 0.35 * open) * r, ky + 0.8 * r];
      stroke(g, [[0, -0.2 * r], [kx, ky], tip], 15, '#3a3f45'); stroke(g, [[0, -0.2 * r], [kx, ky], tip], 7, '#dfe6ec');
    }
    const hub = g.createRadialGradient(-0.25 * r, -0.7 * r, 1, 0, -0.45 * r, 0.9 * r); hub.addColorStop(0, '#fff3b0'); hub.addColorStop(1, '#e0a91c');
    g.fillStyle = hub; g.beginPath(); g.arc(0, -0.45 * r, 0.85 * r, 0, TAU); g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#3a2a6a'; g.stroke();
    g.fillStyle = '#ff4f9a'; g.beginPath(); g.arc(0, -0.45 * r, 0.3 * r, 0, TAU); g.fill();
    g.restore();
  }
  // ---------------------------------------------------------------- Muffinblech (F5 MUSICAL CUPS)
  // Silbernes Muffinblech auf einem Tortenständer, drei Becher mit Papierförmchen, Zuckerstangen als Tore,
  // Teigschüsseln unter den Enden, Grammophon mit Noten, solange die Musik spielt. Alles aus der Lage, dem Zustand des
  // Blechs und der Zeit (Seek-Regel).
  const CUPC = { tin0: '#f6f8fa', tin1: '#c9d1d8', tin2: '#8d97a1', line: '#3b4047', well0: '#7d8791', well1: '#4d555e',
    liner: ['#ffb6cb', '#ffe08a', '#a9e6cf'], pleat: ['#e57f9f', '#e2ad3a', '#6cc4a2'], stand: ['#fff6f9', '#f6a8bf', '#cf6d8e'], gold: '#e8b84a' };
  const BATTER = { rim: '#ffffff', line: '#3f7896', stripe: '#bfe6f5', base: '#f3fbff', foot: '#8ccfe8', dark: '#dcae58', mid: '#f4d592',
    swirl: 'rgba(242,143,176,0.85)', shade: '40,95,125', how: 'cup' };
  const s01c = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  /** Musik an (Runde 1 bis MUSIC STOPS!, Runde 2 ab dem Hochwerfen bis zum zweiten Stopp) und wie weit die Platte
   *  sich bis t gedreht hat (nur in diesen Zeiten). */
  function cupsMusic(el, t) {
    const span = (a, b) => (a < 0 || t < a ? 0 : (b < 0 || t < b ? t : b) - a);
    const on = (el.t0 >= 0 && t >= el.t0 && (el.tS1 < 0 || t < el.tS1)) || (el.tPop >= 0 && t >= el.tPop && (el.tS2 < 0 || t < el.tS2));
    return { on, turn: span(el.t0, el.tS1) + span(el.tPop, el.tS2) };
  }
  /** Note (♪ oder ♫) mit Kopf, Hals und Fähnchen. */
  function musicNote(g, x, y, s, two, color) {
    g.save(); g.translate(x, y); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round';
    const heads = two ? [[-0.45, 0.1], [0.45, -0.05]] : [[0, 0]];
    for (const [hx, hy] of heads) { g.beginPath(); g.ellipse(hx * s, hy * s, 0.3 * s, 0.22 * s, -0.4, 0, TAU); g.fill(); }
    g.lineWidth = 0.1 * s;
    for (const [hx, hy] of heads) { g.beginPath(); g.moveTo(hx * s + 0.26 * s, hy * s - 0.05 * s); g.lineTo(hx * s + 0.26 * s, hy * s - 1.0 * s); g.stroke(); }
    g.lineWidth = 0.2 * s; g.beginPath();
    if (two) { g.moveTo(-0.19 * s, -0.9 * s); g.lineTo(0.71 * s, -1.05 * s); }
    else { g.moveTo(0.26 * s, -1.0 * s); g.quadraticCurveTo(0.7 * s, -0.75 * s, 0.6 * s, -0.4 * s); }
    g.stroke(); g.restore();
  }
  /** Grammophon links oben: Holzschrank mit Kurbel, Plattenteller, Tonarm (hebt sich, wenn die Musik stoppt) und ein
   *  rosa Trichter mit Goldrand; aus ihm steigen Noten, solange die Musik spielt. */
  function gramophone(g, el, rt, d) {
    const x = el.gx, y = el.gy, w = 2.3 * d, h = 1.05 * d, M = cupsMusic(el, rt);
    g.save();
    // Füßchen und Schrank
    g.fillStyle = '#3a1e0e';
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * 0.8 * w / 2 - 7, y + h - 4, 14, 14, 4); g.fill(); }
    const wg = g.createLinearGradient(0, y, 0, y + h); wg.addColorStop(0, '#b8743f'); wg.addColorStop(1, '#7a421f');
    g.fillStyle = wg; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 9); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = '#3a1e0e'; g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,214,160,0.55)'; g.beginPath(); g.roundRect(x - w / 2 + 8, y + 9, w - 16, h - 18, 5); g.stroke();
    g.fillStyle = 'rgba(255,230,190,0.35)'; g.fillRect(x - w / 2 + 6, y + 3, w - 12, 3);
    // Kurbel rechts, dreht mit der Platte
    const ca = M.turn * 7, kx = x + w / 2 + 5, ky = y + 0.5 * h;
    stroke(g, [[x + w / 2 - 2, ky], [kx, ky]], 6, '#3a3f45');
    const ex = kx + Math.cos(ca) * 0.32 * d, ey = ky + Math.sin(ca) * 0.32 * d;
    stroke(g, [[kx, ky], [ex, ey]], 5, '#c9d1d8'); g.fillStyle = '#d0202a'; g.beginPath(); g.arc(ex, ey, 5.5, 0, TAU); g.fill();
    // Plattenteller mit Platte: Rillen, rotes Etikett, Glanz wandert mit der Drehung
    const ry = y - 5, rx = 0.98 * d, rr = 0.24 * d;
    g.fillStyle = '#3a1e0e'; g.beginPath(); g.ellipse(x, ry + 5, rx + 4, rr + 3, 0, 0, TAU); g.fill();
    g.fillStyle = '#1d1d22'; g.beginPath(); g.ellipse(x, ry, rx, rr, 0, 0, TAU); g.fill();
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.12)';
    for (const k of [0.45, 0.62, 0.8]) { g.beginPath(); g.ellipse(x, ry, rx * k, rr * k, 0, 0, TAU); g.stroke(); }
    const sp = M.turn * 9;
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(x, ry, rx * 0.72, rr * 0.72, 0, sp, sp + 0.9); g.stroke();
    g.fillStyle = '#e8455a'; g.beginPath(); g.ellipse(x, ry, rx * 0.3, rr * 0.3, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff1a8'; g.beginPath(); g.ellipse(x, ry, 3, 1.5, 0, 0, TAU); g.fill();
    // Trichter: Hals aus dem Schrank, Blüte nach oben rechts (fest)
    const nx0 = x + 0.62 * w / 2, ny0 = y - 2, bx = x + 0.95 * d, by = y - 2.35 * d, ang = -0.75, BR = 0.95 * d;
    stroke(g, [[nx0, ny0], [nx0 + 0.05 * d, y - 0.7 * d], [bx - 0.45 * d, by + 0.55 * d]], 16, '#3a1e0e');
    stroke(g, [[nx0, ny0], [nx0 + 0.05 * d, y - 0.7 * d], [bx - 0.45 * d, by + 0.55 * d]], 10, CUPC.gold);
    g.save(); g.translate(bx, by); g.rotate(ang);
    const hg = g.createLinearGradient(-BR, 0, BR, 0); hg.addColorStop(0, '#f6a8bf'); hg.addColorStop(0.5, '#ffd3e0'); hg.addColorStop(1, '#e07a9c');
    g.fillStyle = hg; g.beginPath(); g.moveTo(-0.12 * d, 1.25 * d);
    g.quadraticCurveTo(-0.2 * d, 0.45 * d, -BR, 0); g.lineTo(BR, 0); g.quadraticCurveTo(0.2 * d, 0.45 * d, 0.12 * d, 1.25 * d); g.closePath(); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#7a2a48'; g.stroke();
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(122,42,72,0.45)';
    for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(k * BR, 0); g.quadraticCurveTo(k * 0.25 * d, 0.5 * d, 0, 1.2 * d); g.stroke(); }
    g.fillStyle = '#5a1f36'; g.beginPath(); g.ellipse(0, 0, BR, 0.26 * d, 0, 0, TAU); g.fill();
    g.lineWidth = 5; g.strokeStyle = CUPC.gold; g.stroke();
    g.restore();
    // Tonarm: liegt auf der Platte, solange die Musik spielt
    const up = M.on ? 0 : 7, tx = x + 0.8 * d, ty = y - 0.28 * d;
    g.fillStyle = '#3a3f45'; g.beginPath(); g.arc(tx, ty, 6, 0, TAU); g.fill();
    stroke(g, [[tx, ty], [x + 0.25 * d, ry - 4 - up]], 5, '#c9d1d8'); g.fillStyle = '#3a3f45'; g.beginPath(); g.arc(x + 0.25 * d, ry - 3 - up, 4.5, 0, TAU); g.fill();
    g.restore();
    // Noten aus dem Trichter: alle 0,3 s eine, solange die Musik spielt; jede lebt 1,8 s und steigt nach rechts oben
    const mx = bx + Math.cos(ang) * 0.1 * d, my = by + Math.sin(ang) * 0.1 * d;
    for (let k = Math.floor((rt - 1.8) / 0.3); k <= Math.floor(rt / 0.3); k++) {
      const ts = k * 0.3, age = rt - ts;
      if (age < 0 || age > 1.8 || !cupsMusic(el, ts).on) continue;
      const h1 = hash(k, 41), h2 = hash(k + 7, 43), h3 = hash(k + 3, 47);
      const nx = mx + (80 + 70 * h1) * age + Math.sin(age * 5 + 6 * h2) * 12, ny = my - (120 + 50 * h2) * age;
      const al = Math.min(1, age / 0.15) * Math.min(1, (1.8 - age) / 0.5);
      g.save(); g.globalAlpha = al;
      musicNote(g, nx, ny, 0.62 * d * (0.8 + 0.3 * h3), h3 > 0.6, ['#e8455a', '#5aa0f0', '#3fbf6a', '#ff7ac0', '#8a6cf0'][Math.floor(h1 * 5)]);
      g.restore();
    }
  }
  /** Tortenständer (fest): Fuß mit Goldrand, Schaft mit Wulst bis zum Lager. */
  function cakeStand(g, el, d) {
    const x = el.cx, y0 = el.py, y1 = el.py + 2.95 * d, C = CUPC.stand;
    g.save();
    const sg = g.createLinearGradient(x - 0.4 * d, 0, x + 0.4 * d, 0); sg.addColorStop(0, C[1]); sg.addColorStop(0.35, C[0]); sg.addColorStop(1, C[2]);
    g.fillStyle = sg; g.beginPath();
    g.moveTo(x - 0.16 * d, y0); g.bezierCurveTo(x - 0.18 * d, y0 + 0.6 * d, x - 0.42 * d, y0 + 1.1 * d, x - 0.2 * d, y0 + 1.6 * d);
    g.lineTo(x - 0.17 * d, y1 - 0.3 * d); g.lineTo(x + 0.17 * d, y1 - 0.3 * d); g.lineTo(x + 0.2 * d, y0 + 1.6 * d);
    g.bezierCurveTo(x + 0.42 * d, y0 + 1.1 * d, x + 0.18 * d, y0 + 0.6 * d, x + 0.16 * d, y0); g.closePath(); g.fill();
    g.lineWidth = 3; g.strokeStyle = GB_OUT; g.stroke();
    g.fillStyle = CUPC.gold; g.beginPath(); g.ellipse(x, y0 + 1.62 * d, 0.27 * d, 0.08 * d, 0, 0, TAU); g.fill(); g.lineWidth = 2; g.stroke();
    // Fuß
    const fg = g.createLinearGradient(0, y1 - 0.35 * d, 0, y1 + 0.3 * d); fg.addColorStop(0, C[0]); fg.addColorStop(1, C[2]);
    g.fillStyle = fg; g.beginPath(); g.moveTo(x - 0.2 * d, y1 - 0.32 * d); g.quadraticCurveTo(x - 0.35 * d, y1 - 0.05 * d, x - 1.3 * d, y1 + 0.12 * d);
    g.lineTo(x + 1.3 * d, y1 + 0.12 * d); g.quadraticCurveTo(x + 0.35 * d, y1 - 0.05 * d, x + 0.2 * d, y1 - 0.32 * d); g.closePath(); g.fill();
    g.lineWidth = 3; g.strokeStyle = GB_OUT; g.stroke();
    g.fillStyle = C[1]; g.beginPath(); g.roundRect(x - 1.38 * d, y1 + 0.08 * d, 2.76 * d, 0.2 * d, 0.1 * d); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(x + i * 0.3 * d, y1 + 0.18 * d, 2.4, 0, TAU); g.fill(); }
    stroke(g, [[x - 0.08 * d, y0 + 0.3 * d], [x - 0.1 * d, y0 + 1.3 * d]], 3, 'rgba(255,255,255,0.75)');
    g.restore();
  }
  /** Muffinblech (cupsf, hinter den Murmeln): Teigschüsseln hinten, Grammophon, Ständer, dann das Blech mit Bügel,
   *  Wannen, Förmchen und Böden (in Blech-Koordinaten), die Tore und das Lager. */
  function cupsFinalArt(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, rad = el.rad, hw = el.hw, D = el.D, Lh = el.Lh, P = el.P, a = el.ang(rt);
    for (const [xa, xb] of el.bowls) chocBack(g, { x0: xa - 4, x1: xb + 4, y: el.yb + 0.4 * d }, sim, rt, BATTER);
    gramophone(g, el, rt, d);
    cakeStand(g, el, d);
    g.save(); g.translate(el.cx, el.py); g.rotate(a); g.translate(0, -P);
    // Bügel vom Lager zur Unterseite des Blechs
    for (const s of [-1, 1]) {
      stroke(g, [[0, P], [s * 1.25 * d, rad + 10]], 15, CUPC.line); stroke(g, [[0, P], [s * 1.25 * d, rad + 10]], 9, CUPC.tin1);
      stroke(g, [[0, P], [s * 1.25 * d, rad + 10]], 2.5, 'rgba(255,255,255,0.7)', -2, -2);
    }
    // Wannen unter den Öffnungen (dunkles Blech, nach unten schmaler)
    const wb = D + rad + 8;
    for (const q of el.cxs) {
      g.beginPath(); g.moveTo(q - hw - 7, 0); g.lineTo(q - hw + 3, wb - 12); g.quadraticCurveTo(q - hw + 5, wb, q - hw + 17, wb);
      g.lineTo(q + hw - 17, wb); g.quadraticCurveTo(q + hw - 5, wb, q + hw - 3, wb - 12); g.lineTo(q + hw + 7, 0); g.closePath();
      const wg = g.createLinearGradient(q - hw, 0, q + hw, 0); wg.addColorStop(0, CUPC.tin1); wg.addColorStop(0.3, CUPC.tin0); wg.addColorStop(1, CUPC.tin2);
      g.fillStyle = wg; g.fill(); g.lineWidth = 3; g.strokeStyle = CUPC.line; g.stroke();
    }
    // Blech: Platte mit gerolltem Rand
    const top = -rad - 3, bot = rad + 12;
    const tg = g.createLinearGradient(0, top, 0, bot); tg.addColorStop(0, CUPC.tin0); tg.addColorStop(0.45, CUPC.tin1); tg.addColorStop(1, CUPC.tin2);
    g.fillStyle = tg; g.beginPath(); g.roundRect(-Lh - 9, top, 2 * Lh + 18, bot - top, 11); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = CUPC.line; g.stroke();
    stroke(g, [[-Lh - 2, top + 3.5], [Lh + 2, top + 3.5]], 3, 'rgba(255,255,255,0.95)');
    for (let i = -6; i <= 6; i++) { const x = i * (Lh / 6.5); if (el.cxs.some((q) => Math.abs(x - q) < hw + 12)) continue; g.fillStyle = 'rgba(59,64,71,0.35)'; g.beginPath(); g.arc(x, bot - 7, 2.6, 0, TAU); g.fill(); }
    // Becher: Öffnung, Förmchen bis zum Boden, Boden; in Runde 2 Deckel auf den äußeren, Schein um den letzten
    const pop = el.tPop >= 0 && rt >= el.tPop ? s01c((rt - el.tPop) / 0.3) : 0;
    el.cxs.forEach((q, j) => {
      const f = el.floor(j, rt), x0 = q - hw + rad - 3, x1 = q + hw - rad + 3, yb = f - rad;
      g.save(); g.beginPath(); g.rect(q - hw - 1, top + 1, 2 * hw + 2, wb); g.clip();
      g.fillStyle = CUPC.well1; g.fillRect(q - hw - 1, top + 1, 2 * hw + 2, f + rad + 2 - top);
      if (f > 1) {
        const lg = g.createLinearGradient(0, top, 0, yb); lg.addColorStop(0, CUPC.liner[j]); lg.addColorStop(1, mixA(CUPC.liner[j], '#000000', 0.28));
        g.fillStyle = lg; g.beginPath(); g.moveTo(x0 - 4, top + 1); g.lineTo(x1 + 4, top + 1); g.lineTo(x1, yb + 2); g.lineTo(x0, yb + 2); g.closePath(); g.fill();
        g.lineWidth = 1.6; g.strokeStyle = CUPC.pleat[j];
        for (let k = 1; k < 8; k++) { const u = k / 8; g.beginPath(); g.moveTo(x0 - 4 + u * (x1 - x0 + 8), top + 1); g.lineTo(x0 + u * (x1 - x0), yb + 2); g.stroke(); }
      }
      // Boden: Papierscheibe mit Falten, bündig = zu
      const bg = g.createLinearGradient(0, yb - rad, 0, yb + 2 * rad); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.25, CUPC.liner[j]); bg.addColorStop(1, mixA(CUPC.liner[j], '#000000', 0.18));
      g.fillStyle = bg; g.beginPath(); g.roundRect(q - hw + 2, f - rad - 1, 2 * hw - 4, 2 * rad + 2, 5); g.fill();
      g.lineWidth = 2; g.strokeStyle = CUPC.pleat[j]; g.stroke();
      g.restore();
      for (const s of [-1, 1]) stroke(g, [[q + s * hw, top + 2], [q + s * hw, Math.max(top + 6, f + rad)]], 5, CUPC.line);
      if (j !== 1 && pop > 0) {
        // Deckel in Runde 2: Blech schiebt sich über die Öffnung
        g.save(); g.globalAlpha = pop;
        const dg = g.createLinearGradient(0, top - 4, 0, rad + 4); dg.addColorStop(0, CUPC.tin0); dg.addColorStop(1, CUPC.tin2);
        g.fillStyle = dg; g.beginPath(); g.roundRect(q - hw - 5, top - 3, 2 * hw + 10, rad * 2 + 8, 7); g.fill();
        g.lineWidth = 3; g.strokeStyle = CUPC.line; g.stroke();
        g.fillStyle = CUPC.line; for (const s of [-1, 1]) { g.beginPath(); g.arc(q + s * (hw - 4), top + rad + 1, 3, 0, TAU); g.fill(); }
        g.restore();
      }
    });
    // Der letzte Becher leuchtet in Runde 2 (pulsierend), beim Sieg golden
    if (el.tPop >= 0 && rt >= el.tPop) {
      const won = el.win >= 0, k = won ? 1 : (0.55 + 0.45 * Math.sin((rt - el.tPop) * 9)) * pop;
      g.save(); g.shadowColor = won ? '#ffd23c' : '#fff1a8'; g.shadowBlur = 22 * k;
      g.lineWidth = 5; g.strokeStyle = `rgba(255,${won ? 210 : 236},${won ? 60 : 140},${(0.9 * k).toFixed(3)})`;
      g.beginPath(); g.roundRect(-hw - 8, top - 8, 2 * hw + 16, wb + 12 - top, 14); g.stroke(); g.restore();
    }
    g.restore();
    // Tore: Zuckerstangen mit Haken nach außen, klappen beim Kippen nach außen weg
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const s of [-1, 1]) {
      const bx = el.cx + s * Lh * ca + P * sa, by = el.py + s * Lh * sa - P * ca, gh = el.gateH, hr = 0.26 * d;
      g.save(); g.translate(bx, by); g.rotate(a + s * (Math.PI / 2) * el.gate(s, rt));
      const cane = () => { g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -gh); g.arc(s * hr, -gh, hr, s > 0 ? Math.PI : 0, s > 0 ? TAU : -Math.PI, s < 0); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      cane(); g.lineWidth = 19; g.strokeStyle = GB_OUT; g.stroke();
      cane(); g.lineWidth = 13; g.strokeStyle = '#ffffff'; g.stroke();
      cane(); g.setLineDash([7, 9]); g.lineCap = 'butt'; g.strokeStyle = '#e2475a'; g.stroke(); g.setLineDash([]);
      g.restore();
      hubDot(g, bx, by, 5);
    }
    // Lager oben auf dem Ständer
    hubDot(g, el.cx, el.py, 11);
  }
  /** Vor den Murmeln: Förmchen-Rand um die Murmel in einem offenen Becher (sieht aus wie ein Cupcake), Konfetti aus
   *  dem letzten Becher beim Sieg. */
  function cupsFront(g, el, sim) {
    const rt = sim.world.t, r = sim.r, rad = el.rad, hw = el.hw, D = el.D, a = el.ang(rt);
    g.save(); g.translate(el.cx, el.py); g.rotate(a); g.translate(0, -el.P);
    el.cxs.forEach((q, j) => {
      const f = el.floor(j, rt);
      if (f < 0.25 * D) return;
      const yb = f - rad + 3, yt = Math.max(-rad + 1, f - rad - 0.95 * r), x0 = q - hw + rad - 2, x1 = q + hw - rad + 2, n = 7;
      const lg = g.createLinearGradient(0, yt, 0, yb); lg.addColorStop(0, CUPC.liner[j]); lg.addColorStop(1, mixA(CUPC.liner[j], '#000000', 0.15));
      g.fillStyle = lg; g.beginPath(); g.moveTo(x0 + 3, yb);
      for (let k = 0; k <= 2 * n; k++) { const u = k / (2 * n); g.lineTo(x0 - 3 + u * (x1 - x0 + 6), yt + (k % 2 ? 5 : 0)); }
      g.lineTo(x1 - 3, yb); g.closePath(); g.fill();
      g.lineWidth = 2; g.strokeStyle = CUPC.pleat[j]; g.stroke();
      g.lineWidth = 1.4;
      for (let k = 1; k < n; k++) { const u = k / n; g.beginPath(); g.moveTo(x0 - 3 + u * (x1 - x0 + 6), yt + 4); g.lineTo(x0 + 3 + u * (x1 - x0 - 6), yb - 1); g.stroke(); }
    });
    g.restore();
    if (sim.winnerT >= 0 && el.win >= 0) {
      const c = Math.cos(a), s = Math.sin(a), q = el.cxs[1];
      confettiBurst(g, el.cx + q * c + el.P * s, el.py + q * s - el.P * c - rad, sim.t - sim.winnerT, 7 + sim.winner);
    }
  }
  // ---------------------------------------------------------------- Strudel (BLACK HOLE in der Riff-Fassung)
  /** Wasserwirbel im Ring: türkiser Trichter, Wellenringe, Schaumarme und Blasen drehen mit dem Strudel (gegen den
   *  Uhrzeigersinn) nach innen, in der Mitte der Abfluss mit Messingring. Alles aus der Zeit (Seek-Regel). */
  function whirlArt(g, el, r, rt) {
    const cx = el.cx, cy = el.cy, R = el.R, sp = -rt * 1.4;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    const bg = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, R);
    bg.addColorStop(0, 'rgba(3,26,46,0.97)'); bg.addColorStop(0.35, 'rgba(10,78,112,0.92)'); bg.addColorStop(0.75, 'rgba(30,148,182,0.78)'); bg.addColorStop(1, 'rgba(120,220,236,0.62)');
    g.fillStyle = bg; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    // Wellenringe ziehen nach innen
    g.lineWidth = 3;
    for (let k = 0; k < 5; k++) {
      const q = (rt * 0.45 + k / 5) % 1;
      g.strokeStyle = `rgba(200,245,255,${(0.24 * Math.sin(Math.PI * q)).toFixed(3)})`;
      g.beginPath(); g.arc(cx, cy, R * (1 - 0.82 * q), 0, TAU); g.stroke();
    }
    // Schaumarme: breiter blauer Schleier, darauf eine helle Linie
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 5; k++) {
      for (const [lw, col] of [[13, 'rgba(120,220,240,0.22)'], [4.5, 'rgba(235,252,255,0.78)']]) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
        for (let j = 0; j <= 28; j++) {
          const u = j / 28, rr = R * (0.97 - 0.8 * u), a = sp + k * TAU / 5 - u * 3.6, x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
          if (j) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.stroke();
      }
    }
    // Blasen kreisen nach innen
    g.lineWidth = 1.6;
    for (let i = 0; i < 26; i++) {
      const q = (rt * 0.5 + hash(i, 31)) % 1, rr = R * (0.95 - 0.8 * q), a = hash(i, 32) * TAU + sp * 1.2 - q * 4, br = (2.5 + 4 * hash(i, 33)) * (1 - 0.5 * q);
      g.fillStyle = 'rgba(220,250,255,0.18)'; g.strokeStyle = `rgba(240,253,255,${(0.8 * (1 - q)).toFixed(3)})`;
      g.beginPath(); g.arc(cx + rr * Math.cos(a), cy + rr * Math.sin(a), br, 0, TAU); g.fill(); g.stroke();
    }
    g.restore();
    // Rand: Schaumkranz, läuft mit
    g.save(); g.lineWidth = 6; g.strokeStyle = 'rgba(235,252,255,0.55)'; g.setLineDash([18, 12]); g.lineDashOffset = rt * 60;
    g.beginPath(); g.arc(cx, cy, R - 3, 0, TAU); g.stroke(); g.restore();
    // Abfluss: dunkles Loch mit Messingring
    const dr = r * 1.15, hole = g.createRadialGradient(cx, cy, 2, cx, cy, dr);
    hole.addColorStop(0, '#000a12'); hole.addColorStop(0.7, '#021a2a'); hole.addColorStop(1, '#0a3a52');
    g.fillStyle = hole; g.beginPath(); g.arc(cx, cy, dr, 0, TAU); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#15324d'; g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#d9b25a'; g.stroke();
    g.lineWidth = 2; g.strokeStyle = '#fff1b8'; g.beginPath(); g.arc(cx, cy, dr, -2.5, -1.3); g.stroke();
  }

  // ---------------------------------------------------------------- Schatzkammer, Tür und Truhe (F2 LAST DOOR)
  // Riff-Fassung: Torhaus aus Stein mit Korallen und goldener Muschel, schwere Holztür mit Eisenbändern und Zacken,
  // dahinter die Kammer mit Goldhaufen. Unter der Bahn lauert die Truhe (Mimic): Holz mit Goldbeschlägen, glühende
  // Augen, Zähne, Zunge. Alles aus dem Zustand der Tür, den Lagen der Murmeln und der Zeit (Seek-Regel).
  const VLT = { st0: '#7d9bb2', st1: '#56748c', st2: '#34506a', line: '#15324d', wood0: '#b06a30', wood1: '#7a421b', wood2: '#3d1f0a',
    iron0: '#9aa7b2', iron1: '#3a4651', gold0: '#fff2a8', gold1: '#f2c440', gold2: '#a8740e', mouth0: '#6a1024', mouth1: '#1e0208',
    tongue: '#ff6f91', tongueD: '#a8203f', tooth: '#fff8e6', coral: ['#ff7a8a', '#ffb347', '#c89bff', '#ff9ec7'] };
  const s01v = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const vaultB = (el, x) => el.yB + (el.X1 - x) * el.kB;
  function goldGrad(g, x0, y0, x1, y1) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, VLT.gold0); gr.addColorStop(0.45, VLT.gold1); gr.addColorStop(1, VLT.gold2); return gr;
  }
  function rivet(g, x, y, s) {
    g.fillStyle = VLT.gold2; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    g.fillStyle = VLT.gold0; g.beginPath(); g.arc(x - s * 0.3, y - s * 0.3, s * 0.45, 0, TAU); g.fill();
  }
  /** Wie weit die Truhe offen ist (0,02 zu, 0,12 lauert, 0,5 Ansage, 1 Biss), Wackeln, Stauchen, Zeit seit dem Fressen. */
  function chestPose(el, rt) {
    let open = 0.12, shake = 0, squash = 0.012 * Math.sin(rt * 2.3), fed = -1, mood = 'lurk';
    if (el.wAt >= 0 && rt >= el.wAt) {
      const tb = el.wAt + el.warn, te = el.eT >= 0 ? el.eT + el.dur : tb + 0.15;
      if (rt < tb) { open = 0.12 + 0.38 * s01v((rt - el.wAt) / (0.4 * el.warn)); shake = 2.5 * Math.sin(rt * 70); mood = 'hungry'; }
      else if (rt < te) { open = 0.5 + 0.5 * s01v((rt - tb) / 0.06); mood = 'hungry'; }
      else {
        const q = rt - te;
        open = q < 0.1 ? 1 - 0.98 * s01v(q / 0.1) : q < 1.6 ? 0.02 : 0.02 + 0.1 * s01v((q - 1.6) / 0.4);
        squash = q < 0.45 ? Math.sin(q / 0.45 * TAU) * (1 - q / 0.45) * 0.08 : squash;
        if (el.eT >= 0) { fed = q; mood = q < 1.8 ? 'fed' : 'lurk'; }
      }
    }
    return { open, shake, squash, fed, mood };
  }
  /** Rahmen der Truhe: Ursprung Mitte unten, gestaucht von unten. */
  function chestFrame(g, el, P, d) {
    const cw = 2.5 * d, ch = 1.15 * d;
    g.translate(el.xC + P.shake, el.ct + ch); g.scale(1 + 0.5 * P.squash, 1 - P.squash);
    return { cw, ch };
  }
  /** Hinter den Murmeln: Fels, Maul, Deckel, Zunge (Rückseite der Truhe). */
  function chestBack(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, P = chestPose(el, rt);
    const base = el.ct + 1.15 * d, bx = el.xC;
    // Fels mit Korallen und Seegras (fest bis auf das Wiegen)
    g.save();
    for (const [s, k] of [[-1, 0], [1, 1]]) {
      const sx = bx + s * 1.55 * d, sw = Math.sin(rt * 1.6 + k * 2) * 0.25 * d;
      g.strokeStyle = k ? '#2f9a5a' : '#3fbf6a'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(sx, base + 1.5 * d); g.bezierCurveTo(sx + sw, base + 0.6 * d, sx - sw, base - 0.2 * d, sx + 1.4 * sw, base - 0.9 * d); g.stroke();
    }
    // Felssäulen vom Meeresgrund (reichen unter den Bildrand), mit Rissen, Glanz, Moos und Seepocken
    const rocks = [[-1.25, 1.05, 1.25, 1.0], [1.2, 1.1, 1.3, 0.95], [0, 0.72, 1.6, 0.8]], low = base + 14 * d;
    for (const [ox, oy, rx, ry] of rocks) {
      const x = bx + ox * d, y = base + oy * d;
      const rk = g.createLinearGradient(x - rx * d, y - ry * d, x + 0.6 * rx * d, y + 5 * d); rk.addColorStop(0, '#8ea6b8'); rk.addColorStop(0.25, '#5d778c'); rk.addColorStop(1, '#22384a');
      g.fillStyle = rk; g.beginPath(); g.ellipse(x, y, rx * d, ry * d, 0, Math.PI, TAU); g.lineTo(x + rx * d, low); g.lineTo(x - rx * d, low); g.closePath(); g.fill();
      g.lineWidth = 3.5; g.strokeStyle = VLT.line; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(x - 0.35 * rx * d, y - 0.55 * ry * d, 0.35 * rx * d, 0.1 * d, -0.25, 0, TAU); g.fill();
      stroke(g, [[x + 0.2 * rx * d, y - 0.75 * ry * d], [x + 0.32 * rx * d, y - 0.45 * ry * d], [x + 0.22 * rx * d, y - 0.2 * ry * d]], 2, 'rgba(21,50,77,0.55)');
    }
    g.fillStyle = '#3fae8a';
    for (let i = 0; i < 9; i++) { const x = bx + (i - 4) * 0.36 * d, y = base + 0.06 * d + Math.abs(i - 4) * 0.07 * d; g.beginPath(); g.arc(x, y, 6 + 4 * hash(i, 75), Math.PI, TAU); g.fill(); }
    for (let i = 0; i < 6; i++) {
      const x = bx + (hash(i, 76) - 0.5) * 3.6 * d, y = base + 0.9 * d + hash(i, 77) * 0.7 * d;
      g.fillStyle = '#e8e2d0'; g.beginPath(); g.arc(x, y, 3.5 + 2.5 * hash(i, 78), 0, TAU); g.fill(); g.strokeStyle = '#8a8270'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#5e5848'; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill();
    }
    // Fächerkoralle links, Seestern rechts
    coralFan(g, bx - 1.95 * d, base + 1.2 * d, 0.75 * d, VLT.coral[0], rt);
    starfish(g, bx + 1.55 * d, base + 1.05 * d, 0.32 * d, '#ff9a3c');
    g.fillStyle = 'rgba(10,40,70,0.35)'; g.beginPath(); g.ellipse(bx, base + 2, 1.45 * d, 0.14 * d, 0, 0, TAU); g.fill();
    g.restore();
    // Truhe: Maul und Deckel
    g.save();
    const { cw, ch } = chestFrame(g, el, P, d), th = P.open * 1.35, D = 0.95 * d, lidH = 0.58 * d;
    const yE = -ch - D * Math.sin(th), fh = lidH * Math.cos(th);
    if (P.open > 0.04) {
      // Maul: dunkelrot, unten ein paar Goldmünzen
      const mg = g.createLinearGradient(0, yE, 0, -ch + 4); mg.addColorStop(0, VLT.mouth0); mg.addColorStop(1, VLT.mouth1);
      const mh = -ch - yE + 8;
      g.fillStyle = mg; g.beginPath(); g.roundRect(-cw / 2 + 8, yE - 2, cw - 16, mh, Math.min(26, mh / 2)); g.fill();
      // Rachen und Zunge (liegt im Maul, solange sie niemanden packt)
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(0, yE + mh * 0.45, cw * 0.22, mh * 0.3, 0, 0, TAU); g.fill();
      if (el.eat < 0 && P.open > 0.3) { g.fillStyle = VLT.tongue; g.beginPath(); g.ellipse(0.12 * d, -ch - 0.02 * d, 0.42 * d, 0.13 * d, -0.05, Math.PI, TAU); g.fill(); g.lineWidth = 2; g.strokeStyle = VLT.tongueD; g.stroke(); }
      if (P.open > 0.3) for (let i = 0; i < 4; i++) {
        const cx = (i - 1.5) * 0.4 * d, cy = -ch - 0.06 * d - (i % 2) * 0.08 * d;
        g.fillStyle = goldGrad(g, cx - 8, cy - 5, cx + 8, cy + 5); g.beginPath(); g.ellipse(cx, cy, 0.17 * d, 0.07 * d, 0, 0, TAU); g.fill();
      }
      // Obere Zähne an der Deckelkante
      const tl = 0.24 * d * Math.min(1, P.open * 2.5);
      g.fillStyle = VLT.tooth; g.strokeStyle = 'rgba(60,20,10,0.6)'; g.lineWidth = 1.5;
      for (let k = 0; k < 6; k++) {
        const tx = -cw / 2 + 0.2 * d + k * (cw - 0.4 * d) / 5.5, tw = (cw - 0.4 * d) / 6.4;
        g.beginPath(); g.moveTo(tx, yE); g.lineTo(tx + tw, yE); g.quadraticCurveTo(tx + tw * 0.62, yE + tl * 0.6, tx + tw * 0.45, yE + tl); g.closePath(); g.fill(); g.stroke();
      }
    }
    // Deckel: gewölbte Vorderseite aus Holz mit Goldbändern
    if (fh > 2) {
      const top = yE - fh;
      const lw = g.createLinearGradient(0, top, 0, yE); lw.addColorStop(0, '#c98042'); lw.addColorStop(1, VLT.wood1);
      g.fillStyle = lw; g.beginPath(); g.moveTo(-cw / 2 - 4, yE); g.lineTo(-cw / 2 - 4, top + fh * 0.45);
      g.bezierCurveTo(-cw / 2 - 2, top - fh * 0.05, cw / 2 + 2, top - fh * 0.05, cw / 2 + 4, top + fh * 0.45); g.lineTo(cw / 2 + 4, yE); g.closePath(); g.fill();
      g.lineWidth = 3.5; g.strokeStyle = VLT.wood2; g.stroke();
      g.save(); g.clip();
      g.strokeStyle = 'rgba(61,31,10,0.35)'; g.lineWidth = 1.5;
      for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(-cw / 2, top + fh * k / 3 + 2); g.quadraticCurveTo(0, top + fh * k / 3 - fh * 0.12, cw / 2, top + fh * k / 3 + 2); g.stroke(); }
      for (const s of [-1, 1]) { g.fillStyle = goldGrad(g, s * 0.34 * cw - 6, 0, s * 0.34 * cw + 6, 0); g.fillRect(s * 0.34 * cw - 0.065 * d, top - 4, 0.13 * d, fh + 6); }
      g.restore();
      g.fillStyle = goldGrad(g, 0, yE - 7, 0, yE); g.fillRect(-cw / 2 - 4, yE - 7, cw + 8, 7);
      for (const s of [-1, 1]) rivet(g, s * 0.34 * cw, yE - fh * 0.5, 3.5);
    }
    g.restore();
    // Zunge zur gefressenen Murmel
    if (el.eat >= 0 && rt >= el.eT) {
      const u = sim.runners.find((q) => q.rid === el.eat), m = u && u.pm;
      if (m && m.active) {
        const x0 = el.xC + P.shake, y0 = el.ct - 0.15 * d, cx = (x0 + m.x) / 2 + 0.35 * d, cy = (y0 + m.y) / 2;
        for (const [w, c] of [[22, VLT.tongueD], [15, VLT.tongue]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, m.x, m.y + 0.6 * r); g.stroke(); }
        g.strokeStyle = 'rgba(168,32,63,0.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, m.x, m.y + 0.6 * r); g.stroke();
        // Spitze legt sich um die Murmel
        g.lineWidth = 11; g.strokeStyle = VLT.tongueD; g.beginPath(); g.arc(m.x, m.y, r + 4, 0.15 * Math.PI, 1.2 * Math.PI); g.stroke();
        g.lineWidth = 6; g.strokeStyle = VLT.tongue; g.stroke();
      }
    }
  }
  /** Vor den Murmeln: Kasten der Truhe mit unteren Zähnen, Beschlägen, Schloss und Augen; Blasen nach dem Fressen. */
  function chestFront(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, P = chestPose(el, rt);
    g.save();
    const { cw, ch } = chestFrame(g, el, P, d);
    // Untere Zähne an der Kastenkante (hinter dem Kasten, damit die Gefressene dazwischen verschwindet)
    if (P.open > 0.04) {
      const tl = 0.22 * d * Math.min(1, P.open * 2.5);
      g.fillStyle = VLT.tooth; g.strokeStyle = 'rgba(60,20,10,0.6)'; g.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) {
        const tw = (cw - 0.5 * d) / 5.6, tx = -cw / 2 + 0.3 * d + k * (cw - 0.6 * d) / 5;
        g.beginPath(); g.moveTo(tx, -ch + 3); g.lineTo(tx + tw, -ch + 3); g.quadraticCurveTo(tx + tw * 0.62, -ch - tl * 0.6, tx + tw * 0.45, -ch - tl); g.closePath(); g.fill(); g.stroke();
      }
    }
    // Kasten: drei Planken mit Maserung
    const wg = g.createLinearGradient(0, -ch, 0, 0); wg.addColorStop(0, VLT.wood0); wg.addColorStop(1, VLT.wood1);
    g.fillStyle = wg; g.beginPath(); g.roundRect(-cw / 2, -ch, cw, ch, 9); g.fill();
    g.save(); g.clip();
    for (let k = 1; k < 3; k++) { const y = -ch + ch * k / 3; stroke(g, [[-cw / 2, y], [cw / 2, y]], 2.5, 'rgba(61,31,10,0.75)'); stroke(g, [[-cw / 2, y + 2.5], [cw / 2, y + 2.5]], 1.2, 'rgba(255,214,160,0.35)'); }
    g.strokeStyle = 'rgba(61,31,10,0.28)'; g.lineWidth = 1.3;
    for (let i = 0; i < 9; i++) {
      const y = -ch + ch * (i % 3) / 3 + ch / 6 + (hash(i, 61) - 0.5) * 8, x = -cw / 2 + cw * hash(i, 62), L = 0.5 * d + 0.5 * d * hash(i, 63);
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L * 0.3, y - 3, x + L * 0.6, y + 3, x + L, y); g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-cw / 2, -ch * 0.25, cw, ch * 0.25);
    g.restore();
    g.lineWidth = 3.5; g.strokeStyle = VLT.wood2; g.beginPath(); g.roundRect(-cw / 2, -ch, cw, ch, 9); g.stroke();
    // Goldbänder, Kante und Eckbeschläge
    for (const s of [-1, 1]) {
      const x = s * 0.34 * cw;
      g.fillStyle = goldGrad(g, x - 6, 0, x + 6, 0); g.fillRect(x - 0.065 * d, -ch, 0.13 * d, ch);
      g.lineWidth = 1.5; g.strokeStyle = VLT.gold2; g.strokeRect(x - 0.065 * d, -ch, 0.13 * d, ch);
      for (const y of [-0.78, -0.45, -0.14]) rivet(g, x, y * ch, 3.2);
      // Eckwinkel
      const ex = s * (cw / 2 - 2);
      g.fillStyle = goldGrad(g, ex - 10, -ch, ex + 10, 0);
      for (const [ey, sy] of [[-ch + 2, 1], [-2, -1]]) {
        g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - s * 0.36 * d, ey); g.lineTo(ex - s * 0.36 * d, ey + sy * 0.09 * d); g.lineTo(ex - s * 0.09 * d, ey + sy * 0.09 * d);
        g.lineTo(ex - s * 0.09 * d, ey + sy * 0.36 * d); g.lineTo(ex, ey + sy * 0.36 * d); g.closePath(); g.fill();
        g.lineWidth = 1.5; g.strokeStyle = VLT.gold2; g.stroke();
      }
    }
    g.fillStyle = goldGrad(g, 0, -ch, 0, -ch + 8); g.fillRect(-cw / 2 + 2, -ch, cw - 4, 7);
    // Schloss (Schild mit Schlüsselloch)
    const ly = -0.3 * ch;
    g.fillStyle = goldGrad(g, -14, ly - 16, 14, ly + 16); g.beginPath();
    g.moveTo(-0.2 * d, ly - 0.2 * d); g.lineTo(0.2 * d, ly - 0.2 * d); g.lineTo(0.2 * d, ly + 0.05 * d); g.quadraticCurveTo(0.18 * d, ly + 0.2 * d, 0, ly + 0.28 * d);
    g.quadraticCurveTo(-0.18 * d, ly + 0.2 * d, -0.2 * d, ly + 0.05 * d); g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = VLT.gold2; g.stroke();
    g.fillStyle = '#2a1405'; g.beginPath(); g.arc(0, ly - 0.03 * d, 0.055 * d, 0, TAU); g.fill(); g.fillRect(-0.025 * d, ly - 0.03 * d, 0.05 * d, 0.13 * d);
    // Augen: glühend mit Schlitzpupille, schauen zur nächsten Murmel; satt: zufriedene Bögen
    const ey = -0.66 * ch, ex = 0.17 * cw;
    let look = null, best = Infinity;
    for (const u of sim.runners) {
      const m = u.pm;
      if (!m.active || (u.out && u.rid !== el.eat)) continue;
      const dd = Math.hypot(m.x - el.xC, m.y - el.ct);
      if (u.rid === el.vic && P.mood === 'hungry') { look = m; break; }
      if (dd < best) { best = dd; look = m; }
    }
    for (const s of [-1, 1]) {
      const x = s * ex;
      g.fillStyle = '#1a0a03'; g.beginPath(); g.ellipse(x, ey, 0.2 * d, 0.15 * d, 0, 0, TAU); g.fill();
      if (P.mood === 'fed') {
        g.strokeStyle = '#ffe14a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, ey + 0.06 * d, 0.11 * d, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
        continue;
      }
      const hungry = P.mood === 'hungry', ir = 0.13 * d;
      g.save(); g.shadowColor = '#ffd21a'; g.shadowBlur = hungry ? 22 : 10;
      const ig = g.createRadialGradient(x, ey, 1, x, ey, ir); ig.addColorStop(0, '#fffbd0'); ig.addColorStop(0.55, '#ffe14a'); ig.addColorStop(1, '#f08a12');
      g.fillStyle = ig; g.beginPath(); g.ellipse(x, ey, ir * 1.15, ir, 0, 0, TAU); g.fill(); g.restore();
      let px = 0, py = 0;
      if (look) { const dx = look.x - (el.xC + x), dy = look.y - (el.ct + ch + ey), dd = Math.hypot(dx, dy) || 1; px = dx / dd * 0.06 * d; py = dy / dd * 0.04 * d; }
      g.fillStyle = '#120600'; g.beginPath(); g.ellipse(x + px, ey + py, 0.03 * d, (hungry ? 0.1 : 0.085) * d, 0, 0, TAU); g.fill();
      // Lid von oben (lauernd halb zu) und böse Braue
      if (!hungry) { g.fillStyle = VLT.wood1; g.beginPath(); g.ellipse(x, ey - 0.02 * d, 0.21 * d, 0.16 * d, 0, Math.PI, TAU); g.fill(); }
      stroke(g, [[x - s * 0.24 * d, ey - (hungry ? 0.24 : 0.2) * d], [x + s * 0.18 * d, ey - (hungry ? 0.12 : 0.16) * d]], 6, VLT.wood2);
    }
    g.restore();
    // Nach dem Fressen: Blasen steigen aus der Deckelfuge
    if (P.fed >= 0.05 && P.fed < 1.8) {
      for (let i = 0; i < 6; i++) {
        const q = (P.fed - 0.05 - i * 0.12) / 1.1;
        if (q < 0 || q > 1) continue;
        const bx = el.xC + (hash(i, 71) - 0.5) * 1.6 * d + Math.sin(q * 7 + i) * 6, by = el.ct - 0.1 * d - q * 2.6 * d, br = (4 + 6 * hash(i, 72)) * (0.6 + 0.6 * q);
        g.fillStyle = `rgba(220,250,255,${(0.25 * (1 - q)).toFixed(3)})`; g.strokeStyle = `rgba(240,253,255,${(0.9 * (1 - q)).toFixed(3)})`; g.lineWidth = 2;
        g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); g.stroke();
      }
    }
  }
  function coralFan(g, x, y, s, col, rt) {
    g.save(); g.translate(x, y); g.rotate(0.05 * Math.sin(rt * 1.3)); g.strokeStyle = col; g.lineCap = 'round';
    const br = (x0, y0, a, L, w, n) => {
      const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
      g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      if (n > 0) { br(x1, y1, a - 0.45, L * 0.72, w * 0.72, n - 1); br(x1, y1, a + 0.45, L * 0.72, w * 0.72, n - 1); }
    };
    br(0, 0, -Math.PI / 2, s * 0.45, 8, 3);
    g.restore();
  }
  function starfish(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.rotate(0.3);
    g.fillStyle = col; g.strokeStyle = '#a8501a'; g.lineWidth = 2.5; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -PI_2 + k * Math.PI / 5, rr = k % 2 ? s * 0.42 : s; k ? g.lineTo(rr * Math.cos(a), rr * Math.sin(a)) : g.moveTo(rr * Math.cos(a), rr * Math.sin(a)); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffd9a8'; for (let k = 0; k < 5; k++) { const a = -PI_2 + k * TAU / 5; g.beginPath(); g.arc(0.5 * s * Math.cos(a), 0.5 * s * Math.sin(a), 2, 0, TAU); g.fill(); }
    g.restore();
  }
  /** Goldene Kammmuschel (Wappen über der Tür). */
  function scallop(g, x, y, s) {
    g.save(); g.translate(x, y);
    g.fillStyle = goldGrad(g, -s, -s, s, s); g.beginPath(); g.moveTo(0, s * 0.55);
    for (let k = 0; k <= 7; k++) { const a = Math.PI + k * Math.PI / 7; g.quadraticCurveTo(Math.cos(a - Math.PI / 14) * s * 1.08, Math.sin(a - Math.PI / 14) * s * 1.08 - s * 0.05, Math.cos(a) * s, Math.sin(a) * s - s * 0.05); }
    g.closePath(); g.fill(); g.lineWidth = 2.5; g.strokeStyle = VLT.gold2; g.stroke();
    g.lineWidth = 1.6; for (let k = 1; k < 7; k++) { const a = Math.PI + k * Math.PI / 7; g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9 - s * 0.05); g.stroke(); }
    g.fillStyle = VLT.gold1; g.beginPath(); g.roundRect(-s * 0.3, s * 0.42, s * 0.6, s * 0.25, 3); g.fill(); g.stroke();
    g.restore();
  }
  /** Hinter den Murmeln: Kammer mit Goldhaufen, Boden, Ziellinie, Decke, Tür, Torhaus mit Lampe, Truhe (Rückseite),
   *  Goldregen beim Sieg. */
  function doorFinalArt(g, el, sim, rt) {
    const r = sim.r, d = 2 * r, X0 = el.X0, xD = el.xD, hr = el.hr, rad = el.rad;
    const gBot = el.yb0 - el.gap0 - 0.2 * hr, gTop = el.yb0 - el.gap0 - el.Hd - hr - 0.7 * d, gw = 1.0 * d;
    const fl = (x) => vaultB(el, x) - rad;
    // Kammer: Steinwand, warmes Licht
    g.save();
    g.beginPath(); g.moveTo(X0, gBot); g.lineTo(xD - hr, gBot); g.lineTo(xD - hr, fl(xD - hr) + 2 * rad); g.lineTo(X0, fl(X0) + 2 * rad); g.closePath();
    const wall = g.createLinearGradient(0, gBot, 0, fl(X0)); wall.addColorStop(0, '#24384a'); wall.addColorStop(1, '#3a5266');
    g.fillStyle = wall; g.fill(); g.clip();
    g.strokeStyle = 'rgba(10,30,50,0.55)'; g.lineWidth = 2;
    for (let row = 0, y = gBot + 0.5 * d; y < fl(X0) + d; row++, y += 0.5 * d) {
      g.beginPath(); g.moveTo(X0, y); g.lineTo(xD, y); g.stroke();
      for (let x = X0 + (row % 2 ? 0.45 * d : 0); x < xD; x += 0.9 * d) { g.beginPath(); g.moveTo(x, y - 0.5 * d); g.lineTo(x, y); g.stroke(); }
    }
    const hx = X0 + 1.2 * d, hy = fl(X0 + 1.2 * d) - 0.5 * d, pulse = 0.85 + 0.15 * Math.sin(rt * 2.4);
    const glow = g.createRadialGradient(hx, hy, 4, hx, hy, 4.2 * d);
    glow.addColorStop(0, `rgba(255,226,130,${(0.75 * pulse).toFixed(3)})`); glow.addColorStop(0.45, `rgba(255,190,80,${(0.35 * pulse).toFixed(3)})`); glow.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = glow; g.fillRect(X0, gBot, xD - X0, fl(X0) - gBot + 2 * rad);
    // Goldhaufen links an der Wand: Münzen, Edelsteine, Pokal, Funkeln
    const hb = (x) => fl(x) + 2, hp = X0 + 0.9 * d, H = 1.35 * d, hx1 = X0 + 3.3 * d;
    const mound = (x) => hb(x) - H * Math.max(0, 1 - ((x - hp) / (x < hp ? hp - X0 + 0.4 * d : hx1 - hp)) ** 2);
    g.beginPath(); g.moveTo(X0, hb(X0)); for (let x = X0; x <= hx1; x += 6) g.lineTo(x, mound(x)); g.lineTo(hx1, hb(hx1)); g.closePath();
    g.fillStyle = goldGrad(g, 0, hb(hp) - H, 0, hb(hp)); g.fill(); g.lineWidth = 3; g.strokeStyle = VLT.gold2; g.stroke();
    for (let i = 0; i < 34; i++) {
      const x = X0 + 0.15 * d + (hx1 - X0 - 0.3 * d) * hash(i, 81), top = mound(x), y = top + 4 + (hb(x) - top - 8) * hash(i, 82) ** 1.6, cr = 0.11 * d + 0.05 * d * hash(i, 83);
      if (hb(x) - top < 10) continue;
      g.fillStyle = VLT.gold2; g.beginPath(); g.ellipse(x, y + 1.5, cr, cr * 0.55, 0, 0, TAU); g.fill();
      g.fillStyle = hash(i, 84) > 0.5 ? VLT.gold1 : '#ffd75e'; g.beginPath(); g.ellipse(x, y, cr, cr * 0.55, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,248,200,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, cr * 0.65, cr * 0.33, 0, 0, TAU); g.stroke();
    }
    const gems = [['#ff4d6d', 0.35], ['#4dc3ff', 0.62], ['#5be38a', 0.25], ['#c77dff', 0.5]];
    gems.forEach(([c, u], i) => {
      const x = X0 + 0.4 * d + u * 2.4 * d, y = mound(x) + 0.12 * d, s = 0.13 * d;
      g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.8, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.8, y); g.closePath(); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(20,20,40,0.6)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.35, y - s * 0.1); g.lineTo(x, y - s * 0.2); g.closePath(); g.fill();
    });
    // Pokal auf der Spitze
    const px = hp + 0.15 * d, py = mound(px) + 0.05 * d;
    g.fillStyle = goldGrad(g, px - 14, py - 40, px + 14, py); g.beginPath();
    g.moveTo(px - 0.22 * d, py - 0.62 * d); g.quadraticCurveTo(px - 0.2 * d, py - 0.3 * d, px - 0.04 * d, py - 0.25 * d); g.lineTo(px - 0.04 * d, py - 0.08 * d);
    g.lineTo(px - 0.14 * d, py); g.lineTo(px + 0.14 * d, py); g.lineTo(px + 0.04 * d, py - 0.08 * d); g.lineTo(px + 0.04 * d, py - 0.25 * d);
    g.quadraticCurveTo(px + 0.2 * d, py - 0.3 * d, px + 0.22 * d, py - 0.62 * d); g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = VLT.gold2; g.stroke();
    g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(px, py - 0.42 * d, 0.045 * d, 0, TAU); g.fill();
    for (let i = 0; i < 7; i++) {
      const q = (rt * 0.8 + hash(i, 91)) % 1, sz = 8 * Math.sin(Math.PI * q), x = X0 + 0.3 * d + 2.8 * d * hash(i, 92), y = mound(x) + 6 + 0.3 * d * hash(i, 93);
      if (sz < 1) continue;
      g.strokeStyle = 'rgba(255,255,240,0.95)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - sz, y); g.lineTo(x + sz, y); g.moveTo(x, y - sz); g.lineTo(x, y + sz); g.stroke();
    }
    g.restore();
    // Boden der Kammer: polierter Goldstreifen über der Bahn, dann die Ziellinie wieder obenauf
    stroke(g, [[X0, vaultB(el, X0)], [xD, vaultB(el, xD)]], 2 * rad + 4, VLT.line, 0, 0, 'butt');
    stroke(g, [[X0, vaultB(el, X0)], [xD, vaultB(el, xD)]], 2 * rad - 1, VLT.gold1, 0, 0, 'butt');
    stroke(g, [[X0, vaultB(el, X0) - rad * 0.45], [xD, vaultB(el, xD) - rad * 0.45]], 3, VLT.gold0, 0, 0, 'butt');
    if (sim.stage.finish) finishLine(g, sim.stage.finish, sim.T);
    // Decke der Kammer mit Moos und Seegras
    const cg = g.createLinearGradient(0, gBot - 0.6 * d, 0, gBot); cg.addColorStop(0, VLT.st0); cg.addColorStop(1, VLT.st2);
    g.fillStyle = cg; g.beginPath(); g.roundRect(X0 - 4, gBot - 0.6 * d, xD - gw - X0 + 8, 0.6 * d, 6); g.fill(); g.lineWidth = 3; g.strokeStyle = VLT.line; g.stroke();
    g.fillStyle = '#3fae8a'; for (let x = X0 + 6; x < xD - gw - 6; x += 15) { g.beginPath(); g.arc(x, gBot - 0.6 * d, 7 + 3 * hash(x, 5), Math.PI, TAU); g.fill(); }
    for (let i = 0; i < 4; i++) {
      const x = X0 + 0.5 * d + i * 0.95 * d, L = (0.5 + 0.4 * hash(i, 95)) * d, sw = Math.sin(rt * 1.8 + i) * 6;
      g.strokeStyle = '#2f9a5a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, gBot); g.quadraticCurveTo(x + sw, gBot + L * 0.5, x - sw * 0.5, gBot + L); g.stroke();
    }
    // Tür: Holzplatte mit Eisenbändern, unten ein Eisenschuh mit Zacken (alles in der Stoßform)
    const yb = el.yb0 - el.gap(rt), top = yb - el.Hd - hr, bot = yb + hr;
    const dg = g.createLinearGradient(xD - hr, 0, xD + hr, 0); dg.addColorStop(0, VLT.wood1); dg.addColorStop(0.45, '#c98042'); dg.addColorStop(1, VLT.wood1);
    g.fillStyle = dg; g.fillRect(xD - hr, top, 2 * hr, bot - top - 0.5 * hr);
    stroke(g, [[xD, top], [xD, bot - 0.5 * hr]], 2, 'rgba(61,31,10,0.6)', 0, 0, 'butt');
    for (let y = yb - 0.35 * d; y > top + 10; y -= 0.75 * d) {
      g.fillStyle = VLT.iron1; g.fillRect(xD - hr - 3, y - 5, 2 * hr + 6, 10);
      g.fillStyle = VLT.iron0; g.fillRect(xD - hr - 3, y - 5, 2 * hr + 6, 3);
      for (const s of [-1, 1]) { g.fillStyle = '#cfd8df'; g.beginPath(); g.arc(xD + s * hr * 0.55, y, 2.4, 0, TAU); g.fill(); }
    }
    g.fillStyle = VLT.iron1; g.beginPath(); g.moveTo(xD - hr - 3, bot - 0.75 * hr); g.lineTo(xD + hr + 3, bot - 0.75 * hr);
    for (let k = 2; k >= 0; k--) { const xa = xD - hr + (k + 1) * (2 * hr / 3), xb = xD - hr + k * (2 * hr / 3); g.lineTo(xa, bot - 0.75 * hr); g.lineTo((xa + xb) / 2, bot); g.lineTo(xb, bot - 0.75 * hr); }
    g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = '#1c242b'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = VLT.wood2; g.strokeRect(xD - hr, top, 2 * hr, bot - top - 0.75 * hr);
    // Torhaus: Steinquader, Schlitz für die Tür, Schlussstein, goldene Muschel, Korallen, Lampe
    g.save();
    const sg = g.createLinearGradient(xD - gw, 0, xD + gw, 0); sg.addColorStop(0, VLT.st1); sg.addColorStop(0.35, VLT.st0); sg.addColorStop(1, VLT.st2);
    g.fillStyle = sg; g.beginPath(); g.moveTo(xD - gw, gBot); g.lineTo(xD - gw, gTop + 0.5 * d); g.quadraticCurveTo(xD - gw, gTop, xD - gw + 0.5 * d, gTop);
    g.lineTo(xD + gw - 0.5 * d, gTop); g.quadraticCurveTo(xD + gw, gTop, xD + gw, gTop + 0.5 * d); g.lineTo(xD + gw, gBot); g.closePath(); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = VLT.line; g.stroke(); g.clip();
    g.strokeStyle = 'rgba(21,50,77,0.55)'; g.lineWidth = 2;
    for (let row = 0, y = gBot - 0.55 * d; y > gTop; row++, y -= 0.55 * d) {
      g.beginPath(); g.moveTo(xD - gw, y); g.lineTo(xD + gw, y); g.stroke();
      for (let x = xD - gw + (row % 2 ? 0.5 * d : 1.0 * d); x < xD + gw; x += 1.0 * d) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.55 * d); g.stroke(); }
    }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(xD - gw + 4, gTop + 4, 0.25 * d, gBot - gTop - 8);
    g.restore();
    g.fillStyle = '#0b1a26'; g.fillRect(xD - hr - 4, gBot - 0.22 * d, 2 * hr + 8, 0.22 * d);
    g.fillStyle = goldGrad(g, xD - 16, gBot - 0.75 * d, xD + 16, gBot - 0.22 * d); g.beginPath();
    g.moveTo(xD - 0.3 * d, gBot - 0.75 * d); g.lineTo(xD + 0.3 * d, gBot - 0.75 * d); g.lineTo(xD + 0.2 * d, gBot - 0.25 * d); g.lineTo(xD - 0.2 * d, gBot - 0.25 * d); g.closePath(); g.fill();
    g.lineWidth = 2; g.strokeStyle = VLT.gold2; g.stroke();
    scallop(g, xD, gTop + 1.0 * d, 0.55 * d);
    g.fillStyle = '#3fae8a'; for (let x = xD - gw + 8; x < xD + gw - 6; x += 14) { g.beginPath(); g.arc(x, gTop + 2, 6 + 3 * hash(x, 7), Math.PI, TAU); g.fill(); }
    coralFan(g, xD + gw - 0.15 * d, gTop + 0.2 * d, 0.9 * d, VLT.coral[3], rt);
    coralFan(g, xD - gw + 0.2 * d, gTop + 0.25 * d, 0.6 * d, VLT.coral[1], rt + 1);
    for (let i = 0; i < 5; i++) { const bx = xD + gw - 0.2 * d - 0.15 * d * (i % 2), by = gBot - 0.4 * d - i * 0.35 * d; g.fillStyle = '#e8e2d0'; g.beginPath(); g.arc(bx, by, 4 + 2 * hash(i, 9), 0, TAU); g.fill(); g.strokeStyle = '#8a8270'; g.lineWidth = 1.5; g.stroke(); }
    const closing = el.dt0 >= 0 && el.slamAt < 0, shut = el.slamAt >= 0 && rt >= el.slamAt;
    lamp(g, xD + gw + 16, gBot - 0.9 * d, 8, shut ? 'red' : closing ? (Math.floor(rt * 6) % 2 ? 'amber' : 'red') : 'green');
    chestBack(g, el, sim, rt);
    // Goldregen aus dem Haufen beim Sieg
    if (sim.winnerT >= 0) {
      const age = sim.t - sim.winnerT;
      if (age >= 0 && age < 1.6) {
        for (let i = 0; i < 22; i++) {
          const h1 = hash(i, 101), h2 = hash(i, 102), vx = 120 + 260 * h1, vy = -(520 + 380 * h2), x = hx + vx * age, y = hy - 0.3 * d + vy * age + 700 * age * age;
          const sp = Math.cos(age * (8 + 6 * h1) + i), cr = 0.12 * d;
          g.save(); g.globalAlpha = age < 1.2 ? 1 : 1 - (age - 1.2) / 0.4;
          g.fillStyle = VLT.gold2; g.beginPath(); g.ellipse(x, y + 1.5, Math.abs(sp) * cr + 1.5, cr, 0, 0, TAU); g.fill();
          g.fillStyle = VLT.gold1; g.beginPath(); g.ellipse(x, y, Math.abs(sp) * cr + 1.5, cr, 0, 0, TAU); g.fill();
          g.restore();
        }
      }
    }
  }
  /** Vor den Murmeln (LAST DOOR): Kasten der Truhe. */
  function doorFront(g, el, sim) { chestFront(g, el, sim, sim.world.t); }
  // ---------------------------------------------------------------- Eisscholle (F7 THIN ICE)
  // Zugefrorener See im Schnitt. Hinten (hinter den Murmeln): tiefes Wasser mit Lichtstrahlen und aufsteigenden
  // Bläschen, Grund mit Steinen, verschneite Ufer mit Tannen und Warnschild, dazu die dicken Eisplatten der Scholle
  // (Schnee oben, Luftblasen, Glanz; beim Warnen zittert die Platte und reißt sichtbar). Vorn (vor den Murmeln):
  // Wasser mit Wellen über allem, was eintaucht, Splitter und Spritzer beim Bruch, Ringe, wo eine hineinfällt.
  // Alles aus Zeit, Zustand der Scholle und Meldungen (Seek-Regel).
  const LAKE = { top: '#6fb6dc', mid: '#24628f', deep: '#0c2743', edge: 'rgba(30,78,120,0.95)', crack: 'rgba(22,64,104,0.95)' };
  /** Höhen: ys Wasserspiegel (die Platten tauchen gut ein Drittel ein), yf Grund, yb Unterkante der Zeichnung. */
  function iceLake(el, d) { return { ys: el.cy + 0.44 * d, yf: el.cy + 5.6 * d, yb: el.cy + 16 * d }; }
  const iceS01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  /** Eine Platte: im eigenen Rahmen, x von der inneren Kante (Scharnier) nach außen, y nach unten ab der Achse. */
  function iceSlab(g, el, j, rt, d) {
    const p = el.plate(j, rt), s = el.sideOf[j], L = el.w - 2 * el.gp, top = -el.rad, T = 1.0 * d, id = 31 + j * 7;
    const wt = el['wt' + j], bt = el['bt' + j], warn = wt >= 0 && (bt < 0 || rt < bt);
    const sx = warn ? Math.sin(rt * 75 + j) * 1.8 * iceS01((rt - wt) / 0.25) : 0;
    g.save(); g.translate(p.x + sx, p.y); g.rotate(p.a); g.scale(s, 1);
    // Umriss: oben gerade (darauf rollen die Murmeln), unten unregelmäßig, Ecken leicht gerundet
    const bot = [];
    for (let k = 0; k <= 6; k++) bot.push([L * (1 - k / 6), top + T * (0.86 + 0.14 * hash(id, k)) - (k === 0 || k === 6 ? 0.1 * T : 0)]);
    const body = () => {
      g.beginPath(); g.moveTo(2, top); g.lineTo(L - 6, top); g.quadraticCurveTo(L, top, L, top + 6);
      for (const [x, y] of bot) g.lineTo(x, y);
      g.lineTo(0, top + 6); g.quadraticCurveTo(0, top, 2, top); g.closePath();
    };
    body();
    const fill = g.createLinearGradient(0, top, 0, top + T);
    fill.addColorStop(0, '#effaff'); fill.addColorStop(0.22, '#c4e9fa'); fill.addColorStop(0.7, 'rgba(120,192,232,0.95)'); fill.addColorStop(1, 'rgba(78,156,206,0.95)');
    g.fillStyle = fill; g.fill();
    g.save(); body(); g.clip();
    // Schnee obenauf mit weichen Tropfen nach unten
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, top - 2);
    for (let k = 0; k <= 8; k++) { const x = (L * k) / 8; g.lineTo(x, top + 0.15 * d + 0.05 * d * Math.sin(k * 1.9 + j) + (k % 3 === 1 ? 0.05 * d : 0)); }
    g.lineTo(L, top - 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(150,200,230,0.7)'; g.lineWidth = 1.5; g.stroke();
    // Glanz: zwei schräge Streifen; Luftblasen
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const x = L * (0.2 + 0.42 * k + 0.1 * hash(id, k + 9)); g.lineWidth = k ? 3 : 5; g.beginPath(); g.moveTo(x, top + 0.3 * T); g.lineTo(x + 0.2 * T, top + 0.72 * T); g.stroke(); }
    g.lineWidth = 1.3; g.strokeStyle = 'rgba(255,255,255,0.7)';
    for (let k = 0; k < 4; k++) { const bx = L * (0.12 + 0.76 * hash(id, k + 20)), by = top + T * (0.4 + 0.4 * hash(id, k + 30)), br = 1.6 + 2.6 * hash(id, k + 40); g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke(); }
    // Tiefe unten: dunklerer Saum
    g.strokeStyle = 'rgba(40,110,160,0.45)'; g.lineWidth = 4; g.beginPath(); bot.forEach(([x, y], k) => (k ? g.lineTo(x, y - 3) : g.moveTo(x, y - 3))); g.stroke();
    // Riss an der inneren Kante: wächst während der Warnung von oben nach unten, mit zwei Ästen
    if (wt >= 0) {
      const c = bt >= 0 && rt >= bt ? 1 : iceS01((rt - wt) / el.warn), pts = [];
      for (let k = 0; k <= 5; k++) pts.push([0.07 * L + (k % 2 ? 0.05 : -0.02) * L * (0.6 + hash(id, k + 50)), top + (T * k) / 5]);
      const n = c * 5, draw = (w, col, off) => {
        g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0] + off, pts[0][1]);
        for (let k = 1; k <= 5 && k - 1 < n; k++) { const f = Math.min(1, n - (k - 1)); g.lineTo(pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f + off, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f); }
        g.stroke();
      };
      draw(1.6, 'rgba(255,255,255,0.9)', 1.6); draw(2.4, LAKE.crack, 0);
      if (c > 0.4) for (let k = 0; k < 2; k++) {
        const [ax, ay] = pts[1 + 2 * k], f = iceS01((c - 0.4) / 0.6), ex = ax + (0.22 + 0.1 * k) * L * f, ey = ay + (k ? 0.12 : -0.05) * T * f;
        g.strokeStyle = LAKE.crack; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ax, ay); g.lineTo((ax + ex) / 2, (ay + ey) / 2 + 3); g.lineTo(ex, ey); g.stroke();
      }
    }
    g.restore();
    body(); g.lineWidth = 2.6; g.strokeStyle = LAKE.edge; g.stroke();
    g.restore();
  }
  function iceFinalArt(g, el, sim, rt) {
    const d = 2 * sim.r, { ys, yf, yb } = iceLake(el, d), W = 1080, X0 = el.X0, X1 = el.X1;
    // Wasser im Schnitt: hell unter dem Spiegel, unten tief dunkel
    const gr = g.createLinearGradient(0, ys, 0, yf);
    gr.addColorStop(0, LAKE.top); gr.addColorStop(0.45, LAKE.mid); gr.addColorStop(1, LAKE.deep);
    g.fillStyle = gr; g.fillRect(0, ys, W, yb - ys);
    // Lichtstrahlen von oben, wiegen sich langsam
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 210 + 40 * Math.sin(rt * 0.5 + i * 1.7), w = 46 + 30 * hash(i, 61), lean = 0.9 * d;
      const ray = g.createLinearGradient(0, ys, 0, ys + 4.6 * d);
      ray.addColorStop(0, 'rgba(190,235,255,0.16)'); ray.addColorStop(1, 'rgba(190,235,255,0)');
      g.fillStyle = ray; g.beginPath(); g.moveTo(x, ys); g.lineTo(x + w, ys); g.lineTo(x + w * 1.8 + lean, ys + 4.6 * d); g.lineTo(x + lean, ys + 4.6 * d); g.closePath(); g.fill();
    }
    g.restore();
    // Grund: Kies und runde Steine, gefrorene Halme
    const fl = (x) => yf + 0.25 * d * Math.sin(x * 0.011) + 0.12 * d * Math.sin(x * 0.037 + 1);
    g.beginPath(); g.moveTo(0, yb); for (let x = 0; x <= W; x += 20) g.lineTo(x, fl(x)); g.lineTo(W, yb); g.closePath();
    const gf = g.createLinearGradient(0, yf - 0.4 * d, 0, yf + 2 * d); gf.addColorStop(0, '#2e4a5e'); gf.addColorStop(1, '#14222e'); g.fillStyle = gf; g.fill();
    g.strokeStyle = 'rgba(120,170,200,0.35)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 20) (x ? g.lineTo(x, fl(x)) : g.moveTo(x, fl(x))); g.stroke();
    for (let i = 0; i < 9; i++) {
      const x = 40 + (W - 80) * hash(i, 71), rr = (0.22 + 0.25 * hash(i, 72)) * d, y = fl(x) + rr * 0.35;
      g.fillStyle = i % 3 ? '#3a5568' : '#456275'; g.beginPath(); g.ellipse(x, y, rr * 1.3, rr, 0, Math.PI, TAU); g.fill();
      g.fillStyle = 'rgba(170,215,240,0.25)'; g.beginPath(); g.ellipse(x - rr * 0.3, y - rr * 0.55, rr * 0.5, rr * 0.18, -0.2, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(110,170,160,0.55)'; g.lineCap = 'round'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = 80 + (W - 160) * hash(i, 75), h = (0.8 + 0.9 * hash(i, 76)) * d, sway = 0.25 * d * Math.sin(rt * 1.1 + i);
      g.beginPath(); g.moveTo(x, fl(x)); g.quadraticCurveTo(x + sway * 0.4, fl(x) - h * 0.55, x + sway, fl(x) - h); g.stroke();
    }
    // Bläschen steigen vom Grund auf (Lage nur aus der Zeit)
    g.fillStyle = 'rgba(220,245,255,0.5)';
    for (let i = 0; i < 12; i++) {
      const sp = 0.25 + 0.2 * hash(i, 81), u = (rt * sp + hash(i, 82)) % 1, x = 60 + (W - 120) * hash(i, 83) + 6 * Math.sin(rt * 3 + i);
      const y = yf - u * (yf - ys - 0.3 * d); g.beginPath(); g.arc(x, y, 2 + 2.5 * hash(i, 84), 0, TAU); g.fill();
    }
    // Ufer links und rechts: Fels, Schnee, je eine Tanne; rechts ein Warnschild
    for (const side of [-1, 1]) {
      const xe = side < 0 ? 0 : W, xi = side < 0 ? X0 + 0.7 * d : X1 - 0.7 * d, yt = el.cy - 0.55 * d;
      const bank = (x) => yt + (ys + 0.3 * d - yt) * iceS01(Math.abs(x - xe) / Math.abs(xi - xe)) ** 1.4;
      g.beginPath(); g.moveTo(xe, yb);
      for (let k = 0; k <= 12; k++) { const x = xe + ((xi - xe) * k) / 12; g.lineTo(x, bank(x)); }
      g.lineTo(xi + side * -0.6 * d, ys + 1.4 * d); g.lineTo(xi + side * -1.4 * d, yf); g.lineTo(xe, yf); g.closePath();
      const rk = g.createLinearGradient(0, yt, 0, yf); rk.addColorStop(0, '#5d6d7a'); rk.addColorStop(1, '#2a3844'); g.fillStyle = rk; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(25,40,55,0.8)'; g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(xe, yt - 0.18 * d);
      for (let k = 0; k <= 10; k++) { const x = xe + ((xi - xe) * k) / 10; g.lineTo(x, bank(x) - 0.16 * d * (1 - k / 10) - 3); }
      for (let k = 10; k >= 0; k--) { const x = xe + ((xi - xe) * k) / 10; g.lineTo(x, bank(x) + (k < 9 ? 0.1 * d : 0)); }
      g.closePath(); g.fill(); g.strokeStyle = 'rgba(140,190,220,0.8)'; g.lineWidth = 1.5; g.stroke();
      snowFir(g, xe + side * -0.32 * d, yt + 2, 2.7 * d);
    }
    const sx = X0 + 0.62 * d, sy = el.cy - 1.85 * d, bw = 1.75 * d, bh = 0.66 * d;
    stroke(g, [[sx, sy + bh * 0.5], [sx, el.cy - 0.62 * d]], 9, '#4a3020'); stroke(g, [[sx, sy + bh * 0.5], [sx, el.cy - 0.62 * d]], 6, '#8a5a34');
    g.save(); g.translate(sx, sy); g.rotate(0.05);
    g.fillStyle = '#6e4522'; g.beginPath(); g.roundRect(-bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, 7); g.fill();
    g.fillStyle = '#e8c58c'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 5); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-bw * 0.15, -bh / 2 - 1, bw * 0.42, 4.5, 0, 0, TAU); g.fill();
    text(g, 'THIN ICE!', 0, 1, 0.4 * d, { align: 'center', baseline: 'middle', color: '#c8242c', weight: 900, max: bw - 8 });
    g.restore();
    // Die Platten der Scholle (gebrochene zuerst, sie liegen hinter den heilen)
    for (let j = 0; j < el.K; j++) if (el['bt' + j] >= 0) iceSlab(g, el, j, rt, d);
    for (let j = 0; j < el.K; j++) if (el['bt' + j] < 0) iceSlab(g, el, j, rt, d);
  }
  /** Vor den Murmeln (THIN ICE): Wasser mit Wellen, Splitter, Spritzer und Ringe. */
  function iceFront(g, el, sim) {
    const rt = sim.world.t, d = 2 * sim.r, { ys, yb } = iceLake(el, d), W = 1080, wave = (x, t) => ys + 2.2 * Math.sin(x * 0.045 + t * 2.2) + 1.3 * Math.sin(x * 0.11 - t * 3.1);
    // Wasser über allem, was eintaucht: oben durchsichtig, nach unten dichter
    const gr = g.createLinearGradient(0, ys, 0, ys + 1.6 * d);
    gr.addColorStop(0, 'rgba(70,150,200,0.28)'); gr.addColorStop(1, 'rgba(18,60,100,0.8)');
    g.beginPath(); g.moveTo(0, yb); for (let x = 0; x <= W; x += 12) g.lineTo(x, wave(x, rt)); g.lineTo(W, yb); g.closePath();
    g.fillStyle = gr; g.fill();
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(240,252,255,0.85)'; g.lineWidth = 2.6; g.beginPath(); for (let x = 0; x <= W; x += 12) (x ? g.lineTo(x, wave(x, rt)) : g.moveTo(x, wave(x, rt))); g.stroke();
    g.strokeStyle = 'rgba(240,252,255,0.35)'; g.lineWidth = 2; g.setLineDash([18, 26]); g.lineDashOffset = -rt * 30;
    g.beginPath(); for (let x = 0; x <= W; x += 12) { const y = wave(x, rt + 0.7) + 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.setLineDash([]); g.restore();
    const ring = (x, age, k) => {                                      // Ringe auf dem Wasser, flach (Seitenansicht)
      for (let i = 0; i < 2; i++) {
        const a = age - i * 0.18; if (a <= 0 || a > 1.1) continue;
        const rr = (0.3 + 2.2 * iceS01(a / 1.1)) * d * k, al = 0.8 * (1 - a / 1.1);
        g.strokeStyle = `rgba(240,252,255,${al.toFixed(3)})`; g.lineWidth = 2.2; g.beginPath(); g.ellipse(x, ys + 2, rr, rr * 0.16, 0, 0, TAU); g.stroke();
      }
    };
    const splash = (x, age, n, k, seed) => {                         // Tropfen im Bogen hoch und zurück
      if (age < 0 || age > 0.9) return;
      const al = 1 - age / 0.9;
      if (age < 0.32) {                                               // Krone aus Wasser am Aufschlag
        const f = iceS01(age / 0.12) * (1 - iceS01((age - 0.16) / 0.16)), hw = 0.75 * d * k * (0.6 + 0.6 * age / 0.32), hh = 0.95 * d * k * f;
        g.beginPath(); g.moveTo(x - hw, ys + 3);
        for (let i = 0; i <= 6; i++) { const u = i / 6, px = x - hw + 2 * hw * u, tip = i % 2 ? 0.55 : 1; g.lineTo(px, ys - hh * tip * Math.sin(Math.PI * (0.15 + 0.7 * u))); }
        g.lineTo(x + hw, ys + 3); g.closePath();
        g.fillStyle = 'rgba(232,248,255,0.9)'; g.fill(); g.strokeStyle = 'rgba(70,150,200,0.85)'; g.lineWidth = 2; g.stroke();
      }
      g.fillStyle = `rgba(232,248,255,${(0.98 * al).toFixed(3)})`; g.strokeStyle = `rgba(60,140,195,${(0.85 * al).toFixed(3)})`; g.lineWidth = 1.5;
      for (let i = 0; i < n; i++) {
        const h1 = hash(seed, i), h2 = hash(i, seed + 3), vx = (h1 - 0.5) * 460 * k, vy = -(320 + 520 * h2) * k;
        const x1 = x + vx * age, y1 = ys + vy * age + 1500 * age * age; if (y1 > ys + 4) continue;
        g.beginPath(); g.ellipse(x1, y1, 4 + 4 * h2 * k, 5 + 5 * h2 * k, Math.atan2(vy + 3000 * age, vx), 0, TAU); g.fill(); g.stroke();
      }
    };
    // Bruch: Splitter fliegen am Riss, die Platte schlägt außen aufs Wasser
    for (let j = 0; j < el.K; j++) {
      const bt = el['bt' + j]; if (bt < 0 || rt < bt) continue;
      const age = rt - bt, s = el.sideOf[j], L = el.w - 2 * el.gp;
      if (age < 0.8) {
        const c = el.at(el.lx(j) - s * (el.w / 2), -el.rad, bt);
        for (let i = 0; i < 9; i++) {
          const h1 = hash(j * 13 + i, 91), h2 = hash(i, j + 93), vx = (h1 - 0.5) * 380, vy = -(220 + 330 * h2), x = c.x + vx * age, y = c.y + vy * age + 1300 * age * age, sz = 6 + 6 * h2;
          g.save(); g.translate(x, y); g.rotate(age * (6 + 8 * h1)); g.globalAlpha = Math.max(0, 1 - age / 0.8);
          g.fillStyle = 'rgba(214,242,255,0.97)'; g.strokeStyle = LAKE.edge; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(-sz, sz * 0.4); g.lineTo(0, -sz); g.lineTo(sz * 0.8, sz * 0.6); g.closePath(); g.fill(); g.stroke(); g.restore();
        }
      }
      const tHit = bt + el.tipT * 0.7, pe = el.plate(j, tHit), xe = pe.x + Math.cos(pe.a) * s * L * 0.85;
      splash(xe, rt - tHit, 22, 1, 40 + j); ring(xe, rt - tHit, 1.2);
      // Bläschen von der sinkenden Platte
      if (age > 0.4 && age < 2.4) {
        const pc = el.plate(j, rt), cx = pc.x + Math.cos(pc.a) * s * L * 0.5, cy = pc.y + Math.sin(pc.a) * s * L * 0.5;
        g.strokeStyle = 'rgba(235,250,255,0.75)'; g.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const u = (age - 0.4 + hash(i, j + 97) * 0.9) % 0.9, bx = cx + (hash(i, j + 99) - 0.5) * L * 0.8 + 5 * Math.sin(age * 7 + i), by = cy - u * Math.max(0, cy - ys);
          if (by > ys + 3) { g.beginPath(); g.arc(bx, by, 2 + 2 * hash(i, j + 98), 0, TAU); g.stroke(); }
        }
      }
    }
    // Wer ins Wasser fällt: Spritzer und Ringe (Meldung beim Aus, kurz nach dem Eintauchen)
    for (const n of sim.notes) {
      if (n.kind !== 'out' || n.how !== 'ice') continue;
      const age = sim.t - n.t + 0.14; if (age < 0 || age > 1.3) continue;
      splash(n.x, age, 14, 0.85, 7 + (n.rid || 0)); ring(n.x, age, 0.9);
    }
  }
  function drawElement(g, el, sim, rt, t) {
    switch (el.type) {
      case 'gate': {
        const f = el.frac(rt);
        if (el.kind === 'shelf') { for (const b of el.bodies) woodShapes(g, b, 0); for (const b of el.bodies) hubDot(g, b.x, b.y, 5); return; }
        // Ganz versenkt: nicht zeichnen (es kommt aus der Bahn). Ampel nur bei Takttoren, fest über der Bahn.
        const b = el.bodies[0];
        if (f < 0.99) metalShapes(g, b, { base: '#c9cfd4' });
        if (el.kind === 'gate') lamp(g, el.x, el.y - el.h - 30, 6, f > 0.5 ? 'green' : 'red');
        return;
      }
      case 'grabber': { if (ligaGrabber(g, el, sim, rt)) return; if (el.skin === 'tube') tubeGrabber(g, el, rt); else { cuckooDoors(g, el, rt, sim.r); if (sim.level && sim.level.gags) cuckooCall(g, el, rt, sim.r); } return; }
      case 'trigger': { if (el.skin === 'box') mysteryBox(g, el, rt, sim.r); else if (el.skin === 'plate') plateArt(g, el, rt); else if (el.skin === 'sign') eventSign(g, el, rt, sim.r); return; }
      case 'bucket': { bucketArt(g, el); return; }
      case 'ligadeco': {
        if (el.skin === 'toaster') toasterArt(g, el, sim.r); else if (el.skin === 'pockets') pocketsArt(g, el);
        else if (el.skin === 'water') { if (el.choc) chocBack(g, el, sim, rt); else waterArt(g, el, rt, sim.r); } else if (el.skin === 'rejectbin') rejectBinArt(g, el, sim.r);
        else if (el.skin === 'railway') railwayArt(g, el, rt, sim.r); else if (el.skin === 'tunnels') tunnelsArt(g, el, sim.r);
        return;
      }
      case 'luckspot': { if (el.glitter) goldGlitter(g, el, sim, rt); return; }
      case 'iceplate': { icePlateArt(g, el, rt); return; }
      case 'redbox': { redBoxArt(g, el, sim.r); return; }
      case 'freezer': { freezerArt(g, el, sim, rt); return; }
      case 'chaser': { snowballArt(g, el, sim); return; }
      case 'hunter': { if (el.kind !== 'storm' && el.kind !== 'snake') hunterArt(g, el, sim); return; }   // Wolke (stormArt) und Schlange (arena-art.js, J11) zeichnet der Renderer
      case 'claw': { clawMachine(g, el, sim); return; }
      case 'cupsf': { cupsFinalArt(g, el, sim, rt); return; }
      case 'doorf': { doorFinalArt(g, el, sim, rt); return; }
      case 'icef': { iceFinalArt(g, el, sim, rt); return; }
      case 'calm': return;
      case 'sticky': { stickyGum(g, el, sim); return; }
      case 'area': { areaZone(g, el, sim, rt); return; }
      case 'release': {
        // Falltür im Zellenboden: klappt 1,2 s lang nach unten auf, dazu ein goldener Schein
        const age = el.openAt < 0 ? -1 : rt - el.openAt;
        if (age < 0 || age > 1.3) return;
        const k = age < 0.15 ? age / 0.15 : age < 0.9 ? 1 : Math.max(0, 1 - (age - 0.9) / 0.4), w = (el.x1 - el.x0) / 2, y = el.y1 - 6, cx = (el.x0 + el.x1) / 2;
        const gl = g.createRadialGradient(cx, y, 6, cx, y, 150); gl.addColorStop(0, `rgba(255,220,120,${0.55 * k})`); gl.addColorStop(1, 'rgba(255,220,120,0)');
        g.fillStyle = gl; g.fillRect(cx - 150, y - 150, 300, 300);
        for (const [px, s] of [[el.x0, 1], [el.x1, -1]]) stroke(g, [[px, y], [px + s * w * Math.cos(1.25 * k), y + w * Math.sin(1.25 * k)]], 12, '#e0b040');
        return;
      }
      case 'lid': {
        for (const b of el.bodies) if (b.enabled) woodShapes(g, b, 0);
        return;
      }
      case 'bridge': {
        // Hängebrücke: zwei Pfosten mit Warnstreifen und Lämpchen, Seil mit Hängern zu jeder Planke, die noch liegt
        const span = Math.hypot(el.x1 - el.x0, el.y1 - el.y0), lift = 86, sag = Math.min(46, span * 0.07);
        const A = [el.x0 - el.ux * 6, el.y0 - lift], B = [el.x1 + el.ux * 6, el.y1 - lift];
        const ropeY = (x) => { const u = (x - A[0]) / (B[0] - A[0]); return A[1] + (B[1] - A[1]) * u + 4 * sag * u * (1 - u); };
        for (const [px, py, by] of [[A[0], A[1], el.y0], [B[0], B[1], el.y1]]) {
          stroke(g, [[px, py], [px, by + 64]], 11, S.wall.bottom); stroke(g, [[px, py], [px, by + 64]], 8, S.wall.base);
          stroke(g, [[px, py], [px, by + 64]], 2.4, S.wall.top, -2, 0, 'butt');
        }
        g.save(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(150,104,62,0.8)';
        el.bodies.forEach((b, i) => {
          const s = b.shapes[0], mx = (s.wax + s.wbx) / 2, my = (s.way + s.wby) / 2, [hx, hy] = el.homes[i];
          if (!b.enabled || Math.abs(mx - hx) > 2 || Math.abs(my - hy) > 3) return;
          g.beginPath(); g.moveTo(mx, ropeY(mx)); g.lineTo(mx, my - s.rad); g.stroke();
        });
        g.restore();
        g.save(); g.lineWidth = 3.2; g.strokeStyle = S.rope; g.lineCap = 'round';
        g.beginPath(); g.moveTo(A[0], A[1] + 4); g.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 2 * sag + 4, B[0], B[1] + 4); g.stroke(); g.restore();
        el.bodies.forEach((b, i) => {
          if (!b.enabled) return;
          const s = b.shapes[0];
          if (s.way > sim.H + 60 && s.wby > sim.H + 60) return;
          woodShapes(g, b, el.wobbling(i, rt) ? 1 : 0, true);
        });
        // Staub, wo sich eine Planke löst
        for (let i = 0; i < el.n; i++) {
          const age = rt - el.relAt(i);
          if (!(age >= 0 && age < 0.9) || !el.released(i, rt)) continue;
          const [hx, hy] = el.homes[i];
          for (let k = 0; k < 5; k++) {
            const a = hash(i, k), b2 = hash(k, i + 31), r = 5 + 20 * age * (0.6 + 0.4 * a);
            g.fillStyle = `rgba(${S.dust},${(0.3 * (1 - age / 0.9) * (0.6 + 0.4 * b2)).toFixed(3)})`;
            g.beginPath(); g.arc(hx + (a - 0.5) * el.pitch * 1.3 + (a - 0.5) * 30 * age, hy + 2 - 14 * age * b2, r, 0, TAU); g.fill();
          }
        }
        // Warnstreifen und Lämpchen auf den Pfosten: Rot = Gefahr, Grün = Fallen zu
        for (const [px, py] of [A, B]) {
          g.save(); g.translate(px, py + 12); g.rotate(PI_2); hazard(g, 0, -5, 28, 10); g.restore();
          lamp(g, px, py - 8, 6.5, sim.trapsClosed ? 'green' : 'red');
        }
        return;
      }
      case 'trapdoors': {
        el.bodies.forEach((b, i) => {
          woodShapes(g, b, 0);
          const s = b.shapes[0], warn = el.warnAt(i, rt);
          const mx = (s.wax + s.wbx) / 2, my = (s.way + s.wby) / 2;
          hazard(g, mx - (el.w * 0.3), my + s.rad + 2, el.w * 0.6, 6);
          if (warn && Math.floor(rt * 8) % 2 === 0) lamp(g, mx, my + s.rad + 16, 4.5, 'red');
          hubDot(g, s.wax, s.way, s.rad * 0.6);
        });
        return;
      }
      case 'hammer': {
        const b = el.bodies[0], [rod, head] = b.shapes;
        metalShapes(g, { shapes: [rod] });
        // Kopf: dunkles Metall mit Messingband
        capsule(g, head, 2 * head.rad + 2, '#3a4148');
        capsule(g, head, 2 * head.rad, '#6f7a83');
        stroke(g, [[head.wax, head.way], [head.wbx, head.wby]], head.rad * 0.5, S.metal.light, -head.rad * 0.25, -head.rad * 0.35);
        const mx = (head.wax + head.wbx) / 2, my = (head.way + head.wby) / 2;
        g.fillStyle = S.metal.accent; g.beginPath(); g.arc(mx, my, head.rad * 0.45, 0, TAU); g.fill();
        hubDot(g, el.px, el.py, 7);
        return;
      }
      case 'conveyor':
        for (const tr of [{ pts: el.pts, w: 2 * (el.shapes[0] ? el.shapes[0].rad : 8), kind: 'belt' }]) drawTrack(g, tr, el.pos);
        return;
      case 'tilt': {
        const b = el.bodies[0];
        woodShapes(g, { shapes: b.shapes.filter((s) => s.ay === s.by || Math.abs(s.ay - s.by) < 1e-9 ? true : false) }, 0);
        metalShapes(g, { shapes: b.shapes.filter((s) => !(Math.abs(s.ay - s.by) < 1e-9)) });
        // Stütze und Achse
        metalBar(g, el.x, el.y + 10, el.x - 26, el.y + 90, 8); metalBar(g, el.x, el.y + 10, el.x + 26, el.y + 90, 8);
        hubDot(g, el.x, el.y, 9);
        return;
      }
      case 'ferris': {
        // Hebe-Rad: Die Gondeln liegen in der Physik auf dem Kreis um (x, y). Gezeichnet wird das Rad um hang höher,
        // jede Gondel hängt an zwei Seilen von ihrem Drehpunkt auf dem Kranz.
        const cx = el.x, cy = el.y - el.hang, R = el.R, leg = R + el.hang + 40;
        metalBar(g, cx, cy, cx - R * 0.42, cy + leg, 14); metalBar(g, cx, cy, cx + R * 0.42, cy + leg, 14);
        for (const b of el.bodies) metalBar(g, cx, cy, b.x, b.y - el.hang, 4);
        for (const [w, c] of [[13, S.metal.dark], [9, S.metal.base]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); }
        g.lineWidth = 2.5; g.strokeStyle = S.metal.light; g.beginPath(); g.arc(cx - 2, cy - 2, R, 0, TAU); g.stroke();
        g.lineWidth = 4; g.strokeStyle = S.metal.dark; g.beginPath(); g.arc(cx, cy, R * 0.55, 0, TAU); g.stroke();
        for (const b of el.bodies) {
          const [base, ...lips] = b.shapes, px = b.x, py = b.y - el.hang;
          g.save(); g.lineWidth = 2.2; g.strokeStyle = S.rope; g.beginPath();
          for (const s of lips) { g.moveTo(px, py); g.lineTo(s.wbx, s.wby); }
          g.stroke(); g.restore();
          if (b.kind) { cupKind(g, b, base, lips, el, rt); hubDot(g, px, py, 5); continue; }
          woodShapes(g, { shapes: [base] }, 0);
          metalShapes(g, { shapes: lips });
          hubDot(g, px, py, 5);
        }
        hubDot(g, cx, cy, 22);
        return;
      }
      case 'wave': {
        // Wellenboden (R6): unter jeder Leiste ein Stößel auf einer festen Nockenwelle, darüber die Leiste als Planke
        const drop = el.amp + 34, first = el.homes[0], last = el.homes[el.n - 1];
        const ax = first[0] - el.w * 0.5 * el.cs, ay = first[1] - el.w * 0.5 * el.sn + drop, bx = last[0] + el.w * 0.5 * el.cs, by = last[1] + el.w * 0.5 * el.sn + drop;
        el.bodies.forEach((b, i) => { const [hx, hy] = el.homes[i]; metalBar(g, b.x, b.y, hx, hy + drop, 5); });
        metalBar(g, ax, ay, bx, by, 9);
        el.bodies.forEach((b, i) => { const [hx, hy] = el.homes[i]; hubDot(g, hx, hy + drop, 6.5); });
        for (const b of el.bodies) woodShapes(g, b, 0);
        return;
      }
      case 'floors':
        // Nur zwischen den Turmwänden zeichnen: Die Böden gleiten hinter den Wänden weiter
        g.save(); g.beginPath(); g.rect(el.xl, -1e6, el.xr - el.xl, 2e6); g.clip();   // (THE AVALANCHE ist über 10 000 E hoch)
        for (const b of el.bodies) woodShapes(g, b, 0);
        g.restore();
        return;
      case 'schleuse': {
        // Gesamtlevel: Klappboden aus Holz mit Scharnieren, Deckel aus Metall (nur sichtbar, solange er fährt oder zu ist)
        for (const b of el.flaps) { woodShapes(g, b, 0); hubDot(g, b.x, b.y, 4.5); }
        if (el.lid.enabled) metalShapes(g, el.lid, { base: '#c9cfd4' });
        return;
      }
      case 'wheel':
        if (el.gear) { if (fineParts(sim)) fineGear(g, el); else gearWheel(g, el); return; }
        if (el.skin === 'roulette') { rouletteWheel(g, el); return; }
        // sonst wie alle übrigen Teile
      default: {
        if (el.type === 'turnstile' && fineParts(sim)) { fineTurnstile(g, el, sim); return; }
        if ((el.type === 'ligakin' || el.type === 'ligatrap') && ligaKin(g, el, sim.r)) return;
        for (const b of el.bodies) {
          metalShapes(g, b);
          if (b.hub) hubDot(g, b.x, b.y, Math.min(b.hub, 26));
        }
        if (el.type === 'drum' || el.type === 'rings' || el.type === 'maze') hubDot(g, el.x, el.y, 7);
      }
    }
  }

  // ---------------------------------------------------------------- Murmeln
  function crown(g, x, y, s) {
    const w = s * 1.2, h = s * 0.8;
    g.save(); g.translate(x, y);
    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h); g.lineTo(-w / 4, -h * 0.48); g.lineTo(0, -h * 1.1);
    g.lineTo(w / 4, -h * 0.48); g.lineTo(w / 2, -h); g.lineTo(w / 2, 0); g.closePath();
    const gr = g.createLinearGradient(0, -h, 0, 0);
    gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.5, '#f2c43d'); gr.addColorStop(1, '#b8861c');
    g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillStyle = gr; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 1.6; g.strokeStyle = '#7a5410'; g.stroke();
    g.fillStyle = '#e8343a'; g.beginPath(); g.arc(0, -h * 0.3, s * 0.09, 0, TAU); g.fill();
    g.restore();
  }
  /** Kader-Muster (Murmel-Liga, L2): auf die Kugel geschnitten, dreht mit der Murmel; danach Schatten zur Kante hin.
   *  m: Eintrag aus cast.js (pat, color, c2, c3). */
  function castPattern(g, x, y, r, spin, m) {
    const c2 = m.c2, PI = Math.PI;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); g.rotate(spin);
    if (m.pat === 'stripes') {
      g.strokeStyle = c2; g.lineWidth = r * 0.25; g.lineCap = 'butt';
      for (const k of [-0.62, 0, 0.62]) { g.beginPath(); g.moveTo(k * r - r * 0.14, -r * 1.1); g.quadraticCurveTo(k * r + r * 0.26, 0, k * r - r * 0.14, r * 1.1); g.stroke(); }
    } else if (m.pat === 'bands') {
      g.fillStyle = c2; g.fillRect(-r, -r * 0.56, 2 * r, r * 0.36); g.fillRect(-r, r * 0.2, 2 * r, r * 0.36);
    } else if (m.pat === 'band') {
      g.fillStyle = c2; g.fillRect(-r, -r * 0.21, 2 * r, r * 0.42);
    } else if (m.pat === 'ring') {
      g.strokeStyle = c2; g.lineWidth = r * 0.17; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.stroke();
    } else if (m.pat === 'wedges') {
      g.fillStyle = c2;
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, a, a + TAU / 8); g.closePath(); g.fill(); }
      g.fillStyle = m.color; g.beginPath(); g.arc(0, 0, r * 0.16, 0, TAU); g.fill();
    } else if (m.pat === 'swirl') {
      g.strokeStyle = c2; g.lineWidth = r * 0.3; g.lineCap = 'round';
      g.beginPath(); g.arc(0, -r * 0.5, r * 0.5, -PI / 2, PI / 2); g.arc(0, r * 0.5, r * 0.5, -PI / 2, PI / 2, true); g.stroke();
    } else if (m.pat === 'yin') {
      g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * 1.05, -PI / 2, PI / 2);
      g.arc(0, r * 0.525, r * 0.525, PI / 2, -PI / 2, true); g.arc(0, -r * 0.525, r * 0.525, PI / 2, -PI / 2); g.closePath(); g.fill();
    } else if (m.pat === 'core') {
      g.fillStyle = '#f4f8e8'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.fill();
      g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * 0.62, 0, TAU); g.fill();
      g.fillStyle = m.c3;
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.1, r * 0.06, a, 0, TAU); g.fill(); }
    } else if (m.pat === 'dots') {
      g.fillStyle = c2;
      for (const [dx, dy, k] of [[-0.5, -0.3, 0.13], [0.1, -0.55, 0.1], [0.55, -0.15, 0.12], [-0.15, 0.05, 0.15], [0.35, 0.4, 0.13], [-0.55, 0.4, 0.1], [0.0, 0.68, 0.09], [0.72, 0.3, 0.07]]) {
        g.beginPath(); g.arc(dx * r, dy * r, k * r, 0, TAU); g.fill();
      }
    } else if (m.pat === 'patches') {
      g.fillStyle = c2;
      for (const [dx, dy, k] of [[-0.5, -0.4, 0.34], [0.55, -0.25, 0.3], [0.05, 0.6, 0.36]]) { g.beginPath(); g.arc(dx * r, dy * r, k * r, 0, TAU); g.fill(); }
    }
    g.restore();
    const sh = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.5, x, y, r);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.42)');
    g.fillStyle = sh; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  /** Augen der Kader-Murmeln mit Ausdruck (Designbuch 6.8). Aufrecht, drehen nicht mit. o.mood: '' rollt normal,
   *  'fall' freier Fall, 'fear' unter dem Strich, 'lead' führt, 'hit' Aufprall, 'dizzy' schwindlig, 'out' raus, 'win'
   *  Sieg, 'sad' gefangen (offene Augen, traurige Brauen). o.look: fester Blick statt Fahrtrichtung. Alles nur aus Zustand und Zeit (Seek-Regel). */
  function castEyes(g, x, y, r, o, base) {
    const OUT = (LOOK && LOOK.outline) || '#1b1630', mood = o.mood || '';
    const sp = Math.hypot(o.vx || 0, o.vy || 0), k = Math.min(1, sp / 260);
    let lx = sp > 1 ? (o.vx / sp) * k : 0, ly = sp > 1 ? (o.vy / sp) * k : -0.3;
    if (o.look) { lx = o.look[0]; ly = o.look[1]; }
    const blink = !mood && o.t !== undefined && ((o.t * 0.31 + hash(o.id || 0, 17)) % 1) < 0.03;
    const big = mood === 'fall' ? 1.18 : mood === 'fear' ? 1.1 : 1, tiny = mood === 'fall' || mood === 'fear';
    const ex = r * 0.34, ey = -r * 0.14, rx = r * 0.27 * big, ry = r * 0.33 * big;
    const lwE = Math.max(1, r * 0.06), lwL = Math.max(1.4, r * 0.1), lid = mixA(base, '#ffffff', 0.62);
    const closed = blink || mood === 'hit' || mood === 'win' || mood === 'out' || mood === 'zap';
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const cx = x + s * ex + lx * r * 0.06, cy = y + ey + ly * r * 0.05;
      const line = (w) => { g.lineWidth = w; g.strokeStyle = OUT; g.stroke(); };
      // Geschlossene Augen: helles Lid in der Farbe der Murmel, darauf die Linie; so liest man es auch auf Mustern
      g.fillStyle = closed ? lid : '#ffffff'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
      if (blink) { g.beginPath(); g.moveTo(cx - rx * 0.8, cy); g.lineTo(cx + rx * 0.8, cy); line(Math.max(1.2, r * 0.08)); }
      else if (mood === 'hit') { g.beginPath(); g.moveTo(cx + s * rx * 0.55, cy - ry * 0.5); g.lineTo(cx - s * rx * 0.5, cy); g.lineTo(cx + s * rx * 0.55, cy + ry * 0.5); line(lwL); }
      else if (mood === 'zap') {                                         // vom Blitz getroffen (J2): Kreuz-Augen
        g.beginPath(); g.moveTo(cx - rx * 0.55, cy - ry * 0.45); g.lineTo(cx + rx * 0.55, cy + ry * 0.45); g.moveTo(cx + rx * 0.55, cy - ry * 0.45); g.lineTo(cx - rx * 0.55, cy + ry * 0.45); line(lwL);
      }
      else if (mood === 'win') { g.beginPath(); g.arc(cx, cy + ry * 0.38, rx * 0.72, Math.PI * 1.14, Math.PI * 1.86); line(lwL); }
      else if (mood === 'out') { g.beginPath(); g.arc(cx, cy - ry * 0.4, rx * 0.72, Math.PI * 0.16, Math.PI * 0.84); line(lwL); }
      else if (mood === 'dizzy') {
        g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip(); g.beginPath(); g.moveTo(cx, cy);
        for (let q = 1; q <= 44; q++) { const a = q * 0.32 + (o.t || 0) * 6 * s, rr = (q / 44) * rx * 0.9; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * ry / rx); }
        line(Math.max(1, r * 0.055)); g.restore();
      } else {
        const pr = r * (tiny ? 0.085 : 0.14), px = cx + lx * rx * 0.45, py = cy + ly * ry * 0.4;
        g.fillStyle = '#1a1433'; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - pr * 0.36, py - pr * 0.42, pr * 0.32, 0, TAU); g.fill();
        if (mood === 'lead') {                                            // zufrieden: Lid halb gesenkt
          g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip();
          g.fillStyle = lid; g.fillRect(cx - rx - 1, cy - ry - 1, 2 * rx + 2, ry * 0.92); g.restore();
          g.beginPath(); g.moveTo(cx - rx * 0.98, cy - ry * 0.08); g.lineTo(cx + rx * 0.98, cy - ry * 0.08); line(lwE * 1.2);
        }
      }
      g.lineWidth = lwE; g.strokeStyle = OUT; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke();
      // Brauen: ängstlich und traurig steigen sie zur Mitte hin an
      if (mood === 'fear' || mood === 'out' || mood === 'sad') {
        g.beginPath(); g.moveTo(cx + s * rx * 0.95, cy - ry * 1.08); g.lineTo(cx - s * rx * 0.55, cy - ry * 1.5);
        g.lineWidth = lwL * 0.8 + lwE * 1.4; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.stroke(); line(lwL * 0.8);
      }
    }
    g.restore();
  }
  /** Namensschild einer Kader-Murmel (cm.tag, Sonderfolge Geburtsmonate): aufrecht über der unteren Hälfte. */
  function castTag(g, x, y, r, tag) {
    const w = r * 2.12, h = r * 0.98, cy = y + r * 0.62;
    g.save(); g.fillStyle = '#ffffff'; g.strokeStyle = '#14122a'; g.lineWidth = Math.max(1.2, r * 0.09);
    g.beginPath(); g.roundRect(x - w / 2, cy - h / 2, w, h, h * 0.3); g.fill(); g.stroke();
    g.fillStyle = '#14122a'; g.font = `900 ${(r * 0.92).toFixed(1)}px ${S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.fillText(tag, x, cy + r * 0.05, w * 0.92);
    g.restore();
  }
  function marble(g, x, y, r, name, color, spin, o = {}) {
    // Kader der Murmel-Liga (o.cm, Eintrag aus cast.js): Muster, Metallglanz und Augen; ohne o.cm alles wie bisher
    const CM = o.cm || null, PAT = !!(CM && CM.pat);
    const base = color, gold = name === 'GOLD' || !!(CM && CM.metal === 'gold'), silver = name === 'SILVER' || !!(CM && CM.metal === 'silver');
    if (!o.noShadow) {
      g.save(); g.filter = `blur(${(r * 0.2).toFixed(1)}px)`; g.fillStyle = S.marbleShadow;
      g.beginPath(); g.ellipse(x + r * 0.28, y + r * 0.8, r * 0.82, r * 0.3, 0, 0, TAU); g.fill(); g.restore();
    }
    const gr = g.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.06, x, y, r * 1.02);
    if (gold) { gr.addColorStop(0, '#fff7cf'); gr.addColorStop(0.3, '#f4cf5c'); gr.addColorStop(0.72, '#c48d1f'); gr.addColorStop(1, '#6a460b'); }
    else if (silver) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#dfe5ea'); gr.addColorStop(0.7, '#8f9aa3'); gr.addColorStop(1, '#3f474e'); }
    else {
      gr.addColorStop(0, mixA(base, '#ffffff', 0.55)); gr.addColorStop(0.4, base);
      gr.addColorStop(0.86, mixA(base, '#000000', 0.32)); gr.addColorStop(1, mixA(base, '#000000', 0.55));
    }
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (PAT) castPattern(g, x, y, r, spin, CM);
    // Gesamtlevel: weißes Band um die Mitte (Farben mit ähnlichem Nachbarn), dreht mit der Murmel; die Ränder des Bands
    // werden zur Kugelkante hin dunkler, damit es rund wirkt
    if (o.band) {
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); g.rotate(spin);
      g.fillStyle = 'rgba(250,250,246,0.92)'; g.fillRect(-r, -r * 0.2, 2 * r, r * 0.4);
      g.restore();
      const sh = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.5, x, y, r);
      sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.42)');
      g.fillStyle = sh; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    if (!PAT) {                                                           // Schlieren nur ohne Muster
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); g.rotate(spin); g.lineCap = 'round';
      g.strokeStyle = gold ? 'rgba(255,250,220,0.38)' : 'rgba(255,255,255,0.32)'; g.lineWidth = r * 0.17;
      g.beginPath(); g.arc(r * 0.18, r * 0.08, r * 0.56, -0.5, 1.4); g.stroke();
      g.strokeStyle = gold ? 'rgba(110,70,10,0.3)' : mixA(base, '#000000', 0.4, 0.45); g.lineWidth = r * 0.1;
      g.beginPath(); g.arc(-r * 0.12, -r * 0.04, r * 0.44, 2.3, 3.9); g.stroke();
      g.restore();
    }
    const toon = LOOK && LOOK.eyes, lw = Math.max(1, r * (toon ? 0.08 : 0.05));
    g.lineWidth = lw; g.strokeStyle = toon ? LOOK.outline : gold ? 'rgba(90,60,10,0.55)' : 'rgba(0,0,0,0.35)';
    g.beginPath(); g.arc(x, y, r - lw / 2, 0, TAU); g.stroke();
    g.save(); g.translate(x - r * 0.36, y - r * 0.42); g.rotate(-0.62); g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath(); g.ellipse(0, 0, r * 0.27, r * 0.15, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(x + r * 0.38, y + r * 0.4, r * 0.12, r * 0.07, -0.6, 0, TAU); g.fill();
    if (CM) {
      castEyes(g, x, CM.tag ? y - r * 0.3 : y, r, o, gold ? '#c48d1f' : silver ? '#8f9aa3' : base);
      if (CM.tag) castTag(g, x, y, r, CM.tag);
    } else if (toon) eyes(g, x, y, r, o);
    if (o.danger) {
      const k = o.danger;
      g.save(); g.shadowColor = 'rgba(255,60,45,0.95)'; g.shadowBlur = r * 0.6;
      g.lineWidth = Math.max(3, r * 0.15); g.strokeStyle = `rgba(255,74,60,${0.95 * k})`;
      g.beginPath(); g.arc(x, y, r * 1.3, 0, TAU); g.stroke(); g.restore();
      g.lineWidth = 2; g.strokeStyle = `rgba(255,90,75,${0.35 * k})`; g.beginPath(); g.arc(x, y, r * 1.62, 0, TAU); g.stroke();
    }
    if (o.crown) crown(g, x, y - r - 5, r * 0.9 * (o.crownK || 1));
    if (o.cap) prisonCap(g, x, y, r);
  }
  /** Sträflingsmütze (Gag J11): gestreifte Kappe auf dem oberen Drittel der Murmel, steht immer aufrecht. */
  function prisonCap(g, x, y, r) {
    const a0 = Math.PI * 1.13, a1 = Math.PI * 1.87, R = r * 1.05, yb = y + Math.sin(a0) * R;
    g.save();
    g.beginPath(); g.arc(x, y, R, a0, a1); g.quadraticCurveTo(x, yb + r * 0.12, x + Math.cos(a0) * R, yb); g.closePath();
    g.save(); g.clip();
    g.fillStyle = '#f4f1ea'; g.fillRect(x - R, y - R - 2, 2 * R, R);
    g.fillStyle = '#1d1d22';
    for (let i = -3; i <= 3; i += 2) g.fillRect(x + i * r * 0.2 - r * 0.1, y - R - 2, r * 0.2, R);
    g.restore();
    g.lineWidth = Math.max(1.2, r * 0.07); g.strokeStyle = '#15151a'; g.stroke();
    g.lineWidth = Math.max(2, r * 0.13); g.strokeStyle = '#2a2a30'; g.beginPath();
    g.moveTo(x + Math.cos(a0) * R, yb); g.quadraticCurveTo(x, yb + r * 0.12, x + Math.cos(a1) * R, yb); g.stroke();
    g.restore();
  }

  // ---------------------------------------------------------------- Effekte (R44, spec.fx, nur THE AVALANCHE)
  // Alles hängt nur an Zeiten aus dem Zustand und an der Hash-Funktion (Seek-Regel), nichts an der Zahl der Bilder.
  /** Schein unter der Führenden: warmer Hof und dünner Goldring. k: 0 bis 1 (blendet nach einem Führungswechsel ein,
   *  wechselt die Führung ständig, bleibt er schwach); t: Videozeit für ein langsames Atmen. */
  function leaderGlow(g, x, y, r, k, t) {
    if (!(k > 0)) return;
    const a = k * (0.88 + 0.12 * Math.sin(t * TAU * 0.8));
    const gr = g.createRadialGradient(x, y, r * 0.9, x, y, r * 2.4);
    gr.addColorStop(0, `rgba(255,210,100,${(0.5 * a).toFixed(3)})`); gr.addColorStop(0.45, `rgba(255,190,80,${(0.2 * a).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(255,180,70,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill();
    g.lineWidth = Math.max(2, r * 0.1); g.strokeStyle = `rgba(255,222,130,${(0.75 * a).toFixed(3)})`;
    g.beginPath(); g.arc(x, y, r * 1.2, 0, TAU); g.stroke();
  }
  const CONFETTI = ['#f2c43d', '#e8574a', '#4fb3a9', '#f6ecd4', '#e98bb0', '#7fa7e8', '#f08a3c'];
  function confettiPiece(g, x, y, w, h, rot, flip, col) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, flip);
    g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h);
    if (flip < 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(-w / 2, -h / 2, w, h); }
    g.restore();
  }
  /** Konfetti-Regen über das ganze Bild (Bildkoordinaten), age: Sekunden seit dem Sieg. Die Stücke starten verteilt
   *  über 7 s (am Anfang dichter) und fallen mit fester Geschwindigkeit, pendeln und drehen sich. */
  function confetti(g, W, H, age, key) {
    if (!(age >= 0)) return;
    const s = Math.min(W, H) / 1080, n = 220;                       // Hochformat: Stücke gleich groß wie quer
    for (let i = 0; i < n; i++) {
      const h1 = hash(i, key), h2 = hash(key + 3, i), h3 = hash(i + 31, key + 7), h4 = hash(key + 11, i + 5);
      const a = age - h1 * h1 * 7;
      if (a < 0) continue;
      const y = -24 * s + (0.17 + 0.15 * h2) * H * a;
      if (y > H + 24 * s) continue;
      const x = (h3 * 1.1 - 0.05) * W + Math.sin(a * (1.6 + 2.4 * h4) + 6.3 * h2) * (16 + 36 * h4) * s;
      const rot = 6.3 * h1 + a * (1.5 + 3.5 * h3) * (h2 < 0.5 ? -1 : 1), flip = Math.cos(a * (3 + 5 * h1) + 6.3 * h3);
      confettiPiece(g, x, y, (10 + 7 * h4) * s, (5 + 3 * h2) * s, rot, flip, CONFETTI[Math.floor(h4 * 977) % CONFETTI.length]);
    }
  }
  /** Konfetti-Kanone an der Ziellinie (Welt-Koordinaten): Stücke schießen nach oben und segeln mit Luftwiderstand
   *  zurück (geschlossene Formel, keine Schritte), 3,2 s. */
  function confettiBurst(g, x, y, age, key) {
    if (!(age >= 0 && age < 3.2)) return;
    const k = 2.6, G = 1100, term = G / k, e = (1 - Math.exp(-k * age)) / k, fade = age < 2.4 ? 1 : 1 - (age - 2.4) / 0.8;
    g.save(); g.globalAlpha = fade;
    for (let i = 0; i < 90; i++) {
      const h1 = hash(i + 101, key), h2 = hash(key + 19, i), h3 = hash(i + 7, key + 23);
      const ang = -PI_2 + (h1 - 0.5) * 2, sp = 900 + 900 * h2, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
      const px = x + vx * e + Math.sin(age * (2 + 3 * h3) + 6.3 * h1) * 14 * Math.min(1, age), py = y + term * age + (vy - term) * e;
      const rot = 6.3 * h3 + age * (3 + 4 * h1), flip = Math.cos(age * (4 + 5 * h2) + 6.3 * h1);
      confettiPiece(g, px, py, 13 + 6 * h3, 7 + 3 * h1, rot, flip, CONFETTI[Math.floor(h3 * 977) % CONFETTI.length]);
    }
    g.restore();
  }
  /** Kleine Effekte aus den Ereignissen der Simulation (Welt-Koordinaten wx, wy; Zeit e.t): Ring am Bumper, Funke bei
   *  harten Stößen, Staub beim Öffnen einer Schleuse, roter Ring beim Aus. Nur im Ausschnitt v. */
  function fxEvents(g, sim, v) {
    const now = sim.t, r = sim.r;
    g.save(); g.lineCap = 'round';
    for (const e of sim.events) {
      if (!e || e.wx === undefined) continue;
      const age = now - e.t;
      if (!(age >= 0 && age < 1) || e.wx < v.x0 - 200 || e.wx > v.x1 + 200 || e.wy < v.y0 - 200 || e.wy > v.y1 + 200) continue;
      if (e.type === 'bumper' && age < 0.3 && e.p > 0.2) {
        const q = age / 0.3;
        g.lineWidth = 1.5 + 3 * (1 - q); g.strokeStyle = `rgba(255,224,170,${(0.75 * (1 - q)).toFixed(3)})`;
        g.beginPath(); g.arc(e.wx, e.wy, r * (0.4 + 1.5 * q), 0, TAU); g.stroke();
      } else if ((e.type === 'hit_marble' && e.p > 0.5 || e.type === 'peg' && e.p > 0.65) && age < 0.2) {
        const q = age / 0.2, L = r * (0.35 + 0.45 * q), L0 = r * 0.25 * (1 + q), a0 = hash(e.seq, 3) * TAU;
        g.lineWidth = 2; g.strokeStyle = `rgba(255,244,214,${(0.8 * (1 - q)).toFixed(3)})`;
        for (let j = 0; j < 4; j++) {
          const a = a0 + j * PI_2, c = Math.cos(a), s = Math.sin(a);
          g.beginPath(); g.moveTo(e.wx + c * L0, e.wy + s * L0); g.lineTo(e.wx + c * L, e.wy + s * L); g.stroke();
        }
      } else if (e.type === 'gate' && e.p === 1 && age < 0.9) {
        const q = age / 0.9;
        for (let j = 0; j < 14; j++) {
          const h1 = hash(e.seq, j), h2 = hash(j + 5, e.seq), dir = j % 2 ? 1 : -1;
          const x = e.wx + dir * (40 + 260 * h1) * Math.sqrt(q), y = e.wy - 6 + 40 * h2 * q - 18 * Math.sin(q * Math.PI);
          g.fillStyle = `rgba(246,228,194,${(0.34 * (1 - q)).toFixed(3)})`;
          g.beginPath(); g.arc(x, y, r * (0.45 + 0.8 * q) * (0.6 + 0.6 * h2), 0, TAU); g.fill();
        }
      } else if (e.type === 'tramp' && age < 0.55 && e.p > 0.6 && hash(e.seq, 11) < 0.12) {
        // R7: ab und zu ein „BOING!“ über dem Trampolin (springt auf, steigt und blendet aus)
        const q = age / 0.55, k = q < 0.2 ? 0.6 + 2.5 * q : 1.1 - 0.1 * q, sz = r * 0.95 * k, rot = (hash(e.seq, 5) - 0.5) * 0.5;
        g.save(); g.translate(e.wx + (hash(e.seq, 9) - 0.5) * r, e.wy - r * 1.8 - 40 * q); g.rotate(rot); g.globalAlpha = 1 - q * q;
        g.font = `900 ${sz.toFixed(1)}px ${S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.lineWidth = sz * 0.22; g.strokeStyle = LOOK ? LOOK.outline : '#1d1830'; g.strokeText('BOING!', 0, 0);
        g.fillStyle = '#ffe14d'; g.fillText('BOING!', 0, 0); g.restore();
      } else if (e.type === 'knockout' && age < 0.5) {
        // In der Schokoladenschüssel zeigt der Spritzer das Aus (chocBack); dort kein roter Ring
        if (sim.killPits.some((p) => p.look === 'choc' && e.wx >= p.x0 - r && e.wx <= p.x1 + r && e.wy >= p.y0 - r && e.wy <= p.y1)) continue;
        const q = age / 0.5;
        g.lineWidth = 2 + 3 * (1 - q); g.strokeStyle = `rgba(255,96,78,${(0.7 * (1 - q)).toFixed(3)})`;
        g.beginPath(); g.arc(e.wx, e.wy, r * (1.1 + 1.6 * q), 0, TAU); g.stroke();
      }
    }
    g.restore();
  }
  /** Klappe: kurz aufklappende Platte unter der ausgeschiedenen Murmel. */
  function hatch(g, x, y, age, r) {
    if (age > 0.9) return;
    const k = Math.min(1, age / 0.18), fade = age < 0.6 ? 1 : 1 - (age - 0.6) / 0.3, w = r * 2.6;
    g.save(); g.globalAlpha = fade;
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.beginPath(); g.ellipse(x, y, w / 2, r * 0.32, 0, 0, TAU); g.fill();
    hazard(g, x - w / 2 - 6, y - 4, 6, 8); hazard(g, x + w / 2, y - 4, 6, 8);
    for (const s of [-1, 1]) {
      g.save(); g.translate(x + s * w / 2, y); g.rotate(s * k * 1.25);
      g.fillStyle = S.metal.base; g.fillRect(s > 0 ? -w / 2 : 0, -3, w / 2, 6);
      g.restore();
    }
    g.restore();
  }
  /** Spur hinter einer schnellen Murmel: Geisterbilder entgegen der Geschwindigkeit (nur aus dem Zustand). k = Tempo
   *  des Videos (Zeitlupe kürzt die Spur). */
  function trail(g, x, y, vx, vy, r, color, k) {
    const v = Math.hypot(vx, vy), a0 = Math.min(1, (v - 260) / 420);
    if (a0 <= 0) return;
    for (let i = 4; i >= 1; i--) {
      const f = i * 0.017 * k;
      g.fillStyle = alpha(color, (0.2 * a0 * (1 - i / 5)).toFixed(3));
      g.beginPath(); g.arc(x - vx * f, y - vy * f, r * (1 - i * 0.07), 0, TAU); g.fill();
    }
  }
  /** Rütteln unter einer festgefahrenen Murmel: kurze Striche links und rechts der Auflage (0,45 s). */
  function shake(g, x, y, age, r) {
    if (age < 0 || age > 0.45) return;
    const a = 1 - age / 0.45, j = Math.sin(age * TAU * 14) * 2.2;
    g.save(); g.lineCap = 'round'; g.lineWidth = 2.4; g.strokeStyle = `rgba(255,236,196,${(0.85 * a).toFixed(3)})`;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const bx = x + s * (r * 0.9 + i * 6) + j, by = y - 3 - i * 6;
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 8, by - 5); g.stroke();
    }
    g.restore();
  }
  /** Glitzern an der Ziellinie, 0,7 s nach einem Zieldurchgang: kleine vierzackige Sterne, Lage aus der Hash-Funktion. */
  function glitter(g, f, age, id) {
    if (!(age >= 0 && age < 0.7)) return;
    const a = 1 - age / 0.7, x0 = (f.ax + f.bx) / 2, y0 = Math.max(f.ay, f.by), h = Math.abs(f.by - f.ay);
    g.save(); g.fillStyle = `rgba(255,240,190,${(0.9 * a).toFixed(3)})`;
    for (let k = 0; k < 6; k++) {
      const u = hash(id, k), v = hash(k + 17, id), x = x0 + (u - 0.5) * 70, y = y0 - v * h * 0.9 - age * 30 * v, s = (3 + 5 * u) * (0.4 + a * 0.6);
      g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.28, y - s * 0.28); g.lineTo(x + s, y); g.lineTo(x + s * 0.28, y + s * 0.28);
      g.lineTo(x, y + s); g.lineTo(x - s * 0.28, y + s * 0.28); g.lineTo(x - s, y); g.lineTo(x - s * 0.28, y - s * 0.28); g.closePath(); g.fill();
    }
    g.restore();
  }
  function finishLine(g, f, T) {
    const dx = f.bx - f.ax, dy = f.by - f.ay, len = Math.hypot(dx, dy), n = Math.max(2, Math.round(len / (T * 0.8)));
    g.save(); g.translate(f.ax, f.ay); g.rotate(Math.atan2(dy, dx));
    const sq = len / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(20,20,20,0.85)' : 'rgba(246,246,246,0.85)'; g.fillRect(i * sq, -sq + j * sq, sq, sq); }
    g.restore();
  }
  function outTube(g, sim, x, yTop, yBottom, w) {
    const r = sim.r, T = S.tube, all = sim.outList.map((i) => sim.roster[i]);
    // Mehr als 20 Murmeln (R44, THE AVALANCHE): Passen nicht alle in die Röhre, stehen die zuletzt Ausgeschiedenen drin
    // und darüber +N für die übrigen. Die alten Level (höchstens 20) zeichnen wie bisher.
    const cap = Math.floor((yBottom - yTop - 16) / (2 * r + 3)), hid = sim.roster.length > 20 ? Math.max(0, all.length - cap) : 0;
    const names = all.slice(hid);
    // Liga quer (R50, hudLand): dunkles Feld hinter Röhre und Namen, Schrift mit Rand (auf Schnee sonst kaum lesbar);
    // Murmeln des Kaders mit Muster und Gesicht. Level ohne Kader (kein m.cm) zeichnen wie bisher.
    const ll = !!(sim.level && sim.level.hudLand === 'liga');
    if (ll && names.length) {
      const yb = yBottom - 8 - r - (names.length - 1) * (2 * r + 3) - r - 10;
      g.fillStyle = 'rgba(10,24,44,0.38)'; g.beginPath(); g.roundRect(x - w / 2 - 150, yb, 150 + w / 2, yBottom - yb, 18); g.fill();
    }
    g.beginPath(); g.roundRect(x - w / 2, yTop, w, yBottom - yTop, w / 2); g.fillStyle = ll ? 'rgba(20,40,70,0.45)' : T.glass; g.fill();
    names.forEach((m, i) => {
      const y = yBottom - 8 - r - i * (2 * r + 3);
      marble(g, x, y, r, m.name, m.color, hash(i + hid, 9) * TAU, { noShadow: true, band: m.band, cm: m.cm, mood: m.cm ? 'out' : '' });
      text(g, m.name, x - w / 2 - 14, y + 8, 21, { align: 'right', color: ll ? '#f4f8ff' : S.sub, weight: 800, spacing: 1, outline: ll });
    });
    g.lineWidth = 2.5; g.strokeStyle = T.edge; g.beginPath(); g.roundRect(x - w / 2, yTop, w, yBottom - yTop, w / 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.roundRect(x - w / 2 + 8, yTop + 18, 6, yBottom - yTop - 36, 3); g.fill();
    for (const y of [yTop - 9, yBottom - 9]) { g.fillStyle = T.cap; g.beginPath(); g.roundRect(x - w / 2 - 6, y, w + 12, 18, 6); g.fill(); }
    text(g, 'OUT', x, yTop - 24, 30, { align: 'center', weight: 900, spacing: 2, outline: ll });
    if (hid) text(g, `+${hid}`, x, yTop - 60, 26, { align: 'center', weight: 900, spacing: 1, color: ll ? '#f4f8ff' : S.sub, outline: ll });
  }

  EBS.KnockoutArt = { S, WORLDS, LOOKS, useLook, hash, tramp, trampSquash, text, background, hazard, killPit, jailBack, jailFront, lamp, stroke, metalBar, paintStatic, paintFront, drawTrack, drawElement, marble, crown, leaderGlow, confetti, confettiBurst, fxEvents, comicWords, phew, hatch, trail, shake, glitter, finishLine, outTube, woodShapes, metalShapes, hubDot, alpha, mixA,
    levelBackground, levelDepth, levelFar, dotPattern, scaffold, pit, peg, sign, hole, clawFront, cupsFront, doorFront, iceFront, huntMark, huntAt, stormArt, stormMark, stormEdge, STORM,
    PAPER, paperSheet, paperDesk, paperElement, sparkList, sparkFlight, sparkHead, paperSpring, burnArt, burnFront, burnMark, burnTop,
    NEON, neonStage, neonElement, neonExit, lavaWave, lavaHeat, lavaArt, lavaBombs, lavaFlight, lavaFront, lavaMark, bombHead, lavaEvents, lavaEvFront, EVC, lavaCapsule, capAura, capColor: (what) => EVC[['BOOST', 'TURBO', 'ROCKET'].indexOf(what)] || null };
})(typeof window !== 'undefined' ? window : globalThis);
