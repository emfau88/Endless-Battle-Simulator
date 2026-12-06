# Murmel-Liga · Themenwelten (06.12.2026)

Wunsch des Nutzers: liebevolle, hochwertige Hintergründe, die nicht vom Rennen ablenken. Eine erste Vorschau mit vier
dunklen, ruhigen Hintergründen (Bibliothek, Wintergarten, Winterabend, Teehaus) war ihm nicht besonders genug. Vorbild
ist die Spielzeug-Optik von TOY TOWER ([Bericht](MARBLE_KNOCKOUT_KIDS_2026-12-04.md)), bei der auch Bahnen und Teile
zur Szenerie passen. Nach einer zweiten Vorschau aus einer Kopie (je Welt hochkant an zwei Stellen und quer) hieß es
„Alle vier einbauen“.

## Die vier Welten

| Welt | Hintergrund | Bahnen | Wände | Stifte, Bumper | Teile |
|---|---|---|---|---|---|
| **Winterwunderland** (`snowday`) | heller Wintertag, verschneite Hügel mit Tannen und Hütten mit warmem Licht, Wolken, Schneeflocken | Holz mit Schneedecke und Eiszapfen | Eis | Schneebälle, Pfefferminz | rot, Rand dunkelblau |
| **Lebkuchen-Bäckerei** (`bakery`) | warme Küche mit Tupfen, schwebende Plätzchen und Lebkuchenmänner, Streusel | Lebkuchen mit Zuckerguss und Streuseln | zartrosa Zuckerstangen | Gummibonbons, Pfefferminz | rosa, Rand dunkelbraun |
| **Unterwasser-Riff** (`reef`) | türkises Wasser mit Lichtstrahlen und Blasen, Seegras, Fischschwärme, Quallen | Koralle mit Tupfen | Fels | Perlen, Seesterne | Schatzgold, Rand Marineblau |
| **Märchenwald** (`forest`) | sonniger Wald mit Lichtstrahlen und Lichtpunkten, Stämme mit Efeu und Baumpilzen, Schmetterlinge | Äste mit Moos und Blättchen | Birkenstämme | Fliegenpilze | Honiggold, Rand dunkelbraun |

In allen vier Welten haben Bahnen, Stifte und Schriften einen dunklen Rand wie in der Spielzeug-Optik. So stehen sie
klar vor dem hellen Hintergrund. Der Hintergrund ist weich gezeichnet und blasser als Bahnen und Murmeln.

## So ist es gebaut

- `art.js`:
  - vier neue Stile `snowday`, `bakery`, `reef`, `forest` (je mit Hochformat-Namen);
  - zwei neue Haken für Stile: `LOOK.track(g, pts, T, kind)` zeichnet Bahnen und Wände, `LOOK.peg(g, p)` Stifte und
    Bumper; ohne Haken bleibt alles wie bisher;
  - weiche Ebenen (`softCells`): Der Inhalt einer Zelle wird einmal in halber Auflösung gezeichnet, einmal
    weichgezeichnet und danach nur noch kopiert (höchstens 96 Zellen im Speicher).
- `renderer.js`: Die Einstellung „Welt“ geht vor die Optik des Levels; hochkant die eigene Fassung, wenn es eine gibt.
- `knockout.js`: neue Einstellung **„Welt (Optik)“** im Ablauf „Gesamtlevel“: wie die Strecke, Winterwunderland,
  Lebkuchen-Bäckerei, Unterwasser-Riff, Märchenwald, Spielzeug, Süßigkeiten, Kaminzimmer, Uhrwerk. Nur Darstellung,
  ein Wechsel startet das Rennen neu.
- Probe-Türme der Teile-Galerie: SKY TOWER im Winterwunderland, FUNFAIR TOWER in der Lebkuchen-Bäckerei, ZONE TOWER im
  Unterwasser-Riff. Der Märchenwald ist über die Einstellung wählbar.
- `scripts/knockout-frames.mjs` und `scripts/knockout-seek.mjs`: neuer Schalter `--look <welt>`.

Die Physik ist unverändert: Die Welten ändern nur das Aussehen.

## Geprüft

Gelaufen:

