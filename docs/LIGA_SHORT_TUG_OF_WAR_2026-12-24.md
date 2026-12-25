# Murmel-Liga · Short TUG OF WAR: CATS VS DOGS (24.12.2026)

Auftrag des Nutzers vom 24.12.2026: Tug of War für Montag, den 28.12., bauen, hochwertig in jeder Hinsicht und mit
allem, was ein Short zum Verbreiten braucht. Nach dem Urteil zur ersten Probe überarbeitet (siehe „Zweite Fassung“),
dann ganz exportiert und auf ausdrücklichen Wunsch für den 28.12. geplant.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Spiel | `levels/tugwar.js` | Level `tugwar`: vier Katzen gegen vier Hunde am Seil über einem Schlammgraben. Zustand ist nur der Weg des Seils und sein Tempo; jede Figur zieht im Takt |
| Zeichnung | `levels/tugwar-art.js` | schräg geteilter Platz (warm gegen kühl), Murmeln mit Ohren, Schnauze, Schwanz und Pfoten, Schwein als Schiedsrichter, Fans, Schlamm auf der Linse |
| Klänge | `build-marble-kit-audio.mjs`, `marblekit.js` | sieben neue, nur Synthese: Hau-Ruck, Pfiff, Laser, Schnattern, Bellen, Platsch, Schütteln; die 40 Dateien davor sind bitgleich |
| Haken | `levelsim.js` | `castPick`: bestimmte Murmeln in fester Reihenfolge, zum Beispiel für zwei Teams |
| Haken | `renderer.js` | `ownMarbles`: Das Level zeichnet seine Figuren selbst; `last`: Zeichnung über dem Konfetti |
| Haken | `liga.js` | neuer Grund `mud` |

## Drehbuch

| Zeit (Seed 153) | Was | Wozu |
|---|---|---|
| 0,0 s | Seil gespannt, CATS VS DOGS, PICK YOUR TEAM! | Jeder hat sofort eine Seite |
| 3,2 s | Laserpunkt: Drei Katzen lassen los, die Hunde ziehen das Seil bis 89 % an den Rand | erster Umschwung |
| 7,4 s | Eichhörnchen: Drei Hunde rennen hinterher, jetzt stehen die Katzen bei 89 % | zweiter Umschwung |
| 10,5 s | BIG CHONK fällt vom Himmel und hilft den Katzen, die Hunde hängen bei 97 % | scheinbar entschieden |
| 13,5 s | TINY PIP kommt dazu. Er sitzt schon im ersten Bild am Rand und hüpft | lacht man drüber |
| 15,1 s | Der Winzling zieht alle um | Überraschung |
| 16,8 s | Alle Katzen platschen in den Schlamm, CHONK zuletzt | Belohnung |
| 19,1 s | CHONK schüttelt sich, die Linse ist voll Schlamm, REMATCH? | führt zurück ins erste Bild |

Vor der Entscheidung scheidet niemand aus.

## Zweite Fassung (nach dem Urteil des Nutzers)

- **Aufbau über der Shorts-Leiste:** In der mobilen Ansicht nachgemessen, liegen Kanalname, Knopf und Titel bei y 1472 bis
  1714 (von 1920), die Knöpfe rechts bei x 930 bis 1046 ab y 1011. In der ersten Fassung stand dort der Winzling, als er
  alle umzieht. Jetzt ist die Seilmitte 133 Pixel höher, das Seil steiler (30° statt 22°), die Plätze sind enger.
- **Zwölf eigene Figuren** (`BREED` in `tugwar-art.js`): Straßenkater, Tigerkatze, Leopard, Perser, Husky, Pudel, Mops,
  Jagdhund, dreifarbiger Riesenkater, Bulldogge, Kätzchen, Chihuahua. Ohren, Fell, Augen, Schwanz und Zubehör sind je
  Rasse eigen; die Fans benutzen dieselben Rassen in ihren Farben.
- **Graben:** feuchter Saum, Erdkante mit Licht, Tropfnasen, Wülste und Schlieren, Grasbüschel, Fischgräte. Platscher sind
  ein zusammenhängender Kranz aus zwei Lagen, Klumpen strecken sich in Flugrichtung.
- **Heranfahrt** auf den Winzling nur noch 1,08-fach mit ihm als Drehpunkt, damit der Riese oben im Bild bleibt.
- Der Ablauf von Seed 153 ist auf die Hundertstelsekunde gleich geblieben, deshalb keine neue Seed-Suche. Die Verteilung
  über viele Läufe wurde mit den neuen Plätzen nicht noch einmal gemessen.

## Regeln, die man nicht sieht

- E1 trifft immer das führende Team, E2 das andere, der Riese hilft den Führenden, der Winzling den anderen.
- Stärke je Zug, Zahl der Abgelenkten und Kraft des Winzlings kommen aus dem Seed. Wer gewinnt, entscheidet das Seil.
- Wer am Rand hängt, krallt sich fest, bis die Kraft nachlässt. Gegen den Winzling hilft das nicht.

## Messwerte

- 280 Läufe (erste Fassung): Median 19,5 s, zwei Führungswechsel, 56 % gewinnen die Hunde. In 61 % kommt es bis zum Winzling, er
  gewinnt fast immer (60 %). Die übrigen Läufe enden früher.
- Gewählt: **Seed 153** (20,7 s), drei Führungswechsel.
- Der Riese kam zuerst nach 11,7 s. Davor lagen gut zwei Sekunden ohne Neues, deshalb kommt er jetzt eine Sekunde früher.

## Geprüft

- Gezielte Tests: TUG OF WAR, RED LIGHT, HOT POTATO und Sound-Kit grün. Die ganze Liga-Testdatei lief nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz. Beides lief mit der zweiten Fassung; danach änderten sich nur noch
  Heranfahrt und die Lage von drei Schriften.
- Sprungprobe an zwölf Zeitpunkten: höchstens 1822 von 1,3 Mio. Farbwerten weichen ab (meist unter 200). Gegenprobe auf
  einer frischen Zeichenfläche an fünf dieser Stellen: null Abweichung. Der Unterschied ist Malrauschen des Browsers auf
  einer oft benutzten Fläche.
- Ganzer Export: 21,1 s, 1080 × 1920, 60 Bilder pro Sekunde, Prüfung OK, −25,4 LUFS, Spitze −6,5 dBFS. Der Ton ist
  derselbe wie in der ersten Probe.

## Grenzen

- Nur für 9:16 gestaltet.
- Alle Tierstimmen sind künstlich erzeugt; das Hörurteil liegt beim Nutzer.
- Steht der Riese bei den Hunden, liegt er unten nahe an der Leiste der Shorts-Ansicht. Im gewählten Lauf steht er oben.
- Die Leiste ist in der mobilen Webansicht gemessen; in der App kann sie je nach Gerät etwas anders liegen.
