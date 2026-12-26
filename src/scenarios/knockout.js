/*
 * Szenario „Marble Knockout“ (in Arbeit) – Plan: docs/MARBLE_KNOCKOUT_PLAN_2026-11-25.md (R43)
 *
 * Murmel-Ausscheidungsrennen: Langvideo (16:9) mit 12 Murmeln über 10 Bahnen, auf jeder Bahn scheidet die letzte
 * aus; Short (9:16) mit 8 Murmeln über 3 Bahnen. Dazu die Element-Galerie und eine einzelne Bahn zum Ansehen.
 * Teil 2 (Gesamtlevel mit Kamerafahrt, die Vorlagen zeigen darauf): THE TOWER hochkant mit 16 Murmeln, THE GAUNTLET
 * quer mit 20 Murmeln; Level: knockout/levels.js und knockout/level.js, Ablauf: knockout/levelsim.js. Langvideo seit G9
 * als zwei Rennen mit Gesamtwertung: knockout/series.js.
 * Physik: knockout/physics.js, Bausteine: knockout/elements.js, Bahnen: knockout/stages.js, Ablauf:
 * knockout/simulation.js, Bild: knockout/art.js und knockout/renderer.js.
 * Quadrat 1:1 zeigt das Querformat mit Rand oben und unten (die Bahnen sind für 16:9 gebaut).
 */
