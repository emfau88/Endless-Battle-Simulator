/* 24 Marbles Build One Treehouse · die gestellten Vorschaubilder. Zeichenteile: scripts/treehouse/bild.js.
 * Sechs Level, je Level kommen vier Murmeln dazu (4, 8, 12, 16, 20, 24). Koordinaten im Maß des Baums (Stammfuß 0,0). */
(function (global) {
  'use strict';
  const TH = global.TH, { D, A, GY, VIEW, MOODS, backdrop, front, world, lamp, tree, foliage, crumbs, plank, floor, rail, wall, windowAt, roof, ladder, rope, lantern, flag, slingshot, toast, loaf, gear, metal, glove, popcorn, popGun, waterGun, umbrella, blanket, sign, marble, duck, flock, hud, confetti } = TH;
  const { W, HH, TAU, INK, H, mix, shape, ell, rr, poly, lin, rad, text, at, line, layer, clip, blurred, glow, puff, big, sparks, dust, star } = D;
  const LEVELS = [null, 'PICNIC BLANKET', 'WOODEN DECK', 'TOAST HUT', 'UMBRELLA FORT', 'GEAR FORTRESS', 'TREE CASTLE'], F1 = -215, F2 = -400, F3 = -588, R = 25;
  const on = (F, r = R) => F - 14 - r;

  const crew = (g, list, r = R) => list.forEach(([i, x, y, o]) => marble(g, i, x, y, r, { sh: false, ...(o || {}) }));
  const toastMark = (g) => toast(g, 36, 22, 0.55, 0);
  /** Lichterkette zwischen zwei Punkten. */
  function lights(g, x0, y0, x1, y1, sag, n) { const P = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 4 * sag * k * (1 - k)]; line(g, INK, 4, (z) => { z.moveTo(x0, y0); for (let i = 1; i <= 20; i++) z.lineTo(...P(i / 20)); }); for (let i = 1; i < n; i++) { const [x, y] = P(i / n), c = ['#ffd76a', '#ff8a7a', '#8fe0ff', '#b6f25a'][i % 4]; shape(g, c, 2.6, ell(x, y + 9, 7, 9)); lamp(x, y + 9, 34, c, 0.6); } }

  /** Baumhaus je Level, mit Mannschaft. o.empty: ohne Murmeln. */
  function house(g, lv, o = {}) {
    const C = (l) => { if (!o.empty) crew(g, o.mood ? l.map(([i, x, y, q]) => [i, x, y, { ...q, mood: o.mood, mouth: '' }]) : l); }, BOX = F1 - 138, up = { look: [0.8, 0.2] };
    if (lv === 1) { rope(g, -318, -432, -300, -372, 0, 6); rope(g, -52, -440, -58, -372, 0, 6); C([[0, -236, -372, up], [1, -178, -364, { ...up, mood: o.scared ? 'fear' : '' }], [2, -120, -372, { ...up, mouth: 'smile' }]]); blanket(g, -302, -374, -56, -374, 52); C([[3, 128, 0 - R + 6, { ...up, sh: true }]]); return; }
    if (lv >= 5) { gear(g, -318, F1 - 176, 62, 12, '#d9973a', 0.2); gear(g, 332, F1 - 168, 54, 11, '#c98a52', 0.5); gear(g, 246, F1 - 236, 36, 9, '#e8b24a', 0.1); }
    ladder(g, -190, F1, 0);
    if (lv === 2) {
      floor(g, -262, 262, F1); blanket(g, -296, -404, -60, -404, 16, { patch: true });
      C([[0, -214, on(F1), up], [1, -150, on(F1), up], [2, -92, on(F1), up], [4, 66, on(F1), up], [5, 122, on(F1), { ...up, mouth: 'smile' }], [3, -190, -96, up], [6, 260, -20, { ...up, sh: true }], [7, 320, -20, { ...up, sh: true }]]);
      rail(g, -256, -64, F1 - 10, 34); slingshot(g, 210, F1 - 11, 0.95, 1); flag(g, 40, F1 - 10, 150, '#ff7a3a', { mark: toastMark }); return;
    }
    floor(g, -312, 318, F1, { c: lv >= 5 ? '#b9835a' : undefined });
    if (lv === 3) {
      floor(g, -40, 262, F2, { seed: 3 }); ladder(g, 104, F2, F1); wall(g, -262, -84, F1 - 136, F1 - 10); windowAt(g, -206, F1 - 78, 42, 46); windowAt(g, -136, F1 - 78, 42, 46); roof(g, -173, F1 - 134, 214, 92, '#e2953a'); flag(g, -173, F1 - 222, 84, '#ff7a3a', { mark: toastMark });
      C([[0, 8, on(F2), up], [1, 66, on(F2), up], [2, 122, on(F2), { ...up, mouth: 'smile' }], [4, 160, on(F1), up], [5, 216, on(F1), up], [8, -40, on(F1), up], [9, 40, on(F1), up], [3, -190, -84, up], [6, -290, on(F1), { look: [0.6, 0.3] }], [7, 104, -302, up], [10, 232, -20, { ...up, sh: true }], [11, 292, -20, { ...up, sh: true }]]);
      slingshot(g, 210, F2 - 11, 0.92, 1); slingshot(g, 282, F1 - 11, 0.9, 1); toast(g, 74, F1 - 32, 0.7, 0.1); toast(g, 78, F1 - 60, 0.7, -0.15); rail(g, -36, 160, F2 - 10, 30); return;
    }
    // ab Level 4: zweiter Stock über die ganze Breite
    floor(g, -286, 300, F2, { seed: 3, c: lv >= 5 ? '#b9835a' : undefined }); ladder(g, 34, F2, F1);
    if (lv === 4) { wall(g, -262, -84, F1 - 136, F1 - 10); windowAt(g, -206, F1 - 78, 42, 46); windowAt(g, -136, F1 - 78, 42, 46); wall(g, 86, 232, F1 - 128, F1 - 10, { cs: ['#9fc4e8', '#86b0dc', '#a9cdee', '#93bbe4'] }); windowAt(g, 160, F1 - 74, 48, 48, { round: true }); }
    else { metal(g, -300, -84, F1 - 110, F1 - 11, '#c98a52'); windowAt(g, -240, F1 - 61, 42, 42, { round: true }); windowAt(g, -152, F1 - 61, 42, 42, { round: true }); metal(g, 82, 300, F1 - 110, F1 - 11, '#8fa3c4'); windowAt(g, 142, F1 - 61, 42, 42, { round: true }); gear(g, 236, F1 - 61, 32, 9, '#e8b24a', 0.3); }
    if (lv === 4) {
      for (const [x, y, r, c, q] of [[-206, -566, 92, '#ff6f61', -0.08], [16, -640, 116, '#ffc23a', 0], [222, -562, 90, '#4fb3f0', 0.08]]) umbrella(g, x, y, r, c, q);
      C([[0, -168, on(F2), { look: [-0.7, -0.6] }], [1, -110, on(F2), { look: [0, -0.9] }], [2, -52, on(F2), { look: [0.4, -0.9], mouth: 'smile' }], [4, 88, on(F2), { look: [0.7, -0.7] }], [5, 146, on(F2), { look: [0.8, -0.6] }], [8, -40, on(F1), up], [9, 268, on(F1), up], [3, -190, -84, up], [6, 200, on(F2), { look: [0.8, -0.6] }], [7, 34, -300, { look: [0, -0.9] }], [10, 232, -20, { ...up, sh: true }], [11, 292, -20, { ...up, sh: true }], [12, -288, on(F1), { look: [-0.6, -0.5] }], [13, 352, -20, { ...up, sh: true }], [14, -262, -20, { look: [-0.6, -0.4], sh: true }], [15, -322, -20, { look: [-0.6, -0.4], sh: true }]]);
      popGun(g, 262, F2 - 11, 0.86, 1, -0.6); popGun(g, -246, F2 - 11, 0.86, -1, -0.6); lantern(g, -292, F1 + 40); lantern(g, 300, F1 + 40); return;
    }
    const top = lv === 6;
    if (top) { // Burg: dritter Stock, Türmchen, Turmzimmer
      floor(g, -196, 206, F3, { seed: 5, c: '#b9835a' }); wall(g, -286, -178, F2 - 112, F2 - 10, { cs: ['#f0c98a', '#e6b872', '#f4d49c'] }); windowAt(g, -232, F2 - 62, 36, 46); roof(g, -232, F2 - 110, 136, 104, '#4f86d8'); flag(g, -232, F2 - 210, 60, '#ffd23a', { s: 0.8 });
      wall(g, 184, 292, F2 - 112, F2 - 10, { cs: ['#f0c98a', '#e6b872', '#f4d49c'] }); windowAt(g, 238, F2 - 62, 36, 46); roof(g, 238, F2 - 110, 136, 104, '#4f86d8'); flag(g, 238, F2 - 210, 60, '#ffd23a', { s: 0.8 });
      wall(g, -104, 112, F3 - 116, F3 - 10, { cs: ['#f4d49c', '#f0c98a', '#ffe0ac'] }); windowAt(g, -54, F3 - 64, 40, 48); windowAt(g, 60, F3 - 64, 40, 48); roof(g, 4, F3 - 114, 260, 118, '#e24a4a', { flat: 0.12 }); flag(g, 4, F3 - 230, 74, '#ff7a3a', { mark: toastMark });
      ladder(g, -136, F3, F2);
    } else { wall(g, -96, 102, F2 - 112, F2 - 10); windowAt(g, -46, F2 - 62, 40, 46); windowAt(g, 54, F2 - 62, 40, 46); roof(g, 3, F2 - 110, 236, 104, '#d9503f'); flag(g, 3, F2 - 210, 76, '#ff7a3a', { mark: toastMark }); }
    const W5 = [[0, -148, on(F2), up], [3, -190, -84, up], [7, 34, -300, up], [8, -40, on(F1), up], [10, 300, -20, { ...up, sh: true }], [11, 358, -20, { ...up, sh: true }], [12, -300, -20, { look: [-0.6, 0], sh: true }], [13, -358, -20, { look: [-0.6, 0], sh: true }], [1, 146, on(F2), up]];
    if (top) C([...W5, [2, -84, on(F2), up], [4, -28, on(F2), up], [5, 84, on(F2), { ...up, mouth: 'smile' }], [6, -160, on(F3), { look: [-0.6, 0.4] }], [9, 150, on(F3), up], [14, 416, -20, { ...up, sh: true }], [15, -416, -20, { look: [-0.6, 0], sh: true }], [16, 178, BOX, up], [17, 122, BOX, up], [18, -200, BOX, up], [19, -262, BOX, up]].slice(0, 20));
    else C([...W5, [2, -206, on(F2), { look: [-0.6, 0.2] }], [4, 200, on(F2), { ...up, mouth: 'smile' }], [5, 416, -20, { ...up, sh: true }], [14, 122, BOX, up], [15, 178, BOX, up], [6, 234, BOX, up], [16, -200, BOX, up], [17, -262, BOX, up], [18, -416, -20, { look: [-0.6, 0], sh: true }], [19, -474, -20, { look: [-0.6, 0], sh: true }], [9, 474, -20, { ...up, sh: true }]]);
    if (top) { C([[20, o.noguns ? 240 : 200, o.noguns ? -20 : -68, up], [21, 204, on(F3), { ...up, mouth: 'smile' }], [22, -474, -20, { look: [-0.6, 0], sh: true }], [23, 474, -20, { ...up, sh: true }]]); lights(g, -190, F3 + 8, -290, F2 - 118, 22, 5); lights(g, 200, F3 + 8, 292, F2 - 118, 22, 5); lights(g, -304, F1 + 14, 304, F1 + 14, 46, 14); }
    else lights(g, -278, F2 + 14, 292, F2 + 14, 26, 12);
    if (!top) { popGun(g, 262, F2 - 11, 0.86, 1, -0.3); popGun(g, -248, F2 - 11, 0.86, -1, -0.3); } else { popGun(g, 334, F2 + 8, 0.7, 1, -0.3); popGun(g, -330, F2 + 8, 0.7, -1, -0.3); }
    if (o.glove !== false) glove(g, 306, F1 - 60, o.glove || 92, 0.95); if (!o.noguns) { waterGun(g, 214, 6, 0.9, 1); if (top) waterGun(g, -226, 6, 0.9, -1); }
  }
  /** Blätter vor dem Haus, damit es im Baum steckt. */
  const leaves = (g, lv) => foliage(g, lv >= 4 ? [[-392, -470, 50], [402, -466, 50], [-352, -540, 40], [366, -536, 40]] : [[-372, -470, 56], [392, -462, 56], [-330, -532, 44], [352, -528, 44]]);
  const site = (g, lv, o) => { tree(g, o); house(g, lv, o || {}); leaves(g, lv); if (!(o && o.nocrumbs)) crumbs(g); };

  // ------------------------------------------------------------------ Geschosse
  function throwToast(g, x0, y0, x1, y1, h, qs) { const P = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * h * k * (1 - k)]; for (const q of qs) { for (let i = 9; i > 0; i--) { const k = q - i * 0.018; if (k > 0) puff(g, ...P(k), 15 - i * 0.7, '#fff2d8', 0.5 - i * 0.045); } const [x, y] = P(q); toast(g, x, y, 0.78, q * 9); } }
  function popShot(g, x0, y0, x1, y1, h, n, seed) { const P = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * h * k * (1 - k)]; for (let i = 0; i < n; i++) { const k = (i + 0.9 * H(i, seed)) / n, s = 26 + 86 * k, dx = s * (H(i, seed + 1) - 0.5), dy = s * (H(i, seed + 2) - 0.5); for (let j = 4; j > 0; j--) { const [a, b] = P(Math.max(0, k - j * 0.014)); puff(g, a + dx, b + dy, 9 - j, '#fff6dc', 0.42 - j * 0.07); } const [x, y] = P(k); popcorn(g, x + dx, y + dy, 11 + 7 * H(i, seed + 3), i); } }
  function water(g, x0, y0, x1, y1, h) { const P = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * h * k * (1 - k)], path = (z) => { z.moveTo(x0, y0); for (let i = 1; i <= 24; i++) z.lineTo(...P(i / 24)); }; for (const [w, c] of [[26, INK], [19, '#58b8f4'], [8, '#d8f4ff']]) line(g, c, w, path); for (let i = 0; i < 16; i++) { const a = -Math.PI * H(i, 5), d = 20 + 50 * H(i, 6); shape(g, i % 2 ? '#d8f4ff' : '#7cc8f8', 2.4, ell(x1 + d * Math.cos(a), y1 + d * Math.sin(a), 5 + 6 * H(i, 7), 6 + 6 * H(i, 7))); } }
  function grade(g, id, vig) { const n = id === 'night' || id === 'dusk'; D.finish(g, { warm: n ? 'rgba(120,110,255,0.16)' : 'rgba(255,190,110,0.2)', cool: n ? 'rgba(90,200,140,0.16)' : 'rgba(110,190,255,0.16)', vig: vig === undefined ? (n ? 0.4 : 0.22) : vig }); }
  /** Ein Spielbild: Kulisse, Welt, Vordergrund, Licht, danach Anzeige. */
  function game(g, id, v, f, h, over) { backdrop(g, id); world(g, id, v, f); front(g, id); grade(g, id); if (h) hud(g, ...h); if (over) over(g); }
  const banner = (g, s, sub, y = 196, o = {}) => { big(g, s, o.x || 960, y, o.size || 92, { a: '#ffffff', b: '#ffd98a', max: 1250, ...o }); if (sub) big(g, sub, o.x || 960, y + 84, 48, { a: '#fff27a', b: '#ffb01f', max: 1100 }); };

  // Enten stehen auf y = -58 (r 46), Teich bei x ≈ 990
  const GROUND = (r) => -r * 1.24 + 8;
  const walk = (xs, r, o = {}) => xs.map(([x, dy = 0, q], i) => [x, GROUND(r) + dy, { ...o, ...(q || {}) }]);
  const BIG = { z: 0.9, x: 760, y: GY };

  function finale(g) {
    site(g, 6); flock(g, walk([[560, -16], [650, 14], [742, -20, { hat: 'pot' }], [600, 48, { hat: 'pot' }], [700, 60], [824, 34]], 42), 42); flock(g, walk([[-560, -10], [-650, 22, { hat: 'pot' }], [-730, -14], [-602, 50]], 42, { face: -1 }), 42);
    duck(g, 1010, -238, 196, { hat: 'crown', open: 1, step: 0.6 }); popShot(g, 372, F2 - 26, 850, -400, 90, 11, 4); popShot(g, -372, F2 - 26, -650, -90, 60, 8, 9); throwToast(g, 240, -470, 860, -360, 120, [0.3, 0.62]); water(g, 262, -34, 520, -70, 40); sparks(g, 410, F1 - 60, 24, 84, 12, '#ffe08a', 3);
  }

  const SCENES = {
    /** 0:00 Vorgriff auf die letzte Nacht. */
    hook(g) { game(g, 'night', BIG, finale, null, (q) => { big(q, 'CAN 24 MARBLES', 1560, 168, 66, { max: 640 }); big(q, 'SAVE ONE TREE?', 1560, 246, 66, { a: '#fff27a', b: '#ffb01f', max: 640 }); }); },
    /** 0:15 Level 1: eine Decke, vier Murmeln, drei Enten. */
    start(g) {
      game(g, 'morning', VIEW, (q) => { site(q, 1, { scared: true }); sign(q, -380, -18, 1, ['24 MARBLES', 'ONE TREE']); flock(q, walk([[640, -8], [752, 22], [868, -14, { ring: true }]], 46), 46); }, [1, LEVELS[1], 4, 3], (q) => { A.bubble(q, 'OUR TREEHOUSE!', 470, 470, 600, 600, 1, 42); });
    },
    /** 1:10 Die Decke hält nicht: komischer Fehlschlag, dann die nächste Idee. */
    crush(g) {
      game(g, 'morning', VIEW, (q) => {
        tree(q); leaves(q, 1); crumbs(q); rope(q, -318, -432, -330, -330, 0, 6); rope(q, -52, -440, -40, -340, 0, 6); q.save(); q.translate(-336, -332); q.rotate(0.95); blanket(q, 0, 0, 120, 0, 24); q.restore();
        duck(q, -196, -92, 62, { face: -1, ring: true, open: 1, arms: false, noFeet: true }); at(q, -196, -40, () => blanket(q, -120, 0, 120, 4, 14)); flock(q, [[300, -52, { open: 0.2 }], [408, -30, { open: 0.9 }]], 46); [[0, -352, -20, 'dizzy'], [1, 70, -14, 'hit'], [2, 150, -10, 'dizzy'], [3, 214, -22, 'fear']].forEach(([i, x, y, m]) => marble(q, i, x, y, R, { mood: m }));
        for (const [x, y, s] of [[-300, -210, 15], [-120, -214, 18], [-210, -250, 12]]) star(q, x, y, s, '#ffd23a'); dust(q, -330, 0, 34, 6, 3); dust(q, -66, 2, 34, 6, 5);
      }, [1, LEVELS[1], 4, 3], (q) => { banner(q, 'BLANKET SQUASHED!', ''); A.bubble(q, 'NEXT TIME: WOOD!', 1010, 776, 940, 890, 1, 44); });
    },
    /** 1:25 Bauphase: alle packen an, CHONK setzt sich auf das falsche Ende. */
    build(g) {
      game(g, 'noon', VIEW, (q) => {
        tree(q); ladder(q, -190, F1, 0); floor(q, -262, 120, F1); leaves(q, 1); crumbs(q); plank(q, 196, F1 - 26, 150, 22, 2, -0.16); [[0, -214], [1, -150], [2, 66]].forEach(([i, x]) => marble(q, i, x, on(F1), R, { hat: 'helm', sh: false, look: [0.6, 0.3] })); marble(q, 5, 168, F1 - 70, R, { hat: 'helm', sh: false, mouth: 'smile' });
        for (const s of [0, 1]) marble(q, 3 + s * 3, -520 + s * 118, -22, R, { hat: 'helm', look: [0.9, 0] }); plank(q, -461, -62, 210, 18, 3, 0.02); marble(q, 7, -340, -22, R, { hat: 'helm', look: [0.9, 0] }); plank(q, -330, -64, 90, 18, 1, -0.2);
        // Wippe: CHONK landet rechts, GHOST fliegt links hoch
        shape(q, lin(q, 0, -56, 0, 6, '#b87a40', '#7a4722'), 5, ell(560, -24, 32, 30)); plank(q, 560, -52, 420, 20, 4, 0.13); A.chonk(q, 720, -112, 78, 1.2, { mood: 'awake', mouth: 'o', look: [-0.6, -0.8], noShadow: true }); marble(q, 4, 398, -330, R + 2, { hat: 'helm', mood: 'fall', mouth: 'o', sh: false }); for (const d of [-24, 0, 24]) line(q, 'rgba(255,255,255,0.75)', 6, (z) => { z.moveTo(396 + d, -270 + Math.abs(d)); z.lineTo(390 + d * 1.1, -130 + Math.abs(d)); }); dust(q, 728, -4, 40, 7, 4);
        A.pip(q, 250, -58, 54, 1.2, { board: true, mouth: 'open', look: [0.8, -0.6], mood: '' });
      }, [2, LEVELS[2], 8, '0:18', { label: 'NEXT WAVE' }], (q) => { A.bubble(q, 'CHONK, NO!', 1006, 786, 1034, 860, 1, 42); });
    },
    /** 2:20 Level 3 am Nachmittag: Toastschleudern gegen Enten mit Topfhelm. Wer Toast fängt, frisst statt anzugreifen. */
    toast(g) {
      game(g, 'gold', VIEW, (q) => {
        site(q, 3); flock(q, walk([[470, 30, { hat: 'pot' }], [580, -14], [690, 26, { hat: 'pot' }], [800, -16, { hat: 'pot' }], [905, 24]], 45), 45); duck(q, 1015, -80, 43, { arms: false, open: 0.1, look: [-0.4, 0.8] }); toast(q, 952, -106, 0.8, 0.2); throwToast(q, 166, -474, 700, -140, 130, [0.24, 0.56, 0.9]); throwToast(q, 240, -290, 580, -120, 80, [0.45]);
      }, [3, LEVELS[3], 12, 20]);
    },
    /** 4:10 Level 4 in der Dämmerung: Die Enten kommen von oben. */
    umbrella(g) {
      game(g, 'dusk', BIG, (q) => {
        site(q, 4); for (const [x, y, c, s, f] of [[560, -640, '#b89ad0', 1, 1], [730, -470, '#7fd0c0', 1.08, 1], [930, -660, '#e0a0b8', 0.94, 1], [-560, -610, '#b89ad0', 1, -1], [-690, -400, '#e0a0b8', 1.06, -1]]) { duck(q, x, y, 42 * s, { sh: false, face: f, step: x, open: 0.8 }); umbrella(q, x + 10 * f, y - 92 * s, 74 * s, c, 0.06 * f); }
        flock(q, walk([[560, 18], [690, -10], [820, 22]], 43), 43); popShot(q, 306, F2 - 62, 700, -500, 70, 9, 3); popShot(q, -292, F2 - 62, -640, -430, 60, 8, 7); duck(q, 452, -330, 38, { sh: false, rot: -0.9, open: 1, noFeet: false }); sparks(q, 452, -330, 50, 104, 12, '#fff0b0', 4); umbrella(q, 520, -420, 60, '#7fd0c0', 1.9);
      }, [4, LEVELS[4], 16, 34], (q) => banner(q, 'THEY CAN FLY?!', ''));
    },
    /** 6:20 Level 5 bei Sonnenuntergang: Boxhandschuh gegen die Riesenente. */
    gear(g) {
      game(g, 'sunset', BIG, (q) => {
        site(q, 5, { glove: 168 }); duck(q, 850, -228, 190, { hat: 'pot', open: 1, step: 0.8, rot: 0.1, look: [-0.7, 0.3] }); sparks(q, 566, F1 - 60, 40, 150, 18, '#fff0a0', 5); star(q, 566, F1 - 60, 44, '#ffe06a'); flock(q, walk([[500, 40], [620, 58, { hat: 'pot' }], [1130, 20], [-560, 6, { face: -1 }], [-680, 30, { face: -1, hat: 'pot' }]], 42), 42); water(q, 262, -34, 470, -40, 30);
      }, [5, LEVELS[5], 20, 57], (q) => banner(q, 'GIANT DUCK!', '', 196, { x: 1400, size: 84 }));
    },
    /** 9:20 Die Wendung: CHONKs Tür im Stamm geht auf. */
    twist(g) {
      backdrop(g, 'night', { pond: false });
      world(g, 'night', { z: 1.32, x: 660, y: 944 }, (q) => {
        site(q, 6, { door: 1, glove: 40, empty: true, noguns: true, nocrumbs: true }); lamp(4, -76, 150, '#ffc65a', 0.5, true);
        for (const [x, y, k, r] of [[112, 0, 0.8, 0], [180, 2, 0.86, 0.1], [246, 0, 0.8, -0.08], [146, -32, 0.8, 0.05], [212, -32, 0.82, -0.1], [180, -64, 0.8, 0.12]]) loaf(q, x, y, k, r); toast(q, 296, -20, 0.9, 0.5); toast(q, 86, -34, 0.8, -0.3);
        A.chonk(q, 4, -52, 50, 1.2, { mood: 'awake', mouth: 'grit', look: [0.95, 0], noShadow: true, brow: -0.6 }); loaf(q, 30, -6, 0.6, 0.05); for (let i = 0; i < 7; i++) shape(q, '#e0a85a', 1.6, ell(-40 + 18 * i, 12 + 5 * H(i, 4), 4.5, 3.5));
        crew(q, [[0, -140, 0, 1], [1, -196, 6, 1], [22, -252, -2, 1], [23, -308, 6, 1], [14, -364, 0, 1], [15, -420, 6, 1], [8, -40, on(F1)], [7, 34, -300], [18, -200, F1 - 138], [19, -262, F1 - 138], [17, 122, F1 - 138], [16, 178, F1 - 138], [4, 234, F1 - 138], [3, -190, -100]].map(([i, x, y, gr]) => [i, x, gr ? y - 20 : y, { look: gr ? [0.95, -0.1] : [0.1, 0.95], mouth: 'o', sh: !!gr }]));
        flock(q, [[470, -46, { open: 0.1 }], [560, -30, { open: 0.7 }], [648, -48, { open: 0.1, hat: 'pot' }], [740, -28, { open: 0.7 }], [836, -46, { open: 0.3 }]], 43, { arms: false, look: [-0.8, 0.15] });
      });
      front(g, 'night'); grade(g, 'night', 0.4); hud(g, 'MAX', LEVELS[6], 24, 100); big(g, 'CHONK ATE', 1510, 236, 92, { max: 700, b: '#ffd98a' }); big(g, 'THEIR BREAD?!', 1510, 340, 92, { max: 700, b: '#ffd98a' }); big(g, 'THE DUCKS WERE JUST HUNGRY', 1510, 432, 42, { max: 700, a: '#fff27a', b: '#ffb01f' });
    },
    /** 9:50 Morgen: Toast für alle, gelbe Enten, ein Baumhaus für alle. */
    win(g) {
      game(g, 'dawn', { z: 0.88, x: 620, y: GY }, (q) => {
        site(q, 6, { glove: 60, door: 1, mood: 'win', noguns: true }); flock(q, walk([[740, -6], [850, 26], [960, -10], [1075, 22], [1190, -8], [-570, 10, { face: -1 }], [-640, 44, { face: -1 }]], 44, { nice: true, open: 0.5 }), 44, { nice: true }); A.chonk(q, 592, -52, 66, 1.2, { mood: 'awake', mouth: 'happy', look: [0.5, 0], noShadow: true }); for (const [x, y, r] of [[676, -96, 0.2], [782, -40, -0.3], [892, -112, 0.3], [1010, -44, 0]]) toast(q, x, y, 0.72, r);
      }, ['MAX', LEVELS[6], 24, 100, { nice: true }], (q) => { confetti(q, 120); big(q, 'BEST FRIENDS!', 1500, 200, 88, { max: 700, b: '#ffd98a' }); for (const y of [290, 575]) { shape(q, lin(q, 0, y, 0, y + 262, '#ffe9a8', '#e0912a'), 5, rr(1290, y, 440, 252, 22)); shape(q, 'rgba(36,16,60,0.94)', 0, rr(1300, y + 10, 420, 232, 15)); toast(q, 1510, y + 122, 1.7, 0.1, '#8a6a9a'); } });
    },
    /** Alle sechs Level nebeneinander, je mit eigener Tageszeit. */
    levels(g) {
      ['morning', 'noon', 'gold', 'dusk', 'sunset', 'night'].forEach((id, i) => {
        const X = (i % 3) * 640, Y = Math.floor(i / 3) * 540, c = layer(W, HH), q = c.getContext('2d'); backdrop(q, id, { pond: false }); world(q, id, { z: 0.98, x: 960, y: 944 }, (z) => site(z, i + 1)); front(q, id);
        g.save(); g.beginPath(); g.rect(X, Y, 640, 540); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(c, 320, 0, 1280, 1080, X, Y, 640, 540); g.restore();
      });
      D.begin(); g.fillStyle = '#1a0c30'; g.fillRect(636, 0, 8, HH); g.fillRect(1276, 0, 8, HH); g.fillRect(0, 536, W, 8);
      for (let i = 0; i < 6; i++) { const X = (i % 3) * 640, Y = Math.floor(i / 3) * 540; big(g, i === 5 ? 'LEVEL MAX' : `LEVEL ${i + 1}`, X + 122, Y + 46, 42, { max: 200, a: '#fff27a', b: '#ffb01f' }); text(g, LEVELS[i + 1], X + 320, Y + 512, 34, { max: 560 }); }
    },
    /** Vorschaubild A: links die Decke, rechts die Burg. */
    thumbA(g) {
      const side = (id, v, f, path) => { const c = layer(W, HH), q = c.getContext('2d'); backdrop(q, id, { pond: false }); world(q, id, v, f); front(q, id); clip(g, path, () => g.drawImage(c, 0, 0)); };
      side('noon', { z: 1.62, x: 590, y: 1010 }, (q) => { tree(q); q.save(); house(q, 1, { scared: true, empty: true }); q.restore(); leaves(q, 1); marble(q, 0, -224, -378, 38, { mood: 'fear', sh: false }); marble(q, 2, -136, -378, 38, { mood: 'fear', sh: false }); blanket(q, -302, -374, -56, -374, 52); }, poly([[0, 0], [900, 0], [700, HH], [0, HH]]));
      side('night', { z: 1.0, x: 1310, y: 1052 }, (q) => { site(q, 6, { glove: 60, nocrumbs: true, noguns: true }); }, poly([[900, 0], [W, 0], [W, HH], [700, HH]]));
      line(g, INK, 30, (z) => { z.moveTo(903, -20); z.lineTo(697, HH + 20); }); line(g, '#ffffff', 16, (z) => { z.moveTo(903, -20); z.lineTo(697, HH + 20); }); D.finish(g, { vig: 0.16, warm: 'rgba(255,200,120,0.1)', cool: 'rgba(130,120,255,0.1)' }); big(g, 'LEVEL 1', 400, 136, 158, { max: 700, a: '#ffffff', b: '#8fd8ff', rot: -0.03 }); big(g, 'LEVEL MAX', 1420, 104, 146, { max: 880, a: '#fff27a', b: '#ff9a1f', rot: -0.03 });
    },
    /** Vorschaubild B: Riesenente gegen das kleine Baumhaus. */
    thumbB(g) {
      backdrop(g, 'sunset', { pond: false }); world(g, 'sunset', { z: 1, x: 470, y: 1000 }, (q) => { site(q, 4, { nocrumbs: true }); duck(q, 1060, -372, 306, { hat: 'crown', open: 1, step: 0.7, look: [-0.8, 0.4] }); flock(q, walk([[480, 30], [590, 52, { hat: 'pot' }]], 50), 50); }); front(g, 'sunset'); D.finish(g, { vig: 0.2 }); big(g, '24 vs 100', 480, 128, 150, { max: 860, a: '#ffffff', b: '#ffd98a', rot: -0.03 });
    },
  };
  TH.NAMES = { hook: '01-vorgriff', start: '02-level-1', crush: '03-decke-platt', build: '04-bauphase', toast: '05-level-3-toast', umbrella: '06-level-4-schirme', gear: '07-level-5-riesenente', twist: '08-wendung', win: '09-ende', levels: '10-alle-level', thumbA: '11-vorschaubild-a', thumbB: '12-vorschaubild-b' };
  TH.render = (id) => { global.EBS.KnockoutTugwarArt.install(global.EBS.KnockoutArt); const cv = layer(W, HH), g = cv.getContext('2d'); D.begin(); SCENES[id](g); return cv; };
})(window);
