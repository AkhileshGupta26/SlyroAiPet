import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

export interface VoiceSpeakOptions {
  onStart?: () => void;
  onDone?: () => void;
}

export function speakAsSlyro(text: string, options?: VoiceSpeakOptions): void {
  const clean = text.trim();
  if (!clean) return;
  try {
    Speech.stop();
    Speech.speak(clean, {
      pitch: 1.18,
      rate: 1.0,
      onStart: options?.onStart,
      onDone: options?.onDone,
      onStopped: options?.onDone,
      onError: options?.onDone,
    });
  } catch {
    options?.onDone?.();
  }
}

export function stopSlyroSpeech(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore speech engine cleanup failures
  }
}

export interface SpeechListenResult {
  supported: boolean;
  transcript?: string;
  reason?: string;
}

type WebSpeechRecInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onnomatch: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/**
 * Listen for one voice utterance. Uses Web SpeechRecognition on web and
 * guides mobile users cleanly to tap or type commands when offline mic is unavailable.
 */
export async function listenForVoiceCommand(): Promise<SpeechListenResult> {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const Win = window as unknown as {
      SpeechRecognition?: new () => WebSpeechRecInstance;
      webkitSpeechRecognition?: new () => WebSpeechRecInstance;
    };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) {
      return {
        supported: false,
        reason: 'Voice mic not supported in this browser — tap any Live Play button or type below!',
      };
    }
    return new Promise((resolve) => {
      let settled = false;
      const rec = new Rec();
      const finish = (result: SpeechListenResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        resolve(result);
      };
      const timeoutId = setTimeout(() => {
        try {
          rec.stop();
        } catch {
          // Ignore stop errors
        }
        finish({ supported: false, reason: 'No speech detected — tap a Live Play button or try again!' });
      }, 10_000);

      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        finish({ supported: Boolean(transcript.trim()), transcript });
      };
      rec.onerror = () => {
        finish({ supported: false, reason: 'Microphone permission denied or cancelled.' });
      };
      rec.onnomatch = () => {
        finish({ supported: false, reason: "Didn't catch that — try speaking clearly or tap a button!" });
      };
      rec.onend = () => {
        finish({ supported: false, reason: 'Listening stopped before detecting speech.' });
      };
      try {
        rec.start();
      } catch {
        finish({ supported: false, reason: 'Could not open microphone right now.' });
      }
    });
  }

  return {
    supported: false,
    reason: 'Tap any Live Play command pill or type in chat below!',
  };
}
