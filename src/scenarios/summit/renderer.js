/* 8 Animals, 1 Mountain · Zusammensetzung des Bildes: 3D-Bühne, darüber Rangliste, Höhenleiste und Meldungen. */
(function () {
'use strict';
const M = EBS.Summit, T0 = 40;
class Painter {
  constructor(sim, k = 1, stage = null) { this.sim = sim; this.stage = stage || new M.Stage(1920, 1080, k); this.faces = this.stage.faces || (this.stage.faces = M.ANIMALS.map((_, i) => Object.fromEntries(['calm', 'cheer', 'panic'].map((m) => [m, this.stage.portrait(i, m)])))); }
  paint(g) {
    const { sim, stage, faces } = this, O = M.overlay, r = sim.race, shot = M.direct(sim), t = shot.t, intro = sim.part === 'intro', c = stage.draw(r, t, { cam: shot.cam, now: T0 + (intro && sim.shot === 3 ? sim.u - M.INTRO : t), lineup: shot.lineup, hz: shot.name === 'rise' ? 0.3 : undefined }), sh = intro && sim.shot === 3 ? 0 : this.shake(r, t); stage.view.lastCam = stage.S.cam;
    g.save(); if (sh) { g.translate(960 + sh * Math.sin(t * 83), 540 + sh * Math.cos(t * 71)); g.scale(1.016, 1.016); g.translate(-960, -540); } g.drawImage(c, 0, 0, 1920, 1080); g.restore(); if (intro) { O.intro(g, sim, faces); return; }
    const won = t >= r.wonAt, out = won ? 1 - (t - r.wonAt) / 0.5 : 1; O.says(g, sim, stage.view, stage.S.cam); O.names(g, sim, stage.view, shot, stage.A); O.ranking(g, r, t, faces, Math.min(t / 0.6, out), stage.A.filter((q) => q.rank < 4 && q.dx !== undefined).map((q) => stage.view.project(stage.S.cam, q.dx, q.dy + 1.1, q.dz))); O.gauge(g, r, t, faces, Math.min(t / 0.6, out)); if (won) O.winner(g, sim, faces); else { O.messages(g, sim); O.go(g, sim); }
  }
  /** Beben: Magenknurren, Steinschlag, Lawine, Nieser, Schluckauf. */
  shake(r, t) { const e = r.active(t); if (!e) return 0; const a = t - e.t0, hit = (x, d, k) => (a >= x && a < x + d ? k * (1 - (a - x) / d) : 0); switch (e.kind) { case 'quake': return 9 * Math.min(1, a * 2) * Math.max(0, 1 - a / 4.6); case 'toad': return Math.max(hit(1.08, 0.4, 9), hit(M.BURP, 0.7, 7)); case 'flood': return a > 1.9 && a < 8 ? 2.5 : 0; case 'storm': return hit(M.BOLT, 0.5, 14); case 'rocks': return a > 1.6 && a < 11 ? 2 : 0; case 'yeti': return a > M.SLIDE - 0.5 && a < 20 ? 5 * Math.min(1, (20 - a) / 3) : hit(M.ROAR, 1.4, 6); case 'wake': return a < 1.4 ? 6 * a : Math.max(a > 5.5 && a < M.SNEEZE ? 2.5 * (a - 5.5) / 2.7 : 0, hit(M.SNEEZE, 0.9, 20)); case 'hiccup': return hit(0.9, 0.5, 13); default: return 0; } }
  dispose() { this.stage.dispose(); }
}
M.Painter = Painter;
M.makeRenderer = (ctx) => { class SummitRenderer extends EBS.CanvasScene { constructor(c) { super(c); this.p = new Painter(c.sim, this.scale); } paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#0f1626'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); } destroy() { this.p.dispose(); super.destroy(); } } return new SummitRenderer(ctx); };
})();
