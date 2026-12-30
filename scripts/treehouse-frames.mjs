#!/usr/bin/env node
// 24 Marbles Build One Treehouse · Bildblatt (R62): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/treehouse-frames.mjs --at 3,20,45.5 [--seed 1] [--scale 0.5] [--cols 2] [--view all] [--cpu] [--out output/treehouse/blatt.jpg]
//   Statt einer Videozeit geht auch L4:12 (Level 4, 12 s nach Beginn der Welle; L4:-6 im Bau) oder twist:5, feast:8, outro:3, calm:6.
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
export const FILES = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany\/(solver|art)|scenarios\/catsdogs\/|scenarios\/treehouse\//.test(f));
const at = arg('at', '3').split(','), scale = +arg('scale', 0.5), cols = +arg('cols', 2), seed = +arg('seed', 1), out = resolve(arg('out', join(ROOT, 'output/treehouse/blatt.jpg'))), camera = arg('view', '') !== 'all';
const browser = await launchBrowser({ gpu: !process.argv.includes('--cpu') });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of FILES) { await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw new Error(`${f}: ${errors[0].stack || errors[0].message}`); }
  const r = await page.evaluate(({ at, scale, cols, seed, camera }) => {
    const T = EBS.Treehouse, W = Math.round(1920 * scale), H = Math.round(1080 * scale), G = 6, sheet = document.createElement('canvas'); sheet.width = cols * (W + G); sheet.height = Math.ceil(at.length / cols) * (H + G); const S = sheet.getContext('2d'), one = document.createElement('canvas'); one.width = W; one.height = H; const g = one.getContext('2d', { alpha: false }), ms = [];
    const reach = (sim, q) => { const [a, b] = q.split(':'); if (b === undefined) return sim.t >= +a - 1e-9; if (a[0] === 'L') return sim.phase === 'play' && sim.level.lv === +a.slice(1) && sim.level.t >= +b - 1e-9; return sim.phase === a && sim.t - sim.at >= +b - 1e-9; };
    const past = (sim, q) => { const [a, b] = q.split(':'); return (b === undefined ? sim.t > +a : a[0] === 'L' ? sim.phase !== 'play' || sim.level.lv > +a.slice(1) || (sim.level.lv === +a.slice(1) && sim.level.t > +b) : sim.t > 0 && (sim.phase !== a || sim.t - sim.at > +b)); }; let sim = null;
    at.forEach((q, n) => { if (!sim || past(sim, q)) sim = new T.Simulation({ seed, params: { start: 'all' } }); while (sim.phase !== 'end' && !reach(sim, q)) sim.stepOnce(); const p = new T.Painter(sim, scale, { camera, hud: true }), draw = () => { g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); }; draw(); const t0 = performance.now(); for (let i = 0; i < 3; i++) draw(); g.getImageData(0, 0, 1, 1); ms.push(Math.round((performance.now() - t0) / 3)); S.drawImage(one, (n % cols) * (W + G), Math.floor(n / cols) * (H + G)); });
    return { img: sheet.toDataURL('image/jpeg', 0.9).split(',')[1], ms };
  }, { at, scale, cols, seed, camera });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(r.img, 'base64')); console.log(out, 'ms je Bild:', r.ms.join(' '));
} finally { await browser.close(); }
