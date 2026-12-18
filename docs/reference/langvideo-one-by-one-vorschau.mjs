// Vorschau ONE BY ONE im Querformat (Plan R51, Paket O1). Nur lokal, nur Bilder.
// Weg A: Raum in der Bildmitte (Zoom 1), links Regel, rechts Wand mit 24 Gesichtern. Weg B: ganzer Raum klein.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, ROOT } from '../../lib/browser.mjs' // Pfade gelten für den Start aus output/langvideo/;
import { FILES } from '../../scripts/knockout-lab.mjs';

const OUT = dirname(fileURLToPath(import.meta.url));
const IDS = ['caramel', 'moonzone', 'ufo', 'speedstrip', 'roulette', 'popcorn', 'freezeray', 'geysers', 'luckyslots', 'claw', 'cannon',
  'wreckingball', 'icebowl', 'crossing', 'frog', 'coinpusher', 'hourglass', 'snakes', 'toaster', 'press', 'kickbacks'];
const SHOTS = JSON.parse(process.argv[2] || '[[2,5],[9,4.5],[21,7]]');   // [Raum-Index, Sekunden im Raum]
const seed = Number(process.argv[3] || 1);

const browser = await launchBrowser({ gpu: false });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.setContent('<!doctype html><html><body style="margin:0;background:#000"></body></html>');
  for (const f of [...FILES, 'src/scenarios/knockout/art.js', 'src/scenarios/knockout/renderer.js']) await page.addScriptTag({ path: join(ROOT, f) });
  const data = await page.evaluate(({ IDS, SHOTS, seed }) => {
    const G = EBS.KnockoutLigaParts, { LEVELS, register } = EBS.KnockoutLevels, A = EBS.KnockoutArt, LG = EBS.KnockoutLiga, N = 24;
    const BASE = LEVELS.clocktower, F = LEVELS.trapkamin.sections.find((s) => s.id === 'final');
    const parts = IDS.map((id) => G.PARTS.find((q) => q.id === id));
    register({ ...BASE, id: 'obo', title: 'ONE BY ONE', castN: N, gold: null, premiere: [], rules: { ...BASE.rules, release: 1.0, peek: 0.3 },
      bounds: { x0: 0, y0: 0, x1: 1080, y1: 60000 }, quota: [...IDS.map((_, i) => N - 1 - i), 1],
      sections: [...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.hazard ? 1 : undefined, hurry: P.hurry, build: G.stage(P), tags: P.tags })),
        { id: 'final', title: 'FINAL', world: 'gold', build: F.build, tags: G.T([], ['turntable'], []) }] });
    const sim = new EBS.KnockoutLevelSim.KnockoutLevelSimulation({ seed, params: { mode: 'level', levelId: 'obo', display: 'off' }, world: { w: 1080, h: 1920 } });
    const P = new EBS.KnockoutRender.LevelPainter(sim, 1);
    const port = document.createElement('canvas'); port.width = 1080; port.height = 1920; const pg = port.getContext('2d');
    const RULE = G.SPRINT_RULE || {}, ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
    const T = (g, s, x, y, size, o) => A.text(g, s, x, y, size, o);

    function panelBg(g, x, w) {
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#0f2420'); gr.addColorStop(0.5, '#14302a'); gr.addColorStop(1, '#0f2420');
      g.fillStyle = gr; g.fillRect(x, 0, w, 1080);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, w, 1080);
    }
    function sides(g, final) {
      const secNo = sim.secNo, sec = sim.sec, alive = sim.roster.filter((m) => m.alive).length, n = IDS.length;
      panelBg(g, 0, 420); panelBg(g, 1500, 420);
      g.fillStyle = '#c99a4a'; g.fillRect(416, 0, 4, 1080); g.fillRect(1500, 0, 4, 1080);
      // links: Raum, Name, Regel, Zähler
      T(g, 'ONE BY ONE', 210, 92, 44, { align: 'center', weight: 900, spacing: 4, color: '#fff3c4' });
      g.fillStyle = 'rgba(255,243,196,0.25)'; g.fillRect(60, 122, 300, 3);
      T(g, final ? 'FINAL' : `ROOM ${secNo + 1}`, 210, 250, final ? 96 : 84, { align: 'center', weight: 900, spacing: 2 });
      if (!final) T(g, `OF ${n}`, 210, 296, 30, { align: 'center', weight: 800, spacing: 6, color: A.S.sub });
      T(g, final ? 'THE TURNTABLE' : sec.title, 210, 400, 40, { align: 'center', weight: 900, spacing: 2, color: '#ffd98a', max: 370 });
      const rule = final ? 'FIRST TO THE FLAG WINS' : RULE[sec.id] || '';
      if (rule) T(g, rule, 210, 448, 24, { align: 'center', weight: 800, spacing: 2, color: A.S.sub, max: 370 });
      // großer Zähler
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(70, 540, 280, 250, 26); g.fill();
      g.strokeStyle = 'rgba(201,154,74,0.8)'; g.lineWidth = 3; g.stroke();
      T(g, String(alive), 210, 700, 150, { align: 'center', weight: 900 });
      T(g, final ? 'IN THE FINAL' : 'STILL IN', 210, 760, 26, { align: 'center', weight: 800, spacing: 6, color: A.S.sub });
      T(g, final ? 'ONE CHAMPION' : 'ONE GOES OUT', 210, 880, 32, { align: 'center', weight: 900, spacing: 3, color: '#ffb9ae' });
      // Fortschritt: 22 Punkte
      for (let i = 0; i <= n; i++) {
        const x = 46 + i * (328 / n), on = i < secNo, cur = i === secNo;
        g.fillStyle = cur ? '#fff3c4' : on ? '#c99a4a' : 'rgba(255,255,255,0.18)';
        g.beginPath(); g.arc(x, 1000, cur ? 9 : 5.5, 0, 6.2832); g.fill();
      }
      // rechts: Wand mit 24 Gesichtern
      T(g, 'WHO IS LEFT?', 1710, 92, 40, { align: 'center', weight: 900, spacing: 4, color: '#fff3c4' });
      g.fillStyle = 'rgba(255,243,196,0.25)'; g.fillRect(1560, 122, 300, 3);
      const cols = 4, cw = 92, rh = 118, x0 = 1710 - (cols - 1) * cw / 2, y0 = 210, last = sim.outList.length ? sim.outList[sim.outList.length - 1] : -1;
      sim.roster.forEach((M, i) => {
        const x = x0 + (i % cols) * cw, y = y0 + Math.floor(i / cols) * rh;
        if (M.alive) {
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(x, y, 38, 0, 6.2832); g.fill();
          P.chip(g, M, x, y, 31, 1, 'win');
          T(g, M.name, x, y + 56, 15, { align: 'center', weight: 900, spacing: 1 });
        } else {
          g.save(); g.filter = 'grayscale(1)'; P.chip(g, M, x, y, 26, 0.3, 'out'); g.restore();
          g.strokeStyle = i === last ? 'rgba(255,120,104,0.95)' : 'rgba(255,120,104,0.45)'; g.lineWidth = 4; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 17, y - 17); g.lineTo(x + 17, y + 17); g.moveTo(x + 17, y - 17); g.lineTo(x - 17, y + 17); g.stroke();
          T(g, M.name, x, y + 56, 14, { align: 'center', weight: 800, spacing: 1, color: 'rgba(255,255,255,0.3)' });
        }
      });
      // Karte: zuletzt ausgeschieden
      if (last >= 0) {
        const M = sim.roster[last], place = sim.roster.length - sim.outList.length + 1, why = LG.outKind(M.how, false).text;
        g.fillStyle = 'rgba(40,12,14,0.9)'; g.beginPath(); g.roundRect(1540, 930, 340, 110, 22); g.fill();
        g.strokeStyle = 'rgba(255,128,112,0.9)'; g.lineWidth = 3; g.stroke();
        P.chip(g, M, 1598, 985, 34, 1, 'out');
        T(g, `${ordinal(place)} · ${M.name}`, 1648, 978, 30, { weight: 900, spacing: 1, max: 220 });
        T(g, why, 1648, 1014, 20, { weight: 800, spacing: 2, color: '#ffb9ae', max: 220 });
      }
    }
    function shot(final) {
      A.useLook && 0;
      pg.setTransform(1, 0, 0, 1, 0, 0); P.paint(pg);
      const a = document.createElement('canvas'); a.width = 1920; a.height = 1080; const g = a.getContext('2d');
      g.drawImage(port, 0, 420, 1080, 1080, 420, 0, 1080, 1080);
      A.useLook(sim.level.look); try { sides(g, final); } finally { A.useLook(null); }
      const b = document.createElement('canvas'); b.width = 1920; b.height = 1080; const h = b.getContext('2d');
      h.fillStyle = '#0c1c19'; h.fillRect(0, 0, 1920, 1080);
      h.drawImage(port, 0, 0, 1080, 1920, 960 - 303.75, 0, 607.5, 1080);
      return [a.toDataURL('image/jpeg', 0.9).split(',')[1], b.toDataURL('image/jpeg', 0.9).split(',')[1]];
    }
    const out = [], info = []; let sec = sim.secNo, t0 = sim.t, k = 0;
    while (k < SHOTS.length && sim.phase !== 'end' && sim.t < 400) {
      sim.stepOnce();
      if (sim.secNo !== sec) { sec = sim.secNo; t0 = sim.t; }
      const [want, dt] = SHOTS[k];
      if (sim.secNo === want && sim.phase === 'race' && sim.t - t0 >= dt) {
        out.push(shot(want >= IDS.length)); info.push(`Raum ${want + 1} ${sim.sec.title} t ${sim.t.toFixed(1)} noch ${sim.roster.filter((m) => m.alive).length}`); k++;
      }
    }
    return { out, info };
  }, { IDS, SHOTS, seed });
  if (errors.length) throw errors[0];
  await mkdir(OUT, { recursive: true });
  for (let i = 0; i < data.out.length; i++) {
    await writeFile(join(OUT, `obo-a-${i + 1}.jpg`), Buffer.from(data.out[i][0], 'base64'));
    await writeFile(join(OUT, `obo-b-${i + 1}.jpg`), Buffer.from(data.out[i][1], 'base64'));
  }
  console.log(data.info.join('\n'));
} finally { await browser.close(); }
