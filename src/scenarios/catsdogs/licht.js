/* CATS VS DOGS · Zeichenwerkzeug, Teil 1 (R56, C2): Licht, feste Lagen, Effekte, Figuren.
 *
 * Alles Bewegte wird einmal auf eine eigene Lage gezeichnet und dort beleuchtet: Licht von oben, kühler Schatten unten,
 * farbiges Kantenlicht von der Seite des Gegners. bake() merkt sich diese Lagen, blit() setzt sie nur noch ins Bild; das
 * macht ein Bild bezahlbar. Leuchtendes liegt getrennt daneben und kommt zusätzlich auf eine Lichtlage (emit), die am
 * Ende weich über das Bild gelegt wird. Kein Zustand hängt an der Zahl gezeichneter Bilder. Figuren: levels/tugwar-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, X = (EBS.CatsDogs = EBS.CatsDogs || {}), T = EBS.TooMany, A = T.Art, { TAU, INK, lerp, clamp, H, mix, shape, ell, rr, poly, lin, text } = A;
  const W = 1920, HH = 1080, GROUND = 1012;
  const CAT = { name: 'CATS', c: '#ff8a1f', hi: '#ffc46b', dk: '#a8361f', f0: '#b8432c', f1: '#6e1f35' };
  const DOG = { name: 'DOGS', c: '#2f86f0', hi: '#8fd0ff', dk: '#1a3f96', f0: '#2b63cc', f1: '#152f78' };
  const team = (dog) => (dog ? DOG : CAT), M = (name, color) => ({ name, color });
  const CATS = [M('RUBY', '#e23b4a'), M('EMBER', '#ff8a2a'), M('SUNNY', '#ffd23a'), M('ROSIE', '#ff6fb0')];
  const DOGS = [M('COBALT', '#3f74e8'), M('AQUA', '#35c8dc'), M('MINT', '#74dcb0'), M('TANK', '#8ba3cc')];
  /** Die zwei kleinen Helden: Kätzchen und Mops, eigene Farbe, immer mit Namensschild. */
  const BEAN = M('BEAN', '#ffd2a6'), BISCUIT = M('MINT', '#efc08a'), CHONK = M('CHONK', '#fff0dc'), PIP = M('PIP', '#ffc861');
  const crit = (g, o) => EBS.KnockoutTugwarArt.critter(g, { look: [0, 0], mood: '', mouth: 'line', brow: 0, t: 1.3, id: 0, wag: 0.4, noShadow: true, ...o });
  const at = (g, x, y, f, sx = 1, rot = 0, sy = Math.abs(sx)) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); f(g); g.restore(); };
  const line = (g, col, w, path) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path(g); g.stroke(); };
  const rad = (g, x, y, r0, r1, ...c) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => (Array.isArray(v) ? q.addColorStop(v[0], v[1]) : q.addColorStop(i / (c.length - 1), v))); return q; };
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const clip = (g, path, f) => { g.save(); g.beginPath(); path(g); g.clip(); f(g); g.restore(); };
  const add = (g, f, a = 1) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; f(g); g.restore(); };
  /** Etwas unscharf zeichnen (Tiefe): erst auf eine Lage, dann einmal weich. */
  function blurred(g, px, f, x = 0, y = 0, w = W, h = HH) { const c = layer(w, h), q = c.getContext('2d'); q.translate(-x, -y); f(q); g.save(); g.filter = `blur(${px}px)`; g.drawImage(c, x, y); g.restore(); }

  // ------------------------------------------------------------------ Lichtlage
  const E = { cv: null, g: null, bake: null, b1: null, b2: null, S: 1 }, SC = 0.25;
  /** Neues Bild. S: Pixel je Längeneinheit der Leinwand. */
  function begin(S = 1) { E.S = S; if (!E.cv) { E.cv = layer(W * SC, HH * SC); E.b1 = layer(W * SC, HH * SC); E.b2 = layer(W * SC, HH * SC); } E.g = E.cv.getContext('2d'); E.g.setTransform(1, 0, 0, 1, 0, 0); E.g.globalAlpha = 1; E.g.globalCompositeOperation = 'source-over'; E.g.clearRect(0, 0, E.cv.width, E.cv.height); E.g.scale(SC, SC); E.g.globalCompositeOperation = 'lighter'; }
  const light = (w, h, x, y) => { const c = layer(w * SC, h * SC), q = c.getContext('2d'); q.scale(SC, SC); q.translate(-x, -y); q.globalCompositeOperation = 'lighter'; return q; };
  /** Leuchtendes nur auf die Lichtlage (beim Backen: auf eine eigene). */
  const emit = (f) => { if (E.bake) { const B = E.bake; f(B.m || (B.m = light(B.w, B.h, B.x, B.y))); } else f(E.g); };
  /** Leuchtpunkt: sofort sichtbar und auf der Lichtlage. */
  const GLOW = new Map();
  function glow(g, x, y, r, col, a = 0.6) {
    let c = GLOW.get(col); if (!c) { c = layer(128, 128); const q = c.getContext('2d'); q.fillStyle = rad(q, 64, 64, 0, 64, col, col + '55', col + '00'); q.fillRect(0, 0, 128, 128); GLOW.set(col, c); }
    const d = (q, k) => { q.save(); q.globalCompositeOperation = 'lighter'; q.globalAlpha *= clamp(k); q.drawImage(c, x - r, y - r, 2 * r, 2 * r); q.restore(); };
    if (E.bake) { const B = E.bake; d(B.l || (B.l = light(B.w, B.h, B.x, B.y)), a); } else { d(g, a); if (E.g) d(E.g, a * 0.5); }
  }
  /** Feste Lage: zeichnet f einmal in das Rechteck x, y, w, h (eigenes Maß), Leuchtendes getrennt. */
  function bake(x, y, w, h, f, k = 1) { const c = layer(w * k, h * k), q = c.getContext('2d'), keep = E.bake; E.bake = { x, y, w, h, l: null, m: null }; q.scale(k, k); q.translate(-x, -y); f(q); const B = E.bake; E.bake = keep; return { c, l: B.l && B.l.canvas, m: B.m && B.m.canvas, x, y, w, h }; }
  const STORE = new Map();
  /** Lage aus dem Vorrat oder neu. Die ältesten fallen heraus, wenn der Vorrat zu groß wird; am Bild ändert das nichts. */
  function keep(key, make) { let v = STORE.get(key); if (v) { STORE.delete(key); STORE.set(key, v); return v; } v = make(); STORE.set(key, v); let sum = 0; for (const q of STORE.values()) sum += q.c.width * q.c.height; for (const [k, q] of STORE) { if (sum < 9e7) break; if (k === key) continue; sum -= q.c.width * q.c.height; q.c.width = q.c.height = 1; STORE.delete(k); } return v; }
  /** Setzt eine Lage an den Nullpunkt des laufenden Maßes von g (Verschieben, Drehen, Strecken macht der Aufrufer). */
  function blit(g, v, a = 1, lum = 1) {
    g.save(); g.globalAlpha *= a; g.drawImage(v.c, v.x, v.y, v.w, v.h); if (v.l) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= lum; g.drawImage(v.l, v.x, v.y, v.w, v.h); }
    if (v.l || v.m) { const m = g.getTransform(), q = E.g, k = SC / E.S; q.save(); q.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k); if (v.l) { q.globalAlpha = 0.5 * a * lum; q.drawImage(v.l, v.x, v.y, v.w, v.h); } if (v.m) { q.globalAlpha = a * lum; q.drawImage(v.m, v.x, v.y, v.w, v.h); } q.restore(); } g.restore();
  }
  const spot = (g, v, x, y, k = 1, rot = 0, a = 1, flip = 1) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k * flip, k); blit(g, v, a); g.restore(); };
  /** Lichtlage weich über das Bild, dann Farbstimmung und dunkler Rand. Weichgezeichnet wird klein, das spart viel Zeit. */
  function finish(g, o = {}) {
    for (const [c, px] of [[E.b1, 2.4], [E.b2, 10.5]]) { const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.filter = `blur(${px}px)`; q.drawImage(E.cv, 0, 0); q.filter = 'none'; }
    g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.45; g.drawImage(E.b1, 0, 0, W, HH); g.globalAlpha = 0.55; g.drawImage(E.b2, 0, 0, W, HH); g.restore();
    g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = lin(g, 0, 0, W, 0, [0, o.warm || 'rgba(255,150,60,0.3)'], [0.5, 'rgba(255,240,220,0.06)'], [1, o.cool || 'rgba(60,120,255,0.3)']); g.fillRect(0, 0, W, HH); g.restore();
    const v = o.vig === undefined ? 0.34 : o.vig; g.fillStyle = rad(g, 960, 620, 640, 1260, 'rgba(16,4,40,0)', `rgba(16,4,40,${v})`); g.fillRect(0, 0, W, HH);
  }
  /** Zeichnet f auf eine Lage und beleuchtet sie: L.top Licht, L.low Schatten, L.rim Kantenlicht (dx < 0: von rechts). */
  function lit(g, x, y, w, h, f, L = {}, a = 1) {
    const c = layer(w, h), q = c.getContext('2d'); q.translate(-x, -y); f(q); q.setTransform(1, 0, 0, 1, 0, 0);
    const rims = []; for (const r of L.rim ? (Array.isArray(L.rim[0]) ? L.rim : [L.rim]) : []) { const e = layer(w, h), p = e.getContext('2d'); p.drawImage(c, 0, 0); p.globalCompositeOperation = 'destination-out'; p.filter = `blur(${Math.max(1.4, Math.hypot(r[0], r[1]) * 0.5).toFixed(1)}px)`; for (let i = 0; i < 2; i++) p.drawImage(c, r[0], r[1]); p.filter = 'none'; p.globalCompositeOperation = 'source-in'; p.fillStyle = r[2]; p.fillRect(0, 0, w, h); rims.push([e, r[3] || 0.8]); }
    const form = layer(w, h); form.getContext('2d').drawImage(c, 0, 0); const y0 = L.y0 === undefined ? 0 : L.y0 * h, y1 = L.y1 === undefined ? h : L.y1 * h;
    if (L.low) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = lin(q, 0, y0, 0, y1, [0, 'rgba(0,0,0,0)'], [0.45, 'rgba(0,0,0,0)'], [1, L.low]); q.fillRect(0, 0, w, h); }
    if (L.top) { q.globalCompositeOperation = 'overlay'; q.fillStyle = lin(q, 0, y0, 0, y1, [0, L.top], [0.55, 'rgba(255,255,255,0)']); q.fillRect(0, 0, w, h); }
    if (L.side) { q.fillStyle = lin(q, L.flip ? w : 0, 0, L.flip ? 0 : w, 0, [0, L.side], [0.55, 'rgba(0,0,0,0)']); q.fillRect(0, 0, w, h); }
    q.globalCompositeOperation = 'overlay'; for (const [e, k] of rims) { q.globalAlpha = k; q.drawImage(e, 0, 0); q.globalAlpha = k * 0.35; q.drawImage(e, 0, 0); } q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(form, 0, 0); g.save(); g.globalAlpha *= a; g.drawImage(c, x, y); g.restore();
  }
  function shadow(g, x, y, a, b, k = 0.45) { g.save(); g.translate(x, y); g.scale(1, b / a); g.fillStyle = rad(g, 0, 0, a * 0.15, a, `rgba(18,10,45,${k})`, `rgba(18,10,45,${k * 0.55})`, 'rgba(18,10,45,0)'); g.fillRect(-a, -a, 2 * a, 2 * a); g.restore(); }

  // ------------------------------------------------------------------ Zeichen
  function pawMark(g, x, y, r, col, rot = 0) { at(g, x, y, () => { shape(g, col, 0, ell(0, r * 0.3, r * 0.6, r * 0.48)); for (const [a, b] of [[-0.68, -0.2], [-0.26, -0.62], [0.26, -0.62], [0.68, -0.2]]) shape(g, col, 0, ell(a * r, b * r, r * 0.22, r * 0.29)); }, 1, rot); }
  function bone(g, x, y, r, col, rot = 0, lw = 0) { at(g, x, y, () => { for (const w of lw ? [lw, 0] : [0]) { shape(g, col, w, rr(-r * 0.8, -r * 0.22, r * 1.6, r * 0.44, r * 0.1)); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) shape(g, col, w, ell(a * r * 0.82, b * r * 0.24, r * 0.3, r * 0.3)); } if (lw) line(g, 'rgba(255,255,255,0.9)', r * 0.1, (z) => { z.moveTo(-r * 0.7, -r * 0.1); z.lineTo(r * 0.6, -r * 0.1); }); }, 1, rot); }
  function fish(g, x, y, r, col, rot = 0, lw = 0) { at(g, x, y, () => { shape(g, col, lw, (z) => { z.moveTo(r, 0); z.quadraticCurveTo(r * 0.2, -r * 0.75, -r * 0.55, -r * 0.04); z.lineTo(-r * 1.1, -r * 0.46); z.lineTo(-r * 0.92, 0); z.lineTo(-r * 1.1, r * 0.46); z.lineTo(-r * 0.55, r * 0.04); z.quadraticCurveTo(r * 0.2, r * 0.75, r, 0); z.closePath(); }); shape(g, INK, 0, ell(r * 0.56, -r * 0.1, r * 0.09, r * 0.09)); }, 1, rot); }
  const emblem = (g, dog, x, y, r, col, rot = 0, lw = 0) => (dog ? bone : fish)(g, x, y, r, col, rot, lw);
  function star(g, x, y, r, col, lw = 0, rot = 0, n = 5, inner = 0.46) { shape(g, col, lw, poly(Array.from({ length: 2 * n }, (_, i) => { const q = i % 2 ? r * inner : r, a = rot - Math.PI / 2 + i * Math.PI / n; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }))); }
  function yarn(g, x, y, r, col) { shape(g, rad(g, x - r * 0.35, y - r * 0.4, 0, r * 1.5, mix(col, '#ffffff', 0.65), col, mix(col, INK, 0.45)), r * 0.09, ell(x, y, r, r)); clip(g, ell(x, y, r, r), () => { for (let i = -3; i <= 3; i++) { line(g, mix(col, INK, 0.3), r * 0.06, (z) => z.ellipse(x + i * r * 0.26, y, r * 0.5, r * 1.1, 0.6, 0, TAU)); line(g, 'rgba(255,255,255,0.35)', r * 0.03, (z) => z.ellipse(x + i * r * 0.26 - r * 0.05, y - r * 0.03, r * 0.5, r * 1.1, 0.6, 0, TAU)); } }); shape(g, 'rgba(255,255,255,0.7)', 0, ell(x - r * 0.4, y - r * 0.48, r * 0.2, r * 0.11, -0.7)); }
  function rays(g, x, y, r, col, n = 16, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = rad(g, 0, 0, r * 0.05, r, col, 'rgba(255,240,170,0)'); for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / n * TAU, (i + 0.45) / n * TAU); g.fill(); } g.restore(); }
  /** Große Schrift: Verlauf, dicker Rand, weicher Schatten, Glanzkante. */
  function big(g, s, x, y, size, o = {}) {
    const a = o.a || '#ffffff', b = o.b || '#ffd9a0', rot = o.rot || 0, w = { max: o.max || 1200, sp: 2, rot };
    g.save(); g.filter = 'blur(12px)'; g.globalAlpha = 0.55; text(g, s, x, y + size * 0.1, size, { ...w, col: '#12062a', line: '#12062a', lw: size * 0.36 }); g.restore();
    text(g, s, x, y, size, { ...w, col: o.edge || '#ffffff', line: '#1a0c30', lw: size * 0.3, drop: size * 0.09 }); text(g, s, x, y, size, { ...w, col: lin(g, 0, -size * 0.45, 0, size * 0.45, [0, a], [0.45, a], [0.55, mix(a, b, 0.6)], [1, b]), line: mix(b, INK, 0.45), lw: size * 0.045, drop: 0 });
  }

  // ------------------------------------------------------------------ Effekte
  /** Rauchball mit Licht von oben links. */
  function smoke(g, x, y, r, c = '#fff4dc', dark = '#a5745f', a = 1) { g.save(); g.globalAlpha *= a; g.fillStyle = (() => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r); q.addColorStop(0, mix(c, '#ffffff', 0.6)); q.addColorStop(0.45, c); q.addColorStop(0.86, mix(c, dark, 0.6)); q.addColorStop(1, dark); return q; })(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
  /** Weiche Schwade ohne Rand, für Qualm und Spuren. */
  function puff(g, x, y, r, c, a = 0.6) { const h = (k) => Math.round(255 * clamp(a * k, 0, 1)).toString(16).padStart(2, '0'), q = g.createRadialGradient(x - r * 0.22, y - r * 0.28, r * 0.05, x, y, r); q.addColorStop(0, mix(c, '#ffffff', 0.35) + h(1)); q.addColorStop(0.5, c + h(0.85)); q.addColorStop(0.8, c + h(0.35)); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function flame(g, x, y, q) { for (const [k, a, b] of [[1, '#ff3d1a', '#ff7a1f'], [0.7, '#ff9a1f', '#ffc23a'], [0.4, '#ffe06a', '#fffbe0']]) shape(g, lin(g, 0, y - q * 2.6 * k, 0, y + q, a, b), 0, (z) => { const s = q * k; z.moveTo(x + s * 0.2, y - s * 2.6); z.bezierCurveTo(x + s * 0.5, y - s * 1.5, x + s * 1.35, y - s * 0.7, x + s, y + s * 0.3); z.quadraticCurveTo(x + s * 0.6, y + s, x, y + s); z.quadraticCurveTo(x - s * 0.8, y + s, x - s, y + s * 0.2); z.bezierCurveTo(x - s * 1.1, y - s * 0.6, x - s * 0.3, y - s, x + s * 0.2, y - s * 2.6); z.closePath(); }); }
  function cloud(g, x, y, rx, ry, n, q, seed, c, dark, a = 1, ink = 0) { const L = Array.from({ length: n }, (_, i) => { const w = i / n * TAU + 0.5 * H(i, seed), k = 0.55 + 0.45 * H(i, seed + 1); return [x + rx * k * Math.cos(w), y + ry * k * Math.sin(w), q * (0.7 + 0.6 * H(i, seed + 2))]; }).sort((p, s) => p[1] - s[1]); if (ink) { for (const [p, s, r] of L) shape(g, INK, 0, ell(p, s, r + ink, r + ink)); for (const [p, s, r] of L) { g.fillStyle = rad(g, p - r * 0.3, s - r * 0.45, r * 0.1, r * 1.45, '#ffffff', c, mix(c, dark, 0.75)); g.beginPath(); g.arc(p, s, r, 0, TAU); g.fill(); } } else for (const [p, s, r] of L) smoke(g, p, s, r, c, dark, a); }
  function sparks(g, x, y, r0, r1, n, col, seed) { const d = (q) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.6 * H(i, seed), k0 = r0 * (0.8 + 0.5 * H(i, seed + 1)), k1 = lerp(k0, r1, 0.35 + 0.65 * H(i, seed + 2)), w = 1.4 + 2.4 * H(i, seed + 3); q.fillStyle = i % 3 ? col : '#ffffff'; q.beginPath(); const c = Math.cos(a), s = Math.sin(a); q.moveTo(x + c * k0, y + s * k0); q.lineTo(x + c * k1 - s * w, y + s * k1 + c * w); q.lineTo(x + c * (k1 + w * 1.5), y + s * (k1 + w * 1.5)); q.lineTo(x + c * k1 + s * w, y + s * k1 - c * w); q.fill(); } }; add(g, d); emit(d); }
  function boom(g, x, y, r, seed = 1, o = {}) {
    glow(g, x, y, r * 3, '#ff8a2a', 0.5); cloud(g, x, y - r * 0.1, r * 1.35, r * 1.15, 15, r * 0.42, seed, o.smoke || '#8a5a68', '#2f1838', 0.96); cloud(g, x, y, r * 1.02, r * 0.92, 14, r * 0.42, seed + 9, '#ff7a24', '#b8203a'); cloud(g, x, y, r * 0.66, r * 0.6, 12, r * 0.36, seed + 17, '#ffc23a', '#ff6a1f');
    add(g, () => { g.fillStyle = rad(g, x, y, 0, r * 0.62, '#ffffff', '#ffe89a', 'rgba(255,170,60,0)'); g.beginPath(); g.arc(x, y, r * 0.62, 0, TAU); g.fill(); }); emit((q) => { q.fillStyle = rad(q, x, y, 0, r * 1.5, '#a87a3a', '#6a2f10', 'rgba(255,90,20,0)'); q.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); });
    add(g, () => { for (const [k, w, a] of [[1.72, 0.1, 0.5], [1.8, 0.03, 0.9]]) { g.globalAlpha = a; line(g, '#ffe6b0', r * w, (z) => z.ellipse(x, y, r * k, r * k * 0.86, 0, 0, TAU)); } }, 0.8); sparks(g, x, y, r * 1.15, r * 2.5, 22, '#ffd36a', seed + 3);
    for (let i = 0; i < 9; i++) { const a = -Math.PI * H(i, seed + 5) + (i % 2) * 0.4, d = r * (1.4 + 0.9 * H(i, seed + 6)); at(g, x + d * Math.cos(a), y + d * Math.sin(a), () => shape(g, o.bits || (i % 2 ? '#c98a4a' : '#ffd23a'), 3, poly([[-9, -6], [7, -9], [11, 5], [-5, 9]])), 0.8 + H(i, seed), 6 * H(i, seed + 8)); }
  }
  function beam(g, x0, y0, x1, y1, col, w = 26) {
    const d = (q) => { for (const [k, c, a] of [[3.4, col, 0.16], [2.1, col, 0.35], [1.25, col, 0.9], [0.55, '#ffffff', 1]]) { q.save(); q.globalAlpha *= a; line(q, c, w * k, (z) => { z.moveTo(x0, y0); z.lineTo(x1, y1); }); q.restore(); } };
    add(g, d); emit(d); const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; for (const s of [1, 2]) add(g, () => line(g, mix(col, '#ffffff', 0.6), 3.5, (z) => { z.moveTo(x0, y0); for (let i = 1; i <= 26; i++) { const k = i / 26, o = (H(i, s * 31 + Math.round(x0)) - 0.5) * w * 2.6 * Math.sin(k * Math.PI); z.lineTo(x0 + ux * L * k - uy * o, y0 + uy * L * k + ux * o); } }), 0.85); glow(g, x0, y0, w * 4, col, 0.9);
  }
  /** Geschoss mit Rauchspur auf einem Bogen. */
  function shot(g, x0, y0, x1, y1, h, q, dog, r = 34) { const P = (k) => [lerp(x0, x1, k), lerp(y0, y1, k) - 4 * h * k * (1 - k)]; for (let i = 16; i > 0; i--) { const k = q - i * 0.02; if (k < 0) continue; const [x, y] = P(k); puff(g, x, y, r * (0.62 + i * 0.05), '#fff2e2', 0.8 - i * 0.045); } const [x, y] = P(q); glow(g, x, y, r * 2.2, dog ? '#9fd0ff' : '#ff9ac0', 0.5); if (dog) bone(g, x, y, r * 1.15, '#fff6e6', 0.8, 5); else yarn(g, x, y, r, '#ff5f9a'); }

  // ------------------------------------------------------------------ Ausrüstung je Stufe (Kopfmitte 0,0; Gegner bei +x)
  function hat(g, lv, r, dog) {
    const tc = team(dog).c, th = team(dog).hi, lw = Math.max(2, r * 0.045);
    const dome = (h = 1.36, w = 0.82, y = -0.46) => (z) => { z.moveTo(-r * w, r * y); z.bezierCurveTo(-r * w, -r * h, r * w, -r * h, r * w, r * y); z.quadraticCurveTo(0, r * (y - 0.24), -r * w, r * y); z.closePath(); };
    if (lv === 2) {
      shape(g, lin(g, -r, 0, 0, 0, tc, th, tc), lw, (z) => { z.moveTo(r * 0.02, -r * 1.02); z.bezierCurveTo(-r * 0.1, -r * 1.75, -r * 0.9, -r * 1.72, -r * 1.12, -r * 1.12); z.bezierCurveTo(-r * 0.8, -r * 1.34, -r * 0.5, -r * 1.2, -r * 0.2, -r * 0.98); z.closePath(); }); for (const k of [0.25, 0.5, 0.75]) line(g, 'rgba(20,10,50,0.28)', r * 0.03, (z) => { z.moveTo(-r * 0.1, -r * (1.05 + k * 0.4)); z.quadraticCurveTo(-r * 0.5, -r * (1.1 + k * 0.48), -r * (0.98), -r * (1.0 + k * 0.32)); });
      shape(g, lin(g, -r, 0, r, 0, [0, '#8fa0c0'], [0.22, '#ffffff'], [0.42, '#c4cfe2'], [0.75, '#8391b0'], [1, '#5c6888']), lw, dome()); line(g, 'rgba(255,255,255,0.95)', r * 0.05, (z) => z.arc(0, -r * 0.4, r * 0.62, Math.PI * 1.2, Math.PI * 1.45)); shape(g, lin(g, 0, -r * 0.8, 0, -r * 0.5, '#eaf0ff', '#7f8cab'), lw * 0.8, (z) => { z.moveTo(-r * 0.84, -r * 0.62); z.quadraticCurveTo(0, -r * 0.86, r * 0.84, -r * 0.62); z.lineTo(r * 0.82, -r * 0.44); z.quadraticCurveTo(0, -r * 0.68, -r * 0.82, -r * 0.44); z.closePath(); });
      shape(g, lin(g, 0, -r * 1.1, 0, -r * 0.6, '#fff2a0', '#ffc21f', '#c97a0a'), lw * 0.8, rr(-r * 0.09, -r * 1.12, r * 0.18, r * 0.52, r * 0.06)); for (const s of [-0.62, -0.32, 0.32, 0.62]) { shape(g, '#5e6a86', 0, ell(s * r, -r * (0.7 - Math.abs(s) * 0.17), r * 0.05, r * 0.05)); shape(g, '#ffffff', 0, ell(s * r - r * 0.015, -r * (0.715 - Math.abs(s) * 0.17), r * 0.018, r * 0.018)); }
    }
    if (lv === 3) {
      shape(g, lin(g, 0, -r * 1.5, 0, -r * 0.5, '#5d4c7a', '#2c2140', '#171024'), lw, (z) => { z.moveTo(-r * 1.12, -r * 0.62); z.quadraticCurveTo(-r * 0.94, -r * 1.12, -r * 0.5, -r * 1.02); z.quadraticCurveTo(0, -r * 1.72, r * 0.5, -r * 1.02); z.quadraticCurveTo(r * 0.94, -r * 1.12, r * 1.12, -r * 0.62); z.quadraticCurveTo(0, -r * 0.94, -r * 1.12, -r * 0.62); z.closePath(); }); line(g, 'rgba(190,170,255,0.45)', r * 0.045, (z) => { z.moveTo(-r * 0.42, -r * 1.1); z.quadraticCurveTo(-r * 0.12, -r * 1.42, r * 0.2, -r * 1.3); });
      line(g, '#a86a08', r * 0.1, (z) => { z.moveTo(-r * 1.04, -r * 0.67); z.quadraticCurveTo(0, -r * 0.98, r * 1.04, -r * 0.67); }); line(g, '#ffd84a', r * 0.06, (z) => { z.moveTo(-r * 1.04, -r * 0.69); z.quadraticCurveTo(0, -r * 1.0, r * 1.04, -r * 0.69); }); emblem(g, dog, 0, -r * 1.16, r * 0.24, '#ffffff', dog ? -0.3 : 0); shape(g, tc, lw * 0.8, (z) => { z.moveTo(-r * 0.66, -r * 0.98); z.bezierCurveTo(-r * 0.9, -r * 1.5, -r * 1.3, -r * 1.6, -r * 1.52, -r * 1.34); z.bezierCurveTo(-r * 1.2, -r * 1.36, -r * 1.0, -r * 1.12, -r * 0.8, -r * 0.88); z.closePath(); });
    }
    if (lv === 4) {
      shape(g, lin(g, 0, -r * 1.3, 0, -r * 0.4, dog ? '#7f9ed4' : '#d09a58', dog ? '#4a69a4' : '#9a6630', dog ? '#263a66' : '#5a3413'), lw, dome(1.3, 0.86)); for (const s of [-0.34, 0, 0.34]) line(g, 'rgba(255,255,255,0.3)', r * 0.03, (z) => { z.moveTo(s * r * 0.6, -r * 1.12 + Math.abs(s) * r * 0.2); z.lineTo(s * r, -r * 0.74); }); line(g, '#1c1226', r * 0.2, (z) => { z.moveTo(-r * 0.78, -r * 0.62); z.quadraticCurveTo(0, -r * 0.86, r * 0.78, -r * 0.62); });
      for (const s of [-1, 1]) { const X = s * r * 0.33, Y = -r * 0.8; shape(g, lin(g, 0, Y - r * 0.25, 0, Y + r * 0.25, '#fff2a0', '#ffc21f', '#b86a08'), lw, ell(X, Y, r * 0.29, r * 0.25)); shape(g, lin(g, X - r * 0.2, Y - r * 0.2, X + r * 0.2, Y + r * 0.2, '#0f3a5c', '#2f9ec8', '#c9fbff'), lw * 0.5, ell(X, Y, r * 0.2, r * 0.17)); line(g, 'rgba(255,255,255,0.95)', r * 0.045, (z) => { z.moveTo(X - r * 0.1, Y + r * 0.06); z.lineTo(X + r * 0.02, Y - r * 0.1); }); }
    }
    if (lv === 5) {
      shape(g, lin(g, -r, 0, r, 0, [0, '#8fa0c8'], [0.25, '#ffffff'], [0.6, '#bccaea'], [1, '#64739e']), lw, dome(1.2, 0.9)); line(g, mix(tc, INK, 0.4), r * 0.15, (z) => { z.moveTo(-r * 0.72, -r * 0.65); z.quadraticCurveTo(0, -r * 0.9, r * 0.72, -r * 0.65); }); line(g, th, r * 0.075, (z) => { z.moveTo(-r * 0.7, -r * 0.66); z.quadraticCurveTo(0, -r * 0.9, r * 0.7, -r * 0.66); });
      line(g, INK, r * 0.13, (z) => { z.moveTo(0, -r * 1.0); z.lineTo(0, -r * 1.42); }); line(g, '#dfe8ff', r * 0.055, (z) => { z.moveTo(0, -r * 1.0); z.lineTo(0, -r * 1.42); }); shape(g, rad(g, -r * 0.05, -r * 1.53, 0, r * 0.2, '#ffffff', '#ff6a78', '#c2183a'), lw, ell(0, -r * 1.48, r * 0.15, r * 0.15));
    }
    if (lv === 6) {
      shape(g, lin(g, -r * 0.7, -r * 1.6, r * 0.7, -r * 0.8, [0, '#fff6b8'], [0.35, '#ffd23a'], [0.6, '#fff0a0'], [1, '#d97a0a']), lw, (z) => { z.moveTo(-r * 0.58, -r * 0.84); z.lineTo(-r * 0.72, -r * 1.42); z.lineTo(-r * 0.32, -r * 1.14); z.lineTo(0, -r * 1.64); z.lineTo(r * 0.32, -r * 1.14); z.lineTo(r * 0.72, -r * 1.42); z.lineTo(r * 0.58, -r * 0.84); z.quadraticCurveTo(0, -r * 1.02, -r * 0.58, -r * 0.84); z.closePath(); }); line(g, 'rgba(160,80,0,0.6)', r * 0.035, (z) => { z.moveTo(-r * 0.58, -r * 0.94); z.quadraticCurveTo(0, -r * 1.12, r * 0.58, -r * 0.94); });
      for (const [a, b, q] of [[0, -1.64, 0.08], [-0.72, -1.42, 0.07], [0.72, -1.42, 0.07]]) shape(g, rad(g, a * r - r * 0.02, b * r - r * 0.03, 0, q * r, '#ffffff', '#ffd23a', '#c97a0a'), lw * 0.7, ell(a * r, b * r, q * r, q * r)); for (const [a, b, c] of [[0, -1.17, '#ff3d7a'], [-0.36, -1.05, '#2ab8ff'], [0.36, -1.05, '#2ab8ff']]) shape(g, rad(g, a * r - r * 0.03, b * r - r * 0.04, 0, r * 0.12, '#ffffff', c, mix(c, INK, 0.5)), lw * 0.5, ell(a * r, b * r, r * 0.09, r * 0.1));
    }
  }
  function glass(g, x, y, r, col = '#bff2ff') { g.fillStyle = (() => { const c = g.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.3, x, y, r); c.addColorStop(0, 'rgba(255,255,255,0.02)'); c.addColorStop(0.72, col + '26'); c.addColorStop(1, col + 'b0'); return c; })(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); line(g, INK, r * 0.065, (z) => z.arc(x, y, r, 0, TAU)); line(g, 'rgba(255,255,255,0.75)', r * 0.02, (z) => z.arc(x, y, r * 0.95, 0, TAU)); g.save(); g.globalAlpha = 0.75; shape(g, lin(g, x - r, y - r, x, y, 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0.05)'), 0, (z) => { z.arc(x, y, r * 0.86, Math.PI * 1.02, Math.PI * 1.46); z.quadraticCurveTo(x - r * 0.42, y - r * 0.5, x - r * 0.86, y - r * 0.05); z.closePath(); }); g.restore(); line(g, 'rgba(255,255,255,0.7)', r * 0.05, (z) => z.arc(x, y, r * 0.84, Math.PI * 0.16, Math.PI * 0.32)); }
  /** Halstuch in der Farbe der Seite: daran erkennt man das Team, egal welche Fellfarbe. */
  function scarf(g, r, dog, t = 0) {
    const c = team(dog).c, h = team(dog).hi, lw = r * 0.05, sw = 0.12 * Math.sin(t * 7); for (const [a, l] of [[0.2 + sw, 0.95], [-0.22 + sw, 0.78]]) at(g, -r * 0.74, r * 0.6, () => shape(g, lin(g, 0, 0, -r * l, 0, c, h, c), lw, (z) => { z.moveTo(0, -r * 0.13); z.quadraticCurveTo(-r * l * 0.5, -r * 0.34, -r * l, -r * 0.16); z.lineTo(-r * l * 0.86, r * 0.02); z.lineTo(-r * l, r * 0.2); z.quadraticCurveTo(-r * l * 0.5, r * 0.02, 0, r * 0.13); z.closePath(); }), 1, a);
    shape(g, lin(g, 0, r * 0.4, 0, r * 1.12, h, c, mix(c, INK, 0.35)), lw, (z) => { z.moveTo(-r * 0.92, r * 0.36); z.quadraticCurveTo(0, r * 0.98, r * 0.92, r * 0.36); z.lineTo(r * 0.8, r * 0.68); z.quadraticCurveTo(0, r * 1.32, -r * 0.8, r * 0.68); z.closePath(); }); line(g, 'rgba(255,255,255,0.55)', r * 0.04, (z) => { z.moveTo(-r * 0.78, r * 0.52); z.quadraticCurveTo(0, r * 1.06, r * 0.78, r * 0.52); }); shape(g, lin(g, 0, r * 0.4, 0, r * 0.8, h, c), lw, ell(-r * 0.74, r * 0.6, r * 0.15, r * 0.17));
  }
  function weapon(g, lv, r, dog, a = 0) {
    const tc = team(dog).c; g.save(); g.translate(r * 0.98, r * 0.34); g.rotate(a); const lw = r * 0.05, steel = lin(g, -r * 0.12, 0, r * 0.16, 0, '#ffffff', '#dfe7f6', '#8594b4');
    if (lv === 1) emblem(g, dog, r * 0.3, -r * 0.55, r * 0.58, dog ? '#fff6e6' : '#6fcfff', -0.9, r * 0.06);
    if (lv === 2 || lv === 3) { g.rotate(0.45); shape(g, steel, lw, lv === 2 ? poly([[-r * 0.12, -r * 0.2], [-r * 0.12, -r * 1.2], [0, -r * 1.46], [r * 0.12, -r * 1.2], [r * 0.12, -r * 0.2]]) : (z) => { z.moveTo(-r * 0.1, -r * 0.2); z.quadraticCurveTo(-r * 0.14, -r * 0.95, r * 0.36, -r * 1.42); z.quadraticCurveTo(r * 0.42, -r * 0.65, r * 0.15, -r * 0.2); z.closePath(); }); line(g, 'rgba(90,105,145,0.7)', r * 0.03, (z) => { z.moveTo(0, -r * 0.3); z.lineTo(lv === 2 ? 0 : r * 0.12, -r * 1.1); }); shape(g, lin(g, 0, -r * 0.26, 0, -r * 0.1, '#fff2a0', '#d98a0a'), lw, rr(-r * 0.3, -r * 0.27, r * 0.6, r * 0.15, r * 0.06)); shape(g, '#8a5528', lw, rr(-r * 0.08, -r * 0.13, r * 0.16, r * 0.34, r * 0.05)); }
    if (lv >= 4) { const c = lv === 4 ? '#8b97b4' : lv === 5 ? '#dfe8ff' : '#ffd23a', e = lv === 6 ? '#6dfcff' : lv === 5 ? '#ff6a78' : '#ff9ac0'; shape(g, mix(c, INK, 0.35), lw, rr(-r * 0.12, -r * 0.02, r * 0.2, r * 0.38, r * 0.05)); shape(g, lin(g, 0, -r * 0.32, 0, r * 0.1, mix(c, '#ffffff', 0.8), c, mix(c, INK, 0.4)), lw, rr(-r * 0.34, -r * 0.3, r * 0.96, r * 0.38, r * 0.14)); shape(g, lin(g, 0, -r * 0.4, 0, r * 0.16, team(dog).hi, tc, team(dog).dk), lw, rr(r * 0.54, -r * 0.37, r * 0.26, r * 0.52, r * 0.09)); shape(g, rad(g, r * 0.06, -r * 0.14, 0, r * 0.15, '#ffffff', e, mix(e, INK, 0.3)), lw * 0.6, ell(r * 0.08, -r * 0.11, r * 0.13, r * 0.11)); shape(g, '#1a0c30', 0, ell(r * 0.8, -r * 0.11, r * 0.05, r * 0.15)); }
    shape(g, dog ? '#eef3ff' : '#fff3e2', lw, ell(0, r * 0.02, r * 0.2, r * 0.18)); g.restore();
  }
  /** Kämpfer mit Halstuch. o: x, y (Füße), r, i (Rasse) oder M, lv, dog, hop, rot, mood, tag (Name), L (Licht). */
  function trooper(g, o) {
    const { x, y, dog, lv = 1, i = 0, hop = 0, rot = 0 } = o, r = (o.r || 42) * (0.82 + 0.18 * clamp((y - 900) / 140, 0, 1.2)), d = o.flip ? (dog ? 1 : -1) : dog ? -1 : 1, list = dog ? DOGS : CATS, cy = y - r * 1.08 - hop, L = o.L || Troop.L;
    if (!o.noShadow) shadow(g, x, y + 2, r * (1.25 - Math.min(0.5, hop / 200)), r * 0.3, 0.5 - Math.min(0.3, hop / 260)); const b = r * 2.5;
    const rim = L ? [[d * -r * 0.17, 0, d > 0 ? L.warm : L.cool, 0.8], [0, r * 0.13, L.key || '#ffffff', 0.55]] : null;
    lit(g, x - b, cy - b, 2 * b, 2 * b, (q) => at(q, x, cy, () => {
      crit(q, { x: 0, y: 0, r, M: o.M || list[i % 4], dog, look: o.look || [0.8, 0], brow: o.mood ? 0 : 0.8, mood: o.mood || '', mouth: o.mouth || (H(i, Math.round(x)) > 0.5 ? 'grit' : 'open'), id: i + Math.round(x), feet: true, t: 1.3 + x * 0.01 }); scarf(q, r, dog, x * 0.013); hat(q, lv, r, dog); if (!o.bare) weapon(q, lv, r, dog, o.wa || 0); if (lv === 6 && !o.noGlass) glass(q, 0, -r * 0.1, r * 1.34, team(dog).hi);
    }, d, rot * d, 1), { top: 'rgba(255,250,225,0.5)', low: (L && L.low) || 'rgba(50,20,90,0.32)', y0: 0.2, y1: 0.78, rim }); if (o.tag) tag(g, o.tag, x, cy - r * (lv > 1 ? 1.95 : 1.8), dog, r);
  }
  const Troop = { L: null };
  /** Namensschild der Helden. */
  function tag(g, s, x, y, dog, r = 42) { const c = team(dog), z = Math.max(26, r * 0.62), w = z * (0.72 * s.length + 1.0), h = z * 1.35; at(g, x, y, () => { shape(g, 'rgba(10,4,30,0.35)', 0, rr(-w / 2 + 2, -h / 2 + 6, w, h, h / 2)); for (const lw of [4, 0]) { shape(g, c.c, lw, poly([[-9, h * 0.4], [9, h * 0.4], [0, h * 0.86]])); shape(g, lin(g, 0, -h / 2, 0, h / 2, c.hi, c.c), lw, rr(-w / 2, -h / 2, w, h, h / 2)); } line(g, 'rgba(255,255,255,0.7)', 2.5, (q) => { q.moveTo(-w / 2 + h * 0.4, -h / 2 + 5); q.lineTo(w / 2 - h * 0.4, -h / 2 + 5); }); text(g, s, 0, 0, z, { lw: z * 0.22 }); }); }
  function dust(g, x, y, r, n = 5, seed = 1, c = '#f6e6c4', d = '#b89a70') { for (let i = 0; i < n; i++) smoke(g, x + r * 2.2 * (H(i, seed) - 0.5), y - r * 0.5 * H(i, seed + 1), r * (0.3 + 0.4 * H(i, seed + 2)), c, d, 0.75); }
  function brawl(g, x, y, r, seed = 1, lv = [1, 1], c = '#fff1d6', d = '#b98f72') {
    shadow(g, x, y + r * 0.62, r * 1.7, r * 0.34, 0.5); cloud(g, x, y - r * 0.12, r * 1.25, r * 0.66, 15, r * 0.36, seed, mix(c, d, 0.35), d, 1, 5);
    for (const [dx, dy, dog, i, rot, m] of [[-0.55, -0.62, true, 1, -0.35, ''], [0.56, -0.66, false, 0, 0.35, ''], [-1.12, -0.05, false, 1, 0.35, 'hit'], [1.14, -0.04, true, 0, -0.35, 'hit'], [0.02, -0.2, true, 2, 0.2, 'hit']]) trooper(g, { x: x + dx * r, y: y + dy * r + 40, dog, i, lv: lv[dog ? 1 : 0], r: r * 0.47, rot, mood: m, mouth: m ? 'open' : 'grit', noShadow: true });
    cloud(g, x, y + r * 0.42, r * 1.2, r * 0.26, 13, r * 0.3, seed + 5, c, d, 1, 5); for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.15 * i), sx = x + r * 1.95 * Math.cos(a), sy = y + r * 1.55 * Math.sin(a), q = r * (0.13 + 0.09 * H(i, seed + 9)); glow(g, sx, sy, q * 2.4, '#ffe27a', 0.5); star(g, sx, sy, q, i % 2 ? lin(g, sx, sy - q, sx, sy + q, '#fff6a0', '#ffb01f') : '#ffffff', 4, i); }
  }
  /** Kämpfer fällt aus einem Fach. */
  function drop(g, x, y, dog, i, lv, o = {}) { add(g, () => { for (const s of [-28, 0, 28]) { g.fillStyle = lin(g, 0, y - 210, 0, y - 90, 'rgba(255,255,255,0)', 'rgba(255,255,255,0.75)'); g.fillRect(x + s - 4, y - 210 + Math.abs(s), 8, 118); } }, 0.8); trooper(g, { x, y, dog, i, lv, noShadow: true, mouth: 'happy', r: 40, ...o }); }

  X.Draw = { W, HH, GROUND, TAU, INK, A, lerp, clamp, H, mix, shape, ell, rr, poly, lin, rad, text, CAT, DOG, team, CATS, DOGS, BEAN, BISCUIT, CHONK, PIP, crit, at, line, layer, clip, add, blurred, begin, emit, glow, finish, bake, keep, blit, spot, lit, shadow, pawMark, bone, fish, emblem, star, yarn, rays, big, smoke, puff, flame, cloud, sparks, boom, beam, shot, hat, glass, scarf, weapon, trooper, Troop, tag, dust, brawl, drop };
})(typeof window !== 'undefined' ? window : globalThis);
