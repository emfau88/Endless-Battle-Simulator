# Designbuch der Murmel-Liga: Optik, Rennablauf, Mechanismen, Strecken

**Stand:** 04.12.2026. **Status:** Entwurf. Alles zur Optik ist ein Vorschlag, bis der Nutzer eine gerenderte Vorschau
abgenommen hat. Die Etappenlisten sind Entwürfe; über Maße und Reihenfolge entscheidet die Messung.

Der [Masterplan](MASTERPLAN_2026-12-04.md) sagt, **was** der Kanal zeigt und **warum**. Dieses Buch sagt, **wie die
Videos aussehen, wie ein Rennen abläuft und was darin passiert**. Es ist die Vorgabe für jeden, der eine Strecke
baut, auch für einen neuen Chat ohne Vorwissen.

## 0 · Wo was steht

Vieles zur Qualität ist schon entschieden und gemessen. Es steht in den älteren Plänen und gilt weiter. Dieses Buch
fasst es zusammen und ergänzt, was für die Liga neu ist.

| Thema | Gilt weiter aus | Neu in diesem Buch |
|---|---|---|
| Regeln für Action (viele Murmeln, offene Strecke, nie Stillstand) | [Gesamtlevel-Plan](MARBLE_KNOCKOUT_GESAMTLEVEL_PLAN_2026-11-25.md), Abschnitt 1.2 | Aufbau in drei Akten, Etappen-Typen (Abschnitt 2 und 4) |
| Tempo, Quoten, Messwerte | [Rush-Plan](MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md), Abschnitt 1 und 2 | Werte für 24 Murmeln und 12 Etappen (Abschnitt 2 und 9) |
| Baukasten mit Startwerten | [Knockout-Plan](MARBLE_KNOCKOUT_PLAN_2026-11-25.md), Abschnitt 2 | Einordnung nach Feldgröße, 19 neue Mechanismen (Abschnitt 5) |
| Stilbibel „Holz & Abendlicht“, Ton | Knockout-Plan, Abschnitt 6 und 7 | Welten je Spieltag, Regeln für helle Welten (Abschnitt 6) |
| Casting und verdeckte Regie | `scripts/knockout-casting.mjs`, Gesamtlevel-Plan Abschnitt 8 | Regie über die ganze Saison (Abschnitt 3.3) |
| Strecken | Berichte zu THE GAUNTLET, THE AVALANCHE, TOY TOWER | Sieben Strecken Etappe für Etappe (Abschnitt 7) |

## 1 · Was ein Rennen spannend macht

Sieben Quellen von Spannung. Jede Strecke muss alle sieben bedienen; die rechte Spalte sagt, womit.

| Quelle | Was der Zuschauer fühlt | Pflicht in jeder Strecke |
|---|---|---|
| **Favorit** | „Das ist meine.“ | Murmeln sind an Farbe und Muster zu erkennen; Namensschild an der Führenden und an der Letzten über dem Strich. |
| **Schnittlinie** | „Kommt sie noch rein?“ | Jede Etappe endet in einem Kampf um die letzten Plätze. Roter Ring für alle unter dem Strich. Kurz vor der Schleuse wird gemischt. |
| **Gefahr mit Ansage** | „Gleich passiert es.“ | Mindestens drei Etappen, in denen ein Sturz das Aus ist. Die Gefahr kündigt sich an (Lämpchen, Blinken, Schwung holen). |
| **Glück und Können im Wechsel** | „Jetzt kann alles kippen.“ | Glücks-Etappen (Nagelfeld, Fächer) und Tempo-Etappen (Abfahrt, Sprung) wechseln sich ab. |
| **Aufholjagd** | „Sie ist noch nicht weg.“ | Mindestens zwei Stellen mit zwei Wegen (kurz mit Risiko, lang und sicher) und ein Heber, an dem sich das Feld wieder sammelt. |
| **Schauwert** | „Das will ich sehen.“ | Jede Etappe hat **einen** Moment, den man in einem Satz erzählen kann. Jede Strecke hat ein Erkennungszeichen, das es nur dort gibt. |
| **Knappes Ende** | „Wer gewinnt?“ | Das Finale ist bis zur letzten Sekunde offen: offene Zielgerade oder Überleben in der Arena. |

Was Spannung zerstört und deshalb verboten ist: Warten ohne Bewegung, Schlangen in einer Spur, eine Spitze, die
uneinholbar davonzieht, und Gefahren, die immer dieselben treffen (zum Beispiel immer die Ersten oder immer die
Letzten).

## 2 · Ablauf eines Rennens

### 2.1 Drei Akte und ein Finale

Ein Liga-Rennen im Querformat hat **12 Etappen** und rund **24 Murmeln**. Die Messung vom 27.11. hat gezeigt: Breite
Etappen vertragen ein großes Feld, enge verstopfen. Deshalb stehen die breiten vorn und die engen, kniffligen hinten.

| Akt | Etappen | Feld | Was hier hingehört | Gefühl |
|---|---|---|---|---|
| **1 · Masse** | 1 bis 4 | 24 → 16 | Breite Etappen, in denen alle zugleich durcheinanderrollen. | Gewimmel, „wo ist meine?“ |
| **2 · Prüfung** | 5 bis 8 | 16 → 10 | Das Erkennungszeichen der Strecke, Gefahren, ein Heber. | Jede Etappe kostet jemanden. |
| **3 · Enge** | 9 bis 11 | 10 → 6 | Knifflige Mechanik, die nur mit wenigen Murmeln läuft. | Man kennt jetzt jede einzelne. |
| **Finale** | 12 | 6 → Platz 1 bis 3 | Eine der Finale-Arten aus Abschnitt 3.2. | Alles offen bis zum Schluss. |

Startwert für die Quote (wer nach der Etappe noch drin ist): `22, 20, 18, 16, 14, 12, 11, 10, 8, 7, 6, 1`. Gefahren-
Etappen dürfen mehr herausnehmen; die Etappe danach nimmt dann entsprechend weniger.

Der **Sprint** im Hochformat hat 4 Etappen und dasselbe Feld: `14, 10, 7, 1`. Er nimmt die zwei oder drei besten
Etappen der Strecke und ein Finale.

### 2.2 Aufbau einer Etappe

Jede Etappe hat dieselben vier Teile. So bleibt das Rennen lesbar, auch wenn die Mechanik jedes Mal neu ist.

1. **Einfall:** Das Feld fällt gemeinsam aus der Schleuse der vorigen Etappe.
2. **Hauptmechanik:** der eine Moment, um den es in dieser Etappe geht.
3. **Mischer:** kurz vor der Schleuse ein Teil, das die Reihenfolge neu würfelt (Nagelfeld, Trichter, Drehkreuz).
4. **Schleuse:** Wer drin ist, ist weiter. Die Lampen zeigen, wie viele Plätze noch frei sind.

