# Short 1 MARBLE VS 1,000 DOMINOES (R66)

Stand 01.01.2027. Neues Szenario `dominoes`, Hochformat, 60 fps, 24,2 Sekunden, nahtlose Schleife. **Stand: vom Nutzer
freigegeben, ganz exportiert und für den 02.01.2027, 18:00 Uhr geplant.** Der Short ist zugleich der Versuch für ein Langvideo mit Dominosteinen: Steine, Licht, Murmel und Ton sind
dafür wiederverwendbar.

## Ablauf

| Zeit | Was passiert |
|---|---|
| 0 bis 1,6 s | Eine kleine Murmel rollt ihre Holzrampe hinunter, dahinter ragt schon Stein 1.000 auf |
| 1,6 bis 8,8 s | Sie stößt Stein 1 an (4,5 cm). Die Kette läuft als Spirale um die Murmel, aus hellen Steinen wird ein Regenbogen; am Boden leuchten die Zahlen 100 bis 900 auf |
| 8,8 bis 13,3 s | Die Steine wachsen von 14 cm auf Mannshöhe, vorbei an Stuhl und Auto |
| 13,3 bis 14,5 s | Stein 986 wackelt nur. Kurze Stille, dann fällt er doch |
| 14,5 bis 19,3 s | Die großen Steine donnern im Bogen zurück. Der letzte ist so hoch wie das Haus (6,4 m) und fällt genau auf die Murmel |
| 19,3 bis 21,1 s | „MISSED!“ Der Punkt im letzten Stein ist ein Loch, darin steht die Murmel heil neben ihrer Rampe |
| 21,1 bis 24,2 s | Die Kette läuft rückwärts, Stein 1 schubst die Murmel die Rampe hinauf: erstes Bild |

## Bau

- **Regel** (`dominoes/episode.js`): genau 1.000 Steine, jeder größer als der vorige. Die Winkel folgen der Geometrie starrer
  Dominosteine: Jeder gefallene Stein lehnt an seinem Nachbarn, erst mit der oberen Kante, dann mit der Fläche.
- **Vereinfacht:** Das Tempo steht im Drehbuch. In der Spirale fallen die Steine vier- bis fünfmal so schnell wie echte, die großen etwas
  langsamer als echte, damit sie schwer wirken. Das Wackeln und der Rücklauf sind Regie.
- **Zufall:** wählt nur die Farben. Der Ablauf ist bei jedem Seed gleich.
- **Bild** (`dominoes/renderer.js`): 3D mit Three.js, Sonne und weichen Schatten; alle Steine in zwei Zeichenaufrufen. Eine
  langsame Kamera, die mit der Größe der Steine zurückweicht; schnell ist sie nur einmal, vor dem Aufschlag. Kein HUD, ein einziges Wort.
- **Ton:** 16 neue weiche Klänge mit der Vorsilbe `dm1-`, reine Synthese. Das Rattern ist aus den echten Stoßzeiten der 1.000 Steine
  gebaut und ein einziger durchgehender Klang; wo viele Steine fallen, wird jeder einzelne leiser. Keine Musik, kein Grundgeräusch.
  Nach einer Änderung am Zeitplan muss `node scripts/build-domino-audio.mjs` neu laufen, ein Test achtet darauf.

## Ähnlichkeit

Dominosteine kamen im Projekt noch nicht vor. Bekannte Figuren spielen nicht mit. Ein Riesending, das am Ende fällt, gab es im
Silvester-Short; neu sind das Loch und die Kette, die zurückschlägt.

## Geprüft

- `test/dominoes.test.mjs` (7) und `test/dominoes-browser.test.mjs` (3): Anzahl und Größen, Abstände, Reihenfolge, das Loch passt um
  Murmel und Rampe, Ende gleich Anfang, gleicher Lauf in Node und Chromium, Sprung-Regel an vier Stellen, Klangdateien.
- Szenario-Listen in `core`, `config`, `marble` und `presets` (34 Tests): grün. Referenz-Hashes: identisch.
- Probe (erste 19,9 Sekunden, 1080 × 1920, 60 fps, mit Ton): −21,2 LUFS, Spitze −3,3 dBFS, Prüfung OK. In der Spirale rund −25 LUFS, bei den
  großen Steinen bis −16, im Aufschlag −13.
- Zweiter Ausschnitt vom Schluss (17 bis 24,2 s): −19,5 LUFS, Spitze −3,7 dBFS, Prüfung OK.
- Ganzer Export: 24,2 s, 1.452 Bilder, −21,0 LUFS, Spitze −3,3 dBFS, Prüfung OK. Letztes und erstes Bild fast gleich (SSIM 0,982, ein Bild Abstand).
- Kein vollständiger `npm test`. Der Ton ist nur gemessen, nicht gehört.

## Werkzeuge

```bash
node scripts/dominoes-lab.mjs
```

```bash
node scripts/dominoes-frames.mjs --at 0,7,16,20.8 --guides --out output/dominoes/blatt.jpg
```
