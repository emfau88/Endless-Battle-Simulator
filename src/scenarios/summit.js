/*
 * Szenario „8 Animals, 1 Mountain: Who Reaches the Top?“ (R58): Wettklettern von acht Tieren durch acht Zonen, Langvideo, Querformat.
 *
 * summit/route.js Weg, race.js Regeln, view.js Bildprogramm, cast.js Tiere und Riesen, world.js Berg und Wetterlicht, stage.js Bühne,
 * episode.js Ablauf und Bildregie, overlay.js Anzeige, renderer.js Zusammensetzung. 3D-Formen: buildoff/geo.js, Bildprogramm castles/view.js.
 * Klänge: eigene am1-*, dazu cd1-*, em1-*, bd1-* und mk1-* aus dem Sound-Kit „Murmel“. Bericht: docs/LANGVIDEO_EIGHT_ANIMALS_2026-12-27.md.
 */
(function () {
'use strict';
const M = EBS.Summit, { fmtInt } = EBS.util;
/** Ausgesuchter Lauf (scripts/summit-casting.mjs): achtzehn Führungswechsel, alle acht einmal vorn, letzter Wechsel elf Sekunden vor dem Ziel. */
const SEED = 101;
const defaults = { chapter: 'all', closeups: true };
function normalizeParams(input) { const p = { ...defaults, ...input }; return { chapter: ['all', ...M.CHAPTERS].includes(p.chapter) ? p.chapter : 'all', closeups: p.closeups !== false }; }
// ---------------------------------------------------------------- Ton
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang; bis KEY Meldungen, Riesen und der Berg, danach das Klettern. */
const EVENTS = {
  bell: { label: 'Gipfelglocke', ...S('am1-bell', 0.25, { detune: 0, minGap: 0.8 }) },
  victory: { label: 'Sieg (Fanfare)', ...S('em1-fanfare', 0.25, { detune: 0, minGap: 2 }) },
  sneeze: { label: 'Der Berg niest', ...S('am1-sneeze', 0.262, { detune: 0, minGap: 2 }) },
  avalanche: { label: 'Lawine', ...S('am1-slide', 0.25, { detune: 0, minGap: 2 }) },
  burp: { label: 'Kröte rülpst', ...S('am1-burp', 0.25, { detune: 0, minGap: 2 }) },
  hiccup: { label: 'Schluckauf des Berges', ...S('am1-hic', 0.245, { detune: 0.4, minGap: 1 }) },
  bolt: { label: 'Blitz und Donner', ...S('cd1-thunder', 0.24, { detune: 0, minGap: 1 }) },
  roar: { label: 'Yeti brüllt zu laut', ...S('em1-roar', 0.25, { semis: -2, detune: 0, minGap: 2 }) },
  inhale: { label: 'Der Berg holt Luft', ...S('am1-inhale', 0.225, { detune: 0, minGap: 2 }) },
  eyes: { label: 'Der Berg macht die Augen auf', ...S('am1-eyes', 0.218, { detune: 0, minGap: 1 }) },
  sorry: { label: 'Der Berg entschuldigt sich', ...S('am1-sorry', 0.211, { detune: 0, minGap: 1 }) },
  quake: { label: 'Magenknurren', ...S('am1-stomach', 0.25, { detune: 0, minGap: 2 }) },
  snore: { label: 'Der Berg schnarcht', ...S('am1-snore', 0.225, { detune: 0, minGap: 2 }) },
  gorilla: { label: 'Gorilla trommelt', ...S('am1-gorilla', 0.234, { detune: 0, minGap: 2 }) },
  toad: { label: 'Riesenkröte quakt', ...S('am1-toad', 0.24, { detune: 0, minGap: 2 }) },
  eagle: { label: 'Riesenadler ruft', ...S('am1-eagle', 0.187, { detune: 0, minGap: 2 }) },
  yeti: { label: 'Yeti lacht', ...S('am1-yeti', 0.234, { detune: 0, minGap: 2 }) },
  flood: { label: 'Flut stürzt herab', ...S('bd1-crash', 0.211, { detune: 0, minGap: 2 }) },
  floodwarn: { label: 'Es rauscht von oben', ...S('bd1-swell', 0.187, { detune: 0, minGap: 2 }) },
  rockwarn: { label: 'Steinschlag kündigt sich an', ...S('em1-rumble', 0.211, { semis: 2, detune: 0, minGap: 2 }) },
  rumble: { label: 'Der Berg rührt sich', ...S('em1-rumble', 0.225, { semis: -3, detune: 0, minGap: 2 }) },
  storm: { label: 'Sturm zieht auf', ...S('bd1-wind', 0.187, { detune: 0, minGap: 2 }) },
  gust: { label: 'Gewitterwolke pustet', ...S('am1-gust', 0.211, { detune: 0.4, minGap: 1.5 }) },
  bees: { label: 'Bienen verfolgen den Ersten', ...S('am1-buzz', 0.156, { detune: 0.6, minGap: 1.5 }) },
  psst: { label: 'Stinktier: Pffft', ...S('am1-psst', 0.203, { detune: 0, minGap: 1 }) },
  skunk: { label: 'Stinktier erscheint', ...S('mk1-chitter', 0.156, { semis: -4, detune: 0, minGap: 2 }) },
  cough: { label: 'Alle husten', ...S('am1-cough', 0.172, { detune: 0, minGap: 1.5 }) },
  snicker: { label: 'BANDIT kichert', ...S('cd1-mole', 0.187, { semis: 4, detune: 0, minGap: 1.5 }) },
  tongue: { label: 'Krötenzunge', ...S('am1-tongue', 0.218, { detune: 0.6, minGap: 0.6 }) },
  yum: { label: 'BAO findet Honig', ...S('am1-yum', 0.187, { detune: 0, minGap: 1.5 }) },
  ribbit: { label: 'HOPS surft', ...S('am1-ribbit', 0.187, { detune: 0, minGap: 1.5 }) },
  trumpet: { label: 'PEANUT trompetet', ...S('em1-trumpet', 0.187, { semis: 3, detune: 0, minGap: 1.5 }) },
  grab: { label: 'Adler greift zu', ...S('mk1-heave', 0.187, { semis: -3, detune: 0, minGap: 1 }) },
  kite: { label: 'Ein Tier wird zum Drachen', ...S('am1-whee', 0.172, { semis: 2, detune: 0.6, minGap: 1.2 }) },
  whee: { label: 'Huiii!', ...S('am1-whee', 0.164, { detune: 1.5, minGap: 1.2 }) },
  hive: { label: 'Bienennest fällt', ...S('mk1-thud', 0.187, { detune: 0, minGap: 1 }) },
  snowhit: { label: 'Schneeball trifft', ...S('cd1-snow', 0.187, { semis: 5, detune: 0.8, minGap: 0.6 }) },
  cheese: { label: 'Ausgerutscht auf GARYs Käse', ...S('cd1-eek', 0.187, { detune: 0, minGap: 2 }) },
  garygo: { label: 'GARY schwebt vorbei', ...S('cd1-gary', 0.156, { detune: 0, minGap: 2 }) },
  nap: { label: 'SPEEDY schläft ein', ...S('mk1-purr', 0.156, { semis: -3, detune: 0, minGap: 2 }) },
  boom: { label: 'Feuerwerk', ...S('bd1-firework', 0.156, { detune: 1.5, minGap: 0.4 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.172, { detune: 0.3, minGap: 1 }) },
  news: { label: 'Meldung', ...S('bd1-news', 0.133, { detune: 0, minGap: 2 }) },
  zone: { label: 'Neue Zone', ...S('bd1-layer', 0.133, { detune: 0, minGap: 2, scale: [0, 0, 2, 2, 4, 4, 5, 7] }) },
  go: { label: 'Los geht es', ...S('am1-climb', 0.203, { detune: 0, minGap: 1 }) },
  tick: { label: 'Countdown', ...S('mk1-stomp', 0.156, { detune: 0, minGap: 0.4 }) },
  warn: { label: 'Gleich passiert etwas (drei leise Schläge)', ...S('mk1-stomp', 0.101, { semis: 5, detune: 0, minGap: 0.5 }) },
  hero: { label: 'Tier wird vorgestellt', ...S('mk1-stomp', 0.14, { detune: 0, minGap: 0.3, scale: [0, 2, 4, 5, 7, 9, 11, 12] }) },
  pick: { label: 'Wähle dein Tier', ...S('bd1-layer', 0.14, { detune: 0, minGap: 1 }) },
  cut: { label: 'Blick voraus', ...S('mk1-whoosh', 0.125, { semis: -2, detune: 0, minGap: 1 }) },
  gary: { label: 'GARY freut sich', ...S('cd1-garyhappy', 0.187, { detune: 0, minGap: 1.5 }) },
  arrive: { label: 'Ein Tier kommt oben an', ...S('bd1-lead', 0.117, { semis: 3, detune: 0, minGap: 0.6 }) },
  lead: { label: 'Führungswechsel', ...S('bd1-lead', 0.117, { detune: 0, minGap: 2, scale: [0, 2, 0, 2, 0, 2, 0, 2] }) },
  rock: { label: 'Felsbrocken schlägt auf', ...S(['cd1-stone-0', 'cd1-stone-1'], 0.172, { semis: -3, detune: 1, minGap: 0.4 }) },
  coco: { label: 'Kokosnuss rollt los', ...S('am1-coco', 0.156, { detune: 1.2, minGap: 0.5 }) },
  throw: { label: 'Yeti wirft', ...S('mk1-whoosh', 0.109, { detune: 0.8, minGap: 0.6 }) },
  poof: { label: 'Schneeball verfehlt', ...S('cd1-snow', 0.101, { semis: 8, detune: 1, minGap: 0.6 }) },
  hoof: { label: 'GUS hüpft von Stein zu Stein', ...S('am1-hoof', 0.164, { detune: 1, minGap: 0.2 }) },
  kick: { label: 'Tritt oder Kopfstoß', ...S('cd1-ram', 0.14, { semis: 5, detune: 0.6, minGap: 0.6 }) },
  vine: { label: 'Lianenschwung', ...S('am1-vine', 0.14, { detune: 0.8, minGap: 0.8 }) },
  splash: { label: 'Platsch', ...S('am1-splash', 0.148, { detune: 1.2, minGap: 0.35 }) },
  bonk: { label: 'Am Kopf getroffen', ...S('bd1-bonk', 0.14, { detune: 1.5, minGap: 0.4 }) },
  boing: { label: 'Hüpfer', ...S('cd1-boing', 0.109, { detune: 1.5, minGap: 0.6 }) },
  twang: { label: 'Seil oder Bambus schnellt zurück', ...S('cd1-twang', 0.117, { detune: 1.2, minGap: 0.5 }) },
  slip: { label: 'Ausrutscher', ...S('bd1-slip', 0.109, { detune: 1.2, minGap: 0.6 }) },
  fall: { label: 'Fällt eine Ebene tiefer', ...S('bd1-slip', 0.117, { semis: -4, detune: 1.2, minGap: 0.6 }) },
  jump: { label: 'Sprung', ...S(['mk1-spring-0', 'mk1-spring-1'], 0.078, { detune: 1, minGap: 0.5 }) },
  grip: { label: 'Griff an der Kletterstelle (vordere vier)', ...S('am1-hoof', 0.07, { semis: -7, detune: 0, minGap: 2.6, scale: [0, 2, 4, 5, 7, -5, 9, -3] }) },
  leaf: { label: 'Schritt auf Waldboden (vordere drei)', ...S('am1-step-leaf', 0.036, { detune: 1.4, minGap: 0.24 }) },
  stone: { label: 'Schritt auf Fels (vordere drei)', ...S('am1-step-stone', 0.036, { detune: 1.4, minGap: 0.24 }) },
  snow: { label: 'Schritt im Schnee (vordere drei)', ...S('am1-step-snow', 0.038, { detune: 1.4, minGap: 0.24 }) },
  bird: { label: 'Vogel ruft', ...S('am1-bird', 0.07, { semis: -2, detune: 2, minGap: 3 }) },
  hoot: { label: 'Eule ruft', ...S('am1-hoot', 0.08, { detune: 1, minGap: 3 }) },
  breeze: { label: 'Böe am Hang', ...S('bd1-wind', 0.075, { semis: -2, detune: 1.5, minGap: 3 }) },
  land: { label: 'Landung', ...S('cd1-slap', 0.086, { semis: -4, detune: 1.2, minGap: 0.4 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('rock'), MIX = { win: 0.3, max: 3, hitWin: 0.16, hitMax: 1 };
/** Fester Mischplan: höchstens drei Klänge je 0,3 s, wichtige zuerst, Klettergeräusche darunter, Stereo nach Ort. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], taken = [], hits = [];
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const near = (list, step, w, max) => { let n = 0; for (let i = list.length - 1; i >= 0 && n < max; i--) if (Math.abs(list[i] - step) < w * 60) n++; else if (list[i] < step - w * 60 - 3600) break; return n; };
  for (const pass of [0, 1, 2]) {
    const last = new Map(), mine = [];
    for (const { e, d, rank } of cand) {
      if ((M.SOFT.has(e.type) ? 2 : rank < KEY ? 0 : 1) !== pass) continue; const prev = last.get(e.type); if ((prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) || near(mine, e.step, MIX.win, MIX.max) >= MIX.max) continue;
      // Schritte und Naturlaute füllen nur Lücken und verdrängen keinen anderen Klang.
      if (pass === 2 && taken.some((s) => e.step - s > -12 && e.step - s < 36)) continue;
      if (pass) { if (near(hits, e.step, MIX.hitWin, MIX.hitMax) >= MIX.hitMax) continue; hits.push(e.step); }
      // Klettergeräusche treten zurück, solange ein Riese, der Berg oder eine Meldung klingt.
      d.gain = pass && taken.some((s) => e.step - s >= -6 && e.step - s < 60) ? 0.6 : 1; last.set(e.type, e.step); mine.push(e.step);
    }
    if (!pass) taken.push(...mine);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende des Schlussbilds. */
function exportPlan(cfg, world) {
  const sim = new M.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 3600 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('8 Animals, 1 Mountain: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'summit', title: '8 Animals, 1 Mountain: Who Reaches the Top?', defaults, normalizeParams,
  controls: [
    { key: 'chapter', label: 'Teil', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['intro', 'Auftakt'], ['race', 'Ganzes Rennen'], ['finale', 'Der Berg wacht auf und Gipfel']] },
    { key: 'closeups', label: 'Nahaufnahmen', type: 'check' },
  ],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 10.5, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new M.Simulation(ctx), createRenderer: (ctx) => M.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.summary }, { key: 'order', label: 'Reihenfolge', value: s.order.join(' · ') }, { key: 'top', label: 'Höchster Stand', value: `${fmtInt(Math.max(...s.meters))} m` }, { key: 'leads', label: 'Führungswechsel', value: fmtInt(s.leads) }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(M, { defaults, normalizeParams, SEED, AUDIO_EVENTS: EVENTS });
})();
