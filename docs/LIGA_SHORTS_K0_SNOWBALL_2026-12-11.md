# Murmel-Liga · Kurzformat K0: neuer SNOWBALL TOWER mit Finale SNOWBALL! (11.12.2026)

Paket K0 aus dem [Plan für das Kurzformat](LIGA_SHORTS_KURZFORMAT_2026-12-11.md). Der Nutzer hat den Start am
11.12.2026 freigegeben. Ziel: Der neue SNOWBALL TOWER (20 bis 25 s, eigenes Ende) ersetzt den langen SNOWBALL TOWER.

## 1 · Umfang

| Teil | Datei | Was |
|---|---|---|
| Kurzformat-Schalter | `src/scenarios/knockout/levels/sprint.js` | Vorlage `o.v = 3`: zwei Teile, dann ein Finale aus dem Baukasten (`o.final`). 16 Murmeln (16 → 8 → 4 → 1), Pause an der Schleuse 0,5 s, Siegerkarte 1,2 s mit dem Text des Finales. Anzeige und Ton wie die Vorlage V2. Startplätze 90 statt 24 von den Wänden weg (siehe Abschnitt 3) |
| Finale-Baukasten, F1 | `src/scenarios/knockout/levels/finales.js` (neu) | **SNOWBALL!**: drei Abfahrten im Zickzack, oben wartet ein Riesenschneeball hinter einem Holzkeil. Wen er berührt, die steckt im Ball (`SNOWBALLED`), der Ball wächst etwas. Die Erste im Ziel gewinnt (`NAME ESCAPED!`) |
| Jäger-Logik | `src/scenarios/knockout/levelsim.js` | Baustein `chaser`: rollt 0,6 s nach der Freigabe los, bis 900 E/s; liegt er mehr als 5 Murmeln hinter der Letzten, 1,3-mal schneller. Verdecktes Drehbuch: Vor dem Sieg darf er die nächste erst 1,6 und 3,6 s nach seinem Start holen, höchstens zwei, nie die Führende, eine je Schritt; vor Geschützten bleibt er eine halbe Murmel dahinter. Nach dem Sieg holt er, wer noch nicht im Ziel ist. Zustand im Sichern und Laden |
| Aus-Art | `src/scenarios/knockout/liga.js` | `snowball`: SNOWBALLED (Familie Jäger) |
| Bild | `art.js`, `renderer.js` | Schneeball mit Klumpen, die mitdrehen, gefangenen Murmeln im Ball, Schneestaub hinter ihm, Keil, Schneehaufen am Ende. Siegerkarte nach `show.win`; im Finale die Regelzeile statt „4 MARBLES. ONE WINNER.“, nur wenn das Finale eine hat |
| Turm | `sprint.js` | `snowball`: SPEED STRIP, ICE BOWL, Finale SNOWBALL!; Frage im ersten Bild `RUN FROM THE SNOWBALL!`; neue Regelzeile `WAIT FOR THE DOOR` für ICE BOWL |
| Test | `test/knockout-liga.test.mjs` | Aufbau, Seed 78 wie gemessen, Länge 20 bis 25 s, erstes Ereignis unter 3 s, zwei Gefangene vor dem Sieg, nie die Siegerin, Sichern mitten in der Verfolgung gibt dasselbe Rennen, alte Türme unverändert |

Der lange SNOWBALL TOWER (`snowtower`) bleibt zum Nachrechnen im Code.

## 2 · Messwerte

Alle Werte aus der Simulation (Seed-Suche über 250 Läufe, Seeds 1 bis 250).

| Wert | Ergebnis |
|---|---|
| Länge bis zum Ende, Median | 19,8 s (alle 250 Läufe unter 25 s) |
| Finale ab Freigabe bis Sieg, Median | 6,6 s |
| Läufe ohne Schubs, ohne Hänger | 250 von 250 |
| Zwei Gefangene vor dem Sieg | 250 von 250 (im Mittel 4,4 und 2,3 s vor dem Sieg) |
| Zielfoto | 8 von 250 |
| Erstes Ereignis (SPEED STRIP) | nach gut 1 s |

**Gewählt: Seed 78.** GOLDIE übernimmt im Finale die Führung und gewinnt im Zielfoto gegen COBALT, der Ball rollt
knapp vier Murmeln dahinter. Länge 20,1 s, Hash `66d3bdf3`. Ersatz: Seed 70 (ROSIE, Zielfoto, 21,3 s, `5390431c`).

## 3 · Unterwegs geändert

- **Reihenfolge der Teile:** Im Plan stand ICE BOWL vor SPEED STRIP. ICE BOWL hat kein eigenes Ereignis; das erste kam
  so erst nach 8 s. Mit SPEED STRIP zuerst kommt es nach gut 1 s, der Short wird rund 1,5 s kürzer.
- **Startplätze:** Mit 16 Murmeln verkeilten sich in jedem Lauf die beiden äußersten links über dem Scharnier der ersten
  Klappe und bekamen einen Schubs. Im Kurzformat liegen die Plätze jetzt 90 statt 24 von den Wänden weg; danach kein
  Schubs mehr in 250 Läufen. Die alten Türme behalten 24.
- **Grenze des Balls:** Im Finale gibt es keine Quote, die Fallen-Regel `trapsAt` greift dort nicht. Der Ball zählt
  seine Fänge deshalb selbst. Ohne feste Zeiten holte er beide gleich nach der Landung, 5 bis 6 s vor dem Ziel.

## 4 · Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 24 von 24 |
| `node --test test/knockout.test.mjs` | 8 von 8 |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 |
| `npm run golden` | 36 Fälle identisch mit der Referenz |

Nicht gelaufen: der vollständige `npm test`.

## 5 · Grenzen

- Der Ball ist erst ab dem zweiten Teil im Bild (Vorschau der Kamera auf das Finale); im ersten Bild steht nur die Frage.
- Seine Fangzeiten sind fest; welche Murmel er holt und wie knapp das Ziel wird, entscheidet das Rennen.
- Der Kurzformat-Schalter ist schon die Vorlage aus K1. Offen in K1: Seed-Suche mit Grenze 25 s und Entscheidung in
  den letzten 2 s im Casting-Skript (für K0 lief sie mit einem eigenen Hilfsskript).
- Nur ein Finale im Baukasten (F1); die übrigen folgen in K3.
