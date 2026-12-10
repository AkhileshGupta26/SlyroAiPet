import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InteractiveSlyro } from '@/components/slyro-character';
import {
  composeOriginalMelody,
  INSTRUMENT_NOTES,
  ORIGINAL_MELODIES,
  selectDanceStyle,
  type MelodyPreset,
  type NoteSpec,
} from '@/engine/music-engine';
import {
  buildSimulatedPlayback,
  DEMO_TRACKS,
  type PlaybackMetadata,
} from '@/services/media-session';
import { nativeBridge } from '@/services/native-bridge';
import { playInstrumentTone } from '@/services/sound-synth';
import { BottomTabInset, Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import type { InstrumentType } from '@/types/slyro';

const INSTRUMENTS: Array<{ id: InstrumentType; label: string }> = [
  { id: 'piano', label: 'Piano' },
  { id: 'guitar', label: 'Guitar' },
  { id: 'drums', label: 'Drums' },
  { id: 'flute', label: 'Flute' },
];

export function MusicScreen() {
  const {
    profile,
    runtime,
    effectiveWearables,
    environmentAdaptation,
    handleTouch,
    handleCharacterGesture,
    playInstrument,
    setMusicPlaying,
  } = useSlyro();
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentType>('piano');
  const [playback, setPlayback] = useState<PlaybackMetadata | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [rhythmScore, setRhythmScore] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const melodyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (melodyTimerRef.current) clearTimeout(melodyTimerRef.current);
    };
  }, []);

  const handleNotePress = (note: NoteSpec) => {
    setActiveNoteId(note.id);
    setRhythmScore((s) => s + 10);
    playInstrument(selectedInstrument);
    void playInstrumentTone(selectedInstrument, note.freqHz, 220);
    setTimeout(() => setActiveNoteId(null), 180);
  };

  const playMelodySequence = (melody: MelodyPreset) => {
    if (melodyTimerRef.current) clearTimeout(melodyTimerRef.current);
    setSelectedInstrument(melody.instrument);
    playInstrument(melody.instrument);

    let step = 0;
    const runNext = () => {
      if (step >= melody.notes.length) {
        setActiveNoteId(null);
        return;
      }
      const note = melody.notes[step];
      setActiveNoteId(note.id);
      void playInstrumentTone(melody.instrument, note.freqHz, melody.tempoMs);
      step += 1;
      melodyTimerRef.current = setTimeout(runNext, melody.tempoMs + 30);
    };
    runNext();
  };

  const handleStartTrack = (preset: (typeof DEMO_TRACKS)[number]) => {
    const meta = buildSimulatedPlayback(preset, true);
    setPlayback(meta);
    setMusicPlaying(true, meta.bpm);
  };

  const handleStopTrack = () => {
    setPlayback(null);
    setMusicPlaying(false);
  };

  const handleSyncAndroidMedia = () => {
    if (!nativeBridge.isAvailable()) {
      setMediaNotice(
        'Live Android MediaSession detection activates in an Android Development Build (APK).'
      );
      return;
    }
    if (!nativeBridge.hasMediaListenerPermission()) {
      setMediaNotice('Grant Notification Access for Slyro Music Dance Sync.');
      nativeBridge.openMediaListenerSettings();
      return;
    }
    const snap = nativeBridge.getActiveMediaPlayback();
    if (!snap || !snap.isPlaying) {
      setMediaNotice('No active music playback detected right now.');
      return;
    }
    const bpm = 120;
    setMediaNotice(null);
    setPlayback({
      isPlaying: true,
      trackTitle: snap.trackTitle,
      artist: snap.artist,
      sourceApp: snap.packageName.includes('spotify') ? 'spotify' : 'android_media',
      bpm,
      energy: 0.75,
      danceStyle: selectDanceStyle(bpm, 0.75),
    });
    setMusicPlaying(true, bpm);
  };

  const notes = INSTRUMENT_NOTES[selectedInstrument];
  const musicRoomLit = Boolean(playback?.isPlaying);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Music Room & Dance</Text>
            <Text style={styles.subtitle}>
              Jam on instruments or let {profile.name} dance to live playback
            </Text>
          </View>
          <View style={styles.scorePill}>
            <Text style={styles.scoreText}>♪ {rhythmScore} pts</Text>
          </View>
        </View>

        {/* Music Room Stage */}
        <View
          style={[
            styles.stageCard,
            musicRoomLit && styles.stageCardLit,
          ]}>
          <Text style={styles.stageBadge}>
            {musicRoomLit
              ? `LIGHTS ON · ${playback?.danceStyle.replace('_', ' ').toUpperCase()}`
              : 'MUSIC ROOM'}
          </Text>
          <InteractiveSlyro
            emotion={runtime.emotion}
            appearance={profile.appearance}
            wearables={effectiveWearables}
            festival={
              profile.activeFestival !== 'none'
                ? profile.activeFestival
                : environmentAdaptation.matchedFestival
            }
            activeSpell={runtime.activeSpell}
            activeMove={runtime.activeMove}
            moveTriggerId={runtime.moveTriggerId}
            photoTriggerId={runtime.photoTriggerId}
            weatherParticles={environmentAdaptation.weatherParticles}
            thermalFeeling={environmentAdaptation.thermalFeeling}
            heartColorHex={runtime.heartColorHex}
            heartBpm={runtime.heartBpm}
            size={175}
            enableShakeSensor={false}
            onTouchDetected={handleTouch}
            onGestureDetected={handleCharacterGesture}
          />
          <Text style={styles.status}>
            {playback
              ? `Now Playing: ${playback.trackTitle} — ${playback.artist} (${playback.bpm} BPM)`
              : runtime.statusMessage}
          </Text>
          {playback && (
            <Pressable onPress={handleStopTrack} style={styles.stopBtn}>
              <Text style={styles.stopBtnText}>Stop Playback</Text>
            </Pressable>
          )}
        </View>

        {/* Spotify / MediaSession Dance Sync */}
        <Text style={styles.sectionTitle}>
          Music-Connected Dancing (Spotify / MediaSession)
        </Text>
        <Pressable onPress={handleSyncAndroidMedia} style={styles.syncMediaBtn}>
          <Text style={styles.syncMediaText}>
            Detect Active Android Player (Spotify / MediaSession)
          </Text>
        </Pressable>
        {mediaNotice && <Text style={styles.mediaNotice}>{mediaNotice}</Text>}
        <View style={styles.trackList}>
          {DEMO_TRACKS.map((track) => {
            const active = playback?.trackTitle === track.trackTitle;
            return (
              <Pressable
                key={track.trackTitle}
                onPress={() => handleStartTrack(track)}
                style={[styles.trackRow, active && styles.trackRowActive]}>
                <View style={styles.flex}>
                  <Text style={styles.trackTitle}>{track.trackTitle}</Text>
                  <Text style={styles.trackMeta}>
                    {track.artist} · {track.sourceApp.replace('_', ' ')} ·{' '}
                    {track.bpm} BPM
                  </Text>
                </View>
                <Text style={styles.trackAction}>
                  {active ? 'Dancing' : 'Play & Dance'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Instrument Selector & Playable Note Pads */}
        <Text style={styles.sectionTitle}>Miniature Instruments</Text>
        <View style={styles.chipRow}>
          {INSTRUMENTS.map((inst) => {
            const active = selectedInstrument === inst.id;
            return (
              <Pressable
                key={inst.id}
                onPress={() => setSelectedInstrument(inst.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={styles.chipText}>{inst.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.notePadRow}>
          {notes.map((note) => {
            const isLit = activeNoteId === note.id;
            return (
              <Pressable
                key={note.id}
                onPress={() => handleNotePress(note)}
                style={[
                  styles.noteKey,
                  { borderColor: note.color },
                  isLit && { backgroundColor: note.color },
                ]}>
                <Text
                  style={[
                    styles.noteText,
                    isLit && { color: '#061224' },
                  ]}>
                  {note.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Original Melodies & Compose */}
        <View style={styles.melodyActions}>
          <Pressable
            onPress={() =>
              playMelodySequence(composeOriginalMelody(selectedInstrument))
            }
            style={styles.composeBtn}>
            <Text style={styles.composeBtnText}>
              Compose Original {selectedInstrument} Tune
            </Text>
          </Pressable>
          <View style={styles.chipRow}>
            {ORIGINAL_MELODIES.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => playMelodySequence(preset)}
                style={styles.chip}>
                <Text style={styles.chipText}>▶ {preset.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: SlyroTokens.bgDeep },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { color: SlyroTokens.textPrimary, fontSize: 24, fontWeight: '800' },
  subtitle: { color: SlyroTokens.textMuted, fontSize: 12 },
  scorePill: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.cyanSpark,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  scoreText: { color: SlyroTokens.cyanSpark, fontSize: 12, fontWeight: '800' },
  stageCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  stageCardLit: {
    borderColor: SlyroTokens.cyanSpark,
    backgroundColor: '#1B1147',
  },
  stageBadge: {
    color: SlyroTokens.cyanSpark,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  status: {
    color: SlyroTokens.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  stopBtn: {
    borderColor: SlyroTokens.dangerRose,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  stopBtnText: { color: SlyroTokens.dangerRose, fontSize: 12, fontWeight: '700' },
  sectionTitle: { color: SlyroTokens.softLavender, fontSize: 14, fontWeight: '700' },
  syncMediaBtn: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.magicPurple,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  syncMediaText: { color: SlyroTokens.softLavender, fontSize: 12, fontWeight: '800' },
  mediaNotice: { color: SlyroTokens.textMuted, fontSize: 12 },
  trackList: { gap: Spacing.two },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  trackRowActive: {
    borderColor: SlyroTokens.cyanSpark,
    backgroundColor: SlyroTokens.bgElevated,
  },
  trackTitle: { color: SlyroTokens.textPrimary, fontSize: 14, fontWeight: '700' },
  trackMeta: { color: SlyroTokens.textMuted, fontSize: 11, marginTop: 2 },
  trackAction: { color: SlyroTokens.electricBlue, fontSize: 12, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  chipText: { color: SlyroTokens.textPrimary, fontSize: 12, fontWeight: '700' },
  notePadRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  noteKey: {
    flex: 1,
    height: 64,
    backgroundColor: SlyroTokens.bgSurface,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: { color: SlyroTokens.textPrimary, fontSize: 13, fontWeight: '800' },
  melodyActions: { gap: Spacing.two },
  composeBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  composeBtnText: {
    color: '#061224',
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
});
