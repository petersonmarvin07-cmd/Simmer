import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import Animated, {
  FadeInUp,
  FadeOutDown,
  SharedValue,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import VoiceBar, { VoiceState } from '../components/VoiceBar';
import Waveform from '../components/Waveform';
import Sheet from '../components/Sheet';
import { TimerChip, TimerTray } from '../components/TimerBits';
import { CommunityWall } from './RecipeDetailScreen';
import { PrimaryButton, Segmented } from '../components/ui';
import { tapHaptic, useStore } from '../lib/store';
import { Recognizer, VoiceCommand, createRecognizer, parseCommand, speak, stopSpeaking } from '../lib/voice';
import { C, F, fmtQty } from '../lib/theme';
import IMAGES from '../lib/images';
import { CommunityPost, Ingredient } from '../lib/types';

/* ------------------------- gram conversion helper ------------------------- */

const GRAM_PER_TBSP: [RegExp, number][] = [
  [/butter/, 14],
  [/oil/, 13],
  [/sugar/, 12],
  [/flour/, 8],
  [/honey|maple|syrup/, 20],
  [/cream|milk|stock|wine|water|juice|vinegar/, 15],
];

function toGrams(ing: Ingredient, mult: number): number | null {
  const q = ing.qty * mult;
  const unit = ing.unit.toLowerCase();
  const name = ing.name.toLowerCase();
  const per = GRAM_PER_TBSP.find(([re]) => re.test(name))?.[1] ?? 12;
  if (unit === 'tbsp') return Math.round(q * per);
  if (unit === 'tsp') return Math.round((q * per) / 3);
  if (unit === 'cup' || unit === 'cups') return Math.round(q * per * 16);
  if (unit === 'ml') return Math.round(q);
  return null;
}

/* ------------------------------ step carousel ----------------------------- */

function PageCard({
  index,
  w,
  h,
  scrollX,
  active,
  glow,
  children,
}: {
  index: number;
  w: number;
  h: number;
  scrollX: SharedValue<number>;
  active: boolean;
  glow: SharedValue<number>;
  children: React.ReactNode;
}) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (active) {
      pop.value = 0;
      pop.value = withSpring(1, { damping: 14, stiffness: 170 });
    }
  }, [active, pop]);

  // past / upcoming steps dim + shrink slightly; current step is full contrast
  const outer = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(scrollX.value / w - index));
    const t = 1 - d;
    return { opacity: 0.45 + 0.55 * t, transform: [{ scale: 0.94 + 0.06 * t }] };
  });
  const inner = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - pop.value) * 16 }] }));
  // warm amber glow outlines the active card while Simmer is speaking
  const glowStyle = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(scrollX.value / w - index));
    const g = glow.value * (1 - d);
    return {
      shadowOpacity: g * 0.55,
      borderColor: interpolateColor(g, [0, 1], ['rgba(234,227,216,1)', 'rgba(232,161,60,1)']),
    };
  });

  return (
    <Animated.View style={[{ width: w, height: h > 0 ? h : undefined, paddingHorizontal: 14, paddingVertical: 6 }, outer]}>
      <Animated.View
        style={[
          {
            flex: 1,
            backgroundColor: C.bg,
            borderRadius: 26,
            borderWidth: 1.5,
            padding: 22,
            shadowColor: C.amber,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 0 },
            elevation: 8,
          },
          glowStyle,
        ]}
      >
        <Animated.View style={[{ flex: 1 }, inner]}>{children}</Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function AwakeDot() {
  const b = useSharedValue(0);
  useEffect(() => {
    b.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(0, { duration: 1400 })), -1, true);
  }, [b]);
  const s = useAnimatedStyle(() => ({ opacity: 0.5 + b.value * 0.5, transform: [{ scale: 0.85 + b.value * 0.3 }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.sage }, s]} />;
}

