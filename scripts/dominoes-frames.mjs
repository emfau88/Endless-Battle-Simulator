#!/usr/bin/env node
// 1 Marble vs 1,000 Dominoes · Bildblatt (R66): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/dominoes-frames.mjs --at 0,3,9.5 --seed 1 --out output/dominoes/blatt.jpg [--scale 0.4] [--cols 5] [--guides] [--soft]   --guides zeigt, was YouTube verdeckt
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; }, FILES = ['vendor/three.min.js', 'src/core.js', 'src/canvas-scene.js', 'src/scenarios/dominoes/episode.js', 'src/scenarios/dominoes/renderer.js'];
const at = arg('at', '0').split(',').map(Number), scale = +arg('scale', 0.4), cols = +arg('cols', 5), seed = +arg('seed', 1), out = resolve(arg('out', join(ROOT, 'output/dominoes/blatt.jpg'))), guides = process.argv.includes('--guides');
const browser = await launchBrowser({ gpu: !process.argv.includes('--soft') });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of FILES) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const r = await page.evaluate(({ at, scale, cols, guides, seed }) => {
    const O = EBS.Dominoes, W = Math.round(1080 * scale), Q = Math.round(1920 * scale), sheet = document.createElement('canvas'); sheet.width = cols * (W + 6); sheet.height = Math.ceil(at.length / cols) * (Q + 6); const S = sheet.getContext('2d'), one = document.createElement('canvas'); one.width = W; one.height = Q; const g = one.getContext('2d'), sim = new O.Simulation({ seed, params: {}, world: { w: 1080, h: 1920 } }), p = new O.Painter(sim, scale), ms = [];
    at.forEach((t, n) => { sim.t = t; const draw = () => { g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); }; draw(); const t0 = performance.now(); draw(); g.getImageData(0, 0, 1, 1); ms.push(Math.round(performance.now() - t0)); if (guides) { g.fillStyle = 'rgba(255,0,0,.18)'; g.fillRect(0, 1920 - 380, 1080, 380); g.fillRect(1080 - 130, 900, 130, 640); g.fillRect(0, 0, 1080, 180); }
      const x = (n % cols) * (W + 6), y = Math.floor(n / cols) * (Q + 6); S.drawImage(one, x, y); S.fillStyle = 'rgba(0,0,0,.6)'; S.fillRect(x, y, 64, 20); S.fillStyle = '#fff'; S.font = '14px Arial'; S.fillText(t.toFixed(2), x + 5, y + 15); });
    return { img: sheet.toDataURL('image/jpeg', 0.92).split(',')[1], ms };
  }, { at, scale, cols, guides, seed });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(r.img, 'base64')); console.log(out, 'ms je Bild:', r.ms.join(' '));
} finally { await browser.close(); }
