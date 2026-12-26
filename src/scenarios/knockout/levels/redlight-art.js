/* Marble Knockout · RED LIGHT, GREEN LIGHT, Zeichnung (levels/redlight.js, 27.12.2026).
 *
 * Wohnzimmer bei Nacht von oben: In der Mitte schläft eine rote Katze auf ihrem Kissen, rundherum liegt der Teppich mit
 * der Bahn. Die Ränder der Bahn sind die Ampel (grün, gelb, rot). Bei ROT reißt die Katze die Augen auf, ihr Blick
 * wandert als Lichtkegel über die Bahn; Erwischte bekommen einen Pfotenhieb und landen im Futternapf. Die Siegerin legt
 * sich der Katze auf den Kopf, ganz am Ende gehen die Augen wieder auf (passt an den Anfang).
 * Liest nur Zustand, Meldungen und Zeit (Seek-Regel); Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, DEG = Math.PI / 180, OUT = '#2a1620';
  const FUR = '#f58a2c', FUR2 = '#ffb35c', DARK = '#c4520f', CREAM = '#fff0d8';
  const BOWL = { x: 490, y: 1424 };
  let A = null, still = null;                                              // still: festes Bild (Zimmer), hängt nur am Maßstab
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const back1 = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);
  const X = () => EBS.KnockoutRedlight;
  const elOf = (sim) => sim.stage.elements.find((e) => e.type === 'redlight');

  function shape(g, fill, w, draw, line = OUT) { g.beginPath(); draw(g); if (w) { g.lineWidth = w; g.strokeStyle = line; g.lineJoin = 'round'; g.stroke(); } g.fillStyle = fill; g.fill(); }
  function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.45, `rgba(${col},${a * 0.4})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function blob(q, x, y, R, amp, seed, n = 14) { for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R * (1 + amp * (H(seed, i % n) - 0.5)), a2 = (i - 0.5) / n * TAU, r2 = R * (1 + amp * 0.6 * (H(seed + 1, i % n) - 0.3)); if (!i) q.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else q.quadraticCurveTo(x + Math.cos(a2) * r2 * 1.04, y + Math.sin(a2) * r2 * 1.04, x + Math.cos(a) * r, y + Math.sin(a) * r); } q.closePath(); }
  const ring = (g, r, w, col) => { const { cx, cy } = X().RING; g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); };

  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.livingroom = { S: { vignette: 'rgba(10,4,30,0.34)', marbleShadow: 'rgba(20,8,30,0.42)' }, depth: [[0, '#4b3f6c'], [1, '#352b52']], gold: 0, outline: OUT, eyes: true, far() {}, mid() {} };
    A.LOOKS.livingroomHoch = A.LOOKS.livingroom;
  }

  // ------------------------------------------------------------------ Zustand der Katze
  /** Wach 0…1 (0,4 = blinzelt mit einem Auge), rot 0…1, Farbe der Ampel. */
  function state(sim) {
    const el = elOf(sim), t = sim.t, a = t - el.pt, peek = el.ph === 4 && t - el.win > X().C.peek;
    if (el.ph === 3) return { el, aw: el.rn === 0 ? 1 : lerp(0.4, 1, back1(a / 0.14)), red: el.rn === 0 ? 1 : smooth(a / 0.1), light: 'red' };
    if (el.ph === 2) return { el, aw: 0.4 * smooth(a / 0.16), red: 0, light: 'amber' };
    if (peek) { const b = t - el.win - X().C.peek; return { el, aw: back1(b / 0.14), red: smooth(b / 0.1), light: 'red', peek: true }; }
    if (el.ph === 4) return { el, aw: 0, red: 0, light: 'green' };
    return { el, aw: 1 - smooth(a / 0.3), red: 1 - smooth(a / 0.2), light: 'green' };
  }
  const angOf = (x, y) => Math.atan2(y - X().RING.cy, x - X().RING.cx);
  /** Wohin die Katze schaut (Bogenmaß): wandert einmal herum, springt dann zu jeder Erwischten. */
  function gaze(sim) {
    const el = elOf(sim), t = sim.t, C = X().C; if (el.ph !== 3) return -Math.PI / 2;
    if (el.rn === 0) return -Math.PI / 2 - 0.35 - 0.5 * smooth(t / 0.7);
    const sweep = (s) => -Math.PI / 2 + (H(el.rn, 3) + (H(el.rn, 4) > 0.5 ? 1 : -1) * 0.92 * s / C.red) * TAU, list = [];
    sim.runners.forEach((u, i) => { if (el['ct' + i] >= el.pt) list.push({ ct: el['ct' + i], ht: el['ht' + i], a: angOf(u.pm.x, u.pm.y) }); });
    list.sort((p, q) => p.ht - q.ht);
    let a = sweep(Math.min(t, list.length ? list[0].ct : t) - el.pt);
    list.forEach((q, i) => { const t0 = i ? Math.max(q.ct, list[i - 1].ht + 0.06) : q.ct, k = smooth((t - t0) / 0.13); if (k <= 0) return; let d = (q.a - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; a += d * k; });
    return a;
  }

  // ------------------------------------------------------------------ festes Bild: Zimmer, Teppich, Bahn, Kissen
  function room(g) {
    const { RING, MILK, YARN, at } = X(), { cx, cy, r0, r1 } = RING;
    // Dielen
    for (let r = 0; r < 17; r++) { const y = r * 116 - 20; g.fillStyle = ['#574a7a', '#50436f', '#5d5082'][r % 3]; g.fillRect(0, y, 1080, 116); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, y + 4, 1080, 5); g.fillStyle = 'rgba(20,10,40,0.45)'; g.fillRect(0, y + 112, 1080, 5); const x = 200 + 640 * H(r, 1); g.fillRect(x, y, 5, 112); g.strokeStyle = 'rgba(25,12,50,0.18)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const yy = y + 26 + i * 30, xx = 1080 * H(r, i + 5); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 130, yy + 12 * (H(i, r) - 0.5), xx + 270, yy); g.stroke(); } }
    // Mondlicht durch das Fenster
    g.save(); g.transform(1, 0.12, -0.42, 1, 420, -40); g.fillStyle = 'rgba(165,200,255,0.17)'; for (const [x, y] of [[260, 40], [470, 40], [260, 330], [470, 330]]) g.fillRect(x, y, 190, 270); g.restore();
    // Pflanze oben rechts, Sessel oben links
    g.save(); g.shadowColor = 'rgba(10,4,30,0.5)'; g.shadowBlur = 26; g.shadowOffsetY = 14; shape(g, '#3f7f86', 9, (q) => q.roundRect(-90, -120, 330, 270, 60)); g.restore(); shape(g, '#58a3a6', 7, (q) => q.roundRect(-60, -100, 240, 190, 46));
    for (let i = 0; i < 9; i++) { const a = 1.5 + i * 0.3; g.save(); g.translate(1040, 60); g.rotate(a); shape(g, i % 2 ? '#3fae6a' : '#2f8f58', 6, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(90, -44, 176, 0); q.quadraticCurveTo(90, 44, 0, 0); q.closePath(); }); g.restore(); }
    // Zeitung und Pantoffeln unten
    g.save(); g.translate(190, 1690); g.rotate(-0.2); g.shadowColor = 'rgba(10,4,30,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 12; shape(g, '#efe9dc', 6, (q) => q.roundRect(-190, -140, 400, 300, 8)); g.shadowColor = 'transparent'; g.font = `900 40px ${A.S.font}`; g.textAlign = 'center'; g.fillStyle = OUT; g.fillText('THE DAILY MEOW', 10, -86, 366); g.fillStyle = 'rgba(42,22,32,0.4)'; g.fillRect(-168, -68, 356, 5); for (let i = 0; i < 6; i++) { g.fillRect(-168, -44 + i * 30, 160, 9); if (i > 3) g.fillRect(24, -44 + i * 30, 160, 9); } g.fillStyle = 'rgba(42,22,32,0.25)'; g.fillRect(24, -46, 160, 104); g.restore();
    for (const s of [0, 1]) { g.save(); g.translate(760 + s * 150, 1690 - s * 34); g.rotate(0.24 + 0.16 * s); g.shadowColor = 'rgba(10,4,30,0.45)'; g.shadowBlur = 20; g.shadowOffsetY = 12; shape(g, '#e2557e', 8, (q) => q.ellipse(0, 0, 62, 132, 0, 0, TAU)); g.shadowColor = 'transparent'; shape(g, '#7a2546', 0, (q) => q.ellipse(0, 52, 40, 62, 0, 0, TAU)); shape(g, '#ff8fb0', 7, (q) => { q.ellipse(0, -44, 62, 84, 0, Math.PI * 0.98, Math.PI * 2.02); q.closePath(); }); shape(g, '#ffffff', 5, (q) => q.arc(0, -62, 22, 0, TAU)); g.restore(); }
    // Teppich mit Fransen
    g.save(); g.shadowColor = 'rgba(10,4,30,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.strokeStyle = '#e9d6b0'; g.lineCap = 'round'; g.lineWidth = 9; for (let i = 0; i < 84; i++) { const a = i / 84 * TAU + 0.03 * (H(i, 1) - 0.5); g.beginPath(); g.moveTo(cx + (r1 + 24) * Math.cos(a), cy + (r1 + 24) * Math.sin(a)); g.lineTo(cx + (r1 + 54 + 8 * H(i, 2)) * Math.cos(a + 0.012), cy + (r1 + 54 + 8 * H(i, 2)) * Math.sin(a + 0.012)); g.stroke(); } shape(g, '#2d2452', 9, (q) => q.arc(cx, cy, r1 + 34, 0, TAU)); g.restore();
    // Bahn: helle Wolle mit Streifen, damit man das Tempo sieht
    g.fillStyle = '#f3e6cd'; g.beginPath(); g.arc(cx, cy, r1, 0, TAU); g.fill();
    for (let i = 0; i < 24; i++) { if (i % 2) continue; const a = i / 24 * TAU; g.fillStyle = '#e9d7b4'; g.beginPath(); g.arc(cx, cy, r1, a, a + TAU / 24); g.arc(cx, cy, r0, a + TAU / 24, a, true); g.closePath(); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round'; for (const d of [52, 158, 232, 318]) { const [x, y] = at(d, (r0 + r1) / 2); g.save(); g.translate(x, y); g.rotate(d * DEG); g.strokeStyle = 'rgba(120,84,60,0.32)'; g.lineWidth = 17; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 34 - 14, -28); g.lineTo(s * 34 + 14, 0); g.lineTo(s * 34 - 14, 28); g.stroke(); } g.restore(); }
    // Ziellinie oben
    const n = 8, q = (r1 - r0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#241a2c'; g.fillRect(cx - q + j * q, cy - r1 + i * q, q + 0.5, q + 0.5); }
    // Milch
    shape(g, 'rgba(120,90,70,0.28)', 0, (z) => blob(z, MILK.x + 4, MILK.y + 8, MILK.q + 8, 0.5, 21)); shape(g, '#cfe0f2', 0, (z) => blob(z, MILK.x, MILK.y, MILK.q + 7, 0.5, 21)); shape(g, '#ffffff', 0, (z) => blob(z, MILK.x - 1, MILK.y - 3, MILK.q + 1, 0.5, 21)); for (const [dx, dy, r] of [[-58, 74, 13], [40, 78, 9], [-84, -30, 9]]) shape(g, '#ffffff', 0, (z) => z.arc(MILK.x + dx, MILK.y + dy, r, 0, TAU)); g.strokeStyle = 'rgba(150,185,220,0.7)'; g.lineWidth = 6; g.beginPath(); g.arc(MILK.x - 6, MILK.y - 4, 38, 3.5, 4.6); g.stroke();
    // Wollknäuel mit losem Faden
    g.strokeStyle = '#d63a78'; g.lineWidth = 7; g.beginPath(); g.moveTo(YARN.x - 20, YARN.y + 24); g.bezierCurveTo(YARN.x - 60, YARN.y + 80, YARN.x - 120, YARN.y + 30, YARN.x - 150, YARN.y + 96); g.stroke();
    shape(g, 'rgba(60,30,40,0.35)', 0, (z) => z.ellipse(YARN.x + 6, YARN.y + 14, YARN.q + 6, YARN.q, 0, 0, TAU)); const yg = g.createRadialGradient(YARN.x - 12, YARN.y - 14, 4, YARN.x, YARN.y, YARN.q + 6); yg.addColorStop(0, '#ff9cc4'); yg.addColorStop(1, '#e0407f'); shape(g, yg, 7, (z) => z.arc(YARN.x, YARN.y, YARN.q + 1, 0, TAU)); g.save(); g.beginPath(); g.arc(YARN.x, YARN.y, YARN.q - 1, 0, TAU); g.clip(); g.strokeStyle = 'rgba(150,20,80,0.55)'; g.lineWidth = 4; for (let i = -2; i < 3; i++) { g.beginPath(); g.ellipse(YARN.x + i * 7, YARN.y + i * 7, 40, 16, 0.8, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(YARN.x - i * 9, YARN.y + i * 5, 14, 40, 0.5, 0, TAU); g.stroke(); } g.restore();
    // Kissen
    g.save(); g.shadowColor = 'rgba(20,8,30,0.5)'; g.shadowBlur = 22; g.shadowOffsetY = 8; const c = g.createRadialGradient(cx - 60, cy - 80, 30, cx, cy, r0); c.addColorStop(0, '#37b0a8'); c.addColorStop(0.75, '#1f8587'); c.addColorStop(1, '#14595f'); shape(g, c, 0, (z) => z.arc(cx, cy, r0 - 12, 0, TAU)); g.restore();
    g.setLineDash([16, 13]); ring(g, r0 - 30, 5, 'rgba(210,255,245,0.5)'); g.setLineDash([]);
  }
  /** Festes Bild einmal je Maßstab; bei Stummel-Kontexten (Tests) wird direkt gezeichnet. */
  function stillImage(g) {
    const m = g.getTransform ? g.getTransform() : null, k = m && typeof m.a === 'number' ? m.a : 0;
    if (!(k > 0)) { room(g); return; }
    if (!still || still.k !== k) { const c = document.createElement('canvas'); c.width = Math.ceil(1080 * k); c.height = Math.ceil(1920 * k); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, 0, 0); room(q); still = { k, c }; }
    g.drawImage(still.c, 0, 0, still.c.width / k, still.c.height / k);
  }

  // ------------------------------------------------------------------ Katze
  const RGB = { green: '52,226,112', amber: '255,190,46', red: '255,44,58' };
  function body(g, S, t) {
    const { cx, cy } = X().RING, sleep = 1 - clamp(S.aw, 0, 1), br = 1 + 0.014 * Math.sin(t * 2.3) * sleep;
    g.save(); g.translate(cx, cy + 6); shape(g, 'rgba(8,40,44,0.45)', 0, (q) => q.ellipse(4, 16, 206, 192, 0, 0, TAU)); g.scale(br, br);
    const c = g.createRadialGradient(-50, -90, 20, 0, 0, 215); c.addColorStop(0, FUR2); c.addColorStop(0.6, FUR); c.addColorStop(1, '#dd6a17');
    shape(g, c, 10, (q) => q.ellipse(0, 0, 200, 186, 0, 0, TAU));
    // Streifen auf dem Rücken
    g.save(); g.beginPath(); g.ellipse(0, 0, 195, 181, 0, 0, TAU); g.clip(); g.fillStyle = DARK;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 1.08 + i * 0.27, w = 0.062, x = (r, d) => [r * Math.cos(a + d), 0.93 * r * Math.sin(a + d)], [ax, ay] = x(206, -w), [bx, by] = x(206, w), [px, py] = x(118 + 22 * (i % 2), 0.05); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(...x(160, -w * 0.6), px, py); g.quadraticCurveTo(...x(160, w * 0.9), bx, by); g.closePath(); g.fill(); }
    g.restore();
    // Schwanz: um den Bauch gelegt, die Spitze zuckt
    const wag = S.aw > 0.3 ? 0.09 * Math.sin(t * 15) : 0.05 * Math.sin(t * 1.9), a0 = 0.18, a1 = 2.72 + wag, arc = (r) => { g.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26, a = lerp(a0, a1, k), q = r + 10 * Math.sin(k * 5) + wag * 120 * k * k; g[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), 0.94 * q * Math.sin(a)); } };
    g.lineCap = 'round'; g.lineJoin = 'round'; arc(162); g.lineWidth = 74; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 56; g.strokeStyle = FUR; g.stroke();
    for (let i = 0; i < 6; i++) { const a = lerp(a0, a1, 0.14 + i * 0.13), r = 162 + 10 * Math.sin((0.14 + i * 0.13) * 5) + wag * 120 * (0.14 + i * 0.13) ** 2; g.strokeStyle = DARK; g.lineWidth = 17; g.lineCap = 'butt'; g.beginPath(); g.moveTo((r - 28) * Math.cos(a), 0.94 * (r - 28) * Math.sin(a)); g.lineTo((r + 28) * Math.cos(a), 0.94 * (r + 28) * Math.sin(a)); g.stroke(); }
    { const r = 162 + 10 * Math.sin(5) + wag * 120; g.fillStyle = CREAM; g.beginPath(); g.arc(r * Math.cos(a1), 0.94 * r * Math.sin(a1), 28, 0, TAU); g.fill(); }
    g.restore();
  }
  function head(g, S, t, look, hiss, wink) {
    const { cx, cy } = X().RING, k = clamp(S.aw, 0, 1.2), big = lerp(1.08, 1.4, k), x = cx + lerp(10, 0, k) + 5 * look[0] * k, y = cy + lerp(34, 6, k) + 5 * look[1] * k + (1 - Math.min(1, k)) * 3 * Math.sin(t * 2.3);
    g.save(); g.translate(x, y);
    // Pfoten unter dem Kinn
    for (const s of [-1, 1]) { shape(g, FUR2, 8, (q) => q.ellipse(s * 62, 112, 44, 32, s * -0.12, 0, TAU)); g.strokeStyle = OUT; g.lineWidth = 5; g.lineCap = 'round'; for (const d of [-13, 11]) { g.beginPath(); g.moveTo(s * 62 + d, 122); g.lineTo(s * 62 + d, 138); g.stroke(); } }
    g.rotate(lerp(0.09, 0, k) + 0.05 * look[0] * k); g.scale(big, big);
    shape(g, 'rgba(90,30,0,0.35)', 0, (q) => q.ellipse(2, 18, 124, 92, 0, 0, TAU));
    // Ohren (stellen sich auf)
    const up = clamp(k * 1.6, 0, 1), tw = S.light === 'amber' ? 0.08 * Math.sin(t * 40) : 0;
    for (const s of [-1, 1]) { g.save(); g.translate(s * 74, -50); g.rotate(s * (lerp(0.36, 0.05, up) + tw)); shape(g, FUR, 9, (q) => { q.moveTo(-40, 14); q.quadraticCurveTo(s * 2 - 20, -52, s * 12, -86); q.quadraticCurveTo(s * 2 + 32, -46, 42, 16); q.closePath(); }); shape(g, '#ff9fae', 0, (q) => { q.moveTo(-20, 4); q.quadraticCurveTo(s * 2 - 10, -34, s * 9, -58); q.quadraticCurveTo(s * 2 + 16, -30, 24, 4); q.closePath(); }); g.restore(); }
    // Kopf
    const c = g.createRadialGradient(-30, -44, 10, 0, 0, 130); c.addColorStop(0, '#ffbe6e'); c.addColorStop(0.65, '#f9963a'); c.addColorStop(1, '#e8771f');
    const face = (q) => { q.moveTo(0, -84); q.bezierCurveTo(66, -90, 118, -52, 122, 6); q.bezierCurveTo(126, 60, 70, 90, 0, 90); q.bezierCurveTo(-70, 90, -126, 60, -122, 6); q.bezierCurveTo(-118, -52, -66, -90, 0, -84); q.closePath(); };
    shape(g, c, 10, face); g.save(); g.beginPath(); face(g); g.clip(); g.fillStyle = DARK;
    for (const [dx, h, w] of [[0, 46, 13], [-31, 36, 11], [31, 36, 11]]) { g.beginPath(); g.moveTo(dx - w, -96); g.lineTo(dx + w, -96); g.lineTo(dx * 0.82, -86 + h); g.closePath(); g.fill(); }
    for (const s of [-1, 1]) for (const [dy, l] of [[6, 34], [32, 28]]) { g.beginPath(); g.moveTo(s * 130, dy - 9); g.lineTo(s * 130, dy + 9); g.lineTo(s * (122 - l), dy + 2); g.closePath(); g.fill(); }
    g.restore();
    // Schnauze
    const mo = hiss * 26; if (hiss > 0.02) { shape(g, '#6d1226', 7, (q) => q.ellipse(0, 58 + mo * 0.35, 30, 8 + mo, 0, 0, TAU)); shape(g, '#ff7a92', 0, (q) => q.ellipse(0, 66 + mo * 0.8, 17, 4 + mo * 0.4, 0, 0, TAU)); for (const s of [-1, 1]) shape(g, '#ffffff', 3, (q) => { q.moveTo(s * 20, 48); q.lineTo(s * 8, 48); q.lineTo(s * 13, 52 + mo * 0.7); q.closePath(); }); }
    for (const s of [-1, 1]) shape(g, CREAM, 0, (q) => q.ellipse(s * 23, 42, 31, 23, 0, 0, TAU)); if (hiss <= 0.02) shape(g, CREAM, 0, (q) => q.ellipse(0, 62, 24, 17, 0, 0, TAU));
    shape(g, '#ff7f93', 5, (q) => { q.moveTo(-15, 18); q.quadraticCurveTo(0, 13, 15, 18); q.quadraticCurveTo(9, 34, 0, 35); q.quadraticCurveTo(-9, 34, -15, 18); q.closePath(); });
    g.strokeStyle = OUT; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 36); g.lineTo(0, 43); g.moveTo(-24, 44); g.quadraticCurveTo(-13, 57, 0, 43); g.quadraticCurveTo(13, 57, 24, 44); g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,248,235,0.92)'; for (const s of [-1, 1]) for (const [dy, e] of [[36, 20], [46, 44], [56, 68]]) { g.beginPath(); g.moveTo(s * 52, dy); g.quadraticCurveTo(s * 100, dy - 4, s * 146, e + 3 * Math.sin(t * 3 + dy)); g.stroke(); }
    // Augen
    for (const s of [-1, 1]) {
      const e = S.light === 'amber' && !S.peek ? (s === (wink ? 1 : -1) ? clamp(k * 1.5, 0, 0.6) : 0) : clamp((k - 0.4) / 0.6, 0, 1.12), ex = s * 50, ey = -10;
      if (e < 0.1) { g.strokeStyle = OUT; g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 27, ey - 1); g.quadraticCurveTo(ex, ey + 24, ex + 27, ey - 1); g.stroke(); continue; }
      const q = g.createRadialGradient(ex, ey, 6, ex, ey, 40); q.addColorStop(0, '#fbff9a'); q.addColorStop(0.6, '#e6ee3a'); q.addColorStop(1, S.red > 0.5 ? '#ff9a1f' : '#86c22a');
      if (S.red > 0.3) glow(g, ex, ey, 92, '255,240,90', 0.5 * S.red);
      const ry = 39 * e; shape(g, q, 8, (z) => z.ellipse(ex, ey, 37, ry, 0, 0, TAU)); g.save(); g.beginPath(); g.ellipse(ex, ey, 34, Math.max(1, ry - 3), 0, 0, TAU); g.clip();
      const px = S.peek ? ex - s * 17 : ex + 14 * look[0], py = S.peek ? ey - 9 : ey + 13 * look[1]; g.fillStyle = '#160a12'; g.beginPath(); g.ellipse(px, py, 12, 25, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - 6, py - 12, 6.5, 0, TAU); g.fill();
      // strenges Lid (zum Schluss keins, da schielt sie zur Murmel auf ihrer Stirn)
      if (!S.peek) { g.fillStyle = '#ee8430'; g.beginPath(); g.moveTo(ex - 50, ey - 60); g.lineTo(ex + 50, ey - 60); g.lineTo(ex + 50, ey - (s > 0 ? 34 : 15)); g.lineTo(ex - 50, ey - (s > 0 ? 15 : 34)); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 8; g.beginPath(); g.moveTo(ex + 50, ey - (s > 0 ? 34 : 15)); g.lineTo(ex - 50, ey - (s > 0 ? 15 : 34)); g.stroke(); }
      g.restore();
    }
    g.restore();
  }

  // ------------------------------------------------------------------ hinter den Murmeln
  function duck(g, el, t) {
    const D = X().DUCK, a = el.sq >= 0 ? t - el.sq : -1, q = a < 0 ? 0 : a < 0.5 ? 0.42 + 0.34 * Math.exp(-a * 7) * Math.cos(a * 30) : 0.3, s = 1.18;
    if (a >= 0 && a < 0.6) for (let i = 0; i < 3; i++) { const k = clamp(a / 0.6 - i * 0.12, 0, 1); g.lineWidth = 9 * (1 - k); g.strokeStyle = `rgba(255,214,60,${0.9 * (1 - k)})`; g.beginPath(); g.arc(D.x, D.y, 40 + 150 * k, 0, TAU); g.stroke(); }
    g.save(); g.translate(D.x, D.y + 4); shape(g, 'rgba(60,30,40,0.3)', 0, (z) => z.ellipse(3, 24, 42, 13, 0, 0, TAU)); g.translate(0, 26); g.scale(s * (1 + 0.45 * q), s * (1 - 0.6 * q)); g.translate(0, -26);
    shape(g, '#ffd23a', 7, (z) => { z.moveTo(-36, 0); z.quadraticCurveTo(-34, 27, 0, 27); z.quadraticCurveTo(34, 27, 33, 6); z.quadraticCurveTo(30, -8, 6, -4); z.quadraticCurveTo(-14, 2, -36, -9); z.closePath(); }); shape(g, '#ffd23a', 7, (z) => z.arc(14, -16, 19, 0, TAU)); shape(g, '#ff8a2a', 5, (z) => { z.moveTo(29, -20); z.quadraticCurveTo(48, -20, 47, -13); z.quadraticCurveTo(40, -7, 29, -9); z.closePath(); }); g.fillStyle = OUT; g.beginPath(); g.arc(18, -20, 4, 0, TAU); g.fill(); g.strokeStyle = '#e0a51c'; g.lineWidth = 5; g.beginPath(); g.arc(-6, 8, 13, 0.2, 2.6); g.stroke(); g.restore();
  }
  function bowl(g, front) {
    const { x, y } = BOWL;
    if (!front) { shape(g, 'rgba(10,4,30,0.45)', 0, (q) => q.ellipse(x, y + 66, 206, 26, 0, 0, TAU)); shape(g, '#1d3f94', 9, (q) => q.ellipse(x, y, 184, 30, 0, 0, TAU)); return; }
    const c = g.createLinearGradient(x - 190, 0, x + 190, 0); c.addColorStop(0, '#5fa0ff'); c.addColorStop(0.45, '#2f6be0'); c.addColorStop(1, '#1f49a8');
    shape(g, c, 9, (q) => { q.moveTo(x - 184, y); q.bezierCurveTo(x - 120, y + 40, x + 120, y + 40, x + 184, y); q.lineTo(x + 206, y + 66); q.quadraticCurveTo(x, y + 88, x - 206, y + 66); q.closePath(); });
    A.text(g, 'CAT FOOD', x, y + 66, 44, { align: 'center', weight: 900, spacing: 3, color: '#ffffff' });
  }
  function back(g, sim) {
    const S = state(sim), el = S.el, t = sim.t, { cx, cy, r0, r1 } = X().RING, col = RGB[S.light]; g.save(); stillImage(g);
    // Zimmer wird bei ROT dunkelrot
    if (S.red > 0) { g.fillStyle = `rgba(74,0,26,${(0.5 * S.red).toFixed(3)})`; g.fillRect(0, 0, 1080, 1920); }
    // Ampel: Tönung der Bahn und leuchtende Ränder
    const blink = S.light === 'amber' ? 0.65 + 0.35 * Math.sin(t * 38) : 1; g.fillStyle = `rgba(${col},${(S.light === 'red' ? 0.26 : S.light === 'green' ? 0.12 : 0.2) * blink})`; g.beginPath(); g.arc(cx, cy, r1, 0, TAU); g.arc(cx, cy, r0, 0, TAU, true); g.fill();
    for (const r of [r0 - 4, r1 + 13]) { ring(g, r, 60, `rgba(${col},${0.13 * blink})`); ring(g, r, 38, `rgba(${col},${0.22 * blink})`); ring(g, r, 23, OUT); ring(g, r, 15, `rgba(${col},${0.55 + 0.45 * blink})`); ring(g, r - 2, 4, `rgba(255,255,255,${0.6 * blink})`); }
    // Blick der Katze als Lichtkegel
    const ga = gaze(sim), look = S.peek ? [0, -1] : [Math.cos(ga), Math.sin(ga)];
    if (el.ph === 3) { const w = 0.27, k = S.red, q = g.createRadialGradient(cx, cy, 60, cx, cy, r1); q.addColorStop(0, `rgba(255,246,140,${0.75 * k})`); q.addColorStop(1, `rgba(255,240,120,${0.42 * k})`); g.fillStyle = q; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r1 + 4, ga - w, ga + w); g.closePath(); g.fill(); }
    duck(g, el, t);
    body(g, S, t);
    let hiss = 0; for (let i = 0; i < X().N; i++) { const h = el['ht' + i]; if (h >= 0) hiss = Math.max(hiss, fade(t - h + 0.24, 0.1, 0.24, 0.16)); }
    head(g, S, t, S.aw > 0.35 ? look : [0, 0.3], el.ph === 3 ? hiss : 0, el.rn % 2);
    bowl(g, false);
    g.restore();
  }

  // ------------------------------------------------------------------ vor den Murmeln
  function paw(g, el, x, y, a) {
    const { cx, cy } = X().RING, dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy), th = Math.atan2(dy, dx), ext = a < 0.1 ? smooth((a + 0.19) / 0.17) : 1 - smooth((a - 0.1) / 0.22); if (ext <= 0.01) return;
    const an = th + (a < 0 ? -0.5 * (1 - smooth((a + 0.19) / 0.19)) : 0.4 * smooth(a / 0.13)), L = lerp(150, l + 6, ext), P = (r, off) => [cx + r * Math.cos(an) - off * Math.sin(an), cy + r * Math.sin(an) + off * Math.cos(an)], [px, py] = P(L, 0), [bx, by] = P(158, -30), [mx, my] = P((158 + L) / 2, -34);
    g.save(); g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(mx, my, px, py); g.lineWidth = 84; g.strokeStyle = OUT; g.stroke(); { const [cx2, cy2] = P(146, -26); g.beginPath(); g.moveTo(cx2, cy2); g.lineTo(bx, by); g.quadraticCurveTo(mx, my, px, py); } g.lineWidth = 66; g.strokeStyle = FUR; g.stroke();
    for (let i = 0; i < 3; i++) { const r = lerp(190, L - 40, i / 2.4); if (r > L - 46 || r < 180) continue; const [ax, ay] = P(r, -52), [qx, qy] = P(r, 2); g.lineWidth = 15; g.strokeStyle = DARK; g.beginPath(); g.moveTo(ax, ay); g.lineTo(qx, qy); g.stroke(); }
    g.translate(px, py); g.rotate(an);
    for (const d of [-0.62, 0, 0.62]) { g.save(); g.rotate(d); shape(g, '#ffffff', 4, (q) => { q.moveTo(54, -7); q.lineTo(80, 0); q.lineTo(54, 7); q.closePath(); }); g.restore(); }
    shape(g, FUR2, 9, (q) => { q.moveTo(-34, -42); q.bezierCurveTo(10, -66, 40, -56, 46, -38); q.bezierCurveTo(66, -34, 72, -10, 62, 0); q.bezierCurveTo(72, 10, 66, 34, 46, 38); q.bezierCurveTo(40, 56, 10, 66, -34, 42); q.closePath(); });
    for (const [ax, ay, r] of [[40, -27, 11], [50, 0, 12], [40, 27, 11]]) shape(g, '#ff8fa3', 0, (q) => q.arc(ax, ay, r, 0, TAU)); shape(g, '#ff8fa3', 0, (q) => q.ellipse(6, 0, 20, 24, 0, 0, TAU));
    g.restore();
  }
  function burst(g, x, y, R, n, seed) { g.beginPath(); for (let i = 0; i < 2 * n; i++) { const a = i * Math.PI / n, r = i % 2 ? R * 0.56 : R * (0.82 + 0.34 * H(seed, i)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
  const FLY = 0.78;
  /** Platz der k-ten im Napf. */
  const spot = (k) => (k < 5 ? [BOWL.x + [0, -66, 66, -128, 128][k], BOWL.y - 12 + [0, 0, 0, -3, -3][k]] : [BOWL.x + [-33, 33, -96, 96][k - 5] || BOWL.x, BOWL.y - 58]);
  /** Getroffene k: fliegt in hohem Bogen nach außen, dann in den Napf. */
  function victim(g, sim, el, k) {
    const a = sim.t - el['et' + k], M = sim.roster[el['er' + k]], { cx, cy } = X().RING, x0 = el['ex' + k], y0 = el['ey' + k], [x1, y1] = spot(k), l = Math.hypot(x0 - cx, y0 - cy) || 1, q = clamp(a / FLY, 0, 1), qx = clamp(x0 + (x0 - cx) / l * 330, -60, 1040), qy = y0 + (y0 - cy) / l * 300 - 240;
    const x = (1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * qx + q * q * x1, y = (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * qy + q * q * y1, s = q < 1 ? 1 + 0.75 * Math.sin(q * Math.PI) - 0.2 * q : 0.8 * (1 + 0.16 * Math.exp(-(a - FLY) * 9) * Math.cos((a - FLY) * 26));
    A.marble(g, x, y - (q < 1 ? 0 : 26 * Math.exp(-(a - FLY) * 8) * Math.abs(Math.sin((a - FLY) * 13))), sim.r * s, M.name, M.color, q < 1 ? a * 15 : 0, { cm: M.cm, band: M.band, mood: q < 1 ? 'hit' : 'dizzy', noShadow: true, t: sim.t, id: el['er' + k] });
  }
  function heart(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); shape(g, '#ff5f86', 6, (q) => { q.moveTo(0, 24); q.bezierCurveTo(-46, -8, -22, -38, 0, -14); q.bezierCurveTo(22, -38, 46, -8, 0, 24); q.closePath(); }); g.restore(); }
  function front(g, sim) {
    const S = state(sim), el = S.el, t = sim.t, { cx, cy } = X().RING; g.save();
    // Schnarchen
    const sl = clamp(1 - S.aw * 2.4, 0, 1); if (sl > 0 && el.ph !== 4) for (let i = 0; i < 3; i++) { const p = (t * 0.62 + i / 3) % 1; A.text(g, 'Z', cx + 96 + 58 * p + 12 * Math.sin(p * 9), cy - 58 - 120 * p, 40 + 44 * p, { align: 'center', weight: 900, spacing: 0, outline: true, color: '#ffffff', alpha: sl * Math.min(1, p * 5) * (1 - p) * 1.6 > 1 ? 1 : sl * Math.min(1, p * 5) * (1 - p) * 1.6 }); }
    // Erwischt: Ausrufezeichen
    sim.runners.forEach((u, i) => { const c = el['ct' + i]; if (c < 0 || u.out) return; const m = u.pm, a = t - c, k = back1(a / 0.14); g.lineWidth = 9; g.strokeStyle = `rgba(255,60,50,${0.95 - 0.3 * Math.sin(t * 30)})`; g.beginPath(); g.arc(m.x, m.y, sim.r * (1.3 + 0.7 * Math.max(0, 1 - a / 0.18)), 0, TAU); g.stroke(); A.text(g, '!', m.x, m.y - 44, 104 * k, { align: 'center', weight: 900, spacing: 0, outline: true, color: '#ff4a3c' }); });
    // Pfotenhiebe
    for (let i = 0; i < X().N; i++) {
      const h = el['ht' + i]; if (h < 0) continue; const a = t - h; if (a < -0.19 || a > 0.33) continue;
      const u = sim.runners[i]; let x = u.pm.x, y = u.pm.y; for (let k = 0; k < el.ne; k++) if (el['er' + k] === u.rid) { x = el['ex' + k]; y = el['ey' + k]; } paw(g, el, x, y, a);
    }
    for (let k = 0; k < el.ne; k++) {
      const a = t - el['et' + k], x = el['ex' + k], y = el['ey' + k]; if (a > 0.45) continue;
      const q = 1 - Math.pow(1 - clamp(a / 0.3, 0, 1), 3), al = clamp((0.32 - a) / 0.16, 0, 1); g.globalAlpha = al; for (const [f, c] of [[1, '#ff7a2c'], [0.74, '#ffd84a'], [0.44, '#ffffff']]) { burst(g, x, y, (50 + 92 * q) * f, 9, k * 3 + 1); if (f === 1) { g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = c; g.fill(); }
      g.globalAlpha = 1; for (let j = 0; j < 9; j++) { const an = TAU * H(j, k + 30), d = (60 + 150 * H(k, j + 4)) * (1 - Math.pow(1 - clamp(a / 0.45, 0, 1), 2)); g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(x + d * Math.cos(an), y + d * Math.sin(an), 11 * (1 - a / 0.45), 0, TAU); g.fill(); }
    }
    // Napf: erst die Gelandeten, dann der Rand, darüber die Fliegenden
    const order = Array.from({ length: el.ne }, (_, k) => k), down = (k) => t - el['et' + k] >= FLY; for (const k of order.filter((q) => down(q) && q >= 5)) victim(g, sim, el, k); for (const k of order.filter((q) => down(q) && q < 5)) victim(g, sim, el, k); bowl(g, true); for (const k of order.filter((q) => !down(q))) victim(g, sim, el, k);
    // Sieg: Herzen und Schnurren
    if (el.ph === 4) { const a = t - el.win; for (let i = 0; i < 6; i++) { const p = (a * 0.7 + i / 6) % 1; if (a < i * 0.16 + 0.3 || S.peek) continue; heart(g, cx + (H(i, 1) - 0.5) * 330 + 14 * Math.sin(p * 8), cy - 30 - 210 * p, 0.65 + 0.5 * H(i, 2), Math.min(1, p * 6) * (1 - p)); } }
    g.restore();
  }
  /** Blick und Ausdruck: bei GRÜN nach vorn, sonst zur Katze; wer im Lichtkegel steht, hat Angst. */
  function mood(sim, u) {
    const el = elOf(sim), i = sim.runners.indexOf(u), { cx, cy } = X().RING, dx = cx - u.pm.x, dy = cy - u.pm.y, l = Math.hypot(dx, dy) || 1, t = sim.t;
    if (el.ph === 1) return { look: [dy / l, -dx / l], fear: false };
    if (el.ph === 4) return { look: [dx / l, dy / l], fear: false, mood: 'sad' };
    if (el.ph === 3 && i === el.sz && t - el.pt > X().C.sneeze - 0.42 && t - el.pt < X().C.sneeze + 0.16) return { look: [0, -1], mood: 'hit' };
    let d = el.ph === 3 ? Math.abs((gaze(sim) - Math.atan2(-dy, -dx)) % TAU) : 9; if (d > Math.PI && d < TAU) d = TAU - d;
    return { look: [dx / l, dy / l], fear: d < 0.5 || el['ct' + i] >= 0 || el.ph === 2 };
  }

  // ------------------------------------------------------------------ Texte
  const WHY = { late: 'STILL MOVING', milk: 'SLIPPED ON MILK', push: 'GOT BUMPED', sneeze: 'SNEEZED!', greedy: 'TOO GREEDY' };
  const WORDS = ['SMACK!', 'BONK!', 'SWAT!', 'POW!', 'BYE!'];
  function overlay(P, g) { g.save(); try { texts(P, g); } finally { g.restore(); } }
  function texts(P, g) {
    const sim = P.sim, t = sim.t, S = state(sim), el = S.el, cx = X().RING.cx;
    const line = (s, y, size, col, k, pop = 1, x = cx) => A.text(g, s, x, y, size * pop, { align: 'center', weight: 900, spacing: 2, outline: true, color: col, alpha: k, max: 880 });
    const pop = (a, q = 0.4) => 1 + q * Math.max(0, 1 - a / 0.18);
    if (el.ph === 4) { const a = t - el.win, k = fade(a, 0.12, 99, 0.3); line(sim.roster[sim.winner].name, 236, 142, '#ffffff', k, pop(a)); line('NEVER WOKE THE CAT!', 330, 76, S.peek ? '#ff5a4c' : '#8dffb0', k); }
    else if (el.rn === 0 && el.ph === 3) { line('RED LIGHT,', 220, 132, '#ff4a4a', 1); line('GREEN LIGHT', 342, 132, '#4dff88', 1); }
    else {
      const a = t - el.pt, red = el.ph === 3, n = el.rn;
      if (red) line('RED LIGHT!', 250 + 3 * Math.sin(t * 60) * Math.max(0, 1 - a / 0.3), 146, '#ff4a4a', 1, pop(a, 0.55)); else line('GREEN LIGHT!', 250, 132, el.ph === 2 ? '#ffc23c' : '#4dff88', 1, el.ph === 1 ? pop(a) : 1);
      let sub = null; const since = (w) => { const q = sim.notes.filter((x) => x.what === w && t >= x.t).pop(); return q ? t - q.t : 99; };
      if (n === 1) sub = ['DON\'T WAKE THE CAT!', '#ffe27a', red ? 1 : fade(a, 0.1, 9, 1), 78];
      else if (red && X().ROUNDS[n - 1] && X().ROUNDS[n - 1].fake) sub = ['FAKE OUT!', '#ffb03c', fade(a, 0.08, 1.5, 0.3), 96];
      else if (red && since('squeak') < 2) sub = ['WHO STEPPED ON THE DUCK?', '#ffe14a', fade(a, 0.08, 1.5, 0.3), 62];
      else if (red && el.da >= 0 && n >= 5 && sim.notes.some((q) => q.what === 'caught' && q.why === 'greedy' && q.t >= el.pt)) sub = ['SO CLOSE!', '#ffb03c', fade(a - 0.3, 0.08, 1.5, 0.3), 96];
      else if (el.ph === 1 && el.da >= 0 && a < 3) sub = ['FINAL SPRINT!', '#ffe27a', fade(a, 0.08, 9, 0.3), 92];
      if (sub) line(sub[0], 346, sub[3], sub[1], sub[2]);
    }
    // Wörter am Ort: Quietschen, Niesen, Hieb
    for (const q of sim.notes) {
      const a = t - q.t; if (a < 0 || a > 1 || q.kind !== 'cat') continue;
      if (q.what === 'squeak') { const D = X().DUCK; line('SQUEAK!', D.y - 70 - 40 * a, 82, '#ffe14a', fade(a, 0.05, 0.6, 0.3), pop(a, 0.6), clamp(D.x, 200, 780)); }
      if (q.what === 'achoo') line('ACHOO!', clamp(q.y - 64 - 30 * a, 480, 1340), 84, '#9fe8ff', fade(a, 0.04, 0.3, 0.12), pop(a, 0.35), clamp(q.x, 262, 760));
    }
    if (el.sz >= 0 && el.ph === 3) { const u = sim.runners[el.sz], a = t - el.pt - X().C.sneeze + 0.42; if (a > 0 && a < 0.42 && !u.out) line('AH… AH…', clamp(u.pm.y - 62, 480, 1340), 58, '#ffffff', fade(a, 0.06, 0.3, 0.06), 1, clamp(u.pm.x, 215, 770)); }
    for (let k = 0; k < el.ne; k++) { const a = t - el['et' + k]; if (a > 0.5) continue; const { cy } = X().RING, dx = el['ex' + k] - cx, dy = el['ey' + k] - cy, l = Math.hypot(dx, dy) || 1; line(WORDS[(k * 2 + sim.seed) % WORDS.length], el['ey' + k] - dy / l * 96, 74, '#ffffff', fade(a, 0.03, 0.3, 0.17), pop(a, 0.7), clamp(el['ex' + k] - dx / l * 96, 180, 790)); }
    // Namenskarten mit Grund: neben dem Napf, damit sie niemanden auf der Bahn verdecken; die Gierige hinter der Ziellinie
    const w = sim.winnerT >= 0 ? Math.max(0, 1 - (t - sim.winnerT) / 0.25) : 1; let row = 0;
    for (let k = 0; k < el.ne; k++) {
      row = k && el['et' + k] - el['et' + (k - 1)] < 0.5 ? row + 1 : 0;
      const a = t - el['et' + k] - 0.16; if (a < 0 || a > 1.6) continue; const c = sim.notes.find((q) => q.what === 'caught' && q.rid === el['er' + k]), why = c ? c.why : 'late';
      P.outTag(g, sim.roster[el['er' + k]], WHY[why], why === 'greedy' ? 660 : 150, why === 'greedy' ? 590 : 1330 + 86 * row, fade(a, 0.1, 1.2, 0.3) * w);
    }
  }
  EBS.KnockoutRedlightArt = { install, back, front, overlay, mood };
})(typeof window !== 'undefined' ? window : globalThis);
