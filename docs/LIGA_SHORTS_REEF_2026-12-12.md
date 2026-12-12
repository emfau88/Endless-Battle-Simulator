# Murmel-Liga · Kurzformat: REEF TOWER mit Finale LAST DOOR (12.12.2026)

Short Nr. 5 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 12.12.2026 freigegeben (Ziel: Veröffentlichung Mittwoch, 16.12., 17:00). Enthält Teile aus K2 (Strudel als
Riff-Fassung von BLACK HOLE, kurze Fassung von GEYSERS), K3 (Finale F2) und K4 (der Turm selbst). Ziel: 20 bis 25 s,
eigenes Ende, Entscheidung in den letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Strudel | `src/scenarios/knockout/levels/gallery-liga.js`, `art.js`, `liga.js`, `cues.js` | **BLACK HOLE als Strudel** (`o.whirl`): gleiche Physik, im Bild ein Wasserwirbel mit Wellenringen, Schaumarmen, kreisenden Blasen und einem Abfluss mit Messingring. Schild und Abschnittstitel `WHIRLPOOL`, Aus `DOWN THE DRAIN` (neue Aus-Art `drain`, Ton wie LOST IN SPACE). In der Teile-Galerie bleibt das schwarze Loch |
| Kurze Fassung | `gallery-liga.js` | **GEYSERS** mit steilerer langer Bahn (15 statt 12 Grad), steilerem Rückweg (18 statt 14 Grad) und kürzerem Rückweg (endet 5 statt 2,5 Murmeln rechts der Mitte). Die Höhe bleibt: Mit weniger Abstand blieben die Murmeln unter der Zulaufbahn hängen. Wer hochfliegt, meldet `SENT FLYING` als Pech statt `GEYSER RIDE` als Glück (siehe Abschnitt 3); Regelzeile `DODGE THE GEYSERS` |
| Finale F2 | `src/scenarios/knockout/levels/finales.js` | **LAST DOOR**: Die Vier fallen auf eine kurze Bahn nach rechts (links ein Anschlag), dann an der Wand auf die lange Bahn nach links. Am Ende liegt die Schatzkammer, davor geht eine schwere Tür langsam zu. Unter der Bahn lauert eine Truhe mit Zähnen und schnappt einmal nach einer von ihnen (`EATEN BY THE CHEST`). Wer zuerst unter der Tür durch ist, gewinnt (`NAME MADE IT IN!`); gleich danach fällt die Tür zu, knapp vor der Nächsten, die abprallt. Regelzeile `BEAT THE CLOSING DOOR` |
| Logik | `src/scenarios/knockout/levelsim.js` | Baustein `doorf` mit verdecktem Drehbuch aus dem Seed. Die Tür schließt langsam und passt ihr Tempo an die Erste an, so dass bei deren Ankunft noch 1,2 Murmeln offen sind (sie schlüpft knapp durch). Ist sie ganz durch und steht keine andere in der Tür, fällt die Tür so schnell zu, dass sie kurz vor der Nächsten zu ist. Die Truhe beißt nach der Führenden (45 %) oder der Zweiten (55 %), mit 0,45 s Ansage. Auf der langen Bahn halten die Murmeln mindestens 3,2 Murmeln Abstand; liegt eine weiter als 4,2 zurück, rollt sie etwas schneller, und die Erste wird leicht gebremst (nur Tempo längs der Bahn, nicht unter 300 px/s). Die Krone folgt dem Weg über beide Bahnen. Zustand im Hash, im Sichern und Laden |
| Bild | `art.js`, `renderer.js` | **Torhaus** aus Steinquadern mit Moos, Korallen, Seepocken, goldener Muschel und Schlussstein; Lampe grün, beim Schließen gelb-rot blinkend, zu rot. **Tür** aus Holz mit Eisenbändern, Nieten und Zacken. **Schatzkammer** mit Steinwand, warmem Licht, Goldhaufen aus Münzen, Edelsteinen und Pokal, funkelnd; Boden als Goldstreifen; Goldregen beim Sieg. **Truhe** auf Felssäulen: Holzplanken mit Maserung, Goldbänder, Eckbeschläge, Nieten, Schloss; glühende Augen mit Schlitzpupillen, die der nächsten Murmel folgen; lauernd leicht offen, bei der Ansage zitternd mit Zähnen, beim Biss weit offen mit Zunge, die sich um die Murmel legt; danach zufriedene Augen und Blasen. Der Kasten liegt vor den Murmeln, so verschwindet die Gefressene darin |
| Kamera | `finales.js` | Kurzer Weg 5,5 Murmeln unter der Schleuse: Die Kamera steht im ganzen Finale still, Tür, Kammer und Truhe liegen über dem unteren Fünftel des Bildes |
| Turm | `sprint.js` | `reef`: Strudel (WHIRLPOOL), GEYSERS (kurz), Finale LAST DOOR; Riff, Frage `DON'T FEED THE CHEST!`, Regelzeilen `DON'T GET SUCKED IN` und `DODGE THE GEYSERS`. Neu in `sprint`: `o.title` für einen eigenen Abschnittstitel je Teil |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 240 wie gemessen, Länge 20 bis 25 s, erstes Ereignis unter 3 s (DOWN THE DRAIN), SENT FLYING, Drehbuch (die Truhe frisst die Führende LIME knapp vor dem Sieg, ONYX gewinnt, alle anderen bleiben vor der Tür), Sichern nach dem Biss gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 260 Läufe (Seeds 1 bis 260) mit dem fertigen Stand, alle Werte aus der Simulation.

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 22,0 s (min 17,7 s, max 26,8 s; 245 von 260 zwischen 20 und 25 s) |
| Beginn des Finales, Median | 16,0 s; das Finale dauert bis zum Sieg im Median 4,9 s (2,1 bis 5,9 s) |
| Läufe ohne Schubs, ohne Hänger | 260 von 260 |
| Die Truhe beißt vor dem Sieg | 252 von 260, immer die Geplante (Führende 125-mal geplant, Zweite 135-mal) |
| Biss bis Sieg | im Median 1,0 s (0,1 bis 2,2 s) |
| Die Nächste prallt an die geschlossene Tür | 256 von 260, im Median 0,27 s nach dem Sieg |
| Eine Murmel steht unter der zufallenden Tür | 6 von 260 (diese Seeds scheiden aus) |
| Erstes Ereignis bis 3 s | 205 von 260 (Median 2,4 s, immer DOWN THE DRAIN) |
| DOWN THE DRAIN je Lauf | 0: 18, 1: 46, 2: 153, 3: 38, 4: 5 Läufe |
| SENT FLYING | in 194 Läufen |

