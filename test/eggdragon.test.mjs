// Egg Into a Dragon (R59): Wiederholbarkeit, Endlage passt zur Physik, Ablauf des Finales, sparsamer Ton.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mixBackgroundTrack } from '../lib/audio-background.mjs';
import { run } from '../lib/process.mjs';
import { load, FILES } from '../scripts/eggdragon-lab.mjs';

const EBS = load([...FILES, 'src/scenarios/eggdragon.js'].map((f) => f).filter((f) => !f.endsWith('eggdragon.js'))), E = EBS.EggDragon, world = { w: 1920, h: 1080 };
const make = (start) => new E.Simulation({ seed: 1, params: { start }, world });

test('gleicher Seed ergibt denselben Lauf, und er passt zur gespeicherten Endlage', () => {
  const run = (seed, frames) => { const m = new E.Machine({ seed }); for (let i = 0; i < frames; i++) m.step({ valve: i > 120, run: 1, jam: false, plug: null }); return m; };
  const { probe } = E.FINAL, a = run(1, probe.frames); assert.equal(a.hash(), probe.hash, 'Physik oder Bauplan geändert: scripts/eggdragon-run.mjs --write-home ausführen');
  assert.notEqual(run(2, 60).hash(), run(1, 60).hash()); assert.equal(new Set(a.id).size, a.n);
});
test('Endlage: alle 14.999 Murmeln liegen im Drachen, jeder Körperteil ist gut gefüllt', () => {
  const h = E.homes(); assert.equal(h.n, E.N - 1); assert.ok(h.sum[0] < 40, `${h.sum[0]} Murmeln liegen neben dem Drachen`);
  const area = new Int32Array(E.PARTS.length + 1); for (let y = 200; y < 930; y++) for (let x = 1150; x < 1880; x++) area[E.partPixel(x, y)]++;
  E.PARTS.forEach(([name, s], i) => { const q = h.sum[i + 1] * Math.PI * E.R ** 2 / area[i + 1]; assert.ok(q > (name === 'crest' ? 0.45 : 0.6) && q < 1, `${name}${s}: Füllung ${q.toFixed(2)}`); });
});
test('Finale: eine Murmel fehlt, das Herz kommt an, der Zähler endet bei 15.000', () => {
  const sim = make('finale'); assert.equal(sim.phase, 'missing'); assert.equal(sim.count, E.N - 1); const seen = []; let seq = 0;
  while (sim.phase !== 'end' && sim.t < 120) { sim.stepOnce(); for (; seq < sim.eventSeq; seq++) seen.push(sim.events[seq % 512].type); }
  assert.equal(sim.phase, 'end'); assert.equal(sim.count, E.N); assert.ok(sim.checkInvariants().ok); const want = ['missing', 'bark', 'yawn', 'found', 'kick', 'click', 'beat', 'eyes', 'glass', 'roar', 'fire', 'win', 'roll', 'halt']; let at = -1; for (const w of want) { const i = seen.indexOf(w, at + 1); assert.ok(i > at, `${w} fehlt oder kommt zu früh`); at = i; }
});
test('Kamera: langsam und ohne Sprung', () => {
  const sim = make('finale'); sim.t = 0; sim.cam = [[-99, 1, 960, 540, 1]]; for (const [t, name, d] of [[1, 'box', 5], [4, 'spiral', 5], [12, 'dragon', 9], [24, 'jam', 5], [30, 'plug', 4.5]]) { sim.t = t; sim.go(name, d); }
  let p = sim.cameraAt(0); for (let t = 0; t < 36; t += 1 / 60) { const c = sim.cameraAt(t); assert.ok(Math.hypot(c.x - p.x, c.y - p.y) < 6 && Math.abs(c.z - p.z) < 0.02); p = c; }
});
test('Musik folgt dem Verlauf des Mischplans: vor dem Aufwachen wird es still', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'egg-dragon-')), raw = join(dir, 'still.wav'), out = join(dir, 'mix.wav'), total = 6 * 48000;
  try {
    await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '6', raw]);
    await mixBackgroundTrack({ defaultVolume: {}, background: { file: 'ed1-music.ogg', gainDb: -7, referenceMaster: 100, loopStartSec: 20 / 3, loopEndSec: 500 / 3, fadeSec: 0 } }, { input: raw, output: out, totalSamples: total, curve: [[0, 1], [3, 1], [3.5, 0], [6, 0]] });
    const peak = async (ss, t) => { const r = await run('ffmpeg', ['-hide_banner', '-ss', String(ss), '-t', String(t), '-i', out, '-af', 'volumedetect', '-f', 'null', '-']); return +/max_volume: (-?[\d.]+)/.exec(`${r.stderr ?? r}`)[1]; };
    const loud = await peak(1, 2), quiet = await peak(4, 1.5); assert.ok(loud > -45, `Musik fehlt (${loud} dB)`); assert.ok(quiet < -80, `Musik verstummt nicht (${quiet} dB)`);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
