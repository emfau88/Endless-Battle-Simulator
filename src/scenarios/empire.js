/*
 * Szenario „4 Kingdoms, 3 Wars, 1 Emperor“ (R54): Fortsetzung der Territory-Großkarte als eigenes Langvideo, Querformat.
 *
 * empire/war.js Regeln eines Krieges, episode.js Ablauf, models.js 3D-Formen, view.js 3D-Bild (WebGL2), overlay.js Herrscher
 * und Anzeige, renderer.js Zusammensetzung. Der Kampf selbst stammt unverändert aus territory/simulation.js.
 * Klänge: eigene Kriegsklänge em1-* und weiche Klänge aus dem Sound-Kit „Murmel“. Bericht: docs/LANGVIDEO_EMPIRE_2026-12-25.md.
 */
(function () {
'use strict';
const E = EBS.Empire, { fmtInt } = EBS.util, WARS = 3;
/** Gecastete Kriege (scripts/empire-casting.mjs): Nach zwei Kriegen steht es 3:3:3:3. */
const SCRIPT = [99, 261, 160];
const defaults = { chapter: 'all', script: SCRIPT };
function normalizeParams(input) {
  const p = { ...defaults, ...input }, s = Array.isArray(p.script) && p.script.length === WARS && p.script.every((v) => Number.isInteger(v) && v >= 0) ? p.script.slice() : SCRIPT.slice();
  return { chapter: E.CHAPTERS.includes(p.chapter) ? p.chapter : 'all', script: s };
}
// ---------------------------------------------------------------- Ton
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.5, ...o });
/** Reihenfolge = Vorrang; bis KEY Meldungen, danach Kampflärm. */
const EVENTS = {
  crowned: { label: 'Krönung (Fanfare)', ...S('em1-fanfare', 0.34, { detune: 0, minGap: 2 }) },
  won: { label: 'Krieg gewonnen (Fanfare)', ...S('em1-fanfare', 0.28, { semis: -2, detune: 0, minGap: 2 }) },
  fall: { label: 'Burg stürzt ein', ...S('mk1-crumble', 0.36, { semis: -5, detune: 0, minGap: 1 }) },
  horn: { label: 'Kriegshorn', ...S('em1-horn', 0.27, { detune: 0, minGap: 2 }) },
  duel: { label: 'Letztes Duell', ...S('em1-horn', 0.27, { semis: 3, detune: 0, minGap: 2 }) },
  roar: { label: 'Drache brüllt', ...S('em1-roar', 0.32, { detune: 0.4, minGap: 2 }) },
  kraken: { label: 'Krake unter dem Eis', ...S('mk1-heave', 0.28, { semis: -12, detune: 0, minGap: 2 }) },
  rumble: { label: 'Mammutherde', ...S('em1-rumble', 0.34, { detune: 0.2, minGap: 2 }) },
  warn: { label: 'Mammut trompetet', ...S('em1-trumpet', 0.24, { detune: 0.4, minGap: 2 }) },
  crack: { label: 'Eis bricht', ...S('mk1-crumble', 0.3, { semis: 2, detune: 0.3, minGap: 1 }) },
  fire: { label: 'Feuerstrahl', ...S('em1-flame', 0.3, { detune: 0.3, minGap: 1 }) },
  crumble: { label: 'Mauern bröckeln', ...S('mk1-crumble', 0.22, { semis: -3, detune: 0, minGap: 2 }) },
  drum: { label: 'Trommelwirbel', ...S('em1-drum', 0.24, { detune: 0, minGap: 2 }) },
  cheer: { label: 'Konfetti', ...S('mk1-confetti', 0.24, { detune: 0.3, minGap: 1 }) },
  crownpoint: { label: 'Krone fliegt ein', ...S('em1-coin', 0.2, { detune: 0, minGap: 0.2 }) },
  king: { label: 'Herrscher erscheint (steigt)', ...S('mk1-stomp', 0.18, { detune: 0, minGap: 0.2, scale: [0, 4, 7, 12] }) },
  cut: { label: 'Blick in den nächsten Krieg', ...S('mk1-whoosh', 0.2, { semis: -2, detune: 0, minGap: 1 }) },
  gold: { label: 'Goldmine erobert', ...S('em1-coin', 0.17, { semis: -5, detune: 0.2, minGap: 1 }) },
  stomp: { label: 'Mammut trampelt', ...S('mk1-thud', 0.2, { semis: -3, detune: 0.6, minGap: 0.5 }) },
  crack2: { label: 'Weiteres Eisfeld bricht', ...S('mk1-crumble', 0.18, { semis: 4, detune: 0.4, minGap: 0.4 }) },
  burn: { label: 'Feld brennt', ...S('mk1-burn', 0.15, { semis: -3, detune: 0.4, minGap: 0.3 }) },
  clash: { label: 'Kampf (Feld erobert)', ...S(['em1-clash-0', 'em1-clash-1'], 0.15, { ref: 0.6, detune: 1, minGap: 0.35 }) },
  block: { label: 'Angriff abgewehrt', ...S('mk1-gate-0', 0.12, { ref: 0.6, semis: -3, detune: 0.8, minGap: 0.7 }) },
  march: { label: 'Marschtritte', ...S('em1-march', 0.1, { ref: 0.6, detune: 0.5, minGap: 1.4 }) },
  claim: { label: 'Leeres Feld besetzt', ...S('mk1-pickup-0', 0.05, { semis: -7, detune: 0.8, minGap: 1.1 }) },
};
const ORDER = Object.keys(EVENTS), KEY = ORDER.indexOf('clash'), MIX = { win: 0.3, max: 4, hitWin: 0.22, hitMax: 1 };
/** Fester Mischplan: höchstens vier Klänge je 0,3 s, wichtige zuerst, Kampflärm darunter, Stereo nach Ort. */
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
      // Kampflärm tritt zurück, solange eine Meldung klingt.
      d.gain = pass && taken.some((s) => e.step - s >= -6 && e.step - s < 66) ? 0.55 : 1; last.set(e.type, e.step); mine.push(e.step);
    }
    if (!pass) taken.push(...mine);
  }
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)) };
}
/** Länge: ganzer Ablauf bis zum Ende der Krönung. */
function exportPlan(cfg, world) {
  const sim = new E.Simulation({ seed: cfg.seed, params: cfg.params, world, timeScale: 1 });
  return { advance() { for (let i = 0; i < 1800 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 2400) throw new Error('4 Kingdoms: Ablauf endet nicht in 40 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps) / cfg.video.fps }; } };
}
EBS.registerScenario({
  id: 'empire', title: '4 Kingdoms, 3 Wars, 1 Emperor', defaults, normalizeParams,
  controls: [{ key: 'chapter', label: 'Teil', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ['intro', 'Auftakt'], ['war1', 'Krieg 1: Flusstal'], ['war2', 'Krieg 2: Eismeer'], ['war3', 'Krieg 3: Vulkan'], ['crown', 'Krönung']] }],
  supportsCamera: false, supportsClips: true,
  audio: { events: EVENTS, keyCount: KEY, mixProfile: 'marble-kit-v1', fixedGainDb: 9, ceilingDb: -6 }, createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende der Krönung.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new E.Simulation(ctx), createRenderer: (ctx) => E.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(), names = E.TEAMS.map((t) => t.name); return [{ key: 'part', label: 'Teil', value: s.summary }, { key: 'alive', label: 'Reiche im Krieg', value: fmtInt(s.alive) }, ...names.map((n, i) => ({ key: n, label: n, value: `${fmtInt(s.fields[i])} Felder · ${s.points[i]} Kronen` }))]; },
  panelNote: (sim) => sim.snapshot().summary,
});
Object.assign(E, { defaults, normalizeParams, SCRIPT, AUDIO_EVENTS: EVENTS });
})();
