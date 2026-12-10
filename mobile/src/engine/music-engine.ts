import type { InstrumentType } from '../types/slyro';

export type DanceStyle =
  | 'chill_sway'
  | 'starlight_bounce'
  | 'electric_spin'
  | 'cosmic_rave';

export interface NoteSpec {
  id: string;
  label: string;
  freqHz: number;
  color: string;
}

export interface MelodyPreset {
  id: string;
  title: string;
  instrument: InstrumentType;
  tempoMs: number;
  notes: NoteSpec[];
}

export const INSTRUMENT_NOTES: Record<InstrumentType, NoteSpec[]> = {
  piano: [
    { id: 'c4', label: 'C4', freqHz: 261.63, color: '#38BDF8' },
    { id: 'e4', label: 'E4', freqHz: 329.63, color: '#818CF8' },
    { id: 'g4', label: 'G4', freqHz: 392.0, color: '#A855F7' },
    { id: 'b4', label: 'B4', freqHz: 493.88, color: '#C084FC' },
    { id: 'c5', label: 'C5', freqHz: 523.25, color: '#22D3EE' },
  ],
  guitar: [
    { id: 'e3', label: 'E3', freqHz: 164.81, color: '#38BDF8' },
    { id: 'a3', label: 'A3', freqHz: 220.0, color: '#60A5FA' },
    { id: 'd4', label: 'D4', freqHz: 293.66, color: '#A855F7' },
    { id: 'g4', label: 'G4', freqHz: 392.0, color: '#E879F9' },
    { id: 'b4', label: 'B4', freqHz: 493.88, color: '#22D3EE' },
  ],
  drums: [
    { id: 'kick', label: 'Kick', freqHz: 85.0, color: '#EC4899' },
    { id: 'snare', label: 'Snare', freqHz: 190.0, color: '#F59E0B' },
    { id: 'tom', label: 'Tom', freqHz: 140.0, color: '#A855F7' },
    { id: 'hihat', label: 'Hat', freqHz: 620.0, color: '#22D3EE' },
    { id: 'crash', label: 'Crash', freqHz: 880.0, color: '#FACC15' },
  ],
  flute: [
    { id: 'd5', label: 'D5', freqHz: 587.33, color: '#34D399' },
    { id: 'f5', label: 'F5', freqHz: 698.46, color: '#22D3EE' },
    { id: 'a5', label: 'A5', freqHz: 880.0, color: '#38BDF8' },
    { id: 'c6', label: 'C6', freqHz: 1046.5, color: '#A78BFA' },
    { id: 'd6', label: 'D6', freqHz: 1174.66, color: '#E0F2FE' },
  ],
};

export const ORIGINAL_MELODIES: MelodyPreset[] = [
  {
    id: 'starlight_lullaby',
    title: 'Starlight Lullaby',
    instrument: 'piano',
    tempoMs: 280,
    notes: [
      INSTRUMENT_NOTES.piano[0],
      INSTRUMENT_NOTES.piano[2],
      INSTRUMENT_NOTES.piano[4],
      INSTRUMENT_NOTES.piano[3],
      INSTRUMENT_NOTES.piano[2],
    ],
  },
  {
    id: 'nebula_jam',
    title: 'Nebula Groove',
    instrument: 'drums',
    tempoMs: 210,
    notes: [
      INSTRUMENT_NOTES.drums[0],
      INSTRUMENT_NOTES.drums[3],
      INSTRUMENT_NOTES.drums[1],
      INSTRUMENT_NOTES.drums[3],
      INSTRUMENT_NOTES.drums[4],
    ],
  },
  {
    id: 'moonwind_tune',
    title: 'Moonwind Tune',
    instrument: 'flute',
    tempoMs: 260,
    notes: [
      INSTRUMENT_NOTES.flute[0],
      INSTRUMENT_NOTES.flute[1],
      INSTRUMENT_NOTES.flute[2],
      INSTRUMENT_NOTES.flute[3],
      INSTRUMENT_NOTES.flute[2],
    ],
  },
];

/**
 * Select Slyro's dance animation mode from playback tempo & energy.
 */
export function selectDanceStyle(bpm: number, energy: number = 0.6): DanceStyle {
  if (bpm < 90 && energy < 0.55) {
    return 'chill_sway';
  }
  if (bpm < 118) {
    return 'starlight_bounce';
  }
  if (bpm < 138) {
    return 'electric_spin';
  }
  return 'cosmic_rave';
}

export function composeOriginalMelody(instrument: InstrumentType): MelodyPreset {
  const pool = INSTRUMENT_NOTES[instrument];
  const sequence: NoteSpec[] = [];
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * pool.length);
    sequence.push(pool[idx]);
  }
  return {
    id: `composed-${Date.now()}`,
    title: `Slyro Original (${instrument})`,
    instrument,
    tempoMs: instrument === 'drums' ? 190 : 250,
    notes: sequence,
  };
}
