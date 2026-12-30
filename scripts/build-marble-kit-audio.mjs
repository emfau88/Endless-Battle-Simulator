// Sound-Kit „Murmel“ (marble-kit-v1): baut die fertigen OGG-Dateien einmal; die Ausgabe lädt nur die fertigen Dateien.
// Machart wie Marble Works: echte Aufnahme (Kenney, CC0) als Körper, harter Anschlag weich eingeblendet, Höhen begrenzt,
// Ende weich ausgeblendet; darüber gedämpfte Synthese-Schichten. Rauschen aus einem festen Zahlenstrom (kein Math.random).
// Nur Node und FFmpeg, kein Netz.
//   node scripts/build-marble-kit-audio.mjs [--check]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const DIR = new URL('assets/audio/', ROOT);
const SOURCES = new URL('marble-kit-source/', DIR);
const SR = 48000, check = process.argv.includes('--check');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
const KIT = 'marble-kit-v1', PREFIX = 'mk1-';
const digest = (b) => createHash('sha256').update(b).digest('hex');

function ff(args, input) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-nostdin', ...args], { input, windowsHide: true, maxBuffer: 32 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(r.error?.message || r.stderr.toString());
  return r.stdout;
}
function decode(path) {
  const bytes = ff(['-v', 'error', '-i', path, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']);
  const out = new Float64Array(bytes.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = bytes.readFloatLE(i * 4);
  return out;
}
function pcm(x) { const b = Buffer.alloc(x.length * 4); for (let i = 0; i < x.length; i++) b.writeFloatLE(x[i], i * 4); return b; }
const peak = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
const rms = (x) => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / Math.max(1, x.length)); };
const scale = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const unit = (x) => scale(x, 0.19 / Math.max(rms(x), 1e-12));
const N = (sec) => Math.round(sec * SR);

/** Weiches Ein- und Ausblenden (sin²/cos²). */
function envelope(x, attack = 0.008, release = 0.06) {
  const a = Math.min(x.length, N(attack)), r = Math.min(x.length, N(release));
  for (let i = 0; i < a; i++) x[i] *= Math.sin(Math.PI / 2 * i / Math.max(1, a - 1)) ** 2;
  for (let i = 0; i < r; i++) x[x.length - r + i] *= Math.cos(Math.PI / 2 * i / Math.max(1, r - 1)) ** 2;
  return x;
}
function biquad(x, f, q, type = 'low') {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), a0 = 1 + al;
  let b0, b1, b2;
  if (type === 'low') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
  else if (type === 'high') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
  else { b0 = al; b1 = 0; b2 = -al; }                                  // Bandpass (Spitze 0 dB)
  b0 /= a0; b1 /= a0; b2 /= a0;
  const a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; }
  return x;
}
/** Hochpass 45 Hz und Tiefpass 4. Ordnung (Butterworth) bei cut. */
const tame = (x, cut) => biquad(biquad(biquad(x, 45, Math.SQRT1_2, 'high'), cut, 0.541196100146197), cut, 1.306562964876377);

/** Fester Zahlenstrom für Rauschen (xorshift32), je Klang eigener Startwert. */
function noiseGen(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; }

/** Aufnahme als Körper: Stille abschneiden, Tonhöhe über rate, Höhen begrenzen, weich ein/aus, auf gleiche RMS. */
function recording(name, { rate = 1, sec, cut, attack = 0.01, release = 0.08, from = 0 }) {
  const path = fileURLToPath(new URL(name + '.ogg', SOURCES));
  let x = decode(path);
  const th = peak(x) * 0.0025;
  let a = 0, b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) <= th) a++;
  while (b > a && Math.abs(x[b]) <= th) b--;
  x = x.slice(Math.max(0, a - N(0.004)) + N(from), Math.min(x.length, b + N(0.02)));
  const n = Math.min(Math.ceil(x.length / rate), N(sec)), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { const p = i * rate, k = Math.floor(p), u = x[k] || 0, v = x[k + 1] || 0; y[i] = u + (v - u) * (p - k); }
  return { data: unit(envelope(tame(y, cut), attack, release)), hash: digest(readFileSync(path)) };
}

// ---- Synthese-Bausteine (alle gedämpft, ohne harte Kanten) --------------------------------------------------------
/** Abklingende Resonanzen [Frequenz, Anteil, Abklingzeit]: runder Körper unter dem Anschlag. */
function modes(sec, list, pitch = 1) {
  const x = new Float64Array(N(sec));
  for (let i = 0; i < x.length; i++) { const t = i / SR; for (const [f, a, d] of list) x[i] += a * Math.sin(2 * Math.PI * f * pitch * t) * Math.exp(-t / d); }
  return x;
}
/** Gleitender Ton: Frequenz f(t), Hüllkurve env(t), weiche Obertöne (Anteile harm). */
function glide(sec, f, env, harm = [1, 0.18, 0.05]) {
  const x = new Float64Array(N(sec)); let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR; ph += 2 * Math.PI * f(t) / SR;
    let v = 0; harm.forEach((a, k) => { v += a * Math.sin((k + 1) * ph); });
    x[i] = v * env(t);
  }
  return x;
}
/** Gefiltertes Rauschen mit wanderndem Bandpass (Mitte fc(t), Güte q) und Hüllkurve env(t). */
function swish(sec, seed, fc, q, env) {
  const x = new Float64Array(N(sec)), rnd = noiseGen(seed);
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, w = 2 * Math.PI * fc(t) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, v = rnd();
    const y = b0 * v + z1; z1 = -a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y * env(t);
  }
  return x;
}
/** Weiche Blase: kurzer Ton, der schnell nach oben gleitet (wie ein Blubb). */
function bubble(sec, f0, f1) { return glide(sec, (t) => f0 + (f1 - f0) * Math.min(1, t / sec), (t) => Math.sin(Math.PI * Math.min(1, t / sec)) ** 2, [1, 0.1]); }
/** Glockenartiger, weicher Ton (Marimba): Grundton plus schnell abklingende 4. Teiltöne. */
const mallet = (sec, f, d = 0.35) => modes(sec, [[f, 1, d], [f * 3.9, 0.12, d * 0.18], [f * 2, 0.08, d * 0.4]]);
/** Stimme: Obertöne eines gleitenden Grundtons f(t), geformt von wandernden Formanten form(t) = [[Mitte, Anteil, Breite], …]. */
function voice(sec, f, form, env, n = 14) {
  const x = new Float64Array(N(sec)); let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, f0 = f(t), F = form(t); ph += 2 * Math.PI * f0 / SR;
    let v = 0; for (let k = 1; k <= n; k++) { let a = 0; for (const [m, g, b] of F) a += g * Math.exp(-(((k * f0 - m) / b) ** 2)); v += (a + 0.25 / (k * k)) * Math.sin(k * ph); }
    x[i] = v * env(t);
  }
  return x;
}
/** Fügt b ab Sekunde at mit Faktor g in a ein (a wird nötigenfalls verlängert). */
function add(a, b, g = 1, at = 0) {
  const o = N(at), out = a.length >= o + b.length ? a : (() => { const y = new Float64Array(o + b.length); y.set(a); return y; })();
  for (let i = 0; i < b.length; i++) out[o + i] += b[i] * g;
  return out;
}
const env = { pluck: (d) => (t) => Math.min(1, t / 0.006) * Math.exp(-t / d), swell: (a, r, len) => (t) => (t < a ? Math.sin(Math.PI / 2 * t / a) ** 2 : Math.exp(-(t - a) / r)) * (t < len ? 1 : 0) };

