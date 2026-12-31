/*
 * Szenario „Don't Push It, CHONK!“ (R65, in Arbeit): Short im Hochformat, 24 Sekunden, nahtlose Schleife.
 *
 * CHONK schiebt nacheinander 1, 50, 500 und 5.000 Murmeln vom Tisch; PIP fängt unten mit Tasse, Eimer und Wanne.
 * dontpush/episode.js Regeln und Ablauf, renderer.js Bild; Murmelphysik und Figuren aus toomany/.
 * Klänge: vorhandene, weiche, keine Musik, kein Grundgeräusch. Bericht: docs/SHORT_DONT_PUSH_2026-12-31.md.
 */
(function () {
'use strict';
const D = EBS.DontPush;
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang. Einzelne Murmeln klingen nur am Anfang, später zählt der Guss als ein Klang. */
const EVENTS = {
  burst: { label: 'Säule platzt', ...S('mk1-burst', 0.25, { semis: -4, minGap: 2 }) },
  thud: { label: 'Säule landet auf dem Tisch', ...S('cd1-thump-0', 0.3, { semis: -3, minGap: 2 }) },
  flood: { label: 'Murmelflut', ...S('mk1-flood', 0.2, { semis: -2, minGap: 2 }) },
  flush: { label: 'Alles läuft ab', ...S('mk1-flood', 0.17, { semis: 3, minGap: 2 }) },
  oops: { label: 'CHONK: Oops', ...S('cd1-meow', 0.17, { semis: 1, minGap: 1 }) },
  no: { label: 'PIP bellt „No!“', ...S('mk1-bark', 0.15, { detune: 0.5, minGap: 1 }) },
  pour2: { label: '50 Murmeln fallen', ...S('ed1-pour-0', 0.18, { minGap: 1 }) },
  pour3: { label: '500 Murmeln fallen', ...S('ed1-pour-2', 0.2, { semis: -2, minGap: 1 }) },
  land: { label: 'Die eine Murmel landet in der Tasse', ...S('mw-soft-glass-0', 0.24, { semis: -5, minGap: 1.5 }) },
  tap: { label: 'Kleiner Stups', ...S('cd1-tok-0', 0.24, { minGap: 1 }) },
  tilt: { label: 'Säule kippt', ...S('ed1-wobble', 0.15, { semis: -4, minGap: 1 }) },
  chain: { label: 'PIP zieht an der Kette', ...S('mk1-gate-0', 0.17, { minGap: 1 }) },
  heave: { label: 'CHONK drückt mit aller Kraft', ...S('cd1-heave', 0.15, { minGap: 0.5 }) },
  phew: { label: 'PIP atmet auf', ...S('mk1-phew', 0.15, { minGap: 1 }) },
  score: { label: 'Gezählt', ...S('mk1-pickup-0', 0.12, { semis: -2, minGap: 1 }) },
  drop: { label: 'Murmel rollt über die Kante', ...S('cd1-plop-0', 0.17, { minGap: 1 }) },
  push: { label: 'Pfote schiebt', ...S('ck1-slide', 0.15, { semis: -2, minGap: 0.8 }) },
  creak: { label: 'Kugelglas wackelt', ...S('ed1-wobble', 0.12, { semis: 1, minGap: 0.7 }) },
  set: { label: 'Glas steht', ...S('cd1-tok-2', 0.15, { semis: -3, minGap: 0.8 }) },
  sweep: { label: 'CHONK räumt den Tisch', ...S('mk1-whoosh', 0.13, { semis: -3, minGap: 1 }) },
  flood2: { label: 'Flut kommt zur Ruhe', ...S('ed1-pour-1', 0.1, { semis: -4, minGap: 1 }) },
};
const ORDER = Object.keys(EVENTS);
/** Fester Mischplan: höchstens drei Klänge in 0,4 s, wichtige zuerst. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = events.map((e) => ({ seq: e.seq, gain: 0, pan: 0 })), taken = [], last = new Map();
  const cand = events.map((e, i) => ({ e, i, rank: ORDER.indexOf(e.type) })).filter(({ e, rank }) => rank >= 0 && volume[e.type] !== 0 && volume.master !== 0).sort((a, b) => a.rank - b.rank || a.e.step - b.e.step);
  for (const { e, i } of cand) { const near = last.get(e.type) || []; if (near.some((s) => Math.abs(s - e.step) < EVENTS[e.type].minGap * 60) || taken.filter((s) => Math.abs(s - e.step) < 24).length >= 3) continue; plan[i].gain = e.v; taken.push(e.step); last.set(e.type, [...near, e.step]); }
  return { version: 1, profile: 'marble-kit-v1', events: plan };
}
EBS.registerScenario({
  id: 'dontpush', title: "Don't Push It, CHONK! (Short, in Arbeit)", defaults: {}, normalizeParams: () => ({}), controls: [],
  supportsCamera: false, supportsClips: true, audio: { events: EVENTS, keyCount: ORDER.length, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: (cfg) => ({ advance: () => ({ done: true, durationSec: Math.floor(D.A.END * cfg.video.fps + 1e-6) / cfg.video.fps }) }),
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: vier Stupser, das Ende geht nahtlos in den Anfang über.' },
  create: (ctx) => new D.Simulation(ctx), createRenderer: (ctx) => D.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'marbles', label: 'Murmeln auf dem Tisch', value: EBS.util.fmtInt(s.marbles) }, { key: 'net', label: 'In PIPs Gefäß', value: EBS.util.fmtInt(s.inNet) }]; },
  panelNote: (sim) => (sim.snapshot().burst ? 'Die Säule ist geplatzt: 5.000 Murmeln, jede einzeln gerechnet.' : 'PIP fängt wirklich: Gezählt wird, was in Tasse, Eimer oder Wanne liegt.'),
});
D.AUDIO_EVENTS = EVENTS;
})();
