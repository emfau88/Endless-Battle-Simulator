# Plan: Langvideo ONE BY ONE (R51)

Stand 15.12.2026. Auftrag des Nutzers: langes Video (4 bis 9 Minuten) aus vorhandener Arbeit. Führt Paket B28 des
[Bauplans](LIGA_BAUPLAN_2026-12-05.md) aus. Schwester-Plan: [THE AVALANCHE](LANGVIDEO_AVALANCHE_PLAN_2026-12-15.md)
(R50), der zuerst gebaut wird.

## 0 · Stand der Pakete

| Paket | Stand |
|---|---|
| O1 Vorschau des Querformats | **Erledigt am 18.12.2026.** Stopp 1 durch: Nutzer wählt Weg A, im Finale die drei Finalistinnen groß |
| O2 Level und Räume | **Erledigt am 18.12.2026.** GEYSERS, CANNON und ICE BOWL getauscht (MOGULS, HALFPIPE, BLOWER), BLACK HOLE draußen ([Bericht](LANGVIDEO_ONE_BY_ONE_2026-12-18.md)) |
| O3 Anzeige | **Erledigt am 18.12.2026.** Seitenflächen nach Weg A, Finalistinnen groß, Kamera 1080 breit |
| O4 Messung und Seed-Wahl | **Erledigt am 18.12.2026.** 200 Läufe, Seed 196 (4:32 min, RUBY, 0,21 s) |
| O5 Bilderbogen und Probe | **Erledigt am 18.12.2026**, lokal unter `output/langvideo-onebyone/`. **Läuft: Stopp 2** (Urteil des Nutzers) |
| O6 ganzer Export | Nur auf Auftrag des Nutzers |

## 1 · Was das Video ist

24 Murmeln, 21 Räume, **in jedem Raum fliegt genau eine raus**. Die letzten drei fahren das Finale. Jeder Raum ist ein
anderes Hindernis. Der Zuschauer versteht die Regel im ersten Raum und wartet danach nur noch auf den Nächsten.

## 2 · Was die Probe ergeben hat (15.12.2026, nur Simulation)

Der Bauplan sah 14 Murmeln und 13 Etappen vor. Das ist für 4 Minuten zu kurz: 14 Murmeln durch zwölf Räume dauern rund
2 Minuten. Mit allen 24 Murmeln passt es:

| Messung | Ergebnis |
|---|---|
| 24 Murmeln, 21 Räume, Finale zu dritt, drei Läufe | 238, 246 und 260 s, also rund **4:10 min** ohne Einstieg und Podest |
| Ausgeschieden je Raum | in allen 63 Räumen genau eine |
| Dauer je Raum | Median 7,7 bis 15,0 s |
| Hänger | keine; aber in allen drei Läufen mindestens ein Anstoß (festsitzende Murmel), Raum noch nicht bestimmt |

Geprüfte Reihenfolge: `caramel`, `moonzone`, `ufo`, `speedstrip`, `roulette`, `popcorn`, `freezeray`, `geysers`,
`luckyslots`, `claw`, `cannon`, `wreckingball`, `icebowl`, `crossing`, `frog`, `coinpusher`, `hourglass`, `snakes`,
`toaster`, `press`, `kickbacks`, dann die Drehbühne aus TRAP TOWER.

**Falle:** BLACK HOLE hat in einer zweiten Probe als letzter Raum alle drei übrigen Murmeln geschluckt, danach stand
das Rennen still. Dieser Raum bleibt draußen oder kommt nur früh, bis die Grenze dort gilt.

## 3 · Das eigentliche Problem: Querformat

Alle 46 Räume sind fürs Hochformat gebaut: 1080 breit und 1092 bis 2269 hoch. Im Querformat sieht man bei vollem Zoom
1080 in der Höhe. Es gibt drei Wege:

| Weg | Pro | Contra |
|---|---|---|
| **A: Raum in der Mitte, Kamera fährt langsam mit, Seiten als Anzeige** | alle Räume sofort nutzbar, Murmeln groß, Seiten tragen das Format | das Bild ist nur zu gut der Hälfte Spielfläche |
| B: ganzer Raum fest im Bild | keine Kamerafahrt | Murmeln winzig, viel leerer Rand |
| C: Räume fürs Querformat neu bauen | schönstes Bild | 21 Umbauten, jeder neu zu messen |

**Empfehlung: A.** Links Raumnummer, Name und Regel in höchstens vier Wörtern (`SPRINT_RULE` in `levels/sprint.js`).
Rechts die Wand mit allen 24 Gesichtern; wer raus ist, wird grau. Diese Wand ist das Erkennungszeichen des Videos.
Wie ein Raum heute im Querformat aussieht: [Beispiel WRECKING BALL](reference/langvideo-raum-quer.jpg).

