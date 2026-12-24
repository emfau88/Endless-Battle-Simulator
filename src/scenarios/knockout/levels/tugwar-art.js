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
  const TAU = Math.PI * 2, OUT = '#2b1a24', MUD = '#8a5a35', MUD2 = '#6b4226', MUD3 = '#a97a4d', CREAM = '#fff4e2';
  const WARM = '#ff8a1f', COOL = '#2f86f0', PAD = 40;
  const CHONK = { name: 'CHONK', color: '#ffb25e', cm: { name: 'CHONK', color: '#ffb25e' } }, TANK = { name: 'TANK', color: '#8ba3cc', cm: { name: 'TANK', color: '#8ba3cc' } };
  const BEAN = { name: 'BEAN', color: '#ffe2c4', cm: { name: 'BEAN', color: '#ffe2c4' } }, PIP = { name: 'PIP', color: '#ffc861', cm: { name: 'PIP', color: '#ffc861' } };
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
      g.save(); g.translate(s * 372, s * 196); g.font = `900 158px ${A.S.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = s < 0 ? WARM : COOL; g.strokeText(s < 0 ? 'CATS' : 'DOGS', 0, 6); g.fillStyle = '#ffffff'; g.fillText(s < 0 ? 'CATS' : 'DOGS', 0, 6); g.restore();
    }
    // Graben: Rand aus Erde, innen dunkle Wand (Licht von oben), dann der Schlamm
    const band = (o0, o1) => { g.beginPath(); for (let q = -1300; q <= 1300; q += 20) g[q === -1300 ? 'moveTo' : 'lineTo'](q, edge(q, -1) + o0); for (let q = 1300; q >= -1300; q -= 20) g.lineTo(q, edge(q, 1) + o1); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(80,40,20,0.4)'; g.shadowBlur = 16; band(-16, 16); g.fillStyle = '#c08a52'; g.fill(); g.restore();
    band(-16, 16); g.lineWidth = 8; g.strokeStyle = OUT; g.stroke();
    band(0, 0); g.fillStyle = '#4b2c1a'; g.fill(); g.lineWidth = 7; g.strokeStyle = OUT; g.stroke();
    g.save(); band(3, -3); g.clip(); band(26, -4); g.fillStyle = MUD; g.fill();
    for (let i = 0; i < 34; i++) { const q = -760 + 1520 * H(i, 7), s = -62 + 140 * H(i, 8), r = 34 + 60 * H(i, 9); shape(g, i % 3 ? 'rgba(107,66,38,0.55)' : 'rgba(158,108,66,0.5)', 0, (z) => blob(z, q, s, r, 0.4, i + 20, 0.32)); }
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,226,190,0.55)'; g.lineWidth = 7; for (let i = 0; i < 18; i++) { const q = -740 + 1480 * H(i, 17), s = -50 + 122 * H(i, 18), w = 16 + 34 * H(i, 19); g.beginPath(); g.moveTo(q - w, s); g.quadraticCurveTo(q, s - 9, q + w, s); g.stroke(); }
    g.restore();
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
  /** Murmel als Katze oder Hund. o: x, y, r, M, dog, look, mood, brow (Anstrengung 0…1), mouth, dir (weg vom Graben),
   *  pull 0…1, rot, sc, muddy (ganz braun), spots (Spritzer), band (Stirnband), wag, noShadow, feet. */
  function critter(g, o) {
    const { x, y, r, dog, t } = o, dir = o.dir || [0, -1], M = o.M, base = o.muddy ? '#80512f' : M.color, dark = mix(base, '#1a0c18', 0.3), lw = Math.max(3, r * 0.1), pull = o.pull || 0;
    if (!o.noShadow) { g.fillStyle = 'rgba(80,44,40,0.28)'; g.beginPath(); g.ellipse(x + r * 0.12, y + r * 0.82, r * 0.98, r * 0.4, 0, 0, TAU); g.fill(); }
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc && o.sc !== 1) g.scale(o.sc, o.sc);
    // Ziehen: am Seil entlang gestreckt, quer schmaler
    if (pull > 0.01) { const a = Math.atan2(dir[1], dir[0]); g.rotate(a); g.scale(1 + 0.1 * pull, 1 - 0.07 * pull); g.rotate(-a); }
    // Schwanz
    const wag = (o.wag || 0) * Math.sin(t * (dog ? 22 : 5) + (o.id || 0)); g.lineCap = 'round'; g.lineJoin = 'round';
    const tx = dir[0] * r * 0.8 + r * 0.42, ty = dir[1] * r * 0.8 + r * 0.05;
    for (const [w, c] of [[r * (dog ? 0.42 : 0.36), OUT], [r * (dog ? 0.24 : 0.19), base]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(tx * 0.8, ty * 0.8); if (dog) g.quadraticCurveTo(tx + r * 0.35, ty - r * 0.1 + wag * r * 0.3, tx + r * 0.5 + wag * r * 0.25, ty - r * 0.42 + wag * r * 0.4); else g.bezierCurveTo(tx + r * 0.6, ty + r * 0.2, tx + r * 0.9, ty - r * 0.3 + wag * r * 0.3, tx + r * (0.52 + 0.2 * wag), ty - r * 0.78); g.stroke(); }
    // Füße stemmen sich zum Graben hin
    if (o.feet) for (const s of [-1, 1]) { const fx = -dir[0] * r * 0.86 - dir[1] * s * r * 0.42, fy = -dir[1] * r * 0.86 + dir[0] * s * r * 0.42; shape(g, mix(base, '#ffffff', 0.5), lw * 0.9, (z) => z.ellipse(fx, fy, r * 0.27, r * 0.21, 0, 0, TAU)); }
    const flop = o.flop || 0;
    if (!dog) for (const s of [-1, 1]) {                                        // Katzenohren
      g.save(); g.rotate(s * (0.62 + 0.12 * pull + 0.5 * (o.sad || 0))); shape(g, base, lw, (z) => { z.moveTo(-r * 0.4, -r * 0.78); z.quadraticCurveTo(-r * 0.16, -r * 1.22, s * r * 0.08, -r * 1.52); z.quadraticCurveTo(r * 0.24, -r * 1.2, r * 0.4, -r * 0.78); z.closePath(); });
      shape(g, o.muddy ? '#5a351d' : '#ff9db4', 0, (z) => { z.moveTo(-r * 0.2, -r * 0.92); z.quadraticCurveTo(-r * 0.06, -r * 1.14, s * r * 0.05, -r * 1.33); z.quadraticCurveTo(r * 0.13, -r * 1.14, r * 0.21, -r * 0.92); z.closePath(); }); g.restore();
    }
    A.marble(g, 0, 0, r, o.muddy ? 'X' : M.name, base, 0, { noShadow: true, cm: o.muddy ? { name: 'X', color: base } : M.cm, mood: o.mood || '', look: o.look || [0, 0], t, id: o.id || 0 });
    if (o.muddy) { g.save(); g.beginPath(); g.arc(0, 0, r * 0.93, 0, TAU); g.clip(); shape(g, M.color, 0, (z) => blob(z, r * 0.74, r * 0.3, r * 0.42, 0.5, (o.id || 0) + 3)); shape(g, M.color, 0, (z) => blob(z, -r * 0.7, -r * 0.62, r * 0.2, 0.5, (o.id || 0) + 5)); shape(g, 'rgba(255,230,200,0.5)', 0, (z) => z.ellipse(-r * 0.36, -r * 0.62, r * 0.2, r * 0.09, -0.6, 0, TAU)); g.restore(); }
    if (o.big && !o.muddy) { g.save(); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.clip(); g.lineCap = 'round'; g.strokeStyle = dog ? '#5c74a3' : '#e07a22'; g.lineWidth = r * 0.13;
      for (const [a0, l] of [[-1.57, 0.36], [-1.92, 0.26], [-1.22, 0.26], [0.12, 0.26], [0.42, 0.22], [3.02, 0.26], [2.72, 0.22]]) { g.beginPath(); g.moveTo(r * Math.cos(a0), r * Math.sin(a0)); g.lineTo(r * (1 - l) * Math.cos(a0), r * (1 - l) * Math.sin(a0)); g.stroke(); } g.restore(); }
    if (o.spots) { g.save(); g.beginPath(); g.arc(0, 0, r * 0.97, 0, TAU); g.clip(); for (let i = 0; i < 5; i++) if (H(i, o.id + 9) < o.spots * 1.2) { const a = TAU * H(i, o.id), d = r * (0.55 + 0.4 * H(i, o.id + 2)); shape(g, MUD, r * 0.05, (z) => blob(z, d * Math.cos(a), d * Math.sin(a), r * (0.2 + 0.2 * H(i, o.id + 4)), 0.5, i + o.id)); } g.restore(); }
    if (dog) for (const s of [-1, 1]) {                                         // Schlappohren, klappen beim Ziehen hoch
      g.save(); g.translate(s * r * 0.62, -r * 0.72); g.rotate(s * (-0.12 - 0.5 * pull - 1.0 * flop + 0.25 * (o.sad || 0)) + 0.06 * Math.sin(t * 9 + (o.id || 0)));
      shape(g, dark, lw, (z) => { z.moveTo(-s * r * 0.22, -r * 0.04); z.quadraticCurveTo(s * r * 0.2, -r * 0.34, s * r * 0.5, r * 0.06); z.bezierCurveTo(s * r * 0.8, r * 0.5, s * r * 0.62, r * 0.98, s * r * 0.36, r * 0.92); z.bezierCurveTo(s * r * 0.12, r * 0.86, s * r * 0.22, r * 0.4, -s * r * 0.22, -r * 0.04); z.closePath(); }); g.restore();
    }
    // Schnauze
    const ny = r * 0.24;
    if (dog) { shape(g, mix(base, '#ffffff', 0.62), lw * 0.6, (z) => z.ellipse(0, r * 0.44, r * 0.4, r * 0.29, 0, 0, TAU)); shape(g, '#2a1a24', 0, (z) => z.ellipse(0, ny, r * 0.19, r * 0.13, 0, 0, TAU)); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-r * 0.05, ny - r * 0.05, r * 0.06, r * 0.03, 0, 0, TAU); g.fill(); }
    else { shape(g, '#ff6f91', lw * 0.5, (z) => { z.moveTo(-r * 0.11, ny - r * 0.05); z.quadraticCurveTo(0, ny - r * 0.1, r * 0.11, ny - r * 0.05); z.quadraticCurveTo(r * 0.06, ny + r * 0.08, 0, ny + r * 0.09); z.quadraticCurveTo(-r * 0.06, ny + r * 0.08, -r * 0.11, ny - r * 0.05); z.closePath(); });
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = Math.max(2, r * 0.05); for (const s of [-1, 1]) for (const d of [-0.05, 0.12]) { g.beginPath(); g.moveTo(s * r * 0.44, r * (0.3 + d)); g.lineTo(s * r * 1.12, r * (0.22 + d * 2.6)); g.stroke(); } }
    // Mund
    const my = r * 0.52, mo = o.mouth || 'line'; g.lineWidth = Math.max(2.5, r * 0.07); g.strokeStyle = OUT;
    if (mo === 'grit') { shape(g, '#ffffff', r * 0.08, (z) => z.roundRect(-r * 0.27, my - r * 0.11, r * 0.54, r * 0.23, r * 0.08)); g.lineWidth = Math.max(1.5, r * 0.035); g.beginPath(); for (const k of [-0.13, 0, 0.13]) { g.moveTo(k * r, my - r * 0.1); g.lineTo(k * r, my + r * 0.11); } g.moveTo(-r * 0.26, my); g.lineTo(r * 0.26, my); g.stroke(); }
    else if (mo === 'open') { shape(g, '#6d1226', r * 0.08, (z) => z.ellipse(0, my + r * 0.04, r * 0.17, r * 0.19, 0, 0, TAU)); }
    else if (mo === 'happy') { shape(g, '#6d1226', r * 0.08, (z) => { z.moveTo(-r * 0.27, my - r * 0.08); z.quadraticCurveTo(0, my + r * 0.02, r * 0.27, my - r * 0.08); z.quadraticCurveTo(r * 0.2, my + r * 0.3, 0, my + r * 0.3); z.quadraticCurveTo(-r * 0.2, my + r * 0.3, -r * 0.27, my - r * 0.08); z.closePath(); }); shape(g, '#ff7a92', 0, (z) => z.ellipse(0, my + r * 0.2, r * 0.13, r * (dog ? 0.2 : 0.09), 0, 0, TAU)); }
    else if (mo === 'sad') { g.beginPath(); g.arc(0, my + r * 0.2, r * 0.17, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else { g.beginPath(); g.moveTo(-r * 0.15, my - r * 0.06); g.quadraticCurveTo(-r * 0.06, my + r * 0.08, 0, my - r * 0.06); g.quadraticCurveTo(r * 0.06, my + r * 0.08, r * 0.15, my - r * 0.06); g.stroke(); }
    // Zornige Brauen beim Ziehen
    if (o.brow) for (const [w, c] of [[r * 0.24, 'rgba(255,255,255,0.75)'], [r * 0.13, OUT]]) { g.lineWidth = w; g.strokeStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.64, -r * (0.56 + 0.1 * o.brow)); g.lineTo(s * r * 0.13, -r * (0.42 - 0.04 * o.brow)); g.stroke(); } }
    if (o.band) { g.lineWidth = r * 0.27; g.strokeStyle = OUT; const a0 = -Math.PI * 0.82, a1 = -Math.PI * 0.18; const arc = () => { g.beginPath(); g.moveTo(r * 0.93 * Math.cos(a0), r * 0.93 * Math.sin(a0)); g.quadraticCurveTo(0, -r * 0.62, r * 0.93 * Math.cos(a1), r * 0.93 * Math.sin(a1)); g.stroke(); }; g.lineCap = 'butt'; arc(); g.lineWidth = r * 0.16; g.strokeStyle = o.band; arc(); }
    g.restore();
  }
  /** Pfoten, die das Seil umfassen (im Bezug des Seils). */
  function hands(g, q, s, r, col, e) { for (const d of [-0.34, 0.2]) { const y = s + d * r - 2 * e; shape(g, mix(col, '#ffffff', 0.55), Math.max(3, r * 0.09), (z) => z.roundRect(-r * 0.36, y - r * 0.15, r * 0.72, r * 0.3, r * 0.15)); g.strokeStyle = OUT; g.lineWidth = Math.max(2, r * 0.05); g.beginPath(); for (const k of [-0.1, 0.1]) { g.moveTo(k * r, y - r * 0.02); g.lineTo(k * r, y + r * 0.13); } g.stroke(); } }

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
      else { z = 46 * Math.abs(Math.sin(a * 13)); o.mouth = 'happy'; o.wag = 1; o.flop = 0.7 * Math.abs(Math.sin(a * 13)); o.look = [-ux, -uy]; }
    } else if (f.st === 3) {
      if (a < 0) Object.assign(o, { mood: 'fear', mouth: 'open', feet: true, hold: true, look: [-ux, -uy], flop: 0.8 });
      else { const k = clamp(a / C.fly, 0, 1), [mq, ms] = X().mudAt(el, f.c), [mx, my] = world(mq, ms); x = lerp(x, mx, k); y = lerp(y, my, k); z = (f.c === 8 ? 270 : 190) * Math.sin(k * Math.PI); o.rot = (f.c % 2 ? 1 : -1) * TAU * smooth(k); o.mood = 'hit'; o.mouth = 'open'; o.sc = 1 + 0.16 * Math.sin(k * Math.PI); o.flop = 1; }
    } else if (f.st === 4) {
      const dip = a < 0.5 ? 1 - smooth((a - 0.12) / 0.38) : 0, sh = el.sh >= 0 && noteOf(sim, 'shake').c === f.c ? t - el.sh : -1; y += 1 + f.r * 1.1 * dip + 3 * Math.sin(t * 2.6 + f.c);
      Object.assign(o, { inMud: true, muddy: true, sad: 1, mouth: 'sad', mood: a < 0.75 ? 'dizzy' : 'sad', look: [0, -0.2], noShadow: true, hide: dip > 0.92 });
      if (sh >= 0) { if (sh < 0.85) { o.rot = 0.34 * Math.sin(sh * 46) * Math.min(1, sh * 8) * (1 - smooth((sh - 0.55) / 0.3)); o.mood = 'hit'; o.mouth = 'grit'; o.flop = 1; o.sad = 0; x += 9 * Math.sin(sh * 46 + 1); } if (sh > 0.42) { o.muddy = false; o.spots = 0.4; } if (sh >= 0.85) { o.mood = 'win'; o.mouth = 'happy'; o.sad = 0; } }
      else if (el.sh < 0 && t - el.wT > C.shake - 0.4 && f.c === (el.st8 === 4 ? 8 : (1 - el.win) * 4)) { o.mood = ''; o.brow = 1; o.mouth = 'line'; o.sad = 0; }
    } else if (f.st === 7) {
      const k = smooth(a / 0.35), j = clamp((a - C.cheer) / 0.25, 0, 1), sh = el.sh >= 0 ? t - el.sh : -1; x += ux * 64 * k; y += uy * 64 * k; z = 30 * Math.sin(clamp(a / 0.35, 0, 1) * Math.PI);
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
  function lip(g, x, y, w, h) { shape(g, MUD, 0, (z) => z.ellipse(x, y, w, h, 0, 0, TAU)); g.lineWidth = 7; g.strokeStyle = MUD2; g.beginPath(); g.ellipse(x, y - 2, w - 6, h - 6, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,226,190,0.6)'; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y + 4, w * 0.62, h * 0.5, 0, Math.PI * 0.2, Math.PI * 0.62); g.stroke(); }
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
    if (k <= 0) return; const [fx, fy] = X().world(el.q9, el.s9), z = 1 + 0.24 * k, x = clamp(lerp(fx, 480, 0.5 * k), 1080 - z * (1080 - fx), z * fx), y = clamp(lerp(fy, 1120, 0.7 * k), 1920 - z * (1920 - fy), z * fy);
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
    const T = list.find((o) => o.c === 9), ya = since(sim, 'yank'); if (T && el.win < 0 && el.st9 === 0 && ya < 9) { g.save(); g.translate(T.x, T.y); g.rotate(t * 1.6); for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU, w = 0.13, R = 120 + 26 * Math.sin(t * 20 + i * 2); g.fillStyle = i % 2 ? 'rgba(255,214,60,0.85)' : 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(26 * Math.cos(a0), 26 * Math.sin(a0)); g.lineTo(R * Math.cos(a0 - w), R * Math.sin(a0 - w)); g.lineTo(R * Math.cos(a0 + w), R * Math.sin(a0 + w)); g.closePath(); g.fill(); } g.restore(); }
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
    const shake = n.what === 'shake', m = shake ? 46 : n.big ? 34 : 15, out = [];
    for (let i = 0; i < m; i++) { const a = TAU * H(i, k * 7 + 1), v = (shake ? 330 + 620 * H(i, k + 2) : (n.big ? 260 : 130) + (n.big ? 520 : 300) * H(i, k + 2)), T = 0.38 + 0.34 * H(i, k + 3), t0 = shake ? 0.62 * H(i, k + 5) : 0; out.push({ t0, T, x: n.x + v * T * Math.cos(a), y: n.y + v * T * Math.sin(a) * 0.8, h: (n.big || shake ? 210 : 130) * (0.5 + 0.7 * H(i, k + 4)), r: (n.big || shake ? 13 : 9) + (n.big || shake ? 19 : 12) * H(i, k + 6), i }); }
    return out;
  }
  const messy = (sim) => sim.notes.filter((n) => n.kind === 'tug' && (n.what === 'splash' || n.what === 'shake') && n.t <= sim.t);
  function blots(g, sim, el) {
    messy(sim).forEach((n, k) => { const a = sim.t - n.t; if (n.what === 'splash') for (let i = 0; i < 2; i++) { const p = clamp(a / 0.7 - i * 0.2, 0, 1); if (p <= 0 || p >= 1) continue; g.lineWidth = 9 * (1 - p); g.strokeStyle = `rgba(255,226,190,${0.7 * (1 - p)})`; g.beginPath(); g.ellipse(n.x, n.y + 24, (n.big ? 130 : 70) + 120 * p, ((n.big ? 130 : 70) + 120 * p) * 0.36, 0, 0, TAU); g.stroke(); }
      for (const b of globs(n, k)) { if (a < b.t0 + b.T) continue; const s = back1((a - b.t0 - b.T) / 0.1); shape(g, MUD, 0, (z) => blob(z, b.x, b.y, b.r * 1.7 * s, 0.5, b.i + k * 13, 0.62)); shape(g, 'rgba(255,226,190,0.4)', 0, (z) => z.ellipse(b.x - b.r * 0.4, b.y - b.r * 0.35, b.r * 0.45, b.r * 0.16, 0, 0, TAU)); } });
  }
  function front(g, sim) {
    const t = sim.t; g.save(); view(g, sim);
    messy(sim).forEach((n, k) => { const a = t - n.t;
      if (n.what === 'splash' && a > 0.045 && a < 0.46) { const q = a / 0.46, w = (n.big ? 190 : 104) * (q < 0.2 ? 0.5 + 2.5 * q : 1); g.save(); g.globalAlpha = 1 - smooth((q - 0.78) / 0.22); const S = []; for (let i = 0; i < 7; i++) { const u = (i / 6 - 0.5) * 2; S.push({ u, h: (n.big ? 330 : 170) * Math.sin(Math.min(1, q * 1.1) * Math.PI) * (1 - 0.45 * u * u) * (0.72 + 0.56 * H(i, k)), x: n.x + u * w * (0.62 + 0.5 * q), b: (n.big ? 52 : 28) * (1 - 0.55 * q) }); }
        for (const pass of [0, 1]) { for (const s of S) { if (s.h < 46) continue; const tx = s.x + s.u * 60 * (0.5 + q), ty = n.y + 26 - s.h, rr = s.b * 0.62; const draw = (z) => { z.moveTo(s.x - s.b, n.y + 40); z.quadraticCurveTo(s.x - s.b * 0.5 + s.u * 14, n.y - s.h * 0.4, tx - rr, ty); z.arc(tx, ty, Math.max(1, rr), Math.PI, 0); z.quadraticCurveTo(s.x + s.b * 0.5 + s.u * 14, n.y - s.h * 0.4, s.x + s.b, n.y + 40); z.closePath(); }; if (pass) shape(g, '#a87242', 0, draw); else shape(g, null, 16, draw, '#3d2214'); }
          const base = (z) => z.ellipse(n.x, n.y + 36, w * (0.8 + 0.4 * q), w * 0.26 * (1 - 0.5 * q), 0, 0, TAU); if (pass) shape(g, '#a87242', 0, base); else shape(g, null, 16, base, '#3d2214'); }
        for (const s of S) if (s.h > 60) shape(g, '#d9ab78', 0, (z) => z.ellipse(s.x + s.u * 34 - s.b * 0.12, n.y - s.h * 0.55, s.b * 0.15, s.h * 0.22, s.u * 0.3, 0, TAU)); g.restore(); }
      for (const b of globs(n, k)) { const p = (a - b.t0) / b.T; if (p < 0.1 || p >= 1) continue; const x = lerp(n.x, b.x, p), y = lerp(n.y, b.y, p) - 4 * b.h * p * (1 - p); shape(g, '#a06b3e', 7, (z) => blob(z, x, y, b.r * (1 + 0.5 * Math.sin(p * Math.PI)), 0.35, b.i, 1, 8), '#3d2214'); shape(g, '#d9ab78', 0, (z) => z.ellipse(x - b.r * 0.3, y - b.r * 0.35, b.r * 0.35, b.r * 0.22, -0.5, 0, TAU)); } });
    // Einschlag des Riesen
    const S = noteOf(sim, 'stomp'); if (S) { const a = t - S.t; if (a < 0.55) { const p = 1 - (1 - a / 0.55) ** 3; for (let i = 0; i < 14; i++) { const an = i / 14 * TAU, d = 110 + 130 * p; g.fillStyle = `rgba(255,250,240,${0.9 * (1 - p)})`; g.beginPath(); g.arc(S.x + d * Math.cos(an), S.y + 50 + d * 0.5 * Math.sin(an), 34 * (1 - 0.5 * p) + 10, 0, TAU); g.fill(); } } }
    g.restore();
  }
  /** Schlamm auf der Linse: erst einzelne Kleckse, zum Schluss alles zu. */
  function lens(g, sim, el) {
    if (el.sh < 0) return; const a = sim.t - el.sh, w = sim.t - el.wT - X().C.wipe;
    for (let i = 0; i < 7; i++) { const t0 = 0.12 + 0.07 * i, k = back1((a - t0) / 0.09); if (a < t0) continue; const x = [170, 900, 480, 960, 120, 760, 380][i], y = [420, 640, 1420, 1240, 1160, 1700, 760][i], r = [86, 104, 92, 74, 70, 118, 58][i], run = 70 * smooth((a - t0) / 1.2); splat(g, x, y, r * k, run, i + 5); }
    if (w > 0) for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) { const n = j * 5 + i, t0 = 0.24 * H(n, 11), k = back1((w - t0) / 0.13); if (w < t0) continue; splat(g, 108 + i * 216 + 60 * (H(n, 12) - 0.5), 100 + j * 215 + 60 * (H(n, 13) - 0.5), 205 * k, 0, n + 40, true); }
    if (w > 0.37) { g.fillStyle = MUD; g.fillRect(0, 0, 1080, 1920); }
    if (w > 0.2) { g.save(); g.globalAlpha = clamp((w - 0.2) / 0.16, 0, 1); for (let i = 0; i < 26; i++) shape(g, i % 2 ? 'rgba(107,66,38,0.4)' : 'rgba(169,122,77,0.34)', 0, (z) => blob(z, 1080 * H(i, 21), 1920 * H(i, 22), 60 + 130 * H(i, 23), 0.5, i + 3, 0.7)); g.restore(); }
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
    const head = (rows, col, a, sub, dur = 1.5, size = 134) => { const k = fade(a, 0.05, dur, 0.25), x = 318; rows.forEach((s, i) => line(s, x, 246 + i * size * 0.94, size, col, k, pop(a, 0.5), 560)); if (sub) line(sub, x, 246 + (rows.length - 1) * size * 0.94 + 68, 54, '#ffffff', fade(a - 0.22, 0.08, dur - 0.22, 0.25), 1, 540); };
    if (el.win >= 0) {
      const a = t - el.wT - 0.25, w = el.win, oh = t - el.wT - (C.shake - 0.42), k = fade(a, 0.08, 99, 0.3), hero = el.kg === w; if (a < 0) return;
      line(w ? 'DOGS WIN!' : 'CATS WIN!', cx, 244, 166, w ? '#6cc0ff' : '#ffb03a', k, pop(a, 0.6)); if (oh < 0) line(hero ? `TINY ${w ? 'PIP' : 'BEAN'} DID THAT!` : 'TOO BIG TO LOSE!', cx, 340, 74, '#ffe27a', fade(a - 0.3, 0.1, 99, 0.3)); else line('OH NO… DON\'T SHAKE!', cx, 340, 74, '#ff8a7a', 1, pop(oh, 0.35));
      return;
    }
    // Erstes Bild: die Frage an den Zuschauer
    const h = fade(t + 1, 0.01, 2.75, 0.3);
    if (h > 0) { line('CATS', 222, 246, 146, '#ffa62e', h); line('VS', 490, 234, 78, '#ffffff', h); line('DOGS', 764, 246, 146, '#5cb8ff', h); line('PICK YOUR TEAM!', 392, 340, 74, '#ffe27a', h, 1 + 0.03 * Math.sin(t * 9)); }
    const go = since(sim, 'go'); if (go < 0.9) { const [px, py] = X().world(-378, 6); line('PULL!', px + 40, py - 150, 92, '#ffffff', fade(go, 0.04, 0.5, 0.25), pop(go, 0.7)); }
    const L = noteOf(sim, 'lure'); if (L && t - L.t < 2) { const a = t - L.t; if (L.g) head(['SQUIRREL!'], '#ffd84a', a, 'DOGS FORGOT THE ROPE', 1.6, 116); else head(['LASER!'], '#ff4a5e', a, 'CATS CAN\'T RESIST', 1.6); }
    const B = noteOf(sim, 'big'), T = noteOf(sim, 'tiny'), Y = noteOf(sim, 'yank'), b = B ? t - B.t - C.drop : -1;
    if (B && b >= 0 && !T && b < 2) head(['BIG', B.g ? 'TANK!' : 'CHONK!'], B.g ? '#6cc0ff' : '#ffb03a', b, B.g ? 'JOINS THE DOGS' : 'JOINS THE CATS', 1.4);
    if (T && !Y) { const a = t - T.t, q = t - T.t - C.run; if (q < 0) head(['TINY', T.g ? 'PIP!' : 'BEAN!'], T.g ? '#6cc0ff' : '#ffb03a', a, 'HERE TO HELP', 9); else head(['SERIOUSLY?'], '#ffffff', q, null, 9, 112); }
    if (Y) { const a = t - Y.t; head(['WAIT,', 'WHAT?!'], '#ffe14a', a, null, 2.4); }
    // Ausrufezeichen, wenn jemand die Ablenkung sieht; Bellen und Miauen beim Riesen
    for (const f of cast(sim)) { const o = pose(sim, el, f); if (o.bang !== undefined && o.bang > -0.3) line('!', o.x, o.y - o.r - 14, 96, '#ff3b4e', 1, pop(o.bang + 0.3, 0.5)); if (f.c === 9 && o.z !== undefined && f.st === 6) line(f.g ? 'yip!' : 'mew!', clamp(o.x + 60, 140, 900), o.y - 62, 54, '#ffffff', 1); }
  }
  /** Ganz zuletzt, auch über dem Konfetti: Schlamm auf der Linse. */
  function last(g, sim) { g.save(); try { lens(g, sim, elOf(sim)); } finally { g.restore(); } }
  EBS.KnockoutTugwarArt = { install, back, front, overlay, last };
})(typeof window !== 'undefined' ? window : globalThis);
