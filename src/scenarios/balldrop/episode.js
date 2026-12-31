/* Ball Drop · Regeln und Ablauf (R64), Silvester-Short.
 *
 * Eine Glaskugel mit 2.027 Murmeln fällt durch einen Turm mit zehn Böden. Der Countdown ist die Uhr: Jeder Boden hält genau
 * bis zur nächsten vollen Sekunde. Der letzte Boden ist aus Stahl und hält; erst CHONKs Bauchklatscher bricht ihn. Unten
 * platzt die Kugel, und alle 2.027 Murmeln fliegen auf ihren Platz in der Jahreszahl.
 *
 * Alles ist eine Funktion der Rundenzeit u (Fall, Aufprall, Wurfbahnen), es gibt keinen Zustand, der sich aufschaukelt.
 * Schleife: Ab RESET fährt die Kamera nach oben, dort hängt schon die nächste Kugel; das letzte Bild gleicht dem ersten.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, B = (EBS.BallDrop = EBS.BallDrop || {}), { DT } = EBS, { fnv1a, hashSeed } = EBS.util, { sin, cos } = EBS.KnockoutMath;
  const COUNT = 2027, P = 430, CX = 540, HALF = 290, R = 96, REST = 1010, T0 = 1.7, FALL = 0.7, G = 2 * P / (FALL * FALL), STEEL = 10 * P, GROUND = STEEL + 640, CROUCH = 250;
  /** Zeiten: LAND Aufprall auf dem Stahl, JUMP Absprung, FLOP Bauchklatscher, BURST Kugel platzt, READ Zahl steht, RESET nächste Runde, END letztes Bild. */
  const A = { LAND: T0 + 9 + FALL, CALL: 12.2, NOPE: 13.05, JUMP: 14.05 };
  A.FLOP = A.JUMP + 0.86; A.DROP = Math.sqrt(2 * (GROUND - STEEL) / G); A.BURST = A.FLOP + 0.05 + A.DROP; A.READ = A.BURST + 1.72; A.RESET = A.BURST + 4.1; A.END = Math.round((A.RESET + 1.25) * 60) / 60;
  /** Wann Boden n (10 bis 1) nachgibt. */
  const breakAt = (n) => (n > 1 ? T0 + 11 - n : A.FLOP + 0.05), floorY = (n) => P * (11 - n), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

  // ---------------------------------------------------------------- Die Jahreszahl als Murmelplätze
  const S = 218, GAP = 0.15, WIDE = 0.172;
  const arc = (x, y, r, a, b) => Array.from({ length: 17 }, (_, i) => { const w = a + (b - a) * i / 16; return [x + r * cos(w), y + r * sin(w)]; });
  const PI = 3.141592653589793, GLYPH = { 2: [...arc(0.5, 0.5, 0.33, -PI, 0.62), [0.19, 1.52], [0.83, 1.52]], 0: [...arc(0.5, 0.5, 0.33, -PI, 0), ...arc(0.5, 1.19, 0.33, 0, PI), [0.17, 0.5]], 7: [[0.17, 0.18], [0.83, 0.18], [0.4, 1.52]] };
  function away(L, x, y) { let m = 9; for (let i = 0; i < L.length - 1; i++) { const [ax, ay] = L[i], ex = L[i + 1][0] - ax, ey = L[i + 1][1] - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)), dx = x - ax - ex * t, dy = y - ay - ey * t, d = dx * dx + dy * dy; if (d < m * m) m = Math.sqrt(d); } return m; }
  /** Plätze im Sechseckraster mit Abstand d: [x, y, Ziffer, Abstand zur Mittellinie]. */
  function grid(d) {
    const out = [], q = d / S; for (let k = 0; k < 4; k++) { const L = GLYPH['2027'[k]], x0 = CX - 540 + 540 + ((k - 1.5) * (1 + GAP) - 0.5) * S; for (let j = 0, y = 0; y < 1.72; j++, y += q * 0.8660254) for (let x = j % 2 ? q / 2 : 0; x < 1; x += q) { const m = away(L, x, y); if (m < WIDE) out.push([x0 + x * S, y * S, k, m]); } } return out;
  }
  /** Größter Abstand, bei dem mindestens COUNT Murmeln Platz haben; überzählige am Rand fallen weg. */
  function places() { let a = 6, b = 16; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (grid(m).length >= COUNT) a = m; else b = m; } const all = grid(a).map((p, i) => [...p, i]); all.sort((p, q) => q[3] - p[3] || p[4] - q[4]); const L = all.slice(all.length - COUNT); L.sort((p, q) => p[4] - q[4]); return { d: a, L }; }
  let PLACES = null;
  const DIGIT_Y = 560, COLORS = [[2, 1], [7, 0], [4, 5], [3, 2]];

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(256); this.eventSeq = 0; this.phase = 'run';
      PLACES = PLACES || places(); const rng = new EBS.RNG(hashSeed(seed, 'balldrop')), n = COUNT, cam = this.camera(A.BURST); this.size = PLACES.d * 0.53;
      this.m = PLACES.L.map(([x, y, k]) => { const a = 2 * PI * rng.next(), q = 0.82 * Math.sqrt(rng.next()) * R, up = -0.35 - 2.4 * rng.next(), f = 210 + 560 * Math.sqrt(rng.next()); return { x0: CX + q * cos(a), y0: GROUND - R + q * sin(a), bx: CX + f * 0.86 * cos(up), by: GROUND - R + f * sin(up) - 160, tx: x, ty: cam + DIGIT_Y + y, k, d: 0.5 + 0.11 * k + 0.16 * rng.next(), c: COLORS[k][rng.next() < 0.82 ? 0 : 1] }; });
      this.n = n; this.phases = this.script();
    }
    /** Alle Meldungen für Ton und Tests mit ihrem Zeitpunkt. */
    script() {
      const E = [[0.05, 'title'], [T0, 'open']]; for (let n = 10; n > 1; n--) { E.push([breakAt(n + 1) + (n === 10 ? 0 : 0.03), 'count', 10 - n]); E.push([breakAt(n + 1) + FALL, 'thump', 10 - n]); E.push([breakAt(n), 'break' + n, 10 - n]); }
      E[E.findIndex((e) => e[1] === 'count')][0] = T0 + 0.06; E.push([T0 + 9.03, 'count', 9], [A.LAND, 'clang'], [A.LAND + 0.55, 'wobble'], [A.CALL, 'call'], [A.NOPE, 'nope'], [A.JUMP, 'jump'], [A.FLOP, 'flop'], [A.FLOP + 0.07, 'steel'], [A.FLOP + 0.16, 'whoosh'], [A.BURST, 'burst'], [A.BURST + 0.1, 'spray'], [A.BURST + 0.95, 'gather'], [A.READ - 0.12, 'win']);
      for (const [d] of B.ROCKETS) E.push([A.BURST + d, 'rocket']); E.push([A.RESET + 0.1, 'rewind']);
      return E.filter(([t]) => t < A.END).map(([t, type, c = 0]) => ({ step: Math.max(1, Math.round(t * 60)), type, c })).sort((a, b) => a.step - b.step);
    }
    emit(type, c = 0) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: 540, y: 960, v: 1, c }; this.eventSeq++; }
    stepOnce() { if (this.phase === 'end') return; this.step++; this.t = this.step * DT; for (const e of this.phases) if (e.step === this.step) this.emit(e.type, e.c); if (this.t >= A.END - 1e-9) this.phase = 'end'; }
    /** Zahl, die gerade gilt (10 bis 1), vorher 0. */
    number(u = this.t) { return u < T0 ? 0 : Math.max(1, 10 - Math.floor(u - T0 + 1e-9)); }
    /** Mitte der Kugel und Stauchung der Unterlage. */
    ball(u = this.t) {
      if (u < T0) return { y: -R, dip: 0, air: 0 }; if (u >= A.FLOP + 0.05) { const a = Math.min(A.DROP, u - A.FLOP - 0.05); return { y: STEEL - R + 0.5 * G * a * a, dip: 0, air: clamp(a / 0.2) }; }
      const n = this.number(u), a = u - breakAt(n + 1), y0 = floorY(n) - P - R; if (a < FALL) return { y: y0 + 0.5 * G * a * a, dip: 0, air: a / FALL };
      const b = a - FALL, soft = n === 1 ? 0.45 : 1, h = Math.exp(-7 * b), w = sin(b * (n === 1 ? 26 : 19)), flop = u >= A.FLOP ? 12 * (u - A.FLOP) / 0.05 : 0; return { y: y0 + P + 15 * soft * h * w + flop, dip: Math.max(0, 15 * soft * h * w) + flop, air: 0 };
    }
    /** Weltzeile am oberen Bildrand. */
    camera(u = this.t) {
      const start = -REST, stuck = GROUND - 1490, run = (t) => { const a = t - T0; return a < 0 ? 0 : a < 0.8 ? P * a * a / 1.6 : P * (a - 0.4); };   // sanft anfahren, dann gleichmäßig mit dem Countdown
      const lag = P * 0.4 * smooth((u - T0 - 0.6) / 3), c = start + run(Math.min(u, T0 + 9)) + lag; let y = u <= T0 + 9 ? c : c + (stuck - c) * smooth((u - T0 - 9) / 1.3); if (u > A.RESET) y += (start - y) * smooth((u - A.RESET) / (A.END - A.RESET)); return y;
    }
    /** Lage einer Murmel, a Sekunden nach dem Platzen. */
    at(m, a) {
      const e = 1 - (1 - clamp(a / 0.8)) ** 3, k = smooth((a - m.d) / 0.72), x = m.x0 + (m.bx - m.x0) * e, y = m.y0 + (m.by - m.y0) * e + 150 * Math.max(0, a - 0.35) ** 2; return [x + (m.tx - x) * k, y + (m.ty - y) * k];
    }
    snapshot() { return { t: this.t, step: this.step, number: this.number(), marbles: this.m.length, burst: this.t >= A.BURST, loop: this.t >= A.RESET }; }
    checkInvariants() { const e = []; if (this.m.length !== COUNT) e.push(`${this.m.length} statt ${COUNT} Murmeln`); const b = this.ball(); if (!Number.isFinite(b.y + this.camera())) e.push('Kugel: Lage ungültig'); if (this.t >= A.BURST) for (const m of this.m) { const [x, y] = this.at(m, this.t - A.BURST); if (!Number.isFinite(x + y)) { e.push('Murmel: Lage ungültig'); break; } } return { ok: !e.length, errors: e }; }
    stateHash() { let h = 0; for (const m of this.m) h += m.x0 * 3 + m.by + m.tx * 7 + m.ty + m.d + m.c; const b = this.ball(); return fnv1a([this.step, this.phase, this.eventSeq, b.y, this.camera(), h].join('#')).toString(16).padStart(8, '0'); }
    setParam(k, v) { this.cfg[k] = v; }
    destroy() {}
  }
  /** Raketen im Finale: Sekunden nach dem Platzen, Bildlage, Größe, Farbe. */
  B.ROCKETS = [[1.15, 170, 320, 190, '#ffd23a'], [1.75, 900, 250, 210, '#ff7ac0'], [2.4, 130, 1130, 170, '#5fe0ff'], [3.0, 940, 1080, 190, '#8dff8a']];
  Object.assign(B, { Simulation, COUNT, P, CX, HALF, R, REST, T0, FALL, G, STEEL, GROUND, A, S, DIGIT_Y, breakAt, floorY, clamp, smooth });
})(typeof window !== 'undefined' ? window : globalThis);