### 2.3 Tempo (gilt für jede neue Strecke)

| Regel | Short | Langvideo |
|---|---|---|
| Erste rollende Murmel | in der ersten Sekunde | nach höchstens 5 s |
| Dauer einer Etappe (Median) | höchstens 13 s | höchstens 15 s, längster Lauf 18 s |
| Etwas Neues im Bild | alle 4 bis 6 s | alle 8 bis 12 s |
| Die Spitze steht still | höchstens 1,5 s | höchstens 3 s |
| Eine einzelne Spur am Stück | höchstens 1,5 s | höchstens 1,5 s |
| Engstellen | innen mindestens 2,2 Murmeln breit, oder zwei Wege nebeneinander | ebenso |
| Freigabe nach dem Schließen | 0,5 s | 0,6 s |
| Länge eines Rennens | 30 bis 40 s | rund 3 bis 3,5 min |

Ein Spieltag mit zwei Rennen und Rahmen kommt damit auf rund 7 bis 8 Minuten. Ein drittes Rennen ist die erste
Stellschraube, wenn längere Videos getestet werden sollen.

### 2.4 Was im Bild steht

Wenig, kurz, englisch, höchstens eine Einblendung alle 4 Sekunden:

- zu Beginn jeder Etappe ihr Name und die Quote, zum Beispiel `THIN ICE · TOP 18`
- beim Ausscheiden der Name: `COMET IS OUT`, bei mehreren `COMET, BEE & RUBY ARE OUT`
- seltene Ausrufe: `NEW LEADER: TIGER`, `+6 PLACES!`, `PHOTO FINISH`, `TRAPS CLOSED`
- nach jeder Schleuse die Leiste `STILL IN` (nur Langvideo), einmal je Rennen `YOUR MARBLE IS OUT? PICK A NEW ONE`

## 3 · Rennformen

Abwechslung entsteht nicht nur durch Bauteile, sondern auch dadurch, **wie** man ausscheidet und **wie** das Rennen
endet.

### 3.1 Wie man ausscheidet

| Form | Was passiert | Stand |
|---|---|---|
| **Schleuse** | Wer zu spät kommt, rollt über den Deckel ins Aus. | vorhanden, Standard |
| **Sturz** | Wer in einer Gefahren-Etappe fällt, ist sofort raus. Sind genug gefallen, schließen die Gefahren. | vorhanden |
| **Jäger** | Etwas kommt von hinten (Walze, Schneeball). Wen es einholt, der ist raus. | neu, Paket L9; als einzelne Etappe früher möglich |
| **Glücksfach** | Am Ende eines Nagelfelds liegen Fächer: schnell, langsam, raus. | neu, aus vorhandenen Teilen |
| **Überleben** | Arena im Finale: Wer von der Plattform fällt, ist raus; die Letzte gewinnt. | neu, braucht eine eigene Wertung |

### 3.2 Finale-Arten

Jede Strecke der Saison bekommt eine andere, damit nicht jedes Video gleich endet.

| Art | Ablauf | Vorhanden |
|---|---|---|
| **Sprint** | Starttor sammelt das Feld, dann Nagelfeld und offene Zielgerade. Fotofinish möglich. | ja (THE AVALANCHE) |
| **Drehbühne** | Drehendes Labyrinth, dann kurze Zielgerade. | ja (TRAP TOWER) |
| **Ringausbruch** | Gegenläufige Ringe mit Schlitzen, dann Steilabfahrt. Höchstens fünf Murmeln. | ja (THE TOWER) |
| **Sprung** | Letzter großer Sprung auf die Zielbahn; wer zu kurz springt, verliert Zeit, nicht das Rennen. | Teile ja |
| **Arena** | Überleben auf einer Scholle, die kippt und schrumpft. | neu |
| **Verfolgung** | Zielgerade mit dem Jäger im Nacken. | neu (L9) |

### 3.3 Regie über die Saison

Die verdeckte Regie ist gewünscht: Wir wählen aus vielen echten Läufen die spannenden aus, die Physik bleibt
unberührt. Für die Liga kommt eine Ebene dazu. Das Casting achtet zusätzlich darauf:

- In vier Spieltagen gewinnen mindestens drei verschiedene Murmeln einen Spieltag.
- Vor dem letzten Spieltag können noch mindestens vier Murmeln Meister werden.
- Jede Murmel hat bis zur Saisonmitte mindestens einmal ein Finale erreicht.
- Rennen 2 eines Spieltags entscheidet die Tageswertung (gibt es schon, `--series`).

### 3.4 Ideen-Speicher (noch nicht entschieden)

| Idee | Wozu | Aufwand |
|---|---|---|
| **Second Chance:** Zur Rennmitte fahren die bisher Ausgeschiedenen ein kurzes Nebenrennen; die Siegerin kehrt zurück. | Wer seinen Favoriten früh verliert, schaut weiter. | groß, neue Regel |
| **Umgekehrte Startaufstellung** in Rennen 2. | Die Verlierer von Rennen 1 bekommen eine Chance; neue Geschichte. | klein |
| **Gast-Kader** (Monate, Planeten, Früchte) als Sonderfolge. | Gegenprobe, ob ein bekanntes Thema mehr zieht. | klein |
| **Team-Wertung:** je vier Murmeln bilden eine Farbfamilie. | Zweite Ebene zum Mitfiebern. | mittel |

## 4 · Etappen-Typen

Jede Etappe hat genau eine Rolle. Die Rolle steht in der Etappenliste jeder Strecke.

| Typ | Was passiert | Beispiele |
|---|---|---|
| **Masse** | Alle zugleich, breit, wild. | Nagelwand, Fallschacht, Trampoline, Bumper-Feld |
| **Glück** | Der Zufall sortiert neu. | Glücksfächer, Klappweichen-Raster, Drehbühne |
| **Sieb** | Gefahr, Sturz zählt. | Falltüren, Kehrarme, dünnes Eis, Pendel |
| **Takt** | Wer den Rhythmus trifft, kommt durch. | Presse, Schiebetore, Drehkreuze, Hemmung |
| **Wahl** | Zwei Wege: kurz mit Risiko oder lang und sicher. | Weiche, Rohre, Druckplatte |
| **Flug** | Ein Sprung entscheidet. | Sprungschanze, Buckelpiste |
| **Heber** | Das Feld fährt gemeinsam nach oben und sammelt sich. | Riesenrad, Treppenheber |
| **Flucht** | Die Strecke bricht weg oder ein Jäger kommt. | Einsturz-Brücke, Schneeball |
| **Tempo** | Freie Abfahrt, das Feld zieht sich auseinander. | Treppe, Eisrutsche |
| **Finale** | Siehe Abschnitt 3.2. | |

