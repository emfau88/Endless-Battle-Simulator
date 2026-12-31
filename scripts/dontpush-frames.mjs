#!/usr/bin/env node
// Don't Push It, CHONK! · Bildblatt (R65): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/dontpush-frames.mjs --at 0,3,9.5 --seed 1 --out output/dontpush/blatt.jpg [--scale 0.4] [--cols 5] [--guides]   --guides zeigt, was YouTube verdeckt
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany|scenarios\/dontpush\//.test(f));
const at = arg('at', '0').split(',').map(Number).sort((a, b) => a - b), scale = +arg('scale', 0.4), cols = +arg('cols', 5), seed = +arg('seed', 1), out = resolve(arg('out', join(ROOT, 'output/dontpush/blatt.jpg'))), guides = process.argv.includes('--guides');
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const r = await page.evaluate(({ at, scale, cols, guides, seed }) => {
    const O = EBS.DontPush, W = Math.round(1080 * scale), Q = Math.round(1920 * scale), sheet = document.createElement('canvas'); sheet.width = cols * (W + 6); sheet.height = Math.ceil(at.length / cols) * (Q + 6); const S = sheet.getContext('2d'), one = document.createElement('canvas'); one.width = W; one.height = Q; const g = one.getContext('2d', { alpha: false }), ms = [], sim = new O.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } }), p = new O.Painter(sim, scale, {});
    at.forEach((t, n) => { while (sim.phase !== 'end' && sim.t < t - 1e-9) sim.stepOnce(); const draw = () => { g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); }; draw(); const t0 = performance.now(); draw(); draw(); g.getImageData(0, 0, 1, 1); ms.push(Math.round((performance.now() - t0) / 2)); if (guides) { g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = 'rgba(255,0,60,0.25)'; g.fillRect(0, 1540, 1080, 380); g.fillRect(950, 900, 130, 640); g.fillRect(0, 0, 1080, 130); } S.drawImage(one, (n % cols) * (W + 6), Math.floor(n / cols) * (Q + 6)); });
    return { img: sheet.toDataURL('image/jpeg', 0.92).split(',')[1], ms };
  }, { at, scale, cols, guides, seed });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(r.img, 'base64')); console.log(out, 'ms je Bild:', r.ms.join(' '));
} finally { await browser.close(); }
