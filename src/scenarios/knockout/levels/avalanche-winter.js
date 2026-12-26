/* Marble Knockout · Langvideo THE AVALANCHE im Winter (R50, Plan docs/LANGVIDEO_AVALANCHE_PLAN_2026-12-15.md).
 *
 * Dieselbe Strecke wie THE AVALANCHE (levels-rush.js), unverändert in der Physik: gleiche Abschnitte, Maße, Regeln.
 * Anders sind nur Feld (24 Murmeln aus dem Kader league24, Quote wie im Prüfstand bench-avalanche), Welt (Winter),
 * Ton (Sound-Kit „Murmel“ mit Klängen zu Meldungen, ohne Grundgeräusch und Musik) und Anzeige:
 *   pitStyle 'ice'  Fallgruben als Eisspalte statt schwarzer Schacht (art.js, nur Level mit dieser Zeile)
 *   hudLand 'liga'  Querformat-Anzeige für den Kader (renderer.js): Röhre OUT mit Muster und Gesicht, Schrift mit
 *                   dunklem Saum, Karte der Stufe schmal oben, Zeilen zum Mitfiebern
 * Zwei Rennen mit Gesamtwertung über die Einstellung series: 'two' (series.js), wie bei THE AVALANCHE.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { LEVELS, register } = EBS.KnockoutLevels;

  register({
    ...LEVELS.avalanche, id: 'avalanche-winter', rules: { ...LEVELS.avalanche.rules },
    field: null, cast: 'league24', sprint: 'bench-tower',
    // Quote nach Designbuch 2.1 für 24 Murmeln und zwölf Etappen (wie bench-avalanche)
    quota: [22, 20, 18, 16, 14, 12, 11, 10, 8, 7, 6, 1],
    look: 'snowday', sound: 'cues', kit: 'marble-kit-v1',
    pitStyle: 'ice', hudLand: 'liga',
    menu: 'Langvideo: The Avalanche im Winter (in Arbeit)',
  });
})(typeof window !== 'undefined' ? window : globalThis);
