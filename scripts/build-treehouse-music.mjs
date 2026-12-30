// 24 MARBLES BUILD ONE TREEHOUSE · leise Hintergrundmusik (R62): 48 Takte in G-Dur, ganz aus eigener Synthese, ohne fremde Aufnahmen.
// Gezupfte Akkorde wie eine Ukulele, Marimba-Melodie, weicher Bass, dünner Klangteppich. Leicht und gemütlich, Höhen gedämpft.
// Die Schleife ist rund gerechnet: Was am Ende ausklingt, klingt am Anfang weiter. Davor zwei Takte Vorlauf zum Einblenden.
// Nur Node und FFmpeg, kein Netz, kein Zufall.   node scripts/build-treehouse-music.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('../assets/audio/th1-music.ogg', import.meta.url)), SR = 48000, BPM = 90, BEAT = 60 / BPM, BAR = 4 * BEAT, BARS = 48, PRE = 2;
const n = Math.round(BARS * BAR * SR), L = new Float64Array(n), R = new Float64Array(n), hz = (m) => 440 * 2 ** ((m - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 6, G: 7, A: 9, H: 11 }, midi = (s) => 12 * (+s.slice(-1) + 1) + NOTE[s[0]];   // F steht hier für fis (G-Dur)
/** Ein Ton: parts = [Vielfaches, Anteil, Abklingzeit], att Einschwingzeit; pan −1 links bis 1 rechts. Läuft über das Ende rund weiter. */
function tone(at, m, sec, g, parts, att, pan = 0, hold = 0) {
  const f = hz(m), a = Math.round(at * SR), k = Math.round(sec * SR), gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < k; i++) { const t = i / SR; let v = 0; for (const [h, q, d] of parts) v += q * Math.sin(2 * Math.PI * f * h * t) * Math.exp(-Math.max(0, t - hold) / d); v *= (t < att ? Math.sin(Math.PI / 2 * t / att) ** 2 : 1) * (t > sec - 0.06 ? (sec - t) / 0.06 : 1); const j = (a + i) % n; L[j] += v * gl; R[j] += v * gr; }
}
const wood = (at, m, g, pan) => tone(at, m, 1.1, g, [[1, 1, 0.3], [3.9, 0.08, 0.05], [2, 0.08, 0.12]], 0.006, pan);
const pluck = (at, m, g, pan) => tone(at, m, 0.7, g, [[1, 1, 0.16], [2, 0.34, 0.09], [3, 0.12, 0.05]], 0.005, pan);
const low = (at, m, g, sec) => tone(at, m, sec, g, [[1, 1, 0.5], [2, 0.25, 0.25]], 0.02, 0, 0.1);
const pad = (at, m, g, pan) => tone(at, m, BAR * 1.3, g, [[1, 1, 0.8], [2, 0.1, 0.6], [1.003, 0.6, 0.8]], 0.8, pan, BAR * 0.8);
const CH = { G: ['G2', ['G4', 'H3', 'D4']], Em: ['E2', ['G4', 'H3', 'E4']], C: ['C2', ['G4', 'C4', 'E4']], D: ['D2', ['F4', 'A3', 'D4']], Am: ['A2', ['A4', 'C4', 'E4']], Hm: ['H1', ['F4', 'H3', 'D4']] };
// Je Takt: Akkord, dann Melodie als Achtel:Ton. Vier Zeilen zu acht Takten, dazu eine ruhige Zwischenzeile
const A = ['G 0:D5 3:H4 4:D5 6:G5', 'Em 0:E5 4:H4', 'C 0:C5 3:E5 6:D5', 'D 0:A4', 'G 0:H4 3:D5 4:G5', 'Em 0:F5 2:E5 4:H4', 'C 0:C5 2:H4 4:A4', 'G 0:G4'];
const B = ['C 0:E5 3:G5', 'G 0:D5 4:H4', 'Am 0:C5 3:A4 6:C5', 'D 0:D5', 'C 0:E5 3:D5 6:C5', 'Hm 0:H4 4:D5', 'Am 0:C5 2:H4 4:A4', 'D 0:F4 4:A4'];
const S = ['Em 0:G4', 'Em 4:H4', 'C 0:C5', 'C 4:G4', 'Am 0:E4 4:A4', 'Am', 'D 0:F4 4:A4', 'D'];
[...A, ...B, ...A, ...S, ...B, ...A].forEach((row, b) => {
  const [c, ...mel] = row.split(' '), [root, triad] = CH[c], t0 = b * BAR, thin = b >= 24 && b < 32, r = midi(root) < 35 ? midi(root) + 12 : midi(root); triad.forEach((m, i) => pad(t0, midi(m) - 12, 0.03, (i - 1) * 0.6)); low(t0, r, 0.18, BEAT * 1.9); if (!thin) low(t0 + 2 * BEAT, r + 7 > 47 ? r - 5 : r + 7, 0.13, BEAT * 1.8);
  // Zupfen: Nachschlag auf 2 und 4, dazu ein leichtes Achtel davor (leicht geschwungen)
  for (const [q, g] of thin ? [[1, 0.05]] : [[1, 0.075], [2.66, 0.035], [3, 0.07]]) triad.forEach((m, i) => pluck(t0 + q * BEAT + i * 0.017, midi(m), g, 0.25 + 0.15 * i));
  for (const q of mel) { const [e, s] = q.split(':'), swing = +e % 2 ? BEAT * 0.12 : 0; wood(t0 + +e * BEAT / 2 + swing, midi(s), +e === 0 ? 0.17 : 0.14, +e % 2 ? -0.1 : -0.28); }
});
/** Tiefpass 4. Ordnung, zweimal rund durchlaufen, damit der Anfang schon eingeschwungen ist. */
function dark(x, f) { for (const q of [0.5412, 1.3066]) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let z1 = 0, z2 = 0; for (const go of [0, 1]) for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b0 * v - a2 * y; if (go) x[i] = y; } } }
dark(L, 1800); dark(R, 1800); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(L[i]), Math.abs(R[i])); const k = 0.4 / p, pre = Math.round(PRE * BAR * SR), buf = Buffer.alloc((n + pre) * 8);
for (let i = -pre; i < n; i++) { const j = (i + n) % n, f = i < 0 ? Math.sin(Math.PI / 2 * (i + pre) / pre) ** 2 : 1; buf.writeFloatLE(L[j] * k * f, (i + pre) * 8); buf.writeFloatLE(R[j] * k * f, (i + pre) * 8 + 4); }
const r = spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '6201', '-map_metadata', '-1', OUT], { input: buf, maxBuffer: 1 << 30 });
if (r.status !== 0) throw new Error(r.error?.message || r.stderr.toString());
console.log(JSON.stringify({ loopStartSec: pre / SR, loopEndSec: (pre + n) / SR, sha256: createHash('sha256').update(readFileSync(OUT)).digest('hex') }));