(function () {
'use strict';
const { DT } = EBS;
const { fmtInt } = EBS.util;
const KS = EBS.KnockoutSim;

// Ton (M6): weiche Marble-Works-Klänge, feste Mischung ohne Einmessung (Plan: rund −24 LUFS). Reihenfolge = Vorrang.
const AUDIO_EVENTS = {
  winner: { label: 'Sieger', samples: ['synth:fanfare'], gain: 0.2, semis: -3, detune: 0, minGap: 2 },
  knockout: { label: 'Aus (Klappe oder Sturz)', samples: ['synth:myco-pop'], gain: 0.34, semis: -5, detune: 0.2, minGap: 0.4 },
  finish: { label: 'Ziel (je Platz tiefer)', samples: ['synth:chime'], gain: 0.14, semis: 2, detune: 0, minGap: 0.08, scale: [0, -2, -3, -5, -7, -8, -10, -12, -14, -15, -17, -19] },
  gate: { label: 'Starttor', samples: ['mw-soft-wood-2'], gain: 0.42, semis: -6, detune: 0.1, minGap: 0.5 },
  plank: { label: 'Planke löst sich', samples: ['mw-soft-wood-1', 'mw-soft-wood-0'], gain: 0.3, semis: -7, detune: 0.6, minGap: 0.2 },
  traps: { label: 'Fallen zu', samples: ['synth:myco-pling'], gain: 0.14, semis: -2, detune: 0, minGap: 1 },
  podium: { label: 'Podest', samples: ['synth:myco-seed'], gain: 0.24, semis: 0, detune: 0, minGap: 2 },
  fall: { label: 'Sturz im Finale', samples: ['synth:myco-pop'], gain: 0.3, semis: -8, detune: 0.2, minGap: 0.5 },
  hit_track: { label: 'Murmel auf Holz', samples: ['mw-soft-wood-0', 'mw-soft-wood-1', 'mw-soft-wood-2'], gain: 0.34, ref: 0.6, detune: 0.8, minGap: 0.03 },
  hit_marble: { label: 'Murmel an Murmel', samples: ['mw-soft-glass-0', 'mw-soft-glass-1', 'mw-soft-glass-2'], gain: 0.2, ref: 0.6, semis: 1, detune: 0.6, minGap: 0.085 },
  peg: { label: 'Stift', samples: ['mw-soft-glass-1', 'mw-soft-glass-2'], gain: 0.12, ref: 0.6, semis: 5, detune: 1.5, minGap: 0.05 },
  bumper: { label: 'Bumper', samples: ['mw-soft-body-0', 'mw-soft-body-1'], gain: 0.26, ref: 0.6, detune: 0.5, minGap: 0.1 },
  flip: { label: 'Weiche', samples: ['mw-soft-switch-1'], gain: 0.16, detune: 0.3, minGap: 0.15 },
  nudge: { label: 'Rütteln', samples: ['mw-soft-switch-0'], gain: 0.12, semis: -3, detune: 0.3, minGap: 0.5 },
  // R7 Kinder-Level: weiches Federn (im Code erzeugt, lib/audio.mjs), leise und nicht öfter als alle 0,12 s
  tramp: { label: 'Trampolin', samples: ['synth:boing'], gain: 0.13, ref: 0.6, detune: 1.2, minGap: 0.12 },
};
const AUDIO_ORDER = Object.keys(AUDIO_EVENTS), AUDIO_KEY = 8;     // die ersten acht haben Vorrang
const AUDIO_CLASSIC = { events: AUDIO_EVENTS, mixProfile: 'marbleworks-soft-v1', fixedGainDb: 1, ceilingDb: -6 };
// Ton für Shorts (Fahrplan P1, cues.js): Klänge zu Meldungen mit Vorrang vor dem Aufprall, Grundgeräusch je Welt.
// Nur für Level oder Folgen, die es wählen (tone); sonst bleibt die Tabelle oben unverändert.
const CUES = EBS.KnockoutCues;
const AUDIO_CUE_EVENTS = Object.fromEntries([...AUDIO_ORDER.slice(0, AUDIO_KEY).map((k) => [k, AUDIO_EVENTS[k]]),
  ...Object.entries(CUES.EVENTS), ...AUDIO_ORDER.slice(AUDIO_KEY).map((k) => [k, AUDIO_EVENTS[k]])]);
const AUDIO_CUE_KEY = AUDIO_KEY + Object.keys(CUES.EVENTS).length;
function audioFor(params) {
  const p = params || {}, spec = p.mode === 'level' && p.levelId ? EBS.KnockoutLevels.LEVELS[p.levelId] : null;
  const tone = p.mode === 'level' ? CUES.toneOf(p, spec) : 'classic';
  if (tone === 'classic') return AUDIO_CLASSIC;
  // Sound-Kit „Murmel“ (marblekit.js): eigene Klangtabelle und festes Mischprofil, nur für Level mit kit-Zeile; kitGainDb: eigener Zuschlag eines Levels
  if (EBS.MarbleKit && EBS.MarbleKit.on(spec)) {
    const K = EBS.MarbleKit, M = K.MIX, ld = tone === 'loud' ? CUES.LOUD_DB : 0;
    return { events: K.EVENTS, keyCount: K.KEY, mixProfile: M.profile, fixedGainDb: M.fixedGainDb + ld + (spec.kitGainDb || 0), ceilingDb: M.ceilingDb + ld, density: M };
  }
  const loud = tone === 'loud' ? CUES.LOUD_DB : 0, bed = tone === 'cues' ? null : CUES.BEDS[CUES.worldOf(p.look || (spec && spec.look))];
  return { events: AUDIO_CUE_EVENTS, keyCount: AUDIO_CUE_KEY, mixProfile: 'marbleworks-soft-v1', fixedGainDb: 1 + loud, ceilingDb: -6 + loud,
    ...(bed ? { background: { ...bed, gainDb: bed.gainDb + loud } } : {}) };
}
/** Fester Mischplan: höchstens drei Klänge je 0,3 s (wichtige zuerst), Stereo nach Ort im Bild. */
function createAudioMixPlan(events, { cfg }) {
  const volume = (cfg.video && cfg.video.volume) || {}, decisions = new Map(), cand = [];
  const table = audioFor(cfg.params), defs = table.events, order = Object.keys(defs), keyN = table.keyCount || AUDIO_KEY;
  // Dichte: bisher höchstens drei Klänge je 0,3 s; das Kit bringt eigene Grenzen mit (Aufprall extra begrenzt und leiser)
  const DN = table.density || { win: 0.3, max: 3 }, profile = table.density ? table.mixProfile : 'marbleworks-soft-v1';
  const W = cfg.video && cfg.video.aspect === '9:16' ? 1080 : 1920;
  for (const e of events) {
    const d = { seq: e.seq, gain: 0, pan: Math.max(-0.35, Math.min(0.35, ((e.x || 0) / W - 0.5) * 0.7)) }; decisions.set(e.seq, d);
    const def = defs[e.type];
    if (!def || volume[e.type] === 0 || volume.master === 0) continue;
    // Gesamtlevel (Ereignisse mit Welt-Lage wx): außerhalb des Bildes leiser, eine halbe Bildbreite daneben 25 %,
    // weiter weg 10 % (Plan Teil 2, Abschnitt 4). Der bisherige Ablauf bleibt unverändert.
    const H = W === 1080 ? 1920 : 1080, ox = Math.max(0, -(e.x || 0), (e.x || 0) - W) / W, oy = Math.max(0, -(e.y || 0), (e.y || 0) - H) / H;
    const far = e.wx === undefined ? 1 : Math.max(ox, oy) === 0 ? 1 : Math.max(ox, oy) <= 0.5 ? 0.25 : 0.1;
    cand.push({ e, d, far, minGap: def.minGap || 0, rank: order.indexOf(e.type) });
  }
  cand.sort((a, b) => a.e.step - b.e.step || a.rank - b.rank || a.e.seq - b.e.seq);
  const taken = [], hits = [], count = (list, step, w, max) => { let n = 0; for (let i = list.length - 1; i >= 0 && n < max; i--) if (Math.abs(list[i] - step) < w * 60) n++; return n; };
  const free = (step) => count(taken, step, DN.win, DN.max) < DN.max;
  for (const pass of [0, 1]) {
    const last = new Map();
    for (const { e, d, far, minGap, rank } of cand) {
      if ((rank < keyN) !== (pass === 0)) continue;
      const prev = last.get(e.type);
      if ((prev !== undefined && e.step - prev < minGap * 60) || !free(e.step)) continue;
      let duck = 1;
      if (DN.hitMax && rank >= keyN) {
        const n = count(hits, e.step, DN.hitWin, DN.hitMax);
        if (n >= DN.hitMax) continue;
        duck = n ? DN.duck : 1; hits.push(e.step);
      }
      d.gain = (rank < keyN ? 1 : 0.8) * far * duck; last.set(e.type, e.step); taken.push(e.step);
    }
  }
  return { version: 1, profile, events: events.map((e) => decisions.get(e.seq)) };
}

const GALLERY = Object.values(EBS.KnockoutStages.gallery).map((g) => [g.id, g.label]);
const LONG = EBS.KnockoutStages.long;
/** Welten für die Einstellung „Welt (Optik)“: Stil-Name in art.js (LOOKS) und Anzeige. */
const LOOK_CHOICES = [['snowday', 'Winterwunderland'], ['bakery', 'Lebkuchen-Bäckerei'], ['reef', 'Unterwasser-Riff'], ['forest', 'Märchenwald'],
  ['toy', 'Spielzeug'], ['candy', 'Süßigkeiten'], ['kamin', 'Kaminzimmer'], ['clock', 'Uhrwerk (Messing & Grün)']];
const defaults = { mode: 'race', short: 'A', stage: 0, element: 'all', slowmo: 'on', marks: 'on', display: 'on', videoEnd: 'finish' };

function normalizeParams(input) {
  const p = { ...defaults, ...input }, stage = Math.round(Number(p.stage));
  const out = {
    mode: ['race', 'level', 'stage', 'gallery'].includes(p.mode) ? p.mode : defaults.mode,
    short: ['A', 'B', 'C'].includes(p.short) ? p.short : defaults.short,
    stage: Number.isFinite(stage) ? Math.max(0, Math.min(LONG.length - 1, stage)) : 0,
    element: p.element === 'all' || GALLERY.some(([id]) => id === p.element) ? p.element : 'all',
    slowmo: p.slowmo === 'off' ? 'off' : 'on',
    marks: p.marks === 'off' ? 'off' : 'on',
    display: p.display === 'off' ? 'off' : 'on',
    videoEnd: p.videoEnd === 'free' ? 'free' : 'finish',
  };
  // Drehbuch: feste Seeds je Bahn (aus dem Casting, Paket M8); nur ganze Zahlen
  if (Array.isArray(p.script) && p.script.every((v) => Number.isInteger(v) && v >= 0)) out.script = p.script.slice(0, 16);
  if (Number.isInteger(p.field) && p.field >= 2 && p.field <= 12) out.field = p.field;
  // Gesamtlevel (Teil 2): Kamera im Querformat als Fahrt oder in festen Abschnitten (nur in diesem Ablauf gesetzt)
  // Einstiegsflug übers ganze Level (nur THE GAUNTLET, seit G5), abschaltbar
  if (out.mode === 'level') { out.cam = p.cam === 'sections' ? 'sections' : 'ride'; out.intro = p.intro === 'off' ? 'off' : 'on'; }
  // Level (R44): Standard (THE TOWER / THE GAUNTLET) oder Rush (TRAP TOWER / THE AVALANCHE, mehr Murmeln, mehr Aktion)
  // 'kamin' (R5 Teil 2): hochkant TRAP TOWER neu im Kaminzimmer, quer wie Rush THE AVALANCHE
  // 'kids' (R7): Kinder-Level TOY TOWER / TOY AVALANCHE in der Spielzeug-Optik
  if (out.mode === 'level') out.level = p.level === 'rush' || p.level === 'kamin' || p.level === 'kids' ? p.level : 'standard';
  // Murmel-Liga (L1): ein angemeldetes Level direkt wählen; geht vor level. Ohne Angabe bleibt alles wie bisher
  if (out.mode === 'level' && typeof p.levelId === 'string' && EBS.KnockoutLevels.LEVELS[p.levelId]) out.levelId = p.levelId;
  // 10 MINUTE TIMER: Länge der Uhr; der Schlüssel steht nur bei diesem Level (alte Hashes bleiben gleich)
  if (out.levelId === 'laptimer') { const m = Math.round(Number(p.minutes)); out.minutes = m === 5 || m === 15 ? m : 10; }
  // Welt (Themenwelten, 06.12.2026): Optik unabhängig von der Strecke, nur Darstellung. Ohne Angabe die des Levels
  if (out.mode === 'level' && LOOK_CHOICES.some(([id]) => id === p.look)) out.look = p.look;
  // Frage im ersten Bild (Fahrplan Shorts P0.5): eigener Text für eine Folge, nur Darstellung. Ohne Angabe die des Levels
  if (out.mode === 'level' && typeof p.hook === 'string' && p.hook.trim()) out.hook = p.hook.trim().toUpperCase().slice(0, 40);
  // Ton (Fahrplan Shorts P1): wie bisher, mit Klängen zu Meldungen, dazu Grundgeräusch, dazu lauter. Ohne Angabe wie das Level
  if (out.mode === 'level' && EBS.KnockoutCues.TONES.includes(p.tone)) out.tone = p.tone;
  // Zwei Rennen mit Gesamtwertung (G9, nur im Querformat: THE GAUNTLET, mit Rush THE AVALANCHE): Rennen 2 mit eigenem
  // Seed und Drehbuch
  if (out.mode === 'level') {
    out.series = p.series === 'two' ? 'two' : 'one';
    if (out.series === 'two') {
      if (Number.isInteger(p.seed2) && p.seed2 >= 0) out.seed2 = p.seed2;
      if (Array.isArray(p.script2) && p.script2.every((v) => Number.isInteger(v) && v >= 0)) out.script2 = p.script2.slice(0, 16);
    }
  }
  return out;
}

/** Simulationswelt: Querformat 1920 × 1080, Hochformat 1080 × 1920; das Quadrat rechnet im Querformat. */
const simWorld = (world) => (world.h > world.w ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 });

class KnockoutScenarioSim extends KS.KnockoutSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    const w = simWorld(world);
    super({ seed, params: normalizeParams(params), world: w });
    this.dt = DT * timeScale; this.timeScale = timeScale;
    this.audioWorldWidth = w.w;
  }
  // Nur Darstellungsschalter wirken sofort; alles andere startet neu
  setParam(k, v) { this.cfg = normalizeParams({ ...this.cfg, [k]: v }); }
  setTimeScale(s) { this.dt = DT * s; this.timeScale = s; }
}
/** Gesamtlevel mit Kamerafahrt (R43 Teil 2): THE TOWER hochkant, THE GAUNTLET quer. */
class KnockoutLevelScenarioSim extends EBS.KnockoutLevelSim.KnockoutLevelSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    const w = simWorld(world);
    super({ seed, params: normalizeParams(params), world: w });
    this.dt = DT * timeScale; this.timeScale = timeScale;
    this.audioWorldWidth = w.w;
  }
  setParam(k, v) { this.cfg = normalizeParams({ ...this.cfg, [k]: v }); }
  setTimeScale(s) { this.dt = DT * s; this.timeScale = s; }
}
/** Zwei Rennen durch THE GAUNTLET oder THE AVALANCHE mit Gesamtwertung (G9); jedes Rennen ist ein KnockoutLevelScenarioSim. */
class KnockoutSeriesScenarioSim extends EBS.KnockoutSeries.KnockoutSeriesSimulation {
  constructor({ seed, params, world, timeScale = 1 }) {
    const w = simWorld(world);
    super({ seed, params: normalizeParams(params), world: w, make: (s, p) => new KnockoutLevelScenarioSim({ seed: s, params: p, world: w, timeScale }) });
    this.timeScale = timeScale;
    this.audioWorldWidth = w.w;
  }
  setParam(k, v) { super.setParam(k, normalizeParams({ ...this.cfg, [k]: v })[k]); }
}
const createSim = (ctx) => {
  const p = normalizeParams(ctx.params);
  if (p.mode !== 'level') return new KnockoutScenarioSim(ctx);
  // Die Serie gibt es nur im Querformat (das Short bleibt ein Rennen durch THE TOWER bzw. TRAP TOWER); seit R44 R4
  // auch durch THE AVALANCHE
  const w = simWorld(ctx.world);
  return p.series === 'two' && w.w > w.h ? new KnockoutSeriesScenarioSim(ctx) : new KnockoutLevelScenarioSim(ctx);
};

