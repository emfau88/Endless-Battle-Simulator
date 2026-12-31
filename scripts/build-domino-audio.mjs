// Klänge für „1 Marble vs 1,000 Dominoes“ (R66): reine Synthese, eigenes Werk, nichts aus dem Netz. Nur Node und FFmpeg.
// dm1-chain-0…n: das Rattern der Kette, gebaut aus den echten Stoßzeiten der 1.000 Steine (episode.js), in Abschnitten von 2 s. Die Abschnitte
// überlappen 0,08 s und blenden ineinander, damit keine Naht hörbar ist. Je dichter die Stöße, desto leiser jeder einzelne: Es bleibt ein weiches
// Rauschen aus Holz und wird nie ein Klickgewitter. Dazu wenige große Klänge.
//   node scripts/build-domino-audio.mjs
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDominoes } from './dominoes-lab.mjs';

const D = loadDominoes().Dominoes, { A, S, T, N } = D, SR = 48000, DIR = new URL('../assets/audio/', import.meta.url), n = (s) => Math.round(s * SR), TAU = Math.PI * 2;
const noise = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; };
function low(x, f, times = 1) { const a = 1 - Math.exp(-TAU * f / SR); for (let k = 0; k < times; k++) { let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } } return x; }
function high(x, f) { const a = 1 - Math.exp(-TAU * f / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] -= y; } return x; }
const peak = (x) => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0), scale = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
function fade(x, a, b) { const p = n(a), q = n(b); for (let i = 0; i < p; i++) x[i] *= Math.sin(Math.PI / 2 * i / p) ** 2; for (let i = 0; i < q; i++) x[x.length - 1 - i] *= Math.sin(Math.PI / 2 * i / q) ** 2; return x; }
function save(name, x, top) { scale(x, top / Math.max(1e-9, peak(x))); const b = Buffer.alloc(x.length * 4); x.forEach((v, i) => b.writeFloatLE(v, i * 4)); const r = spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '6600', '-map_metadata', '-1', fileURLToPath(new URL(name + '.ogg', DIR))], { input: b, windowsHide: true }); if (r.status !== 0) throw new Error(r.stderr.toString()); console.log(name.padEnd(16), (x.length / SR).toFixed(2), 's'); }

/** Ein Stein: kurzer, dumpfer Holzton; große Steine tiefer, länger und mit Bauch. */
function tock(out, at, h, gain, seed, loose = 0) {
  const big = Math.max(0, Math.log(h / 0.14) / Math.log(6.4 / 0.14)), f = h < 0.14 ? 620 * Math.pow(0.045 / h, 0.42) : 385 * Math.pow(0.14 / h, 0.5), r = noise(seed), v = 1 + (0.07 + 0.22 * loose) * r(), len = n(0.05 + 0.5 * big), st = n(at + 0.0045 * loose * r()), atk = n(0.0022 + 0.006 * big), dec = SR * (0.011 + 0.1 * big); let y = 0, z = 0; const cut = 1 - Math.exp(-TAU * (1500 - 1150 * big) / SR);
  for (let i = 0; i < len; i++) { const k = st + i; if (k < 0 || k >= out.length) continue; const t = i / SR, e = Math.min(1, i / atk) * Math.exp(-i / dec) * Math.min(1, (len - i) / 400); y += cut * (r() - y); z += cut * (y - z); out[k] += gain * e * (Math.sin(TAU * f * v * t) * 0.62 + Math.sin(TAU * f * v * 2.42 * t) * 0.16 * (1 - big) + z * (1.5 + 2.6 * big)); }
}
// loose: Wo viele Steine je Sekunde fallen, schwanken Zeitpunkt, Höhe und Stärke leicht. Sonst würde aus dem gleichmäßigen Takt ein Brummton.
const bed = new Float64Array(n(A.LASTHIT + 1.2)), vary = noise(17); for (let i = 1; i < N; i++) { const d = D.dt[i - 1], dens = 0.1 / Math.max(0.0055, d), big = Math.max(0, Math.log(S[i].h / 0.14) / Math.log(6.4 / 0.14)), loose = Math.min(1, Math.max(0, (0.05 - d) / 0.035)), v = Math.abs(vary()), accent = loose * (v > 0.82 ? 1.5 : 0.25 + 0.6 * v) + (1 - loose); tock(bed, T[i], S[i].h, (0.55 + 0.34 * big * big) * (1 - 0.42 * loose) * accent / Math.pow(Math.max(1, dens), 0.2), i, loose); }
tock(bed, A.HIT, S[0].h, 0.6, 7777); low(high(bed, 55), 3200, 2);
const top = 0.5 / peak(bed); scale(bed, top); for (let i = 0; i < bed.length; i++) bed[i] = Math.tanh(bed[i] * 2.1) / 2.1;
{ const q = n(1), row = []; for (let k = q; k + q <= bed.length; k += q) { let e = 0; for (let i = k; i < k + q; i++) e += bed[i] * bed[i]; row.push((10 * Math.log10(e / q + 1e-9)).toFixed(0)); } console.log('Pegel je Sekunde ab 1 s (dB):', row.join(' ')); }
const lap = 0.08; for (let k = 0; k < D.chunks; k++) { const a = 1.5 + k * D.CHUNK, x = bed.slice(n(a), n(a + D.CHUNK + lap)); const p = n(lap); if (k) for (let i = 0; i < p; i++) x[i] *= Math.sin(Math.PI / 2 * i / p) ** 2; for (let i = 0; i < p; i++) x[x.length - 1 - i] *= Math.sin(Math.PI / 2 * i / p) ** 2; save('dm1-chain-' + k, x, Math.max(1e-6, peak(x))); }

