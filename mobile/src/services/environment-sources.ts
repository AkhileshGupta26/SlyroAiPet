import { Platform } from 'react-native';

import type {
  EnvironmentWeather,
  SpecialCalendarDate,
  WeatherCondition,
} from '@/types/slyro';
import {
  classifyCalendarKind,
  classifyThermalFeeling,
} from '@/engine/environment-engine';
import { nativeBridge } from '@/services/native-bridge';

export interface CityLocationPreset {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
}

export const CITY_PRESETS: CityLocationPreset[] = [
  { id: 'delhi', label: 'New Delhi', latitude: 28.6139, longitude: 77.209 },
  { id: 'mumbai', label: 'Mumbai', latitude: 19.076, longitude: 72.8777 },
  { id: 'london', label: 'London', latitude: 51.5074, longitude: -0.1278 },
  { id: 'tokyo', label: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
  { id: 'reykjavik', label: 'Reykjavik', latitude: 64.1466, longitude: -21.9426 },
  { id: 'dubai', label: 'Dubai', latitude: 25.2048, longitude: 55.2708 },
];

export async function getLiveBrowserOrDeviceCoords(): Promise<{
  latitude: number;
  longitude: number;
} | null> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 4000);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timer);
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          clearTimeout(timer);
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 3500, maximumAge: 300_000 }
      );
    });
  }
  if (Platform.OS === 'android') {
    return nativeBridge.getDeviceLocation();
  }
  return null;
}

export async function syncDeviceCalendarEvents(
  daysAhead: number = 14
): Promise<{ events: SpecialCalendarDate[]; supported: boolean }> {
  if (!nativeBridge.isAvailable()) {
    return { events: [], supported: false };
  }
  const raw = await nativeBridge.getDeviceCalendarEvents(daysAhead);
  const events: SpecialCalendarDate[] = raw.map((ev, idx) => ({
    id: `devcal-${ev.monthDay}-${idx}`,
    title: ev.title.slice(0, 60),
    monthDay: ev.monthDay,
    kind: classifyCalendarKind(ev.title),
    source: 'device_calendar',
  }));
  return { events, supported: true };
}

export async function getDeviceBatterySnapshot(): Promise<{
  levelPercent: number | null;
  isCharging: boolean;
}> {
  if (
    Platform.OS === 'web' &&
    typeof navigator !== 'undefined' &&
    'getBattery' in navigator &&
    typeof (navigator as unknown as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery === 'function'
  ) {
    try {
      const mgr = await (
        navigator as unknown as {
          getBattery: () => Promise<{ level: number; charging: boolean }>;
        }
      ).getBattery();
      return {
        levelPercent: Math.round(mgr.level * 100),
        isCharging: Boolean(mgr.charging),
      };
    } catch {
      return { levelPercent: null, isCharging: false };
    }
  }
  return { levelPercent: null, isCharging: false };
}

const VALID_CONDITIONS: Set<string> = new Set([
  'clear',
  'cloudy',
  'rain',
  'storm',
  'snow',
  'fog',
]);

export function mapBackendWeatherToEnvironment(
  backendWeather: {
    condition: string;
    temperature_c: number | null;
    apparent_temperature_c?: number | null;
    wind_speed_kmh?: number | null;
    humidity_percent?: number | null;
    thermal_feeling?: string;
    is_day: boolean;
    description: string;
    pet_reaction: string;
    source?: string;
  },
  cityName?: string
): EnvironmentWeather {
  const condition = (
    VALID_CONDITIONS.has(backendWeather.condition)
      ? backendWeather.condition
      : 'clear'
  ) as WeatherCondition;
  const effectiveTemp =
    backendWeather.apparent_temperature_c ?? backendWeather.temperature_c ?? null;
  const thermalFeeling = classifyThermalFeeling(effectiveTemp, condition);

  return {
    condition,
    temperatureC: backendWeather.temperature_c,
    apparentTemperatureC: backendWeather.apparent_temperature_c ?? null,
    windSpeedKmh: backendWeather.wind_speed_kmh ?? null,
    humidityPercent: backendWeather.humidity_percent ?? null,
    thermalFeeling,
    isDay: backendWeather.is_day,
    description: backendWeather.description,
    petReaction: backendWeather.pet_reaction,
    cityName,
    source: backendWeather.source ?? 'open-meteo',
  };
}
