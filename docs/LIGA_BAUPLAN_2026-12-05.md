# Bauplan der Murmel-Liga: Vielfalt-Katalog und Arbeitsauftrag

**Stand:** 05.12.2026. **Status:** Entwurf zur Abnahme durch den Nutzer. Gebaut ist davon noch nichts.

**Anlass (Worte des Nutzers, 05.12.2026):** „unterhaltsame, abwechslungsreiche Videos … mit diesen Rennen in
verschiedenen Varianten … ein recht breites Portfolio an Dingen, also Events, Gefahren, lustigen Aktionen und
verschiedenen Map-Designs, dass man konstant tolle, neue, abwechslungsreiche Videos rauspumpen kann“. Und: „ich habe
das Gefühl, du siehst das immer nur sehr spartanisch“. Der erste Entwurf CLOCK TOWER hatte genau dieses Problem: drei
Bauteile, zwei Arten auszuscheiden, kein Glück, kein Pech, kein Gag.

Dieser Plan ist der **Einstieg für jeden, der an der Liga baut**, auch für einen neuen Chat ohne Vorwissen. Er sagt,
**was** es alles geben soll (Katalog, Abschnitt 3 bis 11), **wie viel davon in jedes Video muss** (Abschnitt 2),
**welche Grundbausteine** das möglich machen (Abschnitt 12) und **in welcher Reihenfolge** gebaut wird (Abschnitt 13).

## 0 · Wo was steht, und der Stand

| Frage | Steht in |
|---|---|
| Warum Murmel-Liga, Format, Kader, Technik-Entscheidung | [Masterplan](MASTERPLAN_2026-12-04.md) |
| Regeln für Tempo, Optik, Ton, Augen, Kamera; die Mechanismen N1 bis N19; die sieben Strecken der Saison | [Designbuch](LIGA_DESIGNBUCH_2026-12-04.md) |
| Katalog für Vielfalt, Grundbausteine, Pakete und Reihenfolge | **dieser Plan** |
| Arbeitsregeln (Git, Tests, Export, Reproduzierbarkeit) | [AGENTS.md](../AGENTS.md) |
| Aufbau des Simulators, Checkliste | [ARCHITEKTUR.md](ARCHITEKTUR.md) |
| Erster Entwurf CLOCK TOWER, Messwerte, zwei Fehler und ihre Ursache | [Bericht CLOCK TOWER](LIGA_CLOCK_TOWER_2026-12-04.md) |
| Welle 1 (Musterstück): was gebaut ist, Messwerte, Abweichungen, Fragen für Stopp 1 | [Bericht Welle 1](LIGA_WELLE1_2026-12-05.md) |
| Welle 2 (Teile-Galerie): Teile, Messwerte je Teil, Probe-Türme, Grenzen | [Bericht Welle 2](LIGA_WELLE2_2026-12-05.md) |
| Was für Shorts schon geht, die nächsten 20 Shorts, Ton und Musik | [Vorschlag Shorts](LIGA_SHORTS_2026-12-07.md) |
| Shorts: Reihenfolge, Pakete P0 bis P7, Abnahme-Liste, Arbeit je Short | [Fahrplan Shorts](LIGA_SHORTS_FAHRPLAN_2026-12-08.md) |
| Shorts, Paket P0: neue Vorlage (Regelzeile, Vorschau, Tempo), Messwerte, Grenzen | [Bericht Vorlage](LIGA_SHORTS_VORLAGE_2026-12-08.md) |
| Shorts, Paket P1: Klänge zu Meldungen, Grundgeräusch je Welt, Lautheit, Grenzen | [Bericht Ton](LIGA_SHORTS_TON_2026-12-08.md) |
| Jagd-Rennen (Rennform ESCAPE, Paket B29): drei Jäger, Jagd-Regel, Strecke, Pakete J0 bis J8 | [Jagd-Plan](LIGA_JAGD_PLAN_2026-12-12.md) |

Dieser Plan wiederholt das Designbuch nicht. Wo er ihm widerspricht, gilt dieser Plan; die Stellen sind in
Abschnitt 15 genannt.

**Stand der Pakete** (Erledigt / Läuft / Offen; wird im selben Pull Request wie das Paket nachgezogen):

| Welle | Pakete | Stand |
|---|---|---|
| 0 · Übergabe | B0 | **Erledigt** (05.12.2026) |
| 1 · Musterstück CLOCK TOWER | B1 bis B9 | **Erledigt** (05.12.2026): gebaut, gemessen und an Stopp 1 abgenommen (Texte A, Gefängnis B, Teile B, Dichte, Gags, Kaugummi und Tempo in Ordnung). Offene Reste (Klänge, goldener Zahn, eigenes Finale) stehen in der ROADMAP. Messwerte, Abweichungen von den Startwerten und Grenzen: [Bericht Welle 1](LIGA_WELLE1_2026-12-05.md) |
| 2 · Baukasten verbreitern | B10 bis B16 | **Läuft**: Bündel 1 gebaut und gemessen (05.12.2026): B10 Zonen mit sechs Teilen, B11 Charge A mit sieben Teilen, B15 Charge E mit acht Teilen (Riesenrad mit Gondel-Arten, GOLDEN TOOTH als Rest aus Welle 1), je Charge ein Probe-Turm; am 06.12. nach `main` zusammengeführt. Bündel 2 gebaut und gemessen (07.12.2026): B12 Charge B mit neun Greifer-Teilen, B13 Charge C mit neun Ereignis-Teilen, B14 Charge D mit sieben neuen Sieben, je Charge ein Probe-Turm; nach den Geschmacksfragen nachjustiert und am 07.12. nach `main` zusammengeführt. B16 nur nach Bedarf. [Bericht Welle 2](LIGA_WELLE2_2026-12-05.md) |
| 3 · Anzeige und Fließband | B17 bis B20 | Offen |
| 4 · Strecken und Welten | B21 bis B27 | Offen |
| 5 · Rennformen | B28 bis B32 | Offen; B29 läuft seit 12.12.2026 im [Jagd-Plan](LIGA_JAGD_PLAN_2026-12-12.md) (J0 Vorschau erledigt) |

## 1 · Das Ziel in einem Bild

Ein Video ist kein einzelnes Level, sondern eine **Mischung aus sieben Schubladen**:

```
Video = Rennform × Grundriss × Welt × Etappen × Arten auszuscheiden × Glück/Pech/Gags × Finale
```

| Schublade | Heute im Simulator | Ziel im Katalog | Abschnitt |
|---|---|---|---|
| Rennformen | 1 (Schleusen-Rennen) | 8 | 9 |
| Grundrisse | 2 (Turm, Kaskade) | 9 | 10 |
| Welten | 4 (Holz, Kaminzimmer, Spielzeug, Uhrwerk) | 18 | 11 |
| Etappen (Mechanismen) | rund 20 vorhanden, 3 neu | dazu N1 bis N44 | 7 |
| Arten auszuscheiden | 2 (zu spät, Sturz) | 28 in sieben Familien | 3 |
| Glück | 0 | 14 | 4 |
| Pech (ohne Aus) | 0 | 14 | 5 |
| Gags | 1 (`BOING`) | 18 | 6 |
| Streckenereignisse | 1 (`TRAPS CLOSED`) | 10 | 8 |
| Finale-Arten | 3 | 8 | 9.2 |

**Wichtig gegen Ausufern:** Der Katalog ist ein **Vorrat**, keine Liste, die erst fertig sein muss. Gebaut wird in
Chargen (Abschnitt 13), und jedes Teil hat eine Stufe:

- **Stufe 1:** vor dem ersten Spieltag.
- **Stufe 2:** im Lauf der Saison 1, jeweils mit der Strecke, die es braucht.
- **Stufe 3:** Vorrat; wird gezogen, wenn eine Folge etwas Neues braucht.

Die Vielfalt kommt vor allem aus **wenigen Grundbausteinen mit vielen Gesichtern** (Abschnitt 12). Ein Greifer ist
einmal gebaut und tritt dann als Kuckuck, Greifarm, Ufo, Staubsauger, Frosch und Gespenst auf.

## 2 · Die Vielfalts-Pflicht: wie viel in jedes Video muss

Das ist die neue harte Regel. Sie gilt neben den Tempo-Werten aus dem Designbuch (Abschnitt 2.3 und 9).

| Pflicht | Short (4 Etappen) | Langvideo (12 Etappen) |
|---|---|---|
| Verschiedene Arten auszuscheiden, die in diesem Rennen **wirklich vorkommen** | mindestens 3 | mindestens 6 |
| Glücks-Stellen auf der Strecke | mindestens 2 | mindestens 5 |
| Pech-Stellen (ohne Aus) | mindestens 2 | mindestens 5 |
| Gag im Bild | in jeder Etappe einer | in jeder Etappe einer |
| Streckenereignis mit Ansage | 1 | mindestens 2 |
| **Premiere:** ein Teil, das es in den letzten sechs Videos nicht gab | mindestens 1 | mindestens 3 |
| Etappe ohne Glück, Pech oder Gefahr | keine | keine |
| Ausgelöste Ereignisse je Rennen (Glück + Pech + besonderes Aus), Median über 100 Läufe | mindestens 6 | mindestens 20 |

