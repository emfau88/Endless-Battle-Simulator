#!/usr/bin/env node
// Murmel-Liga · Jagd-Rennen: Vorschau der drei Jäger (Wurm, Gewitterwolke, Schleim-Murmeln), je 16:9 und 9:16.
// Bahn, Welt und Murmeln aus dem echten Ablauf und dem echten Painter; die Jäger aus docs/reference/jagd-vorschau.js.
// Ausgabe nur nach output/ (bleibt lokal). Plan: docs/LIGA_JAGD_PLAN_2026-12-12.md
//   node scripts/jagd-vorschau.mjs                       alle sechs Bilder, drei Blätter, kleine Referenzbilder
//   node scripts/jagd-vorschau.mjs --only wurm-16x9 --opts '{"time":11,"eat":6}'
//   node scripts/jagd-vorschau.mjs --probe 16x9 --params '{"levelId":"jagd-escape"}' --seed 3 --times 6,8,10,12
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
import { FILES } from './knockout-lab.mjs';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const out = resolve(arg('out', 'output/jagd-vorschau'));
const only = arg('only'), opts = JSON.parse(arg('opts', '{}')), probe = arg('probe');
const SHEETS = [
  ['wurm', 'A · HUNGRY WORM', 'Jäger auf der Bahn: frisst, wen er erreicht; die Gefressenen sieht man im Körper'],
  ['sturm', 'B · THE STORM', 'Jäger von oben: Die Gewitterwolke sinkt, der Blitz holt die Letzte'],
  ['infektion', 'C · INFECTION', 'Gefangene werden zu Schleim-Murmeln und jagen mit; die letzte Saubere gewinnt'],
];

const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body style="margin:0;background:#000"></body></html>');
  for (const f of [...FILES, 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js', 'docs/reference/jagd-vorschau.js']) await page.addScriptTag({ path: join(ROOT, f) });
  if (errors.length) throw errors[0];
  await mkdir(out, { recursive: true });

  if (probe) {
    // Lage der Murmeln zu mehreren Zeitpunkten (zum Aussuchen) und ein Bilderbogen ohne Jäger
    const params = JSON.parse(arg('params', '{}')), seed = Number(arg('seed', 1)), times = arg('times', '4,8,12').split(',').map(Number);
    const data = await page.evaluate(({ probe, params, seed, times }) => {
      const info = times.map((t) => window.JagdVorschau.probe(probe, params, seed, t));
      const world = probe === '9x16' ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 }, sc = probe === '9x16' ? 0.3 : 0.4;
      const fw = Math.round(world.w * sc), fh = Math.round(world.h * sc), sheet = document.createElement('canvas');
      sheet.width = times.length * (fw + 8) + 8; sheet.height = fh + 40;
      const sg = sheet.getContext('2d'); sg.fillStyle = '#111'; sg.fillRect(0, 0, sheet.width, sheet.height);
      const sim = new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed, params: { mode: 'level', intro: 'off', slowmo: 'on', cam: 'ride', ...params }, world });
      const P = new EBS.KnockoutRender.LevelPainter(sim, sc), frame = document.createElement('canvas'); frame.width = fw; frame.height = fh;
      const fg = frame.getContext('2d');
      times.forEach((t, i) => {
        while (sim.t < t - 1e-9) sim.stepOnce();
        fg.setTransform(sc, 0, 0, sc, 0, 0); P.paint(fg);
        sg.drawImage(frame, 8 + i * (fw + 8), 32); sg.fillStyle = '#ddd'; sg.font = '600 16px Arial'; sg.fillText(`t ${t} s`, 12 + i * (fw + 8), 22);
      });
      return { info, img: sheet.toDataURL('image/jpeg', 0.85).split(',')[1] };
    }, { probe, params, seed, times });
    if (errors.length) throw errors[0];
    const file = join(out, `probe-${probe}-${(params.levelId || 'x')}-s${seed}.jpg`);
    await writeFile(file, Buffer.from(data.img, 'base64'));
    for (const q of data.info) console.log(JSON.stringify(q));
    console.log(file);
  } else {
    const names = only ? [only] : SHEETS.flatMap(([id]) => [`${id}-16x9`, `${id}-9x16`]);
    const files = await page.evaluate(({ names, opts, sheets, all }) => {
      const JV = window.JagdVorschau, files = {}, cv = {};
      for (const n of names) { cv[n] = JV.render(n, opts[n] || (names.length === 1 ? opts : {})); files[`${n}.png`] = cv[n].toDataURL('image/png').split(',')[1]; }
      if (!all) return files;
      // Blatt je Jäger: links 16:9 (langes Video), rechts 9:16 (Short), gleiche Höhe
      const GAP = 18, HEAD = 74, LH = 720, LW = 1280, PW = 405;
      for (const [id, title, sub] of sheets) {
        const c = document.createElement('canvas'); c.width = GAP * 3 + LW + PW; c.height = HEAD + LH + GAP;
        const g = c.getContext('2d'); g.fillStyle = '#0f1418'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
        g.drawImage(cv[`${id}-16x9`], GAP, HEAD, LW, LH); g.drawImage(cv[`${id}-9x16`], GAP * 2 + LW, HEAD, PW, LH);
        g.fillStyle = '#edf1e5'; g.font = '700 26px "Segoe UI", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(`Jagd-Rennen · ${title}`, GAP, 28);
        g.fillStyle = '#9caeb6'; g.font = '600 17px "Segoe UI", Arial, sans-serif';
        g.fillText(`${sub} · links langes Video 16:9, rechts Short 9:16 · Vorschau: echte Bahn und Murmeln, Jäger gestellt`, GAP, 56);
        files[`blatt-${id}.jpg`] = c.toDataURL('image/jpeg', 0.9).split(',')[1];
        // Kleine Referenzbilder für docs/reference/
        for (const [fmt, w, h] of [['16x9', 960, 540], ['9x16', 540, 960]]) {
          const s = document.createElement('canvas'); s.width = w; s.height = h;
          const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cv[`${id}-${fmt}`], 0, 0, w, h);
          files[`jagd-${id}-${fmt}.jpg`] = s.toDataURL('image/jpeg', 0.84).split(',')[1];
        }
      }
      return files;
    }, { names, opts, sheets: SHEETS, all: !only });
    if (errors.length) throw errors[0];
    for (const [name, data] of Object.entries(files)) await writeFile(join(out, name), Buffer.from(data, 'base64'));
    console.log(`${Object.keys(files).length} Dateien in ${out}`);
  }
} finally { await browser.close(); }
