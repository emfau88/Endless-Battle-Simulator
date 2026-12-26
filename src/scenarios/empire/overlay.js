/* 4 Kingdoms, 3 Wars, 1 Emperor · Herrscher, Anzeige, Karten, Zwischenstand und Krönung (Canvas, nur Darstellung).
 * Alles folgt aus Zustand und Zeit; Texte englisch. Maße 1920 × 1080. */
(function () {
'use strict';
const E = EBS.Empire, { TEAMS, hash, smooth, mix } = E, { clamp } = EBS.util, TAU = Math.PI * 2, FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif', INK = '#1c1730', GOLD = '#ffcf4a';
const pop = (a, d = 0.35) => { const t = clamp(a / d, 0, 1); return t <= 0 ? 0 : 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); };
function text(g, s, x, y, size, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc !== undefined) g.scale(o.sc, o.sc); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.max) { const w = g.measureText(s).width; if (w > o.max) g.scale(o.max / w, o.max / w); }
  if (o.edge !== 0) { g.lineWidth = o.edge || size * 0.2; g.strokeStyle = o.ink || INK; g.strokeText(s, 0, size * 0.045); } g.fillStyle = o.col || '#fff'; g.fillText(s, 0, 0); g.restore();
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const disc = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
const path = (g, d, fill, stroke, w) => { const p = typeof d === 'string' ? new Path2D(d) : d; if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };

// ---------------------------------------------------------------- Kronen
function crown(g, x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s, s); const c = o.dim ? ['#5d5a72', '#77748c', '#45425a'] : ['#f2a81d', '#ffd95a', '#a8650a'];
  path(g, 'M-50 26 L-56 -22 L-28 2 L0 -40 L28 2 L56 -22 L50 26 Z', c[0], INK, 9); path(g, 'M-50 26 L-56 -22 L-28 2 L0 -40 L28 2 L56 -22 L50 26 Z', c[0]); path(g, 'M-44 18 L-49 -9 L-27 9 L0 -28 L10 -13 L-14 18 Z', c[1]); path(g, 'M-50 26 L50 26 L48 12 L-48 12 Z', c[2]);
  for (const [a, b, r] of [[-56, -24, 8], [0, -43, 9], [56, -24, 8]]) { disc(g, a, b, r + 3.5, r + 3.5, INK); disc(g, a, b, r, r, c[1]); } if (!o.dim) { disc(g, 0, 19, 6, 5, '#e23b4e'); disc(g, -26, 19, 5, 4, '#3b9dff'); disc(g, 26, 19, 5, 4, '#35c566'); } g.restore();
}

