/* Marble Knockout · Gesamtlevel „Rush“ (R44): TRAP TOWER (Short, 9:16) und THE AVALANCHE (Langvideo, 16:9)
 *
 * Zweite Level-Reihe mit mehr Murmeln, mehr Ereignissen und kürzeren Wartezeiten. Gewählt über den Schalter
 * params.level = 'rush'; ohne ihn laufen THE TOWER und THE GAUNTLET unverändert (levels.js). Bauweise wie dort: jeder
 * Abschnitt ist eine Bauanleitung build(b, c) in Welt-Koordinaten, Rückgabe { path, sch, entry, exit }.
 * Plan: docs/MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md, Abschnitte 2 bis 6.
 *
 * Stand Paket R4: TRAP TOWER und THE AVALANCHE komplett (zehn Abschnitte, Einstiegsflug mit beiden Karten, Podest,
 * Serie aus zwei Rennen). R5 Teil 2: TRAP TOWER neu (trapkamin) im Kaminzimmer mit der Drehbühne aus THE AVALANCHE.
 * R6: zwei neue Elemente, Wellenboden (THE WAVE) und Klappweichen (FLIPPERS), im neuen Short statt SWEEPERS und in
 * THE AVALANCHE als zwei zusätzliche Abschnitte (zwölf statt zehn).
 */
