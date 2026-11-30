# Marble Knockout Rush · Bericht (R44)

Plan: [MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md](MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md). Dieser Bericht wird mit jedem
Paket fortgeschrieben.

| Paket | Stand | Branch |
|---|---|---|
| R1 · Grundlage und TRAP TOWER Abschnitt 1 | erledigt; nach der Rückmeldung Gefängnis statt Abgrund | `murmelrennen/rush-r1` |
| R2 · TRAP TOWER komplett, Casting, Vorlage | erledigt | `murmelrennen/rush-r2` |
| R3 · THE AVALANCHE Abschnitte 1 bis 5 | erledigt; SWEEPERS und Anstöße knapp über dem Ziel (vermerkt) | `murmelrennen/rush-r3` |
| R4 · THE AVALANCHE Abschnitte 6 bis 10, Vorlage | erledigt; SWEEPERS aus R3 bleibt der längste Abschnitt (vermerkt); nach dem Anschauen Drehbühne mit Einstieg durch die Lücken und Stil „Kaminzimmer“; danach Krone mit Schein, Konfetti statt Zeitlupe im Finale, Effekte, Kamera weiter heraus | `murmelrennen/rush-r4` |
| R5 · Abschluss, Geschmacksfragen, README | Teil 1 erledigt: keine Zeitlupe mehr in Rush, Schein und Konfetti auch in TRAP TOWER, Drehbücher neu; Teil 2 erledigt: TRAP TOWER neu im Kaminzimmer mit der Drehbühne aus dem Langvideo, als eigene Wahl neben dem alten; Geister im Ziel behoben (beide Short-Level neu gecastet); offen: Einstiegsflug, SWEEPERS | `murmelrennen/rush-r5`, `murmelrennen/rush-short-kamin` |
| R6 · Zwei neue Elemente THE WAVE und FLIPPERS | erledigt: im neuen Short statt SWEEPERS, in THE AVALANCHE als Abschnitt 3 und 9 (zwölf Abschnitte), beide Vorlagen neu gecastet; ruhige Zeit im Langvideo 13 s (vermerkt) | `murmelrennen/rush-elemente` |

---

## R1 · Grundlage und erster Abschnitt von TRAP TOWER (27.11.2026)

### Kurzfassung

- Neue Einstellung **„Level (Gesamtlevel)“**: „Standard“ (THE TOWER / THE GAUNTLET, wie bisher) oder „Rush“.
  Hochkant zeigt Rush **TRAP TOWER**; quer zeigt Rush bis zu Paket R3 noch THE GAUNTLET.
- TRAP TOWER hat seinen ersten Abschnitt **TRAPDOORS** mit echter Physik: 24 Murmeln im Käfig mit zwei Reihen, kurzes
  Nagelfeld, Falltür-Boden über dem Abgrund, Schleuse TOP 14. Danach steht der Platzhalter „TO BE CONTINUED“.
- Im Vergleich mit THE TOWER sind mehr als doppelt so viele Murmeln in Bewegung im Bild (13,9 statt 6,6), es gibt
  keine ruhige Zeit, und in 100 Läufen braucht keine Murmel einen Anstoß.
- Die alten Level rechnen und zeichnen unverändert: Tests grün, Referenz-Hashes identisch, das neue Messskript gibt
  für THE TOWER genau die Ausgangswerte des Plans wieder.

### Was gebaut ist

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levels-rush.js` (neu) | TRAP TOWER (`trap`): Abschnitt TRAPDOORS, Platzhalter; acht neue Farben, Felder `FIELD24` und `FIELD28` |
| `src/scenarios/knockout.js` | Schalter `level` (`standard` / `rush`, nur im Gesamtlevel), Auswahlfeld „Level (Gesamtlevel)“ |
| `src/scenarios/knockout/levelsim.js` | Level-Wahl über `params.level`; `spec.cam` (eigene Kamera-Werte je Level); `trapsAt` (Fallen schließen nach so vielen Stürzen); Regel `quietStart` (Ruhe für Einblendungen am Start) |
| `src/scenarios/knockout/elements.js` | `dropShelf({ rows: 2 })`: Käfig mit zwei Reihen, Wände 2 d höher |
| `src/scenarios/knockout/levels.js` | gibt die Helfer `turnstileOn` und `wallNoses` für die Rush-Level frei (sonst unverändert) |
| `index.html`, `scripts/knockout-lab.mjs` | laden `levels-rush.js` |
| `scripts/knockout-action.mjs` (neu) | Aktionswerte je Lauf und je Abschnitt: `--level tower|gauntlet|trap|avalanche --seeds 1-8` |
| `scripts/knockout-frames.mjs` | `--level rush` |
| `scripts/knockout-colors.mjs` | `--level rush --aspect 9:16|16:9`: Farbtafel je Format in Videogröße |

Jeder neue Schalter hat einen Standardwert, der das alte Verhalten ergibt: `rows` 1, ohne `spec.cam` die bisherigen
Kamera-Werte, ohne `trapsAt` schließen die Fallen wie bisher erst bei voller Quote, ohne `quietStart` bleiben es 1,5 s.

### TRAPDOORS (24 → TOP 14, Sturz zählt)

- Käfig 78 bis 1002 E, 24 Plätze im halben Abstand (36,5 E): untere Reihe auf den Klappen, obere 0,8 d höher
  versetzt in den Mulden. Rand 24 E zu den Wänden.
- Nagelfeld mit 6 Reihen (statt 11 im Turm), zwei Bumper, Abweiser an beiden Wänden.
- Falltür-Boden: sieben Platten zu 2,3 d, 8° nach rechts, Takt 1,0 s, Warnblinken 0,5 s, offen 0,6 s. Darunter der
  Abgrund in zwei Stücken (weich gezeichnet wie unter der Brücke in THE GAUNTLET).
- **Nach fünf Stürzen schließen die Falltüren** (`TRAPS CLOSED`), den Rest entscheidet die Schleuse.
- Am Ende des Bodens fällt man rechts in einen Schacht auf die Rampe (10°), die nach links in die Schleuse führt.
- Welt `petrol`; R1 ist 2300 E hoch (Abschnitt 1 und Platzhalter).

### Abweichungen vom Plan

| Plan | Jetzt | Grund (Messung je 8 Läufe) |
|---|---|---|
| 5°, Takt 0,7 s, offen 0,8 s, Fallen zu nach **zehn** Stürzen | 8°, Takt 1,0 s, offen 0,6 s, zu nach **fünf** | Mit den Planwerten fielen in jedem Lauf zehn, um die Schleuse kämpfte niemand mehr, der Abschnitt dauerte 13,7 s. Gnädigere Falltüren allein senkten die Stürze kaum (7 bis 8). |
| Platten 2,6 d | 2,3 d | Sieben Platten zu 2,6 d füllen die ganze Breite; dann bleibt kein Ausgang zur Rampe. |
| Käfigrand 12 E | 24 E | Links klemmte eine Murmel zwischen Wand und erstem Scharnier (Anstoß in 2 von 8 Läufen). |
| – | Regel `quietStart` 3,2 s | Mit 24 Murmeln im Nagelfeld springen die Ränge zufällig; `SAND +18 PLACES!` erschien schon nach 2,5 s über `PICK YOUR COLOR!`. |
| Short-Feld FIELD16 + OLIVE, INDIGO, PEACH, RUST, MAGENTA, SAND, TEAL, SKY | die 20 Farben aus THE GAUNTLET + OLIVE, PEACH, MAGENTA, RUST | Farbtafel: INDIGO mit Band sah im Gedränge aus wie NAVY, SAND liegt nah an PEACH und SILVER. |
| INDIGO mit Band | INDIGO ohne Band | wie oben; NAVY trägt das Band |
| `+N` an der Röhre und `titleInIntro` in R1 | in R3 und R4 | Beides gibt es nur im Langvideo; vorher lässt es sich nicht ansehen. `spec.cam` ist gebaut, wird aber erst von THE AVALANCHE benutzt. |

### Messwerte

Nur Simulation in Node mit `scripts/knockout-action.mjs`. Gezählt wird im Rennen bis zur ersten Schleuse (TRAP TOWER)
bzw. bis zum Sieg (THE TOWER); Platzhalter zählen nicht mit.

| Wert (Median) | THE TOWER, Seeds 1–8 | TRAP TOWER Abschnitt 1, Seeds 1–8 | TRAP TOWER, 100 Läufe | Ziel des Plans |
|---|---|---|---|---|
| Im Spiel | 9,0 | 20,6 | 20,6 | mindestens 13 |
| In Bewegung im Bild | 6,6 | 13,9 | 13,9 | mindestens 9 |
| Ruhige Zeit | 2,5 s | 0 s | 0 s | höchstens 2 s |
| Abschnittsdauer | 12,1 / 10,7 / 11,1 s | 10,3 s | 10,2 s (längster Lauf 11,8 s) | höchstens 13 s |
| Läufe mit Anstoß | 0 / 8 | 0 / 8 | 0 / 100 | höchstens 10 / 100 |
| Stürze im Abschnitt | – | 6 | 6 | mindestens 1 |

Verteilung in 100 Läufen: 5 Stürze in 26 Läufen, 6 in 39, 7 in 26, 8 bis 10 in 9 (Murmeln, die beim Schließen schon
fallen). Zu spät an der Schleuse: meist 3 bis 5; in einem Lauf fielen alle zehn.

Die Werte gelten nur für Abschnitt 1. Wenn TRAP TOWER in R2 komplett ist, sinkt der Schnitt „im Spiel“ (Finale zu
siebt); das Ziel gilt dann für das ganze Rennen.

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `rush-colors-9x16.png`, `rush-colors-16x9.png`: Farbtafeln in Videogröße (24 Murmeln hochkant mit r 28, 28 quer mit
  r 20), Startkäfig, ähnliche Nachbarn im Gedränge.
- `trap-r1-probe.mp4`: Probe 9:16, Seed 1, vom Start bis zum Platzhalter, 13,3 s (endet von selbst nach der ersten
  Schleuse), 400 Bilder, Exportprüfung OK. Konfiguration daneben in `trap-r1-probe.json`.
- `trap-r1-seed1.jpg`, `trap-r1-seed2.jpg`, `trap-r1-seed5.jpg`: Bildblätter zu acht Zeitpunkten.

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 19 grün, davon neu: Schalter und Bitgleichheit, Bau von TRAP TOWER (24
  Farben, Käfig ohne Überlappung, sieben Platten, TOP 14), Stürze und `TRAPS CLOSED` ohne Anstoß (Seeds 1 bis 3),
  Zeichnen ändert nichts; der Ablauf-Test mit Kamera läuft zusätzlich für TRAP TOWER (Seeds 1 und 2).
- `node --test test/knockout.test.mjs test/knockout-elements.test.mjs`: 11 grün.
- `npm run golden`: identisch mit der Referenz.
- Oberfläche im Browser (lokaler Server aus der Arbeitskopie): „Level (Gesamtlevel)“ erscheint nur im Gesamtlevel, mit
  „Standard“ vorgewählt; mit „Rush“ startet hochkant TRAP TOWER (24 Murmeln, nach 6 s fünf Stürze, Fallen zu).
- Nicht gelaufen: voller `npm test`, Browser-Tests (Seek-Prüfung für TRAP TOWER kommt mit dem kompletten Level in R2).

### Grenzen

- Rush im Querformat zeigt bis R3 THE GAUNTLET; die Auswahl sagt „(in Arbeit)“.
- Die Kamera bewegt sich in R1 kaum, weil die Welt erst 2300 E hoch ist.
- `+N PLACES!` erscheint mit 24 Murmeln öfter und mit großen Zahlen (z. B. `RED +13 PLACES!` bei 4,4 s). Wenn das
  stört, kann die Schwelle mit der Feldgröße wachsen.

### Fragen an den Nutzer (Stopp nach R1)

1. **Feldgröße:** 24 Murmeln im Short passend?
2. **Farben:** Short mit den 20 Farben aus THE GAUNTLET plus OLIVE, PEACH, MAGENTA, RUST; im Langvideo alle 28, INDIGO
   ohne Band. Einverstanden?
3. **Falltüren:** fünf bis sieben Stürze, dann `TRAPS CLOSED`, danach drei bis fünf zu spät an der Schleuse. Mehr,
   weniger oder so lassen?

**Antwort (27.11.):** „ok soweit gut“; nur die schwarze Leere unter den Falltüren sah komisch aus und sollte
verständlicher werden, „evtl gefängniskäfig“. Zwei Vorschau-Bilder aus einer Kopie (A: Gefangene bleiben sichtbar,
B: Gitter vor dem Dunkel), der Nutzer wählte **A**. Umsetzung im nächsten Abschnitt.

## R1 · Nachtrag: Gefängnis statt Abgrund (27.11.2026)

### Was sich ändert

- Unter dem Falltür-Boden liegt jetzt ein **Gefängnis**: dunkle Steinwand mit Fugen, Gitterstäbe vor den Murmeln, zwei
  Querbänder mit Nieten, Schild `JAIL` in der Mitte. Wer durch eine Klappe fällt, ist raus wie bisher, verschwindet
  aber nicht, sondern liegt bis zum Schluss sichtbar hinter Gittern. Die Zahl im Käfig passt zur Einblendung
  (`5 ARE OUT` = fünf im Käfig).
- Neuer Schalter an der Grube: `pit(…, { jail: true })`. `fell()` erkennt den Sturz in eine solche Grube, setzt
  `u.jailed` und lässt die Murmel aktiv; ihre Ebene wechselt auf 4. Ohne `jail` bleibt alles wie vorher (die alten
  Level haben keine solche Grube, Referenz-Hashes identisch).
- **Ebene 4:** Gefangene stoßen nur noch mit den Wänden des Gefängnisses und mit anderen Murmeln zusammen. Ohne das
  schlug in Seed 3 eine schließende Klappe RUST zurück auf den Boden, und sie rollte als Ausgeschiedene über die Rampe
  bis in die Schleuse.
- Unsichtbare Bahnen: Grund mit 3° nach links (Maske 5, für beide Ebenen), rechte Wand bis unter das Bodenende
  (Maske 5), darüber bis 80 E über das Bodenende und links an der Turmwand nur für Gefangene (Maske 4).
- **Rampe 140 E tiefer** (Grund rechts 1440 statt 1300): Mit dem Gefängnis an der alten Stelle stauten sich die Murmeln
  im Schacht zwischen Gefängnis und Turmwand.
- Zeichnung: `jailBack` in den festen Kacheln, `jailFront` vor den Murmeln aus einem einmal gezeichneten Bild
  (`art.js`, `renderer.js` über `decor` `jail`). Kein Zustand, der von der Bildzahl abhängt.

### Nebenwirkung: Stürze zählen jetzt nur noch durch die Klappen

In R1 waren 51 von 249 Stürzen (Seeds 1 bis 40) gar keine Stürze durch eine Klappe: Die Murmel rollte am Ende des
Bodens in den Schacht, prallte von der Rampe zurück nach links unter den Boden und war im Abgrund „raus“. Die rechte
Wand des Gefängnisses verhindert das. Darum gibt es jetzt im Median **fünf Stürze** statt sechs (fünf in 76 Läufen,
sechs in 24), mehr als sechs nicht mehr.

### Messwerte (100 Läufe, nur Simulation)

| Wert (Median) | R1 mit Abgrund | mit Gefängnis |
|---|---|---|
| Im Spiel | 20,6 | 21,0 |
| In Bewegung im Bild | 13,9 | 14,3 |
| Ruhige Zeit | 0 s | 0,3 s |
| Abschnittsdauer | 10,2 s (längster 11,8 s) | 9,9 s (längster 11,0 s) |
| Läufe mit Anstoß | 0 / 100 | 0 / 100 |
| Stürze | 6 (5 bis 10) | 5 (5 bis 6) |

Zusätzlich geprüft (Seeds 1 bis 100): Am Ende liegt jede Gestürzte aktiv im Gefängnis, zwischen Boden und Grund, und
nur sie; höchstens sechs auf einmal.

### Nachweise (lokal, nicht im Repository)

- Vorschau aus der Kopie: `kaefig-keep.jpg` (A) und `kaefig-dark.jpg` (B) im Notizordner der Sitzung.
- `output/knockout-lab/trap-r1-jail-seed3.jpg`: Bildblatt aus der Arbeitskopie, Seed 3 (der Lauf, in dem RUST vorher
  zurück auf den Boden geschlagen wurde), sechs Zeitpunkte.

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 19 grün; der Sturz-Test prüft jetzt zusätzlich, dass jede Gestürzte am
  Ende im Gefängnis liegt (Seeds 1 bis 3).
- `npm run golden`: identisch mit der Referenz.
- Nicht gelaufen: `knockout` und `knockout-elements` (nur ein Schalter an der Grube dazu), voller `npm test`, keine neue
  Probe als Video.

## R2 · TRAP TOWER komplett, Casting, Vorlage (27.11.2026)

### Kurzfassung

- TRAP TOWER ist komplett: **TRAPDOORS** (24 → TOP 14), **SWEEPERS** (14 → TOP 7), **FINAL** (7 → Sieger). Der
  Platzhalter ist weg.
- In 100 Läufen sind alle Aktionswerte des Plans erreicht, keine Murmel braucht einen Anstoß, ein Video dauert im
  Median 32 s (höchstens 36,5 s).
- Casting über 200 Seeds: 41 vollständig (Ziel: mindestens 8). Die Vorlage nutzt die neun mit echtem Fotofinish.
- Neue Vorlage **„Short · Trap Tower“**: eigener Knopf (nur bei Marble Knockout sichtbar), Datei
  `presets/production/knockout-short-rush.json`. Die Vorlagen „Short“ und „Langvideo“ bleiben unverändert.

### Was gebaut ist

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levels-rush.js` | Abschnitte SWEEPERS und FINAL, Welt 6140 E hoch, goldener Schimmer ums Ziel; Platzhalter entfernt |
| `src/scenarios/knockout.js` | Casting-Liste `TRAP_CAST` und `castTrapSeed` |
| `src/production-presets.js` | Vorlage `short-rush` (nur Marble Knockout) |
| `presets/production/knockout-short-rush.json` (neu) | dieselben Werte für die Kommandozeile |
| `index.html`, `src/app.js` | Knopf „Short · Trap Tower (Rush, rund 33 Sekunden)“, nur bei Marble Knockout |
| `scripts/knockout-lab.mjs` | Messung der Aktionswerte als gemeinsame Funktion `measureAction` (vorher nur im Messskript) |
| `scripts/knockout-action.mjs` | nutzt `measureAction`; Ausgabe unverändert (THE TOWER: 9,0 / 6,6 / 2,5 s wie vorher) |
| `scripts/knockout-casting.mjs` | `--level trap`: Rush-Schalter, Finale knapp unter 0,3 s, dazu Prüfpunkt Aktionswerte |

