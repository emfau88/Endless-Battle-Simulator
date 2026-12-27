// Übersichtsbogen für den Plan: sechs Vorschaubilder verkleinert auf einem Blatt. Aufruf: node bogen.mjs <ziel.jpg>
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../../lib/browser.mjs';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../../output/egg-dragon/bilder'), b = await launchBrowser(), p = await b.newPage({ viewport: { width: 1640, height: 1394 } });
await p.setContent(`<body style="margin:0;background:#120a2c;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px">${['start', 'mitte', 'halb', 'voll', 'wach', 'titel'].map((n) => `<img style="width:100%;display:block" src="data:image/jpeg;base64,${readFileSync(join(dir, n + '.jpg')).toString('base64')}">`).join('')}`);
await p.waitForTimeout(400); await p.screenshot({ path: process.argv[2], type: 'jpeg', quality: 84, fullPage: true }); await b.close();
