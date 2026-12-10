import * as THREE from 'three';

import type {
  CompanionProfile,
  EquippedWearables,
  FestivalTheme,
  SlyroEmotion,
  SpecialMove,
  ThermalFeeling,
} from '@/types/slyro';
import { SPELL_VISUALS } from '@/engine/wearables';

export interface Slyro3DRenderState {
  emotion: SlyroEmotion;
  appearance: CompanionProfile['appearance'];
  wearables: EquippedWearables;
  festival: FestivalTheme;
  activeSpell: string | null;
  activeMove: SpecialMove;
  moveTriggerId: number;
  photoTriggerId: number;
  weatherParticles: 'none' | 'rain' | 'snow' | 'storm' | 'heat';
  thermalFeeling: ThermalFeeling;
  heartColorHex: string;
  heartBpm: number;
  orbitYaw: number;
  orbitPitch: number;
}

const APPEARANCE_COLORS: Record<
  CompanionProfile['appearance'],
  { body: number; accent: number; cape: number; eye: number }
> = {
  nebula_purple: {
    body: 0x3b2278,
    accent: 0x38bdf8,
    cape: 0xdc2626,
    eye: 0x4ade80,
  },
  electric_azure: {
    body: 0x26487a,
    accent: 0x22d3ee,
    cape: 0xe11d48,
    eye: 0x38bdf8,
  },
  starlight_violet: {
    body: 0x5b21b6,
    accent: 0xc084fc,
    cape: 0xdb2777,
    eye: 0x22d3ee,
  },
};

function isDizzyState(emotion: SlyroEmotion): boolean {
  return emotion === 'dizzy';
}

function getEmotionEyeColor(emotion: SlyroEmotion, baseEye: number): number {
  switch (emotion) {
    case 'angry':
    case 'annoyed':
      return 0xfb7185;
    case 'love':
    case 'shy':
      return 0xf472b6;
    case 'celebrating':
    case 'casting_magic':
      return 0xfacc15;
    case 'sad':
    case 'bored':
      return 0x60a5fa;
    case 'dancing':
    case 'playing_music':
      return 0x4ade80;
    default:
      return baseEye;
  }
}

export interface Slyro3DController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (dtSeconds: number, state: Slyro3DRenderState) => void;
  dispose: () => void;
}