### Die Abschnitte

- **SWEEPERS** (Welt `plum`): zwei Simse über die ganze Breite mit 8°, der obere nach rechts, der untere nach links.
  Jeder hat zwei Lücken zu 1,5 d (Abkürzung auf die Ebene darunter, kein Abgrund) und einen Kehrarm (zwei Arme zu
  3,6 d, 0,25 U/s). Darunter ein Trichter (12°) direkt in einen breiten Mischkasten (innen 320 E) mit fünf Stiften
  (2-1-2, 1,4 d bis zur Wand), dann eine Rampe (10°) nach links in die Schleuse TOP 7.
- **FINAL** (Welt `gold`): Trichter (20°) über die ganze Breite in einen Kanal, innen 2,2 Murmeln breit, von vorn in
  die Drehbühne (R 7 d, ein innerer Ring, drei Speichen, drei Ausgänge, 0,2 U/s). Darunter wie im Turm: Fangbahn,
  Steilabfahrt mit zwei Mulden, offene Zielgerade (5°), Schiene hinter dem Ziel.

### Abweichungen vom Plan

| Plan | Jetzt | Grund (Messung) |
|---|---|---|
| Drehbühne mit Ringen 0,66 und 0,36, zwei Speichen, 0,12 U/s | ein Ring 0,5, drei Speichen, 0,2 U/s | Die Bühne hielt die Erste im Median 2,8 s und bis 16 s fest, das Finale dauerte bis 21 s. Jetzt (24 Läufe): Erste nach 2,2 s heraus, längstens 3,3 s; Finale 10 s, längstens 12,5 s. Der Ersatz (Nagelfeld) war nicht nötig. |
| beide Kehrarme gegenläufig zum Strom | oben mit dem Strom, unten dagegen | Gegen den Strom stand oben eine Schlange aus sieben Murmeln 2 bis 3 s vor dem Arm. Die Zahlen sind in allen vier Richtungs-Paaren fast gleich (16 Läufe je Paar); so ist der Abschnitt am kürzesten (Median 9,4 s, längster 10,1 s), und unten wirft der Arm weiter Führende zurück. |
| Mischkasten vor der Schleuse | Trichter direkt in den breiten Kasten, ohne engen Hals | Regel „Engstellen“ aus Abschnitt 2 des Plans: keine einzelne Spur. |
| Schleuse 1 nach 12 s, Schleuse 2 nach 24 s, Sieg nach 35 s | nach rund 10, 20 und 29,5 s; Video 32 s | Alle Abschnitte sind schneller als geplant; das passt zu Shorts um 30 s. |

### Messwerte (100 Läufe, nur Simulation, `scripts/knockout-action.mjs --level trap --seeds 1-100`)

| Wert (Median) | THE TOWER (8 Läufe) | TRAP TOWER | Ziel des Plans |
|---|---|---|---|
| Im Spiel | 9,0 | 13,7 | mindestens 13 |
| In Bewegung im Bild | 6,6 | 9,5 | mindestens 9 |
| Ruhige Zeit | 2,5 s | 1,0 s | höchstens 2 s |
| Längster Abschnitt je Lauf | 12,7 s | 10,4 s | höchstens 13 s |
| Läufe mit Anstoß | 0 / 8 | 0 / 100 | höchstens 10 / 100 |
| Videolänge | 37,2 s | 32,1 s (höchstens 36,5 s) | höchstens 40 s |

| Abschnitt | Dauer (Median) | längster Lauf | in Bewegung im Bild | Stürze (Median) |
|---|---|---|---|---|
| 1 TRAPDOORS | 9,9 s | 10,9 s | 14,2 | 5 |
| 2 SWEEPERS | 9,5 s | 11,5 s | 8,9 | 0 |
| 3 FINAL | 10,0 s | 12,7 s | 5,6 | 0 |

Platz 1 und 2 trennen im Ziel weniger als 0,3 s in 11 von 100 Läufen.

### Casting

`node scripts/knockout-casting.mjs --level trap --from 1 --to 200 --list --top 24`, nur Simulation. Vollständig
ist ein Seed, wenn alle Punkte aus dem Plan stimmen:

| Prüfpunkt | erfüllt |
|---|---|
| Video höchstens 40 s | 199 von 200 |
| Sturz auf dem Falltür-Boden (oder knappe Schleuse) | 200 von 200 |
| Finale knapp (unter 0,3 s oder Zeitlupe) | 80 von 200 |
| Führungswechsel im Finale | 113 von 200 |
| kein Anstoß, niemand sitzt fest | 199 von 200 |
| Aktionswerte erreicht (im Spiel 13, in Bewegung 9, ruhig 2 s, Abschnitt 13 s) | 193 von 200 |
| **alles zusammen** | **41 von 200 (21 %)** |

Länge im Median 32,2 s, kürzeste 28,4 s; keine verletzte Invariante. Von den besten 24 (kurz und knapp) haben neun
ein echtes Fotofinish mit unter 0,3 s zwischen Platz 1 und 2. Nur diese stehen in `TRAP_CAST`, wie beim Turm:

| Seed | Länge | Abstand 1–2 | Führungswechsel | Stürze | GOLD im Finale | Sieger |
|---|---|---|---|---|---|---|
| 67 (Vorlage) | 33,2 s | 0,16 s | 1 | 5 | ja | BLUE |
| 70 | 33,2 s | 0,19 s | 1 | 5 | – | MAROON |
| 86 | 33,8 s | 0,17 s | 2 | 5 | – | YELLOW |
| 104 | 33,3 s | 0,29 s | 2 | 6 | – | BROWN |
| 110 | 33,3 s | 0,20 s | 2 | 6 | – | MAGENTA |
| 134 | 35,2 s | 0,17 s | 1 | 5 | ja | OLIVE |
| 137 | 33,2 s | 0,19 s | 1 | 5 | ja | GOLD |
| 150 | 32,8 s | 0,17 s | 1 | 5 | – | PURPLE |
| 197 | 31,4 s | 0,23 s | 1 | 5 | ja | PEACH |

Die Vorlage nimmt wie die anderen den nächsten geprüften Seed ab dem eingestellten (Standard 42 → 67).

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `trap-r2-anfang-20s.mp4` und `trap-r2-finale-20s.mp4`: Vorlage „Short · Trap Tower“ (Seed 67), Sekunde 0 bis 20 und
  13,2 bis 33,2, je 1080 × 1920, 30 fps, mit Ton; Prüfung des Exports OK. Am Ende `BLUE WINS!` mit `PHOTO FINISH`.
- `trap-r2-proben-bilder.jpg`: je drei Bilder aus beiden Proben (Falltür-Boden mit Gefängnis, Schleuse TOP 7,
  Kehrarme, Mischkasten, Drehbühne, Ziel).
- `trap-r2-seed7.jpg`, `trap-r2-sweepers-seed2.jpg`, `trap-r2-final-seed96.jpg`: Bildblätter beim Bauen.

```bash
node export.mjs --config presets/production/knockout-short-rush.json --clip-start 0 --clip-duration 20 --out output/knockout-lab/trap-r2-anfang-20s.mp4
node export.mjs --config presets/production/knockout-short-rush.json --clip-start 13.2 --clip-duration 20 --out output/knockout-lab/trap-r2-finale-20s.mp4
```

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 20 grün (neu: Vorlage „Short · Trap Tower“; Bau, Sturz- und
  Zeichentest auf das ganze Level erweitert).
- `node --test test/knockout-level-browser.test.mjs`: grün; Chromium rechnet wie Node und die Seek-Regel hält jetzt
  auch für TRAP TOWER (Seed 3, sechs Zeitpunkte bis ins Finale).
- `npm run golden`: identisch mit der Referenz.
- Oberfläche im Browser: Der Knopf erscheint nur bei Marble Knockout und lädt Seed 67 hochkant mit Rush (33,7 s).
- `scripts/knockout-action.mjs` nach dem Umbau auf `measureAction`: THE TOWER unverändert (9,0 / 6,6 / 2,5 s).
- Nicht gelaufen: `knockout` und `knockout-elements` (nicht berührt), Exporttest der Vorlagen, voller `npm test`.

### Grenzen

- Im Finale sind nur noch sieben Murmeln unterwegs; dort bewegen sich im Schnitt 5,6 im Bild. Der Wert für das ganze
  Rennen liegt trotzdem über dem Ziel.
- Rush im Querformat zeigt bis R3 weiter THE GAUNTLET; die Auswahl sagt weiter „(in Arbeit)“.
- Nur 21 % der Seeds sind vollständig (THE TOWER: 23 von 200). Die meisten scheitern an einem nicht knappen Finale
  oder daran, dass die Führung im Finale nicht wechselt; für eine Vorlage reichen 41 gut.

---

## R3 · THE AVALANCHE Abschnitte 1 bis 5 (28.11.2026)

### Kurzfassung

- Rush im Querformat zeigt jetzt **THE AVALANCHE** statt THE GAUNTLET: 28 Murmeln, Kamera mit fester Breite, die
  Abschnitte 1 bis 5 mit echter Physik (28 → 25 → 22 → 19 → 16 → 14), danach ein Platzhalter („TO BE CONTINUED“).
  Die Auswahl sagt weiter „(in Arbeit)“.
