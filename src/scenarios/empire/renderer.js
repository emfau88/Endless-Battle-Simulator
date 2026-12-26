/* 4 Kingdoms, 3 Wars, 1 Emperor · Zusammensetzung des Bildes: 3D-Karte, darüber Anzeige und Karten. */
(function () {
'use strict';
const E = EBS.Empire, { clamp } = EBS.util;
class Painter {
  constructor(sim, k = 1) { this.sim = sim; this.k = k; this.view = new E.View(1920, 1080, k); }
  paint(g) {
    const { sim, view } = this, O = E.overlay, p = sim.part, w = sim.war; if (p.kind === 'crown') { O.crownPart(g, sim); return; }
    const rise = p.kind === 'war' ? clamp((sim.u - 0.6) / 1.6, 0, 1) : sim.shot === 3 ? clamp((sim.u - 3 * E.SHOT) / 1.4, 0, 1) : 1, won = p.kind === 'war' && sim.endAt >= 0 ? sim.u - sim.endAt : 0;
    // Zeit der Karte: während der Titelkarte und nach dem Sieg läuft nur das Beiwerk (Meer, Fahnen, Schnee) weiter.
    const time = p.kind === 'war' && sim.u < E.CARD ? sim.u - E.CARD : p.kind === 'intro' && sim.shot === 3 ? sim.u - E.INTRO : sim.now + won; const trail = p.kind === 'intro' && sim.shot < 3; if (trail) view.cam = view._board(w).cam; view.render(w, time, { rise, zoom: trail ? this.focus(w, 1.62 + 0.12 * (sim.u - sim.shot * E.SHOT) / E.SHOT) : null });
    const hit = w.falls.length ? time - w.falls[w.falls.length - 1].time : 9, sh = hit >= 0 && hit < 0.55 && p.kind === 'war' ? 11 * (1 - hit / 0.55) : 0; g.save(); if (sh) { g.translate(960 + sh * Math.sin(time * 83), 540 + sh * Math.cos(time * 71)); g.scale(1.016, 1.016); g.translate(-960, -540); }
    g.drawImage(view.canvas, 0, 0, 1920, 1080); g.restore();
    if (p.kind === 'intro') { O.intro(g, sim); return; }
    if (sim.u >= E.CARD - 0.4) { O.castleTags(g, sim, view); O.plates(g, sim, clamp((sim.u - E.CARD + 0.4) / 0.7, 0, 1)); } O.warCard(g, sim); if (sim.endAt < 0) { O.banner(g, sim); O.duel(g, sim); } else { O.wonBanner(g, sim); if (p.no < 3) O.table(g, sim, won - E.HOLD); }
  }
  /** Bildausschnitt im Auftakt: mittig auf den Schauplatz des Ungeheuers. */
  focus(w, k) { const hit = w.herd ? w.herd.route[Math.min(4, w.herd.route.length - 1)] : w.holes.length ? w.holes[0].tile : w.flight ? w.flight.hits[0].tile : w.center.id, t = w.tiles[hit], q = this.view.project(t.x, t.height + 0.8, t.z), hw = 960 / k; return { k, x: clamp(q.x, hw, 1920 - hw), y: clamp(q.y, 500 / k, 1080 - (1080 - 500) / k) }; }
  dispose() { this.view.destroy(); }
}
E.Painter = Painter;
E.makeRenderer = (ctx) => { class EmpireRenderer extends EBS.CanvasScene { constructor(c) { super(c); this.p = new Painter(c.sim, this.scale); } paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#120d26'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); } destroy() { this.p.dispose(); super.destroy(); } } return new EmpireRenderer(ctx); };
})();
