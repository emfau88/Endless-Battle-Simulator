# Murmel-Liga · Neue Vorlage für Shorts, Paket P0 (08.12.2026)

**Status:** gebaut und geprüft. **Stopp P0 entschieden (Nutzer, 08.12.2026):** Tempo 1,0 und Regelzeile groß in
der Mitte (`mid`).

Paket P0 aus dem [Fahrplan für die Shorts](LIGA_SHORTS_FAHRPLAN_2026-12-08.md), Abschnitt 4. Anlass war die
Beobachtung des Nutzers, der letzte Short sei fast zu schnell, um die Hindernisse rechtzeitig zu lesen.

## 1 · Was gebaut ist

| Teil | Was sich ändert | Wo |
|---|---|---|
| **P0.1 Tempo** | Messung, Seed-Suche, Bilderbogen und Export rechnen mit demselben Tempo (`--tempo`). Zeiten erscheinen in Videozeit. Der Export nimmt neu auch 0,9 an (bisher fiel der Wert still auf 1 zurück). | `scripts/knockout-lab.mjs`, `knockout-action.mjs`, `knockout-variety.mjs`, `knockout-casting.mjs`, `knockout-frames.mjs`, `src/core.js`, `export.mjs` |
| **P0.2 Regelzeile** | Jedes Teil eines Sprint-Turms hat eine Zeile mit höchstens vier Wörtern (`RED POCKET = OUT`). Zwei Fassungen: `mid` groß unter dem Namen der Etappe (und im ersten Bild unter der Frage), `pill` klein als Kapsel unter der Etappen-Karte. | `levels/sprint.js` (Tabelle `RULE`), `renderer.js` |
| **P0.3 Vorschau** | Nach dem Schließen der Schleuse schaut die Kamera schon auf das nächste Hindernis; die Freigabe kommt nach 1,0 s statt 0,5 s. | `levelsim.js` (Regel `peek`), `levels/sprint.js` |
| **P0.4 Karten** | Aus-Karten stehen 3,0 s statt 2,4 s. Höchstens zwei kleine Karten zugleich: die jüngsten bleiben, ältere Aus-Meldungen rücken in die Aus-Zeile. | `renderer.js` (`level.show`) |
| **P0.5 Einstieg** | Die Frage im ersten Bild lässt sich je Short setzen (Einstellung `hook`), ohne das Rennen zu ändern. | `knockout.js`, `levelsim.js` |
| **P0.6 Seed-Suche** | Für Türme der neuen Vorlage drei weitere Prüfpunkte: drei Arten auszuscheiden, mindestens ein sichtbares Glück, erstes Ereignis in 6 s. Längengrenze 42 s. | `scripts/knockout-casting.mjs` |

Die neue Vorlage gilt nur für Türme, die sie ausdrücklich wählen (`sprint(..., { v: 2 })`). Alte Level, alte Vorlagen
und der erschienene LUCKY TOWER bleiben bitgleich: Sie haben weder `peek` noch `show` noch Regelzeilen.

Zum Ausprobieren gibt es den Turm `sp-probe` (im Menü „Sprint · Probe neue Vorlage (in Arbeit)“): dieselben drei
Teile wie LUCKY TOWER, aber mit neuer Vorlage. Weil die Kennung in den Seed eingeht, sind es andere Rennen.

## 2 · Messwerte

Probe-Turm `sp-probe`, Hochformat, Seeds 1 bis 60. Länge bis zum Ende des Schlussbilds, in Videozeit.

| Tempo | Länge Median | kürzeste | bis 42 s | vollständige Seeds |
|---|---|---|---|---|
| 1,0 | 39,2 s | 35,3 s | 57 von 60 | 6 und 32 |
| 0,9 | 43,2 s | 40,2 s | 17 von 60 | keiner (bei Grenze 46 s: 9 und 55) |

- Die neue Vorlage kostet bei Tempo 1,0 rund 2 s gegenüber der alten (längere Freigabe, drei Schleusen).
- **Tempo 0,9 schiebt den Median über die Grenze von 42 s.** Wer 0,9 will, muss rund 43 bis 44 s annehmen oder
  an anderer Stelle kürzen (Finale, Schlussbild).