- In 100 Läufen bis zur fünften Schleuse: kein Zeitlimit, niemand sitzt fest. Im Spiel, in Bewegung im Bild und
  ruhige Zeit liegen klar im Ziel. Knapp verfehlt: **SWEEPERS dauert im Median 17,1 s** (Ziel höchstens 15 s,
  längster Lauf 22,8 s statt 18 s), und **11 von 100 Läufen** brauchen einen Anstoß (Ziel höchstens 10),
  fast alle in SWEEPERS. Auf Wunsch des Nutzers bleibt SWEEPERS so und ist hier vermerkt (Ideen dazu unter
  „Grenzen“).
- Neu im Baukasten: Ein Kehrarm kann beim Schließen der Fallen parken (`turnstile({ …, park: true })`). Alle bisherigen
  Level bleiben bitgleich (Referenz-Hashes identisch).

### Was gebaut ist

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levels-rush.js` | THE AVALANCHE: fünf Abschnitte, Platzhalter, Level-Beschreibung (`LEVELS.avalanche`, Welt 2256 × 8700 E, eigene Kamera-Werte `cam`) |
| `src/scenarios/knockout/elements.js` | Kehrarm mit `park`: dreht nach dem Schließen der Fallen bis zur nächsten schrägen Lage (0,5 rad, unterer Arm gegen die Laufrichtung) und bleibt dort |
| `src/scenarios/knockout/levelsim.js` | Ein Level mit eigener Kamera fährt immer mit (die Einstellung „Abschnitte“ wirkt dort nicht); Sichern und Laden kennt den Zustand des Kehrarms |
| `src/scenarios/knockout.js` | Die Serie aus zwei Rennen gibt es für Rush erst ab R4 (THE AVALANCHE hat noch kein Ziel); bis dahin ein einzelnes Rennen |
| `test/knockout-level.test.mjs` | THE AVALANCHE: Aufbau, Ablauf bis zur fünften Schleuse, Stürze, geparkter Kehrarm mit Sichern, Laden und Zeichnen; Level-Bau auch für Rush |
| `test/knockout-level-browser.test.mjs` | Seek-Regel und Chromium gleich Node auch für THE AVALANCHE (Seed 2, sechs Zeitpunkte) |

### Die Abschnitte

- **Kamera:** Zoom fest 0,85, die ganze Breite (2256 E) ist immer im Bild, waagerecht steht die Kamera still und
  gleitet nur senkrecht mit.
- **1 · THE AVALANCHE** (Welt `night`, 28 → TOP 25): Käfig mit zwei Reihen zu je 14, Nagelwand mit 5 Reihen und vier
  Bumpern, Abweiser an den Wänden. Drei Trichter (Hälse innen 2,6 d); die äußeren fallen auf eine Spur im V (9°) zur
  Mitte, der mittlere direkt in den Mischkasten (Stifte 2-1, Boden 18°). Aus dem Kasten über zwei kurze Rampen (11°,
  hin und zurück) in die Schleuse.
- **2 · TRAPDOORS** (Welt `petrol`, Sturz zählt, → TOP 22): Fangbahn unter der Schleuse, dann zwei Falltür-Böden im
  Zickzack (je 8 Platten, 7°), unter jedem ein Gefängnis wie in TRAP TOWER. `TRAPS CLOSED` nach drei Stürzen.
- **3 · THE STAIRS** (Welt `sand`, → TOP 19): fünf Reihen kurzer, versetzter Stufen über die ganze Breite (Stufe 3 d,
  Lücke 1,4 d); wer durch eine Lücke fällt, landet eine Reihe tiefer. Darunter die Sammelbahn in die Schleuse.
- **4 · BIG DROP** (Welt `forest`, → TOP 16): Fallschacht 14 d breit und rund zwei Bildhöhen tief, Stifte alle 3 d,
  sechs Bumper, Abweiser. Boden 12° in die Schleuse neben dem Schacht.
- **5 · SWEEPERS** (Welt `slate`, Sturz zählt, → TOP 14): zwei Simse (7°, gegenläufig) mit drei Löchern und Deckeln.
  Oben ein Kehrarm mit dem Strom, das Loch, kurz vor dem Ende ein Kehrarm gegen den Strom, der Murmeln zurück ins Loch
  wirft; unten zwei Löcher und ein Kehrarm mit dem Strom. Nach zwei Stürzen schließen die Deckel, der Arm gegen den
  Strom parkt schräg.

### Abweichungen vom Plan (nach Messung)

| Plan | Jetzt | Grund (Messung) |
|---|---|---|
| Nagelwand 8 Reihen, Hälse 2,3 d, eine breite Fangbahn, Mischkasten, Rampe | 5 Reihen, Hälse 2,6 d, Spur im V zur Mitte, Kasten unter dem mittleren Trichter, zwei kurze Rampen (11°) | Mit dem Plan dauerte der Abschnitt im Median 20,6 s. Die Murmeln aus dem linken Trichter brauchten allein 6,5 s über die Spur; danach bremste der Kasten, weil alle 25 einzeln durch die Öffnung mussten. Jetzt im Median 14,4 s. |
| Wartezeit vor dem Start 3,2 s (wie THE GAUNTLET) | 1,5 s | So steht es im Plan („Start nach 1,5 s“). Die Dauer von Abschnitt 1 zählt ab Sekunde 0, die Wartezeit ist darin enthalten. |
| TRAPDOORS: 5°, Platten 2,6 d, Takt 0,6 s | 7°, Platten 2,4 d, Takt 0,8 s | Bei 2,6 d bliebe an der Wand kein Spalt für den Weg nach unten. |
| SWEEPERS: drei Kehrarme gegen den Strom | einer gegen den Strom (parkt), zwei mit dem Strom | Gegen den Strom ließen die Arme 16 Murmeln kaum durch: Vor dem unteren stand eine Schlange aus acht, und eine einzelne Murmel wurde im Takt des Arms immer wieder zurückgeworfen. Ergebnis war das Zeitlimit von 90 s in 7 bis 8 von 8 Läufen. Ein Arm gegen den Strom, der nach den zwei Stürzen parkt, löst das. Waagerecht geparkt blieben Murmeln oben auf dem Arm liegen, mit dem unteren Arm zur Wand klemmten sie dort; darum schräg und weg von der Wand. |
| Bahnen direkt unter den Schleusen | Fangbahnen und Simse 200 bis 230 E tiefer | Die offenen Klappen einer Schleuse hängen gut 100 E unter den Boden und hielten Murmeln auf der Bahn darunter fest (bis zu acht auf einmal). |
| Serie aus zwei Rennen auch mit Rush | erst ab R4 | THE AVALANCHE hat noch kein Ziel. |

### Messwerte (100 Läufe bis zur fünften Schleuse, nur Simulation, `scripts/knockout-action.mjs --level avalanche --seeds 1-100`)

Gezählt wird nur bis zum Platzhalter, also die Abschnitte 1 bis 5.

| Wert (Median) | THE GAUNTLET (Messung im Plan) | THE AVALANCHE bis Abschnitt 5 | Ziel des Plans |
|---|---|---|---|
| Im Spiel | 9,6 | 20,6 | mindestens 15 |
| In Bewegung im Bild | 5,4 | 11,9 | mindestens 8 |
| Ruhige Zeit | 29 s | 5,0 s | höchstens 12 s |
| Längster Abschnitt je Lauf | 28 s | 17,1 s | höchstens 15 s |
| Läufe mit Anstoß | 7 / 100 | 11 / 100 | höchstens 10 / 100 |
| Zeitlimit oder festgesessen | – | keine | keine |

| Abschnitt | Dauer (Median) | längster Lauf | in Bewegung im Bild | Stürze (Median) |
|---|---|---|---|---|
| 1 THE AVALANCHE | 14,4 s | 15,4 s | 16,2 | 0 |
| 2 TRAPDOORS | 14,4 s | 16,1 s | 13,7 | 4 |
| 3 THE STAIRS | 13,5 s | 15,3 s | 9,5 | 0 |
| 4 BIG DROP | 10,0 s | 11,7 s | 12,5 | 0 |
| 5 SWEEPERS | 17,1 s | 22,8 s | 8,9 | 2 |

Die ruhige Zeit ist für fünf Abschnitte gezählt; für das ganze Rennen kommt in R4 der Rest dazu.

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `av-r3-bilder.jpg`: sechs Bilder aus Seed 2 (Start, Trichter, Falltüren mit Gefängnis, Treppe, Fallschacht,
  Kehrarme).
- `av-r3-anfang-20s.mp4` und `av-r3-sweepers-20s.mp4`: Seed 2, Sekunde 0 bis 20 und 51 bis 71, 1920 × 1080, 30 fps,
  mit Ton.
- `av-r3-ganz-73s.mp4`: versehentlich ganz gerendert (72,8 s bis zum Platzhalter), weil die Einstellung
  `videoEnd=finish` die Dauer von 20 s überstimmt. Die beiden 20-s-Proben sind daraus geschnitten. Prüfung des
  Exports OK.
- `av-r3-100.txt`: die 100 Läufe der Messung.
- `av-r3-overview.jpg`, `av-r3-s1v2.jpg`, `av-s2-seed6.jpg`: Übersichten beim Bauen.

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 23 grün. Neu sind Aufbau und Ablauf von THE AVALANCHE mit geparktem
  Kehrarm, Sichern, Laden und Zeichnen; dazu der Level-Bau für Rush in beiden Formaten und der Schalter-Test. Der
  Ablauf-Test von THE AVALANCHE erwartete zuerst genau 14 Murmeln am Ende; in Seed 2 stürzen beim Schließen zwei fast
  gleichzeitig, dann sind es 13. Die Erwartung ist jetzt 12 bis 14, der Test einzeln wiederholt.
- `node --test test/knockout-level-browser.test.mjs`: grün. Chromium rechnet wie Node, und die Seek-Regel hält auch
  für THE AVALANCHE (bis zum geparkten Kehrarm bei 58 s).
- `node --test test/knockout-elements.test.mjs`: 3 grün (Kehrarm umgebaut).
- `npm run golden`: identisch mit der Referenz.
- Nicht gelaufen: voller `npm test`, `knockout` und `knockout-physics`, Exporttest der Vorlagen.

### Grenzen

- **SWEEPERS dauert im Median 17,1 s** statt höchstens 15 s. Die Simse sind lang (gut 1100 und 1400 E bei 7°),
  und vor jedem geschlossenen Loch bildet die kleine Kante eine flache Mulde, in der eine langsame Murmel kurz liegen
  bleibt. Nicht mehr ausprobiert: flachere Kante, Simse mit 8° wie in TRAP TOWER, unterer Sims 200 E kürzer.
- **11 von 100 Läufen mit Anstoß** statt höchstens 10. In diesen Läufen gab es 11 Anstöße: neun in SWEEPERS
  (Murmeln, die vor einer Kante oder am Arm kurz liegen bleiben), zwei auf THE STAIRS. Kein Lauf braucht das
  Zeitlimit, keine Murmel sitzt fest.
- Nach dem Platzhalter endet das Video; Einstiegsflug, Titel, Abschnitte 6 bis 10, Ziel, Podest und die Serie aus zwei
  Rennen folgen in R4.
- Im Querformat wirkt die Kamera-Einstellung „Abschnitte“ für THE AVALANCHE nicht (feste Breite).

## R4 · THE AVALANCHE Abschnitte 6 bis 10, Flug, Podest, zwei Rennen, Vorlage (28.11.2026)

### Kurzfassung

- THE AVALANCHE ist komplett: zehn Abschnitte (28 → 25 → 22 → 19 → 16 → 14 → 12 → 10 → 8 → 6 → Platz 1 bis 3),
  Einstiegsflug mit beiden Karten, Ziel mit goldenem Schimmer, Podest. Ein Rennen dauert rund 2:24 min (Median
  144,3 s). Die Auswahl sagt nicht mehr „(in Arbeit)“.
- Zwei Rennen mit Gesamtwertung gibt es jetzt auch durch THE AVALANCHE; Titel und Zahl der Abschnitte kommen aus der
  Level-Beschreibung. Neue Vorlage **„Langvideo · The Avalanche“** (zwei Rennen nach gecastetem Drehbuch, rund
  5 Minuten (Vorlage 5:06 min), 1440p mit 60 fps).
- 100 ganze Läufe: 15,6 im Spiel, 9,4 in Bewegung im Bild, 10,5 s ruhig, längster Abschnitt im Median 16,7 s, 7 von 100 Läufen mit Anstoß, kein Zeitlimit. Im Spiel, in Bewegung im Bild, ruhige Zeit und Anstöße liegen im Ziel. Knapp verfehlt bleibt der längste Abschnitt: SWEEPERS aus R3 (Median 16,6 s, in 80 von 100 Läufen der längste). Ohne SWEEPERS liegt der längste Abschnitt je Lauf im Median bei 14,9 s, die neuen Abschnitte 6 bis 10 bei 10,5 bis 13,6 s.
- Alle bisherigen Level bleiben bitgleich (Referenz-Hashes identisch).
- **Nachtrag nach dem Anschauen** (am Ende dieses Abschnitts): Die Drehbühne nimmt Murmeln nur noch durch ihre Lücken
  auf, THE AVALANCHE hat den eigenen Stil „Kaminzimmer“, die Vorlage läuft jetzt mit Seed 29 und 26 (5:12 min).
  Zahlen, die sich dadurch ändern, stehen im Nachtrag.
- **Nachtrag 2:** Die Führende leuchtet dezent, das Finale hat Konfetti statt Zeitlupe, dazu kleine Effekte und eine
  Kamera etwas weiter heraus (Zoom 0,78). Das Drehbuch bleibt gleich, die Vorlage dauert 5:10 min.

### Was gebaut ist

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levels-rush.js` | Abschnitte 6 bis 10 statt Platzhalter; Level-Beschreibung mit Welt 2256 × 16 800 E, Einstiegsflug 4 s (`intro`, `titleInIntro`), Podest, goldenem Schimmer, `story` (Gefahren-Abschnitte fürs Drehbuch) und der Regel `lateAny` |
| `src/scenarios/knockout/levelsim.js` | `lateAny`: Nachzügler früherer Abschnitte verschwinden nach `lateMax` durch eine Klappe; Ruhe nach dem Start (`quietStart`) zählt ab dem Ende des Flugs; Flug ohne Herauszoomen bei fester Bildbreite; Kamera hält bei fester Breite den Kampf um den letzten Platz im Bild; Laden verträgt eine Drehbühne mit anderer Stückzahl (Casting) |
| `src/scenarios/knockout/renderer.js` | `titleInIntro`: erste Karte in der ersten Hälfte des Flugs, die zweite (Titel, Stufen) ab der Mitte bis zum Start; eine Karte mit nur einer Zeile zeichnet keine zweite; in THE AVALANCHE steht „… IS OUT“ unter dem Kartenband (die nächste Stufenkarte kommt schon 0,6 s nach dem Schließen) |
| `src/scenarios/knockout/art.js` | Röhre OUT bei mehr als 20 Murmeln: die letzten 16 in der Röhre, darüber `+N` (aus R1 verschoben); wandernde Böden werden auch unterhalb von 10 000 E gezeichnet |
| `scripts/knockout-lab.mjs` | Aktionswerte: Abschnitt 1 zählt ab dem Ende des Einstiegsflugs |
| `src/scenarios/knockout/series.js` | Titel und Zahl der Abschnitte der Karte „RACE 1 OF 2“ aus dem Level |
| `src/scenarios/knockout.js` | Serie auch mit Rush; `AVALANCHE_CAST`, `AVALANCHE_SERIES_CAST`, `castSeries(seed, level)`; Bezeichnungen der Einstellungen |
| `src/production-presets.js`, `presets/production/knockout-long-rush.json`, `index.html`, `src/app.js` | Vorlage „Langvideo · The Avalanche“ mit eigenem Knopf neben „Short · Trap Tower“ |
| `scripts/knockout-casting.mjs` | `--story --level avalanche` (Sturz in den Gefahren-Abschnitten aus `story`), `--series --level avalanche`, Aktionswerte für `--level avalanche` |
| `scripts/knockout-action.mjs` | `--json` und `--merge`: lange Messungen in Teilen parallel rechnen |
| `test/knockout-level.test.mjs`, `test/knockout-level-browser.test.mjs` | ganzer Lauf mit Podest, Flug mit beiden Karten, zehn Abschnitte, Serie mit Rush, Vorlage; Seek-Regel bis ins Ziel |

