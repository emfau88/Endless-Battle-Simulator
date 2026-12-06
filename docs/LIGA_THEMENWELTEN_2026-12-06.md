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

## Grenzen

- Noch wie bisher sehen aus: OUT-Kiste, Gefängnis, Trampolin, Schleusen-Lampen und die Anzeige.
- Keine Bewegung im Hintergrund (zum Beispiel fallender Schnee oder schwimmende Fische). Möglich wäre sie nur aus der
  Zeit, nie aus der Zahl der Bilder (Seek-Regel).
- Die Hügel im Winterwunderland liegen in festen Abständen übereinander. Im hohen Turm sieht man beim Hinunterfahren
  mehrere Hügelreihen wie in einem Bilderbuch.
- Die vier dunklen Hintergründe der ersten Vorschau sind nicht gebaut.
- Welche Strecke welche Welt bekommt, entscheidet sich mit den Strecken (Welle 4 des Bauplans).

## Nachweise (nur lokal unter `output/liga/`)

- erste Vorschau: `bg-vergleich-9x16.jpg`, `bg-vergleich-16x9.jpg`;
- zweite Vorschau: `th-vergleich-9x16.jpg`, `th-vergleich-16x9.jpg`;
- Kontrollbilder aus dem eingebauten Stand: `welten-eingebaut-9x16.jpg`, `welten-eingebaut-16x9.jpg` (SKY TOWER,
  FUNFAIR TOWER, ZONE TOWER und Märchenwald über die Einstellung), Einzelbilder `welt-*-9x16.jpg`, `welt-*-16x9.jpg`;
- Prüfprotokolle: `pruef-welten.txt` (Tests, Referenz-Hashes), `pruef-welten-seek.txt` (Seek-Regel).
