import React from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import type { CharacterRendererProps } from './types';

const BODY_PALETTES = {
  nebula_purple: {
    lit: '#5B39A8',
    mid: '#311A6B',
    shadow: '#150936',
    rim: '#60A5FA',
    glow: '#38BDF8',
    capeTop: '#EF4444',
    capeBottom: '#991B1B',
  },
  electric_azure: {
    lit: '#3B6CB7',
    mid: '#1E3A6D',
    shadow: '#0D1936',
    rim: '#38BDF8',
    glow: '#4ADE80',
    capeTop: '#F43F5E',
    capeBottom: '#9F1239',
  },
  starlight_violet: {
    lit: '#7E3AF2',
    mid: '#4C1D95',
    shadow: '#1E0845',
    rim: '#C084FC',
    glow: '#22D3EE',
    capeTop: '#EC4899',
    capeBottom: '#831843',
  },
} as const;

function getVisorGlowColor(
  emotion: CharacterRendererProps['emotion'],
  defaultGlow: string
): string {
  switch (emotion) {
    case 'angry':
    case 'annoyed':
      return '#FB7185';
    case 'love':
    case 'shy':
      return '#F472B6';
    case 'celebrating':
    case 'casting_magic':
      return '#FACC15';
    case 'sad':
    case 'bored':
      return '#60A5FA';
    case 'dancing':
    case 'playing_music':
      return '#4ADE80';
    default:
      return defaultGlow;
  }
}

