# Murmel-Liga · Short CAN CHONK FIT THROUGH? (25.12.2026)

Auftrag des Nutzers vom 25.12.2026 („ja zum short“): Short für Mittwoch, den 30.12. CHONK ist der dicke Kater aus
[TUG OF WAR](LIGA_SHORT_TUG_OF_WAR_2026-12-24.md) und dem Langvideo
[HOW MANY MARBLES](LANGVIDEO_TOO_MANY_2026-12-24.md). Eine einzige Frage, kein Rennen, niemand scheidet aus.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Spiel | `levels/chonk.js` | Level `chonk`: CHONK als weicher Körper (Ring aus 96 Punkten, Fläche bleibt erhalten, weiche Haut) fällt durch ein Haus mit sechs Engstellen; Druckmodell je Engstelle |
| Zeichnung | `levels/chonk-art.js` | sechs eigene Räume im Schnitt, Kater mit mitfließendem Fell, Gesicht, Halsband, Pfoten und Schwanz, PIP mit Helm, Maus mit Schild „NOPE!“ |
| Figur | `levels/tugwar-art.js` | gibt Augen, Schnauze und Rasse als Bausteine heraus (`parts`), Bild unverändert |
| Klänge | `build-marble-kit-audio.mjs`, `marblekit.js` | sieben neue, nur Synthese (`ck1-*`): Plumps, Quetschen, Plopp, Rutschen, Walzen, PIP-Landung, reißender Karton; die 58 Dateien davor sind bitgleich |

## Ablauf (Seed 242)

| Zeit | Was |
|---|---|
| 0,0 s | CHONK fällt ins Bild, an der Wand steht die Frage, am Boden „75 % OF CHONK“ |
| 2,0 s | durch das Loch im Holzboden |
| 4,6 s | durch die Torte (55 %) |
| 7,1 s | rutscht als lange Katze durch das Glasrohr (40 %) |
| 8,8 s | die Nudelwalzen ziehen ihn hinein (25 %) |
| 11,3 s | Mauseloch (10 %): drei Versuche, er steckt fest |
| 14,5 s | PIP springt ihm auf den Kopf, 0,8 s später ist er hindurch |
| 16,7 s | statt des Riesenbetts nimmt er den winzigen Karton „NOT FOR CATS“ |
| 19,5 s | der Kartonboden reißt, er fällt genau ins erste Bild |

Alles Wichtige liegt oberhalb von y 1440, darunter steht in Shorts der Titel. Die Prozente sind die Lochbreite im
Verhältnis zu CHONKs Breite.

## Messwerte

- 270 Läufe, keiner bleibt stecken: Länge 19,2 bis 21,2 s (Median 20,7 s), Fläche höchstens 3,2 % Abweichung.
- In einem der 270 Läufe rutscht er ohne PIP durchs Mauseloch; solche Läufe werden nicht verwendet.
- Gewählt: **Seed 242** (20,5 s): erstes Loch nach 2,0 s geschafft, steckt 3,2 s im Mauseloch fest, kaum seitliches Wandern.

## Geprüft

- Gezielte Tests: CAN CHONK FIT THROUGH? und Sound-Kit grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz. Klangdateien mit `--check` geprüft (65 Klänge).
- Sprungprobe an sechs Zeitpunkten: null Abweichung.
- Schleife: Das letzte Bild liegt genau einen Bildschritt vor dem ersten (Haus, Kamera und Fallweg, im Test festgehalten).
- Probe (die ersten 20 von 20,5 s): 1080 × 1920, 60 Bilder pro Sekunde, Prüfung OK, −24,2 LUFS, Spitze −9,8 dBFS.
- Ganzer Export nach Freigabe: 20,5 s (1229 Bilder), 1080 × 1920, 60 Bilder pro Sekunde, Prüfung OK, −24,2 LUFS,
  Spitze −9,8 dBFS. Für den 30.12. geplant.
- Dabei gefunden und behoben: Von Sekunde 6 bis 15 waren die Klänge rund 20 dB zu leise, weil sie an ihrem Platz im Haus
  statt in der Bildmitte lagen. Jetzt ist die Lautstärke durchgehend gleichmäßig (Lautheitsspanne 5,4 statt 24,6 LU).

## Grenzen

- Klänge sind berechnet und gemessen, nicht angehört. Das Hörurteil liegt beim Nutzer.
- Nur Hochformat.
