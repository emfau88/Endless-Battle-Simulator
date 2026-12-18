/* Marble Knockout · Anzeige des Langvideos ONE BY ONE (R51, Paket O3; Weg A, vom Nutzer gewählt am 18.12.2026).
 *
 * Bild 1920 × 1080: Der Raum steht 1080 breit in der Mitte (Kamera mit viewW 1080, levelsim.js). Darüber in der Mitte
 * die Liga-Anzeige der Shorts (ligaOverlay, auf 1080 × 1080 verschoben), links und rechts je 420 feste Seitenflächen:
 *   links   Titel, ROOM n OF 21, Name und Regel des Raums, großer Zähler STILL IN, ONE GOES OUT, Punktreihe
 *   rechts  WHO IS LEFT? mit der Wand aus 24 Gesichtern (Ausgeschiedene grau mit Kreuz), darunter die Karte der zuletzt
 *           Ausgeschiedenen (17th · COMET, Grund); im Finale statt der Wand die drei Finalistinnen groß mit Namen
 * Nach Raum 10 einmal YOUR MARBLE IS OUT? PICK A NEW ONE. Alles nur aus dem Zustand (Seek-Regel); liest die Simulation
 * nur. Stilvorlage: docs/reference/langvideo-one-by-one-vorschau.jpg.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2;
  const SIDE = 420, ROOM = 1080;
  const C = { bg0: '#0f2420', bg1: '#14302a', rim: '#c99a4a', cream: '#fff3c4', gold: '#ffd98a', red: '#ffb9ae' };
  const fade = (age, inn, hold, out) => (age < 0 ? 0 : age < inn ? age / inn : age < inn + hold ? 1 : age < inn + hold + out ? 1 - (age - inn - hold) / out : 0);
  const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  /** Ansicht der Simulation für die Mitte: dieselben Werte, nur 1080 breit (die Liga-Anzeige rechnet mit W / 2).
   *  Ein Objekt mit der Simulation als Prototyp, also ohne einen Wert der Simulation zu ändern. */
  function centerView(painter, sim) {
    if (!painter._obo || painter._obo.sim !== sim) painter._obo = { sim, v: Object.create(sim, { W: { value: ROOM }, format: { value: 'short' } }) };
    return painter._obo.v;
  }

  function panelBg(g, x, w, H) {
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, C.bg0); gr.addColorStop(0.5, C.bg1); gr.addColorStop(1, C.bg0);
    g.fillStyle = gr; g.fillRect(x, 0, w, H);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, w, H);
  }

  /** Ganze Anzeige; painter ist der LevelPainter (pill, chip, outTag, ligaOverlay). */
  function overlay(painter, g) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, W = sim.W, x0 = (W - ROOM) / 2;
    const since = sim.t - Math.max(sim.secT, (sim.introT || 0) + sim.R.ready);
    const alive = sim.roster.filter((m) => m.alive).length;
    // 1 · Mitte: Liga-Anzeige der Shorts im Raum (Haken, Raumkarte mit Regel, Aus-Karten am Ort, Sieg)
    g.save(); g.translate(x0, 0); g.beginPath(); g.rect(0, 0, ROOM, H); g.clip();
    painter.sim = centerView(painter, sim);
    try { painter.ligaOverlay(g, since, alive, 'liga'); } finally { painter.sim = sim; }
    // Nach Raum 10 (Beginn von Raum 11): einmal die Einladung, eine neue Murmel zu wählen
    if (sim.secNo === 10 && !sim.sec.fin) {
      const k = fade(since - 3.2, 0.3, 2.6, 0.5);
      if (k > 0) {
        g.save(); g.globalAlpha = k * 0.6; g.fillStyle = '#04070d'; g.fillRect(0, H * 0.25, ROOM, 150); g.restore();
        A.text(g, 'YOUR MARBLE IS OUT?', ROOM / 2, H * 0.25 + 62, 54, { align: 'center', weight: 900, spacing: 3, outline: true, alpha: k, max: ROOM * 0.9 });
        A.text(g, 'PICK A NEW ONE', ROOM / 2, H * 0.25 + 120, 44, { align: 'center', weight: 900, spacing: 5, outline: true, color: '#ffe9a8', alpha: k, max: ROOM * 0.9 });
      }
    }
    g.restore();
    // 2 · Seitenflächen
    A.useLook(null);
    try { left(painter, g, x0, alive); right(painter, g, x0 + ROOM, alive); } finally { A.useLook(painter.lookId()); }
  }

  function left(painter, g, w, alive) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, n = sim.sections.length - 1, fin = !!sim.sec.fin, cx = w / 2;
    const T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    panelBg(g, 0, w, H);
    g.fillStyle = C.rim; g.fillRect(w - 4, 0, 4, H);
    T('ONE BY ONE', cx, 92, 44, { align: 'center', weight: 900, spacing: 4, color: C.cream });
    g.fillStyle = 'rgba(255,243,196,0.25)'; g.fillRect(cx - 150, 122, 300, 3);
    T(fin ? 'FINAL 3' : `ROOM ${sim.secNo + 1}`, cx, 250, fin ? 92 : 84, { align: 'center', weight: 900, spacing: 2 });
    if (!fin) T(`OF ${n}`, cx, 296, 30, { align: 'center', weight: 800, spacing: 6, color: A.S.sub });
    const spec = sim.level.sections[sim.secNo] || {};
    T(sim.sec.title, cx, 400, 40, { align: 'center', weight: 900, spacing: 2, color: C.gold, max: w - 50 });
    if (spec.rule) T(spec.rule, cx, 448, 24, { align: 'center', weight: 800, spacing: 2, color: A.S.sub, max: w - 50 });
    // großer Zähler; blinkt kurz rot, wenn gerade eine raus ist
    const lastOut = sim.notes.reduce((m, x) => (x.kind === 'out' ? Math.max(m, x.t) : m), -99), flash = clamp01(1 - (sim.t - lastOut) / 0.8);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(cx - 140, 540, 280, 250, 26); g.fill();
    g.strokeStyle = flash > 0 ? `rgba(255,128,112,${(0.8 + 0.2 * flash).toFixed(3)})` : 'rgba(201,154,74,0.8)'; g.lineWidth = 3 + 3 * flash; g.stroke();
    T(String(alive), cx, 700, 150 * (1 + 0.06 * flash), { align: 'center', weight: 900, color: flash > 0.3 ? '#ffd9d4' : '#ffffff' });
    T(fin ? 'IN THE FINAL' : 'STILL IN', cx, 760, 26, { align: 'center', weight: 800, spacing: 6, color: A.S.sub });
    T(fin ? 'ONE CHAMPION' : 'ONE GOES OUT', cx, 880, 32, { align: 'center', weight: 900, spacing: 3, color: C.red });
    // Fortschritt: ein Punkt je Raum und einer fürs Finale
    for (let i = 0; i <= n; i++) {
      const x = 46 + i * ((w - 92) / n), on = i < sim.secNo, cur = i === sim.secNo;
      g.fillStyle = cur ? C.cream : on ? C.rim : 'rgba(255,255,255,0.18)';
      g.beginPath(); g.arc(x, 1000, cur ? 9 : 5.5, 0, TAU); g.fill();
    }
  }

  function right(painter, g, x0, alive) {
    const sim = painter.sim, A = EBS.KnockoutArt, H = sim.H, w = sim.W - x0, cx = x0 + w / 2;
    const T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    panelBg(g, x0, w, H);
    g.fillStyle = C.rim; g.fillRect(x0, 0, 4, H);
    if (sim.sec.fin) { finalists(painter, g, x0, w); return; }
    T('WHO IS LEFT?', cx, 92, 40, { align: 'center', weight: 900, spacing: 4, color: C.cream });
    g.fillStyle = 'rgba(255,243,196,0.25)'; g.fillRect(cx - 150, 122, 300, 3);
    const cols = 4, cw = 92, rh = 118, wx = cx - (cols - 1) * cw / 2, wy = 210, list = sim.outList, last = list.length ? list[list.length - 1] : -1;
    const lastT = last >= 0 ? sim.notes.reduce((m, x) => (x.kind === 'out' && x.rid === last ? Math.max(m, x.t) : m), -99) : -99;
    sim.roster.forEach((M, i) => {
      const x = wx + (i % cols) * cw, y = wy + Math.floor(i / cols) * rh;
      if (M.alive) {
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.fill();
        painter.chip(g, M, x, y, 31, 1, sim.leader === i ? 'lead' : 'win');
        T(M.name, x, y + 56, 15, { align: 'center', weight: 900, spacing: 1, max: 88 });
      } else {
        // Wer gerade raus ist, wird in 0,6 s grau
        const k = i === last ? clamp01((sim.t - lastT) / 0.6) : 1;
        if (k < 1) painter.chip(g, M, x, y, 31 - 5 * k, 1 - 0.7 * k, 'out');
        g.save(); g.globalAlpha = k; g.filter = 'grayscale(1)'; painter.chip(g, M, x, y, 26, 0.3, 'out'); g.restore();
        g.save(); g.globalAlpha = k;
        g.strokeStyle = i === last ? 'rgba(255,120,104,0.95)' : 'rgba(255,120,104,0.45)'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 17, y - 17); g.lineTo(x + 17, y + 17); g.moveTo(x + 17, y - 17); g.lineTo(x - 17, y + 17); g.stroke();
        g.restore();
        T(M.name, x, y + 56, 14, { align: 'center', weight: 800, spacing: 1, color: 'rgba(255,255,255,0.3)', max: 88 });
      }
    });
    // Karte: zuletzt ausgeschieden, mit Platz und Grund
    if (last >= 0) {
      const M = sim.roster[last], place = sim.roster.length - list.length + 1, why = EBS.KnockoutLiga.outKind(M.how, false).text;
      const k = 0.55 + 0.45 * clamp01(1 - (sim.t - lastT - 2.5) / 0.6);
      g.save(); g.globalAlpha = k;
      g.fillStyle = 'rgba(40,12,14,0.9)'; g.beginPath(); g.roundRect(x0 + 40, 930, 340, 110, 22); g.fill();
      g.strokeStyle = 'rgba(255,128,112,0.9)'; g.lineWidth = 3; g.stroke();
      g.restore();
      painter.chip(g, M, x0 + 98, 985, 34, k, 'out');
      T(`${ordinal(place)} · ${M.name}`, x0 + 148, 978, 30, { weight: 900, spacing: 1, max: 220, alpha: k });
      T(why, x0 + 148, 1014, 20, { weight: 800, spacing: 2, color: C.red, max: 220, alpha: k });
    }
  }

  /** Finale: die drei Finalistinnen groß mit Namen; nach dem Ziel ihre Plätze. */
  function finalists(painter, g, x0, w) {
    const sim = painter.sim, A = EBS.KnockoutArt, cx = x0 + w / 2, since = sim.t - sim.secT;
    const T = (s, x, y, size, o) => A.text(g, s, x, y, size, o);
    T('FINAL 3', cx, 92, 44, { align: 'center', weight: 900, spacing: 4, color: C.cream });
    g.fillStyle = 'rgba(255,243,196,0.25)'; g.fillRect(cx - 150, 122, 300, 3);
    const live = sim.runners.filter((u) => !u.out).map((u) => u.rid);
    // Reihenfolge: im Ziel nach Platz, sonst nach Rang im Rennen (aus dem Zustand)
    const ru = (rid) => sim.runners.find((u) => u.rid === rid);
    live.sort((a, b) => { const ua = ru(a), ub = ru(b); return (ua.finished ? ua.place : 99 + ua.rank) - (ub.finished ? ub.place : 99 + ub.rank) || a - b; });
    live.slice(0, 3).forEach((rid, i) => {
      const M = sim.roster[rid], u = ru(rid), y = 270 + i * 270, k = clamp01((since - 0.2 * i) / 0.4), win = sim.winner === rid;
      g.save(); g.globalAlpha = k;
      g.fillStyle = win ? 'rgba(227,178,60,0.28)' : 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(x0 + 28, y - 105, w - 56, 210, 30); g.fill();
      g.strokeStyle = win ? 'rgba(255,217,138,0.95)' : 'rgba(201,154,74,0.6)'; g.lineWidth = win ? 5 : 3; g.stroke();
      g.restore();
      painter.chip(g, M, x0 + 120, y, 72, k, win ? 'win' : sim.leader === rid ? 'lead' : '');
      if (win) A.crown && A.crown(g, x0 + 120, y - 78, 34);
      T(M.name, x0 + 215, y - 6, 46, { weight: 900, spacing: 2, max: w - 240, alpha: k, color: win ? C.cream : '#ffffff' });
      const tag = u && u.finished ? (u.place === 1 ? 'CHAMPION' : `${ordinal(u.place)} PLACE`) : sim.leader === rid ? 'LEADING' : '';
      if (tag) T(tag, x0 + 217, y + 40, 24, { weight: 900, spacing: 3, alpha: k, color: u && u.place === 1 ? C.gold : A.S.sub });
    });
  }

  EBS.KnockoutOneByOne = Object.assign(EBS.KnockoutOneByOne || {}, { overlay, centerView, SIDE, ROOM });
})(typeof window !== 'undefined' ? window : globalThis);
