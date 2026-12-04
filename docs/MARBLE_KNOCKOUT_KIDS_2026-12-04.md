# Marble Knockout Kids · Bericht (R45)

Wunsch des Nutzers (04.12.2026): ein neues Unter-Szenario für die Murmeln, das in Farben „kids-mäßiger“ aussieht, dazu
lustige Elemente wie Sprünge. Dieser Bericht wird mit jedem Paket fortgeschrieben.

| Paket | Stand | Branch |
|---|---|---|
| K1 · Optik, Trampolin, Sprungschanze, Short TOY TOWER, Casting, Vorlage | erledigt | `murmelrennen/kids` |
| K2 · Querformat TOY AVALANCHE: ein Rennen (rund 2½ min) mit Trampolinen und Schanze, Drehbuch, Vorlage | erledigt | `murmelrennen/kids-quer` |

---

## K1 · Kinder-Level und Short „TOY TOWER“ (04.12.2026)

### Kurzfassung

- Neue Wahl **„Kids“** in der Einstellung „Level (Gesamtlevel)“ (`params.level = 'kids'`). Alle anderen Level und
  Vorlagen bleiben unverändert; die Referenz-Hashes sind identisch.
- **Optik „Spielzeugzimmer“:** bunte Plastikbahnen mit dunklem Rand und Glanzkante, ein Himmel von Hellblau bis Rosa
  mit Wolken und Glitzern, Murmeln mit Augen, die in Laufrichtung schauen und ab und zu blinzeln. Alle Schriften
  bekommen einen dunklen Rand, damit sie auf dem hellen Himmel lesbar bleiben.
- **Zwei neue Elemente:**
  - **Trampolin** (`trampoline`): eine federnde Matte, die jede Murmel mit festem Mindesttempo nach oben wirft.
    Die Matte gibt beim Aufprall sichtbar nach, ab und zu springt ein „BOING!“ auf, dazu ein weicher Federklang.
  - **Sprungschanze über ein Bällebad:** steiler Anlauf, runder Absprung wie bei einer Skischanze, eine Lücke und eine
    steile Landebahn. Wer zu wenig Schwung hat, fällt ins Bällebad und ist raus (bleibt sichtbar liegen).
- **Short „TOY TOWER“** (hochkant, 24 Murmeln, vier Abschnitte): TRAMPOLINES (24 → 14), BIG JUMP (→ 10), FLIPPERS
  (→ 7), FINAL mit Drehbühne (→ 1). Rund 35 s, keine Zeitlupe, Schein an der Führenden, Konfetti beim Sieg.
- **Vorlage „Short · Toy Tower“** auf Seed 16: ORANGE geht als Sechste von sieben ins Finale und gewinnt mit 0,16 s.
- **Quer** zeigt „Kids“ vorerst THE AVALANCHE in der Spielzeug-Optik („TOY AVALANCHE“, in der Oberfläche als
  „quer in Arbeit“ markiert). Eine eigene Strecke mit Trampolinen und Schanze folgt auf Wunsch (K2).

### Optik: zwei Vorschläge als Vorschaubilder

Vor dem Umbau gab es zwei Vorschläge als gerenderte Bilder aus einer Kopie (je Short und Langvideo):

- **A „Spielzeugzimmer“** (`LOOKS.toy`): Plastikfarben Rot, Orange, Blau, Grün, Lila, Pink; Himmel mit Wolken.
- **B „Süßigkeiten“** (`LOOKS.candy`): Rosa und Mint, gestreifte Bahnen, Streusel.

Gebaut ist nach Empfehlung A, weil die Bahnen darin klar vom Himmel getrennt sind und die Murmelfarben nicht im
Hintergrund verschwinden. B liegt als Stil bereit, ist aber keinem Level zugeordnet (Geschmacksfrage, siehe Offen).

### Was gebaut ist

- `art.js`:
  - Stile `toy` und `candy` (je mit Hochformat-Namen) mit eigenem Himmel, Wolken, Glitzern und Blasen
  - Plastikbahnen (`plasticTrack`): Farbe je Bahn aus der Palette, fest über die Endpunkte gewählt
  - bunte Stifte und Bumper (`toyPeg`), Augen an den Murmeln (`eyes`), Schriften mit Rand
  - Bällebad statt Gefängnis (`ballPitBack`, `ballPitFront`): bunte Bälle, gepolsterter Rand, Schild „BALL PIT“
  - Trampolin (`tramp`) mit Beinen, Rahmen und Matte; die Matte gibt nach Trampolin-Ereignissen der letzten 0,3 s nach
    (`trampSquash`), das „BOING!“ hängt am Ereignis (Seek-Regel: nur Zeit und Ereignisse, kein Zähler im Renderer)
