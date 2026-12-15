/* Murmel-Liga · Ton für Shorts (Fahrplan P1): Klänge zu Meldungen und Grundgeräusch je Welt.
 *
 * Die Simulation schreibt Meldungen (Glück, Pech, Ereignis, Aus mit Grund). Diese Tabelle sagt, welche Meldung
 * welchen Klang bekommt. Die Klänge selbst entstehen in lib/audio.mjs ('synth:liga-…'), die Schleifen für das
 * Grundgeräusch baut scripts/build-liga-audio.mjs nach assets/audio/.
 *
 * Wahl über die Einstellung `tone` oder das Feld `sound` eines Levels:
 *   classic  wie bisher (alte Level und erschienene Shorts bleiben auch im Ton gleich)
 *   cues     dazu die Klänge zu Meldungen
 *   full     dazu das Grundgeräusch der Welt
 *   loud     wie full, das Ganze 3 dB lauter (gleiche Mischung, nur der Pegel; Spitzen bis −3 dBFS)
 * Der Ton ändert nie das Rennen: Klang-Ereignisse zählen nicht zum Zustands-Hash. */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const TONES = ['classic', 'cues', 'full', 'loud'];

  /** Klänge zu Meldungen. Reihenfolge = Vorrang im Mischplan (nach Sieg, Aus und Ziel, vor allem Aufprall). */
  const EVENTS = {
    cue_event: { label: 'Ereignis (Ding-dong)', samples: ['synth:liga-dingdong'], gain: 0.15, semis: 0, detune: 0, minGap: 1.5 },
    cue_hurry: { label: 'HURRY UP (Ticken)', samples: ['synth:liga-ticks'], gain: 0.16, semis: 0, detune: 0, minGap: 3 },
    cue_back: { label: 'Rückkehr (Ta-da)', samples: ['synth:liga-tada'], gain: 0.15, semis: 0, detune: 0, minGap: 1 },
    cue_outro: { label: 'Ausklang nach dem Sieg', samples: ['synth:liga-outro'], gain: 0.5, semis: 0, detune: 0, minGap: 3 },
    cue_luck: { label: 'Glück', samples: ['synth:liga-luck'], gain: 0.15, semis: 0, detune: 0.4, minGap: 0.5 },
    cue_bad: { label: 'Pech', samples: ['synth:liga-bad'], gain: 0.17, semis: 0, detune: 0.4, minGap: 0.5 },
    cue_freeze: { label: 'Eingefroren', samples: ['synth:liga-freeze'], gain: 0.13, semis: 0, detune: 0.3, minGap: 0.3 },
    cue_beam: { label: 'Vom Ufo geholt', samples: ['synth:ufo'], gain: 0.14, semis: 5, detune: 0.2, minGap: 1 },
    cue_smash: { label: 'Getroffen (dumpfer Schlag)', samples: ['synth:liga-thud'], gain: 0.2, semis: 0, detune: 0.5, minGap: 0.3 },
    cue_crack: { label: 'Eis bricht', samples: ['synth:liga-crack'], gain: 0.15, semis: 0, detune: 0.5, minGap: 0.3 },
    cue_void: { label: 'Ins Schwarze gezogen', samples: ['synth:liga-void'], gain: 0.16, semis: 0, detune: 0.3, minGap: 0.4 },
    // Gewitterwolke (Jagd J2): weiches Grollen, wenn die Wolke sich eine aussucht; kurzes tiefes Brummen beim Blitz.
    // Beides tief und ohne Höhen, leise gemischt (Hörurteil beim Nutzer, Stopp 1)
    cue_rumble: { label: 'Wolke grollt', samples: ['synth:liga-rumble'], gain: 0.14, semis: 0, detune: 0.3, minGap: 0.8 },
    cue_zap: { label: 'Blitz (tiefes Brummen)', samples: ['synth:liga-zap'], gain: 0.17, semis: 0, detune: 0.3, minGap: 0.3 },
    // Brandrand (Jagd J9): leises Knistern, wenn das Feuer sich eine aussucht; weiches Auffauchen bei der Stichflamme
    cue_crackle: { label: 'Feuer knistert', samples: ['synth:liga-crackle'], gain: 0.13, semis: 0, detune: 0.3, minGap: 0.8 },
    cue_whoosh: { label: 'Stichflamme (Auffauchen)', samples: ['synth:liga-whoosh'], gain: 0.16, semis: 0, detune: 0.3, minGap: 0.3 },
    // Lava (Jagd J10): tiefes, weiches Blubbern, wenn die Lava sich eine aussucht; weiches Zischen beim Fang (Fontäne)
    cue_bubble: { label: 'Lava blubbert', samples: ['synth:liga-bubble'], gain: 0.15, semis: 0, detune: 0.3, minGap: 0.8 },
    cue_hiss: { label: 'Lava zischt', samples: ['synth:liga-hiss'], gain: 0.14, semis: 0, detune: 0.3, minGap: 0.3 },
  };
  /** Aus-Grund → eigener Klang (zusätzlich zum weichen Plopp). Was hier fehlt, hat nur das Plopp. */
  const OUT = { frozen: 'cue_freeze', ufo: 'cue_beam', knocked: 'cue_smash', hit: 'cue_smash', ice: 'cue_crack', space: 'cue_void', drain: 'cue_void', vacuum: 'cue_void', zapped: 'cue_zap', burned: 'cue_whoosh', melted: 'cue_hiss' };

  /** Klang zu einer Meldung der Simulation, oder ''. */
  function cueOf(note) {
    switch (note.kind) {
      case 'luck': return note.back ? 'cue_back' : 'cue_luck';
      case 'bad': return 'cue_bad';
      case 'event': return note.id === 'hurry' ? 'cue_hurry' : note.id === 'back' ? '' : 'cue_event';
      case 'out': return OUT[note.how] || '';
      case 'winner': return 'cue_outro';
      default: return '';
    }
  }

  /** Grundgeräusch je Welt: Datei in assets/audio (1 s Vorlauf, 24 s nahtlose Schleife), Pegel in dB.
   *  Die Pegel stellen jede Schleife auf rund −33 LUFS im fertigen Ton (gemessen je Datei, 08.12.2026). */
  const bed = (file, label, gainDb) => ({ file, label, volumeKey: 'bed', gainDb, referenceMaster: 100, loopStartSec: 1, loopEndSec: 25, fadeSec: 0.4 });
  const BEDS = {
    snowday: bed('liga-bed-snow.ogg', 'Wind und Glöckchen', -10),
    bakery: bed('liga-bed-oven.ogg', 'Ofenknistern', -6.5),
    reef: bed('liga-bed-reef.ogg', 'Blubbern', -6.5),
    forest: bed('liga-bed-forest.ogg', 'Vögel', -12),
    toy: bed('liga-bed-toy.ogg', 'Spieluhr', -9.5),
    candy: bed('liga-bed-candy.ogg', 'Brause', -8),
    kamin: bed('liga-bed-oven.ogg', 'Kaminfeuer', -6.5),
    clock: bed('liga-bed-clock.ogg', 'Uhrwerk', -9),
  };
  /** Stil-Name eines Levels (z. B. 'bakeryHoch') → Welt in BEDS. */
  const worldOf = (look) => {
    const s = String(look || '').toLowerCase();
    return Object.keys(BEDS).find((k) => s.startsWith(k)) || (s.startsWith('snow') ? 'snowday' : s.startsWith('clock') ? 'clock' : '');
  };

  /** Welcher Ton gilt: die Einstellung, sonst das Feld sound des Levels, sonst wie bisher. */
  const toneOf = (params, spec) => (TONES.includes(params && params.tone) ? params.tone : spec && TONES.includes(spec.sound) ? spec.sound : 'classic');

  EBS.KnockoutCues = { TONES, EVENTS, OUT, BEDS, cueOf, worldOf, toneOf, LOUD_DB: 3 };
})(typeof window !== 'undefined' ? window : globalThis);
