/* Marble Knockout · Murmel-Liga, Sprint-Türme (Vorschlag Shorts vom 07.12.2026, Abschnitt 4.1, erster Schritt von S1).
 *
 * Ein Sprint-Turm ist ein fertiger Short aus drei Teilen der Galerie (gallery-liga.js bis gallery-liga4.js) und dem
 * Finale aus TRAP TOWER (Drehbühne). Feld und Schleusen wie CLOCK TOWER (24 → 14 → 10 → 7 → 1), dazu Kader, Anzeige
 * und Gags von CLOCK TOWER. Anders als die Probe-Türme (vier Teile, „in Arbeit“) ist ein Sprint-Turm ein fertiges
 * Level. Teile über 11 s bräuchten im Sprint-Turm eine kurze Fassung; die ersten Türme nehmen nur kurze Teile.
 * Die Welt (look) ändert nur das Bild; die Gag-Wörter (words) zeichnet nur die Darstellung.
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const G = EBS.KnockoutLigaParts;
  const { LEVELS, register } = EBS.KnockoutLevels;

  /** Sprint-Turm anmelden: drei Teile ids, dann das Finale. o.look Welt, o.words Gag-Wörter, o.hook Frage im ersten
   *  Bild, o.menu Eintrag in der Auswahl, o.h Höhe des Turms (Rahmen fürs Aus). */
  function sprint(id, title, ids, o = {}) {
    const BASE = LEVELS.clocktower, parts = ids.map((p) => G.PARTS.find((q) => q.id === p));
    const finalBuild = LEVELS.trapkamin.sections.find((s) => s.id === 'final').build;
    return register({
      ...BASE, id, title, hook: o.hook || BASE.hook, rules: { ...BASE.rules }, gold: null, premiere: ids,
      look: o.look || BASE.look, words: o.words || BASE.words,
      bounds: { x0: 0, y0: 0, x1: 1080, y1: o.h || 9000 }, quota: [14, 10, 7, 1],
      sections: [
        ...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, hurry: P.hurry, build: G.stage(P), tags: P.tags })),
        { id: 'final', title: 'FINAL', world: 'gold', build: finalBuild, tags: G.T([], ['turntable'], []) },
      ],
      menu: o.menu || `Sprint · ${title} (Short)`,
    });
  }

  // LUCKY TOWER (07.12.2026): Glück oder Pech in jeder Etappe. Nagelbrett mit FAST-, SLOW- und OUT-Schlitzen, Roulette
  // mit roter Grube und grünem Schnellfach, Gefrierstrahl; Welt Lebkuchen-Bäckerei. 100 Läufe: Länge Median 37 s.
  sprint('luckytower', 'LUCKY TOWER', ['luckyslots', 'roulette', 'freezeray'],
    { look: 'bakeryHoch', words: ['YUM', 'CRUNCH', 'POP', 'BONK'], menu: 'Spieltag 1 · Lucky Tower (Short)' });

  G.sprint = sprint;
})(typeof window !== 'undefined' ? window : globalThis);
