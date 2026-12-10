import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createInitialRuntimeState,
  parseLiveVoiceCommand,
  transitionPetState,
} from './emotion-state-machine.ts';
import { getHeartResonance } from './heart-bond.ts';

test('soft touches progress from happy to shy to love', () => {
  let state = createInitialRuntimeState(1000);
  state = transitionPetState(state, { type: 'TOUCH', intensity: 'soft', nowMs: 2000 });
  assert.equal(state.emotion, 'happy');

  state = transitionPetState(state, { type: 'TOUCH', intensity: 'soft', nowMs: 3000 });
  state = transitionPetState(state, { type: 'TOUCH', intensity: 'soft', nowMs: 4000 });
  assert.equal(state.emotion, 'shy');

  state = transitionPetState(state, { type: 'TOUCH', intensity: 'soft', nowMs: 5000 });
  assert.equal(state.emotion, 'love');
  assert.equal(state.activeSpell, 'heart_spark');
});

test('hard touches escalate from annoyed to angry, shake causes dizzy', () => {
  let state = createInitialRuntimeState(1000);
  state = transitionPetState(state, { type: 'TOUCH', intensity: 'hard', nowMs: 1500 });
  assert.equal(state.emotion, 'annoyed');

  state = transitionPetState(state, { type: 'TOUCH', intensity: 'hard', nowMs: 2000 });
  assert.equal(state.emotion, 'angry');
  assert.equal(state.activeSpell, 'angry_spark');

  state = transitionPetState(state, { type: 'TOUCH', intensity: 'shake', nowMs: 3000 });
  assert.equal(state.emotion, 'dizzy');
});

test('night idle triggers sleeping and festivals trigger celebrating spells', () => {
  const initial = createInitialRuntimeState(0);
  const sleeping = transitionPetState(initial, {
    type: 'TICK',
    localHour: 23,
    nowMs: 20_000,
  });
  assert.equal(sleeping.emotion, 'sleeping');

  const diwali = transitionPetState(sleeping, {
    type: 'FESTIVAL',
    festival: 'diwali',
    nowMs: 25_000,
  });
  assert.equal(diwali.emotion, 'celebrating');
  assert.equal(diwali.activeSpell, 'diwali_diya_fireworks');
});

test('special moves and daytime autonomous walking transitions work cleanly', () => {
  let state = createInitialRuntimeState(0);
  state = transitionPetState(state, {
    type: 'TICK',
    localHour: 14,
    nowMs: 25_000,
  });
  assert.equal(state.emotion, 'walking');

  state = transitionPetState(state, {
    type: 'SPECIAL_MOVE',
    move: 'backflip',
    nowMs: 30_000,
  });
  assert.equal(state.emotion, 'excited');
  assert.equal(state.activeMove, 'backflip');
  assert.equal(state.moveTriggerId, 1);

  state = transitionPetState(state, { type: 'SNAP_PHOTO', nowMs: 31_000 });
  assert.equal(state.photoTriggerId, 1);
  assert.equal(state.emotion, 'happy');

  state = transitionPetState(state, {
    type: 'SETTLE',
    localHour: 14,
    nowMs: 35_000,
  });
  assert.equal(state.emotion, 'idle');
  assert.equal(state.activeMove, 'none');
});

test('live tap greeting and voice command parser return pet actions and settle to normal', () => {
  let state = createInitialRuntimeState(0);
  state = transitionPetState(state, {
    type: 'LIVE_GREETING',
    userName: 'Aarav',
    nowMs: 1000,
  });
  assert.equal(state.emotion, 'excited');
  assert.match(state.statusMessage, /Hii Aarav!/);

  assert.equal(parseLiveVoiceCommand('Please take a photo of me!'), 'take_photo');
  assert.equal(parseLiveVoiceCommand('Dance for me Slyro'), 'dance');
  assert.equal(parseLiveVoiceCommand('Do a backflip'), 'backflip');
  assert.equal(parseLiveVoiceCommand('Make a spiral flip'), 'spiral_flip');

  state = transitionPetState(state, {
    type: 'SPECIAL_MOVE',
    move: 'spiral_flip_right',
    nowMs: 2000,
  });
  assert.equal(state.activeMove, 'spiral_flip_right');

  state = transitionPetState(state, {
    type: 'SETTLE',
    localHour: 15,
    nowMs: 20_000,
  });
  assert.equal(state.emotion, 'idle');
  assert.equal(state.activeMove, 'none');
});

test('user heart feeling and heart sync drive empathetic mood, color, and BPM', () => {
  let state = createInitialRuntimeState(0);
  state = transitionPetState(state, {
    type: 'USER_HEART_FEELING',
    mood: 'sad',
    resonance: getHeartResonance('sad', state.affection),
    nowMs: 1000,
  });
  assert.equal(state.userHeartMood, 'sad');
  assert.equal(state.emotion, 'sad');
  assert.equal(state.heartBpm, 58);

  state = transitionPetState(state, { type: 'HEART_SYNC', nowMs: 2000 });
  assert.equal(state.emotion, 'love');
  assert.equal(state.heartColorHex, '#F472B6');
  assert.ok(state.affection > 72);
});
