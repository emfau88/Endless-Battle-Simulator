# Murmel-Liga · Langvideo 10 MINUTE TIMER, MOST LAPS WINS (24.12.2026)

Zweites der drei Langvideos aus [LANGVIDEOS_PLAN_2026-12-24.md](LANGVIDEOS_PLAN_2026-12-24.md) (Abschnitt 4, Pakete T1 bis
T3). Stand: gebaut, Lauf gewählt, noch nicht ganz exportiert.

## Idee

Eine echte Uhr steht in der Bildmitte und läuft von 10:00 auf 0:00. Um sie dreht sich ein Mühlrad, das zwölf Murmeln
links hinaufträgt. Oben rollen sie durch den Rundenbogen, rechts durch das Tal hinunter und unten zurück ins Rad. Wer bei
0:00 die meisten Runden hat, gewinnt; bei Gleichstand, wer weiter ist. Niemand scheidet aus, das Bild bleibt fest.

| Wann | Was sich ändert |
|---|---|
| jede volle Minute | Das Tal klappt um: ZIG ZAG, WINDMILLS, TRAMPOLINES, BIG WAVES, MUSHROOM WOODS, TREADMILLS, TRAPDOORS, DRAWBRIDGES, TRAFFIC LIGHTS, FINAL MINUTE. Ein Zug fährt mit „9 MIN LEFT“ durchs Dorf |
| Sekunde 14 und 44 | Ein Stern erscheint. Wer ihn zuerst berührt, bekommt eine Runde geschenkt |
| Sekunde 30 bis 40 | TURBO WHEEL: Das Rad läuft schneller |
| letzte Minute | Runden und Sterne zählen doppelt, vier schnelle Bänder |
| letzte 10 s | weiches Ticken, der Ring pulsiert, die Tafel ordnet sofort |
| 0:00 bis Ende | Glocke, Feuerwerk, Siegerin im Rad; rechts ruhige Fläche für zwei Videokarten |

Dazu wandert der Himmel vom Morgen bis in die Nacht, und im Dorf gehen die Lichter an.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Regeln | `levels/laptimer.js` | Level `laptimer` (16:9). Aufbauten sind reine Funktionen der Schrittzahl, nur feste Teile rechnen mit |
| Zeichnung | `levels/laptimer-art.js` | Tal, Dorf, Rad, Uhr, Tafel mit Runden und Sternen, Feuerwerk, Endbild |
| Einstellung | `knockout.js` | `minutes` 5, 10 oder 15 (Standard 10), nur bei diesem Level |
| Ton | `marblekit.js`, `scripts/build-marble-kit-audio.mjs` | sechs neue Klänge `lt1-*`, nur Synthese; alle älteren Dateien bitgleich |
| Test | `test/knockout-liga.test.mjs` | 0:00 genau bei 600,0 s, Wertung fest, Punkte nachgezählt, Laden gleich, Länge |

Bestehende Level sind unberührt.

## Messwerte (72 ganze Läufe, nur Simulation)

- Alle 72 werten genau bei 600,0 s, niemand scheidet aus.
- **Stau:** Der längste Halt eines Laufs liegt im Median bei 3,9 s. In 8 von 72 Läufen liegt er über den angestrebten 5 s,
  höchstens bei 5,9 s. Wer 2,6 s im selben Umkreis bleibt, bekommt einen kleinen Schubs in Laufrichtung (Median 10 je Lauf).
- Eine Runde dauert 18 bis 25 s. Die Beste hat 32 bis 38 Runden, die Letzte im Median 28.
- Führungswechsel: Median 4 je Lauf, mindestens die Hälfte der Läufe hat in den letzten 30 s keinen. Der Lauf muss also ausgesucht werden.
- Geplant waren rund 250 Läufe für die Auswahl. Nach 72 war Schluss, weil Seed 35 alle Ziele erfüllt und der Rechner für
  die Exporte gebraucht wurde.

## Gewählt: Seed 35 (620,0 s)

Die Spitze wechselt 39-mal (auf der Tafel sind davon zehn zu sehen), fünf verschiedene Führende, längster Halt 3,6 s, 6 Schubse.

| Zeit | Uhr | Was passiert |
|---|---|---|
| 0:46 | 9:14 | AQUA geht mit einem Stern in Führung |
| 3:46 | 6:14 | LIME holt den Stern und führt über fünf Minuten lang, zeitweise gleichauf mit AQUA |
| 9:02 | 0:58 | Runden zählen doppelt, PANDA zieht vorbei; danach wechseln sich PANDA und LIME ab |
| 9:45 | 0:15 | SUNNY schnappt den letzten Stern und führt zum ersten Mal |
| 9:54 | 0:06 | LIME kontert: 32 Runden |
| 9:59,6 | 0:01 | SUNNY rollt 0,37 s vor Schluss noch einmal durch den Bogen: 33 zu 32 |

## Geprüft

- Tests: Die ganze Liga-Testdatei ist nach den beiden Korrekturen unten grün (44 von 44), samt neuem Pflichttest.
- `npm run golden`: 36 Fälle gleich mit der Referenz, ebenfalls nach den Korrekturen.
- Klänge: `node scripts/build-marble-kit-audio.mjs --check` ohne Abweichung (58 Klänge).
- **Sprungprobe:** Der erste Lauf war an drei von sieben Zeitpunkten rot (254,8 / 541,4 / 599,8 s). Ursache: Beim Sichern
  eines Zustands wurden Listen eines Bausteins nur als Verweis weitergegeben, der laufende Stand änderte den gesicherten
  also mit. `saveState` und `loadState` in `levelsim.js` kopieren Listen jetzt. Danach sind Zustand und Bild an
  allen sieben Zeitpunkten gleich (0 abweichende Werte). Der Pflichttest sichert seither ohne Umweg über JSON.
- **Probe mit Ton** (585 bis 605 s): 20,0 s, 1920 × 1080, 60 Bilder pro Sekunde, Prüfung OK. Die ganze Episode lag bei
  −31,0 LUFS, Spitze −6,8 dBFS, und damit rund 6 dB unter den anderen Videos der Liga. Das Level hat deshalb einen eigenen
  Zuschlag von 5 dB (`kitGainDb`). Neue Probe: ganze Episode −26,1 LUFS, Spitze −6,0 dBFS, der Begrenzer senkt höchstens 4,2 dB ab.
- **Ende leiser:** Bei 0:00 sprang der Ton um rund 10 dB (kurzzeitig −12 statt −22 LUFS), weil Glocke, Sieg-Akkord und
  Zielton zugleich klingen. Die Glocke ist jetzt leiser (0,34 → 0,2), der Sieg-Akkord steht in der Export-Konfiguration auf
  40 % (`volume.winner`). Der Sprung liegt damit bei rund 7 dB; ganz weg soll er nicht, ein Timer muss am Ende hörbar sein.
- **Ganzer Export:** 620,5 s, 1080p60, −26,3 LUFS, Spitze −6 dBFS, Prüfung OK; Bilder alle 15 s und sechs Schlüsselszenen
  angesehen.
- Nicht gelaufen: der vollständige `npm test`.

## Grenzen

- Nur für 16:9 gestaltet.
- Seed 35 wurde für die 10-Minuten-Fassung ausgesucht. Die Fassungen mit 5 und 15 Minuten laufen und wurden als Bilder
  angesehen, brauchen aber einen eigenen Lauf.
- Der Ton ist nicht angehört, nur gemessen. Das Hörurteil liegt beim Nutzer.
