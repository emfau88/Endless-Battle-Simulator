# Masterplan: eine Murmel-Liga statt vieler Themen

**Stand:** 04.12.2026. **Status:** Ausrichtung mit dem Nutzer besprochen; die Punkte in
[Abschnitt 11](#11--offene-entscheidungen) sind noch offen.

Dieser Plan hält fest, **was wir mit dem Kanal vorhaben, warum, und was wir dafür im Simulator bauen**. Er steht
über den Einzelplänen. Die Aufgaben daraus stehen in der [ROADMAP](ROADMAP.md) (R46), der Stand der Pakete in
[Abschnitt 0](#0--umsetzungsstand). Der [Gesamtplan](GESAMTPLAN_2026-11-16.md) bleibt die Übersicht über die älteren
Blöcke; der Aufbau des Simulators steht in [ARCHITEKTUR.md](ARCHITEKTUR.md).

**Wie die Videos aussehen, wie ein Rennen abläuft und welche Mechanismen und Strecken es gibt, steht im
[Designbuch](LIGA_DESIGNBUCH_2026-12-04.md).** Es ist die Vorgabe für jeden, der eine Strecke baut.

**Was für die Abwechslung alles gebaut wird und in welcher Reihenfolge, steht im
[Bauplan](LIGA_BAUPLAN_2026-12-05.md)** (Entwurf vom 05.12.2026): Vielfalts-Pflicht je Video, Katalog, Grundbausteine,
Pakete B0 bis B32. Er ist der Einstieg für einen neuen Chat.

Kanalzahlen stehen bewusst nicht hier, weil das Repository öffentlich ist. Die Auswertungen mit Zahlen liegen nur
lokal unter `output/private-audits/` (drei Kanalaudits und die Marktrecherche vom 04.12.2026).

## 0 · Umsetzungsstand

Drei Zustände: **Erledigt**, **Läuft**, **Offen**. Wird nach jedem Paket im selben Pull Request nachgezogen.

| Paket | Stand | Ergebnis |
|---|---|---|
| Kanalauswertung und Marktrecherche | **Erledigt** | 04.12.2026, Ergebnis in Abschnitt 2 und 3 |
| Prüfung von Stabilität und Effizienz | **Erledigt** | 04.12.2026, Ergebnis in Abschnitt 7 |
| Designbuch: Optik, Rennablauf, Mechanismen, Strecken | **Erledigt** (Entwurf) | 04.12.2026, [Designbuch](LIGA_DESIGNBUCH_2026-12-04.md); Geschmacksfragen dort in Abschnitt 11 |
| Designbuch ergänzt: Auswertung von sechs Top-Videos, Regel „nie nur warten“, Varianten je Bauteil, Spiel mit der Physik, Augen mit Gefühlen, Kader als Option | **Erledigt** (Optionen zur Auswahl) | 04.12.2026, Designbuch Abschnitt 1.1, 2.5, 5.4, 5.5, 6.8, 6.9 |
| L0 Vorschau des Kaders | **Erledigt** | 04.12.2026: Kader vom Nutzer gewählt (STEEL mit dunklem Band, ONYX mit hellem Ring, alle mit Augen); Vorschau-Bilder lokal |
| L1 Level-Register | **Erledigt** | 04.12.2026: Anmeldung `register`, Zuordnung `resolve` an einer Stelle, Einstellung `levelId`; alte Level und Referenz-Hashes unverändert |
| L2 Kader im Simulator | **Erledigt** | 04.12.2026: `cast.js` mit `league24`, Muster und Augen mit Gefühlen in der Darstellung; alte Level bit-gleich. Das Namensschild kommt mit L3; die Gefühle „getroffen“ und „schwindlig“ sind gezeichnet, aber noch nicht angeschlossen |
| L3 Anzeige für die Liga | **Läuft** | 05.12.2026: Anzeige im Short in zwei Fassungen (Bauplan B2); der Nutzer hat an Stopp 1 Fassung A gewählt (kleine Karten am Ort). Offen: Anzeige im langen Video, Namensschild (Bauplan B17) |
| L4 Prüfstand: THE AVALANCHE und TRAP TOWER mit dem Kader (kein Spieltag) | **Läuft** | 04.12.2026: `bench-tower` und `bench-avalanche` angelegt und laufen bis zum Sieg; offen: 100 Läufe, Probe mit Ton, Urteil zur Anzeige (nach L3) |
| L5 Folgen-Datei und Saisontabelle | **Offen** | |
| L6 Ein Befehl je Folge | **Offen** | |
| L7 Prüflauf entlasten | **Offen** | |
| L8 Neue Mechanismen und Strecken, Spieltag 1 bis 7; zuerst CLOCKWORK | **Läuft** | 04.12.2026, L8a Teil 1: Sprint-Turm CLOCK TOWER (Short) mit drei neuen Teilen TURNSTILE ROW, GEAR WALL, PENDULUMS in der Welt „Uhrwerk“, gemessen über 100 Läufe, [Bericht](LIGA_CLOCK_TOWER_2026-12-04.md). Probe vom Nutzer angesehen; seine Rückmeldung (Pendel, mehr Glück und Pech, Gefängnis, Info-Texte) steht nach Priorität in der [ROADMAP](ROADMAP.md). 05.12.2026: Welle 1 des Bauplans gebaut und gemessen (Pendel, Kuckuck, Rohr, Kiste, zweite Chance, Kaugummi, Gags, Vielfalts-Prüfung), [Bericht](LIGA_WELLE1_2026-12-05.md); an Stopp 1 vom Nutzer abgenommen. 05.12.2026 spät: Welle 2, Bündel 1 gebaut und gemessen (21 Teile in der Teile-Galerie, darunter Riesenrad mit Gondel-Arten und ESCAPEMENT), [Bericht](LIGA_WELLE2_2026-12-05.md); am 06.12. nach `main` zusammengeführt. Bündel 2 (B12 bis B14, 25 Teile) am 07.12. gebaut, gemessen, nachjustiert und nach `main` zusammengeführt. Offen: die lange Strecke CLOCKWORK |
| L9 Flucht-Rennen mit Jäger | **Läuft** (Plan und Vorschau) | 12.12.2026, auf Wunsch des Nutzers vorgezogen: [Jagd-Plan](LIGA_JAGD_PLAN_2026-12-12.md) mit Vorschaubildern für Wurm, Gewitterwolke und Schleim-Murmeln, Pakete J0 bis J8; J0 erledigt, gebaut ist noch nichts. Im Bauplan Paket B29 |
| Bauplan: Vielfalt-Katalog und Arbeitsauftrag | **Erledigt** (vom Nutzer abgenommen, Welle 1 beauftragt) | 05.12.2026, [Bauplan](LIGA_BAUPLAN_2026-12-05.md). Er teilt L3 und L5 bis L9 in die Pakete B0 bis B32 auf; deren Stand steht dort in Abschnitt 0 |

## 1 · Kurzfassung

1. **Ein Thema.** Der Kanal zeigt ab jetzt Murmel-Ausscheidungsrennen. Alle anderen Szenarien ruhen.
2. **Ein fester Kader.** 24 eigene Murmeln mit Name, Farbe, Muster und Nummer treten in jeder Folge an. Keine
   Länder, keine fremden Marken.
3. **Eine Liga.** Folgen sind Spieltage einer Saison mit Punktetabelle. Das gibt einen Grund wiederzukommen.
4. **Das lange Video ist das Hauptprodukt.** Shorts sind der Sprint zum Spieltag und führen zum langen Video.
5. **Der Zuschauer darf neu wählen.** Scheidet sein Favorit aus, zeigt das Video, wer noch im Rennen ist.
6. **Kein neuer Simulator.** Der Kern bleibt, wie er ist. Neu wird nur die Ablage: je Strecke eine Datei, je Folge
   eine Datei, ein Befehl für den ganzen Weg bis zum Video.
7. **Messen und nach vier Spieltagen entscheiden.** Pro Runde ändert sich nur eine Sache.

## 2 · Wo der Kanal steht

Quelle: Kanalauswertung vom 04.12.2026 (lokal), dazu die beiden Auswertungen vom 18.11. und 25.11.2026.

| Befund | Folge für diesen Plan |
|---|---|
| In dreieinhalb Wochen erschienen 22 Videos zu acht verschiedenen Themen. | Ein Thema (E1). |
| Fast alle Zuschauer sind neu, praktisch niemand kommt wieder, kaum Abonnenten. | Fester Kader und Liga (E2, E4). |
| Bei jedem Short wischt die Mehrheit sofort weiter. Kein Short kam über die erste Testmenge hinaus. | Erste Sekunde zeigt Bewegung und Frage (Abschnitt 5.2). |
| Lange Videos werden kaum angezeigt und selten angeklickt. | Schlichte Titel, klares Vorschaubild, Serie (Abschnitt 5.4). |
| Murmelrennen hatten bei Shorts den besten Bleibewert und bei langen Videos den besten angesehenen Anteil. | Murmelrennen als das eine Thema (E1). |
| Ein Murmel-Short bekam nach elf schwachen Tagen wieder die volle Testmenge. | Kein Hinweis auf eine Strafe; ein passendes Video bekommt weiter seine Chance. |
| Shorts erschienen zuletzt nur alle vier Tage. | Fester Takt (E9). |

Grenzen: kleine Stichprobe, bei den Murmelrennen je zwei Videos mit Daten. Ein Zusammenhang zwischen Gestaltung und
Zahlen ist eine begründete Vermutung, kein Beweis.

## 3 · Was in dieser Nische funktioniert

Quelle: YouTube-Suche am 04.12.2026, sortiert nach Aufrufen im letzten Monat und im letzten Jahr. Gelesen wurden
Titel, Aufrufe und Kanalgrößen; die Videos selbst wurden nicht angesehen.

| Beobachtung | Beispiele (öffentliche Kanäle) |
|---|---|
| Der größte Kanal der Nische arbeitet fast nur mit Farben und macht Überlebensrennen (Würmer, weiche Radfahrer, Strichmännchen, die vor etwas fliehen). | MIKAN (über 3 Mio. Abonnenten) |
| Echte Murmeln mit Teamnamen und Mustern haben eine eigene Fangemeinde. | Jelle's Marble Runs |
| Länder-Rennen sind die größte einzelne Gruppe. Die Ecke ist aber voll; ein Kanal steht bei „Season 70“. | Riley Marbles, Honey's Marble, Balls Race 3D, AlgoRaces, MoreBalls |
| Sehr kleine Kanäle bekommen mit einzelnen langen Videos sechsstellige Aufrufe. Gemeinsam ist ihnen: Der Zuschauer kennt die Teilnehmer schon (Länder, Vereine, Spielfiguren, Geburtsmonate). | Alfa Marbles, Apex Marbles, KO Marbles, Tiger's Marbles |
| Ein Liga-Aufbau mit Saison, Spieltag und Tabelle kommt auch bei einem kleinen Kanal an. | Apex Marbles |
| Fast alle Erfolge sind lange Videos (8 bis 55 Minuten) mit Kapiteln je Etappe. | alle oben |
| Titel sagen schlicht, was es ist. | „Countries Marble Race“, „Minecraft Marble Race“ |
| Namenlose Kopien der Flucht-Rennen bleiben bei wenigen hundert bis wenigen tausend Aufrufen. | viele neue Kanäle mit „[4K]“ im Titel |

Was wir übernehmen:

- Ausscheiden Etappe für Etappe, bis eine Murmel übrig ist.
- Teilnehmer, die man wiedererkennt und zu denen man halten kann.
- Lange Videos mit Kapiteln, Liga mit Tabelle.
- Schlichte Titel.
- Später: ein Jäger, vor dem das Feld flieht (L9).

Was wir nicht übernehmen:

- **Länder als Standard.** Entscheidung des Nutzers vom 04.12.2026: Länder können einmal gut ankommen, sind aber
  nicht unsere Grundlage. Die Ecke ist voll, und eine eigene Marke entsteht so nicht.
- **Fremde Marken** (Spielfiguren, Vereinslogos). Rechte und Monetarisierung wären unsicher.
- **Kopien einzelner Strecken oder Figuren anderer Kanäle.** Wir übernehmen Formate, keine Inhalte.

Grenzen: Die Suche zeigt nur Gewinner. Eine Rangliste für Shorts gab sie nicht her. Wie alt die kleinen Kanäle sind,
wurde nicht geprüft.

## 4 · Entscheidungen und Begründung

| Nr. | Entscheidung | Warum | Stand |
|---|---|---|---|
| E1 | **Ein Thema: Murmel-Ausscheidungsrennen** (Szenario `knockout`). | Beste eigene Werte; Zuschauer und YouTube sollen den Kanal einem Interesse zuordnen können. | besprochen |
| E2 | **Fester eigener Kader** aus 24 Murmeln mit Name, Farbe, Muster, Nummer. | Ein Favorit entsteht erst durch Wiederholung. Neutral, international verständlich, rechtlich frei, eigene Marke. | Wunsch des Nutzers |
| E3 | **Langes Video als Hauptprodukt** (zum Start rund 7 bis 8 Minuten mit zwei Rennen; ein drittes Rennen ist die erste Stellschraube für längere Videos), Shorts als Sprint dazu. | In der Nische tragen lange Videos. Lange Videos zählen für die Wiedergabestunden, Shorts aus dem Feed nicht. | besprochen |
| E4 | **Liga:** Saison, Spieltag, Punktetabelle. | Grund zum Wiederkommen; jede Folge hat einen Platz in einer größeren Geschichte. | besprochen |
| E5 | **Neuen Favoriten wählen:** Das Video zeigt nach jeder Etappe, wer noch drin ist. | Wunsch des Nutzers. Wer seinen Favoriten verliert, soll nicht abschalten. | Wunsch des Nutzers |
| E6 | **Länder, Geburtsmonate und Ähnliches höchstens als Sonderfolge.** | Siehe Abschnitt 3. | Wunsch des Nutzers |
| E7 | **Flucht-Rennen mit Jäger als zweite Reihe, später.** | Bewährtes Format des größten Kanals; passt auf unsere Strecken. Erst wenn die Liga läuft. | Empfehlung |
| E8 | **Andere Szenarien ruhen** mindestens bis zur ersten Auswertung. Sie bleiben im Programm und in der Vorschau, alte Videos bleiben online. | Jede Stunde dort fehlt der Liga. Löschen wäre ohne Nutzen und bräche alte Rezepte. | Empfehlung |
| E9 | **Fester Takt:** je Woche ein Spieltag (langes Video) und zwei Shorts. | Regelmäßigkeit; mehr Menge ist erst sinnvoll, wenn das Format trägt. | Empfehlung |
| E10 | **Pro Runde nur eine Sache ändern** und nach 48 Stunden und 7 Tagen messen. | Sonst lernt man aus den Zahlen nichts. | aus den Audits |
| E11 | **Casting bleibt.** Aus vielen Seeds wählen wir spannende Rennen. Die Physik wird nie nachträglich verändert. | Verdeckte Regie ist gewünscht; jedes gezeigte Rennen ist ein echter Lauf. | bisherige Praxis |

## 5 · Das Format

### 5.1 Spieltag (langes Video, 16:9)

| Teil | Dauer | Inhalt |
|---|---|---|
| Einstieg | bis 10 s | Murmeln fallen schon. Einblendung: Name der Strecke, „24 marbles, only one wins“. |
| Kader | rund 10 s | Alle 24 mit Name und Muster, Tabellenführer hervorgehoben. „Pick your marble.“ |
| Rennen 1 | rund 3 bis 3,5 min | Zwölf Etappen mit Schleusen; nach jeder Etappe kurz, wer noch drin ist. |
| Zwischenstand | rund 10 s | Punkte nach Rennen 1. |
| Rennen 2 | rund 3 bis 3,5 min | Dieselbe Strecke, anderer Verlauf. |
| Abschluss | rund 20 s | Podest, Tagespunkte, Saisontabelle, Hinweis auf den nächsten Spieltag. |

Punkte je Rennen wie bisher: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1. Zwei Rennen je Spieltag gibt es schon
(`series.js`); neu ist die Tabelle über mehrere Spieltage.

### 5.2 Sprint (Short, 9:16)

- Rund 35 Sekunden, ein Rennen auf dem Turm zur Strecke des Spieltags, derselbe Kader.
- **Sekunde 0 bis 1:** Murmeln in Bewegung und die Frage im Bild. Kein ruhiges Übersichtsbild, kein Einblenden.
- Kein Rahmen und keine Leisten am Rand. Namen nur als kleine Schilder an den Führenden und als kurze Meldung beim
  Ausscheiden.
- Das lange Video des Spieltags als „Verwandtes Video“ verknüpfen.
- Vorschlag: Der Sprintsieger nimmt Bonuspunkte mit in den Spieltag. Dann hat der Short eine Folge für das lange
  Video (offen, Abschnitt 11).

### 5.3 Neuen Favoriten wählen (E5)

- Nach jeder Schleuse: schmale Leiste „STILL IN“ mit den verbliebenen Murmeln.
- Etwa zur Hälfte des Rennens einmal: „YOUR MARBLE IS OUT? PICK A NEW ONE“.
- Im langen Video darf eine schmale feste Rangliste am Rand stehen. Im Short nicht.
- Alle Texte im Video englisch.

### 5.4 Verpackung

- **Titel:** zuerst, was es ist, dann die Zahl, zuletzt Liga und Spieltag. Muster:
  `Marble Elimination Race: 24 Marbles, 12 Stages, 1 Winner | <Liga> S1 · Matchday 3`.
- Keine Emojis und keine Hashtags im Titel. Der Liga-Name steht hinten, weil neue Zuschauer ihn nicht kennen.
- **Beschreibung:** erster Satz sagt, was passiert, und stellt die Frage. Kapitel je Etappe (liefert der Export
  schon). `#shorts` und zwei bis drei passende Hashtags nur bei Shorts.
- **Vorschaubild:** ein großes Motiv, wenige Details, starker Kontrast; vorher in Handy-Größe ansehen.
- Jede Folge gehört in die Playlist ihrer Saison.

### 5.5 Kader (Startwerte)

Grundsatz: Jede Murmel ist auf dem Handy an **Farbe und Muster** zu erkennen und hat einen kurzen englischen Namen.
Gemusterte Murmeln heißen nach dem, wonach sie aussehen. Die endgültige Auswahl fällt erst nach der Vorschau (L0).

| Nr. | Name | Aussehen | Nr. | Name | Aussehen |
|---|---|---|---|---|---|
| 1 | RUBY | rot | 13 | STEEL | silber mit dunklem Band |
| 2 | EMBER | orange | 14 | ONYX | schwarz mit hellem Ring |
| 3 | SUNNY | gelb | 15 | GOLDIE | gold |
| 4 | LIME | hellgrün | 16 | TIGER | orange mit schwarzen Streifen |
| 5 | FERN | grün | 17 | ZEBRA | weiß mit schwarzen Streifen |
| 6 | MINT | mint | 18 | BEE | gelb mit schwarzem Band |
| 7 | AQUA | türkis | 19 | COMET | dunkelblau mit weißem Wirbel |
| 8 | COBALT | blau | 20 | MELON | grün mit rosa Kern |
| 9 | VIOLET | lila | 21 | CANDY | rot-weißer Wirbel |
| 10 | ROSIE | rosa | 22 | OCEAN | blau-türkiser Wirbel |
| 11 | COCOA | braun | 23 | GALAXY | lila mit Punkten |
| 12 | GHOST | weiß | 24 | PANDA | weiß mit schwarzen Punkten |

**Entschieden am 04.12.2026:** Der Nutzer hat den Kader nach der Vorschau so gewählt, mit dem Band für STEEL (sonst zu
ähnlich zu GHOST) und dem Ring für ONYX (verschwindet sonst auf dunklem Grund). Alle Murmeln haben Augen
([Designbuch](LIGA_DESIGNBUCH_2026-12-04.md), Abschnitt 6.8).

Der Kader bleibt über eine Saison gleich. Auf- und Absteiger zwischen den Saisons sind eine spätere Möglichkeit.

### 5.6 Saison 1 (Vorschlag)

Sieben Spieltage, jeder auf einer **neuen Strecke** in einer eigenen Welt mit einem eigenen Erkennungszeichen. Die Strecken stehen Etappe für
Etappe im [Designbuch](LIGA_DESIGNBUCH_2026-12-04.md), Abschnitt 7. Ein anderer Seed oder eine andere Farbe allein ist
keine neue Folge (siehe [Kanalwissen](YOUTUBE_KANALWISSEN_2026-11-18.md), Abschnitt 2).

| Spieltag | Strecke (16:9) | Welt | Erkennungszeichen | Sprint-Turm (9:16) | Aufwand |
|---|---|---|---|---|---|
| Prüfstand | THE AVALANCHE | Kaminzimmer | Lawine aus dem Käfig, Kehrarme | TRAP TOWER | vorhanden; kein Spieltag |
| 1 | CLOCKWORK | Uhrwerk | Riesenrad mit verschiedenen Gondeln, Zahnradwand | CLOCK TOWER | groß |
| 2 | THE FACTORY | Fabrik | Presse und Sortierer | FACTORY TOWER | groß |
| 3 | PINBALL | Arcade | Bumper-Stadt und Glücksfächer | BUMPER TOWER | groß |
| 4 | TOY PARK | Spielzeugzimmer | Sprung über das Bällebad | TOY TOWER | mittel, Turm vorhanden |
| 5 | FROZEN PEAK | Polarnacht | Dünnes Eis, Finale in der Arena | ICE TOWER | groß |
| 6 | LOST TEMPLE | Tempel | Felskugel als Jäger | TEMPLE TOWER | groß |
| 7 | GRAND FINAL | Stadion | das Beste aus allen, drei Rennen | FINAL TOWER | mittel |

**Geändert am 04.12.2026 nach der Rückmeldung des Nutzers:** Die Liga läuft nur auf neuen Strecken mit neuen
Elementen. THE AVALANCHE und TRAP TOWER sind kein Spieltag mehr, sondern der Prüfstand für Kader, Augen und Anzeige.
Der erste Spieltag ist CLOCKWORK. Ein achter Spieltag ist frei für eine Strecke rund um das Spiel mit der Physik.

**Geändert am 04.12.2026:** THE GAUNTLET ist keine Liga-Strecke. Mit 24 Murmeln verstopft er (Messung vom 27.11. im
[Rush-Plan](MARBLE_KNOCKOUT_RUSH_PLAN_2026-11-27.md), Abschnitt 1). Seine besten Etappen wandern in die neuen Strecken,
und zwar nach hinten, wo das Feld klein ist. Die erste Fassung dieser Tabelle hatte außerdem Strecken aus Teilen
geplant, die mit großem Feld gemessen stauen (Drehkreuze in einer Spur, Kippbretter, Förderband als Hauptweg). Das
Designbuch ordnet sie deshalb nach Feldgröße: breite Etappen vorn, enge hinten.

## 6 · Welche Szenen wir im Simulator entwerfen

Übersicht. Optik, Etappen-Typen, die 19 neuen Mechanismen und die Etappenlisten stehen im
[Designbuch](LIGA_DESIGNBUCH_2026-12-04.md).

| Szene | Was sie ist | Wann |
|---|---|---|
| **Liga-Strecke** | Großes Level im Querformat mit 8 bis 12 Etappen, Kamerafahrt, zwei Rennen. | Spieltag |
| **Sprint-Turm** | Hohes Level im Hochformat mit drei bis vier Etappen. | Short |
| **Kader-Tafel** | Alle Murmeln mit Namen; am Anfang des langen Videos. | L3 |
| **Still-in-Leiste** | Wer ist noch drin; nach jeder Schleuse. | L3 |
| **Tabelle** | Tagespunkte und Saisonstand; am Ende des langen Videos. | L3, L5 |
| **Flucht-Rennen** | Ein Jäger (Lava, Wurm, Walze) folgt dem Feld auf der Ideallinie; wen er erreicht, der ist raus. | L9 |
| **Sonderfolge** | Dieselbe Strecke mit einem Gast-Kader (zum Beispiel Monate). | bei Bedarf |

Für das Flucht-Rennen ist die Grundlage da: Jedes Level hat eine Ideallinie mit Fortschritt je Murmel (`level.js`,
`pointAt`). Der Jäger ist ein Punkt, der auf dieser Linie vorrückt.

## 7 · Technik: Befund und Entscheidung

### 7.1 Ist der Simulator stabil genug?

**Ja.** Geprüft am 04.12.2026 auf `main` (Commit `bf5b2f6`):

| Punkt | Befund |
|---|---|
| Prüflauf auf GitHub | Die letzten drei Läufe auf `main` waren grün. |
| Tests | 70 Testdateien in 25 Gruppen. |
| Murmelrennen | Zehn ganze Rennen im TOY TOWER ohne verletzte Invariante und ohne Hänger. |
| Kern | Klein und szenario-neutral: `core.js` 497 Zeilen, `app.js` 561 Zeilen, Export in `lib/`. |
| Szenarien | Elf, jedes in eigenen Dateien. Sie hängen nicht voneinander ab (Ausnahme: die gemeinsame Tierchen-Grafik). |

### 7.2 Ist er schnell genug?

**Ja, für den geplanten Takt.** Gemessen am 04.12.2026 auf dem Rechner des Nutzers:

| Messung | Wert |
|---|---|
| Reine Simulation, zehn Rennen im TOY TOWER (je rund 35 s Video) | 24 s, also rund 2,4 s je Rennen |
| Casting über 200 Seeds (hochgerechnet) | rund 8 Minuten |
| Export Short, 1080 × 1920, 30 Bilder, 35 s Video | 55 s |
| Export Langvideo, rund 7 Minuten, 1440p, 60 Bilder | rund 31 Minuten (aus dem Knockout-Bericht) |
| Prüflauf auf GitHub je Merge | 15,5, dann 21, dann 22,5 Minuten bei den letzten drei Merges |

Die Rechenzeit ist kein Engpass. Der Prüflauf wird mit jedem Level länger; das ist der eine Punkt, der wächst (L7).

Hinweis zur Messung: Der Short-Export lief versehentlich in voller Länge (35 s statt 20 s), weil die Vorlage ihre
Länge selbst bestimmt und `--duration` dann nicht greift. Ein zweiter Lauf mit der Langvideo-Vorlage wurde deshalb
abgebrochen, bevor er fertig war. Für Proben also den Ausschnittsexport verwenden (`--clip-start`,
`--clip-duration`); das Szenario erlaubt Ausschnitte (`supportsClips`).

### 7.3 Wo es wirklich klemmt

Nicht im Simulator, sondern in der **Verdrahtung neuer Level**:

- Die Strecke selbst ist schon kompakt. TOY TOWER ist eine Datei mit 106 Zeilen und nutzt zwei Etappen eines anderen
  Levels mit.
- Damit sie auswählbar wird, mussten aber rund acht weitere Stellen geändert werden: Auswahlliste und Prüfung in
  `knockout.js`, feste Zuordnung in `levelsim.js`, Optik in `art.js`, Knopf in `app.js`, Liste in
  `production-presets.js`, Vorlage unter `presets/production/`, Zeile in `index.html`, eigene Testdatei.
- Die Einstellung `level` koppelt immer ein Short und ein Langvideo als Paar (`standard`, `rush`, `kamin`, `kids`).
  Jede neue Strecke braucht einen neuen Sonderfall.
- Die Murmeln sind reine Farblisten (`FIELD16` bis `FIELD28`). Es gibt keinen Kader mit Namen und Mustern und keine
  Tabelle über mehrere Videos.
- Casting-Ergebnisse stehen als Tabellen im Programmtext.

Dazu ein Punkt zur Ordnung: Am 04.12.2026 lagen neun lokale Branches mit Arbeit, die nicht in `main` ist, und eine
Arbeitskopie mit sieben ungespeicherten Dateien. Ob diese Stände auf GitHub liegen, wurde nicht geprüft. Vor dem
Start der Liga sollte geklärt werden, was davon noch gebraucht wird (Abschnitt 11).

### 7.4 Geprüfte Wege

| Weg | Urteil |
|---|---|
| **A: Weiter wie bisher** (jede Strecke mit Sonderfällen einbauen) | Geht, wird aber mit jeder Strecke zäher; Prüflauf wächst weiter. |
| **B: Je Szene ein eigenes kleines Programm** | Abgelehnt. Jedes bräuchte wieder Physik, Kamera, Ton, Export, Seek-Regel und Tests. Genau diese gemeinsamen Teile machen eine neue Strecke heute billig. Reproduzierbarkeit und Qualität würden auseinanderlaufen. |
| **C: Neuer Simulator nur für Murmeln** | Abgelehnt. Der Kern ist in Ordnung; die ruhenden Szenarien kosten zur Laufzeit nichts. Einziger Preis ist der Prüflauf, und der lässt sich einfacher lösen (L7). |
| **D: Kern einfrieren, Strecken und Folgen als Dateien** | **Gewählt.** Die Idee „je Szene eine kompakte Datei“ wird umgesetzt, aber innerhalb des Simulators. |

### 7.5 Zielaufbau (Weg D)

```
src/scenarios/knockout/
  physics.js, elements.js, level.js, levelsim.js, camera.js, renderer.js, art.js   Kern, bleibt
  cast.js                    neu: der Kader (Name, Farbe, Muster, Nummer)
  levels/<id>.js             neu: je Strecke eine Datei, meldet sich selbst an
episodes/s01/md03.json       neu: je Folge eine Datei
scripts/episode.mjs          neu: ein Befehl von der Folge bis zum Video
```

Regeln dazu:

- **Eine neue Strecke ist genau eine neue Datei** plus eine Zeile in `index.html`. Sie nennt Format (Short oder
  Langvideo), Optik, Kader, Quoten, Etappen und ihre Casting-Kriterien.
- **Eine neue Folge ist genau eine neue Datei.** Sie nennt Strecke, Seeds, Saison, Spieltag und Titel. Kein
  Programmtext wird dafür angefasst.
- **Alte Level und alte Vorlagen bleiben bit-gleich.** Die bisherigen Werte von `level` bleiben als Namen bestehen.
  Referenz-Hashes werden nicht neu geschrieben.
- **Ruhende Szenarien werden nicht umgebaut.**

## 8 · Arbeitspakete

Ein Paket ist ein Commit. Optik kommt immer zuerst als Vorschau-Bild. Nach jedem **Stopp** entscheidet der Nutzer.

| Paket | Inhalt | Startwerte | Fertig, wenn |
|---|---|---|---|
| **L0 Vorschau Kader** | Bild mit allen 24 Murmeln aus Abschnitt 5.5, je in Short-Größe und in Langvideo-Größe, in zwei Optiken. | Radius wie im Level (28 im Short, 24 im Langvideo); Muster müssen bei dieser Größe erkennbar sein. | **Stopp:** Nutzer wählt Kader und Namen. |
| **L1 Level-Register** | Anmeldung `EBS.KnockoutLevels.register(spec)`; Auswahlliste, Zuordnung und Vorlagen lesen aus dem Register. Neue Einstellung `levelId`; `level` bleibt als alter Name. | Keine Verhaltensänderung. | Zustands-Hashes aller bestehenden Level und Vorlagen unverändert; betroffene Knockout-Tests und einmal die Referenz-Hashes grün. |
| **L2 Kader** | `cast.js` mit `league24`; Muster in der Darstellung; Namensschild. Neue Level nennen `cast`, alte behalten ihre Farblisten. | Reihenfolge im Kader fest (sie bestimmt die Startplätze). | Vorschau-Bild aus dem echten Renderer entspricht L0; alte Level bit-gleich. |
| **L3 Anzeige** | Kader-Tafel, Still-in-Leiste, „Pick a new one“, Tabelle. Erst als Vorschau-Bilder. | Short ohne Leisten; Langvideo mit schmaler Rangliste. Anzeige fest, Kamera unabhängig. | **Stopp:** Nutzer nimmt die Vorschau ab; danach Seek-Prüfung grün. |
| **L4 Prüfstand** | THE AVALANCHE und TRAP TOWER als neue Level-Dateien für die 24 Murmeln des Kaders. Nur zum Prüfen von Kader, Augen und Anzeige; kein Spieltag, kein Video ohne ausdrücklichen Wunsch. | Quote nach Designbuch 2.1; Etappen unverändert. | 100 Läufe ohne Hänger; eine 20-Sekunden-Probe mit Ton. **Stopp:** Urteil des Nutzers zu Kader, Augen und Anzeige. |
| **L5 Folge und Tabelle** | `episodes/<saison>/<spieltag>.json`; der Export schreibt das Ergebnis ins Rezept; die Tabelle rechnet aus den Rezepten der Saison. | Punkte wie in `series.js`. | Spieltag 2 zeigt am Ende die Summe aus Spieltag 1 und 2. |
| **L6 Ein Befehl** | `node scripts/episode.mjs <folge>`: Casting, 20-Sekunden-Probe, auf Auftrag ganzer Export, dazu Titel, Beschreibung und Kapitel als Textdatei. | Ganzer Export nur mit ausdrücklichem Schalter. | Eine Folge entsteht ohne Handarbeit an Programmdateien. |
| **L7 Prüflauf entlasten** | Bei Pull Requests laufen nur die Gruppen der geänderten Bereiche und der Kern; alles zusammen weiter auf `main`. Ein gemeinsamer Test prüft jedes angemeldete Level statt einer Testdatei je Level. | Zuordnung über Dateipfade. | Ein reiner Level-Pull-Request ist in unter zehn Minuten geprüft. |
| **L8 Neue Mechanismen und Strecken** | Spieltag 1 bis 7 nach dem Designbuch, zuerst CLOCKWORK (L8a), Abschnitt 5.2 und 7, je Strecke eine Datei. Welt zuerst als Vorschau, jede neue Mechanik zuerst allein gemessen. | Etappenlisten, Farben und Reihenfolge der Mechanismen aus dem Designbuch. Jede Etappe erfüllt die Regel „nie nur warten“ (Designbuch 2.5); Varianten und Spiel mit der Physik aus 5.4 und 5.5 nach Wahl des Nutzers. | Je Strecke: Messwerte und Casting nach Designbuch Abschnitt 9, Probe von 20 Sekunden, Urteil des Nutzers. |
| **L9 Flucht-Rennen** | Jäger auf der Ideallinie als Regel eines Levels. | Erst Vorschau-Bilder für drei Jäger. | Nach der ersten Auswertung neu entscheiden. |

**Seit dem 05.12.2026** sind L3 und L5 bis L9 im [Bauplan](LIGA_BAUPLAN_2026-12-05.md) in kleinere Pakete aufgeteilt
(L3 = B17, L5 = B18, L6 = B19, L7 = B20, L8 = Welle 1, 2 und 4, L9 = B29). Die Reihenfolge dort gilt.

Reihenfolge (geändert am 04.12.2026): L0, L1, L2, dann **zwei Stränge nebeneinander**: die Anzeige am Prüfstand (L3,
L4) und die erste neue Strecke CLOCKWORK (L8a: Teile einzeln messen, Strecke zusammensetzen). Der erste Spieltag ist
CLOCKWORK. L5 und L6 vor Spieltag 2. L7, sobald der Prüflauf stört. L8 laufend.

**Übergang:** Bis die Liga steht, erscheinen weiter Murmelrennen aus den vorhandenen Leveln. Neue Themen kommen
nicht dazu.

## 9 · Messen und entscheiden

Nach jedem Upload nach 48 Stunden und nach 7 Tagen eintragen (lokal, nicht im Repository):

| Format | Messwerte |
|---|---|
| Short | Aufrufe, Anteil „geblieben“, durchschnittliche Dauer, Abonnenten |
| Langes Video | Impressionen, Klickrate, durchschnittliche Dauer, angesehener Anteil, Abonnenten |
| Kanal | wiederkehrende Zuschauer, Abonnenten, Wiedergabestunden |

Eigene Arbeitsziele, keine YouTube-Regeln: Bei Shorts bleibt mehr als die Hälfte dran. Lange Videos werden zu mehr
als einem Drittel angesehen. Es gibt erstmals sichtbar wiederkehrende Zuschauer.

**Entscheidung nach Spieltag 4:**

| Lage | Folge |
|---|---|
| Wiederkehrende Zuschauer und Abonnenten steigen | Saison zu Ende führen, Takt erhöhen, L9 beginnen. |
| Shorts laufen, lange Videos nicht | Verpackung der langen Videos testen (Titel, Vorschaubild), Länge prüfen. |
| Lange Videos laufen, Shorts nicht | Erste Sekunde der Shorts weiter testen; Takt der langen Videos erhöhen. |
| Nichts bewegt sich | Eine Sonderfolge mit Gast-Kader und ein Flucht-Rennen als Gegenprobe, dann neu bewerten. |

## 10 · Was wir nicht tun

- Keine Videos löschen und den Kanal nicht neu starten.
- Keine neuen Themen, solange die Liga läuft.
- Keine fremden Marken, keine Kopien fremder Strecken oder Figuren.
- Nicht Titel, Vorschaubild, Länge, Einstieg und Strecke gleichzeitig ändern.
- Nicht nach einem einzelnen Video urteilen.
- Keinen neuen Simulator und keine Einzelprogramme je Szene bauen.
- Keine Kanalzahlen, Studio-Links oder Upload-Notizen ins Repository legen.

## 11 · Offene Entscheidungen

1. **Liga-Name.** Vorschlag: CASCADE CUP.
2. ~~Kader~~ **Entschieden am 04.12.2026:** 24 Murmeln und Namen aus Abschnitt 5.5, mit Augen.
3. **Andere Szenarien ruhen lassen** bis zur Auswertung nach Spieltag 4 (E8)?
4. **Takt:** ein langes Video und zwei Shorts je Woche (E9)?
5. **Sprint-Bonus:** Nimmt der Sieger des Shorts Punkte mit in den Spieltag?
6. **Standard-Optik der Liga.** Vorschlag: neutral (Holz oder Kaminzimmer); die Spielzeug-Optik nur für einzelne
   Spieltage. Grund: Wird die Kinder-Optik zum Standard, stellt sich die Frage der Einstufung „für Kinder“ neu
   (siehe [Kanalwissen](YOUTUBE_KANALWISSEN_2026-11-18.md), Abschnitt 6).
7. **Geschmacksfragen zur Vielfalt** (wie frech ein Aus sein darf, Fundstücke, Rückkehr, neue Welten, andere
   Rennformen): [Bauplan](LIGA_BAUPLAN_2026-12-05.md), Abschnitt 16.
   **Geschmacksfragen zu Optik und Rennformen:** gesammelt im [Designbuch](LIGA_DESIGNBUCH_2026-12-04.md),
   Abschnitt 11 (Welten, Augen mit Gefühlen, Second Chance, Arena-Finale, drittes Rennen, Gondel-Arten, Spiel mit der
   Physik, Tier-Kader, Karte beim Ausscheiden, Auf- und Abstieg).
8. **Alte Branches und Arbeitskopien:** durchsehen, was noch gebraucht wird, den Rest löschen. Löschen braucht die
   Freigabe des Nutzers.

## 12 · Quellen

- Kanalauswertungen vom 18.11., 25.11. und 04.12.2026 und Marktrecherche vom 04.12.2026: lokal unter
  `output/private-audits/`, nicht im Repository.
- YouTube-Suche am 04.12.2026: „marble race elimination“ (letzter Monat), „survival race“, „stickman survival race“,
  „countries marble race“ (letztes Jahr), jeweils nach Aufrufen sortiert.
- [Designbuch der Murmel-Liga](LIGA_DESIGNBUCH_2026-12-04.md).
- [YouTube-Kanalwissen](YOUTUBE_KANALWISSEN_2026-11-18.md), [Leitlinien für Shorts](SHORTS_LEITLINIEN.md).
- Berichte zum Szenario: [Marble Knockout](MARBLE_KNOCKOUT_2026-11-25.md),
  [Rush](MARBLE_KNOCKOUT_RUSH_2026-11-27.md), [Kids](MARBLE_KNOCKOUT_KIDS_2026-12-04.md).
- Messungen in Abschnitt 7: `scripts/knockout-casting.mjs --level toytower --from 1 --to 10` und
  `node export.mjs --config presets/production/knockout-short-kids.json`, beide am 04.12.2026.
