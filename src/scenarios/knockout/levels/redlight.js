/* Marble Knockout · Murmel-Liga, Short RED LIGHT, GREEN LIGHT (27.12.2026).
 *
 * Draufsicht (keine Schwerkraft). In der Mitte liegt eine Katze, zehn Murmeln schleichen eine Runde um sie herum.
 * Schläft sie, ist GRÜN. Reißt sie die Augen auf, ist ROT: Wer dann noch rollt, bekommt einen Pfotenhieb und landet im
 * Futternapf. Wer zuerst einmal herum ist, gewinnt.
 *
 * Runden: 1 niemand fliegt, 2 Milchpfütze (glatt), 3 Finte (kaum Grün), 4 Quietsche-Ente weckt die Katze sofort,
 * 5 eine muss niesen, dann bis kurz vor das Ziel: Die Führende sprintet bei ROT weiter (Gier). Danach der Endspurt.
 *
 * Baustein redlight: Zustand nur in einfachen Feldern (keys: Sichern, Laden, Hash). ph Phase (1 grün, 2 Katze wird
 * wach, 3 rot, 4 Sieg), pt seit wann, pe geplantes Ende, rn Runde, gc Schonfrist bis zur Kontrolle, hq nächster Hieb.
 * Je Murmel i (Platz in sim.runners): an Weg als Winkel (Grad, 0 = Startlinie), rt Zeitpunkt des Bremsens, ct erwischt,
 * ht Zeitpunkt des Hiebs. Getroffene je k: ex, ey, et, er. Der Plan (Tempo, Spur, Reaktion) kommt aus dem Seed.
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js. Bild: levels/redlight-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;

  const N = 10, R = 41, DEG = Math.PI / 180;
  /** Ringbahn (Welt = Bild, 1080 × 1920, feste Kamera): Mitte, innerer und äußerer Rand. Winkel 0 = oben, im Uhrzeigersinn. */
  const RING = { cx: 490, cy: 866, r0: 246, r1: 444 };
  const at = (deg, r) => [RING.cx + r * sin(deg * DEG), RING.cy - r * cos(deg * DEG)];
  /** Milchpfütze (glatt), Quietsche-Ente (weckt die Katze), Wollknäuel (steht im Weg): Winkel, Abstand, Radius. */
  const MILK = { a: 112, r: 372, q: 62 }, DUCK = { a: 208, r: 345, q: 26 }, YARN = { a: 262, r: 292, q: 34 };
  for (const o of [MILK, DUCK, YARN]) [o.x, o.y] = at(o.a, o.r);
  /** Runden: Grün-Dauer (s), late: so viele reagieren zu spät; fake: ohne Vorwarnung; sneeze: eine muss niesen. */
  const ROUNDS = [{ T: 1.25, late: 0 }, { T: 1.15, late: 1 }, { T: 0.45, late: 1, fake: true }, { T: 1.9, late: 1 }, { T: 1.0, late: 0, sneeze: true }, { T: 9, late: 0 }, { T: 9, late: 0 }];
  const C = {
    first: 0.85, warn: 0.5, short: 0.24, grace: 0.3, red: 1.1, after: 0.42,   // Rot am Anfang; Aufwachen; ohne Vorwarnung; Schonfrist; Rot mindestens; Rot nach dem letzten Hieb
    v: 352, pers: [0.92, 1.08], acc: 5.5, lane: 7, side: 5, band: 0.42,          // Tempo, je Murmel, Anfahren, Spur halten, Dämpfung quer, Aufholen
    brake: 9.5, slip: 0.9, move: 42,                                            // Bremsen, auf Milch, ab hier gilt es als Bewegung (Einheiten/s)
    react: [0.08, 0.4], late: 1.4, go: [0.02, 0.22],                            // Reaktion auf die Katze, zu spät, Losrollen
    see: 0.4, gap: 0.36, sneeze: 0.62, dash: 1.16, near: 50,                     // erwischt → Hieb, zwischen zwei Hieben, Niesen nach, Sprint der Gierigen, so knapp vor dem Ziel
    peek: 1.62,                                                                  // so lange nach dem Sieg gehen die Augen noch einmal auf
  };
  const KEYS = ['ph', 'pt', 'pe', 'rn', 'gc', 'hq', 'sq', 'sz', 'da', 'ne', 'win'];
  for (let i = 0; i < N; i++) for (const k of ['an', 'rt', 'ct', 'ht']) KEYS.push(k + i);
  for (let k = 0; k < N; k++) for (const q of ['ex', 'ey', 'et', 'er']) KEYS.push(q + k);

  // Startaufstellung hinter der Linie (oben): zwei nebeneinander, versetzt [Winkel, Abstand]
  const GRID = Array.from({ length: N }, (_, i) => [-9 - 15.5 * (i >> 1) - (i % 2 ? 5 : 0), i % 2 ? 392 : 300]);

  function redlight(b) {
    const el = { type: 'redlight', bodies: [], keys: KEYS, box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } };
    for (const k of KEYS) el[k] = -1;
    el.ph = 3; el.pt = 0; el.pe = C.first; el.rn = 0; el.ne = 0; el.hq = 0;
    for (let i = 0; i < N; i++) el['an' + i] = GRID[i][0];
    el.state = () => KEYS.map((k) => el[k]);
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }
  /** Plan aus dem Seed: Eigenheiten je Murmel, Zufall je Runde. */
  function plan(el, sim) {
    if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'redlight', sim.level.id)), mar = [], rnd = [];
    for (let i = 0; i < N; i++) mar.push({ pers: C.pers[0] + (C.pers[1] - C.pers[0]) * rg.next(), lane: 302 + 88 * rg.next(), f: 0.5 + 0.8 * rg.next(), p: 6.283 * rg.next() });
    for (let r = 0; r < 12; r++) rnd.push({ T: 0.2 * (rg.next() - 0.5), pick: [rg.next(), rg.next(), rg.next()], sn: rg.next(), re: Array.from({ length: N }, () => rg.next()), go: Array.from({ length: N }, () => rg.next()) });
    return (el._pl = { seed: sim.seed, mar, rnd });
  }
  const round = (el) => ROUNDS[Math.min(el.rn, ROUNDS.length) - 1] || ROUNDS[0];
  const dist = (x, y, p) => { const a = x - p.x, b = y - p.y; return Math.sqrt(a * a + b * b); };

  /** Die Katze wird wach: Jede bekommt ihre Reaktion, einige reagieren zu spät (eher die vorne). */
  function wake(el, sim, pl, live, dt, late, dash) {
    const t = sim.t, q = pl.rnd[el.rn % 12], pool = live.slice().sort((a, b) => el['an' + b.i] - el['an' + a.i]);
    for (const w of live) el['rt' + w.i] = t + C.react[0] + (C.react[1] - C.react[0]) * q.re[w.i] * (dt / C.warn);
    if (dash) el['rt' + pool.shift().i] = t + 9;
    for (let k = 0; k < late && pool.length > 2; k++) { const w = pool.splice(Math.floor(q.pick[k] * q.pick[k] * pool.length), 1)[0]; el['rt' + w.i] = t + C.late; }
    el.ph = 2; el.pt = t; el.pe = t + dt;
    sim.emit('cue_bubble', RING.cx, RING.cy, 0, -1);
  }

  function tick(el, sim, h) {
    const t = sim.t, pl = plan(el, sim), all = sim.runners.map((u, i) => ({ u, i, m: u.pm }));
    const live = all.filter((w) => !w.u.out && w.m.active);
    // Weg als Winkel: Kreuzprodukt der Lage vorher und nachher
    for (const w of live) {
      const m = w.m, ax = m.px - RING.cx, ay = m.py - RING.cy, bx = m.x - RING.cx, by = m.y - RING.cy, q = (ax * by - ay * bx) / (Math.sqrt((ax * ax + ay * ay) * (bx * bx + by * by)) || 1);
      if (el.ph !== 4) el['an' + w.i] += q * (1 + q * q / 6) / DEG;
    }
    const note = (what, w, o) => sim.notes.push({ kind: 'cat', what, t, rid: w ? w.u.rid : -1, ...(w ? { x: w.m.x, y: w.m.y } : {}), ...o });
    const lead = live.slice().sort((a, b) => el['an' + b.i] - el['an' + a.i]);
    const F = round(el), one = lead[0];
    // Ziel: einmal herum (auch im letzten Moment, bevor die Katze hinsieht)
    if (el.ph !== 4 && one && el['an' + one.i] >= 360 && el['ct' + one.i] < 0) win(el, sim, one, lead);
    else if (el.ph === 1) {
      if (el.sq < 0 && el.rn >= 4 && live.some((w) => dist(w.m.x, w.m.y, DUCK) < R + DUCK.q - 8)) {
        const w = live.filter((q) => dist(q.m.x, q.m.y, DUCK) < R + DUCK.q - 8)[0]; el.sq = t;
        note('squeak', w); sim.emit('kit_squeak', DUCK.x, DUCK.y, 0, w.u.rid); wake(el, sim, pl, live, C.short, 1);
      } else if (el.da < 0 && el.rn >= 5 && live.length > 2) {
        // Gier: Die Katze wacht genau dann auf, wenn die Führende es knapp nicht mehr schafft
        const m = one.m, v = Math.sqrt(m.vx * m.vx + m.vy * m.vy), left = (360 - el['an' + one.i]) * DEG * 345;
        if (v > 200 && left < v * C.dash * (C.warn + C.grace) + C.near) { el.da = one.u.rid; wake(el, sim, pl, live, C.warn, 0, true); }
        else if (t >= el.pe) wake(el, sim, pl, live, C.warn, F.late);
      } else if (t >= el.pe) wake(el, sim, pl, live, F.fake ? C.short : C.warn, F.late);
    } else if (el.ph === 2 && t >= el.pe) {
      el.ph = 3; el.pt = t; el.gc = t + C.grace; el.pe = t + C.red; el.hq = 0;
      if (round(el).sneeze && live.length > 3) {
        const pool = lead.slice(1); el.sz = pool[Math.floor(pl.rnd[el.rn % 12].sn * pool.length)].i;
      }
      sim.emit('kit_meow', RING.cx, RING.cy, 0, -1); note('red', null, { n: el.rn });
    } else if (el.ph === 3) {
      if (el.gc >= 0) {
        if (el.sz >= 0 && t >= el.pt + C.sneeze && t - h < el.pt + C.sneeze) {
          const w = all[el.sz]; if (!w.u.out && el['ct' + w.i] < 0) { const [tx, ty] = tang(w.m); w.m.vx += 420 * tx; w.m.vy += 420 * ty; el['rt' + w.i] = t + 0.25; note('achoo', w); sim.emit('kit_boost', w.m.x, w.m.y, 0, w.u.rid); }
        }
        // Kontrolle: Wer sich bewegt, ist erwischt
        if (t >= el.gc) for (const w of live) {
          const v = Math.sqrt(w.m.vx * w.m.vx + w.m.vy * w.m.vy); if (el['ct' + w.i] >= 0 || v < C.move) continue;
          if (live.filter((o) => el['ct' + o.i] < 0).length < 2) { w.m.vx = 0; w.m.vy = 0; continue; }   // die letzte Freie bleibt immer im Spiel
          const why = w.i === el.sz && t >= el.pt + C.sneeze ? 'sneeze' : w.u.rid === el.da ? 'greedy' : milky(w.m) ? 'milk' : el['rt' + w.i] < t - 0.45 ? 'push' : 'late';
          el['ct' + w.i] = t; el['ht' + w.i] = Math.max(t + C.see, el.hq); el.hq = el['ht' + w.i] + C.gap; el.pe = Math.max(el.pe, el['ht' + w.i] + C.after);
          note('caught', w, { why, left: 360 - el['an' + w.i], lead: el['an' + lead[0].i] });
        }
        for (const w of live) if (el['ht' + w.i] >= 0 && t >= el['ht' + w.i]) swat(el, sim, w);
      }
      if (t >= el.pe) { el.ph = 1; el.pt = t; el.rn++; el.gc = -1; el.sz = -1; el.pe = t + round(el).T + pl.rnd[el.rn % 12].T * (el.rn > 5 ? 0 : 1); for (let i = 0; i < N; i++) el['rt' + i] = -1; note('green', null, { n: el.rn }); sim.emit('flip', RING.cx, RING.cy, 1, -1); }
    }
    if (el.ph === 4) for (const [d, s] of [[0.7, 'kit_purr'], [C.peek, 'kit_meow']]) if (t >= el.win + d && t - h < el.win + d) sim.emit(s, RING.cx, RING.cy, 0, -1);
    steer(el, sim, pl, h);
    for (const w of all) { w.u.prog = w.u.out ? 0 : Math.max(0, 400 + el['an' + w.i]); w.u.best = w.u.prog; w.u.idle = 0; }
  }
  const milky = (m) => dist(m.x, m.y, MILK) < MILK.q + 16;
  const tang = (m) => { const x = m.x - RING.cx, y = m.y - RING.cy, l = Math.sqrt(x * x + y * y) || 1; return [-y / l, x / l, x / l, y / l, l]; };

  function swat(el, sim, w) {
    const m = w.m, k = el.ne++;
    el['ex' + k] = m.x; el['ey' + k] = m.y; el['et' + k] = sim.t; el['er' + k] = w.u.rid;
    w.u.out = true; sim.markOut(w.u, 'cat'); m.active = false; m.vx = 0; m.vy = 0;
    sim.emit('kit_thud', m.x, m.y, 0, -1); sim.emit('kit_whoosh', m.x, m.y, 0, -1); sim.emit('knockout', m.x, m.y, 2, w.u.rid);
  }
  function win(el, sim, one, lead) {
    el.win = sim.t; el.ph = 4; el.pt = sim.t; el.pe = sim.t + 9;
    sim.notes.push({ kind: 'cat', what: 'home', t: sim.t, rid: one.u.rid, x: one.m.x, y: one.m.y, gap: lead[1] ? el['an' + one.i] - el['an' + lead[1].i] : 99, left: lead.length });
    one.m.collide = false; sim.arrive(one.u, sim.world.t);
  }
  /** Platz der Siegerin: oben auf dem Kopf der schlafenden Katze. */
  const HEAD = { x: RING.cx + 6, y: RING.cy - 62 };

  function steer(el, sim, pl, h) {
    const t = sim.t, live = sim.runners.map((u, i) => ({ u, i, m: u.pm })).filter((w) => !w.u.out && w.m.active);
    let top = -999; for (const w of live) top = Math.max(top, el['an' + w.i]);
    for (const w of live) {
      const m = w.m, P = pl.mar[w.i], [tx, ty, nx, ny, l] = tang(m), vt = m.vx * tx + m.vy * ty, vn = m.vx * nx + m.vy * ny;
      if (el.ph === 4) {
        if (w.u.rid === sim.winner) { const k = Math.min(1, (t - el.win) / 0.5), ax = HEAD.x - m.x, ay = HEAD.y - m.y; m.vx = ax * (3 + 9 * k); m.vy = ay * (3 + 9 * k); } else { m.vx -= 5 * m.vx * h; m.vy -= 5 * m.vy * h; }
        continue;
      }
      const roll = el.ph === 1 ? t >= el.pt + C.go[0] + (C.go[1] - C.go[0]) * pl.rnd[el.rn % 12].go[w.i] : el['rt' + w.i] >= 0 && t < el['rt' + w.i];
      if (el['ct' + w.i] >= 0) { m.vx = 0; m.vy = 0; continue; }                           // erwischt: starr vor Schreck
      if (el.ph === 3 && el.gc < 0) { m.vx = 0; m.vy = 0; continue; }                      // Rot am Anfang
      if (!roll) { const k = Math.min(1, (milky(m) ? C.slip : C.brake) * h); m.vx -= k * m.vx; m.vy -= k * m.vy; continue; }
      // rollen: Tempo entlang der Bahn, Spur halten, um andere herum
      const greedy = w.u.rid === el.da && el.ph !== 1, V = C.v * P.pers * (greedy ? C.dash : 1) * (1 + C.band * Math.min(1, (top - el['an' + w.i]) / 60));
      let lane = P.lane + 26 * sin(P.p + P.f * t), push = 0;
      for (const o of live) {
        if (o === w) continue; const da = el['an' + o.i] - el['an' + w.i]; if (da < -4 || da > 24) continue;
        const ol = tang(o.m)[4], d = l - ol, need = 2 * R + 8; if (d > -need && d < need) push += (d >= 0 ? 1 : -1) * (1 - Math.abs(d) / need) * (1 - Math.max(0, da) / 24);
      }
      const ya = YARN.a - el['an' + w.i]; if (ya > -6 && ya < 34 && lane < YARN.r + YARN.q + R + 6) lane = YARN.r + YARN.q + R + 6;
      lane = Math.max(RING.r0 + R + 4, Math.min(RING.r1 - R - 4, lane + 90 * push));
      const at2 = C.acc * (V - vt), an = C.lane * (lane - l) * 6 - C.side * 2 * vn - vt * vt / l;
      m.vx += (at2 * tx + an * nx) * h; m.vy += (at2 * ty + an * ny) * h;
    }
  }

  function build(b) {
    const rad = b.rad, wall = (r) => { const p = [], n = 90; for (let i = 0; i <= n; i++) p.push(at(i * 360 / n, r)); p[n] = p[0].slice(); b.wall(p, { rest: 0.3, hidden: true }); };
    wall(RING.r1 + rad); wall(RING.r0 - rad);
    b.world.addStatic({ ax: YARN.x, ay: YARN.y, bx: YARN.x, by: YARN.y, rad: YARN.q, tag: 'track', rest: 0.35 });
    b.start = { x: RING.cx, y: RING.cy, dir: 0, slots: GRID.map(([a, r]) => at(a, r)), gate: { x: RING.cx, y: RING.cy, setOpen() {} } };
    redlight(b);
    // Ideallinie und Ziellinie nur als Platzhalter; den Weg zählt der Baustein selbst, das Ziel liegt außerhalb der Welt
    return { path: [[RING.cx, RING.cy - RING.r1], [RING.cx, RING.cy + RING.r1]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  register({
    id: 'redlight', title: 'RED LIGHT, GREEN LIGHT', format: 'short', xmas: 'Redlight',
    r: R, T: 20, field: null, cast: 'league24', castN: N, quota: [1], stages: 1, phys: { gravity: 0, reach: 56 },
    rules: { ready: 0, release: 0.5, look: 0.22, endHold: 2.4, lateMax: 4, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'RED LIGHT, GREEN LIGHT', hud: 'liga', show: { win: 'NEVER WOKE THE CAT!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, fx: true, gags: true, look: 'livingroom', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'redlight', title: 'RED LIGHT, GREEN LIGHT', world: 'bakery', build, rule: 'DO NOT WAKE THE CAT' }],
    menu: 'Arena · Red Light, Green Light (Short, in Arbeit)',
  });
  const focus = () => ({ x: 540, y: 960, z: 1, hold: true });

  EBS.KnockoutRedlight = { N, R, RING, MILK, DUCK, YARN, HEAD, ROUNDS, C, at, focus };
})(typeof window !== 'undefined' ? window : globalThis);
