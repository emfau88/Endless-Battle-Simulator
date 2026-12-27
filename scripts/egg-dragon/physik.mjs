// Vorschau-Physik: 15.000 Murmeln laufen vom Ei in den Drachen. Lage-Korrektur mit Raster, Wände aus einem Abstandsfeld.
// Schreibt alle STEP Sekunden die Lage aller Murmeln. Aufruf: node physik.mjs [--sec 300] [--n 15000] [--r 2.1]
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
await import('./bauplan.js');
const ED = globalThis.ED, here = dirname(fileURLToPath(import.meta.url)), out = join(here, '../../output/egg-dragon');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };
const NAME = process.argv.includes('--name') ? process.argv[process.argv.indexOf('--name') + 1] : 'lauf', N = arg('n', 15000), R = arg('r', 2.1), SEC = arg('sec', 300), STEP = arg('step', 2), SUB = arg('sub', 6), G = 520, GT = 150, VMAX = 420, K = 2, W = 1920 * K, H = 1080 * K;

/** Abstand zur nächsten Wand in Bildpunkten (Felzenszwalb, exakt), nur in freien Flächen > 0. */
function field(file) {
  const m = readFileSync(join(out, file)), f = new Float32Array(W * H), INF = 1e9; for (let i = 0; i < f.length; i++) f[i] = m[i] > 127 ? INF : 0;
  const n = Math.max(W, H), v = new Int32Array(n), z = new Float64Array(n + 1), a = new Float64Array(n);
  const pass = (len, get, set) => { for (let q = 0; q < len; q++) a[q] = get(q); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s; do { const p = v[k]; s = ((a[q] + q * q) - (a[p] + p * p)) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + a[v[k]]); } };
  for (let x = 0; x < W; x++) pass(H, (q) => f[q * W + x], (q, d) => { f[q * W + x] = d; }); for (let y = 0; y < H; y++) pass(W, (q) => f[y * W + q], (q, d) => { f[y * W + q] = d; });
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]) / K - 0.25; return f;
}
const F = [field('maske0.bin'), field('maske1.bin')];
// Bänder: Richtung und Tempo je Bildpunkt (Ebene 0)
const bt = new Float32Array(1920 * 1080 * 3), bd = new Float32Array(1920 * 1080).fill(1e9);
for (const k in ED.P) { const p = ED.P[k]; if (p.layer) continue; const own = k.startsWith('sp') || k.startsWith('neck'), rad = p.w / 2 + 1; for (const [x, y, tx, ty] of p.L) for (let j = Math.ceil(y - rad); j <= y + rad; j++) for (let i = Math.ceil(x - rad); i <= x + rad; i++) { const d = (i - x) ** 2 + (j - y) ** 2, o = j * 1920 + i; if (d > rad * rad || (!own && d >= bd[o])) continue; bd[o] = own ? -1 : d; bt[o * 3] = tx; bt[o * 3 + 1] = ty; bt[o * 3 + 2] = p.v; } }

