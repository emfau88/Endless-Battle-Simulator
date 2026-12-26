# Murmel-Liga · Short HOT POTATO (23.12.2026)

Auftrag des Nutzers vom 23.12.2026: Hot Potato für den 26.12. bauen, zuerst nur als Probe. Stand: Probe mit Ton
gezeigt, am 23.12. freigegeben, ganz exportiert (Seed 168, 24,8 s, 60 fps, Prüfung OK) und für den 26.12. geplant.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Spiel | `levels/potato.js` | Level `hotpotato`: 8 Murmeln in einer Bratpfanne von oben, zwei Spiegeleier als Hindernisse. Die heiße Kartoffel springt bei Berührung weiter. Ist die Zeit um, platzt sie, und die Trägerin wird zu Pommes. Sechs Runden (4,4 / 3,2 / 3,9 mit zwei Kartoffeln / 3,0 / 3,0 / 4,6 s), eine bleibt übrig |
| Zeichnung | `levels/potato-art.js` | Küche als festes Bild, Pfanne, Kartoffel mit Gesicht und Restzeit-Ring, Pommes-Tüten, Sonnenbrille für die Siegerin |
| Haken | `renderer.js`, `liga.js` | Level-Feld `noCrown` (kein Rennen, keine Krone), Stimmung der Murmeln auch aus der Zeichnung eines `xmas`-Bausteins, neuer Grund `fries` |

## Messwerte

- 250 Läufe, alle fertig, keine Anstöße, Median 24,1 s.
- Gewählt: **Seed 168** (24,3 s, 28 Weitergaben). Der erste Knall kommt nach 4,5 s. EMBER wird die letzte Kartoffel
  0,28 s vor dem Knall los und gewinnt.

## Geprüft

- Gezielte Tests: HOT POTATO, Sound-Kit, NAUGHTY, TREE, SNAKE PIT und SANTA grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz.
- Sprungprobe an sechs Zeitpunkten pixelgleich.
- Probe mit Ton: 1080 × 1920, 60 Bilder pro Sekunde, −24,5 LUFS, Prüfung OK. Sie wurde 24,8 s statt der gewollten 20 s
  lang, weil die Vorlage bis zum Ziel läuft und der Ausschnitt nicht gesetzt war.

## Grenzen

- Nur für 9:16 gestaltet.
- Bei etwa 9,6 s verdeckt eine Namenskarte kurz eine neue Kartoffel.
- Der Ton nutzt vorhandene Klänge; das Hörurteil liegt beim Nutzer.
