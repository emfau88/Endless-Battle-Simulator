# Murmel-Liga · Shorts: was jetzt möglich ist, die nächsten 20 Shorts, Ton und Musik (07.12.2026)

Wunsch des Nutzers vom 07.12.2026: eine vollständige Liste, was in den letzten Tagen für Shorts dazugekommen ist,
Vorschläge für die nächsten 10 bis 20 Shorts und Vorschläge zum Ton, auch zur Frage, ob Musik dazukommt.

Diese Datei ist ein **Vorschlag zur Auswahl**. Die Aufgaben daraus stehen in der [ROADMAP](ROADMAP.md) (R48). Über
allem steht der [Masterplan](MASTERPLAN_2026-12-04.md); was gebaut wird, steht im [Bauplan](LIGA_BAUPLAN_2026-12-05.md).
Welche Shorts schon erschienen sind, steht nur lokal (öffentliches Repository).

**Nachtrag 08.12.2026:** Reihenfolge, Pakete, Abnahme-Liste und die Arbeit je Short stehen jetzt im
[Fahrplan für die Shorts](LIGA_SHORTS_FAHRPLAN_2026-12-08.md). Er ersetzt hier die Reihenfolge am Ende von
Abschnitt 4.2 und die Pakete in Abschnitt 7. Die Listen der Teile, Welten und Ideen und die Vorschläge zu Ton und
Musik gelten weiter.

## 1 · Kurzfassung

- **Gebaut seit dem 04.12.:** fester Kader mit 24 Murmeln und Augen, eine Anzeige für Shorts ohne Rahmen, 36 Arten
  auszuscheiden mit eigenem Text, 46 neue Teile, Glück, Pech, Ereignisse und Gags, acht wählbare Welten (vier davon
  neu und mit bewegtem Hintergrund) und Werkzeuge zum Messen, Casten und Prüfen.
- **Fertig als Short** sind zwei Türme: CLOCK TOWER (mit Kader) und TOY TOWER (mit Farben). Beide lassen sich in
  jeder der acht Welten zeigen. Nachtrag: Seit dem Abend des 07.12. ist **LUCKY TOWER** der erste Sprint-Turm aus
  den neuen Teilen (Abschnitt 4.3).
- **Der Engpass:** Die 46 neuen Teile stecken bisher nur in sechs Probe-Türmen. Die sind mit 42 bis 67 s zu lang,
  haben noch kein Casting und tragen ein geliehenes Finale. Ein kleiner Baukasten für Sprint-Türme mit drei Teilen
  macht daraus **rund zehn neue Shorts** ohne neue Physik (Abschnitt 4).
- **Ton:** Die neuen Teile haben noch keinen eigenen Klang. Man hört nur Aufprall und ein allgemeines „Plopp“ beim
  Aus. Die Shorts sind außerdem **deutlich leiser als üblich** (gemessen −23,1 und −22,0 LUFS; YouTube spielt laute
  Videos bei etwa −14 LUFS ab).
- **Musik:** Empfehlung ja, aber **eigene, im Programm erzeugte Musik**, leise, je Welt ein Instrument, mit einem
  Schieber abschaltbar. Zuerst als Hörprobe, dann als Test (Abschnitt 6).

## 2 · Neu seit dem 04.12.2026: alle Möglichkeiten

### 2.1 Grundlage

| Was | Was es dem Short bringt | Wo |
|---|---|---|
| **Level-Register** | Eine neue Strecke ist eine Datei; Auswahl über `levelId`. | `levels.js`, L1 |
| **Kader „league24“** | 24 eigene Murmeln mit Name, Farbe, Muster und Augen (RUBY, TIGER, COMET, PANDA …). Man kann einen Favoriten haben. | `cast.js`, L2 |
| **Augen mit Gefühlen** | Blicken in Laufrichtung, blinzeln, Kringel-Augen nach Trommel und Rohr. | `art.js` |
| **Anzeige im Short** | Kein Rahmen. Kleine Karte am Ort des Aus mit Name und Grund (`TIGER · SNATCHED BY THE CUCKOO`), schmales Etappen-Schild (`GEAR WALL · 14 → 10`), Zähler `STILL IN`. Gehen drei oder mehr zugleich raus, steht eine schmale Aus-Zeile unter dem Schild. | `renderer.js`, `--hud liga` |
| **36 Arten auszuscheiden** in acht Familien, je mit englischem Text | Jedes Aus erzählt etwas. 22 davon kommen in gebauten Teilen vor, die übrigen sind als Text vorbereitet (zum Beispiel `DOWN THE DRAIN`, `SPOOKED`, `CAUGHT BY THE FLOOD`). | `liga.js` |
| **Gefängnis** in Fassung B | Kleiner Kasten mit Fenster; Gefangene mit Sträflingsmütze schauen dem Rennen nach. In jeder neuen Welt eigenes Gefängnis. | B6, Themenwelten |
| **Gags** | `PHEW!` (gerade noch in die Schleuse), `CUCKOO!`, Comic-Wörter je Welt, Kringel-Augen, Witzschilder (`WET PAINT`, `MIND THE GAP`). | B8 |
| **Glück und Rückkehr** | Goldenes Rohr (SHORTCUT), goldener Zahn, SECOND CHANCE (eine Gefangene kommt frei), BOUNCED BACK (Trampolin im Loch). | B3 bis B5 |
| **Streckenereignisse mit Ansage** | Leuchttafel zeigt vorher `???`, dann `HURRY UP!`, `MYSTERY BOX!`, `REVERSE!`, `GOLD RUSH!`, `MUSIC STOPS!`, `OPEN SESAME!`. | B4, B13 |
| **Grundbausteine** | Aus-Arten (T1), Greifer (T2), Zonen (T3), Auslöser (T4), Rückkehr (T5), Verwandlung (T6), Etiketten und Vielfalts-Prüfung (T8). Es fehlt nur der Jäger (T7). | `elements.js`, `levelsim.js` |
| **Werkzeuge** | Messung über 100 Läufe (`knockout-action.mjs`, auch „nur mitfahren“ und Platzwechsel), Vielfalts-Prüfung (`knockout-variety.mjs`), Casting (`knockout-casting.mjs`), Seek-Probe (`knockout-seek.mjs`), Kontrollbilder je Welt (`knockout-frames.mjs --look`). Export in 60 fps und als Ausschnitt. | `scripts/`, `export.mjs` |

