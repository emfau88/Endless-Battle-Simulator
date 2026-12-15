/* Marble Knockout · SNAKE PIT, Zeichnung (Paket J11, Plan docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13).
 *
 * Draufsicht in eine Sandgrube (Vorlage arena() in docs/reference/buehnen-vorschau.js): dunkler Steinboden, Mauer als
 * Stadion-Oval, Sand mit Rechenspuren, Steinsäulen und rote Prallpilze. Die Schlange ist die Spur ihres Kopfes (Zustand
 * des Bausteins snakepit, levels/arena.js): Körper mit Rautenmuster, die Gefressenen als Beulen, durch die sie
 * schimmern. Der Kopf ist größer als in der Vorlage und hat Charakter: Augen folgen der Beute, Brauen, Zunge, und das
 * Maul öffnet sich, je näher die Markierte ist. Abtauchen: Loch mit Sandrand, ein Hügel wandert unter dem Sand.
 *
 * Liest nur Zustand, Plan und Zeit (Seek-Regel); kosmetischer Zufall nur über A.hash. Wird vor art.js geladen; install(A)
 * ruft der Renderer beim Vorbereiten (meldet die Optik 'sand' an).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2;
  let A = null;

  const COL = {
    floor: '#17141f', wall0: '#9a93aa', wall1: '#4b4558', wallLine: '#2b2636',
    sand0: '#f6e2ad', sand1: '#e3c07c', sand2: '#c99b55', grain: '120,80,30', rake: 'rgba(150,105,50,0.2)',
    body: '#35a455', bodyHi: 'rgba(190,255,170,0.2)', bodyDark: '#143d24', diamond: '#f2d23a', belly: '#57c070',
    head: '#3cb25e', mouth: '#7a1426', tongue: '#e0344a', fang: '#fffaf0', iris: '#ffd83d', pupil: '#17141f',
    mound: 'rgba(120,78,28,0.5)', moundHi: 'rgba(255,240,200,0.55)',
  };

  function install(art) {
    if (A) return;
    A = art;
    A.LOOKS.sand = { S: { vignette: 'rgba(20,10,0,0.42)', marbleShadow: 'rgba(80,45,5,0.34)' }, depth: [[0, COL.floor], [1, COL.floor]], gold: 0, far() {}, mid() {} };
    A.LOOKS.sandHoch = A.LOOKS.sand;
  }
  const H = (a, b) => A.hash(a, b);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };

  /** Stadion-Pfad mit Rand grow (Innenkante der Mauer bei 0). */
  function pitPath(g, P, grow = 0) {
    g.beginPath(); g.roundRect(P.cx - P.A - grow, P.cy - P.B - grow, 2 * (P.A + grow), 2 * (P.B + grow), P.R + grow);
  }

  // ------------------------------------------------------------------ feste Bühne (einmal je Painter)
  /** Steinboden, Mauer, Sand, Säulen und Pilze als Bild (Welt = Bild, px Bildpunkte je Einheit). */
  function stage(sim, px) {
    const P = EBS.KnockoutArena.PIT, W = sim.W, Hh = sim.H, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W * px)); c.height = Math.max(1, Math.round(Hh * px));
    const g = c.getContext('2d'); g.scale(px, px);
    // Steinboden: Platten im Verband, leicht unterschiedlich hell
    g.fillStyle = COL.floor; g.fillRect(0, 0, W, Hh);
    for (let y = 0; y < Hh; y += 120) for (let x = (y / 120) % 2 ? -60 : 0; x < W; x += 120) {
      g.fillStyle = `rgba(255,255,255,${(0.015 + 0.035 * H(x + 7, y + 3)).toFixed(3)})`; g.fillRect(x + 3, y + 3, 114, 114);
    }
    // Mauer mit Schlagschatten
    g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 50; g.shadowOffsetX = 16; g.shadowOffsetY = 22; g.fillStyle = '#5a5468'; pitPath(g, P, 34); g.fill(); g.restore();
    const wg = g.createLinearGradient(P.cx - P.A, P.cy - P.B, P.cx + P.A, P.cy + P.B); wg.addColorStop(0, COL.wall0); wg.addColorStop(1, COL.wall1);
    g.fillStyle = wg; pitPath(g, P, 34); g.fill();
    // Steine in der Mauer (Fugen)
    g.save(); pitPath(g, P, 34); pitPath(g, P, 0); g.clip('evenodd');
    g.strokeStyle = 'rgba(43,38,54,0.35)'; g.lineWidth = 3;
    const per = 2 * (P.A + P.B) * 2;
    for (let i = 0; i < 64; i++) {
      const f = i / 64, a = f * TAU, x = P.cx + Math.cos(a) * (P.A + 60), y = P.cy + Math.sin(a) * (P.B + 60);
      g.beginPath(); g.moveTo(P.cx + Math.cos(a) * (P.A - 40), P.cy + Math.sin(a) * (P.B - 40)); g.lineTo(x, y); g.stroke();
    }
    void per;
    g.restore();
    // Sand
    g.save(); pitPath(g, P, 0); g.clip();
    const sg = g.createRadialGradient(P.cx - 120, P.cy - 260, 60, P.cx, P.cy, P.B * 1.05);
    sg.addColorStop(0, COL.sand0); sg.addColorStop(0.7, COL.sand1); sg.addColorStop(1, COL.sand2);
    g.fillStyle = sg; g.fillRect(P.cx - P.A, P.cy - P.B, 2 * P.A, 2 * P.B);
    // Rechenspuren (drei Ringe) und Körner
    g.strokeStyle = COL.rake; g.lineWidth = 3;
    for (const q of [110, 220, 330]) { g.beginPath(); g.roundRect(P.cx - P.A + q, P.cy - P.B + q, 2 * (P.A - q), 2 * (P.B - q), Math.max(30, P.R - q)); g.stroke(); }
    for (let i = 0; i < 420; i++) {
      const x = P.cx + (H(i, 71) - 0.5) * 2 * P.A, y = P.cy + (H(i, 72) - 0.5) * 2 * P.B;
      g.fillStyle = `rgba(${COL.grain},${(0.08 + 0.18 * H(i, 73)).toFixed(3)})`; g.beginPath(); g.arc(x, y, 1.5 + 3 * H(i, 74), 0, TAU); g.fill();
    }
    for (let i = 0; i < 18; i++) {                                         // ein paar Kiesel
      const x = P.cx + (H(i, 91) - 0.5) * 1.8 * P.A, y = P.cy + (H(i, 92) - 0.5) * 1.8 * P.B, q = 4 + 6 * H(i, 93);
      g.fillStyle = 'rgba(120,96,70,0.55)'; g.beginPath(); g.ellipse(x, y, q, q * 0.75, H(i, 94) * 3, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,245,220,0.35)'; g.beginPath(); g.ellipse(x - q * 0.25, y - q * 0.25, q * 0.4, q * 0.28, 0, 0, TAU); g.fill();
    }
    // Schatten der Mauer innen (Licht von oben links)
    g.save(); g.filter = 'blur(26px)'; g.strokeStyle = 'rgba(60,35,10,0.5)'; g.lineWidth = 70; g.translate(24, 30); pitPath(g, P, 24); g.stroke(); g.restore();
    g.restore();
    // Säulen und Pilze mit Schlagschatten
    const drop = (x, y, q) => { g.save(); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(50,28,6,0.5)'; g.beginPath(); g.arc(x + 14, y + 19, q, 0, TAU); g.fill(); g.restore(); };
    for (const [x, y, q] of P.pillars) {
      drop(x, y, q + 4);
      const pg = g.createRadialGradient(x - q * 0.35, y - q * 0.4, q * 0.1, x, y, q); pg.addColorStop(0, '#d9d4e4'); pg.addColorStop(1, '#6d6780');
      g.fillStyle = pg; g.strokeStyle = COL.wallLine; g.lineWidth = 6; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(43,38,54,0.5)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, q * 0.62, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(43,38,54,0.28)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = H(x, i) * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * q * 0.66, y + Math.sin(a) * q * 0.66); g.lineTo(x + Math.cos(a + 0.2) * q * 0.95, y + Math.sin(a + 0.2) * q * 0.95); g.stroke(); }
    }
    for (const [x, y, q] of P.bumpers) bumper(g, x, y, q, 0, drop);
    // Mauerkanten
    g.strokeStyle = COL.wallLine; g.lineWidth = 7; pitPath(g, P, 0); g.stroke(); pitPath(g, P, 34); g.stroke();
    return c;
  }
  /** Roter Prallpilz mit weißen Punkten; squash 0 bis 1 nach einem Stoß. */
  function bumper(g, x, y, q, squash, drop) {
    if (drop) drop(x, y, q + 2);
    const s = 1 + 0.18 * squash;
    const mg = g.createRadialGradient(x - q * 0.33, y - q * 0.4, 4, x, y, q * s); mg.addColorStop(0, '#ff6b5e'); mg.addColorStop(1, '#b81d24');
    g.fillStyle = mg; g.strokeStyle = '#5a0f14'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, q * s, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#fff6ea';
    for (const [dx, dy, p] of [[0, 0, 0.22], [-0.47, -0.22, 0.15], [0.42, -0.36, 0.14], [-0.22, 0.47, 0.14], [0.47, 0.33, 0.17]]) { g.beginPath(); g.arc(x + dx * q * s, y + dy * q * s, p * q, 0, TAU); g.fill(); }
  }

  // ------------------------------------------------------------------ Körper
  /** Punkte der sichtbaren Spur vom Kopf nach hinten bis zur Länge L: [{ x, y, s, u }] (s Bogenlänge, u unter dem Sand). */
  function bodyPts(el, L) {
    const out = [{ x: el.hx, y: el.hy, s: 0, u: el.dv === 2 ? 1 : 0 }];
    let px = el.hx, py = el.hy, s = 0;
    for (let i = 1; i <= el.NB && i <= el.bk; i++) {
      const j = (el.bk - i) % el.NB, x = el['bx' + j], y = el['by' + j], l = Math.hypot(x - px, y - py);
      if (s + l > L) {                                                       // letzter Punkt genau bei L
        const f = (L - s) / (l || 1); out.push({ x: px + (x - px) * f, y: py + (y - py) * f, s: L, u: el['bu' + j] });
        break;
      }
      s += l; out.push({ x, y, s, u: el['bu' + j] }); px = x; py = y;
    }
    return out;
  }
  /** Lage der Beule des i-ten Fangs (Bogenlänge): wandert in 0,9 s vom Hals nach hinten, dann gleichmäßig verteilt. */
  function bumpAt(z, i, t, L, n) {
    const age = t - z['ct' + i], slot = L * (0.22 + 0.62 * (i + 0.5) / Math.max(n, 3));
    return 50 + (slot - 50) * smooth(age / 0.9);
  }
  /** Halbe Breite des Körpers bei Bogenlänge s (Hals bis Schwanzspitze), mit Beulen. */
  function widthAt(s, L, bumps, r) {
    const f = s / Math.max(1, L);
    let w = 44 - 6 * f;
    if (f > 0.62) w *= Math.max(0.28, 1 - (f - 0.62) / 0.38 * 0.78);        // Schwanz läuft spitz aus
    if (s < 60) w = 44 + (60 - s) / 60 * 8;                                  // Hals geht in den Kopf über
    for (const b of bumps) { const q = (s - b) / (0.75 * r); w += 0.36 * r * Math.max(0, 1 - q * q); }
    return w;
  }

  /** Hinter den Murmeln: Wirbel, Kapseln, Löcher, Hügel, Körper. */
  function back(g, sim, P0) {
    const el = arenaEl(sim);
    if (!el) return;
    const t = sim.t, r = sim.r, z = sim.hunter, Pq = el.PIT;
    g.drawImage(P0.arenaC || (P0.arenaC = stage(sim, P0.px)), 0, 0, sim.W, sim.H);
    // Prallpilz federt nach einem Stoß (aus den Ereignissen: nur Bild)
    bumperSquash(g, sim, Pq);
    whirl(g, el, sim);
    capsules(g, el, sim);
    const L = el.len(z.n), pts = bodyPts(el, L);
    const bumps = [];
    for (let i = 0; i < z.n && i < 24; i++) if (z['ct' + i] >= 0 && t >= z['ct' + i]) bumps.push(bumpAt(z, i, t, L, z.n));
    // Löcher: Übergänge zwischen über und unter dem Sand
    for (let i = 1; i < pts.length; i++) if (pts[i].u !== pts[i - 1].u) hole(g, (pts[i].x + pts[i - 1].x) / 2, (pts[i].y + pts[i - 1].y) / 2, 1);
    if (el.dv === 1) hole(g, el.dsx, el.dsy, smooth((t - el.dt) / 0.2));
    // Hügel unter dem Sand
    mound(g, pts, el, t);
    body(g, pts, L, bumps, r, sim, z, el);
  }
  function arenaEl(sim) { return sim._arenaEl !== undefined ? sim._arenaEl : (sim._arenaEl = sim.stage.elements.find((q) => q.type === 'snakepit') || null); }

  function bumperSquash(g, sim, Pq) {
    const ev = sim.events, t = sim.t;
    for (const [x, y, q] of Pq.bumpers) {
      let k = 0;
      for (const e of ev) if (e && e.type === 'bumper' && t - e.t < 0.25 && t >= e.t && Math.hypot(e.wx - x, e.wy - y) < q + 2.2 * sim.r) k = Math.max(k, 1 - (t - e.t) / 0.25);
      if (k > 0) bumper(g, x, y, q, k, null);
    }
  }

  function hole(g, x, y, k) {
    if (k <= 0) return;
    const R = 50 * k;
    g.save();
    g.fillStyle = 'rgba(160,110,50,0.55)'; g.beginPath(); g.ellipse(x, y, R * 1.45, R * 1.3, 0, 0, TAU); g.fill();
    const hg = g.createRadialGradient(x + R * 0.1, y + R * 0.15, R * 0.1, x, y, R);
    hg.addColorStop(0, 'rgba(40,22,6,0.95)'); hg.addColorStop(1, 'rgba(90,55,18,0.85)');
    g.fillStyle = hg; g.beginPath(); g.ellipse(x, y, R, R * 0.9, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, R * 1.12, R * 1.0, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    g.restore();
  }
  /** Sandhügel entlang der Spur unter dem Sand, am Kopf am höchsten (wackelnde Kiesel aus Zeit und hash). */
  function mound(g, pts, el, t) {
    let any = false;
    for (const p of pts) if (p.u) { any = true; break; }
    if (!any) return;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, col] of [[64, 'rgba(110,70,25,0.35)'], [46, 'rgba(214,170,100,0.95)'], [20, COL.moundHi]]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      let on = false;
      for (const p of pts) {
        if (!p.u) { on = false; continue; }
        if (!on) { g.moveTo(p.x, p.y); on = true; } else g.lineTo(p.x, p.y);
      }
      g.stroke();
    }
    if (el.dv === 2) {                                                       // Kopf unter dem Sand: großer Hügel mit springenden Körnern
      const x = el.hx, y = el.hy;
      g.fillStyle = 'rgba(110,70,25,0.4)'; g.beginPath(); g.ellipse(x + 8, y + 10, 66, 58, 0, 0, TAU); g.fill();
      const mg = g.createRadialGradient(x - 18, y - 20, 6, x, y, 60); mg.addColorStop(0, '#fff0c8'); mg.addColorStop(1, '#c9974e');
      g.fillStyle = mg; g.beginPath(); g.ellipse(x, y, 58, 52, 0, 0, TAU); g.fill();
      for (let i = 0; i < 10; i++) {
        const ph = (t * 3.2 + H(i, 5)) % 1, a = H(i, 9) * TAU, d = 30 + 50 * ph;
        g.fillStyle = `rgba(170,120,60,${(0.8 * (1 - ph)).toFixed(3)})`; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d - 20 * Math.sin(Math.PI * ph), 4 + 3 * H(i, 2), 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  /** Körper: Schatten, dunkle Kante, Grün, Glanz, Rauten, Beulen mit durchschimmernden Murmeln. */
  function body(g, pts, L, bumps, r, sim, z, el) {
    const vis = [];
    let seg = [];
    for (let i = 0; i < pts.length; i++) { if (pts[i].u) { if (seg.length > 1) vis.push(seg); seg = []; } else seg.push(pts[i]); }
    if (seg.length > 1) vis.push(seg);
    // der Kopf selbst steht über dem Hals: Hals nur zeichnen, wenn er nicht unter dem Sand ist
    const draw = (grow, dx, dy, col, skipHead) => {
      g.strokeStyle = col; g.lineCap = 'round';
      for (const S of vis) for (let i = 1; i < S.length; i++) {
        const a = S[i - 1], b = S[i];
        if (skipHead && b.s < 30) continue;
        g.lineWidth = 2 * widthAt((a.s + b.s) / 2, L, bumps, r) + grow;
        g.beginPath(); g.moveTo(a.x + dx, a.y + dy); g.lineTo(b.x + dx, b.y + dy); g.stroke();
      }
    };
    g.save();
    draw(4, 14, 18, 'rgba(60,34,8,0.28)', false);
    draw(10, 0, 0, COL.bodyDark, false);
    draw(0, 0, 0, COL.body, false);
    // Bauchlicht oben links
    g.save(); g.globalAlpha = 0.9;
    for (const S of vis) for (let i = 1; i < S.length; i += 1) {
      const a = S[i - 1], b = S[i], w = widthAt((a.s + b.s) / 2, L, bumps, r);
      g.strokeStyle = COL.bodyHi; g.lineWidth = w * 0.8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a.x - w * 0.28, a.y - w * 0.32); g.lineTo(b.x - w * 0.28, b.y - w * 0.32); g.stroke();
    }
    g.restore();
    // Rauten auf dem Rücken, alle 70 Einheiten (fest auf der Spur: wandern mit dem Körper)
    const at = (s) => { for (let i = 1; i < pts.length; i++) if (pts[i].s >= s) { const a = pts[i - 1], b = pts[i], f = (s - a.s) / ((b.s - a.s) || 1); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, u: a.u || b.u, ang: Math.atan2(b.y - a.y, b.x - a.x) }; } return null; };
    for (let s = 90; s < L - 30; s += 70) {
      const p = at(s);
      if (!p || p.u) continue;
      const w = widthAt(s, L, [], r) * 0.95;
      g.save(); g.translate(p.x, p.y); g.rotate(p.ang);
      g.fillStyle = COL.diamond; g.strokeStyle = '#1e5a31'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(-w * 0.62, 0); g.lineTo(0, -w * 0.5); g.lineTo(w * 0.62, 0); g.lineTo(0, w * 0.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1e5a31'; g.beginPath(); g.arc(0, 0, w * 0.14, 0, TAU); g.fill(); g.restore();
    }
    // Beulen: die Gefressenen schimmern durch (Farbe, Gesicht blass, grün überhaucht)
    for (let i = 0; i < z.n && i < 24; i++) {
      if (z['ct' + i] < 0 || sim.t < z['ct' + i]) continue;
      const s = bumpAt(z, i, sim.t, L, z.n), p = at(s);
      if (!p || p.u) continue;
      const M = sim.roster[z['rid' + i]], q = r * 0.78;
      g.save(); g.globalAlpha = 0.55;
      A.marble(g, p.x, p.y, q, M.name, M.color, 0, { noShadow: true, cm: M.cm, mood: 'out', t: sim.t, id: z['rid' + i] });
      g.globalAlpha = 0.38; g.fillStyle = COL.body; g.beginPath(); g.arc(p.x, p.y, q * 1.02, 0, TAU); g.fill();
      g.globalAlpha = 0.6; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, q * 0.92, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
      g.restore();
    }
    g.restore();
  }

  // ------------------------------------------------------------------ Kopf (vor den Murmeln)
  function front(g, sim) {
    const el = arenaEl(sim);
    if (!el) return;
    const t = sim.t, r = sim.r, z = sim.hunter, D = el.CFG.dive;
    gulps(g, sim, z);
    // Kapsel-Wirkung an der Murmel (Schein, Ring mit Restzeit)
    const pl = el.plan(sim), C = el.CFG.caps;
    for (let c = 0; c < pl.caps.length; c++) {
      const ct = el['ct' + c];
      if (ct < 0 || t < ct) continue;
      const u = sim.runners.find((q) => q.rid === el['cr' + c]);
      if (!u || !u.pm.active || u.out) continue;
      const kind = pl.caps[c].kind, T = kind ? C.turbo.T : C.boost.T, w = t - ct;
      if (w < T + 0.25) A.capAura(g, u.pm, r, w, T, A.EVC[kind]);
    }
    // Kopf: beim Abtauchen sinkt er (kleiner, blasser), beim Auftauchen springt er heraus
    let k = 1, burst = -1;
    if (el.dv === 1) k = 1 - 0.75 * smooth((t - el.dt) / D.down);
    else if (el.dv === 2) k = 0;
    else if (el.dv === 3) { k = 0.25 + 0.75 * smooth((t - el.dt) / D.up); burst = t - el.dt; }
    else if (el.dn > 0 && el.dt >= 0 && t - el.dt < 0.5) burst = t - el.dt + D.up;
    if (burst >= 0 && burst < 0.85) sandBurst(g, el.hx, el.hy, burst, el.dn);
    if (el.dv === 1) dust(g, el.dsx, el.dsy, t - el.dt, el.dn + 40);
    if (k > 0) head(g, el, sim, k);
    // Sieg: Glitzerkreis um die Siegerin
    if (sim.winnerT >= 0) {
      const u = sim.runners.find((q) => q.rid === sim.winner);
      if (u) ringBurst(g, u.pm.x, u.pm.y, r, t - sim.winnerT);
    }
  }
  /** Die Gefressene verschwindet im Maul: schrumpft vom Ort des Bisses zum Kopf (0,22 s). */
  function gulps(g, sim, z) {
    const t = sim.t, r = sim.r;
    for (const q of sim.notes) {
      if (q.kind !== 'out' || t < q.t || t - q.t > 0.22) continue;
      const el = arenaEl(sim), f = (t - q.t) / 0.22, M = sim.roster[q.rid];
      const x = q.x + (el.hx + el.hdx * 30 - q.x) * f, y = q.y + (el.hy + el.hdy * 30 - q.y) * f;
      g.save(); g.globalAlpha = 1 - 0.6 * f;
      A.marble(g, x, y, r * (1 - 0.55 * f), M.name, M.color, 0, { cm: M.cm, mood: 'fear', t, id: q.rid, noShadow: true });
      g.restore();
    }
    void z;
  }
  function sandBurst(g, x, y, age, key) {
    const k = clamp(age / 0.85, 0, 1);
    g.save();
    g.globalAlpha = 1 - k;
    g.strokeStyle = 'rgba(255,236,190,0.9)'; g.lineWidth = 8 * (1 - k) + 2; g.beginPath(); g.arc(x, y, 50 + 110 * smooth(k), 0, TAU); g.stroke();
    for (let i = 0; i < 22; i++) {
      const a = H(i, key) * TAU, sp = 140 + 220 * H(key, i), d = 40 + sp * k, lift = 70 * Math.sin(Math.PI * k) * H(i + 3, key);
      g.fillStyle = i % 3 ? 'rgba(214,170,100,0.95)' : 'rgba(150,104,48,0.95)';
      g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d - lift, 4 + 5 * H(i, key + 9) * (1 - 0.5 * k), 0, TAU); g.fill();
    }
    g.restore();
  }
  function dust(g, x, y, age, key) { sandBurst(g, x, y, clamp(age * 0.8, 0, 0.84), key); }
  function ringBurst(g, x, y, r, age) {
    if (age < 0 || age > 1.6) return;
    const k = age / 1.6;
    g.save(); g.globalAlpha = 1 - k;
    for (let j = 0; j < 2; j++) { g.strokeStyle = j ? '#fff3c4' : '#ffd24a'; g.lineWidth = 6 - 3 * j; g.beginPath(); g.arc(x, y, r * (1.3 + 3 * smooth(k) + j * 0.5), 0, TAU); g.stroke(); }
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + 0.3, d = r * (1.5 + 3.4 * smooth(k));
      g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 6 * (1 - k) + 2, 0, TAU); g.fill();
    }
    g.restore();
  }

  /** Der Kopf: k Größe (Abtauchen), Maul offen je nach Nähe der Markierten, Augen folgen ihr, Zunge züngelt. */
  function head(g, el, sim, k) {
    const t = sim.t, r = sim.r, z = sim.hunter, d = 2 * r, x = el.hx, y = el.hy;
    const ang = Math.atan2(el.hdy, el.hdx);
    const mk = z.mark >= 0 ? sim.runners.find((u) => u.rid === z.mark && !u.out) : null;
    const strike = el.sk >= 0 ? sim.runners.find((u) => u.rid === el.sr) : null;
    const tgt = strike || mk;
    // Maul: auf, je näher die Markierte (ab 5 d), beim Biss ganz auf; nach dem Schlucken kurz zu (Kauen)
    let open = 0;
    if (tgt) { const l = Math.hypot(tgt.pm.x - x, tgt.pm.y - y); open = clamp(1 - (l - 1.2 * d) / (4 * d), 0, 1) * 0.85; }
    if (strike) open = Math.min(1, 0.85 + (t - el.sk) / el.CFG.head.strikeT * 0.15);
    const ate = z.lastT >= 0 && t - z.lastT < 0.35 ? (t - z.lastT) / 0.35 : -1;
    if (ate >= 0) open = Math.max(0, open * smooth(ate));
    const won = sim.winnerT >= 0, oops = el.ot >= 0 && t - el.ot < 0.8 ? (t - el.ot) / 0.8 : -1;
    // Blick: zur Beute (im Kopf-Rahmen), sonst geradeaus; nach dem Sieg satt
    let lx = 1, ly = 0;
    if (tgt) { const dx = tgt.pm.x - x, dy = tgt.pm.y - y, c = Math.cos(-ang), s = Math.sin(-ang), l = Math.hypot(dx, dy) || 1; lx = (dx * c - dy * s) / l; ly = (dx * s + dy * c) / l; }
    const S = 1.18 * k, shake = oops >= 0 ? Math.sin(oops * 40) * 6 * (1 - oops) : 0;
    g.save(); g.translate(x, y); g.rotate(ang + shake * 0.01); g.scale(S, S);
    // Schatten
    g.fillStyle = 'rgba(60,34,8,0.3)'; g.beginPath(); g.ellipse(14, 20, 92, 70, 0, 0, TAU); g.fill();
    // Zunge (züngelt, wenn das Maul zu ist; bei offenem Maul liegt sie drin)
    const fl = (t * 1.25 + el.nAte * 0.37) % 1;
    if (open < 0.2 && !won && fl < 0.32) {
      const e = Math.sin(Math.PI * fl / 0.32), L = 46 * e, wig = Math.sin(t * 50) * 5 * e;
      g.strokeStyle = COL.tongue; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(84, 0); g.lineTo(84 + L, wig); g.lineTo(84 + L + 18 * e, wig - 12 * e); g.moveTo(84 + L, wig); g.lineTo(84 + L + 18 * e, wig + 12 * e); g.stroke();
    }
    const a = open * 0.62;                                                     // halber Öffnungswinkel der Kiefer
    // Maul innen (zwischen den Kiefern)
    if (open > 0.02) {
      g.fillStyle = COL.mouth; g.beginPath(); g.moveTo(-6, 0);
      g.lineTo(-6 + Math.cos(-a) * 104, Math.sin(-a) * 104); g.quadraticCurveTo(110, 0, -6 + Math.cos(a) * 104, Math.sin(a) * 104); g.closePath(); g.fill();
      g.fillStyle = '#c23a52'; g.beginPath(); g.ellipse(46, 0, 40 * open, 16 * open, 0, 0, TAU); g.fill();       // Zunge drin
    }
    // Kiefer: obere und untere Hälfte des Kopfs, je um a gedreht (Drehpunkt hinten)
    for (const sg of [-1, 1]) {
      g.save(); g.translate(-6, 0); g.rotate(sg * a); g.translate(6, 0);
      jaw(g, sg, open);
      g.restore();
    }
    // Schädel oben (Augen, Brauen) auf dem oberen Kiefer? Augen bleiben am Kopf (hinten), damit der Blick ruhig ist
    eyes(g, lx, ly, open, won, oops >= 0, t, el);
    g.restore();
  }
  /** Eine Kieferhälfte (sg −1 oben im Kopf-Rahmen, +1 unten): grüne Form mit Kante, Glanz, Nasenloch. */
  function jaw(g, sg, open) {
    g.beginPath();
    g.moveTo(-74, 0);
    g.quadraticCurveTo(-86, sg * 56, -58, sg * 66);
    g.bezierCurveTo(-6, sg * 88, 66, sg * 70, 100, sg * 22);
    g.quadraticCurveTo(110, sg * 6, 108, 0);
    g.closePath();
    g.fillStyle = COL.head; g.fill();
    g.lineWidth = 7; g.strokeStyle = COL.bodyDark; g.lineJoin = 'round'; g.stroke();
    g.save(); g.clip();
    g.fillStyle = 'rgba(190,255,170,0.22)'; g.beginPath(); g.ellipse(4, sg * 40, 80, 22, 0, 0, TAU); g.fill();
    g.fillStyle = COL.diamond; g.beginPath(); g.moveTo(-60, 0); g.lineTo(-26, sg * 20); g.lineTo(8, 0); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = COL.bodyDark; g.beginPath(); g.ellipse(88, sg * 11, 4.5, 3.2, 0.3 * sg, 0, TAU); g.fill();     // Nasenloch
    if (open > 0.05) {                                                       // zwei runde Fangzähne zur Mitte hin
      g.fillStyle = COL.fang; g.strokeStyle = 'rgba(60,20,20,0.5)'; g.lineWidth = 2;
      for (const fx of [84, 56]) { g.beginPath(); g.moveTo(fx - 8, sg * 2); g.quadraticCurveTo(fx, -sg * 20, fx + 8, sg * 2); g.closePath(); g.fill(); g.stroke(); }
    }
    // Mundwinkel-Linie (zu: ein Lächeln)
    if (open < 0.05) { g.strokeStyle = COL.bodyDark; g.lineWidth = 4; g.beginPath(); g.moveTo(108, 0); g.quadraticCurveTo(60, sg * 4, 30, sg * 16); g.stroke(); }
  }
  function eyes(g, lx, ly, open, won, oops, t, el) {
    const blink = ((t * 0.37 + el.dn * 0.21) % 1) > 0.965;
    for (const sg of [-1, 1]) {
      const ex = 22, ey = sg * 40;
      // Augenwulst
      g.fillStyle = COL.head; g.strokeStyle = COL.bodyDark; g.lineWidth = 6;
      g.beginPath(); g.ellipse(ex, ey, 30, 26, 0, 0, TAU); g.fill(); g.stroke();
      if (won || blink) {                                                     // satt: Augen zu, zufriedener Bogen
        g.strokeStyle = COL.bodyDark; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.arc(ex, ey + sg * (won ? -4 : 0), 15, won ? 0.2 : 0, won ? Math.PI - 0.2 : Math.PI); g.stroke();
        continue;
      }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 24, 21, 0, 0, TAU); g.fill();
      g.fillStyle = COL.iris; g.beginPath(); g.arc(ex + lx * 8, ey + ly * 7, 15, 0, TAU); g.fill();
      g.strokeStyle = '#c98a10'; g.lineWidth = 2; g.stroke();
      g.fillStyle = COL.pupil; g.beginPath(); g.ellipse(ex + lx * 11, ey + ly * 9, oops ? 6 : 4.5, oops ? 7 : 12, 0, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + lx * 8 - 5, ey + ly * 7 - 6, 4, 0, TAU); g.fill();
      // Braue: böse (innen tief) beim Jagen, hoch bei OOPS
      const angry = clamp(0.35 + open, 0, 1), up = oops ? -10 : 0;
      g.strokeStyle = COL.bodyDark; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - 22, ey + sg * (30 + up * 0.3)); g.lineTo(ex + 24, ey + sg * (22 - 14 * angry + up)); g.stroke();
    }
  }

  // ------------------------------------------------------------------ Wirbel und Kapseln
  function whirl(g, el, sim) {
    if (el.wa < 0) return;
    const W = el.CFG.whirl, t = sim.t, age = t - el.wa, end = W.warn + W.life;
    if (age < 0 || age > end + 0.5) return;
    const R = W.R * 2 * sim.r, k = age < W.warn ? age / W.warn : age > end ? 1 - (age - end) / 0.5 : 1, x = el.wx, y = el.wy;
    g.save();
    // dunkler Trichter
    const tg = g.createRadialGradient(x, y, 4, x, y, R);
    tg.addColorStop(0, `rgba(120,78,30,${(0.55 * k).toFixed(3)})`); tg.addColorStop(0.7, `rgba(170,120,60,${(0.3 * k).toFixed(3)})`); tg.addColorStop(1, 'rgba(200,150,80,0)');
    g.fillStyle = tg; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    // Spiralarme drehen sich (Vorwarnung: gestrichelter Kreis blinkt)
    if (age < W.warn) {
      g.setLineDash([16, 12]); g.lineDashOffset = -age * 80; g.strokeStyle = `rgba(110,60,20,${(0.5 + 0.4 * Math.sin(age * 30)).toFixed(3)})`; g.lineWidth = 5;
      g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.setLineDash([]);
    }
    g.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) {
      g.strokeStyle = `rgba(${arm % 2 ? '255,240,205' : '120,78,30'},${(0.75 * k).toFixed(3)})`; g.lineWidth = arm % 2 ? 5 : 7;
      g.beginPath();
      for (let i = 0; i <= 28; i++) {
        const f = i / 28, a = arm * TAU / 4 + t * 5.5 + f * 4.2, q = R * (0.08 + 0.92 * f);
        const px = x + Math.cos(a) * q, py = y + Math.sin(a) * q;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.stroke();
    }
    g.restore();
  }
  function capsules(g, el, sim) {
    const pl = el.plan(sim), t = sim.t, R = sim.r * 0.9;
    for (let c = 0; c < pl.caps.length; c++) {
      const q = pl.caps[c], ca = el['ca' + c], ct = el['ct' + c];
      if (ct >= 0 && t >= ct) {
        // aufgenommen: fliegt in 0,16 s in die Murmel
        const w = t - ct;
        if (w > 0.16) continue;
        const u = sim.runners.find((p) => p.rid === el['cr' + c]);
        if (!u) continue;
        const f = w / 0.16, x = q.x + (u.pm.x - q.x) * f, y = q.y + (u.pm.y - q.y) * f;
        g.save(); g.globalAlpha = 1 - f; A.lavaCapsule(g, x, y, R * (1 - 0.6 * f), t, q.kind, 1, true, 1); g.restore();
        continue;
      }
      // Schatten auf dem Sand
      g.fillStyle = 'rgba(80,45,5,0.28)'; g.beginPath(); g.ellipse(q.x + 8, q.y + 12, R * 0.9, R * 0.7, 0, 0, TAU); g.fill();
      A.lavaCapsule(g, q.x, q.y, R, t, q.kind, 1, ca >= 0 && t >= ca, ca >= 0 ? t - ca : 0);
    }
  }

  /** Blick und Stimmung einer Murmel: schaut zum Kopf, wenn er nah ist; Angst ganz nah. */
  function mood(sim, u) {
    const el = arenaEl(sim);
    if (!el || el.dv === 2) return null;
    const dx = el.hx - u.pm.x, dy = el.hy - u.pm.y, l = Math.hypot(dx, dy) || 1, d = 2 * sim.r;
    if (l > 7 * d) return null;
    return { look: [dx / l, dy / l], fear: l < 3.2 * d };
  }

  EBS.KnockoutArenaArt = { install, stage, back, front, mood, bodyPts, COL };
})(typeof window !== 'undefined' ? window : globalThis);
