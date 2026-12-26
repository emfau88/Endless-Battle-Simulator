/* Marble Knockout · Murmel-Liga, Short HOT POTATO (26.12.2026).
 *
 * Draufsicht in eine Bratpfanne (keine Schwerkraft wie bei SNAKE PIT). Acht Murmeln, eine glühende Kartoffel: Wer sie
 * hat, jagt die anderen, bei Berührung springt sie weiter. Ist die Zeit um, platzt sie, und die Trägerin wird zu
 * Pommes. In Runde 3 fliegen zwei Kartoffeln zugleich herein. Die Letzte, die übrig ist, gewinnt.
 *
 * Baustein potato: Zustand nur in einfachen Feldern (keys: Sichern, Laden, Hash). Je Kartoffel p (0, 1): st Zustand
 * (−1 keine, 1 fliegt herein, 2 gehalten), hr Trägerin, ht seit wann, pr letzte Trägerin (kurz sicher), fx/fy Startpunkt
 * des Sprungs, tg Ziel der Jagd, tt seit wann. Runde: rn Nummer, bt Zeitpunkt des Platzens. Geplatzte je k: ex, ey, et, er.
 * Der Plan (Tempo je Murmel, wer die nächste Kartoffel bekommt) kommt aus dem Seed und ist nicht Zustand.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Bild: levels/potato-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;

  const N = 8, R = 50, D = 2 * R;
  /** Pfanne (Welt = Bild, 1080 × 1920, feste Kamera): Mitte, Innenradius; zwei Spiegeleier, deren Dotter abprallen. */
  const PAN = { cx: 490, cy: 838, R: 440, eggs: [[318, 700, 42], [668, 968, 42]], kick: 460, rest: 0.6 };
  /** Runden: Dauer bis zum Knall (s), n Kartoffeln. first: Die erste hält schon im ersten Bild jemand. */
  const ROUNDS = [{ T: 4.4, n: 1 }, { T: 3.2, n: 1 }, { T: 3.9, n: 2 }, { T: 3.0, n: 1 }, { T: 3.0, n: 1 }, { T: 4.6, n: 1 }];
  const C = {
    start: 0.2, wait: 0.28, fly: 0.5, hop: 0.16,        // Losrollen; Pause nach dem Knall; Flug herein; Sprung bei Berührung
    safe: 0.7, duel: 0.5, stun: 0.14,                              // frühere Trägerin sicher (duel: zu zweit); neue Trägerin kurz erschrocken
    flee: 1850, near: 4.4, calm: 0.12, wander: 520, drag: 2.7, pers: [0.9, 1.1],
    hunt: 2550, rush: 1.2, rushT: 1.2, lead: 0.22, keep: 0.5,
    wall: 1500, wallR: 1.1, blast: 950, blastR: 4.5,
  };
  const NP = 2, NE = N;
  const KEYS = ['rn', 'bt', 'nx', 'np', 'ne', 'win'];
  for (let p = 0; p < NP; p++) for (const k of ['st', 'hr', 'ht', 'pr', 'fx', 'fy', 'tg', 'tt']) KEYS.push(k + p);
  for (let k = 0; k < NE; k++) KEYS.push('ex' + k, 'ey' + k, 'et' + k, 'er' + k);

  // Start: eine in der Mitte (sie hat die Kartoffel), sieben ringsum [Winkel in Grad, Abstand], keine auf einem Spiegelei
  const SLOTS = [[PAN.cx, PAN.cy], ...[[307, 250], [356, 258], [36, 350], [80, 258], [128, 250], [176, 258], [262, 258]].map(([a, r]) => [PAN.cx + r * cos(a * Math.PI / 180), PAN.cy + r * sin(a * Math.PI / 180)])];

  function potato(b) {
    const el = { type: 'potato', bodies: [], keys: KEYS, box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } };
    for (const k of KEYS) el[k] = -1;
    el.rn = 0; el.np = 0; el.ne = 0;
    el.state = () => KEYS.map((k) => el[k]);
    el.plan = (sim) => plan(el, sim);
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }
  function plan(el, sim) {
    if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'potato', sim.level.id)), mar = [], next = [];
    for (let i = 0; i < 24; i++) mar.push({ pers: C.pers[0] + (C.pers[1] - C.pers[0]) * rg.next(), f1: 0.35 + 0.5 * rg.next(), f2: 0.9 + 0.9 * rg.next(), p1: 6.283 * rg.next(), p2: 6.283 * rg.next() });
    for (let i = 0; i < ROUNDS.length * NP; i++) next.push(rg.next());
    const jit = ROUNDS.map(() => 0.24 * (rg.next() - 0.5));
    return (el._pl = { seed: sim.seed, mar, next, jit });
  }
  const dist = (a, b) => { const x = a.x - b.x, y = a.y - b.y; return Math.sqrt(x * x + y * y); };
  const holds = (el, rid) => { for (let p = 0; p < NP; p++) if (el['st' + p] === 2 && el['hr' + p] === rid) return p; return -1; };

  const safeT = (live) => (live.length > 2 ? C.safe : C.duel);                          // im Duell geht es schneller hin und her
  function give(el, p, u, t, x, y) {
    el['st' + p] = 2; el['pr' + p] = el['hr' + p]; el['hr' + p] = u.rid; el['ht' + p] = t; el['fx' + p] = x; el['fy' + p] = y; el['tg' + p] = -1;
  }

  function tick(el, sim, h) {
    const t = sim.t, pl = plan(el, sim), live = sim.runners.filter((u) => !u.out && u.pm.active), by = (rid) => sim.runners.find((u) => u.rid === rid);
    if (el.bt < 0 && el.rn === 0) {                                                      // erste Runde: die in der Mitte hat sie schon
      const mid = live.slice().sort((a, b) => dist(a.pm, { x: PAN.cx, y: PAN.cy }) - dist(b.pm, { x: PAN.cx, y: PAN.cy }))[0];
      give(el, 0, mid, t, mid.pm.x, mid.pm.y); el.pr0 = -1; el.bt = t + ROUNDS[0].T + pl.jit[0];
    }
    if (el.win < 0) {
      // 1 · neue Kartoffeln fliegen herein
      if (el.nx >= 0 && t >= el.nx) {
        const q = ROUNDS[el.rn]; el.nx = -1; el.bt = t + q.T - C.wait + pl.jit[el.rn];
        const pool = live.slice().sort((a, b) => a.rid - b.rid);
        for (let p = 0; p < q.n; p++) {
          const u = pool.splice(Math.min(pool.length - 1, Math.floor(pl.next[el.rn * NP + p] * pool.length)), 1)[0];
          el['st' + p] = 1; el['hr' + p] = u.rid; el['pr' + p] = -1; el['ht' + p] = t; el['fx' + p] = p ? -120 : 1200; el['fy' + p] = 250;
        }
        sim.emit('kit_whoosh', PAN.cx, PAN.cy, 0, -1);
        if (q.n > 1) sim.notes.push({ kind: 'potato', what: 'double', t });
        if (live.length === 2) sim.notes.push({ kind: 'potato', what: 'final', t });
      }
      for (let p = 0; p < NP; p++) if (el['st' + p] === 1 && t >= el['ht' + p] + C.fly) {
        const u = by(el['hr' + p]); el['st' + p] = 2; el['ht' + p] = t; el['fx' + p] = u.pm.x; el['fy' + p] = u.pm.y; el['tg' + p] = -1;
        sim.emit('bumper', u.pm.x, u.pm.y, 0.8, u.rid);
      }
      // 2 · Berührung: Die Kartoffel springt weiter
      for (let p = 0; p < NP; p++) {
        if (el['st' + p] !== 2 || t < el['ht' + p] + 0.1) continue;
        const u = by(el['hr' + p]);
        let best = null, bd = 2 * R + 3;
        for (const w of live) { if (w === u || holds(el, w.rid) >= 0 || (w.rid === el['pr' + p] && t < el['ht' + p] + safeT(live))) continue; const l = dist(u.pm, w.pm); if (l < bd) { bd = l; best = w; } }
        if (!best) continue;
        sim.notes.push({ kind: 'potato', what: 'pass', rid: u.rid, to: best.rid, n: el.np, t, x: u.pm.x, y: u.pm.y, left: el.bt - t });
        give(el, p, best, t, u.pm.x, u.pm.y); el.np++;
        sim.emit('bumper', best.pm.x, best.pm.y, 1, best.rid);
      }
      // 3 · Knall
      if (el.bt >= 0 && t - h < el.bt - 2.3 && t >= el.bt - 2.3) sim.emit('cue_hurry', PAN.cx, PAN.cy, 0, -1);
      if (el.bt >= 0 && t >= el.bt) {
        for (let p = 0; p < NP; p++) { if (el['st' + p] === 2) boom(el, sim, by(el['hr' + p])); el['st' + p] = -1; el['hr' + p] = -1; }
        el.rn++; el.bt = -1; const left = sim.runners.filter((u) => !u.out);
        if (left.length === 1) { el.win = t; sim.arrive(left[0], sim.world.t); } else el.nx = t + C.wait;
      }
    }
    steer(el, sim, pl, h);
    for (const u of sim.runners) { u.prog = 0; u.best = 0; u.idle = 0; }                  // kein Rennen: kein Rang, niemand hängt
  }
  function boom(el, sim, u) {
    const m = u.pm, k = el.ne++;
    el['ex' + k] = m.x; el['ey' + k] = m.y; el['et' + k] = sim.t; el['er' + k] = u.rid;
    u.out = true; sim.markOut(u, 'fries'); m.active = false; m.vx = 0; m.vy = 0;
    sim.emit('kit_burst', m.x, m.y, 0, -1); sim.emit('kit_thud', m.x, m.y, 0, -1); sim.emit('knockout', m.x, m.y, 2, u.rid);
    for (const w of sim.runners) {
      if (w.out || !w.pm.active) continue; const l = dist(w.pm, m) || 1, q = 1 - l / (C.blastR * D);
      if (q > 0) { w.pm.vx += C.blast * q * (w.pm.x - m.x) / l; w.pm.vy += C.blast * q * (w.pm.y - m.y) / l; }
    }
  }

  function steer(el, sim, pl, h) {
    const t = sim.t, over = el.win >= 0, live = sim.runners.filter((u) => !u.out && u.pm.active);
    const hot = []; for (let p = 0; p < NP; p++) if (el['st' + p] === 2 || el['st' + p] === 1) hot.push(p);
    for (const u of live) {
      const m = u.pm, P = pl.mar[u.rid % 24], mine = holds(el, u.rid);
      let ax = 0, ay = 0, drag = C.drag;
      if (t < C.start) { m.vx = 0; m.vy = 0; continue; }
      const dx = m.x - PAN.cx, dy = m.y - PAN.cy, l0 = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dx / l0, ny = -dy / l0, gap = PAN.R - R - l0, WR = C.wallR * D;
      if (over) {
        // Sieg: zurück in die Mitte
        const q = Math.min(1, l0 / 120); ax = 900 * q * nx; ay = 900 * q * ny; drag = 3.4;
      } else if (mine >= 0) {
        // Trägerin: jagt die Nächste, die nicht gerade sicher ist; bleibt mindestens keep s bei ihrem Ziel
        const safe = t < el['ht' + mine] + safeT(live) ? el['pr' + mine] : -1, ok = (w) => w && !w.out && w !== u && w.rid !== safe && holds(el, w.rid) < 0;
        let g = live.find((w) => w.rid === el['tg' + mine]);
        if (!ok(g) || t > el['tt' + mine] + C.keep) {
          let bd = Infinity; g = null; for (const w of live) if (ok(w)) { const l = dist(m, w.pm); if (l < bd) { bd = l; g = w; } }
          el['tg' + mine] = g ? g.rid : -1; el['tt' + mine] = t;
        }
        if (g && t >= el['ht' + mine] + C.stun) {
          const tx = g.pm.x + g.pm.vx * C.lead - m.x, ty = g.pm.y + g.pm.vy * C.lead - m.y, l = Math.sqrt(tx * tx + ty * ty) || 1, k = C.hunt * (el.bt - t < C.rushT ? C.rush : 1);
          ax += k * tx / l; ay += k * ty / l;
        }
      } else {
        // alle anderen: weg von jeder Trägerin, dazu etwas Bummeln
        for (const p of hot) {
          if (el['st' + p] !== 2) continue; const q = sim.runners.find((w) => w.rid === el['hr' + p]).pm;
          let fx = m.x - q.x, fy = m.y - q.y; const l = Math.sqrt(fx * fx + fy * fy) || 1, near = C.near * D; fx /= l; fy /= l;
          let f = l < near ? 1 - l / near : 0; f = C.calm + (1 - C.calm) * f * (2 - f);
          // an der Wand: seitlich weg statt in die Wand
          const into = fx * nx + fy * ny;
          if (gap < WR && into < 0) { const k = 1 - Math.max(0, gap) / WR; fx -= k * into * nx; fy -= k * into * ny; let q2 = Math.sqrt(fx * fx + fy * fy); if (q2 < 0.25) { const s = -ny * (m.vx) + nx * (m.vy) >= 0 ? 1 : -1; fx += -ny * s * 0.6; fy += nx * s * 0.6; q2 = Math.sqrt(fx * fx + fy * fy) || 1; } fx /= q2; fy /= q2; }
          ax += C.flee * f * P.pers * fx; ay += C.flee * f * P.pers * fy;
        }
        const a = P.p1 + P.f1 * t + 0.6 * sin(P.p2 + P.f2 * t); ax += C.wander * cos(a); ay += C.wander * sin(a);
      }
      if (gap < WR && !over) { const w = 1 - Math.max(0, gap) / WR; ax += C.wall * w * w * nx; ay += C.wall * w * w * ny; }
      for (const [ex, ey, er] of PAN.eggs) { const qx = m.x - ex, qy = m.y - ey, l = Math.sqrt(qx * qx + qy * qy) || 1, w = 1 - (l - er - R) / (0.7 * D); if (w > 0) { ax += 500 * Math.min(1, w) * qx / l; ay += 500 * Math.min(1, w) * qy / l; } }
      m.vx += (ax - drag * m.vx) * h; m.vy += (ay - drag * m.vy) * h;
    }
  }

  function build(b) {
    const rad = b.rad, pts = [], n = 72;
    for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; pts.push([PAN.cx + (PAN.R + rad) * cos(a), PAN.cy + (PAN.R + rad) * sin(a)]); }
    pts[n] = pts[0].slice();
    b.wall(pts, { rest: PAN.rest, hidden: true });
    for (const [x, y, q] of PAN.eggs) b.world.addStatic({ ax: x, ay: y, bx: x, by: y, rad: q, tag: 'bumper', rest: 1, kick: PAN.kick });
    b.start = { x: PAN.cx, y: PAN.cy, dir: 0, slots: SLOTS.map((p) => p.slice()), gate: { x: PAN.cx, y: PAN.cy, setOpen() {} } };
    potato(b);
    // Ideallinie und Ziellinie nur als Platzhalter (kein Rennen); das Ziel liegt außerhalb der Welt
    return { path: [[PAN.cx, PAN.cy - PAN.R], [PAN.cx, PAN.cy + PAN.R]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  register({
    id: 'hotpotato', title: 'HOT POTATO', format: 'short', xmas: 'Potato', noCrown: true,
    r: R, T: 20, field: null, cast: 'league24', castN: N, quota: [1], stages: 1, phys: { gravity: 0, reach: 56 },
    rules: { ready: 0, release: 0.5, look: 0.22, endHold: 1.9, lateMax: 4, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'HOT POTATO', hud: 'liga', show: { win: 'STAYS COOL!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, fx: true, gags: true, look: 'kitchen', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'hotpotato', title: 'HOT POTATO', world: 'bakery', build, rule: 'DO NOT HOLD IT' }],
    menu: 'Arena · Hot Potato (Short, in Arbeit)',
  });
  const focus = () => ({ x: 540, y: 960, z: 1, hold: true });

  EBS.KnockoutPotato = { N, R, D, PAN, ROUNDS, C, NP, NE, holds, focus };
})(typeof window !== 'undefined' ? window : globalThis);