class KnockoutRenderer extends EBS.CanvasScene {
  constructor({ sim, view, world, renderScale = 1 }) {
    super({ world, renderScale });
    this.sim = sim; this.view = view;
    // Quadrat: Querformat einpassen, Rand oben und unten
    this.fit = Math.min(world.w / sim.W, world.h / sim.H);
    this.ox = (world.w - sim.W * this.fit) / 2; this.oy = (world.h - sim.H * this.fit) / 2;
    const R = EBS.KnockoutRender;
    const s = renderScale * this.fit;
    this.painter = sim.series ? new R.SeriesPainter(sim, s) : sim.mode === 'level' ? new R.LevelPainter(sim, s) : new R.Painter(sim, s);
  }
  paint(g) {
    const w = this.world;
    this.painter.hud = this.view.hud !== false && this.sim.cfg.display !== 'off';
    if (this.fit !== 1) { g.fillStyle = '#05070b'; g.fillRect(0, 0, w.w, w.h); }
    g.save();
    g.translate(this.ox, this.oy); g.scale(this.fit, this.fit);
    this.painter.paint(g);
    g.restore();
  }
  destroy() {
    for (const c of [this.painter.cache, this.painter.front]) if (c) c.width = c.height = 1;
    if (this.painter.dispose) this.painter.dispose();
    super.destroy();
  }
}