const x = new Float64Array(N), y = new Float64Array(N), vx = new Float64Array(N), vy = new Float64Array(N), px = new Float64Array(N), py = new Float64Array(N), la = new Uint8Array(N), id = new Int32Array(N);
{ // dichteste Packung von unten nach oben
  let n = 0; const E = ED.EGG, s = R * 2.005; for (let row = 0; n < N && row < 400; row++) { const yy = E.y + E.b - 3 - row * s * 0.8661; for (let i = -80; i <= 80 && n < N; i++) { const xx = E.x + (i + (row % 2) / 2) * s, d = F[0][Math.round(yy * K) * W + Math.round(xx * K)]; if (d > R && Math.abs(yy - E.y) < E.b && Math.abs(xx - E.x) < E.a + 20) { x[n] = xx; y[n] = yy; n++; } } }
  if (n < N) { console.log('Ei zu klein:', n); process.exit(1); } for (let i = 0; i < N; i++) id[i] = i;
}
const CS = 2 * R * 1.001, gw = Math.ceil(1920 / CS) + 2, gh = Math.ceil(1080 / CS) + 2, start = new Int32Array(gw * gh + 1), cell = new Int32Array(N), list = new Int32Array(N);
const D = ED.DRUM, dt = 1 / 60 / SUB, drag = Math.exp(-0.25 * dt), kb = 1 - Math.exp(-14 * dt), D2 = 4 * R * R; writeFileSync(join(out, NAME + '.bin'), ''); let count = 0, t = 0, worst = [0, 0, 0];
function wall(i) {
  const f = F[la[i]]; if (f[((y[i] * K) | 0) * W + ((x[i] * K) | 0)] > R + 1) return; for (let q = 0; q < 2; q++) { let gx = x[i] * K, gy = y[i] * K; gx = gx < 2 ? 2 : gx > W - 4 ? W - 4 : gx; gy = gy < 2 ? 2 : gy > H - 4 ? H - 4 : gy; const ix = gx | 0, iy = gy | 0, o = iy * W + ix, u = gx - ix, w = gy - iy; const a = f[o], b = f[o + 1], c = f[o + W], d = f[o + W + 1], s = (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + d * u) * w; if (s >= R) return;
    let nx = f[o + 3] - f[o - 2] + f[o + W + 3] - f[o + W - 2], ny = f[o + 2 * W] - f[o - W] + f[o + 2 * W + 1] - f[o - W + 1]; const l = Math.sqrt(nx * nx + ny * ny); if (l < 1e-6) return; x[i] += nx / l * (R - s); y[i] += ny / l * (R - s); }
}
/** Murmeln im Speicher nach Rasterzelle ordnen: Nachbarn liegen dann beieinander, das rechnet deutlich schneller. */
function resort() {
  const key = new Int32Array(N), ord = Array.from({ length: N }, (_, i) => i); for (let i = 0; i < N; i++) key[i] = ((y[i] / CS) | 0) * gw + ((x[i] / CS) | 0); ord.sort((a, b) => key[a] - key[b] || id[a] - id[b]);
  for (const A of [x, y, vx, vy, la, id]) { const c = A.slice(); for (let i = 0; i < N; i++) A[i] = c[ord[i]]; }
}
function move(x, y, vx, vy, px, py, la, bt, N) {
    for (let i = 0; i < N; i++) {
      const o = (y[i] | 0) * 1920 + (x[i] | 0); let g = la[i] ? G : (x[i] < 540 && y[i] < 690) || (x[i] > 1150 && y[i] > 130) ? GT : x[i] > 1150 ? 900 : y[i] > 580 && x[i] > 640 ? 320 : G; if (!la[i] && bt[o * 3 + 2] > 0) { const V = bt[o * 3 + 2]; vx[i] += (bt[o * 3] * V - vx[i]) * kb; vy[i] += (bt[o * 3 + 1] * V - vy[i]) * kb; g = 0; }
      vy[i] += g * dt; vx[i] *= drag; vy[i] *= drag; const v = vx[i] * vx[i] + vy[i] * vy[i]; if (v > VMAX * VMAX) { const q = VMAX / Math.sqrt(v); vx[i] *= q; vy[i] *= q; }
      px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
}
function grid(x, y, cell, start, list, N) {
    start.fill(0); for (let i = 0; i < N; i++) { const c = ((y[i] / CS) | 0) * gw + ((x[i] / CS) | 0); cell[i] = c; start[c + 1]++; } for (let c = 1; c < start.length; c++) start[c] += start[c - 1];
    for (let i = N - 1; i >= 0; i--) list[--start[cell[i] + 1]] = i;   // danach zeigt start[c+1] auf den Anfang von c
}
function pairs(x, y, la, cell, start, list, N) { let w = 0, wx = 0, wy = 0; const len = start.length;
    for (let i = 0; i < N; i++) { const c = cell[i]; for (let q = 0; q < 5; q++) { const cc = q === 0 ? c : q === 1 ? c + 1 : c + gw - 3 + q; const e = cc + 2 < len ? start[cc + 2] : N; for (let k = start[cc + 1]; k < e; k++) { const j = list[k]; if (cc === c && j <= i || la[i] !== la[j]) continue; const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2) continue; if (d2 < 1e-6) { x[i] -= 0.3; x[j] += 0.3; continue; } const d = Math.sqrt(d2), p = (2 * R - d) * 0.5 / d; if (2 * R - d > w) { w = 2 * R - d; wx = x[i]; wy = y[i]; } x[i] -= dx * p; y[i] -= dy * p; x[j] += dx * p; y[j] += dy * p; } } }
  return [w, wx, wy]; }
