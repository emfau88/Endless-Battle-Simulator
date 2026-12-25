# BEACH VS DESERT: WHICH PYRAMID WINS? (25.12.2026)

Langvideo (R55) als neues Szenario `buildoff` („in Arbeit“), Querformat, rund 7:37 min. Zwei Teams bauen um die Wette je eine
Pyramide aus 385 Steinen: links der Strand mit Krabbenkapitän PINCHY (schnell, aber anfällig), rechts die Wüste mit
Fennek FENNO (langsamer, aber standfest). Das frühere Szenario `pyramid` ist unverändert.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf Sandwurm, Monsterwelle und Meteorschauer, beide Anführer, „Pick your side!“ mit Countdown |
| Rennen | 0:10 | Welle, Sandsturm, Kanone als Preis, Möwen, Riesenkäfer, Wal, Kamele, Riesenkrabbe, Sandwurm, Monsterwelle, Kanone, Doppelsturm, Meteorschauer |
| Letzter Stein | 6:51 | geteiltes Bild: Beide Anführer tragen den Schlussstein selbst nach oben |
| Sieg | 7:04 | Feuerwerk und Konfetti ohne Zeitlupe, danach rund 20 s mit Platz für zwei Videokarten |

- **Offene Frage bis zum Schluss:** Niemand scheidet aus. Verlorene Steine müssen neu gebaut werden, die Hilfen (Wal, Kamele)
  gehen je einmal an jedes Team.
- **Kanone:** Sie wird bei 1:22 angekündigt und gehört dem Team, das zuerst fünf Ebenen hat; dessen Anführer bedient sie selbst.
- **Rettungen:** PINCHY verjagt die Riesenkrabbe. FENNO ruft den Sandwurm zurück, und der spuckt 70 % der gefressenen Steine
  wieder aus.
- **Vorwarnung:** Eine kleine Uhr zählt die letzten zehn Sekunden bis zum nächsten Unglück herunter.
- **Tageslauf:** Morgen, Mittag, Abendrot, Nacht mit Fackeln. So sieht jeder Abschnitt anders aus.
- **Bildregie:** feste Übersicht, dazu ruhige Nahaufnahmen; über den Regler „Nahaufnahmen“ abschaltbar.

## Gewählter Lauf

Gerechnet mit `scripts/buildoff-casting.mjs`: 264 Rennen mit den endgültigen Werten, 133 Siege für den Strand, 131 für die
Wüste, 386 bis 428 s, kein Regelfehler, in jedem Rennen alle dreizehn Ereignisse. Gewählt ist **Seed 145**: fünfzehn
Führungswechsel, größter Abstand 38 Steine, verloren 92 und 81 Steine. Beide Anführer starten den Aufstieg mit 1,1 s Abstand,
im Ziel trennt sie knapp eine Sekunde. Der Lauf ist ausgesucht, nicht gelenkt: Innerhalb des Rennens greift keine Regie ein.

## Überarbeitung nach der ersten Fassung (25.12., Hebel 2 bis 7)

| Hebel | Vorher (Seed 25) | Jetzt (Seed 145) |
|---|---|---|
| Erstes Bild | Monsterwelle, wirkte wie eine glatte Wand | Sandwurm beißt in die Pyramide; Welle neu mit überhängendem Kamm, dunklem Bauch und Schaum |
| Tempo am Anfang | Rennen ab 0:16, erstes Unglück 0:46 | Rennen ab 0:10, erstes Unglück 0:28 |
| Loch vor dem Finale | 58 s ohne Ereignis, davon 28 s dieselbe Einstellung | Meteorschauer auf beide Teams; längste Pause 37 s (der letzte Bauspurt), längste Übersicht 9 s |
| Vorfreude | keine | Uhr „NEXT DISASTER 0:10“, drei leise Schläge |
| Anführer | standen bis zum Schluss | je eine Rettung, dazu die Kanone |
| Übersicht | rund 292 s | rund 195 s, etwas näher; neue mittlere Kamera je Team |

## Aufbau

`race.js` Regeln (nur Seed-Zufall) · `geo.js` 3D-Formen, sechs Tierarten, 24 Träger mit je eigener Farbe, Hut oder Zubehör · `view.js` Bildprogramm
(WebGL2 mit Schatten, Wasser, Himmel, Leuchten) · `world.js` Landschaft, Kulissen, Ungeheuer, Tageslauf · `stage.js` Bühne ·
`episode.js` Ablauf, Bildregie, Meldungen · `overlay.js` Anzeige, Tafeln, Schlussbild · `renderer.js` Zusammensetzung.
25 neue Klänge `bd1-*`, nur Synthese; alle älteren Dateien sind bitgleich.

## Geprüft

**Gelaufen:** `buildoff.test.mjs` (6 grün, prüft die Bildregie in jedem Schritt, die Rettungen und den Meteorschauer),
`buildoff-browser.test.mjs` (2 grün, mit Sprungprobe), Referenz-Hashes (36 Fälle, identisch), `core`, `config`, `marble` und `presets` (34 grün), Klangprüfung (101 Dateien).
**Probe:** zwei Ausschnitte zu je 10 s (0:00 und 4:27), 60 fps, Prüfung OK; Ton der ganzen Folge −23,5 LUFS, Spitze −6 dBFS.
**Ganzer Export:** 27.442 Bilder, 7:37 min, 1080p60, Prüfung OK, −23,5 LUFS, Spitze −6 dBFS; Kontrollbogen mit 24 Bildern angesehen.
**Nicht gelaufen:** kompletter `npm test`.

**Veröffentlicht** am 25.12.2026 nach Freigabe des Nutzers, mit Vorschaubild (Sandwurm) und zwei Videokarten im Schlussbild.

**Offen:** Hörurteil zum Ton, Vergleich nach sieben Tagen.