/** Ganzes Rennen oder Gesamtlevel: Videolänge aus dem Ablauf (bis zum Ende des Podests). */
function racePlan(cfg, world) {
  if (!['race', 'level'].includes(cfg.params.mode) || cfg.params.videoEnd !== 'finish') return null;
  const sim = createSim({ seed: cfg.seed, params: cfg.params, world, timeScale: cfg.video.tempo });
  if (sim.mode !== 'race' && sim.mode !== 'level') return null;
  return { advance() {
    for (let i = 0; i < 3600 && sim.phase !== 'end'; i++) sim.stepOnce();
    if (sim.phase !== 'end' && sim.t < 1500) return { done: false };
    if (sim.phase !== 'end') throw new Error(`Marble Knockout: Seed ${cfg.seed} endet nicht in 25 Minuten.`);
    const fps = cfg.video.fps, tempo = cfg.video.tempo || 1;
    const tail = sim.level && sim.level.loop ? 0 : 0.5;                         // loop: Video endet genau im ersten Bild (×2 OR ×3)
    return { done: true, durationSec: Math.ceil((sim.t / tempo + tail) * fps) / fps };
  } };
}

EBS.registerScenario({
  id: 'knockout',
  title: 'Marble Knockout (in Arbeit)',
  defaults,
  controls: [
    { key: 'mode', label: 'Ablauf', type: 'select', restart: true, rebuildUi: true,
      options: [['race', 'Ganzes Rennen (Bahn für Bahn)'], ['level', 'Gesamtlevel mit Kamerafahrt'], ['stage', 'Eine Bahn'], ['gallery', 'Galerie der Bausteine']] },
    { key: 'level', label: 'Level (Gesamtlevel)', type: 'select', restart: true, affectsDuration: true, visible: (p) => p.mode === 'level',
      options: [['standard', 'Standard: The Tower / The Gauntlet'], ['rush', 'Rush: Trap Tower / The Avalanche'], ['kamin', 'Rush Kaminzimmer: Trap Tower neu / The Avalanche'], ['kids', 'Kids: Toy Tower / Toy Avalanche (quer in Arbeit)']] },
    { key: 'levelId', label: 'Strecke der Murmel-Liga (in Arbeit)', type: 'select', restart: true, affectsDuration: true, visible: (p) => p.mode === 'level',
      options: [['', 'keine (Level wie oben)'], ...EBS.KnockoutLevels.menu()] },
    { key: 'minutes', label: 'Uhr (10 Minute Timer)', type: 'select', restart: true, affectsDuration: true, visible: (p) => p.mode === 'level' && p.levelId === 'laptimer',
      options: [[10, '10 Minuten'], [5, '5 Minuten'], [15, '15 Minuten']] },
    { key: 'look', label: 'Welt (Optik)', type: 'select', restart: true, visible: (p) => p.mode === 'level',
      options: [['', 'wie die Strecke'], ...LOOK_CHOICES] },
    { key: 'cam', label: 'Kamera im Querformat (Gesamtlevel)', type: 'select', restart: true, visible: (p) => p.mode === 'level',
      options: [['ride', 'Fahrt: folgt dem Feld'], ['sections', 'Abschnitte: fest, gleitet zum nächsten']] },
    { key: 'intro', label: 'Einstiegsflug übers Level (Querformat)', type: 'select', restart: true, affectsDuration: true, visible: (p) => p.mode === 'level',
      options: [['on', 'An (7 s, The Avalanche 4 s)'], ['off', 'Aus']] },
    { key: 'series', label: 'Rennen im Querformat (Gesamtlevel)', type: 'select', restart: true, affectsDuration: true, visible: (p) => p.mode === 'level',
      options: [['one', 'Ein Rennen (rund 3,5 min, The Avalanche 2,5 min)'], ['two', 'Zwei Rennen mit Gesamtwertung (rund 7 min, The Avalanche 5 min)']] },
    { key: 'short', label: 'Short-Bahnen (hochkant)', type: 'select', restart: true, enabled: (p) => p.mode === 'race' || p.mode === 'stage',
      options: [['A', 'A: Pick your color'], ['B', 'B: Follow the gold one'], ['C', 'C: Who survives the floors']] },
    { key: 'stage', label: 'Bahn (Eine Bahn, quer)', type: 'select', restart: true, enabled: (p) => p.mode === 'stage',
      options: LONG.map((s, i) => [i, `${i + 1}. ${s.title}`]) },
    { key: 'element', label: 'Baustein (Galerie)', type: 'select', restart: true, enabled: (p) => p.mode === 'gallery',
      options: [['all', 'Alle nacheinander'], ...GALLERY] },
    { key: 'slowmo', label: 'Zeitlupe bei knappen Entscheidungen', type: 'select', restart: true, options: [['on', 'An'], ['off', 'Aus']] },
    { key: 'marks', label: 'Krone und Warnring', type: 'select', options: [['on', 'An'], ['off', 'Aus']] },
    { key: 'display', label: 'Anzeige', type: 'select', options: [['on', 'An'], ['off', 'Aus (nur Bahn)']] },
    { key: 'videoEnd', label: 'Videoende', type: 'select', affectsDuration: true, options: [['finish', 'Mit dem Rennende (Länge automatisch)'], ['free', 'Freie Länge']] },
  ],
  supportsCamera: false, supportsClips: true,                     // Der Renderer hält keinen Zustand zwischen Bildern
  audio: AUDIO_CLASSIC, audioForParams: audioFor,
  createAudioMixPlan,
  hasNaturalDuration: (cfg) => ['race', 'level'].includes(cfg.params.mode) && cfg.params.videoEnd === 'finish',
  createExportPlan: (cfg, world) => racePlan(cfg, world),
  durationLabel: { pending: 'Länge des Rennens wird berechnet …', complete: 'Automatisch: bis zum Ende des Rennens.' },
  chapters: (sim) => (sim.chapterLog || []).map((c) => ({ timeSec: c.t / (sim.timeScale || 1), title: c.title })),
  normalizeParams,
  create: createSim,
  createRenderer: (ctx) => new KnockoutRenderer(ctx),
  panelStats(sim) {
    if (sim.mode === 'gallery') return [{ key: 'element', label: 'Baustein', value: sim.spec.label }];
    const s = sim.snapshot();
    return [
      ...(sim.series ? [{ key: 'race', label: 'Rennen', value: `${s.race} / ${s.races}${s.standings.length ? ` · gesamt vorn ${s.standings[0].name} (${s.standings[0].total})` : ''}` }] : []),
      { key: 'stage', label: 'Bahn', value: `${s.stage + 1} / ${s.stages} · ${s.title}` },
      { key: 'alive', label: 'Im Rennen', value: fmtInt(s.alive) },
      { key: 'lead', label: 'Vorne', value: s.order[0] || '–' },
      { key: 'out', label: 'Raus', value: s.out.length ? s.out.join(', ') : '–' },
      // Drehbuch (M8, G6): feste Seeds je Bahn bzw. Abschnitt aus dem Casting; gilt nur mit seinem Grund-Seed
      { key: 'script', label: 'Drehbuch', value: sim.cfg.script ? ((sim.mode === 'level' ? (sim.cfg.level !== 'standard' ? EBS.Knockout.AVALANCHE_CAST : EBS.Knockout.GAUNTLET_CAST) : EBS.Knockout.LONG_CAST).some((c) => c.seed === sim.seed) ? 'an' : 'an (anderer Seed)') : 'aus' },
    ];
  },
  panelNote: (sim) => sim.snapshot().summary,
});

