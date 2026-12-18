# Bericht: Langvideo ONE BY ONE, Pakete O2 bis O5 (R51)

Stand 18.12.2026. Plan: [LANGVIDEO_ONE_BY_ONE_PLAN_2026-12-15.md](LANGVIDEO_ONE_BY_ONE_PLAN_2026-12-15.md). Weg A hat
der Nutzer am 18.12. an der [Vorschau](reference/langvideo-one-by-one-vorschau.jpg) gewählt. Danach folgt **Stopp 2**:
Urteil des Nutzers zu Bilderbogen und Probe. Ein ganzer Export (O6) nur auf Auftrag.

## 1 · Was gebaut ist

| Teil | Datei | Inhalt |
|---|---|---|
| Level | `src/scenarios/knockout/levels/onebyone.js` | 24 Murmeln (`league24`), 21 Räume über `G.stage`, Quote 23 bis 3, Finale zu dritt auf der Drehbühne aus TRAP TOWER. `trapsAt: 1` in Räumen mit Fallen. Welt wechselt alle sieben Räume (Bonbon, Wald, Schnee). Ton `cues` mit `marble-kit-v1`, keine Musik. Freigabe an der Schleuse 1,3 s, 6 s Jubel nach dem Sieg, Konfetti, keine Zeitlupe. |
| Anzeige | `src/scenarios/knockout/levels/onebyone-art.js` | Weg A: links `ROOM n OF 21`, Name, Regel, großer Zähler `STILL IN` (blinkt kurz rot beim Aus), `ONE GOES OUT`, Punktreihe. Rechts `WHO IS LEFT?` mit 24 Gesichtern, wer raus ist, wird in 0,6 s grau mit Kreuz; darunter die Karte `17th · NAME` mit Grund. Im Finale statt der Wand die drei Finalistinnen groß mit `LEADING`, danach `CHAMPION`, `2nd PLACE`, `3rd PLACE`. Nach Raum 10 einmal `YOUR MARBLE IS OUT? PICK A NEW ONE`. In der Mitte die Liga-Anzeige der Shorts (Raumkarte mit Regel, Aus-Karten am Ort, `LAST PLACE LEFT!`, Sieg mit `PHOTO FINISH`). |
| Kamera | `levelsim.js` (`spec.cam.viewW`, `spec.cam.finalZ`) | Die Kamera rechnet mit dem Ausschnitt 1080 × 1080 in der Bildmitte. In den Räumen nie näher als Zoom 1, also wird nichts vom Raum (OUT-Schild, Lampen der Schleuse) von den Seitenflächen angeschnitten. Langsamer als im Short (Höchsttempo 0,7 statt 1,0 Bild je Sekunde, Nachlauf 1 s). Im Finale alle drei im Bild, so nah wie möglich, höchstens Zoom 1,25. |
| Renderer | `renderer.js` | Haken für die Seitenflächen (`sides`), Welt je Abschnitt (`looks`), Kacheln je Welt, Schalter `show.pill` (keine Etappen-Karte oben). Ohne diese Felder bleibt alles wie bisher. |
| Messung | `scripts/onebyone-measure.mjs` | Läufe parallel, Auswertung mit `--summary`, Vergleich anderer Raumfolgen mit `--rooms`. |

## 2 · Räume: gefunden und getauscht

Die Räume selbst sind unverändert (die erschienenen Shorts nutzen sie). Probe mit der Folge aus dem Plan, 18 Läufe:
Anstöße kamen nur aus drei Räumen, die im Short mit weniger Murmeln liefen.

| Raum | Befund | Entscheidung |
|---|---|---|
| GEYSERS (Raum 8, 17 Murmeln) | Engpass am Zulauf links: 61 Anstöße, zwei Hänger, ein Lauf 26 s in diesem Raum | getauscht gegen **MOGULS** (für 24 Murmeln gebaut, 0 Anstöße) |
| CANNON (Raum 11, 14 Murmeln) | Schlange vor der Kanone: 26 Anstöße. Probe mit Warteplatz ohne Anstoß: Die Schlange stand dann 90 s still, die Anstöße lösten also einen echten Stau | getauscht gegen **HALFPIPE** |
| ICE BOWL (Raum 13) | Eine Murmel bleibt auf dem kleinen Dach über der Schüssel liegen: 17 Anstöße; auch als Raum 19 noch 12 in 30 Läufen | getauscht gegen **BLOWER** (an Stelle 19), TOASTER rückt auf 13 |
| BLACK HOLE | hat in der Planprobe als letzter Raum alle drei geschluckt | bleibt draußen |

Weitere Probe: Mit 2 s Ruhe am Start verkeilte sich im Startregal eine Murmel über dem Scharnier der ersten Klappe
(CARAMEL, 33 Anstöße in 30 Läufen). Der Start bleibt darum bei 0,4 s wie im Short.