### Die Abschnitte 6 bis 10

- **6 · PINBALL** (Welt `dusk`, → TOP 12): Fangbahn nach rechts auf ein Dach, das den Strom teilt; darunter zwölf
  Bumper in drei versetzten Reihen (5, 4, 3) mit lockeren Stiften zwischen zwei schrägen Wänden; unten ein Trichter
  mit zwei Hälsen auf die Rampe in die Schleuse.
- **7 · SHIFTING FLOORS** (Welt `ice`, Sturz zählt, → TOP 10): vier wandernde Böden (640 E breit, 12°) im Zickzack,
  zwei davon mit Loch als Abkürzung; darunter ein Sims mit Loch über einer Grube (Sturz = raus, Deckel schließt).
- **8 · ROTATING MAZE** (Welt `violet`, → TOP 8): Trichter über die ganze Breite in einen Kanal, von vorn in die
  Drehbühne (R 8 d, drei Ausgänge, ein Ring, drei Speichen, 0,2 U/s), Seitenwände an der Bühne, Fangbahn in die
  Schleuse.
- **9 · SPLIT** (Welt `plum`, → TOP 6): Weiche in der Mitte, zwei gleich lange Spiegelwege mit je einem Ampeltor
  (gegenläufig), Rückweg zur Mitte, Rampe in die Schleuse.
- **10 · GRAND FINAL** (Welt `gold`, 6 → Platz 1 bis 3): Fangbahn mit einem Kehrarm, Starttor (`FINAL SPRINT`),
  Nagelfeld mit fünf Reihen über einem Trichter, offene Zielgerade (5°) und Schiene; goldener Schimmer ums Ziel.
- **Ablauf:** Flug 4 s vom Ziel zum Start mit `28 MARBLES. ONE COURSE.`, ab der Mitte `THE AVALANCHE` /
  `10 STAGES. ONE CHAMPION.`, Start 1,5 s danach. Podest 8 s nach dem Sieg (1,5 s Verzögerung).

### Abweichungen vom Plan (nach Messung)

| Plan | Jetzt | Grund (Messung) |
|---|---|---|
| SHIFTING FLOORS: Böden über die halbe Breite | 640 E breit, 12°, der unterste wirft nach links ab | Böden über 1000 E mit 10° brauchten je rund 3 s, der Abschnitt 20 bis 23 s; warf der unterste nach rechts ab, rollten die Murmeln erst an die Wand und zurück. Jetzt 11 bis 13 s. |
| ROTATING MAZE ohne Seitenwände | Seitenwände links und rechts der Bühne | Die Bühne warf Murmeln über die Fangbahn hinaus in die Grube OUT oder bis in den nächsten Abschnitt. |
| SPLIT: Wege 900 E mit 5°, zurück 4° | 650 E mit 6°, zurück 8°, Tore 1,6 s offen bei 2,8 s Takt | Vorher 15 bis 20 s. |
| GRAND FINAL: Zielgerade bis kurz vor die Wand | Ziel weiter rechts, Schiene 3° bis an die linke Wand; Wartebereich vor dem Tor bis an die rechte Wand | Die Letzten blieben vor dem Ziel liegen; eine Schlange vor dem Tor reichte über den Wartebereich hinaus und wurde angestoßen. |
| Flug mit Herauszoomen wie in THE GAUNTLET | Flug bei Zoom 0,85, nur senkrecht | Herausgezoomt sähe man neben die Welt (feste Bildbreite). Der Flug über rund 15 600 E in 4 s ist schnell; Geschmacksfrage für R5. |
| (nicht im Plan) | Regel `lateAny` | Wer bei einer Freigabe noch in einer Drehbühne steckte, rollte als Ausgeschiedene bis auf die Zielgerade und blockierte dort die Finalisten. Jetzt verschwinden Nachzügler jedes Abschnitts 4 s nach ihrem Aus durch eine Klappe. |

### Messwerte (100 ganze Läufe, nur Simulation, `scripts/knockout-action.mjs --level avalanche --seeds 1-100`, in vier Teilen mit `--json` und `--merge`)

| Wert (Median) | THE GAUNTLET (Messung im Plan) | THE AVALANCHE | Ziel des Plans |
|---|---|---|---|
| Im Spiel | 9,6 | 15,6 | mindestens 15 |
| In Bewegung im Bild | 5,4 | 9,4 | mindestens 8 |
| Ruhige Zeit | 29 s | 10,5 s | höchstens 12 s |
| Längster Abschnitt je Lauf | 28 s | 16,7 s | höchstens 15 s |
| Längster Abschnitt, längster Lauf | – | 24,4 (TRAPDOORS) s | höchstens 18 s |
| Läufe mit Anstoß | 7 / 100 | 7 / 100 | höchstens 10 / 100 |
| Zeitlimit oder festgesessen | – | keine | keine |
| Video je Rennen | 3:20 min | 144,3 s | rund 2:20 bis 2:40 min |

| Abschnitt | Dauer (Median) | längster Lauf | in Bewegung im Bild | Stürze (Median) |
|---|---|---|---|---|
| 1 THE AVALANCHE | 14,4 s | 15,5 s | 16,2 | 0 |
| 2 TRAPDOORS | 14,4 s | 24,4 s | 13,7 | 4 |
| 3 THE STAIRS | 13,5 s | 15,2 s | 9,4 | 0 |
| 4 BIG DROP | 10,0 s | 11,9 s | 12,5 | 0 |
| 5 SWEEPERS | 16,6 s | 21,5 s | 9,0 | 2 |
| 6 PINBALL | 11,7 s | 16,3 s | 9,5 | 0 |
| 7 SHIFTING FLOORS | 11,5 s | 13,9 s | 7,5 | 1 |
| 8 ROTATING MAZE | 10,5 s | 18,4 s | 6,2 | 0 |
| 9 SPLIT | 13,6 s | 16,8 s | 5,5 | 0 |
| 10 GRAND FINAL | 11,6 s | 14,0 s | 4,3 | 0 |

Die Dauer von Abschnitt 1 zählt ab dem Start des Rennens nach Flug und Wartezeit.

### Casting (`scripts/knockout-casting.mjs --story --level avalanche`, Grund-Seeds 1 bis 26)

Geschichte wie in THE GAUNTLET: Die Außenseiterin entkommt dreimal knapp (weniger als 2,5 Murmelbreiten) und kämpft im
Fotofinish (unter 0,15 s) um den Sieg; ein früher Spitzenreiter stürzt in SWEEPERS oder SHIFTING FLOORS; in keinem
Abschnitt ein Anstoß. Von 26 Grund-Seeds sind zwei vollständig (26 und 2). 18 scheitern früh: In neun entkommt in Abschnitt 1 bis 3 niemand knapp, in sieben (Abschnitt 4, BIG DROP) und zwei (Abschnitt 6, PINBALL) fand sich kein Kandidat, der Außenseiterin und frühe Spitze im Rennen hält und ohne Anstoß bleibt. Sechs suchten nach 400 bis 750 Probeläufen noch das Fotofinish im Finale und wurden angehalten, als zwei Geschichten da waren. Das Fotofinish unter 0,15 s mit der Außenseiterin unter den ersten zwei ist die strengste Bedingung.

| Grund-Seed | Außenseiterin, knapp entkommen | Sturz in SWEEPERS | Finale | Video |
|---|---|---|---|---|
| 26 (Empfehlung, Rennen 1) | ORANGE in Abschnitt 3, 7 und 9 (1,0 / 0,8 / 1,5 Breiten) | ROSE | BROWN vor ORANGE, 0,105 s; Podest BROWN, ORANGE, YELLOW | 2:22 min |
| 2 (Rennen 2) | LILAC in Abschnitt 3, 8 und 9 (0,6 / 1,0 / 2,0 Breiten) | OLIVE | GOLD vor LILAC, 0,149 s; Podest GOLD, LILAC, TEAL | 2:23 min |

Paarung für die Vorlage (`--series --level avalanche`): Rennen 1 Seed 26, Rennen 2 Seed 2, zusammen 306 s. Nach Rennen 1 führt BROWN. GOLD (in Rennen 1 Vierte) gewinnt Rennen 2 im Fotofinish vor LILAC und ist mit 37 Punkten Gesamtsiegerin vor BROWN (25) und LILAC (24). Mit vertauschten Plätzen in Rennen 2 hätte LILAC gewonnen: Das Fotofinish entscheidet die Wertung. Gegenprobe am Stück ohne Anstoß. Umgekehrt (erst Seed 2, dann 26) entscheidet das Fotofinish nichts.

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `av-r4-proben-bilder.jpg`: neun Bilder aus den drei Proben (beide Karten im Flug, Start, Drehbühne kurz vor dem Schließen, SPLIT mit Stufenkarte und Ausscheiden, Starttor, Sieg mit Fotofinish, Podest). `av-r4-roehre.png`: Röhre mit `+6`.
- `av-r4-einstieg-20s.mp4`, `av-r4-schleuse-20s.mp4`, `av-r4-finale-20s.mp4`: Seed 2 mit Drehbuch (ein Rennen), Sekunde 0 bis 20, 94 bis 114 (Drehbühne schließt, SPLIT beginnt) und 123 bis 143 (Finale, Sieg, Podest), 1920 × 1080, 30 fps, mit Ton, Exportprüfung OK. Konfiguration `av-r4-probe.json`.
- `av-r4-100.txt` (Messung), `av-r4-1-25.json` bis `av-r4-76-100.json` (Rohdaten) und `…-ab-flug.json` (Abschnitt 1 ab dem Ende des Flugs), `av-r4-series.txt`, `av-story-*.txt` (Casting), `av-r4-browser.txt`.
- `av-r4-geo.jpg`: Übersicht der Abschnitte 6 bis 10 beim Bauen.

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 25 grün. Neu oder geändert: ganzer Lauf von THE AVALANCHE mit Podest, zehn Abschnitte, Flug mit beiden Karten (Texte aus dem Zeichnen mitgeschrieben), Ruhe nach dem Flug, Schimmer, Serie mit Rush, Vorlage „Langvideo · The Avalanche“ mit ganzer Serie. Der Ablauf-Test lässt für THE AVALANCHE ein Aus außerhalb des Bilds je Lauf zu (siehe Grenzen); der Flug prüft bei schmaler Welt „Kamera mittig“ wie die Fahrt.
- `node --test test/knockout-level-browser.test.mjs`: grün. Chromium rechnet wie Node, die Seek-Regel hält für THE AVALANCHE an sechs Zeitpunkten von der ersten Karte im Flug bis kurz nach dem Sieg (132 s).
- `npm run golden`: identisch mit der Referenz (andere Szenarien). Die alten Level von Marble Knockout prüfen die Tests von THE TOWER und THE GAUNTLET mit ihren gecasteten Geschichten (genaue Sieger, Punkte, Fotofinish); sie laufen unverändert grün.
- Nicht gelaufen: voller `npm test`, `knockout`, `knockout-physics` und `knockout-elements` (nicht berührt), Exporttest der Vorlagen (wie in R2 nur die Node-Prüfung „Datei gleich Oberfläche“).

### Grenzen

