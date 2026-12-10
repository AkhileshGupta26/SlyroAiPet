import React from 'react';

import type { CharacterGesture, TouchIntensity } from '@/types/slyro';
import { ArticulatedSlyro } from './articulated-slyro';
import type { CharacterRendererProps } from './types';

export interface Slyro3DProps extends CharacterRendererProps {
  onTouchDetected?: (intensity: TouchIntensity) => void;
  onGestureDetected?: (gesture: CharacterGesture) => void;
  onSnapshotCaptured?: (dataUri: string) => void;
}

export function Slyro3D(props: Slyro3DProps) {
  return <ArticulatedSlyro {...props} />;
}