### 2.2 Fertige Sprint-Türme

| Turm | Etappen | Darin | Länge | Stand |
|---|---|---|---|---|
| **CLOCK TOWER** | TURNSTILE ROW (24 → 14), GEAR WALL (→ 10), PENDULUMS (→ 7), STRIKE TWELVE (→ 1) | Aus: zu langsam, Sturz, Kuckuck. Glück: Rohr, zweite Chance, Trampolin im Loch. Pech: Kaugummi, Pendel, Drehbühne. Ereignisse: `HURRY UP!`, `MYSTERY BOX!`. Gags in jeder Etappe. | rund 40 s | mit Kader; Casting über 200 Seeds ergibt drei sehr gute Seeds |
| **TOY TOWER** | TRAMPOLINES (24 → 14), BIG JUMP über das Bällebad (→ 10), FLIPPERS (→ 7), FINAL mit Drehbühne (→ 1) | Aus: zu langsam, Sturz ins Bällebad. Trampoline mit `BOING!`. Konfetti beim Sieg. | rund 35 s | mit Farben statt Kader (`PICK YOUR COLOR!`); Vorlage auf Seed 16 |
| **LUCKY TOWER** (07.12., Abschnitt 4.3) | LUCKY SLOTS (24 → 14), ROULETTE (→ 10), FREEZE RAY (→ 7), FINAL mit Drehbühne (→ 1) | Aus: `WRONG DOOR`, `RED POCKET`, `FROZEN SOLID`, zu langsam. Glück: FAST-Schlitz, `GREEN POCKET`. Pech: SLOW-Schlitz. | rund 37 s | mit Kader; erster Sprint-Turm aus den Galerie-Teilen, Welt Lebkuchen-Bäckerei |

### 2.3 Welten (für jeden Turm wählbar)

| Welt | Bild | neu |
|---|---|---|
| **Winterwunderland** | Wintertag, Tannen, Hütten mit Licht; Bahnen aus Holz mit Schnee und Eiszapfen; Schnee fällt | ja |
| **Lebkuchen-Bäckerei** | warme Küche, Lebkuchenmänner; Bahnen aus Lebkuchen mit Zuckerguss; Streusel rieseln | ja |
| **Unterwasser-Riff** | türkises Wasser, Lichtstrahlen; Bahnen aus Koralle; Fische, Quallen, Blasen | ja |
| **Märchenwald** | sonniger Wald; Bahnen aus Ästen mit Moos; Lichtpunkte, Blätter, Schmetterlinge | ja |
| Spielzeug, Süßigkeiten, Kaminzimmer, Uhrwerk | vorhandene Optiken | nein |

Die vier neuen Welten haben eigene OUT-Kiste (Holzkiste mit Schnee, Tortenschachtel, Schatztruhe, Korb), eigenes
Gefängnis, eigenes Trampolin und eigene Lampen. Die Welt ändert nur das Bild, nie die Physik.

### 2.4 Die 46 neuen Teile (Teile-Galerie)

Jedes Teil ist einzeln über 100 Läufe gemessen. Dauer = Median der Etappe; Teile über 11 s müssten im Sprint-Turm auf
rund 10 s gekürzt werden, wie am 07.12. bei TOASTER, REVERSE! und DRAWBRIDGE. Einzelheiten: [Bericht Welle 2](LIGA_WELLE2_2026-12-05.md).

