# Langvideo CATS VS DOGS: WHO WINS THE WAR? · Vorschau und Ablaufplan (25.12.2026)

**Status:** Vorschau, noch nichts gebaut. Es wartet auf das Urteil des Nutzers zur Optik. Aufgabe in der
[ROADMAP](ROADMAP.md): R56. Kanalzahlen stehen hier bewusst nicht, das Repository ist öffentlich.

![Vorschau](reference/cats-dogs-vorschau.jpg)

## 0 · Stand

| Paket | Inhalt | Stand |
|---|---|---|
| C0 | Vorschaubilder und dieser Plan | **Erledigt** (25.12.2026), wartet auf das Urteil |
| C1 | Spiel: Felder, Fächer, Truppen, Leben, Stufen; Messung | offen |
| C2 | Drei Schauplätze und zwölf Festungen | offen |
| C3 | Ereignisse und Entwicklungs-Momente | offen |
| C4 | Ton, Einstieg, Schluss | offen |
| C5 | Lauf wählen, drei Proben unter 20 s, **Stopp für die Freigabe** | offen |
| C6 | Ganzer Export | offen, nur nach Freigabe |

## 1 · Idee in drei Sätzen

Oben fallen Murmeln durch zwei Nagelbretter, links Katzen, rechts Hunde. In welches Fach eine Murmel fällt, entscheidet,
was direkt darunter passiert: Kämpfer, Bombe, Heilung oder Entwicklung. Beide Seiten wachsen von der Pappschachtel bis
zum Raumschiff, und wer zuerst kein Leben mehr hat, verliert.

**Warum diese Figuren:** CHONK und PIP kommen im Tauzieh-Short vor, der mit „REMATCH?“ endet. Das Langvideo ist die Revanche.

## 2 · Bildaufbau

- **Volle Breite, keine Seitentafeln.** Zwei Felder nebeneinander, darunter die Schlacht über das ganze Bild.
- **Große Murmeln:** 88 Pixel, also 4,6 % der Bildbreite.
- **Ursache über Wirkung:** Die äußeren Fächer (HEAL, BOMB, EVOLVE) liegen über der eigenen Festung, die inneren
  (+1, +3, +10) über der Wiese. Die Kämpfer fallen genau dort heraus.
- **Kopfzeile:** Leben, Stufe und sechs Punkte bis zur letzten Stufe. Mehr Anzeige gibt es nicht.
- Feste Übersicht, keine Kamerafahrt. Große Schrift höchstens 1,5 Sekunden, weil sie die Felder verdeckt.

## 3 · Sechs Stufen

| Stufe | Katzen (CHONK) | Hunde (PIP) | Truppen |
|---|---|---|---|
| 1 | Pappschachtel | Hundehütte | Fisch und Knochen |
| 2 | Burg | Burg | Ritterhelm, Schwert |
| 3 | Piratenschiff auf Rädern | ebenso | Piratenhut, Säbel |
| 4 | Panzer aus einer Thunfischdose | Panzer aus einem Futternapf | Fliegerbrille, Wollwerfer |
| 5 | Roboter mit Krallen | Roboter mit Bohrer | Antenne, Strahler |
| 6 | Raumschiff mit Katzenohren | Raumschiff mit Schlappohren | Krone, Glashelm |

## 4 · Ablauf (Ziel 10 bis 11 Minuten)

Zeiten sind Zielwerte. Der echte Ablauf kommt aus dem gewählten Lauf.