- `elements.js`: Baustein `trampoline({ x, y, w, ang, kick, rest })`, eine feste Fläche mit Mindest-Abstoß (`kick`).
- `simulation.js`, `knockout.js`: Ereignis `tramp` mit eigenem Klang (`synth:boing`, leise gemischt).
- `levels-kids.js` (neu): TOY TOWER mit den Abschnitten TRAMPOLINES und BIG JUMP; FLIPPERS und FINAL kommen
  unverändert aus TRAP TOWER neu. Dazu TOY AVALANCHE (THE AVALANCHE in der Spielzeug-Optik).
- `levelsim.js`: Wahl `kids` → hochkant TOY TOWER, quer TOY AVALANCHE.
- Vorlage `presets/production/knockout-short-kids.json`, Knopf „Short · Toy Tower“ in der Oberfläche.
- `scripts/knockout-action.mjs` und `scripts/knockout-casting.mjs`: Level `toytower` und `toyavalanche`.

### Abweichungen vom ersten Entwurf (nach Messung)

| Erster Stand | Jetzt | Grund |
|---|---|---|
| Drei Reihen Trampoline | zwei Reihen (vier und drei), Abstoß 820 statt 760 E/s | Mit drei Reihen dauerte der Abschnitt 10,7 s (längster 13,3 s), mit zwei 7,1 s (längster 8,3 s). |
| Flache Schanze (24°) | steiler Anlauf (36°), runder Absprung (Radius 220, 14° aufwärts), Lücke 290 | Mit rund 500 E/s rollten die Murmeln nur über die Kante ins Bällebad. Jetzt rund 700 E/s im Median, im Schnitt etwa ein bis zwei Stürze je Lauf. |
| Fangbahn 140 unter der ersten Schleuse | 240 | Die offenen Klappen hängen gut 110 herunter und sperrten die Murmeln auf der Fangbahn ein. |
| THE WAVE als dritter Abschnitt | FLIPPERS | Nach der Welle kamen alle Murmeln rechts an und stauten sich vor dem Finale (Anstöße). Mit FLIPPERS (Schleuse mittig) kein Anstoß. |
| „BOING!“ bei jedem kräftigen Sprung | nur bei rund 12 % der kräftigen Sprünge | Sonst stand das Bild voller Schrift. |
| Schild „BALL PIT“ über der Grube | unter der Grube | Das Schild verdeckte die Flugbahn. |

### Messwerte (je 100 Läufe, nur Simulation, `scripts/knockout-action.mjs --level toytower`)

Zum Vergleich TRAP TOWER neu nach R6 (gleiche Messung, aus dem [Rush-Bericht](MARBLE_KNOCKOUT_RUSH_2026-11-27.md)).

| Wert (Median) | TRAP TOWER neu (R6) | TOY TOWER | Ziel |
|---|---|---|---|
| Video | 34,6 s | 36,1 s | bis 40 s |
| Im Spiel | 13,1 | 12,8 | – |
| In Bewegung im Bild | 8,7 | 9,3 | mindestens 8,5 |
| Ruhige Zeit | 1,5 s | 1,8 s | höchstens 2,5 s |
| Längster Abschnitt je Lauf | 10,1 s | 10,0 s | – |
| Läufe mit Anstoß | 0 / 100 | 0 / 100 | – |

| Abschnitt | Dauer (Median) | längster Lauf | in Bewegung im Bild | Stürze (Median) |
|---|---|---|---|---|
| 1 TRAMPOLINES | 7,8 s | 11,9 s | 16,7 | 0 |
| 2 BIG JUMP | 9,6 s | 11,2 s | 9,4 | 2 |
| 3 FLIPPERS | 6,3 s | 8,1 s | 6,8 | 0 |
| 4 FINAL | 9,6 s | 12,8 s | 5,4 | 0 |

Auf den Trampolinen sind im Median 16,7 Murmeln gleichzeitig in Bewegung im Bild. An der Schanze fallen im Median zwei Murmeln ins Bällebad (danach schließt das Brett die
Lücke). In 88 Läufen sind es genau zwei, in 12 Läufen drei bis fünf, weil mehrere Murmeln gleichzeitig in der Luft
sind, wenn das zweite Bällebad-Opfer fällt.

