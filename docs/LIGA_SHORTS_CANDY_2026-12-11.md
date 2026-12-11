# Murmel-Liga · Kurzformat: CANDY TOWER mit Finale FINAL JUMP (11.12.2026)

Short Nr. 2 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 11.12.2026 freigegeben. Enthält Teile aus K2 (kurze Fassungen von COIN PUSHER und MOGULS), K3 (Finale F3) und
K4 (der Turm selbst). Ziel: 20 bis 25 s, eigenes Ende, Entscheidung in den letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurze Fassungen | `src/scenarios/knockout/levels/gallery-liga.js` | **MOGULS** mit zwei statt drei Abfahrten. **COIN PUSHER** mit kürzerem Weg und schnellerem Schieber (Kante bei 660 statt 800, Takt 1,8 statt 3,0 s, Dach 300 statt 330). Die Teile lesen `o.short`; in der Teile-Galerie und in allen alten Türmen bleiben die langen Fassungen |
| Schalter | `src/scenarios/knockout/levels/sprint.js` | Jeder Teil eines Kurzformat-Turms (Vorlage v3) bekommt `short: true`. Teile ohne kurze Fassung achten nicht darauf (SNOWBALL TOWER bleibt bitgleich) |
| Finale F3 | `src/scenarios/knockout/levels/finales.js` | **FINAL JUMP**: Anlauf, Bogen zur Schanze, Sprung über einen Schokoladensee auf die Landebahn, kurz dahinter das Ziel. Zu kurz ist raus (`INTO THE CHOCOLATE`). Siegerkarte `NAME LANDED IT!`, Regelzeile `STICK THE LANDING` |
| Sprung-Logik | `src/scenarios/knockout/levelsim.js` | Baustein `jumper`: Verdecktes Drehbuch. Die Reihenfolge am Anlauf legt fest, wer welchen Sprung bekommt. Plan je Lauf aus dem Seed: die erste springt zu kurz, oft auch die zweite, dann eine sichere Landung, danach sicher, weit oder zu kurz. Auf dem Bogen wird das Tempo genau auf den Zielwert gebracht. Klebt eine Folgende an einer, die fallen soll, fällt sie mit (sonst schiebt sie die Vordere über den See). Zustand im Sichern und Laden |
| Aus-Art | `src/scenarios/knockout/liga.js` | `choco`: INTO THE CHOCOLATE (Familie Sturz) |
| Bild | `art.js`, `renderer.js`, `elements.js` | **Schokoladenschüssel**: Bonbon-Schüssel mit rosa Streifen, randvoll mit Schokolade (Glanz, langsamer Wirbel aus Milchschokolade, Nasen über den Rand, Fuß). Fällt eine hinein, spritzt eine Krone mit Tropfen auf und ein Ring läuft über die Oberfläche; der rote Aus-Ring entfällt dort. Aus-Karten stehen **unter** der Schüssel (Gruben-Wert `tagBelow`), sonst verdecken sie die Landung. Im Kurzformat verblassen die kleinen Karten ab dem Sieg in 0,3 s, damit die Siegerkarte frei steht |
| Turm | `sprint.js` | `candy`: COIN PUSHER (kurz), MOGULS (kurz), Finale FINAL JUMP; Süßigkeiten-Welt, Frage `WHO STICKS THE LANDING?` |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 184 wie gemessen, Länge 20 bis 25 s, erstes Ereignis unter 3 s, Zielfoto, Drehbuch (zwei zu kurz, die dritte gewinnt, letzter Sturz in den letzten 2 s), Sichern nach dem ersten Sprung gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 250 Läufe (Seeds 1 bis 250), alle Werte aus der Simulation.

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 21,6 s (max 24,2 s; 241 von 250 zwischen 20 und 25 s, 9 knapp darunter) |
| Teile | COIN PUSHER 7,8 s, MOGULS 8,2 s, Finale 4,4 s (Mediane) |
| Läufe ohne Schubs, ohne Hänger | 250 von 250 |
| Stürze in die Schokolade vor dem Sieg | in jedem Lauf: einer in 78, zwei in 168, drei in 4 |
| Vom Sprung der Siegerin bis zum Sieg | rund 0,7 s; die Entscheidung fällt in der letzten Sekunde |
| Zielfoto | 39 von 250 |
| Erstes Ereignis unter 3 s | 195 von 250 (COIN PUSHER schiebt die erste nach gut 2 s) |

**Gewählt: Seed 184.** FERN und ONYX springen zu kurz und landen in der Schokolade, MINT landet sicher und gewinnt im
Zielfoto gegen ROSIE (0,07 s). Länge 22,5 s, Hash `b169e384`. Ersatz: Seed 6 (RUBY, Zielfoto gegen EMBER, 21,7 s,
`25bc7a9d`).

## 3 · Unterwegs geändert

- **Schokolade (Rückmeldung des Nutzers zum Bilderbogen):** Der erste See war ein flacher brauner Kasten, „nicht so
  liebevoll gemacht“. Jetzt eine Bonbon-Schüssel voller Schokolade mit Spritzer beim Sturz (Abschnitt 1).
- **Reihenfolge der Teile:** Im Plan stand MOGULS vor COIN PUSHER. Mit MOGULS zuerst kam das erste Ereignis erst nach
  11 s. Mit COIN PUSHER zuerst kommt es nach gut 2 s.
- **Kurze Fassungen:** Ohne sie dauerten die Teile 11,5 und 8,2 s, der Short rund 26 s. Mit ihnen 7,8 und 8,2 s. Das
  Ziel aus dem Plan (6 bis 7 s je Teil) ist knapp verfehlt; der Short passt trotzdem in 20 bis 25 s.
- **Dach des Schiebers:** Noch höher gelegt (oben bei 200) blieben Murmeln unter dem Hals des Start-Trichters hängen;
  es bleibt bei 300.
- **Schanze:** Erst zu flach, sichere Landungen streiften die Kante. Lippe steiler, See breiter, Landebahn tiefer.
- **Rempler:** Eine dicht folgende Murmel schob die Vordere, die fallen sollte, über den See. Jetzt fällt die Folgende
  mit (Abstand unter 2,5 Murmeln).

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 25 von 25 |
| `node --test test/knockout.test.mjs` | 8 von 8 |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 |
| `npm run golden` | 36 Fälle identisch mit der Referenz |
| SNOWBALL TOWER Seed 78, LUCKY TOWER Seed 18, Galerie MOGULS und COIN PUSHER | Hash gleich wie auf `main` |

Die Tests liefen nach der neuen Schüssel noch einmal (Liga, Knockout, Browser: alle bestanden). Nicht gelaufen: der
vollständige `npm test`.

## 5 · Grenzen

- Das Ergebnis jedes Sprungs legt das Drehbuch fest, nicht die Physik allein. Wer welchen Platz am Anlauf hat,
  entscheidet das Rennen davor.
- Oft gewinnt die Dritte am Anlauf (zwei fallen vorher). Für Abwechslung sorgt der Plan je Seed: In 78 von 250 Läufen
  gewinnt die Zweite, in 168 die Dritte, in 4 die Vierte.
- Weite Sprünge landen manchmal erst an der Ziellinie oder dahinter; das sieht wie ein Sieg im Flug aus.
- Die Schüssel ist nur Bild; darunter liegt eine gewöhnliche Aus-Grube. Ihre Maße stehen in `art.js` (`chocBowl`),
  der Abstand der Karten in `finales.js` (`tagBelow`); wer die Schüssel größer macht, muss beides anpassen.
- Länge der Teile knapp über dem Ziel aus dem Plan (siehe Abschnitt 3).