**Entschieden am 18.12.2026: Weg A.** Stilvorlage ist die [Vorschau](reference/langvideo-one-by-one-vorschau.jpg)
(drei Bilder Weg A, unten rechts Weg B zum Vergleich); gezeichnet hat sie
`reference/langvideo-one-by-one-vorschau.mjs` (aus `output/langvideo/` gestartet, nur Vorlage für Maße und Farben).
Maße bei 1920 × 1080: Raum 1080 breit in der Mitte, Seitenflächen je 420. Links Titel, `ROOM n OF 21`, Name, Regel,
Zähler `STILL IN`, `ONE GOES OUT`, Punktreihe. Rechts `WHO IS LEFT?`, Wand 4 × 6 mit Namen, Ausgeschiedene grau mit
Kreuz, darunter die Karte der zuletzt Ausgeschiedenen.

Nachbesserungen aus der Vorschau, verbindlich:
- **Finale:** Die Wand weicht drei großen Bildern der Finalistinnen mit Namen; die Kamera fährt näher heran.
- **Kamera:** eigene langsame Fahrt fürs Querformat, die Führende und die Schleuse bleiben im Bild.
- Die Anzeige des Raums selbst (OUT-Schild, Zählleiste der Schleuse) darf nicht von den Seitenflächen angeschnitten werden.

## 4 · Festlegungen

- Level `onebyone`, Datei `levels/onebyone.js`, Räume über `G.stage(P)` wie die Sprint-Türme. Quote 23, 22, … 3, dann 1.
- In Räumen mit Fallen gilt `trapsAt: 1`, sonst fallen zwei.
- Je Raum eine eigene Stimmung (`world`) in einer gemeinsamen Optik; die Welt wechselt alle sieben Räume, also dreimal,
  damit die Zeit sichtbar vergeht. Ob ein Wechsel mitten im Lauf geht, klärt O1.
- Reihenfolge: nie zwei ähnliche Räume hintereinander, Räume mit Greifern oder Gruben gleichmäßig verteilt, kurze Räume
  ans Ende, damit das Tempo steigt.
- Ton: `kit: 'marble-kit-v1'`. Fehlende Klänge (Einfrieren, Ufo) weich ergänzen. Keine Musik.
- Alle Texte englisch. Karte beim Aus: `17th · COMET` mit Grund.

## 5 · Pakete

**O1 · Vorschau.** Drei echt gerenderte Bilder aus einer Kopie in Weg A: früher Raum mit 23 Murmeln, mittlerer Raum,
Finale. Seitenflächen mit Wand und Regel gezeichnet. Dazu ein Bild in Weg B zum Vergleich. **Stopp 1:** Der Nutzer
wählt, erst dann wird gebaut.

**O2 · Level und Räume.** Level anmelden, 21 Räume, Fallengrenze für BLACK HOLE richtigstellen oder den Raum weglassen.
Den Raum mit den Anstößen finden und beheben oder tauschen. Die erschienenen Shorts nutzen dieselben Räume: Änderungen
nur über einen Schalter, nie am Standard.

**O3 · Anzeige.** Linke und rechte Seitenfläche, Karte beim Aus, `YOUR MARBLE IS OUT? PICK A NEW ONE` nach Raum 10,
Karte `FINAL 3`. Anzeige fest, Kamera unabhängig.

**O4 · Messung und Seed-Wahl.** 50 Läufe messen (rund 40 bis 60 s Rechenzeit je Lauf), danach höchstens 150 weitere für
die Wahl. Ziel: 4:15 bis 5:00 min ganzes Video, kein Anstoß, je Raum genau eine raus, mindestens sechs verschiedene
Arten auszuscheiden, eine Favoritin scheidet spät aus, Finale unter 0,5 s Abstand.

**O5 · Bilderbogen und Probe** (höchstens 20 s, 1080p60, ein Raumwechsel mit Aus). **Stopp 2.**

**O6 · Ganzer Export** nur auf ausdrücklichen Auftrag.

Später leicht zu haben: eine Folge mit anderen Räumen (46 gibt es) und ein Short mit acht Murmeln und fünf Räumen.

## 6 · Abnahme

Wie im Schwester-Plan: Liga-Testdatei mit neuem Test, `npm run golden` identisch, Seek-Probe an sechs Zeitpunkten
(darunter ein Raumwechsel und ein Aus).

## 7 · Ehrliche Einwände

- Das Hochformat in der Bildmitte bleibt ein Kompromiss. Gefällt die Vorschau nicht, ist Weg C deutlich teurer.
- 21 Räume zu je rund 11 Sekunden sind gleichförmig getaktet. Dagegen helfen nur kurze Räume am Ende und echte
  Überraschungen, nicht mehr Text.
- Mit 4:15 min liegt das Video am unteren Rand der Wunschlänge.
