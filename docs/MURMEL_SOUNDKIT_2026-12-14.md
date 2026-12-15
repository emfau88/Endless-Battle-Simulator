# Sound-Kit „Murmel“ (`marble-kit-v1`) · Bericht vom 14.12.2026

Wunsch des Nutzers (14.12.2026): „grundlegend bessere, hochwertigere sounds, die wir auf die anderen
marble-szenarien in zukunft nutzen können“, danach der ganze Short THE LAVA IS RISING mit den neuen Klängen.

## Umfang

- **32 Klangdateien** `assets/audio/mk1-*.ogg` in 23 Klangarten, je Aufprall zwei bis drei Varianten:
  Murmel trifft Bahn (leicht, mittel), Murmel trifft Murmel, Rollen kurz, Absprung/Feder, Schub klein (BOOST),
  Schub groß (TURBO), Rakete, Einsammeln, Warnung/Marke, Pech, Ausscheiden weich, Schmelzen/Zischen, Verbrennen,
  Stromschlag, Gefahr im Anflug (Whoosh), Einschlag dumpf, Boden bricht, Tor/Drehkreuz, knapp entkommen, Ziel,
  Sieg (kurzer Akkord-Schimmer in C-Dur, keine Melodie) und Konfetti-Plopp.
- **Bau:** `scripts/build-marble-kit-audio.mjs` (nur Node und FFmpeg, kein Netz, kein `Math.random`; Rauschen aus festem
  Zahlenstrom). `--check` baut im Speicher nach und vergleicht die Prüfsummen in `assets/audio/MARBLE_KIT_AUDIO.json`.
- **Zuordnung und Mischprofil:** `src/scenarios/knockout/marblekit.js`. Ein Level schaltet das Kit mit einer Zeile ein:
  `kit: 'marble-kit-v1'`. In diesem Paket nur `lavarise`. Alle anderen Level (STORM TOWER, Papier-Short, Liga-Shorts)
  und Marble Works behalten Klangtabelle und Mischprofil; ein Test prüft, dass nur `lavarise` die Zeile hat.
- **Mischprofil `marble-kit-v1`:** feste Pegel wie Marble Works (Grundpegel +5 dB, Decke −6 dBFS, keine
  Lautheits-Einmessung). Dichte: höchstens vier Klänge je 0,3 s; Aufprall zusätzlich höchstens zwei je 0,12 s, der zweite
  dabei auf 70 Prozent, damit viele Murmeln zugleich nicht matschen oder pumpen. Meldungen haben Vorrang vor Aufprall.
- **Neue Klang-Ereignisse in `lavarise`** (nur Klang, zählen nicht zum Zustand; Simulation mit und ohne Kit gleich,
  im Test geprüft): Kapsel einsammeln plus BOOST, TURBO oder ROCKET, Sprungpolster, Bröckelboden, PHEW!, Lavabombe im
  Anflug (Whoosh beim Start) und Einschlag (dumpf, im ersten Schritt nach der Landung), Konfetti nach dem Sieg. Bisher
  stumm waren davon Polster, Bröckelboden, PHEW!, Einschlag und die Unterscheidung der drei Kapseln.

## Quellen und Machart

Nur lokal vorhandenes, freigegebenes Material: Kenney Impact Sounds und Kenney Sci-Fi Sounds (beide CC0); 23 Dateien
liegen unverändert mit Lizenztext in `assets/audio/marble-kit-source/`. Die Aufnahme ist der Körper: Stille
abgeschnitten, harter Anschlag weich eingeblendet (8 bis 60 ms), Tiefpass 4. Ordnung, Ende weich ausgeblendet. Darüber
liegen gedämpfte Synthese-Schichten: abklingende Resonanzen (runder Körper), gleitende Töne mit weichen Obertönen
(Feder, Schub, Plopp), bandgefiltertes Rauschen mit wanderndem Filter (Whoosh, Zischen, Fauchen) und Marimba-artige
Töne (Einsammeln, Warnung, Ziel). Bei Klängen ohne passende Aufnahme (Whoosh, Sieg, Konfetti, knapp entkommen, Ziel)
ist alles Synthese. Leichte Tonhöhenstreuung je Ereignis kommt aus der Ereignisnummer (wie bisher), also reproduzierbar.

