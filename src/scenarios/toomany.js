/*
 * Szenario „How Many Is Too Many“ (R53, in Arbeit): sechs Belastungstests mit Murmeln, Querformat.
 *
 * toomany/solver.js Physik, episode.js Ablauf, chapters/*.js die Tests, art.js Zeichenwerkzeug und Anzeige, scenes.js
 * Welten, renderer.js Bild. Klänge aus dem Sound-Kit „Murmel“ (assets/audio/mk1-*.ogg) mit eigener Tabelle.
 * Bericht: docs/LANGVIDEO_TOO_MANY_2026-12-24.md.
 */
(function () {
'use strict';
const T = EBS.TooMany, { fmtInt } = EBS.util;
const IDS = ['bridge', 'trampoline', 'boat', 'balloon', 'dam', 'chonk'];
/** Gecasteter Lauf je Test (scripts/toomany-lab.mjs). */
const SCRIPT = [1, 1, 1, 26, 12, 4];
const defaults = { chapter: 'all', script: SCRIPT };
function normalizeParams(input) {
  const p = { ...defaults, ...input }, s = Array.isArray(p.script) && p.script.length === 6 && p.script.every((v) => Number.isInteger(v) && v >= 0) ? p.script.slice() : SCRIPT.slice();
  return { chapter: IDS.includes(p.chapter) ? p.chapter : 'all', script: s };
}
// ---------------------------------------------------------------- Ton
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.3, ...o });
const vars = (base, n) => Array.from({ length: n }, (_, i) => `mk1-${base}-${i}`);
/** Reihenfolge = Vorrang; bis KEY Meldungen, danach Aufprall. */
const EVENTS = {
  win: { label: 'Schluss (Akkord)', ...S('mk1-win', 0.28, { detune: 0, minGap: 2 }) },
  slam: { label: 'CHONK landet', ...S('mk1-thud', 0.36, { semis: -4, detune: 0, minGap: 1 }) },
  snap: { label: 'Seil oder Strebe reißt', ...S('mk1-snap', 0.3, { semis: -4, detune: 0.3, minGap: 0.3 }) },
  rip: { label: 'Tuch reißt', ...S('mk1-crumble', 0.3, { semis: 4, detune: 0.2, minGap: 1 }) },
  avalanche: { label: 'Murmeln stürzen ab', ...S('mk1-flood', 0.3, { detune: 0.3, minGap: 1 }) },
  gulp: { label: 'Boot läuft voll', ...S('mk1-gulp', 0.28, { semis: -6, detune: 0, minGap: 1 }) },
  bigsplash: { label: 'Boot geht unter', ...S('mk1-mud', 0.28, { semis: -5, detune: 0, minGap: 1 }) },
  bigmeow: { label: 'CHONK erschrickt', ...S('mk1-meow', 0.24, { semis: -8, detune: 0, minGap: 1 }) },
  groan: { label: 'Wippe setzt sich in Bewegung', ...S('mk1-heave', 0.24, { semis: -8, detune: 0, minGap: 1 }) },
  thud: { label: 'Wippe setzt auf', ...S('mk1-thud', 0.28, { detune: 0, minGap: 0.5 }) },
  boing: { label: 'CHONK springt', ...S('mk1-spring-0', 0.26, { semis: -5, detune: 0, minGap: 0.5 }) },
  whoosh: { label: 'Ballon schießt hoch', ...S('mk1-whoosh', 0.26, { semis: -3, detune: 0, minGap: 1 }) },
  stamp: { label: 'Ergebnis', ...S('mk1-stomp', 0.24, { detune: 0.2, minGap: 0.4 }) },
  card: { label: 'Neue Frage', ...S('mk1-whoosh', 0.17, { semis: 3, detune: 0.2, minGap: 1 }) },
  opt: { label: 'Antwort erscheint (steigt)', ...S('mk1-stomp', 0.15, { detune: 0, minGap: 0.1, scale: [5, 9, 12] }) },
  passed: { label: 'Antwort überholt', ...S('mk1-bad', 0.13, { detune: 0.2, minGap: 1 }) },
  crack: { label: 'Riss', ...S('mk1-snap', 0.17, { semis: -1, detune: 0.4, minGap: 0.2 }) },
  creak: { label: 'Knarren', ...S('mk1-heave', 0.17, { semis: 1, detune: 0.4, minGap: 0.5 }) },
  tick1: { label: 'Neue Welle', ...S(vars('pickup', 2), 0.12, { detune: 0.2, minGap: 0.3 }) },
  snore: { label: 'CHONK schnurrt', ...S('mk1-purr', 0.11, { detune: 0, minGap: 3 }) },
  splash: { label: 'Murmeln fallen ins Wasser', ...S('mk1-mud', 0.1, { semis: 5, detune: 1, minGap: 0.12 }) },
  pour: { label: 'Murmeln rieseln', ...S('mk1-pops-1', 0.06, { detune: 0.6, minGap: 0.3 }) },
  wood: { label: 'Murmel auf Holz', ...S([...vars('hit-light', 3), ...vars('hit-mid', 2)], 0.24, { ref: 0.6, detune: 0.8, minGap: 0.05 }) },
  cloth: { label: 'Murmel auf Tuch', ...S(vars('spring', 2), 0.13, { ref: 0.6, detune: 1.2, minGap: 0.12 }) },
  wicker: { label: 'Murmel im Korb', ...S(vars('hit-light', 3), 0.24, { ref: 0.6, detune: 0.8, minGap: 0.06 }) },
  tin: { label: 'Murmel im Kübel', ...S(vars('marble', 3), 0.12, { ref: 0.6, detune: 0.8, minGap: 0.09 }) },
  hit: { label: 'Murmel trifft', ...S(vars('marble', 3), 0.14, { ref: 0.6, detune: 0.8, minGap: 0.09 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('wood');
const MIX = { win: 0.3, max: 4, hitWin: 0.12, hitMax: 2, duck: 0.7 };
/** Fester Mischplan wie im Sound-Kit (knockout.js): höchstens vier Klänge je 0,3 s, wichtige zuerst, Stereo nach Ort. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], taken = [], hits = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const near = (list, step, w, max) => { let n = 0; for (let i = list.length - 1; i >= 0 && n < max; i--) if (Math.abs(list[i] - step) < w * 60) n++; return n; };
  for (const pass of [0, 1]) {
    const last = new Map();
    for (const { e, d, rank } of cand) {
      if ((rank < KEY) !== (pass === 0)) continue; const prev = last.get(e.type);
      if ((prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) || near(taken, e.step, MIX.win, MIX.max) >= MIX.max) continue;
      let duck = 1; if (pass) { const n = near(hits, e.step, MIX.hitWin, MIX.hitMax); if (n >= MIX.hitMax) continue; duck = n ? MIX.duck : 1; hits.push(e.step); }
      d.gain = (pass ? 0.8 : 1) * duck; last.set(e.type, e.step); taken.push(e.step);
    }
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende der Schlusstafel. */
function exportPlan(cfg, world) {
  const sim = new T.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 900 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('How Many Is Too Many: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'toomany', title: 'How Many Is Too Many (in Arbeit)', defaults, normalizeParams,
  controls: [{ key: 'chapter', label: 'Test', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['bridge', 'Hängebrücke'], ['trampoline', 'Trampolin'], ['boat', 'Boot'], ['balloon', 'Ballon'], ['dam', 'Damm'], ['chonk', 'CHONK']] }],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 9, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende der Schlusstafel.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new T.Simulation(ctx), createRenderer: (ctx) => T.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.title }, { key: 'count', label: 'Murmeln', value: fmtInt(s.count) }, { key: 'load', label: 'Belastung', value: `${Math.round(Math.max(0, s.ratio) * 100)} %` }, { key: 'res', label: 'Ergebnisse', value: s.results.join(', ') || '–' }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(T, { defaults, normalizeParams, SCRIPT, AUDIO_EVENTS: EVENTS });
})();
