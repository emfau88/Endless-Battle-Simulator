/* Marble Knockout · Murmel-Liga, Jagd-Rennen: SNAKE PIT (Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13, Paket J11).
 *
 * Modus Draufsicht: Blick von oben in eine Sandgrube, keine Schwerkraft (Level-Feld phys), keine Ideallinie. Eine
 * Schlange jagt die Murmeln; die Murmeln fliehen von selbst. Der Baustein snakepit führt die Jagd selbst (rules.hunt.own:
 * huntLogic in levelsim.js bleibt stehen) und schreibt Marke, Takt und Fänge in den gewohnten Jäger-Baustein (hunter),
 * damit Karten, Marke und Siegerkarte wie bei den anderen Jagd-Shorts laufen.
 *
 * Regel (Plan Abschnitt 5, hier übersetzt): „Letzte“ ist die Nächste zum Kopf. Sie bekommt warn Sekunden vor dem Takt
 * die Marke; kommt eine andere näher, springt die Marke nach stable Sekunden. Zum Takt beißt der Kopf zu, sobald die
 * Markierte in Reichweite ist. Wer den Kopf berührt, ist sofort dran. Die Letzte, die übrig ist, gewinnt.
 *
 * Zustand nur als einfache Felder am Baustein (Sichern, Laden, Hash): Kopf (hx, hy, hdx, hdy, hv), die Spur des Kopfes als
 * Ring aus NB Punkten (bx0…, by0…, bu0… mit Untergrund-Merker), Biss, Abtauchen, Wirbel, Kapseln, OOPS!, PHEW!. Der Plan
 * (Tempo und Bummeln je Murmel, Abtauch-Zeitpunkte, Wirbel, Kapseln) kommt aus dem Seed (eigener Strom snakepit) und ist
 * nicht Zustand. Die Zeichnung (arena-art.js) liest nur.
 *
 * Rechnet nur mit +, −, ×, ÷, Math.sqrt und sin/cos aus detmath.js (Node und Chromium gleich).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const HK = EBS.KnockoutHunt;
  const { register } = EBS.KnockoutLevels;
  const { sin, cos } = EBS.KnockoutMath;

  /** Bühne (Welt = Bild, 1080 × 1920, feste Kamera mit Zoom 1). Stadion-Oval: Mitte (cx, cy), halbe Breite A, halbe Höhe B,
   *  Eckradius R (Innenkante der Mauer). Liegt ganz im sicheren Feld der Shorts (rechts bis 900 < 930, unten bis 1478 < 1500).
   *  Säulen (Stein) und Prallpilze als Kreise [x, y, Radius]. */
  const PIT = {
    r: 44, T: 20, cx: 482, cy: 838, A: 418, B: 640, R: 330, wallRest: 0.55,
    pillars: [[482, 838, 56], [292, 500, 42], [676, 1168, 46]],
    bumpers: [[708, 540, 36], [250, 1230, 36], [560, 990, 34]], bumpKick: 430,
    // Startplätze der zwölf Murmeln und Kopf der Schlange (in Bewegung nach rechts oben)
    slots: [[330, 360], [530, 340], [690, 380], [170, 600], [430, 640], [830, 660], [300, 820], [680, 800], [180, 1020], [800, 1000], [440, 1150], [720, 1340]],
    head: [540, 1330], dir: [0.8, -0.6],
  };

  /** Startwerte der Draufsicht (Plan J11, Entwurf). d = Murmeldurchmesser. */
  const CFG = {
    // Kopf: Radius R, Tempo v (ohne Marke), vHunt (mit Marke), Drehrate (rad/s), Biss-Reichweite reach (d) und -dauer,
    // Berühren: Abstand Kopf–Murmel unter R + touch·r
    head: { R: 44, v: 290, vHunt: 450, late: 0.7, acc: 1300, turn: 3.6, turnHunt: 5.5, reach: 2.4, strikeT: 0.14, touch: 0.55, avoid: 70 },
    // Körper: Länge len0 plus grow je Fang (Einheiten), Spur-Abstand gap, Ringgröße NB
    body: { len0: 255, grow: 81, gap: 14 },
    // Murmeln: Flucht acc (stärker, je näher; ab near d), Körper meiden (bodyR d), Mauer (wallR d), Bummeln, Sandreibung,
    // verdecktes Tempo je Murmel pers; under: Flucht vor dem Hügel beim Abtauchen (Anteil)
    flee: { acc: 1250, near: 6.5, body: 1100, bodyR: 1.5, wall: 1500, wallR: 1.0, wander: 300, drag: 3.0, pers: [0.9, 1.1], under: 0.35, calm: 0.3 },
    // Takt: der letzte Fang bei end s (Gummiband), Grenzen des Takts; dive: geschätzte Dauer je Abtauchen
    beat: { end: 20.8, min: 1.2, max: 2.2, dive: 1.5 },
    // Abtauchen nach Fang k (je Zeile eine Wahl aus dem Seed; die dritte Zeile nur mit Wahrscheinlichkeit p3), Verzögerung
    // nach dem Fang, Phasen down und up (s), Tempo unter dem Sand, höchstens maxT s darunter; safe: Anteil der Läufe, in
    // denen sie neben der auftaucht, die am sichersten aussieht (sonst eine andere, nie die Nächste); off: so weit daneben (d)
    dive: { after: [[3, 4], [6, 7, 8]], last: [9], p3: 0.5, delay: 0.3, down: 0.32, up: 0.34, v: 980, turn: 9, maxT: 1.7, safe: 0.6, off: 2.0, scare: 520 },
    // Sandwirbel: Start zwischen t0 und t1 (s), Radius (d), Vorwarnung, Dauer, Kräfte; nur mit mindestens minLive Übrigen
    whirl: { t: [6.5, 12.5], R: 2.5, warn: 0.6, life: 2.4, swirl: 1700, pull: 650, drag: 2.5, minLive: 4 },
    // Tempo-Kapseln: n Stück an festen Plätzen, scharf ab first s und dann alle every s; BOOST und TURBO als Stoß vom Kopf weg
    caps: { n: 5, first: 2.4, every: [2.6, 3.4], take: 0.95, turboP: 0.4, lure: 3.6, lureA: 650, safeHead: 2.6,
      boost: { kick: 600, T: 0.9 }, turbo: { kick: 820, T: 1.4, flee: 1.45 } },
    // OOPS!: Kopf kommt dem eigenen Körper nahe (R d), ab min d hinter dem Kopf; zuckt zurück, slow s langsam
    oops: { R: 1.25, min: 4.5, slow: 0.55, gap: 4, max: 2 },
    // PHEW!: Marke springt weg von einer, die mindestens held s markiert war
    phew: { max: 3, gap: 2.5, held: 0.35 },
  };
  const NB = 120, NC = 8;

  // ------------------------------------------------------------------ Geometrie der Grube
  /** Abstand zur Mauer (innen positiv) und Normale nach innen. */
  function wallDist(x, y) {
    const P = PIT, sx = x < P.cx ? -1 : 1, sy = y < P.cy ? -1 : 1;
    const qx = (x - P.cx) * sx - (P.A - P.R), qy = (y - P.cy) * sy - (P.B - P.R);
    if (qx > 0 && qy > 0) {
      const l = Math.sqrt(qx * qx + qy * qy) || 1;
      return { d: P.R - l, nx: -sx * qx / l, ny: -sy * qy / l };
    }
    if (qx > qy) return { d: P.R - qx, nx: -sx, ny: 0 };
    return { d: P.R - qy, nx: 0, ny: -sy };
  }
  /** Mauer als Polylinie (Mittellinie der Kapseln rad außerhalb der Innenkante), im Uhrzeigersinn ab oben links. */
  function wallPts(rad) {
    const P = PIT, R = P.R + rad, ax = P.A - P.R, ay = P.B - P.R, pts = [], n = 14;
    const corner = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + R * cos(a), cy + R * sin(a)]); } };
    corner(P.cx - ax, P.cy - ay, Math.PI);
    corner(P.cx + ax, P.cy - ay, 1.5 * Math.PI);
    corner(P.cx + ax, P.cy + ay, 0);
    corner(P.cx - ax, P.cy + ay, 0.5 * Math.PI);
    pts.push(pts[0].slice());
    return pts;
  }
  const OBST = () => [...PIT.pillars, ...PIT.bumpers];
  /** Frei für eine Murmel (Mauer und Hindernisse mit Rand pad)? */
  function freeAt(x, y, pad) {
    if (wallDist(x, y).d < pad) return false;
    for (const [ox, oy, q] of OBST()) { const dx = x - ox, dy = y - oy; if (dx * dx + dy * dy < (q + pad) * (q + pad)) return false; }
    return true;
  }

  // ------------------------------------------------------------------ Baustein
  const KEYS = ['hx', 'hy', 'hdx', 'hdy', 'hv', 'bk', 'bd', 'sk', 'sr', 'dv', 'dt', 'dn', 'dtr', 'dx', 'dy', 'dsx', 'dsy', 'dlast',
    'wa', 'wx', 'wy', 'wn', 'ot', 'on', 'pn', 'pl', 'pm', 'pmT', 'win', 'nAte'];
  for (let i = 0; i < NB; i++) KEYS.push('bx' + i, 'by' + i, 'bu' + i);
  for (let k = 0; k < NC; k++) KEYS.push('ca' + k, 'ct' + k, 'cr' + k);

  function snakePit(b) {
    const el = { type: 'snakepit', bodies: [], keys: KEYS, CFG, PIT, NB, NC };
    for (const k of KEYS) el[k] = -1;
    // Kopf in Bewegung, Körper hinter ihm als sanfter Bogen (die Spur steht schon im ersten Bild)
    const [hx, hy] = PIT.head, [dx, dy] = PIT.dir, gap = CFG.body.gap, n0 = Math.ceil(CFG.body.len0 / gap) + 2;
    el.hx = hx; el.hy = hy; el.hdx = dx; el.hdy = dy; el.hv = CFG.head.v;
    el.bk = 0; el.bd = 0; el.dv = 0; el.dn = 0; el.wn = 0; el.on = 0; el.pn = 0; el.nAte = 0; el.win = -1;
    let px = hx, py = hy, ux = -dx, uy = -dy;
    const pts = [];
    for (let i = 0; i < n0; i++) {
      const a = 0.055;                                           // Bogen: je Punkt ein Stück weiter gedreht
      const c = cos(a), s = sin(a), nx = ux * c - uy * s, ny = ux * s + uy * c; ux = nx; uy = ny;
      px += ux * gap; py += uy * gap; pts.push([px, py]);
    }
    for (let i = pts.length - 1; i >= 0; i--) { const j = el.bk % NB; el['bx' + j] = pts[i][0]; el['by' + j] = pts[i][1]; el['bu' + j] = 0; el.bk++; }
    el.state = () => KEYS.map((k) => el[k]);
    el.plan = (sim) => planOf(el, sim);
    el.tick = (sim, h) => tick(el, sim, h);
    el.len = (n) => CFG.body.len0 + CFG.body.grow * n;
    el.box = { x0: 0, y0: 0, x1: 1080, y1: 1920 };
    return b._add(el);
  }

  /** Plan aus dem Seed (nicht im Zustand; nach dem Laden gleich). */
  function planOf(el, sim) {
    if (el._pl && el._pl.seed === sim.seed) return el._pl;
    const rg = new EBS.RNG(EBS.util.hashSeed(sim.seed, 'snakepit', sim.level.id)), F = CFG.flee, D = CFG.dive, d = 2 * sim.r;
    const pick = (a) => a[Math.min(a.length - 1, Math.floor(rg.next() * a.length))];
    const lerp = (a) => a[0] + (a[1] - a[0]) * rg.next();
    // je Murmel (nach Kader-Nummer): verdecktes Tempo und Bummeln (zwei Wellen)
    const mar = [];
    for (let i = 0; i < 24; i++) mar.push({ pers: lerp(F.pers), f1: 0.35 + 0.5 * rg.next(), f2: 0.9 + 0.9 * rg.next(), p1: 6.283 * rg.next(), p2: 6.283 * rg.next(), p3: 6.283 * rg.next() });
    // Abtauchen nach Fang k; jede Wahl mit eigenem Würfel „neben der Sichersten“
    const dives = D.after.map((row) => ({ k: pick(row), safe: rg.next() < D.safe, alt: rg.next() }));
    if (rg.next() < D.p3) dives.push({ k: pick(D.last), safe: rg.next() < D.safe, alt: rg.next() });
    const W = CFG.whirl, whirl = { t: lerp(W.t) };
    // Kapseln: Plätze frei von Mauer, Hindernissen, Startplätzen und dem Kopf; Zeiten und Arten
    const C = CFG.caps, caps = [];
    let ta = C.first;
    for (let k = 0; k < C.n; k++) {
      let x = 0, y = 0;
      for (let tries = 0; tries < 60; tries++) {
        x = PIT.cx + (2 * rg.next() - 1) * (PIT.A - 1.3 * d); y = PIT.cy + (2 * rg.next() - 1) * (PIT.B - 1.3 * d);
        if (!freeAt(x, y, 1.3 * d)) continue;
        if (PIT.slots.some(([sx, sy]) => (sx - x) * (sx - x) + (sy - y) * (sy - y) < 1.3 * d * 1.3 * d)) continue;
        if (caps.some((q) => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < 3.5 * d * 3.5 * d)) continue;
        const hx = x - PIT.head[0], hy = y - PIT.head[1];
        if (hx * hx + hy * hy < 4 * d * 4 * d) continue;
        break;
      }
      caps.push({ x, y, at: ta, kind: rg.next() < C.turboP ? 1 : 0 });
      ta += lerp(C.every);
    }
    return (el._pl = { seed: sim.seed, mar, dives, whirl, caps });
  }

  // ------------------------------------------------------------------ Schritt
  const len2 = (x, y) => x * x + y * y;
  function tick(el, sim, h) {
    const z = sim.hunter, H = sim.hunt, t = sim.t, r = sim.r, d = 2 * r, pl = planOf(el, sim), HC = CFG.head;
    if (!z) return;
    if (z.t0 < 0) { z.t0 = t; z.next = t + H.first; z.beat = H.beat; }
    const live = [];
    let alive = 0;
    for (const u of sim.runners) { if (u.out) continue; alive++; if (u.pm.active) live.push(u); }
    const over = el.win >= 0;
    // 1 · Murmeln: Kräfte für den nächsten Schritt
    steerMarbles(el, sim, live, pl, h);
    // 2 · Kopf: Biss, Abtauchen oder Jagd
    moveHead(el, sim, live, pl, h);
    // 3 · Spur
    record(el);
    if (!over) {
      // 4 · Abtauchen planen: nach Fang k, delay s nach dem Fang
      const dv = pl.dives[el.dn];
      if (el.dv === 0 && el.sk < 0 && dv && z.n >= dv.k && t >= z.lastT + CFG.dive.delay && live.length >= 3) startDive(el, sim, live, dv);
      // 5 · Marke und Fang
      markAndCatch(el, sim, live, alive, h);
      // 6 · Glück und Pech
      whirlLogic(el, sim, live, pl);
      capsLogic(el, sim, live, pl);
      oopsLogic(el, sim);
    }
    // 7 · Rang: Abstand zum Kopf (geglättet, damit die Krone nicht zappelt); niemand gilt als hängend
    for (const u of sim.runners) {
      if (u.out || !u.pm.active) continue;
      const dist = Math.sqrt(len2(u.pm.x - el.hx, u.pm.y - el.hy));
      u.prog += (dist - u.prog) * Math.min(1, 2.5 * h); u.best = u.prog; u.idle = 0;
    }
    // 8 · Sieg: die Letzte, die übrig ist
    if (!over && alive === 1) {
      const u = sim.runners.find((q) => !q.out);
      if (u) { el.win = t; sim.arrive(u, sim.world.t); z.mark = -1; }
    }
  }

  /** Ziel der Schlange: die Markierte, sonst die Nächste (mit Vorhalt nach deren Tempo). */
  function nearest(el, live, skip) {
    let best = null, bd = Infinity;
    for (const u of live) {
      if (u.finished || u === skip) continue;
      const q = len2(u.pm.x - el.hx, u.pm.y - el.hy);
      if (q < bd || (q === bd && best && u.rid < best.rid)) { bd = q; best = u; }
    }
    return best;
  }

  function steerMarbles(el, sim, live, pl, h) {
    const F = CFG.flee, t = sim.t, r = sim.r, d = 2 * r, under = el.dv === 2, wh = whirlOn(el, t);
    const Lb = el.len(sim.hunter.n);
    for (const u of live) {
      const m = u.pm, P = pl.mar[u.rid % 24];
      let ax = 0, ay = 0;
      // Flucht vom Kopf: stärker, je näher (quadratisch ab near d); beim Abtauchen schwächer (sie spüren nur das Grollen)
      const hx = m.x - el.hx, hy = m.y - el.hy, hd = Math.sqrt(hx * hx + hy * hy) || 1, R = F.near * d;
      let fear = hd < R ? (1 - hd / R) : 0;
      fear = F.calm + (1 - F.calm) * fear * (2 - fear);
      if (el.win >= 0 || u.finished) fear = 0;
      const turbo = capOn(el, pl, u.rid, t, 1);
      const k = (under ? F.under : 1) * P.pers * (turbo ? CFG.caps.turbo.flee : 1);
      ax += F.acc * fear * k * hx / hd; ay += F.acc * fear * k * hy / hd;
      // Körper meiden: nächster Spurpunkt (nur über dem Sand)
      if (el.dv !== 2) {
        let bx = 0, by = 0, bq = Infinity;
        forBody(el, Lb, (x, y, s, u0) => { if (u0) return; const q = len2(m.x - x, m.y - y); if (q < bq) { bq = q; bx = x; by = y; } });
        const BR = F.bodyR * d;
        if (bq < BR * BR) { const l = Math.sqrt(bq) || 1, w = 1 - l / BR; ax += F.body * w * (m.x - bx) / l; ay += F.body * w * (m.y - by) / l; }
      }
      // Mauer: weich nach innen (Rand wallR d)
      const wd = wallDist(m.x, m.y), WR = F.wallR * d + r;
      if (wd.d < WR) { const w = 1 - Math.max(0, wd.d - r) / (WR - r); ax += F.wall * w * wd.nx; ay += F.wall * w * wd.ny; }
      // Bummeln: zwei langsame Wellen je Murmel (fester Seed)
      const a = P.p1 + P.f1 * t + 0.6 * sin(P.p2 + P.f2 * t);
      ax += F.wander * cos(a); ay += F.wander * sin(a + P.p3 * 0.1);
      // Kapsel in der Nähe: hinrollen, wenn der Kopf weit genug weg ist (nie zwei Wirkungen zugleich)
      const C = CFG.caps;
      if (!capOn(el, pl, u.rid, t, -1) && hd > C.safeHead * d) {
        for (let c = 0; c < pl.caps.length; c++) {
          if (el['ca' + c] < 0 || el['ct' + c] >= 0) continue;
          const q = pl.caps[c], cx = q.x - m.x, cy = q.y - m.y, cl = Math.sqrt(cx * cx + cy * cy) || 1;
          if (cl < C.lure * d) { ax += C.lureA * cx / cl; ay += C.lureA * cy / cl; break; }
        }
      }
      let drag = F.drag;
      // Sandwirbel: dreht und zieht nach innen, dazu mehr Reibung
      if (wh) {
        const W = CFG.whirl, wx = el.wx - m.x, wy = el.wy - m.y, wl = Math.sqrt(wx * wx + wy * wy) || 1, WRd = W.R * d;
        if (wl < WRd) {
          const w = 1 - wl / WRd;
          ax += (W.pull * wx / wl - W.swirl * w * wy / wl); ay += (W.pull * wy / wl + W.swirl * w * wx / wl);
          drag += W.drag * w;
        }
      }
      m.vx += (ax - drag * m.vx) * h; m.vy += (ay - drag * m.vy) * h;
      // Sieg: die Siegerin rollt aus
      if (u.finished) { m.vx *= 1 - 3 * h; m.vy *= 1 - 3 * h; }
    }
  }
  /** Geht die Spur vom Kopf nach hinten bis zur Länge L ab: fn(x, y, s, unter) je Punkt (s = Bogenlänge ab Kopf). */
  function forBody(el, L, fn) {
    let px = el.hx, py = el.hy, s = 0;
    for (let i = 1; i <= NB && i <= el.bk; i++) {
      const j = (el.bk - i) % NB, x = el['bx' + j], y = el['by' + j];
      s += Math.sqrt(len2(x - px, y - py));
      if (s > L) break;
      fn(x, y, s, el['bu' + j]);
      px = x; py = y;
    }
  }

  function moveHead(el, sim, live, pl, h) {
    const HC = CFG.head, z = sim.hunter, t = sim.t, r = sim.r, d = 2 * r, D = CFG.dive;
    let tx, ty, vWant, turn = HC.turn;
    if (el.win >= 0) {
      // nach dem Sieg: satt und langsam weg von der Siegerin, Richtung Mitte (die Siegerin bleibt frei sichtbar)
      const w = sim.runners.find((u) => u.rid === sim.winner), ex = PIT.cx - el.hx, ey = PIT.cy - el.hy, el2 = Math.sqrt(ex * ex + ey * ey) || 1;
      let ax = ex / el2, ay = ey / el2;
      if (w) { const fx = el.hx - w.pm.x, fy = el.hy - w.pm.y, fl = Math.sqrt(fx * fx + fy * fy) || 1; ax += 1.5 * fx / fl; ay += 1.5 * fy / fl; }
      const side = el.hdx * ay - el.hdy * ax, a = (side >= 0 ? 1 : -1) * Math.min(2.6 * h, Math.abs(side) + (el.hdx * ax + el.hdy * ay < 0 ? 2.6 * h : 0));
      const c = cos(a), s = sin(a), nx = el.hdx * c - el.hdy * s, ny = el.hdx * s + el.hdy * c;
      el.hdx = nx; el.hdy = ny; el.hv += (120 - el.hv) * Math.min(1, 2 * h);
      step(el, h, false);
      return;
    }
    if (el.sk >= 0) {
      // Biss: schnell auf die Beute zu
      const u = sim.runners.find((q) => q.rid === el.sr);
      if (u && u.pm.active) { tx = u.pm.x; ty = u.pm.y; }
      else { tx = el.hx + el.hdx; ty = el.hy + el.hdy; }
      const dx = tx - el.hx, dy = ty - el.hy, l = Math.sqrt(dx * dx + dy * dy) || 1, rest = Math.max(h, HC.strikeT - (t - el.sk));
      el.hdx = dx / l; el.hdy = dy / l; el.hv = Math.max(el.hv, Math.min(2600, (l - 0.3 * r) / rest));
      step(el, h, true);
      return;
    }
    if (el.dv === 1) {
      // Abtauchen: langsam weiter, der Kopf sinkt
      el.hv += (180 - el.hv) * Math.min(1, 6 * h);
      step(el, h, true);
      if (t - el.dt >= D.down) { el.dv = 2; el.dt = t; }
      return;
    }
    if (el.dv === 2) {
      // unter dem Sand: der Hügel folgt der gewählten Murmel und kommt off d neben ihr hoch
      const u = sim.runners.find((q) => q.rid === el.dtr && !q.out && q.pm.active);
      if (u) {
        const p = emergeAt(u.pm, d); el.dx = p[0]; el.dy = p[1];
      }
      tx = el.dx; ty = el.dy; vWant = D.v; turn = D.turn;
      const dist = Math.sqrt(len2(tx - el.hx, ty - el.hy));
      steerTo(el, tx, ty, turn, h, true);
      el.hv += (vWant - el.hv) * Math.min(1, 8 * h);
      if (dist < 40 || t - el.dt >= D.maxT) {
        el.dv = 3; el.dt = t;
        // Auftauchen: Sand spritzt, wer nah ist, springt erschrocken weg
        for (const q of live) {
          const m = q.pm, dx = m.x - el.hx, dy = m.y - el.hy, l = Math.sqrt(dx * dx + dy * dy) || 1;
          if (l < 3 * d) { const k = D.scare * (1 - l / (3 * d)); m.vx += k * dx / l; m.vy += k * dy / l; }
        }
        if (sim.tone !== 'classic') sim.emit('kit_burst', el.hx, el.hy, 0, -1);
        // der Takt läuft weiter: Marke sofort, Biss nach warn
        z.next = Math.max(z.next, t + sim.hunt.warn);
      }
      step(el, Math.min(h, dist / Math.max(1, el.hv)), true);
      return;
    }
    if (el.dv === 3 && t - el.dt >= D.up) { el.dv = 0; el.dt = t; }
    // Jagd: Ziel ist die Markierte, sonst die Nächste
    const mk = z.mark >= 0 ? live.find((u) => u.rid === z.mark) : null, tgt = mk || nearest(el, live, null);
    if (tgt) {
      const m = tgt.pm, l = Math.sqrt(len2(m.x - el.hx, m.y - el.hy)), lead = Math.min(0.45, l / 700);
      tx = m.x + m.vx * lead; ty = m.y + m.vy * lead;
    } else { tx = el.hx + el.hdx * 100; ty = el.hy + el.hdy * 100; }
    // Tempo: mit Marke schneller; ist der Biss fällig und die Beute nicht in Reichweite, immer schneller (verdeckt)
    const late = mk && t > z.next ? Math.min(1, (t - z.next) / 1.0) : 0;
    vWant = (mk ? HC.vHunt : HC.v) * (1 + HC.late * late);
    if (mk) turn = HC.turnHunt;
    if (el.ot >= 0 && t - el.ot < CFG.oops.slow) vWant *= 0.35;
    steerTo(el, tx, ty, turn, h, false);
    el.hv += Math.max(-HC.acc * h, Math.min(HC.acc * h, vWant - el.hv));
    step(el, h, false);
  }
  /** Stelle, an der die Schlange neben Murmel m auftaucht: off d zur Mitte der Grube hin, frei von Hindernissen. */
  function emergeAt(m, d) {
    const D = CFG.dive;
    let ux = PIT.cx - m.x, uy = PIT.cy - m.y;
    const l = Math.sqrt(ux * ux + uy * uy);
    if (l < 1) { ux = 0; uy = 1; } else { ux /= l; uy /= l; }
    for (let i = 0; i < 8; i++) {
      const a = (i % 2 ? 1 : -1) * Math.floor((i + 1) / 2) * 0.55, c = cos(a), s = sin(a);
      const x = m.x + (ux * c - uy * s) * D.off * d, y = m.y + (ux * s + uy * c) * D.off * d;
      if (freeAt(x, y, CFG.head.R + 6)) return [x, y];
    }
    return [m.x + ux * D.off * d, m.y + uy * D.off * d];
  }
  /** Lenkt die Richtung des Kopfes zum Ziel, höchstens turn rad/s; weicht Hindernissen und der Mauer aus. */
  function steerTo(el, tx, ty, turn, h, under) {
    const HC = CFG.head;
    let ux = tx - el.hx, uy = ty - el.hy, l = Math.sqrt(ux * ux + uy * uy) || 1;
    ux /= l; uy /= l;
    // ausweichen (auch unter dem Sand: der Hügel läuft um die Säulen)
    let ox = 0, oy = 0;
    for (const [x, y, q] of OBST()) {
      const dx = el.hx - x, dy = el.hy - y, dl = Math.sqrt(dx * dx + dy * dy) || 1, gap = dl - q - HC.R;
      if (gap < HC.avoid) { const w = 1 - Math.max(0, gap) / HC.avoid; ox += 1.6 * w * dx / dl; oy += 1.6 * w * dy / dl; }
    }
    const wd = wallDist(el.hx, el.hy);
    if (wd.d < HC.R + HC.avoid) { const w = 1 - Math.max(0, wd.d - HC.R) / HC.avoid; ox += 1.8 * w * wd.nx; oy += 1.8 * w * wd.ny; }
    ux += ox; uy += oy; l = Math.sqrt(ux * ux + uy * uy) || 1; ux /= l; uy /= l;
    // drehen um höchstens turn·h
    const dot = el.hdx * ux + el.hdy * uy, crs = el.hdx * uy - el.hdy * ux, a = turn * h;
    if (dot > cos(a)) { el.hdx = ux; el.hdy = uy; return; }
    const sg = crs >= 0 ? 1 : -1, c = cos(a), s = sin(a) * sg, nx = el.hdx * c - el.hdy * s, ny = el.hdx * s + el.hdy * c, nl = Math.sqrt(nx * nx + ny * ny) || 1;
    el.hdx = nx / nl; el.hdy = ny / nl;
    void under;
  }
  /** Bewegt den Kopf um hv·h; hält ihn in der Grube und aus den Säulen. */
  function step(el, h, free) {
    const HC = CFG.head;
    el.hx += el.hdx * el.hv * h; el.hy += el.hdy * el.hv * h;
    const wd = wallDist(el.hx, el.hy), m = HC.R * 1.5;   // gezeichnet ist der Kopf halb so breit wie 1,5 R: bleibt ganz im Sand
    if (wd.d < m) { el.hx += wd.nx * (m - wd.d); el.hy += wd.ny * (m - wd.d); }
    if (free) return;
    for (const [x, y, q] of OBST()) {
      const dx = el.hx - x, dy = el.hy - y, dl = Math.sqrt(dx * dx + dy * dy) || 1, need = q + HC.R * 0.8;
      if (dl < need) { el.hx = x + dx / dl * need; el.hy = y + dy / dl * need; }
    }
  }
  /** Spur: alle gap Einheiten Weg ein Punkt (mit Merker „unter dem Sand“). */
  function record(el) {
    const gap = CFG.body.gap, j0 = (el.bk - 1 + NB) % NB, lx = el['bx' + j0], ly = el['by' + j0];
    const l = Math.sqrt(len2(el.hx - lx, el.hy - ly));
    el.bd = l;
    if (l < gap) return;
    const j = el.bk % NB;
    el['bx' + j] = el.hx; el['by' + j] = el.hy; el['bu' + j] = el.dv === 2 ? 1 : 0;
    el.bk++; el.bd = 0;
  }

  function startDive(el, sim, live, dv) {
    const t = sim.t, z = sim.hunter;
    // Ziel: am sichersten (am weitesten vom Kopf) oder eine andere, nie die Nächste
    const by = live.filter((u) => !u.finished).slice().sort((a, b) => len2(b.pm.x - el.hx, b.pm.y - el.hy) - len2(a.pm.x - el.hx, a.pm.y - el.hy) || a.rid - b.rid);
    let tgt = by[0];
    if (!dv.safe && by.length > 2) tgt = by[1 + Math.min(by.length - 3, Math.floor(dv.alt * (by.length - 2)))];
    el.dv = 1; el.dt = t; el.dtr = tgt.rid; el.dsx = el.hx; el.dsy = el.hy; el.dn++;
    const p = emergeAt(tgt.pm, 2 * sim.r); el.dx = p[0]; el.dy = p[1];
    z.mark = -1; z.cand = -1;
    sim.notes.push({ kind: 'arena', what: 'dive', t, x: el.hx, y: el.hy });
    if (sim.tone !== 'classic') sim.emit('kit_dig', el.hx, el.hy, 0, -1);
  }

  /** Takt, Marke, Biss, Sofort-Fang. */
  function markAndCatch(el, sim, live, alive, h) {
    const z = sim.hunter, H = sim.hunt, t = sim.t, r = sim.r, d = 2 * r, HC = CFG.head, B = CFG.beat;
    if (el.dv === 1 || el.dv === 2) return;
    const need = alive - H.escape;
    if (need <= 0 || live.length < 2) { z.mark = -1; return; }
    // Biss läuft: Ende nach strikeT oder bei Berührung
    if (el.sk >= 0) {
      const u = sim.runners.find((q) => q.rid === el.sr);
      if (!u || u.out || !u.pm.active) { el.sk = -1; return; }
      const l = Math.sqrt(len2(u.pm.x - el.hx, u.pm.y - el.hy));
      if (l < HC.R + 0.4 * r || t - el.sk >= HC.strikeT - 1e-9) eat(el, sim, u);
      return;
    }
    const near = nearest(el, live, null);
    let mk = z.mark >= 0 ? live.find((u) => u.rid === z.mark) || null : null;
    if (z.mark >= 0 && !mk) { z.mark = -1; z.cand = -1; }
    // Marke warn vor dem Takt auf die Nächste; springt nach stable s zu einer neuen Nächsten
    if (near && t >= z.next - H.warn - 1e-9) {
      if (!mk) {
        z.mark = near.rid; z.markT = t; z.cand = -1; mk = near;
        if (sim.tone !== 'classic') sim.emit('kit_hiss', near.pm.x, near.pm.y, 0, near.rid);
      } else if (near !== mk) {
        if (z.cand !== near.rid) { z.cand = near.rid; z.candT = t; }
        else if (t - z.candT >= H.stable - 1e-9) {
          // PHEW!: die bisher Markierte ist davongekommen
          const P = CFG.phew;
          if (sim.level.gags && t - z.markT >= P.held && el.pn < P.max && t - el.pl >= P.gap) {
            el.pn++; el.pl = t; sim.notes.push({ kind: 'phew', rid: mk.rid, t, x: mk.pm.x, y: mk.pm.y });
          }
          z.mark = near.rid; z.markT = t; z.cand = -1; z.jumps++; mk = near;
        }
      } else z.cand = -1;
    }
    // Biss zum Takt, wenn die Markierte in Reichweite ist
    if (mk && t >= z.next - 1e-9 && t - z.lastT >= H.gapMin - 1e-9) {
      const l = Math.sqrt(len2(mk.pm.x - el.hx, mk.pm.y - el.hy));
      if (l <= HC.reach * d) {
        el.sk = t; el.sr = mk.rid;
        mk.pm.vx *= 0.4; mk.pm.vy *= 0.4;                       // erstarrt vor Schreck
        if (sim.tone !== 'classic') sim.emit('kit_snap', el.hx, el.hy, 0, mk.rid);
        return;
      }
    }
    // Sofort-Fang: wer den Kopf berührt (nie die Führende, frühestens gapMin nach dem letzten Fang)
    if (t - z.lastT >= H.gapMin - 1e-9 && t >= z.t0 + H.first - 0.4 && el.dv === 0) {   // nicht vor der Regelzeile
      for (const u of live) {
        if (u.finished || u.rid === sim.leader) continue;
        const l = Math.sqrt(len2(u.pm.x - el.hx, u.pm.y - el.hy));
        if (l < HC.R + HC.touch * r) {
          el.sk = t; el.sr = u.rid;
          if (sim.tone !== 'classic') sim.emit('kit_snap', el.hx, el.hy, 0, u.rid);
          return;
        }
      }
    }
    void h; void B;
  }
  /** Fang: Murmel ist raus (eaten); der Takt rechnet das Gummiband neu (letzter Fang bei beat.end s). */
  function eat(el, sim, u) {
    const z = sim.hunter, B = CFG.beat, t = sim.t, pl = planOf(el, sim);
    const x = u.pm.x, y = u.pm.y;
    sim.huntCatch(u);
    el.sk = -1; el.nAte++;
    // die Gefressene liegt im Hinweis an der Stelle des Bisses (Karte), Ton: Schlucken
    if (sim.tone !== 'classic') sim.emit('kit_gulp', x, y, 0, u.rid);
    const left = sim.runners.filter((q) => !q.out).length - sim.hunt.escape;
    if (left > 0) {
      const dives = pl.dives.filter((q, i) => i >= el.dn).length;
      let beat = (B.end - t - B.dive * dives) / left;
      beat = Math.max(B.min, Math.min(B.max, beat));
      z.beat = beat; z.next = t + beat;
    }
  }

  // ------------------------------------------------------------------ Glück und Pech
  const whirlOn = (el, t) => el.wa >= 0 && t >= el.wa + CFG.whirl.warn && t < el.wa + CFG.whirl.warn + CFG.whirl.life;
  function whirlLogic(el, sim, live, pl) {
    const W = CFG.whirl, t = sim.t, d = 2 * sim.r;
    if (el.wa < 0) {
      if (t < pl.whirl.t || live.length < W.minLive || el.dv !== 0 || el.sk >= 0) return;
      // dort, wo die liegt, die am sichersten aussieht (Pech für sie), frei von Mauer und Hindernissen
      let far = null, fd = -1;
      for (const u of live) { const q = len2(u.pm.x - el.hx, u.pm.y - el.hy); if (q > fd) { fd = q; far = u; } }
      if (!far) return;
      let x = far.pm.x, y = far.pm.y;
      for (let i = 0; i < 12 && !freeAt(x, y, 1.2 * d); i++) { x += (PIT.cx - x) * 0.18; y += (PIT.cy - y) * 0.18; }
      el.wa = t; el.wx = x; el.wy = y;
      if (sim.tone !== 'classic') sim.emit('kit_whoosh', x, y, 0, -1);
      return;
    }
    if (el.wn !== 1) {
      if (!whirlOn(el, t)) return;
      for (const u of live) {
        if (len2(u.pm.x - el.wx, u.pm.y - el.wy) < W.R * d * W.R * d * 0.5) {
          el.wn = 1; sim.notes.push({ kind: 'bad', what: 'SAND WHIRL', rid: u.rid, t, x: u.pm.x, y: u.pm.y });
          break;
        }
      }
    }
  }
  /** Trägt Murmel rid gerade die Wirkung einer Kapsel (kind −1: jede Art)? */
  function capOn(el, pl, rid, t, kind) {
    for (let c = 0; c < pl.caps.length; c++) {
      const ct = el['ct' + c];
      if (ct < 0 || el['cr' + c] !== rid) continue;
      const q = pl.caps[c], T = q.kind ? CFG.caps.turbo.T : CFG.caps.boost.T;
      if (t - ct < T && (kind < 0 || kind === q.kind)) return true;
    }
    return false;
  }
  function capsLogic(el, sim, live, pl) {
    const C = CFG.caps, t = sim.t, r = sim.r, d = 2 * r;
    for (let c = 0; c < pl.caps.length; c++) {
      const q = pl.caps[c];
      if (el['ca' + c] < 0) { if (t >= q.at) el['ca' + c] = t; continue; }
      if (el['ct' + c] >= 0) continue;
      for (const u of live) {
        if (u.finished || len2(u.pm.x - q.x, u.pm.y - q.y) > C.take * d * C.take * d) continue;
        if (capOn(el, pl, u.rid, t, -1)) continue;                   // eine Kapsel auf einmal
        el['ct' + c] = t; el['cr' + c] = u.rid;
        // Stoß vom Kopf weg (mit etwas der eigenen Richtung), sofort sichtbar
        const m = u.pm, B = q.kind ? C.turbo : C.boost;
        let ax = m.x - el.hx, ay = m.y - el.hy;
        const al = Math.sqrt(ax * ax + ay * ay) || 1, v = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
        ax /= al; ay /= al;
        if (v > 1) { ax = 0.7 * ax + 0.3 * m.vx / v; ay = 0.7 * ay + 0.3 * m.vy / v; const l = Math.sqrt(ax * ax + ay * ay) || 1; ax /= l; ay /= l; }
        const sp = Math.min(1400, 0.3 * v + B.kick);
        m.vx = ax * sp; m.vy = ay * sp;
        sim.notes.push({ kind: 'luck', what: q.kind ? 'TURBO' : 'BOOST', rid: u.rid, t, x: m.x, y: m.y });
        break;
      }
    }
  }
  /** OOPS!: Der Kopf kommt dem eigenen Körper nahe; die Schlange zuckt zurück und wird kurz langsam. */
  function oopsLogic(el, sim) {
    const O = CFG.oops, t = sim.t, d = 2 * sim.r;
    if (el.dv !== 0 || el.sk >= 0 || el.on >= O.max || (el.ot >= 0 && t - el.ot < O.gap)) return;
    let hit = null;
    forBody(el, el.len(sim.hunter.n), (x, y, s, u0) => { if (!hit && !u0 && s > O.min * d && len2(x - el.hx, y - el.hy) < O.R * d * O.R * d) hit = [x, y]; });
    if (!hit) return;
    el.ot = t; el.on++;
    // zurückzucken: Richtung weg vom eigenen Körper
    let ux = el.hx - hit[0], uy = el.hy - hit[1];
    const l = Math.sqrt(ux * ux + uy * uy) || 1; ux /= l; uy /= l;
    const nx = 0.4 * el.hdx + ux, ny = 0.4 * el.hdy + uy, nl = Math.sqrt(nx * nx + ny * ny) || 1;
    el.hdx = nx / nl; el.hdy = ny / nl; el.hv *= 0.5;
    sim.notes.push({ kind: 'arena', what: 'oops', t, x: el.hx, y: el.hy });
    if (sim.tone !== 'classic') sim.emit('cue_bad', el.hx, el.hy, 0, -1);
  }

  // ------------------------------------------------------------------ Level
  function build(b, c) {
    const rad = b.rad, d = c.d;
    b.wall(wallPts(rad), { rest: PIT.wallRest, hidden: true });
    for (const [x, y, q] of PIT.pillars) b.world.addStatic({ ax: x, ay: y, bx: x, by: y, rad: q, tag: 'wall', rest: 0.5 });
    for (const [x, y, q] of PIT.bumpers) b.world.addStatic({ ax: x, ay: y, bx: x, by: y, rad: q, tag: 'bumper', rest: 1.0, kick: PIT.bumpKick });
    for (const [x, y] of PIT.slots) if (!freeAt(x, y, c.r + 4)) throw new Error(`snakepit: Startplatz ${x},${y} nicht frei`);
    // Start ohne Regal und Tor: die Murmeln liegen schon in der Grube (keine Schwerkraft)
    b.start = { x: PIT.cx, y: PIT.cy, dir: 0, slots: PIT.slots.slice(0, c.n).map((p) => p.slice()), gate: { x: PIT.cx, y: PIT.cy, setOpen() {} } };
    snakePit(b);
    HK.hunter(b, { kind: 'snake', box: { x0: 0, y0: 0, x1: 1080, y1: 1920 } });
    // Ideallinie nur als Platzhalter (der Rang kommt aus dem Abstand zum Kopf); Ziellinie außerhalb der Welt
    void d;
    return { path: [[PIT.cx, PIT.cy - PIT.B], [PIT.cx, PIT.cy + PIT.B]], fin: { ax: -5000, ay: -5000, bx: -5000, by: -4900 }, exit: null };
  }

  const snakeShort = { ...HK.HUNT.short, kind: 'snake', own: true, first: 2.2, beat: 1.7, warn: 0.85, gapMin: 0.9, escape: 1 };
  register({
    id: 'snakepit', title: 'SNAKE PIT', format: 'short', hunt: true, arena: true,
    r: PIT.r, T: PIT.T, field: null, cast: 'league24', castN: 12, quota: [1], stages: 1,
    phys: { gravity: 0 },
    rules: { ready: 0, release: 0.5, look: 0.22, endHold: 1.4, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false, hunt: snakeShort },
    hook: 'SNAKE PIT', hud: 'liga', show: { rule: 'off', outT: 3.0, maxTags: 2, win: 'SURVIVES!' }, sound: 'cues', kit: 'marble-kit-v1',
    cam: { zmin: 1, zmax: 1 }, safe: true, fx: true, gags: true, look: 'sand', gold: null,
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 1920 },
    sections: [{ id: 'hunt', title: 'SNAKE PIT', world: 'forest', build, rule: 'SNAKE PIT' }],
    menu: 'Jagd · Snake Pit (Short, in Arbeit)',
  });

  EBS.KnockoutArena = { PIT, CFG, NB, NC, KEYS, wallDist, wallPts, freeAt, forBody, planOf, capOn, whirlOn };
})(typeof window !== 'undefined' ? window : globalThis);
