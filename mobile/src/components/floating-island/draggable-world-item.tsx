import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Radius, SlyroTokens } from '@/constants/theme';

interface DraggableWorldItemProps {
  id: string;
  label: string;
  accentColor: string;
  kind: 'decor' | 'portal';
  normX: number;
  normY: number;
  stageWidth: number;
  stageHeight: number;
  onMoveCommit: (id: string, nextNormX: number, nextNormY: number) => void;
  onPressItem?: (id: string) => void;
  onRemove?: (id: string) => void;
}

const SNAP_SPRING = {
  duration: 280,
  dampingRatio: 0.85,
  reduceMotion: ReduceMotion.System,
};

export function DraggableWorldItem({
  id,
  label,
  accentColor,
  kind,
  normX,
  normY,
  stageWidth,
  stageHeight,
  onMoveCommit,
  onPressItem,
  onRemove,
}: DraggableWorldItemProps) {
  const baseX = Math.max(0.1, Math.min(0.9, normX)) * stageWidth - 38;
  const baseY = Math.max(0.15, Math.min(0.86, normY)) * stageHeight - 24;

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const scale = useSharedValue(1);

  const commitPosition = (tx: number, ty: number) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const nextX = Math.max(0.1, Math.min(0.9, (baseX + 38 + tx) / stageWidth));
    const nextY = Math.max(0.15, Math.min(0.86, (baseY + 24 + ty) / stageHeight));
    onMoveCommit(id, nextX, nextY);
  };

  const pan = Gesture.Pan()
    .onBegin(() => {
      scale.set(withSpring(1.06, SNAP_SPRING));
    })
    .onUpdate((e) => {
      dragX.set(e.translationX);
      dragY.set(e.translationY);
    })
    .onEnd((e) => {
      const tx = e.translationX;
      const ty = e.translationY;
      dragX.set(0);
      dragY.set(0);
      scale.set(withSpring(1, SNAP_SPRING));
      scheduleOnRN(commitPosition, tx, ty);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.get() },
      { translateY: dragY.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          styles.container,
          { left: baseX, top: baseY, borderColor: accentColor },
          kind === 'portal' && styles.portalShape,
          animatedStyle,
        ]}>
        <Pressable
          onPress={() => onPressItem?.(id)}
          style={styles.innerPress}>
          <View style={[styles.orb, { backgroundColor: accentColor }]} />
          <Text numberOfLines={1} style={styles.label}>
            {label}
          </Text>
        </Pressable>
        {onRemove && (
          <Pressable
            onPress={() => onRemove(id)}
            hitSlop={8}
            style={styles.removeBtn}>
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 78,
    backgroundColor: 'rgba(18, 10, 42, 0.88)',
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: 6,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  portalShape: {
    borderRadius: Radius.pill,
  },
  innerPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orb: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  label: {
    color: SlyroTokens.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    flexShrink: 1,
  },
  removeBtn: {
    marginLeft: 3,
    paddingHorizontal: 2,
  },
  removeText: {
    color: SlyroTokens.textMuted,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 14,
  },
});
