/*
 * Szenario „CATS VS DOGS“ (R56): Zwei Nagelbretter füttern eine Schlacht, sechs Stufen je Seite. Eigenes Langvideo, Querformat.
 *
 * catsdogs/game.js Regeln, episode.js Ablauf, licht.js Licht und Figuren, festungen.js, orte.js, requisiten.js Zeichenteile,
 * bild.js Zusammensetzung. Physik der Murmeln: toomany/solver.js. Figuren: knockout/levels/tugwar-art.js.
 * Klänge: eigene cd1-* und weiche Klänge aus dem Sound-Kit „Murmel“. Plan: docs/LANGVIDEO_CATS_DOGS_PLAN_2026-12-25.md.
 */
(function () {
'use strict';
const X = EBS.CatsDogs, STARTS = ['all', 'room', 'moon', 'win'], defaults = { start: 'all' };
const normalizeParams = (input) => ({ start: STARTS.includes(input && input.start) ? input.start : 'all' });
// ---------------------------------------------------------------- Ton: keine Musik, nichts Helles
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o }), vars = (n, k) => Array.from({ length: k }, (_, i) => `mk1-${n}-${i}`);
/** Reihenfolge = Vorrang; bis KEY Meldungen und Attacken, danach Kampflärm und Murmeln. */
const EVENTS = {
  win: { label: 'Sieg (Fanfare)', ...S('em1-fanfare', 0.32, { detune: 0, minGap: 2 }) },
  fall: { label: 'Festung stürzt ein', ...S('mk1-crumble', 0.36, { semis: -5, detune: 0, minGap: 1 }) },
  bigboom: { label: 'Großer Einschlag', ...S('mk1-crumble', 0.32, { semis: -3, detune: 0, minGap: 0.6 }) },
  last: { label: 'Letzte Chance', ...S('em1-horn', 0.27, { semis: 3, detune: 0, minGap: 2 }) },
  rocket: { label: 'Rakete des Helden', ...S('mk1-rocket', 0.32, { detune: 0, minGap: 1 }) },
  duel: { label: 'Strahl gegen Strahl', ...S('cd1-beam', 0.26, { semis: -3, detune: 0, minGap: 2 }) },
  grown: { label: 'Neue Stufe steht da', ...S('cd1-grown', 0.3, { detune: 0, minGap: 0.5 }) },
  evolve: { label: 'Festung lädt sich auf', ...S('cd1-evolve', 0.26, { detune: 0, minGap: 0.5 }) },
  vacuum: { label: 'Staubsauger läuft', ...S('cd1-vacuum', 0.24, { detune: 0, minGap: 1.5 }) },
  burp: { label: 'Staubsauger rülpst', ...S('cd1-burp', 0.34, { detune: 0, minGap: 1 }) },
  laser: { label: 'Laserpunkt taucht auf', ...S('mk1-laser', 0.2, { detune: 0, minGap: 1 }) },
  squirrel: { label: 'Eichhörnchen schnattert', ...S('mk1-chitter', 0.24, { detune: 0, minGap: 1 }) },
  storm: { label: 'Murmelsturm', ...S('mk1-flood', 0.24, { detune: 0, minGap: 1 }) },
  swipe: { label: 'Neuer Ort', ...S('mk1-whoosh', 0.24, { semis: -3, detune: 0, minGap: 1 }) },
  meow: { label: 'Miau', ...S('mk1-meow', 0.24, { semis: -4, detune: 0.4, minGap: 1.5 }) },
  bark: { label: 'Wuff', ...S('mk1-bark', 0.24, { semis: -3, detune: 0.4, minGap: 1.5 }) },
  boom: { label: 'Bombe schlägt ein', ...S('mk1-thud', 0.3, { ref: 0.8, semis: -2, detune: 0.5, minGap: 0.25 }) },
  tankshot: { label: 'Panzer schießt', ...S('cd1-cannon', 0.32, { semis: -3, detune: 0.2, minGap: 0.4 }) },
  cannon: { label: 'Kanonensalve', ...S('cd1-cannon', 0.26, { detune: 0.5, minGap: 0.2 }) },
  beam: { label: 'Strahl', ...S('cd1-beam', 0.22, { detune: 0, minGap: 1 }) },
  sling: { label: 'Katapult', ...S('cd1-sling', 0.27, { detune: 0.2, minGap: 0.4 }) },
  atk4: { label: 'Panzer rollt vor', ...S('cd1-tank', 0.21, { detune: 0, minGap: 1 }) },
  atk5: { label: 'Kralle fährt aus', ...S('cd1-claw', 0.23, { detune: 0, minGap: 0.6 }) },
  snap: { label: 'Kralle packt zu', ...S('mk1-snap', 0.2, { semis: -3, detune: 0.3, minGap: 0.2 }) },
  crash: { label: 'Attacke trifft', ...S('mk1-snap', 0.24, { ref: 0.8, semis: -5, detune: 0.6, minGap: 0.2 }) },
  gulp: { label: 'Eingesaugt', ...S('mk1-gulp', 0.25, { detune: 0.6, minGap: 0.25 }) },
  ten: { label: '+10 Kämpfer', ...S('mk1-gate-1', 0.24, { detune: 0, minGap: 0.5 }) },
  star: { label: 'Stern für die nächste Stufe', ...S('mk1-pickup-0', 0.14, { detune: 0.2, minGap: 0.2 }) },
  confetti: { label: 'Konfetti', ...S('mk1-confetti', 0.24, { detune: 0.2, minGap: 1 }) },
  hero: { label: 'Held ist zurück', ...S('mk1-phew', 0.16, { semis: 3, detune: 0, minGap: 1 }) },
  fuse: { label: 'Bombe zündet', ...S('mk1-hiss', 0.12, { detune: 0.3, minGap: 0.4 }) },
  throw: { label: 'Wurf', ...S('mk1-whoosh', 0.12, { semis: 4, detune: 0.6, minGap: 0.25 }) },
  plus: { label: 'Kämpfer kommen', ...S('mk1-pickup-1', 0.09, { detune: 0.5, minGap: 0.4 }) },
  ko: { label: 'Kämpfer fliegt weg', ...S('cd1-bonk', 0.19, { ref: 0.8, detune: 1.6, minGap: 0.22 }) },
  swat: { label: 'Vom Anführer weggeschlagen', ...S('cd1-bonk', 0.2, { semis: -4, detune: 0.8, minGap: 0.2 }) },
  siege: { label: 'Schlag auf die Festung', ...S(vars('hit-mid', 2), 0.17, { ref: 0.6, detune: 1, minGap: 0.24 }) },
  pew: { label: 'Blaster', ...S('cd1-pew', 0.11, { ref: 0.6, detune: 1.8, minGap: 0.22 }) },
  hit: { label: 'Treffer im Kampf', ...S(vars('hit-light', 3), 0.13, { ref: 0.6, detune: 1.2, minGap: 0.2 }) },
  hop: { label: 'Sieger hüpft', ...S('mk1-thud', 0.1, { semis: 2, detune: 0.6, minGap: 0.5 }) },
  peg: { label: 'Murmel am Nagel', ...S(vars('marble', 3), 0.11, { ref: 0.7, detune: 1.4, minGap: 0.24 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('ko');
const MIX = { win: 0.3, max: 4, hitWin: 0.14, hitMax: 2, duck: 0.7 };
/** Fester Mischplan wie im Sound-Kit (knockout.js): höchstens vier Klänge je 0,3 s, wichtige zuerst, Stereo nach Ort. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], taken = [], hits = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const near = (list, step, w, max) => { let n = 0; for (let i = list.length - 1; i >= 0 && n < max; i--) if (Math.abs(list[i] - step) < w * 60) n++; else if (list[i] < step - 120) break; return n; };
  for (const pass of [0, 1]) {
    const last = new Map();
    for (const { e, d, rank } of cand) {
      if ((rank < KEY) !== (pass === 0)) continue; const prev = last.get(e.type);
      if ((prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) || (!pass && near(taken, e.step, MIX.win, MIX.max) >= MIX.max)) continue;
      let duck = 1; if (pass) { const n = near(hits, e.step, MIX.hitWin, MIX.hitMax); if (n >= MIX.hitMax) continue; duck = n ? MIX.duck : 1; hits.push(e.step); } else taken.push(e.step);
      d.gain = (pass ? 0.8 : 1) * duck; last.set(e.type, e.step);
    }
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende des Siegerbildes. */
function exportPlan(cfg) {
  const sim = new X.Simulation({ seed: cfg.seed, params: cfg.params });
  return { advance() { for (let i = 0; i < 1800 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Cats vs Dogs: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'catsdogs', title: 'Cats vs Dogs (in Arbeit)', defaults, normalizeParams,
  controls: [{ key: 'start', label: 'Beginn', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['room', 'Ab dem Wohnzimmer'], ['moon', 'Ab dem Mond'], ['win', 'Nur das Siegerbild']] }],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 9, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Siegerbildes.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new X.Simulation(ctx), createRenderer: (ctx) => X.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.title }, { key: 'cats', label: 'Katzen', value: `Stufe ${s.lv[0]}, Leben ${s.hp[0]}` }, { key: 'dogs', label: 'Hunde', value: `Stufe ${s.lv[1]}, Leben ${s.hp[1]}` }, { key: 'leads', label: 'Führungswechsel', value: String(s.leads) }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(X, { defaults, normalizeParams, AUDIO_EVENTS: EVENTS });
})();