Grenzen, damit es lesbar bleibt (aus dem Designbuch, gelten weiter): höchstens zwei Dinge zugleich im Bild; jede
Gefahr und jedes Glück kündigt sich an; nichts trifft immer dieselben; man sieht im Standbild, warum eine Murmel
Plätze verloren hat.

**Mischregeln über mehrere Videos:**

- Zwei Videos hintereinander haben nie dieselbe Welt, nie dasselbe Finale und höchstens zwei gleiche Etappen.
- Jede Art auszuscheiden kommt in höchstens der Hälfte der Videos eines Monats vor. Ausnahme: die Schleuse.
- Jede vierte Woche hat das lange Video eine andere Rennform als das Schleusen-Rennen (Abschnitt 9).
- Geprüft wird das mit einem Werkzeug, nicht nach Gefühl (Grundbaustein T8).

## 3 · Katalog A: Arten auszuscheiden

Sieben Familien. Innerhalb einer Familie ist die Technik dieselbe; nur Bild, Ton und Text wechseln. **Text im Video:**
immer der Name der Murmel und der Grund, zum Beispiel `TIGER · SNATCHED BY THE CUCKOO`.

| Nr. | Familie | Name | Was man sieht | Text im Video | Welt | Stufe |
|---|---|---|---|---|---|---|
| A1 | Knappheit | Schleuse | Wer zu spät kommt, rollt über den Deckel ins Aus. | `TOO SLOW` | alle | vorhanden |
| A2 | Knappheit | Rote Kiste | An einer Kontrolllinie klappt unter der **Letzten** eine rote Kiste auf. | `LAST PLACE` | alle | 1 |
| A3 | Knappheit | MUSICAL CUPS | Das Feld kreist in einer Schüssel. Beim Glockenschlag öffnet der Boden; sicher ist nur, wer in einem Becher sitzt. Ein Becher weniger als Murmeln. | `NO CUP FOR …` | Uhrwerk, Küche, Zirkus | 2 |
| A4 | Sturz | Loch ins Gefängnis | Sturz durch ein Loch, sichtbar gefangen. | `FELL` | alle | vorhanden |
| A5 | Sturz | Welt-Grube | Dieselbe Grube mit dem Gesicht der Welt: Burggraben, Abfluss mit Strudel, Lavasee, Schwarzes Loch, Müllcontainer, Bällebad. | `INTO THE MOAT`, `DOWN THE DRAIN`, `INTO THE LAVA`, `LOST IN SPACE`, `BINNED` | je Welt | 1 |
| A6 | Sturz | THIN ICE | Platte reißt unter der dritten Murmel (N2). | `THE ICE BROKE` | Polarnacht | 2 |
| A7 | Sturz | DRAWBRIDGE | Die Zugbrücke geht im Takt auf; wer drauf steht, rutscht in den Graben. | `INTO THE MOAT` | Burg | 2 |
| A8 | Sturz | REJECTED | Kolben schieben quer in die Ausschuss-Rinne (N7). | `REJECTED` | Fabrik | 2 |
| A9 | Sturz | KNOCKED OUT | Ein Boxhandschuh am Federarm schnellt aus der Wand und haut eine Murmel über die Kante. | `KNOCKED OUT` | Zirkus, Arcade, Spielzeug | 2 |
| A10 | Sturz | BLOWN AWAY | Gebläse halten das Feld über einer Lücke; wer beim Aussetzen drüber ist, fällt. | `BLOWN AWAY` | Fabrik, Raumstation | 3 |
| A11 | Sturz | SPUN OUT | Eine Schleuder dreht schnell; durch die falsche Lücke fliegt man hinaus. | `SPUN OUT` | Küche, Fabrik | 3 |
| A12 | Greifer | CUCKOO | Ein Türchen springt im Takt auf, der Kuckuck schnappt die Murmel davor, Tür zu. | `SNATCHED BY THE CUCKOO` | Uhrwerk | 1 |
| A13 | Greifer | THE CLAW | Ein Greifarm wie im Spielzeugautomaten fährt über das Feld, senkt sich, nimmt eine mit und lässt sie in die Preiskiste fallen. | `GRABBED BY THE CLAW` | Spielzeug, Arcade | 2 |
| A14 | Greifer | UFO | Ein kleines Ufo schwebt quer durchs Bild; der Lichtkegel hebt eine Murmel hoch. | `ABDUCTED` | Raumstation; als seltener Gast überall | 2 |
| A15 | Greifer | VACUUM | Ein Rüssel schwenkt über die Bahn und saugt eine ein; man sieht sie durch den Schlauch wandern. | `VACUUMED` | Fabrik, Küche | 2 |
| A16 | Greifer | Maul | Truhe, Fliegenfalle oder Frosch: Das Maul geht im Takt auf, schnappt zu, ein kleines Bäuerchen. | `EATEN BY THE CHEST`, `CAUGHT BY THE FROG` | Tempel, Garten, Spukhaus | 2 |
| A17 | Greifer | GHOST | Ein freundliches Gespenst schwebt durch die Wand; wen es berührt, der wird durchsichtig und schwebt mit davon. | `SPOOKED` | Spukhaus | 3 |
| A18 | Greifer | BALLOON | Ein Ballon senkt sich, hängt sich an eine Murmel und trägt sie nach oben aus dem Bild. | `FLOATED AWAY` | Zirkus, Spielzeug, Süßwaren | 3 |
| A19 | Greifer | TRAIN | Der Klötzchen-Zug nimmt mit ins Depot (N11). | `TOOK THE TRAIN` | Spielzeug | 2 |
| A20 | Verwandlung | FROZEN | Ein Eisstrahl schwenkt über das Deck. Wen er trifft, der wird zum Eisblock und **bleibt als Hindernis liegen**. | `FROZEN SOLID` | Polarnacht | 2 |
| A21 | Verwandlung | FLATTENED | Presse oder Felskugel: platt wie ein Pfannkuchen, blinzelt, rutscht in die Rinne. Comic, nicht brutal. | `FLATTENED` | Fabrik, Tempel | 2, Geschmacksfrage |
| A22 | Verwandlung | STUCK | Kaugummi oder Honig: Die Langsamste im Fleck bleibt kleben, eine Blase schließt sich über ihr. | `STUCK IN THE GUM` | Süßwaren | 3 |
| A23 | Jäger | Steigende Flut | Lava, Wasser oder Bällebad steigt von unten; wen es erreicht, der ist raus. | `CAUGHT BY THE LAVA` | Vulkan, Küche, Spielzeug | 2 |
| A24 | Jäger | Walze | Felskugel, Schneeball oder eine Reihe fallender Dominosteine rollt hinter dem Feld her (N14). | `CAUGHT BY THE BOULDER` | Tempel, Polarnacht | 2 |
| A25 | Jäger | SUDDEN DROP | Dauert eine Etappe zu lang, klappt der Boden von hinten her weg. Löst nebenbei zu lange Etappen. | `TOO FAR BEHIND` | alle | 1 |
| A26 | Glücksfach | WRONG DOOR | Drei Türen oder sieben Fächer; hinter einer wartet das Aus (N1). | `WRONG DOOR` | Arcade, Burg, Spukhaus | 1 |
| A27 | Glücksfach | ROULETTE | Ein Rad mit Taschen dreht sich; rote Tasche ist raus, grüne ist die Abkürzung. | `RED POCKET` | Arcade | 2 |
| A28 | Überleben | Arena | Von der kippenden, schrumpfenden Scholle gefallen (N15). | `FELL OFF` | Polarnacht, Stadion | 2 |

Regeln: Jedes Aus wird in der Simulation **gezählt** (sonst schließt die Schleuse nie, siehe Abschnitt 14). Jedes Aus
ist im Bild. Greifer und Verwandlungen nehmen je Etappe höchstens so viele, wie die Quote erlaubt (`trapsAt`), danach
gehen sie sichtbar in Ruhe (Kuckuck schläft, Greifarm hängt still) und **stoßen weiter**, wenn sie ein fester Körper
sind.

## 4 · Katalog B: Glück

Alles wirkt an einem **Ort** und steht jeder Murmel offen. Farbe für Glück in jeder Welt: **Gold**.

