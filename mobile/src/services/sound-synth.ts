import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { InstrumentType } from '@/types/slyro';

let webAudioCtx: AudioContext | null = null;

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!webAudioCtx) {
    webAudioCtx = new Ctor();
  }
  return webAudioCtx;
}

/**
 * Play a synthesized instrument note with tactile haptic beat feedback.
 * Uses Web Audio oscillators on web and crisp haptic rhythm pulses on native.
 */
export async function playInstrumentTone(
  instrument: InstrumentType,
  freqHz: number,
  durationMs: number = 220
): Promise<void> {
  if (Platform.OS !== 'web') {
    const style =
      instrument === 'drums'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light;
    await Haptics.impactAsync(style).catch(() => undefined);
    return;
  }

  const ctx = getWebAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => undefined);
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type =
    instrument === 'flute'
      ? 'sine'
      : instrument === 'guitar'
        ? 'triangle'
        : instrument === 'drums'
          ? 'square'
          : 'sine';

  osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
  gain.gain.setValueAtTime(0.18, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + durationMs / 1000
  );

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationMs / 1000);
}

/**
 * Gentle ambient chime for weather transitions or birthday celebrations.
 */
export async function playWeatherCue(
  cue: 'rain' | 'snow' | 'hot' | 'birthday'
): Promise<void> {
  const sequence =
    cue === 'rain'
      ? [587.33, 659.25, 783.99]
      : cue === 'snow'
        ? [880, 1046.5, 1318.5]
        : cue === 'birthday'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [440, 554.37];

  for (let i = 0; i < sequence.length; i += 1) {
    const inst: InstrumentType = cue === 'snow' || cue === 'rain' ? 'flute' : 'piano';
    await playInstrumentTone(inst, sequence[i], 140);
    await new Promise((r) => setTimeout(r, 95));
  }
}
