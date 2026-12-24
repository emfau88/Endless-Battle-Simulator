/* Marble Knockout · Murmel-Liga, Weihnachts-Short WHO LIGHTS THE TREE? (25.12.2026).
 *
 * Zwölf Murmeln starten am Stern eines dunklen Riesenbaums und rollen über seine Äste nach unten. Jede Lampe leuchtet in
 * der Farbe der Murmel, die als Erste vorbeikommt. Unten steht der Schalter: Wer ihn zuerst erreicht, lässt den ganzen
 * Baum in seiner Farbe aufleuchten, und die Kamera fährt zurück, bis der Baum ganz im Bild ist. Niemand scheidet aus.
 *
 * Auf manchen Ästen funkt eine kaputte Lampe. Die Erste, die dort vorbeikommt, bekommt einen Schlag und fliegt zurück;
 * danach ist die Lampe aus. So trifft es meist die Führende, und das Feld bleibt zusammen.
 *
 * Baustein bulbs: je Lampe die Murmel (br) und die Zeit (bt), je kaputter Lampe zr und zt; einfache Felder (Sichern,
 * Laden, Hash). Welche Lampe kaputt ist, kommt aus dem Seed. Bild: levels/xmastree-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;

  const N = 12, R = 28, D = 2 * R, W = 1080, C = W / 2;
  const O = { ...HK.FMT.short, slope: 11.5, gap: 4.9, hole: 3.2, rows: 3 };
  const ROOMS = ['start', 'speed', 'alley', 'turnstiles', 'speed', 'bounce', 'turnstiles', 'alley', 'switch'];
  /** Halbe Baumbreite am ersten und letzten Ast, Lampen je Ast, Zielschalter vor dem Astende. */
  const B = { a0: 335, a1: 508, per: 9, finish: 3.2 };
  const K = Math.tan(O.slope * Math.PI / 180);

  /** Äste: Zickzack in der Baumform. Der nächste Ast ragt um die Lücke (hole) weiter hinaus und fängt die Murmeln auf. */
  const RAMPS = (() => {
    const n = ROOMS.length, half = (i) => B.a0 + (B.a1 - B.a0) * Math.min(1, i / (n - 1)), out = [];
    let y = O.top;
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? -1 : 1, last = i === n - 1, xa = C - dir * half(i), xb = last ? C + dir * half(i) : C + dir * (half(i + 1) - O.hole * D), ya = y, yb = ya + Math.abs(xb - xa) * K;
      out.push({ i, dir, xa, ya, xb, yb, last, half: half(i), at: (x) => ya + Math.abs(x - xa) * K, mid: (f) => xa + (xb - xa) * f });
      y = yb + O.gap * D;
    }
    return out;
  })();
  const LAST = RAMPS[RAMPS.length - 1], FX = LAST.xb - LAST.dir * B.finish * D;
  const TREE = { top: O.shelfY - 300, base: LAST.yb + 330 };                // Stern und Fuß des Stamms
  const LAMPS = RAMPS.flatMap((q) => Array.from({ length: B.per }, (_, j) => { const x = q.mid((j + 0.7) / (B.per + 0.4)); return { i: q.i, j, x, y: q.at(x) }; }));

  /** Kaputte Lampen: Äste, Stelle auf dem Ast (von, bis), Stoß zurück und hoch (E/s). */
  const ZAP = { on: [2, 3, 5, 6, 7, 8], from: 3, to: 6, last: 2, vx: 430, vy: 520 };

  const KEYS = []; ZAP.on.forEach((i) => KEYS.push('zr' + i, 'zt' + i)); LAMPS.forEach((_, k) => KEYS.push('br' + k, 'bt' + k));
  function bulbs(b) {
    const el = { type: 'bulbs', bodies: [], keys: KEYS, box: { x0: -2000, y0: -2500, x1: W + 2000, y1: LAST.yb + 2500 } };
    for (const k of KEYS) el[k] = -1;
    el.state = () => KEYS.map((k) => el[k]);
    /** Plan aus dem Seed: Nummer der kaputten Lampe je Ast. */
    el.plan = (sim) => {
      if (el._pl && el._pl.seed === sim.seed) return el._pl;
      const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'xmastree', sim.level.id)), at = {};
      for (const i of ZAP.on) at[i] = i * B.per + (i === LAST.i ? ZAP.last + Math.floor(2 * rg.next()) : ZAP.from + Math.floor((ZAP.to - ZAP.from) * rg.next()));
      return (el._pl = { seed: sim.seed, at });
    };
    el.tick = (sim) => {
      const pl = el.plan(sim);
      for (const u of sim.runners) {
        const m = u.pm; if (!m.active) continue;
        const q = RAMPS.find((p) => { const up = p.at(m.x) - m.y; return up > 0 && up < 1.7 * D && p.dir * (m.x - p.xa) > 0 && p.dir * (p.xb - m.x) > -D; });
        if (!q) continue;
        const z = pl.at[q.i];
        if (z !== undefined && el['zr' + q.i] < 0 && Math.abs(LAMPS[z].x - m.x) < 0.45 * D) {
          el['zr' + q.i] = u.rid; el['zt' + q.i] = sim.t; m.vx = -q.dir * ZAP.vx; m.vy = -ZAP.vy;
          sim.notes.push({ kind: 'bad', what: 'ZAPPED', rid: u.rid, t: sim.t, x: m.x, y: m.y });
          continue;
        }
        for (let j = 0; j < B.per; j++) { const k = q.i * B.per + j; if (el['br' + k] < 0 && Math.abs(LAMPS[k].x - m.x) < 0.6 * D) { el['br' + k] = u.rid; el['bt' + k] = sim.t; } }
      }
    };
    return b._add(el);
  }

  function build(b, c) {
    const d = c.d, rad = b.rad, per = Math.ceil(c.n / O.rows), x0 = RAMPS[0].xa + 0.9 * d, x1 = x0 + per * 1.3 * d;
    // Start am Stern: Regal über dem ersten Ast, darunter zwei Reihen Stifte
    const k = Math.max(2, Math.round((x1 - x0) / (2.6 * d))), y0 = O.shelfY + (x1 - x0) / k + 1.4 * d, dx = 2.4 * d;
    b.dropShelf({ x0, x1, y: O.shelfY, n: c.n, rows: O.rows, flaps: k, pad: 12 });
    for (let j = 0; j < 2; j++) for (let x = x0 + dx * (0.5 + 0.5 * j); x < x1 + (j ? dx : 0); x += dx) b.peg(x, y0 + j * 1.3 * d, 0.16 * d);
    RAMPS.forEach((q, i) => {
      if (i > 0 && !q.last) { const room = HK.ROOMS[ROOMS[i]]; if (room) room(b, c, q, O); }
      b.track([[q.xa, q.ya], [q.xb, q.yb]]);
    });
    // Rand des Baums links und rechts: Tannengirlande, hält alle auf dem Baum
    for (const e of [0, 1]) { const s = RAMPS.filter((q) => q.i % 2 === e).map((q) => [q.xa, q.ya]), f = s[0]; b.wall([[f[0], O.shelfY - 420], ...(LAST.i % 2 === e ? s : [...s, [LAST.xb, LAST.yb]])]); }
    const lo = LAST.at(FX) - rad, hi = lo - 3.4 * d;
    b.finishLine(LAST.dir > 0 ? { ax: FX, ay: lo, bx: FX, by: hi } : { ax: FX, ay: hi, bx: FX, by: lo });
    const o7 = 0.7 * d, path = [[(x0 + x1) / 2, O.shelfY - 1.5 * d]];
    for (const r of RAMPS) path.push([r.xa + r.dir * 1.2 * d, r.at(r.xa + r.dir * 1.2 * d) - o7], r.last ? [FX, r.at(FX) - o7] : [r.xb, r.at(r.xb) - o7]);
    bulbs(b);
    return { path, fin: b.finish, exit: null };
  }

  register({
    id: 'xmastree', title: 'WHO LIGHTS THE TREE?', format: 'short', xmas: 'XmasTree',
    r: R, T: O.T, field: null, cast: 'league24', castN: N, quota: [1], stages: 1,
    rules: { ready: 0.1, release: 0.35, look: 0.22, endHold: 3.8, lateMax: 4, lateAny: true, quietStart: 60, slowFinal: false, slowCut: false },
    hook: 'WHO LIGHTS THE TREE?', hud: 'liga', show: { win: 'LIGHTS THE TREE!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 0.2, zrate: 0.75, zmax: 1, lag: 0.6, dz: [0, 0], vmax: [4, 4] },
    safe: true, fx: true, gags: true, look: 'bigtree', gold: null,
    bounds: { x0: -1600, y0: TREE.top - 700, x1: W + 1600, y1: TREE.base + 900 },
    sections: [{ id: 'xmastree', title: 'WHO LIGHTS THE TREE?', world: 'toy', build, rule: 'FIRST TO THE SWITCH' }],
    menu: 'Weihnachten · Who Lights the Tree? (Short, in Arbeit)',
  });

  /** Kamera (levelsim focus): beim Feld wie im Santa-Short; ab dem Sieg langsam zurück, bis der ganze Baum im Bild ist. */
  function focus(sim) {
    const H = sim.H, live = sim.runners.filter((u) => !u.out && u.pm.active).sort((a, b) => b.prog - a.prog);
    if (sim.winnerT >= 0 && sim.t > sim.winnerT + 0.35) {
      // Der Fuß des Baums bleibt an seiner Stelle im Bild (600 unter der Mitte), der Baum wächst darüber ins Bild
      const zc = sim.cam ? sim.cam.z : 1;
      return { x: C, y: TREE.base - 600 / zc, z: (H / 2 + 600 - 250) / (TREE.base - TREE.top), hold: true, lag: 0.12 };
    }
    const lead = live[0] ? live[0].pm.y : O.top, back = live[Math.min(live.length - 1, 7)] ? live[Math.min(live.length - 1, 7)].pm.y : lead;
    let y = (lead + back) / 2; y = Math.max(y, lead - (H - 640) + H / 2);
    return { x: C, y: Math.max(400, Math.min(y, LAST.yb - 260)), z: 1, hold: true };
  }

  EBS.KnockoutXmasTree = { N, D, W, C, O, B, ROOMS, RAMPS, LAST, FX, TREE, LAMPS, ZAP, focus };
})(typeof window !== 'undefined' ? window : globalThis);
