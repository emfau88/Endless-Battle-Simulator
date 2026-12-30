/*
 * Szenario „24 Marbles Build One Treehouse“ (R62): 24 Murmeln bauen gemeinsam ein Baumhaus, Zombie-Enten machen es kaputt, sechs Level.
 * Langvideo, Querformat.
 *
 * treehouse/plan.js Level, Bauteile und Plätze, game.js Regeln einer Welle, episode.js Ablauf und Kamera, art.js Zeichenteile,
 * house.js Bauteile als Lagen mit Schaden, renderer.js Bild. Licht und Lagen: catsdogs/licht.js. Figuren: Murmeln der Liga, PIP und CHONK.
 * Klänge: eigene th1-* und weiche Klänge aus dem Sound-Kit „Murmel“. Plan: docs/LANGVIDEO_TREEHOUSE_PLAN_2026-12-30.md.
 */
(function () {
'use strict';
const T = EBS.Treehouse, STARTS = ['all', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'end'], defaults = { start: 'all', music: 'on' };
const normalizeParams = (input) => ({ start: STARTS.includes(input && input.start) ? input.start : 'all', music: input && input.music === 'off' ? 'off' : 'on' });
// ---------------------------------------------------------------- Ton: weich, sparsam, nichts Helles; leise eigene Musik, abschaltbar
const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0, minGap: 0.5, ...o }), th = (n, k) => Array.from({ length: k }, (_, i) => `th1-${n}-${i}`);
/** Reihenfolge = Vorrang. Rang 0 bis STORY erzählt die Geschichte, danach Treffer und Schäden, ab SMALL Kleinteiliges. */
const EVENTS = {
  win: { label: 'Beste Freunde (Akkord)', ...S('mk1-win', 0.135, { semis: -2, minGap: 3 }) },
  collapse: { label: 'Das Haus stürzt ein', ...S('th1-crash', 0.24, { minGap: 2 }) },
  topple: { label: 'Ententurm kippt', ...S('cd1-topple', 0.26, { minGap: 2 }) },
  squash: { label: 'RINGO landet auf der Decke', ...S('ck1-squash', 0.23, { minGap: 1 }) },
  smash: { label: 'RINGO bricht durch', ...S('th1-crash', 0.2, { semis: 3, minGap: 0.4 }) },
  bread: { label: 'Brote purzeln heraus', ...S('mk1-heave', 0.2, { semis: 2, minGap: 0.5 }) },
  door: { label: 'Die rote Tür geht auf', ...S('ed1-lever', 0.34, { semis: 2, minGap: 2 }) },
  burp: { label: 'Rülpser', ...S('am1-burp', 0.26, { semis: 1, minGap: 1.5 }) },
  roar: { label: 'Riesenente ruft', ...S('th1-bigquack', 0.27, { minGap: 2 }) },
  kingyum: { label: 'Der König bekommt ein Brot', ...S('am1-yum', 0.1, { semis: -5, minGap: 2 }) },
  gasp: { label: 'Alle staunen', ...S('ed1-eyes', 0.18, { semis: -2, minGap: 2 }) },
  sorry: { label: 'CHONK entschuldigt sich', ...S('cd1-meow', 0.13, { semis: 2, minGap: 2 }) },
  dawn: { label: 'Die Sonne geht auf', ...S('th1-dawn', 0.13, { minGap: 3 }) },
  cheer: { label: 'Jubel und Konfetti', ...S('mk1-confetti', 0.12, { semis: -2, minGap: 2 }) },
  hope: { label: 'Eine Murmel steht wieder auf', ...S('ed1-first', 0.17, { minGap: 2 }) },
  cheerup: { label: 'Alle machen mit', ...S('ed1-part', 0.17, { minGap: 2 }) },
  hush: { label: 'Es wird still', ...S('am1-hoot', 0.1, { minGap: 2 }) },
  uhoh: { label: 'Oh oh', ...S('ed1-missing', 0.18, { minGap: 2 }) },
  level: { label: 'Neues Level', ...S('cd1-grown', 0.22, { scale: [0, 1, 2, 3, 4, 5], minGap: 2 }) },
  start: { label: 'Die Enten kommen', ...S('th1-moan', 0.2, { minGap: 2 }) },
  warn: { label: 'Countdown läuft ab', ...S('ed1-knock', 0.12, { semis: -4, minGap: 2 }) },
  idea: { label: 'Neue Idee', ...S('ed1-found', 0.14, { minGap: 2 }) },
  fail: { label: 'Level verloren', ...S('ed1-missing', 0.16, { semis: -2, minGap: 2 }) },
  whoosh: { label: 'Blätter wischen durchs Bild', ...S('mk1-whoosh', 0.13, { semis: -4, minGap: 1 }) },
  title: { label: 'Schrift', ...S('mk1-stomp', 0.11, { minGap: 1 }) },
  grab: { label: 'Riesenente hält den Handschuh fest', ...S('ck1-squeeze', 0.2, { semis: -3, minGap: 1 }) },
  snap: { label: 'Seil reißt oder Feder schnellt zurück', ...S('ck1-rip', 0.2, { minGap: 1 }) },
  spring: { label: 'Boxhandschuh fährt aus', ...S('mk1-spring-0', 0.18, { semis: -4, minGap: 1 }) },
  punch: { label: 'Boxhandschuh trifft', ...S('cd1-slap', 0.24, { semis: -3, minGap: 1 }) },
  butt: { label: 'Riesenente stößt gegen das Haus', ...S('cd1-ram', 0.24, { semis: -2, minGap: 1 }) },
  gulp: { label: 'Verschluckt', ...S('mk1-gulp', 0.22, { semis: -5, minGap: 1 }) },
  boing: { label: 'Boing', ...S('cd1-boing', 0.2, { semis: -2, minGap: 0.8 }) },
  peckle: { label: 'RINGO klopft an die Tür', ...S('ed1-knock', 0.13, { minGap: 0.45 }) },
  water: { label: 'Wasserpistole', ...S('mk1-hiss', 0.07, { semis: -7, minGap: 2.5 }) },
  crack: { label: 'Bauteil bricht', ...S(th('crack', 2), 0.2, { detune: 0.6, minGap: 1.1 }) },
  peck: { label: 'Riesenente hackt', ...S('cd1-thump-0', 0.17, { semis: 2, minGap: 1.2 }) },
  stomp: { label: 'Schwerer Schritt', ...S('cd1-thump-1', 0.15, { semis: -4, minGap: 1.1 }) },
  land: { label: 'Schirm-Ente landet', ...S('th1-flap', 0.14, { semis: -3, minGap: 1.5 }) },
  creak: { label: 'Holz knarrt', ...S('ck1-crank', 0.1, { semis: -3, minGap: 2.5 }) },
  dash: { label: 'Murmel saust los', ...S('mk1-boost', 0.1, { semis: -5, minGap: 1 }) },
  hit: { label: 'Treffer', ...S(['cd1-poff-0', 'cd1-poff-1', 'cd1-poff-2'], 0.15, { detune: 0.8, minGap: 1.4 }) },
  clang: { label: 'Gegen den Topf', ...S('ed1-knock', 0.12, { semis: 3, detune: 1, minGap: 2 }) },
  flip: { label: 'Ente fliegt weg', ...S(th('flop', 3), 0.13, { detune: 0.8, minGap: 2.2 }) },
  pop: { label: 'Popcorn-Kanone', ...S(th('corn', 2), 0.13, { detune: 0.8, minGap: 1.9 }) },
  twang: { label: 'Schleuder', ...S(th('fling', 2), 0.12, { detune: 0.8, minGap: 1.6 }) },
  yum: { label: 'Ente bekommt Toast', ...S(th('munch', 2), 0.14, { detune: 1, minGap: 1.6 }) },
  quack: { label: 'Quaken', ...S(th('quack', 3), 0.12, { detune: 1, minGap: 2.4 }) },
  flap: { label: 'Regenschirm', ...S('th1-flap', 0.1, { detune: 1, minGap: 2.4 }) },
  place: { label: 'Bauteil sitzt', ...S(th('hammer', 3), 0.13, { minGap: 0.75 }) },
  heal: { label: 'Ente wird gelb', ...S('th1-happy', 0.14, { minGap: 2.2 }) },
  thud: { label: 'Murmel plumpst', ...S(['cd1-pat-0', 'cd1-pat-1', 'cd1-pat-2'], 0.1, { semis: -2, detune: 1, minGap: 0.8 }) },
  splash: { label: 'Platsch', ...S(th('splash', 2), 0.1, { detune: 1, minGap: 2 }) },
  bite: { label: 'Enten knabbern', ...S(th('chomp', 3), 0.1, { detune: 1, minGap: 1.7 }) },
  hop: { label: 'Murmel hüpft', ...S(['cd1-plop-0', 'cd1-plop-1', 'cd1-plop-2'], 0.06, { detune: 0.6, minGap: 1 }) },
};
const ORDER = Object.keys(EVENTS), STORY = ORDER.indexOf('grab'), SMALL = ORDER.indexOf('hit');
/** Obergrenzen in drei Rängen. 0 Geschichte: läuft immer. 1 Treffer und Schäden: höchstens 2 je 0,6 s. 2 Kleinteiliges: höchstens 2 in
 *  1,1 s und nie im Schatten von Rang 0 und 1. Verwandtes teilt sich eine Pause (GROUP), damit nicht dasselbe Geräusch in Reihe läuft. */
