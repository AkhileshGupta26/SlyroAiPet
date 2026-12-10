import type { CharacterRendererProps } from './types';

/**
 * Rive State Machine contract for the production `slyro.riv` asset.
 * When `rive-react-native` and `assets/animations/slyro.riv` are added in a
 * custom Dev Client build, this adapter maps Slyro's deterministic state machine
 * directly to Rive inputs:
 *
 * - StateMachine: "SlyroStateMachine"
 * - Number input `emotionCode`: 0..17 mapped from SlyroEmotion
 * - Boolean input `hasHat`, `hasHeadphones`
 * - Number input `wandVariant`: 0=starlight, 1=holi, 2=diwali
 * - Trigger inputs: `softTouch`, `hardTouch`, `castSpell`
 */
export const EMOTION_TO_RIVE_CODE: Record<CharacterRendererProps['emotion'], number> = {
  idle: 0,
  happy: 1,
  excited: 2,
  love: 3,
  curious: 4,
  shy: 5,
  thinking: 6,
  talking: 7,
  sleeping: 8,
  sad: 9,
  angry: 10,
  annoyed: 11,
  dizzy: 12,
  bored: 13,
  dancing: 14,
  playing_music: 15,
  casting_magic: 16,
  celebrating: 17,
  walking: 18,
};

export function buildRiveInputs(props: CharacterRendererProps) {
  return {
    emotionCode: EMOTION_TO_RIVE_CODE[props.emotion],
    hasHat: Boolean(props.wearables.hat),
    hasHeadphones: Boolean(props.wearables.headphones),
    wandId: props.wearables.wand,
    festival: props.festival,
    activeSpell: props.activeSpell,
  };
}
