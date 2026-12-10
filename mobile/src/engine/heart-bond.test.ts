import assert from 'node:assert/strict';
import test from 'node:test';

import {
  detectUserHeartMoodFromText,
  getBondTier,
  getHeartResonance,
} from './heart-bond.ts';

test('detects user heart emotions accurately from natural messages', () => {
  assert.equal(detectUserHeartMoodFromText('I feel so sad today'), 'sad');
  assert.equal(detectUserHeartMoodFromText('feeling really stressed and anxious'), 'stressed');
  assert.equal(detectUserHeartMoodFromText('I feel lonely right now'), 'lonely');
  assert.equal(detectUserHeartMoodFromText('Thank you, I feel grateful!'), 'grateful');
  assert.equal(detectUserHeartMoodFromText('What time is it?'), null);
});

test('heart resonance pairs user mood with empathetic pet state and BPM', () => {
  const stressed = getHeartResonance('stressed', 75);
  assert.equal(stressed.breathingGuide, true);
  assert.equal(stressed.heartBpm, 54);
  assert.equal(stressed.bondTier, 'Heart-Linked');

  const excited = getHeartResonance('excited', 92);
  assert.equal(excited.petEmotion, 'celebrating');
  assert.equal(excited.bondTier, 'Soul Companion');
  assert.equal(getBondTier(30), 'Curious Spark');
});
