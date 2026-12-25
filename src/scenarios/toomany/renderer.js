/* How Many Is Too Many · Bild (R53). Painter zeichnet ein ganzes Bild aus dem Zustand; das feste Bild je Test entsteht
 * einmal und wird beim Wechsel ersetzt (hängt nur am Test, nicht an der Zahl der Bilder). */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = EBS.TooMany, A = T.Art, { smooth, pop, text, note } = A;
  class Painter {
    constructor(sim, k = 1) { this.sim = sim; this.k = k; this.m = new A.Marbles(k * 1.25); this.key = ''; this.cv = null; EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); }
    still(id, sc, def) { if (this.key !== id) { if (!this.cv) { this.cv = document.createElement('canvas'); this.cv.width = Math.round(1920 * this.k); this.cv.height = Math.round(1080 * this.k); } const g = this.cv.getContext('2d'); g._k = this.k; g.setTransform(this.k, 0, 0, this.k, 0, 0); sc.still(g, def); this.key = id; } return this.cv; }
    paint(g) {
      const { sim } = this, R = sim.run, { def } = R, sc = T.Scenes[def.id], no = sim.no, of = T.order().length, test = sim.part.kind === 'test'; g.fillStyle = '#1d1430'; g.fillRect(0, 0, 1920, 1080);
      const v = R.broke >= 0 ? R.u - R.broke : -1, f = note(R, 'fling'), fa = f ? R.u - f.u : -1, sh = v >= 0 && v < 0.5 && def.id !== 'chonk' ? 16 * (1 - v / 0.5) : fa >= 0 && fa < 0.7 ? 26 * (1 - fa / 0.7) : 0;
      g.save(); if (sh) { g.translate(sh * Math.sin(R.u * 91), sh * Math.cos(R.u * 77)); g.translate(960, 540); g.scale(1.03, 1.03); g.translate(-960, -540); }
      g.drawImage(this.still(def.id, sc, def), 0, 0, 1920, 1080); sc.back(g, R); if (def.id === 'balloon') this.m.draw(g, R.w); else this.m.draw(g, R.w);
      if (def.chute && def.id !== 'outro' && !(def.id === 'intro' && R.u > 6.7)) { const c = def.chute(R); A.chute(g, c.x, c.y, def.r * (def.drip ? 3 : 1), { pipe: def.id === 'balloon' }); }
      sc.front(g, R); g.restore();
      if (test) {
        A.hud(g, R, no, of); const n = note(R, 'break'); if (n && def.id !== 'chonk') { const a = R.u - n.u, p = note(R, 'snap') || note(R, 'swamp') || n; if (a < 1.7) text(g, sc.word[0], Math.min(1300, Math.max(620, p.x)), 380, 210, { col: sc.word[1], rot: -0.07, sc: pop(a, 0.22) * (1 + 0.06 * a), a: 1 - smooth((a - 1.3) / 0.4) }); }
        if (n && def.id === 'chonk') { const a = R.u - n.u; if (a > 0.2 && a < 2.6 && !R.s.top) text(g, sc.word[0], 960, 330, 150, { col: sc.word[1], sc: pop(a - 0.2, 0.3) }); }
        A.result(g, R); A.card(g, R, no, of);
      }
      // Blende zwischen den Teilen: Papier schiebt sich herein und hinaus
      const len = test ? 1e9 : sim.part.kind === 'intro' ? T.INTRO_SEC : 1e9, left = test ? (R.broke >= 0 ? def.after + T.RESULT - v : 1e9) : len - R.u, w = 0.38; let q = 0, s = 1; if (left < w) { q = 1 - left / w; s = 1; } else if (R.u < w && (sim.at > 0 || no > 1)) { q = 1 - R.u / w; s = -1; }
      if (q > 0) { const x = 2100 * smooth(q); g.save(); for (const [c, d] of [['#ffd23a', 90], ['#ff6f9d', 45], ['#3f74d0', 0]]) { g.fillStyle = c; g.beginPath(); if (s > 0) { g.moveTo(-10, -10); g.lineTo(x + d - 60, -10); g.lineTo(x + d - 160, 1090); g.lineTo(-10, 1090); } else { const y = 1920 - x - d; g.moveTo(1930, -10); g.lineTo(y + 160, -10); g.lineTo(y + 60, 1090); g.lineTo(1930, 1090); } g.fill(); } g.restore(); }
    }
    dispose() { this.m.dispose(); if (this.cv) this.cv.width = this.cv.height = 1; this.cv = null; this.key = ''; }
  }
  T.Painter = Painter;
  T.makeRenderer = (ctx) => { class TooManyRenderer extends EBS.CanvasScene { constructor(c) { super(c); this.p = new Painter(c.sim, this.scale); } paint(g) { const { w, h } = this.world, k = Math.min(w / 1920, h / 1080); g.fillStyle = '#1d1430'; g.fillRect(0, 0, w, h); g.save(); g.translate((w - 1920 * k) / 2, (h - 1080 * k) / 2); g.scale(k, k); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.p.paint(g); g.restore(); } destroy() { this.p.dispose(); super.destroy(); } } return new TooManyRenderer(ctx); };
})(typeof window !== 'undefined' ? window : globalThis);
