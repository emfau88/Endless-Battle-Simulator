// CATS VS DOGS · leise Hintergrundmusik (R56): 32 Takte in C-Dur, ganz aus eigener Synthese, ohne fremde Aufnahmen.
// Holzstäbe (Melodie), gezupfter Bass, weicher Klangteppich, leiser Herzschlag. Höhen gedämpft, damit die Klänge des Spiels vorn stehen.
// Die Schleife ist rund gerechnet: Was am Ende ausklingt, klingt am Anfang weiter. Davor zwei Takte Vorlauf zum Einblenden.
// Nur Node und FFmpeg, kein Netz, kein Zufall.   node scripts/build-catsdogs-music.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('../assets/audio/cd1-music.ogg', import.meta.url)), SR = 48000, BPM = 84, BEAT = 60 / BPM, BAR = 4 * BEAT, BARS = 32, PRE = 2;
const n = Math.round(BARS * BAR * SR), L = new Float64Array(n), R = new Float64Array(n), hz = (m) => 440 * 2 ** ((m - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = (s) => 12 * (+s.slice(-1) + 1) + NOTE[s[0]];
/** Ein Ton: parts = [Vielfaches, Anteil, Abklingzeit], att Einschwingzeit; pan −1 links bis 1 rechts. Läuft über das Ende rund weiter. */
function tone(at, m, sec, g, parts, att, pan = 0, hold = 0) {
  const f = hz(m), a = Math.round(at * SR), k = Math.round(sec * SR), gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < k; i++) { const t = i / SR; let v = 0; for (const [h, q, d] of parts) v += q * Math.sin(2 * Math.PI * f * h * t) * Math.exp(-Math.max(0, t - hold) / d); v *= (t < att ? Math.sin(Math.PI / 2 * t / att) ** 2 : 1) * (t > sec - 0.05 ? (sec - t) / 0.05 : 1); const j = (a + i) % n; L[j] += v * gl; R[j] += v * gr; }
}
const wood = (at, m, g, pan) => { tone(at, m, 1.1, g, [[1, 1, 0.26], [2, 0.07, 0.12], [3.9, 0.05, 0.04]], 0.006, pan); tone(at + 0.31, m, 0.8, g * 0.16, [[1, 1, 0.24]], 0.02, -pan); };
const bass = (at, m, g) => tone(at, m, 0.9, g, [[1, 1, 0.3], [2, 0.32, 0.16], [3, 0.1, 0.08]], 0.008);
const pad = (at, m, g, pan) => tone(at, m, BAR * 1.25, g, [[1, 1, 0.7], [2, 0.12, 0.6], [1.003, 0.6, 0.7]], 0.7, pan, BAR * 0.8);
const heart = (at, g) => { const a = Math.round(at * SR); for (let i = 0; i < 0.22 * SR; i++) { const t = i / SR, v = g * Math.sin(2 * Math.PI * (44 * t + 1.7 * (1 - Math.exp(-t / 0.03)))) * Math.min(1, t / 0.008) * Math.exp(-t / 0.06), j = (a + i) % n; L[j] += v; R[j] += v; } };
const CH = { C: ['C3', ['E3', 'G3', 'C4']], Am: ['A2', ['E3', 'A3', 'C4']], F: ['F2', ['F3', 'A3', 'C4']], G: ['G2', ['D3', 'G3', 'B3']], Dm: ['D3', ['F3', 'A3', 'D4']], Em: ['E2', ['E3', 'G3', 'B3']] };
// Je Takt: Akkord, dann Melodie als Achtel:Ton (Achtel 0 bis 7, die ungeraden leicht verzögert)
const A = ['C 0:E4 2:G4 3:A4 5:G4', 'Am 0:E4 3:C4 6:D4', 'F 0:A4 2:C5 3:A4 5:F4', 'G 0:G4 3:D4', 'C 0:E4 2:G4 3:A4 5:C5', 'Am 0:A4 3:E4 6:G4', 'Dm 0:F4 2:A4 3:G4 5:F4', 'G 0:D4 4:G4'];
const B = ['F 0:C5 4:A4', 'G 0:B4 4:G4', 'Em 0:G4 3:E4 5:B3', 'Am 0:C4 4:E4', 'F 0:A4 2:G4 4:F4', 'G 0:G4 3:B4', 'C 0:C5 3:G4 5:E4', 'C 0:C4'];
const A2 = ['C 0:E4 1:G4 3:C5 6:A4', 'Am 0:G4 3:E4 4:C4', 'F 0:A4 3:F4 5:A4 6:C5', 'G 0:B4 3:G4 6:D4', 'C 0:E4 2:G4 3:A4 5:G4', 'Am 0:C5 3:A4 6:E4', 'Dm 0:D4 2:F4 4:A4', 'G 0:G4 3:B3'];
const D = ['Am 0:A3 2:C4 3:E4', 'Am 3:D4 5:C4', 'Dm 0:D4 2:F4 3:A4', 'G 3:G4 5:D4', 'Am 0:A3 2:C4 3:E4 6:G4', 'F 0:F4 4:C4', 'Dm 0:D4 3:F4 5:E4', 'G 0:D4 4:B3'];
[...A, ...B, ...A2, ...D].forEach((row, b) => {
  const [c, ...mel] = row.split(' '), [root, triad] = CH[c], t0 = b * BAR, sneaky = b >= 24; triad.forEach((m, i) => pad(t0, midi(m), 0.05, (i - 1) * 0.6)); const r = midi(root);
  bass(t0, r, 0.3); if (b % 8 !== 7) bass(t0 + 2 * BEAT, r + (c === 'F' || c === 'Em' || c === 'G' ? 7 : -5), 0.22); if (sneaky) bass(t0 + 3.62 * BEAT, r, 0.13); if (b % 2) bass(t0 + 3 * BEAT, r + 12, 0.1);
  heart(t0, 0.22); heart(t0 + 2 * BEAT, 0.15); for (const q of mel) { const [e, s] = q.split(':'), i = +e; wood(t0 + (Math.floor(i / 2) + (i % 2 ? 0.62 : 0)) * BEAT, midi(s), i === 0 ? 0.24 : 0.19, i % 2 ? 0.28 : -0.22); }
});
/** Tiefpass 4. Ordnung, zweimal rund durchlaufen, damit der Anfang schon eingeschwungen ist. */
function low(x, f) { for (const q of [0.5412, 1.3066]) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let z1 = 0, z2 = 0; for (const go of [0, 1]) for (let i = go ? 0 : n - SR; i < n; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b0 * v - a2 * y; if (go) x[i] = y; } } }
low(L, 1500); low(R, 1500); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(L[i]), Math.abs(R[i])); const k = 0.4 / p, pre = Math.round(PRE * BAR * SR), buf = Buffer.alloc((n + pre) * 8);
for (let i = -pre; i < n; i++) { const j = (i + n) % n, f = i < 0 ? Math.sin(Math.PI / 2 * (i + pre) / pre) ** 2 : 1; buf.writeFloatLE(L[j] * k * f, (i + pre) * 8); buf.writeFloatLE(R[j] * k * f, (i + pre) * 8 + 4); }
const r = spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '5600', '-map_metadata', '-1', OUT], { input: buf, windowsHide: true }); if (r.status !== 0) throw new Error(r.stderr.toString());
console.log(JSON.stringify({ loopStartSec: pre / SR, loopEndSec: (pre + n) / SR, sha256: createHash('sha256').update(readFileSync(OUT)).digest('hex') }));
