import type { HeartResonance } from './heart-bond';
import type {
  FestivalTheme,
  InstrumentType,
  SlyroEmotion,
  SpecialMove,
  TouchIntensity,
  UserHeartMood,
} from '../types/slyro';

export interface CompanionRuntimeState {
  emotion: SlyroEmotion;
  energy: number;
  affection: number;
  consecutiveHardTouches: number;
  consecutiveSoftTouches: number;
  lastInteractionAt: number;
  statusMessage: string;
  activeSpell: string | null;
  activeMove: SpecialMove;
  moveTriggerId: number;
  photoTriggerId: number;
  userHeartMood: UserHeartMood;
  heartColorHex: string;
  heartBpm: number;
}

export type PetEvent =
  | { type: 'TOUCH'; intensity: TouchIntensity; nowMs: number }
  | { type: 'TICK'; localHour: number; nowMs: number }
  | { type: 'CAST_SPELL'; spell: string; nowMs: number }
  | { type: 'SPECIAL_MOVE'; move: Exclude<SpecialMove, 'none'>; nowMs: number }
  | { type: 'SNAP_PHOTO'; nowMs: number }
  | {
      type: 'USER_HEART_FEELING';
      mood: UserHeartMood;
      resonance: HeartResonance;
      nowMs: number;
    }
  | { type: 'HEART_SYNC'; nowMs: number }
  | { type: 'FESTIVAL'; festival: FestivalTheme; nowMs: number }
  | { type: 'MUSIC'; playing: boolean; bpm?: number; nowMs: number }
  | { type: 'PLAY_INSTRUMENT'; instrument: InstrumentType; nowMs: number }
  | { type: 'AI_THINKING'; nowMs: number }
  | { type: 'AI_RESPONSE'; emotion: SlyroEmotion; spell?: string | null; nowMs: number }
  | { type: 'LIVE_GREETING'; userName: string; nowMs: number }
  | { type: 'WEATHER_REACT'; condition: string; nowMs: number }
  | { type: 'SETTLE'; localHour: number; nowMs: number };

export type LiveVoiceAction =
  | 'take_photo'
  | 'dance'
  | 'backflip'
  | 'spiral_flip'
  | 'micro_duck'
  | 'moonwalk'
  | 'guitar'
  | 'sleep'
  | 'magic';

