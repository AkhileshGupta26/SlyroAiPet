import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { InteractiveSlyro } from '@/components/slyro-character';
import { WEARABLE_CATALOG } from '@/engine/wearables';
import { BottomTabInset, Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import { nativeBridge } from '@/services/native-bridge';
import type { SlyroEmotion, WearableSlot } from '@/types/slyro';

const EMOTION_TESTS: SlyroEmotion[] = [
  'idle',
  'walking',
  'happy',
  'excited',
  'love',
  'curious',
  'shy',
  'thinking',
  'talking',
  'sleeping',
  'sad',
  'angry',
  'annoyed',
  'dizzy',
  'bored',
  'dancing',
  'playing_music',
  'casting_magic',
  'celebrating',
];

const SLOTS: Array<{ slot: WearableSlot; title: string; allowNone: boolean }> = [
  { slot: 'utility', title: 'Handheld Utilities', allowNone: false },
  { slot: 'hat', title: 'Hats', allowNone: true },
  { slot: 'headphones', title: 'Headphones', allowNone: true },
  { slot: 'wand', title: 'Magic Wands', allowNone: false },
  { slot: 'outfit', title: 'Outfits', allowNone: true },
];

export function CustomizeScreen() {
  const {
    profile,
    runtime,
    memories,
    effectiveWearables,
    environmentAdaptation,
    setUserName,
    handleTouch,
    handleCharacterGesture,
    equipWearable,
    setEmotionManual,
    approveMemory,
    deleteMemory,
    resetOnboarding,
  } = useSlyro();

  const [widgetNotice, setWidgetNotice] = React.useState<string | null>(null);
  const [ownerDraft, setOwnerDraft] = React.useState(profile.userName ?? 'Friend');

  const handlePinWidget = (size: 'small' | 'medium' | 'large') => {
    const ok = nativeBridge.requestPinWidget(size);
    setWidgetNotice(
      ok
        ? `Launcher pin prompt sent for ${size} widget!`
        : 'Widget pinning works on an Android Development Build (APK) with Android 8+.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Customize {profile.name}</Text>
        <Text style={styles.subtitle}>
          Equip utility items, preview every emotion, manage memories, and
          preview Android Home Screen widgets.
        </Text>

        <View style={styles.previewCard}>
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
          <Text style={styles.emotionLabel}>
            Emotion: {runtime.emotion.replace('_', ' ')}
          </Text>
        </View>

        <View style={styles.group}>
          <Text style={styles.sectionTitle}>Your Name (for Live Tap Greeting)</Text>
          <View style={styles.nameRow}>
            <TextInput
              value={ownerDraft}
              onChangeText={setOwnerDraft}
              placeholder="Your name"
              placeholderTextColor={SlyroTokens.textMuted}
              style={styles.nameInput}
            />
            <Pressable
              onPress={() => setUserName(ownerDraft)}
              style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Utility Items: Hat, Headphones, Wand, Outfit */}
        {SLOTS.map(({ slot, title, allowNone }) => {
          const items = WEARABLE_CATALOG.filter((i) => i.slot === slot);
          const equipped = effectiveWearables[slot];

          return (
            <View key={slot} style={styles.group}>
              <Text style={styles.sectionTitle}>{title}</Text>
              <View style={styles.chipRow}>
                {allowNone && (
                  <Pressable
                    onPress={() => equipWearable(slot, null)}
                    style={[styles.chip, equipped === null && styles.chipActive]}>
                    <Text style={styles.chipText}>None</Text>
                  </Pressable>
                )}
                {items.map((item) => {
                  const selected = equipped === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => equipWearable(slot, item.id)}
                      style={[styles.chip, selected && styles.chipActive]}>
                      <Text style={styles.chipText}>{item.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Emotion Spectrum Tester */}
        <View style={styles.group}>
          <Text style={styles.sectionTitle}>Emotion Expressions</Text>
          <View style={styles.chipRow}>
            {EMOTION_TESTS.map((emo) => (
              <Pressable
                key={emo}
                onPress={() => setEmotionManual(emo)}
                style={[
                  styles.chip,
                  runtime.emotion === emo && styles.chipActive,
                ]}>
                <Text style={styles.chipText}>{emo}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Add to Home Screen Widget Preview & Pin Card */}
        <View style={styles.widgetCard}>
          <Text style={styles.sectionTitle}>Add to Home Screen (Widgets)</Text>
          <Text style={styles.widgetSub}>
            Tap any widget size below to pin Slyro’s companion window to your
            Android home screen:
          </Text>
          <View style={styles.widgetRow}>
            <Pressable
              onPress={() => handlePinWidget('small')}
              style={styles.widgetTile}>
              <Text style={styles.widgetSize}>2×2</Text>
              <Text style={styles.widgetDesc}>Mood & Face</Text>
              <Text style={styles.pinTag}>+ Pin</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePinWidget('medium')}
              style={styles.widgetTile}>
              <Text style={styles.widgetSize}>4×2</Text>
              <Text style={styles.widgetDesc}>Weather + Tap</Text>
              <Text style={styles.pinTag}>+ Pin</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePinWidget('large')}
              style={styles.widgetTile}>
              <Text style={styles.widgetSize}>4×4</Text>
              <Text style={styles.widgetDesc}>Mini Island</Text>
              <Text style={styles.pinTag}>+ Pin</Text>
            </Pressable>
          </View>
          {widgetNotice && (
            <Text style={styles.widgetSub}>{widgetNotice}</Text>
          )}
        </View>

        {/* User-Controlled Persistent Memories */}
        <View style={styles.group}>
          <Text style={styles.sectionTitle}>
            Saved Memories ({memories.length})
          </Text>
          {memories.length === 0 ? (
            <Text style={styles.emptyText}>
              No memories stored. When you tell Slyro to remember something,
              you can approve or delete it here.
            </Text>
          ) : (
            memories.map((mem) => (
              <View key={mem.id} style={styles.memoryRow}>
                <View style={styles.flex}>
                  <Text style={styles.memoryContent}>{mem.content}</Text>
                  <Text style={styles.memoryMeta}>
                    {mem.category} · {mem.status}
                  </Text>
                </View>
                {mem.status === 'pending' && (
                  <Pressable
                    onPress={() => approveMemory(mem.id)}
                    style={styles.smallBtn}>
                    <Text style={styles.smallBtnText}>Approve</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => deleteMemory(mem.id)}
                  style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        <Pressable
          onPress={async () => {
            await resetOnboarding();
            router.replace('/arrival');
          }}
          style={styles.resetBtn}>
          <Text style={styles.resetBtnText}>Replay Magical Arrival</Text>
        </Pressable>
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
  title: { color: SlyroTokens.textPrimary, fontSize: 24, fontWeight: '800' },
  subtitle: { color: SlyroTokens.textMuted, fontSize: 13 },
  previewCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.two,
    alignItems: 'center',
    gap: Spacing.one,
  },
  emotionLabel: {
    color: SlyroTokens.electricBlue,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  group: { gap: Spacing.two },
  sectionTitle: { color: SlyroTokens.softLavender, fontSize: 14, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  chipText: { color: SlyroTokens.textPrimary, fontSize: 12, fontWeight: '600' },
  widgetCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  widgetSub: { color: SlyroTokens.textMuted, fontSize: 12, lineHeight: 17 },
  widgetRow: { flexDirection: 'row', gap: Spacing.two },
  widgetTile: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.two,
    alignItems: 'center',
  },
  widgetSize: { color: SlyroTokens.electricBlue, fontSize: 15, fontWeight: '800' },
  widgetDesc: { color: SlyroTokens.textMuted, fontSize: 11, marginTop: 2 },
  pinTag: { color: SlyroTokens.cyanSpark, fontSize: 11, fontWeight: '800', marginTop: 4 },
  emptyText: { color: SlyroTokens.textMuted, fontSize: 12 },
  memoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.two + 4,
  },
  memoryContent: { color: SlyroTokens.textPrimary, fontSize: 13 },
  memoryMeta: { color: SlyroTokens.textMuted, fontSize: 11, marginTop: 2 },
  smallBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallBtnText: { color: '#061224', fontSize: 11, fontWeight: '800' },
  deleteBtn: {
    borderColor: SlyroTokens.dangerRose,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  deleteBtnText: { color: SlyroTokens.dangerRose, fontSize: 11, fontWeight: '700' },
  resetBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  resetBtnText: { color: SlyroTokens.textMuted, fontSize: 12, textDecorationLine: 'underline' },
  nameRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
});
