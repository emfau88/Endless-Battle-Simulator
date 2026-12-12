/* Murmel-Liga · Jagd-Rennen: Vorschau der drei Jäger (12.12.2026)
 *
 * NUR VORSCHAU, kein Teil des Simulators. Geladen von scripts/jagd-vorschau.mjs nach den echten Dateien der
 * Murmelrennen. Bahn, Welt und Murmeln kommen aus dem echten Ablauf und dem echten Painter; neu gezeichnet sind nur die
 * Jäger. Sie sind hier gestellt (kein Zustand in der Simulation), ausgenommen der Wurm im Hochformat: Er liest den
 * echten Jäger aus dem Finale SNOWBALL! (levelsim.js, chaseLogic).
 *
 * Diese Datei ist zugleich die Stilvorlage für den Bauplan docs/LIGA_JAGD_PLAN_2026-12-12.md: Farben, Maße und
 * Reihenfolge der Schichten stehen hier als Zahlen.
 *
 *   A · HUNGRY WORM   Jäger auf der Bahn. Frisst, wen er erreicht; die Gefressenen sieht man als Beulen im Körper.
 *   B · THE STORM     Jäger als Linie von oben. Eine Gewitterwolke sinkt, der Blitz holt die Letzte.
 *   C · INFECTION     Gefangene werden zu Schleim-Murmeln und jagen mit; die letzte Gesunde gewinnt.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, A = EBS.KnockoutArt, CAM = EBS.KnockoutCamera, TAU = Math.PI * 2;
  const { LEVELS, register, helpers } = EBS.KnockoutLevels;
  const { tand } = EBS.KnockoutHelpers;
  const hash = A.hash;

  // ================================================================== Stilwerte (Startwerte für den Bauplan)
  const STYLE = {
    worm: {
      body: '#ff7a2f', belly: '#ffd36b', ring: '#c2481a', line: '#43190a', mouth: '#5a0f1e', tongue: '#ff6f91', tooth: '#fffdf2',
      iris0: '#a8f6ff', iris1: '#1fb2d6', irisRim: '#0c5870', lipU: '#ffb27a', lipL: '#fff4c9', gum: '#c4405e',
      R: 1.05,        // Körperradius in Murmel-Durchmessern d
      head: 1.5,      // Kopfradius als Vielfaches des Körperradius
      len0: 11,       // Länge ohne Beute in d
      grow: 2.5,      // Zuwachs je gefressener Murmel in Körperradien
      bulge: 0.30,    // Beule über einer Gefressenen (Anteil am Radius)
    },
    storm: {
      top: '#17142b', mid: '#3d3960', low: '#5d5a86', rim: '#8f8cb8', line: '#120f24',
      bolt: '#ffe45c', boltCore: '#fffbe0', glow: 'rgba(255,228,92,0.55)',
      line9x16: 0.2, line16x9: 0.3,   // Unterkante der Wolke als Anteil der Bildhöhe
    },
    slime: { base: '#7fdc3c', dark: '#3f8f1e', light: '#d6ff9a', eye: '#f7ff9e', line: '#1f4a12', glow: 'rgba(140,255,80,0.55)' },
  };

  // ================================================================== Probe-Strecke WORM VALLEY (quer)
  // Ein durchgehender Zickzack-Hang ohne Schleusen (Bauplan der Liga: Rennform F3 ESCAPE, Grundriss M3). Jede Rampe endet
  // mit einer Lücke, durch die auch der Wurm passt. Hindernisse nur als Platzhalter für die Vielfalt der echten Strecke.
  const ESC = { W: 2460, slope: 8, gap: 6.4, ramps: 7, top: 560, hole: 3.6 };
  function escapeRamps(d) {
    const k = tand(ESC.slope), xl = 30, xr = ESC.W - 30, gw = ESC.hole * d, out = [];
    let y = ESC.top;
    for (let i = 0; i < ESC.ramps; i++) {
      const dir = i % 2 ? -1 : 1, xa = dir > 0 ? xl : xr, xb = dir > 0 ? xr - gw : xl + gw, ya = y, yb = ya + Math.abs(xb - xa) * k;
      out.push({ i, dir, xa, ya, xb, yb, at: (x) => ya + Math.abs(x - xa) * k });
      y = yb + ESC.gap * d;
    }
    return out;
  }
  function escapeBuild(b, c) {
    const d = c.d, R = escapeRamps(d), last = R[R.length - 1], yEnd = last.yb + 900;
    b.wall([[20, 60], [20, yEnd]]); b.wall([[ESC.W - 20, 60], [ESC.W - 20, yEnd]]);
    b.dropShelf({ x0: 110, x1: 110 + 15 * 1.3 * d, y: 330, n: c.n, rows: 2, pad: 20 });
    for (const q of R) b.track([[q.xa, q.ya], [q.xb, q.yb]]);
    // Platzhalter-Hindernisse: Drehkreuze, Stifte, Bumper, Kaugummi (alles vorhandene Teile)
    const mid = (q, f) => q.xa + (q.xb - q.xa) * f;
    helpers.turnstileOn(b, c, R[0].at, mid(R[0], 0.55), -0.45); helpers.turnstileOn(b, c, R[0].at, mid(R[0], 0.82), -0.45);
    for (const f of [0.3, 0.38, 0.46, 0.62, 0.7]) { const x = mid(R[1], f); b.peg(x, R[1].at(x) - 1.75 * d, d * 0.17); }
    for (const f of [0.34, 0.54, 0.66]) { const x = mid(R[1], f); b.bumper(x, R[1].at(x) - 3.3 * d); }
    helpers.turnstileOn(b, c, R[2].at, mid(R[2], 0.4), -0.45);
    { const x0 = mid(R[2], 0.62), x1 = mid(R[2], 0.72); b.sticky({ ax: x0, ay: R[2].at(x0), bx: x1, by: R[2].at(x1), max: 150 }); }
    for (const f of [0.28, 0.36, 0.52, 0.6, 0.76]) { const x = mid(R[3], f); b.peg(x, R[3].at(x) - 1.75 * d, d * 0.17); }
    for (const f of [0.44, 0.68]) { const x = mid(R[3], f); b.bumper(x, R[3].at(x) - 3.3 * d); }
    helpers.turnstileOn(b, c, R[4].at, mid(R[4], 0.5), -0.45);
    for (const f of [0.3, 0.42, 0.58, 0.7]) { const x = mid(R[5], f); b.peg(x, R[5].at(x) - 1.75 * d, d * 0.17); }
    // Ziel am Ende der letzten Rampe (weit weg; die Vorschau zeigt den Lauf davor)
    const xf = mid(last, 0.9), lo = last.at(xf) - b.rad;
    b.finishLine(last.dir > 0 ? { ax: xf, ay: lo, bx: xf, by: lo - 3 * d } : { ax: xf, ay: lo - 3 * d, bx: xf, by: lo });
    // Zeichen-Element für den Jäger: zuletzt angelegt, liegt damit über den Hindernissen und unter den Murmeln
    b._add({ type: 'jagdprobe', bodies: [], box: { x0: 0, y0: 0, x1: ESC.W, y1: yEnd } });
    const o = 0.7 * d, path = [[R[0].xa + 200, 300]];
    for (const q of R) { path.push([q.xa + q.dir * 1.2 * d, q.at(q.xa + q.dir * 1.2 * d) - o]); path.push([q.xb, q.yb - o]); }
    return { path, fin: b.finish, exit: null };
  }
  /** Bahn des Wurms auf der Probe-Strecke: Mittellinie des Körpers, lift über der Rampe. */
  function escapeRail(d, lift) {
    const R = escapeRamps(d), k = tand(ESC.slope), up = lift * Math.sqrt(1 + k * k), pts = [];
    for (const q of R) {
      pts.push([q.xa + q.dir * (lift + 10), q.at(q.xa + q.dir * (lift + 10)) - up]);
      pts.push([q.xb + q.dir * 0.55 * lift, q.yb - up + 0.2 * lift]);
    }
    return rail(pts);
  }
  const base = LEVELS['bench-avalanche'];
  register({
    ...base, id: 'jagd-escape', title: 'WORM VALLEY', rules: { ...base.rules, intro: 0 }, look: 'forest', gold: null,
    cam: { zmin: 0.78, zmax: 0.78, lockX: true }, quota: [1], stages: 1, premiere: [], sprint: null, course: null, menu: null,
    bounds: { x0: 0, y0: 0, x1: ESC.W, y1: 6200 },
    sections: [{ id: 'escape', title: 'WORM VALLEY', world: 'forest', build: escapeBuild }],
  });

  /** Polygonzug mit Länge: at(s) Punkt, dir(s) Richtung, proj(x, y) nächste Stelle als Länge. */
  function rail(pts) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1];
    const seg = (s) => { let i = 0; while (i < pts.length - 2 && s > cum[i + 1]) i++; return i; };
    const at = (s) => {
      if (s < 0) { const l = cum[1] || 1; return [pts[0][0] + (pts[0][0] - pts[1][0]) * (-s / l), pts[0][1] + (pts[0][1] - pts[1][1]) * (-s / l)]; }
      const i = seg(s), l = cum[i + 1] - cum[i], f = l > 0 ? Math.min(1, (s - cum[i]) / l) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    };
    const proj = (x, y) => {
      let best = Infinity, bs = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], ay = pts[i][1], ex = pts[i + 1][0] - ax, ey = pts[i + 1][1] - ay, ll = ex * ex + ey * ey;
        let t = ll > 0 ? ((x - ax) * ex + (y - ay) * ey) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - ax - ex * t, dy = y - ay - ey * t, d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; bs = cum[i] + (cum[i + 1] - cum[i]) * t; }
      }
      return bs;
    };
    return { len, at, proj };
  }
  /** Weiche Bahn: Der Körper schneidet Ecken nicht eckig, sondern folgt dem Mittel aus drei Stellen. */
  const smooth = (at, w) => (s) => { const a = at(s - w), b = at(s), c = at(s + w); return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; };

  // ================================================================== A · HUNGRY WORM
  /** Wurm: at(s) Mittellinie, sHead Lage des Kopfs, R Körperradius, eaten [{ M, rid }] (zuletzt Gefressene zuerst),
   *  t Zeit (Wackeln), open Maul 0 bis 1, r Murmelradius. Schichten von hinten nach vorn: Schatten, Umriss, Körper,
   *  Bauch, Ringe, Glanz, Beulen mit Murmel, Kopf, Maul, Zähne, Augen, Fühler. */
  function drawWorm(g, at, sHead, o) {
    const C = STYLE.worm, R = o.R, r = o.r, eaten = o.eaten || [], Rh = R * C.head, t = o.t || 0;
    const len = C.len0 * 2 * r + C.grow * R * eaten.length, pt = smooth(at, R * 0.9);
    const bulgeAt = eaten.map((_, j) => Rh * 1.75 + j * C.grow * R);
    const S = [];
    for (let dd = len; dd > Rh * 0.5; dd -= R * 0.22) {
      const f = dd / len, taper = f < 0.6 ? 1 : 1 - Math.pow((f - 0.6) / 0.4, 1.5) * 0.84;
      let k = taper * (1 + 0.05 * Math.sin(dd / (R * 0.55) - t * 7));   // leichtes Pumpen
      for (const bd of bulgeAt) k += C.bulge * Math.exp(-(((dd - bd) / (0.95 * R)) ** 2));
      const [x, y] = pt(sHead - dd), [x2, y2] = pt(sHead - dd + 4), l = Math.hypot(x2 - x, y2 - y) || 1;
      // Der Körper liegt auf der Bahn: dünne Stellen sinken, Beulen heben sich (Unterkante bleibt gleich)
      S.push({ x, y: y + R * (1 - k) * 0.92, r: R * k, d: dd, ux: (x2 - x) / l, uy: (y2 - y) / l });
    }
    const [hx, hy0] = pt(sHead), [hx2, hy2] = pt(sHead + 6), hl = Math.hypot(hx2 - hx, hy2 - hy0) || 1;
    const ux = (hx2 - hx) / hl, uy = (hy2 - hy0) / hl, hy = hy0 - (Rh - R) * 0.85;
    const circles = (grow, ox = 0, oy = 0, kk = 1) => { g.beginPath(); for (const q of S) { const rr = Math.max(0.5, q.r * kk + grow); g.moveTo(q.x + ox * q.r + rr, q.y + oy * q.r); g.arc(q.x + ox * q.r, q.y + oy * q.r, rr, 0, TAU); } };
    // Schatten auf der Bahn
    g.save(); g.fillStyle = 'rgba(30,45,20,0.22)'; circles(2, 0.16, 0.3); g.fill();
    g.restore(); drawWormHead(g, hx + 0.16 * Rh, hy + 0.3 * Rh, Rh, ux, uy, { open: o.open, shadow: 'rgba(30,45,20,0.22)' });
    // Umriss und Körper
    g.fillStyle = C.line; circles(5); g.fill();
    g.save(); circles(0); g.fillStyle = C.body; g.fill(); g.clip();
    g.fillStyle = C.belly; g.globalAlpha = 0.9; circles(0, 0, 0.62, 0.78); g.fill();                 // Bauch unten
    g.globalAlpha = 0.5; g.strokeStyle = C.ring; g.lineCap = 'round';
    for (const q of S) {                                                                               // Ringe quer zum Körper
      if (Math.round(q.d / (R * 0.22)) % 3) continue;
      g.lineWidth = Math.max(2, q.r * 0.1);
      g.beginPath(); g.moveTo(q.x - q.uy * q.r * 1.1, q.y + q.ux * q.r * 1.1);
      g.quadraticCurveTo(q.x + q.ux * q.r * 0.4, q.y + q.uy * q.r * 0.4, q.x + q.uy * q.r * 1.1, q.y - q.ux * q.r * 1.1); g.stroke();
    }
    g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; circles(0, -0.2, -0.48, 0.3); g.fill();              // Glanz oben
    g.restore();
    // Gefressene als Beulen: Murmel halb sichtbar hinter einer Haut in Körperfarbe
    eaten.forEach((e, j) => {
      const [bx, by0] = pt(sHead - bulgeAt[j]), br = R * (1 + C.bulge) * 0.9, by = by0 - R * C.bulge * 0.92;
      g.save(); g.beginPath(); g.arc(bx, by, br, 0, TAU); g.clip();
      g.fillStyle = 'rgba(70,20,8,0.3)'; g.fillRect(bx - br, by - br, 2 * br, 2 * br);
      A.marble(g, bx, by + 0.04 * R, r * 1.05, e.M.name, e.M.color, 0.4 * j, { cm: e.M.cm, band: e.M.band, mood: 'out', noShadow: true, t, id: e.rid, plain: true });
      g.fillStyle = C.body; g.globalAlpha = 0.2; g.fillRect(bx - br, by - br, 2 * br, 2 * br);
      g.restore();
      g.lineWidth = 4; g.strokeStyle = C.line; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(bx, by, br - 6, Math.PI * 1.15, Math.PI * 1.55); g.stroke();
    });
    // Kopf: eigene Funktion
    drawWormHead(g, hx, hy, Rh, ux, uy, { open: o.open, look: o.look, t });
    return { hx, hy, Rh, ux, uy };
  }
  /** Kopf des Wurms. Eigenes Achsenkreuz: x nach vorn, y nach unten, Einheit ist der Kopfradius Rh; nach links wird
   *  gespiegelt, damit die Augen oben bleiben. Der Schädel klappt um das Kiefergelenk H nach hinten, der Unterkiefer
   *  bleibt fast auf der Bahn liegen. open 0 (Grinsen) bis 1 (Biss).
   *  Schichten: Fühler, Umriss, Rachen, Zunge, Zähne, Unterkiefer, Schädel, Augen mit Lid. */
  function drawWormHead(g, hx, hy, Rh, ux, uy, o = {}) {
    const C = STYLE.worm, t = o.t || 0, open = Math.max(0, Math.min(1, o.open === undefined ? 1 : o.open));
    const fx = ux >= 0 ? 1 : -1, tilt = Math.max(-1.2, Math.min(1.2, Math.atan2(uy, Math.abs(ux)))), D = Math.PI / 180;
    const aU = -(0.10 + 0.52 * open), aL = 0.03 + 0.10 * open, lw = Math.max(0.04, 5 / Rh);
    const H = [-0.35, 0.38], BU = [H, [0.30, 0.50], [0.917, 0.40]], BL = [H, [0.20, 0.50], [0.70, 0.44]];   // Bisslinien
    const qp = (B, u) => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return [a * B[0][0] + b * B[1][0] + c * B[2][0], a * B[0][1] + b * B[1][1] + c * B[2][1]]; };
    const qn = (B, u) => { const dx = (1 - u) * (B[1][0] - B[0][0]) + u * (B[2][0] - B[1][0]), dy = (1 - u) * (B[1][1] - B[0][1]) + u * (B[2][1] - B[1][1]), l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const rot = (q, a) => { const x = q[0] - H[0], y = q[1] - H[1], c = Math.cos(a), s = Math.sin(a); return [H[0] + x * c - y * s, H[1] + x * s + y * c]; };
    const frame = (a, fn) => { g.save(); g.translate(H[0], H[1]); g.rotate(a); g.translate(-H[0], -H[1]); fn(); g.restore(); };
    const bite = (B, u0 = 0, u1 = 1) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const q = qp(B, u0 + (u1 - u0) * i / 14); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } };
    // Schädel und Unterkiefer als Teilpfade mit gleichem Drehsinn (so wird der Schatten ein Stück)
    const subU = () => { g.moveTo(H[0], H[1]); g.lineTo(Math.cos(140 * D), Math.sin(140 * D)); g.arc(0, 0, 1, 140 * D, 360 * D + Math.asin(0.40), false); g.quadraticCurveTo(BU[1][0], BU[1][1], H[0], H[1]); g.closePath(); };
    const subL = () => { g.moveTo(H[0], H[1]); g.quadraticCurveTo(BL[1][0], BL[1][1], BL[2][0], BL[2][1]); g.quadraticCurveTo(0.86, 0.56, 0.62, 0.785); g.arc(0, 0, 1, Math.atan2(0.785, 0.62), 140 * D, false); g.closePath(); };
    const pathU = () => { g.beginPath(); subU(); }, pathL = () => { g.beginPath(); subL(); };
    const EYES = [{ x: 0.62, y: -0.64, s: 0.30 }, { x: 0.14, y: -0.76, s: 0.38 }];          // das hintere, kleinere zuerst
    // Blick im Achsenkreuz des Schädels
    let look = o.look ? [(o.look[0] - hx) * fx, o.look[1] - hy] : [1, 0.3];
    { const a = -(tilt + aU), c = Math.cos(a), s = Math.sin(a), l = Math.hypot(look[0], look[1]) || 1; look = [(look[0] * c - look[1] * s) / l, (look[0] * s + look[1] * c) / l]; }

    g.save(); g.translate(hx, hy); g.scale(fx * Rh, Rh); g.rotate(tilt); g.lineJoin = 'round'; g.lineCap = 'round';
    if (o.shadow) {                                                                            // nur der Schatten: Umriss in einem Stück
      g.fillStyle = o.shadow; g.beginPath(); frame(aL, subL);
      frame(aU, () => { subU(); for (const e of EYES) { g.moveTo(e.x + e.s, e.y); g.arc(e.x, e.y, e.s, 0, TAU); } });
      g.fill(); g.restore(); return;
    }
    // Fühler (hinter dem Schädel)
    frame(aU, () => {
      for (const [bx, by, tx, ty, ph] of [[-0.58, -0.80, -1.06, -1.36, 1.7], [-0.30, -0.93, -0.60, -1.62, 0]]) {
        const w = 0.05 * Math.sin(t * 9 + ph), ex = tx + w, ey = ty + 0.4 * w;
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + 0.02, ey + 0.1, ex, ey);
        g.strokeStyle = C.line; g.lineWidth = 0.11 + 2 * lw; g.stroke(); g.strokeStyle = '#e8621f'; g.lineWidth = 0.11; g.stroke();
        g.fillStyle = C.line; g.beginPath(); g.arc(ex, ey, 0.14 + lw, 0, TAU); g.fill();
        const bg = g.createRadialGradient(ex - 0.05, ey - 0.05, 0.01, ex, ey, 0.14); bg.addColorStop(0, '#fff6cf'); bg.addColorStop(1, C.belly);
        g.fillStyle = bg; g.beginPath(); g.arc(ex, ey, 0.14, 0, TAU); g.fill();
      }
    });
    // Umriss: beide Kiefer und die Augenhöhlen, um die Strichstärke größer
    g.fillStyle = C.line; g.strokeStyle = C.line; g.lineWidth = 2 * lw;
    frame(aL, () => { pathL(); g.fill(); g.stroke(); });
    frame(aU, () => { pathU(); g.fill(); g.stroke(); for (const e of EYES) { g.beginPath(); g.arc(e.x, e.y, e.s + lw, 0, TAU); g.fill(); } });
    // Rachen zwischen den Bisslinien
    const pU = rot(BU[2], aU), cU = rot(BU[1], aU), pL = rot(BL[2], aL), cL = rot(BL[1], aL), fm = [(pU[0] + pL[0]) / 2 - 0.2, (pU[1] + pL[1]) / 2];
    const wedge = () => { g.beginPath(); g.moveTo(H[0], H[1]); g.quadraticCurveTo(cU[0], cU[1], pU[0], pU[1]); g.quadraticCurveTo(fm[0], fm[1], pL[0], pL[1]); g.quadraticCurveTo(cL[0], cL[1], H[0], H[1]); g.closePath(); };
    const mg = g.createRadialGradient(H[0], H[1], 0.05, H[0], H[1], 1.35); mg.addColorStop(0, '#1f040b'); mg.addColorStop(0.5, C.mouth); mg.addColorStop(1, '#8a1f36');
    wedge(); g.fillStyle = mg; g.fill();
    const teeth = (B, dir, list) => {
      bite(B, 0.1, 1); g.strokeStyle = C.gum; g.lineWidth = 0.10; g.stroke();                 // Zahnfleisch
      for (const [u, w, len] of list) {
        const a = qp(B, u - w), b = qp(B, u + w), m = qp(B, u), n = qn(B, u), tx = m[0] + dir * n[0] * len, ty = m[1] + dir * n[1] * len;
        const side = (q) => [(q[0] + tx) / 2 + (q[0] - m[0]) * 0.45, (q[1] + ty) / 2 + (q[1] - m[1]) * 0.45];   // leicht bauchige Flanken
        const ca = side(a), cb = side(b);
        g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(ca[0], ca[1], tx, ty); g.quadraticCurveTo(cb[0], cb[1], b[0], b[1]); g.closePath();
        const zg = g.createLinearGradient(m[0], m[1], tx, ty); zg.addColorStop(0, '#e6d9bd'); zg.addColorStop(0.45, C.tooth); zg.addColorStop(1, '#ffffff');
        g.fillStyle = zg; g.fill(); g.strokeStyle = C.line; g.lineWidth = lw * 0.55; g.stroke();
      }
    };
    g.save(); wedge(); g.clip();
    frame(aL - 0.12 * open, () => {                                                            // Zunge
      g.beginPath(); g.moveTo(-0.30, 0.46); g.bezierCurveTo(-0.10, 0.26, 0.30, 0.16, 0.56, 0.26); g.bezierCurveTo(0.70, 0.33, 0.66, 0.46, 0.50, 0.47); g.quadraticCurveTo(0.1, 0.52, -0.30, 0.46); g.closePath();
      const tg = g.createLinearGradient(0, 0.16, 0, 0.5); tg.addColorStop(0, '#ff9db5'); tg.addColorStop(1, '#e5557b');
      g.fillStyle = tg; g.fill(); g.strokeStyle = '#7d1b30'; g.lineWidth = lw * 0.7; g.stroke();
      g.strokeStyle = 'rgba(160,30,70,0.5)'; g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(0.0, 0.36); g.quadraticCurveTo(0.28, 0.28, 0.54, 0.35); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(0.26, 0.25, 0.12, 0.032, -0.1, 0, TAU); g.fill();
    });
    frame(aL, () => teeth(BL, -1, [[0.86, 0.085, 0.20], [0.64, 0.080, 0.18], [0.43, 0.075, 0.15], [0.24, 0.065, 0.11]]));
    frame(aU, () => teeth(BU, 1, [[0.92, 0.060, 0.30], [0.78, 0.058, 0.24], [0.64, 0.055, 0.20], [0.50, 0.052, 0.17], [0.37, 0.048, 0.14], [0.25, 0.044, 0.11]]));
    if (open > 0.5) {                                                                          // ein Speichelfaden
      const a = rot(qp(BU, 0.36), aU), b = rot(qp(BL, 0.45), aL);
      g.strokeStyle = 'rgba(225,246,255,0.7)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(a[0], a[1] + 0.1); g.quadraticCurveTo((a[0] + b[0]) / 2 - 0.07, (a[1] + b[1]) / 2 + 0.06, b[0], b[1] - 0.08); g.stroke();
    }
    g.restore();
    g.strokeStyle = C.line; g.lineWidth = lw; g.beginPath(); g.moveTo(pU[0], pU[1]); g.quadraticCurveTo(fm[0], fm[1], pL[0], pL[1]); g.stroke();
    // Unterkiefer: hell wie der Bauch, mit Ringen und Lippe
    frame(aL, () => {
      g.save(); pathL(); g.clip();
      const lg = g.createLinearGradient(0, 0.36, 0, 1); lg.addColorStop(0, '#ffe9a6'); lg.addColorStop(0.5, C.belly); lg.addColorStop(1, '#e8963a');
      g.fillStyle = lg; g.fillRect(-1.3, 0.1, 2.6, 1.2);
      g.strokeStyle = C.ring; g.globalAlpha = 0.3; g.lineWidth = 0.045;
      for (const x of [-0.32, 0.0, 0.32]) { g.beginPath(); g.moveTo(x, 0.5); g.quadraticCurveTo(x + 0.12, 0.78, x - 0.04, 1.02); g.stroke(); }
      g.globalAlpha = 1; bite(BL); g.strokeStyle = C.lipL; g.lineWidth = 0.13; g.stroke();
      g.restore();
      bite(BL); g.quadraticCurveTo(0.86, 0.56, 0.62, 0.785); g.strokeStyle = C.line; g.lineWidth = lw; g.stroke();
    });
    // Schädel: Verlauf, Schatten zum Nacken, Sommersprossen, helle Schnauze, Lippe, Nasenloch, Glanz
    frame(aU, () => {
      g.save(); pathU(); g.clip();
      const hg = g.createRadialGradient(0.2, -0.5, 0.08, 0.05, -0.15, 1.3); hg.addColorStop(0, '#ffc188'); hg.addColorStop(0.42, C.body); hg.addColorStop(1, '#cf4d14');
      g.fillStyle = hg; g.fillRect(-1.3, -1.3, 2.6, 2.6);
      const ng = g.createLinearGradient(-1.0, 0, -0.25, 0); ng.addColorStop(0, 'rgba(140,45,8,0.5)'); ng.addColorStop(1, 'rgba(140,45,8,0)');
      g.fillStyle = ng; g.fillRect(-1.3, -1.3, 1.2, 2.6);
      g.fillStyle = C.ring; g.globalAlpha = 0.42;
      for (const [x, y, r] of [[-0.50, -0.30, 0.085], [-0.70, 0.02, 0.06], [-0.30, -0.02, 0.07], [-0.62, 0.34, 0.05]]) { g.beginPath(); g.ellipse(x, y, r * 1.15, r, -0.4, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      { const sn = g.createRadialGradient(0.55, 0.26, 0.02, 0.55, 0.26, 0.5); sn.addColorStop(0, 'rgba(255,220,160,0.6)'); sn.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = sn; g.fillRect(0, -0.3, 1.1, 0.9); }   // helle Schnauze
      bite(BU); g.strokeStyle = C.lipU; g.lineWidth = 0.13; g.stroke();
      g.fillStyle = '#8a2f0e'; g.beginPath(); g.ellipse(0.80, -0.03, 0.05, 0.03, -0.9, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-0.42, -0.66, 0.24, 0.1, -0.62, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.9, -172 * D, -138 * D); g.stroke();
      g.restore();
      g.strokeStyle = C.line; g.lineWidth = lw; bite(BU); g.stroke();
      g.lineWidth = lw * 0.8; g.beginPath(); g.arc(H[0] + 0.05, H[1] - 0.06, 0.13, 120 * D, 235 * D); g.stroke();   // Wangenfalte am Mundwinkel
      // Augen: Höhle, Augapfel, Iris mit zwei Glanzpunkten, schräges Lid (vorn tiefer)
      const la = -0.40 - 0.50 * open, lb = 0.02 - 0.56 * open;
      for (const e of EYES) {
        const r = e.s - 0.05, lid = (dy) => { g.beginPath(); g.moveTo(e.x - e.s * 1.2, e.y + e.s * la + dy); g.lineTo(e.x + e.s * 1.2, e.y + e.s * lb + dy); g.lineTo(e.x + e.s * 1.2, e.y - e.s * 1.4); g.lineTo(e.x - e.s * 1.2, e.y - e.s * 1.4); g.closePath(); };
        const og = g.createRadialGradient(e.x - 0.1, e.y - 0.12, 0.02, e.x, e.y, e.s); og.addColorStop(0, '#ffb070'); og.addColorStop(1, '#e8621f');
        g.fillStyle = og; g.beginPath(); g.arc(e.x, e.y, e.s, 0, TAU); g.fill(); g.strokeStyle = C.line; g.lineWidth = lw * 0.8; g.stroke();
        const wg = g.createRadialGradient(e.x - 0.3 * r, e.y - 0.3 * r, 0.02, e.x, e.y, r); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, '#dbe4ec');
        g.fillStyle = wg; g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.fill(); g.lineWidth = lw * 0.6; g.stroke();
        g.save(); g.beginPath(); g.arc(e.x, e.y, r - lw * 0.3, 0, TAU); g.clip();
        const ix = e.x + look[0] * r * 0.34, iy = e.y + look[1] * r * 0.34, ir = r * 0.62;
        const ig = g.createRadialGradient(ix, iy, ir * 0.2, ix, iy, ir); ig.addColorStop(0, C.iris0); ig.addColorStop(1, C.iris1);
        g.fillStyle = ig; g.beginPath(); g.arc(ix, iy, ir, 0, TAU); g.fill(); g.strokeStyle = C.irisRim; g.lineWidth = lw * 0.5; g.stroke();
        g.fillStyle = '#150d10'; g.beginPath(); g.arc(ix + look[0] * ir * 0.12, iy + look[1] * ir * 0.12, ir * 0.58, 0, TAU); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ix - ir * 0.34, iy - ir * 0.4, ir * 0.24, 0, TAU); g.fill();
        g.globalAlpha = 0.8; g.beginPath(); g.arc(ix + ir * 0.3, iy + ir * 0.34, ir * 0.1, 0, TAU); g.fill(); g.globalAlpha = 1;
        lid(0.07); g.fillStyle = 'rgba(50,20,60,0.18)'; g.fill();                               // Schatten unter dem Lid
        g.restore();
        g.save(); g.beginPath(); g.arc(e.x, e.y, e.s - lw * 0.3, 0, TAU); g.clip();
        lid(0); g.fillStyle = '#f26d24'; g.fill();
        g.strokeStyle = C.line; g.lineWidth = lw * 0.9; g.beginPath(); g.moveTo(e.x - e.s * 1.2, e.y + e.s * la); g.lineTo(e.x + e.s * 1.2, e.y + e.s * lb); g.stroke();
        g.restore();
      }
    });
    g.restore();
  }
  /** Bissspuren: kurze helle Striche vor dem Maul und Krümel dahinter. */
  function chompMarks(g, H, id) {
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const a = Math.atan2(H.uy, H.ux) + (i - 2) * 0.32, r0 = H.Rh * 1.3, r1 = H.Rh * (1.55 + 0.2 * hash(id, i));
      g.beginPath(); g.moveTo(H.hx + Math.cos(a) * r0, H.hy + Math.sin(a) * r0); g.lineTo(H.hx + Math.cos(a) * r1, H.hy + Math.sin(a) * r1); g.stroke();
    }
    g.restore();
  }

  // ================================================================== B · THE STORM
  /** Gewitterwolke im Bild (nicht in der Welt): füllt alles über der Linie yl. face: x der Bildmitte des Gesichts,
   *  target: Bildpunkt, in den der Blitz schlägt (oder null), t Zeit, k Maßstab (1 bei 1080 kurzer Seite). */
  function drawStorm(g, W, H, yl, o) {
    const C = STYLE.storm, k = o.k || 1, t = o.t || 0, seed = o.seed || 3;
    // Schatten unter der Wolke
    const sh = g.createLinearGradient(0, yl - 40 * k, 0, yl + 300 * k);
    sh.addColorStop(0, 'rgba(18,14,44,0.55)'); sh.addColorStop(1, 'rgba(18,14,44,0)');
    g.fillStyle = sh; g.fillRect(0, yl - 40 * k, W, 340 * k);
    // Regen
    g.save(); g.strokeStyle = 'rgba(200,220,255,0.33)'; g.lineWidth = 2.5 * k; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < Math.round(W / (13 * k)); i++) {
      const x = hash(seed, i) * W, y = yl + (hash(i, seed + 5) * 330 + ((t * 620) % 330)) % 330 * k, l = (16 + 20 * hash(i, 9)) * k;
      g.moveTo(x, y); g.lineTo(x - 0.22 * l, y + l);
    }
    g.stroke(); g.restore();
    // Puffs: hintere Reihe heller, vordere dunkler, jede mit Umriss
    const row = (yy, rr, n, shade, off) => {
      const list = [];
      for (let i = 0; i <= n; i++) {
        const h1 = hash(seed + off, i), h2 = hash(i, seed + off + 31);
        list.push([W * (i / n) + (h1 - 0.5) * W / n * 0.5, yy - rr * (0.25 + 0.35 * h2) + 5 * k * Math.sin(t * 1.3 + i), rr * (0.78 + 0.5 * h2)]);
      }
      g.fillStyle = C.line; g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r + 6 * k, y); g.arc(x, y, r + 6 * k, 0, TAU); } g.fill();
      const gr = g.createLinearGradient(0, yy - rr * 2, 0, yy + rr);
      gr.addColorStop(0, shade[0]); gr.addColorStop(1, shade[1]);
      g.fillStyle = gr; g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
      // Lichtkante oben links auf jedem Puff
      g.save(); g.strokeStyle = 'rgba(190,188,230,0.5)'; g.lineWidth = 5 * k; g.lineCap = 'round';
      for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r * 0.78, Math.PI * 1.1, Math.PI * 1.45); g.stroke(); }
      g.restore();
      return list;
    };
    const bg = g.createLinearGradient(0, yl - 480 * k, 0, yl - 40 * k);
    bg.addColorStop(0, C.top); bg.addColorStop(1, C.mid);
    g.fillStyle = bg; g.fillRect(0, 0, W, Math.max(0, yl - 40 * k));
    row(yl - 105 * k, 120 * k, Math.round(W / (190 * k)), [C.rim, C.low], 0);
    const front = row(yl - 40 * k, 100 * k, Math.round(W / (165 * k)), [C.low, C.mid], 11);
    // Gesicht auf einem großen Puff in der Mitte
    const fx = o.face === undefined ? W / 2 : o.face, fr = o.fr || 185 * k, fy = yl - fr * 0.81;
    g.fillStyle = C.line; g.beginPath(); g.arc(fx, fy, fr + 6 * k, 0, TAU); g.fill();
    const fg = g.createRadialGradient(fx - fr * 0.3, fy - fr * 0.45, fr * 0.1, fx, fy, fr);
    fg.addColorStop(0, C.rim); fg.addColorStop(0.6, C.low); fg.addColorStop(1, C.mid);
    g.fillStyle = fg; g.beginPath(); g.arc(fx, fy, fr, 0, TAU); g.fill();
    const tx = o.target ? o.target[0] - fx : 0, ty = o.target ? o.target[1] - fy : 1, tl = Math.hypot(tx, ty) || 1;
    for (const s of [-1, 1]) {
      const ex = fx + s * fr * 0.36, ey = fy + fr * 0.05, rx = fr * 0.24, ry = fr * 0.3;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill(); g.lineWidth = 5 * k; g.strokeStyle = C.line; g.stroke();
      const px = ex + tx / tl * rx * 0.45, py = ey + ty / tl * ry * 0.45, pr = fr * 0.1;
      g.fillStyle = '#17142b'; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.33, 0, TAU); g.fill();
      // Braue: außen hoch, innen tief
      g.lineCap = 'round'; g.lineWidth = fr * 0.1; g.strokeStyle = C.line;
      g.beginPath(); g.moveTo(ex + s * rx * 1.25, ey - ry * 1.5); g.lineTo(ex - s * rx * 0.85, ey - ry * 0.85); g.stroke();
    }
    // Mund: schiefes Grinsen mit Zähnen
    g.save(); g.translate(fx, fy + fr * 0.56); g.beginPath(); g.moveTo(-fr * 0.34, -fr * 0.05); g.quadraticCurveTo(0, fr * 0.3, fr * 0.38, -fr * 0.12);
    g.quadraticCurveTo(0, fr * 0.08, -fr * 0.34, -fr * 0.05); g.closePath();
    g.fillStyle = '#fffdf2'; g.fill(); g.lineWidth = 5 * k; g.lineJoin = 'round'; g.strokeStyle = C.line; g.stroke();
    g.lineWidth = 3 * k; for (const u of [-0.16, 0, 0.17]) { g.beginPath(); g.moveTo(fr * u, -fr * 0.02); g.lineTo(fr * u, fr * 0.14); g.stroke(); }
    g.restore();
    void front;
    // Blitz: Zickzack vom Wolkenrand zum Ziel; Schein, gelbe Linie, heller Kern, Einschlag
    if (o.target) {
      const [bx, by] = o.target, sx = o.from === undefined ? fx + fr * 0.2 : o.from, sy = yl + 20 * k, n = 6, P = [[sx, sy]];
      for (let i = 1; i < n; i++) {
        const f = i / n, jx = (hash(seed + 71, i) - 0.5) * 120 * k * (1 - f * 0.5);
        P.push([sx + (bx - sx) * f + jx + (i % 2 ? 26 : -26) * k, sy + (by - sy) * f]);
      }
      P.push([bx, by]);
      const path = () => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); };
      g.save(); g.lineJoin = 'miter'; g.lineCap = 'round';
      g.shadowColor = C.glow; g.shadowBlur = 36 * k; g.strokeStyle = C.glow; g.lineWidth = 26 * k; path(); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = C.line; g.lineWidth = 19 * k; path(); g.stroke();
      g.strokeStyle = C.bolt; g.lineWidth = 12 * k; path(); g.stroke();
      g.strokeStyle = C.boltCore; g.lineWidth = 4.5 * k; path(); g.stroke();
      g.restore();
      const fl = g.createRadialGradient(bx, by, 4, bx, by, 120 * k);
      fl.addColorStop(0, 'rgba(255,252,220,0.95)'); fl.addColorStop(0.35, 'rgba(255,228,92,0.55)'); fl.addColorStop(1, 'rgba(255,228,92,0)');
      g.fillStyle = fl; g.beginPath(); g.arc(bx, by, 120 * k, 0, TAU); g.fill();
      g.save(); g.strokeStyle = C.boltCore; g.lineWidth = 5 * k; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r0 = 46 * k, r1 = (72 + 34 * hash(seed, i + 50)) * k; g.beginPath(); g.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0); g.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1); g.stroke(); }
      g.restore();
    }
  }

  // ================================================================== C · INFECTION
  /** Schleim über einer Murmel: Kappe mit Tropfen (das Muster bleibt unten sichtbar), schiefe gelbe Augen. */
  function slimeOver(g, x, y, r, id, t) {
    const C = STYLE.slime;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    g.beginPath(); g.moveTo(x - r * 1.1, y - r * 1.1); g.lineTo(x + r * 1.1, y - r * 1.1); g.lineTo(x + r * 1.1, y + r * 0.05);
    const n = 5;
    for (let i = n; i >= 0; i--) {
      const px = x - r * 1.1 + (2.2 * r) * (i / n), drip = r * (0.12 + 0.5 * hash(id, i + 3)) * (i % 2 ? 1 : 0.35);
      g.quadraticCurveTo(px + r * 0.22, y + r * 0.12 + drip, px, y + r * 0.02 + (i % 2 ? 0 : drip * 0.4));
    }
    g.closePath();
    const sg = g.createLinearGradient(0, y - r, 0, y + r * 0.6);
    sg.addColorStop(0, C.light); sg.addColorStop(0.45, C.base); sg.addColorStop(1, C.dark);
    g.fillStyle = sg; g.globalAlpha = 0.95; g.fill(); g.globalAlpha = 1;
    g.lineWidth = Math.max(1.5, r * 0.09); g.strokeStyle = C.line; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.62, r * 0.2, r * 0.09, -0.6, 0, TAU); g.fill();
    g.restore();
    g.lineWidth = Math.max(1.5, r * 0.09); g.strokeStyle = C.line; g.beginPath(); g.arc(x, y, r - 0.5, 0, TAU); g.stroke();
    // Augen: links groß, rechts klein, Pupillen schielen
    const E = [[-0.34, -0.16, 0.34, 0.4, 0.11, 0.1], [0.36, -0.1, 0.24, 0.28, 0.07, -0.08]];
    for (const [ox, oy, rx, ry, pr, sq] of E) {
      const ex = x + ox * r, ey = y + oy * r;
      g.fillStyle = C.eye; g.beginPath(); g.ellipse(ex, ey, rx * r, ry * r, 0, 0, TAU); g.fill();
      g.lineWidth = Math.max(1.2, r * 0.07); g.strokeStyle = C.line; g.stroke();
      g.fillStyle = '#16240f'; g.beginPath(); g.arc(ex + sq * r, ey + 0.04 * r * Math.sin(t * 5 + id), pr * r, 0, TAU); g.fill();
    }
    // Mund: gezackte Linie
    g.lineWidth = Math.max(1.4, r * 0.08); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = C.line; g.beginPath();
    for (let i = 0; i <= 6; i++) { const px = x - r * 0.38 + r * 0.76 * (i / 6), py = y + r * 0.5 + (i % 2 ? -1 : 1) * r * 0.07; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  function slimeGlow(g, x, y, r, id, t) {
    const C = STYLE.slime, gl = g.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
    gl.addColorStop(0, C.glow); gl.addColorStop(1, 'rgba(140,255,80,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.1, 0, TAU); g.fill();
    for (let i = 0; i < 3; i++) {                                              // Blasen steigen auf
      const f = (t * 0.9 + hash(id, i)) % 1, bx = x + (hash(i, id) - 0.5) * 1.6 * r, by = y - r * (0.9 + 1.5 * f), br = r * (0.1 + 0.1 * hash(id, i + 9)) * (1 - f * 0.5);
      g.fillStyle = `rgba(190,255,130,${(0.8 * (1 - f)).toFixed(3)})`; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = `rgba(31,74,18,${(0.7 * (1 - f)).toFixed(3)})`; g.stroke();
    }
  }

  // ================================================================== Einhängen in den echten Painter (nur Vorschau)
  const JV = { scene: null };
  const drawElement0 = A.drawElement, marble0 = A.marble;
  A.drawElement = function (g, el, sim, rt, t) {
    const sc = JV.scene;
    if (sc && sc.worm && (el.type === 'jagdprobe' || el.type === 'chaser')) { sc.worm(g, el, sim); return; }
    if (el.type === 'jagdprobe') return;
    return drawElement0(g, el, sim, rt, t);
  };
  A.marble = function (g, x, y, r, name, color, spin, o = {}) {
    const sc = JV.scene;
    if (!sc || o.plain || o.id === undefined) return marble0(g, x, y, r, name, color, spin, o);
    if (sc.infected && sc.infected.has(o.id)) {
      slimeGlow(g, x, y, r, o.id, o.t || 0);
      marble0(g, x, y, r, name, color, spin, { ...o, mood: '', crown: false, danger: 0, look: undefined, vx: 0, vy: 0 });
      slimeOver(g, x, y, r, o.id, o.t || 0);
      return;
    }
    // Angst: wer dem Jäger nah ist, schaut zu ihm zurück
    const f = sc.fear && sc.fear(o.id, x, y);
    if (f) return marble0(g, x, y, r, name, color, spin, { ...o, mood: 'fear', look: f, danger: 0 });
    return marble0(g, x, y, r, name, color, spin, { ...o, danger: 0 });
  };

  // ================================================================== Szenen
  const WORLD = { '16x9': { w: 1920, h: 1080 }, '9x16': { w: 1080, h: 1920 } };
  function makeSim(format, params, seed, time) {
    const sim = new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed, params: { mode: 'level', intro: 'off', slowmo: 'on', cam: 'ride', ...params }, world: WORLD[format] });
    while (sim.t < time - 1e-9) sim.stepOnce();
    return sim;
  }
  const live = (sim) => sim.runners.filter((u) => !u.out && u.pm.active);
  const screen = (sim, x, y) => CAM.toScreen(sim.cam, x, y);
  /** Karte am Ort wie in der Liga-Anzeige: dunkles Schild mit Text. */
  function tag(g, x, y, text, color, size = 34) {
    g.save(); g.font = `900 ${size}px ${A.S.font}`; const w = g.measureText(text).width + size * 1.1, h = size * 1.55;
    g.fillStyle = 'rgba(20,16,34,0.88)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h * 0.32); g.fill();
    g.lineWidth = 3; g.strokeStyle = color; g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + size * 0.04); g.restore();
  }
  function counter(g, W, y, left, right, cl, cr) { counterAt(g, W / 2, y, left, right, cl, cr); }
  function counterAt(g, cx, y, left, right, cl, cr) {
    g.save(); g.font = `900 40px ${A.S.font}`; g.textBaseline = 'middle';
    const wl = g.measureText(left).width, wr = right ? g.measureText(right).width : 0, gap = right ? 46 : 0, w = wl + wr + gap + 64, x0 = cx - w / 2;
    g.fillStyle = 'rgba(20,16,34,0.82)'; g.beginPath(); g.roundRect(x0, y - 36, w, 72, 24); g.fill();
    g.textAlign = 'left'; g.fillStyle = cl; g.fillText(left, x0 + 32, y + 2);
    if (right) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x0 + 32 + wl + gap / 2 - 2, y - 20, 4, 40); g.fillStyle = cr; g.fillText(right, x0 + 32 + wl + gap, y + 2); }
    g.restore();
  }
  function paint(sim, format, after) {
    const { w, h } = WORLD[format], c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), P = new EBS.KnockoutRender.LevelPainter(sim, 1);
    P.hud = false; P.paint(g);
    A.useLook(P.lookId());
    try { if (after) after(g, w, h); } finally { A.useLook(null); }
    return c;
  }

  const SCENES = {
    // ---- A quer: Probe-Strecke, Wurm gestellt hinter den Letzten
    'wurm-16x9'(o = {}) {
      const seed = o.seed || 3, time = o.time || 14, k = o.eat === undefined ? 6 : o.eat;
      const sim = makeSim('16x9', { levelId: 'jagd-escape' }, seed, time), d = 2 * sim.r, R = STYLE.worm.R * d;
      const rl = escapeRail(d, R + 6), list = live(sim).map((u) => ({ u, s: rl.proj(u.pm.x, u.pm.y) })).sort((a, b) => a.s - b.s);
      const eaten = list.slice(0, k).reverse().map(({ u }) => ({ M: sim.roster[u.rid], rid: u.rid }));
      for (const { u } of list.slice(0, k)) { u.out = true; u.pm.active = false; }
      const next = list[k], sHead = next.s - R * STYLE.worm.head * 0.95 - sim.r * 0.3;
      let H = null;
      JV.scene = {
        worm: (g) => { H = drawWorm(g, rl.at, sHead, { R, r: sim.r, eaten, t: sim.t, open: 1, look: [next.u.pm.x, next.u.pm.y] }); },
        fear: (id, x, y) => { if (!H) { const [hx, hy] = rl.at(sHead); H = { hx, hy }; } const dx = H.hx - x, dy = H.hy - y, l = Math.hypot(dx, dy); return l < 30 * sim.r ? [dx / l, dy / l] : null; },
      };
      // Kamera: das Feldende und den Jäger zeigen, nicht die Spitze
      const [hx, hy] = rl.at(sHead); sim.cam.y = hy + (o.camDy === undefined ? 170 : o.camDy); CAM.fit(sim.cam); void hx;
      const left = live(sim).length;
      return paint(sim, '16x9', (g, W) => {
        chompMarks(g, { ...H, hx: screen(sim, H.hx, H.hy)[0], hy: screen(sim, H.hx, H.hy)[1], Rh: H.Rh * sim.cam.z }, 5);
        JV.last = { head: [...screen(sim, H.hx, H.hy), H.Rh * sim.cam.z] };
        const [tx, ty] = screen(sim, H.hx, H.hy - H.Rh * 2.3);
        tag(g, tx - 40, ty, `${eaten[0].M.name} GOT EATEN!`, '#ffb36b', 32);
        A.text(g, 'ESCAPE THE HUNGRY WORM', W / 2, 86, 50, { align: 'center', weight: 900, spacing: 3, color: '#fff3c4' });
        counter(g, W, 146, `${left} LEFT`, `${eaten.length} EATEN`, '#ffffff', '#ffb36b');
      });
    },
    // ---- A hoch: echter Jäger aus dem Finale SNOWBALL!, als Wurm gezeichnet (Welt Märchenwald)
    'wurm-9x16'(o = {}) {
      const seed = o.seed || 78, time = o.time || 15.7;
      const sim = makeSim('9x16', { levelId: 'snowball', look: 'forest' }, seed, time);
      let H = null;
      JV.scene = {
        worm: (g, el) => {
          if (el.startAt < 0 || el.endAt >= 0) return;
          const eaten = []; for (let i = el.n - 1; i >= 0; i--) eaten.push({ M: sim.roster[el['rid' + i]], rid: el['rid' + i] });
          const R = el.R0 * 0.78, lead = live(sim).filter((u) => !u.finished).sort((a, b) => el.proj(a.pm.x, a.pm.y) - el.proj(b.pm.x, b.pm.y))[0];
          const at = (s) => { const p = el.at(Math.max(-600, Math.min(el.len, s))); return s < 0 ? [p[0] + s * 0.98, p[1] + s * 0.19] : [p[0], p[1] + (el.R0 - R)]; };
          H = drawWorm(g, at, el.s + R * 0.4, { R, r: sim.r, eaten, t: sim.t, open: 1, look: lead ? [lead.pm.x, lead.pm.y] : undefined });
        },
        fear: (id, x, y) => { if (!H) return null; const dx = H.hx - x, dy = H.hy - y, l = Math.hypot(dx, dy); return l < 16 * sim.r ? [dx / l, dy / l] : null; },
      };
      const el = sim.chasers[0], left = live(sim).filter((u) => !u.finished).length;
      return paint(sim, '9x16', (g, W) => {
        if (H) chompMarks(g, { ...H, hx: screen(sim, H.hx, H.hy)[0], hy: screen(sim, H.hx, H.hy)[1], Rh: H.Rh * sim.cam.z }, 7);
        A.text(g, 'OUTRUN THE WORM', W / 2, 1272, 64, { align: 'center', weight: 900, spacing: 3, color: '#fff3c4' });
        if (el && el.n && H) { const M = sim.roster[el['rid' + (el.n - 1)]], [tx, ty] = screen(sim, H.hx, H.hy - H.Rh * 2.2); tag(g, Math.max(250, Math.min(W - 250, tx + (tx < W / 2 ? 420 : -420))), ty + H.Rh * sim.cam.z * 0.6, `${M.name} GOT EATEN!`, '#ffb36b', 36); }
        void left;
      });
    },
    // ---- B: echter Turm bzw. echte Kaskade; die Wolke liegt als feste Ebene über dem Bild und sinkt mit dem Schnitt
    'sturm-9x16'(o = {}) { return stormScene('9x16', { levelId: o.levelId || 'fairytower' }, o.seed || 182, o.time || 8, o); },
    'sturm-16x9'(o = {}) { return stormScene('16x9', { levelId: o.levelId || 'bench-avalanche', look: o.look || 'toy' }, o.seed || 3, o.time || 10, o); },
    // ---- C: echter Lauf; die Hinteren sind angesteckt
    'infektion-16x9'(o = {}) { return infectScene('16x9', { levelId: 'jagd-escape' }, o.seed || 4, o.time || 8.5, o.n === undefined ? 7 : o.n, { zoom: 1.2, dx: 330, dy: 110, ...o }); },
    'infektion-9x16'(o = {}) { return infectScene('9x16', { levelId: o.levelId || 'candy' }, o.seed || 184, o.time || 5, o.n === undefined ? 6 : o.n, o); },
  };

  function stormScene(format, params, seed, time, o) {
    const sim = makeSim(format, params, seed, time), { w: W, h: H } = WORLD[format], tall = format === '9x16';
    const yl = H * (o.line || (tall ? STYLE.storm.line9x16 : STYLE.storm.line16x9)), k = Math.min(W, H) / 1080;
    if (o.camDy) { sim.cam.y += o.camDy; CAM.fit(sim.cam); }
    // Wer über der Linie ist, den hat die Wolke schon; die Hinterste darunter trifft der Blitz
    const L = live(sim).map((u) => ({ u, p: screen(sim, u.pm.x, u.pm.y) })), edge = yl + 105 * k;
    const taken = L.filter((q) => q.p[1] <= edge), under = L.filter((q) => q.p[1] > edge && q.p[1] < H).sort((a, b) => a.p[1] - b.p[1]);
    for (const q of taken) { q.u.out = true; q.u.pm.active = false; }
    const hit = under[o.pick || 0], gone = taken.length + (hit ? 1 : 0), left = L.length - gone, M = hit ? sim.roster[hit.u.rid] : null;
    JV.scene = {
      fear: (id, x, y) => { const p = screen(sim, x, y); return hit && id !== hit.u.rid && p[1] < yl + 520 * k ? [(hit.p[0] - p[0]) / (Math.hypot(hit.p[0] - p[0], hit.p[1] - p[1]) || 1), -0.8] : null; },
    };
    const face = W * (o.face === undefined ? (tall ? 0.5 : 0.4) : o.face), fr = (tall ? 185 : 150) * k;
    return paint(sim, format, (g) => {
      drawStorm(g, W, H, yl, { k, t: sim.t, seed: 4, fr, target: hit ? hit.p : null, face, from: hit ? hit.p[0] + (hit.p[0] > W / 2 ? -1 : 1) * 230 * k : undefined });
      if (hit) {
        // Getroffene: heller Umriss und Kreuz-Augen über der echten Murmel
        const r = sim.r * sim.cam.z, [x, y] = hit.p;
        A.marble(g, x, y, r, M.name, M.color, 0, { cm: M.cm, band: M.band, mood: 'hit', noShadow: true, t: sim.t, id: hit.u.rid, plain: true });
        g.save(); g.lineWidth = 5 * k; g.strokeStyle = STYLE.storm.boltCore; g.shadowColor = STYLE.storm.bolt; g.shadowBlur = 22 * k; g.beginPath(); g.arc(x, y, r + 4 * k, 0, TAU); g.stroke(); g.restore();
        tag(g, Math.max(210 * k, Math.min(W - 210 * k, x + (x > W / 2 ? -190 : 190) * k)), y + 74 * k, `${M.name} ZAPPED!`, STYLE.storm.bolt, Math.round(34 * k));
      }
      // Regelzeile und Zähler stehen in der Wolke, das Geschehen bleibt frei
      if (tall) A.text(g, 'STAY AHEAD OF THE STORM', W / 2, 88 * k, Math.round(54 * k), { align: 'center', weight: 900, spacing: 3, color: '#fff3c4' });
      else { A.text(g, 'STAY AHEAD OF THE STORM', W * 0.745, yl - 190 * k, Math.round(44 * k), { align: 'center', weight: 900, spacing: 3, color: '#fff3c4' }); counterAt(g, W * 0.745, yl - 122 * k, `${left} LEFT`, `${gone} ZAPPED`, '#ffffff', STYLE.storm.bolt); }
    });
  }

  function infectScene(format, params, seed, time, n, o) {
    const sim = makeSim(format, params, seed, time), { w: W, h: H } = WORLD[format], k = Math.min(W, H) / 1080;
    // Angesteckt sind die Hinteren (sie starten im echten Format von hinten und sind schneller)
    const L = live(sim).slice().sort((a, b) => a.prog - b.prog), inf = new Set(L.slice(0, n).map((u) => u.rid));
    const healthy = L.slice(n), sick = L.slice(0, n);
    JV.scene = {
      infected: inf,
      fear: (id, x, y) => {
        let best = null, bd = 9 * sim.r;
        for (const u of sick) { const dx = u.pm.x - x, dy = u.pm.y - y, l = Math.hypot(dx, dy); if (l < bd) { bd = l; best = [dx / l, dy / l]; } }
        return best;
      },
    };
    // Nächstes Paar gesund/angesteckt: dort steht die Meldung
    let pair = null, pd = Infinity;
    for (const a of sick) for (const b of healthy) { const l = Math.hypot(a.pm.x - b.pm.x, a.pm.y - b.pm.y); if (l < pd) { pd = l; pair = [a, b]; } }
    if (o.camDy !== undefined) { sim.cam.y += o.camDy; CAM.fit(sim.cam); }
    if (o.zoom && pair) {                                                       // näher ran: Bildmitte an der Grenze sauber/angesteckt
      const z = o.zoom, hw = W / (2 * z), x1 = sim.level.bounds ? sim.level.bounds.x1 : sim.W;
      sim.cam.z = z; sim.cam.x = Math.max(hw, Math.min(x1 - hw, (pair[0].pm.x + pair[1].pm.x) / 2 + (o.dx || 0))); sim.cam.y = (pair[0].pm.y + pair[1].pm.y) / 2 + (o.dy || 0);
    }
    return paint(sim, format, (g) => {
      if (pair) { const M = sim.roster[pair[1].rid], [x, y] = screen(sim, pair[1].pm.x, pair[1].pm.y); tag(g, Math.max(230 * k, Math.min(W - 230 * k, x)), y - 82 * k, `${M.name} IS NEXT!`, STYLE.slime.light, Math.round(32 * k)); }
      const ty = format === '9x16' ? 330 : 86;
      A.text(g, "DON'T GET SLIMED", W / 2, ty, Math.round((format === '9x16' ? 64 : 50) * k), { align: 'center', weight: 900, spacing: 3, color: '#fff3c4' });
      counter(g, W, ty + 62, `${healthy.length} CLEAN`, `${sick.length} SLIMED`, '#ffffff', STYLE.slime.base);
    });
  }

  /** Bild einer Szene als Canvas; danach ist der Painter wieder im Urzustand. */
  function render(name, o) {
    try { return SCENES[name](o || {}); } finally { JV.scene = null; }
  }
  /** Lage der Murmeln zu einem Zeitpunkt (zum Aussuchen der Zeitpunkte). */
  function probe(format, params, seed, time) {
    const sim = makeSim(format, params, seed, time);
    return { t: sim.t, phase: sim.phase, sec: sim.secNo, live: live(sim).length, ys: live(sim).map((u) => Math.round(u.pm.y)).sort((a, b) => a - b), cam: [Math.round(sim.cam.x), Math.round(sim.cam.y), sim.cam.z] };
  }
  global.JagdVorschau = { STYLE, ESC, SCENES, render, probe, drawWorm, drawWormHead, drawStorm, slimeOver, slimeGlow, rail, get last() { return JV.last; } };
})(typeof window !== 'undefined' ? window : globalThis);