| Gruppe | Teil | Was passiert | Bringt | Dauer |
|---|---|---|---|---|
| Zonen | CARAMEL | Nagelwand mit Kaugummi-Klecksen (für 24 Murmeln) | Pech `STICKY` | 8,6 s |
| Zonen | ICE BOWL | Eisschüssel, unten gleitet eine Klappe auf | Glätte | 8,7 s |
| Zonen | BOUNCE HOUSE | Gummiraum mit zwei Trampolinen, Ausgang oben | Gewimmel | 12,7 s |
| Zonen | SPEED STRIP | Pfeilstreifen vor einem Loch | Glück `SPEED STRIP`, Pech `DETOUR` | 7,5 s |
| Zonen | MOON ZONE | schwache Schwerkraft über Nägeln und Bumpern | Schweben | 9,7 s |
| Zonen | BLOWER | Gebläse tragen über eine Lücke und setzen aus | Pech `DETOUR` | 8,3 s |
| Masse | LUCKY SLOTS | Nagelfeld, sieben Schlitze FAST, SLOW, OUT | Aus `WRONG DOOR`, Glück, Pech | 9,5 s |
| Masse | MOGULS | Buckelpisten, Überholen in der Luft (für 24 Murmeln) | viele Platzwechsel | 12,8 s |
| Masse | THE PRESS | drei Stempel senken sich | Bremse | 10,6 s |
| Masse | POPCORN | Bodenplatten schnellen hoch | Gewimmel | 9,7 s |
| Masse | COIN PUSHER | Schieber räumt das Regal | Aus `PUSHED OFF` | 10,8 s |
| Masse | WRECKING BALL | Abrissbirne durch ein Nagelfeld | Aus `KNOCKED OUT` | 10,9 s |
| Masse | KICKBACKS | Schläger am Trichter schlagen zurück | Pech | 9,4 s |
| Heber, Flug | FERRIS WHEEL | Riesenrad mit Gondeln: normal, Falltür, Trampolin, Gold | Glück `GOLD CAR`, Pech `TRAPDOOR` | 12,8 s |
| Heber, Flug | ESCAPEMENT | Doppeltrichter, Klappen im Wechsel (tick, tack) | Takt | 10,1 s |
| Heber, Flug | STAIR LIFT | Stufen heben und senken sich | Takt | 11,3 s |
| Heber, Flug | CANNON | Kolben schießt zwei bis drei auf einmal | Glück `BULLSEYE`, Pech `SHORT SHOT` | 12,2 s |
| Heber, Flug | HALFPIPE | über die Kante oder durch die Klappe auf den Umweg | Glück `OVER THE TOP`, Pech `DROPPED` | 12,9 s |
| Heber, Flug | GEYSERS | Düsen stoßen auf die obere Bahn | Glück `GEYSER RIDE` | 11,8 s |
| Heber, Flug | BLACK HOLE | Strudel mit Sog zur Mitte | Aus `LOST IN SPACE` | 9,5 s |
| Heber, Flug | GOLDEN TOOTH | goldene Zähne werfen nach vorn | Glück `GOLDEN TOOTH` | 12,1 s |
| Greifer | THE CLAW | Greifarm wirft in die Preiskiste | Aus `GRABBED BY THE CLAW` | 13,0 s |
| Greifer | UFO | Lichtkegel zieht nach oben weg | Aus `ABDUCTED` | 8,7 s |
| Greifer | VACUUM | Staubsauger mit Schlauch | Aus `VACUUMED` | 12,8 s |
| Greifer | THE CHEST | Truhe schnappt zu | Aus `EATEN BY THE CHEST` | 13,0 s |
| Greifer | THE FROG | Frosch fängt mit der Zunge | Aus `CAUGHT BY THE FROG` | 13,1 s |
| Greifer | HELPING HAND | goldener Kran hebt nach vorn | Glück `HELPING HAND` | 13,0 s |
| Greifer | CABLE HOOKS | Haken am Seil, manche lassen los | Glück `HOOKED`, Pech `LET GO!` | 12,7 s |
| Greifer | TUBE MAIL | Glasrohre: Abkürzung, Schleife oder zurück | Glück `EXPRESS`, Pech `LOOP`, `RETURN TO SENDER` | 13,5 s |
| Greifer | SNAKES & LADDERS | Leitern tragen vor, Schlangen zurück | Glück `LADDER`, Pech `SNAKE` | 12,1 s |
| Ereignis | BUCKET LINE | zwei Kippeimer mit Riegel | Takt | 14,9 s |
| Ereignis | PRESSURE PLATE | Druckplatte öffnet eine Klappe für die anderen | Ereignis `OPEN SESAME!` | 15,4 s |
| Ereignis | TOASTER | vier Schlitze werfen die Murmeln hoch | Flug | 10,6 s |
| Ereignis | CATAPULT | Löffel wirft über den Burggraben | Aus `INTO THE MOAT`, Glück `LAUNCHED` | 16,7 s |
| Ereignis | HOURGLASS | Sanduhr dreht sich | Takt | 8,5 s |
| Ereignis | ROULETTE | Rad mit roter Grube und grünem Schnellfach | Aus `RED POCKET`, Glück `GREEN POCKET` | 8,5 s |
| Ereignis | MUSICAL CUPS | Wippe mit Mulden, die Musik stoppt | Aus `NO CUP`, Ereignis `MUSIC STOPS!` | 13,2 s |
| Ereignis | REVERSE! | Zahnräder laufen kurz rückwärts | Ereignis `REVERSE!` | 11,2 s |
| Ereignis | GOLD RUSH! | goldene Klappe öffnet zu unbekannter Zeit | Ereignis und Glück `GOLD RUSH!` | 16,3 s |
| Siebe | THIN ICE | Eisplatten brechen unter Last | Aus `THE ICE BROKE` | 15,9 s |
| Siebe | SORTER | Stößel schieben in REJECTED-Kisten | Aus `REJECTED` | 17,7 s |
| Siebe | CROSSING | ein Zug kreuzt den Schacht | Aus `HIT BY THE TRAIN`, Pech `DERAILED` | 13,0 s |
| Siebe | DRAWBRIDGE | Zugbrücke schnellt hoch | Aus `INTO THE MOAT` | 12,7 s |
| Siebe | FREEZE RAY | Strahler friert ein, der Eisblock bleibt liegen | Aus `FROZEN SOLID` | 8,4 s |
| Siebe | SUDDEN DROP | Hängebrücke stürzt hinter der Ersten ein | Aus `TOO FAR BEHIND` | 16,4 s |
| Siebe | RED BOX | rote Kiste öffnet unter der Letzten | Aus `LAST PLACE` | 14,9 s |

