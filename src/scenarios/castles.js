/*
 * Szenario „Cats vs Dogs: Whose Castle Survives?“ (R57): Belagerung zweier Tierburgen als Langvideo, Querformat.
 *
 * castles/war.js Regeln, rubble.js Trümmer (nur Bild), cast.js Tiere, world.js Tal und Burgsteine, stage.js Bühne,
 * episode.js Ablauf und Bildregie, overlay.js Anzeige, renderer.js Zusammensetzung. 3D-Formen und Bildprogramm: buildoff/geo.js, view.js.
 * Klänge: eigene cd1-*, dazu em1-*, bd1-* und mk1-* aus dem Sound-Kit „Murmel“. Bericht: docs/LANGVIDEO_CATS_DOGS_CASTLES_2026-12-26.md.
 */
(function () {
'use strict';
const C = EBS.Castles, { fmtInt } = EBS.util;
/** Ausgesuchter Lauf (scripts/castles-casting.mjs): neunzehn Führungswechsel, beide Fahnen am Ende gleich hoch. */
const SEED = 202;
const defaults = { chapter: 'all', closeups: true };
function normalizeParams(input) { const p = { ...defaults, ...input }; return { chapter: ['all', ...C.CHAPTERS].includes(p.chapter) ? p.chapter : 'all', closeups: p.closeups !== false }; }
// ---------------------------------------------------------------- Ton
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang; bis KEY Meldungen, Ungeheuer und stürzende Türme, danach Kriegslärm. */
const EVENTS = {
  win: { label: 'Die letzte Fahne fällt', ...S('cd1-flagfall', 0.258, { detune: 0, minGap: 2 }) },
  victory: { label: 'Sieg (Fanfare)', ...S('em1-fanfare', 0.265, { detune: 0, minGap: 2 }) },
  siege: { label: 'Keine Reparaturen mehr (Horn)', ...S('em1-horn', 0.218, { detune: 0, minGap: 2 }) },
  narrow: { label: 'Gleich fällt eine Fahne (Trommelwirbel)', ...S('em1-drum', 0.187, { detune: 0, minGap: 2 }) },
  crash: { label: 'Turm stürzt ein', ...S('cd1-crash', 0.258, { detune: 0.6, minGap: 0.8 }) },
  ram: { label: 'Kopfstoß', ...S('cd1-ram', 0.245, { detune: 0.3, minGap: 0.6 }) },
  paw: { label: 'Tatzenhieb', ...S('cd1-paw', 0.245, { detune: 0.3, minGap: 0.6 }) },
  snowhit: { label: 'Schneeball platzt', ...S('cd1-snow', 0.245, { detune: 0.3, minGap: 0.4 }) },
  roar: { label: 'Drache brüllt', ...S('em1-roar', 0.265, { detune: 0, minGap: 2 }) },
  bigmeow: { label: 'Riesenkätzchen miaut', ...S('cd1-meow', 0.25, { detune: 0, minGap: 1.5 }) },
  bigbark: { label: 'Riesenwelpe bellt', ...S('cd1-woof', 0.231, { detune: 0.3, minGap: 1 }) },
  bark: { label: 'PIP bellt das Kätzchen weg', ...S('cd1-bark', 0.25, { detune: 0, minGap: 1.5 }) },
  bolt: { label: 'Blitz und Donner', ...S('cd1-thunder', 0.231, { detune: 0.8, minGap: 0.9 }) },
  pop: { label: 'Es war eine Falle', ...S('cd1-trap', 0.265, { detune: 0, minGap: 1.5 }) },
  flame: { label: 'Drachenfeuer', ...S('em1-flame', 0.25, { detune: 0.4, minGap: 1.2 }) },
  goat: { label: 'Riesenziege meckert', ...S('cd1-goat', 0.211, { detune: 0.5, minGap: 1.5 }) },
  gallop: { label: 'Galopp', ...S('cd1-gallop', 0.218, { detune: 0.2, minGap: 1.2 }) },
  mole: { label: 'Maulwurf kichert', ...S('cd1-mole', 0.211, { detune: 0, minGap: 1.5 }) },
  dig: { label: 'Der Boden wölbt sich', ...S('em1-rumble', 0.218, { semis: 4, detune: 0.2, minGap: 1.5 }) },
  squeak: { label: 'Maulwurf taucht ab', ...S('mk1-squeak', 0.133, { semis: -5, detune: 0, minGap: 1.5 }) },
  rumble: { label: 'Gewitter zieht auf', ...S('em1-rumble', 0.234, { detune: 0, minGap: 2 }) },
  roll: { label: 'Schneebälle rollen an', ...S('bd1-roll', 0.25, { semis: -2, detune: 0, minGap: 2 }) },
  wag: { label: 'Riesenschwanz fegt', ...S('cd1-wag', 0.218, { detune: 0.6, minGap: 0.45 }) },
  eek: { label: 'Kätzchen erschrickt', ...S('cd1-eek', 0.218, { detune: 0, minGap: 1.5 }) },
  fetch: { label: 'Hol das Stöckchen', ...S('cd1-boing', 0.187, { detune: 0, minGap: 1.5 }) },
  gift: { label: 'Geschenk rollt an', ...S('cd1-gift', 0.187, { detune: 0, minGap: 2 }) },
  shake: { label: 'Geschenk wackelt', ...S('mk1-shake', 0.156, { semis: -4, detune: 0, minGap: 1.5 }) },
  topple: { label: 'Turm neigt sich', ...S('cd1-topple', 0.203, { detune: 0.8, minGap: 1.2 }) },
  boom: { label: 'Feuerwerk', ...S('bd1-firework', 0.172, { detune: 1.5, minGap: 0.4 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.172, { detune: 0.3, minGap: 1 }) },
  news: { label: 'Meldung', ...S('bd1-news', 0.156, { detune: 0, minGap: 2 }) },
  go: { label: 'Feuer frei!', ...S('cd1-heave', 0.234, { detune: 0, minGap: 1 }) },
  tick: { label: 'Countdown', ...S('mk1-stomp', 0.156, { detune: 0, minGap: 0.4 }) },
  warn: { label: 'Gleich passiert etwas (drei leise Schläge)', ...S('mk1-stomp', 0.101, { semis: 5, detune: 0, minGap: 0.5 }) },
  hero: { label: 'König erscheint', ...S('mk1-stomp', 0.156, { detune: 0, minGap: 0.5, scale: [0, 4] }) },
  pick: { label: 'Wähle deine Seite', ...S('bd1-layer', 0.156, { detune: 0, minGap: 1 }) },
  flagdrop: { label: 'Fahne rutscht tiefer', ...S('cd1-flagdrop', 0.156, { detune: 0, minGap: 0.8 }) },
  lead: { label: 'Führungswechsel', ...S('bd1-lead', 0.14, { detune: 0, minGap: 1.5, scale: [0, 2] }) },
  storks: { label: 'Störche klappern', ...S('cd1-stork', 0.172, { detune: 0, minGap: 1.5 }) },
  beavers: { label: 'Biber kommen', ...S('mk1-chitter', 0.14, { semis: -6, detune: 0, minGap: 2 }) },
  cut: { label: 'Blick voraus', ...S('mk1-whoosh', 0.14, { semis: -2, detune: 0, minGap: 1 }) },
  garyhappy: { label: 'GARY freut sich', ...S('cd1-garyhappy', 0.187, { detune: 0, minGap: 1.5 }) },
  gary: { label: 'GARYs Picknick ist hin', ...S('cd1-gary', 0.156, { detune: 0.4, minGap: 2.5 }) },
  bighit: { label: 'Schweres Geschoss trifft', ...S('mk1-crumble', 0.177, { semis: -4, detune: 1, minGap: 0.45 }) },
  burn: { label: 'Steine glühen', ...S('mk1-burn', 0.109, { semis: -3, detune: 0.8, minGap: 0.6 }) },
  bigshot: { label: 'Katapult wirft schwer', ...S('cd1-heave', 0.122, { detune: 0.8, minGap: 0.5 }) },
  hit: { label: 'Geschoss trifft', ...S(['cd1-stone-0', 'cd1-stone-1'], 0.156, { detune: 1.2, minGap: 0.35 }) },
  bomb: { label: 'Geschoss trifft Baumeister', ...S('bd1-bonk', 0.125, { semis: -5, detune: 1, minGap: 0.4 }) },
  shot: { label: 'Katapult wirft', ...S('cd1-twang', 0.117, { detune: 1, minGap: 0.4 }) },
  roof: { label: 'Turmdach fällt', ...S('cd1-topple', 0.125, { semis: 5, detune: 0.5, minGap: 1 }) },
  thud: { label: 'Geschoss prallt auf', ...S('cd1-slap', 0.101, { semis: -5, detune: 1, minGap: 0.4 }) },
  slap: { label: 'Biber klopft fest', ...S('cd1-slap', 0.125, { detune: 0.8, minGap: 0.25 }) },
  drop: { label: 'Storch lässt Stein fallen', ...S('bd1-place-0', 0.133, { detune: 0.8, minGap: 0.25 }) },
  bonk: { label: 'Baumeister landet auf dem Kopf', ...S('bd1-bonk', 0.117, { detune: 1.5, minGap: 0.6 }) },
  place: { label: 'Stein sitzt (steigt mit der Höhe)', ...S(['bd1-place-0', 'bd1-place-1'], 0.066, { detune: 0.5, minGap: 0.42, scale: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }) },
  toss: { label: 'Stein hochgeworfen', ...S('mk1-whoosh', 0.027, { semis: 3, detune: 0.8, minGap: 1.1 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('bighit'), MIX = { win: 0.3, max: 4, hitWin: 0.16, hitMax: 1 };
/** Fester Mischplan: höchstens vier Klänge je 0,3 s, wichtige zuerst, Kriegslärm darunter, Stereo nach Ort. */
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
      // Kriegslärm tritt zurück, solange eine Meldung oder ein Ungeheuer klingt.
      d.gain = pass && taken.some((s) => e.step - s >= -6 && e.step - s < 60) ? 0.55 : 1; last.set(e.type, e.step); mine.push(e.step);
    }
    if (!pass) taken.push(...mine);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende des Schlussbilds. */
function exportPlan(cfg, world) {
  const sim = new C.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 3600 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Cats vs Dogs: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'castles', title: 'Cats vs Dogs: Whose Castle Survives?', defaults, normalizeParams,
  controls: [
    { key: 'chapter', label: 'Teil', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['intro', 'Auftakt'], ['war', 'Ganzer Krieg'], ['finale', 'Belagerung und Sieg']] },
    { key: 'closeups', label: 'Nahaufnahmen', type: 'check' },
  ],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 10.5, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new C.Simulation(ctx), createRenderer: (ctx) => C.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.summary }, ...C.TEAMS.map((t, i) => ({ key: t.name, label: `Team ${t.name}`, value: `${fmtInt(s.stones[i])} Steine · ${fmtInt(s.lost[i])} verloren · Fahne auf ${s.flags[i]}` })), { key: 'leads', label: 'Führungswechsel', value: fmtInt(s.leads) }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(C, { defaults, normalizeParams, SEED, AUDIO_EVENTS: EVENTS });
})();
