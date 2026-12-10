import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { SPELL_VISUALS } from '@/engine/wearables';

interface WandSpellOverlayProps {
  activeSpell: string | null;
}

export function WandSpellOverlay({ activeSpell }: WandSpellOverlayProps) {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!activeSpell || reducedMotion) {
      pulse.set(0);
      return;
    }
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 750, easing: Easing.out(Easing.quad) }),
          withTiming(0.25, { duration: 750, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [activeSpell, pulse, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: activeSpell ? 0.35 + pulse.get() * 0.65 : 0,
    transform: [{ scale: 0.94 + pulse.get() * 0.1 }],
  }));

  if (!activeSpell) return null;
  const spell = SPELL_VISUALS[activeSpell] ?? SPELL_VISUALS.starlight_spark;

  return (
    <Animated.View style={[styles.overlay, animStyle]} pointerEvents="none">
      {spell.colors.map((color, idx) => (
        <View
          key={`${spell.id}-p-${idx}`}
          style={[
            styles.particle,
            {
              backgroundColor: color,
              top: 22 + ((idx * 47) % 180),
              left: 28 + ((idx * 67) % 260),
              width: 8 + (idx % 3) * 4,
              height: 8 + (idx % 3) * 4,
              borderRadius: 8,
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  particle: {
    position: 'absolute',
    opacity: 0.9,
  },
});
