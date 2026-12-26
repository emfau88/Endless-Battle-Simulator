# Scrap Wars: Roboter-Pokal „4 ROBOTS, 4 ARENAS, 1 CHAMPION“ (24.12.2026)

Drittes Langvideo aus dem [Plan](LANGVIDEOS_PLAN_2026-12-24.md) (Abschnitt 5, Pakete R0 bis R3). Der Pokal ist ein eigener
Ablauf (`episodeMode: 'cup'`). Endlos, Turnier und Short rechnen und zeichnen unverändert.

## Ablauf

| Teil | Inhalt |
|---|---|
| Auftakt, 8 s | alle vier Roboter und der Pokal ab dem ersten Bild, jeder kurz im Licht, dann „PICK YOUR ROBOT!“ |
| Arena 1 bis 3 | Scrapyard, Foundry, Crossroads mit je vier Runden zu viert, ein Punkt je Sieg; Runde 4 ist „ROCKET RUSH“ (Raketen ab 1,8 s, Nachschub alle 3 s) |
| Werkstatt, 8 s | nach jeder Arena ein Ausbauteil je Roboter, sichtbar am Roboter; nach der dritten hat jeder alle drei |
| Stechen | nur bei Punktgleichheit um einen Finalplatz |
| Finale | die besten zwei auf Sunny Yard, wer zuerst zwei Runden gewinnt |
| Siegerbild, 22 s | Sieger mit Pokal und Konfetti links, rechts ab x = 1060 ruhige Fläche für zwei Videokarten |

Figuren: BLAZE (Kettenpanzer mit Räumschild und Hörnern), ZIGGY (sechsbeinige Spinne mit einem großen Auge), NUGGET
(Kugelbauch mit Propellermütze), PICKLE (Gurke auf dem Einrad mit Fliegerbrille). Eigene Blicke, eigener Siegestanz; beim K.o.
springt der Kopf ab. Die Trefferfläche ist unverändert. Jede Arena hat eine eigene Bodenfarbe, die kein Roboter trägt.

## Fahren (R0): Stehen und ständiges Neuentscheiden

Gemessen je Roboter und Minute, 25 bis 50 Runden je Zeile, alte Raketen-Regeln gegen Pokal:

| Karte | steht | längster Stopp | Kehrtwenden | Ziel unterwegs verworfen, neue Richtung | Tempo |
|---|---|---|---|---|---|
| Scrapyard | 21,3 → 4,4 % | 5,6 → 1,4 s | 13,7 → 7,1 | 7,4 → 6,6 | 71 → 100 |
| Foundry | 23,5 → 3,4 % | 5,2 → 1,4 s | 12,6 → 8,0 | 7,5 → 6,0 | 69 → 101 |
| Crossroads | 22,5 → 3,4 % | 4,8 → 1,7 s | 12,7 → 7,3 | 7,2 → 5,9 | 70 → 100 |
| Sunny Yard | 21,1 → 3,8 % | 6,0 → 1,1 s | 13,6 → 7,4 | 7,7 → 6,9 | 72 → 99 |

(Tempo in Arena-Einheiten je Sekunde.) Was sich im Pokal geändert hat:

- **Beim Ziel bleiben:** Eine gewählte Stellung wird zu Ende gefahren. Bisher wurde sie verworfen, sobald der Gegner sich
  bewegte, die Sicht kurz weg war oder nachgeladen wurde.
- **Durchrollen:** Kurz vor dem Ziel wird schon die nächste Stellung gewählt, möglichst in Fahrtrichtung.
- **Rückwärtsgang** für kurze Wege nach hinten statt einer Drehung auf der Stelle.
- **Stau:** Wer 0,25 s Nase an Nase steht, setzt zurück und fährt woanders hin.

Die übrigen Richtungswechsel haben meist einen sichtbaren Grund: Eine Rakete liegt bereit, oder ein anderer Roboter steht im
Weg. Der Wert ist nur leicht gesunken.

## Tempo und Ausgewogenheit

Schaden für den neuen Fahrstil neu eingestellt (50 Runden je Zeile, Siege BLAZE/ZIGGY/NUGGET/PICKLE):