(function (global) {
  'use strict';
  const EBS = global.EBS;
  const { tand } = EBS.KnockoutHelpers;
  const { cos, PI } = EBS.KnockoutMath;
  const LV = EBS.KnockoutLevel;
  const { LEVELS, COLORS, BANDS, FIELD20, helpers } = EBS.KnockoutLevels;
  const { wallNoses } = helpers;

  // Acht neue Farben (Plan, Abschnitt 6); Farben mit ähnlichem Nachbarn tragen ein weißes Band. Die alten Felder
  // (FIELD16, FIELD20) nennen keine davon und bleiben gleich.
  // Nach der Farbtafel (R1): INDIGO ohne Band (mit Band sah es im Gedränge aus wie NAVY). Das Short nimmt die 20 Farben
  // aus THE GAUNTLET und die vier deutlichsten neuen; SAND (nah an PEACH und SILVER) und INDIGO nur im Langvideo.
  Object.assign(COLORS, {
    OLIVE: '#7a8a24', INDIGO: '#4338b0', PEACH: '#f7b98b', RUST: '#b5531c',
    MAGENTA: '#c2188f', SAND: '#d8c59a', FOREST: '#2d5a2f', ROSE: '#e8889f',
  });
  BANDS.push('RUST', 'FOREST', 'ROSE');
  const FIELD24 = [...FIELD20, 'OLIVE', 'PEACH', 'MAGENTA', 'RUST'];
  const FIELD28 = [...FIELD20, 'OLIVE', 'INDIGO', 'PEACH', 'RUST', 'MAGENTA', 'SAND', 'FOREST', 'ROSE'];

  // ======================================================================= TRAP TOWER (Short)
  // Maße wie THE TOWER: Turm so breit wie das Bild (1080), Wände bei 20 und 1060 (innen 30 bis 1050), r 28 (d 56).

  // 1 · TRAPDOORS (24 → TOP 14, Sturz zählt): Käfig mit zwei Reihen, kurzes Nagelfeld mit zwei Bumpern, darunter ein
  // Falltür-Boden aus sieben Platten (8° nach rechts) über einem Gefängnis. Am Ende des Bodens fällt man rechts in einen
  // Schacht auf die Rampe (10°) nach links in die Schleuse. Nach fünf Stürzen schließen die Falltüren (trapsAt), den
  // Rest entscheidet die Schleuse.
  // Abweichungen vom Plan nach Messung (je 8 Läufe): Mit 5°, Takt 0,7 s, offen 0,8 s und Schließen erst nach zehn
  // Stürzen fielen in jedem Lauf zehn, um die Schleuse kämpfte niemand mehr, und der Abschnitt dauerte 13,7 s. Mit 8°,
  // Takt 1,0 s, offen 0,6 s und Schließen nach fünf: Median 6 Stürze, 4 zu spät, Schleuse zu nach 9,8 s. Platten
  // 2,3 d statt 2,6 d breit (sieben zu 2,6 d füllten die ganze Breite, dann bliebe kein Ausgang zur Rampe). Käfigrand
  // 24 statt 12: Links klemmte eine Murmel zwischen Wand und erstem Scharnier.
  function trapDoors(b, c) {
    const d = c.d, cx = 540;
    b.wall([[20, 110], [20, c.H]]); b.wall([[1060, 110], [1060, c.H]]);   // Turmwände über alle Abschnitte
    b.dropShelf({ x0: 78, x1: 1002, y: 280, n: c.n, flaps: 8, pad: 24, rows: 2 });
    const bumpers = [[330, 630], [750, 630]];
    b.pegField({ x0: 120, y0: 490, cols: 11, rows: 6, dx: 84, dy: 70, rad: d * 0.16,
      skip: (x, y) => bumpers.some(([bx, by]) => (x - bx) ** 2 + (y - by) ** 2 < 90 * 90) });
    for (const [x, y] of bumpers) b.bumper(x, y);
    wallNoses(b, c, 20, 1060, [560, 700, 840]);                          // alle versetzten Reihen
    // Falltür-Boden: Scharnier links an der Wand, sieben Platten nach rechts abwärts
    const xs = 32, Fy = 1000, kF = tand(8), w = 2.3 * d, np = 7, xe = xs + np * w * cos(8 * PI / 180);
    const fl = (x) => Fy + (x - xs) * kF;
    b.trapdoors({ x0: xs, y: Fy, n: np, w, interval: 1.0, blink: 0.5, open: 0.6, start: 1.0, slope: 8 });
    // Gefängnis unter dem Boden (nach der Rückmeldung zu R1 statt eines schwarzen Abgrunds): Wer durch eine Klappe
    // fällt, ist raus (Tötungstiefe 1 d unter der Oberkante), bleibt aber hinter Gittern sichtbar liegen. Unsichtbarer
    // Grund mit 3° nach links und rechte Wand bis unter das Bodenende; die Gruben in zwei überlappenden Stücken unter dem
    // geneigten Boden, das letzte endet kurz vor dem Bodenende. Gezeichnet über decor 'jail' (art.js).
    // Gefangene liegen auf Ebene 4 (levelsim, fell): Grund und Wand unten gelten für beide Ebenen (Maske 5); die linke
    // Wand und der Teil der rechten über dem Bodenende nur für Gefangene, damit die anderen weiter über das Ende rollen.
    const xm = (xs + xe) / 2, xw = xe + 4, kJ = tand(3), jail = (x) => 1300 + (xw - x) * kJ;
    b.track([[30, jail(30)], [xw, jail(xw)]], { hidden: true, rest: 0.1, fric: 0.5, mask: 5 });
    b.track([[xw, fl(xe) + 8], [xw, jail(xw)]], { hidden: true, mask: 5 });
    b.track([[xw, fl(xe) - 80], [xw, fl(xe) + 8]], { hidden: true, mask: 4 });
    b.track([[30, fl(30) - 20], [30, jail(30)]], { hidden: true, mask: 4 });
    b.pit(xs, xm + 40, fl(xs) + 14, jail(xm + 40) - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
    b.pit(xm - 40, xe - 0.3 * d, fl(xm - 40) + 14, jail(xe) - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
    b.decor.push({ kind: 'jail', x0: 30, x1: xw, ya: fl(30), yb: fl(xw), ja: jail(30), jb: jail(xw) });
    // Rampe unter dem Gefängnis von der rechten Wand nach links (10°) in die Schleuse. Sie liegt 140 E tiefer als mit
    // dem Abgrund: Sonst stauten sich die Murmeln im Schacht zwischen Gefängnis und Turmwand.
    const kR = tand(10), ramp = (x) => 1440 + (1050 - x) * kR, ex = 680;
    b.track([[1050, ramp(1050)], [ex, ramp(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: ramp(ex), dir: -1, slope: 10, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d, xl = xe - 0.3 * d;
    const path = [[cx, 250], [cx, fl(cx) - o], [xl, fl(xl) - o], [990, ramp(990) - o], [ex + 0.5 * d, ramp(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, exit: [sch.cx, sch.floorY] };
  }
  // 2 · SWEEPERS (14 → TOP 7): zwei Simse übereinander über die ganze Breite, gegenläufig mit 8°. Jeder hat zwei
  // Lücken (Abkürzung nach unten, kein Abgrund) und einen Kehrarm (zwei Arme zu 3,6 d, 0,25 U/s). Darunter ein
  // Trichter in einen Mischkasten aus fünf Stiften, Rampe nach links in die Schleuse.
  // Abweichung vom Plan nach Messung (je 16 Läufe): Beide Arme kehrten zuerst gegen den Strom; oben stand dann eine
  // Schlange aus sieben Murmeln 2 bis 3 s vor dem Arm. Jetzt kehrt der obere mit dem Strom, der untere dagegen (wirft
  // eine Führende zurück); der Abschnitt ist gleich lang oder kürzer (Median 9,4 s, längster 10,1 s).
  // Maße: Der obere Kehrarm bleibt 200 E von den offenen Klappen der Schleuse darüber und 10 E von der Turmwand weg;
  // der untere schwingt knapp 50 E unter dem oberen Sims durch.
  function trapSweepers(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k8 = tand(8), arm = 3.6 * d, gw = 1.5 * d;
    // Sims A nach rechts (Ende 90 vor der Wand), Sims B von der rechten Wand nach links (Ende 90 vor der Wand)
    const A = (x) => 2240 + (x - 30) * k8, B = (x) => 2640 + (1050 - x) * k8, aEnd = 960, bEnd = 120;
    const ledge = (at, xa, xb, gaps) => {                               // Bahn von xa nach xb mit Lücken (Mitten)
      const cuts = gaps.slice().sort((p, q) => (xa < xb ? p - q : q - p)), dir = xa < xb ? 1 : -1;
      let x = xa;
      for (const g of cuts) { const e = g - dir * gw / 2; b.track([[x, at(x)], [e, at(e)]]); x = g + dir * gw / 2; }
      b.track([[x, at(x)], [xb, at(xb)]]);
    };
    ledge(A, 30, aEnd, [560, 700]);
    ledge(B, 1050, bEnd, [700, 450]);
    // Kehrarme: Spitze knapp über der Bahn (wie in der Galerie); rps < 0 kehrt unten nach rechts, auf A also mit dem
    // Strom, auf B gegen ihn
    const sweep = (at, x, rps) => b.turnstile({ x, y: at(x) - b.rad - 0.15 * d - arm, arm, arms: 2, rps });
    sweep(A, 830, -0.25); sweep(B, 260, -0.25);
    // Trichter (12°) in den Mischkasten (innen 590 bis 910), fünf Stifte 2-1-2, 1,4 d bis zur Wand
    const Cy = 2860, k12 = tand(12), L = 590, R = 910, top = (x) => (x <= L ? Cy + (x - 30) * k12 : Cy + (1050 - x) * k12);
    b.track([[30, Cy], [L, top(L)]]); b.track([[1050, Cy], [R, top(R)]]);
    for (const [x, y] of [[687, 3020], [813, 3020], [750, 3095], [687, 3170], [813, 3170]]) b.peg(x, y, d * 0.16);
    // Rampe (10°) unter dem Kasten nach links in die Schleuse; die rechte Kastenwand ist der Anschlag
    const kR = tand(10), ramp = (x) => 3260 + (R - x) * kR, ex = 540;
    b.wall([[L, top(L)], [L, ramp(L) - 1.6 * d]]); b.wall([[R, top(R)], [R, ramp(R)]]);
    b.track([[R, ramp(R)], [ex, ramp(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: ramp(ex), dir: -1, slope: 10, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [aEnd - 20, A(aEnd - 20) - o], [1000, B(1000) - o], [bEnd + 20, B(bEnd + 20) - o],
      [90, top(90) - o], [L, top(L) - o], [750, 3060], [750, 3220], [R - 0.8 * d, ramp(R - 0.8 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }

  // 3 · FINAL (7 → 1): Trichter über die ganze Breite (20°) in einen Kanal (innen 2,2 Murmeln breit), von vorn in die
  // Drehbühne (R 7 d, drei Ausgänge). Darunter wie im Turm: Fangbahn, Steilabfahrt mit zwei Mulden, offene Zielgerade
  // (5°) und die Schiene hinter dem Ziel.
  // Abweichung vom Plan nach Messung (je 16 bis 24 Läufe): Mit zwei inneren Ringen (0,66 und 0,36) und 0,12 U/s hielt
  // die Bühne die Erste im Median 2,8 s und bis 16 s fest, das Finale dauerte bis 21 s. Mit einem Ring (0,5), drei
  // Speichen und 0,2 U/s: Erste nach 2,2 s heraus (längstens 3,3 s), Finale 10 s (längstens 12,5 s).
  function trapFinal(b, c) {
    const d = c.d, cx = 540, [x0, y0] = c.prev.exit;
    const Fy = y0 + 120, k20 = tand(20), hw = 1.1 * d + b.rad, nl = cx - hw, nr = cx + hw, ny = Fy + (nl - 30) * k20;
    b.track([[30, Fy], [nl, ny]]); b.track([[1050, Fy], [nr, ny]]);
    const R = 7 * d, cy = ny + R + 90;
    b.wall([[nl, ny], [nl, cy - 0.6 * d]], { front: true }); b.wall([[nr, ny], [nr, cy - 0.6 * d]], { front: true });
    b.maze({ x: cx, y: cy, R, rps: 0.2, rings: [0.5], spokes: 3, exits: 3 });
    const run = trapRunOut(b, c, cx, cy + R);
    return { path: [[x0, y0 + 10], [cx, ny - 0.3 * d], [cx, cy], ...run], fin: b.finish, entry: c.prev.exit, exit: null };
  }
  // Unter der Drehbühne (beide Fassungen des Finales gleich): Fangbahn, Steilabfahrt, Zielgerade und Schiene; yb ist die
  // Unterkante der Bühne. Rückgabe: Ideallinie ab der Fangbahn.
  function trapRunOut(b, c, cx, yb) {
    const d = c.d;
    // Fangbahn unter der Bühne nach links (12°); am Ende 90 Luft zur Wand zum Durchfallen
    const kA = tand(12), yA = yb + 150, rowA = (x) => yA + (1050 - x) * kA, xa = 120;
    b.track([[1050, rowA(1050)], [xa, rowA(xa)]]);
    // Steilabfahrt nach rechts (13°) mit zwei Mulden (22°, Gegenhang 10°), endet 90 vor der Wand
    const kB = tand(13), kD = tand(22), kU = tand(10), Bp = [[30, rowA(xa) + 130]];
    const run = (x, kk) => { const [px, py] = Bp[Bp.length - 1]; Bp.push([x, py + (x - px) * kk]); };
    run(330, kB); run(400, kD); run(470, -kU); run(640, kB); run(710, kD); run(780, -kU); run(950, kB);
    b.track(Bp);
    const rowB = (x) => { for (let i = 1; i < Bp.length; i++) if (x <= Bp[i][0]) return Bp[i - 1][1] + (Bp[i][1] - Bp[i - 1][1]) * (x - Bp[i - 1][0]) / (Bp[i][0] - Bp[i - 1][0]); return Bp[Bp.length - 1][1]; };
    // Zielgerade nach links (5°), offen; Ziel bei xf, dahinter die Schiene bis an die Wand
    const kC = tand(5), yC = Bp[Bp.length - 1][1] + 120, rowC = (x) => yC + (1050 - x) * kC, xf = 460, xe = 60;
    b.track([[1050, rowC(1050)], [xf, rowC(xf)], [xe, rowC(xf) + (xf - xe) * tand(1.5)]]);
    b.wall([[xe, rowC(xf) + (xf - xe) * tand(1.5)], [xe, rowC(xf) - 1.4 * d]]);
    const lo = rowC(xf) - b.rad, hi = lo - 3 * d;
    b.finishLine({ ax: xf, ay: hi, bx: xf, by: lo });
    const o = 0.7 * d;
    return [[cx, rowA(cx) - o], [xa, rowA(xa) - o], [60, rowB(60) - o],
      ...Bp.slice(1).map(([x]) => [x, rowB(x) - o]), [1000, rowC(1000) - o], [xf, rowC(xf) - o]];
  }
  // 4 · FINAL im Kaminzimmer (TRAP TOWER neu, R5 Teil 2): Drehbühne wie in THE AVALANCHE (ROTATING MAZE). Die
  // Trichterbahnen (20°) enden links und rechts auf dem Ring (45° vom Scheitel, eine Viertel-Murmel Luft); die Murmeln
  // warten in den Mulden auf dem drehenden Ring und kommen nur durch eine Lücke hinein und unten wieder hinaus (R 7 d,
  // vier Lücken 2,2 Murmeln breit, ein Ring, drei Speichen, 0,12 U/s). Die Turmwände stehen so weit weg wie dort die
  // Seitenwände (Bühnenrand plus 2,3 d). Darunter alles wie im alten Finale.
  function trapFinalGap(b, c) {
    const d = c.d, cx = 540, [x0, y0] = c.prev.exit, k20 = tand(20);
    const Fy = y0 + 120, R = 7 * d, th = Math.PI / 4;
    const Rc = R + 0.75 * b.rad + b.rad + 0.25 * d, xe = cx - Rc * Math.sin(th), yE = Fy + (xe - 30) * k20, cy = yE + Rc * Math.cos(th);
    b.track([[30, Fy], [xe, yE]]); b.track([[1050, Fy], [2 * cx - xe, yE]]);
    b.maze({ x: cx, y: cy, R, rps: 0.12, rings: [0.5], spokes: 3, exits: 4, gapW: 2.2 * d, gapEntry: true });
    const o = 0.7 * d, run = trapRunOut(b, c, cx, cy + R);
    const path = [[x0, y0 + 10], [x0, Fy + (x0 < cx ? x0 - 30 : 1050 - x0) * k20 - o], [cx, cy - R - d], [cx, cy], ...run];
    return { path, fin: b.finish, entry: c.prev.exit, exit: null };
  }

  // 2 · THE WAVE (R6, 14 → TOP 10): Die Murmeln fallen aus der Schleuse direkt auf den Wellenboden (17 Leisten zu 0,9 d
  // ab der linken Wand, 6° nach rechts, Hub 1 d, Welle 10 Leisten lang, period s), der sie nach rechts trägt. Am Ende
  // fallen sie von oben in die Schleuse darunter.
  // Abweichung nach den ersten Läufen (je 12): Mit 3° und 1,1 s lief die Welle schneller (460 E/s), als eine Murmel
  // anrollen kann; die Kämme liefen unter den Murmeln durch, sie kamen nur mit rund 100 E/s voran (Abschnitt 16 s). Mit
  // mehr Gefälle und langsamerer Welle liegen sie in den Tälern und fahren mit. Eine Fangbahn nach links vor der Welle
  // staute die 14 zu einer Schlange (12 s), eine Rampe zurück zur Schleuse kostete noch einmal gut 1 s.
  function trapWave(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k = tand(WAVE_S.slope), amp = 1.0 * d;
    // Oberkante der Leisten 260 E unter dem Becken darüber (die offenen Klappen hängen gut 110 E herunter)
    const n = 17, w = 0.9 * d, wx = 34, yW = y0 + 260, W = (x) => yW + (x - wx) * k, wxe = wx + n * w * cos(WAVE_S.slope * PI / 180);
    b.wave({ x0: wx, y0: yW, n, w, slope: WAVE_S.slope, amp, len: 10, period: WAVE_S.period, dir: 1 });
    // Schleuse unter dem Ende der Welle: Öffnung von der rechten Wand nach links, 2 d unter der Welle
    const ex = 1040, ey = W(wxe) + 2.2 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, W(x0) - amp - o], [wxe - 0.5 * d, W(wxe - 0.5 * d) - amp - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }
  const WAVE_S = { slope: 6, period: 1.4 };

  // 3 · FLIPPERS (R6, 10 → TOP 7): Raster aus Klappweichen über die ganze Breite (fünf Reihen, abwechselnd fünf und vier
  // Balken zu 1,8 d, ±40°, Umschlag alle 0,8 s als Welle über das Raster). An den Turmwänden neben den Reihen mit vier
  // Balken Abweiser, sonst fielen Murmeln an der Wand vorbei. Darunter ein Trichter (12°) mit Hals in der Mitte, der
  // direkt in die Schleuse fällt.
  function trapFlippers(b, c) {
    const d = c.d, cx = 540, [x0, y0] = c.prev.exit, dx = 3.2 * d, dy = 2.4 * d, rows = 5, gy = y0 + 230, k12 = tand(12);
    b.flippers({ x0: cx - 2 * dx, y0: gy, cols: 5, rows, dx, dy, len: 1.8 * d, ang: 0.7, period: 1.6 });
    for (let j = 1; j < rows; j += 2) { const y = gy + j * dy; b.wall([[20, y - 0.9 * d], [20 + 1.5 * d, y]]); b.wall([[1060, y - 0.9 * d], [1060 - 1.5 * d, y]]); }
    const Fy = gy + (rows - 1) * dy + 1.6 * d, hw = 1.1 * d + b.rad, ny = Fy + (cx - hw - 30) * k12;
    b.track([[30, Fy], [cx - hw, ny]]); b.track([[1050, Fy], [cx + hw, ny]]);
    // 3 d unter dem Hals: Die Rückwand der Schleuse fährt 2,4 d hoch und stand sonst im Trichter (Murmeln stauten davor)
    const ex = cx + 2.2 * d, ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, outLen: 1.4 * d, pitW: 2.4, sign: 'out' });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [cx, gy - d], [cx, Fy - d], [cx, ny], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY] };
  }

  // ======================================================================= THE AVALANCHE (Langvideo)
  // Turm-Prinzip quer: Die Welt ist so breit wie das Bild bei Zoom 0,85 (2256 E). Die Kamera steht waagerecht fest und
  // fährt nur senkrecht (spec.cam). Wände bei 120 und 2136 (innen 128 bis 2128), Mitte 1128; rechts neben der Wand
  // steht die Röhre OUT der Anzeige. r 24 (d 48), 28 Murmeln. Jeder Abschnitt ist etwa eine Bildhöhe (1270 E) hoch,
  // BIG DROP zwei.
  const AX = 1128, AL = 120, AR = 2136, IL = 128, IR = 2128;

  /** Gefängnis unter einem Falltür-Boden fl(x) von xa bis xb (wie in TRAP TOWER). low: Seite, an der die Murmeln den
   *  Boden verlassen ('left' oder 'right'); gy(x): Grund. Wände an der tiefen Seite unten für alle (Maske 5), sonst nur
   *  für Gefangene (Maske 4), damit die anderen über das Bodenende weiterrollen. */
  function jailUnder(b, c, { xa, xb, fl, low, gy }) {
    const d = c.d, xl = xa - 4, xr = xb + 4, xm = (xa + xb) / 2, lowX = low === 'right' ? xr : xl, highX = low === 'right' ? xl : xr;
    b.track([[xl, gy(xl)], [xr, gy(xr)]], { hidden: true, rest: 0.1, fric: 0.5, mask: 5 });
    b.track([[lowX, fl(lowX) + 8], [lowX, gy(lowX)]], { hidden: true, mask: 5 });
    b.track([[lowX, fl(lowX) - 80], [lowX, fl(lowX) + 8]], { hidden: true, mask: 4 });
    b.track([[highX, fl(highX) - 20], [highX, gy(highX)]], { hidden: true, mask: 4 });
    // Gruben in zwei überlappenden Stücken unter dem geneigten Boden; am tiefen Ende 0,3 d frei
    const a0 = low === 'left' ? xa + 0.3 * d : xa, b1 = low === 'right' ? xb - 0.3 * d : xb;
    for (const [p, q] of [[a0, xm + 40], [xm - 40, b1]]) {
      b.pit(p, q, Math.min(fl(p), fl(q)) + 14, Math.min(gy(p), gy(q)) - 4, { kill: true, depth: 1.0 * d, stripes: false, jail: true });
    }
    b.decor.push({ kind: 'jail', x0: xl, x1: xr, ya: fl(xl), yb: fl(xr), ja: gy(xl), jb: gy(xr) });
  }

  // 1 · THE AVALANCHE (28 → TOP 25): Käfig mit zwei Reihen zu je 14, Nagelwand mit 5 Reihen (72 × 54 wie in THE
  // GAUNTLET) und vier Bumpern, Abweiser an beiden Wänden. Drei Trichter (Hälse innen 2,6 d); die beiden äußeren
  // fallen auf eine Spur im V (9°) zur Mitte, der mittlere direkt in den Mischkasten (Stifte 2-1, Boden 18°). Rechts
  // unten aus dem Kasten (3,4 d offen), kurze Rampe nach rechts, Anschlag, Rampe zurück nach links in die Schleuse
  // (beide 11°).
  // Abweichung vom Plan nach Messung (je 4 bis 8 Läufe): Mit acht Reihen, Hälsen von 2,3 d und einer Spur nach rechts
  // über die ganze Breite dauerte der Abschnitt im Median 20,6 s; die Murmeln aus dem linken Trichter brauchten allein
  // 6,5 s über die Spur. Danach bremste der Kasten: alle 25 einzeln durch die Öffnung. Jetzt 13,6 bis 14,8 s.
  function avDrop(b, c) {
    const d = c.d;
    b.wall([[AL, 120], [AL, c.H]]); b.wall([[AR, 120], [AR, c.H]]);   // Wände über alle Abschnitte
    b.dropShelf({ x0: 528, x1: 1728, y: 220, n: c.n, flaps: 12, pad: 24, rows: 2 });
    const bumpers = [[528, 548], [928, 602], [1328, 548], [1728, 602]];
    b.pegField({ x0: 228, y0: 440, cols: 26, rows: 5, dx: 72, dy: 54, rad: d * 0.16,
      skip: (x, y) => bumpers.some(([bx, by]) => (x - bx) ** 2 + (y - by) ** 2 < 80 * 80) });
    for (const [x, y] of bumpers) b.bumper(x, y);
    wallNoses(b, c, AL, AR, [494, 602]);                                // alle versetzten Reihen
    // Drei Trichter mit Grat dazwischen; Hälse bei 600, 1128 und 1656
    const necks = [600, AX, 1656], hw = 1.3 * d + b.rad, top = 730, peak = 740, ny = 820;
    const pk = [(necks[0] + AX) / 2, (necks[2] + AX) / 2];
    b.track([[AL, top], [necks[0] - hw, ny]]);
    b.track([[necks[0] + hw, ny], [pk[0], peak], [necks[1] - hw, ny]]);
    b.track([[necks[1] + hw, ny], [pk[1], peak], [necks[2] - hw, ny]]);
    b.track([[necks[2] + hw, ny], [AR, top]]);
    // Spur im V unter den äußeren Hälsen (rund 2 d Luft), endet an den Wänden des Kastens
    const kV = tand(9), kl = 1000, kr = 1256, ly = ny + 110, lane = (x) => (x < AX ? ly + (x - necks[0]) * kV : ly + (necks[2] - x) * kV);
    b.track([[IL, lane(IL)], [kl, lane(kl)]]); b.track([[IR, lane(IR)], [kr, lane(kr)]]);
    // Mischkasten (innen 256 E, Stifte 2-1), Boden 18° nach rechts, rechts unten offen; dahinter die Rampe (11°)
    const kF = tand(11), kB = tand(18), yF = lane(kl) + 215, xt = 1440, xw = xt + 100;
    const F = (x) => (x < kr ? yF + (x - kl) * kB : yF + (kr - kl) * kB + (x - kr) * kF);
    b.wall([[kl, lane(kl)], [kl, F(kl)]]); b.wall([[kr, lane(kr)], [kr, F(kr) - 3.4 * d]]);
    for (const [x, y] of [[1064, yF - 140], [1192, yF - 140], [1128, yF - 80]]) b.peg(x, y, d * 0.16);
    b.track([[kl, F(kl)], [kr, F(kr)], [xt, F(xt)]]);
    // Anschlag und Rampe zurück nach links in die Schleuse; unter dem Ende der ersten Rampe 2,4 d Luft
    const yG = F(xt) - (xw - xt) * kF + 2.4 * d, G = (x) => yG + (xw - x) * kF, ex = 1100;
    b.wall([[xw, F(xt) - 2 * d], [xw, G(xw)]]);
    b.track([[xw, G(xw)], [ex, G(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: G(ex), dir: -1, slope: 8, keep: c.keep, perLayer: 10, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[AX, 200], [AX, ny], [AX, yF - 40], [kr + d, F(kr + d) - o], [xt, F(xt) - o], [xw - 0.8 * d, G(xw - 0.8 * d) - o],
      [ex + 0.5 * d, G(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: 0, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 2 · TRAPDOORS (25 → TOP 22, Sturz zählt): zwei Falltür-Böden im Zickzack, je mit Gefängnis darunter. Fangbahn unter
  // der Schleuse nach rechts auf Boden A (7° nach rechts), am Ende durch den Spalt an der Wand auf die Zufahrt zu
  // Boden B (7° nach links) unter dem Gefängnis von A, am Ende von B in die Schleuse. Nach drei Stürzen schließen alle
  // Falltüren (trapsAt). Abweichung vom Plan: Gefälle 7° statt 5°, Takt 0,8 s statt 0,6 s, je 8 Platten zu 2,4 d statt
  // 2,6 d (sonst bliebe an der Wand kein Spalt).
  function avTrapdoors(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k7 = tand(7), k6 = tand(6), kJ = tand(3), w = 2.4 * d, np = 8, L = np * w * cos(7 * PI / 180);
    // Fangbahn (6°) unter dem ganzen Becken der Schleuse darüber; 230 E tief, denn die offenen Klappen hängen gut 100 E
    // unter den Boden (mit 170 E hielten sie am linken Ende Murmeln fest)
    const xc = 520, C = (x) => y0 + 230 + (x - xc) * k6, xa = 1100;
    b.wall([[xc, C(xc) - 2 * d], [xc, C(xc)]]); b.track([[xc, C(xc)], [xa, C(xa)]]);
    // Boden A: Scharnier links, acht Platten nach rechts abwärts; danach der Spalt (2 d) an der Wand
    const yA = C(xa), A = (x) => yA + (x - xa) * k7, xae = xa + L;
    b.trapdoors({ x0: xa, y: yA, n: np, w, interval: 0.8, blink: 0.5, open: 0.6, start: 1.0, slope: 7 });
    const gA = (x) => A(xae) + 170 + (xae - x) * kJ;
    jailUnder(b, c, { xa, xb: xae, fl: A, low: 'right', gy: gA });
    // Zufahrt von der Wand nach links (7°) unter dem Gefängnis von A bis zum hohen Ende von B
    const xbh = 978 + L, yL = gA(xbh) + 2.2 * d, Z = (x) => yL - (x - xbh) * k7;
    b.track([[IR, Z(IR)], [xbh, Z(xbh)]]);
    // Boden B: Scharnier links, Platten steigen nach rechts (die Murmeln rollen nach links)
    const xb = 978, yB0 = Z(xbh) + L * k7, B = (x) => yB0 - (x - xb) * k7;
    b.trapdoors({ x0: xb, y: yB0, n: np, w, interval: 0.8, blink: 0.5, open: 0.6, start: 1.0, slope: -7 });
    const gB = (x) => yB0 + 170 + (x - xb) * kJ;
    jailUnder(b, c, { xa: xb, xb: xbh, fl: B, low: 'left', gy: gB });
    // Auslauf in die Schleuse
    const ex = 900, ey = yB0 + (xb - ex) * k7;
    b.track([[xb, yB0], [ex, ey]]);
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 7, keep: c.keep, perLayer: 9, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, C(x0) - o], [xa, yA - o], [xae, A(xae) - o], [2080, A(xae) + 40], [2080, Z(2080) - o],
      [xbh, Z(xbh) - o], [xb, yB0 - o], [ex + 0.5 * d, ey - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 3 · FLIPPERS (R6, 22 → TOP 20): Raster aus Klappweichen über die ganze Breite (sechs Reihen, abwechselnd 13 und 12
  // Balken zu 1,8 d, ±40°, Umschlag alle 0,8 s als Welle über das Raster), Abweiser an den Wänden neben den Reihen mit
  // zwölf Balken. Darunter ein Trichter (12°) von beiden Wänden zum Hals bei 760, der direkt in die Schleuse fällt; so
  // landen die Murmeln wie vorher links auf THE STAIRS. Spalten 3,1 d statt 3,2 d wie im Short: So bleiben zwischen
  // Balkenspitze und Wand 1,5 d (mit weniger klemmten in der Galerie Murmeln fest).
  // Nach den ersten Läufen (je 12, damals nach SHIFTING FLOORS mit dem Hals in der Mitte): Über den langen Trichter
  // kamen Murmeln so schnell an, dass sie quer durch den Hals unter der Gegenbahn hindurch oder über die Rückwand der
  // Schleuse flogen und bis in den übernächsten Abschnitt fielen. Seitdem schließen zwei Wände den Raum unter dem Hals:
  // rechts bis an die Bahn, links bis an die hochgefahrene Rückwand.
  function avFlippers(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, cols = 13, rows = 6, dx = 3.1 * d, dy = 2.4 * d, gy = y0 + 260, k12 = tand(12);
    b.flippers({ x0: AX - (cols - 1) / 2 * dx, y0: gy, cols, rows, dx, dy, len: 1.8 * d, ang: 0.7, period: 1.6 });
    for (let j = 1; j < rows; j += 2) { const y = gy + j * dy; b.wall([[IL, y - 0.9 * d], [IL + 1.5 * d, y]]); b.wall([[IR, y - 0.9 * d], [IR - 1.5 * d, y]]); }
    // Trichter: rechts lang, links kurz, beide 12°, Hals bei N (innen 2,2 d)
    const N = 760, hw = 1.1 * d + b.rad, Fy = gy + (rows - 1) * dy + 1.6 * d, ny = Fy + (IR - N - hw) * k12;
    const F = (x) => ny - Math.max(0, Math.abs(x - N) - hw) * k12;
    b.track([[IL, F(IL)], [N - hw, ny]]); b.track([[IR, Fy], [N + hw, ny]]);
    // 3 d unter dem Hals: Die Rückwand der Schleuse fährt 2,4 d hoch (wie im Short)
    const ex = N + 2.2 * d, ey = ny + 3.0 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, perLayer: 9, outLen: 1.4 * d, pitW: 2.0 });
    // Wände unter dem Hals; die linke endet an der Oberkante der hochgefahrenen Rückwand, damit nach dem Schließen alle
    // über den Deckel ins Aus rollen
    b.wall([[ex, F(ex)], [ex, ey]]);
    b.wall([[sch.fx, F(sch.fx)], [sch.fx, sch.fy - 2.4 * d]]);
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, F(x0) - o], [N, ny], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 4 · THE STAIRS (20 → TOP 18): fünf Treppen übereinander, jede steigt nach rechts ab (Stufe 3 d breit, 1 d tiefer als
  // die vorige, Lücke 1,4 d). Die Reihen sind um eine halbe Stufe versetzt: Wer durch eine Lücke fällt, landet auf der
  // Treppe darunter; viele springen gleichzeitig. Darunter eine Sammelbahn mit dem Gefälle der Treppen in die Schleuse.
  function avStairs(b, c) {
    // Oberste Reihe 200 E unter dem Becken darüber (Platz für die offenen Klappen)
    const d = c.d, [x0, y0] = c.prev.exit, P = 4.4 * d, H = 2.2 * d, kS = d / P, tilt = tand(3), Y0 = y0 + 200, X0 = 240;
    const rows = [[0, 6], [1, 5], [2, 6], [3, 5], [4, 6]];               // [Reihe, Stufen]
    const stepY = (j, k) => Y0 + j * H + k * d + (j % 2) * d / 2, stepX = (j, k) => X0 + k * P + (j % 2) * P / 2;
    for (const [j, n] of rows) for (let k = 0; k < n; k++) {
      const x = stepX(j, k), y = stepY(j, k);
      b.track([[x, y], [x + 3 * d, y + 3 * d * tilt]]);
    }
    // Sammelbahn unter der untersten Reihe, gleiches Gefälle, von der Wand bis in die Schleuse rechts
    const coll = (x) => stepY(4, 0) + H + d / 2 + (x - X0) * kS, ex = 1520;
    b.track([[IL, coll(IL)], [ex, coll(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: coll(ex), dir: 1, slope: 8, keep: c.keep, perLayer: 8, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d, mid = (x) => stepY(2, 0) + (x - X0) * kS - o;
    const path = [[x0, y0 + 10], [x0, mid(x0) - 2 * H], [1460, mid(1460)], [1490, coll(1490) - o], [ex - 0.5 * d, coll(ex - 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 5 · BIG DROP (18 → TOP 16): Fallschacht 14 d breit, rund zwei Bildhöhen tief, Stifte alle 3 d, sechs Bumper,
  // Abweiser an beiden Wänden. Boden 12° nach links in die Schleuse neben dem Schacht. Die Kamera fährt mit.
  function avBigDrop(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, xl = 1400, xr = 2072, xm = (xl + xr) / 2, top = y0 + 30;
    const k12 = tand(12), fyR = y0 + 2440, F = (x) => fyR + (xr - x) * k12, ex = xl, ey = F(ex);
    b.wall([[xr, top], [xr, fyR]]); b.wall([[xl, top], [xl, ey - 2.2 * d]]);
    b.track([[xr, fyR], [ex, ey]]);
    const y1 = y0 + 260, rowsN = 14, dy = 3 * d;
    const bumpers = [[1736, y1 + 3 * dy], [1592, y1 + 5 * dy], [1880, y1 + 7 * dy], [1736, y1 + 9 * dy], [1592, y1 + 11 * dy], [1880, y1 + 13 * dy]];
    b.pegField({ x0: xl + 120, y0: y1, cols: 4, rows: rowsN, dx: 3 * d, dy, rad: d * 0.16,
      skip: (x, y) => bumpers.some(([bx, by]) => (x - bx) ** 2 + (y - by) ** 2 < 40 * 40) });
    for (const [x, y] of bumpers) b.bumper(x, y);
    const noses = []; for (let j = 1; j < rowsN; j += 2) noses.push(y1 + j * dy);
    wallNoses(b, c, xl, xr, noses);
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 8, keep: c.keep, perLayer: 7, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [xm, y1 - d], [xm, F(xm) - 2 * d], [xl + d, F(xl + d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], ride: true, frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  /** Sims at(x) von xa nach xb mit Löchern (Mitten holes, Breite hw) über einem Schacht; vor jedem Loch eine flache
   *  Kante wie in der Hammergasse. Unter jedem Loch ein Deckel, der beim Schließen der Fallen hochfährt. */
  function holeLedge(b, c, at, xa, xb, holes, hw) {
    const d = c.d, dir = xb > xa ? 1 : -1;
    let xs = xa;
    for (const h of holes.slice().sort((p, q) => dir * (p - q))) {
      const xe = h - dir * hw / 2;                                     // Kante vor dem Loch
      b.track([[xs, at(xs)], [xe - dir * 0.6 * d, at(xe - dir * 0.6 * d)], [xe, at(xe) - 0.12 * d]]);
      xs = h + dir * hw / 2;
      const ha = h - hw / 2, hb = h + hw / 2;
      b.pit(h - 2.2 * d, h + 2.2 * d, at(h) + 6, at(h) + 2.4 * d, { kill: true, depth: 1.1 * d, mouth: { xa: ha, ya: at(ha), xb: hb, yb: at(hb) } });
      b.lid({ x0: ha + b.rad, y0: at(ha), x1: hb - b.rad, y1: at(hb) });
    }
    b.track([[xs, at(xs)], [xb, at(xb)]]);
  }

  // 6 · SWEEPERS (16 → TOP 14, Sturz zählt): zwei Simse übereinander (7°, gegenläufig), drei Löcher mit Deckel über
  // einem Schacht, drei Kehrarme (Arme 3,6 d, 0,25 U/s). Oben nach rechts: ein Kehrarm mit dem Strom, ein Loch, ein
  // Kehrarm dagegen kurz vor dem Ende (wirft zurück ins Loch); durch den Spalt an der Wand auf den unteren Sims nach
  // links: zwei Löcher, ein Kehrarm mit dem Strom dazwischen. Nach zwei Stürzen schließen die Deckel (trapsAt), und der
  // Kehrarm gegen den Strom parkt schräg.
  // Abweichung vom Plan nach Messung (je 8 bis 16 Läufe): Kehrarme gegen den Strom ließen 16 Murmeln kaum durch; vor
  // dem unteren stand eine Schlange aus acht, und eine einzelne Murmel wurde im Takt des Arms immer wieder
  // zurückgeworfen (Zeitlimit in fast jedem Lauf). Jetzt nur noch einer dagegen, und der parkt. Die Simse liegen 230 E
  // unter dem Becken darüber (Klappen). Der Abschnitt bleibt mit rund 17 s im Median über dem Ziel von 15 s.
  function avSweepers(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k7 = tand(7), arm = 3.6 * d, hw = 1.6 * d;
    const xa = 900, xae = 2030, A = (x) => y0 + 230 + (x - xa) * k7;
    b.wall([[xa, A(xa) - 2 * d], [xa, A(xa)]]);
    holeLedge(b, c, A, xa, xae, [1775], hw);
    const yB = y0 + 577, B = (x) => yB + (IR - x) * k7, ex = 700;
    holeLedge(b, c, B, IR, ex, [1650, 1000], hw);
    // Kehrarme: Spitze knapp über dem Sims (wie in TRAP TOWER); rps < 0 kehrt unten nach rechts; park beim Arm dagegen
    const sweep = (at, x, rps, park) => b.turnstile({ x, y: at(x) - b.rad - 0.15 * d - arm, arm, arms: 2, rps, park });
    sweep(A, 1600, -0.25); sweep(A, 1950, 0.25, true); sweep(B, 1300, 0.25);
    const sch = LV.schleuse(b, c, { ex, ey: B(ex), dir: -1, slope: 7, keep: c.keep, perLayer: 6, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, A(x0) - o], [xae, A(xae) - o], [2080, A(xae) + 40], [2080, B(2080) - o], [ex + 0.5 * d, B(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 7 · PINBALL (14 → TOP 12): Fangbahn unter der Schleuse nach rechts (10°) auf ein Dach, das den Strom nach links und
  // rechts teilt. Darunter das Bumperfeld zwischen zwei schrägen Wänden: 12 Bumper in drei versetzten Reihen (5, 4, 3),
  // dazwischen lockere Stifte. Unten ein Trichter mit zwei Hälsen auf die Rampe (9°) nach rechts in die Schleuse.
  function avPinball(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k10 = tand(10), k14 = tand(14), k9 = tand(9);
    // Fangbahn 230 E unter dem Becken darüber (Klappen), endet links vom Dach
    const xs = 200, xe = 900, C = (x) => y0 + 230 + (x - xs) * k10;
    b.wall([[xs, C(xs) - 2 * d], [xs, C(xs)]]); b.track([[xs, C(xs)], [xe, C(xe)]]);
    // Dach (14°): Enden knapp neben den Bumpern der ersten Reihe, damit die Murmeln schräg aufschlagen
    const ax = AX, ay = y0 + 470, tl = 690, tr = 1566, roof = (x) => ay + Math.abs(x - ax) * k14;
    b.track([[tl, roof(tl)], [ax, ay], [tr, roof(tr)]]);
    // Schräge Wände und Bumper
    const wy0 = y0 + 620, wy1 = y0 + 1120, wl1 = 560, wr1 = 2256 - 560;
    b.wall([[IL, wy0 - 3 * d], [IL, wy0], [wl1, wy1]]); b.wall([[IR, wy0 - 3 * d], [IR, wy0], [wr1, wy1]]);
    const yb = [y0 + 720, y0 + 850, y0 + 980], bumpers = [];
    for (const x of [360, 728, AX, 1528, 1896]) bumpers.push([x, yb[0]]);
    for (const x of [528, 928, 1328, 1728]) bumpers.push([x, yb[1]]);
    for (const x of [728, AX, 1528]) bumpers.push([x, yb[2]]);
    const wallX = (y, side) => (side < 0 ? IL + (y - wy0) * (wl1 - IL) / (wy1 - wy0) : IR - (y - wy0) * (IR - wr1) / (wy1 - wy0));
    b.pegField({ x0: 200, y0: y0 + 690, cols: 20, rows: 6, dx: 96, dy: 64, rad: d * 0.16,
      skip: (x, y) => bumpers.some(([bx, by]) => (x - bx) ** 2 + (y - by) ** 2 < 80 * 80) || x < wallX(y, -1) + 95 || x > wallX(y, 1) - 95 });
    for (const [x, y] of bumpers) b.bumper(x, y);
    // Trichter mit zwei Hälsen (innen 2,6 d) bei 900 und 1356, Grat dazwischen
    const necks = [900, 1356], hw = 1.3 * d + b.rad, ny = y0 + 1190;
    b.track([[wl1, wy1], [necks[0] - hw, ny]]);
    b.track([[necks[0] + hw, ny], [AX, y0 + 1125], [necks[1] - hw, ny]]);
    b.track([[necks[1] + hw, ny], [wr1, wy1]]);
    // Rampe unter beiden Hälsen nach rechts in die Schleuse; unter dem linken Hals 2,4 d Luft
    const xr0 = 760, yR = ny + 2.4 * d - (necks[0] - xr0) * k9, R = (x) => yR + (x - xr0) * k9, ex = 1500;
    b.wall([[xr0, R(xr0) - 2 * d], [xr0, R(xr0)]]); b.track([[xr0, R(xr0)], [ex, R(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: R(ex), dir: 1, slope: 9, keep: c.keep, perLayer: 6, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, C(x0) - o], [xe, C(xe) - o], [ax, ay - o], [AX, y0 + 900], [AX, y0 + 1080], [necks[0], ny],
      [necks[0], R(necks[0]) - o], [ex - 0.5 * d, R(ex - 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 8 · SHIFTING FLOORS (12 → TOP 10, Sturz zählt): vier wandernde Böden zwischen zwei Wänden (640 E breit, 12°,
  // travel 3 d, Perioden 1,8 bis 2,8 s) unter der Schleuse rechts; der oberste wirft gleich rechts ab, der zweite und
  // dritte haben ein Loch als Abkürzung, der unterste wirft links ab. Darunter ein Sims nach links (12°) mit Loch und
  // flacher Kante wie im Turm (Sturz = raus, Deckel schließt), dann die Schleuse.
  // Abweichung vom Plan nach Messung (je 4 bis 6 Läufe): Böden über 1000 E mit 10° brauchten je rund 3 s, der Abschnitt
  // 20 bis 23 s. Warf der unterste Boden nach rechts ab, rollten die Murmeln erst an die Wand und dann zurück.
  function avFloors(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, kF = tand(12);
    const xl = 1240, xr = 1880, cx = (xl + xr) / 2, ys = [y0 + 300, y0 + 540, y0 + 780, y0 + 1020], dirs = [1, -1, 1, -1];
    b.wall([[xl, y0 + 120], [xl, ys[3] - 40]]); b.wall([[xr, y0 + 120], [xr, ys[3] + 120]]);
    b.floors({ xl, xr, travel: 3 * d, periods: [1.8, 2.2, 2.6, 2.8],
      levels: ys.map((y, i) => ({ y, dir: dirs[i], slope: 12, hole: [undefined, 2 * d, -2 * d, undefined][i] })) });
    const fl = (i, x) => ys[i] + dirs[i] * (x - cx) * kF;
    // Sims rechts unter dem untersten Boden nach links (12°), Loch bei h mit flacher Kante, Deckel; Schleuse links
    const xw = 1450, Ly = y0 + 1210, at = (x) => Ly + (xw - x) * kF, h = 1000, hw = 1.45 * d, ex = 640;
    b.wall([[xw, Ly - 3 * d], [xw, Ly]]);
    b.track([[xw, at(xw)], [h + hw / 2 + 0.6 * d, at(h + hw / 2 + 0.6 * d)], [h + hw / 2, at(h + hw / 2) - 0.05 * d]]);
    b.track([[h - hw / 2, at(h - hw / 2)], [ex, at(ex)]]);
    b.pit(h - 2.2 * d, h + 2.2 * d, at(h) + 6, at(h) + 2.4 * d, { kill: true, depth: 1.1 * d, mouth: { xa: h - hw / 2, ya: at(h - hw / 2), xb: h + hw / 2, yb: at(h + hw / 2) } });
    b.lid({ x0: h - hw / 2 + b.rad, y0: at(h - hw / 2), x1: h + hw / 2 - b.rad, y1: at(h + hw / 2) });
    const sch = LV.schleuse(b, c, { ex, ey: at(ex), dir: -1, slope: 12, keep: c.keep, perLayer: 5, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.8 * d, pl = xl + 60, pr = xr - 60;
    const path = [[x0, y0 + 10], [x0, fl(0, x0) - o], [pr, fl(0, pr) - o], [pr, fl(1, pr) - o], [pl, fl(1, pl) - o],
      [pl, fl(2, pl) - o], [pr, fl(2, pr) - o], [pr, fl(3, pr) - o], [pl, fl(3, pl) - o], [pl - 20, at(pl - 20) - 0.7 * d],
      [ex + 0.5 * d, at(ex + 0.5 * d) - 0.7 * d], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 9 · THE WAVE (R6, 10 → TOP 9): wie im Short. Die Murmeln fallen aus der Schleuse direkt auf den Wellenboden (41
  // Leisten zu 0,9 d ab der linken Wand, 6° nach rechts, Hub 1 d, Welle 10 Leisten lang, 1,4 s), der sie über die ganze
  // Breite nach rechts trägt; am Ende fallen sie in die Schleuse an der rechten Wand und von dort auf die rechte Bahn
  // des Trichters über der Drehbühne. (Direkt nach TRAPDOORS landeten sie so rechts auf THE STAIRS und ließen fast alle
  // Stufen aus; eine klemmte zwischen Grube und Wand.)
  function avWave(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, sl = 6, k = tand(sl), amp = 1.0 * d;
    // Oberkante der Leisten 280 E unter dem Becken darüber (die offenen Klappen hängen gut 110 E herunter)
    const n = 41, w = 0.9 * d, wx = IL + 6, yW = y0 + 280, W = (x) => yW + (x - wx) * k, wxe = wx + n * w * cos(sl * PI / 180);
    b.wave({ x0: wx, y0: yW, n, w, slope: sl, amp, len: 10, period: 1.4, dir: 1 });
    const ex = IR - 20, ey = W(wxe) + 2.2 * d;
    const sch = LV.schleuse(b, c, { ex, ey, dir: -1, slope: 6, keep: c.keep, perLayer: 5, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, W(x0) - amp - o], [wxe - 0.5 * d, W(wxe - 0.5 * d) - amp - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 10 · ROTATING MAZE (9 → TOP 8): Trichter über die ganze Breite (20°), dessen Bahnen links und rechts auf dem Ring
  // der Drehbühne enden (45° vom Scheitel). Die Murmeln warten in den zwei Mulden auf dem drehenden Ring und kommen nur
  // durch eine Lücke hinein, drinnen um den inneren Ring herum und unten wieder durch eine Lücke hinaus (R 8 d, vier
  // Lücken 2,2 Murmeln breit, ein Ring, drei Speichen, 0,12 U/s). Seitenwände links und rechts der Bühne, darunter eine
  // Fangbahn nach links in die Schleuse.
  // Nach der Rückmeldung des Nutzers (R4): vorher fielen die Murmeln durch einen Kanal von vorn in die Mitte (drei
  // Lücken, 0,2 U/s). Messung je 24 Läufe aus demselben Zustand: vorher 10,9 s (längstens 20,3 s), jetzt 10,0 s
  // (längstens 14,1 s), kein Anstoß. Ein Hals über dem Scheitel (wie ein Spender) ging auch (10,6 s), zeigt aber
  // weniger: Dort wartet nur eine Murmel auf dem Ring.
  // Die Seitenwände kamen nach den ersten Läufen dazu: Die Bühne warf Murmeln über die Fangbahn hinaus in die Grube OUT
  // oder bis in den nächsten Abschnitt.
  // Seit R6 kommen die Murmeln von rechts (nach THE WAVE). Der Trichter beginnt deshalb 230 statt 120 E unter dem Becken
  // darüber: An der Wand hingen die offenen Klappen der Schleuse in die Bahn und hielten die Murmeln fest.
  function avMaze(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k20 = tand(20), k10 = tand(10);
    const Fy = y0 + 230, R = 8 * d, th = Math.PI / 4;
    // Ende der Trichterbahnen: eine Viertel-Murmel Luft zum Ring (Ringstärke 0,75 · Bahnradius), Mitte der Bühne darunter
    const Rc = R + 0.75 * b.rad + b.rad + 0.25 * d, xe = AX - Rc * Math.sin(th), yE = Fy + (xe - IL) * k20, cy = yE + Rc * Math.cos(th);
    b.track([[IL, Fy], [xe, yE]]); b.track([[IR, Fy], [2 * AX - xe, yE]]);
    b.maze({ x: AX, y: cy, R, rps: 0.12, rings: [0.5], spokes: 3, exits: 4, gapW: 2.2 * d, gapEntry: true });
    // Fangbahn unter der Bühne (10°) nach links bis unter der linken Seitenwand hindurch; die rechte ist der Anschlag
    const sx = R + 2.5 * d, xw = AX + sx, yA = cy + R + 150, A = (x) => yA + (xw - x) * k10, ex = 560, fun = (x) => Fy + Math.abs(x - AX < 0 ? x - IL : IR - x) * k20;
    b.wall([[AX - sx, fun(AX - sx) + 40], [AX - sx, A(AX - sx) - 2.6 * d]]); b.wall([[xw, fun(xw) + 40], [xw, yA]]);
    b.track([[xw, yA], [ex, A(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: A(ex), dir: -1, slope: 10, keep: c.keep, perLayer: 4, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, fun(x0) - o], [AX, cy - R - d], [AX, cy], [AX, cy + R + 0.5 * d], [AX, A(AX) - o],
      [ex + 0.5 * d, A(ex + 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 11 · SPLIT (8 → TOP 6): Trichter unter der Schleuse zur Mitte, die Weiche schickt abwechselnd nach links und rechts
  // auf zwei gleich lange Spiegelwege (6°) mit je einem Ampeltor, Takt gegenläufig. Am Ende fallen beide auf eine Bahn
  // zurück zur Mitte (8°); dort treffen sich die Ströme an einem Hals und fallen auf die Rampe nach rechts in die Schleuse.
  // Die Ideallinie läuft senkrecht durch die Mitte: Gezählt wird, wie tief eine Murmel schon ist, auf beiden Wegen gleich.
  // Nach den ersten Läufen kürzer und steiler (Wege 900 statt 650 E mit 5°, zurück mit 4°: 15 bis 20 s).
  function avSplit(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k8 = tand(8), k5 = tand(6), k4 = tand(8);
    // Trichter: links lang (unter der Schleuse), rechts kurz; Hals innen 1,7 d (eine nach der anderen auf die Weiche)
    const xs = x0 - 360, Ty = y0 + 220, hw = 1.0 * d, ny = Ty + (AX - hw - xs) * k8, xt = 2 * AX - xs;
    b.wall([[xs, Ty - 2 * d], [xs, Ty]]); b.track([[xs, Ty], [AX - hw, ny]]);
    b.wall([[xt, Ty - 2 * d], [xt, Ty]]); b.track([[xt, Ty], [AX + hw, ny]]);
    const fy = ny + 1.6 * d;
    b.flipflop({ x: AX, y: fy, len: 3.2 * d, ang: 0.45 });
    // Spiegelwege: nach außen (6°) mit Ampeltor, Ende 100 vor der Wand, dann eine Etage tiefer zurück zur Mitte (8°)
    const ay = fy + 1.6 * d, lane = (x) => ay + (Math.abs(x - AX) - 2.4 * d) * k5, xo = 650, xw = 750;
    const ry = lane(AX + xo) + 200, back = (x) => ry + (AX + xw - Math.abs(x - AX)) * k4, hw2 = 1.3 * d + b.rad;
    for (const s of [-1, 1]) {
      const xa = AX + s * 2.4 * d, xb = AX + s * xo, wx = AX + s * xw;
      b.track([[xa, lane(xa)], [xb, lane(xb)]]);
      b.gate({ x: AX + s * 360, y: lane(AX + s * 360), h: 0.84 * d, open: 1.6, period: 2.8, phase: s > 0 ? 0 : 1.4 });
      b.wall([[wx, lane(xb) - 3 * d], [wx, ry]]);
      b.track([[wx, ry], [AX + s * hw2, back(AX + s * hw2)]]);
    }
    // Rampe unter dem Hals (8°) nach rechts in die Schleuse
    const xr0 = AX - 200, yR = back(AX) + 2.4 * d, Rp = (x) => yR + (x - xr0) * k8, ex = 1400;
    b.wall([[xr0, yR - 2 * d], [xr0, yR]]); b.track([[xr0, yR], [ex, Rp(ex)]]);
    const sch = LV.schleuse(b, c, { ex, ey: Rp(ex), dir: 1, slope: 8, keep: c.keep, perLayer: 3, outLen: 1.4 * d, pitW: 2.0 });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, Ty + (x0 - xs) * k8 - o], [AX, ny - o], [AX, back(AX + xw)], [AX, back(AX)], [AX, Rp(AX) - o],
      [ex - 0.5 * d, Rp(ex - 0.5 * d) - o], ...sch.path];
    return { path, sch, entry: c.prev.exit, exit: [sch.cx, sch.floorY], frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: sch.floorY + 150 } };
  }

  // 12 · GRAND FINAL (6 → Platz 1 bis 3): Fangbahn unter der Schleuse nach rechts mit einem Kehrarm (mit dem Strom), an
  // der Wand hinab auf die Bahn nach links mit dem Starttor (FINAL SPRINT: öffnet 0,6 s, nachdem alle warten, spätestens
  // 4 s nach der Ersten). Dahinter ein Nagelfeld mit fünf Reihen über einem Trichter (Hals innen 2,2 Murmeln breit),
  // dann die offene Zielgerade (5°) nach links und die Schiene bis an die Wand.
  function avFinal(b, c) {
    const d = c.d, [x0, y0] = c.prev.exit, k7 = tand(7), k4 = tand(4), k5 = tand(5), arm = 3.6 * d;
    const polyY = (P) => (x) => { for (let i = 1; i < P.length; i++) if ((x - P[i - 1][0]) * (x - P[i][0]) <= 0) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
    // Fangbahn nach rechts (7°), Ende 128 vor der Wand; Kehrarm mit dem Strom (rps < 0 kehrt unten nach rechts)
    const xs = 1250, xk = 2000, K = (x) => y0 + 230 + (x - xs) * k7;
    b.wall([[xs, K(xs) - 2 * d], [xs, K(xs)]]); b.track([[xs, K(xs)], [xk, K(xk)]]);
    b.turnstile({ x: 1900, y: K(1900) - b.rad - 0.15 * d - arm, arm, arms: 2, rps: -0.25 });
    // Bahn mit dem Starttor nach links (4°), dann 5° bis zur Kante über dem Nagelfeld
    const yG = K(xk) + 220, xg = 1700, xk2 = 1350, G = [[IR, yG]];
    G.push([xg, yG + (IR - xg) * k4], [xk2, yG + (IR - xg) * k4 + (xg - xk2) * k5]);
    b.track(G);
    const Gy = polyY(G);
    const gate = b.gate({ x: xg, y: Gy(xg), h: 0.84 * d, mode: 'manual', open0: 0, kind: 'sprint' });
    // Nagelfeld links unter der Kante (Stifte 2,4 d), Wände, Trichter (25°, Hals 2,54 d)
    const dx = 2.4 * d, dy = 1.5 * d, rows = 5, cols = 5, px1 = xk2 - 60, px0 = px1 - (cols - 1) * dx, py0 = Gy(xk2) + 80;
    b.pegField({ x0: px0, y0: py0, cols, rows, dx, dy, rad: 0.16 * d });
    const xR = xk2 + 20, xL = px0 - 80, xn = (xL + xR) / 2, hwn = 1.27 * d, k25 = tand(25);
    const fy = py0 + (rows - 1) * dy + 90, ny = fy + (xR - xn - hwn) * k25;
    b.wall([[xR, Gy(xk2) + 2 * b.rad], [xR, fy]]); b.wall([[xL, Gy(xk2) - 3 * d], [xL, fy]]);
    b.track([[xL, fy], [xn - hwn, ny]]); b.track([[xR, fy], [xn + hwn, ny]]);
    // Zielgerade nach links (5°), rechts ein Anschlag; dahinter die Schiene (3°) bis an die Wand, lang genug für alle
    // sechs (mit 220 E und 1,5° blieben die letzten vor der Ziellinie liegen und wurden angestoßen)
    const zx = xn + 2 * d, zy = ny + 2.2 * d, xf = 540, xe = 150, Z = [[zx, zy]];
    Z.push([xf, zy + (zx - xf) * k5]); Z.push([xe, Z[1][1] + (xf - xe) * tand(3)]);
    b.track(Z);
    const Zy = polyY(Z);
    b.wall([[zx, zy - 2 * d], [zx, zy]]); b.wall([[xe, Zy(xe)], [xe, Zy(xe) - 1.4 * d]]);
    const lo = Zy(xf) - b.rad, hi = lo - 3 * d;
    b.finishLine({ ax: xf, ay: hi, bx: xf, by: lo });
    const o = 0.7 * d;
    const path = [[x0, y0 + 10], [x0, K(x0) - o], [xk, K(xk) - o], [2060, Gy(2060) - o], [xg, Gy(xg) - o], [xk2, Gy(xk2) - o],
      [xn, py0], [xn, fy - d], [xn, ny], [xn, Zy(xn) - o], [xf, Zy(xf) - o]];
    // Wartebereich vor dem Tor bis an die Wand (Murmelmitten, Schlange nach rechts); spätestens 4 s nach der Ersten öffnet es
    const hold = { gate, x0: xg - 10, x1: IR, y0: Gy(xg) - 3 * d, y1: Gy(xg) + d, wait: 4, settle: 0.6 };
    return { path, fin: b.finish, hold, entry: c.prev.exit, exit: null, frame: { x0: 0, y0: y0 - 100, x1: 2256, y1: Zy(xe) + 300 } };
  }

  LEVELS.avalanche = {
    id: 'avalanche', title: 'THE AVALANCHE', format: 'long',
    r: 24, T: 16, field: FIELD28, quota: [25, 22, 20, 18, 16, 14, 12, 10, 9, 8, 6, 1], stages: 12,
    // intro: Einstiegsflug 4 s, beide Karten im Flug (titleInIntro), Start 1,5 s danach; quietStart: keine Einblendung
    // in den ersten 2,3 s des Rennens (28 Murmeln in der Nagelwand springen zufällig um viele Plätze); Podest wie in
    // THE GAUNTLET
    // slowFinal, slowCut: keine Zeitlupe, weder im Finale noch an den Schleusen (Wunsch des Nutzers nach R4); der Sieg
    // bekommt Konfetti (fx)
    rules: { ready: 1.5, release: 0.6, look: 0.25, endHold: 2.6, lateMax: 4, lateAny: true, quietStart: 3.8, intro: 4, titleInIntro: true, podium: 8, podiumDelay: 1.5, slowFinal: false, slowCut: false },
    // Feste Breite, waagerecht steht die Kamera. Zoom 0,85 zeigte genau die Welt (1920 / 0,85 = 2259 E); auf Wunsch des
    // Nutzers etwas weiter heraus (0,78: 2462 E, links und rechts je rund 100 E Wand neben der Bahn, 9 % mehr Höhe)
    cam: { zmin: 0.78, zmax: 0.78, lockX: true },
    // fx (R44, Wunsch des Nutzers): Krone mit Schein, Konfetti beim Sieg und kleine Effekte aus den Ereignissen
    // (Bumper, Stöße, Schleusen, Aus); nur Darstellung
    fx: true,
    // Eigene Optik (R4, Wahl des Nutzers aus drei Vorschlägen): Kaminzimmer mit Holzvertäfelung, Wandlampen und Messing
    look: 'kamin',
    // Mit THE WAVE und FLIPPERS (R6) liegt das Ziel 2559 E tiefer; unter dem Ziel bleiben wie vorher 817 E frei. Die
    // Außenwände reichen bis zum Rand, eine andere Länge ändert in der Physik die letzten Stellen und damit jedes
    // gecastete Rennen (seit R6 ohnehin alle neu gecastet).
    bounds: { x0: 0, y0: 0, x1: 2256, y1: 19359 },
    gold: [540, 18542, 1100],                                            // goldener Schimmer ums Ziel
    // story: Gefahren-Abschnitte, in denen beim Drehbuch-Casting ein früher Spitzenreiter stürzt
    story: { fall: ['sweepers', 'floors'] },
    sections: [
      { id: 'avalanche', title: 'THE AVALANCHE', world: 'night', build: avDrop },
      { id: 'trapdoors', title: 'TRAPDOORS', world: 'petrol', hazard: true, trapsAt: 3, build: avTrapdoors },
      { id: 'flippers', title: 'FLIPPERS', world: 'dusk', build: avFlippers },
      { id: 'stairs', title: 'THE STAIRS', world: 'sand', build: avStairs },
      { id: 'bigdrop', title: 'BIG DROP', world: 'forest', build: avBigDrop },
      { id: 'sweepers', title: 'SWEEPERS', world: 'slate', hazard: true, trapsAt: 2, build: avSweepers },
      { id: 'pinball', title: 'PINBALL', world: 'dusk', build: avPinball },
      { id: 'floors', title: 'SHIFTING FLOORS', world: 'ice', hazard: true, build: avFloors },
      { id: 'wave', title: 'THE WAVE', world: 'ice', build: avWave },
      { id: 'maze', title: 'ROTATING MAZE', world: 'violet', build: avMaze },
      { id: 'split', title: 'SPLIT', world: 'plum', build: avSplit },
      { id: 'final', title: 'GRAND FINAL', world: 'gold', build: avFinal },
    ],
  };

  LEVELS.trap = {
    id: 'trap', title: 'TRAP TOWER', hook: 'PICK YOUR COLOR!', format: 'short',
    r: 28, T: 20, field: FIELD24, quota: [14, 7, 1],
    // quietStart: keine Einblendung, solange der Spruch zum Start steht (bis 3,2 s). Seit R5 wie THE AVALANCHE ohne
    // Zeitlupe (slowFinal, slowCut) und mit Schein, Konfetti und Effekten (fx), Wunsch des Nutzers
    // lateAny (R5 Teil 2, nach der Rückmeldung des Nutzers): Nachzügler verschwinden 4 s nach ihrem Aus durch eine
    // Klappe, auch wenn der Abschnitt schon vorbei ist. Ohne die Regel rollten Nachzügler, die nicht in die Grube OUT
    // fielen, als Ausgeschiedene durch das ganze Level; in 15 von 200 Seeds kam eine vor der Siegerin über die
    // Ziellinie (auch in der Vorlage, Seed 83) und sah im Video aus wie die Siegerin.
    rules: { ready: 0.4, release: 0.5, look: 0.22, endHold: 2.6, lateMax: 4, lateAny: true, quietStart: 3.2, slowFinal: false, slowCut: false },
    fx: true,
    // Unter dem Ziel rund 500 frei wie im Turm (das Ziel steht am Ende bei drei Vierteln der Bildhöhe)
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 6140 },
    gold: [540, 5550, 1100],                                             // goldener Schimmer ums Ziel
    sections: [
      { id: 'trapdoors', title: 'TRAPDOORS', world: 'petrol', hazard: true, trapsAt: 5, build: trapDoors },
      { id: 'sweepers', title: 'SWEEPERS', world: 'plum', build: trapSweepers },
      { id: 'final', title: 'FINAL', world: 'gold', build: trapFinal },
    ],
  };

  // TRAP TOWER neu (R5 Teil 2, Wunsch des Nutzers): das Short wie das Langvideo umgebaut, als eigene Wahl (Schalter
  // params.level = 'kamin'); TRAP TOWER bleibt daneben unverändert. Gleich: Regeln, Feld und TRAPDOORS. Neu: Stil
  // Kaminzimmer (hochkant mit den Wandlampen im Bild), im FINAL die Drehbühne mit Einstieg durch die Lücken und seit R6
  // statt SWEEPERS die Abschnitte THE WAVE und FLIPPERS.
  LEVELS.trapkamin = {
    ...LEVELS.trap, id: 'trapkamin', rules: { ...LEVELS.trap.rules },
    look: 'kaminHoch',
    // Unter dem Ziel bleiben rund 500 frei wie im Turm (seit R6 mit vier Abschnitten)
    bounds: { x0: 0, y0: 0, x1: 1080, y1: 6318 },
    gold: [540, 5727, 1100],
    // R6 (Wunsch des Nutzers: zwei neue Elemente): statt SWEEPERS die Abschnitte THE WAVE und FLIPPERS
    quota: [14, 10, 7, 1],
    sections: [
      { id: 'trapdoors', title: 'TRAPDOORS', world: 'petrol', hazard: true, trapsAt: 5, build: trapDoors },
      { id: 'wave', title: 'THE WAVE', world: 'ice', build: trapWave },
      { id: 'flippers', title: 'FLIPPERS', world: 'dusk', build: trapFlippers },
      { id: 'final', title: 'FINAL', world: 'gold', build: trapFinalGap },
    ],
  };

  Object.assign(EBS.KnockoutLevels, { FIELD24, FIELD28 });
})(typeof window !== 'undefined' ? window : globalThis);
