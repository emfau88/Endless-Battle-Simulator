# Drei Langvideos für mehr Wiedergabezeit: Umsetzungsplan (24.12.2026)

**Status:** Freigegeben am 24.12.2026 („alle drei, rendern nacheinander“), Stand in Abschnitt 0. Auftrag des Nutzers: mehr
lange Videos, Ziel Wiedergabezeit; Plan für die drei Empfehlungen. Aufgabe in der [ROADMAP](ROADMAP.md): R53. Kanalzahlen stehen hier bewusst nicht, das
Repository ist öffentlich.

## 0 · Umsetzungsstand

| Paket | Video | Stand |
|---|---|---|
| H1 bis H5 | HOW MANY MARBLES IS TOO MANY? | **Erledigt**, ganz exportiert, 7:10 min ([Bericht](LANGVIDEO_TOO_MANY_2026-12-24.md)); offen ist die Freigabe zur Veröffentlichung |
| T1 bis T4 | 10 MINUTE TIMER: MOST LAPS WINS | **Erledigt**, ganz exportiert, 10:20 min ([Bericht](LIGA_LANGVIDEO_TIMER_2026-12-24.md)); offen ist die Freigabe zur Veröffentlichung |
| R0 bis R4 | 4 ROBOTS, 4 ARENAS, 1 CHAMPION | **Erledigt**, ganz exportiert, 9:41 min ([Bericht](SCRAP_POKAL_2026-12-24.md)); offen ist die Freigabe zur Veröffentlichung |

## 1 · Reihenfolge und Termine

| | Video | Länge | Arbeitszeit | Vorschlag Termin |
|---|---|---|---|---|
| 1 | HOW MANY MARBLES IS TOO MANY? | rund 10 min | 3 bis 4 Std. | So 03.01.2027, 17:00 |
| 2 | 10 MINUTE TIMER | 10:20 min | 1,5 bis 2 Std. | Mi 06.01.2027, 17:00 |
| 3 | 4 ROBOTS, 4 ARENAS | 9 bis 10,5 min | 2 bis 3 Std. | So 10.01.2027, 17:00 |

Zeiten sind Arbeitszeit des Assistenten samt Export, grob geschätzt. Der letzte Export von 9:54 min in 60 fps brauchte
28 min. Exporte laufen nacheinander, nie zwei zugleich.

## 2 · Regeln für alle drei

1. **Eine Frage bis zum Schluss.** Sie steht im ersten Bild und wird erst in den letzten 30 Sekunden beantwortet.
2. **Alle 8 Sekunden etwas Neues**, spätestens alle 90 Sekunden ein neues Bild (Kapitel, Tageszeit, Arena).
3. **Niemand fliegt früh raus.** Bei Timer und Robotern bleiben alle Favoriten mindestens zwei Drittel der Zeit dabei.
4. **Jedes Video hat eine eigene Welt.** Papierblaue Werkstatt, Tal im Tageslauf, vier Arenen. Kein Bild erinnert an
   LAST PLACE oder die Türme.
5. **Figuren mit eigener Form**, nicht nur mit eigener Farbe.
6. **Schluss mit Platz:** Die letzten 20 Sekunden feiern links; rechts bleibt eine ruhige Fläche für zwei Videokarten
   von YouTube (Endbildschirm). Jedes Video verweist dort auf das nächste.
7. Querformat 1920 × 1080, 60 fps, feste Übersicht, Texte englisch, keine Musik, Ton weich, Sieg mit Konfetti ohne Zeitlupe.
8. Seed-Zufall, Seek-Regel und Referenz-Hashes nach [AGENTS.md](../AGENTS.md). Neue Regeln nur hinter neuen Schaltern;
   alte Videos bleiben bitgleich.

## 3 · Video 1: HOW MANY MARBLES IS TOO MANY?

**Idee:** Sechs Tests. Es kommen immer mehr Murmeln, bis etwas nachgibt. Welpe PIP ist der Testleiter mit Bauhelm, die
dicke Katze CHONK schläft in jedem Kapitel irgendwo im Bild und wird im letzten Test selbst gewogen. Beide kennt man aus
dem Tauzieh-Short.

