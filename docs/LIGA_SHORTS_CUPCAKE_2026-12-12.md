# Murmel-Liga · Kurzformat: CUPCAKE TOWER mit Finale MUSICAL CUPS (12.12.2026)

Short Nr. 4 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md), Abschnitt 5. Der Nutzer hat den
Start am 12.12.2026 freigegeben (Ziel: Veröffentlichung Dienstag, 15.12., 17:00). Enthält Teile aus K2 (kurze Fassungen
von ROULETTE und TOASTER), K3 (Finale F5) und K4 (der Turm selbst). Ziel: 20 bis 25 s, eigenes Ende, Entscheidung in
den letzten 2 s.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurze Fassungen | `src/scenarios/knockout/levels/gallery-liga3.js` | **ROULETTE** mit kürzerem Einlauf (1,0 statt 2,2 Murmeln), schnellerem Rad (0,85 statt 0,55 Umdrehungen je s) und einer statt zwei Reihen Nägel. **TOASTER** mit steileren Bahnen (25 statt 20 Grad) und schnellerem Takt (0,7 statt 0,8 s). Die Teile lesen `o.short`; in der Teile-Galerie bleiben die langen Fassungen |
| Finale F5 | `src/scenarios/knockout/levels/finales.js` | **MUSICAL CUPS**: Die Vier fallen auf ein Muffinblech mit drei Bechern, das auf einem Tortenständer schaukelt. Solange die Musik spielt, rollen sie als Reihe hin und her; die Becher sind zu. `MUSIC STOPS!`: Alle stürzen zu den Bechern, ein Becher öffnet sich erst, wenn seine Murmel genau darüber steht. Wer übrig bleibt, rollt ans Ende, das Blech kippt, die Zuckerstange klappt weg, und sie fällt in die Teigschüssel (`NO CUP`). Runde 2: Die Becher werfen die Drei wieder hoch, die äußeren bekommen einen Deckel, nur der mittlere bleibt. Die Musik stoppt noch einmal, beide Nächsten stürzen hin, wer darin sitzt, gewinnt. Siegerkarte `NAME GOT THE CUP!`, Regelzeile `NO CUP = OUT` |
| Logik | `src/scenarios/knockout/levelsim.js` | Baustein `cupsf` mit verdecktem Drehbuch aus dem Seed: wann die Musik in Runde 1 stoppt (nach 1,9, 2,1 oder 2,3 s) und wer in Runde 2 den Becher bekommt. Gelenkt wird nur das Tempo längs des Blechs (Feder mit Dämpfung und Grenze), sonst rechnet die Physik. In Runde 1 bekommt jede in ihrer Reihenfolge einen Becher; übrig bleibt die Murmel am Rand, bei der die Wege der anderen kürzer sind. In Runde 2 stoppt die Musik, sobald die ausgeloste Murmel knapp neben dem Becher liegt und ihre Nachbarin auf der anderen Seite etwas weiter weg ist; die Zweite kommt eine Murmelbreite daneben zum Stehen. Die Krone trägt im Finale erst, wer den letzten Becher hat. Zustand im Hash, im Sichern und Laden |
| Bild | `art.js`, `renderer.js` | **Muffinblech** aus Silber mit gerolltem Rand und Wannen, Papierförmchen in Rosa, Zitrone und Mint, deren Boden mit dem Becher sinkt; die Murmel im offenen Becher sitzt im Förmchen wie ein Cupcake (vorderer Rand vor der Murmel). Zuckerstangen als Tore mit Haken nach außen. **Tortenständer** aus rosa Porzellan mit Goldring, darauf ein Bügel bis unter das Blech. **Teigschüsseln** in Hellblau mit Streifen, Vanilleteig mit Erdbeer-Wirbel, Spritzer beim Hineinfallen (Form der Schokoladenschüssel aus FINAL JUMP mit eigenem Farbsatz). **Grammophon** links: Holzschrank mit Kurbel, Platte mit wanderndem Glanz, Tonarm hebt sich beim Stopp, rosa Trichter mit Goldrand, Noten steigen nur, solange die Musik spielt. In Runde 2 leuchtet der letzte Becher, beim Sieg golden mit Konfetti aus dem Becher |
| Kamera | `finales.js` | Kurzer Weg 4,5 Murmeln unter der Schleuse: Die Kamera steht im ganzen Finale still, Blech und Schüsseln liegen über dem unteren Fünftel des Bildes, wo YouTube Titel und Knöpfe einblendet |
| Turm | `sprint.js` | `cupcake`: ROULETTE (kurz), TOASTER (kurz), Finale MUSICAL CUPS; Lebkuchen-Bäckerei, Frage `WHEN THE MUSIC STOPS …`, Regelzeilen `RED POCKET = OUT` und `POP UP AND OVER` |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 60 wie gemessen, Länge 20 bis 25 s, erstes Ereignis unter 3 s (RED POCKET), GREEN POCKET, Drehbuch (zweimal MUSIC STOPS!, COBALT ohne Becher, AQUA vor STEEL im letzten Becher), Sichern nach dem ersten Stopp gibt dasselbe Rennen, Galerie-Teile unverändert |

## 2 · Messwerte

