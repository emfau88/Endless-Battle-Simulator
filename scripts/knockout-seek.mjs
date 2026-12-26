#!/usr/bin/env node
// Marble Knockout · Seek-Probe (Murmel-Liga B8): Das Bild zum Zeitpunkt t muss nach einem Sprung genauso aussehen wie
// nach durchgehender Wiedergabe. Je Zeitpunkt wird zweimal gemalt und Pixel für Pixel verglichen:
//   A  durchgehend: ein Painter malt von Anfang an jedes zweite Bild (30 Bilder je Sekunde)
//   B  Sprung: Zustand `back` Sekunden vorher gesichert, in eine neue Simulation geladen, bis t gerechnet, ein neuer
//      Painter malt genau einmal
//   node scripts/knockout-seek.mjs --levelId clocktower --seed 3 --times 7.5,16.3,19.6 [--back 3] [--scale 0.25] [--warm 4]
//   --warm s: der Painter A malt nur die letzten s Sekunden vor jedem Zeitpunkt (Langvideos: sonst viele Minuten je Probe); --lead heißt dasselbe
// Zwei Rennen (R50, --series two --seed2 N, Querformat): B rechnet ohne Bilder von vorn bis t (die Serie kennt kein
// Sichern und Laden) und malt mit einem neuen Painter genau einmal:
//   node scripts/knockout-seek.mjs --aspect 16:9 --levelId avalanche-winter --intro on --series two --seed 1 --seed2 2 --times 2,90,166,250
import { join } from 'node:path';
import { launchBrowser, ROOT } from '../lib/browser.mjs';
import { FILES } from './knockout-lab.mjs';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const aspect = arg('aspect', '9:16'), times = arg('times', '5,10,20').split(',').map(Number).sort((a, b) => a - b);
const params = { mode: 'level', level: arg('level', 'standard'), levelId: arg('levelId', undefined), intro: arg('intro', 'off'), look: arg('look', undefined), series: arg('series', undefined), seed2: arg('seed2') ? Number(arg('seed2')) : undefined };

const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.setContent('<!doctype html><html><body></body></html>');
  for (const f of [...FILES, 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js']) await page.addScriptTag({ path: join(ROOT, f) });
  const res = await page.evaluate(({ aspect, params, times, scale, seed, back, warm }) => {
    const world = aspect === '9:16' ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 };
    const two = params.series === 'two', Painter = two ? EBS.KnockoutRender.SeriesPainter : EBS.KnockoutRender.LevelPainter;
    const make = () => (two ? new EBS.KnockoutSeries.KnockoutSeriesSimulation({ seed, params, world }) : new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed, params, world }));
    const fw = Math.round(world.w * scale), fh = Math.round(world.h * scale);
    const canvas = () => { const c = document.createElement('canvas'); c.width = fw; c.height = fh; return c.getContext('2d', { willReadFrequently: true }); };
    const paint = (P, g) => { g.setTransform(scale, 0, 0, scale, 0, 0); P.paint(g); return g.getImageData(0, 0, fw, fh).data; };
    const a = make(), PA = new Painter(a, scale), ga = canvas(), gb = canvas(), out = [];
    // Chromium glättet Kanten im allerersten Bild einer neuen Zeichenfläche anders als danach (gleiche Zeichenschritte,
    // auch nach reset(); gefunden am 23.12. mit dem Level santa). Beide Flächen deshalb einmal benutzen. reset() danach,
    // damit gb ohne Zeicheneinstellungen startet und durchgereichte Einstellungen in ga weiter auffallen.
    for (const g of [ga, gb]) { paint(new Painter(make(), scale), g); g.reset(); }
    let saved = null, n = 0;
    for (const t of times) {
      const from = Math.max(0, t - back);
      while (a.t < t - 1e-9) {
        if (!two && !saved && a.t >= from - 1e-9) saved = a.saveState();
        a.stepOnce(); if (++n % 2 === 0 && a.t >= t - warm) paint(PA, ga);
      }
      const A = paint(PA, ga);
      const b = make(); if (!two) b.loadState(saved || a.saveState()); saved = null;
      while (b.t < t - 1e-9) b.stepOnce();
      const B = paint(new Painter(b, scale), gb);
      let diff = 0, max = 0, at = '';
      for (let i = 0; i < A.length; i++) { const d = Math.abs(A[i] - B[i]); if (d > 2) diff++; if (d > max) { max = d; at = `${Math.round((i / 4 | 0) % fw / scale)},${Math.round(Math.floor((i / 4 | 0) / fw) / scale)}`; } }
      out.push({ t, same: a.stateHash() === b.stateHash(), diff, max, at, share: diff / A.length });
    }
    return out;
  }, { aspect, params, times, scale: Number(arg('scale', 0.25)), seed: Number(arg('seed', 1)), back: Number(arg('back', 3)), warm: Number(arg('warm', arg('lead', 1e9))) });
  if (errors.length) throw errors[0];
  let ok = true;
  for (const r of res) {
    // gleich: kein Wert weicht um mehr als 2 ab. fast gleich: unter 1 % der Werte, höchstens um 16 (Kanten von
    // zwischengespeicherten Ebenen; gibt es auch in den alten Leveln, Ursache offen, siehe ROADMAP). Sonst Fehler.
    const good = r.same && r.diff === 0, near = r.same && r.share < 0.01 && r.max <= 16; ok = ok && (good || near);
    console.log(`t ${r.t.toFixed(2)} s | Zustand ${r.same ? 'gleich' : 'VERSCHIEDEN'} | abweichende Werte ${r.diff} (${(100 * r.share).toFixed(3)} %), größte Abweichung ${r.max}${r.at ? ` bei ${r.at}` : ''} | ${good ? 'gleich' : near ? 'fast gleich' : 'FEHLER'}`);
  }
  console.log(ok ? 'Seek-Regel eingehalten (Zustand gleich, Bild gleich oder fast gleich)' : 'Seek-Regel verletzt');
  process.exitCode = ok ? 0 : 1;
} finally { await browser.close(); }