const MIX = { key: [0.6, 2], small: [1.1, 2], shade: 0.4, tired: 6 }, PAUSE = { schuss: 1.1, ente: 1.1, wumm: 0.7 }, GROUP = { twang: 'schuss', pop: 'schuss', water: 'schuss', flip: 'ente', quack: 'ente', yum: 'ente', heal: 'ente', peck: 'wumm', stomp: 'wumm', butt: 'wumm', punch: 'wumm' };
/** Fester Mischplan, Rang für Rang. Wiederholt sich ein Klang schnell, wird er leiser. bed: Verlauf der Musik, im stillen Moment fast aus. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, plan = new Map(), cand = [], loud = new Map(), small = new Map(), bed = [[0, 0.9]], sec = (e) => e.step / 60;
  for (const e of events) { const d = { seq: e.seq, gain: 0, pan: Math.max(-0.3, Math.min(0.3, ((e.x === undefined ? 960 : e.x) / 1920 - 0.5) * 0.6)) }; plan.set(e.seq, d); if (EVENTS[e.type] && volume[e.type] !== 0 && volume.master !== 0) cand.push({ e, d, rank: ORDER.indexOf(e.type) }); }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const near = (list, step, s) => { const k = Math.floor(step / 60); let n = 0; for (let i = k - 2; i <= k + 2; i++) for (const q of list.get(i) || []) if (Math.abs(q - step) < s * 60) n++; return n; }, put = (list, step) => { const k = Math.floor(step / 60); if (!list.has(k)) list.set(k, []); list.get(k).push(step); };
  for (const pass of [0, 1, 2]) {
    const last = new Map(), group = new Map();
    for (const { e, d, rank } of cand) {
      if ((rank < STORY ? 0 : rank < SMALL ? 1 : 2) !== pass) continue; const prev = last.get(e.type), g = GROUP[e.type], pg = g ? group.get(g) : undefined, wait = prev === undefined ? 1e9 : e.step - prev;
      if (wait < EVENTS[e.type].minGap * 60 || (pg !== undefined && e.step - pg < PAUSE[g] * 60)) continue;
      if (pass === 1 && near(loud, e.step, MIX.key[0]) >= MIX.key[1]) continue; if (pass === 2 && (near(loud, e.step, MIX.shade) || near(small, e.step, MIX.small[0]) >= MIX.small[1])) continue;
      put(pass < 2 ? loud : small, e.step); d.gain = [1, 0.8, 0.6][pass] + [0, 0.2, 0.4][pass] * Math.min(1, wait / 60 / MIX.tired); last.set(e.type, e.step); if (g) group.set(g, e.step);
    }
  }
  const at = (type, n = 0) => events.filter((e) => e.type === type).map(sec)[n], to = (t, g, dur) => { if (t === undefined || t <= bed[bed.length - 1][0]) return; bed.push([t, bed[bed.length - 1][1]], [t + dur, g]); };
  to(at('fail', 4), 0.35, 3); to(at('cheerup'), 0.95, 3); to(at('hush'), 0.25, 1.5); to(at('sorry'), 0.7, 2); to(at('dawn'), 0.9, 3);
  return { version: 1, profile: 'marble-kit-v1', events: events.map((e) => plan.get(e.seq)), bed };
}
/** Länge: ganzer Ablauf bis zum Ende des Schlussbilds. */
function exportPlan(cfg) {
  const sim = new T.Simulation({ seed: cfg.seed, params: cfg.params });
  return { advance() { for (let i = 0; i < 1800 && sim.phase !== 'end'; i++) sim.stepOnce(); if (sim.phase !== 'end') { if (sim.t > 1200) throw new Error('Treehouse: Ablauf endet nicht in 20 Minuten.'); return { done: false }; } return { done: true, durationSec: Math.floor(sim.t * cfg.video.fps + 1e-6) / cfg.video.fps }; } };
}
/** Musik aus scripts/build-treehouse-music.mjs; Vorlauf zwei Takte, danach läuft die Schleife ohne Naht. */
const SOUND = { events: EVENTS, keyCount: SMALL, mixProfile: 'marble-kit-v1', fixedGainDb: 12, ceilingDb: -4, background: { file: 'th1-music.ogg', label: 'Musik', volumeKey: 'music', gainDb: -8, referenceMaster: 100, loopStartSec: 5.333333333333333, loopEndSec: 133.33333333333334, fadeSec: 0.6 } };
EBS.registerScenario({
  id: 'treehouse', title: '24 Marbles Build One Treehouse (in Arbeit)', defaults, normalizeParams,
  controls: [{ key: 'music', label: 'Hintergrundmusik', type: 'select', options: [['on', 'Leise Musik'], ['off', 'Keine Musik']] }, { key: 'start', label: 'Beginn', type: 'select', restart: true, affectsDuration: true, options: [['all', 'Ganzes Video'], ...[1, 2, 3, 4, 5].map((n) => ['L' + n, 'Ab Level ' + n]), ['L6', 'Ab Level MAX'], ['end', 'Nur der Schluss']] }],
  supportsCamera: true, supportsClips: true,
  audio: SOUND, audioForParams: (p) => (p && p.music === 'off' ? { ...SOUND, background: undefined } : SOUND), createAudioMixPlan,
  hasNaturalDuration: () => true, createExportPlan: exportPlan,
  durationLabel: { pending: 'Länge wird berechnet …', complete: 'Automatisch: bis zum Ende des Schlussbilds.' },
  chapters: (sim) => sim.chapterLog.map((c) => ({ timeSec: c.t, title: c.title })),
  create: (ctx) => new T.Simulation(ctx), createRenderer: (ctx) => T.makeRenderer(ctx),
  panelStats(sim) { const s = sim.snapshot(); return [{ key: 'part', label: 'Teil', value: s.lv && s.phase === 'play' ? `Level ${s.lv}, ${s.part}` : s.part }, { key: 'men', label: 'Murmeln', value: String(s.men) }, { key: 'ducks', label: 'Enten übrig', value: String(s.ducks) }, { key: 'broken', label: 'Bauteile kaputt', value: String(s.broken) }]; },
  panelNote: () => 'Level 1 bis 5 fallen immer, Level MAX hält. Wege, Treffer und Schäden rechnet der Seed.',
});
Object.assign(T, { defaults, normalizeParams, AUDIO_EVENTS: EVENTS });
})();
