import { FestivalTheme, WearableSlot } from '@/types/slyro';

export interface WearableCatalogItem {
  id: string;
  slot: WearableSlot;
  name: string;
  description: string;
  accentColor: string;
}

export const WEARABLE_CATALOG: WearableCatalogItem[] = [
  // Hats
  {
    id: 'wizard_hat',
    slot: 'hat',
    name: 'Nebula Wizard Hat',
    description: 'Pointed dark-purple hat with an electric-blue starlight band.',
    accentColor: '#38BDF8',
  },
  {
    id: 'beanie_hat',
    slot: 'hat',
    name: 'Cozy Star Beanie',
    description: 'Soft knit hat for rainy or snowy island days.',
    accentColor: '#A78BFA',
  },
  {
    id: 'birthday_crown',
    slot: 'hat',
    name: 'Birthday Crown',
    description: 'Festive golden party hat unlocked for special celebrations.',
    accentColor: '#FACC15',
  },
  {
    id: 'builder_hardhat',
    slot: 'hat',
    name: 'Creator Hard Hat',
    description: 'Glossy golden safety helmet for building Slyro’s universe.',
    accentColor: '#FBBF24',
  },
  {
    id: 'sun_hat',
    slot: 'hat',
    name: 'Solar Straw Hat',
    description: 'Breezy wide-brim sun hat worn automatically on hot bright days.',
    accentColor: '#FDE047',
  },
  // Headphones
  {
    id: 'neon_phones',
    slot: 'headphones',
    name: 'Electric Beat Headphones',
    description: 'Glowing cyan over-ear headphones that pulse during music sync.',
    accentColor: '#22D3EE',
  },
  {
    id: 'cat_ear_phones',
    slot: 'headphones',
    name: 'Aurora Ear Headphones',
    description: 'Playful violet studio cans with luminescent earcups.',
    accentColor: '#C084FC',
  },
  // Magic Wands
  {
    id: 'starlight_wand',
    slot: 'wand',
    name: 'Starlight Wand',
    description: 'Slyro’s signature dark-purple & electric-blue crystal wand.',
    accentColor: '#38BDF8',
  },
  {
    id: 'holi_prism_wand',
    slot: 'wand',
    name: 'Holi Prism Wand',
    description: 'Casts rainbow gulal color-splash spells.',
    accentColor: '#EC4899',
  },
  {
    id: 'diwali_diya_wand',
    slot: 'wand',
    name: 'Deepawali Flame Wand',
    description: 'Summons golden floating diyas and sparkler fireworks.',
    accentColor: '#F59E0B',
  },
  // Outfits
  {
    id: 'starlight_cloak',
    slot: 'outfit',
    name: 'Astral Hero Cape',
    description: 'Flowing 3D hero cape trimmed with electric runes.',
    accentColor: '#EF4444',
  },
  {
    id: 'builder_vest',
    slot: 'outfit',
    name: 'Creator Neon Vest',
    description: 'High-vis orange & silver studio vest for island building.',
    accentColor: '#F97316',
  },
  {
    id: 'rain_poncho',
    slot: 'outfit',
    name: 'Skyline Raincoat',
    description: 'Waterproof golden slicker worn automatically during rain & storms.',
    accentColor: '#FACC15',
  },
  {
    id: 'winter_scarf',
    slot: 'outfit',
    name: 'Cozy Thermal Scarf',
    description: 'Warm knitted scarf worn automatically when temperatures drop.',
    accentColor: '#F43F5E',
  },
  {
    id: 'summer_cool',
    slot: 'outfit',
    name: 'Solar Cyber Shades',
    description: 'UV-shielding neon visor shades worn automatically in high heat.',
    accentColor: '#22D3EE',
  },
  // Handheld Utilities
  {
    id: 'wand',
    slot: 'utility',
    name: 'Magic Wand',
    description: 'Weaves starlight, Holi, and Deepawali spells in 3D.',
    accentColor: '#38BDF8',
  },
  {
    id: 'camera',
    slot: 'utility',
    name: 'Holo Camera',
    description: 'Aims, flashes, and snaps real souvenir photos with Slyro.',
    accentColor: '#A855F7',
  },
  {
    id: 'guitar',
    slot: 'utility',
    name: 'Nebula Guitar',
    description: 'Slyro strums chords and rocks out in real time.',
    accentColor: '#EC4899',
  },
  {
    id: 'umbrella',
    slot: 'utility',
    name: 'Nebula Umbrella',
    description: 'Glowing protective umbrella that opens automatically in the rain.',
    accentColor: '#38BDF8',
  },
];

export interface SpellVisualConfig {
  id: string;
  label: string;
  colors: string[];
  festival?: FestivalTheme;
}

export const SPELL_VISUALS: Record<string, SpellVisualConfig> = {
  starlight_spark: {
    id: 'starlight_spark',
    label: 'Starlight Spark',
    colors: ['#38BDF8', '#A855F7', '#E0F2FE'],
  },
  holi_color_splash: {
    id: 'holi_color_splash',
    label: 'Holi Color Splash',
    colors: ['#EC4899', '#FACC15', '#22D3EE', '#4ADE80', '#A855F7'],
    festival: 'holi',
  },
  diwali_diya_fireworks: {
    id: 'diwali_diya_fireworks',
    label: 'Deepawali Diya Fireworks',
    colors: ['#F59E0B', '#FDE047', '#FB7185', '#F97316'],
    festival: 'diwali',
  },
  birthday_confetti_burst: {
    id: 'birthday_confetti_burst',
    label: 'Birthday Wish Confetti',
    colors: ['#FACC15', '#38BDF8', '#F472B6', '#34D399'],
    festival: 'birthday',
  },
  heart_spark: {
    id: 'heart_spark',
    label: 'Affection Hearts',
    colors: ['#F472B6', '#FB7185', '#C084FC'],
  },
  angry_spark: {
    id: 'angry_spark',
    label: 'Defensive Sparks',
    colors: ['#EF4444', '#F97316', '#FACC15'],
  },
  music_notes: {
    id: 'music_notes',
    label: 'Melody Notes',
    colors: ['#22D3EE', '#818CF8', '#E879F9'],
  },
};
