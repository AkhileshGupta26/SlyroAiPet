import React, { ComponentRef, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { InteractiveSlyro } from '@/components/slyro-character';
import {
  WEATHER_SIMULATION_PRESETS,
  getTodayMonthDay,
} from '@/engine/environment-engine';
import { getBondTier } from '@/engine/heart-bond';
import { BottomTabInset, Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import { CITY_PRESETS } from '@/services/environment-sources';
import { pickAndReadIcsFile } from '@/services/calendar-import';
import { listenForVoiceCommand } from '@/services/voice-service';
import type { UserHeartMood } from '@/types/slyro';

const HEART_MOODS: Array<{ id: UserHeartMood; label: string }> = [
  { id: 'calm', label: '😌 Calm' },
  { id: 'happy', label: '😊 Happy' },
  { id: 'excited', label: '🤩 Excited' },
  { id: 'grateful', label: '🥰 Grateful' },
  { id: 'stressed', label: '😰 Stressed' },
  { id: 'sad', label: '😢 Sad' },
  { id: 'lonely', label: '🫂 Lonely' },
  { id: 'tired', label: '😴 Tired' },
];

export function HomeScreen() {
  const {
    profile,
    runtime,
    chatMessages,
    memories,
    capturedPhotos,
    isThinking,
    voiceEnabled,
    toggleVoice,
    contextSummary,
    environmentWeather,
    environmentAdaptation,
    proactiveCheckIn,
    effectiveWearables,
    autoAdaptGear,
    toggleAutoAdaptGear,
    specialDates,
    addSpecialDate,
    removeSpecialDate,
    importCalendarIcs,
    syncDeviceCalendar,
    selectedCityId,
    selectCityPreset,
    refreshLiveEnvironment,
    simulateWeatherPreset,
    isLiveSession,
    handleTouch,
    handleCharacterGesture,
    executeLiveCommand,
    endLiveSession,
    setEmotionManual,
    equipWearable,
    setUtility,
    snapPhoto,
    addCapturedPhoto,
    removeCapturedPhoto,
    performCareAction,
    performGuitarJam,
    setFestival,
    castSpell,
    triggerSpecialMove,
    setUserHeartMood,
    pulseHeartSync,
    sendMessage,
    resolveToolCall,
    approveMemory,
    deleteMemory,
  } = useSlyro();

  const HAT_CYCLE: Array<string | null> = [
    null,
    'wizard_hat',
    'builder_hardhat',
    'beanie_hat',
    'sun_hat',
    'birthday_crown',
  ];
  const cycleHat = () => {
    const idx = HAT_CYCLE.indexOf(profile.wearables.hat);
    equipWearable('hat', HAT_CYCLE[(idx + 1) % HAT_CYCLE.length]);
  };
  const toggleHeadphones = () => {
    const next =
      profile.wearables.headphones === null
        ? 'neon_phones'
        : profile.wearables.headphones === 'neon_phones'
          ? 'cat_ear_phones'
          : null;
    equipWearable('headphones', next);
  };

  const bondTier = getBondTier(runtime.affection);

  const [draft, setDraft] = useState('');
  const [chatOpen, setChatOpen] = useState(true);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDateMd, setEventDateMd] = useState(() => getTodayMonthDay());
  const [calendarHint, setCalendarHint] = useState<string | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const pendingMemories = memories.filter((m) => m.status === 'pending');

  const handleSend = async () => {
    const text = draft;
    if (!text.trim()) return;
    setDraft('');
    await sendMessage(text);
  };

  const handleVoicePress = async () => {
    const res = await listenForVoiceCommand();
    if (res.supported && res.transcript) {
      setVoiceHint(null);
      await sendMessage(res.transcript);
    } else if (res.reason) {
      setVoiceHint(res.reason);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          {/* Top Companion Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.name}>{profile.name}</Text>
              <Text style={styles.moodText}>
                Mood: {runtime.emotion.replace('_', ' ')} ·{' '}
                {environmentAdaptation.briefLine ||
                  contextSummary?.weather.description ||
                  'Floating Island Sky'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable onPress={toggleVoice} style={styles.voiceToggle}>
                <Ionicons
                  name={voiceEnabled ? 'volume-high' : 'volume-mute'}
                  size={16}
                  color={
                    voiceEnabled
                      ? SlyroTokens.electricBlue
                      : SlyroTokens.textMuted
                  }
                />
              </Pressable>
              <View style={styles.statsPill}>
                <Text style={styles.statsText}>
                  ⚡ {runtime.energy}% · ♥ {runtime.affection}%
                </Text>
              </View>
            </View>
          </View>

          {/* Character Stage */}
          <View style={styles.stageCard}>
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
              size={220}
              onTouchDetected={handleTouch}
              onGestureDetected={handleCharacterGesture}
              onSnapshotCaptured={addCapturedPhoto}
            />
            <Text style={styles.statusLine}>{runtime.statusMessage}</Text>
            <Text style={styles.hintLine}>
              Tap once for Live Play · Swipe ↑ Backflip · ←/→ Spiral Flip · ↓ Duck
            </Text>
          </View>

          {isLiveSession && (
            <View style={styles.liveCard}>
              <View style={styles.heartHeader}>
                <View style={styles.flex}>
                  <Text style={styles.liveTitle}>
                    🟢 LIVE with {profile.userName || 'Friend'}
                  </Text>
                  <Text style={styles.heartSub}>
                    Talk or tap a command below — goes back to normal when you stop
                  </Text>
                </View>
                <Pressable onPress={endLiveSession} style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>Done</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickMovesRow}>
                <Pressable onPress={handleVoicePress} style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>🎙️ Speak Command</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('take a photo of me')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>📸 "Take a photo of me"</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('dance')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>💃 "Dance"</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('backflip')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>🤸 "Backflip"</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('spiral flip')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>🌀 "Spiral Flip"</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('micro duck')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>🦆 "Micro Duck"</Text>
                </Pressable>
                <Pressable
                  onPress={() => void executeLiveCommand('play guitar')}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>🎸 "Play Guitar"</Text>
                </Pressable>
              </ScrollView>
            </View>
          )}

          {/* Proactive Daily Context & Care Strip */}
          <View style={styles.careStrip}>
            <Text style={[styles.careText, styles.flex]}>
              {proactiveCheckIn.greeting}
            </Text>
            <Pressable onPress={performCareAction} style={styles.confirmBtn}>
              <Text style={styles.confirmBtnText}>
                {proactiveCheckIn.careLabel}
              </Text>
            </Pressable>
          </View>

          {/* Primary Action Bar: Talk · Magic · Music */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => {
                setChatOpen(true);
                inputRef.current?.focus();
              }}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name="chatbubble-ellipses"
                size={18}
                color={SlyroTokens.electricBlue}
              />
              <Text style={styles.actionText}>Talk</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                const spell =
                  profile.activeFestival === 'holi'
                    ? 'holi_color_splash'
                    : profile.activeFestival === 'diwali'
                      ? 'diwali_diya_fireworks'
                      : profile.activeFestival === 'birthday'
                        ? 'birthday_confetti_burst'
                        : 'starlight_spark';
                castSpell(spell);
              }}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name="sparkles"
                size={18}
                color={SlyroTokens.magicPurple}
              />
              <Text style={styles.actionText}>Magic</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/music')}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name="musical-notes"
                size={18}
                color={SlyroTokens.cyanSpark}
              />
              <Text style={styles.actionText}>Music</Text>
            </Pressable>
          </View>

          {/* Special Moves & Mood Quick Triggers */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickMovesRow}>
            <Pressable
              onPress={() => setEmotionManual('walking')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🚶 Walk</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('backflip')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🤸 Backflip</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('spiral_flip_right')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🌀 Spiral Flip</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('micro_duck')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🦆 Micro Duck</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('spin_jump')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>💫 Spin Jump</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('moonwalk')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🕺 Moonwalk</Text>
            </Pressable>
            <Pressable
              onPress={() => triggerSpecialMove('wand_tornado')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🪄 Wand Swirl</Text>
            </Pressable>
            <Pressable
              onPress={() => setEmotionManual('sleeping')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>😴 Sideways Nap</Text>
            </Pressable>
            <Pressable
              onPress={() => setEmotionManual('dancing')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>💃 Dance</Text>
            </Pressable>
            <Pressable
              onPress={() => handleTouch('soft')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>💖 Soft Pet</Text>
            </Pressable>
            <Pressable
              onPress={() => handleTouch('hard')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>💢 Hard Poke</Text>
            </Pressable>
            <Pressable
              onPress={() => handleTouch('shake')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>💫 Shake/Dizzy</Text>
            </Pressable>
            <Pressable
              onPress={() => setFestival('holi')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🎨 Holi</Text>
            </Pressable>
            <Pressable
              onPress={() => setFestival('diwali')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🪔 Deepawali</Text>
            </Pressable>
            <Pressable
              onPress={() => setFestival('birthday')}
              style={styles.moveChip}>
              <Text style={styles.moveChipText}>🎂 Birthday</Text>
            </Pressable>
          </ScrollView>

          {/* Heart-to-Heart Emotional Connection */}
          <View
            style={[
              styles.heartCard,
              { borderColor: runtime.heartColorHex },
            ]}>
            <View style={styles.heartHeader}>
              <View>
                <Text style={styles.heartTitle}>
                  ♥ Heart Connection · {bondTier}
                </Text>
                <Text style={styles.heartSub}>
                  Synced at {runtime.heartBpm} BPM · Your heart:{' '}
                  {runtime.userHeartMood}
                </Text>
              </View>
              <Pressable
                onPress={pulseHeartSync}
                style={[
                  styles.heartSyncBtn,
                  { backgroundColor: runtime.heartColorHex },
                ]}>
                <Text style={styles.heartSyncText}>Heart Sync</Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickMovesRow}>
              {HEART_MOODS.map((m) => {
                const active = runtime.userHeartMood === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setUserHeartMood(m.id)}
                    style={[
                      styles.moveChip,
                      active && {
                        borderColor: runtime.heartColorHex,
                        backgroundColor: SlyroTokens.bgElevated,
                      },
                    ]}>
                    <Text style={styles.moveChipText}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Utilities & Gear: Wand · Snap Photo · Guitar Jam · Headphones · Hats */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickMovesRow}>
            <Pressable
              onPress={() => setUtility('wand')}
              style={[
                styles.moveChip,
                (effectiveWearables.utility ?? 'wand') === 'wand' && styles.chipGlow,
              ]}>
              <Text style={styles.moveChipText}>🪄 Wand</Text>
            </Pressable>
            <Pressable
              onPress={() => setUtility('umbrella')}
              style={[
                styles.moveChip,
                effectiveWearables.utility === 'umbrella' && styles.chipGlow,
              ]}>
              <Text style={styles.moveChipText}>☂️ Umbrella</Text>
            </Pressable>
            <Pressable onPress={snapPhoto} style={styles.moveChip}>
              <Text style={styles.moveChipText}>📸 Snap Photo</Text>
            </Pressable>
            <Pressable
              onPress={performGuitarJam}
              style={[
                styles.moveChip,
                effectiveWearables.utility === 'guitar' && styles.chipGlow,
              ]}>
              <Text style={styles.moveChipText}>🎸 Guitar Jam</Text>
            </Pressable>
            <Pressable
              onPress={toggleHeadphones}
              style={[
                styles.moveChip,
                Boolean(effectiveWearables.headphones) && styles.chipGlow,
              ]}>
              <Text style={styles.moveChipText}>
                🎧 {effectiveWearables.headphones ? 'Phones On' : 'Headphones'}
              </Text>
            </Pressable>
            <Pressable
              onPress={cycleHat}
              style={[
                styles.moveChip,
                Boolean(effectiveWearables.hat) && styles.chipGlow,
              ]}>
              <Text style={styles.moveChipText}>
                🎩 {effectiveWearables.hat ? effectiveWearables.hat.replace('_', ' ') : 'Hats'}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Real-World Environment, Weather Gear & Calendar Card */}
          <View style={styles.envCard}>
            <View style={styles.heartHeader}>
              <View style={styles.flex}>
                <Text style={styles.sectionTitle}>
                  🌦️ Real-World Context & Auto-Gear
                </Text>
                <Text style={styles.heartSub}>
                  {environmentWeather?.cityName
                    ? `${environmentWeather.cityName} · `
                    : ''}
                  {environmentWeather?.petReaction ??
                    'Slyro adapts outfits, umbrella & mood to weather and calendar dates.'}
                </Text>
              </View>
              <Pressable
                onPress={toggleAutoAdaptGear}
                style={[
                  styles.envToggleBtn,
                  autoAdaptGear && styles.envToggleBtnOn,
                ]}>
                <Text style={styles.envToggleText}>
                  {autoAdaptGear ? 'Auto ON' : 'Auto OFF'}
                </Text>
              </Pressable>
            </View>

            {environmentAdaptation.activeOccasionLabel && (
              <View style={styles.occasionBadge}>
                <Text style={styles.occasionBadgeText}>
                  {environmentAdaptation.activeOccasionLabel}
                </Text>
              </View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickMovesRow}>
              <Pressable
                onPress={() => void selectCityPreset(null)}
                style={[
                  styles.moveChip,
                  selectedCityId === null && styles.chipGlow,
                ]}>
                <Text style={styles.moveChipText}>📍 Live Location</Text>
              </Pressable>
              {CITY_PRESETS.slice(0, 4).map((city) => (
                <Pressable
                  key={city.id}
                  onPress={() => void selectCityPreset(city.id)}
                  style={[
                    styles.moveChip,
                    selectedCityId === city.id && styles.chipGlow,
                  ]}>
                  <Text style={styles.moveChipText}>🌍 {city.label}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => void refreshLiveEnvironment()}
                style={styles.moveChip}>
                <Text style={styles.moveChipText}>🔄 Refresh</Text>
              </Pressable>
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickMovesRow}>
              {WEATHER_SIMULATION_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => simulateWeatherPreset(preset.id)}
                  style={styles.moveChip}>
                  <Text style={styles.moveChipText}>{preset.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.calendarBox}>
              <Text style={styles.calendarHeader}>
                📅 Calendar & Birthdays ({specialDates.length})
              </Text>
              <View style={styles.calendarFormRow}>
                <TextInput
                  value={eventTitle}
                  onChangeText={setEventTitle}
                  placeholder="Friend Birthday / Holiday"
                  placeholderTextColor={SlyroTokens.textMuted}
                  style={[styles.calInput, styles.flex]}
                />
                <TextInput
                  value={eventDateMd}
                  onChangeText={setEventDateMd}
                  placeholder="MM-DD"
                  placeholderTextColor={SlyroTokens.textMuted}
                  style={styles.calDateInput}
                />
                <Pressable
                  onPress={() => {
                    if (!eventTitle.trim()) {
                      setCalendarHint('Enter an event or birthday title first.');
                      return;
                    }
                    const saved = addSpecialDate(eventTitle, eventDateMd, 'birthday');
                    if (!saved) {
                      setCalendarHint('Enter date as MM-DD (e.g. 12-25).');
                      return;
                    }
                    setCalendarHint(`Saved "${eventTitle.trim()}" on ${eventDateMd}`);
                    setEventTitle('');
                  }}
                  style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>+ Add</Text>
                </Pressable>
              </View>

              <View style={styles.calendarActionsRow}>
                <Pressable
                  onPress={async () => {
                    const res = await syncDeviceCalendar();
                    setCalendarHint(
                      res.supported
                        ? `Synced ${res.count} phone calendar event(s)!`
                        : 'Phone Calendar auto-sync activates on Android Dev Build (APK). Use Upload .ics here on Web.'
                    );
                  }}
                  style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>📲 Phone Calendar</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    const file = await pickAndReadIcsFile();
                    if (file.content) {
                      const count = importCalendarIcs(file.content);
                      setCalendarHint(
                        count > 0
                          ? `Imported ${count} event(s) from ${file.fileName ?? '.ics'}!`
                          : 'No VEVENT entries found in that .ics file.'
                      );
                    } else if (file.reason) {
                      setCalendarHint(file.reason);
                    }
                  }}
                  style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>📂 Upload .ics File</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    const todayCompact = `2026${getTodayMonthDay().replace('-', '')}`;
                    const sampleIcs = [
                      'BEGIN:VCALENDAR',
                      'BEGIN:VEVENT',
                      `DTSTART:${todayCompact}T090000Z`,
                      'SUMMARY:Best Friend Birthday Surprise',
                      'END:VEVENT',
                      'BEGIN:VEVENT',
                      'DTSTART:20261225',
                      'SUMMARY:Christmas Celebration',
                      'END:VEVENT',
                      'END:VCALENDAR',
                    ].join('\n');
                    const count = importCalendarIcs(sampleIcs);
                    setCalendarHint(`Imported ${count} calendar events!`);
                  }}
                  style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>📥 Demo .ics Sync</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    void sendMessage(
                      'How is today looking with the weather and my calendar?'
                    )
                  }
                  style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>✨ Daily Brief</Text>
                </Pressable>
              </View>

              {environmentAdaptation.upcomingOccasions.length > 0 && (
                <View style={styles.occasionBadge}>
                  <Text style={styles.occasionBadgeText}>
                    ⏰ Upcoming:{' '}
                    {environmentAdaptation.upcomingOccasions
                      .map((u) => `${u.title} (in ${u.daysUntil}d)`)
                      .join(' · ')}
                  </Text>
                </View>
              )}

              {calendarHint && (
                <Text style={styles.voiceHint}>{calendarHint}</Text>
              )}

              {specialDates.slice(0, 4).map((ev) => (
                <View key={ev.id} style={styles.calEventRow}>
                  <Text style={styles.calEventText}>
                    {ev.kind === 'birthday' ? '🎂' : '📅'} {ev.title} ({ev.monthDay})
                  </Text>
                  <Pressable onPress={() => removeSpecialDate(ev.id)}>
                    <Text style={styles.calRemoveText}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          {/* Captured Photo Gallery */}
          {capturedPhotos.length > 0 && (
            <View style={styles.photoCard}>
              <Text style={styles.sectionTitle}>
                📸 Captured Photos ({capturedPhotos.length})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickMovesRow}>
                {capturedPhotos.map((uri, idx) => (
                  <View key={`snap-${idx}`} style={styles.photoWrap}>
                    <Pressable
                      onPress={() => {
                        if (Platform.OS === 'web' && typeof document !== 'undefined') {
                          const link = document.createElement('a');
                          link.href = uri;
                          link.download = `slyro-snap-${idx + 1}.png`;
                          link.click();
                        }
                      }}>
                      <Image source={{ uri }} style={styles.photoThumb} />
                    </Pressable>
                    <Pressable
                      onPress={() => removeCapturedPhoto(idx)}
                      style={styles.photoDeleteBtn}>
                      <Text style={styles.photoDeleteText}>✕</Text>
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Pending User-Controlled Memories */}
          {pendingMemories.map((mem) => (
            <View key={mem.id} style={styles.memoryBanner}>
              <Text style={styles.memoryTitle}>
                Remember this? ({mem.category})
              </Text>
              <Text style={styles.memoryBody}>{mem.content}</Text>
              <View style={styles.confirmRow}>
                <Pressable
                  onPress={() => approveMemory(mem.id)}
                  style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Save Memory</Text>
                </Pressable>
                <Pressable
                  onPress={() => deleteMemory(mem.id)}
                  style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>Dismiss</Text>
                </Pressable>
              </View>
            </View>
          ))}

          {/* Companion Conversation Drawer */}
          {chatOpen && (
            <View style={styles.chatCard}>
              <Text style={styles.sectionTitle}>Chat with {profile.name}</Text>
              <View style={styles.messagesList}>
                {chatMessages.slice(-4).map((msg) => (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubble,
                      msg.role === 'user' ? styles.userBubble : styles.petBubble,
                    ]}>
                    <Text style={styles.bubbleText}>{msg.text}</Text>
                    {msg.toolCalls?.map((call, idx) => (
                      <View key={`${msg.id}-tool-${idx}`} style={styles.toolBox}>
                        <Text style={styles.toolText}>
                          Action: {call.tool.replaceAll('_', ' ')}
                        </Text>
                        {call.requiresConfirmation && (
                          <View style={styles.confirmRow}>
                            <Pressable
                              onPress={() => resolveToolCall(call, true)}
                              style={styles.confirmBtn}>
                              <Text style={styles.confirmBtnText}>Confirm</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => resolveToolCall(call, false)}
                              style={styles.dismissBtn}>
                              <Text style={styles.dismissBtnText}>Cancel</Text>
                            </Pressable>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>

              {voiceHint && <Text style={styles.voiceHint}>{voiceHint}</Text>}
              <View style={styles.inputRow}>
                <Pressable onPress={handleVoicePress} style={styles.micBtn}>
                  <Ionicons
                    name="mic"
                    size={18}
                    color={SlyroTokens.electricBlue}
                  />
                </Pressable>
                <TextInput
                  ref={inputRef}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Ask Slyro for magic, weather, a timer..."
                  placeholderTextColor={SlyroTokens.textMuted}
                  onSubmitEditing={handleSend}
                  style={styles.chatInput}
                />
                <Pressable
                  onPress={handleSend}
                  disabled={isThinking}
                  style={styles.sendBtn}>
                  <Ionicons name="send" size={18} color="#061224" />
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
  },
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  voiceToggle: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    padding: 7,
  },
  voiceHint: {
    color: SlyroTokens.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  micBtn: {
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: SlyroTokens.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  moodText: {
    color: SlyroTokens.textMuted,
    fontSize: 12,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  statsPill: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statsText: {
    color: SlyroTokens.softLavender,
    fontSize: 12,
    fontWeight: '700',
  },
  stageCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  statusLine: {
    color: SlyroTokens.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  hintLine: {
    color: SlyroTokens.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  quickMovesRow: {
    gap: Spacing.two,
    paddingVertical: 2,
  },
  moveChip: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  moveChipText: {
    color: SlyroTokens.softLavender,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  chipGlow: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  photoCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.two + 4,
    gap: Spacing.two,
  },
  photoThumb: {
    width: 72,
    height: 72,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgDeep,
  },
  heartCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  heartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heartTitle: {
    color: SlyroTokens.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  heartSub: {
    color: SlyroTokens.textMuted,
    fontSize: 11,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  heartSyncBtn: {
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heartSyncText: {
    color: '#061224',
    fontSize: 11,
    fontWeight: '800',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 13,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  actionText: {
    color: SlyroTokens.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  memoryBanner: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.magicPurple,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  memoryTitle: {
    color: SlyroTokens.softLavender,
    fontSize: 12,
    fontWeight: '700',
  },
  memoryBody: {
    color: SlyroTokens.textPrimary,
    fontSize: 14,
  },
  chatCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionTitle: {
    color: SlyroTokens.softLavender,
    fontSize: 13,
    fontWeight: '700',
  },
  messagesList: {
    gap: Spacing.two,
  },
  bubble: {
    borderRadius: Radius.md,
    padding: 12,
    maxWidth: '92%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.electricBlue,
    borderWidth: 1,
  },
  petBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#120A2A',
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
  },
  bubbleText: {
    color: SlyroTokens.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  toolBox: {
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: SlyroTokens.borderSubtle,
    gap: Spacing.two,
  },
  toolText: {
    color: SlyroTokens.electricBlue,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  confirmBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  confirmBtnText: {
    color: '#061224',
    fontSize: 12,
    fontWeight: '800',
  },
  dismissBtn: {
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  dismissBtnText: {
    color: SlyroTokens.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  chatInput: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  envCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  envToggleBtn: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: SlyroTokens.borderSubtle,
    backgroundColor: SlyroTokens.bgDeep,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  envToggleBtnOn: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  envToggleText: {
    color: SlyroTokens.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  occasionBadge: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.magicPurple,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  occasionBadgeText: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  calendarBox: {
    marginTop: Spacing.one,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: SlyroTokens.borderSubtle,
    gap: Spacing.two,
  },
  calendarHeader: {
    color: SlyroTokens.softLavender,
    fontSize: 12,
    fontWeight: '700',
  },
  calendarFormRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  calInput: {
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
  },
  calDateInput: {
    width: 68,
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 12,
    textAlign: 'center',
  },
  calendarActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  calEventRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: SlyroTokens.bgDeep,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  calEventText: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
  },
  calRemoveText: {
    color: SlyroTokens.textMuted,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  careStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  careText: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  photoWrap: {
    position: 'relative',
  },
  photoDeleteBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(8, 12, 24, 0.8)',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoDeleteText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '800',
  },
  liveCard: {
    backgroundColor: '#0F172A',
    borderColor: SlyroTokens.electricBlue,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  liveTitle: {
    color: SlyroTokens.electricBlue,
    fontSize: 13,
    fontWeight: '800',
  },
});
