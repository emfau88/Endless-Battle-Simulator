/* Beach vs Desert · Zusammensetzung des Bildes: 3D-Bühne, darüber Anzeige und Karten. */
(function () {
'use strict';
const B = EBS.BuildOff;
class Painter {
  constructor(sim, k = 1) {
    this.sim = sim; this.k = k; this.stage = new B.Stage(1920, 1080, k); this.half = document.createElement('canvas'); this.half.width = Math.round(960 * k); this.half.height = Math.round(1080 * k); this.hg = this.half.getContext('2d');
    this.faces = [0, 1].map((t) => Object.fromEntries(['calm', 'cheer', 'panic', 'laugh', 'sad'].map((m) => [m, this.stage.portrait(t, m)])));
  }
  paint(g) {
    const { sim, stage } = this, O = B.overlay, r = sim.view, shot = B.direct(sim), idle = sim.part === 'intro' && sim.shot === 3, o = { day: B.dayAt(r.t), now: idle ? sim.u - B.INTRO : r.t };
    if (shot.cams.length > 1) {
      // Geteiltes Finale: linke Hälfte Strand, rechte Hälfte Wüste, jeweils die Bildmitte.
      const c = stage.draw(r, { ...o, cam: shot.cams[0] }); this.hg.drawImage(c, c.width / 4, 0, c.width / 2, c.height, 0, 0, this.half.width, this.half.height); const d = stage.draw(r, { ...o, cam: shot.cams[1] }); g.drawImage(d, d.width / 4, 0, d.width / 2, d.height, 960, 0, 960, 1080); g.drawImage(this.half, 0, 0, 960, 1080);
    } else {
      const c = stage.draw(r, { ...o, cam: shot.cams[0] }), sh = this.shake(r); g.save(); if (sh) { g.translate(960 + sh * Math.sin(r.t * 83), 540 + sh * Math.cos(r.t * 71)); g.scale(1.014, 1.014); g.translate(-960, -540); } g.drawImage(c, 0, 0, 1920, 1080); g.restore();
    }
    if (sim.part === 'intro') { O.intro(g, sim, this.faces); return; }
    if (r.phase === 'won') { if (r.t - r.wonAt < 1.0) O.plates(g, r, this.faces, 1 - (r.t - r.wonAt) / 0.6); O.winner(g, sim, this.faces); return; }
    if (shot.name === 'split') O.split(g, r, this.faces); O.plates(g, r, this.faces, r.t / 0.6); O.messages(g, sim); O.go(g, sim);
  }
  /** Kurzes Beben bei schweren Treffern. */
  shake(r) { const at = { wave: [2.75], megawave: [2.75], beetle: [3.6], crab: [4.6, 5.75, 6.9], worm: [2.5, 3.35, 9.1] }; let s = 0; for (const e of r.active) { const a = r.t - e.t0; for (const x of at[e.kind] || []) if (a >= x && a < x + 0.5) s = Math.max(s, (e.kind === 'megawave' ? 12 : 7) * (1 - (a - x) / 0.5)); if (e.kind === 'meteors' && e.hits) for (const q of e.hits) if (q) { const b = r.t - q.t - 1; if (b >= 0 && b < 0.35) s = Math.max(s, 7 * (1 - b / 0.35)); } if (e.kind === 'cannon' && e.shots) for (const q of e.shots) if (q) { const b = r.t - q.t - 0.95; if (b >= 0 && b < 0.4) s = Math.max(s, 9 * (1 - b / 0.4)); } } return s; }
  dispose() { this.stage.dispose(); }
}
B.Painter = Painter;
B.makeRenderer = (ctx) => { class BuildOffRenderer extends EBS.CanvasScene { constructor(c) { super(c); this.p = new Painter(c.sim, this.scale); } paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#0c0f24'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); } destroy() { this.p.dispose(); super.destroy(); } } return new BuildOffRenderer(ctx); };
})();
