# 4 KINGDOMS, 3 WARS, 1 EMPEROR (25.12.2026)

Langvideo ohne Murmeln (R54), Fortsetzung der [Territory-Großkarte](TERRITORY_GROSSKARTE_2026-11-24.md) als neues Szenario
`empire` („in Arbeit“). Querformat, 13:10 min. Vier Herrscher führen drei Kriege; wer am Ende die meisten Kronen hat, wird
gekrönt. Die vorhandenen Territory-Dateien sind unverändert, der Kampf selbst wird nur wiederverwendet.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf den ersten Schlag der drei Ungeheuer, dann „Pick your ruler!“ |
| Krieg 1, THE RIVER VALLEY | 0:13 | Fluss mit zwei Brücken; eine Mammutherde trampelt durch die Reihen |
| Krieg 2, THE FROZEN SEA | 4:22 | Eisfläche; eine Krake bricht Felder auf |
| Krieg 3, THE BURNING CROWN | 7:49 | Lavakreuz mit Vulkan; ein Drache verbrennt immer das größte Reich |
| Krönung | 12:37 | Thronsaal, danach 20 s Platz für zwei Videokarten |

- **Kronen:** 3, 2, 1 und 0 je Krieg, nach Überlebensdauer. Bei Gleichstand entscheidet der letzte Krieg.
- **Kein Stillstand:** Nach 100 s Krieg bröckeln die Mauern aller Burgen. Wer eine Burg nimmt, bekommt das ganze Reich.
- **Mammuts statt Steinriese:** Der Riese war schon die Hauptfigur von Teil 1.

## Gewählter Lauf

280 Kriege je Karte gerechnet (`scripts/empire-casting.mjs`), 193, 259 und 215 davon endeten in 7 Minuten. Gesucht war ein
zweiter Krieg mit genau umgekehrter Reihenfolge: Dann steht es 3 : 3 : 3 : 3, und der letzte Krieg entscheidet alles.

| Krieg | Seed | Länge | Burgen fallen nach | Reihenfolge |
|---|---|---|---|---|
| 1 | 99 | 229 s | 81 / 170 / 229 s | SOLAR, JADE, EMBER, AZUR |
| 2 | 261 | 187 s | 67 / 82 / 187 s | AZUR, EMBER, JADE, SOLAR; im Duell wechselt die Führung 18-mal |
| 3 | 160 | 277 s | 99 / 232 / 277 s | EMBER, SOLAR, JADE, AZUR |

Die Kriege sind ausgesucht, nicht gelenkt: Innerhalb eines Krieges greift keine Regie ein.

## Aufbau

`war.js` Karten, Ungeheuer, Regeln · `episode.js` Ablauf, Kronen, Meldungen · `models.js` 3D-Formen · `view.js` 3D-Bild
(WebGL2 mit Schatten, feste Kamera) · `overlay.js` Herrscher mit fünf Stimmungen, Anzeige, Tafeln, Krönung · `renderer.js`
Zusammensetzung. Elf neue Klänge `em1-*`, nur Synthese; die 65 älteren Dateien sind bitgleich.

## Geprüft

**Gelaufen:** `empire.test.mjs` (5 grün), `empire-browser.test.mjs` (2 grün, mit Sprungprobe), Referenz-Hashes (36 Fälle,
identisch), `core`, `config`, `presets` und `marble` (34 grün), Territory-Großkarte und Territory-Short (12 grün).
**Probe:** zwei Ausschnitte zu je 10 s (0:00 und 5:47), 60 fps, Prüfung OK; Ton der ganzen Folge −24,2 LUFS, Spitze −6 dBFS.
**Ganzer Export:** 790,4 s, 60 fps, 926 MB, −24,2 LUFS, Spitze −6 dBFS, Prüfung OK; 34 Zeitpunkte im Bild durchgesehen.
**Nicht gelaufen:** kompletter `npm test`.

**Stand:** Bilder und Probe am 25.12. für gut befunden, ganz exportiert und für den 17.01.2027 geplant.
**Offen:** Hörurteil zum Ton (bis zum Termin austauschbar), Vergleich sieben Tage nach dem Termin.