export function createSlyro3DController(
  initialState: Slyro3DRenderState
): Slyro3DController {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0.25, 4.35);
  camera.lookAt(0, -0.05, 0);

  // 3-Point Studio + Magic Rim Lighting
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x170e33, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(2.5, 3.8, 3.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
  rimLight.position.set(-2.8, 1.6, -2.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xa855f7, 0.9);
  fillLight.position.set(-2.5, -1.0, 2.0);
  scene.add(fillLight);

  // Materials
  const bodyMat = new THREE.MeshStandardMaterial({
    color: APPEARANCE_COLORS[initialState.appearance].body,
    roughness: 0.42,
    metalness: 0.14,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.85,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.3,
    metalness: 0.5,
  });
  const visorInnerMat = new THREE.MeshStandardMaterial({
    color: 0x05070e,
    roughness: 0.15,
    metalness: 0.25,
  });
  const visorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1020,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.34,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x4ade80,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xf472b6,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.8,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: APPEARANCE_COLORS[initialState.appearance].cape,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.45,
    metalness: 0.1,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.8,
  });
  const wandTipMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.0,
    roughness: 0.15,
    metalness: 0.2,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });
  const tearMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x60a5fa,
    emissiveIntensity: 1.8,
    transparent: true,
    opacity: 0.9,
  });

  // Ground Island Disc + Shadow
  const groundGroup = new THREE.Group();
  groundGroup.position.set(0, -1.04, 0);
  scene.add(groundGroup);

  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 32),
    new THREE.MeshBasicMaterial({
      color: 0x04020d,
      transparent: true,
      opacity: 0.55,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  groundGroup.add(shadowMesh);

  const islandRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.025, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.45,
    })
  );
  islandRing.rotation.x = Math.PI / 2;
  islandRing.position.y = -0.02;
  groundGroup.add(islandRing);

  // Root Character Pivot (handles walk patrol, sideways sleep, backflip, orbit)
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // Torso
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -0.34, 0);
  rootGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.24, 16, 28),
    bodyMat
  );
  torsoMesh.scale.set(1.05, 1, 0.92);
  torsoGroup.add(torsoMesh);

  // Beating 3D Crystal Heart Core on Chest (connected to User's Heart!)
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, -0.02, 0.31);
  torsoGroup.add(heartGroup);

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.08);
  heartShape.bezierCurveTo(0.09, -0.01, 0.11, 0.08, 0.05, 0.09);
  heartShape.bezierCurveTo(0.02, 0.095, 0, 0.065, 0, 0.045);
  heartShape.bezierCurveTo(0, 0.065, -0.02, 0.095, -0.05, 0.09);
  heartShape.bezierCurveTo(-0.11, 0.08, -0.09, -0.01, 0, -0.08);

  const heartMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 3,
    }),
    heartMat
  );
  heartGroup.add(heartMesh);

  const heartLight = new THREE.PointLight(0x38bdf8, 1.3, 2.2);
  heartLight.position.set(0, 0, 0.12);
  heartGroup.add(heartLight);

  // Builder Vest (optional outfit)
  const vestGroup = new THREE.Group();
  const vestBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.35, 0.36, 24),
    vestMat
  );
  vestBody.scale.set(1.04, 1, 0.94);
  vestGroup.add(vestBody);
  const vestStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.355, 0.06, 24),
    stripeMat
  );
  vestStripe.position.y = -0.05;
  vestStripe.scale.set(1.04, 1, 0.94);
  vestGroup.add(vestStripe);
  torsoGroup.add(vestGroup);

  // Skyline Raincoat (when outfit === 'rain_poncho')
  const raincoatGroup = new THREE.Group();
  const rainMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const rainCoatShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.42, 0.42, 24),
    rainMat
  );
  rainCoatShell.position.y = -0.02;
  rainCoatShell.scale.set(1.06, 1, 0.98);
  raincoatGroup.add(rainCoatShell);
  const rainHoodRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.045, 10, 26),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 })
  );
  rainHoodRim.rotation.x = Math.PI / 2;
  rainHoodRim.position.y = 0.2;
  raincoatGroup.add(rainHoodRim);
  torsoGroup.add(raincoatGroup);

  // Cozy Thermal Winter Scarf (when outfit === 'winter_scarf')
  const winterScarfGroup = new THREE.Group();
  const scarfRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.8 });
  const scarfCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 12, 28), scarfRedMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.22, 0.02);
  winterScarfGroup.add(scarfRing);
  const scarfTailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), scarfRedMat);
  scarfTailLeft.position.set(-0.14, 0.02, 0.32);
  scarfTailLeft.rotation.z = 0.18;
  winterScarfGroup.add(scarfTailLeft);
  const scarfTailRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.05), scarfCreamMat);
  scarfTailRight.position.set(0.12, 0.05, 0.32);
  scarfTailRight.rotation.z = -0.15;
  winterScarfGroup.add(scarfTailRight);
  torsoGroup.add(winterScarfGroup);

  // Flowing 3D Cape (pivoted behind shoulders)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.14, -0.25);
  torsoGroup.add(capePivot);

  const capeGeo = new THREE.PlaneGeometry(0.84, 0.72, 12, 8);
  const capeBasePositions = Float32Array.from(
    capeGeo.attributes.position.array as Float32Array
  );
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, -0.32, -0.1);
  capeMesh.rotation.x = 0.36;
  capePivot.add(capeMesh);

  // Neck Collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.055, 12, 28),
    capeMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.22, 0);
  torsoGroup.add(collar);

  // Left & Right Legs (pivoted at hips)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.16, -0.24, 0);
  torsoGroup.add(leftLegPivot);
  const leftLegMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.16, 12, 20),
    bodyMat
  );
  leftLegMesh.position.set(0, -0.18, 0);
  leftLegPivot.add(leftLegMesh);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.16, -0.24, 0);
  torsoGroup.add(rightLegPivot);
  const rightLegMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.16, 12, 20),
    bodyMat
  );
  rightLegMesh.position.set(0, -0.18, 0);
  rightLegPivot.add(rightLegMesh);

  // Left Arm (pivoted at left shoulder)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37, 0.12, 0);
  torsoGroup.add(leftArmPivot);
  const leftArmMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.19, 12, 20),
    bodyMat
  );
  leftArmMesh.position.set(-0.12, -0.08, 0);
  leftArmMesh.rotation.z = -0.65;
  leftArmPivot.add(leftArmMesh);

  // Right Arm + Magic Wand (pivoted at right shoulder)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37, 0.12, 0);
  torsoGroup.add(rightArmPivot);
  const rightArmMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.19, 12, 20),
    bodyMat
  );
  rightArmMesh.position.set(0.12, -0.08, 0);
  rightArmMesh.rotation.z = 0.65;
  rightArmPivot.add(rightArmMesh);

  // 3D Magic Wand gripped in right paw
  const wandGroup = new THREE.Group();
  wandGroup.position.set(0.24, -0.12, 0.08);
  wandGroup.rotation.z = -0.42;
  wandGroup.rotation.x = 0.25;
  rightArmPivot.add(wandGroup);

  const wandShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.03, 0.62, 14),
    seamMat
  );
  wandShaft.position.y = 0.28;
  wandGroup.add(wandShaft);

  const wandCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.095, 0),
    wandTipMat
  );
  wandCrystal.position.y = 0.64;
  wandGroup.add(wandCrystal);

  const wandHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.015, 8, 24),
    wandTipMat
  );
  wandHalo.position.y = 0.64;
  wandGroup.add(wandHalo);

  const wandLight = new THREE.PointLight(0x38bdf8, 1.4, 3.2);
  wandLight.position.y = 0.64;
  wandGroup.add(wandLight);

  // 3D Nebula Umbrella Utility (gripped in right paw and held overhead in rain/storm!)
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(0.22, -0.1, 0.08);
  rightArmPivot.add(umbrellaGroup);

  const umbShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 1.48, 12),
    seamMat
  );
  umbShaft.position.y = 0.72;
  umbrellaGroup.add(umbShaft);

  const umbHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.026, 10, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.4 })
  );
  umbHandle.rotation.z = Math.PI;
  umbHandle.position.set(-0.065, -0.02, 0);
  umbrellaGroup.add(umbHandle);

  const umbCanopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    clearcoat: 0.95,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const umbCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 0.42, 8, 1, true),
    umbCanopyMat
  );
  umbCanopy.position.y = 1.38;
  umbrellaGroup.add(umbCanopy);

  const umbRimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.022, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
    })
  );
  umbRimGlow.rotation.x = Math.PI / 2;
  umbRimGlow.position.y = 1.18;
  umbrellaGroup.add(umbRimGlow);

  const umbFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.8 })
  );
  umbFinial.position.y = 1.62;
  umbrellaGroup.add(umbFinial);

  // 3D Holo Camera Utility (held in front when utility === 'camera')
  const cameraGroup = new THREE.Group();
  cameraGroup.position.set(0.05, -0.02, 0.44);
  torsoGroup.add(cameraGroup);

  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.55 })
  );
  cameraGroup.add(camBody);

  const camGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.27, 0.19),
    new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.5 })
  );
  camGrip.position.set(-0.16, 0, 0.02);
  cameraGroup.add(camGrip);

  const camLensBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.115, 0.16, 24),
    seamMat
  );
  camLensBarrel.rotation.x = Math.PI / 2;
  camLensBarrel.position.set(0.03, -0.01, 0.12);
  cameraGroup.add(camLensBarrel);

  const camLensGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.03, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.6,
      roughness: 0.05,
      clearcoat: 1.0,
    })
  );
  camLensGlass.rotation.x = Math.PI / 2;
  camLensGlass.position.set(0.03, -0.01, 0.2);
  cameraGroup.add(camLensGlass);

  const camShutter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.5 })
  );
  camShutter.position.set(-0.12, 0.16, 0.02);
  cameraGroup.add(camShutter);

  const camFlashCubeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.4,
  });
  const camFlashCube = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), camFlashCubeMat);
  camFlashCube.position.set(0.13, 0.16, 0.05);
  cameraGroup.add(camFlashCube);

  const camFlashLight = new THREE.PointLight(0xffffff, 0, 5.5);
  camFlashLight.position.set(0.13, 0.16, 0.25);
  cameraGroup.add(camFlashLight);

  // 3D Cosmic Electric Guitar Utility (held across chest when utility === 'guitar')
  const guitarGroup = new THREE.Group();
  guitarGroup.position.set(0.04, -0.1, 0.36);
  guitarGroup.rotation.z = -0.45;
  torsoGroup.add(guitarGroup);

  const guitarBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xec4899,
    emissive: 0x831843,
    emissiveIntensity: 0.3,
    roughness: 0.2,
    metalness: 0.35,
    clearcoat: 0.9,
  });
  const guitarLower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.075, 24), guitarBodyMat);
  guitarLower.rotation.x = Math.PI / 2;
  guitarLower.position.set(0.14, -0.05, 0);
  guitarGroup.add(guitarLower);

  const guitarUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.075, 24), guitarBodyMat);
  guitarUpper.rotation.x = Math.PI / 2;
  guitarUpper.position.set(-0.04, 0.04, 0);
  guitarGroup.add(guitarUpper);

  const guitarNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.085, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.4 })
  );
  guitarNeck.position.set(-0.36, 0.04, 0.01);
  guitarGroup.add(guitarNeck);

  const guitarHeadstock = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.11, 0.045),
    guitarBodyMat
  );
  guitarHeadstock.position.set(-0.74, 0.05, 0.01);
  guitarGroup.add(guitarHeadstock);

  const guitarStrings = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.045, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.4 })
  );
  guitarStrings.position.set(-0.18, 0.04, 0.042);
  guitarGroup.add(guitarStrings);

  // Head Group (pivoted at neck)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.44, 0);
  torsoGroup.add(headGroup);

  // Rounded 3D Helmet
  const helmetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 40, 32),
    bodyMat
  );
  helmetMesh.scale.set(1.16, 0.96, 0.98);
  headGroup.add(helmetMesh);

  // Crown Metallic Seam Ridges
  [-0.2, 0.2].forEach((xPos) => {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.61, 0.022, 10, 32, Math.PI * 0.68),
      seamMat
    );
    seam.position.set(xPos, 0.02, 0);
    seam.rotation.y = Math.PI / 2;
    seam.rotation.z = 0.48;
    seam.scale.set(0.98, 0.96, 1);
    headGroup.add(seam);
  });

  // Side Ear-Pods (built into helmet)
  [-0.75, 0.75].forEach((xPos) => {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.14, 24),
      bodyMat
    );
    pod.rotation.z = Math.PI / 2;
    pod.position.set(xPos, -0.02, 0.02);
    headGroup.add(pod);

    const podRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.018, 10, 24),
      seamMat
    );
    podRing.rotation.y = Math.PI / 2;
    podRing.position.set(xPos + (xPos > 0 ? 0.072 : -0.072), -0.02, 0.02);
    headGroup.add(podRing);
  });

  // Visor Bezel + Curved Black Backing + Glossy Clearcoat Glass
  const visorBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.68, 32, 1, false, -0.82, 1.64),
    bezelMat
  );
  visorBezel.position.set(0, -0.02, 0.12);
  visorBezel.scale.set(1.06, 0.92, 0.95);
  headGroup.add(visorBezel);

  const visorBacking = new THREE.Mesh(
    new THREE.SphereGeometry(0.57, 32, 24, 0, Math.PI * 2, 0.65, 1.8),
    visorInnerMat
  );
  visorBacking.position.set(0, -0.02, 0.14);
  visorBacking.scale.set(1.04, 0.88, 0.96);
  headGroup.add(visorBacking);

  const visorGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.59, 32, 24, 0, Math.PI * 2, 0.62, 1.84),
    visorGlassMat
  );
  visorGlass.position.set(0, -0.02, 0.155);
  visorGlass.scale.set(1.04, 0.89, 0.97);
  headGroup.add(visorGlass);

  // 3D Emissive Visor Face (positioned cleanly inside glass front)
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, -0.02, 0.69);
  headGroup.add(faceGroup);

  const leftEyePill = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.072, 0.11, 8, 16),
    eyeMat
  );
  leftEyePill.position.set(-0.18, 0.03, 0);
  faceGroup.add(leftEyePill);

  const rightEyePill = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.072, 0.11, 8, 16),
    eyeMat
  );
  rightEyePill.position.set(0.18, 0.03, 0);
  faceGroup.add(rightEyePill);

  // Expressive Eye Pupils / Catchlights (track user's drag/gaze)
  const leftPupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    pupilMat
  );
  leftPupil.position.set(-0.17, 0.06, 0.055);
  faceGroup.add(leftPupil);

  const rightPupil = leftPupil.clone();
  rightPupil.position.set(0.19, 0.06, 0.055);
  faceGroup.add(rightPupil);

  // Expressive 3D Eyebrows (angry furrow, sad worry, curious arch)
  const leftBrow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.13, 6, 12),
    eyeMat
  );
  leftBrow.rotation.z = Math.PI / 2;
  leftBrow.position.set(-0.18, 0.18, 0.01);
  faceGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.13, 6, 12),
    eyeMat
  );
  rightBrow.rotation.z = Math.PI / 2;
  rightBrow.position.set(0.18, 0.18, 0.01);
  faceGroup.add(rightBrow);

  // 3D Heart Eyes for Love / Grateful
  const eyeHeartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const leftHeartEye = new THREE.Mesh(eyeHeartGeo, blushMat);
  leftHeartEye.scale.set(1.15, 1.15, 1);
  leftHeartEye.position.set(-0.18, 0.03, 0.02);
  faceGroup.add(leftHeartEye);

  const rightHeartEye = leftHeartEye.clone();
  rightHeartEye.position.x = 0.18;
  faceGroup.add(rightHeartEye);

  // Glistening 3D Tears for Sadness / Empathy
  const leftTear = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 12, 10),
    tearMat
  );
  leftTear.scale.set(0.85, 1.4, 0.85);
  leftTear.position.set(-0.22, -0.08, 0.03);
  faceGroup.add(leftTear);

  const rightTear = leftTear.clone();
  rightTear.position.x = 0.22;
  faceGroup.add(rightTear);

  // Expressive Mouths: Talk Dot + Curved Smile Arc + Sad Frown Arc
  const mouthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 12),
    eyeMat
  );
  mouthMesh.scale.set(1.3, 0.75, 0.5);
  mouthMesh.position.set(0, -0.15, 0);
  faceGroup.add(mouthMesh);

  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.022, 10, 20, Math.PI),
    eyeMat
  );
  smileArc.rotation.z = Math.PI;
  smileArc.position.set(0, -0.11, 0.01);
  faceGroup.add(smileArc);

  const frownArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.022, 10, 20, Math.PI),
    eyeMat
  );
  frownArc.position.set(0, -0.19, 0.01);
  faceGroup.add(frownArc);

  const blushLeft = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    blushMat
  );
  blushLeft.scale.set(1.4, 0.7, 0.4);
  blushLeft.position.set(-0.29, -0.08, -0.02);
  faceGroup.add(blushLeft);

  const blushRight = blushLeft.clone();
  blushRight.position.x = 0.29;
  faceGroup.add(blushRight);

  // 3D Cold Breath Mist Puffs & Hot Weather Sweat Drop
  const breathPuffGroup = new THREE.Group();
  breathPuffGroup.position.set(0, -0.14, 0.08);
  const breathPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const puffMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.55,
      roughness: 0.9,
    });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.038 + i * 0.012, 10, 10), puffMat);
    breathPuffGroup.add(puff);
    breathPuffs.push(puff);
  }
  faceGroup.add(breathPuffGroup);

  const sweatDrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 10),
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.9,
      clearcoat: 1.0,
    })
  );
  sweatDrop.scale.set(0.85, 1.45, 0.85);
  sweatDrop.position.set(0.32, 0.14, 0.04);
  faceGroup.add(sweatDrop);

  // 3D Solar Cyber Shades (when outfit === 'summer_cool')
  const summerShadesGroup = new THREE.Group();
  summerShadesGroup.position.set(0, 0.03, 0.055);
  const shadesLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.7,
    clearcoat: 1.0,
  });
  const shadesRimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
  });
  const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.03), shadesLensMat);
  leftLens.position.set(-0.18, 0, 0);
  const rightLens = leftLens.clone();
  rightLens.position.x = 0.18;
  const shadesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.035), shadesRimMat);
  shadesBridge.position.set(0, 0.06, 0);
  summerShadesGroup.add(leftLens, rightLens, shadesBridge);
  faceGroup.add(summerShadesGroup);

  // 3D Headphones Group (wearables.headphones)
  const headphonesGroup = new THREE.Group();
  headGroup.add(headphonesGroup);

  const hpMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.6,
  });
  const hpBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.045, 12, 36, Math.PI),
    hpMat
  );
  hpBand.position.set(0, 0.04, 0);
  headphonesGroup.add(hpBand);

  [-0.79, 0.79].forEach((xPos) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.13, 24),
      hpMat
    );
    cup.rotation.z = Math.PI / 2;
    cup.position.set(xPos, -0.02, 0.02);
    headphonesGroup.add(cup);
  });

  const catEarLeft = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.22, 16),
    hpMat
  );
  catEarLeft.position.set(-0.46, 0.66, 0.02);
  catEarLeft.rotation.z = 0.45;
  headphonesGroup.add(catEarLeft);

  const catEarRight = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.22, 16),
    hpMat
  );
  catEarRight.position.set(0.46, 0.66, 0.02);
  catEarRight.rotation.z = -0.45;
  headphonesGroup.add(catEarRight);

  // 3D Hats Groups (wearables.hat)
  const hatsRoot = new THREE.Group();
  hatsRoot.position.set(0, 0.56, 0);
  headGroup.add(hatsRoot);

  // 1. Wizard Hat
  const wizardHat = new THREE.Group();
  wizardHat.rotation.z = 0.12;
  const wizMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.45 });
  const wizBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.05, 32), wizMat);
  const wizCone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.72, 32), wizMat);
  wizCone.position.y = 0.36;
  const wizBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.09, 32),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.7 })
  );
  wizBand.position.y = 0.08;
  wizardHat.add(wizBrim, wizCone, wizBand);
  hatsRoot.add(wizardHat);

  // 2. Creator Hard Hat (from reference image 2!)
  const hardHat = new THREE.Group();
  hardHat.rotation.z = 0.14;
  hardHat.position.set(-0.04, -0.02, 0.02);
  const hhMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    clearcoat: 0.9,
  });
  const hhDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hhMat
  );
  const hhBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.04, 28), hhMat);
  hhBrim.scale.set(1, 1, 1.15);
  hhBrim.position.z = 0.08;
  const hhRidge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.52), hhMat);
  hhRidge.position.y = 0.46;
  hardHat.add(hhDome, hhBrim, hhRidge);
  hatsRoot.add(hardHat);

  // 3. Cozy Beanie
  const beanieHat = new THREE.Group();
  const beanieMat = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.75 });
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    beanieMat
  );
  const beanieRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.08, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.8 })
  );
  beanieRim.rotation.x = Math.PI / 2;
  const pomPom = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.7 })
  );
  pomPom.position.y = 0.58;
  beanieHat.add(beanieDome, beanieRim, pomPom);
  hatsRoot.add(beanieHat);

  // 4. Birthday Crown
  const crownHat = new THREE.Group();
  crownHat.rotation.z = 0.1;
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    metalness: 0.75,
    roughness: 0.2,
  });
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.18, 24), crownMat);
  crownRing.position.y = 0.1;
  crownHat.add(crownRing);
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 12), crownMat);
    spike.position.set(Math.cos(angle) * 0.32, 0.26, Math.sin(angle) * 0.32);
    crownHat.add(spike);
  }
  hatsRoot.add(crownHat);

  // 5. Solar Straw Sun Hat (for hot sunny days)
  const sunHat = new THREE.Group();
  sunHat.rotation.z = -0.06;
  const sunMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.65 });
  const sunBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.85, 0.04, 32), sunMat);
  const sunCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 28), sunMat);
  sunCrown.position.y = 0.15;
  const sunRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.07, 28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.35 })
  );
  sunRibbon.position.y = 0.06;
  sunHat.add(sunBrim, sunCrown, sunRibbon);
  hatsRoot.add(sunHat);

  // Live 3D Weather Particles (Rain streaks, Snowflakes, Golden Heat sparkles)
  const weatherFxGroup = new THREE.Group();
  scene.add(weatherFxGroup);
  const weatherDrops: Array<{ mesh: THREE.Mesh; speed: number; phase: number; laneX: number; laneZ: number }> = [];
  for (let i = 0; i < 32; i += 1) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat);
    const laneX = ((i * 37) % 34) / 10 - 1.7;
    const laneZ = (((i * 23) % 24) / 10) - 1.2;
    mesh.position.set(laneX, 2.0 - (i % 8) * 0.4, laneZ);
    weatherFxGroup.add(mesh);
    weatherDrops.push({
      mesh,
      speed: 2.4 + (i % 5) * 0.45,
      phase: i * 0.55,
      laneX,
      laneZ,
    });
  }

  // Orbiting 3D Magic Particle Orbs
  const particlesGroup = new THREE.Group();
  scene.add(particlesGroup);
  const particleOrbs: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i += 1) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.0,
      })
    );
    particlesGroup.add(orb);
    particleOrbs.push(orb);
  }

  let elapsed = 0;
  let lastMoveTriggerId = initialState.moveTriggerId;
  let activeOneShotMove: SpecialMove = 'none';
  let oneShotElapsed = 0;
  let lastPhotoTriggerId = initialState.photoTriggerId;
  let photoFlashTimer = 0;

  const update = (dtSeconds: number, state: Slyro3DRenderState) => {
    const dt = Math.min(dtSeconds, 0.05);
    elapsed += dt;

    if (state.moveTriggerId !== lastMoveTriggerId) {
      lastMoveTriggerId = state.moveTriggerId;
      if (
        state.activeMove === 'backflip' ||
        state.activeMove === 'spin_jump' ||
        state.activeMove === 'spiral_flip_left' ||
        state.activeMove === 'spiral_flip_right' ||
        state.activeMove === 'micro_duck'
      ) {
        activeOneShotMove = state.activeMove;
        oneShotElapsed = 0;
      } else {
        activeOneShotMove = 'none';
      }
    }
    if (activeOneShotMove !== 'none') {
      oneShotElapsed += dt;
      const maxDur =
        activeOneShotMove === 'spiral_flip_left' || activeOneShotMove === 'spiral_flip_right'
          ? 1.1
          : activeOneShotMove === 'backflip'
            ? 1.05
            : 0.95;
      if (oneShotElapsed >= maxDur) {
        activeOneShotMove = 'none';
      }
    }

    if (state.photoTriggerId !== lastPhotoTriggerId) {
      lastPhotoTriggerId = state.photoTriggerId;
      photoFlashTimer = 0.55;
    }
    if (photoFlashTimer > 0) {
      photoFlashTimer = Math.max(0, photoFlashTimer - dt);
    }

    // 1. Update dynamic colors, wearables & active utility visibility
    const pal = APPEARANCE_COLORS[state.appearance];
    bodyMat.color.setHex(pal.body);
    capeMat.color.setHex(
      state.wearables.outfit === 'starlight_cloak' ? 0x6366f1 : pal.cape
    );

    const eyeHex = getEmotionEyeColor(state.emotion, pal.eye);
    eyeMat.color.setHex(eyeHex);
    eyeMat.emissive.setHex(eyeHex);

    capePivot.visible =
      state.wearables.outfit !== 'builder_vest' &&
      state.wearables.outfit !== 'rain_poncho' &&
      state.wearables.outfit !== 'winter_scarf';
    vestGroup.visible = state.wearables.outfit === 'builder_vest';
    raincoatGroup.visible = state.wearables.outfit === 'rain_poncho';
    winterScarfGroup.visible = state.wearables.outfit === 'winter_scarf';
    summerShadesGroup.visible = state.wearables.outfit === 'summer_cool';

    const activeUtility = state.wearables.utility ?? 'wand';
    wandGroup.visible = activeUtility === 'wand';
    cameraGroup.visible = activeUtility === 'camera' || photoFlashTimer > 0;
    guitarGroup.visible = activeUtility === 'guitar';
    umbrellaGroup.visible = activeUtility === 'umbrella';

    headphonesGroup.visible = Boolean(state.wearables.headphones);
    const isCatEar = state.wearables.headphones === 'cat_ear_phones';
    hpMat.color.setHex(isCatEar ? 0xc084fc : 0x22d3ee);
    hpMat.emissive.setHex(isCatEar ? 0xc084fc : 0x22d3ee);
    const hpBeat =
      state.emotion === 'dancing' ||
      state.emotion === 'playing_music' ||
      activeUtility === 'guitar'
        ? 0.9 + Math.abs(Math.sin(elapsed * 8.5)) * 1.4
        : 0.65;
    hpMat.emissiveIntensity = hpBeat;
    catEarLeft.visible = isCatEar;
    catEarRight.visible = isCatEar;

    wizardHat.visible = state.wearables.hat === 'wizard_hat';
    hardHat.visible = state.wearables.hat === 'builder_hardhat';
    beanieHat.visible = state.wearables.hat === 'beanie_hat';
    crownHat.visible = state.wearables.hat === 'birthday_crown';
    sunHat.visible = state.wearables.hat === 'sun_hat';
    hatsRoot.position.y = 0.56 + Math.sin(elapsed * 4) * 0.008;

    // Weather-driven studio rim & key light temperature
    const isColdAir =
      state.thermalFeeling === 'freezing' ||
      state.thermalFeeling === 'cold' ||
      state.weatherParticles === 'snow';
    const isHotAir = state.thermalFeeling === 'hot' || state.weatherParticles === 'heat';
    const isStormy = state.weatherParticles === 'storm';
    if (isStormy && Math.sin(elapsed * 19) > 0.96) {
      rimLight.color.setHex(0xe0f2fe);
      rimLight.intensity = 4.5;
    } else if (isColdAir) {
      rimLight.color.setHex(0x7dd3fc);
      rimLight.intensity = 2.5;
      keyLight.color.setHex(0xe0f2fe);
    } else if (isHotAir) {
      rimLight.color.setHex(0xfbbf24);
      rimLight.intensity = 2.4;
      keyLight.color.setHex(0xfffbeb);
    } else {
      rimLight.color.setHex(0x38bdf8);
      rimLight.intensity = 2.2;
      keyLight.color.setHex(0xffffff);
    }

    const wandColor =
      state.wearables.wand === 'holi_prism_wand'
        ? 0xec4899
        : state.wearables.wand === 'diwali_diya_wand'
          ? 0xf59e0b
          : 0x38bdf8;
    wandTipMat.color.setHex(wandColor);
    wandTipMat.emissive.setHex(wandColor);
    wandLight.color.setHex(wandColor);

    // 2. Beating 3D Chest Heart synced to User's Heartbeat BPM & Emotion Color
    const bpm = Math.max(45, state.heartBpm || 64);
    const beatPhase = (elapsed * (bpm / 60)) % 1;
    // Realistic double lub-dub systolic pulse
    const lub = Math.exp(-Math.pow((beatPhase - 0.12) / 0.055, 2));
    const dub = Math.exp(-Math.pow((beatPhase - 0.28) / 0.065, 2)) * 0.72;
    const pulse = 1 + (lub + dub) * 0.28;
    heartGroup.scale.set(pulse, pulse, pulse);
    heartMat.color.set(state.heartColorHex || '#38BDF8');
    heartMat.emissive.set(state.heartColorHex || '#38BDF8');
    heartMat.emissiveIntensity = 1.4 + (lub + dub) * 1.8;
    heartLight.color.set(state.heartColorHex || '#38BDF8');
    heartLight.intensity = 0.9 + (lub + dub) * 1.6;

    // 3. Expressive 3D Facial Anatomy + Gaze Tracking + Tears + Heart Eyes
    const blinkCycle = elapsed % 3.6;
    const isBlinking =
      blinkCycle > 3.45 &&
      state.emotion !== 'sleeping' &&
      state.emotion !== 'dizzy';

    const isLove = state.emotion === 'love';
    const isSad = state.emotion === 'sad';
    const isAngry = state.emotion === 'angry' || state.emotion === 'annoyed';
    const isHappy =
      state.emotion === 'happy' ||
      state.emotion === 'excited' ||
      state.emotion === 'celebrating' ||
      state.emotion === 'dancing';
    const isTalking =
      state.emotion === 'talking' || state.emotion === 'playing_music';

    blushLeft.visible = state.emotion === 'shy' || isLove || isHappy;
    blushRight.visible = blushLeft.visible;

    leftHeartEye.visible = isLove;
    rightHeartEye.visible = isLove;
    leftEyePill.visible = !isLove;
    rightEyePill.visible = !isLove;

    leftTear.visible = isSad;
    rightTear.visible = isSad;
    if (isSad) {
      const dropPhase = (elapsed * 0.9) % 1;
      leftTear.position.y = -0.04 - dropPhase * 0.14;
      rightTear.position.y = -0.04 - ((dropPhase + 0.35) % 1) * 0.14;
    }

    breathPuffGroup.visible = isColdAir && state.emotion !== 'sleeping';
    if (breathPuffGroup.visible) {
      breathPuffs.forEach((puff, idx) => {
        const phase = (elapsed * 0.65 + idx * 0.32) % 1;
        puff.position.set(
          Math.sin(elapsed * 2 + idx) * 0.025,
          phase * 0.11,
          phase * 0.26
        );
        const s = 0.7 + phase * 0.9;
        puff.scale.set(s, s, s);
        (puff.material as THREE.MeshStandardMaterial).opacity = (1 - phase) * 0.65;
      });
    }

    sweatDrop.visible = isHotAir && state.emotion !== 'sleeping';
    if (sweatDrop.visible) {
      const sweatPhase = (elapsed * 0.75) % 1;
      sweatDrop.position.y = 0.16 - sweatPhase * 0.16;
    }

    // Pupils track pointer orbit subtly for lifelike eye contact
    const gazeX = THREE.MathUtils.clamp(state.orbitYaw * 0.04, -0.04, 0.04);
    const gazeY = THREE.MathUtils.clamp(-state.orbitPitch * 0.04, -0.03, 0.03);
    leftPupil.visible = !isLove && !isBlinking && state.emotion !== 'sleeping' && !isDizzyState(state.emotion);
    rightPupil.visible = leftPupil.visible;
    leftPupil.position.set(-0.18 + gazeX, 0.05 + gazeY, 0.058);
    rightPupil.position.set(0.18 + gazeX, 0.05 + gazeY, 0.058);

    // Eyebrows convey deep emotional nuance
    leftBrow.visible = state.emotion !== 'sleeping';
    rightBrow.visible = state.emotion !== 'sleeping';
    if (isAngry) {
      leftBrow.position.y = 0.14;
      rightBrow.position.y = 0.14;
      leftBrow.rotation.z = Math.PI / 2 - 0.38;
      rightBrow.rotation.z = Math.PI / 2 + 0.38;
    } else if (isSad || state.emotion === 'shy') {
      leftBrow.position.y = 0.17;
      rightBrow.position.y = 0.17;
      leftBrow.rotation.z = Math.PI / 2 + 0.32;
      rightBrow.rotation.z = Math.PI / 2 - 0.32;
    } else if (state.emotion === 'curious' || state.emotion === 'thinking') {
      leftBrow.position.y = 0.2;
      rightBrow.position.y = 0.16;
      leftBrow.rotation.z = Math.PI / 2 + 0.12;
      rightBrow.rotation.z = Math.PI / 2;
    } else {
      leftBrow.position.y = isHappy ? 0.2 : 0.18;
      rightBrow.position.y = isHappy ? 0.2 : 0.18;
      leftBrow.rotation.z = Math.PI / 2;
      rightBrow.rotation.z = Math.PI / 2;
    }

    // Mouth selection: curved smile, sad frown, or animated speech
    smileArc.visible = isHappy || isLove || state.emotion === 'shy';
    frownArc.visible = isSad || isAngry;
    mouthMesh.visible = !smileArc.visible && !frownArc.visible;

    if (state.emotion === 'sleeping') {
      leftEyePill.scale.set(1.2, 0.14, 1);
      rightEyePill.scale.set(1.2, 0.14, 1);
      leftEyePill.rotation.z = 0;
      rightEyePill.rotation.z = 0;
      mouthMesh.scale.set(0.55, 0.45, 0.5);
    } else if (isLove) {
      const heartPulse = 1.05 + (lub + dub) * 0.22;
      leftHeartEye.scale.set(heartPulse, heartPulse, 1);
      rightHeartEye.scale.set(heartPulse, heartPulse, 1);
    } else if (isAngry) {
      leftEyePill.scale.set(1.05, 0.72, 1);
      rightEyePill.scale.set(1.05, 0.72, 1);
      leftEyePill.rotation.z = -0.3;
      rightEyePill.rotation.z = 0.3;
    } else if (isSad) {
      leftEyePill.scale.set(1.0, isBlinking ? 0.16 : 0.85, 1);
      rightEyePill.scale.set(1.0, isBlinking ? 0.16 : 0.85, 1);
      leftEyePill.rotation.z = 0.22;
      rightEyePill.rotation.z = -0.22;
    } else if (isHappy) {
      leftEyePill.scale.set(1.15, isBlinking ? 0.18 : 0.65, 1);
      rightEyePill.scale.set(1.15, isBlinking ? 0.18 : 0.65, 1);
      leftEyePill.rotation.z = 0.12;
      rightEyePill.rotation.z = -0.12;
    } else if (state.emotion === 'dizzy') {
      leftEyePill.scale.set(1.1, 1.1, 1);
      rightEyePill.scale.set(0.7, 0.7, 1);
      leftEyePill.rotation.z = elapsed * 8;
      rightEyePill.rotation.z = -elapsed * 8;
      mouthMesh.scale.set(0.9, 0.9, 0.5);
    } else if (isTalking) {
      leftEyePill.scale.set(1, isBlinking ? 0.15 : 1, 1);
      rightEyePill.scale.set(1, isBlinking ? 0.15 : 1, 1);
      leftEyePill.rotation.z = 0;
      rightEyePill.rotation.z = 0;
      const mouthTalk = 0.65 + Math.abs(Math.sin(elapsed * 14)) * 0.85;
      mouthMesh.scale.set(1.25, mouthTalk, 0.5);
    } else {
      leftEyePill.scale.set(1, isBlinking ? 0.14 : 1, 1);
      rightEyePill.scale.set(1, isBlinking ? 0.14 : 1, 1);
      leftEyePill.rotation.z = 0;
      rightEyePill.rotation.z = 0;
      mouthMesh.scale.set(1.05, 0.55, 0.5);
    }

    // 3. 3D Cape Wave Deformation
    const capeWaveSpeed =
      state.emotion === 'dancing' || state.emotion === 'casting_magic' ? 8.5 : 3.2;
    const posAttr = capeGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i += 1) {
      const bx = capeBasePositions[i * 3];
      const by = capeBasePositions[i * 3 + 1];
      const factor = Math.max(0, 0.36 - by) * 0.22;
      const waveZ = Math.sin(elapsed * capeWaveSpeed + bx * 4.5 + by * 3.0) * factor;
      posAttr.setZ(i, waveZ);
    }
    posAttr.needsUpdate = true;
    capeGeo.computeVertexNormals();

    // 4. Full 3D Motion Choreography (Sideways Sleep, Walking, Dance, Special Moves!)
    // Smoothly reset defaults first
    let targetRootX = 0;
    let targetRootY = 0;
    let targetRootYaw = state.orbitYaw;
    let targetRootPitch = state.orbitPitch;
    let targetRootRoll = 0;

    if (activeOneShotMove === 'backflip') {
      const progress = Math.min(1, oneShotElapsed / 1.05);
      targetRootY = Math.sin(progress * Math.PI) * 0.85;
      targetRootPitch = state.orbitPitch - progress * Math.PI * 2;
      leftArmPivot.rotation.x = -1.25;
      rightArmPivot.rotation.x = -1.25;
      leftLegPivot.rotation.x = -0.65;
      rightLegPivot.rotation.x = -0.65;
      hatsRoot.rotation.x = Math.sin(progress * Math.PI) * -0.18;
    } else if (activeOneShotMove === 'spin_jump') {
      const progress = Math.min(1, oneShotElapsed / 0.95);
      targetRootY = Math.sin(progress * Math.PI) * 0.58;
      targetRootYaw = state.orbitYaw + progress * Math.PI * 2;
      leftArmPivot.rotation.z = 0.85;
      rightArmPivot.rotation.z = -0.85;
      leftLegPivot.rotation.x = Math.sin(progress * Math.PI * 2) * 0.4;
      rightLegPivot.rotation.x = -Math.sin(progress * Math.PI * 2) * 0.4;
    } else if (
      activeOneShotMove === 'spiral_flip_left' ||
      activeOneShotMove === 'spiral_flip_right'
    ) {
      const progress = Math.min(1, oneShotElapsed / 1.1);
      const dir = activeOneShotMove === 'spiral_flip_left' ? -1 : 1;
      targetRootY = Math.sin(progress * Math.PI) * 0.92;
      targetRootRoll = dir * progress * Math.PI * 2;
      targetRootYaw = state.orbitYaw + dir * progress * Math.PI * 2;
      leftArmPivot.rotation.z = 1.05;
      rightArmPivot.rotation.z = -1.05;
      leftLegPivot.rotation.x = -0.5;
      rightLegPivot.rotation.x = -0.5;
      hatsRoot.rotation.z = dir * Math.sin(progress * Math.PI) * 0.16;
    } else if (activeOneShotMove === 'micro_duck') {
      const progress = Math.min(1, oneShotElapsed / 0.95);
      if (progress < 0.45) {
        const duckPhase = Math.sin((progress / 0.45) * Math.PI);
        targetRootY = -0.34 * duckPhase;
        targetRootPitch = state.orbitPitch + 0.25 * duckPhase;
        leftLegPivot.rotation.x = -0.85 * duckPhase;
        rightLegPivot.rotation.x = -0.85 * duckPhase;
        leftArmPivot.rotation.z = 0.65 * duckPhase;
        rightArmPivot.rotation.z = -0.65 * duckPhase;
      } else {
        const hopPhase = Math.sin(((progress - 0.45) / 0.55) * Math.PI);
        targetRootY = 0.44 * hopPhase;
        targetRootYaw = state.orbitYaw + ((progress - 0.45) / 0.55) * Math.PI * 2;
        leftArmPivot.rotation.z = 1.1 * hopPhase;
        rightArmPivot.rotation.z = -1.1 * hopPhase;
      }
    } else if (photoFlashTimer > 0 || activeUtility === 'camera') {
      // Camera Utility Pose: holds camera up, aims, and flashes brightly on snap!
      const isClicking = photoFlashTimer > 0;
      targetRootY = isClicking ? 0.08 : Math.sin(elapsed * 2.2) * 0.04;
      targetRootYaw = state.orbitYaw + (isClicking ? 0 : Math.sin(elapsed * 1.4) * 0.14);
      cameraGroup.position.y = isClicking ? 0.22 : -0.02;
      cameraGroup.position.z = isClicking ? 0.52 : 0.44;
      leftArmPivot.rotation.x = isClicking ? -1.05 : -0.75;
      leftArmPivot.rotation.z = -0.35;
      rightArmPivot.rotation.x = isClicking ? -1.05 : -0.75;
      rightArmPivot.rotation.z = 0.35;
      const flashPulse = photoFlashTimer > 0.3 ? (photoFlashTimer - 0.3) * 16 : 0;
      camFlashLight.intensity = flashPulse;
      camFlashCubeMat.emissiveIntensity = 0.4 + flashPulse * 2;
      headGroup.rotation.z = isClicking ? -0.1 : Math.sin(elapsed * 1.5) * 0.08;
    } else if (activeUtility === 'guitar') {
      // Real 3D Guitar Performance: left hand frets neck, right hand strums strings!
      const strum = elapsed * 13;
      targetRootY = Math.abs(Math.sin(elapsed * 5)) * 0.09;
      targetRootYaw = state.orbitYaw + Math.sin(elapsed * 2.5) * 0.22;
      guitarGroup.rotation.z = -0.45 + Math.sin(elapsed * 5) * 0.06;
      leftArmPivot.rotation.x = -0.65;
      leftArmPivot.rotation.z = -0.15 + Math.sin(elapsed * 4) * 0.18;
      rightArmPivot.rotation.x = -0.75 + Math.sin(strum) * 0.36;
      rightArmPivot.rotation.z = 0.45 + Math.cos(strum) * 0.22;
      headGroup.rotation.x = Math.sin(elapsed * 6) * 0.12;
      headGroup.rotation.z = Math.cos(elapsed * 3) * 0.1;
      leftLegPivot.rotation.x = Math.sin(elapsed * 5) * 0.22;
      rightLegPivot.rotation.x = -Math.sin(elapsed * 5) * 0.22;
    } else if (state.activeMove === 'moonwalk') {
      const glide = Math.sin(elapsed * 2.2) * 0.72;
      targetRootX = glide;
      targetRootY = Math.abs(Math.sin(elapsed * 9)) * 0.06;
      targetRootYaw = state.orbitYaw + 0.85;
      leftLegPivot.rotation.x = Math.sin(elapsed * 9) * 0.65;
      rightLegPivot.rotation.x = -Math.sin(elapsed * 9) * 0.65;
      leftArmPivot.rotation.x = -Math.sin(elapsed * 9) * 0.55;
      rightArmPivot.rotation.x = Math.sin(elapsed * 9) * 0.55;
    } else if (state.emotion === 'sleeping') {
      // Genuine Sideways Lying-Down Sleep on the floor!
      targetRootY = -0.52 + Math.sin(elapsed * 1.4) * 0.025;
      targetRootRoll = 1.32;
      targetRootYaw = state.orbitYaw + 0.25;
      headGroup.rotation.z = -0.15;
      headGroup.rotation.x = 0.1;
      leftArmPivot.rotation.z = 0.3;
      leftArmPivot.rotation.x = 0.2;
      rightArmPivot.rotation.z = -0.3;
      rightArmPivot.rotation.x = 0.2;
      leftLegPivot.rotation.x = 0.25;
      rightLegPivot.rotation.x = -0.15;
    } else if (state.emotion === 'walking') {
      // Real 3D Walking Patrol with turn-around Y rotation!
      const patrol = Math.sin(elapsed * 1.6);
      const dir = Math.cos(elapsed * 1.6) >= 0 ? 1 : -1;
      targetRootX = patrol * 0.78;
      targetRootY = Math.abs(Math.sin(elapsed * 8.5)) * 0.11;
      targetRootYaw = state.orbitYaw + dir * 0.95;
      leftLegPivot.rotation.x = Math.sin(elapsed * 8.5) * 0.72;
      rightLegPivot.rotation.x = -Math.sin(elapsed * 8.5) * 0.72;
      leftArmPivot.rotation.x = -Math.sin(elapsed * 8.5) * 0.65;
      rightArmPivot.rotation.x = Math.sin(elapsed * 8.5) * 0.65;
      headGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.06;
    } else if (state.emotion === 'dancing' || state.emotion === 'playing_music' || state.emotion === 'celebrating') {
      const beat = elapsed * 8.5;
      targetRootX = Math.sin(beat * 0.5) * 0.26;
      targetRootY = Math.abs(Math.sin(beat)) * 0.22;
      targetRootYaw = state.orbitYaw + Math.sin(beat * 0.5) * 0.35;
      headGroup.rotation.z = Math.sin(beat) * 0.18;
      headGroup.rotation.x = Math.cos(beat * 2) * 0.08;
      leftArmPivot.rotation.z = 0.4 + Math.sin(beat) * 0.65;
      leftArmPivot.rotation.x = Math.cos(beat) * 0.45;
      rightArmPivot.rotation.z = -0.4 + Math.sin(beat) * 0.65;
      rightArmPivot.rotation.x = -Math.cos(beat) * 0.45;
      leftLegPivot.rotation.x = Math.sin(beat) * 0.55;
      rightLegPivot.rotation.x = -Math.sin(beat) * 0.55;
      leftLegPivot.rotation.z = Math.max(0, Math.sin(beat)) * 0.22;
      rightLegPivot.rotation.z = -Math.max(0, -Math.sin(beat)) * 0.22;
    } else if (state.emotion === 'casting_magic' || state.activeMove === 'wand_tornado') {
      targetRootY = 0.16 + Math.sin(elapsed * 4) * 0.07;
      targetRootYaw = state.orbitYaw - 0.18 + Math.sin(elapsed * 3) * 0.16;
      // Right hand actively weaves the wand in a 3D figure-8 circle!
      rightArmPivot.rotation.x = -0.85 + Math.cos(elapsed * 7.5) * 0.55;
      rightArmPivot.rotation.z = -0.55 + Math.sin(elapsed * 7.5) * 0.72;
      rightArmPivot.rotation.y = Math.sin(elapsed * 3.75) * 0.45;
      leftArmPivot.rotation.z = 0.45 + Math.sin(elapsed * 4) * 0.2;
      leftLegPivot.rotation.x = 0.15;
      rightLegPivot.rotation.x = -0.15;
    } else if (state.emotion === 'angry' || state.emotion === 'annoyed') {
      targetRootX = Math.sin(elapsed * 36) * 0.05;
      targetRootY = Math.abs(Math.sin(elapsed * 18)) * 0.06;
      headGroup.rotation.x = 0.12;
      leftArmPivot.rotation.z = 0.55;
      rightArmPivot.rotation.z = -0.55;
      leftLegPivot.rotation.x = Math.sin(elapsed * 18) * 0.25;
      rightLegPivot.rotation.x = -Math.sin(elapsed * 18) * 0.25;
    } else if (state.emotion === 'dizzy') {
      targetRootX = Math.sin(elapsed * 6) * 0.14;
      targetRootRoll = Math.sin(elapsed * 6) * 0.24;
      headGroup.rotation.z = Math.cos(elapsed * 7) * 0.28;
      leftArmPivot.rotation.z = 0.65;
      rightArmPivot.rotation.z = -0.65;
    } else {
      // Idle / Happy / Curious / Love / Talking / Sad + Thermal & Umbrella Choreography!
      const bobAmp = state.emotion === 'happy' || state.emotion === 'excited' ? 0.16 : 0.065;
      const bobSpeed = state.emotion === 'happy' || state.emotion === 'excited' ? 6.2 : 2.3;
      const shiverX = isColdAir ? Math.sin(elapsed * 32) * 0.018 : 0;
      targetRootX = shiverX;
      targetRootY = Math.sin(elapsed * bobSpeed) * bobAmp;
      headGroup.rotation.z =
        state.emotion === 'curious'
          ? 0.22
          : state.emotion === 'shy'
            ? -0.18
            : Math.sin(elapsed * 1.4) * 0.06;
      headGroup.rotation.x = state.emotion === 'sad' ? 0.22 : Math.sin(elapsed * 1.8) * 0.04;

      if (activeUtility === 'umbrella') {
        // Holds Nebula Umbrella high overhead and leans it slightly into rain wind!
        rightArmPivot.rotation.z = -1.18 + Math.sin(elapsed * 2.2) * 0.06;
        rightArmPivot.rotation.x = -0.35;
        rightArmPivot.rotation.y = 0;
        umbrellaGroup.rotation.z = 1.1 + Math.sin(elapsed * 2.4) * 0.05;
        umbrellaGroup.rotation.x = 0.22;
        leftArmPivot.rotation.z = isColdAir ? 0.38 : Math.sin(elapsed * bobSpeed) * 0.16;
        leftArmPivot.rotation.x = isColdAir ? -0.35 : 0;
      } else if (isColdAir) {
        // Arms cuddle slightly inward with cozy cold shiver
        umbrellaGroup.rotation.z = 0;
        umbrellaGroup.rotation.x = 0;
        leftArmPivot.rotation.z = 0.42;
        leftArmPivot.rotation.x = -0.45 + Math.sin(elapsed * 28) * 0.04;
        rightArmPivot.rotation.z = -0.42;
        rightArmPivot.rotation.x = -0.45 - Math.sin(elapsed * 28) * 0.04;
        rightArmPivot.rotation.y = 0;
      } else if (isHotAir) {
        // Left paw fans face lazily in warm weather!
        umbrellaGroup.rotation.z = 0;
        umbrellaGroup.rotation.x = 0;
        leftArmPivot.rotation.z = 1.05 + Math.sin(elapsed * 7.5) * 0.28;
        leftArmPivot.rotation.x = -0.45;
        rightArmPivot.rotation.z = -Math.sin(elapsed * bobSpeed) * 0.15;
        rightArmPivot.rotation.x = 0;
        rightArmPivot.rotation.y = 0;
      } else {
        umbrellaGroup.rotation.z = 0;
        umbrellaGroup.rotation.x = 0;
        leftArmPivot.rotation.z = Math.sin(elapsed * bobSpeed) * 0.18;
        leftArmPivot.rotation.x = 0;
        rightArmPivot.rotation.z = -Math.sin(elapsed * bobSpeed) * 0.18;
        rightArmPivot.rotation.x = 0;
        rightArmPivot.rotation.y = 0;
      }
      leftLegPivot.rotation.x = 0;
      rightLegPivot.rotation.x = 0;
      leftLegPivot.rotation.z = 0;
      rightLegPivot.rotation.z = 0;
    }

    rootGroup.position.x = THREE.MathUtils.lerp(rootGroup.position.x, targetRootX, 0.18);
    rootGroup.position.y = THREE.MathUtils.lerp(rootGroup.position.y, targetRootY, 0.18);
    rootGroup.rotation.y = THREE.MathUtils.lerp(rootGroup.rotation.y, targetRootYaw, 0.16);
    rootGroup.rotation.x = THREE.MathUtils.lerp(rootGroup.rotation.x, targetRootPitch, 0.18);
    rootGroup.rotation.z = THREE.MathUtils.lerp(rootGroup.rotation.z, targetRootRoll, 0.18);

    // Shadow responds to ground height & sideways sleep
    shadowMesh.position.x = rootGroup.position.x;
    const heightScale = Math.max(0.55, 1 - Math.max(0, rootGroup.position.y) * 0.45);
    shadowMesh.scale.set(
      state.emotion === 'sleeping' ? 1.45 : heightScale,
      1,
      heightScale
    );

    // Wand Crystal Spin & Light Pulse
    wandCrystal.rotation.y = elapsed * 2.5;
    wandHalo.rotation.x = elapsed * 3.0;
    wandHalo.rotation.y = elapsed * 2.0;
    const isMagic =
      state.emotion === 'casting_magic' ||
      state.emotion === 'celebrating' ||
      state.activeMove === 'wand_tornado' ||
      Boolean(state.activeSpell);
    wandLight.intensity = isMagic ? 2.8 + Math.sin(elapsed * 10) * 0.8 : 1.0;

    // 5. Orbiting 3D Spell / Festival Particles
    const spellConfig = state.activeSpell ? SPELL_VISUALS[state.activeSpell] : null;
    particlesGroup.visible = Boolean(spellConfig || state.festival !== 'none');
    if (particlesGroup.visible) {
      const colors = spellConfig?.colors ?? ['#38BDF8', '#A855F7', '#FACC15'];
      particleOrbs.forEach((orb, idx) => {
        const angle = elapsed * 2.2 + (idx / particleOrbs.length) * Math.PI * 2;
        const radius = 0.95 + Math.sin(elapsed * 3 + idx) * 0.15;
        orb.position.set(
          rootGroup.position.x + Math.cos(angle) * radius,
          0.1 + Math.sin(elapsed * 3.5 + idx * 0.7) * 0.55,
          Math.sin(angle) * radius
        );
        const mat = orb.material as THREE.MeshStandardMaterial;
        mat.color.set(colors[idx % colors.length]);
        mat.emissive.set(colors[idx % colors.length]);
      });
    }

    // 6. Real-Time 3D Environmental Weather Particles (Rain, Storm, Snow, Heat)
    weatherFxGroup.visible = state.weatherParticles !== 'none';
    if (weatherFxGroup.visible) {
      const mode = state.weatherParticles;
      weatherDrops.forEach((drop, idx) => {
        const mat = drop.mesh.material as THREE.MeshStandardMaterial;
        if (mode === 'rain' || mode === 'storm') {
          const span = 3.2;
          const yOffset = ((elapsed * drop.speed + drop.phase) % span);
          const yPos = 2.0 - yOffset;
          const xPos = drop.laneX - yOffset * 0.22;
          drop.mesh.position.set(xPos, yPos, drop.laneZ);
          drop.mesh.scale.set(0.55, 4.2, 0.55);
          drop.mesh.rotation.z = -0.22;
          mat.color.setHex(mode === 'storm' ? 0x93c5fd : 0x38bdf8);
          mat.emissive.setHex(0x0ea5e9);
        } else if (mode === 'snow') {
          const span = 3.2;
          const yOffset = ((elapsed * (drop.speed * 0.35) + drop.phase) % span);
          drop.mesh.position.set(
            drop.laneX + Math.sin(elapsed * 1.6 + idx) * 0.22,
            2.0 - yOffset,
            drop.laneZ
          );
          drop.mesh.scale.set(1.25, 1.25, 1.25);
          drop.mesh.rotation.z = 0;
          mat.color.setHex(0xffffff);
          mat.emissive.setHex(0xe0f2fe);
        } else {
          // Warm golden rising heat sparkles
          const span = 2.8;
          const yOffset = ((elapsed * 0.65 + drop.phase) % span);
          drop.mesh.position.set(
            drop.laneX + Math.cos(elapsed * 1.4 + idx) * 0.14,
            -1.0 + yOffset,
            drop.laneZ
          );
          drop.mesh.scale.set(0.9, 0.9, 0.9);
          drop.mesh.rotation.z = 0;
          mat.color.setHex(0xfde047);
          mat.emissive.setHex(0xf59e0b);
        }
      });
    }
  };

  const dispose = () => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };

  return { scene, camera, update, dispose };
}