### 2.5 Probe-Türme

Je Charge ein Turm mit vier Teilen und dem Finale aus TRAP TOWER. Sie zeigen, dass die Teile zusammenpassen, sind
aber **noch keine Shorts**: 42 bis 67 s lang, kein Casting, Finale geliehen, in der Liste „in Arbeit“.

| Turm | Teile | Welt | Länge |
|---|---|---|---|
| ZONE TOWER | CARAMEL, SPEED STRIP, MOON ZONE, BLOWER | Unterwasser-Riff | 41,9 s |
| FUNFAIR TOWER | MOGULS, LUCKY SLOTS, THE PRESS, WRECKING BALL | Lebkuchen-Bäckerei | 51,4 s |
| SKY TOWER | BLACK HOLE, CANNON, FERRIS WHEEL, GEYSERS | Winterwunderland | 55,3 s |
| GRABBER TOWER | SNAKES & LADDERS, THE CLAW, TUBE MAIL, THE FROG | Märchenwald | 60,6 s |
| EVENT TOWER | BUCKET LINE, CATAPULT, PRESSURE PLATE, ROULETTE | Spielzeug | 67,4 s |
| SIEVE TOWER | THIN ICE, CROSSING, RED BOX, FREEZE RAY | Winterwunderland | 63,0 s |

### 2.6 Was für Shorts noch fehlt

| Lücke | Folge | Abhilfe |
|---|---|---|
| Kein Sprint-Turm aus den neuen Teilen | Nur zwei Türme für alle Shorts; Wiederholung droht | Baukasten S1 (Abschnitt 4) |
| Eigene Klänge für alle neuen Teile und Ereignisse | Kuckuck, Zug, Eis, Ufo und Co. sind stumm | Abschnitt 5, Vorschlag T1 |
| Shorts leiser als üblich | Wirken im Feed leiser als die Nachbarvideos | Abschnitt 5, Vorschlag T4 |
| Eigenes Finale | Alle Türme leihen das Finale; es macht das Casting knapp | im Baukasten je Welt ein Finale-Gesicht; später eigene Finale-Arten (Bauplan 9.2) |
| TOY TOWER ohne Kader | Murmeln heißen nach Farben, nicht nach dem Kader | beim Baukasten auf `league24` umstellen |
| Jäger (T7) und andere Rennformen | ESCAPE, ONE BY ONE, LAST MARBLE STANDING fehlen | Welle 5 des Bauplans; Shorts 15 bis 17 hier |
| Folgen-Datei, ein Befehl je Folge | Jeder Short braucht noch Handarbeit (Casting, Vorlage, Texte) | Bauplan B18, B19 |

## 3 · Regeln für die Auswahl

Aus dem Masterplan (5.2), den [Leitlinien für Shorts](SHORTS_LEITLINIEN.md) und dem Bauplan (Abschnitt 2):

- Rund 35 bis 42 s, 9:16, **60 fps**, kein Rahmen. Im ersten Bild fallen die Murmeln schon, dazu eine Frage.
- Zwei Shorts hintereinander haben nie dieselbe Welt. Derselbe Turm höchstens jedes dritte Mal.
- Jeder Short bringt etwas, das es in den letzten sechs nicht gab (Teil, Welt oder Rennform).
- Mindestens drei Arten auszuscheiden, zwei Glück, zwei Pech, ein Ereignis. Wo drei Teile das nicht schaffen, bekommt
  der Turm ein kleines Zusatzteil (goldener Zahn, Kaugummi-Klecks, rote Kiste), geprüft mit `knockout-variety.mjs`.
- Seeds aus dem Casting: knappe Entscheidung im Finale, mindestens ein großes Glück, wenn möglich eine Rückkehr.

## 4 · Vorschläge für die nächsten 20 Shorts

### 4.1 Baukasten für Sprint-Türme (Paket S1)

Ein Sprint-Turm ist künftig **eine Zeile**: drei Teile aus der Galerie, Finale, Welt, Kader, Frage im ersten Bild.
Er wird wie ein Probe-Turm zusammengesteckt, aber als fertiges Level angemeldet (nicht „in Arbeit“). Teile über 11 s
bekommen im Turm eine kurze Fassung. Je Turm: 100 Läufe messen, Vielfalts-Prüfung, Casting, 20-Sekunden-Probe.
Aufwand grob ein halber Tag je Turm; drei Türme passen in ein Paket.

### 4.2 Die Liste

