# Langvideo 8 COLORS, 1 CUP: WHO FILLS IT FIRST? (R61)

Stand 30.12.2026. Szenario `colorcup` (Querformat, in Arbeit). Wunsch des Nutzers vom 30.12.2026.

## Idee

Acht Farben schütten Tausende Murmeln in einen Becher mit Gesicht. Wer am Ende die meisten Murmeln darin hat, gewinnt.
Man wählt am Anfang eine Farbe und kann bis zum Schluss mitfiebern, weil niemand ausscheidet.

## Ablauf (Lauf 4, 5:41 min)

| Zeit | Teil | Was passiert |
|---|---|---|
| 0:00 | Einstieg | Acht Tanks mit Kapitänen, „8 COLORS, 1 CUP“, „PICK YOUR COLOR!“, Regel in einem Satz |
| 0:05 | 1 The Funnel | Alles landet im Becher |
| 0:23 | 2 Pinball | Nägel und Flipper werfen Murmeln daneben |
| 0:53 | 3 Trampolines | Nur wer richtig springt, trifft |
| 1:25 | 4 Spin Cycle | Ein Rad mit wechselnder Drehung |
| 1:59 | Leck | Das Pflaster platzt ab, 40 % laufen aus (587 Murmeln), PIP stopft das Loch |
| 2:14 | 5 The Cup Runs Away | Der Becher läuft hin und her |
| 2:46 | 6 Chonk Moved In | Die Katze sitzt auf der Öffnung |
| 3:21 | 7 Reverse! | Zwei Förderbänder drehen überraschend um |
| 3:58 | 8 Last Call | Die Punkte werden verdeckt |
| 4:34 | Deckel | CHONK setzt sich auf den Deckel |
| 4:43 | Auszählung | Acht Röhren wachsen gleich schnell, die letzte wachsende gewinnt |
| 5:11 | Sieger, Schlussbild | Konfetti, zwei freie Flächen für Videokarten |

## Regeln

- 520 Murmeln je Farbe, der Becher ist bei 3.000 voll. Was danebenfällt, läuft durch Glasrohre in den eigenen Tank zurück.
- Jede Farbe steht in den acht Runden genau einmal auf jedem Platz. Die Klappen öffnen als Welle, abwechselnd von links und von rechts.
- Eigene Physik (`solver.js`): Murmeln stoßen sich gegenseitig, Aufbauten und Becher bewegen sich mit; nur Seed-Zufall.

## Messwerte (50 Läufe ohne Bild, `scripts/colorcup-run.mjs`)

| Größe | Wert |
|---|---|
| Siege je Farbe | Grün 9, Lila 9, Rot 7, Gelb 6, Blau 6, Pink 5, Orange 4, Türkis 4 |
| Vorsprung des Siegers (Mitte) | 17 Murmeln |
| Abstand Platz 1 bis 8 (Mitte) | 126 Murmeln |
| Führungswechsel (Mitte) | 21 |
| Fehler in der Selbstprüfung | 0 |

Ausgesucht ist Seed 4: Der spätere Sieger liegt nach vier Runden in Folge auf dem letzten Platz und gewinnt mit einer Murmel
Vorsprung. Die ersten drei trennen sieben Murmeln. Länge und Endstand stehen in `C.FINAL` und werden im Test nachgerechnet.

## Ton

Nur vorhandene eigene Klänge, keine Musik und kein Dauergeräusch. Höchstens drei Klänge in 0,4 s, das Rieseln läuft leise darunter mit.
Die längste stumme Stelle ist kürzer als 6,5 s (Test).

## Nachweise und Grenzen

- `test/colorcup.test.mjs`: faire Plätze, Wiederholbarkeit, ganzer Lauf mit Länge, Endstand, Auszählung und Tonplan.
- `test/colorcup-browser.test.mjs`: gleiche Rechnung in Browser und Node, Sprung-Regel an drei Stellen.
- Szenario-Listen in `core`, `config` und `presets` geprüft; `marble` nur angepasst. Kein vollständiger Testlauf.
- Das Hörurteil liegt beim Nutzer. Im Hochformat erscheint das Querbild verkleinert, ein eigenes Layout gibt es nicht.
- Noch offen: Freigabe der Probe, ganzer Export, Vorschaubild, Begleit-Short.
