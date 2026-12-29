/*
 * Szenario „1 Marble Is Missing“ (R60): Short im Hochformat zum Langvideo „Egg Into a Dragon“ (R59). Festes Drehbuch, 20 Sekunden, nahtlose Schleife.
 *
 * onemissing/plan.js Ei, Rohre und Abstandsfeld, solver.js Murmelphysik im Zeitraffer, home.js Endlage der fallenden Murmeln, episode.js Ablauf,
 * renderer.js Bild. Drache, Herz und Figuren kommen aus eggdragon/. Klänge: vorhandene aus dem Sound-Kit „Murmel“, keine Musik, kein Grundgeräusch.
 */
(function () {
'use strict';
const O = EBS.OneMissing, { fmtInt } = EBS.util;
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.4, ...o });
/** Reihenfolge = Vorrang. */
const EVENTS = {
  click: { label: 'Das Herz sitzt', ...S('ed1-click', 0.28) },
  glass: { label: 'Glas springt weg', ...S('ed1-glass', 0.22, { minGap: 2 }) },
  roar: { label: 'Drache brüllt', ...S('ed1-roar', 0.26, { minGap: 2 }) },
  back: { label: 'Rücklauf', ...S('mk1-rewind', 0.17, { minGap: 2 }) },
  win: { label: 'Der Drache freut sich (Akkord)', ...S('mk1-win', 0.19, { semis: -2, minGap: 3 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.13, { semis: -2, minGap: 2 }) },
  beat: { label: 'Herzschlag', ...S('ed1-beat', 0.32) },
  eyes: { label: 'Augen gehen auf', ...S('ed1-eyes', 0.19, { minGap: 2 }) },
  missing: { label: 'Eine Murmel fehlt', ...S('ed1-missing', 0.24, { minGap: 2 }) },
  crack: { label: 'Glas bekommt Risse', ...S('mk1-snap', 0.11, { semis: -4 }) },
  bark: { label: 'PIP bellt', ...S('mk1-bark', 0.15) },
  yawn: { label: 'CHONK wacht auf', ...S('cd1-meow', 0.14, { semis: 3, minGap: 3 }) },
  found: { label: 'Das Herz kommt zum Vorschein', ...S('ed1-found', 0.18, { minGap: 2 }) },
  kick: { label: 'PIP tritt das Herz', ...S('mk1-spring-0', 0.12, { semis: -3, minGap: 1 }) },
  fly: { label: 'Das Herz fliegt', ...S('ed1-fly', 0.18, { minGap: 2 }) },
  mile: { label: 'Je tausend Murmeln (steigend)', ...S('ed1-part', 0.12, { scale: [0, 2, 4, 7], minGap: 0.5 }) },
  tick: { label: 'Die letzten Murmeln (steigend)', ...S('cd1-tok-1', 0.13, { scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 12, 14, 16, 17, 19], minGap: 0.1 }) },
  huh: { label: 'PIP wundert sich', ...S('mk1-heave', 0.1, { semis: 3, minGap: 2 }) },
  title: { label: 'Schrift im ersten Bild', ...S('mk1-stomp', 0.15, { minGap: 1 }) },
  ask: { label: 'Frage erscheint', ...S('mk1-stomp', 0.1, { semis: 3, minGap: 1 }) },
  pour: { label: 'Murmeln rauschen in den Drachen', ...S(['ed1-pour-0', 'ed1-pour-1', 'ed1-pour-2'], 0.11, { minGap: 1 }) },
};
const ORDER = Object.keys(EVENTS);
/** Fester Mischplan: höchstens drei Klänge in 0,4 s. Das Rauschen folgt der Menge im Ei und endet mit ihr. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], last = new Map(), near = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.3, Math.min(0.3, ((e.x || 0) / 1080 - 0.5) * 0.6)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  for (const { e, d } of cand) {
    const prev = last.get(e.type); if (prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) continue; if (e.type === 'pour') { d.gain = 0.2 + 0.8 * e.v; last.set(e.type, e.step); continue; }
    while (near.length && e.step - near[0] > 24) near.shift(); if (near.length >= 3) continue; near.push(e.step); d.gain = Math.min(1, e.v); last.set(e.type, e.step);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
const SOUND = { events: EVENTS, keyCount: ORDER.length - 1, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 };
EBS.registerScenario({
  id: 'onemissing', title: '1 Marble Is Missing (Short, in Arbeit)', defaults: {}, normalizeParams: () => ({}), controls: [],
  supportsCamera: true, supportsClips: true, audio: SOUND, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: (cfg) => ({ advance: () => ({ done: true, durationSec: Math.floor(O.T.END * cfg.video.fps + 1e-6) / cfg.video.fps }) }),
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Fest: rund 20 Sekunden, das Ende geht nahtlos in den Anfang über.' },
  create: (ctx) => new O.Simulation(ctx), createRenderer: (ctx) => O.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'home', label: 'Im Drachen', value: fmtInt(s.count) }, { key: 'egg', label: 'Noch im Ei', value: fmtInt(s.egg) }]; },
  panelNote: () => 'Festes Drehbuch im Hochformat; der Seed ändert hier nichts.',
});
O.AUDIO_EVENTS = EVENTS;
})();
