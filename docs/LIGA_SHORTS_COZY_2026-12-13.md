# Murmel-Liga · Kurzformat: COZY TOWER mit Finale ROULETTE (13.12.2026)

Short Nr. 7 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 13.12.2026 freigegeben (Ziel: Veröffentlichung Freitag, 18.12., 17:00). Enthält kurze Fassungen von VACUUM
und POPCORN (K2), das neue Finale F4 (K3) und den Turm selbst (K4). Ziel: 20 bis 25 s, eigenes Ende, Entscheidung in
den letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurze Fassungen | `gallery-liga2.js`, `gallery-liga.js` | **VACUUM** mit `o.short`: zwei statt drei Rampen, etwas steiler, der Rüssel greift alle 0,9 statt 1,15 s. **POPCORN** mit `o.short`: Boden steiler (11 statt 6 Grad), das Feld hüpft schneller zum Ausgang. In der Teile-Galerie bleiben beide in voller Länge |
| Finale F4 | `src/scenarios/knockout/levels/finales.js` | **ROULETTE**: Ein großes Roulette-Rad steht vor dem Kamin. Die Vier fallen von vorn hinein und rollen innen auf dem Messingring. Das Rad dreht sich, wird langsamer und kriecht zum Halt; im Ring sitzt eine rote Tasche. Wer beim Halt über ihr liegt, fällt durch den Rand in den Schrank darunter (`RED POCKET`). Kriecht die Tasche vorher knapp unter einer anderen durch, meldet das `CLOSE CALL`. Dreimal, dann gewinnt die Letzte im Rad (`NAME LAST ONE IN!`); zum Schluss dreht das Rad die Tasche langsam unter ihr weg. Regelzeile `RED POCKET = OUT` |
| Logik | `src/scenarios/knockout/levelsim.js` | Baustein `roulf` mit verdecktem Drehbuch aus dem Seed: Auf welchem Platz der Reihe am Boden die Tasche je Drehung hält (gezählt in Drehrichtung; ab Platz 2 kriecht sie vorher unter einer anderen durch). Wer dort liegt, ergibt sich aus dem Rollen im Rad. Der Ring stößt nur mit Murmeln, die schon drin sind (eigene Ebene, beim Eintritt gesetzt). Jede Drehung: Anlauf mit höchstens rund 7 rad/s, dann gleichmäßig gebremst bis zum Halt. Langsam und im Stand lenkt die Logik die Reihe auf ihre Plätze, nur längs des Rings. 0,2 s nach dem Halt geht die Tasche auf. Zustand im Hash, im Sichern und Laden |
| Bild | `art.js`, `renderer.js` | **Kamin** aus Stein mit Holzsims, vier Kerzen, zwei Strümpfen, dunkler Rückwand und zwei Feuern mit Scheiten und Funken, Dielen und roter Teppich davor, warmes Flackerlicht. **Rad**: Nummernkranz aus Nussholz und Schwarz mit Messingzahlen, Messingring, Scheibe aus Nussholz mit Speichen und Drehkreuz; die rote Tasche leuchtet, pulsiert beim Kriechen und klappt beim Halt als schwarzes Loch auf. **Schrank** unter dem Rad mit rotem Filz, Messingbeinen und Schild `OUT`; wo eine hineinfällt, staubt roter Filz. Alles aus Zeit, Zustand und Meldungen (Seek-Regel) |
| Karten | `levelsim.js` | Die Aus-Karte steht unter dem Schrank, nicht im Rad: Dort lägen sie auf den anderen Murmeln und auf `CLOSE CALL` |
| Kamera | `finales.js` | Die Kamera steht im ganzen Finale still; Rad und Schrank liegen über dem unteren Fünftel |
| Turm | `sprint.js` | `cozy`: VACUUM (kurz), POPCORN (kurz), Finale ROULETTE; Kaminzimmer, Frage `THE VACUUM IS HUNGRY`, neue Regelzeilen `DON'T GET VACUUMED` und `HOP TO THE EXIT` |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 160 wie gemessen, Länge 20 bis 25 s, Sieg in den letzten 2 s, erstes Ereignis unter 3 s (VACUUMED), Drehbuch (COCOA, VIOLET und ROSIE fallen, ROSIE und zweimal AQUA knapp, die Siegerin bleibt im Rad), Sichern während der zweiten Drehung gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 270 Läufe (Seeds 1 bis 270) mit dem fertigen Stand, alle Werte aus der Simulation.

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 23,1 s (min 21,9 s, max 25,5 s; 267 von 270 zwischen 20 und 25 s) |
| Beginn des Finales, Median | 14,9 s; das Finale dauert bis zum Sieg 6,9 bis 7,1 s |
| Läufe ohne Schubs, ohne Hänger | 270 von 270 |
| Drei fallen im Finale in den Schrank | 270 von 270; die Siegerin fällt nie hinterher |
| Tasche hält auf dem geplanten Platz | 262 von 270 |
| `CLOSE CALL` gezeigt | dreimal in 152, zweimal in 100, einmal in 16, keinmal in 2 Läufen |
| Halten nach dem Sieg | 1,2 s |
| Erstes Ereignis bis 3 s | 270 von 270 (VACUUMED nach 2,7 s) |
| Aus-Arten zusammen | VACUUMED 540, RED POCKET 810, zu spät 2700 |

