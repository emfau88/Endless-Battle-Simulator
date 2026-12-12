# Murmel-Liga · Kurzformat: ICE TOWER mit Finale THIN ICE (12.12.2026)

Short Nr. 6 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 12.12.2026 freigegeben (Ziel: Veröffentlichung Donnerstag, 17.12., 17:00). Enthält eine kurze Fassung von
FREEZE RAY (K2), das neue Finale F7 (K3) und den Turm selbst (K4). Ziel: 20 bis 25 s, eigenes Ende, Entscheidung in den
letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurze Fassung | `src/scenarios/knockout/levels/gallery-liga4.js` | **FREEZE RAY** mit `o.short`: Der Strahl blitzt öfter (alle 0,45 statt 0,7 s, je 0,2 statt 0,25 s lang), damit das erste Einfrieren früh kommt. In der Teile-Galerie bleibt die lange Fassung |
| Finale F7 | `src/scenarios/knockout/levels/finales.js` | **THIN ICE**: Die Vier fallen auf eine Eisscholle aus sieben Platten über einem zugefrorenen See. Die Scholle schaukelt, die Murmeln wiegen mit. Immer wieder neigt sie sich zu einer Seite, die Reihe rutscht an diese Kante, die äußere Platte zittert, reißt sichtbar, kippt nach außen und versinkt. Wer darauf liegt, fällt ins Wasser (`THE ICE BROKE`). Manchmal rutscht die Murmel an der Kante im letzten Moment nach innen, und die Platte bricht leer (`CLOSE CALL`). Die Letzte auf dem Eis gewinnt (`NAME SURVIVED!`). Regelzeile `STAY ON THE ICE` |
| Logik | `src/scenarios/knockout/levelsim.js` | Baustein `icef` mit verdecktem Drehbuch aus dem Seed: Reihenfolge der Brüche (Seite je Bruch, wechselt meist) und welche davon knapp ausgehen (einer, mit 25 % zwei, nie der letzte). Wer fällt, ergibt sich aus der Reihe auf der Scholle. Die Murmeln werden nur längs der Scholle gelenkt (Feder zum Platz in der Reihe, beim Rutschen zur Kante schneller). Bruch alle 1,3 s ab 1,75 s nach der Landung der Ersten; 1,15 s vorher neigt sich die Scholle, 0,55 s vorher reißt die Platte. Fällt die Vorletzte gerade, bricht nichts mehr; die Siegerin rollt danach zur Mitte des Rests. Zustand im Hash, im Sichern und Laden |
| Bild | `art.js`, `renderer.js` | **See im Schnitt**: Wasser von hell nach tief dunkel, wiegende Lichtstrahlen, aufsteigende Bläschen, Grund mit Steinen und Halmen. **Ufer** links und rechts aus Fels mit Schnee und je einer Tanne, links ein Holzschild `THIN ICE!`. **Eisplatten** dick, durchscheinend, mit Schnee obenauf, Glanzstreifen, Luftblasen und dunklerem Saum; beim Warnen zittert die Platte, ein Riss wächst von oben nach unten und verzweigt sich. **Vorn** liegt das Wasser mit Wellenlinie über allem, was eintaucht; beim Bruch fliegen Splitter, die Platte schlägt mit Wasserkrone und Tropfen auf, Ringe laufen aus, von der sinkenden Platte steigen Bläschen. Wer hineinfällt, macht Spritzer und Ringe. Alles aus Zeit, Zustand und Meldungen (Seek-Regel) |
| Kamera | `finales.js` | Die Kamera steht im ganzen Finale still; Scholle und Wasserspiegel liegen bei gut der Hälfte der Bildhöhe, weit über dem unteren Fünftel |
| Turm | `sprint.js` | `ice`: FREEZE RAY (kurz), BLOWER, Finale THIN ICE; Winterwelt, Frage `WHO FALLS THROUGH THE ICE?`, Regelzeilen `DON'T GET FROZEN` und neu `CROSS WHILE IT BLOWS` |
| Aufräumen | `liga.js` | Doppelter Eintrag `drain` in den Aus-Arten entfernt (gleicher Wert, ohne Wirkung) |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 155 wie gemessen, Länge 20 bis 25 s, Sieg in den letzten 2 s, erstes Ereignis unter 3 s (FROZEN SOLID), Drehbuch (VIOLET entkommt zweimal, COCOA, STEEL und LIME fallen, die Siegerin bleibt oben), Sichern nach dem zweiten Bruch gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 270 Läufe (Seeds 1 bis 270) mit dem fertigen Stand, alle Werte aus der Simulation.

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 21,7 s (min 18,1 s, max 25,1 s; 263 von 270 zwischen 20 und 25 s) |
| Beginn des Finales, Median | 13,6 s; das Finale dauert bis zum Sieg im Median 6,6 s (3,9 bis 7,9 s) |
| Läufe ohne Schubs, ohne Hänger | 263 von 270 |
| Drei fallen im Finale ins Wasser | 270 von 270; die Siegerin fällt nie hinterher |
| Knappes Entkommen geplant | einmal in 203, zweimal in 67 Läufen |
| `CLOSE CALL` gezeigt | einmal in 199, zweimal in 65, keinmal in 6 Läufen |
| Halten nach dem Sieg | 1,2 s |
| Erstes Ereignis bis 3 s | 136 von 270 (Median 2,9 s, meist FROZEN SOLID) |
| Aus-Arten zusammen | FROZEN SOLID 519, THE ICE BROKE 810, zu spät 2721 |