// ---- Klänge des Kits ----------------------------------------------------------------------------------------------
// Jeder Klang: Liste von Schichten. rec = Aufnahme (Anteil k), syn = Synthese (Anteil). cut = Tiefpass am Ende.
const C4 = 261.63, E4 = 329.63, G4 = 392.0, C5 = 523.25, A3 = 220, D4 = 293.66;
const SPECS = [
  // Murmel trifft Bahn: leicht (Holz, hell gedämpft) und mittel (voller, mit Körper)
  ...[['impactWood_light_000', 1.0], ['impactWood_light_002', 0.94], ['impactPlank_medium_000', 1.06]].map(([s, p], v) => ({
    name: 'hit-light-' + v, label: 'Murmel trifft Bahn (leicht)', cut: 1900, sec: 0.24, peak: 0.5,
    rec: [{ src: s, k: 0.84, rate: 0.9 * p, cut: 1900 }], syn: () => [[modes(0.24, [[230, 1, 0.034], [470, 0.25, 0.02], [810, 0.08, 0.012]], p), 0.16]] })),
  ...[['impactWood_medium_002', 1.0], ['impactSoft_heavy_001', 0.92]].map(([s, p], v) => ({
    name: 'hit-mid-' + v, label: 'Murmel trifft Bahn (mittel)', cut: 1500, sec: 0.3, peak: 0.52,
    rec: [{ src: s, k: 0.82, rate: 0.88 * p, cut: 1500 }], syn: () => [[modes(0.3, [[150, 1, 0.05], [310, 0.3, 0.03], [560, 0.08, 0.018]], p), 0.18]] })),
  // Murmel trifft Murmel: Glas, stark gedämpft und tiefer, mit rundem Klick-Körper
  ...[['impactGlass_light_001', 1.0], ['impactGlass_light_002', 1.05], ['impactGlass_medium_002', 0.95]].map(([s, p], v) => ({
    name: 'marble-' + v, label: 'Murmel trifft Murmel', cut: 2000, sec: 0.26, peak: 0.48,
    rec: [{ src: s, k: 0.8, rate: 0.78 * p, cut: 2000, attack: 0.012 }], syn: () => [[modes(0.26, [[560, 1, 0.05], [930, 0.2, 0.03], [260, 0.18, 0.03]], p), 0.2]] })),
  // Rollen/Abrollen kurz: tiefes, weiches Grummeln mit leichtem Holpern
  ...[0, 1].map((v) => ({
    name: 'roll-' + v, label: 'Rollen kurz', cut: 900, sec: 0.5, peak: 0.42,
    rec: [{ src: 'footstep_concrete_00' + (v + 1), k: 0.35, rate: 0.6, cut: 700, attack: 0.04, release: 0.2 }],
    syn: () => [[swish(0.5, 11 + v, (t) => 180 + 60 * Math.sin(t * 40 + v), 1.2, (t) => Math.sin(Math.PI * t / 0.5) ** 1.5 * (0.75 + 0.25 * Math.sin(t * 2 * Math.PI * (14 + 3 * v)))), 0.65]] })),
  // Absprung/Feder: weiches Boing mit Körper (gedämpfter Aufprall + gleitender Ton mit abklingendem Vibrato)
  ...[0, 1].map((v) => ({
    name: 'spring-' + v, label: 'Absprung/Feder', cut: 1600, sec: 0.55, peak: 0.5,
    rec: [{ src: 'impactSoft_medium_001', k: 0.4, rate: 0.9 + 0.06 * v, cut: 1200 }],
    syn: () => [[glide(0.55, (t) => (170 + 40 * v) * (1 + 1.3 * (1 - Math.exp(-t / 0.09))) * (1 + 0.05 * Math.exp(-t / 0.18) * Math.sin(2 * Math.PI * 11 * t)), env.pluck(0.16), [1, 0.22, 0.06]), 0.6]] })),
  // Schub klein (BOOST): kurzes Anfauchen nach oben
  { name: 'boost', label: 'Schub klein (BOOST)', cut: 1500, sec: 0.6, peak: 0.5,
    rec: [{ src: 'thrusterFire_001', k: 0.42, rate: 0.85, cut: 1100, attack: 0.05, release: 0.25 }],
    syn: () => [[swish(0.6, 21, (t) => 300 + 900 * Math.min(1, t / 0.35), 1.4, env.swell(0.12, 0.16, 0.6)), 0.35], [glide(0.6, (t) => 150 * (1 + Math.min(1, t / 0.3)), env.swell(0.06, 0.18, 0.6), [1, 0.15]), 0.3]] },
  // Schub groß (TURBO): zwei Stufen, länger und voller
  { name: 'turbo', label: 'Schub groß (TURBO)', cut: 1500, sec: 0.95, peak: 0.52,
    rec: [{ src: 'thrusterFire_003', k: 0.45, rate: 0.8, cut: 1000, attack: 0.05, release: 0.35 }],
    syn: () => [[swish(0.95, 22, (t) => 260 + 1000 * Math.min(1, t / 0.55), 1.3, env.swell(0.2, 0.3, 0.95)), 0.33],
      [add(glide(0.95, (t) => 130 * (1 + 0.5 * Math.min(1, t / 0.2)), env.swell(0.05, 0.14, 0.95), [1, 0.15]),
        glide(0.7, (t) => 195 * (1 + 0.5 * Math.min(1, t / 0.25)), env.swell(0.05, 0.22, 0.7), [1, 0.15]), 0.9, 0.22), 0.28]] },
  // Rakete (ROCKET): tiefer Zündstoß, dann aufsteigendes Fauchen
  { name: 'rocket', label: 'Schub Rakete (ROCKET)', cut: 1300, sec: 1.25, peak: 0.55,
    rec: [{ src: 'spaceEngineLow_000', k: 0.4, rate: 0.85, cut: 900, attack: 0.06, release: 0.45 }, { src: 'lowFrequency_explosion_001', k: 0.25, rate: 1.1, cut: 600, attack: 0.012, release: 0.3 }],
    syn: () => [[swish(1.25, 23, (t) => 220 + 1000 * Math.min(1, t / 0.8), 1.2, env.swell(0.25, 0.4, 1.25)), 0.3], [glide(1.25, (t) => 90 * (1 + 2.5 * Math.min(1, t / 0.8)), env.swell(0.08, 0.45, 1.25), [1, 0.2, 0.05]), 0.28]] },
  // Einsammeln: zwei runde Marimba-Töne nach oben, kein Glitzern
  ...[[G4, D4 * 2], [E4, G4 * 1.5]].map(([a, b], v) => ({
    name: 'pickup-' + v, label: 'Einsammeln', cut: 2600, sec: 0.6, peak: 0.45,
    rec: [{ src: 'impactGlass_light_001', k: 0.12, rate: 0.7, cut: 1800 }],
    syn: () => [[add(mallet(0.6, a, 0.22), mallet(0.5, b, 0.3), 0.95, 0.075), 0.88]] })),
  // Warnung/Marke: weicher, tiefer Holzblock-Doppelton
  { name: 'warn', label: 'Warnung/Marke', cut: 1400, sec: 0.6, peak: 0.45,
    rec: [{ src: 'impactWood_medium_002', k: 0.35, rate: 0.7, cut: 1100 }],
    syn: () => [[add(mallet(0.45, D4, 0.12), mallet(0.45, A3, 0.15), 1, 0.16), 0.65]] },
  // Pech: weich nach unten
  { name: 'bad', label: 'Pech', cut: 1300, sec: 0.6, peak: 0.45,
    rec: [{ src: 'impactSoft_medium_001', k: 0.3, rate: 0.8, cut: 900 }],
    syn: () => [[add(mallet(0.4, E4, 0.14), mallet(0.5, D4 * 0.84, 0.2), 1, 0.13), 0.7]] },
  // Ausscheiden weich (allgemein): dumpfes Plopp nach unten
  { name: 'out', label: 'Ausscheiden (weich)', cut: 1100, sec: 0.45, peak: 0.5,
    rec: [{ src: 'impactSoft_medium_001', k: 0.45, rate: 0.75, cut: 800 }],
    syn: () => [[glide(0.45, (t) => 320 * Math.exp(-t / 0.12) + 95, env.pluck(0.12), [1, 0.12]), 0.55]] },
  // Schmelzen/Zischen: Schleim-Aufnahme als Körper, gedämpftes Zischen, ein paar tiefe Blasen
  { name: 'melt', label: 'Ausscheiden: Schmelzen', cut: 2200, sec: 1.0, peak: 0.48,
    rec: [{ src: 'slime_000', k: 0.4, rate: 0.85, cut: 1500, attack: 0.02, release: 0.3 }],
    syn: () => [[swish(1.0, 31, (t) => 1500 - 500 * t, 0.9, env.swell(0.06, 0.28, 1.0)), 0.3],
      [add(add(bubble(0.09, 140, 260), bubble(0.08, 170, 300), 1, 0.22), bubble(0.1, 120, 230), 1, 0.45), 0.35]] },
  // Verbrennen: weiches Auffauchen
  { name: 'burn', label: 'Ausscheiden: Verbrennen', cut: 1400, sec: 0.9, peak: 0.5,
    rec: [{ src: 'lowFrequency_explosion_000', k: 0.45, rate: 1.0, cut: 900, attack: 0.03, release: 0.35 }],
    syn: () => [[swish(0.9, 41, (t) => 400 + 700 * Math.exp(-t / 0.25), 0.8, env.swell(0.08, 0.25, 0.9)), 0.4]] },
  // Stromschlag: kurzes tiefes Brummen, kein Knistern in den Höhen
  { name: 'zap', label: 'Ausscheiden: Stromschlag', cut: 1200, sec: 0.6, peak: 0.45,
    rec: [{ src: 'forceField_001', k: 0.35, rate: 0.8, cut: 1000, attack: 0.02, release: 0.2 }],
    syn: () => [[glide(0.6, (t) => 98 - 20 * t, env.swell(0.02, 0.18, 0.6), [1, 0.5, 0.3, 0.18, 0.1]), 0.5]] },
  // Gefahr im Anflug: Whoosh, schwillt an und vorbei
  { name: 'whoosh', label: 'Gefahr im Anflug (Whoosh)', cut: 1800, sec: 0.85, peak: 0.45,
    rec: [], syn: () => [[swish(0.85, 51, (t) => 300 + 1100 * Math.sin(Math.PI * Math.min(1, t / 0.85)), 1.6, (t) => Math.sin(Math.PI * Math.min(1, t / 0.85)) ** 2), 0.75],
      [glide(0.85, (t) => 140 + 60 * Math.sin(Math.PI * t / 0.85), (t) => Math.sin(Math.PI * Math.min(1, t / 0.85)) ** 2, [1, 0.1]), 0.2]] },
  // Einschlag dumpf
  { name: 'thud', label: 'Einschlag dumpf', cut: 800, sec: 0.6, peak: 0.55,
    rec: [{ src: 'impactPunch_heavy_000', k: 0.5, rate: 0.75, cut: 700, attack: 0.008 }, { src: 'lowFrequency_explosion_001', k: 0.2, rate: 1.2, cut: 500 }],
    syn: () => [[glide(0.6, (t) => 42 + 45 * Math.exp(-t / 0.08), env.pluck(0.18), [1, 0.15]), 0.45]] },
  // Boden bricht: weiche Knackser, Brocken, dumpfer Schlag
  { name: 'crumble', label: 'Boden bricht', cut: 1400, sec: 0.9, peak: 0.5,
    rec: [{ src: 'impactMining_001', k: 0.4, rate: 0.75, cut: 1300 }, { src: 'explosionCrunch_002', k: 0.3, rate: 0.85, cut: 1000, attack: 0.02, release: 0.3 }],
    syn: () => [[add(add(modes(0.2, [[180, 1, 0.03]]), modes(0.2, [[240, 1, 0.025]]), 0.8, 0.12), modes(0.3, [[120, 1, 0.06]]), 1, 0.3), 0.35]] },
  // Tor/Drehkreuz: Holz mit Körper
  ...[0, 1].map((v) => ({
    name: 'gate-' + v, label: 'Tor/Drehkreuz', cut: 1500, sec: 0.4, peak: 0.5,
    rec: [{ src: v ? 'doorClose_000' : 'impactPlank_medium_001', k: 0.7, rate: v ? 0.9 : 0.85, cut: 1400 }],
    syn: () => [[modes(0.4, [[190, 1, 0.06], [400, 0.25, 0.035], [700, 0.07, 0.02]], 1 + 0.06 * v), 0.3]] })),
  // Knapp entkommen: weiches Ausatmen nach oben, zwei ruhige Töne
  { name: 'phew', label: 'Knapp entkommen', cut: 2200, sec: 0.9, peak: 0.42,
    rec: [], syn: () => [[swish(0.9, 61, (t) => 500 + 700 * Math.sin(Math.PI * Math.min(1, t / 0.6)), 1.0, (t) => Math.sin(Math.PI * Math.min(1, t / 0.6)) ** 2 * (t < 0.6 ? 1 : 0)), 0.45],
      [add(mallet(0.5, G4, 0.25), mallet(0.5, C5, 0.32), 1, 0.16), 0.5]] },
  // Ziel: ein weicher Marimba-Ton (Tonhöhe je Platz über die Tabelle)
  { name: 'finish', label: 'Ziel', cut: 2400, sec: 0.6, peak: 0.45, rec: [], syn: () => [[mallet(0.6, A3 * 2, 0.3), 1]] },
  // Sieg: kurzer, weicher Akkord-Schimmer (C-Dur, leicht verstimmte Teiltöne, langsamer Einsatz), keine Melodie
  { name: 'win', label: 'Sieg (Akkord-Schimmer)', cut: 2800, sec: 2.6, peak: 0.5, rec: [],
    syn: () => {
      let x = new Float64Array(N(2.6));
      [[C4, 1], [E4, 0.8], [G4, 0.75], [C5, 0.5], [C4 / 2, 0.45]].forEach(([f, a], k) => {
        for (const det of [-0.004, 0, 0.0045]) x = add(x, glide(2.6, () => f * (1 + det), (t) => a * Math.min(1, t / (0.18 + 0.03 * k)) * Math.exp(-t / 1.1) * (1 + 0.06 * Math.sin(2 * Math.PI * 4.5 * t + k)), [1, 0.12, 0.03]), 0.33, 0.012 * k);
      });
      return [[x, 1]];
    } },
  // Konfetti-Plopp: sechs kleine, weiche Plopps über gut eine Sekunde
  { name: 'confetti', label: 'Konfetti-Plopp', cut: 1800, sec: 1.5, peak: 0.42, rec: [],
    syn: () => {
      let x = new Float64Array(N(1.5));
      [[0, 420], [0.13, 360], [0.31, 470], [0.52, 390], [0.8, 440], [1.05, 380]].forEach(([at, f], k) => {
        x = add(x, glide(0.12, (t) => f * (1 - 0.35 * Math.min(1, t / 0.05)), env.pluck(0.03), [1, 0.1]), 1 - 0.08 * k, at);
        x = add(x, swish(0.05, 70 + k, () => 900, 1.2, env.pluck(0.012)), 0.25, at);
      });
      return [[x, 1]];
    } },
  // ---- SNAKE PIT (J11): nur am Ende anhängen, damit die Dateien davor bitgleich bleiben -----------------------------
  // Zischen (Schlange zielt): weiches, gedämpftes Rauschen, kein heller Sch-Laut
  { name: 'hiss', label: 'Schlange zischt (Marke)', cut: 2600, sec: 0.55, peak: 0.36,
    rec: [], syn: () => [[swish(0.55, 81, (t) => 1900 - 500 * t, 1.1, env.swell(0.08, 0.2, 0.55)), 0.7], [swish(0.55, 82, () => 700, 0.9, env.swell(0.1, 0.18, 0.55)), 0.3]] },
  // Schnappen (Biss): dumpfer Holzklapp mit kurzem Körper
  { name: 'snap', label: 'Schlange schnappt (Biss)', cut: 1600, sec: 0.3, peak: 0.5,
    rec: [{ src: 'impactWood_light_002', k: 0.6, rate: 0.72, cut: 1400 }, { src: 'impactSoft_medium_001', k: 0.3, rate: 1.1, cut: 1000 }],
    syn: () => [[modes(0.3, [[200, 1, 0.04], [420, 0.3, 0.025]]), 0.3]] },
  // Schlucken: Gulp nach unten mit einer tiefen Blase
  { name: 'gulp', label: 'Schlange schluckt (Fang)', cut: 1200, sec: 0.5, peak: 0.5,
    rec: [{ src: 'slime_000', k: 0.25, rate: 0.7, cut: 900, attack: 0.02, release: 0.2 }],
    syn: () => [[glide(0.5, (t) => 260 * Math.exp(-t / 0.1) + 85, env.pluck(0.13), [1, 0.15]), 0.6], [bubble(0.12, 110, 190), 0.3]] },
  // Graben (Abtauchen): Sand rieselt, weich
  { name: 'dig', label: 'Schlange taucht in den Sand', cut: 1500, sec: 0.7, peak: 0.42,
    rec: [{ src: 'footstep_snow_001', k: 0.5, rate: 0.8, cut: 1300, attack: 0.03, release: 0.25 }, { src: 'footstep_grass_002', k: 0.35, rate: 0.7, cut: 1100, attack: 0.03, release: 0.25 }],
    syn: () => [[swish(0.7, 91, (t) => 900 - 400 * t, 0.8, env.swell(0.1, 0.25, 0.7)), 0.35]] },
  // Auftauchen: Sand spritzt, dumpfer Stoß
  { name: 'burst', label: 'Schlange taucht auf', cut: 1400, sec: 0.6, peak: 0.48,
    rec: [{ src: 'footstep_snow_003', k: 0.55, rate: 0.75, cut: 1200, attack: 0.01 }, { src: 'impactSoft_heavy_001', k: 0.35, rate: 0.85, cut: 900 }],
    syn: () => [[swish(0.6, 92, (t) => 500 + 700 * Math.exp(-t / 0.15), 0.9, env.pluck(0.18)), 0.35]] },
  // ---- RED LIGHT, GREEN LIGHT (27.12.2026): nur Synthese, wieder am Ende angehängt ----------------------------------
  // Miau (Katze wacht auf): kurz und empört, Mund geht auf und zu, Höhen gedämpft
  { name: 'meow', label: 'Katze wacht auf (Miau)', cut: 2400, sec: 0.52, peak: 0.44, rec: [],
    syn: () => {
      const s = (a, b, t) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); }, mid = (t) => s(0, 0.16, t) * (1 - s(0.22, 0.5, t));
      return [[voice(0.52, (t) => (400 + 190 * mid(t) - 70 * s(0.25, 0.52, t)) * (1 + 0.012 * Math.sin(2 * Math.PI * 7 * t)),
        (t) => [[430 + 420 * mid(t), 1, 230], [1750 - 650 * s(0.05, 0.4, t), 0.42, 300]], (t) => s(0, 0.05, t) * (1 - s(0.3, 0.52, t))), 0.94],
        [swish(0.52, 101, () => 1100, 0.9, (t) => s(0, 0.05, t) * (1 - s(0.2, 0.5, t))), 0.06]];
    } },
  // Quietsche-Ente: Gummi drückt (hoch) und zieht Luft (runter)
  { name: 'squeak', label: 'Quietsche-Ente', cut: 2200, sec: 0.46, peak: 0.42, rec: [],
    syn: () => [[add(glide(0.2, (t) => 640 + 560 * Math.min(1, t / 0.09), (t) => Math.sin(Math.PI * Math.min(1, t / 0.2)) ** 1.2, [1, 0.3, 0.1]),
      glide(0.24, (t) => 980 - 420 * Math.min(1, t / 0.2), (t) => Math.sin(Math.PI * Math.min(1, t / 0.24)) ** 1.4, [1, 0.25, 0.08]), 0.7, 0.21), 0.9], [swish(0.46, 102, () => 1300, 1.2, env.swell(0.03, 0.12, 0.46)), 0.1]] },
  // Schnurren: tiefes Brummen in Stößen, 24 je Sekunde
  { name: 'purr', label: 'Katze schnurrt', cut: 900, sec: 1.6, peak: 0.46, rec: [],
    syn: () => { const e = (t) => Math.sin(Math.PI * Math.min(1, t / 1.6)) ** 0.7 * (0.16 + 0.84 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 24 * t)) ** 2);
      return [[glide(1.6, (t) => 92 + 8 * Math.sin(2 * Math.PI * 0.6 * t), e, [1, 0.6, 0.35, 0.2]), 0.62], [swish(1.6, 103, () => 330, 0.8, e), 0.38]]; } },
  // ---- TUG OF WAR: CATS VS DOGS (28.12.2026): nur Synthese, wieder am Ende angehängt --------------------------------
  // Hau-Ruck: kurzes, gemütliches „Hup“ mit leisem Seil-Knarzen
  { name: 'heave', label: 'Zug am Seil (Hup)', cut: 1100, sec: 0.26, peak: 0.42, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.025) * (t < 0.1 ? 1 : Math.exp(-(t - 0.1) / 0.035));
      return [[voice(0.26, (t) => 168 - 46 * Math.min(1, t / 0.2), () => [[430, 1, 170], [820, 0.35, 200]], e, 9), 0.8], [swish(0.26, 111, (t) => 420 + 500 * t, 2.2, (t) => env.swell(0.05, 0.05, 0.26)(t) * (0.45 + 0.55 * Math.sin(2 * Math.PI * 46 * t) ** 2)), 0.2]]; } },
  // Trillerpfeife des Schweins: weich, ohne Schärfe
  { name: 'whistle', label: 'Schiedsrichter pfeift', cut: 1900, sec: 0.5, peak: 0.36, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.02) * (t < 0.36 ? 1 : Math.exp(-(t - 0.36) / 0.03)) * (0.62 + 0.38 * Math.sin(2 * Math.PI * 27 * t));
      return [[glide(0.5, (t) => 1180 + 34 * Math.sin(2 * Math.PI * 27 * t), e, [1, 0.05]), 0.9], [swish(0.5, 112, () => 1200, 2, e), 0.1]]; } },
  // Laserpunkt: neugieriges Flirren
  { name: 'laser', label: 'Laserpunkt taucht auf', cut: 1700, sec: 0.55, peak: 0.36, rec: [],
    syn: () => [[glide(0.55, (t) => 560 + 300 * Math.sin(Math.PI * Math.min(1, t / 0.4)) + 26 * Math.sin(2 * Math.PI * 17 * t), (t) => Math.min(1, t / 0.03) * Math.exp(-Math.max(0, t - 0.2) / 0.12), [1, 0.12, 0.03]), 1]] },
  // Eichhörnchen: sechs schnelle, weiche Schnatterlaute
  { name: 'chitter', label: 'Eichhörnchen schnattert', cut: 2100, sec: 0.62, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(0.62)); [0, 0.08, 0.155, 0.27, 0.35, 0.425].forEach((at, k) => { x = add(x, glide(0.085, (t) => (980 - 40 * k) * (1 - 0.32 * Math.min(1, t / 0.06)), (t) => Math.sin(Math.PI * Math.min(1, t / 0.085)) ** 1.3, [1, 0.25, 0.08]), 1 - 0.07 * k, at); x = add(x, swish(0.05, 113 + k, () => 1300, 1.4, env.pluck(0.014)), 0.3, at); }); return [[x, 1]]; } },
  // Bellen: „Wuff-wuff“, Mund auf und zu; tiefer für den Riesen, höher für den Winzling
  { name: 'bark', label: 'Hund bellt (Wuff)', cut: 1800, sec: 0.5, peak: 0.44, rec: [],
    syn: () => { const one = (k) => voice(0.2, (t) => (250 + 70 * Math.sin(Math.PI * Math.min(1, t / 0.12)) - 60 * Math.min(1, t / 0.2)) * k, (t) => { const m = Math.sin(Math.PI * Math.min(1, t / 0.17)); return [[380 + 380 * m, 1, 210], [1050 + 250 * m, 0.4, 260]]; }, (t) => Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.06) / 0.04), 10);
      return [[add(one(1), one(0.94), 0.85, 0.24), 0.9], [add(swish(0.2, 119, () => 800, 0.8, env.pluck(0.045)), swish(0.2, 120, () => 760, 0.8, env.pluck(0.045)), 0.85, 0.24), 0.1]]; } },
  // Platsch in den Schlamm: dicker Plopp mit Blasen
  { name: 'mud', label: 'Platsch in den Schlamm', cut: 1300, sec: 0.55, peak: 0.52, rec: [],
    syn: () => { let b = new Float64Array(N(0.55)); [[0.12, 170, 300], [0.2, 220, 380], [0.31, 190, 330]].forEach(([at, p, q], k) => { b = add(b, bubble(0.09, p, q), 0.8 - 0.18 * k, at); });
      return [[glide(0.3, (t) => 95 + 250 * Math.exp(-t / 0.028), env.pluck(0.075), [1, 0.15]), 0.52], [swish(0.55, 121, (t) => 420 + 620 * Math.exp(-t / 0.09), 0.8, env.pluck(0.11)), 0.3], [b, 0.24]]; } },
  // Schütteln: nasses Fell flattert, wird langsamer
  { name: 'shake', label: 'Nasses Fell schüttelt sich', cut: 1500, sec: 0.95, peak: 0.44, rec: [],
    syn: () => { let ph = 0, last = 0; const flap = (t) => { ph += (t - last) * (16 - 5 * t); last = t; return Math.sin(Math.PI * (ph % 1)) ** 2; }, all = (t) => Math.min(1, t / 0.05) * (t < 0.6 ? 1 : Math.exp(-(t - 0.6) / 0.11));
      const a = swish(0.95, 122, (t) => 620 + 160 * Math.sin(2 * Math.PI * 7 * t), 0.8, (t) => all(t) * (0.12 + 0.88 * flap(t))); ph = 0; last = 0;
      return [[a, 0.72], [glide(0.95, (t) => 135 + 20 * Math.sin(2 * Math.PI * 7 * t), (t) => all(t) * flap(t), [1, 0.4, 0.2]), 0.28]]; } },
  // Tritt auf den Knopf: weicher Stups mit Marimba-Ton, die Tonhöhe steigt im Spiel mit jeder Stufe
  { name: 'stomp', label: 'Tritt auf den Knopf (steigender Ton)', cut: 1900, sec: 0.5, peak: 0.5, rec: [],
    syn: () => [[mallet(0.5, E4, 0.17), 0.52], [glide(0.3, (t) => 62 + 130 * Math.exp(-t / 0.03), env.pluck(0.08), [1, 0.15]), 0.42], [swish(0.12, 123, () => 700, 0.8, env.pluck(0.02)), 0.06]] },
  // Babys teilen sich: ein Schwall kleiner Plopps, erst wenige, dann viele
  ...[[9, 0.3, 0.42], [30, 0.36, 0.4]].map(([n, span, peak], v) => ({
    name: 'pops-' + v, label: v ? 'Teilung (viele Plopps)' : 'Teilung (wenige Plopps)', cut: 2300, sec: span + 0.16, peak, rec: [],
    syn: () => { const r = noiseGen(124 + v); let x = new Float64Array(N(span + 0.16)); for (let i = 0; i < n; i++) { const p = 330 + 420 * i / n + 130 * r(); x = add(x, bubble(0.05 + 0.02 * Math.abs(r()), p, p * 1.7), 0.6 + 0.35 * r(), span * (i + 0.4 * r() + 0.4) / n); } return [[x, 1]]; } })),
  // Flut: dumpfer Platzer, dann prasseln Hunderte Murmeln weich herunter und werden weniger
  { name: 'flood', label: 'Glas platzt, Murmeln prasseln', cut: 1700, sec: 2.6, peak: 0.56, rec: [],
    syn: () => { const r = noiseGen(126); let x = new Float64Array(N(2.6)), at = 0.09; for (let i = 0; i < 190 && at < 2.4; i++) { const f = 300 + 260 * Math.abs(r()), k = at < 0.8 ? 1 : Math.exp(-(at - 0.8) / 0.75); x = add(x, modes(0.09, [[f, 1, 0.02], [f * 2.1, 0.22, 0.011]]), k * (0.45 + 0.4 * r()), at); at += (0.0045 + 0.011 * Math.abs(r())) * (1 + 2.2 * Math.max(0, at - 0.7)); }
      return [[x, 0.5], [glide(0.7, (t) => 48 + 120 * Math.exp(-t / 0.06), env.pluck(0.2), [1, 0.2]), 0.36], [swish(1.6, 127, (t) => 380 + 520 * Math.exp(-t / 0.25), 0.7, env.swell(0.03, 0.42, 1.6)), 0.14]]; } },
  // Zurückspulen: weiches Zwitschern einer Kassette, wird schneller und höher
  { name: 'rewind', label: 'Zurückspulen', cut: 1900, sec: 1.35, peak: 0.36, rec: [],
    syn: () => { const all = (t) => Math.min(1, t / 0.08) * Math.min(1, Math.max(0, 1.33 - t) / 0.12), wob = (t) => 0.55 + 0.45 * Math.sin(2 * Math.PI * (13 * t + 5 * t * t));
      return [[glide(1.35, (t) => 260 + 330 * t / 1.35 + 70 * Math.sin(2 * Math.PI * (13 * t + 5 * t * t)), (t) => all(t) * wob(t), [1, 0.2, 0.06]), 0.72], [swish(1.35, 128, (t) => 600 + 700 * t / 1.35, 1.3, (t) => all(t) * wob(t)), 0.28]]; } },
  // 10 MINUTE TIMER (levels/laptimer.js), Vorsilbe lt1-: Runde, Umbau, neue Führende, Ticken, Glocke bei 0:00, Feuerwerk
  { pre: 'lt1-', name: 'lap', label: 'Runde voll (kleiner Marimba-Ton)', cut: 1900, sec: 0.34, peak: 0.36, rec: [], syn: () => [[mallet(0.34, 659.26, 0.1), 0.9], [bubble(0.08, 420, 620), 0.1]] },
  { pre: 'lt1-', name: 'lead', label: 'Neue Führende (zwei Marimba-Töne)', cut: 2000, sec: 0.7, peak: 0.4, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.7)), mallet(0.5, 523.25, 0.15), 0.8, 0), mallet(0.5, 783.99, 0.17), 0.9, 0.12), 1]] },
  { pre: 'lt1-', name: 'shift', label: 'Umbau der Strecke (Holz klappt um)', cut: 1500, sec: 0.95, peak: 0.46, rec: [],
    syn: () => { let x = new Float64Array(N(0.95)); [[0.02, 190], [0.17, 235], [0.29, 262], [0.4, 311], [0.52, 349], [0.64, 392]].forEach(([at, f], i) => { x = add(x, modes(0.26, [[f, 1, 0.055], [f * 2.6, 0.24, 0.02], [f * 0.5, 0.3, 0.05]]), 0.95 - 0.07 * i, at); });
      return [[x, 0.86], [swish(0.8, 141, (t) => 380 + 500 * t, 0.8, env.swell(0.1, 0.2, 0.8)), 0.14]]; } },
  { pre: 'lt1-', name: 'tick', label: 'Weiches Ticken der letzten zehn Sekunden', cut: 1500, sec: 0.2, peak: 0.4, rec: [], syn: () => [[modes(0.2, [[523.25, 1, 0.032], [1318, 0.18, 0.012], [262, 0.35, 0.04]]), 1]] },
  { pre: 'lt1-', name: 'bell', label: 'Glocke bei 0:00', cut: 1700, sec: 2.6, peak: 0.5, rec: [],
    syn: () => { const b = modes(2.6, [[196, 0.5, 1.2], [392, 1, 0.95], [588, 0.3, 0.5], [784, 0.42, 0.42], [1176, 0.12, 0.2]]); return [[add(add(new Float64Array(N(2.6)), b, 1, 0), b, 0.7, 0.62), 0.94], [glide(0.2, (t) => 90 + 120 * Math.exp(-t / 0.03), env.pluck(0.06), [1, 0.1]), 0.06]]; } },
  { pre: 'lt1-', name: 'fire', label: 'Feuerwerk von weitem (dumpfer Knall, Prasseln)', cut: 1100, sec: 0.9, peak: 0.42, rec: [],
    syn: () => [[glide(0.5, (t) => 58 + 90 * Math.exp(-t / 0.04), env.pluck(0.12), [1, 0.2]), 0.62], [swish(0.9, 143, (t) => 700 - 260 * t, 0.7, env.pluck(0.2)), 0.38]] },
  // CAN CHONK FIT THROUGH? (levels/chonk.js), Vorsilbe ck1-: weicher Kater plumpst, quetscht sich, ploppt heraus
  { pre: 'ck1-', name: 'land', label: 'Dicker Kater plumpst auf (weich)', cut: 1100, sec: 0.5, peak: 0.52, rec: [],
    syn: () => [[glide(0.42, (t) => 66 + 120 * Math.exp(-t / 0.035) + 9 * Math.sin(2 * Math.PI * 9 * t) * Math.exp(-t / 0.2), env.pluck(0.12), [1, 0.25, 0.06]), 0.74], [swish(0.3, 151, (t) => 420 + 260 * Math.exp(-t / 0.05), 0.7, env.pluck(0.06)), 0.26]] },
  { pre: 'ck1-', name: 'squeeze', label: 'Quetschen (Gummi knarzt nach oben)', cut: 1900, sec: 0.5, peak: 0.4, rec: [],
    syn: () => { let ph = 0, last = 0; const stick = (t) => { ph += (t - last) * (30 + 34 * t); last = t; const q = ph % 1; return 0.35 + 0.65 * Math.sin(Math.PI * q) ** 2; }, all = (t) => Math.sin(Math.PI * Math.min(1, t / 0.47)) ** 0.8;
      return [[glide(0.5, (t) => 235 + 210 * t / 0.5 + 34 * Math.sin(2 * Math.PI * 31 * t), (t) => all(t) * stick(t), [1, 0.42, 0.2, 0.08]), 0.8], [swish(0.5, 152, (t) => 620 + 700 * t, 1.6, (t) => all(t) * 0.8), 0.2]]; } },
  { pre: 'ck1-', name: 'pop', label: 'Plopp wie ein Korken', cut: 2100, sec: 0.42, peak: 0.52, rec: [],
    syn: () => [[glide(0.12, (t) => 210 + 620 * Math.min(1, t / 0.07), (t) => Math.sin(Math.PI * Math.min(1, t / 0.12)) ** 1.2, [1, 0.2, 0.05]), 0.62], [glide(0.4, (t) => 74 + 90 * Math.exp(-t / 0.03), env.pluck(0.09), [1, 0.2]), 0.3], [swish(0.16, 153, () => 760, 0.8, env.pluck(0.025)), 0.08]] },
  { pre: 'ck1-', name: 'slide', label: 'Rutscht ins Glasrohr (Quietschen gleitet hinab)', cut: 1800, sec: 1.1, peak: 0.36, rec: [],
    syn: () => { const all = (t) => Math.min(1, t / 0.07) * Math.min(1, Math.max(0, 1.08 - t) / 0.3); return [[glide(1.1, (t) => 640 - 330 * t / 1.1 + 26 * Math.sin(2 * Math.PI * 19 * t) + 40 * Math.sin(2 * Math.PI * 3.2 * t), (t) => all(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 19 * t)), [1, 0.2, 0.08]), 0.78], [swish(1.1, 154, (t) => 900 - 380 * t, 1.1, all), 0.22]]; } },
  { pre: 'ck1-', name: 'crank', label: 'Nudelwalzen drehen (Knarren und Klicken)', cut: 1300, sec: 2.1, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(2.1)); for (let i = 0; i < 17; i++) x = add(x, modes(0.11, [[i % 2 ? 262 : 233, 1, 0.026], [610, 0.22, 0.012], [130, 0.4, 0.03]]), 0.72 + 0.28 * Math.sin(i * 1.7), 0.03 + i * 0.118); const all = (t) => Math.min(1, t / 0.1) * Math.min(1, Math.max(0, 2.05 - t) / 0.25);
      return [[x, 0.64], [glide(2.1, (t) => 98 + 9 * Math.sin(2 * Math.PI * 4.2 * t), (t) => all(t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 8.5 * t)), [1, 0.4, 0.15]), 0.24], [swish(2.1, 155, (t) => 420 + 90 * Math.sin(2 * Math.PI * 2.1 * t), 1.2, all), 0.12]]; } },
  { pre: 'ck1-', name: 'squash', label: 'PIP landet auf CHONK (Plumps mit Quietschspielzeug)', cut: 1900, sec: 0.62, peak: 0.52, rec: [],
    syn: () => [[glide(0.4, (t) => 60 + 170 * Math.exp(-t / 0.03), env.pluck(0.11), [1, 0.25]), 0.56], [add(new Float64Array(N(0.62)), glide(0.34, (t) => 520 + 380 * Math.sin(Math.PI * Math.min(1, t / 0.2)) - 120 * t, (t) => Math.sin(Math.PI * Math.min(1, t / 0.32)) ** 0.9, [1, 0.3, 0.12]), 1, 0.05), 0.36], [swish(0.2, 156, () => 640, 0.8, env.pluck(0.04)), 0.08]] },
  { pre: 'ck1-', name: 'rip', label: 'Kartonboden reißt', cut: 2000, sec: 0.55, peak: 0.44, rec: [],
    syn: () => { const r = noiseGen(157), J = Array.from({ length: 40 }, () => 0.35 + 0.65 * Math.abs(r())); return [[swish(0.55, 158, (t) => 700 + 1100 * Math.min(1, t / 0.3), 0.9, (t) => Math.min(1, t / 0.02) * (t < 0.3 ? 1 : Math.exp(-(t - 0.3) / 0.05)) * J[Math.min(39, Math.floor(t * 74))]), 0.72], [glide(0.5, (t) => 80 + 110 * Math.exp(-t / 0.04), (t) => (t < 0.26 ? 0 : env.pluck(0.07)(t - 0.26)), [1, 0.3]), 0.28]]; } },
  // 4 KINGDOMS, 3 WARS (scenarios/empire), Vorsilbe em1-: Kriegshorn, Klingen und Schilde, Mammuts, Drache, Fanfare
  { pre: 'em1-', name: 'horn', label: 'Kriegshorn (zwei tiefe Töne)', cut: 1300, sec: 1.9, peak: 0.46, rec: [],
    syn: () => { const tone = (sec, hz) => glide(sec, (t) => hz * (1 - 0.05 * Math.exp(-t / 0.05)) * (1 + 0.004 * Math.sin(2 * Math.PI * 5 * t)), (t) => Math.min(1, t / 0.07) * (t < sec - 0.3 ? 1 : Math.max(0, (sec - t) / 0.3)), [1, 0.62, 0.42, 0.2, 0.1]); return [[add(add(new Float64Array(N(1.9)), tone(0.62, 146.83), 0.85, 0), tone(1.25, 220), 1, 0.55), 0.94], [swish(1.9, 171, () => 420, 0.7, (t) => 0.4 * Math.sin(Math.PI * Math.min(1, t / 1.9))), 0.06]]; } },
  { pre: 'em1-', name: 'clash-0', label: 'Schilde und Klingen (hell gedämpft)', cut: 1700, sec: 0.3, peak: 0.44, rec: [],
    syn: () => [[modes(0.3, [[310, 1, 0.035], [742, 0.42, 0.03], [1130, 0.2, 0.022], [180, 0.6, 0.045]]), 0.8], [swish(0.12, 172, () => 900, 0.9, env.pluck(0.03)), 0.2]] },
  { pre: 'em1-', name: 'clash-1', label: 'Schilde und Klingen (tiefer)', cut: 1500, sec: 0.32, peak: 0.44, rec: [],
    syn: () => [[modes(0.32, [[246, 1, 0.045], [598, 0.4, 0.03], [905, 0.2, 0.024], [150, 0.6, 0.05]]), 0.8], [swish(0.12, 173, () => 760, 0.9, env.pluck(0.035)), 0.2]] },
  { pre: 'em1-', name: 'march', label: 'Marschtritte (leise)', cut: 900, sec: 0.62, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(0.62)); [0, 0.13, 0.27, 0.4].forEach((t, i) => { x = add(x, modes(0.14, [[i % 2 ? 118 : 134, 1, 0.03], [330, 0.2, 0.012]]), i % 2 ? 0.8 : 1, t); }); return [[x, 0.9], [swish(0.6, 174, () => 520, 0.7, (t) => 0.5 + 0.5 * Math.sin(2 * Math.PI * 7.6 * t)), 0.1]]; } },
  { pre: 'em1-', name: 'rumble', label: 'Mammutherde rollt an', cut: 520, sec: 2.6, peak: 0.5, rec: [],
    syn: () => { const r = noiseGen(175); let x = new Float64Array(N(2.6)); for (let i = 0; i < 24; i++) x = add(x, glide(0.24, (t) => 46 + 40 * Math.exp(-t / 0.04), env.pluck(0.07), [1, 0.2]), 0.5 + 0.5 * Math.abs(r()), 0.02 + i * 0.1 + 0.03 * r()); return [[x, 0.8], [swish(2.6, 176, () => 170, 0.6, (t) => Math.sin(Math.PI * Math.min(1, t / 2.6))), 0.2]]; } },
  { pre: 'em1-', name: 'trumpet', label: 'Mammut trompetet', cut: 1700, sec: 0.95, peak: 0.42, rec: [],
    syn: () => [[glide(0.95, (t) => 300 + 250 * Math.sin(Math.PI * Math.min(1, t / 0.55)) + 14 * Math.sin(2 * Math.PI * 23 * t), (t) => Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.45) / 0.16), [1, 0.7, 0.45, 0.2]), 0.92], [swish(0.95, 177, (t) => 600 + 500 * Math.sin(Math.PI * Math.min(1, t / 0.6)), 1, (t) => 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.8))), 0.08]] },
  { pre: 'em1-', name: 'roar', label: 'Drache brüllt', cut: 1100, sec: 1.8, peak: 0.52, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.12) * (t < 0.95 ? 1 : Math.exp(-(t - 0.95) / 0.24)); return [[glide(1.8, (t) => 92 + 46 * Math.sin(Math.PI * Math.min(1, t / 0.8)) - 14 * t, (t) => e(t) * (0.62 + 0.38 * Math.sin(2 * Math.PI * 27 * t)), [1, 0.8, 0.6, 0.4, 0.22]), 0.6], [swish(1.8, 178, (t) => 260 + 420 * Math.sin(Math.PI * Math.min(1, t / 0.9)), 0.9, (t) => e(t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 19 * t))), 0.4]]; } },
  { pre: 'em1-', name: 'flame', label: 'Feuerstrahl', cut: 1300, sec: 1.5, peak: 0.44, rec: [],
    syn: () => [[swish(1.5, 179, (t) => 340 + 380 * Math.min(1, t / 0.3) - 180 * t, 0.7, (t) => Math.min(1, t / 0.09) * Math.exp(-Math.max(0, t - 0.7) / 0.28)), 0.82], [glide(1.5, (t) => 70 + 12 * Math.sin(2 * Math.PI * 11 * t), (t) => Math.min(1, t / 0.1) * Math.exp(-Math.max(0, t - 0.6) / 0.3), [1, 0.5]), 0.18]] },
  { pre: 'em1-', name: 'coin', label: 'Krone fliegt ein', cut: 2200, sec: 0.7, peak: 0.4, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.7)), mallet(0.5, 587.33, 0.12), 0.7, 0), mallet(0.6, 880, 0.18), 0.9, 0.07), 1]] },
  { pre: 'em1-', name: 'drum', label: 'Trommelwirbel vor der Krönung', cut: 800, sec: 2.6, peak: 0.44, rec: [],
    syn: () => { const r = noiseGen(180); let x = new Float64Array(N(2.6)); for (let i = 0; i < 44; i++) x = add(x, modes(0.14, [[150 + 6 * r(), 1, 0.035], [286, 0.4, 0.02]]), (0.25 + 0.75 * i / 44) * (0.85 + 0.15 * r()), 0.02 + i * 0.056); return [[x, 1]]; } },
  { pre: 'em1-', name: 'fanfare', label: 'Fanfare (Sieg)', cut: 1500, sec: 2.5, peak: 0.48, rec: [],
    syn: () => { const brass = (sec, hz) => glide(sec, (t) => hz * (1 + 0.004 * Math.sin(2 * Math.PI * 5.2 * t)), (t) => Math.min(1, t / 0.035) * (t < sec - 0.16 ? 1 - 0.25 * t / sec : Math.max(0, (sec - t) / 0.16) * 0.75), [1, 0.6, 0.38, 0.18, 0.08]); let x = new Float64Array(N(2.5)); for (const [t, sec, hz, k] of [[0, 0.2, 293.66, 0.8], [0.2, 0.2, 293.66, 0.8], [0.4, 0.34, 369.99, 0.9], [0.74, 1.6, 440, 1], [0.74, 1.6, 293.66, 0.7], [0.74, 1.6, 220, 0.6]]) x = add(x, brass(sec, hz), k, t); return [[x, 0.92], [add(new Float64Array(N(2.5)), mallet(1.2, 880, 0.4), 1, 0.76), 0.08]]; } },
  // BEACH VS DESERT (scenarios/buildoff), Vorsilbe bd1-: Steine, Meer, Sturm, Tiere, Kanone, Feuerwerk
  { pre: 'bd1-', name: 'place-0', label: 'Stein sitzt (dumpf, sandig)', cut: 1300, sec: 0.26, peak: 0.42, rec: [],
    syn: () => [[modes(0.26, [[196, 1, 0.045], [412, 0.34, 0.03], [98, 0.6, 0.05]]), 0.82], [swish(0.16, 201, () => 620, 0.8, env.pluck(0.045)), 0.18]] },
  { pre: 'bd1-', name: 'place-1', label: 'Stein sitzt (etwas heller)', cut: 1400, sec: 0.26, peak: 0.42, rec: [],
    syn: () => [[modes(0.26, [[233, 1, 0.042], [486, 0.32, 0.028], [117, 0.6, 0.048]]), 0.82], [swish(0.16, 202, () => 700, 0.8, env.pluck(0.04)), 0.18]] },
  { pre: 'bd1-', name: 'bonk', label: 'Träger landet auf dem Kopf (komisch)', cut: 1600, sec: 0.42, peak: 0.42, rec: [],
    syn: () => [[glide(0.42, (t) => 210 + 190 * Math.exp(-t / 0.05) + 9 * Math.sin(2 * Math.PI * 17 * t), env.pluck(0.11), [1, 0.3, 0.08]), 0.85], [mallet(0.3, 392, 0.07), 0.15]] },
  { pre: 'bd1-', name: 'slip', label: 'Ausrutscher (Flöte abwärts)', cut: 1700, sec: 0.5, peak: 0.36, rec: [],
    syn: () => [[glide(0.5, (t) => 760 - 860 * t + 12 * Math.sin(2 * Math.PI * 9 * t), (t) => Math.min(1, t / 0.03) * Math.max(0, 1 - t / 0.48), [1, 0.08]), 1]] },
  { pre: 'bd1-', name: 'swell', label: 'Das Meer zieht sich zurück', cut: 700, sec: 2.4, peak: 0.42, rec: [],
    syn: () => [[swish(2.4, 203, (t) => 190 + 130 * t, 0.6, (t) => Math.min(1, t / 1.6) ** 1.6 * (t < 2.1 ? 1 : Math.max(0, (2.4 - t) / 0.3))), 0.8], [glide(2.4, (t) => 48 + 9 * t, (t) => Math.min(1, t / 1.8) ** 2 * (t < 2.1 ? 1 : Math.max(0, (2.4 - t) / 0.3)), [1, 0.5]), 0.2]] },
  { pre: 'bd1-', name: 'crash', label: 'Welle bricht über den Bau', cut: 1500, sec: 2.6, peak: 0.52, rec: [],
    syn: () => [[swish(2.6, 204, (t) => 720 * Math.exp(-t / 1.1) + 210, 0.55, (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.72)), 0.72], [glide(2.6, (t) => 44 + 60 * Math.exp(-t / 0.09), env.pluck(0.34), [1, 0.3]), 0.2], [swish(2.6, 205, (t) => 1050 + 180 * Math.sin(2 * Math.PI * 3.1 * t), 1.2, (t) => Math.min(1, t / 0.4) * Math.exp(-Math.max(0, t - 0.4) / 0.7)), 0.12]] },
  { pre: 'bd1-', name: 'wind', label: 'Wirbelsturm heult', cut: 1100, sec: 2.6, peak: 0.42, rec: [],
    syn: () => { const e = (t) => Math.sin(Math.PI * Math.min(1, t / 2.6)) ** 0.7; return [[swish(2.6, 206, (t) => 420 + 190 * Math.sin(2 * Math.PI * 0.75 * t), 3.2, e), 0.62], [swish(2.6, 207, () => 190, 0.6, e), 0.38]]; } },
  { pre: 'bd1-', name: 'gull', label: 'Möwe ruft (gedämpft)', cut: 1700, sec: 0.9, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(0.9)); for (const [t, k, hz] of [[0, 0.8, 760], [0.24, 1, 830], [0.5, 0.8, 740]]) x = add(x, glide(0.24, (u) => hz * (1 + 0.32 * Math.sin(Math.PI * Math.min(1, u / 0.2)) - 0.5 * u), (u) => Math.sin(Math.PI * Math.min(1, u / 0.24)), [1, 0.45, 0.2]), k, t); return [[x, 1]]; } },
  { pre: 'bd1-', name: 'roll', label: 'Kugel rollt heran', cut: 600, sec: 2.6, peak: 0.46, rec: [],
    syn: () => { const r = noiseGen(208); let x = new Float64Array(N(2.6)), t = 0.02; for (let i = 0; t < 2.45; i++) { x = add(x, glide(0.18, (u) => 58 + 34 * Math.exp(-u / 0.03), env.pluck(0.05), [1, 0.3]), (0.25 + 0.75 * t / 2.5) * (0.8 + 0.2 * r()), t); t += 0.17 - 0.045 * t; } return [[x, 0.7], [swish(2.6, 209, (u) => 150 + 60 * u, 0.7, (u) => Math.min(1, u / 2.2) ** 1.4 * (u < 2.45 ? 1 : Math.max(0, (2.6 - u) / 0.15))), 0.3]]; } },
  { pre: 'bd1-', name: 'whale', label: 'Wal singt', cut: 1000, sec: 2.2, peak: 0.42, rec: [],
    syn: () => [[glide(2.2, (t) => 150 + 120 * Math.sin(Math.PI * Math.min(1, t / 1.25)) ** 2 + 60 * Math.max(0, t - 1.35) + 3 * Math.sin(2 * Math.PI * 5 * t), (t) => Math.min(1, t / 0.22) * (t < 1.75 ? 1 : Math.max(0, (2.2 - t) / 0.45)), [1, 0.4, 0.22, 0.08]), 1]] },
  { pre: 'bd1-', name: 'spout', label: 'Fontäne schießt einen Stein hoch', cut: 1300, sec: 0.55, peak: 0.38, rec: [],
    syn: () => [[swish(0.55, 210, (t) => 420 + 620 * Math.min(1, t / 0.3), 0.9, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.16)), 0.75], [bubble(0.22, 180, 460), 0.25]] },
  { pre: 'bd1-', name: 'camel', label: 'Kamel brummt', cut: 1000, sec: 1.05, peak: 0.42, rec: [],
    syn: () => [[voice(1.05, (t) => 104 + 26 * Math.sin(Math.PI * Math.min(1, t / 0.7)) - 18 * t, (t) => [[420 + 160 * Math.sin(Math.PI * Math.min(1, t / 0.8)), 1, 150], [860, 0.4, 170]], (t) => Math.min(1, t / 0.08) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 21 * t)) * (t < 0.7 ? 1 : Math.max(0, (1.05 - t) / 0.35))), 1]] },
  { pre: 'bd1-', name: 'clack', label: 'Krabbenbeine klappern', cut: 1500, sec: 0.34, peak: 0.38, rec: [],
    syn: () => { let x = new Float64Array(N(0.34)); [0, 0.09, 0.17].forEach((t, i) => { x = add(x, modes(0.12, [[520 - i * 60, 1, 0.018], [260, 0.6, 0.022]]), 1 - i * 0.2, t); }); return [[x, 1]]; } },
  { pre: 'bd1-', name: 'snip', label: 'Riesenschere schnappt zu', cut: 1500, sec: 0.6, peak: 0.48, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.6)), modes(0.2, [[470, 0.7, 0.03], [235, 0.6, 0.035]]), 0.6, 0), modes(0.42, [[176, 1, 0.07], [352, 0.5, 0.045], [88, 0.8, 0.08]]), 1, 0.11), 0.86], [swish(0.3, 211, (t) => 500 + 900 * t, 1, env.pluck(0.06)), 0.14]] },
  { pre: 'bd1-', name: 'worm', label: 'Sandwurm brüllt', cut: 800, sec: 2.2, peak: 0.52, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.18) * (t < 1.4 ? 1 : Math.exp(-(t - 1.4) / 0.24)); return [[glide(2.2, (t) => 58 + 34 * Math.sin(Math.PI * Math.min(1, t / 1.5)) - 6 * t, (t) => e(t) * (0.58 + 0.42 * Math.sin(2 * Math.PI * 19 * t)), [1, 0.85, 0.7, 0.5, 0.34, 0.2]), 0.62], [swish(2.2, 212, (t) => 200 + 330 * Math.sin(Math.PI * Math.min(1, t / 1.4)), 0.8, e), 0.38]]; } },
  { pre: 'bd1-', name: 'chomp', label: 'Biss in den Stein', cut: 1300, sec: 0.5, peak: 0.46, rec: [],
    syn: () => { const r = noiseGen(213); let x = new Float64Array(N(0.5)); for (let i = 0; i < 9; i++) x = add(x, modes(0.14, [[170 + 60 * r(), 1, 0.03], [390 + 90 * r(), 0.4, 0.02]]), 1 - i * 0.08, 0.005 + i * 0.03 + 0.008 * Math.abs(r())); return [[x, 0.75], [swish(0.4, 214, () => 380, 0.7, env.pluck(0.11)), 0.25]]; } },
  { pre: 'bd1-', name: 'cannon', label: 'Kanone (weicher Knall)', cut: 900, sec: 1.5, peak: 0.55, rec: [],
    syn: () => [[glide(1.5, (t) => 42 + 120 * Math.exp(-t / 0.045), env.pluck(0.26), [1, 0.4, 0.12]), 0.66], [swish(1.5, 215, (t) => 170 + 520 * Math.exp(-t / 0.12), 0.6, env.pluck(0.24)), 0.34]] },
  { pre: 'bd1-', name: 'firework', label: 'Feuerwerk (fern und weich)', cut: 1200, sec: 1.3, peak: 0.42, rec: [],
    syn: () => { const r = noiseGen(216); let x = new Float64Array(N(1.3)); for (let i = 0; i < 26; i++) x = add(x, modes(0.05, [[600 + 260 * r(), 1, 0.008]]), 0.16 * (1 - i / 30), 0.16 + i * 0.036 + 0.012 * Math.abs(r())); return [[glide(1.3, (t) => 52 + 90 * Math.exp(-t / 0.04), env.pluck(0.18), [1, 0.35]), 0.6], [swish(1.3, 217, (t) => 260 + 300 * Math.exp(-t / 0.1), 0.7, env.pluck(0.2)), 0.24], [x, 0.16]]; } },
  { pre: 'bd1-', name: 'layer', label: 'Ebene fertig (drei Töne aufwärts)', cut: 1900, sec: 1.0, peak: 0.4, rec: [],
    syn: () => [[add(add(add(new Float64Array(N(1.0)), mallet(0.5, C4 * 2, 0.16), 0.75, 0), mallet(0.5, E4 * 2, 0.16), 0.8, 0.1), mallet(0.75, G4 * 2, 0.24), 1, 0.2), 1]] },
  { pre: 'bd1-', name: 'lead', label: 'Führungswechsel (zwei Töne)', cut: 1700, sec: 0.8, peak: 0.38, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.8)), mallet(0.5, A3 * 2, 0.14), 0.8, 0), mallet(0.6, D4 * 2, 0.22), 1, 0.12), 1]] },
  { pre: 'bd1-', name: 'news', label: 'Meldung (dunkler Doppelschlag)', cut: 1200, sec: 0.8, peak: 0.42, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.8)), mallet(0.5, 196, 0.14), 0.9, 0), mallet(0.62, 146.83, 0.24), 1, 0.14), 0.9], [modes(0.8, [[73.4, 1, 0.16]]), 0.1]] },
  { pre: 'bd1-', name: 'impact', label: 'Meteor schlägt ein', cut: 1000, sec: 1.2, peak: 0.52, rec: [],
    syn: () => { const r = noiseGen(218); let x = new Float64Array(N(1.2)); for (let i = 0; i < 14; i++) x = add(x, modes(0.1, [[210 + 90 * r(), 1, 0.022], [430 + 120 * r(), 0.35, 0.014]]), 0.5 * (1 - i / 16), 0.06 + i * 0.045 + 0.012 * Math.abs(r())); return [[glide(1.2, (t) => 46 + 105 * Math.exp(-t / 0.05), env.pluck(0.22), [1, 0.4, 0.14]), 0.58], [swish(1.2, 219, (t) => 190 + 460 * Math.exp(-t / 0.13), 0.6, env.pluck(0.2)), 0.27], [x, 0.15]]; } },
  { pre: 'bd1-', name: 'fall', label: 'Meteor fällt (Rauschen abwärts)', cut: 1300, sec: 1.0, peak: 0.36, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.75) ** 1.5 * (t < 0.86 ? 1 : Math.max(0, (1 - t) / 0.14)); return [[swish(1.0, 220, (t) => 980 - 620 * t, 1.1, e), 0.72], [glide(1.0, (t) => 520 - 300 * t, e, [1, 0.12]), 0.28]]; } },
  { pre: 'bd1-', name: 'snap', label: 'PINCHY schnappt dreimal (Holzblock)', cut: 1700, sec: 1.1, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); [[0, 1, 392], [0.21, 0.9, 440], [0.42, 1, 523]].forEach(([t, k, hz]) => { x = add(x, modes(0.16, [[hz, 1, 0.03], [hz * 2.02, 0.35, 0.018], [hz / 2, 0.6, 0.04]]), k, t); x = add(x, modes(0.12, [[hz * 0.8, 0.7, 0.022]]), k * 0.6, t + 0.055); }); return [[x, 1]]; } },
  { pre: 'bd1-', name: 'yip', label: 'FENNO ruft (kurzes, weiches Bellen)', cut: 1500, sec: 1.0, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.0)); for (const [t, k, hz] of [[0, 0.85, 330], [0.24, 0.9, 350], [0.5, 1, 392]]) x = add(x, voice(0.3, (u) => hz * (1 + 0.34 * Math.sin(Math.PI * Math.min(1, u / 0.16)) - 0.4 * u), (u) => [[720 + 380 * Math.sin(Math.PI * Math.min(1, u / 0.18)), 1, 190], [1250, 0.35, 220]], (u) => Math.min(1, u / 0.018) * Math.exp(-Math.max(0, u - 0.07) / 0.055)), k, t); return [[x, 1]]; } },
  // CATS VS DOGS: WHOSE CASTLE SURVIVES? (scenarios/castles), Vorsilbe cd1-: Katapulte, stürzende Mauern, Tiere, Maus GARY
  { pre: 'cd1-', name: 'twang', label: 'Katapult schnellt hoch', cut: 1300, sec: 0.5, peak: 0.42, rec: [],
    syn: () => [[modes(0.4, [[150, 1, 0.05], [318, 0.45, 0.035], [76, 0.7, 0.06]]), 0.6], [glide(0.5, (t) => 128 + 70 * Math.exp(-t / 0.05) + 7 * Math.sin(2 * Math.PI * 23 * t), env.pluck(0.09), [1, 0.4, 0.15]), 0.25], [swish(0.4, 221, (t) => 360 + 700 * Math.min(1, t / 0.2), 0.9, (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.1)), 0.15]] },
  { pre: 'cd1-', name: 'heave', label: 'Katapult wirft ein schweres Geschoss', cut: 1000, sec: 0.9, peak: 0.48, rec: [],
    syn: () => [[modes(0.8, [[96, 1, 0.09], [204, 0.5, 0.05], [48, 0.8, 0.1]]), 0.6], [swish(0.9, 222, (t) => 220 + 640 * Math.min(1, t / 0.35), 0.8, (t) => Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.1) / 0.2)), 0.4]] },
  { pre: 'cd1-', name: 'stone-0', label: 'Geschoss trifft die Mauer (dumpf)', cut: 1100, sec: 0.5, peak: 0.46, rec: [],
    syn: () => { const r = noiseGen(223); let x = new Float64Array(N(0.5)); for (let i = 0; i < 7; i++) x = add(x, modes(0.1, [[250 + 80 * r(), 1, 0.018], [520 + 90 * r(), 0.3, 0.012]]), 0.6 * (1 - i / 8), 0.03 + i * 0.045 + 0.01 * Math.abs(r())); return [[modes(0.5, [[118, 1, 0.06], [246, 0.45, 0.035], [62, 0.8, 0.07]]), 0.66], [x, 0.22], [swish(0.3, 224, () => 420, 0.7, env.pluck(0.07)), 0.12]]; } },
  { pre: 'cd1-', name: 'stone-1', label: 'Geschoss trifft die Mauer (etwas heller)', cut: 1200, sec: 0.5, peak: 0.46, rec: [],
    syn: () => { const r = noiseGen(225); let x = new Float64Array(N(0.5)); for (let i = 0; i < 6; i++) x = add(x, modes(0.1, [[290 + 80 * r(), 1, 0.017], [600 + 90 * r(), 0.28, 0.011]]), 0.6 * (1 - i / 7), 0.04 + i * 0.05 + 0.01 * Math.abs(r())); return [[modes(0.5, [[138, 1, 0.055], [285, 0.42, 0.033], [70, 0.8, 0.065]]), 0.66], [x, 0.22], [swish(0.3, 226, () => 480, 0.7, env.pluck(0.06)), 0.12]]; } },
  { pre: 'cd1-', name: 'topple', label: 'Turm neigt sich (Knarren)', cut: 900, sec: 1.3, peak: 0.42, rec: [],
    syn: () => { const r = noiseGen(227); let x = new Float64Array(N(1.3)), t = 0.02; for (let i = 0; t < 1.1; i++) { x = add(x, modes(0.09, [[150 + 26 * i * 0.3 + 20 * r(), 1, 0.02], [330 + 40 * r(), 0.4, 0.013]]), 0.45 + 0.55 * t, t); t += 0.115 - 0.055 * t; } return [[x, 0.6], [glide(1.3, (u) => 92 - 26 * u + 5 * Math.sin(2 * Math.PI * 6 * u), (u) => Math.min(1, u / 0.5) * (u < 1.05 ? 1 : Math.max(0, (1.3 - u) / 0.25)), [1, 0.6, 0.35, 0.2]), 0.4]]; } },
  { pre: 'cd1-', name: 'crash', label: 'Turm stürzt ein, Steine poltern nach', cut: 1000, sec: 2.6, peak: 0.6, rec: [],
    syn: () => { const r = noiseGen(228); let x = new Float64Array(N(2.6)); for (let i = 0; i < 46; i++) { const t = 0.04 + 2.1 * (i / 46) ** 1.5 + 0.03 * Math.abs(r()); x = add(x, modes(0.2, [[128 + 62 * r(), 1, 0.035], [300 + 110 * r(), 0.42, 0.02], [70, 0.5, 0.04]]), (0.45 + 0.35 * Math.abs(r())) * (1 - 0.72 * t / 2.3), t); } return [[glide(2.6, (t) => 40 + 78 * Math.exp(-t / 0.07), env.pluck(0.36), [1, 0.45, 0.15]), 0.4], [x, 0.4], [swish(2.6, 229, (t) => 200 + 380 * Math.exp(-t / 0.3), 0.6, (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.62)), 0.2]]; } },
  { pre: 'cd1-', name: 'goat', label: 'Riesenziege meckert', cut: 1300, sec: 1.3, peak: 0.44, rec: [],
    syn: () => [[voice(1.3, (t) => 178 - 26 * t + 13 * Math.sin(2 * Math.PI * 11 * t), (t) => [[640 + 120 * Math.sin(Math.PI * Math.min(1, t / 0.9)), 1, 190], [1180, 0.4, 210]], (t) => Math.min(1, t / 0.05) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 11 * t)) * (t < 0.95 ? 1 : Math.max(0, (1.3 - t) / 0.35))), 1]] },
  { pre: 'cd1-', name: 'gallop', label: 'Galopp heran', cut: 700, sec: 1.5, peak: 0.44, rec: [],
    syn: () => { let x = new Float64Array(N(1.5)); for (let i = 0; i < 4; i++) for (const [d, k] of [[0, 0.8], [0.09, 0.7], [0.17, 1]]) x = add(x, modes(0.16, [[104, 1, 0.032], [215, 0.4, 0.02], [58, 0.7, 0.045]]), k * (0.5 + 0.14 * i), 0.02 + i * 0.34 + d); return [[x, 1]]; } },
  { pre: 'cd1-', name: 'ram', label: 'Kopfstoß gegen den Turm', cut: 1000, sec: 1.1, peak: 0.56, rec: [],
    syn: () => [[glide(1.1, (t) => 50 + 130 * Math.exp(-t / 0.035), env.pluck(0.17), [1, 0.4, 0.12]), 0.6], [mallet(0.6, 196, 0.12), 0.2], [swish(0.8, 230, (t) => 260 + 420 * Math.exp(-t / 0.08), 0.7, env.pluck(0.12)), 0.2]] },
  { pre: 'cd1-', name: 'mole', label: 'Maulwurf kichert', cut: 1100, sec: 0.95, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.95)); [0, 0.15, 0.3, 0.45, 0.6].forEach((t, i) => { x = add(x, voice(0.18, (u) => 150 - 7 * i + 46 * Math.exp(-u / 0.03), () => [[520, 1, 160], [980, 0.3, 180]], (u) => Math.min(1, u / 0.012) * Math.exp(-u / 0.05)), 1 - i * 0.1, t); }); return [[x, 1]]; } },
  { pre: 'cd1-', name: 'thunder', label: 'Blitz und Donner (fern, weich)', cut: 700, sec: 2.6, peak: 0.54, rec: [],
    syn: () => { const r = noiseGen(231); let x = new Float64Array(N(2.6)); for (let i = 0; i < 9; i++) x = add(x, glide(0.7, (u) => 42 + 60 * Math.exp(-u / 0.05), env.pluck(0.13), [1, 0.5]), 0.9 * (1 - i / 11), 0.02 + i * 0.17 + 0.06 * Math.abs(r())); return [[x, 0.55], [swish(2.6, 232, (t) => 130 + 330 * Math.exp(-t / 0.2), 0.6, (t) => Math.min(1, t / 0.015) * Math.exp(-t / 0.7)), 0.45]]; } },
  { pre: 'cd1-', name: 'gift', label: 'Geschenk rollt an (kleine Spieluhr)', cut: 1900, sec: 1.4, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(1.4)); [[0, C5], [0.16, G4], [0.32, E4 * 2], [0.52, C5 * 1.5]].forEach(([t, hz], i) => { x = add(x, mallet(0.6, hz, 0.2), 0.75 + 0.08 * i, t); }); return [[x, 1]]; } },
  { pre: 'cd1-', name: 'trap', label: 'Es war eine Falle (Knall und Sprungfeder)', cut: 1500, sec: 1.1, peak: 0.5, rec: [],
    syn: () => [[glide(1.1, (t) => 90 + 260 * Math.exp(-t / 0.03), env.pluck(0.06), [1, 0.3]), 0.45], [glide(1.1, (t) => 200 + 170 * Math.min(1, t / 0.5) + 60 * Math.sin(2 * Math.PI * (15 - 6 * t) * t), (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.26), [1, 0.3, 0.12]), 0.4], [swish(0.6, 233, (t) => 760 - 500 * t, 0.7, env.pluck(0.09)), 0.15]] },
  { pre: 'cd1-', name: 'stork', label: 'Störche klappern', cut: 1500, sec: 0.95, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(0.95)); for (let i = 0; i < 11; i++) x = add(x, modes(0.09, [[430 + 10 * i, 1, 0.016], [860, 0.3, 0.01], [215, 0.5, 0.02]]), 0.6 + 0.4 * Math.sin(Math.PI * i / 10), 0.01 + i * 0.075 - 0.0018 * i * i); return [[x, 1]]; } },
  { pre: 'cd1-', name: 'slap', label: 'Biber klopft den Stein fest', cut: 1200, sec: 0.32, peak: 0.42, rec: [],
    syn: () => [[modes(0.32, [[178, 1, 0.05], [372, 0.4, 0.028], [89, 0.6, 0.05]]), 0.8], [swish(0.16, 234, () => 560, 0.8, env.pluck(0.035)), 0.2]] },
  { pre: 'cd1-', name: 'woof', label: 'Riesenwelpe bellt', cut: 1000, sec: 1.2, peak: 0.54, rec: [],
    syn: () => { let x = new Float64Array(N(1.2)); for (const [t, k, hz] of [[0, 0.9, 128], [0.46, 1, 138]]) x = add(x, voice(0.5, (u) => hz * (1 + 0.42 * Math.sin(Math.PI * Math.min(1, u / 0.2)) - 0.3 * u), (u) => [[430 + 260 * Math.sin(Math.PI * Math.min(1, u / 0.24)), 1, 170], [900, 0.35, 200]], (u) => Math.min(1, u / 0.02) * Math.exp(-Math.max(0, u - 0.12) / 0.08), 18), k, t); return [[x, 0.86], [glide(1.2, (t) => 58 + 30 * Math.exp(-(t % 0.46) / 0.05), (t) => Math.exp(-(t % 0.46) / 0.12) * (t < 0.92 ? 1 : 0), [1, 0.3]), 0.14]]; } },
  { pre: 'cd1-', name: 'wag', label: 'Schwanz fegt vorbei', cut: 900, sec: 0.75, peak: 0.46, rec: [],
    syn: () => [[swish(0.75, 235, (t) => 240 + 460 * Math.sin(Math.PI * Math.min(1, t / 0.5)), 0.9, (t) => Math.sin(Math.PI * Math.min(1, t / 0.6)) ** 1.5), 0.62], [glide(0.75, (t) => 54 + 80 * Math.exp(-Math.max(0, t - 0.28) / 0.04), (t) => (t < 0.28 ? 0 : Math.min(1, (t - 0.28) / 0.006) * Math.exp(-(t - 0.28) / 0.1)), [1, 0.4]), 0.38]] },
  { pre: 'cd1-', name: 'boing', label: 'Stöckchen geworfen (Sprungfeder)', cut: 1500, sec: 0.7, peak: 0.4, rec: [],
    syn: () => [[glide(0.7, (t) => 210 + 330 * Math.min(1, t / 0.4) + 34 * Math.sin(2 * Math.PI * 19 * t), (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.2), [1, 0.35, 0.12]), 1]] },
  { pre: 'cd1-', name: 'meow', label: 'Riesenkätzchen miaut', cut: 1400, sec: 1.6, peak: 0.5, rec: [],
    syn: () => [[voice(1.6, (t) => 168 + 92 * Math.sin(Math.PI * Math.min(1, t / 1.15)) - 24 * t + 3.5 * Math.sin(2 * Math.PI * 5.5 * t), (t) => { const o = Math.sin(Math.PI * Math.min(1, t / 1.2)); return [[380 + 560 * o, 1, 190], [1500 - 500 * o * 0.4, 0.28, 240]]; }, (t) => Math.min(1, t / 0.09) * (t < 1.0 ? 1 : Math.exp(-(t - 1.0) / 0.17)), 16), 1]] },
  { pre: 'cd1-', name: 'paw', label: 'Tatzenhieb', cut: 1000, sec: 0.95, peak: 0.54, rec: [],
    syn: () => [[swish(0.95, 236, (t) => 260 + 700 * Math.min(1, t / 0.18), 0.8, (t) => (t < 0.18 ? (t / 0.18) ** 2 : Math.exp(-(t - 0.18) / 0.05))), 0.3], [glide(0.95, (t) => 48 + 110 * Math.exp(-Math.max(0, t - 0.18) / 0.045), (t) => (t < 0.18 ? 0 : Math.min(1, (t - 0.18) / 0.006) * Math.exp(-(t - 0.18) / 0.17)), [1, 0.42, 0.14]), 0.7]] },
  { pre: 'cd1-', name: 'bark', label: 'PIP bellt mit aller Kraft', cut: 1500, sec: 0.95, peak: 0.5, rec: [],
    syn: () => { let x = new Float64Array(N(0.95)); for (const [t, k, hz] of [[0, 0.8, 270], [0.2, 0.85, 285], [0.42, 1, 320]]) x = add(x, voice(0.4, (u) => hz * (1 + 0.36 * Math.sin(Math.PI * Math.min(1, u / 0.15)) - 0.45 * u), (u) => [[640 + 420 * Math.sin(Math.PI * Math.min(1, u / 0.17)), 1, 190], [1300, 0.35, 220]], (u) => Math.min(1, u / 0.014) * Math.exp(-Math.max(0, u - 0.08) / 0.06)), k, t); return [[x, 0.84], [glide(0.95, (t) => 60 + 60 * Math.exp(-Math.max(0, t - 0.42) / 0.05), (t) => (t < 0.42 ? 0 : Math.min(1, (t - 0.42) / 0.006) * Math.exp(-(t - 0.42) / 0.14)), [1, 0.3]), 0.16]]; } },
  { pre: 'cd1-', name: 'eek', label: 'Kätzchen erschrickt', cut: 1500, sec: 0.8, peak: 0.42, rec: [],
    syn: () => [[voice(0.8, (t) => 250 + 190 * Math.min(1, t / 0.12) - 210 * Math.max(0, t - 0.2) + 10 * Math.sin(2 * Math.PI * 13 * t), (t) => [[760 + 260 * Math.min(1, t / 0.12), 1, 230], [1500, 0.25, 240]], (t) => Math.min(1, t / 0.015) * Math.exp(-Math.max(0, t - 0.25) / 0.14)), 1]] },
  { pre: 'cd1-', name: 'snow', label: 'Riesenschneeball platzt', cut: 1000, sec: 1.7, peak: 0.56, rec: [],
    syn: () => [[swish(1.7, 237, (t) => 240 + 620 * Math.exp(-t / 0.16), 0.55, (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.34)), 0.6], [glide(1.7, (t) => 44 + 90 * Math.exp(-t / 0.05), env.pluck(0.24), [1, 0.35]), 0.4]] },
  { pre: 'cd1-', name: 'gary', label: 'GARYs Picknick ist hin (Platsch und Seufzer)', cut: 1500, sec: 1.05, peak: 0.4, rec: [],
    syn: () => { let x = add(new Float64Array(N(1.05)), swish(0.25, 238, (t) => 520 - 700 * t, 0.8, env.pluck(0.05)), 0.7, 0); x = add(x, bubble(0.16, 420, 190), 0.6, 0.02); return [[x, 0.42], [add(new Float64Array(N(1.05)), voice(0.72, (u) => 500 - 190 * u + 9 * Math.sin(2 * Math.PI * 7 * u), () => [[820, 1, 260]], (u) => Math.min(1, u / 0.05) * (u < 0.4 ? 1 : Math.max(0, (0.72 - u) / 0.32)), 6), 1, 0.3), 0.58]]; } },
  { pre: 'cd1-', name: 'garyhappy', label: 'GARY freut sich (drei Hüpfer)', cut: 1600, sec: 0.9, peak: 0.38, rec: [],
    syn: () => { let x = new Float64Array(N(0.9)); [[0, 480], [0.18, 560], [0.38, 660]].forEach(([t, hz], i) => { x = add(x, glide(0.26, (u) => hz * (1 + 0.24 * Math.sin(Math.PI * Math.min(1, u / 0.14))), (u) => Math.min(1, u / 0.015) * Math.exp(-u / 0.07), [1, 0.22]), 0.8 + 0.1 * i, t); }); return [[x, 1]]; } },
  { pre: 'cd1-', name: 'flagdrop', label: 'Fahne rutscht tiefer (zwei Töne abwärts)', cut: 1600, sec: 0.8, peak: 0.4, rec: [],
    syn: () => [[add(add(new Float64Array(N(0.8)), mallet(0.45, D4 * 2, 0.13), 0.85, 0), mallet(0.6, A3 * 2, 0.2), 1, 0.13), 0.85], [swish(0.5, 239, () => 520, 1, (t) => Math.sin(Math.PI * Math.min(1, t / 0.4)) * 0.8), 0.15]] },
  { pre: 'cd1-', name: 'flagfall', label: 'Die Fahne fällt (Pfeifen abwärts und Schlag)', cut: 1300, sec: 1.7, peak: 0.54, rec: [],
    syn: () => [[glide(1.7, (t) => 620 - 330 * Math.min(1.15, t), (t) => (t < 1.1 ? Math.min(1, t / 0.08) * (0.5 + 0.5 * t) : Math.max(0, 1 - (t - 1.1) / 0.04)), [1, 0.1]), 0.35], [glide(1.7, (t) => 46 + 120 * Math.exp(-Math.max(0, t - 1.15) / 0.045), (t) => (t < 1.15 ? 0 : Math.min(1, (t - 1.15) / 0.006) * Math.exp(-(t - 1.15) / 0.17)), [1, 0.4, 0.14]), 0.65]] },
  // EGG INTO A DRAGON (scenarios/eggdragon), Vorsilbe ed1-: rieselnde Murmeln, Hebel, Glasrohr, Herz, Babydrache. Alles gedämpft.
  ...[0, 1, 2].map((v) => ({ pre: 'ed1-', name: 'pour-' + v, label: 'Murmeln rieseln (gleichmäßiges Rauschen)', cut: 1150, sec: 2.6, peak: 0.3, rec: [],
    syn: () => { const r = noiseGen(301 + v), e = (t) => Math.sin(Math.PI * Math.min(1, t / 2.6)) ** 0.9; let x = new Float64Array(N(2.6)); for (let i = 0; i < 150; i++) { const t = 2.5 * (i + 0.5 * r() + 0.5) / 150; x = add(x, modes(0.05, [[430 + 170 * r(), 1, 0.009], [860 + 200 * r(), 0.25, 0.006]]), (0.35 + 0.3 * Math.abs(r())) * e(t), Math.max(0, t)); } return [[x, 0.42], [swish(2.6, 311 + v, (t) => 520 + 60 * Math.sin(2.1 * t + v), 0.55, e), 0.58]]; } })),
  { pre: 'ed1-', name: 'lever', label: 'CHONK drückt den Hebel (Knarren und Klack)', cut: 1100, sec: 1.0, peak: 0.42, rec: [],
    syn: () => { const r = noiseGen(321); let x = new Float64Array(N(1.0)); for (let i = 0; i < 9; i++) x = add(x, modes(0.09, [[190 + 9 * i + 14 * r(), 1, 0.018], [410 + 30 * r(), 0.35, 0.012]]), 0.3 + 0.04 * i, 0.02 + i * 0.07); x = add(x, modes(0.35, [[118, 1, 0.07], [246, 0.5, 0.04], [59, 0.8, 0.08]]), 1.6, 0.68); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'valve', label: 'Der Hahn geht auf, Murmeln strömen los', cut: 1200, sec: 1.8, peak: 0.42, rec: [],
    syn: () => { const r = noiseGen(322); let x = add(new Float64Array(N(1.8)), bubble(0.16, 190, 420), 1.2, 0.02); for (let i = 0; i < 46; i++) x = add(x, modes(0.06, [[400 + 160 * r(), 1, 0.011]]), 0.35 * Math.min(1, i / 10) * (1 - i / 50), 0.14 + i * 0.033); return [[x, 0.7], [swish(1.8, 323, (t) => 380 + 260 * Math.min(1, t / 0.5), 0.6, (t) => Math.min(1, t / 0.25) * Math.max(0, 1 - t / 1.8)), 0.3]]; } },
  { pre: 'ed1-', name: 'first', label: 'Die erste Murmel landet im Drachen', cut: 1700, sec: 1.2, peak: 0.36, rec: [],
    syn: () => { let x = add(new Float64Array(N(1.2)), mallet(0.7, G4, 0.22), 0.8, 0); x = add(x, mallet(0.9, C5, 0.3), 1, 0.16); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'part', label: 'Ein Körperteil ist voll (drei weiche Töne)', cut: 1800, sec: 1.5, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(1.5)); [[0, C4], [0.15, E4], [0.3, G4]].forEach(([t, hz], i) => { x = add(x, mallet(1.1, hz, 0.28 + 0.06 * i), 0.8 + 0.1 * i, t); }); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'knock', label: 'PIP klopft ans Glasrohr', cut: 1300, sec: 0.6, peak: 0.44, rec: [],
    syn: () => [[modes(0.6, [[294, 1, 0.1], [612, 0.35, 0.05], [98, 0.9, 0.06]]), 0.8], [swish(0.12, 324, () => 700, 0.8, env.pluck(0.02)), 0.2]] },
  { pre: 'ed1-', name: 'empty', label: 'Das Ei ist leer (letztes Gluckern, Seufzer)', cut: 1100, sec: 1.7, peak: 0.4, rec: [],
    syn: () => { let x = new Float64Array(N(1.7)); [[0, 300, 170], [0.2, 270, 150], [0.44, 240, 120]].forEach(([t, a, b], i) => { x = add(x, bubble(0.2, a, b), 1 - 0.15 * i, t); }); return [[x, 0.6], [glide(1.7, (t) => 330 - 120 * Math.max(0, t - 0.75), (t) => (t < 0.75 ? 0 : Math.sin(Math.PI * Math.min(1, (t - 0.75) / 0.9)) ** 2), [1, 0.2, 0.06]), 0.4]]; } },
  { pre: 'ed1-', name: 'missing', label: 'Eine fehlt (zwei Töne abwärts)', cut: 1500, sec: 1.6, peak: 0.4, rec: [],
    syn: () => { let x = add(new Float64Array(N(1.6)), mallet(0.8, E4, 0.28), 0.9, 0); x = add(x, mallet(1.2, C4 * 0.9439, 0.42), 1, 0.34); return [[x, 0.85], [glide(1.6, () => 98, (t) => Math.min(1, t / 0.2) * Math.exp(-t / 0.6), [1, 0.3]), 0.15]]; } },
  { pre: 'ed1-', name: 'found', label: 'Da liegt das Herz (kleines Leuchten)', cut: 2000, sec: 1.4, peak: 0.34, rec: [],
    syn: () => { let x = new Float64Array(N(1.4)); [[0, G4], [0.09, C5], [0.18, C5 * 1.2599]].forEach(([t, hz]) => { x = add(x, mallet(1.1, hz, 0.34), 0.8, t); }); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'fly', label: 'Das Herz fliegt', cut: 1500, sec: 2.2, peak: 0.36, rec: [],
    syn: () => [[glide(2.2, (t) => 260 + 330 * Math.sin(Math.PI * Math.min(1, t / 2.2)), (t) => Math.sin(Math.PI * Math.min(1, t / 2.2)) ** 1.4, [1, 0.12]), 0.55], [swish(2.2, 325, (t) => 380 + 420 * Math.sin(Math.PI * Math.min(1, t / 2.2)), 0.8, (t) => Math.sin(Math.PI * Math.min(1, t / 2.2)) ** 1.6), 0.45]] },
  { pre: 'ed1-', name: 'click', label: 'Das Herz sitzt', cut: 1700, sec: 1.8, peak: 0.46, rec: [],
    syn: () => { let x = add(new Float64Array(N(1.8)), modes(0.3, [[110, 1, 0.08], [225, 0.5, 0.04]]), 1.2, 0); for (const [t, hz] of [[0.02, C4], [0.04, G4], [0.06, C5]]) x = add(x, mallet(1.6, hz, 0.55), 0.6, t); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'beat', label: 'Herzschlag', cut: 420, sec: 1.1, peak: 0.58, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); for (const [t, k, hz] of [[0, 1, 58], [0.27, 0.72, 66]]) x = add(x, glide(0.5, (u) => hz + 46 * Math.exp(-u / 0.03), (u) => Math.min(1, u / 0.012) * Math.exp(-u / 0.12), [1, 0.45, 0.16]), k, t); return [[x, 1]]; } },
  { pre: 'ed1-', name: 'eyes', label: 'Die Augen gehen auf', cut: 1500, sec: 0.9, peak: 0.36, rec: [],
    syn: () => [[glide(0.9, (t) => 210 + 330 * Math.min(1, t / 0.3), (t) => Math.min(1, t / 0.04) * Math.exp(-t / 0.22), [1, 0.25, 0.08]), 0.6], [mallet(0.9, C5, 0.25), 0.4]] },
  { pre: 'ed1-', name: 'glass', label: 'Das Glas springt weg (weich)', cut: 1900, sec: 1.9, peak: 0.46, rec: [],
    syn: () => { const r = noiseGen(326); let x = new Float64Array(N(1.9)); for (let i = 0; i < 24; i++) x = add(x, modes(0.25, [[760 + 420 * r(), 1, 0.045], [380 + 120 * r(), 0.6, 0.03]]), 0.6 * (1 - i / 28), 0.02 + 1.3 * (i / 24) ** 1.6); return [[x, 0.45], [glide(1.9, (t) => 60 + 120 * Math.exp(-t / 0.05), env.pluck(0.16), [1, 0.4]), 0.35], [swish(1.9, 327, (t) => 900 * Math.exp(-t / 0.7) + 250, 0.6, (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.3)), 0.2]]; } },
  { pre: 'ed1-', name: 'roar', label: 'Der kleine Drache brüllt', cut: 1300, sec: 1.7, peak: 0.52, rec: [],
    syn: () => [[voice(1.7, (t) => 128 + 96 * Math.sin(Math.PI * Math.min(1, t / 1.3)) + 9 * Math.sin(2 * Math.PI * 17 * t) - 20 * t, (t) => { const o = Math.sin(Math.PI * Math.min(1, t / 1.4)); return [[360 + 420 * o, 1, 190], [980 + 300 * o, 0.45, 260]]; }, (t) => Math.min(1, t / 0.08) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 23 * t)) * (t < 1.2 ? 1 : Math.max(0, 1 - (t - 1.2) / 0.5))), 0.85], [swish(1.7, 328, (t) => 420 + 260 * Math.sin(Math.PI * Math.min(1, t / 1.4)), 0.7, (t) => Math.sin(Math.PI * Math.min(1, t / 1.6)) ** 1.2), 0.15]] },
  { pre: 'ed1-', name: 'wobble', label: 'Das neue Ei wackelt', cut: 1100, sec: 1.0, peak: 0.4, rec: [],
    syn: () => { let x = new Float64Array(N(1.0)); for (let i = 0; i < 6; i++) x = add(x, modes(0.12, [[210 + 22 * (i % 2), 1, 0.028], [430, 0.3, 0.018], [105, 0.6, 0.03]]), 0.9 - 0.12 * i, 0.02 + i * 0.12); return [[x, 1]]; } },
  // CATS VS DOGS (scenarios/catsdogs), Vorsilbe cd1-: Staubsauger, Entwicklung, ein Klang je Attacke, Treffer der Kämpfer
  { pre: 'cd1-', name: 'vacuum', label: 'Staubsauger läuft', cut: 1100, sec: 2.6, peak: 0.42, rec: [],
    syn: () => { const f = (t) => 78 + 74 * Math.min(1, t / 0.5) + 3 * Math.sin(2 * Math.PI * 7 * t), e = (t) => Math.min(1, t / 0.25) * (t < 2.1 ? 1 : Math.max(0, (2.6 - t) / 0.5)); return [[glide(2.6, f, e, [1, 0.62, 0.34, 0.2, 0.08]), 0.6], [swish(2.6, 190, (t) => 420 + 260 * Math.min(1, t / 0.5), 0.8, e), 0.4]]; } },
  { pre: 'cd1-', name: 'burp', label: 'Staubsauger rülpst', cut: 1000, sec: 0.9, peak: 0.5, rec: [],
    syn: () => [[voice(0.9, (t) => 96 - 34 * Math.min(1, t / 0.7) + 7 * Math.sin(2 * Math.PI * 24 * t), (t) => [[520 - 220 * Math.min(1, t / 0.6), 1, 170], [980 - 260 * t, 0.35, 200]], (t) => Math.min(1, t / 0.03) * (t < 0.55 ? 1 : Math.exp(-(t - 0.55) / 0.1)) * (0.72 + 0.28 * Math.sin(2 * Math.PI * 31 * t)), 16), 1]] },
  { pre: 'cd1-', name: 'evolve', label: 'Festung lädt sich auf', cut: 1700, sec: 1.0, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1)); [E4, G4, C5, 659.26, 783.99].forEach((f, i) => { x = add(x, mallet(0.5, f, 0.16), 0.6 + 0.08 * i, 0.02 + i * 0.145); }); return [[x, 0.66], [glide(1, (t) => 120 + 300 * t * t, (t) => Math.sin(Math.PI / 2 * Math.min(1, t / 0.85)) ** 2 * (t < 0.85 ? 1 : (1 - t) / 0.15), [1, 0.2, 0.06]), 0.34]]; } },
  { pre: 'cd1-', name: 'grown', label: 'Neue Stufe steht da', cut: 1600, sec: 1.4, peak: 0.5, rec: [],
    syn: () => { let x = new Float64Array(N(1.4)); for (const [f, g] of [[C5, 1], [659.26, 0.8], [783.99, 0.72], [C4, 0.6]]) x = add(x, mallet(1.2, f, 0.38), g, 0.02); return [[x, 0.62], [glide(0.5, (t) => 58 + 110 * Math.exp(-t / 0.05), env.pluck(0.13), [1, 0.2]), 0.38]]; } },
  { pre: 'cd1-', name: 'sling', label: 'Katapult schnellt hoch', cut: 1400, sec: 0.6, peak: 0.46, rec: [],
    syn: () => [[modes(0.4, [[150, 1, 0.06], [305, 0.5, 0.035], [520, 0.2, 0.02]]), 0.5], [swish(0.6, 194, (t) => 380 + 700 * Math.sin(Math.PI * Math.min(1, t / 0.5)), 1.3, (t) => Math.sin(Math.PI * Math.min(1, t / 0.55)) ** 2), 0.5]] },
  { pre: 'cd1-', name: 'cannon', label: 'Kanone (weich und tief)', cut: 900, sec: 0.7, peak: 0.52, rec: [],
    syn: () => [[glide(0.7, (t) => 48 + 120 * Math.exp(-t / 0.035), env.pluck(0.15), [1, 0.3, 0.08]), 0.7], [swish(0.5, 196, (t) => 520 * Math.exp(-t / 0.12) + 130, 0.7, env.pluck(0.09)), 0.3]] },
  { pre: 'cd1-', name: 'tank', label: 'Panzer rollt vor', cut: 800, sec: 1.6, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.6)); for (let i = 0; i < 17; i++) x = add(x, modes(0.12, [[118, 1, 0.03], [236, 0.4, 0.018]]), 0.7 + 0.3 * (i % 2), 0.03 + i * 0.085); return [[x, 0.42], [glide(1.6, (t) => 54 + 22 * Math.sin(Math.PI * Math.min(1, t / 1.5)) + 2 * Math.sin(2 * Math.PI * 13 * t), (t) => Math.sin(Math.PI * Math.min(1, t / 1.6)) ** 0.7, [1, 0.7, 0.4, 0.2]), 0.58]]; } },
  { pre: 'cd1-', name: 'claw', label: 'Roboterarm fährt aus', cut: 1400, sec: 0.75, peak: 0.4, rec: [],
    syn: () => [[glide(0.75, (t) => 170 + 250 * Math.min(1, t / 0.45) + 9 * Math.sin(2 * Math.PI * 38 * t), (t) => Math.min(1, t / 0.04) * (t < 0.5 ? 1 : Math.exp(-(t - 0.5) / 0.05)), [1, 0.4, 0.3, 0.1]), 0.7], [add(new Float64Array(N(0.75)), modes(0.2, [[240, 1, 0.05], [410, 0.4, 0.03]]), 1, 0.5), 0.3]] },
  { pre: 'cd1-', name: 'beam', label: 'Strahl', cut: 1300, sec: 1.9, peak: 0.42, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.08) * (t < 1.4 ? 1 : Math.max(0, (1.9 - t) / 0.5)); return [[glide(1.9, (t) => 146.8 + 5 * Math.sin(2 * Math.PI * 9 * t), e, [1, 0.5, 0.35, 0.18, 0.1]), 0.5], [glide(1.9, (t) => 220.4 + 4 * Math.sin(2 * Math.PI * 7 * t), e, [1, 0.3, 0.15]), 0.3], [swish(1.9, 199, (t) => 560 + 120 * Math.sin(2 * Math.PI * 3 * t), 1, e), 0.2]]; } },
  // Häufige Klänge weich und tief, je drei bis vier Fassungen, damit sich nichts gleich wiederholt; Töne in C-Dur wie die Musik
  ...[0, 1, 2].map((v) => ({ pre: 'cd1-', name: 'pat-' + v, label: 'Treffer im Kampf (Filz)', cut: 1300, sec: 0.2, peak: 0.42, rec: [],
    syn: () => { const p = [1, 0.89, 1.12][v]; return [[modes(0.2, [[190, 1, 0.045], [410, 0.5, 0.032], [660, 0.16, 0.02]], p), 0.78], [swish(0.2, 210 + v, () => 640 * p, 0.8, env.swell(0.012, 0.03, 0.2)), 0.2]]; } })),
  ...[0, 1, 2].map((v) => ({ pre: 'cd1-', name: 'poff-' + v, label: 'Kämpfer fliegt weg (Puff)', cut: 1500, sec: 0.36, peak: 0.42, rec: [],
    syn: () => { const p = [1, 1.13, 0.9][v]; return [[glide(0.36, (t) => (230 + 210 * Math.min(1, t / 0.24)) * p, env.swell(0.03, 0.08, 0.36), [1, 0.2, 0.05]), 0.6], [swish(0.36, 214 + v, (t) => (520 + 420 * Math.min(1, t / 0.2)) * p, 0.7, env.swell(0.04, 0.08, 0.36)), 0.4]]; } })),
  ...[C4, D4, E4, G4].map((f, v) => ({ pre: 'cd1-', name: 'tok-' + v, label: 'Murmel am Nagel (Holzton)', cut: 1700, sec: 0.4, peak: 0.36, rec: [],
    syn: () => [[mallet(0.4, f, 0.1), 0.85], [modes(0.1, [[180, 1, 0.02]]), 0.15]] })),
  ...[0, 1, 2].map((v) => ({ pre: 'cd1-', name: 'plop-' + v, label: 'Kämpfer kommen (Plopp)', cut: 1500, sec: 0.26, peak: 0.4, rec: [],
    syn: () => { const p = [1, 1.12, 1.26][v]; return [[bubble(0.13, 290 * p, 520 * p), 0.8], [modes(0.26, [[262 * p, 1, 0.05]]), 0.2]]; } })),
  ...[E4, G4, C5].map((f, v) => ({ pre: 'cd1-', name: 'gem-' + v, label: 'Stern gesammelt (weicher Ton)', cut: 2000, sec: 0.7, peak: 0.36, rec: [],
    syn: () => { let x = mallet(0.7, f, 0.2); x = add(x, mallet(0.5, f * 1.5, 0.16), 0.35, 0.09); return [[x, 1]]; } })),
  ...[0, 1, 2].map((v) => ({ pre: 'cd1-', name: 'puh-' + v, label: 'Blaster (weich, tief)', cut: 1300, sec: 0.22, peak: 0.36, rec: [],
    syn: () => { const p = [1, 0.88, 1.1][v]; return [[glide(0.22, (t) => (250 + 300 * Math.exp(-t / 0.07)) * p, env.swell(0.014, 0.05, 0.22), [1, 0.15]), 1]]; } })),
  ...[0, 1].map((v) => ({ pre: 'cd1-', name: 'thump-' + v, label: 'Bombe schlägt ein (dumpf)', cut: 1100, sec: 0.55, peak: 0.5, rec: [],
    syn: () => { const p = [1, 0.88][v]; return [[glide(0.55, (t) => (62 + 118 * Math.exp(-t / 0.06)) * p, env.swell(0.01, 0.12, 0.55), [1, 0.4, 0.18, 0.06]), 0.64], [swish(0.5, 224 + v, (t) => 620 * Math.exp(-t / 0.12) + 190, 0.7, env.swell(0.02, 0.09, 0.5)), 0.36]]; } })),
  // 8 ANIMALS, 1 MOUNTAIN (scenarios/summit), Vorsilbe am1-: der schlafende Berg, seine Riesen, Kletterer und die Gipfelglocke
  { pre: 'am1-', name: 'bell', label: 'Gipfelglocke (tief und weich)', cut: 1700, sec: 2.6, peak: 0.5, rec: [],
    syn: () => [[modes(2.6, [[261.6, 1, 0.9], [523.2, 0.5, 0.5], [622, 0.34, 0.42], [784, 0.2, 0.3], [130.8, 0.55, 1.1]]), 0.9], [modes(0.3, [[180, 1, 0.03], [96, 0.7, 0.05]]), 0.1]] },
  { pre: 'am1-', name: 'climb', label: 'Los geht es (vier Stufen aufwärts)', cut: 1800, sec: 1.1, peak: 0.44, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); [[0, C4 * 1.0], [0.1, E4], [0.2, G4], [0.32, C5]].forEach(([t, hz], i) => { x = add(x, mallet(0.7, hz, 0.12 + 0.05 * i), 0.7 + 0.1 * i, t); }); return [[x, 0.85], [modes(1.1, [[82, 1, 0.14]]), 0.15]]; } },
  { pre: 'am1-', name: 'gorilla', label: 'Gorilla trommelt auf der Brust und ruft', cut: 1000, sec: 1.7, peak: 0.52, rec: [],
    syn: () => { let d = new Float64Array(N(1.7)); for (let i = 0; i < 8; i++) d = add(d, modes(0.22, [[86, 1, 0.045], [176, 0.5, 0.028], [262, 0.2, 0.016]]), 0.7 + 0.06 * i, 0.02 + i * 0.095); let v = new Float64Array(N(1.7)); for (const [t, k, hz] of [[0.86, 0.85, 108], [1.16, 1, 124]]) v = add(v, voice(0.46, (u) => hz * (1 + 0.36 * Math.sin(Math.PI * Math.min(1, u / 0.26)) - 0.2 * u), (u) => [[330 + 210 * Math.sin(Math.PI * Math.min(1, u / 0.28)), 1, 150], [820, 0.25, 180]], (u) => Math.min(1, u / 0.03) * Math.exp(-Math.max(0, u - 0.16) / 0.07), 14), k, t); return [[d, 0.55], [v, 0.45]]; } },
  { pre: 'am1-', name: 'coco', label: 'Kokosnuss rollt los (hohles Klocken)', cut: 1300, sec: 0.6, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.6)); [[0, 1], [0.13, 0.55], [0.23, 0.34], [0.31, 0.2]].forEach(([t, k], i) => { x = add(x, modes(0.2, [[268 + 14 * i, 1, 0.034], [610 + 20 * i, 0.32, 0.018], [134, 0.5, 0.04]]), k, t); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'vine', label: 'Lianenschwung', cut: 1300, sec: 0.8, peak: 0.36, rec: [],
    syn: () => [[swish(0.8, 240, (t) => 300 + 620 * Math.sin(Math.PI * Math.min(1, t / 0.62)), 0.9, (t) => Math.sin(Math.PI * Math.min(1, t / 0.7)) ** 1.4), 0.55], [glide(0.8, (t) => 250 + 240 * Math.sin(Math.PI * Math.min(1, t / 0.7)), (t) => Math.sin(Math.PI * Math.min(1, t / 0.72)) ** 1.2, [1, 0.14]), 0.45]] },
  { pre: 'am1-', name: 'splash', label: 'Platsch ins Wasser', cut: 1300, sec: 0.7, peak: 0.42, rec: [],
    syn: () => { let x = add(new Float64Array(N(0.7)), swish(0.6, 241, (t) => 760 - 640 * Math.min(1, t / 0.4), 0.7, (t) => Math.min(1, t / 0.012) * Math.exp(-t / 0.12)), 0.8, 0); [[0.1, 330, 560], [0.19, 280, 470], [0.3, 380, 640]].forEach(([t, a, b], i) => { x = add(x, bubble(0.13, a, b), 0.34 - 0.07 * i, t); }); return [[x, 0.8], [modes(0.4, [[92, 1, 0.07]]), 0.2]]; } },
  { pre: 'am1-', name: 'ribbit', label: 'HOPS quakt begeistert', cut: 1400, sec: 0.75, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.75)); for (const [t, k, hz, d] of [[0, 0.8, 168, 0.13], [0.19, 1, 214, 0.24]]) x = add(x, voice(0.36, (u) => hz * (1 + 0.5 * Math.min(1, u / d)), (u) => [[520 + 420 * Math.min(1, u / d), 1, 190], [1200, 0.25, 220]], (u) => (0.62 + 0.38 * Math.sin(2 * Math.PI * 34 * u)) * Math.min(1, u / 0.015) * Math.exp(-Math.max(0, u - d * 0.7) / 0.05), 12), k, t); return [[x, 1]]; } },
  { pre: 'am1-', name: 'toad', label: 'Riesenkröte quakt', cut: 800, sec: 1.7, peak: 0.54, rec: [],
    syn: () => [[voice(1.7, (t) => 74 + 18 * Math.sin(Math.PI * Math.min(1, t / 1.1)), (t) => [[240 + 260 * Math.sin(Math.PI * Math.min(1, t / 1.2)), 1, 140], [640, 0.3, 160]], (t) => (0.5 + 0.5 * Math.sin(2 * Math.PI * (17 + 9 * t) * t)) * Math.min(1, t / 0.06) * (t < 1.05 ? 1 : Math.exp(-(t - 1.05) / 0.12)), 16), 0.85], [glide(1.7, (t) => 50 + 24 * Math.exp(-t / 0.08), env.pluck(0.4), [1, 0.3]), 0.15]] },
  { pre: 'am1-', name: 'tongue', label: 'Zunge schnellt vor und schnappt', cut: 1300, sec: 0.7, peak: 0.44, rec: [],
    syn: () => [[glide(0.7, (t) => (t < 0.24 ? 190 + 430 * (t / 0.24) : 620 - 760 * Math.min(0.55, t - 0.24)), (t) => Math.min(1, t / 0.02) * (t < 0.24 ? 0.8 : Math.exp(-(t - 0.24) / 0.12)), [1, 0.25, 0.08]), 0.6], [add(new Float64Array(N(0.7)), modes(0.3, [[150, 1, 0.045], [330, 0.4, 0.025]]), 1, 0.24), 0.4]] },
  { pre: 'am1-', name: 'burp', label: 'Riesiger Rülpser', cut: 900, sec: 1.9, peak: 0.55, rec: [],
    syn: () => { const r = noiseGen(242), w = Array.from({ length: 40 }, () => r()); const wob = (t) => { const i = Math.min(38, Math.floor(t * 20)), k = t * 20 - i; return w[i] + (w[i + 1] - w[i]) * k; }; return [[voice(1.9, (t) => 84 + 26 * Math.sin(Math.PI * Math.min(1, t / 1.3)) + 7 * wob(t), (t) => [[330 + 260 * Math.sin(Math.PI * Math.min(1, t / 1.35)), 1, 170], [760, 0.4, 180]], (t) => (0.55 + 0.45 * Math.sin(2 * Math.PI * (24 + 5 * wob(t)) * t)) * Math.min(1, t / 0.04) * (t < 1.15 ? 1 : Math.exp(-(t - 1.15) / 0.16)), 16), 0.9], [swish(1.9, 243, (t) => 300 + 240 * Math.sin(Math.PI * Math.min(1, t / 1.4)), 0.8, (t) => Math.min(1, t / 0.1) * (t < 1.2 ? 1 : Math.exp(-(t - 1.2) / 0.2))), 0.1]]; } },
  { pre: 'am1-', name: 'buzz', label: 'Wütender Bienenschwarm (weich)', cut: 950, sec: 2.3, peak: 0.36, rec: [],
    syn: () => { const e = (t) => Math.min(1, t / 0.4) * (t < 1.5 ? 1 : Math.max(0, (2.3 - t) / 0.8)); let x = new Float64Array(N(2.3)); [[172, 5.1, 0], [185, 6.3, 1.7], [198, 4.4, 3.1], [231, 7.2, 4.4]].forEach(([hz, m, ph]) => { x = add(x, glide(2.3, (t) => hz * (1 + 0.05 * Math.sin(2 * Math.PI * m * t + ph)), (t) => e(t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * (m * 0.7) * t + ph)), [1, 0.5, 0.3, 0.14]), 0.5, 0); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'yum', label: 'BAO findet Honig (Mmh!)', cut: 1200, sec: 0.95, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.95)); for (const [t, k, hz, d] of [[0, 0.85, 236, 0.2], [0.3, 1, 262, 0.42]]) x = add(x, voice(0.62, (u) => hz * (1 + 0.32 * Math.sin(Math.PI * Math.min(1, u / d))), () => [[360, 1, 150], [900, 0.16, 180]], (u) => Math.min(1, u / 0.04) * (u < d ? 1 : Math.exp(-(u - d) / 0.05)), 8), k, t); return [[x, 1]]; } },
  { pre: 'am1-', name: 'stomach', label: 'Magenknurren des Berges', cut: 520, sec: 2.6, peak: 0.55, rec: [],
    syn: () => { let x = new Float64Array(N(2.6)); [[0.1, 62, 96, 0.5], [0.5, 90, 58, 0.42], [0.86, 70, 128, 0.36], [1.2, 118, 66, 0.4], [1.56, 80, 150, 0.3], [1.86, 128, 70, 0.4]].forEach(([t, a, b, d], i) => { x = add(x, glide(d + 0.12, (u) => a + (b - a) * Math.min(1, u / d) + 9 * Math.sin(2 * Math.PI * 14 * u), (u) => Math.sin(Math.PI * Math.min(1, u / (d + 0.1))) * (0.65 + 0.35 * Math.sin(2 * Math.PI * 17 * u)), [1, 0.6, 0.32, 0.16]), 0.75 + 0.06 * i, t); }); return [[x, 0.85], [swish(2.6, 244, (t) => 110 + 40 * Math.sin(2 * Math.PI * 1.7 * t), 0.8, (t) => Math.sin(Math.PI * t / 2.6)), 0.15]]; } },
  { pre: 'am1-', name: 'psst', label: 'Stinktier: Pffft', cut: 1500, sec: 1.4, peak: 0.42, rec: [],
    syn: () => [[swish(1.4, 245, (t) => 1150 - 520 * Math.min(1, t / 1.0), 0.8, (t) => Math.min(1, t / 0.02) * (t < 0.1 ? 1 : 0.62 * Math.exp(-(t - 0.1) / 0.42))), 0.62], [glide(1.4, (t) => 210 - 70 * t + 22 * Math.sin(2 * Math.PI * 27 * t), (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.32), [1, 0.5, 0.25]), 0.38]] },
  { pre: 'am1-', name: 'cough', label: 'Alle husten', cut: 1200, sec: 1.1, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); [[0, 210, 0.9], [0.2, 176, 0.8], [0.44, 250, 1], [0.62, 160, 0.75], [0.8, 226, 0.7]].forEach(([t, hz, k], i) => { x = add(x, voice(0.2, (u) => hz * (1.2 - 1.4 * u), () => [[620, 1, 190], [1050, 0.3, 200]], (u) => Math.min(1, u / 0.01) * Math.exp(-u / 0.045), 8), k, t); x = add(x, swish(0.16, 246 + i, () => 620, 0.7, env.pluck(0.035)), 0.3 * k, t); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'eagle', label: 'Riesenadler ruft (gedämpft)', cut: 1700, sec: 1.4, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.4)); for (const [t, k, d] of [[0, 1, 0.55], [0.55, 0.72, 0.6]]) x = add(x, voice(0.8, (u) => 610 - 250 * Math.min(1, u / d) + 15 * Math.sin(2 * Math.PI * 21 * u), () => [[900, 1, 420]], (u) => Math.min(1, u / 0.03) * (u < d * 0.7 ? 1 : Math.exp(-(u - d * 0.7) / 0.09)), 4), k, t); return [[x, 1]]; } },
  { pre: 'am1-', name: 'hoof', label: 'GUS hüpft von Stein zu Stein', cut: 1500, sec: 0.35, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.35)); [[0, 1, 330], [0.075, 0.75, 392]].forEach(([t, k, hz]) => { x = add(x, modes(0.18, [[hz, 1, 0.026], [hz * 2.3, 0.28, 0.013], [hz / 2, 0.5, 0.03]]), k, t); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'gust', label: 'Gewitterwolke pustet', cut: 900, sec: 2.2, peak: 0.46, rec: [],
    syn: () => [[swish(2.2, 252, (t) => 240 + 520 * Math.sin(Math.PI * Math.min(1, t / 1.7)) + 40 * Math.sin(2 * Math.PI * 5 * t), 0.9, (t) => Math.min(1, t / 0.25) * (t < 1.4 ? 1 : Math.max(0, (2.2 - t) / 0.8))), 0.86], [glide(2.2, (t) => 130 + 90 * Math.sin(Math.PI * Math.min(1, t / 1.8)), (t) => Math.sin(Math.PI * Math.min(1, t / 2.0)), [1, 0.2]), 0.14]] },
  { pre: 'am1-', name: 'whee', label: 'Huiii! (ein Tier fliegt durch die Luft)', cut: 1500, sec: 1.1, peak: 0.4, rec: [],
    syn: () => [[voice(1.1, (t) => 300 + 260 * Math.sin(Math.PI * Math.min(1, t / 0.95)) + 9 * Math.sin(2 * Math.PI * 8 * t), () => [[620, 1, 260], [1250, 0.2, 240]], (t) => Math.min(1, t / 0.06) * (t < 0.75 ? 1 : Math.max(0, (1.1 - t) / 0.35)), 6), 1]] },
  { pre: 'am1-', name: 'snore', label: 'Der Berg schnarcht (ein und aus)', cut: 620, sec: 2.6, peak: 0.52, rec: [],
    syn: () => { const inn = (t) => (t < 1.15 ? Math.sin(Math.PI * t / 1.15) ** 0.8 : 0), out = (t) => (t < 1.3 ? 0 : Math.sin(Math.PI * Math.min(1, (t - 1.3) / 1.25)) ** 0.9); return [[voice(2.6, (t) => (t < 1.2 ? 58 + 16 * t : 50), () => [[230, 1, 130], [520, 0.35, 150]], (t) => inn(t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * (21 + 3 * t) * t)), 14), 0.6], [swish(2.6, 253, (t) => (t < 1.2 ? 260 + 260 * t : 480 - 230 * (t - 1.3)), 1.0, (t) => 0.35 * inn(t) + out(t)), 0.28], [glide(2.6, (t) => 330 - 90 * Math.max(0, t - 1.3), (t) => 0.8 * out(t), [1, 0.1]), 0.12]]; } },
  { pre: 'am1-', name: 'yeti', label: 'Yeti brummt und lacht', cut: 950, sec: 1.8, peak: 0.52, rec: [],
    syn: () => { let x = new Float64Array(N(1.8)); [[0, 1, 0.5], [0.52, 0.8, 0.22], [0.78, 0.85, 0.22], [1.04, 0.9, 0.22], [1.3, 0.8, 0.3]].forEach(([t, k, d], i) => { x = add(x, voice(0.5, (u) => (i ? 104 : 82) * (1 + 0.3 * Math.sin(Math.PI * Math.min(1, u / d)) - 0.25 * u), (u) => [[320 + 240 * Math.sin(Math.PI * Math.min(1, u / d)), 1, 150], [820, 0.3, 180]], (u) => Math.min(1, u / 0.025) * (u < d * 0.7 ? 1 : Math.exp(-(u - d * 0.7) / 0.05)), 14), k, t); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'slide', label: 'Lawine donnert herab', cut: 620, sec: 2.6, peak: 0.58, rec: [],
    syn: () => { const r = noiseGen(254); let x = new Float64Array(N(2.6)); for (let i = 0; i < 30; i++) x = add(x, modes(0.3, [[62 + 24 * r(), 1, 0.07], [130 + 40 * r(), 0.45, 0.04]]), 0.35 + 0.4 * Math.sin(Math.PI * i / 30), 0.05 + i * 0.078 + 0.03 * Math.abs(r())); return [[x, 0.42], [swish(2.6, 255, (t) => 130 + 260 * Math.sin(Math.PI * Math.min(1, t / 2.2)), 0.55, (t) => Math.min(1, t / 0.5) * (t < 1.9 ? 1 : Math.max(0, (2.6 - t) / 0.7))), 0.58]]; } },
  { pre: 'am1-', name: 'eyes', label: 'Der Berg macht die Augen auf (zwei Plopps)', cut: 1200, sec: 0.8, peak: 0.44, rec: [],
    syn: () => { let x = new Float64Array(N(0.8)); [[0, 150, 330], [0.24, 170, 390]].forEach(([t, a, b]) => { x = add(x, glide(0.3, (u) => a + (b - a) * Math.min(1, u / 0.09), (u) => Math.min(1, u / 0.012) * Math.exp(-u / 0.08), [1, 0.3, 0.1]), 1, t); }); return [[x, 1]]; } },
  { pre: 'am1-', name: 'inhale', label: 'Der Berg holt Luft (Ah … Aaah …)', cut: 900, sec: 2.6, peak: 0.5, rec: [],
    syn: () => { const e = (t) => (t < 0.9 ? Math.sin(Math.PI * t / 0.9) ** 0.8 * 0.7 : t < 1.1 ? 0 : Math.min(1, (t - 1.1) / 1.1) ** 1.3 * (t < 2.4 ? 1 : Math.max(0, (2.6 - t) / 0.2))); return [[voice(2.6, (t) => (t < 1 ? 92 + 34 * t : 96 + 58 * (t - 1.1)), (t) => [[400 + 170 * Math.min(1, t / 2.4), 1, 160], [860, 0.35, 180]], e, 14), 0.55], [swish(2.6, 256, (t) => 260 + 330 * Math.min(1, t / 2.5), 0.9, e), 0.45]]; } },
  { pre: 'am1-', name: 'sneeze', label: 'Der Berg niest', cut: 1200, sec: 2.5, peak: 0.62, rec: [],
    syn: () => [[voice(2.5, (t) => 150 - 60 * Math.min(1, t / 0.3), (t) => [[620 - 260 * Math.min(1, t / 0.35), 1, 210], [1050, 0.4, 230]], (t) => Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.12) / 0.16), 16), 0.36], [swish(2.5, 257, (t) => 240 + 720 * Math.exp(-t / 0.22), 0.55, (t) => Math.min(1, t / 0.012) * Math.exp(-t / 0.42)), 0.36], [glide(2.5, (t) => 38 + 96 * Math.exp(-t / 0.07), env.pluck(0.42), [1, 0.4, 0.12]), 0.28]] },
  { pre: 'am1-', name: 'sorry', label: 'Der Berg entschuldigt sich', cut: 800, sec: 1.3, peak: 0.46, rec: [],
    syn: () => { let x = new Float64Array(N(1.3)); for (const [t, k, hz, d, f0, f1] of [[0, 0.8, 104, 0.24, 420, 380], [0.42, 1, 98, 0.24, 460, 420], [0.72, 0.8, 84, 0.34, 420, 250]]) x = add(x, voice(0.55, (u) => hz * (1 + 0.1 * Math.sin(Math.PI * Math.min(1, u / d)) - 0.22 * u), (u) => [[f0 + (f1 - f0) * Math.min(1, u / d), 1, 150], [900, 0.2, 180]], (u) => Math.min(1, u / 0.05) * (u < d ? 1 : Math.exp(-(u - d) / 0.06)), 14), k, t); return [[x, 1]]; } },
  { pre: 'am1-', name: 'hic', label: 'Der Berg hat Schluckauf', cut: 1000, sec: 0.8, peak: 0.54, rec: [],
    syn: () => [[voice(0.8, (t) => 118 + 190 * Math.min(1, t / 0.09), () => [[460, 1, 190], [860, 0.35, 190]], (t) => Math.min(1, t / 0.012) * (t < 0.1 ? 1 : Math.exp(-(t - 0.1) / 0.035)), 12), 0.6], [glide(0.8, (t) => 44 + 80 * Math.exp(-Math.max(0, t - 0.1) / 0.05), (t) => (t < 0.1 ? 0 : Math.min(1, (t - 0.1) / 0.008) * Math.exp(-(t - 0.1) / 0.15)), [1, 0.35]), 0.4]] },
  // Nachtrag: leise Schritte im Takt der Beine und einzelne Naturlaute, damit das Klettern nicht stumm ist
  { pre: 'am1-', name: 'step-leaf', label: 'Schritt auf Waldboden', cut: 1100, sec: 0.24, peak: 0.36, rec: [],
    syn: () => [[modes(0.24, [[112, 1, 0.03], [196, 0.4, 0.018]]), 0.62], [swish(0.24, 261, (t) => 620 - 900 * Math.min(0.2, t), 1.1, (t) => Math.min(1, t / 0.014) * Math.exp(-t / 0.04)), 0.38]] },
  { pre: 'am1-', name: 'step-stone', label: 'Schritt auf Fels', cut: 1000, sec: 0.2, peak: 0.36, rec: [],
    syn: () => [[modes(0.2, [[172, 1, 0.024], [318, 0.42, 0.014], [92, 0.6, 0.03]]), 0.86], [swish(0.2, 262, () => 480, 1.0, (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.024)), 0.14]] },
  { pre: 'am1-', name: 'step-snow', label: 'Schritt im Schnee', cut: 1300, sec: 0.32, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(0.32)); [[0, 1, 263], [0.055, 0.7, 264], [0.105, 0.4, 265]].forEach(([t, k, seed]) => { x = add(x, swish(0.16, seed, (u) => 760 - 1400 * Math.min(0.15, u), 1.2, (u) => Math.min(1, u / 0.016) * Math.exp(-u / 0.032)), k, t); }); return [[x, 0.72], [modes(0.32, [[88, 1, 0.04]]), 0.28]]; } },
  { pre: 'am1-', name: 'bird', label: 'Vogel ruft im Wald (weich)', cut: 1700, sec: 1.0, peak: 0.34, rec: [],
    syn: () => { let x = new Float64Array(N(1.0)); for (const [t, k, a, b, d] of [[0, 0.8, 880, 1080, 0.12], [0.2, 1, 1080, 820, 0.16], [0.46, 0.6, 940, 1120, 0.12]]) x = add(x, glide(0.36, (u) => a + (b - a) * Math.min(1, u / d), (u) => Math.min(1, u / 0.03) * Math.exp(-Math.max(0, u - d * 0.6) / 0.05), [1, 0.08]), k, t); return [[x, 1]]; } },
  { pre: 'am1-', name: 'hoot', label: 'Eule im Herbstwald', cut: 900, sec: 1.1, peak: 0.36, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); for (const [t, k, d] of [[0, 0.6, 0.12], [0.3, 1, 0.34]]) x = add(x, glide(0.7, (u) => 356 - 40 * Math.min(1, u / d), (u) => Math.min(1, u / 0.05) * Math.exp(-Math.max(0, u - d * 0.7) / 0.08), [1, 0.16]), k, t); return [[x, 1]]; } },
  // 24 MARBLES BUILD ONE TREEHOUSE (scenarios/treehouse), Vorsilbe th1-: Zombie-Enten, Bauen, Schleuder, Popcorn, Holz. Alles gedämpft.
  ...[0, 1, 2].map((v) => ({ pre: 'th1-', name: 'quack-' + v, label: 'Ente quakt (müde, weich)', cut: 1250, sec: 0.42, peak: 0.4, rec: [],
    syn: () => { const p = [1, 0.88, 1.12][v]; return [[voice(0.42, (t) => (212 - 70 * Math.min(1, t / 0.3) + 5 * Math.sin(2 * Math.PI * 26 * t)) * p, (t) => [[(640 - 200 * Math.min(1, t / 0.28)) * p, 1, 190], [1150 * p, 0.4, 210]], (t) => Math.min(1, t / 0.022) * (t < 0.2 ? 1 : Math.exp(-(t - 0.2) / 0.055)), 12), 1]]; } })),
  { pre: 'th1-', name: 'moan', label: 'Zombie-Enten kommen (langes, müdes Quaken)', cut: 1000, sec: 1.7, peak: 0.44, rec: [],
    syn: () => { let x = new Float64Array(N(1.7)); for (const [t, k, hz, d] of [[0, 1, 148, 0.8], [0.34, 0.62, 112, 0.9], [0.62, 0.5, 172, 0.7]]) x = add(x, voice(1.0, (u) => hz * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, u / d)) - 0.2 * u) + 4 * Math.sin(2 * Math.PI * 11 * u), (u) => [[430 + 240 * Math.sin(Math.PI * Math.min(1, u / d)), 1, 170], [980, 0.3, 200]], (u) => Math.min(1, u / 0.12) * (u < d * 0.7 ? 1 : Math.exp(-(u - d * 0.7) / 0.1)), 14), k, t); return [[x, 1]]; } },
  { pre: 'th1-', name: 'bigquack', label: 'Riesenente ruft (sehr tief)', cut: 850, sec: 1.5, peak: 0.55, rec: [],
    syn: () => [[voice(1.5, (t) => 92 - 34 * Math.min(1, t / 0.9) + 3 * Math.sin(2 * Math.PI * 17 * t), (t) => [[400 - 130 * Math.min(1, t / 0.8), 1, 160], [820 - 160 * t, 0.42, 190]], (t) => Math.min(1, t / 0.05) * (t < 0.8 ? 1 : Math.exp(-(t - 0.8) / 0.16)), 18), 0.84], [glide(1.5, (t) => 46 + 30 * Math.exp(-t / 0.1), env.pluck(0.4), [1, 0.35]), 0.16]] },
  { pre: 'th1-', name: 'happy', label: 'Gelbe Enten quaken fröhlich', cut: 1500, sec: 1.1, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(1.1)); [[0, 262, 1], [0.17, 330, 0.8], [0.34, 294, 0.75], [0.5, 392, 0.9]].forEach(([t, hz, k]) => { x = add(x, voice(0.3, (u) => hz * (1 + 0.22 * Math.sin(Math.PI * Math.min(1, u / 0.16))), () => [[760, 1, 230], [1280, 0.3, 230]], (u) => Math.min(1, u / 0.018) * (u < 0.11 ? 1 : Math.exp(-(u - 0.11) / 0.04)), 8), k, t); }); return [[x, 1]]; } },
  ...[0, 1, 2].map((v) => ({ pre: 'th1-', name: 'chomp-' + v, label: 'Enten knabbern am Holz', cut: 1000, sec: 0.3, peak: 0.38, rec: [],
    syn: () => { const p = [1, 0.86, 1.13][v]; let x = new Float64Array(N(0.3)); [[0, 1], [0.07, 0.62], [0.125, 0.4]].forEach(([t, k], i) => { x = add(x, modes(0.14, [[210 * p, 1, 0.022], [455 * p, 0.45, 0.013]]), k, t); x = add(x, swish(0.1, 401 + 4 * v + i, () => 640 * p, 1, env.swell(0.006, 0.016, 0.1)), 0.42 * k, t); }); return [[x, 1]]; } })),
  ...[0, 1].map((v) => ({ pre: 'th1-', name: 'munch-' + v, label: 'Ente frisst Toast (Mampfen)', cut: 1150, sec: 0.62, peak: 0.36, rec: [],
    syn: () => { const p = [1, 1.14][v]; let x = new Float64Array(N(0.62)); [0, 0.15, 0.3].forEach((t, i) => { x = add(x, swish(0.14, 420 + 4 * v + i, (u) => (560 - 900 * u) * p, 0.9, (u) => Math.sin(Math.PI * Math.min(1, u / 0.12)) ** 1.5), 0.8 - 0.1 * i, t); x = add(x, glide(0.14, (u) => (190 + 90 * Math.sin(Math.PI * Math.min(1, u / 0.12))) * p, (u) => Math.sin(Math.PI * Math.min(1, u / 0.13)) ** 1.5, [1, 0.3]), 0.7, t); }); return [[x, 1]]; } })),
  ...[C4, D4, E4].map((hz, v) => ({ pre: 'th1-', name: 'hammer-' + v, label: 'Bauteil sitzt (zwei Hammerschläge auf Holz)', cut: 1500, sec: 0.5, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(0.5)); [[0, 0.7], [0.15, 1]].forEach(([t, k]) => { x = add(x, mallet(0.3, hz, 0.07), k, t); x = add(x, modes(0.16, [[128, 1, 0.034], [276, 0.5, 0.018]]), 0.8 * k, t); }); return [[x, 1]]; } })),
  ...[0, 1].map((v) => ({ pre: 'th1-', name: 'fling-' + v, label: 'Schleuder schnellt (Gummi)', cut: 1400, sec: 0.36, peak: 0.4, rec: [],
    syn: () => { const p = [1, 1.12][v]; return [[glide(0.36, (t) => (165 + 150 * Math.exp(-t / 0.05) + 16 * Math.sin(2 * Math.PI * 34 * t) * Math.exp(-t / 0.09)) * p, env.pluck(0.075), [1, 0.35, 0.12]), 0.66], [swish(0.3, 432 + v, (t) => (420 + 900 * t) * p, 1.1, (t) => Math.sin(Math.PI * Math.min(1, t / 0.24)) ** 1.6), 0.34]]; } })),
  ...[0, 1].map((v) => ({ pre: 'th1-', name: 'corn-' + v, label: 'Popcorn-Kanone (weiche Plopps)', cut: 1500, sec: 0.46, peak: 0.42, rec: [],
    syn: () => { const p = [1, 0.9][v]; let x = add(new Float64Array(N(0.46)), glide(0.3, (t) => 62 + 120 * Math.exp(-t / 0.035), env.pluck(0.07), [1, 0.3]), 0.9, 0); [[0.02, 330], [0.075, 410], [0.12, 300], [0.18, 460], [0.25, 360]].forEach(([t, hz], i) => { x = add(x, bubble(0.09, hz * p, hz * 1.7 * p), 0.6 - 0.07 * i, t); }); return [[x, 1]]; } })),
  ...[0, 1, 2].map((v) => ({ pre: 'th1-', name: 'flop-' + v, label: 'Ente fliegt weg (Huii, klein)', cut: 1500, sec: 0.5, peak: 0.38, rec: [],
    syn: () => { const p = [1, 1.13, 0.89][v]; return [[glide(0.5, (t) => (280 + 330 * Math.sin(Math.PI / 2 * Math.min(1, t / 0.3)) + 14 * Math.sin(2 * Math.PI * 15 * t)) * p, env.swell(0.035, 0.12, 0.5), [1, 0.22, 0.06]), 0.72], [swish(0.5, 440 + v, (t) => (420 + 520 * Math.min(1, t / 0.3)) * p, 0.8, env.swell(0.05, 0.11, 0.5)), 0.28]]; } })),
  { pre: 'th1-', name: 'flap', label: 'Regenschirm springt auf', cut: 1050, sec: 0.5, peak: 0.38, rec: [],
    syn: () => [[swish(0.5, 445, (t) => 260 + 620 * Math.min(1, t / 0.09), 0.8, env.swell(0.05, 0.08, 0.5)), 0.66], [modes(0.3, [[134, 1, 0.05], [248, 0.4, 0.03]]), 0.34]] },
  ...[0, 1].map((v) => ({ pre: 'th1-', name: 'crack-' + v, label: 'Brett bricht (weich)', cut: 1150, sec: 0.6, peak: 0.46, rec: [],
    syn: () => { const p = [1, 0.86][v], r = noiseGen(447 + v); let x = new Float64Array(N(0.6)); [[0, 1], [0.03, 0.7], [0.075, 0.85], [0.16, 0.45], [0.27, 0.3]].forEach(([t, k]) => { x = add(x, modes(0.22, [[(168 + 26 * r()) * p, 1, 0.045], [(392 + 50 * r()) * p, 0.5, 0.022], [84 * p, 0.7, 0.06]]), k, t); x = add(x, swish(0.12, 450 + v * 7 + Math.round(t * 100), () => 760 * p, 0.8, env.swell(0.004, 0.022, 0.12)), 0.45 * k, t); }); return [[x, 1]]; } })),
  { pre: 'th1-', name: 'crash', label: 'Das ganze Haus stürzt ein (Holz poltert)', cut: 950, sec: 2.6, peak: 0.6, rec: [],
    syn: () => { const r = noiseGen(470); let x = new Float64Array(N(2.6)); for (let i = 0; i < 34; i++) { const t = 1.9 * (i / 34) ** 1.35 + 0.03 * Math.abs(r()), k = (1 - i / 42) * (0.6 + 0.4 * Math.abs(r())); x = add(x, modes(0.3, [[150 + 60 * r(), 1, 0.05], [330 + 90 * r(), 0.42, 0.026], [78 + 14 * r(), 0.8, 0.07]]), k, t); } return [[x, 0.56], [swish(2.6, 471, (t) => 420 * Math.exp(-t / 0.9) + 150, 0.6, (t) => Math.min(1, t / 0.04) * Math.exp(-t / 0.62)), 0.26], [glide(2.6, (t) => 42 + 80 * Math.exp(-t / 0.07), env.pluck(0.34), [1, 0.4]), 0.18]]; } },
  ...[0, 1].map((v) => ({ pre: 'th1-', name: 'splash-' + v, label: 'Ente im Teich (kleiner Platsch)', cut: 1050, sec: 0.55, peak: 0.36, rec: [],
    syn: () => { const p = [1, 0.88][v]; let x = add(new Float64Array(N(0.55)), swish(0.42, 474 + v, (t) => (560 - 700 * Math.min(0.4, t)) * p, 0.8, env.swell(0.02, 0.08, 0.42)), 0.8, 0); [[0.09, 260, 430], [0.2, 310, 520]].forEach(([t, a, b]) => { x = add(x, bubble(0.13, a * p, b * p), 0.42, t); }); return [[x, 1]]; } })),
  { pre: 'th1-', name: 'dawn', label: 'Die Sonne geht auf (warmer Akkord, langsam)', cut: 1700, sec: 2.6, peak: 0.42, rec: [],
    syn: () => { let x = new Float64Array(N(2.6)); [196, 246.94, 293.66, 392, 493.88, 587.33].forEach((hz, i) => { x = add(x, mallet(1.7, hz, 0.6), 0.7 + 0.05 * i, i * 0.18); }); return [[x, 0.72], [glide(2.6, () => 98, (t) => Math.sin(Math.PI * Math.min(1, t / 2.5)) ** 1.2, [1, 0.5, 0.3, 0.16]), 0.28]]; } },
];

