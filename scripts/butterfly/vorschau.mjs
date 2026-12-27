// Vorschaubilder aus dem gerechneten Lauf.  node scripts/butterfly/vorschau.mjs [--only start,halb] [--lauf lauf5] [--bogen <datei.jpg>]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, openExportPage } from '../../lib/browser.mjs';
const here = dirname(fileURLToPath(import.meta.url)), dir = join(here, '../../output/butterfly'), out = join(dir, 'bilder'); mkdirSync(out, { recursive: true });
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, only = opt('only', '').split(',').filter(Boolean), name = opt('lauf', 'lauf5');
const J = JSON.parse(readFileSync(join(dir, name + '.json'))), raw = readFileSync(join(dir, name + '.bin')), size = J.n * 9, last = J.frames - 1, at = (t) => Math.max(0, Math.min(last, Math.round(t / J.step))), M = J.marks;
const home = (i) => { let n = 0; for (let q = 0; q < J.n; q++) if (raw.readFloatLE((i * J.n + q) * 9) > 1150 && raw.readFloatLE((i * J.n + q) * 9 + 4) > 84) n++; return n / J.n; }, frameFor = (q) => { let a = 0, b = last; while (a < b) { const m = (a + b) >> 1; if (home(m) < q) a = m + 1; else b = m; } return a; };
const SCENES = {
  start: { f: 0, js: (f, C, t, M) => BF.szene.machine(1, f, C, t, M, { mood: 0, snailLook: [-0.6, -0.7] }).c },
  puppe: { f: at(M.open - 4), js: (f, C, t, M) => BF.szene.machine(1, f, C, t, M, { mood: 1 }).c },
  wandel: { f: at(M.open + 14), js: (f, C, t, M) => BF.szene.crop(BF.szene.machine(2, f, C, t, M, { mood: 1, hud: false, glow: 0.22 }).c, 2, 940, 486, 1.5).c },
  schnecke: { f: at(M.open + 60), js: (f, C, t, M) => { const { c, g, at } = BF.szene.crop(BF.szene.machine(2, f, C, t, M, { mood: 1, hud: false, snail: 'sleep', pip: false }).c, 2, 520, 800, 1.95), B = BF.bild, [x, y] = at(776, 968); B.A.pip(g, x, y, 74, 1.1, { bare: true, look: [-0.9, -0.2], mouth: 'open' }); B.hat(g, x, y, 74); B.lettuce(g, x - 92, y + 34, 0.95); B.A.text(g, 'WAKE UP, SNAIL!', 1330, 150, 104, { col: '#ffe45a', max: 1000 }); return c; } },
  halb: { f: frameFor(0.52), js: (f, C, t, M) => BF.szene.machine(1, f, C, t, M, { mood: 1, catSleep: true }).c },
  voll: { f: last, js: (f, C, t, M) => BF.szene.machine(1, f, C, t, M, { mood: 2, pipMouth: 'open', pipMood: 'win' }).c },
  flug: { f: last, js: (f, C) => { const { c, g } = BF.szene.flight(LAST, C); return c; } },
  titel: { f: 0, js: (f, C) => BF.szene.title(f, LAST, C, { text: '10,000 MARBLES' }) },
};
const b = await launchBrowser({ gpu: process.argv.includes('--gpu') }), { page, errors } = await openExportPage(b, { scenario: 'toomany', duration: 10 });
for (const s of ['bauplan.js', 'bilder.js', 'szenen.js']) await page.addScriptTag({ path: join(here, s) });
const pack = (i) => raw.subarray(i * size, (i + 1) * size).toString('base64');
await page.evaluate(([a, l, n, r]) => { window.dec = (s, n, r) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), v = new DataView(b.buffer), f = { n, r, x: new Float32Array(n), y: new Float32Array(n), l: new Uint8Array(n) }; for (let i = 0; i < n; i++) { f.x[i] = v.getFloat32(i * 9, true); f.y[i] = v.getFloat32(i * 9 + 4, true); f.l[i] = b[i * 9 + 8]; } return f; }; EBS.KnockoutTugwarArt.install(EBS.KnockoutArt); window.LAST = dec(l, n, r); window.COLS = BF.bild.colours(dec(a, n, r), LAST); COLS.flyAt = (i) => COLS.fly[i]; }, [pack(0), pack(last), J.n, J.r]);
for (const [k, s] of Object.entries(SCENES)) {
  if (only.length && !only.includes(k)) continue; const T = Date.now(), i = Math.max(0, Math.min(last, s.f)), url = await page.evaluate(([d, n, r, t, M, js]) => (0, eval)('(' + js + ')')(dec(d, n, r), COLS, t, M).toDataURL('image/jpeg', 0.93), [pack(i), J.n, J.r, i * J.step, M, s.js.toString()]);
  writeFileSync(join(out, k + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); console.log(k, 'Sekunde', i * J.step, 'angekommen', (home(i) * 100).toFixed(0) + '%', Date.now() - T, 'ms');
}
if (opt('bogen', '')) {   // Übersichtsbogen für den Plan
  const q = await b.newPage({ viewport: { width: 1640, height: 1400 } }); await q.setContent(`<body style="margin:0;background:#16302f;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px">${Object.keys(SCENES).map((n) => `<img style="width:100%;display:block" src="data:image/jpeg;base64,${readFileSync(join(out, n + '.jpg')).toString('base64')}">`).join('')}`); await q.waitForTimeout(400); await q.screenshot({ path: opt('bogen'), type: 'jpeg', quality: 82, fullPage: true });
}
if (errors.length) console.log('Fehler:', errors.map((e) => e.message).slice(0, 5)); await b.close();
