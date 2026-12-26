# Murmel-Liga · Short RED LIGHT, GREEN LIGHT (24.12.2026)

Auftrag des Nutzers vom 24.12.2026: Red Light, Green Light für den 27.12. bauen, zuerst nur Bilder und eine Probe.
Stand: Probe gezeigt, am 24.12. freigegeben, ganz exportiert (Seed 116, 21,2 s, 60 fps, Prüfung OK) und für den 27.12.
geplant.

## Umfang

| Teil | Datei | Was |
|---|---|---|
| Spiel | `levels/redlight.js` | Level `redlight`: 10 Murmeln schleichen eine Runde um eine schlafende Katze. Schläft sie, ist Grün; macht sie die Augen auf, ist Rot. Wer nach 0,3 s Schonfrist noch rollt, bekommt einen Pfotenhieb. Runden: ruhiger Anfang, Milchpfütze, Finte, Quietsche-Ente, Niesen, Gier der Führenden kurz vor dem Ziel, Endspurt |
| Zeichnung | `levels/redlight-art.js` | Wohnzimmer bei Nacht, Teppich mit Ampel-Rändern, Katze (schläft, blinzelt, schaut, faucht, schielt), Blick als Lichtkegel, Napf mit den Getroffenen |
| Klänge | `build-marble-kit-audio.mjs`, `marblekit.js` | `mk1-meow`, `mk1-squeak`, `mk1-purr`, nur Synthese; die 37 Dateien davor sind bitgleich |
| Haken | `liga.js` | neuer Grund `cat` |

## Regeln, die man nicht sieht

- In jeder Runde reagieren festgelegt viele Murmeln zu spät (0, 1, 1, 1, 0), eher die vorne. Alles andere ergibt sich:
  Anstoßen, Rutschen auf der Milch, wer auf die Ente rollt.
- Die Katze wacht zum letzten Mal genau dann auf, wenn die Führende es knapp nicht mehr schafft.
- Die letzte Freie kann nicht erwischt werden, damit jeder Lauf eine Siegerin hat.

## Messwerte

- 260 Läufe: Median 19,9 s, 6 Rotphasen, keine Anstöße durch die Hänge-Regel. 7 Läufe endeten ohne Siegerin; seit der
  Regel zur letzten Freien in 208 nachgemessenen Läufen keiner mehr.
- Gewählt: **Seed 116** (20,6 s). LIME startet auf Platz 9 von 10 und überholt erst im Endspurt. Der erste Hieb kommt
  nach 6,3 s, MINT wird 7,6° vor dem Ziel erwischt.

## Geprüft

- Gezielte Tests: RED LIGHT, HOT POTATO, LAST PLACE, SANTA, SNAKE PIT und Sound-Kit grün. Die ganze Liga-Testdatei lief
  nicht.
- `npm run golden`: 36 Fälle gleich mit der Referenz.
- Sprungprobe an neun Zeitpunkten: höchstens 1 Farbstufe Abweichung, einmal 6 (Malrauschen des Browsers, siehe Bericht
  LAST PLACE).
- Probe mit Ton: 20 s, 1080 × 1920, 60 Bilder pro Sekunde, Prüfung OK, −22,6 LUFS. Schnurren
  und Miau wurden nach der ersten Probe (−21,9 LUFS) leiser gestellt. Lauteste Stelle ist der Siegesklang mit −15,3;
  bei den vier Shorts davor lag sie zwischen −16,1 und −17,8.

## Grenzen

- Nur für 9:16 gestaltet.
- In Seed 116 rutscht niemand auf der Milch aus; die Pfütze ist dort nur Kulisse.
- Miau, Quietschen und Schnurren sind künstlich erzeugt; das Hörurteil liegt beim Nutzer.