| Zeit | Was | Wozu |
|---|---|---|
| 0:00 | Vorgriff auf den Endkampf: „CATS OR DOGS? PICK YOUR SIDE!“ | stärkstes Bild zuerst |
| 0:04 | CHONK und PIP groß, „IT ALL STARTED WITH A BOX“ | jeder hat eine Seite |
| 0:10 | Erste Murmeln, erste Kämpfer | Regel ohne Erklärung verstehen |
| 0:20 | Erste Bombe trifft | erste Entscheidung |
| 0:40 | Erste Seite wird Ritter | neues Bild |
| 1:30 | **Laserpunkt:** alle Katzen laufen weg | erster Umschwung |
| 2:30 | Erste Piraten | neues Bild |
| 3:30 | **Schauplatz 2: Wohnzimmer**, neues Nagelbrett mit Drehkreuzen | neue Welt nach einem Drittel |
| 4:30 | **Eichhörnchen:** alle Hunde laufen weg | Ausgleich |
| 5:30 | **Staubsauger:** der gemeinsame Feind saugt beide Seiten ein | Höhepunkt der Mitte |
| 6:45 | **Schauplatz 3: Mond**, wenig Schwerkraft, Murmeln springen hoch | neue Welt nach zwei Dritteln |
| 8:00 | Stufe 6 gegen Stufe 6, Strahl gegen Strahl | Einlösen des ersten Bildes |
| 9:00 | „LAST CHANCE!“: Eine Seite hängt an einem Faden | offen bis zum Schluss |
| 10:00 | Sieg mit Konfetti, Verlierer hält „REMATCH?“ hoch | Kommentar-Anlass |
| 10:15 | 20 Sekunden Feier links, rechts Platz für zwei Videokarten | führt zum nächsten Video |

## 5 · Spielregeln

- **Fächer:** HEAL heilt die Festung, BOMB trifft die gegnerische, EVOLVE füllt den Balken zur nächsten Stufe, die
  Zahlen schicken Kämpfer. +10 liegt am Rand zur Mitte und wird selten getroffen.
- **Gleiche Regeln für beide.** Wer zurückliegt, bekommt je Welle eine Murmel mehr. So bleibt es lange offen, ohne dass
  der Sieger feststeht. Der Sieger kommt aus dem Lauf.
- **Höchstens zwölf Kämpfer je Seite** auf der Wiese, sonst erkennt man auf dem Handy nichts mehr.
- Physik aus `toomany/solver.js`, neues Szenario `catsdogs` in eigenem Ordner. Seed-Zufall und Seek-Regel wie überall.
- **Messung:** rund 50 Läufe. Ziel: keine Seite gewinnt mehr als 60 %, mindestens drei Führungswechsel, Länge 9 bis 12 Minuten.

## 6 · Ton

Keine Musik. Weiche Murmel-Klänge aus dem vorhandenen Sound-Kit, dazu Miauen, Bellen, Laser und Eichhörnchen aus dem
Tauzieh-Short. Neu nötig: Staubsauger, Entwicklung, Strahl. Nichts Helles oder Klirrendes.

## 7 · Risiken

| Risiko | Gegenmittel |
|---|---|
| Zehn Minuten dasselbe Bild | drei Schauplätze mit eigenem Nagelbrett, alle 90 Sekunden eine neue Stufe oder ein Ereignis |
| Zu viel auf einmal | höchstens zwölf Kämpfer je Seite, nur ein Ereignis zur gleichen Zeit |
| Fachschilder auf dem Handy zu klein | Symbole größer als Wörter; in der Vorschau noch umgekehrt |
| Ähnlich wie andere Videos des Formats | eigene Figuren, eigene Stufen, eigene Ereignisse; nichts nachbauen |
| Vorschaubild verspricht zu viel | nur Momente zeigen, die im gewählten Lauf vorkommen |

## 8 · Was an der Vorschau echt ist

- **Echt:** Figuren aus der vorhandenen Zeichnung. Die Murmeln auf den Feldern sind gerechnet; das Bild ist so gewählt, dass gerade die
  leuchtenden Fächer getroffen werden.
- **Gestellt:** Truppen, Leben, Treffer, Ereignisse und Sieger. Wer gewinnt, ist offen.
- **Noch nicht gezeichnet:** Wohnzimmer und Mond.
- Neu rendern: `node scripts/cats-dogs-vorschau.mjs` (Ausgabe nach `output/cats-dogs`, bleibt lokal).
