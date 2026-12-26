/* Marble Knockout · Murmel-Liga, Langvideo ONE BY ONE (R51, Plan docs/LANGVIDEO_ONE_BY_ONE_PLAN_2026-12-15.md).
 *
 * 24 Murmeln (Kader league24), 21 Räume aus der Galerie (gallery-liga.js bis gallery-liga4.js), in jedem Raum fliegt
 * genau eine raus (Quote 23, 22, … 3), dann das Finale zu dritt auf der Drehbühne aus TRAP TOWER. Querformat nach Weg A
 * (vom Nutzer am 18.12.2026 gewählt): Der Raum steht 1080 breit in der Bildmitte, links und rechts je 420 feste
 * Seitenflächen (levels/onebyone-art.js). Die Kamera rechnet darum mit einem Bildausschnitt von 1080 × 1080
 * (cam.viewW in levelsim.js) und fährt langsamer als im Short.
 *
 * Die Räume selbst bleiben, wie sie in den erschienenen Shorts sind; Abweichungen laufen nur über die Zusatzteile von
 * G.stage (extra). Die Welt (look) wechselt alle sieben Räume (looks, nur Bild).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const G = EBS.KnockoutLigaParts;
  const { LEVELS, register } = EBS.KnockoutLevels;

  /** Raumfolge (Plan, Abschnitt 2, geprüft am 15.12.2026; in O2 am 18.12. drei Räume getauscht): Nie zwei ähnliche
   *  hintereinander, kurze Räume ans Ende. Getauscht, weil sie mit mehr Murmeln als im Short Anstöße brauchten (Messung
   *  O2, 18 Läufe): GEYSERS (Engpass am Zulauf links, 61 Anstöße, zwei Hänger) → MOGULS, CANNON (Schlange vor der Kanone
   *  löst sich nur mit Anstoß, 26) → HALFPIPE, ICE BOWL (eine Murmel bleibt auf dem Dach über der Schüssel liegen, 17;
   *  auch weiter hinten) → BLOWER; TOASTER rückt dafür an die Stelle von ICE BOWL. */
  const ROOMS = ['caramel', 'moonzone', 'ufo', 'speedstrip', 'roulette', 'popcorn', 'freezeray', 'moguls', 'luckyslots', 'claw', 'halfpipe',
    'wreckingball', 'toaster', 'crossing', 'frog', 'coinpusher', 'hourglass', 'snakes', 'blower', 'press', 'kickbacks'];
  /** Welt je sieben Räume (nur Bild); das Finale behält die letzte. */
  const LOOKS = ['candy', 'forest', 'snowday'];
  /** Regelzeilen, die der Sprint-Turm nicht kennt (höchstens vier Wörter, englisch). */
  const RULE = { popcorn: 'POP UP AND OVER', claw: "DON'T GET GRABBED", press: 'MIND THE PRESS' };
  const N = 24;

  /** Level anmelden; id und rooms für Messungen mit anderer Raumfolge (scripts/onebyone-measure.mjs --rooms) und für
   *  weitere Langvideos mit demselben Ablauf (levels/months.js). over: Felder des Levels, over.ruleText: Regelzeilen. */
  function build(id = 'onebyone', rooms = ROOMS, over = {}) {
    const BASE = LEVELS.clocktower, SR = G.SPRINT_RULE || {};
    const parts = rooms.map((id) => {
      const P = G.PARTS.find((q) => q.id === id);
      if (!P) throw new Error(`ONE BY ONE: unbekannter Raum ${id}`);
      return P;
    });
    const F = LEVELS.trapkamin.sections.find((s) => s.id === 'final');
    return register({
      ...BASE, id, title: 'ONE BY ONE', format: 'long', castN: N, gold: null, premiere: [],
      hook: 'ONE GOES OUT IN EVERY ROOM',
      // wie die neue Vorlage der Shorts: Blick auf den nächsten Raum nach dem Schließen; Freigabe nach 1,3 s (Zeit für die
      // Aus-Karte), 6 s Jubel nach dem Sieg. Start wie im Short (0,4 s): Mit 2 s Ruhe verkeilte sich im Startregal eine
      // Murmel über dem Scharnier der ersten Klappe.
      rules: { ...BASE.rules, release: 1.3, peek: 0.3, endHold: 6 },
      // Anzeige: Seitenflächen nach Weg A, in der Mitte die Liga-Anzeige ohne Etappen-Karte oben (pill)
      sides: 'onebyone', show: { rule: 'mid', outT: 3.0, maxTags: 2, pill: false },
      sound: 'cues', kit: 'marble-kit-v1',
      look: LOOKS[0], looks: LOOKS, lookEvery: 7,
      // Kamera (Plan, Abschnitt 3): Bildausschnitt 1080 breit, langsam; im Finale näher heran (finalZ)
      cam: { viewW: 1080, zmin: 0.8, zmax: 1.3, lag: 1.0, vmax: [0.7, 0.7], zrate: 0.08, finalZ: 1.25 },
      bounds: { x0: 0, y0: 0, x1: 1080, y1: 40000 },
      quota: [...rooms.map((_, i) => N - 1 - i), 1],
      sections: [
        ...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.hazard ? 1 : undefined, hurry: P.hurry,
          build: G.stage(P), tags: P.tags, rule: (over.ruleText || {})[P.id] || RULE[P.id] || SR[P.id] || '' })),
        { id: 'final', title: 'THE TURNTABLE', world: 'gold', build: F.build, tags: G.T([], ['turntable'], []), rule: 'FIRST ACROSS THE LINE' },
      ],
      menu: id === 'onebyone' ? 'Langvideo · One by One (in Arbeit)' : undefined,
      ...over,
    });
  }
  const spec = build();
  /** Gewählter Seed (Paket O4, 18.12.2026, 200 Läufe): 4:32 min, keine Anstöße, je Raum genau eine, zehn Arten
   *  auszuscheiden, die Favoritin COBALT (am längsten vorn) wird im Finale Zweite, RUBY gewinnt mit 0,21 s Vorsprung.
   *  Test und Export richten sich danach; ein anderer Seed ändert nur diese drei Werte. */
  const SEED = 196, WINNER = 'RUBY', LENGTH = 272.32;
  EBS.KnockoutOneByOne = Object.assign(EBS.KnockoutOneByOne || {}, { ROOMS, LOOKS, RULE, spec, build, SEED, WINNER, LENGTH });
})(typeof window !== 'undefined' ? window : globalThis);
