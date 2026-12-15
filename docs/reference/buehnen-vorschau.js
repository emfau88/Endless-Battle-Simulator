// Murmel-Liga · Jagd-Rennen: Stilvorlage für drei neue Bühnen (Vorschau vom 13.12.2026), je ein gestelltes Bild in
// 1080 x 1920: paper (THE MAP IS BURNING), lava (THE LAVA IS RISING), arena (SNAKE PIT).
// Murmeln aus der echten Zeichnung (EBS.KnockoutArt.marble, Kader der Liga), alles andere ist für das Bild gemalt und
// dient dem Bau als Vorlage für Farben, Brandrand, Tinte, Neon, Lava und Schlange. Kein Teil des Simulators.
// Aufruf: node scripts/buehnen-vorschau.mjs · Plan: docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13
(function (global) {
  'use strict';
  const EBS = global.EBS, A = EBS.KnockoutArt, TAU = Math.PI * 2, W = 1080, H = 1920;
  const hash = (a, b) => A.hash(Math.round(a) | 0, Math.round(b) | 0);
  let ROSTER = null;
  const roster = () => {
    if (ROSTER) return ROSTER;
    for (const id of Object.keys(EBS.KnockoutLevels.LEVELS)) {        // erstes Level mit dem vollen Kader (24 Murmeln)
      try { const r = new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed: 1, params: { mode: 'level', levelId: id, intro: 'off' }, world: { w: W, h: H } }).roster; const sc = (q) => (q[0].cm ? 100 : 0) + q.length; if (!ROSTER || sc(r) > sc(ROSTER)) ROSTER = r; if (r.length >= 24 && r[0].cm) break; } catch (e) { /* Level passt nicht */ }
    }
    return ROSTER;
  };
  const byName = (n) => { const R = roster(), i = R.findIndex((m) => m.name === n); return i >= 0 ? i : (Math.abs(n.length * 7) % R.length); };
  function mar(g, who, x, y, r, o = {}) {
    const i = (typeof who === 'number' ? who : byName(who)) % roster().length, M = roster()[i];
    A.marble(g, x, y, r, M.name, M.color, o.spin || 0, { cm: M.cm, band: M.band, noShadow: true, t: 1.3 + i * 0.37, id: i, ...o });
    return M;
  }
  const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  function pill(g, s, x, y, size, color, bg = 'rgba(20,16,30,0.9)') {
    g.save(); g.font = `900 ${size}px "Segoe UI", Arial, sans-serif`; const w = g.measureText(s).width + size * 1.1, h = size * 1.55;
    g.fillStyle = bg; g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + size * 0.04); g.restore();
  }

  // =========================================================================================== 1 · Papier brennt
  function paper() {
    const c = canvas(), g = c.getContext('2d'), INK = '#27324f', R = 36;
    // verkohlter Grund mit Glut
    g.fillStyle = '#100b09'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = hash(i, 1) * W, y = hash(i, 2) * H, q = 120 + 260 * hash(i, 3), gr = g.createRadialGradient(x, y, 0, x, y, q);
      gr.addColorStop(0, `rgba(120,34,8,${(0.1 + 0.16 * hash(i, 4)).toFixed(3)})`); gr.addColorStop(1, 'rgba(120,34,8,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    // Rand des übrigen Papiers: Strahl bis zum Blattrand, davon ein Anteil; zwei große Bisse
    const cx = 540, cy = 1030, N = 220, P = [];
    for (let k = 0; k < N; k++) {
      const a = k / N * TAU, dx = Math.cos(a), dy = Math.sin(a);
      const d = Math.min(dx > 0 ? (1050 - cx) / dx : dx < 0 ? (30 - cx) / dx : 1e9, dy > 0 ? (1890 - cy) / dy : dy < 0 ? (170 - cy) / dy : 1e9);
      const n1 = 0.5 * Math.sin(3 * a + 1.3) + 0.3 * Math.sin(5 * a + 0.4) + 0.2 * Math.sin(9 * a + 2.1), n2 = 0.5 * Math.sin(17 * a) + 0.5 * Math.sin(29 * a + 1) + (hash(k, 9) - 0.5) * 0.8;
      const bite = (a0, wd, dep) => { let da = Math.abs(a - a0); da = Math.min(da, TAU - da); return 1 - dep * Math.exp(-(da / wd) * (da / wd)); };
      const f = (0.86 + 0.07 * n1 + 0.022 * n2) * bite(TAU - 0.72, 0.3, 0.4) * bite(2.35, 0.26, 0.26) * bite(1.2, 0.2, 0.12);
      P.push([cx + dx * d * f, cy + dy * d * f]);
    }
    const edge = () => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    g.save(); edge(); g.clip();
    const pg = g.createLinearGradient(0, 0, W, H); pg.addColorStop(0, '#f6eed8'); pg.addColorStop(1, '#eadfc2'); g.fillStyle = pg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,160,200,0.42)'; g.lineWidth = 2; g.beginPath();
    for (let y = 150; y < H; y += 58) { g.moveTo(0, y); g.lineTo(W, y); } for (let x = 38; x < W; x += 58) { g.moveTo(x, 0); g.lineTo(x, H); } g.stroke();
    g.strokeStyle = 'rgba(220,80,80,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(154, 0); g.lineTo(154, H); g.stroke();
    // gezeichnetes Level: Tinte, leicht wackelig
    const seg = (x1, y1, x2, y2, n = 10) => Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
    const ink = (pts, w = 8, col = INK) => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let pass = 0; pass < 2; pass++) {
        g.beginPath(); pts.forEach(([x, y], i) => { const jx = (hash(i + pass * 7, x) - 0.5) * 5, jy = (hash(y, i + pass * 3) - 0.5) * 5; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); });
        g.strokeStyle = col; g.globalAlpha = pass ? 0.45 : 0.92; g.lineWidth = pass ? w * 0.45 : w; g.stroke();
      }
      g.globalAlpha = 1;
    };
    const shelf = (x1, y1, x2, y2) => {
      ink(seg(x1, y1, x2, y2), 10);
      const l = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(l / 26);
      for (let i = 1; i < n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; ink([[x, y + 8], [x - 12, y + 26]], 3.5); }
    };
    const word = (s, x, y, size, rot = 0, col = INK) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `700 ${size}px "Segoe Print", "Comic Sans MS", cursive`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(s, 0, 0); g.restore(); };
    const S1 = [130, 560, 600, 640], S2 = [960, 800, 500, 900], S3 = [600, 1250, 970, 1180];
    shelf(...S1); shelf(...S2); shelf(...S3);
    // Schüssel
    const bowl = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (0.06 + 0.88 * i / 24); bowl.push([330 + Math.cos(a) * 210, 1040 + Math.sin(a) * 190]); }
    ink(bowl.reverse(), 10);
    // Drehkreuz, Nägel, Trichter, Feder
    g.save(); g.translate(-470, 140);
    ink(seg(690, 600, 830, 740), 9); ink(seg(830, 600, 690, 740), 9); g.fillStyle = INK; g.beginPath(); g.arc(760, 670, 13, 0, TAU); g.fill();
    const arc = []; for (let i = 0; i <= 14; i++) { const a = -2.4 + 1.9 * i / 14; arc.push([760 + Math.cos(a) * 118, 670 + Math.sin(a) * 118]); } ink(arc, 4); ink([[arc[14][0] - 22, arc[14][1] - 14], arc[14], [arc[14][0] - 26, arc[14][1] + 12]], 4);
    g.restore();
    for (const [x, y] of [[700, 1400], [790, 1400], [880, 1400], [745, 1470], [835, 1470], [790, 1540]]) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.stroke(); g.fillStyle = 'rgba(39,50,79,0.25)'; g.fill(); }
    ink(seg(210, 1450, 470, 1620), 10); ink(seg(880, 1560, 610, 1620), 10);
    const spring = []; for (let i = 0; i <= 12; i++) spring.push([978 + (i % 2 ? 20 : -20), 1178 - i * 9]); ink(spring, 4);
    word('START', 250, 470, 44, -0.08); ink([[330, 480], [400, 500], [420, 530]], 4); ink([[400, 534], [420, 530], [424, 508]], 4);
    word('EXIT', 540, 1722, 56, 0.03, '#c2362b'); ink([[540, 1618], [540, 1662]], 5, '#c2362b'); ink([[522, 1644], [540, 1664], [558, 1644]], 5, '#c2362b');
    word('RUN!!', 800, 1010, 46, 0.14, '#c2362b'); word('no way back', 300, 1330, 30, -0.05);
    for (const [x, y, q] of [[900, 500, 22], [880, 1075, 16], [640, 1010, 18]]) { const st = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, rr = i % 2 ? q * 0.45 : q; st.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } ink(st, 3.5); }
    // Brandrand innen: braun, dunkel, verkohlt
    for (const [w, col, bl] of [[230, 'rgba(150,96,34,0.28)', 34], [120, 'rgba(110,58,16,0.5)', 18], [56, 'rgba(52,24,8,0.8)', 8], [20, '#150c07', 2]]) { g.save(); g.filter = `blur(${bl}px)`; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; edge(); g.stroke(); g.restore(); }
    // Brandlöcher im Papier
    for (const [x, y, q] of [[905, 640, 30], [170, 1370, 24], [960, 1330, 20], [590, 330, 18]]) {
      g.save(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(110,58,16,0.6)'; g.beginPath(); g.arc(x, y, q * 1.9, 0, TAU); g.fill(); g.restore();
      g.fillStyle = '#100b09'; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, rr = q * (0.8 + 0.4 * hash(i, x)); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      g.save(); g.strokeStyle = '#ff8a1e'; g.shadowColor = '#ff5a00'; g.shadowBlur = 16; g.lineWidth = 3; g.stroke(); g.restore();
    }
    g.restore();
    // glühende Kante und Flammen
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let k = 0; k < N; k++) {
      const [x1, y1] = P[k], [x2, y2] = P[(k + 1) % N], a = 0.35 + 0.65 * hash(k >> 1, 5);
      g.strokeStyle = `rgba(255,120,24,${a.toFixed(3)})`; g.shadowColor = '#ff4a00'; g.shadowBlur = 26; g.lineWidth = 8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = `rgba(255,236,170,${(a * 0.9).toFixed(3)})`; g.shadowBlur = 0; g.lineWidth = 2.5; g.stroke();
    }
    for (let k = 0; k < N; k++) {
      if (hash(k, 21) < 0.62) continue;
      const [x, y] = P[k], s = 26 + 70 * hash(k, 22) * (y > 400 ? 1 : 0.6), lean = (hash(k, 23) - 0.5) * 0.9;
      const fl = (sc, c0, c1) => { const gr = g.createLinearGradient(x, y + 6, x, y - s * sc); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.moveTo(x - s * 0.34 * sc, y + 6); g.quadraticCurveTo(x - s * 0.4 * sc, y - s * 0.45 * sc, x + lean * s * sc, y - s * sc); g.quadraticCurveTo(x + s * 0.4 * sc, y - s * 0.4 * sc, x + s * 0.34 * sc, y + 6); g.closePath(); g.fill(); };
      g.shadowColor = '#ff5a00'; g.shadowBlur = 24; fl(1, 'rgba(255,110,20,0.85)', 'rgba(255,60,0,0)'); g.shadowBlur = 0; fl(0.6, 'rgba(255,230,120,0.95)', 'rgba(255,170,40,0)');
    }
    for (let i = 0; i < 90; i++) {                                     // Funkenflug nach oben
      const [x, y] = P[Math.floor(hash(i, 31) * N)], up = 30 + 420 * hash(i, 32), q = 1.5 + 3.5 * hash(i, 33);
      g.fillStyle = `rgba(255,${150 + Math.round(90 * hash(i, 34))},60,${(0.9 - up / 520).toFixed(3)})`; g.shadowColor = '#ff7a00'; g.shadowBlur = 10;
      g.beginPath(); g.arc(x + (hash(i, 35) - 0.5) * 120, y - up, q, 0, TAU); g.fill();
    }
    g.restore();
    // Murmeln: liegen als echte Kugeln auf dem Blatt (weicher Schatten)
    const on = (s, t) => { const x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t; return [x, y - R - 6]; };
    const put = (who, x, y, o = {}) => { g.save(); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(40,30,10,0.35)'; g.beginPath(); g.ellipse(x + 9, y + R * 0.9, R * 0.95, R * 0.42, 0, 0, TAU); g.fill(); g.restore(); return mar(g, who, x, y, R, o); };
    const away = (x, y, fx, fy) => { const d = Math.hypot(x - fx, y - fy) || 1; return [(x - fx) / d, (y - fy) / d]; };
    put(3, ...on(S1, 0.42), { look: [0.8, 0.3] }); put(8, ...on(S1, 0.72), { look: [0.9, 0.2] });
    const hot = on(S2, 0.2);
    put(1, ...on(S2, 0.52), { mood: 'fear', look: [-0.8, 0.3] }); put(12, ...on(S2, 0.78), { look: [-0.9, 0.2] });
    put(5, 250, 1040 + 190 - R - 28, { look: [0.6, -0.2] }); put(15, 400, 1040 + 190 - R - 20, { mood: 'fear', look: away(400, 1180, 150, 1370) });
    put(10, ...on(S3, 0.5), { look: [-0.7, 0.4] }); put(19, 405, 1528, { look: [0.6, 0.7] }); put(21, 545, 1560, { look: [0, 1] });
    // die Erwischte: dicht an der Brandkante, glüht
    g.save(); g.shadowColor = '#ff6a00'; g.shadowBlur = 40; g.fillStyle = 'rgba(255,150,40,0.7)'; g.beginPath(); g.arc(hot[0], hot[1], R * 1.25, 0, TAU); g.fill(); g.restore();
    const MB = put(7, hot[0], hot[1], { mood: 'fear', look: [-0.9, 0.1] });
    g.save(); g.globalAlpha = 0.45; g.fillStyle = '#2a1208'; g.beginPath(); g.arc(hot[0] + R * 0.5, hot[1] - R * 0.2, R, -1.2, 1.2); g.fill(); g.restore();
    pill(g, `${MB.name} BURNED!`, hot[0] - 150, hot[1] - 92, 34, '#ffb347');
    // Kopfzeile im verkohlten Rand
    A.text(g, 'THE MAP IS BURNING', W / 2, 108, 64, { align: 'center', weight: 900, spacing: 3, color: '#ffd98a', outline: true, max: W * 0.92 });
    A.text(g, '10 LEFT', W / 2, 168, 40, { align: 'center', weight: 900, spacing: 4, color: '#ff8a3c', outline: true });
    return c;
  }

  // =========================================================================================== 2 · Lava steigt
  function lava() {
    const c = canvas(), g = c.getContext('2d'), R = 34, LY = 1480;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#050a1e'); bg.addColorStop(0.6, '#10092c'); bg.addColorStop(1, '#2a0714'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(90,130,255,0.075)'; g.lineWidth = 2; g.beginPath(); for (let y = 30; y < H; y += 90) { g.moveTo(0, y); g.lineTo(W, y); } for (let x = 0; x <= W; x += 90) { g.moveTo(x, 0); g.lineTo(x, H); } g.stroke();
    for (let i = 0; i < 5; i++) {                                      // große Pfeile nach oben im Hintergrund
      const y = 330 + i * 250; g.strokeStyle = `rgba(70,220,255,${(0.1 - i * 0.014).toFixed(3)})`; g.lineWidth = 34; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(300, y + 130); g.lineTo(540, y); g.lineTo(780, y + 130); g.stroke();
    }
    const heat = g.createLinearGradient(0, LY - 620, 0, LY); heat.addColorStop(0, 'rgba(255,90,20,0)'); heat.addColorStop(1, 'rgba(255,90,20,0.42)'); g.fillStyle = heat; g.fillRect(0, LY - 620, W, 620);
    // Plattformen aus Neon; unten schon halb versunken
    const neon = (x, y, w, col, dim = 1, h = 22) => {
      g.save(); g.globalAlpha = dim; g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 5; g.fillStyle = 'rgba(10,14,40,0.85)';
      g.beginPath(); g.roundRect(x - w / 2, y, w, h, h / 2); g.fill(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.6; g.stroke(); g.restore();
    };
    const CY = '#35e8ff', MG = '#ff4fd8', LM = '#b6ff3c';
    const PL = [[230, 1330, 250, CY], [820, 1240, 280, MG], [470, 1100, 230, CY], [900, 960, 220, CY], [220, 880, 260, MG], [600, 740, 240, CY], [250, 560, 230, CY], [840, 480, 300, MG], [520, 330, 220, CY]];
    for (const [x, y, w, col] of [[560, 1560, 260, CY], [150, 1640, 220, MG], [900, 1700, 240, CY]]) neon(x, y, w, col, 0.5);
    for (const [x, y, w, col] of PL) neon(x, y, w, col);
    const tramp = (x, y, w) => {                                       // Trampolin mit Flugbahn
      neon(x, y, w, LM, 1, 18); g.save(); g.strokeStyle = LM; g.shadowColor = LM; g.shadowBlur = 14; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * w * 0.27 - 13, y - 14); g.lineTo(x + i * w * 0.27, y - 30); g.lineTo(x + i * w * 0.27 + 13, y - 14); g.stroke(); }
      g.restore();
    };
    tramp(590, 1290, 170); tramp(700, 1010, 150); tramp(430, 660, 160);
    const path = (x0, y0, x1, y1, col) => { g.save(); g.setLineDash([4, 18]); g.lineCap = 'round'; g.strokeStyle = col; g.globalAlpha = 0.6; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 190, x1, y1); g.stroke(); g.restore(); };
    path(590, 1270, 470, 1090, LM); path(700, 990, 600, 730, LM); path(430, 640, 250, 550, LM);
    // Murmeln: springen nach oben, mit Leuchtschweif
    const up = (who, x, y, len, o = {}, lean = 0) => {
      const M = roster()[(typeof who === 'number' ? who : byName(who)) % roster().length];
      g.save(); const tr = g.createLinearGradient(x, y, x - lean * len, y + len); tr.addColorStop(0, M.color); tr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.6; g.fillStyle = tr; g.beginPath(); g.moveTo(x - R * 0.85, y); g.lineTo(x + R * 0.85, y); g.lineTo(x - lean * len, y + len); g.closePath(); g.fill(); g.restore();
      g.save(); g.shadowColor = M.color; g.shadowBlur = 34; g.fillStyle = M.color; g.beginPath(); g.arc(x, y, R * 0.95, 0, TAU); g.fill(); g.restore();
      return mar(g, who, x, y, R, o);
    };
    const sit = (who, pl, dx, o = {}) => up(who, PL[pl][0] + dx, PL[pl][1] - R - 3, 0, o);
    sit(4, 8, -30, { look: [0, -1] }); up(0, 700, 400, 150, { look: [-0.4, -0.9] }, 0.5); sit(9, 7, 60, { look: [-0.7, -0.6] });
    up(13, 330, 600, 130, { look: [-0.5, -0.8] }, 0.6); sit(17, 5, -40, { look: [-0.5, -0.8] }); up(6, 640, 860, 170, { look: [-0.3, -0.9] }, 0.35);
    sit(2, 4, 30, { mood: 'fear', look: [0.6, 0.7] }); up(20, 520, 1150, 150, { mood: 'fear', look: [-0.2, -1] }, -0.3);
    sit(11, 1, -60, { mood: 'fear', look: [-0.3, 0.9] });
    // die Erwischte: auf der untersten Plattform, die Lava ist da
    const hx = 190, hy = LY - 12;
    const wave = (x) => LY + 16 * Math.sin(x / 92 + 0.6) + 8 * Math.sin(x / 37 + 1.4);
    g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x >= 0; x -= 12) g.lineTo(x, wave(x) + 4); g.closePath(); g.clip();
    g.save(); g.shadowColor = '#ff7a00'; g.shadowBlur = 40; g.fillStyle = 'rgba(255,140,30,0.9)'; g.beginPath(); g.arc(hx, hy, R * 1.2, 0, TAU); g.fill(); g.restore();
    const ML = mar(g, 14, hx, hy, R, { mood: 'fear', look: [0.2, -1] });
    g.restore();
    // Lava
    g.save(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, wave(x)); g.lineTo(W, H); g.closePath();
    const lg = g.createLinearGradient(0, LY - 20, 0, H); lg.addColorStop(0, '#fff27a'); lg.addColorStop(0.07, '#ffb62a'); lg.addColorStop(0.3, '#f2600f'); lg.addColorStop(0.7, '#b0200a'); lg.addColorStop(1, '#4a0806');
    g.fillStyle = lg; g.fill(); g.clip();
    for (let i = 0; i < 16; i++) {                                     // dunkle Schollen und helle Adern
      const x = hash(i, 41) * W, y = LY + 70 + hash(i, 42) * 360, q = 40 + 80 * hash(i, 43);
      g.fillStyle = `rgba(80,12,6,${(0.25 + 0.3 * hash(i, 44)).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, q * 1.7, q * 0.42, (hash(i, 45) - 0.5) * 0.3, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,220,110,0.5)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 30, y - 26, q * 1.2, q * 0.2, 0, Math.PI, TAU); g.stroke();
    }
    for (let i = 0; i < 12; i++) { const x = 40 + hash(i, 51) * 1000, y = wave(x) + 14 + 60 * hash(i, 52), q = 8 + 18 * hash(i, 53); g.fillStyle = 'rgba(255,240,150,0.55)'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.strokeStyle = '#fff8c8'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, q, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#ffae00'; g.shadowBlur = 44; g.strokeStyle = '#fff3b0'; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= W; x += 12) (x ? g.lineTo(x, wave(x)) : g.moveTo(x, wave(x))); g.stroke();
    for (let i = 0; i < 70; i++) {                                     // Funken und Spritzer
      const x = hash(i, 61) * W, h2 = hash(i, 62), y = wave(x) - 10 - h2 * h2 * 520, l = 8 + 18 * hash(i, 63);
      g.strokeStyle = `rgba(255,${160 + Math.round(80 * hash(i, 64))},70,${(0.95 - h2 * 0.8).toFixed(3)})`; g.shadowBlur = 12; g.lineWidth = 2 + 3 * hash(i, 65); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i, 66) - 0.5) * 8, y + l); g.stroke();
    }
    for (const [x, s] of [[hx - 46, 1], [hx + 50, 0.8], [640, 0.7]]) { g.fillStyle = 'rgba(255,220,110,0.9)'; g.shadowBlur = 20; g.beginPath(); g.moveTo(x - 14 * s, wave(x)); g.quadraticCurveTo(x - 8 * s, wave(x) - 90 * s, x + 4 * s, wave(x) - 120 * s); g.quadraticCurveTo(x + 10 * s, wave(x) - 60 * s, x + 16 * s, wave(x)); g.fill(); }
    g.restore();
    pill(g, `${ML.name} MELTED!`, hx + 190, hy - 96, 34, '#ffb347');
    // Höhenmesser rechts, Kopfzeile
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 3; g.beginPath(); for (let y = 260; y <= LY - 40; y += 60) { g.moveTo(1052, y); g.lineTo(y % 300 === 260 % 300 ? 1016 : 1034, y); } g.stroke();
    g.font = '800 26px "Segoe UI", Arial'; g.fillStyle = 'rgba(255,255,255,0.6)'; g.textAlign = 'right'; ['40 m', '30 m', '20 m', '10 m'].forEach((s, i) => g.fillText(s, 1006, 269 + i * 300)); g.restore();
    g.save(); g.shadowColor = '#ff5a00'; g.shadowBlur = 30; A.text(g, 'THE LAVA IS RISING', W / 2, 118, 66, { align: 'center', weight: 900, spacing: 3, color: '#ffe28a', outline: true, max: W * 0.92 }); g.restore();
    A.text(g, '9 LEFT', W / 2, 180, 40, { align: 'center', weight: 900, spacing: 4, color: '#35e8ff', outline: true });
    return c;
  }

  // =========================================================================================== 3 · Arena von oben
  function arena() {
    const c = canvas(), g = c.getContext('2d'), R = 34, cx = 540, cy = 1070, AR = 505, AH = 705, CR = 340, Y = (y) => cy + (y - 1030) * 1.34;
    const pit = (gr = 0) => { g.beginPath(); g.roundRect(cx - AR - gr, cy - AH - gr, 2 * (AR + gr), 2 * (AH + gr), CR + gr); };
    // Boden außerhalb: dunkle Steinplatten
    g.fillStyle = '#17141f'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 120) for (let x = (y / 120) % 2 ? -60 : 0; x < W; x += 120) { g.fillStyle = `rgba(255,255,255,${(0.015 + 0.035 * hash(x + 7, y + 3)).toFixed(3)})`; g.fillRect(x + 3, y + 3, 114, 114); }
    // Mauer mit Schatten, Sandboden
    g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 50; g.shadowOffsetX = 16; g.shadowOffsetY = 22; g.fillStyle = '#5a5468'; pit(34); g.fill(); g.restore();
    const wg = g.createLinearGradient(cx - AR, cy - AR, cx + AR, cy + AR); wg.addColorStop(0, '#9a93aa'); wg.addColorStop(1, '#4b4558'); g.fillStyle = wg; pit(34); g.fill();
    g.save(); pit(0); g.clip();
    const sg = g.createRadialGradient(cx - 120, cy - 220, 60, cx, cy, AH); sg.addColorStop(0, '#f6e2ad'); sg.addColorStop(0.7, '#e3c07c'); sg.addColorStop(1, '#c99b55'); g.fillStyle = sg; g.fillRect(cx - AR, cy - AH, 2 * AR, 2 * AH);
    g.strokeStyle = 'rgba(150,105,50,0.22)'; g.lineWidth = 3; for (const q of [110, 230, 350]) { g.beginPath(); g.roundRect(cx - AR + q, cy - AH + q, 2 * (AR - q), 2 * (AH - q), Math.max(30, CR - q)); g.stroke(); }
    for (let i = 0; i < 260; i++) { const px = cx + (hash(i, 71) - 0.5) * 2 * AR, py = cy + (hash(i, 72) - 0.5) * 2 * AH; g.fillStyle = `rgba(120,80,30,${(0.1 + 0.2 * hash(i, 73)).toFixed(3)})`; g.beginPath(); g.arc(px, py, 1.5 + 3 * hash(i, 74), 0, TAU); g.fill(); }
    // Schatten der Mauer innen (Licht von oben links)
    g.save(); g.filter = 'blur(26px)'; g.strokeStyle = 'rgba(60,35,10,0.5)'; g.lineWidth = 70; g.translate(24, 30); pit(24); g.stroke(); g.restore();
    // Schlange: Linie durch Stützpunkte (Catmull-Rom), Schwanz zuerst
    const CP = [[300, 1440], [215, 1300], [200, 1120], [270, 950], [420, 820], [610, 770], [790, 830], [880, 990], [850, 1170], [730, 1270], [590, 1262]].map(([x, y]) => [x, Y(y)]), S = [];
    for (let i = 0; i < CP.length - 1; i++) {
      const p0 = CP[Math.max(0, i - 1)], p1 = CP[i], p2 = CP[i + 1], p3 = CP[Math.min(CP.length - 1, i + 2)];
      for (let j = 0; j < 22; j++) { const t = j / 22, t2 = t * t, t3 = t2 * t; S.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); }
    }
    S.push(CP[CP.length - 1]);
    const n = S.length, EAT = [[0.38, 16], [0.58, 6], [0.78, 22]];
    const wid = (f) => { let w = 20 + 26 * Math.min(1, f / 0.25) + 6 * f; for (const [e] of EAT) w += 17 * Math.exp(-Math.pow((f - e) / 0.035, 2)); return w; };
    const body = (grow, dx, dy) => { g.beginPath(); for (let i = 0; i < n; i += 2) { const w = wid(i / (n - 1)) + grow; g.moveTo(S[i][0] + dx + w, S[i][1] + dy); g.arc(S[i][0] + dx, S[i][1] + dy, w, 0, TAU); } };
    g.save(); g.filter = 'blur(12px)'; g.fillStyle = 'rgba(50,28,6,0.5)'; body(2, 16, 22); g.fill(); g.restore();
    g.fillStyle = '#143d24'; body(6, 0, 0); g.fill();
    g.fillStyle = '#35a455'; body(0, 0, 0); g.fill();
    for (let i = 4; i < n - 8; i += 2) {                                // Glanz links oben, Rautenmuster auf dem Rücken
      const f = i / (n - 1), w = wid(f); g.fillStyle = 'rgba(190,255,170,0.16)'; g.beginPath(); g.arc(S[i][0] - w * 0.3, S[i][1] - w * 0.34, w * 0.42, 0, TAU); g.fill();
    }
    for (let i = 10; i < n - 14; i += 11) {
      const f = i / (n - 1), w = wid(f), a = Math.atan2(S[i + 1][1] - S[i - 1][1], S[i + 1][0] - S[i - 1][0]);
      g.save(); g.translate(S[i][0], S[i][1]); g.rotate(a); g.fillStyle = '#f2d23a'; g.strokeStyle = '#1e5a31'; g.lineWidth = 4; g.beginPath(); g.moveTo(-w * 0.62, 0); g.lineTo(0, -w * 0.5); g.lineTo(w * 0.62, 0); g.lineTo(0, w * 0.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1e5a31'; g.beginPath(); g.arc(0, 0, w * 0.14, 0, TAU); g.fill(); g.restore();
    }
    for (const [e, who] of EAT) {                                       // Gefressene schimmern als Beule durch
      const i = Math.round(e * (n - 1)), M = roster()[who % roster().length]; g.save(); g.globalAlpha = 0.5; g.fillStyle = M.color; g.beginPath(); g.arc(S[i][0], S[i][1], 26, 0, TAU); g.fill(); g.globalAlpha = 0.55; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(S[i][0], S[i][1], 26, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); g.restore();
    }
    // Beute und Kopf
    const prey = [432, Y(1218)], hd = S[n - 1], ha = Math.atan2(prey[1] - hd[1], prey[0] - hd[0]);
    g.save(); g.translate(hd[0], hd[1]); g.rotate(ha);
    g.save(); g.filter = 'blur(12px)'; g.fillStyle = 'rgba(50,28,6,0.5)'; g.beginPath(); g.ellipse(20, 26, 84, 62, 0, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = '#c2242f'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(70, 0); g.lineTo(118, 0); g.lineTo(140, -16); g.moveTo(118, 0); g.lineTo(140, 16); g.stroke();
    const head = () => { g.beginPath(); g.moveTo(-58, -50); g.bezierCurveTo(-10, -74, 60, -58, 92, -18); g.quadraticCurveTo(104, 0, 92, 18); g.bezierCurveTo(60, 58, -10, 74, -58, 50); g.quadraticCurveTo(-76, 0, -58, -50); g.closePath(); };
    head(); g.fillStyle = '#3cb25e'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#143d24'; g.stroke();
    g.save(); head(); g.clip(); g.fillStyle = 'rgba(190,255,170,0.22)'; g.beginPath(); g.ellipse(0, -30, 80, 26, 0, 0, TAU); g.fill(); g.fillStyle = '#f2d23a'; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-18, -18); g.lineTo(14, 0); g.lineTo(-18, 18); g.closePath(); g.fill(); g.restore();
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#143d24'; g.lineWidth = 5; g.beginPath(); g.ellipse(26, s * 30, 21, 18, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#ffd83d'; g.beginPath(); g.arc(33, s * 29, 12, 0, TAU); g.fill(); g.fillStyle = '#17141f'; g.beginPath(); g.ellipse(36, s * 29, 4.5, 10, 0, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(30, s * 29 - 5, 3.5, 0, TAU); g.fill();
      g.strokeStyle = '#143d24'; g.lineWidth = 7; g.beginPath(); g.moveTo(6, s * 50); g.lineTo(48, s * 40); g.stroke();
      g.fillStyle = '#143d24'; g.beginPath(); g.arc(80, s * 9, 3.5, 0, TAU); g.fill();
    }
    g.restore();
    // Hindernisse von oben: Säulen und Prallpilze, mit Schlagschatten
    const drop = (x, y, q) => { g.save(); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(50,28,6,0.5)'; g.beginPath(); g.arc(x + 14, y + 19, q, 0, TAU); g.fill(); g.restore(); };
    for (const [x, y, q] of [[560, 1020, 54], [330, 700, 40], [800, 1390, 44]].map(([x, y, q]) => [x, Y(y), q])) {
      drop(x, y, q + 4); const pg = g.createRadialGradient(x - q * 0.35, y - q * 0.4, q * 0.1, x, y, q); pg.addColorStop(0, '#d9d4e4'); pg.addColorStop(1, '#6d6780'); g.fillStyle = pg; g.strokeStyle = '#2b2636'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(43,38,54,0.5)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, q * 0.62, 0, TAU); g.stroke();
    }
    for (const [x, y] of [[720, 640], [250, 1080], [520, 1420]].map(([x, y]) => [x, Y(y)])) {
      drop(x, y, 38); const mg = g.createRadialGradient(x - 12, y - 14, 4, x, y, 36); mg.addColorStop(0, '#ff6b5e'); mg.addColorStop(1, '#b81d24'); g.fillStyle = mg; g.strokeStyle = '#5a0f14'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 36, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#fff6ea'; for (const [dx, dy, q] of [[0, 0, 8], [-17, -8, 5.5], [15, -13, 5], [-8, 17, 5], [17, 12, 6]]) { g.beginPath(); g.arc(x + dx, y + dy, q, 0, TAU); g.fill(); }
    }
    // Murmeln: fliehen, Staubspur im Sand
    const run = (who, x, y0, dir, o = {}) => {
      const y = Y(y0), ux = Math.cos(dir), uy = Math.sin(dir);
      for (let j = 1; j <= 6; j++) { g.fillStyle = `rgba(255,246,214,${(0.5 - j * 0.07).toFixed(3)})`; g.beginPath(); g.arc(x - ux * (R + j * 20) + (hash(who, j) - 0.5) * 16, y - uy * (R + j * 20) + (hash(j, who) - 0.5) * 16, 13 - j * 1.4, 0, TAU); g.fill(); }
      drop(x, y, R - 2); return mar(g, who, x, y, R, { look: [ux, uy], ...o });
    };
    run(3, 700, 480 + 250, -0.6); run(9, 915, 800, -0.9, { mood: 'fear' }); run(12, 420, 600, -2.2); run(1, 640, 1130, -0.3, { mood: 'fear' });
    run(18, 180, 880, -2.4, { mood: 'fear' }); run(5, 690, 1440, 0.9); run(20, 370, 1380, 2.3, { mood: 'fear' }); run(23, 760, 1010, -0.2, { mood: 'fear' }); run(8, 470, 930, -1.3);
    const MP = run(7, prey[0], 1218, ha, { mood: 'fear' });
    A.huntMark(g, prey[0], prey[1], R, 1, 0.8, 0.35);
    g.restore();
    g.strokeStyle = '#2b2636'; g.lineWidth = 7; pit(0); g.stroke(); pit(34); g.stroke();
    pill(g, `${MP.name} IS NEXT!`, prey[0] - 60, prey[1] + 96, 34, '#ffd24a');
    A.text(g, 'SNAKE PIT', W / 2, 128, 92, { align: 'center', weight: 900, spacing: 6, color: '#ffe28a', outline: true });
        A.text(g, '10 LEFT  ·  3 EATEN', W / 2, 204, 44, { align: 'center', weight: 900, spacing: 4, color: '#ffd24a', outline: true });
    return c;
  }

  global.BuehnenVorschau = { paper, lava, arena };
})(window);