// Short-Casting (M7, scripts/knockout-casting.mjs --list, Seeds 1–200): je Fassung die besten vollständigen Seeds
// (höchstens 40 s, knappes Finale, Führungswechsel, Sturz auf der Gefahrenbahn, bei B GOLD im Finale, niemand hängt).
// A: 134 vollständig, davon die besten 24; B: alle 15; C: alle 23.
const SHORT_CAST = {
  A: [3, 35, 47, 50, 51, 74, 87, 97, 103, 107, 122, 131, 137, 139, 141, 160, 163, 167, 171, 175, 177, 192, 193, 196],
  B: [23, 32, 55, 57, 71, 81, 82, 88, 98, 104, 136, 149, 173, 177, 190],
  C: [15, 32, 42, 53, 56, 58, 64, 69, 81, 95, 99, 104, 105, 106, 128, 131, 133, 136, 139, 160, 182, 185, 199],
};
/** Nächster geprüfter Short-Seed ab seed (sonst der erste der Liste). */
const castShortSeed = (seed, short = 'A') => { const list = SHORT_CAST[short] || SHORT_CAST.A; return list.find((s) => s >= seed) ?? list[0]; };

// Gesamtlevel THE TOWER (G3, scripts/knockout-casting.mjs --level tower, Seeds 1–200): 23 vollständig (höchstens 40 s,
// knappe Schleuse oder Sturz, knappes Finale, Führungswechsel im Finale, niemand braucht einen Anstoß). Davon hier
// die mit echtem Fotofinish (Platz 1 und 2 unter 0,3 s, Einblendung PHOTO FINISH).
const TOWER_CAST = [4, 9, 59, 109, 125, 137, 149, 182];
/** Nächster geprüfter Turm-Seed ab seed (sonst der erste der Liste). */
const castTowerSeed = (seed) => TOWER_CAST.find((s) => s >= seed) ?? TOWER_CAST[0];

