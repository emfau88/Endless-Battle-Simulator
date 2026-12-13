#!/usr/bin/env node
// Murmel-Liga · Jagd-Rennen: Vorschau der drei neuen Bühnen (Papier brennt, Lava steigt, Arena von oben), je 9:16.
// Murmeln aus der echten Zeichnung und dem Kader der Liga; alles andere ist für das Bild gestellt
// (docs/reference/buehnen-vorschau.js). Ausgabe nur nach output/ (bleibt lokal).
// Plan: docs/LIGA_JAGD_PLAN_2026-12-12.md, Abschnitt 13
//   node scripts/buehnen-vorschau.mjs                 drei Bilder und ein Bogen nach output/buehnen-vorschau
//   node scripts/buehnen-vorschau.mjs --only paper    nur eine Bühne (paper, lava, arena)
//   node scripts/buehnen-vorschau.mjs --ref           dazu kleine Referenzbilder nach docs/reference
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
import { FILES } from './knockout-lab.mjs';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const out = resolve(arg('out', 'output/buehnen-vorschau')), names = arg('only', 'paper,lava,arena').split(','), ref = argv.includes('--ref');
const TITLES = {
  paper: ['1 · THE MAP IS BURNING', 'ein Blatt Papier brennt ab, alles auf einem Bild', 'papier'],
  lava: ['2 · THE LAVA IS RISING', 'Flucht nach oben, Neon statt Natur', 'lava'],
  arena: ['3 · SNAKE PIT', 'Blick von oben, eine Schlange jagt, keine Rampen', 'arena'],
};
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body style="margin:0;background:#000"></body></html>');
  for (const f of [...FILES, 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js', 'docs/reference/buehnen-vorschau.js']) await page.addScriptTag({ path: join(ROOT, f) });
  if (errors.length) throw errors[0];
  const files = await page.evaluate(({ names, TITLES }) => {
    const res = { out: {}, ref: {} }, cs = names.map((n) => [n, window.BuehnenVorschau[n]()]);
    const GAP = 20, HEAD = 96, w = 540, h = 960, s = document.createElement('canvas');
    s.width = GAP + cs.length * (w + GAP); s.height = HEAD + h + GAP;
    const g = s.getContext('2d'); g.fillStyle = '#0f1418'; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = 'high'; g.textBaseline = 'middle';
    cs.forEach(([n, c], i) => {
      res.out[`buehne-${TITLES[n][2]}.png`] = c.toDataURL('image/png').split(',')[1];
      const k = document.createElement('canvas'); k.width = w; k.height = h; const q = k.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, w, h);
      res.ref[`buehne-${TITLES[n][2]}.jpg`] = k.toDataURL('image/jpeg', 0.86).split(',')[1];
      const x = GAP + i * (w + GAP);
      g.fillStyle = '#edf1e5'; g.font = '700 28px "Segoe UI", Arial, sans-serif'; g.fillText(TITLES[n][0], x, 34);
      g.fillStyle = '#9caeb6'; g.font = '600 19px "Segoe UI", Arial, sans-serif'; g.fillText(TITLES[n][1], x, 68);
      g.drawImage(c, x, HEAD, w, h);
    });
    res.out['blatt-buehnen.jpg'] = s.toDataURL('image/jpeg', 0.92).split(',')[1];
    return res;
  }, { names, TITLES });
  if (errors.length) throw errors[0];
  await mkdir(out, { recursive: true });
  for (const [name, data] of Object.entries(files.out)) await writeFile(join(out, name), Buffer.from(data, 'base64'));
  if (ref) for (const [name, data] of Object.entries(files.ref)) await writeFile(join(ROOT, 'docs/reference', name), Buffer.from(data, 'base64'));
  console.log(`${Object.keys(files.out).length} Dateien in ${out}${ref ? `, ${Object.keys(files.ref).length} Referenzbilder in docs/reference` : ''}`);
} finally { await browser.close(); }
