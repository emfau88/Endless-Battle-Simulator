/* 24 Marbles Build One Treehouse · Bauplan (R62): Level, Bauteile, Plätze der Murmeln, Zeiten.
 *
 * Maß des Baums: Stammfuß 0,0, x nach rechts, y nach unten (Höhen negativ). Nur Zahlen, kein Bild.
 * Bauteil: [Name, x, y, Breite, Höhe, Haltbarkeit, tragend]. x, y ist die Mitte. Reihenfolge = Bauabfolge. Tragende Teile
 * brechen nie vor dem Einsturz am Ende einer Welle, alles andere geht durch echte Bisse kaputt. */
(function (global) {
  'use strict';
  const EBS = global.EBS, T = (EBS.Treehouse = EBS.Treehouse || {});
  const F1 = -215, F2 = -400, F3 = -588, R = 27, on = (F) => F - 14 - R, BOX = F1 - 138;
  const VIEW = { z: 0.9, x: 760, y: 950 };
  /** Zeiten in Sekunden. build Bauphase, wave Welle bis zum Einsturz, fall Einsturz, talk nächste Idee. */
  const LV = [null,
    { name: 'PICNIC BLANKET', mood: 'morning', n: 4, ducks: 3, build: 5.6, wave: 13.6, fall: 4.6, talk: 3.2, col: 300 },
    { name: 'WOODEN DECK', mood: 'noon', n: 8, ducks: 8, build: 13, wave: 25, fall: 5, talk: 3.2, col: 330, every: 2.6, cap: 6, stack: 3, left: 0.2, pot: 0, bite: 1.25, range: 560 },
    { name: 'TOAST HUT', mood: 'gold', n: 12, ducks: 16, build: 13, wave: 33, fall: 6, talk: 3.2, col: 378, every: 1.9, cap: 9, stack: 4, left: 0.35, pot: 0.45, bite: 1.25, range: 590 },
    { name: 'UMBRELLA FORT', mood: 'sunset', n: 16, ducks: 24, build: 13, wave: 34, fall: 6, talk: 3.2, col: 378, every: 1.7, cap: 10, stack: 3, left: 0.4, pot: 0.3, air: 0.6, bite: 1.25, range: 600 },
    { name: 'GEAR FORTRESS', mood: 'dusk', n: 20, ducks: 36, build: 13, wave: 39, fall: 6.4, talk: 0, col: 378, every: 1.5, cap: 10, stack: 4, left: 0.45, pot: 0.5, air: 0.2, bite: 1.35, range: 610 },
    { name: 'TREE CASTLE', mood: 'night', n: 24, ducks: 100, build: 16, wave: 46, fall: 0, talk: 0, col: 378, every: 0.95, cap: 16, stack: 4, left: 0.48, pot: 0.45, air: 0.26, bite: 1.6, range: 620 },
  ];
  const TIME = { hook: 7.6, meet: 6.2, calm: 14, twist: 14.6, feast: 15, outro: 17.4 };
  /** Riesen: kommen von rechts. pos Halt, in Auftritt (Wellenzeit), punch Boxhiebe, butt Kopfstöße. */
  const GIANT = { 5: { r: 180, x: 716, in: 9, punch: [18.5, 26.5], grab: 33.4, snap: 37.2 }, 6: { r: 190, x: 736, in: 12, punch: [22, 33.5], butt: [28, 38.5, 45.4] } };

  const base = (w) => [['ladder', -190, F1 / 2, 60, 226, 10, 0], ['braceL', -(w + 20) / 2, F1 + 62, w - 40, 120, 16, 1], ['braceR', (w + 20) / 2, F1 + 62, w - 40, 120, 16, 1]];
  const PARTS = [null,
    [['blanket', -178, -374, 270, 150, 9, 1]],
    [...base(262), ['f1', 0, F1, 524, 30, 30, 1], ['rail', -160, F1 - 28, 200, 50, 7, 0], ['slingB', 208, F1 - 50, 90, 90, 9, 0], ['awning', -178, -384, 250, 70, 8, 0], ['flag', 62, F1 - 90, 90, 170, 8, 0]],
    [...base(315), ['f1', 3, F1, 630, 30, 30, 1], ['hut', -173, F1 - 73, 180, 130, 14, 0], ['roof', -173, F1 - 180, 250, 100, 10, 0], ['ladder2', 104, (F1 + F2) / 2, 60, 200, 9, 0], ['f2', 111, F2, 302, 30, 24, 1], ['rail', 62, F2 - 26, 210, 46, 7, 0], ['slingB', 282, F1 - 50, 90, 90, 9, 0], ['slingA', 210, F2 - 50, 90, 90, 9, 0], ['flag', -140, F1 - 264, 90, 100, 7, 0]],
    [...base(315), ['f1', 3, F1, 630, 30, 30, 1], ['hut', -173, F1 - 73, 184, 134, 14, 0], ['hutR', 160, F1 - 69, 152, 124, 13, 0], ['ladder2', 34, (F1 + F2) / 2, 60, 200, 9, 0], ['f2', 7, F2, 590, 30, 26, 1], ['popL', -246, F2 - 44, 130, 90, 10, 0], ['popR', 262, F2 - 44, 130, 90, 10, 0], ['shadeL', -206, -566, 200, 200, 7, 0], ['shadeR', 222, -562, 200, 200, 7, 0], ['shadeM', 16, -620, 250, 260, 12, 0]],
    [...base(315), ['gearL', -318, F1 - 176, 140, 140, 12, 0], ['gearR', 300, F1 - 195, 190, 180, 12, 0], ['f1', 3, F1, 630, 30, 30, 1], ['boxL', -192, F1 - 60, 222, 106, 20, 0], ['boxR', 191, F1 - 60, 224, 106, 20, 1], ['glove', 392, F1 - 60, 190, 90, 99, 1], ['ladder2', 34, (F1 + F2) / 2, 60, 200, 9, 0], ['f2', 7, F2, 590, 30, 26, 1], ['cabin', 3, F2 - 61, 206, 110, 14, 0], ['roof', 3, F2 - 162, 270, 112, 10, 0], ['popL', -246, F2 - 44, 130, 90, 10, 0], ['popR', 262, F2 - 44, 130, 90, 10, 0], ['flag', 36, F2 - 250, 90, 100, 7, 0], ['water', 250, -26, 130, 70, 12, 0], ['lights', 7, F2 + 34, 580, 60, 9, 0]],
    [...base(315), ['gearL', -318, F1 - 176, 140, 140, 12, 0], ['gearR', 300, F1 - 195, 190, 180, 12, 0], ['f1', 3, F1, 630, 30, 30, 1], ['boxL', -192, F1 - 60, 222, 106, 20, 0], ['boxR', 191, F1 - 60, 224, 106, 20, 1], ['glove', 392, F1 - 60, 190, 90, 99, 1], ['ladder2', 34, (F1 + F2) / 2, 60, 200, 9, 0], ['f2', 7, F2, 590, 30, 26, 1], ['towerL', -232, F2 - 122, 170, 230, 14, 0], ['towerR', 238, F2 - 122, 170, 230, 14, 0], ['popL', -330, F2 - 25, 120, 80, 10, 0], ['popR', 334, F2 - 25, 120, 80, 10, 0], ['ladder3', -136, (F2 + F3) / 2, 60, 200, 9, 0], ['f3', 5, F3, 406, 30, 24, 1], ['cabin', 4, F3 - 63, 224, 114, 16, 0], ['roof', 4, F3 - 172, 294, 126, 12, 0], ['flag', 38, F3 - 260, 90, 100, 9, 0], ['water', 250, -26, 130, 70, 12, 0], ['waterL', -254, -26, 130, 70, 12, 0], ['lights', 0, F1 + 50, 620, 80, 9, 0]],
  ];
  /** Platz je Murmel: [x, y, Bauteil darunter]. Leeres Bauteil: Wiese. */
  const g = (x) => [x, -22, ''], f = (F, p) => (x) => [x, on(F), p], a = f(F1, 'f1'), b = f(F2, 'f2'), c = f(F3, 'f3'), bl = (x) => [x, BOX, 'boxL'], br = (x) => [x, BOX, 'boxR'];
  const SPOT = [null,
    [[-236, -372, 'blanket'], [-178, -364, 'blanket'], [-120, -372, 'blanket'], [128, -22, '']],
    [a(-214), a(-150), a(-92), [-190, -96, 'ladder'], a(66), a(122), g(140), g(-112)],
    [b(8), b(66), b(122), [-190, -84, 'ladder'], a(160), a(216), a(-290), [104, -302, 'ladder2'], a(-40), a(40), g(150), g(206)],
    [b(-168), b(-110), b(-52), [-190, -84, 'ladder'], b(88), b(146), b(200), [34, -300, 'ladder2'], a(-40), a(268), g(150), g(206), a(-288), g(260), g(-134), g(-250)],
    [b(-148), b(146), b(-196), [-190, -84, 'ladder'], b(196), br(234), br(122), [34, -300, 'ladder2'], a(-40), br(178), g(140), g(190), g(-128), g(-250), bl(-262), bl(-200), bl(-138), [-290, on(F2) + 2, 'popL'], [310, on(F2) + 2, 'popR'], a(82 - 18)],
    [b(-148), b(146), b(-84), [-190, -60, 'ladder'], b(-28), b(84), c(-172), [34, -300, 'ladder2'], a(-46), c(150), g(136), g(186), g(-128), g(-184), br(234), br(178), br(122), bl(-138), bl(-200), bl(-262), [-190, -140, 'ladder'], c(188), c(-128), b(30)],
  ];
  /** Waffen je Level: [Bauteil, Art, x, y, Seite, Takt, erste Abgabe]. */
  const ARMS = [null, [],
    [['slingB', 'acorn', 168, F1 - 66, 1, 3.2, 3.6]],
    [['slingA', 'toast', 172, F2 - 66, 1, 3.4, 4], ['slingB', 'toast', 242, F1 - 66, 1, 3.9, 6]],
    [['popL', 'pop', -298, F2 - 74, -1, 3.3, 3], ['popR', 'pop', 314, F2 - 74, 1, 3.3, 4.6]],
    [['popL', 'pop', -304, F2 - 58, -1, 3.6, 3], ['popR', 'pop', 318, F2 - 58, 1, 3.8, 4.8], ['water', 'water', 306, -42, 1, 6.4, 7.5]],
    [['popL', 'pop', -376, F2 - 36, -1, 3.9, 2], ['popR', 'pop', 380, F2 - 36, 1, 3.9, 3.9], ['f3', 'toast', 196, F3 - 60, 1, 3.6, 2.8], ['f3', 'toast', -190, F3 - 60, -1, 3.8, 4.8], ['water', 'water', 306, -42, 1, 7.4, 9.5], ['waterL', 'water', -310, -42, -1, 7.4, 6]],
  ];
  Object.assign(T, { F1, F2, F3, R, VIEW, LV, TIME, GIANT, PARTS, SPOT, ARMS });
})(typeof window !== 'undefined' ? window : globalThis);