Alle Grenzen zugleich (Länge, erstes Ereignis bis 3 s, kein Stoß, drei Brüche mit Opfer, mindestens ein `CLOSE CALL`,
die Siegerin bleibt oben): 125 Seeds. In 54 davon ist die Siegerin selbst einmal knapp entkommen.

**Gewählt: Seed 155.** Erstes Ereignis nach 2,3 s (RUBY FROZEN SOLID), danach FERN. Im Finale entkommt VIOLET zweimal
knapp (`CLOSE CALL`), dazwischen fallen COCOA und STEEL ins Wasser; zuletzt bricht die Platte unter LIME, und VIOLET
gewinnt als Letzte auf dem Eis. Länge 22,9 s, Hash `9746b4df`. Die bisherigen Siegerinnen der Shorts (GOLDIE, MINT,
SUNNY, COBALT, ONYX) sind nicht dabei. Ersatz: Seed 217 (AQUA kommt als Vierte ins Finale, entkommt knapp und gewinnt,
22,0 s, `27edc5aa`) und Seed 194 (COCOA als Vierte, ein knappes Entkommen, 21,6 s, `96b9257d`).

## 3 · Unterwegs geändert

- **Reihenfolge der Teile:** Mit FREEZE RAY zuerst kommt das erste Einfrieren im Median nach 3,2 s, mit BLOWER zuerst
  nach 3,5 s (je 10 Läufe, Finale noch als Platzhalter). FREEZE RAY bleibt vorn, wie im Plan.
- **Kurzes FREEZE RAY:** Ein höher hängender Strahler (`top` 2,4) brachte Stöße und längere Läufe; zurückgenommen. Nur
  der Takt ist kürzer.
- **Frage am Anfang:** Im Plan stand `DON'T GET FROZEN!`. Die Regelzeile von FREEZE RAY sagt fast dasselbe direkt
  darunter. Jetzt fragt der Anfang nach dem Finale: `WHO FALLS THROUGH THE ICE?`.
- **Scholle tiefer:** Zuerst lag sie 3,4 Murmeln unter der Schleuse. Dann reichte die offene Klappe der Schleuse fast
  bis auf die Scholle, zwei Murmeln blieben daran hängen. Jetzt 4,5 Murmeln darunter.
- **Neigen vor dem Reißen:** Zuerst neigte sich die Scholle erst mit dem Riss. Dann kam die Reihe oft nicht rechtzeitig
  an die Kante, und die Platte brach leer. Jetzt neigt sie sich 1,15 s vor dem Bruch, und die Reihe rutscht schneller.
- **Kein Bruch, während die Vorletzte fällt:** Zuerst begann schon der nächste Bruch, während die Vorletzte noch fiel.
  Die Scholle blieb geneigt, und die Siegerin rollte nach dem Sieg ins Wasser.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 29 von 29 bestanden |
| `node --test test/knockout.test.mjs` | 8 von 8 bestanden |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 bestanden |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Galerie FREEZE RAY, BLOWER und Probe-Turm D | Hash gleich wie auf `main` |

Nicht gelaufen: der vollständige `npm test`.

**Export:** `node export.mjs --config <Eingabe mit levelId ice, Seed 155, 60 fps>`: 23,4 s, 1080×1920, 60 fps, mit
Ton; Prüfung des Exporters OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer, Simulationszustand). Zehn Bilder aus dem
fertigen Video angesehen: Frage, Einfrieren, BLOWER, Finale, beide knappen Entkommen, Siegerkarte. Nach dem Ja des Nutzers
hochgeladen und für Donnerstag, 17.12.2026, 17:00 geplant.

## 5 · Grenzen

- Wer fällt, legt das Drehbuch fest (Seite und Reihenfolge der Brüche); die Murmeln werden dafür längs der Scholle
  gelenkt. Ohne Lenkung kämen sie nicht verlässlich an die Kante.
- In 6 von 270 Läufen war ein knappes Entkommen geplant, aber keines zu sehen (die Murmel lag nicht an der Kante).
  Gewählt wird nur unter den übrigen Seeds.
- In 7 von 270 Läufen gab es einen Stoß oder Hänger; wo, ist nicht untersucht. Diese Seeds scheiden aus.
- Der Klang beim Bruch: `THE ICE BROKE` spielt das Eis-Krachen erst, wenn die Murmel im Wasser versinkt, rund 0,5 s
  nach dem Riss. Beim knappen Entkommen klingt der Glücks-Ton. Ein eigener Ton im Moment des Bruchs fehlt.
- Ufer, Schild, Grund, Lichtstrahlen und Spritzer sind nur Bild; Körper sind die sieben Platten.
