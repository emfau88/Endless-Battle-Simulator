// Vorschaubilder aus dem gerechneten Lauf rendern. Aufruf: node vorschau.mjs [--only start,mitte] [--lauf lauf]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, openExportPage } from '../../lib/browser.mjs';
const here = dirname(fileURLToPath(import.meta.url)), dir = join(here, '../../output/egg-dragon'), out = join(dir, 'bilder'); mkdirSync(out, { recursive: true });
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, only = opt('only', '').split(',').filter(Boolean), name = opt('lauf', 'lauf');
const J = JSON.parse(readFileSync(join(dir, name + '.json'))), raw = readFileSync(join(dir, name + '.bin')), size = J.n * 9, last = J.frames - 1, at = (t) => Math.min(last, Math.round(t / J.step));
const home = (i) => { let n = 0; for (let q = 0; q < J.n; q++) if (raw.readFloatLE((i * J.n + q) * 9) > 1150 && raw.readFloatLE((i * J.n + q) * 9 + 4) > 106) n++; return n / J.n; }, frameFor = (q) => { let a = 0, b = last; while (a < b) { const m = (a + b) >> 1; if (home(m) < q) a = m + 1; else b = m; } return a; };
const SCENES = {
  start: { f: 0, js: (f, C, t) => { const { c, g } = ED.szene.machine(1, f, C, t, {}); return c; } },
  mitte: { f: frameFor(0.3), js: (f, C, t) => ED.szene.machine(1, f, C, t, {}).c },
  halb: { f: frameFor(0.62), js: (f, C, t) => ED.szene.machine(1, f, C, t, {}).c },
  voll: { f: last, js: (f, C, t) => ED.szene.machine(1, f, C, t, { mood: 'win' }).c },
  nah: { f: frameFor(0.3), js: (f, C, t) => ED.szene.crop(ED.szene.machine(3, f, C, t, { hud: false }).c, 3, 830, 560, 2.1).c },
  wach: { f: last, js: (f, C, t) => { const { c, g } = ED.szene.alive(f, C, t, {}); ED.bild.A.text(g, "IT'S ALIVE!", 520, 190, 150, { rot: -0.04, col: '#ffe27a', max: 860 }); return c; } },
  titel: { f: 0, js: (f, C, t) => ED.szene.title(f, LAST, C, { text: '15,000 MARBLES' }) },
};
const b = await launchBrowser(), { page, errors } = await openExportPage(b, { scenario: 'toomany', duration: 10 });
for (const s of ['bauplan.js', 'bilder.js', 'szenen.js']) await page.addScriptTag({ path: join(here, s) });
await page.evaluate(([l, n, r]) => { window.dec = (s, n, r) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), v = new DataView(b.buffer), f = { n, r, x: new Float32Array(n), y: new Float32Array(n), l: new Uint8Array(n) }; for (let i = 0; i < n; i++) { f.x[i] = v.getFloat32(i * 9, true); f.y[i] = v.getFloat32(i * 9 + 4, true); f.l[i] = b[i * 9 + 8]; } return f; }; window.LAST = dec(l, n, r); window.COLS = ED.bild.colours(LAST, n); }, [raw.subarray(last * size, (last + 1) * size).toString('base64'), J.n, J.r]);
console.log('im Drachen am Ende:', await page.evaluate(() => COLS.inside), 'von', J.n);
for (const [k, s] of Object.entries(SCENES)) {
  if (only.length && !only.includes(k)) continue; const T = Date.now(), i = Math.max(0, Math.min(last, s.f));
  const url = await page.evaluate(([d, n, r, t, js]) => { const f = dec(d, n, r), c = (0, eval)('(' + js + ')')(f, COLS, t); return c.toDataURL('image/jpeg', 0.93); }, [raw.subarray(i * size, (i + 1) * size).toString('base64'), J.n, J.r, i * J.step, s.js.toString()]);
  writeFileSync(join(out, k + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); console.log(k, 'Sekunde', i * J.step, 'zu Hause', (home(i) * 100).toFixed(0) + '%', Date.now() - T, 'ms');
}
if (errors.length) console.log('Fehler:', errors.map((e) => e.message).slice(0, 5)); await b.close();
