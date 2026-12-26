/* Marble Knockout · WHO LIGHTS THE TREE?, Zeichnung (levels/xmastree.js, 25.12.2026).
 *
 * Ein dunkler Riesenbaum auf dem verschneiten Marktplatz: Zweige mit Schnee als Bahnen, eine Lichterkette je Ast.
 * Lampen leuchten in der Farbe der Murmel, die zuerst vorbeikam, kaputte funken. Ab dem Sieg läuft eine Lichtwelle vom
 * Schalter bis zum Stern, während die Kamera zurückfährt. Liest nur Zustand und Zeit (Seek-Regel); Kosmetik über A.hash.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TAU = Math.PI * 2, OUT = '#0c1f26';
  const COL = { gold: '#ffd34d', zap: '#fff27a', bad: '#ff5648' };
  const WAVE = { wait: 0.3, T: 1.7 };                                      // Lichtwelle: Beginn nach dem Sieg, Dauer
  let A = null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const fade = (t, a, hold, b) => (t < 0 ? 0 : t < a ? t / a : t < a + hold ? 1 : Math.max(0, 1 - (t - a - hold) / b));
  const H = (a, b) => A.hash(a, b);
  const mix = (a, b, k) => { const p = (s, i) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(',')})`; };
  /** Wie hell ist es an der Höhe y (0 dunkel, 1 an)? Die Welle läuft von unten nach oben. */
  function litAt(sim, y) {
    if (sim.winnerT < 0) return 0; const { TREE } = EBS.KnockoutXmasTree, a = (sim.t - sim.winnerT - WAVE.wait) / WAVE.T; if (a <= 0) return 0;
    return clamp((a * 1.12 - (TREE.base - y) / (TREE.base - TREE.top)) / 0.07, 0, 1);
  }

  function shape(g, fill, w, draw) { g.beginPath(); draw(g); g.lineWidth = w; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill(); }
  function line(g, pts, w, col, rim = 6) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [ww, c] of rim ? [[w + rim, OUT], [w, col]] : [[w, col]]) { g.lineWidth = ww; g.strokeStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  }
  function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, A.mixA(col, '#ffffff', 0.25, a)); q.addColorStop(0.35, A.mixA(col, '#ffffff', 0, a * 0.45)); q.addColorStop(1, A.mixA(col, '#ffffff', 0, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function starPath(q, x, y, R, rot = 0) { for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * TAU / 10, r = i % 2 ? R * 0.46 : R; q[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } q.closePath(); }

  function install(art) {
    if (A) return;
    A = art;
    const B = A.LOOKS.snowday;
    A.LOOKS.bigtree = {
      S: { ...B.S, vignette: 'rgba(0,10,20,0.45)', marbleShadow: 'rgba(0,15,15,0.5)', track: { ...B.S.track, shadow: 'rgba(0,12,12,0.55)' } },
      depth: [[0, '#0b2138'], [0.6, '#123650'], [1, '#1d4a5e']], gold: 0, outline: B.outline, eyes: true,
      far(g, v, t) {
        for (let r = Math.floor(v.y0 / 110); r * 110 < v.y1; r++) for (let c = Math.floor(v.x0 / 110); c * 110 < v.x1; c++) {
          const h = H(c * 13 + 1, r * 31 + 7); if (h > 0.5) continue;
          g.fillStyle = `rgba(230,245,255,${(0.3 + 0.5 * Math.abs(Math.sin(t * (0.5 + h) + h * 50))).toFixed(2)})`; g.beginPath(); g.arc((c + H(c, r)) * 110, (r + H(r, c + 7)) * 110, 1.2 + 2 * H(c + 4, r), 0, TAU); g.fill();
        }
      },
      mid() {},
      track(g, pts, T, kind) {
        if (kind !== 'wall') { B.track(g, pts, T, kind); return; }
        // Rand: Tannengirlande
        for (let i = 1; i < pts.length; i++) {
          const [ax, a0] = pts[i - 1], [bx, by] = pts[i], ay = i === 1 ? a0 + 190 : a0,      // oben kürzer als die Wand, damit der Stern frei steht
            L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 15), dx = (bx - ax) / L, dy = (by - ay) / L;
          line(g, [ax, ay, bx, by], T * 0.7, '#1d5a3c', 6); g.lineCap = 'round'; g.lineWidth = 6;
          for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const x = ax + dx * k * 15, y = ay + dy * k * 15, w = 15 + 7 * H(k, i + s); g.strokeStyle = (k + s) % 3 ? '#2b7a4e' : '#3a9560'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dy * s * w, y + 9 + dx * s * w); g.stroke(); }
        }
      },
      peg: B.peg,
    };
    A.LOOKS.bigtreeHoch = A.LOOKS.bigtree;
  }

  // ------------------------------------------------------------------ Baum und Marktplatz (hinter den Murmeln)
  function town(g, X, lit, col) {
    const y = X.TREE.base;
    for (let i = -9; i < 13; i++) {
      const x = i * 175 + 40 * H(i, 3), w = 150 + 40 * H(i, 5), h = 210 + 190 * H(i, 7); if (Math.abs(x + w / 2 - X.C) < 210) continue;
      shape(g, ['#27405c', '#31385c', '#254a55'][Math.abs(i) % 3], 7, (q) => q.rect(x, y - h, w, h + 20));
      shape(g, '#dcecff', 7, (q) => { q.moveTo(x - 18, y - h); q.lineTo(x + w / 2, y - h - 95); q.lineTo(x + w + 18, y - h); q.closePath(); });
      for (let r = 0; r * 74 < h - 70; r++) for (const c of [0.28, 0.72]) { g.fillStyle = H(i * 3 + r, c * 100) < 0.7 ? '#ffcf78' : '#1a2a40'; g.fillRect(x + w * c - 18, y - h + 32 + r * 74, 36, 44); }
    }
    const s = g.createLinearGradient(0, y - 20, 0, y + 500); s.addColorStop(0, '#e6f2ff'); s.addColorStop(1, '#8fb0cf'); g.fillStyle = s; g.beginPath(); g.moveTo(-3000, y + 1500);
    for (let x = -3000; x <= 4100; x += 50) g.lineTo(x, y - 6 + 14 * Math.sin(x / 190)); g.lineTo(4100, y + 1500); g.closePath(); g.fill();
    if (lit > 0) { g.save(); g.translate(X.C, y + 70); g.scale(1, 0.22); glow(g, 0, 0, 1500, col, 0.6 * lit); g.restore(); }
  }
  function tiers(g, sim, v, X) {
    const R = X.RAMPS;
    for (let i = R.length - 1; i >= 0; i--) {
      const q = R[i], w = q.half + 190 + 78 * i, y1 = q.yb + 155, y0 = q.ya - (i ? 470 : 640); if (y0 > v.y1 || y1 + 60 < v.y0) continue;
      const k = litAt(sim, q.yb), gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, mix(i % 2 ? '#0d3a30' : '#0f4034', '#145c3a', k)); gr.addColorStop(1, mix(i % 2 ? '#15503f' : '#175643', '#1f7d4b', k));
      shape(g, gr, 9, (c) => {
        c.moveTo(X.C, y0); c.quadraticCurveTo(X.C - w * 0.52, (y0 + y1) / 2 + 40, X.C - w, y1 - 34);
        const n = 11 + i; for (let j = 0; j < n; j++) { const x = X.C - w + 2 * w * (j + 1) / n; c.quadraticCurveTo(x - w / n, y1 + 46 - 16 * (j % 2), x, y1 - 34 + 30 * Math.sin((j + 1) / n * Math.PI)); }
        c.quadraticCurveTo(X.C + w * 0.52, (y0 + y1) / 2 + 40, X.C, y0); c.closePath();
      });
      // Nadeln
      g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = mix('#1d6650', '#379c62', k); g.beginPath();
      for (let j = 0; j < 90 + 14 * i; j++) { const f = 0.12 + 0.82 * H(j, i * 7 + 1), y = y0 + (y1 - y0) * f, x = X.C + (2 * H(i * 5 + 2, j) - 1) * w * f * 0.84, s = 13 + 12 * H(j, i); g.moveTo(x - s, y + s * 0.6); g.lineTo(x, y); g.lineTo(x + s, y + s * 0.6); } g.stroke();
    }
  }
  function star(g, sim, X) {
    const x = X.C, y = X.TREE.top, k = litAt(sim, y + 60), t = sim.t, R = 92 * (1 + 0.5 * k + 0.05 * k * Math.sin(t * 9));
    if (k > 0) { glow(g, x, y, 900 * k, '#ffe27a', 0.75 * k); g.save(); g.translate(x, y); g.rotate(t * 0.35); g.fillStyle = `rgba(255,238,160,${0.3 * k})`; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -520 * k); g.lineTo(14, 0); g.fill(); } g.restore(); }
    line(g, [x, y + 60, x, y + 140], 16, '#6b4a2c'); shape(g, mix('#6f7f8a', '#ffe27a', k), 9, (q) => starPath(q, x, y, R)); g.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * k})`; g.beginPath(); starPath(g, x - 6, y - 6, R * 0.5); g.fill();
  }
  function lamps(g, sim, v, X, el) {
    const t = sim.t, z = sim.cam.z, big = 1 + 0.75 * (1 / z - 1), pl = el.plan(sim), won = sim.winner >= 0 ? sim.roster[sim.winner].color : '#ffffff';
    for (const q of X.RAMPS) { if (q.ya > v.y1 + 60 || q.yb < v.y0 - 60) continue; g.strokeStyle = '#0a241d'; g.lineWidth = 4; g.beginPath(); const x0 = Math.min(q.xa, q.xb), x1 = Math.max(q.xa, q.xb); for (let x = x0; x <= x1; x += 14) g[x > x0 ? 'lineTo' : 'moveTo'](x, q.at(x) + 24 + 7 * Math.abs(Math.sin((x - x0) / 36))); g.stroke(); }
    X.LAMPS.forEach((L, k) => {
      const y = L.y + 40; if (y < v.y0 - 80 || y > v.y1 + 80) return;
      const lit = litAt(sim, y), rid = el['br' + k], age = rid >= 0 ? t - el['bt' + k] : 0, broken = pl.at[L.i] === k, off = broken && el['zr' + L.i] >= 0 && !lit;
      const col = lit ? (k % 3 === 1 ? '#fff0b0' : won) : rid >= 0 ? sim.roster[rid].color : '#5b6d72', on = lit || (rid >= 0 && !broken), r = (12 + (on && !lit ? 7 * Math.max(0, 1 - age / 0.25) : 0)) * (lit ? big : 1);
      if (on) glow(g, L.x, y, r * (lit ? 5 : 3.6), col, lit ? 0.75 * lit : 0.75);
      shape(g, '#c9a24a', 4, (c) => c.roundRect(L.x - 6, y - 19, 12, 11, 3)); shape(g, off ? '#1b1b20' : broken && !lit ? '#fff6c0' : on ? A.mixA(col, '#ffffff', 0.3) : col, 4, (c) => c.ellipse(L.x, y + 2, r * 0.82, r * 1.12, 0, 0, TAU));
    });
    // Zusätzliche Lichter im ganzen Baum, nur in der Lichtwelle
    if (sim.winnerT >= 0) for (const q of X.RAMPS) for (let j = 0; j < 15 + 2 * q.i; j++) {
      const f = H(j, q.i + 40), y = q.ya - 330 + 560 * f, lit = litAt(sim, y); if (!lit) continue; const w = (q.half + 150 + 78 * q.i) * (0.48 + 0.48 * f), x = X.C + (2 * H(q.i + 9, j * 3) - 1) * w, tw = 0.6 + 0.4 * Math.sin(t * 5 + j * 2.1), col = j % 3 ? won : '#fff0b0';
      glow(g, x, y, 78 * big * tw, col, 0.9 * lit); g.fillStyle = A.mixA(col, '#ffffff', 0.3); g.beginPath(); g.arc(x, y, 11 * big, 0, TAU); g.fill();
    }
  }
  /** Schalter am Ziel: Kasten mit großem Hebel; klappt beim Sieg um. */
  function lever(g, sim, X) {
    const q = X.LAST, x = X.FX + q.dir * 62, y = q.at(x) - 12, on = sim.winnerT >= 0 ? smooth((sim.t - sim.winnerT) / 0.16) : 0, a = q.dir * (-0.75 + 1.5 * on), t = sim.t;
    if (!on) glow(g, x, y - 90, 170 + 14 * Math.sin(t * 6), COL.gold, 0.55); else glow(g, x, y - 90, 300, '#ffffff', 0.7 * Math.max(0.25, 1 - (t - sim.winnerT) / 0.8));
    line(g, [x, y + 20, x, y + 180, X.C, y + 260], 10, '#22282e', 4);
    shape(g, '#e8b931', 7, (c) => c.roundRect(x - 58, y - 134, 116, 128, 14)); for (let i = 0; i < 4; i++) { g.fillStyle = '#23262c'; g.beginPath(); g.moveTo(x - 50 + i * 28, y - 14); g.lineTo(x - 36 + i * 28, y - 32); g.lineTo(x - 22 + i * 28, y - 32); g.lineTo(x - 36 + i * 28, y - 14); g.fill(); }
    A.text(g, on > 0.5 ? 'ON' : 'OFF', x, y - 44, 38, { align: 'center', weight: 900, spacing: 1, color: on > 0.5 ? '#14853c' : '#b3202a' });
    const px = x, py = y - 98, tx = px + Math.sin(a) * 104, ty = py - Math.cos(a) * 104; line(g, [px, py, tx, ty], 15, '#dfe6ee', 7); shape(g, on > 0.5 ? '#43e67e' : '#ff3b30', 7, (c) => c.arc(tx, ty, 24, 0, TAU)); shape(g, '#5b636e', 5, (c) => c.arc(px, py, 15, 0, TAU));
    if (sim.winnerT < 0) { const bob = 9 * Math.sin(t * 6), ax = x, ay = y - 268 + bob; shape(g, COL.gold, 6, (p) => { p.moveTo(ax - 15, ay - 46); p.lineTo(ax + 15, ay - 46); p.lineTo(ax + 15, ay); p.lineTo(ax + 38, ay); p.lineTo(ax, ay + 40); p.lineTo(ax - 38, ay); p.lineTo(ax - 15, ay); p.closePath(); }); }
  }
  function back(g, sim, v) {
    const X = EBS.KnockoutXmasTree, el = sim.stage.elements.find((e) => e.type === 'bulbs'), col = sim.winner >= 0 ? sim.roster[sim.winner].color : '#ffffff', lit = litAt(sim, X.TREE.base - 400); g.save();
    if (v.y1 > X.TREE.base - 520) town(g, X, lit, col);
    if (v.y1 > X.LAST.yb) shape(g, '#5a3a24', 9, (q) => { q.moveTo(X.C - 70, X.LAST.ya); q.lineTo(X.C - 95, X.TREE.base + 26); q.lineTo(X.C + 95, X.TREE.base + 26); q.lineTo(X.C + 70, X.LAST.ya); q.closePath(); });
    if (lit) glow(g, X.C, (X.TREE.top + X.TREE.base) / 2 + 500, 2100, col, 0.4 * lit);
    if (v.y0 < X.TREE.top + 400) star(g, sim, X); tiers(g, sim, v, X); if (v.y0 < X.TREE.top + 400) star(g, sim, X);
    lamps(g, sim, v, X, el); if (v.y1 > X.LAST.ya - 200) lever(g, sim, X);
    g.restore();
  }

  // ------------------------------------------------------------------ vor den Murmeln: Funken, Schläge, Schnee
  function bolt(g, x0, y0, x1, y1, k, w) { const p = [x0, y0]; for (let i = 1; i < 6; i++) p.push(x0 + (x1 - x0) * i / 6 + 26 * (H(k, i) - 0.5), y0 + (y1 - y0) * i / 6 + 26 * (H(i, k + 3) - 0.5)); p.push(x1, y1); line(g, p, w + 6, 'rgba(120,200,255,0.55)', 0); line(g, p, w, '#fffde0', 0); }
  function front(g, sim) {
    const X = EBS.KnockoutXmasTree, el = sim.stage.elements.find((e) => e.type === 'bulbs'), t = sim.t, v0 = sim.cam.y - 1000, v1 = sim.cam.y + 1000, pl = el.plan(sim), r = sim.r; g.save();
    for (const i of X.ZAP.on) {
      const L = X.LAMPS[pl.at[i]], y = L.y + 40; if (y < v0 || y > v1) continue; const f = Math.floor(t * 16);
      if (el['zr' + i] < 0) {
        if (sim.winnerT >= 0) continue; glow(g, L.x, y - 20, 95 + 25 * H(f, i), COL.zap, 0.7);
        for (let j = 0; j < 3; j++) if (H(f, i * 5 + j) < 0.7) { const a = -Math.PI * (0.1 + 0.8 * H(f + 1, i + j)); bolt(g, L.x, y - 6, L.x + Math.cos(a) * 74, y - 14 + Math.sin(a) * 74, f + j, 4); }
        continue;
      }
      const a = t - el['zt' + i], u = sim.runners.find((q) => q.rid === el['zr' + i]);
      if (a < 0.55 && u.pm.active) {
        const m = u.pm; if (a < 0.16) { bolt(g, L.x, y - 8, m.x, m.y, f, 8); glow(g, L.x, y - 30, 230, '#ffffff', 0.9 * (1 - a / 0.16)); }
        g.globalAlpha = 1 - a / 0.55; for (let j = 0; j < 6; j++) { const an = TAU * (j + H(f, j)) / 6; bolt(g, m.x + Math.cos(an) * r * 0.9, m.y + Math.sin(an) * r * 0.9, m.x + Math.cos(an) * r * 2.1, m.y + Math.sin(an) * r * 2.1, f + j, 3); } g.globalAlpha = 1;
      }
      if (a < 1.6) for (let j = 0; j < 5; j++) { const p = (a - j * 0.12) / 1.2; if (p < 0 || p > 1) continue; g.fillStyle = `rgba(190,205,210,${(0.4 * (1 - p)).toFixed(2)})`; g.beginPath(); g.arc(L.x + 16 * Math.sin(p * 5 + j), y - 20 - 100 * p, 9 + 16 * p, 0, TAU); g.fill(); }
    }
    // Schnee im Bild, über die Zeit
    const z = sim.cam.z, hw = sim.W / 2 / z, hh = sim.H / 2 / z; g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 46; i++) { const p = (t * (0.05 + 0.06 * H(i, 2)) + H(i, 5)) % 1; g.beginPath(); g.arc(sim.cam.x - hw + 2 * hw * H(i, 8) + 26 / z * Math.sin(t * 0.8 + i), sim.cam.y - hh + 2 * hh * p, (2 + 3.4 * H(i, 1)) / z, 0, TAU); g.fill(); }
    g.restore();
  }

  // ------------------------------------------------------------------ Texte
  function overlay(P, g) { g.save(); try { texts(P, g); } finally { g.restore(); } }
  function texts(P, g) {
    const sim = P.sim, W = sim.W, Hh = sim.H, cam = sim.cam, t = sim.t, SF = EBS.KnockoutHunt.SAFE, sw = W - SF.right;
    if (t < 2.7) {
      const k = fade(t + 0.01, 0.01, 2.2, 0.4);
      A.text(g, 'WHO LIGHTS', W / 2, 270, 136, { align: 'center', weight: 900, spacing: 2, outline: true, color: '#ffffff', alpha: k });
      A.text(g, 'THE TREE?', W / 2, 396, 136, { align: 'center', weight: 900, spacing: 2, outline: true, color: '#ffe27a', alpha: k });
    }
    const win = sim.winnerT >= 0 ? Math.max(0, 1 - (t - sim.winnerT) / 0.25) : 1, q = sim.notes.filter((n) => n.what === 'ZAPPED' && t >= n.t && t - n.t < 1.6).pop();
    if (q) { const a = fade(t - q.t, 0.1, 1.05, 0.4) * win; if (a > 0) P.outTag(g, sim.roster[q.rid], 'ZAPPED!', W / 2 + q.x - cam.x, clamp(Hh / 2 + q.y - cam.y + 190, t < 2.9 ? 640 : 420, Hh - SF.bottom - 20), a, false, COL.zap); }
    if (sim.winnerT >= 0 && sim.winner >= 0) {
      const a = t - sim.winnerT, k = fade(a, 0.15, 99, 0.3), pop = 1 + 0.3 * Math.max(0, 1 - a / 0.25);
      A.text(g, sim.roster[sim.winner].name, W / 2, 1400, 150 * pop, { align: 'center', weight: 900, spacing: 3, outline: true, alpha: k, color: '#ffffff', max: W * 0.86 });
      A.text(g, 'LIGHTS THE TREE!', W / 2, 1494, 88, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: k, color: '#ffe27a', max: sw * 0.96 });
    }
  }
  EBS.KnockoutXmasTreeArt = { install, back, front, overlay };
})(typeof window !== 'undefined' ? window : globalThis);