function walls(x, y, vx, vy, px, py, la, bt, N, arm, t) {
    for (let i = 0; i < N; i++) {
      if (!la[i]) { const dx = x[i] - D.x, dy = y[i] - D.y; if (dx * dx + dy * dy < D.r * D.r) for (let k = 0; k < D.arms; k++) { const [c, n] = arm[k], u = Math.max(0, Math.min(D.len, dx * c + dy * n)), ex = dx - c * u, ey = dy - n * u, d2 = ex * ex + ey * ey, rr = R + 5; if (d2 < rr * rr && d2 > 1e-9) { const d = Math.sqrt(d2), p = (rr - d) / d; x[i] += ex * p; y[i] += ey * p; } } }
      wall(i);
      if (!la[i]) { const o = ((y[i] | 0) * 1920 + (x[i] | 0)) * 3, V = bt[o + 2]; if (V > 0) { const q = (x[i] - px[i]) * bt[o] + (y[i] - py[i]) * bt[o + 1], m = V * 1.15 * dt; if (q > m) { x[i] -= bt[o] * (q - m); y[i] -= bt[o + 1] * (q - m); } } }   // Rohr bestimmt das Tempo, nicht der Druck dahinter
      vx[i] = (x[i] - px[i]) / dt; vy[i] = (y[i] - py[i]) / dt;
      if (!la[i]) { const dx = x[i] - ED.PORTAL.x, dy = y[i] - ED.PORTAL.y; if (dx * dx + dy * dy < 100) la[i] = 1; } else if (y[i] > 596) la[i] = 0;
    }
}
const T0 = performance.now();
for (let fr = 0; fr <= SEC * 60; fr++) {
  if (fr % Math.round(STEP * 60) === 0) { const b = Buffer.alloc(N * 9); for (let i = 0; i < N; i++) { const o = id[i] * 9; b.writeFloatLE(x[i], o); b.writeFloatLE(y[i], o + 4); b[o + 8] = la[i]; } appendFileSync(join(out, NAME + '.bin'), b); count++; writeFileSync(join(out, NAME + '.json'), JSON.stringify({ n: N, r: R, step: STEP, frames: count })); if (fr % 1200 === 0) { let e = 0, dr = 0; for (let i = 0; i < N; i++) { if (x[i] < 560 && y[i] < 700) e++; if (x[i] > 1150 && y[i] > 130) dr++; } console.log(`t ${fr / 60}s  Ei ${e}  Drache ${dr}  Überlappung max ${worst.map((q) => q.toFixed(1)).join(' bei ')}  Rechenzeit ${((performance.now() - T0) / 1000).toFixed(1)}s`); worst = [0, 0, 0]; } }
  if (fr % 20 === 0) resort();
  for (let s = 0; s < SUB; s++) {
    t += dt; const arm = []; for (let k = 0; k < D.arms; k++) { const a = D.om * t + k * ED.TAU / D.arms; arm.push([Math.cos(a), Math.sin(a)]); }
    move(x, y, vx, vy, px, py, la, bt, N); grid(x, y, cell, start, list, N); const w = pairs(x, y, la, cell, start, list, N); if (t > 2 && w[0] > worst[0]) worst = w; walls(x, y, vx, vy, px, py, la, bt, N, arm, t);
  }
}
console.log('Bilder', count, 'Rechenzeit gesamt', ((performance.now() - T0) / 1000).toFixed(1), 's');