Alle Grenzen zugleich (Länge, erstes Ereignis bis 3 s, kein Stoß, Biss 0,5 bis 1,8 s vor dem Sieg, die Nächste prallt
0,1 bis 0,7 s nach dem Sieg an die Tür, keine unter der zufallenden Tür): 98 Seeds.

**Gewählt: Seed 240.** Erstes Ereignis nach 2,0 s (RUBY DOWN THE DRAIN), danach GOLDIE und FERN. In GEYSERS fliegen
GHOST, COCOA und EMBER hoch (SENT FLYING) und scheiden alle drei aus. Im Finale führt LIME, die Truhe schnappt sie 1,3 s
vor dem Sieg; ONYX rückt nach, schlüpft unter der Tür durch und gewinnt. Die Tür fällt zu, die Nächste prallt 0,2 s
später dagegen. Länge 22,5 s, Hash `860b318e`. Ersatz: Seed 43 (COBALT, die Truhe frisst EMBER, 22,9 s, `0ad27b1b`) und
Seed 164 (COCOA, die Truhe frisst RUBY, 22,4 s, `d611c6c5`).

## 3 · Unterwegs geändert

- **Reihenfolge der Teile:** Im Plan stand GEYSERS vor dem Strudel. Mit GEYSERS zuerst kam das erste Ereignis erst nach
  rund 7,3 s. Mit dem Strudel zuerst nach rund 2,5 s (DOWN THE DRAIN).
- **Kurze GEYSERS:** Zuerst war auch der Abstand zwischen Zulauf und langer Bahn kleiner. Dann passte keine Murmel mehr
  unter dem Ende der Zulaufbahn durch, alle blieben hängen. Jetzt bleibt die Höhe, nur die Bahnen sind steiler und der
  Rückweg kürzer.
- **Anschlag links:** Ohne ihn rollte manche Murmel nach der Landung erst nach links und verlor viel Zeit; die Vier
  kamen weit auseinander an der Tür an.
- **Tür fällt vor der Nächsten zu:** Zuerst schlug die Tür sofort zu, sobald die Erste durch war. Lag die Nächste weit
  zurück, prallte sie erst nach dem Ende des Videos ab. Jetzt fällt sie so, dass sie knapp vor der Nächsten zu ist, und
  die Gruppe bleibt auf der langen Bahn beisammen.
- **Truhe weiter vor der Tür:** Zuerst lag sie 3 Murmeln vor der Tür. Dann biss sie die Zweite oft erst nach dem Sieg.
  Jetzt 5,5 Murmeln davor, und sie beißt nur nach der Führenden oder der Zweiten.
- **Geysir-Flug ist Pech:** In der kurzen Fassung hüpft, wer hochfliegt, meist von Düse zu Düse und kommt zu spät an
  (in 25 Läufen 29 von 31 Flügen). Die Karte `GEYSER RIDE` sah wie Glück aus und passte nicht dazu. Jetzt
  `SENT FLYING` als Pech und die Regelzeile `DODGE THE GEYSERS`. Auch in der langen Fassung schied ein großer Teil der
  Fliegenden danach aus; dort bleibt es unverändert.
- **Nach dem Sieg frisst sie nicht mehr:** Zuerst fraß die Truhe nach dem Sieg alle, die draußen blieben. Das gab zu
  viele Aus-Karten über der Siegerkarte.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 28 von 28 bestanden |
| `node --test test/knockout.test.mjs` | 8 von 8 bestanden |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 bestanden |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Galerie BLACK HOLE, GEYSERS und Probe-Turm E | Hash gleich wie auf `main` |

Nicht gelaufen: der vollständige `npm test`.

**Export:** `node export.mjs --config <Eingabe mit levelId reef, Seed 240, 60 fps>`: 23,0 s, 1080×1920, 60 fps, mit
Ton; Prüfung des Exporters OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer, Simulationszustand). Exportiert nach
dem Ok des Nutzers zum Bilderbogen; der Upload für Mittwoch, 16.12.2026, 17:00 wartet auf seine Freigabe.

## 5 · Grenzen

- Wer gewinnt, legen die Truhe (nach wem sie beißt) und das Rennen auf der langen Bahn fest; Tür und Abstände sind
  gelenkt (nur Tempo längs der Bahn), damit die Tür jedes Mal knapp hinter der Ersten zufällt.
- In 6 von 260 Läufen steht eine Murmel unter der Tür, während sie zufällt. Wie das im Bild aussieht, ist nicht
  geprüft; gewählt wird nur unter den übrigen Seeds.
- Die Gefressene wird von der Zunge durch die Bahn hindurch in die Truhe gezogen (nur Bild, sie stößt dabei nicht mehr).
- Torhaus, Kammer, Goldhaufen, Fels und Truhe sind nur Bild; Körper sind die beiden Bahnen, der Anschlag und die Tür.
