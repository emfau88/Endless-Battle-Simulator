#!/usr/bin/env node
// 8 Colors, 1 Cup · Vorschaubilder (R61): Becher aus einem echten Lauf groß in der Mitte, acht Kapitäne am Rand. Ausgabe nur nach output/.
//   node scripts/colorcup-thumbnail.mjs --only a|b --out output/cup/thumb-a.jpg     a: fast voller Becher, „PICK ONE!“ · b: Leck, „OH NO!“
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; }, only = arg('only', 'a'), out = resolve(arg('out', join(ROOT, `output/cup/thumb-${only}.jpg`)));
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany|scenarios\/eggdragon\/(plan|solver|art|blit)|scenarios\/colorcup\//.test(f));
const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); await page.setContent('<!doctype html><html><body></body></html>'); for (const f of files) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const img = await page.evaluate(({ only, seed }) => {
    const C = EBS.ColorCup, R = C.Art, { A, COL } = R, { H, text, mix } = A, TAU = Math.PI * 2, leak = only === 'b', sim = new C.Simulation({ seed, params: {}, world: { w: 1920, h: 1080 } }), S = 2 / 3, big = document.createElement('canvas'); big.width = 1920; big.height = 1080;
    while (sim.phase !== 'end' && !(leak ? sim.marks.pop && sim.now > sim.marks.pop + 2.1 : sim.hidden && sim.total > 2650)) sim.stepOnce();
    const g = big.getContext('2d', { alpha: false }), P = new C.Painter(sim, 1, {}), z = 1.7, X = 960, Y = 1080 - 540 / z; P.module = P.ticker = P.cat = P.pip = () => {}; P.flat = false;
    g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-X, -Y); P.machine(g); g.restore();
    // Licht hinter der Schrift, dann große fallende Murmeln in Strömen
    const q = g.createRadialGradient(960, 190, 40, 960, 190, leak ? 700 : 520); q.addColorStop(0, leak ? 'rgba(255,70,100,0.42)' : 'rgba(255,214,60,0.3)'); q.addColorStop(1, 'rgba(255,214,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 1920, 1080);
    const ball = (x, y, r, c) => { const w = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); w.addColorStop(0, mix(COL[c], '#ffffff', 0.75)); w.addColorStop(0.45, COL[c]); w.addColorStop(1, mix(COL[c], '#170c30', 0.5)); g.fillStyle = '#170c30'; g.beginPath(); g.arc(x, y, r + 2.5, 0, TAU); g.fill(); g.fillStyle = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    if (!leak) for (let c = 0; c < 8; c++) for (let i = 0; i < 26; i++) { const p = (i + H(i, c)) / 26, x0 = 330 + c * 180, x1 = 960 + (c - 3.5) * 62; ball(x0 + (x1 - x0) * p + 74 * (H(i, c + 20) - 0.5), -20 + 440 * p, 12 + 7 * H(i, c + 40), c); }
    else for (let i = 0; i < 70; i++) { const p = H(i, 3), x = 470 - 330 * p + 50 * (H(i, 4) - 0.5), y = 800 + 40 * p + 240 * p * p + 44 * (H(i, 5) - 0.5); ball(x, y, 11 + 6 * H(i, 6), Math.floor(H(i, 7) * 8)); }
    // Kapitäne: je vier an den Seiten; unten rechts bleibt Platz für die Laufzeit
    const L = leak ? [[150, 170, 118], [360, 330, 100], [130, 470, 112], [1770, 170, 118], [1560, 330, 100], [1790, 460, 112], [1600, 640, 104], [1780, 770, 108]] : [[150, 175, 122], [345, 420, 112], [130, 640, 122], [340, 880, 116], [1770, 175, 122], [1575, 420, 112], [1790, 640, 122], [1580, 880, 116]], order = [0, 2, 5, 3, 7, 1, 6, 4];
    L.forEach(([x, y, r], k) => { const c = order[k]; g.fillStyle = 'rgba(10,4,28,0.45)'; g.beginPath(); g.ellipse(x + 8, y + 14, r * 1.06, r * 1.06, 0, 0, TAU); g.fill(); R.captain(g, c, x, y, r, 0.2, { mood: leak ? 'fear' : 'happy', mouth: 0.8, look: [x < 960 ? 0.8 : -0.8, 0.3], rot: (x < 960 ? 1 : -1) * 0.1 }); });
    { const t = g.createLinearGradient(0, 984, 0, 1080); t.addColorStop(0, '#c97a4a'); t.addColorStop(0.5, '#8c4632'); t.addColorStop(1, '#5e2a2e'); g.fillStyle = '#170c30'; g.fillRect(0, 974, 1920, 10); g.fillStyle = t; g.fillRect(0, 984, 1920, 96); g.fillStyle = 'rgba(255,230,190,0.55)'; g.fillRect(0, 984, 1920, 6); }
    text(g, leak ? 'OH NO!' : 'PICK ONE!', 960, 170, leak ? 300 : 250, { lw: 62, col: leak ? '#ff6478' : '#ffe14a', max: 1150, rot: -0.03 });
    const c = document.createElement('canvas'); c.width = 1920 * S; c.height = 1080 * S; const h = c.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(big, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.93).split(',')[1];
  }, { only, seed: +arg('seed', 2) });
  if (errors.length) throw errors[0]; await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(img, 'base64')); console.log(out);
} finally { await browser.close(); }