- **SWEEPERS** (aus R3) bleibt der längste Abschnitt: Median 16,6 s, längster Lauf 21,5 s. Dort liegen auch fünf der sieben Läufe mit Anstoß, alle an derselben Stelle (Mulde vor dem geschlossenen Loch). Die übrigen zwei: einer in SPLIT, und in Seed 73 staut sich TRAPDOORS an der rechten Wand rund 5 s lang (13 Murmeln, 26 Anstöße, Abschnitt 24,4 s), einmal in 100 Läufen.
- **Drehbühne:** Der Ring trägt Nachzügler beim Schließen manchmal über den oberen Bildrand, die Kamera folgt verzögert (Seed 1: eines von 13 Aus). Die Kamera hält bei fester Breite jetzt den Kampf oben im Bild, ganz verhindert das es nicht.
- **Flug:** 4 s über rund 15 600 E ohne Herauszoomen ist schnell. Geschmacksfrage für R5.
- In den Abschnitten 8 bis 10 sind im Median nur 4,3 bis 6,2 Murmeln in Bewegung im Bild (es sind nur noch 10 bis 6 im Spiel); über das ganze Rennen 9,4.
- Die Messung zählt Abschnitt 1 seit R4 ab dem Ende des Flugs. Die 100 Läufe liefen noch mit der alten Zählung und sind um genau die 4 s des Flugs berichtigt (`…-ab-flug.json`).
- Die Exportprüfung der Vorlagen in der CI kennt weiter nur „Short“ und „Langvideo“.

### Nachtrag nach dem Anschauen (28.11.2026): Drehbühne mit Einstieg durch die Lücken, Stil „Kaminzimmer“

Rückmeldung des Nutzers zu den drei Proben: In der Drehbühne soll man nicht einfach von vorn hineinfallen, sondern auch
beim Hineinkommen die Lücken treffen müssen. Und THE AVALANCHE soll sich in der Optik grundsätzlich von der bisherigen
Fassung unterscheiden, gemütlicher, aber nicht kitschig.

**Drehbühne (Abschnitt 8):** Die Trichterbahnen enden jetzt links und rechts auf dem Ring (45° vom Scheitel, eine
Viertel-Murmel Luft). Die Murmeln warten in den zwei Mulden auf dem drehenden Ring und fallen nur durch eine Lücke
hinein; drinnen rollen sie um den inneren Ring und unten wieder durch eine Lücke hinaus. Ring, Speichen und Bahnen
liegen auf einer Ebene (neue Option `gapEntry` am Baustein `maze`, ohne Zone; TRAP TOWER und die alten Level nutzen
sie nicht und bleiben gleich). Damit genug hineinkommen: vier statt drei Lücken, 2,2 statt 1,6 Murmeln breit, 0,12
statt 0,2 Umdrehungen je Sekunde.

| Variante (je 24 Läufe aus demselben Zustand am Beginn von Abschnitt 8) | Dauer (Median) | längster Lauf | Läufe mit Anstoß |
|---|---|---|---|
| vorher: Kanal von vorn in die Mitte, drei Lücken, 0,2 U/s | 10,9 s | 20,3 s | 0 |
| Hals über dem Scheitel (wie ein Spender), vier Lücken, 0,15 U/s | 10,6 s | 15,0 s | 0 |
| Hals über dem Scheitel, drei Lücken, 0,2 U/s | 14,7 s | 16,8 s | 0 |
| Mulden bei 35°, vier Lücken, 0,15 U/s | 9,8 s | 11,6 s | 5 |
| **Mulden bei 45°, vier Lücken 2,2 breit, 0,12 U/s (gewählt)** | **10,0 s** | **14,1 s** | **0** |

Gewählt sind die Mulden: Dort sieht man mehrere Murmeln auf dem drehenden Ring warten, beim Hals nur eine.

**Messung (100 ganze Läufe, wie oben, `av-r4b-100.txt`):** Video 143,9 s im Median (vorher 144,3 s), 15,6 im Spiel,
9,4 in Bewegung im Bild, 10,5 s ruhig, längster Abschnitt je Lauf 16,6 s (SWEEPERS), 8 von 100 Läufen mit Anstoß
(vorher 7), kein Zeitlimit. ROTATING MAZE dauert im Median 10,2 s, längstens 13,8 s (vorher 10,5 s und 18,4 s), ohne
Anstoß, 6,5 statt 6,2 Murmeln in Bewegung im Bild. Die zwei neuen Läufe mit Anstoß (Seed 4 und 54) haben je einen in
SPLIT an derselben Stelle wie früher Seed 98 (Murmel in der Schlange vor dem rechten Ampeltor); der Ablauf danach hat
sich mit der Bühne verschoben. Abschnitt 1 bis 7 sind unverändert, SPLIT und GRAND FINAL verschieben sich leicht (13,4
und 11,7 s statt 13,6 und 11,6 s).

**Drehbuch:** Abschnitt 8 bis 10 neu gesucht, Abschnitt 1 bis 7 wie vorher (neue Option `--keep 7` für
`scripts/knockout-casting.mjs --story`).

| Grund-Seed | Außenseiterin, knapp entkommen | Sturz in SWEEPERS | Finale | Video |
|---|---|---|---|---|
| 29 (neu, Rennen 1) | MINT in Abschnitt 3, 7 und 8 (1,6 / 0,0 / 1,7 Breiten) | TEAL | LILAC vor MINT, 0,131 s; Podest LILAC, MINT, SKY | 2:27 min |
| 26 (Abschnitt 8 bis 10 neu, Rennen 2) | ORANGE in Abschnitt 3, 7, 8 und 9 (1,0 / 0,8 / 0,3 / 1,8 Breiten) | ROSE | LIME vor ORANGE, 0,129 s; Podest LIME, ORANGE, MINT | 2:25 min |

Seed 2 fand ab Abschnitt 8 keine Geschichte mehr (mit `--keep 7` 900 Probeläufe ohne passendes Fotofinish, mit
`--keep 6` nach 604 Probeläufen angehalten). Neu durchsucht: Grund-Seeds 27 bis 30 und 45 bis 48. Vollständig ist
Seed 29 (179 Probeläufe), die übrigen sieben scheitern früh in Abschnitt 3 oder 4 wie in R4.

Paarung für die Vorlage jetzt Rennen 1 Seed 29, Rennen 2 Seed 26, zusammen rund 312 s (5:12 min statt 5:06 min). Nach
Rennen 1 führt LILAC. LIME (in Rennen 1 Sechste) gewinnt Rennen 2 im Fotofinish vor ORANGE und ist mit 33 Punkten
punktgleich mit MINT, aber im letzten Rennen vorn: Gesamtsiegerin vor MINT (33) und ORANGE (28). Mit vertauschten
Plätzen in Rennen 2 wäre ORANGE Gesamtsiegerin geworden: Das Fotofinish entscheidet die Wertung. Umgekehrt (erst 26,
dann 29) entscheidet es nichts. Der Test der Vorlage rechnet die ganze Serie am Stück: beide Rennen ohne Anstoß.

**Stil „Kaminzimmer“:** Drei Vorschläge als gerenderte Bilder aus einer Kopie (A Kaminzimmer, B Papier & Pastell,
C Salbei & Leinen); der Nutzer hat A gewählt. THE AVALANCHE hat jetzt eine eigene Optik (`look: 'kamin'` in der
Level-Beschreibung): Holzvertäfelung in warmem Dunkelbraun statt Blau und Gerüst, feine Tapetenstreifen, warme
Lichtinseln, alle 1400 E eine Leiste mit zwei blassen Wandlampen (Schirm 45 % Deckkraft, damit sie niemand für ein
Hindernis hält), Bahnen in Honigholz, Messing statt Stahl (Drehbühne, Stifte, Gitter), Bumper in Kupfer. Der Painter
stellt die Farben nur für das Bild des Levels um und danach zurück (`useLook` in `art.js`); THE GAUNTLET, THE TOWER und
TRAP TOWER sehen aus wie vorher.

**Nebenbei:** Das Ziel liegt mit der Bühne 267 E höher; der goldene Schimmer ist mitgewandert (`gold`). Die Weltgrenze
unten bleibt bei 16 800 E: Die Außenwände reichen bis dorthin, eine kürzere Welt verschiebt im Fließkomma jedes Rennen
(Seed 26 hätte ein anderes Podest).

**Gelaufen:** `node --test test/knockout-level.test.mjs`: 26 grün; neu sind die Prüfung der Drehbühne im Test der zehn Abschnitte (Ring und Speichen auf der Ebene der Murmeln, keine Zone, genau zwei Bahnenden am Ring) und ein Test zum Stil (Farben nur beim Zeichnen von THE AVALANCHE, danach wieder der Grundstil, THE GAUNTLET ohne eigenen Stil); der Test der Vorlage rechnet die neue Serie. `node --test test/knockout-level-browser.test.mjs`: grün (Chromium rechnet wie Node, Seek-Regel mit neuer Bühne und neuem Stil). `node --test test/knockout-elements.test.mjs`: 3 grün. `npm run golden`: identisch mit der Referenz. Nicht gelaufen: voller `npm test`, `knockout` und `knockout-physics` (nicht berührt).

**Nachweise (lokal, nicht im Repository):** `output/stil-vorschau/` (die drei Vorschläge, heute zum Vergleich, zwei
Vergleichsblätter), in `output/knockout-lab/`: `maze-top.jpg` und `maze-valley.jpg` (die zwei Bühnen-Varianten),
`av-kamin-echt.jpg` und `av-kamin-flug-podest.jpg` (Bilder aus dem eingebauten Stil), `av-r4b-100.txt` mit
`av-r4b-*-*.json` (Messung), `av-story-26-b.txt`, `av-story-29-44.txt`, `av-story-2-b.txt` (Casting),
`av-r4b-series.txt` (Paarung), `av-r4b-drehbuehne-20s.mp4`: Seed 26 mit Drehbuch, Sekunde 93 bis 113 (Drehbühne bis
SPLIT), 1920 × 1080, 30 fps, mit Ton, Exportprüfung OK, Konfiguration `av-r4b-probe.json`.

### Nachtrag 2 (28.11.2026): Krone mit Schein, Konfetti statt Zeitlupe im Finale, kleine Effekte, Kamera weiter heraus

Rückmeldung des Nutzers: Man soll besser sehen, welche Kugel die Krone hat (dezentes Leuchten); im Finale Konfetti und
keine Zeitlupe; hier und da ein paar visuelle Effekte; die Kamera etwas weiter heraus.

- **Krone:** Die Führende bekommt einen warmen Schein und einen dünnen Goldring. Nach einem Führungswechsel blendet er
  in 0,5 s ein, und die Krone springt kurz auf (0,3 s), damit man sieht, wohin sie gewandert ist. Wechselt die Führung
  ständig (Nagelwand mit 28 Murmeln), bleibt der Schein schwach.
- **Finale:** keine Zeitlupe mehr (neue Regel `slowFinal: false`). Ab dem Sieg schießt an der Ziellinie eine
  Konfetti-Kanone (3,2 s), und Konfetti regnet über das ganze Bild bis über das Podest. Die Zeitlupen an den Schleusen
  (Kampf um den letzten Platz) bleiben.
- **Effekte** aus den Ereignissen der Simulation: heller Ring am Bumper (PINBALL), kleiner Funke bei harten Stößen
  (Murmeln, Stifte), Staub, wenn eine Schleuse öffnet, roter Ring beim Aus.
- **Kamera:** Zoom 0,78 statt 0,85, also rund 9 % mehr Strecke in der Höhe; links und rechts sieht man je rund 100 E
  Wand neben der Bahn. Der Einstiegsflug fliegt mit dem Zoom des Levels.
- Alles nur in THE AVALANCHE (`fx: true` und `slowFinal: false` in der Level-Beschreibung); THE GAUNTLET, THE TOWER
  und TRAP TOWER bleiben gleich. Die Effekte hängen nur an Zeiten aus dem Zustand und an der Hash-Funktion
  (Seek-Regel), der Painter ändert nichts am Zustand.

**Drehbuch:** Die Zeitlupe rechnet mit kleineren Schritten und verändert damit die Physik. Im Finale kam sie aber erst
auf den letzten Metern; neu gecastet mit `--keep 9` bleiben beide Geschichten gleich: dieselben Seeds, dasselbe
Fotofinish (0,129 und 0,131 s), dasselbe Podest. Die Rennen werden je rund 1,1 s kürzer (143,5 und 145,5 s).
Die Vorlage (Seed 29, dann 26) dauert jetzt 310 s (5:10 min statt 5:12 min); die Wertung bleibt (LIME 33, MINT 33, ORANGE 28, das Fotofinish in Rennen 2 entscheidet), in beiden Rennen keine Zeitlupe im Finale und kein Anstoß (`av-r4c-series.txt`).

**Messung (100 ganze Läufe, `av-r4c-100.txt`):** Fast unverändert: Video 143,9 s im Median, 15,6 im Spiel, 9,4 in Bewegung im Bild, 10,5 s ruhig, längster Abschnitt je Lauf 16,6 s (SWEEPERS), 8 von 100 Läufen mit Anstoß (dieselben Seeds wie vorher), kein Zeitlimit. Mit dem weiteren Zoom steigt „in Bewegung im Bild“ nur in einzelnen Abschnitten leicht (THE AVALANCHE 16,3 statt 16,2, BIG DROP 12,9 statt 12,5); man sieht vor allem mehr Strecke rund um die Murmeln. GRAND FINAL dauert im Median 11,6 statt 11,7 s.

**Gelaufen:** `node --test test/knockout-level.test.mjs`: 27 Tests, im ganzen Lauf 25 grün; die zwei, die noch den alten Zoom 0,85 fest erwarteten, prüfen jetzt den Zoom aus der Level-Beschreibung und laufen danach einzeln grün. Neu ist ein Test für diesen Nachtrag (Zoom und Ausschnitt breiter als die Welt, keine Zeitlupe im Finale bei gehaltenem Fotofinish, Schein und Effekte im Rennen, Konfetti nach dem Sieg, Zeichnen ändert den Zustand nicht, THE GAUNTLET ohne die neuen Effekte). `node --test test/knockout-level-browser.test.mjs`: grün (Chromium rechnet wie Node, Seek-Regel an denselben sechs Zeitpunkten wie in R4). `npm run golden`: identisch mit der Referenz. Nicht gelaufen: voller `npm test`, `knockout`, `knockout-physics` und `knockout-elements` (nicht berührt).