// Gesamtlevel TRAP TOWER (Rush, scripts/knockout-casting.mjs --level trap, Seeds 1–200): vollständig heißt höchstens
// 40 s, Sturz auf dem Falltür-Boden, knappes Finale, Führungswechsel im Finale, kein Anstoß, Aktionswerte erreicht und
// keine Ausgeschiedene vor dem Sieg an der Ziellinie. Seit R5 Teil 2 mit der Klappen-Regel lateAny (vorher rollten
// ausgeschiedene Murmeln als Geister durchs Ziel, etwa bei 83): 14 vollständig, alle unter 0,3 s. Vorher (R5 Teil 1)
// 14, 36, 83, 84, 95, 111, 114, 140, 149, 151, 174, 182, 183, 198; (R2, mit Zeitlupe) 67, 70, 86, 104, 110, 134, 137.
const TRAP_CAST = [41, 45, 49, 72, 95, 111, 121, 126, 134, 138, 146, 182, 195, 199];
/** Nächster geprüfter Trap-Tower-Seed ab seed (sonst der erste der Liste). */
const castTrapSeed = (seed) => TRAP_CAST.find((s) => s >= seed) ?? TRAP_CAST[0];

// TRAP TOWER neu im Kaminzimmer (R5 Teil 2, scripts/knockout-casting.mjs --level trapkamin, Seeds 1–200): dieselben
// Prüfungen wie TRAP TOWER, ebenfalls mit lateAny. Seit R6 mit THE WAVE und FLIPPERS statt SWEEPERS, darum neu gecastet
// (Aktionswerte angepasst, siehe RUSH_ACTION im Casting): 9 vollständig, alle unter 0,3 s. Der erste Eintrag ist die
// Empfehlung für die Vorlage: Bei 28 liegt MINT zwischendurch auf Platz 19 von 24, geht als Sechste von sieben ins
// Finale und gewinnt (0,17 s, 34,6 s); an der Schleuse nach FLIPPERS trennt nur gut eine Murmelbreite die Letzte drinnen
// von der Ersten draußen.
// Vorher (R5 Teil 2): 65, 6, 21, 27, 66, 68, 78, 113, 131, 151, 178, 183, 198.
const TRAPKAMIN_CAST = [28, 20, 54, 63, 85, 131, 152, 170, 200];
/** Empfohlener Seed (Standard-Seed 42 und alles, was nicht in der Liste steht), sonst der gewählte geprüfte Seed. */
const castTrapKaminSeed = (seed) => (TRAPKAMIN_CAST.includes(seed) ? seed : TRAPKAMIN_CAST[0]);

// TOY TOWER (R7, Kinder-Level, scripts/knockout-casting.mjs --level toytower, Seeds 1–200): dieselben Prüfungen wie
// TRAP TOWER neu (Aktionswerte angepasst, siehe RUSH_ACTION im Casting): 9 vollständig, alle unter 0,3 s. Der erste
// Eintrag ist die Empfehlung für die Vorlage: Bei 16 geht ORANGE als Sechste von sieben ins Finale und gewinnt (0,16 s,
// 34,8 s); bei 122 lag CYAN zwischendurch auf Platz 23 von 24.
const TOYTOWER_CAST = [16, 122, 180, 188, 139, 150, 20, 103, 29];
/** Empfohlener Seed (Standard-Seed 42 und alles, was nicht in der Liste steht), sonst der gewählte geprüfte Seed. */
const castToyTowerSeed = (seed) => (TOYTOWER_CAST.includes(seed) ? seed : TOYTOWER_CAST[0]);

