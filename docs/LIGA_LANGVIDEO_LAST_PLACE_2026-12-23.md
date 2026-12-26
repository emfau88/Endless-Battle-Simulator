# Murmel-Liga · Langvideo LAST PLACE IS OUT! (23.12.2026)

Auftrag des Nutzers vom 23.12.2026: nach Hot Potato das Long bauen, zuerst nur als Probe. Stand: Bilder und Probe gezeigt,
am 23.12. freigegeben, ganz exportiert (Seed 37, 594,45 s, 60 fps, Prüfung OK, 28 min Rechenzeit) und für den 27.12. geplant.

## Idee

24 Murmeln, 20 Runden. In jeder Runde fliegt die Letzte raus, in den Runden 5, 9 und 13 die letzten zwei. Zwei Murmeln
fahren das Finale. Anders als die beiden Türme davor nutzt das Bild die volle Breite: Jede Runde ist genau ein Bild
hoch, die Kamera steht still und gleitet nur zwischen den Runden nach unten.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Strecke | `levels/lastplace.js` | Level `lastplace` (16:9). Jede Runde ist eine Liste von Reihen (Bahn mit Löchern, Toren, Drehkreuzen, Bändern, Falltüren, Wellen; Nagelfeld, Klappweichen, wandernde Böden, Kippbrett, Ringe, Trommeln, Labyrinth, Sprungtücher). Das Gefälle ergibt sich aus der Höhe, die übrig bleibt |
| Zeichnung | `levels/lastplace-art.js` | Eigene Farbe und eigenes Muster je Runde, Rangliste rechts, rote Marke LAST über der Letzten, OUT-Karte, Siegerkarte, Laufbänder mit Pfeilen |
| Tempo | `physics.js`, `levelsim.js` | Neues Level-Feld `bands`: Bewegte Teile rechnen nur in der laufenden Runde und ihren Nachbarn. Ein Lauf rechnet damit etwa 4,5-mal so schnell; nach 60 s liegen alle Murmeln genau gleich |
| Fehler behoben | `levelsim.js` | Laufbänder liefen nach dem Laden eines Standes einen Schritt lang mit dem Tempo vom Start |
| Sprungprobe | `scripts/knockout-seek.mjs` | `--warm s`: malt nur die letzten Sekunden vor jedem Zeitpunkt; nennt die Stelle der größten Abweichung |

## Messwerte (56 ganze Läufe, nur Simulation)

- Alle 56 fertig, keine Hänger, keine Zeitgrenze. Median 12 Anstöße je Lauf (eine stehende Murmel bekommt einen kleinen Schubs).
- Länge: Median 9:45 min, von 9:16 bis 10:14.
- Gewählt: **Seed 37** (9:54 min). STEEL kommt fünfmal als Letzte noch hinein, gewinnt das Finale gegen GOLDIE mit 1,22 s
  nach drei Führungswechseln.

## Geprüft

- Neuer Test für das Level (zwei Runden, Laden gleich, `bands` ändert nichts), dazu HOT POTATO, Sound-Kit, SNAKE PIT,
  SANTA, NAUGHTY und TREE: 7 von 7 grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz.
- Sprungprobe an 13 Zeitpunkten zwischen 1 s und 588 s: Zustand nach der Korrektur der Laufbänder überall gleich. An einigen
  Zeitpunkten weichen wenige Bildpunkte ab, und das Skript meldet dann „FEHLER“. Gegenprobe: Der Browser malt auch
  dasselbe Bild mit demselben Stand zweimal leicht verschieden (bei 20,3 s und 121 s), es liegt also nicht am Level.
- Node und Browser kommen zum selben Ergebnis.

## Grenzen

- Nur für 16:9 gestaltet.
- Wer raus ist, verschwindet durch eine Klappe in der Bahn; die OUT-Kiste neben dem Becken bleibt leer.
- Der Ton nutzt vorhandene Klänge; das Hörurteil liegt beim Nutzer.
