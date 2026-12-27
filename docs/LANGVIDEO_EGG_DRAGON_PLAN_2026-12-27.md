# Langvideo 15,000 MARBLES TURN AN EGG INTO A DRAGON · Plan und Bericht (27.12.2026)

**Status:** als Szenario `eggdragon` gebaut (in Arbeit), ganz exportiert und für den 01.01.2027 geplant. **Offen: Hörurteil des
Nutzers zum ganzen Video.** Aufgabe in der [ROADMAP](ROADMAP.md): R59. Kanalzahlen stehen hier bewusst nicht, das
Repository ist öffentlich.

![Acht Bilder aus dem gerechneten Lauf](reference/egg-dragon-lauf.jpg)

## 0 · Stand

| Paket | Inhalt | Stand |
|---|---|---|
| E0 | Vorschaubilder aus einem echten Murmellauf und dieser Plan | **Erledigt** (27.12.2026) |
| E1 | Baukasten „Murmel-Maschine“ als eigenes Szenario: Rohre, Gefäße, Rührwerk, schneller Löser, Messung | **Erledigt** (27.12.2026) |
| E2 | Ei, Drache, Maschine und Hintergrund in Videoqualität, Zeichenzeit | **Erledigt** (27.12.2026) |
| E3 | Ablauf: Einstieg, Kamera, Pannen, letzte Murmel, Aufwachen | **Erledigt** (27.12.2026) |
| E4 | Ton: weiches Rieseln, Glas, Drache; leise Musik, abschaltbar | **Erledigt** (27.12.2026), Hörurteil offen |
| E5 | Drei Proben unter 20 s, **Stopp für die Freigabe** | **Erledigt** (27.12.2026), freigegeben mit näherer Kamera bei der Verstopfung |
| E6 | Ganzer Export und zwei YouTube-Vorschaubilder | **Erledigt** (27.12.2026), geplant für den 01.01.2027 |

## 1 · Idee in drei Sätzen

Ein gläsernes Ei voller bunter Murmeln läuft leer. Die Murmeln rieseln durch eine Maschine aus Rohren, Spirale und Rührwerk
und füllen die Glasfigur eines schlafenden Drachen. Wenn die letzte Murmel angekommen ist, wacht er auf.

## 2 · Der Kniff

**Das Bild entsteht von selbst.** Der Lauf wird einmal vorab gerechnet. Danach steht für jede Murmel fest, wo sie am Ende
liegt, und sie bekommt von Anfang an die Farbe dieses Platzes. Im Ei sieht das aus wie zufällige Sprenkel, im Rührwerk wie
Konfetti, und im Drachen ergibt es Bauch, Flügel und Hörner. Niemand färbt im Video etwas um, und die Murmeln laufen frei nach
der Physik.

## 3 · Ablauf, wie er gebaut ist (8:31 Minuten)

| Zeit | Was passiert | Wozu |
|---|---|---|
| 0:00 | Vorgriff: Der fertige Drache schlägt die Augen auf, sprengt sein Glas, spuckt Feuer; „MADE OF 15,000 MARBLES“ | Versprechen in den ersten Sekunden |
| 0:07 | Zurück zum vollen Ei: „IT ALL STARTS IN THIS EGG“. CHONK legt den Hebel um und setzt sich auf die goldene Murmel | Startsignal, versteckter Hinweis auf das Ende |
| 0:15 | Nagelkasten, Spirale und Rührwerk, je eine langsame Fahrt | zeigt die Maschine |
| 1:27 | Die ersten Murmeln landen im Drachen | erstes Ziel |
| 3:23 | CHONK tritt im Schlaf das Wollknäuel in die Maschine, das Steigrohr ist verstopft; PIP klettert auf die Leiter und klopft es frei | Spannung in der Mitte |
| 6:00 | Das Ei ist leer, es wird Morgen, die Kamera rückt zum Drachen | Wendepunkt |
| 7:00 | Flügel, Hörner und Schwanzspitze werden von links nach rechts voll | Vorfreude |
| 7:38 | „1 MARBLE IS MISSING!“ Die Fassung in der Brust ist leer. PIP bellt CHONK wach, darunter liegt das goldene Herz | Höhepunkt |
| 7:55 | Herzschlag, Augen, das Glas springt weg, Feuer, Konfetti: „15,000 MARBLES / 1 DRAGON“ | Auflösung |
| 8:11 | „WHAT HATCHES NEXT?“ Ein neues Ei rollt ins Bild | Ausblick, Platz für zwei Videokarten |

**Gegenüber dem ersten Plan geändert:** Die letzte Murmel ist jetzt ein eigenes Stück, das goldene Herz. 14.999 Murmeln laufen durch die
Maschine, die Fassung in der Brust bleibt die ganze Zeit sichtbar leer. So stimmt der Zähler genau, und das Ende hat einen Grund.

## 4 · Gestaltung

