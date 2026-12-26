/* Marble Knockout · Murmel-Liga: gemeinsame Tabellen (Bauplan vom 05.12.2026, Baustein T1).
 * OUT_KINDS: Jedes Aus hat einen Grund (how). Die Tabelle ordnet ihm den Text im Video (englisch) und eine Familie zu.
 * Die Familie zählt für die Vielfalts-Pflicht (Bauplan Abschnitt 2): Ein Video braucht mehrere Familien.
 *   gate   Knappheit (Schleuse zu, letzter Platz)        fall   Sturz (Loch, Grube, von der Kante)
 *   grab   Greifer (Kuckuck, Greifarm, Ufo)              morph  Verwandlung (Eisblock, platt, Kaugummi)
 *   hunt   Jäger (Flut, Walze, Boden klappt weg)         luck   Glücksfach (falsche Tür)
 *   arena  Überleben (von der Scholle gefallen)          other  alles andere (festgesessen)
 * Ein Grund, der hier fehlt, zeigt nur OUT. Neue Gründe trägt man hier ein; die Simulation liest die Tabelle nicht. */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const K = (text, fam) => ({ text, fam });
  const OUT_KINDS = {
    // Knappheit
    late: K('TOO SLOW', 'gate'), last: K('LAST PLACE', 'gate'), cup: K('NO CUP', 'gate'),
    // Sturz
    fell: K('FELL', 'fall'), jail: K('LOCKED UP', 'fall'), moat: K('INTO THE MOAT', 'fall'), drain: K('DOWN THE DRAIN', 'fall'),
    lava: K('INTO THE LAVA', 'fall'), space: K('LOST IN SPACE', 'fall'), binned: K('BINNED', 'fall'), ice: K('THE ICE BROKE', 'fall'),
    rejected: K('REJECTED', 'fall'), hit: K('HIT BY THE TRAIN', 'fall'), knocked: K('KNOCKED OUT', 'fall'), blown: K('BLOWN AWAY', 'fall'), spun: K('SPUN OUT', 'fall'),
    pushed: K('PUSHED OFF', 'fall'), choco: K('INTO THE CHOCOLATE', 'fall'),
    // Greifer
    cuckoo: K('SNATCHED BY THE CUCKOO', 'grab'), claw: K('GRABBED BY THE CLAW', 'grab'), ufo: K('ABDUCTED', 'grab'),
    vacuum: K('VACUUMED', 'grab'), chest: K('EATEN BY THE CHEST', 'grab'), frog: K('CAUGHT BY THE FROG', 'grab'),
    ghost: K('SPOOKED', 'grab'), balloon: K('FLOATED AWAY', 'grab'), train: K('TOOK THE TRAIN', 'grab'),
    // Verwandlung
    frozen: K('FROZEN SOLID', 'morph'), flattened: K('FLATTENED', 'morph'), gum: K('STUCK IN THE GUM', 'morph'),
    // Jäger
    flood: K('CAUGHT BY THE FLOOD', 'hunt'), boulder: K('CAUGHT BY THE BOULDER', 'hunt'), behind: K('TOO FAR BEHIND', 'hunt'),
    snowball: K('SNOWBALLED', 'hunt'),
    // Jagd-Rennen (J1, levels/hunt.js): Wurm, Gewitterwolke, Schleim
    eaten: K('GOT EATEN', 'hunt'), zapped: K('ZAPPED', 'hunt'), slimed: K('SLIMED', 'hunt'),
    burned: K('BURNED', 'hunt'),                                     // Brandrand (J9, THE MAP IS BURNING)
    melted: K('MELTED', 'hunt'),                                     // Lava (J10, THE LAVA IS RISING)
    naughty: K('NAUGHTY', 'morph'),                                   // Kohle (Weihnachts-Short NAUGHTY OR NICE?)
    fries: K('TURNED INTO FRIES', 'morph'),                           // Kartoffel geplatzt (HOT POTATO)
    cat: K('CAUGHT BY THE CAT', 'morph'),                             // Pfotenhieb (RED LIGHT, GREEN LIGHT)
    mud: K('IN THE MUD', 'morph'),                                    // Schlammgraben (TUG OF WAR)
    // Glücksfach, Überleben, Rest
    door: K('WRONG DOOR', 'luck'), roulette: K('RED POCKET', 'luck'), arena: K('FELL OFF', 'arena'), stuck: K('GOT STUCK', 'other'),
  };
  const NONE = K('OUT', 'other');
  /** Eintrag zu einem Grund; note.jail (Sturz ins Gefängnis) geht vor. */
  const outKind = (how, jail) => (jail && (how === 'fell' || !how) ? OUT_KINDS.jail : OUT_KINDS[how] || NONE);

  EBS.KnockoutLiga = { OUT_KINDS, outKind };
})(typeof window !== 'undefined' ? window : globalThis);