Seed-Suche über 250 Läufe (Seeds 1 bis 250) mit dem fertigen Stand, alle Werte aus der Simulation.

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 23,3 s (min 20,9 s, max 26,0 s; 245 von 250 zwischen 20 und 25 s, 5 darüber) |
| Beginn des Finales, Median | 15,8 s; das Finale dauert bis zum Sieg im Median 6,3 s (5,7 bis 6,9 s) |
| Läufe ohne Schubs, ohne Hänger | 245 von 250 (5 mit einem Stoß im kurzen Einlauf der ROULETTE) |
| Sieg im letzten Becher | 250 von 250 |
| Genau eine ohne Becher in Runde 1 (NO CUP) | 250 von 250; das Blech kippt im Median 0,8 s nach dem Stopp |
| Runde 2 stoppt im gesuchten Moment | 181 von 250; sonst nach 1,8 s Wartezeit (dann gewinnt die Nähere) |
| Die Zweite steht beim Sieg neben dem Becher | im Median 1,1 Murmeln von der Mitte |
| Siegerin kam als Dritte oder Vierte ins Finale | 138 von 250 |
| Erstes Ereignis bis 3 s | 17 von 250 (bis 3,5 s: 41; bis 4 s: 68; Median 5,3 s) |
| GREEN POCKET | in 25 Läufen |
| Aus-Arten | RED POCKET, TOO SLOW und NO CUP in 146 Läufen, nur TOO SLOW und NO CUP in 104 |
| Kippt nach rechts / links | 213 / 37 |

Alle Grenzen zugleich (Länge, erstes Ereignis bis 3 s, kein Stoß, Runde 2 im gesuchten Moment): 14 Seeds.

**Gewählt: Seed 60.** Erstes Ereignis nach 2,6 s (LIME in RED POCKET), dazu GREEN POCKET für ONYX. Im Finale hat COBALT
keinen Becher und fällt in die rechte Teigschüssel. In Runde 2 stoppt die Musik, als AQUA näher am letzten Becher liegt
als STEEL; AQUA springt hinein, STEEL bleibt eine Murmelbreite daneben. AQUA kam als Letzte ins Finale. Länge 22,2 s,
Hash `3c03befc`. Ersatz: Seed 201 (VIOLET vor MINT, 22,6 s, `3796f802`) und Seed 59 (GHOST vor ONYX, 23,5 s,
`33bb94e9`).

## 3 · Unterwegs geändert

- **Reihenfolge der Teile:** Im Plan stand TOASTER vor ROULETTE. Mit dem TOASTER zuerst kam das erste Ereignis erst nach
  rund 9,5 s, weil der TOASTER keine Meldungen hat. Jetzt ROULETTE zuerst.
- **Kurze ROULETTE:** Auch mit ROULETTE zuerst lag das erste Ereignis bei rund 4 s. Kürzerer Einlauf, schnelleres Rad
  und nur eine Reihe Nägel bringen es auf rund 3 s, wenn die ersten in ein rotes oder grünes Fach fallen.
- **Lager unter dem Blech:** Zuerst drehte sich das Blech um die Mitte seiner Oberfläche. Dort liegt aber der mittlere
  Becher, ein Ständer hätte nicht dazu gepasst. Jetzt dreht es um ein Lager 1,8 Murmeln tiefer, wie eine Wippe auf
  einem Tortenständer; beim Kippen weicht es dadurch etwas zur Seite aus.
- **Runde 2:** Zuerst stoppte die Musik, sobald der Becher zwischen zwei Murmeln lag, und das Los entschied, wer ihn
  bekommt. Dann gewann oft die Weitere, das sah falsch aus. Jetzt bekommt ihn die Nähere, und das Drehbuch wählt den
  Moment, in dem die ausgeloste Murmel die Nähere ist. In Runde 2 hält die Reihe mehr Abstand (2,2 statt 1,25
  Murmeln), damit beide sichtbar laufen.
- **Kamera tiefer:** Zuerst lagen die Teigschüsseln bei 85 bis 90 % der Bildhöhe, also unter den Einblendungen von
  YouTube. Jetzt bei rund 70 bis 77 %.
- **Keine Musik im Ton:** Das Grammophon spielt nur im Bild (Noten, Platte, Tonarm). Gemäß der Regel „keine Musik in
  Shorts“ läuft keine Melodie; beim Stopp klingt der Gong wie bei jedem Ereignis.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 27 von 27 bestanden |
| `node --test test/knockout.test.mjs` | 8 von 8 bestanden |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 bestanden |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Galerie ROULETTE, TOASTER, MUSICAL CUPS und Probe-Turm C | Hash gleich wie auf `main` |

Nicht gelaufen: der vollständige `npm test`.

**Export:** `node export.mjs --config <Eingabe mit levelId cupcake, Seed 60, 60 fps>`: 22,8 s, 1080×1920, 60 fps, mit
Ton; Prüfung des Exporters OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer, Simulationszustand). Nach dem Ok des
Nutzers hochgeladen und für Dienstag, 15.12.2026, 17:00 geplant.

## 5 · Grenzen

- Wer gewinnt, legen das Drehbuch (Zeitpunkt der Stopps) und die Lage der Murmeln fest, nicht ein echtes Wettrennen um
  den Becher. Das Rennen davor entscheidet, wer unter den letzten Vier ist.
- Das erste Ereignis kommt nur in 17 von 250 Läufen in den ersten 3 s (Median 5,3 s): In der ROULETTE hängt es davon ab,
  ob eine der ersten in ein rotes oder grünes Fach fällt. Gewählt wird nur unter diesen Seeds.
- Das Blech kippt in 213 von 250 Läufen nach rechts: Beim ersten Stopp steht die Reihe meist ähnlich.
- In 5 von 250 Läufen gibt es einen Stoß im kurzen Einlauf der ROULETTE (Stau über dem Rad).
- Das Grammophon, der Ständer, die Förmchen und die Schüsseln sind nur Bild; Körper sind das Blech mit Bechern, die
  Böden und die beiden Tore.