Regeln für die Reihenfolge:

- Nie zweimal derselbe Typ hintereinander.
- Nach jedem **Sieb** folgt eine Etappe ohne Gefahr.
- Nach **Tempo** folgt etwas, das das Feld wieder zusammenführt (Glück, Takt oder Heber).
- Das Erkennungszeichen der Strecke liegt im zweiten Akt, damit es im Vorschaubild und in der Mitte des Videos steht.
- Im Short kommt die erste Gefahr spätestens in der zweiten Etappe.

## 5 · Mechanismen

### 5.1 Vorhanden und gemessen

Alle diese Teile gibt es im Baukasten (`src/scenarios/knockout/elements.js`). Die Feldgröße ist ein Erfahrungswert:
So viele Murmeln liefen in den gemessenen Strecken ohne Stau durch dieses Teil. Mehr ist nicht verboten, muss aber
erst einzeln gemessen werden (Abschnitt 10).

| Teil | Erprobt mit großem Feld (bis 24) | Erprobt nur mit kleinem Feld | Bemerkung |
|---|---|---|---|
| Nagelfeld mit Bumpern | ja | | bester Mischer |
| Startkäfig in zwei Reihen | ja | | |
| Falltüren | ja | | Sieb mit Vorwarnung |
| Klappweichen-Raster (FLIPPERS) | ja | | |
| Wellenboden (THE WAVE) | ja | | Feld kommt auf einer Seite an: danach kein enger Einlauf |
| Breite Treppe, Fallschacht | ja | | |
| Trampoline | ja | | zwei Reihen, nicht drei |
| Sprungschanze | bis 14 | | Anlauf steil, sonst rollen alle nur über die Kante |
| Kehrarme über Löchern (SWEEPERS) | bis 16 | | |
| Wandernde Böden | bis 12 | | drei Böden, nicht vier |
| Drehbühne (ROTATING MAZE) | | bis 9 | |
| Einsturz-Brücke | | bis 12 | feste Fangbahn davor |
| Riesenrad | | bis 14 | vier bis fünf je Gondel |
| Weiche mit zwei Wegen | | bis 8 | |
| Trommel | | bis 8 | |
| Pendelhämmer auf einer Spur | | bis 7 | nie gleich am Anfang der Bahn |
| Ringe | | bis 5 | zwei Ringe, nicht drei |
| Drehkreuz in einer Spur | | bis 6 | staut sonst das ganze Feld |
| Kippbrett | | bis 8 | langsam; nur kurz und mit Grundneigung |
| Förderband, Kolben, bewegte Plattform | | | nie als Hauptweg, nur als Störung am Rand |

### 5.2 Neu: die Palette

Neunzehn neue Mechanismen. **Aufwand:** klein = aus vorhandenen Teilen neu zusammengesetzt; mittel = ein neuer
Baustein; groß = neue Regel oder neue Fähigkeit der Simulation. Jede neue Mechanik wird zuerst allein gemessen
(Abschnitt 10).

| Nr. | Name im Video | Typ | Was man sieht | Warum es spannend ist | Aufwand | Feld |
|---|---|---|---|---|---|---|
| N1 | **LUCKY SLOTS** | Glück | Nagelfeld, darunter sieben Fächer mit Schildern: FAST (Rutsche nach vorn), SLOW (Umweg), OUT (Grube mit Deckel). | Man sieht die eigene Murmel auf ein Fach zuhüpfen und hält die Luft an. | klein | bis 24 |
| N2 | **THIN ICE** | Sieb | Boden aus Platten. Jede trägt zwei Murmeln, bekommt einen Riss und bricht unter der dritten. | Die Gefahr wandert und trifft nicht immer dieselben. Die Ersten sind sicher, das Mittelfeld zittert. | mittel | bis 24 |
| N3 | **TURNSTILE ROW** | Takt | Vier Drehkreuze nebeneinander über die ganze Breite, zweite Reihe versetzt. | Das Klack-klack der Drehkreuze ohne Schlange: Vier Wege zugleich, jede Murmel sucht sich ihren. | klein | bis 24 |
| N4 | **GEAR WALL** | Glück | Vier Paare gegenläufiger Zahnräder. Die Murmeln fahren in den Zahnlücken nach unten. | Sehr „satisfying“: Jede Lücke nimmt genau eine mit. Wer die nächste Lücke verpasst, verliert einen Takt. | mittel | bis 18 |
| N5 | **PENDULUMS** | Sieb | Breites Deck mit zwei Spuren, darüber drei große Pendel, dazwischen Löcher. | Man sieht das Pendel Schwung holen. Ein Treffer wirft zurück oder ins Loch. | klein | bis 20 |
| N6 | **THE PRESS** | Takt | Drei Stempel senken sich im Takt auf eine breite Bahn. Sie sperren, sie quetschen nicht. | Wer knapp durchschlüpft, gewinnt drei Plätze; wer wartet, verliert sie. | klein | bis 18 |
| N7 | **SORTER** | Sieb | Kolben schieben von der Seite über eine breite Bahn. Wer erwischt wird, fällt in die Rinne REJECTED. | Die Maschine „sortiert aus“; jeder Hub kann die eigene Murmel treffen. | klein | bis 18 |
| N8 | **BUCKET LINE** | Glück | Drei Eimer sammeln je vier Murmeln, kippen dann und schütten sie gemeinsam aus. | Große gemeinsame Momente; wer zuletzt in den Eimer fällt, liegt beim Ausschütten oben und ist vorn. | mittel | bis 16 |
| N9 | **STAIR LIFT** | Heber | Breite Stufen heben und senken sich abwechselnd und tragen das Feld nach oben. | Ruhiger Moment zum Durchzählen: Wer ist noch dabei? Danach geht es gemeinsam weiter. | mittel | bis 14 |
| N10 | **BOUNCE HOUSE** | Glück | Geschlossener Raum mit federndem Boden und federnden Wänden, Ausgang oben in der Ecke. | Alles hüpft, eine nach der anderen springt heraus. Lustig und unberechenbar. | klein | bis 20 |
| N11 | **CROSSING** | Takt | Ein Zug aus Klötzen fährt im Takt quer über die Bahn. Wer getroffen wird, landet auf der unteren, langsameren Spur; als Gefahr schiebt der Zug sie ins Depot, und sie ist raus. | Wie eine Straße überqueren: Man sieht die Lücke kommen. | klein | bis 18 |
| N12 | **MUSIC STAIRS** | Tempo | Breite Treppe; jede Stufe spielt beim Aufprall einen weichen Ton. | Das Feld spielt eine kleine Melodie. Stark für den Ton und für Kinder. | klein | bis 24 |
| N13 | **PRESSURE PLATE** | Wahl | Die erste Murmel auf der Platte öffnet für zwei Sekunden eine Abkürzung. | Die Führende öffnet den Weg für ihre Verfolger: Plötzlich sind drei andere vorn. | mittel | bis 14 |
| N14 | **SNOWBALL / BOULDER** | Flucht | Eine große Walze rollt auf langer Abfahrt hinter dem Feld her. Wen sie einholt, der ist raus. | Der stärkste Flucht-Moment; man sieht den Abstand schrumpfen. | groß (L9) | bis 16 |
| N15 | **ARENA** | Finale | Sechs Murmeln auf einer Scholle, die kippt und von beiden Enden her schrumpft. Die Letzte gewinnt. | Ein Finale ohne Ziellinie: Jede Sekunde kann die Führende fallen. | groß | bis 6 |
| N16 | **MOGULS** | Flug | Steile, breite Abfahrt mit Buckeln; das Feld hebt immer wieder ab. | Viele kleine Sprünge, ständig Überholungen in der Luft. | klein | bis 24 |
| N17 | **ESCAPEMENT** | Takt | Ein Anker wippt im Sekundentakt und lässt je Tick zwei Murmeln auf zwei Spuren durch. | Tick-tack als Rhythmus des Rennens; wer den Tick trifft, ist durch. | mittel | bis 12 |
| N18 | **KICKBACKS** | Glück | Trichter mit kurzen Schlägern an den Seiten, die Murmeln wieder nach oben werfen. | Wer fast durch war, fliegt zurück ins Gewimmel. | klein | bis 14 |
| N19 | **THE BOWL** | Masse | Große Schüssel; das Feld schwappt hin und her, im Boden öffnet im Takt ein Ausgang. | Ein ruhiger, hübscher Moment mit plötzlichem Ende. | klein | bis 20 |

