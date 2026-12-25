// Marble Knockout, Gesamtlevel: Teil 1 von 2 der Browser-Prüfung. Fälle und Ablauf: knockout-level-seek.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLevels, CASES, PARTS } from './knockout-level-seek.mjs';

test('Gesamtlevel: Beide Teile zusammen prüfen jeden Fall genau einmal', () => {
  assert.deepEqual(PARTS.flat().sort((a, b) => a - b), CASES.map((_, i) => i));
});

test('Gesamtlevel (G2), Teil 1: Chromium rechnet wie Node; Seek-Regel mit Kamera an sechs Zeitpunkten je Format', () => checkLevels(0));
