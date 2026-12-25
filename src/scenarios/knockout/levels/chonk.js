/* Marble Knockout · Murmel-Liga, Short CAN CHONK FIT THROUGH? (30.12.2026).
 *
 * Katzen sind flüssig: Der Riesenkater CHONK (aus TUG OF WAR) fällt durch ein Haus. In jedem Stockwerk ist das Loch enger:
 * Dielen 75 %, Torte 55 %, Glasrohr 40 %, Nudelwalzen 25 %, Mauseloch 10 % seiner Breite. Unten steht sein riesiges Bett,
 * er quetscht sich lieber in den winzigen Karton daneben. Dessen Boden reißt, CHONK fällt genau ins erste Bild zurück
 * (nahtlose Schleife: Das Haus wiederholt sich nach unten alle P Pixel).
 *
 * Baustein chonk: weicher Körper als geschlossener Ring aus N Punkten (Lage-Korrektur: Spannung der Haut, gleich bleibende
 * Fläche, Wände). Steckt er in einem Loch, wird die Fläche über und unter der Engstelle getrennt gehalten; wie viel
 * hindurchfließt, rechnet ein Druckmodell: Gewicht von oben und Strampeln gegen die Spannung der kleinen Beule unten.
 * Darum geht es erst zäh und ab der Hälfte von selbst (wie bei zwei verbundenen Seifenblasen). Beim Mauseloch reicht das
 * Gewicht nicht, erst PIP bringt den nötigen Druck.
 * Aus dem Seed: wann und wie stark er strampelt, wie schief er aufkommt, wann PIP springt.
 *
 * Zustand (keys: Sichern, Laden, Hash): px, py, vx, vy Ring; pl Engstelle, on steckt gerade drin, f Anteil unterhalb,
 * tE Zeitpunkt des Aufkommens, cam/cv Kamera; pT/pL PIP springt/landet, wT er sitzt, rip Boden reißt.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Bild: levels/chonk-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;
  const TAU = 6.283185307179586;

  const R = 200, N = 96, CX = 540;
  /** Böden von oben nach unten: top/bot Platte, w Lochbreite, rc Rundung der Kante, k Art. Beim Karton ist rim der Rand. */
  const FL = [
    { k: 'wood', pc: 75, w: 300, top: 900, bot: 1010, rc: 26 },
    { k: 'cake', pc: 55, w: 220, top: 1730, bot: 1890, rc: 34 },
    { k: 'tube', pc: 40, w: 160, top: 2600, bot: 3170, rc: 30, slab: 2700 },
    { k: 'roll', pc: 25, w: 100, top: 3830, bot: 4090, rc: 130, mid: 3960 },
    { k: 'mouse', pc: 10, w: 40, top: 4760, bot: 4860, rc: 14 },
    { k: 'box', pc: 0, w: 214, top: 5480, bot: 5690, rc: 10, slab: 5630 },
  ];
  /** Engstellen in Reihenfolge: Boden, Höhe, Breite; das Rohr hat Eingang und Ausgang. */
  const GATE = [
    { s: 0, y: 940, w: 300, mob: 90, max: 1.25 }, { s: 1, y: 1780, w: 220, mob: 90, max: 1.25 }, { s: 2, y: 2650, w: 160, mob: 80, max: 0.8 }, { s: 2, y: 3150, w: 160, mob: 80, max: 1.1 },
    { s: 3, y: 3960, w: 100, feed: 0.47, max: 0.47 }, { s: 4, y: 4786, w: 40, mob: 70, max: 1.25 }, { s: 5, y: 5520, w: 214, mob: 90, max: 1.2, cap: 0.3 },
  ];
  const P = 5690 + 220, Y0 = 676, V0 = 1150, CAM0 = -100;                      // Höhe des ganzen Hauses; erstes Bild
  const C = {
    g: 2700, vmax: 1250, sub: 6, iter: 10, damp: 0.9985,
    skin: 0.03, round: 0.0011, press: 0.7, weight: 0.0046,                     // Spannung, Rückfederung zur Kugel, Druckausgleich, Gewicht im Druckmodell
    seat: 700, camW: 6.5, camF: 0.55,                                          // Bildhöhe von CHONK, Federung der Kamera
    pipE: 0.062, sit: 2.75, out: 0.95, back: 0.5,                              // Druck durch PIP, Sitzen im Karton, Fall ins erste Bild, Überblendung dorthin
  };
  const COS = [], SIN = []; for (let i = 0; i < N; i++) { COS.push(cos(TAU * i / N)); SIN.push(sin(TAU * i / N)); }
  const A0 = 0.5 * N * R * R * sin(TAU / N);

  const NUM = ['pl', 'on', 'f', 'tE', 'cam', 'cv', 'pT', 'pL', 'wT', 'rip', 'lk'];
  const KEYS = [...NUM, 'px', 'py', 'vx', 'vy'];

  function chonk(b) {
    const el = { type: 'chonk', bodies: [], keys: KEYS, box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } };
    Object.assign(el, { pl: 0, on: 0, f: 0, tE: 0, cam: CAM0, cv: 0, pT: -1, pL: -1, wT: -1, rip: -1, lk: 0 });
    el.px = COS.map((c) => CX + R * c); el.py = SIN.map((s) => Y0 + R * s); el.vx = COS.map(() => 0); el.vy = COS.map(() => V0);
    el.state = () => [...NUM.map((k) => el[k]), ...el.px, ...el.py, ...el.vx, ...el.vy];
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }

  /** Plan aus dem Seed: je Engstelle die Strampler [{ t nach dem Aufkommen, a Stärke, d Dauer, s Seite }], PIPs Sprung. */
  function plan(sim) {
    const el = sim.stage.elements.find((e) => e.type === 'chonk'); if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'chonk', sim.level.id)), j = (a, b) => a + (b - a) * rg.next();
    const kick = [
      [[j(0.35, 0.5), 0.003]], [[j(0.4, 0.55), 0.005], [j(0.95, 1.1), 0.007]], [[j(0.35, 0.5), 0.009], [j(0.85, 1), 0.011], [j(1.35, 1.5), 0.013], [j(1.85, 2), 0.014]],
      [[j(0.45, 0.6), 0.008], [j(0.95, 1.1), 0.013], [j(1.4, 1.55), 0.015]], [], [[j(0.55, 0.7), 0.026], [j(1.15, 1.3), 0.03], [j(1.75, 1.9), 0.034]], [[j(0.3, 0.4), 0.006], [j(0.75, 0.9), 0.007]],
    ].map((q) => q.map(([t, a]) => ({ t, a: a * j(0.9, 1.12), d: j(0.32, 0.42), s: rg.next() < 0.5 ? -1 : 1 })));
    return (el._pl = { seed: sim.seed, kick, pip: j(2.5, 2.8), tilt: [0, 1, 2, 3, 4, 5].map(() => j(-1, 1)) });
  }
  /** Strampeln: Stärke 0 bis 1 und Seite, dazu der Druck im Modell. */
  function effort(el, sim, t) {
    let e = 0, k = 0, s = 1; if (el.on) for (const q of plan(sim).kick[el.pl]) { const u = (t - el.tE - q.t) / q.d; if (u > 0 && u < 1) { k = sin(u * Math.PI); e = q.a * k; s = q.s; } }
    if (el.pL >= 0 && t >= el.pL && el.pl === 5) e += C.pipE;
    return { e, k, s };
  }

  // ------------------------------------------------------------------ Ring: Fläche, Druck, Wände
  /** Fläche unterhalb der Höhe c (c = −1e9: ganze Fläche). */
  function areaBelow(el, c) {
    const { px, py } = el; let a = 0;
    for (let i = 0, j = N - 1; i < N; j = i++) {
      const d0 = py[j] - c, d1 = py[i] - c; if (d0 <= 0 && d1 <= 0) continue;
      if (d0 >= 0 && d1 >= 0) a += (px[i] - px[j]) * (d0 + d1) / 2;
      else { const x = px[j] + (px[i] - px[j]) * d0 / (d0 - d1); a += d0 > 0 ? (x - px[j]) * d0 / 2 : (px[i] - x) * d1 / 2; }
    }
    return -a;
  }
  /** Druckausgleich für die Punkte über (s = 0), unter (s = 1) der Höhe c oder für alle (s = 2). */
  function press(el, c, s, want, have) {
    const { px, py } = el; let sum = 0;
    for (let i = 0; i < N; i++) { if (s < 2 && (py[i] > c) !== (s === 1)) continue; const a = (i + 1) % N, b = (i + N - 1) % N, nx = (py[a] - py[b]) / 2, ny = (px[b] - px[a]) / 2; sum += nx * nx + ny * ny; }
    if (sum < 1) return; let l = C.press * (want - have) / sum; if (l > 0.5) l = 0.5; else if (l < -0.5) l = -0.5;
    for (let i = 0; i < N; i++) NX[i] = 0; for (let i = 0; i < N; i++) { if (s < 2 && (py[i] > c) !== (s === 1)) continue; const a = (i + 1) % N, b = (i + N - 1) % N; NX[i] = l * (py[a] - py[b]) / 2; NY[i] = l * (px[b] - px[a]) / 2; HIT[i] = 1; }
    for (let i = 0; i < N; i++) if (HIT[i]) { px[i] += NX[i]; py[i] += NY[i]; HIT[i] = 0; }
  }
  const NX = new Float64Array(N), NY = new Float64Array(N), HIT = new Uint8Array(N), LX = new Float64Array(N), LY = new Float64Array(N);      // Arbeitsspeicher, kein Zustand

  /** Halbe Platte mit runder Innenkante (links und rechts gespiegelt): Punkt hinausschieben. */
  function slab(el, i, w, top, bot, rc) {
    const s = el.px[i] < CX ? -1 : 1, x = (el.px[i] - CX) * s, y = el.py[i], qx = w / 2 + rc - x, half = (bot - top) / 2, my = (top + bot) / 2, side = y < my ? -1 : 1, qy = (y - my) * side - (half - rc);
    let d, nx, ny; if (qx > 0 && qy > 0) { const l = Math.sqrt(qx * qx + qy * qy) || 1; d = l - rc; nx = -qx / l; ny = side * qy / l; } else if (qx - rc > qy - rc) { d = qx - rc; nx = -1; ny = 0; } else { d = qy - rc; nx = 0; ny = side; }
    if (d < 0) { el.px[i] -= d * nx * s; el.py[i] -= d * ny; if (ny < -0.6) HIT2[i] = 1; }
  }
  const HIT2 = new Uint8Array(N);
  function walls(el, t) {
    const g = GATE[Math.min(el.pl, GATE.length - 1)];
    for (let i = 0; i < N; i++) {
      const y = el.py[i];
      for (let s = 0; s < FL.length; s++) {
        const F = FL[s]; if (y < F.top - 4 || y > F.bot + 4) continue;
        if (F.k === 'tube') { slab(el, i, F.w, F.top, F.bot, F.rc); } else if (F.k === 'roll') {
          const sd = el.px[i] < CX ? -1 : 1, ox = CX + sd * (F.w / 2 + F.rc), dx = el.px[i] - ox, dy = y - F.mid; if (dx * sd > 0) slab(el, i, F.w + 2 * F.rc - 40, F.top, F.bot, 20); else { const l = Math.sqrt(dx * dx + dy * dy); if (l < F.rc && l > 0.001) { el.px[i] = ox + dx / l * F.rc; el.py[i] = F.mid + dy / l * F.rc; } }
        } else { slab(el, i, F.w, F.top, F.bot, F.rc); if (F.k === 'box' && el.rip < 0 && el.py[i] > F.bot - 12) el.py[i] = F.bot - 12; }
      }
    }
    return g;
  }

  function solve(el, sim, h, t, ef) {
    const { px, py, vx, vy } = el, on = el.on, G = GATE[el.pl], jig = ef.k * ef.s * 2600 * cos((t - el.tE) * 34);
    let mid = 0; for (let i = 0; i < N; i++) mid += px[i]; const home0 = on ? 9 * (CX - mid / N) : 0;                    // rutscht er zur Seite, zieht ihn das Loch zurück
    HIT2.fill(0);
    for (let i = 0; i < N; i++) {
      vy[i] += C.g * h; if (vy[i] > C.vmax && !on) vy[i] = C.vmax + (vy[i] - C.vmax) * 0.9;
      if (on) vx[i] += ((py[i] < G.y ? jig : -0.8 * jig) + home0) * h;
      if (el.pL >= 0 && t < el.pL + 0.28 && el.pl === 5) { const d = 1 - Math.abs(px[i] - CX) / 90; if (d > 0 && py[i] < G.y - 60) vy[i] += 9000 * d * h; }
      LX[i] = px[i]; LY[i] = py[i]; px[i] += vx[i] * h; py[i] += vy[i] * h;
    }
    for (let it = 0; it < C.iter; it++) {
      // Haut: jeder Punkt zur Mitte seiner Nachbarn
      for (let i = 0; i < N; i++) { const a = (i + 1) % N, b = (i + N - 1) % N; NX[i] = C.skin * ((px[a] + px[b]) / 2 - px[i]); NY[i] = C.skin * ((py[a] + py[b]) / 2 - py[i]); }
      for (let i = 0; i < N; i++) { px[i] += NX[i]; py[i] += NY[i]; }
      if (!on || (G.cap && el.f >= G.cap - 0.01 && el.rip < 0)) rounder(el, on ? 0.12 : 1);
      if (on) {
        const lo = areaBelow(el, G.y), all = areaBelow(el, -1e9);
        press(el, G.y, 0, (1 - el.f) * A0, all - lo); press(el, G.y, 1, el.f * A0, lo);
        // Die Haut über dem Loch wird mitgenommen, damit unten eine Beule entsteht
        if (lo < 0.6 * el.f * A0 || el.f < 0.05) { const pull = G.w < 60 ? (el.f > 0.004 ? 3 : 1.1) : 0.9; for (let i = 0; i < N; i++) { const d = Math.abs(px[i] - CX) / (G.w / 2); if (d < 0.95 && py[i] > G.y - 90 && py[i] < G.y + (el.f > 0.004 ? 30 : 3)) py[i] += pull * (1 - d * d); } }
      } else press(el, 0, 2, A0, areaBelow(el, -1e9));
      walls(el, t);
    }
    const q = C.damp; for (let i = 0; i < N; i++) { vx[i] = (px[i] - LX[i]) / h * q; vy[i] = (py[i] - LY[i]) / h * q; if (HIT2[i]) vx[i] *= 0.99; const s2 = vx[i] * vx[i] + vy[i] * vy[i]; if (s2 > 4.84e6) { const k = 2200 / Math.sqrt(s2); vx[i] *= k; vy[i] *= k; } }
  }
  /** Rückfederung zur Kugel (ohne Drehung vorzugeben): Wackelpudding im freien Fall. */
  function rounder(el, k) {
    const { px, py } = el; let cx = 0, cy = 0; for (let i = 0; i < N; i++) { cx += px[i]; cy += py[i]; } cx /= N; cy /= N;
    let a = 0, b = 0; for (let i = 0; i < N; i++) { const x = px[i] - cx, y = py[i] - cy; a += x * COS[i] + y * SIN[i]; b += y * COS[i] - x * SIN[i]; } const l = Math.sqrt(a * a + b * b) || 1; a /= l; b /= l;
    for (let i = 0; i < N; i++) { px[i] += k * C.round * 6 * (cx + R * (a * COS[i] - b * SIN[i]) - px[i]); py[i] += k * C.round * 6 * (cy + R * (b * COS[i] + a * SIN[i]) - py[i]); }
  }
  /** Punkte wieder gleichmäßig auf dem Umfang verteilen (sonst sammeln sie sich oben im Loch). */
  function spread(el) {
    const { px, py, vx, vy } = el, D = [0]; for (let i = 0; i < N; i++) { const a = (i + 1) % N, dx = px[a] - px[i], dy = py[a] - py[i]; D.push(D[i] + Math.sqrt(dx * dx + dy * dy)); }
    const L = D[N] / N, o = [[], [], [], []]; let j = 0;
    for (let i = 0; i < N; i++) { const s = i * L; while (j < N - 1 && D[j + 1] < s) j++; const k = (s - D[j]) / ((D[j + 1] - D[j]) || 1), a = (j + 1) % N; o[0].push(px[j] + (px[a] - px[j]) * k); o[1].push(py[j] + (py[a] - py[j]) * k); o[2].push(vx[j] + (vx[a] - vx[j]) * k); o[3].push(vy[j] + (vy[a] - vy[j]) * k); }
    el.px = o[0]; el.py = o[1]; el.vx = o[2]; el.vy = o[3];
  }

  /** Druckmodell der Engstelle: Änderung des Anteils unterhalb je Sekunde. */
  function flow(el, G, e) {
    if (G.feed) return G.feed * (0.75 + 0.5 * el.f);
    const a = el.f * A0, ah = Math.PI * G.w * G.w / 8, up = Math.sqrt(Math.max(1, (1 - el.f) * A0) / Math.PI), kl = a < ah ? (2 / G.w) * (0.25 + 0.75 * a / ah) : 1 / Math.max(G.w / 2, Math.sqrt(a / Math.PI));
    const dp = C.weight * (0.35 + 0.65 * (1 - el.f)) + e - (kl - 1 / up), v = G.mob * dp; return v > G.max ? G.max : v < -0.12 ? -0.12 : v;
  }

  function tick(el, sim, h) {
    const t = sim.t, say = (what, o) => sim.notes.push({ kind: 'chonk', what, t, rid: -1, ...o }), pl = plan(sim), end = el.wT >= 0 ? el.wT + C.sit + C.out : -1;
    if (el.wT >= 0 && el.rip < 0 && t >= el.wT + C.sit) { el.rip = t; say('rip', {}); sim.emit('kit_rip', CX, EAR, 0, -1); }
    const G = GATE[el.pl], F = G && FL[G.s], ef = effort(el, sim, t);
    let lo = -1e9, hi = 1e9; for (let i = 0; i < N; i++) { if (el.py[i] > lo) lo = el.py[i]; if (el.py[i] < hi) hi = el.py[i]; }
    if (G && !el.on && lo >= F.top - 6) {                                        // aufgekommen
      el.on = 1; el.tE = t; el.f = Math.max(0, areaBelow(el, G.y) / A0); say('land', { s: G.s }); sim.emit('kit_land', CX, EAR, 0, -1); const k = 60 * pl.tilt[G.s]; for (let i = 0; i < N; i++) el.vx[i] += k;
    }
    if (el.on) {
      let v = flow(el, G, ef.e); if (G.cap && el.rip < 0 && el.f + v * h > G.cap) v = Math.max(0, (G.cap - el.f) / h * 0.2); if (G.cap && el.rip >= 0) v = 2.6;
      el.f += v * h; if (el.f < 0) el.f = 0; else if (el.f > 0.998) el.f = 0.998;
      for (const [i, q] of pl.kick[el.pl].entries()) if (t >= el.tE + q.t && t - h < el.tE + q.t) { say('push', { s: G.s, i }); sim.emit('kit_squeeze', CX, EAR, 0, Math.min(5, G.s)); }
      if (G.feed && t - h < el.tE) sim.emit('kit_crank', CX, EAR, 0, -1);
      if (el.pl === 5 && el.pT < 0 && t >= el.tE + pl.pip) { el.pT = t; say('jump', {}); sim.emit('kit_yip', CX, EAR, 0, -1); }
      if (el.pl === 5 && t >= el.tE + 2.1 && t - h < el.tE + 2.1) sim.emit('kit_bigmeow', CX, EAR, 0, -1);
      if (el.pT >= 0 && el.pL < 0 && t >= el.pT + 0.55) { el.pL = t; say('stomp', { y: hi }); sim.emit('kit_squash', CX, EAR, 0, -1); }
      if (G.cap && el.wT < 0 && el.f > G.cap - 0.02 && t > el.tE + 1.15) { el.wT = t; say('sit', {}); sim.emit('kit_purr', CX, EAR, 0, -1); sim.arrive(sim.runners[0], sim.world.t); }
      const left = (1 - el.f) * A0; if (left < Math.min(0.1 * A0, 0.3 * G.w * G.w) && areaBelow(el, G.y) > 0.8 * A0) {                                // hindurch
        const last = el.pl === 2; el.on = 0; el.pl++; el.f = 0;
        if (last) { el.on = 1; el.tE = t; el.f = areaBelow(el, GATE[3].y) / A0; say('tube', {}); sim.emit('kit_slide', CX, EAR, 0, -1); }
        else { say('through', { s: G.s }); sim.emit('kit_pop', CX, EAR, 0, G.s); const k = 120 + 60 * G.s; for (let i = 0; i < N; i++) el.vy[i] += k; }
      }
    }
    for (let i = 0; i < C.sub; i++) solve(el, sim, h / C.sub, t, ef);
    spread(el); camera(el, h);
    if (end >= 0 && t > end - C.back) home(el, t, end);
    place(el, sim);
  }
  /** Die Kamera hält im ersten Raum still (Schild), danach fährt sie weich mit; zum Schluss steht sie wieder vor dem Schild. */
  function camera(el, h) {
    let y = 0, v = 0; for (let i = 0; i < N; i++) { y += el.py[i]; v += el.vy[i]; } y /= N; v /= N;
    let to = y - C.seat, tv = v * C.camF; if (el.pl === 0) { to = CAM0; tv = 0; } if (to > P + CAM0) { to = P + CAM0; tv = 0; }
    const w = el.pl === 0 ? 3 : C.camW; el.cv += (w * w * (to - el.cam) + 2 * w * (tv - el.cv)) * h; if (el.cv < 0 && el.pl > 0) el.cv *= 0.8; el.cam += el.cv * h;
  }
  /** Die letzten Zehntel: Körper und Kamera gehen genau in das erste Bild über (um P tiefer). */
  const EAR = 960;                                                              // Klänge immer aus der Bildmitte: die Welt-Kamera steht, nur das Haus fährt
  const LOOP = 2 / 60;                                                          // letztes Bild = ein Bild Fallweg vor dem ersten
  function home(el, t, end) {
    const u = Math.min(1, (t - end + C.back) / C.back), k = u * u * (3 - 2 * u), y = P + Y0 - V0 * (end - t + LOOP); let cy = 0; for (let i = 0; i < N; i++) cy += el.py[i]; cy /= N;
    let a = 0, b = 0, cx = 0; for (let i = 0; i < N; i++) cx += el.px[i]; cx /= N; for (let i = 0; i < N; i++) { const x = el.px[i] - cx, q = el.py[i] - cy; a += x * COS[i] + q * SIN[i]; b += q * COS[i] - x * SIN[i]; } const l = Math.sqrt(a * a + b * b) || 1; a /= l; b /= l;
    for (let i = 0; i < N; i++) { const gx = CX + R * (a * COS[i] - b * SIN[i]), gy = y + R * (b * COS[i] + a * SIN[i]); el.px[i] += (gx - el.px[i]) * k; el.py[i] += (gy - el.py[i]) * k; el.vx[i] *= 1 - k; el.vy[i] += (V0 - el.vy[i]) * k; }
    el.cam += (P + CAM0 - el.cam) * k; el.cv *= 1 - k;
  }
  /** Körper der Welt mitführen (nur für Rang und Meldungen, ohne Stöße). */
  function place(el, sim) { for (const u of sim.runners) { u.pm.collide = false; u.pm.x = CX; u.pm.y = 960; u.pm.vx = 0; u.pm.vy = 0; u.prog = 1; u.best = 1; u.idle = 0; } }

  function build(b) {
    chonk(b);
    b.start = { x: CX, y: 960, dir: 0, slots: [[CX, 960], [CX, 960]], gate: { x: CX, y: 960, setOpen() {} } };
    return { path: [[540, 200], [540, 1600]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  register({
    id: 'chonk', title: 'CAN CHONK FIT?', format: 'short', xmas: 'Chonk', ownMarbles: true, noCrown: true,
    r: 46, T: 20, field: null, cast: 'league24', castPick: ['SUNNY', 'ROSIE'], quota: [1], stages: 1, phys: { gravity: 0, reach: 56 },
    rules: { ready: 0, release: 0.4, look: 0.22, endHold: C.sit + C.out, lateMax: 9, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'CAN CHONK FIT THROUGH?', hud: 'liga', show: { win: 'WIN!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, loop: true, fx: false, gags: true, look: 'chonkhouse', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'chonk', title: 'CAN CHONK FIT?', world: 'bakery', build, rule: '10 % OF CHONK' }],
    menu: 'Arena · Can CHONK fit through? Kater als weicher Körper (Short, in Arbeit)',
  });
  const focus = () => ({ x: 540, y: 960, z: 1, hold: true });

  EBS.KnockoutChonk = { LOOP, V0, R, N, CX, FL, GATE, P, Y0, CAM0, C, A0, plan, effort, areaBelow, focus };
})(typeof window !== 'undefined' ? window : globalThis);
