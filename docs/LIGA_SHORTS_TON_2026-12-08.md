# Murmel-Liga · Ton für Shorts, Paket P1 (08.12.2026)

**Status:** gebaut und geprüft. **Stopp P1 entschieden (Nutzer, 08.12.2026):** Klänge zu den Ereignissen, **kein
Grundgeräusch**, normale Lautheit. Standard ist damit `cues`. Musik ist gestrichen.

Paket P1 aus dem [Fahrplan für die Shorts](LIGA_SHORTS_FAHRPLAN_2026-12-08.md), Abschnitt 4. Ausgangslage: Die
neuen Teile und alle Liga-Ereignisse waren stumm, alle Welten klangen gleich, und die Shorts lagen bei rund
−22 LUFS ([Vorschlag Shorts](LIGA_SHORTS_2026-12-07.md), Abschnitt 5).

## 1 · Was gebaut ist

| Teil | Was man hört | Wo |
|---|---|---|
| **P1.1 Klänge zu Meldungen** | Jede Glücks-Meldung: zwei helle, weiche Töne nach oben. Jede Pech-Meldung: weiches „Bwomp“ nach unten. Fünf besondere Arten auszuscheiden bekommen zum Plopp einen eigenen Klang: eingefroren (Zischen mit Glitzer), vom Ufo geholt (Summen), getroffen (dumpfer Schlag), Eis bricht (weiches Knacken), ins Schwarze gezogen (Ton fällt weit ab). | `src/scenarios/knockout/cues.js`, Klänge in `lib/audio.mjs` (`synth:liga-…`) |
| **P1.2 Spannung** | Ding-dong bei einem Ereignis (Leuchttafel, Kiste), Tick-Tack bei `HURRY UP!`, Ta-da bei einer Rückkehr, weicher Akkord als Ausklang nach der Fanfare. | wie oben |
| **P1.3 Grundgeräusch je Welt** | Winter: Wind und ferne Glöckchen. Bäckerei und Kaminzimmer: Ofenknistern. Riff: Blubbern. Märchenwald: Vögel. Spielzeug: Spieluhr. Süßigkeiten: Brause. Uhrwerk: Tick-Tack. Jede Schleife liegt bei rund −33 LUFS im fertigen Ton. | `scripts/build-liga-audio.mjs` → `assets/audio/liga-bed-*.ogg`; Mischung über den vorhandenen Weg im Export |
| **P1.4 Lautheit** | Stufe `loud`: dieselbe Mischung 3 dB lauter, Spitzen bis −3 dBFS. Die Aufprallklänge werden nicht einzeln hochgedreht. | `src/scenarios/knockout.js` (`audioFor`) |

Alle Klänge entstehen aus Code, es kommt kein fremdes Material dazu. Nichts davon ist hell oder klirrend angelegt:
weicher Einsatz, kaum Obertöne.

**Wahl über die Einstellung `tone`** (oder das Feld `sound` eines Levels):

| Wert | Bedeutung |
|---|---|
| `classic` | wie bisher |
| `cues` | dazu die Klänge zu Meldungen |
| `full` | dazu das Grundgeräusch der Welt |
| `loud` | wie `full`, das Ganze 3 dB lauter |

Ohne Angabe gilt für alte Level und für den erschienenen LUCKY TOWER `classic`: Sie klingen wie bisher, Ereignis für
Ereignis. Türme der neuen Vorlage (`v: 2`) stehen auf `cues` (Entscheidung nach der Hörprobe).

**Der Ton ändert das Rennen nicht.** Die Simulation liest nur ihre eigenen Meldungen und legt Klang-Ereignisse an;
diese zählen nicht zum Zustands-Hash. Ein neuer Klang hat im Mischplan Vorrang vor dem Aufprall (höchstens drei
Klänge je 0,3 s bleiben).

## 2 · Messwerte

Probe-Turm `sp-probe`, Seed 6, Welt Lebkuchen-Bäckerei, Ausschnitt 4 s bis 24 s, 60 Bilder je Sekunde.

| Fassung | Klang-Ereignisse (ganzes Video) | Lautheit Ausschnitt | Spitze |
|---|---|---|---|
| 1 wie bisher | 1554 | −21,5 LUFS | −6,0 dBFS |
| 2 mit Klängen | 1563 | −21,3 LUFS | −6,0 dBFS |
| 3 mit Klängen und Grundgeräusch | 1563 | −21,3 LUFS | −5,3 dBFS |
| 4 wie 3, aber 3 dB lauter | 1563 | −18,3 LUFS | −3,0 dBFS |