**Mitraten:** Vor jedem Test stehen drei Antworten im Bild (A, B, C). Wer richtig liegt, zählt für sich einen Punkt; am
Ende steht „HOW MANY DID YOU GET?“. Das ist der Grund, alle sechs Kapitel zu sehen.

| Zeit | Kapitel | Was nachgibt | Zielbereich |
|---|---|---|---|
| 0:00 | Auftakt | CHONK auf der Wippe, eine Murmel fällt, nichts rührt sich: „HOW MANY TO LIFT CHONK?“ | |
| 0:12 | THE BRIDGE | Hängebrücke: Seile dehnen sich, Bretter brechen einzeln | 150 bis 250 |
| 1:35 | THE TRAMPOLINE | Das Tuch sackt durch bis zum Boden und reißt | 300 bis 500 |
| 3:00 | THE BOAT | Holzboot sinkt tiefer, Wasser schwappt über den Rand | 80 bis 150 |
| 4:20 | THE BALLOON | Heißluftballon verliert Höhe, die Murmeln liegen im Korb | 40 bis 90 |
| 5:40 | THE DAM | Holzdamm biegt sich, dann rauscht alles ins Tal | 1.200 bis 2.000 |
| 7:20 | CHONK | Riesige Wippe: Sie hebt ab, wacht auf, springt runter, und PIP fliegt | 2.500 bis 4.000 |
| 9:15 | Schluss | Alle sechs Zahlen auf einer Tafel, Endbildschirm | |

- **Ablauf je Kapitel:** Frage und drei Antworten (6 s), Wellen von 1, 10, 25, 50, 100 und so weiter mit sichtbaren
  Folgen (Knarren, Risse, Schieflage), Beinahe-Bruch, Bruch, große Zahl.
- **Ehrliche Zahlen:** Festgelegt wird nur die Belastbarkeit. Die Zahl kommt aus der Simulation. Die richtige Antwort
  liegt nicht immer am selben Platz.
- **Das platzende Glas bleibt draußen**, es ist der Kern des Shorts vom 29.12.

**Technik**

- Neues Szenario `src/scenarios/toomany/` nach der Checkliste in [ARCHITEKTUR.md](ARCHITEKTUR.md): `solver.js`,
  `episode.js`, `art.js` und je Kapitel eine Datei unter `chapters/`.
- Der Löser übernimmt das Verfahren aus `levels/multiply.js` (Lage-Korrektur mit Raster). Neu sind Ketten aus Punkten mit
  Höchstdehnung (Brücke, Tuch, Damm), eine Wippe und einfacher Auftrieb (Boot, Ballon).
- **Machbarkeit gemessen** (nur Kreise in einer Kiste, Node): 1.000 Murmeln 49 ms, 3.000 Murmeln 122 ms und 5.000 Murmeln
  203 ms Rechenzeit je Sekunde Video. Zeichnen, Ketten und Bruch sind darin nicht enthalten.
- Bruchstücke und liegende Murmeln eines Kapitels werden beim Kapitelwechsel entfernt, damit nichts mitrechnet.
- PIP und CHONK werden aus `levels/tugwar-art.js` für andere Szenarien nutzbar gemacht; das Bild des Tauzieh-Shorts muss
  danach gleich bleiben.

| Paket | Inhalt | Zeit |
|---|---|---|
| H1 | Szenario, Löser mit Ketten, THE BRIDGE spielbar, Bilder als Vorschau | 50 min |
| H2 | Trampolin, Boot, Ballon | 50 min |
| H3 | Damm und CHONK-Finale, Auftakt, Schlusstafel | 45 min |
| H4 | Klänge (Knarren, Reißen, Platschen, Prasseln), Seed-Suche mit rund 250 Läufen, gezielte Tests | 35 min |
| H5 | 20-Sekunden-Probe, nach Freigabe ganzer Export, Vorschaubild, Texte | 40 min |

