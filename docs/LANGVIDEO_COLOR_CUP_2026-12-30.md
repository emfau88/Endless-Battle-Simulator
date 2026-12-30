# Langvideo 8 COLORS, 1 CUP: WHO FILLS IT FIRST? (R61)

Stand 30.12.2026. Szenario `colorcup` (Querformat, in Arbeit). Wunsch des Nutzers vom 30.12.2026.

## Idee

Acht Farben schütten Tausende Murmeln in einen Becher mit Gesicht. Wer am Ende die meisten Murmeln darin hat, gewinnt.
Man wählt am Anfang eine Farbe und kann bis zum Schluss mitfiebern, weil niemand ausscheidet.

## Ablauf (Lauf 4, 5:21 min)

| Zeit | Teil | Was passiert |
|---|---|---|
| 0:00 | Einstieg | Acht Tanks mit Kapitänen, „8 COLORS, 1 CUP“, „PICK YOUR COLOR!“, Regel in einem Satz |
| 0:05 | 1 The Funnel | Alles landet im Becher |
| 0:19 | 2 Pinball | Nägel und Flipper werfen Murmeln daneben |
| 0:47 | 3 Trampolines | Nur wer richtig springt, trifft |
| 1:18 | 4 Spin Cycle | Ein Rad mit wechselnder Drehung |
| 1:48 | Leck | Das Pflaster platzt ab, 40 % laufen aus (587 Murmeln), PIP stopft das Loch |
| 2:03 | 5 The Cup Runs Away | Der Becher läuft hin und her |
| 2:34 | 6 Chonk Moved In | Die Katze sitzt auf der Öffnung |
| 3:08 | 7 Reverse! | Zwei Förderbänder drehen überraschend um |
| 3:44 | 8 Last Call | Die Punkte werden verdeckt |
| 4:14 | Deckel | CHONK setzt sich auf den Deckel |
| 4:22 | Auszählung | Acht Röhren wachsen gleich schnell, die letzte wachsende gewinnt |
| 4:51 | Sieger, Schlussbild | Konfetti, zwei freie Flächen für Videokarten |

## Regeln

- 520 Murmeln je Farbe, der Becher ist bei 3.000 voll. Was danebenfällt, läuft durch Glasrohre in den eigenen Tank zurück.
- Jede Farbe steht in den acht Runden genau einmal auf jedem Platz. Die Klappen öffnen als Welle, abwechselnd von links und von rechts.
- Eigene Physik (`solver.js`): Murmeln stoßen sich gegenseitig, Aufbauten und Becher bewegen sich mit; nur Seed-Zufall.
- **Standzeiten übersprungen:** Nach dem ersten ganzen Export fiel auf, dass einzelne liegen gebliebene Murmeln das Rundenende bis zu 9 s
  aufhielten (nach Runde 1 gut 7 s Stillstand, davon 5 s stumm). Ist das Ergebnis 2 s lang zu lesen und rollt nichts mehr, rechnet das Spiel die
  Wartezeit weiter, ohne sie zu zeigen (`idle`, Spieluhr `now`, Videouhr `t`). Der Lauf ist bis zur letzten Murmel derselbe (gleicher
  Prüfwert beim Auszählen), das Video wird 20 s kürzer.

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
Bis zum Schlussbild ist keine Stelle länger als 4,5 s ohne neuen Klang, im Schlussbild höchstens 6,5 s (Test).

## Nachweise und Grenzen

- `test/colorcup.test.mjs`: faire Plätze, Wiederholbarkeit, ganzer Lauf mit Länge, Endstand, Auszählung und Tonplan.
- `test/colorcup-browser.test.mjs`: gleiche Rechnung in Browser und Node, Sprung-Regel an drei Stellen.
- Szenario-Listen in `core`, `config` und `presets` geprüft; `marble` nur angepasst. Kein vollständiger Testlauf.
- Das Hörurteil liegt beim Nutzer. Im Hochformat erscheint das Querbild verkleinert, ein eigenes Layout gibt es nicht.
- Freigegeben, ganz exportiert (321,4 s, 1080p60, −27,8 LUFS, höchstens −5,5 dBTP) und geplant für den 20.01.2027.
- Vorschaubilder: `scripts/colorcup-thumbnail.mjs`, gewählt ist A („PICK ONE!“), B („OH NO!“) bleibt Reserve. Keins verrät den Sieger.
- Noch offen: Begleit-Short, Vergleich sieben Tage nach der Veröffentlichung.
