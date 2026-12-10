import assert from 'node:assert/strict';
import test from 'node:test';

import { EMOTION_MOTION_PROFILES, getEmotionMotionProfile } from './emotion-motion.ts';
import type { SlyroEmotion } from '../types/slyro.ts';

const ALL_EMOTIONS: SlyroEmotion[] = [
  'idle',
  'walking',
  'happy',
  'excited',
  'love',
  'curious',
  'shy',
  'thinking',
  'talking',
  'sleeping',
  'sad',
  'angry',
  'annoyed',
  'dizzy',
  'bored',
  'dancing',
  'playing_music',
  'casting_magic',
  'celebrating',
];

test('every emotion has a distinct valid articulated choreography profile', () => {
  for (const emotion of ALL_EMOTIONS) {
    const profile = getEmotionMotionProfile(emotion);
    assert.ok(profile.cycleMs > 0);
    assert.ok(profile.pulseScale >= 0.9 && profile.pulseScale <= 1.2);
    assert.ok(profile.legStepY >= 0);
  }
  assert.equal(Object.keys(EMOTION_MOTION_PROFILES).length, 19);
  assert.ok(getEmotionMotionProfile('sleeping').bodyRollDeg >= 70);
  assert.ok(getEmotionMotionProfile('sleeping').restOffsetY >= 25);
  assert.equal(getEmotionMotionProfile('sleeping').legStepY, 0);
  assert.ok(getEmotionMotionProfile('walking').patrolDistanceX > 0);
  assert.ok(getEmotionMotionProfile('walking').legStrideDeg >= 20);
  assert.ok(getEmotionMotionProfile('dancing').legStepY >= 12);
  assert.ok(getEmotionMotionProfile('casting_magic').rightWandDeg >= 45);
  assert.equal(getEmotionMotionProfile('casting_magic').wandFlare, true);
});