// Langvideo-Drehbücher (M8, scripts/knockout-casting.mjs --long): je Grund-Seed ein Seed pro Bahn. Geschichte: Die
// Außenseiterin entkommt dreimal knapp und kommt ins Finale, der frühe Spitzenreiter stürzt auf Bahn 7 am Hammer,
// das Finale entscheidet ein Fotofinish (unter 0,3 s). Das Drehbuch gilt nur zusammen mit seinem Grund-Seed
// (Aufstellung). Der erste Eintrag ist die Empfehlung für die Vorlage: ohne Stoß, und die dritte knappe Rettung
// kommt erst in der Mitte des Videos.
const LONG_CAST = [
  // YELLOW entkommt auf Bahn 1, 2 und 6 knapp, RED stürzt auf Bahn 7, Fotofinish 0,277 s, Podest GOLD, ORANGE, YELLOW
  { seed: 3, script: [3933459010, 2179995249, 158089584, 2882867000, 1028737525, 3419242489, 3721404399, 4281868964, 280307425, 2009495816], underdog: 'YELLOW', leader: 'RED' },
  // GREEN entkommt auf Bahn 1, 2 und 3 knapp, RED stürzt auf Bahn 7, Fotofinish 0,257 s, Podest BLACK, GREEN, PINK
  { seed: 2, script: [1296469324, 3194329758, 1671238307, 688202754, 4285078904, 1618655811, 2544194846, 1031947465, 3733490268, 1428153327], underdog: 'GREEN', leader: 'RED' },
  // GOLD entkommt auf Bahn 1, 3 und 6 knapp, CYAN stürzt auf Bahn 7, Fotofinish 0,234 s, Podest PURPLE, LIME, GOLD; ein Stoß auf Bahn 1
  { seed: 1, script: [3132729028, 276461215, 3979003516, 2074541184, 3217042755, 3738335172, 1063340469, 776204934, 3160761223, 3041406069], underdog: 'GOLD', leader: 'CYAN' },
];
/** Drehbuch zum Grund-Seed (sonst das erste, die Empfehlung). */
const castLong = (seed) => LONG_CAST.find((c) => c.seed === seed) || LONG_CAST[0];

// Gesamtlevel THE GAUNTLET (G6, scripts/knockout-casting.mjs --story): Drehbuch Abschnitt für Abschnitt, gerechnet mit
// Einstiegsflug. Geschichte: Die Außenseiterin entkommt dreimal knapp und kämpft im Finale im Fotofinish um den Sieg,
// ein früher Spitzenreiter stürzt in der Hammergasse, Platz 1 und 2 trennen weniger als 0,15 s, niemand braucht einen
// Anstoß. 0 im Drehbuch heißt Grund-Seed. Der erste Eintrag ist die Empfehlung für die Vorlage: Die knappen
// Rettungen verteilen sich übers Video (die letzten beiden kurz vor dem Finale), und kein Abschnitt zieht sich.
const GAUNTLET_CAST = [
  // GREEN entkommt in Abschnitt 2, 8 und 9 knapp und gewinnt, LIME stürzt in der Hammergasse, Fotofinish 0,125 s,
  // Podest GREEN, PINK, YELLOW, Video 3:21 min
  { seed: 1, script: [0, 0, 4012558754, 0, 0, 0, 1012860517, 2432261259, 3248022227, 1003354678], underdog: 'GREEN', leader: 'LIME' },
  // GREEN entkommt in Abschnitt 2, 3 und 5 knapp (in 5 um weniger als eine Murmelbreite) und gewinnt, NAVY stürzt in
  // der Hammergasse, Fotofinish 0,124 s, Podest GREEN, YELLOW, ORANGE, Video 3:31 min (TILT dauert 40 s)
  { seed: 4, script: [0, 3879832192, 791229985, 0, 1761338124, 0, 2558919375, 3751665676, 461732041, 176347750], underdog: 'GREEN', leader: 'NAVY' },
  // SILVER entkommt in Abschnitt 2, 3 und 9 knapp und wird Zweite, MINT stürzt in der Hammergasse, Fotofinish 0,150 s,
  // Podest BLACK, SILVER, BROWN, Video 3:14 min
  { seed: 2, script: [0, 1004446663, 1738348783, 0, 73999703, 1601878192, 3456007667, 0, 3783823125, 1495263803], underdog: 'SILVER', leader: 'MINT' },
];
/** Drehbuch zum Grund-Seed (sonst das erste, die Empfehlung). */
const castGauntlet = (seed) => GAUNTLET_CAST.find((c) => c.seed === seed) || GAUNTLET_CAST[0];