### 5.3 Was nicht geht oder nicht gewollt ist

| Idee | Warum nicht |
|---|---|
| Lose Teile, die von Murmeln geschoben werden (Dominosteine, Kisten, Wippen mit Gewicht) | Bewegte Teile folgen der Zeit oder einem Ereignis; Murmeln bewegen sie nicht. Lösung: Teile, die auf ein **Ereignis** reagieren (Eimer kippt nach der vierten Murmel). |
| Wasser, Seile, Wind | Die Simulation kennt keine Flüssigkeit und keine Kraftfelder. Wind wäre eine neue Fähigkeit: erst nach einer Probe. |
| Teleporter, umgekehrte Schwerkraft | Man kann den Weg nicht mehr verfolgen. |
| Boosts und Power-ups für einzelne Murmeln | Sieht unfair aus. Alles wirkt auf jede Murmel gleich. |
| Bildwackeln, Zeitlupe, Explosionen | Entschieden: Sieg mit Konfetti, kein Wackeln, keine Zeitlupe. |
| Strecken, Figuren oder Namen anderer Kanäle und Spiele nachbauen | Wir übernehmen Formate, keine Inhalte. |

## 6 · Optik

### 6.1 Grundregeln (gelten in jeder Welt)

1. **Die Murmeln sind das Hellste und Bunteste im Bild.** Nichts im Hintergrund konkurriert mit ihnen.
2. **Was sich bewegt, hat ein eigenes Material** (Metall, Messing, Signalfarbe). Man sieht sofort, was gleich etwas
   tut.
3. **Gefahren sehen in jeder Welt gleich aus:** gelb-schwarzer Rand, Lämpchen rot (aktiv) oder grün (sicher).
4. **Der Hintergrund zeigt den Fortschritt:** Er verändert sich mit der Tiefe; im Finale liegt ein goldener Schimmer.
5. **Lesbar vor prächtig.** Im Zweifel weniger Dekor.
6. **Jede Welt hat ein Bahnmaterial, ein Material für bewegte Teile, einen Hintergrund und eine Klangfarbe.** Mehr
   nicht.
7. **In hellen Welten** (Spielzeug, Schnee) bekommen Murmeln und Schrift einen dunklen Rand und Bahnen eine dunkle
   Kante.

### 6.2 Welten

Jede Strecke spielt in einer Welt. Farben sind Startwerte für die Vorschau.

| Welt | Strecke | Hintergrund | Bahn | Bewegte Teile | Dekor | Stand |
|---|---|---|---|---|---|---|
| **Holz & Abendlicht / Kaminzimmer** | THE AVALANCHE | dunkler Verlauf, warme Lampen | Honigholz | gebürstetes Metall, Messing | Gerüst aus dunklem Holz | vorhanden, abgenommen |
| **Spielzeugzimmer** | TOY PARK | Himmel hellblau bis rosa, Wolken | buntes Plastik | Gelb, Pink | Bällebad, Bauklötze | vorhanden, abgenommen |
| **Uhrwerk** | CLOCKWORK | Dunkelgrün `#14251f` bis `#0e1a17` | Nussholz `#8a5a33` mit Messingkante | Messing `#e0b64a`, dunkel `#9a7424` | große Zahnräder im Hintergrund, 6 bis 8 % Deckkraft, langsam drehend | neu |
| **Fabrik** | THE FACTORY | Stahlgrau-Blau `#1b2630` bis `#121a22` | Stahlblau `#6f8797`, helle Oberkante | Signalgelb `#f2b632` mit schwarzen Streifen | Rohre, leise Dampfwölkchen | neu |
| **Arcade** | PINBALL | Nachtblau `#151336` bis `#0c0b22` | Grauviolett `#4b4a7a` mit dünner heller Kante `#6fe3e6` | Magenta `#ff5fa8`, Gelb | Lämpchen, die bei einem Treffer kurz weich aufleuchten; kein Blitzen | neu |
| **Polarnacht** | FROZEN PEAK | Tiefblau `#0f2238` bis `#081421`, Nordlicht ganz zart | Eis `#cfe8f5` mit weißer Kante | helles Holz, Seil-Optik | Schneeflocken sehr sparsam | neu; Gegenvorschlag „Schneetag“ (hell) in der Vorschau |
| **Tempel** | LOST TEMPLE | Dunkelgrün `#1c2a1d` bis `#101a12` | Sandstein `#b9a37a` mit Mooskante `#5f8a4a` | dunkles Holz, Bronze | Fackeln als warme Lichtkreise, Ranken | neu |
| **Stadion** | GRAND FINAL | Dunkelviolett `#1a1626` mit goldenem Schimmer | Weiß und Gold | Gold | Lichterreihen, Konfetti | neu |

Jede neue Welt kommt zuerst als **gerenderte Vorschau** in zwei Fassungen, je im Hoch- und im Querformat, mit
derselben Szene und allen 24 Murmeln im Bild. Nach der Wahl kommt ein kleines Referenzbild nach `docs/reference/`.

