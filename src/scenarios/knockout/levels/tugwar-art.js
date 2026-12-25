/* Marble Knockout · TUG OF WAR: CATS VS DOGS, Zeichnung (levels/tugwar.js, 28.12.2026).
 *
 * Heller Turnierplatz, schräg geteilt wie ein Duell-Bild: oben rechts das warme Feld der Katzen, unten links das kühle
 * der Hunde, dazwischen der Schlammgraben mit dem Schwein als Schiedsrichter. Das Level zeichnet seine Figuren selbst
 * (ownMarbles): Murmeln mit Ohren, Schnauze, Schwanz und Pfoten am Seil. Zum Schluss schüttelt sich die Verliererin,
 * der Schlamm landet auf der Linse und deckt das Bild zu (der Sprung an den Anfang fällt so nicht auf).
 * Liest nur Zustand, Meldungen und Zeit (Seek-Regel); Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#2b1a24', MUD = '#85502b', MUD2 = '#55301a', MUD3 = '#a86c3e', CREAM = '#fff4e2';
  const WARM = '#ff8a1f', COOL = '#2f86f0', PAD = 40;
  const CHONK = { name: 'CHONK', color: '#fff0dc', cm: { name: 'CHONK', color: '#fff0dc' } }, TANK = { name: 'TANK', color: '#8ba3cc', cm: { name: 'TANK', color: '#8ba3cc' } };
  const BEAN = { name: 'BEAN', color: '#ffd2a6', cm: { name: 'BEAN', color: '#ffd2a6' } }, PIP = { name: 'PIP', color: '#ffc861', cm: { name: 'PIP', color: '#ffc861' } };
  let A = null, still = null;                                              // still: festes Bild (Platz), hängt nur am Maßstab
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);
  const X = () => EBS.KnockoutTugwar;
  const elOf = (sim) => sim.stage.elements.find((e) => e.type === 'tugwar');
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const noteOf = (sim, what, from = 0) => sim.notes.filter((n) => n.kind === 'tug' && n.what === what && n.t >= from && n.t <= sim.t).pop() || null;
  const since = (sim, what) => { const n = noteOf(sim, what); return n ? sim.t - n.t : 99; };

  function shape(g, fill, w, draw, line = OUT) { g.beginPath(); draw(g); if (w) { g.lineWidth = w; g.strokeStyle = line; g.lineJoin = 'round'; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }
  function blob(g, x, y, r, wob, seed, sy = 1, n = 11) {
    const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (1 - wob / 2 + wob * H(seed, i)); p.push([x + q * Math.cos(a), y + q * sy * Math.sin(a)]); }
    g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const b = p[(i + 1) % n]; g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + b[0]) / 2, (p[i][1] + b[1]) / 2); } g.closePath();
  }
  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.mudfield = { S: { vignette: 'rgba(60,20,10,0.10)', marbleShadow: 'rgba(70,40,40,0.35)' }, depth: [[0, '#ffd9a0'], [1, '#a9d8fb']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {} };
    A.LOOKS.mudfieldHoch = A.LOOKS.mudfield;
  }
  const local = (g) => { const { AX } = X(); g.translate(AX.cx, AX.cy); g.rotate(AX.a); };

  // ------------------------------------------------------------------ festes Bild: Platz, Schrift, Graben, Zäune
  /** Rand des Grabens an der Stelle q: side −1 Katzen, 1 Hunde. */
  const edge = (q, side) => side * (X().PIT + 7 * Math.sin(q * 0.021 + side) + 5 * Math.sin(q * 0.047 + 2 * side));
  function paw(g, x, y, r, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, r * 0.35, r * 0.62, r * 0.5, 0, 0, TAU); g.fill(); for (const [px, py] of [[-0.68, -0.2], [-0.26, -0.58], [0.26, -0.58], [0.68, -0.2]]) { g.beginPath(); g.ellipse(px * r, py * r, r * 0.2, r * 0.27, px * 0.5, 0, TAU); g.fill(); } g.restore(); }
  function bone(g, x, y, r, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.fillRect(-r, -r * 0.24, 2 * r, r * 0.48); for (const [px, py] of [[-1, -0.3], [-1, 0.3], [1, -0.3], [1, 0.3]]) { g.beginPath(); g.arc(px * r, py * r, r * 0.36, 0, TAU); g.fill(); } g.restore(); }
  function fish(g, x, y, r, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, r, r * 0.46, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.5, -r * 0.5); g.lineTo(r * 1.5, r * 0.5); g.closePath(); g.fill(); g.restore(); }
  function ground(g) {
    g.save(); local(g);
    for (const s of [-1, 1]) {
      const col = s < 0 ? ['#ffe2b0', '#ffd597'] : ['#c6e8ff', '#aedbfb'];
      for (let i = 0; i < 16; i++) { g.fillStyle = col[i % 2]; const y = s * (i * 96); g.fillRect(-1300, Math.min(y, y + s * 97), 2600, 97.5); }
      const q = g.createLinearGradient(0, s * 260, 0, s * 1150); q.addColorStop(0, s < 0 ? 'rgba(255,128,40,0)' : 'rgba(30,110,235,0)'); q.addColorStop(1, s < 0 ? 'rgba(255,112,40,0.62)' : 'rgba(30,100,235,0.6)'); g.fillStyle = q; g.fillRect(-1300, s < 0 ? -1500 : 0, 2600, 1500);
      const ic = s < 0 ? 'rgba(236,132,40,0.2)' : 'rgba(40,120,220,0.2)';
      for (let i = 0; i < 26; i++) { const x = -620 + 1240 * H(i, 40 + s), y = s * (300 + 620 * H(i, 50 + s)); if (Math.abs(x) < 190) continue; if (i % 2) paw(g, x, y, 26, TAU * H(i, 60), ic); else (s < 0 ? fish : bone)(g, x, y, 26, TAU * H(i, 61), ic); }
      // Bahn des Seils: getretener Boden
      g.fillStyle = s < 0 ? 'rgba(200,120,50,0.13)' : 'rgba(40,100,180,0.12)'; g.beginPath(); g.roundRect(-150, s < 0 ? -1000 : 90, 300, 910, 60); g.fill();
      // Name des Teams, auf den Platz gemalt
      g.save(); g.translate(s * 262, s * 178); g.font = `900 98px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = s < 0 ? WARM : COOL; g.strokeText(s < 0 ? 'CATS' : 'DOGS', 0, 6); g.fillStyle = '#ffffff'; g.fillText(s < 0 ? 'CATS' : 'DOGS', 0, 6); g.restore();
    }
    // Graben: feuchter Saum, aufgeworfene Erdkante, innen die Wand mit Tropfnasen, dann dicker glänzender Schlamm
    const band = (o0, o1) => { g.beginPath(); for (let q = -1300; q <= 1300; q += 20) g[q === -1300 ? 'moveTo' : 'lineTo'](q, edge(q, -1) + o0); for (let q = 1300; q >= -1300; q -= 20) g.lineTo(q, edge(q, 1) + o1); g.closePath(); };
    const lin = (s, o) => { g.beginPath(); for (let q = -1300; q <= 1300; q += 20) g[q === -1300 ? 'moveTo' : 'lineTo'](q, edge(q, s) + o); };
    g.save(); g.filter = 'blur(9px)'; band(-40, 44); g.fillStyle = 'rgba(120,66,34,0.42)'; g.fill(); g.restore();
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, q = -760 + 1520 * H(i, 31), y = edge(q, s) + s * (30 + 34 * H(i, 32)), r = 5 + 12 * H(i, 33); shape(g, 'rgba(110,64,34,0.55)', 0, (z) => blob(z, q, y, r, 0.5, i, 0.7)); }
    // Grasbüschel in der Farbe des Platzes
    for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, q = -780 + 26 * i + 14 * H(i, 34), y = edge(q, s) + s * 20; if (H(i, 35) < 0.34) continue; for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.32 + 0.3 * (H(i, j) - 0.5), l = 22 + 20 * H(i, j + 7); lick(g, q + j * 6 - 12, y + 6, q + j * 6 - 12 + l * Math.sin(a), y + 6 - l * Math.cos(a), 9, s < 0 ? ['#e08a2a', '#f3a845', '#c56f1c'][j % 3] : ['#3a86d8', '#62a8ee', '#2a6cb8'][j % 3]); } }
    const rim = g.createLinearGradient(0, -130, 0, 130); rim.addColorStop(0, '#dba468'); rim.addColorStop(0.16, '#b57a45'); rim.addColorStop(0.84, '#d79d62'); rim.addColorStop(1, '#8a5730'); band(-20, 22); g.fillStyle = rim; g.fill(); g.lineWidth = 7; g.strokeStyle = '#4a2716'; g.stroke();
    g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,232,196,0.75)'; lin(-1, -13); g.stroke(); lin(1, 8); g.stroke();
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, q = -770 + 1540 * H(i, 41), y = edge(q, s) + s * (8 + 6 * H(i, 42)), r = 5 + 7 * H(i, 43), c = ['#c9b7a4', '#a8917c', '#e2d3c0'][i % 3]; shape(g, c, 4, (z) => blob(z, q, y, r, 0.3, i, 0.8, 7), '#4a2716'); shape(g, 'rgba(255,255,255,0.65)', 0, ell(q - r * 0.3, y - r * 0.35, r * 0.35, r * 0.2)); }
    band(0, 0); g.fillStyle = '#4b2815'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#33190e'; g.stroke();
    g.save(); band(2, -2); g.clip(); band(24, -2); const m = g.createLinearGradient(0, -76, 0, 104); m.addColorStop(0, '#5a3119'); m.addColorStop(0.3, '#7d4826'); m.addColorStop(0.72, '#93592f'); m.addColorStop(1, '#6a3c1e'); g.fillStyle = m; g.fill();
    // Tropfnasen, die von der Kante in den Graben laufen
    for (let i = 0; i < 17; i++) { const q = -770 + 95 * i + 62 * H(i, 44), y = edge(q, -1), w = 24 + 26 * H(i, 45), l = 10 + 40 * H(i, 46) ** 2; shape(g, '#b0713f', 0, (z) => { z.moveTo(q - w, y - 2); z.quadraticCurveTo(q - w * 0.5, y + 2, q - w * 0.45, y + l); z.arc(q, y + l, w * 0.45, Math.PI, 0, true); z.quadraticCurveTo(q + w * 0.5, y + 2, q + w, y - 2); z.closePath(); }); shape(g, 'rgba(255,230,196,0.8)', 0, ell(q - w * 0.14, y + l * 0.72, w * 0.11, l * 0.24)); }
    // weiche Wülste und Schlieren
    for (let i = 0; i < 30; i++) { const q = -760 + 1520 * H(i, 7), s = -34 + 112 * H(i, 8), r = 40 + 66 * H(i, 9); g.save(); g.filter = 'blur(7px)'; shape(g, i % 2 ? 'rgba(70,36,18,0.5)' : 'rgba(186,122,72,0.42)', 0, (z) => blob(z, q, s, r, 0.3, i, 0.3)); g.restore(); }
    for (let i = 0; i < 16; i++) { const q = -760 + 100 * i + 40 * H(i, 47), s = -30 + 96 * H(i, 48), w = 50 + 60 * H(i, 49), b = 10 + 12 * H(i, 50); g.lineWidth = 9; g.strokeStyle = 'rgba(74,38,18,0.55)'; g.beginPath(); g.moveTo(q - w, s + b * 0.4); g.bezierCurveTo(q - w * 0.4, s - b, q + w * 0.3, s + b, q + w, s - b * 0.3); g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(222,164,110,0.7)'; g.beginPath(); g.moveTo(q - w, s + b * 0.4 + 7); g.bezierCurveTo(q - w * 0.4, s - b + 7, q + w * 0.3, s + b + 7, q + w, s - b * 0.3 + 7); g.stroke(); }
    // Klumpen am vorderen Rand
    for (let i = 0; i < 38; i++) { const q = -770 + 41 * i + 18 * H(i, 51), r = 15 + 18 * H(i, 52), y = edge(q, 1) - 6 + 6 * H(i, 53), c = g.createRadialGradient(q - r * 0.3, y - r * 0.4, 1, q, y, r * 1.3); c.addColorStop(0, '#c48854'); c.addColorStop(0.5, '#8f552d'); c.addColorStop(1, '#5a3119'); shape(g, c, 0, (z) => blob(z, q, y, r, 0.25, i, 0.7)); shape(g, 'rgba(255,240,218,0.85)', 0, ell(q - r * 0.3, y - r * 0.34, r * 0.26, r * 0.11, -0.4)); }
    g.restore();
    // Fundstück: Fischgräte
    g.save(); g.translate(452, -26); g.rotate(-0.5); g.lineCap = 'round'; for (const [w, c] of [[17, '#4a2716'], [8, '#fff1dc']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); for (const x of [-18, -2, 14]) { g.moveTo(x - 5, -15); g.lineTo(x, 0); g.lineTo(x - 5, 15); } g.moveTo(48, -15); g.lineTo(34, 0); g.lineTo(48, 15); g.stroke(); } shape(g, '#fff1dc', 6, (z) => { z.moveTo(-62, 0); z.quadraticCurveTo(-52, -22, -30, -17); z.lineTo(-30, 17); z.quadraticCurveTo(-52, 22, -62, 0); z.closePath(); }, '#4a2716'); shape(g, '#4a2716', 0, ell(-44, -4, 5, 5)); g.restore();
    // Zäune vor den Fans
    for (const s of [-1, 1]) {
      const x = -s * 212, y0 = s * 236, y1 = s * 760, c = s < 0 ? WARM : COOL;
      g.strokeStyle = 'rgba(70,40,40,0.25)'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 8, y0 + 12); g.lineTo(x + 8, y1); g.stroke();
      for (const [w, k] of [[30, OUT], [18, '#ffffff']]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); }
      g.strokeStyle = c; g.lineWidth = 18; g.lineCap = 'butt'; for (let i = 0; i < 7; i++) { const a = y0 + s * (18 + i * 74); g.beginPath(); g.moveTo(x, a); g.lineTo(x, a + s * 37); g.stroke(); }
    }
    g.restore();
  }
  /** Festes Bild einmal je Maßstab, mit Rand für das Wackeln; bei Stummel-Kontexten (Tests) direkt. */
  function stillImage(g) {
    const m = g.getTransform ? g.getTransform() : null, k = m && typeof m.a === 'number' ? m.a : 0;
    if (!(k > 0)) { ground(g); return; }
    if (!still || still.k !== k) { const c = document.createElement('canvas'); c.width = Math.ceil((1080 + 2 * PAD) * k); c.height = Math.ceil((1920 + 2 * PAD) * k); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, PAD * k, PAD * k); ground(q); still = { k, c }; }
    g.drawImage(still.c, -PAD, -PAD, still.c.width / k, still.c.height / k);
  }

  // ------------------------------------------------------------------ Figuren
  /** Rassen: Ohren, Fellzeichnung, Augenfarbe, Zubehör. Farbe = Team, Umriss und Gesicht = Charakter. */
  const BREED = {
    RUBY: { ear: 'cat', notch: true, coat: 'tux', iris: '#ffc21f', brow: 1.35, scar: true, tail: 'thin', plaster: true },          // Straßenkater
    EMBER: { ear: 'cat', coat: 'tabby', iris: '#58c43a', brow: 1, tail: 'thin', collar: '#18a0a8', bell: true },                    // Tigerkatze
    SUNNY: { ear: 'round', coat: 'leo', iris: '#8a5a1c', brow: 0.9, tail: 'thin', shades: true },                                     // kleiner Leopard
    ROSIE: { ear: 'cat', coat: 'persian', iris: '#3f9df0', brow: 0.8, tail: 'fluff', tufts: true, lash: true, bow: '#ff2f6a' },     // Perser
    COBALT: { ear: 'husky', coat: 'husky', iris: '#5fd4ff', brow: 1.2, tail: 'fluff', tufts: true, collar: '#e8344a' },             // Husky
    AQUA: { ear: 'poodle', coat: 'plain', iris: '#7a4fd0', brow: 0.8, tail: 'pom', lash: true, collar: '#ff7ab8' },                 // Pudel
    MINT: { ear: 'pug', coat: 'pug', iris: '#5a3a20', brow: 0.7, tail: 'curl', eye: 1.14, tongue: true },                            // Mops
    FERN: { ear: 'hound', coat: 'beagle', iris: '#8a5a1c', brow: 1, tail: 'thin', cap: '#e8344a' },                                  // Jagdhund mit Kappe
    CHONK: { ear: 'cat', coat: 'calico', cheeks: true, iris: '#58c43a', brow: 1.4, tail: 'fluff', tufts: true, collar: '#d8283c', tag: 'fish' },    // Riesenkater
    TANK: { ear: 'bull', coat: 'bull', iris: '#8a5a1c', brow: 1.5, tail: 'curl', collar: '#2b2430', spikes: true, under: true },     // Bulldogge
    BEAN: { ear: 'cat', coat: 'kitten', iris: '#3f9df0', brow: 0.9, tail: 'thin', eye: 1.2, tufts: true },                           // Kätzchen
    PIP: { ear: 'chi', coat: 'chi', iris: '#5a3a20', brow: 0.9, tail: 'curl', eye: 1.24 },                                            // Chihuahua
  };
  const CATB = ['RUBY', 'EMBER', 'SUNNY', 'ROSIE'], DOGB = ['COBALT', 'AQUA', 'MINT', 'FERN'];
  const INK = '#24111f', FUR = '#fff3e2';
  const ell = (x, y, a, b, rot = 0) => (z) => z.ellipse(x, y, a, b, rot, 0, TAU);
  /** Linie, die spitz zuläuft (Fellstrich). */
  function lick(g, x0, y0, x1, y1, w, col) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; g.fillStyle = col; g.beginPath(); g.moveTo(x0 + nx, y0 + ny); g.quadraticCurveTo((x0 + x1) / 2 + nx * 0.9, (y0 + y1) / 2 + ny * 0.9, x1, y1); g.quadraticCurveTo((x0 + x1) / 2 - nx * 0.9, (y0 + y1) / 2 - ny * 0.9, x0 - nx, y0 - ny); g.closePath(); g.fill(); }
  function ball(g, r, base) {
    const c = g.createRadialGradient(-r * 0.34, -r * 0.44, r * 0.05, 0, 0, r * 1.03); c.addColorStop(0, mix(base, '#ffffff', 0.5)); c.addColorStop(0.34, mix(base, '#ffffff', 0.1)); c.addColorStop(0.8, mix(base, '#7a1f3a', 0.1)); c.addColorStop(1, mix(base, '#4a1038', 0.3));
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  }
  /** Glanz und Rand der Kugel, nach dem Fell: So bleibt jede Figur eine Glasmurmel. */
  function gloss(g, r, base, line) {
    g.lineCap = 'round'; g.lineWidth = r * 0.09; g.strokeStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(0, 0, r * 0.84, Math.PI * 0.1, Math.PI * 0.42); g.stroke();
    const c = g.createLinearGradient(0, -r, 0, -r * 0.2); c.addColorStop(0, 'rgba(255,255,255,0.34)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.beginPath(); g.ellipse(0, -r * 0.52, r * 0.72, r * 0.42, 0, 0, TAU); g.fill();
    g.lineWidth = r * 0.085; g.strokeStyle = line; g.beginPath(); g.arc(0, 0, r - r * 0.04, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.ellipse(-r * 0.5, -r * 0.6, r * 0.16, r * 0.075, -0.72, 0, TAU); g.fill(); g.beginPath(); g.arc(-r * 0.7, -r * 0.4, r * 0.045, 0, TAU); g.fill();
  }
  /** Fellzeichnung auf der Kugel (vor Glanz und Gesicht). */
  function coat(g, r, B, base, light, dark) {
    const P = (col, f) => shape(g, col, 0, f);
    if (B.coat === 'tux') { P(light, (z) => { z.moveTo(-r * 0.72, r * 0.9); z.quadraticCurveTo(-r * 0.6, r * 0.12, -r * 0.16, r * 0.1); z.quadraticCurveTo(0, -r * 0.42, r * 0.16, r * 0.1); z.quadraticCurveTo(r * 0.6, r * 0.12, r * 0.72, r * 0.9); z.closePath(); }); for (const [x, l] of [[0, 0.4], [-0.24, 0.28], [0.24, 0.28]]) lick(g, x * r, -r, x * r * 0.8, -r * (1 - l), r * 0.15, dark); }
    if (B.coat === 'tabby' || B.coat === 'chonk') {
      P(light, ell(0, r * 0.62, r * 0.56, r * 0.42)); for (const [x, l] of [[0, 0.5], [-0.26, 0.38], [0.26, 0.38], [-0.5, 0.24], [0.5, 0.24]]) lick(g, x * r, -r * Math.sqrt(1 - x * x), x * r * 0.72, -r * (1 - l), r * 0.17, dark);
      for (const s of [-1, 1]) for (const [y, l] of [[0.02, 0.32], [0.26, 0.36], [0.5, 0.26]]) lick(g, s * r * Math.sqrt(1 - y * y), y * r, s * r * (0.98 - l), y * r + r * 0.05, r * 0.14, dark);
      if (B.coat === 'chonk') P(light, ell(0, -r * 0.02, r * 0.1, r * 0.3)); }
    if (B.coat === 'calico') { P('#ff9a35', ell(-r * 0.52, -r * 0.44, r * 0.56, r * 0.6, 0.5)); P('#4a3444', ell(r * 0.66, -r * 0.56, r * 0.46, r * 0.5, -0.5)); P('#ff9a35', ell(r * 0.86, r * 0.42, r * 0.34, r * 0.4)); P('#4a3444', ell(-r * 0.92, r * 0.5, r * 0.26, r * 0.36)); g.strokeStyle = 'rgba(120,60,60,0.35)'; g.lineWidth = r * 0.05; g.lineCap = 'round'; g.beginPath(); g.arc(0, r * 0.36, r * 0.5, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    if (B.coat === 'leo') { P(light, ell(0, r * 0.62, r * 0.52, r * 0.4)); for (const [x, y, q] of [[-0.18, -0.74, 0.11], [0.2, -0.8, 0.1], [0.5, -0.56, 0.11], [-0.54, -0.52, 0.1], [-0.8, -0.12, 0.1], [0.82, -0.14, 0.11], [-0.78, 0.26, 0.1], [0.78, 0.24, 0.09], [0.02, -0.52, 0.08]]) { P(dark, ell(x * r, y * r, q * r * 1.25, q * r)); P(mix(base, '#b8501a', 0.4), ell(x * r + r * 0.012, y * r + r * 0.01, q * r * 0.62, q * r * 0.46)); } }
    if (B.coat === 'persian') { P(light, ell(0, r * 0.34, r * 0.66, r * 0.56)); for (const x of [-0.3, -0.1, 0.1, 0.3]) lick(g, x * r, -r * 0.96, x * r * 1.5, -r * 0.42, r * 0.2, mix(base, '#ffffff', 0.35)); }
    if (B.coat === 'husky') { P(light, (z) => { z.moveTo(-r, r * 0.02); z.bezierCurveTo(-r * 0.86, -r * 0.5, -r * 0.3, -r * 0.62, -r * 0.12, -r * 0.12); z.lineTo(0, -r * 0.62); z.lineTo(r * 0.12, -r * 0.12); z.bezierCurveTo(r * 0.3, -r * 0.62, r * 0.86, -r * 0.5, r, r * 0.02); z.lineTo(r, r); z.lineTo(-r, r); z.closePath(); }); for (const s of [-1, 1]) lick(g, s * r, r * 0.1, s * r * 0.62, r * 0.34, r * 0.16, base); }
    if (B.coat === 'pug') { P(mix(base, '#1c2a2a', 0.62), ell(0, r * 0.42, r * 0.5, r * 0.42)); for (const s of [-1, 1]) P(mix(base, '#1c2a2a', 0.45), ell(s * r * 0.36, -r * 0.08, r * 0.36, r * 0.36)); g.lineCap = 'round'; g.strokeStyle = dark; g.lineWidth = r * 0.065; for (const y of [-0.6, -0.74]) { g.beginPath(); g.moveTo(-r * 0.24, y * r); g.quadraticCurveTo(0, y * r + r * 0.14, r * 0.24, y * r); g.stroke(); } }
    if (B.coat === 'beagle') { P(light, (z) => { z.moveTo(-r * 0.13, -r); z.quadraticCurveTo(-r * 0.12, -r * 0.2, -r * 0.62, r * 0.36); z.lineTo(-r * 0.5, r); z.lineTo(r * 0.5, r); z.lineTo(r * 0.62, r * 0.36); z.quadraticCurveTo(r * 0.12, -r * 0.2, r * 0.13, -r); z.closePath(); }); P(mix(dark, '#10241a', 0.25), ell(r * 0.42, -r * 0.16, r * 0.4, r * 0.46, 0.2)); }
    if (B.coat === 'bull') { P(light, ell(0, r * 0.5, r * 0.74, r * 0.52)); P(light, ell(0, -r * 0.4, r * 0.12, r * 0.6)); P(dark, ell(-r * 0.44, -r * 0.2, r * 0.38, r * 0.42)); }
    if (B.coat === 'kitten') { P(mix(base, '#8f7f96', 0.62), ell(r * 0.46, -r * 0.34, r * 0.5, r * 0.56, 0.3)); P(light, ell(0, r * 0.6, r * 0.5, r * 0.4)); }
    if (B.coat === 'chi') { P(light, ell(0, r * 0.5, r * 0.58, r * 0.5)); P(light, ell(0, -r * 0.5, r * 0.14, r * 0.5)); }
  }
  function earsBack(g, r, B, o, base, dark, line) {
    const lw = r * 0.085, pull = o.pull || 0, flop = o.flop || 0, sad = o.sad || 0, inner = o.muddy ? '#5a351d' : '#ff9db4', tone = (() => { const c = g.createLinearGradient(0, -r * 1.5, 0, -r * 0.6); c.addColorStop(0, mix(base, '#2a0a30', 0.16)); c.addColorStop(1, mix(base, '#ffffff', 0.12)); return c; })();
    if (B.ear === 'cat' || B.ear === 'husky' || B.ear === 'chi') for (const s of [-1, 1]) {
      const chi = B.ear === 'chi', h = chi ? 1.62 : B.ear === 'husky' ? 1.6 : 1.55, w = chi ? 0.5 : 0.42;
      const own = B.coat === 'calico' && !o.muddy ? (s < 0 ? '#ff9a35' : '#5a4252') : null;
      g.save(); g.rotate(s * ((chi ? 0.86 : B.ear === 'husky' ? 0.54 : 0.62) + 0.14 * pull + 0.5 * sad + 0.1 * flop));
      shape(g, own || tone, lw, (z) => { z.moveTo(-r * w, -r * 0.74); z.quadraticCurveTo(-r * (w * 0.7), -r * (h - 0.28), s * r * 0.1, -r * h); if (B.notch && s < 0) { z.lineTo(r * 0.12, -r * (h - 0.3)); z.lineTo(r * 0.02, -r * (h - 0.4)); z.lineTo(r * 0.24, -r * (h - 0.46)); } z.quadraticCurveTo(r * (w * 0.75), -r * (h - 0.32), r * w, -r * 0.74); z.closePath(); }, line);
      shape(g, B.ear === 'husky' ? '#e9f2ff' : inner, 0, (z) => { z.moveTo(-r * w * 0.52, -r * 0.88); z.quadraticCurveTo(-r * w * 0.36, -r * (h - 0.34), s * r * 0.06, -r * (h - 0.2)); z.quadraticCurveTo(r * w * 0.42, -r * (h - 0.36), r * w * 0.56, -r * 0.88); z.closePath(); });
      if (!B.notch && !o.lite) for (const k of [-0.12, 0.06]) lick(g, k * r, -r * 0.84, (k + s * 0.05) * r, -r * (h - 0.42), r * 0.1, mix(base, '#ffffff', 0.65)); g.restore();
    }
    if (B.ear === 'round') for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.72 + 0.12 * pull + 0.4 * sad)); shape(g, tone, lw, ell(0, -r * 1.06, r * 0.36, r * 0.34), line); shape(g, o.muddy ? '#5a351d' : '#7a3f1a', 0, ell(0, -r * 1.05, r * 0.2, r * 0.19)); g.restore(); }
    if (B.ear === 'poodle') { const c = mix(base, '#ffffff', 0.34); const P = [[-0.34, -0.98, 0.34], [0.34, -0.98, 0.34], [0, -1.22, 0.42]]; for (const w of [lw, 0]) for (const [x, y, q] of P) shape(g, c, w, ell(x * r, y * r - r * 0.05 * flop, q * r, q * r), line); g.strokeStyle = mix(base, '#ffffff', 0.7); g.lineWidth = r * 0.06; g.lineCap = 'round'; for (const [x, y] of [[-0.1, -1.36], [0.2, -1.18], [-0.38, -1.06], [0.44, -1.0]]) { g.beginPath(); g.arc(x * r, y * r, r * 0.12, Math.PI * 0.9, Math.PI * 1.9); g.stroke(); } }
    if (B.tufts) { const c = mix(base, '#ffffff', B.coat === 'husky' ? 0.75 : 0.22); for (const s of [-1, 1]) shape(g, c, lw, (z) => { z.moveTo(s * r * 0.8, -r * 0.3); z.lineTo(s * r * 1.2, -r * 0.02); z.lineTo(s * r * 1.02, r * 0.08); z.lineTo(s * r * 1.26, r * 0.34); z.lineTo(s * r * 0.98, r * 0.36); z.lineTo(s * r * 1.08, r * 0.66); z.lineTo(s * r * 0.6, r * 0.7); z.closePath(); }, line); }
  }
  function earsFront(g, r, B, o, base, dark, line) {
    const lw = r * 0.085, pull = o.pull || 0, flop = o.flop || 0, sad = o.sad || 0, sway = 0.06 * Math.sin(o.t * 9 + (o.id || 0));
    if (B.ear === 'hound') for (const s of [-1, 1]) { g.save(); g.translate(s * r * 0.66, -r * 0.66); g.rotate(s * (-0.1 - 0.42 * pull - 0.95 * flop + 0.2 * sad) + sway); const c = g.createLinearGradient(0, 0, 0, r * 1.4); c.addColorStop(0, mix(dark, base, 0.4)); c.addColorStop(1, dark); shape(g, c, lw, (z) => { z.moveTo(-s * r * 0.24, -r * 0.08); z.quadraticCurveTo(s * r * 0.24, -r * 0.36, s * r * 0.52, r * 0.1); z.bezierCurveTo(s * r * 0.86, r * 0.62, s * r * 0.8, r * 1.4, s * r * 0.42, r * 1.36); z.bezierCurveTo(s * r * 0.08, r * 1.3, s * r * 0.22, r * 0.5, -s * r * 0.24, -r * 0.08); z.closePath(); }, line); lick(g, s * r * 0.42, r * 0.2, s * r * 0.5, r * 1.1, r * 0.12, mix(base, '#ffffff', 0.18)); g.restore(); }
    if (B.ear === 'poodle') { const c = mix(base, '#ffffff', 0.34); for (const s of [-1, 1]) { g.save(); g.translate(s * r * 0.86, -r * 0.4); g.rotate(s * (-0.3 * pull - 0.8 * flop + 0.1) + sway); const P = [[0.08, 0.1, 0.3], [0.2, 0.44, 0.34], [0.06, 0.8, 0.36]]; for (const w of [lw, 0]) for (const [x, y, q] of P) shape(g, c, w, ell(s * x * r, y * r, q * r, q * r), line); g.strokeStyle = mix(base, '#ffffff', 0.7); g.lineWidth = r * 0.06; g.lineCap = 'round'; for (const [x, y] of [[0.14, 0.14], [0.26, 0.44], [0.08, 0.8]]) { g.beginPath(); g.arc(s * x * r, y * r, r * 0.13, Math.PI, Math.PI * 1.9); g.stroke(); } g.restore(); } }
    if (B.ear === 'pug' || B.ear === 'bull') for (const s of [-1, 1]) { g.save(); g.translate(s * r * 0.56, -r * 0.78); g.rotate(s * (0.1 - 0.4 * pull - 0.7 * flop) + sway); shape(g, B.ear === 'pug' ? mix(base, '#1c2a2a', 0.66) : dark, lw, (z) => { z.moveTo(-s * r * 0.28, r * 0.02); z.quadraticCurveTo(s * r * 0.02, -r * 0.4, s * r * 0.38, -r * 0.1); z.quadraticCurveTo(s * r * 0.52, r * 0.2, s * r * 0.36, r * 0.42); z.quadraticCurveTo(s * r * 0.08, r * 0.2, -s * r * 0.28, r * 0.02); z.closePath(); }, line); g.restore(); }
  }
  /** Augen: Iris in eigener Farbe, Pupille (Katzen schmal, Hunde rund), zwei Lichter, Lider für die Laune. */
  function eyesOf(g, r, B, o, base, dog) {
    const mood = o.mood || '', [lx, ly] = o.look || [0, 0], big = (B.eye || 1) * (mood === 'fear' ? 1.12 : 1), t = o.t, blink = !mood && !o.brow && ((t * 0.31 + H(o.id || 0, 17)) % 1) < 0.03, lid = mix(o.muddy ? '#80512f' : base, '#ffffff', 0.35), closed = blink || mood === 'hit' || mood === 'win' || mood === 'sleep';
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const cx = s * r * 0.35 + lx * r * 0.03, cy = -r * 0.12 + ly * r * 0.03, rx = r * 0.285 * big, ry = r * 0.335 * big, rim = ell(cx, cy, rx, ry);
      if (closed) { shape(g, lid, 0, rim); g.strokeStyle = INK; g.lineWidth = r * 0.1; g.beginPath(); if (mood === 'sleep') g.arc(cx, cy - ry * 0.3, rx * 0.78, Math.PI * 0.12, Math.PI * 0.88); else if (blink) { g.moveTo(cx - rx * 0.8, cy); g.quadraticCurveTo(cx, cy + ry * 0.25, cx + rx * 0.8, cy); } else if (mood === 'hit') { g.moveTo(cx + s * rx * 0.6, cy - ry * 0.5); g.lineTo(cx - s * rx * 0.55, cy); g.lineTo(cx + s * rx * 0.6, cy + ry * 0.5); } else g.arc(cx, cy + ry * 0.42, rx * 0.78, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      else {
        const w = g.createLinearGradient(0, cy - ry, 0, cy + ry); w.addColorStop(0, '#cfd9ee'); w.addColorStop(0.4, '#ffffff'); w.addColorStop(1, '#ffffff'); shape(g, w, 0, rim); g.save(); g.beginPath(); rim(g); g.clip();
        if (mood === 'dizzy') { g.strokeStyle = INK; g.lineWidth = r * 0.055; g.beginPath(); for (let q = 1; q <= 44; q++) { const a = q * 0.32 + t * 6 * s, k = q / 44 * rx * 0.92; g.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k * ry / rx); } g.stroke(); }
        else {
          const ir = r * (mood === 'fear' ? 0.125 : 0.215) * (B.eye || 1), px = cx + lx * rx * 0.36, py = cy + ly * ry * 0.34, c = g.createRadialGradient(px, py + ir * 0.45, ir * 0.1, px, py, ir); c.addColorStop(0, mix(B.iris, '#ffffff', 0.55)); c.addColorStop(0.62, B.iris); c.addColorStop(1, mix(B.iris, '#1a0a20', 0.62));
          shape(g, c, 0, ell(px, py, ir, ir)); shape(g, '#150a18', 0, dog ? ell(px, py, ir * 0.56, ir * 0.56) : ell(px, py, ir * (mood === 'fear' ? 0.5 : 0.36), ir * 0.74)); shape(g, '#ffffff', 0, ell(px - ir * 0.34, py - ir * 0.42, ir * 0.3, ir * 0.3)); shape(g, 'rgba(255,255,255,0.8)', 0, ell(px + ir * 0.36, py + ir * 0.4, ir * 0.14, ir * 0.14));
          if (o.brow) { const k = o.brow * B.brow, a = cy - ry * (1.02 - 0.12 * k), b = cy - ry * (0.98 - 0.72 * k); shape(g, lid, 0, (z) => { z.moveTo(cx + s * rx * 1.2, cy - ry * 1.4); z.lineTo(cx + s * rx * 1.2, a); z.lineTo(cx - s * rx * 1.2, b); z.lineTo(cx - s * rx * 1.2, cy - ry * 1.4); z.closePath(); }); g.strokeStyle = INK; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(cx + s * rx * 1.2, a); g.lineTo(cx - s * rx * 1.2, b); g.stroke(); }
          if (mood === 'sad') { shape(g, lid, 0, (z) => { z.moveTo(cx + s * rx * 1.2, cy - ry * 0.2); z.lineTo(cx - s * rx * 1.1, cy - ry * 0.86); z.lineTo(cx - s * rx * 1.1, cy - ry * 1.4); z.lineTo(cx + s * rx * 1.2, cy - ry * 1.4); z.closePath(); }); shape(g, 'rgba(150,215,255,0.85)', 0, ell(cx, cy + ry * 0.86, rx * 0.7, ry * 0.24)); }
        }
        g.restore();
      }
      shape(g, null, r * 0.062, rim, INK);
      if (B.lash && !blink) for (const [a, l] of [[-0.5, 0.2], [-0.86, 0.2]]) { g.strokeStyle = INK; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(cx + s * rx * Math.cos(a), cy + ry * Math.sin(a)); g.lineTo(cx + s * (rx + l * r) * Math.cos(a), cy + (ry + l * r) * Math.sin(a)); g.stroke(); }
      // Brauen: zornig nach innen unten, ängstlich und traurig nach innen oben
      if (o.brow || mood === 'fear' || mood === 'sad') { const k = o.brow ? o.brow : 0, up = !o.brow, x0 = cx + s * rx * 1.05, x1 = cx - s * rx * 0.75, y0 = cy - ry * (up ? 1.18 : 1.3 - 0.05 * k), y1 = cy - ry * (up ? 1.62 : 0.98 - 0.42 * k * B.brow); g.lineWidth = r * 0.2; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = r * 0.125 * Math.max(1, B.brow); g.strokeStyle = INK; g.stroke(); }
    }
  }
  function muzzle(g, r, B, o, base, light, dog) {
    const ny = r * 0.25, my = r * 0.54, mo = o.mouth || 'line', pug = B.coat === 'pug', c = pug ? mix(base, '#1c2a2a', 0.5) : light, lw = r * 0.055, wide = dog ? 0.25 : 0.2;
    for (const s of [-1, 1]) shape(g, c, lw, ell(s * r * (dog ? 0.19 : 0.155), r * 0.42, r * wide, r * (dog ? 0.21 : 0.165)), mix(c, INK, 0.45)); shape(g, c, 0, ell(0, r * 0.4, r * 0.2, r * 0.14));
    // Mund
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = r * 0.065; g.strokeStyle = INK;
    if (mo === 'grit') { shape(g, '#ffffff', r * 0.07, (z) => z.roundRect(-r * 0.3, my - r * 0.1, r * 0.6, r * 0.25, r * 0.09), INK); g.lineWidth = r * 0.032; g.beginPath(); for (const k of [-0.15, 0, 0.15]) { g.moveTo(k * r, my - r * 0.09); g.lineTo(k * r, my + r * 0.14); } g.moveTo(-r * 0.29, my + r * 0.025); g.lineTo(r * 0.29, my + r * 0.025); g.stroke(); if (!B.under) for (const s of [-1, 1]) shape(g, '#ffffff', r * 0.04, (z) => { z.moveTo(s * r * 0.18, my - r * 0.1); z.lineTo(s * r * 0.23, my + r * 0.12); z.lineTo(s * r * 0.3, my - r * 0.08); z.closePath(); }, INK); }
    else if (mo === 'open') { shape(g, '#6d1226', r * 0.07, ell(0, my + r * 0.07, r * 0.18, r * 0.22), INK); shape(g, '#ff7a92', 0, ell(0, my + r * 0.18, r * 0.11, r * 0.08)); }
    else if (mo === 'happy') { shape(g, '#6d1226', r * 0.07, (z) => { z.moveTo(-r * 0.32, my - r * 0.08); z.quadraticCurveTo(0, my + r * 0.02, r * 0.32, my - r * 0.08); z.quadraticCurveTo(r * 0.26, my + r * 0.34, 0, my + r * 0.34); z.quadraticCurveTo(-r * 0.26, my + r * 0.34, -r * 0.32, my - r * 0.08); z.closePath(); }, INK); shape(g, '#ff7a92', dog ? r * 0.045 : 0, ell(dog ? r * 0.05 : 0, my + r * (dog ? 0.28 : 0.23), r * 0.14, r * (dog ? 0.2 : 0.09)), '#b8324e'); for (const s of [-1, 1]) shape(g, '#ffffff', 0, (z) => { z.moveTo(s * r * 0.14, my - r * 0.045); z.lineTo(s * r * 0.19, my + r * 0.08); z.lineTo(s * r * 0.25, my - r * 0.055); z.closePath(); }); }
    else if (mo === 'sad') { g.beginPath(); g.arc(0, my + r * 0.24, r * 0.17, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else { g.beginPath(); g.moveTo(-r * 0.18, my - r * 0.05); g.quadraticCurveTo(-r * 0.08, my + r * 0.09, 0, my - r * 0.07); g.quadraticCurveTo(r * 0.08, my + r * 0.09, r * 0.18, my - r * 0.05); g.stroke(); if (B.tongue) shape(g, '#ff7a92', r * 0.045, (z) => z.roundRect(r * 0.02, my + r * 0.01, r * 0.17, r * 0.22, r * 0.08), '#b8324e'); }
    if (B.under) for (const s of [-1, 1]) shape(g, '#ffffff', r * 0.045, (z) => { z.moveTo(s * r * 0.14, my + r * 0.13); z.lineTo(s * r * 0.19, my - r * 0.14); z.lineTo(s * r * 0.27, my + r * 0.11); z.closePath(); }, INK);
    // Nase und Schnurrhaare
    if (dog) { shape(g, '#2a1622', 0, (z) => { z.moveTo(-r * 0.2, ny - r * 0.05); z.quadraticCurveTo(0, ny - r * 0.17, r * 0.2, ny - r * 0.05); z.quadraticCurveTo(r * 0.15, ny + r * 0.12, 0, ny + r * 0.15); z.quadraticCurveTo(-r * 0.15, ny + r * 0.12, -r * 0.2, ny - r * 0.05); z.closePath(); }); shape(g, 'rgba(255,255,255,0.75)', 0, ell(-r * 0.05, ny - r * 0.045, r * 0.075, r * 0.03)); }
    else { shape(g, '#ff6f91', r * 0.045, (z) => { z.moveTo(-r * 0.12, ny); z.quadraticCurveTo(0, ny - r * 0.07, r * 0.12, ny); z.quadraticCurveTo(r * 0.06, ny + r * 0.12, 0, ny + r * 0.13); z.quadraticCurveTo(-r * 0.06, ny + r * 0.12, -r * 0.12, ny); z.closePath(); }, mix('#ff6f91', INK, 0.6)); shape(g, 'rgba(255,255,255,0.8)', 0, ell(-r * 0.03, ny + r * 0.01, r * 0.035, r * 0.018));
      for (const s of [-1, 1]) for (const d of [-0.05, 0.06, 0.17]) { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1.5, r * 0.036); g.beginPath(); g.moveTo(s * r * 0.36, r * (0.38 + d)); g.quadraticCurveTo(s * r * 0.8, r * (0.32 + d * 1.5), s * r * 1.2, r * (0.3 + d * 2.4)); g.stroke(); } }
  }
  function gear(g, r, B, o) {
    const lw = r * 0.07;
    if (B.collar && !o.muddy) { const y = r * 0.8; g.save(); g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.clip(); for (const [w, c] of [[r * 0.27, INK], [r * 0.16, B.collar]]) { g.lineCap = 'butt'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-r * 0.86, r * 0.5); g.quadraticCurveTo(0, r * 1.16, r * 0.86, r * 0.5); g.stroke(); } g.restore();
      if (B.spikes) for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) { const x = a * r * 1.2, q = y + r * 0.05 - Math.abs(a) * r * 0.42; shape(g, '#dfe6ee', r * 0.04, (z) => { z.moveTo(x - r * 0.08, q); z.lineTo(x, q + r * 0.24); z.lineTo(x + r * 0.08, q); z.closePath(); }, INK); }
      if (B.bell) { shape(g, '#ffd23a', lw, ell(0, r * 0.95, r * 0.15, r * 0.15), INK); shape(g, INK, 0, ell(0, r * 1.0, r * 0.045, r * 0.045)); shape(g, 'rgba(255,255,255,0.8)', 0, ell(-r * 0.05, r * 0.89, r * 0.04, r * 0.03)); }
      if (B.tag === 'fish') { shape(g, '#ffd23a', lw * 0.8, ell(0, r * 0.98, r * 0.17, r * 0.17), INK); fish(g, -r * 0.03, r * 0.98, r * 0.08, 0, '#b8741a'); } }
    if (B.scar && !o.muddy) { g.strokeStyle = '#ffd9d2'; g.lineCap = 'round'; g.lineWidth = r * 0.055; g.beginPath(); g.moveTo(r * 0.5, -r * 0.72); g.lineTo(r * 0.66, -r * 0.44); g.stroke(); for (const k of [0.3, 0.7]) { const x = r * (0.5 + 0.16 * k), y = r * (-0.72 + 0.28 * k); g.beginPath(); g.moveTo(x - r * 0.07, y + r * 0.04); g.lineTo(x + r * 0.07, y - r * 0.04); g.stroke(); } }
    if (B.plaster && !o.muddy) { g.save(); g.translate(-r * 0.68, r * 0.24); g.rotate(-0.5); shape(g, '#ffe0b8', r * 0.04, (z) => z.roundRect(-r * 0.19, -r * 0.075, r * 0.38, r * 0.15, r * 0.07), INK); shape(g, '#e8b98a', 0, (z) => z.rect(-r * 0.065, -r * 0.055, r * 0.13, r * 0.11)); g.restore(); }
    if (B.shades) { g.save(); g.translate(0, -r * 0.74); g.rotate(-0.07); for (const s of [-1, 1]) { shape(g, '#20182e', lw, (z) => z.roundRect(s * r * 0.3 - r * 0.25, -r * 0.15, r * 0.5, r * 0.31, r * 0.13), INK); shape(g, 'rgba(120,210,255,0.55)', 0, (z) => { z.moveTo(s * r * 0.3 - r * 0.16, -r * 0.1); z.lineTo(s * r * 0.3 + r * 0.02, -r * 0.1); z.lineTo(s * r * 0.3 - r * 0.1, r * 0.1); z.lineTo(s * r * 0.3 - r * 0.2, r * 0.06); z.closePath(); }); } g.strokeStyle = INK; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(-r * 0.07, -r * 0.03); g.lineTo(r * 0.07, -r * 0.03); g.stroke(); g.restore(); }
    if (B.cap) { g.save(); g.rotate(-0.16); const c = g.createLinearGradient(0, -r * 1.2, 0, -r * 0.5); c.addColorStop(0, mix(B.cap, '#ffffff', 0.25)); c.addColorStop(1, B.cap); shape(g, c, r * 0.085, (z) => { z.moveTo(-r * 0.76, -r * 0.6); z.bezierCurveTo(-r * 0.72, -r * 1.32, r * 0.72, -r * 1.32, r * 0.76, -r * 0.6); z.quadraticCurveTo(0, -r * 0.84, -r * 0.76, -r * 0.6); z.closePath(); }, INK); shape(g, mix(B.cap, INK, 0.25), r * 0.075, (z) => { z.moveTo(r * 0.5, -r * 0.78); z.quadraticCurveTo(r * 1.1, -r * 0.98, r * 1.34, -r * 0.62); z.quadraticCurveTo(r * 1.0, -r * 0.56, r * 0.74, -r * 0.56); z.closePath(); }, INK); shape(g, '#ffffff', 0, ell(-r * 0.06, -r * 0.93, r * 0.17, r * 0.15)); bone(g, -r * 0.06, -r * 0.93, r * 0.08, -0.4, B.cap); shape(g, B.cap, r * 0.05, ell(0, -r * 1.15, r * 0.08, r * 0.05), INK); g.restore(); }
    if (B.bow) { g.save(); g.translate(r * 0.56, -r * 0.92); g.rotate(0.42 + 0.05 * Math.sin(o.t * 8)); for (const s of [-1, 1]) shape(g, B.bow, lw, (z) => { z.moveTo(0, 0); z.bezierCurveTo(s * r * 0.14, -r * 0.3, s * r * 0.48, -r * 0.32, s * r * 0.44, 0); z.bezierCurveTo(s * r * 0.48, r * 0.3, s * r * 0.14, r * 0.26, 0, 0); z.closePath(); }, INK); for (const s of [-1, 1]) shape(g, 'rgba(255,255,255,0.4)', 0, ell(s * r * 0.27, -r * 0.1, r * 0.09, r * 0.05, s * -0.4)); shape(g, mix(B.bow, '#ffffff', 0.2), lw, ell(0, 0, r * 0.11, r * 0.13), INK); g.restore(); }
    if (o.band) { const a0 = -Math.PI * 0.84, a1 = -Math.PI * 0.16, arc = () => { g.beginPath(); g.moveTo(r * 0.95 * Math.cos(a0), r * 0.95 * Math.sin(a0)); g.quadraticCurveTo(0, -r * 0.72, r * 0.95 * Math.cos(a1), r * 0.95 * Math.sin(a1)); g.stroke(); }; g.save(); g.translate(r * 0.86, -r * 0.46); g.rotate(0.2 + 0.22 * Math.sin(o.t * 10)); for (const a of [-0.2, 0.35]) { g.save(); g.rotate(a); shape(g, o.band, lw, (z) => { z.moveTo(0, -r * 0.08); z.quadraticCurveTo(r * 0.4, -r * 0.2, r * 0.64, -r * 0.02); z.lineTo(r * 0.56, r * 0.16); z.quadraticCurveTo(r * 0.3, 0, 0, r * 0.08); z.closePath(); }, INK); g.restore(); } g.restore(); g.lineCap = 'butt'; g.lineWidth = r * 0.3; g.strokeStyle = INK; arc(); g.lineWidth = r * 0.18; g.strokeStyle = o.band; arc(); g.lineWidth = r * 0.04; g.strokeStyle = 'rgba(255,255,255,0.7)'; arc(); }
  }
  function tailOf(g, r, B, o, base, line, tx, ty) {
    const wag = (o.wag || 0) * Math.sin(o.t * (o.dog ? 22 : 5) + (o.id || 0)); g.lineCap = 'round'; g.lineJoin = 'round';
    if (B.tail === 'curl') { for (const [w, c] of [[r * 0.34, line], [r * 0.18, base]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(tx + r * 0.3 + wag * r * 0.12, ty - r * 0.1, r * 0.2, Math.PI * 0.8, Math.PI * 2.5); g.stroke(); } return; }
    if (B.tail === 'pom') { for (const [w, c] of [[r * 0.26, line], [r * 0.12, base]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(tx * 0.8, ty * 0.8); g.lineTo(tx + r * 0.4 + wag * r * 0.3, ty - r * 0.34); g.stroke(); } shape(g, mix(base, '#ffffff', 0.34), r * 0.085, ell(tx + r * 0.46 + wag * r * 0.34, ty - r * 0.46, r * 0.25, r * 0.25), line); return; }
    const f = B.tail === 'fluff' ? 1.75 : 1, tip = (k) => { g.beginPath(); g.moveTo(tx * 0.8, ty * 0.8); if (o.dog) g.quadraticCurveTo(tx + r * 0.42, ty - r * 0.06 + wag * r * 0.3, tx + r * 0.52 + wag * r * 0.25, ty - r * 0.5 * k); else g.bezierCurveTo(tx + r * 0.6, ty + r * 0.2, tx + r * 0.92, ty - r * 0.3 + wag * r * 0.3, tx + r * (0.54 + 0.2 * wag), ty - r * 0.86 * k); g.stroke(); };
    for (const [w, c] of [[r * (0.2 * f + 0.17), line], [r * 0.2 * f, base]]) { g.lineWidth = w; g.strokeStyle = c; tip(1); } g.lineWidth = r * 0.07 * f; g.strokeStyle = mix(base, '#ffffff', 0.45); tip(0.96);
  }
  /** Schlamm auf der Figur: Haube von oben mit Nasen, die herunterlaufen; das eigene Fell bleibt darunter sichtbar. */
  function mudCap(g, r, id) {
    g.save(); g.beginPath(); g.arc(0, 0, r * 0.96, 0, TAU); g.clip(); const c = g.createLinearGradient(0, -r, 0, r * 0.8); c.addColorStop(0, '#a4693a'); c.addColorStop(1, '#6b4020');
    shape(g, c, r * 0.05, (z) => { z.moveTo(-r * 1.1, -r * 1.1); z.lineTo(-r * 1.1, r * 0.2); let x = -r * 1.1; for (let i = 0; i < 7; i++) { const w = r * 0.32, d = r * (0.1 + 0.62 * H(i, id + 3)) * (Math.abs(i - 3) < 2 ? 0.35 : 1); z.bezierCurveTo(x + w * 0.1, r * 0.1 + d * 1.3, x + w * 0.9, r * 0.1 + d * 1.3, x + w, r * (-0.06 + 0.1 * H(i, id + 8))); x += w; } z.lineTo(r * 1.15, -r * 1.1); z.closePath(); }, '#4b2c1a');
    shape(g, 'rgba(255,226,190,0.6)', 0, ell(-r * 0.4, -r * 0.68, r * 0.24, r * 0.09, -0.5)); shape(g, 'rgba(255,226,190,0.35)', 0, ell(r * 0.42, -r * 0.56, r * 0.13, r * 0.05, 0.5)); g.restore();
  }
  /** Murmel als Katze oder Hund. o: x, y, r, M, dog, look, mood, brow (Anstrengung 0…1), mouth, dir (weg vom Graben),
   *  pull 0…1, rot, sc, muddy, spots (Spritzer), band (Stirnband), wag, noShadow, feet, lite (Fans: weniger Einzelheiten). */
  function critter(g, o) {
    const { x, y, r, dog } = o, dir = o.dir || [0, -1], B = BREED[o.M.name] || BREED[(dog ? DOGB : CATB)[(o.id || 0) & 3]], base = o.muddy ? mix(o.M.color, '#80512f', 0.42) : o.M.color, dark = mix(base, '#2a0a24', 0.46), line = mix(base, '#1c0818', 0.8), light = o.muddy ? '#c79a6c' : mix(base, FUR, 0.86), pull = o.pull || 0;
    if (!o.noShadow) shadow(g, x + r * 0.14, y + r * 0.84, r * 1.12, r * 0.44, 0.36);
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc && o.sc !== 1) g.scale(o.sc, o.sc);
    if (pull > 0.01) { const a = Math.atan2(dir[1], dir[0]); g.rotate(a); g.scale(1 + 0.1 * pull, 1 - 0.07 * pull); g.rotate(-a); }
    tailOf(g, r, B, o, base, line, dir[0] * r * 0.8 + r * 0.42, dir[1] * r * 0.8 + r * 0.05);
    if (o.feet) for (const s of [-1, 1]) { const fx = -dir[0] * r * 0.88 - dir[1] * s * r * 0.44, fy = -dir[1] * r * 0.88 + dir[0] * s * r * 0.44; shape(g, light, r * 0.085, ell(fx, fy, r * 0.29, r * 0.23), line); g.strokeStyle = line; g.lineWidth = r * 0.045; g.beginPath(); for (const k of [-0.09, 0.09]) { g.moveTo(fx + k * r, fy + r * 0.06); g.lineTo(fx + k * r, fy + r * 0.19); } g.stroke(); }
    earsBack(g, r, B, o, o.muddy ? '#80512f' : base, dark, line);
    ball(g, r, base); g.save(); g.beginPath(); g.arc(0, 0, r * 0.97, 0, TAU); g.clip(); coat(g, r, B, base, light, dark); const sh = g.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.55, 0, 0, r); sh.addColorStop(0, 'rgba(40,10,50,0)'); sh.addColorStop(1, 'rgba(70,16,50,0.2)'); g.fillStyle = sh; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
    if (o.muddy) mudCap(g, r, o.id || 0);
    gloss(g, r, base, line);
    if (o.spots) { g.save(); g.beginPath(); g.arc(0, 0, r * 0.97, 0, TAU); g.clip(); for (let i = 0; i < 5; i++) if (H(i, o.id + 9) < o.spots * 1.2) { const a = TAU * H(i, o.id), d = r * (0.6 + 0.35 * H(i, o.id + 2)), q = r * (0.2 + 0.2 * H(i, o.id + 4)); shape(g, MUD, r * 0.05, (z) => blob(z, d * Math.cos(a), d * Math.sin(a), q, 0.5, i + o.id), MUD2); shape(g, 'rgba(255,226,190,0.6)', 0, ell(d * Math.cos(a) - q * 0.3, d * Math.sin(a) - q * 0.35, q * 0.3, q * 0.14, -0.5)); } g.restore(); }
    gear(g, r, { ...B, cap: null, bow: null, shades: false }, { ...o, band: null });
    muzzle(g, r, B, o, base, light, dog); eyesOf(g, r, B, o, base, dog); earsFront(g, r, B, o, o.muddy ? '#80512f' : base, o.muddy ? '#5a351d' : dark, line);
    if (!o.muddy) gear(g, r, { cap: B.cap, bow: B.bow, shades: B.shades }, o);
    g.restore();
  }
  function shadow(g, x, y, a, b, k) { g.save(); g.translate(x, y); g.scale(1, b / a); const c = g.createRadialGradient(0, 0, a * 0.2, 0, 0, a); c.addColorStop(0, `rgba(70,30,45,${k})`); c.addColorStop(0.6, `rgba(70,30,45,${k * 0.62})`); c.addColorStop(1, 'rgba(70,30,45,0)'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, a, 0, TAU); g.fill(); g.restore(); }
  /** Klumpen Schlamm mit Licht und Rand; rot/st: in Flugrichtung gestreckt. */
  function lump(g, x, y, r, seed, rot = 0, st = 1, sy = 1) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(st, sy / st); const c = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.1); c.addColorStop(0, '#b87a48'); c.addColorStop(0.55, '#97592f'); c.addColorStop(1, '#623619'); shape(g, c, Math.max(3, r * 0.3), (z) => blob(z, 0, 0, r, 0.26, seed, 1, 9), '#3a1d10'); g.restore();
    shape(g, 'rgba(255,238,214,0.92)', 0, ell(x - r * 0.3, y - r * 0.38 * sy, r * 0.3, r * 0.15 * sy, -0.5)); shape(g, 'rgba(255,238,214,0.6)', 0, ell(x + r * 0.12, y - r * 0.5 * sy, r * 0.08, r * 0.06, 0));
  }
  /** Krone eines Platschers: ein zusammenhängender Kranz mit runden Spitzen, hinten dunkler als vorn. q 0…1. */
  function crownSplash(g, x, y, big, q, seed) {
    const w = (big ? 205 : 112) * (0.62 + 0.5 * Math.min(1, q * 1.6)), h = (big ? 330 : 185) * Math.sin(Math.min(1, q * 1.08) * Math.PI), N = big ? 7 : 5; if (h < 12) return;
    for (const back0 of [true, false]) {
      const by = y + (back0 ? 14 : 34), H0 = h * (back0 ? 1 : 0.68), T = []; for (let i = 0; i < N; i++) { const u = (i / (N - 1) - 0.5) * 2; T.push({ u, x: x + u * w * 0.94, h: H0 * (1 - 0.4 * u * u) * (0.6 + 0.62 * H(i, seed + (back0 ? 5 : 0))), b: (big ? 25 : 15) * (0.75 + 0.6 * H(i, seed + 2)) * (1 - 0.35 * q) }); }
      const c = g.createLinearGradient(0, by - H0, 0, by + w * 0.2); c.addColorStop(0, back0 ? '#8a522c' : '#c98e58'); c.addColorStop(0.55, back0 ? '#6b3c1e' : '#9a5c31'); c.addColorStop(1, back0 ? '#55301a' : '#74421f');
      shape(g, c, big ? 9 : 7, (z) => { z.moveTo(x - w, by); T.forEach((p, i) => { const tx = p.x + p.u * 46 * (0.5 + q), ty = by - p.h, n = T[i + 1], vx = n ? (p.x + n.x) / 2 : x + w, vy = n ? by - H0 * (0.36 + 0.16 * H(i, seed + 9)) * (1 - 0.45 * p.u * p.u) : by; z.quadraticCurveTo(tx - p.b * 0.9, by - p.h * 0.45, tx - p.b, ty); z.arc(tx, ty, p.b, Math.PI, 0); z.quadraticCurveTo(tx + p.b * 0.9, by - p.h * 0.45, vx, vy); }); z.quadraticCurveTo(x, by + w * 0.44, x - w, by); z.closePath(); }, '#3a1d10');
      if (!back0) for (const p of T) if (p.h > 40) { const tx = p.x + p.u * 46 * (0.5 + q); shape(g, 'rgba(255,232,202,0.85)', 0, ell(tx - p.b * 0.3, by - p.h + p.b * 0.2, p.b * 0.24, p.b * 0.5, 0.2)); lick(g, tx - p.b * 0.35, by - p.h * 0.86, p.x + p.u * 12, by - p.h * 0.3, p.b * 0.5, 'rgba(255,222,184,0.45)'); }
    }
  }
  /** Arme und Pfoten, die das Seil umfassen (im Bezug des Seils). */
  function hands(g, q, s, r, col, e) {
    const line = mix(col, '#1c0818', 0.8), pad = mix(col, FUR, 0.86), sd = q < 0 ? -1 : 1;
    for (const d of [0.12, 0.62]) {
      const y = s + d * r - 2 * e, x0 = q - sd * r * 0.72; g.lineCap = 'round'; for (const [w, c] of [[r * 0.42, line], [r * 0.26, col]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y + r * 0.1); g.lineTo(sd * r * 0.12, y); g.stroke(); }
      const c = g.createLinearGradient(0, y - r * 0.2, 0, y + r * 0.2); c.addColorStop(0, '#ffffff'); c.addColorStop(1, mix(pad, col, 0.25)); shape(g, c, r * 0.08, (z) => z.roundRect(-r * 0.32, y - r * 0.19, r * 0.64, r * 0.38, r * 0.18), line); g.strokeStyle = line; g.lineWidth = r * 0.05; g.beginPath(); for (const k of [-0.11, 0.09]) { g.moveTo(k * r, y - r * 0.02); g.lineTo(k * r, y + r * 0.17); } g.stroke();
    }
  }

  function cast(sim) {
    const el = elOf(sim), out = [];
    for (let c = 0; c < 10; c++) {
      if (el['st' + c] === 5) continue;
      const g = X().team(el, c), M = c === 8 ? (g ? TANK : CHONK) : c === 9 ? (g ? PIP : BEAN) : sim.roster[X().ridOf(sim, c)];
      out.push({ c, g, M, st: el['st' + c], tt: el['tt' + c], q: el['q' + c], s: el['s' + c], r: X().RAD(c) });
    }
    return out;
  }
  /** Bild einer Figur aus dem Zustand: Ort im Bild, Haltung, Ausdruck. */
  function pose(sim, el, f) {
    const { C, L, AX, world, sgn, lure } = X(), t = sim.t, d = sgn(f.g), ux = -Math.sin(AX.a) * d, uy = Math.cos(AX.a) * d;       // Richtung weg vom Graben
    const e = X().heave(el, f.g, t), x0 = -d * el.D / L, o = { c: f.c, id: f.c + 1, r: f.r, M: f.M, dog: f.g === 1, dir: [ux, uy], t, wag: 0.4 }, over = el.win >= 0;
    let [x, y] = world(f.q, f.s), z = 0; const a = t - f.tt;
    if (f.c === 9) o.band = f.g ? COOL : '#ff5a3c'; o.big = f.c === 8;
    const face = (px, py) => { const dx = px - x, dy = py - y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const seen = el.st9 === 6 || el.ph === 2, tp = seen ? world(el.q9, el.s9) : null;
    if (f.st === 0) {
      const power = f.c === 9 ? 1.8 : 1; x += ux * 7 * e * power; y += uy * 7 * e * power;
      Object.assign(o, { pull: e, feet: true, hold: true, e, look: [-ux, -uy], brow: 0.4 + 0.6 * e, mouth: 'grit', mood: e > 0.72 ? 'hit' : '' });
      if (el.bt < 0) Object.assign(o, { pull: 0.55 + 0.1 * Math.sin(t * 40 + f.c), brow: 0.8 });
      if (x0 > 0.55 && f.c < 8) { const front = (f.c & 3) === 0; o.mood = 'fear'; o.brow = 0; o.mouth = 'open'; o.sweat = front ? 1 : 0.5; x += 2.2 * Math.sin(t * 70 + f.c * 2); }
      if (el.et >= 0 && el.eg === f.g && t > el.et + 0.3) { o.look = face(...world(...lure(el.eg, t - el.et))); }     // Wer hält, schielt trotzdem hin
      if (seen && f.c !== 9) { o.look = face(...tp); if (el.ph === 2) Object.assign(o, { pull: 0, brow: 0, mood: '', mouth: f.g === el.kg ? 'open' : 'line' }); }
      if (f.c === 9) { o.brow = el.ph === 2 ? smooth((t - el.pt) / 0.4) : 1; o.mood = ''; if (el.ph === 2) o.pull = 0; }
      if (el.st9 === 0 && el.ph === 1 && f.g !== el.kg) Object.assign(o, { mood: 'fear', brow: 0, mouth: 'open', flop: 0.8, sweat: 0.6 });
    } else if (f.st === 1 || f.st === 2) {
      const lp = el.et >= 0 ? world(...lure(el.eg, t - el.et)) : world(0, f.s); o.look = face(...lp); o.mouth = f.st === 1 ? 'happy' : 'open'; o.wag = 1; if (a < 0) { o.hold = true; o.feet = true; o.bang = a + 0.14; } else { z = 20 * Math.abs(Math.sin(a * 13 + f.c)); o.flop = 0.5 * Math.abs(Math.sin(a * 13 + f.c)); }
    } else if (f.st === 6) {
      if (f.c === 8) { const k = clamp(a / C.drop, 0, 1); z = 900 * (1 - k) * (1 + 0.25 * k); o.sc = 1; o.mouth = 'open'; o.brow = 1; o.drop = k; }
      else { const bow = 150 * d * Math.sin(Math.PI * clamp(a / C.run, 0, 1)); x += bow * Math.cos(AX.a); y += bow * Math.sin(AX.a); z = 46 * Math.abs(Math.sin(a * 13)); o.mouth = 'happy'; o.wag = 1; o.flop = 0.7 * Math.abs(Math.sin(a * 13)); o.look = [-ux, -uy]; }
    } else if (f.st === 3) {
      if (a < 0) Object.assign(o, { mood: 'fear', mouth: 'open', feet: true, hold: true, look: [-ux, -uy], flop: 0.8 });
      else { const k = clamp(a / C.fly, 0, 1), [mq, ms] = X().mudAt(el, f.c), [mx, my] = world(mq, ms); x = lerp(x, mx, k); y = lerp(y, my, k); z = (f.c === 8 ? 270 : 190) * Math.sin(k * Math.PI); o.rot = (f.c % 2 ? 1 : -1) * TAU * smooth(k); o.mood = 'hit'; o.mouth = 'open'; o.sc = 1 + 0.16 * Math.sin(k * Math.PI); o.flop = 1; }
    } else if (f.st === 4) {
      const dip = a < 0.5 ? 1 - smooth((a - 0.12) / 0.38) : 0, sh = el.sh >= 0 && noteOf(sim, 'shake').c === f.c ? t - el.sh : -1; y += 1 + f.r * 1.1 * dip + 3 * Math.sin(t * 2.6 + f.c);
      Object.assign(o, { inMud: true, muddy: true, sad: 1, mouth: 'sad', mood: a < 0.75 ? 'dizzy' : 'sad', look: [0, -0.2], noShadow: true, hide: dip > 0.92 });
      if (sh >= 0) { if (sh < 0.85) { o.rot = 0.34 * Math.sin(sh * 46) * Math.min(1, sh * 8) * (1 - smooth((sh - 0.55) / 0.3)); o.mood = 'hit'; o.mouth = 'grit'; o.flop = 1; o.sad = 0; x += 9 * Math.sin(sh * 46 + 1); } if (sh > 0.42) { o.muddy = false; o.spots = 0.4; } if (sh >= 0.85) { o.mood = 'win'; o.mouth = 'happy'; o.sad = 0; } }
      else if (el.sh < 0 && t - el.wT > C.shake - 0.4 && f.c === (el.st8 === 4 ? 8 : (1 - el.win) * 4)) { o.mood = ''; o.brow = 1; o.mouth = 'line'; o.sad = 0; }
    } else if (f.st === 7) {
      const k = smooth(a / 0.35), j = clamp((a - C.cheer) / 0.25, 0, 1), sh = el.sh >= 0 ? t - el.sh : -1; { const i = f.c < 8 ? f.c & 3 : 0, [px, py] = world(f.q + (f.c < 8 ? Math.sign(f.q || 1) * 26 * k : 0), f.s + d * (40 - 32 * i) * k); x = px; y = py; } z = 30 * Math.sin(clamp(a / 0.35, 0, 1) * Math.PI);
      if (f.c === 9) { const [hx, hy] = world(d * 176, d * 330), m = smooth((a - 0.35) / 0.45); x = lerp(x, hx, m); y = lerp(y, hy, m); o.sc = 1 + 0.75 * m; z += 90 * Math.sin(m * Math.PI); o.crown = m; }
      z += j * (f.c === 8 ? 26 : 58) * Math.abs(Math.sin((a - C.cheer) * 7.4 + f.c * 1.3)); Object.assign(o, { mood: 'win', mouth: 'happy', wag: 1, flop: 0.6 * Math.abs(Math.sin((a - C.cheer) * 7.4 + f.c * 1.3)) });
      if (a < 0.3) Object.assign(o, { mood: '', mouth: 'open', look: [-ux, -uy] });
      if (el.sh < 0 && over && t - el.wT > C.shake - 0.4) Object.assign(o, { mood: 'fear', mouth: 'open', look: face(...world(40, 0)), brow: 0 });
      if (sh >= 0) { z *= Math.max(0, 1 - sh * 5); o.spots = clamp((sh - 0.1) / 0.35, 0, 1); o.mood = sh < 0.75 ? 'hit' : 'sad'; o.mouth = sh < 0.75 ? 'grit' : 'sad'; o.sad = 1; o.brow = 0; }
    }
    return Object.assign(o, { x, y: y - z, gy: y, z });
  }

  // ------------------------------------------------------------------ Seil, Fahne
  function rope(g, sim, el) {
    const { SLOT } = X(), D = el.D, t = sim.t, far = SLOT.s0 + 3 * SLOT.d + 150, end = (s) => s * (el.st8 === 0 && el.bg === (s > 0 ? 1 : 0) ? SLOT.big + 150 : el.st8 === 7 && el.bg === (s > 0 ? 1 : 0) ? SLOT.big + 150 : far) + D;
    const over = el.win >= 0, a = over ? sim.t - el.wT : 0, slack = el.ph === 2 ? 1 : over ? smooth(a / 0.3) : 0, buzz = (1 - slack) * (1.6 + 2.6 * Math.max(X().heave(el, 0, t), X().heave(el, 1, t)));
    const s0 = end(-1), s1 = end(1), n = 46, P = []; for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); P.push([buzz * Math.sin(s * 0.05 + t * 92) + slack * 16 * Math.sin(s * 0.012 + 0.6), s]); }
    const path = () => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); };
    const at = (s) => { const f = clamp((s - s0) / (s1 - s0), 0, 1) * n, i = Math.min(n - 1, Math.floor(f)); return lerp(P[i][0], P[i + 1][0], f - i); };
    g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.translate(9, 15); path(); g.lineWidth = 36; g.strokeStyle = 'rgba(70,36,30,0.28)'; g.stroke(); g.restore();
    for (const [w, c] of [[44, OUT], [31, '#e9bd7c'], [11, '#f8ddab']]) { path(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    g.lineWidth = 6; g.strokeStyle = '#a8703a'; g.beginPath(); for (let s = Math.ceil((s0 - D) / 25) * 25 + D; s < s1; s += 25) { const x = at(s); g.moveTo(x - 14, s - 9); g.quadraticCurveTo(x + 2, s - 5, x + 14, s + 9); } g.stroke();
    // Enden mit Knoten und Fransen, Wicklung in Teamfarbe
    for (const [s, k, c] of [[s0, -1, WARM], [s1, 1, COOL]]) { const x = at(s); for (const f of [-14, 0, 14]) { g.lineWidth = 14; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x, s); g.lineTo(x + f, s + k * 42); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#f3d39a'; g.stroke(); } shape(g, c, 8, (z) => z.roundRect(x - 27, s - 17, 54, 34, 15)); }
    // Fahne in der Mitte
    const x = at(D), w = 9 * Math.sin(t * 9), tilt = -el.V * 0.0009;
    g.save(); g.translate(x, D); shape(g, '#ff2f49', 8, (z) => { z.moveTo(16, -20); z.quadraticCurveTo(66, -46 + w, 128, -10 + w * 1.4 + 200 * tilt); z.quadraticCurveTo(76, 18 + w, 16, 22); z.closePath(); }); shape(g, '#ff6a78', 0, (z) => { z.moveTo(20, -14); z.quadraticCurveTo(60, -34 + w, 96, -14 + w); z.quadraticCurveTo(58, -14 + w, 20, 0); z.closePath(); }); shape(g, '#ff2f49', 8, (z) => z.roundRect(-29, -24, 58, 48, 17)); shape(g, '#ffffff', 0, (z) => z.roundRect(-20, -6, 40, 11, 5)); g.restore();
  }

  // ------------------------------------------------------------------ Schwein, Fans, Ablenkungen
  function pig(g, sim, el) {
    const [x, y0] = X().world(-378, 6), t = sim.t, go = since(sim, 'go'), blow = el.bt < 0 ? smooth(t / 0.38) : fade(go, 0.01, 0.35, 0.25), over = el.win >= 0, y = y0 + 3 * Math.sin(t * 2.2), look = clamp(el.D / X().L, -1, 1), hit = noteOf(sim, 'splash'), sp = hit ? sim.t - hit.t : 9;
    g.save(); g.translate(x, y - 24);
    // Arm mit Fahne für die Sieger
    if (over) { const k = back1((t - el.wT) / 0.25), c = el.win ? COOL : WARM; g.save(); g.translate(74, 12); g.rotate(-0.25 + 0.16 * Math.sin(t * 13)); g.scale(k, k); g.lineCap = 'round'; g.lineWidth = 34; g.strokeStyle = OUT; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, -74); g.stroke(); g.lineWidth = 19; g.strokeStyle = '#ff9db4'; g.stroke(); g.lineWidth = 14; g.strokeStyle = OUT; g.beginPath(); g.moveTo(28, -62); g.lineTo(28, -190); g.stroke(); shape(g, c, 8, (z) => { z.moveTo(28, -188); z.quadraticCurveTo(80, -208 + 8 * Math.sin(t * 9), 130, -180); z.lineTo(126, -118); z.quadraticCurveTo(80, -136 + 8 * Math.sin(t * 9), 28, -116); z.closePath(); }); g.restore(); }
    for (const s of [-1, 1]) { g.save(); g.translate(s * 56, -64); g.rotate(s * (0.35 + 0.05 * Math.sin(t * 5 + s))); shape(g, '#ff86a4', 8, (z) => { z.moveTo(-26, 16); z.quadraticCurveTo(-18, -44, s * 14, -52); z.quadraticCurveTo(28, -28, 28, 18); z.closePath(); }); g.restore(); }
    const c = g.createRadialGradient(-26, -44, 8, 0, 0, 104); c.addColorStop(0, '#ffd3dd'); c.addColorStop(0.6, '#ffa3b9'); c.addColorStop(1, '#ee7896'); shape(g, c, 9, (z) => z.ellipse(0, 0, 92, 82, 0, 0, TAU));
    for (const s of [-1, 1]) { shape(g, 'rgba(255,90,130,0.45)', 0, (z) => z.ellipse(s * 62, 14, 19 + 9 * blow, 14 + 8 * blow, 0, 0, TAU)); if (sp < 0.45) { g.lineWidth = 8; g.strokeStyle = OUT; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 48, -30); g.lineTo(s * 22, -20); g.lineTo(s * 48, -10); g.stroke(); continue; } shape(g, '#ffffff', 6, (z) => z.ellipse(s * 34, -22, 19, 23, 0, 0, TAU)); g.fillStyle = OUT; g.beginPath(); g.arc(s * 34 + 7 - 5 * look, -20 + 11 * look, 10, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 34 + 3 - 5 * look, -24 + 11 * look, 3.5, 0, TAU); g.fill(); }
    shape(g, '#ff86a4', 8, (z) => z.ellipse(0, 18, 38, 28, 0, 0, TAU)); for (const s of [-1, 1]) shape(g, '#a83256', 0, (z) => z.ellipse(s * 13, 17, 7, 10, 0, 0, TAU));
    // Pfeife
    g.save(); g.translate(14, 47); g.rotate(0.12 + 0.08 * blow * Math.sin(t * 60)); shape(g, '#ffd23a', 7, (z) => { z.roundRect(-10, -12, 44, 20, 5); z.moveTo(58, 8); z.arc(40, 8, 20, 0, TAU); }); shape(g, OUT, 0, (z) => z.arc(42, 8, 6, 0, TAU)); g.restore();
    if (blow > 0.05 && el.bt >= 0 || blow > 0.6) for (let i = 0; i < 3; i++) { const an = -0.5 + i * 0.5; g.lineWidth = 9; g.strokeStyle = `rgba(255,255,255,${blow})`; g.lineCap = 'round'; g.beginPath(); g.moveTo(92 + 26 * Math.cos(an), 58 + 34 * Math.sin(an)); g.lineTo(92 + (46 + 20 * blow) * Math.cos(an), 58 + (60 + 20 * blow) * Math.sin(an)); g.stroke(); }
    if (over) for (let i = 0; i < 4; i++) shape(g, MUD, 4, (z) => blob(z, [-58, 40, -12, 66][i], [-38, -56, -66, -8][i], 13 + 5 * (i % 2), 0.5, i + 70));
    g.restore(); lip(g, x, y0 + 66, 116, 34);
  }
  /** Schlamm vor einer Figur, die darin steckt. */
  function lip(g, x, y, w, h) { const c = g.createLinearGradient(0, y - h, 0, y + h); c.addColorStop(0, '#a4673a'); c.addColorStop(0.5, '#8a522b'); c.addColorStop(1, '#7d4826'); shape(g, c, 0, ell(x, y, w, h)); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#4b2815'; g.beginPath(); g.ellipse(x, y - 2, w - 6, h - 6, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,226,190,0.75)'; g.beginPath(); g.ellipse(x, y + 3, w - 8, h - 7, 0, Math.PI * 1.12, Math.PI * 1.5); g.stroke(); g.beginPath(); g.ellipse(x, y + 4, w * 0.62, h * 0.5, 0, Math.PI * 0.2, Math.PI * 0.62); g.stroke(); }
  const FANS = ['GOLDIE', 'TIGER', 'CANDY', 'RUBY', 'BEE', 'ROSIE', 'EMBER', 'PANDA', 'SUNNY'], FANSD = ['OCEAN', 'ZEBRA', 'COMET', 'FERN', 'STEEL', 'AQUA', 'GALAXY', 'COBALT', 'MINT'];
  function fans(g, sim, el) {
    const t = sim.t, by = EBS.KnockoutCast.get('league24').byName, list = [], tiny = el.st9 === 6 || el.ph === 2;
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const q = -s * (272 + i * 92 + (j % 2) * 34), y = s * (252 + j * 88), [x, wy] = X().world(q, y); if (x < -50 || x > 1130) continue; list.push({ s, x, y: wy, i: j * 3 + i }); }
    list.sort((a, b) => a.y - b.y);
    for (const f of list) {
      const m = by[(f.s < 0 ? FANS : FANSD)[f.i % 9]], gain = clamp(f.s * el.D / X().L, -1, 1), won = el.win >= 0 ? (X().sgn(el.win) === f.s ? 1 : -1) : 0, act = won ? (won > 0 ? 1 : 0) : tiny ? 0 : 0.25 + 0.75 * Math.max(0, gain), z = 26 * act * Math.abs(Math.sin(t * 7.2 + f.i * 1.7 + f.s)), mud = el.sh >= 0 && t - el.sh > 0.25 + 0.2 * H(f.i, 3);
      critter(g, { x: f.x, y: f.y - z, r: 37, M: { name: m.name, color: m.color, cm: m }, dog: f.s > 0, t, id: f.i + 30 * (f.s + 2), look: [clamp((X().AX.cx - f.x) / 300, -1, 1), clamp((X().AX.cy + el.D - f.y) / 400, -1, 1)], mood: won < 0 ? 'sad' : won > 0 ? 'win' : gain < -0.6 ? 'fear' : '', mouth: won < 0 ? 'sad' : act > 0.45 ? 'happy' : gain < -0.6 ? 'open' : 'line', wag: act, flop: z / 40, spots: mud ? 0.5 : 0 });
    }
  }
  function squirrel(g, x, y, dir, t) {
    const hop = Math.abs(Math.sin(t * 15)); g.fillStyle = 'rgba(40,50,90,0.25)'; g.beginPath(); g.ellipse(x, y + 44, 58, 15, 0, 0, TAU); g.fill(); g.save(); g.translate(x, y - 34 * hop); g.scale(dir * 1.25, 1.25); g.rotate(-0.12 + 0.2 * hop);
    shape(g, '#c4622a', 7, (z) => { z.moveTo(-22, 20); z.bezierCurveTo(-74, 26, -92, -34, -56, -58); z.bezierCurveTo(-34, -72, -18, -48, -36, -38); z.bezierCurveTo(-52, -26, -38, -2, -16, 4); z.closePath(); }); shape(g, '#e8935a', 0, (z) => { z.moveTo(-34, 10); z.bezierCurveTo(-66, 8, -72, -30, -50, -48); z.bezierCurveTo(-62, -20, -48, 2, -26, 8); z.closePath(); });
    for (const [px, k] of [[-14, 1], [16, -1]]) shape(g, '#a84f1f', 5, (z) => z.ellipse(px + 10 * k * Math.cos(t * 30), 30, 13, 7, 0, 0, TAU));
    shape(g, '#d9742f', 7, (z) => z.ellipse(0, 10, 32, 23, -0.15, 0, TAU)); shape(g, '#ffe6c8', 0, (z) => z.ellipse(6, 17, 19, 11, 0, 0, TAU)); shape(g, '#d9742f', 6, (z) => { z.moveTo(16, -30); z.lineTo(18, -52); z.lineTo(32, -34); z.closePath(); }); shape(g, '#d9742f', 7, (z) => z.ellipse(30, -14, 23, 20, 0, 0, TAU)); shape(g, '#ffe6c8', 0, (z) => z.ellipse(38, -6, 12, 9, 0, 0, TAU)); shape(g, '#160a12', 0, (z) => z.arc(35, -18, 5.5, 0, TAU)); shape(g, '#ffffff', 0, (z) => z.arc(37, -20, 2, 0, TAU)); shape(g, '#160a12', 0, (z) => z.arc(52, -12, 4, 0, TAU));
    shape(g, '#8a5a2c', 5, (z) => z.ellipse(50, 10, 11, 13, 0, 0, TAU)); shape(g, '#5f3a1a', 4, (z) => z.ellipse(50, 0, 13, 6, 0, 0, TAU)); g.restore();
  }
  function lureArt(g, sim, el) {
    if (el.et < 0) return; const a = sim.t - el.et, { lure, world } = X(), [x, y] = world(...lure(el.eg, a));
    if (el.eg) { const [x2] = world(...lure(1, a + 0.03)); squirrel(g, x, y, x2 >= x ? 1 : -1, a); return; }
    g.save(); g.lineCap = 'round'; for (const [w, c] of [[16, 'rgba(255,30,60,0.16)'], [5, 'rgba(255,60,80,0.6)']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-60, 250); g.lineTo(x, y); g.stroke(); }
    const q = g.createRadialGradient(x, y, 2, x, y, 78); q.addColorStop(0, 'rgba(255,40,60,0.95)'); q.addColorStop(0.35, 'rgba(255,40,60,0.45)'); q.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 78, 0, TAU); g.fill(); g.fillStyle = '#ff1f3d'; g.beginPath(); g.arc(x, y, 21, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.restore();
  }

  // ------------------------------------------------------------------ Bild hinter und mit den Figuren
  /** Wackeln des Bildes bei schweren Schlägen. */
  function jolt(sim) {
    let x = 0, y = 0; for (const n of sim.notes) { if (n.kind !== 'tug') continue; const p = n.what === 'stomp' ? 20 : n.what === 'splash' && n.big ? 26 : n.what === 'splash' ? 6 : n.what === 'yank' ? 12 : 0, a = sim.t - n.t; if (!p || a < 0 || a > 0.5) continue; const k = p * Math.exp(-a * 9); x += k * Math.sin(a * 62); y += k * Math.cos(a * 71); }
    return [clamp(x, -30, 30), clamp(y, -30, 30)];
  }
  function view(g, sim) {
    const el = elOf(sim), [jx, jy] = jolt(sim), T = noteOf(sim, 'tiny'), Y = noteOf(sim, 'yank'), k = T ? smooth((sim.t - T.t - 0.35) / 0.85) * (Y ? 1 - smooth((sim.t - Y.t) / 0.35) : 1) : 0; g.translate(jx, jy);
    if (k <= 0) return; const [fx, fy] = X().world(el.q9, el.s9), z = 1 + 0.08 * k, x = fx, y = fy;   // Drehpunkt ist der Winzling, damit der Riese oben im Bild bleibt
    g.translate(x, y); g.scale(z, z); g.translate(-fx, -fy);
  }
  function back(g, sim) {
    const el = elOf(sim), t = sim.t, { world, sgn } = X(); g.save(); view(g, sim); stillImage(g);
    // Schleifspuren: so weit wurde jede Figur schon gezogen
    g.save(); local(g); g.lineCap = 'round'; for (let c = 0; c < 8; c++) { const [q, s] = X().slot(el, c); for (const f of [-22, 22]) { g.lineWidth = 15; g.strokeStyle = c < 4 ? 'rgba(168,96,40,0.34)' : 'rgba(44,92,160,0.3)'; g.beginPath(); g.moveTo(q + f, s + el.dmin * 0.98 - sgn(c < 4 ? 0 : 1) * 30); g.lineTo(q + f, s + Math.min(el.dmax, 160) - sgn(c < 4 ? 0 : 1) * 30); g.stroke(); } } g.restore();
    blots(g, sim, el);
    // Blasen im Schlamm
    for (let i = 0; i < 5; i++) { const p = (t * 0.55 + i * 0.21) % 1, n = Math.floor(t * 0.55 + i * 0.21), q = [-190, 250, 430, 120, -500][i] + 50 * (H(n, i) - 0.5), [x, y] = world(q, 50 * (H(n, i + 9) - 0.4)), r = 5 + 17 * smooth(p / 0.8); if (p > 0.92) continue; g.lineWidth = 5; g.strokeStyle = MUD2; g.fillStyle = MUD3; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,240,220,0.8)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); g.fill(); }
    fans(g, sim, el); pig(g, sim, el);
    const list = cast(sim).map((f) => pose(sim, el, f));
    // Schatten des Riesen, bevor er landet
    const D = list.find((o) => o.drop !== undefined); if (D) { g.fillStyle = `rgba(60,30,40,${0.14 + 0.3 * D.drop})`; g.beginPath(); g.ellipse(D.x, D.gy + 60, 150 - 40 * D.drop, 60 - 14 * D.drop, 0, 0, TAU); g.fill(); }
    g.save(); local(g); rope(g, sim, el); g.restore();
    // Staub an den Füßen bei jedem Zug
    for (const n of sim.notes) { const a = t - n.t; if (n.kind !== 'tug' || n.what !== 'beat' || a < 0 || a > 0.42 || el.win >= 0) continue; for (const o of list) { if (!o.feet || (o.dog ? 1 : 0) !== n.g || o.c === 9 && a > 0.3) continue; for (const s of [-1, 1]) { const k = a / 0.42, r = o.r * (0.16 + 0.34 * k), dx = -o.dir[0] * o.r * (0.95 + 0.5 * k) - o.dir[1] * s * o.r * (0.45 + 0.35 * k), dy = -o.dir[1] * o.r * (0.95 + 0.5 * k) + o.dir[0] * s * o.r * (0.45 + 0.35 * k); g.fillStyle = `rgba(255,250,240,${0.75 * (1 - k)})`; g.beginPath(); g.arc(o.x + dx, o.gy + dy, r, 0, TAU); g.fill(); } } }
    // Kraftschein des Winzlings
    const T = list.find((o) => o.c === 9), ya = since(sim, 'yank'); if (T && el.win < 0 && el.st9 === 0 && ya < 9) { g.save(); g.translate(T.x, T.y); g.rotate(t * 1.6); for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU, w = 0.13, R = 138 + 28 * Math.sin(t * 20 + i * 2); g.fillStyle = i % 2 ? 'rgba(255,214,60,0.85)' : 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(26 * Math.cos(a0), 26 * Math.sin(a0)); g.lineTo(R * Math.cos(a0 - w), R * Math.sin(a0 - w)); g.lineTo(R * Math.cos(a0 + w), R * Math.sin(a0 + w)); g.closePath(); g.fill(); } g.restore(); }
    list.sort((a, b) => (a.z > 60 ? 1 : 0) - (b.z > 60 ? 1 : 0) || a.gy - b.gy);
    for (const o of list) {
      if (o.hide) continue;
      if (o.z > 6 && !o.inMud) { const k = clamp(1 - o.z / 500, 0.35, 1); g.fillStyle = `rgba(80,44,40,${0.26 * k})`; g.beginPath(); g.ellipse(o.x, o.gy + o.r * 0.8, o.r * k, o.r * 0.4 * k, 0, 0, TAU); g.fill(); o.noShadow = true; }
      if (o.inMud) { g.save(); g.beginPath(); g.rect(o.x - 3 * o.r, o.gy - 4 * o.r, 6 * o.r, 4 * o.r + (o.r * 0.76 - (o.gy - world(...X().mudAt(el, o.c))[1] - 26))); g.clip(); critter(g, o); g.restore(); const [mx, my] = world(...X().mudAt(el, o.c)); lip(g, mx, my + 26 + o.r * 0.84, o.r * 1.22, o.r * 0.32); continue; }
      critter(g, o);
      if (o.crown) crown(g, o.x, o.y - o.r * o.sc * 1.02, o.r * o.sc * 0.8 * back1(o.crown));
    }
    g.save(); local(g); for (const f of cast(sim)) { const o = list.find((q) => q.c === f.c); if (o && o.hold) hands(g, f.q, f.s + X().sgn(f.g) * 7 * (o.e || 0), f.r, f.M.color, o.e || 0); } g.restore();
    lureArt(g, sim, el);
    for (const s of [0, 1]) if (!(el.kg === s)) bench(g, sim, el, s);
    // Schweiß
    for (const o of list) if (o.sweat) for (let i = 0; i < 4; i++) { const p = (t * 1.9 + i * 0.25 + o.c * 0.13) % 1, n = Math.floor(t * 1.9 + i * 0.25 + o.c * 0.13), s = H(n, i + o.c) > 0.5 ? 1 : -1, x = o.x + s * (o.r * 0.8 + 50 * p), y = o.y - o.r * 0.7 - 60 * p + 110 * p * p; if (H(n, 5 + i) > o.sweat) continue; g.globalAlpha = 1 - p; shape(g, '#7fd4ff', 4, (z) => { z.moveTo(x, y - 15); z.quadraticCurveTo(x + 11, y + 3, x, y + 9); z.quadraticCurveTo(x - 11, y + 3, x, y - 15); z.closePath(); }); g.globalAlpha = 1; }
    g.restore();
  }
  function crown(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-0.1); shape(g, '#ffd23a', Math.max(4, r * 0.16), (z) => { z.moveTo(-r * 0.7, 0); z.lineTo(-r * 0.82, -r * 0.8); z.lineTo(-r * 0.36, -r * 0.42); z.lineTo(0, -r); z.lineTo(r * 0.36, -r * 0.42); z.lineTo(r * 0.82, -r * 0.8); z.lineTo(r * 0.7, 0); z.closePath(); }); g.restore(); }

  /** Winzling, der (noch) nicht mitmachen darf: hüpft am Rand und meldet sich. */
  function bench(g, sim, el, s) {
    const t = sim.t, d = X().sgn(s), [x, y] = X().world(d * X().SLOT.w[0], d * X().SLOT.w[1]), won = el.win >= 0 ? (el.win === s ? 1 : -1) : 0, c = (t * 0.62 + s * 0.45) % 1, on = won > 0 || (won === 0 && c < 0.42), z = on ? 26 * Math.abs(Math.sin(t * 9 + s)) : 0, L = el.et >= 0 && el.eg === s, [lx, ly] = L ? X().world(...X().lure(s, t - el.et)) : X().world(0, d * 300 + el.D), l = Math.hypot(lx - x, ly - y) || 1;
    g.fillStyle = 'rgba(80,44,40,0.26)'; g.beginPath(); g.ellipse(x, y + 28, 32 - z * 0.3, 11, 0, 0, TAU); g.fill();
    critter(g, { x, y: y - z, r: 34, M: s ? PIP : BEAN, dog: !!s, t, id: 40 + s, band: s ? COOL : '#ff5a3c', noShadow: true, look: [(lx - x) / l, (ly - y) / l], mood: won > 0 ? 'win' : won < 0 ? 'sad' : '', mouth: won < 0 ? 'sad' : on ? 'happy' : 'line', wag: 1, flop: z / 36 });
  }

  // ------------------------------------------------------------------ Schlamm: Spritzer, Flecken, Linse
  /** Klumpen eines Platschers: fliegen im Bogen; wer auf dem Platz landet, hinterlässt einen Fleck. */
  function globs(n, k) {
    const shake = n.what === 'shake', m = shake ? 34 : n.big ? 26 : 12, out = [];
    for (let i = 0; i < m; i++) { const a = TAU * H(i, k * 7 + 1), v = (shake ? 330 + 620 * H(i, k + 2) : (n.big ? 260 : 130) + (n.big ? 520 : 300) * H(i, k + 2)), T = 0.38 + 0.34 * H(i, k + 3), t0 = shake ? 0.62 * H(i, k + 5) : 0; out.push({ t0, T, x: n.x + v * T * Math.cos(a), y: n.y + v * T * Math.sin(a) * 0.8, h: (n.big || shake ? 210 : 130) * (0.5 + 0.7 * H(i, k + 4)), r: (n.big || shake ? 13 : 9) + (n.big || shake ? 19 : 12) * H(i, k + 6), i }); }
    return out;
  }
  const messy = (sim) => sim.notes.filter((n) => n.kind === 'tug' && (n.what === 'splash' || n.what === 'shake') && n.t <= sim.t);
  function blots(g, sim, el) {
    messy(sim).forEach((n, k) => { const a = sim.t - n.t; if (n.what === 'splash') for (let i = 0; i < 2; i++) { const p = clamp(a / 0.7 - i * 0.2, 0, 1); if (p <= 0 || p >= 1) continue; g.lineWidth = 9 * (1 - p); g.strokeStyle = `rgba(255,226,190,${0.7 * (1 - p)})`; g.beginPath(); g.ellipse(n.x, n.y + 24, (n.big ? 130 : 70) + 120 * p, ((n.big ? 130 : 70) + 120 * p) * 0.36, 0, 0, TAU); g.stroke(); }
      for (const b of globs(n, k)) { if (a < b.t0 + b.T) continue; const s = back1((a - b.t0 - b.T) / 0.1); shape(g, '#5a3119', 0, (z) => blob(z, b.x, b.y + 4, b.r * 1.78 * s, 0.5, b.i + k * 13, 0.62)); shape(g, '#93592f', 0, (z) => blob(z, b.x, b.y, b.r * 1.64 * s, 0.5, b.i + k * 13, 0.6)); shape(g, 'rgba(255,238,214,0.75)', 0, ell(b.x - b.r * 0.42, b.y - b.r * 0.36, b.r * 0.42, b.r * 0.13, -0.2)); } });
  }
  function front(g, sim) {
    const t = sim.t; g.save(); view(g, sim);
    messy(sim).forEach((n, k) => { const a = t - n.t;
      if (n.what === 'splash' && a > 0.03 && a < 0.5) { const q = (a - 0.03) / 0.47; g.save(); g.globalAlpha = 1 - smooth((q - 0.8) / 0.2); crownSplash(g, n.x, n.y, n.big, q, k); g.restore(); }
      for (const b of globs(n, k)) { const p = (a - b.t0) / b.T; if (p < 0.1 || p >= 1) continue; const x = lerp(n.x, b.x, p), y = lerp(n.y, b.y, p) - 4 * b.h * p * (1 - p); const vx = (b.x - n.x) / b.T, vy = (b.y - n.y - 4 * b.h * (1 - 2 * p)) / b.T; lump(g, x, y, b.r * (0.9 + 0.4 * Math.sin(p * Math.PI)), b.i + k, Math.atan2(vy, vx), 1 + 0.3 * Math.min(1, Math.hypot(vx, vy) / 1300)); } });
    // Einschlag des Riesen
    const S = noteOf(sim, 'stomp'); if (S) { const a = t - S.t; if (a < 0.55) { const p = 1 - (1 - a / 0.55) ** 3; for (let i = 0; i < 14; i++) { const an = i / 14 * TAU, d = 110 + 130 * p; g.fillStyle = `rgba(255,250,240,${0.9 * (1 - p)})`; g.beginPath(); g.arc(S.x + d * Math.cos(an), S.y + 50 + d * 0.5 * Math.sin(an), 34 * (1 - 0.5 * p) + 10, 0, TAU); g.fill(); } } }
    g.restore();
  }
  /** Schlamm auf der Linse: erst einzelne Kleckse, zum Schluss alles zu. */
  function lens(g, sim, el) {
    if (el.sh < 0) return; const a = sim.t - el.sh, w = sim.t - el.wT - X().C.wipe;
    for (let i = 0; i < 7; i++) { const t0 = 0.12 + 0.07 * i, k = back1((a - t0) / 0.09); if (a < t0) continue; const x = [170, 900, 480, 960, 120, 760, 380][i], y = [420, 640, 1420, 1240, 1160, 1700, 760][i], r = [86, 104, 92, 74, 70, 118, 58][i], run = 70 * smooth((a - t0) / 1.2); splat(g, x, y, r * k, run, i + 5); }
    if (w > 0) for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) { const n = j * 5 + i, t0 = 0.24 * H(n, 11), k = back1((w - t0) / 0.13); if (w < t0) continue; splat(g, 108 + i * 216 + 60 * (H(n, 12) - 0.5), 100 + j * 215 + 60 * (H(n, 13) - 0.5), 205 * k, 0, n + 40, true); }
    if (w > 0.37) { const c = g.createLinearGradient(0, 0, 0, 1920); c.addColorStop(0, '#93592f'); c.addColorStop(0.5, '#85502b'); c.addColorStop(1, '#6a3c1e'); g.fillStyle = c; g.fillRect(0, 0, 1080, 1920); }
    if (w > 0.2) { g.save(); g.globalAlpha = clamp((w - 0.2) / 0.16, 0, 1); g.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = 1080 * H(i, 21), y = 66 * i, u = 90 + 150 * H(i, 23), b = 24 + 34 * H(i, 24); for (const [d, l, c] of [[0, 26, 'rgba(74,38,18,0.4)'], [18, 9, 'rgba(236,184,130,0.5)']]) { g.lineWidth = l; g.strokeStyle = c; g.beginPath(); g.moveTo(x - u, y + d + b * 0.4); g.bezierCurveTo(x - u * 0.4, y + d - b, x + u * 0.3, y + d + b, x + u, y + d - b * 0.3); g.stroke(); } } g.restore(); }
    // mit dem Finger in den Schlamm geschrieben, führt zurück an den Anfang
    const q = w - 0.31; if (q > 0) { g.save(); g.translate(520, 860); g.rotate(-0.1); const z = pop0(q), s = 'REMATCH?'; g.scale(z, z); g.globalAlpha = Math.min(1, q / 0.08); g.font = `900 162px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#5a361d'; g.strokeText(s, 0, 0); g.lineWidth = 10; g.strokeStyle = '#c1905c'; g.strokeText(s, 0, 3); g.fillStyle = CREAM; g.fillText(s, 0, 0); paw(g, -150, 190, 64, -0.3, '#5a361d'); paw(g, 150, 200, 64, 0.35, '#5a361d'); g.restore(); }
  }
  const pop0 = (a) => 1 + 0.14 * Math.max(0, 1 - a / 0.16);
  function splat(g, x, y, r, run, seed, plain) {
    if (r <= 1) return; const n = 9; g.lineCap = 'round'; g.strokeStyle = MUD; if (run > 2) { g.lineWidth = r * 0.34; g.beginPath(); g.moveTo(x + r * 0.2, y); g.lineTo(x + r * 0.2, y + r * 0.7 + run); g.moveTo(x - r * 0.34, y); g.lineTo(x - r * 0.34, y + r * 0.6 + run * 0.6); g.stroke(); }
    shape(g, MUD, 0, (z) => blob(z, x, y, r, 0.34, seed)); for (let i = 0; i < n; i++) { const a = i / n * TAU + H(seed, i), d = r * (1.02 + 0.32 * H(seed, i + 20)), q = r * (0.12 + 0.13 * H(seed, i + 30)); g.lineWidth = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a)); g.stroke(); g.fillStyle = MUD; g.beginPath(); g.arc(x + d * Math.cos(a), y + d * Math.sin(a), q * 0.9, 0, TAU); g.fill(); }
    if (plain) return;
    shape(g, 'rgba(255,226,190,0.5)', 0, (z) => z.ellipse(x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.11, -0.6, 0, TAU)); shape(g, 'rgba(80,46,24,0.35)', 0, (z) => z.ellipse(x + r * 0.2, y + r * 0.36, r * 0.44, r * 0.2, -0.4, 0, TAU));
  }

  // ------------------------------------------------------------------ Texte
  function overlay(P, g) { g.save(); try { texts(P.sim, g); } finally { g.restore(); } }
  function texts(sim, g) {
    const el = elOf(sim), t = sim.t, { C } = X(), cx = 490, pop = (a, q = 0.4) => 1 + q * Math.max(0, 1 - a / 0.18);
    const line = (s, x, y, size, col, k, z = 1, max = 880) => { if (k > 0) A.text(g, s, x, y, size * z, { align: 'center', weight: 900, spacing: 2, outline: true, color: col, alpha: k, max }); };
    // Ereignisse stehen links oben in einer Spalte, damit das Seil und der Riese frei bleiben
    const head = (rows, col, a, sub, dur = 1.5, size = 134) => { const k = fade(a, 0.05, dur, 0.25), x = 318; rows.forEach((s, i) => line(s, x, 210 + i * size * 0.94, size, col, k, pop(a, 0.5), 560)); if (sub) line(sub, x, 210 + (rows.length - 1) * size * 0.94 + 66, 52, '#ffffff', fade(a - 0.22, 0.08, dur - 0.22, 0.25), 1, 540); };
    if (el.win >= 0) {
      const a = t - el.wT - 0.25, w = el.win, oh = t - el.wT - (C.shake - 0.42), k = fade(a, 0.08, 99, 0.3), hero = el.kg === w; if (a < 0) return;
      line(w ? 'DOGS WIN!' : 'CATS WIN!', cx, 212, 160, w ? '#6cc0ff' : '#ffb03a', k, pop(a, 0.6)); if (oh < 0) line(hero ? `TINY ${w ? 'PIP' : 'BEAN'} DID THAT!` : 'TOO BIG TO LOSE!', cx, 304, 72, '#ffe27a', fade(a - 0.3, 0.1, 99, 0.3)); else line('OH NO… DON\'T SHAKE!', cx, 304, 72, '#ff8a7a', 1, pop(oh, 0.35));
      return;
    }
    // Erstes Bild: die Frage an den Zuschauer
    const h = fade(t + 1, 0.01, 2.75, 0.3);
    if (h > 0) { line('CATS', 222, 206, 146, '#ffa62e', h); line('VS', 490, 194, 78, '#ffffff', h); line('DOGS', 764, 206, 146, '#5cb8ff', h); line('PICK YOUR TEAM!', 322, 292, 62, '#ffe27a', h, 1 + 0.03 * Math.sin(t * 9)); }
    const go = since(sim, 'go'); if (go < 0.9) { const [px, py] = X().world(-378, 6); line('PULL!', px + 96, py - 150, 92, '#ffffff', fade(go, 0.04, 0.5, 0.25), pop(go, 0.35)); }
    const L = noteOf(sim, 'lure'); if (L && t - L.t < 2) { const a = t - L.t; if (L.g) head(['SQUIRREL!'], '#ffd84a', a, 'DOGS FORGOT THE ROPE', 1.6, 116); else head(['LASER!'], '#ff4a5e', a, 'CATS CAN\'T RESIST', 1.6); }
    const B = noteOf(sim, 'big'), T = noteOf(sim, 'tiny'), Y = noteOf(sim, 'yank'), b = B ? t - B.t - C.drop : -1;
    if (B && b >= 0 && !T && b < 2) head(['BIG', B.g ? 'TANK!' : 'CHONK!'], B.g ? '#6cc0ff' : '#ffb03a', b, B.g ? 'JOINS THE DOGS' : 'JOINS THE CATS', 1.4);
    if (T && !Y) { const a = t - T.t, q = t - T.t - C.run; if (q < 0) head(['TINY', T.g ? 'PIP!' : 'BEAN!'], T.g ? '#6cc0ff' : '#ffb03a', a, 'HERE TO HELP', 9); else head(['SERIOUSLY?'], '#ffffff', q, null, 9, 112); }
    if (Y) { const a = t - Y.t; head(['WAIT,', 'WHAT?!'], '#ffe14a', a, null, 2.4); }
    // Ausrufezeichen, wenn jemand die Ablenkung sieht; Bellen und Miauen beim Riesen
    for (const f of cast(sim)) { const o = pose(sim, el, f); if (o.bang !== undefined && o.bang > -0.3) line('!', o.x + Math.sign(f.q || 1) * (o.r + 34), o.y - 30, 104, '#ff3b4e', 1, pop(o.bang + 0.3, 0.5)); if (f.c === 9 && o.z !== undefined && f.st === 6) line(f.g ? 'yip!' : 'mew!', clamp(o.x + 128, 140, 880), o.y - 78, 62, '#ffffff', 1); }
  }
  /** Ganz zuletzt, auch über dem Konfetti: Schlamm auf der Linse. */
  function last(g, sim) { g.save(); try { lens(g, sim, elOf(sim)); } finally { g.restore(); } }
  EBS.KnockoutTugwarArt = { install, back, front, overlay, last, critter, parts: { BREED, eyesOf, muzzle, gear, tailOf, squirrel } };   // parts: Einzelteile für CHONK (levels/chonk-art.js)
})(typeof window !== 'undefined' ? window : globalThis);
