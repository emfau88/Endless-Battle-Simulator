/*
 * Szenario „8 Colors, 1 Cup“ (R61): Acht Farben schütten Tausende Murmeln in einen Becher mit Gesicht; wer am Ende die meisten darin hat, gewinnt.
 * Acht Runden mit eigenem Aufbau, ein Leck in der Mitte, Auszählung in acht Röhren. Langvideo, Querformat. Niemand scheidet aus.
 *
 * colorcup/solver.js Murmelphysik, stage.js Maße und Aufbauten, episode.js Regeln und Ablauf, art.js Zeichnungen, renderer.js Bild und Kamera.
 * Figuren PIP und CHONK aus „How Many Is Too Many“. Ton: nur vorhandene eigene Klänge, keine Musik. Bericht: docs/LANGVIDEO_COLOR_CUP_2026-12-30.md.
 */
(function () {
'use strict';
const C = EBS.ColorCup, { fmtInt } = EBS.util;
/** Ausgesuchter Lauf aus der Messung vom 30.12.2026: Länge und Endstand (Reihenfolge wie C.NAMES); der Test vergleicht beides mit der Rechnung. */
C.FINAL = { seed: 4, endSec: 341.68333333335124, final: [409, 415, 319, 398, 416, 383, 375, 303] };
const defaults = { start: 'all' }, normalizeParams = () => ({ start: 'all' });
// ---------------------------------------------------------------- Ton: weich und sparsam; das Rieseln ist ein ruhiger Teppich, kein Klang je Murmel
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang. */
const EVENTS = {
  win: { label: 'Sieger steht fest (Akkord)', ...S('mk1-win', 0.2, { semis: -2, minGap: 3 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.12, { semis: -2, minGap: 1.5 }) },
  pop: { label: 'Pflaster springt ab', ...S('ck1-pop', 0.24, { semis: -2, minGap: 2 }) },
  plug: { label: 'Leck ist dicht', ...S('mk1-snap', 0.17, { minGap: 2 }) },
  panic: { label: 'Becher erschrickt', ...S('cd1-eek', 0.13, { minGap: 2 }) },
  land: { label: 'CHONK landet auf dem Deckel', ...S('ck1-land', 0.2, { minGap: 1 }) },
  burp: { label: 'Becher rülpst', ...S('cd1-burp', 0.17, { minGap: 2 }) },
  full: { label: 'Becher ist voll', ...S('ed1-found', 0.17, { minGap: 2 }) },
  sigh: { label: 'Becher atmet auf', ...S('mk1-phew', 0.15, { minGap: 2 }) },
  bark: { label: 'PIP bellt', ...S('mk1-bark', 0.14, { minGap: 0.8 }) },
  place: { label: 'Farbe hört auf zu wachsen (steigend)', ...S('ed1-part', 0.15, { scale: [0, 2, 4, 5, 7, 9, 11, 12], minGap: 0.5 }) },
  round: { label: 'Rundensieg (steigend)', ...S('ed1-part', 0.15, { scale: [0, 2, 4, 5, 7, 9, 12, 12], minGap: 1.5 }) },
  reverse: { label: 'Förderband dreht um', ...S('ed1-lever', 0.17, { semis: 2, minGap: 0.8 }) },
  hide: { label: 'Punkte werden verdeckt', ...S('ed1-missing', 0.17, { minGap: 2 }) },
  lever: { label: 'Hebel', ...S('ed1-lever', 0.18, { minGap: 1 }) },
  jump: { label: 'CHONK springt', ...S('cd1-meow', 0.13, { semis: 3, minGap: 1.5 }) },
  slide: { label: 'Deckel schiebt sich zu', ...S('ck1-slide', 0.15, { minGap: 2 }) },
  creak: { label: 'Pflaster knarzt', ...S('ck1-squeeze', 0.13, { semis: -2, minGap: 0.8 }) },
  run: { label: 'Becher rennt', ...S('cd1-gallop', 0.11, { semis: 4, minGap: 1.4 }) },
  lead: { label: 'Neue Führung', ...S('bd1-lead', 0.1, { minGap: 4 }) },
  wave: { label: 'Welle: alle Klappen auf', ...S(['mk1-gate-0', 'mk1-gate-1'], 0.12, { semis: -2, minGap: 1.5 }) },
  gates: { label: 'Klappen', ...S('ed1-valve', 0.13, { minGap: 1 }) },
  shuffle: { label: 'Tanks tauschen', ...S('mk1-whoosh', 0.12, { semis: -4, minGap: 1.5 }) },
  build: { label: 'Aufbau sitzt', ...S('mk1-stomp', 0.12, { semis: 2, minGap: 1.5 }) },
  title: { label: 'Schrift', ...S('mk1-stomp', 0.12, { minGap: 0.5 }) },
  pick: { label: 'Such dir eine Farbe aus', ...S('ed1-first', 0.14, { minGap: 2 }) },
  whoosh: { label: 'Umblenden', ...S('mk1-whoosh', 0.12, { semis: -4, minGap: 1 }) },
  purr: { label: 'CHONK schnurrt', ...S('mk1-purr', 0.1, { minGap: 4 }) },
  boing: { label: 'Trampolin', ...S('cd1-boing', 0.065, { scale: [0, 3], minGap: 0.55 }) },
  bump: { label: 'Flipper', ...S(['cd1-tok-0', 'cd1-tok-1', 'cd1-tok-2'], 0.07, { scale: [0, 2, 4, 7, 9], minGap: 0.16 }) },
  pour: { label: 'Rieseln', ...S(['ed1-pour-0', 'ed1-pour-1', 'ed1-pour-2'], 0.075, { minGap: 1.2 }) },
};
const ORDER = Object.keys(EVENTS);
/** Fester Mischplan: höchstens drei Klänge in 0,4 s, das Rieseln läuft leise darunter mit. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], last = new Map(), near = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 960) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  for (const { e, d } of cand) {
    const prev = last.get(e.type); if (prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) continue; if (e.type === 'pour') { d.gain = 0.35 + 0.65 * e.v; last.set(e.type, e.step); continue; }
    while (near.length && e.step - near[0] > 24) near.shift(); if (near.length >= 3) continue; near.push(e.step); d.gain = Math.min(1, e.v); last.set(e.type, e.step);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
const SOUND = { events: EVENTS, keyCount: ORDER.length - 1, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5 };
/** Länge: für den ausgesuchten Lauf fest hinterlegt, sonst wird der Ablauf einmal gerechnet. */
function exportPlan(cfg, world) {
  const fps = cfg.video.fps, cut = (t) => Math.floor(t * fps + 1e-6) / fps; let sim = null;
  return { advance() {
    if (C.FINAL && cfg.seed === C.FINAL.seed) return { done: true, durationSec: cut(C.FINAL.endSec) };
    sim = sim || new C.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 }); for (let i = 0; i < 600 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('8 Colors, 1 Cup: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: cut(sim.t) };
  } };
}
EBS.registerScenario({
  id: 'colorcup', title: '8 Colors, 1 Cup: Who Fills It First? (in Arbeit)', defaults, normalizeParams, controls: [],
  supportsCamera: true, supportsClips: true, audio: SOUND, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new C.Simulation(ctx), createRenderer: (ctx) => C.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'cup', label: 'Im Becher', value: fmtInt(s.total) }, { key: 'round', label: 'Runde', value: `${s.round} von 8` }, { key: 'lead', label: 'Vorn', value: sim.hidden ? '?' : C.NAMES[sim.rank[0]] }]; },
  panelNote: () => 'Jede Farbe steht in den acht Runden einmal auf jedem Platz. Niemand scheidet aus.',
});
Object.assign(C, { defaults, normalizeParams, AUDIO_EVENTS: EVENTS });
})();