**Vorschaubild:** CHONK auf der Wippe, gegenüber ein riesiger Murmelberg, dazu nur „TOO MANY?“.
**Shorts daraus:** Brücke, Boot, Ballon und Damm als eigene Hochformat-Fassungen, je rund 30 min.
**Größtes Risiko:** Ketten und viele Murmeln zittern. Deshalb kommt die Brücke zuerst. Hält sie in H1 nicht, wird das
Tragwerk vereinfacht (weniger, schwerere Glieder), bevor weitere Kapitel entstehen.

## 4 · Video 2: 10 MINUTE TIMER, MOST LAPS WINS

**Idee:** Eine echte Uhr von 10:00 bis 0:00, darum herum ein Rundkurs mit zwölf Murmeln. Wer bei 0:00 die meisten Runden
hat, gewinnt. Niemand scheidet aus. Man kann das Video als Timer laufen lassen oder als Rennen ansehen.

- **Anders als LAST PLACE:** kein Ausscheiden, ein einziges festes Bild, die Uhr bestimmt das Rennen.
- **Genau bei 0:00 Schluss:** Die Uhr steuert die Regel, nicht umgekehrt. Bei 600,0 s wird gewertet. Bei
  gleicher Rundenzahl zählt, wer weiter ist.
- **Jede volle Minute** wird ein Teil der Strecke umgebaut (Drehkreuze, Wellen, Sprungtücher, Laufbänder, Abkürzung).
  Dabei wandert der Himmel von Morgen bis Nacht.
- **Letzte Minute:** „FINAL MINUTE, LAPS COUNT DOUBLE“. So bleibt der Ausgang offen.
- **Uhr:** in der Bildmitte, Ziffern mindestens 200 Pixel hoch, mit Ring für den Fortschritt; aus der Entfernung lesbar.
- **Ton:** leises Rollen, keine Schreckgeräusche. Letzte zehn Sekunden weiches Ticken, bei 0:00 Glocke und Jubel.
- **Schluss:** 20 Sekunden Feuerwerk, Siegerin, Endbildschirm. Kein Neujahrsthema.

**Technik:** neues Level `laptimer` im Szenario `knockout`. Rundkurs aus vorhandenen Teilen, `ferris` hebt die Murmeln
wieder nach oben. Neu sind Rundenzähler, Uhr, Umbau je Minute und die Einstellung `minutes` (5, 10 oder 15).

| Paket | Inhalt | Zeit |
|---|---|---|
| T1 | Rundkurs mit Aufzug, Rundenzähler, 50 Läufe auf Stau messen | 30 min |
| T2 | Umbau je Minute, Uhr, Himmel, Schlussminute, Bilder als Vorschau | 30 min |
| T3 | Klänge, Seed-Suche (Führungswechsel in den letzten 30 s), Tests, 20-Sekunden-Probe | 20 min |
| T4 | Nach Freigabe ganzer Export, Vorschaubild, Texte | 35 min |

**Pflichttest:** Das Bild bei 600,0 s zeigt 0:00, die Wertung steht genau dort fest, und keine Murmel hängt länger als
fünf Sekunden.
**Vorschaubild:** große „10:00“, darum die Murmeln.
**Danach fast geschenkt:** 5 und 15 Minuten aus demselben Level, nur mit neuer Seed-Suche und eigenem Farbthema.
**Größtes Risiko:** Stau am Aufzug über zehn Minuten. Gegenmittel sind zwei Einstiege und der vorhandene Schubs.

## 5 · Video 3: 4 ROBOTS, 4 ARENAS, 1 CHAMPION

**Schon vorhanden:** Turnier mit acht Runden auf einer Arena (4:59 min, Seed 458), vier Arenen mit eigener Karte,
Raketen-Regeln, Ausbauteile zwischen den Runden (`workshop`), Kapitelzeiten und ein Suchskript für Turniere. Ganz
exportiert wurde es nie: Der Nutzer wollte erst das verbesserte Fahren beurteilen, dieses Urteil steht noch aus.

**Neu:** ein Pokal mit eigenem Bogen statt acht gleicher Runden.

