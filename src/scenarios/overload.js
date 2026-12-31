/*
 * Szenario „Wake Up CHONK“ (R63, in Arbeit): Short im Hochformat zum Langvideo „How Many Is Too Many“ (R53), rund 22 Sekunden, nahtlose Schleife.
 *
 * Murmeln brechen durch Papier, Keks und Eis, bis zu viele auf dem schlafenden CHONK liegen. overload/episode.js Regeln und Ablauf,
 * renderer.js Bild; Physik und Figuren aus toomany/. Klänge: vorhandene, keine Musik, kein Grundgeräusch.
 * Bericht: docs/SHORT_WAKE_UP_CHONK_2026-12-31.md.
 */
(function () {
'use strict';
const O = EBS.Overload, { fmtInt } = EBS.util;
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.4, ...o });
const vars = (base, n) => Array.from({ length: n }, (_, i) => `${base}-${i}`);
/** Reihenfolge = Vorrang; bis KEY Meldungen, danach Aufprall. */
const EVENTS = {
  meow: { label: 'CHONK faucht', ...S('mk1-meow', 0.34, { semis: -7, minGap: 2 }) },
  blow: { label: 'Alles fliegt aus dem Schacht', ...S('mk1-whoosh', 0.3, { semis: -5, minGap: 2 }) },
  paper: { label: 'Papier reißt', ...S('mk1-crumble', 0.24, { semis: 6, minGap: 1 }) },
  cookie: { label: 'Keks zerbricht', ...S('mk1-crumble', 0.32, { semis: -1, minGap: 1 }) },
  ice: { label: 'Eis bricht', ...S('ed1-glass', 0.22, { semis: -2, minGap: 1 }) },
  stamp: { label: 'Ergebnis', ...S('mk1-stomp', 0.24, { minGap: 1 }) },
  win: { label: 'Schluss (Akkord)', ...S('mk1-win', 0.17, { semis: -2, minGap: 3 }) },
  eyes: { label: 'CHONK wacht auf', ...S('ed1-eyes', 0.24, { minGap: 1 }) },
  peek: { label: 'CHONK blinzelt', ...S('mk1-purr', 0.17, { semis: 2, minGap: 2 }) },
  hush: { label: 'Stille vor dem Aufwachen', ...S('mk1-heave', 0.13, { semis: -3, minGap: 1 }) },
  yawn: { label: 'CHONK gähnt', ...S('cd1-meow', 0.13, { semis: -2, minGap: 2 }) },
  single: { label: 'Einzelne Murmel (steigt)', ...S('cd1-tok-1', 0.2, { scale: [0, 2, 4, 7, 11], minGap: 0.3 }) },
  floors: { label: 'Neue Böden', ...S('mk1-gate-0', 0.16, { minGap: 1 }) },
  title: { label: 'Schrift im ersten Bild', ...S('mk1-stomp', 0.13, { semis: 2, minGap: 1 }) },
  fall: { label: 'Murmeln stürzen ab', ...S('mk1-flood', 0.17, { semis: 1, minGap: 1 }) },
  crack: { label: 'Riss', ...S('mk1-snap', 0.12, { semis: -3, minGap: 0.4 }) },
  pour: { label: 'Murmeln rieseln', ...S(vars('ed1-pour', 3), 0.085, { minGap: 1 }) },
  hit0: { label: 'Murmel auf Papier', ...S(vars('mk1-hit-light', 3), 0.12, { semis: -4, minGap: 0.22 }) },
  hit1: { label: 'Murmel auf Keks', ...S(vars('mk1-hit-light', 3), 0.11, { semis: -1, minGap: 0.24 }) },
  hit2: { label: 'Murmel auf Murmeln', ...S(vars('mk1-marble', 3), 0.055, { semis: -3, minGap: 0.26 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('hit0');
/** Fester Mischplan: höchstens drei Klänge in 0,4 s, wichtige zuerst; Aufpralle nur, wenn nichts Wichtiges klingt. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], main = [], near = (list, step, w) => list.reduce((n, s) => n + (Math.abs(s - step) < w * 60 ? 1 : 0), 0);
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.3, Math.min(0.3, ((e.x || 0) / 1080 - 0.5) * 0.6)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  for (const pass of [0, 1]) { const last = new Map(); for (const { e, d, rank } of cand) {
    if ((rank < KEY) !== (pass === 0)) continue; const prev = last.get(e.type), own = e.type === 'pour'; if (prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) continue;
    if (!own && near(main, e.step, 0.4) >= (pass ? 1 : 3)) continue; d.gain = own ? 0.35 + 0.65 * e.v : pass ? 0.4 + 0.6 * e.v : Math.min(1, e.v); last.set(e.type, e.step); if (!own && !pass) main.push(e.step);
  } }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: eine Runde, das Ende ist das erste Bild. */
function exportPlan(cfg, world) {
  const sim = new O.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 300 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 60) throw new Error('Wake Up CHONK: Ablauf endet nicht in 60 Sekunden.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps + 1e-6) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'overload', title: 'Wake Up CHONK (Short, in Arbeit)', defaults: {}, normalizeParams: () => ({}), controls: [],
  supportsCamera: false, supportsClips: true, audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: eine Runde, das Ende geht nahtlos in den Anfang über.' },
  create: (ctx) => new O.Simulation(ctx), createRenderer: (ctx) => O.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'count', label: 'Murmeln', value: fmtInt(s.count) }, { key: 'load', label: 'Last', value: `${Math.round(s.load)} von ${s.cap}` }, { key: 'nums', label: 'Gebrochen bei', value: s.nums.filter(Boolean).join(', ') || '–' }]; },
  panelNote: (sim) => { const s = sim.snapshot(); return s.result ? `CHONK ist bei ${s.result} Murmeln aufgewacht.` : 'Der Seed legt fest, wie viel jeder Boden trägt.'; },
});
O.AUDIO_EVENTS = EVENTS;
})();