const version = ff(['-version']).toString().split(/\r?\n/)[0];
const manifest = { kit: KIT, profile: KIT, sampleRate: SR, license: 'CC0-1.0',
  sources: ['https://kenney.nl/assets/impact-sounds', 'https://kenney.nl/assets/sci-fi-sounds'],
  note: 'Kenney recordings (CC0) as body: silence trimmed, soft fade-in removes the hard attack, 4th-order low-pass, soft fade-out; mixed with damped original synthesis layers (resonances, glides, band-passed noise from a fixed xorshift stream). Amplitude coefficients after equal RMS. No reverb.',
  tool: version, samples: [] };
const prior = check ? JSON.parse(readFileSync(new URL('MARBLE_KIT_AUDIO.json', DIR), 'utf8')) : null;
let index = 0;
for (const sp of SPECS) {
  const name = (sp.pre || PREFIX) + sp.name, out = new URL(name + '.ogg', DIR);
  let mix = new Float64Array(N(sp.sec));
  const used = [];
  for (const r of sp.rec) {
    const { data, hash } = recording(r.src, { rate: r.rate, sec: sp.sec, cut: r.cut, attack: r.attack ?? 0.01, release: r.release ?? 0.08 });
    mix = add(mix, data, r.k); used.push({ source: 'marble-kit-source/' + r.src + '.ogg', sourceSha256: hash, coefficient: r.k, rate: r.rate, lowpassHz: r.cut });
  }
  for (const [x, k] of sp.syn()) mix = add(mix, unit(x), k);
  mix = mix.slice(0, N(sp.sec));
  envelope(tame(mix, sp.cut), 0.003, Math.min(0.25, sp.sec * 0.3));
  scale(mix, sp.peak / Math.max(peak(mix), 1e-12));
  const bytes = pcm(mix), pcmHash = digest(bytes);
  if (!check) ff(['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '7',
    '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', String(1000 + index), '-map_metadata', '-1', fileURLToPath(out)], bytes);
  const dec = decode(fileURLToPath(out)), dp = peak(dec), seconds = dec.length / SR;
  if (!Number.isFinite(dp) || dp > 0.65 || seconds > 2.7 || seconds < 0.1) throw new Error(`${name}: unsichere Datei (${dp}, ${seconds} s)`);
  const entry = { name, label: sp.label, layers: used, synthLayers: sp.syn().length, lowpassHz: sp.cut, preEncodePcmSha256: pcmHash,
    oggSha256: digest(readFileSync(out)), seconds: +seconds.toFixed(4), decodedPeak: +dp.toFixed(6), decodedRms: +rms(dec).toFixed(6) };
  if (check) {
    const known = prior.samples.find((e) => e.name === name);
    for (const f of ['preEncodePcmSha256', 'oggSha256']) if (known?.[f] !== entry[f]) throw new Error(`${name}: ${f} weicht ab`);
  }
  manifest.samples.push(entry); index++;
  console.log(`${name.padEnd(18)} ${seconds.toFixed(2)} s  Spitze ${(20 * Math.log10(dp)).toFixed(1)} dBFS  ${sp.label}`);
}
if (!check) writeFileSync(new URL('MARBLE_KIT_AUDIO.json', DIR), JSON.stringify(manifest, null, 2) + '\n');
console.log(`${check ? 'Geprüft' : 'Gebaut'}: ${index} Klänge (${KIT}).`);
