import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { C, F } from '../lib/theme';

/** Terracotta Dutch oven with steam rising as a gentle audio waveform. */
export function SimmerMark({ size = 38 }: { size?: number }) {
  const bars = [
    { x: 13.2, h: 4.5 },
    { x: 17.6, h: 8 },
    { x: 22, h: 11.5 },
    { x: 26.4, h: 8 },
    { x: 30.8, h: 4.5 },
  ];
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44">
      {bars.map((b, i) => (
        <Rect
          key={i}
          x={b.x - 1.3}
          y={13.5 - b.h}
          width={2.6}
          height={b.h}
          rx={1.3}
          fill={C.terra}
          opacity={0.45 + (i === 2 ? 0.45 : i === 1 || i === 3 ? 0.25 : 0)}
        />
      ))}
      {/* knob + lid */}
      <Circle cx={22} cy={17.6} r={2.1} fill={C.terraDeep} />
      <Ellipse cx={22} cy={21.4} rx={13.4} ry={3.1} fill={C.terraDeep} />
      {/* handles */}
      <Rect x={3.6} y={24.2} width={5.4} height={3.2} rx={1.6} fill={C.terraDeep} />
      <Rect x={35} y={24.2} width={5.4} height={3.2} rx={1.6} fill={C.terraDeep} />
      {/* body */}
      <Path
        d="M8.6 22.6 h26.8 v7.2 a7.4 7.4 0 0 1 -7.4 7.4 h-12 a7.4 7.4 0 0 1 -7.4 -7.4 z"
        fill={C.terra}
      />
      <Path d="M12 26.2 q3 2.4 8 2.6" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Ellipse cx={22} cy={39.4} rx={10.5} ry={1.6} fill={C.ink} opacity={0.08} />
    </Svg>
  );
}

export function BrandHeader({ compact = false }: { compact?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <SimmerMark size={compact ? 32 : 40} />
      <View>
        <Text style={{ fontFamily: F.serifItalic, fontSize: compact ? 21 : 25, color: C.ink, lineHeight: compact ? 24 : 28 }}>
          Simmer
        </Text>
        {!compact && (
          <Text style={{ fontFamily: F.semi, fontSize: 9.5, letterSpacing: 1.8, color: C.inkSoft, textTransform: 'uppercase', marginTop: 1 }}>
            Hands-free home cooking
          </Text>
        )}
      </View>
    </View>
  );
}
