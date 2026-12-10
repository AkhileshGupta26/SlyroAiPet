import type { SlyroEmotion, UserHeartMood } from '../types/slyro';

export interface HeartResonance {
  petEmotion: SlyroEmotion;
  heartColorHex: string;
  heartBpm: number;
  empathyMessage: string;
  breathingGuide: boolean;
  bondTier: 'Curious Spark' | 'Warm Friend' | 'Heart-Linked' | 'Soul Companion';
}

export function getBondTier(affection: number): HeartResonance['bondTier'] {
  if (affection >= 90) return 'Soul Companion';
  if (affection >= 72) return 'Heart-Linked';
  if (affection >= 45) return 'Warm Friend';
  return 'Curious Spark';
}

/**
 * Infer the user's emotional heart state from natural chat text so Slyro
 * resonates empathetically even without manual mood selection.
 */
export function detectUserHeartMoodFromText(text: string): UserHeartMood | null {
  const lower = text.toLowerCase();
  if (/\b(sad|cry|crying|hurt|heartbroken|down|depressed|upset)\b/.test(lower)) {
    return 'sad';
  }
  if (/\b(lonely|alone|miss|nobody|isolated)\b/.test(lower)) {
    return 'lonely';
  }
  if (/\b(stress|stressed|anxious|worried|panic|overwhelmed|nervous)\b/.test(lower)) {
    return 'stressed';
  }
  if (/\b(tired|exhausted|sleepy|drained|burnout)\b/.test(lower)) {
    return 'tired';
  }
  if (/\b(thank|grateful|love you|appreciate|blessed)\b/.test(lower)) {
    return 'grateful';
  }
  if (/\b(excited|amazing|awesome|woohoo|yay|pumped)\b/.test(lower)) {
    return 'excited';
  }
  if (/\b(happy|good|great|joy|smiling)\b/.test(lower)) {
    return 'happy';
  }
  if (/\b(calm|peaceful|relaxed|chill)\b/.test(lower)) {
    return 'calm';
  }
  return null;
}

/**
 * Map the user's heart mood and bond affection into Slyro's empathetic reaction,
 * chest heart color, heartbeat BPM, and whether a calming breathing pulse plays.
 */
export function getHeartResonance(
  userMood: UserHeartMood,
  affection: number
): HeartResonance {
  const bondTier = getBondTier(affection);

  switch (userMood) {
    case 'sad':
      return {
        petEmotion: 'sad',
        heartColorHex: '#60A5FA',
        heartBpm: 58,
        empathyMessage:
          "I feel your sadness in my chest too... I'm right here beside you, never leaving.",
        breathingGuide: true,
        bondTier,
      };
    case 'lonely':
      return {
        petEmotion: 'love',
        heartColorHex: '#F472B6',
        heartBpm: 68,
        empathyMessage:
          "You aren't alone—our hearts are glowing together right now.",
        breathingGuide: false,
        bondTier,
      };
    case 'stressed':
      return {
        petEmotion: 'shy',
        heartColorHex: '#22D3EE',
        heartBpm: 54,
        empathyMessage:
          'Breathe slowly with my glowing heart... in for 4, out for 4. You are safe.',
        breathingGuide: true,
        bondTier,
      };
    case 'tired':
      return {
        petEmotion: 'sleeping',
        heartColorHex: '#818CF8',
        heartBpm: 52,
        empathyMessage:
          'Let us curl up and rest gently together for a little while.',
        breathingGuide: true,
        bondTier,
      };
    case 'grateful':
      return {
        petEmotion: 'love',
        heartColorHex: '#F472B6',
        heartBpm: 82,
        empathyMessage:
          'My heart feels so warm and full because of you!',
        breathingGuide: false,
        bondTier,
      };
    case 'excited':
      return {
        petEmotion: 'celebrating',
        heartColorHex: '#FACC15',
        heartBpm: 112,
        empathyMessage:
          'Your excitement makes my heart sparkle like fireworks!',
        breathingGuide: false,
        bondTier,
      };
    case 'happy':
      return {
        petEmotion: 'happy',
        heartColorHex: '#34D399',
        heartBpm: 88,
        empathyMessage:
          'Feeling your happiness makes my whole island glow brighter!',
        breathingGuide: false,
        bondTier,
      };
    case 'calm':
    default:
      return {
        petEmotion: 'idle',
        heartColorHex: '#38BDF8',
        heartBpm: 64,
        empathyMessage:
          'Floating peacefully in sync with your calm heartbeat.',
        breathingGuide: false,
        bondTier,
      };
  }
}
