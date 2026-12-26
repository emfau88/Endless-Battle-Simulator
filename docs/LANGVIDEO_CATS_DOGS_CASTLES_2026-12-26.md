# CATS VS DOGS: WHOSE CASTLE SURVIVES? (26.12.2026)

Langvideo (R57) als neues Szenario `castles` („in Arbeit“), Querformat, rund 7:25 min. Zwei Burgen aus Steinen beschießen sich
über einen Fluss hinweg mit Katapulten: links die Katzen mit König CHONK (schießt schnell, aber leicht), rechts die Hunde mit
König PIP (schießt langsam, aber schwer). Wessen Fahne zuletzt weht, gewinnt.

## Ablauf

| Teil | Beginn | Inhalt |
|---|---|---|
| Auftakt | 0:00 | drei Blicke auf Riesenkätzchen, Riesenwelpe und Drache, beide Könige, „Cats or dogs?“ mit Countdown |
| Krieg | 0:10 | Riesenziege (0:27), Riesenmaulwurf (0:54), Gewitter (1:23), Geschenk-Falle (1:53), Störche (2:19), Riesenknochen-Falle (2:45), Biber (3:11), Riesenwelpe (3:38), Riesenkätzchen (4:12), Lawine (4:46), Drache (5:18) |
| Belagerung | 5:56 | keine Reparaturen mehr, statt Prozent zählt die Höhe der Fahnen; ab 6:27 geteiltes Bild |
| Sieg | 6:52 | Fahne fällt vors Tor, Feuerwerk und Konfetti ohne Zeitlupe, danach rund 20 s mit Platz für zwei Videokarten |

- **Offene Frage bis zum Schluss:** Bis 5:56 bauen Baumeister jeden Schaden wieder auf, danach fällt nur noch. Störche und Biber
  helfen je einer Seite, die beiden Fallen treffen je eine Seite, Gewitter, Lawine und Drache beide.
- **Vier Jahreszeiten:** Frühling, Sommer, Herbst und Winternacht mit Nordlicht. So sieht jeder Abschnitt anders aus.
- **Zerstörung:** Türme neigen sich und stürzen, jeder herausgeschlagene Stein fällt, prallt ab und bleibt liegen. Die Trümmer sind
  reine Darstellung und ändern die Regeln nicht (durch einen Test abgesichert).
- **GARY:** Eine kleine Maus picknickt auf der Brücke dazwischen und verliert ihr Essen vierzehnmal. Dem Drachen dankt sie für
  gegrillten Käse.
- **Vorwarnung:** Eine kleine Uhr zählt die letzten zehn Sekunden bis zum nächsten Unglück oder zur nächsten Hilfe herunter.
- **Bildregie:** feste Übersicht (161 von 445 s, nie länger als 9 s am Stück), dazu ruhige Nahaufnahmen; über den Regler
  „Nahaufnahmen“ abschaltbar.

## Gewählter Lauf

Gerechnet mit `scripts/castles-casting.mjs`: 260 Kriege, 144 Siege für die Katzen, 116 für die Hunde, kein Regelfehler, in jedem
Krieg alle elf Ereignisse, im Mittel 9,7 Führungswechsel und 44 s Belagerung. Die Katzen liegen damit leicht vorn (55 : 45); bei
dieser Zahl von Läufen kann das noch Zufall sein. Gewählt ist **Seed 202**: neunzehn Führungswechsel, und in den letzten fünf
Sekunden stehen beide Fahnen gleich hoch. Der Lauf ist ausgesucht, nicht gelenkt: Innerhalb des Kriegs greift keine Regie ein.

## Aufbau

`war.js` Regeln (nur Seed-Zufall) · `rubble.js` Trümmer · `cast.js` 24 Baumeister mit je eigenem Fell, Hut oder Zubehör, zwei Könige,
GARY und die großen Besucher · `view.js` Fell, Gras, Schnee, Laub, Wasser und Burgsteine im Bildprogramm · `world.js` Tal, Burgen,
Katapulte, Jahreszeiten · `stage.js` Bühne · `episode.js` Ablauf, Bildregie, Meldungen · `overlay.js` Anzeige im Ritterstil ·
`renderer.js` Zusammensetzung. 3D-Formen und Grundlage des Bildprogramms kommen aus `buildoff`; dort werden die Bildprogramme jetzt
nebeneinander übersetzt (Aufbau 9 statt 16 s), das Bild bleibt gleich.
27 neue Klänge `cd1-*`, nur Synthese; alle älteren Dateien sind bitgleich.

## Abgrenzung

R56 (Langvideo mit Murmeln auf Nagelbrettern, eigener Branch) hat ebenfalls Katzen und Hunde. Hier gibt es deshalb keine Murmeln,
keinen Laserpunkt, keinen Staubsauger, kein Eichhörnchen und andere Namen.

## Geprüft

**Gelaufen:** `castles.test.mjs` (6 grün: Wiederholbarkeit, Trümmer ändern die Regeln nicht, Bildregie in jedem Schritt, jedes
Ereignis hat einen Klang), `castles-browser.test.mjs` (2 grün, mit Sprungprobe), `buildoff.test.mjs` und `buildoff-browser.test.mjs`
(8 grün), `core`, `config`, `marble` und `presets` grün, Referenz-Hashes (36 Fälle, identisch), Klangprüfung (128 Dateien).
Sechs Bilder von BEACH VS DESERT mit altem und neuem Bildprogramm sind bitgleich.
**Probe:** zwei Ausschnitte zu je 10 s (0:00 und 1:57), 1080p60, Prüfung OK; Ton der ganzen Folge −23,6 LUFS, Spitze −6 dBFS.
**Ganzer Export (26.12.2026):** 7:25 min, 1080p60, 26 710 Bilder, 779 MB, 15 Kapitel, Prüfung OK (Codec, Auflösung, Bildrate, Bildzahl,
Dauer, Simulationszustand); Lautheit −23,56 LUFS, Spitze −6 dBFS, Begrenzer höchstens −3,8 dB. Kontrollbogen aus 28 Bildern angesehen.
Vorher wurden die beiden Kartenrahmen im Schlussbild auf 13 bis 85 % der Bildhöhe gerückt, weil YouTube Videokarten nur dort erlaubt.
**Nicht gelaufen:** kompletter `npm test`; Ton nur gemessen, nicht gehört.

**Termin:** vom Nutzer freigegeben, geplant für Sonntag, 24.01.2027, 17:00 Uhr (R56 mit Murmeln läuft gut drei Wochen vorher).
Vorschaubild: Riesenkätzchen mit erhobener Pfote über der Hundeburg, ohne Hinweis auf den Sieger.

**Offen:** Hörurteil des Nutzers, Vergleich nach sieben Tagen (ab 31.01.2027).