**Block A · sofort (nur Casting und Export):**

| Nr. | Turm | Welt | Frage im ersten Bild | Neu darin |
|---|---|---|---|---|
| 1 | TOY TOWER | Lebkuchen-Bäckerei | `WHO ESCAPES THE BAKERY?` | Welt |
| 2 | CLOCK TOWER | Unterwasser-Riff | `WHO SURVIVES THE REEF?` | Welt |
| 3 | TOY TOWER | Märchenwald | `WHO GETS OUT OF THE WOODS?` | Welt |

Block A überbrückt die Zeit, bis die neuen Türme fertig sind. Er erfüllt die Premieren-Regel nur mit der Welt.

**Block B · neue Sprint-Türme aus fertigen Teilen (Baukasten S1):**

| Nr. | Turm (Arbeitsname) | Welt | Teile, dann Finale | Aus | Glück, Pech, Ereignis | Frage im ersten Bild |
|---|---|---|---|---|---|---|
| 4 | **ICE TOWER** | Winterwunderland | SPEED STRIP, FREEZE RAY, THIN ICE (kurz) | `FROZEN SOLID`, `THE ICE BROKE`, `TOO SLOW` | `SPEED STRIP`, `DETOUR` | `DON'T GET FROZEN!` |
| 5 | **CUPCAKE TOWER** | Lebkuchen-Bäckerei | CARAMEL, ROULETTE, MUSICAL CUPS | `RED POCKET`, `NO CUP`, `TOO SLOW` | `GREEN POCKET`, `STICKY`, `MUSIC STOPS!` | `WHEN THE MUSIC STOPS …` |
| 6 | **PRIZE TOWER** | Spielzeug | LUCKY SLOTS, THE CLAW (kurz), CROSSING (kurz) | `WRONG DOOR`, `GRABBED BY THE CLAW`, `HIT BY THE TRAIN` | FAST- und SLOW-Schlitz, `DERAILED` | `THE CLAW PICKS ONE` |
| 7 | **COUNTDOWN** (Sonderfolge zum Jahreswechsel) | Uhrwerk | REVERSE!, WRECKING BALL, PENDULUMS aus CLOCK TOWER, Finale STRIKE TWELVE mit Feuerwerk statt Konfetti | `KNOCKED OUT`, `FELL`, `SNATCHED BY THE CUCKOO` | `SECOND CHANCE`, `BOUNCED BACK`, `REVERSE!`, `MYSTERY BOX!` | `WHO STRIKES TWELVE FIRST?` |
| 8 | **REEF TOWER** | Unterwasser-Riff | GEYSERS, THE CHEST (kurz), BLACK HOLE als Strudel (`DOWN THE DRAIN`) | `EATEN BY THE CHEST`, `DOWN THE DRAIN`, `TOO SLOW` | `GEYSER RIDE`, Strudel | `DON'T FEED THE CHEST!` |
| 9 | **FAIRYTALE TOWER** | Märchenwald | SNAKES & LADDERS, THE FROG (kurz), DRAWBRIDGE | `CAUGHT BY THE FROG`, `INTO THE MOAT`, `TOO SLOW` | `LADDER`, `SNAKE` | `THE FROG IS HUNGRY` |
| 10 | **CANDY TOWER** | Süßigkeiten | MOGULS, GOLD RUSH! (kurz), COIN PUSHER | `PUSHED OFF`, `TOO SLOW`, dazu rote Kiste `LAST PLACE` | `GOLD RUSH!`, Kaugummi-Klecks | `GOLD RUSH! WHO GETS IT?` |
| 11 | **COZY TOWER** | Kaminzimmer | TUBE MAIL (kurz), VACUUM (kurz), POPCORN | `VACUUMED`, `TOO SLOW`, dazu rote Kiste `LAST PLACE` | `EXPRESS`, `RETURN TO SENDER`, `LOOP` | `THE VACUUM IS HUNGRY` |
| 12 | **SNOWBALL TOWER** | Winterwunderland | CATAPULT (kurz, Graben als Eiswasser), HALFPIPE (kurz), SUDDEN DROP (kurz) | `INTO THE MOAT`, `TOO FAR BEHIND`, `TOO SLOW` | `LAUNCHED`, `OVER THE TOP`, `DROPPED` | `THE BRIDGE IS FALLING!` |

**Block C · mit etwas Neubau:**