| Nr. | Name im Video | Was man sieht | Wirkung | Stufe |
|---|---|---|---|---|
| G1 | **SHORTCUT** | Ein goldenes Rohr schluckt genau eine Murmel; man sieht sie als Schatten durchsausen und weit vorn herauskommen. Danach ist das Rohr für einige Sekunden zu. | 3 bis 6 Plätze | 1 |
| G2 | **GOLDEN TOOTH / GOLDEN PEG** | Ein goldener Zahn, Nagel oder Bumper. Wer ihn trifft, wird im Bogen nach vorn geworfen. | 2 bis 4 Plätze | 1 |
| G3 | **SECOND CHANCE** | Einmal je Rennen geht die Gefängnistür kurz auf. Die Erste, die hinausrollt, ist wieder im Rennen. | Rückkehr, `FERN IS BACK!` | 1 |
| G4 | **BOUNCED BACK** | Unter **einem** der Löcher liegt ein Trampolin (je Rennen ein anderes, nach Seed). Wer dort stürzt, kommt wieder hoch. | Sturz ohne Aus | 1 |
| G5 | **LUCKY LOSER** | Die Aus-Rinne der Schleuse endet in fünf Fächern; eines führt zurück ins Becken. | Rückkehr für eine von fünf | 2 |
| G6 | **GOLDEN GONDOLA** | Eine Gondel je Rad kippt früh auf eine Rutsche aus (Designbuch 5.4). | 3 bis 5 Plätze | 2 |
| G7 | **SPEED STRIP** | Pfeilstreifen auf dem riskanten Weg. | Tempo | 1 |
| G8 | **SUPER TRAMPOLINE** | Ein Trampolin schießt auf die obere Abkürzung. | Abkürzung | 2 |
| G9 | **CANNON** | Ein Rohr schwenkt und schießt je eine Murmel auf eine von drei Bahnen (Designbuch P1). | Glück oder Pech, je nach Schwenk | 2 |
| G10 | **OPEN SESAME** | Die Erste auf der Platte öffnet die Abkürzung für ihre Verfolger (N13). | 3 Plätze für andere | 2 |
| G11 | **HELPING HAND** | Der Kran (Greifer in Gold) trägt eine Murmel über ein Hindernis nach vorn. | 4 bis 8 Plätze | 2 |
| G12 | **LADDER** | Ein kleiner Aufzug hebt, wer hineinrollt, eine Ebene höher auf den kurzen Weg. | Abkürzung | 2 |
| G13 | **JACKPOT** | Drei Walzen drehen sich; bei drei gleichen Zeichen öffnen alle Tore zugleich. | das ganze Feld stürmt los | 3 |
| G14 | **Fundstück** | Ein Stern oder eine Blase liegt auf der Bahn; die Erste, die es berührt, ist 5 s geschützt (Stern) oder übersteht einen Sturz (Blase). | Schutz | 3, Geschmacksfrage |

## 5 · Katalog C: Pech (kostet Plätze, nicht das Rennen)

Farbe für Pech in jeder Welt: **Rosa oder Violett** (klebt, bremst, wirft zurück). Rot bleibt dem Aus vorbehalten.

| Nr. | Name im Video | Was man sieht | Wirkung | Stufe |
|---|---|---|---|---|
| U1 | **STICKY** | Rosa Fleck wie Kaugummi; wer hineinrollt, kriecht. Daneben ein schmaler freier Streifen. | 2 bis 5 Plätze | 1 |
| U2 | **KICKBACK** | Kurze Schläger am Trichter werfen zurück ins Gewimmel (N18). | 2 bis 6 Plätze | 1 |
| U3 | **FOUNTAIN** | Zwischen zwei aufwärts drehenden Rädern wird man hochgeworfen (gibt es in GEAR WALL). | 1 Takt | vorhanden |
| U4 | **DETOUR** | Tür oder Fach `SLOW`: ein langer Umweg, sichtbar als Schlangenlinie. | 3 bis 6 Plätze | 1 |
| U5 | **SNAKE** | Wer in das Maul einer Rutsche rollt, landet eine Ebene tiefer am Anfang der Etappe. | zurück | 2 |
| U6 | **DIZZY** | Ein Strudel hält eine Murmel zwei Sekunden fest; sie kommt mit Kringel-Augen heraus. | 2 Plätze | 2 |
| U7 | **CAGE** | Käfig-Gondel schließt sich und fährt eine ganze Runde extra (Designbuch 5.4). | viel Zeit, aber sicher | 2 |
| U8 | **TRAPDOOR SEAT** | Falltür-Gondel oder Klappstufe: Man fällt auf die untere Bahn und muss noch einmal hoch. | 3 bis 6 Plätze | 2 |
| U9 | **BRRR!** | Der Eisstrahl in der milden Fassung: zwei Sekunden eingefroren, dann taut man auf. | 2 bis 4 Plätze | 2 |
| U10 | **WRONG WAY** | Ein Band läuft kurz rückwärts; Pfeile zeigen es vorher an. | 2 Plätze | 2 |
| U11 | **SLIPPED** | Eine Bananenschale oder ein Ölfleck: Die Murmel dreht sich einmal und rutscht quer weg. | 1 bis 3 Plätze | 2 |
| U12 | **BONK** | Der Boxhandschuh in der milden Fassung: stößt zurück, nicht hinaus. | 2 bis 4 Plätze | 2 |
| U13 | **SHOVED** | Die große graue Kugel GIANT rollt mit und drückt beiseite (Designbuch P6). | wechselnd | 2 |
| U14 | **HEADWIND** | Ein Gebläse bläst dem Feld auf einer Rampe entgegen; wer leicht anrollt, kommt nicht hoch. | 2 bis 4 Plätze | 3 |

## 6 · Katalog D: Gags

Gags kosten und bringen nichts oder fast nichts. Sie machen die Welt lebendig. Jeder hängt nur am Zustand der
Simulation und an der Zeit (Seek-Regel), nie an gezeichneten Bildern.

| Nr. | Gag | Wo |
|---|---|---|
| J1 | Gefangene schauen traurig aus dem Fenster des Gefängnisses und verfolgen das Rennen mit den Augen; kommt eine frei, jubeln die anderen nicht. | jedes Gefängnis |
| J2 | `PHEW!`: Wer als Letzte gerade noch in die Schleuse rutscht, kneift kurz die Augen zu; ein Schweißtropfen. | jede Schleuse |
| J3 | Der Kuckuck ruft zur vollen Zehnersekunde `CUCKOO!`, auch wenn er nichts fängt. | Uhrwerk |
| J4 | Comic-Wörter bei rund jedem achten Treffer, je Welt ein eigener Satz: `BOING`, `BONK`, `TICK`, `CLANK`, `SPLAT`, `WHEE`. | alle |
| J5 | Kringel-Augen nach Trommel, Strudel, Drehbühne (gezeichnet, noch nicht angeschlossen). | alle |
| J6 | Kleine Krone über der Führenden statt nur Schein; fällt beim Führungswechsel herunter und springt zur neuen. | alle, Geschmacksfrage |
| J7 | Tribüne: Ausgeschiedene sitzen auf einer Bank am Rand und schauen dem Feld nach. | Langvideo |
| J8 | Publikum: kleine Murmeln im Hintergrund wippen bei einem knappen Schnitt. | Stadion |
| J9 | Ein Bewohner der Welt läuft durchs Bild und reagiert: Maus im Uhrwerk, Roboter in der Fabrik, Pinguin im Eis, Affe im Tempel. Er schaut einem Sturz hinterher. | je Welt einer |
| J10 | Die Siegerin bekommt einen Pokal, der größer ist als sie, und kippt damit um. | Finale |
| J11 | Sträflingsmütze und Nummer für jede Gefangene. | Gefängnis |
| J12 | Wer vom Trampolin sehr hoch fliegt, stößt eine Wolke, eine Lampe oder eine Glocke an (`DING`). | Spielzeug, Uhrwerk |
| J13 | Staubwolke und Sternchen, wenn zwei Murmeln frontal zusammenstoßen. | alle, selten |
| J14 | Schilder mit Witz am Rand: `MIND THE GAP`, `NO REFUNDS`, `WET PAINT`, `FREE CHEESE` an der Falle. | alle |
| J15 | Die Letzte bekommt eine kleine Schnecke als Zeichen. | Langvideo, Geschmacksfrage |
| J16 | Das Maul (A16) rülpst eine Feder oder eine Blase aus. | Tempel, Garten |
| J17 | Die erste Murmel in jeder Schleuse löst eine kleine Konfetti-Kanone aus (`FIRST IN`). | Langvideo |
| J18 | Namen mit Reaktion beim Aus, je Art ein eigenes Gesicht: gefroren mit Zähneklappern, entführt mit großen Augen, platt mit Blinzeln. | alle |

## 7 · Katalog E: neue Etappen

N1 bis N19 stehen im Designbuch (Abschnitt 5.2), die Varianten vorhandener Teile in 5.4, das Spiel mit der Physik in
5.5. Hier kommen N20 bis N44 dazu. **Typ** wie im Designbuch, Abschnitt 4.

