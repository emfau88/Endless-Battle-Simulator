# Bericht: Langvideo THE AVALANCHE im Winter (R50), Pakete A1 bis A5

Stand 19.12.2026. Plan: [LANGVIDEO_AVALANCHE_PLAN_2026-12-15.md](LANGVIDEO_AVALANCHE_PLAN_2026-12-15.md).
Am 19.12. hat der Nutzer den ganzen Film beauftragt („Mach endlich das Video“). Die Probe von 20 Sekunden entfiel
deshalb.

## Was gebaut ist

| Paket | Inhalt | Commit |
|---|---|---|
| A1 | Level `avalanche-winter` (`levels/avalanche-winter.js`): Strecke von `avalanche`, Kader `league24`, Quote 22 bis 1, Welt `snowday`, Sound-Kit `marble-kit-v1`, Fallgruben als Eisspalten (`pitStyle: 'ice'`). Physik unverändert. | `d672c67` |
| A2 | Anzeige im Querformat nur für dieses Level (`hudLand: 'liga'`): Muster und Gesichter in der Röhre OUT, dunkles Feld hinter den Namen, Schrift mit Saum, Karten als schmales Band unten, Start sofort sichtbar mit `24 MARBLES. PICK YOURS.`, zur Hälfte jedes Rennens `YOUR MARBLE IS OUT? PICK A NEW ONE`. | `46dc767` |
| A3 | `knockout-casting.mjs --series --levelId`: Läufe messen, Paarungen zusammenzählen, gewählte Paarung am Stück gegenprüfen. `knockout-seek.mjs --series two --seed2`. | `b50cfa5` |
| A4 | Bilderbogen und zwei Vorschaubild-Entwürfe (nur unter `output/`). | dieser PR |
| A5 | Export-Vorlage `presets/production/knockout-long-avalanche-winter.json`, ganzer Film. | dieser PR |

## Ganzer Export (A5)

Am 19.12. auf Auftrag des Nutzers, nach dem Export der ONE-BY-ONE-Sitzung (nie zwei zugleich).

| | |
|---|---|
| Datei (lokal) | `output/langvideo-avalanche/the-avalanche-winter-1440p60.mp4` |
| Bild | 2560×1440, 60 fps, H.264, CRF 16, 20 624 Bilder |
| Länge | 343,7 s (5:44) |
| Ton | AAC 48 kHz, Sound-Kit mit festem Pegel: −23,8 LUFS, Spitze −6 dBFS |
| Rechenzeit | 26 min |
| Prüfung des Exports | OK (Codec, Auflösung, Bildrate, Bildzahl, Dauer, Simulationszustand); Stand am Ende: MINT gewinnt, MINT 27 P. |
| Kapitel | 22, mit Titeln; Entwurf für Titel und Beschreibung in `output/langvideo-avalanche/titel-beschreibung-entwurf.txt` |

Hinweis: Der Ton ist leiser als die −14 LUFS anderer Exporte, weil das Sound-Kit mit festem Pegel mischt (wie bei den
Jagd-Shorts). YouTube hebt leise Videos nicht an. Ob das so bleiben soll, ist Hörurteil des Nutzers.

**Upload:** am 19.12. auf Wunsch des Nutzers hochgeladen, kurz öffentlich, dann auf privat gestellt, weil eine andere Sitzung
den Film zugleich hochgeladen und für den 21.12. geplant hatte (zwei Tage Abstand zu ONE BY ONE). Diese Fassung: Vorschaubild C, Titel „24 Marbles, 2 Races, Only 1
Champion ❄️ Winter Marble Race“, Kapiteln und Tags.

## Messung (A3)

- 50 einzelne Rennen mit Einstiegsflug wie im Video. 47 ohne Anstoß und Hänger, 9 mit Finale unter 0,3 s.
  Länge je Rennen 153,4 bis 168,8 s.
- 2450 Paarungen, davon 277 mit allen Bedingungen und 149, in denen das Fotofinish den Titel entscheidet.
- Neu gegenüber dem Plan: Punktgleichstand an der Spitze wird abgewertet. Die erste Wahl hatte drei Murmeln mit 25
  Punkten; die Entscheidung über die zweite Wertung sieht man im Bild nicht.