- Fassung 1 stimmt mit dem Stand vor P1 überein (gleiche Zahl der Ereignisse und Stimmen, gleiche Lautheit).
- Das Grundgeräusch hebt die Lautheit kaum (mittlerer Pegel +0,5 dB). Es füllt die Stille, mehr nicht.
- **Das Ziel von rund −16 LUFS ist ohne Musik nicht erreicht.** Fassung 4 kommt auf −18,3 LUFS im Ausschnitt und
  −19,3 LUFS über das ganze Video. Mehr ginge nur mit härterem Begrenzer (klingt gepresst) oder mit einem lauteren
  Grundgeräusch (klingt nach Rauschen). Musik ist gestrichen (Entscheidung vom 08.12.); die Shorts bleiben bei
  rund −21 bis −22 LUFS.
- Im Probe-Lauf kommen vor: dreimal Pech, dreimal Glück, zweimal eingefroren, einmal Ausklang.

## 3 · Was gelaufen ist

| Prüfung | Ergebnis |
|---|---|
| `node --test test/knockout-liga.test.mjs` | 21 von 21, darunter der neue Test zum Ton |
| `node --test test/knockout.test.mjs` | 8 von 8 |
| `node --test test/knockout-level.test.mjs` | 30 von 30 |
| `node --test test/audio.test.mjs` | 14 von 14 |
| `npm run golden` | 36 Fälle, identisch mit der Referenz |
| Hörprobe 1 bis 4: derselbe Ausschnitt von 20 s in vier Fassungen | lokal exportiert, Prüfung des Exports jeweils in Ordnung |
| Hörprobe 5 und 6: CLOCK TOWER im Riff mit `full`, 13 s bis 33 s (Tick-Tack, Ding-dong, Blubbern) und das Finale ab 30 s (Fanfare, Ausklang) | lokal exportiert, Prüfung in Ordnung |

Der neue Test prüft: Zuordnung Meldung → Klang; jeder Klang lässt sich erzeugen, jede Schleife liegt vor; alte Level
und LUCKY TOWER behalten die alte Klangtabelle; gleicher Zustand mit und ohne Klänge; ohne Wahl entsteht kein neues
Klang-Ereignis; ein neuer Klang behält im Mischplan den vollen Pegel.

**Nicht gelaufen:** der vollständige `npm test`, ein Export in voller Länge mit neuem Ton. **Nicht gehört:** Der
Assistent kann die Klänge nur messen, nicht anhören. Ob sie gefallen, entscheidet die Hörprobe.

## 4 · Grenzen und was fehlt

- **Kein eigener Klang je Teil.** Greifarm, Zug, Toaster, Becher, Münzen und andere Teile nutzen vorerst die
  allgemeinen Klänge für Glück, Pech und Ereignis. Ein eigener Klang kommt, wenn der Turm mit diesem Teil gebaut wird
  (eine Zeile in `cues.js`, ein Klang in `lib/audio.mjs`).
- Kein Trommelwirbel, wenn im Finale nur noch zwei übrig sind (Vorschlag T3): Dafür fehlt eine Meldung der Simulation.
- Keine eigene Klangfarbe des Aufpralls je Welt (Vorschlag T2). Holz und Glas klingen überall gleich.
- Kaminzimmer und Bäckerei teilen sich eine Schleife.
- Die Schleifen sind 24 s lang. In einem Short wiederholt sich höchstens einmal etwas; für lange Videos wären
  längere Schleifen besser.
- Der Ausklang nach der Fanfare ist 1,7 s lang und endet mit dem Video.
- Keine hörbare Vorschau im Simulator; den neuen Ton hört man nur im Export.
- Die Hörproben liegen nur lokal unter `output/shorts-p1/`.

## 5 · Entscheidung des Nutzers (Stopp P1, 08.12.2026)

1. **Standard: Klänge zu den Ereignissen, kein Grundgeräusch (`cues`), normale Lautheit.** Dem Nutzer gefielen die
   Klänge zu den Ereignissen am besten; das Grundgeräusch wollte er ausdrücklich nicht. Der Assistent hatte das
   Urteil zuerst als „mit Grundgeräusch“ gelesen; das ist hier berichtigt.
2. Grundgeräusch (`full`) und lautere Stufe (`loud`) bleiben als Einstellung erhalten, sind aber nicht Standard.
   Die Lautheit bleibt bei rund −21 bis −22 LUFS. **Musik ist gestrichen**: Sie war ein Vorschlag des Assistenten,
   kein Wunsch des Nutzers.
3. Wenn später ein einzelner Klang stört, genügt der Name: Jeder hat einen eigenen Regler und eine eigene Zeile.
4. Ältere Türme in einer neuen Welt (zum Beispiel CLOCK TOWER im Riff) bekommen den neuen Ton über die Einstellung
   `tone: cues` in der Vorlage des Shorts; ohne sie klingen sie wie bisher.
