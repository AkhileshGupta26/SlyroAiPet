import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DraggableWorldItem,
  IslandBackdrop,
  WandSpellOverlay,
} from '@/components/floating-island';
import { InteractiveSlyro } from '@/components/slyro-character';
import { DECORATION_CATALOG } from '@/engine/world-catalog';
import { BottomTabInset, Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import type { FestivalTheme, IslandRoom } from '@/types/slyro';

const ROOMS: Array<{ id: IslandRoom; label: string }> = [
  { id: 'island_hub', label: 'Floating Hub' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'garden', label: 'Garden' },
  { id: 'music_room', label: 'Music Room' },
  { id: 'library', label: 'Library' },
];

const FESTIVALS: Array<{ id: FestivalTheme; label: string; spell: string }> = [
  { id: 'none', label: 'Normal Sky', spell: 'starlight_spark' },
  { id: 'holi', label: 'Holi Colors', spell: 'holi_color_splash' },
  { id: 'diwali', label: 'Deepawali Diyas', spell: 'diwali_diya_fireworks' },
  { id: 'birthday', label: 'Birthday Magic', spell: 'birthday_confetti_burst' },
  { id: 'christmas', label: 'Winter Holiday', spell: 'starlight_spark' },
  { id: 'new_year', label: 'New Year', spell: 'birthday_confetti_burst' },
];

export function WorldScreen() {
  const {
    profile,
    runtime,
    decorations,
    portals,
    contextSummary,
    environmentWeather,
    effectiveWearables,
    environmentAdaptation,
    handleTouch,
    handleCharacterGesture,
    setRoom,
    setFestival,
    castSpell,
    addDecoration,
    moveDecoration,
    removeDecoration,
    movePortal,
  } = useSlyro();

  const [stageSize, setStageSize] = useState({ width: 340, height: 270 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0) {
      setStageSize({ width, height: Math.round(width * 0.78) });
    }
  };

  const roomDecorations = decorations.filter(
    (d) => d.room === profile.activeRoom
  );
  const roomPortals = portals.filter((p) => p.room === profile.activeRoom);

  const weatherCondition =
    environmentWeather?.condition ?? contextSummary?.weather.condition ?? 'clear';
  const effectiveFestival =
    profile.activeFestival !== 'none'
      ? profile.activeFestival
      : environmentAdaptation.matchedFestival;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.title}>Floating Island</Text>
            <Text style={styles.subtitle}>
              Drag furniture & portals to arrange {profile.name}’s world
            </Text>
          </View>
          <Pressable
            onPress={() => {
              const activeFest = FESTIVALS.find(
                (f) => f.id === effectiveFestival
              );
              castSpell(activeFest?.spell ?? 'starlight_spark');
            }}
            style={styles.castPill}>
            <Text style={styles.castPillText}>Cast Spell</Text>
          </Pressable>
        </View>

        <View style={styles.worldBanner}>
          <Text style={styles.worldBannerText}>
            🌍 {environmentAdaptation.briefLine}
          </Text>
        </View>

        {/* Interactive Floating Island Canvas */}
        <View
          onLayout={handleLayout}
          style={[styles.islandStage, { height: stageSize.height }]}>
          <IslandBackdrop
            width={stageSize.width}
            height={stageSize.height}
            room={profile.activeRoom}
            festival={effectiveFestival}
            weatherCondition={weatherCondition}
          />

          <WandSpellOverlay activeSpell={runtime.activeSpell} />

          {/* Slyro centered on the island meadow */}
          <View style={styles.slyroCenter} pointerEvents="box-none">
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
              size={145}
              enableShakeSensor={false}
              onTouchDetected={handleTouch}
              onGestureDetected={handleCharacterGesture}
            />
          </View>

          {/* Draggable Room Decorations */}
          {roomDecorations.map((decor) => {
            const catalogItem = DECORATION_CATALOG.find(
              (c) => c.itemType === decor.itemType
            );
            return (
              <DraggableWorldItem
                key={decor.id}
                id={decor.id}
                label={decor.label}
                accentColor={catalogItem?.accentColor ?? SlyroTokens.electricBlue}
                kind="decor"
                normX={decor.x}
                normY={decor.y}
                stageWidth={stageSize.width}
                stageHeight={stageSize.height}
                onMoveCommit={moveDecoration}
                onRemove={removeDecoration}
              />
            );
          })}

          {/* Draggable App Portals */}
          {roomPortals.map((portal) => (
            <DraggableWorldItem
              key={portal.id}
              id={portal.id}
              label={portal.label}
              accentColor={portal.portalColor}
              kind="portal"
              normX={portal.x}
              normY={portal.y}
              stageWidth={stageSize.width}
              stageHeight={stageSize.height}
              onMoveCommit={movePortal}
              onPressItem={() => castSpell('starlight_spark')}
            />
          ))}
        </View>

        {/* Room Switcher */}
        <Text style={styles.sectionTitle}>Rooms</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalRow}>
          {ROOMS.map((room) => {
            const active = profile.activeRoom === room.id;
            return (
              <Pressable
                key={room.id}
                onPress={() => setRoom(room.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={styles.chipText}>{room.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Festival & Occasion Modes */}
        <Text style={styles.sectionTitle}>Festival & Birthday Magic</Text>
        <View style={styles.wrapRow}>
          {FESTIVALS.map((fest) => {
            const active = profile.activeFestival === fest.id;
            return (
              <Pressable
                key={fest.id}
                onPress={() => setFestival(fest.id)}
                style={[styles.chip, active && styles.festivalActive]}>
                <Text style={styles.chipText}>{fest.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Furniture & Festival Decor Drawer */}
        <Text style={styles.sectionTitle}>
          Summon Decor to {ROOMS.find((r) => r.id === profile.activeRoom)?.label}
        </Text>
        <View style={styles.decorGrid}>
          {DECORATION_CATALOG.map((item) => (
            <Pressable
              key={item.itemType}
              onPress={() => addDecoration(item.itemType, item.label)}
              style={({ pressed }) => [
                styles.decorCard,
                pressed && styles.pressed,
              ]}>
              <View
                style={[styles.decorDot, { backgroundColor: item.accentColor }]}
              />
              <Text style={styles.decorLabel}>{item.label}</Text>
              <Text style={styles.decorHint}>+ Place</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: SlyroTokens.bgDeep },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { color: SlyroTokens.textPrimary, fontSize: 24, fontWeight: '800' },
  subtitle: { color: SlyroTokens.textMuted, fontSize: 12 },
  castPill: {
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  castPillText: { color: '#061224', fontSize: 12, fontWeight: '800' },
  worldBanner: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
  },
  worldBannerText: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  islandStage: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SlyroTokens.borderSubtle,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slyroCenter: {
    position: 'absolute',
    top: '26%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    color: SlyroTokens.softLavender,
    fontSize: 14,
    fontWeight: '700',
  },
  horizontalRow: {
    gap: Spacing.two,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  festivalActive: {
    borderColor: SlyroTokens.diwaliGold,
    backgroundColor: SlyroTokens.bgElevated,
  },
  chipText: { color: SlyroTokens.textPrimary, fontSize: 12, fontWeight: '700' },
  decorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  decorCard: {
    width: '48%',
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  decorDot: { width: 10, height: 10, borderRadius: 5 },
  decorLabel: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  decorHint: {
    color: SlyroTokens.electricBlue,
    fontSize: 11,
    fontWeight: '800',
  },
});
