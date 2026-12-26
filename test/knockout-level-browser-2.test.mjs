// Marble Knockout, Gesamtlevel: Teil 2 von 2 der Browser-Prüfung. Fälle und Ablauf: knockout-level-seek.mjs.
import { test } from 'node:test';
import { checkLevels } from './knockout-level-seek.mjs';

test('Gesamtlevel (G2), Teil 2: Chromium rechnet wie Node; Seek-Regel mit Kamera an sechs Zeitpunkten je Format', () => checkLevels(1));
