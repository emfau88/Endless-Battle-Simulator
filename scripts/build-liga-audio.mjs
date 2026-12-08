#!/usr/bin/env node
// Murmel-Liga · Grundgeräusch je Welt (Fahrplan Shorts P1.3). Erzeugt die Schleifen in assets/audio/ aus Code:
// kein fremdes Material, fester Zufall, also jedes Mal dieselbe PCM-Vorstufe.
//   node scripts/build-liga-audio.mjs            alle Schleifen bauen
//   node scripts/build-liga-audio.mjs --only reef
// Aufbau jeder Datei wie die Windschleife von Scrap Wars: 1 s Vorlauf, dann 24 s nahtlose Schleife (2 s Überblendung).
// Der Vorlauf ist die letzte Sekunde der Schleife, der Übergang ist also ebenfalls nahtlos.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AUDIO_DIR, SAMPLE_RATE } from '../lib/audio.mjs';
import { run } from '../lib/process.mjs';

const SR = SAMPLE_RATE, LOOP = 24, FADE = 2, INTRO = 1, N = (LOOP + FADE) * SR, TAU = 2 * Math.PI;
const argv = process.argv.slice(2), only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '';

/** Fester Zufall je Welt. */
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/** Werkzeuge auf einem Stereo-Puffer [links, rechts]. pan −1 … 1. */
function kit(seed) {
  const r = rng(seed), buf = [new Float32Array(N), new Float32Array(N)];
  const put = (i, v, pan) => { if (i >= 0 && i < N) { buf[0][i] += v * (1 - Math.max(0, pan) * 0.7); buf[1][i] += v * (1 + Math.min(0, pan) * 0.7); } };
  /** Weicher Ton mit Obertönen [[Vielfaches, Pegel], …]; glide = Tonhöhe je Sekunde (1 = fest). */
  const tone = (t0, f, amp, decay, pan = 0, glide = 1, parts = [[1, 1], [2, 0.2]], attack = 0.004) => {
    const s0 = Math.round(t0 * SR); let ph = 0;
    for (let i = s0; i < N; i++) {
      const t = (i - s0) / SR, e = Math.exp(-t / decay);
      if (e < 0.002) break;
      ph += TAU * f * glide ** t / SR;
      let v = 0; for (const [k, a] of parts) v += a * Math.sin(k * ph);
      put(i, v * amp * e * Math.min(1, t / attack), pan);
    }
  };
  /** Kurzes gefiltertes Rauschen (Knistern, Knacken): c Tiefpass, c2 Hochpass-Anteil. */
  const burst = (t0, amp, decay, c, c2, pan = 0) => {
    const s0 = Math.round(t0 * SR); let lp = 0, hp = 0;
    for (let i = s0; i < N; i++) {
      const t = (i - s0) / SR, e = Math.exp(-t / decay);
      if (e < 0.002) break;
      lp += c * (r() * 2 - 1 - lp); hp += c2 * (lp - hp);
      put(i, (lp - hp) * amp * e * Math.min(1, (i - s0) / 48), pan);
    }
  };
  /** Durchgehendes Rauschen, links und rechts getrennt: c(t) Tiefpass, c2 Hochpass-Anteil, amp(t) Pegel. */
  const bed = (amp, c, c2) => {
    for (const ch of [0, 1]) {
      let lp = 0, hp = 0;
      for (let i = 0; i < N; i++) {
        const t = i / SR;
        lp += c(t) * (r() * 2 - 1 - lp); hp += c2 * (lp - hp);
        buf[ch][i] += (lp - hp) * amp(t + ch * 0.37);
      }
    }
  };
  /** Zufällige Zeitpunkte: im Mittel alle `every` Sekunden (mindestens die Hälfte davon). */
  const times = (every) => { const out = []; for (let t = r() * every; t < LOOP + FADE; t += every * (0.5 + r())) out.push(t); return out; };
  return { r, buf, tone, burst, bed, times };
}

