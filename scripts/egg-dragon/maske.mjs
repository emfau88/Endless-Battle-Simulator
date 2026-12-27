// Bauplan rastern: freie Flächen je Ebene als Bytes (für die Physik) und ein Kontrollbild.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../../lib/browser.mjs';
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '../../output/egg-dragon'); mkdirSync(out, { recursive: true });
const K = 2, b = await launchBrowser(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.setContent('<body style="margin:0;background:#223"><canvas id=c width=1920 height=1080></canvas>');
await p.addScriptTag({ path: join(here, 'bauplan.js') });
for (const l of [0, 1]) {
  const s = await p.evaluate(([l, K]) => {
    const c = document.createElement('canvas'); c.width = 1920 * K; c.height = 1080 * K; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(K, K); ED.free(g, l);
    const d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] * d[i * 4 + 3] / 255;
    let r = ''; for (let i = 0; i < o.length; i += 32768) r += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(r);
  }, [l, K]);
  writeFileSync(join(out, `maske${l}.bin`), Buffer.from(s, 'base64'));
}
const area = await p.evaluate(() => {
  const g = document.getElementById('c').getContext('2d'); ED.free(g, 0); g.globalAlpha = 0.5; g.save(); ED.free(g, 1); g.restore(); g.globalAlpha = 1;
  const A = (f) => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const h = c.getContext('2d'); h.fillStyle = '#fff'; f(h); const d = h.getImageData(0, 0, 1920, 1080).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return Math.round(n / 255); };
  return { ei: A((h) => { h.beginPath(); ED.eggPath(h); h.fill(); }), drache: A((h) => { ED.toDragon(h); for (const s of [-1, 1]) for (const n of ['wing', 'horn', 'frill', 'foot']) { h.beginPath(); ED.D[n](h, s); h.fill(); } for (const n of ['tail', 'body', 'crest', 'head']) { h.beginPath(); ED.D[n](h); h.fill(); } }) };
});
console.log(area, 'r bei 15.000 im Ei (Dichte 0,84):', Math.sqrt(area.ei * 0.84 / 15000 / Math.PI).toFixed(3));
await p.screenshot({ path: join(out, 'bauplan.png') }); await b.close();
