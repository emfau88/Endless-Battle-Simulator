# Murmel-Liga · Shorts, Staffel 1 (08.12.2026)

**Status:** SMASH TOWER und UFO TOWER sind gebaut, gemessen und haben je einen vorgeschlagenen Seed mit Bilderbogen.
Beide stehen in der Auswahl noch als „in Arbeit“, bis der Nutzer die Bilderbögen abgenommen hat. Der dritte Short
der Staffel (TOY TOWER im Märchenwald) ist offen. Ein Export in voller Länge ist noch nicht gelaufen.
**Nachtrag vom selben Tag (Abschnitt 6):** FAIRYTALE TOWER und SNOWBALL TOWER aus Staffel 3 sind vorgezogen, gebaut,
gemessen und haben je einen vorgeschlagenen Seed mit Bilderbogen. Damit sind vier Türme bereit für den Export.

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

## 6 · Nachtrag: FAIRYTALE TOWER und SNOWBALL TOWER (vorgezogen aus Staffel 3)

Wunsch des Nutzers am 08.12.: mehrere Shorts auf Vorrat, die an aufeinander folgenden Tagen erscheinen können.
Beide Türme standen im Fahrplan in Staffel 3 mit dem Aufwand „Teile kürzen“. Seit die Länge frei ist, entfällt das
Kürzen; die Teile laufen ungekürzt wie in der Galerie. Zusatzteile am Trichter braucht keiner der beiden.

| Turm | Teile | Welt | Frage | Regelzeilen |
|---|---|---|---|---|
| **FAIRYTALE TOWER** | SNAKES & LADDERS, THE FROG, DRAWBRIDGE, Finale | Märchenwald | `THE FROG IS HUNGRY!` | `LADDERS GOOD, SNAKES BAD`, `WATCH THE TONGUE`, `CROSS BEFORE IT FLIPS` |
| **SNOWBALL TOWER** | CATAPULT, HALFPIPE, SUDDEN DROP, Finale | Winterwunderland | `THE BRIDGE IS FALLING!` | `CLEAR THE MOAT`, `SPEED GETS YOU OVER`, `DON'T FALL BEHIND` |

Neu im Bild: Der Graben am Katapult ist im SNOWBALL TOWER als Eiswasser gezeichnet (`extra: { catapult: { moat:
'icewater' } }`). Das ändert nur das Bild; der Ablauf ist bitgleich, und in der Galerie bleibt der Graben ein Schacht.

Messwerte, je 250 Läufe (Seeds 1 bis 250), reine Simulation:

| | FAIRYTALE TOWER | SNOWBALL TOWER |
|---|---|---|
| Länge Median (kürzeste) | 47,5 s (44,1 s) | 55,5 s (51,1 s) |
| drei Arten auszuscheiden | 53 % | 100 % |
| mindestens ein sichtbares Glück | 100 % | 100 % |
| erstes Ereignis in 6 s | 100 % | 92 % |
| Finale knapp | 42 % | 36 % |
| Führungswechsel im Finale | 42 % | 39 % |
| knapper Schnitt oder Sturz | 75 % | 14 % |
| ohne Anstoß und Festsitzen | 99 % | 46 % |
| vollständig | 10 % (26 Seeds) | 2 % (5 Seeds) |
| Invarianten verletzt | 0 | 0 |

Vorgeschlagene Seeds:

| Turm | Seed | Länge | Siegerin | Ablauf | Zustands-Hash |
|---|---|---|---|---|---|
| FAIRYTALE TOWER | **182** | 47,5 s | TIGER | TIGER nimmt nach 1,5 s die Leiter, rutscht gleich darauf die Schlange hinunter, kommt als Letzte durch die erste Schleuse und gewinnt im Zielfoto. Aus: zweimal Frosch, einmal Burggraben. | `c296ea75` |
| FAIRYTALE TOWER (Ersatz) | 10 | 47,3 s | ONYX | Zwei Führungswechsel im Finale, Zielfoto | `57cacfe1` |
| SNOWBALL TOWER | **131** | 54,6 s | FERN | FERN fliegt über den Graben, fällt in der HALFPIPE durch die Klappe, holt trotzdem die Führung und gewinnt mit 0,37 s; die Führung wechselt kurz vor dem Ziel. Aus: zweimal Graben, einmal hinter der einstürzenden Brücke. | `e927e297` |
| SNOWBALL TOWER (Ersatz) | 98 | 56,9 s | MELON | MELON nimmt vor dem Finale den letzten Platz und gewinnt | `a0546d8b` |

Grenzen:

- **SNOWBALL TOWER, Anstoß im CATAPULT:** In rund jedem zweiten Lauf bekommt eine liegengebliebene Murmel im
  CATAPULT einmal den versteckten Schubs der Simulation (40 Läufe einzeln gezählt: 19 Läufe mit je einem Anstoß,
  alle in dieser Etappe). Niemand sitzt fest, kein Lauf endet am Zeitlimit. Der gewählte Seed 131 kommt ohne aus.
  Für weitere Seeds dieses Turms wäre ein etwas steilerer Zulauf zum Löffel die saubere Lösung.
- FAIRYTALE TOWER hat nur in gut der Hälfte der Läufe drei Arten auszuscheiden (der Burggraben holt nicht immer
  jemanden). Der gewählte Seed hat alle drei.
- Beide Türme zeigen `INTO THE MOAT`; sie sollten nicht an zwei Tagen hintereinander erscheinen.
- In der HALFPIPE können zwei `DROPPED`-Karten kurz übereinander liegen.
- Beide Türme sind länger als die ersten zwei (47 und 55 statt 38 Sekunden). Das ist seit der Entscheidung „Länge
  frei“ gewollt, aber noch nicht an den Zuschauerzahlen geprüft.
- Kein Export gelaufen; Bild nur an den Bilderbögen geprüft, Ton noch nicht gehört.

Nachweise: `node --test test/knockout-liga.test.mjs` 23 von 23 bestanden (neu: Test „Vorgezogen aus Staffel 3“ mit
Aufbau, Regelzeilen, beiden Seeds samt Siegerin und Zustands-Hash, Eiswasser nur im SNOWBALL TOWER). `npm run
golden`: 36 Fälle, identisch mit der Referenz. Nicht gelaufen: der vollständige `npm test`, die Browser-Tests, ein
Export.
