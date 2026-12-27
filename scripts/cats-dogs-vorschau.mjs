#!/usr/bin/env node
// CATS VS DOGS (R56): Vorschaubilder für das Langvideo, 1920 × 1080. Gestellte Szenen aus docs/reference/cats-dogs/,
// die Murmeln auf den Feldern sind gerechnet. Ausgabe nur nach output/ (bleibt lokal).
//   node scripts/cats-dogs-vorschau.mjs                    alle Bilder und ein Bogen nach output/cats-dogs
//   node scripts/cats-dogs-vorschau.mjs --only hook,win    nur diese
//   node scripts/cats-dogs-vorschau.mjs --ref              dazu ein kleiner Bogen nach docs/reference
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
import { FILES } from './knockout-lab.mjs';

const argv = process.argv.slice(2), arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const out = resolve(arg('out', 'output/cats-dogs')), only = arg('only', ''), ref = argv.includes('--ref');
const NAMES = { hook: '01-einschlag', frage: '02-frage', start: '03-garten', evolve: '04-piraten', event: '05-wohnzimmer', last: '06-mond', win: '07-sieg', stages: '08-alle-stufen', thumbA: '09-vorschaubild-a', thumbB: '10-vorschaubild-b' };
const EXTRA = ['src/scenarios/knockout/art.js', 'src/scenarios/knockout/levels/tugwar-art.js', 'src/scenarios/toomany/solver.js', 'src/scenarios/toomany/art.js', ...['game', 'licht', 'festungen', 'orte', 'requisiten'].map((n) => `src/scenarios/catsdogs/${n}.js`), 'docs/reference/cats-dogs/bilder.js'];
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body style="margin:0"></body></html>');
  for (const f of [...FILES.filter((f) => !EXTRA.includes(f)), ...EXTRA]) { await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw new Error(`${f}: ${errors[0].message}`); }
  await mkdir(out, { recursive: true });
  const ids = only ? only.split(',') : Object.keys(NAMES), t0 = Date.now();
  for (const id of ids) {
    const t1 = Date.now(), data = await page.evaluate((q) => { const c = window.CatsDogsVorschau.render(q); (window.done = window.done || []).push(c); return c.toDataURL('image/jpeg', 0.93).split(',')[1]; }, id);
    if (errors.length) throw errors[0]; await writeFile(join(out, `${NAMES[id]}.jpg`), Buffer.from(data, 'base64')); console.log(`${NAMES[id]}  ${Date.now() - t1} ms`);
  }
  const sheet = (w) => page.evaluate((w) => { const D = window.done, h = Math.round(w * 9 / 16), G = 12, s = document.createElement('canvas'), n = D.length > 1 ? 2 : 1; s.width = n * w + (n + 1) * G; s.height = Math.ceil(D.length / n) * (h + G) + G; const g = s.getContext('2d'); g.fillStyle = '#15101f'; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = 'high'; D.forEach((c, i) => g.drawImage(c, G + (i % n) * (w + G), G + Math.floor(i / n) * (h + G), w, h)); return s.toDataURL('image/jpeg', 0.88).split(',')[1]; }, w);
  if (!only) await writeFile(join(out, 'bogen.jpg'), Buffer.from(await sheet(960), 'base64'));
  if (ref) await writeFile(join(ROOT, 'docs/reference/cats-dogs-vorschau.jpg'), Buffer.from(await sheet(640), 'base64'));
  console.log(`${ids.length} Bilder und ein Bogen in ${out} (${Date.now() - t0} ms)${ref ? ', Bogen in docs/reference' : ''}`);
} finally { await browser.close(); }