- `node --test test/knockout.test.mjs`: 8 von 8 bestanden.
- `node --test test/knockout-liga.test.mjs`: 15 von 15 bestanden.
- `node --test test/knockout-browser.test.mjs`: 4 von 4 bestanden.
- `npm run golden`: 36 Fälle × 2 Prüfpunkte, identisch mit der Referenz.
- Gleiches Bild wie vorher (Pixel-Hash gegen den Stand vor der Änderung, Seed 3, Zeiten 6 s und 14 s): CLOCK TOWER
  hochkant `c12cdb23`, quer `34500357`; TOY TOWER hochkant `479da0a4`, quer `54641709`. Die bisherigen Optiken sind
  also unverändert.
- Seek-Regel (`scripts/knockout-seek.mjs`, durchgehend gemalt gegen Sprung): SKY TOWER (Winterwunderland) bei 12,4 s
  und 22,0 s gleich; FUNFAIR TOWER (Lebkuchen) bei 15,0 s fast gleich (0,369 % der Werte, größte Abweichung 6) und
  bei 27,5 s gleich; ZONE TOWER (Riff) bei 9,0 s und 20,0 s gleich; SKY TOWER mit `--look forest` bei 16,0 s gleich.
  Beide Maler im Test teilen sich den Zellen-Speicher der weichen Ebenen. Das ist unbedenklich, weil der Inhalt einer
  Zelle nur von Welt und Zelle abhängt, nie von der Zeit oder der Zahl der Bilder.

Nicht gelaufen: der vollständige `npm test`, die Physik-Tests (`knockout-physics`, `knockout-elements`; die Physik ist
unverändert) und kein Export.

## Teil 2: Teile und Bewegung je Welt

Wunsch des Nutzers nach dem Einbau: Auch OUT-Kiste, Gefängnis, Trampolin und Lampen sollen zur Welt passen, und im
Hintergrund soll sich etwas bewegen.

| Welt | OUT-Kiste | Gefängnis | Trampolin | Lampen | Bewegung |
|---|---|---|---|---|---|
| Winterwunderland | Holzkiste mit Schneehaube | Eishöhle, Stäbe aus Eis, Holzschild mit Schnee | rot und grün, Schnee auf den Knöpfen | Schneehäubchen | Schnee fällt in zwei Tiefen |
| Lebkuchen-Bäckerei | rosa Tortenschachtel mit Zuckerguss und Streuseln | Käfig aus Zuckerstangen vor Schokolade, Rahmen aus Lebkuchen | rosa, Minze, Gelb, Matte aus Schokolade | Zuckerperlen | Streusel rieseln und drehen sich |
| Unterwasser-Riff | Schatztruhe mit Goldbändern und Schloss | versunkener Messingkäfig mit Seepocken und Seegras, Schild aus Treibholz | Koralle und Gold, Matte in Petrol | Glanz wie eine Perle, kleine Blase | Blasen steigen, Fischschwärme ziehen, Quallen schweben, Seegras wiegt sich |
| Märchenwald | geflochtener Korb mit Blättern | hohler Baum, Stäbe aus Zweigen, Moos auf Rahmen und Schild | Fliegenpilz-Rot und Honig, Matte in Moosgrün | zwei Blättchen | Lichtpunkte steigen und atmen, Blätter fallen, Schmetterlinge flattern |

Die Farben der Lampen bleiben, wie sie sind (grün belegt, gelb frei, rot blinkend), damit man sie weiter lesen kann.
Das Gefängnis behält den Aufbau der gewählten Fassung B (Rahmen, drei Stäbe, Schloss, Schild JAIL).

**So ist es gebaut:**

- `art.js`: neue Haken für Stile `LOOK.crate`, `LOOK.jail` (back, front), `LOOK.tramp` (Farben, Schmuck) und
  `LOOK.lamp` (Fassung hinter und vor der Lampe); ohne Haken bleibt alles wie bisher.
- Bewegung: Ein treibendes Feld (`drift`) ist ein festes Muster, das sich als Ganzes mit der Zeit verschiebt; jedes
  Teilchen pendelt zusätzlich. Die Lage hängt nur an der Zeit und am Hash, nie an der Zahl der Bilder (Seek-Regel).
  Weiche Einzelbilder (Flocke, Fisch, Qualle, Blatt, Schmetterling) entstehen einmal je Schlüssel (`sprite`).
