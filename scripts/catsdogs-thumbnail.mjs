#!/usr/bin/env node
// Cats vs Dogs · YouTube-Vorschaubilder (R56): Strahlenkampf auf dem Mond mit den Figuren, Brettern und Kulissen des Videos.
// Näher herangeholt als im Video, sonst nichts erfunden. Ausgabe nur nach output/ (bleibt lokal).
//   node scripts/catsdogs-thumbnail.mjs [--only a|b]     a: nur Kampf, b: mit den Murmelbrettern darüber
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const i0 = process.argv.indexOf('--only'), only = i0 >= 0 ? process.argv[i0 + 1] : '';
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|toomany\/|scenarios\/catsdogs/.test(f));
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); page.on('console', (m) => { if (m.type() === 'error') errors.push(new Error(m.text())); });
  await page.setContent('<!doctype html><html><body></body></html>'); // Nur fürs Vorschaubild: Köpfe in den Raumschiffen höher und gleich groß (Mund sichtbar), Leuchten schwächer. Das Video bleibt unberührt.
  const PATCH = { 'festungen.js': [['champ(g, dog, 0, -206, cr * 0.88, C)', 'champ(g, dog, 0, -232, dog ? 80 : 82, C)']], 'licht.js': [['g.globalAlpha = 0.45; g.drawImage(E.b1', 'g.globalAlpha = 0.26; g.drawImage(E.b1'], ['g.globalAlpha = 0.55; g.drawImage(E.b2', 'g.globalAlpha = 0.3; g.drawImage(E.b2']] };
  for (const f of files) { let src = readFileSync(join(ROOT, f), 'utf8'); if (f.includes('catsdogs/')) for (const [a, b] of PATCH[f.split('/').pop()] || []) { if (!src.includes(a)) throw new Error('Stelle nicht gefunden: ' + a); src = src.replace(a, b); } await page.addScriptTag({ content: src }); } if (errors.length) throw errors[0];
  await mkdir(join(ROOT, 'output/cats-dogs'), { recursive: true });
  for (const id of only ? [only] : ['a', 'b']) {
    const img = await page.evaluate((id) => {
      const X = EBS.CatsDogs, D = X.Draw, { W, HH, TAU, at, add, glow, big, text, shape, ell, lin, rad, crit, CATS, DOGS, BEAN, BISCUIT, LIGHT, WORLDS, H } = D, L = LIGHT.moon, boards = id === 'b';
      EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); const c = Object.assign(document.createElement('canvas'), { width: W, height: HH }), g = c.getContext('2d', { alpha: false }); D.begin(1); D.Troop.L = L;
      // Mond, etwas herangeholt, Erde hinter dem Einschlag
      g.save(); g.translate(960, 1080); g.scale(1.16, 1.16); g.translate(-1080, -1080); WORLDS.moon[0](g); g.restore(); D.begin(1);
      const cx = 960, cy = boards ? 712 : 600, K = boards ? 1.95 : 2.2, y = boards ? 1032 : 985, xs = boards ? [244, 1676] : [285, 1635];
      D.rays(g, cx, cy, 1150, 'rgba(255,236,190,0.30)', 18, 0.12); glow(g, cx, cy, 560, '#ff9a4a', 0.2);
      // Zwei Raumschiffe, gleich groß im Bild (der kleinere Hund bekommt mehr Maß)
      const ship = (dog, x) => D.fort(g, x, dog, 6, { y, k: K, mood: '', mouth: 'grit', look: [0.9, 0.05], rot: dog ? 0.05 : -0.05, L, calm: true }); ship(false, xs[0]); ship(true, xs[1]);
      // Strahlen bis zur Mitte, dazwischen der Einschlag
      const tip = (dog) => { const k = K, d = dog ? -1 : 1; return [xs[+dog] + d * k * 206, y - k * 172]; }, b0 = tip(false), b1 = tip(true); D.beam(g, b0[0], b0[1], cx - 40, cy, '#ff7a14', 42); D.beam(g, b1[0], b1[1], cx + 40, cy, '#1f8cff', 42);
      D.boom(g, cx, cy, boards ? 102 : 120, 4); D.sparks(g, cx, cy, 150, 400, 24, '#ffe6a0', 7);
      // Zwei Heere laufen aufeinander zu, die hinteren zuerst
      const list = []; const troop = (dog, x, ty, r, i, o = {}) => list.push([ty, () => D.trooper(g, { x, y: ty, dog, lv: 6, i, r, L, ...o })]);
      const P = boards ? [[612, 985, 58, 0, 40], [500, 1052, 66, 1, 0], [735, 1056, 70, 2, 26], [372, 1000, 54, 3, 0], [848, 1000, 56, 1, 0]] : [[640, 975, 62, 0, 46], [505, 1050, 72, 1, 0], [765, 1056, 78, 2, 30], [385, 985, 56, 3, 0], [862, 985, 60, 1, 0]];
      for (const [x, ty, r, i, hop] of P) for (const dog of [false, true]) troop(dog, dog ? W - x : x, ty, r, i, { hop: dog ? hop * 0.7 : hop, rot: 0.06 * (i % 2 ? 1 : -1), mouth: i % 2 ? 'open' : 'grit' });
      list.sort((p, q) => p[0] - q[0]).forEach((q) => q[1]());
      if (boards) {
        // Die Bretter des Videos: untere Hälfte mit den Fächern, zwei Murmeln je Seite, ein Treffer leuchtet
        g.save(); g.translate(0, -122); for (const dog of [false, true]) { D.boardBack(g, dog, 'moon', [dog ? 'bomb' : 't5']); const balls = dog ? [[1180, 210, 0], [1490, 262, 2]] : [[330, 232, 2], [690, 190, 1]]; for (const [x, by, i] of balls) D.lit(g, x - 150, by - 150, 300, 300, (q) => crit(q, { x, y: by, r: 58, M: (dog ? DOGS : CATS)[i], dog, id: i * 3 + dog, look: [0, 0.5], mouth: 'open', t: 0.8 }), { top: 'rgba(255,255,240,0.5)', low: 'rgba(40,8,80,0.36)' }); D.boardFront(g, dog, 'moon', [dog ? 'bomb' : 't5']); } g.restore();
      }
      D.finish(g, { vig: 0.3, warm: 'rgba(255,150,60,0.36)', cool: 'rgba(60,120,255,0.36)' });
      if (boards) big(g, 'PICK A SIDE!', 960, 402, 176, { a: '#ffffff', b: '#ffd23a', max: 1130, rot: -0.02 }); else big(g, 'PICK A SIDE!', 960, 132, 206, { a: '#ffffff', b: '#ffd23a', max: 1500, rot: -0.015 });
      return c.toDataURL('image/jpeg', 0.94).split(',')[1];
    }, id);
    if (errors.length) throw errors[0]; await writeFile(join(ROOT, `output/cats-dogs/thumbnail-kampf-${id}.jpg`), Buffer.from(img, 'base64')); console.log(`output/cats-dogs/thumbnail-kampf-${id}.jpg`);
  }
} finally { await browser.close(); }
