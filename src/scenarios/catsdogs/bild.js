/* CATS VS DOGS · Bild (R56, C2 bis C4): setzt die festen Lagen zusammen und bewegt sie.
 *
 * Liest das Spiel nur. Jede Bewegung hängt an der Spielzeit und an festen Hashwerten, nie an der Zahl gezeichneter Bilder
 * (Sprung-Regel). Reihenfolge: Ort, Festungen, Kämpfer, Geschosse, Vordergrund, Bretter, Kopfzeile, Licht, Schrift. */
(function (global) {
  'use strict';
  const EBS = global.EBS, X = EBS.CatsDogs, D = X.Draw, { C, GEO, U, Y, tip, roll, reach, ride, HOOK, WIN, NAME } = X, { GROUND, FORT, STRIP, SEAM, K, SLOT_Y, PLATE, SW } = GEO, TITLE = 610, SUB = 678;
  const { W, HH, TAU, INK, lerp, clamp, H, mix, shape, ell, rr, poly, lin, rad, text, team, CATS, DOGS, BEAN, BISCUIT, CHONK, PIP, crit, at, line, clip, add, emit, glow, bake, keep, blit, spot, star, pawMark, bone, big, sparks, tag, LIGHT, WORLDS } = D;
  const smooth = X.smooth, pop = D.A.pop, fade = (a, sec, out = 0.25) => clamp((sec - a) / out), sin = Math.sin, abs = Math.abs;
  const LV = [['', 'BOX', 'KNIGHTS', 'PIRATES', 'TUNA TANK', 'ROBOT', 'SPACE KING'], ['', 'KENNEL', 'KNIGHTS', 'PIRATES', 'BOWL TANK', 'ROBOT', 'SPACE KING']];
  const PLACE = { yard: 'THE GARDEN', room: 'THE LIVING ROOM', moon: 'THE MOON', win: 'AND THE WINNER IS…' }, GRADE = { yard: {}, room: { warm: 'rgba(255,140,50,0.34)', cool: 'rgba(60,90,255,0.34)', vig: 0.42 }, moon: {} };

  // ------------------------------------------------------------------ Feste Lagen
  const L0 = (key, x, y, w, h, f, k) => keep(key, () => bake(x, y, w, h, f, k));
  const place = (w) => L0('ort|' + w, 0, 0, W, HH, (q) => WORLDS[w][0](q)), front = (w) => L0('vorn|' + w, 0, 900, W, 180, (q) => WORLDS[w][1](q));
  const boardOf = (s, w) => L0(`brett|${s}|${w}`, s ? 940 : 0, 60, 980, 360, (q) => D.boardBack(q, !!s, w)), slotsOf = (s, w) => L0(`fach|${s}|${w}`, s ? 940 : 0, 90, 980, 340, (q) => D.boardFront(q, !!s, w)), slotOn = (s, w, id) => L0(`fachan|${s}|${w}|${id}`, X.slotX(id, s) - 110, PLATE - 26, 220, 110, (q) => D.boardFront(q, !!s, w, [id], id));
  const cross = (s, sh) => L0(`kreuz|${s}|${sh}`, -70, -70, 140, 140, (q) => D.cross(q, !!s, 0, 32, sh)), headBack = () => L0('kopf', 0, 0, W, 90, (q) => D.headBack(q)), headFront = (s, lv, low) => L0(`kopf|${s}|${lv}|${low}`, s ? 900 : 0, 0, 1020, 130, (q) => D.headFront(q, !!s, lv, low));
  const MOOD = { a: ['', 'grit'], b: ['hit', 'open'], c: ['fear', 'open'], d: ['win', 'happy'], e: ['dizzy', 'open'], f: ['sad', 'sad'], g: ['', 'open'], h: ['', 'happy'], i: ['', 'line'] };
  /** Festung ohne Rauch, Füße im Nullpunkt; Schaden in drei Stufen (heil, Risse, Stück fehlt). */
  const fortOf = (s, lv, dm, m, w, bare = false) => { const q = dm > 0.5 ? 0.62 : dm > 0.22 ? 0.3 : 0; return L0(`burg|${s}|${lv}|${q}|${m}|${w}|${bare}`, -470, -560, 940, 600, (g) => D.fort(g, 0, !!s, lv, { y: 0, k: K, dm: q, mood: MOOD[m][0], mouth: MOOD[m][1], calm: true, bare, L: LIGHT[w] })); };
  const RB = 54, bodyOf = (s, who, lv, m, ph, w, plaster) => L0(`tier|${s}|${who}|${lv}|${m}|${ph}|${w}|${plaster}`, -2.5 * RB, -2.5 * RB, 5 * RB, 5 * RB, (g) => {
    const dog = !!s, M = who === 'h' ? (dog ? BISCUIT : BEAN) : who === 'c' ? (dog ? PIP : CHONK) : (dog ? DOGS : CATS)[who], L = LIGHT[w], r = RB; D.lit(g, -2.5 * r, -2.5 * r, 5 * r, 5 * r, (q) => at(q, 0, 0, () => {
      crit(q, { x: 0, y: 0, r, M, dog, look: [0.8, m === 'c' ? -0.2 : 0], brow: MOOD[m][0] || m === 'h' ? 0 : 0.8, mood: MOOD[m][0], mouth: MOOD[m][1], id: (who === 'h' ? 9 : who === 'c' ? 5 : who) + 10 * s, feet: true, t: 1.3 + ph * 0.21, wag: m === 'd' || m === 'h' ? 1 : 0.5 }); D.scarf(q, r, dog, 0.2 + ph * 0.225); D.hat(q, lv, r, dog); if (plaster) D.plaster(q, -r * 0.44, -r * 0.42, r / 74, -0.5); if (lv === 6) D.glass(q, 0, -r * 0.1, r * 1.34, team(dog).hi);
    }), { top: 'rgba(255,250,225,0.5)', low: L.low, y0: 0.2, y1: 0.78, rim: [[-r * 0.17, 0, s ? L.cool : L.warm, 0.8], [0, r * 0.13, L.key, 0.55]] });
  });
  const armOf = (s, lv, w) => L0(`waffe|${s}|${lv}|${w}`, -RB, -2.2 * RB, 2.9 * RB, 3.2 * RB, (g) => D.lit(g, -RB, -2.2 * RB, 2.9 * RB, 3.2 * RB, (q) => { q.translate(-RB * 0.98, -RB * 0.34); D.weapon(q, lv, RB, !!s, 0); }, { top: 'rgba(255,250,225,0.4)', low: 'rgba(50,20,90,0.28)', rim: [[-6, 0, s ? LIGHT[w].cool : LIGHT[w].warm, 0.6]] }));
  const nameOf = (s) => L0('name|' + s, -130, -40, 260, 90, (g) => tag(g, s ? 'BISCUIT' : 'BEAN', 0, 0, !!s, 52)), shade = () => L0('schatten', -100, -26, 200, 52, (g) => D.shadow(g, 0, 0, 98, 24, 0.62), 0.5);
  const ballOf = (s, i, m) => L0(`murmel|${s}|${i}|${m}`, -96, -96, 192, 192, (g) => { const t = team(!!s); D.lit(g, -96, -96, 192, 192, (q) => crit(q, { x: 0, y: 0, r: GEO.R, M: (s ? DOGS : CATS)[i], dog: !!s, id: i * 3 + s, look: [0, 0.5], mouth: ['line', 'happy', 'open'][m], t: 0.8 }), { top: 'rgba(255,255,240,0.5)', low: 'rgba(40,8,80,0.36)', y0: 0.22, y1: 0.8, rim: [[0, 8, '#fff4d8', 0.7], [s ? 8 : -8, 0, t.hi, 0.6]] }); });
  const ballShade = () => L0('murmelschatten', -56, -56, 112, 112, (g) => { g.fillStyle = rad(g, 0, 0, GEO.R * 0.3, GEO.R * 1.2, 'rgba(12,0,34,0.55)', 'rgba(12,0,34,0)'); g.fillRect(-56, -56, 112, 112); }, 0.5);
  const puffOf = (c) => L0('wolke|' + c, -64, -64, 128, 128, (g) => D.puff(g, 0, 0, 62, c, 1)), ammoOf = (k, s) => L0(`schuss|${k}|${s}`, -120, -80, 240, 160, (g) => D.lit(g, -120, -80, 240, 160, (q) => D.ammo(q, k, !!s), { top: 'rgba(255,250,225,0.4)', low: 'rgba(40,10,80,0.35)' }));
  const fire = (n) => L0('feuer|' + n, -320, -320, 640, 640, (g) => { D.cloud(g, 0, -10, 135, 115, 15, 42, n, '#8a5a68', '#2f1838', 0.96); D.cloud(g, 0, 0, 102, 92, 14, 42, n + 9, '#ff7a24', '#b8203a'); D.cloud(g, 0, 0, 66, 60, 12, 36, n + 17, '#ffc23a', '#ff6a1f'); glow(g, 0, 0, 120, '#ffd98a', 0.45); glow(g, 0, 0, 280, '#ff8a2a', 0.22); }, 0.6), smokeOf = (n) => L0('qualm|' + n, -200, -200, 400, 400, (g) => D.cloud(g, 0, 0, 120, 95, 16, 46, n, '#a08a98', '#43304e', 0.9), 0.6);
  const brawlOf = (n, a, b) => L0(`rauferei|${n}|${a}|${b}`, -260, -220, 520, 380, (g) => D.brawl(g, 0, -20, 96, 8 + n * 5, [a, b])), sucker = () => L0('sauger', -430, -490, 780, 530, (g) => D.vacuum(g, 0, 0, 1)), sling = (k) => L0('katapult|' + k, -190, -130, 380, 180, (g) => D.lit(g, -190, -130, 380, 180, (q) => (k ? D.catapultArm(q) : D.catapultBase(q)), { top: 'rgba(255,246,214,0.5)', low: 'rgba(46,18,92,0.42)' }));
  const rocketOf = (s, lv) => L0(`rakete|${s}|${lv}`, -190, -210, 380, 340, (g) => D.lit(g, -190, -210, 380, 340, (q) => D.rocket(q, !!s, lv), { ...LIGHT.moon, rim: [[-11, 0, '#7fd0ff', 0.8], [9, -5, '#ffb46a', 0.8], [0, 10, '#ffffff', 0.5]] })), hand = (s) => L0('kralle|' + s, 40, -70, 230, 140, (g) => D.lit(g, 40, -70, 230, 140, (q) => D.arm(q, !!s, true), { top: 'rgba(255,246,214,0.45)', low: 'rgba(46,18,92,0.4)' }));
  const words = (s, size, a, b) => L0(`wort|${s}|${size}|${a}|${b}`, -640, -size * 0.95, 1280, size * 2, (g) => big(g, s, 0, 0, size, { a, b, max: 1180 }));

  // ------------------------------------------------------------------ Festungen und ihre Attacken
  function fortX(G, S) { const A = S.atk; return FORT[S.s] + (S.s ? -1 : 1) * (A && A.lv === 4 ? roll(G.t - A.t) : 0); }
  function fort(g, G, S) {
    const s = S.s, d = s ? -1 : 1, t = G.t, w = G.world, x = fortX(G, S), A = S.atk, q = A ? t - A.t : 9, dm = 1 - S.hp / S.hp0, hit = t - S.hitAt, foe = G.sides[1 - s], fell = G.over && G.over.s === s ? t - G.over.t : -1, evo = S.evo ? t - S.evo.t : -1;
    const lure = G.lure && G.lure.kind !== s, m = fell >= 0 || hit < 0.4 ? 'b' : G.over ? 'd' : (G.vac && t - G.vac.t < C.VAC - 2) || S.hp < 170 || (G.last && G.last.s !== s && t - G.last.t < 3) ? 'c' : evo > 0.8 || lure || t - foe.hitAt < 0.9 ? 'd' : 'a';
    let y = GROUND, rot = 0, sx = 1, sy = 1 + 0.006 * sin(t * 2.4 + s * 2), ox = 0; if (S.lv === 6) { y += 7 * sin(t * 1.7 + s) - 6; rot = 0.012 * sin(t * 1.1 + s * 2); }
    if (hit < 0.4) { const k = (1 - hit / 0.4) * S.hit; ox -= d * 11 * k; rot -= d * 0.028 * k * sin(hit * 40); } if (t - S.bonk < 0.3) { const k = sin((t - S.bonk) / 0.3 * Math.PI); ox += d * 14 * k; rot += d * 0.03 * k; }
    if (A) { if (A.lv === 1) rot += d * 0.05 * (sin(clamp((q - 0.12) / 0.3) * Math.PI) + sin(clamp((q - 0.52) / 0.3) * Math.PI)); if (A.lv === 3) for (const c of [0.45, 0.75, 1.05]) if (q > c && q < c + 0.25) { const k = 1 - (q - c) / 0.25; ox -= d * 12 * k; } if (A.lv === 4) { y += 2.5 * sin(q * 60) * (q < 3.3 ? 1 : 0); if (q > 1.35 && q < 1.8) { const k = 1 - (q - 1.35) / 0.45; ox -= d * 30 * k; rot -= d * 0.05 * k; } } if (A.lv === 6 && q > 0.85 && q < 2.4) ox -= d * 8 + 3 * sin(q * 70); }
    if (evo >= 0) { if (evo < 0.8) { ox += 5 * sin(evo * 70) * evo; sy *= 1 + 0.06 * sin(evo * 30); sx = 1 - 0.05 * evo; } else { const k = pop(evo - 0.8, 0.45); sx = sy = lerp(0.72, 1, k); } }
    if (fell >= 0) { y += 46 * smooth(fell / 2.8); rot = d * -0.16 * smooth(fell / 2.6); ox += 7 * sin(fell * 50) * (1 - smooth(fell / 3)); }
    if (evo >= 0) { const k = clamp(evo / 0.4) * fade(evo, 2.6, 0.5); g.save(); g.globalAlpha = k; D.rays(g, x, Y(830), 560, 'rgba(255,232,120,0.62)', 20, t * 0.25); g.restore(); glow(g, x, Y(830), 360, '#ffc21f', 0.34 * k); }
    const claw = A && A.lv === 5; g.save(); g.translate(x + ox, y); g.rotate(rot); g.scale(sx, sy); const v = fortOf(s, S.lv, dm, m, w, !!claw); blit(g, v); if (evo > 0.25 && evo < 1.25) { g.globalCompositeOperation = 'lighter'; const k = evo < 0.8 ? (evo - 0.25) / 0.55 : 1 - (evo - 0.8) / 0.45; for (let i = 0; i < 3; i++) { g.globalAlpha = clamp(k); g.drawImage(v.c, v.x, v.y, v.w, v.h); } } g.restore();
    if (evo > 0.6 && evo < 1.1) glow(g, x, Y(820), 480, '#fff6d0', 0.8 * (1 - abs(evo - 0.8) / 0.3)); if (evo >= 0.8) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + evo * 0.8, k = smooth((evo - 0.8) / 0.7), px = x + 230 * k * Math.cos(a), py = Y(800) + 154 * k * sin(a), o = fade(evo, 2.5, 0.6); glow(g, px, py, 40, '#ffe27a', 0.7 * o); star(g, px, py, (10 + 10 * H(i, 63)) * o, '#fffbd0', 2.5, i + t); }
    if (dm > 0.22 && evo < 0.8) D.smolder(g, x + ox, y, !!s, S.lv, Math.min(0.9, dm), K, t); if (fell >= 0) for (let i = 0; i < 9; i++) { const a = (t * 0.7 + i / 9) % 1; spot(g, puffOf('#4a3c5c'), x + 160 * (H(i, 5) - 0.5) - d * 46 * a, y - 70 - 250 * a, 0.55 + 1.45 * a, 0, 0.75 * (1 - a)); }
    if (A && A.lv === 2) catapult(g, s, q); if (claw) clawArm(g, G, S, q);
    if (G.vac || !G.lure || G.lure.kind === s) return; if (G.lure.kind === 0) { const px = x + d * 46, py = 1012 - K * [0, 132, 262, 246, 280, 300, 262][S.lv]; at(g, px, py, () => { shape(g, lin(g, 0, -9, 0, 9, '#ffffff', '#8a98ba', '#4a5474'), 4, rr(-26, -9, 58, 18, 8)); shape(g, '#ff3048', 0, ell(0, -9, 6, 4)); }, 0.8, d < 0 ? 2.75 : 0.4); }
  }
  function catapult(g, s, q) {
    const d = s ? -1 : 1, k = pop(q / 0.3, 1) * fade(q, 2.45, 0.25), a = q < 0.95 ? lerp(-0.08, -0.32, smooth(q / 0.8)) : lerp(-0.32, 1.5, smooth((q - 0.95) / 0.13)) + 0.14 * sin((q - 1.08) * 26) * Math.exp(-(q - 1.08) * 6) * (q > 1.08 ? 1 : 0); if (k <= 0) return;
    g.save(); g.translate(FORT[s] + d * 252, GROUND + 18); g.scale(d * k * U, k * U); blit(g, sling(0)); g.translate(0, -84); g.rotate(a); g.scale(-1, 1); blit(g, sling(1)); if (q < 0.95) { g.save(); g.translate(144, -34); blit(g, ammoOf('ball', s)); g.restore(); } g.restore();
  }
  /** Teleskoparm: Rohr von der Schulter bis zur Hand, Ringe wandern mit. */
  function clawArm(g, G, S, q) {
    const s = S.s, d = s ? -1 : 1, A = S.atk, r = reach(q), x0 = FORT[s] + d * K * 120, y0 = GROUND - K * 172, x1 = tip(s, 5)[0] + d * (A.far - 115) * r - d * 48, y1 = lerp(GROUND - K * 200, A.fort ? Y(800) : 952, r) + 10 * sin(q * 26) * (A.grab.length ? 1 : 0.3), a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
    g.save(); g.translate(x0, y0); g.rotate(a); shape(g, lin(g, 0, -18, 0, 18, '#7d8cb0', '#ffffff', '#c9d4ea', '#6c7a9c'), 5, rr(0, -17, L, 34, 11)); for (let u = 32; u < L; u += 36) line(g, 'rgba(40,40,80,0.5)', 4, (z) => { z.moveTo(u, -15); z.lineTo(u, 15); }); const t = team(!!s); shape(g, rad(g, -9, -11, 2, 40, t.hi, t.c, t.dk), 5, ell(0, 0, 38, 38)); g.restore();
    g.save(); g.translate(x1, y1); g.rotate(d > 0 ? a * 0.5 : Math.PI + (a > 0 ? a - Math.PI : a + Math.PI) * 0.5); g.scale(1.25 * U, d * 1.25 * U); g.translate(-84, 0); blit(g, hand(s)); g.restore();
  }
  /** Strahl mit pulsierender Dicke. */
  function ray(g, x0, y0, x1, y1, s, k, t) { if (k <= 0) return; const col = s ? '#35a0ff' : '#ff8a1f'; D.beam(g, x0, y0, x1, y1, col, 17 * k * (1 + 0.12 * sin(t * 47))); }
  function beams(g, G) {
    const t = G.t; for (const S of G.sides) { const A = S.atk; if (!A || A.lv !== 6) continue; const q = t - A.t, s = S.s, d = s ? -1 : 1, [x0, y0] = tip(s, 6), x1 = FORT[1 - s] - d * 116; if (q < 0.9) { glow(g, x0, y0, 60 + 130 * q, s ? '#6fc4ff' : '#ffb04a', 0.5 + 0.5 * q); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 5, k = 70 * (1 - ((q * 1.6 + i / 7) % 1)); glow(g, x0 + k * Math.cos(a), y0 + k * sin(a), 18, '#ffffff', 0.8); } } else { const k = smooth((q - 0.85) / 0.12) * fade(q, 2.5, 0.25); ray(g, x0, y0, lerp(x0, x1, smooth((q - 0.85) / 0.16)), lerp(y0, Y(806), smooth((q - 0.85) / 0.16)), s, k, t); if (q > 1 && q < 2.45) { glow(g, x1, Y(806), 120, '#ffffff', 0.55 * k); sparks(g, x1, Y(806), 16, 120, 12, s ? '#a8e0ff' : '#ffd36a', Math.floor(t * 20)); } } }
    const Q = G.duel; if (!Q || Q.done) return; const q = t - Q.t, k = smooth((q - 0.9) / 0.2), cx = 960 + 430 * clamp(Q.p, -1, 1) + 5 * sin(t * 33), cy = Y(812) + 3 * sin(t * 27); for (const s of [0, 1]) { const [x0, y0] = tip(s, 6), d = s ? -1 : 1; if (q < 1) glow(g, x0, y0, 60 + 160 * q, s ? '#6fc4ff' : '#ffb04a', 0.5 + 0.5 * q); ray(g, x0, y0, lerp(x0, cx - d * 20, smooth((q - 0.9) / 0.25)), lerp(y0, cy, smooth((q - 0.9) / 0.25)), s, k, t); }
    if (q > 1.05) { const z = 0.6 + 0.07 * sin(t * 21) + 0.25 * abs(Q.p); spot(g, fire(4), cx, cy, z, t * 0.7); glow(g, cx, cy, 230, '#ffe6c0', 0.4); sparks(g, cx, cy, 66, 210, 16, '#ffe6a0', Math.floor(t * 18)); }
  }

  // ------------------------------------------------------------------ Kämpfer
  const HIDE = { gone: 1, in: 1, dead: 1 };
  function fighter(g, G, f) {
    if (HIDE[f.st]) return; const t = G.t, s = f.s, S = G.sides[s], d = s ? -1 : 1, moon = G.world === 'moon', lane = clamp((f.y + 74) / 120), r = (f.hero ? 41 : 34) * (0.93 + 0.14 * lane), gy = GROUND + f.y, a = t - f.tt, beat = t * 8 * (f.hero ? 1 : 0.92 + 0.02 * (f.id % 9)) + f.id;
    let hop = 0, rot = f.rot, x = f.x, sw = 0, m = f.id % 3 ? 'a' : 'g', k = 1, sx = 1, sy = 1, face = f.face; const age = t - f.sw;
    if (f.st === 'walk' && f.mv) { hop = abs(sin(beat)) * (moon ? 15 : 7); rot = 0.05 * sin(beat); sy = 1 + 0.04 * abs(sin(beat)); }
    else if (f.st === 'walk') { sy = 1 + 0.018 * sin(beat * 0.42); m = f.id % 3 ? 'i' : 'g'; }
    else if (f.st === 'fight' || f.st === 'siege') { hop = 3 * abs(sin(beat * 0.7)); if (age < 0.3) { const q = sin(age / 0.3 * Math.PI); x += face * (S.lv > 3 ? -5 : 14) * q; sw = S.lv > 3 ? -0.4 * q : lerp(-0.7, 1.25, clamp(age / 0.14)) * (1 - smooth((age - 0.16) / 0.14)); } else sw = S.lv > 3 ? 0 : -0.35 + 0.1 * sin(beat); }
    else if (f.st === 'drop' || f.st === 'toss') { m = f.st === 'toss' ? 'e' : 'h'; sy = f.st === 'drop' && f.z > 60 ? 1.08 : 1; }
    else if (f.st === 'fly') m = 'b'; else if (f.st === 'dizzy') { m = 'e'; rot = 0.12 * sin(t * 6); }
    else if (f.st === 'chase') { m = 'd'; hop = 20 * abs(sin(beat * 1.25)); rot = 0.1 * sin(beat * 1.25); } else if (f.st === 'flee') { m = 'c'; hop = 11 * abs(sin(beat * 1.2)); rot = -face * 0.1; } else if (f.st === 'suck') { m = 'c'; k = 1 - 0.55 * clamp(a / 0.42); }
    else if (f.st === 'grab') m = 'c'; else if (f.st === 'cheer') { m = 'd'; hop = 40 * abs(sin(t * 6 + f.id * 1.3)); } else if (f.st === 'ride') return;
    if (t - f.ow < 0.16 && f.st !== 'fly') { m = 'b'; x -= face * 5; } const z = f.z + hop, cy = gy - r * 1.02 - z; if (f.z < 5 && hop < 2 && a < 0.2 && f.st === 'walk') { sy = 0.9; sx = 1.08; }
    { const q = clamp(1 - z / 460, 0.25, 1); g.save(); g.translate(x, gy + 2); g.scale(r / 74 * (0.7 + 0.3 * q), r / 74); blit(g, shade(), 0.35 + 0.65 * q); g.restore(); }
    if (f.st === 'drop' && f.z > 40 && f.vz < -120) add(g, () => { for (const u of [-18, 0, 18]) { g.fillStyle = lin(g, 0, cy - 140, 0, cy - 46, 'rgba(255,255,255,0)', 'rgba(255,255,255,0.4)'); g.fillRect(x + u - 3, cy - 140 + abs(u), 6, 92); } });
    const q = r / RB * k; g.save(); g.translate(x, cy + (1 - sy) * r); g.rotate(rot); g.scale(q * face * sx, q * sy); blit(g, bodyOf(s, f.hero ? 'h' : f.i, S.lv, m, Math.floor((t * 7 + f.id) % 4), G.world, f.plaster)); if (!['chase', 'suck', 'cheer', 'grab', 'dizzy', 'toss'].includes(f.st)) { g.translate(RB * 0.98, RB * 0.34); g.rotate(sw); blit(g, armOf(s, S.lv, G.world)); } g.restore();
    if (m === 'e') for (let i = 0; i < 3; i++) { const w = t * 5 + i * TAU / 3; star(g, x + 34 * Math.cos(w), cy - r * 1.25 + 9 * sin(w), 9, '#ffe14a', 3, t * 3); }
    if (f.hero && f.st !== 'fly') spot(g, nameOf(s), x - d * nameGap(G), cy - r * (S.lv === 6 ? 2.12 : S.lv > 1 ? 1.98 : 1.66), 0.76);
  }
  /** Stehen sich die zwei Helden nah, rücken ihre Namensschilder auseinander (jedes zur eigenen Seite). */
  function nameGap(G) { const [a, b] = G.sides.map((S) => S.hero); if (HIDE[a.st] || HIDE[b.st]) return 0; return clamp((128 - (b.x - a.x)) / 2, 0, 64) * clamp((190 - abs(b.x - a.x)) / 60); }
  /** Zähler über der Schlacht: Kämpfer je Seite, dazwischen ein Balken im Verhältnis der beiden Zahlen. */
  const COUNT = [510, 268, 62], countBack = () => L0('zaehler', SEAM - 330, COUNT[0] - 60, 660, 120, (g) => { const [y, w, h] = COUNT; g.save(); g.filter = 'blur(10px)'; shape(g, 'rgba(12,0,34,0.5)', 0, rr(SEAM - w, y - h / 2 + 7, 2 * w, h, h / 2)); g.restore(); shape(g, '#170d2c', 5, rr(SEAM - w, y - h / 2, 2 * w, h, h / 2)); });
  function counter(g, G) {
    const t = G.t; if (G.over || (G.vac && t - G.vac.t > C.VAC - 3)) return; const [y, w, h] = COUNT, x0 = SEAM - w + 5, x1 = SEAM + w - 5, cut = lerp(x0 + 124, x1 - 124, clamp(G.mass)); blit(g, countBack());
    clip(g, rr(x0, y - h / 2 + 5, x1 - x0, h - 10, h / 2 - 5), () => { for (const s of [0, 1]) { const T = team(!!s); g.fillStyle = lin(g, 0, y - h / 2, 0, y + h / 2, mix(T.c, '#ffffff', 0.3), T.c, mix(T.c, INK, 0.3)); g.fillRect(s ? cut : x0, y - h / 2, s ? x1 - cut : cut - x0, h); } g.fillStyle = '#fff6d0'; g.fillRect(cut - 3, y - h / 2, 6, h); });
    for (const S of G.sides) { const s = S.s, k = 1 + 0.16 * clamp(1 - (t - S.nAt) / 0.3), x = s ? x1 : x0, q = s ? -1 : 1; if (s) bone(g, x - 32, y, 18, '#ffffff', -0.5); else pawMark(g, x + 32, y - 1, 18, '#ffffff'); text(g, String(S.n), x + q * 86, y - 1, 48 * k, { lw: 11 }); }
  }

  // ------------------------------------------------------------------ Geschosse und Effekte
  function shotAt(q, a) { if (a < 0) { const k = clamp(1 + a / q.pre); return [lerp(q.x0, q.xm, k), lerp(q.y0, q.ym, k * k)]; } const k = clamp(a / q.sec), x0 = q.pre ? q.xm : q.x0, y0 = q.pre ? q.ym : q.y0; return [lerp(x0, q.x1, k), lerp(y0, q.y1, k) - 4 * q.h * k * (1 - k)]; }
  function shot(g, G, q) {
    if (q.k === 'none') return; const a = G.t - q.t - (q.pre || 0), [x, y] = shotAt(q, a), d = q.s ? -1 : 1; if (a > 0) for (let i = 9; i > 0; i--) { const b = a - i * 0.028; if (b < 0) continue; const [u, v] = shotAt(q, b); spot(g, puffOf(q.k === 'shell' || i < 3 ? '#ffd9a0' : '#f4eae4'), u, v, 0.18 + i * 0.026, 0, 0.5 - i * 0.048); }
    const [x2, y2] = shotAt(q, a + 0.02), spin = q.k === 'shell' ? Math.atan2(y2 - y, x2 - x) : d * (a * (q.k === 'throw' ? 13 : 6)); glow(g, x, y, 70, q.k === 'bomb' ? '#ff8a3a' : q.s ? '#7fc0ff' : '#ffb06a', 0.35); spot(g, ammoOf(q.k, q.s), x, y, q.k === 'cannon' ? 0.74 : 0.68, spin);
  }
  function boom(g, e, a) {
    const k = clamp(a / e.sec), r = e.r / 100, n = 1 + e.id % 3, grow = 0.45 + 0.75 * (1 - (1 - k) ** 3); if (k > 0.12) spot(g, smokeOf(n), e.x, e.y - 60 * k * r, r * (0.8 + 0.9 * k), e.id, 0.85 * (1 - smooth((k - 0.35) / 0.65)));
    if (k < 0.72) spot(g, fire(n), e.x, e.y, r * grow, e.id + k * 0.3, 1 - smooth((k - 0.3) / 0.42)); if (k < 0.35) { glow(g, e.x, e.y, 260 * r, '#ffd890', 0.4 * (1 - k / 0.35)); sparks(g, e.x, e.y, e.r * (0.7 + 2 * k), e.r * (1.5 + 3.4 * k), 12, '#ffd36a', e.id); }
    if (k < 0.5) add(g, () => line(g, '#ffe6b0', 10 * r * (1 - k * 2), (z) => z.ellipse(e.x, e.y, e.r * (0.8 + 4 * k), e.r * (0.7 + 3.4 * k), 0, 0, TAU)), 0.9);
    for (let i = 0; i < 5; i++) { const w = -Math.PI * H(i, e.id), v = 220 + 220 * H(i, e.id + 1), x = e.x + v * a * Math.cos(w) * r * 1.4, y = e.y + v * a * sin(w) * r * 1.4 + 520 * a * a; if (k < 0.95) at(g, x, y, () => shape(g, i % 2 ? '#c98a4a' : '#ffd23a', 3, poly([[-9, -6], [7, -9], [11, 5], [-5, 9]])), (0.7 + 0.6 * H(i, 4)) * (1 - smooth((k - 0.7) / 0.25)), a * 11 + i); }
  }
  const FX = {
    dust(g, e, a) { const k = a / e.sec; for (let i = 0; i < 5; i++) spot(g, puffOf('#f6e6c4'), e.x + (i - 2) * 13 * (0.5 + k), e.y - 5 - 12 * k * H(i, e.id), 0.15 + 0.18 * k, 0, 0.55 * (1 - k)); },
    poof(g, e, a) { const k = a / e.sec; for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + e.id; spot(g, puffOf('#fff4e4'), e.x + 38 * smooth(k) * Math.cos(w), e.y - 22 + 24 * smooth(k) * sin(w), 0.25 * (1 - 0.35 * k), 0, 0.9 * (1 - k)); } star(g, e.x, e.y - 26 - 30 * k, 10 * (1 - k), '#ffe14a', 3, a * 8); },
    hit(g, e, a) { const k = a / e.sec; star(g, e.x, e.y, 21 * pop(k, 0.6) * (1 - 0.4 * k), '#ffffff', 4, e.id, 8, 0.5); star(g, e.x, e.y, 14 * pop(k, 0.6) * (1 - 0.4 * k), '#ffd23a', 0, e.id, 8, 0.5); glow(g, e.x, e.y, 46, '#ffe6a0', 0.35 * (1 - k)); },
    zap(g, e, a) { const k = clamp(a / e.sec), x0 = lerp(e.x, e.x1, clamp(k * 1.5 - 0.35)), y0 = lerp(e.y, e.y1, clamp(k * 1.5 - 0.35)), x1 = lerp(e.x, e.x1, clamp(k * 1.7)), y1 = lerp(e.y, e.y1, clamp(k * 1.7)), c = e.lv === 6 ? '#8dfcff' : e.s ? '#9fd4ff' : '#ffc06a', f = (q) => { line(q, c, 9, (z) => { z.moveTo(x0, y0); z.lineTo(x1, y1); }); line(q, '#ffffff', 3.5, (z) => { z.moveTo(x0, y0); z.lineTo(x1, y1); }); }; add(g, () => f(g)); emit(f); },
    splat(g, e, a) { const k = a / e.sec; star(g, e.x, e.y, 44 * pop(k, 0.5) * (1 - 0.5 * k), '#ffffff', 5, e.id, 10, 0.62); star(g, e.x, e.y, 29 * pop(k, 0.5) * (1 - 0.5 * k), e.s ? '#8fd0ff' : '#ffc46b', 0, e.id, 10, 0.62); },
    muzzle(g, e, a) { const k = a / e.sec, d = e.s ? -1 : 1, b = (e.big ? 1.6 : 1) * U; if (k < 0.4) { glow(g, e.x, e.y, 170 * b, '#ffd98a', 1 - k / 0.4); star(g, e.x + d * 24, e.y, 44 * b * (1 - k), '#fff6c0', 0, e.id, 7, 0.45); } for (let i = 0; i < 5; i++) spot(g, puffOf('#fff2e2'), e.x + d * (20 + 90 * k * (0.4 + i * 0.2)) * b, e.y - 24 * k * H(i, e.id), (0.3 + 0.35 * k) * b, 0, 0.85 * (1 - k)); },
    boom, ouch(g, e, a) { const k = a / e.sec; text(g, 'OUCH!', e.x, e.y - 72 - 46 * smooth(k), 36, { col: '#ffe14a', sc: pop(a, 0.2), a: fade(a, e.sec) }); },
    back(g, e, a) { text(g, "I'M BACK!", clamp(e.x, 130, 1790), e.y - 40 - 16 * smooth(a), 32, { sc: pop(a, 0.2), a: fade(a, e.sec) }); },
    num(g, e, a) { text(g, '-' + e.n, e.x + 26 * (H(e.id, 3) - 0.5), Math.max(560, e.y - 60 * smooth(a / 0.8)), 38 + Math.min(40, e.n / 6), { col: '#ffffff', line: e.s ? '#1a3f96' : '#a8361f', sc: pop(a, 0.18), a: fade(a, e.sec), lw: 13 }); },
    plus(g, e, a) { const n = e.n, z = n > 4 ? 72 : n > 1 ? 54 : 46; text(g, '+' + n, clamp(e.x, 80, 1840), e.y - 10 * smooth(a), z, { col: n > 4 ? '#fff27a' : '#ffffff', sc: pop(a, 0.2), a: fade(a, e.sec), lw: z * 0.24 }); },
  };
  const TOP = { slot: 1, push: 1, star: 1 };

  // ------------------------------------------------------------------ Staubsauger, Laserpunkt, Eichhörnchen, Rakete
  function cleaner(g, G) {
    const q = G.t - G.vac.t, v = X.vacuum(q), n = G.vac.in.length, fat = 1 + 0.02 * n * (G.vac.burp ? 0 : 1), b = q - (C.VAC - 3), kick = b > 0 && b < 0.5 ? sin(b / 0.5 * Math.PI) : 0; if (v.suck) { const nx = v.x - v.f * 264 * v.k, ny = v.y - 31; add(g, () => { for (let i = 0; i < 9; i++) { const u = (i / 9 + G.t * 1.6) % 1, w = 1 - u; line(g, `rgba(205,228,255,${0.5 * sin(u * Math.PI)})`, 5, (z) => z.ellipse(nx - v.f * w * 290, ny - w * 36, 6 + 30 * w, 14 + 80 * w, v.f * 0.2, v.f > 0 ? 1.7 : -1.4, v.f > 0 ? 4.6 : 1.5)); } }); }
    g.save(); g.translate(v.x, v.y + (v.suck ? 2.5 * sin(G.t * 57) : 0)); g.rotate(0.02 * sin(G.t * 9) - 0.12 * v.f * kick); g.scale(v.k * v.f * fat * (1 + 0.12 * kick), v.k * fat * (1 - 0.1 * kick)); blit(g, sucker()); g.restore(); if (b > 0 && b < 1) for (let i = 0; i < 8; i++) spot(g, puffOf('#e8dcc8'), v.x - v.f * (190 + 190 * b * H(i, 2)), v.y - 46 - 150 * b * H(i, 3), 0.3 + 0.85 * b, 0, 0.8 * (1 - b));
  }
  function lure(g, G) {
    const L = G.lure; if (!L) return; const q = G.t - L.t, p = X.lure(L.kind, q), y = GROUND + p.y; if (L.kind) { const n = X.lure(1, q + 0.03); spot(g, shade(), p.x, y + 6, 0.5); at(g, p.x, y - 41 - 22 * abs(sin(q * 8)), () => EBS.KnockoutTugwarArt.parts.squirrel(g, 0, 0, n.x >= p.x ? 1 : -1, q), 1.18); return; }
    const S = G.sides[1], x0 = fortX(G, S) - 68, y0 = 1010 - K * [0, 132, 262, 246, 280, 300, 262][S.lv], on = 0.75 + 0.25 * sin(G.t * 40), f = (z) => { for (const [w, c] of [[17, 'rgba(255,30,60,0.2)'], [5, 'rgba(255,90,110,0.85)']]) line(z, c, w, (o) => { o.moveTo(x0, y0); o.lineTo(p.x, y); }); }; add(g, () => f(g), on); emit(f); glow(g, p.x, y, 150, '#ff2a44', 0.9); shape(g, '#ff1f3d', 0, ell(p.x, y, 30, 15)); shape(g, '#ffffff', 0, ell(p.x, y, 14, 7)); }
  function rider(g, G) {
    const L = G.last; if (!L || L.done) return; const q = G.t - L.t, s = L.s, d = s ? -1 : 1, R = ride(q, s); if (q > 1.35) { for (let i = 20; i > 0; i--) { const b = q - i * 0.03; if (b < 1.35) continue; const o = ride(b, s); spot(g, puffOf(i < 5 ? '#ffb04a' : i < 9 ? '#f0a890' : '#cbbcf0'), o.x - d * 77, o.y + 28, 0.23 + i * 0.027, 0, 0.85 - i * 0.035); } glow(g, R.x - d * 85, R.y + 26, 146, '#ff8a2a', 0.7); } else for (let i = 0; i < 6; i++) spot(g, puffOf('#e8dcf8'), R.x - d * (70 + 70 * ((q * 2 + i / 6) % 1)), R.y + 46, 0.23 + 0.23 * ((q * 2 + i / 6) % 1), 0, 0.7);
    g.save(); g.translate(R.x, R.y); g.rotate(d * R.rot); g.scale(d * pop(q, 0.3) * 0.86, pop(q, 0.3) * 0.86); blit(g, rocketOf(s, G.sides[s].lv)); g.restore(); spot(g, nameOf(s), R.x, R.y - 152, 0.86);
  }

  // ------------------------------------------------------------------ Bretter und Kopfzeile
  function board(g, G, s) {
    const w = G.world, B = G.board, t = G.t, T = team(!!s), x0 = X.px0(s); blit(g, boardOf(s, w));
    for (const e of G.fx) if (e.k === 'slot' && e.s === s) { const a = 1 - (t - e.t) / e.sec, c = D.SLOTS.find((q) => q[0] === e.slot)[1] || T.hi; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, 0, SLOT_Y - 110, 0, STRIP, c + '00', c + '80'); g.fillRect(e.x - SW / 2 + 9, SLOT_Y - 110, SW - 18, PLATE - SLOT_Y + 108); g.restore(); }
    for (const c of G.cross) if (c.s === s) { spot(g, cross(s, true), c.x + 7, c.y + 11, 1, c.a); spot(g, cross(s, false), c.x, c.y, 1, c.a); }
    clip(g, (z) => z.rect(x0 - 4, GEO.TOP + 2, GEO.PW + 8, STRIP - GEO.TOP), () => { for (let i = 0; i < G.ms.length; i++) { const m = G.ms[i]; if (!B.on[i] || m.s !== s) continue; const x = B.x[i], y = B.y[i], vx = B.vx[i], vy = B.vy[i], v = Math.hypot(vx, vy); blit2(g, ballShade(), x + 9, y + 14); if (v > 270) add(g, () => { g.fillStyle = T.hi; for (let j = 1; j < 6; j++) { g.globalAlpha = 0.15 - j * 0.022; g.beginPath(); g.arc(x - vx / v * j * 11, y - vy / v * j * 11, GEO.R * (1 - j * 0.07), 0, TAU); g.fill(); } }); spot(g, ballOf(s, m.i, v > 330 ? 2 : m.id % 2), x, y, 1, clamp(vx / 900, -0.35, 0.35)); } });
    blit(g, slotsOf(s, w)); for (const e of G.fx) if (e.k === 'slot' && e.s === s) { const a = t - e.t; g.save(); g.translate(e.x, PLATE + 24 + 6 * sin(clamp(a / 0.22) * Math.PI)); g.scale(1 + 0.07 * (1 - a / e.sec), 1 + 0.07 * (1 - a / e.sec)); g.translate(-e.x, -PLATE - 24); blit(g, slotOn(s, w, e.slot), fade(a, e.sec, 0.3)); g.restore(); }
  }
  const blit2 = (g, v, x, y) => g.drawImage(v.c, v.x + x, v.y + y, v.w, v.h);
  function head(g, G) {
    blit(g, headBack()); for (const S of G.sides) { const s = S.s, dog = !!s, evo = S.evo ? G.t - S.evo.t : 0, low = S.hp < 250; D.headBar(g, dog, S.hp, S.was); blit(g, headFront(s, S.lv, low)); if (S.lv < 6) D.headRing(g, dog, clamp(S.evo ? 1 - evo / 0.8 : S.xp)); if (low) glow(g, s ? W - 168 : 168, 34, 100, '#ff3048', 0.4 + 0.4 * sin(G.t * 9)); }
    for (const e of G.fx) if (e.k === 'star') { const q = (G.t - e.t) / e.sec, lv6 = G.sides[e.s].lv === 6, x1 = lv6 ? (e.s ? W - 66 : 66) : e.s ? W - 828 : 828, k = q * q * (3 - 2 * q), x = lerp(e.x, x1, k), y = lerp(e.y, 47, k) - 60 * sin(q * Math.PI); glow(g, x, y, 74, '#ffd98a', 0.7); star(g, x, y, 23 * (1 - 0.35 * q), '#fff27a', 5, q * 7); }
  }

  // ------------------------------------------------------------------ Schrift
  const SAY = {
    start: () => ['FIGHT!', '', 0, 1.6], evo: (n) => [`${NAME[n.s]} EVOLVE!`, `LV ${n.lv}: ${LV[n.s][n.lv]}`, 1 + n.s, 2.5], laser: () => ['LASER POINTER!', "CATS CAN'T RESIST", 3, 2.6], squirrel: () => ['SQUIRREL!', "DOGS CAN'T RESIST", 4, 2.6], vacuum: () => ['VACUUM!', 'RUN!', 3, 2.4], burp: (n) => ['BURP!', n.n ? `${n.n} FIGHTER${n.n > 1 ? 'S' : ''} RETURNED` : 'STILL HUNGRY', 4, 2.2], storm: () => ['MARBLE STORM!', 'DOUBLE MARBLES', 4, 2.4], duel: () => ['BEAM VS BEAM!', 'EVERY MARBLE PUSHES', 4, 2.8], last: (n) => ['LAST CHANCE!', `GO, ${n.s ? 'BISCUIT' : 'BEAN'}!`, 3, 1.55],
  }, INKS = [['#ffffff', '#ffe08a'], ['#ffd98a', '#ff8a1f'], ['#d8f2ff', '#3f9cff'], ['#ffc0b8', '#ff2f4a'], ['#fff27a', '#ffb01f']];
  function titles(g, G) {
    let n = null; for (const q of G.notes) if (SAY[q.k]) n = q; if (!n) return; const a = G.t - n.t - (n.k === 'evo' ? 0.75 : n.k === 'start' ? 0.55 : 0), [s, sub, c, sec] = SAY[n.k](n); if (a < 0 || a > sec) return; const o = fade(a, sec, 0.22), z = pop(a, 0.28) * smooth(o), [p, q] = INKS[c]; if (z <= 0.01) return;
    spot(g, words(s, 80, p, q), SEAM, TITLE, z, 0.012 * sin(a * 5)); if (sub) { const y = pop(a - 0.18, 0.25) * smooth(o); if (y > 0.01) spot(g, words(sub, 42, '#ffffff', '#ffe6b0'), SEAM, SUB, y); }
  }
  /** Zwei Vorhänge in Teamfarben schließen das Bild, k 0 offen bis 1 zu. */
  const flap = (s) => L0('vorhang|' + s, 0, 0, 1080, HH, (g) => { const t = team(!!s), P = s ? [[0, 0], [1080, 0], [1080, HH], [90, HH]] : [[0, 0], [990, 0], [1080, HH], [0, HH]]; shape(g, lin(g, 0, 0, 0, HH, t.hi, t.c, t.dk), 0, poly(P)); clip(g, poly(P), () => { for (let i = 0; i < 40; i++) { const x = 70 + (i % 8) * 140 + (Math.floor(i / 8) % 2) * 70, y = 110 + Math.floor(i / 8) * 215; s ? bone(g, x, y, 46, 'rgba(255,255,255,0.14)', -0.6) : pawMark(g, x, y, 46, 'rgba(255,255,255,0.16)', 0.3); } }); line(g, '#fff6d0', 14, (z) => { z.moveTo(s ? 0 : 990, 0); z.lineTo(s ? 90 : 1080, HH); }); });
  function curtain(g, k, s, u) { if (k <= 0) return; const e = smooth(k), off = 1130 * (1 - e); g.save(); g.translate(-45 - off, 0); blit(g, flap(0)); g.restore(); g.save(); g.translate(945 + off, 0); blit(g, flap(1)); g.restore(); if (e > 0.72) { const z = smooth((e - 0.72) / 0.28); spot(g, words(s, 118, '#ffffff', '#ffe08a'), 960, 540, z * (1 + 0.02 * sin(u * 8))); } }

  // ------------------------------------------------------------------ Bilder
  function game(g, G) {
    const t = G.t, w = G.world; blit(g, place(w)); if (w === 'moon') { g.fillStyle = 'rgba(14,4,46,0.1)'; g.fillRect(0, STRIP, W, HH); } let jx = 0, jy = 0; for (const e of G.fx) if (e.k === 'boom' && t >= e.t) { const a = t - e.t, p = 0.05 * e.r * Math.exp(-a * 9); jx += p * sin(a * 61); jy += p * Math.cos(a * 73); }
    g.save(); g.translate(clamp(jx, -6, 6), clamp(jy, -5, 5)); for (const S of G.sides) fort(g, G, S); beams(g, G); const list = G.F.filter((f) => f.st !== 'fly' && f.st !== 'toss').map((f) => [f.y, () => fighter(g, G, f)]); if (G.vac) list.push([X.vacuum(t - G.vac.t).y - GROUND, () => cleaner(g, G)]); list.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    for (const f of G.F) if (f.st === 'fly' || f.st === 'toss') fighter(g, G, f); lure(g, G); rider(g, G); for (const q of G.shots) shot(g, G, q); for (const e of G.fx) if (!TOP[e.k] && t >= e.t && FX[e.k] && e.k !== 'plus' && e.k !== 'num') FX[e.k](g, e, t - e.t); g.restore(); if (w !== 'room') blit(g, front(w));
    board(g, G, 0); board(g, G, 1); counter(g, G); for (const e of G.fx) if ((e.k === 'num' || e.k === 'plus') && t >= e.t) FX[e.k](g, e, t - e.t); head(g, G);
  }
  function win(g, u, w) {
    const dog = !!w, T = team(dog), M = dog ? PIP : CHONK; g.drawImage(L0('sieg|' + w, 0, 0, W, HH, (q) => { q.fillStyle = dog ? rad(q, 560, 600, 60, 1500, '#e0f8ff', '#5ab4ff', '#2a62d8', '#1a1f6a') : rad(q, 560, 600, 60, 1500, '#fff0a8', '#ffb03a', '#f0601f', '#8a1f4a'); q.fillRect(0, 0, W, HH); }).c, 0, 0, W, HH); D.rays(g, 560, 620, 1500, dog ? 'rgba(235,250,255,0.6)' : 'rgba(255,250,205,0.7)', 24, 0.06 + u * 0.05);
    blit(g, L0('podest|' + w, 0, 820, W, 260, (q) => { shape(q, dog ? lin(q, 0, 880, 0, HH, '#a8dcff', '#3f7ae0', '#1a2a7a') : lin(q, 0, 880, 0, HH, '#ffd98a', '#d9602a', '#7a1f4a'), 0, (z) => { z.moveTo(0, 936); z.quadraticCurveTo(760, 890, W, 944); z.lineTo(W, HH); z.lineTo(0, HH); z.closePath(); }); for (const [y, r, h, a, b] of [[1040, 470, 84, '#ffe07a', '#c97a0a'], [962, 350, 84, '#fff6d0', '#e8a02a']]) { shape(q, 'rgba(50,10,50,0.4)', 0, ell(560, y + h - 30, r * 1.06, 40)); shape(q, lin(q, 560 - r, 0, 560 + r, 0, [0, b], [0.25, '#fffbe6'], [0.5, a], [1, b]), 6, (z) => { z.moveTo(560 - r, y); z.lineTo(560 - r, y + h); z.lineTo(560 + r, y + h); z.lineTo(560 + r, y); z.ellipse(560, y, r, 30, 0, 0, TAU); }); shape(q, lin(q, 0, y - 30, 0, y + 30, '#ffffff', a), 5, ell(560, y, r, 30)); } D.shadow(q, 560, 960, 250, 28, 0.6); }));
    glow(g, 560, 640, 460, dog ? '#a8e0ff' : '#ffe27a', 0.45); const hop = abs(sin(u * 3.4)), sq = 1 - 0.05 * (1 - hop) ** 4, champ = L0('sieger|' + w, -430, -506, 860, 780, (q) => D.lit(q, -430, -506, 860, 780, (z) => { crit(z, { x: 0, y: 0, r: 234, M, dog, mood: 'win', mouth: 'happy', id: dog ? 5 : 0 }); at(z, 0, 44, () => D.scarf(z, 234, dog, 0.4)); D.hat(z, 6, 234, dog); }, { top: 'rgba(255,252,220,0.5)', low: dog ? 'rgba(20,20,120,0.34)' : 'rgba(120,20,80,0.34)', y0: 0.15, y1: 0.98, rim: [[18, 5, '#fff3b0', 0.6], [-18, 5, '#fff3b0', 0.6]] }));
    g.save(); g.translate(560, 716 - 34 * hop + 250); g.rotate(0.03 * sin(u * 3.4)); g.scale(1 + (1 - sq), sq); g.translate(0, -250); blit(g, champ); g.restore(); const kid = (x, y, i, k, o = 0) => { const h = 40 * abs(sin(u * 5.2 + o)); g.save(); g.translate(x, y - 58 * k - h); g.scale(k * 1.05 * (x > 560 ? -1 : 1), k * 1.05); blit(g, bodyOf(w, i, 6, 'd', Math.floor(u * 7 + o) % 4, 'yard', false)); g.restore(); }; kid(118, 1050, 0, 1.04, 0); kid(268, 1072, 1, 1.04, 1.2); kid(888, 1062, 3, 1.04, 2.1); const hy = 496 - 34 * hop; g.save(); g.translate(790, hy); g.rotate(0.14); g.scale(1.16, 1.16); blit(g, bodyOf(w, 'h', 1, 'd', Math.floor(u * 7) % 4, 'yard', false)); g.restore(); spot(g, nameOf(w), 800, hy - 116, 1);
    // Verlierer mit Schild
    const a = u - 3.2; if (a > 0) { const x = lerp(1240, 1160, smooth(a / 0.5)), k = smooth(a / 0.4); g.save(); g.globalAlpha = k; g.translate(x, 984); g.rotate(0.03 * sin(u * 2)); g.scale(-1.16, 1.16); blit(g, bodyOf(1 - w, 'c', 1, 'f', Math.floor(u * 3) % 4, 'yard', true)); g.restore(); at(g, x - 74, 958, () => { shape(g, lin(g, -6, 0, 6, 0, '#a86a34', '#6a3a14'), 4, rr(-6, -10, 12, 118, 4)); shape(g, lin(g, 0, -86, 0, 8, '#ffffff', '#e8dcc8'), 5, rr(-108, -88, 200, 92, 12)); text(g, 'REMATCH?', -8, -44, 36, { lw: 0, col: INK, max: 180 }); }, pop(a - 0.3, 0.3), -0.05 + 0.03 * sin(u * 5)); }
    // Zwei Rahmen für die Videokarten
    for (const [i, y] of [206, 610].entries()) { const k = pop(u - 1.2 - i * 0.2, 0.35); if (k <= 0) continue; spot(g, L0('karte|' + w, -350, -210, 700, 430, (q) => { q.save(); q.filter = 'blur(18px)'; shape(q, 'rgba(40,10,60,0.55)', 0, rr(-304, -159, 620, 350, 26)); q.restore(); shape(q, lin(q, -310, -175, 310, 175, '#fff6c0', '#ffc23a', '#fff0a0', '#d98a0a'), 5, rr(-314, -179, 628, 358, 30)); shape(q, lin(q, 0, -175, 0, 175, mix(T.dk, INK, 0.55), mix(T.dk, INK, 0.8)), 0, rr(-300, -165, 600, 330, 20)); q.save(); q.globalAlpha = 0.14; dog ? bone(q, 0, 0, 90, '#ffffff', -0.5) : pawMark(q, 0, 0, 84, '#ffffff'); q.restore(); }), 1526, y + 175, k); }
    // Konfetti fällt links dichter, die Karten bleiben frei
    const PAL = D.A.PAL; for (let i = 0; i < 210; i++) { const v = 130 + 130 * H(i, 4), y = ((HH + 160) * H(i, 2) + v * u) % (HH + 160) - 80, x = W * H(i, 1) + 34 * sin(u * 1.7 + i), born = y + 80 > v * u ? 0 : 1; if (!born && u < 0.4) continue; if ((x > 1196 && y > 190 && y < 982) || (abs(x - 560) < 190 && abs(y - 640) < 200)) continue; const c = PAL[i % 8]; at(g, x, y, () => { g.fillStyle = sin(u * 6 + i) > 0 ? c : mix(c, INK, 0.25); g.fillRect(-10, -6, 20, 12); }, 1, u * (2 + 3 * H(i, 6)) + i, 0.35 + 0.65 * abs(sin(u * 4 + i))); }
    D.finish(g, { vig: 0.3, cool: dog ? 'rgba(60,120,255,0.2)' : 'rgba(255,120,60,0.2)' }); spot(g, words(`${NAME[w]} WIN!`, 156, '#ffffff', dog ? '#8fd8ff' : '#ffc23a'), 560, 118, pop(u - 0.3, 0.4) * (1 + 0.012 * sin(u * 6))); spot(g, words('WHO FIGHTS NEXT?', 62, '#fff27a', '#ffb01f'), 1526, 120, pop(u - 1.6, 0.35));
  }

  class Painter {
    constructor(sim, scale) { this.sim = sim; this.scale = scale; EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    paint(g) {
      const M = this.sim, u = M.u, m = g.getTransform(); D.begin(m.a); D.Troop.L = null; if (M.phase === 'win' || M.phase === 'end') { const w = M.game.winner; win(g, Math.min(u, WIN), w); curtain(g, 1 - u / 0.5, PLACE.win, u); return; }
      const G = M.view; game(g, G); D.finish(g, GRADE[G.world]);
      if (M.phase === 'hook') { if (u > 1) { const z = pop(u - 1, 0.28); spot(g, words('CATS OR DOGS?', 92, '#ffffff', '#ffe08a'), SEAM, TITLE, z); if (u > 1.5) spot(g, words('PICK YOUR SIDE!', 50, '#fff27a', '#ffb01f'), SEAM, SUB + 10, pop(u - 1.5, 0.25)); } curtain(g, (u - HOOK + 0.5) / 0.42, PLACE.yard, u); return; }
      titles(g, G); const c = G.cut, q = c ? G.t - c.t : 9, over = G.over ? G.over.t + C.FALL - G.t : 9; if (q < C.CUT) curtain(g, Math.min(q / 0.6, (C.CUT - q) / 0.5), PLACE[c.to], q); else if (over < 0.5) curtain(g, (0.5 - over) / 0.42, PLACE.win, over); else if (M.params.start === 'all' && u < 0.75) curtain(g, (0.75 - u) / 0.5, PLACE.yard, u);
      if (G.over && G.t - G.over.t > 0.9 && over > 0.3) spot(g, words(`${NAME[1 - G.over.s]} WIN!`, 118, ...INKS[2 - G.over.s]), SEAM, 590, pop(G.t - G.over.t - 0.9, 0.3));
    }
    dispose() {}
  }
  class Renderer extends EBS.CanvasScene { constructor(c) { super(c); this.painter = new Painter(c.sim, this.scale); } paint(g) { const w = this.world; g.fillStyle = '#12082a'; g.fillRect(0, 0, w.w, w.h); const k = Math.min(w.w / W, w.h / HH); g.save(); g.translate((w.w - W * k) / 2, (w.h - HH * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, W, HH); g.clip(); this.painter.paint(g); g.restore(); } }
  Object.assign(X, { Painter, makeRenderer: (c) => new Renderer(c) });
})(typeof window !== 'undefined' ? window : globalThis);
