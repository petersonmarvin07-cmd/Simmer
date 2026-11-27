import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R, shadow } from '../lib/theme';

/* Tactile pressable with a gentle spring scale. */
export function PressableScale({
  onPress,
  children,
  style,
  disabled,
  label,
}: {
  onPress?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  label?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => (s.value = withSpring(0.965, { damping: 18, stiffness: 320 }))}
      onPressOut={() => (s.value = withSpring(1, { damping: 16, stiffness: 300 }))}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  variant = 'terra',
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
  variant?: 'terra' | 'ink' | 'sage';
  small?: boolean;
}) {
  const selBg = variant === 'terra' ? C.terra : variant === 'ink' ? C.ink : C.sage;
  return (
    <PressableScale onPress={onPress} label={label}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: small ? 12 : 15,
          paddingVertical: small ? 8 : 10,
          borderRadius: R.chip,
          backgroundColor: selected ? selBg : C.surface,
          borderWidth: 1,
          borderColor: selected ? selBg : C.line,
        }}
      >
        {icon && <Ionicons name={icon as any} size={small ? 13 : 15} color={selected ? '#FFF' : C.inkSoft} />}
        <Text style={{ fontFamily: F.semi, fontSize: small ? 12.5 : 13.5, color: selected ? '#FFF' : C.ink }}>
          {label}
        </Text>
        {selected && variant === 'terra' && <Ionicons name="checkmark" size={13} color="#FFF" />}
      </View>
    </PressableScale>
  );
}

export function Tag({ label, tone = 'sage' }: { label: string; tone?: 'sage' | 'terra' | 'amber' | 'neutral' }) {
  const bg = tone === 'sage' ? C.sageTint : tone === 'terra' ? C.terraTint : tone === 'amber' ? C.amberTint : C.warm;
  const fg = tone === 'sage' ? C.sageDeep : tone === 'terra' ? C.terraDeep : tone === 'amber' ? '#9A6A1B' : C.inkSoft;
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 7, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: F.semi, fontSize: 11, color: fg }}>{label}</Text>
    </View>
  );
}

export function SectionHead({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 20, color: C.ink }}>{title}</Text>
        {!!subtitle && <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.inkSoft, marginTop: 2 }}>{subtitle}</Text>}
      </View>
      {!!action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.terra }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function IconCircle({
  name,
  onPress,
  size = 40,
  bg = C.surface,
  color = C.ink,
  border,
  label,
}: {
  name: string;
  onPress?: () => void;
  size?: number;
  bg?: string;
  color?: string;
  border?: boolean;
  label?: string;
}) {
  return (
    <PressableScale onPress={onPress} label={label ?? name}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: border ? 1 : 0,
          borderColor: C.line,
        }}
      >
        <Ionicons name={name as any} size={size * 0.48} color={color} />
      </View>
    </PressableScale>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  cta,
  onCta,
}: {
  icon: string;
  title: string;
  body: string;
  cta?: string;
  onCta?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 32, paddingVertical: 36, gap: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.warm, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <Ionicons name={icon as any} size={28} color={C.inkFaint} />
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 18, color: C.ink, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 13.5, color: C.inkSoft, textAlign: 'center', lineHeight: 20 }}>{body}</Text>
      {!!cta && (
        <PressableScale onPress={onCta} style={{ marginTop: 10 }}>
          <View style={{ backgroundColor: C.terra, paddingHorizontal: 20, paddingVertical: 12, borderRadius: R.chip, ...shadow.terra }}>
            <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: '#FFF' }}>{cta}</Text>
          </View>
        </PressableScale>
      )}
    </View>
  );
}

export function Segmented({
  options,
  value,
  onChange,
  dark,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  dark?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: dark ? C.cookSurface : C.warm,
        borderRadius: 14,
        padding: 4,
        borderWidth: dark ? 1 : 0,
        borderColor: C.cookLine,
      }}
    >
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 10,
              alignItems: 'center',
              backgroundColor: active ? (dark ? C.terra : C.surface) : 'transparent',
              ...(active && !dark ? shadow.soft : {}),
            }}
          >
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: active ? (dark ? '#FFF' : C.ink) : dark ? C.cookSoft : C.inkSoft }}>
              {o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  tone = 'terra',
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: string;
  tone?: 'terra' | 'ink' | 'sage';
  style?: StyleProp<ViewStyle>;
}) {
  const bg = tone === 'terra' ? C.terra : tone === 'ink' ? C.ink : C.sage;
  return (
    <PressableScale onPress={onPress} style={style} label={label}>
      <View
        style={{
          backgroundColor: bg,
          borderRadius: 18,
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          ...(tone === 'terra' ? shadow.terra : shadow.soft),
        }}
      >
        {!!icon && <Ionicons name={icon as any} size={18} color="#FFF" />}
        <Text style={{ fontFamily: F.bold, fontSize: 15.5, color: '#FFF' }}>{label}</Text>
      </View>
    </PressableScale>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { paddingHorizontal: 20 },
});