### 6.3 Murmeln

- **Farbe und Muster tragen die Wiedererkennung**, nicht Text. Die Murmeln rollen wirklich; ein Muster dreht sich mit.
  Geeignet sind Bänder, Streifen, Punkte und Wirbel. Zahlen und Buchstaben auf der Murmel wären ständig verdreht: Die
  Nummer steht nur auf dem Namensschild.
- **Erkennbar bei 24 E Radius** (Langvideo) und 28 E (Short). Was man bei dieser Größe nicht unterscheidet, fliegt aus
  dem Kader.
- **Zwei ähnliche Farben nie ohne Unterschied im Muster** (bisher: weißes Band).
- **Markierungen:** Schein an der Führenden, roter Ring unter dem Strich. Mehr Markierungen gibt es nicht.
- **Augen** (wie im Spielzeugzimmer) sind eine offene Geschmacksfrage für die Liga: Sie machen aus Murmeln Figuren,
  rücken das Video aber näher an Kinder-Inhalte.

### 6.4 Effekte

| Erlaubt, dezent | Nicht |
|---|---|
| Konfetti beim Sieg | Zeitlupe |
| Schein an der Führenden | Bildwackeln |
| Staubwölkchen, wenn etwas fällt | Explosionen, Blitze, Stroboskop |
| kurzes Nachgeben und Aufleuchten bei einem Treffer | Partikel, die Murmeln verdecken |
| seltene Ausrufe wie `BOING!` (rund jeder achte Treffer) | Schrift bei jedem Treffer |

Jeder Effekt hängt nur an der Zeit und an Ereignissen der Simulation (Seek-Regel).

### 6.5 Kamera

- **Langvideo:** ruhige Fahrt, die dem Feld folgt und in Fahrtrichtung vorausschaut. Große Momente (Riesenrad,
  Einsturz, Sprung, Jäger) bekommen eine eingerichtete Totale.
- **Short:** Die Kamera folgt dem Feld den Turm hinab.
- Lieber etwas weiter als zu eng. Jedes Aus ist im Bild.
- Nie: einzelnen Hüpfern folgen, schnelle Zooms, Schnitte, Drehen, Bild außerhalb der Welt.

### 6.6 Anzeige für die Liga (Startwerte für die Vorschau in Paket L3)

| Teil | Langvideo | Short |
|---|---|---|
| Namensschild | kleines Schild mit Nummer und Name über der Führenden und über der Letzten über dem Strich | nur über der Führenden |
| `STILL IN` | nach jeder Schleuse 2,5 s lang oben mittig: Reihe aller 24 Murmeln als Punkte, Ausgeschiedene grau | keine |
| `PICK A NEW ONE` | einmal, nach Etappe 6 | einmal, nach Etappe 2, mittig, 1,5 s |
| Kader-Tafel | am Anfang rund 10 s: 4 × 6 Murmeln mit Namen | keine; die Frage steht im ersten Bild über dem Startkäfig |
| Tabelle | am Ende: Podest, Tagespunkte, Saisonstand | Sieger mit Name, sonst nichts |
| Fest im Bild | Etappe und Zahl der Verbliebenen oben, Streckenleiste unten | nichts |

### 6.7 Ton

- Weich und leise, feste Mischung, begrenzte Dichte. Das Hörurteil liegt beim Nutzer.
- Jede Welt bekommt **eine Klangfarbe** für den Aufprall: Holz (weiches „tock“), Plastik (dumpfes „pock“), Messing
  (gedämpfter Glockenton), Stahl (kurzes, tiefes „tonk“), Eis (weiches, hohes „tick“, nicht klirrend), Stein (dumpf).
- Jedes Erkennungszeichen hat **einen eigenen Klang** (Ratschen der Zahnräder, Zischen der Presse, Feder des
  Trampolins).
- Neue Dateien nach `assets/audio/` mit Lizenznachweis.

## 7 · Strecken der Saison 1

Geändert gegenüber der ersten Fassung des Masterplans: **THE GAUNTLET fällt als Liga-Strecke weg.** Mit 24 Murmeln
verstopft er (Messung vom 27.11.: Anstöße in acht von acht Läufen). Seine besten Etappen (Riesenrad, Einsturz,
Pendelhämmer, Ringe) wandern in neue Strecken, und zwar nach hinten, wo das Feld klein genug ist. THE GAUNTLET und
THE TOWER bleiben unverändert im Programm.

| Spieltag | Strecke | Welt | Erkennungszeichen | Finale-Art | Sprint | Aufwand |
|---|---|---|---|---|---|---|
| 1 | **THE AVALANCHE** | Kaminzimmer | Lawine aus dem Käfig, Kehrarme | Sprint | TRAP TOWER | klein, Strecke vorhanden |
| 2 | **TOY PARK** | Spielzeugzimmer | Sprung über das Bällebad | Sprung | TOY TOWER | mittel, Turm vorhanden |
| 3 | **CLOCKWORK** | Uhrwerk | Riesenrad und Zahnradwand | Drehbühne | CLOCK TOWER | groß |
| 4 | **THE FACTORY** | Fabrik | Presse und Sortierer | Sprint | FACTORY TOWER | groß |
| 5 | **PINBALL** | Arcade | Bumper-Stadt und Glücksfächer | Ringausbruch zu fünft | BUMPER TOWER | groß |
| 6 | **FROZEN PEAK** | Polarnacht | Dünnes Eis und die schrumpfende Scholle | Arena | ICE TOWER | groß, mit einer neuen Regel |
| 7 | **LOST TEMPLE** | Tempel | Felskugel und Hängebrücke | Verfolgung | TEMPLE TOWER | groß |
| 8 | **GRAND FINAL** | Stadion | Die beste Etappe aus jeder Strecke | Sprint, drei Rennen | FINAL TOWER | mittel |

⚠ heißt: Gefahr, ein Sturz zählt als Aus. „neu“ verweist auf die Nummer in Abschnitt 5.2. Wo eine Etappe mit etwas
mehr Murmeln geplant ist, als in Abschnitt 5.1 erprobt, entscheidet die Einzelmessung; notfalls tauscht sie den
Platz mit einer Nachbarin.

### 7.1 THE AVALANCHE (Spieltag 1, vorhanden)

Alle zwölf Etappen gibt es und sie sind gemessen. Für die Liga ändert sich nur das Feld (24 Murmeln aus dem Kader) und
die Quote.

