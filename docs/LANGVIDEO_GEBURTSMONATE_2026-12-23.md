# Bericht: Langvideo Geburtsmonate, WHICH BIRTH MONTH SURVIVES? (R52)

Stand 23.12.2026. Auftrag des Nutzers vom 23.12.: Die Geburtsmonate nicht als Lava-Short (Lava lief gerade erst, die
meisten Monate wären nach Sekunden weg), sondern als Langvideo. Vom Nutzer am 23.12. freigegeben, ganz exportiert.

## 1 · Idee

Ablauf wie [ONE BY ONE](LANGVIDEO_ONE_BY_ONE_2026-12-18.md): 24 Murmeln, 21 Räume, je Raum fliegt genau eine raus,
Finale zu dritt. Neu: **Jeder Monat hat zwei Murmeln, also zwei Leben.** Ein Monat ist erst verloren, wenn beide raus
sind. So bleibt fast jeder Zuschauer lange mit seinem Monat im Rennen.

## 2 · Was gebaut ist

| Teil | Datei | Inhalt |
|---|---|---|
| Level | `levels/months.js` | `birthmonths`, gebaut mit dem Baukasten von ONE BY ONE (`build(id, rooms, over)`). 19 der 21 Räume kamen dort nicht vor (gleich sind nur POPCORN und SPEED STRIP). Welten Spielzeug, Riff, Bäckerei. Finale ohne Zoom, damit die ganze Raumbreite im Bild bleibt |
| Kader | `cast.js` | `months24`: `months12` zweimal (`twin`). `lineup` mit `draw`: Los, welche Murmel welchen Namen trägt, aus eigenem Seed-Strom. Das Los ändert nur Name und Aussehen, nicht das Rennen (Test) |
| Anzeige | `levels/months-art.js` | Links Raum, Regel und `MONTHS LEFT`. Rechts alle zwölf Monate mit zwei Herzen; wer ein Leben verliert, blinkt rot, wer beide verliert, wird grau. Band `JULY IS OUT!`. Im Finale die letzten drei groß |
| Sprungprobe | `scripts/knockout-seek.mjs` | `--lead`: späte Zeitpunkte ohne Malen ab Sekunde 0; dazu die Berichtigung zum ersten Bild (auch im PR zum Santa-Short) |

## 3 · Räume

Gemessen mit 24 Murmeln in drei Reihenfolgen. Nicht genommen: SUDDEN DROP (wirft früh mehrere zugleich raus), MUSICAL
CUPS (in sechs von zehn Läufen ein Hänger). BOUNCE HOUSE steht hinten, weil es an Stelle 6 Anstöße brauchte.

THE CHEST, STAIR LIFT, TUBE MAIL, VACUUM, GOLDEN TOOTH, POPCORN, CABLE HOOKS, DRAWBRIDGE, HELPING HAND, REVERSE!,
CATAPULT, BUCKET LINE, GOLD RUSH!, THIN ICE, PRESSURE PLATE, SORTER, FERRIS WHEEL, BOUNCE HOUSE, ESCAPEMENT, SPEED STRIP,
RED BOX, Finale.

## 4 · Wahl des Laufs

48 Seeds, davon 18 ganz sauber; jeder Lauf endet beim ersten verfehlten Ziel (Anstoß, Hänger, nicht genau eine je Raum). Die meisten
Absagen: STAIR LIFT (Anstoß), THIN ICE und SORTER (nicht genau eine). Danach das Los nach festen Zielen: erster Monat
in Raum 8 bis 10 ganz raus, drei verschiedene Monate im Finale.

**Gewählt: Seed 38, Los 18.** 5:26 min. JUNE verliert ihr erstes Leben schon in Raum 1 und gewinnt mit 0,18 s
Vorsprung vor JULY. Bis 2:12 min sind alle zwölf Monate dabei, nach 3 min noch elf, nach 4 min noch sieben.

## 5 · Geprüft

- Liga-Tests: neuer Test zum Langvideo, dazu ONE BY ONE, Lava-Sonderfolge, Sound-Kit, Kader, LAVA und SNAKE PIT, alle
  grün. Die ganze Liga-Testdatei und der volle `npm test` liefen nicht.
- `npm run golden`: identisch mit der Referenz (vor der letzten Änderung, dem Zoom im Finale nur dieses Levels).
- Sprungprobe bei 6, 20, 133,5, 317 und 320,5 s: Zustand und Bild gleich.
- Probe: erste 20 s in 1080p60 mit Ton, nur lokal. Sie entstand vor der Änderung am Zoom im Finale; der gezeigte
  Ausschnitt ist davon nicht betroffen.

## 6 · Grenzen

- Ganzer Export: 326,3 s, 1080p60, −23,9 LUFS, Spitze −6 dBFS, Prüfung OK, Endstand `80bc047e`; nur lokal.
- Kleine Karten (zum Beispiel an den Haken) können sich kurz überlappen, wie in ONE BY ONE.
- Die Probe lief neben anderen Rechnungen nur mit 3,6 Bildern je Sekunde; der ganze Export allein mit rund 17.
