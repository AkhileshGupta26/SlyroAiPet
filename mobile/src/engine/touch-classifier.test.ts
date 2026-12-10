import assert from 'node:assert/strict';
import test from 'node:test';

import {
  classifyCharacterGesture,
  classifyTouchIntensity,
  isAccelerometerShake,
} from './touch-classifier.ts';

test('gentle slow stroke classifies as soft touch', () => {
  const result = classifyTouchIntensity({
    durationMs: 320,
    peakVelocity: 180,
    distancePx: 45,
    recentTapCount: 1,
    force: 0.25,
  });
  assert.equal(result, 'soft');
});

test('high velocity or repeated rapid poke classifies as hard touch', () => {
  assert.equal(
    classifyTouchIntensity({
      durationMs: 90,
      peakVelocity: 920,
      distancePx: 30,
      recentTapCount: 1,
    }),
    'hard'
  );
  assert.equal(
    classifyTouchIntensity({
      durationMs: 70,
      peakVelocity: 150,
      distancePx: 4,
      recentTapCount: 3,
    }),
    'hard'
  );
});

test('accelerometer shake obeys threshold and cooldown', () => {
  assert.equal(isAccelerometerShake(0.2, 0.9, 0.3, 5000, 0), false);
  assert.equal(isAccelerometerShake(2.1, 1.4, 0.5, 5000, 0), true);
  assert.equal(isAccelerometerShake(2.1, 1.4, 0.5, 5500, 5000), false);
});

test('classifies swipe up, left/right spiral, down duck, and single live tap', () => {
  assert.equal(
    classifyCharacterGesture({
      dx: 4,
      dy: -85,
      durationMs: 180,
      peakVelocity: 620,
      distancePx: 85,
      recentTapCount: 1,
    }),
    'swipe_up'
  );
  assert.equal(
    classifyCharacterGesture({
      dx: 92,
      dy: 6,
      durationMs: 190,
      peakVelocity: 580,
      distancePx: 92,
      recentTapCount: 1,
    }),
    'swipe_right'
  );
  assert.equal(
    classifyCharacterGesture({
      dx: -88,
      dy: -5,
      durationMs: 210,
      peakVelocity: 540,
      distancePx: 88,
      recentTapCount: 1,
    }),
    'swipe_left'
  );
  assert.equal(
    classifyCharacterGesture({
      dx: 2,
      dy: 76,
      durationMs: 220,
      peakVelocity: 500,
      distancePx: 76,
      recentTapCount: 1,
    }),
    'swipe_down'
  );
  assert.equal(
    classifyCharacterGesture({
      dx: 2,
      dy: 1,
      durationMs: 110,
      peakVelocity: 80,
      distancePx: 2,
      recentTapCount: 1,
    }),
    'single_tap'
  );
});
