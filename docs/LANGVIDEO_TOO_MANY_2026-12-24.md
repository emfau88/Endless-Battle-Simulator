# HOW MANY MARBLES IS TOO MANY? (24.12.2026)

Video 1 aus dem [Plan für drei Langvideos](LANGVIDEOS_PLAN_2026-12-24.md) (R53), neues Szenario `toomany` („in Arbeit“).
Auftakt, sechs Belastungstests, Schlusstafel; Querformat, rund 7:10 min.

| Test | Was nachgibt | Läufe | Zahl (kleinste / mittlere / größte) | Gewählt |
|---|---|---|---|---|
| THE BRIDGE | Seil der Hängebrücke | 30 | 177 / 202 / 248 | Seed 1: 188 |
| THE TRAMPOLINE | Tuch | 24 | 249 / 296 / 340 | Seed 1: 314 |
| THE BOAT | Wasser läuft über den Rand | 40 | 100 / 116 / 135 | Seed 1: 119 |
| THE BALLOON | Seile des Korbs | 60 | 35 / 40 / 50 | Seed 26: 43 |
| THE DAM | Streben der Staumauer | 12 | 1037 / 1111 / 1162 | Seed 12: 1144 |
| CHONK | die Wippe hebt sich | 6 | 1754 / 1796 / 1895 | Seed 4: 1826 |

- **Ehrliche Zahl:** Festgelegt ist nur die Belastbarkeit je Seed. Gebrochen wird, wenn die gemessene Last sie übersteigt.
- **Aufbau:** `solver.js` (Lage-Korrektur, Seile, geführte Körper), `episode.js` (Ablauf), `chapters/` (Tests), `art.js`,
  `scenes.js`, `renderer.js`. Ton aus den vorhandenen `mk1`-Klängen mit eigener Tabelle, keine neuen Dateien.
- **Tauzieh-Short:** `critter` in `tugwar-art.js` ist jetzt exportiert und kennt die Laune `sleep`; ohne sie zeichnet es
  wie bisher. Ein eigener Bildvergleich dazu ist nicht gelaufen.
- **Kürzer als geplant** (rund 10 min): Jeder Test dauert 55 bis 80 s, ohne Füllzeit.

**Gelaufen:** `toomany.test.mjs` (4 grün), `toomany-browser.test.mjs` (2 grün, mit Sprungprobe in einer Welt).
**Nicht gelaufen:** Referenz-Hashes (`npm run golden`), die geänderten Szenario-Listen in den vier alten Testdateien,
kompletter `npm test`. **Offen:** ganzer Export prüfen, Hörurteil zum Ton, Freigabe zur Veröffentlichung.
