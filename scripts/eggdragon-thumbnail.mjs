#!/usr/bin/env node
// Egg Into a Dragon · YouTube-Vorschaubilder (R59) aus der gerechneten Endlage, Ausgabe nur nach output/.
//   node scripts/eggdragon-thumbnail.mjs            braucht output/egg-dragon/snap/5.json (scripts/eggdragon-run.mjs --at 5)
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
const files = [...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(src\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /src\/core\.js|canvas-scene|scenarios\/knockout\/|scenarios\/toomany|scenarios\/eggdragon\//.test(f));
const snap = readFileSync(join(ROOT, 'output/egg-dragon/snap/5.json'), 'utf8'), browser = await launchBrowser({ gpu: true });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e)); await page.setContent('<!doctype html><html><body></body></html>');
  for (const f of files) if (existsSync(join(ROOT, f))) await page.addScriptTag({ path: join(ROOT, f) }); if (errors.length) throw errors[0];
  const out = await page.evaluate((snap) => {
    const E = EBS.EggDragon, A = EBS.TooMany.Art, INK = '#150c2e', TAU = Math.PI * 2, { EGG, DR } = E, cnv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const open = (v) => (v && v.$ ? new globalThis[v.$](Uint8Array.from(atob(v.d), (c) => c.charCodeAt(0)).buffer) : Array.isArray(v) ? v.map(open) : v);
    const make = (start) => new E.Simulation({ seed: 1, params: { start }, world: { w: 1920, h: 1080 } }), sim = make('all'), d = JSON.parse(snap); for (const [k, v] of Object.entries(d.s)) sim[k] = open(v); for (const [k, v] of Object.entries(d.m)) sim.m[k] = open(v); while (sim.t < 8.5) sim.stepOnce();
    const eggC = cnv(3840, 2160), eg = eggC.getContext('2d'); eg.scale(2, 2); new E.Painter(sim, 2, { camera: false, hud: false }).paint(eg);
    const painter = new E.Painter(make('finale'), 2, { camera: false, hud: false });
    const back = (g, x, y) => { const q = g.createRadialGradient(x, y, 60, x, y, 1250); q.addColorStop(0, '#ffcf8a'); q.addColorStop(0.28, '#e9669b'); q.addColorStop(0.62, '#5b2a94'); q.addColorStop(1, '#1b1040'); g.fillStyle = q; g.fillRect(0, 0, 1920, 1080); g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,240,200,0.10)'; for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(0, 0); g.lineTo(1900, -150); g.lineTo(1900, 150); g.fill(); } g.restore(); };
    const egg = (g, x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.translate(-EGG.x, -EGG.y); g.beginPath(); E.eggPath(g); g.lineWidth = 46; g.strokeStyle = INK; g.stroke(); g.lineWidth = 24; g.strokeStyle = '#ffffff'; g.stroke(); g.save(); g.clip(); g.filter = 'saturate(2.1) brightness(1.25)'; g.drawImage(eggC, 0, 0, 1920, 1080); g.filter = 'none'; g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, 700, 800); g.restore(); g.restore(); };
    // Drache allein auf eigener Fläche, mit weißem Rand davor ausgestanzt
    const dragon = (g, x, y, s, time) => { const c = cnv(1920, 1080), h = c.getContext('2d'), k = s; h.translate(x, y); h.scale(k, k); h.translate(-DR.x, -560); const w = { eyes: 0, glass: 0.2, roar: time - 0.7, fire: time + 5 }; const gco = h.fillRect; h.fillRect = () => {}; painter.awake(h, 'home', time, w); h.fillRect = gco;
      const m = cnv(1920, 1080), q = m.getContext('2d'); for (let i = 0; i < 40; i++) q.drawImage(c, 13 * Math.cos(i / 40 * TAU), 13 * Math.sin(i / 40 * TAU)); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffffff'; q.fillRect(0, 0, 1920, 1080); g.save(); g.shadowColor = 'rgba(20,8,46,0.75)'; g.shadowBlur = 46; g.drawImage(m, 0, 0); g.restore(); g.drawImage(c, 0, 0); };
    const text = (g, s, x, y, size, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.26; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
    const arrow = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-120, -38); g.lineTo(20, -38); g.lineTo(20, -98); g.lineTo(140, 0); g.lineTo(20, 98); g.lineTo(20, 38); g.lineTo(-120, 38); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 44; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffd84a'; g.fill(); g.restore(); };
    const res = {}, shot = (name, f) => { const c = cnv(1920, 1080), g = c.getContext('2d'); f(g); res[name] = c.toDataURL('image/jpeg', 0.92).split(',')[1]; };
    shot('a', (g) => { back(g, 1290, 520); egg(g, 385, 500, 1.36, -0.06); dragon(g, 1330, 545, 1.36, 3.05); arrow(g, 800, 560, 1.15); text(g, '15,000', 420, 905, 236, '#ffe14d', -0.04); });
    shot('b', (g) => { back(g, 1180, 520); dragon(g, 1290, 900, 2.15, 3.05); egg(g, 270, 780, 0.72, -0.1); text(g, '15,000', 420, 190, 250, '#ffe14d', -0.04); text(g, 'MARBLES', 400, 395, 158, '#ffffff', -0.04); });
    return res;
  }, snap);
  if (errors.length) throw errors[0]; for (const [n, b] of Object.entries(out)) await writeFile(join(ROOT, `output/egg-dragon/thumbnail-${n}.jpg`), Buffer.from(b, 'base64')); console.log('fertig');
} finally { await browser.close(); }
