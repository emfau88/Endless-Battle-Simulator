#!/usr/bin/env node
// How Many Is Too Many · Bildblatt (R53): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/toomany-frames.mjs --chapter bridge --seed 1 --times 2,20,50 [--scale 0.5] [--cols 2] --out output/toomany/x.jpg
//   Mehrere Tests in einem Browser: --jobs "bridge:2,20;boat:30,50"; Zeiten mit b+1.5 zählen ab dem Bruch.
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany/.test(f));
const jobs = arg('jobs', `${arg('chapter', 'bridge')}:${arg('times', '2,20,40')}`).split(';').map((j) => { const [chapter, t] = j.split(':'); return { chapter, times: t.split(',') }; }), scale = +arg('scale', 0.5), cols = +arg('cols', 2), seed = +arg('seed', 0), out = resolve(arg('out', 'output/toomany/bogen.jpg'));
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const img = await page.evaluate(({ jobs, scale, cols, seed }) => {
    const T = EBS.TooMany, W = Math.round(1920 * scale), H = Math.round(1080 * scale), n = jobs.reduce((a, j) => a + j.times.length, 0), sheet = document.createElement('canvas'); sheet.width = cols * (W + 6); sheet.height = Math.ceil(n / cols) * (H + 6); const sg = sheet.getContext('2d'), f = document.createElement('canvas'); f.width = W; f.height = H; const g = f.getContext('2d'); let k = 0;
    for (const j of jobs) {
      const sim = new T.Simulation({ seed: 1, params: { chapter: j.chapter, script: seed ? Array(6).fill(seed) : T.SCRIPT }, world: { w: 1920, h: 1080 } }); if (j.chapter === 'intro' || j.chapter === 'outro') { sim.plan = [{ kind: j.chapter }]; sim.at = -1; sim.phase = 'run'; sim.results = T.order().map((d, i) => ({ id: d.id, n: [189, 314, 119, 43, 1140, 1758][i], letter: [1, 2, 0, 2, 0, 1][i] })); sim.nextPart(); if (j.chapter === 'outro') sim.results = T.order().map((d, i) => ({ id: d.id, n: [189, 314, 119, 43, 1140, 1758][i], letter: [1, 2, 0, 2, 0, 1][i] })); }
      const p = new T.Painter(sim, scale); for (const s of j.times) { const rel = s[0] === 'b' ? +s.slice(2) : null; while (sim.phase !== 'end' && (rel === null ? sim.t < +s - 1e-9 : sim.run.broke < 0 || sim.run.u < sim.run.broke + rel) && sim.t < 200) sim.stepOnce(); g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); sg.drawImage(f, (k % cols) * (W + 6), Math.floor(k / cols) * (H + 6)); k++; } p.dispose();
    }
    return sheet.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, { jobs, scale, cols, seed });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(img, 'base64')); console.log(out);
} finally { await browser.close(); }