| Zeit | Teil | Was |
|---|---|---|
| 0:00 | Auftakt | Vier Roboter, vier Arenen, Pokal: „PICK YOUR ROBOT“ |
| 0:08 | SCRAPYARD, FOUNDRY, CROSSROADS | je vier Runden zu viert, jeder Sieg zählt einen Punkt |
| je Wechsel | Werkstatt, rund 8 s | jeder Roboter bekommt ein sichtbares Ausbauteil |
| rund 7:35 | Zwischenstand | die besten zwei kommen weiter; bei Gleichstand entscheidet ein kurzes Stechen |
| rund 7:50 | SUNNY YARD | Finale zu zweit, wer zuerst zwei Runden gewinnt |
| Schluss | Siegerbild | Pokal, Konfetti, Endbildschirm |

- **Figuren:** Heute unterscheiden sich die Roboter vor allem durch die Farbe. Jeder bekommt eine eigene Form (Kettenpanzer,
  Spinne, Einrad, Kugelbauch), eigene Augen und eine Marotte. AMBER und EMBER klingen fast gleich, deshalb neue Namen im
  Bild. Trefferfläche und Regeln bleiben gleich.
- **Ton:** sauberer Sci-Fi-Klang des vorhandenen Satzes `soft-v1`, keine Murmelklänge.
- **Technik:** neuer Modus `episodeMode: 'cup'` in `scrap/episode.js`, dazu Runden mit weniger als vier Robotern. Endlos,
  Turnier und Short bleiben bitgleich. Turniere mit Raketen-Regeln sind bisher nur auf SUNNY YARD durchgerechnet; Tempo und
  Ausgewogenheit der drei anderen Karten werden in R2 mit rund 50 Läufen gemessen.

| Paket | Inhalt | Zeit |
|---|---|---|
| R0 | 20-Sekunden-Probe des heutigen Stands: Urteil des Nutzers zum Fahren | 10 min |
| R1 | Vier eigene Roboterformen und Namen als Vorschaubilder | 35 min |
| R2 | Pokal-Modus mit vier Arenen, Werkstatt, Stechen, Finale | 40 min |
| R3 | Auftakt, Siegerbild, Seed-Suche (Finale offen, jeder gewinnt eine Runde), Tests, Probe | 30 min |
| R4 | Nach Freigabe ganzer Export, Vorschaubild, Texte | 35 min |

**Vorschaubild:** zwei Roboter Nase an Nase, dahinter der Pokal.
**Größtes Risiko:** zu viele gleiche Kämpfe. Deshalb R0 zuerst. Gefällt das Fahren nicht, wird es vor allem anderen
nachgebessert.
**Einordnung:** Der [Masterplan](MASTERPLAN_2026-12-04.md) lässt andere Szenarien ruhen. Dieses Video ist eine
Ausnahme auf Wunsch des Nutzers und ein einzelner Test.

## 6 · Wann der Nutzer gefragt wird

| Stopp | Was er sieht |
|---|---|
| H1 | Bilder der Brücke mit PIP und CHONK (Stil für das ganze Video) |
| H5, T3, R3 | Bilder und 20-Sekunden-Probe mit Ton |
| R0 | Probe zum Fahrverhalten |

Dazwischen wird ohne Rückfrage durchgebaut. Ganzer Export und Upload brauchen je Video eine eigene Freigabe.

## 7 · Prüfen

- Je Video die betroffene Testdatei und einmal `npm run golden`; kein voller `npm test`.
- Sprungprobe an mindestens fünf Zeitpunkten, bei Video 1 in jedem Kapitel.
- Messung rund 50 Läufe, Seed-Suche rund 250. Der Bericht nennt, was nicht gelaufen ist.

## 8 · Woran wir den Erfolg messen

Sieben Tage nach jedem Video, Auswertung nur lokal:

1. **Durchschnittlich gesehene Minuten.** Ziel: mindestens 3 Minuten.
2. **Klickrate**, daran zeigt sich das Vorschaubild.
3. **Kurve der Zuschauer:** An welchem Kapitel springen sie ab?

Danach wird nur das stärkste der drei Formate fortgesetzt: weitere „How Many“-Folgen, Timer mit 5 und 15 Minuten oder
eine zweite Roboter-Saison. Drei Videos sind eine kleine Stichprobe; das Ergebnis ist ein Hinweis, kein Beweis.
