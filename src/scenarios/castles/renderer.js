/* Cats vs Dogs · Zusammensetzung des Bildes: 3D-Bühne, darüber Anzeige und Bänder. */
(function () {
'use strict';
const C = EBS.Castles, T0 = 40;
class Painter {
  constructor(sim, k = 1) {
    this.sim = sim; this.k = k; this.stage = new C.Stage(1920, 1080, k); this.half = document.createElement('canvas'); this.half.width = Math.round(960 * k); this.half.height = Math.round(1080 * k); this.hg = this.half.getContext('2d');
    this.faces = [0, 1].map((t) => Object.fromEntries(['calm', 'cheer', 'panic', 'laugh', 'sad'].map((m) => [m, this.stage.portrait(t, m)])));
  }
  paint(g) {
    const { sim, stage } = this, O = C.overlay, r = sim.view, shot = C.direct(sim), idle = sim.part === 'intro' && sim.shot === 3, o = { now: T0 + (idle ? sim.u - C.INTRO : r.t) };
    if (shot.cams.length > 1) {
      // Geteiltes Finale: links die Katzen, rechts die Hunde, jeweils die Bildmitte.
      const c = stage.draw(r, { ...o, cam: shot.cams[0] }); this.hg.drawImage(c, c.width / 4, 0, c.width / 2, c.height, 0, 0, this.half.width, this.half.height); const d = stage.draw(r, { ...o, cam: shot.cams[1] }); g.drawImage(d, d.width / 4, 0, d.width / 2, d.height, 960, 0, 960, 1080); g.drawImage(this.half, 0, 0, 960, 1080);
    } else {
      const c = stage.draw(r, { ...o, cam: shot.cams[0] }), sh = this.shake(r); g.save(); if (sh) { g.translate(960 + sh * Math.sin(r.t * 83), 540 + sh * Math.cos(r.t * 71)); g.scale(1.014, 1.014); g.translate(-960, -540); } g.drawImage(c, 0, 0, 1920, 1080); g.restore();
    }
    if (sim.part === 'intro') { O.intro(g, sim, this.faces); return; }
    if (r.phase === 'won') { if (r.t - r.wonAt < 1.0) O.plates(g, r, this.faces, 1 - (r.t - r.wonAt) / 0.6); O.winner(g, sim); return; }
    if (shot.name === 'split') O.split(g, r); O.plates(g, r, this.faces, r.t / 0.6); O.messages(g, sim); O.go(g, sim);
  }
  /** Kurzes Beben bei schweren Treffern. */
  shake(r) {
    const at = { goat: C.RAMS, mole: [3.4], kitten: [4.7, 7.7], snow: [C.SNOWHIT, C.SNOWHIT + 0.45], storm: C.BOLTS }; let s = 0; for (const e of r.active) { const a = r.t - e.t0; for (const x of at[e.kind] || []) if (a >= x && a < x + 0.5) s = Math.max(s, (e.kind === 'snow' || e.kind === 'mole' ? 12 : 8) * (1 - (a - x) / 0.5)); }
    for (const k of r.shots) if (k.at !== undefined && (k.big || k.kind === 'bomb')) { const b = r.t - k.at; if (b >= 0 && b < 0.35) s = Math.max(s, 5 * (1 - b / 0.35)); } return s;
  }
  dispose() { this.stage.dispose(); }
}
C.Painter = Painter;
C.makeRenderer = (ctx) => { class CastlesRenderer extends EBS.CanvasScene { constructor(c) { super(c); this.p = new Painter(c.sim, this.scale); } paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#1a1018'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); } destroy() { this.p.dispose(); super.destroy(); } } return new CastlesRenderer(ctx); };
})();