| Nr. | Etappe | Typ | Der Moment |
|---|---|---|---|
| 1 | THE AVALANCHE | Masse | Der Käfig öffnet, alle stürzen durch die Nagelwand. |
| 2 | TRAPDOORS ⚠ | Sieb | Platten blinken und klappen auf. |
| 3 | FLIPPERS | Glück | Das Raster wirft jede Murmel hin und her. |
| 4 | THE STAIRS | Tempo | Fünf Treppen, viele Sprünge. |
| 5 | BIG DROP | Masse | Freier Fall durch Stifte und Bumper. |
| 6 | SWEEPERS ⚠ | Sieb | Kehrarme schieben das Feld über Löcher. |
| 7 | PINBALL | Glück | Dach teilt den Strom, Bumper mischen. |
| 8 | SHIFTING FLOORS ⚠ | Sieb | Böden gleiten, Lücken gehen auf und zu. |
| 9 | THE WAVE | Tempo | Der Wellenboden trägt das Feld. |
| 10 | ROTATING MAZE | Glück | Wer findet den Ausgang der Drehbühne? |
| 11 | SPLIT | Wahl | Die Weiche schickt abwechselnd links und rechts. |
| 12 | GRAND FINAL | Finale: Sprint | Starttor, Nagelfeld, offene Zielgerade. |

Sprint **TRAP TOWER** (vorhanden): TRAPDOORS ⚠, THE WAVE, FLIPPERS, FINAL mit Drehbühne.

### 7.2 TOY PARK (Spieltag 2)

Gefühl: Kinderzimmer, alles hüpft und klingt. Die Gefahr ist ein Bällebad, kein Abgrund.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | BALL DROP | Masse | Käfig auf, bunte Stifte und Bumper. | vorhanden |
| 2 | TRAMPOLINES | Flug | Zwei Reihen Trampoline, das ganze Feld in der Luft. | vorhanden |
| 3 | MUSIC STAIRS | Tempo | Jede Stufe spielt einen Ton. | neu N12 |
| 4 | BOUNCE HOUSE | Glück | Hüpfburg mit Ausgang oben in der Ecke. | neu N10 |
| 5 | CROSSING ⚠ | Takt | Ein Klötzchen-Zug fährt quer über die Bahn; wen er erwischt, den nimmt er mit ins Depot. | neu N11 |
| 6 | BIG JUMP ⚠ | Flug | Schanze über das Bällebad; wer zu langsam ist, landet darin. | vorhanden |
| 7 | FLIPPERS | Glück | Raster aus Klappweichen. | vorhanden |
| 8 | BLOCK BRIDGE ⚠ | Flucht | Brücke aus Bauklötzen fällt hinter dem Feld zusammen. | vorhanden (Einsturz-Brücke) |
| 9 | CATERPILLAR | Tempo | Der Wellenboden als Raupe. | vorhanden (THE WAVE) |
| 10 | CAROUSEL | Glück | Die Drehbühne als Karussell. | vorhanden |
| 11 | SEESAW SPLIT | Wahl | Weiche als Wippe, zwei Rutschen. | vorhanden |
| 12 | LAST JUMP | Finale: Sprung | Letzte Schanze auf die Zielbahn, Konfetti. | Teile vorhanden |

Sprint **TOY TOWER** (vorhanden): TRAMPOLINES, BIG JUMP ⚠, FLIPPERS, FINAL.

### 7.3 CLOCKWORK (Spieltag 3)

Gefühl: Im Inneren einer großen Uhr. Alles dreht sich, alles hat einen Takt. Der Ton tickt leise mit.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | WIND UP | Masse | Käfig auf, Nagelwand aus kleinen Zahnrädchen, Glocken als Bumper. | vorhanden |
| 2 | TURNSTILE ROW | Takt | Vier Drehkreuze nebeneinander, zwei Reihen. | neu N3 |
| 3 | PENDULUMS ⚠ | Sieb | Drei große Pendel über einem Deck mit Löchern. | neu N5 |
| 4 | GEAR WALL | Glück | Zahnradpaare tragen die Murmeln in den Lücken nach unten. | neu N4 |
| 5 | CUCKOO DOORS ⚠ | Sieb | Falltüren als Türchen, die zur vollen Sekunde aufspringen. | vorhanden |
| 6 | THE BIG WHEEL | Heber | Das Riesenrad hebt das Feld; Totale. | vorhanden |
| 7 | ESCAPEMENT | Takt | Der Anker lässt je Tick zwei durch. | neu N17 |
| 8 | SLIDING PLATES ⚠ | Sieb | Wandernde Böden als Uhrplatten. | vorhanden |
| 9 | THE DRUM | Glück | Trommel mit einem Ausgang. | vorhanden |
| 10 | CLOCK HANDS ⚠ | Sieb | Zwei große Zeiger streichen über eine Plattform mit Löchern. | vorhanden (Kehrarm) |
| 11 | TICK TOCK | Wahl | Die Weiche kippt bei jeder Murmel: links, rechts, links. | vorhanden |
| 12 | STRIKE TWELVE | Finale: Drehbühne | Drehbühne als Zifferblatt, dann die Zielgerade; Glockenschlag für die Siegerin. | vorhanden |

Sprint **CLOCK TOWER:** TURNSTILE ROW, GEAR WALL, PENDULUMS ⚠, STRIKE TWELVE.

### 7.4 THE FACTORY (Spieltag 4)

Gefühl: Eine Maschine prüft die Murmeln. Wer durchfällt, landet in der Rinne REJECTED.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | THE HOPPER | Masse | Großer Trichter schüttet das Feld auf zwei Decks. | vorhanden |
| 2 | BELTS | Tempo | Breites Deck mit drei kurzen Bändern, die abwechselnd vor- und zurücklaufen. | vorhanden, Band nur als Störung |
| 3 | THE PRESS | Takt | Drei Stempel senken sich im Takt. | neu N6 |
| 4 | SORTER ⚠ | Sieb | Kolben schieben in die Rinne REJECTED. | neu N7 |
| 5 | BUCKET LINE | Glück | Eimer sammeln und kippen. | neu N8 |
| 6 | FLOOR HATCHES ⚠ | Sieb | Falltüren als Bodenluken mit Warnlicht. | vorhanden |
| 7 | PIPES | Wahl | Drei Rohre: kurz mit Tor, mittel, lang und frei. | vorhanden (Tor, Weiche) |
| 8 | STAIR LIFT | Heber | Stufen heben das Feld nach oben. | neu N9 |
| 9 | HAMMER LINE ⚠ | Sieb | Zwei Spuren, drei Hämmer. | vorhanden, zweispurig neu |
| 10 | THE MIXER | Glück | Trommel mit Rippen. | vorhanden |
| 11 | QUALITY CHECK | Wahl | Weiche auf zwei Bahnen mit Ampeltoren. | vorhanden |
| 12 | SHIPPING | Finale: Sprint | Drei Tore öffnen zugleich, offene Zielgerade. | vorhanden |