// Zwei Rennen mit Gesamtwertung (G9, scripts/knockout-casting.mjs --series): Paarungen aus GAUNTLET_CAST, jedes Rennen
// mit seinem Drehbuch. Der erste Eintrag ist die Empfehlung für die Vorlage.
const SERIES_CAST = [
  // Rennen 1 (Seed 2): BLACK gewinnt, GREEN wird nur Zehnte (1 Punkt). Rennen 2 (Seed 4): BLACK scheidet schon in
  // Abschnitt 1 aus, GREEN gewinnt im Fotofinish (0,124 s) und ist mit 26 zu 25 Punkten Gesamtsiegerin; als Zweite
  // im Ziel wäre es BLACK geworden. Video rund 7:05 min
  { seed: 2, seed2: 4 },
];
// Gesamtlevel THE AVALANCHE (Rush R4, scripts/knockout-casting.mjs --story --level avalanche): Geschichte wie bei THE
// GAUNTLET, der frühe Spitzenreiter stürzt in SWEEPERS oder SHIFTING FLOORS (spec.story.fall). Der erste Eintrag ist
// die Empfehlung für die Vorlage.
const AVALANCHE_CAST = [
  // R6: zwölf Abschnitte (FLIPPERS nach TRAPDOORS, THE WAVE nach SHIFTING FLOORS), darum alle Geschichten neu, wie seit
  // R5 mit --escapes 2. Grund-Seeds 1 bis 10: fünf vollständig (2, 3, 5, 8, 10), 1 und 4 scheitern, 6, 7 und 9 nach
  // rund 300 Probeläufen abgebrochen. Vorher Seed 26, 31 und 1 mit zehn Abschnitten. In vier der fünf entkommt die
  // Außenseiterin das erste Mal knapp an der Schleuse nach FLIPPERS.
  // ROSE entkommt in Abschnitt 3 und 8 knapp und gewinnt das Fotofinish (0,089 s), MINT stürzt in SWEEPERS,
  // Podest ROSE, OLIVE, PINK, Video 2:43 min
  { seed: 2, script: [0, 0, 560042335, 0, 0, 1668988668, 0, 0, 0, 1545596660, 2928010898, 1023548566], underdog: 'ROSE', leader: 'MINT' },
  // MAROON entkommt in Abschnitt 3 und 11 knapp und gewinnt das Fotofinish (0,104 s), ORANGE stürzt in SHIFTING FLOORS,
  // Podest MAROON, YELLOW, LIME, Video 2:38 min
  { seed: 3, script: [0, 0, 275532917, 0, 0, 3452797727, 0, 3679287, 0, 0, 1756220991, 484102277], underdog: 'MAROON', leader: 'ORANGE' },
  // BROWN entkommt in Abschnitt 3 und 11 knapp und wird Zweite (0,097 s), WHITE stürzt in SWEEPERS,
  // Podest PEACH, BROWN, PURPLE, Video 2:41 min
  { seed: 10, script: [0, 0, 3394803858, 0, 0, 743878456, 0, 0, 0, 0, 0, 3668196692], underdog: 'BROWN', leader: 'WHITE' },
  // RUST entkommt in Abschnitt 3 und 4 knapp und gewinnt das Fotofinish (0,136 s), SAND stürzt in SWEEPERS,
  // Podest RUST, RED, YELLOW, Video 2:40 min
  { seed: 5, script: [0, 0, 2660670600, 0, 0, 475763253, 0, 125221501, 0, 0, 1190940769, 2861796363], underdog: 'RUST', leader: 'SAND' },
  // LILAC entkommt in Abschnitt 1 und 10 knapp und wird Zweite (0,128 s), BROWN stürzt in SWEEPERS,
  // Podest BLUE, LILAC, CYAN, Video 2:44 min
  { seed: 8, script: [0, 0, 0, 0, 0, 3461673830, 0, 355922617, 0, 0, 4270540016, 1663988866], underdog: 'LILAC', leader: 'BROWN' },
];
/** Drehbuch zum Grund-Seed (sonst das erste, die Empfehlung). */
const castAvalanche = (seed) => AVALANCHE_CAST.find((c) => c.seed === seed) || AVALANCHE_CAST[0];
// Zwei Rennen durch THE AVALANCHE (scripts/knockout-casting.mjs --series --level avalanche): Paarungen aus AVALANCHE_CAST
const AVALANCHE_SERIES_CAST = [
  // R6 (zwölf Abschnitte): Rennen 1 (Seed 3): MAROON gewinnt, ROSE holt keinen Punkt. Rennen 2 (Seed 2): MAROON scheidet
  // schon in Abschnitt 1 aus, ROSE schlägt OLIVE im Fotofinish (0,089 s) und ist mit 25 Punkten punktgleich mit MAROON,
  // aber im letzten Rennen vorn: Gesamtsiegerin. Als Zweite hätte ROSE den Titel verloren. Video rund 5:41 min.
  // Vorher (R5) Seed 31 und 1, davor Seed 29 und 26.
  { seed: 3, seed2: 2 },
];

/** Paarung zum Grund-Seed (sonst die erste) samt beiden Drehbüchern; level 'rush' und 'kamin' nehmen THE AVALANCHE. */
const castSeries = (seed, level = 'standard') => {
  const rush = level === 'rush' || level === 'kamin', list = rush ? AVALANCHE_SERIES_CAST : SERIES_CAST, one = rush ? castAvalanche : castGauntlet;
  const c = list.find((x) => x.seed === seed) || list[0];
  return { seed: c.seed, script: one(c.seed).script.slice(), seed2: c.seed2, script2: one(c.seed2).script.slice() };
};

EBS.Knockout = { normalizeParams, simWorld, SHORT_CAST, castShortSeed, TOWER_CAST, castTowerSeed, TRAP_CAST, castTrapSeed, TRAPKAMIN_CAST, castTrapKaminSeed, TOYTOWER_CAST, castToyTowerSeed, LONG_CAST, castLong, GAUNTLET_CAST, castGauntlet, SERIES_CAST, castSeries, AVALANCHE_CAST, castAvalanche, AVALANCHE_SERIES_CAST };
})();
