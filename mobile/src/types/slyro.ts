export type SlyroEmotion =
  | 'idle'
  | 'walking'
  | 'happy'
  | 'excited'
  | 'love'
  | 'curious'
  | 'shy'
  | 'thinking'
  | 'talking'
  | 'sleeping'
  | 'sad'
  | 'angry'
  | 'annoyed'
  | 'dizzy'
  | 'bored'
  | 'dancing'
  | 'playing_music'
  | 'casting_magic'
  | 'celebrating';

export type SpecialMove =
  | 'none'
  | 'backflip'
  | 'spin_jump'
  | 'spiral_flip_left'
  | 'spiral_flip_right'
  | 'micro_duck'
  | 'moonwalk'
  | 'wand_tornado';

export type CharacterGesture =
  | 'single_tap'
  | 'swipe_up'
  | 'swipe_left'
  | 'swipe_right'
  | 'swipe_down'
  | 'stroke_soft'
  | 'poke_hard';

export type UserHeartMood =
  | 'calm'
  | 'happy'
  | 'excited'
  | 'stressed'
  | 'sad'
  | 'lonely'
  | 'tired'
  | 'grateful';

export type TouchIntensity = 'soft' | 'hard' | 'shake';

export type WearableSlot = 'hat' | 'headphones' | 'wand' | 'outfit' | 'utility';

export type UtilityItem = 'wand' | 'camera' | 'guitar' | 'umbrella';

export type FestivalTheme =
  | 'none'
  | 'holi'
  | 'diwali'
  | 'birthday'
  | 'christmas'
  | 'new_year';

export type ThermalFeeling = 'freezing' | 'cold' | 'comfortable' | 'warm' | 'hot';

export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';

export interface EnvironmentWeather {
  condition: WeatherCondition;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  windSpeedKmh: number | null;
  humidityPercent: number | null;
  thermalFeeling: ThermalFeeling;
  isDay: boolean;
  description: string;
  petReaction: string;
  cityName?: string;
  source: string;
}

export interface SpecialCalendarDate {
  id: string;
  title: string;
  monthDay: string; // MM-DD
  kind: 'birthday' | 'festival' | 'anniversary' | 'event';
  source: 'user' | 'ics' | 'device_calendar';
}

export type IslandRoom = 'island_hub' | 'bedroom' | 'garden' | 'music_room' | 'library';

export type InstrumentType = 'piano' | 'guitar' | 'drums' | 'flute';

export type AllowedAgentTool =
  | 'set_timer'
  | 'create_reminder'
  | 'create_note'
  | 'get_weather'
  | 'open_app_portal'
  | 'trigger_magic_spell'
  | 'play_instrument'
  | 'save_memory';

export interface EquippedWearables {
  hat: string | null;
  headphones: string | null;
  wand: string;
  outfit: string | null;
  utility?: UtilityItem;
}

export interface CompanionProfile {
  id: string;
  name: string;
  userName?: string;
  appearance: 'nebula_purple' | 'electric_azure' | 'starlight_violet';
  emotion: SlyroEmotion;
  energy: number;
  affection: number;
  level: number;
  wearables: EquippedWearables;
  activeRoom: IslandRoom;
  activeFestival: FestivalTheme;
  birthdayISO: string | null;
}

export interface AppPortal {
  id: string;
  packageName: string;
  label: string;
  room: IslandRoom;
  x: number;
  y: number;
  portalColor: string;
}

export interface WorldDecoration {
  id: string;
  itemType: string;
  label: string;
  room: IslandRoom;
  x: number;
  y: number;
}

export interface AgentToolCall {
  tool: AllowedAgentTool;
  args: Record<string, string | number | boolean>;
  requiresConfirmation: boolean;
}

export interface AgentChatResponse {
  replyText: string;
  emotion: SlyroEmotion;
  spellEffect: string | null;
  toolCalls: AgentToolCall[];
}