export function parseLiveVoiceCommand(text: string): LiveVoiceAction | null {
  const lower = text.trim().toLowerCase();
  if (!lower) return null;
  if (/take a photo|snap a photo|take.*picture|selfie|camera|click.*photo/.test(lower)) {
    return 'take_photo';
  }
  if (/back ?flip/.test(lower)) return 'backflip';
  if (/spiral|corkscrew|spin ?jump|spin around/.test(lower)) return 'spiral_flip';
  if (/micro ?duck|duck down|crouch/.test(lower)) return 'micro_duck';
  if (/moon ?walk/.test(lower)) return 'moonwalk';
  if (/guitar|jam on|play music|rock out/.test(lower)) return 'guitar';
  if (/\bdance\b|boogie|groove/.test(lower)) return 'dance';
  if (/go to sleep|take a nap|\bsleep\b/.test(lower)) return 'sleep';
  if (/cast.*spell|magic wand|do magic/.test(lower)) return 'magic';
  return null;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export function createInitialRuntimeState(nowMs: number = Date.now()): CompanionRuntimeState {
  return {
    emotion: 'idle',
    energy: 85,
    affection: 72,
    consecutiveHardTouches: 0,
    consecutiveSoftTouches: 0,
    lastInteractionAt: nowMs,
    statusMessage: 'Floating peacefully on my sky island.',
    activeSpell: null,
    activeMove: 'none',
    moveTriggerId: 0,
    photoTriggerId: 0,
    userHeartMood: 'calm',
    heartColorHex: '#38BDF8',
    heartBpm: 64,
  };
}

export function transitionPetState(
  state: CompanionRuntimeState,
  event: PetEvent
): CompanionRuntimeState {
  switch (event.type) {
    case 'TOUCH': {
      if (event.intensity === 'shake') {
        return {
          ...state,
          emotion: 'dizzy',
          energy: clamp(state.energy - 6, 0, 100),
          affection: clamp(state.affection - 4, 0, 100),
          consecutiveHardTouches: state.consecutiveHardTouches + 1,
          consecutiveSoftTouches: 0,
          lastInteractionAt: event.nowMs,
          statusMessage: 'Whoa! Everything on the island is spinning!',
          activeSpell: null,
          activeMove: 'none',
        };
      }

      if (event.intensity === 'hard') {
        const hardCount = state.consecutiveHardTouches + 1;
        const emotion: SlyroEmotion = hardCount >= 2 ? 'angry' : 'annoyed';
        return {
          ...state,
          emotion,
          affection: clamp(state.affection - (hardCount >= 2 ? 7 : 3), 0, 100),
          energy: clamp(state.energy - 2, 0, 100),
          consecutiveHardTouches: hardCount,
          consecutiveSoftTouches: 0,
          lastInteractionAt: event.nowMs,
          statusMessage:
            emotion === 'angry'
              ? 'Hey! That poke was way too hard! Be gentle!'
              : 'Ow! Watch the wand, please tap gently.',
          activeSpell: emotion === 'angry' ? 'angry_spark' : null,
          activeMove: 'none',
        };
      }

      // Soft touch / gentle pet
      const softCount = state.consecutiveSoftTouches + 1;
      let emotion: SlyroEmotion = 'happy';
      let statusMessage = 'Mmm, that feels so cozy and warm!';
      if (softCount >= 4) {
        emotion = 'love';
        statusMessage = 'Sparkling with pure affection for you!';
      } else if (softCount === 3) {
        emotion = 'shy';
        statusMessage = 'Hehe, you make my cheeks glow!';
      }
      return {
        ...state,
        emotion,
        affection: clamp(state.affection + 4, 0, 100),
        energy: clamp(state.energy + 1, 0, 100),
        consecutiveHardTouches: 0,
        consecutiveSoftTouches: softCount,
        lastInteractionAt: event.nowMs,
        statusMessage,
        activeSpell: emotion === 'love' ? 'heart_spark' : null,
        activeMove: 'none',
      };
    }

    case 'CAST_SPELL':
      return {
        ...state,
        emotion: 'casting_magic',
        energy: clamp(state.energy - 4, 0, 100),
        lastInteractionAt: event.nowMs,
        statusMessage: 'Weaving a glowing wand spell!',
        activeSpell: event.spell,
        activeMove: 'wand_tornado',
      };

    case 'SPECIAL_MOVE': {
      const moveMeta: Record<
        Exclude<SpecialMove, 'none'>,
        { emotion: SlyroEmotion; msg: string; spell: string | null }
      > = {
        backflip: {
          emotion: 'excited',
          msg: 'Woohoo! Performing an airborne 360° backflip!',
          spell: null,
        },
        spin_jump: {
          emotion: 'dancing',
          msg: 'Spin-jump dance flourish!',
          spell: 'music_notes',
        },
        spiral_flip_left: {
          emotion: 'excited',
          msg: 'Whoa! Left corkscrew spiral flip!',
          spell: 'starlight_spark',
        },
        spiral_flip_right: {
          emotion: 'excited',
          msg: 'Whoa! Right corkscrew spiral flip!',
          spell: 'starlight_spark',
        },
        micro_duck: {
          emotion: 'happy',
          msg: 'Quick micro-duck & spring hop!',
          spell: null,
        },
        moonwalk: {
          emotion: 'dancing',
          msg: 'Gliding backward with a slick moonwalk!',
          spell: 'music_notes',
        },
        wand_tornado: {
          emotion: 'casting_magic',
          msg: 'Twirling the magic wand in a starlight vortex!',
          spell: 'starlight_spark',
        },
      };
      const meta = moveMeta[event.move];
      return {
        ...state,
        emotion: meta.emotion,
        energy: clamp(state.energy - 3, 0, 100),
        lastInteractionAt: event.nowMs,
        statusMessage: meta.msg,
        activeSpell: meta.spell,
        activeMove: event.move,
        moveTriggerId: state.moveTriggerId + 1,
      };
    }

    case 'SNAP_PHOTO':
      return {
        ...state,
        emotion: 'happy',
        lastInteractionAt: event.nowMs,
        statusMessage: 'Say cheese! *CLICK* Captured a magical moment!',
        activeSpell: 'starlight_spark',
        activeMove: 'none',
        photoTriggerId: state.photoTriggerId + 1,
      };

    case 'USER_HEART_FEELING': {
      const res = event.resonance;
      return {
        ...state,
        userHeartMood: event.mood,
        emotion: res.petEmotion,
        heartColorHex: res.heartColorHex,
        heartBpm: res.heartBpm,
        lastInteractionAt: event.nowMs,
        statusMessage: res.empathyMessage,
        activeSpell: event.mood === 'lonely' || event.mood === 'grateful' ? 'heart_spark' : null,
        activeMove: 'none',
      };
    }

    case 'HEART_SYNC': {
      const nextAffection = clamp(state.affection + 5, 0, 100);
      return {
        ...state,
        emotion: 'love',
        affection: nextAffection,
        energy: clamp(state.energy + 4, 0, 100),
        heartColorHex: '#F472B6',
        heartBpm: 60,
        lastInteractionAt: event.nowMs,
        statusMessage: 'Hearts beating in warm calm sync together...',
        activeSpell: 'heart_spark',
        activeMove: 'none',
      };
    }

    case 'FESTIVAL': {
      if (event.festival === 'none') {
        return { ...state, activeSpell: null };
      }
      const spellByFestival: Record<Exclude<FestivalTheme, 'none'>, string> = {
        holi: 'holi_color_splash',
        diwali: 'diwali_diya_fireworks',
        birthday: 'birthday_confetti_burst',
        christmas: 'starlight_spark',
        new_year: 'birthday_confetti_burst',
      };
      const messageByFestival: Record<Exclude<FestivalTheme, 'none'>, string> = {
        holi: 'Happy Holi! Throwing magical neon gulal sparks!',
        diwali: 'Happy Deepawali! Lighting floating diyas across our island!',
        birthday: 'Happy Birthday! Summoning starlight confetti just for you!',
        christmas: 'Merry Christmas! Sharing cozy starlight warmth with you!',
        new_year: 'Happy New Year! Launching midnight sparkles together!',
      };
      return {
        ...state,
        emotion: 'celebrating',
        affection: clamp(state.affection + 6, 0, 100),
        lastInteractionAt: event.nowMs,
        statusMessage: messageByFestival[event.festival],
        activeSpell: spellByFestival[event.festival],
        activeMove: 'wand_tornado',
      };
    }

    case 'MUSIC':
      if (event.playing) {
        return {
          ...state,
          emotion: 'dancing',
          lastInteractionAt: event.nowMs,
          statusMessage: event.bpm
            ? `Dancing to the beat (${Math.round(event.bpm)} BPM)!`
            : 'Grooving along to the music!',
          activeSpell: 'music_notes',
          activeMove: 'none',
        };
      }
      return {
        ...state,
        emotion: 'idle',
        statusMessage: 'The music paused—catching my breath.',
        activeSpell: null,
        activeMove: 'none',
      };

    case 'PLAY_INSTRUMENT':
      return {
        ...state,
        emotion: 'playing_music',
        energy: clamp(state.energy - 2, 0, 100),
        lastInteractionAt: event.nowMs,
        statusMessage: `Playing a magical ${event.instrument} melody!`,
        activeSpell: 'music_notes',
        activeMove: 'none',
      };

    case 'AI_THINKING':
      return {
        ...state,
        emotion: 'thinking',
        lastInteractionAt: event.nowMs,
        statusMessage: 'Thinking with starlight...',
        activeMove: 'none',
      };

    case 'AI_RESPONSE':
      return {
        ...state,
        emotion: event.emotion,
        lastInteractionAt: event.nowMs,
        statusMessage: 'Speaking with you!',
        activeSpell: event.spell ?? null,
        activeMove: 'none',
      };

    case 'LIVE_GREETING': {
      const cleanName = event.userName.trim() || 'Friend';
      return {
        ...state,
        emotion: 'excited',
        affection: clamp(state.affection + 2, 0, 100),
        lastInteractionAt: event.nowMs,
        statusMessage: `Hii ${cleanName}! Say "take a photo of me", "dance", or swipe me!`,
        activeSpell: 'starlight_spark',
        activeMove: 'none',
      };
    }

    case 'WEATHER_REACT': {
      const cond = event.condition.toLowerCase();
      let emotion: SlyroEmotion = 'curious';
      let statusMessage = 'Watching the sky around our island.';
      if (cond === 'storm') {
        emotion = 'excited';
        statusMessage = 'Crackling with electric-blue storm energy!';
      } else if (cond === 'rain') {
        emotion = 'shy';
        statusMessage = 'Listening to gentle raindrops on the leaves.';
      } else if (cond === 'clear') {
        emotion = 'happy';
        statusMessage = 'Basking in bright sky-island light!';
      }
      return {
        ...state,
        emotion,
        lastInteractionAt: event.nowMs,
        statusMessage,
      };
    }

    case 'TICK':
    case 'SETTLE': {
      const idleMs = event.nowMs - state.lastInteractionAt;
      const isNight = event.localHour >= 23 || event.localHour < 6;
      if (isNight && idleMs > 15_000) {
        return {
          ...state,
          emotion: 'sleeping',
          energy: clamp(state.energy + 3, 0, 100),
          consecutiveHardTouches: 0,
          statusMessage: 'Curled up sleeping under the stars... Zzz',
          activeSpell: null,
        };
      }
      if (idleMs > 90_000 && state.emotion === 'idle') {
        return {
          ...state,
          emotion: 'bored',
          statusMessage: 'Twirling my wand... wanna play or cast magic?',
          activeSpell: null,
        };
      }
      if (state.energy <= 18) {
        return {
          ...state,
          emotion: 'sad',
          statusMessage: 'Feeling a little low on magic energy...',
          activeSpell: null,
        };
      }
      if (event.type === 'SETTLE') {
        return {
          ...state,
          emotion: isNight ? 'sleeping' : 'idle',
          statusMessage: isNight
            ? 'Curled up sleeping under the stars... Zzz'
            : 'Floating calmly on my sky island.',
          activeSpell: null,
          activeMove: 'none',
        };
      }
      if (event.type === 'TICK' && !isNight && state.emotion === 'idle' && idleMs > 20_000) {
        return {
          ...state,
          emotion: 'walking',
          statusMessage: 'Strolling around the floating island...',
          activeMove: 'none',
        };
      }
      if (event.type === 'TICK' && state.emotion === 'walking' && idleMs > 32_000) {
        return {
          ...state,
          emotion: 'idle',
          statusMessage: 'Taking a breather on the sky meadow.',
          activeMove: 'none',
        };
      }
      return state;
    }
  }
}
