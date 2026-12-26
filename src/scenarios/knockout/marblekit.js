/* Sound-Kit „Murmel“ (marble-kit-v1): hochwertigere Klänge für Murmel-Level, per Schalter.
 *
 * Die Klänge baut scripts/build-marble-kit-audio.mjs nach assets/audio/mk1-*.ogg (Kenney-Aufnahmen, CC0, als Körper
 * plus gedämpfte Synthese; Nachweis in assets/audio/README.md und MARBLE_KIT_AUDIO.json). Diese Datei sagt, welches
 * Ereignis welchen Klang bekommt, und hat ein eigenes festes Mischprofil (feste Pegel, keine Lautheits-Einmessung).
 *
 * Einschalten für ein Level: eine Zeile in seiner Anmeldung, `kit: 'marble-kit-v1'` (wirkt nur mit Ton `cues` oder
 * mehr). Ohne diese Zeile bleibt alles wie bisher; der Ton ändert nie das Rennen (Klang-Ereignisse zählen nicht zum
 * Zustands-Hash). */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const ID = 'marble-kit-v1';
  const vars = (base, n) => Array.from({ length: n }, (_, i) => `mk1-${base}-${i}`);
  const S = (samples, gain, o = {}) => ({ samples: Array.isArray(samples) ? samples : [samples], gain, semis: 0, detune: 0.3, minGap: 0.3, ...o });

  /** Ereignis → Klang. Reihenfolge = Vorrang im Mischplan; die ersten KEY sind Meldungen, der Rest Aufprall. */
  const EVENTS = {
    winner: { label: 'Sieg (Akkord-Schimmer)', ...S('mk1-win', 0.34, { detune: 0, minGap: 2 }) },
    kit_confetti: { label: 'Konfetti-Plopp', ...S('mk1-confetti', 0.2, { detune: 0.2, minGap: 2 }) },
    cue_outro: { label: 'Ausklang (Konfetti)', ...S('mk1-confetti', 0.2, { detune: 0.2, minGap: 3 }) },
    knockout: { label: 'Ausscheiden (weich)', ...S('mk1-out', 0.2, { detune: 0.6 }) },
    cue_hiss: { label: 'Schmelzen/Zischen', ...S('mk1-melt', 0.26, { detune: 0.5 }) },
    cue_whoosh: { label: 'Verbrennen', ...S('mk1-burn', 0.26, { detune: 0.5 }) },
    cue_zap: { label: 'Stromschlag', ...S('mk1-zap', 0.24, { detune: 0.5 }) },
    cue_smash: { label: 'Einschlag dumpf', ...S('mk1-thud', 0.3, { detune: 0.5 }) },
    kit_thud: { label: 'Einschlag dumpf (Lavabombe)', ...S('mk1-thud', 0.3, { detune: 0.5 }) },
    cue_crack: { label: 'Boden bricht', ...S('mk1-crumble', 0.26, { detune: 0.5 }) },
    kit_crumble: { label: 'Boden bricht', ...S('mk1-crumble', 0.28, { detune: 0.4, minGap: 1 }) },
    kit_rocket: { label: 'Schub Rakete (ROCKET)', ...S('mk1-rocket', 0.24, { detune: 0.4, minGap: 0.5 }) },
    kit_turbo: { label: 'Schub groß (TURBO)', ...S('mk1-turbo', 0.22, { detune: 0.4, minGap: 0.4 }) },
    kit_boost: { label: 'Schub klein (BOOST)', ...S('mk1-boost', 0.22, { detune: 0.5, minGap: 0.3 }) },
    kit_pickup: { label: 'Einsammeln', ...S(vars('pickup', 2), 0.16, { detune: 0.2, minGap: 0.2 }) },
    cue_luck: { label: 'Glück', ...S(vars('pickup', 2), 0.16, { detune: 0.2, minGap: 0.5 }) },
    kit_spring: { label: 'Absprung (Sprungpolster)', ...S(vars('spring', 2), 0.26, { detune: 0.3, minGap: 0.5 }) },
    kit_phew: { label: 'Knapp entkommen', ...S('mk1-phew', 0.2, { detune: 0.3, minGap: 1 }) },
    cue_back: { label: 'Rückkehr', ...S('mk1-phew', 0.2, { detune: 0.3, minGap: 1 }) },
    kit_whoosh: { label: 'Gefahr im Anflug (Whoosh)', ...S('mk1-whoosh', 0.2, { detune: 0.5, minGap: 0.4 }) },
    // SNAKE PIT (J11): Schlange zischt, schnappt, schluckt, gräbt sich ein und taucht auf
    kit_hiss: { label: 'Schlange zischt (Marke)', ...S('mk1-hiss', 0.14, { detune: 0.4, minGap: 0.8 }) },
    kit_snap: { label: 'Schlange schnappt (Biss)', ...S('mk1-snap', 0.22, { detune: 0.4, minGap: 0.3 }) },
    kit_gulp: { label: 'Schlange schluckt (Fang)', ...S('mk1-gulp', 0.22, { detune: 0.4, minGap: 0.4 }) },
    kit_dig: { label: 'Schlange taucht in den Sand', ...S('mk1-dig', 0.2, { detune: 0.3, minGap: 1 }) },
    kit_burst: { label: 'Schlange taucht auf', ...S('mk1-burst', 0.22, { detune: 0.3, minGap: 1 }) },
    // RED LIGHT, GREEN LIGHT: Katze wacht auf, Ente quietscht, Katze schnurrt
    kit_meow: { label: 'Katze wacht auf (Miau)', ...S('mk1-meow', 0.19, { detune: 0.7, minGap: 0.5 }) },
    kit_squeak: { label: 'Quietsche-Ente', ...S('mk1-squeak', 0.18, { detune: 0.2, minGap: 0.5 }) },
    kit_purr: { label: 'Katze schnurrt', ...S('mk1-purr', 0.1, { detune: 0, minGap: 2 }) },
    // TUG OF WAR: CATS VS DOGS: Pfiff, Ablenkungen, Riese, Winzling, Schlamm, Schütteln (Miau und Wuff je Größe verstimmt)
    kit_plop: { label: 'Platsch in den Schlamm (Stufe je Figur)', ...S('mk1-mud', 0.24, { detune: 0.2, minGap: 0.08, scale: [-7, 0, 2, 4, 5, 7] }) },
    kit_shake: { label: 'Nasses Fell schüttelt sich', ...S('mk1-shake', 0.22, { detune: 0, minGap: 2 }) },
    kit_whistle: { label: 'Schiedsrichter pfeift', ...S('mk1-whistle', 0.12, { detune: 0, minGap: 2 }) },
    kit_laser: { label: 'Laserpunkt taucht auf', ...S('mk1-laser', 0.16, { detune: 0, minGap: 2 }) },
    kit_chitter: { label: 'Eichhörnchen schnattert', ...S('mk1-chitter', 0.17, { detune: 0, minGap: 2 }) },
    kit_bigmeow: { label: 'Riesenkatze (Miau tief)', ...S('mk1-meow', 0.24, { semis: -8, detune: 0, minGap: 2 }) },
    kit_bigwoof: { label: 'Riesenhund (Wuff tief)', ...S('mk1-bark', 0.24, { semis: -8, detune: 0, minGap: 2 }) },
    kit_mew: { label: 'Kätzchen (Miau hoch)', ...S('mk1-meow', 0.17, { semis: 6, detune: 0, minGap: 2 }) },
    kit_yip: { label: 'Welpe (Wuff hoch)', ...S('mk1-bark', 0.18, { semis: 8, detune: 0, minGap: 2 }) },
    cue_bubble: { label: 'Warnung/Marke', ...S('mk1-warn', 0.16, { detune: 0.2, minGap: 0.8 }) },
    cue_rumble: { label: 'Warnung/Marke', ...S('mk1-warn', 0.16, { detune: 0.2, minGap: 0.8 }) },
    cue_crackle: { label: 'Warnung/Marke', ...S('mk1-warn', 0.16, { detune: 0.2, minGap: 0.8 }) },
    cue_event: { label: 'Ereignis', ...S('mk1-warn', 0.16, { detune: 0, minGap: 1.5 }) },
    cue_bad: { label: 'Pech', ...S('mk1-bad', 0.17, { detune: 0.3, minGap: 0.5 }) },
    // noch ohne eigenen Kit-Klang (bisherige Synthese), Grenze des Kits v1
    cue_hurry: { label: 'HURRY UP (Ticken, bisher)', ...S('synth:liga-ticks', 0.16, { detune: 0, minGap: 3 }) },
    cue_freeze: { label: 'Eingefroren (bisher)', ...S('synth:liga-freeze', 0.13) },
    cue_beam: { label: 'Vom Ufo geholt (bisher)', ...S('synth:ufo', 0.14, { semis: 5, minGap: 1 }) },
    cue_void: { label: 'Ins Schwarze (bisher)', ...S('synth:liga-void', 0.16, { minGap: 0.4 }) },
    finish: { label: 'Ziel (je Platz tiefer)', ...S('mk1-finish', 0.16, { detune: 0, minGap: 0.08, scale: [0, -2, -3, -5, -7, -8, -10, -12, -14, -15, -17, -19] }) },
    gate: { label: 'Tor/Drehkreuz', ...S(vars('gate', 2), 0.34, { detune: 0.2, minGap: 0.5 }) },
    podium: { label: 'Podest', ...S('mk1-win', 0.2, { detune: 0, minGap: 2 }) },
    traps: { label: 'Fallen zu', ...S(vars('gate', 2), 0.26, { semis: -3, minGap: 1 }) },
    fall: { label: 'Sturz im Finale', ...S('mk1-out', 0.22, { semis: -3, detune: 0.4, minGap: 0.5 }) },
    plank: { label: 'Planke löst sich', ...S(vars('roll', 2), 0.3, { detune: 0.6, minGap: 0.2 }) },
    kit_heave: { label: 'Zug am Seil (Katzen höher, Hunde tiefer)', ...S('mk1-heave', 0.14, { detune: 0.5, minGap: 0.12, scale: [3, -2] }) },
    // 10 MINUTE TIMER (levels/laptimer.js): eigene Dateien lt1-*, alles leise; Glocke und Umbau haben Vorrang
    lt_bell: { label: 'Glocke bei 0:00 (Timer)', ...S('lt1-bell', 0.2, { detune: 0, minGap: 2 }) },
    lt_final: { label: 'Schlussminute beginnt (Timer)', ...S('lt1-bell', 0.2, { semis: 5, detune: 0, minGap: 2 }) },
    lt_shift: { label: 'Umbau der Strecke (Timer)', ...S('lt1-shift', 0.24, { detune: 0.3, minGap: 1 }) },
    lt_tick: { label: 'Ticken der letzten zehn Sekunden (Timer)', ...S('lt1-tick', 0.2, { detune: 0, minGap: 0.3, scale: [0, 3] }) },
    lt_turbo: { label: 'Rad läuft schneller (Timer)', ...S('mk1-turbo', 0.13, { semis: -4, detune: 0, minGap: 2 }) },
    lt_star: { label: 'Stern erscheint, Stern geholt (Timer)', ...S('mk1-pickup-1', 0.17, { detune: 0, minGap: 0.4, scale: [-5, 0] }) },
    lt_lead: { label: 'Neue Führende (Timer)', ...S('lt1-lead', 0.13, { detune: 0, minGap: 1.5 }) },
    lt_fire: { label: 'Feuerwerk (Timer)', ...S('lt1-fire', 0.17, { detune: 1.5, minGap: 0.3 }) },
    lt_lap: { label: 'Runde voll (Timer)', ...S('lt1-lap', 0.085, { detune: 0, minGap: 0.35, scale: [0, 4] }) },
    // ×2 OR ×3 (levels/multiply.js): Tritte steigen mit jeder Stufe, das kleine Bonbon höher als der dicke Planet
    kit_flood: { label: 'Erstes Glas platzt, Murmeln prasseln', ...S('mk1-flood', 0.34, { detune: 0, minGap: 1 }) },
    kit_flood2: { label: 'Zweites Glas platzt (leiser)', ...S('mk1-flood', 0.2, { semis: -2, detune: 0, minGap: 1 }) },
    kit_rewind: { label: 'Zurückspulen', ...S('mk1-rewind', 0.16, { detune: 0, minGap: 1 }) },
    kit_stomp2: { label: 'Tritt ×2 (steigt je Stufe)', ...S('mk1-stomp', 0.2, { detune: 0, minGap: 0.2, scale: [0, 2, 4, 7, 9, 12, 14, 16, 19] }) },
    kit_stomp3: { label: 'Tritt ×3 (tiefer, steigt je Stufe)', ...S('mk1-stomp', 0.27, { detune: 0, minGap: 0.2, scale: [-12, -10, -8, -5, -3, 0] }) },
    kit_jam: { label: 'Knopf klemmt', ...S('mk1-spring-0', 0.2, { semis: -7, detune: 0.2 }) },
    kit_slip: { label: 'Danebengetreten', ...S('mk1-squeak', 0.13, { semis: -3, detune: 0.2 }) },
    kit_crack: { label: 'Glas bekommt einen Sprung (weich)', ...S('mk1-snap', 0.13, { detune: 0.2, minGap: 0.1, scale: [-4, -1] }) },
    kit_popmany: { label: 'Babys teilen sich (viele)', ...S('mk1-pops-1', 0.12, { detune: 0.4, minGap: 0.1 }) },
    // CAN CHONK FIT THROUGH? (levels/chonk.js): eigene Dateien ck1-*; je enger das Loch, desto höher Quetschen und Plopp
    kit_squash: { label: 'PIP landet auf CHONK', ...S('ck1-squash', 0.32, { detune: 0, minGap: 1 }) },
    kit_pop: { label: 'CHONK ploppt heraus (Stufe je Loch)', ...S('ck1-pop', 0.3, { detune: 0, minGap: 0.4, scale: [-5, -3, 0, 2, 7, -2] }) },
    kit_rip: { label: 'Kartonboden reißt', ...S('ck1-rip', 0.24, { detune: 0, minGap: 1 }) },
    kit_land: { label: 'CHONK plumpst auf', ...S('ck1-land', 0.3, { detune: 0.5, minGap: 0.4 }) },
    kit_slide: { label: 'CHONK rutscht durchs Glasrohr', ...S('ck1-slide', 0.13, { detune: 0, minGap: 1 }) },
    kit_crank: { label: 'Nudelwalzen drehen', ...S('ck1-crank', 0.19, { detune: 0, minGap: 1 }) },
    kit_squeeze: { label: 'CHONK quetscht sich (Stufe je Loch)', ...S('ck1-squeeze', 0.17, { detune: 0.4, minGap: 0.2, scale: [-5, -3, 0, 2, 4, -2] }) },
    kit_popfew: { label: 'Babys teilen sich (wenige)', ...S('mk1-pops-0', 0.11, { detune: 0.4, minGap: 0.1 }) },
    // Aufprall (Vorrang danach; Dichte begrenzt der Mischplan)
    hit_track: { label: 'Murmel trifft Bahn', ...S([...vars('hit-light', 3), ...vars('hit-mid', 2)], 0.3, { ref: 0.6, detune: 0.8, minGap: 0.03 }) },
    hit_marble: { label: 'Murmel trifft Murmel', ...S(vars('marble', 3), 0.17, { ref: 0.6, detune: 0.6, minGap: 0.085 }) },
    peg: { label: 'Stift', ...S(vars('marble', 3), 0.1, { ref: 0.6, semis: 3, detune: 1.2, minGap: 0.05 }) },
    bumper: { label: 'Bumper', ...S(vars('spring', 2), 0.18, { ref: 0.6, detune: 0.5, minGap: 0.1 }) },
    tramp: { label: 'Trampolin', ...S(vars('spring', 2), 0.13, { ref: 0.6, detune: 1, minGap: 0.12 }) },
    flip: { label: 'Weiche', ...S(vars('gate', 2), 0.14, { semis: 4, detune: 0.3, minGap: 0.15 }) },
    nudge: { label: 'Rütteln', ...S(vars('roll', 2), 0.12, { detune: 0.3, minGap: 0.5 }) },
  };
  const KEY = Object.keys(EVENTS).indexOf('hit_track');

  /** Festes Mischprofil: Pegel und Dichte. Höchstens max Klänge je win Sekunden, davon höchstens hitMax Aufprall je
   *  hitWin Sekunden; viele Aufpralle zugleich werden leiser statt dichter (duck). */
  const MIX = { profile: ID, fixedGainDb: 5, ceilingDb: -6, win: 0.3, max: 4, hitWin: 0.12, hitMax: 2, duck: 0.7 };

  /** Klänge zu einer Meldung der Simulation (Liste, auch leer). Was das Kit nicht kennt, nimmt die bisherige Zuordnung. */
  function cuesOf(note) {
    const C = EBS.KnockoutCues;
    if (note.kind === 'luck') {
      const w = note.what;
      if (w === 'BOOST') return ['kit_pickup', 'kit_boost'];
      if (w === 'TURBO') return ['kit_pickup', 'kit_turbo'];
      if (w === 'ROCKET') return ['kit_pickup', 'kit_rocket'];
      if (w === 'BOING') return ['kit_spring'];
      if (w === 'SWAP') return ['kit_pickup', 'kit_whoosh'];                                             // Geschenke (levels/santa.js)
      if (w === 'NICE') return ['kit_pickup'];                                                           // Urteil (levels/naughty.js)
      if (w === 'ZAPPED') return ['cue_zap'];                                                            // kaputte Lampe (levels/xmastree.js)
      if (w === 'COOKIE') return ['kit_gulp', 'kit_boost'];
      if (w === 'BOUNCE' || w === 'SPEED STRIP') return [];                                              // Trampolin klingt schon selbst
    }
    if (note.kind === 'bad' && note.what === 'CRUMBLE') return ['kit_crumble'];
    if (note.kind === 'bad' && note.what === 'BONK') return ['kit_spring', 'kit_thud'];
    if (note.kind === 'bad' && note.what === 'SNOW BOMB') return ['kit_burst'];
    if (note.kind === 'bad' && note.what === 'FROZEN') return ['cue_freeze'];
    if (note.kind === 'phew') return ['kit_phew'];
    if (note.kind === 'winner') return ['kit_confetti'];
    const t = C.cueOf(note);
    return t ? [t] : [];
  }
  /** Gilt das Kit für dieses Level? (eine Zeile `kit: 'marble-kit-v1'` in der Anmeldung) */
  const on = (spec) => !!spec && spec.kit === ID;

  EBS.MarbleKit = { ID, EVENTS, KEY, MIX, cuesOf, on };
})(typeof window !== 'undefined' ? window : globalThis);
