/* Marble Knockout · Prüfstand der Murmel-Liga (Masterplan L4, R46).
 * Zwei vorhandene, gemessene Strecken mit dem Kader der Liga: TRAP TOWER neu (hochkant) und THE AVALANCHE (quer).
 * Kein Spieltag und kein Video: Hier werden Kader, Augen und Anzeige ausprobiert, bevor die neuen Strecken stehen.
 * Die Abschnitte sind dieselben wie in levels-rush.js; anders sind nur Feld (24 Murmeln aus dem Kader) und Quote. */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { LEVELS, register } = EBS.KnockoutLevels;

  register({
    ...LEVELS.trapkamin, id: 'bench-tower', rules: { ...LEVELS.trapkamin.rules },
    field: null, cast: 'league24', course: 'bench-avalanche',
  });
  register({
    ...LEVELS.avalanche, id: 'bench-avalanche', rules: { ...LEVELS.avalanche.rules },
    field: null, cast: 'league24', sprint: 'bench-tower',
    // Quote nach Designbuch 2.1 für 24 Murmeln und zwölf Etappen
    quota: [22, 20, 18, 16, 14, 12, 11, 10, 8, 7, 6, 1],
    menu: 'Prüfstand: Trap Tower / The Avalanche mit dem Kader',
  });
})(typeof window !== 'undefined' ? window : globalThis);
