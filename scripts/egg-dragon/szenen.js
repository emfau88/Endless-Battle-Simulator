/* Egg Into a Dragon · Bildaufbau der Vorschau: ganze Maschine, Nahaufnahme, wacher Drache, Vorschaubild für YouTube. */
(function (global) {
  'use strict';
  const ED = global.ED, B = ED.bild, { A, INK, cnv } = B, { TAU, DR, DRUM } = ED, cache = {};
  const once = (key, f) => cache[key] || (cache[key] = f());
  const isHome = (f, i) => f.x[i] > 1150 && f.y[i] > ED.top + 14;
  /** Ganze Maschine in Auflösung k. o: hud, crew, wake (Drache wach, schon aus dem Glas). */
  function machine(k, f, C, t, o = {}) {
    const c = cnv(1920 * k, 1080 * k), g = c.getContext('2d'); g.scale(k, k); const full = (img, gg = g) => gg.drawImage(img, 0, 0, 1920, 1080), no = !!o.wake;
    full(once('bg' + k, () => { const b = cnv(1920 * k, 1080 * k), h = b.getContext('2d'); h.scale(k, k); B.backdrop(h, k); B.stands(h); return b; }));
    const s0 = once(`s0${k}${no}`, () => B.shell(k, 0, no)), s1 = once('s1' + k, () => B.shell(k, 1)), S = once('sp' + k, () => B.sprites(f.r, k));
    const layer = (n) => { const b = cnv(1920 * k, 1080 * k), h = b.getContext('2d'); h.scale(k, k); B.balls(h, S, f, C.col, (i) => f.l[i] === n && !(no && isHome(f, i))); if (!n && !no) { h.globalCompositeOperation = 'source-atop'; h.globalAlpha = 0.85; h.drawImage(once('i1' + k, () => B.inkSheet(k, INK)), 0, 0, 1920, 1080); } return b; };
    g.globalAlpha = 0.86; full(s0.back); g.globalAlpha = 1;
    if (!no) { g.globalAlpha = 0.36; full(once('i0' + k, () => B.inkSheet(k, '#cfc6ff'))); g.globalAlpha = 1; } B.pegs(g);
    const m0 = layer(0); full(m0); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3; g.filter = `blur(${7 * k}px)`; full(m0); g.restore();
    B.drum(g, t); full(s0.rim); B.shine(g); g.globalAlpha = 0.8; full(s1.back); g.globalAlpha = 1; full(layer(1)); full(s1.rim); B.clamps(g);
    if (o.crew !== false) { A.chonk(g, 1192, 976, 46, t, { quiet: o.quiet }); A.pip(g, 638, 984, 36, t, { board: true, look: o.look || [-0.4, -0.7], mouth: o.mouth || 'smile', mood: o.mood || '' }); }
    let n = 0; for (let i = 0; i < f.n; i++) if (isHome(f, i)) n++; if (o.hud !== false) B.hud(g, n / f.n, n, f.n);
    return { c, g, n, S };
  }
  /** Ausschnitt: Mitte (x, y), Vergrößerung z, als Bild w × h. */
  function crop(img, k, x, y, z, w = 1920, h = 1080) { const c = cnv(w, h), g = c.getContext('2d'), sw = w / z * k, sh = h / z * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, Math.max(0, Math.min(img.width - sw, x * k - sw / 2)), Math.max(0, Math.min(img.height - sh, y * k - sh / 2)), sw, sh, 0, 0, w, h); return { c, g }; }
  /** Der Drache ist wach und aus dem Glas heraus; Kamera nah. */
  function alive(f, C, t, o = {}) {
    const k = 2, m = machine(k, f, C, t, { wake: true, hud: false, crew: false }), z = o.z || 1.25, X = o.x || 1290, Y = o.y || 608, { c, g } = crop(m.c, k, X, Y, z), x0 = Math.max(0, Math.min(1920 - 1920 / z, X - 960 / z)), y0 = Math.max(0, Math.min(1080 - 1080 / z, Y - 540 / z));
    g.save(); g.scale(z, z); g.translate(-x0, -y0); const S = B.sprites(f.r, z);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = B.rad(g, DR.x, 560, 30, 470, 'rgba(255,220,150,0.6)', 'rgba(255,140,160,0.2)', 'rgba(255,120,160,0)'); g.fillRect(900, 60, 1020, 1000); g.restore();
    B.awake(g, S, f, C, { flap: o.flap ?? 0.22, tilt: o.tilt ?? -0.09, headSc: 1.07 }); B.sparks(g, DR.x, 560, 400, 26, 71);
    if (o.crew !== false) { A.chonk(g, 1016, 962, 58, t, { mood: 'awake', look: [0.9, -0.6], mouth: 'o' }); A.pip(g, 872, 974, 46, t, { look: [0.9, -0.5], mood: 'win', mouth: 'open', wag: 1 }); }
    g.restore(); return { c, g };
  }
  /** Vorschaubild für YouTube: Ei links, Pfeil aus Murmeln, wacher Drache rechts. */
  function title(first, last, C, o = {}) {
    const c = cnv(1920, 1080), g = c.getContext('2d'); B.backdrop(g, 1); g.fillStyle = 'rgba(16,8,40,0.28)'; g.fillRect(0, 0, 1920, 1080);
    // Ei
    g.save(); g.translate(400, 500); g.rotate(-0.06); g.scale(1.34, 1.34); g.translate(-ED.EGG.x, -ED.EGG.y); g.fillStyle = B.rad(g, 285, 372, 150, 420, 'rgba(255,210,150,0.75)', 'rgba(255,140,170,0)'); g.fillRect(-200, -100, 960, 960);
    for (const [w, col] of [[34, INK], [22, '#e9e2ff'], [8, '#5a55a0']]) { g.beginPath(); ED.eggPath(g); g.lineWidth = w; g.strokeStyle = col; g.stroke(); } g.beginPath(); ED.eggPath(g); g.fillStyle = '#1b1040'; g.fill(); B.balls(g, B.sprites(first.r, 1.34), first, C.col, (i) => first.x[i] < 540 && first.y[i] < 692);
    const cr = [[285, 48], [262, 122], [312, 166], [270, 226], [330, 282], [298, 330]]; for (const [w, col] of [[26, 'rgba(255,190,80,0.45)'], [15, '#ffe27a'], [6, '#fffbe6']]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); cr.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.moveTo(312, 166); g.lineTo(372, 196); g.lineTo(396, 176); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 24; g.beginPath(); g.ellipse(285, 392, 190, 270, 0, 1.08 * Math.PI, 1.34 * Math.PI); g.stroke(); g.restore();
    // Pfeil aus Murmeln
    const pal = ['#ffcf4a', '#ff8ad0', '#5cf0a0', '#ff7a3c', '#b45cf5', '#fff0b4'], P = []; for (let r = -7; r <= 7; r++) for (let i = 0; i < 14; i++) { const x = 748 + i * 25 + (r & 1) * 12.5, y = 490 + r * 21.7, d = Math.abs(r); if (i < 7 ? d <= 2 : x < 1014 - d * 14.5 && x > 893) P.push([x, y, i * 5 + r * 3 + 60]); }
    P.forEach(([x, y, i]) => { const col = pal[(i % 6 + 6) % 6]; g.fillStyle = INK; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill(); g.fillStyle = B.rad(g, x - 4, y - 5, 1, 14, A.mix(col, '#ffffff', 0.5), col); g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, y - 5, 2.6, 0, TAU); g.fill(); });
    // Drache
    g.save(); g.translate(1452, 508); g.scale(1.24, 1.24); g.translate(-DR.x, -590); g.fillStyle = B.rad(g, DR.x, 560, 60, 460, 'rgba(255,220,150,0.8)', 'rgba(255,140,160,0)'); g.fillRect(1000, 60, 1020, 1000); B.awake(g, B.sprites(last.r, 1.27), last, C, { flap: 0.16, tilt: -0.07, headSc: 1.1 }); g.restore();
    if (o.text) A.text(g, o.text, 960, 968, 170, { col: '#ffe27a', max: 1780, lw: 40 }); return c;
  }
  Object.assign(ED, { szene: { machine, crop, alive, title, isHome } });
})(window);
