# Plan: Langvideo THE AVALANCHE im Winter (R50)

Stand 15.12.2026. Auftrag des Nutzers: langes Video (4 bis 9 Minuten) aus vorhandener Arbeit, dafür ein eigener Plan;
der kleinere der beiden Pläne geht sofort in den Bau. Das ist dieser. Schwester-Plan:
[ONE BY ONE](LANGVIDEO_ONE_BY_ONE_PLAN_2026-12-15.md) (R51).

## 0 · Stand der Pakete

| Paket | Stand |
|---|---|
| A1 Level, Welt, Ton | Erledigt (15.12.), [Bericht](LANGVIDEO_AVALANCHE_BERICHT_2026-12-19.md) |
| A2 Anzeige | Erledigt (15.12.) |
| A3 Messung und Seed-Wahl | Erledigt (19.12.): Rennen 1 Seed 6, Rennen 2 Seed 21, 343 s |
| A4 Bilderbogen und Probe | Erledigt (19.12.): Bilderbogen und zwei Vorschaubilder; Probe entfiel, weil der Nutzer gleich den ganzen Film wollte |
| A5 ganzer Export | Erledigt (19.12.) auf Auftrag des Nutzers („Mach endlich das Video“): 5:44 in 1440p60, Vorlage `presets/production/knockout-long-avalanche-winter.json`. am 19.12. hochgeladen; zwei Uploads aus zwei Sitzungen, einer für 21.12. geplant, der andere privat; welcher bleibt, entscheidet der Nutzer |

## 1 · Was das Video ist

Zwei Rennen auf der vorhandenen Strecke THE AVALANCHE, je zwölf Etappen, Punkte, eine Gesamtsiegerin. Neu sind der
Kader `league24` mit Namen und Gesichtern, die Winterwelt, das Sound-Kit und die Anzeige dazu.

**Wichtig:** Eine Fassung dieser Strecke mit den alten Farbmurmeln im Kaminzimmer ist schon als Video erschienen. Die
neue Fassung muss deshalb im ersten Bild und im Vorschaubild anders aussehen. Darum ist die Welt `snowday` Pflicht,
nicht Beiwerk: Schnee passt zum Namen und zur Jahreszeit. Damit ändert sich auch die Regel vom 04.12.2026, nach der die
alten Strecken nur Prüfstand sind: Für dieses Video hat der Nutzer die Strecke ausdrücklich gewählt.

Vorschau, echt gerendert: [Winterwelt mit neuem Kader](reference/langvideo-avalanche-winter.jpg).

## 2 · Was schon geht (nachgesehen und gemessen am 15.12.2026)

| Punkt | Befund |
|---|---|
| Strecke mit Kader | `bench-avalanche` in `src/scenarios/knockout/levels/bench.js`, 24 Murmeln, Quote 22, 20, 18, 16, 14, 12, 11, 10, 8, 7, 6, 1 |
| Länge | zwei Läufe (Seed 1 und 2): 160 und 163 s je Rennen mit Einstiegsflug, ohne Hänger |
| Zwei Rennen | `series: 'two'` (`series.js`): Tabelle 4 s, Schlusstabelle 9 s, Siegerin 8 s; zusammen rund **5:45 min** (gerechnet) |
| Winterwelt | `look: 'snowday'` läuft auf der Strecke ohne Code-Änderung |
| Rechenzeit | rund 40 s je Rennen; 50 Läufe brauchen gut eine halbe Stunde |

**Schwächen im Bild:**

- In der Röhre OUT fehlen die Muster: CANDY, GHOST, PANDA und ZEBRA sind dort alle weiß.
- Dunkle Fallgruben wirken in der hellen Welt wie schwarze Kästen.
- Namen und Röhre heben sich vom Schnee schlecht ab.
- Die Karte STAGE 1 verdeckt den Start, obwohl die Murmeln schon fallen.

## 3 · Festlegungen

- Neues Level `avalanche-winter` als eigene Datei `levels/avalanche-winter.js`, abgeleitet von `LEVELS.avalanche` wie
  in `bench.js`. `avalanche` und `bench-avalanche` bleiben unverändert, Referenz-Hashes auch.