| Nr. | Name im Video | Typ | Was man sieht | Aus / Glück / Pech darin | Grundbaustein | Stufe |
|---|---|---|---|---|---|---|
| N20 | **CUCKOO DOORS** | Sieb | Wand mit vier Türchen über einem Deck; im Takt springt eines auf. | A12 | Greifer | 1 |
| N21 | **TUBE MAIL** | Wahl | Drei durchsichtige Rohre mit sichtbaren Enden: eines führt weit nach vorn, eines zurück, eines im Kreis. | G1, U5 | Greifer (tragen) | 1 |
| N22 | **SNAKES & LADDERS** | Glück | Wand aus fünf Ebenen; goldene Aufzüge heben, rosa Rutschen werfen zurück. | G12, U5 | Greifer (tragen), Zonen | 2 |
| N23 | **MUSICAL CUPS** | Sieb | Schüssel mit Bechern, Glockenschlag, Boden auf. | A3 | Auslöser | 2 |
| N24 | **THE CLAW** | Sieb | Flaches Bällebad-Deck, der Greifarm fährt darüber. | A13, G11 | Greifer | 2 |
| N25 | **POPCORN** | Masse | Bodenplatten schnellen in zufälliger Reihenfolge hoch; das ganze Feld poppt. | U6 | Auslöser | 1 |
| N26 | **SPIN CYCLE** | Glück | Trommel wie eine Waschmaschine mit Fenster: dreht, schleudert, die Tür geht auf. | A11 | vorhanden (Trommel) | 3 |
| N27 | **DRAWBRIDGE** | Takt | Brücke aus zwei Klappen über dem Graben, öffnet im Takt. | A7 | vorhanden (Klappe) | 2 |
| N28 | **COIN PUSHER** | Masse | Ein breiter Schieber fährt vor und zurück und drückt das Feld in Schüben über die Kante. Vorn geht es weiter, an den Seiten ist das Aus. | A5 | vorhanden (Kolben) | 1 |
| N29 | **ROULETTE** | Glück | Großes Rad mit zwölf Taschen. | A27, G1 | Zonen | 2 |
| N30 | **HOURGLASS** | Takt | Zwei Kammern wie eine Sanduhr; alle vier Sekunden dreht sie sich um. Wer im Hals war, ist durch; wer oben war, ist jetzt unten. | U5 | vorhanden (Drehkörper) | 2 |
| N31 | **WRECKING BALL** | Sieb | **Ein** Riesenpendel über die ganze Breite fegt durch eine Nagelwand. | A9, U12 | vorhanden (Pendel) | 1 |
| N32 | **FREEZE RAY** | Sieb | Ein Strahler schwenkt wie ein Suchscheinwerfer über ein breites Deck. | A20, U9 | Verwandlung | 2 |
| N33 | **TOASTER** | Flug | Das Feld fällt in vier Schlitze; der Toaster wirft sie zusammen hoch in die Luft. | G8 | Auslöser | 2 |
| N34 | **SLOT MACHINE** | Glück | Drei Walzen bestimmen, welches von drei Toren öffnet. | G13, U4 | Auslöser | 3 |
| N35 | **TRAPEZE** | Flug | Schwingende Schalen tragen je eine Murmel über die Lücke; wer danebenfällt, landet im Netz auf der langsamen Bahn. | U8 | Greifer (tragen) | 3 |
| N36 | **CABLE HOOKS** | Heber | Haken an einem Seil nehmen je eine Murmel mit nach oben; rote Haken lassen früh los. | G11, U8 | Greifer (tragen) | 2 |
| N37 | **HALFPIPE** | Tempo | U-förmige Bahn; nur wer genug Schwung hat, kommt am Rand hinaus. | U5 | vorhanden | 2 |
| N38 | **MYSTERY BOX** | Glück | Eine Kiste mit Fragezeichen auf der Bahn. Die Erste öffnet sie: Abkürzung auf, Falltür-Reihe auf, GIANT fällt herein, oder nur Konfetti. | je nach Seed | Auslöser | 1 |
| N39 | **GEYSERS** | Flug | Düsen im Boden stoßen im Takt hoch; darüber eine Lücke zur oberen Bahn. | G8, A10 | Auslöser, Zonen | 2 |
| N40 | **DOMINO CHASE** | Flucht | Riesige Dominosteine fallen der Reihe nach hinter dem Feld um. | A24 | Jäger | 3 |
| N41 | **BLACK HOLE** | Masse | Trichter mit Strudel in der Mitte; das Feld kreist, wer zu weit innen ist, verschwindet. Außen liegt der Ausgang. | A5 | Zonen | 2 |
| N42 | **PORTRAIT HALL** | Sieb | Gang mit Gemälden; aus einem kommt das Gespenst. | A17 | Greifer | 3 |
| N43 | **LAVA RISE** | Flucht | Zickzack nach unten oder oben, die Lava steigt hinterher. | A23 | Jäger | 2 |
| N44 | **CATAPULT** | Flug | Ein Löffel sammelt drei Murmeln und schleudert sie über die Mauer; zu früh oder zu spät landet im Graben oder auf dem Umweg. | A5, U4 | Auslöser | 2 |

Zusammen mit dem Designbuch sind das **44 neue Etappen**, dazu rund 30 Varianten vorhandener Teile und 12 Spiele mit
der Physik.

## 8 · Katalog F: Streckenereignisse

Einmal je Rennen oder je Etappe, immer mit Ansage (Schild blinkt eine Sekunde vorher). Ausgelöst durch Zeit oder
durch die Simulation (zum Beispiel „die Fünfte ist durch“), nie von außen.

| Nr. | Text im Video | Was passiert | Stufe |
|---|---|---|---|
| S1 | `HURRY UP!` | Sind nur noch zwei Plätze frei, laufen alle Teile der Etappe anderthalbmal so schnell. | 1 |
| S2 | `REVERSE!` | Räder, Bänder oder Drehbühne wechseln die Richtung. | 1 |
| S3 | `GOLD RUSH!` | Fünf Sekunden lang ist eine goldene Abkürzung offen. | 1 |
| S4 | `TRAPS CLOSED` | Gibt es schon; künftig mit dem Bild der Welt (Kuckuck schläft, Greifarm hängt still). | vorhanden |
| S5 | `MYSTERY BOX!` | Siehe N38. | 1 |
| S6 | `DOUBLE TROUBLE` | Eine zweite Gefahr schaltet sich dazu (zweites Pendel, zweiter Greifer). | 2 |
| S7 | `LOW GRAVITY` | Vier Sekunden schwache Schwerkraft in einer Zone. | 2, nach Probe |
| S8 | `TILT!` | Der Boden kippt zur anderen Seite. | 2 |
| S9 | `GIANT INCOMING` | Die große graue Kugel fällt ins Feld. | 2 |
| S10 | `LAST CHANCE` | Die Gefängnistür geht auf (G3). | 1 |

## 9 · Katalog G: Rennformen

### 9.1 Formen

| Nr. | Name | Ablauf | Format | Was neu gebaut wird | Stufe |
|---|---|---|---|---|---|
| F1 | **Schleusen-Rennen** | Wie heute: Etappen mit Quote, Finale. | Short und lang | nichts | vorhanden |
| F2 | **ONE BY ONE** | 14 Murmeln, 13 kurze Etappen von 10 bis 15 s, je ein Bauteil, das das Bild füllt; **jede Etappe kostet genau eine**, mit Karte `11th · COMET`. | lang (rund 3,5 min je Rennen); Short mit 8 Murmeln und 5 Etappen | Quoten gibt es; neu sind kurze Ein-Bild-Etappen und die Karte | 1 |
| F3 | **ESCAPE** | Ein durchgehender Weg ohne Schleusen, ein Jäger folgt (Lava, Walze, Dominos). Raus ist nur, wen er holt. Es gewinnt, wer als Erste den Ausgang erreicht. | Short und lang | Jäger (Masterplan L9) | 2 |
| F4 | **LAST MARBLE STANDING** | Arenen ohne Ziel: Scholle, Drehscheibe mit Kehrarm, Trampolin-Insel. Die Runde endet, wenn genug gefallen sind; die Letzte gewinnt. | Short (eine Arena), lang (fünf Arenen) | Wertung „Überleben“ | 2 |
| F5 | **DUEL CUP** | 16 Murmeln, K.-o.-Baum, je zwei auf Zwillingsbahnen, Duelle von rund 8 s. | lang | Zwillingsbahn, Turnierbaum als Tafel, Folge von Kurzrennen | 3 |
| F6 | **TEAMS** | Sechs Farbfamilien zu je vier; es zählt die Summe der Plätze. | lang | Wertung und Anzeige | 3 |
| F7 | **GRAND PRIX** | Niemand scheidet aus; an jeder Schleuse gibt es Punkte für die ersten Fünf, dazu Punkte-Fächer. | lang | Wertung und Anzeige | 3 |
| F8 | **THE CLIMB** | Es geht nach oben: Heber, Trampoline, Geysire; unten steigt die Flut. | Short und lang | Grundriss Aufstieg, Jäger | 2 |

Im Ideen-Speicher, nicht geplant: die Langsamste gewinnt; Riesenfeld mit 48 kleinen Murmeln als Sonderfolge.

### 9.2 Finale-Arten

Aus dem Designbuch (3.2): Sprint, Drehbühne, Ringausbruch, Sprung, Arena, Verfolgung. Neu dazu:

- **Leiter:** Die letzten Fünf auf fünf Ebenen; jede Ebene hat ein Loch zur nächsten, das im Takt öffnet. Die Erste
  ganz unten gewinnt.
- **Roulette:** Die letzten Vier im Rad; es scheidet eine nach der anderen in die rote Tasche aus, die Letzte gewinnt.

## 10 · Katalog H: Grundrisse

