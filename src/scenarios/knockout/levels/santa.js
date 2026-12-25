/* Marble Knockout · Murmel-Liga, Weihnachts-Short SANTA IS DROPPING GIFTS (23.12.2026).
 *
 * Reines Rennen: zwölf Murmeln rollen im Zickzack ein verschneites Dach hinab, niemand scheidet aus. Wer zuerst durch den
 * Kamin fällt, gewinnt und landet in der Weihnachtsstube. Oben fliegt der Schlitten mit und wirft Geschenke auf einzelne
 * Murmeln: grüne helfen (TURBO, ROCKET, einmal SWAP: tauscht den Platz mit der Führenden), rote stören (BONK wirft
 * zurück, SNOW BOMB schiebt alle ringsum weg, FROZEN hält kurz fest).
 *
 * Baustein santa: Der Plan (Zeit, Rolle des Ziels, Art) kommt aus dem Seed (eigener Strom, nicht im Zustand); was
 * geschieht, steht in einfachen Feldern (keys: Sichern, Laden, Hash). Je Geschenk k: ga Abwurf, gx und gy Ort des Abwurfs,
 * gr Ziel, gt Treffer. Das Geschenk fliegt in FLY Sekunden zum Ziel und trifft immer (die Zeichnung rechnet die Bahn aus
 * diesen Werten). Verdeckte Regie: Rote gehen eher an die Vorderen, grüne eher an die Hinteren, damit das Feld eng
 * bleibt. Bild: levels/santa-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;
  const { tand } = EBS.KnockoutHelpers;

  const N = 12, R = 28, D = 2 * R, W = 1080;
  /** Hang: Räume, Neigung (Grad), Abstand der Rampen und Lücke (d). */
  const O = { ...HK.FMT.short, slope: 11.5, gap: 5.5, hole: 3.2 };
  const ROOMS = ['start', 'alley', 'speed', 'bounce', 'turnstiles', 'alley', 'speed', 'chimney'];
  /** Kamin: Mitte der Öffnung cx, Weite w (d), Rückwand up (d) über der Öffnung, Schacht deep (d) bis zur Decke der Stube,
   *  Höhe der Stube room (d). */
  const CH = { cx: 330, w: 2.7, up: 4.2, deep: 4.2, room: 8.6 };
  /** Geschenke. first: erster Abwurf nach dem Start, every und jit Abstand, fly Flugzeit, stop: ab diesem Anteil der
   *  Strecke der Führenden fällt keins mehr, swapAt: Anteil, ab dem der Tausch kommt,
   *  late: ab hier gehen rote genau an die Führende und grüne an ihre Verfolgerinnen (Ränge 2 bis 5): das Ende bleibt offen. */
  const G = {
    max: 18, first: 0.05, every: 1.3, jit: 0.12, fly: 0.85, stop: 0.93, swapAt: [0.34, 0.48], late: 0.58,
    turbo: { kick: 620, v: 1100, T: 1.3 }, rocket: { vx: 900, vy: 560, acc: 1300, v: 1150, T: 0.6 },
    bonk: { vx: 520, vy: 460, T: 1.0 }, bomb: { R: 4.2, v: 620, vy: 260, T: 0.8 }, ice: { T: 1.1, v: 45 }, swap: { T: 1.1 },
  };
  const KINDS = ['TURBO', 'ROCKET', 'BONK', 'SNOW BOMB', 'FROZEN', 'SWAP'];
  const GOOD = [true, true, false, false, false, true];
  /** Schlitten: Höhe unter dem oberen Bildrand top (Bildpunkte), Rand links und rechts, Nachlauf lag (s). */
  const SL = { top: 330, x0: 280, x1: 790, lag: 0.42 };

  const KEYS = ['sx', 'sy', 'vx', 'vy', 'dir', 'n', 'next', 'sw'];
  for (let k = 0; k < G.max; k++) KEYS.push('ga' + k, 'gx' + k, 'gy' + k, 'gr' + k, 'gt' + k, 'gk' + k, 'gp' + k);

  const RAMPS = HK.ramps(O, ROOMS.length, D);
  const LAST = RAMPS[RAMPS.length - 1];
  const MOUTH = { x0: CH.cx - CH.w * D / 2, x1: CH.cx + CH.w * D / 2 };
  MOUTH.y = LAST.at(LAST.dir < 0 ? MOUTH.x1 : MOUTH.x0);
  const CEIL = MOUTH.y + CH.deep * D, FLOOR = CEIL + CH.room * D;

  /** Laufrichtung der Rampe unter der Murmel. */
  function dirAt(m) {
    let best = RAMPS[0], bd = Infinity;
    for (const q of RAMPS) { const dy = q.at(m.x) - m.y; if (dy > -0.3 * D && dy < bd) { bd = dy; best = q; } }
    return best.dir;
  }

  function santa(b) {
    const el = { type: 'santa', bodies: [], keys: KEYS, box: { x0: -400, y0: -900, x1: W + 400, y1: FLOOR + 900 } };
    for (const k of KEYS) el[k] = -1;
    // steht schon im ersten Bild richtig (Kamera dort am oberen Rand der Welt: -560 + SL.top) und in Fahrt nach rechts
    el.sx = 355; el.sy = -560 + SL.top; el.vx = 215; el.vy = 0; el.dir = 1; el.n = 0; el.sw = 0;
    el.state = () => KEYS.map((k) => el[k]);
    /** Plan aus dem Seed: je Geschenk Abstand, Rolle (0 vorn, 1 Mitte, 2 hinten) und Art. */
    el.plan = (sim) => {
      if (el._pl && el._pl.seed === sim.seed) return el._pl;
      const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'santa', sim.level.id)), list = [];
      let bad = rg.next() < 0.5, last = -1;
      for (let k = 0; k < G.max; k++) {
        const q = rg.next(); let kind = bad ? (q < 0.42 ? 2 : q < 0.72 ? 3 : 4) : q < 0.5 ? 0 : 1;
        if (kind === last) kind = bad ? (kind === 2 ? 3 : kind === 3 ? 4 : 2) : 1 - kind;
        const role = bad ? (rg.next() < 0.7 ? 0 : 1) : rg.next() < 0.65 ? 2 : 1;
        list.push({ dt: G.every + G.jit * (2 * rg.next() - 1), role, kind, pick: rg.next() });
        last = kind; bad = rg.next() < 0.8 ? !bad : bad;
      }
      return (el._pl = { seed: sim.seed, list, swapAt: G.swapAt[0] + (G.swapAt[1] - G.swapAt[0]) * rg.next() });
    };
    el.tick = (sim, h) => tick(el, sim, h);
    return b._add(el);
  }

  function tick(el, sim, h) {
    const t = sim.t, pl = el.plan(sim), end = sim.sec.p1, find = (rid) => sim.runners.find((u) => u.rid === rid);
    const live = sim.runners.filter((u) => !u.out && !u.finished && u.pm.active).sort((a, b) => b.prog - a.prog || a.rid - b.rid);
    if (el.next < 0) el.next = t + G.first;
    // 1 · Abwurf
    if (el.n < G.max && t >= el.next && sim.winnerT < 0 && live.length > 3 && live[0].prog < G.stop * end) {
      const p = pl.list[el.n], swap = !el.sw && live[0].prog > pl.swapAt * end, n = live.length;
      const busy = (u) => { for (let k = 0; k < el.n; k++) if (el['gr' + k] === u.rid && (el['gt' + k] < 0 || t - el['gt' + k] < 1.4)) return true; return false; };
      const late = !swap && live[0].prog > G.late * end, role = swap ? 2 : p.role;
      let a = role === 0 ? 0 : role === 1 ? Math.floor(n * 0.3) : Math.floor(n * 0.62), z = role === 0 ? Math.min(3, n) : role === 1 ? Math.floor(n * 0.7) : n;
      if (late) { a = GOOD[p.kind] ? 1 : 0; z = GOOD[p.kind] ? 5 : 1; }
      const pool = live.slice(a, Math.max(z, a + 1)).filter((u) => !busy(u));
      if (pool.length) {
        const u = pool[Math.min(pool.length - 1, Math.floor(p.pick * pool.length))], k = el.n++;
        el['ga' + k] = t; el['gx' + k] = el.sx; el['gy' + k] = el.sy; el['gr' + k] = u.rid; el['gk' + k] = swap ? 5 : p.kind;
        if (swap) el.sw = 1;
        if (sim.tone !== 'classic') sim.emit(sim.kit ? 'kit_whoosh' : 'cue_whoosh', el.sx, el.sy, 0, -1);
      }
      el.next = t + p.dt;
    }
    // 2 · Treffer und Wirkung
    for (let k = 0; k < el.n; k++) {
      const u = find(el['gr' + k]), m = u.pm, kind = el['gk' + k];
      if (el['gt' + k] < 0) {
        if (t < el['ga' + k] + G.fly) continue;
        el['gt' + k] = t;
        if (u.finished || !m.active) continue;
        const dir = dirAt(m);
        sim.notes.push({ kind: GOOD[kind] ? 'luck' : 'bad', what: KINDS[kind], rid: u.rid, t, x: m.x, y: m.y });
        if (kind === 0) { m.vx = dir * Math.min(G.turbo.v, Math.max(0, dir * m.vx) + G.turbo.kick); }
        else if (kind === 1) { m.vx = dir * G.rocket.vx; m.vy = -G.rocket.vy; }
        else if (kind === 2) { m.vx = -dir * G.bonk.vx; m.vy = -G.bonk.vy; }
        else if (kind === 3) {
          const RB = G.bomb.R * D;
          for (const w of live) {
            const q = w.pm, dx = q.x - m.x, dy = q.y - m.y, l = Math.sqrt(dx * dx + dy * dy);
            if (l > RB) continue;
            const f = 1 - 0.6 * l / RB, sx = w === u ? -dir : dx < 0 ? -1 : 1;
            q.vx = sx * G.bomb.v * f; q.vy = -G.bomb.vy * f;
          }
        } else if (kind === 5) {
          const L = live.find((w) => w !== u);
          if (L && L.prog > u.prog) {
            const q = L.pm; el['gp' + k] = L.rid;
            for (const f of ['x', 'y', 'px', 'py', 'vx', 'vy', 'mask', 'zone']) { const v = m[f]; m[f] = q[f]; q[f] = v; }
            for (const f of ['seg', 'prog']) { const v = u[f]; u[f] = L[f]; L[f] = v; }
            u.best = u.prog; L.best = L.prog; u.idle = 0; L.idle = 0;
          }
        }
        continue;
      }
      const age = t - el['gt' + k];
      if (u.finished || !m.active) continue;
      if (kind === 1 && age < G.rocket.T) { const dir = dirAt(m); if (dir * m.vx > 0 && dir * m.vx < G.rocket.v) m.vx += dir * G.rocket.acc * h; }
      else if (kind === 4 && age < G.ice.T) { const v = Math.sqrt(m.vx * m.vx + m.vy * m.vy); if (v > G.ice.v) { const f = G.ice.v / v; m.vx *= f; if (m.vy < 0) m.vy *= f; } }
    }
    // 3 · Schlitten: hängt oben im Bild, zieht über das nächste Ziel hinweg hin und her (weiche Feder)
    const cam = sim.cam, w = 2 / SL.lag, ph = ((t - 0.2) / 2.6 + 0.25) * Math.PI, sway = EBS.KnockoutMath.sin(ph);
    const tx = (SL.x0 + SL.x1) / 2 - (SL.x1 - SL.x0) / 2 * EBS.KnockoutMath.cos(ph), ty = cam.y - sim.H / (2 * cam.z) + SL.top + 26 * sway;
    el.vx += (w * w * (tx - el.sx) - 2 * w * el.vx) * h; el.vy += (w * w * (ty - el.sy) - 2 * w * el.vy) * h;
    el.sx += el.vx * h; el.sy += el.vy * h;
    if (el.vx > 60) el.dir = 1; else if (el.vx < -60) el.dir = -1;
  }

  function build(b, c) {
    const d = c.d, rad = b.rad;
    b.wall([[20, -500], [20, LAST.yb + 2 * d]]); b.wall([[W - 20, -500], [W - 20, LAST.yb + 2 * d]]);
    let head = null;
    RAMPS.forEach((q, i) => {
      if (q.last) return;
      const res = HK.ROOMS[ROOMS[i]](b, c, q, O) || {};
      if (i === 0) head = res;
      b.track([[q.xa, q.ya], [q.xb, q.yb]]);
    });
    // Letzte Rampe bis an die Öffnung des Kamins; dahinter die hohe Rückwand
    const q = LAST, near = q.dir < 0 ? MOUTH.x1 : MOUTH.x0, far = q.dir < 0 ? MOUTH.x0 : MOUTH.x1;
    b.track([[q.xa, q.ya], [near, MOUTH.y]]);
    b.wall([[far, MOUTH.y - CH.up * d], [far, CEIL]]); b.wall([[near, MOUTH.y], [near, CEIL]]);
    b.finishLine({ ax: MOUTH.x0 + rad, ay: MOUTH.y + 0.9 * d, bx: MOUTH.x1 - rad, by: MOUTH.y + 0.9 * d });
    // Stube: Decke, Wände, Boden leicht zum Baum hin geneigt
    b.wall([[20, CEIL], [far, CEIL]]); b.wall([[near, CEIL], [W - 20, CEIL]]);
    b.wall([[20, CEIL], [20, FLOOR + d]]); b.wall([[W - 20, CEIL], [W - 20, FLOOR + d]]);
    b.net([[20, FLOOR - 70], [CH.cx, FLOOR - 26], [560, FLOOR], [700, FLOOR - 6], [W - 20, FLOOR - 40]], { hidden: true });
    const o7 = 0.7 * d, path = [[head.x, head.y]];
    for (const r of RAMPS) path.push([r.xa + r.dir * 1.2 * d, r.at(r.xa + r.dir * 1.2 * d) - o7], r.last ? [near + 0.3 * d, MOUTH.y - o7] : [r.xb, r.at(r.xb) - o7]);
    path.push([CH.cx, MOUTH.y + 0.9 * d]);
    santa(b);
    return { path, fin: b.finish, exit: null };
  }

  register({
    id: 'santa', title: 'SANTA IS DROPPING GIFTS', format: 'short', santa: true,
    r: R, T: O.T, field: null, cast: 'league24', castN: N, quota: [1], stages: 1,
    rules: { ready: 0.2, release: 0.5, look: 0.22, endHold: 2.0, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false },
    hook: 'SANTA IS DROPPING GIFTS!', hud: 'liga', show: { win: 'WINS CHRISTMAS!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1, lag: 0.7, dz: [0, 0], vmax: [0.6, 0.6] },
    safe: true, fx: true, gags: true, look: 'xmasNight', gold: null,
    bounds: { x0: 0, y0: -560, x1: W, y1: FLOOR + 620 },
    sections: [{ id: 'santa', title: 'SANTA IS DROPPING GIFTS', world: 'forest', build, rule: 'GREEN HELPS · RED HURTS' }],
    menu: 'Weihnachten · Santa Is Dropping Gifts (Short, in Arbeit)',
  });

  /** Kamera (levelsim focus): das ganze Feld im sicheren Bereich, die Führende nie unter der Bedienleiste unten; nach dem
   *  Sieg fährt sie zur Stube hinab. */
  function focus(sim) {
    const H = sim.H, x = W / 2;
    if (sim.winnerT >= 0) return { x, y: CEIL + 0.5 * CH.room * D + 0.05 * H, z: 1, hold: true, lag: 0.55 };
    let ya = Infinity, yb = -Infinity;
    for (const u of sim.runners) if (u.pm.active) { ya = Math.min(ya, u.pm.y); yb = Math.max(yb, u.pm.y); }
    let y = (ya + yb) / 2 - 0.04 * H;
    y = Math.min(y, ya - 560 + H / 2); y = Math.max(y, yb - (H - 520) + H / 2);
    return { x, y, z: 1, hold: true };
  }

  EBS.KnockoutSanta = { N, D, W, O, ROOMS, CH, G, KINDS, GOOD, SL, RAMPS, MOUTH, CEIL, FLOOR, dirAt, focus };
})(typeof window !== 'undefined' ? window : globalThis);