| Karte | Runde (Median) | erster K.o. | Siege |
|---|---|---|---|
| Scrapyard, Rush | 33,3 s, 29,1 s | 10,4 s, 9,7 s | 12/17/11/10, 13/12/10/15 |
| Foundry, Rush | 29,0 s, 26,4 s | 9,3 s, 9,6 s | 9/13/13/15, 14/13/10/12 |
| Crossroads, Rush | 30,7 s, 27,5 s | 9,5 s, 9,2 s | 13/11/13/13, 7/12/18/13 |
| Duell auf Sunny Yard | 19,8 s | | |

Über 250 Pokale: Pokalsiege 65/70/61/54, Rundensiege 617/882/756/740 (ZIGGY gewinnt etwas öfter, BLAZE seltener), 95
Stechen, Länge im Median 541 s, größter Hänger 0,6 s.

## Seed 226

`node scripts/scrap-cup-casting.mjs --from 1 --to 250` sucht nach festen Bedingungen: zweiter Finalplatz vor Runde 12 offen, jeder
gewinnt mindestens eine Runde, Finale über drei Runden, Sieger mit höchstens 35 % Leben, Länge 9:00 bis 10:30, keine Hänger. 51 von
250 erfüllen alles. Gewählt ist 226, in Reserve sind 144 und 54. Gerechnet wird in Chromium wie beim Export; Node rechnet minimal
anders und kann einen anderen Sieger liefern.

| Zeit | Was passiert |
|---|---|
| 0:08 | Scrapyard: PICKLE, NUGGET und zweimal ZIGGY, einmal davon mit fast 0 % Leben |
| 2:33 | Foundry: PICKLE gewinnt zweimal, ZIGGY zieht gleich, BLAZE holt in der Raketenrunde den ersten Punkt |
| 4:59 | Crossroads: NUGGET mit 6 %, PICKLE geht in Führung, BLAZE holt auf |
| 6:30 | Runde 12: NUGGET liegt mit BLAZE auf dem letzten Platz, gewinnt und rettet sich ins Stechen |
| 7:20 | Stechen: NUGGET schlägt ZIGGY |
| 7:54 | Finale: PICKLE gewinnt die erste Runde mit 5 %, NUGGET die zweite |
| 8:55 | Entscheidung: NUGGET gewinnt mit 11 % Leben |
| 9:19 | Siegerbild bis 9:41 |

Länge 581,13 s. Kapitel stehen in der JSON-Begleitdatei und verraten den Sieger nicht.

## Dateien

`src/scenarios/scrap/cup.js` (Ablauf und Regeln), `cup-art.js` (Figuren), `cup-renderer.js` (Anzeige und Szenen),
`scripts/scrap-cup-casting.mjs`, `presets/production/scrap-cup.json`; kleine Haken in `scrap.js` und `episode.js`. Ton: die
Klänge der Mischung `soft-v1`, dazu Auftritt, Ausbauteil und Punkt aus vorhandenen Dateien, tief gestimmt.

## Geprüft

- Alle Scrap-Tests grün: `scrap`, `scrap-v4`, `scrap-long` (mit drei neuen Pokal-Tests), `scrap-browser`, `scrap-optics`,
  `scrap-hud`, `scrap-labels`, `scrap-geometry`, `scrap-material-art`, `scrap-robot-art`, `scrap-short`, `audio-scrap-soft`,
  dazu `audio-materials`, `presets` und `presets-export-scrap`.
- Sprungprobe des Pokals an fünf Zeitpunkten (Auftakt, Kampf, Werkstatt, Finale, Siegerbild): Bilder identisch.
- `npm run golden`: 36 Fälle identisch mit der Referenz. `scripts/scrap-map-hashes.mjs`: 6 Karten identisch.
- 20-Sekunden-Probe (1:31 bis 1:51) in 1080p60 mit Ton: Export-Prüfung OK, −20,5 LUFS, Spitze −6,0 dBFS. Die ganze Episode
  liegt bei −21,3 LUFS und damit im üblichen Bereich der weichen Scrap-Mischung.
- Ganzer Export: 581,1 s, 1080p60, −21,3 LUFS, Spitze −6 dBFS, Prüfung OK; Bilder alle 12 s und vier Schlüsselszenen
  angesehen.
- Nicht gelaufen: der vollständige `npm test`. Offen ist das Hörurteil. Am 25.12. freigegeben und für den 10.01.2027 geplant.

## Grenzen

- Der Ton ist nur gemessen, nicht angehört.
- Roboter stehen im Nahkampf oft dicht beieinander; dann überdecken sich Namensschilder kurz.
- Das Hochformat ist eingepasst, aber nicht eigens gestaltet; das Video ist für 16:9 gedacht.
