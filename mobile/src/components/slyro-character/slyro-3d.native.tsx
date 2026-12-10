import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import * as THREE from 'three';

import {
  classifyCharacterGesture,
  classifyTouchIntensity,
} from '@/engine/touch-classifier';
import type { CharacterGesture, TouchIntensity } from '@/types/slyro';
import { createSlyro3DController, type Slyro3DRenderState } from './slyro-3d-scene';
import type { CharacterRendererProps } from './types';

export interface Slyro3DProps extends CharacterRendererProps {
  onTouchDetected?: (intensity: TouchIntensity) => void;
  onGestureDetected?: (gesture: CharacterGesture) => void;
  onSnapshotCaptured?: (dataUri: string) => void;
}

export function Slyro3D({
  emotion,
  appearance,
  wearables,
  festival,
  activeSpell,
  activeMove = 'none',
  moveTriggerId = 0,
  photoTriggerId = 0,
  weatherParticles = 'none',
  thermalFeeling = 'comfortable',
  heartColorHex = '#38BDF8',
  heartBpm = 64,
  size = 240,
  onTouchDetected,
  onGestureDetected,
  onSnapshotCaptured,
}: Slyro3DProps) {
  const glViewRef = useRef<GLView>(null);
  const stateRef = useRef<Slyro3DRenderState>({
    emotion,
    appearance,
    wearables,
    festival,
    activeSpell,
    activeMove,
    moveTriggerId,
    photoTriggerId,
    weatherParticles,
    thermalFeeling,
    heartColorHex,
    heartBpm,
    orbitYaw: 0,
    orbitPitch: 0,
  });

  stateRef.current.emotion = emotion;
  stateRef.current.appearance = appearance;
  stateRef.current.wearables = wearables;
  stateRef.current.festival = festival;
  stateRef.current.activeSpell = activeSpell;
  stateRef.current.activeMove = activeMove;
  stateRef.current.moveTriggerId = moveTriggerId;
  stateRef.current.photoTriggerId = photoTriggerId;
  stateRef.current.weatherParticles = weatherParticles;
  stateRef.current.thermalFeeling = thermalFeeling;
  stateRef.current.heartColorHex = heartColorHex;
  stateRef.current.heartBpm = heartBpm;

  useEffect(() => {
    if (photoTriggerId <= 0) return;
    const timer = setTimeout(async () => {
      try {
        const snap = await glViewRef.current?.takeSnapshotAsync();
        if (snap?.uri) onSnapshotCaptured?.(String(snap.uri));
      } catch {
        // Ignore snapshot error if GLView unmounted
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [onSnapshotCaptured, photoTriggerId]);

  const isDraggingRef = useRef(false);
  const recentTapsRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleTouchCommit = (
    dx: number,
    dy: number,
    durationMs: number,
    peakVelocity: number
  ) => {
    isDraggingRef.current = false;
    const distancePx = Math.hypot(dx, dy);
    const now = Date.now();
    recentTapsRef.current = recentTapsRef.current
      .filter((ts) => now - ts < 900)
      .concat(now);

    const gesture = classifyCharacterGesture({
      dx,
      dy,
      durationMs,
      peakVelocity,
      distancePx,
      recentTapCount: recentTapsRef.current.length,
    });

    if (
      gesture === 'swipe_up' ||
      gesture === 'swipe_left' ||
      gesture === 'swipe_right' ||
      gesture === 'swipe_down'
    ) {
      stateRef.current.orbitYaw = 0;
      stateRef.current.orbitPitch = 0;
    }

    void Haptics.impactAsync(
      gesture === 'poke_hard'
        ? Haptics.ImpactFeedbackStyle.Heavy
        : gesture.startsWith('swipe_')
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
    );

    if (onGestureDetected) {
      onGestureDetected(gesture);
      return;
    }

    const intensity = classifyTouchIntensity({
      durationMs,
      peakVelocity,
      distancePx,
      recentTapCount: recentTapsRef.current.length,
    });
    onTouchDetected?.(intensity);
  };

  const updateOrbit = (dx: number, dy: number) => {
    isDraggingRef.current = true;
    stateRef.current.orbitYaw = Math.max(-1.5, Math.min(1.5, dx * 0.015));
    stateRef.current.orbitPitch = Math.max(-0.6, Math.min(0.6, dy * 0.012));
  };

  const panStartMs = useRef(0);

  const pan = Gesture.Pan()
    .onBegin(() => {
      panStartMs.current = Date.now();
    })
    .onUpdate((e) => {
      scheduleOnRN(updateOrbit, e.translationX, e.translationY);
    })
    .onEnd((e) => {
      const durationMs = Math.max(20, Date.now() - panStartMs.current);
      const speed = Math.hypot(e.velocityX, e.velocityY);
      scheduleOnRN(
        handleTouchCommit,
        e.translationX,
        e.translationY,
        durationMs,
        speed
      );
    });

  const tap = Gesture.Tap().onEnd(() => {
    scheduleOnRN(handleTouchCommit, 0, 0, 90, 120);
  });

  const composed = Gesture.Race(pan, tap);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const renderer = new THREE.WebGLRenderer({
      canvas: {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        style: {},
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        clientHeight: gl.drawingBufferHeight,
      } as unknown as HTMLCanvasElement,
      context: gl,
    });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const controller = createSlyro3DController(stateRef.current);
    let lastTime = Date.now();

    const renderLoop = () => {
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!isDraggingRef.current) {
        stateRef.current.orbitYaw *= 0.94;
        stateRef.current.orbitPitch *= 0.94;
      }

      controller.update(dt, stateRef.current);
      renderer.render(controller.scene, controller.camera);
      gl.endFrameEXP();
      rafRef.current = requestAnimationFrame(renderLoop);
    };

    rafRef.current = requestAnimationFrame(renderLoop);
  };

  return (
    <GestureDetector gesture={composed}>
      <View style={[styles.container, { width: size, height: size }]}>
        <GLView ref={glViewRef} style={{ width: size, height: size }} onContextCreate={onContextCreate} />
        {emotion === 'sleeping' && (
          <View style={styles.zzzOverlay} pointerEvents="none">
            <Text style={styles.zzzText}>Zzz...</Text>
          </View>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  zzzOverlay: {
    position: 'absolute',
    top: 18,
    right: 22,
  },
  zzzText: {
    color: '#93C5FD',
    fontSize: 17,
    fontWeight: '800',
  },
});
