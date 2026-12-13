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
    icebowl: 'WAIT FOR THE DOOR', kickbacks: "DON'T GET KICKED BACK", crossing: 'MIND THE TRAIN', geysers: 'DODGE THE GEYSERS',
    blower: 'CROSS WHILE IT BLOWS', vacuum: "DON'T GET VACUUMED", popcorn: 'HOP TO THE EXIT',
  };
  /** Neue Vorlage (o.v = 2, Fahrplan Shorts P0): Die Kamera schaut nach dem Schließen der Schleuse schon auf das
   *  nächste Hindernis (peek) und die Freigabe kommt später (release); dazu Regelzeile, längere Aus-Karten und
   *  höchstens zwei kleine Karten zugleich (show, nur Bild). peek und release ändern den Ablauf; Türme ohne v bleiben
   *  deshalb bitgleich (LUCKY TOWER ist so erschienen). */
  const V2 = { rules: { release: 1.0, peek: 0.3 }, show: { rule: 'mid', outT: 3.0, maxTags: 2 }, sound: 'cues' };
  /** Kurzformat (o.v = 3, Plan docs/LIGA_SHORTS_KURZFORMAT_2026-12-11.md, Abschnitt 2): 20 bis 25 s. Zwei Teile, dann
   *  ein Finale aus dem Baukasten (finales.js, o.final), 16 Murmeln (16 → 8 → 4 → 1), Pause an der Schleuse 0,5 s,
   *  Siegerkarte 1,2 s mit dem Text des Finales. Anzeige und Ton wie V2. */
  const V3 = { rules: { release: 0.5, peek: 0.3, endHold: 1.2 }, castN: 16, quota: [8, 4, 1], pad: 90 };

  /** Sprint-Turm anmelden: drei Teile ids, dann das Finale. o.look Welt, o.words Gag-Wörter, o.hook Frage im ersten
   *  Bild, o.menu Eintrag in der Auswahl, o.h Höhe des Turms (Rahmen fürs Aus), o.v 2 für die neue Vorlage,
   *  o.rule eigene Regelzeilen je Teil ({ id: 'TEXT' }), o.extra Zusatzteile am Trichter je Teil
   *  ({ id: { tooth: 'left' | 'right', gum: 'left' | 'right', moat: 'water' | 'icewater' } }, siehe gallery-liga.js;
   *  moat ändert nur das Bild des Grabens), o.title eigener Titel je Teil ({ id: 'TITEL' }, nur Bild). */
  function sprint(id, title, ids, o = {}) {
    const BASE = LEVELS.clocktower, parts = ids.map((p) => G.PARTS.find((q) => q.id === p)), v3 = o.v === 3, v2 = o.v === 2 || v3;
    const ruleOf = (P) => (v2 ? (o.rule && o.rule[P.id]) || RULE[P.id] || '' : '');
    const finalBuild = LEVELS.trapkamin.sections.find((s) => s.id === 'final').build;
    // Kurzformat: Finale aus dem Baukasten (o.final), sonst die Drehbühne aus TRAP TOWER
    const F = v3 ? G.FINALES[o.final] : null;
    if (v3 && !F) throw new Error(`Sprint-Turm ${id}: unbekanntes Finale ${o.final}`);
    const finalSec = F ? { id: 'final', title: F.title, world: 'gold', build: F.build, tags: F.tags, rule: F.rule, finale: F.id }
      : { id: 'final', title: 'FINAL', world: 'gold', build: finalBuild, tags: G.T([], ['turntable'], []) };
    return register({
      ...BASE, id, title, hook: o.hook || BASE.hook, rules: { ...BASE.rules, ...(v2 ? V2.rules : {}), ...(v3 ? V3.rules : {}) }, gold: null, premiere: ids,
      ...(v2 ? { show: { ...V2.show, ...(F ? { win: F.win } : {}) }, sound: V2.sound } : {}),
      ...(v3 ? { castN: V3.castN } : {}),
      look: o.look || BASE.look, words: o.words || BASE.words,
      bounds: { x0: 0, y0: 0, x1: 1080, y1: o.h || 9000 }, quota: v3 ? V3.quota : [14, 10, 7, 1],
      sections: [
        ...parts.map((P, i) => ({ id: P.id, title: (o.title && o.title[P.id]) || P.title, world: P.world, hazard: !!P.hazard, trapsAt: P.trapsAt, hurry: P.hurry,
          build: G.stage(P, v3 ? { ...(o.extra && o.extra[P.id]), short: true, ...(i ? {} : { pad: V3.pad }) } : o.extra && o.extra[P.id]), tags: P.tags,
          ...(ruleOf(P) ? { rule: ruleOf(P) } : {}) })),
        finalSec,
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

  // SNOWBALL TOWER neu im Kurzformat (Plan Kurzformat, Paket K0, 11.12.2026): ersetzt den langen SNOWBALL TOWER
  // (snowtower, bleibt zum Nachrechnen). SPEED STRIP, ICE BOWL, dann F1 SNOWBALL!. SPEED STRIP zuerst: Die Pfeile
  // bringen das erste Ereignis nach gut 1 s (mit ICE BOWL zuerst erst nach 8 s). In Arbeit.
  sprint('snowball', 'SNOWBALL TOWER', ['speedstrip', 'icebowl'],
    { v: 3, final: 'snowball', look: 'snowdayHoch', words: ['WHEE', 'BRRR', 'CRUNCH', 'BONK'], hook: 'RUN FROM THE SNOWBALL!',
      menu: 'Sprint · Snowball Tower kurz (in Arbeit)', h: 9000 });

  // CANDY TOWER im Kurzformat (Plan Kurzformat, Short Nr. 2, 11.12.2026): COIN PUSHER und MOGULS in kurzer Fassung,
  // dann F3 FINAL JUMP über den Schokoladensee. COIN PUSHER zuerst: Der Schieber bringt das erste Aus nach knapp 3 s
  // (mit MOGULS zuerst erst nach 11 s). In Arbeit.
  sprint('candy', 'CANDY TOWER', ['coinpusher', 'moguls'],
    { v: 3, final: 'jump', look: 'candyHoch', words: ['YUM', 'BOING', 'SPLASH', 'BONK'], hook: 'WHO STICKS THE LANDING?',
      menu: 'Sprint · Candy Tower kurz (in Arbeit)', h: 9000 });

  // PRIZE TOWER im Kurzformat (Plan Kurzformat, Short Nr. 3, 12.12.2026): KICKBACKS und CROSSING in kurzer Fassung,
  // dann F6 THE CLAW im Greifautomaten. KICKBACKS zuerst: Die Schläger schlagen ab gut 2 s sichtbar und werfen
  // die Ersten zurück (KICKED BACK, im Median nach 2,8 s); mit CROSSING zuerst käme das erste Ereignis erst nach 6 s. In Arbeit.
  sprint('prize', 'PRIZE TOWER', ['kickbacks', 'crossing'],
    { v: 3, final: 'claw', look: 'toyHoch', words: ['BOING', 'CLANK', 'WHOOSH', 'BONK'], hook: 'WHO WILL THE CLAW PICK?',
      menu: 'Sprint · Prize Tower kurz (in Arbeit)', h: 9000 });

  // CUPCAKE TOWER im Kurzformat (Plan Kurzformat, Short Nr. 4, 12.12.2026): ROULETTE und TOASTER, dann F5 MUSICAL CUPS
  // auf dem Muffinblech. ROULETTE zuerst: rote und grüne Fächer bringen das erste Ereignis früh; der TOASTER hat keine
  // Meldungen. In Arbeit.
  sprint('cupcake', 'CUPCAKE TOWER', ['roulette', 'toaster'],
    { v: 3, final: 'cups', look: 'bakeryHoch', words: ['YUM', 'POP', 'CRUNCH', 'BONK'], hook: 'WHEN THE MUSIC STOPS …',
      menu: 'Sprint · Cupcake Tower kurz (in Arbeit)', h: 9000 });

  // REEF TOWER im Kurzformat (Plan Kurzformat, Short Nr. 5, 12.12.2026): BLACK HOLE als Strudel (WHIRLPOOL, DOWN THE
  // DRAIN) und GEYSERS in kurzer Fassung, dann F2 LAST DOOR: Die Tür zur Schatzkammer geht langsam zu, davor lauert die
  // Truhe. Strudel zuerst: Das erste Aus kommt nach rund 2,5 s (mit GEYSERS zuerst erst nach 7 s). In Arbeit.
  sprint('reef', 'REEF TOWER', ['blackhole', 'geysers'],
    { v: 3, final: 'door', look: 'reefHoch', words: ['BLUB', 'SPLASH', 'WHOOSH', 'BONK'], hook: "DON'T FEED THE CHEST!",
      menu: 'Sprint · Reef Tower kurz (in Arbeit)', h: 9000, title: { blackhole: 'WHIRLPOOL' }, extra: { blackhole: { whirl: true } } });

  // ICE TOWER im Kurzformat (Plan Kurzformat, Short Nr. 6, 12.12.2026): FREEZE RAY (Strahl blitzt in kurzer Fassung
  // öfter) und BLOWER, dann F7 THIN ICE: Die Eisscholle bricht Stück für Stück, die Letzte auf dem Eis gewinnt.
  // FREEZE RAY zuerst: Das erste Einfrieren kommt im Median nach gut 3 s (BLOWER zuerst: 3,5 s). In Arbeit.
  sprint('ice', 'ICE TOWER', ['freezeray', 'blower'],
    { v: 3, final: 'ice', look: 'snowdayHoch', words: ['BRRR', 'CRACK', 'WHOOSH', 'BONK'], hook: 'WHO FALLS THROUGH THE ICE?',
      menu: 'Sprint · Ice Tower kurz (in Arbeit)', h: 9000 });

  // COZY TOWER im Kurzformat (Plan Kurzformat, Short Nr. 7, 13.12.2026): VACUUM (kurze Fassung: zwei Rampen, der
  // Rüssel greift öfter) und POPCORN (kurz: steiler), dann F4 ROULETTE: Das Roulette-Rad vor dem Kamin dreht, wer über
  // der roten Tasche hält, fällt hinaus. Abweichung vom Plan: VACUUM statt TUBE MAIL, weil der Spruch den Staubsauger
  // braucht und TUBE MAIL kein Aus hat. VACUUM zuerst: Das erste Aus kommt nach rund 2,7 s. In Arbeit.
  sprint('cozy', 'COZY TOWER', ['vacuum', 'popcorn'],
    { v: 3, final: 'roulette', look: 'kaminHoch', words: ['SLURP', 'POP', 'CLICK', 'BONK'], hook: 'THE VACUUM IS HUNGRY',
      menu: 'Sprint · Cozy Tower kurz (in Arbeit)', h: 9000 });

  G.sprint = sprint; G.SPRINT_RULE = RULE;
})(typeof window !== 'undefined' ? window : globalThis);
