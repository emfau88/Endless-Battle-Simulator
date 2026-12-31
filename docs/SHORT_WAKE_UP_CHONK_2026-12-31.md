# Short HOW MANY MARBLES WAKE UP CHONK? (R63)

Stand 31.12.2026. Begleit-Short zum Langvideo [HOW MANY MARBLES IS TOO MANY?](LANGVIDEO_TOO_MANY_2026-12-24.md) (R53): Jedes
Langvideo bekommt einen Short, der dorthin führt. Neues Szenario `overload`, Hochformat, 60 fps, 22,1 Sekunden (Seed 21).
Probe vom Nutzer freigegeben, am 31.12. ganz exportiert und für den 06.01.2027, 18:00 Uhr geplant, eine Stunde nach dem Langvideo.

## Idee

Ein Schacht mit drei Böden, unten schläft CHONK. Es kommen immer mehr Murmeln, bis Papier, Keks und Eis nacheinander brechen
und zum Schluss CHONK aufwacht. Der Test kommt im Langvideo nicht vor, der Short verrät dort also keine Antwort.

| Zeit (Seed 21) | Was passiert |
|---|---|
| 0 bis 2 s | Erstes Bild: Murmeln fallen schon, „HOW MANY MARBLES WAKE UP CHONK?“. Das Papier reißt bei 39 |
| 2 bis 9 s | Der Keks bekommt Risse und bricht bei 103, das Eis bei 205; PIP fährt mit dem Aufzug mit |
| 9 bis 13 s | CHONK ist bis zum Hals begraben und blinzelt einmal: „HE MOVED!“ |
| 13 bis 16 s | „SHHH!“, die letzten fünf Murmeln fallen einzeln, jeder Ton höher |
| 16 bis 20 s | CHONK wacht bei 382 auf und pustet alles aus dem Schacht, „382 WAS TOO MANY!“ |
| 20 bis 22 s | CHONK schläft wieder ein, neue Böden, das Ende ist genau das erste Bild |

## Bau

- **Ehrliche Zahlen** (`overload/episode.js`): Der Seed legt fest, wie viel jeder Boden trägt. Er bricht, sobald mehr Murmeln
  wirklich auf ihm liegen. CHONK wacht genau bei seiner Zahl auf. Physik aus `toomany/solver.js`, dort nichts geändert.
- **Brocken:** Keks und Eis zerfallen in Stücke, die mitfallen und liegen bleiben; sie zählen nicht mit.
- **Schleife:** Während die Murmeln draußen fallen, läuft die nächste Runde mit demselben Seed schon an. Ihr Zustand am Ende
  gleicht dem Zustand im ersten Bild, das prüft ein Test.
- **Bild** (`overload/renderer.js`): Blaupause, CHONK, PIP und Murmeln wie im Langvideo. Comic-Stern und Wort nur bei den drei
  Brüchen und beim Fauchen. Unter Bildzeile 1540 liegt nur Boden, dort zeigt YouTube Titel und Kanalname.
- **Ton:** 20 Klangarten aus vorhandenen Dateien, keine Musik, kein Grundgeräusch. Höchstens drei wichtige Klänge in
  0,4 Sekunden, jeder Klang hat einen Mindestabstand.

## Messwerte

52 Läufe (Seeds 1 bis 52), keiner fehlerhaft: keine Murmel verloren, Zahl gleich Grenze, Schleife passt, Schacht am Ende leer.

| | kleinster | mittlerer | größter Wert |
|---|---|---|---|
| Papier | 30 | 35 | 40 |
| Keks | 95 | 107 | 117 |
| Eis | 203 | 221 | 234 |
| CHONK | 356 | 375 | 400 |
| Länge | 21,3 s | 21,9 s | 22,7 s |

Probe (erste 19,9 Sekunden, 1080 × 1920, 60 fps, mit Ton): −19,5 LUFS, Spitze −3,5 dBFS, wie der Drachen-Short (−19,2 LUFS). Einzige
Tonpause unter −42 dB ist die gewollte Stille von 0,5 s vor dem Aufwachen. Ganzer Export: 22,07 s, 1.324 Bilder, −19,4 LUFS, Prüfung OK.

## Geprüft

- `test/overload.test.mjs` (4) und `test/overload-browser.test.mjs` (3): Zahlen gleich Grenzen, keine Murmel verloren, Ende gleich
  Anfang, Reihenfolge der Ereignisse, gleicher Lauf in Node und Chromium, Sprung-Regel an vier Stellen, Mischplan, alle Klangdateien vorhanden.
- Die Szenario-Listen in `core`, `config`, `marble` und `presets` (34 Tests): grün. Referenz-Hashes: identisch.
- Kein vollständiger `npm test`. Der Ton ist nur gemessen, nicht gehört.

## Werkzeuge

```bash
node scripts/overload-lab.mjs --from 1 --to 13
```

```bash
node scripts/overload-frames.mjs --at 0,3,9.5 --seed 21 --guides --out output/overload/blatt.jpg
```

## Offen

- Am 06.01.2027 ab 17:00 Uhr den Link auf das Langvideo setzen; vorher geht es nicht, weil es noch nicht öffentlich ist.
