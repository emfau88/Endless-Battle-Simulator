# 8 ANIMALS, 1 MOUNTAIN: WHO REACHES THE TOP? (27.12.2026)

Langvideo (R58) als neues Szenario `summit` („in Arbeit“), Querformat, rund 7:36 min. Acht Tiere klettern um die Wette einen
8.000 m hohen Berg hinauf, vom Dschungel bis über die Wolken. Niemand scheidet aus. Der Berg selbst hat ein Gesicht: Er schläft
unter dem Gipfel und wacht auf, wenn ihn die Kletterer an der Nase kitzeln.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf Nieser, Riesenkröte und Lawine, alle acht Tiere mit Namen, „Pick your animal!“ mit Flug den Berg hinauf |
| Rennen | 0:10 | Kokos-Gorilla (0:19), Sturzflut (0:47), Riesenkröte (1:27), Bienen (1:45), Magenknurren (2:18), nervöses Stinktier (2:32), Riesenadler (3:00), Steinschlag (3:24), Gewitter (3:53), Schnarchen (4:36), Yeti mit Lawine (5:05) |
| Der Berg wacht auf | 5:56 | Augen auf, Einatmen, Nieser, Entschuldigung; danach zweimal Schluckauf |
| Gipfel | 7:03 | Glocke, Konfetti und Feuerwerk ohne Zeitlupe, die Maus GARY, Siegertreppe, rund 20 s mit Platz für zwei Videokarten |

- **Offene Frage bis zum Schluss:** Stürze kosten nur Höhe. Nach dem Nieser beginnt das Feld am Bart des Berges fast gleichauf.
- **Acht Landschaften:** Dschungel, Wasserfall, Bambuswald, Herbstlager, rote Klippen, Sturmgrat, Gletscher, Gipfel; dazu wandert
  das Licht vom Morgen über Abend und Polarnacht bis zum Sonnenaufgang.
- **Jedes Tier hat einen großen Moment:** Liane, Surfbrett, Honig, Gasmaske, Felssprünge, Windschatten, Bauchrutschen, Glück.
- **Vorzeichen:** Magenknurren und Schnarchen deuten früh an, dass der Berg lebt. Die Maus GARY sitzt vom ersten Bild an oben.
- **Vorwarnung:** Eine kleine Uhr zählt die letzten neun Sekunden bis zum nächsten Unglück herunter.
- **Bildregie:** Die Übersicht rahmt die Spitzengruppe (rund die Hälfte der Zeit), dazu ruhige Nahaufnahmen; über den Regler
  „Nahaufnahmen“ abschaltbar.

## Gewählter Lauf

Gerechnet mit `scripts/summit-casting.mjs`: 270 Rennen, 29 bis 40 Siege je Tier (gleich verteilt wären 34), kein Regelfehler, im
Mittel 404 s Rennzeit und 16,3 Führungswechsel. Nach dem ersten Bilderbogen wurde die Aufholhilfe verstärkt, weil in vielen Läufen
ein Tier über eine Minute allein vorneweg kletterte; das Messskript weist diese Zeit jetzt aus. Gewählt ist **Seed 219**: achtzehn
Führungswechsel, alle acht einmal vorn, höchstens 12 s allein vorn, der letzte Wechsel elf Sekunden vor dem Ziel, rund eine Sekunde
Abstand. Der Lauf ist ausgesucht, nicht gelenkt: Aufholhilfe und Tierwerte gelten für jeden Seed gleich.

## Aufbau

`route.js` Weg aus 35 Absätzen in acht Zonen · `race.js` Regeln, rechnet den ganzen Lauf vorab (0,2 s) · `cast.js` acht Tiere,
Gorilla, Kröte, Stinktier, Adler, Yeti, Gewitterwolke · `view.js` Fels, Wasser, Eis und Ferne im Bildprogramm · `world.js` Berg mit
Gesicht, Bewuchs, Licht · `stage.js` Bühne, zeichnet nur sichtbare Höhenstreifen · `episode.js` Ablauf, Bildregie, Meldungen ·
`overlay.js` Rangliste, Höhenleiste, Wegweiser, Sprechblasen · `renderer.js` Zusammensetzung. 3D-Formen und Grundlage des
Bildprogramms kommen aus `buildoff` und `castles`, beide unverändert. 27 neue Klänge `am1-*`, nur Synthese; alle älteren Dateien
sind bitgleich.

## Geprüft

**Gelaufen:** `summit-browser.test.mjs` (2 grün, mit Sprungprobe), `summit.test.mjs` (8 grün: Wiederholbarkeit, Weg, Regeln, ausgesuchter Lauf, Bildregie in jedem Schritt, Ton,
Übersicht bleibt bei den Tieren), `castles.test.mjs` und `buildoff.test.mjs` (12 grün), `core`, `config`, `presets` und `marble`
grün, Referenz-Hashes (36 Fälle, identisch), Klangprüfung (155 Dateien).
**Probe:** zwei Ausschnitte zu je 10 s (0:00 Auftakt, 1:28 Riesenkröte), 1080p60, Prüfung OK; Ton der ganzen Folge −22,5 LUFS,
Spitze −6 dBFS. Acht Einzelbilder und Bilderbögen des ganzen Laufs angesehen.
**Nicht gelaufen:** kompletter `npm test`, ganzer Export; Ton nur gemessen, nicht gehört.