**Gewählt: Rennen 1 Seed 6, Rennen 2 Seed 21, zusammen 343,2 s (5:43).**

| | |
|---|---|
| Rennen 1 | GHOST vor CANDY und COBALT, 161,2 s |
| Rennen 2 | MINT vor OCEAN, **0,097 s**, 161,0 s |
| Titel | MINT 27, GHOST 26, COBALT 23. Hätte OCEAN das Fotofinish gewonnen, wäre GHOST Siegerin. |
| Sauber | keine Anstöße, keine Hänger |
| Gegenprobe am Stück | gleiche Reihenfolge wie in den Einzelläufen |

MINT hat zuletzt keinen Jagd-Short gewonnen. GHOST (Siegerin eines Jagd-Shorts) gewinnt hier nur Rennen 1.

## Geprüft

| Prüfung | Ergebnis |
|---|---|
| `test/knockout-liga.test.mjs` ganz | 35 von 36 grün beim ersten Lauf; der Sound-Kit-Test erwartete eine feste Liste der Kit-Level ohne das neue Level. Liste ergänzt, Test danach grün. |
| `npm run golden` | identisch mit der Referenz (36 Fälle) |
| Seek-Probe (2, 90, 166, 250 s; 166 s ist die Tabelle, 250 s Rennen 2) | Zustand und Bild an allen vier Stellen gleich (größte Abweichung 1 von 255). Rechenzeit rund 45 min, weil die Probe jedes zweite Bild malt |
| Bilderbogen | Start, Etappe 2, 7 und 12, Podium und Tabelle nach Rennen 1, Rennen 2, Podium, Schlusstabelle, Siegerin: Texte englisch, lesbar |

Nicht gelaufen: voller `npm test`, die Probe von 20 Sekunden (ersetzt durch den ganzen Film; Stichbilder daraus bei 3, 120, 315 und 339 s angesehen).

## Grenzen

- Die Murmeln sind im Querformat klein (Strecke 2256 breit); näher heran ginge nur mit Umbau.
- Der Einstiegsflug verändert das Rennen. Deshalb wurde mit Flug gemessen; im Bild zeigt Rennen 1 während des Flugs
  schon die Startansicht (nur Darstellung, Zustand gleich).

## Geschmacksfragen (Startwerte genommen)

1. Eisspalten statt dunkler Gruben: blau mit Eiszapfen. Gut so?
2. Karten als schmales Band **unten** statt oben (oben stehen beim Start die Murmeln).
3. Rennen 1 zeigt sofort die Murmeln statt des Kameraflugs.
4. Dunkles Feld hinter der Röhre OUT.
5. Titel ohne Ergebnis: „24 Marbles, 2 Races, Only 1 Champion“. Der erste Entwurf nannte die 0,097 s und hätte das knappe Finale verraten.
6. Ton bei −23,8 LUFS lassen oder anheben?
7. Vorschaubild: **entschieden am 19.12.: C** „PICK YOUR MARBLE / 2 RACES · 1 CHAMPION“ (alle 24 im Nagelfeld, 7 s), lokal `output/langvideo-avalanche/vorschaubild-final.jpg`. Ein Bild vom Fotofinish ist verworfen, weil es den Ausgang verrät.

## Film in zwei Teilen exportieren?

Geht, wird hier aber nicht gebraucht: Der Film läuft in einem Stück. Falls nötig:
- Schnitt in der Tabelle nach Rennen 1 (etwa bei 163 s), auf ein ganzes Bild genau (bei 60 fps ein Vielfaches von 1/60).
- Beide Teile mit gleicher Vorlage und `--clip-start` / `--clip-duration`. Der Ton wird aus der Mischung der ganzen
  Folge geschnitten, Lautheit und Klänge passen also an der Naht.
- Zusammensetzen mit `ffmpeg -f concat -c copy` ohne Neukodierung: Jeder Teil beginnt mit einem Schlüsselbild.
- Rest-Risiko: Der AAC-Ton hat an jedem Teilanfang eine kleine Vorlaufstelle (etwa 20 ms). In der stillen Tabelle hört
  man das nicht; mitten im Rennen könnte es knacken. Deshalb nur an der Tabelle schneiden.