const STATE_META: { key: VoiceState; label: string; icon: string }[] = [
  { key: 'idle', label: 'Idle', icon: 'moon-outline' },
  { key: 'listening', label: 'Listen', icon: 'mic-outline' },
  { key: 'thinking', label: 'Think', icon: 'ellipsis-horizontal' },
  { key: 'speaking', label: 'Speak', icon: 'volume-high-outline' },
];

const HELP_ROWS: { icon: string; cmd: string; desc: string }[] = [
  { icon: 'arrow-forward', cmd: '“Next step” / “Go back”', desc: 'Glide through the recipe with spring transitions' },
  { icon: 'refresh', cmd: '“Repeat”', desc: 'Read the current step aloud again' },
  { icon: 'list', cmd: '“Read ingredients”', desc: 'Open the drawer with 1x / 2x / 3x scaling' },
  { icon: 'help-circle-outline', cmd: '“How much garlic do I need?”', desc: 'Pop a glanceable quick-answer card' },
  { icon: 'timer-outline', cmd: '“Set a 12-minute timer”', desc: 'Dock a ticking ring into the timers bar' },
  { icon: 'play-circle-outline', cmd: '“Start timer”', desc: 'Start this step’s highlighted duration' },
  { icon: 'scale-outline', cmd: '“Convert to grams”', desc: 'Metric conversion, read aloud' },
  { icon: 'ribbon-outline', cmd: '“Finish”', desc: 'Jump to the Cooked It wall' },
];

/* --------------------------------- screen --------------------------------- */

