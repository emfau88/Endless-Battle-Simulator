/* CATS VS DOGS · Vorschau (R56): gestellte Bilder für das Langvideo, 1920 × 1080.
 *
 * Oben zwei Murmelfelder über die volle Breite, unten die Schlacht: Was oben in ein Fach fällt, passiert direkt darunter.
 * Die Murmeln auf den Feldern sind gerechnet (toomany/solver.js), Truppen, Festungen und Ereignisse sind gestellt.
 * Figuren aus levels/tugwar-art.js, Werkzeug aus toomany/art.js. Nur Vorschau, kein Szenario; wird nirgends eingebunden.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.TooMany, A = T.Art, { TAU, INK, lerp, clamp, H, mix, shape, ell, rr, poly, lin, text, fmt } = A;
  const W = 1920, HH = 1080, GROUND = 1022, SEAM = 960, R = 44, TOP = 108, SLOT_Y = 584, STRIP = 652;
  const CAT = { name: 'CATS', c: '#ff8a1f', hi: '#ffc46b', dk: '#a8361f', f0: '#c9502f', f1: '#8d2a3c', side: -1 };
  const DOG = { name: 'DOGS', c: '#2f86f0', hi: '#8fd0ff', dk: '#1a3f96', f0: '#2f6fd6', f1: '#1b3b8c', side: 1 };
  const team = (dog) => (dog ? DOG : CAT);
  const M = (name, color) => ({ name, color });
  const CATS = [M('RUBY', '#e23b4a'), M('EMBER', '#ff8a2a'), M('SUNNY', '#ffd23a'), M('ROSIE', '#ff6fb0'), M('BEAN', '#ffd2a6')];
  const DOGS = [M('COBALT', '#3f74e8'), M('AQUA', '#35c8dc'), M('MINT', '#74dcb0'), M('FERN', '#35a858'), M('TANK', '#8ba3cc')];
  const CHONK = M('CHONK', '#fff0dc'), PIP = M('PIP', '#ffc861');
  const crit = (g, o) => EBS.KnockoutTugwarArt.critter(g, { look: [0, 0], mood: '', mouth: 'line', brow: 0, t: 1.3, id: 0, wag: 0.4, noShadow: true, ...o });
  const at = (g, x, y, f, sx = 1, rot = 0, sy = Math.abs(sx)) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); f(g); g.restore(); };
  const line = (g, col, w, path) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path(g); g.stroke(); };

  // ------------------------------------------------------------------ Zeichen
  function pawMark(g, x, y, r, col, rot = 0) { at(g, x, y, () => { shape(g, col, 0, ell(0, r * 0.3, r * 0.6, r * 0.48)); for (const [a, b] of [[-0.68, -0.2], [-0.26, -0.62], [0.26, -0.62], [0.68, -0.2]]) shape(g, col, 0, ell(a * r, b * r, r * 0.22, r * 0.29)); }, 1, rot); }
  function bone(g, x, y, r, col, rot = 0, lw = 0) { at(g, x, y, () => { for (const w of lw ? [lw, 0] : [0]) { shape(g, col, w, rr(-r * 0.8, -r * 0.22, r * 1.6, r * 0.44, r * 0.1)); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) shape(g, col, w, ell(a * r * 0.82, b * r * 0.24, r * 0.3, r * 0.3)); } }, 1, rot); }
  function fish(g, x, y, r, col, rot = 0, lw = 0) { at(g, x, y, () => { shape(g, col, lw, (z) => { z.moveTo(r, 0); z.quadraticCurveTo(r * 0.2, -r * 0.75, -r * 0.55, -r * 0.04); z.lineTo(-r * 1.1, -r * 0.46); z.lineTo(-r * 0.92, 0); z.lineTo(-r * 1.1, r * 0.46); z.lineTo(-r * 0.55, r * 0.04); z.quadraticCurveTo(r * 0.2, r * 0.75, r, 0); z.closePath(); }); shape(g, INK, 0, ell(r * 0.56, -r * 0.1, r * 0.09, r * 0.09)); }, 1, rot); }
  const emblem = (g, dog, x, y, r, col, rot = 0, lw = 0) => (dog ? bone : fish)(g, x, y, r, col, rot, lw);
  function star(g, x, y, r, col, lw = 0, rot = 0, n = 5, inner = 0.46) { shape(g, col, lw, poly(Array.from({ length: 2 * n }, (_, i) => { const q = i % 2 ? r * inner : r, a = rot - Math.PI / 2 + i * Math.PI / n; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }))); }
  function yarn(g, x, y, r, col) { shape(g, lin(g, x - r, y - r, x + r, y + r, mix(col, '#ffffff', 0.45), col), r * 0.1, ell(x, y, r, r)); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); for (let i = -2; i <= 2; i++) { line(g, mix(col, INK, 0.35), r * 0.09, (z) => z.ellipse(x + i * r * 0.32, y, r * 0.5, r * 1.1, 0.6, 0, TAU)); } g.restore(); }
  function burst(g, x, y, r, col, n = 14, seed = 1, lw = 6) { shape(g, col, lw, poly(Array.from({ length: 2 * n }, (_, i) => { const q = r * (i % 2 ? 0.62 : 0.86 + 0.3 * H(i, seed)), a = i * Math.PI / n; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }))); }
  function rays(g, x, y, r, col, n = 16, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); const c = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); c.addColorStop(0, col); c.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / n * TAU, (i + 0.5) / n * TAU); g.fill(); } g.restore(); }
  function glow(g, x, y, r, col, a = 0.6) { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, col); c.addColorStop(1, col + '00'); g.save(); g.globalAlpha *= a; g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  function puff(g, x, y, r, a = 1, col = '#fff6e6') { g.save(); g.globalAlpha *= a; shape(g, col, 0, ell(x, y, r, r)); g.restore(); }

  // ------------------------------------------------------------------ Ausrüstung je Stufe (Kopfmitte 0,0; Gegner bei +x)
  function hat(g, lv, r, dog) {
    const tc = team(dog).c, lw = Math.max(2, r * 0.05);
    const dome = (h = 1.36, w = 0.82, y = -0.46) => (z) => { z.moveTo(-r * w, r * y); z.bezierCurveTo(-r * w, -r * h, r * w, -r * h, r * w, r * y); z.quadraticCurveTo(0, r * (y - 0.24), -r * w, r * y); z.closePath(); };
    if (lv === 2) {
      shape(g, tc, lw, (z) => { z.moveTo(r * 0.02, -r * 1.02); z.bezierCurveTo(-r * 0.1, -r * 1.75, -r * 0.9, -r * 1.72, -r * 1.12, -r * 1.12); z.bezierCurveTo(-r * 0.8, -r * 1.34, -r * 0.5, -r * 1.2, -r * 0.2, -r * 0.98); z.closePath(); });
      shape(g, lin(g, -r, 0, r, 0, '#f3f7ff', '#b9c4d8', '#8592ad'), lw, dome()); line(g, 'rgba(255,255,255,0.8)', r * 0.06, (z) => z.arc(0, -r * 0.4, r * 0.62, Math.PI * 1.2, Math.PI * 1.45));
      shape(g, '#ffd23a', lw * 0.8, rr(-r * 0.09, -r * 1.12, r * 0.18, r * 0.52, r * 0.06)); for (const s of [-0.58, 0.58]) shape(g, '#5e6a86', 0, ell(s * r, -r * 0.66, r * 0.06, r * 0.06));
    }
    if (lv === 3) {
      shape(g, lin(g, 0, -r * 1.5, 0, -r * 0.5, '#4a3f5e', '#241b33'), lw, (z) => { z.moveTo(-r * 1.12, -r * 0.62); z.quadraticCurveTo(-r * 0.94, -r * 1.12, -r * 0.5, -r * 1.02); z.quadraticCurveTo(0, -r * 1.72, r * 0.5, -r * 1.02); z.quadraticCurveTo(r * 0.94, -r * 1.12, r * 1.12, -r * 0.62); z.quadraticCurveTo(0, -r * 0.94, -r * 1.12, -r * 0.62); z.closePath(); });
      line(g, '#ffd23a', r * 0.07, (z) => { z.moveTo(-r * 1.04, -r * 0.68); z.quadraticCurveTo(0, -r * 0.99, r * 1.04, -r * 0.68); }); emblem(g, dog, 0, -r * 1.14, r * 0.23, '#ffffff', dog ? -0.3 : 0);
    }
    if (lv === 4) {
      shape(g, lin(g, 0, -r * 1.3, 0, -r * 0.4, dog ? '#5c78a8' : '#a8743a', dog ? '#38507c' : '#6e4520'), lw, dome(1.3, 0.86)); line(g, 'rgba(255,255,255,0.35)', r * 0.05, (z) => { z.moveTo(0, -r * 1.1); z.lineTo(0, -r * 0.72); });
      line(g, INK, r * 0.2, (z) => { z.moveTo(-r * 0.78, -r * 0.62); z.quadraticCurveTo(0, -r * 0.86, r * 0.78, -r * 0.62); });
      for (const s of [-1, 1]) { shape(g, '#ffd23a', lw, ell(s * r * 0.33, -r * 0.8, r * 0.29, r * 0.25)); shape(g, lin(g, 0, -r, 0, -r * 0.6, '#d9fbff', '#4fc4e8'), 0, ell(s * r * 0.33, -r * 0.8, r * 0.2, r * 0.17)); shape(g, '#ffffff', 0, ell(s * r * 0.33 - r * 0.07, -r * 0.86, r * 0.06, r * 0.04)); }
    }
    if (lv === 5) {
      shape(g, lin(g, 0, -r * 1.2, 0, -r * 0.5, '#e8f0ff', '#8d9cc0'), lw, dome(1.2, 0.9)); line(g, tc, r * 0.12, (z) => { z.moveTo(-r * 0.72, -r * 0.66); z.quadraticCurveTo(0, -r * 0.9, r * 0.72, -r * 0.66); });
      line(g, INK, r * 0.13, (z) => { z.moveTo(0, -r * 1.0); z.lineTo(0, -r * 1.42); }); line(g, '#c9d4ea', r * 0.06, (z) => { z.moveTo(0, -r * 1.0); z.lineTo(0, -r * 1.42); }); glow(g, 0, -r * 1.48, r * 0.5, '#ff5a6a', 0.7); shape(g, '#ff4d5e', lw, ell(0, -r * 1.48, r * 0.15, r * 0.15)); shape(g, '#ffffff', 0, ell(-r * 0.05, -r * 1.53, r * 0.04, r * 0.04));
    }
    if (lv === 6) {
      shape(g, lin(g, 0, -r * 1.7, 0, -r * 0.8, '#fff3a0', '#ffc21f', '#e88d0c'), lw, (z) => { z.moveTo(-r * 0.58, -r * 0.84); z.lineTo(-r * 0.7, -r * 1.42); z.lineTo(-r * 0.32, -r * 1.14); z.lineTo(0, -r * 1.62); z.lineTo(r * 0.32, -r * 1.14); z.lineTo(r * 0.7, -r * 1.42); z.lineTo(r * 0.58, -r * 0.84); z.quadraticCurveTo(0, -r * 1.02, -r * 0.58, -r * 0.84); z.closePath(); });
      for (const [a, b, c] of [[0, -1.12, '#ff4d8a'], [-0.36, -1.03, '#35c8ff'], [0.36, -1.03, '#35c8ff']]) shape(g, c, lw * 0.5, ell(a * r, b * r, r * 0.09, r * 0.09));
    }
  }
  /** Glaskuppel um einen Kopf. */
  function glass(g, x, y, r, col = '#bff2ff') { const c = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r); c.addColorStop(0, 'rgba(255,255,255,0.05)'); c.addColorStop(0.75, col + '30'); c.addColorStop(1, col + 'a0'); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); line(g, INK, r * 0.07, (z) => z.arc(x, y, r, 0, TAU)); line(g, 'rgba(255,255,255,0.9)', r * 0.08, (z) => z.arc(x, y, r * 0.84, Math.PI * 1.08, Math.PI * 1.36)); shape(g, '#ffffff', 0, ell(x - r * 0.22, y - r * 0.82, r * 0.07, r * 0.045)); }
  /** Waffe in Pfotenhöhe. */
  function weapon(g, lv, r, dog, a = 0) {
    const tc = team(dog).c; g.save(); g.translate(r * 0.92, r * 0.34); g.rotate(a);
    if (lv === 1) emblem(g, dog, r * 0.3, -r * 0.5, r * 0.5, dog ? '#fff6e6' : '#7fd4ff', -0.9, r * 0.06);
    if (lv === 2 || lv === 3) { g.rotate(0.5); shape(g, lin(g, -r * 0.1, 0, r * 0.14, 0, '#ffffff', '#a9b8d0'), r * 0.05, lv === 2 ? poly([[-r * 0.1, -r * 0.2], [-r * 0.1, -r * 1.12], [0, -r * 1.34], [r * 0.1, -r * 1.12], [r * 0.1, -r * 0.2]]) : (z) => { z.moveTo(-r * 0.08, -r * 0.2); z.quadraticCurveTo(-r * 0.12, -r * 0.9, r * 0.32, -r * 1.28); z.quadraticCurveTo(r * 0.36, -r * 0.6, r * 0.13, -r * 0.2); z.closePath(); }); shape(g, '#ffd23a', r * 0.05, rr(-r * 0.26, -r * 0.24, r * 0.52, r * 0.13, r * 0.05)); shape(g, '#7a4a22', r * 0.05, rr(-r * 0.07, -r * 0.13, r * 0.14, r * 0.32, r * 0.05)); }
    if (lv >= 4) { const c = lv === 4 ? '#8592ad' : lv === 5 ? '#dfe8ff' : '#ffd23a'; shape(g, mix(c, INK, 0.25), r * 0.05, rr(-r * 0.1, -r * 0.02, r * 0.18, r * 0.36, r * 0.05)); shape(g, lin(g, 0, -r * 0.3, 0, r * 0.1, mix(c, '#ffffff', 0.5), c), r * 0.055, rr(-r * 0.3, -r * 0.26, r * 0.86, r * 0.32, r * 0.12)); shape(g, tc, r * 0.05, rr(r * 0.5, -r * 0.33, r * 0.24, r * 0.46, r * 0.08)); if (lv > 4) shape(g, lv === 5 ? '#ff5a6a' : '#6dfcff', 0, ell(r * 0.08, -r * 0.1, r * 0.1, r * 0.08)); }
    shape(g, dog ? '#eef3ff' : '#fff3e2', r * 0.055, ell(0, r * 0.02, r * 0.19, r * 0.17)); g.restore();
  }
  /** Kämpfer: kleine Figur mit Ausrüstung. o: x, y (Füße), r, i (Rasse), lv, dog, hop, rot, mood … */
  function trooper(g, o) {
    const { x, y, dog, lv = 1, r = 34, i = 0, hop = 0, rot = 0 } = o, d = dog ? -1 : 1, list = dog ? DOGS : CATS, cy = y - r * 1.08 - hop;
    if (!o.noShadow) shape(g, `rgba(30,40,20,${0.3 - Math.min(0.2, hop / 400)})`, 0, ell(x, y, r * (0.95 - Math.min(0.4, hop / 220)), r * 0.2));
    at(g, x, cy, () => { crit(g, { x: 0, y: 0, r, M: list[i % list.length], dog, look: o.look || [0.8, 0], brow: o.mood ? 0 : 0.8, mood: o.mood || '', mouth: o.mouth || (H(i, x) > 0.5 ? 'grit' : 'open'), id: i + Math.round(x), feet: true, t: 1.3 + x * 0.01 }); hat(g, lv, r, dog); if (!o.bare) weapon(g, lv, r, dog, o.wa || 0); if (lv === 6) glass(g, 0, -r * 0.1, r * 1.3, team(dog).hi); }, d, rot * d, 1);
  }

  // ------------------------------------------------------------------ Festungen, Stufe 1 bis 6 (Boden y = 0, Gegner bei +x)
  const wheel = (g, x, y, r, c) => { shape(g, c, 5, ell(x, y, r, r)); shape(g, mix(c, '#ffffff', 0.4), 3, ell(x, y, r * 0.42, r * 0.42)); for (let i = 0; i < 6; i++) line(g, mix(c, INK, 0.4), 4, (z) => { const a = i / 6 * TAU; z.moveTo(x + r * 0.46 * Math.cos(a), y + r * 0.46 * Math.sin(a)); z.lineTo(x + r * 0.82 * Math.cos(a), y + r * 0.82 * Math.sin(a)); }); };
  function barrel(g, x, y, len, w, rot, c, tip) { at(g, x, y, () => { shape(g, lin(g, 0, -w, 0, w, mix(c, '#ffffff', 0.5), c, mix(c, INK, 0.4)), 5, poly([[0, -w * 0.5], [len, -w * 0.38], [len, w * 0.38], [0, w * 0.5]])); shape(g, tip, 5, rr(len - 12, -w * 0.56, 34, w * 1.12, 9)); shape(g, INK, 0, ell(len + 21, 0, 5, w * 0.34)); }, 1, rot); }
  function champ(g, dog, x, y, r, o) { at(g, x, y, () => { crit(g, { x: 0, y: 0, r, M: dog ? PIP : CHONK, dog, look: [0.8, 0.1], brow: o.mood ? 0 : 0.9, mouth: 'grit', id: dog ? 5 : 0, ...o, t: o.t || 1.3 }); hat(g, o.lv, r, dog); }); }
  function fort(g, x, dog, lv, o = {}) {
    const tc = team(dog), d = dog ? -1 : 1, cr = dog ? 62 : 84, C = { lv, mood: o.mood || '', mouth: o.mouth || 'grit', sad: o.sad || 0 }, u = (s, a, b, size, col, rot = 0) => at(g, a, b, () => text(g, s, 0, 0, size, { col, lw: size * 0.22, rot: rot * d }), d, 0, 1), k = o.k || 1;
    g.save(); g.translate(x, o.y || GROUND); g.scale(d * k, k); if (o.rot) g.rotate(o.rot); if (!o.noShadow) shape(g, 'rgba(25,35,20,0.3)', 0, ell(0, 2, lv > 2 ? 185 : 150, 17));
    if (lv === 1 && !dog) {
      shape(g, '#a86f3c', 6, rr(-128, -168, 256, 60, 4)); champ(g, dog, 0, -168, cr, C); shape(g, lin(g, 0, -140, 0, 0, '#e8b57a', '#cf9355'), 6, rr(-136, -138, 272, 138, 5));
      for (const s of [-1, 1]) shape(g, '#f0c590', 6, poly([[s * 134, -138], [s * 178, -98], [s * 172, -84], [s * 134, -112]])); shape(g, 'rgba(255,240,200,0.6)', 0, (z) => z.rect(-22, -138, 44, 138)); pawMark(g, 0, -62, 34, '#8a5528'); for (const s of [-1, 1]) line(g, '#8a5528', 6, (z) => { z.moveTo(s * 94, -34); z.lineTo(s * 94, -84); z.moveTo(s * 94 - 13, -70); z.lineTo(s * 94, -86); z.lineTo(s * 94 + 13, -70); });
    }
    if (lv === 1 && dog) {
      shape(g, lin(g, 0, -170, 0, 0, '#e2a15c', '#b8743a'), 6, poly([[-126, 0], [-126, -158], [0, -262], [126, -158], [126, 0]])); for (const y of [-40, -80, -120, -160]) line(g, 'rgba(90,45,20,0.4)', 4, (z) => { z.moveTo(-120, y); z.lineTo(120, y); });
      shape(g, '#3a1d2c', 5, (z) => { z.moveTo(-82, 0); z.lineTo(-82, -86); z.arc(0, -86, 82, Math.PI, 0); z.lineTo(82, 0); z.closePath(); }); champ(g, dog, 6, -70, cr, C); shape(g, 'rgba(40,20,10,0.35)', 0, ell(0, -4, 82, 9));
      for (const s of [-1, 1]) shape(g, lin(g, 0, -290, 0, -130, '#ff6a6a', '#c92f44'), 6, poly([[0, -300], [s * 166, -156], [s * 150, -128], [0, -258]])); bone(g, 0, -206, 27, '#fff6e6', 0, 4);
    }
    if (lv === 2) {
      const s0 = dog ? '#a9bbdc' : '#f0d3a4', s1 = dog ? '#7286b4' : '#c9985e'; line(g, INK, 16, (z) => { z.moveTo(-104, -160); z.lineTo(-104, -330); }); line(g, '#e8d6b0', 7, (z) => { z.moveTo(-104, -160); z.lineTo(-104, -330); }); shape(g, tc.c, 5, (z) => { z.moveTo(-104, -328); z.quadraticCurveTo(-154, -346, -204, -318); z.lineTo(-182, -290); z.lineTo(-204, -262); z.quadraticCurveTo(-150, -284, -104, -268); z.closePath(); }); emblem(g, dog, -150, -300, 19, '#ffffff');
      champ(g, dog, 0, -196, cr, C); shape(g, lin(g, -140, 0, 140, 0, s0, s1), 6, (z) => { z.moveTo(-138, 0); z.lineTo(-126, -112); z.lineTo(-146, -124); z.lineTo(-146, -176); for (const q of [-146, -62, 22, 106]) { z.lineTo(q, -176); z.lineTo(q + 42, -176); z.lineTo(q + 42, -148); if (q < 100) z.lineTo(q + 84, -148); } z.lineTo(148, -124); z.lineTo(126, -112); z.lineTo(138, 0); z.closePath(); });
      for (let i = 0; i < 9; i++) { const yy = -22 - 34 * Math.floor(i / 3), xx = -92 + 74 * (i % 3) + (Math.floor(i / 3) % 2) * 34; if (Math.abs(xx + 20) > 46 || yy < -84) shape(g, mix(s1, INK, 0.12), 0, rr(xx, yy, 42, 17, 6)); } shape(g, '#7a4a22', 6, (z) => { z.moveTo(-36, 0); z.lineTo(-36, -50); z.arc(0, -50, 36, Math.PI, 0); z.lineTo(36, 0); z.closePath(); }); for (const q of [-14, 10]) line(g, '#54301a', 4, (z) => { z.moveTo(q, -2); z.lineTo(q, -78); }); shape(g, '#ffd23a', 3, ell(22, -40, 6, 6));
    }
    if (lv === 3) {
      line(g, INK, 20, (z) => { z.moveTo(-92, -150); z.lineTo(-92, -346); }); line(g, '#a86f3c', 10, (z) => { z.moveTo(-92, -150); z.lineTo(-92, -346); }); shape(g, lin(g, -170, 0, -10, 0, '#ffffff', '#f0dfc0'), 6, (z) => { z.moveTo(-172, -334); z.lineTo(-14, -334); z.quadraticCurveTo(18, -268, -14, -202); z.lineTo(-172, -202); z.quadraticCurveTo(-140, -268, -172, -334); z.closePath(); }); g.save(); g.beginPath(); g.rect(-162, -328, 170, 122); g.clip(); g.fillStyle = tc.c; for (const q of [-310, -240]) g.fillRect(-170, q, 200, 26); g.restore();
      champ(g, dog, 34, -196, cr * 0.94, C); for (const s of [38, 118]) barrel(g, s, -74, 74 + s * 0.35, 40, -0.12, '#565f78', '#ffd23a');
      shape(g, lin(g, 0, -170, 0, -20, dog ? '#5f86c8' : '#c9793a', dog ? '#33518e' : '#8a4522'), 6, (z) => { z.moveTo(-184, -176); z.quadraticCurveTo(-60, -124, 150, -146); z.lineTo(206, -178); z.quadraticCurveTo(190, -46, 118, -26); z.lineTo(-124, -26); z.quadraticCurveTo(-178, -60, -184, -176); z.closePath(); }); line(g, '#ffd23a', 9, (z) => { z.moveTo(-176, -160); z.quadraticCurveTo(-60, -108, 150, -130); z.lineTo(194, -154); });
      for (const y of [-88, -58]) line(g, 'rgba(30,10,30,0.3)', 4, (z) => { z.moveTo(-160, y); z.quadraticCurveTo(0, y + 14, 168, y); }); for (const s of [-60, 26, 106]) { shape(g, '#2a1b2e', 5, rr(s - 21, -96, 42, 38, 6)); } barrel(g, 110, -76, 84, 34, -0.1, '#565f78', '#ffd23a'); wheel(g, -98, -28, 28, '#8a5528'); wheel(g, 88, -28, 28, '#8a5528');
    }
    if (lv === 4) {
      champ(g, dog, -14, -224, cr, C); barrel(g, 66, -138, 150, 50, -0.3, '#7c89a6', tc.c);
      if (!dog) { shape(g, lin(g, -124, 0, 124, 0, '#ffffff', '#dfe6f2', '#a9b4cc'), 6, (z) => { z.moveTo(-120, -168); z.ellipse(0, -168, 120, 19, 0, Math.PI, 0, true); z.lineTo(120, -62); z.lineTo(-120, -62); z.closePath(); }); shape(g, '#ff8a1f', 0, (z) => { z.moveTo(-119, -142); z.quadraticCurveTo(0, -116, 119, -142); z.lineTo(119, -78); z.lineTo(-119, -78); z.closePath(); }); u('TUNA', -8, -100, 46, '#ffffff'); }
      else { shape(g, lin(g, -130, 0, 130, 0, '#6fb8ff', '#2f7de8', '#1c4fae'), 6, poly([[-104, -168], [104, -168], [140, -62], [-140, -62]])); for (let i = 0; i < 7; i++) shape(g, i % 2 ? '#a8642e' : '#c98646', 4, ell(-84 + 28 * i, -172 - 5 * (i % 2), 19, 15)); u('WOOF', -4, -108, 46, '#ffffff'); }
      shape(g, '#3b3550', 6, rr(-170, -74, 340, 74, 37)); for (let i = 0; i < 12; i++) shape(g, '#5e5878', 0, rr(-150 + i * 26, -73, 14, 8, 3)); for (const q of [-124, -62, 0, 62, 124]) wheel(g, q, -36, 25, tc.hi);
    }
    if (lv === 5) {
      const m0 = '#eef3ff', m1 = '#8f9dc2'; for (const s of [-1, 1]) { shape(g, lin(g, s * 60 - 30, 0, s * 60 + 30, 0, m0, m1), 6, rr(s * 58 - 23, -86, 46, 62, 10)); shape(g, tc.c, 6, rr(s * 62 - 48, -34, 96, 34, 14)); }
      at(g, -112, -160, () => { shape(g, tc.c, 6, ell(0, 0, 36, 36)); shape(g, lin(g, -22, 0, 22, 0, m0, m1), 6, rr(-20, 14, 40, 72, 14)); shape(g, tc.hi, 6, ell(0, 98, 28, 26)); }, 1, 0.16);
      shape(g, lin(g, -100, 0, 110, 0, m0, '#c4cfea', m1), 7, (z) => { z.moveTo(-104, -196); z.lineTo(104, -196); z.lineTo(82, -74); z.lineTo(-82, -74); z.closePath(); }); shape(g, tc.c, 5, poly([[-104, -196], [104, -196], [98, -168], [-98, -168]])); glow(g, 0, -122, 74, tc.hi, 0.9); shape(g, INK, 0, ell(0, -122, 37, 37)); shape(g, tc.hi, 0, ell(0, -122, 30, 30)); emblem(g, dog, 0, -122, 20, '#ffffff', dog ? -0.4 : 0);
      champ(g, dog, 0, -244, cr * 0.84, C); glass(g, 0, -252, 96, tc.hi); shape(g, '#5e6a92', 6, rr(-84, -198, 168, 22, 11));
      at(g, 112, -164, () => { shape(g, tc.c, 6, ell(0, 0, 38, 38)); shape(g, lin(g, 0, -22, 0, 22, m0, m1), 6, rr(16, -21, 84, 42, 16)); if (dog) { shape(g, lin(g, 0, -40, 0, 40, '#ffe07a', '#e8a010'), 6, poly([[96, -40], [186, 0], [96, 40]])); for (const q of [118, 142]) line(g, '#a86a08', 5, (z) => { z.moveTo(q, -36 + (q - 96) * 0.44); z.lineTo(q + 9, 36 - (q - 86) * 0.44); }); } else { shape(g, tc.hi, 6, ell(112, 0, 33, 33)); for (const q of [-0.6, 0, 0.6]) at(g, 126 + 6 * Math.cos(q), 25 * q, () => shape(g, '#ffffff', 5, (z) => { z.moveTo(0, -11); z.quadraticCurveTo(46, -14, 60, 12); z.quadraticCurveTo(30, 8, 0, 11); z.closePath(); }), 1, q * 0.6); } }, 1, -0.2);
    }
    if (lv === 6) {
      const c0 = dog ? '#7fe0ff' : '#ffe27a', c1 = dog ? '#3a62f0' : '#ff8a1f', c2 = dog ? '#2a2a9c' : '#b8306a'; g.save(); const b = g.createLinearGradient(0, -90, 0, 0); b.addColorStop(0, c0 + 'c0'); b.addColorStop(1, c0 + '10'); g.fillStyle = b; g.beginPath(); g.moveTo(-70, -84); g.lineTo(70, -84); g.lineTo(132, 0); g.lineTo(-132, 0); g.fill(); g.restore(); glow(g, 0, -150, 280, c0, 0.55);
      if (dog) for (const s of [-1, 1]) shape(g, lin(g, 0, -300, 0, -140, c1, c2), 6, (z) => { z.moveTo(s * 66, -286); z.bezierCurveTo(s * 150, -330, s * 186, -210, s * 158, -168); z.bezierCurveTo(s * 128, -160, s * 104, -200, s * 84, -226); z.closePath(); });
      else for (const s of [-1, 1]) { shape(g, lin(g, 0, -340, 0, -220, c0, c1), 6, poly([[s * 24, -300], [s * 92, -346], [s * 108, -226]])); shape(g, '#ff9db4', 0, poly([[s * 50, -296], [s * 84, -320], [s * 92, -256]])); }
      champ(g, dog, 0, -192, cr * 0.84, C); glass(g, 0, -206, 104, c0); shape(g, lin(g, 0, -170, 0, -62, c0, c1, c2), 7, ell(0, -112, 192, 53)); shape(g, 'rgba(255,255,255,0.55)', 0, ell(-30, -142, 120, 9)); for (let i = 0; i < 7; i++) { const a = -0.9 + 0.3 * i, xx = 168 * Math.sin(a), yy = -112 + 30 * Math.cos(a); glow(g, xx, yy, 34, '#ffffff', 0.6); shape(g, i % 2 ? '#ffffff' : '#fff27a', 4, ell(xx, yy, 11, 11)); }
      barrel(g, 128, -138, 62, 36, -0.16, c1, '#ffffff'); shape(g, mix(c2, INK, 0.2), 6, ell(0, -78, 78, 17)); emblem(g, dog, 0, -112, 23, '#ffffff', 0, 4);
    }
    g.restore();
  }

  // ------------------------------------------------------------------ Welt
  function yard(g, night = 0) {
    g.fillStyle = lin(g, 0, 0, W, 0, [0, '#5e2430'], [0.5, '#24163a'], [1, '#1b3a80']); g.fillRect(0, 0, W, HH);
    g.fillStyle = lin(g, 0, 0, W, 0, [0, '#ffae5a'], [0.42, '#ffe9b8'], [0.58, '#d9f0ff'], [1, '#6db4ff']); g.fillRect(0, STRIP - 20, W, HH);
    g.save(); g.globalAlpha = 0.55; for (let i = 0; i < 9; i++) { const x = 120 + i * 214 + 60 * H(i, 3), y = 716 + 34 * H(i, 4), s = 0.7 + 0.5 * H(i, 5); for (const [a, b, q] of [[-46, 6, 26], [0, -8, 38], [44, 4, 28]]) puff(g, x + a * s, y + b * s, q * s, 0.8, '#ffffff'); } g.restore();
    for (let i = 0; i < 34; i++) { const x = i * 58 - 14, c = mix('#fff1dc', '#e8f3ff', i / 33); shape(g, lin(g, 0, 800, 0, 980, c, mix(c, '#8a6a80', 0.22)), 3.5, poly([[x, 980], [x, 828], [x + 21, 802], [x + 42, 828], [x + 42, 980]]), 'rgba(70,40,70,0.55)'); } for (const y of [856, 926]) shape(g, '#fffaf0', 3, rr(-10, y, W + 20, 17, 4), 'rgba(70,40,70,0.45)');
    shape(g, lin(g, 0, 950, 0, HH, [0, '#9be05c'], [0.4, '#6cc247'], [1, '#3f9440']), 0, (z) => { z.moveTo(0, 962); for (let x = 0; x <= W; x += 40) z.lineTo(x, 958 + 5 * Math.sin(x * 0.013)); z.lineTo(W, HH); z.lineTo(0, HH); z.closePath(); });
    g.save(); g.globalAlpha = 0.3; g.fillStyle = lin(g, 0, 0, W, 0, [0, '#ff8a1f'], [0.45, '#ff8a1f00'], [0.55, '#2f86f000'], [1, '#2f86f0']); g.fillRect(0, 950, W, 130); g.restore();
    for (let i = 0; i < 90; i++) { const x = W * H(i, 11), y = 968 + 100 * H(i, 12); line(g, i % 2 ? 'rgba(255,255,200,0.4)' : 'rgba(20,80,30,0.35)', 3, (z) => { z.moveTo(x, y); z.lineTo(x + 4, y - 13); z.moveTo(x + 7, y); z.lineTo(x + 14, y - 11); }); }
    if (night) { g.fillStyle = `rgba(30,10,70,${night})`; g.fillRect(0, STRIP - 20, W, HH); }
  }
  const N = 6, PW = 924, SW = PW / N, ROWS = [226, 320, 414, 508];
  /** Von außen nach innen: erst die Festung (liegt genau darunter), dann die Truppen (fallen auf die Wiese). */
  const SLOTS = [['heal', 'HEAL', '#3fc46a'], ['bomb', 'BOMB', '#ff4d6a'], ['evo', 'EVOLVE', '#ffcf2e'], ['t1', '+1', ''], ['t3', '+3', ''], ['t10', '+10', '']];
  const slotX = (id, dog) => { const i = SLOTS.findIndex((q) => q[0] === id); return px0(dog) + ((dog ? N - 1 - i : i) + 0.5) * SW; };
  const px0 = (dog) => (dog ? W - 24 - PW : 24), pegs = (dog) => { const out = []; ROWS.forEach((y, j) => { const off = j % 2 ? 0 : SW / 2; for (let i = j % 2 ? 1 : 0; i < N; i++) out.push([px0(dog) + off + i * SW, y]); }); return out; };
  /** Gerechnete Murmeln: sucht in kurzen Läufen das Bild, in dem gerade die Fächer a (Katzen) und b (Hunde) getroffen werden. */
  function marbles(a, b, seed0 = 1, every = 0.5) {
    let best = null; const xa = slotX(a, false), xb = slotX(b, true);
    for (let seed = seed0 * 20; seed < seed0 * 20 + 9; seed++) {
      const w = new T.World({ sub: 6, grav: 1250, bounce: 0.4, bounceMin: 60, drag: 0.03, y1: 720 }), who = [];
      for (const dog of [false, true]) { const x0 = px0(dog); for (const [x, y] of pegs(dog)) w.seg(x, y, x + 0.1, y, 14, { bounce: 0.42 }); for (const x of [x0 - 8, x0 + PW + 8]) w.seg(x, -500, x, 700, 8, { bounce: 0.4 }); for (let i = 1; i < N; i++) w.seg(x0 + i * SW, SLOT_Y + 6, x0 + i * SW, 700, 8, { bounce: 0.25 }); }
      let n = 0; for (let f = 0; f < 12 * 60; f++) {
        if (f >= n * every * 60) { for (const dog of [false, true]) { const k = 2 * n + (dog ? 1 : 0); w.marble(px0(dog) + PW * (0.1 + 0.8 * ((n * 0.382 + H(k, seed) * 0.3 + (dog ? 0.5 : 0)) % 1)), 40 - 60 * H(k, seed + 1), R, 0, 200 * (H(k, seed + 2) - 0.5), 120); who.push({ dog, i: (n + Math.floor(2 * H(k, seed + 3)) * 2) % 5 }); } n++; }
        w.step(1 / 60); if (f < 200 || f % 2) continue; let sc = 0; const bins = new Set(); let ha = 0, hb = 0;
        for (let i = 0; i < who.length; i++) { if (!w.on[i]) continue; const x = w.x[i], y = w.y[i], d = who[i].dog; if (y > 584 && y < 634) { if (Math.abs(x - (d ? xb : xa)) < SW / 2) d ? hb++ : ha++; else sc -= 3; } if (y > 160 && y < 570) bins.add((d ? 10 : 0) + Math.floor((y - 160) / 103)); if (y > TOP - 40 && y < 160) sc -= 0.7; }
        sc += bins.size + 6 * Math.min(1, ha) + 6 * Math.min(1, hb); if (!best || sc > best.sc) best = { sc, ms: who.map((q, i) => w.on[i] && { ...q, x: w.x[i], y: w.y[i], vx: w.vx[i], vy: w.vy[i], n: i }).filter(Boolean) };
      }
    }
    return best.ms;
  }
  function icon(g, id, x, y, r, dog) {
    if (id === 'heal') { shape(g, '#ffffff', 0, rr(x - r * 0.24, y - r * 0.76, r * 0.48, r * 1.52, r * 0.1)); shape(g, '#ffffff', 0, rr(x - r * 0.76, y - r * 0.24, r * 1.52, r * 0.48, r * 0.1)); }
    if (id === 'evo') star(g, x, y, r, '#ffffff', 3); if (id === 'bomb') dog ? bone(g, x, y, r * 0.95, '#ffffff', -0.6, 3) : yarn(g, x, y, r * 0.86, '#ff9ac0');
  }
  function board(g, dog, ms, lit = []) {
    const t = team(dog), x0 = px0(dog); shape(g, lin(g, 0, 60, 0, STRIP, t.hi, t.c), 6, rr(x0 - 16, TOP - 14, PW + 32, STRIP - TOP + 14, 24)); shape(g, lin(g, 0, 90, 0, STRIP, t.f0, t.f1), 5, rr(x0, TOP, PW, STRIP - TOP, 16));
    g.save(); g.beginPath(); g.roundRect(x0, TOP, PW, STRIP - TOP, 16); g.clip(); g.globalAlpha = 0.1; for (let i = 0; i < 26; i++) { const x = x0 + (i % 7) * 142 + (Math.floor(i / 7) % 2) * 70, y = 150 + Math.floor(i / 7) * 122; dog ? bone(g, x, y, 25, '#ffffff', -0.6) : pawMark(g, x, y, 25, '#ffffff', 0.3); } g.globalAlpha = 1;
    g.fillStyle = lin(g, 0, TOP, 0, TOP + 80, 'rgba(20,5,40,0.55)', 'rgba(20,5,40,0)'); g.fillRect(x0, TOP, PW, 80);
    for (let i = 0; i < N; i++) { const s = SLOTS[dog ? N - 1 - i : i], c = s[2] || t.c, on = lit.includes(s[0]); g.fillStyle = lin(g, 0, SLOT_Y - (on ? 190 : 70), 0, STRIP, c + '00', c + (on ? 'e0' : '90')); g.fillRect(x0 + i * SW, SLOT_Y - 190, SW, 260); } g.restore();
    for (const [x, y] of pegs(dog)) { shape(g, 'rgba(10,0,30,0.35)', 0, ell(x + 3, y + 7, 16, 15)); shape(g, lin(g, 0, y - 14, 0, y + 14, '#ffffff', dog ? '#b9d6ff' : '#ffdcae'), 3, ell(x, y, 13, 13)); shape(g, dog ? '#5a86d8' : '#d8763a', 0, ell(x, y + 1, 4.5, 4.5)); }
    for (let i = 1; i < N; i++) shape(g, lin(g, 0, SLOT_Y, 0, STRIP, '#ffffff', t.hi), 4, rr(x0 + i * SW - 8, SLOT_Y, 16, STRIP - SLOT_Y, 8));
    g.save(); g.beginPath(); g.rect(x0 - 4, TOP + 2, PW + 8, STRIP - TOP); g.clip();
    for (const m of ms) {
      if (m.dog !== dog) continue; glow(g, m.x, m.y, R * 1.7, '#ffffff', 0.3); const v = Math.hypot(m.vx, m.vy); if (v > 330) for (const s of [-0.5, 0, 0.5]) { const ux = m.vx / v, uy = m.vy / v; line(g, 'rgba(255,255,255,0.35)', 6, (z) => { z.moveTo(m.x - ux * R * 1.2 - uy * s * R, m.y - uy * R * 1.2 + ux * s * R); z.lineTo(m.x - ux * R * 1.9 - uy * s * R, m.y - uy * R * 1.9 + ux * s * R); }); }
      crit(g, { x: m.x, y: m.y, r: R * 0.98, M: (dog ? DOGS : CATS)[m.i], dog, id: m.n, look: [clamp(m.vx / 300, -1, 1), clamp(m.vy / 400, -1, 1)], mouth: v > 380 ? 'open' : m.n % 3 ? 'line' : 'happy', rot: clamp(m.vx / 900, -0.35, 0.35), t: 0.7 + m.n });
    }
    g.restore();
    for (let i = 0; i < N; i++) { const s = SLOTS[dog ? N - 1 - i : i], c = s[2] || t.c, x = x0 + (i + 0.5) * SW, on = lit.includes(s[0]), big = s[0][0] === 't'; shape(g, lin(g, 0, SLOT_Y + 32, 0, STRIP + 12, mix(c, '#ffffff', on ? 0.75 : 0.3), c), 5, rr(x - SW / 2 + 9, SLOT_Y + 34, SW - 18, 48, 14)); if (big) text(g, s[1], x, SLOT_Y + 57, 46, { lw: 10 }); else { const w = s[0] === 'evo' ? 24 : 24; icon(g, s[0], x - 46, SLOT_Y + 58, w * 0.76, dog); text(g, s[1], x + 18, SLOT_Y + 57, 28, { lw: 7, max: 88 }); } }
  }
  /** Kopfzeile: Leben, Stufe, sechs Punkte bis zur letzten Stufe. */
  function head(g, dog, hp, lv, xp = 0.4) {
    const t = team(dog), s = dog ? -1 : 1, X = (v) => (dog ? W - v : v); if (!dog) { g.fillStyle = lin(g, 0, 0, W, 0, [0, '#5e2430'], [0.5, '#24163a'], [1, '#1b3a80']); g.fillRect(0, 0, W, TOP - 12); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, TOP - 18, W, 6); } const bx = 142, bw = 700, k = hp / 1000, low = k < 0.25; shape(g, 'rgba(10,0,30,0.35)', 0, rr(dog ? W - bx - bw : bx, 14, bw, 54, 24)); shape(g, '#2a1838', 6, rr(dog ? W - bx - bw : bx, 9, bw, 52, 24)); const w = Math.max(40, (bw - 12) * k), c = low ? '#ff3b4e' : t.c; shape(g, lin(g, 0, 18, 0, 66, mix(c, '#ffffff', 0.5), c, mix(c, INK, 0.15)), 0, rr(dog ? W - bx - 6 - w : bx + 6, 14, w, 42, 20)); shape(g, 'rgba(255,255,255,0.4)', 0, rr(dog ? W - bx - w + 8 : bx + 20, 19, Math.max(10, w - 28), 9, 4));
    text(g, t.name, X(bx + 34), 35, 44, { align: dog ? 'right' : 'left', lw: 11, sp: 2 }); text(g, fmt(hp), X(bx + bw - 30), 35, 42, { align: dog ? 'left' : 'right', lw: 11 });
    star(g, X(74), 54, 66, '#ffffff', 5, 0, 12, 0.86); star(g, X(74), 54, 57, t.c, 0, 0, 12, 0.88); text(g, 'LV', X(74), 32, 24, { lw: 6 }); text(g, String(lv), X(74), 66, 58, { lw: 12, col: '#fff27a' });
    for (let i = 0; i < 6; i++) { const x = X(bx + 44 + i * 40), y = 80; shape(g, i < lv ? '#ffd23a' : '#4a3560', 4, ell(x, y, 12, 12)); if (i < lv) star(g, x, y, 8, '#ffffff'); else if (i === lv && xp > 0) { g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 10, -Math.PI / 2, -Math.PI / 2 + TAU * xp * s, dog); g.fill(); } }
  }
  function vs(g) { shape(g, '#ffffff', 6, ell(SEAM, 56, 48, 48)); shape(g, '#2a1838', 0, ell(SEAM, 56, 42, 42)); text(g, 'VS', SEAM, 54, 44, { lw: 0, col: '#fff27a' }); }

  // ------------------------------------------------------------------ Wirkungen
  function shot(g, x0, y0, x1, y1, h, q, dog, r = 34) {
    const P = (k) => [lerp(x0, x1, k), lerp(y0, y1, k) - 4 * h * k * (1 - k)]; for (let i = 14; i > 0; i--) { const k = q - i * 0.022; if (k < 0) continue; const [x, y] = P(k); puff(g, x, y, r * (0.8 - i * 0.045), 0.5 - i * 0.03, dog ? '#dff0ff' : '#ffe3c4'); } const [x, y] = P(q); if (dog) bone(g, x, y, r * 1.1, '#fff6e6', 0.8, 5); else yarn(g, x, y, r, '#ff5f9a');
  }
  function laser(g, x0, y0, x1, y1, col, w = 26) { for (const [k, c, a] of [[2.4, col, 0.25], [1.5, col, 0.5], [0.9, col, 1], [0.4, '#ffffff', 1]]) { g.save(); g.globalAlpha = a; line(g, c, w * k, (z) => { z.moveTo(x0, y0); z.lineTo(x1, y1); }); g.restore(); } }
  function boom(g, x, y, r, seed = 1) { glow(g, x, y, r * 2, '#ffd23a', 0.8); burst(g, x, y, r * 1.2, '#ff5a2a', 13, seed); burst(g, x, y, r * 0.86, '#ffb52e', 12, seed + 3, 0); burst(g, x, y, r * 0.5, '#fff6b8', 10, seed + 5, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + seed, d = r * (1.25 + 0.4 * H(i, seed)); shape(g, i % 2 ? '#ffd23a' : '#ffffff', 3, ell(x + d * Math.cos(a), y + d * Math.sin(a), r * 0.08, r * 0.08)); } }
  function brawl(g, x, y, r, seed = 1, lv = [1, 1]) {
    const P = (n, a0, a1, k, q) => Array.from({ length: n }, (_, i) => { const a = lerp(a0, a1, i / (n - 1)); return [x + r * k * Math.cos(a), y + r * k * 0.6 * Math.sin(a), r * (q + 0.12 * H(i, seed + k * 10))]; });
    const cloud = (L, c) => { for (const w of [5, 0]) for (const [a, b, q] of L) shape(g, c, w, ell(a, b, q, q)); };
    cloud(P(8, Math.PI * 0.96, Math.PI * 2.04, 1.2, 0.3), '#f3dfbd'); shape(g, '#f3dfbd', 0, ell(x, y - r * 0.1, r * 1.1, r * 0.7));
    for (const [dx, dy, dog, i, rot, m] of [[-0.42, -0.62, true, 2, -0.35, ''], [0.46, -0.66, false, 0, 0.35, ''], [-1.0, -0.12, false, 1, 0.35, 'hit'], [1.02, -0.1, true, 0, -0.35, 'hit'], [0.02, -0.18, true, 1, 0.2, 'hit']]) trooper(g, { x: x + dx * r, y: y + dy * r + 34, dog, i, lv: lv[dog ? 1 : 0], r: 37, rot, mood: m, mouth: m ? 'open' : 'grit', noShadow: true });
    cloud(P(8, -0.1, Math.PI * 1.1, 1.02, 0.31), '#fff4dc'); shape(g, '#fff4dc', 0, ell(x, y + r * 0.34, r * 0.98, r * 0.4)); for (let i = 0; i < 4; i++) line(g, 'rgba(190,140,100,0.6)', 6, (z) => z.arc(x + r * (i * 0.42 - 0.62), y + r * (0.3 + 0.16 * (i % 2)), r * 0.17, 3 + i, 5.4 + i)); for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.06 + 0.176 * i); star(g, x + r * 1.75 * Math.cos(a), y + r * 1.45 * Math.sin(a), r * (0.14 + 0.08 * H(i, seed + 9)), i % 2 ? '#ffd23a' : '#ffffff', 4, i); }
  }
  function drop(g, x, y, dog, i, lv) { for (const s of [-24, 0, 24]) line(g, 'rgba(255,255,255,0.85)', 7, (z) => { z.moveTo(x + s, y - 122 + Math.abs(s) * 0.5); z.lineTo(x + s, y - 92 + Math.abs(s) * 0.5); }); trooper(g, { x, y, dog, i, lv, noShadow: true, mouth: 'happy', r: 32 }); }
  function confetti(g, n, seed, free) { for (let i = 0; i < n; i++) { const x = W * H(i, seed), y = HH * H(i, seed + 1), c = A.PAL[i % 8]; if (free(x, y)) continue; at(g, x, y, () => shape(g, c, 0, i % 3 ? rr(-8, -5, 16, 10, 2) : ell(0, 0, 7, 5)), 1, TAU * H(i, seed + 2)); } }
  const title = (g, s, y, size, col, o = {}) => text(g, s, o.x || SEAM, y, size, { col, lw: size * 0.24, sp: 2, max: 1780, ...o });
  function vignette(g, a = 0.3) { const c = g.createRadialGradient(SEAM, 540, 620, SEAM, 540, 1180); c.addColorStop(0, 'rgba(20,5,45,0)'); c.addColorStop(1, `rgba(20,5,45,${a})`); g.fillStyle = c; g.fillRect(0, 0, W, HH); }
  /** Sauger: der gemeinsame Feind. Gegner beider Seiten. */
  function vacuum(g, x, y, k = 1) {
    at(g, x, y, () => {
      shape(g, 'rgba(25,35,20,0.35)', 0, ell(20, 2, 210, 18)); line(g, INK, 62, (z) => { z.moveTo(60, -250); z.bezierCurveTo(-110, -390, -290, -270, -232, -96); }); line(g, '#6a6488', 46, (z) => { z.moveTo(60, -250); z.bezierCurveTo(-110, -390, -290, -270, -232, -96); }); for (let i = 0; i < 15; i++) { const q = 0.06 + i * 0.062, b = 1 - q, X = b * b * b * 60 + 3 * b * b * q * -110 + 3 * b * q * q * -290 + q * q * q * -232, Y = b * b * b * -250 + 3 * b * b * q * -390 + 3 * b * q * q * -270 + q * q * q * -96; shape(g, 'rgba(255,255,255,0.22)', 0, ell(X, Y - 8, 8, 13, q * 2)); }
      shape(g, lin(g, 0, -100, 0, -20, '#8d86b0', '#4a4468'), 6, poly([[-262, -104], [-200, -104], [-152, -22], [-322, -22]])); shape(g, '#ff4d5e', 6, rr(-334, -32, 194, 26, 12)); shape(g, '#1a0f26', 0, rr(-322, -14, 170, 13, 6));
      shape(g, lin(g, -90, 0, 210, 0, '#ff7a86', '#e8344a', '#9c1c3a'), 7, (z) => { z.moveTo(-88, -40); z.bezierCurveTo(-110, -250, -10, -312, 70, -312); z.bezierCurveTo(170, -312, 236, -230, 218, -40); z.closePath(); }); shape(g, '#ffffff', 0, ell(-6, -240, 32, 13, -0.7)); shape(g, '#2a1838', 6, rr(-96, -66, 322, 44, 20)); wheel(g, -40, -26, 28, '#ffd23a'); wheel(g, 166, -26, 28, '#ffd23a');
      for (const s of [0, 1]) { const X = 18 + s * 92; shape(g, '#ffffff', 6, ell(X, -196, 36, 42)); shape(g, '#ff2a3a', 0, ell(X - 11, -188, 17, 20)); shape(g, INK, 0, ell(X - 13, -187, 8, 13)); line(g, INK, 14, (z) => { z.moveTo(X + (s ? 42 : -42), -256); z.lineTo(X + (s ? -26 : 26), -226); }); } shape(g, INK, 0, (z) => { z.moveTo(-24, -128); z.quadraticCurveTo(64, -92, 152, -128); z.quadraticCurveTo(64, -44, -24, -128); z.closePath(); }); for (let i = 0; i < 5; i++) shape(g, '#ffffff', 0, poly([[2 + i * 26, -120 + (i === 2 ? 8 : i % 4 ? 5 : 0)], [24 + i * 26, -118 + (i === 2 ? 8 : i % 4 ? 5 : 0)], [13 + i * 26, -98]]));
    }, k);
  }
  const line2 = (g, x0, n, dx, o) => { for (let i = 0; i < n; i++) trooper(g, { x: x0 + i * dx + 16 * (H(i, x0) - 0.5), y: GROUND + (i % 2 ? 30 : -4), i: i + (o.s || 0), hop: 18 * H(i, x0 + 5), ...o }); };

  // ------------------------------------------------------------------ Bilder
  const SCENES = {
    /** 0:00 Vorgriff auf den Endkampf. */
    hook(g) {
      yard(g, 0.34); fort(g, 236, false, 6, { k: 0.97 }); fort(g, 1684, true, 6, { k: 0.97 }); line2(g, 470, 5, 66, { dog: false, lv: 6 }); line2(g, 1190, 5, 66, { dog: true, lv: 6, s: 1 });
      laser(g, 452, 872, 950, 862, '#ff8a1f', 30); laser(g, 1468, 872, 970, 862, '#35a0ff', 30); boom(g, 960, 862, 124, 4); boom(g, 1452, 780, 46, 7); boom(g, 470, 790, 40, 9); shot(g, 420, 800, 1700, 790, 74, 0.72, false, 38); shot(g, 1500, 800, 220, 790, 64, 0.72, true, 34);
      vignette(g, 0.4); const ms = marbles('t10', 'bomb', 1, 0.4); board(g, false, ms, ['t10']); board(g, true, ms, ['bomb']); head(g, false, 212, 6, 0); head(g, true, 187, 6, 0); vs(g); title(g, 'CATS OR DOGS?', 300, 196, '#ffffff'); title(g, 'PICK YOUR SIDE!', 470, 104, '#fff27a');
    },
    /** 0:20 Beginn: Pappkarton gegen Hundehütte. */
    start(g) {
      yard(g); fort(g, 200, false, 1); fort(g, 1720, true, 1); [-58, 0, 58].forEach((d, i) => drop(g, slotX('t3', false) + d, 836 + (i % 2) * 44, false, i, 1)); drop(g, slotX('t1', true), 846, true, 0, 1);
      trooper(g, { x: 432, y: GROUND + 22, i: 3, hop: 12 }); trooper(g, { x: 618, y: GROUND + 26, i: 4, hop: 4 }); trooper(g, { x: 1236, y: GROUND + 24, i: 3, dog: true, hop: 6 }); trooper(g, { x: 1496, y: GROUND + 4, i: 1, dog: true, hop: 14 }); brawl(g, 962, 980, 92, 3);
      const ms = marbles('t3', 't1', 2, 0.55); board(g, false, ms, ['t3']); board(g, true, ms, ['t1']); head(g, false, 1000, 1, 0.55); head(g, true, 985, 1, 0.3); vs(g);
    },
    /** Entwicklung: Katzen werden Piraten, Hunde sind noch Ritter. */
    evolve(g) {
      yard(g); rays(g, 246, 860, 640, 'rgba(255,226,90,0.95)', 18, 0.1); glow(g, 246, 860, 380, '#fff27a', 0.8); fort(g, 246, false, 3, { mouth: 'happy' }); fort(g, 1696, true, 2, { mood: 'fear', mouth: 'open' });
      line2(g, 560, 4, 78, { dog: false, lv: 3 }); line2(g, 1230, 4, 78, { dog: true, lv: 2, s: 1 }); brawl(g, 1024, 976, 96, 8, [3, 2]); shot(g, 400, 930, 1690, 850, 130, 0.58, false, 36); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; star(g, 246 + 232 * Math.cos(a), 850 + 168 * Math.sin(a), 10 + 12 * H(i, 63), '#fff27a', 3, i); }
      const ms = marbles('evo', 't3', 3); board(g, false, ms, ['evo']); board(g, true, ms, ['t3']); head(g, false, 742, 3, 0.05); head(g, true, 655, 2, 0.8); vs(g); title(g, 'CATS EVOLVE!', 300, 170, '#ffb03a'); title(g, 'LV 3: PIRATES', 440, 92, '#ffffff');
    },
    /** Ereignis: Beide Seiten fliehen vor dem Staubsauger. */
    event(g) {
      yard(g); fort(g, 214, false, 4, { mood: 'fear', mouth: 'open', k: 0.96 }); fort(g, 1712, true, 5, { mood: 'fear', mouth: 'open' });
      const nx = 736, ny = 1000; for (let i = 0; i < 6; i++) line(g, `rgba(255,255,255,${0.75 - i * 0.09})`, 6, (z) => z.ellipse(nx - 30 - i * 27, ny - 8 - i * 5, 11 + i * 5, 24 + i * 15, -0.15, -1.9, 1.5)); trooper(g, { x: 640, y: 1012, i: 1, lv: 4, mood: 'fear', mouth: 'open', rot: 0.9, noShadow: true, r: 32, look: [1, 0.4] }); trooper(g, { x: 556, y: 950, i: 0, lv: 5, dog: true, mood: 'fear', mouth: 'open', rot: -0.7, noShadow: true, r: 38 }); trooper(g, { x: 462, y: 1040, i: 2, lv: 4, mood: 'fear', mouth: 'open', rot: 0.4, hop: 26, r: 38, look: [1, 0] });
      vacuum(g, 1000, 1034, 0.98); for (const [x, i, dog, h] of [[1312, 1, true, 30], [1400, 3, true, 8], [1484, 0, true, 34], [1262, 4, false, 2]]) trooper(g, { x, y: GROUND + (i % 2 ? 26 : 0), i, lv: dog ? 5 : 4, dog, mood: 'fear', mouth: 'open', hop: h, rot: 0.2, r: 38, look: [dog ? 1 : -1, 0] });
      const ms = marbles('heal', 'evo', 4); board(g, false, ms, ['heal']); board(g, true, ms, ['evo']); head(g, false, 468, 4, 0.6); head(g, true, 512, 5, 0.15); vs(g); title(g, 'VACUUM!', 290, 210, '#ff5a6a'); title(g, 'EVERYBODY RUN!', 450, 96, '#ffffff');
    },
    /** Letzte Chance: PIP hat fast nichts mehr, da fällt eine Murmel in +10. */
    last(g) {
      yard(g, 0.3); fort(g, 236, false, 6, { k: 0.97 }); fort(g, 1690, true, 6, { rot: 0.1, k: 0.97, mood: 'fear', mouth: 'open' }); for (let i = 0; i < 9; i++) puff(g, 1650 + 24 * i * (i % 2 ? 1 : -0.6), 790 - 12 * i, 22 + 5 * i, 0.4, '#54476a'); laser(g, 452, 872, 1560, 900, '#ff8a1f', 22); boom(g, 1590, 902, 62, 3);
      line2(g, 480, 6, 74, { dog: false, lv: 6 }); line2(g, 1400, 1, 72, { dog: true, lv: 6, s: 1 }); for (let i = 0; i < 10; i++) drop(g, slotX('t10', true) - 60 + (i % 5) * 72 + 34 * Math.floor(i / 5), 832 + 104 * Math.floor(i / 5) + 30 * (i % 2), true, i, 6);
      vignette(g, 0.4); const ms = marbles('t3', 't10', 5, 0.4); board(g, false, ms, ['t3']); board(g, true, ms, ['t10']); head(g, false, 634, 6, 0); head(g, true, 38, 6, 0); vs(g); title(g, 'LAST CHANCE!', 290, 176, '#ff5a6a'); title(g, '+10 PUPPIES!', 440, 104, '#8fd0ff');
    },
    /** Schluss: Sieger feiern, rechts ruhige Fläche für zwei Endkarten. */
    win(g) {
      g.fillStyle = lin(g, 0, 0, W, HH, '#ffc46b', '#ff8a1f'); g.fillRect(0, 0, W, HH); rays(g, 560, 560, 1300, 'rgba(255,246,190,0.75)', 22, 0.06); shape(g, lin(g, 0, 860, 0, HH, '#9be05c', '#3f9440'), 0, (z) => { z.moveTo(0, 900); z.quadraticCurveTo(700, 850, W, 912); z.lineTo(W, HH); z.lineTo(0, HH); z.closePath(); });
      for (let i = 0; i < 8; i++) trooper(g, { x: 74 + i * 118, y: 924 + (i % 2) * 14, i, lv: 1 + (i % 6), mood: 'win', mouth: 'happy', hop: 40 * H(i, 91), bare: true, r: 42 }); at(g, 560, 660, () => { shape(g, 'rgba(25,35,20,0.3)', 0, ell(0, 262, 250, 24)); crit(g, { x: 0, y: 0, r: 226, M: CHONK, dog: false, mood: 'win', mouth: 'happy', id: 0 }); hat(g, 6, 226, false); });
      at(g, 1068, 968, () => { crit(g, { x: 0, y: 0, r: 72, M: PIP, dog: true, mood: 'sad', mouth: 'sad', id: 5, sad: 1, look: [-0.6, -0.3], feet: true }); g.save(); g.translate(-104, -6); shape(g, '#7a4a22', 4, rr(-5, -112, 11, 160, 4)); shape(g, '#ffffff', 5, rr(-104, -196, 208, 92, 10)); g.restore(); text(g, 'REMATCH?', -104, -158, 38, { lw: 0, col: INK, max: 190 }); });
      confetti(g, 210, 71, (x, y) => Math.hypot(x - 560, y - 640) < 300 || (x > 1200 && y > 200)); title(g, 'CATS WIN!', 146, 190, '#ffffff', { x: 560, max: 1000 });
      for (const y of [214, 604]) { shape(g, 'rgba(60,15,10,0.25)', 0, rr(1216, y + 12, 620, 350, 26)); shape(g, 'rgba(255,248,230,0.94)', 7, rr(1216, y, 620, 350, 26)); g.save(); g.globalAlpha = 0.16; pawMark(g, 1526, y + 184, 84, '#a8361f'); g.restore(); } title(g, 'WHO FIGHTS NEXT?', 128, 70, '#fff27a', { x: 1526, max: 640 });
    },
    /** Alle Stufen beider Seiten (kein Videobild, nur zum Beurteilen). */
    stages(g) {
      const L = ['LV 1', 'LV 2', 'LV 3', 'LV 4', 'LV 5', 'LV 6'], Q = [['BOX', 'KNIGHT', 'PIRATE', 'TUNA TANK', 'ROBOT', 'SPACE KING'], ['KENNEL', 'KNIGHT', 'PIRATE', 'BOWL TANK', 'ROBOT', 'SPACE KING']];
      for (const dog of [false, true]) { const y0 = dog ? 540 : 0, t = team(dog); g.fillStyle = lin(g, 0, y0, 0, y0 + 540, t.hi, t.c); g.fillRect(0, y0, W, 540); g.fillStyle = 'rgba(255,255,255,0.2)'; for (let i = 0; i < 6; i += 2) g.fillRect(i * 320, y0, 320, 540); shape(g, dog ? '#2c5fb8' : '#c25a1a', 0, (z) => z.rect(0, y0 + 452, W, 88)); for (let i = 0; i < 6; i++) { const x = 160 + i * 320; fort(g, x - (dog ? -26 : 26), dog, i + 1, { y: y0 + 460, k: 0.79 }); trooper(g, { x: x + (dog ? -114 : 114), y: y0 + 480, dog, i, lv: i + 1, r: 31 }); text(g, L[i], x, y0 + 72, 74, { col: '#fff27a', lw: 17 }); text(g, Q[dog ? 1 : 0][i], x, y0 + 506, 38, { lw: 9, max: 300 }); } }
    },
    /** Vorschlag für das Vorschaubild auf YouTube. */
    thumb(g) {
      g.fillStyle = lin(g, 0, 0, 0, HH, '#ffc46b', '#ff7a1a'); g.fillRect(0, 0, W, HH); g.save(); g.beginPath(); g.moveTo(1050, 0); g.lineTo(W, 0); g.lineTo(W, HH); g.lineTo(870, HH); g.closePath(); g.fillStyle = lin(g, 0, 0, 0, HH, '#8fd0ff', '#1f6ae0'); g.fill(); g.restore(); rays(g, 470, 560, 900, 'rgba(255,246,190,0.6)', 18, 0.1); g.save(); g.beginPath(); g.moveTo(1050, 0); g.lineTo(W, 0); g.lineTo(W, HH); g.lineTo(870, HH); g.closePath(); g.clip(); rays(g, 1450, 560, 900, 'rgba(220,244,255,0.6)', 18, 0.2); g.restore();
      line(g, INK, 44, (z) => { z.moveTo(1060, -20); z.lineTo(950, 420); z.lineTo(1010, 440); z.lineTo(860, 1100); }); line(g, '#fff27a', 24, (z) => { z.moveTo(1060, -20); z.lineTo(950, 420); z.lineTo(1010, 440); z.lineTo(860, 1100); });
      at(g, 470, 640, () => { crit(g, { x: 0, y: 0, r: 330, M: CHONK, dog: false, brow: 1, mouth: 'grit', look: [0.8, 0], id: 0 }); hat(g, 3, 330, false); }); at(g, 1450, 630, () => { crit(g, { x: 0, y: 0, r: 290, M: PIP, dog: true, brow: 1, mouth: 'grit', look: [0.8, 0], id: 5 }); hat(g, 2, 290, true); }, -1, 0, 1); boom(g, 948, 520, 120, 6); text(g, 'VS', 948, 520, 150, { lw: 40, col: '#ffffff' }); text(g, 'LV 3', 210, 980, 150, { lw: 38, col: '#fff27a', rot: -0.06 }); text(g, 'LV 2', 1170, 975, 150, { lw: 38, col: '#fff27a', rot: 0.06 });
    },
  };
  function render(id, k = 1) { EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); const cv = document.createElement('canvas'); cv.width = W * k; cv.height = HH * k; const g = cv.getContext('2d'); g._k = k; g.setTransform(k, 0, 0, k, 0, 0); SCENES[id](g); return cv; }
  global.CatsDogsVorschau = { render, ids: Object.keys(SCENES) };
})(typeof window !== 'undefined' ? window : globalThis);
