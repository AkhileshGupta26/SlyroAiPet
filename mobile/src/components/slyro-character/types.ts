import {
  CompanionProfile,
  EquippedWearables,
  FestivalTheme,
  SlyroEmotion,
  SpecialMove,
  ThermalFeeling,
} from '@/types/slyro';

export interface CharacterRendererProps {
  emotion: SlyroEmotion;
  appearance: CompanionProfile['appearance'];
  wearables: EquippedWearables;
  festival: FestivalTheme;
  activeSpell: string | null;
  activeMove?: SpecialMove;
  moveTriggerId?: number;
  photoTriggerId?: number;
  weatherParticles?: 'none' | 'rain' | 'snow' | 'storm' | 'heat';
  thermalFeeling?: ThermalFeeling;
  heartColorHex?: string;
  heartBpm?: number;
  size?: number;
}
