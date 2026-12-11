/* Marble Knockout · Baukasten (R43/M2, M3)
 *
 * Ein Builder setzt eine Bahn aus Bausteinen zusammen: feste Bahnstücke (Kapseln im Physik-Kern) und bewegte
 * Elemente (kinematische Körper). Jedes bewegte Teil ist eine reine Funktion der Bahnzeit t oder hängt an einem
 * Ereignis, dessen Zeitpunkt im Zustand des Elements steht (Weiche, Brücke, Tore, Fallen). Geschwindigkeiten der
 * Körper kommen aus zentralen Differenzen der Lage, damit Schieben und Mitnehmen stimmen.
 *
 * Maße in Welt-Einheiten. r = Murmelradius, d = 2r, rad = halbe Bahnstärke. Winkel im Bogenmaß, y zeigt nach unten:
 * Ein positiver Winkel dreht im Bild im Uhrzeigersinn.
 *
 * Masken: Bit 1 ist die Grundbahn. Trommel, Ringe und Labyrinth liegen auf Bit 2; eine Murmel stößt erst mit ihnen
 * zusammen, wenn sie in deren Innenraum angekommen ist (Zone). So fällt sie „von vorn“ hinein wie in eine offene Trommel.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { sin, cos, PI, TAU } = EBS.KnockoutMath;
  const HD = 1e-4;
  const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
  const ease = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
  const fmod = (a, m) => a - Math.floor(a / m) * m;
  const lerp = (a, b, u) => a + (b - a) * u;
  /** Grundwerte der Zonen (T3) je Art; der Baustein area() darf jeden Wert überschreiben. */
  const AREA_KINDS = {
    sticky: { vmax: 150, fric: 0.9, report: { kind: 'bad', label: 'STICKY' } },       // U1 / P2: kriecht
    ice: { fric: 0.01, rest: 0.12 },                                                  // P3: rutscht, bremst nicht
    rubber: { rest: 0.92 },                                                           // P4: alles federt doppelt
    speed: { acc: 2600, vcap: 950, report: { kind: 'luck', label: 'SPEED STRIP' } },  // G7 / P5: schießt los
    moon: { g: 0.25 },                                                                // P8: schwebt
    blower: { fy: -3000, vcap: 420 },                                                 // P9: pustet nach oben
    magnet: { pull: null },                                                           // P10
  };

  /** Zeit-Verzerrung für bewegte Teile (Murmel-Liga T4): Ein Ereignis lässt ein Teil eine Weile schneller oder
   *  langsamer laufen (HURRY UP!, DOUBLE SPEED!, FREEZE!). Gibt tau(t) zurück: stetig, hängt nur am Zustand des
   *  Bausteins (warpOff, warpAt, warpUntil, warpK), also Seek-fest. Ohne Ereignis ist tau(t) genau t.
   *  setWarp(t, k, dur): ab t für dur Sekunden k-fach; ein laufendes Ereignis wird dabei abgelöst. */
  function warpable(el) {
    el.warpOff = 0; el.warpAt = 0; el.warpUntil = 0; el.warpK = 1;
    const cur = (t) => (el.warpK - 1) * Math.max(0, Math.min(t, el.warpUntil) - el.warpAt);
    el.setWarp = (t, k, dur) => { el.warpOff += cur(t); el.warpAt = t; el.warpUntil = t + dur; el.warpK = k; };
    el.warpState = () => [el.warpOff, el.warpAt, el.warpUntil, el.warpK];
    el.tau = (t) => t + el.warpOff + cur(t);
    return el.tau;
  }
  /** Pose mit Geschwindigkeiten aus zentralen Differenzen; fn(t) → { x, y, a }. */
  function kin(fn) {
    return (t) => {
      const p = fn(t), q0 = fn(t - HD), q1 = fn(t + HD);
      return { x: p.x, y: p.y, a: p.a, vx: rate(q0.x, p.x, q1.x, JUMP), vy: rate(q0.y, p.y, q1.y, JUMP), w: rate(q0.a, p.a, q1.a, JUMP_A) };
    };
  }
  // Springt die Lage genau zwischen zwei Abtastpunkten (zum Beispiel Planke: Wackeln → Fallen), ergäbe die zentrale
  // Differenz eine riesige Geschwindigkeit, und das Teil schlüge eine Murmel quer über die Bahn. Dann gilt die glatte
  // Seite. Glatte Bewegungen und Knicke liegen weit unter den Grenzen und bleiben Bit für Bit gleich.
  const JUMP = 5000, JUMP_A = 20;
  function rate(q0, p, q1, lim) {
    const b = (p - q0) / HD, f = (q1 - p) / HD, d = f - b;
    if (d > lim || d < -lim) return (f < 0 ? -f : f) < (b < 0 ? -b : b) ? f : b;
    return (q1 - q0) / (2 * HD);
  }
  /** Punkt auf einem Linienzug pts (Bogenlängen cum) bei Anteil k (0 bis 1). */
  function polyAt(pts, cum, k) {
    const s = Math.max(0, Math.min(1, k)) * cum[cum.length - 1];
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const f = cum[i] > cum[i - 1] ? (s - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  }
  /** Kreisbogen als Punktliste (48 Teile je Vollkreis). */
  function arcPts(cx, cy, R, a0, a1, segs) {
    const n = segs || Math.max(2, Math.ceil(Math.abs(a1 - a0) / TAU * 48)), out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + R * cos(a), cy + R * sin(a)]); }
    return out;
  }
  /** Kreis mit Lücken als lokale Kapseln; gaps = [{ at, w }] (Winkel, Bogenlänge). */
  function ringShapes(R, rad, gaps, mask, segs = 48) {
    const out = [], step = TAU / segs;
    const inGap = (a) => gaps.some((g) => { const d = Math.abs(fmod(a - g.at + PI, TAU) - PI); return d < g.w / 2 / R; });
    for (let i = 0; i < segs; i++) {
      const a0 = i * step, a1 = a0 + step;
      if (inGap(a0) || inGap(a1) || inGap((a0 + a1) / 2)) continue;
      out.push({ ax: R * cos(a0), ay: R * sin(a0), bx: R * cos(a1), by: R * sin(a1), rad, mask });
    }
    return out;
  }

  class Builder {
    /** o: { r, T, W, H, rng (EBS.RNG oder null), jitter (Anteil der Periode, Standard 0.1) } */
    constructor(world, o) {
      this.world = world; this.r = o.r; this.d = 2 * o.r; this.T = o.T; this.rad = o.T / 2; this.W = o.W; this.H = o.H;
      this.rng = o.rng || null; this.jit = o.jitter === undefined ? 0.1 : o.jitter;
      this.tracks = []; this.pegs = []; this.elements = []; this.zones = []; this.pits = []; this.signs = []; this.decor = [];
      this.path = null; this.start = null; this.finish = null; this.knockoutY = o.H + 3 * o.r;
    }
    /** Zufälliger Takt-Versatz (±jitter der Periode) aus dem Bahn-Seed. */
    phase(period) { return this.rng ? (this.rng.next() * 2 - 1) * this.jit * period : 0; }

    // ---------------------------------------------------------------- feste Teile
    /** Bahnstück als Polylinie. o: { rad, kind: 'track'|'wall'|'net'|'glass', rest, fric, mask, tag, front, hidden } */
    track(pts, o = {}) {
      const rad = o.rad || this.rad, shapes = [];
      for (let i = 0; i < pts.length - 1; i++) {
        shapes.push(this.world.addStatic({ ax: pts[i][0], ay: pts[i][1], bx: pts[i + 1][0], by: pts[i + 1][1], rad,
          rest: o.rest, fric: o.fric, mask: o.mask || 1, tag: o.tag || o.kind || 'track' }));
      }
      if (!o.hidden) this.tracks.push({ pts, w: 2 * rad, kind: o.kind || 'track', front: !!o.front });
      return shapes;
    }
    wall(pts, o = {}) { return this.track(pts, { ...o, kind: 'wall' }); }
    /** Fangnetz: weich, kaum Rückprall, viel Reibung. */
    net(pts, o = {}) { return this.track(pts, { rest: 0.02, fric: 0.8, ...o, kind: 'net', tag: 'net' }); }
    peg(x, y, rad) {
      rad = rad || this.d * 0.15;
      this.world.addStatic({ ax: x, ay: y, bx: x, by: y, rad, tag: 'peg', rest: 0.35 });
      this.pegs.push({ x, y, rad, kind: 'peg' });
    }
    /** Nagelfeld im Dreiecksraster: Reihen ab (x0, y0), Abstand dx, Reihenabstand dy; jede zweite Reihe versetzt. */
    pegField({ x0, y0, cols, rows, dx, dy, rad, skip }) {
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) {
        const x = x0 + i * dx + (j % 2) * dx / 2, y = y0 + j * dy;
        if (!skip || !skip(x, y, i, j)) this.peg(x, y, rad);
      }
    }
    bumper(x, y, rad) {
      rad = rad || this.d * 0.45;
      this.world.addStatic({ ax: x, ay: y, bx: x, by: y, rad, tag: 'bumper', rest: 1.0, kick: 420 });
      this.pegs.push({ x, y, rad, kind: 'bumper' });
    }
    /** Grube: weicher dunkler Bereich, optional mit Warnstreifen. kill: Wer tiefer als depth hineinfällt, ist raus
     *  (Gefahr mitten im Bild, ohne dass der Weg bis zum unteren Rand frei sein muss).
     *  Nur für die Zeichnung im Gesamtlevel (G8): o.look 'out' = OUT-Kiste; o.mouth { xa, ya, xb, yb } = Bahn-Enden an
     *  der Öffnung eines Schachts. Die Simulation liest beides nicht.
     *  o.jail (R44): Grube über einem Gefängnis; wer hineinfällt, ist raus, bleibt aber liegen und sichtbar (levelsim). */
    pit(x0, x1, y0, y1, o = {}) {
      const p = { x0, x1, y0, y1, stripes: o.stripes !== false, kill: !!o.kill, depth: o.depth || this.d * 1.3 };
      if (o.look) p.look = o.look;
      if (o.mouth) p.mouth = o.mouth;
      if (o.jail) p.jail = true;
      if (o.how) p.how = o.how;                 // Grund für das Aus in dieser Grube (Murmel-Liga T1, liga.js)
      if (o.tagBelow !== undefined) p.tagBelow = o.tagBelow;   // Aus-Karten unter diese Höhe statt über die Grube (nur Bild)
      this.pits.push(p);
    }
    sign(x, y, text, o = {}) { this.signs.push({ x, y, text, size: o.size || 24, h: o.h || 50 }); }
    /** Ideallinie für Fortschritt und Rangfolge. */
    setPath(pts) {
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.sqrt((pts[i][0] - pts[i - 1][0]) ** 2 + (pts[i][1] - pts[i - 1][1]) ** 2));
      this.path = { pts, cum, length: cum[cum.length - 1] };
    }
    /** Zone für Trommel, Ringe, Labyrinth: Wer innerhalb R ankommt, stößt nur noch mit Ebene inner zusammen (also
     *  nicht mit der Zulaufrinne davor); wer außerhalb Rout wieder herauskommt, bekommt outer (Grundbahn und Element). */
    zone(x, y, R, Rout, inner = 2, outer = 3) { this.zones.push({ id: this.zones.length, x, y, R, Rout, inner, outer }); }

    _add(el) { el.id = this.elements.length; this.elements.push(el); return el; }
    _body(shapes, fn, o = {}) {
      const b = this.world.addBody({ shapes, pose: kin(fn), tag: o.tag || '', enabled: o.enabled });
      b.look = o.look || 'metal'; b.hub = o.hub || 0; b.front = !!o.front;
      return b;
    }

    // ---------------------------------------------------------------- Start und Ziel
    /** Startrinne mit Tor: Murmeln liegen hinter (x, y) bergauf; dir = +1 nach rechts. Gibt die Bodenlinie zurück. */
    startChute({ x, y, dir = 1, slope = 6, n = 12, gap = 2, lead = 0 }) {
      const r = this.r, s = slope * PI / 180, len = (2 * r + gap) * n + r + 24;
      const ux = dir * cos(s), uy = sin(s);                           // bergab
      const back = [x - ux * len, y - uy * len], front = [x + ux * lead, y + uy * lead];
      this.track([back, front]);
      const nrm = dir > 0 ? [uy, -cos(s)] : [-uy, -cos(s)];            // Normale nach oben
      this.wall([[back[0] - ux * 2, back[1] - uy * 2], [back[0] - ux * 2 + nrm[0] * 3.2 * r, back[1] - uy * 2 + nrm[1] * 3.2 * r]]);
      const lift = r + this.rad + 0.5, slots = [];
      for (let i = 0; i < n; i++) {
        const k = r + 6 + i * (2 * r + gap);
        slots.push([x - ux * k + nrm[0] * lift, y - uy * k + nrm[1] * lift]);
      }
      const gate = this.gate({ x: x + ux * 2, y: y + uy * 2, h: 1.5 * r, mode: 'manual', open0: 0, kind: 'start' });
      this.start = { x, y, dir, slots, gate, floor: [back, front], ux, uy };
      return front;
    }
    /** Start-Regal: Murmeln liegen nebeneinander auf einer Reihe kleiner Klappen, die beim Start alle aufgehen. */
    /** flaps: Zahl der Klappen. Offen hängen sie fast senkrecht; kurze Klappen lassen darunter Platz für Murmeln. */
    /** pad: Abstand der äußeren Startplätze von den Seitenwänden (Standard 0). Ohne Rand lag die äußerste Murmel links
     *  genau über dem Scharnier der ersten Klappe an der Wand und klemmte dort beim Öffnen fest. */
    /** rows: 2 legt die Murmeln in zwei Reihen (R44): Plätze im halben Abstand, jede zweite liegt unten auf den Klappen,
     *  die anderen versetzt darüber in den Mulden; die Käfigwände sind dann 2 d höher. Mit 1 (Standard) wie bisher. */
    dropShelf({ x0, x1, y, n, flaps, pad = 0, rows = 1 }) {
      const r = this.r, rad = this.rad, k = flaps || Math.max(2, Math.round((x1 - x0) / (2.6 * this.d))), fw = (x1 - x0) / k;
      const top = rows === 2 ? y - 2.4 * r - 2 * this.d : y - 2.4 * r;
      this.wall([[x0 - rad, y + rad], [x0 - rad, top]]); this.wall([[x1 + rad, y + rad], [x1 + rad, top]]);
      const el = { type: 'gate', kind: 'shelf', x: (x0 + x1) / 2, y, s0: 0, s1: 0, at: -1, bodies: [], mode: 'manual' };
      el.frac = (t) => (el.at < 0 ? el.s1 : lerp(el.s0, el.s1, ease((t - el.at) / 0.22)));
      el.setOpen = (t, on) => { const f = el.frac(t); el.s0 = f; el.s1 = on ? 1 : 0; el.at = t; };
      el.state = () => [el.s0, el.s1, el.at];
      // Jede Klappe hat ihr Scharnier links und dreht nach unten (positiver Winkel)
      for (let i = 0; i < k; i++) {
        const hx = x0 + i * fw;
        el.bodies.push(this._body([{ ax: 0, ay: 0, bx: fw - 2, by: 0, rad }], (t) => ({ x: hx, y, a: 1.5 * el.frac(t) }), { look: 'trap', tag: 'gate' }));
      }
      this._add(el);
      if (rows === 2) {
        // Untere Reihe (gerade Plätze) von der Mitte nach außen, danach die obere; oben 0,8 d höher (berührt nicht)
        const half = (x1 - x0 - 2 * pad) / n, mid = (n - 1) / 2, y0 = y - rad - r - 0.5, y1 = y0 - 0.8 * this.d, lo = [], hi = [];
        for (let i = 0; i < n; i++) (i % 2 ? hi : lo).push(i);
        const byMid = (a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b;
        lo.sort(byMid); hi.sort(byMid);
        const at = (i, yy) => [x0 + pad + half * (i + 0.5), yy];
        this.start = { x: el.x, y, dir: 0, slots: [...lo.map((i) => at(i, y0)), ...hi.map((i) => at(i, y1))], gate: el };
        return el;
      }
      // Plätze: der Erste der Vorrunde in die Mitte, dann nach außen
      const step = (x1 - x0 - 2 * pad) / n, mid = (n - 1) / 2, idx = [];
      for (let i = 0; i < n; i++) idx.push(i);
      idx.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
      this.start = { x: el.x, y, dir: 0, slots: idx.map((s) => [x0 + pad + step * (s + 0.5), y - rad - r - 0.5]), gate: el };
      return el;
    }
    /** Deckel unter einem Loch: liegt verborgen tiefer und fährt beim Schließen der Fallen hoch (E4). */
    lid({ x0, y0, x1, y1, drop }) {
      const rad = this.rad * 0.8, dy = drop || this.d * 2.5, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      const el = { type: 'lid', closedAt: -1, bodies: [] };
      const f = (t) => (el.closedAt < 0 ? 0 : ease((t - el.closedAt) / 0.5));
      el.bodies.push(this._body([{ ax: x0 - mx, ay: y0 - my, bx: x1 - mx, by: y1 - my, rad }], (t) => ({ x: mx, y: my + dy * (1 - f(t)), a: 0 }), { look: 'lid', tag: 'lid', enabled: false }));
      el.update = () => { el.bodies[0].enabled = el.closedAt >= 0; };
      el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
      el.state = () => [el.closedAt];
      return this._add(el);
    }
    /** T2 Greifer (Murmel-Liga, Bauplan Abschnitt 12): feste Stellen, an denen eine Murmel gepackt wird.
     *  mode 'out'   Im Takt period geht reihum (order) eine Stelle aus spots auf, warn Sekunden vorher mit Ansage. Die
     *               nächste Murmel im Umkreis reach ist raus (Grund how) und wird in dur Sekunden an die Stelle gezogen.
     *               Höchstens max je Rennen; nach closeTraps schläft er.
     *  mode 'carry' Wer die erste Stelle von path berührt (Umkreis reach), wird in dur Sekunden den Weg entlang getragen
     *               und am Ende mit dem Tempo out losgelassen; danach bleibt der Eingang cool Sekunden zu.
     *  Getragene Murmeln stoßen nicht. Wer gepackt wird und wie gezählt wird, steht in levelsim.js (grabLogic); hier nur
     *  Bauwerte, Zustand und Takt. Der Takt läuft ab arm(t), das ruft der Ablauf beim Eintritt in den Abschnitt.
     *  Charge B (Welle 2): away [[x, y], …] trägt die Gepackte nach dem Heranziehen in awayDur Sekunden von der Stelle
     *  aus diesen Weg entlang (Greifarm zur Preiskiste, Ufo nach oben, Rüssel durch den Schlauch); note 'bad' meldet beim
     *  Tragen Pech statt Glück, silent gar nichts (Haken am Seil). skin wählt nur das Bild (art.js). */
    grabber({ mode = 'out', spots, path, order, period = 3, phase = 0, warn = 0.6, open = 0.5, reach, how = 'cuckoo', max = 1, dur = 0.4, cool = 4, out = [0, 300], skin, label,
      away, awayDur = 1, note, silent = false, look }) {
      const pts = mode === 'carry' ? path : spots, cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const pad = 2.5 * this.d, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const el = { type: 'grabber', mode, skin: skin || (mode === 'carry' ? 'tube' : 'cuckoo'), label: label || '', spots: pts, order: order || pts.map((_, i) => i),
        period, phase, warn, open, reach: reach || this.d * 1.1, how, max, dur, cool, out, bodies: [],
        box: { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad },
        t0: -1, lastK: -1, count: 0, closedAt: -1, heldRid: -1, heldT: -1, heldSpot: -1, hx: 0, hy: 0, readyAt: 0 };
      // away: ein Weg für alle Stellen oder je Stelle einer ([[[x, y], …], …]); look.box: weitere Punkte des Bildes
      // (Schiene, Maschine), damit die Darstellung den Baustein nicht zu früh weglässt
      const perSpot = !!away && Array.isArray(away[0][0]), grow = ([x, y]) => {
        el.box.x0 = Math.min(el.box.x0, x - pad); el.box.x1 = Math.max(el.box.x1, x + pad); el.box.y0 = Math.min(el.box.y0, y - pad); el.box.y1 = Math.max(el.box.y1, y + pad);
      };
      if (away) { el.away = away; el.awayDur = awayDur; for (const p of perSpot ? away.flat() : away) grow(p); }
      if (note) el.note = note;
      if (silent) el.silent = true;
      if (look) { el.look = look; for (const p of look.box || []) grow(p); }   // Bildwerte für art.js; die Simulation liest sie nicht
      /** Punkt auf dem Weg bei Anteil k (0 bis 1) nach Bogenlänge. */
      el.at = (k) => polyAt(pts, cum, k);
      /** Punkt auf dem Weg away ab der Stelle i bei Anteil q (0 bis 1). */
      el.awayAt = (i, q) => {
        const p = [pts[i], ...(perSpot ? el.away[i] : el.away)], c = [0];
        for (let j = 1; j < p.length; j++) c.push(c[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]));
        return polyAt(p, c, q);
      };
      warpable(el);                                // Takt durch Ereignisse änderbar (T4); grabLogic rechnet mit el.tau
      el.arm = (t) => { el.t0 = t; el.lastK = -1; };
      if (mode === 'out') el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
      el.state = () => [el.t0, el.lastK, el.count, el.closedAt, el.heldRid, el.heldT, el.heldSpot, el.hx, el.hy, el.readyAt, ...el.warpState()];
      return this._add(el);
    }
    /** U1 STICKY (Murmel-Liga, Katalog C): klebriger Fleck auf einem Bahnstück von a nach b (Mittellinie der Bahn).
     *  Wer darauf liegt, kriecht höchstens mit max E/s (levelsim.js, stickyLogic); gemeldet wird höchstens alle every
     *  Sekunden eine. Bis die Zonen (T3) da sind, ist das die einfache Fassung ohne Eingriff in die Physik. */
    sticky({ ax, ay, bx, by, max = 150, every = 2.5, label = 'STICKY' }) {
      const pad = 2 * this.d;
      const el = { type: 'sticky', ax, ay, bx, by, max, every, label, lim: this.r + this.rad + 14, lastT: -9, bodies: [],
        box: { x0: Math.min(ax, bx) - pad, y0: Math.min(ay, by) - pad, x1: Math.max(ax, bx) + pad, y1: Math.max(ay, by) + pad } };
      /** Liegt der Punkt auf dem Fleck? */
      el.on = (x, y) => {
        const dx = bx - ax, dy = by - ay, t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
        if (t < 0 || t > 1) return false;
        const px = ax + t * dx - x, py = ay + t * dy - y;
        return px * px + py * py < el.lim * el.lim;
      };
      el.state = () => [el.lastT];
      return this._add(el);
    }
    /** T3 Zone (Murmel-Liga, Bauplan Abschnitt 12; Physik in physics.js, addArea). Der Name „zone“ ist für die Ebenen von
     *  Trommel und Ringen vergeben, deshalb area. kind wählt Grundwerte und Bild (Farben nach Designbuch 5.5: Rosa klebt,
     *  Hellblau rutscht, Orange federt, Violett ändert die Schwerkraft, Pfeile beschleunigen); jede Angabe darf sie
     *  überschreiben. Form: Rechteck (x0, y0, x1, y1) oder Kreis (cx, cy, R). ang: Richtung der Pfeile und der Kraft beim
     *  SPEED STRIP (Bogenmaß, 0 = nach rechts). Im Takt: period, duty (Anteil an), phase, warn (Sekunden Ansage vor dem
     *  Abschalten, nur fürs Bild). surf: Linienzug der Bahn unter der Zone (nur fürs Bild). report: { kind: 'bad' |
     *  'luck', label } meldet höchstens alle every Sekunden eine Murmel in der Zone (levelsim.js, areaLogic). */
    area(o) {
      const P = AREA_KINDS[o.kind] || {}, a = { ...P, ...o };
      if (a.kind === 'speed' && a.fx === undefined) { const an = a.ang || 0; a.fx = a.acc * cos(an); a.fy = a.acc * sin(an); }
      const ph = a.period ? (a.phase || 0) + this.phase(a.period) : 0;
      const on = a.period ? (t) => fmod(t + ph, a.period) < a.duty * a.period : undefined;
      const z = this.world.addArea({ x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, cx: a.cx, cy: a.cy, R: a.R, fric: a.fric, rest: a.rest, g: a.g,
        fx: a.fx, fy: a.fy, vcap: a.vcap, pull: a.pull, swirl: a.swirl, pass: a.pass, vmax: a.vmax, on });
      const pad = 2 * this.d, circ = a.R !== undefined;
      const el = { type: 'area', kind: a.kind || '', z, x0: circ ? a.cx - a.R : a.x0, y0: circ ? a.cy - a.R : a.y0, x1: circ ? a.cx + a.R : a.x1, y1: circ ? a.cy + a.R : a.y1,
        cx: a.cx, cy: a.cy, R: a.R, ang: a.ang || 0, period: a.period || 0, duty: a.duty || 1, ph, warn: a.warn || 0, label: a.label || '',
        surf: a.surf || null, report: a.report || null, every: a.every || 2.5, lastT: -9, bodies: [] };
      el.box = { x0: el.x0 - pad, y0: el.y0 - pad, x1: el.x1 + pad, y1: el.y1 + pad };
      el.isOn = (t) => !on || on(t);
      /** 0 bis 1: wie weit die Ansage vor dem Abschalten ist (0 = keine Ansage). */
      el.warnAt = (t) => { if (!on || !on(t) || !el.warn) return 0; const u = fmod(t + ph, a.period), off = a.duty * a.period; return u > off - el.warn ? 1 - (off - u) / el.warn : 0; };
      el.state = () => [el.lastT];
      return this._add(el);
    }
    /** T5 Rückkehr (Murmel-Liga, Bauplan Abschnitt 12): Zelle mit Falltür. delay Sekunden nachdem eine Murmel in der
     *  Zelle (Rechteck) gefangen wurde, ist sie wieder im Rennen (levelsim.js, backLogic und comeBack) und fällt durch
     *  den Zellenboden, der nur Gefangene trägt (Maske 4). Einmal je Rennen. */
    release({ x0, y0, x1, y1, delay = 2, label = 'SECOND CHANCE!' }) {
      const pad = this.d, el = { type: 'release', x0, y0, x1, y1, delay, label, box: { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + 3 * pad }, openAt: -1, rid: -1, bodies: [] };
      el.state = () => [el.openAt, el.rid];
      return this._add(el);
    }
    /** Glücks-Stelle (Murmel-Liga): Rechteck, das nur meldet, wer hineinkommt (BOUNCED BACK über einem Trampolin im
     *  Loch). Je Murmel höchstens alle cool Sekunden. Ohne eigenen Zustand. */
    luckSpot({ x0, y0, x1, y1, label, cool = 2, note, max, glitter, up }) {
      const el = { type: 'luckspot', x0, y0, x1, y1, label, cool, bodies: [] };
      if (up) el.up = up;                        // meldet nur, wer schneller als up nach oben fliegt (KICKBACKS kurz)
      if (note) el.note = note;                  // 'bad' (Galerie der Murmel-Liga): meldet Pech statt Glück, zum Beispiel DETOUR
      if (max) el.max = max;                     // höchstens so viele Meldungen je Abschnitt (GOLD RUSH: nur die erste)
      if (glitter) { el.glitter = true; el.box = { x0, y0, x1, y1 }; }   // im Bild funkelt, wer durchrollt (art.js)
      return this._add(el);
    }
    /** T4 Auslöser (Murmel-Liga, Bauplan Abschnitt 12): ein Rechteck, das einmal je Rennen etwas auslöst.
     *  on 'enter': sobald eine Murmel im Rennen hineinkommt; 'time': at Sekunden nach dem Eintritt in den Abschnitt.
     *  effect: die Folge { id, text, target, k, dur, close }; outcomes: Liste möglicher Folgen, eine davon wird beim Bau nach
     *  Seed gewählt (steht also vor dem Rennen fest, das Casting kann sie aussuchen). target nennt die Art der
     *  Bausteine des Abschnitts, deren Tempo dur Sekunden lang k-fach läuft (warpable); close nennt die Art, deren Fallen
     *  sofort schließen (closeTraps); ohne beides passiert nur die Meldung. Die Prüfung steht in levelsim.js (triggerLogic). */
    trigger({ x0, y0, x1, y1, on = 'enter', at = 0, effect, outcomes, skin = 'box', title = '', again = 0 }) {
      const pick = outcomes ? outcomes[Math.floor(this.rng.next() * outcomes.length)] : effect, pad = 2 * this.d;
      const el = { type: 'trigger', on, at, effect: pick, skin, title, x0, y0, x1, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2,
        box: { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad }, t0: -1, firedAt: -1, bodies: [] };
      el.arm = (t) => { el.t0 = t; };
      el.state = () => [el.t0, el.firedAt];
      // again (Charge C, Druckplatte): löst immer wieder aus, frühestens again Sekunden nach dem letzten Mal; die
      // Meldung kommt nur beim ersten Mal. count zählt mit (nur dann im Zustand, alte Auslöser bleiben gleich).
      if (again > 0) { el.again = again; el.count = 0; el.state = () => [el.t0, el.firedAt, el.count]; }
      return this._add(el);
    }
    /** Kippeimer (Charge C, BUCKET LINE): Becher mit Boden bei (x, y) (Mitte), innen w breit und h hoch, gelagert in der
     *  Bodenmitte. Liegen n Murmeln darin oder ist seit der ersten wait Sekunden keine weitere gekommen, kippt er in tip
     *  Sekunden um ang zur Seite side (+1 rechts), schüttet aus (hold) und kommt in back Sekunden zurück. Er überstreicht
     *  einen Kreis mit dem Halbmesser hypot(w/2, hb·h) um die Bodenmitte (hb, hp: Höhe der hinteren und der
     *  Schüttwand als Vielfaches von h). stop [x, y]: Ende der Zulaufbahn; dort fährt
     *  beim Kippen ein Riegel hoch, bis der Eimer zurück ist. Zustand tipAt, fillT, count; die Lage hängt nur daran und
     *  an der Zeit (Seek-Regel). */
    bucket({ x, y, w, h, side = 1, n = 4, wait = 1.2, tip = 0.45, hold = 0.7, back = 0.7, ang = 2.0, stop = null, hb = 1, hp = 1 }) {
      const rad = this.rad * 0.8, r = this.r, px = x, py = y, T = tip + hold + back;
      const P = (X, Y) => ({ x: X, y: Y });
      const seg = (a, b) => ({ ax: a.x, ay: a.y, bx: b.x, by: b.y, rad });
      const lo = P(-w / 2, 0), ro = P(w / 2, 0), lt = P(-w / 2, -(side > 0 ? hb : hp) * h), rt = P(w / 2, -(side > 0 ? hp : hb) * h);
      const el = { type: 'bucket', x, y, w, h, side, n, wait, tip, hold, back, ang, px, py, tipAt: -1, fillT: -1, count: 0, bodies: [] };

      const f = (t) => {
        if (el.tipAt < 0) return 0;
        const u = t - el.tipAt;
        return u <= 0 ? 0 : u < tip ? ease(u / tip) : u < tip + hold ? 1 : u < T ? 1 - ease((u - tip - hold) / back) : 0;
      };
      el.tipped = f;
      el.bodies.push(this._body([seg(lt, lo), seg(lo, ro), seg(ro, rt)], (t) => ({ x: px, y: py, a: side * ang * f(t) }), { look: 'bucket', tag: 'bucket' }));
      if (stop) {
        const [sx, sy] = stop, sh = 0.95 * this.d, dn = sh + rad + 2;
        el.stop = stop;
        el.bodies.push(this._body([{ ax: 0, ay: -sh, bx: 0, by: 0, rad }], (t) => ({ x: sx, y: sy + (1 - f(t)) * dn, a: 0 }), { look: 'bucket', tag: 'bucket' }));
      }
      el.box = { x0: x - w / 2 - 3 * this.d, y0: y - h - 3 * this.d, x1: x + w / 2 + 3 * this.d, y1: y + 3 * this.d };
      const inside = (m) => m.active && m.collide && m.x > x - w / 2 && m.x < x + w / 2 && m.y > y - h - r && m.y < y;
      el.update = (st) => {
        const t = st.t;
        if (el.tipAt >= 0) { if (t - el.tipAt >= T) { el.tipAt = -1; el.fillT = -1; } return; }
        let k = 0;
        for (const m of st.marbles) if (inside(m)) k++;
        if (!k) { el.fillT = -1; return; }
        if (el.fillT < 0) el.fillT = t;
        if (k >= n || t - el.fillT >= wait) { el.tipAt = t; el.count++; st.emit('gate', px, py, 1, -1); }
      };
      el.state = () => [el.tipAt, el.fillT, el.count];
      return this._add(el);
    }
    /** Ziel: Lichtschranke von a nach b (Murmeln kreuzen sie in Fahrtrichtung). Ein Tor dahinter schließt beim Aus. */
    /** sense: wahlweise längere, unsichtbare Erfassungsstrecke (gezeichnet wird a–b). */
    finishLine({ ax, ay, bx, by, gate, sense }) {
      this.finish = { ax, ay, bx, by, sense, gate: gate ? this.gate({ ...gate, mode: 'manual', open0: 1, kind: 'finish' }) : null };
    }

    // ---------------------------------------------------------------- B · Drehen
    /** B1 Drehkreuz: arms Arme der Länge arm um (x, y); rps < 0 schiebt unten nach rechts. park (R44): beim Schließen
     *  der Fallen dreht es bis zur nächsten flach geneigten Lage weiter und bleibt dort stehen. */
    turnstile({ x, y, arm, arms = 4, rps = -0.5, phase = 0, rad, park = false, warp = false }) {
      rad = rad || this.rad * 0.75;
      const shapes = [];
      for (let i = 0; i < arms; i++) { const a = i * TAU / arms; shapes.push({ ax: 0, ay: 0, bx: arm * cos(a), by: arm * sin(a), rad }); }
      const ph = phase + this.phase(1 / Math.abs(rps)) * TAU * Math.abs(rps), w = TAU * rps;
      const el = { type: 'turnstile', x, y, arm, arms, rps, bodies: [] };
      // warp (Murmel-Liga T4): Tempo durch Ereignisse änderbar; nur ohne park
      const tau = warp && !park ? warpable(el) : null;
      if (tau) el.state = () => el.warpState();
      let pose = (t) => ({ x, y, a: ph + w * (tau ? tau(t) : t) });
      if (park) {
        // Ein Kehrarm gegen den Strom kann eine einzelne Murmel im eigenen Takt immer wieder zurückwerfen (Messung
        // THE AVALANCHE, Abschnitt 5); geparkt ist der Weg frei. Schräg (0,5 rad, der untere Arm zeigt gegen die
        // Laufrichtung, weg von der Wand), damit keine Murmel oben auf dem Arm liegen bleibt.
        const step = TAU / arms, off = -Math.sign(w) * 0.5;
        el.closedAt = -1;
        const stopA = () => {
          const a = ph + w * el.closedAt - off;
          return (w > 0 ? Math.ceil(a / step) : Math.floor(a / step)) * step + off;
        };
        pose = (t) => {
          const a = ph + w * t;
          if (el.closedAt < 0 || t < el.closedAt) return { x, y, a };
          const s = stopA();
          return { x, y, a: w > 0 ? Math.min(a, s) : Math.max(a, s) };
        };
        el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
        el.state = () => [el.closedAt];
      }
      el.bodies.push(this._body(shapes, pose, { look: 'arm', hub: rad * 1.9, tag: 'turnstile' }));
      return this._add(el);
    }
    /** B2 Schaufelrad mit Nabe und Schaufeln; casing: [a0, a1] fester Mantel außen (Bogen in Drehrichtung).
     *  gear (Murmel-Liga): nur die Zeichnung, als Zahnrad eines Uhrwerks (art.js, gearWheel); die Physik bleibt gleich. */
    wheel({ x, y, R, hubR, paddles = 8, rps = -0.15, casing, casingGap, gear }) {
      const rad = this.rad * 0.7, shapes = [{ ax: 0, ay: 0, bx: 0, by: 0, rad: hubR }];
      for (let i = 0; i < paddles; i++) { const a = i * TAU / paddles; shapes.push({ ax: hubR * cos(a), ay: hubR * sin(a), bx: R * cos(a), by: R * sin(a), rad }); }
      const ph = this.phase(1 / Math.abs(rps)) * TAU * Math.abs(rps), w = TAU * rps;
      let tau = null;                              // nur Zahnräder (gear): Tempo durch Ereignisse änderbar (T4)
      const body = this._body(shapes, (t) => ({ x, y, a: ph + w * (tau ? tau(t) : t) }), { look: 'wheel', hub: hubR, tag: 'wheel' });
      let casingPts = null;
      if (casing) { const Rc = R + (casingGap || this.d + 6) + this.rad; casingPts = arcPts(x, y, Rc, casing[0], casing[1]); this.track(casingPts); }
      const el = { type: 'wheel', x, y, R, hubR, paddles, rps, bodies: [body], casing: casingPts };
      if (gear) { el.gear = true; tau = warpable(el); el.state = () => el.warpState(); }
      return this._add(el);
    }
    /** G3 Hebe-Rad (Riesenrad): n Gondeln, deren Bodenmitte auf einem Kreis (Radius R um x, y) läuft; die Gondeln
     *  bleiben waagerecht (nur um tilt geneigt, + fällt nach rechts). Eine Gondel ist ein Boden der Breite cw mit einem
     *  hohen Rand an der tiefen Seite (lipLo) und einem niedrigen an der hohen (lipHi). rps > 0 dreht im Bild im
     *  Uhrzeigersinn. Ein- und Ausstieg ohne Klappen: Ein festes Bahnende reicht in die aufsteigenden Gondeln hinein
     *  (der Boden hebt die wartenden Murmeln ab), und die absteigenden Gondeln laufen durch ein Bahnstück, auf dem die
     *  Murmeln liegen bleiben. hang: Höhe des Aufhängepunkts über dem Boden (nur fürs Bild). */
    ferris({ x, y, R, n = 16, rps = 0.07, cw, lipLo, lipHi, tilt = 0, hang, kinds, trapAt, dumpAt, dumpA = -0.9, kick = 520 }) {
      const rad = this.rad * 0.8, w = cw || 5 * this.d, lo = lipLo === undefined ? 0.9 * this.d : lipLo, hi = lipHi === undefined ? 0.4 * this.d : lipHi;
      const sR = tilt >= 0 ? lo : hi, sL = tilt >= 0 ? hi : lo;
      const shapes = [{ ax: -w / 2, ay: 0, bx: w / 2, by: 0, rad }, { ax: -w / 2, ay: 0, bx: -w / 2, by: -sL, rad }, { ax: w / 2, ay: 0, bx: w / 2, by: -sR, rad }];
      const ph = this.phase(1 / Math.abs(rps)) * TAU * Math.abs(rps), om = TAU * rps, bodies = [];
      // Gondel-Arten (Murmel-Liga, Designbuch 5.4), nur wenn kinds angegeben ist; sonst wie bisher. Winkel im Bogenmaß
      // (Bildwinkel wie a0 + om * t); alles ist eine reine Funktion der Zeit (Seek-Regel, Speichern und Laden).
      //   trap   Falltür: der Boden sind zwei Klappen, an den Bodenenden gelagert; zwischen trapAt [von, bis] schwingen
      //          sie nach unten auf
      //   tramp  Trampolin: federnder Boden, wirft mit mindestens kick E/s
      //   gold   kippt zwischen dumpAt [von, bis] um dumpA (negativ: linke Seite nach unten) und schüttet früh aus;
      //          niedriger Rand auf der linken Seite
      const frac = (a, r) => fmod(a - r[0], TAU) / fmod(r[1] - r[0], TAU);                 // 0 bis 1 im Fenster
      const ease1 = (a, r) => { const u = frac(a, r); return u >= 1 ? 0 : sin(PI * u); };
      const flap = (a, r) => { const u = frac(a, r); return u >= 1 ? 0 : Math.min(1, u / 0.2, (1 - u) / 0.2); };
      for (let i = 0; i < n; i++) {
        const a0 = ph + i * TAU / n, kind = kinds ? kinds[i % kinds.length] : '';
        if (!kind || kind === 'normal') {
          const b = this._body(shapes, (t) => { const a = a0 + om * t; return { x: x + R * cos(a), y: y + R * sin(a), a: tilt }; }, { look: 'cup', tag: 'cup' });
          if (kinds) b.a0 = a0;
          bodies.push(b);
          continue;
        }
        const sh = kind === 'gold' ? [shapes[0], { ...shapes[1], by: -0.2 * this.d }, shapes[2]] : kind === 'tramp' ? [{ ...shapes[0], rest: 0.9, kick }, shapes[1], shapes[2]]
          : [{ ...shapes[0], bx: shapes[0].ax }, shapes[1], shapes[2]];       // Falltür: Boden nur als Punkt (für Bild und Lage)
        const pose = kind === 'gold' ? (t) => { const a = a0 + om * t; return { x: x + R * cos(a), y: y + R * sin(a), a: tilt + dumpA * ease1(a, dumpAt) }; }
          : (t) => { const a = a0 + om * t; return { x: x + R * cos(a), y: y + R * sin(a), a: tilt }; };
        const body = this._body(sh, pose, { look: 'cup', tag: 'cup' });
        body.kind = kind; body.a0 = a0;
        if (kind === 'trap') {
          body.flaps = [-1, 1].map((s) => {
            const hx = s * w / 2 * cos(tilt), hy = s * w / 2 * sin(tilt);
            const f = this._body([{ ax: 0, ay: 0, bx: -s * w / 2, by: 0, rad }], (t) => {
              const a = a0 + om * t; return { x: x + R * cos(a) + hx, y: y + R * sin(a) + hy, a: tilt - s * flap(a, trapAt) * PI / 2 };
            }, { look: 'cup', tag: 'cup' });
            f.kind = 'flap'; return f;
          });
        }
        bodies.push(body);
      }
      const el = { type: 'ferris', x, y, R, n, rps, cw: w, hang: hang === undefined ? 1.7 * this.d : hang, bodies };
      if (kinds) {
        el.kinds = kinds; el.trapAt = trapAt; el.dumpAt = dumpAt;
        /** Wie weit ist die Falltür dieser Gondel zur Zeit t offen (0 bis 1)? */
        el.trapOpen = (a0, t) => (trapAt ? flap(a0 + om * t, trapAt) : 0);
        /** Wie weit kippt die goldene Gondel zur Zeit t (0 bis 1)? */
        el.dumping = (a0, t) => (dumpAt ? ease1(a0 + om * t, dumpAt) : 0);
      }
      return this._add(el);
    }
    /** B3 Drehtrommel: Ring mit Lücken und Rippen innen; Eintritt von vorn über eine Zone.
     *  finAt: Winkel der Rippen (sonst gleichmäßig zwischen den Lücken). rock: { amp, period } lässt die Trommel
     *  zusätzlich schaukeln; das bricht feste Umläufe auf, in denen eine Murmel sonst immer gleich kreist. */
    drum({ x, y, R, gaps = [0], gapW, rps = 0.15, fins = 6, finL, finAt, rock }) {
      const rad = this.rad * 0.8, gw = gapW || this.d * 1.4;
      const shapes = ringShapes(R, rad, gaps.map((at) => ({ at, w: gw + 2 * rad })), 2);
      const fl = finL || this.d * 0.7, angles = finAt || [];
      if (!finAt) for (let i = 0; i < fins; i++) angles.push((i + 0.5) * TAU / fins + gaps[0]);
      for (const a of angles) {
        shapes.push({ ax: (R - rad) * cos(a), ay: (R - rad) * sin(a), bx: (R - rad - fl) * cos(a), by: (R - rad - fl) * sin(a), rad: rad * 0.8, mask: 2 });
      }
      const ph = this.phase(1 / Math.abs(rps)) * TAU * Math.abs(rps), w = TAU * rps;
      const ra = rock ? rock.amp : 0, rp = rock ? rock.period : 1, rph = rock ? this.phase(rp) : 0;
      const body = this._body(shapes, (t) => ({ x, y, a: ph + w * t + ra * sin(TAU * (t + rph) / rp) }), { look: 'drum', tag: 'drum' });
      this.zone(x, y, R - rad - fl - this.r - 2, R + rad + this.r + 4);
      return this._add({ type: 'drum', x, y, R, gaps, gapW: gw, rps, bodies: [body] });
    }
    /** B4 Ringausbruch: Ringe mit je einem Schlitz, gegeneinander drehend; Eintritt von vorn in den innersten.
     *  slots: Schlitze je Ring (Liste, Standard 1), gleichmäßig verteilt. */
    rings({ x, y, radii, rps = [0.2, -0.15, 0.1], slotW, phases, slots }) {
      const rad = this.rad * 0.7, sw = slotW || this.d * 1.5, bodies = [];
      radii.forEach((R, i) => {
        const ns = slots ? slots[i] : 1, gaps = [];
        for (let k = 0; k < ns; k++) gaps.push({ at: k * TAU / ns, w: sw + 2 * rad });
        const shapes = ringShapes(R, rad, gaps, 2, Math.max(36, Math.round(R / 7)));
        const ph = (phases ? phases[i] : i * 2.1) + this.phase(1 / Math.abs(rps[i])) * TAU * Math.abs(rps[i]), w = TAU * rps[i];
        bodies.push(this._body(shapes, (t) => ({ x, y, a: ph + w * t }), { look: 'ring', tag: 'ring' }));
      });
      this.zone(x, y, radii[0] - rad - this.r - 2, radii[radii.length - 1] + rad + this.r + 4);
      return this._add({ type: 'rings', x, y, radii, rps, slotW: sw, bodies });
    }
    /** B6 Flip-Flop-Weiche: Balken um (x, y), kippt nach jeder Murmel auf die andere Seite. */
    flipflop({ x, y, len, ang = 0.42, side = 1, flip = 0.15 }) {
      const rad = this.rad * 0.8;
      const el = { type: 'flipflop', x, y, len, ang, side, from: -side, at: -1, flip, cool: 0, bodies: [] };
      const angAt = (t) => (el.at < 0 ? el.side * ang : lerp(el.from * ang, el.side * ang, ease((t - el.at) / flip)));
      el.bodies.push(this._body([{ ax: -len / 2, ay: 0, bx: len / 2, by: 0, rad }], (t) => ({ x, y, a: angAt(t) }), { look: 'arm', hub: rad * 1.6, tag: 'flipflop' }));
      // Auslöser: Murmel fällt unter den Balken (Kreuzung der Linie y + r) im Bereich des Balkens
      el.update = (st) => {
        const lineY = y + st.r * 1.2 + rad;
        for (const m of st.marbles) {
          if (!m.active || st.t < el.cool) continue;
          if (m.py < lineY && m.y >= lineY && Math.abs(m.x - x) < len * 0.62 + st.r) {
            el.from = el.side; el.side = -el.side; el.at = st.t; el.cool = st.t + flip + 0.12; st.emit('flip', x, y, 1, m.id);
          }
        }
      };
      el.state = () => [el.side, el.at];
      return this._add(el);
    }

    // ---------------------------------------------------------------- C · Takt
    /** C1 Tor, das aus der Bahn hochfährt. mode 'timed': offen `open` s alle `period` s; 'manual': Zustand open0,
     *  Umschalten über setOpen(t, offen). (x, y) = Bahnoberfläche, h = Höhe über der Bahn. */
    gate({ x, y, h, open = 1.2, period = 3, phase = 0, mode = 'timed', open0 = 0, kind = 'gate', ramp = 0.18 }) {
      // (x, y) liegt auf der Mittellinie der Bahn. Zu: oberes Ende h über der Oberfläche. Offen: ganz unter ihr.
      const rad = this.rad * 0.7, top = y - this.rad - h, depth = h + this.rad + rad + 3;
      const el = { type: 'gate', kind, x, y, h, mode, period, open, ph: phase + (mode === 'timed' ? this.phase(period) : 0), s0: open0, s1: open0, at: -1, bodies: [] };
      el.frac = (t) => {
        if (el.mode === 'manual') return el.at < 0 ? el.s1 : lerp(el.s0, el.s1, ease((t - el.at) / ramp));
        const u = fmod(t + el.ph, el.period);
        return u < ramp ? ease(u / ramp) : u < el.open ? 1 : u < el.open + ramp ? 1 - ease((u - el.open) / ramp) : 0;
      };
      el.setOpen = (t, on) => { const f = el.frac(t); el.s0 = f; el.s1 = on ? 1 : 0; el.at = t; };
      el.bodies.push(this._body([{ ax: 0, ay: 0, bx: 0, by: h + this.rad + 30, rad }], (t) => ({ x, y: top + depth * el.frac(t), a: 0 }), { look: 'gate', tag: 'gate' }));
      el.state = () => [el.s0, el.s1, el.at];
      return this._add(el);
    }
    /** C2 Pendelhammer: Drehpunkt (px, py), Länge L, Ausschlag amp, Takt period. Parkt nach dem Schließen der Fallen.
     *  keep (Murmel-Liga, B1): parkt nicht, sondern schwingt den ganzen Abschnitt weiter und stößt immer (Stab und
     *  Kopf). rod: Radius des Stabs (sonst die halbe Bahnstärke mal 0,5). */
    hammer({ px, py, L, amp = 0.87, period = 2.4, phase = 0, headW, headR, keep = false, rod }) {
      const hw = headW || this.d * 1.1, hr = headR || this.d * 0.42, rad = rod || this.rad * 0.5;
      const el = { type: 'hammer', px, py, L, amp, period, ph: phase + this.phase(period), closedAt: -1, park: 0, bodies: [] };
      const tau = keep ? warpable(el) : null;      // keep: Tempo durch Ereignisse änderbar (T4)
      const swing = (t) => amp * sin(TAU * ((tau ? tau(t) : t) + el.ph) / period);
      el.angle = (t) => {
        if (el.closedAt < 0 || t < el.closedAt) return swing(t);
        return lerp(swing(el.closedAt), el.park, ease((t - el.closedAt) / 0.9));
      };
      el.bodies.push(this._body([
        { ax: 0, ay: 0, bx: 0, by: L - hr, rad },
        { ax: -hw / 2, ay: L, bx: hw / 2, by: L, rad: hr },
      ], (t) => ({ x: px, y: py, a: el.angle(t) }), { look: 'hammer', hub: rad * 2.4, tag: 'hammer' }));
      if (!keep) {
        el.closeTraps = (t) => { if (el.closedAt < 0) { el.closedAt = t; const a = swing(t); el.park = (a >= 0 ? 1 : -1) * 1.45; } };
        // Geparkt hat der Hammer keine Aufgabe mehr. Beim Hochschwenken kann er eine Murmel mitnehmen, die dann in der
        // Ecke zwischen Stiel und Kopf liegen bliebe: Kurz nach dem Parken stößt er deshalb nicht mehr.
        el.update = (st) => { el.bodies[0].enabled = !(el.closedAt >= 0 && st.t > el.closedAt + 1.2); };
      }
      el.state = () => (keep ? [el.closedAt, el.park, ...el.warpState()] : [el.closedAt, el.park]);
      return this._add(el);
    }
    /** C3 Kolben: schiebt längs (dx, dy) um stroke; Platte quer zur Richtung, Breite w. */
    piston({ x, y, dx, dy, stroke, period = 1, phase = 0, w, len, push = 0.15, tilt = 0 }) {
      const n = Math.sqrt(dx * dx + dy * dy), ux = dx / n, uy = dy / n, rad = this.rad * 0.9, pw = w || this.d * 1.2, rl = len || this.d * 1.5;
      const ph = phase + this.phase(period), hold = push + 0.15, back = Math.min(0.95, hold + 0.35);
      const prof = (t) => { const u = fmod(t + ph, period) / period; return u < push ? ease(u / push) : u < hold ? 1 : u < back ? 1 - ease((u - hold) / (back - hold)) : 0; };
      // Platte quer zur Richtung, um tilt gedreht (schräger Stoß bei senkrechtem Hub)
      const ct = cos(tilt), st = sin(tilt), px = -uy * ct - ux * st, py = ux * ct - uy * st;
      const shapes = [
        { ax: px * pw / 2, ay: py * pw / 2, bx: -px * pw / 2, by: -py * pw / 2, rad },
        { ax: -ux * rl, ay: -uy * rl, bx: 0, by: 0, rad: rad * 0.6 },
      ];
      const body = this._body(shapes, (t) => { const f = prof(t) * stroke; return { x: x + ux * f, y: y + uy * f, a: 0 }; }, { look: 'piston', tag: 'piston' });
      return this._add({ type: 'piston', x, y, ux, uy, stroke, bodies: [body] });
    }
    /** C4 Plattform nach Schlüsselbildern [[t, x, y, a], …] über eine Periode (weich dazwischen). */
    mover({ shapes, keys, period, look = 'platform', phase = 0 }) {
      const ph = phase + this.phase(period) * 0.5;
      const at = (t) => {
        const u = fmod(t + ph, period);
        let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= u) i++;
        const k0 = keys[i], k1 = keys[(i + 1) % keys.length], t1 = i + 1 < keys.length ? k1[0] : period;
        const f = ease((u - k0[0]) / Math.max(1e-6, t1 - k0[0]));
        return { x: lerp(k0[1], k1[1], f), y: lerp(k0[2], k1[2], f), a: lerp(k0[3], k1[3], f) };
      };
      const body = this._body(shapes.map((s) => ({ rad: this.rad, ...s })), at, { look, tag: 'platform' });
      return this._add({ type: 'mover', bodies: [body] });
    }
    /** C5 Förderband: Bahnstück, dessen Oberfläche mit v läuft und alle half Sekunden die Richtung wechselt. */
    conveyor({ pts, v = 420, half = 4, phase = 0, constant = false }) {
      const shapes = this.track(pts, { kind: 'belt', fric: 0.5, tag: 'belt' });
      const ph = phase + this.phase(2 * half);
      const el = { type: 'conveyor', pts, v, pos: 0, speed: 0, bodies: [], shapes };
      el.speedAt = (t) => {
        if (constant) return v;
        const u = fmod(t + ph, 2 * half), ramp = (q) => (q < 0.6 ? -1 + 2 * ease(q / 0.6) : 1);
        return v * (u < half ? ramp(u) : -ramp(u - half));
      };
      el.update = (st, dt) => { el.speed = el.speedAt(st.t); for (const s of shapes) s.speed = el.speed; el.pos += el.speed * dt; };
      el.speed = el.speedAt(0); for (const s of shapes) s.speed = el.speed;
      el.state = () => [el.pos];
      return this._add(el);
    }
    /** C6 Falltüren: n Platten ab (x0, y) mit Breite w, Scharnier links; sie klappen in Seed-Reihenfolge auf. */
    trapdoors({ x0, y, n = 6, w, interval = 0.9, blink = 0.6, open = 1.0, start = 1.0, slope = 0 }) {
      const rad = this.rad, order = [];
      for (let i = 0; i < n; i++) order.push(i);
      if (this.rng) for (let i = n - 1; i > 0; i--) { const j = Math.floor(this.rng.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const cycle = n * interval, el = { type: 'trapdoors', x0, y, n, w, order, interval, blink, open, start, closedAt: -1, bodies: [] };
      const slot = order.map((_, i) => order.indexOf(i));                // Platte i öffnet als slot[i]-te
      // Öffnungsgrad 0..1 der Platte i zur Zeit t (ohne Schließen der Fallen)
      const raw = (i, t) => {
        if (t < start) return 0;
        const u = fmod(t - start - slot[i] * interval, cycle);
        return u < blink ? 0 : u < blink + 0.2 ? ease((u - blink) / 0.2) : u < blink + 0.2 + open ? 1 : u < blink + 0.5 + open ? 1 - ease((u - blink - 0.2 - open) / 0.3) : 0;
      };
      el.openAt = (i, t) => (el.closedAt >= 0 && t >= el.closedAt ? raw(i, el.closedAt) * (1 - ease((t - el.closedAt) / 0.3)) : raw(i, t));
      el.warnAt = (i, t) => {
        if (t < start || (el.closedAt >= 0 && t >= el.closedAt)) return 0;
        const u = fmod(t - start - slot[i] * interval, cycle);
        return u < blink ? 1 : 0;
      };
      const sl = slope * PI / 180;
      for (let i = 0; i < n; i++) {
        const hx = x0 + i * w * cos(sl), hy = y + i * w * sin(sl);
        el.bodies.push(this._body([{ ax: 0, ay: 0, bx: w - 2, by: 0, rad }], (t) => ({ x: hx, y: hy, a: sl + 1.35 * el.openAt(i, t) }), { look: 'trap', tag: 'trap' }));
      }
      el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
      el.state = () => [el.closedAt];
      return this._add(el);
    }

    // ---------------------------------------------------------------- D · Das Level verändert sich
    /** D1 Kippbrett um (x, y), Länge len, Ausschlag amp, volle Periode period; holes: [[von, bis]] in lokalem x;
     *  posts: [x] kleine Stifte auf dem Brett; lips: Höhe der Endkanten (0 = offen); bias: Grundneigung (positiv =
     *  rechtes Ende tiefer), damit Murmeln im Mittel zu einem Ende wandern statt endlos hin und her zu rollen. */
    tilt({ x, y, len, amp = 0.21, period = 7, phase = 0, holes = [], posts = [], postH = 0.55, lips = 0, bias = 0 }) {
      const rad = this.rad, shapes = [], cuts = [[-len / 2, len / 2]];
      for (const [h0, h1] of holes) {
        const k = cuts.findIndex(([a, b]) => h0 > a && h1 < b);
        if (k >= 0) { const [a, b] = cuts[k]; cuts.splice(k, 1, [a, h0], [h1, b]); }
      }
      for (const [a, b] of cuts) shapes.push({ ax: a + rad, ay: 0, bx: b - rad, by: 0, rad });
      for (const px of posts) shapes.push({ ax: px, ay: -rad - this.r * postH, bx: px, by: 0, rad: rad * 0.6 });
      if (lips) for (const s of [-1, 1]) shapes.push({ ax: s * (len / 2 - rad), ay: -lips, bx: s * (len / 2 - rad), by: 0, rad: rad * 0.8 });
      const ph = phase + this.phase(period);
      const body = this._body(shapes, bias ? (t) => ({ x, y, a: bias + amp * sin(TAU * (t + ph) / period) }) : (t) => ({ x, y, a: amp * sin(TAU * (t + ph) / period) }), { look: 'tilt', hub: rad * 2.2, tag: 'tilt' });
      return this._add({ type: 'tilt', x, y, len, amp, period, holes, bodies: [body] });
    }
    /** D2 Einstürzende Brücke von (x0, y0) nach (x1, y1) mit n Planken. Der Einsturz beginnt bei `start` (Bahnzeit)
     *  oder, mit trigger = x, wenn `count` Murmeln x überquert haben (+ delay). Von hinten (x0) nach vorn.
     *  sink: Planken verschwinden, wenn sie so tief gefallen sind (in einer dunklen Grube).
     *  speed: [v0, v1] (G4 Einsturz-Strecke): Die Bruchkante läuft mit v0 E/s los und wird über die Brücke gleichmäßig
     *  schneller bis v1 (statt eines festen Abstands interval). */
    bridge({ x0, y0, x1, y1, n = 10, start = 4, trigger, count = 1, delay = 0, interval = 0.5, wobble = 0.4, g = 1600, sink, speed }) {
      const rad = this.rad, dx = (x1 - x0) / n, dy = (y1 - y0) / n, pitch = Math.sqrt(dx * dx + dy * dy);
      const ux = dx / pitch, uy = dy / pitch, gone = sink ? Math.sqrt(2 * sink / (g * 1.12)) : 1.5;
      const el = { type: 'bridge', x0, y0, x1, y1, n, pitch, ux, uy, startT: trigger === undefined ? start : -1, trigger, count, passed: 0, npassed: 0, interval, wobble, closedAt: -1, bodies: [], homes: [] };
      const deckA = 0;                                                 // Planken liegen lokal schon längs der Brücke
      // Zeit der Bruchkante bis Planke i (nur Grundrechenarten: Mittelpunktregel über die Planken)
      const off = [];
      if (speed) { let acc = 0; for (let i = 0; i < n; i++) { off.push(acc); acc += pitch / (speed[0] + (speed[1] - speed[0]) * (i + 0.5) / n); } }
      const rel = speed ? (i) => (el.startT < 0 ? Infinity : el.startT + off[i]) : (i) => (el.startT < 0 ? Infinity : el.startT + i * interval);
      const fall = (i, t, hx, hy) => {
        const ti = rel(i), seedA = ((i * 7919) % 13) / 13 - 0.5;
        if (t < ti - wobble) return { x: hx, y: hy, a: deckA };
        if (t < ti) { const u = t - (ti - wobble); return { x: hx, y: hy + 1.5 * u / wobble, a: deckA + 0.05 * sin(TAU * 9 * u) * (0.4 + u / wobble) }; }
        // Mit sink endet der Fall in der Grube: Nach dem Schließen kehrt die Planke von dort zurück, nicht von weit
        // unten (sonst fegt sie beim Zurückschnellen Murmeln von der Bahn)
        const u = Math.min(t - ti, sink ? gone : Infinity);
        return { x: hx + seedA * 60 * u, y: hy + 1.5 + 0.5 * g * 1.12 * u * u, a: deckA + seedA * 2.4 * u * u + (seedA > 0 ? 0.3 : -0.3) * u };
      };
      for (let i = 0; i < n; i++) {
        const hx = x0 + dx * (i + 0.5), hy = y0 + dy * (i + 0.5);
        el.homes.push([hx, hy]);
        const pose = (t) => {
          const ti = rel(i);
          if (el.closedAt < 0 || t < el.closedAt) return fall(i, t, hx, hy);
          if (ti > el.closedAt) return { x: hx, y: hy, a: deckA };           // nicht gelöst: bleibt (Wackeln endet)
          const tr = el.closedAt + 0.25, f = fall(i, Math.min(t, tr), hx, hy);
          if (t <= tr) return f;
          const k = ease((t - tr) / 0.6);
          return { x: lerp(f.x, hx, k), y: lerp(f.y, hy, k), a: lerp(f.a, deckA, k) };
        };
        el.bodies.push(this._body([{ ax: -ux * pitch / 2, ay: -uy * pitch / 2, bx: ux * pitch / 2, by: uy * pitch / 2, rad }], pose, { look: 'plank', tag: 'plank' }));
      }
      el.relAt = rel;                                                  // für das Bild: Zeitpunkt des Lösens
      el.released = (i, t) => t >= rel(i) && (el.closedAt < 0 || rel(i) <= el.closedAt);
      el.wobbling = (i, t) => t >= rel(i) - wobble && t < rel(i) && (el.closedAt < 0 || t < el.closedAt);
      el.update = (st) => {
        if (el.startT < 0 && el.trigger !== undefined) {
          let live = 0;
          // Auslöser: Kreuzen der Senkrechten x = trigger auf Höhe der Brücke (nicht irgendwo im Bild)
          const ty = y0 + (y1 - y0) * (el.trigger - x0) / (x1 - x0);
          st.marbles.forEach((m, k) => {
            if (!m.active || !m.collide) return;
            live++;
            const over = ux > 0 ? m.px <= el.trigger && m.x > el.trigger : m.px >= el.trigger && m.x < el.trigger;
            if (!(el.passed & (1 << k)) && over && Math.abs(m.y - ty) < 3 * this.d) { el.passed |= 1 << k; el.npassed++; }
          });
          // Alle Lebenden durch (zum Beispiel nach einem Aus vorher): dann gleich starten
          let waiting = 0;
          st.marbles.forEach((m, k) => { if (m.active && m.collide && !(el.passed & (1 << k))) waiting++; });
          if (el.npassed > 0 && (el.npassed >= el.count || waiting === 0)) el.startT = st.t + delay;
          void live;
        }
        // Fallende Planken unten abschalten, zurückkehrende wieder einschalten
        el.bodies.forEach((b, i) => { b.enabled = !(el.released(i, st.t) && el.closedAt < 0 && st.t - rel(i) > gone); });
        for (let i = 0; i < n; i++) if (rel(i) <= st.t && rel(i) > st.t - st.dt - 1e-9 && (el.closedAt < 0 || rel(i) <= el.closedAt)) st.emit('plank', el.homes[i][0], el.homes[i][1], i, -1);
      };
      el.closeTraps = (t) => { if (el.closedAt < 0) el.closedAt = t; };
      el.state = () => [el.startT, el.closedAt, el.passed];
      return this._add(el);
    }
    /** D3 Wandernde Böden zwischen den Wänden xl..xr: je Boden eine Höhe y, Neigung (+ fällt nach rechts), ein Loch
     *  bei hole (lokales x ab Mitte) und ein offenes Ende an der tiefen Seite. Die Böden gleiten um ±travel/2. */
    floors({ xl, xr, levels, travel, periods, holeW, endGap }) {
      const rad = this.rad, hw = holeW || this.d * 1.45, eg = endGap === undefined ? travel / 2 + this.d * 0.2 : endGap, bodies = [];
      const half = (xr - xl) / 2;
      levels.forEach((lv, i) => {
        // Lokales x: 0 in der Mitte zwischen den Wänden. Oberfläche y(x) = dir · x · tan(Neigung): tiefer zum offenen Ende.
        const dir = lv.dir, s = lv.slope * PI / 180, k = sin(s) / cos(s);
        const low = dir * (half - rad - eg), high = -dir * (half + travel / 2 + 2 * rad);
        const [lo, hi] = low < high ? [low, high] : [high, low], shapes = [];
        const segs = lv.hole === undefined ? [[lo, hi]] : [[lo, lv.hole - hw / 2], [lv.hole + hw / 2, hi]];
        for (const [a, b] of segs) shapes.push({ ax: a + rad, ay: dir * (a + rad) * k, bx: b - rad, by: dir * (b - rad) * k, rad });
        const P = periods[i % periods.length], ph = this.phase(P) + (lv.phase || 0), cx = (xl + xr) / 2;
        bodies.push(this._body(shapes, (t) => ({ x: cx + (travel / 2) * sin(TAU * (t + ph) / P), y: lv.y, a: 0 }), { look: 'floor', tag: 'floor' }));
      });
      return this._add({ type: 'floors', xl, xr, levels, travel, bodies });
    }
    /** D4 Drehende Bühne: großer Ring mit Ausgang, innen ein Labyrinth aus Ringstücken und Speichen; Eintritt von
     *  vorn in die Mitte. */
    maze({ x, y, R, rps = 0.08, rings = [0.66, 0.36], spokes = 3, gapW, exits = 2, gapEntry = false }) {
      const rad = this.rad * 0.75, gw = gapW || this.d * 1.6, ex = [], mk = gapEntry ? 3 : 2;
      for (let i = 0; i < exits; i++) ex.push({ at: PI / 2 + i * TAU / exits, w: gw + 2 * rad });
      const shapes = [...ringShapes(R, rad, ex, mk, 64)];
      const rnd = () => (this.rng ? this.rng.next() : 0.5);
      rings.forEach((f, k) => {
        const Ri = R * f, Ro = k === 0 ? R : R * rings[k - 1], a0 = rnd() * TAU;
        const gaps = [{ at: a0, w: gw + 2 * rad }, { at: a0 + PI * (0.8 + 0.4 * rnd()), w: gw + 2 * rad }];
        shapes.push(...ringShapes(Ri, rad, gaps, mk, Math.max(24, Math.round(64 * f))));
        // Speichen im Ring außerhalb: abwechselnd innen und außen angesetzt, 60 % der Breite, damit man vorbeikommt
        for (let s = 0; s < spokes; s++) {
          const a = a0 + PI / spokes + s * TAU / spokes + 0.3 * rnd(), inner = s % 2 === 0;
          const r0 = inner ? Ri + rad : Ro - rad, r1 = inner ? Ri + 0.6 * (Ro - Ri) : Ro - 0.6 * (Ro - Ri);
          shapes.push({ ax: r0 * cos(a), ay: r0 * sin(a), bx: r1 * cos(a), by: r1 * sin(a), rad: rad * 0.9, mask: mk });
        }
      });
      const ph = this.phase(1 / Math.abs(rps)) * TAU * Math.abs(rps), w = TAU * rps;
      const body = this._body(shapes, (t) => ({ x, y, a: ph + w * t }), { look: 'maze', tag: 'maze' });
      if (!gapEntry) this.zone(x, y, R * rings[rings.length - 1] - rad - this.r - 2, R + rad + this.r + 4);
      return this._add({ type: 'maze', x, y, R, rps, bodies: [body] });
    }
    /** D5 Wellenboden (R44 R6): n schmale Leisten ab (x0, y0), je w breit, entlang der Neigung slope (Grad, + fällt nach
     *  rechts). Jede Leiste fährt senkrecht um amp hoch und wieder herunter; die Welle ist len Leisten lang und läuft
     *  in Richtung dir (+1 nach rechts) mit period Sekunden je Welle. Jede Leiste neigt sich dabei wie die Welle an ihrer
     *  Stelle: Flach liegende Leisten stießen nur senkrecht, die Murmeln hüpften auf der Stelle (erste Probe in der
     *  Galerie). Geneigt schieben die Flanken die Murmeln in den Tälern mit. y0 ist die Oberkante in der tiefsten Lage. */
    wave({ x0, y0, n, w, slope = 0, amp, len = 8, period = 1.2, dir = 1, gap = 4 }) {
      const rad = this.rad, sl = slope * PI / 180, cs = cos(sl), sn = sin(sl), hl = w / 2 - gap / 2 - rad;
      const ph = this.phase(period), el = { type: 'wave', x0, y0, n, w, slope, amp, len, period, dir, cs, sn, homes: [], bodies: [] };
      const phi = (i, t) => TAU * ((t + ph) / period - dir * i / len), tilt = amp * 0.5 * TAU * dir / (len * w);
      el.lift = (i, t) => amp * 0.5 * (1 - cos(phi(i, t)));
      for (let i = 0; i < n; i++) {
        const hx = x0 + (i + 0.5) * w * cs, hy = y0 + (i + 0.5) * w * sn + rad;   // Mitte der Leiste in der tiefsten Lage
        el.homes.push([hx, hy]);
        el.bodies.push(this._body([{ ax: -hl * cs, ay: -hl * sn, bx: hl * cs, by: hl * sn, rad }],
          (t) => ({ x: hx, y: hy - el.lift(i, t), a: tilt * sin(phi(i, t)) }), { look: 'wave', tag: 'wave' }));
      }
      return this._add(el);
    }
    /** D6 Klappweichen (R44 R6): versetztes Raster aus kurzen Balken (Länge len) um ihre Mitte. Jeder Balken steht schräg
     *  (+ang oder −ang, Bogenmaß) und schlägt alle period/2 Sekunden in snap Sekunden auf die andere Seite um. Der Takt
     *  läuft als Welle über das Raster (wave Sekunden je Spalte, die Hälfte je Reihe) mit Versatz aus dem Seed.
     *  Reihe j hat cols Balken ab x0 (ungerade Reihen um dx/2 versetzt, einer weniger); skip(x, y) lässt Plätze frei. */
    flippers({ x0, y0, cols, rows, dx, dy, len, ang = 0.7, period = 1.6, snap = 0.16, wave = 0.12, skip }) {
      const rad = this.rad * 0.8, hl = len / 2 - rad, h = period / 2, el = { type: 'flippers', bodies: [] };
      for (let j = 0; j < rows; j++) {
        const odd = j % 2 === 1;
        for (let i = 0; i < cols - (odd ? 1 : 0); i++) {
          const x = x0 + i * dx + (odd ? dx / 2 : 0), y = y0 + j * dy;
          if (skip && skip(x, y)) continue;
          const ph = fmod(i * wave + j * wave * 0.5 + this.phase(period), period);
          // +1 nach dem ersten Umschlag (Balken fällt nach rechts), −1 nach dem zweiten
          const side = (t) => { const u = fmod(t + ph, period); return u < h ? (u < snap ? -1 + 2 * ease(u / snap) : 1) : (u - h < snap ? 1 - 2 * ease((u - h) / snap) : -1); };
          el.bodies.push(this._body([{ ax: -hl, ay: 0, bx: hl, by: 0, rad }], (t) => ({ x, y, a: ang * side(t) }), { look: 'flipper', hub: rad * 1.6, tag: 'flipper' }));
        }
      }
      return this._add(el);
    }

    /** D7 Trampolin (R7, Kinder-Level): kurze, feste Sprungfläche der Breite w um (x, y), um ang Grad geneigt
     *  (positiv: rechte Seite tiefer). Wer sie trifft, springt mit mindestens kick E/s senkrecht zur Fläche ab, auch
     *  aus dem Stand (wie ein Bumper, nur flach). Zeichnung über decor 'tramp' (Matte, Federn, Beine). */
    trampoline({ x, y, w, ang = 0, kick = 760, rest = 0.85 }) {
      const a = ang * PI / 180, hx = cos(a) * w / 2, hy = sin(a) * w / 2, rad = this.rad * 0.6;
      const sh = this.world.addStatic({ ax: x - hx, ay: y - hy, bx: x + hx, by: y + hy, rad, rest, kick, tag: 'tramp' });
      this.decor.push({ kind: 'tramp', x, y, w, a, rad });
      return sh;
    }

    /** Ergebnis für Simulation und Darstellung. */
    result() {
      return { tracks: this.tracks, pegs: this.pegs, elements: this.elements, zones: this.zones, pits: this.pits, signs: this.signs,
        decor: this.decor, path: this.path, start: this.start, finish: this.finish, knockoutY: this.knockoutY, r: this.r, T: this.T };
    }
  }

  EBS.KnockoutElements = { Builder, kin, arcPts, ringShapes, ease, fmod, lerp, clamp01 };
})(typeof window !== 'undefined' ? window : globalThis);
