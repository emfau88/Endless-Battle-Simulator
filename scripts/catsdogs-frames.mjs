#!/usr/bin/env node
// Cats vs Dogs · Bildblatt (R56): Einzelbilder in Chromium mit dem echten Painter, Ausgabe nur nach output/.
//   node scripts/catsdogs-frames.mjs --seed 7 --times 3,46,evo+1.5,atk:2+1.1 [--start all] [--scale 0.5] [--cols 2] --out output/cats-dogs/x.jpg
// Zeiten: Sekunden im Video oder Meldung+Versatz: laser, squirrel, vacuum, burp, storm, duel, last, over, place:room, place:moon,
// evo:<Stufe>, atk:<Stufe>, win. --gpu nutzt die Grafikkarte, --bench misst zusätzlich die Malzeit von 60 Folgebildern je Stelle.
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|toomany\/|scenarios\/catsdogs/.test(f));
const times = arg('times', '3,20').split(','), scale = +arg('scale', 0.5), cols = +arg('cols', 2), seed = +arg('seed', 1), start = arg('start', 'all'), bench = process.argv.includes('--bench'), out = resolve(arg('out', 'output/cats-dogs/bogen.jpg'));
const browser = await launchBrowser({ gpu: process.argv.includes('--gpu') });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const r = await page.evaluate(({ times, scale, cols, seed, start, bench }) => {
    const X = EBS.CatsDogs, W = Math.round(1920 * scale), H = Math.round(1080 * scale), sheet = document.createElement('canvas'); sheet.width = cols * (W + 6); sheet.height = Math.ceil(times.length / cols) * (H + 6);
    const sg = sheet.getContext('2d'), f = document.createElement('canvas'); f.width = W; f.height = H; const g = f.getContext('2d', { alpha: false }), log = [];
    // Erst den ganzen Lauf merken (Zeit je Meldung), dann alle Bilder in zeitlicher Folge malen
    const find = {}, S0 = new X.Simulation({ seed, params: { start } }), set = (k, t) => { if (find[k] === undefined) find[k] = t; }; let seen = 0;
    while (S0.phase !== 'end' && S0.phase !== 'win') { S0.stepOnce(); if (S0.phase !== 'run') continue; const G = S0.game, off = S0.t - G.t; if (G.over) set('over', G.over.t + off); for (const n of G.notes) if (n.t >= seen) { set(n.k === 'evo' ? 'evo:' + n.lv : n.k === 'place' ? 'place:' + n.w : n.k === 'atk' ? 'atk:' + (n.lv || G.sides[n.s].lv) : n.k, n.t + off); } for (const S of G.sides) if (S.atk) set('atk:' + S.atk.lv, S.atk.t + off); } set('win', S0.t);
    const list = times.map((s, i) => { const m = /^([a-z:0-9]*?)\+([\d.]+)$/.exec(s), t = m ? find[m[1]] + +m[2] : +s; if (!Number.isFinite(t)) throw new Error('Unbekannte Stelle: ' + s); return { s, i, t }; }).sort((a, b) => a.t - b.t);
    const sim = new X.Simulation({ seed, params: { start } }), p = new X.Painter(sim, scale), paint = () => { g.setTransform(scale, 0, 0, scale, 0, 0); p.paint(g); };
    for (const q of list) { while (sim.phase !== 'end' && sim.t < q.t - 1e-9) sim.stepOnce(); const t0 = performance.now(); paint(); g.getImageData(0, 0, 1, 1); const first = performance.now() - t0; sg.drawImage(f, (q.i % cols) * (W + 6), Math.floor(q.i / cols) * (H + 6)); let avg = 0, max = 0; if (bench) { for (let k = 0; k < 60; k++) { sim.stepOnce(); const a = performance.now(); paint(); g.getImageData(0, 0, 1, 1); const d = performance.now() - a; avg += d / 60; max = Math.max(max, d); } } log.push(`${q.s} = ${q.t.toFixed(2)} s, erstes Bild ${first.toFixed(0)} ms` + (bench ? `, danach ${avg.toFixed(0)} ms im Mittel, höchstens ${max.toFixed(0)} ms` : '')); }
    return { img: sheet.toDataURL('image/jpeg', 0.9).split(',')[1], log, find, winner: S0.game.winner, end: S0.t };
  }, { times, scale, cols, seed, start, bench });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(r.img, 'base64')); console.log(r.log.join('\n')); console.log(JSON.stringify(r.find), 'Sieger', r.winner, 'Siegerbild ab', r.end.toFixed(1)); console.log(out);
} finally { await browser.close(); }
