# Short DON'T PUSH IT, CHONK! (R65)

Stand 31.12.2026. Neues Szenario `dontpush`, Hochformat, 60 fps, 24 Sekunden, nahtlose Schleife. **Stand: vom Nutzer
freigegeben, ganz exportiert und für den 01.01.2027, 18:00 Uhr geplant.**

## Ablauf

| Zeit | Was passiert |
|---|---|
| 0 bis 3 s | CHONK schaut in die Kamera und schiebt eine einzelne Murmel vom Tisch, PIP fängt sie mit der Tasse |
| 3 bis 8,3 s | Glas mit 50 Murmeln, PIP mit Eimer: „NO!“ CHONK hält inne und schiebt trotzdem |
| 8,3 bis 14,3 s | Kugelglas mit 500, PIP mit Badewanne: Es wackelt an der Kante, ein Stups, es kippt |
| 14,3 bis 17,8 s | Säule mit 5.000, PIP hat nur noch die Tasse. CHONK drückt mit aller Kraft und gibt auf, „PHEW!“ |
| 17,8 bis 21,3 s | Ein kleiner Stups, die Säule kippt und platzt. Die Flut hebt beide hoch, „OOPS.“ |
| 21,3 bis 24 s | PIP zieht an der Kette „FLUSH“, alles läuft ab, CHONK räumt den Tisch, die erste Murmel kommt zurück: erstes Bild |

## Bau

- **Physik:** Murmeln aus `toomany/solver.js` (unverändert). Alle 5.000 werden einzeln gerechnet. Solange ein Gefäß herabgelassen
  wird oder die Säule noch heil ist, liegen die Murmeln darin fest; danach rechnet die Physik jede einzeln.
- **Ehrlicher Fang:** Das Schild zeigt, was wirklich in Tasse, Eimer und Wanne liegt. Bei Seed 1: 1 von 1, 37 von 50,
  390 von 500 und 29 von 5.000.
- **Regie:** Die Zeitpunkte der Stupser, das Kippen und das Platzen sind gesetzt. Beim Spülen zieht die Schwerkraft stärker, und
  Murmeln am Rand werden nach unten geschoben, damit das Bild rechtzeitig leer ist.
- **Auftrieb:** CHONK und PIP schwimmen auf der gemessenen Höhe der Murmeln neben ihnen.
- **Bild** (`dontpush/renderer.js`): abendliche Küche mit fester Kamera; Murmeln, Figuren und Schrift aus `toomany/art.js`, dort
  nichts geändert. Die Säule ist in Farbschichten gefüllt, damit man die Strömung sieht. Nur ein Comic-Wort, beim Platzen.
- **Ton:** 21 Klangarten aus vorhandenen, weichen Dateien, keine Musik, kein Grundgeräusch. Ein Guss ist ein Klang, nicht hundert.
  Höchstens drei Klänge in 0,4 Sekunden.

## Ähnlichkeit

Regel (vom Tisch schieben, unten fangen) und Schauplatz gab es noch nicht. CHONK und PIP sind bekannt, viele Murmeln in Stufen gibt
es auch in R53 und R63; dort ging es um Belastung, hier um den Fang.

## Geprüft

- `test/dontpush.test.mjs` (5) und `test/dontpush-browser.test.mjs` (3): Reihenfolge, gezählter Fang, 50, 500 und 5.000 Murmeln
  wirklich da, Flut bleibt im Bild, Ende gleich Anfang, gleicher Lauf in Node und Chromium, Sprung-Regel an fünf Stellen, Mischplan, Klangdateien.
- Szenario-Listen in `core`, `config`, `marble` und `presets` (34 Tests): grün. Referenz-Hashes: identisch.
- Vier Läufe (Seed 1 bis 4) ohne Fehler, am Ende bleibt jeweils nur die erste Murmel übrig.
- Probe (erste 19,9 Sekunden, 1080 × 1920, 60 fps, mit Ton): −22,1 LUFS, Spitze −3,8 dBFS, Prüfung OK. Zweiter
  Ausschnitt vom Schluss (17 bis 24 s): −18,6 LUFS, Spitze −5,8 dBFS, Prüfung OK.
- Ganzer Export: 24,0 s, 1.440 Bilder, −20,9 LUFS, Spitze −3,8 dBFS, Prüfung OK. Letztes und erstes Bild fast gleich (SSIM 0,974, ein Bild Abstand).
- Kein vollständiger `npm test`. Der Ton ist nur gemessen, nicht gehört.

## Werkzeuge

```bash
node scripts/dontpush-lab.mjs --from 1 --to 4
```

```bash
node scripts/dontpush-frames.mjs --at 0,7,16,20.8 --guides --out output/dontpush/blatt.jpg
```