## Messwerte

**Helligkeit** (spektraler Schwerpunkt und Anteil über 2 kHz, je Datei): Die Kit-Klänge liegen zwischen 77 und 1184 Hz,
über 2 kHz höchstens 7 Prozent (Zischen beim Schmelzen); die bisherigen Marble-Works-Klänge liegen bei 81 bis 1246 Hz
und bis 9 Prozent. Das Kit ist damit so dunkel wie das freigegebene Vorbild, nichts Klirrendes.

**Mischung der ganzen Folge Seed 59** (offline gerechnet, vor AAC):

| | bisher (`cues`) | mit Kit |
|---|---|---|
| Lautheit | −23,65 LUFS | −23,79 LUFS |
| Spitze | −7,68 dBFS | −8,38 dBFS |
| Begrenzer | greift nicht ein | greift nicht ein |
| Stimmen | 120 | 146 |

Der Grundpegel wurde einmal so gesetzt, dass das Kit gleich laut ist wie die bisherige Probe (zuerst +1 dB ergab
−27,8 LUFS). Mehr Stimmen, weil jetzt auch Polster, Bröckeln, PHEW!, Einschlag, Schub und Konfetti klingen.

**Ganzer Export** `output/jagd-j10/the-lava-is-rising-seed59-kit.mp4` (lokal): 1080 × 1920, 60 fps, 21,47 s (1288 Bilder),
AAC 48 kHz Stereo, −23,8 LUFS, True Peak −8,4 dBTP, Begrenzer greift nicht ein, Profil `marble-kit-v1`; Prüfung des
Exporters OK (Codec, Auflösung, Bildrate, Bildanzahl, Dauer, Simulationszustand), ROSIE gewinnt. Zum Vergleich die
Probe mit bisherigem Ton (Ausschnitt 1 bis 21 s): −23,4 LUFS, −7,7 dBTP.

**Hörprobe** (lokal, `output/jagd-j10/kit-hoerprobe-1-marble.mp4`, 13,8 s, 10 Klangarten, und
`kit-hoerprobe-2-events.mp4`, 15,3 s, 13 Klangarten; jeder Klang mit englischem Namen, Pegel wie im Kit, ohne Begrenzer):
−29,6 und −27,7 LUFS. Die Probe ist bewusst leiser als ein Video, weil zwischen den Klängen Pausen liegen.

## Geprüft

- `node scripts/build-marble-kit-audio.mjs --check`: alle 32 Dateien gleich gebaut.
- Liga-Tests 34 von 34 (neu: Sound-Kit; alle Dateien da, nur `lavarise` mit Kit, alle Lava-Ereignisse klingen,
  Simulation mit und ohne Kit gleich).
- Audio-Tests (`audio`, `audio-camera-plan`, `marbleworks-camera-audio`) 27 von 27, weil `lib/audio.mjs` das neue
  Mischprofil kennt.
- `npm run golden`: identisch mit der Referenz.

## Grenzen

- **Niemand von uns kann hören.** Messwerte sagen nur, dass das Kit dunkel, gleich laut und ohne Begrenzer-Eingriff
  ist. Ob es hochwertiger klingt, entscheidet der Nutzer.
- Für Ticken (HURRY UP), Einfrieren, Ufo und „ins Schwarze“ hat das Kit v1 keinen eigenen Klang; dort bleiben die
  bisherigen Syntheseklänge. Für das Lava-Level spielt das keine Rolle.
- Für einen echten Glocken- oder Schimmerklang im Sieg fehlt eine weiche, lizenzfreie Aufnahme (die Kenney-Glocke ist
  hart und hell); der Akkord ist deshalb reine Synthese.
- Rollen ist im Kit, aber die Simulation meldet kein Rollen; es klingt nur bei `plank` und `nudge` anderer Level.
- Die Hörprobe läuft ohne die Stereoverteilung der Mischung (mono, mittig).
