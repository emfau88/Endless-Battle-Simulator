/*
 * Szenario „Beach vs Desert: Which Pyramid Wins?“ (R55): Bauwettlauf zweier Teams als Langvideo, Querformat.
 *
 * buildoff/race.js Regeln, geo.js 3D-Formen, view.js Bildprogramm (WebGL2), world.js Landschaft und Modelle, stage.js Bühne,
 * episode.js Ablauf und Bildregie, overlay.js Anzeige, renderer.js Zusammensetzung.
 * Klänge: eigene bd1-* und weiche Klänge aus dem Sound-Kit „Murmel“. Bericht: docs/LANGVIDEO_BEACH_DESERT_2026-12-25.md.
 */
(function () {
'use strict';
const B = EBS.BuildOff, { fmtInt } = EBS.util;
/** Ausgesuchter Lauf (scripts/buildoff-casting.mjs): fünfzehn Führungswechsel, beide Anführer steigen fast gleichzeitig auf. */
const SEED = 145;
const defaults = { chapter: 'all', closeups: true };
function normalizeParams(input) { const p = { ...defaults, ...input }; return { chapter: ['all', ...B.CHAPTERS].includes(p.chapter) ? p.chapter : 'all', closeups: p.closeups !== false }; }
// ---------------------------------------------------------------- Ton
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang; bis KEY Meldungen und Ungeheuer, danach Baulärm. */
const EVENTS = {
  win: { label: 'Sieg (Fanfare)', ...S('em1-fanfare', 0.34, { detune: 0, minGap: 2 }) },
  laststone: { label: 'Letzter Stein (Trommelwirbel)', ...S('em1-drum', 0.26, { detune: 0, minGap: 2 }) },
  crash: { label: 'Welle bricht', ...S('bd1-crash', 0.36, { detune: 0.3, minGap: 1 }) },
  blast: { label: 'Kugel schlägt ein', ...S('mk1-crumble', 0.34, { semis: -4, detune: 0.4, minGap: 0.6 }) },
  shot: { label: 'Kanone', ...S('bd1-cannon', 0.38, { detune: 0.2, minGap: 0.6 }) },
  smash: { label: 'Käferkugel kracht hinein', ...S('mk1-crumble', 0.36, { semis: -5, detune: 0, minGap: 1 }) },
  worm: { label: 'Sandwurm brüllt', ...S('bd1-worm', 0.34, { detune: 0.2, minGap: 2 }) },
  pinch: { label: 'Riesenschere', ...S('bd1-snip', 0.32, { detune: 0.5, minGap: 0.6 }) },
  chomp: { label: 'Wurm beißt zu', ...S('bd1-chomp', 0.32, { detune: 0.5, minGap: 0.5 }) },
  gotcannon: { label: 'Kanone erobert', ...S('em1-horn', 0.26, { detune: 0, minGap: 2 }) },
  impact: { label: 'Meteor schlägt ein', ...S('bd1-impact', 0.28, { detune: 0.6, minGap: 0.42 }) },
  snap: { label: 'PINCHY verjagt die Krabbe', ...S('bd1-snap', 0.3, { detune: 0, minGap: 2 }) },
  yip: { label: 'FENNO ruft den Wurm zurück', ...S('bd1-yip', 0.28, { detune: 0, minGap: 2 }) },
  shower: { label: 'Meteore ziehen auf', ...S('em1-rumble', 0.3, { semis: 3, detune: 0.2, minGap: 2 }) },
  crab: { label: 'Riesenkrabbe kommt', ...S('mk1-heave', 0.26, { semis: -7, detune: 0, minGap: 2 }) },
  quake: { label: 'Boden bebt', ...S('em1-rumble', 0.3, { detune: 0.2, minGap: 2 }) },
  swell: { label: 'Meer zieht sich zurück', ...S('bd1-swell', 0.3, { detune: 0.2, minGap: 2 }) },
  wind: { label: 'Wirbelsturm', ...S('bd1-wind', 0.28, { detune: 0.5, minGap: 1.6 }) },
  whale: { label: 'Wal singt', ...S('bd1-whale', 0.27, { detune: 0.2, minGap: 1.5 }) },
  camel: { label: 'Kamel brummt', ...S('bd1-camel', 0.25, { detune: 1, minGap: 1 }) },
  gull: { label: 'Möwen', ...S('bd1-gull', 0.16, { semis: -2, detune: 1, minGap: 1.2 }) },
  roll: { label: 'Kugel rollt', ...S('bd1-roll', 0.32, { detune: 0.2, minGap: 2 }) },
  boom: { label: 'Feuerwerk', ...S('bd1-firework', 0.22, { detune: 1.5, minGap: 0.4 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.22, { detune: 0.3, minGap: 1 }) },
  news: { label: 'Meldung', ...S('bd1-news', 0.2, { detune: 0, minGap: 2 }) },
  go: { label: 'Los!', ...S('mk1-stomp', 0.26, { semis: 7, detune: 0, minGap: 1 }) },
  tick: { label: 'Countdown', ...S('mk1-stomp', 0.2, { detune: 0, minGap: 0.4 }) },
  warn: { label: 'Gleich passiert etwas (drei leise Schläge)', ...S('mk1-stomp', 0.13, { semis: 5, detune: 0, minGap: 0.5 }) },
  hero: { label: 'Anführer erscheint', ...S('mk1-stomp', 0.2, { detune: 0, minGap: 0.5, scale: [4, 0] }) },
  pick: { label: 'Wähle dein Team', ...S('bd1-layer', 0.2, { detune: 0, minGap: 1 }) },
  layer: { label: 'Ebene fertig', ...S('bd1-layer', 0.2, { detune: 0, minGap: 0.4, scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16] }) },
  lead: { label: 'Führungswechsel', ...S('bd1-lead', 0.19, { detune: 0, minGap: 1.5, scale: [2, 0] }) },
  cut: { label: 'Blick voraus', ...S('mk1-whoosh', 0.18, { semis: -2, detune: 0, minGap: 1 }) },
  dive: { label: 'Wurm taucht ab', ...S('mk1-heave', 0.18, { semis: -12, detune: 0, minGap: 2 }) },
  rise: { label: 'Anführer steigt', ...S('mk1-stomp', 0.16, { detune: 0, minGap: 0.12, scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17] }) },
  steal: { label: 'Möwe klaut einen Stein', ...S('mk1-pickup-0', 0.14, { semis: -5, detune: 0.6, minGap: 0.4 }) },
  spout: { label: 'Fontäne', ...S('bd1-spout', 0.2, { detune: 0.6, minGap: 0.4 }) },
  fall: { label: 'Meteor fällt', ...S('bd1-fall', 0.16, { detune: 1.2, minGap: 0.9 }) },
  toss: { label: 'Kamel wirft Stein ab', ...S('mk1-whoosh', 0.13, { semis: 2, detune: 0.6, minGap: 0.4 }) },
  clack: { label: 'Krabbenbeine', ...S('bd1-clack', 0.18, { detune: 0.8, minGap: 0.3 }) },
  bonk: { label: 'Träger landet auf dem Kopf', ...S('bd1-bonk', 0.17, { detune: 1.5, minGap: 0.35 }) },
  trip: { label: 'Ausrutscher', ...S('bd1-slip', 0.12, { detune: 1, minGap: 1.5 }) },
  rip: { label: 'Stein wird weggerissen', ...S('mk1-crumble', 0.13, { semis: 2, detune: 1, minGap: 0.35 }) },
  place: { label: 'Stein sitzt (steigt mit der Höhe)', ...S(['bd1-place-0', 'bd1-place-1'], 0.13, { detune: 0.5, minGap: 0.24, scale: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }) },
  pick2: { label: 'Stein aufgehoben', ...S('mk1-pickup-0', 0.035, { semis: -8, detune: 0.8, minGap: 0.9 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('bonk'), MIX = { win: 0.3, max: 4, hitWin: 0.16, hitMax: 1 };
/** Fester Mischplan: höchstens vier Klänge je 0,3 s, wichtige zuerst, Baulärm darunter, Stereo nach Ort. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], taken = [], hits = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const near = (list, step, w, max) => { let n = 0; for (let i = list.length - 1; i >= 0 && n < max; i--) if (Math.abs(list[i] - step) < w * 60) n++; else if (list[i] < step - w * 60 - 3600) break; return n; };
  for (const pass of [0, 1]) {
    const last = new Map(), mine = [];
    for (const { e, d, rank } of cand) {
      if ((rank < KEY) !== (pass === 0)) continue; const prev = last.get(e.type); if ((prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) || near(mine, e.step, MIX.win, MIX.max) >= MIX.max) continue;
      if (pass) { if (near(hits, e.step, MIX.hitWin, MIX.hitMax) >= MIX.hitMax) continue; hits.push(e.step); }
      // Baulärm tritt zurück, solange eine Meldung oder ein Ungeheuer klingt.
      d.gain = pass && taken.some((s) => e.step - s >= -6 && e.step - s < 60) ? 0.55 : 1; last.set(e.type, e.step); mine.push(e.step);
    }
    if (!pass) taken.push(...mine);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende des Schlussbilds. */
function exportPlan(cfg, world) {
  const sim = new B.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 3600 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Beach vs Desert: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'buildoff', title: 'Beach vs Desert: Which Pyramid Wins?', defaults, normalizeParams,
  controls: [
    { key: 'chapter', label: 'Teil', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['intro', 'Auftakt'], ['race', 'Rennen'], ['finale', 'Letzte Steine und Sieg']] },
    { key: 'closeups', label: 'Nahaufnahmen', type: 'check' },
  ],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 10.5, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new B.Simulation(ctx), createRenderer: (ctx) => B.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.summary }, ...B.TEAMS.map((t, i) => ({ key: t.name, label: `Team ${t.name}`, value: `${fmtInt(s.stones[i])} Steine · ${fmtInt(s.lost[i])} verloren` })), { key: 'leads', label: 'Führungswechsel', value: fmtInt(s.leads) }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(B, { defaults, normalizeParams, SEED, AUDIO_EVENTS: EVENTS });
})();