// ---------------------------------------------------------------- Herrscher: Büste, Kopf bei (0, 0), Radius rund 52
/** mood: calm, happy, worry, angry, sad. */
function face(g, mood, t, id, o = {}) {
  const blink = ((t * 0.9 + id * 1.37) % 3.6) < 0.12, dx = o.dx || 20, y = o.y || -4, look = 3 * Math.sin(t * 0.9 + id * 2), closed = blink || mood === 'happy' && o.squint;
  for (const e of [-1, 1]) {
    if (mood === 'happy' && !blink) path(g, `M${e * dx - 10} ${y + 4} Q${e * dx} ${y - 11} ${e * dx + 10} ${y + 4}`, null, INK, 5.5);
    else if (closed) path(g, `M${e * dx - 9} ${y} L${e * dx + 9} ${y}`, null, INK, 5); else { disc(g, e * dx, y, 12, mood === 'worry' ? 15 : 13, '#fff'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); disc(g, e * dx + look, y + (mood === 'sad' ? 4 : 1), 6.6, 7.6, INK); disc(g, e * dx + look + 2.2, y - 2, 2.4, 2.4, '#fff'); if (o.lash) path(g, `M${e * (dx + 10)} ${y - 7} L${e * (dx + 18)} ${y - 13} M${e * (dx + 6)} ${y - 11} L${e * (dx + 11)} ${y - 19}`, null, INK, 3.5); }
    const [a, b] = { calm: [-21, -21], happy: [-24, -22], worry: [-28, -18], angry: [-13, -26], sad: [-26, -16] }[mood]; path(g, `M${e * (dx - 10)} ${y + a} L${e * (dx + 13)} ${y + b}`, null, o.brow || INK, 7);
  }
  if (mood === 'worry') path(g, 'M46 -30 q9 14 0 19 q-9 -5 0 -19', '#8fe0ff', INK, 2.5); if (mood === 'sad') for (const e of [-1, 1]) { const q = (t * 0.8 + (e + 1) * 0.25) % 1; disc(g, e * (dx + 6), y + 16 + q * 22, 4, 6, `rgba(120,214,255,${1 - q})`); }
}
function mouth(g, mood, y = 24, w = 14, lip = null) {
  if (mood === 'happy') { path(g, `M${-w} ${y - 5} Q0 ${y - 1} ${w} ${y - 5} Q${w * 0.9} ${y + 15} 0 ${y + 15} Q${-w * 0.9} ${y + 15} ${-w} ${y - 5} Z`, '#7a1f2c', INK, 3.5); path(g, `M${-w * 0.6} ${y + 9} Q0 ${y + 3} ${w * 0.6} ${y + 9} Q0 ${y + 18} ${-w * 0.6} ${y + 9}`, '#ff7b86'); path(g, `M${-w + 3} ${y - 3} Q0 ${y + 1} ${w - 3} ${y - 3} L${w - 5} ${y + 1} Q0 ${y + 5} ${-w + 5} ${y + 1} Z`, '#fff'); }
  else if (mood === 'worry') { disc(g, 0, y + 3, 7, 8, '#7a1f2c'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } else { const k = { calm: 5, angry: -5, sad: -8 }[mood]; path(g, `M${-w * 0.8} ${y - k * 0.4} Q0 ${y + k * 1.6} ${w * 0.8} ${y - k * 0.4}`, null, lip || INK, 5); }
}
/** true: ohne eigene Krone zeichnen, weil die Kaiserkrone auf den Kopf kommt. */
let BARE = false;
const KINGS = [
  function azur(g, m, t) {
    path(g, 'M-82 122 Q-84 62 -40 52 L40 52 Q84 62 82 122 Z', '#2467bd', INK, 5); path(g, 'M-58 60 Q0 100 58 60 L50 48 L-50 48 Z', '#f7f4ec', INK, 4); for (const [x, y] of [[-38, 66], [-14, 78], [14, 78], [38, 66]]) path(g, `M${x} ${y - 5} l4 10 l-8 0 Z`, INK);
    path(g, 'M-54 -8 Q-60 -44 -40 -50 L40 -50 Q60 -44 54 -8 Q58 30 44 40 L-44 40 Q-58 30 -54 -8 Z', '#e9eef4', INK, 5); disc(g, 0, -4, 45, 43, '#f4c9a0');
    path(g, 'M-50 2 Q-46 18 -26 12 Q-10 8 0 14 Q10 8 26 12 Q46 18 50 2 Q58 52 28 78 Q14 96 0 98 Q-14 96 -28 78 Q-58 52 -50 2 Z', '#eef2f7', INK, 5); path(g, 'M-30 40 Q-22 66 -8 80 M30 40 Q22 66 8 80 M0 50 L0 84', null, '#c3cdd9', 5); mouth(g, m, 30, 13); path(g, 'M0 14 Q-14 6 -34 20 Q-18 30 0 20 Q18 30 34 20 Q14 6 0 14 Z', '#fff', INK, 4); disc(g, 0, 8, 9, 8, '#eeb088'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); face(g, m, t, 0, { y: -12, brow: '#d5dde6' });
    if (BARE) { path(g, 'M-52 -14 Q-56 -62 0 -66 Q56 -62 52 -14 Q34 -40 0 -40 Q-34 -40 -52 -14 Z', '#e9eef4', INK, 5); return; }
    path(g, 'M-50 -38 L-54 -84 L-28 -62 L0 -98 L28 -62 L54 -84 L50 -38 Q0 -24 -50 -38 Z', '#dfe7f1', INK, 5); path(g, 'M-50 -46 Q0 -32 50 -46 L50 -38 Q0 -24 -50 -38 Z', '#3b9dff', INK, 3.5); for (const [x, y] of [[-54, -88], [0, -103], [54, -88]]) { disc(g, x, y, 8, 8, '#7cc4ff'); g.stroke(); } path(g, 'M0 -78 l9 14 l-9 14 l-9 -14 Z', '#3b9dff', INK, 3);
  },
  function ember(g, m, t) {
    const f = 4 * Math.sin(t * 3); path(g, `M-60 60 Q-92 10 -74 -36 Q-80 -70 ${-52 + f} -96 Q-46 -78 -34 -78 Q-22 -104 ${2 + f} -120 Q6 -92 22 -86 Q40 -96 ${58 - f} -104 Q58 -74 72 -44 Q92 6 62 62 Z`, '#e8431f', INK, 5); path(g, `M-54 46 Q-74 0 -58 -38 Q-56 -62 ${-44 + f} -76 Q-38 -58 -22 -60 Q-12 -80 ${2 + f} -94 Q4 -70 22 -68 Q38 -74 ${48 - f} -82 Q46 -56 56 -38 Q74 0 54 48 Z`, '#ff8a2b');
    path(g, 'M-80 122 Q-78 66 -36 56 L36 56 Q78 66 80 122 Z', '#3a2233', INK, 5); path(g, 'M-44 58 L-66 22 L-24 50 Z M44 58 L66 22 L24 50 Z', '#7d1a24', INK, 4); path(g, 'M-16 56 L0 82 L16 56 Z', '#f6cba6', INK, 3.5); disc(g, 0, 88, 9, 10, '#ff5340'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    path(g, 'M-44 -20 Q-46 -46 0 -46 Q46 -46 44 -20 Q46 24 22 42 Q0 56 -22 42 Q-46 24 -44 -20 Z', '#f8d3b0', INK, 5); path(g, 'M-46 -14 Q-40 -46 -8 -46 Q-22 -34 -30 -18 Q-36 -10 -46 -14 Z M46 -14 Q44 -44 8 -46 Q26 -34 32 -18 Q38 -10 46 -14 Z', '#e8431f', INK, 3.5); disc(g, -29, 16, 8, 5, 'rgba(255,90,80,.35)'); disc(g, 29, 16, 8, 5, 'rgba(255,90,80,.35)'); face(g, m, t, 1, { y: -4, dx: 19, lash: true, brow: '#9c2412' }); path(g, 'M-4 12 Q0 16 5 12', null, INK, 3.5); mouth(g, m, 27, 12, '#c22536');
    if (BARE) return;
    path(g, 'M-42 -40 L-48 -74 L-30 -58 L-20 -88 L-6 -60 L0 -102 L6 -60 L20 -88 L30 -58 L48 -74 L42 -40 Q0 -54 -42 -40 Z', '#352b40', INK, 5); for (const [x, y] of [[-24, -52], [0, -57], [24, -52]]) path(g, `M${x} ${y - 8} l6 8 l-6 8 l-6 -8 Z`, '#ff5340', INK, 2.5);
  },
  function jade(g, m, t) {
    for (const e of [-1, 1]) path(g, `M${e * 26} -62 Q${e * 40} -86 ${e * 36} -112 M${e * 37} -84 Q${e * 52} -90 ${e * 60} -106 M${e * 34} -96 Q${e * 26} -106 ${e * 20} -120`, null, INK, 15); for (const e of [-1, 1]) path(g, `M${e * 26} -62 Q${e * 40} -86 ${e * 36} -112 M${e * 37} -84 Q${e * 52} -90 ${e * 60} -106 M${e * 34} -96 Q${e * 26} -106 ${e * 20} -120`, null, '#a9753f', 8);
    path(g, 'M-84 122 Q-82 58 -42 48 L42 48 Q82 58 84 122 Z', '#1f7a42', INK, 5); path(g, 'M-60 4 Q-70 -60 0 -74 Q70 -60 60 4 Q62 42 40 58 L-40 58 Q-62 42 -60 4 Z', '#2fa457', INK, 5); for (const e of [-1, 1]) path(g, `M${e * 40} -8 Q${e * 74} -22 ${e * 84} -30 Q${e * 78} 8 ${e * 42} 14 Z`, '#eec39a', INK, 4.5);
    path(g, 'M-44 -14 Q-42 -50 0 -52 Q42 -50 44 -14 Q46 24 20 44 Q0 54 -20 44 Q-46 24 -44 -14 Z', '#f0c79e', INK, 4.5); path(g, 'M-44 -18 Q-36 -52 0 -52 Q36 -52 44 -18 Q30 -34 12 -32 L0 -18 L-12 -32 Q-30 -34 -44 -18 Z', '#6b4327', INK, 3.5); path(g, 'M-40 10 L-24 14 M-39 19 L-26 21 M40 10 L24 14 M39 19 L26 21', null, '#2fa457', 5); face(g, m, t, 2, { y: -4, dx: 19, brow: '#6b4327' }); path(g, 'M-4 12 Q0 16 5 12', null, INK, 3.5); mouth(g, m, 27, 13);
    for (const [x, y, r] of [[-46, -42, -0.9], [-24, -58, -0.4], [0, -64, 0], [24, -58, 0.4], [46, -42, 0.9]]) { g.save(); g.translate(x, y); g.rotate(r); path(g, 'M0 12 Q-14 -2 0 -22 Q14 -2 0 12 Z', '#8fe05a', INK, 3.5); path(g, 'M0 8 L0 -12', null, '#3d9a3c', 2.5); g.restore(); } path(g, 'M-15 62 L15 62 L0 82 Z', GOLD, INK, 3.5);
  },
  function solar(g, m, t) {
    path(g, 'M-84 122 Q-82 60 -40 50 L40 50 Q82 60 84 122 Z', '#f4efe2', INK, 5); path(g, 'M-30 50 L0 104 L30 50 Z', '#e8a417', INK, 4); disc(g, 0, 80, 9, 9, '#e23b4e'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    path(g, 'M-46 -20 Q-46 -44 0 -46 Q46 -44 46 -20 Q48 24 24 44 Q0 58 -24 44 Q-48 24 -46 -20 Z', '#d99a63', INK, 5); path(g, 'M-20 40 Q0 32 20 40 Q14 72 0 80 Q-14 72 -20 40 Z', '#3b2417', INK, 4); mouth(g, m, 30, 12); path(g, 'M0 17 Q-14 10 -26 20 Q-38 26 -42 12 Q-44 34 -26 32 Q-10 30 0 22 Q10 30 26 32 Q44 34 42 12 Q38 26 26 20 Q14 10 0 17 Z', '#3b2417', INK, 3.5); disc(g, 0, 10, 9, 8, '#c98650'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); face(g, m, t, 3, { y: -8, dx: 20, brow: '#3b2417' }); for (const e of [-1, 1]) { disc(g, e * 48, 16, 6, 7, GOLD); g.strokeStyle = INK; g.stroke(); }
    path(g, 'M-58 -22 Q-78 -62 -36 -86 Q0 -108 36 -86 Q78 -62 58 -22 Q30 -42 0 -42 Q-30 -42 -58 -22 Z', '#fffaf0', INK, 5); path(g, 'M-56 -30 Q-30 -76 30 -88 M-40 -38 Q-4 -72 54 -70 M56 -30 Q44 -58 10 -68', null, '#d9ccb0', 5); g.save(); g.translate(0, -72); g.rotate(0.1 * Math.sin(t * 1.7)); path(g, 'M0 0 Q-20 -36 2 -62 Q24 -34 0 0 Z', '#ffc42b', INK, 4); disc(g, 1, -36, 6, 9, '#2f86d8'); g.restore(); disc(g, 0, -56, 13, 14, '#e23b4e'); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); disc(g, -4, -60, 4, 4, '#ffb0b8');
  },
];
function king(g, id, x, y, s, mood = 'calm', t = 0, o = {}) { g.save(); BARE = !!o.bare; g.translate(x, y); g.scale(o.flip ? -s : s, s); KINGS[id](g, mood, t); BARE = false; g.restore(); }
/** Porträt im Wappenkreis. */
function badge(g, id, x, y, r, mood, t, o = {}) {
  const T = TEAMS[id]; g.save(); disc(g, x, y, r + 7, r + 7, INK); disc(g, x, y, r + 3, r + 3, o.ring || '#fff'); g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip(); const q = g.createRadialGradient(x, y - r * 0.4, r * 0.1, x, y, r * 1.2); q.addColorStop(0, T.col); q.addColorStop(1, T.dark); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.gone) g.filter = 'grayscale(1) brightness(.72)'; king(g, id, x, y + r * 0.24, r / 92, mood, t); g.restore(); g.restore();
}

// ---------------------------------------------------------------- Anzeige während des Kriegs
/** Stimmung der Herrscher aus dem Kriegsgeschehen. */
function moodOf(w, id, now) {
  const f = w.factions[id]; if (!f.alive) return 'sad'; if (w.phase === 'finished') return 'happy'; const hq = w.tiles[f.hq], since = (k) => w.fx.some((q) => q.k === k && q.team === id && now - q.t < 2.5 && now >= q.t);
  if (w.falls.some((q) => q.by === id && now - q.time < 5)) return 'happy'; if (since('trample') || since('burn') || since('ice')) return 'angry'; if (now - hq.lastBattle < 5) return 'worry'; const n = w.counts(); if (n[id] < 9) return 'worry'; return n[id] === Math.max(...n) && n[id] > 45 ? 'happy' : 'calm';
}
const PLATE = { w: 424, h: 104, y: 20, x: [22, 462, 1034, 1474] };
function plates(g, sim, slide) {
  const w = sim.war, now = sim.now, n = w.counts(), land = w.land, best = Math.max(...n), pts = E.standings(sim.results.filter((r) => r.no < sim.part.no)).pts;
  for (let id = 0; id < 4; id++) {
    const T = TEAMS[id], x = PLATE.x[id], y = PLATE.y - 170 * (1 - smooth(slide * 1.5 - id * 0.12)), alive = w.factions[id].alive, lead = alive && n[id] === best && w.phase === 'running' && w.time > 12, fall = w.falls.find((f) => f.id === id), hit = fall ? now - fall.time : 9, jig = hit < 0.6 ? 9 * Math.sin(hit * 55) * (1 - hit / 0.6) : 0;
    g.save(); g.translate(x + jig, y); if (lead) { g.shadowColor = GOLD; g.shadowBlur = 18 + 5 * Math.sin(now * 4); } round(g, 40, 6, PLATE.w - 40, 92, 22); g.fillStyle = INK; g.fill(); g.shadowBlur = 0; round(g, 44, 10, PLATE.w - 48, 84, 19); const q = g.createLinearGradient(0, 0, 0, 100); q.addColorStop(0, alive ? T.col : '#6b6880'); q.addColorStop(1, alive ? T.dark : '#3a374c'); g.fillStyle = q; g.fill();
    badge(g, id, 52, 52, 47, moodOf(w, id, now), now, { gone: !alive, ring: lead ? GOLD : '#fff' }); text(g, T.name, 116, 34, 36, { align: 'left', edge: 6 });
    const bx = 116, bw = 200, by = 58; round(g, bx - 4, by - 4, bw + 8, 30, 15); g.fillStyle = INK; g.fill(); if (alive) { const k = Math.max(0.07, n[id] / land); round(g, bx, by, bw * k, 22, 11); g.fillStyle = '#fff'; g.fill(); text(g, `${Math.round(100 * n[id] / land)}%`, 368, 69, 32, { edge: 6 }); } else text(g, 'FALLEN', bx + bw / 2, by + 11, 20, { edge: 0, col: '#ff9a94' });
    crown(g, 344, 32, 0.30, { dim: !pts[id] }); text(g, String(pts[id]), 386, 33, 32, { edge: 6, col: pts[id] ? GOLD : '#c9c6da' }); if (!alive) { g.save(); g.translate(52, 52); path(g, 'M-34 -34 L34 34 M34 -34 L-34 34', null, INK, 17); path(g, 'M-34 -34 L34 34 M34 -34 L-34 34', null, '#ff5340', 9); g.restore(); } g.restore();
  }
  const y = 20 - 170 * (1 - smooth(slide * 1.5)); g.save(); g.translate(960, y); round(g, -66, 4, 132, 96, 20); g.fillStyle = INK; g.fill(); text(g, 'WAR', 0, 27, 25, { edge: 0, col: GOLD }); text(g, `${sim.part.no}/3`, 0, 65, 48, { edge: 0 }); g.restore();
}
/** Kleine Schilder an den Burgen: Name und Besatzung. */
function castleTags(g, sim, view) {
  const w = sim.war, now = sim.now; for (const f of w.factions) { if (!f.alive) continue; const t = w.tiles[f.hq], p = view.project(t.x, t.height, t.z + 1.25), hot = now - t.lastBattle < 1.2, s = 1.34 * (hot ? 1.1 + 0.05 * Math.sin(now * 30) : 1), n = String(Math.max(0, Math.floor(t.units)));
    g.save(); g.translate(p.x, p.y + 6); g.scale(s, s); g.font = `900 24px ${FONT}`; const W = Math.max(64, g.measureText(n).width + 50); round(g, -W / 2, -17, W, 34, 12); g.fillStyle = INK; g.fill(); round(g, -W / 2 + 3, -14, W - 6, 28, 10); g.fillStyle = hot ? '#fff' : TEAMS[f.id].col; g.fill(); path(g, `M${-W / 2 + 12} -8 h15 v8 q0 8 -7.5 11 q-7.5 -3 -7.5 -11 Z`, hot ? '#ff5340' : '#fff', INK, 2.5); text(g, n, 13, 1, 24, { edge: hot ? 0 : 5, col: hot ? INK : '#fff' }); g.restore(); }
}
function banner(g, sim) {
  const list = sim.notes.filter((n) => sim.u >= n.u && sim.u < n.u + n.sec); if (!list.length) return; const n = list[list.length - 1], a = sim.u - n.u, k = pop(a, 0.32) * (1 - smooth((a - n.sec + 0.3) / 0.3)), T = n.team >= 0 ? TEAMS[n.team] : null; if (k <= 0.01) return;
  g.save(); g.translate(960, 986); g.scale(k, k); g.font = `900 52px ${FONT}`; const w1 = g.measureText(n.text).width; g.font = `900 32px ${FONT}`; const W = Math.max(w1, g.measureText(n.sub).width) + 130; round(g, -W / 2, -62, W, 126, 30); g.fillStyle = INK; g.fill(); round(g, -W / 2 + 6, -56, W - 12, 114, 25); const q = g.createLinearGradient(0, -56, 0, 58); q.addColorStop(0, T ? T.col : '#7a4bd0'); q.addColorStop(1, T ? T.dark : '#3c2380'); g.fillStyle = q; g.fill(); text(g, n.text, 0, -15, 52, { edge: 9 }); text(g, n.sub, 0, 32, 32, { edge: 7, col: '#ffe9a8' }); g.restore();
}
/** Duell der letzten zwei: beide Herrscher schieben sich von den Seiten herein. */
function duel(g, sim) {
  if (sim.duelAt === undefined || sim.duelAt === null || !sim.duel) return; const a = sim.u - sim.duelAt; if (a < 0 || a > 3) return; const k = smooth(a / 0.35) * (1 - smooth((a - 2.6) / 0.35)); g.save(); g.globalAlpha = 0.55 * k; g.fillStyle = '#0d0a1c'; g.fillRect(0, 0, 1920, 1080); g.globalAlpha = 1;
  for (const [e, id] of [[-1, sim.duel.a], [1, sim.duel.b]]) { const T = TEAMS[id], x = 960 + e * (430 + 1200 * (1 - k)); g.save(); g.translate(x, 540); g.rotate(-0.05); round(g, -340, -205, 680, 410, 46); g.fillStyle = INK; g.fill(); round(g, -328, -193, 656, 386, 38); const q = g.createLinearGradient(0, -190, 0, 190); q.addColorStop(0, T.col); q.addColorStop(1, T.dark); g.fillStyle = q; g.fill(); g.save(); round(g, -328, -193, 656, 386, 38); g.clip(); king(g, id, e * 20, 6, 2.0, 'angry', a, { flip: e > 0 }); g.restore(); text(g, T.name, 0, 158, 88, { edge: 16 }); g.restore(); }
  text(g, 'VS', 960, 540, 190, { col: GOLD, sc: pop(a - 0.25, 0.3) * k, edge: 34, rot: -0.06 }); const pts = E.standings(sim.results.filter((r) => r.no < sim.part.no)).pts, fresh = sim.results.every((r) => r.no >= sim.part.no || (r.order[0] !== sim.duel.a && r.order[0] !== sim.duel.b)); text(g, 'FINAL DUEL', 960, 262, 92, { sc: k, edge: 18 }); if (sim.part.no === 3) { if (pts.every((q) => q === pts[0])) text(g, 'THE WINNER BECOMES EMPEROR', 960, 836, 66, { sc: pop(a - 0.6) * k, edge: 14, col: GOLD }); if (fresh) text(g, 'NEITHER HAS WON A WAR YET', 960, 912, 44, { sc: pop(a - 0.9) * k, edge: 10 }); } g.restore();
}

// ---------------------------------------------------------------- Karten zwischen den Teilen
function veil(g, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#120d26'; g.fillRect(0, 0, 1920, 1080); g.restore(); }
const RULE = { herd: ['MAMMOTH STAMPEDE', 'They crush every army on their path'], kraken: ['KRAKEN', 'It breaks the ice under every army'], dragon: ['DRAGON', 'It always hunts the biggest kingdom'] };
function warCard(g, sim) {
  const u = sim.u, k = 1 - smooth((u - E.CARD + 0.55) / 0.5); if (k <= 0) return; const no = sim.part.no, m = sim.war.map, R = RULE[m.monster]; g.save(); g.globalAlpha = k; const v = g.createLinearGradient(0, 0, 0, 1080); v.addColorStop(0, 'rgba(18,13,38,.82)'); v.addColorStop(0.55, 'rgba(18,13,38,.35)'); v.addColorStop(1, 'rgba(18,13,38,.80)'); g.fillStyle = v; g.fillRect(0, 0, 1920, 1080);
  text(g, no === 3 ? 'THE LAST WAR' : `WAR ${no} OF 3`, 960, 196, 74, { col: GOLD, sc: pop(u - 0.25), edge: 15 }); text(g, m.title, 960, 326, 168, { sc: pop(u - 0.5, 0.4), edge: 30, max: 1640 });
  const a = u - 1.2; if (a > 0) { text(g, 'BEWARE OF THE', 960, 800, 40, { a: smooth(a / 0.3), col: '#ffe9a8', edge: 9 }); text(g, R[0], 960, 868, 92, { sc: pop(a - 0.15), edge: 18, col: '#ff8a6b' }); text(g, R[1], 960, 944, 40, { a: smooth((a - 0.6) / 0.4), edge: 9 }); } g.restore();
}
function wonBanner(g, sim) {
  const v = sim.u - sim.endAt, id = sim.war.winner, T = TEAMS[id], k = pop(v - 0.35, 0.4) * (sim.part.no < 3 ? 1 : 1 - smooth((v - E.HOLD + 0.4) / 0.4)); if (v < 0.3) return; confetti(g, v - 0.4, id, sim.part.no); g.save(); g.translate(960, 560); g.scale(k, k); disc(g, 0, -86, 172, 172, INK); badge(g, id, 0, -86, 158, 'happy', v, { ring: GOLD }); crown(g, 0, -266 - 8 * Math.abs(Math.sin(v * 4)), 1.35); round(g, -520, 74, 1040, 176, 44); g.fillStyle = INK; g.fill(); round(g, -510, 84, 1020, 156, 36); const q = g.createLinearGradient(0, 84, 0, 240); q.addColorStop(0, T.col); q.addColorStop(1, T.dark); g.fillStyle = q; g.fill(); text(g, `${T.name} WINS WAR ${sim.part.no}!`, 0, 164, 104, { edge: 20, max: 960 }); g.restore();
}
function confetti(g, a, id, seed = 0) {
  if (a <= 0) return; const cols = [TEAMS[id].col, '#fff', GOLD, TEAMS[id].dark, '#ff7ab8', '#7ad7ff']; for (let i = 0; i < 190; i++) { const s = i + seed * 1000, side = i % 2 ? 1 : -1, x0 = side < 0 ? -20 : 1940, vx = -side * (260 + 900 * hash(s)), vy = -(900 + 700 * hash(s * 3)), age = a - hash(s * 7) * 0.6; if (age < 0) continue; const drag = (1 - Math.exp(-1.1 * age)) / 1.1, x = x0 + vx * drag + 26 * Math.sin(age * 4 + s), y = 860 + vy * drag + 150 * age * age * 0.9; if (y > 1100) continue; g.save(); g.translate(x, y); g.rotate(age * (3 + 5 * hash(s * 5)) + s); g.scale(1, Math.cos(age * 7 + s)); g.fillStyle = cols[i % 6]; g.fillRect(-9, -6, 18, 12); g.restore(); }
}
/** Zwischenstand: Die Kronen des Krieges fliegen einzeln zu den Herrschern. */
function table(g, sim, v) {
  const k = smooth(v / 0.45), out = 1 - smooth((v - E.TABLE + 0.45) / 0.45); if (k <= 0) return; const no = sim.part.no, res = sim.results[sim.results.length - 1], before = E.standings(sim.results.slice(0, -1)).pts, after = sim.table.pts; g.save(); veil(g, 0.80 * k * out); g.translate(0, 1080 * (1 - k)); g.globalAlpha = out;
  text(g, `CROWNS FOR WAR ${no}`, 960, 118, 96, { col: GOLD, edge: 18 }); let seen = 0; const place = ['1ST', '2ND', '3RD', '4TH'];
  res.order.forEach((id, i) => {
    const T = TEAMS[id], x = 240 + i * 480, a = v - 0.5 - i * 0.12, s = pop(a, 0.35); if (s <= 0) return; const gain = E.POINTS[i]; let have = before[id]; g.save(); g.translate(x, 500); g.scale(s, s); round(g, -212, -270, 424, 560, 40); g.fillStyle = INK; g.fill(); round(g, -204, -262, 408, 544, 34); const q = g.createLinearGradient(0, -262, 0, 282); q.addColorStop(0, T.col); q.addColorStop(1, T.dark); g.fillStyle = q; g.fill();
    badge(g, id, 0, -96, 112, i === 0 ? 'happy' : i === 3 ? 'sad' : 'calm', v); text(g, gain ? `${place[i]}  +${gain}` : place[i], 0, -230, 46, { edge: 9, col: i === 0 ? GOLD : '#fff' }); text(g, T.name, 0, 62, 60, { edge: 12 });
    for (let j = 0; j < gain; j++) { const q0 = 1.6 + (seen + j) * 0.5, b = v - q0; if (b >= 0) have++; } const total = before[id] + gain, row = Math.max(3, total), step = Math.min(84, 360 / row); for (let j = 0; j < total; j++) { const born = j < before[id] ? 9 : v - 1.6 - (seen + j - before[id]) * 0.5; if (born < 0) continue; const z = born < 0.4 ? 1 + 1.3 * (1 - smooth(born / 0.4)) : 1; crown(g, (j - (total - 1) / 2) * step, 142, 0.62 * z * Math.min(1, step / 74)); } text(g, String(have), 0, 232, 88, { edge: 15, col: GOLD }); seen += gain; g.restore();
  });
  const tied = after.every((p) => p === after[0]), top = Math.max(...after), leaders = after.map((p, i) => [p, i]).filter(([p]) => p === top), a = v - 5.0; if (a > 0) { const s = tied ? 'ALL FOUR ARE TIED!' : leaders.length > 1 ? 'TIED AT THE TOP!' : `${TEAMS[leaders[0][1]].name} LEADS`; text(g, s, 960, 872, 96, { sc: pop(a), edge: 19, col: tied ? '#ff8a6b' : '#fff' }); text(g, no === 1 ? 'THE LONGER YOU SURVIVE, THE MORE CROWNS YOU GET' : tied ? 'THE LAST WAR DECIDES WHO BECOMES EMPEROR' : Math.max(...after) - Math.min(...after) <= 3 ? 'EVERYONE CAN STILL BECOME EMPEROR' : 'THE LAST WAR DECIDES EVERYTHING', 960, 958, 42, { a: smooth((a - 0.4) / 0.4), edge: 10, col: '#ffe9a8' }); } g.restore();
}

// ---------------------------------------------------------------- Auftakt
const HOOK = [['4 KINGDOMS', '#fff'], ['3 WARS', '#fff'], ['1 EMPEROR', GOLD]];
function intro(g, sim) {
  const u = sim.u, S = E.SHOT; if (u < 3 * S) { const i = Math.min(2, Math.floor(u / S)), a = u - i * S; const q = g.createLinearGradient(0, 700, 0, 1080); q.addColorStop(0, 'rgba(13,10,28,0)'); q.addColorStop(1, 'rgba(13,10,28,.75)'); g.fillStyle = q; g.fillRect(0, 700, 1920, 380); text(g, HOOK[i][0], 960, 905, 210, { sc: i === 0 && a < 0.4 ? 0.9 + 0.1 * smooth(a / 0.3) : pop(a, 0.28), edge: 38, col: HOOK[i][1] }); if (a < 0.16 && i) { g.fillStyle = `rgba(255,255,255,${0.7 * (1 - a / 0.16)})`; g.fillRect(0, 0, 1920, 1080); } return; }
  const a = u - 3 * S, k = smooth(a / 0.35), out = smooth((u - E.INTRO + 0.35) / 0.35); veil(g, 0.62 * k); g.save(); g.translate(0, -1100 * out * out); text(g, 'PICK YOUR RULER!', 960, 126, 128, { sc: pop(a - 0.1), edge: 24, col: GOLD });
  for (let i = 0; i < 4; i++) { const T = TEAMS[i], b = a - 0.5 - i * 0.45, s = pop(b, 0.38); if (s <= 0) continue; const x = 246 + i * 476, hop = 10 * Math.max(0, Math.sin(a * 5 - i * 1.3)); g.save(); g.translate(x, 560); g.scale(s, s); round(g, -222, -330, 444, 690, 46); g.fillStyle = INK; g.fill(); round(g, -212, -320, 424, 670, 38); const q = g.createLinearGradient(0, -320, 0, 350); q.addColorStop(0, T.col); q.addColorStop(1, T.dark); g.fillStyle = q; g.fill(); g.save(); round(g, -212, -320, 424, 670, 38); g.clip(); g.save(); g.translate(0, -60); g.rotate(a * 0.18); g.fillStyle = 'rgba(255,255,255,.13)'; for (let j = 0; j < 10; j++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -620); g.lineTo(70, -620); g.fill(); } g.restore(); king(g, i, 0, -20 - hop, 2.1, a > 4.2 ? 'happy' : 'calm', a); g.fillStyle = INK; g.fillRect(-212, 216, 424, 140); g.restore(); text(g, T.ruler.split(' ')[0], 0, 246, 36, { edge: 0, col: '#ffe9a8' }); text(g, T.name, 0, 302, 80, { edge: 0, col: T.col }); g.restore(); }
  text(g, 'WHO WILL RULE THEM ALL?', 960, 990, 66, { a: smooth((a - 3) / 0.5), edge: 14 }); g.restore();
}

// ---------------------------------------------------------------- Krönung
const rank = (id) => (id === 1 ? 'EMPRESS' : 'EMPEROR');
/** Kronenzahl auf dunklem Schild. */
function tally(g, x, y, n) { round(g, x - 52, y - 27, 104, 54, 20); g.fillStyle = INK; g.fill(); crown(g, x - 20, y, 0.4); text(g, String(n), x + 24, y + 1, 40, { edge: 0, col: GOLD }); }
function hall(g, id, t) {
  const T = TEAMS[id], q = g.createLinearGradient(0, 0, 0, 1080); q.addColorStop(0, '#2a1c4e'); q.addColorStop(0.7, '#4a2c6e'); q.addColorStop(1, '#2b1a48'); g.fillStyle = q; g.fillRect(0, 0, 1920, 1080);
  g.save(); g.translate(960, 420); g.rotate(t * 0.05); for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = 'rgba(255,214,110,.10)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1300); g.lineTo(90, -1300); g.fill(); } g.restore();
  const w = g.createRadialGradient(960, 430, 40, 960, 430, 700); w.addColorStop(0, 'rgba(255,222,130,.55)'); w.addColorStop(1, 'rgba(255,222,130,0)'); g.fillStyle = w; g.fillRect(0, 0, 1920, 1080);
  for (const x of [90, 430, 1490, 1830]) { const c = g.createLinearGradient(x - 52, 0, x + 52, 0); c.addColorStop(0, '#6b5a94'); c.addColorStop(0.45, '#cfc0ee'); c.addColorStop(1, '#5a4a82'); g.fillStyle = c; g.fillRect(x - 46, 0, 92, 900); g.fillStyle = '#f0c14a'; g.fillRect(x - 62, 862, 124, 40); g.fillRect(x - 62, 0, 124, 34); }
  for (const x of [260, 1660]) { const s = 10 * Math.sin(t * 1.3 + x); g.beginPath(); g.moveTo(x - 86, 60); g.lineTo(x + 86, 60); g.lineTo(x + 86 + s, 560); g.lineTo(x + s, 620); g.lineTo(x - 86 + s, 560); g.closePath(); g.fillStyle = T.col; g.fill(); g.lineWidth = 8; g.strokeStyle = '#f0c14a'; g.stroke(); crown(g, x + s * 0.5, 300, 1.1); g.fillStyle = '#f0c14a'; g.fillRect(x - 108, 44, 216, 18); }
  g.fillStyle = '#3a2360'; g.fillRect(0, 900, 1920, 180); path(g, 'M700 1080 L820 900 L1100 900 L1220 1080 Z', '#b3202f'); path(g, 'M716 1080 L832 900 L846 900 L744 1080 Z M1204 1080 L1088 900 L1074 900 L1176 1080 Z', '#f0c14a');
  path(g, 'M756 906 L770 250 Q960 120 1150 250 L1164 906 Z', T.dark, INK, 10); path(g, 'M756 906 L770 250 Q960 120 1150 250 L1164 906', null, '#f0c14a', 16); path(g, 'M806 906 L816 288 Q960 190 1104 288 L1114 906 Z', T.col); for (const x of [770, 1150]) { disc(g, x, 246, 30, 30, INK); disc(g, x, 246, 24, 24, '#f0c14a'); }
}
function crownPart(g, sim) {
  const u = sim.u, { order, pts } = sim.table, id = order[0], T = TEAMS[id], land = 5.4, end = u - 13.2, seat = [474, 482, 418, 372][id]; hall(g, id, u); const happy = u > land;
  // Die anderen drei stehen daneben und klatschen
  order.slice(1).forEach((o, i) => { const x = [330, 590, 1420][i], y = 800 + 10 * (happy ? Math.abs(Math.sin(u * 6 + i)) : 0) * -1; g.save(); g.beginPath(); g.rect(0, 0, 1920, 910); g.clip(); king(g, o, x, y, 1.05, happy ? 'happy' : u > 3 ? 'worry' : 'calm', u, { flip: i === 2 }); g.restore(); tally(g, x, 896, pts[o]); });
  g.save(); g.beginPath(); g.rect(0, 0, 1920, 910); g.clip(); king(g, id, 960, 640 - 10 * (happy ? Math.abs(Math.sin(u * 5)) : 0), 2.35, happy ? 'happy' : 'calm', u, { bare: true }); g.restore();
  // Kaiserkrone sinkt herab
  const y = u < land ? mix(-160, seat, smooth((u - 1.6) / (land - 1.6))) : seat - 10 * Math.abs(Math.sin(u * 5)), shine = u - land; if (u > 1.4) { g.save(); g.shadowColor = '#ffe9a8'; g.shadowBlur = 40; crown(g, 960, y, 2.35, { rot: 0.03 * Math.sin(u * 2) }); g.restore(); } if (shine > 0 && shine < 0.7) { g.save(); g.globalAlpha = 1 - shine / 0.7; g.strokeStyle = '#fff3c0'; g.lineWidth = 26 * (1 - shine / 0.7); disc(g, 960, 400, 200 + 900 * shine, 200 + 900 * shine); g.stroke(); g.restore(); }
  if (happy) { confetti(g, shine, id, 9); confetti(g, shine - 2, id, 10); confetti(g, shine - 4.2, id, 11); }
  if (u < land) text(g, 'THE CROWN GOES TO…', 960, 1000, 84, { sc: pop(u - 0.4), edge: 17 }); else if (end < 0) { text(g, `${rank(id)} ${T.name}!`, 960, 994, 140, { sc: pop(shine, 0.4), edge: 28, col: GOLD }); }
  if (end > 0) { // Schluss mit Platz für zwei Videokarten
    const k = smooth(end / 0.6); veil(g, 0.90 * k); g.save(); g.globalAlpha = k; text(g, `${rank(id)} ${T.name}!`, 960, 108, 104, { edge: 20, col: GOLD }); text(g, 'WHO DID YOU PICK?', 960, 208, 62, { edge: 13 });
    for (const x of [500, 1420]) { round(g, x - 326, 292, 652, 367, 26); g.fillStyle = 'rgba(255,255,255,.10)'; g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,214,110,.75)'; g.stroke(); } text(g, 'NEXT BATTLE', 500, 700, 40, { edge: 9, col: '#ffe9a8' }); text(g, 'MORE SIMULATIONS', 1420, 700, 40, { edge: 9, col: '#ffe9a8' });
    order.forEach((o, i) => { const x = 330 + i * 420, b = pop(end - 0.5 - i * 0.15); if (b <= 0) return; g.save(); g.translate(x, 868); g.scale(b, b); badge(g, o, 0, -6, 92, i ? 'calm' : 'happy', u, { ring: i ? '#fff' : GOLD }); if (!i) crown(g, 0, -118, 0.8); text(g, `${TEAMS[o].name}`, 0, 116, 40, { edge: 9 }); crown(g, -24, 162, 0.32); text(g, String(pts[o]), 24, 163, 40, { edge: 8, col: GOLD }); g.restore(); }); g.restore();
  }
}
Object.assign(E, { overlay: { text, crown, king, badge, plates, castleTags, banner, duel, warCard, wonBanner, table, intro, crownPart, confetti, veil, moodOf, pop } });
})();