| Nr. | Short | Was neu gebaut wird | Idee |
|---|---|---|---|
| 13 | **SPACE TOWER** | neue Welt Raumstation (zuerst Vorschau in zwei Fassungen) | UFO, MOON ZONE, BLACK HOLE (`LOST IN SPACE`), CANNON. Frage `ABDUCTED!` |
| 14 | **FACTORY TOWER** | neue Welt Fabrik | THE PRESS, SORTER (`REJECTED`), CABLE HOOKS, HELPING HAND. Zugleich der Sprint-Turm zu Spieltag 2 im Masterplan |
| 15 | **ONE BY ONE** | Rennform F2 in der Short-Fassung: 8 Murmeln, 5 kurze Ein-Bild-Etappen, jede kostet genau eine, Karte `8th · COMET` | Sehr klar für den Feed: jede Etappe eine kleine Frage |
| 16 | **LAST MARBLE STANDING** | Rennform F4: eine Arena (kippende Eisscholle) und die Wertung „Überleben“ | Kein Ziel; die Letzte auf der Scholle gewinnt |
| 17 | **RISING TIDE** | Jäger T7 als steigendes Wasser im Riff (Text `CAUGHT BY THE FLOOD` gibt es schon) | Zickzack nach oben, das Wasser steigt hinterher |
| 18 | **MUSIC TOWER** | neue Etappe N12 MUSIC STAIRS: jede Stufe spielt beim Aufprall einen Ton | Das Feld spielt eine Melodie; stark für den Ton (Abschnitt 5) |
| 19 | **HAUNTED TOWER** | neue Welt Spukhaus mit Gespenst (`SPOOKED`) und Gemälde-Gang | THE CHEST als Truhe, Fledermaus als Bewohner |
| 20 | **ALL-STAR TOWER** | Startfeld aus den Siegern der bisherigen Shorts (braucht die Folgen-Datei B18 oder eine Liste) | Wiedersehen mit bekannten Murmeln; Grund wiederzukommen |

**Reihenfolge:** wie die Nummern. Die Welten wechseln dabei immer. Die Winter- und Bäckerei-Türme passen in den
Dezember, COUNTDOWN gehört auf den Jahreswechsel. Block B braucht zuerst den Baukasten S1; bis dahin trägt Block A.
**Ersetzt am 08.12.** durch die Staffeln im [Fahrplan](LIGA_SHORTS_FAHRPLAN_2026-12-08.md), Abschnitt 6.

### 4.3 Erster Sprint-Turm: LUCKY TOWER (07.12.)

Wunsch des Nutzers am Abend des 07.12.: ein Short aus den neuen Teilen, der heute ohne Umbau fertig wird und sich von
den bisherigen klar abhebt. Dafür kommen nur Teile unter 11 s infrage; sie brauchen keine kurze Fassung.

**Vergleich vorab** (je 100 Läufe, reine Simulation, Turm wie unten, Schleusen 24 → 14 → 10 → 7 → 1):

| Turm | Teile | Welt | Länge Median | sichtbare Aus je Rennen | vollständig |
|---|---|---|---|---|---|
| **LUCKY TOWER** | LUCKY SLOTS, ROULETTE, FREEZE RAY | Bäckerei | 37,3 s | 5,2 (`WRONG DOOR`, `RED POCKET`, `FROZEN SOLID`) | 5 |
| BALL TOWER | CARAMEL, WRECKING BALL, FREEZE RAY | Bäckerei | 36,7 s | 3,7 | 7 |
| BAKERY TOWER | CARAMEL, ROULETTE, FREEZE RAY | Bäckerei | 35,4 s | 3,0 | 6 |
| BAKERY TOWER 2 | ROULETTE, CARAMEL, FREEZE RAY | Bäckerei | 35,6 s | 3,4 | 5; 13 Läufe mit Anstoß |
| REEF TOWER | CARAMEL, BLACK HOLE, FREEZE RAY | Riff | 35,1 s | 3,2 | 2 |

Gewählt: LUCKY TOWER. Jede Etappe hat ihren eigenen sichtbaren Grund fürs Aus, und die Gefahr (OUT-Schlitze) ist
schon im ersten Bild zu sehen. Die Werte der Vergleichsläufe gelten nur für die Probe-Fassung; der angemeldete Turm
rechnet mit seinem eigenen Namen und hat deshalb andere Rennen je Seed.

**Bau:** `src/scenarios/knockout/levels/sprint.js` mit `sprint(id, title, ids, { look, words, hook, menu, h })`. Ein
Sprint-Turm übernimmt Kader, Anzeige und Gags von CLOCK TOWER und das Finale aus TRAP TOWER. LUCKY TOWER: Welt
`bakeryHoch`, Comic-Wörter `YUM`, `CRUNCH`, `POP`, `BONK` (nur Bild).

**Casting** (`node scripts/knockout-casting.mjs --level luckytower --from 1 --to 200`): 7 von 200 vollständig, Länge
Median 37 s, kürzeste 33,8 s, ohne Anstoß 195 von 200, keine Invariante verletzt. Beste Seeds 18, 75, 156 (je rund
0,15 s im Ziel), dazu 27, 100, 104, 107. **Gewählt: Seed 18** (37,5 s, 0,15 s im Ziel, knappster Schnitt 0,40
Murmelbreiten). Je zwei Aus am Schlitz, am Roulette und am Strahl; FAST- und SLOW-Schlitze, einmal `GREEN POCKET`.

**Export:** 9:16, 1080 × 1920, 60 fps, mit Vorspann, Welt `bakery`: 38,05 s, 2283 Bilder, Prüfung OK. Ton
−21,2 LUFS (fester Pegel), also weiter leiser als üblich (Abschnitt 5). Die drei Teile haben noch keinen eigenen Klang.

**Prüfung:** `node --test test/knockout-liga.test.mjs` grün (neuer Test: Etappen, Schleusen, Kader, Seed 18 mit
Siegerin und den sechs Aus wie im Short); `npm run golden` identisch mit der Referenz. Alte Level bleiben unberührt;
die neue Datei meldet nur ein Level an.

