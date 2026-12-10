import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { getSkyAtmosphere } from '@/engine/world-catalog';
import type { FestivalTheme, IslandRoom } from '@/types/slyro';

interface IslandBackdropProps {
  width: number;
  height: number;
  room: IslandRoom;
  festival: FestivalTheme;
  weatherCondition?: string;
  localHour?: number;
}

export function IslandBackdrop({
  width,
  height,
  room,
  festival,
  weatherCondition = 'clear',
  localHour = new Date().getHours(),
}: IslandBackdropProps) {
  const sky = getSkyAtmosphere(localHour, weatherCondition, festival);

  return (
    <Svg width={width} height={height} viewBox="0 0 360 280">
      <Defs>
        <LinearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={sky.skyTop} />
          <Stop offset="100%" stopColor={sky.skyBottom} />
        </LinearGradient>
        <LinearGradient id="cliffGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={sky.islandTop} />
          <Stop offset="100%" stopColor={sky.islandCliff} />
        </LinearGradient>
      </Defs>

      {/* Sky Layer */}
      <Rect x={0} y={0} width={360} height={280} rx={22} fill="url(#skyGrad)" />

      {/* Stars & Moon / Sun */}
      {sky.isNight ? (
        <G>
          <Circle cx={48} cy={42} r={2} fill="#E0F2FE" opacity={0.85} />
          <Circle cx={102} cy={28} r={1.5} fill="#C4B5FD" opacity={0.75} />
          <Circle cx={245} cy={36} r={2} fill="#38BDF8" opacity={0.85} />
          <Circle cx={308} cy={52} r={1.8} fill="#E0F2FE" opacity={0.7} />
          <Circle cx={295} cy={42} r={18} fill="#E0F2FE" opacity={0.18} />
          <Circle cx={295} cy={42} r={11} fill="#BAE6FD" />
        </G>
      ) : (
        <G>
          <Circle cx={295} cy={45} r={22} fill="#FACC15" opacity={0.22} />
          <Circle cx={295} cy={45} r={12} fill="#FDE047" />
        </G>
      )}

      {/* Weather Overlay */}
      {sky.weatherOverlay === 'rain' && (
        <G opacity={0.45}>
          {[40, 90, 145, 200, 260, 315].map((x, idx) => (
            <Line
              key={x}
              x1={x}
              y1={20 + idx * 8}
              x2={x - 10}
              y2={58 + idx * 8}
              stroke="#38BDF8"
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}
        </G>
      )}
      {sky.weatherOverlay === 'storm' && (
        <G>
          <Path d="M84 26 L70 54 L84 54 L74 82" stroke="#FACC15" strokeWidth={3} fill="none" />
          <Path d="M250 22 L238 48 L250 48 L242 72" stroke="#38BDF8" strokeWidth={2.5} fill="none" />
        </G>
      )}
      {sky.weatherOverlay === 'snow' && (
        <G fill="#F8FAFC" opacity={0.85}>
          {[55, 118, 175, 232, 290].map((x, idx) => (
            <Circle key={x} cx={x} cy={35 + (idx % 3) * 24} r={3} />
          ))}
        </G>
      )}

      {/* Room-Specific Atmospheric Scenery */}
      {room === 'bedroom' && (
        <G opacity={0.55}>
          <Circle cx={64} cy={72} r={24} fill="#1E1B4B" stroke="#818CF8" strokeWidth={2} />
          <Circle cx={68} cy={70} r={8} fill="#C4B5FD" />
        </G>
      )}
      {room === 'garden' && (
        <G opacity={0.8}>
          <Circle cx={68} cy={176} r={9} fill="#34D399" />
          <Circle cx={288} cy={174} r={10} fill="#22D3EE" />
          <Circle cx={82} cy={182} r={6} fill="#A78BFA" />
        </G>
      )}
      {room === 'music_room' && (
        <G opacity={0.55}>
          <Path d="M70 10 L42 185 L98 185 Z" fill="#22D3EE" opacity={0.22} />
          <Path d="M290 10 L262 185 L318 185 Z" fill="#A855F7" opacity={0.22} />
        </G>
      )}
      {room === 'library' && (
        <G opacity={0.65}>
          <Rect x={38} y={115} width={34} height={60} rx={4} fill="#312E81" stroke="#818CF8" strokeWidth={1.5} />
          <Rect x={288} y={115} width={34} height={60} rx={4} fill="#312E81" stroke="#818CF8" strokeWidth={1.5} />
        </G>
      )}

      {/* Festival Scenery Overlays */}
      {festival === 'holi' && (
        <G opacity={0.55}>
          <Circle cx={58} cy={88} r={22} fill="#EC4899" />
          <Circle cx={304} cy={92} r={20} fill="#FACC15" />
          <Circle cx={178} cy={46} r={16} fill="#22D3EE" />
        </G>
      )}
      {festival === 'diwali' && (
        <G>
          {[78, 128, 232, 282].map((x) => (
            <G key={x}>
              <Ellipse cx={x} cy={196} rx={10} ry={4} fill="#B45309" />
              <Path d={`M${x} 182 Q${x + 5} 190 ${x} 195 Q${x - 5} 190 ${x} 182 Z`} fill="#FDE047" />
              <Circle cx={x} cy={188} r={11} fill="#F59E0B" opacity={0.25} />
            </G>
          ))}
        </G>
      )}
      {festival === 'birthday' && (
        <G>
          <Path d="M35 32 Q180 68 325 32" stroke="#FACC15" strokeWidth={2} fill="none" />
          {[70, 120, 180, 240, 290].map((x, idx) => (
            <Path
              key={x}
              d={`M${x - 8} 44 L${x} 58 L${x + 8} 44 Z`}
              fill={['#EC4899', '#38BDF8', '#FACC15', '#34D399', '#A855F7'][idx]}
            />
          ))}
        </G>
      )}
      {festival === 'christmas' && (
        <G>
          <Path d="M40 34 Q180 64 320 34" stroke="#22C55E" strokeWidth={3} fill="none" />
          {[76, 128, 180, 232, 284].map((x, idx) => (
            <Circle
              key={x}
              cx={x}
              cy={47 + (idx % 2) * 4}
              r={4}
              fill={idx % 2 === 0 ? '#EF4444' : '#FACC15'}
            />
          ))}
        </G>
      )}
      {festival === 'new_year' && (
        <G opacity={0.85}>
          {[82, 180, 278].map((x, idx) => (
            <Circle
              key={x}
              cx={x}
              cy={48 + (idx % 2) * 14}
              r={10}
              fill={['#FACC15', '#38BDF8', '#EC4899'][idx]}
              opacity={0.45}
            />
          ))}
        </G>
      )}

      {/* Floating Island Cliff & Meadow */}
      <Path
        d="M36 196 L324 196 L282 248 L216 266 L180 274 L132 260 L72 242 Z"
        fill="url(#cliffGrad)"
        stroke="#4C1D95"
        strokeWidth={2}
      />
      <Ellipse cx={180} cy={196} rx={148} ry={28} fill="#3B1D7A" stroke="#38BDF8" strokeWidth={2} />
      <Ellipse cx={180} cy={193} rx={124} ry={18} fill="#4C249E" opacity={0.75} />

      {/* Hanging Glowing Island Crystals */}
      <Path d="M126 254 L134 274 L142 256 Z" fill="#38BDF8" opacity={0.8} />
      <Path d="M228 256 L236 276 L244 252 Z" fill="#A855F7" opacity={0.8} />
    </Svg>
  );
}