| Nr. | Grundriss | Bild | Kamera | Für |
|---|---|---|---|---|
| M1 | **Turm** | Hochkant, das Feld fällt nach unten. | folgt | Sprint (vorhanden) |
| M2 | **Kaskade** | Quer, breite Terrassen übereinander. | Fahrt mit fester Breite | Spieltag (vorhanden) |
| M3 | **Zickzack-Hang** | Lange Rampen hin und her. | Fahrt | Spieltag, ESCAPE |
| M4 | **Ein-Bild-Etappe** | Ein Bauteil füllt das Bild, darunter die Schleuse. | **fest** | ONE BY ONE, Arenen |
| M5 | **Aufstieg** | Von unten nach oben mit Hebern. | folgt nach oben | THE CLIMB |
| M6 | **Rundkurs** | Geschlossener Ring mit einem Heber; drei Runden, nach jeder Runde schneidet das Tor die Letzten ab. | **fest**, ganze Bahn im Bild | Spieltag quer, erst nach Probe |
| M7 | **Zwillingsbahnen** | Zwei gleiche Bahnen nebeneinander. | fest | DUEL CUP |
| M8 | **Gabelung** | Das Feld teilt sich auf zwei verschiedene Wege (links schnell und gefährlich, rechts langsam und sicher) und trifft sich wieder. | weit | eine Etappe je Strecke |
| M9 | **Haus im Schnitt** | Wie ein Puppenhaus: Stockwerke als Zimmer, jedes Zimmer ein eigener Gag. | folgt | Küche, Spukhaus, Burg |

Der Nutzer bevorzugt im Querformat sonst die feste Übersicht. M4, M6 und M7 erfüllen das; M2 und M3 fahren, weil das
für das Knockout-Gesamtlevel ausdrücklich so gewählt ist.

## 11 · Katalog I: Welten

Die acht Welten der Saison 1 stehen im Designbuch (6.2). Zehn weitere als Vorrat. Jede bringt **eigene Arten
auszuscheiden und eigene Gags** mit; das ist der Grund, sie zu bauen. Farben sind Startwerte für die Vorschau.

| Welt | Hintergrund und Bahn | Erkennungszeichen | Eigenes Aus | Eigenes Glück oder Pech | Bewohner (J9) |
|---|---|---|---|---|---|
| **Süßwaren** (CANDY) | Creme bis Rosa, Bahn Lakritz mit Zuckerkante; dunkle Ränder wie im Spielzeugzimmer (Grundlage: `LOOKS.candy` in `art.js`) | Kaugummi-Automat, Lutscher als Drehkreuze | A22 STUCK, A18 BALLOON | U1 STICKY, G7 SPEED STRIP aus Brause | Gummibär |
| **Raumstation** (SPACE) | Tiefschwarz-Blau mit Sternen, Bahn weißes Metall | Schleuse, Ufo, Schwarzes Loch | A14 ABDUCTED, A5 `LOST IN SPACE` | S7 LOW GRAVITY, G1 Rohrpost | kleiner Roboter |
| **Spukhaus** (HAUNTED) | Nachtviolett, Bahn dunkles Holz, Kerzenlicht | Gemälde-Gang, klappende Treppe | A17 SPOOKED, A16 Truhe | U5 Geheimgang zurück, G1 Geheimgang vor | Fledermaus |
| **Küche** (KITCHEN) | helle Kacheln (dunkle Ränder), Bahn Holzbrett und Edelstahl | Toaster, Spüle mit Strudel, Waschmaschine | A5 `DOWN THE DRAIN`, A15 VACUUM | N33 TOASTER, U11 SLIPPED | Maus |
| **Burg** (CASTLE) | Abendblau, Bahn grauer Stein | Zugbrücke, Katapult, Fallgitter | A7 `INTO THE MOAT`, A26 WRONG DOOR | N44 CATAPULT | kleiner Drache, der niest |
| **Vulkan** (VOLCANO) | Dunkelrot bis Schwarz, Bahn Basalt | steigende Lava, Geysire | A23 LAVA | N39 GEYSERS | Dino-Baby |
| **Zirkus** (CIRCUS) | Dunkelblau mit Lichterketten, Bahn rot-weiß | Kanone, Trapez | A9 KNOCKED OUT, A18 BALLOON | G9 CANNON, N35 TRAPEZE | Robbe mit Ball |
| **Baustelle** (BUILD SITE) | Morgenhimmel grau-orange, Bahn Stahlträger gelb | Abrissbirne, Kran, Betonmischer | A5 `BINNED`, A21 FLATTENED | G11 HELPING HAND, U10 WRONG WAY | Bauarbeiter-Murmel mit Helm |
| **Garten** (GARDEN) | Dunkelgrün, Bahn Äste und Blätter | Pilze als Trampoline, Seerosen als wandernde Böden | A16 Frosch und Fliegenfalle | U5 SNAKE, G12 LADDER als Ranke | Schnecke |
| **Hafen** (HARBOR) | Nachtblau, Bahn Planken; das Wasser ist nur gezeichnet | Planke, Kanone, Krakenarm | A5 `OVERBOARD`, Greifer als Krakenarm | G9 CANNON | Möwe |

Jede neue Welt kommt wie bisher zuerst als gerenderte Vorschau in zwei Fassungen und in beiden Formaten.

## 12 · Grundbausteine: einmal bauen, oft benutzen

Acht Bausteine tragen fast den ganzen Katalog. Für jeden gilt: **Er ist nur aktiv, wenn ein Level ihn benutzt.** Die
Referenz-Hashes der vorhandenen Level bleiben gleich und werden nie neu geschrieben. Jeder bekommt einen Test in
`test/knockout-elements.test.mjs` oder `test/knockout-liga.test.mjs`. Die Namen und Felder sind Startwerte; wer baut,
darf sie ändern und schreibt die Abweichung in den Bericht.

| Nr. | Baustein | Was er kann | Wo im Programm | Startwerte | Trägt |
|---|---|---|---|---|---|
| **T1** | **Aus-Arten** | Jedes Aus hat einen Grund (`how`), der frei benannt werden kann. Heute gibt es `late`, `fell`, `stuck`. Gruben und Greifer nennen ihren Grund selbst. Eine Tabelle ordnet jedem Grund Text, Gesicht und Klang zu. | `levelsim.js` (`markOut`, `fell`), `elements.js` (`pit`), `renderer.js` (Zeile mit `IS OUT`) | `b.pit(…, { kill: true, how: 'moat' })`; Tabelle `OUT_KINDS = { late: 'TOO SLOW', fell: 'FELL', cuckoo: 'SNATCHED BY THE CUCKOO', … }`; unbekannter Grund fällt auf `IS OUT` zurück | A1 bis A28, Abschnitt 2 |
| **T2** | **Greifer** | Ein Kopf fährt nach der Zeit einen festen Weg. In einem Fenster mit Ansage packt er die Murmel, die ihm am nächsten liegt (höchstens `reach` entfernt), trägt sie den Weg entlang und lässt sie am Ende los (**tragen**) oder nimmt sie aus dem Rennen (**Aus**). Die getragene Murmel stößt nicht und zählt nicht als festsitzend. | neu in `elements.js`; Haken in `levelsim.js` (`raceLogic`) | `b.grabber({ path, period: 4, phase, warn: 0.6, reach: 1.2 × d, mode: 'out' \| 'carry', how, max, skin })`; nach `closeTraps` ruht er sichtbar | A12 bis A19, G1, G11, N20 bis N24, N35, N36, N42 |
| **T3** | **Zonen** | Ein Bereich ändert für jede Murmel darin Reibung, Federung, Tempo, Schwerkraft oder gibt eine Kraft. Rechteck oder Kreis, fest oder im Takt. | `physics.js` (je Murmel statt für die ganze Welt), `elements.js` | `b.zone({ x0, y0, x1, y1, fric, rest, speed, g, fx, fy, period, on })`; Farben nach Designbuch 5.5 | U1, G7, U14, A10, N29, N39, N41, S7, P2 bis P11 |
| **T4** | **Auslöser** | Etwas passiert, wenn eine Murmel einen Bereich betritt, wenn die n-te hindurch ist, oder zu einer Zeit. Die Folge bedient ein Bauteil: Tor auf, Eimer kippt, Platte schnellt hoch, Schild blinkt. | neu in `elements.js`, geprüft in `levelsim.js` | `b.trigger({ shape, on: 'enter' \| 'count' \| 'time', n, once, cooldown, warn, action })` | G2, G10, G13, N23, N25, N33, N34, N38, N44, S1 bis S10 |
| **T5** | **Rückkehr** | Eine Ausgeschiedene kommt wieder ins Rennen: durch die Gefängnistür (G3) oder das Glücksfach (G5). Die Quote der folgenden Schleusen bleibt gleich; es ist also eine mehr im Feld, und an der nächsten Schleuse fliegt eine mehr. | `levelsim.js` (Gegenstück zu `markOut`), Tür als Bauteil | je Rennen höchstens zwei Rückkehrer; Tür 1,5 s offen; Text `… IS BACK!` | G3, G4, G5, S10 |
| **T6** | **Verwandlung** | Eine Murmel wird beim Aus zu etwas anderem und bleibt liegen: Eisblock (fester Kreis, andere stoßen daran), Pfannkuchen (nur Bild), Blase. | `levelsim.js`, `physics.js` (`addStatic`), `art.js` | Eisblock so groß wie die Murmel; schmilzt bei der Freigabe der Schleuse | A20 bis A22 |
| **T7** | **Jäger** | Eine Linie oder Fläche rückt vor: als Punkt auf der Ideallinie (Walze, Dominos) oder als steigende Höhe (Flut, Lava). Wer dahinter liegt, ist raus. | `levelsim.js`, Ideallinie aus `level.js` (`pointAt`) | Tempo so, dass im Median die Quote der Etappe erwischt wird; startet 3 s nach der Ersten | A23 bis A25, F3, F8 |
| **T8** | **Etiketten und Vielfalts-Prüfung** | Jede Etappe nennt, was sie enthält. Ein Werkzeug prüft die Pflichten aus Abschnitt 2, zählt ausgelöste Ereignisse über 100 Läufe und vergleicht mit den letzten sechs Folgen. | Etappe in der Level-Datei; neu `scripts/knockout-variety.mjs`; Zähler in `scripts/knockout-action.mjs` | `tags: { out: ['late', 'fell', 'cuckoo'], luck: ['shortcut'], bad: ['sticky'], gag: ['prisoners'], event: 'hurry' }` | Abschnitt 2 |

