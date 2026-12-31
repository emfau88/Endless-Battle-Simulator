/* 24 Marbles Build One Treehouse · Bauteile als feste Lagen (R62).
 *
 * Jedes Teil aus plan.js wird je Tageszeit und Schaden einmal gezeichnet, beleuchtet und danach nur noch gesetzt.
 * Schaden (0 heil, 1 angeknabbert, 2 fast durch): Bissspuren am Rand und Risse, für alle Teile gleich gerechnet.
 * Bruchstücke sind gezackte Ausschnitte derselben Lage, damit jedes Teil als es selbst auseinanderfällt. */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.Treehouse, Q = T.Art, { D, A, MOODS, LAMPS, plank, floor, rail, wall, windowAt, roof, ladder, rope, lantern, flag, slingshot, toast, gear, metal, popGun, waterGun, umbrella, blanket, lamp, tree, foliage } = Q, { F1, F2, F3, PARTS } = T, { INK, TAU, H, shape, ell, rr, line, layer, glow, bake, keep, clip, poly } = D;
  const LUM = { night: 1, dusk: 0.85, sunset: 0.5 };
  /** Lage im Maß des Baums: f zeichnet, danach Tageslicht (mood) und Lampen. q: Pixel je Einheit. */
  function sprite(key, x, y, w, h, mood, f, o = {}) {
    const q = o.q || 1.5; return keep(`th|${mood}|${key}`, () => {
      const M = MOODS[mood], v = bake(x * q, y * q, w * q, h * q, (g) => {
        LAMPS.length = 0; D.lit(g, x * q, y * q, w * q, h * q, (z) => {
          z.save(); z.scale(q, q); f(z); z.restore(); const amb = o.amb === undefined ? M.amb : o.amb; if (amb) { const c = layer(w * q, h * q); c.getContext('2d').drawImage(z.canvas, 0, 0); z.save(); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'multiply'; z.fillStyle = amb; z.fillRect(0, 0, c.width, c.height); z.globalCompositeOperation = 'destination-in'; z.drawImage(c, 0, 0); z.restore(); }
        }, { top: M.top, low: M.low, rim: [[(M.moon || (M.sun && M.sun[0] < 700) ? 2.6 : -2.6) * q * (o.flip ? -1 : 1), 2.6 * q, M.rim, o.rim || 0.6]] });
        if (o.after) { g.save(); g.scale(q, q); o.after(g); g.restore(); } const k = LUM[mood] || 0.18; for (const [a, b, r, c, s, core] of LAMPS) glow(g, a * q, b * q, r * q, c, s * (core ? 1 : k)); LAMPS.length = 0;
      }); Object.assign(v, { x, y, w, h }); return v;
    });
  }

  // ------------------------------------------------------------------ Bauteile je Level
  const toastMark = (g) => toast(g, 36, 22, 0.55, 0), PALE = ['#f0c98a', '#e6b872', '#f4d49c'], IRON = '#b9835a';
  const brace = (g, a, b, y) => { for (const [w, c] of [[19, INK], [13, '#9a6230']]) line(g, c, w, (z) => { z.moveTo(a, y + 10); z.lineTo(b, y + 10 + Math.min(120, Math.abs(a - b) * 0.75)); }); };
  function lights(g, x0, y0, x1, y1, sag, n) { const P = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 4 * sag * k * (1 - k)]; line(g, INK, 4, (z) => { z.moveTo(x0, y0); for (let i = 1; i <= 20; i++) z.lineTo(...P(i / 20)); }); for (let i = 1; i < n; i++) { const [x, y] = P(i / n), c = ['#ffd76a', '#ff8a7a', '#8fe0ff', '#b6f25a'][i % 4]; shape(g, c, 2.6, ell(x, y + 9, 7, 9)); lamp(x, y + 9, 34, c, 0.6); } }
  const tower = (g, x) => { wall(g, x - 54, x + 54, F2 - 112, F2 - 10, { cs: PALE }); windowAt(g, x, F2 - 62, 36, 46); roof(g, x, F2 - 110, 136, 104, '#4f86d8'); flag(g, x, F2 - 210, 60, '#ffd23a', { s: 0.8 }); };
  const hut = (g) => { wall(g, -262, -84, F1 - 136, F1 - 10); windowAt(g, -206, F1 - 78, 42, 46); windowAt(g, -136, F1 - 78, 42, 46); };
  const X0 = [0, 0, -262, -312, -312, -312, -312], X1 = [0, 0, 262, 318, 318, 318, 318];
  const DRAW = {
    blanket: (g) => blanket(g, -302, -374, -56, -374, 52), ladder: (g) => ladder(g, -190, F1, 0), braceL: (g, lv) => brace(g, X0[lv] + 26, -46, F1), braceR: (g, lv) => brace(g, X1[lv] - 26, 46, F1),
    f1: (g, lv) => { floor(g, X0[lv], X1[lv], F1, { brace: false, c: lv >= 5 ? IRON : undefined }); if (lv === 4) { lantern(g, -292, F1 + 40); lantern(g, 300, F1 + 40); } },
    f2: (g, lv) => floor(g, lv === 3 ? -40 : -286, lv === 3 ? 262 : 300, F2, { brace: false, seed: 3, c: lv >= 5 ? IRON : undefined }), f3: (g) => floor(g, -196, 206, F3, { brace: false, seed: 5, c: IRON }),
    rail: (g, lv) => (lv === 2 ? rail(g, -256, -64, F1 - 10, 34) : rail(g, -36, 160, F2 - 10, 30)), awning: (g) => { rope(g, -318, -444, -292, -402, 0, 5); rope(g, -52, -444, -62, -402, 0, 5); blanket(g, -296, -404, -60, -404, 16, { patch: true }); },
    slingA: (g) => slingshot(g, 210, F2 - 11, 0.92, 1), slingB: (g, lv) => slingshot(g, lv === 2 ? 210 : 282, F1 - 11, lv === 2 ? 0.95 : 0.9, 1),
    hut, roof: (g, lv) => (lv === 3 ? roof(g, -173, F1 - 134, 214, 92, '#e2953a') : lv === 5 ? roof(g, 3, F2 - 110, 236, 104, '#d9503f') : roof(g, 4, F3 - 114, 260, 118, '#e24a4a', { flat: 0.12 })),
    flag: (g, lv) => flag(g, [0, 0, 40, -173, 0, 3, 4][lv], [0, 0, F1 - 10, F1 - 222, 0, F2 - 210, F3 - 230][lv], [0, 0, 150, 84, 0, 76, 74][lv], '#ff7a3a', { mark: toastMark }),
    ladder2: (g, lv) => ladder(g, lv === 3 ? 104 : 34, F2, F1), ladder3: (g) => ladder(g, -136, F3, F2),
    hutR: (g) => { wall(g, 86, 232, F1 - 128, F1 - 10, { cs: ['#9fc4e8', '#86b0dc', '#a9cdee', '#93bbe4'] }); windowAt(g, 160, F1 - 74, 48, 48, { round: true }); },
    popL: (g, lv) => (lv < 6 ? popGun(g, -246, F2 - 11, 0.86, -1, lv === 4 ? -0.6 : -0.3) : popGun(g, -330, F2 + 8, 0.7, -1, -0.3)), popR: (g, lv) => (lv < 6 ? popGun(g, 262, F2 - 11, 0.86, 1, lv === 4 ? -0.6 : -0.3) : popGun(g, 334, F2 + 8, 0.7, 1, -0.3)),
    shadeL: (g) => umbrella(g, -206, -566, 92, '#ff6f61', -0.08), shadeR: (g) => umbrella(g, 222, -562, 90, '#4fb3f0', 0.08), shadeM: (g) => umbrella(g, 16, -640, 116, '#ffc23a', 0),
    gearL: (g) => gear(g, -318, F1 - 176, 62, 12, '#d9973a', 0.2), gearR: (g) => { gear(g, 332, F1 - 168, 54, 11, '#c98a52', 0.5); gear(g, 246, F1 - 236, 36, 9, '#e8b24a', 0.1); },
    boxL: (g) => { metal(g, -300, -84, F1 - 110, F1 - 11, '#c98a52'); windowAt(g, -240, F1 - 61, 42, 42, { round: true }); windowAt(g, -152, F1 - 61, 42, 42, { round: true }); }, boxR: (g) => { metal(g, 82, 300, F1 - 110, F1 - 11, '#8fa3c4'); windowAt(g, 142, F1 - 61, 42, 42, { round: true }); gear(g, 236, F1 - 61, 32, 9, '#e8b24a', 0.3); },
    cabin: (g, lv) => { if (lv === 5) { wall(g, -96, 102, F2 - 112, F2 - 10); windowAt(g, -46, F2 - 62, 40, 46); windowAt(g, 54, F2 - 62, 40, 46); } else { wall(g, -104, 112, F3 - 116, F3 - 10, { cs: ['#f4d49c', '#f0c98a', '#ffe0ac'] }); windowAt(g, -54, F3 - 64, 40, 48); windowAt(g, 60, F3 - 64, 40, 48); } },
    glove: (g) => Q.glove(g, 306, F1 - 60, 0, 0.95), towerL: (g) => tower(g, -232), towerR: (g) => tower(g, 238), water: (g) => waterGun(g, 214, 6, 0.9, 1), waterL: (g) => waterGun(g, -226, 6, 0.9, -1),
    lights: (g, lv) => { if (lv === 5) return lights(g, -278, F2 + 14, 292, F2 + 14, 26, 12); lights(g, -304, F1 + 14, 304, F1 + 14, 46, 14); },
  };
  /** Teile vor den Murmeln; alle anderen liegen dahinter. */
  const FRONT = new Set(['blanket', 'rail', 'slingA', 'slingB', 'popL', 'popR', 'lights', 'water', 'waterL', 'glove', 'flag']);
  const PAD = 84;
  /** Bissspuren und Risse in ein fertiges Teil schneiden. */
  function chew(g, p, d) {
    const [id, x, y, w, h] = p, s = x === 0 ? 1 : Math.sign(x), n = (d === 1 ? 2 : 5) + (w > 260 ? 2 * d : 0), seed = id.length * 7 + Math.round(Math.abs(x)); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const wide = w > h * 2.4, u = H(i, seed), v = H(i, seed + 1), a = wide ? x + w * (u - 0.5) * 0.92 : x + s * w * (0.5 - 0.1 * v), b = wide ? y + (v > 0.5 ? -1 : 1) * h * 0.42 : y + h * (u - 0.5) * 0.86, r = (wide ? 9 : 12) + 7 * H(i, seed + 2) + 3 * d;
      const arcs = [[-0.7, 0.1], [0, -0.25], [0.7, 0.1]].map(([k, o]) => [a + (wide ? k * r : o * r * s), b + (wide ? o * r : k * r), r * 0.62]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = INK; for (const [X, Y, R] of arcs) { g.beginPath(); g.arc(X, Y, R + 3.4, 0, TAU); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const [X, Y, R] of arcs) { g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill(); }
    }
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 1 + 2 * d; i++) { let a = x + w * (H(i, seed + 5) - 0.5) * 0.8, b = y + h * (H(i, seed + 6) - 0.5) * 0.5; line(g, 'rgba(40,14,30,0.75)', 3.2, (z) => { z.moveTo(a, b); for (let k = 0; k < 4; k++) { a += 15 * (H(i * 5 + k, seed + 7) - 0.5) * 2; b += 7 + 11 * H(i * 5 + k, seed + 8); z.lineTo(a, b); } }); } g.globalCompositeOperation = 'source-over';
  }
  const partOf = (lv, i, d, mood) => { const p = PARTS[lv][i]; return sprite(`teil|${lv}|${i}|${d}`, p[1] - p[3] / 2 - PAD, p[2] - p[4] / 2 - PAD, p[3] + 2 * PAD, p[4] + 2 * PAD, mood, (g) => DRAW[p[0]](g, lv), { after: d ? (g) => chew(g, p, d) : null }); };
  const damage = (p) => { const k = p.hp / p.hp0; return k > 0.7 ? 0 : k > 0.34 ? 1 : 2; };
  /** Bruchstück c aus einem Raster nx mal ny: gezackter Ausschnitt, Mitte im Nullpunkt. */
  function chipOf(lv, i, c, nx, ny, mood) {
    const p = PARTS[lv][i], w = p[3] / nx, h = p[4] / ny, cx = p[1] + p[3] * ((c % nx + 0.5) / nx - 0.5), cy = p[2] + p[4] * ((Math.floor(c / nx) + 0.5) / ny - 0.5), full = partOf(lv, i, 1, mood), m = 1.16;
    return keep(`th|${mood}|stück|${lv}|${i}|${c}|${nx}|${ny}`, () => { const q = 1.2, v = bake(-w * m * q, -h * m * q, 2 * w * m * q, 2 * h * m * q, (g) => { g.scale(q, q); const pts = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, e = 0.86 + 0.3 * H(k, c * 7 + i); let X = Math.cos(a) * 1.35, Y = Math.sin(a) * 1.35; X = Math.max(-1, Math.min(1, X)); Y = Math.max(-1, Math.min(1, Y)); pts.push([X * w / 2 * e, Y * h / 2 * e]); } clip(g, poly(pts), () => g.drawImage(full.c, full.x - cx, full.y - cy, full.w, full.h)); g.globalCompositeOperation = 'source-atop'; line(g, INK, 5, (z) => { poly(pts)(z); }); }); Object.assign(v, { x: -w * m, y: -h * m, w: 2 * w * m, h: 2 * h * m }); return v; });
  }

  // ------------------------------------------------------------------ Baum und Kulisse
  const treeOf = (mood) => sprite('baum', -500, -860, 1010, 910, mood, (g) => tree(g), { q: 1.35 });
  const leavesOf = (mood, hi) => sprite('laub|' + hi, -470, -620, 950, 230, mood, (g) => foliage(g, hi ? [[-392, -470, 50], [402, -466, 50], [-352, -540, 40], [366, -536, 40]] : [[-372, -470, 56], [392, -462, 56], [-330, -532, 44], [352, -528, 44]]), { q: 1.35 });
  const crumbsOf = (mood) => sprite('krümel', 20, -10, 260, 50, mood, (g) => Q.crumbs(g));
  const doorway = (mood) => sprite('türauf', -70, -150, 150, 170, mood, (g) => { Q.door(g, 4, -62, 1); shape(g, D.lin(g, 0, -130, 0, -10, '#ffe9a8', '#e89a3c'), 0, (z) => z.rect(-20, -90, 48, 78)); lamp(4, -76, 150, '#ffc65a', 0.6, true); });
  const doorLeaf = (mood) => sprite('türblatt', -8, -130, 60, 150, mood, (g) => { shape(g, D.lin(g, 0, 0, 34, 0, '#96302e', '#e4685a', '#b8423a'), 3.5, rr(0, -112, 34, 112, 12)); shape(g, '#ffd35a', 2.5, ell(26, -50, 5, 5)); });
  const backOf = (mood) => keep(`th|kulisse|${mood}`, () => bake(0, 0, 1920, 1080, (g) => Q.backdrop(g, mood), 1.4));
  const frontOf = (mood) => keep(`th|gras|${mood}`, () => bake(0, 900, 1920, 180, (g) => Q.front(g, mood)));
  Object.assign(Q, { sprite, partOf, chipOf, damage, FRONT, treeOf, leavesOf, crumbsOf, doorway, doorLeaf, backOf, frontOf, LUM });
})(typeof window !== 'undefined' ? window : globalThis);
