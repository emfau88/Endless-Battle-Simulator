# Murmel-Liga · Weihnachts-Short SANTA IS DROPPING GIFTS (23.12.2026)

Auftrag des Nutzers vom 23.12.2026: ein Weihnachts-Short, der nicht wie STORM TOWER wirkt und bei dem in den ersten
Sekunden niemand ausscheidet. Stand: am 23.12. vom Nutzer freigegeben, ganz exportiert (21,8 s, 60 fps, −23,2 LUFS,
Prüfung OK) und veröffentlicht.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Strecke und Regel | `src/scenarios/knockout/levels/santa.js` | Level `santa`, 12 Murmeln, reines Rennen im Zickzack ohne Ausscheiden, Ziel ist der Kamin. Baustein `santa`: Der Schlitten fliegt mit, etwa alle 1,3 s ein Geschenk. Grün hilft (`TURBO`, `ROCKET`), Rot stört (`BONK`, `SNOW BOMB`, `FROZEN`), einmal Gold (`SWAP`: Platztausch mit der Führenden). Plan aus eigenem Seed-Strom, Zustand im Hash und im Sichern. Verdeckte Regie: ab 58 % der Strecke treffen rote die Führende und grüne die Plätze 2 bis 5 |
| Bild | `levels/santa-art.js`, Haken in `renderer.js` | Weihnachtsnacht mit Sternen, Schnee, Tannen, Hütten und Lichterketten; Schlitten mit zwei Rentieren; Geschenke mit Marke am Ziel; eigene Wirkung je Art; Haus im Schnitt mit Kamin, Baum und Strümpfen. Eigene schlanke Anzeige in der Schutzzone |
| Kamera | `levelsim.js` | `focus()` fragt bei `santa` das Level |
| Ton | `marblekit.js` | Vorhandene Kit-Klänge für `BONK`, `SNOW BOMB`, `FROZEN`, `SWAP`; kein Einsammel-Klang für bloße Sprünge und Tempostreifen |
| Sprungprobe | `scripts/knockout-seek.mjs` | Beide Zeichenflächen werden vor dem Vergleich einmal benutzt (siehe unten) |

## Messwerte

270 Läufe (Seeds 1 bis 270), nur Simulation: Länge 17,5 bis 24,3 s (Median 21,3 s), keine Anstöße, keine Hänger,
niemand scheidet aus. In 171 Läufen liegen die ersten zwei weniger als 0,4 s auseinander. In 96 Läufen lag die
Siegerin 3 s vor dem Ziel noch nicht vorn. Der Goldtausch bringt in 125 Läufen den Sieg.

**Gewählt: Seed 100** (21,3 s). SUNNY ist 10 s vor dem Ziel Fünfte und 3 s davor Dritte, bekommt als Letztes die
Rakete und gewinnt mit 0,06 s Vorsprung. Alle sechs Geschenkarten kommen vor.

## Geprüft

- Neuer Test in `test/knockout-liga.test.mjs` (Seed 100, alle Arten, Rakete entscheidet, Laden gleich), dazu die Tests
  zu Sound-Kit, LAVA, SNAKE PIT und STORM TOWER. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz.
- Sprungprobe: zehn Zeitpunkte in `santa` und zwei in STORM TOWER pixelgleich.
- **Berichtigung der Sprungprobe:** Sie meldete zuerst einen Fehler, immer nur beim ersten Zeitpunkt. Ursache war nicht
  die Zeichnung: Beide Bilder bestehen aus denselben 1.122 Zeichenschritten, der Unterschied bleibt auch nach `reset()`.
  Chromium glättet Kanten im ersten Bild einer neuen Zeichenfläche anders. Gegenprobe mit einem absichtlich hängen
  gebliebenen Ausschnitt: Die Probe meldet weiterhin `FEHLER`.

## Grenzen

- Der Bildteil ist nur für 9:16 gestaltet.
- In den ersten 1,5 s liegt das Schild LUCKY / TROUBLE über einem Stück der obersten Rampe.
