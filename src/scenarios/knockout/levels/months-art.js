/* Marble Knockout · Anzeige des Langvideos Geburtsmonate (levels/months.js, 23.12.2026).
 *
 * Aufbau wie ONE BY ONE (Raum 1080 breit in der Mitte, zwei feste Seitenflächen), eigene Farbe und eigener Inhalt:
 *   links   Titel, ROOM n OF 21, Raum und Regel, großer Zähler MONTHS LEFT, Punktreihe
 *   rechts  alle zwölf Monate in Kalenderfolge mit je zwei Herzen; wer ein Leben verliert, blinkt; wer beide verliert,
 *           wird grau mit Kreuz. Im Finale die drei Finalistinnen groß
 *   Mitte   Liga-Anzeige der Shorts, dazu das Band "JULY IS OUT!", wenn ein Monat beide Leben verloren hat
 * Alles nur aus dem Zustand (Seek-Regel); liest die Simulation nur.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, ROOM = 1080;
  const C = { bg0: '#1b1440', bg1: '#2a1f5c', rim: '#ffb84d', cream: '#fff3c4', gold: '#ffd98a', red: '#ffb0a6', heart: '#ff4a5e' };
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const fade = (age, inn, hold, out) => (age < 0 ? 0 : age < inn ? age / inn : age < inn + hold ? 1 : Math.max(0, 1 - (age - inn - hold) / out));

  function panel(g, x, w, H) {
    const gr = g.createLinearGradient(x, 0, x, H); gr.addColorStop(0, C.bg1); gr.addColorStop(1, C.bg0);
    g.fillStyle = gr; g.fillRect(x, 0, w, H);
  }
  function heart(g, x, y, s, full, k = 1) {
    g.save(); g.translate(x, y); g.scale(s * k, s * k); g.beginPath(); g.moveTo(0, 0.9);
    g.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.35); g.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.9); g.closePath();
    g.fillStyle = full ? C.heart : 'rgba(255,255,255,0.12)'; g.fill(); g.lineWidth = 0.16; g.strokeStyle = full ? '#ffffff' : 'rgba(255,255,255,0.3)'; g.stroke(); g.restore();
  }
  /** Aus-Meldungen mit der Zahl der Leben danach (aus outList und Meldungen, je Murmel die letzte). */
  function losses(sim) {
    const n = {}, res = [];
    for (const rid of sim.outList) { const name = sim.roster[rid].name; n[name] = (n[name] || 0) + 1; const q = sim.notes.filter((x) => x.kind === 'out' && x.rid === rid).pop(); res.push({ rid, name, t: q ? q.t : -99, left: 2 - n[name] }); }
    return res;
  }

  function overlay(painter, g) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, W = sim.W, x0 = (W - ROOM) / 2, L = losses(sim), M = EBS.KnockoutMonths.lives(sim);
    const since = sim.t - Math.max(sim.secT, (sim.introT || 0) + sim.R.ready), alive = sim.roster.filter((m) => m.alive).length;
    g.save(); g.translate(x0, 0); g.beginPath(); g.rect(0, 0, ROOM, H); g.clip();
    painter.sim = EBS.KnockoutOneByOne.centerView(painter, sim);
    try { painter.ligaOverlay(g, since, alive, 'liga'); } finally { painter.sim = sim; }
    if (sim.secNo === 0 && sim.t < 3.6) A.text(g, 'EVERY MONTH HAS 2 LIVES', ROOM / 2, H * 0.42 + 150, 46, { align: 'center', weight: 900, spacing: 3, outline: true, color: '#ffffff', alpha: fade(sim.t + 0.01, 0.01, 2.8, 0.5), max: ROOM * 0.9 });
    // Ein Monat hat beide Leben verloren: Band oben im Raum
    const gone = L.filter((q) => q.left <= 0).pop();
    if (gone && sim.winnerT < 0) {
      const k = fade(sim.t - gone.t - 0.15, 0.2, 2.4, 0.4);
      if (k > 0) {
        g.save(); g.globalAlpha = k * 0.92; g.fillStyle = '#b3202f'; g.fillRect(0, 96, ROOM, 116); g.fillStyle = '#ffffff'; g.fillRect(0, 96, ROOM, 5); g.fillRect(0, 207, ROOM, 5); g.restore();
        A.text(g, `${gone.name} IS OUT!`, ROOM / 2, 180, 76, { align: 'center', weight: 900, spacing: 4, outline: true, alpha: k, max: ROOM * 0.86 });
      }
    }
    g.restore();
    A.useLook(null);
    try { left(painter, g, x0, M, L); right(painter, g, x0 + ROOM, M, L); } finally { A.useLook(painter.lookId()); }
  }

  function left(painter, g, w, M, L) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, n = sim.sections.length - 1, fin = !!sim.sec.fin, cx = w / 2, T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    panel(g, 0, w, H); g.fillStyle = C.rim; g.fillRect(w - 5, 0, 5, H);
    T('WHICH BIRTH MONTH', cx, 78, 34, { align: 'center', weight: 900, spacing: 2, color: C.cream, max: w - 40 });
    T('SURVIVES?', cx, 132, 56, { align: 'center', weight: 900, spacing: 3, color: C.rim });
    T(fin ? 'FINAL 3' : `ROOM ${sim.secNo + 1}`, cx, 276, 84, { align: 'center', weight: 900, spacing: 2 });
    if (!fin) T(`OF ${n}`, cx, 322, 30, { align: 'center', weight: 800, spacing: 6, color: A.S.sub });
    const spec = sim.level.sections[sim.secNo] || {};
    T(sim.sec.title, cx, 420, 40, { align: 'center', weight: 900, spacing: 2, color: C.gold, max: w - 50 });
    if (spec.rule) T(spec.rule, cx, 468, 26, { align: 'center', weight: 800, spacing: 2, color: '#ffffff', max: w - 50 });
    const won = sim.winnerT >= 0, months = won ? 1 : M.filter((m) => m.alive).length, gone = L.filter((q) => q.left <= 0).pop(), flash = gone ? clamp01(1 - (sim.t - gone.t) / 0.9) : 0;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(cx - 150, 548, 300, 262, 28); g.fill();
    g.strokeStyle = flash > 0 ? '#ff8070' : C.rim; g.lineWidth = 4 + 4 * flash; g.stroke();
    T(String(months), cx, 712, 156 * (1 + 0.08 * flash), { align: 'center', weight: 900, color: flash > 0.3 ? '#ffd9d4' : '#ffffff' });
    T(won ? 'CHAMPION' : 'MONTHS LEFT', cx, 778, 30, { align: 'center', weight: 900, spacing: 3, color: C.cream });
    T(won ? `${sim.roster[sim.winner].name} WINS!` : fin ? 'ONE CHAMPION' : 'ONE MARBLE OUT', cx, 890, 30, { align: 'center', weight: 900, spacing: 2, color: C.red });
    if (!fin) T('IN EVERY ROOM', cx, 928, 30, { align: 'center', weight: 900, spacing: 2, color: C.red });
    for (let i = 0; i <= n; i++) { const cur = i === sim.secNo; g.fillStyle = cur ? '#ffffff' : i < sim.secNo ? C.rim : 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(46 + i * ((w - 92) / n), 1010, cur ? 9 : 5.5, 0, TAU); g.fill(); }
  }

  function right(painter, g, x0, M, L) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, w = sim.W - x0, cx = x0 + w / 2, T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    panel(g, x0, w, H); g.fillStyle = C.rim; g.fillRect(x0, 0, 5, H);
    if (sim.sec.fin) { finalists(painter, g, x0, w); return; }
    T('FIND YOUR MONTH', cx, 62, 36, { align: 'center', weight: 900, spacing: 2, color: C.cream, max: w - 40 });
    const rh = 81, y0 = 128;
    M.forEach((m, i) => {
      const y = y0 + i * rh, R = sim.roster[m.rids[0]], out = m.alive === 0, hit = L.filter((q) => q.name === m.name).pop(), f = hit ? clamp01(1 - (sim.t - hit.t) / 1.6) : 0;
      const lead = sim.leader >= 0 && sim.roster[sim.leader].name === m.name && !out;
      g.save(); g.beginPath(); g.roundRect(x0 + 20, y - 35, w - 40, 70, 18);
      g.fillStyle = f > 0 ? `rgba(200,40,52,${(0.2 + 0.6 * f).toFixed(3)})` : out ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.09)'; g.fill();
      if (lead) { g.lineWidth = 3; g.strokeStyle = C.gold; g.stroke(); } g.restore();
      g.save(); if (out && f <= 0) g.filter = 'grayscale(1)'; painter.chip(g, R, x0 + 62, y, 29, out ? 0.4 : 1, out ? 'out' : 'win'); g.restore();
      T(m.name, x0 + 104, y + 12, 32, { weight: 900, spacing: 1, max: 186, color: out ? 'rgba(255,255,255,0.35)' : '#ffffff' });
      for (let h = 0; h < 2; h++) heart(g, x0 + w - 92 + h * 40, y + 1, 15, h < m.alive, h === m.alive && f > 0 ? 1 + 0.5 * f : 1);
      if (out) { g.save(); g.strokeStyle = 'rgba(255,120,104,0.8)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 100, y + 2); g.lineTo(x0 + w - 116, y + 2); g.stroke(); g.restore(); }
    });
  }

  function finalists(painter, g, x0, w) {
    const sim = painter.sim, A = EBS.KnockoutArt, cx = x0 + w / 2, since = sim.t - sim.secT, T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    T('THE LAST 3', cx, 84, 46, { align: 'center', weight: 900, spacing: 3, color: C.cream });
    const ru = (rid) => sim.runners.find((u) => u.rid === rid), key = (rid) => { const u = ru(rid); return u.finished ? u.place : 99 + u.rank; };
    const live = sim.runners.filter((u) => !u.out).map((u) => u.rid).sort((a, b) => key(a) - key(b) || a - b);
    live.slice(0, 3).forEach((rid, i) => {
      const M = sim.roster[rid], u = ru(rid), y = 270 + i * 280, k = clamp01((since - 0.2 * i) / 0.4), win = sim.winner === rid;
      g.save(); g.globalAlpha = k; g.fillStyle = win ? 'rgba(255,184,77,0.35)' : 'rgba(0,0,0,0.28)'; g.beginPath(); g.roundRect(x0 + 24, y - 118, w - 48, 236, 30); g.fill();
      g.strokeStyle = win ? '#ffe27a' : 'rgba(255,184,77,0.6)'; g.lineWidth = win ? 6 : 3; g.stroke(); g.restore();
      painter.chip(g, M, cx, y - 34, 62, k, win ? 'win' : sim.leader === rid ? 'lead' : '');
      if (win && A.crown) A.crown(g, cx, y - 98, 32);
      T(M.name, cx, y + 90, 44, { align: 'center', weight: 900, spacing: 2, max: w - 90, alpha: k, color: win ? C.cream : '#ffffff' });
    });
  }
  EBS.KnockoutMonths = Object.assign(EBS.KnockoutMonths || {}, { overlay });
})(typeof window !== 'undefined' ? window : globalThis);