/** Rückwärts: dieselben Steine in den Zeiten des Rücklaufs, als ein leises, ansteigendes Rattern. */
{ const x = new Float64Array(n(A.KICK - A.REW + 0.3)); let q = A.REW, i = N - 2; for (let k = 0; k < x.length && i > 0; k += 48) { const c = D.chainTime(A.REW + k / SR); while (i > 0 && T[i] > c) { if (i > 985 || i < 16 || i % 4 === 0) tock(x, k / SR, S[i].h, i > 985 ? 0.9 : i < 16 ? 0.4 : 0.2, 3000 + i); i--; } q = c; } low(high(x, 60), 2800, 2); for (let j = 0; j < x.length; j++) x[j] = Math.tanh(x[j] * 1.6); save('dm1-rewind', fade(x, 0.02, 0.12), 0.42); }
/** Murmel rollt die Holzrampe hinunter: leises, schneller werdendes Holzrollen. */
{ const len = A.HIT - A.ROLL - 0.05, x = new Float64Array(n(len)), r = noise(41); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (5 + 26 * u) / SR; x[i] = r() * (0.25 + 0.75 * u) * (0.65 + 0.35 * Math.sin(TAU * ph)); } low(high(x, 160), 620, 3); save('dm1-roll', fade(x, 0.12, 0.05), 0.4); }
/** Wackelstein: zwei weiche, tiefe Holzknarrer. */
{ const x = new Float64Array(n(0.95)), r = noise(52); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, e = Math.exp(-(((t - 0.22) / 0.13) ** 2)) + 0.8 * Math.exp(-(((t - 0.62) / 0.15) ** 2)); ph += (58 + 16 * Math.sin(t * 7) + 3 * r()) / SR; const s = ph % 1; x[i] = e * (Math.exp(-s * 9) - 0.11) * 0.8; } low(high(x, 120), 780, 2); save('dm1-creak', fade(x, 0.03, 0.1), 0.4); }
/** Der letzte Stein neigt sich: tiefes, langsam anschwellendes Ächzen mit Luftzug. */
{ const len = A.LAST - 0.27, x = new Float64Array(n(len)), w = new Float64Array(n(len)), r = noise(63); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (74 - 30 * u) / SR; x[i] = (0.34 * Math.sin(TAU * ph) + 0.16 * Math.sin(TAU * 2.02 * ph) + 0.1 * Math.sin(TAU * 3.05 * ph)) * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2; w[i] = r() * u * u * u; } low(high(w, 90), 480, 2); const p = peak(w); for (let i = 0; i < x.length; i++) x[i] += 0.8 * w[i] / p; save('dm1-groan', fade(x, 0.15, 0.03), 0.42); }
/** Aufschlag: tiefer, runder Schlag mit weichem Nachhall und ein paar kleinen Steinen, die hüpfen. */
{ const x = new Float64Array(n(1.9)), w = new Float64Array(n(1.9)), r = noise(74); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = Math.sin(TAU * (46 * t + 5.2 * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 4.6) * Math.min(1, t / 0.006); w[i] = r() * Math.exp(-t * 5.5) * Math.min(1, t / 0.01); } low(w, 340, 2); const p = peak(w); for (let i = 0; i < x.length; i++) x[i] = 0.85 * x[i] + 0.5 * w[i] / p; for (let k = 0; k < 7; k++) tock(x, 0.24 + 0.085 * k + 0.02 * r(), 0.12, 0.1 * Math.exp(-k * 0.3), 90 + k); save('dm1-slam', fade(low(x, 2600), 0.003, 0.5), 0.56); }
/** Der Stein schwingt wieder hoch: weicher Luftzug nach oben. */
{ const x = new Float64Array(n(0.85)), r = noise(85); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length, c = 1 - Math.exp(-TAU * (180 + 620 * u) / SR); a += c * (r() - a); b += c * (a - b); x[i] = b * Math.sin(Math.PI * u) ** 1.5; } save('dm1-rise', fade(high(x, 120), 0.05, 0.1), 0.36); }
/** Stein 1 schubst die Murmel: kleiner, heller, aber weicher Tipp mit Glas. */
{ const x = new Float64Array(n(0.4)); tock(x, 0.004, 0.05, 0.8, 96); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] += (0.2 * Math.sin(TAU * 1180 * t) + 0.09 * Math.sin(TAU * 1930 * t)) * Math.exp(-t * 17) * Math.min(1, t / 0.004); } save('dm1-kick', fade(low(x, 3000), 0.002, 0.1), 0.42); }
writeFileSync(new URL('DOMINO_AUDIO.json', DIR), JSON.stringify({ kit: 'domino-v1', source: 'reine Synthese, eigenes Werk', builder: 'scripts/build-domino-audio.mjs', chunkSeconds: D.CHUNK, chunks: D.chunks, firstChunkAt: 1.5, lastHit: +A.LASTHIT.toFixed(4) }, null, 2) + '\n');