Neue Folge: CARAMEL, MOON ZONE, UFO, SPEED STRIP, ROULETTE, POPCORN, FREEZE RAY, MOGULS, LUCKY SLOTS, CLAW, HALFPIPE,
WRECKING BALL, TOASTER, CROSSING, FROG, COIN PUSHER, HOURGLASS, SNAKES AND LADDERS, BLOWER, THE PRESS, KICKBACKS, Finale.

## 3 · Messung und Seed-Wahl (O4)

Nur Simulation im Querformat, 50 Läufe (Seeds 1 bis 50) und 150 weitere für die Wahl (51 bis 200).

| Messwert | 200 Läufe |
|---|---|
| Länge (bis 6 s nach dem Sieg) | Median 4:20, 4:03 bis 4:45 |
| ohne Anstoß | 168 (Rest: ROULETTE 39, FREEZE RAY 31, KICKBACKS 20 Anstöße insgesamt) |
| je Raum genau eine raus | 138. In LUCKY SLOTS und WRECKING BALL fallen in je rund jedem achten Lauf zwei zugleich; der nächste Raum bleibt dann ohne Aus |
| ohne Hänger | 190 (Hänger nur in FREEZE RAY und ROULETTE) |
| Finale unter 0,5 s | 15 |
| Führende im Bild | Median 84 % der Rennzeit (76 bis 89 %) |
| alle Ziele aus O4 | 3 Seeds: 26, 82, 196 |

**Gewählt: Seed 196.** 4:32 min, keine Anstöße, je Raum genau eine, zehn Arten auszuscheiden (zu spät, Ufo, rotes Fach,
eingefroren, schwarzer Schlitz, Greifer, Abrissbirne, Zug, Frosch, Schieber). Die Favoritin COBALT (am längsten vorn)
kommt ins Finale und wird Zweite, **RUBY gewinnt mit 0,21 s Vorsprung** (PHOTO FINISH), SUNNY Dritte. Ausweichen:
Seed 82 (4:18, VIOLET, 0,41 s) und Seed 26 (4:17, CANDY, 0,46 s).

## 4 · Prüfung

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 36 von 36, darunter der neue Test für ONE BY ONE (je Raum eine, Finale zu dritt, Kamera 1080 breit, Zoom im Raum höchstens 1, Laden mitten im Lauf gleich) |
| `npm run golden` | identisch mit der Referenz |
| Seek-Probe, sechs Zeitpunkte (Seed 196: 5; 10,4 nach dem ersten Aus; 11,7 nach dem ersten Raumwechsel; 60; 150,6; 262 im Finale) | Zustand überall gleich; Bild bei fünf Zeitpunkten gleich. Bei 5 s (Sprung aus 2 s) weichen 0,3 % der Werte um bis zu 29 ab. Dieselbe Abweichung zeigt SMASH TOWER beim Sprung aus den ersten Sekunden (0,4 %, bis 28), sie stammt also nicht aus dieser Änderung (bekannte offene Ursache, siehe ROADMAP); ab 4 s gesprungen ist das Bild gleich. Die Probe beginnt bei 23 s |
| voller `npm test` | nicht gelaufen (nicht verlangt) |

## 5 · Lieferung (nur lokal, `output/langvideo-onebyone/`)

- `bilderbogen-seed196.jpg`: Start mit Haken, früher Raum (UFO), mittlerer Raum (HALFPIPE mit `PICK A NEW ONE`),
  später Raum (BLOWER), Finale, Siegerin.
- Probe: 20 s ab 0:23 in 1080p60 mit Ton (Raumwechsel zu UFO, CANDY wird entführt, Raumwechsel zu SPEED STRIP).
- Messdaten `messung.json`, `wahl.json`.

## 6 · Grenzen

- Im Querformat ist gut die Hälfte des Bildes Spielfläche; das ist Weg A.
- Die Fallen-Räume nehmen manchmal zwei auf einmal; der gewählte Seed hat das nicht, ein anderer Seed kann es haben.
- FREEZE RAY, ROULETTE und KICKBACKS brauchen in einzelnen Läufen Anstöße; nicht im gewählten Seed.
- Einfrieren und Ufo klingen noch mit der bisherigen weichen Synthese, nicht mit eigenen Kit-Klängen.
- Der Weltwechsel nach Raum 7 und 14 kommt als harter Schnitt in dem Augenblick, in dem die Schleuse aufgeht.
- Keine eigene Langvideo-Vorlage; der Export läuft über `--param mode=level --param levelId=onebyone`.

## 7 · Offene Geschmacksfragen (Startwerte genommen)

1. Welten: Bonbon, Wald, Schnee (je sieben Räume). Andere Folge oder eine Welt für alles?
2. Farbe der Seitenflächen: dunkles Grün mit Messingrand wie in der Vorschau, unabhängig von der Welt.
3. Kamera im Finale höchstens Zoom 1,25; näher heran schneidet die Drehbühne an.
4. Pause an der Schleuse 1,3 s (im Short 1,0 s), 6 s Jubel am Ende.
5. Seed 196 (RUBY) oder einer der Ausweich-Seeds.
