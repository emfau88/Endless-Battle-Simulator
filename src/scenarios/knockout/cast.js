/* Marble Knockout · Kader der Murmel-Liga (Masterplan L2, R46).
 * Ein Kader ist eine Liste aus Nummer, Name, Farbe und Muster. Ein Level nennt seinen Kader mit spec.cast; die
 * Reihenfolge im Kader ist fest (sie bestimmt die Nummern). Level ohne spec.cast behalten ihre Farblisten aus
 * levels.js und sehen aus wie bisher.
 *   pat: Muster, auf die Kugel geschnitten, dreht mit der Murmel (art.js, castPattern)
 *   c2, c3: Zweit- und Drittfarbe des Musters
 *   metal: Glanzverlauf wie GOLD und SILVER
 * Kader-Murmeln haben Augen (art.js, castEyes); der Ausdruck kommt aus dem Zustand des Rennens (renderer.js). */
(function (global) {
  'use strict';
  const EBS = global.EBS;

  // Vom Nutzer am 04.12.2026 nach der Vorschau gewählt: STEEL mit dunklem Band (sonst zu ähnlich zu GHOST), ONYX mit
  // hellem Ring (verschwindet sonst auf dunklem Grund)
  const LEAGUE24 = [
    { no: 1, name: 'RUBY', color: '#e8343a' },
    { no: 2, name: 'EMBER', color: '#f7862a' },
    { no: 3, name: 'SUNNY', color: '#f5e23c' },
    { no: 4, name: 'LIME', color: '#9ad83a' },
    { no: 5, name: 'FERN', color: '#1fa85a' },
    { no: 6, name: 'MINT', color: '#6fe3bd' },
    { no: 7, name: 'AQUA', color: '#22c4dc' },
    { no: 8, name: 'COBALT', color: '#2f6be0' },
    { no: 9, name: 'VIOLET', color: '#8a4de0' },
    { no: 10, name: 'ROSIE', color: '#f25fae' },
    { no: 11, name: 'COCOA', color: '#8b5a32' },
    { no: 12, name: 'GHOST', color: '#eef1f4' },
    { no: 13, name: 'STEEL', color: '#b9c2ca', metal: 'silver', pat: 'band', c2: '#2c333b' },
    { no: 14, name: 'ONYX', color: '#2a2d33', pat: 'ring', c2: '#f1efe6' },
    { no: 15, name: 'GOLDIE', color: '#e3b23c', metal: 'gold' },
    { no: 16, name: 'TIGER', color: '#f79a2a', pat: 'stripes', c2: '#1c1a1a' },
    { no: 17, name: 'ZEBRA', color: '#f4f4f0', pat: 'stripes', c2: '#1c1a1a' },
    { no: 18, name: 'BEE', color: '#f7d21e', pat: 'bands', c2: '#1c1a1a' },
    { no: 19, name: 'COMET', color: '#22307e', pat: 'swirl', c2: '#f4f6ff' },
    { no: 20, name: 'MELON', color: '#2f9e4a', pat: 'core', c2: '#ff6f91', c3: '#2a1a1a' },
    { no: 21, name: 'CANDY', color: '#f4f4f0', pat: 'wedges', c2: '#e02c3c' },
    { no: 22, name: 'OCEAN', color: '#1f5fd0', pat: 'yin', c2: '#5fe8d8' },
    { no: 23, name: 'GALAXY', color: '#4a2a9a', pat: 'dots', c2: '#ffe9a8' },
    { no: 24, name: 'PANDA', color: '#f4f4f0', pat: 'patches', c2: '#1c1a1a' },
  ];

  const CASTS = {};
  /** Kader anmelden; ein zweiter Kader (Sonderfolge) ist eine zweite Liste, keine zweite Strecke. */
  function register(id, members) {
    if (CASTS[id]) throw new Error(`Marble Knockout: Kader ${id} ist schon angemeldet`);
    const byName = {};
    // twin: zweite Murmel mit demselben Namen und Aussehen (zwei Leben je Monat); byName zeigt auf die erste
    for (const m of members) { if (m.twin && byName[m.name]) continue; if (byName[m.name]) throw new Error(`Kader ${id}: ${m.name} doppelt`); byName[m.name] = m; }
    CASTS[id] = { id, members, byName, field: members.map((m) => m.name) };
    return CASTS[id];
  }
  register('league24', LEAGUE24);

  // Sonderfolge Geburtsmonate (22.12.2026): zwölf Murmeln, eine je Monat. tag: kurzes Namensschild auf der Murmel
  // (art.js, castTag), damit man seinen Monat im Feld findet
  register('months12', [
    { no: 1, name: 'JANUARY', tag: 'JAN', color: '#eaf4ff' },
    { no: 2, name: 'FEBRUARY', tag: 'FEB', color: '#f25fae' },
    { no: 3, name: 'MARCH', tag: 'MAR', color: '#1fa85a' },
    { no: 4, name: 'APRIL', tag: 'APR', color: '#6fe3bd' },
    { no: 5, name: 'MAY', tag: 'MAY', color: '#9ad83a' },
    { no: 6, name: 'JUNE', tag: 'JUN', color: '#f5e23c' },
    { no: 7, name: 'JULY', tag: 'JUL', color: '#e8343a' },
    { no: 8, name: 'AUGUST', tag: 'AUG', color: '#f7862a' },
    { no: 9, name: 'SEPTEMBER', tag: 'SEP', color: '#8b5a32' },
    { no: 10, name: 'OCTOBER', tag: 'OCT', color: '#8a4de0' },
    { no: 11, name: 'NOVEMBER', tag: 'NOV', color: '#2f6be0' },
    { no: 12, name: 'DECEMBER', tag: 'DEC', color: '#22c4dc' },
  ]);
  // Langvideo Geburtsmonate (23.12.2026): jeder Monat zweimal, erst alle zwölf, dann noch einmal alle zwölf
  const M12 = CASTS.months12.members;
  register('months24', [...M12, ...M12.map((m) => ({ ...m, no: m.no + 12, twin: true }))]);

  /** Namen in der Reihenfolge der Murmeln. castN: nur die ersten castN. spec.draw (Zahl): Auslosung, welche Murmel welchen
   *  Namen trägt, aus eigenem Seed-Strom; das Rennen selbst ändert sich dadurch nicht (nur Name und Aussehen). */
  function lineup(cast, spec) {
    const l = spec.castN ? cast.field.slice(0, spec.castN) : cast.field.slice();
    if (!(spec.draw >= 0)) return l;
    const rng = new EBS.RNG(EBS.util.hashSeed(spec.draw, 'draw', cast.id));
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  EBS.KnockoutCast = { CASTS, register, lineup, get: (id) => CASTS[id] || null };
})(typeof window !== 'undefined' ? window : globalThis);