**Folgen für die Liste:** ROULETTE und LUCKY SLOTS sind damit schon gezeigt. CUPCAKE TOWER (Nr. 5) und PRIZE TOWER
(Nr. 6) brauchen beim Bau je ein anderes Teil an ihrer Stelle, damit jeder Short ein neues Teil zeigt.

## 5 · Ton: Stand und Vorschläge

### 5.1 Stand

- Feste, weiche Mischung (`marbleworks-soft-v1`). Aufprall auf Holz, Glas, Stifte, Bumper und Weichen mit den
  weichen Marble-Works-Klängen. Im Programm erzeugt: Aus („Plopp“), Ziel (Glockenton, je Platz tiefer), Sieg
  (Fanfare), Fallen zu, Podest, Trampolin („Boing“).
- Höchstens drei Aufprallklänge je Rechenschritt, Mindestabstand je Klang. Das hält es ruhig.
- **Die 46 neuen Teile und alle Liga-Ereignisse haben keinen eigenen Klang.** Kuckuck, Greifarm, Ufo, Zug, brechendes
  Eis, Gefrierstrahl, Leuchttafel, Rückkehr und Kiste sind stumm; man hört nur den Aufprall und das allgemeine Plopp.
- Alle Welten klingen gleich (Holz und Glas), auch Schnee, Lebkuchen und Koralle.
- Keine Musik und kein Grundgeräusch. Der Export kann aber schon eine Klangschleife unter den Ton mischen (bisher für
  das Wasser in Pyramid und den Wind in Scrap Wars, `lib/audio-background.mjs`). Darauf lassen sich Musik und
  Grundgeräusch aufbauen.
- **Gemessen am 07.12.:** ein aktueller Export von CLOCK TOWER −23,1 LUFS, TOY TOWER −22,0 LUFS (ganzes Video). YouTube
  dreht lautere Videos auf rund −14 LUFS herunter, leisere nach allem, was bekannt ist, aber nicht herauf. Unsere
  Shorts laufen im Feed also etwa 8 bis 9 dB leiser als laute Nachbarn. Prüfen lässt sich das auf YouTube mit
  „Statistiken für Interessierte“ (Wert „content loudness“).

### 5.2 Vorschläge, nach Wirkung je Aufwand

| Nr. | Vorschlag | Was man hört | Aufwand |
|---|---|---|---|
| **T1** | **Eigene Klänge für Ereignisse und Aus-Arten** | Kuckuck: zwei weiche Rufe. Greifarm und Haken: kurzes Surren, dann Klack. Ufo: weiches „Wuuu“ nach oben. Staubsauger: kurzes Saugen. Truhe: Deckel klappt. Frosch: „Blubb“. Zug: Pfeife und leises Rattern. Eis: weiches Knacken, nicht klirrend. Gefrierstrahl: Zischen mit Glitzer. Leuchttafel: „Ding-dong“ vor dem Ereignis. GOLD RUSH: Münzen-Glitzern. SECOND CHANCE: Tür knarrt, kurzes „Ta-da“. Kanone und Katapult: dumpfes „Plopp“ und „Wusch“. Geysir: Zischen. Toaster: „Pling“. | mittel; im Programm erzeugt wie Fanfare und Boing, oder CC0 aus den lokalen Kenney-Paketen |
| **T2** | **Klangfarbe je Welt** (Designbuch 6.7) | Winter: weiches, hohes „Tick“, Schnee dumpf. Bäckerei: dumpfes „Pock“. Riff: gedämpft mit einer kleinen Blase. Wald: Holz. | klein; dieselben Klänge, je Welt anders gestimmt und gefiltert |
| **T3** | **Spannung im Ton** | Leises Ticken bei `HURRY UP!`, kurzer Trommelwirbel, wenn nur noch zwei im Finale sind, Fanfare und Konfetti-Plopp beim Sieg, dann ein kurzer Ausklang statt eines harten Endes. | klein |
| **T4** | **Lautheit anheben, ohne härter zu klingen** | Ziel um −16 bis −14 LUFS. Nicht die Aufprallklänge hochdrehen (das klang in Marble XL klirrend), sondern die Lücke mit Musik oder Grundgeräusch füllen (T5, T6). | klein, aber nur zusammen mit T5 oder T6 |
| **T5** | **Leises Grundgeräusch je Welt** | Winter: Wind und ferne Glöckchen. Riff: Blubbern. Wald: Vögel. Bäckerei: Ofenknistern. Uhrwerk: leises Ticken. | klein; Schleife wie Wasser und Wind |
| **T6** | **Musik** | siehe Abschnitt 6 | mittel |
| **T7** | **Hörbare Vorschau im Simulator** (R10) | Ton schon in der Vorschau hören, nicht erst im Export | mittel; macht jede Abnahme leichter |

## 6 · Musik: ja oder nein?

**Empfehlung: ja, als Test, mit eigener Musik.**

Dafür:

- Musik gibt Tempo und Spannung. Sie macht das Ende hörbar (Fanfare statt Abbruch) und überdeckt, dass sich
  Aufprallklänge wiederholen.
