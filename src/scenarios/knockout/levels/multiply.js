/* Marble Knockout · Murmel-Liga, Short ×2 OR ×3: WHO BREAKS OUT FIRST? (29.12.2026).
 *
 * Zwei Kaugummi-Automaten. Oben stampft je eine Murmel auf einen dicken Knopf: CANDY (×2) flink, GALAXY (×3) langsam und
 * schwer. Jeder Tritt vervielfacht die Baby-Murmeln im Glas. Bei 500 hält das Glas nicht mehr. ×2 braucht dafür neun
 * Tritte (512), ×3 sechs (729); weil ×3 anderthalbmal so lange braucht, ist der Ausgang offen.
 *
 * Aus dem Seed: Abstand der Tritte, ob und wann CANDY einmal danebentritt und ob bei GALAXY der Knopf klemmt. Zum Schluss
 * spult das Bild zurück bis ins erste Bild (nahtlose Schleife); dafür merkt sich der Baustein alle 0,1 s die Lage.
 *
 * Baustein multiply: eigene kleine Physik nur für die Babys (gleich große Kreise je Stufe, Lage-Korrektur, Raster).
 * Zustand (keys: Sichern, Laden, Hash): n Tritte bisher, w0/w1 Beginn der laufenden Teilungswelle, g0/g1 Stufe,
 * b0/b1 Zeitpunkt des Platzens (−1 noch nicht), win/wT Siegerin; je Baby bx, by, vx, vy, bs Seite, bg Stufe.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Bild: levels/multiply-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;

  /** Aufbau: Mitte je Automat, Glas innen (halbe Breite, oben, unten), Theke, Knopf oben, Radius der zwei Großen. */
  const CX = [290, 790], JAR = { w: 198, y0: 886, y1: 1322 }, FLOOR = 1438, BTN = 700, HR = [58, 74], CAP = 500, MUL = [2, 3];
  /** Radius der Babys je Stufe: Sie werden kleiner, füllen das Glas aber immer mehr. */
  const RB = [[56, 44, 34, 27, 22.6, 19.2, 16.4, 13.9, 11.8, 10], [56, 38, 27, 20.2, 15.7, 12.1, 9.4]];
  const C = {
    first: [0.58, 0.96], every: [1.33, 1.96], jit: 0.07, quick: 0.012,          // erster Tritt, Abstand, Streuung, wird mit jedem Tritt etwas schneller
    miss: [0.85, 0.75], at: [[3, 6], [2, 4]],                                      // Patzer: wie oft, bei welchem Tritt
    wave: 0.26, bulge: 0.34,                                                    // Teilung läuft von oben nach unten; so lange beult das volle Glas
    grav: 1900, sub: 4, iter: 3,                                                // Schwerkraft, Teilschritte, Durchgänge
    show: 3.5, rew: 1.35, hist: 0.1,                                            // Feiern, Zurückspulen, Abstand der gemerkten Lagen
  };
  const NEED = [9, 6];
  const KEYS = ['n0', 'n1', 'g0', 'g1', 'w0', 'w1', 'b0', 'b1', 'win', 'wT', 'rs', 'hk', 'bx', 'by', 'vx', 'vy', 'bs', 'bg', 'hist'];
  const NUM = ['n0', 'n1', 'g0', 'g1', 'w0', 'w1', 'b0', 'b1', 'win', 'wT', 'rs'];

  function multiply(b) {
    const el = { type: 'multiply', bodies: [], keys: KEYS, box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } };
    Object.assign(el, { n0: 0, n1: 0, g0: 0, g1: 0, w0: -1, w1: -1, b0: -1, b1: -1, win: -1, wT: -1, rs: 1, hk: 0, hist: [] });
    el.bx = [CX[0], CX[1]]; el.by = [JAR.y1 - RB[0][0], JAR.y1 - RB[1][0]]; el.vx = [0, 0]; el.vy = [0, 0]; el.bs = [0, 1]; el.bg = [0, 0];
    el.state = () => [...NUM.map((k) => el[k]), ...el.bx, ...el.by, ...el.vx, ...el.vy, ...el.bs, ...el.bg];
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }

  /** Plan aus dem Seed: alle Tritte je Seite [{ t, k }], k: 1 zählt, 0 Patzer (daneben bzw. Knopf klemmt). */
  function plan(sim) {
    const el = sim.stage.elements.find((e) => e.type === 'multiply'); if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'multiply', sim.level.id)), side = [0, 1].map((g) => {
      const bad = rg.next() < C.miss[g] ? C.at[g][0] + Math.floor(rg.next() * (C.at[g][1] - C.at[g][0] + 1)) : -1, out = []; let t = C.first[g] + 0.1 * rg.next(), ok = 0;
      for (let i = 0; ok < NEED[g]; i++) { const k = i === bad ? 0 : 1; ok += k; out.push({ t, k }); t += C.every[g] * (1 - C.quick * i) * (1 + C.jit * (2 * rg.next() - 1)); }
      return out;
    });
    return (el._pl = { seed: sim.seed, side });
  }
  /** Fester Zufallsstrom für die Teilung (0 bis 1), Zustand rs. */
  function rnd(el) { let s = el.rs >>> 0; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; el.rs = s; return s / 4294967296; }

  function tick(el, sim, h) {
    const t = sim.t, pl = plan(sim), say = (what, o) => sim.notes.push({ kind: 'mul', what, t, rid: -1, ...o });
    if (el.rs === 1) el.rs = (EBS.util.hashSeed(sim.seed, 'babies') >>> 0) || 7;
    if (el.wT >= 0 && t >= el.wT + C.show) { if (t - h < el.wT + C.show) sim.emit('kit_rewind', 540, 960, 0, -1); place(el, sim); return; }            // ab hier läuft nur noch das Bild zurück
    if (t >= el.hk * C.hist - 1e-9) { remember(el); el.hk++; }
    for (const g of [0, 1]) {
      const s = pl.side[g][el['n' + g]];
      if (s && t >= s.t) {
        const n = el['n' + g]++; say(s.k ? 'stomp' : g ? 'jam' : 'miss', { g, n, up: el['g' + g] + s.k });
        if (s.k) { el['g' + g]++; el['w' + g] = t; sim.emit(g ? 'kit_stomp3' : 'kit_stomp2', CX[g], BTN, 0, Math.min(g ? 5 : 8, el['g' + g] - 1)); sim.emit(el['g' + g] > (g ? 3 : 5) ? 'kit_popmany' : 'kit_popfew', CX[g], JAR.y0, 0, -1); }
        else sim.emit(g ? 'kit_jam' : 'kit_slip', CX[g], BTN, 0, -1);
      }
      split(el, g, t);
      const c = count(el, g);
      if (el['b' + g] < 0 && c >= CAP) { el['b' + g] = t + C.bulge; say('full', { g, c }); sim.emit('kit_crumble', CX[g], JAR.y1, 0, -1); }
      if (el['b' + g] >= 0 && t >= el['b' + g] && t - h < el['b' + g]) burst(el, sim, g, say);
      if (el['w' + g] >= 0 && t - h < el['w' + g] + C.wave && t >= el['w' + g] + C.wave && c >= 100 && c < CAP) { say('crack', { g, c }); sim.emit('kit_crack', CX[g], JAR.y0, 0, c >= 200 ? 1 : 0); }
    }
    for (let i = 0; i < C.sub; i++) step(el, h / C.sub, t);
    if (el.win >= 0) cheer(el, sim);
    place(el, sim);
  }
  function count(el, g) { let c = 0; const s = el.bs; for (let i = 0; i < s.length; i++) if (s[i] === g) c++; return c; }

  /** Teilungswelle: läuft vom Knopf nach unten durchs Glas; jedes Baby platzt in zwei oder drei kleinere. */
  function split(el, g, t) {
    if (el['w' + g] < 0) return; const goal = el['g' + g], y = JAR.y0 + (JAR.y1 - JAR.y0) * (t - el['w' + g]) / C.wave, all = t >= el['w' + g] + C.wave, n = el.bx.length;
    for (let i = 0; i < n; i++) {
      if (el.bs[i] !== g || el.bg[i] >= goal || (!all && el.by[i] > y)) continue;
      const r = RB[g][goal], a0 = 6.2832 * rnd(el), m = MUL[g], x = el.bx[i], yy = el.by[i], vx = el.vx[i], vy = el.vy[i];
      for (let k = 0; k < m; k++) {
        const a = a0 + 6.2832 * k / m, dx = cos(a), dy = sin(a), v = 130 + 170 * rnd(el), nx = x + dx * r * 0.8, ny = yy + dy * r * 0.8, ux = vx * 0.4 + dx * v, uy = vy * 0.4 + dy * v - 170;
        if (k) { el.bx.push(nx); el.by.push(ny); el.vx.push(ux); el.vy.push(uy); el.bs.push(g); el.bg.push(goal); } else { el.bx[i] = nx; el.by[i] = ny; el.vx[i] = ux; el.vy[i] = uy; el.bg[i] = goal; }
      }
    }
  }
  /** Wie weit das volle Glas gerade ausbeult (Pixel je Seite). */
  const bulge = (el, g, t) => (el['b' + g] < 0 ? 0 : 20 * Math.max(0, Math.min(1, 1 - (el['b' + g] - t) / C.bulge)));

  let cell = null, next = null, last = null, col = null;                         // Arbeitsspeicher des Rasters, kein Zustand
  function step(el, h, t) {
    const { bx, by, vx, vy, bs, bg } = el, n = bx.length; if (!col || col.length < n) { next = new Int32Array(2 * n + 64); last = new Float64Array(2 * (2 * n + 64)); col = new Float64Array(2 * n + 64); }
    let R = 0; const open = [el.b0 >= 0 && t >= el.b0, el.b1 >= 0 && t >= el.b1], out = [bulge(el, 0, t), bulge(el, 1, t)];
    for (let i = 0; i < n; i++) { const r = RB[bs[i]][bg[i]]; col[i] = r; if (r > R) R = r; vy[i] += C.grav * h; last[2 * i] = bx[i]; last[2 * i + 1] = by[i]; bx[i] += vx[i] * h; by[i] += vy[i] * h; }
    const q = 2 * R, gw = Math.ceil(1200 / q) + 2, gh = Math.ceil(2600 / q) + 2; if (!cell || cell.length < gw * gh) cell = new Int32Array(gw * gh + 64);
    const cx = (x) => { const k = Math.floor((x + 60) / q); return k < 0 ? 0 : k >= gw ? gw - 1 : k; }, cy = (y) => { const k = Math.floor((y + 1100) / q); return k < 0 ? 0 : k >= gh ? gh - 1 : k; };
    cell.fill(-1, 0, gw * gh); for (let i = n - 1; i >= 0; i--) { const k = cy(by[i]) * gw + cx(bx[i]); next[i] = cell[k]; cell[k] = i; }
    for (let it = 0; it < C.iter; it++) {
      for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) for (let i = cell[gy * gw + gx]; i >= 0; i = next[i]) {
        for (let z = 0; z < 5; z++) {                                            // eigene Zelle und vier Nachbarn, so zählt jedes Paar einmal
          const x1 = gx + (z === 0 ? 0 : z === 1 ? 1 : z - 3), y1 = gy + (z < 2 ? 0 : 1); if (x1 < 0 || x1 >= gw || y1 >= gh) continue;
          for (let j = z ? cell[y1 * gw + x1] : next[i]; j >= 0; j = next[j]) {
            const oi = open[bs[i]], oj = open[bs[j]]; if (oi !== oj || (!oi && bs[i] !== bs[j])) continue;
            const dx = bx[j] - bx[i], dy = by[j] - by[i], m = col[i] + col[j], d2 = dx * dx + dy * dy; if (d2 >= m * m) continue;
            const d = Math.sqrt(d2) || 0.01, p = 0.5 * (m - d) / d * 0.9, ux = (dx || 0.01) * p, uy = dy * p; bx[i] -= ux; by[i] -= uy; bx[j] += ux; by[j] += uy;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const r = col[i], g = bs[i], o = open[g], x0 = o ? r : CX[g] - JAR.w - out[g] + r, x1 = o ? 1080 - r : CX[g] + JAR.w + out[g] - r, y1 = (o ? FLOOR : JAR.y1) - r, y0 = JAR.y0 + r;
        if (bx[i] < x0) bx[i] = x0; else if (bx[i] > x1) bx[i] = x1; if (by[i] > y1) by[i] = y1; else if (!o && by[i] < y0) by[i] = y0;
      }
    }
    for (let i = 0; i < n; i++) {
      const y1 = (open[bs[i]] ? FLOOR : JAR.y1) - col[i], fast = vy[i]; let ux = (bx[i] - last[2 * i]) / h, uy = (by[i] - last[2 * i + 1]) / h;
      const s2 = ux * ux + uy * uy, top = open[bs[i]] ? 1300 : 620; if (s2 > top * top) { const f = top / Math.sqrt(s2); ux *= f; uy *= f; }
      if (by[i] >= y1 - 0.01) { ux *= 0.985; if (fast > 260) uy = -0.34 * fast; }
      vx[i] = ux * 0.9985; vy[i] = uy * 0.9985;
    }
  }

  /** Das Glas platzt: Alle Babys schießen nach vorn heraus und rieseln auf die Theke. */
  function burst(el, sim, g, say) {
    const x0 = CX[g], y0 = JAR.y1 - 150, first = el.win < 0; let c = 0;
    for (let i = 0; i < el.bx.length; i++) {
      if (el.bs[i] !== g) continue; c++; const dx = el.bx[i] - x0, dy = el.by[i] - y0, d = Math.sqrt(dx * dx + dy * dy) || 1, v = 200 + 620 * rnd(el), away = (g ? dx > 0 : dx < 0) ? 0.35 : 1;                     // zur nahen Bildkante weniger, sonst klettern sie dort hoch
      el.vx[i] = dx / d * v * away + 160 * (rnd(el) - 0.5) + (g ? -90 : 90); el.vy[i] = dy / d * v * 0.8 - 300 - 420 * rnd(el);
    }
    say('burst', { g, c, first, x: x0, y: (JAR.y0 + JAR.y1) / 2 }); sim.emit(first ? 'kit_flood' : 'kit_flood2', x0, JAR.y1, 0, -1);
    if (first) { el.win = g; el.wT = sim.t; say('win', { g, other: count(el, 1 - g) }); sim.arrive(sim.runners.find((r) => r.rid === g), sim.world.t); }
  }
  /** Freude: Ab und zu hüpft ein befreites Baby. */
  function cheer(el, sim) {
    const f = Math.round(sim.t * 60); for (let i = f % 23; i < el.bx.length; i += 23) { const g = el.bs[i]; if (el['b' + g] < 0 || sim.t < el['b' + g] + 0.8 || rnd(el) < 0.45) continue; if (el.vy[i] > -60 && el.vy[i] < 90) el.vy[i] -= 250 + 240 * rnd(el); }
  }
  /** Lage aller Babys merken (Viertelpixel, Stufe): nur für das Zurückspulen im Bild. */
  function remember(el) { const o = []; for (let i = 0; i < el.bx.length; i++) o.push(Math.round(el.bx[i] * 4), Math.round(el.by[i] * 4), el.bs[i] * 16 + el.bg[i]); el.hist.push(o); }

  /** Zeit im Bild: läuft mit, bis gefeiert ist, dann in C.rew Sekunden zurück auf null. */
  function viewTime(el, t) {
    if (el.wT < 0 || t <= el.wT + C.show) return t; const p = Math.min(1, (t - el.wT - C.show) / C.rew), e = p * p * (3 - 2 * p); return (el.wT + C.show) * (1 - e);
  }
  /** Körper der Welt mitführen (nur für Rang und Meldungen, ohne Stöße). */
  function place(el, sim) { for (const u of sim.runners) { const g = u.rid; u.pm.collide = false; u.pm.x = CX[g]; u.pm.y = BTN - HR[g]; u.pm.vx = 0; u.pm.vy = 0; u.prog = 1; u.best = 1; u.idle = 0; } }

  function build(b) {
    multiply(b);
    b.start = { x: 540, y: BTN, dir: 0, slots: [0, 1].map((g) => [CX[g], BTN - HR[g]]), gate: { x: 540, y: BTN, setOpen() {} } };
    return { path: [[540, 200], [540, 1600]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  register({
    id: 'multiply', title: '×2 OR ×3', format: 'short', xmas: 'Multiply', ownMarbles: true, noCrown: true,
    r: 46, T: 20, field: null, cast: 'league24', castPick: ['CANDY', 'GALAXY'], quota: [1], stages: 1, phys: { gravity: 0, reach: 56 },
    rules: { ready: 0, release: 0.4, look: 0.22, endHold: C.show + C.rew, lateMax: 9, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'WHO BREAKS OUT FIRST?', hud: 'liga', show: { win: 'WIN!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, loop: true, fx: false, gags: true, look: 'candyshop', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'multiply', title: '×2 OR ×3', world: 'bakery', build, rule: 'BREAKS AT 500' }],
    menu: 'Arena · ×2 or ×3, Kaugummi-Automaten (Short, in Arbeit)',
  });
  const focus = () => ({ x: 540, y: 960, z: 1, hold: true });

  EBS.KnockoutMultiply = { CX, JAR, FLOOR, BTN, HR, CAP, MUL, RB, C, NEED, plan, count, bulge, viewTime, focus };
})(typeof window !== 'undefined' ? window : globalThis);
