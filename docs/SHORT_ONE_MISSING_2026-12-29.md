# Short 1 MARBLE IS MISSING (R60)

Stand 29.12.2026. Begleit-Short zum Langvideo [15,000 MARBLES TURN AN EGG INTO A DRAGON](LANGVIDEO_EGG_DRAGON_PLAN_2026-12-27.md)
(R59), Wunsch des Nutzers vom 29.12.: Jedes Langvideo bekommt einen Short, der seine stärkste Szene zeigt und dorthin führt.
Neues Szenario `onemissing`, Hochformat, 60 fps, 20,1 Sekunden. Gebaut, vom Nutzer freigegeben,
am 29.12. ganz exportiert und für den 03.01.2027 geplant.

## Idee

15.000 Murmeln, eine fehlt: „Can you find it?“ Die fehlende Murmel ist das goldene Herz. Es liegt vom ersten Bild an unter dem
schlafenden Kater CHONK und lugt links hervor, alle 1,9 Sekunden blitzt es kurz. Wer sucht, kann es also wirklich finden.

| Zeit | Was passiert |
|---|---|
| 0 bis 2,3 s | Erstes Bild mitten im Strom: Murmeln schießen aus dem Ei in den halb vollen Drachen, „15,000 MARBLES, 1 IS MISSING“ |
| 2,4 bis 4,6 s | „CAN YOU FIND IT?“, Flügel und Kopf laufen voll |
| 4,6 bis 6,9 s | Zähler läuft auf 14,999 und bleibt rot stehen |
| 7 bis 11,9 s | PIP wundert sich und bellt, CHONK steht auf, das Herz fliegt in die Brust |
| 11,9 bis 15,6 s | 15,000 in Gold, zwei Herzschläge, Risse im Glas, die Augen gehen auf, die Sonne geht auf |
| 15,6 bis 18,9 s | Das Glas springt weg, der Drache brüllt und freut sich, Konfetti |
| 18,9 bis 20,1 s | Rücklauf bis genau zum ersten Bild |

Das Feuer und der Rest der Maschine bleiben dem Langvideo vorbehalten.

## Bau

- **Eigenes Szenario statt Umbau.** Das Langvideo ist geplant und seine Endlage gehört zu genau seinem Bauplan. Aus
  `eggdragon/plan.js` sind nur drei Rasterfunktionen (`Flat`, `fill`, `distance`) nach außen gegeben; Lauf, Endlage und Bild des
  Langvideos sind unverändert (Test `eggdragon.test.mjs` grün).
- **Physik im Zeitraffer** (`onemissing/solver.js`): 9.427 Murmeln liegen schon (Lage aus dem Langvideo), 5.572 fallen durch fünf
  Rohre; 96 Bilder sind vor dem ersten Bild gerechnet. Jedes Rohr hat eine feste Zahl, danach klappt es zu. Das mittlere macht
  Pause und bringt die letzten 160 Murmeln, damit Hörner und Kamm voll werden.
- **Rücklauf** aus einem Band: Die Simulation hält beim Füllen alle sechs Bilder die Lage der fallenden Murmeln fest. Alles andere
  hängt allein an der Zeit der Geschichte (`tau`), die am Ende zurückläuft.
- **Bild:** neues Tal im Hochformat, Mondnacht, die zum Sonnenaufgang wird. Unter Bildzeile 1530 liegt nur Boden, weil YouTube
  dort Titel und Kanalname zeigt. Keine losen Murmeln im Gras, sonst sucht man an der falschen Stelle.
- **Ton:** 21 Klangarten, alle aus vorhandenen Dateien. Keine Musik, kein Grundgeräusch: Das Rauschen folgt den Murmeln und endet
  mit ihnen, die letzten ticken leise und steigend.

## Messwerte

| | erste Probe | jetzt |
|---|---|---|
| Zähler erreicht 14.999 | 8,5 s | 6,8 s |
| Zähler steht unterwegs still | rund 0,8 s | nicht mehr sichtbar |
| Wacher Drache ohne Glas | 1,9 s | 3,3 s |
| Längste Tonpause (unter −42 dB) | keine | 0,45 s, kurz bevor das Glas springt |
| Lautheit | −19,9 LUFS | −19,2 LUFS |

Rechenzeit der Physik rund 3 Sekunden für den ganzen Lauf.

## Geprüft

- `test/onemissing.test.mjs` (4) und `test/onemissing-browser.test.mjs` (3): gleicher Lauf in Node und Chromium, Endlage passt, alle
  14.999 Murmeln kommen an, keine verlässt das Glas, Rücklauf endet im ersten Bild, Sprung-Regel an vier Stellen, Mischplan.
- `test/eggdragon.test.mjs`, die Szenario-Listen in `core`, `config`, `marble` und `presets` und die Referenz-Hashes: grün,
  Hashes identisch.
- Kein vollständiger `npm test`. Der Ton ist nur gemessen, nicht gehört.

## Werkzeuge

```bash
node scripts/onemissing-run.mjs --write-home
```

```bash
node scripts/onemissing-frames.mjs --at 0,3.4,6.95,16.8 --guides
```

Nach jeder Änderung an `plan.js` oder `solver.js` die Endlage neu schreiben; `--guides` zeigt, was YouTube verdeckt.

## Stand

Am 29.12.2026 freigegeben, ganz exportiert (1080×1920, 60 fps, 1.206 Bilder, 20,1 s, −19,2 LUFS) und für den 03.01.2027, 18:00 Uhr
geplant, eine Stunde nach dem Langvideo. Vorschaubild ist das erste Bild des Shorts.

**Offen:** Der Link zum Langvideo lässt sich erst setzen, wenn es öffentlich ist (03.01., 17:00 Uhr); bis dahin zeigt der Short auf BEACH
VS DESERT. Danach Vergleich nach sieben Tagen (ab 10.01.2027). Ein Hörurteil des Nutzers liegt nicht vor.
