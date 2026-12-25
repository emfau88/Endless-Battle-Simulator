# BEACH VS DESERT: WHICH PYRAMID WINS? (25.12.2026)

Langvideo (R55) als neues Szenario `buildoff` („in Arbeit“), Querformat, rund 7:47 min. Zwei Teams bauen um die Wette je eine
Pyramide aus 385 Steinen: links der Strand mit Krabbenkapitän PINCHY (schnell, aber anfällig), rechts die Wüste mit
Fennek FENNO (langsamer, aber standfest). Das frühere Szenario `pyramid` ist unverändert.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf Monsterwelle, Sandwurm und Riesenkrabbe, beide Anführer, „Pick your side!“, Countdown |
| Rennen | 0:16 | Welle, Sandsturm, Kanone als Preis, Möwen, Riesenkäfer, Wal, Kamele, Riesenkrabbe, Sandwurm, Kanone, Monsterwelle, Doppelsturm |
| Letzter Stein | 7:01 | geteiltes Bild: Beide Anführer tragen den Schlussstein selbst nach oben |
| Sieg | 7:14 | Feuerwerk und Konfetti ohne Zeitlupe, danach rund 20 s mit Platz für zwei Videokarten |

- **Offene Frage bis zum Schluss:** Niemand scheidet aus. Verlorene Steine müssen neu gebaut werden, die Hilfen (Wal, Kamele)
  gehen je einmal an jedes Team.
- **Kanone:** Sie wird bei 1:50 angekündigt und gehört dem Team, das zuerst fünf Ebenen hat.
- **Tageslauf:** Morgen, Mittag, Abendrot, Nacht mit Fackeln. So sieht jeder Abschnitt anders aus.
- **Bildregie:** feste Übersicht, dazu ruhige Nahaufnahmen; über den Regler „Nahaufnahmen“ abschaltbar.

## Gewählter Lauf

Gerechnet mit `scripts/buildoff-casting.mjs`: 270 Rennen mit den ersten Werten (Strand gewann 230, zu einseitig), danach
72 Rennen mit den endgültigen Werten: 36 Siege für den Strand, 36 für die Wüste, 395 bis 439 s, kein Regelfehler.
Gewählt ist **Seed 25**: zwölf Führungswechsel, größter Abstand 31 Steine, verloren 90 und 78 Steine. Beide Anführer
starten den Aufstieg mit 0,2 s Abstand; beim Sieg steht der Verlierer eine Stufe unter der Spitze, rund eine halbe Sekunde vor dem Ziel. Der Lauf ist ausgesucht, nicht
gelenkt: Innerhalb des Rennens greift keine Regie ein.

## Aufbau

`race.js` Regeln (nur Seed-Zufall) · `geo.js` 3D-Formen, sechs Tierarten, 24 Träger mit je eigener Farbe, Hut oder Zubehör · `view.js` Bildprogramm
(WebGL2 mit Schatten, Wasser, Himmel, Leuchten) · `world.js` Landschaft, Kulissen, Ungeheuer, Tageslauf · `stage.js` Bühne ·
`episode.js` Ablauf, Bildregie, Meldungen · `overlay.js` Anzeige, Tafeln, Schlussbild · `renderer.js` Zusammensetzung.
21 neue Klänge `bd1-*`, nur Synthese; die 76 älteren Dateien sind bitgleich.

## Geprüft

**Gelaufen:** `buildoff.test.mjs` (5 grün, prüft die Bildregie in jedem Schritt des ganzen Videos), `buildoff-browser.test.mjs`
(2 grün, mit Sprungprobe), Referenz-Hashes (36 Fälle, identisch), `core`, `config`, `marble` und `presets` (34 grün).
**Probe:** zwei Ausschnitte zu je 10 s (0:00 und 5:31), 60 fps, Prüfung OK; Ton der ganzen Folge −24,5 LUFS, Spitze −6 dBFS.
**Nicht gelaufen:** kompletter `npm test`, ganzer Export.

**Offen:** Urteil des Nutzers zu Bildern und Probe, Hörurteil zum Ton, ganzer Export, Vorschaubild, Termin (Vorschlag 24.01.2027).