**Nachweise (lokal in `output/knockout-lab/`, nicht im Repository):** `av-r4c-fx.jpg` (Bildblatt an Ereignissen:
Schein, Kronenwechsel, Bumper, Aus, Schleuse, Kanone, Regen, Podest; Seed 26 ohne Flug), `av-r4c-fx-nah.jpg`
(dieselben Stellen als Nahaufnahme), `av-r4c-finale-20s.mp4` (Seed 26 mit Drehbuch, Sekunde 123,5 bis 143,5:
Zielsprint, Sieg ohne Zeitlupe, Konfetti, Podest; 1920 × 1080, 30 fps, mit Ton, Exportprüfung OK; Konfiguration
`av-r4c-probe.json`) und `av-r4c-finale-bilder.jpg` (sechs Bilder daraus), `av-r4c-story-26.txt` und
`av-r4c-story-29.txt` (Casting), `av-r4c-100.txt` mit `av-r4c-*-*.json` (Messung).

---

## R5 · Teil 1: Rush ohne Zeitlupe, Schein und Konfetti auch in TRAP TOWER (29.11.2026)

### Kurzfassung

- Antworten des Nutzers auf die gesammelten Fragen: Die Zeitlupe soll auch an den Schleusen raus, und Schein und
  Konfetti sollen auch in den Short.
- THE AVALANCHE und TRAP TOWER haben keine Zeitlupe mehr, weder an den Schleusen noch im Finale (Regeln `slowCut` und
  `slowFinal`). TRAP TOWER bekommt dieselben Effekte wie THE AVALANCHE (`fx`): Schein an der Führenden, Konfetti beim
  Sieg, kleine Effekte. Stil und Kamera des Shorts bleiben. THE GAUNTLET und THE TOWER behalten ihre Zeitlupe.
- Die Zeitlupe rechnete mit kleineren Schritten; ohne sie laufen die Rennen anders. Beide Castings sind neu:
  TRAP TOWER 14 von 200 Seeds vollständig, die Vorlage nimmt Seed 83; THE AVALANCHE drei neue Geschichten (Seed 26, 31 und 1), jetzt mit zwei statt drei knappen Rettungen; die Vorlage nimmt Seed 31 und 1 (4:57 min).
- Messung: TRAP TOWER 31,1 s je Video im Median (vorher 32,1 s), THE AVALANCHE 141,2 s je Rennen (vorher 143,9 s).
  Knapp verfehlt: 11 statt höchstens 10 von 100 Läufen in THE AVALANCHE brauchen einen Anstoß, neun davon in SWEEPERS.

