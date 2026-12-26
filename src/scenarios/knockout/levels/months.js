/* Marble Knockout · Murmel-Liga, Langvideo Geburtsmonate (23.12.2026): WHICH BIRTH MONTH SURVIVES?
 *
 * Ablauf wie ONE BY ONE (levels/onebyone.js): 24 Murmeln, je Raum fliegt genau eine raus, Finale zu dritt. Neu ist der
 * Kader months24: jeder Monat hat zwei Murmeln, also zwei Leben. Ein Monat ist erst verloren, wenn beide raus sind; so
 * bleibt der eigene Monat lange im Rennen. Die Räume sind bewusst andere als in ONE BY ONE. Anzeige: levels/months-art.js.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const OBO = EBS.KnockoutOneByOne;
  /** Raumfolge (Messung 23.12.2026): Räume, die sich mit vielen Murmeln stauen, stehen hinten; Fallen und Wege wechseln. */
  const ROOMS = ['chest', 'stairlift', 'tubemail', 'vacuum', 'goldentooth', 'popcorn', 'hooks', 'drawbridge', 'helpinghand', 'reverse',
    'catapult', 'bucketline', 'goldrush', 'thinice', 'pressureplate', 'sorter', 'ferris', 'bouncehouse', 'escapement', 'speedstrip', 'redbox'];
  const LOOKS = ['toy', 'reef', 'bakery'];
  const RULE = {
    popcorn: 'POP UP AND OVER',
    chest: "DON'T GET EATEN", stairlift: 'RIDE THE STAIRS UP', tubemail: 'FIND THE EXPRESS TUBE', vacuum: "DON'T GET SUCKED UP", goldentooth: 'HIT THE GOLDEN TOOTH',
    bouncehouse: 'BOUNCE TO THE EXIT', hooks: 'CATCH A HOOK', helpinghand: 'GET A HELPING HAND', bucketline: 'WAIT FOR THE TIP', pressureplate: 'HIT THE YELLOW PLATE',
    sorter: "DON'T GET REJECTED", ferris: 'CATCH A GONDOLA', escapement: 'WAIT YOUR TURN', redbox: "DON'T BE LAST",
  };
  /** Gewählter Lauf (23.12.2026): Rennen mit Seed 38, Auslosung der Namen Los 18 (KnockoutCast.lineup). JUNE verliert ihr
   *  erstes Leben schon in Raum 1 und gewinnt; der erste Monat (SEPTEMBER) ist erst in Raum 9 nach 2:12 min ganz raus. */
  const SEED = 38, DRAW = 18, WINNER = 'JUNE', LENGTH = 325.78;
  const build = (id = 'birthmonths', rooms = ROOMS) => OBO.build(id, rooms, {
    title: 'BIRTH MONTHS', cast: 'months24', draw: DRAW, hook: 'WHICH BIRTH MONTH WINS?', sides: 'months', ruleText: RULE,
    // Finale ohne Zoom: die ganze Raumbreite bleibt im Bild (mit 1,25 war JUNE im Endspurt fast eine Sekunde nicht zu sehen)
    cam: { ...OBO.spec.cam, finalZ: 1 }, look: LOOKS[0], looks: LOOKS,
    menu: id === 'birthmonths' ? 'Langvideo · Birth Months (in Arbeit)' : undefined,
  });
  const spec = build();
  /** Leben je Monat, aus dem Zustand: Liste in Kalenderfolge mit { name, rids, alive }. */
  const lives = (sim) => EBS.KnockoutCast.get('months12').field.map((name) => { const l = sim.roster.filter((m) => m.name === name); return { name, rids: l.map((m) => m.id), alive: l.filter((m) => m.alive).length }; });
  EBS.KnockoutMonths = Object.assign(EBS.KnockoutMonths || {}, { ROOMS, LOOKS, RULE, spec, build, lives, SEED, DRAW, WINNER, LENGTH });
})(typeof window !== 'undefined' ? window : globalThis);