- Sie schließt die Lücke in der Lautheit (5.1), ohne die Aufprallklänge härter zu machen.
- Andere Murmel-Kanäle haben meist Musik unter dem Rennen. Ein Short ganz ohne Musik wirkt im Feed leicht leer.

Dagegen:

- **Rechte:** Gekaufte oder „lizenzfreie“ Musik kann trotzdem Ansprüche über Content ID auslösen. Dann geht das Geld
  aus dem Video an andere, oder das Video wird gesperrt.
- Zu laute Musik überdeckt das, was die Rennen ausmacht: das Klackern und die kleinen Klänge der Teile.
- Dieselbe Melodie in jedem Short nutzt sich ab.

**Wie es gehen soll:**

1. **Eigene Musik, im Programm erzeugt**, so wie heute schon Fanfare, Glockenton und Boing. Keine fremden Rechte,
   kein Content-ID-Risiko, und reproduzierbar wie das Bild.
2. Eine kurze, fröhliche Schleife von etwa 8 Takten. Je Welt ein eigenes Instrument: Winter Glockenspiel, Bäckerei
   Marimba, Riff weiche Flächen und Blubbern, Wald Flöte und Zupfen, Uhrwerk Pizzicato im Takt der Uhr.
3. Die Musik folgt dem Rennen: in der letzten Etappe eine Stimme mehr oder etwas schneller, beim Sieg Stopp und Fanfare.
4. **Leise:** Startwert etwa 10 dB unter den Klängen der Teile. Ein eigener Schieber „Musik“ im Ton-Bereich; 0 schaltet
   sie ab. So bleibt jeder alte Export gleich.
5. **Zuerst eine Hörprobe:** derselbe 20-Sekunden-Ausschnitt dreimal, ohne Musik, mit leiser und mit etwas lauterer
   Musik. Das Hörurteil liegt beim Nutzer.
6. **Danach ein fairer Test** (Masterplan E10): einige Shorts mit, einige ohne Musik, sonst gleich gemacht, und den
   Anteil „angesehen statt weggewischt“ nach 48 Stunden und nach 7 Tagen vergleichen.

Kurzer Weg zum Ausprobieren ohne Bau: ein Titel aus der YouTube-Audiomediathek beim Export darunterlegen. Dabei die
Bedingungen je Titel prüfen; manche verlangen eine Namensnennung in der Beschreibung. Auf Dauer ist eigene Musik
sicherer.

## 7 · Vorgeschlagene Pakete

**Ersetzt am 08.12.** durch die Pakete P0 bis P7 im [Fahrplan](LIGA_SHORTS_FAHRPLAN_2026-12-08.md), Abschnitt 10.
Die Tabelle bleibt als Stand vom 07.12. stehen.

| Paket | Inhalt | Fertig, wenn |
|---|---|---|
| **S1** | Baukasten für Sprint-Türme; TOY TOWER auf den Kader; die ersten drei Türme (ICE, CUPCAKE, PRIZE) gemessen, gecastet, je eine 20-Sekunden-Probe | Drei neue Shorts lassen sich exportieren |
| **S2** | Klänge T1 bis T3 und T5 als Hörprobe, nur über den Ton-Eintrag, das Bild bleibt gleich | Nutzer hat die Hörprobe abgenommen |
| **S3** | Musik als Probe (Abschnitt 6, Schritte 1 bis 5); Lautheit nach T4 | Nutzer hat gewählt: Musik ja oder nein, wie laut |
| **S4** | Türme 7 bis 12, COUNTDOWN rechtzeitig vor dem Jahreswechsel | sechs weitere Shorts exportierbar |
| **S5** | Block C nach Wahl des Nutzers | je Short eigener Abschnitt im Bauplan |

Alle Pakete halten die Regeln aus [AGENTS.md](../AGENTS.md): alte Level bleiben bitgleich, Ton und Musik ändern nur den
Ton-Eintrag und den Export, keine Exporte über 20 Sekunden ohne Auftrag.

## 8 · Offene Fragen an den Nutzer

1. Reihenfolge und Auswahl der 20 Shorts so, oder andere Schwerpunkte?
2. Musik: eigene Musik als Probe bauen (Empfehlung), Mediathek-Titel testen oder ohne Musik bleiben?
3. Lautheit: auf rund −14 bis −16 LUFS anheben (mit Musik oder Grundgeräusch), oder so leise lassen?
4. COUNTDOWN zum Jahreswechsel: ja?

## 9 · Grundlage dieser Liste

- Git-Verlauf von `main` vom 04.12. bis 07.12.2026 (32 Commits, Pull Requests 67 bis 76).
- Berichte: [CLOCK TOWER](LIGA_CLOCK_TOWER_2026-12-04.md), [Kids](MARBLE_KNOCKOUT_KIDS_2026-12-04.md),
  [Welle 1](LIGA_WELLE1_2026-12-05.md), [Welle 2](LIGA_WELLE2_2026-12-05.md),
  [Themenwelten](LIGA_THEMENWELTEN_2026-12-06.md).
- Ton-Einträge in `src/scenarios/knockout.js` (`AUDIO_EVENTS`), Hintergrund-Schleife in `lib/audio-background.mjs`.
- Lautheit gemessen mit `ffmpeg -af ebur128` an zwei lokalen Short-Exporten (Dateien liegen nur unter `output/`).
