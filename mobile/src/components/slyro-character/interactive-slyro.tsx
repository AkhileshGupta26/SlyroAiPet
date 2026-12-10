import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';

import { WandSpellOverlay } from '@/components/floating-island/wand-spell-overlay';
import { isAccelerometerShake } from '@/engine/touch-classifier';
import type { CharacterGesture, TouchIntensity } from '@/types/slyro';
import { Slyro3D } from './slyro-3d';
import type { CharacterRendererProps } from './types';

interface InteractiveSlyroProps extends CharacterRendererProps {
  onTouchDetected: (intensity: TouchIntensity) => void;
  onGestureDetected?: (gesture: CharacterGesture) => void;
  onSnapshotCaptured?: (dataUri: string) => void;
  enableShakeSensor?: boolean;
}

export function InteractiveSlyro({
  onTouchDetected,
  onGestureDetected,
  onSnapshotCaptured,
  enableShakeSensor = true,
  ...characterProps
}: InteractiveSlyroProps) {
  const lastShakeAt = useRef<number>(0);

  // Shake detection via Accelerometer -> dizzy reaction (native hardware only)
  useEffect(() => {
    if (!enableShakeSensor || Platform.OS === 'web') return;
    let active = true;
    let sub: { remove: () => void } | null = null;

    (async () => {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!available || !active) return;
        Accelerometer.setUpdateInterval(150);
        sub = Accelerometer.addListener(({ x, y, z }) => {
          const now = Date.now();
          if (isAccelerometerShake(x, y, z, now, lastShakeAt.current)) {
            lastShakeAt.current = now;
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Warning
            );
            onTouchDetected('shake');
          }
        });
      } catch {
        // Ignore unavailable accelerometer
      }
    })();

    return () => {
      active = false;
      sub?.remove();
    };
  }, [enableShakeSensor, onTouchDetected]);

  return (
    <View style={styles.wrapper} testID="interactive-slyro-root">
      <WandSpellOverlay activeSpell={characterProps.activeSpell} />
      <Slyro3D
        {...characterProps}
        onTouchDetected={onTouchDetected}
        onGestureDetected={onGestureDetected}
        onSnapshotCaptured={onSnapshotCaptured}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