- **Ruhig und lesbar:** ein Ablauf von links nach rechts, kein Durcheinander. Nur ein Zähler mit Balken oben in der Mitte.
- **Wenige langsame Fahrten**, dazwischen immer wieder die ganze Maschine; mit dem Regler Kamera abschaltbar. Die Anzeige bleibt fest.
- **Murmeln** mit 2,1 Bildpunkten Radius. Damit sie scharf bleiben, wird das Video in 1440p exportiert.
- **Tageslauf:** Abend, Nacht mit Mond, Morgen. Er läuft mit dem Füllstand, nicht mit der Uhr.
- **PIP und CHONK** stehen klein am Boden, tragen aber die kleine Geschichte.
- **Ton:** 18 neue weiche Klänge. Höchstens drei in 0,4 Sekunden, kein Klang wiederholt sich dicht; das Rieseln ist ein leises Band statt
  eines Klangs je Murmel. Die Musik läuft leise mit und verstummt, wenn das Herz einrastet.

## 5 · Technik und Messwerte

- **Baukasten** in `src/scenarios/eggdragon/`: Bauplan (`plan.js`), Physik (`solver.js`), Ablauf (`episode.js`), Zeichnung (`art.js`,
  `renderer.js`), schneller Murmelzeichner (`blit.js`) und die Endlage aller Murmeln (`home.js`).
- **`home.js` gehört zu genau einem Aufbau** (Seed 1, dieser Bauplan, diese Physik). Nach jeder Änderung an `plan.js`, `solver.js` oder den
  Zeiten in `episode.js` neu schreiben, sonst passen die Farben nicht; ein Test meldet das.
- **Klappen:** Sechs Einfüllstellen werden nacheinander bedient. Eine Klappe schließt, bevor es darunter voll ist. Zum Schluss geht es von
  links nach rechts, damit nichts im Rohr stehen bleibt. Ohne Klappen blieben 100 bis 300 Murmeln hängen, Schwanzspitze und ein Flügel leer.
- **Gerechnet:** Ein ganzer Lauf braucht knapp 3 Minuten Rechenzeit, der Entwurf brauchte 5 bis 8. Alle 14.999 Murmeln kommen an.
  Rumpf, Kopf, Füße, Schwanz und Flügel sind zu 77 bis 90 % dicht gefüllt (dichter geht es bei Kugeln in einer Fläche nur bis rund
  90 %), die Hörner zu knapp 70 % und der Kamm zur Hälfte, weil in die Zacken keine Murmel hinaufkommt.
- **Zeichenzeit:** rund 60 Millisekunden je Bild in 1440p; ohne den eigenen Murmelzeichner waren es bis zu 900.
- **Grenzen:** Hochformat ist nur eingepasst. Andere Seeds als 1 laufen, haben aber keine passenden Farben. Einfache Reibung, keine
  Drehung der Murmeln.

## 6 · Weitere Folgen mit demselben Baukasten

Jede Folge bekommt eine eigene Maschine und eine eigene Pointe, sonst wirkt die Reihe wie Massenware.

- CATERPILLAR INTO A BUTTERFLY: Kokon als Zwischenstation, am Ende fliegt er weg.
- 20,000 MARBLES, 8 COLORS: WHICH COLOR ESCAPES FIRST?: dieselben Rohre als Rennen.
- 1 MARBLE DOUBLES UNTIL THE MACHINE BREAKS: Die Maschine geht Stück für Stück kaputt.

## 7 · Noch offen

- **Hörurteil des Nutzers** zu Ton und Musik im ganzen Video. Gemessen sind −24,9 LUFS, das ist etwas leiser als die anderen
  Langvideos; der Regler `fixedGainDb` steht schon auf dem erlaubten Höchstwert 12.

**Zum Export (E6):** 8:31 Minuten, 1440p, 60 Bilder je Sekunde, 41 Minuten Rechenzeit; die Prüfung von Codec, Bildzahl, Dauer und
Endstand war in Ordnung. Davor kamen zwei Änderungen: Die Kamera fährt bei der Verstopfung mit PIP nach oben (nur Darstellung),
und die Rahmen für die zwei Videokarten im Schlussbild sind größer.

## 8 · Werkzeuge

Lauf rechnen und Endlage neu schreiben (knapp 3 Minuten):

```bash
node scripts/eggdragon-run.mjs --no-home --write-home
```

Nur das Füllen des Drachen, zum schnellen Abstimmen (rund 40 Sekunden):

```bash
node scripts/eggdragon-lab.mjs --direct --sec 350
```

Bildblatt aus Zwischenständen (vorher `eggdragon-run.mjs --at 95,232`):

```bash
node scripts/eggdragon-frames.mjs --gpu --snaps 95,232,f+20 --out output/egg-dragon/blatt.jpg
```

Alles landet unter `output/egg-dragon/` und bleibt lokal.
