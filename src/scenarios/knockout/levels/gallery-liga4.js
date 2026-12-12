/* Marble Knockout · Murmel-Liga, Galerie der neuen Teile, Bündel 2 (Bauplan vom 05.12.2026, Welle 2): Charge D.
 *
 * Wie gallery-liga.js: Jedes Teil ist eine Bauanleitung part(b, c, y0) und wird als eigenes Level lg-<teil> angemeldet.
 *   B14 Charge D  neue Siebe: dünnes Eis, Sortierer, Bahnübergang, Zugbrücke, Eisstrahl mit Verwandlung (T6),
 *                 Boden klappt weg, rote Kiste
 * Bewegte Teile hängen nur an der Zeit und am Zustand ihrer Bausteine (stress, brokeAt, openAt, closedAt, Eisblöcke):
 * Seek-Regel, Sichern und Laden bleiben gleich. Neue Bausteine mit Zustand stehen in levelsim.js (STATE_KEYS), der
 * Eisstrahl friert dort ein (freezeLogic). Bildwerte stehen in den Bausteinen, art.js zeichnet sie.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const { PI, cos, sin } = EBS.KnockoutMath;
  const G = EBS.KnockoutLigaParts;
  const { CX, X0, X1, T, feedLeft, smooth, rampY, kinSkin, deco } = G;
  const md = (x, m) => ((x % m) + m) % m;

  /** Bewegtes Teil, das beim Schließen der Fallen (closeTraps) in die Ruhelage fährt und dort bleibt. pose(t, el). */
  function trapKin(b, shapes, pose, skin, extra = {}) {
    const el = { type: 'ligatrap', skin, closedAt: -1, bodies: [], ...extra };
    el.bodies.push(b._body(shapes.map((s) => ({ rad: b.rad, ...s })), (t) => pose(t, el), { look: skin, tag: 'platform' }));
    el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
    el.state = () => [el.closedAt];
    return b._add(el);
  }
  /** Wert von f zur Zeit t; nach closeTraps vom Wert beim Schließen in dur Sekunden weich auf 0. */
  const parked = (el, f, t, dur = 0.3) => (el.closedAt >= 0 && t >= el.closedAt ? f(el.closedAt) * (1 - smooth((t - el.closedAt) / dur)) : f(t));

  const CHARGE_D = {
    ice: { slope: 8, drop: 2.4, n: 3, w: 2.3, at: [0.2, 0.22], stress: 0.6, fall: 0.16, hold: 0.5, back: 0.3 },
    sort: { slope: 12, gap: 3.0, drop: 3.3, bin: 2.6, floor: 2.1, ramH: 1.1, ramY: 1.25, over: 0.8, period: 1.3, ext: 0.2, hold: 0.12, back: 0.4 },
    cross: { slope: 8, cw: 1.8, train: 1.7, ledge: 1.95, lslope: 4, l2: 6, n: 3, ww: 1.1, wh: 0.9, wg: 0.25, v: 420, period: 4.2, hole: [0.9, 2.5],
      short: { feed: 18, slope: 13, l2: 11 } },
    draw: { slope: 11, xm: 4.5, gap: 4.6, ang: 1.4, period: 2.4, rise: 0.15, up: 0.5, low: 0.5, slope2: 0 },   // Nachjustiert: ohne zweite Bahn, Brücke früher und steiler
    ray: { rows: 5, R: 0.42, dy: 2.3, top: 3.4, Ps: 2.6, amp: 0.42, mid: PI, zap: 0.7, zon: 0.25, n: 3, beam: 0.25,
      short: { zap: 0.45, zon: 0.2 } },
    drop: { slope: 5, n: 14, delay: 1.2, v: [250, 700], trig: 2.5, slope2: 10 },
    box: { slope: 8, bw: 1.9, at: [0.62, 0.62], drop: 2.4 },
  };

  // ----------------------------------------------------------------------------------------------- B14 · Charge D

  /** Eisplatte von xa (Scharnier, bergauf) bis xb auf der Bahn R. Jede Murmel darauf belastet sie (stress: Murmeln mal
   *  Sekunden); ist die Last voll, bricht sie: Die Platte klappt nach unten, wer darauf liegt, fällt ins Wasser (THE ICE
   *  BROKE). Kurz danach friert sie wieder zu und hält von vorn. closeTraps: sie klappt zurück und bricht nicht mehr. */
  function icePlate(b, c, R, xa, xb, dir, Z) {
    const d = c.d, r = c.r, hx = xa, hy = R(xa), ex = xb - xa - dir * 2, ey = R(xb) - hy, TT = Z.fall + Z.hold + Z.back;
    const el = { type: 'iceplate', x0: Math.min(xa, xb), x1: Math.max(xa, xb), need: Z.stress, stress: 0, brokeAt: -1, closedAt: -1, bodies: [] };
    const raw = (t) => {
      if (el.brokeAt < 0) return 0;
      const u = t - el.brokeAt;
      return u <= 0 ? 0 : u < Z.fall ? smooth(u / Z.fall) : u < Z.fall + Z.hold ? 1 : u < TT ? 1 - smooth((u - Z.fall - Z.hold) / Z.back) : 0;
    };
    el.open = (t) => (el.closedAt >= 0 && t >= el.closedAt ? raw(el.closedAt) * (1 - smooth((t - el.closedAt) / 0.25)) : raw(t));
    el.bodies.push(b._body([{ ax: 0, ay: 0, bx: ex, by: ey, rad: b.rad }], (t) => ({ x: hx, y: hy, a: dir * 1.3 * el.open(t) }), { look: 'ice', tag: 'trap' }));
    el.update = (st) => {
      const t = st.t;
      if (el.brokeAt >= 0) { if (el.closedAt < 0 && t - el.brokeAt >= TT) { el.brokeAt = -1; el.stress = 0; } return; }
      if (el.closedAt >= 0) return;
      let k = 0;
      for (const m of st.marbles) {
        if (!m.active || !m.collide || m.x < el.x0 || m.x > el.x1) continue;
        const y = R(m.x);
        if (m.y < y && m.y > y - r - b.rad - 10) k++;
      }
      if (!k) return;
      el.stress += k * st.dt;
      if (el.stress >= Z.stress) { el.brokeAt = t; st.emit('plank', (el.x0 + el.x1) / 2, R((el.x0 + el.x1) / 2), 0, -1); }
    };
    el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
    el.state = () => [el.stress, el.brokeAt, el.closedAt];
    el.box = { x0: el.x0 - 2 * d, y0: Math.min(hy, hy + ey) - 2 * d, x1: el.x1 + 2 * d, y1: Math.max(hy, hy + ey) + 3 * d };
    return b._add(el);
  }
  /** THIN ICE (N2 mit A6): zwei Bahnen im Zickzack, in jeder drei Eisplatten über dem Wasser. Sie tragen ein paar
   *  Murmeln, reißen sichtbar und brechen unter der Last. Nach trapsAt Stürzen hält das Eis. */
  function thinIce(b, c, y0) {
    const d = c.d, Z = CHARGE_D.ice, feed = feedLeft(b, d, y0), path = [...feed.path], pools = [];
    // Kommt ein ganzes Feld (24) auf einmal, staut es sich vor dem Eis bis an den Pfosten: gewollt, Warteplatz ohne Stoß
    b._add({ type: 'calm', bodies: [], calm: { x0: X0, y0: y0, x1: CX + 2 * d, y1: feed.yEnd + 0.5 * d } });
    let y = feed.yEnd + 2.4 * d;
    for (let i = 0; i < 2; i++) {
      const dir = i ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - 2.3 * d : X0 + 2.3 * d, R = rampY(xa, y, Z.slope);
      const xs = xa + dir * Z.at[i] * (X1 - X0), xe = xs + dir * Z.n * Z.w * d;
      b.track([[xa, R(xa)], [xs, R(xs)]]); b.track([[xe, R(xe)], [xb, R(xb)]]);
      for (let k = 0; k < Z.n; k++) icePlate(b, c, R, xs + dir * k * Z.w * d, xs + dir * (k + 1) * Z.w * d, dir, Z);
      const p0 = Math.min(xs, xe), p1 = Math.max(xs, xe), yw = Math.max(R(xs), R(xe));
      b.pit(p0 + 4, p1 - 4, yw, yw + 1.5 * d, { kill: true, depth: 0.6 * d, how: 'ice', stripes: false, look: 'icewater' });
      pools.push({ x0: p0, x1: p1, y: yw + 0.3 * d, y1: yw + 1.5 * d });
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d], [dir > 0 ? X1 - 1.2 * d : X0 + 1.2 * d, R(xb) + d]);
      y = R(xb) + Z.drop * d;
    }
    for (const p of pools) deco(b, 'water', { x0: p.x0 - d, y0: p.y - 2 * d, x1: p.x1 + d, y1: p.y1 + d }, { ...p, ice: true });
    const Fy = y - (Z.drop - 2.4) * d;
    b.sign(X1 - 2.6 * d, feed.yEnd + 0.6 * d, 'THIN ICE', { size: 18, h: 8 });
    return { Fy, path: [...path, [X0 + 1.2 * d, Fy - d]] };
  }

  /** Sortier-Station an der Kehre: Die Bahn R endet bei xe (Fahrtrichtung dir), dahinter fällt man an der Wand hinab.
   *  Ein Stößel schießt im Takt aus der Wand quer durch den Fall und stößt, wen er trifft, unter das Bahnende in die
   *  Kiste REJECTED (Grube). Der Stößel ist ein Block bis in die Wand: wer oben auf ihm landet, rutscht beim Einfahren
   *  ab, eingeklemmt wird keiner. closeTraps: er fährt ein und bleibt drin. */
  function station(b, c, R, xe, dir, Z) {
    const d = c.d, yE = R(xe), xw = (dir > 0 ? X1 : X0) + dir * 0.3 * d, yr = yE + Z.ramY * d, hh = Z.ramH * d / 2, sx = -dir;
    const xbB = xe - dir * Z.bin * d, yF = yE + Z.floor * d, L = Math.abs(xw - xe) + Z.over * d, back = L + 0.8 * d;
    b.track([[xbB, yF], [xe, yF]]); b.wall([[xbB, R(xbB)], [xbB, yF]]);
    const b0 = Math.min(xbB, xe), b1 = Math.max(xbB, xe);
    b.pit(b0 + 3, b1 - 3, yE + 0.2 * d, yF, { kill: true, depth: (Z.floor - 1.0) * d, how: 'rejected', stripes: false });
    deco(b, 'rejectbin', { x0: b0 - d, y0: yE - d, x1: b1 + d, y1: yF + d }, { x0: b0, x1: b1, y0: yE + 0.15 * d, y1: yF, side: sx });
    const P = Z.period, ph = b.phase(P), T1 = Z.ext, T2 = T1 + Z.hold, T3 = T2 + Z.back;
    const f = (t) => { const u = md(t + ph, P); return u < T1 ? u / T1 : u < T2 ? 1 : u < T3 ? 1 - smooth((u - T2) / Z.back) : 0; };
    const sh = [{ ax: 0, ay: -hh, bx: 0, by: hh }, { ax: 0, ay: -hh, bx: -sx * back, by: -hh }, { ax: 0, ay: hh, bx: -sx * back, by: hh }];
    return trapKin(b, sh, (t, el) => ({ x: xw + sx * L * parked(el, f, t), y: yr, a: 0 }), 'ram',
      { box: { x0: Math.min(xw, xe) - 2 * d, y0: yr - 2 * d, x1: Math.max(xw, xe) + 2 * d, y1: yr + 2 * d }, sx, hh, back });
  }
  /** SORTER (N7 mit REJECTED): drei Bahnen im Zickzack; an beiden Kehren stößt ein Stößel aus der Wand quer durch den
   *  Fall. Wen er erwischt, der landet in der Kiste REJECTED. Nach trapsAt Stürzen bleiben die Stößel in der Wand. */
  function sorter(b, c, y0) {
    const d = c.d, Z = CHARGE_D.sort, feed = feedLeft(b, d, y0), path = [...feed.path], gap = Z.gap * d;
    let y = feed.yEnd + 2.4 * d;
    for (let i = 0; i < 3; i++) {
      const dir = i % 2 ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - gap : X0 + gap, R = rampY(xa, y, Z.slope);
      b.track([[xa, R(xa)], [xb, R(xb)]]);
      if (i < 2) station(b, c, R, xb, dir, Z);
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d], [dir > 0 ? X1 - 1.5 * d : X0 + 1.5 * d, R(xb) + d]);
      y = R(xb) + (i < 2 ? Z.drop : 2.4) * d;
    }
    const Fy = y;
    b.sign(X0 + 2.6 * d, feed.yEnd + 0.6 * d, 'SORTER', { size: 18, h: 8 });
    return { Fy, path: [...path, [X1 - 1.5 * d, Fy - d]] };
  }

  /** CROSSING (N11): Die obere Bahn endet in der Mitte über einem Schacht. Quer durch den Schacht fährt im Takt ein Zug
   *  aus drei Klötzen von rechts nach links. Wer beim Fallen getroffen wird, wird auf den Sims links geschoben: die
   *  langsame Spur mit Kaugummi (DERAILED), vor ihrem Ende eine Lücke (HIT BY THE TRAIN), bis nach trapsAt Stürzen ein
   *  Deckel sie schließt. Alle anderen fallen über einen Leitbahn-Knick auf die schnelle Bahn. */
  function crossing(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_D.cross, ...CHARGE_D.cross.short } : CHARGE_D.cross, feed = feedLeft(b, d, y0, Z.feed || 12), k1 = tand(Z.slope);
    const top = feed.yEnd + 2.4 * d, R1 = (x) => top + (x - X0) * k1, xc0 = CX - Z.cw / 2 * d, xc1 = CX + Z.cw / 2 * d;
    b.track([[X0, R1(X0)], [xc0, R1(xc0)]]);
    const yT = R1(xc0) + Z.train * d;
    b.wall([[xc1, R1(xc0) - 1.6 * d], [xc1, yT - 0.8 * d]]);                    // Anschlag gegenüber dem Bahnende
    b.track([[xc0 + 0.1 * d, yT + 1.8 * d], [xc1 + 0.6 * d, yT + 2.6 * d]]);    // Knick im Schacht: weiter nach rechts
    // Sims links (langsame Spur, Kaugummi) und die schnelle Bahn darunter von der linken Wand nach rechts
    const yL = yT + Z.ledge * d, LL = (x) => yL + (xc0 - x) * tand(Z.lslope), xle = X0 + 2.3 * d, xl0 = xc0 - 0.1 * d;
    // Lücke im Sims vor seinem Ende: Wen der Zug getroffen hat, der rollt mit Kaugummi hinein (HIT BY THE TRAIN). Nach
    // trapsAt Stürzen fährt ein Deckel hoch, dann bleibt es bei der langsamen Spur.
    const xg0 = xle + Z.hole[0] * d, xg1 = xle + Z.hole[1] * d;
    b.track([[xl0, LL(xl0)], [xg1, LL(xg1)]]); b.track([[xg0, LL(xg0)], [xle, LL(xle)]]);
    b.pit(xg0 + 4, xg1 - 4, LL(xg1) + 0.35 * d, LL(xg0) + 1.7 * d, { kill: true, depth: 0.9 * d, how: 'hit' });
    b.lid({ x0: xg0 - 0.1 * d, y0: LL(xg0 - 0.1 * d), x1: xg1 + 0.1 * d, y1: LL(xg1 + 0.1 * d), drop: 1.1 * d });
    b.area({ kind: 'sticky', x0: xg1, y0: LL(xg1) - 1.3 * d, x1: xc0 - 1.2 * d, y1: LL(xg1) + 0.2 * d, report: { kind: 'bad', label: 'DERAILED' }, every: 5, surf: [[xc0 - 1.2 * d, LL(xc0 - 1.2 * d)], [xg1, LL(xg1)]] });
    const y2 = LL(xle) + 2.4 * d, R2 = (x) => y2 + (x - X0) * tand(Z.l2), xe2 = X1 - 2.3 * d;
    b.track([[X0, R2(X0)], [xe2, R2(xe2)]]);
    // Zug: Kopf fährt von rechts hinter der Wand bis links hinter die Wand, dann wartet er verborgen auf den nächsten Takt
    const v = Z.v, P = Z.period, ww = Z.ww * d, wh = Z.wh * d, pitch = ww + Z.wg * d, xs = X1 + 1.0 * d, xend = X0 - Z.n * pitch - 1.0 * d, dist = xs - xend, ph = b.phase(P);
    const head = (t) => xs - Math.min(md(t + ph, P) * v, dist);
    const box = (w, h) => [{ ax: 0, ay: -h / 2, bx: w, by: -h / 2 }, { ax: w, ay: -h / 2, bx: w, by: h / 2 }, { ax: w, ay: h / 2, bx: 0, by: h / 2 }, { ax: 0, ay: h / 2, bx: 0, by: -h / 2 }];
    deco(b, 'railway', { x0: 0, y0: yT - 3 * d, x1: 1080, y1: yT + 2 * d }, { yT, wh, xc0, xc1, head, ww, pitch, n: Z.n, v });
    for (let i = 0; i < Z.n; i++) {
      kinSkin(b, box(ww, wh).map((s) => ({ ...s, rad: b.rad * 0.8 })), (t) => ({ x: head(t) + i * pitch, y: yT, a: 0 }), 'wagon',
        { box: { x0: 0, y0: yT - 2 * d, x1: 1080, y1: yT + 2 * d }, i, ww, wh });
    }
    deco(b, 'tunnels', { x0: 0, y0: yT - 2 * d, x1: 1080, y1: yT + 2 * d }, { yT, wh });
    const Fy = R2(xe2) + 2.4 * d;
    b.sign(X1 - 2.6 * d, feed.yEnd + 0.6 * d, 'CROSSING', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xc0, R1(xc0) - 0.7 * d], [CX, yT], [CX + 0.6 * d, yT + 2.2 * d],
      [xc1 + 1.4 * d, R2(xc1 + 1.4 * d) - 0.7 * d], [xe2, R2(xe2) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] };
  }

  /** DRAWBRIDGE (N27 mit A7): Mitten auf der Bahn liegt der Burggraben, darüber eine Zugbrücke aus zwei Klappen. Im
   *  Takt schnellen beide hoch: Wer darauf liegt, wird in den Graben geworfen (INTO THE MOAT), wer ankommt, wartet vor
   *  der hochgeklappten Brücke. Nach trapsAt Stürzen bleibt sie unten. */
  function drawbridge(b, c, y0) {
    const d = c.d, Z = CHARGE_D.draw, feed = feedLeft(b, d, y0), k = tand(Z.slope);
    const top = feed.yEnd + 2.4 * d, R1 = (x) => top + (x - X0) * k, xm0 = X0 + Z.xm * d, xm1 = xm0 + Z.gap * d, xe = X1 - 2.3 * d;
    b.track([[X0, R1(X0)], [xm0, R1(xm0)]]); b.track([[xm1, R1(xm1)], [xe, R1(xe)]]);
    const half = (xm1 - xm0) / 2 - 2, P = Z.period, ph = b.phase(P), T1 = Z.rise, T2 = T1 + Z.up, T3 = T2 + Z.low;
    const f = (t) => { const u = md(t + ph, P); return u < T1 ? smooth(u / T1) : u < T2 ? 1 : u < T3 ? 1 - smooth((u - T2) / Z.low) : 0; };
    const tw = 2.6 * d;                                                   // Höhe der Türme an den Ufern (für die Ketten)
    trapKin(b, [{ ax: 0, ay: 0, bx: half, by: half * k }], (t, el) => ({ x: xm0, y: R1(xm0), a: -Z.ang * parked(el, f, t, 0.5) }), 'leaf',
      { box: { x0: xm0 - 2 * d, y0: R1(xm0) - 4 * d, x1: xm1 + 2 * d, y1: R1(xm1) + 2 * d }, tx: xm0 - 0.42 * d, ty: R1(xm0) - tw });
    trapKin(b, [{ ax: 0, ay: 0, bx: -half, by: -half * k }], (t, el) => ({ x: xm1, y: R1(xm1), a: Z.ang * parked(el, f, t, 0.5) }), 'leaf',
      { box: { x0: xm0 - 2 * d, y0: R1(xm0) - 4 * d, x1: xm1 + 2 * d, y1: R1(xm1) + 2 * d }, tx: xm1 + 0.42 * d, ty: R1(xm1) - tw });
    const ym = R1(xm1) + 0.6 * d;
    b.pit(xm0 + 4, xm1 - 4, ym, ym + 1.8 * d, { kill: true, depth: 0.8 * d, how: 'moat', stripes: false, look: 'water' });
    deco(b, 'water', { x0: xm0 - d, y0: ym - 3 * d, x1: xm1 + d, y1: ym + 3 * d }, { x0: xm0, x1: xm1, y: ym + 0.4 * d, y1: ym + 1.8 * d, towers: [[xm0, R1(xm0), tw], [xm1, R1(xm1), tw]] });
    // Wer vor der hochgeklappten Brücke wartet, wartet gewollt: Warteplatz ohne Stoß
    b._add({ type: 'calm', bodies: [], calm: { x0: xm0 - 3.5 * d, y0: R1(xm0) - 2.5 * d, x1: xm0 + 1.2 * d, y1: R1(xm0) + 0.4 * d } });
    b.sign(X1 - 2.6 * d, top - 1.6 * d, 'DRAWBRIDGE', { size: 18, h: 8 });
    if (!Z.slope2) { const Fy = R1(xe) + 2.4 * d; return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] }; }
    const y2 = R1(xe) + 2.4 * d, R2 = (x) => y2 + (X1 - x) * tand(Z.slope2), x2 = X0 + 2.3 * d;
    b.track([[X1, R2(X1)], [x2, R2(x2)]]);
    const Fy = R2(x2) + 2.4 * d;
    return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, R2(X1) - d], [x2 + d, R2(x2 + d) - 0.7 * d], [X0 + 1.2 * d, Fy - d]] };
  }

  /** FREEZE RAY (N32 mit A20 und T6): Das Feld fällt durch eine Eishöhle mit runden Pollern. An der rechten Wand schwenkt
   *  ein Eisstrahler wie ein Suchscheinwerfer; im Takt blitzt er, und die erste Murmel in seinem Strahl wird zum Eisblock
   *  (FROZEN SOLID). Der Block bleibt als Hindernis in der Luft hängen, bis die Schleuse freigibt, dann schmilzt er.
   *  Eingefroren wird nur, wer weit genug von Wand, Pollern und anderen Blöcken ist: So entsteht keine Mulde, in der eine
   *  Murmel liegen bleibt. Das Einfrieren steht in levelsim.js (freezeLogic). Kurzfassung (o.short, ICE TOWER): Der
   *  Strahl blitzt öfter (CHARGE_D.ray.short), damit das erste Einfrieren früh kommt. */
  function freezeRay(b, c, y0, o) {
    const d = c.d, r = c.r, Z = o && o.short ? { ...CHARGE_D.ray, ...CHARGE_D.ray.short } : CHARGE_D.ray;
    // Verteiler: Dach in der Mitte, darunter zwei Dächer nach außen
    const ye = y0 + 0.9 * d;
    const segs = [];                                                     // feste Stücke in der Höhle (für z.ok)
    const seg = (pts) => { b.track(pts); for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]); };
    seg([[CX - 2.0 * d, ye + 0.75 * d], [CX, ye], [CX + 2.0 * d, ye + 0.75 * d]]);
    for (const s of [-1, 1]) seg([[CX + s * 3.6 * d, ye + 2.0 * d], [CX + s * 6.0 * d, ye + 2.9 * d]]);
    const ytop = y0 + Z.top * d + 1.4 * d, pegs = [];
    for (let j = 0; j < Z.rows; j++) {
      const xs = j % 2 ? [4.6, 9.1, 13.6] : [2.4, 6.85, 11.3, 15.75];
      for (const q of xs) { const x = X0 + q * d, y = ytop + j * Z.dy * d; b.peg(x, y, Z.R * d); pegs.push([x, y, Z.R * d]); }
      // Abweiser an den Wänden: niemand rutscht an der Wand hinab
      if (j % 2) for (const s of [-1, 1]) { const xw = s < 0 ? X0 : X1; seg([[xw, ytop + j * Z.dy * d - 0.5 * d], [xw - s * 1.1 * d, ytop + j * Z.dy * d + 0.3 * d]]); }
    }
    const ybot = ytop + (Z.rows - 1) * Z.dy * d;
    const zone = { x0: X0 + 3.1 * r, y0: ytop - 1.0 * d, x1: X1 - 3.1 * r, y1: ybot - 0.4 * d };
    const ex = X1 - 0.6 * d, ey = (zone.y0 + zone.y1) / 2, len = Math.hypot(ex - X0, zone.y1 - zone.y0);
    const el = { type: 'freezer', ex, ey, len, n: Z.n, count: 0, lastK: -1, meltAt: -1, closedAt: -1, beamR: Z.beam * d, zone, pegs, bodies: [],
      box: { x0: 0, y0: ey - 2 * d, x1: 1080, y1: ybot + 2 * d } };
    for (let i = 0; i < Z.n; i++) {
      el['fx' + i] = -9 * d; el['fy' + i] = -9 * d; el['rid' + i] = -1; el['ft' + i] = -1;
      el.bodies.push(b._body([{ ax: 0, ay: 0, bx: 0, by: 0, rad: r }], (t) => ({ x: el['fx' + i], y: el['fy' + i], a: 0 }), { look: 'iceblock', tag: 'platform', enabled: false }));
    }
    const phS = b.phase(Z.Ps), phZ = b.phase(Z.zap);
    el.theta = (t) => Z.mid + Z.amp * sin(2 * PI * (t + phS) / Z.Ps);
    el.zapK = (t) => Math.floor((t + phZ) / Z.zap);
    el.zapping = (t) => md(t + phZ, Z.zap) < Z.zon;
    el.zapAge = (t) => md(t + phZ, Z.zap);
    el.ray = (t) => { const a = el.theta(t); return [ex, ey, cos(a), sin(a), len]; };
    /** Darf hier ein Block entstehen? Im Feld der Höhle und so, dass mit keinem Nachbarn eine Mulde entsteht: Neben
     *  einem Poller oder Block (fast gleiche Höhe) bleibt mehr als eine Murmelbreite frei, zu Dächern, Abweisern und
     *  Wänden ebenso. Liegen Poller und Block übereinander, rollt man ab. */
    el.ok = (x, y) => {
      if (x < zone.x0 || x > zone.x1 || y < zone.y0 || y > zone.y1) return false;
      const side = (px, py, pr) => Math.abs(x - px) < r + pr + 2.15 * r && Math.abs(y - py) < 2.2 * r;
      for (const [px, py, pr] of pegs) if (side(px, py, pr)) return false;
      for (let i = 0; i < el.count; i++) if (side(el['fx' + i], el['fy' + i], r)) return false;
      const lim = r + b.rad + 2.15 * r;
      for (const [ax, ay, bx, by] of segs) {
        const ex = bx - ax, ey = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))), qx = ax + u * ex - x, qy = ay + u * ey - y;
        if (qx * qx + qy * qy < lim * lim) return false;
      }
      return true;
    };
    el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
    el.state = () => { const s = [el.count, el.lastK, el.meltAt, el.closedAt]; for (let i = 0; i < Z.n; i++) s.push(el['fx' + i], el['fy' + i], el['rid' + i], el['ft' + i]); return s; };
    b._add(el);
    const Fy = ybot + 2.2 * d;
    b.sign(X0 + 2.6 * d, ye - 0.6 * d, 'FREEZE RAY', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], [CX, ye - d], [CX - 4.6 * d, ye + 2.0 * d], [CX - 3 * d, ytop + 2 * d], [CX - 1.5 * d, ybot], [CX - 2 * d, Fy - d]] };
  }

  /** SUDDEN DROP (A25): eine lange Brücke über dem Abgrund. Ist die Erste kurz vor dem Ende, bricht der Boden hinter dem
   *  Feld weg, die Bruchkante wird schneller (TOO FAR BEHIND). Baustein bridge aus Welle 1 mit Auslöser. Schon nach dem
   *  ersten Sturz kehren die Planken zurück (trapsAt 1): Wer dann schon fällt, fällt noch, im Mittel zwei; mit trapsAt 2
   *  waren es fast drei, und die Schleuse hatte kaum noch etwas zu entscheiden. */
  function suddenDrop(b, c, y0) {
    const d = c.d, Z = CHARGE_D.drop, feed = feedLeft(b, d, y0), k = tand(Z.slope);
    const top = feed.yEnd + 2.4 * d, R1 = (x) => top + (x - X0) * k, xb0 = X0 + 1.4 * d, xb1 = X1 - 2.3 * d;
    b.track([[X0, R1(X0)], [xb0, R1(xb0)]]);
    b.bridge({ x0: xb0, y0: R1(xb0), x1: xb1, y1: R1(xb1), n: Z.n, trigger: xb1 - Z.trig * d, count: 1, delay: Z.delay, speed: Z.v, sink: 2 * d });
    // Abgrund in Stücken unter der geneigten Brücke (wie THE COLLAPSE); die Stücke überlappen. Er endet vor dem Ende der
    // Brücke: Wer dort langsam abrollt und senkrecht zur Bahn darunter fällt, zählte sonst als Sturz.
    const seg = 4, xg = xb1 - 0.7 * d, w = (xg - xb0) / seg, yb = R1(xb1) + 2.0 * d;
    for (let i = 0; i < seg; i++) {
      const xa = xb0 + i * w - (i ? 40 : 0), xz = xb0 + (i + 1) * w + (i < seg - 1 ? 40 : 0);
      b.pit(xa, xz, R1(xa) + 14, yb, { kill: true, depth: 1.0 * d, stripes: false, how: 'behind' });
    }
    const y2 = R1(xb1) + 2.4 * d, R2 = (x) => y2 + (X1 - x) * tand(Z.slope2), x2 = X0 + 2.3 * d;
    b.track([[X1, R2(X1)], [x2, R2(x2)]]);
    const Fy = R2(x2) + 2.4 * d;
    b.sign(X1 - 2.6 * d, top - 1.6 * d, 'SUDDEN DROP', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xb1, R1(xb1) - 0.7 * d], [X1 - 1.2 * d, R2(X1) - d], [x2 + d, R2(x2 + d) - 0.7 * d], [X0 + 1.2 * d, Fy - d]] };
  }

  /** Rote Kiste an der Kontrolllinie xl auf der Bahn R (Fahrtrichtung dir): Der Deckel liegt in der Bahn bis zur Linie.
   *  Ist nur noch eine nicht über die Linie und liegt sie auf dem Deckel, klappt er auf (LAST PLACE). Einmal je Rennen;
   *  closeTraps vorher: Er bleibt zu. */
  function redBox(b, c, R, xl, dir, Z) {
    const d = c.d, r = c.r, bw = Z.bw * d, xa = xl - dir * bw, yl = R(xl);
    const el = { type: 'redbox', x0: Math.min(xa, xl), x1: Math.max(xa, xl), xl, dir, passed: 0, npassed: 0, openAt: -1, closedAt: -1, bodies: [] };
    el.open = (t) => { if (el.openAt < 0) return 0; const u = t - el.openAt; return u < 0.14 ? smooth(u / 0.14) : u < 1.1 ? 1 : u < 1.5 ? 1 - smooth((u - 1.1) / 0.4) : 0; };
    el.bodies.push(b._body([{ ax: 0, ay: 0, bx: xa - xl + dir * 2, by: R(xa) - yl, rad: b.rad }], (t) => ({ x: xl, y: yl, a: -dir * 1.35 * el.open(t) }), { look: 'redlid', tag: 'trap' }));
    el.update = (st) => {
      if (el.openAt >= 0 || el.closedAt >= 0) return;
      let left = 0, onLid = 0;
      st.marbles.forEach((m, k) => {
        if (!m.active || !m.collide || (el.passed & (1 << k))) return;
        const over = dir > 0 ? m.px <= xl && m.x > xl : m.px >= xl && m.x < xl;
        if (over && Math.abs(m.y - yl) < 2.5 * d) { el.passed |= 1 << k; el.npassed++; return; }
        left++;
        if (m.x > el.x0 && m.x < el.x1 && m.y < R(m.x) && m.y > R(m.x) - r - 0.6 * d) onLid++;
      });
      if (el.npassed > 0 && left === 1 && onLid === 1) { el.openAt = st.t; st.emit('gate', xl, yl, 1, -1); }
    };
    el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
    el.state = () => [el.passed, el.npassed, el.openAt, el.closedAt];
    const yb = Math.max(R(xa), yl);
    el.crate = { x0: el.x0 + 2, x1: el.x1 - 2, y0: yb + 0.25 * d, y1: yb + 1.75 * d, yl };
    el.box = { x0: el.x0 - 2 * d, y0: yl - 3 * d, x1: el.x1 + 2 * d, y1: yb + 3 * d };
    b.pit(el.x0 + 4, el.x1 - 4, yb + 0.3 * d, yb + 1.9 * d, { kill: true, depth: 0.6 * d, how: 'last', stripes: false });
    return b._add(el);
  }
  /** RED BOX (A2 LAST PLACE): zwei Bahnen im Zickzack, auf jeder eine Kontrolllinie mit roter Kiste davor. Wer als
   *  Letzte über den Deckel muss, fällt hinein. */
  function redBoxes(b, c, y0) {
    const d = c.d, Z = CHARGE_D.box, feed = feedLeft(b, d, y0), path = [...feed.path];
    let y = feed.yEnd + 2.4 * d;
    for (let i = 0; i < 2; i++) {
      const dir = i ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - 2.3 * d : X0 + 2.3 * d, R = rampY(xa, y, Z.slope);
      const xl = xa + dir * Z.at[i] * (X1 - X0), xz = xl - dir * Z.bw * d;
      b.track([[xa, R(xa)], [xz, R(xz)]]); b.track([[xl, R(xl)], [xb, R(xb)]]);
      redBox(b, c, R, xl, dir, Z);
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d], [dir > 0 ? X1 - 1.2 * d : X0 + 1.2 * d, R(xb) + d]);
      y = R(xb) + Z.drop * d;
    }
    const Fy = y - (Z.drop - 2.4) * d;
    b.sign(X1 - 2.6 * d, feed.yEnd + 0.6 * d, 'RED BOX', { size: 18, h: 8 });
    return { Fy, path: [...path, [X0 + 1.2 * d, Fy - d]] };
  }

  const NEW = [
    { id: 'thinice', title: 'THIN ICE', batch: 'B14', world: 'ice', field: 14, keep: 10, hazard: true, trapsAt: 2, build: thinIce, tags: T([], [], ['ice', 'late']) },
    { id: 'sorter', title: 'SORTER', batch: 'B14', world: 'slate', field: 14, keep: 10, hazard: true, trapsAt: 2, build: sorter, tags: T([], [], ['rejected', 'late']) },
    { id: 'crossing', title: 'CROSSING', batch: 'B14', world: 'petrol', field: 14, keep: 10, hazard: true, trapsAt: 2, build: crossing, tags: T([], ['derailed'], ['hit', 'late']) },
    { id: 'drawbridge', title: 'DRAWBRIDGE', batch: 'B14', world: 'forest', field: 14, keep: 10, hazard: true, trapsAt: 2, build: drawbridge, tags: T([], [], ['moat', 'late']) },
    { id: 'freezeray', title: 'FREEZE RAY', batch: 'B14', world: 'night', field: 14, keep: 10, hazard: true, trapsAt: 2, build: freezeRay, tags: T([], [], ['frozen', 'late']) },
    { id: 'suddendrop', title: 'SUDDEN DROP', batch: 'B14', world: 'dusk', field: 14, keep: 10, hazard: true, trapsAt: 1, build: suddenDrop, tags: T([], [], ['behind', 'late']) },
    { id: 'redbox', title: 'RED BOX', batch: 'B14', world: 'plum', field: 14, keep: 10, hazard: true, trapsAt: 2, build: redBoxes, tags: T([], [], ['last', 'late']) },
  ];
  for (const P of NEW) { G.PARTS.push(P); G.registerPart(P); }
  G.probe('lg-probe-d', 'SIEVE TOWER', ['thinice', 'crossing', 'redbox', 'freezeray'], 'Galerie B14 · Probe-Turm Charge D (in Arbeit)', 'snowdayHoch', 10400);   // Winterwunderland passt zu Eis und Gefrierstrahl

  Object.assign(G, { CHARGE_D, trapKin, parked });
})(typeof window !== 'undefined' ? window : globalThis);
