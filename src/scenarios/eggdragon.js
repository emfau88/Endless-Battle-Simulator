/*
 * Szenario „Egg Into a Dragon“ (R59): 15.000 Murmeln laufen aus einem Ei durch eine Glasmaschine und füllen einen Drachen. Langvideo, Querformat.
 *
 * eggdragon/plan.js Formen und Rohre, solver.js Murmelphysik, home.js Endlage des ausgesuchten Laufs (Farben, Länge), episode.js Ablauf und
 * Kamera, art.js Zeichnungen, renderer.js Bild. Figuren: PIP und CHONK aus „How Many Is Too Many“.
 * Klänge: eigene ed1-*, dazu einige aus dem Sound-Kit „Murmel“. Plan und Messwerte: docs/LANGVIDEO_EGG_DRAGON_PLAN_2026-12-27.md.
 */
(function () {
'use strict';
const E = EBS.EggDragon, { fmtInt } = EBS.util;
const defaults = { start: 'all', music: 'on' };
const normalizeParams = (input) => ({ start: input && input.start === 'finale' ? 'finale' : 'all', music: input && input.music === 'off' ? 'off' : 'on' });
// ---------------------------------------------------------------- Ton: weich und sparsam; das Rieseln ist ein ruhiger Teppich, kein Klang je Murmel
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang. */
const EVENTS = {
  click: { label: 'Das Herz sitzt', ...S('ed1-click', 0.26) },
  beat: { label: 'Herzschlag', ...S('ed1-beat', 0.3) },
  roar: { label: 'Drache brüllt', ...S('ed1-roar', 0.25, { minGap: 2 }) },
  fire: { label: 'Feuerstoß', ...S('em1-flame', 0.2, { semis: -1, minGap: 2 }) },
  glass: { label: 'Glas springt weg', ...S('ed1-glass', 0.2, { minGap: 2 }) },
  eyes: { label: 'Augen gehen auf', ...S('ed1-eyes', 0.17, { minGap: 2 }) },
  win: { label: 'Er lebt (Akkord)', ...S('mk1-win', 0.2, { semis: -2, minGap: 3 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.12, { semis: -2, minGap: 2 }) },
  missing: { label: 'Eine Murmel fehlt', ...S('ed1-missing', 0.22, { minGap: 2 }) },
  bark: { label: 'PIP bellt', ...S('mk1-bark', 0.15, { minGap: 0.5 }) },
  yawn: { label: 'CHONK wacht auf', ...S('cd1-meow', 0.13, { semis: 3, minGap: 3 }) },
  found: { label: 'Das Herz kommt zum Vorschein', ...S('ed1-found', 0.16, { minGap: 2 }) },
  kick: { label: 'Tritt gegen Knäuel oder Herz', ...S('mk1-spring-0', 0.12, { semis: -3, minGap: 1 }) },
  fly: { label: 'Das Herz fliegt', ...S('ed1-fly', 0.17, { minGap: 2 }) },
  stuck: { label: 'Knäuel steckt fest', ...S('ck1-squeeze', 0.17, { semis: -4, minGap: 2 }) },
  knock: { label: 'PIP klopft ans Rohr', ...S('ed1-knock', 0.19, { scale: [0, 2, 5], minGap: 0.6 }) },
  pop: { label: 'Knäuel springt heraus', ...S('ck1-pop', 0.21, { semis: -2, minGap: 2 }) },
  plop: { label: 'Knäuel fällt in den Kasten', ...S('mk1-gulp', 0.15, { minGap: 2 }) },
  catch: { label: 'Knäuel landet wieder bei CHONK', ...S('mk1-out', 0.13, { minGap: 2 }) },
  lever: { label: 'Hebel', ...S('ed1-lever', 0.2, { minGap: 2 }) },
  valve: { label: 'Hahn geht auf', ...S('ed1-valve', 0.2, { minGap: 2 }) },
  sit: { label: 'CHONK setzt sich', ...S('ck1-land', 0.16, { minGap: 2 }) },
  first: { label: 'Erste Murmel im Drachen', ...S('ed1-first', 0.16, { minGap: 2 }) },
  empty: { label: 'Das Ei ist leer', ...S('ed1-empty', 0.18, { minGap: 2 }) },
  part: { label: 'Körperteil ist voll (steigend)', ...S('ed1-part', 0.14, { scale: [0, 2, 4, 5, 7, 9, 12], minGap: 1.5 }) },
  mile: { label: '5.000 und 10.000 Murmeln', ...S('ed1-first', 0.12, { scale: [2, 5], minGap: 2 }) },
  huh: { label: 'PIP wundert sich', ...S('mk1-heave', 0.1, { semis: 3, minGap: 2 }) },
  climb: { label: 'PIP klettert', ...S('mk1-gate-0', 0.09, { semis: -3, minGap: 2 }) },
  title: { label: 'Schrift', ...S('mk1-stomp', 0.12, { minGap: 1 }) },
  whoosh: { label: 'Rückblende', ...S('mk1-whoosh', 0.13, { semis: -4, minGap: 2 }) },
  roll: { label: 'Neues Ei rollt herein', ...S('bd1-roll', 0.18, { semis: -2, minGap: 3 }) },
  halt: { label: 'Neues Ei bleibt stehen', ...S('ck1-land', 0.13, { semis: -3, minGap: 2 }) },
  wobble: { label: 'Neues Ei wackelt', ...S('ed1-wobble', 0.17, { minGap: 2 }) },
  pour: { label: 'Rieseln', ...S(['ed1-pour-0', 'ed1-pour-1', 'ed1-pour-2'], 0.07, { minGap: 1.2 }) },
};
const ORDER = Object.keys(EVENTS);
/** Fester Mischplan: höchstens drei Klänge in 0,4 s, das Rieseln läuft leise darunter mit. bed: Verlauf der Musik, vor dem Aufwachen wird es still. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], last = new Map(), near = [], bed = [[0, 0.75]], sec = (e) => e.step / 60;
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / 1920 - 0.5) * 0.7)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  for (const { e, d } of cand) {
    const prev = last.get(e.type); if (prev !== undefined && e.step - prev < EVENTS[e.type].minGap * 60) continue; if (e.type === 'pour') { d.gain = 0.35 + 0.65 * e.v; last.set(e.type, e.step); continue; }
    while (near.length && e.step - near[0] > 24) near.shift(); if (near.length >= 3) continue; near.push(e.step); d.gain = e.type === 'beat' || e.type === 'kick' || e.type === 'fire' || e.type === 'roar' ? e.v : 1; last.set(e.type, e.step);
  }
  const at = (type, n) => events.filter((e) => e.type === type).map(sec)[n]; const to = (t, g, dur) => { if (t === undefined) return; bed.push([t, bed[bed.length - 1][1]], [t + dur, g]); };
  to(at('valve', 0), 1, 3); to(at('stuck', 0), 0.45, 1.5); to(at('pop', 0), 1, 3); to(at('missing', 0), 0.4, 1); to(at('click', 0), 0, 0.6); const w = events.filter((e) => e.type === 'win').map(sec)[0]; to(w, 1.15, 2.5);
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)), bed: bed.filter((p, i) => i === 0 || p[0] >= bed[i - 1][0]) };
}
/** Musik aus scripts/build-eggdragon-music.mjs; Vorlauf zwei Takte, danach läuft die Schleife ohne Naht. */
const SOUND = { events: EVENTS, keyCount: ORDER.length - 1, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -3.5, background: { file: 'ed1-music.ogg', label: 'Musik', volumeKey: 'music', gainDb: -5.5, referenceMaster: 100, loopStartSec: 6.666666666666667, loopEndSec: 166.66666666666666, fadeSec: 0.6 } };
/** Länge: steht mit der Endlage in home.js, sonst wird der Ablauf einmal gerechnet. */
function exportPlan(cfg, world) {
  const fps = cfg.video.fps, cut = (t) => Math.floor(t * fps + 1e-6) / fps, { T } = E; let sim = null;
  return { advance() {
    if (E.FINAL && cfg.params.start === 'all' && cfg.seed === E.SEED) return { done: true, durationSec: cut(E.FINAL.endSec) };
    sim = sim || new E.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 }); for (let i = 0; i < 600 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Egg Into a Dragon: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: cut(sim.t) };
  } };
}
E.SEED = 1;
EBS.registerScenario({
  id: 'eggdragon', title: '15,000 Marbles Turn an Egg Into a Dragon (in Arbeit)', defaults, normalizeParams,
  controls: [{ key: 'music', label: 'Hintergrundmusik', type: 'select', options: [['on', 'Leise Musik'], ['off', 'Keine Musik']] }, { key: 'start', label: 'Beginn', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['finale', 'Nur das Finale']] }],
  supportsCamera: true, supportsClips: true,
  audio: SOUND, audioForParams: (p) => (p && p.music === 'off' ? { ...SOUND, background: undefined } : SOUND), createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new E.Simulation(ctx), createRenderer: (ctx) => E.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'home', label: 'Im Drachen', value: fmtInt(s.count) }, { key: 'egg', label: 'Noch im Ei', value: fmtInt(s.egg) }, { key: 'rest', label: 'Zur Ruhe gekommen', value: fmtInt(s.asleep) }]; },
  panelNote: () => 'Die Farben gehören zu Seed 1: Jede Murmel trägt die Farbe ihres letzten Platzes.',
});
Object.assign(E, { defaults, normalizeParams, AUDIO_EVENTS: EVENTS });
})();
