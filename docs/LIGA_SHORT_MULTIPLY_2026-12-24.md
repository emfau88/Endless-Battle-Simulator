# Murmel-Liga · Short ×2 OR ×3: WHO BREAKS OUT FIRST? (24.12.2026)

Auftrag des Nutzers vom 24.12.2026: Short für Dienstag, den 29.12., nach dem Muster „eine einzige Frage, sofort
verständlich“. Vom Vorbild ist nur das Prinzip übernommen (zwei Zahlen im Wettlauf), nicht Bild oder Ablauf. Die Probe
ist freigegeben und auf ausdrücklichen Wunsch für den 29.12. geplant.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Spiel | `levels/multiply.js` | Level `multiply`: zwei Kaugummi-Automaten. CANDY (×2, flink) und GALAXY (×3, langsam) stampfen auf einen Knopf, jeder Tritt vervielfacht die Baby-Murmeln im Glas. Ab 500 platzt es. Eigene kleine Physik für bis zu 1241 Babys |
| Zeichnung | `levels/multiply-art.js` | sonnengelber Süßwarenladen, Leuchtschild mit der Frage und allen Ansagen, Bonbon im Papier gegen Planet mit Ring, Babys mit Augen, Risse, Platzen, Zurückspulen |
| Klänge | `build-marble-kit-audio.mjs`, `marblekit.js` | fünf neue, nur Synthese: Tritt mit steigendem Ton, zwei Plopp-Schwälle, prasselnde Murmeln, Zurückspulen; die 47 Dateien davor sind bitgleich |
| Haken | `knockout.js` | `loop: true` im Level: Das Video endet genau im ersten Bild, ohne die übliche halbe Sekunde Standbild |

## Ablauf (Seed 93)

| Zeit | Was |
|---|---|
| 0,0 s | Schild „WHO BREAKS OUT FIRST?“, riesig ×2 und ×3, FAST und SLOW, je ein Baby im Glas |
| 0,7 s | erster Tritt; ab jetzt wechselt die Führung elfmal |
| 7,2 s | CANDY tritt daneben, ×3 liegt vorn (81 zu 32) |
| 8,6 s | bei GALAXY klemmt der Knopf (JAMMED), ×2 holt auf |
| 11,1 s | 256 zu 243, beide Gläser haben Sprünge: ONE MORE STOMP! |
| 12,0 s | 512 sind zu viele: IT'S ABOUT TO BLOW! |
| 12,6 s | Das rote Glas platzt, 0,33 s später das blaue; ×2 gewinnt |
| 16,1 s | Das Bild spult zurück bis genau ins erste Bild |

Niemand scheidet aus. Alles Wichtige liegt oberhalb von y 1440, die Knöpfe der Shorts-Ansicht verdecken nur den Rand des
rechten Glases.

## Regeln

- ×2 braucht neun Tritte bis 512, ×3 sechs bis 729; ×3 braucht je Tritt knapp anderthalbmal so lange.
- Aus dem Seed: Abstand der Tritte (±7 %), ein Fehltritt von CANDY (85 % der Läufe), ein klemmender Knopf (75 %).
- Für das Zurückspulen merkt sich der Baustein alle 0,1 s die Lage der Babys (gehört zum gesicherten Zustand).

## Messwerte

- 260 Läufe: ×2 gewinnt 177, ×3 gewinnt 83. Länge im Median 17,4 s, Abstand im Median 0,5 s, acht Führungswechsel.
- Gewählt: **Seed 93** (17,5 s): elf Führungswechsel, ×3 liegt 61 % der Zeit vorn, ×2 gewinnt mit 0,33 s Vorsprung.
- Danach wurde nur noch das Herausfliegen nach dem Platzen gedämpft; Seed 93 ist nachgemessen und gleich geblieben.

## Geprüft

- Gezielte Tests: ×2 OR ×3 und Sound-Kit grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz. Danach kamen nur noch der Haken `loop` und eine Miene dazu.
- Sprungprobe an fünf Zeitpunkten (auch im Zurückspulen): null Abweichung.
- Probe (ganzer Short, da unter 20 s): 17,5 s, 1080 × 1920, 60 Bilder pro Sekunde, Prüfung OK, −24,5 LUFS, Spitze −10,0 dBFS. Erstes und letztes Bild
  verglichen, die Schleife schließt.

## Grenzen

- Klänge sind berechnet und gemessen, nicht angehört. Das Hörurteil liegt beim Nutzer.
- Nur Hochformat. Der Short ist kürzer als die üblichen 20 bis 25 s, das ist bei diesem Format Absicht.
