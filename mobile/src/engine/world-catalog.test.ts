import assert from 'node:assert/strict';
import test from 'node:test';

import { getSkyAtmosphere } from './world-catalog.ts';

test('sky atmosphere adapts to night, rain weather, and festivals', () => {
  const nightRain = getSkyAtmosphere(23, 'rain', 'none');
  assert.equal(nightRain.isNight, true);
  assert.equal(nightRain.weatherOverlay, 'rain');

  const holiDay = getSkyAtmosphere(11, 'clear', 'holi');
  assert.equal(holiDay.isNight, false);
  assert.equal(holiDay.weatherOverlay, 'none');
  assert.equal(holiDay.skyTop, '#2B0A3D');

  const diwaliNight = getSkyAtmosphere(21, 'storm', 'diwali');
  assert.equal(diwaliNight.isNight, true);
  assert.equal(diwaliNight.weatherOverlay, 'storm');
  assert.equal(diwaliNight.skyBottom, '#4A1E1B');
});
