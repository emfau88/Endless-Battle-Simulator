/*
 * Szenario „1 Marble vs 1,000 Dominoes“ (R66, in Arbeit): Short im Hochformat, rund 24 Sekunden, nahtlose Schleife.
 *
 * Eine Murmel stößt den ersten von 1.000 Dominosteinen an, jeder ist größer als der vorige. Der letzte ist so hoch wie ein Haus und fällt
 * auf die Murmel; sie steht genau in seinem Loch. Danach läuft die Kette rückwärts und schubst die Murmel wieder auf die Rampe.
 * dominoes/episode.js Regeln und Ablauf, renderer.js Bild (Three.js). Klänge: eigene Synthese (`dm1-`), keine Musik, kein Grundgeräusch.
 * Bericht: docs/SHORT_DOMINOES_2026-12-31.md.
 */
(function () {
'use strict';
const D = EBS.Dominoes;
const S = (sample, gain, o = {}) => ({ samples: [sample], gain, semis: 0, detune: 0, minGap: 1, ...o });
/** Das Rattern der ganzen Kette ist ein einziger Klang in Abschnitten; dazu kommen acht einzelne Klänge. */
const EVENTS = {
  slam: { label: 'Stein 1.000 schlägt auf', ...S('dm1-slam', 0.33) },
  groan: { label: 'Stein 1.000 neigt sich', ...S('dm1-groan', 0.17) },
  creak: { label: 'Ein Stein wackelt', ...S('dm1-creak', 0.2) },
  roll: { label: 'Murmel rollt die Rampe hinunter', ...S('dm1-roll', 0.16) },
  rise: { label: 'Stein 1.000 schwingt hoch', ...S('dm1-rise', 0.2) },
  rewind: { label: 'Die Kette läuft rückwärts', ...S('dm1-rewind', 0.24) },
  kick: { label: 'Stein 1 schubst die Murmel', ...S('dm1-kick', 0.24) },
  ...Object.fromEntries(Array.from({ length: D.chunks }, (_, k) => ['chain' + k, { label: `Rattern der Kette, Abschnitt ${k + 1}`, ...S('dm1-chain-' + k, 0.32) }])),
};
/** Fester Mischplan: jeder Klang so laut wie eingestellt, nichts wird verdichtet. */
function createAudioMixPlan(events, { cfg }) { const volume = (cfg.video && cfg.video.volume) || {}; return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => ({ seq: e.seq, gain: EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0 ? e.v : 0, pan: 0 })) }; }
EBS.registerScenario({
  id: 'dominoes', title: '1 Marble vs 1,000 Dominoes (Short, in Arbeit)', defaults: {}, normalizeParams: () => ({}), controls: [],
  supportsCamera: false, supportsClips: true, audio: { events: EVENTS, keyCount: 7, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: (cfg) => ({ advance: () => ({ done: true, durationSec: Math.floor(D.A.END * cfg.video.fps + 1e-6) / cfg.video.fps }) }),
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: Die Kette läuft hin und zurück, das Ende geht nahtlos in den Anfang über.' },
  create: (ctx) => new D.Simulation(ctx), createRenderer: (ctx) => D.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'fallen', label: 'Gefallene Steine', value: EBS.util.fmtInt(s.fallen) }, { key: 'size', label: 'Größe des aktuellen Steins', value: D.S[Math.max(0, Math.min(D.N, s.fallen) - 1)].h.toFixed(2).replace('.', ',') + ' m' }]; },
  panelNote: (sim) => (sim.snapshot().slammed ? 'Die Murmel steht genau im Loch von Stein 1.000.' : 'Jeder Stein lehnt nach echter Geometrie an seinem Nachbarn; nur das Tempo der kleinen Steine ist erhöht.'),
});
D.AUDIO_EVENTS = EVENTS;
})();
