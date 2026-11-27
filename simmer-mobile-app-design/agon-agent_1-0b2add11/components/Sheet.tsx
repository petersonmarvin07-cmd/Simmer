import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, runOnJS } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F } from '../lib/theme';

export default function Sheet({
  open,
  onClose,
  title,
  children,
  dark,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  dark?: boolean;
}) {
  const [render, setRender] = useState(open);
  const progress = useSharedValue(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (open) {
      setRender(true);
      progress.value = withTiming(1, { duration: 280 });
    } else {
      progress.value = withTiming(0, { duration: 220 }, (finished) => {
        if (finished) runOnJS(setRender)(false);
      });
    }
  }, [open, progress]);

  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value * 0.55 }));
  const panel = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 640 }],
  }));

  if (!render) return null;

  return (
    <Modal visible transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#14100C' }, backdrop]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close sheet" />
        </Animated.View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View
            style={[
              {
                backgroundColor: dark ? C.cookBg : C.bg,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                width: '100%',
                maxWidth: 560,
                alignSelf: 'center',
                maxHeight: '92%',
                paddingBottom: Math.max(insets.bottom, 14) + 8,
                borderWidth: dark ? 1 : 0,
                borderBottomWidth: 0,
                borderColor: C.cookLine,
              },
              panel,
            ]}
          >
            <View style={{ alignItems: 'center', paddingTop: 10 }}>
              <View style={{ width: 42, height: 5, borderRadius: 3, backgroundColor: dark ? C.cookLine : C.line }} />
            </View>
            {!!title && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 14, paddingBottom: 6 }}>
                <Text style={{ fontFamily: F.serif, fontSize: 21, color: dark ? C.cookInk : C.ink, flex: 1 }}>{title}</Text>
                <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: dark ? C.cookSurface : C.warm, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="close" size={17} color={dark ? C.cookSoft : C.inkSoft} />
                  </View>
                </Pressable>
              </View>
            )}
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
