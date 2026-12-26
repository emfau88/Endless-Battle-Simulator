/* CATS VS DOGS · Vorschau (R56), die gestellten Bilder. Zeichenteile: src/scenarios/catsdogs/. Murmeln gerechnet, alles andere gestellt. */
(function (global) {
  'use strict';
  const D = global.EBS.CatsDogs.Draw, { W, HH, GROUND, TAU, INK, SEAM, H, mix, shape, ell, rr, poly, lin, rad, text, CAT, DOG, CATS, DOGS, BEAN, BISCUIT, CHONK, PIP, team, crit, at, line, clip, add, blurred, glow, lit, shadow, bone, fish, star, rays, big, puff, cloud, sparks, boom, beam, shot, hat, glass, scarf, trooper, tag, dust, brawl, drop, fort, wheel, metal, pawMark, slotX } = D;
  /** Rahmen eines Spielbildes: Welt, Schlacht, Bretter, Kopfzeile, Vordergrund, Licht. */
  function game(g, world, o, battle, after) {
    D.Troop.L = D.LIGHT[world]; D.WORLDS[world][0](g); if (o.dark) { g.fillStyle = `rgba(14,4,46,${o.dark})`; g.fillRect(0, D.STRIP, W, HH); } battle(g); D.WORLDS[world][1](g);
    const ms = D.marbles(world, o.a, o.b, o.seed, o.every || 0.5); D.board(g, false, ms, [o.a], world); D.board(g, true, ms, [o.b], world); D.head(g, false, ...o.cats); D.head(g, true, ...o.dogs); D.finish(g, o.grade || {}); if (after) after(g);
  }
  const row = (g, dog, xs, lv, o = {}) => xs.map(([x, y, i, h]) => ({ x, y: GROUND + y, i, hop: h || 0, dog, lv, ...o })).sort((a, b) => a.y - b.y).forEach((q) => { if (q.hop < 6) dust(g, q.x + (dog ? 34 : -34), q.y, 16, 4, q.x); trooper(g, q); });

  const { vacuum, confetti } = D;

  const endfight = (g) => {
    fort(g, 268, false, 6, { dm: 0.34 }); fort(g, 1652, true, 6, { dm: 0.34 }); row(g, false, [[560, 2, 0, 20], [650, 44, 1, 0], [716, -26, 2, 26]], 6); row(g, true, [[1364, 2, 1, 14], [1276, 46, 2, 0], [1206, -26, 3, 30]], 6);
    beam(g, 580, 796, 940, 812, '#ff8a1f', 24); beam(g, 1340, 796, 980, 812, '#35a0ff', 24); boom(g, 960, 816, 116, 4, { smoke: '#6a5a9a', bits: '#cfc0ff' }); shot(g, 470, 700, 1660, 700, 34, 0.74, false, 34);
  };
  const FIN = { seed: 2, every: 0.42, a: 't10', b: 'bomb', cats: [212, 6, 0, 268], dogs: [187, 6, 0, 240] };
  const SCENES = {
    /** 0:00 Nur der Einschlag, keine Schrift. */
    hook(g) { game(g, 'moon', FIN, endfight); },
    /** 0:01 Die Frage, klein und zwischen den Festungen. */
    frage(g) { game(g, 'moon', FIN, (q) => { endfight(q); q.fillStyle = rad(q, 960, 800, 200, 900, 'rgba(14,4,46,0.1)', 'rgba(14,4,46,0.5)'); q.fillRect(0, D.STRIP, W, HH); }, (q) => { big(q, 'CATS OR DOGS?', SEAM, 566, 88, { b: '#ffe08a', max: 760 }); big(q, 'PICK YOUR SIDE!', SEAM, 646, 50, { a: '#fff27a', b: '#ffb01f', max: 640 }); }); },
    /** 0:10 Beginn im Garten: Karton gegen Hundehütte, die zwei Helden stehen sich gegenüber. */
    start(g) {
      game(g, 'yard', { seed: 3, a: 't3', b: 't1', cats: [1000, 1, 0.55], dogs: [985, 1, 0.3, 1000] }, () => {
        fort(g, 262, false, 1); fort(g, 1652, true, 1); [[-76, 716, 0], [4, 792, 1], [82, 706, 2]].forEach(([d, y, i]) => drop(g, slotX('t3', false) + d, y + 20, false, i, 1)); drop(g, slotX('t1', true), 770, true, 0, 1); row(g, false, [[566, 34, 3, 10], [676, -22, 1, 0]], 1); row(g, true, [[1322, -24, 2, 0], [1384, 36, 1, 12]], 1);
        dust(g, 800, GROUND + 30, 22, 5, 3); dust(g, 1120, GROUND + 30, 22, 5, 4); trooper(g, { x: 866, y: GROUND + 24, dog: false, M: BEAN, lv: 1, r: 58, tag: 'BEAN', mouth: 'grit' }); trooper(g, { x: 1054, y: GROUND + 24, dog: true, M: BISCUIT, lv: 1, r: 58, tag: 'BISCUIT', mouth: 'grit' });
      });
    },
    /** Stufe 3 mit eigener Attacke: Kanonensalve, die Burg verliert einen Turm. */
    evolve(g) {
      game(g, 'yard', { seed: 5, a: 'evo', b: 't3', cats: [742, 3, 0.05], dogs: [455, 2, 0.8, 655] }, () => {
        rays(g, 262, 830, 760, 'rgba(255,232,120,0.6)', 20, 0.1); glow(g, 262, 830, 420, '#ffc21f', 0.3); fort(g, 268, false, 3, { mouth: 'happy' }); fort(g, 1650, true, 2, { mood: 'fear', mouth: 'open', dm: 0.8 });
        for (const [x, y] of [[520, 880], [545, 918]]) cloud(g, x, y, 34, 24, 8, 20, x, '#fff6ea', '#a898a8', 1, 4.5); shot(g, 520, 850, 1500, 760, 88, 0.42, false, 30); shot(g, 520, 850, 1500, 800, 60, 0.66, false, 30); boom(g, 1444, 742, 62, 8, { bits: '#a9bbdc' });
        row(g, false, [[600, 30, 0, 0], [700, -20, 1, 16]], 3); row(g, true, [[1226, 34, 1, 0], [1310, -18, 3, 12]], 2); brawl(g, 962, 992, 96, 8, [3, 2]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = 262 + 262 * Math.cos(a), y = 800 + 178 * Math.sin(a); glow(g, x, y, 34, '#ffe27a', 0.7); star(g, x, y, 9 + 9 * H(i, 63), '#fffbd0', 2.5, i); }
      }, (q) => { big(q, 'CATS EVOLVE!', SEAM, 580, 100, { a: '#ffd98a', b: '#ff8a1f', max: 760 }); big(q, 'LV 3: PIRATES', SEAM, 666, 54, { max: 560 }); });
    },
    /** Wohnzimmer: Der Staubsauger jagt beide Seiten. */
    event(g) {
      game(g, 'room', { seed: 6, a: 't1', b: 'evo', cats: [468, 4, 0.6], dogs: [512, 5, 0.35], grade: { warm: 'rgba(255,140,50,0.34)', cool: 'rgba(60,90,255,0.34)', vig: 0.42 } }, () => {
        fort(g, 262, false, 4, { mood: 'fear', mouth: 'open', dm: 0.3 }); fort(g, 1656, true, 5, { mood: 'fear', mouth: 'open', dm: 0.3 }); const nx = 770, ny = 1006; add(g, () => { for (let i = 0; i < 9; i++) line(g, `rgba(200,225,255,${0.5 - i * 0.05})`, 5, (z) => z.ellipse(nx - 10 - i * 22, ny - 14 - i * 8, 9 + i * 5, 20 + i * 13, -0.2, -2, 1.5)); });
        trooper(g, { x: 668, y: 926, i: 0, lv: 5, dog: true, mood: 'fear', mouth: 'open', rot: -0.7, noShadow: true, r: 50 }); vacuum(g, 1040, 1040, 1.1); trooper(g, { x: 556, y: 1066, M: BEAN, lv: 4, mood: 'fear', mouth: 'open', rot: -0.16, hop: 20, r: 50, look: [-1, 0], tag: 'BEAN', flip: true }); for (const [x, y, i, dog, h] of [[1336, -40, 1, true, 26]]) trooper(g, { x, y: GROUND + y, i, lv: 5, dog, mood: 'fear', mouth: 'open', hop: h, rot: -0.14, r: 44, look: [1, 0], flip: true });
        trooper(g, { x: 1462, y: 1066, dog: true, M: BISCUIT, lv: 5, mood: 'fear', mouth: 'open', hop: 14, r: 50, look: [1, 0], tag: 'BISCUIT', flip: true });
      }, (q) => { big(q, 'VACUUM!', 690, 572, 104, { a: '#ff9aa0', b: '#ff2f4a', max: 560 }); });
    },
    /** Mond: CHONK ist fast erledigt, da reitet BEAN auf dem Fisch los. */
    last(g) {
      game(g, 'moon', { seed: 7, every: 0.42, a: 'bomb', b: 't3', cats: [38, 6, 0, 120], dogs: [334, 6, 0], dark: 0.12 }, () => {
        fort(g, 268, false, 6, { dm: 0.95, mood: 'fear', mouth: 'open', rot: -0.1 }); fort(g, 1652, true, 6, { mood: 'fear', mouth: 'open', dm: 0.3 }); row(g, true, [[1290, 40, 1, 0], [1360, -10, 0, 12], [1186, 48, 3, 6], [1108, 6, 2, 18]], 6, { look: [0.2, -1], mood: 'fear', mouth: 'open' });
        const bx = 990, by = 838; for (let i = 26; i > 0; i--) { const k = i / 26, x = bx - 70 - 440 * k, y = by + 24 + 180 * k * k; puff(g, x, y, 24 + 30 * k, i < 8 ? '#ffa03a' : i < 13 ? '#f0a890' : '#cbbcf0', 0.85 - 0.5 * k); } glow(g, bx - 100, by + 34, 150, '#ff8a2a', 0.6); sparks(g, bx - 110, by + 36, 14, 110, 16, '#ffd36a', 4);
        row(g, false, [[560, 40, 2, 0], [640, -4, 0, 14]], 6, { mood: 'win', mouth: 'happy' }); lit(g, bx - 170, by - 170, 340, 300, (q) => at(q, bx, by, () => { for (const s of [-1, 1]) shape(q, lin(q, 0, s * 8, 0, s * 60, '#ffb04a', '#c94a1a'), 5, poly([[-74, s * 14 + 26], [-126, s * 52 + 26], [-52, s * 34 + 26]])); fish(q, 12, 28, 104, lin(q, 0, -20, 0, 90, '#dffaff', '#5ac8f4', '#1f6ab0'), 0, 6); for (let i = 0; i < 9; i++) line(q, 'rgba(255,255,255,0.5)', 3.5, (z) => z.arc(-24 + (i % 3) * 32 + (Math.floor(i / 3) % 2) * 14, 6 + Math.floor(i / 3) * 20, 10, -1.2, 1.2)); at(q, -4, -48, () => { crit(q, { x: 0, y: 0, r: 58, M: BEAN, dog: false, look: [0.9, 0.1], brow: 1, mouth: 'grit', feet: false }); scarf(q, 58, false, 0.4); hat(q, 6, 58, false); }); }, 1, -0.2), { ...D.LIGHT.moon, rim: [[-11, 0, '#7fd0ff', 0.8], [9, -5, '#ffb46a', 0.8], [0, 10, '#ffffff', 0.5]] }); tag(g, 'BEAN', bx + 6, by - 186, false, 56);
      }, (q) => { big(q, 'LAST CHANCE!', 780, 552, 84, { a: '#ffc0b8', b: '#ff2f4a', max: 640 }); });
    },
    /** Schluss: links feiern, rechts ruhige Fläche für zwei Videokarten. */
    win(g) {
      D.Troop.L = { ...D.LIGHT.yard, warm: '#fff6c8' }; g.fillStyle = rad(g, 560, 600, 60, 1500, '#fff0a8', '#ffb03a', '#f0601f', '#8a1f4a'); g.fillRect(0, 0, W, HH); rays(g, 560, 620, 1500, 'rgba(255,250,205,0.8)', 24, 0.06); blurred(g, 14, (q) => { for (let i = 0; i < 26; i++) { const x = W * H(i, 81), y = 760 * H(i, 82), r = 16 + 44 * H(i, 83); shape(q, `rgba(255,244,190,${0.12 + 0.2 * H(i, 84)})`, 0, ell(x, y, r, r)); } });
      shape(g, lin(g, 0, 880, 0, HH, '#ffd98a', '#d9602a', '#7a1f4a'), 0, (z) => { z.moveTo(0, 936); z.quadraticCurveTo(760, 890, W, 944); z.lineTo(W, HH); z.lineTo(0, HH); z.closePath(); }); for (const [y, w, h, a, b] of [[1040, 470, 84, '#ffe07a', '#c97a0a'], [962, 350, 84, '#fff6d0', '#e8a02a']]) { shape(g, 'rgba(70,10,40,0.4)', 0, ell(560, y + h - 30, w * 1.06, 40)); shape(g, lin(g, 560 - w, 0, 560 + w, 0, [0, b], [0.25, '#fffbe6'], [0.5, a], [1, b]), 6, (z) => { z.moveTo(560 - w, y); z.lineTo(560 - w, y + h); z.lineTo(560 + w, y + h); z.lineTo(560 + w, y); z.ellipse(560, y, w, 30, 0, 0, TAU); }); shape(g, lin(g, 0, y - 30, 0, y + 30, '#ffffff', a), 5, ell(560, y, w, 30)); }
      shadow(g, 560, 960, 250, 28, 0.6); glow(g, 560, 640, 460, '#ffe27a', 0.5);
      lit(g, 130, 210, 860, 780, (q) => at(q, 560, 716, () => { crit(q, { x: 0, y: 0, r: 234, M: CHONK, dog: false, mood: 'win', mouth: 'happy', id: 0 }); at(q, 0, 44, () => scarf(q, 234, false, 0.4)); hat(q, 6, 234, false); }), { top: 'rgba(255,252,220,0.5)', low: 'rgba(120,20,80,0.34)', y0: 0.15, y1: 0.98, rim: [[18, 5, '#fff3b0', 0.6], [-18, 5, '#fff3b0', 0.6]] }); [[112, 1050, 0, 3], [268, 1072, 1, 2], [884, 1062, 3, 5]].forEach(([x, y, i, lv]) => trooper(g, { x, y, i, lv, mood: 'win', mouth: 'happy', hop: 30 * H(i, 91), r: 56, bare: true })); trooper(g, { x: 772, y: 492, M: BEAN, lv: 1, mood: 'win', mouth: 'happy', r: 62, bare: true, rot: 0.16, tag: 'BEAN', noShadow: true });
      trooper(g, { x: 1112, y: 1050, dog: true, M: PIP, lv: 1, mood: 'sad', mouth: 'sad', sad: 1, r: 62, bare: true, look: [-0.6, -0.3] }); at(g, 1032, 958, () => { shape(g, lin(g, -6, 0, 6, 0, '#a86a34', '#6a3a14'), 4, rr(-6, -10, 12, 118, 4)); shape(g, lin(g, 0, -86, 0, 8, '#ffffff', '#e8dcc8'), 5, rr(-108, -88, 200, 92, 12)); text(g, 'REMATCH?', -8, -44, 36, { lw: 0, col: INK, max: 180 }); }, 1, -0.05);
      confetti(g, 190, 71, (x, y) => Math.hypot(x - 560, y - 650) < 330 || (x > 1196 && y > 190)); for (const y of [206, 610]) { g.save(); g.filter = 'blur(18px)'; shape(g, 'rgba(70,10,40,0.55)', 0, rr(1222, y + 16, 620, 350, 26)); g.restore(); shape(g, lin(g, 1216, y, 1836, y + 350, '#fff6c0', '#ffc23a', '#fff0a0', '#d98a0a'), 5, rr(1212, y - 4, 628, 358, 30)); shape(g, lin(g, 0, y, 0, y + 350, '#4a1f4a', '#2a1036'), 0, rr(1226, y + 10, 600, 330, 20)); g.save(); g.globalAlpha = 0.14; pawMark(g, 1526, y + 176, 84, '#ffffff'); g.restore(); } D.finish(g, { vig: 0.3, cool: 'rgba(255,120,60,0.2)' }); big(g, 'CATS WIN!', 560, 118, 156, { a: '#ffffff', b: '#ffc23a', max: 980 }); big(g, 'WHO FIGHTS NEXT?', 1526, 120, 62, { a: '#fff27a', b: '#ffb01f', max: 620 });
    },
    /** Alle Stufen, unten mit Schaden (kein Videobild). */
    stages(g) {
      const Q = [['BOX', 'KNIGHT', 'PIRATE', 'TUNA TANK', 'ROBOT', 'SPACE KING'], ['KENNEL', 'KNIGHT', 'PIRATE', 'BOWL TANK', 'ROBOT', 'SPACE KING']]; D.Troop.L = D.LIGHT.yard;
      for (const dog of [false, true]) { const y0 = dog ? 540 : 0, t = team(dog); g.fillStyle = lin(g, 0, y0, 0, y0 + 540, mix(t.c, INK, 0.25), t.c, t.hi); g.fillRect(0, y0, W, 540); for (let i = 0; i < 6; i++) { const x = 160 + i * 320; add(g, () => { g.fillStyle = lin(g, 0, y0, 0, y0 + 430, 'rgba(255,250,220,0.42)', 'rgba(255,250,220,0.04)'); g.beginPath(); g.moveTo(x - 44, y0); g.lineTo(x + 44, y0); g.lineTo(x + 150, y0 + 440); g.lineTo(x - 150, y0 + 440); g.fill(); }); } shape(g, lin(g, 0, y0 + 420, 0, y0 + 540, mix(t.c, INK, 0.2), mix(t.dk, INK, 0.4)), 0, (z) => z.rect(0, y0 + 420, W, 120)); for (let i = 0; i < 6; i++) { const x = 160 + i * 320; shape(g, lin(g, 0, y0 + 420, 0, y0 + 480, '#ffffff', t.hi), 0, ell(x, y0 + 452, 148, 24)); shape(g, lin(g, x - 148, 0, x + 148, 0, t.dk, t.hi, t.dk), 0, ell(x, y0 + 449, 140, 20)); fort(g, x - (dog ? -20 : 20), dog, i + 1, { y: y0 + 452, k: i === 4 ? 0.67 : 0.73, dm: dog ? 0.62 : 0 }); trooper(g, { x: x + (dog ? -112 : 112), y: y0 + 470, dog, i, lv: i + 1, r: 40 }); } }
      D.finish(g, { vig: 0.2 }); for (const dog of [false, true]) for (let i = 0; i < 6; i++) { const y0 = dog ? 540 : 0; big(g, 'LV ' + (i + 1), 160 + i * 320, y0 + 52, 58, { a: '#fff27a', b: '#ffb01f' }); text(g, Q[dog ? 1 : 0][i], 160 + i * 320, y0 + 508, 36, { lw: 9, max: 300 }); }
    },
    /** Vorschaubild A: riesiger CHONK, winziger frecher PIP. */
    thumbA(g) {
      D.Troop.L = { ...D.LIGHT.yard, warm: '#fff0b8', cool: '#ffffff' }; g.fillStyle = rad(g, 620, 460, 40, 1500, '#fff3b0', '#ffb02f', '#f0561f', '#7a1040'); g.fillRect(0, 0, W, HH); rays(g, 640, 500, 1700, 'rgba(255,250,210,0.6)', 20, 0.1); g.save(); g.beginPath(); g.moveTo(1330, 0); g.lineTo(W, 0); g.lineTo(W, HH); g.lineTo(1130, HH); g.closePath(); g.clip(); g.fillStyle = rad(g, 1590, 760, 30, 1000, '#d8f6ff', '#3f9cff', '#1a3fb0', '#0f1f6a'); g.fillRect(1100, 0, 900, HH); rays(g, 1590, 780, 1100, 'rgba(225,246,255,0.55)', 18, 0.2); g.restore(); const z0 = (z) => { z.moveTo(1338, -20); z.lineTo(1240, 470); z.lineTo(1282, 486); z.lineTo(1120, 1100); }; line(g, '#1a0c30', 40, z0); line(g, '#fff27a', 22, z0); D.emit((q) => line(q, '#fff27a', 22, z0));
      g.save(); g.filter = 'blur(30px)'; shape(g, 'rgba(60,0,50,0.55)', 0, ell(640, 640, 520, 500)); g.restore(); lit(g, -120, -160, 1500, 1360, (q) => at(q, 610, 640, () => { crit(q, { x: 0, y: 0, r: 470, M: CHONK, dog: false, brow: 1, mouth: 'grit', look: [1, 0.5], id: 0 }); hat(q, 3, 470, false); }, 1, 0.05), { top: 'rgba(255,248,215,0.5)', low: 'rgba(90,10,90,0.42)', y0: 0.12, y1: 0.95, rim: [[-34, 4, '#9fd8ff', 0.75], [30, 12, '#fff0a8', 0.6]] });
      shadow(g, 1602, 1000, 180, 26, 0.7); lit(g, 1340, 640, 540, 420, (q) => at(q, 1606, 858, () => { crit(q, { x: 0, y: 0, r: 132, M: PIP, dog: true, brow: 0.55, mouth: 'happy', look: [0.9, -0.5], id: 5, feet: true, wag: 0.8 }); scarf(q, 132, true, 0.5); hat(q, 2, 132, true); D.weapon(q, 2, 132, true, -0.1); }, -1, 0, 1), { top: 'rgba(255,255,240,0.55)', low: 'rgba(20,20,120,0.36)', rim: [[18, 0, '#ffd98a', 0.9], [-13, 12, '#ffffff', 0.6]] }); D.finish(g, { vig: 0.14 }); big(g, 'WHO', 1622, 176, 196, { a: '#ffffff', b: '#8fd8ff', max: 500, rot: -0.05 }); big(g, 'WINS?', 1612, 388, 196, { a: '#fff27a', b: '#ffb01f', max: 520, rot: -0.05 });
    },
    /** Vorschaubild B: Entwicklung von Stufe 1 zu Stufe 6. */
    thumbB(g) {
      D.Troop.L = { ...D.LIGHT.moon, warm: '#ffe0a0' }; g.fillStyle = lin(g, 0, 0, W, 0, [0, '#ffd65a'], [0.3, '#ff9a2a'], [0.6, '#b02a8a'], [1, '#1a0f5a']); g.fillRect(0, 0, W, HH); add(g, () => { for (let i = 0; i < 130; i++) { const x = 900 + 1020 * H(i, 1), y = HH * H(i, 2), r = 1 + 3 * H(i, 3) ** 2; shape(g, '#ffffff', 0, ell(x, y, r, r)); } }); rays(g, 1380, 560, 1100, 'rgba(255,214,120,0.6)', 20, 0.1); glow(g, 1380, 620, 560, '#ff9a3a', 0.6); shape(g, lin(g, 0, 920, 0, HH, '#ffe0a0', '#8a2f6a'), 0, (z) => { z.moveTo(0, 990); z.quadraticCurveTo(900, 950, W, 990); z.lineTo(W, HH); z.lineTo(0, HH); z.closePath(); });
      fort(g, 330, false, 1, { y: 1010, k: 1.42, mood: 'sad', mouth: 'sad', L: D.LIGHT.yard }); fort(g, 1400, false, 6, { y: 1040, k: 1.98 }); const ar = [[668, 640], [820, 640], [820, 560], [968, 704], [820, 848], [820, 768], [668, 768]]; g.save(); g.filter = 'blur(12px)'; shape(g, 'rgba(40,0,50,0.6)', 0, poly(ar.map(([x, y]) => [x + 6, y + 16]))); g.restore(); shape(g, '#ffffff', 16, poly(ar)); shape(g, lin(g, 0, 560, 0, 848, '#fff6a0', '#ffd23a', '#ff8a1f'), 0, poly(ar)); D.finish(g, { vig: 0.08, warm: 'rgba(255,190,90,0.16)' }); big(g, 'LV 1', 330, 250, 190, { a: '#ffffff', b: '#ffd98a' }); big(g, 'LV 6', 1400, 142, 210, { a: '#fff27a', b: '#ff9a1f' });
    },
  };
  function render(id) { global.EBS.KnockoutTugwarArt.install(global.EBS.KnockoutArt); const cv = D.layer(W, HH), g = cv.getContext('2d'); D.begin(); D.Troop.L = null; SCENES[id](g); return cv; }
  global.CatsDogsVorschau = { render, ids: Object.keys(SCENES) };
})(typeof window !== 'undefined' ? window : globalThis);
