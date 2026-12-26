/* Marble Knockout · Bild (R43/M5)
 *
 * Painter zeichnet ein Bild aus dem Zustand der Simulation: feste Teile aus einer Textur je Bahn, darüber bewegte
 * Elemente, Murmeln, Zulaufrinnen „vorn“, Ziel und die Texte. Alle Zeiten für Einblendungen kommen aus dem Zustand
 * (Phasenzeit, Zeitpunkt der Ereignisse), nichts hängt an der Zahl gezeichneter Bilder.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const A = EBS.KnockoutArt;
  const TAU = Math.PI * 2;
  /** Querformat-Anzeige der Liga (R50): nur für Level mit hudLand 'liga', sonst bleibt alles wie bisher. */
  const landLiga = (sim) => !!(sim.level && sim.level.hudLand === 'liga') && sim.W > sim.H;
  const fade = (age, inn, hold, out) => (age < 0 ? 0 : age < inn ? age / inn : age < inn + hold ? 1 : age < inn + hold + out ? 1 - (age - inn - hold) / out : 0);

  class Painter {
    constructor(sim, scale = 1) { this.sim = sim; this.scale = scale; this.cache = null; this.front = null; this.key = ''; this.hud = true; }
    setSim(sim) { this.sim = sim; this.key = ''; }

    /** Feste Teile hinter (back) und vor (front) den Murmeln, je Bahn einmal gezeichnet. Inhalt hängt nur an der Bahn. */
    layers() {
      const sim = this.sim, key = `${sim.stageNo}|${sim.galleryIndex}|${sim.stageSeedValue}|${sim.galleryStart}|${this.scale}`;
      if (key === this.key && this.cache) return this;
      const w = Math.round(sim.W * this.scale), h = Math.round(sim.H * this.scale);
      const c = this.cache || document.createElement('canvas'), f = this.front || document.createElement('canvas');
      c.width = w; c.height = h; f.width = w; f.height = h;
      const g = c.getContext('2d'); g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      A.paintStatic(g, sim, sim.stage, (sim.spec && sim.spec.world) || 'petrol');
      const q = f.getContext('2d'); q.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      A.paintFront(q, sim, sim.stage);
      this.cache = c; this.front = f; this.key = key; return this;
    }

    paint(g) {
      const sim = this.sim, st = sim.stage, W = sim.W, H = sim.H, rt = sim.world.t, r = sim.r;
      // Zeitlupe wirkt nur im Rennen (danach läuft die Physik wieder in normalem Tempo)
      const L = this.layers(), rate = sim.phase === 'race' && sim.slowAt ? sim.slowAt(sim.t) : 1;
      g.drawImage(L.cache, 0, 0, W, H);
      if (st.finish) A.finishLine(g, st.finish, sim.T);
      for (const el of st.elements) A.drawElement(g, el, sim, rt, sim.t);
      // Murmeln: Klappe unter Ausgeschiedenen, Spuren, dann die Murmeln (Führende zuletzt, damit sie oben liegt)
      const runners = sim.runners || [];
      for (const u of runners) if (u.hatchT >= 0) A.hatch(g, u.hx, u.hy, sim.t - u.hatchT, r);
      for (const u of runners) {
        const m = u.pm, M = sim.roster[u.rid];
        if (m.active && M && m.collide) A.trail(g, m.x, m.y, m.vx, m.vy, r, M.color, rate);
        if (u.nudgeT >= 0) A.shake(g, u.nx, u.ny, sim.t - u.nudgeT, r);
      }
      const racing = sim.phase === 'race' && !sim.final;
      const order = runners.slice().sort((a, b) => (b.rank || 0) - (a.rank || 0));
      for (const u of order) {
        const m = u.pm, M = sim.roster[u.rid];
        if (!m.active || !M) continue;
        if (m.y < -3 * r || m.y > H + 3 * r) continue;
        const lead = sim.mode !== 'gallery' && sim.phase === 'race' && sim.leader === u.rid && !u.out;
        const danger = racing && sim.lastPlace === u.rid && sim.needOut > sim.outHere ? 0.75 + 0.25 * Math.sin(sim.t * TAU * 1.6) : 0;
        A.marble(g, m.x, m.y, r, M.name, M.color, m.a, { crown: lead && sim.cfg.marks !== 'off', danger: sim.cfg.marks !== 'off' ? danger : 0, noShadow: !m.collide });
      }
      // Kleines Glitzern an der Ziellinie für jede Murmel, die gerade durch ist (Bahnzeit des Zieldurchgangs)
      if (st.finish) for (const u of runners) if (u.finished && u.place < 500) A.glitter(g, st.finish, rt - u.finishT, u.rid);
      g.drawImage(L.front, 0, 0, W, H);
      if (rate < 1) this.slowmo(g, rate);
      this.overlay(g);
    }

    /** Zeitlupe: weicher dunkler Rand, im Langvideo dazu klein `SLOW MOTION` oben in der Mitte. */
    slowmo(g, rate) {
      const sim = this.sim, W = sim.W, H = sim.H, k = Math.min(1, (1 - rate) / 0.65);
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${(0.42 * k).toFixed(3)})`);
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      if (this.hud && sim.format !== 'short') A.text(g, 'SLOW MOTION', W / 2, 84, 30, { align: 'center', weight: 900, spacing: 6, alpha: 0.9 * k, color: '#fff3c4' });
    }

    overlay(g) {
      const sim = this.sim, W = sim.W, H = sim.H, short = sim.format === 'short';
      if (!this.hud) return;
      if (sim.mode === 'gallery') {
        A.text(g, sim.spec.title, W / 2, short ? 170 : 92, short ? 64 : 52, { align: 'center', weight: 900, spacing: 2 });
        return;
      }
      if (sim.cfg.display === 'off') return;
      // Einzelne Bahn: ihre Nummer im ganzen Rennen (nicht 1/1)
      const one = sim.mode === 'stage', n = one ? sim.stageSpecs().length : sim.list.length, no = (one ? sim.cfg.stage | 0 : sim.stageNo) + 1;
      const title = sim.spec.title, alive = sim.roster.filter((m) => m.alive).length;
      if (!short) {
        // Anzeige oben links und rechts, Röhre OUT rechts
        if (sim.phase !== 'podium' && sim.phase !== 'end') {
          A.text(g, sim.final ? 'GRAND FINAL' : `STAGE ${no}/${n}`, 56, 80, 46, { weight: 900, spacing: 1 });
          A.text(g, sim.final ? 'FOR GOLD, SILVER AND BRONZE' : sim.safe ? 'SAFE STAGE · NOBODY IS OUT' : title, 58, 122, 28, { weight: 800, spacing: 3, color: A.S.sub });
          A.text(g, `${alive} LEFT`, sim.mode === 'race' ? 1790 : 1886, 80, 46, { weight: 900, align: 'right', spacing: 1 });
        }
        if (sim.mode === 'race') A.outTube(g, sim, 1856, 178, 1012, 56);
        // Einstieg und Bahntitel
        if (sim.phase === 'intro') this.card(g, ['12 MARBLES. 10 STAGES.', 'THE LAST ONE IS OUT.'], fade(sim.phaseT, 0.4, 2.8, 0.5));
        if (sim.phase === 'ready') this.card(g, [sim.final ? 'GRAND FINAL' : `STAGE ${no}`, sim.final ? '3 MARBLES. ONE CROWN.' : title], fade(sim.phaseT, 0.2, sim.R.ready - 0.2, 0.4), true);
        if (sim.phase === 'race' && sim.world.t - sim.raceStart < 0.6) this.card(g, [sim.final ? 'GRAND FINAL' : `STAGE ${no}`, sim.final ? '3 MARBLES. ONE CROWN.' : title], 1 - (sim.world.t - sim.raceStart) / 0.6, true);
      } else {
        // Short: kein Rahmen; große Zeile zu Beginn jeder Bahn, Frage im ersten Bild
        const keep = sim.final ? 'FINAL' : `${alive} → TOP ${sim.keep}`;
        const since = sim.phase === 'ready' ? sim.phaseT : sim.phase === 'race' ? sim.R.ready + (sim.world.t - sim.raceStart) : 99;
        if (sim.stageNo === 0 && since < 3.2) {
          A.text(g, sim.hook || 'PICK YOUR COLOR!', W / 2, H * 0.42, 96, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: fade(since, 0.01, 2.6, 0.5), max: W * 0.9 });
        } else if (since < 2.2) {
          A.text(g, keep, W / 2, H * 0.42, 112, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: fade(since, 0.15, 1.5, 0.5), max: W * 0.9 });
          A.text(g, title, W / 2, H * 0.42 + 76, 40, { align: 'center', weight: 800, spacing: 5, color: A.S.sub, alpha: fade(since, 0.15, 1.5, 0.5), max: W * 0.9 });
        }
      }
      // Einblendungen aus dem Zustand: wer raus ist, Fallen zu, Sieger
      const now = sim.t;
      const outs = sim.notes.filter((x) => x.kind === 'out' && now - x.t < 2.0);
      if (outs.length) {
        const names = outs.map((x) => sim.roster[x.rid].name), k = fade(now - outs[0].t, 0.15, 1.4, 0.45);
        const line = names.length === 1 ? `${names[0]} IS OUT` : names.length === 2 ? `${names[0]} & ${names[1]} ARE OUT` : `${names.length} ARE OUT`;
        A.text(g, line, W / 2, short ? H * 0.56 : H * 0.5, short ? 78 : 64, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#ffd9d4', max: W * 0.9 });
      }
      const traps = sim.notes.filter((x) => x.kind === 'traps' && now - x.t < 1.8);
      if (traps.length) A.text(g, 'TRAPS CLOSED', W / 2, short ? H * 0.62 : H * 0.58, short ? 56 : 40, { align: 'center', weight: 900, spacing: 3, color: '#b8f5c8', alpha: fade(now - traps[0].t, 0.15, 1.2, 0.45) });
      if (sim.final && sim.phase === 'result') {
        const win = sim.runners.find((u) => u.place === 1);
        if (win) A.text(g, `${sim.roster[win.rid].name} WINS!`, W / 2, short ? H * 0.42 : H * 0.46, short ? 120 : 96, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: fade(sim.phaseT, 0.2, 9, 0.3), color: '#fff3c4', max: W * 0.9 });
      }
      if (sim.phase === 'podium' || (sim.phase === 'end' && sim.podium)) this.podium(g);
    }

    card(g, lines, k, small) {
      if (k <= 0) return;
      const sim = this.sim, W = sim.W, H = sim.H;
      if (landLiga(sim)) { this.band(g, lines, k); return; }
      g.save(); g.globalAlpha = Math.min(1, k) * 0.55; g.fillStyle = '#000'; g.fillRect(0, H * 0.36, W, H * 0.24); g.restore();
      A.text(g, lines[0], W / 2, H * 0.47, small ? 84 : 76, { align: 'center', weight: 900, spacing: 3, alpha: Math.min(1, k) });
      if (lines[1]) A.text(g, lines[1], W / 2, H * 0.47 + 62, small ? 40 : 44, { align: 'center', weight: 800, spacing: 5, color: A.S.sub, alpha: Math.min(1, k) });
    }

    /** Querformat der Liga (R50, hudLand): Karte als schmales Band über der Streckenleiste statt quer über das Feld.
     *  Oben stehen beim Start die Murmeln im Regal und bei der Fahrt das Feld; unten ist die Strecke meist leer. */
    band(g, lines, k) {
      const sim = this.sim, W = sim.W, H = sim.H, a = Math.min(1, k), cy = H - 150, h = lines[1] ? 104 : 74;
      g.save(); g.globalAlpha = a;
      const gr = g.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, 'rgba(12,28,52,0)'); gr.addColorStop(0.22, 'rgba(12,28,52,0.72)'); gr.addColorStop(0.78, 'rgba(12,28,52,0.72)'); gr.addColorStop(1, 'rgba(12,28,52,0)');
      g.fillStyle = gr; g.fillRect(0, cy - h / 2, W, h);
      g.restore();
      const y1 = lines[1] ? cy - 4 : cy + 18;
      A.text(g, lines[0], W / 2, y1, 52, { align: 'center', weight: 900, spacing: 3, alpha: a, outline: true, max: W * 0.8 });
      if (lines[1]) A.text(g, lines[1], W / 2, cy + 38, 26, { align: 'center', weight: 800, spacing: 5, color: '#d6ecff', alpha: a, outline: true, max: W * 0.8 });
    }

    /** Podest; age: Sekunden seit dem Erscheinen (alter Ablauf: Phasenzeit, Gesamtlevel: seit podiumT). Zwei Rennen
     *  (G9): list, title und pts (Punkte je Platz) für das Podest der Gesamtwertung, sonst der Titel aus sim.labels;
     *  mul < 1 blendet das ganze Podest aus (Übergang zur Tabelle). */
    podium(g, age = this.sim.phaseT, list = null, title = null, pts = null, mul = 1) {
      const sim = this.sim, W = sim.W, H = sim.H, k = Math.min(1, age / 0.5), p = list || sim.podium || [];
      const fo = (o) => (mul < 1 ? { ...o, alpha: mul } : o);
      g.save(); g.globalAlpha = 0.6 * k * mul; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
      const blocks = [[0, W / 2, 300, '#e3b23c'], [1, W / 2 - 260, 220, '#c8ced4'], [2, W / 2 + 260, 160, '#c58a52']];
      const base = H * 0.82, r = sim.r * 2.4;
      for (const [i, x, h, col] of blocks) {
        const id = p[i]; if (id === undefined) continue;
        g.save(); g.globalAlpha = k * mul;
        g.fillStyle = col; g.beginPath(); g.roundRect(x - 120, base - h * k, 240, h * k, 10); g.fill();
        A.text(g, String(i + 1), x, base - h * k + 70, 64, fo({ align: 'center', weight: 900, color: 'rgba(0,0,0,0.55)' }));
        if (pts) A.text(g, `${pts[i]} PTS`, x, base - h * k + 122, 30, fo({ align: 'center', weight: 900, spacing: 2, color: 'rgba(0,0,0,0.6)' }));
        const M = sim.roster[id];
        A.marble(g, x, base - h * k - r - 4, r, M.name, M.color, 0.3 + i, { crown: i === 0, band: M.band, cm: M.cm, mood: i === 0 ? 'win' : '' });
        A.text(g, M.name, x, base - h * k - 2 * r - 40, 40, fo({ align: 'center', weight: 900, spacing: 2 }));
        g.restore();
      }
      A.text(g, title || (sim.labels && sim.labels.podium) || 'CHAMPION', W / 2, 150, 72, { align: 'center', weight: 900, spacing: 6, alpha: k * mul, color: '#fff3c4' });
    }
  }

  // ======================================================================= Gesamtlevel (R43 Teil 2, Paket G1)
  // Die Welt ist größer als das Bild; die Kamera (Simulationszustand) wählt den Ausschnitt. Feste Teile liegen in
  // Kacheln zu 512 × 512 Welt-Einheiten, deren Inhalt nur am Level hängt (Hintergrund in Welt-Koordinaten, Bahnen,
  // Stifte, Schilder). Kacheln überlappen um 2 Einheiten, damit beim Skalieren keine Fugen entstehen. Bewegtes,
  // Murmeln und Lampen kommen jedes Bild neu aus dem Zustand; die Anzeige wird nach der Kamera gezeichnet.
  const TILE = 512, BLEED = 2, MAX_TILES = 160;
  const CAM = EBS.KnockoutCamera;
  const boxOf = (pts, pad) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  };
  const hit = (a, v) => a.x1 >= v.x0 && a.x0 <= v.x1 && a.y1 >= v.y0 && a.y0 <= v.y1;
  /** Gruben mit Tötungstiefe fürs Gesamtlevel (Paket G8): OUT-Kiste an den Schleusen (look 'out'), Schacht mit Rahmen
   *  an Fallstellen (mit Warnstreifen), sonst Abgrund. Überlappende Abgrund-Stücke (unter der schrägen Einsturz-Brücke)
   *  werden zu einem zusammengefasst; k ist die Neigung ihrer Oberkante (durch die linken oberen Ecken). */
  function holesOf(pits) {
    const out = [];
    let run = null;
    for (const p of pits) {
      if (!p.kill || p.jail) continue;                                // Gefängnis: eigene Zeichnung (decor 'jail')
      if (p.look === 'water' || p.look === 'icewater' || p.look === 'lake' || p.look === 'choc' || p.look === 'batter') { out.push({ type: 'water', p }); run = null; continue; }   // Wasser (B14): Becken als Deko, vorn nur die Oberfläche
      if (p.look === 'out' || p.stripes) { out.push({ type: p.look === 'out' ? 'crate' : 'shaft', p }); run = null; continue; }
      if (run && p.x0 <= run[run.length - 1].x1 && p.x1 >= run[run.length - 1].x0) run.push(p);
      else { run = [p]; out.push({ type: 'chasm', parts: run }); }
    }
    for (const h of out) {
      if (h.parts) {
        const ps = h.parts.slice().sort((a, b) => a.x0 - b.x0), a = ps[0], z = ps[ps.length - 1];
        const k = ps.length > 1 && z.x0 > a.x0 ? (z.y0 - a.y0) / (z.x0 - a.x0) : 0;
        h.p = { x0: a.x0, x1: Math.max(...ps.map((q) => q.x1)), y0: a.y0, k, y1: Math.max(...ps.map((q) => q.y1)), depth: Math.min(...ps.map((q) => q.depth)) };
      }
      const p = h.p, top = h.type === 'chasm' ? Math.min(p.y0, p.y0 + p.k * (p.x1 - p.x0)) : p.y0;
      h.b = { x0: p.x0 - 2 * p.depth, y0: top - 2 * p.depth, x1: p.x1 + 2 * p.depth, y1: p.y1 + 2 * p.depth };
    }
    return out;
  }
  const seen = (el, v) => (el.box ? hit(el.box, v) : false) || el.bodies.some((b) => b.x + b.reach + 60 > v.x0 && b.x - b.reach - 60 < v.x1 && b.y + b.reach + 60 > v.y0 && b.y - b.reach - 60 < v.y1);

  class LevelPainter extends Painter {
    constructor(sim, scale = 1) {
      super(sim, scale);
      this.tiles = new Map();
      this.prep();
    }
    setSim(sim) { this.dispose(); this.sim = sim; this.prep(); }
    prep() {
      const sim = this.sim, st = sim.stage;
      // SNAKE PIT (J11, Draufsicht): Zeichnung in levels/arena-art.js, meldet die Optik 'sand' an
      if (sim.level.arena && EBS.KnockoutArenaArt) EBS.KnockoutArenaArt.install(A);
      if (sim.level.santa && EBS.KnockoutSantaArt) EBS.KnockoutSantaArt.install(A);
      if (sim.level.xmas) EBS[`Knockout${sim.level.xmas}Art`].install(A);                              // weitere Weihnachts-Shorts
      this.px = this.scale * sim.cam.o.zmax;                         // Bildpunkte je Welt-Einheit in den Kacheln
      this.tracks = st.tracks.map((tr) => ({ tr, b: boxOf(tr.pts, tr.w * 2 + 24) }));
      this.pegBox = st.pegs.map((p) => ({ p, b: { x0: p.x - p.rad - 12, y0: p.y - p.rad - 12, x1: p.x + p.rad + 12, y1: p.y + p.rad + 12 } }));
      this.signBox = st.signs.map((s) => ({ s, b: { x0: s.x - 260, y0: s.y - s.h - s.size * 2.4, x1: s.x + 260, y1: s.y + 12 } }));
      this.pitBox = st.pits.map((p) => ({ p, b: { x0: p.x0 - 80, y0: p.y0 - 30, x1: p.x1 + 80, y1: p.y1 + 30 } }));
      this.holes = holesOf(st.pits);
      // Fallgruben als Eisspalte (R50, spec.pitStyle 'ice'): nur Level mit dieser Zeile, die übrigen zeichnen wie bisher
      if (sim.level.pitStyle) for (const h of this.holes) if (h.type === 'shaft' || h.type === 'chasm') h.style = sim.level.pitStyle;
      // Gefängnisse (R44): Rückwand in den Kacheln, Gitter vor den Murmeln; cache nimmt das feste Gitterbild auf
      // Trampoline (R7): jedes Bild neu (die Matte federt nach Stößen)
      this.tramps = (st.decor || []).filter((t) => t.kind === 'tramp').map((t) => ({ t, b: { x0: t.x - t.w / 2 - 30, y0: t.y - t.w / 2 - 30, x1: t.x + t.w / 2 + 30, y1: t.y + t.w / 2 + 40 } }));
      // Fassung des Gefängnisses (Bauplan B6): vom Level (j.style) oder für eine Vorschau per Parameter jail
      const js = this.sim.cfg.jail;

      this.jails = (st.decor || []).filter((j) => j.kind === 'jail').map((j) => ({ j: js ? { ...j, style: js === 'plain' ? '' : js } : j, cache: {},
        b: { x0: j.x0 - 60, y0: Math.min(j.ya, j.yb) - 160, x1: j.x1 + 60, y1: Math.max(j.ja, j.jb) + 60 } }));
    }
    dispose() { for (const c of this.tiles.values()) c.width = c.height = 1; this.tiles.clear(); if (this.paperC) { this.paperC.width = this.paperC.height = 1; this.paperC = null; } if (this.arenaC) { this.arenaC.width = this.arenaC.height = 1; this.arenaC = null; } }

    /** Kachel (ix, iy): einmal gezeichnet, Inhalt hängt nur am Level. */
    tile(ix, iy) {
      // Kacheln hängen an der Welt: Wechselt sie (looks), entstehen sie neu
      const look = this.lookId();
      if (this.tileLook !== look) { for (const c of this.tiles.values()) c.width = c.height = 1; this.tiles.clear(); this.tileLook = look; }
      const key = ix + ',' + iy;
      let c = this.tiles.get(key);
      if (c) return c;
      const sim = this.sim, side = TILE + 2 * BLEED, n = Math.ceil(side * this.px), k = n / side;
      c = document.createElement('canvas'); c.width = n; c.height = n;
      const g = c.getContext('2d'), v = { x0: ix * TILE - BLEED, y0: iy * TILE - BLEED, x1: (ix + 1) * TILE + BLEED, y1: (iy + 1) * TILE + BLEED };
      g.setTransform(k, 0, 0, k, -v.x0 * k, -v.y0 * k);
      // Kacheln sind durchsichtig: Hintergrund und Gerüst liegen in eigenen Ebenen dahinter (paint)
      for (const { p, b } of this.pitBox) {
        if (p.kill || !hit(b, v)) continue;
        A.pit(g, p, sim.bounds.y1 + 400);
        if (p.stripes) A.hazard(g, p.x0 + 8, p.y1 - 22, p.x1 - p.x0 - 16, 14);
      }
      for (const h of this.holes) if (hit(h.b, v)) A.hole(g, h, false);
      for (const { j, b } of this.jails) if (hit(b, v)) A.jailBack(g, j);
      for (const { tr, b } of this.tracks) if (!tr.front && tr.kind !== 'belt' && hit(b, v)) A.drawTrack(g, tr);
      for (const { p, b } of this.pegBox) if (hit(b, v)) A.peg(g, p);
      for (const { s, b } of this.signBox) if (hit(b, v)) A.sign(g, s);
      if (this.tiles.size >= MAX_TILES) { const old = this.tiles.keys().next().value; const oc = this.tiles.get(old); oc.width = oc.height = 1; this.tiles.delete(old); }
      this.tiles.set(key, c);
      return c;
    }

    /** Eigene Optik des Levels (spec.look, R44 R4) nur für dieses Bild, danach wieder der Grundstil. */
    paint(g) {
      A.useLook(this.lookId());
      const sim = this.sim, cam = sim.cam, still = this.startCam();
      if (still) sim.cam = still;                                       // nur für dieses Bild, danach wieder die echte
      try { this.paintLevel(g); } finally { sim.cam = cam; A.useLook(null); }
    }
    /** Querformat der Liga (R50): Im Einstieg zeigt das Bild statt des Flugs gleich den Start mit den Murmeln im Regal
     *  (Einstellung am Ende des Flugs, die Welt steht im Flug still). Die Simulation fliegt weiter wie bisher, darum
     *  bleibt das Rennen bitgleich. Nur im ersten Rennen (Rennen 2 fliegt hinter der Tabelle). */
    startCam() {
      const sim = this.sim;
      if (sim.phase !== 'intro' || !sim.fly || !landLiga(sim) || (sim.labels && !sim.labels.intro)) return null;
      const P = sim.fly.P[sim.fly.P.length - 1], c = { ...sim.cam, x: P[0], y: P[1], z: sim.level.cam && sim.level.cam.lockX ? sim.fly.ez : sim.cam.z };
      EBS.KnockoutCamera.fit(c);
      return c;
    }
    /** Optik: die Einstellung „Welt“ (cfg.look, Themenwelten) geht vor die des Levels; hochkant die eigene Fassung
     *  (…Hoch), wenn es eine gibt. Ein Wechsel startet neu (restart), die Kacheln entstehen dann frisch. */
    lookId() {
      const sim = this.sim, w = sim.cfg.look, lv = sim.level;
      // looks (R51 ONE BY ONE): Die Welt wechselt alle lookEvery Abschnitte (nur Bild)
      if ((!w || !A.LOOKS[w]) && lv.looks) return lv.looks[Math.min(lv.looks.length - 1, Math.floor(sim.secNo / (lv.lookEvery || 1)))];
      if (!w || !A.LOOKS[w]) return lv.look;
      return sim.H > sim.W && A.LOOKS[w + 'Hoch'] ? w + 'Hoch' : w;
    }
    paintLevel(g) {
      const sim = this.sim, cam = sim.cam, W = sim.W, H = sim.H, st = sim.stage, rt = sim.world.t, r = sim.r;
      const rate = sim.phase === 'race' ? sim.slowAt(sim.t) : 1, marks = sim.cfg.marks !== 'off';
      const v = CAM.view(cam, 2);
      const ty0 = Math.floor(v.y0 / TILE), ty1 = Math.floor(v.y1 / TILE), tx0 = Math.floor(v.x0 / TILE), tx1 = Math.floor(v.x1 / TILE);
      // SNAKE PIT (J11): Draufsicht in die Sandgrube statt Hintergrund und Kacheln (levels/arena-art.js)
      const arena = !!sim.level.arena && !!EBS.KnockoutArenaArt, AR = EBS.KnockoutArenaArt;
      // Hintergrund in drei Ebenen: Tiefenverlauf (Welt), Lichtflecken und Punkte (0,15-fach), Gerüst (0,5-fach)
      if (!arena) {
        g.save(); g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
        A.levelDepth(g, v, sim.bounds.y1, sim.level.gold);
        g.restore();
        // Zeit t nur für die sanfte Bewegung der Themenwelten (Seek-Regel: Lage nur aus der Zeit)
        this.layer(g, 0.15, (lv) => A.levelFar(g, lv, this.dotPat || (this.dotPat = A.dotPattern(g)), sim.t));
        this.layer(g, 0.5, (lv) => A.scaffold(g, lv, sim.t));
      }
      g.save();
      g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
      // Papier brennt (J9): Blatt mit Kritzelei statt der Kacheln, bewegte Teile in Tinte, darüber der Brandrand
      const paper = !!sim.level.paper, bz = sim.hunter && sim.hunter.kind === 'burn' ? sim.hunter : null;
      // Lava steigt (J10): Bahnen als Neonröhren statt der Kacheln, Hitze über der Lava, die Lava vor den Murmeln
      const lava = !!sim.level.lava, lz = sim.hunter && sim.hunter.kind === 'lava' ? sim.hunter : null;
      const SA = sim.level.santa ? EBS.KnockoutSantaArt : sim.level.xmas ? EBS[`Knockout${sim.level.xmas}Art`] : null;                                            // Weihnachts-Short (levels/santa-art.js)
      if (SA) SA.back(g, sim, v);
      if (arena) AR.back(g, sim, this);
      else if (lava) { if (lz) A.lavaHeat(g, lz, sim, v); A.neonStage(g, sim, v); }
      else if (paper) { A.paperDesk(g, v); g.drawImage(this.paperC || (this.paperC = A.paperSheet(sim, this.px)), 0, 0, sim.W, sim.H); }
      else for (let iy = ty0; iy <= ty1; iy++) {
        for (let ix = tx0; ix <= tx1; ix++) {
          g.drawImage(this.tile(ix, iy), ix * TILE - BLEED, iy * TILE - BLEED, TILE + 2 * BLEED, TILE + 2 * BLEED);
        }
      }
      if (st.finish && lava) A.neonExit(g, st.finish, sim);
      else if (st.finish && !paper && !SA) A.finishLine(g, st.finish, sim.T);
      for (const el of st.elements) if (seen(el, v)) { if (lava) A.neonElement(g, el, sim, rt); else if (paper) A.paperElement(g, el, rt); else A.drawElement(g, el, sim, rt, sim.t); }
      if (lz) A.lavaBombs(g, lz, sim);
      for (const { t, b } of this.tramps) if (hit(b, v)) (paper ? A.paperSpring : A.tramp)(g, t, A.trampSquash(sim, t));
      if (paper && bz) A.burnArt(g, bz, sim);
      for (const sec of sim.sections) if (sec.sch && hit(sec.sch.box, v)) this.lamps(g, sec);
      const runners = sim.runners;
      for (const u of runners) if (u.hatchT >= 0) A.hatch(g, u.hx, u.hy, sim.t - u.hatchT, r);
      const near = (m, pad) => m.x > v.x0 - pad && m.x < v.x1 + pad && m.y > v.y0 - pad && m.y < v.y1 + pad;
      for (const u of runners) {
        const m = u.pm, M = sim.roster[u.rid];
        if (m.active && m.collide && near(m, 120)) A.trail(g, m.x, m.y, m.vx, m.vy, r, M.color, rate);
        if (u.nudgeT >= 0) A.shake(g, u.nx, u.ny, sim.t - u.nudgeT, r);
      }
      // Ausgeschiedene zuerst, dann nach Rang (die Führende zuletzt, also oben)
      const order = runners.slice().sort((a, b) => (a.out !== b.out ? (a.out ? -1 : 1) : (b.rank || 0) - (a.rank || 0)));
      const racing = sim.phase === 'race', fx = !!sim.level.fx;
      this.caps = this.jails.some(({ j }) => j.style === 'clock');
      // spec.fx (R44): Die Führende bekommt einen Schein, der nach einem Wechsel in 0,5 s einblendet; die Krone springt
      // dabei kurz auf (easeOutBack), damit man sieht, wohin sie gewandert ist
      const hold = sim.t - sim.leaderSince, glowK = Math.min(1, Math.max(0, hold / 0.5));
      const q = Math.min(1, Math.max(0, hold / 0.3)), crownK = fx ? 0.5 + 0.5 * (1 + 2.70158 * (q - 1) ** 3 + 1.70158 * (q - 1) ** 2) : 1;
      // Gags Stufe 1 (Bauplan B8): alles aus Zustand, Meldungen und Zeit (Seek-Regel)
      const gag = sim.level.gags ? this.gagState(sim) : null;
      // Gewitterwolke (J2): Wer nahe der Kante ist, schaut ängstlich hinauf zum Gesicht der Wolke
      const sz = sim.hunter && sim.hunter.kind === 'storm' ? sim.hunter : null, sfx = sz ? cam.x + (A.stormEdge(sim, sz).fx - W / 2) / cam.z : 0;
      for (const u of order) {
        const m = u.pm, M = sim.roster[u.rid];
        if (!m.active || !near(m, 3 * r) || sim.level.ownMarbles) continue;                                  // ownMarbles: Das Level zeichnet seine Figuren selbst (TUG OF WAR)
        const lead = racing && sim.leader === u.rid && !u.out && !sim.level.noCrown;                         // noCrown: kein Rennen, keine Führende (HOT POTATO)
        // J1 Gefangene schauen der Führenden nach; J2 PHEW! kneift die Augen zu; J5 Kringel-Augen nach Rohr und Trampolin;
        // „getroffen“ nach einem harten Stoß von Pendel, Rad oder Drehkreuz
        const gm = gag && M.cm, jail = gm && u.jailed, ph = gm && gag.phew[u.rid] !== undefined ? gag.phew[u.rid] : -1;
        let look;
        if (jail && gag.lead) { const dx = gag.lead.x - m.x, dy = gag.lead.y - m.y, dd = Math.hypot(dx, dy) || 1; look = [dx / dd, dy / dd]; }
        const gagMood = !gm ? '' : (ph >= 0 && ph < 0.5) || gag.hit[u.rid] ? 'hit' : gag.dizzy[u.rid] ? 'dizzy' : '';
        const danger = racing && !u.out && !u.finished && u.rank > sim.cut ? 0.75 + 0.25 * Math.sin(sim.t * TAU * 1.6) : 0;
        const hm = !!sim.hunter && sim.hunter.mark === u.rid && !u.out;   // Jagd-Rennen: die Markierte hat Angst
        const sf = !!sz && !u.out && !u.finished && racing && m.y - sz.ey < A.STORM.fear * 2 * r;
        if ((sf || (hm && sz)) && !look) { const dx = sfx - m.x, dy = sz.ey - 4 * r - m.y, dd = Math.hypot(dx, dy) || 1; look = [dx / dd, dy / dd]; }
        // Brandrand (J9): Wer nahe am Feuer ist, und die Markierte schauen ängstlich hinauf zur Kante
        const bf = !!bz && !u.out && !u.finished && racing && m.y - bz.ey < 4 * 2 * r;
        if ((bf || (hm && bz)) && !look) { const dx = (m.x < sim.W / 2 ? -0.25 : 0.25) * r, dy = A.burnTop(sim, bz, m.x) - m.y, dd = Math.hypot(dx, dy) || 1; look = [dx / dd, dy / dd]; }
        // SNAKE PIT (J11): Wer dem Kopf nah ist, schaut ihn an; ganz nah hat sie Angst
        const am = (arena || (SA && SA.mood)) && !u.out && !u.finished && racing ? (arena ? AR : SA).mood(sim, u) : null;
        if (am && !look) look = am.look;
        if (fx && lead && marks) A.leaderGlow(g, m.x, m.y, r, glowK, sim.t);
        A.marble(g, m.x, m.y, r, M.name, M.color, m.a, { crown: lead && marks, crownK: lead ? crownK : 1, danger: marks ? danger : 0, noShadow: !m.collide, band: M.band, vx: m.vx, vy: m.vy, t: sim.t, id: u.rid,
          // Kader (L2): Augen mit Ausdruck aus dem Zustand des Rennens (Designbuch 6.8)
          cap: !!u.jailed && this.caps,                           // Sträflingsmütze im Uhrgehäuse-Gefängnis (J11)
          look, cm: M.cm, mood: !M.cm ? '' : jail ? 'sad' : u.out ? 'out' : sim.winner === u.rid ? 'win' : gagMood || (am && am.mood) || (lead ? 'lead' : danger || hm || sf || bf || (am && am.fear) ? 'fear' : m.vy > 420 ? 'fall' : '') });
        if (ph >= 0 && !u.out) A.phew(g, m.x, m.y, r, ph);
      }
      // Gewitterwolke (J2): nach den Murmeln, im Bild gezeichnet (Kehrwert der Welt-Verschiebung), vor der Marke
      if (sz) { g.save(); g.translate(cam.x, cam.y); g.scale(1 / cam.z, 1 / cam.z); g.translate(-W / 2, -H / 2); A.stormArt(g, sz, sim); g.restore(); }
      if (paper && bz) { A.burnFront(g, bz, sim); A.sparkFlight(g, bz, sim); }                       // Stichflamme und Asche (J9), in der Welt
      if (lz) { A.lavaArt(g, lz, sim, v); A.lavaFront(g, lz, sim); A.lavaFlight(g, lz, sim); }          // Lava, Fontäne, Bomben (J10)
      if (SA) SA.front(g, sim);
      if (arena) AR.front(g, sim);                                                                       // Kopf, Schlucken, Sand (J11)
      if (lava) for (const el of st.elements) if (el.type === 'lavaev') A.lavaEvFront(g, el, sim);       // Schild, BOOST, HEAVY (J10)
      // Jagd-Rennen (J1): Ziel-Marke auf der Markierten; blendet nach dem Setzen oder Springen in 0,15 s ein
      const hz = sim.hunter;
      if (hz && hz.mark >= 0 && marks) {
        const u = runners.find((q) => q.rid === hz.mark);
        if (u && u.pm.active && !u.out) (sz ? A.stormMark : bz ? A.burnMark : lz ? A.lavaMark : A.huntMark)(g, u.pm.x, u.pm.y, r, Math.min(1, (sim.t - hz.markT) / 0.15), Math.max(0, Math.min(1, 1 - (hz.next - sim.t) / sim.hunt.warn)), sim.t);
      }
      if (sim.level.words) A.comicWords(g, sim, v, sim.level.words);   // J4 Comic-Wörter
      // Glitzern an der Ziellinie für jede, die gerade durch ist (nur im Finale; in den Schleusen heißt „finished“ drin)
      if (st.finish && sim.sec.fin) for (const u of runners) if (u.finished && !u.out) A.glitter(g, st.finish, rt - u.finishT, u.rid);
      if (fx) {
        A.fxEvents(g, sim, v);
        // Konfetti-Kanone an der Ziellinie, sobald die Siegerin durch ist
        if (st.finish && sim.winnerT >= 0) A.confettiBurst(g, st.finish.ax, Math.max(st.finish.ay, st.finish.by), sim.t - sim.winnerT, 7 + sim.winner);
      }
      for (const h of this.holes) if (hit(h.b, v)) A.hole(g, h, true);
      for (const el of st.elements) if (el.type === 'claw' && seen(el, v)) A.clawFront(g, el, sim);   // Finger vor der Gepackten (F6)
      for (const el of st.elements) if (el.type === 'cupsf' && seen(el, v)) A.cupsFront(g, el, sim);  // Förmchen und Konfetti (F5)
      for (const el of st.elements) if (el.type === 'doorf' && seen(el, v)) A.doorFront(g, el, sim);  // Kasten der Truhe (F2)
      for (const el of st.elements) if (el.type === 'icef' && seen(el, v)) A.iceFront(g, el, sim);    // Wasser, Splitter, Spritzer (F7)
      for (const { j, b, cache } of this.jails) if (hit(b, v)) A.jailFront(g, j, cache);
      for (const { tr, b } of this.tracks) if (tr.front && hit(b, v)) A.drawTrack(g, tr);
      g.restore();
      // Bildrand: weiche Vignette (fest, bewegt sich nicht mit)
      const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, A.S.vignette);
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      if (rate < 1) this.slowmo(g, rate);
      this.levelOverlay(g);
      // Konfetti-Regen über das ganze Bild ab dem Sieg, auch über dem Podest (spec.fx)
      if (fx && sim.winnerT >= 0) A.confetti(g, W, H, sim.t - sim.winnerT, 3 + sim.winner);
      const LA = sim.level.xmas && EBS['Knockout' + sim.level.xmas + 'Art'];
      if (LA && LA.last) LA.last(g, sim);                                                                // Schlamm auf der Linse, auch über dem Konfetti (TUG OF WAR)
    }

    /** Hintergrund-Ebene, die f-fach mit der Kamera läuft (Zoom ebenso abgeschwächt). draw(v) zeichnet in
     *  Ebenen-Koordinaten; v ist der sichtbare Ausschnitt. Hängt nur am Kamera-Zustand (Seek-Regel). */
    layer(g, f, draw) {
      const sim = this.sim, cam = sim.cam, W = sim.W, H = sim.H, zf = 1 + (cam.z - 1) * f, hw = W / (2 * zf) + 2, hh = H / (2 * zf) + 2;
      g.save(); g.translate(W / 2, H / 2); g.scale(zf, zf); g.translate(-cam.x * f, -cam.y * f);
      draw({ x0: cam.x * f - hw, y0: cam.y * f - hh, x1: cam.x * f + hw, y1: cam.y * f + hh });
      g.restore();
    }

    /** Streckenleiste (Langvideo, Plan Abschnitt 3 und 7): Linie über das ganze Level, Striche für die Schleusen, ein
     *  Punkt je Murmel an ihrer Stelle, rote Schnittlinie zwischen dem letzten freien Platz und dem ersten draußen. */
    courseBar(g) {
      const sim = this.sim, W = sim.W, H = sim.H, L = sim.lv.path.length, x0 = (W - 1600) / 2, y = H - 44;
      const X = (p) => x0 + 1600 * Math.max(0, Math.min(1, p / L));
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.roundRect(x0 - 22, y - 20, 1644, 40, 20); g.fill();
      g.fillStyle = A.S.track.base; g.fillRect(x0, y - 2, 1600, 4);
      g.fillStyle = A.S.track.top;
      for (const sec of sim.sections) if (sec.sch) g.fillRect(X(sec.p1) - 2, y - 9, 4, 18);
      g.fillRect(x0 + 1600 - 3, y - 12, 6, 24);
      const live = sim.runners.filter((u) => !u.out && u.pm.active);
      if (sim.sec.sch && sim.closeT < 0 && sim.cut < live.length) {
        const a = live.find((u) => u.rank === sim.cut), b = live.find((u) => u.rank === sim.cut + 1);
        if (a && b) { g.fillStyle = '#ff5a4e'; g.fillRect((X(a.prog) + X(b.prog)) / 2 - 1.5, y - 14, 3, 28); }
      }
      // Jagd-Rennen (Plan Abschnitt 5): der Jäger als rotes Zeichen hinter den Punkten der Murmeln
      if (sim.hunter && sim.hunter.t0 >= 0) {
        const hx = X(sim.hunter.s);
        g.fillStyle = '#e8242c'; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(hx + 9, y); g.lineTo(hx - 7, y - 11); g.lineTo(hx - 7, y + 11); g.closePath(); g.fill(); g.stroke();
      }
      const order = live.slice().sort((p, q) => q.rank - p.rank);
      for (const u of order) {
        const M = sim.roster[u.rid], x = X(u.prog), lead = u.rid === sim.leader;
        g.fillStyle = M.color; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, lead ? 10 : 8, 0, TAU); g.fill(); g.stroke();
        if (M.band) { g.fillStyle = 'rgba(250,250,246,0.9)'; g.fillRect(x - 7, y - 1.5, 14, 3); }
      }
      g.restore();
    }

    /** Lampenreihe einer Schleuse: grün = belegt, gelb = frei, die letzten drei freien blinken rot; nach dem Schließen
     *  blinken alle zweimal grün bis zur Freigabe. */
    lamps(g, sec) {
      const sim = this.sim, sch = sec.sch, t = sim.t, cur = sec === sim.sec;
      const free = cur ? sim.cut - sim.placeCount : 0, blink = Math.floor(t * 4) % 2 === 0;
      sch.lamps.forEach(([x, y], i) => {
        let on = 'green', a = 1;
        if (cur && sim.closeT < 0) {
          if (i < sim.placeCount) on = 'green';
          else if (i >= sim.cut) { on = 'amber'; a = 0.25; }                       // Platz fällt weg (Sturz zählt mit)
          else { on = free <= 3 && blink ? 'red' : 'amber'; }
        } else if (cur && sim.releaseT < 0) {
          a = Math.floor((t - sim.closeT) / (sim.R.release / 4)) % 2 === 0 ? 1 : 0.35;
          if (i >= sim.placeCount) { on = 'amber'; a = 0.25; }
        } else if (sec.i > sim.secNo) { on = 'amber'; a = 0.6; }
        g.save(); g.globalAlpha = a; A.lamp(g, x, y, sch.lampR, on); g.restore();
      });
    }

    /** Dunkle Kapsel mit Text (Etappen-Karte der Murmel-Liga). */
    pill(g, label, x, y, size, k, color) {
      g.save(); g.globalAlpha = k;
      g.font = `900 ${size}px ${A.S.font}`; if ('letterSpacing' in g) g.letterSpacing = '3px';
      const w = g.measureText(label).width + size * 1.7, h = size * 1.9;
      g.fillStyle = 'rgba(12,14,22,0.62)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; g.stroke();
      g.restore();
      A.text(g, label, x, y + size * 0.35, size, { align: 'center', weight: 900, spacing: 3, alpha: k, color });
    }
    /** Kleines Bild einer Murmel für Karten (Gesicht „raus“ bei Kader-Murmeln). */
    /** Gags aus Zustand und Meldungen (B8): wer gerade getroffen wurde, wem schwindlig ist, wer PHEW! hat, wohin die
     *  Gefangenen schauen. */
    gagState(sim) {
      const now = sim.t, hit = {}, dizzy = {}, phew = {};
      for (const e of sim.events) {
        if (!e || !(e.c >= 0) || (e.type !== 'hit_track' && e.type !== 'bumper') || e.p < 0.6) continue;
        const age = now - e.t;
        if (age >= 0 && age < 0.22) hit[e.c] = 1;
      }
      for (let i = sim.notes.length - 1; i >= 0; i--) {
        const q = sim.notes[i], age = now - q.t;
        if (age > 3) break;
        if (age < 0) continue;
        if (q.kind === 'phew') { if (age < 1.2) phew[q.rid] = age; }
        else if (q.kind === 'luck' && !q.back && (q.what === 'SHORTCUT' ? age > 0.5 && age < 2.0 : q.what === 'BOUNCED BACK' && age < 1.1)) dizzy[q.rid] = 1;
      }
      const L = sim.leader >= 0 ? sim.runners.find((u) => u.rid === sim.leader) : null;
      return { hit, dizzy, phew, lead: L && L.pm.active ? L.pm : null };
    }
    chip(g, M, x, y, R, k, mood = 'out') {
      g.save(); g.globalAlpha = k;
      A.marble(g, x, y, R, M.name, M.color, 0, { noShadow: true, cm: M.cm, mood: M.cm ? mood : '', band: M.band, t: 0, id: M.id });
      g.restore();
    }
    /** Aus-Meldung an der Stelle des Geschehens: Bild der Murmel, Name, Grund. (x, y) ist die Mitte der Unterkante.
     *  Gibt das Rechteck zurück (zum Stapeln). */
    outTag(g, M, reason, x, y, k, dry, luck) {
      // luck als Farbe ('#rrggbb', Tempo-Kapsel der Lava): Rand und Grund in dieser Farbe, Grund etwas größer
      const hue = typeof luck === 'string' && luck[0] === '#' ? luck : null;
      const W = this.sim.W, R = 27, pad = 14, s1 = 36, s2 = hue ? 28 : 22;
      g.save();
      g.font = `900 ${s1}px ${A.S.font}`; if ('letterSpacing' in g) g.letterSpacing = '1px';
      const w1 = g.measureText(M.name).width;
      g.font = `800 ${s2}px ${A.S.font}`; if ('letterSpacing' in g) g.letterSpacing = '2px';
      const w2 = g.measureText(reason).width;
      g.restore();
      const w = pad + 2 * R + 12 + Math.max(w1, w2) + pad + 12, h = 2 * R + 20;
      const xr = this.sim.level.safe ? W - EBS.KnockoutHunt.SAFE.right : W, x0 = Math.max(20, Math.min(xr - 20 - w, x - w / 2)), y0 = y - h;
      if (dry) return { x0, y0, w, h };
      g.save(); g.globalAlpha = k;
      // luck: true = Glück (gold), 'bad' = Pech (rosa), sonst Aus (rot)
      const bad = luck === 'bad';
      g.fillStyle = hue ? 'rgba(14,12,36,0.88)' : bad ? 'rgba(42,10,30,0.84)' : luck ? 'rgba(34,26,6,0.84)' : 'rgba(30,10,14,0.82)'; g.beginPath(); g.roundRect(x0, y0, w, h, h / 2); g.fill();
      if (hue) { g.shadowColor = hue; g.shadowBlur = 14; }
      g.strokeStyle = hue || (bad ? 'rgba(255,143,199,0.95)' : luck ? 'rgba(255,214,102,0.95)' : 'rgba(255,128,112,0.9)'); g.lineWidth = hue ? 4 : 3; g.stroke();
      g.restore();
      this.chip(g, M, x0 + pad + R - 4, y0 + h / 2, R, k, bad ? 'fear' : luck ? 'win' : 'out');
      const tx = x0 + pad + 2 * R + 8;
      A.text(g, M.name, tx, y0 + h / 2 - 1, s1, { weight: 900, spacing: 1, alpha: k });
      A.text(g, reason, tx, y0 + h / 2 + s2 + (hue ? 0 : 3), s2, { weight: hue ? 900 : 800, spacing: 2, alpha: k, color: hue || (luck === 'bad' ? '#ffb3da' : luck ? '#ffe08a' : '#ffb9ae') });
      return { x0, y0, w, h };
    }
    /** Viele auf einmal (Schleuse zu): schmale Zeile unter der Etappen-Karte, wo sonst STILL IN steht, mit OUT und den
     *  Gesichtern. Die große Sammelkarte in der Bildmitte verdeckte zu viel von der Bahn (Nutzerurteil 05.12.). */
    outRow(g, list, k) {
      const sim = this.sim, W = sim.W, H = sim.H, lab = 92, n = list.length;
      const step = Math.min(46, (W * 0.9 - lab - 18) / n), R = Math.min(19, step * 0.42);
      const y = H * 0.105 + 62, w = lab + n * step + 18, h = 2 * 19 + 16, x0 = (W - w) / 2;
      g.save(); g.globalAlpha = k;
      g.fillStyle = 'rgba(30,10,14,0.86)'; g.beginPath(); g.roundRect(x0, y - h / 2, w, h, h / 2); g.fill();
      g.strokeStyle = 'rgba(255,128,112,0.9)'; g.lineWidth = 2.5; g.stroke();
      g.restore();
      A.text(g, 'OUT', x0 + 18, y + 9, 28, { weight: 900, spacing: 3, alpha: k, color: '#ffb9ae' });
      list.forEach((M, i) => this.chip(g, M, x0 + lab + i * step + step / 2, y, R, k, 'out'));
    }

    /** Anzeige der Murmel-Liga im Short (Bauplan B2). Zwei Fassungen:
     *    'liga'     schmale Etappen-Karte oben mit Zähler; Aus-Meldung klein an der Stelle des Geschehens mit Bild der
     *               Murmel und Grund; viele auf einmal (Schleuse zu) als schmale Zeile unter der Karte
     *    'ligaBig'  große Zeilen in der Bildmitte wie bisher, dazu der Grund
     *  Alles kommt aus dem Zustand (notes, Kamera, Zeit), nichts hängt an gezeichneten Bildern (Seek-Regel). */
    ligaOverlay(g, since, alive, style) {
      const sim = this.sim, W = sim.W, H = sim.H, sec = sim.sec, cam = sim.cam, now = sim.t, big = style === 'ligaBig';
      const LG = EBS.KnockoutLiga, name = (rid) => sim.roster[rid].name;
      // Neue Vorlage für Shorts (Fahrplan P0, level.show; für eine Vorschau cfg.rule): Regelzeile je Etappe ('mid' groß
      // unter dem Namen, 'pill' klein unter der Etappen-Karte), Dauer der Aus-Karten, höchstens maxTags kleine Karten
      // zugleich. Ohne show bleibt alles wie bisher.
      const show = sim.level.show || {}, ruleMode = sim.cfg.rule || show.rule || 'off', outT = show.outT || 2.4, outHold = show.outT ? show.outT - 0.6 : 1.8, maxTags = show.maxTags || 0;
      // Die Regelzeile steht am Abschnitt des Levels: sim.sec ist eine schlanke Kopie ohne dieses Feld.
      const secRule = (sim.level.sections[sim.secNo] || {}).rule || '';
      const rule = ruleMode !== 'off' && !sec.fin && !sec.placeholder ? secRule : '', mid = !!rule && ruleMode === 'mid';
      // 1 · Haken im ersten Bild, danach die Etappe
      if (sim.secNo === 0 && sim.t < 3.2) {
        A.text(g, sim.hook || 'PICK YOUR MARBLE!', W / 2, H * 0.42, 96, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: fade(sim.t + 0.01, 0.01, 2.6, 0.5), max: W * 0.9 });
        if (mid) A.text(g, rule, W / 2, H * 0.42 + 86, 50, { align: 'center', weight: 900, spacing: 4, color: '#ffe9a8', outline: true, alpha: fade(sim.t + 0.01, 0.01, 2.6, 0.5), max: W * 0.9 });
      } else if (!sec.placeholder && since >= 0 && since < (mid ? 3.0 : 2.2)) {
        const k = fade(since, 0.15, mid ? 2.3 : 1.5, 0.5);
        const head = sec.fin ? 'FINAL' : big ? `${sim.nIn} → TOP ${sim.keep}` : sec.title;
        // Finale mit eigener Regelzeile (Kurzformat, Finale-Baukasten): die Regel statt der festen Zeile
        const finRule = sec.fin && ruleMode === 'mid' ? secRule : '';
        const sub = finRule || (sec.fin ? `${sim.nIn} MARBLES. ONE WINNER.` : big ? sec.title : mid ? rule : `ONLY ${sim.keep} OF ${sim.nIn} GO ON`);
        A.text(g, head, W / 2, H * 0.42, big ? 112 : 104, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, max: W * 0.9 });
        A.text(g, sub, W / 2, H * 0.42 + 76, big ? 40 : 46, { align: 'center', weight: 800, spacing: 5, color: big ? A.S.sub : '#ffe9a8', outline: !big, alpha: k, max: W * 0.9 });
      }
      // 2 · Etappen-Karte oben mit Zähler: wie viele noch im Rennen sind; kurz vor Schluss, wie viele Plätze frei sind
      if (!big && !sim.hunt && sim.phase === 'race' && sim.winnerT < 0 && !sec.placeholder && since >= 1.9) {
        const k = Math.min(1, (since - 1.9) / 0.4), y = H * 0.105;
        // show.pill false (R51 ONE BY ONE): keine Etappen-Karte und kein STILL IN, das steht in den Seitenflächen
        if (show.pill !== false) this.pill(g, sec.fin ? `${sec.title} · FINAL` : `${sec.title} · ${sim.nIn} → ${sim.keep}`, W / 2, y, 34, k);
        const left = sec.sch && sim.closeT < 0 && isFinite(sim.cut) ? sim.cut - sim.placeCount : -1;
        const lastOut = sim.notes.reduce((m, x) => (x.kind === 'out' ? Math.max(m, x.t) : m), -99), flash = Math.max(0, 1 - (now - lastOut) / 0.7);
        if (left >= 1 && left <= 2 && sim.placeCount > 0) {
          const p = 1 + 0.06 * Math.sin(now * TAU * 1.5);
          A.text(g, left === 1 ? 'LAST PLACE LEFT!' : '2 PLACES LEFT!', W / 2, y + 74, 40 * p, { align: 'center', weight: 900, spacing: 3, outline: true, color: '#ffe9a8', alpha: k });
        } else if (rule && ruleMode === 'pill' && since < 6.9) {
          this.pill(g, rule, W / 2, y + 72, 28, k * fade(since - 1.9, 0.3, 4.2, 0.5), '#ffe9a8');
        } else if (!sec.fin && show.pill !== false) {
          A.text(g, `STILL IN ${alive}`, W / 2, y + 64, 26 + 6 * flash, { align: 'center', weight: 800, spacing: 4, color: flash > 0 ? '#ffb9ae' : A.S.sub, alpha: k });
        }
      }
      // 3 · Aus-Meldungen (2,4 s): Gruppen mit gleicher Zeit; ab drei Zuspätkommern eine Zeile unter der Karte
      const outs = sim.notes.filter((x) => x.kind === 'out' && now - x.t < outT);
      // Höchstens maxTags kleine Karten zugleich: die jüngsten bleiben; ältere Aus-Meldungen rücken in die Aus-Zeile,
      // ältere Glücks- und Pech-Karten entfallen
      const drop = new Set(), rowExtra = [];
      if (maxTags && !big) {
        const lateN = new Map(); for (const x of outs) if (x.how === 'late') lateN.set(x.t, (lateN.get(x.t) || 0) + 1);
        const tags = [...outs.filter((x) => !(x.how === 'late' && lateN.get(x.t) >= 3)), ...sim.notes.filter((q) => (q.kind === 'luck' || q.kind === 'bad') && !q.back && now - q.t < 2.0)];
        tags.sort((a, b) => b.t - a.t);
        for (const q of tags.slice(maxTags)) { drop.add(q); if (q.kind === 'out') rowExtra.push(q); }
      }
      // Läuft gerade das Band eines Ereignisses (Kiste, HURRY UP!), rücken die kleinen Karten darunter
      const top = sim.winnerT < 0 && sim.notes.some((x) => x.kind === 'event' && now - x.t >= 0 && now - x.t < 2.4) ? H * 0.4 : H * 0.29;
      // Kurzformat (eigene Siegerkarte, show.win): Ab dem Sieg verblassen die kleinen Karten in 0,3 s, sonst liegen sie
      // im Finale unter der Siegerkarte (CANDY TOWER: Aus-Karten am Schokoladensee). Ältere Shorts bleiben, wie sie sind.
      const winFade = show.win && sim.winnerT >= 0 ? Math.max(0, 1 - (now - sim.winnerT) / 0.3) : 1;
      if (outs.length && big) {
        const names = outs.map((x) => name(x.rid)), kinds = new Set(outs.map((x) => LG.outKind(x.how, x.jail).text)), k = fade(now - outs[0].t, 0.15, 1.7, 0.45);
        const why = kinds.size === 1 ? [...kinds][0] : 'OUT';
        const who = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} & ${names[1]}` : names.length === 3 ? `${names[0]}, ${names[1]} & ${names[2]}` : `${names.length} MARBLES`;
        A.text(g, who, W / 2, H * 0.56, 78, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#ffffff', max: W * 0.9 });
        A.text(g, why, W / 2, H * 0.56 + 62, 48, { align: 'center', weight: 900, spacing: 5, outline: true, alpha: k, color: '#ffb9ae', max: W * 0.9 });
      } else if (outs.length) {
        const groups = new Map();
        for (const x of outs) { const key = x.how === 'late' ? `late${x.t}` : `one${x.rid}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(x); }
        const placed = [];
        for (const list of groups.values()) {
          const x = list[0], age = now - x.t, k = fade(age, 0.12, outHold, 0.45) * winFade, why = LG.outKind(x.how, x.jail).text;
          if (list.length >= 3) { if (maxTags) rowExtra.push(...list); else this.outRow(g, list.map((q) => sim.roster[q.rid]), k); continue; }
          for (const q of list) {
            if (drop.has(q)) continue;
            // Ort des Geschehens im Bild (aus dem Kamera-Zustand); die Karte steigt in 0,4 s ein Stück auf
            const rise = 26 * Math.min(1, age / 0.4), M = sim.roster[q.rid];
            let sx = W / 2 + (q.x - cam.x) * cam.z, sy = H / 2 + (q.y - cam.y) * cam.z - 1.6 * sim.r * cam.z - rise;
            // Grube mit tagBelow (FINAL JUMP): Karten mittig unter der Schüssel, damit sie die Landung nicht verdecken
            const under = sim.killPits.find((p) => p.how === x.how && p.tagBelow !== undefined);
            if (under) { sx = W / 2 + ((under.x0 + under.x1) / 2 - cam.x) * cam.z; sy = H / 2 + (under.tagBelow - cam.y) * cam.z + 2 * 27 + 20 + 26 - rise; }
            sy = Math.max(top, Math.min(H * 0.86, sy));
            let box = this.outTag(g, M, why, sx, sy, k, true);
            for (let n = 0; n < 6 && placed.some((p) => box.x0 < p.x0 + p.w && p.x0 < box.x0 + box.w && box.y0 < p.y0 + p.h + 6 && p.y0 < box.y0 + box.h + 6); n++) { sy += (under ? 1 : -1) * (box.h + 8); box = this.outTag(g, M, why, sx, sy, k, true); }
            placed.push(this.outTag(g, M, why, sx, sy, k));
          }
        }
        // Neue Vorlage: eine einzige Aus-Zeile für alle, die keine eigene Karte haben
        if (maxTags && rowExtra.length) this.outRow(g, rowExtra.map((q) => sim.roster[q.rid]), fade(now - Math.max(...rowExtra.map((q) => q.t)), 0.12, outHold, 0.45));
      }
      // Glück (Rohr, Trampolin, zweite Chance): goldene Karte am Ort; in der großen Fassung eine Zeile
      for (const q of sim.notes) {
        if ((q.kind !== 'luck' && q.kind !== 'bad') || q.back || now - q.t >= 2.0 || drop.has(q)) continue;   // Rückkehr steht schon groß im Band
        const age = now - q.t, k = fade(age, 0.12, 1.4, 0.45) * winFade, M = sim.roster[q.rid];
        if (big) { A.text(g, `${M.name} · ${q.what}!`, W / 2, H * 0.26, 50, { align: 'center', weight: 900, spacing: 3, outline: true, color: q.kind === 'bad' ? '#ffb3da' : '#ffe08a', alpha: k, max: W * 0.9 }); continue; }
        const sx = W / 2 + (q.x - cam.x) * cam.z, sy = Math.max(top, Math.min(H * 0.86, H / 2 + (q.y - cam.y) * cam.z - 1.6 * sim.r * cam.z - 26 * Math.min(1, age / 0.4)));
        this.outTag(g, M, `${q.what}!`, sx, sy, k, false, q.kind === 'bad' ? 'bad' : true);
      }
      // 4 · Laufzeile unter der Karte: Fallen zu, neue Führende, großer Sprung (die jüngste Meldung gewinnt)
      const tick = sim.notes.filter((x) => (x.kind === 'traps' && now - x.t < 1.8) || ((x.kind === 'leader' || x.kind === 'jump') && now - x.t < 2.2)).pop();
      if (tick && sim.winnerT < 0 && !(tick.kind === 'leader' && sim.leader !== tick.rid)) {
        const line = tick.kind === 'traps' ? 'TRAPS CLOSED' : tick.kind === 'leader' ? `NEW LEADER: ${name(tick.rid)}` : `${name(tick.rid)} +${tick.n} PLACES!`;
        const color = tick.kind === 'traps' ? '#b8f5c8' : tick.kind === 'leader' ? '#ffe9a8' : '#c9f3ff';
        A.text(g, line, W / 2, big ? H * 0.2 : H * 0.215, big ? 54 : 46, { align: 'center', weight: 900, spacing: 3, outline: true, color, alpha: fade(now - tick.t, 0.15, 1.5, 0.45), max: W * 0.9 });
      }
      // Streckenereignis (Kiste, HURRY UP!): Band in der oberen Bildhälfte, klein die Quelle, groß die Folge
      const ev = sim.notes.filter((x) => x.kind === 'event' && now - x.t < 2.4).pop();
      if (ev && sim.winnerT < 0) {
        const k = fade(now - ev.t, 0.12, 1.7, 0.5), pop = 1 + 0.25 * Math.max(0, 1 - (now - ev.t) / 0.25);
        if (ev.title) A.text(g, ev.title, W / 2, H * 0.3, 40, { align: 'center', weight: 900, spacing: 6, outline: true, color: '#ffe08a', alpha: k, max: W * 0.9 });
        A.text(g, ev.what, W / 2, H * 0.3 + (ev.title ? 78 : 30), 84 * pop, { align: 'center', weight: 900, spacing: 3, outline: true, color: ev.id === 'hurry' ? '#ffb46a' : '#ffffff', alpha: k, max: W * 0.92 });
      }
      const sprint = sim.notes.find((x) => x.kind === 'sprint' && now - x.t < 2.6);
      if (sprint) A.text(g, 'FINAL SPRINT', W / 2, H * 0.3, 80, { align: 'center', weight: 900, spacing: 4, outline: true, color: '#ffe9a8', alpha: fade(now - sprint.t, 0.15, 1.9, 0.5), max: W * 0.9 });
      // 5 · Sieg
      if (sim.winnerT >= 0 && sim.winner >= 0) {
        const k = fade(now - sim.winnerT, 0.2, 99, 0.3), y = H * 0.42;
        // Siegerkarte: Text des Finales (show.win, Kurzformat), sonst WINS!
        const win = (sim.level && sim.level.show && sim.level.show.win) || 'WINS!';
        A.text(g, `${name(sim.winner)} ${win}`, W / 2, y, 120, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#fff3c4', max: W * 0.9 });
        const ph = sim.notes.find((x) => x.kind === 'photo');
        if (ph) A.text(g, 'PHOTO FINISH', W / 2, y + 92, 52, { align: 'center', weight: 900, spacing: 6, outline: true, color: '#c9f3ff', alpha: fade(now - ph.t, 0.15, 99, 0.3) });
      }
    }

    /** Anzeige des Jagd-Rennens im Langvideo (J1, Plan Abschnitt 5 und Stilbibel 4.1): Titel und Regel oben links, Zähler
     *  oben rechts (`5 LEFT | 2 EATEN`), Streckenleiste mit dem Jäger, Fang-Karten am Ort des Geschehens, Podest. Alles
     *  aus dem Zustand (Seek-Regel). */
    huntOverlay(g, alive, podium) {
      const sim = this.sim, W = sim.W, H = sim.H, lv = sim.level, now = sim.t, cam = sim.cam, LG = EBS.KnockoutLiga;
      const kind = EBS.KnockoutHunt.KIND[sim.hunt.kind], rule = sim.hook || kind.rule;
      if (sim.phase === 'ready') { this.card(g, [lv.title, rule], fade(sim.phaseT + 0.3, 0.3, sim.R.ready - 0.9, 0.5)); return; }
      if (sim.phase !== 'end' && !podium && sim.winnerT < 0) {
        A.text(g, lv.title, 56, 80, 46, { weight: 900, spacing: 1 });
        A.text(g, rule, 58, 122, 28, { weight: 800, spacing: 3, color: '#ffb9ae' });
        A.text(g, `${alive} LEFT | ${sim.hunter.n} ${kind.word}`, 1790, 80, 46, { weight: 900, align: 'right', spacing: 1 });
      }
      if (sim.phase !== 'end' && !podium && sim.cfg.bar !== 'off') this.courseBar(g);
      // Fang-Karten am Ort, nie über dem Jäger: liegt die Stelle im Bild unter der Linie, steht die Karte darunter
      const [, hy] = A.huntAt(sim, sim.hunter.s), hsy = H / 2 + (hy - cam.y) * cam.z;
      for (const q of sim.notes) {
        if (q.kind !== 'out' || now - q.t >= 2.4 || now < q.t) continue;
        const age = now - q.t, k = fade(age, 0.12, 1.8, 0.45), M = sim.roster[q.rid];
        const sx = W / 2 + (q.x - cam.x) * cam.z, py = H / 2 + (q.y - cam.y) * cam.z, rise = 26 * Math.min(1, age / 0.4);
        let sy = py - 1.6 * sim.r * cam.z - rise;
        if (sy - 74 < hsy + 30 && py > hsy - 20) sy = py + 1.6 * sim.r * cam.z + 74 + rise;
        this.outTag(g, M, LG.outKind(q.how, q.jail).text, sx, Math.max(200, Math.min(H * 0.86, sy)), k);
      }
      if (podium) { this.podium(g, sim.t - sim.podiumT); return; }
      if (sim.winnerT >= 0 && sim.winner >= 0) {
        const k = fade(now - sim.winnerT, 0.2, 99, 0.3);
        A.text(g, `${sim.roster[sim.winner].name} ESCAPED!`, W / 2, H * 0.46, 96, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#fff3c4', max: W * 0.9 });
      }
    }

    /** Anzeige der Jagd im Short (J2, Plan 2 und Stilbibel 4.1): kein Rahmen, kein Zähler. Regelzeile in der Wolke (beim
     *  Wurm oben), Fang-Karte am Ort des Geschehens (dunkel, Schrift in der Farbe des Jägers, nie über dem Jäger: unter
     *  der Murmel), höchstens zwei kleine Karten für Glück und Pech, Siegerkarte. Alles aus dem Zustand (Seek-Regel). */
    huntShort(g) {
      const sim = this.sim, W = sim.W, H = sim.H, cam = sim.cam, now = sim.t, z = sim.hunter, kind = EBS.KnockoutHunt.KIND[sim.hunt.kind];
      // burn (J9): Regelzeile im verkohlten Rand oben, Karten in Glut-Orange
      // lava (J10): Regelzeile wie beim Brand oben im sicheren Feld (drei Sekunden), Karten in Lava-Orange
      // snake (J11): Regelzeile oben im sicheren Feld wie beim Brand, Karten in Schlangen-Gelb
      const storm = sim.hunt.kind === 'storm', lava = sim.hunt.kind === 'lava', burn = sim.hunt.kind === 'burn' || lava, snake = sim.hunt.kind === 'snake', color = storm ? A.STORM.bolt : burn ? '#ffb347' : snake ? '#ffd24a' : '#ffb36b', rule = sim.hook || kind.rule;
      // Schutzzone der Shorts (level.safe, KnockoutHunt.SAFE): Regelzeile, Karten und Sieg nur im sicheren Feld
      const SF = sim.level.safe ? EBS.KnockoutHunt.SAFE : { top: 0, bottom: 0, right: 0 }, sw = W - SF.right, mx = sw / 2, yMax = H - SF.bottom;
      const edge = storm ? A.stormEdge(sim, z) : { ys: 0, k: 1 }, top = storm ? Math.max(0, edge.ys) + 40 : burn || snake ? Math.max(150, SF.top + 40) : H * 0.2;
      const winFade = sim.winnerT >= 0 ? Math.max(0, 1 - (now - sim.winnerT) / 0.3) : 1;
      // 1 · Regelzeile: in der Wolke; blendet aus, wenn die Wolke aus dem Bild fährt
      if (sim.winnerT < 0) {
        const y = storm ? edge.ys - 300 * edge.k : burn || snake ? Math.max(92, SF.top + 72) : H * 0.07, k = (storm ? Math.max(0, Math.min(1, (edge.ys - 160 * edge.k) / (60 * edge.k))) : 1) * ((storm || burn || snake) && z.t0 >= 0 ? Math.max(0, Math.min(1, (z.t0 + 3.2 - now) / 0.4)) : 1);   // in der Wolke nur die ersten drei Sekunden
        if (k > 0) { if (lava) { g.save(); g.shadowColor = '#ff5a00'; g.shadowBlur = 30; } const two = rule.includes('\n'), size = two ? 82 : burn ? 62 : snake ? 84 : 54; rule.split('\n').forEach((line, i) => A.text(g, line, mx, Math.max(70, y) + i * size * 1.08, size, { align: 'center', weight: 900, spacing: snake ? 6 : 3, color: lava || snake ? '#ffe28a' : burn ? '#ffd98a' : '#fff3c4', outline: true, alpha: k, max: sw * 0.92 })); if (lava) g.restore(); }
      }
      const scr = (x, y) => [W / 2 + (x - cam.x) * cam.z, H / 2 + (y - cam.y) * cam.z];
      const placed = [], free = (b) => !placed.some((p) => b.x0 < p.x0 + p.w && p.x0 < b.x0 + b.w && b.y0 < p.y0 + p.h + 6 && p.y0 < b.y0 + b.h + 6);
      // 2 · Fang-Karten: NAME ZAPPED! unter der Getroffenen, seitlich zur Bildmitte versetzt
      for (const q of sim.notes) {
        if (q.kind !== 'out' || now < q.t || now - q.t >= 2.2) continue;
        const M = sim.roster[q.rid], age = now - q.t, k = fade(age, 0.1, 1.6, 0.4) * (sim.winnerT >= 0 && q.t < sim.winnerT ? winFade : 1);
        if (k <= 0) continue;
        const [x, y] = scr(q.x, q.y), rise = 20 * Math.min(1, age / 0.4);
        let cx = Math.max(230, Math.min(sw - 230, x + (x > mx ? -150 : 150))), cy = Math.max(top + 30, Math.min(Math.min(H * 0.9, yMax - 50), y + 2.4 * sim.r * cam.z + 30 - rise));
        let b = this.huntTag(g, `${M.name} ${kind.word}!`, cx, cy, color, 0, true);
        // lava (J10): Die Fänge liegen knapp über der Zone unten, dort stapeln die Karten nach oben
        for (let n = 0; n < 6 && !free(b); n++) { cy += (lava ? -1 : 1) * (b.h + 8); b = this.huntTag(g, `${M.name} ${kind.word}!`, cx, cy, color, 0, true); }
        placed.push(this.huntTag(g, `${M.name} ${kind.word}!`, cx, cy, color, k));
      }
      // 3 · Glück und Pech (SHORTCUT, BOUNCE, SPEED STRIP, STUCK IN GUM): kleine Karte mit Bild der Murmel, die zwei jüngsten
      // lava (J10, 14.12.): Tempo-Kapseln in ihrer Farbe
      const capCol = (q) => ((lava || snake) && q.kind === 'luck' && A.capColor ? A.capColor(q.what) : null);
      // snake (J11): OOPS! über dem Kopf, wenn die Schlange sich fast selbst beißt
      if (snake) for (const q of sim.notes) {
        if (q.kind !== 'arena' || q.what !== 'oops' || now < q.t || now - q.t > 1.1) continue;
        const [x, y] = scr(q.x, q.y), k = fade(now - q.t, 0.08, 0.7, 0.3) * winFade;
        A.text(g, 'OOPS!', Math.max(150, Math.min(sw - 150, x)), Math.max(top + 40, Math.min(yMax - 60, y - 150 - 30 * Math.min(1, (now - q.t) / 0.4))), 64, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#b6ff3c' });
      }
      const lp = sim.notes.filter((q) => (q.kind === 'luck' || q.kind === 'bad') && !q.back && now >= q.t && now - q.t < 1.8).slice(-2);
      for (const q of lp) {
        const col = capCol(q), label = `${q.what}!`;
        const age = now - q.t, k = fade(age, 0.12, 1.2, 0.45) * winFade, M = sim.roster[q.rid], [x, y] = scr(q.x, q.y);
        let sy = Math.max(top + 90, Math.min(Math.min(H * 0.86, yMax - 20), y - 1.6 * sim.r * cam.z - 26 * Math.min(1, age / 0.4)));
        let b = this.outTag(g, M, label, x, sy, k, true, col);
        for (let n = 0; n < 6 && !free(b); n++) { sy += b.h + 8; b = this.outTag(g, M, label, x, sy, k, true, col); }
        placed.push(this.outTag(g, M, label, x, sy, k, false, col || (q.kind === 'bad' ? 'bad' : true)));
      }
      // Funkenflug (J9): SPARK! über dem Brandloch, solange es brennt
      if (burn && sim.winnerT < 0) for (const s of A.sparkList(sim, z)) {                    // lava: LAVA BOMB! links neben der Bombe (rechts oben steht im Finale EXIT)
        // ab dem Abflug bis kurz nach dem Aufschlag; fällt jemand hinein, übernimmt das BURNED-Schild
        const v = now - s.a, end = s.w + (lava ? 0.15 : 0.5);                 // lava: weg beim Aufschlag (Karten darunter)
        if (v < 0 || v > end || z['sv' + s.k] >= 0) continue;
        // das Wort reitet auf dem Funken (über dem Feld, weg von den BURNED-Schildern) und bleibt über der Stelle stehen
        const [hx, hy] = lava ? A.bombHead(s, z.ey, now) : A.sparkHead(s, now), [x, y] = scr(hx, hy), k = fade(v, 0.1, end - 0.4, 0.3);
        A.text(g, lava ? 'LAVA BOMB!' : 'SPARK!', Math.max(lava ? 200 : 130, Math.min(sw - 130, lava ? x - 210 : x)), Math.max(top + 40, Math.min(yMax - 60, y - 2.6 * sim.r * cam.z)), 50, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#ffb347' });
      }
      // 4 · Sieg
      if (sim.winnerT >= 0 && sim.winner >= 0) {
        const k = fade(now - sim.winnerT, 0.2, 99, 0.3), win = (sim.level.show && sim.level.show.win) || 'ESCAPED!';
        // lava (J10): Karte über Siegerin und EXIT-Schild (sonst läge sie quer über dem Ausgang), im sicheren Feld
        const wu = lava || snake ? sim.runners.find((u) => u.rid === sim.winner) : null, wy = wu ? scr(wu.pm.x, wu.pm.y)[1] : 0;
        // snake (J11): über der Siegerin, liegt sie oben, darunter (immer im sicheren Feld)
        const sy = snake ? (wy > (SF.top + yMax) / 2 - 100 ? Math.max(SF.top + 110, wy - 300) : Math.min(yMax - 110, wy + 330)) : 0;
        A.text(g, `${sim.roster[sim.winner].name} ${win}`, mx, snake ? sy : wu ? Math.max(SF.top + 90, wy - 420) : sim.level.safe ? (SF.top + yMax) / 2 - 40 : H * 0.42, snake ? 110 : 120, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#fff3c4', max: sw * 0.9 });
      }
    }
    /** Fang-Karte der Jagd (Stilbibel 4.1): dunkles Schild mit heller Schrift in der Farbe des Jägers, Mitte (x, y).
     *  dry: nur das Rechteck (zum Stapeln). */
    huntTag(g, label, x, y, color, k, dry) {
      const size = 40;
      g.save(); g.font = `900 ${size}px ${A.S.font}`; if ('letterSpacing' in g) g.letterSpacing = '1px';
      const xr = this.sim.level.safe ? this.sim.W - EBS.KnockoutHunt.SAFE.right : this.sim.W;
      const w = g.measureText(label).width + size * 1.1, h = size * 1.55, x0 = Math.max(16, Math.min(xr - 16 - w, x - w / 2)), y0 = y - h / 2;
      if (dry) { g.restore(); return { x0, y0, w, h }; }
      g.globalAlpha = k; g.fillStyle = 'rgba(20,16,34,0.88)'; g.beginPath(); g.roundRect(x0, y0, w, h, h * 0.32); g.fill();
      g.lineWidth = 3; g.strokeStyle = color; g.stroke();
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x0 + w / 2, y + size * 0.04);
      g.restore();
      return { x0, y0, w, h };
    }

    /** Liga quer (R50): weicher dunkler Saum hinter der Anzeige oben (Stufe links, Zahl rechts). */
    topShade(g) {
      const W = this.sim.W, gr = g.createLinearGradient(0, 0, 0, 170);
      gr.addColorStop(0, 'rgba(10,24,44,0.42)'); gr.addColorStop(1, 'rgba(10,24,44,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, 170);
    }

    levelOverlay(g) {
      const sim = this.sim, W = sim.W, H = sim.H, short = sim.format === 'short', sec = sim.sec, lv = sim.level;
      if (!this.hud || sim.cfg.display === 'off') return;
      // Zwei Rennen (G9): eigene Karten, RACE n vor der Stufe, Titel des Podests (sim.labels, nur Darstellung)
      const L = sim.labels || {};
      // Einstiegsflug: nur die Karte, keine Anzeige
      // titleInIntro (R44): erste Karte in der ersten Hälfte des Flugs, die zweite (Titel, Stufen) ab der Mitte bis zum Start
      const both = lv.titleInIntro || sim.R.titleInIntro, half = sim.introT / 2, ll = landLiga(sim);
      const readyCard = () => L.ready || [lv.title, sim.introT ? `${lv.stages || sim.sections.length} STAGES. ONE CHAMPION.` : `${sim.roster.length} MARBLES. ONLY THE FASTEST GO ON.`];
      if (sim.phase === 'intro') {
        // Liga quer (R50): erste Zeile lädt zum Mitfiebern ein und steht schon im ersten Bild
        const first = ll ? (L.intro ? [`${sim.roster.length} MARBLES. PICK YOURS.`, `${L.intro[0].replace(/^\d+ MARBLES\. /, '')} ${L.intro.slice(1).join(' ')}`.trim()] : [`${sim.roster.length} MARBLES. PICK YOURS.`])
          : L.intro || (both ? [`${sim.roster.length} MARBLES. ONE COURSE.`] : [`${sim.roster.length} MARBLES. ONE COURSE.`, 'ONLY THE FASTEST GO ON.']);
        if (!both) this.card(g, first, fade(sim.phaseT, 0.6, sim.introT - 1.8, 0.8));
        else if (sim.phaseT < half) this.card(g, first, ll ? fade(sim.phaseT + 0.01, 0.01, half - 0.4, 0.35) : fade(sim.phaseT, 0.4, half - 0.8, 0.35));
        else this.card(g, readyCard(), fade(sim.phaseT - half, 0.35, 99, 0));
        return;
      }
      const podium = sim.podiumT >= 0 && sim.t >= sim.podiumT;
      const alive = sim.roster.filter((m) => m.alive).length, since = sim.t - Math.max(sim.secT, (sim.introT || 0) + sim.R.ready);
      // Murmel-Liga (Bauplan B2): eigene Anzeige im Short, gewählt vom Level (hud) oder für eine Vorschau per Parameter
      const hud = sim.cfg.hud || lv.hud;
      // Seitenflächen im Querformat (R51 ONE BY ONE, levels/onebyone-art.js): eigene Anzeige, in der Mitte die der Liga
      if (!short && lv.sides === 'onebyone' && EBS.KnockoutOneByOne && EBS.KnockoutOneByOne.overlay) { EBS.KnockoutOneByOne.overlay(this, g); return; }
      if (lv.santa) { EBS.KnockoutSantaArt.overlay(this, g); return; }
      if (lv.xmas) { EBS[`Knockout${lv.xmas}Art`].overlay(this, g); return; }
      if (short && sim.hunt) { this.huntShort(g); return; }             // Jagd im Short (J2): nur Regelzeile, Marke, Karten
      if (!short && lv.sides === 'months' && EBS.KnockoutMonths && EBS.KnockoutMonths.overlay) { EBS.KnockoutMonths.overlay(this, g); return; }
      if (short && hud && hud !== 'classic') { this.ligaOverlay(g, since, alive, hud); return; }
      if (!short && sim.hunt) { this.huntOverlay(g, alive, podium); return; }
      if (short) {
        if (sim.secNo === 0 && sim.t < 3.2) {
          // Schon im ersten Bild voll sichtbar (Vorschaubild des Shorts)
          A.text(g, sim.hook || 'PICK YOUR COLOR!', W / 2, H * 0.42, 96, { align: 'center', weight: 900, spacing: 1, outline: true, alpha: fade(sim.t + 0.01, 0.01, 2.6, 0.5), max: W * 0.9 });
        } else if (!sec.placeholder && since >= 0 && since < 2.2) {
          // Finale: groß FINAL, darunter wie viele um den Sieg fahren
          const k = fade(since, 0.15, 1.5, 0.5);
          A.text(g, sec.fin ? 'FINAL' : `${sim.nIn} → TOP ${sim.keep}`, W / 2, H * 0.42, 112, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, max: W * 0.9 });
          A.text(g, sec.fin ? `${sim.nIn} MARBLES. ONE WINNER.` : sec.title, W / 2, H * 0.42 + 76, 40, { align: 'center', weight: 800, spacing: 5, color: A.S.sub, alpha: k, max: W * 0.9 });
        }
      } else {
        const no = sim.secNo + 1, n = lv.stages || sim.sections.length;
        if (sim.phase !== 'end' && !sec.placeholder && sim.winnerT < 0) {
          // Liga quer (R50): dunkler Saum oben und Schrift mit Rand, damit sie auf dem hellen Schnee lesbar bleibt
          if (ll) this.topShade(g);
          A.text(g, `${L.tag || ''}STAGE ${no}/${n}`, 56, 80, 46, { weight: 900, spacing: 1, outline: ll });
          A.text(g, sec.title, 58, 122, 28, { weight: 800, spacing: 3, color: ll ? '#d6ecff' : A.S.sub, outline: ll });
          A.text(g, sec.fin ? `${alive} LEFT · ONE WINS` : `${alive} LEFT · TOP ${sim.keep}`, 1790, 80, 46, { weight: 900, align: 'right', spacing: 1, outline: ll });
        }
        if (!podium) A.outTube(g, sim, 1856, 178, 1012, 56);
        if (sim.phase !== 'end' && !podium && sim.cfg.bar !== 'off') this.courseBar(g);
        // Nach dem Einstiegsflug steht dessen Satz schon im Bild; die Karte nennt dann Stufen und Ziel
        if (sim.phase === 'ready') this.card(g, readyCard(), both ? fade(sim.phaseT, 0, sim.R.ready - 0.5, 0.4) : fade(sim.phaseT + 0.3, 0.3, sim.R.ready - 0.9, 0.5));
        else if (!sec.placeholder && since >= 0 && since < 1.4) this.card(g, [`STAGE ${no}`, sec.title], fade(since, 0.1, 0.9, 0.4), true);
        // Liga quer (R50): zur Hälfte des Rennens einmal die Einladung, eine neue Murmel zu wählen
        else if (ll && sim.secNo === Math.floor(n / 2) && !sec.placeholder && sim.winnerT < 0 && since >= 1.6 && since < 5.2) {
          this.card(g, ['YOUR MARBLE IS OUT?', 'PICK A NEW ONE'], fade(since - 1.6, 0.3, 2.8, 0.5));
        }
      }
      const now = sim.t, outs = sim.notes.filter((x) => x.kind === 'out' && now - x.t < 2.0);
      if (outs.length) {
        const names = outs.map((x) => sim.roster[x.rid].name), k = fade(now - outs[0].t, 0.15, 1.4, 0.45);
        const line = names.length === 1 ? `${names[0]} IS OUT` : names.length === 2 ? `${names[0]} & ${names[1]} ARE OUT`
          : names.length === 3 ? `${names[0]}, ${names[1]} & ${names[2]} ARE OUT` : `${names.length} ARE OUT`;
        // THE AVALANCHE (eigene Kamera-Werte): Die Karte der nächsten Stufe kommt schon 0,6 s nach dem Schließen, darum
        // steht die Zeile dort unter dem Kartenband statt in der Bildmitte
        A.text(g, line, W / 2, short ? H * 0.56 : lv.cam ? H * 0.68 : H * 0.5, short ? 78 : 64, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#ffd9d4', max: W * 0.9 });
      }
      const traps = sim.notes.filter((x) => x.kind === 'traps' && now - x.t < 1.8);
      if (traps.length) A.text(g, 'TRAPS CLOSED', W / 2, short ? H * 0.62 : H * 0.58, short ? 56 : 40, { align: 'center', weight: 900, spacing: 3, color: '#b8f5c8', alpha: fade(now - traps[0].t, 0.15, 1.2, 0.45) });
      // Starttor im Finale: alle warten, gleich geht es los
      const sprint = sim.notes.find((x) => x.kind === 'sprint' && now - x.t < 2.6);
      if (sprint) A.text(g, 'FINAL SPRINT', W / 2, short ? H * 0.3 : 250, short ? 80 : 60, { align: 'center', weight: 900, spacing: 4, outline: true, color: '#ffe9a8', alpha: fade(now - sprint.t, 0.15, 1.9, 0.5), max: W * 0.9 });
      // Kurze Einblendung: neue Führende oder großer Sprung (höchstens eine je 4 s, aus dem Zustand)
      const hl = sim.notes.filter((x) => (x.kind === 'leader' || x.kind === 'jump') && now - x.t < 2.2).pop();
      if (hl && sim.winnerT < 0 && !(hl.kind === 'leader' && sim.leader !== hl.rid)) {   // Führung schon wieder verloren: weg
        const name = sim.roster[hl.rid].name, line = hl.kind === 'leader' ? `NEW LEADER: ${name}` : `${name} +${hl.n} PLACES!`;
        A.text(g, line, W / 2, short ? H * 0.2 : 176, short ? 54 : 34, { align: 'center', weight: 900, spacing: 3, outline: true, color: hl.kind === 'leader' ? '#ffe9a8' : '#c9f3ff', alpha: fade(now - hl.t, 0.15, 1.6, 0.45), max: W * 0.9 });
      }
      // Podest (Langvideo): ersetzt die Siegerzeile
      if (podium) { this.podium(g, sim.t - sim.podiumT); return; }
      // Sieg: groß der Name, bei knappem Einlauf darunter PHOTO FINISH (beides aus dem Zustand, bis zum Ende)
      if (sim.winnerT >= 0 && sim.winner >= 0) {
        const k = fade(now - sim.winnerT, 0.2, 99, 0.3), y = short ? H * 0.42 : H * 0.46;
        A.text(g, `${sim.roster[sim.winner].name} WINS${L.win || ''}!`, W / 2, y, short ? 120 : 96, { align: 'center', weight: 900, spacing: 2, outline: true, alpha: k, color: '#fff3c4', max: W * 0.9 });
        const ph = sim.notes.find((x) => x.kind === 'photo');
        if (ph) A.text(g, 'PHOTO FINISH', W / 2, y + (short ? 92 : 74), short ? 52 : 40, { align: 'center', weight: 900, spacing: 6, outline: true, color: '#c9f3ff', alpha: fade(now - ph.t, 0.15, 99, 0.3) });
      }
    }
  }

  // ======================================================================= Zwei Rennen (R43 Teil 2, Paket G9)
  // Das laufende Rennen zeichnet ein LevelPainter (beim Wechsel zu Rennen 2 neu vorbereitet, die Kacheln hängen am
  // Level des Rennens); darüber die Tabellen und das Podest der Gesamtwertung. Alle Zeiten aus dem Zustand der Serie.
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  class SeriesPainter {
    constructor(sim, scale = 1) { this.sim = sim; this.scale = scale; this.hud = true; this.cache = null; this.front = null; this.inner = new LevelPainter(sim.cur, scale); }
    setSim(sim) { this.sim = sim; this.inner.setSim(sim.cur); }
    dispose() { this.inner.dispose(); }

    paint(g) {
      const s = this.sim, X = EBS.KnockoutSeries, ph = s.phase, age = s.phaseT;
      if (this.inner.sim !== s.cur) this.inner.setSim(s.cur);
      // Anzeige des Rennens aus, sobald eine Tabelle oder das Podest der Gesamtwertung steht
      const over = ph === 'table1' || ph === 'table2' || ph === 'champion' || ph === 'end';
      this.inner.hud = this.hud && !over;
      this.inner.paint(g);
      if (!this.hud || s.cfg.display === 'off') return;
      if (ph === 'table1' || ph === 'table2') {
        // Übergang: erst blendet das Podest des Rennens aus, dann die Tabelle ein (die Titel stehen an derselben Stelle)
        const race = s.cur;
        if (age < 0.35 && race.podium && race.podiumT >= 0) this.inner.podium(g, race.t - race.podiumT, null, null, null, 1 - age / 0.35);
        const inn = clamp01(age / 0.25), a = clamp01((age - 0.2) / 0.35);
        if (ph === 'table1') {
          // Nach Rennen 1: steht, bis der Flug von Rennen 2 (hinter ihr) fast vorbei ist; beim Wechsel fast deckend
          const total = X.HOLD1 + (s.runs[0].R.intro || 7), out = clamp01((total - age) / 0.8), bump = clamp01(1 - Math.abs(age - X.HOLD1) / 0.35);
          this.table(g, s.tables[0], false, age, Math.min(a, out), Math.min(inn, out) * (0.8 + 0.17 * bump));
        } else this.table(g, s.tables[1], true, age, a, inn * 0.82);
      } else if (over) {
        // Podest der Gesamtwertung: die Tabelle blendet aus, das Podest wächst kurz danach
        const tab = s.tables[1], top = tab.slice(0, 3), t = ph === 'champion' ? age : X.CHAMP + age;
        if (t < 0.75) this.table(g, tab, true, X.TABLE2 + t, clamp01(1 - t / 0.3), 0.82 * clamp01(1 - t / 0.75));
        if (t > 0.25) this.inner.podium(g, t - 0.25, top.map((r) => r.rid), 'CHAMPION', top.map((r) => r.total));
        const M = s.runs[0].roster[top[0].rid];
        A.text(g, `${M.name} · ${top[0].total} POINTS FROM TWO RACES`, s.W / 2, 212, 30, { align: 'center', weight: 800, spacing: 4, color: A.S.sub, alpha: clamp01((t - 0.7) / 0.5) });
      }
    }

    /** Gesamtwertung, die ersten zehn. final: Spalten je Rennen und Gesamt, Zeilen erscheinen von Platz 10 bis 1 (zur
     *  selben Zeit wie die Töne in series.js), darunter der Abstand des Siegers. a: Deckkraft der Tabelle, dim: der
     *  Abdunklung dahinter. */
    table(g, tab, final, age, a, dim) {
      const s = this.sim, X = EBS.KnockoutSeries, W = s.W, H = s.H, names = s.runs[0].roster, rows = tab.slice(0, 10), n = rows.length;
      const x0 = 420, x1 = 1500, cy = (k) => 290 + (k - 1) * 64;
      if (dim > 0) { g.save(); g.globalAlpha = dim; g.fillStyle = '#04070d'; g.fillRect(0, 0, W, H); g.restore(); }
      if (a <= 0) return;
      A.text(g, final ? 'FINAL STANDINGS' : 'STANDINGS AFTER RACE 1', W / 2, 128, 66, { align: 'center', weight: 900, spacing: 5, alpha: a, color: '#fff3c4' });
      A.text(g, `POINTS FOR THE TOP 10: ${X.POINTS.join(' · ')}`, W / 2, 178, 26, { align: 'center', weight: 800, spacing: 4, alpha: a, color: A.S.sub });
      const head = { align: 'center', weight: 800, spacing: 3, alpha: a * 0.8, color: A.S.sub, baseline: 'middle' };
      if (final) { A.text(g, 'RACE 1', 1150, 236, 22, head); A.text(g, 'RACE 2', 1290, 236, 22, head); A.text(g, 'TOTAL', x1 - 40, 236, 22, { ...head, align: 'right' }); }
      else A.text(g, 'POINTS', x1 - 40, 236, 22, { ...head, align: 'right' });
      const at0 = final ? X.REVEAL0 : 0.5, gap = final ? X.REVEAL_GAP : 0.12;
      rows.forEach((r, i) => {
        const k = i + 1, rk = clamp01((age - (at0 + (n - k) * gap)) / 0.3);
        if (rk <= 0) return;
        const y = cy(k), dx = (1 - rk) * 60, al = a * rk, M = names[r.rid];
        g.save(); g.globalAlpha = al; g.fillStyle = k === 1 ? 'rgba(227,178,60,0.26)' : 'rgba(255,255,255,0.07)';
        g.beginPath(); g.roundRect(x0 + dx, y - 27, x1 - x0, 54, 12); g.fill(); g.restore();
        const o = { weight: 900, baseline: 'middle', alpha: al };
        A.text(g, String(k), x0 + 70 + dx, y + 1, 32, { ...o, align: 'right' });
        g.save(); g.globalAlpha = al; A.marble(g, x0 + 116 + dx, y, 20, M.name, M.color, 0.4 + k, { noShadow: true, band: M.band, cm: M.cm }); g.restore();
        A.text(g, M.name, x0 + 158 + dx, y + 1, 32, { ...o, spacing: 2 });
        if (final) {
          const c = { ...o, align: 'center', weight: 800, color: A.S.sub };
          A.text(g, String(r.p[0]), 1150 + dx, y + 1, 30, c); A.text(g, String(r.p[1]), 1290 + dx, y + 1, 30, c);
        }
        A.text(g, String(r.total), x1 - 40 + dx, y + 1, 36, { ...o, align: 'right', color: k === 1 ? '#ffe9a8' : A.S.text });
      });
      // Abstand des Siegers (Schlusstabelle, kurz nach Platz 1); Gleichstand entscheidet Rennen 2
      if (final && n > 1) {
        const k = clamp01((age - (at0 + (n - 1) * gap + 0.9)) / 0.4), m = rows[0].total - rows[1].total, who = names[rows[0].rid].name;
        const line = m > 0 ? `${who} WINS THE TITLE BY ${m} POINT${m === 1 ? '' : 'S'}` : `${who} WINS THE TITLE ON THE RACE 2 RESULT`;
        if (k > 0) A.text(g, line, W / 2, 960, 44, { align: 'center', weight: 900, spacing: 3, outline: true, alpha: a * k, color: '#ffe9a8', max: W * 0.9 });
      } else if (!final) {
        A.text(g, 'NEXT: RACE 2 · NEW STARTING ORDER', W / 2, 960, 34, { align: 'center', weight: 900, spacing: 4, alpha: a * clamp01((age - 2) / 0.5), color: '#c9f3ff' });
      }
    }
  }

  EBS.KnockoutRender = { Painter, LevelPainter, SeriesPainter };
})(typeof window !== 'undefined' ? window : globalThis);
