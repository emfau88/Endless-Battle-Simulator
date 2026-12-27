/*
 * 8 Animals, 1 Mountain · Bauplan des Berges (reine Rechnung, von Simulation und Darstellung gemeinsam genutzt).
 *
 * Der Weg führt im Zickzack über Absätze nach oben: jeder Absatz steigt leicht an, am Ende wird senkrecht zum nächsten geklettert.
 * Acht Zonen übereinander, jede ist die Heimat eines Tieres. Die letzte Zone ist das Gesicht des schlafenden Berges.
 *
 * Koordinaten: x rechts, y oben, z zur Kamera. Fortschritt s = Weglänge ab dem Start.
 */
(function () {
'use strict';
const { clamp } = EBS.util, M = (EBS.Summit = EBS.Summit || {});
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, bell = (a, b, c, d, t) => Math.min(smooth((t - a) / (b - a)), smooth((d - t) / (d - c)));
/** Tiefe eines Absatzes, Rückneigung der Wand, Rundung zur Seite, Höhe des Gipfels in Metern. */
const DEPTH = 3.1, LEAN = 0.2, ROUND = 0.013, METERS = 8000;
/** n Absätze, X halbe Länge, r Anstieg je Absatz, c Kletterhöhe am Ende, home = Nummer des Tieres mit Heimvorteil. */
const ZONES = [
  { id: 'jungle', name: 'THE JUNGLE', n: 5, X: 13.4, r: 2.3, c: 1.9, climb: 'vine' },
  { id: 'falls', name: 'THE WATERFALL', n: 4, X: 13.0, r: 1.3, c: 2.9, climb: 'rope' },
  { id: 'bamboo', name: 'BAMBOO FOREST', n: 4, X: 12.7, r: 2.4, c: 1.8, climb: 'ladder' },
  { id: 'autumn', name: 'AUTUMN CAMP', n: 4, X: 12.4, r: 3.0, c: 1.2, climb: 'steps' },
  { id: 'cliffs', name: 'THE RED CLIFFS', n: 5, X: 12.0, r: 1.5, c: 2.9, climb: 'rock' },
  { id: 'storm', name: 'STORM RIDGE', n: 4, X: 11.4, r: 2.4, c: 1.8, climb: 'chain' },
  { id: 'ice', name: 'THE GLACIER', n: 5, X: 10.8, r: 2.4, c: 1.8, climb: 'ice' },
  { id: 'face', name: 'THE SUMMIT', n: 4, X: 9.4, rows: [[0.6, 9.2], [0.6, 4.6], [1.6, 2.0], [2.4, 0]], climb: 'rock' },
];
const LEDGES = []; { let y = 0.5, k = 0, xa = -ZONES[0].X; ZONES.forEach((Z, zone) => { Z.first = k; for (let i = 0; i < Z.n; i++, k++) { const [r, c] = Z.rows ? Z.rows[i] : [Z.r, Z.c], dir = k % 2 ? -1 : 1, last = zone === 7 && i === Z.n - 1, xb = last ? 0 : dir * Z.X; LEDGES.push({ k, zone, dir, xa, xb, y0: y, y1: y + r, c, last }); y += r + c; xa = xb; } }); }
const TOPY = LEDGES[LEDGES.length - 1].y1, N = LEDGES.length;
/** Höhe des Absatzes k an der Stelle x; über die Enden hinaus bleibt er eben. */
const ledgeY = (k, x) => { const L = LEDGES[k]; return mix(L.y0, L.y1, clamp((x - L.xa) / (L.xb - L.xa), 0, 1)); };
/** Vorderkante, Wegmitte und Wandfuß des Absatzes k. */
const edgeZ = (k, x) => -k * DEPTH - LEAN * ledgeY(k, x) - ROUND * x * x, midZ = (k, x) => edgeZ(k, x) - DEPTH / 2, wallZ = (k, x) => edgeZ(k, x) - DEPTH;
// ---------------------------------------------------------------- Weg: Laufstücke und senkrechte Kletterstücke
const SEGS = []; { let s = 0; const add = (kind, k, a, b, phi0, phi1) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (len < 1e-6) return; SEGS.push({ kind, k, a, b, s0: s, len, phi0, phi1 }); s += len; };
  for (const L of LEDGES) { const { k, xa, xb, dir } = L, n = 8, h = dir > 0 ? 0 : -Math.PI; L.s0 = s; for (let i = 0; i < n; i++) { const p = (j) => { const x = mix(xa, xb, j / n); return [x, ledgeY(k, x), midZ(k, x)]; }; add('walk', k, p(i), p(i + 1), h, h); } L.s1 = s; if (L.last) break;
    const zi = wallZ(k, xb), y1 = L.y1, y2 = LEDGES[k + 1].y0, z2 = midZ(k + 1, xb); add('turn', k, [xb, y1, midZ(k, xb)], [xb, y1, zi + 0.5]); add('climb', k, [xb, y1, zi + 0.5], [xb, y2, zi + 0.28 - LEAN * L.c]); add('turn', k, [xb, y2, zi + 0.28 - LEAN * L.c], [xb, y2, z2]); }
}
const TOP = SEGS[SEGS.length - 1].s0 + SEGS[SEGS.length - 1].len;
const segAt = (s) => { let a = 0, b = SEGS.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (SEGS[m].s0 <= s) a = m; else b = m - 1; } return SEGS[a]; };
const ledgeAt = (s) => segAt(clamp(s, 0, TOP)).k, zoneAt = (s) => LEDGES[ledgeAt(s)].zone;
/** Laufrichtung als Winkel: 0 = nach rechts, −π/2 = in den Berg hinein, −π = nach links; an den Ecken weich gedreht. */
function heading(s) { const k = ledgeAt(s), L = LEDGES[k], prev = k ? LEDGES[k - 1] : null, R = 1.3, flat = L.dir > 0 ? 0 : -Math.PI, inn = L.dir > 0 ? -Math.PI / 2 : -Math.PI / 2; let h = flat; if (s > L.s1 - R && !L.last) h = mix(flat, inn, smooth((s - L.s1 + R) / (2 * R))); else if (prev && s < L.s0 + R) h = mix(inn, flat, smooth((s - L.s0 + R) / (2 * R))); if (s >= L.s1 && !L.last) { const next = L.dir > 0 ? -Math.PI : 0, e = LEDGES[k + 1].s0; if (s > e - R) h = mix(inn, next, smooth((s - e + R) / (2 * R))); } return h; }
/** Ort auf dem Weg; lane −1 … 1 = seitlicher Versatz (rechte Hand des Läufers positiv). */
function point(s, lane = 0) { s = clamp(s, 0, TOP); const g = segAt(s), u = clamp((s - g.s0) / g.len, 0, 1), h = heading(s), o = lane; return { x: mix(g.a[0], g.b[0], u) - Math.sin(h) * o, y: mix(g.a[1], g.b[1], u), z: mix(g.a[2], g.b[2], u) + Math.cos(h) * o, k: g.k, kind: g.kind, h }; }
/** Fortschritt auf Absatz k an der Stelle x. */
const sOn = (k, x) => { const L = LEDGES[clamp(k, 0, N - 1)]; return mix(L.s0, L.s1, clamp((x - L.xa) / (L.xb - L.xa), 0, 1)); };
/** Fortschritt bei Anteil u des Absatzes k. */
const sAt = (k, u) => { const L = LEDGES[k]; return mix(L.s0, L.s1, u); };
const meters = (y) => Math.round(clamp(y / TOPY, 0, 1) * METERS / 10) * 10;
/** Wegtiefe an der Höhe y, für Kamera und Wetter. */
const zAt = (y) => { let k = 0; while (k < N - 1 && LEDGES[k + 1].y0 < y) k++; const a = midZ(k, 0), b = midZ(Math.min(N - 1, k + 1), 0), L = LEDGES[k], h = (LEDGES[Math.min(N - 1, k + 1)].y0 - L.y0) || 1; return mix(a, b, clamp((y - L.y0) / h, 0, 1)); };
/** Hier sitzt GARY die Maus mit dem Käse, vom ersten bis zum letzten Bild. */
const GARY = [-6.2, ledgeY(N - 1, -6.2) + 0.02, midZ(N - 1, -6.2) - 0.95];
const FACE = (() => { const k = 31, z = midZ(k, 0) - 1.4, y = LEDGES[k].y0; return { eyeX: 4.3, eyeY: LEDGES[32].y0 + 2.55, eyeZ: wallZ(32, 4.3) + 0.35, noseY: y + 3.9, noseZ: z, mouthY: y + 1.2, browY: LEDGES[33].y0 + 0.35, browZ: edgeZ(33, 4) + 0.2 }; })();
/** Höhe der Ebene am Fuß des Berges. */
const GROUND = -2.4;
Object.assign(M, { GROUND, FACE, zAt, GARY, smooth, mix, bell, DEPTH, LEAN, ROUND, METERS, ZONES, LEDGES, SEGS, N, TOP, TOPY, ledgeY, edgeZ, midZ, wallZ, segAt, ledgeAt, zoneAt, heading, point, sOn, sAt, meters });
})();