const WORLDS = {
  // Winter: leiser Wind, dazu ab und zu ein fernes Glöckchen
  snow(k) {
    k.bed((t) => 0.9 * (0.55 + 0.3 * Math.sin(TAU * t / 7.3) + 0.15 * Math.sin(TAU * t / 3.1)), (t) => 0.035 + 0.02 * Math.sin(TAU * t / 5.2), 0.004);
    for (const t of k.times(3.4)) {
      const f = [1568, 1760, 2093, 2349][Math.floor(k.r() * 4)], pan = k.r() * 1.6 - 0.8;
      k.tone(t, f, 0.045, 0.8, pan, 1, [[1, 1], [2.76, 0.25], [5.4, 0.08]]);
      if (k.r() < 0.5) k.tone(t + 0.22, f * 1.122, 0.03, 0.7, pan, 1, [[1, 1], [2.76, 0.25]]);
    }
  },
  // Bäckerei und Kaminzimmer: Ofenknistern über einem tiefen, warmen Rauschen
  oven(k) {
    k.bed(() => 1.6, () => 0.006, 0.0008);
    for (const t of k.times(0.11)) k.burst(t, 0.25 * k.r() ** 3 + 0.02, 0.003 + 0.012 * k.r(), 0.55, 0.12, k.r() * 1.6 - 0.8);
    for (const t of k.times(2.3)) k.burst(t, 0.5, 0.03, 0.2, 0.03, k.r() * 1.2 - 0.6);
  },
  // Riff: Blubbern (aufsteigende Töne) über einem tiefen Rauschen
  reef(k) {
    k.bed((t) => 2.2 * (0.7 + 0.3 * Math.sin(TAU * t / 6.1)), () => 0.005, 0.0006);
    for (const t of k.times(0.42)) {
      const n = k.r() < 0.25 ? 3 + Math.floor(k.r() * 3) : 1, pan = k.r() * 1.6 - 0.8, f0 = 320 + 520 * k.r();
      for (let j = 0; j < n; j++) k.tone(t + j * (0.07 + 0.04 * k.r()), f0 * (1 + 0.12 * j), 0.07 * (0.5 + k.r()), 0.05 + 0.04 * k.r(), pan, 6 + 8 * k.r(), [[1, 1]], 0.006);
    }
  },
  // Märchenwald: Vögel in kurzen Rufen, dazu leises Blätterrauschen
  forest(k) {
    k.bed((t) => 0.35 * (0.6 + 0.4 * Math.sin(TAU * t / 8.3)), () => 0.25, 0.06);
    for (const t of k.times(2.1)) {
      const n = 2 + Math.floor(k.r() * 4), pan = k.r() * 1.8 - 0.9, f0 = 2300 + 1900 * k.r(), up = k.r() < 0.6, gap = 0.09 + 0.08 * k.r();
      for (let j = 0; j < n; j++) k.tone(t + j * gap, f0 * (1 + 0.05 * j * (up ? 1 : -1)), 0.035 * (0.6 + 0.4 * k.r()), 0.035, pan, up ? 40 : 0.03, [[1, 1], [2, 0.08]], 0.008);
    }
  },
  // Spielzeug: eine Spieluhr spielt einzelne leise Töne
  toy(k) {
    k.bed(() => 0.5, () => 0.01, 0.002);
    const scale = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7];
    for (const t of k.times(0.95)) {
      const f = scale[Math.floor(k.r() * scale.length)], pan = k.r() * 1.2 - 0.6;
      k.tone(t, f, 0.06, 0.9, pan, 1, [[1, 1], [2, 0.3], [4, 0.12]]);
      if (k.r() < 0.3) k.tone(t + 0.16, f * 1.5, 0.04, 0.8, pan, 1, [[1, 1], [2, 0.3]]);
    }
  },
  // Süßigkeiten: feines Prickeln wie Brause, ab und zu platzt eine Blase
  candy(k) {
    k.bed(() => 0.4, () => 0.012, 0.002);
    for (const t of k.times(0.035)) k.burst(t, 0.05 * k.r() ** 2 + 0.01, 0.002 + 0.004 * k.r(), 0.6, 0.3, k.r() * 1.8 - 0.9);
    for (const t of k.times(1.3)) k.tone(t, 800 + 900 * k.r(), 0.05, 0.05, k.r() * 1.6 - 0.8, 9, [[1, 1]], 0.006);
  },
  // Uhrwerk: ruhiges Tick-Tack (zwei Schläge je Sekunde) und ein leises Surren
  clock(k) {
    k.bed((t) => 0.6 * (0.8 + 0.2 * Math.sin(TAU * 8 * t)), () => 0.02, 0.004);
    for (let j = 0; j < (LOOP + FADE) * 2; j++) {
      const t = j * 0.5, tick = j % 2 === 0;
      k.tone(t, tick ? 1320 : 990, 0.09, 0.022, tick ? -0.15 : 0.15, 1, [[1, 1], [2, 0.3], [0.5, 0.4]], 0.001);
      k.burst(t, 0.1, 0.004, 0.5, 0.1, 0);
    }
  },
};

