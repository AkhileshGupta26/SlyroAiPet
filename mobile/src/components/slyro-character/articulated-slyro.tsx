import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { getEmotionMotionProfile } from '@/engine/emotion-motion';
import {
  BODY_PALETTES,
  CapePart,
  HeadPart,
  LeftArmPart,
  LegPart,
  RightWandArmPart,
  TorsoPart,
} from './slyro-parts';
import type { CharacterRendererProps } from './types';

export function ArticulatedSlyro({
  emotion,
  appearance,
  wearables,
  festival,
  activeSpell,
  activeMove = 'none',
  size = 240,
}: CharacterRendererProps) {
  const reducedMotion = useReducedMotion();
  const [blinking, setBlinking] = useState(false);

  const palette = BODY_PALETTES[appearance];
  const motion = getEmotionMotionProfile(emotion);

  const auraColor =
    festival === 'holi'
      ? '#EC4899'
      : festival === 'diwali'
        ? '#F59E0B'
        : festival === 'birthday'
          ? '#FACC15'
          : palette.glow;

  // Natural periodic eye blink when awake
  useEffect(() => {
    if (
      emotion === 'sleeping' ||
      emotion === 'love' ||
      emotion === 'dizzy' ||
      emotion === 'happy' ||
      emotion === 'celebrating' ||
      emotion === 'dancing'
    ) {
      setBlinking(false);
      return;
    }

    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlinking(true);
      blinkTimeout = setTimeout(() => setBlinking(false), 140);
    }, 3400);

    return () => {
      clearInterval(interval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, [emotion]);

  // Independent UI-thread shared values for articulated body parts & full-body moves
  const torsoY = useSharedValue(0);
  const torsoX = useSharedValue(0);
  const torsoScale = useSharedValue(1);
  const bodyRollDeg = useSharedValue(0);
  const facingScaleX = useSharedValue(1);

  const headBobY = useSharedValue(0);
  const headTiltDeg = useSharedValue(0);

  const leftArmDeg = useSharedValue(0);
  const rightWandDeg = useSharedValue(0);
  const rightWandLiftY = useSharedValue(0);

  const leftLegY = useSharedValue(0);
  const rightLegY = useSharedValue(0);
  const leftLegDeg = useSharedValue(0);
  const rightLegDeg = useSharedValue(0);

  const capeRotDeg = useSharedValue(0);
  const zzzFloatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      torsoY.set(withTiming(motion.restOffsetY, { duration: 220 }));
      torsoX.set(withTiming(0, { duration: 200 }));
      torsoScale.set(withTiming(1, { duration: 200 }));
      bodyRollDeg.set(withTiming(motion.bodyRollDeg, { duration: 250 }));
      facingScaleX.set(1);
      headBobY.set(withTiming(0, { duration: 200 }));
      headTiltDeg.set(withTiming(0, { duration: 200 }));
      leftArmDeg.set(withTiming(0, { duration: 200 }));
      rightWandDeg.set(withTiming(0, { duration: 200 }));
      rightWandLiftY.set(withTiming(0, { duration: 200 }));
      leftLegY.set(withTiming(0, { duration: 200 }));
      rightLegY.set(withTiming(0, { duration: 200 }));
      leftLegDeg.set(withTiming(0, { duration: 200 }));
      rightLegDeg.set(withTiming(0, { duration: 200 }));
      capeRotDeg.set(withTiming(0, { duration: 200 }));
      return;
    }

    const half = Math.max(90, Math.round(motion.cycleMs));
    const ease = Easing.inOut(Easing.ease);

    // Special Move Choreography Overrides
    if (activeMove === 'backflip' || activeMove === 'spin_jump') {
      facingScaleX.set(1);
      torsoY.set(
        withRepeat(
          withSequence(
            withTiming(-42, { duration: 360, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 360, easing: Easing.in(Easing.quad) }),
            withTiming(0, { duration: 360 })
          ),
          -1,
          false
        )
      );
      bodyRollDeg.set(
        withRepeat(
          withSequence(
            withTiming(activeMove === 'backflip' ? -360 : 360, {
              duration: 720,
              easing: Easing.inOut(Easing.cubic),
            }),
            withTiming(0, { duration: 0 }),
            withTiming(0, { duration: 360 })
          ),
          -1,
          false
        )
      );
      torsoX.set(withTiming(0, { duration: 200 }));
      torsoScale.set(withTiming(1.04, { duration: 220 }));
      leftArmDeg.set(withTiming(46, { duration: 200 }));
      rightWandDeg.set(withTiming(-46, { duration: 200 }));
      leftLegY.set(withTiming(-8, { duration: 200 }));
      rightLegY.set(withTiming(-8, { duration: 200 }));
      leftLegDeg.set(withTiming(-16, { duration: 200 }));
      rightLegDeg.set(withTiming(16, { duration: 200 }));
      capeRotDeg.set(
        withRepeat(
          withSequence(
            withTiming(-24, { duration: 220, easing: ease }),
            withTiming(14, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      return;
    }

    if (activeMove === 'moonwalk') {
      facingScaleX.set(1);
      bodyRollDeg.set(withTiming(-6, { duration: 250 }));
      torsoX.set(
        withRepeat(
          withSequence(
            withTiming(-38, { duration: 1100, easing: ease }),
            withTiming(38, { duration: 1100, easing: ease })
          ),
          -1,
          false
        )
      );
      torsoY.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 220, easing: ease }),
            withTiming(1, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      leftLegY.set(
        withRepeat(
          withSequence(
            withTiming(-8, { duration: 220, easing: ease }),
            withTiming(2, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      rightLegY.set(
        withRepeat(
          withSequence(
            withTiming(2, { duration: 220, easing: ease }),
            withTiming(-8, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      leftLegDeg.set(
        withRepeat(
          withSequence(
            withTiming(-22, { duration: 220, easing: ease }),
            withTiming(20, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      rightLegDeg.set(
        withRepeat(
          withSequence(
            withTiming(20, { duration: 220, easing: ease }),
            withTiming(-22, { duration: 220, easing: ease })
          ),
          -1,
          false
        )
      );
      leftArmDeg.set(withTiming(30, { duration: 200 }));
      rightWandDeg.set(withTiming(-25, { duration: 200 }));
      return;
    }

    // Sideways Lying-Down Sleep!
    if (emotion === 'sleeping') {
      facingScaleX.set(1);
      bodyRollDeg.set(withTiming(motion.bodyRollDeg, { duration: 550, easing: ease }));
      torsoX.set(withTiming(0, { duration: 400 }));
      torsoY.set(
        withRepeat(
          withSequence(
            withTiming(motion.restOffsetY + motion.bobY, { duration: half, easing: ease }),
            withTiming(motion.restOffsetY, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      torsoScale.set(
        withRepeat(
          withSequence(
            withTiming(motion.pulseScale, { duration: half, easing: ease }),
            withTiming(1, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      headTiltDeg.set(withTiming(motion.tiltDeg, { duration: 500 }));
      headBobY.set(withTiming(0, { duration: 400 }));
      leftArmDeg.set(withTiming(-16, { duration: 450 }));
      rightWandDeg.set(withTiming(18, { duration: 450 }));
      rightWandLiftY.set(withTiming(0, { duration: 450 }));
      leftLegY.set(withTiming(0, { duration: 400 }));
      rightLegY.set(withTiming(0, { duration: 400 }));
      leftLegDeg.set(withTiming(8, { duration: 450 }));
      rightLegDeg.set(withTiming(-6, { duration: 450 }));
      capeRotDeg.set(withTiming(4, { duration: 450 }));
      zzzFloatY.set(
        withRepeat(
          withSequence(
            withTiming(-16, { duration: 1500, easing: ease }),
            withTiming(0, { duration: 1500, easing: ease })
          ),
          -1,
          false
        )
      );
      return;
    }

    // Upright / Walking / Dancing / Magic States
    bodyRollDeg.set(withTiming(0, { duration: 320, easing: ease }));

    // Walking patrol & facing direction flip vs in-place sway
    if (motion.patrolDistanceX > 0) {
      const patrolDuration = emotion === 'walking' ? 2200 : 1200;
      torsoX.set(
        withRepeat(
          withSequence(
            withTiming(motion.patrolDistanceX, { duration: patrolDuration, easing: ease }),
            withTiming(-motion.patrolDistanceX, { duration: patrolDuration, easing: ease })
          ),
          -1,
          false
        )
      );
      if (emotion === 'walking') {
        facingScaleX.set(
          withRepeat(
            withSequence(
              withTiming(1, { duration: patrolDuration }),
              withTiming(-1, { duration: 120 }),
              withTiming(-1, { duration: patrolDuration - 120 }),
              withTiming(1, { duration: 120 })
            ),
            -1,
            false
          )
        );
      } else {
        facingScaleX.set(1);
      }
    } else {
      facingScaleX.set(1);
      torsoX.set(
        motion.swayX !== 0
          ? withRepeat(
              withSequence(
                withTiming(-motion.swayX, { duration: half, easing: ease }),
                withTiming(motion.swayX, { duration: half, easing: ease })
              ),
              -1,
              true
            )
          : withTiming(0, { duration: 220 })
      );
    }

    torsoY.set(
      withRepeat(
        withSequence(
          withTiming(motion.restOffsetY + motion.bobY, { duration: half, easing: ease }),
          withTiming(motion.restOffsetY, { duration: half, easing: ease })
        ),
        -1,
        false
      )
    );

    torsoScale.set(
      withRepeat(
        withSequence(
          withTiming(motion.pulseScale, { duration: half, easing: ease }),
          withTiming(1, { duration: half, easing: ease })
        ),
        -1,
        false
      )
    );

    // Independent head groove & tilt
    headBobY.set(
      withRepeat(
        withSequence(
          withTiming(motion.bobY * 0.28, { duration: Math.round(half * 0.9), easing: ease }),
          withTiming(0, { duration: Math.round(half * 0.9), easing: ease })
        ),
        -1,
        false
      )
    );

    headTiltDeg.set(
      motion.tiltDeg !== 0
        ? withRepeat(
            withSequence(
              withTiming(-motion.tiltDeg, { duration: half, easing: ease }),
              withTiming(motion.tiltDeg, { duration: half, easing: ease })
            ),
            -1,
            true
          )
        : withTiming(0, { duration: 220 })
    );

    // Left arm swing
    leftArmDeg.set(
      withRepeat(
        withSequence(
          withTiming(motion.leftArmDeg, { duration: half, easing: ease }),
          withTiming(-motion.leftArmDeg * 0.7, { duration: half, easing: ease })
        ),
        -1,
        false
      )
    );

    // Right wand arm: wide wand-weaving sweep during magic/celebrations or rhythm swing
    const isWeavingMagic =
      activeMove === 'wand_tornado' ||
      emotion === 'casting_magic' ||
      emotion === 'celebrating' ||
      Boolean(activeSpell);

    if (isWeavingMagic) {
      rightWandDeg.set(
        withRepeat(
          withSequence(
            withTiming(-motion.rightWandDeg, { duration: 240, easing: Easing.out(Easing.quad) }),
            withTiming(motion.rightWandDeg * 0.8, { duration: 260, easing: ease }),
            withTiming(-motion.rightWandDeg * 0.5, { duration: 220, easing: ease })
          ),
          -1,
          true
        )
      );
      rightWandLiftY.set(
        withRepeat(
          withSequence(
            withTiming(-11, { duration: 240, easing: ease }),
            withTiming(2, { duration: 260, easing: ease })
          ),
          -1,
          true
        )
      );
    } else {
      rightWandDeg.set(
        withRepeat(
          withSequence(
            withTiming(-motion.rightWandDeg, { duration: half, easing: ease }),
            withTiming(motion.rightWandDeg * 0.7, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      rightWandLiftY.set(withTiming(0, { duration: 220 }));
    }

    // Opposite-phase left & right leg steps + stride angles!
    if (motion.legStepY > 0 || motion.legStrideDeg > 0) {
      leftLegY.set(
        withRepeat(
          withSequence(
            withTiming(-motion.legStepY, { duration: half, easing: ease }),
            withTiming(1, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      rightLegY.set(
        withRepeat(
          withSequence(
            withTiming(1, { duration: half, easing: ease }),
            withTiming(-motion.legStepY, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      leftLegDeg.set(
        withRepeat(
          withSequence(
            withTiming(-motion.legStrideDeg, { duration: half, easing: ease }),
            withTiming(motion.legStrideDeg * 0.75, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
      rightLegDeg.set(
        withRepeat(
          withSequence(
            withTiming(motion.legStrideDeg * 0.75, { duration: half, easing: ease }),
            withTiming(-motion.legStrideDeg, { duration: half, easing: ease })
          ),
          -1,
          false
        )
      );
    } else {
      leftLegY.set(withTiming(0, { duration: 220 }));
      rightLegY.set(withTiming(0, { duration: 220 }));
      leftLegDeg.set(withTiming(0, { duration: 220 }));
      rightLegDeg.set(withTiming(0, { duration: 220 }));
    }

    // Flowing cape flutter
    capeRotDeg.set(
      withRepeat(
        withSequence(
          withTiming(-motion.capeDeg, { duration: Math.round(half * 0.85), easing: ease }),
          withTiming(motion.capeDeg * 0.6, { duration: Math.round(half * 0.85), easing: ease })
        ),
        -1,
        false
      )
    );
  }, [
    activeMove,
    activeSpell,
    bodyRollDeg,
    capeRotDeg,
    emotion,
    facingScaleX,
    headBobY,
    headTiltDeg,
    leftArmDeg,
    leftLegDeg,
    leftLegY,
    motion.bobY,
    motion.bodyRollDeg,
    motion.capeDeg,
    motion.cycleMs,
    motion.leftArmDeg,
    motion.legStepY,
    motion.legStrideDeg,
    motion.patrolDistanceX,
    motion.pulseScale,
    motion.restOffsetY,
    motion.rightWandDeg,
    motion.swayX,
    motion.tiltDeg,
    reducedMotion,
    rightLegDeg,
    rightLegY,
    rightWandDeg,
    rightWandLiftY,
    torsoScale,
    torsoX,
    torsoY,
    zzzFloatY,
  ]);

  const bodyRootStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: torsoX.get() },
      { translateY: torsoY.get() },
      { scaleX: facingScaleX.get() * torsoScale.get() },
      { scaleY: torsoScale.get() },
      { rotate: `${bodyRollDeg.get()}deg` },
    ],
  }));

  const capeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -24 },
      { translateY: 30 },
      { rotate: `${capeRotDeg.get()}deg` },
      { translateX: 24 },
      { translateY: -30 },
    ],
  }));

  const leftLegStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: leftLegY.get() },
      { translateX: -17 },
      { translateY: 60 },
      { rotate: `${leftLegDeg.get()}deg` },
      { translateX: 17 },
      { translateY: -60 },
    ],
  }));

  const rightLegStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: rightLegY.get() },
      { translateX: 17 },
      { translateY: 60 },
      { rotate: `${rightLegDeg.get()}deg` },
      { translateX: -17 },
      { translateY: -60 },
    ],
  }));

  const leftArmStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -30 },
      { translateY: 36 },
      { rotate: `${leftArmDeg.get()}deg` },
      { translateX: 30 },
      { translateY: -36 },
    ],
  }));

  const rightWandStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: rightWandLiftY.get() },
      { translateX: 30 },
      { translateY: 36 },
      { rotate: `${rightWandDeg.get()}deg` },
      { translateX: -30 },
      { translateY: -36 },
    ],
  }));

  const headStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: headBobY.get() },
      { translateY: 28 },
      { rotate: `${headTiltDeg.get()}deg` },
      { translateY: -28 },
    ],
  }));

  const zzzStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: zzzFloatY.get() }],
  }));

  const scaleFactor = size / 232;
  const wandFlare =
    motion.wandFlare || activeMove === 'wand_tornado' || Boolean(activeSpell);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={[
          styles.stage232,
          { transform: [{ scale: scaleFactor }] },
        ]}>
        {/* Ground Shadow & Ambient Aura */}
        <View style={styles.layer} pointerEvents="none">
          <Svg width={232} height={232} viewBox="0 0 232 232">
            <Defs>
              <RadialGradient id="auraGradArt" cx="50%" cy="48%" r="50%">
                <Stop offset="0%" stopColor={auraColor} stopOpacity="0.4" />
                <Stop offset="100%" stopColor={auraColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={116} cy={120} r={96} fill="url(#auraGradArt)" />
            <Ellipse
              cx={116}
              cy={208}
              rx={emotion === 'sleeping' ? 68 : 44}
              ry={emotion === 'sleeping' ? 11 : 9}
              fill="#050210"
              opacity={0.65}
            />
          </Svg>
        </View>

        {/* Floating Zzz while lying down sleeping */}
        {emotion === 'sleeping' && (
          <Animated.View style={[styles.zzzBadge, zzzStyle]} pointerEvents="none">
            <Text style={styles.zzzText}>Zzz...</Text>
          </Animated.View>
        )}

        {/* Articulated Body Group */}
        <Animated.View style={[styles.layer, bodyRootStyle]}>
          <Animated.View style={[styles.layer, capeStyle]}>
            <CapePart palette={palette} outfit={wearables.outfit} />
          </Animated.View>

          <Animated.View style={[styles.layer, leftLegStyle]}>
            <LegPart side="left" palette={palette} />
          </Animated.View>
          <Animated.View style={[styles.layer, rightLegStyle]}>
            <LegPart side="right" palette={palette} />
          </Animated.View>

          <View style={styles.layer}>
            <TorsoPart palette={palette} outfit={wearables.outfit} />
          </View>

          <Animated.View style={[styles.layer, leftArmStyle]}>
            <LeftArmPart palette={palette} />
          </Animated.View>

          <Animated.View style={[styles.layer, rightWandStyle]}>
            <RightWandArmPart
              palette={palette}
              wandId={wearables.wand}
              flare={wandFlare}
            />
          </Animated.View>

          <Animated.View style={[styles.layer, headStyle]}>
            <HeadPart
              palette={palette}
              emotion={emotion}
              wearables={wearables}
              blinking={blinking}
            />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage232: {
    width: 232,
    height: 232,
    position: 'relative',
  },
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 232,
    height: 232,
  },
  zzzBadge: {
    position: 'absolute',
    top: 46,
    right: 34,
    zIndex: 10,
  },
  zzzText: {
    color: '#93C5FD',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
