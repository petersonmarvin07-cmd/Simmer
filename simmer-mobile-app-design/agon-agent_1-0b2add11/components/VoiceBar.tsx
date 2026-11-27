import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Waveform from './Waveform';
import { C, F } from '../lib/theme';
import { VoiceCommand } from '../lib/voice';

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

const QUICK: { label: string; icon: string; cmd: VoiceCommand }[] = [
  { label: 'Next step', icon: 'arrow-forward', cmd: { type: 'next' } },
  { label: 'Start timer', icon: 'play-circle-outline', cmd: { type: 'startTimer' } },
  { label: 'Read ingredients', icon: 'list', cmd: { type: 'ingredients' } },
  { label: '10-min timer', icon: 'timer-outline', cmd: { type: 'timer', minutes: 10 } },
  { label: 'Repeat', icon: 'refresh', cmd: { type: 'repeat' } },
];

/** Calm slow-breathing terracotta dot for the idle state. */
function BreathingDot() {
  const b = useSharedValue(0);
  useEffect(() => {
    b.value = withRepeat(withSequence(withTiming(1, { duration: 1600 }), withTiming(0, { duration: 1600 })), -1, true);
  }, [b]);
  const halo = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + b.value * 0.9 }],
    opacity: 0.28 - b.value * 0.2,
  }));
  const core = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + b.value * 0.25 }],
    opacity: 0.75 + b.value * 0.25,
  }));
  return (
    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: C.terra }, halo]} />
      <Animated.View style={[{ width: 14, height: 14, borderRadius: 7, backgroundColor: C.terra }, core]} />
    </View>
  );
}

export default function VoiceBar({
  state,
  supported,
  heard,
  onMic,
  onCommand,
}: {
  state: VoiceState;
  supported: boolean;
  heard: string;
  onMic: () => void;
  onCommand: (cmd: VoiceCommand, label: string) => void;
}) {
  const listening = state === 'listening';
  const ring = useSharedValue(0);
  const expand = useSharedValue(0);

  useEffect(() => {
    expand.value = withSpring(listening ? 1 : 0, { damping: 16, stiffness: 180 });
  }, [listening, expand]);

  useEffect(() => {
    if (listening) {
      ring.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1, false);
    } else {
      ring.value = withTiming(0, { duration: 200 });
    }
  }, [listening, ring]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + ring.value * 0.35 }],
    opacity: listening ? 0.5 - ring.value * 0.45 : 0,
  }));
  const pillStyle = useAnimatedStyle(() => ({
    paddingVertical: 12 + expand.value * 5,
    paddingHorizontal: 12 + expand.value * 3,
  }));

  const border =
    state === 'listening'
      ? 'rgba(107,142,120,0.65)'
      : state === 'thinking'
        ? 'rgba(232,161,60,0.45)'
        : state === 'speaking'
          ? 'rgba(217,93,57,0.6)'
          : C.cookLine;

  const status =
    state === 'idle'
      ? 'Say “Hey Simmer” or tap to speak'
      : state === 'listening'
        ? heard
          ? `“${heard}”`
          : supported
            ? 'Listening… try “How much garlic do I need?”'
            : 'Quick-command mode — tap a command below'
        : state === 'thinking'
          ? 'Thinking… fetching the answer'
          : 'Reading aloud…';

  const statusColor =
    state === 'idle' ? C.cookSoft : state === 'listening' ? '#9DBBA6' : state === 'thinking' ? C.amber : C.terra;

  const micBg = state === 'listening' ? C.sage : state === 'thinking' || state === 'speaking' ? C.amber : C.terra;
  const micIcon = state === 'listening' ? 'mic' : state === 'thinking' ? 'ellipsis-horizontal' : state === 'speaking' ? 'volume-high' : 'mic-outline';
  const micFg = state === 'idle' ? '#FFF' : C.ink;

  return (
    <Animated.View
      style={[
        {
          backgroundColor: C.cookSurface,
          borderRadius: 26,
          borderWidth: 1.5,
          borderColor: border,
          gap: 10,
          shadowColor: state === 'speaking' ? C.terra : state === 'listening' ? C.sage : '#000',
          shadowOpacity: state === 'idle' ? 0 : 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 0 },
          elevation: state === 'idle' ? 0 : 6,
        },
        pillStyle,
      ]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {QUICK.map((q) => (
          <Pressable
            key={q.label}
            onPress={() => onCommand(q.cmd, q.label)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: listening && !supported ? 'rgba(107,142,120,0.18)' : 'rgba(255,255,255,0.06)',
              borderWidth: 1,
              borderColor: listening && !supported ? 'rgba(107,142,120,0.5)' : C.cookLine,
              borderRadius: 999,
              paddingHorizontal: 13,
              paddingVertical: 9,
            }}
            accessibilityLabel={q.label}
          >
            <Ionicons name={q.icon as any} size={13} color={state === 'listening' ? '#9DBBA6' : C.amber} />
            <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.cookInk }}>{q.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {state === 'idle' ? (
          <BreathingDot />
        ) : state === 'thinking' ? (
          <Waveform active variant="wave" bars={24} height={26} colorA={C.terra} colorB={C.sage} />
        ) : state === 'speaking' ? (
          <Waveform active bars={12} height={24} colorA={C.amber} colorB={C.terra} />
        ) : (
          <Waveform active bars={18} height={28} colorA={C.terra} colorB={C.sage} />
        )}
        <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.med, fontSize: 11.5, lineHeight: 16, color: statusColor }}>
          {status}
        </Text>
        <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.sage }, ringStyle]} />
          <Pressable
            onPress={onMic}
            accessibilityLabel={listening ? 'Stop listening' : 'Start voice control'}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: micBg, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name={micIcon as any} size={22} color={micFg} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}