### Casting (`scripts/knockout-casting.mjs --level toytower`, Seeds 1 bis 200)

Dieselben Prüfungen wie TRAP TOWER neu (Länge bis 40 s, Fotofinish unter 0,3 s, knapper Schnitt oder Sturz, kein
Anstoß, keine Ausgeschiedene im Ziel vor dem Sieg, Aktionswerte mit 8,5 Murmeln in Bewegung und höchstens 2,5 s
ruhig). Vollständig sind 9 von 200 Seeds; alle 200 laufen ohne Anstoß und ohne verletzte Invarianten.

| Seed | Länge | Abstand 1–2 | Führungswechsel | Siegerin | Platz am Finale | schlechtester Platz |
|---|---|---|---|---|---|---|
| **16 (Vorlage)** | 34,8 s | 0,16 s | 1 | ORANGE | 6 von 7 | 14 |
| 122 | 35,2 s | 0,21 s | 1 | CYAN | 3 von 7 | **23** |
| 180 | 34,4 s | 0,19 s | 2 | ORANGE | 5 von 7 | 12 |
| 188 | 36,5 s | 0,17 s | 1 | TEAL | 3 von 7 | 23 |
| 139 | 36,4 s | 0,23 s | 1 | WHITE | 5 von 7 | 15 |
| 150 | 36,7 s | 0,18 s | 1 | RED | 4 von 7 | 12 |
| 20 | 36,3 s | 0,18 s | 1 | SILVER | 1 von 7 | 7 |
| 103 | 37,7 s | 0,17 s | 1 | RUST | 1 von 7 | 20 |
| 29 | 38,7 s | 0,24 s | 1 | SKY | 2 von 7 | 22 |

„Schlechtester Platz“ ist hier grob nach der Höhe im Turm gezählt (Messung alle 0,5 s). Die Vorlage nimmt Seed 16:
ORANGE geht als Sechste von sieben ins Finale und gewinnt mit 0,16 s Vorsprung. In Seed 16 fallen BROWN und PINK an
der Schanze ins Bällebad, danach schließt das Brett die Lücke.

### Nachweise (lokal in `output/knockout-lab/r7/`, nicht im Repository)

- `probe-kids-16.mp4`: Vorlage „Short · Toy Tower“, Seed 16, 1080 × 1920, 35,3 s, Ton −22 LUFS, Exportprüfung OK.
  Gedacht war eine 20-s-Probe; die Vorlage endet aber mit dem Rennende (`videoEnd: 'finish'`) und hat die
  20-s-Grenze überstimmt. Für echte 20-s-Proben `--param videoEnd=free` dazugeben.
- `toytower-16-bilder.jpg`: sechs Standbilder daraus (Trampoline, Schanze, Bällebad, Klappweichen, Finale, Sieg).
- `cast-1.txt`, `cast-51.txt`, `cast-101.txt`, `cast-151.txt` (Casting), `action-100.txt` (Messung).
- Vorschaubilder der beiden Optik-Vorschläge (im Arbeitsordner der Sitzung, an den Nutzer geschickt).

### Gelaufen

- `node --test test/knockout-kids.test.mjs` (neu): 4 Tests, alle grün. Im ersten Lauf war einer rot, weil zwei
  Listen aus der VM nicht als gleich galten (anderes Array-Objekt); der Test vergleicht jetzt die Werte.
- `node --test test/knockout-level.test.mjs test/presets-export-knockout.test.mjs`: 32 Tests, alle grün.
- `node --test test/knockout-level-browser.test.mjs`: grün, jetzt mit TOY TOWER (Seed 16) an sechs Zeitpunkten:
  Chromium rechnet wie Node, Seek-Regel mit Trampolinen, „BOING!“, Bällebad und Konfetti.
- `npm run golden`: identisch mit der Referenz (36 Fälle).
- Simulation: Casting über 200 Seeds, Messung über 100 Läufe.
- Export: ein Export der Vorlage (35,3 s statt der geplanten 20 s, siehe Nachweise), Exportprüfung OK.
- Nicht gelaufen:
  - voller `npm test`
  - kein Export und keine eigene Messung des Querformats TOY AVALANCHE (nur THE AVALANCHE in neuer Optik)

### Offen

