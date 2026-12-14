/* Marble Knockout · Murmel-Liga, Jagd-Rennen: THE LAVA IS RISING (Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13,
 * Paket J10).
 *
 * Flucht nach oben: Die Lava steigt von unten (Jäger kind 'lava' in levelsim.js: Linie ey, Marke, Takt mit Gummiband,
 * Sofort-Fang unter der Linie). Wen sie erreicht, der ist raus (melted); die Letzte entkommt oben am Ausgang.
 *
 * Machbarkeit (Messung 14.12.2026, Plan Abschnitt 13): Trampoline allein tragen die Murmeln nicht zuverlässig nach oben
 * (Stau am Trampolin, Rückfälle über mehrere Ebenen). Zuverlässig ist eine Leiter mit Luftstrom: Jede Ebene ist ein
 * flacher Boden über die ganze Breite bis an die Wand; dort steigt eine breite Säule mit Aufwind (Zone blower, wie es sie
 * schon gibt) bis über das hohe Ende der nächsten Ebene, oben schiebt ein Querstrom hinüber. Der Strom wirkt auf alle
 * zugleich, darum staut nichts. Die Säulen wechseln die Seite (Zickzack nach oben).
 *
 * LAVA hält die Maße an einer Stelle (Welt; die Kamera zeigt die Strecke mit Zoom ZOOM so, dass sie links bündig im
 * sicheren Feld steht).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;

  /** Maße (Welt). xl, xr Wände der Strecke; cw Breite der Säulen; th Neigung der Böden (Grad); G Abstand der Ebenen an der
   *  Wand, G0 die erste (dort steht das Startregal); N Zahl der Säulen; fy, vcap Aufwind; px Querstrom oben; top (d) so weit
   *  reicht die Säule über das hohe Ende der nächsten Ebene, ph (d) Höhe des Querstroms. */
  const LAVA = {
    r: 28, T: 20, xl: 40, xr: 740, cw: 146, th: 5, G: 260, G0: 460, N: 8, bot: 3600,
    fy: 3400, vcap: 520, px: 1400, top: 1.0, ph: 1.6,
    shelf: { x0: 62, x1: 432 },
    // Ausgang oben (Duell wie J9): Wartebereich mit slope Grad bis zum Tor, dahinter sprint Grad, Drehkreuz, Ziel, Wand
    exit: { gate: 0.42, turn: 0.62, fin: 0.82, slope: 7, sprint: 9, settle: 0.45, wait: 1.5, maxLive: 3, turnV: 0.3 },
  };
  /** Zoom der Kamera: Die Strecke (xl bis xr) füllt das Bild links bündig bis vor den Streifen der Knöpfe rechts. */
  const ZOOM = 1.28;

  /** Ebenen von unten nach oben: dir +1 Säule rechts, Y Boden an der Wand (tiefes Ende), xf/yf hohes Ende neben der Säule
   *  der vorigen Ebene, xc Innenkante der Säule. */
  function levels(P = LAVA) {
    const k = Math.tan(P.th * Math.PI / 180), out = [];
    for (let i = 0; i <= P.N; i++) {
      const dir = i % 2 ? -1 : 1, Y = i === 0 ? P.bot : P.bot - P.G0 - (i - 1) * P.G;
      const xw = dir > 0 ? P.xr : P.xl, xc = xw - dir * P.cw;
      const xf = i === 0 ? (dir > 0 ? P.xl : P.xr) : dir > 0 ? P.xl + P.cw + 10 : P.xr - P.cw - 10;
      out.push({ i, dir, Y, xw, xc, xf, yf: Y - Math.abs(xw - xf) * k, k, last: i === P.N });
    }
    return out;
  }
  /** Höhe des Bodens einer Ebene an der Stelle x. */
  const floorAt = (L, x) => L.Y - Math.abs(L.xw - x) * L.k;

  // ------------------------------------------------------------------ Mini-Ereignisse (J10, Nachbesserung 14.12.2026)
  // Baustein lavaev: Kapseln (BOOST, SHIELD, HEAVY), bröckelnde Böden, ein Sprungpolster und PHEW!. Der Plan (Zeiten,
  // Ziele, Arten) kommt aus dem Seed (eigener Strom lavaev, nicht im Zustand); was geschieht, steht in einfachen
  // Feldern am Baustein (keys: Sichern, Laden, Hash). Die Darstellung liest nur (art.js lavaEvents, lavaEvFront).
  const EV = {
    caps: [3.4, 5.8, 8.2, 10.6, 13.0, 15.4], capJit: 0.5, ahead: 3, pop: 0.3, life: 4.5, take: 1.0,
    boost: { T: 1.1, acc: 2600, v: 950 }, heavy: { T: 2.2, damp: 2.2 }, shieldGrace: 0.8,
    crumble: [2, 4, 6], seg: [0.38, 0.62], cT: [6, 13], cWait: 5, warn: 0.8, open: 1.4,
    pad: [1, 3, 5], padAt: 0.24, padV: [900, 720],
    phew: { near: 1.0, far: 3.5, win: 1.2, max: 3, gap: 2.5, from: 3 },
    // Abstand (Nutzer: höchstens ein Ereignis alle 2 bis 3 s): Kapsel erscheint frühestens spawn s nach dem letzten
    // Ereignis (Aufnahme folgt etwa 0,5 bis 1 s später), Bröckeln und PHEW! frühestens gap s danach; late: Kapsel verfällt
    gap: 2.0, spawn: 1.4, late: 3,
  };
  const NC = 6, KIND_NAMES = ['BOOST', 'SHIELD', 'HEAVY'];
  const EV_KEYS = [];
  for (let k = 0; k < NC; k++) EV_KEYS.push('cs' + k, 'cx' + k, 'cy' + k, 'ck' + k, 'ct' + k, 'cr' + k, 'cp' + k);
  for (let j = 0; j < EV.crumble.length; j++) EV_KEYS.push('ua' + j, 'uc' + j);
  EV_KEYS.push('pr', 'pt', 'hn', 'hl', 'lt');
  for (let i = 0; i < 24; i++) EV_KEYS.push('hc' + i);

  /** Baustein lavaev: segs (bröckelnde Stücke mit Körper), pads (Kandidaten fürs Sprungpolster). */
  function lavaEvents(b, segs, pads) {
    const el = { type: 'lavaev', bodies: segs.map((s) => s.body), segs, pads, keys: EV_KEYS, EV };
    for (const k of EV_KEYS) el[k] = -1;
    el.hn = 0; el.hl = -9; el.lt = -9;
    el.state = () => EV_KEYS.map((k) => el[k]);
    /** Plan aus dem Seed (nicht im Zustand, nach dem Laden gleich). */
    el.plan = (sim) => {
      if (el._pl && el._pl.seed === sim.seed) return el._pl;
      const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'lavaev', sim.level.id));
      const caps = EV.caps.map((t0) => ({ t: t0 + EV.capJit * (2 * rg.next() - 1), who: rg.next(), kind: rg.next() }));
      const ct = EV.cT[0] + (EV.cT[1] - EV.cT[0]) * rg.next(), pad = Math.min(pads.length - 1, Math.floor(rg.next() * pads.length));
      return (el._pl = { seed: sim.seed, caps, ct, pad });
    };
    /** Ist Stück j gerade offen (Körper aus)? */
    el.open = (j, t) => el['ua' + j] >= 0 && t >= el['ua' + j] + EV.warn && el['uc' + j] < 0;
    el.tick = (sim, h) => tickEvents(el, sim, h);
    el.guard = (sim, u, why) => guardShield(el, sim, u, why);
    return b._add(el);
  }
  const dist2 = (m, x, y) => (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y);
  function tickEvents(el, sim, h) {
    const t = sim.t, d = 2 * sim.r, pl = el.plan(sim), z = sim.hunter, LV = EBS.KnockoutLevel;
    if (!z || z.t0 < 0) return;
    const live = sim.runners.filter((u) => !u.out && !u.finished && u.pm.active).sort((a, b) => a.prog - b.prog || a.rid - b.rid);
    const lead = live.length ? live[live.length - 1] : null;
    let lb = -9;
    for (let k = 0; k < z.sk; k++) if (z['sa' + k] <= t) lb = Math.max(lb, z['sa' + k]);
    const last = Math.max(el.lt, lb), note = (q) => { sim.notes.push(q); el.lt = t; };
    // 1 · Kapseln: erscheinen ein Stück vor einer Murmel aus dem Feld (nicht der Führenden); wer sie berührt, bekommt sie
    for (let k = 0; k < pl.caps.length && k < NC; k++) {
      const p = pl.caps[k];
      if (el['cs' + k] === -1 && t >= p.t) {
        if (sim.holdT >= 0 || live.length <= 3 || t > p.t + EV.late) { el['cs' + k] = -2; continue; }
        if (t < last + EV.spawn || pl.caps.some((_, j) => j !== k && el['cs' + j] >= 0 && el['ct' + j] < 0 && t - el['cs' + j] < EV.life)) continue;
        const pool = live.filter((u) => u !== lead), u = pool[Math.min(pool.length - 1, Math.floor(p.who * pool.length))];
        let s = u.prog + EV.ahead * d, q = null;
        for (let i = 0; i < 10 && !q; i++, s += d) { const pt = LV.pointAt(sim.lv.path, s); if (capAt(pt, d) && !onSeg(el, pt, d)) q = [pt[0], pt[1] + 0.8 * d - LAVA_RAD - sim.r]; }
        if (!q) { if (t > p.t + 2) el['cs' + k] = -2; continue; }
        const back = pool.indexOf(u) < pool.length / 2;
        el['ck' + k] = back ? (p.kind < 0.45 ? 0 : p.kind < 0.9 ? 1 : 2) : (p.kind < 0.2 ? 0 : p.kind < 0.4 ? 1 : 2);
        el['cs' + k] = t; el['cx' + k] = q[0]; el['cy' + k] = q[1];
      }
      const cs = el['cs' + k];
      if (cs >= 0 && el['ct' + k] < 0 && t - cs >= EV.pop && t - cs < EV.life) {
        const R2 = EV.take * d * EV.take * d;
        for (const u of live) {
          if (dist2(u.pm, el['cx' + k], el['cy' + k]) > R2) continue;
          el['ct' + k] = t; el['cr' + k] = u.rid;
          note({ kind: el['ck' + k] === 2 ? 'bad' : 'luck', what: KIND_NAMES[el['ck' + k]], rid: u.rid, t, x: u.pm.x, y: u.pm.y });
          break;
        }
      }
      // Wirkung: BOOST schiebt in Fahrtrichtung (in der Säule nach oben), HEAVY bremst
      const ct = el['ct' + k];
      if (ct < 0) continue;
      const u = sim.runners.find((q) => q.rid === el['cr' + k]);
      if (!u || u.out || u.finished || !u.pm.active) continue;
      const m = u.pm, kind = el['ck' + k];
      if (kind === 0 && t - ct < EV.boost.T) {
        const up = Math.abs(m.vy) > Math.abs(m.vx) && m.vy < 0, v = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
        if (v < EV.boost.v) { if (up) m.vy -= EV.boost.acc * h; else m.vx += (m.vx >= 0 ? 1 : -1) * EV.boost.acc * h; }
      } else if (kind === 2 && t - ct < EV.heavy.T) {
        const f = Math.max(0, 1 - EV.heavy.damp * h);
        m.vx *= f; if (m.vy < 0) m.vy *= f;
      }
    }
    // 2 · Bröckelnder Boden: zur Planzeit das Stück, auf dem gerade die meisten liegen; blinkt warn, ist open offen
    const S = el.segs;
    if (S.every((_, j) => el['ua' + j] < 0) && t >= pl.ct && t < pl.ct + EV.cWait && sim.holdT < 0 && t >= last + EV.gap) {
      let best = -1, bn = 0, who = -1;
      S.forEach((g, j) => {
        let n = 0, w = -1;
        for (const u of live) if (u.pm.x > g.x0 - 0.5 * d && u.pm.x < g.x1 + 0.5 * d && u.pm.y > Math.min(g.ya, g.yb) - 2 * d && u.pm.y < Math.max(g.ya, g.yb)) { n++; if (w < 0) w = u.rid; }
        if (n > bn) { bn = n; best = j; who = w; }
      });
      if (best >= 0) {
        el['ua' + best] = t;
        const u = sim.runners.find((q) => q.rid === who);
        note({ kind: 'bad', what: 'CRUMBLE', rid: who, t, x: u.pm.x, y: u.pm.y });
      }
    }
    S.forEach((g, j) => {
      const ua = el['ua' + j];
      if (ua >= 0 && el['uc' + j] < 0 && t >= ua + EV.warn + EV.open) {
        // wieder zu, sobald keine Murmel im Weg ist
        const R = sim.r + LAVA_RAD + 2;
        if (!sim.runners.some((u) => !u.out && u.pm.active && segDist(g, u.pm) < R)) el['uc' + j] = t;
      }
      g.body.enabled = !el.open(j, t);
    });
    // 3 · Sprungpolster: einmal; wer zuerst darüberrollt, fliegt in Fahrtrichtung weit voraus
    const P = el.pads[pl.pad];
    if (P && el.pr < 0) for (const u of live) {
      const m = u.pm;
      if (Math.abs(m.x - P.x) > 0.7 * d || m.y < P.y - 1.6 * d || m.y > P.y) continue;
      m.vx = P.dir * EV.padV[0]; m.vy = -EV.padV[1]; el.pr = u.rid; el.pt = t;
      note({ kind: 'luck', what: 'BOING', rid: u.rid, t, x: m.x, y: m.y });
      break;
    }
    // 4 · PHEW!: knapp über der Lava und dann davon (Säule oder Polster)
    const F = EV.phew;
    for (const u of live) {
      const gap = z.ey - u.pm.y, i = u.rid;
      if (i >= 24) continue;
      if (gap < F.near * d && gap > 0) el['hc' + i] = t;
      else if (el['hc' + i] >= 0 && t - el['hc' + i] > F.win) el['hc' + i] = -1;
      else if (el['hc' + i] >= 0 && gap > F.far * d) {
        el['hc' + i] = -1;
        if (el.hn < F.max && t - el.hl >= F.gap && t >= last + EV.gap && t >= z.t0 + F.from && z.mark !== u.rid) {
          el.hn++; el.hl = t; note({ kind: 'phew', rid: u.rid, t, x: u.pm.x, y: u.pm.y });
        }
      }
    }
  }
  /** SHIELD: schützt einmal vor der Fontäne (Takt) und vor einer Lavabombe, nicht vor der Lava selbst. Nach dem Platzen
   *  noch shieldGrace Sekunden (sonst schmölze sie in derselben Pfütze gleich danach). */
  function guardShield(el, sim, u, why) {
    if (why !== 'beat' && why !== 'spark') return false;
    const t = sim.t;
    for (let k = 0; k < NC; k++) {
      if (el['ck' + k] !== 1 || el['ct' + k] < 0 || el['cr' + k] !== u.rid) continue;
      const cp = el['cp' + k];
      if (cp < 0) { el['cp' + k] = t; sim.notes.push({ kind: 'luck', what: 'SAVED', rid: u.rid, t, x: u.pm.x, y: u.pm.y }); return true; }
      if (t - cp < EV.shieldGrace) return true;
    }
    return false;
  }
  const LAVA_RAD = 10;
  /** Kapseln nur in der Mitte der Böden: am hohen Ende fliegen die Murmeln nach dem Querstrom noch durch die Luft. */
  const capAt = (p, d) => p[0] > LAVA.xl + LAVA.cw + 2.5 * d && p[0] < LAVA.xr - LAVA.cw - 2.5 * d;
  function segDist(g, m) {
    const dx = g.x1 - g.x0, dy = g.yb - g.ya, L2 = dx * dx + dy * dy, s = Math.max(0, Math.min(1, ((m.x - g.x0) * dx + (m.y - g.ya) * dy) / L2));
    const ex = g.x0 + s * dx - m.x, ey = g.ya + s * dy - m.y;
    return Math.sqrt(ex * ex + ey * ey);
  }
  function onSeg(el, p, d) { return el.segs.some((g) => p[0] > g.x0 - d && p[0] < g.x1 + d && Math.abs(p[1] - (g.ya + g.yb) / 2) < 2 * d); }

  function build(b, c) {
    const P = LAVA, d = c.d, rad = b.rad, lv = levels(P), X = lv[lv.length - 1];
    const top = X.Y - 900;
    b.wall([[P.xl, top], [P.xl, P.bot + 600]]); b.wall([[P.xr, top], [P.xr, P.bot + 600]]);
    // START: Regal links über dem untersten Boden (zwei Reihen), das Feld fällt hinab und rollt zur ersten Säule
    const L0 = lv[0], sy = floorAt(L0, P.shelf.x1) - 200;
    b.dropShelf({ x0: P.shelf.x0, x1: P.shelf.x1, y: sy, n: c.n, rows: 2, pad: 4, flaps: 4 });
    const path = [[(P.shelf.x0 + P.shelf.x1) / 2, sy - 1.2 * d]], segs = [], pads = [];
    for (const L of lv) {
      if (L.last) break;
      const { dir, Y, xw, xc, xf, yf } = L, N = lv[L.i + 1];
      if (EV.crumble.includes(L.i)) {
        // bröckelnder Boden: der Boden in drei Teilen, das mittlere ist ein Körper, den lavaev ab- und anschaltet
        const pa = (f) => [xf + (xw - xf) * f, yf + (Y - yf) * f], A = pa(EV.seg[0]), B = pa(EV.seg[1]), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
        b.track([[xf, yf], A]); const ti = b.tracks.length - 1; b.track([B, [xw, Y]]); b.tracks[b.tracks.length - 1].cont = true;
        const body = b._body([{ ax: A[0] - mx, ay: A[1] - my, bx: B[0] - mx, by: B[1] - my, rad }], () => ({ x: mx, y: my, a: 0 }), { look: 'neon', tag: 'track' });
        const [p, q] = A[0] < B[0] ? [A, B] : [B, A];
        segs.push({ i: L.i, x0: p[0], ya: p[1], x1: q[0], yb: q[1], body, ti });
      } else b.track([[xf, yf], [xw, Y]]);
      if (EV.pad.includes(L.i)) { const x = xf + (xw - xf) * EV.padAt; pads.push({ i: L.i, x, y: floorAt(L, x) - rad, dir, a: Math.atan2(Y - yf, xw - xf) }); }
      // Säule mit Aufwind bis top d über das hohe Ende der nächsten Ebene, oben Querstrom hinüber
      const yTop = N.yf - P.top * d, x0 = Math.min(xw, xc), x1 = Math.max(xw, xc);
      b.area({ kind: 'blower', x0, y0: yTop, x1, y1: Y + 20, fy: -P.fy, vcap: P.vcap });
      const q0 = Math.min(xw, xc - dir * 1.5 * d), q1 = Math.max(xw, xc - dir * 1.5 * d);
      b.area({ kind: 'blower', x0: q0, y0: yTop - P.ph * d, x1: q1, y1: yTop, fx: -dir * P.px, fy: -1500, vcap: 600 });
      const xs = L.i === 0 ? P.shelf.x1 : xf + dir * 0.4 * d;
      path.push([xs, floorAt(L, xs) - 0.8 * d], [xw - dir * 0.6 * d, Y - 0.8 * d], [xw - dir * 0.6 * d, yTop - 0.5 * d]);
    }
    // AUSGANG: oberste Ebene vom hohen Ende bis an die Wand, flach bis zum Tor, dahinter steiler; Mischer; Ziel
    const E = P.exit, dir = X.dir, run = Math.abs(X.xw - X.xf), at = (f) => X.xf + dir * run * f;
    // Wartebereich mit slope Grad zum Tor hin (flacher blieben Murmeln nach dem Öffnen fast stehen), dahinter sprint Grad
    const xg = at(E.gate), y0 = X.yf, yg = y0 + Math.abs(xg - X.xf) * Math.tan(E.slope * Math.PI / 180), ks = Math.tan(E.sprint * Math.PI / 180), xfn = at(E.fin);
    const yE = (x) => (dir * (x - xg) <= 0 ? y0 + Math.abs(x - X.xf) * Math.tan(E.slope * Math.PI / 180) : yg + Math.abs(x - xg) * ks);
    const yfin = yE(xfn), yw = yfin + Math.abs(X.xw - xfn) * Math.tan(1 * Math.PI / 180);
    b.track([[X.xf, y0], [xg, yg], [xfn, yfin], [X.xw, yw]]);
    const lo = yfin - rad;
    b.finishLine(dir > 0 ? { ax: xfn, ay: lo, bx: xfn, by: lo - 3 * d } : { ax: xfn, ay: lo - 3 * d, bx: xfn, by: lo });
    const gate = b.gate({ x: xg, y: yg, h: 0.84 * d, mode: 'manual', open0: 0, kind: 'sprint' });
    const hx0 = Math.min(X.xf - dir * 2 * d, xg + dir * 10), hx1 = Math.max(X.xf - dir * 2 * d, xg + dir * 10);
    const hold = { gate, x0: hx0, x1: hx1, y0: yg - 1.6 * d, y1: yg + d, wait: E.wait, settle: E.settle, maxLive: E.maxLive };
    const xt = at(E.turn), arm = 1.25 * d;
    b.turnstile({ x: xt, y: yE(xt) - rad - 0.5 * d - arm, arm, arms: 3, rps: -dir * E.turnV });
    b._add({ type: 'calm', bodies: [], calm: { x0: Math.min(xt - dir * (arm + 3 * d), xt + dir * arm), y0: yE(xt) - 2.2 * d, x1: Math.max(xt - dir * (arm + 3 * d), xt + dir * arm), y1: yE(xt) + 0.4 * d } });
    path.push([X.xf + dir * 0.4 * d, yE(X.xf + dir * 0.4 * d) - 0.8 * d], [xg, yg - 0.8 * d], [xfn, yfin - 0.8 * d]);
    lavaEvents(b, segs, pads).box = { x0: 0, y0: top, x1: P.xr + 200, y1: P.bot + 600 };
    HK.hunter(b, { box: { x0: 0, y0: top, x1: P.xr + 200, y1: P.bot + 600 }, sparks: true });
    return { path, fin: b.finish, exit: null, hold };
  }

  const lv = levels();
  // Regel wie THE MAP IS BURNING (erster Fang früh: sofort Action); die Lava steht anfangs ey0 unter dem untersten Boden
  // Lavabomben (Glück und Pech, wie der Funkenflug in J9): Die Lava spuckt im Bogen eine Bombe vor die Führende; die Stelle
  // glüht warn Sekunden vor, dann ist sie life Sekunden flüssig (wer hineinrollt, schmilzt). Nur auf Böden (okAt), nicht in
  // den Säulen. Zeitpunkte als Anteil der Strecke der Führenden, dazu eine beim Öffnen des Tors.
  const D = 2 * LAVA.r, okAt = (p) => p[0] > LAVA.xl + LAVA.cw + 0.6 * D && p[0] < LAVA.xr - LAVA.cw - 0.6 * D;
  const spark = { at: [0.46, 0.6, 0.74], extra: 0.5, jit: 0.04, ahead: [0, 2], warn: 0.8, life: 1.3, R: 0.85, endGap: 1.5, gate: true, gateAhead: [1.5, 6], near: 2.5, okAt };
  // steady (Nachbesserung 14.12.): Die Lava steigt gleichmäßig, ihr Tempo ändert sich nur langsam (levelsim huntLogic)
  const steady = { vmin: 70, vmax: 240, gain: 0.8, acc: 70 };
  const lavaShort = { ...HK.HUNT.short, kind: 'lava', first: 2.4, duel: 3, ey0: LAVA.bot + 1.6 * D, spark, steady };
  register({
    id: 'lavarise', title: 'THE LAVA IS RISING', format: 'short', hunt: true,
    r: LAVA.r, T: LAVA.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: lavaShort },
    hook: HK.KIND.lava.rule, hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues',
    // Kamera steigt mit der Lava (levelsim focus, Zweig lava): Kante bei edge der Bildhöhe, Schacht im sicheren Feld
    cam: { zmin: ZOOM, zmax: ZOOM, lag: 0.6, dz: [0, 0], vmax: [0.3, 0.3], rise: { z: ZOOM, cx: (LAVA.xl + LAVA.xr) / 2, edge: 0.75, lag: 0.6 } },
    safe: true, fx: true, gags: true, look: 'neon', lava: true, gold: null,
    bounds: { x0: 0, y0: lv[lv.length - 1].Y - 1100, x1: LAVA.xr + 300, y1: LAVA.bot + 700 },
    sections: [{ id: 'hunt', title: 'THE LAVA IS RISING', world: 'forest', build, rule: HK.KIND.lava.rule }],
    menu: 'Jagd · The Lava Is Rising (Short, in Arbeit)',
  });

  EBS.KnockoutLava = { LAVA, ZOOM, EV, KIND_NAMES, levels, floorAt };
})(typeof window !== 'undefined' ? window : globalThis);