Dazu die **Varianten-Schalter** vorhandener Teile (Gondel-Arten am Riesenrad, Richtungswechsel, wandernde Nägel): Sie
stehen im Designbuch 5.4 und werden als Schalter am vorhandenen Baustein gebaut, wie `gear` am `wheel`.

**Reihenfolge der Grundbausteine:** T1, T2, T4, T5 und T8 in Welle 1, weil das Musterstück sie braucht. T3 zu Beginn
von Welle 2. T6 und T7 mit der ersten Etappe, die sie braucht.

## 13 · Arbeitspakete

Ein Paket ist ein Commit und ein Pull Request nach den Regeln in [AGENTS.md](../AGENTS.md). **Jedes neue Teil wird
zuerst allein gemessen** (100 Läufe, Werte aus Designbuch 9.1 und Abschnitt 2 hier), dann kommt es in eine Strecke.
Optik kommt zuerst als gerendertes Vorschaubild aus einer Kopie.

**Stopps:** Wer baut, arbeitet die Pakete nacheinander durch und hält nur an diesen Stellen an: **Stopp 1** nach dem
Musterstück, **Stopp je Welt** (Wahl aus zwei Vorschauen), **Stopp vor jedem Export über 20 Sekunden** und vor jedem
Merge nach `main`. Geschmacksfragen werden gesammelt und an den Stopps gestellt, nicht einzeln.

### Welle 0 · Übergabe

| Paket | Inhalt | Fertig, wenn |
|---|---|---|
| **B0** | Diesen Plan, das Designbuch (Abschnitt 2, 5, 9, 10) und den Bericht CLOCK TOWER lesen. Arbeitskopie unter `.claude/worktrees/<name>` vom aktuellen `main`. Einmal laufen lassen: `node --test test/knockout-liga.test.mjs`, `node --test test/knockout-elements.test.mjs`, `npm run golden`, `node scripts/knockout-action.mjs --level clocktower --seeds 1-20 --intro off`. | Alle vier laufen grün; die Zahlen passen zum Bericht |

### Welle 1 · Musterstück CLOCK TOWER

Ziel: **ein** Short, der die gewünschte Dichte zeigt. Alles Weitere schreibt von ihm ab. Enthält die Rückmeldung des
Nutzers zur ersten Probe (ROADMAP, R46).

| Paket | Inhalt | Startwerte | Fertig, wenn |
|---|---|---|---|
| **B1** | **Pendel:** schwingen den ganzen Abschnitt durch, schneller und versetzt. Stab und Kopf stoßen immer. Nur die Löcher schließen. | Heute parken sie nach zwei Stürzen und schalten 1,2 s später ab (`hammer`, `el.update`). Neu: Schalter am `hammer`, der das Parken abstellt; `period` 1,6 statt 2,4; Phasen 0 / 0,55 / 1,1; Stab doppelt so dick zeichnen | Kein Bild, in dem eine Murmel durch einen Stab rollt; 100 Läufe, Etappe im Median höchstens 13 s |
| **B2** | **T1 Aus-Arten** und neue Texte. Vorschaubild der Texte in zwei Fassungen. | Aus-Meldung klein an der Stelle des Geschehens mit dem Bild der Murmel; Etappe als schmale Karte oben (`GEAR WALL · 14 → 10`); fester kleiner Zähler `STILL IN 10`; im Short weiter ohne Rahmen | Vorschau liegt für Stopp 1 bereit; Tabelle der Gründe ist im Programm |
| **B3** | **T2 Greifer**, damit N20 **CUCKOO DOORS** (in der Rückwand über dem Pendel-Deck) und G1 **SHORTCUT** (goldenes Rohr an der GEAR WALL). | Kuckuck: vier Türchen, alle 3 s eines, Ansage 0,6 s (Türchen wackelt), höchstens ein Fang je zwei Takte, zählt mit zur Quote der Etappe; Rohr: schluckt eine, 4 s zu | Je 100 Läufe allein: keine ungezählte Murmel, kein Anstoß durch den Greifer; Kuckuck fängt im Median 1 je Rennen, Rohr hilft im Median 2 je Rennen |
| **B4** | **T4 Auslöser**, damit G2 **GOLDEN TOOTH** (ein goldener Zahn je Reihe wirft nach vorn), S1 `HURRY UP!`, N38 **MYSTERY BOX** auf dem Pendel-Deck. | Wurf wie Trampolin (`kick` 760) im Winkel 35° nach vorn; Kiste mit vier Ausgängen nach Seed: Rohr auf, Deckel auf, Pendel doppelt so schnell, Konfetti | Jede Folge der Kiste kommt in 100 Läufen mindestens 15-mal vor |
| **B5** | **T5 Rückkehr**, damit G3 **SECOND CHANCE** und G4 **BOUNCED BACK**. | Tür geht einmal auf, wenn die dritte Murmel gefangen ist; Trampolin unter einem der zwei Löcher nach Seed | 100 Läufe: Rückkehr in mindestens 30; Quote und Zählung stimmen in allen (Test) |
| **B6** | **Gefängnis** neu: zwei Vorschaubilder aus einer Kopie. Fassung A: halbe Höhe, schlicht. Fassung B: Kasten im Uhrgehäuse mit Fenster und Gitter, Gefangene mit Mütze schauen heraus (J1, J11). | Höhe 165 statt 330; Fenster über die ganze Breite | Zwei Bilder liegen für Stopp 1 bereit; nach der Wahl eingebaut |
| **B7** | **Drehkreuze:** dritte Reihe (aus der Messung: Etappe 1 ist zu kurz). **Drehkreuze und Zahnräder schöner**, als Vorschaubild. Dazu U1 **STICKY** als rosa Fleck unter der dritten Reihe, sobald T3 da ist; bis dahin ein Stück Bahn mit hoher Reibung. | Dritte Reihe mit vier Kreuzen bei y 1220; Zahnräder mit kurzen Zähnen zeichnen, Stege bleiben in der Physik | Im Spiel mindestens 13, in Bewegung im Bild mindestens 8,5; Länge bis 40 s |
| **B8** | **Gags Stufe 1:** J1, J2, J3, J4 (eigene Wörter für das Uhrwerk), J5 und „getroffen“ an Pendel und Räder anschließen, J14 (zwei Schilder). | Jeder Gag hängt nur an Zustand und Zeit | Bildvergleich nach einem Sprung ist gleich (Seek-Regel) |
| **B9** | **T8 Vielfalts-Prüfung**, Messung über 100 Läufe, Casting, Probe von 20 Sekunden mit Ton, Bericht. | Pflichten aus Abschnitt 2 | **Stopp 1:** Urteil des Nutzers zu Dichte, Texten, Gefängnis, Gags. Erst danach geht es in die Breite |

Was CLOCK TOWER danach enthält: Aus durch Schleuse, Sturz und Kuckuck; Glück durch Rohr, goldenen Zahn, zweite Chance
und Trampolin im Loch; Pech durch Springbrunnen, Kaugummi und Pendel; Ereignisse `HURRY UP!` und `MYSTERY BOX!`;
Gags in jeder Etappe.

### Welle 2 · Baukasten verbreitern

Jedes Teil entsteht als einzelne Etappe in einer Galerie-Strecke (`src/scenarios/knockout/levels/gallery-liga.js`,
angemeldet als „in Arbeit“), wird allein gemessen und bekommt ein Kontrollbild. Jede Charge endet mit **einem
Übersichtsbild aller Teile der Charge** und einer Probe von 20 Sekunden aus einem Probe-Turm, der vier Teile der Charge
mischt. Kein Stopp zwischen den Chargen; der Nutzer kann anhand der Übersichtsbilder jederzeit Teile streichen.

