import React from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInUp, FadeOutDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Fraunces_400Regular } from '@expo-google-fonts/fraunces/400Regular';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_600SemiBold_Italic } from '@expo-google-fonts/fraunces/600SemiBold_Italic';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';

import { StoreProvider, useStore } from './lib/store';
import { RootStackParamList, TabParamList, navigationRef } from './lib/navigation';
import { C, F, shadow } from './lib/theme';
import { SimmerMark } from './components/Logo';
import ImportSheet from './components/ImportSheet';
import { FloatingTimers } from './components/TimerBits';
import DiscoverScreen from './screens/DiscoverScreen';
import CookbookScreen from './screens/CookbookScreen';
import PlannerScreen from './screens/PlannerScreen';
import GroceryScreen from './screens/GroceryScreen';
import RecipeDetailScreen from './screens/RecipeDetailScreen';
import FolderScreen from './screens/FolderScreen';
import CookModeScreen from './screens/CookModeScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

const TAB_META: Record<string, { icon: string; active: string; label: string }> = {
  Discover: { icon: 'compass-outline', active: 'compass', label: 'Discover' },
  Cookbook: { icon: 'book-outline', active: 'book', label: 'My Cookbook' },
  Planner: { icon: 'calendar-outline', active: 'calendar', label: 'Meal Plan' },
  Grocery: { icon: 'basket-outline', active: 'basket', label: 'Grocery List' },
};

function TabButton({ name, focused, onPress }: { name: string; focused: boolean; onPress: () => void }) {
  const { grocery } = useStore();
  const meta = TAB_META[name];
  const badge = name === 'Grocery' ? grocery.filter((g) => !g.checked && !g.haveAtHome).length : 0;
  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 }} accessibilityRole="button" accessibilityLabel={meta.label}>
      <View>
        <Ionicons name={(focused ? meta.active : meta.icon) as any} size={23} color={focused ? C.terra : C.inkFaint} />
        {badge > 0 && (
          <View style={{ position: 'absolute', top: -5, right: -9, backgroundColor: C.terra, borderRadius: 999, minWidth: 17, paddingHorizontal: 4, paddingVertical: 1, alignItems: 'center', borderWidth: 1.5, borderColor: C.surface }}>
            <Text style={{ fontFamily: F.bold, fontSize: 9, color: '#FFF' }}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={{ fontFamily: focused ? F.semi : F.med, fontSize: 9.5, color: focused ? C.terra : C.inkFaint }}>{meta.label}</Text>
    </Pressable>
  );
}

function SimmerTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { setImportOpen } = useStore();
  const plusScale = useSharedValue(1);
  const plusAnim = useAnimatedStyle(() => ({ transform: [{ scale: plusScale.value }] }));
  const routes = state.routes;

  const renderTab = (i: number) => {
    const route = routes[i];
    const focused = state.index === i;
    return (
      <TabButton
        key={route.key}
        name={route.name}
        focused={focused}
        onPress={() => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name as any);
        }}
      />
    );
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: C.surface,
        borderTopWidth: 1,
        borderColor: C.line,
        paddingTop: 9,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingHorizontal: 6,
        shadowColor: '#4A3A2B',
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: -6 },
        elevation: 12,
      }}
    >
      {renderTab(0)}
      {renderTab(1)}
      <View style={{ flex: 1.1, alignItems: 'center' }}>
        <Pressable
          onPress={() => setImportOpen(true)}
          onPressIn={() => (plusScale.value = withSpring(0.92, { damping: 14, stiffness: 320 }))}
          onPressOut={() => (plusScale.value = withSpring(1, { damping: 12, stiffness: 260 }))}
          accessibilityRole="button"
          accessibilityLabel="Add a recipe — import, scan or create with AI"
        >
          <Animated.View
            style={[
              {
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: C.terra,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -26,
                borderWidth: 4,
                borderColor: C.bg,
                ...shadow.terra,
              },
              plusAnim,
            ]}
          >
            <Ionicons name="add" size={28} color="#FFF" />
          </Animated.View>
        </Pressable>
        <Text style={{ fontFamily: F.med, fontSize: 9.5, color: C.inkFaint, marginTop: 2 }}>Add recipe</Text>
      </View>
      {renderTab(2)}
      {renderTab(3)}
    </View>
  );
}

function TabNavigator() {
  return (
    <Tabs.Navigator tabBar={(props) => <SimmerTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="Discover" component={DiscoverScreen} />
      <Tabs.Screen name="Cookbook" component={CookbookScreen} />
      <Tabs.Screen name="Planner" component={PlannerScreen} />
      <Tabs.Screen name="Grocery" component={GroceryScreen} />
    </Tabs.Navigator>
  );
}

function ToastHost() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <Animated.View
      key={toast.key}
      entering={FadeInUp.duration(240)}
      exiting={FadeOutDown.duration(200)}
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 172,
        alignSelf: 'center',
        maxWidth: '92%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: C.ink,
        borderRadius: 999,
        paddingHorizontal: 17,
        paddingVertical: 12,
        ...shadow.lift,
      }}
    >
      <Ionicons name={toast.icon as any} size={16} color={C.amber} />
      <Text style={{ fontFamily: F.semi, fontSize: 13, color: '#FFF', flexShrink: 1 }}>{toast.msg}</Text>
    </Animated.View>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: C.bg, primary: C.terra, card: C.surface, text: C.ink, border: C.line },
};

function AppInner() {
  const { ready } = useStore();
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    Fraunces_400Regular,
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Fraunces_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded || !ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <SimmerMark size={72} />
        <Text style={{ fontFamily: 'Fraunces_600SemiBold_Italic', fontSize: 22, color: C.ink }}>Simmer</Text>
        <ActivityIndicator color={C.terra} />
        <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: C.inkSoft }}>Warming the pot…</Text>
      </View>
    );
  }

  const isWeb = Platform.OS === 'web';

  return (
    <View style={{ flex: 1, backgroundColor: isWeb ? '#EDE6DC' : C.bg, alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: isWeb ? 560 : (undefined as any),
          backgroundColor: C.bg,
          ...(isWeb ? { shadowColor: '#3A2E22', shadowOpacity: 0.18, shadowRadius: 44, shadowOffset: { width: 0, height: 0 } } : {}),
        }}
      >
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <StatusBar style="dark" />
          <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
            <Stack.Screen name="Tabs" component={TabNavigator} />
            <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
            <Stack.Screen name="Folder" component={FolderScreen} />
            <Stack.Screen name="CookMode" component={CookModeScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          </Stack.Navigator>
        </NavigationContainer>
        <ImportSheet />
        <FloatingTimers />
        <ToastHost />
      </View>
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <AppInner />
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
