#!/usr/bin/env node
// Egg Into a Dragon · Bildblatt (R59): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/eggdragon-frames.mjs --snaps 5,40+3,250 --out output/egg-dragon/blatt.jpg [--scale 0.5] [--cols 2] [--view all] [--time]
//   Zeiten ohne Zwischenstand (scripts/eggdragon-run.mjs --at) werden ab 0 gerechnet; 40+3 rechnet vom Stand 40 noch 3 s weiter; f+12: 12 s nach Beginn des Finales.
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany|scenarios\/eggdragon\//.test(f));
const snaps = arg('snaps', '1').split(','), scale = +arg('scale', 0.5), cols = +arg('cols', 2), out = resolve(arg('out', join(ROOT, 'output/egg-dragon/blatt.jpg'))), camera = arg('view', '') !== 'all', data = {};
for (const s of snaps) { const n = s.split('+')[0], f = join(ROOT, 'output/egg-dragon/snap', n + '.json'); if (existsSync(f)) data[n] = readFileSync(f, 'utf8'); }
const browser = await launchBrowser({ gpu: process.argv.includes('--gpu') });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) if (existsSync(join(ROOT, f))) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  // --fake: dichte Packung statt gerechneter Endlage, um das Finale vor dem ersten ganzen Lauf anzusehen
  if (process.argv.includes('--fake')) await page.evaluate(() => { const E = EBS.EggDragon, { F } = E.field(), p = []; for (let r = 0; p.length < E.N - 1 && r < 300; r++) for (let i = 0; i < 180 && p.length < E.N - 1; i++) { const x = 1150 + (i + (r % 2) / 2) * 4.3, y = 920 - r * 3.72; if (E.partAt(x, y) && F[Math.floor(y * 2) * E.GW + Math.floor(x * 2)] > E.R) p.push([x, y]); } while (p.length < E.N - 1) p.push(p[p.length - 1]); let s = ''; for (const [x, y] of p) for (const v of [Math.round(x * 32), Math.round(y * 32)]) s += String.fromCharCode(v >> 8, v & 255); E.FINAL = { data: btoa(s) }; });
  const r = await page.evaluate(({ snaps, scale, cols, camera, data }) => {
    const E = EBS.EggDragon, W = Math.round(1920 * scale), H = Math.round(1080 * scale), sheet = document.createElement('canvas'); sheet.width = cols * (W + 6); sheet.height = Math.ceil(snaps.length / cols) * (H + 6); const S = sheet.getContext('2d'), one = document.createElement('canvas'); one.width = W; one.height = H; const g = one.getContext('2d', { alpha: false }), ms = [];
    const open = (v) => (v && v.$ ? new globalThis[v.$](Uint8Array.from(atob(v.d), (c) => c.charCodeAt(0)).buffer) : Array.isArray(v) ? v.map(open) : v);
    snaps.forEach((name, n) => {
      const [a, b] = name.split('+'), fin = a === 'f', sim = new E.Simulation({ seed: 1, params: { start: fin ? 'finale' : 'all' }, world: { w: 1920, h: 1080 } }); if (data[a]) { const d = JSON.parse(data[a]); for (const [k, v] of Object.entries(d.s)) sim[k] = open(v); for (const [k, v] of Object.entries(d.m)) sim.m[k] = open(v); }
      const goal = fin ? +(b || 0) : (data[a] ? sim.t : +a) + (b ? +b : 0); while (sim.phase !== 'end' && sim.t < goal - 1e-9) sim.stepOnce(); const p = new E.Painter(sim, scale, { camera, hud: true }), draw = () => { g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); }; draw(); const t0 = performance.now(); for (let i = 0; i < 4; i++) draw(); g.getImageData(0, 0, 1, 1); ms.push(Math.round((performance.now() - t0) / 4)); S.drawImage(one, (n % cols) * (W + 6), Math.floor(n / cols) * (H + 6)); p.dispose();
    });
    return { img: sheet.toDataURL('image/jpeg', 0.9).split(',')[1], ms };
  }, { snaps, scale, cols, camera, data });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(r.img, 'base64')); console.log(out, 'ms je Bild:', r.ms.join(' '));
} finally { await browser.close(); }
