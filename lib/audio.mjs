// Tonspur aus Simulationsereignissen: Samples dekodieren, deterministisch mischen, als WAV schreiben.
// Bewusst ohne FFmpeg-Filterketten – ein langes Video hat tausende Ereignisse; gemischt wird blockweise in Node.
import { run, throwIfAborted } from './process.mjs';
import { closeSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './browser.mjs';

export const SAMPLE_RATE = 48000;
export const AUDIO_DIR = join(ROOT, 'assets', 'audio');
const STEP_HZ = 60;                    // Physikschritte je Videosekunde (auch in Zeitlupe)

/** Dekodiert eine Audiodatei zu Mono-Float32 mit 48 kHz. */
export async function decodeSample(file, ffmpeg = 'ffmpeg', { signal } = {}) {
  const r = await run(ffmpeg, ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SAMPLE_RATE), '-'], { signal, encoding: null });
  if (r.code !== 0) throw new Error(`Sound ${file} nicht lesbar: ${r.stderr.trim() || 'FFmpeg-Code ' + r.code}`);
  const buf = r.stdout, n = Math.floor(buf.length / 4), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = buf.readFloatLE(i * 4);
  return out;
}

/** Im Code erzeugte Klänge (deterministisch): 'synth:cannon' = dumpfer Kanonenschuss, 'synth:splash' = Platscher. */
export function synthSample(name) {
  let seed = name.length * 2654435761 >>> 0;
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  // Pickup retains the prototype cue; weapons get a broader body and noise tail.
  const scrap = {
    'synth:scrap-pickup': [.14, 560, 900],
  }[name];
  if (scrap) {
    const [duration, from, to] = scrap, out = new Float32Array(Math.round(duration * SAMPLE_RATE));
    let phase = 0;
    for (let i = 0; i < out.length; i++) {
      const u = i / out.length;
      phase += 2 * Math.PI * from * (to / from) ** u / SAMPLE_RATE;
      const tone = name === 'synth:scrap-pickup' ? Math.sin(phase) : 2 / Math.PI * Math.asin(Math.sin(phase));
      out[i] = tone * .8 * Math.min(1, i / 96) * Math.exp(-5 * u) * (1 - u);
    }
    return out;
  }
  const weapon = {
    'synth:scrap-blaster': [.18, 650, 260, .3, .65, 2.5],
    'synth:scrap-rocket': [.28, 110, 40, .18, 1.8, 2.5],
    'synth:scrap-blast': [.65, 48, 148, .18, 1.8, 4],
  }[name];
  if (weapon) {
    const [duration, from, to, cutoff, textureGain, decay] = weapon;
    const out = new Float32Array(Math.round(duration * SAMPLE_RATE));
    let phase = 0, lp = 0;
    for (let i = 0; i < out.length; i++) {
      const u = i / out.length, t = i / SAMPLE_RATE;
      lp += cutoff * (noise() - lp);
      const frequency = name === 'synth:scrap-blast' ? from + (to - from) * Math.exp(-t / .045) : from * (to / from) ** u;
      phase += 2 * Math.PI * frequency / SAMPLE_RATE;
      const body = name === 'synth:scrap-blaster' ? .55 * 2 / Math.PI * Math.asin(Math.sin(phase)) : .45 * Math.sin(phase);
      out[i] = (body + lp * textureGain) * Math.min(1, t / .002) * Math.exp(-decay * u) * (1 - u);
    }
    return out;
  }
  // Dry stone chips versus a lower concrete body with a longer gravel tail.
  // Short noise bursts avoid a pitched game cue and share no external sample licence.
  const material = {
    'synth:scrap-stone-hit': [.09, 720, .42, false],
    'synth:scrap-concrete-hit': [.12, 190, .18, false],
    'synth:scrap-stone-break': [.26, 570, .48, true],
    'synth:scrap-concrete-break': [.36, 140, .20, true],
  }[name];
  if (material) {
    const [duration, frequency, cutoff, breaking] = material;
    const out = new Float32Array(Math.round(duration * SAMPLE_RATE));
    let lp = 0, low = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SAMPLE_RATE, u = i / out.length;
      lp += cutoff * (noise() - lp); low += .035 * (lp - low);
      const attack = Math.min(1, i / 48), fade = (1 - u) ** 2;
      const knock = (Math.sin(2 * Math.PI * frequency * t)
        + .35 * Math.sin(2 * Math.PI * frequency * 1.73 * t)) * Math.exp(-t / .026);
      const grit = (lp - low) * (breaking ? .45 + .55 * Math.cos(t * 83) ** 8 : 1) * Math.exp(-u * 2);
      out[i] = (.38 * knock + 1.3 * grit) * attack * fade;
    }
    return out;
  }
  if (name === 'synth:cannon') {
    const n = Math.round(0.5 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, f = 48 + 90 * Math.exp(-t / 0.035);            // Tonhöhe fällt schnell ab
      phase += (2 * Math.PI * f) / SAMPLE_RATE;
      lp += 0.08 * (noise() - lp);                                                // tiefpassgefiltertes Rauschen = Knall
      const body = Math.sin(phase) * Math.exp(-t / 0.13), crack = lp * 3.2 * Math.exp(-t / 0.03);
      out[i] = Math.tanh((body + crack) * 1.4) * 0.9 * Math.min(1, i / 48);       // 1 ms Einschwingen gegen Knacken
    }
    return out;
  }
  if (name === 'synth:splash') {
    const n = Math.round(0.55 * SAMPLE_RATE), out = new Float32Array(n);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, x = noise();
      lp += 0.35 * (x - lp); lp2 += 0.04 * (lp - lp2);                            // Bandpass: Rauschen ohne Tiefen und ohne Zischen
      const env = Math.min(1, t / 0.012) * (0.75 * Math.exp(-t / 0.07) + 0.25 * Math.exp(-t / 0.22));
      out[i] = (lp - lp2) * env * 1.6;
    }
    return out;
  }
  if (name === 'synth:thunder') {
    // Cloud Wars: weiches, fernes Grollen ohne Knall – tiefes Rauschen, das zwei-, dreimal anschwillt und ausklingt
    const n = Math.round(2.6 * SAMPLE_RATE), out = new Float32Array(n);
    let lp = 0, lp2 = 0, lp3 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, u = i / n, x = noise();
      lp += 0.03 * (x - lp); lp2 += 0.03 * (lp - lp2); lp3 += 0.004 * (lp2 - lp3);
      const swell = 0.55 + 0.45 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 0.6);
      const env = Math.min(1, t / 0.08) * Math.exp(-t / 0.9) * (1 - u) * swell;
      out[i] = Math.tanh((lp2 - lp3) * 14 * env) * 0.85;
    }
    return out;
  }
  if (name === 'synth:wind') {
    // Cloud Wars: leiser Windhauch, 6 s an- und abschwellend; überlappend gespielt ergibt das einen Windteppich
    const n = Math.round(6 * SAMPLE_RATE), out = new Float32Array(n);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, t = i / SAMPLE_RATE, x = noise();
      const c = 0.05 + 0.025 * Math.sin(t * 1.7);                                 // Filter wandert: Wind „pfeift“ ganz leicht
      lp += c * (x - lp); lp2 += 0.012 * (lp - lp2);
      out[i] = (lp - lp2) * Math.pow(Math.sin(Math.PI * u), 2) * 2.2;
    }
    return out;
  }
  if (name === 'synth:myco-breeze') {
    // Endless Mycelium: Sporenwolke – weiches Bandrauschen, das 1,9 s lang an- und abschwillt
    const n = Math.round(1.9 * SAMPLE_RATE), out = new Float32Array(n);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, x = noise();
      lp += 0.16 * (x - lp); lp2 += 0.025 * (lp - lp2);
      out[i] = (lp - lp2) * Math.pow(Math.sin(Math.PI * u), 1.6) * 1.5;
    }
    return out;
  }
  if (name === 'synth:myco-pling') {
    // Endless Mycelium: Blatt aufgefressen – weicher Glockenton (G5) mit leicht verstimmten, schneller verklingenden Obertönen
    const n = Math.round(1.8 * SAMPLE_RATE), out = new Float32Array(n), f = 783.99;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, w = 2 * Math.PI * f * t;
      const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.45);
      out[i] = env * 0.6 * (Math.sin(w) + 0.35 * Math.sin(2.01 * w) * Math.exp(-t / 0.25) + 0.12 * Math.sin(3.02 * w) * Math.exp(-t / 0.12));
    }
    return out;
  }
  if (name === 'synth:myco-pop') {
    // Endless Mycelium: Pilz ploppt auf – tiefer, weicher „Blubb“ mit fallender Tonhöhe
    const n = Math.round(0.4 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      phase += 2 * Math.PI * (90 + 240 * Math.exp(-t / 0.06)) / SAMPLE_RATE;
      out[i] = Math.sin(phase) * Math.min(1, t / 0.004) * Math.exp(-t / 0.09) * 0.9;
    }
    return out;
  }
  if (name === 'synth:myco-seed') {
    // Endless Mycelium: Spore landet – schwebender Dur-Dreiklang mit langsamem Einschwingen
    const n = Math.round(2.4 * SAMPLE_RATE), out = new Float32Array(n), fs = [523.25, 659.25, 783.99];
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, env = (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 0.7);
      let v = 0;
      fs.forEach((f, k) => { v += Math.sin(2 * Math.PI * f * (1 + (k - 1) * 0.0015) * t); });
      out[i] = v / 3 * env * 0.75;
    }
    return out;
  }
  if (name === 'synth:myco-night') {
    // Endless Mycelium: leise Nachtluft, 12 s mit je 2 s Ein-/Ausblendung (gleichleistungsförmig).
    // Das Szenario löst sie alle 10 s aus; die Überlappungen ergeben ein nahtloses Grundrauschen.
    const n = 12 * SAMPLE_RATE, fade = 2 * SAMPLE_RATE, out = new Float32Array(n);
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < n; i++) {
      const x = noise();
      a += 0.11 * (x - a); b += 0.02 * (a - b); c += 0.004 * (b - c);    // Band etwa 30–900 Hz
      const env = i < fade ? Math.sin(Math.PI / 2 * i / fade) : i > n - fade ? Math.cos(Math.PI / 2 * (i - (n - fade)) / fade) : 1;
      const breath = 0.8 + 0.2 * Math.sin(2 * Math.PI * i / (6 * SAMPLE_RATE));
      out[i] = (b - c) * 2.2 * env * breath;
    }
    return out;
  }
  // Endless Pyramid: heller Glockenton (Lichtimpuls) und drei verspielte Klänge der Tierchen
  if (name === 'synth:chime') {
    const n = Math.round(1.4 * SAMPLE_RATE), out = new Float32Array(n), f0 = 784;
    const parts = [[1, 1, 1.2], [2, 0.45, 0.7], [2.76, 0.32, 0.45], [4.07, 0.18, 0.25]];   // Teilton, Pegel, Abklingzeit (s)
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      let v = 0;
      for (const [k, a, d] of parts) v += a * Math.sin(2 * Math.PI * f0 * k * t) * Math.exp(-t / d);
      out[i] = v * 0.45 * Math.min(1, i / 144);
    }
    return out;
  }
  if (name === 'synth:boing') {
    const n = Math.round(0.4 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE, f = 170 + 280 * Math.exp(-t / 0.035) + 45 * Math.sin(2 * Math.PI * 13 * t) * Math.exp(-t / 0.18);
      phase += 2 * Math.PI * f / SAMPLE_RATE;
      out[i] = (Math.sin(phase) + 0.25 * Math.sin(2 * phase)) * 0.75 * Math.exp(-t / 0.13) * Math.min(1, i / 96);
    }
    return out;
  }
  if (name === 'synth:wheee') {
    const n = Math.round(0.6 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, t = i / SAMPLE_RATE, f = 620 + 760 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + 22 * Math.sin(2 * Math.PI * 6 * t);
      phase += 2 * Math.PI * f / SAMPLE_RATE;
      out[i] = (Math.sin(phase) + 0.12 * Math.sin(2 * phase)) * 0.55 * Math.sin(Math.PI * u) ** 0.6;
    }
    return out;
  }
  if (name === 'synth:squeak') {
    const n = Math.round(0.15 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      phase += 2 * Math.PI * 1300 * (2100 / 1300) ** u / SAMPLE_RATE;
      out[i] = (Math.sin(phase) + 0.2 * Math.sin(3 * phase)) * 0.5 * Math.min(1, i / 240) * (1 - u) ** 1.5;
    }
    return out;
  }
  // Endless Pyramid, Finale: Raketenpfeifen, Knall mit Knistern, Fanfare (aufsteigender Dur-Akkord aus Glockentönen)
  if (name === 'synth:launch') {
    const n = Math.round(0.7 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      phase += 2 * Math.PI * (480 + 1100 * u * u) / SAMPLE_RATE; lp += 0.2 * (noise() - lp);
      out[i] = (0.5 * Math.sin(phase) + 0.5 * lp) * Math.sin(Math.PI * u) * 0.6;
    }
    return out;
  }
  if (name === 'synth:firework') {
    const n = Math.round(1.6 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      phase += 2 * Math.PI * (55 + 70 * Math.exp(-t / 0.05)) / SAMPLE_RATE; lp += 0.12 * (noise() - lp);
      let v = Math.sin(phase) * Math.exp(-t / 0.22) + lp * 2.8 * Math.exp(-t / 0.06);
      if (t > 0.25 && noise() > 0.9993 - 0.0006 * Math.exp(-(t - 0.25) / 0.5)) v += 0.9 * Math.exp(-(t - 0.25) / 0.7);   // Knistern
      out[i] = Math.tanh(v * 1.3) * 0.85 * Math.min(1, i / 48);
    }
    return out;
  }
  if (name === 'synth:fanfare') {
    const n = Math.round(1.9 * SAMPLE_RATE), out = new Float32Array(n);
    for (const [k, semi] of [[0, 0], [1, 4], [2, 7], [3, 12]]) {
      const t0 = [0, 0.12, 0.24, 0.42][k], f0 = 523.25 * 2 ** (semi / 12), s0 = Math.round(t0 * SAMPLE_RATE);
      for (let i = s0; i < n; i++) {
        const t = (i - s0) / SAMPLE_RATE;
        let v = 0;
        for (const [m, a, d] of [[1, 1, 0.9], [2, 0.4, 0.5], [3, 0.2, 0.3]]) v += a * Math.sin(2 * Math.PI * f0 * m * t) * Math.exp(-t / d);
        out[i] += v * 0.28 * Math.min(1, (i - s0) / 96);
      }
    }
    return out;
  }
  // Endless Pyramid, Himmelsgast: leises, schwebendes UFO-Summen (auf- und abschwellend, leicht eiernd)
  if (name === 'synth:ufo') {
    const n = Math.round(2.4 * SAMPLE_RATE), out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, t = i / SAMPLE_RATE, f = 540 + 120 * Math.sin(2 * Math.PI * 0.55 * t) + 26 * Math.sin(2 * Math.PI * 6.5 * t);
      phase += 2 * Math.PI * f / SAMPLE_RATE;
      out[i] = (Math.sin(phase) + 0.18 * Math.sin(2 * phase) + 0.3 * Math.sin(phase * 0.5)) * 0.4 * Math.sin(Math.PI * u) ** 0.8;
    }
    return out;
  }
  // Murmel-Liga, Shorts (Fahrplan P1): weiche Klänge für Glück, Pech, Ereignisse und besondere Arten auszuscheiden.
  // Alle mit weichem Einsatz und ohne harte Obertöne (nichts Klirrendes).
  if (name.startsWith('synth:liga-')) {
    const mk = (sec) => new Float32Array(Math.round(sec * SAMPLE_RATE));
    /** Weicher Ton: Grundton mit zwei leisen Obertönen, Einsatz 3 ms, Abklingzeit d. */
    const tone = (out, t0, f, amp, d, glide = 1) => {
      const s0 = Math.round(t0 * SAMPLE_RATE); let ph = 0;
      for (let i = s0; i < out.length; i++) {
        const t = (i - s0) / SAMPLE_RATE, e = Math.exp(-t / d);
        if (e < 0.001) break;
        ph += 2 * Math.PI * f * glide ** t / SAMPLE_RATE;
        out[i] += (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.06 * Math.sin(3 * ph)) * amp * e * Math.min(1, (i - s0) / 144);
      }
    };
    /** Weiches Rauschen: Tiefpass mit Kennwert c, Hüllkurve mit Abklingzeit d. */
    const hiss = (out, t0, amp, d, c, c2 = 0) => {
      const s0 = Math.round(t0 * SAMPLE_RATE); let lp = 0, hp = 0;
      for (let i = s0; i < out.length; i++) {
        const t = (i - s0) / SAMPLE_RATE, e = Math.exp(-t / d);
        if (e < 0.001) break;
        lp += c * (noise() - lp); hp += c2 * (lp - hp);
        out[i] += (lp - hp) * amp * e * Math.min(1, (i - s0) / 96);
      }
    };
    if (name === 'synth:liga-luck') {                    // zwei helle, weiche Töne nach oben
      const out = mk(0.7); tone(out, 0, 880, 0.3, 0.16); tone(out, 0.09, 1174.7, 0.3, 0.2); tone(out, 0.18, 1760, 0.1, 0.22); return out;
    }
    if (name === 'synth:liga-bad') {                     // weiches „Bwomp“ nach unten
      const out = mk(0.6); tone(out, 0, 330, 0.42, 0.22, 0.22); tone(out, 0.02, 165, 0.2, 0.25, 0.4); return out;
    }
    if (name === 'synth:liga-dingdong') {                // Ding-dong vor einem Ereignis
      const out = mk(1.6); tone(out, 0, 659.3, 0.32, 0.55); tone(out, 0.3, 523.3, 0.34, 0.7); return out;
    }
    if (name === 'synth:liga-ticks') {                   // sechs Schläge Tick-Tack, wie ein Holzblock
      const out = mk(1.7);
      for (let k = 0; k < 6; k++) { tone(out, k * 0.26, k % 2 ? 990 : 1320, 0.34, 0.028); tone(out, k * 0.26, k % 2 ? 495 : 660, 0.16, 0.04); }
      return out;
    }
    if (name === 'synth:liga-tada') {                    // kurzes „Ta-da“
      const out = mk(1.2); tone(out, 0, 784, 0.26, 0.12); tone(out, 0.13, 1046.5, 0.28, 0.5); tone(out, 0.13, 1318.5, 0.16, 0.45); tone(out, 0.13, 1568, 0.1, 0.4);
      return out;
    }
    if (name === 'synth:liga-outro') {                   // Ausklang nach der Fanfare: weicher Akkord, schwillt an und klingt aus
      const out = mk(2.6), s0 = Math.round(0.85 * SAMPLE_RATE);
      for (let i = s0; i < out.length; i++) {
        const t = (i - s0) / SAMPLE_RATE, e = Math.min(1, t / 0.25) * Math.exp(-t / 0.7);
        let v = 0; for (const [f, a] of [[261.6, 1], [329.6, 0.7], [392, 0.7], [523.3, 0.5]]) v += a * Math.sin(2 * Math.PI * f * t);
        out[i] = v * 0.13 * e;
      }
      return out;
    }
    if (name === 'synth:liga-freeze') {                  // Gefrierstrahl: weiches Zischen, dann drei leise Glitzer-Töne
      const out = mk(0.9); hiss(out, 0, 1.5, 0.16, 0.5, 0.2);
      tone(out, 0.12, 2093, 0.07, 0.12); tone(out, 0.22, 2637, 0.06, 0.12); tone(out, 0.33, 3136, 0.05, 0.14);
      return out;
    }
    if (name === 'synth:liga-thud') {                    // Abrissbirne: dumpfer, weicher Schlag
      const out = mk(0.5); tone(out, 0, 110, 0.7, 0.14, 0.2); hiss(out, 0, 1.2, 0.05, 0.08); return out;
    }
    if (name === 'synth:liga-crack') {                   // Eis bricht: drei weiche Knackser und ein leiser Schlag
      const out = mk(0.6);
      for (const [t0, a] of [[0, 1.6], [0.06, 1.1], [0.13, 1.3]]) hiss(out, t0, a, 0.022, 0.3, 0.05);
      tone(out, 0.13, 140, 0.3, 0.12, 0.3); return out;
    }
    if (name === 'synth:liga-rumble') {                  // Gewitterwolke grollt: tiefes, weiches Rauschen, schwillt an und ab
      const out = mk(1.3); let lp = 0, lp2 = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / SAMPLE_RATE, e = Math.min(1, t / 0.18) * Math.exp(-Math.max(0, t - 0.18) / 0.32);
        lp += 0.012 * (noise() - lp); lp2 += 0.03 * (lp - lp2);
        out[i] = (lp2 * 7 + 0.16 * Math.sin(2 * Math.PI * 48 * t) * (1 + 0.4 * Math.sin(2 * Math.PI * 5 * t))) * e;
      }
      return out;
    }
    if (name === 'synth:liga-zap') {                     // Blitz: kurzes tiefes Brummen, fällt leicht ab, dazu ein weicher Stoß
      const out = mk(0.6); tone(out, 0, 92, 0.5, 0.16, 0.55); tone(out, 0, 61, 0.35, 0.22, 0.6); hiss(out, 0, 0.9, 0.06, 0.05);
      return out;
    }
    if (name === 'synth:liga-crackle') {                 // Brandrand (J9): leises Knistern, weiche dumpfe Knackser über warmem Rauschen
      const out = mk(1.0); hiss(out, 0, 0.5, 0.45, 0.05);
      for (let k = 0; k < 9; k++) { const t0 = 0.03 + 0.09 * k + 0.05 * (noise() + 1) / 2; hiss(out, t0, 1.1 + 0.7 * (noise() + 1) / 2, 0.012 + 0.01 * (noise() + 1) / 2, 0.22, 0.04); }
      for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / (0.08 * SAMPLE_RATE)) * Math.min(1, (out.length - i) / (0.25 * SAMPLE_RATE));
      return out;
    }
    if (name === 'synth:liga-whoosh') {                  // Stichflamme (J9): weiches Auffauchen, tiefes Rauschen schwillt an und fällt, dazu ein dumpfer Ton
      const out = mk(0.8); let lp = 0, lp2 = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / SAMPLE_RATE, e = Math.min(1, t / 0.07) * Math.exp(-Math.max(0, t - 0.07) / 0.2), c = 0.02 + 0.05 * Math.exp(-t / 0.15);
        lp += c * (noise() - lp); lp2 += 0.25 * (lp - lp2);
        out[i] = lp2 * 3.2 * e;
      }
      tone(out, 0.02, 78, 0.16, 0.2, 0.7);
      return out;
    }
    if (name === 'synth:liga-bubble') {                  // Lava (J10): tiefes, weiches Blubbern, drei dumpfe Blasen über leisem Brodeln
      const out = mk(1.0); let lp = 0, lp2 = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / SAMPLE_RATE, e = Math.min(1, t / 0.12) * Math.min(1, (out.length - i) / (0.3 * SAMPLE_RATE));
        lp += 0.01 * (noise() - lp); lp2 += 0.04 * (lp - lp2);
        out[i] = lp2 * 3.5 * e;
      }
      // Blasen: kurzer Ton, der nach oben gleitet (weich, unter 200 Hz)
      for (const [t0, f0, a] of [[0.05, 70, 0.5], [0.3, 85, 0.42], [0.58, 64, 0.48]]) {
        const n = Math.floor(0.16 * SAMPLE_RATE), s0 = Math.floor(t0 * SAMPLE_RATE); let ph = 0;
        for (let i = 0; i < n && s0 + i < out.length; i++) {
          const u = i / n; ph += 2 * Math.PI * f0 * (1 + 1.2 * u) / SAMPLE_RATE;
          out[s0 + i] += Math.sin(ph) * a * Math.sin(Math.PI * u) ** 1.5;
        }
      }
      return out;
    }
    if (name === 'synth:liga-hiss') {                    // Lava-Fontäne (J10): weiches Zischen, gedämpftes Rauschen schwillt an und verklingt, dazu ein tiefer Ton
      const out = mk(0.9); let lp = 0, lp2 = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / SAMPLE_RATE, e = Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.05) / 0.28);
        lp += 0.09 * (noise() - lp); lp2 += 0.35 * (lp - lp2);
        out[i] = lp2 * 1.6 * e;
      }
      tone(out, 0, 66, 0.22, 0.25, 0.6);
      return out;
    }
    if (name === 'synth:liga-void') {                    // ins Schwarze gezogen: weicher Ton fällt weit nach unten
      const out = mk(0.9); let ph = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / SAMPLE_RATE, u = i / out.length, f = 620 * 0.12 ** u * (1 + 0.03 * Math.sin(2 * Math.PI * 9 * t));
        ph += 2 * Math.PI * f / SAMPLE_RATE;
        out[i] = (Math.sin(ph) + 0.2 * Math.sin(2 * ph)) * 0.34 * Math.sin(Math.PI * u) ** 0.7;
      }
      return out;
    }
  }
  throw new Error(`Unbekannter erzeugter Klang: ${name}`);
}