Sprint **FACTORY TOWER:** THE HOPPER, THE PRESS, SORTER ⚠, FINAL.

### 7.5 PINBALL (Spieltag 5)

Gefühl: Ein riesiger Flipperautomat. Lämpchen leuchten weich auf, wenn etwas getroffen wird.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | BUMPER CITY | Masse | Aus der Startrinne rollt das Feld nacheinander in neun Bumper über die ganze Breite. | vorhanden |
| 2 | FLIPPERS | Glück | Raster aus Klappweichen. | vorhanden |
| 3 | LIGHT WAVE | Tempo | Wellenboden mit Lauflicht. | vorhanden |
| 4 | LUCKY SLOTS ⚠ | Glück | Sieben Fächer: FAST, SLOW, OUT. | neu N1 |
| 5 | RAMPS | Wahl | Obere Rampe nur mit Schwung erreichbar: Abkürzung. | vorhanden (Schanze) |
| 6 | KICKBACKS | Glück | Schläger werfen Murmeln aus dem Trichter zurück. | neu N18 |
| 7 | THE DRAIN ⚠ | Sieb | Kehrarme schieben das Feld zu den Abflüssen am Rand. | vorhanden (Kehrarm) |
| 8 | MULTIBALL | Glück | Eimer sammeln je vier und lassen sie zusammen los. | neu N8 |
| 9 | THE BOWL | Masse | Das Feld schwappt, der Ausgang öffnet im Takt. | neu N19 |
| 10 | TILT ⚠ | Sieb | Kurzes Kippbrett mit Löchern. | vorhanden (Kippbrett) |
| 11 | ORBIT | Glück | Drehbühne. | vorhanden |
| 12 | JACKPOT | Finale: Ringausbruch | Fünf Murmeln in den Ringen, dann Steilabfahrt. | vorhanden |

Das Finale fahren hier fünf statt sechs (die Ringe vertragen nicht mehr).

Sprint **BUMPER TOWER:** BUMPER CITY, LUCKY SLOTS ⚠, FLIPPERS, JACKPOT.

### 7.6 FROZEN PEAK (Spieltag 6)

Gefühl: Abfahrt von einem Berg bei Nacht. Rutschig, schnell, und am Ende bleibt nur eine auf der Scholle.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | SNOWFALL | Masse | Käfig auf, weiche Netze als Schneewehen, Stifte als Eiszapfen. | vorhanden (Netz) |
| 2 | MOGULS | Flug | Buckelpiste: Das Feld hebt immer wieder ab. | neu N16 |
| 3 | THIN ICE ⚠ | Sieb | Platten reißen und brechen. | neu N2 |
| 4 | ICE SLIDE | Tempo | Breite Rutsche mit sehr wenig Reibung. | vorhanden (Reibung je Bahn) |
| 5 | SNOW PLOUGH ⚠ | Sieb | Kehrarme als Schneepflug schieben das Feld über Spalten. | vorhanden (Kehrarm) |
| 6 | SKI LIFT | Heber | Gondeln tragen das Feld hinauf. | vorhanden (Riesenrad) |
| 7 | CREVASSE ⚠ | Flug | Sprung über die Gletscherspalte. | vorhanden (Schanze) |
| 8 | SNOW DUNES | Tempo | Wellenboden. | vorhanden |
| 9 | ICE FLOES ⚠ | Sieb | Wandernde Böden als Eisschollen. | vorhanden |
| 10 | BOBSLED | Wahl | Innenbahn kurz mit Tor, Außenbahn lang. | vorhanden |
| 11 | ICE BRIDGE ⚠ | Flucht | Die Brücke bricht hinter dem Feld weg. | vorhanden |
| 12 | LAST ON THE ICE | Finale: Arena | Scholle kippt und schrumpft; die Letzte gewinnt. | neu N15 |

Sprint **ICE TOWER:** MOGULS, THIN ICE ⚠, CREVASSE ⚠, FINAL.

### 7.7 LOST TEMPLE (Spieltag 7)

Gefühl: Flucht durch eine alte Ruine. Die Felskugel ist das Bild für das Vorschaubild.

| Nr. | Etappe | Typ | Der Moment | Teile |
|---|---|---|---|---|
| 1 | THE ENTRANCE | Masse | Käfig auf, Nagelwand aus Steinsäulen. | vorhanden |
| 2 | STONE STAIRS | Tempo | Breite, ausgetretene Treppe. | vorhanden |
| 3 | SWINGING LOGS ⚠ | Sieb | Baumstämme pendeln über dem Deck. | neu N5 |
| 4 | STONE DOORS | Takt | Drei Tore nebeneinander öffnen abwechselnd. | vorhanden (Tor) |
| 5 | THE BOULDER ⚠ | Flucht | Die Felskugel rollt hinter dem Feld her. | neu N14 |
| 6 | PRESSURE PLATE | Wahl | Die Erste öffnet die Abkürzung für die Verfolger. | neu N13 |
| 7 | ROPE BRIDGE ⚠ | Flucht | Die Hängebrücke fällt Planke für Planke. | vorhanden |
| 8 | THE WELL | Masse | Tiefer Schacht mit Stiften und Bumpern. | vorhanden (Fallschacht) |
| 9 | LEAP OF FAITH ⚠ | Flug | Sprung über die Schlucht. | vorhanden (Schanze) |
| 10 | IDOL WHEEL | Glück | Trommel als Steinrad mit einem Ausgang. | vorhanden |
| 11 | SNAKE PATH | Wahl | Zickzack mit Weichen. | vorhanden |
| 12 | TREASURE RUN | Finale: Verfolgung | Zielgerade, die Felskugel im Nacken. | neu N14 |

Sprint **TEMPLE TOWER:** STONE STAIRS, SWINGING LOGS ⚠, LEAP OF FAITH ⚠, FINAL.

### 7.8 GRAND FINAL (Spieltag 8)

Zwölf Etappen aus den sieben Strecken: je Strecke das Erkennungszeichen und dazu die fünf Etappen mit den besten
Messwerten der Saison. Drei Rennen statt zwei. Welche Etappen es werden, entscheidet sich nach Spieltag 7 anhand
der Messwerte und der Zuschauerbindung je Kapitel.

## 8 · Vielfalt sichern

- **Ein Erkennungszeichen je Strecke**, das in keiner anderen Strecke der Saison vorkommt (Ausnahme: GRAND FINAL).
- **Mindestens vier Etappen je Strecke**, die es in der Saison noch nicht gab.
- **Eine vorhandene Etappe darf wiederkommen**, wenn sie in der neuen Welt anders aussieht und an anderer Stelle im
  Rennen steht. Höchstens fünf solche Etappen je Strecke.
