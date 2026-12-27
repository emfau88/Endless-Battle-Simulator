# 8 ANIMALS, 1 MOUNTAIN: WHO REACHES THE TOP? (27.12.2026)

Langvideo (R58) als neues Szenario `summit` („in Arbeit“), Querformat, rund 7:44 min. Acht Tiere klettern um die Wette einen
8.000 m hohen Berg hinauf, vom Dschungel bis über die Wolken. Niemand scheidet aus. Der Berg selbst hat ein Gesicht: Er schläft
unter dem Gipfel und wacht auf, wenn ihn die Kletterer an der Nase kitzeln.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf Nieser, Riesenkröte und Lawine, alle acht Tiere mit Namen, „Pick your animal!“ mit Flug den Berg hinauf |
| Rennen | 0:10 | Kokos-Gorilla (0:19), Sturzflut (0:54), GARY im Korb (1:13), Riesenkröte (1:31), Bienen (1:52), Magenknurren (2:18), nervöses Stinktier (2:36), Riesenadler (3:05), Steinschlag (3:30), Gewitter (3:59), GARY am Schirm (4:21), Schnarchen (4:41), Yeti mit Lawine (5:08), GARY auf dem Adler (5:36) |
| Der Berg wacht auf | 5:59 | Augen auf, Einatmen, Nieser, Entschuldigung; danach zweimal Schluckauf |
| Gipfel | 7:10 | GARYs Käse bringt den Führenden kurz vor dem Ziel zu Fall, Glocke, Konfetti und Feuerwerk ohne Zeitlupe, die Maus GARY, Siegertreppe, rund 20 s mit Platz für zwei Videokarten |

- **Offene Frage bis zum Schluss:** Stürze kosten nur Höhe. Nach dem Nieser beginnt das Feld am Bart des Berges fast gleichauf.
- **Acht Landschaften:** Dschungel, Wasserfall, Bambuswald, Herbstlager, rote Klippen, Sturmgrat, Gletscher, Gipfel; dazu wandert
  das Licht vom Morgen über Abend und Polarnacht bis zum Sonnenaufgang.
- **Jedes Tier hat einen großen Moment:** Ritt auf der Kokosnuss, Surfbrett, Honig, Gasmaske, Felssprünge, Windschatten,
  Bauchrutschen, Nickerchen auf dem Gleitkissen.
- **Vorzeichen:** Magenknurren und Schnarchen deuten früh an, dass der Berg lebt. Die Maus GARY überholt dreimal gemütlich alle
  (Korb am Seil, Regenschirm, Adler) und sitzt am Schluss mit ihrem Käse oben.
- **Vorwarnung:** Eine kleine Uhr zählt die letzten neun Sekunden bis zum nächsten Unglück herunter.
- **Bildregie:** Die Übersicht rahmt die Spitzengruppe (rund die Hälfte der Zeit), dazu ruhige Nahaufnahmen; über den Regler
  „Nahaufnahmen“ abschaltbar.

## Überarbeitung vor dem Export (Stand `summit-2`)

Auf Wunsch des Nutzers nach der ersten Probe: die Hebel 2 bis 9 aus der Durchsicht, dazu Figuren und Bewegung.

| Punkt | Vorher (Seed 219) | Jetzt (Seed 101) |
|---|---|---|
| Letzter Führungswechsel vor dem Ziel | 11 s | rund 2 s |
| Führungswechsel | 18 | 32 |
| Längste Führung am Stück | 75 s | 46 s |
| Erster allein vorneweg (Mittel aus 270 Rennen) | rund 36 s | 15 s |
| Längste Strecke ohne Ereignis | 28 s | 21 s |
| Größe der Tiere in der Übersicht (bei 1080 Zeilen) | 115 Punkte | 134 Punkte |

- **Rennen:** Wer weit vorn liegt, wird müde und bremst; Tiere lassen einander Platz und springen über Liegende. Der Führende
  rutscht kurz vor der Glocke auf GARYs Käse aus. Auf der letzten Stufe laufen die Großen hinten, damit niemand den Ersten verdeckt.
- **Figuren:** Fell aus dünnen Schichten im Bildprogramm, bewegliche Augenbrauen, Mimik je nach Lage. Schwanz, Ohren und Kopf
  schwingen nach, Landungen federn ab und stauben. Alles folgt aus der aufgezeichneten Spur, die Sprungregel gilt weiter.
- **Bild:** Der Nieser schleudert die Tiere im ersten Bild auf die Kamera zu; die Lawine ist ein rollender Schneewulst mit
  Brocken; der Mund des Berges hat Rachen, Zunge und Zähne. Die Rangliste ist schmaler und wird durchsichtig, wenn eines der
  ersten vier Tiere dahinter gerät. Nahaufnahmen gehen reihum.