Alle Grenzen zugleich (Länge, erstes Ereignis bis 3 s, kein Stoß, drei Aus im Rad auf dem geplanten Platz, mindestens
ein `CLOSE CALL`, die Siegerin bleibt im Rad): 257 Seeds. Ohne die bisherigen Siegerinnen der Shorts (GOLDIE, MINT,
SUNNY, COBALT, ONYX, VIOLET): 157. In 145 davon ist die Siegerin selbst einmal knapp entkommen.

**Gewählt: Seed 160.** Erstes Aus nach 2,7 s (COBALT VACUUMED), danach LIME. Im Finale kriecht die Tasche zuerst unter ROSIE
durch (`CLOSE CALL`) und hält unter COCOA. Dann zweimal knapp an AQUA vorbei: VIOLET und zuletzt ROSIE fallen, AQUA
gewinnt als Letzte im Rad. Länge 22,5 s, Hash `0330d690`. Ersatz: Seed 126 (GHOST entkommt zweimal und gewinnt, 22,5 s,
`515f8444`) und Seed 236 (FERN entkommt zweimal und gewinnt, 22,6 s, `7a58c3c1`).

## 3 · Unterwegs geändert

- **VACUUM statt TUBE MAIL:** Im Plan standen POPCORN und TUBE MAIL. Die Frage `THE VACUUM IS HUNGRY` braucht aber den
  Staubsauger, und weder POPCORN noch TUBE MAIL haben ein Aus. TUBE MAIL allein dauerte rund 11 s. Gemessen (je 10
  Läufe, Finale noch als Platzhalter): VACUUM vor POPCORN bringt das erste Aus nach 2,7 s; mit POPCORN zuerst kam es
  erst nach 7 s.
- **Kurze Teile:** VACUUM brauchte in voller Länge 11,8 s bis zur Schleuse, jetzt rund 9 s; POPCORN rund 6 s.
- **Tasche wartet links:** Zuerst stand sie oben, genau dort, wo die Murmeln hineinfallen. Das sah aus, als fielen sie
  durch die Tasche. Jetzt wartet sie links.
- **Karten unter dem Schrank:** Im Rad lagen die Aus-Karte und `CLOSE CALL` übereinander auf den Murmeln.
- **Ehrenrunde:** Zuerst blieb die Tasche nach dem letzten Aus unten stehen, und die Siegerin rollte darauf. Jetzt
  dreht das Rad die Tasche nach dem Sieg langsam weg.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 30 von 30 bestanden |
| `node --test test/knockout.test.mjs` | 8 von 8 bestanden |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 bestanden |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Galerie VACUUM und POPCORN | Hash gleich wie auf `main` |

Nicht gelaufen: der vollständige `npm test`.

**Export:** `node export.mjs --config <Eingabe mit levelId cozy, Seed 160, 60 fps>`: 23,0 s, 1080×1920, 60 fps, mit
Ton; Prüfung des Exporters OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer, Simulationszustand). Zwölf Bilder aus dem
fertigen Video angesehen: Frage, beide VACUUMED, POPCORN, Finale, alle drei Aus, die knappen Momente, Siegerkarte und
Ehrenrunde. Nach dem Ja des Nutzers hochgeladen und für Freitag, 18.12.2026, 17:00 geplant.

## 5 · Grenzen

- Wer fällt, legt das Drehbuch fest (Platz der Reihe je Drehung); die Murmeln werden dafür längs des Rings gelenkt.
  In 8 von 270 Läufen hielt die Tasche trotzdem unter einer anderen als geplant. Gewählt wird nur unter den übrigen.
- Der Ablauf im Finale ist von Lauf zu Lauf sehr ähnlich (Aus nach rund 2,2, 4,4 und 7,0 s). Abwechslung kommt aus der
  Reihenfolge und den knappen Momenten.
- CUPCAKE TOWER (15.12.) hatte schon das Teil ROULETTE mit roten Fächern. Das Finale sieht anders aus (großes Rad am
  Kamin), das Wort `RED POCKET` kommt aber in beiden vor.
- Ton: Für `RED POCKET` gibt es nur das weiche Plopp; ein Klicken beim Drehen des Rads fehlt.
- Kamin, Strümpfe, Kerzen, Feuer und Teppich sind nur Bild; Körper ist nur der Ring.