/** Lädt alle in der Klangtabelle genannten Samples (Dateiname ohne Endung, aus assets/audio; 'synth:…' wird erzeugt). */
export async function loadSamples(audio, { dir = AUDIO_DIR, ffmpeg = 'ffmpeg', signal } = {}) {
  const names = [...new Set(Object.values(audio.events).flatMap((e) =>
    [e, ...Object.values(e.variants || {})].flatMap(v => v.samples || [])))], map = new Map();
  for (const name of names) {
    throwIfAborted(signal);
    if (name.startsWith('synth:')) { map.set(name, synthSample(name)); continue; }
    if (!/^[\w-]+$/.test(name)) throw new Error(`Ungültiger Sample-Name: ${name}`);
    map.set(name, await decodeSample(join(dir, name + '.ogg'), ffmpeg, { signal }));
  }
  return map;
}

/** Deterministische Pseudozufallszahl 0..1 aus Ereignisnummer und Kanal – gleiche Ereignisse klingen immer gleich. */
function rand01(seq, salt) {
  let t = (Math.imul(seq + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------------
//  Lautstärke
//  Ohne explizites Kameratonprofil wird auf die YouTube-Referenz eingemessen: Die Standardmischung (alle Regler 100 %) erreicht
//  −14 LUFS integriert. Gesamt- und Einzelregler wirken relativ dazu in beide Richtungen (0–200 %, 200 % = +6 dB).
// ---------------------------------------------------------------------
export const TARGET_LUFS = -14;                              // YouTube senkt lautere Videos ab, hebt leisere aber nicht an
export const CEILING_DB = -2;                                // PCM-Reserve: AAC kann Zwischenabtastspitzen wieder erhöhen
export const TRUE_PEAK_DB = -1;                             // Grenze der tatsächlich kodierten Tonspur, separat nachmessen
export const VOLUME_MAX = 200;                               // Regler in Prozent, 100 = Standard
const CEILING = 10 ** (CEILING_DB / 20);
const LOOKAHEAD = 240;                                       // Begrenzer: 5 ms Vorausschau …
const MAX_EXTRA_DB = 24;                                     // höchstens so viel Zusatzverstärkung gegen den Lautheitsverlust im Begrenzer
                                                             // (Glasklirren der Kugelfabrik braucht gut 12 dB, siehe Tests)

// Measured codec profiles: Mycelium disables joint stereo and noise substitution;
// Pyramid only disables PNS to avoid overshoots in the finale's firework mix.
// Scenarios without either option retain the existing encoder settings.
export function aacOptions(audio) {
  if (audio.aacIndependent) return ['-aac_ms', '0', '-aac_is', '0', '-aac_pns', '0'];
  return audio.aacNoPns ? ['-aac_pns', '0'] : [];
}

/** Faktor aus einem Lautstärkeregler in Prozent (fehlend = 100 %, erlaubt 0–200 %). */
const volFactor = (volume, key) => (volume && Number.isFinite(volume[key]) ? clamp(volume[key], 0, VOLUME_MAX) / 100 : 1);
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
const round2 = (v) => (Number.isFinite(v) ? +v.toFixed(2) : v);
const CAMERA_MIX_PROFILE = 'marbleworks-soft-v1';
// Sound-Kit „Murmel“ (src/scenarios/knockout/marblekit.js): gleiche feste Kameramischung unter eigenem Namen
const CAMERA_MIX_PROFILES = new Set([CAMERA_MIX_PROFILE, 'marble-kit-v1']);

// A camera mix is deliberately opt-in. Raw simulation events retain their original
// positions/sequence; the export supplies a separate, complete set of decisions.
function cameraMixDecisions(events, audio, plan) {
  if (!CAMERA_MIX_PROFILES.has(audio.mixProfile) || plan == null) return null;
  const invalid = () => { throw new Error('Ungültiger Marble-Works-Tonplan: vollständige, eindeutige Ereignisse mit endlichen Pegeln und Stereopositionen erwartet.'); };
  if (plan.version !== 1 || plan.profile !== audio.mixProfile || !Array.isArray(plan.events) || plan.events.length !== events.length) invalid();
  const expected = new Set();
  for (const event of events) {
    if (!Number.isSafeInteger(event.seq) || event.seq < 0 || expected.has(event.seq)) invalid();
    expected.add(event.seq);
  }
  const decisions = new Map();
  for (const decision of plan.events) {
    if (!decision || !expected.has(decision.seq) || decisions.has(decision.seq)
      || !Number.isFinite(decision.gain) || decision.gain < 0 || decision.gain > 1
      || !Number.isFinite(decision.pan) || decision.pan < -0.4 || decision.pan > 0.4) invalid();
    decisions.set(decision.seq, decision);
  }
  return decisions;
}

/** Prüft die fertige AAC-Spur, nicht nur den PCM-Eingang des Encoders. */
export async function measureEncodedAudio(file, { ffmpeg = 'ffmpeg', signal } = {}) {
  const r = await run(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0',
    '-af', 'ebur128=peak=true', '-f', 'null', '-'], { signal });
  if (r.code !== 0) throw new Error('Kodierte Tonspur nicht messbar: ' + r.stderr.trim());
  const lufs = [...r.stderr.matchAll(/^\s+I:\s+(-?[\d.]+|-[iI]nf) LUFS/gm)].at(-1);
  const peak = [...r.stderr.matchAll(/^\s+Peak:\s+(-?[\d.]+|-[iI]nf) dBFS/gm)].at(-1);
  if (!lufs || !peak) throw new Error('FFmpeg liefert keine vollständige Lautheits-/True-Peak-Messung.');
  const silent = peak[1].toLowerCase() === '-inf';
  const measured = { lufs: lufs[1].toLowerCase() === '-inf' ? null : Number(lufs[1]),
    truePeakDb: silent ? null : Number(peak[1]), silent };
  if ((!silent && !Number.isFinite(measured.truePeakDb)) || (measured.lufs !== null && !Number.isFinite(measured.lufs))) {
    throw new Error('Ungültige Lautheits-/True-Peak-Messung.');
  }
  return measured;
}

/**
 * Ereignisse -> Stimmen (Startabtastwert, Sample, Abspielrate, Pegel links/rechts).
 * volume: Regler je Klang in Prozent ({ shot: 50, … }); 0 % = Klang stumm, fehlend = 100 %.
 * mixPlan: optionaler Marble-Works-Plan; ohne Plan bleibt die kamerafreie Referenzauswahl verfügbar.
 */
export function buildVoices(events, audio, samples, { worldW = 1920, volume = null, mixPlan = null } = {}) {
  const voices = [], lastStep = {}, decisions = cameraMixDecisions(events, audio, mixPlan);
  for (const e of [...events].sort((a, b) => a.step - b.step || a.seq - b.seq)) {
    const decision = decisions?.get(e.seq);
    if (decision?.gain === 0) continue;
    const base = audio.events[e.type];
    if (!base) continue;
    const key = e[base.variant];
    const def = base.variants && Object.hasOwn(base.variants, key) ? { ...base, ...base.variants[key] } : base;
    const vol = volFactor(volume, e.type);
    if (vol === 0) continue;
    // Dichtebegrenzung je Klang: Ereignisse, die zu dicht auf das vorige folgen, bleiben stumm
    // Camera plans select audible candidates before enforcing density. Reapplying
    // the old global gate would let excluded offscreen events hide visible ones.
    if (!decisions && def.minGap && lastStep[e.type] !== undefined && e.step - lastStep[e.type] < def.minGap * STEP_HZ) continue;
    lastStep[e.type] = e.step;
    const data = samples.get(def.samples[Math.floor(rand01(e.seq, 1) * def.samples.length)]);
    const strength = def.ref ? clamp(e.p / def.ref, 0.35, 1.3) : 1;
    let g = def.gain * strength * (0.85 + 0.3 * rand01(e.seq, 2)) * vol;
    if (decision) g *= decision.gain;
    const semis = (def.semis || 0) + (def.scale && e.c >= 0 ? def.scale[e.c % def.scale.length] : 0) + (rand01(e.seq, 3) * 2 - 1) * (def.detune || 0);
    const pan = decision ? decision.pan : clamp((e.x / worldW - 0.5) * 0.8, -0.4, 0.4);
    voices.push({ start: Math.round((e.step / STEP_HZ) * SAMPLE_RATE), data, rate: 2 ** (semis / 12), gl: g * (1 - Math.max(0, pan)), gr: g * (1 + Math.min(0, pan)), type: e.type });
  }
  return voices.sort((a, b) => a.start - b.start);
}

/** Mischt die Stimmen blockweise (je 1 s) und übergibt jeden Block an onBlock(L, R, n). Liefert die Zahl der Stimmen. */
function mixBlocks(voices, totalSamples, onBlock) {
  const BLOCK = SAMPLE_RATE, L = new Float32Array(BLOCK), R = new Float32Array(BLOCK);
  let next = 0, active = [], used = 0;
  for (let b0 = 0; b0 < totalSamples; b0 += BLOCK) {
    const n = Math.min(BLOCK, totalSamples - b0);
    L.fill(0); R.fill(0);
    while (next < voices.length && voices[next].start < b0 + n) { active.push(voices[next++]); used++; }
    const still = [];
    for (const v of active) {
      const d = v.data, len = d.length - 1, i0 = Math.max(0, v.start - b0);
      let alive = true;
      for (let i = i0; i < n; i++) {
        const pos = (b0 + i - v.start) * v.rate;
        if (pos >= len) { alive = false; break; }
        const k = pos | 0, s = d[k] + (d[k + 1] - d[k]) * (pos - k);
        L[i] += s * v.gl; R[i] += s * v.gr;
      }
      if (alive) still.push(v);
    }
    active = still;
    onBlock(L, R, n);
  }
  return used;
}

/** Integrierte Lautheit nach ITU-R BS.1770-4 / EBU R128: K-Filter, 400-ms-Blöcke mit 75 % Überlappung, Gates −70 LUFS und −10 LU. */
class LoudnessMeter {
  constructor() { this.z = new Float64Array(8); this.sub = []; this.acc = 0; this.cnt = 0; }
  process(L, R, from, to) {
    // K-Filter für 48 kHz (BS.1770-4): Hochton-Kuhschwanz, dann Hochpass; je Kanal als Biquad (transponierte Direktform II)
    const b0 = 1.53512485958697, b1 = -2.69169618940638, b2 = 1.19839281085285, a1 = -1.69065929318241, a2 = 0.73248077421585;
    const c1 = -1.99004745483398, c2 = 0.99007225036621, SUB = SAMPLE_RATE / 10, z = this.z;
    let [l1, l2, l3, l4, r1, r2, r3, r4] = z, acc = this.acc, cnt = this.cnt;
    for (let i = from; i < to; i++) {
      let x = L[i], y = b0 * x + l1; l1 = b1 * x - a1 * y + l2; l2 = b2 * x - a2 * y;
      x = y; y = x + l3; l3 = -2 * x - c1 * y + l4; l4 = x - c2 * y; acc += y * y;
      x = R[i]; y = b0 * x + r1; r1 = b1 * x - a1 * y + r2; r2 = b2 * x - a2 * y;
      x = y; y = x + r3; r3 = -2 * x - c1 * y + r4; r4 = x - c2 * y; acc += y * y;
      if (++cnt === SUB) { this.sub.push(acc); acc = 0; cnt = 0; }   // Energie je 100-ms-Teilblock (beide Kanäle)
    }
    z.set([l1, l2, l3, l4, r1, r2, r3, r4]); this.acc = acc; this.cnt = cnt;
  }
  /** Integrierte Lautheit in LUFS (−Infinity bei Stille oder unter 400 ms). */
  integrated() {
    const s = this.sub, N = (SAMPLE_RATE / 10) * 4, blocks = [];
    for (let j = 0; j + 4 <= s.length; j++) blocks.push((s[j] + s[j + 1] + s[j + 2] + s[j + 3]) / N);
    const lufs = (e) => -0.691 + 10 * Math.log10(e);
    const mean = (gate) => { let sum = 0, n = 0; for (const e of blocks) if (e > 0 && lufs(e) > gate) { sum += e; n++; } return n ? sum / n : 0; };
    const abs = mean(-70);
    if (!abs) return -Infinity;
    const rel = mean(Math.max(-70, lufs(abs) - 10));
    return rel ? lufs(rel) : -Infinity;
  }
}

/**
 * Spitzenbegrenzer mit Vorausschau: gleitendes Minimum der nötigen Verstärkung über das Vorausschaufenster, langsamer
 * Rücklauf, dann gleitender Mittelwert. Das Signal läuft um D = Fenster − 1 Abtastwerte verzögert hindurch; so ist die
 * Verstärkung bei jeder Spitze bereits weit genug abgesenkt (kein Übersteuern, keine harten Knicke).
 */
class Limiter {
  constructor(ceiling, releaseMs = 60, W = LOOKAHEAD) {
    Object.assign(this, { c: ceiling, W, D: W - 1, qh: 0, qn: 0, ri: 0, sum: W, r: 1, di: 0, idx: 0, minGain: 1 });
    this.release = 1 - Math.exp(-1 / (clamp(releaseMs, 10, 250) / 1000 * SAMPLE_RATE));
    this.qv = new Float64Array(W + 1); this.qi = new Float64Array(W + 1);       // monotone Warteschlange (gleitendes Minimum)
    this.rb = new Float64Array(W).fill(1);                                      // Ringpuffer für den Mittelwert
    this.dl = new Float32Array(this.D); this.dr = new Float32Array(this.D);     // Verzögerung des Signals
  }
  process(inL, inR, n, outL, outR) {
    const { c, W, D, qv, qi, rb, dl, dr } = this, cap = W + 1;
    let { qh, qn, ri, sum, r, di, idx, minGain } = this;
    for (let i = 0; i < n; i++, idx++) {
      const xl = inL[i], xr = inR[i], pk = Math.max(Math.abs(xl), Math.abs(xr)), g = pk > c ? c / pk : 1;
      while (qn > 0 && qv[(qh + qn - 1) % cap] >= g) qn--;
      const t = (qh + qn) % cap; qv[t] = g; qi[t] = idx; qn++;
      if (qi[qh] <= idx - W) { qh = (qh + 1) % cap; qn--; }
      const m = qv[qh];
      r = m < r ? m : r + (m - r) * this.release;
      sum += r - rb[ri]; rb[ri] = r; ri = ri + 1 === W ? 0 : ri + 1;
      const a = sum / W;
      if (a < minGain) minGain = a;
      outL[i] = dl[di] * a; outR[i] = dr[di] * a; dl[di] = xl; dr[di] = xr; di = di + 1 === D ? 0 : di + 1;
    }
    Object.assign(this, { qh, qn, ri, sum, r, di, idx, minGain });
  }
}

function wavHeader(totalSamples) {
  const dataBytes = totalSamples * 4, head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + dataBytes, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(SAMPLE_RATE, 24); head.writeUInt32LE(SAMPLE_RATE * 4, 28);
  head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(dataBytes, 40);
  return head;
}

/**
 * Mischt die Stimmen, verstärkt um gain, begrenzt (limit) und misst die Lautheit. Mit file entsteht eine WAV-Datei
 * (16 Bit, Stereo, 48 kHz) mit genau totalSamples Abtastwerten; die Vorausschau des Begrenzers verschiebt die Spur nicht.
 * Liefert Lautheit (LUFS), Spitzen vor/nach dem Begrenzer, stärkste Absenkung und eine Prüfsumme der Daten.
 */
export function processTrack(voices, totalSamples, { gain = 1, outGain = 1, limit = true, file = null, ceiling = CEILING, releaseMs = 60, onProgress = () => {} } = {}) {
  const meter = new LoudnessMeter(), lim = limit ? new Limiter(ceiling, releaseMs) : null;
  const oL = new Float32Array(SAMPLE_RATE), oR = new Float32Array(SAMPLE_RATE);
  const toI16 = (x) => { const q = Math.round(x * 32767); return q > 32767 ? 32767 : q < -32768 ? -32768 : q; };
  let fd = null, buf = null, bufN = 0, skip = lim ? lim.D : 0, written = 0, peakIn = 0, peakOut = 0, digest = 0x811c9dc5, used = 0;
  const sink = (L, R, n) => {
    const from = Math.min(skip, n), to = Math.min(n, from + (totalSamples - written));
    skip -= from;
    if (to <= from) return;
    for (let i = from; i < to; i++) {
      if (lim) {   // Sicherung gegen Rundungsfehler: nie über die Obergrenze
        if (L[i] > ceiling) L[i] = ceiling; else if (L[i] < -ceiling) L[i] = -ceiling;
        if (R[i] > ceiling) R[i] = ceiling; else if (R[i] < -ceiling) R[i] = -ceiling;
      }
      if (outGain !== 1) { L[i] *= outGain; R[i] *= outGain; }   // hinter dem Begrenzer: exakt leiser, ohne Begrenzerwirkung
      const al = Math.abs(L[i]), ar = Math.abs(R[i]);
      if (al > peakOut) peakOut = al; if (ar > peakOut) peakOut = ar;
    }
    meter.process(L, R, from, to);
    if (buf) {
      for (let i = from; i < to; i++) {
        const ql = toI16(L[i]), qr = toI16(R[i]);
        buf.writeInt16LE(ql, bufN); buf.writeInt16LE(qr, bufN + 2); bufN += 4;
        digest = Math.imul(digest ^ (ql & 0xffff), 0x01000193) >>> 0;
        digest = Math.imul(digest ^ (qr & 0xffff), 0x01000193) >>> 0;
        if (bufN === buf.length) { writeSync(fd, buf, 0, bufN); bufN = 0; }
      }
    }
    written += to - from;
  };
  try {
    if (file) { fd = openSync(file, 'w'); writeSync(fd, wavHeader(totalSamples)); buf = Buffer.alloc(SAMPLE_RATE * 4); }
    used = mixBlocks(voices, totalSamples, (L, R, n) => {
      for (let i = 0; i < n; i++) {
        const l = (L[i] *= gain), r = (R[i] *= gain), pk = Math.max(Math.abs(l), Math.abs(r));
        if (pk > peakIn) peakIn = pk;
      }
      if (lim) { lim.process(L, R, n, oL, oR); sink(oL, oR, n); } else sink(L, R, n);
      onProgress(written / totalSamples);
    });
    if (lim) {   // die letzten D Abtastwerte stecken noch in der Verzögerung
      lim.process(new Float32Array(lim.D), new Float32Array(lim.D), lim.D, oL, oR); sink(oL, oR, lim.D);
    }
    if (buf && bufN) writeSync(fd, buf, 0, bufN);
  } finally { if (fd !== null) closeSync(fd); }
  return {
    voices: used, lufs: round2(meter.integrated()), peakInDb: round2(db(peakIn)), peakOutDb: round2(db(peakOut)),
    maxReductionDb: lim ? round2(db(lim.minGain)) : 0, limited: !!lim && lim.minGain < 0.989, digest: digest.toString(16).padStart(8, '0'),
  };
}

/**
 * Fertige Tonspur fürs Video: Die Standardmischung (alle Regler 100 %) wird gemessen und so verstärkt, dass sie nach dem
 * Begrenzer target (−14 LUFS) erreicht. Mit dieser Verstärkung entsteht die Spur mit den gewählten Reglern – 100 % trifft
 * also das YouTube-Ziel, darunter wird es leiser, darüber lauter. Schreibt die WAV-Datei.
 * Marble Works wählt ausdrücklich einen festen Grundpegel; sein Kameratonplan wird nicht nachnormalisiert.
 */
export function renderTrack(events, audio, samples, { worldW = 1920, volume = null, mixPlan = null, totalSamples, file, target = TARGET_LUFS, onProgress = () => {} } = {}) {
  // Höchstens zehn Durchläufe: Rohmessung, acht Einmessungen, Ausgabe. Kein Einfluss auf die Audiodaten.
  let pass = 0;
  // Some dense effects need more codec headroom; a scenario may only lower the common ceiling.
  const ceiling = 10 ** (Math.min(CEILING_DB, Number.isFinite(audio.ceilingDb) ? audio.ceilingDb : CEILING_DB) / 20);
  if (audio.mixProfile === 'pyramid-water-v1' || audio.mixProfile === 'waterpark-water-v1' || audio.mixProfile === 'naval-sea-v1') {
    if (!Number.isFinite(audio.fixedGainDb) || !Number.isFinite(audio.actionAttenuationDb)) {
      throw new Error('Wassermischung benötigt feste Aktionspegel.');
    }
    const levels = { ...audio.defaultVolume, ...volume }, master = volFactor(levels, 'master');
    const voices = buildVoices(events, audio, samples, { worldW, volume: levels });
    // Preserve the approved limiter behaviour and reduce actions afterwards.
    // Water is mixed separately in stereo before any clip trim; never renormalize.
    const out = processTrack(voices, totalSamples, {
      gain: 10 ** (audio.fixedGainDb / 20) * Math.max(1, master),
      outGain: Math.min(1, master) * 10 ** (audio.actionAttenuationDb / 20),
      ceiling, releaseMs: audio.limiterReleaseMs, file, onProgress,
    });
    onProgress(1);
    return { ...out, targetLufs: null, standardLufs: null, normGainDb: audio.fixedGainDb,
      normalization: 'fixed', mixProfile: audio.mixProfile, actionAttenuationDb: audio.actionAttenuationDb };
  }
  if (CAMERA_MIX_PROFILES.has(audio.mixProfile)) {
    if (mixPlan == null) throw new Error('Marble Works benötigt einen Kameratonplan für den Export.');
    if (!Number.isFinite(audio.fixedGainDb) || audio.fixedGainDb < -60 || audio.fixedGainDb > 12) {
      throw new Error('Marble Works benötigt einen festen Grundpegel zwischen −60 und +12 dB.');
    }
    const voices = buildVoices(events, audio, samples, { worldW, volume, mixPlan });
    const master = volFactor(volume, 'master');
    // No integrated-loudness target: quiet/offscreen passages must stay quiet.
    // The existing limiter only catches peaks, and short samples finish naturally.
    const out = processTrack(voices, totalSamples, {
      gain: 10 ** (audio.fixedGainDb / 20) * Math.max(1, master), outGain: Math.min(1, master),
      ceiling, releaseMs: audio.limiterReleaseMs, file, onProgress,
    });
    onProgress(1);
    return { ...out, targetLufs: null, standardLufs: null, normGainDb: audio.fixedGainDb, normalization: 'fixed', mixProfile: audio.mixProfile };
  }
  const measure = (voices, options) => {
    const out = processTrack(voices, totalSamples, { ceiling, releaseMs: audio.limiterReleaseMs, ...options, onProgress: (p) => onProgress((pass + p) / 10) });
    pass++; return out;
  };
  const base = buildVoices(events, audio, samples, { worldW });
  const raw = measure(base, { limit: false });
  let gDb = 0, standardLufs = raw.lufs;
  if (Number.isFinite(raw.lufs)) {
    const cap = target - raw.lufs + MAX_EXTRA_DB;
    let prev = null;
    gDb = target - raw.lufs;
    // Der Begrenzer kostet Lautheit: nachregeln (Sekantenverfahren), bis die Standardmischung das Ziel auf 0,1 LU trifft
    for (let i = 0; i < 8; i++) {
      const L = measure(base, { gain: 10 ** (gDb / 20) }).lufs, err = target - L;
      standardLufs = L;
      if (Math.abs(err) < 0.1 || gDb >= cap) break;
      let slope = 1;
      if (prev && gDb !== prev.gDb) { const s = (L - prev.L) / (gDb - prev.gDb); if (s > 0.05 && s < 1.5) slope = s; }
      prev = { gDb, L };
      gDb = Math.min(cap, gDb + err / slope);
    }
  }
  // Einzelregler verändern die Mischung vor dem Begrenzer. Der Gesamtregler wirkt unter 100 % dahinter (50 % = genau −6 dB,
  // auch wenn der Begrenzer kräftig arbeitet), über 100 % davor (lauter, Spitzen bleiben begrenzt).
  const perSound = volume && Object.entries(volume).some(([k, v]) => k !== 'master' && v !== 100);
  const voices = perSound ? buildVoices(events, audio, samples, { worldW, volume }) : base, m = volFactor(volume, 'master');
  const out = measure(voices, { gain: 10 ** (gDb / 20) * Math.max(1, m), outGain: Math.min(1, m), file });
  onProgress(1);
  return { ...out, targetLufs: target, standardLufs, normGainDb: round2(gDb) };
}
