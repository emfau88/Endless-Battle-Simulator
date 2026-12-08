# Murmel-Liga · Shorts, Staffel 1 (08.12.2026)

**Status:** SMASH TOWER und UFO TOWER sind gebaut, gemessen und haben je einen vorgeschlagenen Seed mit Bilderbogen.
Beide stehen in der Auswahl noch als „in Arbeit“, bis der Nutzer die Bilderbögen abgenommen hat. Der dritte Short
der Staffel (TOY TOWER im Märchenwald) ist offen. Ein Export in voller Länge ist noch nicht gelaufen.

Paket P2 aus dem [Fahrplan für die Shorts](LIGA_SHORTS_FAHRPLAN_2026-12-08.md), Abschnitt 6. Es sind die ersten
Türme mit der neuen Vorlage ([P0](LIGA_SHORTS_VORLAGE_2026-12-08.md)) und dem neuen Ton
([P1](LIGA_SHORTS_TON_2026-12-08.md), Standard `cues`).

## 1 · Was gebaut ist

| Teil | Was | Wo |
|---|---|---|
| **SMASH TOWER** | CARAMEL, WRECKING BALL, FREEZE RAY, Finale. Welt Süßigkeiten. Frage `DODGE THE WRECKING BALL!` | `levels/sprint.js` |
| **UFO TOWER** | MOON ZONE, UFO, BLACK HOLE, Finale. Welt Spielzeug. Frage `DON'T GET ABDUCTED!` | `levels/sprint.js` |
| **Zusatzteile am Trichter** | Goldener Zahn an der Wand (`GOLDEN TOOTH`, Glück: wirft zur Mitte) und Kaugummi-Klecks auf der Schräge (`STICKY`, Pech: bremst kurz). Je Etappe wählbar über `extra` in der Zeile des Turms. Ohne `extra` bleibt eine Etappe unverändert. | `levels/gallery-liga.js` (`addons`), `levels/sprint.js` (`o.extra`) |
| **Regelzeile UFO** | `AVOID THE UFO BEAM` (vorher fünf Wörter; die Vorlage erlaubt höchstens vier) | `levels/sprint.js` |
| **Seed-Suche** | Für Türme mit der neuen Vorlage gilt als Länge jetzt bis 90 s statt 42 s (Entscheidung vom 08.12.: Länge frei) | `scripts/knockout-casting.mjs` |

Wo die Zusatzteile sitzen:

| Turm | Etappe | Zusatzteil |
|---|---|---|
| SMASH TOWER | CARAMEL | Zahn rechts |
| SMASH TOWER | FREEZE RAY | Zahn links |
| UFO TOWER | MOON ZONE | Zahn links, Kaugummi rechts |
| UFO TOWER | UFO | Zahn rechts |

## 2 · Messwerte

Reine Simulation, Tempo 1,0, Hochformat. „Vollständig“ heißt: alle Prüfpunkte der Seed-Suche zugleich erfüllt.

| | SMASH TOWER ohne Zusatzteil | SMASH TOWER | UFO TOWER ohne Zusatzteil | UFO TOWER |
|---|---|---|---|---|
| Läufe | 100 | 250 | 100 | 500 |
| Länge Median | 38,0 s | 38,1 s | 37,8 s | 38,1 s |
| drei Arten auszuscheiden | 94 % | 89 % | 84 % | 80 % |
| mindestens ein sichtbares Glück | 0 % | 75 % | 0 % | 99 % |
| erstes Ereignis in 6 s | 100 % | 100 % | 0 % | 99 % |
| Finale knapp | 47 % | 42 % | 42 % | 41 % |
| Führungswechsel im Finale | 39 % | 45 % | 41 % | 42 % |
| knapper Schnitt oder Sturz | 26 % | 30 % | 13 % | 14 % |
| ohne Anstoß und Festsitzen | 97 % | 97 % | 100 % | 100 % |
| vollständig | 0 % | 4 % (9 Seeds) | 0 % | 2 % (11 Seeds) |
| Invarianten verletzt | 0 | 0 | 0 | 0 |

**Befund unterwegs:** Im ersten Versuch saß ein Zahn in der Etappe WRECKING BALL an der linken Wand. Dort liegt
direkt darüber die Fallgrube. Eine Murmel, die in die Grube fiel, bekam im selben Augenblick die Meldung
`GOLDEN TOOTH`. Der Zahn sitzt deshalb jetzt in FREEZE RAY; der Test prüft, dass niemand Glück gemeldet bekommt,
der gleichzeitig ausscheidet.

## 3 · Vorgeschlagene Seeds

| Turm | Seed | Länge | Siegerin | Ablauf | Zustands-Hash |
|---|---|---|---|---|---|
| SMASH TOWER | **174** | 39,2 s | COMET | COMET nimmt an zwei Schleusen den letzten freien Platz, erwischt in FREEZE RAY den goldenen Zahn und gewinnt mit 0,39 s Vorsprung. Aus: zweimal Abrissbirne, zweimal Gefrierstrahl. | `053bcc74` |
| SMASH TOWER (Ersatz) | 152 | 38,2 s | ZEBRA | Zwei Führungswechsel im Finale, Zielfoto mit 0,18 s | `3b21d809` |
| UFO TOWER | **300** | 36,9 s | GHOST | Sechsmal goldener Zahn, zweimal vom Ufo geholt, zweimal ins schwarze Loch; GHOST nimmt vor dem Finale den letzten Platz und gewinnt mit 0,20 s | `2b6134f1` |

Bilderbögen liegen lokal unter `output/shorts-s1/` (nicht im Repository).

## 4 · Grenzen

- Nur wenige Seeds sind vollständig (2 bis 4 %). Am seltensten ist der „knappe Schnitt“ an einer Schleuse. Für je
  einen guten Seed reicht das; die Suche läuft künftig über rund 250 statt 600 Läufe (Wunsch des Nutzers).
- Beide Türme leihen das Finale von TRAP TOWER, wie LUCKY TOWER. Ein eigenes Finale je Welt steht im Fahrplan,
  Abschnitt 7.
- In BLACK HOLE liegt das Loch in der Bildmitte. Eine Aus-Karte am Loch kann kurz über der Regelzeile liegen.
- Kein Export gelaufen, weder Probe noch volle Länge. Das Bild ist nur an den Bilderbögen geprüft, der Ton dieser
  beiden Türme noch gar nicht gehört.
- Die Probe `sp-probe` der neuen Vorlage bleibt vorerst angemeldet. Sie kann entfallen, sobald der erste Turm der
  Staffel abgenommen ist.

## 5 · Nachweise

Gelaufen:

- `node --test test/knockout-liga.test.mjs`: 22 von 22 bestanden. Neu: Test „Staffel 1“ (Aufbau beider Türme,
  Zusatzteile, beide Seeds mit Siegerin und Zustands-Hash, kein Glück beim Ausscheiden, LUCKY TOWER ohne Zahn).
- `npm run golden`: 36 Fälle, identisch mit der Referenz.
- Seed-Suche wie in Abschnitt 2.

Nicht gelaufen: der vollständige `npm test`, die Browser-Tests, ein Export.