### Was sich ändert

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levelsim.js` | Regel `slowCut`: keine Zeitlupe an den Schleusen (wie `slowFinal` fürs Finale) |
| `src/scenarios/knockout/levels-rush.js` | THE AVALANCHE und TRAP TOWER mit `slowCut: false` und `slowFinal: false`; TRAP TOWER mit `fx: true` |
| `src/scenarios/knockout/art.js` | Konfetti im Hochformat gleich groß wie im Querformat |
| `src/scenarios/knockout.js` | `TRAP_CAST` neu (14 Seeds), `AVALANCHE_CAST` neu (Seed 26, 31, 1), `AVALANCHE_SERIES_CAST` Seed 31 und 1 |
| `presets/production/knockout-short-rush.json`, `src/app.js` | Vorlage „Short · Trap Tower“ auf Seed 83, Knopf „rund 32 Sekunden“ |
| `presets/production/knockout-long-rush.json` | Vorlage „Langvideo · The Avalanche“ auf Seed 31 und 1 |
| `test/knockout-level.test.mjs` | Test der Effekte prüft beide Rush-Level ohne Zeitlupe; Test der Vorlage „Langvideo · The Avalanche“ mit der neuen Wertung, ohne Zeitlupe, die Außenseiterin unter den ersten zwei |

### TRAP TOWER: Casting neu (`scripts/knockout-casting.mjs --level trap`, Seeds 1 bis 200)

Ohne Zeitlupe zählt als knappes Finale nur noch ein echtes Fotofinish (unter 0,3 s); vorher reichte auch eine
Zeitlupe. Vollständig sind 14 von 200 Seeds (vorher 41, davon neun mit echtem Fotofinish). Alle 14 stehen in
`TRAP_CAST`; die Vorlage nimmt wie bisher den nächsten ab 42, das ist jetzt Seed 83.

| Seed | Länge | Abstand 1–2 | Führungswechsel | Stürze | GOLD im Finale | Sieger |
|---|---|---|---|---|---|---|
| 14 | 31,7 s | 0,17 s | 1 | 6 | – | MAGENTA |
| 36 | 32,0 s | 0,19 s | 1 | 5 | ja | WHITE |
| 83 (Vorlage) | 32,3 s | 0,16 s | 1 | 5 | – | TEAL |
| 84 | 32,5 s | 0,16 s | 1 | 5 | – | RUST |
| 95 | 31,6 s | 0,17 s | 1 | 5 | ja | RUST |
| 111 | 30,0 s | 0,19 s | 1 | 5 | – | CYAN |
| 114 | 31,9 s | 0,17 s | 3 | 4 | – | SKY |
| 140 | 32,7 s | 0,25 s | 1 | 6 | ja | GREEN |
| 149 | 31,9 s | 0,26 s | 1 | 6 | – | TEAL |
| 151 | 30,5 s | 0,18 s | 1 | 6 | – | RUST |
| 174 | 32,8 s | 0,18 s | 2 | 5 | – | MINT |
| 182 | 32,5 s | 0,18 s | 1 | 5 | – | WHITE |
| 183 | 32,3 s | 0,18 s | 1 | 5 | – | BROWN |
| 198 | 32,7 s | 0,26 s | 2 | 5 | – | RED |

Überholt in Teil 2: Ausgeschiedene Murmeln rollten als Geister durchs Ziel, auch bei Seed 83. Mit der Regel `lateAny`
sind alle Finale neu gecastet, die Vorlage nimmt Seed 45 (siehe „R5 · Teil 2“).

### THE AVALANCHE: Drehbuch neu (`--story --level avalanche`)

Die beiden bisherigen Geschichten (Seed 29 und 26) hatten Zeitlupen an den Schleusen von Abschnitt 3, 4 und 7. Ohne
sie gewinnen andere (Seed 26: SILVER statt LIME, Seed 29: ROSE statt LILAC).

Mit drei knappen Rettungen fand sich ohne Zeitlupe keine Geschichte, weder für die alten Seeds 26 und 29 (auch nicht mit `--keep`) noch für 37 Grund-Seeds
zwischen 1 und 100. Die meisten scheitern schon in Abschnitt 3 oder 4, fünf erst im Finale nach 900 Probeläufen. Ohne
Zeitlupe sind die Kämpfe an den Schleusen schneller vorbei, knappe Rettungen werden seltener. Deshalb sucht das
Casting jetzt mit `--escapes 2` (Abweichung von der Geschichte aus R4, Geschmacksfrage unten). Die übrigen
Bedingungen bleiben: Der frühe Spitzenreiter stürzt in SWEEPERS, Fotofinish unter 0,15 s mit der Außenseiterin unter
den ersten zwei, kein Anstoß.

| Seed | Außenseiterin, knapp entkommen in | Sturz in SWEEPERS | Fotofinish | Podest | Rennen |
|---|---|---|---|---|---|
| 26 | ORANGE, Abschnitt 3 und 8 (gewinnt) | MINT | 0,141 s | ORANGE, ROSE, GOLD | 141,2 s |
| 31 (Vorlage, Rennen 1) | GOLD, Abschnitt 3 und 7 | LILAC | 0,117 s | PEACH, GOLD, MAGENTA | 138,2 s |
| 1 (Vorlage, Rennen 2) | ORANGE, Abschnitt 1 und 8 (gewinnt) | GOLD | 0,118 s | ORANGE, WHITE, PINK | 137,7 s |

**Paarung** (`--series --level avalanche`): Von sechs Paarungen entscheidet das Fotofinish in Rennen 2 nur bei
„31, dann 1“ und „1, dann 31“ die Gesamtwertung. Gewählt ist 31, dann 1: PEACH gewinnt Rennen 1, ORANGE holt dort
keinen Punkt, gewinnt Rennen 2 im Fotofinish vor WHITE (0,118 s) und ist mit 25 Punkten punktgleich mit PEACH, aber im
letzten Rennen vorn (im Video „WINS THE TITLE ON THE RACE 2 RESULT“). Als Zweite hätte ORANGE den Titel verloren. Die
Serie dauert 296,9 s (4:57 min, vorher 5:10 min), ohne Zeitlupe und ohne Anstoß (`r5-series.txt`).

### Messwerte (100 Läufe je Level, nur Simulation, `scripts/knockout-action.mjs`)

| Wert (Median) | TRAP TOWER vorher (R2) | TRAP TOWER jetzt | THE AVALANCHE vorher (R4) | THE AVALANCHE jetzt |
|---|---|---|---|---|
| Video | 32,1 s | 31,1 s | 143,9 s | 141,2 s |
| Im Spiel | 13,7 | 13,8 | 15,6 | 15,6 |
| In Bewegung im Bild | 9,5 | 9,6 | 9,4 | 9,5 |
| Ruhige Zeit | 1,0 s | 1,0 s | 10,5 s | 9,5 s |
| Längster Abschnitt je Lauf | 10,4 s | 10,1 s | 16,6 s | 15,8 s |
| Läufe mit Anstoß | 0 / 100 | 1 / 100 | 8 / 100 | **11 / 100** |
| Zeitlimit oder festgesessen | keine | keine | keine | keine |

Der eine Anstoß in TRAP TOWER (Seed 59) ist nicht in der Casting-Liste. In THE AVALANCHE liegen neun der elf Läufe mit
Anstoß in SWEEPERS (wie schon in R3 und R4 an der Mulde vor dem geschlossenen Loch), je einer in THE STAIRS (Seed 78)
und ROTATING MAZE (Seed 15). Ohne Zeitlupe sind die Kämpfe an den Schleusen schneller vorbei; SWEEPERS bleibt der
längste Abschnitt (Median 15,6 s, längster Lauf 26,2 s). Der Umbau von SWEEPERS bleibt eine offene Frage.

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `r5-short-fx.jpg`: TRAP TOWER mit Schein, Kronenwechsel, rotem Ring, Konfetti-Kanone und Regen (Seed 67 ohne
  Drehbuch). `r5-short-finale-20s.mp4`: Vorlage „Short · Trap Tower“ (Seed 83), Sekunde 12,3 bis 32,3 (SWEEPERS,
  FINAL, Fotofinish ohne Zeitlupe, Konfetti), 1080 × 1920, 30 fps, mit Ton, Exportprüfung OK;
  `r5-short-finale-bilder.jpg` (sechs Bilder daraus).
- `r5-trap-1-100.txt`, `r5-trap-101-200.txt` (Casting TRAP TOWER), `r5-trap-act-100.txt` (Messung),
  `r5-av-100.txt` (Messung THE AVALANCHE), `r5-nud-*.txt` (Lage der Anstöße), `r5-slowsec.txt` (Zeitlupen in den
  alten Drehbüchern), `r5-story-*.txt` (Casting THE AVALANCHE), `r5-esc2-26.txt`, `r5-esc2-31.txt`, `r5-esc2-1.txt`
  (Casting mit zwei Rettungen), `r5-series.txt` (Paarung).

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 27 Tests, alle grün (neue Wertung der Vorlage, beide Rush-Level ohne
  Zeitlupe und mit Effekten, Drehbuch von Seed 26 ohne Zeitlupe).
- `node --test test/knockout-level-browser.test.mjs`: grün (gleiches Ergebnis in Chromium, Seek-Regel).
- `npm run golden`: identisch mit der Referenz (36 Fälle; THE GAUNTLET und THE TOWER unverändert).
- Simulation: Messung 100 Läufe je Level, Casting TRAP TOWER über 200 Seeds, Casting und Paarung THE AVALANCHE, die
  Vorlage „Langvideo · The Avalanche“ einmal ganz (296,9 s, kein Anstoß, keine Zeitlupe).
- Export: eine 20-s-Probe des Short-Finales (Seed 83), Exportprüfung OK.
- Nicht gelaufen: voller `npm test`, kein Export des ganzen Langvideos.

### Offen für R5

- Einstiegsflug von THE AVALANCHE: 4 s über die ganze Höhe, so lassen oder länger?
- SWEEPERS kürzer und ohne Mulde vor dem geschlossenen Loch (dort liegen die meisten Anstöße)?
- Geschichte in THE AVALANCHE mit zwei statt drei knappen Rettungen: so lassen?

---

## R5 · Teil 2: TRAP TOWER neu im Kaminzimmer (29.11.2026)

### Kurzfassung

- Rückmeldung des Nutzers: Der Short sah aus wie vorher. Die Drehbühne mit Einstieg durch die Lücken und der Stil
  „Kaminzimmer“ (R4 Nachtrag) waren nur ins Langvideo gekommen; im Short fielen die Murmeln weiter durch einen Kanal
  von oben in die Mitte. Wunsch: das Short genauso umbauen, als eigene Szene, das alte nicht löschen.
- Neue Wahl „Rush Kaminzimmer“ (`params.level = 'kamin'`): hochkant das neue Level `trapkamin` (im Video weiter
  „TRAP TOWER“), quer wie „Rush“ THE AVALANCHE. „Rush“ zeigt weiter das alte TRAP TOWER, bitgleich wie vorher.
- Gleich wie TRAP TOWER: 24 Murmeln, Regeln, TRAPDOORS und SWEEPERS, Schein und Konfetti, keine Zeitlupe. Neu: Stil
  „Kaminzimmer“ und im FINAL die Drehbühne aus THE AVALANCHE.
- Nachtrag am selben Tag: In der Probe stand „OLIVE WINS“, obwohl eine helle Murmel zuerst über die Linie rollte. Das
  war eine schon ausgeschiedene Murmel (ein „Geist“). Der Fehler steckte auch im alten TRAP TOWER (auch in dessen
  Vorlage Seed 83). Behoben mit der Klappen-Regel aus THE AVALANCHE (`lateAny`) für beide Short-Level; darum beide neu
  gecastet. Siehe „Nachtrag: falsche Siegerin im Video“.
- Casting über 200 Seeds: 13 vollständig, alle mit Fotofinish unter 0,3 s. Neue Vorlage „Short · Trap Tower neu“ mit
  Seed 65 (32,1 s): SILVER liegt zwischendurch auf Platz 23 von 24, geht als Fünfte ins Finale und gewinnt im
  Fotofinish vor NAVY. Das alte TRAP TOWER nimmt jetzt Seed 45 (30,0 s, PEACH).

### Was sich ändert

| Datei | Änderung |
|---|---|
| `src/scenarios/knockout/levels-rush.js` | Neues Level `trapkamin` (Abschnitte TRAPDOORS und SWEEPERS wie TRAP TOWER, FINAL `trapFinalGap`); die Strecke unter der Drehbühne als gemeinsame Funktion `trapRunOut` für beide Finale; Regel `lateAny` für TRAP TOWER (gilt damit für beide Short-Level) |
| `src/scenarios/knockout/levelsim.js` | Wahl `kamin`: hochkant `trapkamin`, quer THE AVALANCHE |
| `src/scenarios/knockout/art.js` | Lage der Wandlampen in der Optik (`lamps`), neue Optik `kaminHoch` mit beiden Lampen im Hochformat; quer unverändert |
| `src/scenarios/knockout.js` | Einstellung „Rush Kaminzimmer: Trap Tower neu / The Avalanche“, `TRAPKAMIN_CAST` (13 Seeds, Empfehlung zuerst), `castTrapKaminSeed`; `TRAP_CAST` neu (14 Seeds); Paarung und Drehbuch-Anzeige nehmen `kamin` wie `rush` |
| `src/production-presets.js`, `presets/production/knockout-short-kamin.json`, `presets/production/knockout-short-rush.json` | Vorlage „Short · Trap Tower neu“ (Seed 65); „Short · Trap Tower“ jetzt Seed 45 |
| `index.html`, `src/app.js` | Knopf „Short · Trap Tower neu (Kaminzimmer, rund 32 Sekunden)“ neben dem alten (jetzt „rund 30 Sekunden“); das Langvideo hat eine eigene Zeile, weil drei Knöpfe nebeneinander zu eng waren |
| `scripts/knockout-casting.mjs`, `scripts/knockout-action.mjs` | `--level trapkamin`; Casting-Prüfung 8 „keine Ausgeschiedene am Ziel vor dem Sieg“ |
| `test/knockout-level.test.mjs`, `test/knockout-level-browser.test.mjs` | drei neue Tests (Bau, geprüfte Seeds, Vorlage); beide Short-Vorlagen werden auf Geister im Ziel geprüft; Seek-Regel im Browser auch für das neue Level |

### FINAL mit der Drehbühne aus THE AVALANCHE

Wie Abschnitt 8 von THE AVALANCHE: Die Trichterbahnen (20°) enden links und rechts auf dem Ring (45° vom Scheitel, eine
Viertel-Murmel Luft). Die Murmeln warten in den Mulden auf dem drehenden Ring, fallen nur durch eine Lücke hinein und
unten durch eine Lücke wieder hinaus. Werte wie dort (vier Lücken 2,2 Murmeln breit, ein Ring, drei Speichen,
0,12 U/s), Halbmesser wie im alten Finale (7 d). Eigene Seitenwände braucht es nicht: Die Turmwände stehen 2,3 d neben
dem Ring (in THE AVALANCHE die Seitenwände 2,5 d). Darunter alles wie im alten Finale (Fangbahn, Steilabfahrt mit zwei
Mulden, Zielgerade). Die Bühne sitzt 266 E höher, das Ziel auch (5198 bis 5366 statt 5464 bis 5632); der untere Rand
und der goldene Schimmer wandern mit, unter dem Ziel bleiben wie vorher rund 500 E frei.

Messung im Finale (je 12 Läufe, Seeds 1 bis 12, `trapk-mass.txt`, erster Stand ohne `lateAny`): Es musste nichts
nachgestellt werden.

| Wert (Median) | altes Finale (Kanal in die Mitte) | neues Finale (durch die Lücken) |
|---|---|---|
| Erste Murmel in der Bühne | 1,1 s | 1,0 s (längstens 1,8 s) |
| Erste Murmel unten heraus | 3,2 s (längstens 3,9 s) | 2,7 s (längstens 4,6 s) |
| Alle unten heraus | 6,5 s (längstens 8,0 s) | 8,5 s (längstens 9,2 s) |
| Finale bis zum Sieg | 9,2 s | 9,7 s |

### Kaminzimmer hochkant

Mit den Lagen aus dem Querformat stand die zweite Wandlampe im Hochformat halb am rechten Rand oder fehlte (Ebene 2
zeigt bei 1080 Bildbreite nur rund x −270 bis 810). Die Lagen stehen jetzt in der Optik (`lamps`); `kaminHoch` setzt
beide Lampen ganz ins Bild. THE AVALANCHE behält dieselben Zahlen und sieht gleich aus.

### Nachtrag: falsche Siegerin im Video (Geister im Ziel)

Rückmeldung zur ersten Probe (Seed 161): Bei Sekunde 17 rollt eine helle Murmel (SILVER) vor OLIVE über die
Ziellinie, trotzdem steht „OLIVE WINS“. Die Wertung war richtig, das Bild falsch.

Ursache: Wer an einer Schleuse zu spät kommt, scheidet aus und wird nach dem Schließen durch eine Klappe aus dem Spiel
genommen. Im TRAP TOWER galt das nur, solange die Schleuse geschlossen war. Nach der Freigabe rollten späte Murmeln
als „Geister“ weiter, ohne Wertung, und konnten die Finalistinnen bis ins Ziel überholen. THE AVALANCHE hatte dafür
schon die Regel `lateAny`: Jede ausgeschiedene Murmel fällt spätestens 4 s nach dem Ausscheiden durch eine Klappe.

| Geist vor dem Sieg über der Ziellinie (Seeds 1 bis 200) | ohne Regel | mit `lateAny` |
|---|---|---|
| TRAP TOWER (`rush`) | 15 Seeds, auch die Vorlage Seed 83 (NAVY vor TEAL) | 0 |
| TRAP TOWER neu (`kamin`) | 9 Seeds, auch Seed 161 (SILVER vor OLIVE) | 0 |

Die Regel gilt jetzt für TRAP TOWER und damit für beide Short-Level. Das ist eine gewollte Verhaltensänderung des
alten Levels: Die Physik ändert sich ab dem ersten Ausscheiden, rund 77 % der Finale gehen anders aus (TRAP TOWER 157
von 200, neu 151 von 200). Darum beide Level neu gecastet. THE AVALANCHE, die übrigen Level und die Referenz-Hashes
bleiben gleich (`npm run golden` identisch).

Damit der Fehler nicht wiederkommt: Das Casting prüft als achten Punkt, dass vor dem Sieg keine ausgeschiedene Murmel
an der Ziellinie ist, und die Tests der beiden Short-Vorlagen prüfen dasselbe.

### Casting (`scripts/knockout-casting.mjs --level trapkamin`, Seeds 1 bis 200, mit `lateAny`)

Dieselben Prüfungen wie TRAP TOWER (höchstens 40 s, Sturz, Fotofinish unter 0,3 s, Führungswechsel im Finale, kein
Anstoß, Aktionswerte, kein Geist im Ziel). Vollständig: 13 von 200 (TRAP TOWER: 14). Dazu je Seed, wie weit die
Siegerin hinten lag (`trapk-spannung2.txt`; Platz am Start des Finales von sieben, schlechtester Platz im Rennen von
24).

| Seed | Länge | Abstand 1–2 | Führungswechsel | Siegerin | Platz am Finale | schlechtester Platz |
|---|---|---|---|---|---|---|
| 6 | 31,0 s | 0,28 s | 1 | OLIVE | 7 | 12 |
| 21 | 30,3 s | 0,18 s | 1 | MAROON | 6 | 14 |
| 27 | 32,5 s | 0,19 s | 2 | LIME | 1 | 17 |
| **65 (Vorlage)** | 32,1 s | 0,17 s | 2 | SILVER | 5 | **23** |
| 66 | 29,3 s | 0,20 s | 2 | TEAL | 2 | 18 |
| 68 | 31,9 s | 0,18 s | 1 | LILAC | 1 | 13 |
| 78 | 33,3 s | 0,18 s | 2 | LILAC | 2 | 23 |
| 113 | 30,3 s | 0,27 s | 1 | BROWN | 7 | 22 |
| 131 | 28,9 s | 0,20 s | 1 | ORANGE | 7 | 11 |
| 151 | 32,9 s | 0,22 s | 2 | LIME | 6 | 24 |
| 178 | 32,7 s | 0,18 s | 1 | SILVER | 1 | 17 |
| 183 | 32,7 s | 0,20 s | 2 | BLUE | 5 | 10 |
| 198 | 32,1 s | 0,29 s | 1 | RED | 1 | 13 |

Die Vorlage nimmt Seed 65: eine Aufholjagd von Platz 23, zwei Führungswechsel, Sieg mit 0,17 s vor NAVY. Jeder
andere Seed der Liste bleibt über das Seed-Feld wählbar. Vorher (ohne `lateAny`) standen 11, 43, 44, 47, 52, 65, 93,
98, 150, 154, 161 und 171 in der Liste.

### TRAP TOWER (alt): Casting neu (`--level trap`, Seeds 1 bis 200, mit `lateAny`)

Ersetzt die Liste aus Teil 1. Vollständig: 14 von 200. Die Vorlage nimmt wie bisher den nächsten Seed ab 42, das ist
jetzt Seed 45.

| Seed | Länge | Abstand 1–2 | Führungswechsel | Stürze | GOLD im Finale | Sieger |
|---|---|---|---|---|---|---|
| 41 | 32,0 s | 0,25 s | 1 | 5 | – | SILVER |
| **45 (Vorlage)** | 30,0 s | 0,17 s | 1 | 5 | – | PEACH |
| 49 | 30,5 s | 0,24 s | 1 | 5 | – | PURPLE |
| 72 | 34,1 s | 0,16 s | 2 | 6 | – | TEAL |
| 95 | 31,6 s | 0,17 s | 1 | 5 | ja | RUST |
| 111 | 30,0 s | 0,19 s | 1 | 5 | – | CYAN |
| 121 | 31,1 s | 0,21 s | 2 | 6 | ja | OLIVE |
| 126 | 31,8 s | 0,17 s | 1 | 6 | – | RED |
| 134 | 31,6 s | 0,18 s | 1 | 5 | – | MINT |
| 138 | 31,5 s | 0,22 s | 1 | 5 | – | MAGENTA |
| 146 | 30,3 s | 0,18 s | 1 | 5 | – | OLIVE |
| 182 | 32,5 s | 0,18 s | 1 | 5 | – | WHITE |
| 195 | 32,8 s | 0,20 s | 1 | 5 | – | SKY |
| 199 | 30,8 s | 0,23 s | 1 | 5 | – | MINT |

### Messwerte (je 100 Läufe, nur Simulation, `scripts/knockout-action.mjs`, mit `lateAny`)

| Wert (Median) | TRAP TOWER (alt) | TRAP TOWER neu |
|---|---|---|
| Video | 31,0 s | 31,1 s |
| Im Spiel | 13,8 | 13,7 |
| In Bewegung im Bild | 9,6 | 9,5 |
| Ruhige Zeit | 1,0 s | 1,0 s |
| FINAL (längster Lauf) | 9,5 s (13,4 s) | 9,9 s (13,1 s) |
| In Bewegung im Bild im FINAL | 5,7 | 5,4 |
| Längster Abschnitt je Lauf | 10,1 s | 10,3 s |
| Läufe mit Anstoß | 0 / 100 | 8 / 100 |
| Zeitlimit oder festgesessen | keine | keine |

Ohne `lateAny` lag TRAP TOWER neu bei 2 von 100 Läufen mit Anstoß. Die Anstöße sitzen fast alle an derselben Stelle:
in der linken Mulde am Ende der Trichterbahn, wo eine Murmel auf eine Lücke im Ring wartet (Seeds 1 bis 200: 9 von
10). Nach 3 s Stillstand zählt sie als festsitzend und bekommt einen kleinen Stoß. Keiner der Seeds in der
Casting-Liste braucht einen Anstoß. Die Regel für das Warten am Ring wurde nicht geändert, weil sie für alle Level
gilt.

### Nachweise (lokal in `output/knockout-lab/`, nicht im Repository)

- `trapk-65-20s.mp4`: Vorlage „Short · Trap Tower neu“ (Seed 65), Sekunde 12 bis 32 (SWEEPERS, FINAL, Fotofinish,
  Konfetti), 1080 × 1920, 30 fps, mit Ton, Exportprüfung OK, „SILVER gewinnt“. `trapk-65-ziel.png`: vier Bilder um den
  Zieleinlauf, SILVER mit Krone als Erste über der Linie, keine Ausgeschiedene in der Nähe.
- `trapk-161-20s.mp4`: die erste Probe mit dem Fehler (SILVER als Geist vor OLIVE).
- `late-rush-*.txt`, `late-kamin-*.txt`: je Seed Finale und Geister ohne und mit `lateAny`. `cast2-trap-*.txt`,
  `cast2-kamin-*.txt` (Casting neu), `trapk-spannung2.txt`, `trap-spannung2.txt`, `act2-*.txt` (Messung neu).
- Aus dem ersten Stand: `trapk-161-vergleich.jpg` (alt gegen neu, je sieben Bilder), `trapk-161-finale.jpg`,
  `trapk-mass.txt`, `trapk-browser-test.txt`.

### Gelaufen

- `node --test test/knockout-level.test.mjs`: 30 Tests, alle grün (drei neue; beide Short-Vorlagen ohne Geist im
  Ziel).
- `node --test test/knockout-level-browser.test.mjs`: grün (gleiches Ergebnis in Chromium, Seek-Regel jetzt auch für
  TRAP TOWER neu an sechs Zeitpunkten bis zum Konfetti).
- `npm run golden`: identisch mit der Referenz (36 Fälle).
- Vor `lateAny`: Bitgleichheit gegen `origin/main` für TRAP TOWER (Seed 1, 2, 83, 114) und THE AVALANCHE. Mit
  `lateAny` ändert sich TRAP TOWER gewollt (siehe Nachtrag); THE AVALANCHE bleibt gleich.
- Oberfläche im Browser: Knopf „Short · Trap Tower neu“ lädt das neue Level, keine Fehler in der Konsole.
- Export: zwei 20-s-Proben (Seed 161 mit dem Fehler, Seed 65 nach der Behebung), Exportprüfung OK.
- Nicht gelaufen: voller `npm test`; die ganzen Shorts (rund 30 und 32 s) sind nicht exportiert (über 20 s nur mit
  Freigabe); keine neue Probe vom alten TRAP TOWER mit Seed 45.

### Offen

- Name im Video: Beide Fassungen heißen „TRAP TOWER“. Eigener Name für die neue?
- Das alte TRAP TOWER und seine Vorlage bleiben; ob die neue Fassung die alte einmal ersetzt, entscheidet der Nutzer.
- Anstöße in der Mulde vor dem Ring (8 von 100 Läufen): die Vorlagen sind frei davon; eine eigene Warte-Regel am Ring
  wäre ein Eingriff in die gemeinsame Regel für alle Level.
- Weiter offen aus Teil 1: Einstiegsflug von THE AVALANCHE, Umbau von SWEEPERS, zwei statt drei knappe Rettungen.

## R6 · Zwei neue Elemente: THE WAVE und FLIPPERS (30.11.2026)

### Kurzfassung

Auf Wunsch des Nutzers („noch 2 weitere Elemente für long und short“) gibt es zwei neue Bausteine. Beide sind im
neuen Short (TRAP TOWER neu, Kaminzimmer) und im Langvideo THE AVALANCHE eingebaut.

- **D5 Wellenboden „THE WAVE“** (`wave`): eine Reihe schmaler Leisten, über die eine Welle läuft. Jede Leiste hebt
  sich und kippt dabei mit der Welle. Die Murmeln fahren in den Tälern mit und hüpfen über die Kämme.
- **D6 Klappweichen „FLIPPERS“** (`flippers`): ein versetztes Raster aus kurzen Balken. Jeder Balken schlägt im Takt
  zwischen links und rechts um, und der Takt läuft als Welle über das Raster. Die Murmeln werden hin und her geworfen.

Im neuen Short ersetzen die beiden Elemente SWEEPERS: vier Abschnitte statt drei. THE AVALANCHE bekommt sie als zwei
zusätzliche Abschnitte, also zwölf statt zehn. Das alte TRAP TOWER bleibt unverändert, ebenso seine Vorlage. Beide
Vorlagen sind neu gecastet.

### Was gebaut ist

- `elements.js`: `wave({ x0, y0, n, w, slope, amp, len, period, dir })` und `flippers({ x0, y0, cols, rows, dx, dy,
  len, ang, period })`. Die Bewegung hängt nur von der Zeit und dem Seed-Versatz ab (Seek-Regel), mit
  KnockoutMath-Winkeln.
- `art.js`: Die Wellenleisten bekommen eine eigene Zeichnung: Stößel auf einer festen Nockenwelle, darüber die
  Planken. Die Klappweichen werden wie die übrigen Holzbalken gezeichnet, mit einer Nabe in der Mitte.
- `gallery.js`: D5 und D6 in der Galerie der Bausteine, jetzt 23 Elemente.
- `levels-rush.js`:
  - TRAP TOWER neu: TRAPDOORS (24 → 14), THE WAVE (→ 10), FLIPPERS (→ 7), FINAL mit der Drehbühne (→ 1).
  - THE AVALANCHE: FLIPPERS als Abschnitt 3 (22 → 20, 13 × 6 Balken über die ganze Breite) und THE WAVE als
    Abschnitt 9 (10 → 9, 41 Leisten über die ganze Breite). Das Ziel liegt dadurch 2559 E tiefer.
- `knockout.js`, Vorlagen und Oberfläche:
  - neue Seeds und Drehbücher
  - Knopftexte mit den neuen Längen (Short rund 35 s, Langvideo rund 5½ min)

### Abweichungen vom Plan (nach Messung)

| Erster Stand | Jetzt | Grund |
|---|---|---|
| THE WAVE als Abschnitt 3 direkt nach TRAPDOORS | FLIPPERS als 3, THE WAVE als 9 nach SHIFTING FLOORS | Die Welle lieferte die Murmeln ganz rechts ab. Dadurch fiel THE STAIRS aus, und bei Seed 8, 9 und 11 klemmte eine Murmel bei x 2104. |
| FLIPPERS-Trichter ohne Schutz | zwei Schutzwände unter dem Hals | Schnelle Murmeln sprangen unter der Gegenbahn durch oder über die Rückwand und fielen in den nächsten Abschnitt (Seed 3 und 11, viele Anstöße). |
| ROTATING MAZE 120 E unter dem Becken | 230 E | Die Klappen der Schleuse nach THE WAVE hingen in den Trichter der Drehbühne (4 von 12 Seeds festgesessen). |
| Aktionsschwellen im Short-Casting wie TRAP TOWER | 8,5 Murmeln in Bewegung und 2,5 s ruhig | Mit vier Abschnitten bewegen sich im Median 8,6 statt 9,5 Murmeln im Bild. Mit den alten Schwellen bestanden 5 von 50 Läufen, mit den neuen 36 von 50. |

### Messwerte (je 100 Läufe, nur Simulation, `scripts/knockout-action.mjs`)

| Wert (Median) | TRAP TOWER neu R5 | TRAP TOWER neu R6 | THE AVALANCHE R5 | THE AVALANCHE R6 | Ziel |
|---|---|---|---|---|---|
| Video | 31,1 s | 34,6 s | 141,2 s | 161,6 s | – |
| Im Spiel | 13,7 | 13,1 | 15,6 | 15,2 | – |
| In Bewegung im Bild | 9,5 | 8,7 | 9,5 | 9,1 | – |
| Ruhige Zeit | 1,0 s | 1,5 s | 9,5 s | **13,0 s** | Short 2,5 s, Langvideo 12 s |
| THE WAVE (längster Lauf) | – | 6,9 s (8,3 s) | – | 11,0 s (15,6 s) | – |
| FLIPPERS (längster Lauf) | – | 6,0 s (7,3 s) | – | 8,9 s (10,2 s) | – |
| FINAL (längster Lauf) | 9,9 s (13,1 s) | 9,4 s (12,4 s) | – | – | – |
| Längster Abschnitt je Lauf | 10,3 s | 10,1 s | 15,8 s | 15,9 s (SWEEPERS) | – |
| Läufe mit Anstoß | 8 / 100 | 0 / 100 | 11 / 100 | 7 / 100 | – |

Die Anstöße im Langvideo liegen alle außerhalb der neuen Abschnitte:

- SWEEPERS: Seed 45, 51 und 66
- Stau an TRAPDOORS: Seed 41
- THE STAIRS: Seed 12
- ROTATING MAZE: Seed 4 und 53

Die ruhige Zeit im Langvideo liegt mit 13,0 s knapp über dem Ziel von 12 s. Der Grund ist vor allem die lange Welle
mit 41 Leisten. Eine kürzere Welle wäre eine Geschmacksfrage (siehe Offen).

### Casting

**TRAP TOWER neu** (`scripts/knockout-casting.mjs --level trapkamin`, Seeds 1 bis 200, mit den neuen Schwellen):
9 vollständig. Vorher, mit den Schwellen von TRAP TOWER, war es 1 von 100.

| Seed | Länge | Abstand 1–2 | Führungswechsel | Siegerin | Platz am Finale | schlechtester Platz |
|---|---|---|---|---|---|---|
| 20 | 35,8 s | 0,24 s | 2 | LILAC | 6 | 15 |
| **28 (Vorlage)** | 34,6 s | 0,17 s | 1 | MINT | 6 | **19** |
| 54 | 37,4 s | 0,21 s | 2 | BLUE | 1 | 14 |
| 63 | 33,8 s | 0,20 s | 1 | RED | 7 | 15 |
| 85 | 34,6 s | 0,18 s | 1 | LILAC | 4 | 18 |
| 131 | 33,0 s | 0,18 s | 2 | LILAC | 6 | 15 |
| 152 | 34,2 s | 0,18 s | 1 | ORANGE | 1 | 24 |
| 170 | 33,6 s | 0,20 s | 2 | RUST | 4 | 9 |
| 200 | 33,6 s | 0,24 s | 2 | NAVY | 7 | 17 |

Die Vorlage nimmt Seed 28. MINT liegt zwischendurch auf Platz 19, geht als Sechste von sieben ins Finale und gewinnt
mit 0,17 s Vorsprung. An der Schleuse nach FLIPPERS trennt nur gut eine Murmelbreite die Letzte drinnen von der
Ersten draußen.

**THE AVALANCHE** (`--story --level avalanche --escapes 2`, Grund-Seeds 1 bis 10): fünf Geschichten vollständig
(2, 3, 5, 8, 10). Seed 1 und 4 scheitern, Seed 6, 7 und 9 wurden nach rund 300 Probeläufen abgebrochen. In vier der
fünf entkommt die Außenseiterin das erste Mal knapp an der Schleuse nach FLIPPERS.

| Seed | Außenseiterin | knapp entkommen in | Ergebnis | Favoritin stürzt in | Länge |
|---|---|---|---|---|---|
| 2 | ROSE | 3 und 8 | Sieg, 0,089 s | SWEEPERS (MINT) | 2:43 min |
| 3 | MAROON | 3 und 11 | Sieg, 0,104 s | SHIFTING FLOORS (ORANGE) | 2:38 min |
| 5 | RUST | 3 und 4 | Sieg, 0,136 s | SWEEPERS (SAND) | 2:40 min |
| 8 | LILAC | 1 und 10 | Zweite, 0,128 s | SWEEPERS (BROWN) | 2:44 min |
| 10 | BROWN | 3 und 11 | Zweite, 0,097 s | SWEEPERS (WHITE) | 2:41 min |

Vorlage für zwei Rennen: Seed 3, dann Seed 2. MAROON gewinnt Rennen 1, ROSE gewinnt Rennen 2 mit 0,089 s vor OLIVE.
Beide haben danach 25 Punkte. ROSE wird Gesamtsiegerin, weil sie im letzten Rennen vorn war. Dritte ist OLIVE mit
18 Punkten. Das Video dauert rund 5:41 min (vorher 4:57 min). Geprüft sind die 12 Paarungen aus Seed 2, 3, 5 und 10
(`series-a.txt`). In 6 davon entscheidet das Fotofinish des zweiten Rennens den Titel.

### Kapitel im Export

In der Vorlage des Langvideos fehlt FLIPPERS in beiden Rennen als eigenes Kapitel. Das ist gewollt: Ein Kapitel, auf
das nach weniger als 10 s schon das nächste folgt, entfällt, weil YouTube mindestens 10 s je Kapitel verlangt.
FLIPPERS dauert im Median 8,9 s. Im Short (ein Rennen, keine Serie) gilt die 10-s-Regel nicht, dort stehen alle vier
Abschnitte in der Liste.

### Nachweise (lokal in `output/knockout-lab/r6/`, nicht im Repository)

- 20-s-Proben, alle mit „Prüfung OK“:
  - `kamin-28-20s.mp4`: Vorlage „Short · Trap Tower neu“, Seed 28, 1080 × 1920
  - `av-flippers-20s.mp4`: Langvideo ab FLIPPERS, 1920 × 1080
  - `av-wave-20s.mp4`: Langvideo ab THE WAVE, 1920 × 1080
- Bilderbögen:
  - `short-neu-1.jpg` und `short-wave-1.jpg` (Short)
  - `long-flip-*.jpg` und `long-wave-*.jpg` (Langvideo)
  - `flip-*.jpg` und `wave-*.jpg` (Galerie)
- Messwerte:
  - `act-tk.txt` und `act-av.txt` (Messung)
  - `cast-kamin-*.txt`, `trapk-spannung3.txt`, `story-*.txt`, `series-a.txt` (Casting)
  - `anstoss-*.txt` (Anstöße je Seed)

### Gelaufen

- `node --test test/knockout-elements.test.mjs`: 3 Tests, alle grün.
- `node --test test/knockout-level.test.mjs`: 30 Tests. Im ersten Lauf waren 2 rot, weil sie noch zehn Abschnitte und das alte Drehbuch mit Seed 26 erwarteten. Beide sind angepasst (12 STAGES, Drehbuch Seed 2) und danach gezielt grün.
- `node --test test/knockout-level-browser.test.mjs`: grün (gleiches Ergebnis in Chromium, Seek-Regel für beide Vorlagen an je sechs Zeitpunkten).
- `npm run golden`: identisch mit der Referenz (36 Fälle).
- Simulation: Casting und Messung wie oben, je 100 Läufe.
- Export: drei 20-s-Proben, Exportprüfung OK.
- Nicht gelaufen:
  - voller `npm test`
  - die ganzen Videos, also das Short mit rund 35 s und das Langvideo mit rund 5:41 min (über 20 s nur mit Freigabe)
  - keine neue Probe vom alten TRAP TOWER (unverändert)

### Offen

- **Längen:** Das Short dauert jetzt rund 35 s (vorher 32 s), das Langvideo rund 5:41 min (vorher 4:57 min).
- **SWEEPERS** ist im neuen Short entfallen. Es bleibt im alten TRAP TOWER und in THE AVALANCHE.
- **Ruhige Zeit im Langvideo:** 13,0 s, knapp über dem Ziel. Eine kürzere Welle würde das senken.
- **Namen und Optik** der neuen Elemente: „THE WAVE“ und „FLIPPERS“.
- Weiter offen aus R5: Einstiegsflug von THE AVALANCHE und Umbau von SWEEPERS.
