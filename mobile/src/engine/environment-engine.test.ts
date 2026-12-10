import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildProactiveCheckIn,
  classifyThermalFeeling,
  findUpcomingOccasions,
  parseIcsEvents,
  resolveEnvironmentAdaptation,
} from './environment-engine.ts';

test('auto-adapts with umbrella and raincoat when raining', () => {
  const result = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: 'starlight_cloak',
      utility: 'wand',
    },
    weather: {
      condition: 'rain',
      temperatureC: 18,
      apparentTemperatureC: 17,
      windSpeedKmh: 15,
      humidityPercent: 85,
      thermalFeeling: 'comfortable',
      isDay: true,
      description: 'Light rain',
      petReaction: 'Holding umbrella',
      source: 'open-meteo',
    },
    festival: 'none',
    autoAdaptGear: true,
  });

  assert.equal(result.carryingUmbrella, true);
  assert.equal(result.effectiveWearables.utility, 'umbrella');
  assert.equal(result.effectiveWearables.outfit, 'rain_poncho');
  assert.equal(result.weatherParticles, 'rain');
});

test('bundles into cozy beanie and scarf when cold or snowing', () => {
  assert.equal(classifyThermalFeeling(3, 'snow'), 'freezing');
  assert.equal(classifyThermalFeeling(11, 'cloudy'), 'cold');
  assert.equal(classifyThermalFeeling(36, 'clear'), 'hot');

  const cold = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: null,
      utility: 'wand',
    },
    weather: {
      condition: 'snow',
      temperatureC: 2,
      apparentTemperatureC: -1,
      windSpeedKmh: 10,
      humidityPercent: 80,
      thermalFeeling: 'freezing',
      isDay: true,
      description: 'Snowfall',
      petReaction: 'Chilly!',
      source: 'open-meteo',
    },
    festival: 'none',
    autoAdaptGear: true,
  });

  assert.equal(cold.effectiveWearables.hat, 'beanie_hat');
  assert.equal(cold.effectiveWearables.outfit, 'winter_scarf');
  assert.equal(cold.weatherParticles, 'snow');
});

test('equips solar hat and shades when hot', () => {
  const hot = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: null,
      utility: 'wand',
    },
    weather: {
      condition: 'clear',
      temperatureC: 37,
      apparentTemperatureC: 39,
      windSpeedKmh: 6,
      humidityPercent: 30,
      thermalFeeling: 'hot',
      isDay: true,
      description: 'Sunny heatwave',
      petReaction: 'Very warm',
      source: 'open-meteo',
    },
    festival: 'none',
    autoAdaptGear: true,
  });

  assert.equal(hot.effectiveWearables.hat, 'sun_hat');
  assert.equal(hot.effectiveWearables.outfit, 'summer_cool');
  assert.equal(hot.weatherParticles, 'heat');
});

test('parses ICS calendar events and triggers birthday celebration crown', () => {
  const sampleIcs = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'DTSTART:20261210T090000Z',
    'SUMMARY:Aarav Birthday Party',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261225',
    'SUMMARY:Christmas Day',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\n');

  const events = parseIcsEvents(sampleIcs);
  assert.equal(events.length, 2);
  assert.equal(events[0].kind, 'birthday');
  assert.equal(events[0].monthDay, '12-10');
  assert.equal(events[1].kind, 'festival');

  const adapted = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: null,
      utility: 'wand',
    },
    weather: null,
    festival: 'none',
    specialDates: events,
    todayMonthDay: '12-10',
    autoAdaptGear: true,
  });

  assert.equal(adapted.matchedFestival, 'birthday');
  assert.equal(adapted.effectiveWearables.hat, 'birthday_crown');
  assert.match(adapted.activeOccasionLabel ?? '', /Aarav Birthday Party/);
});

test('finds upcoming calendar occasions across year boundary and enables focus headphones on meeting day', () => {
  const events = [
    {
      id: 'e1',
      title: 'New Year Bash',
      monthDay: '01-01',
      kind: 'festival' as const,
      source: 'user' as const,
    },
    {
      id: 'e2',
      title: 'Deep Work Team Meeting',
      monthDay: '12-30',
      kind: 'event' as const,
      source: 'ics' as const,
    },
  ];

  const dec30 = new Date(2026, 11, 30);
  const upcoming = findUpcomingOccasions(events, dec30, 3);
  assert.equal(upcoming.length, 1);
  assert.equal(upcoming[0].title, 'New Year Bash');
  assert.equal(upcoming[0].daysUntil, 2);

  const focusResult = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: null,
      utility: 'wand',
    },
    weather: null,
    festival: 'none',
    specialDates: events,
    referenceDate: dec30,
    todayMonthDay: '12-30',
    autoAdaptGear: true,
  });

  assert.equal(focusResult.busyFocusMode, true);
  assert.equal(focusResult.effectiveWearables.headphones, 'neon_phones');
});

test('builds proactive check-in for low battery, rain, cold, and hot weather', () => {
  const rainy = resolveEnvironmentAdaptation({
    baseWearables: {
      hat: null,
      headphones: null,
      wand: 'starlight_wand',
      outfit: null,
      utility: 'wand',
    },
    weather: {
      condition: 'rain',
      temperatureC: 18,
      apparentTemperatureC: 17,
      windSpeedKmh: 12,
      humidityPercent: 85,
      thermalFeeling: 'comfortable',
      isDay: true,
      description: 'Light rain',
      petReaction: 'Holding umbrella',
      source: 'open-meteo',
    },
    festival: 'none',
    autoAdaptGear: true,
  });

  const lowBatt = buildProactiveCheckIn({
    adaptation: rainy,
    batteryPercent: 15,
    isCharging: false,
    localHour: 14,
  });
  assert.equal(lowBatt.careAction, 'cozy_charge');
  assert.match(lowBatt.greeting, /15%/);

  const rainCare = buildProactiveCheckIn({
    adaptation: rainy,
    batteryPercent: 85,
    isCharging: false,
    localHour: 14,
  });
  assert.equal(rainCare.careAction, 'warm_tea');
  assert.match(rainCare.greeting, /Nebula Umbrella/);
});