| Paket | Inhalt | Fertig, wenn |
|---|---|---|
| **B10** | **T3 Zonen**, damit U1 STICKY, Eis (Designbuch P3), Gummiraum (P4), G7 SPEED STRIP. Danach eine einzelne Probe für Schwerkraft und Kraft je Zone (öffnet MOON ZONE, BLOWER, MAGNET, GEYSERS, BLACK HOLE). | Vorhandene Level bit-gleich; je Zone ein Kontrollbild |
| **B11** | **Charge A, aus vorhandenen Teilen:** N1 LUCKY SLOTS mit A26, N16 MOGULS, N6 THE PRESS, N10 BOUNCE HOUSE, N25 POPCORN, N28 COIN PUSHER, N31 WRECKING BALL, N18 KICKBACKS. | Je Teil 100 Läufe nach Designbuch 9.1 |
| **B12** | **Charge B, Greifer in vielen Gesichtern:** N24 THE CLAW, A14 UFO, A15 VACUUM, A16 Maul (Truhe, Frosch), G11 HELPING HAND, N36 CABLE HOOKS, N21 TUBE MAIL, N22 SNAKES & LADDERS. | wie oben; je Gesicht ein Kontrollbild |
| **B13** | **Charge C, Ereignis-Teile:** N8 BUCKET LINE, N13 PRESSURE PLATE, N33 TOASTER, N44 CATAPULT, N30 HOURGLASS, N29 ROULETTE, N23 MUSICAL CUPS, S2 `REVERSE!`, S3 `GOLD RUSH!`. | wie oben |
| **B14** | **Charge D, neue Siebe:** N2 THIN ICE, N7 SORTER, N11 CROSSING, N27 DRAWBRIDGE, T6 mit N32 FREEZE RAY, A25 SUDDEN DROP, A2 rote Kiste. | wie oben |
| **B15** | **Charge E, Heber und Flug:** Riesenrad mit vier Gondel-Arten (Normal, Falltür, Trampolin, Gold), N17 ESCAPEMENT, N9 STAIR LIFT, G9 CANNON, N37 HALFPIPE, N39 GEYSERS, N41 BLACK HOLE. | wie oben; am Riesenrad fährt keine Murmel länger als 3 s nur mit |
| **B16** | **Rest nach Bedarf (Stufe 3):** N26, N34, N35, N40, N42, A10, A11, A17, A18, A22, U14, G13, G14. Nur, wenn eine Strecke das Teil braucht. | je Teil wie oben |

### Welle 3 · Anzeige und Fließband

Kann **neben Welle 2 laufen**, weil andere Dateien betroffen sind (ein zweiter Chat in eigener Arbeitskopie).

| Paket | Inhalt | Fertig, wenn |
|---|---|---|
| **B17** | **Anzeige** (Masterplan L3): Kader-Tafel, `STILL IN`, Karte beim Aus (`16th · COMET`), Namensschild, Tabelle; im Langvideo J7 Tribüne. Erst Vorschaubilder. | Stopp: Nutzer nimmt die Vorschau ab; Seek-Prüfung grün |
| **B18** | **Folgen-Datei und Saisontabelle** (L5). Die Folgen-Datei nennt auch die Etiketten der Strecke, damit T8 über Folgen vergleichen kann. | Spieltag 2 zeigt die Summe aus Spieltag 1 und 2 |
| **B19** | **Ein Befehl je Folge** (L6): Casting, Vielfalts-Prüfung, Probe von 20 Sekunden, auf Auftrag ganzer Export, Titel, Beschreibung, Kapitel. Das Casting verlangt zusätzlich: mindestens drei Arten auszuscheiden kommen im Lauf vor, mindestens ein Glück ändert drei Plätze oder mehr, eine Rückkehr ist erwünscht. | Eine Folge entsteht ohne Handarbeit an Programmdateien |
| **B20** | **Prüflauf entlasten** (L7): ein gemeinsamer Test läuft über jedes angemeldete Level (läuft bis zum Sieg, jede Murmel gezählt, gleicher Seed gleicher Hash). | Ein reiner Level-Pull-Request ist in unter zehn Minuten geprüft |

### Welle 4 · Strecken und Welten

Je Strecke derselbe Ablauf: Welt als Vorschau (Stopp) → Sprint-Turm → lange Strecke → Messung, Vielfalts-Prüfung,
Casting → Probe von 20 Sekunden → Bericht. Die Etappenlisten der sieben Strecken stehen im Designbuch (Abschnitt 7).
**Jede Etappe darin bekommt beim Bau mindestens ein Glück oder Pech aus diesem Katalog**; welches, steht dann in der
Level-Datei (`tags`) und im Bericht.

| Paket | Strecke | Besonderes aus dem Katalog |
|---|---|---|
| **B21** | **CLOCKWORK** (lang, Spieltag 1) | Riesenrad mit Gondel-Arten, CUCKOO DOORS, HOURGLASS, MUSICAL CUPS, SECOND CHANCE |
| **B22** | **THE FACTORY** mit FACTORY TOWER | REJECTED, VACUUM, FLATTENED (wenn gewünscht), WRONG WAY, HELPING HAND als Kran |
| **B23** | **PINBALL** mit BUMPER TOWER | LUCKY SLOTS, ROULETTE, COIN PUSHER, THE CLAW, JACKPOT, KNOCKED OUT |
| **B24** | **TOY PARK** mit TOY TOWER | POPCORN, TRAIN, THE CLAW, BALLOON, steigendes Bällebad |
| **B25** | **FROZEN PEAK** mit ICE TOWER | THIN ICE, FREEZE RAY, Arena-Finale |
| **B26** | **LOST TEMPLE** mit TEMPLE TOWER | Felskugel, Truhe, SNAKES & LADDERS, PRESSURE PLATE |
| **B27** | **GRAND FINAL** | das Beste aus allen |

**Vorrats-Türme** für Shorts zwischen den Spieltagen. Jeder ist ein eigenes kleines Paket und füllt die Pflichten aus
Abschnitt 2:

| Turm | Welt | Vier Etappen | Aus-Arten | Glück / Pech |
|---|---|---|---|---|
| CANDY TOWER | Süßwaren | GUMBALL DROP (Nagelwand) → CARAMEL (STICKY mit freiem Streifen) → LOLLIPOPS (Drehkreuze, Kaugummi-Automat schluckt) → SUGAR RUSH (Sprint mit SPEED STRIPS) | Schleuse, STUCK, BALLOON | SPEED STRIP, STICKY, DETOUR |
| SPACE TOWER | Raumstation | AIRLOCK (Fallschacht) → MOON ZONE → UFO DECK → BLACK HOLE | Schleuse, ABDUCTED, LOST IN SPACE | TUBE MAIL, LOW GRAVITY |
| KITCHEN TOWER | Küche | TOASTER → CUTTING BOARD (Falltüren) → THE SINK (Strudel) → WHISK (Trommel) | Schleuse, DOWN THE DRAIN, VACUUMED | SUPER TRAMPOLINE, SLIPPED |
| CASTLE TOWER | Burg | CATAPULT → DRAWBRIDGE → THREE DOORS → THRONE RUN | Schleuse, INTO THE MOAT, WRONG DOOR | OPEN SESAME, DETOUR |
| HAUNTED TOWER | Spukhaus | CREAKY STAIRS (Stufen klappen zur Rutsche) → PORTRAIT HALL → THE CHEST → CRYPT (Drehbühne) | Schleuse, SPOOKED, EATEN | Geheimgang vor und zurück |
| CIRCUS TOWER | Zirkus | CANNON → TRAPEZE → BOXING RING (Handschuhe) → BIG TOP (Sprint) | Schleuse, KNOCKED OUT, FLOATED AWAY | CANNON, BONK |
| BUILD TOWER | Baustelle | CEMENT MIXER (Trommel) → WRECKING BALL → THE CRANE → GIRDER RUN | Schleuse, BINNED, FLATTENED | HELPING HAND, WRONG WAY |
| VOLCANO ESCAPE | Vulkan | Rennform ESCAPE: GEYSERS → BONE BRIDGE (Einsturz) → LAVA RISE → Ausgang | LAVA, Sturz | GEYSERS, SHORTCUT |
| MYSTERY TOWER | wechselnd | vier Etappen mit je einer MYSTERY BOX | je nach Kiste | je nach Kiste |

### Welle 5 · Rennformen

| Paket | Rennform | Erstes Video |
|---|---|---|
| **B28** | Seit 15.12.2026 im eigenen [Plan](LANGVIDEO_ONE_BY_ONE_PLAN_2026-12-15.md) (24 Murmeln, 21 Räume). **ONE BY ONE** (F2): Ein-Bild-Etappen aus der Galerie von Welle 2, Karte beim Aus. Kleinster Aufwand, deshalb zuerst. | lang, 14 Murmeln, 13 Etappen; Short mit 8 und 5 |
| **B29** | **ESCAPE** (F3, Masterplan L9): seit 12.12.2026 im eigenen [Jagd-Plan](LIGA_JAGD_PLAN_2026-12-12.md) ausgeführt (Pakete J0 bis J8). Die drei Vorschaubilder sind da, auf Wunsch des Nutzers mit Wurm, Gewitterwolke und Schleim-Murmeln statt Lava, Walze und Dominos. | Short STORM TOWER, dann WORM VALLEY (lang) |
| **B30** | **LAST MARBLE STANDING** (F4): Wertung Überleben, drei Arenen. | Short mit einer Arena |
| **B31** | **THE CLIMB** (F8): Grundriss Aufstieg. | Short |
| **B32** | **DUEL CUP, TEAMS, GRAND PRIX** (F5 bis F7): erst nach der Auswertung von Spieltag 4. | offen |