export function SlyroRigSvg({
  emotion,
  appearance,
  wearables,
  festival,
  size = 240,
}: CharacterRendererProps) {
  const palette = BODY_PALETTES[appearance];
  const ledColor = getVisorGlowColor(emotion, palette.glow);

  const auraColor =
    festival === 'holi'
      ? '#EC4899'
      : festival === 'diwali'
        ? '#F59E0B'
        : festival === 'birthday'
          ? '#FACC15'
          : palette.glow;

  const renderVisorFace = () => {
    if (emotion === 'sleeping') {
      return (
        <G>
          <Path
            d="M84 106 Q95 113 106 106"
            stroke="#93C5FD"
            strokeWidth={4.5}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M126 106 Q137 113 148 106"
            stroke="#93C5FD"
            strokeWidth={4.5}
            fill="none"
            strokeLinecap="round"
          />
          <SvgText x="150" y="76" fill="#BAE6FD" fontSize="13" fontWeight="800">
            Zzz
          </SvgText>
        </G>
      );
    }

    if (emotion === 'love') {
      return (
        <G>
          <Path
            d="M95 116 C83 106 82 94 90 92 C94 91 95 95 95 97 C95 95 96 91 100 92 C108 94 107 106 95 116 Z"
            fill="#F472B6"
          />
          <Path
            d="M137 116 C125 106 124 94 132 92 C136 91 137 95 137 97 C137 95 138 91 142 92 C150 94 149 106 137 116 Z"
            fill="#F472B6"
          />
          <Path
            d="M108 124 Q116 131 124 124"
            stroke="#F9A8D4"
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      );
    }

    if (emotion === 'dizzy') {
      return (
        <G>
          <Circle cx={95} cy={104} r={11} stroke={ledColor} strokeWidth={3.5} fill="none" />
          <Circle cx={95} cy={104} r={4.5} stroke="#FFFFFF" strokeWidth={2.5} fill="none" />
          <Circle cx={137} cy={104} r={11} stroke={ledColor} strokeWidth={3.5} fill="none" />
          <Circle cx={137} cy={104} r={4.5} stroke="#FFFFFF" strokeWidth={2.5} fill="none" />
          <Path d="M107 125 Q116 120 125 125" stroke={ledColor} strokeWidth={3} fill="none" strokeLinecap="round" />
        </G>
      );
    }

    if (emotion === 'happy' || emotion === 'celebrating' || emotion === 'dancing') {
      return (
        <G>
          <Path
            d="M84 109 Q95 91 106 109"
            stroke={ledColor}
            strokeWidth={5.5}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M126 109 Q137 91 148 109"
            stroke={ledColor}
            strokeWidth={5.5}
            fill="none"
            strokeLinecap="round"
          />
          <Ellipse cx={116} cy={123} rx={7} ry={5} fill={ledColor} />
        </G>
      );
    }

    if (emotion === 'angry' || emotion === 'annoyed') {
      return (
        <G>
          {/* Slanted glowing angry LED eyes */}
          <Path
            d="M84 96 L106 104 L106 113 L84 109 Z"
            fill={ledColor}
          />
          <Path
            d="M148 96 L126 104 L126 113 L148 109 Z"
            fill={ledColor}
          />
          <Path
            d="M105 126 Q116 119 127 126"
            stroke="#FDA4AF"
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      );
    }

    if (emotion === 'sad' || emotion === 'bored') {
      return (
        <G>
          <Rect x={86} y={96} width={16} height={20} rx={8} fill={ledColor} opacity={0.85} />
          <Rect x={130} y={96} width={16} height={20} rx={8} fill={ledColor} opacity={0.85} />
          {/* Droopy eyelids */}
          <Path d="M83 98 L104 93" stroke="#060711" strokeWidth={5} />
          <Path d="M149 98 L128 93" stroke="#060711" strokeWidth={5} />
          <Path
            d="M107 127 Q116 121 125 127"
            stroke={ledColor}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      );
    }

    // Default / Talking / Curious / Thinking: Iconic glowing 3D pill + LED matrix look
    const eyeHeight = emotion === 'thinking' ? 16 : 23;
    const mouthRx = emotion === 'talking' || emotion === 'playing_music' ? 7 : 5;
    const mouthRy = emotion === 'talking' || emotion === 'playing_music' ? 5.5 : 3.2;

    return (
      <G>
        {/* Soft outer LED bloom */}
        <Rect x={83} y={90} width={22} height={eyeHeight + 6} rx={11} fill={ledColor} opacity={0.25} />
        <Rect x={127} y={90} width={22} height={eyeHeight + 6} rx={11} fill={ledColor} opacity={0.25} />

        {/* Glowing LED Pill Eyes */}
        <Rect x={86} y={93} width={16} height={eyeHeight} rx={8} fill={ledColor} />
        <Rect x={130} y={93} width={16} height={eyeHeight} rx={8} fill={ledColor} />

        {/* Inner hot white LED core */}
        <Rect x={90} y={96} width={8} height={eyeHeight - 7} rx={4} fill="#FFFFFF" opacity={0.75} />
        <Rect x={134} y={96} width={8} height={eyeHeight - 7} rx={4} fill="#FFFFFF" opacity={0.75} />

        {/* Subtle LED dot-matrix horizontal scanlines */}
        <Path
          d="M86 100 H146 M86 105 H146 M86 110 H146"
          stroke="#05060E"
          strokeWidth={1}
          opacity={0.28}
        />

        {/* Cute glowing mouth dot/pill */}
        <Ellipse cx={116} cy={123} rx={mouthRx} ry={mouthRy} fill={ledColor} />
        <Ellipse cx={116} cy={123} rx={mouthRx * 0.55} ry={mouthRy * 0.55} fill="#FFFFFF" opacity={0.7} />

        {/* Shy blush dots */}
        {emotion === 'shy' && (
          <G opacity={0.65}>
            <Ellipse cx={79} cy={118} rx={6} ry={3.5} fill="#F472B6" />
            <Ellipse cx={153} cy={118} rx={6} ry={3.5} fill="#F472B6" />
          </G>
        )}
      </G>
    );
  };

  const renderCape = () => {
    if (wearables.outfit === 'builder_vest') return null;
    const isAstral = wearables.outfit === 'starlight_cloak';
    return (
      <G>
        <Path
          d="M92 146 C64 134 36 122 18 134 C32 149 26 164 46 169 C70 175 88 164 102 155 Z"
          fill={isAstral ? 'url(#astralCapeGrad)' : 'url(#capeGrad)'}
        />
        {/* 3D fold highlight on cape */}
        <Path
          d="M36 135 C52 135 72 144 92 151"
          stroke="#FCA5A5"
          strokeWidth={2.5}
          opacity={0.35}
          fill="none"
          strokeLinecap="round"
        />
        {/* Collar wrap */}
        <Path
          d="M84 142 Q116 154 146 142 Q142 154 116 156 Q90 154 84 142 Z"
          fill={isAstral ? '#4F46E5' : '#DC2626'}
        />
      </G>
    );
  };

  const renderBuilderVest = () => {
    if (wearables.outfit !== 'builder_vest') return null;
    return (
      <G>
        <Path
          d="M88 144 L144 144 L147 185 L85 185 Z"
          fill="#F97316"
        />
        <Rect x={106} y={144} width={20} height={41} fill="#1E1B4B" />
        {/* Reflective silver stripes */}
        <Rect x={89} y={156} width={15} height={5} fill="#E2E8F0" />
        <Rect x={128} y={156} width={15} height={5} fill="#E2E8F0" />
      </G>
    );
  };

  const renderHeadphones = () => {
    if (!wearables.headphones) return null;
    const bandColor =
      wearables.headphones === 'cat_ear_phones' ? '#C084FC' : '#22D3EE';
    return (
      <G>
        <Path
          d="M52 104 C52 38 180 38 180 104"
          stroke={bandColor}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />
        <Rect
          x={40}
          y={88}
          width={18}
          height={36}
          rx={9}
          fill="#1E1B4B"
          stroke={bandColor}
          strokeWidth={3}
        />
        <Rect
          x={174}
          y={88}
          width={18}
          height={36}
          rx={9}
          fill="#1E1B4B"
          stroke={bandColor}
          strokeWidth={3}
        />
      </G>
    );
  };

  const renderHat = () => {
    if (!wearables.hat) return null;
    if (wearables.hat === 'builder_hardhat') {
      return (
        <G transform="rotate(-10 116 58)">
          <Path
            d="M70 62 C74 26 158 26 162 62 Z"
            fill="url(#hardHatGrad)"
            stroke="#FEF08A"
            strokeWidth={1.5}
          />
          <Rect x={106} y={32} width={20} height={26} rx={6} fill="#FDE047" opacity={0.55} />
          <Ellipse cx={116} cy={63} rx={52} ry={8} fill="#EAB308" stroke="#FEF08A" strokeWidth={1.5} />
        </G>
      );
    }
    if (wearables.hat === 'birthday_crown') {
      return (
        <G transform="rotate(-6 116 56)">
          <Path
            d="M84 60 L92 32 L106 49 L116 28 L126 49 L140 32 L148 60 Z"
            fill="url(#hardHatGrad)"
            stroke="#FEF08A"
            strokeWidth={2}
          />
        </G>
      );
    }
    if (wearables.hat === 'beanie_hat') {
      return (
        <G>
          <Path d="M74 64 C76 34 156 34 158 64 Z" fill="#6D28D9" stroke="#C4B5FD" strokeWidth={2} />
          <Rect x={70} y={57} width={92} height={12} rx={6} fill="#4C1D95" />
          <Circle cx={116} cy={32} r={8} fill="#A78BFA" />
        </G>
      );
    }
    // 3D Nebula Wizard Hat
    return (
      <G transform="rotate(-8 116 58)">
        <Ellipse cx={116} cy={62} rx={50} ry={10} fill="#2E1065" stroke="#38BDF8" strokeWidth={2} />
        <Path d="M84 60 L118 16 L146 60 Z" fill="url(#wizardHatGrad)" stroke="#38BDF8" strokeWidth={2} />
        <Path d="M91 50 Q116 54 140 50" stroke="#38BDF8" strokeWidth={4.5} fill="none" />
      </G>
    );
  };

  const renderWand = () => {
    const tipColor =
      wearables.wand === 'holi_prism_wand'
        ? '#EC4899'
        : wearables.wand === 'diwali_diya_wand'
          ? '#F59E0B'
          : '#38BDF8';
    return (
      <G>
        <Path
          d="M156 164 L196 112"
          stroke="#CBD5E1"
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <Path
          d="M156 164 L168 148"
          stroke="#4C1D95"
          strokeWidth={6.5}
          strokeLinecap="round"
        />
        <Circle cx={198} cy={109} r={16} fill={tipColor} opacity={0.28} />
        <Circle cx={198} cy={109} r={9} fill={tipColor} />
        <Circle cx={196} cy={107} r={3.5} fill="#FFFFFF" />
      </G>
    );
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 232 232">
      <Defs>
        <RadialGradient id="auraGrad" cx="50%" cy="48%" r="50%">
          <Stop offset="0%" stopColor={auraColor} stopOpacity="0.4" />
          <Stop offset="100%" stopColor={auraColor} stopOpacity="0" />
        </RadialGradient>

        {/* Volumetric 3D Helmet Gradient (top-left lit, bottom-right deep shadow) */}
        <RadialGradient id="helmetGrad" cx="32%" cy="24%" r="72%">
          <Stop offset="0%" stopColor={palette.lit} />
          <Stop offset="55%" stopColor={palette.mid} />
          <Stop offset="100%" stopColor={palette.shadow} />
        </RadialGradient>

        {/* Glossy Curved Black Glass Visor */}
        <LinearGradient id="visorGlassGrad" x1="0%" y1="0%" x2="20%" y2="100%">
          <Stop offset="0%" stopColor="#1B2234" />
          <Stop offset="45%" stopColor="#080A14" />
          <Stop offset="100%" stopColor="#03040A" />
        </LinearGradient>

        {/* Cape Gradients */}
        <LinearGradient id="capeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={palette.capeTop} />
          <Stop offset="100%" stopColor={palette.capeBottom} />
        </LinearGradient>
        <LinearGradient id="astralCapeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#818CF8" />
          <Stop offset="100%" stopColor="#312E81" />
        </LinearGradient>

        {/* Hat 3D Gradients */}
        <LinearGradient id="hardHatGrad" x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor="#FDE047" />
          <Stop offset="100%" stopColor="#CA8A04" />
        </LinearGradient>
        <LinearGradient id="wizardHatGrad" x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor="#6D28D9" />
          <Stop offset="100%" stopColor="#2E1065" />
        </LinearGradient>

        <ClipPath id="visorClip">
          <Rect x={68} y={76} width={96} height={64} rx={22} />
        </ClipPath>
      </Defs>

      {/* Ambient Magical Aura */}
      <Circle cx={116} cy={120} r={96} fill="url(#auraGrad)" />

      {/* Ground Floating Shadow */}
      <Ellipse cx={116} cy={208} rx={44} ry={9} fill="#050210" opacity={0.65} />

      {/* Flowing 3D Cape behind body */}
      {renderCape()}

      {/* 3D Stubby Legs */}
      <Ellipse cx={99} cy={189} rx={12} ry={16} fill="url(#helmetGrad)" />
      <Ellipse cx={133} cy={189} rx={12} ry={16} fill="url(#helmetGrad)" />

      {/* 3D Chibi Torso */}
      <Rect
        x={85}
        y={140}
        width={62}
        height={50}
        rx={24}
        fill="url(#helmetGrad)"
      />
      {/* Cute stitched chest pocket like reference bot */}
      <Rect
        x={116}
        y={158}
        width={18}
        height={16}
        rx={4}
        fill={palette.shadow}
        stroke={palette.lit}
        strokeWidth={1.2}
      />

      {renderBuilderVest()}

      {/* 3D Stubby Arms */}
      <Ellipse
        cx={74}
        cy={158}
        rx={16}
        ry={10}
        transform="rotate(-22 74 158)"
        fill="url(#helmetGrad)"
      />
      <Ellipse
        cx={156}
        cy={158}
        rx={16}
        ry={10}
        transform="rotate(20 156 158)"
        fill="url(#helmetGrad)"
      />

      {/* Side Ear-Pods (built into 3D helmet) */}
      <Circle cx={53} cy={107} r={14} fill="url(#helmetGrad)" stroke="#94A3B8" strokeWidth={1.5} />
      <Circle cx={51} cy={107} r={7} fill={palette.shadow} stroke={palette.glow} strokeWidth={1.2} />
      <Circle cx={179} cy={107} r={14} fill="url(#helmetGrad)" stroke="#94A3B8" strokeWidth={1.5} />
      <Circle cx={181} cy={107} r={7} fill={palette.shadow} stroke={palette.glow} strokeWidth={1.2} />

      {/* Main 3D Chibi Rounded Helmet */}
      <Rect
        x={56}
        y={54}
        width={120}
        height={98}
        rx={44}
        fill="url(#helmetGrad)"
        stroke={palette.rim}
        strokeWidth={1.2}
      />

      {/* Metallic Crown Seam Ridges (signature 3D helmet detail) */}
      <Path
        d="M94 56 Q96 66 96 72"
        stroke="#CBD5E1"
        strokeWidth={3}
        opacity={0.65}
        strokeLinecap="round"
      />
      <Path
        d="M138 56 Q136 66 136 72"
        stroke="#CBD5E1"
        strokeWidth={3}
        opacity={0.65}
        strokeLinecap="round"
      />

      {/* 3D Helmet Top Specular Highlight */}
      <Ellipse cx={94} cy={66} rx={24} ry={7} fill="#FFFFFF" opacity={0.14} />

      {/* Outer Dark Bezel around Visor */}
      <Rect
        x={64}
        y={72}
        width={104}
        height={72}
        rx={25}
        fill="#24293B"
        stroke="#475569"
        strokeWidth={1.5}
      />

      {/* Glossy Curved Black Glass Screen */}
      <Rect
        x={68}
        y={76}
        width={96}
        height={64}
        rx={22}
        fill="url(#visorGlassGrad)"
      />

      {/* Visor Contents (LED Eyes & Mouth + Curved Glass Reflection) */}
      <G clipPath="url(#visorClip)">
        {renderVisorFace()}
        {/* Curved top glass reflection sheen */}
        <Path
          d="M76 80 Q116 74 156 80 Q152 90 116 88 Q80 90 76 80 Z"
          fill="#FFFFFF"
          opacity={0.14}
        />
        <Ellipse cx={142} cy={83} rx={12} ry={3} fill="#FFFFFF" opacity={0.28} />
      </G>

      {/* Optional Over-Ear Headphones, Hats & Wand */}
      {renderHeadphones()}
      {renderHat()}
      {renderWand()}
    </Svg>
  );
}
