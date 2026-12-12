# Murmel-Liga · Kurzformat: PRIZE TOWER mit Finale THE CLAW (12.12.2026)

Short Nr. 3 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 12.12.2026 freigegeben (Ziel: Veröffentlichung Montag, 14.12., 17:00). Enthält Teile aus K2 (kurze Fassungen
von KICKBACKS und CROSSING), K3 (Finale F6) und K4 (der Turm selbst). Ziel: 20 bis 25 s, eigenes Ende, Entscheidung in
den letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurze Fassungen | `src/scenarios/knockout/levels/gallery-liga.js`, `gallery-liga4.js` | **KICKBACKS** mit steilerem Trichter (20 statt 16 Grad), schnelleren Schlägern (Takt 1,1 statt 1,4 s) und tiefer gelegt (Trichter 330 statt 150 unter dem Zulauf), damit die Frage im ersten Bild die Schläger nicht verdeckt. Dazu die Meldung `KICKED BACK`, wenn ein Schläger jemanden schnell nach oben wirft (höchstens zwei je Abschnitt). **CROSSING** mit steileren Bahnen. Die Teile lesen `o.short`; in der Teile-Galerie bleiben die langen Fassungen |
| Meldung nach oben | `elements.js`, `levelsim.js` | Glücks-Stelle (`luckSpot`) mit neuem Wert `up`: meldet nur, wer schneller als `up` nach oben fliegt. Ohne `up` wie bisher |
| Finale F6 | `src/scenarios/knockout/levels/finales.js` | **THE CLAW**: Die Vier fallen in einen Greifautomaten auf einen Berg aus Spielzeug. Der Greifer fährt über eine von ihnen, senkt sich, packt zu und trägt sie zum Preisschacht links hinter der Glaswand. Wen er dort fallen lässt, die fällt durch die Ziellinie im Schacht und gewinnt. Siegerkarte `NAME GOT PICKED!`, Regelzeile `GET PICKED TO WIN` |
| Greifer-Logik | `src/scenarios/knockout/levelsim.js` | Baustein `claw` mit verdecktem Drehbuch aus dem Seed: Der erste Griff rutscht immer ab, früh (`SLIPPED`) oder knapp vor der Glaswand (`SO CLOSE`), in rund einem Drittel der Läufe auch der zweite. Danach greift er dieselbe noch einmal oder die Nächste am Greifer. Beim Senken folgt er der Zielmurmel, damit er nicht ins Leere greift. Die Krone trägt im Finale nur, wen der Greifer hält, am Ende die Gewinnerin. Zustand im Hash, im Sichern und Laden |
| Bild | `art.js`, `renderer.js` | **Greifautomat**: Kasten mit Rahmen und Sternen, Schild `PRIZE CLAW` mit Lauflicht, Berg aus Würfeln, Bällen und Sternen in gedämpften Farben (ohne Gesichter, damit die Murmeln herausstechen), Preisschacht wie im echten Automaten (Chromrand mit Lauflicht, Lichtschranke als Ziellinie, die beim Sieg golden aufleuchtet, Pfeile im Lauflicht, Neon-Schild `PRIZE`, Ausgabeklappe aus Rauchglas mit `PUSH`, Chromrampe), Glaswand, Schiene mit Laufkatze und Seil. Die drei Finger liegen vor den Murmeln und umschließen die Gepackte. Darunter ein Bedienpult mit Hebel (neigt sich beim Tragen), Knopf `GRAB` (leuchtet beim Greifen) und Münzschlitz `INSERT COIN` |
| Kamera | `finales.js` | Der Weg des Finales ist kurz (an der Schleuse). So steht die Kamera im ganzen Finale still, die Schiene liegt knapp unter der Bildmitte, und die Karte `FINAL` steht über dem Automaten statt auf dem Greifer |
| Turm | `sprint.js` | `prize`: KICKBACKS (kurz), CROSSING (kurz), Finale THE CLAW; Spielzeug-Welt, Frage `WHO WILL THE CLAW PICK?`, Regelzeilen `DON'T GET KICKED BACK` und `MIND THE TRAIN` |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 249 wie gemessen, Länge 20 bis 25 s, erstes Ereignis unter 3 s (KICKED BACK), Drehbuch (zweimal SO CLOSE, dann gewinnt SUNNY durch den Greifer), Sichern nach dem ersten Abrutscher gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 250 Läufe (Seeds 1 bis 250), alle Werte aus der Simulation. Sie lief vor dem kurzen Weg für die
Kamera (Abschnitt 3); der Weg ändert nur Fortschritt, Kamera und Hash, nicht das Rennen (geprüft an Seeds 1 bis 12,
81 und 249: gleiche Länge, gleiche Siegerin).

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 23,4 s (min 20,7 s, max 27,5 s; 216 von 250 zwischen 20 und 25 s, 34 darüber) |
| Beginn des Finales, Median | 17,8 s; das Finale dauert bis zum Sieg im Median 4,1 s |
| Läufe ohne Schubs, ohne Hänger | 250 von 250 |
| Sieg durch den Greifer (nicht durch einen Zufallssprung in den Schacht) | 250 von 250 |
| Abrutscher | einer in 162 Läufen, zwei in 88; knapp vor der Glaswand (SO CLOSE) in 132 |
| Die Gewinnerin war vorher schon einmal abgerutscht | 112 von 250 |
| Vom letzten Griff bis zum Sieg | im Median 1,2 s; die Entscheidung fällt in den letzten 2 s |
| Erstes Ereignis bis 3 s | 155 von 250 (bis 3,5 s: 211; Median 2,8 s) |
| Aus-Arten | HIT BY THE TRAIN und TOO SLOW in 217 Läufen, nur TOO SLOW in 33 |

