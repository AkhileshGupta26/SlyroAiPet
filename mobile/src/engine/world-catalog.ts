import type { FestivalTheme, IslandRoom } from '../types/slyro';

export interface DecorationCatalogItem {
  itemType: string;
  label: string;
  accentColor: string;
  recommendedRoom: IslandRoom | 'any';
  festival?: FestivalTheme;
}

export const DECORATION_CATALOG: DecorationCatalogItem[] = [
  {
    itemType: 'moon_lamp',
    label: 'Moon Lamp',
    accentColor: '#38BDF8',
    recommendedRoom: 'bedroom',
  },
  {
    itemType: 'cozy_hammock',
    label: 'Nebula Hammock',
    accentColor: '#A855F7',
    recommendedRoom: 'bedroom',
  },
  {
    itemType: 'glowing_bonsai',
    label: 'Starlight Bonsai',
    accentColor: '#34D399',
    recommendedRoom: 'garden',
  },
  {
    itemType: 'crystal_fountain',
    label: 'Crystal Fountain',
    accentColor: '#22D3EE',
    recommendedRoom: 'garden',
  },
  {
    itemType: 'mini_piano_stage',
    label: 'Mini Stage Lights',
    accentColor: '#C084FC',
    recommendedRoom: 'music_room',
  },
  {
    itemType: 'spellbook_shelf',
    label: 'Spellbook Pedestal',
    accentColor: '#818CF8',
    recommendedRoom: 'library',
  },
  {
    itemType: 'holi_color_bowl',
    label: 'Holi Gulal Bowls',
    accentColor: '#EC4899',
    recommendedRoom: 'any',
    festival: 'holi',
  },
  {
    itemType: 'diwali_diya_row',
    label: 'Glowing Diyas',
    accentColor: '#F59E0B',
    recommendedRoom: 'any',
    festival: 'diwali',
  },
  {
    itemType: 'birthday_cake_table',
    label: 'Birthday Cake',
    accentColor: '#FACC15',
    recommendedRoom: 'any',
    festival: 'birthday',
  },
];

export interface SkyAtmosphere {
  skyTop: string;
  skyBottom: string;
  islandTop: string;
  islandCliff: string;
  isNight: boolean;
  weatherOverlay: 'none' | 'rain' | 'snow' | 'storm';
}

export function getSkyAtmosphere(
  localHour: number,
  weatherCondition: string = 'clear',
  festival: FestivalTheme = 'none'
): SkyAtmosphere {
  const isNight = localHour >= 20 || localHour < 6;
  const isEvening = localHour >= 17 && localHour < 20;

  let skyTop = isNight ? '#070314' : isEvening ? '#1E1145' : '#13103A';
  let skyBottom = isNight ? '#160B33' : isEvening ? '#4C1D95' : '#1E2A6E';
  let islandTop = '#2D1A63';
  let islandCliff = '#160B38';

  if (festival === 'holi') {
    skyTop = '#2B0A3D';
    skyBottom = '#5B1A69';
    islandTop = '#3F1D7A';
  } else if (festival === 'diwali') {
    skyTop = '#140826';
    skyBottom = '#4A1E1B';
    islandTop = '#3B1A5A';
  } else if (festival === 'birthday') {
    skyTop = '#120C3A';
    skyBottom = '#2C1B6E';
  } else if (festival === 'christmas') {
    skyTop = '#0C1E35';
    skyBottom = '#164E63';
    islandTop = '#1E3A5F';
  } else if (festival === 'new_year') {
    skyTop = '#090D2E';
    skyBottom = '#3B0764';
    islandTop = '#2E1065';
  }

  const cond = weatherCondition.toLowerCase();
  const weatherOverlay: SkyAtmosphere['weatherOverlay'] =
    cond === 'rain' || cond === 'storm' || cond === 'snow' ? cond : 'none';

  return {
    skyTop,
    skyBottom,
    islandTop,
    islandCliff,
    isNight,
    weatherOverlay,
  };
}
