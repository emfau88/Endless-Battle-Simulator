# Murmel-Liga · Weihnachts-Shorts NAUGHTY OR NICE? und WHO LIGHTS THE TREE? (23.12.2026)

Auftrag des Nutzers vom 23.12.2026: zwei weitere Weihnachts-Shorts, gedacht für den 24. und 25.12. Stand: gebaut, je eine
Probe von 20 s mit Ton. Ganzer Export am 23.12. freigegeben und
gelaufen: beide 1080 × 1920, 60 Bilder pro Sekunde, 22,2 s und 25,5 s, mit Ton, Prüfung OK.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| NAUGHTY OR NICE? | `levels/naughty.js`, `levels/naughty-art.js` | Level `naughtynice`, 8 Murmeln, drei Kontrollen. Santa prüft jede einzeln: `NICE` rollt mit Heiligenschein weiter, `NAUGHTY` wird zu Kohle und fällt aus dem Bild (2, 3, dann 2). Eine besticht ihn mit einem Keks und kommt durch. Baustein `judge` mit verdecktem Plan aus dem Seed; eine Kontrolle öffnet erst, wenn die davor fertig ist. Bild: Werkstatt mit Zuckerstangen-Bahnen |
| WHO LIGHTS THE TREE? | `levels/xmastree.js`, `levels/xmastree-art.js` | Level `xmastree`, 12 Murmeln, Rennen ohne Ausscheiden über neun Äste eines Riesenbaums. Jede Lampe leuchtet in der Farbe der ersten Murmel, die vorbeikommt. Sechs kaputte Lampen geben der Ersten, die sie erreicht, einen Schlag zurück (`ZAPPED!`). Wer den Schalter umlegt, lässt den Baum in seiner Farbe leuchten; die Kamera fährt zurück, bis er ganz im Bild ist |
| Haken | `levelsim.js`, `renderer.js` | Neues Level-Feld `xmas`: Name des Bausteins für eigene Kamera, Zeichnung und Anzeige. Weitere Shorts brauchen dort keine eigene Abfrage mehr |
| Ton und Gründe | `marblekit.js`, `liga.js` | Vorhandene Kit-Klänge für `NICE`, `COOKIE`, `ZAPPED`; neuer Grund `naughty` |

## Messwerte (je 250 Läufe, nur Simulation)

| | NAUGHTY OR NICE? | WHO LIGHTS THE TREE? |
|---|---|---|
| Fertig | 246 von 250; vier bleiben hängen (in einem nachgesehenen Fall verkeilten sich Murmeln unter den Stiften am Start) | 250 von 250, niemand fällt heraus |
| Länge | Median 21,5 s | Median 25,1 s |
| Gewählt | **Seed 216** (21,7 s): erstes Aus nach 3,5 s, FERN besticht Santa und gewinnt | **Seed 12** (25,0 s): RUBY bekommt zwei Schläge, übernimmt 1,5 s vor dem Ziel wieder die Führung und gewinnt mit 0,26 s |

## Geprüft

- Neue Tests für beide Level in `test/knockout-liga.test.mjs` (gewählter Lauf, Regeln, Sichern und Laden gleich), dazu
  SANTA und Sound-Kit: 4 von 4 grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz.
- Sprungprobe: vier Zeitpunkte in `naughtynice`, vier in `xmastree`, alle pixelgleich.

## Grenzen

- Nur für 9:16 gestaltet.
- NAUGHTY OR NICE? ist verdeckte Regie: Wie viele je Kontrolle ausscheiden und dass die Bestecherin durchkommt, steht fest.
- Der Ton nutzt nur vorhandene Klänge; das Hörurteil liegt beim Nutzer.