### Was für den ersten Spieltag reicht

Damit das erste Video nicht auf den ganzen Katalog wartet: **Welle 1**, aus Welle 2 **B10, B11 und B15**, **Welle 3**
und **B21**. Alles andere läuft danach neben der Produktion weiter.

### Sendeplan (Vorschlag, Takt noch zu bestätigen)

| Woche | Langes Video | Zwei Shorts |
|---|---|---|
| 1 bis 3 | Spieltag der Liga (Schleusen-Rennen, zwei Rennen) | Sprint-Turm des Spieltags; ein Vorrats-Turm |
| 4 | **andere Rennform:** ONE BY ONE, später ESCAPE oder LAST MARBLE STANDING | Short derselben Rennform; ein Vorrats-Turm |

## 14 · Für den, der baut: Werkzeuge und Fallstricke

**Werkzeuge** (alle laufen ohne Browser, nur Simulation):

```bash
node scripts/knockout-action.mjs --level <id> --seeds 1-100 --intro off
```

```bash
node scripts/knockout-casting.mjs --level <id> --from 1 --to 100 --list
```

```bash
node scripts/knockout-frames.mjs --mode level --levelId <id> --aspect 9:16 --seed 36 --intro off --times 6,12,18 --scale 0.5 --out output/liga/bild.jpg
```

```bash
node export.mjs --config output/liga/<vorlage>.json --clip-start 4 --clip-duration 20 --out output/liga/probe.mp4
```

**Wie eine Strecke aussieht:** `src/scenarios/knockout/levels/clockwork.js` ist das Muster. Eine Etappe ist eine
Bauanleitung `build(b, c)` in Welt-Koordinaten; sie beginnt am Ausgang der vorigen (`c.prev.exit`) und gibt `path`,
`sch`, `entry`, `exit` zurück. Anmelden mit `register({ id, title, cast: 'league24', look, quota, sections, … })`,
dazu je eine Zeile in `index.html` und `scripts/knockout-lab.mjs`.

**Fallstricke, die schon einmal Zeit gekostet haben:**

1. **„Klemmende“ Murmeln sind meist ungezählte Murmeln.** Zuerst die Positionen ausgeben, nicht die Maße ändern.
   Schnelle Murmeln springen über die Einlaufwand der Schleuse; der Hals über der Schleuse muss geschlossen sein
   (`funnel` in `clockwork.js`).
2. **Jedes Aus muss gezählt werden.** Wer das Rennen verlässt, ohne dass `markOut` läuft, hält die Schleuse offen, bis
   die Zeit der Etappe abläuft. Das gilt für jeden Greifer, jede Verwandlung, jede Rückkehr. Dafür gibt es in jedem
   Test die Prüfung „keine Murmel sitzt fest, keine Etappe läuft in die Zeitgrenze“.
3. **Gruben sind Rechtecke.** Unter einem geneigten Deck braucht es mehrere überlappende Stücke über die ganze
   Breite, nicht nur unter den Löchern.
4. **Ein Teil, das nicht mehr stößt, muss man das ansehen.** Besser: Es stößt weiter und nur die Gefahr ruht.
5. **Engstellen** innen mindestens 2,2 Murmeln breit. Drehkreuz in einer Spur, Kippbrett und Band als Hauptweg
   stauen (Designbuch 5.1).
6. **Referenz-Hashes** nie neu schreiben. Neue Fähigkeiten greifen nur, wenn ein Level sie nennt; danach
   `npm run golden`.
7. **Probe-Export:** Vorlagen mit eigener Länge beachten `--duration` nicht. Immer `--clip-start` und
   `--clip-duration`. Nie zwei Exporte hintereinander ketten.
8. **Casting mit denselben Einstellungen wie der Export** (Vorspann an oder aus), sonst ist es ein anderer Lauf.
9. **Windows:** Heredocs mit Rückstrichen oder Apostrophen gehen kaputt. Commit-Text und Pull-Request-Text als Datei
   schreiben und mit `-F` oder `--body-file` übergeben.
10. **`art.js`** kennt `TAU` und `PI_2`, kein `PI`.
11. **Nur Seed-Zufall** (`EBS.RNG`). Welche Tür, welches Loch, welche Kiste: aus dem Seed der Etappe (`b.rng`, je Etappe gesetzt in `level.js`).
12. **Kein voller `npm test`** ohne Auftrag; nur die betroffene Testdatei und einmal die Referenz-Hashes.

**Was ohne Rückfrage geht:** Maße, Takte und Reihenfolge innerhalb einer Etappe nach Messung ändern; ein Teil
streichen, das die Messwerte nicht schafft (mit Grund im Bericht); Namen im Programm. **Was eine Rückfrage braucht:**
alles zur Optik (Vorschau), neue Regeln mit Wirkung auf die Wertung, jeder Export über 20 Sekunden, jeder Merge.

**Bericht je Paket** unter `docs/` mit Umfang, Messwerten, Grenzen und dem, was gelaufen ist und was nicht. ROADMAP,
CHANGELOG, Abschnitt 0 hier und Abschnitt 0 im Masterplan im selben Pull Request nachziehen.

## 15 · Was sich gegenüber dem Designbuch ändert

| Stelle im Designbuch | Bisher | Jetzt |
|---|---|---|
| 3.1 Wie man ausscheidet | fünf Formen | sieben Familien mit 28 Arten (Abschnitt 3) |
| 3.4 Ideen-Speicher: Second Chance | Nebenrennen der Ausgeschiedenen, groß | Gefängnistür und Glücksfach, klein (G3, G5); das Nebenrennen bleibt im Speicher |
| 5.3 „Boosts für einzelne Murmeln: nicht gewollt“ | verboten | bleibt verboten; **Fundstücke** (G14), die an einem Ort liegen und der Ersten gehören, sind eine Geschmacksfrage |
| 5.3 „Lose Teile“ | verboten | bleibt; Dominosteine fallen nach Zeit (N40), Murmeln schieben sie nicht |
| 9.1 Messwerte | Tempo und Dichte | dazu die Vielfalts-Pflicht (Abschnitt 2) |
| 7 Strecken | Etappen mit Hauptmechanik | jede Etappe bekommt beim Bau Glück oder Pech aus dem Katalog |
| N6 THE PRESS „sperrt, quetscht nicht“ | nur sperren | bleibt Standard; FLATTENED (A21) ist eine Geschmacksfrage |

## 16 · Geschmacksfragen (gesammelt für Stopp 1)

1. Wie frech darf ein Aus sein? Empfehlung: Kuckuck, Greifarm, Ufo, Frosch, Eisblock ja; **platt gedrückt** nur, wenn
   es dir als Comic gefällt.
2. **Fundstücke** (Stern, Blase) für die Erste, die sie berührt: testen oder lassen? Empfehlung: lassen, bis der Rest
   steht.
3. **Rückkehr:** höchstens zwei je Rennen. Passt das, oder soll ein Aus endgültig sein?
4. Krone statt Schein für die Führende, Schnecke für die Letzte?
5. Welche der zehn neuen Welten zuerst? Empfehlung: Süßwaren, Raumstation, Küche.
6. Jede vierte Woche eine andere Rennform im langen Video, oder die Liga erst vier Spieltage ungestört laufen lassen?
   Empfehlung: ONE BY ONE zuerst als Short testen.
7. Die offenen Fragen aus dem Designbuch (Abschnitt 11) und dem Masterplan (Abschnitt 11) gelten weiter.

## 17 · Startauftrag für einen neuen Chat

Zum Kopieren. Er setzt voraus, dass dieser Plan abgenommen und auf `main` ist.

> Du arbeitest am Projekt Endless Battle Simulator an der Murmel-Liga. Lies zuerst `AGENTS.md`, dann
> `docs/LIGA_BAUPLAN_2026-12-05.md` ganz (der Stand der Pakete steht in Abschnitt 0), dann aus
> `docs/LIGA_DESIGNBUCH_2026-12-04.md` die Abschnitte 2, 5, 9 und 10 und den Bericht der letzten Welle
> (`docs/LIGA_WELLE2_2026-12-05.md`, Abschnitte „So ist die Galerie gebaut“ und „Messung“). Arbeite das nächste offene
> Paket aus Abschnitt 0 ab: ein Paket, ein Commit; ein Pull Request je Bündel. Neue Teile kommen als eigenes Level
> `lg-<teil>` in die Teile-Galerie und werden zuerst allein über 100 Läufe gemessen. Halte am Ende des Bündels an und
> zeige mir das Übersichtsbild, die Probe von 20 Sekunden und die gesammelten Geschmacksfragen. Merge nach `main` und
> jeder Export über 20 Sekunden brauchen meine Freigabe. Erkläre kurz und in einfachen Worten.
