/* Marble Knockout · Murmel-Liga, Galerie der neuen Teile, Bündel 2 (Bauplan vom 05.12.2026, Welle 2): Charge C.
 *
 * Wie gallery-liga.js: Jedes Teil ist eine Bauanleitung part(b, c, y0) und wird als eigenes Level lg-<teil> angemeldet.
 *   B13 Charge C  Ereignis-Teile: etwas passiert zu einer Zeit oder auf einen Auslöser hin (Kippeimer, Druckplatte,
 *                 Toaster, Katapult, Sanduhr, Roulette, Reise nach Jerusalem, REVERSE!, GOLD RUSH!)
 * Bewegte Teile hängen nur an der Zeit und am Zustand ihrer Auslöser (firedAt) oder Eimer (tipAt): Seek-Regel,
 * Sichern und Laden bleiben gleich. Bildwerte stehen in den Bausteinen (type 'ligakin', 'ligadeco'), art.js zeichnet sie.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const { PI, cos, sin } = EBS.KnockoutMath;
  const G = EBS.KnockoutLigaParts;
  const { CX, X0, X1, T, feedLeft, smooth, slotLid, rampY, zigzag } = G;
  const md = (x, m) => ((x % m) + m) % m;

  /** Bewegter Körper mit eigenem Bild (art.js: ligaKin nach skin). */
  function kinSkin(b, shapes, pose, skin, extra = {}) {
    const body = b._body(shapes.map((s) => ({ rad: b.rad, ...s })), pose, { look: skin, tag: 'platform' });
    return b._add({ type: 'ligakin', skin, bodies: [body], ...extra });
  }
  /** Nur Bild, ohne Körper und ohne Zustand (art.js: ligaDeco nach skin). box: Bereich fürs Weglassen außerhalb. */
  function deco(b, skin, box, extra = {}) { return b._add({ type: 'ligadeco', skin, box, bodies: [], ...extra }); }
  /** Klappe in einer Bahn: füllt die Lücke von xa bis xb auf der Bahn R, Scharnier am unteren Ende xb; open(t) 0 bis 1
   *  klappt sie nach oben auf, dann steht sie als Wand hinter der Lücke und alle fallen hinein. */
  function flap(b, R, xa, xb, open, skin) {
    const hx = xb, hy = R(xb), ex = xa - xb, ey = R(xa) - hy, d = b.d;
    return kinSkin(b, [{ ax: 0, ay: 0, bx: ex, by: ey }], (t) => ({ x: hx, y: hy, a: 1.35 * open(t) }), skin,
      { box: { x0: xa - 2 * d, y0: hy - 3 * d, x1: xb + 2 * d, y1: hy + 2 * d }, open });
  }
  /** Offen zwischen f und f + dur (f < 0: zu), mit weichen Rändern. */
  const openWin = (f, dur, t) => { if (f < 0) return 0; const u = t - f; return u < 0 || u > dur ? 0 : Math.min(1, smooth(u / 0.15), smooth((dur - u) / 0.25)); };

  const CHARGE_C = {
    bucket: { w: 3.8, h: 1.4, hb: 1.35, hp: 0.85, gap: 0.12, slope: 9, feed: 14, n: 6, wait: 1.3, tip: 0.35, hold: 0.35, back: 0.45, ang: 2.0, over: 0.35, under: 3.1, lip: 0.35 },
    plate: { slope: 10, slope2: 14, slope3: 14, plate: [1.4, 3.6], gap: 6.0, gw: 1.7, open: 1.6, again: 3.4 },
    toast: { slope: 20, drop: 2.2, w: 1.3, dep: 1.0, tilt: 30, stroke: 1.35, period: 0.8, fast: 0.09, hold: 0.08, back: 0.35, at: [[0.35, 0.7], [0.4, 0.75]],   // Nachjustiert: steiler und schneller, Etappe um 10 s
      short: { slope: 25, period: 0.7 } },   // Kurzformat (CUPCAKE TOWER): steilere Bahnen, schnellerer Takt
    cat: { slope: 12, xp: 7.0, L: 3.0, cw: 2.3, swing: 0.9, period: 2.2, fast: 0.17, hold: 0.3, back: 0.7, m0: 1.0, m1: 5.2, under: 0.8, bslope: 12 },
    glass: { top: 6.6, wR: 1.25, wB: 2.0, H: 3.0, s: 1.4, n: 0.35, period: 3.2, flip: 0.9 },
    roul: { R: 2.3, hub: 0.45, paddles: 6, rps: 0.55, bw: 1.6, bh: 2.4, below: 3.6, pegs: 2, kinds: ['black', 'red', 'black', 'green', 'black', 'red', 'black'],
      short: { top: 1.0, rps: 0.85, pegs: 1 } },   // Kurzformat (CUPCAKE TOWER): kürzerer Einlauf, schnelleres Rad, eine Reihe Nägel
    cups: { n: 12, nd: 0.4, amp: 0.12, pm: 2.2, xs: 0.5, at: [4.6, 5.3, 6.0], still: 0.6, kt: 0.42, hold: 1.4, et: 1.2 },
    rev: { slope: 7, R: 2.0, hub: 0.5, clear: 0.25, n: 5, rps: 1.2, at: [2.4, 3.0, 3.6], dur: 1.2, slope2: 0 },   // Nachjustiert: ohne zweite Bahn (slope2 0), schnellere Räder
    gold: { slope: 10, slope2: 14, slope3: 14, gap: 4.6, gw: 1.7, at: [3.2, 4.0, 4.8], open: 1.8 },
  };

  // ----------------------------------------------------------------------------------------------- B13 · Charge C

  /** BUCKET LINE (N8): zwei Kippeimer im Zickzack. Ein Eimer kippt, sobald n darin liegen oder seit der ersten wait
   *  Sekunden vergangen sind, und schüttet alle zusammen auf die nächste Bahn. Solange er kippt, hält ein Riegel am Ende
   *  des Zulaufs die Nächsten auf. */
  function bucketLine(b, c, y0) {
    const d = c.d, Z = CHARGE_C.bucket, w = Z.w * d, h = Z.h * d, k = tand(Z.slope), gap = Z.gap * d;
    const opt = { w, h, n: Z.n, wait: Z.wait, tip: Z.tip, hold: Z.hold, back: Z.back, ang: Z.ang, hb: Z.hb, hp: Z.hp };
    // Eimer in der Bodenmitte gelagert: der Zulauf endet über der Eimerhälfte zur Kippseite, oberhalb des Schwenkkreises
    // (Halbmesser rs); die Bahn darunter liegt so tief, dass der gekippte Eimer über rollende Murmeln hinweggeht.
    const rs = Math.hypot(w / 2, Z.hb * h), up = rs + Z.over * d, down = Z.under * d, xA = X0 + gap + w / 2, xB = X1 - gap - w / 2;
    // Zulauf von rechts der Mitte nach links bis über die rechte Hälfte von Eimer A (kippt nach rechts)
    const fa = CX + 2 * d, fe = xA + Z.lip * d, FA = (x) => y0 + 40 + (fa - x) * tand(Z.feed);
    b.track([[fa, FA(fa)], [fe, FA(fe)]]); b.wall([[fa, FA(fa) - 1.2 * d], [fa, FA(fa)]]);
    const feed = { path: [[CX, y0 + 10], [fe + d, FA(fe + d) - 0.7 * d]] };
    const yA = FA(fe) + up;
    b.bucket({ x: xA, y: yA, side: 1, ...opt, stop: [fe - 0.15 * d, FA(fe - 0.15 * d)] });
    const R1 = (x) => yA + down + (x - xA) * k, xe1 = xB - Z.lip * d;
    b.track([[X0, R1(X0)], [xe1, R1(xe1)]]);
    // Eimer B rechts, kippt nach links
    const yB = R1(xe1) + up;
    b.bucket({ x: xB, y: yB, side: -1, ...opt, stop: [xe1 + 0.15 * d, R1(xe1 + 0.15 * d)] });
    const R2 = (x) => yB + down + (xB - x) * k, xe2 = X0 + 2.3 * d;
    b.track([[X1, R2(X1)], [xe2, R2(xe2)]]);
    const Fy = R2(xe2) + 2.4 * d;
    // Stau vor dem Riegel ist gewollt: Zulauf und Bahn 1 sind Warteplätze ohne Stoß
    b._add({ type: 'calm', bodies: [], calm: { x0: fe - d, y0: FA(fa) - 1.6 * d, x1: fa, y1: FA(fe) + 0.4 * d } });
    b._add({ type: 'calm', bodies: [], calm: { x0: X0, y0: R1(X0) - 1.6 * d, x1: xe1 + d, y1: R1(xe1) + 0.4 * d } });
    b.sign(X1 - 2.6 * d, R1(X1 - 4 * d) - 2.4 * d, 'BUCKET LINE', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [xA, yA - 0.6 * d], [xB - 2 * d, R1(xB - 2 * d) - 0.7 * d], [xB, yB - 0.6 * d], [X1 - d, R2(X1 - d) - 0.7 * d],
      [xe2, R2(xe2) - 0.7 * d], [X0 + 1.2 * d, Fy - d]] };
  }

  /** Bahn mit Klappe zur Abkürzung (PRESSURE PLATE, GOLD RUSH!): Bahn 1 von der linken Wand nach rechts mit einer Lücke,
   *  die eine Klappe schließt. Offen fällt man durch, rollt über eine Leitbahn in die Rinne an der linken Wand und
   *  direkt in den Trichter. Zu geht es nach rechts, zurück nach links und wieder nach rechts. */
  function flapRun(b, c, y0, Z, open, skin, label, spot = {}) {
    const d = c.d, feed = feedLeft(b, d, y0), xw = X0 + 1.6 * d;
    const top = feed.yEnd + 2.4 * d, R1 = rampY(X0, top, Z.slope), xg0 = X0 + Z.gap * d, xg1 = xg0 + Z.gw * d, xe = X1 - 2.3 * d;
    b.track([[X0, R1(X0)], [xg0, R1(xg0)]]); b.track([[xg1, R1(xg1)], [xe, R1(xe)]]);
    const fl = flap(b, R1, xg0, xg1, open, skin);
    // Leitbahn unter der Lücke nach links in die Rinne
    const gx = xg1 + 0.3 * d, gy = R1(xg1) + 1.3 * d, G1 = (x) => gy + (gx - x) * tand(15);
    b.track([[gx, G1(gx)], [xw, G1(xw)]]);
    // Umweg
    const y2 = R1(xe) + 2.4 * d, R2 = (x) => y2 + (X1 - x) * tand(Z.slope2), x2 = xw + 2.3 * d;
    b.track([[X1, R2(X1)], [x2, R2(x2)]]);
    const y3 = R2(x2) + 2.4 * d, R3 = (x) => y3 + (x - xw) * tand(Z.slope3), x3 = X1 - 2.3 * d;
    b.track([[xw, R3(xw)], [x3, R3(x3)]]);
    b.wall([[xw, G1(xw) + 0.3 * d], [xw, R3(xw)]]);
    const Fy = R3(x3) + 2.4 * d;
    b.luckSpot({ x0: X0, y0: G1(xw) + 0.6 * d, x1: xw, y1: R3(xw), label, cool: 6, ...spot });
    const path = [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, R2(X1) - d], [x2 + d, R2(x2 + d) - 0.7 * d],
      [xw + 1.2 * d, R3(xw) - d], [x3, R3(x3) - 0.7 * d], [X1 - 1.2 * d, Fy - d]];
    return { Fy, path, R1, fl };
  }
  /** PRESSURE PLATE (N13): Wer auf die gelbe Platte rollt, öffnet für einen Moment die Klappe weiter vorn (OPEN SESAME):
   *  Die gerade darüber rollen, nehmen die Abkürzung. Nach drei Sekunden lässt sich die Platte wieder drücken. */
  function pressurePlate(b, c, y0) {
    const d = c.d, Z = CHARGE_C.plate, box = { trg: null };
    const out = flapRun(b, c, y0, Z, (t) => (box.trg ? openWin(box.trg.firedAt, Z.open, t) : 0), 'plateflap', 'OPEN SESAME');
    const [p0, p1] = Z.plate.map((q) => X0 + q * d);
    box.trg = b.trigger({ x0: p0, y0: out.R1(p0) - 1.3 * d, x1: p1, y1: out.R1(p1) + 0.2 * d, on: 'enter', again: Z.again, skin: 'plate', title: 'PRESSURE PLATE',
      effect: { id: 'plate', text: 'OPEN SESAME!' } });
    box.trg.R = out.R1;
    b.sign(X1 - 2.6 * d, out.R1(X1 - 3 * d) - 1.6 * d, 'PRESSURE PLATE', { size: 18, h: 8 });
    return { Fy: out.Fy, path: out.path };
  }
  /** GOLD RUSH! (S3): Zu einer festen, aber vorher unbekannten Zeit öffnet sich die goldene Klappe für drei Sekunden.
   *  Wer dann darüber rollt, fällt in die goldene Rinne. Gemeldet wird nur die erste (GOLD RUSH), alle funkeln. */
  function goldRush(b, c, y0) {
    const d = c.d, Z = CHARGE_C.gold, box = { trg: null };
    const out = flapRun(b, c, y0, Z, (t) => (box.trg ? openWin(box.trg.firedAt, Z.open, t) : 0), 'goldflap', 'GOLD RUSH', { max: 1, glitter: true });
    const at = Z.at[Math.floor(b.rng.next() * Z.at.length)];
    const xs = X0 + (Z.gap + Z.gw / 2) * d;
    box.trg = b.trigger({ x0: xs - d, y0: out.R1(xs) - 3.4 * d, x1: xs + d, y1: out.R1(xs) - 1.4 * d, on: 'time', at, skin: 'sign', title: 'GOLD RUSH!',
      effect: { id: 'gold', text: 'GOLD RUSH!' } });
    b.sign(X1 - 2.6 * d, out.R1(X1 - 3 * d) - 1.6 * d, 'GOLD RUSH', { size: 18, h: 8 });
    return { Fy: out.Fy, path: out.path };
  }

  /** TOASTER (N33): zwei Bahnen im Zickzack, in jeder zwei Schlitze. Wer hineinfällt, wartet, bis der Toast hochspringt
   *  (je Schlitz im eigenen Takt) und fliegt ein Stück die Bahn hinab. */
  function toaster(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_C.toast, ...CHARGE_C.toast.short } : CHARGE_C.toast, w = Z.w * d, dep = Z.dep * d, st = Z.stroke * d, P = Z.period;
    const shot = (u) => (u < Z.fast ? u / Z.fast : u < Z.fast + Z.hold ? 1 : u < Z.fast + Z.hold + Z.back ? 1 - smooth((u - Z.fast - Z.hold) / Z.back) : 0);
    const slots = [];
    let k = 0;
    let y = y0 + 60;
    const path = [];
    for (let i = 0; i < 2; i++) {
      const dir = i % 2 ? -1 : 1, xa = dir > 0 ? X0 : X1, xb = dir > 0 ? X1 - 2.3 * d : X0 + 2.3 * d, R = rampY(xa, y, Z.slope);
      const cuts = Z.at[i].map((q) => { const xm = xa + (xb - xa) * q; return [xm - w / 2, xm + w / 2]; }).sort((p, q) => p[0] - q[0]);
      let x = Math.min(xa, xb);
      for (const [ca, cb] of cuts) {
        b.track([[x, R(x)], [ca, R(ca)]]);
        b.wall([[ca, R(ca)], [ca, R(ca) + dep + 0.5 * d]]); b.wall([[cb, R(cb)], [cb, R(cb) + dep + 0.5 * d]]);
        // Toast-Platte parallel zur Bahn, ruht dep tief, springt um st hoch
        // schräg zur Talseite geneigt, damit der Toast nach vorn wirft und nicht in denselben Schlitz zurück
        const hw = w / 2 - 0.16 * d, mx = (ca + cb) / 2, my = R(mx) + dep, sl = Math.sign(R(cb) - R(ca)) * tand(Z.tilt), ph = (k * 0.29 + 0.13) * P;
        const lift = (t) => st * shot(md(t + ph, P));
        const body = b._body([{ ax: -hw, ay: -hw * sl, bx: hw, by: hw * sl, rad: b.rad }], (t) => ({ x: mx, y: my - lift(t), a: 0 }), { look: 'toast', tag: 'platform' });
        slots.push({ x: mx, y: R(mx), body, sl, lift, ph, P });
        // wer im Schlitz auf den Toast wartet, wartet gewollt: Warteplatz ohne Stoß
        b._add({ type: 'ligakin', skin: 'toast', bodies: [body], calm: { x0: ca, y0: R(mx) - 1.2 * d, x1: cb, y1: R(mx) + dep + 0.6 * d } });
        x = cb; k++;
      }
      b.track([[x, R(x)], [Math.max(xa, xb), R(Math.max(xa, xb))]]);
      path.push([xa + dir * d, R(xa + dir * d) - 0.7 * d], [xb, R(xb) - 0.7 * d], [dir > 0 ? X1 - 1.2 * d : X0 + 1.2 * d, R(xb) + d]);
      y = R(xb) + Z.drop * d;
    }
    const xs = slots.map((s) => s.x), ys = slots.map((s) => s.y);
    deco(b, 'toaster', { x0: X0, y0: Math.min(...ys) - 4 * d, x1: X1, y1: Math.max(...ys) + 3 * d }, { slots, w, dep, period: P });
    const Fy = y - (Z.drop - 1.6) * d;
    b.sign(X0 + 2.6 * d, y0 + 60 - 1.4 * d, 'TOASTER', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], ...path, [X0 + 1.2 * d, Fy - d]] };
  }

  /** CATAPULT (N44): Die Bahn endet im Löffel eines Katapults. Im Takt schnellt der Arm hoch und wirft, was im Löffel
   *  liegt, über den Burggraben auf die Landebahn rechts (LAUNCHED). Zu kurz geworfen: in den Graben, raus. Wer kommt,
   *  während der Arm oben ist, fällt auf den Umweg darunter. Nach trapsAt Stürzen schließt ein Deckel den Graben. */
  function catapult(b, c, y0) {
    const d = c.d, Z = CHARGE_C.cat, feed = feedLeft(b, d, y0), L = Z.L * d, cw = Z.cw * d, P = Z.period;
    const top = feed.yEnd + 2.4 * d, RA = rampY(X0, top, Z.slope);
    const xp = X0 + Z.xp * d + L, xc = xp - L, xa = xc - cw / 2, yp = RA(xa) + 0.7 * d;
    b.track([[X0, RA(X0)], [xa, RA(xa)]]);
    const ph = b.phase(P);
    const prof = (u) => (u < Z.fast ? u / Z.fast : u < Z.fast + Z.hold ? 1 : u < Z.fast + Z.hold + Z.back ? 1 - smooth((u - Z.fast - Z.hold) / Z.back) : 0);
    const ang = (t) => Z.swing * prof(md(t + ph, P));
    // Löffel: Boden, niedriger Rand zur Bahn, hoher Rand zum Arm; der Arm bis zum Lager
    const sh = [{ ax: -L - cw / 2, ay: -0.45 * d, bx: -L - cw / 2, by: 0 }, { ax: -L - cw / 2, ay: 0, bx: -L + cw / 2, by: 0 },
      { ax: -L + cw / 2, ay: 0, bx: -L + cw / 2, by: -0.9 * d }, { ax: -L + cw / 2, ay: 0, bx: 0, by: 0 }];
    kinSkin(b, sh, (t) => ({ x: xp, y: yp, a: ang(t) }), 'spoon', { box: { x0: xc - 4 * d, y0: yp - 5 * d, x1: xp + 2 * d, y1: yp + 2 * d }, xp, yp, L, ang });
    // Graben und Landebahn rechts
    // Die Landebahn beginnt etwas tiefer als der Grabenrand; der Deckel fällt zu ihr hin ab und endet auf ihr.
    const xm0 = xp + Z.m0 * d, xm1 = xp + Z.m1 * d, ym = yp + Z.under * d, yl = ym + 0.6 * d, LB = (x) => yl + (x - xm1) * tand(6), xl = X1 - 1.5 * d;
    b.wall([[xm0, ym + 0.4 * d], [xm0, ym + 3.0 * d]]);   // Grabenrand tiefer als das Lager: dazwischen bleibt keiner liegen
    b.track([[xm1, LB(xm1)], [xl, LB(xl)]]); b.wall([[xm1, LB(xm1)], [xm1, ym + 3.0 * d]]);
    b.pit(xm0, xm1, ym, ym + 3.0 * d, { kill: true, depth: 1.3 * d, how: 'moat' });
    b.lid({ x0: xm0 + 0.1 * d, y0: ym + 0.05 * d, x1: xm1 + 0.3 * d, y1: yl - 0.08 * d, drop: 2.2 * d });
    b.luckSpot({ x0: xm1 + 0.3 * d, y0: LB(xm1) - 2.4 * d, x1: xl, y1: LB(xl) - 0.2 * d, label: 'LAUNCHED', cool: 6 });
    // Umweg unter dem Löffel: nach links, dann nach rechts zum Trichter
    const yb = yp + 1.8 * d, RB = (x) => yb + (xm0 - x) * tand(Z.bslope), xb = X0 + 2.3 * d;
    b.track([[xm0, RB(xm0)], [xb, RB(xb)]]);
    const yc = Math.max(RB(xb), ym + 3.0 * d) + 2.4 * d, RC = (x) => yc + (x - X0) * tand(Z.bslope), xce = X1 - 2.3 * d;
    b.track([[X0, RC(X0)], [xce, RC(xce)]]);
    const Fy = RC(xce) + 2.4 * d;
    b.sign(X0 + 2.6 * d, top - 1.4 * d, 'CATAPULT', { size: 18, h: 8 });
    return { Fy, path: [...feed.path, [X0 + d, RA(X0 + d) - 0.7 * d], [xc, yp - 0.6 * d], [xp + 2 * d, yp - 3 * d], [xm1 + d, LB(xm1 + d) - d],
      [X1 - 0.8 * d, LB(xl) + d], [X1 - 0.8 * d, Fy - d]] };
  }

  /** HOURGLASS (N30): Sanduhr aus zwei Bechern mit geschlossenem Hals. Der obere fängt das Feld, alle paar Sekunden
   *  dreht sich die Uhr um: Was oben lag, fällt unten heraus, der andere Becher fängt die Nächsten. */
  function hourglass(b, c, y0) {
    const d = c.d, Z = CHARGE_C.glass, cx = CX, cy = y0 + Z.top * d, P = Z.period, D = Z.flip;
    const wR = Z.wR * d, wB = Z.wB * d, H = Z.H * d, s = Z.s * d, n = Z.n * d;
    // Einlauf: Trichter von beiden Wänden zur oberen Öffnung
    const ye = cy - H - 0.7 * d, k = tand(16), xo = 1.05 * d;
    b.track([[X0, ye - (cx - xo - X0) * k], [cx - xo, ye]]); b.track([[X1, ye - (X1 - cx - xo) * k], [cx + xo, ye]]);
    const sh = [];
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) sh.push({ ax: sx * wR, ay: sy * H, bx: sx * wB, by: sy * s }, { ax: sx * wB, ay: sy * s, bx: sx * n, by: 0 });
    sh.push({ ax: -n, ay: 0, bx: n, by: 0 });
    const ph = b.phase(P);
    const ang = (t) => { const u = t + ph, q = Math.floor(u / P), f = Math.min(1, (u - q * P) / D); return PI * (q + smooth(f)); };
    kinSkin(b, sh, (t) => ({ x: cx, y: cy, a: ang(t) }), 'hourglass', { box: { x0: cx - 4 * d, y0: cy - 4 * d, x1: cx + 4 * d, y1: cy + 4 * d }, cx, cy, wR, wB, H, s, n, P, D, ph, ang });
    const Fy = cy + 3.0 * d;
    b.sign(X0 + 2.6 * d, ye - 3.2 * d, 'HOURGLASS', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], [cx, ye - d], [cx, cy - 0.6 * d], [cx + 2.8 * d, cy + 1.5 * d], [cx + 3 * d, Fy - d]] };
  }

  /** ROULETTE (N29): Das Feld fällt auf ein drehendes Roulette-Rad und wird in die Fächer darunter geworfen. Rot ist die
   *  Grube (RED POCKET, raus), Grün schießt nach unten (GREEN POCKET), Schwarz ist normal. Nach trapsAt Stürzen legen
   *  sich Deckel über die roten Fächer. */
  function roulette(b, c, y0, o) {
    const d = c.d, Z = o && o.short ? { ...CHARGE_C.roul, ...CHARGE_C.roul.short } : CHARGE_C.roul, R = Z.R * d, k = tand(16);
    const ye = y0 + (Z.top || 2.2) * d, xo = 0.95 * d;
    b.track([[X0, ye - (CX - xo - X0) * k], [CX - xo, ye]]); b.track([[X1, ye - (X1 - CX - xo) * k], [CX + xo, ye]]);
    const yw = ye + 1.5 * d + R;
    const wh = b.wheel({ x: CX, y: yw, R, hubR: Z.hub * d, paddles: Z.paddles, rps: Z.rps });
    wh.skin = 'roulette';
    // zwei Reihen Nägel zum Streuen
    const yp = yw + R + 1.2 * d;
    for (let j = 0; j < Z.pegs; j++) for (let x = X0 + 1.5 * d + (j % 2) * 1.1 * d; x < X1 - 0.8 * d; x += 2.2 * d) b.peg(x, yp + j * 1.5 * d, 0.17 * d);
    // Fächer: in der Mitte schmal (bw), außen breiter bis zur Wand
    const kinds = Z.kinds, nb = kinds.length, bw = Z.bw * d, x0 = CX - nb * bw / 2, yb = yp + (Z.pegs - 1) * 1.5 * d + 2.6 * d, ybe = yb + Z.bh * d;
    const edges = []; for (let i = 0; i <= nb; i++) edges.push(i === 0 ? X0 : i === nb ? X1 : x0 + i * bw);
    for (let i = 1; i < nb; i++) b.wall([[edges[i], yb], [edges[i], ybe]]);
    kinds.forEach((kind, i) => {
      const xa = edges[i], xb = edges[i + 1];
      if (kind === 'red') { b.pit(xa + 5, xb - 5, yb + 0.3 * d, ybe, { kill: true, depth: 1.4 * d, how: 'roulette' }); slotLid(b, d, xa, xb, yb, i < nb / 2 ? 1 : -1); }
      else if (kind === 'green') {
        b.area({ kind: 'speed', x0: xa, y0: yb, x1: xb, y1: ybe + 0.8 * d, ang: PI / 2, acc: 2600, vcap: 1000, report: { kind: 'luck', label: 'GREEN POCKET' }, every: 6 });
      }
    });
    deco(b, 'pockets', { x0: X0, y0: yb - 2 * d, x1: X1, y1: ybe + 2 * d }, { kinds, edges, yb, ybe });
    const Fy = ybe + 1.4 * d;
    b.sign(X0 + 2.6 * d, ye - 2.8 * d, 'ROULETTE', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], [CX, ye - d], [CX, yw - R - 0.6 * d], [CX + R + 0.8 * d, yw], [x0 + 5 * bw, yb], [x0 + 4.5 * bw, ybe], [CX, Fy - d]] };
  }

  /** MUSICAL CUPS (N23): Eine lange Wippe mit zwölf Mulden schaukelt, solange die Musik spielt. Wenn sie stoppt (MUSIC
   *  STOPS!), steht die Wippe still, kippt nach rechts, und wer keine Mulde hat, rollt in den Graben (raus). Dann kippt
   *  sie steil nach links und schüttet alle übrigen in den Trichter. */
  function musicalCups(b, c, y0) {
    const d = c.d, Z = CHARGE_C.cups, Lh = (X1 - X0) / 2 - 2.0 * d, yp = y0 + 5.4 * d, n = Z.n, p = 2 * Lh / n, nd = Z.nd * d;
    const at = Z.at[Math.floor(b.rng.next() * Z.at.length)];
    const box = { trg: null };
    // Einlauf: ein Dach in der Mitte teilt nach außen, Abweiser an den Wänden lenken nach innen; so landen die Murmeln
    // an vier Stellen auf der Wippe und verteilen sich auf die Mulden
    const k = tand(14), xs = Z.xs * Lh, ye = yp - 2.4 * d, xd = Lh - 1.3 * d, yd = yp - 2.6 * d;
    b.track([[CX, ye - xs * k], [CX - xs, ye]]); b.track([[CX, ye - xs * k], [CX + xs, ye]]);
    b.track([[X0, yd - (CX - xd - X0) * k], [CX - xd, yd]]); b.track([[X1, yd - (X1 - CX - xd) * k], [CX + xd, yd]]);
    // Wippe: Mulden mit 45°-Wänden, dazwischen kurze Stege
    const pts = [[-Lh, 0]];
    for (let i = 0; i < n; i++) { const xm = -Lh + (i + 0.5) * p, hw = p / 2; pts.push([xm - hw * 0.62, 0], [xm - hw * 0.18, nd], [xm + hw * 0.18, nd], [xm + hw * 0.62, 0], [xm + hw, 0]); }
    const sh = []; for (let i = 1; i < pts.length; i++) if (pts[i][0] !== pts[i - 1][0] || pts[i][1] !== pts[i - 1][1]) sh.push({ ax: pts[i - 1][0], ay: pts[i - 1][1], bx: pts[i][0], by: pts[i][1] });
    const ph = b.phase(Z.pm);
    const f = () => (box.trg ? box.trg.firedAt : -1);
    const ang = (t) => {
      const fa = f(), rock = (q) => Z.amp * sin(2 * PI * (q + ph) / Z.pm);
      if (fa < 0 || t < fa) return rock(t);
      const u = t - fa, a0 = rock(fa);
      if (u < 0.5) return a0 * (1 - smooth(u / 0.5));
      const u1 = u - 0.5 - Z.still;
      if (u1 < 0) return 0;
      if (u1 < 0.5) return Z.kt * smooth(u1 / 0.5);
      const u2 = u1 - 0.5 - Z.hold;
      if (u2 < 0) return Z.kt;
      return Z.kt + (-Z.et - Z.kt) * smooth(Math.min(1, u2 / 0.7));
    };
    const gateA = (t, side) => {           // Tore an den Enden: rechts fällt es zum Kippen, links zum Ausschütten
      const fa = f(); if (fa < 0) return 0;
      const u = t - fa - 0.5 - Z.still - (side > 0 ? 0 : 0.5 + Z.hold);
      return u < 0 ? 0 : smooth(Math.min(1, u / 0.3));
    };
    kinSkin(b, sh, (t) => ({ x: CX, y: yp, a: ang(t) }), 'cups', { box: { x0: X0, y0: yp - 6 * d, x1: X1, y1: yp + 6 * d }, cx: CX, cy: yp, Lh, n, p, nd, ang, f,
      calm: { x0: CX - Lh - 0.5 * d, y0: yp - 2.2 * d, x1: CX + Lh + 0.5 * d, y1: yp + Lh * sin(Z.amp) + 1.2 * d } });
    for (const side of [-1, 1]) {
      const pose = (t) => { const a = ang(t), lx = side * Lh; return { x: CX + lx * cos(a), y: yp + lx * sin(a), a: a + side * (PI / 2) * gateA(t, side) }; };
      kinSkin(b, [{ ax: 0, ay: 0, bx: 0, by: -1.5 * d }], pose, 'cupgate', { box: { x0: X0, y0: yp - 6 * d, x1: X1, y1: yp + 6 * d } });
    }
    box.trg = b.trigger({ x0: X1 - 3.4 * d, y0: yp - 5.2 * d, x1: X1 - 1.4 * d, y1: yp - 3.6 * d, on: 'time', at, skin: 'sign', title: 'MUSICAL CUPS', effect: { id: 'music', text: 'MUSIC STOPS!' } });
    // Graben rechts unter dem Ende der Wippe; der Deckel fällt nach links über die Grabenwand ab, dann geht es unter der
    // Wippe hindurch zum Trichter
    const xr = CX + Lh, xm0 = xr - 0.3 * d, ym = yp + Lh * sin(Z.kt) + 1.2 * d;
    b.wall([[xm0, ym + 0.9 * d], [xm0, ym + 3.4 * d]]);
    b.pit(xm0, X1, ym + 0.9 * d, ym + 3.4 * d, { kill: true, depth: 1.3 * d, how: 'cup' });
    b.lid({ x0: xm0 - 0.3 * d, y0: ym + 0.75 * d, x1: X1, y1: ym + 0.3 * d, drop: 2.0 * d });
    const Fy = yp + Lh * sin(Z.et) + 2.4 * d;
    b.sign(X0 + 2.6 * d, ye - 3.2 * d, 'MUSICAL CUPS', { size: 18, h: 8 });
    return { Fy, path: [[CX, y0 + 10], [CX, yp - d], [CX - Lh * 0.6, yp + 0.3 * Lh], [X0 + 2 * d, Fy - d]] };
  }

  /** REVERSE! (S2): Vier Zahnräder schieben das Feld über eine fast flache Bahn nach rechts. Zu einer Zeit, die erst
   *  im Rennen feststeht, drehen alle für zwei Sekunden rückwärts (REVERSE!) und schieben zurück. */
  function reverse(b, c, y0) {
    const d = c.d, Z = CHARGE_C.rev, feed = feedLeft(b, d, y0), R = Z.R * d, k = tand(Z.slope);
    const top = feed.yEnd + 2.4 * d, R1 = (x) => top + (x - X0) * k, xe = X1 - 2.3 * d;
    b.track([[X0, R1(X0)], [xe, R1(xe)]]);
    // Keil an der Wand: wer zurückgeschoben wird, rollt wieder unter das erste Rad
    b.track([[X0, R1(X0) - 0.6 * d], [X0 + 3.2 * d, R1(X0 + 3.2 * d)]]);
    // Stau auf dem Zulauf, solange REVERSE! zurückschiebt, ist gewollt: Warteplatz ohne Stoß
    b._add({ type: 'calm', bodies: [], calm: { x0: X0, y0: y0, x1: CX + 2 * d, y1: feed.yEnd + 0.5 * d } });
    const step = (xe - X0 - 2.2 * d) / Z.n;
    for (let i = 0; i < Z.n; i++) {
      const x = X0 + 2.2 * d + (i + 0.5) * step;
      b.wheel({ x, y: R1(x) - b.rad - Z.clear * d - R, R, hubR: Z.hub * d, paddles: 6, rps: -Z.rps, gear: true });
    }
    const at = Z.at[Math.floor(b.rng.next() * Z.at.length)];
    b.trigger({ x0: CX - d, y0: top - 5.4 * d, x1: CX + d, y1: top - 3.4 * d, on: 'time', at, skin: 'sign', title: 'REVERSE!',
      effect: { id: 'reverse', text: 'REVERSE!', target: 'wheel', k: -1, dur: Z.dur } });
    b.sign(X1 - 2.6 * d, top - 5.0 * d, 'REVERSE!', { size: 18, h: 8 });
    if (!Z.slope2) { const Fy = R1(xe) + 2.4 * d; return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, Fy - d]] }; }
    const y2 = R1(xe) + 2.4 * d, R2 = (x) => y2 + (X1 - x) * tand(Z.slope2), x2 = X0 + 2.3 * d;
    b.track([[X1, R2(X1)], [x2, R2(x2)]]);
    const Fy = R2(x2) + 2.4 * d;
    return { Fy, path: [...feed.path, [X0 + d, R1(X0 + d) - 0.7 * d], [xe, R1(xe) - 0.7 * d], [X1 - 1.2 * d, R2(X1) - d], [x2 + d, R2(x2 + d) - 0.7 * d], [X0 + 1.2 * d, Fy - d]] };
  }

  const NEW = [
    { id: 'bucketline', title: 'BUCKET LINE', batch: 'B13', world: 'sand', field: 14, keep: 10, build: bucketLine, tags: T([], []) },
    { id: 'pressureplate', title: 'PRESSURE PLATE', batch: 'B13', world: 'slate', field: 14, keep: 10, build: pressurePlate, tags: T(['opensesame'], []) },
    { id: 'toaster', title: 'TOASTER', batch: 'B13', world: 'gold', field: 14, keep: 10, build: toaster, tags: T([], []) },
    { id: 'catapult', title: 'CATAPULT', batch: 'B13', world: 'forest', field: 14, keep: 10, hazard: true, trapsAt: 2, build: catapult, tags: T(['launched'], [], ['moat', 'late']) },
    { id: 'hourglass', title: 'HOURGLASS', batch: 'B13', world: 'dusk', field: 14, keep: 10, build: hourglass, tags: T([], []) },
    { id: 'roulette', title: 'ROULETTE', batch: 'B13', world: 'night', field: 14, keep: 10, hazard: true, trapsAt: 2, build: roulette, tags: T(['greenpocket'], [], ['roulette', 'late']) },
    { id: 'musicalcups', title: 'MUSICAL CUPS', batch: 'B13', world: 'plum', field: 14, keep: 10, hazard: true, trapsAt: 2, build: musicalCups, tags: T([], [], ['cup', 'late']) },
    { id: 'reverse', title: 'REVERSE!', batch: 'B13', world: 'petrol', field: 14, keep: 10, build: reverse, tags: T([], []) },
    { id: 'goldrush', title: 'GOLD RUSH!', batch: 'B13', world: 'violet', field: 14, keep: 10, build: goldRush, tags: T(['goldrush'], []) },
  ];
  for (const P of NEW) { G.PARTS.push(P); G.registerPart(P); }
  G.probe('lg-probe-c', 'EVENT TOWER', ['bucketline', 'catapult', 'pressureplate', 'roulette'], 'Galerie B13 · Probe-Turm Charge C (in Arbeit)', 'toyHoch', 10400);

  Object.assign(G, { CHARGE_C, kinSkin, deco, flap });
})(typeof window !== 'undefined' ? window : globalThis);