- **Dein Urteil zum Short:** Optik A, Augen an den Murmeln, Häufigkeit von „BOING!“, Federklang, Seed 16.
- **Optik B „Süßigkeiten“** liegt als Stil bereit; auf Wunsch als zweite Kinder-Fassung.
- **Querformat:** erledigt in K2 (Trampoline und Schanze auch quer, ein Rennen von rund 2½ Minuten).
- Das ganze Short ist exportiert (siehe Nachweise); ein weiterer Export nur auf Auftrag.

---

## K2 · Querformat „TOY AVALANCHE“ als ein Rennen von rund 2½ Minuten (04.12.2026)

### Kurzfassung

Auf die Frage des Nutzers nach einem Langvideo oder einem Video von rund 3 Minuten: **ein Rennen** durch TOY AVALANCHE
mit Einstiegsflug, zwölf Abschnitten, Fotofinish und Podest (die Vorlage „Langvideo · The Avalanche“ zeigt dagegen
zwei Rennen mit Gesamtwertung, rund 5½ Minuten).

- TOY AVALANCHE ist THE AVALANCHE in der Spielzeug-Optik mit zwei neuen Abschnitten:
  - **TRAMPOLINES** statt THE STAIRS (Abschnitt 4, 20 → TOP 18): Fangbahn auf ein Dach, das den Strom teilt, darunter
    elf Trampoline in zwei Reihen über die ganze Breite, dann ein Trichter in die Schleuse.
  - **BIG JUMP** statt SWEEPERS (Abschnitt 6, 16 → TOP 14, Sturz zählt): die Schanze aus dem Short über ein Bällebad.
- Beide enden in der Schleuse an derselben Stelle wie die ersetzten Abschnitte; alle anderen Abschnitte sind
  unverändert. THE AVALANCHE selbst bleibt, wie es ist.
- Neue Vorlage **„Langvideo · Toy Avalanche“** (`long-kids`): ein Rennen nach gecastetem Drehbuch, 1440p mit 60 fps.
- Die Wahl „Kids“ trägt nicht mehr den Zusatz „quer in Arbeit“.

### Abweichungen (nach Messung)

| Erster Stand | Jetzt | Grund |
|---|---|---|
| Trampoline 130 breit, Abstoß 780, untere Reihe abwechselnd geneigt | Abstoß 700, untere Reihe wirft zum Hals | Alle Fassungen brauchten 13 bis 15 s (THE STAIRS 12,9 s). Breitere Trampoline mit mehr Abstoß (170, 860) brauchten 20,8 s, weil die Murmeln immer weiter hüpften; ein steilerer Trichter (16°) änderte nichts. Gewählt ist die ruhigste Fassung (je 6 Läufe: Median 13,5 s, längstens 14,6 s). |

### Messwerte

Je 24 Läufe, nur Simulation (`scripts/knockout-action.mjs --level toyavalanche`, mit Einstiegsflug und Podest).
Zum Vergleich THE AVALANCHE nach R6 (100 Läufe, aus dem [Rush-Bericht](MARBLE_KNOCKOUT_RUSH_2026-11-27.md)).

| Wert (Median) | THE AVALANCHE (R6) | TOY AVALANCHE |
|---|---|---|
| Video (ein Rennen) | 161,6 s | 156,4 s (149,7 bis 163,9 s) |
| Im Spiel | 15,2 | 15,3 |
| In Bewegung im Bild | 9,1 | 9,6 |
| Ruhige Zeit | 13,0 s | 12,0 s |
| Längster Abschnitt je Lauf | 15,9 s (SWEEPERS) | 14,8 s |
| Läufe mit Anstoß | 7 / 100 | 1 / 24 |

| Abschnitt | Dauer (Median) | längster Lauf | in Bewegung im Bild | Stürze (Median) |
|---|---|---|---|---|
| 4 TRAMPOLINES (statt THE STAIRS, 12,9 s) | 13,1 s | 15,9 s | 12,2 | 0 |
| 6 BIG JUMP (statt SWEEPERS, 17,8 s) | 9,5 s | 9,9 s | 10,7 | 2 |

Der eine Anstoß (Seed 5) liegt in ROTATING MAZE, einem unveränderten Abschnitt aus THE AVALANCHE, wo er auch vorher
vorkam. Das Rennen ist rund 5 s kürzer als THE AVALANCHE, weil BIG JUMP gut 8 s schneller ist als SWEEPERS. Das
Video dauert damit rund 2½ Minuten, mit Einstiegsflug und Podest; gewünscht waren „vielleicht 3 Minuten“ (siehe Offen).