**Gewählt: Seed 249.** Im Finale rutscht VIOLET knapp vor der Glaswand aus dem Greifer (SO CLOSE), dann SUNNY ebenso.
Der Greifer holt SUNNY ein drittes Mal und lässt sie in den Schacht fallen: SUNNY gewinnt. Erstes Ereignis nach 2,8 s
(KICKED BACK), dazu HIT BY THE TRAIN in CROSSING. Länge 23,0 s, Hash `67e62a3b`. Ersatz: Seed 81 (FERN rutscht knapp
ab, dann GOLDIE, dann gewinnt FERN; 23,3 s, `16280c49`).

## 3 · Unterwegs geändert

- **Art des Finales:** Im Plan stand „die Letzte im Becken gewinnt (oder: die Gegriffene gewinnt den Preis)“. Gebaut
  ist die zweite Fassung: Sie passt zur Frage `WHO WILL THE CLAW PICK?` und zum Greifautomaten, und die nächsten Finale
  (MUSICAL CUPS, THIN ICE, ROULETTE) sind schon „die Letzte bleibt“.
- **Frage im ersten Bild:** `WHO WILL THE CLAW PICK?` statt `THE CLAW PICKS ONE`, als Frage wie bei den anderen
  Türmen.
- **Preisschacht links:** Die Schleuse über dem Finale liegt rechts der Mitte; mit dem Schacht rechts wären die Vier
  direkt hineingefallen.
- **Griffe ins Leere:** Rollte die Zielmurmel beim Senken weg, griff der Greifer nichts (rund 1 s verloren). Jetzt folgt
  er ihr beim Senken.
- **Spielzeug sah aus wie Murmeln:** Die ersten Plüschbälle hatten Gesichter und kräftige Farben; die Murmeln gingen
  darin unter. Jetzt Würfel, Bälle und Sterne in gedämpften Farben ohne Gesicht.
- **Abrutschen an der Glaswand:** Rutschte eine früh, aber nahe an der Glaswand ab, flog sie über die Wand in den Schacht
  und gewann trotz `SLIPPED` (6 von 250). Jetzt fällt sie dort gerade hinab.
- **Frage verdeckte die Schläger:** KICKBACKS lag genau unter der Frage im ersten Bild. Jetzt liegt der Trichter tiefer.
  Die Meldung `KICKED BACK` reagierte zuerst auch auf Murmeln, die vom Dach abprallten; jetzt nur noch auf schnelle
  Würfe nach oben direkt über den Schlägern.
- **Preisschacht zu schlicht** (Rückmeldung des Nutzers am 12.12.): Er war nur ein dunkler Kasten mit Schrift. Drei
  Fassungen als Vorschau gerendert (Automat, Samt und Gold, Geschenk); gewählt: Automat.
- **Karte FINAL auf dem Greifer:** Die Regelkarte des Finales lag in der ersten Sekunde auf dem Greifer und dem ersten
  Abrutscher. Mit dem kurzen Weg steht die Kamera so, dass die Karte über dem Automaten liegt.
- **CROSSING:** Die steileren Bahnen haben die Zeit kaum verkürzt (8,7 s wie vorher); sie bleiben, die Seed-Suche lief
  damit.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 26 von 26 bestanden |
| `node --test test/knockout.test.mjs` | 8 von 8 bestanden |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 bestanden |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Galerie KICKBACKS und CROSSING, Probe-Türme B und D, CANDY TOWER Seed 184, SNOWBALL TOWER Seed 78, LUCKY TOWER Seed 18 | Hash gleich wie auf `main` |

Nicht gelaufen: der vollständige `npm test`.

**Export:** `node export.mjs --config <Eingabe mit levelId prize, Seed 249, 60 fps>`: 23,5 s, 1080×1920, 60 fps, mit
Ton; Prüfung des Exporters OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer, Simulationszustand). Nach dem Ok des
Nutzers hochgeladen und für Montag, 14.12.2026, 17:00 geplant.

## 5 · Grenzen

- Wer gewinnt, legt das Drehbuch des Greifers fest, nicht die Physik. Das Rennen davor entscheidet nur, wer unter den
  letzten Vier ist.
- Der Short ist im Median 23,4 s lang, länger als CANDY TOWER (21,6 s); 34 von 250 Läufen wären über 25 s. Die Teile
  liegen über dem Ziel aus dem Plan (KICKBACKS mit Start rund 8 s, CROSSING rund 8,7 s statt 6 bis 7 s). Gewählt wird
  deshalb nur unter den Seeds bis 25 s.
- Das erste Ereignis kommt nur in 155 von 250 Läufen in den ersten 3 s; die Schläger schlagen aber schon ab etwa 2 s
  sichtbar.
- Der Berg aus Spielzeug ist nur Bild; darunter liegt eine unsichtbare Bahn als Mulde. Der Greifer ist kein Körper: Er
  schiebt beim Senken niemanden weg.
- Im Bild nach dem Sieg ist das Bedienpult unten angeschnitten.
