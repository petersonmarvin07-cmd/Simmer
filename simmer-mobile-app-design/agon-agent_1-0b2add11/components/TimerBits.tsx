import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { TimerItem } from '../lib/types';
import { useStore } from '../lib/store';
import { navigationRef } from '../lib/navigation';
import { C, F, fmtClock } from '../lib/theme';
import Sheet from './Sheet';

export function TimerRing({ frac, size = 30, color = C.amber, track = 'rgba(255,255,255,0.18)' }: { frac: number; size?: number; color?: string; track?: string }) {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={3} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={3}
        fill="none"
        strokeDasharray={`${circ}`}
        strokeDashoffset={circ * (1 - Math.max(0, Math.min(1, frac)))}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

export function TimerChip({ t, dark = true }: { t: TimerItem; dark?: boolean }) {
  const { toggleTimer, removeTimer } = useStore();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (t.done) {
      pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 350 }), withTiming(1, { duration: 350 })), 6, true);
    } else {
      pulse.value = withTiming(1);
    }
  }, [t.done, pulse]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      entering={FadeInDown.duration(420).springify().damping(13).stiffness(160)}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: t.done ? C.amber : dark ? C.cookSurface : C.ink,
          borderRadius: 999,
          paddingVertical: 7,
          paddingLeft: 8,
          paddingRight: 6,
          borderWidth: 1,
          borderColor: t.done ? C.amber : dark ? C.cookLine : C.ink,
        },
        anim,
      ]}
    >
      <TimerRing frac={t.leftSec / Math.max(1, t.totalSec)} color={t.done ? '#1E1E1E' : C.amber} track={t.done ? 'rgba(30,30,30,0.25)' : undefined} />
      <View>
        <Text style={{ fontFamily: F.bold, fontSize: 14, color: t.done ? C.ink : '#FFF', fontVariant: ['tabular-nums'] }}>
          {t.done ? 'Done!' : fmtClock(t.leftSec)}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: F.med, fontSize: 9.5, color: t.done ? 'rgba(30,30,30,0.7)' : C.cookSoft, maxWidth: 110 }}>
          {t.label}
        </Text>
      </View>
      {!t.done && (
        <Pressable onPress={() => toggleTimer(t.id)} hitSlop={6} accessibilityLabel={t.running ? 'Pause timer' : 'Resume timer'}>
          <Ionicons name={t.running ? 'pause' : 'play'} size={16} color="#FFF" style={{ paddingHorizontal: 2 }} />
        </Pressable>
      )}
      <Pressable onPress={() => removeTimer(t.id)} hitSlop={6} accessibilityLabel="Dismiss timer">
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: t.done ? 'rgba(30,30,30,0.15)' : 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={12} color={t.done ? C.ink : '#FFF'} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function TimerTray() {
  const { timers } = useStore();
  if (!timers.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 8, alignItems: 'center' }}>
      {timers.map((t) => (
        <TimerChip key={t.id} t={t} />
      ))}
    </ScrollView>
  );
}

/** Floating pill shown outside Cook Mode while timers run. */
export function FloatingTimers() {
  const { timers } = useStore();
  const [route, setRoute] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      try {
        setRoute(navigationRef.getCurrentRoute()?.name ?? '');
      } catch {
        /* not ready */
      }
    };
    update();
    const id = setInterval(update, 1200);
    return () => clearInterval(id);
  }, []);

  if (!timers.length || route === 'CookMode') return null;
  const active = timers.find((t) => !t.done) ?? timers[0];

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{ position: 'absolute', right: 16, bottom: 108, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.ink, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}
        accessibilityLabel="Open running timers"
      >
        <TimerRing frac={active.leftSec / Math.max(1, active.totalSec)} size={24} />
        <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#FFF', fontVariant: ['tabular-nums'] }}>
          {active.done ? 'Done!' : fmtClock(active.leftSec)}
        </Text>
        {timers.length > 1 && (
          <View style={{ backgroundColor: C.terra, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 10, color: '#FFF' }}>+{timers.length - 1}</Text>
          </View>
        )}
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Kitchen timers" dark>
        <View style={{ paddingHorizontal: 22, paddingTop: 8, gap: 10 }}>
          {timers.map((t) => (
            <TimerChip key={t.id} t={t} />
          ))}
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.cookSoft, marginTop: 4 }}>
            Timers keep running while you browse. Start more from Cook Mode or by voice.
          </Text>
        </View>
      </Sheet>
    </>
  );
}
