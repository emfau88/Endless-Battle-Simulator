#!/usr/bin/env node
// 8 Colors, 1 Cup · Bildblatt (R61): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/colorcup-frames.mjs --seed 1 --at 1,6,40 --out output/cup/blatt.jpg [--scale 0.5] [--cols 2]     Zeiten in Videosekunden, in einem Durchlauf gerechnet
//   --marks open+5,leak+4,win+2   Zeiten nach Marken des Ablaufs (letzter Stand der Marke)     --single: jedes Bild als eigene Datei
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany|scenarios\/eggdragon\/(plan|solver|art|blit)|scenarios\/colorcup\//.test(f));
const at = arg('at', '').split(',').filter(Boolean).map(Number), marks = arg('marks', '').split(',').filter(Boolean), scale = +arg('scale', 0.5), cols = +arg('cols', 2), out = resolve(arg('out', join(ROOT, 'output/cup/blatt.jpg'))), single = process.argv.includes('--single');
const browser = await launchBrowser({ gpu: process.argv.includes('--gpu') });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const r = await page.evaluate(({ at, marks, scale, seed, camera }) => {
    const C = EBS.ColorCup, W = Math.round(1920 * scale), H = Math.round(1080 * scale), one = document.createElement('canvas'); one.width = W; one.height = H; const g = one.getContext('2d', { alpha: false }), shots = [], sim = new C.Simulation({ seed, params: {}, world: { w: 1920, h: 1080 } }), p = new C.Painter(sim, scale, { camera });
    const snap = (name) => { const t0 = performance.now(); g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); g.getImageData(0, 0, 1, 1); shots.push({ name, ms: Math.round(performance.now() - t0), img: one.toDataURL('image/jpeg', 0.92).split(',')[1] }); };
    const todo = at.slice().sort((a, b) => a - b), rest = marks.map((m) => { const [k, d] = m.split('+'); const [key, nth] = k.split('#'); return { m, key, nth: +(nth || 1), d: +(d || 0), was: undefined, seen: 0 }; });
    while (sim.phase !== 'end' && (todo.length || rest.length)) { sim.stepOnce(); while (todo.length && sim.t >= todo[0] - 1e-9) snap(String(todo.shift())); for (let i = rest.length - 1; i >= 0; i--) { const q = rest[i], v = sim.marks[q.key]; if (v !== q.was) { q.was = v; q.seen++; if (q.seen === q.nth) q.due = v + q.d; } if (q.due !== undefined && sim.now >= q.due - 1e-9) { snap(q.m); rest.splice(i, 1); } } }
    return shots;
  }, { at, marks, scale, seed: +arg('seed', 1), camera: arg('view', '') !== 'all' });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); const order = (n) => { const i = marks.indexOf(n); return i < 0 ? at.indexOf(+n) : at.length + i; }; r.sort((a, b) => order(a.name) - order(b.name));
  if (single) { for (const s of r) await writeFile(out.replace(/\.jpg$/, `-${s.name.replace(/[^\w.]/g, '_')}.jpg`), Buffer.from(s.img, 'base64')); }
  else { const img = await page.evaluate(async ({ r, scale, cols }) => { const W = Math.round(1920 * scale), H = Math.round(1080 * scale), c = document.createElement('canvas'); c.width = cols * (W + 6); c.height = Math.ceil(r.length / cols) * (H + 6); const g = c.getContext('2d'); for (let i = 0; i < r.length; i++) { const m = new Image(); m.src = 'data:image/jpeg;base64,' + r[i].img; await m.decode(); g.drawImage(m, (i % cols) * (W + 6), Math.floor(i / cols) * (H + 6)); } return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }, { r, scale, cols }); await writeFile(out, Buffer.from(img, 'base64')); }
  console.log(out, r.map((s) => `${s.name}: ${s.ms} ms`).join(', '));
} finally { await browser.close(); }
