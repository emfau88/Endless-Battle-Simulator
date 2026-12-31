/* 1 Marble vs 1,000 Dominoes · Regeln und Ablauf (R66), Short im Hochformat.
 *
 * Eine Murmel stößt Stein 1 an (4,5 cm). Jeder weitere Stein ist etwas größer, Stein 1.000 ist so hoch wie ein Haus (6,4 m). Die Kette
 * läuft als Spirale um die Murmel, dann in einem großen Bogen zurück und fällt auf sie zu; der Punkt im letzten Stein ist ein Loch.
 * Die Winkel folgen der Geometrie starrer Dominosteine: Jeder Stein lehnt an seinem Nachbarn (contact). Vereinfacht ist nur das Tempo:
 * dt je Stein steht im Drehbuch (timing), große Steine fallen so schnell wie echte. Danach läuft dieselbe Kette rückwärts zum Anfang.
 * Alles ist eine reine Funktion der Zeit: kein Zustand, der von gezeichneten Bildern abhängt. Einheit: Meter und Sekunden.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS, D = (EBS.Dominoes = EBS.Dominoes || {}), { DT } = EBS, { fnv1a, hashSeed } = EBS.util;
  const N = 1000, TH = 0.13, WI = 0.5, H0 = 0.045, HF = 0.14, HN = 6.4, HOLE = { at: 0.735, r: 0.09 }, MR = 0.025, PI = Math.PI;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  /** Glatte, nie überschwingende Kurve durch [x, y, x, y, …] (Fritsch und Carlson). */
  function curve(P) {
    const n = P.length / 2, x = [], y = [], d = [], m = []; for (let i = 0; i < n; i++) { x.push(P[2 * i]); y.push(P[2 * i + 1]); }
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return (t) => { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let i = 0; while (t > x[i + 1]) i++; const h = x[i + 1] - x[i], u = (t - x[i]) / h, v = 1 - u; return y[i] * (1 + 2 * u) * v * v + m[i] * h * u * v * v + y[i + 1] * u * u * (3 - 2 * u) - m[i + 1] * h * u * u * v; };
  }

  /** Weg der Kette (x rechts, z zur Kamera): Spirale um die Murmel, linker Schenkel, großer Bogen, gerade auf die Murmel zu. */
  function buildPath() {
    const pts = [], END = 9 * PI, put = (x, z) => pts.push([x, z]);
    const radius = (f) => { const u = clamp(f / (PI / 2)); return 0.2 + 0.34 * (1 - (1 - u) * (1 - u)) + Math.max(0, f - PI / 2) / (2 * PI) * (0.42 + 0.085 * (f - PI / 2) / END); };
    for (let k = 0; k <= 5200; k++) { const f = END * k / 5200, r = radius(f); put(r * Math.cos(f), r * Math.sin(f)); }
    const field = pts.length - 1, S = pts[field], R = 4.2, TX = -2 * R, TZ = -11.2;
    const bez = (a, b, c, d, n) => { for (let k = 1; k <= n; k++) { const u = k / n, v = 1 - u; put(v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]); } };
    bez(S, [S[0] - 0.35, S[1] - 4], [TX, TZ + 4.6], [TX, TZ], 1500);
    for (let k = 1; k <= 1200; k++) { const f = PI + PI * k / 1200; put(TX / 2 + R * Math.cos(f), TZ + R * Math.sin(f)); }
    const stop = HOLE_Z - HOLE.at * HN; for (let k = 1; k <= 400; k++) put(0, mix(TZ, stop, k / 400));
    const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    let c = 0; const at = (q) => { q = clamp(q, 0, s[s.length - 1]); if (q < s[c]) c = 0; while (c < s.length - 2 && s[c + 1] < q) c++; const u = (q - s[c]) / (s[c + 1] - s[c] || 1), a = pts[c], b = pts[c + 1], a0 = pts[Math.max(0, c - 3)], b1 = pts[Math.min(pts.length - 1, c + 4)], dx = b1[0] - a0[0], dz = b1[1] - a0[1], l = Math.hypot(dx, dz); return { x: mix(a[0], b[0], u), z: mix(a[1], b[1], u), dx: dx / l, dz: dz / l }; };
    return { at, len: s[s.length - 1], field: s[field], leg: s[field + 1500], turn: s[field + 2700] };
  }
  const HOLE_Z = 0.12;   // Mitte des Lochs nach dem Fall
  const path = buildPath();
  /** Höhe eines Steins an der Stelle s des Weges. */
  const size = (() => { const L = path, f = curve([0, Math.log(H0), L.field * 0.5, Math.log(0.088), L.field, Math.log(HF), mix(L.field, L.leg, 0.5), Math.log(0.48), L.leg, Math.log(1.3), L.turn, Math.log(3.9), L.len, Math.log(HN)]); return (s) => Math.exp(f(s)); })();
  /** 1.000 Steine: Abstand = gap · Höhe des nächsten; gap wird so bestimmt, dass Stein 1.000 genau am Ende steht. */
  const stones = (() => {
    const lay = (gap) => { const s = [0]; for (let i = 1; i < N; i++) { let q = s[i - 1]; for (let k = 0; k < 6; k++) q = s[i - 1] + gap * size(q); s.push(q); } return s; };
    let a = 0.3, b = 0.8; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (lay(m)[N - 1] > path.len) b = m; else a = m; } const s = lay(a);
    return { gap: a, list: s.map((q, i) => { const p = path.at(q), h = i === N - 1 ? HN : size(q); return { i, s: q, h, x: p.x, z: p.z, dx: p.dx, dz: p.dz, gap: i < N - 1 ? s[i + 1] - q : 0 }; }) };
  })();
  const S = stones.list, FIRST_BIG = S.findIndex((q) => q.h > HF), STALL = S.findIndex((q) => q.h > 1.0);

  /** Drehbuch in Sekunden. */
  const A = { ROLL: 0.35, HIT: 1.55, FIELD: 8.8, STALL: 1.2, REST: 1.75, LAST: 1.95, REW: 0, KICK: 0, END: 24.2 };
  /** Wann Stein i gestoßen wird (T) und wie lange er bis zum nächsten braucht (dt). */
  const { T, dt } = (() => {
    const slow = (i) => 0.095 * Math.pow(1 - smooth(i / 46), 2.2), real = (i) => 0.145 * Math.sqrt(S[i].h), w = (i) => smooth((i - FIRST_BIG + 30) / 46), cruise = (i) => 1 - 0.18 * Math.sin(PI * clamp(i / FIRST_BIG));
    let fix = 0, var_ = 0; for (let i = 0; i < FIRST_BIG; i++) { fix += slow(i) + w(i) * real(i); var_ += (1 - w(i)) * cruise(i); } const k = (A.FIELD - A.HIT - fix) / var_;
    const T = [A.HIT], dt = []; for (let i = 0; i < N; i++) { dt.push(i === N - 1 ? A.LAST : i === STALL ? A.STALL : slow(i) + (1 - w(i)) * cruise(i) * k + w(i) * real(i)); T.push(T[i] + dt[i]); } return { T, dt };
  })();
  A.SLAM = T[N]; A.LASTHIT = T[N - 1]; A.STALLAT = T[STALL]; A.REW = A.SLAM + A.REST; A.KICK = A.END - 1.0;
  /** Bühnenzeit → Zeit der Kette. Nach dem Aufschlag läuft sie rückwärts bis zum Anfang. */
  const back = curve([A.REW, A.SLAM, A.REW + 0.62, mix(A.LASTHIT, A.SLAM, 0.3), A.REW + 0.95, T[FIRST_BIG], A.KICK - 0.3, T[14], A.KICK, A.HIT, A.END - 0.05, A.ROLL, A.END, 0]);
  const chainTime = (t) => (t <= A.SLAM ? t : t <= A.REW ? A.SLAM : back(t));

  /** Winkel eines Steins, der an seinem Nachbarn mit Winkel b lehnt (0 = steht, π/2 = liegt). */
  function contact(i, b) {
    const { h, gap: d } = S[i], th = TH * S[i + 1].h, a = b + Math.asin(clamp((d * Math.cos(b) - th) / h, -1, 1));
    if (h * Math.cos(a - b) - d * Math.sin(b) >= 0) return a;                       // obere Kante liegt am Rücken des nächsten an
    return PI / 2 - Math.atan2(th * Math.sin(b), d - th * Math.cos(b));             // Vorderseite liegt auf der unteren Kante des nächsten
  }
  const wobble = curve([0, 0, 0.2, 0.36, 0.42, 0.41, 0.72, 0.445, 0.86, 0.62, 1, 1]);
  /** Alle Winkel zur Kettenzeit q; front = Stein, der gerade fällt (-1: noch keiner). */
  function angles(q, out = new Float64Array(N)) {
    out.fill(0); if (q < A.HIT) return { out, front: -1 }; let a = 0, b = N - 1; while (a < b) { const m = (a + b + 1) >> 1; if (T[m] <= q) a = m; else b = m - 1; } const n = a, u = clamp((q - T[n]) / dt[n]);
    if (n === N - 1) out[n] = PI / 2 * (0.1 * u + 0.9 * Math.pow(u, 3)); else out[n] = Math.asin(clamp((S[n].gap - TH * S[n + 1].h) / S[n].h)) * (n === STALL ? wobble(u) : 0.7 * u + 0.3 * u * u);
    for (let i = n - 1; i >= 0; i--) out[i] = contact(i, out[i + 1]); return { out, front: n };
  }
  /** Rampe in Laufrichtung von Stein 1: oben flach, dann schräg, dann Boden. u = Weg der Murmelmitte bis Stein 1 (negativ). */
  const RAMP = { top: -0.47, edge: -0.4, foot: -0.1, h: 0.17 };
  const rampY = (u) => (u <= RAMP.edge ? RAMP.h : u >= RAMP.foot ? 0 : RAMP.h * (1 - smooth((u - RAMP.edge) / (RAMP.foot - RAMP.edge))));
  const HITU = -(TH * H0 + MR);
  function marble(q) {
    const k = clamp((q - A.ROLL) / (A.HIT - A.ROLL)), u = mix(-0.44, HITU, Math.pow(k, 2.1)) + (q > A.HIT ? 0.012 * smooth((q - A.HIT) / 0.4) : 0);
    const n = [-(rampY(u + 0.002) - rampY(u - 0.002)) / 0.004, 1], l = Math.hypot(n[0], n[1]), a = S[0], v = u + n[0] / l * MR * 0.9;
    return { u, x: a.x + a.dx * v, z: a.z + a.dz * v, y: rampY(u) + MR * n[1] / l + 0.0005, roll: u / MR };
  }

  class Simulation {
    constructor({ seed, params, world, timeScale = 1 }) {
      this.seed = seed >>> 0; this.cfg = params; this.world = world; this.timeScale = timeScale; this.dt = DT * timeScale; this.step = 0; this.t = 0; this.events = new Array(256); this.eventSeq = 0; this.phase = 'run';
      const rng = (this.rng = new EBS.RNG(hashSeed(seed, 'dominoes'))); this.hue = rng.next(); this.fallen = 0;   // Der Zufall wählt nur die Farben, der Ablauf steht fest.
    }
    emit(type, v = 1, c = 0) { this.events[this.eventSeq % this.events.length] = { seq: this.eventSeq, step: this.step, t: this.t, type, x: 540, y: 960, v, c }; this.eventSeq++; }
    on(a) { return this.t >= a - 1e-9 && this.t - DT < a - 1e-9; }
    stepOnce() {
      if (this.phase === 'end') return; this.step++; this.t = this.step * DT; const t = this.t;
      D.cues.forEach((c) => { if (this.on(c.t)) this.emit(c.type, c.v, c.c || 0); });
      const q = chainTime(t); let n = this.fallen; while (n < N && T[n + 1] <= q) n++; while (n > 0 && T[n] > q) n--; this.fallen = n; if (t >= A.END - 1e-9) this.phase = 'end';
    }
    snapshot() { return { t: this.t, step: this.step, chain: chainTime(this.t), fallen: this.fallen, slammed: this.t >= A.SLAM }; }
    checkInvariants() { const e = [], { out } = angles(chainTime(this.t)); for (let i = 0; i < N; i++) if (!(out[i] >= -1e-9 && out[i] <= PI / 2 + 1e-9)) { e.push(`Stein ${i + 1}: Winkel ${out[i]}`); break; } return { ok: !e.length, errors: e }; }
    stateHash() { const m = marble(chainTime(this.t)), { out, front } = angles(chainTime(this.t)); return fnv1a([this.step, this.phase, this.rng.s, this.fallen, front, m.x.toFixed(6), m.y.toFixed(6), Array.from(out, (v) => v.toFixed(5)).join()].join('|')).toString(16).padStart(8, '0'); }
    setParam(k, v) { this.cfg[k] = v; }
    destroy() {}
  }
  /** Klangmarken: Kette in Abschnitten von 2 s (Dateien aus denselben Zeiten gebaut), dazu wenige große Klänge. */
  const CH = 2, chunks = Math.ceil((A.LASTHIT + 0.6 - 1.5) / CH);
  D.cues = [{ t: A.ROLL + 0.05, type: 'roll', v: 1 }, ...Array.from({ length: chunks }, (_, k) => ({ t: 1.5 + k * CH, type: 'chain' + k, v: 1 })), { t: A.STALLAT + 0.2, type: 'creak', v: 1 }, { t: A.LASTHIT + 0.25, type: 'groan', v: 1 }, { t: A.SLAM, type: 'slam', v: 1 }, { t: A.REW, type: 'rise', v: 1 }, { t: A.REW + 0.7, type: 'rewind', v: 1 }, { t: A.KICK, type: 'kick', v: 1 }].sort((a, b) => a.t - b.t);
  Object.assign(D, { Simulation, A, N, S, T, dt, TH, WI, H0, HF, HN, HOLE, HOLE_Z, MR, RAMP, STALL, FIRST_BIG, GAP: stones.gap, path, size, angles, contact, chainTime, marble, rampY, curve, smooth, mix, clamp, CHUNK: CH, chunks });
})(typeof window !== 'undefined' ? window : globalThis);
