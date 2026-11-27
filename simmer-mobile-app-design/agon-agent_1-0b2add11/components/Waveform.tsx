import React, { useEffect, useMemo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { C } from '../lib/theme';

function Bar({
  i,
  active,
  phase,
  height,
  colorA,
  colorB,
  width,
  variant,
  bars,
}: {
  i: number;
  active: boolean;
  phase: { value: number };
  height: number;
  colorA: string;
  colorB: string;
  width: number;
  variant: 'bars' | 'wave';
  bars: number;
}) {
  const amp = useSharedValue(0.14);
  const dur = useMemo(() => 300 + ((i * 97) % 260), [i]);
  const peak = useMemo(() => 0.4 + ((i * 53) % 58) / 100, [i]);

  useEffect(() => {
    if (variant === 'wave') return; // wave bars are driven purely by the traveling phase
    if (active) {
      amp.value = withRepeat(
        withSequence(withTiming(peak, { duration: dur }), withTiming(0.18, { duration: dur })),
        -1,
        true,
      );
    } else {
      amp.value = withTiming(0.14, { duration: 260 });
    }
  }, [active, amp, dur, peak, variant]);

  const style = useAnimatedStyle(() => {
    if (variant === 'wave') {
      // undulating horizontal shimmer: a sine traveling across the bar index
      const ph = phase.value * 2 * Math.PI + i * 0.55;
      const h = active ? (0.42 + 0.34 * Math.sin(ph)) * height : 0.14 * height;
      const mix = (Math.sin(ph) + 1) / 2;
      return {
        height: Math.max(3, h),
        backgroundColor: interpolateColor(mix, [0, 1], [colorA, colorB]),
      };
    }
    return {
      height: Math.max(3, amp.value * height),
      backgroundColor: interpolateColor(phase.value, [0, 1], [colorA, colorB]),
    };
  });

  return <Animated.View style={[{ width, borderRadius: width }, style]} />;
}

export default function Waveform({
  active,
  bars = 22,
  height = 26,
  barWidth = 3,
  colorA = C.amber,
  colorB = C.cyan,
  idleColor = C.inkFaint,
  variant = 'bars',
  style,
}: {
  active: boolean;
  bars?: number;
  height?: number;
  barWidth?: number;
  colorA?: string;
  colorB?: string;
  idleColor?: string;
  /** 'bars' = responsive equalizer, 'wave' = smooth undulating shimmer wave */
  variant?: 'bars' | 'wave';
  style?: StyleProp<ViewStyle>;
}) {
  const phase = useSharedValue(0);
  useEffect(() => {
    if (active) {
      phase.value =
        variant === 'wave'
          ? withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false)
          : withRepeat(withTiming(1, { duration: 1300 }), -1, true);
    } else {
      phase.value = withTiming(0, { duration: 300 });
    }
  }, [active, phase, variant]);

  const a = active ? colorA : idleColor;
  const b = active ? colorB : idleColor;

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 2.5, height }, style]}>
      {Array.from({ length: bars }, (_, i) => (
        <Bar
          key={i}
          i={i}
          active={active}
          phase={phase}
          height={height}
          colorA={a}
          colorB={b}
          width={barWidth}
          variant={variant}
          bars={bars}
        />
      ))}
    </View>
  );
}