- Die drei neuen Prüfpunkte erfüllt jeder der 60 Seeds bei beiden Tempi. Selten erfüllt werden wie bisher die
  alten Punkte (Tempo 1,0): knapper Schnitt bei 23 %, knappes Finale bei 33 %, Führungswechsel bei 40 % der Seeds.
- Proben: Tempo 1,0 mit Seed 6 (Sieg nach 37,2 s, Video 40,3 s), Tempo 0,9 mit Seed 9 (Sieg nach 41,0 s,
  Video 44,4 s).

## 3 · Was gelaufen ist

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 20 von 20, darunter der neue Test zur Vorlage |
| `node --test test/knockout.test.mjs` | 8 von 8 |
| `node --test test/knockout-browser.test.mjs` | 4 von 4 |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Seek-Probe `sp-probe`, Seed 6, bei 3,5 s, 10,7 s (Vorschau), 12,0 s (Regelzeile), 23,5 s | Zustand gleich, Bild gleich oder fast gleich |
| Bilderbogen `sp-probe` in beiden Fassungen der Regelzeile | lokal, siehe unten |
| Zwei Proben von 20 s mit Ton, 60 Bilder je Sekunde, Tempo 1,0 und 0,9 | Prüfung des Exports jeweils in Ordnung |

Der neue Test prüft: LUCKY TOWER unverändert; Probe-Turm mit Freigabe 1,0 s, Vorschau und Regelzeilen; Lauf bis zum
Sieg bei Tempo 1,0 und 0,9; gleiches Tempo ergibt denselben Lauf, anderes Tempo einen anderen; die Kamera schaut
0,6 s nach dem Schließen unter das Becken; eine eigene Frage ändert den Zustand nicht; der Export nimmt 0,9 an.

**Nicht gelaufen:** der vollständige `npm test`, ein Export in voller Länge, die Seek-Probe bei Tempo 0,9 (das
Werkzeug kennt noch kein Tempo), ein Bilderbogen im Querformat (Sprint-Türme sind nur für Shorts gedacht).

## 4 · Grenzen

- Ein anderes Tempo ergibt mit demselben Seed ein anderes Rennen. Messung, Seed-Suche, Bilder und Export eines
  Shorts müssen dasselbe Tempo haben. Für zwei Rennen mit Gesamtwertung gibt es kein Tempo in den Werkzeugen.
- Tempo 0,9 gibt es nur über Vorlage oder `--tempo`, nicht in der Bedienoberfläche.
- Regelzeilen stehen für 17 Teile in `sprint.js`. Für jedes weitere Teil der Staffeln kommt eine Zeile dazu; ein
  Turm kann sie überschreiben (`rule: { teil: 'TEXT' }`).
- Die Vorschau zeigt das nächste Hindernis rund 1 s vor der Freigabe. Bei sehr langen Teilen liegt die Gefahr dann
  noch nicht ganz im Bild.
- Die Proben und Bögen liegen nur lokal unter `output/shorts-p0/` und kommen nicht ins Repository.

## 5 · Entscheidung des Nutzers (Stopp P0, 08.12.2026)

1. **Tempo: 1,0.** Regelzeile und Vorschau lösen das Leseproblem gezielt; 0,9 hätte jeden Short rund 4 s länger
   gemacht und damit Wiedergabedauer in Prozent gekostet. Der Schalter `--tempo` bleibt für spätere Vergleiche.
2. **Regelzeile: groß in der Mitte (`mid`).** Sie steht dort, wo man beim Etappenwechsel ohnehin hinschaut; die
   Kapsel hätte am Etappenanfang Murmeln überdeckt. Die Fassung `pill` bleibt als Einstellung erhalten.
3. Beides ist schon der Startwert der neuen Vorlage in `sprint.js`, es ändert sich kein Programm. Der Probe-Turm
   `sp-probe` bleibt, bis der erste Turm der Staffel 1 steht; dann zieht der Test auf diesen Turm um und der
   Probe-Turm entfällt.
