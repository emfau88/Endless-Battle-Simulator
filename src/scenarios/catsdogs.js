/*
 * Szenario „CATS VS DOGS“ (R56): Zwei Nagelbretter füttern eine Schlacht, sechs Stufen je Seite. Eigenes Langvideo, Querformat.
 *
 * catsdogs/game.js Regeln, episode.js Ablauf, licht.js Licht und Figuren, festungen.js, orte.js, requisiten.js Zeichenteile,
 * bild.js Zusammensetzung. Physik der Murmeln: toomany/solver.js. Figuren: knockout/levels/tugwar-art.js.
 * Klänge: eigene cd1-* und weiche Klänge aus dem Sound-Kit „Murmel“. Plan: docs/LANGVIDEO_CATS_DOGS_PLAN_2026-12-25.md.
 */
(function () {
'use strict';
const X = EBS.CatsDogs, STARTS = ['all', 'room', 'moon', 'win'], defaults = { start: 'all', music: 'on' };
const normalizeParams = (input) => ({ start: STARTS.includes(input && input.start) ? input.start : 'all', music: input && input.music === 'off' ? 'off' : 'on' });
// ---------------------------------------------------------------- Ton: weich, sparsam, nichts Helles; leise eigene Musik, abschaltbar
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o }), cd = (n, k) => Array.from({ length: k }, (_, i) => `cd1-${n}-${i}`);
/** Reihenfolge = Vorrang; bis KEY Meldungen und Attacken, danach Kampflärm und Murmeln. */
const EVENTS = {
  win: { label: 'Sieg (Fanfare)', ...S('em1-fanfare', 0.32, { detune: 0, minGap: 2 }) },
  fall: { label: 'Festung stürzt ein', ...S('mk1-crumble', 0.36, { semis: -5, detune: 0, minGap: 1 }) },
  bigboom: { label: 'Großer Einschlag', ...S('mk1-crumble', 0.32, { semis: -3, detune: 0, minGap: 0.6 }) },
  last: { label: 'Letzte Chance', ...S('em1-horn', 0.27, { semis: 3, detune: 0, minGap: 2 }) },
  rocket: { label: 'Rakete des Helden', ...S('mk1-rocket', 0.32, { detune: 0, minGap: 1 }) },
  duel: { label: 'Strahl gegen Strahl', ...S('cd1-beam', 0.26, { semis: -3, detune: 0, minGap: 2 }) },
  grown: { label: 'Neue Stufe steht da', ...S('cd1-grown', 0.3, { detune: 0, minGap: 0.5 }) },
  evolve: { label: 'Festung lädt sich auf', ...S('cd1-evolve', 0.26, { detune: 0, minGap: 0.5 }) },
  vacuum: { label: 'Staubsauger läuft', ...S('cd1-vacuum', 0.24, { detune: 0, minGap: 1.5 }) },
  burp: { label: 'Staubsauger rülpst', ...S('cd1-burp', 0.34, { detune: 0, minGap: 1 }) },
  laser: { label: 'Laserpunkt taucht auf', ...S('mk1-laser', 0.2, { detune: 0, minGap: 1 }) },
  squirrel: { label: 'Eichhörnchen schnattert', ...S('mk1-chitter', 0.24, { detune: 0, minGap: 1 }) },
  storm: { label: 'Murmelsturm', ...S('mk1-flood', 0.24, { detune: 0, minGap: 1 }) },
  swipe: { label: 'Neuer Ort', ...S('mk1-whoosh', 0.24, { semis: -3, detune: 0, minGap: 1 }) },
  meow: { label: 'Miau', ...S('mk1-meow', 0.24, { semis: -4, detune: 0.4, minGap: 1.5 }) },
  bark: { label: 'Wuff', ...S('mk1-bark', 0.24, { semis: -3, detune: 0.4, minGap: 1.5 }) },
  boom: { label: 'Bombe schlägt ein', ...S(cd('thump', 2), 0.34, { ref: 0.8, detune: 0.8, minGap: 0.9 }) },
  tankshot: { label: 'Panzer schießt', ...S('cd1-cannon', 0.32, { semis: -3, detune: 0.2, minGap: 0.4 }) },
  cannon: { label: 'Kanonensalve', ...S('cd1-cannon', 0.24, { semis: -1, detune: 0.8, minGap: 0.35 }) },
  beam: { label: 'Strahl', ...S('cd1-beam', 0.22, { detune: 0, minGap: 1 }) },
  sling: { label: 'Katapult', ...S('cd1-sling', 0.27, { detune: 0.2, minGap: 0.4 }) },
  atk4: { label: 'Panzer rollt vor', ...S('cd1-tank', 0.21, { detune: 0, minGap: 1 }) },
  atk5: { label: 'Kralle fährt aus', ...S('cd1-claw', 0.23, { detune: 0, minGap: 0.6 }) },
  snap: { label: 'Kralle packt zu', ...S(cd('pat', 3), 0.26, { semis: 2, detune: 0.6, minGap: 0.6 }) },
  crash: { label: 'Attacke trifft', ...S(cd('thump', 2), 0.3, { ref: 0.8, semis: 3, detune: 0.8, minGap: 0.35 }) },
  gulp: { label: 'Eingesaugt', ...S('mk1-gulp', 0.22, { semis: -2, detune: 1, minGap: 0.7 }) },
  ten: { label: '+5 Kämpfer', ...S(cd('gem', 3), 0.22, { semis: -5, detune: 0, minGap: 1.5 }) },
  star: { label: 'Stern für die nächste Stufe', ...S(cd('gem', 3), 0.2, { detune: 0, minGap: 1.5 }) },
  confetti: { label: 'Konfetti', ...S('mk1-confetti', 0.24, { detune: 0.2, minGap: 1 }) },
  hero: { label: 'Held ist zurück', ...S('mk1-phew', 0.16, { semis: 3, detune: 0, minGap: 1 }) },
  fuse: { label: 'Bombe zündet', ...S('mk1-hiss', 0.05, { semis: -5, detune: 0.5, minGap: 2.5 }) },
  throw: { label: 'Wurf', ...S('mk1-whoosh', 0.09, { semis: -2, detune: 1, minGap: 1.6 }) },
  plus: { label: 'Kämpfer kommen', ...S(cd('plop', 3), 0.13, { detune: 0.6, minGap: 1.4 }) },
  ko: { label: 'Kämpfer fliegt weg', ...S(cd('poff', 3), 0.17, { ref: 0.8, detune: 1, minGap: 1.3 }) },
  swat: { label: 'Vom Anführer weggeschlagen', ...S(cd('poff', 3), 0.2, { semis: -3, detune: 0.8, minGap: 1.6 }) },
  siege: { label: 'Schlag auf die Festung', ...S(cd('pat', 3), 0.18, { ref: 0.6, semis: -2, detune: 1, minGap: 1.6 }) },
  pew: { label: 'Blaster', ...S(cd('puh', 3), 0.11, { ref: 0.6, detune: 1.2, minGap: 1.6 }) },
  hit: { label: 'Treffer im Kampf', ...S(cd('pat', 3), 0.15, { ref: 0.6, detune: 1.2, minGap: 1.5 }) },
  hop: { label: 'Sieger hüpft', ...S(cd('pat', 3), 0.1, { semis: 2, detune: 0.6, minGap: 0.9 }) },
  peg: { label: 'Murmel am Nagel', ...S(cd('tok', 4), 0.08, { ref: 0.7, detune: 0, minGap: 1.3 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('fuse');
/** Obergrenzen in drei Rängen. 0 Geschichte (Stufen, Ereignisse, Sieg): läuft immer. 1 Attacken und Bomben: höchstens 2 je halber
 *  Sekunde. 2 Kleinteiliges: höchstens 2 je Sekunde und nie im Schatten von Rang 0 und 1. Verwandtes teilt sich eine Pause (GROUP),
 *  damit nicht dasselbe Geräusch in Reihe läuft. */
const STORY = ORDER.indexOf('boom'), MIX = { key: [0.5, 2], small: [1, 2], shade: 0.35, tired: 5 }, PAUSE = { kampf: 0.75, wumm: 0.3, ton: 0.7 };
const GROUP = { ko: 'kampf', swat: 'kampf', siege: 'kampf', pew: 'kampf', hit: 'kampf', boom: 'wumm', crash: 'wumm', cannon: 'wumm', tankshot: 'wumm', star: 'ton', ten: 'ton', plus: 'ton' };
/** Fester Mischplan: Rang für Rang, innerhalb der Zeit nach. Wiederholt sich ein Klang schnell, wird er leiser
 *  (nach MIX.tired Sekunden Pause wieder voll). Stereo nach Ort, schmal. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], loud = new Map(), small = new Map();
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.3, Math.min(0.3, ((e.x || 0) / 1920 - 0.5) * 0.6)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  /** Wie viele Klänge aus der Liste liegen näher als sec Sekunden (höchstens eine) an diesem Schritt? */
  const near = (list, step, sec) => { const k = Math.floor(step / 60); let n = 0; for (let i = k - 1; i <= k + 1; i++) for (const q of list.get(i) || []) if (Math.abs(q - step) < sec * 60) n++; return n; };
  const put = (list, step) => { const k = Math.floor(step / 60); if (!list.has(k)) list.set(k, []); list.get(k).push(step); };
  for (const pass of [0, 1, 2]) {
    const last = new Map(), group = new Map();
    for (const { e, d, rank } of cand) {
      if ((rank < STORY ? 0 : rank < KEY ? 1 : 2) !== pass) continue; const prev = last.get(e.type), g = GROUP[e.type], pg = g ? group.get(g) : undefined, wait = prev === undefined ? 1e9 : e.step - prev;
      if (wait < EVENTS[e.type].minGap * 60 || (pg !== undefined && e.step - pg < PAUSE[g] * 60)) continue;
      if (pass === 1 && near(loud, e.step, MIX.key[0]) >= MIX.key[1]) continue; if (pass === 2 && (near(loud, e.step, MIX.shade) || near(small, e.step, MIX.small[0]) >= MIX.small[1])) continue;
      put(pass < 2 ? loud : small, e.step); d.gain = [1, 0.75, 0.55][pass] + [0, 0.25, 0.45][pass] * Math.min(1, wait / 60 / MIX.tired); last.set(e.type, e.step); if (g) group.set(g, e.step);
    }
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende des Siegerbildes. */
function exportPlan(cfg) {
  const sim = new X.Simulation({ seed: cfg.seed, params: cfg.params });
  return { advance() { for (let i = 0; i < 1800 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Cats vs Dogs: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
/** Musik aus scripts/build-catsdogs-music.mjs; Vorlauf zwei Takte, danach läuft die Schleife ohne Naht. */
const SOUND = { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 11.5, ceilingDb: -5, background: { file: 'cd1-music.ogg', label: 'Musik', volumeKey: 'music', gainDb: -6.5, referenceMaster: 100, loopStartSec: 5.714291666666667, loopEndSec: 97.14285416666667, fadeSec: 0.6 } };
EBS.registerScenario({
  id: 'catsdogs', title: 'Cats vs Dogs (in Arbeit)', defaults, normalizeParams,
  controls: [{ key: 'music', label: 'Hintergrundmusik', type: 'select', options: [['on', 'Leise Musik'], ['off', 'Keine Musik']] }, { key: 'start', label: 'Beginn', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['room', 'Ab dem Wohnzimmer'], ['moon', 'Ab dem Mond'], ['win', 'Nur das Siegerbild']] }],
  supportsCamera: false, supportsClips: true,
  audio: SOUND, audioForParams: (p) => (p && p.music === 'off' ? { ...SOUND, background: undefined } : SOUND), createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Siegerbildes.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new X.Simulation(ctx), createRenderer: (ctx) => X.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.title }, { key: 'cats', label: 'Katzen', value: `Stufe ${s.lv[0]}, Leben ${s.hp[0]}` }, { key: 'dogs', label: 'Hunde', value: `Stufe ${s.lv[1]}, Leben ${s.hp[1]}` }, { key: 'leads', label: 'Führungswechsel', value: String(s.leads) }]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(X, { defaults, normalizeParams, AUDIO_EVENTS: EVENTS });
})();