/** 26 s gerade Aufnahme → 24 s Schleife: Die letzten 2 s werden in die ersten 2 s geblendet. */
function loopify(ch, linear) {
  const L = LOOP * SR, X = FADE * SR, out = new Float32Array(L);
  for (let i = 0; i < L; i++) {
    if (i >= X) { out[i] = ch[i]; continue; }
    const u = i / X, a = linear ? u : Math.sin(Math.PI / 2 * u), b = linear ? 1 - u : Math.cos(Math.PI / 2 * u);
    out[i] = ch[i] * a + ch[L + i] * b;
  }
  return out;
}

function wav(left, right) {
  const n = left.length, b = Buffer.alloc(44 + n * 8);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { b.writeFloatLE(left[i], 44 + i * 8); b.writeFloatLE(right[i], 48 + i * 8); }
  return b;
}

const dir = await mkdtemp(join(tmpdir(), 'liga-audio-'));
try {
  let seed = 4100;
  for (const [name, make] of Object.entries(WORLDS)) {
    seed += 17;
    if (only && only !== name) continue;
    const k = kit(seed); make(k);
    const loops = k.buf.map((ch) => loopify(ch, name === 'clock'));
    // Einheitlicher Pegel: Effektivwert −26 dBFS über beide Kanäle, Spitzen höchstens −6 dBFS
    let sq = 0, pk = 0; for (const ch of loops) for (const v of ch) { sq += v * v; pk = Math.max(pk, Math.abs(v)); }
    const rms = Math.sqrt(sq / (2 * loops[0].length)), g = Math.min(0.0501 / rms, 0.5 / pk);
    const full = loops.map((ch) => { const o = new Float32Array(INTRO * SR + ch.length); o.set(ch.subarray(ch.length - INTRO * SR), 0); o.set(ch, INTRO * SR); for (let i = 0; i < o.length; i++) o[i] *= g; return o; });
    const src = join(dir, name + '.wav'), file = join(AUDIO_DIR, `liga-bed-${name}.ogg`);
    await writeFile(src, wav(full[0], full[1]));
    const res = await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-c:a', 'libvorbis', '-q:a', '3', '-ar', String(SR), '-ac', '2',
      '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', file]);
    if (res.code !== 0) throw new Error(`ffmpeg: ${res.stderr.trim()}`);
    console.log(`liga-bed-${name}.ogg  ${INTRO + LOOP} s · Effektivwert ${(20 * Math.log10(rms * g)).toFixed(1)} dBFS · Spitze ${(20 * Math.log10(pk * g)).toFixed(1)} dBFS`);
  }
} finally { await rm(dir, { recursive: true, force: true }); }
