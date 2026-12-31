# Short NEW YEAR'S BALL DROP WITH 2,027 MARBLES (R64)

Stand 31.12.2026. Silvester-Short, neues Szenario `balldrop`, Hochformat, 60 fps, 21,2 Sekunden, nahtlose Schleife. Er ersetzt
den geplanten Liga-Short COUNTDOWN (`WHO STRIKES TWELVE FIRST?`), der nicht gebaut wurde. **Stand: vom Nutzer freigegeben, ganz
exportiert und für den 31.12.2026, 18:00 Uhr geplant.**

## Ablauf

| Zeit | Was passiert |
|---|---|
| 0 bis 1,7 s | Erstes Bild: CHONK mit Partyhut auf einer Glaskugel voller Murmeln, hoch über der Stadt; die Falltür öffnet sich |
| 1,7 bis 11 s | Countdown 10 bis 1, jede Sekunde bricht ein Boden: Geschenkpapier, Waffel, Schokolade, Zuckerstange, Käse, Glas, Melone, Holz, Mauer |
| 11,4 s | „CLANG!“: Der letzte Boden ist aus Stahl und hält, der Countdown hängt bei 1 |
| 12 bis 15 s | PIP: „JUMP, CHONK!“, CHONK: „…FINE.“, Salto und Bauchklatscher, „WHAM!“ |
| 15,8 bis 19,9 s | Die Kugel platzt, alle 2.027 Murmeln fliegen auf ihren Platz und bilden „2027“, Feuerwerk, „HAPPY NEW YEAR!“ |
| 19,9 bis 21,2 s | Die Kamera fährt am wieder heilen Turm nach oben zum ersten Bild |

## Bau

- **Uhr statt Zufall** (`balldrop/episode.js`): Der Countdown ist die Regel. Jeder Boden hält genau bis zur nächsten vollen
  Sekunde. Das ist gewollte Regie, keine gemessene Belastung wie bei R63.
- **Ehrliche Zahl:** Die Jahreszahl wird in ein Sechseckraster zerlegt, dessen Abstand so gewählt ist, dass genau 2.027
  Murmeln hineinpassen. Jede Murmel hat eine eigene Bahn von der Kugel zu ihrem Platz.
- **Alles hängt nur an der Zeit** (keine Zustände, die sich aufschaukeln), deshalb gelten Sprung-Regel und Schleife von selbst.
- **Bild** (`balldrop/renderer.js`): drei Häuserzeilen mit eigener Geschwindigkeit, Lampen am Turm, Publikum aus Murmeln.
  Murmeln, CHONK, PIP und Schrift aus `toomany/art.js`, dort nichts geändert. Wörter nur bei den zwei großen Schlägen.
- **Ton:** 27 Klangarten aus vorhandenen Dateien, keine Musik, kein Grundgeräusch. Jeder Boden klingt anders, der Ton der
  Zahl steigt. Höchstens drei Klänge in 0,4 Sekunden.

## Ähnlichkeit

Böden, die nacheinander brechen, gibt es auch in R63 (geplant für den 06.01.2027). Anders sind Regel (Uhr statt Murmelzahl),
Schauplatz, Material, Figurenrolle und Schluss.

## Geprüft

- `test/balldrop.test.mjs` (4) und `test/balldrop-browser.test.mjs` (3): Sekundentakt, Kugel bleibt im Bild, genau 2.027
  verschiedene Plätze, Ende gleich Anfang, gleicher Lauf in Node und Chromium, Sprung-Regel an fünf Stellen, Mischplan, Klangdateien.
- Szenario-Listen in `core`, `config`, `marble` und `presets` (34 Tests): grün. Referenz-Hashes: identisch.
- Probe (erste 19,9 Sekunden, 1080 × 1920, 60 fps, mit Ton): −19,9 LUFS, Spitze −3,5 dBFS, Prüfung OK.
- Ganzer Export: 21,17 s, 1.270 Bilder, −20,1 LUFS, Spitze −3,5 dBFS, Prüfung OK. Letztes und erstes Bild fast gleich (SSIM 0,969, ein Bild Abstand).
- Kein vollständiger `npm test`. Der Ton ist nur gemessen, nicht gehört.

## Werkzeuge

```bash
node scripts/balldrop-lab.mjs
```

```bash
node scripts/balldrop-frames.mjs --at 0,5.2,15,19 --guides --out output/balldrop/blatt.jpg
```
