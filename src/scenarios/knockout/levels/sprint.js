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

  /** Regelzeile je Teil (Fahrplan Shorts P0.2): höchstens vier Wörter, englisch, sagt, worauf es ankommt. Nur Bild. */
  const RULE = {
    luckyslots: 'BLACK SLOT = OUT', roulette: 'RED POCKET = OUT', freezeray: "DON'T GET FROZEN",
    caramel: 'STICKY = SLOW', wreckingball: 'DODGE THE WRECKING BALL', moonzone: 'LOW GRAVITY', ufo: 'AVOID THE UFO BEAM',
    blackhole: "DON'T GET SUCKED IN", speedstrip: 'HIT THE ARROWS', thinice: 'THE ICE WILL BREAK', toaster: 'POP UP AND OVER',
    musicalcups: 'FIND A CUP IN TIME', moguls: 'JUMP TO OVERTAKE', goldrush: 'WATCH THE GOLDEN GATE', coinpusher: "DON'T GET PUSHED OFF",
    reverse: 'GEARS MAY TURN BACK', hourglass: 'WAIT FOR THE TURN',
    snakes: 'LADDERS GOOD, SNAKES BAD', frog: 'WATCH THE TONGUE', drawbridge: 'CROSS BEFORE IT FLIPS',
    catapult: 'CLEAR THE MOAT', halfpipe: 'SPEED GETS YOU OVER', suddendrop: "DON'T FALL BEHIND",
  };
  /** Neue Vorlage (o.v = 2, Fahrplan Shorts P0): Die Kamera schaut nach dem Schließen der Schleuse schon auf das
   *  nächste Hindernis (peek) und die Freigabe kommt später (release); dazu Regelzeile, längere Aus-Karten und
   *  höchstens zwei kleine Karten zugleich (show, nur Bild). peek und release ändern den Ablauf; Türme ohne v bleiben
   *  deshalb bitgleich (LUCKY TOWER ist so erschienen). */
  const V2 = { rules: { release: 1.0, peek: 0.3 }, show: { rule: 'mid', outT: 3.0, maxTags: 2 }, sound: 'cues' };

  /** Sprint-Turm anmelden: drei Teile ids, dann das Finale. o.look Welt, o.words Gag-Wörter, o.hook Frage im ersten
   *  Bild, o.menu Eintrag in der Auswahl, o.h Höhe des Turms (Rahmen fürs Aus), o.v 2 für die neue Vorlage,
   *  o.rule eigene Regelzeilen je Teil ({ id: 'TEXT' }), o.extra Zusatzteile am Trichter je Teil
   *  ({ id: { tooth: 'left' | 'right', gum: 'left' | 'right', moat: 'water' | 'icewater' } }, siehe gallery-liga.js;
   *  moat ändert nur das Bild des Grabens). */
  function sprint(id, title, ids, o = {}) {
    const BASE = LEVELS.clocktower, parts = ids.map((p) => G.PARTS.find((q) => q.id === p)), v2 = o.v === 2;
    const ruleOf = (P) => (v2 ? (o.rule && o.rule[P.id]) || RULE[P.id] || '' : '');
    const finalBuild = LEVELS.trapkamin.sections.find((s) => s.id === 'final').build;
    return register({
      ...BASE, id, title, hook: o.hook || BASE.hook, rules: { ...BASE.rules, ...(v2 ? V2.rules : {}) }, gold: null, premiere: ids,
      ...(v2 ? { show: { ...V2.show }, sound: V2.sound } : {}),
      look: o.look || BASE.look, words: o.words || BASE.words,
      bounds: { x0: 0, y0: 0, x1: 1080, y1: o.h || 9000 }, quota: [14, 10, 7, 1],
      sections: [
        ...parts.map((P) => ({ id: P.id, title: P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, hurry: P.hurry, build: G.stage(P, o.extra && o.extra[P.id]), tags: P.tags,
          ...(ruleOf(P) ? { rule: ruleOf(P) } : {}) })),
        { id: 'final', title: 'FINAL', world: 'gold', build: finalBuild, tags: G.T([], ['turntable'], []) },
      ],
      menu: o.menu || `Sprint · ${title} (Short)`,
    });
  }

  // LUCKY TOWER (07.12.2026): Glück oder Pech in jeder Etappe. Nagelbrett mit FAST-, SLOW- und OUT-Schlitzen, Roulette
  // mit roter Grube und grünem Schnellfach, Gefrierstrahl; Welt Lebkuchen-Bäckerei. 100 Läufe: Länge Median 37 s.
  sprint('luckytower', 'LUCKY TOWER', ['luckyslots', 'roulette', 'freezeray'],
    { look: 'bakeryHoch', words: ['YUM', 'CRUNCH', 'POP', 'BONK'], menu: 'Spieltag 1 · Lucky Tower (Short)' });

  // Probe der neuen Vorlage (Fahrplan Shorts P0, 08.12.2026): dieselben Teile wie LUCKY TOWER, zum Vergleich mit dem
  // erschienenen Short. In Arbeit, kein eigener Short.
  sprint('sp-probe', 'LUCKY TOWER', ['luckyslots', 'roulette', 'freezeray'],
    { v: 2, look: 'bakeryHoch', words: ['YUM', 'CRUNCH', 'POP', 'BONK'], hook: 'WHO GETS LUCKY?', menu: 'Sprint · Probe neue Vorlage (in Arbeit)' });

  // Staffel 1 (Fahrplan Shorts P2, 08.12.2026): erste Türme mit der neuen Vorlage. In Arbeit, bis der Nutzer die
  // Bilderbögen abgenommen hat. Gemessen (docs/LIGA_SHORTS_STAFFEL1_2026-12-08.md): beide rund 38 s; vorgeschlagene
  // Seeds 174 (SMASH TOWER, COMET gewinnt) und 300 (UFO TOWER, GHOST gewinnt). Die Zusatzteile (extra) bringen das
  // Glück und im UFO TOWER das frühe Ereignis; kein Zahn in WRECKING BALL, dort liegt an der Wand die Fallgrube.
  sprint('smashtower', 'SMASH TOWER', ['caramel', 'wreckingball', 'freezeray'],
    { v: 2, look: 'candyHoch', words: ['SMASH', 'CRUNCH', 'POP', 'BONK'], hook: 'DODGE THE WRECKING BALL!', menu: 'Sprint · Smash Tower (in Arbeit)',
      extra: { caramel: { tooth: 'right' }, freezeray: { tooth: 'left' } } });
  sprint('ufotower', 'UFO TOWER', ['moonzone', 'ufo', 'blackhole'],
    { v: 2, look: 'toyHoch', words: ['ZAP', 'WHOOSH', 'BEEP', 'BONK'], hook: "DON'T GET ABDUCTED!", menu: 'Sprint · Ufo Tower (in Arbeit)',
      extra: { moonzone: { tooth: 'left', gum: 'right' }, ufo: { tooth: 'right' } } });

  // FAIRYTALE TOWER (Fahrplan Shorts, Staffel 3 Nr. 3.3, vorgezogen am 08.12.2026): neue Welt Märchenwald, alle drei
  // Teile noch in keinem Short. Teile ungekürzt (Entscheidung vom 08.12.: Länge frei). In Arbeit.
  sprint('fairytower', 'FAIRYTALE TOWER', ['snakes', 'frog', 'drawbridge'],
    { v: 2, look: 'forestHoch', words: ['RIBBIT', 'HISS', 'SPLASH', 'BONK'], hook: 'THE FROG IS HUNGRY!', menu: 'Sprint · Fairytale Tower (in Arbeit)', h: 14000 });

  // SNOWBALL TOWER (Fahrplan Shorts, Staffel 3 Nr. 3.5, vorgezogen am 08.12.2026, Wunsch des Nutzers: passt zur
  // Jahreszeit): Welt Winterwunderland. Teile ungekürzt (Länge frei). Der Graben am Katapult ist hier als Eiswasser
  // gezeichnet (nur Bild; in der Galerie bleibt er ein Schacht). In Arbeit.
  sprint('snowtower', 'SNOWBALL TOWER', ['catapult', 'halfpipe', 'suddendrop'],
    { v: 2, look: 'snowdayHoch', words: ['WHEE', 'BRRR', 'CRACK', 'BONK'], hook: 'THE BRIDGE IS FALLING!', menu: 'Sprint · Snowball Tower (in Arbeit)', h: 14000,
      extra: { catapult: { moat: 'icewater' } } });

  G.sprint = sprint; G.SPRINT_RULE = RULE;
})(typeof window !== 'undefined' ? window : globalThis);