### Drehbuch-Casting

`scripts/knockout-casting.mjs --story --level toyavalanche --escapes 2` (neu: `--level toyavalanche`), Geschichte wie bei
THE AVALANCHE: Eine Außenseiterin entkommt zweimal knapp an einer Schleuse (unter 2,5 Murmelbreiten) und kämpft im
Fotofinish (unter 0,15 s) um den Sieg; eine frühe Favoritin stürzt, jetzt ins Bällebad an der Schanze oder in
SHIFTING FLOORS (`story.fall`). Grund-Seeds 1 bis 10 in vier parallelen Läufen:

- **Seed 1 vollständig** (485 Probeläufe), Gegenprobe am Stück hält.
- Seed 2, 4 und 5 scheitern in Abschnitt 3 (keine knappe Rettung in den ersten drei Abschnitten; die sind dieselben
  wie in THE AVALANCHE, wo Seed 1 und 4 genauso scheiterten).
- Seed 3 und 6 bis 10 rechneten bei Abgabe noch (Budget 900 Probeläufe je Seed) und sind nicht aufgenommen.

| Seed | Außenseiterin | knapp entkommen in | Ergebnis | Favoritin stürzt in | Länge |
|---|---|---|---|---|---|
| **1 (Vorlage)** | ORANGE | 1 (2,1 Breiten) und 11 (1,5 Breiten) | Sieg, 0,110 s | BIG JUMP (SILVER, ins Bällebad) | 2:34 min |

Podest ORANGE, BROWN, MINT. Neben SILVER fällt RUST ins Bällebad; danach schließt das Brett die Lücke.

### Nachweise (lokal in `output/knockout-lab/r7/`, nicht im Repository)

- `toyav-tramps-20s.mp4`: Vorlage „Langvideo · Toy Avalanche“ ab 41 s (TRAMPOLINES), 1920 × 1080, 20 s, Exportprüfung
  OK (Probe in 1080p statt der 1440p der Vorlage, damit sie schneller fertig ist).
- `toyav-jump-20s.mp4`: dieselbe Vorlage ab 60 s (BIG JUMP, SILVER und RUST fallen ins Bällebad), Exportprüfung OK.
- `toyavalanche-bilder.jpg`: sechs Standbilder aus beiden Proben.
- `q-prev-1.jpg` bis `q-prev-3.jpg`: Vorschaubilder (Trampoline, Schanze, Finale und Podest).
- `q-act-a.txt`, `q-act-24.txt` (Messung), `q-sec-*.txt` (Fassungen der Trampoline), `story-*.txt` (Casting).

### Gelaufen

- `node --test test/knockout-kids.test.mjs`: 6 Tests grün, davon 2 neu: Aufbau von TOY AVALANCHE (zwölf Abschnitte,
  Ausgänge wie bei THE AVALANCHE, elf Trampoline, drei Gruben) und die Vorlage mit dem ganzen Rennen nach Drehbuch
  (kein Anstoß, Außenseiterin im Fotofinish, Favoritin stürzt ins Bällebad oder in SHIFTING FLOORS).
- `npm run golden`: identisch mit der Referenz (36 Fälle).
- Simulation: 24 ganze Läufe, Casting wie oben.
- Export: zwei 20-s-Proben mit `--clip-start`, Exportprüfung OK (Codec, Auflösung, Bildrate, Frameanzahl, Dauer,
  Simulationszustand).
- Nicht gelaufen:
  - voller `npm test`, `knockout-level.test.mjs` (keine Änderung an bestehenden Leveln oder an der Simulation)
  - Browser-Prüfung der Seek-Regel für TOY AVALANCHE (dieselben Bausteine und dieselbe Darstellung wie im geprüften
    TOY TOWER)
  - das ganze Langvideo (über 20 s nur auf Auftrag)

### Offen

- Dein Urteil zum Langvideo (Länge, Trampoline, Schanze, Geschichte).
- **Länge:** rund 2½ statt 3 Minuten. Für 3 Minuten bräuchte es zwei bis drei weitere Abschnitte (je rund 12 s),
  zum Beispiel eine zweite Trampolin- oder Sprungstelle; danach müsste das Drehbuch neu gecastet werden.
- Zwei Rennen mit Gesamtwertung durch TOY AVALANCHE (wie „Langvideo · The Avalanche“) gehen technisch, sind aber
  nicht gecastet.