- **Keine Änderung an der Physik der Strecke.** Nur Kader, Quote, Welt, Ton und Anzeige.
- Titel im Video: THE AVALANCHE. Alle Texte englisch, keine Musik, keine Zeitlupe, Konfetti beim Sieg.
- Ton: `kit: 'marble-kit-v1'` mit `sound: 'cues'`. Prüfen, dass das Kit auch im Ablauf mit zwei Rennen greift.
- Schwere Meldungen (Aus, Überholen) wie bisher; nichts Neues dazuerfinden.

## 4 · Pakete

**A1 · Level, Welt, Ton.** Level anmelden (auch in `scripts/knockout-lab.mjs` und `index.html`, wo die anderen
Level-Dateien stehen), Menüeintrag „in Arbeit“. Fallgruben in der Winterwelt als Eisspalte oder blauer Schacht statt
schwarzer Kasten, nur für Level mit dieser Einstellung, damit die erschienenen Shorts gleich bleiben.

**A2 · Anzeige im Querformat.**
1. Muster und Gesichter in der Röhre OUT für Level mit Kader; Level ohne Kader bleiben gleich.
2. Schrift und Röhre mit dunklem Saum oder Feld, damit sie auf Schnee lesbar sind.
3. Karte STAGE 1 schmal oben statt quer über das Feld. Die Murmeln müssen in den ersten Sekunden frei sichtbar sein.
4. Einstieg: Die Murmeln sind sofort im Bild. Zeile `24 MARBLES. PICK YOURS.`
5. Zur Hälfte jedes Rennens einmal `YOUR MARBLE IS OUT? PICK A NEW ONE`.

Die Tabelle zwischen den Rennen zeigt Muster und Gesicht; prüfen, ob das schon stimmt.

**A3 · Messung und Seed-Wahl.** 50 einzelne Rennen im Hintergrund rechnen und als JSON unter `output/` ablegen (Länge,
Reihenfolge, Abstand im Finale, Anstöße, Aus je Etappe). Aus diesen Läufen alle Paarungen nur noch zusammenzählen, das
kostet keine neue Rechenzeit. `scripts/knockout-casting.mjs --series` kennt bisher nur die alte Kaderliste; um
`levelId` erweitern statt ein zweites Werkzeug zu bauen.

Gesucht ist eine Paarung mit:
- keinem Anstoß und keinem Hänger,
- Finale unter 0,3 s Abstand in Rennen 2,
- Gesamtsieg, der erst im letzten Rennen fällt,
- verschiedenen Siegerinnen in Rennen 1 und 2,
- einer Siegerin, die nicht schon in einem der letzten Jagd-Shorts gewonnen hat (im Jagd-Plan nachsehen), wenn es
  eine gleich gute Wahl gibt.

Findet sich in 50 Läufen nichts, auf höchstens 80 aufstocken, dann die beste Paarung nehmen und die Lücke nennen.

**A4 · Bilderbogen und Probe.** Bilderbogen mit Start, je einer Etappe früh, mitte, spät, Tabelle, Finale und
Siegerin. Dazu zwei Entwürfe für das Vorschaubild. Probe höchstens 20 Sekunden in 1080p60, mit `--clip-start` und
`--clip-duration`, Stelle: Finale von Rennen 2. **Stopp 1.**

**A5 · Ganzer Export** (1440p60, rund 5:45 min). Nur auf ausdrücklichen Auftrag. Dazu Kapitelzeiten, Titel und
Beschreibung als Entwurf unter `output/`.

## 5 · Abnahme

- Liga-Testdatei grün, mit einem neuen Test für das Level (läuft bis zur Siegerin, gleicher Seed gleicher Hash).
- `npm run golden` identisch.
- Seek-Probe an mindestens vier Zeitpunkten, darunter Tabelle und Rennen 2.
- Gewählte Paarung am Stück nachgerechnet: gleiche Reihenfolge wie in den Einzelläufen.

## 6 · Ehrliche Einwände

- Die Strecke kennt man, wenn man das alte Video gesehen hat. Der Reiz liegt in Kader, Welt und Vorschaubild.
- 37 Punkte große Murmeln (bei 1080p) bleiben klein. Die Strecke ist 2256 breit, näher heran geht nicht ohne Umbau.
- Zwei Rennen auf derselben Strecke können ab Minute 3 ermüden. Deshalb muss die Gesamtwertung offen bleiben.

## 7 · Fragen an den Nutzer (Stopp 1)

1. Winterwelt so, oder lieber eine andere?
2. Sind Anzeige und Namen gut lesbar?
3. Ganzen Film exportieren?