export default function CookModeScreen({ route, navigation }: any) {
  const { id } = route.params;
  const { getRecipe, timers, startTimer, addCooked, cooked, showToast } = useStore();
  const recipe = getRecipe(id);

  const [w, setW] = useState(Math.min(Dimensions.get('window').width, 560));
  const [h, setH] = useState(0);
  const [idx, setIdx] = useState(0);
  const [scale, setScale] = useState('1x');
  const [ingOpen, setIngOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [autoRead, setAutoRead] = useState(true);
  const [micOn, setMicOn] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'speaking'>('idle');
  const [heard, setHeard] = useState('');
  const [answer, setAnswer] = useState<{ label: string; text: string; sub?: string } | null>(null);

  const vState: VoiceState = phase === 'speaking' ? 'speaking' : phase === 'thinking' ? 'thinking' : micOn ? 'listening' : 'idle';

  const listRef = useRef<FlatList>(null);
  const scrollX = useSharedValue(0);
  const glow = useSharedValue(0);
  const onScroll = (e: any) => {
    scrollX.value = e.nativeEvent.contentOffset.x;
  };

  const steps = recipe?.steps ?? [];
  const pageCount = steps.length + 1;
  const shortTitle = (recipe?.title ?? '').split(' ').slice(0, 3).join(' ');
  const mult = parseInt(scale, 10);

  const stateRef = useRef({ idx, scale, micOn, autoRead });
  stateRef.current = { idx, scale, micOn, autoRead };
  const recognizerRef = useRef<Recognizer | null>(null);
  const execRef = useRef<(cmd: VoiceCommand) => void>(() => {});
  const cardTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakStart = useRef(0);
  const demoToken = useRef(0);

  useEffect(() => {
    glow.value = withTiming(vState === 'speaking' ? 1 : 0, { duration: 320 });
  }, [vState, glow]);

  /* wake-lock: keep the screen on while cooking */
  useEffect(() => {
    Promise.resolve(activateKeepAwakeAsync('simmer-cook')).catch(() => {});
    let lock: any = null;
    if (Platform.OS === 'web') {
      (navigator as any).wakeLock
        ?.request?.('screen')
        .then((l: any) => {
          lock = l;
        })
        .catch(() => {});
    }
    return () => {
      Promise.resolve(deactivateKeepAwake('simmer-cook')).catch(() => {});
      try {
        lock?.release?.().catch(() => {});
      } catch {
        /* noop */
      }
    };
  }, []);

  const endSpeaking = () => {
    setPhase((p) => (p === 'speaking' ? 'idle' : p));
  };

  const dismissAnswer = () => {
    if (cardTimeout.current) clearTimeout(cardTimeout.current);
    if (stateTimeout.current) clearTimeout(stateTimeout.current);
    setAnswer(null);
    setPhase('idle');
  };

  /** Speaking state: amber glow + quick-answer card that auto-dismisses after 4s. */
  const say = (text: string, card: { label: string; text: string; sub?: string } | null = null) => {
    if (cardTimeout.current) clearTimeout(cardTimeout.current);
    if (stateTimeout.current) clearTimeout(stateTimeout.current);
    setAnswer(card);
    setPhase('speaking');
    speakStart.current = Date.now();
    speak(text, () => {
      // keep the speaking glow up for at least a beat, even if TTS ends instantly
      const wait = Math.max(0, 1600 - (Date.now() - speakStart.current));
      stateTimeout.current = setTimeout(endSpeaking, wait);
    });
    cardTimeout.current = setTimeout(() => {
      setAnswer(null);
      endSpeaking();
    }, 4000);
  };

  const goTo = (i: number, read = true) => {
    const clamped = Math.max(0, Math.min(pageCount - 1, i));
    tapHaptic();
    setIdx(clamped);
    try {
      listRef.current?.scrollToIndex({ index: clamped, animated: true });
    } catch {
      listRef.current?.scrollToOffset({ offset: clamped * w, animated: true });
    }
    if (read && stateRef.current.autoRead && recipe) {
      if (clamped < steps.length) say(`Step ${clamped + 1}. ${steps[clamped].text}`);
      else say('Recipe complete. Beautiful work. Add your photo to the Cooked It wall.');
    }
  };

  const readIngredients = () => {
    if (!recipe) return;
    const m = parseInt(stateRef.current.scale, 10);
    const list = recipe.ingredients.map((i) => `${fmtQty(i.qty * m)} ${i.unit} ${i.name}`).join('. ');
    say(`Ingredients, times ${m}. ${list}`, {
      label: 'Ingredients',
      text: `${recipe.ingredients.length} items`,
      sub: `Scaled ${m}x for ${recipe.servings * m} servings · reading aloud`,
    });
  };

  const answerQuery = (query: string) => {
    if (!recipe) return;
    const words = query.split(/\s+/).filter((x) => x.length > 2 && !['the', 'for', 'this', 'need'].includes(x));
    const hit =
      recipe.ingredients.find((i) => words.some((wd) => i.name.toLowerCase().includes(wd))) ??
      (words.length ? undefined : recipe.ingredients[0]);
    if (hit) {
      const amount = `${fmtQty(hit.qty * mult)} ${hit.unit} ${hit.name}`.replace(/\s+/g, ' ').trim();
      say(`You need ${amount}.`, { label: 'Quick answer', text: amount, sub: `For ${recipe.servings * mult} servings` });
    } else {
      say('That is not in this recipe. Try saying read ingredients.', {
        label: 'Hmm…',
        text: 'Not in this recipe',
        sub: 'Try “read ingredients”',
      });
    }
  };

  const convertGrams = () => {
    if (!recipe) return;
    const hit = recipe.ingredients.map((i) => ({ i, g: toGrams(i, mult) })).find((x) => x.g !== null);
    if (hit && hit.g !== null) {
      const short = hit.i.name.split(',')[0];
      say(`${short}: ${fmtQty(hit.i.qty * mult)} ${hit.i.unit} is about ${hit.g} grams.`, {
        label: 'Gram conversion',
        text: `${short} ≈ ${hit.g} g`,
        sub: `${fmtQty(hit.i.qty * mult)} ${hit.i.unit} → metric`,
      });
    } else {
      say('Everything in this recipe is already metric.', { label: 'Gram conversion', text: 'Already in grams ✓' });
    }
  };

  const dockStepTimer = (index: number) => {
    const s = steps[index];
    if (!s?.timerMin || !recipe) return;
    const label = `Step ${index + 1} · ${shortTitle}`;
    startTimer(label, s.timerMin);
    say(`${s.timerMin} minute timer started.`, {
      label: 'Timer docked',
      text: `${s.timerMin}:00`,
      sub: `Step ${index + 1} · ticking in your timers bar`,
    });
  };

  const execute = (cmd: VoiceCommand) => {
    const { idx: cur } = stateRef.current;
    switch (cmd.type) {
      case 'next':
        goTo(cur + 1);
        break;
      case 'prev':
        goTo(cur - 1);
        break;
      case 'repeat':
        if (recipe) say(cur < steps.length ? `Step ${cur + 1}. ${steps[cur].text}` : 'Recipe complete.');
        break;
      case 'ingredients':
        setIngOpen(true);
        readIngredients();
        break;
      case 'timer':
        startTimer(`Voice · ${cmd.minutes} min`, cmd.minutes);
        say(`Setting a ${cmd.minutes} minute timer.`, {
          label: 'Timer docked',
          text: `${cmd.minutes}:00`,
          sub: 'Ticking in your timers bar',
        });
        break;
      case 'startTimer':
        dockStepTimer(cur);
        break;
      case 'answer':
        answerQuery(cmd.query);
        break;
      case 'convert':
        convertGrams();
        break;
      case 'finish':
        goTo(pageCount - 1);
        break;
      default:
        showToast('Try “next step”, “how much garlic” or “set 12-min timer”', 'help-circle');
        setPhase('idle');
    }
  };
  execRef.current = execute;

  useEffect(() => {
    recognizerRef.current = createRecognizer({
      onInterim: (t) => setHeard(t),
      onFinal: (t) => {
        setHeard(t);
        setPhase('thinking');
        setTimeout(() => execRef.current(parseCommand(t)), 650);
        setTimeout(() => setHeard(''), 2600);
      },
      onEnd: () => {
        if (stateRef.current.micOn) recognizerRef.current?.start();
      },
    });
    return () => {
      recognizerRef.current?.stop();
      stopSpeaking();
      if (cardTimeout.current) clearTimeout(cardTimeout.current);
      if (stateTimeout.current) clearTimeout(stateTimeout.current);
    };
  }, []);

  const supported = recognizerRef.current?.supported ?? false;

  const toggleMic = () => {
    tapHaptic();
    if (micOn) {
      recognizerRef.current?.stop();
      setHeard('');
      setMicOn(false);
    } else {
      setMicOn(true);
      if (supported) recognizerRef.current?.start();
      else showToast('Mic unavailable here — quick commands work everywhere', 'information-circle');
    }
  };

  /** Prototype state-switcher: preview each voice state interactively. */
  const demoState = (s: VoiceState) => {
    tapHaptic();
    demoToken.current += 1;
    const token = demoToken.current;
    if (s === 'idle') {
      recognizerRef.current?.stop();
      setHeard('');
      setMicOn(false);
      dismissAnswer();
    } else if (s === 'listening') {
      setMicOn(true);
      setPhase('idle');
      if (supported) recognizerRef.current?.start();
    } else if (s === 'thinking') {
      setPhase('thinking');
      setTimeout(() => {
        if (demoToken.current === token) setPhase((p) => (p === 'thinking' ? 'idle' : p));
      }, 1900);
    } else if (s === 'speaking' && recipe) {
      const ing = recipe.ingredients.find((i) => /garlic/.test(i.name.toLowerCase())) ?? recipe.ingredients[0];
      const amount = `${fmtQty(ing.qty * mult)} ${ing.unit} ${ing.name}`.replace(/\s+/g, ' ').trim();
      say(`You need ${amount}.`, { label: 'Quick answer', text: amount, sub: `For ${recipe.servings * mult} servings` });
    }
  };

  const myPosts: CommunityPost[] = useMemo(
    () => cooked.filter((c) => c.recipeId === id).map((c) => ({ id: c.id, user: 'You', photo: c.photo, likes: 0, mine: true })),
    [cooked, id],
  );

  if (!recipe) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.cookBg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.cookInk, fontFamily: F.serif, fontSize: 18 }}>Recipe not found</Text>
        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={{ color: C.terra, fontFamily: F.semi }}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const posts = [...myPosts, ...recipe.community];
  const sharePhotos = [recipe.image, 'kitchen', 'ingredients', 'table'];

  const renderPage = ({ index }: { index: number }) => {
    if (index < steps.length) {
      const s = steps[index];
      const label = `Step ${index + 1} · ${shortTitle}`;
      const t = timers.find((x) => x.label === label);
      return (
        <PageCard index={index} w={w} h={h} scrollX={scrollX} active={index === idx} glow={glow}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 11.5, letterSpacing: 2.4, color: C.terraDeep, marginBottom: 12 }}>
              STEP {index + 1} OF {steps.length}
            </Text>
            <Text style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 37, color: C.ink }}>
              {s.text}
              {!!s.timerMin && (
                <Text
                  onPress={() => dockStepTimer(index)}
                  style={{ backgroundColor: C.amberTint, color: C.terraDeep, fontFamily: F.bold }}
                  accessibilityLabel={`Start ${s.timerMin} minute timer`}
                >
                  {'  '}⏱ {s.timerMin} mins{'  '}
                </Text>
              )}
            </Text>
            {!!s.tip && (
              <View style={{ flexDirection: 'row', gap: 10, backgroundColor: C.sageTint, borderWidth: 1, borderColor: 'rgba(107,142,120,0.4)', borderRadius: 16, padding: 14, marginTop: 18 }}>
                <Ionicons name="bulb-outline" size={17} color={C.sageDeep} />
                <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.sageDeep }}>{s.tip}</Text>
              </View>
            )}
            {!!s.timerMin && (
              <View style={{ marginTop: 18, alignItems: 'flex-start', gap: 8 }}>
                {t ? (
                  <TimerChip t={t} dark={false} />
                ) : (
                  <Pressable
                    onPress={() => dockStepTimer(index)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: C.terra, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: 'rgba(217,93,57,0.06)' }}
                    accessibilityLabel={`Start ${s.timerMin} minute timer`}
                  >
                    <Ionicons name="timer-outline" size={18} color={C.terra} />
                    <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.terraDeep }}>Start {s.timerMin}:00 timer</Text>
                  </Pressable>
                )}
                <Text style={{ fontFamily: F.body, fontSize: 11, color: C.inkFaint }}>
                  Tap the highlighted duration — or say “start timer”
                </Text>
              </View>
            )}
          </ScrollView>
        </PageCard>
      );
    }
    return (
      <PageCard index={index} w={w} h={h} scrollX={scrollX} active={index === idx} glow={glow}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Ionicons name="ribbon" size={22} color={C.terra} />
            <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>You cooked it!</Text>
          </View>
          <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.inkSoft, marginBottom: 16 }}>
            {recipe.title} — done and dusted. See how other home cooks plated it, then add yours.
          </Text>
          <CommunityWall posts={posts} />
          <View style={{ marginTop: 18, gap: 10 }}>
            <PrimaryButton label="Add your photo" icon="camera" onPress={() => setShareOpen(true)} />
            <Pressable onPress={() => navigation.goBack()} style={{ alignSelf: 'center', paddingVertical: 8 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.inkSoft }}>Back to recipe</Text>
            </Pressable>
          </View>
        </ScrollView>
      </PageCard>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.cookBg }} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      {/* top bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, gap: 10 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityLabel="Exit Cook Mode">
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={18} color={C.cookSoft} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 13.5, color: C.cookInk, textAlign: 'center' }}>
            {recipe.title}
          </Text>
          <Text style={{ fontFamily: F.med, fontSize: 9.5, letterSpacing: 1.6, color: C.terra, textAlign: 'center', marginTop: 1 }}>COOK MODE</Text>
        </View>
        <Pressable onPress={() => { setAutoRead((v) => !v); if (autoRead) stopSpeaking(); }} hitSlop={8} accessibilityLabel="Toggle read-aloud">
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: autoRead ? 'rgba(217,93,57,0.18)' : C.cookSurface, borderWidth: 1, borderColor: autoRead ? C.terra : C.cookLine, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={autoRead ? 'volume-high' : 'volume-mute'} size={17} color={autoRead ? C.terra : C.cookSoft} />
          </View>
        </Pressable>
        <Pressable onPress={() => setIngOpen(true)} hitSlop={8} accessibilityLabel="Open ingredients">
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="list" size={17} color={C.cookSoft} />
          </View>
        </Pressable>
      </View>

      {/* wake-lock badge + help pill */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
          <AwakeDot />
          <Text style={{ fontFamily: F.med, fontSize: 10, color: C.cookSoft }}>
            Screen Awake • {micOn ? 'Voice Active' : 'Voice Ready'}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setHelpOpen(true)} accessibilityLabel="Voice command reference" hitSlop={6}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 }}>
            <Ionicons name="help-circle-outline" size={13} color={C.amber} />
            <Text style={{ fontFamily: F.semi, fontSize: 10, color: C.cookSoft }}>Commands</Text>
          </View>
        </Pressable>
      </View>

      {/* interactive voice-state switcher */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, gap: 6 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 8.5, letterSpacing: 1.6, color: C.cookSoft, marginRight: 2 }}>VOICE STATE</Text>
        {STATE_META.map((s) => {
          const active = vState === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => demoState(s.key)}
              accessibilityLabel={`Preview ${s.label} state`}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 6, borderRadius: 999, backgroundColor: active ? 'rgba(217,93,57,0.2)' : C.cookSurface, borderWidth: 1, borderColor: active ? C.terra : C.cookLine }}
            >
              <Ionicons name={s.icon as any} size={11} color={active ? C.terra : C.cookSoft} />
              <Text style={{ fontFamily: F.semi, fontSize: 9.5, color: active ? C.terra : C.cookSoft }}>{s.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* progress */}
      <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 20, paddingTop: 10 }}>
        {Array.from({ length: pageCount }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= idx ? C.terra : C.cookLine }} />
        ))}
      </View>

      {/* persistent active timers bar — rings dock here with a spring */}
      <TimerTray />

      {/* spring carousel of alabaster step cards */}
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          setW(e.nativeEvent.layout.width);
          setH(e.nativeEvent.layout.height);
        }}
      >
        <FlatList
          ref={listRef}
          data={Array.from({ length: pageCount }, (_, i) => i)}
          keyExtractor={(i) => `page-${i}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          getItemLayout={(_, index) => ({ length: w, offset: w * index, index })}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / w);
            if (i !== idx) {
              setIdx(i);
              if (autoRead) {
                if (i < steps.length) say(`Step ${i + 1}. ${steps[i].text}`);
                else say('Recipe complete. Add your photo to the Cooked It wall.');
              }
            }
          }}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({ offset: info.index * w, animated: true });
          }}
          renderItem={renderPage}
        />
      </View>

      {/* prev / next */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
        <Pressable onPress={() => goTo(idx - 1)} disabled={idx === 0} accessibilityLabel="Previous step">
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, alignItems: 'center', justifyContent: 'center', opacity: idx === 0 ? 0.35 : 1 }}>
            <Ionicons name="chevron-back" size={22} color={C.cookInk} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          {idx < pageCount - 1 ? (
            <PrimaryButton label={idx === steps.length - 1 ? 'Finish — Cooked It' : 'Next step'} icon="arrow-forward" onPress={() => goTo(idx + 1)} />
          ) : (
            <PrimaryButton label="Done — back to recipe" icon="checkmark" tone="sage" onPress={() => navigation.goBack()} />
          )}
        </View>
      </View>

      {/* floating voice pill */}
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <VoiceBar
          state={vState}
          supported={supported}
          heard={heard}
          onMic={toggleMic}
          onCommand={(cmd, label) => {
            setHeard(label);
            setTimeout(() => setHeard(''), 2000);
            execute(cmd);
          }}
        />
      </View>

      {/* glanceable quick-answer card — auto-dismisses after 4s */}
      {answer && (
        <Animated.View
          entering={FadeInUp.springify().damping(15).stiffness(180)}
          exiting={FadeOutDown.duration(180)}
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 216,
            backgroundColor: C.bg,
            borderRadius: 22,
            borderWidth: 1.5,
            borderColor: C.amber,
            padding: 16,
            shadowColor: C.terra,
            shadowOpacity: 0.45,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 6 },
            elevation: 10,
          }}
        >
          <Pressable onPress={dismissAnswer} accessibilityLabel="Dismiss answer">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Waveform active bars={9} height={18} colorA={C.amber} colorB={C.terra} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.bold, fontSize: 10.5, letterSpacing: 1.6, color: C.terraDeep, textTransform: 'uppercase' }}>
                {answer.label}
              </Text>
              <Ionicons name="close-circle" size={18} color={C.inkFaint} />
            </View>
            <Text numberOfLines={2} style={{ fontFamily: F.serifBold, fontSize: 32, lineHeight: 38, color: C.ink, marginTop: 8 }}>
              {answer.text}
            </Text>
            {!!answer.sub && <Text style={{ fontFamily: F.med, fontSize: 12, color: C.inkSoft, marginTop: 4 }}>{answer.sub}</Text>}
          </Pressable>
        </Animated.View>
      )}

      {/* ingredients drawer */}
      <Sheet open={ingOpen} onClose={() => setIngOpen(false)} title="Ingredients" dark>
        <View style={{ paddingHorizontal: 22, gap: 14 }}>
          <Segmented options={['1x', '2x', '3x']} value={scale} onChange={setScale} dark />
          <ScrollView style={{ maxHeight: 340 }}>
            {recipe.ingredients.map((ing, i) => (
              <View key={ing.name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: i === recipe.ingredients.length - 1 ? 0 : 1, borderColor: C.cookLine }}>
                <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.amber, width: 86, fontVariant: ['tabular-nums'] }}>
                  {fmtQty(ing.qty * mult)} {ing.unit}
                </Text>
                <Text style={{ flex: 1, fontFamily: F.med, fontSize: 14.5, color: C.cookInk }}>{ing.name}</Text>
              </View>
            ))}
          </ScrollView>
          <PrimaryButton label={`Read aloud · ${scale}`} icon="volume-high" onPress={readIngredients} />
        </View>
      </Sheet>

      {/* share sheet */}
      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title="Share your cook" dark>
        <View style={{ paddingHorizontal: 22, gap: 14 }}>
          <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.cookSoft }}>
            Pick the shot that looks most like your plate — it joins the community wall instantly.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {sharePhotos.map((p) => (
              <Pressable
                key={p}
                onPress={() => {
                  addCooked(recipe.id, p);
                  setShareOpen(false);
                  showToast('Added to the Cooked It wall', 'camera');
                  say('Added to your community wall. Nice cooking.');
                }}
                style={{ width: '47%', aspectRatio: 1.25, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.cookLine }}
              >
                <Image source={IMAGES[p]} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                <View style={{ position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(20,15,10,0.7)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                  <Ionicons name="add-circle" size={12} color={C.amber} />
                  <Text style={{ fontFamily: F.semi, fontSize: 10.5, color: '#FFF' }}>Use this shot</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </Sheet>

      {/* voice command quick reference */}
      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title="Talk to Simmer" dark>
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingHorizontal: 22, gap: 12, paddingBottom: 8 }}>
          {HELP_ROWS.map((h) => (
            <View key={h.cmd} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.cookSurface, borderWidth: 1, borderColor: C.cookLine, borderRadius: 16, padding: 13 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(232,161,60,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={h.icon as any} size={16} color={C.amber} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.cookInk }}>{h.cmd}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.cookSoft, marginTop: 2 }}>{h.desc}</Text>
              </View>
            </View>
          ))}
          <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.cookSoft, textAlign: 'center', paddingVertical: 6 }}>
            Your screen stays awake while Cook Mode is open — messy hands welcome.
          </Text>
        </ScrollView>
      </Sheet>
    </SafeAreaView>
  );
}
