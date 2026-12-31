/*
 * Szenario „Ball Drop“ (R64, in Arbeit): Silvester-Short im Hochformat, rund 21 Sekunden, nahtlose Schleife.
 *
 * Eine Glaskugel mit 2.027 Murmeln und CHONK obendrauf fällt im Takt des Countdowns durch zehn Böden; der letzte hält erst einmal.
 * balldrop/episode.js Regeln und Ablauf, renderer.js Bild; Murmeln, Figuren und Schrift aus toomany/art.js.
 * Klänge: vorhandene, keine Musik, kein Grundgeräusch. Bericht: docs/SHORT_BALL_DROP_2026-12-31.md.
 */
(function () {
'use strict';
const B = EBS.BallDrop;
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.4, ...o });
/** Reihenfolge = Vorrang. Jeder Boden bricht anders, der Ton der Zahl steigt von 10 bis 1. */
const EVENTS = {
  flop: { label: 'Bauchklatscher', ...S('bd1-impact', 0.3, { minGap: 2 }) },
  burst: { label: 'Kugel platzt', ...S('mk1-burst', 0.26, { semis: -3, minGap: 2 }) },
  clang: { label: 'Stahl hält', ...S('mw-soft-metal-0', 0.34, { semis: -7, minGap: 2 }) },
  steel: { label: 'Stahl bricht', ...S('mk1-crumble', 0.26, { semis: -6, minGap: 2 }) },
  win: { label: 'Jahreszahl steht (Akkord)', ...S('mk1-win', 0.2, { semis: -2, minGap: 3 }) },
  count: { label: 'Countdown (steigt)', ...S('cd1-tok-1', 0.2, { scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], minGap: 0.8 }) },
  break10: { label: 'Geschenkpapier reißt', ...S('ck1-rip', 0.17) },
  break9: { label: 'Waffel zerbricht', ...S('mk1-crumble', 0.2, { semis: 5 }) },
  break8: { label: 'Schokolade bricht', ...S('mk1-snap', 0.17, { semis: -5 }) },
  break7: { label: 'Zuckerstange bricht', ...S('mk1-snap', 0.15, { semis: 1 }) },
  break6: { label: 'Käse gibt nach', ...S('ck1-squash', 0.18) },
  break5: { label: 'Glas bricht', ...S('ed1-glass', 0.14, { semis: -4 }) },
  break4: { label: 'Melone platzt', ...S('th1-splash-0', 0.17) },
  break3: { label: 'Holz bricht', ...S('th1-crack-0', 0.19) },
  break2: { label: 'Mauer bricht', ...S('cd1-stone-0', 0.23) },
  gather: { label: 'Murmeln fliegen auf ihren Platz', ...S('cd1-evolve', 0.15, { minGap: 2 }) },
  jump: { label: 'CHONK springt', ...S('cd1-boing', 0.17, { minGap: 1 }) },
  nope: { label: 'CHONK brummt', ...S('cd1-meow', 0.15, { semis: -4, minGap: 1 }) },
  call: { label: 'PIP ruft', ...S('mk1-bark', 0.15, { minGap: 1 }) },
  open: { label: 'Falltür', ...S('mk1-gate-0', 0.17, { minGap: 1 }) },
  whoosh: { label: 'Kugel stürzt', ...S('mk1-whoosh', 0.15, { semis: -4, minGap: 1 }) },
  spray: { label: 'Murmeln prasseln', ...S('ed1-pour-1', 0.13, { minGap: 1 }) },
  wobble: { label: 'Stahl zittert', ...S('ed1-wobble', 0.1, { minGap: 1 }) },
  thump: { label: 'Kugel landet', ...S(['cd1-thump-0', 'cd1-thump-1'], 0.15, { minGap: 0.8 }) },
  rocket: { label: 'Feuerwerk', ...S('bd1-firework', 0.1, { detune: 1.5, minGap: 0.5 }) },
  rewind: { label: 'Kamera fährt nach oben', ...S('mk1-whoosh', 0.1, { semis: 3, minGap: 1 }) },
  title: { label: 'Schrift im ersten Bild', ...S('mk1-stomp', 0.12, { semis: 2, minGap: 1 }) },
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
  id: 'balldrop', title: 'Ball Drop (Silvester-Short, in Arbeit)', defaults: {}, normalizeParams: () => ({}), controls: [],
  supportsCamera: false, supportsClips: true, audio: { events: EVENTS, keyCount: ORDER.length, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: (cfg) => ({ advance: () => ({ done: true, durationSec: Math.floor(B.A.END * cfg.video.fps + 1e-6) / cfg.video.fps }) }),
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: ein Countdown, das Ende geht nahtlos in den Anfang über.' },
  create: (ctx) => new B.Simulation(ctx), createRenderer: (ctx) => B.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'number', label: 'Countdown', value: s.number || '–' }, { key: 'marbles', label: 'Murmeln in der Kugel', value: EBS.util.fmtInt(s.marbles) }]; },
  panelNote: (sim) => (sim.snapshot().burst ? 'Alle 2.027 Murmeln fliegen auf ihren Platz in der Jahreszahl.' : 'Jeder Boden hält genau bis zur nächsten vollen Sekunde, der letzte ist aus Stahl.'),
});
B.AUDIO_EVENTS = EVENTS;
})();