## Ganzer Export und Nachbesserung am Ton

Der ganze Export (27.797 Bilder, 1080p60, 463,3 s, Prüfung OK) zeigte beim Nachmessen einen Mangel: Zwischen Auftakt und Schlussbild war
das Video zu 53 % stumm (76 Lücken, längste 12,8 s; bei `buildoff` und `castles` 5 und 2 %). Beim Klettern gab es fast keine Klänge.

- **Schritte** der vorderen drei Tiere im Takt ihrer Beine, je nach Zone auf Waldboden, Fels oder Schnee.
- **Naturlaute** alle vier bis acht Sekunden: Vogel, Eule oder Böe. Einzelne Klänge, kein Grundgeräusch und keine Musik.
- Beides füllt nur Lücken (`SOFT` im Mischplan): Alle 353 bisherigen Klänge bleiben, die Schritte liegen rund 15 dB unter dem Mittel (auf Wunsch des Nutzers nach der Hörprobe halbiert, rund 6 dB leiser).
- Ergebnis: 1 % stumm, längste Pause 2 s (gewollt, wenn der Berg die Augen aufmacht); ganze Folge −23,5 LUFS, Spitze −6 dBFS.

Das Rennen ist dabei gleich geblieben (926 Vergleiche über die ganze Länge, gleicher Schnittplan). Deshalb wurde nur die Tonspur neu
gerechnet und unter das fertige Bild gesetzt; die Bildspur ist bitgleich. Freigegeben und für den 31.01.2027 geplant.

## Gewählter Lauf

Gerechnet mit `scripts/summit-casting.mjs`: 540 Rennen, 55 bis 82 Siege je Tier (gleich verteilt wären 68), kein Regelfehler, im
Mittel 417 s Rennzeit und 28,7 Führungswechsel. Gewählt ist **Seed 101**: 32 Führungswechsel, alle acht einmal vorn, alle Wendungen
kommen vor, rund eine halbe Sekunde Abstand im Ziel. Der Lauf ist ausgesucht, nicht gelenkt: Aufholhilfe, Käse und Tierwerte gelten
für jeden Seed gleich.

## Aufbau

`route.js` Weg aus 35 Absätzen in acht Zonen · `race.js` Regeln, rechnet den ganzen Lauf vorab (0,2 s) · `cast.js` acht Tiere,
Gorilla, Kröte, Stinktier, Adler, Yeti, Gewitterwolke · `view.js` Fels, Wasser, Eis und Ferne im Bildprogramm · `world.js` Berg mit
Gesicht, Bewuchs, Licht · `stage.js` Bühne, zeichnet nur sichtbare Höhenstreifen · `episode.js` Ablauf, Bildregie, Meldungen ·
`overlay.js` Rangliste, Höhenleiste, Wegweiser, Sprechblasen · `renderer.js` Zusammensetzung. 3D-Formen und Grundlage des
Bildprogramms kommen aus `buildoff` und `castles`. `buildoff/view.js` hat drei kleine Haken bekommen (Zusatzwerte je Figur, Fell-Durchgang,
Körper ohne Schattenwurf); ohne die neuen Angaben zeichnet es wie bisher. 32 neue Klänge `am1-*`, nur Synthese; alle älteren Dateien
sind bitgleich.

## Geprüft

**Gelaufen:** `summit.test.mjs` (9 grün: Wiederholbarkeit, Weg, Regeln, ausgesuchter Lauf, GARY, MOJO, SPEEDY und Käse, Bildregie in
jedem Schritt, Ton, Übersicht bleibt bei den Tieren), `summit-browser.test.mjs` (2 grün, mit Sprungprobe), `castles.test.mjs` und
`buildoff.test.mjs` (12 grün), `core`, `config`, `presets` und `marble` grün, Referenz-Hashes (36 Fälle, identisch). Nach der
Nachbesserung am Ton `summit`, `core`, `config`, `presets` und `marble` wiederholt, alle grün; nach dem Leisermachen der Schritte noch einmal `summit`.
**Probe:** zwei Ausschnitte zu je 10 s (0:00 Auftakt, 0:20 Gorilla mit Ritt auf der Kokosnuss), 1080p60, Prüfung OK; Ton der
ganzen Folge −22,6 LUFS, Spitze −6 dBFS. Acht Einzelbilder und Bilderbögen des ganzen Laufs angesehen.
**Nicht gelaufen:** kompletter `npm test`; Ton nur gemessen, nicht gehört.
