import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';

import {
  classifyCharacterGesture,
  classifyTouchIntensity,
} from '@/engine/touch-classifier';
import type { CharacterGesture, TouchIntensity } from '@/types/slyro';
import { ArticulatedSlyro } from './articulated-slyro';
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
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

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

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startMs: 0,
    peakVelocity: 0,
    lastMoveX: 0,
    lastMoveY: 0,
    lastMoveMs: 0,
    recentTaps: [] as number[],
  });

  const touchCallbackRef = useRef(onTouchDetected);
  touchCallbackRef.current = onTouchDetected;

  const gestureCallbackRef = useRef(onGestureDetected);
  gestureCallbackRef.current = onGestureDetected;

  const snapCallbackRef = useRef(onSnapshotCaptured);
  snapCallbackRef.current = onSnapshotCaptured;

  useEffect(() => {
    if (photoTriggerId <= 0) return;
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const uri = canvas.toDataURL('image/png');
        snapCallbackRef.current?.(uri);
      } catch {
        // Ignore cross-origin or canvas snapshot errors
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [photoTriggerId]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || typeof window === 'undefined') return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const canvas = renderer.domElement;
    canvasRef.current = canvas;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    container.innerHTML = '';
    container.appendChild(canvas);

    const controller = createSlyro3DController(stateRef.current);
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Gently spring orbit back toward center when user lets go
      if (!dragRef.current.active) {
        stateRef.current.orbitYaw *= 0.94;
        stateRef.current.orbitPitch *= 0.94;
      }

      controller.update(dt, stateRef.current);
      renderer?.render(controller.scene, controller.camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      const now = Date.now();
      dragRef.current.active = true;
      dragRef.current.startX = e.clientX;
      dragRef.current.startY = e.clientY;
      dragRef.current.startMs = now;
      dragRef.current.lastMoveX = e.clientX;
      dragRef.current.lastMoveY = e.clientY;
      dragRef.current.lastMoveMs = now;
      dragRef.current.peakVelocity = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const now = Date.now();
      const dx = e.clientX - dragRef.current.lastMoveX;
      const dy = e.clientY - dragRef.current.lastMoveY;
      const dtMs = Math.max(8, now - dragRef.current.lastMoveMs);
      const velocity = (Math.hypot(dx, dy) / dtMs) * 1000;
      if (velocity > dragRef.current.peakVelocity) {
        dragRef.current.peakVelocity = velocity;
      }
      dragRef.current.lastMoveX = e.clientX;
      dragRef.current.lastMoveY = e.clientY;
      dragRef.current.lastMoveMs = now;

      const totalDrag = Math.hypot(
        e.clientX - dragRef.current.startX,
        e.clientY - dragRef.current.startY
      );
      if (totalDrag < 10) return;

      stateRef.current.orbitYaw = Math.max(
        -1.5,
        Math.min(1.5, stateRef.current.orbitYaw + dx * 0.015)
      );
      stateRef.current.orbitPitch = Math.max(
        -0.6,
        Math.min(0.6, stateRef.current.orbitPitch + dy * 0.012)
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      canvas.style.cursor = 'grab';
      const now = Date.now();
      const durationMs = Math.max(20, now - dragRef.current.startMs);
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const distancePx = Math.hypot(dx, dy);
      dragRef.current.recentTaps = dragRef.current.recentTaps
        .filter((ts) => now - ts < 900)
        .concat(now);

      const gesture = classifyCharacterGesture({
        dx,
        dy,
        durationMs,
        peakVelocity: dragRef.current.peakVelocity,
        distancePx,
        recentTapCount: dragRef.current.recentTaps.length,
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

      if (gestureCallbackRef.current) {
        gestureCallbackRef.current(gesture);
      } else {
        const intensity = classifyTouchIntensity({
          durationMs,
          peakVelocity: dragRef.current.peakVelocity,
          distancePx,
          recentTapCount: dragRef.current.recentTaps.length,
        });
        touchCallbackRef.current?.(intensity);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      controller.dispose();
      renderer?.dispose();
    };
  }, [size]);

  if (webglUnavailable) {
    return (
      <ArticulatedSlyro
        emotion={emotion}
        appearance={appearance}
        wearables={wearables}
        festival={festival}
        activeSpell={activeSpell}
        activeMove={activeMove}
        size={size}
      />
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <div
        ref={hostRef}
        style={{ width: size, height: size, position: 'relative' }}
      />
      {emotion === 'sleeping' && (
        <View style={styles.zzzOverlay} pointerEvents="none">
          <Text style={styles.zzzText}>Zzz...</Text>
        </View>
      )}
    </View>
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
