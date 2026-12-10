import assert from 'node:assert/strict';
import test from 'node:test';

import { composeOriginalMelody, selectDanceStyle } from './music-engine.ts';

test('selectDanceStyle maps tempo and energy to expected dance styles', () => {
  assert.equal(selectDanceStyle(76, 0.4), 'chill_sway');
  assert.equal(selectDanceStyle(105, 0.6), 'starlight_bounce');
  assert.equal(selectDanceStyle(124, 0.8), 'electric_spin');
  assert.equal(selectDanceStyle(148, 0.9), 'cosmic_rave');
});

test('composeOriginalMelody generates 6 playable notes for the chosen instrument', () => {
  const melody = composeOriginalMelody('piano');
  assert.equal(melody.instrument, 'piano');
  assert.equal(melody.notes.length, 6);
  assert.ok(melody.notes.every((n) => n.freqHz > 0));
});