- Die Ebenen bekommen die Zeit: `levelFar(g, v, pat, t)` und `scaffold(g, v, t)`; `renderer.js` gibt `sim.t` mit.
  Die bisherigen Optiken lesen sie nicht.
- Fest stehen weiter: Wolken, Hügel, Tannen, Hütten, Plätzchen, Lebkuchenmänner, Stämme, Efeu und Baumpilze.

**Geprüft:**

- `node --test test/knockout.test.mjs`: 8 von 8, `knockout-liga`: 15 von 15, `knockout-browser`: 4 von 4.
- `npm run golden`: 36 Fälle × 2 Prüfpunkte, identisch mit der Referenz.
- Gleiches Bild wie auf `main` (Bildpunkte gegen eine Kopie des Stands vor der Änderung, Seed 3, Zeiten 6 s und 14 s):
  CLOCK TOWER hochkant `734fca61`, quer `10218430`; TOY TOWER hochkant `16b36052`, quer `596d63ef`. Die bisherigen
  Optiken sind also unverändert.
- Seek-Regel mit Bewegung: CLOCK TOWER im Winterwunderland bei 9,5 s und 21,0 s gleich; CLOCK TOWER in der Bäckerei
  bei 14,0 s fast gleich (0,363 % der Werte, größte Abweichung 5, dieselbe Art kleiner Abweichung wie in R47); TOY
  TOWER im Riff bei 6,0 s und 18,5 s gleich; TOY TOWER im Märchenwald bei 11,0 s gleich; ZONE TOWER (Riff) bei 12,0 s
  gleich.
- Probe-Export: ZONE TOWER, 10 s Ausschnitt ab 6 s, 9:16 (`riff-bewegung.mp4`), Prüfung des Exports OK.

Nicht gelaufen: der vollständige `npm test` und die Physik-Tests (die Physik ist unverändert).

## Grenzen

- Noch wie bisher sehen aus: die Anzeige, Schächte und Abgründe, Schilder und die beweglichen Teile (Räder, Pendel,
  Drehkreuze und so weiter).
- Wählt man für TOY TOWER eine Welt, wird aus dem Bällebad das Gefängnis der Welt mit dem Schild JAIL.
- Die Bewegung liegt nur im Hintergrund hinter den Bahnen. Fische und Schmetterlinge ziehen in festen Bahnen, ohne
  auf das Rennen zu reagieren.
- Die Hügel im Winterwunderland liegen in festen Abständen übereinander. Im hohen Turm sieht man beim Hinunterfahren
  mehrere Hügelreihen wie in einem Bilderbuch.
- Die vier dunklen Hintergründe der ersten Vorschau sind nicht gebaut.
- Welche Strecke welche Welt bekommt, entscheidet sich mit den Strecken (Welle 4 des Bauplans).

## Nachweise (nur lokal unter `output/liga/`)

- erste Vorschau: `bg-vergleich-9x16.jpg`, `bg-vergleich-16x9.jpg`;
- zweite Vorschau: `th-vergleich-9x16.jpg`, `th-vergleich-16x9.jpg`;
- Kontrollbilder aus dem eingebauten Stand: `welten-eingebaut-9x16.jpg`, `welten-eingebaut-16x9.jpg` (SKY TOWER,
  FUNFAIR TOWER, ZONE TOWER und Märchenwald über die Einstellung), Einzelbilder `welt-*-9x16.jpg`, `welt-*-16x9.jpg`;
- Prüfprotokolle: `pruef-welten.txt` (Tests, Referenz-Hashes), `pruef-welten-seek.txt` (Seek-Regel);
- Teil 2: `teile-9x16.jpg`, `teile-16x9.jpg` (CLOCK TOWER und TOY TOWER in allen vier Welten), Ausschnitte
  `t2-crops.jpg`, `t2-lamps.jpg`, Prüfprotokoll `pruef-teile.txt`, Video-Ausschnitt `riff-bewegung.mp4` (10 s).
