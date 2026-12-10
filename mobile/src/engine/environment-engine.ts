import type {
  EnvironmentWeather,
  EquippedWearables,
  FestivalTheme,
  SpecialCalendarDate,
  ThermalFeeling,
  WeatherCondition,
} from '../types/slyro';

export interface UpcomingOccasion {
  title: string;
  monthDay: string;
  kind: SpecialCalendarDate['kind'];
  daysUntil: number;
}

export interface EnvironmentAdaptationResult {
  effectiveWearables: EquippedWearables;
  thermalFeeling: ThermalFeeling;
  carryingUmbrella: boolean;
  weatherParticles: 'none' | 'rain' | 'snow' | 'storm' | 'heat';
  activeOccasionLabel: string | null;
  upcomingOccasions: UpcomingOccasion[];
  busyFocusMode: boolean;
  matchedFestival: FestivalTheme;
  reasons: string[];
  briefLine: string;
}

export interface WeatherPreset {
  id: string;
  label: string;
  weather: EnvironmentWeather;
}

export const WEATHER_SIMULATION_PRESETS: WeatherPreset[] = [
  {
    id: 'rainy',
    label: '🌧️ Rain 18°C',
    weather: {
      condition: 'rain',
      temperatureC: 18,
      apparentTemperatureC: 17,
      windSpeedKmh: 16,
      humidityPercent: 88,
      thermalFeeling: 'comfortable',
      isDay: true,
      description: 'Steady rain showers',
      petReaction: 'Opened my glowing Nebula Umbrella and raincoat to stay dry!',
      cityName: 'Simulated Sky',
      source: 'simulator',
    },
  },
  {
    id: 'cold_snow',
    label: '❄️ Snow 2°C',
    weather: {
      condition: 'snow',
      temperatureC: 2,
      apparentTemperatureC: -1,
      windSpeedKmh: 14,
      humidityPercent: 78,
      thermalFeeling: 'freezing',
      isDay: true,
      description: 'Crisp snowfall',
      petReaction: 'Brrr! Bundled into my beanie and cozy thermal scarf!',
      cityName: 'Simulated Sky',
      source: 'simulator',
    },
  },
  {
    id: 'hot_summer',
    label: '☀️ Hot 37°C',
    weather: {
      condition: 'clear',
      temperatureC: 37,
      apparentTemperatureC: 39,
      windSpeedKmh: 8,
      humidityPercent: 34,
      thermalFeeling: 'hot',
      isDay: true,
      description: 'Bright sunny heatwave',
      petReaction: 'Whew, 37°C! Putting on my Solar Straw Hat and cyber shades!',
      cityName: 'Simulated Sky',
      source: 'simulator',
    },
  },
  {
    id: 'storm',
    label: '⛈️ Storm 15°C',
    weather: {
      condition: 'storm',
      temperatureC: 15,
      apparentTemperatureC: 13,
      windSpeedKmh: 32,
      humidityPercent: 92,
      thermalFeeling: 'cold',
      isDay: false,
      description: 'Thunderstorm & wind',
      petReaction: 'Holding tight to my Nebula Umbrella in the thunder!',
      cityName: 'Simulated Sky',
      source: 'simulator',
    },
  },
  {
    id: 'breezy',
    label: '🌤️ Mild 23°C',
    weather: {
      condition: 'clear',
      temperatureC: 23,
      apparentTemperatureC: 23,
      windSpeedKmh: 9,
      humidityPercent: 52,
      thermalFeeling: 'comfortable',
      isDay: true,
      description: 'Clear & comfortable',
      petReaction: '23°C — feeling comfortable and ready to explore!',
      cityName: 'Simulated Sky',
      source: 'simulator',
    },
  },
];

export function classifyThermalFeeling(
  tempC: number | null | undefined,
  condition: WeatherCondition = 'clear'
): ThermalFeeling {
  if (condition === 'snow' && (tempC === null || tempC === undefined || tempC <= 8)) {
    return 'freezing';
  }
  if (tempC === null || tempC === undefined || Number.isNaN(tempC)) {
    return 'comfortable';
  }
  if (tempC < 8) return 'freezing';
  if (tempC < 16) return 'cold';
  if (tempC <= 27) return 'comfortable';
  if (tempC < 33) return 'warm';
  return 'hot';
}