- **Keine zwei Spieltage hintereinander mit derselben Finale-Art.**
- **Jede Strecke hat einen anderen ersten Moment** (Lawine, Trampoline, Zahnräder, Trichter, Abschuss, Schneefall,
  Säulen).
- Ein anderer Seed oder eine andere Farbe allein ist keine neue Folge.

Wie oft ein vorhandenes Teil in den sieben Strecken vorkommt (ohne GRAND FINAL): Weiche 6, Nagelwand 5, Drehbühne
4, Wellenboden 4, Sprungschanze 4, Kehrarme 4, Falltüren 3, Klappweichen-Raster 3, Einsturz-Brücke 3, wandernde
Böden 3, Trommel 3, Riesenrad 2. Die neuen Mechanismen kommen je ein- bis zweimal vor. Weiche und Nagelwand sind die
Arbeitspferde; sie brauchen deshalb in jeder Welt ein deutlich anderes Aussehen.

## 9 · Wann eine Etappe und eine Strecke gut ist

### 9.1 Messwerte (reine Simulation, je 100 Läufe)

| Wert | Short | Langvideo |
|---|---|---|
| Murmeln im Spiel (Durchschnitt über das Rennen) | mindestens 13 | mindestens 13 bei 24 am Start |
| In Bewegung im Bild | mindestens 8,5 | mindestens 8 |
| Ruhige Zeit je Rennen | höchstens 2,5 s | höchstens 12 s |
| Etappe (Median) | höchstens 13 s | höchstens 15 s, längster Lauf 18 s |
| Läufe mit Anstoß oder festsitzender Murmel | 0 von 100 als Ziel, höchstens 10 | ebenso |
| Stürze in einer Gefahren-Etappe | Median mindestens 1, nie mehr als die Quote erlaubt | ebenso |
| Jedes Aus im Bild | immer | immer |

Gemessen wird mit `scripts/knockout-action.mjs`.

### 9.2 Casting (welcher Lauf wird zum Video)

Ein Lauf ist geeignet, wenn alles zutrifft:

- Länge im Rahmen (Short bis 40 s)
- mindestens ein knapper Schnitt an einer Schleuse (weniger als 1,5 Murmelbreiten) oder ein Sturz
- Finale knapp: Platz 1 und 2 weniger als 0,3 s auseinander
- mindestens ein Führungswechsel im Finale
- kein Anstoß, keine festsitzende Murmel
- im Langvideo eine Geschichte: eine Außenseiterin rettet sich mehrmals knapp und erreicht das Podest, eine frühe
  Favoritin stürzt
- dazu die Regie über die Saison (Abschnitt 3.3)

Gesucht wird mit `scripts/knockout-casting.mjs`.

### 9.3 Schauwert (Prüfung durch Ansehen)

- Jede Etappe hat einen Moment, den man in einem Satz erzählen kann. Fällt einem keiner ein, wird die Etappe
  umgebaut oder gestrichen.
- Man erkennt in einem Standbild aus jeder Etappe ohne Text, was hier die Aufgabe ist.
- Man kann drei beliebige Murmeln im Standbild benennen.
- Das Urteil über Aussehen und Ton fällt der Nutzer an einer Probe von 20 Sekunden.

## 10 · Arbeitsweise

1. **Welt zuerst als Vorschau.** Zwei Fassungen, beide Formate, alle 24 Murmeln im Bild. Der Nutzer wählt.
2. **Jede neue Mechanik zuerst allein.** Eine einzelne Etappe im Labor (`scripts/knockout-lab.mjs`), 100 Läufe,
   Messwerte aus Abschnitt 9.1. Erst danach kommt sie in eine Strecke. Die bisherigen Berichte zeigen: Fast jeder
   erste Entwurf wurde nach der Messung geändert.
3. **Etappen wiederverwendbar bauen.** Eine Etappe beginnt am Ausgang der vorigen (`c.prev.exit`) und nennt ihre
   Breite. So lässt sie sich wie im TOY TOWER in eine andere Strecke übernehmen. Die Etappen bilden mit der Zeit
   eine Bibliothek; eine neue Strecke ist dann vor allem eine neue Reihenfolge in einer neuen Welt.
4. **Strecke zusammensetzen, messen, casten.** Dann eine Probe von 20 Sekunden mit Ton.
5. **Abweichungen aufschreiben.** Jede Änderung gegenüber diesem Buch steht mit Grund und Messwert im Bericht der
   Strecke, und die Etappenliste hier wird nachgezogen.

Reihenfolge der neuen Mechanismen nach Nutzen je Aufwand: N1 LUCKY SLOTS, N3 TURNSTILE ROW, N16 MOGULS, N12 MUSIC
STAIRS, N5 PENDULUMS, N6 THE PRESS, N10 BOUNCE HOUSE, dann N2 THIN ICE, N4 GEAR WALL, N8 BUCKET LINE, N9 STAIR LIFT,
zuletzt die großen: N14 Jäger und N15 Arena.

## 11 · Geschmacksfragen (gesammelt, am Ende zu entscheiden)

1. Welten: Reihenfolge und Auswahl. Welche der fünf neuen Welten zuerst als Vorschau?
2. FROZEN PEAK als Polarnacht (dunkel, Empfehlung) oder als Schneetag (hell)?
3. Augen an den Murmeln in der Liga, nur im Spielzeugzimmer oder gar nicht?
4. Namen der Strecken und Etappen.
5. Second Chance und umgekehrte Startaufstellung: testen oder lassen?
6. Arena-Finale: Darf ein Spieltag ohne Ziellinie enden?
7. Drittes Rennen je Spieltag für längere Videos?

## 12 · Quellen

- [Masterplan](MASTERPLAN_2026-12-04.md)
- [Knockout-Plan](MARBLE_KNOCKOUT_PLAN_2026-11-25.md) (Baukasten, Stilbibel, Ton),
  [Gesamtlevel-Plan](MARBLE_KNOCKOUT_GESAMTLEVEL_PLAN_2026-11-25.md) (Schleuse, Action-Regeln, Kamera),
  [Rush-Plan](MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md) (Messung, Tempo-Regeln)
- Berichte: [Marble Knockout](MARBLE_KNOCKOUT_2026-11-25.md), [Rush](MARBLE_KNOCKOUT_RUSH_2026-11-27.md),
  [Kids](MARBLE_KNOCKOUT_KIDS_2026-12-04.md)
- [Leitlinien für Shorts](SHORTS_LEITLINIEN.md)
- Programm: `src/scenarios/knockout/elements.js` (Baukasten), `levels.js`, `levels-rush.js`, `levels-kids.js`
  (Strecken), `art.js` (Welten), `scripts/knockout-action.mjs`, `scripts/knockout-casting.mjs`
