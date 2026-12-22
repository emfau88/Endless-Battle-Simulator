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
  // Baustein lavaev: Tempo-Kapseln (BOOST, TURBO, ROCKET), bröckelnde Böden, ein Sprungpolster und PHEW!. Der Plan
  // (Plätze und Arten der Kapseln, Zeit des Bröckelns, Polster) kommt aus dem Seed (eigener Strom lavaev, nicht im
  // Zustand); was geschieht, steht in einfachen Feldern am Baustein (keys: Sichern, Laden, Hash). Die Darstellung liest
  // nur (art.js lavaEvents, lavaEvFront).
  const EV = {
    // Kapseln (vierte Fassung, Urteil des Nutzers: „ich sehe nur eine einzige“): liegen von Anfang an fest auf den Böden
    // floors, je Boden eine oder (mit two) zwei; Plätze als Anteil des Bodens vom hohen Ende (f 0) zur Säule (f 1).
    // lock: Eine Kapsel zündet erst, wenn die lock Ersten an ihr vorbei sind (sonst räumen die Vorderen alles ab; mit 1 gewann die Führende 5 s vorher in 27 bis 34 von 50, mit 3 in 23).
    floors: [1, 7], two: 0.7, slot1: [0.22, 0.62], slot2: [[0.18, 0.36], [0.46, 0.64]], segSlot: [0.14, 0.3], padSlot: [[0.38, 0.5], [0.55, 0.66]],
    kinds: [0.4, 0.75], lock: 3, take: 1.0, brake: 2.5,
    // Regel 5 (14.12., Urteil des Nutzers: Kapseln sollen sichtbar wirken): BOOST und TURBO sind ein Stoß beim Nehmen in
    // Richtung des Bodens um kick, höchstens auf Tempo v (vorher ein Schub über T, der meist erst in der Säule ablief);
    // ROCKET Satz im Bogen nach vorn mit kurzem Nachschub wie bisher. T ist bei BOOST und TURBO nur die Dauer des Scheins.
    // one: Wer eine wirkende Kapsel trägt (Schein läuft), nimmt keine zweite; sie bleibt für die Nächste liegen.
    boost: { T: 0.8, kick: 380, v: 900 }, turbo: { T: 1.4, kick: 650, v: 1150 }, rocket: { vx: 1000, vy: 560, T: 0.5, acc: 1400, v: 1200 },
    one: true,
    crumble: [2, 4, 6], seg: [0.38, 0.62], cT: [6, 13], cWait: 5, warn: 0.8, open: 1.4,
    pad: [1, 3, 5], padAt: 0.24, padV: [900, 720],
    phew: { near: 1.0, far: 3.5, win: 1.2, max: 3, gap: 2.5, from: 3 },
    // Abstand: Bröckeln und PHEW! frühestens gap s nach dem letzten Ereignis (Kapseln, Polster, Lavabomben zählen mit)
    gap: 2.0,
  };
  const NC = 14, KIND_NAMES = ['BOOST', 'TURBO', 'ROCKET'];
  const EV_KEYS = [];
  for (let k = 0; k < NC; k++) EV_KEYS.push('ca' + k, 'ct' + k, 'cr' + k);
  for (let j = 0; j < EV.crumble.length; j++) EV_KEYS.push('ua' + j, 'uc' + j);
  EV_KEYS.push('pr', 'pt', 'hn', 'hl', 'lt');
  for (let i = 0; i < 24; i++) EV_KEYS.push('hc' + i);

  /** Baustein lavaev: segs (bröckelnde Stücke mit Körper), pads (Kandidaten fürs Sprungpolster). */
  function lavaEvents(b, segs, pads, r) {
    const el = { type: 'lavaev', bodies: segs.map((s) => s.body), segs, pads, keys: EV_KEYS, EV, NC };
    for (const k of EV_KEYS) el[k] = -1;
    el.hn = 0; el.hl = -9; el.lt = -9;
    el.state = () => EV_KEYS.map((k) => el[k]);
    /** Plan aus dem Seed (nicht im Zustand, nach dem Laden gleich). */
    el.plan = (sim) => {
      if (el._pl && el._pl.seed === sim.seed) return el._pl;
      const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'lavaev', sim.level.id)), lv = levels();
      const ct = EV.cT[0] + (EV.cT[1] - EV.cT[0]) * rg.next(), pad = Math.min(pads.length - 1, Math.floor(rg.next() * pads.length));
      const caps = [], lerp = (a) => a[0] + (a[1] - a[0]) * rg.next();
      for (let i = EV.floors[0]; i <= EV.floors[1] && caps.length < NC; i++) {
        const L = lv[i], two = rg.next() < EV.two;
        let fs;
        if (EV.crumble.includes(i)) fs = [lerp(EV.segSlot)];                         // Bröckelstück in der Mitte frei
        else if (pads[pad] && pads[pad].i === i) fs = two ? EV.padSlot.map(lerp) : [lerp(EV.padSlot[0])];   // Polster vorne frei
        else fs = two ? EV.slot2.map(lerp) : [lerp(EV.slot1)];
        for (const fq of fs) {
          const x = L.xf + (L.xw - L.xf) * fq, q = rg.next();
          caps.push({ i, x, y: floorAt(L, x) - LAVA_RAD - r, dir: L.dir, kind: q < EV.kinds[0] ? 0 : q < EV.kinds[1] ? 1 : 2 });
        }
      }
      return (el._pl = { seed: sim.seed, caps, ct, pad });
    };
    /** Ist Stück j gerade offen (Körper aus)? */
    el.open = (j, t) => el['ua' + j] >= 0 && t >= el['ua' + j] + EV.warn && el['uc' + j] < 0;
    el.tick = (sim, h) => tickEvents(el, sim, h);
    return b._add(el);
  }
  /** Richtung des Bodens unter der Murmel (zur Säule hin), 0 in der Luft, in einer Säule oder auf dem Ausgang. */
  function floorDir(m, d) {
    for (let i = 0; i < LAVA.N; i++) {
      const L = lv[i], x0 = Math.min(L.xf, L.xc), x1 = Math.max(L.xf, L.xc);
      if (m.x < x0 || m.x > x1) continue;
      const y = floorAt(L, m.x);
      // nicht kurz vor der Säule (zu schnell prallt die Murmel von der Wand zurück aus der Säule)
      if (m.y > y - 1.6 * d && m.y < y && L.dir * (L.xc - m.x) > EV.brake * d) return L.dir;
    }
    return 0;
  }
  /** Dauer des Scheins je Art (wie art.js lavaEvFront): BOOST, TURBO, ROCKET mit Flug. */
  const capGlow = (kind) => [EV.boost.T, EV.turbo.T, EV.rocket.T + 0.5][kind];
  const dist2 = (m, x, y) => (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y);
  /** Ist die Murmel an der Kapsel vorbei (höher oder auf demselben Boden weiter Richtung Säule)? */
  const past = (m, c, d) => m.y < c.y - 1.5 * d || (Math.abs(m.y - c.y) < 1.5 * d && c.dir * (m.x - c.x) > d);
  function tickEvents(el, sim, h) {
    const t = sim.t, d = 2 * sim.r, pl = el.plan(sim), z = sim.hunter;
    if (!z || z.t0 < 0) return;
    const live = sim.runners.filter((u) => !u.out && !u.finished && u.pm.active).sort((a, b) => a.prog - b.prog || a.rid - b.rid);
    const lead = live.length ? live[live.length - 1] : null;
    let lb = -9;
    for (let k = 0; k < z.sk; k++) if (z['sa' + k] <= t) lb = Math.max(lb, z['sa' + k]);
    const last = Math.max(el.lt, lb), note = (q) => { sim.notes.push(q); el.lt = t; };
    // 1 · Kapseln: liegen fest; zünden (ca), sobald die Führende vorbei ist; wer dann zuerst hinrollt, bekommt sie
    for (let k = 0; k < pl.caps.length; k++) {
      const c = pl.caps[k];
      if (el['ca' + k] < 0 && (!EV.lock || (lead && live.slice(-EV.lock).every((u) => past(u.pm, c, d))))) el['ca' + k] = t;
      if (el['ca' + k] >= 0 && el['ct' + k] < 0) {
        const R2 = EV.take * d * EV.take * d;
        for (const u of live) {
          if (dist2(u.pm, c.x, c.y) > R2) continue;
          if (EV.one && pl.caps.some((q, j) => el['cr' + j] === u.rid && el['ct' + j] >= 0 && t - el['ct' + j] < capGlow(q.kind))) continue;
          el['ct' + k] = t; el['cr' + k] = u.rid;
          note({ kind: 'luck', what: KIND_NAMES[c.kind], rid: u.rid, t, x: u.pm.x, y: u.pm.y });
          if (c.kind === 2) { u.pm.vx = c.dir * EV.rocket.vx; u.pm.vy = -EV.rocket.vy; }
          else { const B = c.kind ? EV.turbo : EV.boost; u.pm.vx = c.dir * Math.min(B.v, Math.max(0, c.dir * u.pm.vx) + B.kick); }
          break;
        }
      }
      // Wirkung: nur ROCKET schiebt nach (in Fahrtrichtung, bis zum Tempo v)
      const ct = el['ct' + k];
      if (ct < 0 || c.kind !== 2) continue;
      const u = sim.runners.find((q) => q.rid === el['cr' + k]);
      if (!u || u.out || u.finished || !u.pm.active) continue;
      const m = u.pm, B = EV.rocket;
      if (t - ct < B.T) {
        // nur auf einem Boden und in dessen Richtung zur Säule (Schub nach oben warf Murmeln über die Wände, Schub nach
        // dem Vorzeichen des Tempos schob Abprallende zurück); nicht auf dem Ausgang
        const fd = floorDir(m, d);
        if (fd && fd * m.vx < B.v) m.vx += fd * B.acc * h;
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
  const LAVA_RAD = 10;
  function segDist(g, m) {
    const dx = g.x1 - g.x0, dy = g.yb - g.ya, L2 = dx * dx + dy * dy, s = Math.max(0, Math.min(1, ((m.x - g.x0) * dx + (m.y - g.ya) * dy) / L2));
    const ex = g.x0 + s * dx - m.x, ey = g.ya + s * dy - m.y;
    return Math.sqrt(ex * ex + ey * ey);
  }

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
    lavaEvents(b, segs, pads, d / 2).box = { x0: 0, y0: top, x1: P.xr + 200, y1: P.bot + 600 };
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
  const LAVARISE = {
    id: 'lavarise', title: 'THE LAVA IS RISING', format: 'short', hunt: true,
    r: LAVA.r, T: LAVA.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 1.2, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: lavaShort },
    hook: HK.KIND.lava.rule, hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'ESCAPED!' }, sound: 'cues', kit: 'marble-kit-v1',
    // Kamera steigt mit der Lava (levelsim focus, Zweig lava): Kante bei edge der Bildhöhe, Schacht im sicheren Feld
    cam: { zmin: ZOOM, zmax: ZOOM, lag: 0.6, dz: [0, 0], vmax: [0.3, 0.3], rise: { z: ZOOM, cx: (LAVA.xl + LAVA.xr) / 2, edge: 0.78, lag: 0.6 } },
    safe: true, fx: true, gags: true, look: 'neon', lava: true, gold: null,
    bounds: { x0: 0, y0: lv[lv.length - 1].Y - 1100, x1: LAVA.xr + 300, y1: LAVA.bot + 700 },
    sections: [{ id: 'hunt', title: 'THE LAVA IS RISING', world: 'forest', build, rule: HK.KIND.lava.rule }],
    menu: 'Jagd · The Lava Is Rising (Short, in Arbeit)',
  };
  register(LAVARISE);
  // Sonderfolge Geburtsmonate (22.12.2026): gleiche Leiter und Regeln, Kader months12 mit Namensschild, winterlicher
  // Stil neonXmas. Eigene Kennung, also eigene Rennen (Zufall der Strecke hängt an der id)
  register({
    ...LAVARISE, id: 'lavamonths', title: 'BIRTH MONTH LAVA RACE', cast: 'months12', look: 'neonXmas',
    hook: 'WHICH BIRTH MONTH\nSURVIVES?', ownHook: true, show: { ...LAVARISE.show, win: 'SURVIVES!' },
    sections: [{ ...LAVARISE.sections[0], title: 'BIRTH MONTH LAVA RACE' }],
    menu: 'Jagd · Birth Months vs. Lava (Short, in Arbeit)',
  });

  EBS.KnockoutLava = { LAVA, ZOOM, EV, KIND_NAMES, levels, floorAt };
})(typeof window !== 'undefined' ? window : globalThis);