export function extractMonthDay(dateInput: string | null | undefined): string | null {
  if (!dateInput) return null;
  const trimmed = dateInput.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[2]}-${isoMatch[3]}`;
  }
  const mdMatch = trimmed.match(/^(\d{2})-(\d{2})$/);
  if (mdMatch) {
    return `${mdMatch[1]}-${mdMatch[2]}`;
  }
  const icsMatch = trimmed.match(/^(\d{4})(\d{2})(\d{2})/);
  if (icsMatch) {
    return `${icsMatch[2]}-${icsMatch[3]}`;
  }
  return null;
}

export function getTodayMonthDay(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
}

export function classifyCalendarKind(
  summary: string
): SpecialCalendarDate['kind'] {
  const lower = summary.toLowerCase();
  if (/birthday|bday|born/.test(lower)) return 'birthday';
  if (/anniversary|wedding/.test(lower)) return 'anniversary';
  if (/holi|diwali|deepawali|christmas|xmas|eid|new year|pongal|navratri|festival/.test(lower)) {
    return 'festival';
  }
  return 'event';
}

export function parseIcsEvents(icsText: string): SpecialCalendarDate[] {
  const blocks = icsText.split(/BEGIN:VEVENT/i).slice(1);
  const events: SpecialCalendarDate[] = [];

  blocks.forEach((block, index) => {
    const endIdx = block.search(/END:VEVENT/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const summaryMatch = body.match(/SUMMARY[^:]*:(.+)/i);
    const dtStartMatch = body.match(/DTSTART[^:]*:([0-9T]+)/i);
    const rawTitle = summaryMatch?.[1]?.trim();
    const rawDate = dtStartMatch?.[1]?.trim();
    const monthDay = extractMonthDay(rawDate);
    if (!rawTitle || !monthDay) return;

    events.push({
      id: `ics-${monthDay}-${index}`,
      title: rawTitle.replace(/\\,/g, ',').slice(0, 60),
      monthDay,
      kind: classifyCalendarKind(rawTitle),
      source: 'ics',
    });
  });

  return events;
}

export function findUpcomingOccasions(
  specialDates: SpecialCalendarDate[],
  referenceDate: Date = new Date(),
  windowDays: number = 3
): UpcomingOccasion[] {
  const upcoming: UpcomingOccasion[] = [];
  const seen = new Set<string>();

  for (let offset = 1; offset <= windowDays; offset += 1) {
    const target = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + offset
    );
    const md = getTodayMonthDay(target);
    specialDates.forEach((item) => {
      if (item.monthDay === md) {
        const key = `${item.monthDay}:${item.title}`;
        if (!seen.has(key)) {
          seen.add(key);
          upcoming.push({
            title: item.title,
            monthDay: item.monthDay,
            kind: item.kind,
            daysUntil: offset,
          });
        }
      }
    });
  }
  return upcoming;
}

export function detectCalendarOccasion(params: {
  todayMonthDay: string;
  userBirthdayISO?: string | null;
  specialDates?: SpecialCalendarDate[];
  backendFestival?: FestivalTheme;
  backendFestivalName?: string | null;
}): { festival: FestivalTheme; label: string | null } {
  const {
    todayMonthDay,
    userBirthdayISO,
    specialDates = [],
    backendFestival = 'none',
    backendFestivalName = null,
  } = params;

  const userBirthdayMd = extractMonthDay(userBirthdayISO);
  if (userBirthdayMd && userBirthdayMd === todayMonthDay) {
    return { festival: 'birthday', label: '🎂 Your Birthday Today!' };
  }

  const todayEvents = specialDates.filter((item) => item.monthDay === todayMonthDay);
  const birthdayEvent = todayEvents.find((e) => e.kind === 'birthday');
  if (birthdayEvent) {
    return { festival: 'birthday', label: `🎂 ${birthdayEvent.title}` };
  }

  const festivalEvent = todayEvents.find((e) => e.kind === 'festival');
  if (festivalEvent) {
    const lower = festivalEvent.title.toLowerCase();
    const theme: FestivalTheme = lower.includes('holi')
      ? 'holi'
      : lower.includes('diwali') || lower.includes('deepawali')
        ? 'diwali'
        : lower.includes('christmas') || lower.includes('xmas')
          ? 'christmas'
          : lower.includes('new year')
            ? 'new_year'
            : 'birthday';
    return { festival: theme, label: `🎉 ${festivalEvent.title}` };
  }

  if (backendFestival !== 'none') {
    return {
      festival: backendFestival,
      label: backendFestivalName || `🎉 ${backendFestival.replace('_', ' ')}`,
    };
  }

  if (todayMonthDay === '12-25' || todayMonthDay === '12-24') {
    return { festival: 'christmas', label: '🎄 Winter Holiday Celebration' };
  }
  if (todayMonthDay === '01-01') {
    return { festival: 'new_year', label: '🎆 New Year Celebration' };
  }

  const firstEvent = todayEvents[0];
  if (firstEvent) {
    return { festival: 'none', label: `📅 ${firstEvent.title}` };
  }

  return { festival: 'none', label: null };
}

export function resolveEnvironmentAdaptation(params: {
  baseWearables: EquippedWearables;
  weather: EnvironmentWeather | null;
  festival: FestivalTheme;
  festivalName?: string | null;
  specialDates?: SpecialCalendarDate[];
  userBirthdayISO?: string | null;
  todayMonthDay?: string;
  referenceDate?: Date;
  autoAdaptGear: boolean;
  preserveRecentUtility?: boolean;
}): EnvironmentAdaptationResult {
  const {
    baseWearables,
    weather,
    festival,
    festivalName = null,
    specialDates = [],
    userBirthdayISO = null,
    referenceDate = new Date(),
    todayMonthDay = getTodayMonthDay(referenceDate),
    autoAdaptGear,
    preserveRecentUtility = false,
  } = params;

  const condition: WeatherCondition = weather?.condition ?? 'clear';
  const tempForThermal =
    weather?.apparentTemperatureC ?? weather?.temperatureC ?? null;
  const thermalFeeling =
    weather?.thermalFeeling ?? classifyThermalFeeling(tempForThermal, condition);

  const occasion = detectCalendarOccasion({
    todayMonthDay,
    userBirthdayISO,
    specialDates,
    backendFestival: festival,
    backendFestivalName: festivalName,
  });

  const upcomingOccasions = findUpcomingOccasions(specialDates, referenceDate, 3);
  const todayBusyEvent = specialDates.find(
    (item) =>
      item.monthDay === todayMonthDay &&
      item.kind === 'event' &&
      /meeting|exam|study|focus|work|interview|call|deadline/.test(
        item.title.toLowerCase()
      )
  );
  const busyFocusMode = Boolean(todayBusyEvent);

  const effective: EquippedWearables = { ...baseWearables };
  const reasons: string[] = [];

  if (autoAdaptGear) {
    // 1. Rain / Storm -> automatic glowing Nebula Umbrella + Raincoat
    if (condition === 'rain' || condition === 'storm') {
      if (!preserveRecentUtility) {
        effective.utility = 'umbrella';
        reasons.push('Opened Nebula Umbrella automatically for rain');
      }
      if (effective.outfit !== 'builder_vest') {
        effective.outfit = 'rain_poncho';
        reasons.push('Wearing Skyline Raincoat');
      }
      if (thermalFeeling === 'cold' || thermalFeeling === 'freezing') {
        effective.hat = 'beanie_hat';
      }
    } else if (
      condition === 'snow' ||
      thermalFeeling === 'freezing' ||
      thermalFeeling === 'cold'
    ) {
      // 2. Cold / Snow -> Cozy Beanie & Thermal Scarf
      effective.hat = 'beanie_hat';
      if (effective.outfit !== 'builder_vest') {
        effective.outfit = 'winter_scarf';
      }
      reasons.push(
        condition === 'snow'
          ? 'Bundled in Cozy Beanie & Scarf for snow'
          : 'Put on Cozy Beanie & Thermal Scarf for chilly weather'
      );
    } else if (thermalFeeling === 'hot') {
      // 3. Hot Weather -> Solar Straw Hat + Cyber Shades
      effective.hat = 'sun_hat';
      if (effective.outfit !== 'builder_vest') {
        effective.outfit = 'summer_cool';
      }
      reasons.push('Switched to Solar Straw Hat & Cyber Shades for the heat');
    }

    // 4. Birthday / Celebration crown overlay when comfortable
    if (
      occasion.festival === 'birthday' &&
      thermalFeeling !== 'freezing' &&
      thermalFeeling !== 'cold'
    ) {
      effective.hat = 'birthday_crown';
      reasons.push(`Celebrating ${occasion.label ?? 'Birthday'}!`);
    } else if (
      occasion.festival !== 'none' &&
      !reasons.some((r) => r.includes('Beanie') || r.includes('Solar'))
    ) {
      reasons.push(`Dressed for ${occasion.label ?? occasion.festival}`);
    }

    // 5. Focus / Meeting day -> put on headphones gently when none equipped
    if (busyFocusMode && !effective.headphones) {
      effective.headphones = 'neon_phones';
      reasons.push(`Focus headphones on for "${todayBusyEvent?.title}"`);
    }
  }

  const weatherParticles: EnvironmentAdaptationResult['weatherParticles'] =
    condition === 'rain'
      ? 'rain'
      : condition === 'storm'
        ? 'storm'
        : condition === 'snow'
          ? 'snow'
          : thermalFeeling === 'hot'
            ? 'heat'
            : 'none';

  const carryingUmbrella = effective.utility === 'umbrella';
  const tempBadge =
    weather?.temperatureC !== null && weather?.temperatureC !== undefined
      ? `${Math.round(weather.temperatureC)}°C`
      : null;

  const briefParts = [
    tempBadge ? `${tempBadge} (${thermalFeeling})` : weather?.description ?? 'Island Sky',
    reasons[0] ?? (occasion.label ? occasion.label : null),
  ].filter(Boolean);

  return {
    effectiveWearables: effective,
    thermalFeeling,
    carryingUmbrella,
    weatherParticles,
    activeOccasionLabel: occasion.label,
    upcomingOccasions,
    busyFocusMode,
    matchedFestival: occasion.festival,
    reasons,
    briefLine: briefParts.join(' · '),
  };
}

export interface ProactiveCheckIn {
  greeting: string;
  careAction: 'warm_tea' | 'cool_mist' | 'cozy_charge' | 'celebrate' | 'starlight_treat';
  careLabel: string;
}

export function buildProactiveCheckIn(params: {
  adaptation: EnvironmentAdaptationResult;
  batteryPercent: number | null;
  isCharging: boolean;
  localHour?: number;
}): ProactiveCheckIn {
  const {
    adaptation,
    batteryPercent,
    isCharging,
    localHour = new Date().getHours(),
  } = params;

  const partOfDay =
    localHour < 12 ? 'morning' : localHour < 17 ? 'afternoon' : localHour < 21 ? 'evening' : 'night';

  if (batteryPercent !== null && batteryPercent <= 20 && !isCharging) {
    return {
      greeting: `Heads up! Device battery is at ${batteryPercent}% — plug in while I keep things cozy.`,
      careAction: 'cozy_charge',
      careLabel: '🔋 Energy Hug',
    };
  }

  if (adaptation.matchedFestival === 'birthday' || adaptation.activeOccasionLabel?.includes('🎂')) {
    return {
      greeting: `${adaptation.activeOccasionLabel ?? 'Special Birthday'}! Ready to cast celebration sparkles?`,
      careAction: 'celebrate',
      careLabel: '🎉 Celebrate!',
    };
  }

  if (adaptation.carryingUmbrella) {
    return {
      greeting: `Good ${partOfDay}! Rain outside — holding my Nebula Umbrella to keep us dry.`,
      careAction: 'warm_tea',
      careLabel: '☕ Warm Tea',
    };
  }

  if (adaptation.thermalFeeling === 'freezing' || adaptation.thermalFeeling === 'cold') {
    return {
      greeting: `Brrr, chilly ${partOfDay}! Bundled in my scarf & beanie to stay warm.`,
      careAction: 'warm_tea',
      careLabel: '☕ Warm Cocoa',
    };
  }

  if (adaptation.thermalFeeling === 'hot') {
    return {
      greeting: `Whew, hot ${partOfDay}! Shades & straw hat are on — remember to hydrate!`,
      careAction: 'cool_mist',
      careLabel: '🧊 Cool Mist',
    };
  }

  if (adaptation.upcomingOccasions.length > 0) {
    const nextUp = adaptation.upcomingOccasions[0];
    return {
      greeting: `Reminder: ${nextUp.title} is in ${nextUp.daysUntil} day${nextUp.daysUntil === 1 ? '' : 's'}!`,
      careAction: 'starlight_treat',
      careLabel: '✨ Starlight Treat',
    };
  }

  return {
    greeting: `Happy ${partOfDay}! All clear on the floating island today.`,
    careAction: 'starlight_treat',
    careLabel: '✨ Starlight Snack',
  };
}
