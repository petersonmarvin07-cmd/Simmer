import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Sheet from './Sheet';
import { RowCard } from './RecipeCard';
import { Chip, PrimaryButton, Tag } from './ui';
import { SimmerMark } from './Logo';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import { AI_POOL, IMPORT_POOL, SCAN_RECIPE } from '../lib/data';
import { Recipe } from '../lib/types';
import { C, F, R } from '../lib/theme';

type Flow = 'menu' | 'link' | 'scan' | 'ai';

const LINK_STAGES = ['Fetching post…', 'Transcribing audio…', 'Extracting ingredients…', 'Plating your recipe…'];
const SCAN_STAGES = ['Detecting text…', 'Reading handwriting…', 'Structuring recipe…'];
const AI_STAGES = ['Understanding your craving…', 'Balancing flavors & macros…', 'Writing step-by-step…'];

function OptionRow({ icon, tint, iconColor, title, desc, onPress }: { icon: string; tint: string; iconColor: string; title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 }}>
      <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon as any} size={21} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 15.5, color: C.ink }}>{title}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.inkSoft, marginTop: 2 }}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.inkFaint} />
    </Pressable>
  );
}

function Stages({ stages, idx, onCancel }: { stages: string[]; idx: number; onCancel: () => void }) {
  const bar = useSharedValue(0);
  useEffect(() => {
    bar.value = withTiming((idx + 1) / stages.length, { duration: 500 });
  }, [idx, bar, stages.length]);
  const barStyle = useAnimatedStyle(() => ({ width: `${Math.min(100, bar.value * 100)}%` as any }));
  return (
    <View style={{ paddingHorizontal: 22, paddingVertical: 20, gap: 16 }}>
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
        <SimmerMark size={52} />
        <Text style={{ fontFamily: F.serifItalic, fontSize: 17, color: C.ink }}>Simmer is on it…</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.warm, overflow: 'hidden' }}>
        <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: C.terra }, barStyle]} />
      </View>
      <View style={{ gap: 12 }}>
        {stages.map((s, i) => (
          <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {i < idx ? (
              <Ionicons name="checkmark-circle" size={19} color={C.sage} />
            ) : i === idx ? (
              <ActivityIndicator size="small" color={C.terra} />
            ) : (
              <Ionicons name="ellipse-outline" size={19} color={C.line} />
            )}
            <Text style={{ fontFamily: i <= idx ? F.semi : F.body, fontSize: 13.5, color: i <= idx ? C.ink : C.inkFaint }}>{s}</Text>
          </View>
        ))}
      </View>
      <Pressable onPress={onCancel} style={{ alignSelf: 'center', paddingVertical: 8 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.inkSoft }}>Cancel</Text>
      </Pressable>
    </View>
  );
}

export default function ImportSheet() {
  const { importOpen, setImportOpen, addCustomRecipe, showToast, getRecipe } = useStore();
  const [flow, setFlow] = useState<Flow>('menu');
  const [stages, setStages] = useState<string[]>([]);
  const [stageIdx, setStageIdx] = useState(-1);
  const [result, setResult] = useState<Recipe | null>(null);
  const [added, setAdded] = useState(false);

  const [url, setUrl] = useState('');
  const [translate, setTranslate] = useState(true);
  const [urlErr, setUrlErr] = useState('');

  const [scanning, setScanning] = useState(false);
  const [scanLine, setScanLine] = useState(0);

  const [prompt, setPrompt] = useState('');
  const [prefs, setPrefs] = useState<string[]>([]);
  const [servings, setServings] = useState(4);

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };

  useEffect(() => {
    if (!importOpen) {
      const t = setTimeout(() => {
        clearTimers();
        setFlow('menu');
        setStageIdx(-1);
        setResult(null);
        setAdded(false);
        setUrl('');
        setUrlErr('');
        setScanning(false);
        setPrompt('');
        setPrefs([]);
      }, 320);
      return () => clearTimeout(t);
    }
  }, [importOpen]);

  useEffect(() => () => clearTimers(), []);

  const runStages = (list: string[], done: () => void) => {
    setStages(list);
    setStageIdx(0);
    list.forEach((_, i) => {
      timeouts.current.push(
        setTimeout(() => {
          if (i === list.length - 1) {
            setStageIdx(-1);
            done();
          } else {
            setStageIdx(i + 1);
          }
        }, 760 * (i + 1)),
      );
    });
  };

  const platform = useMemo(() => {
    const u = url.toLowerCase();
    if (u.includes('tiktok')) return { icon: 'logo-tiktok', label: 'TikTok detected' };
    if (u.includes('instagram') || u.includes('insta')) return { icon: 'logo-instagram', label: 'Instagram detected' };
    return { icon: 'globe-outline', label: 'Web recipe' };
  }, [url]);

  const startImport = () => {
    const u = url.trim();
    if (u.length < 5 || !u.includes('.')) {
      setUrlErr('Paste a full link — e.g. tiktok.com/@cook/video/123');
      return;
    }
    setUrlErr('');
    const hash = [...u].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const base = IMPORT_POOL[hash % IMPORT_POOL.length];
    const clone: Recipe = {
      ...base,
      source: { ...base.source!, translated: translate && base.source!.lang !== 'en' },
    };
    runStages(LINK_STAGES, () => setResult(clone));
  };

  const startScan = () => {
    setScanning(true);
    setScanLine(0);
    SCAN_RECIPE.ingredients.slice(0, 5).forEach((_, i) => {
      timeouts.current.push(setTimeout(() => setScanLine(i + 1), 380 * (i + 1)));
    });
    timeouts.current.push(
      setTimeout(() => {
        setScanning(false);
        runStages(SCAN_STAGES, () => setResult({ ...SCAN_RECIPE }));
      }, 2200),
    );
  };

  const startAI = () => {
    const p = prompt.toLowerCase();
    let base = AI_POOL[0];
    if (p.includes('salmon') || p.includes('traybake') || p.includes('miso')) base = AI_POOL[2];
    else if (prefs.includes('High-Protein') || p.includes('protein') || p.includes('chicken')) base = AI_POOL[1];
    else if (prefs.includes('Vegetarian') || p.includes('veg') || p.includes('lentil') || p.includes('cozy')) base = AI_POOL[0];
    else if (!prefs.length) base = AI_POOL[2];
    const factor = servings / base.servings;
    const clone: Recipe = {
      ...base,
      servings,
      kcal: Math.round(base.kcal),
      ingredients: base.ingredients.map((i) => ({ ...i, qty: Math.round(i.qty * factor * 100) / 100 })),
    };
    runStages(AI_STAGES, () => setResult(clone));
  };

  const scanY = useSharedValue(0);
  useEffect(() => {
    if (scanning) {
      scanY.value = withRepeat(withTiming(1, { duration: 1100 }), -1, true);
    } else {
      scanY.value = withTiming(0, { duration: 200 });
    }
  }, [scanning, scanY]);
  const scanStyle = useAnimatedStyle(() => ({ top: `${8 + scanY.value * 80}%` as any }));

  const close = () => setImportOpen(false);
  const busy = stageIdx >= 0;

  const addResult = () => {
    if (!result) return;
    addCustomRecipe(result, result.source?.kind === 'scan' ? 'fam' : 'quick');
    setAdded(true);
    showToast(result.source?.kind === 'scan' ? 'Added to Family Heirlooms' : 'Added to Quick Dinners', 'bookmark');
  };

  const openResult = () => {
    if (!result) return;
    close();
    setTimeout(() => nav('RecipeDetail', { id: result.id }), 250);
  };

  const cardLines = ['6 apples, sliced thin', '2 rounds pie dough', '100g sugar · 30g butter', 'lemon zest + cinnamon', 'bake 190° for 45 min'];

  return (
    <Sheet open={importOpen} onClose={close} title={flow === 'menu' ? 'Add a recipe' : undefined}>
      {flow === 'menu' && (
        <View style={{ paddingHorizontal: 22, gap: 12, paddingTop: 6, paddingBottom: 8 }}>
          <OptionRow icon="link" tint={C.terraTint} iconColor={C.terra} title="Import Link" desc="TikTok, Instagram or any web URL" onPress={() => setFlow('link')} />
          <OptionRow icon="scan-outline" tint={C.amberTint} iconColor="#9A6A1B" title="Scan Recipe Card / Book" desc="Camera OCR for handwritten cards & pages" onPress={() => setFlow('scan')} />
          <OptionRow icon="sparkles" tint={C.sageTint} iconColor={C.sageDeep} title="Create with AI" desc="Describe a craving, get a full recipe" onPress={() => setFlow('ai')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 }}>
            <Ionicons name="shield-checkmark-outline" size={14} color={C.sage} />
            <Text style={{ fontFamily: F.med, fontSize: 11.5, color: C.inkSoft }}>Ad-free forever · no pop-ups, no tracking</Text>
          </View>
        </View>
      )}

      {flow !== 'menu' && !busy && !result && (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, gap: 8 }}>
          <Pressable onPress={() => setFlow('menu')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="chevron-back" size={18} color={C.inkSoft} />
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.inkSoft }}>Options</Text>
          </Pressable>
          <Text style={{ flex: 1, textAlign: 'right', fontFamily: F.serif, fontSize: 18, color: C.ink, paddingRight: 4 }}>
            {flow === 'link' ? 'Import Link' : flow === 'scan' ? 'Scan Recipe' : 'Create with AI'}
          </Text>
          <Pressable onPress={close} hitSlop={8}>
            <Ionicons name="close-circle" size={22} color={C.inkFaint} />
          </Pressable>
        </View>
      )}

      {flow === 'link' && !busy && !result && (
        <View style={{ paddingHorizontal: 22, paddingTop: 14, gap: 14 }}>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: urlErr ? C.danger : C.line, paddingHorizontal: 14 }}>
            <TextInput
              value={url}
              onChangeText={(t) => {
                setUrl(t);
                setUrlErr('');
              }}
              placeholder="Paste a TikTok, Reel or recipe URL"
              placeholderTextColor={C.inkFaint}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              onSubmitEditing={startImport}
              style={{ fontFamily: F.med, fontSize: 14.5, color: C.ink, paddingVertical: 14 }}
            />
          </View>
          {!!urlErr && <Text style={{ fontFamily: F.med, fontSize: 12, color: C.danger, marginTop: -6 }}>{urlErr}</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={platform.icon as any} size={15} color={C.inkSoft} />
            <Text style={{ fontFamily: F.med, fontSize: 12.5, color: C.inkSoft }}>{platform.label}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.warm, borderRadius: 16, padding: 14 }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.ink }}>Auto-translate to English</Text>
              <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft, marginTop: 2 }}>Captions & audio translated on import</Text>
            </View>
            <Switch value={translate} onValueChange={setTranslate} trackColor={{ true: C.terra, false: C.line }} thumbColor="#FFF" />
          </View>
          <PrimaryButton label="Import recipe" icon="download-outline" onPress={startImport} />
        </View>
      )}

      {flow === 'scan' && !busy && !result && (
        <View style={{ paddingHorizontal: 22, paddingTop: 14, gap: 14 }}>
          <View style={{ height: 300, borderRadius: 22, backgroundColor: '#171310', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {/* the handwritten card in the viewfinder */}
            <View style={{ width: 250, backgroundColor: '#FBF6EC', borderRadius: 8, padding: 16, transform: [{ rotate: '-2deg' }], shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 16, color: '#3A2E22' }}>Nonna Rosa — Apple Crostata</Text>
              <View style={{ height: 1, backgroundColor: '#E2D6C2', marginVertical: 8 }} />
              {cardLines.map((l, i) => (
                <Text key={l} style={{ fontFamily: F.serifReg, fontStyle: 'italic', fontSize: 13, lineHeight: 22, color: scanning && scanLine > i ? C.terraDeep : '#5A4A38', backgroundColor: scanning && scanLine === i + 1 ? 'rgba(232,161,60,0.25)' : 'transparent' }}>
                  {l}
                </Text>
              ))}
              <Text style={{ fontFamily: F.serifItalic, fontSize: 12, color: '#8A7458', marginTop: 8, textAlign: 'right' }}>— Rosa, 1974</Text>
            </View>
            {/* corner brackets */}
            {[
              { top: 14, left: 14, borderTopWidth: 3, borderLeftWidth: 3 },
              { top: 14, right: 14, borderTopWidth: 3, borderRightWidth: 3 },
              { bottom: 14, left: 14, borderBottomWidth: 3, borderLeftWidth: 3 },
              { bottom: 14, right: 14, borderBottomWidth: 3, borderRightWidth: 3 },
            ].map((pos, i) => (
              <View key={i} style={[{ position: 'absolute', width: 26, height: 26, borderColor: C.amber, borderRadius: 4 }, pos as any]} />
            ))}
            {scanning && (
              <Animated.View style={[{ position: 'absolute', left: 20, right: 20, height: 2, backgroundColor: C.cyan, shadowColor: C.cyan, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }, scanStyle]} />
            )}
            <View style={{ position: 'absolute', bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={scanning ? 'radio-button-on' : 'videocam-outline'} size={12} color={scanning ? C.cyan : '#8A7E6E'} />
              <Text style={{ fontFamily: F.med, fontSize: 10.5, color: '#8A7E6E' }}>
                {scanning ? 'Reading card… hold steady' : 'Demo camera · sample card'}
              </Text>
            </View>
          </View>
          <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.inkSoft, textAlign: 'center' }}>
            Align the recipe card inside the frame — Simmer reads even Grandma's cursive.
          </Text>
          <PrimaryButton label={scanning ? 'Scanning…' : 'Capture card'} icon="camera" onPress={startScan} tone={scanning ? 'ink' : 'terra'} />
        </View>
      )}

      {flow === 'ai' && !busy && !result && (
        <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }}>
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder="e.g. cozy vegetarian dinner with chickpeas, under 30 minutes"
              placeholderTextColor={C.inkFaint}
              multiline
              style={{ fontFamily: F.med, fontSize: 14.5, color: C.ink, paddingVertical: 12, minHeight: 74, textAlignVertical: 'top' }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {['Cozy vegetarian tonight', 'High-protein meal prep', '30-minute salmon traybake'].map((s) => (
              <Chip key={s} label={s} small variant="sage" onPress={() => setPrompt(s)} />
            ))}
          </View>
          <View>
            <Text style={{ fontFamily: F.semi, fontSize: 12, color: C.inkSoft, marginBottom: 8, letterSpacing: 0.6 }}>STYLE</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {['Vegetarian', 'High-Protein', 'Under 30 min'].map((p) => (
                <Chip key={p} label={p} small selected={prefs.includes(p)} onPress={() => setPrefs((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))} />
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.warm, borderRadius: 16, padding: 14 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.ink }}>Servings</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable onPress={() => setServings((s) => Math.max(1, s - 1))} hitSlop={8}>
                <Ionicons name="remove-circle-outline" size={26} color={C.inkSoft} />
              </Pressable>
              <Text style={{ fontFamily: F.bold, fontSize: 17, color: C.ink, minWidth: 22, textAlign: 'center' }}>{servings}</Text>
              <Pressable onPress={() => setServings((s) => Math.min(12, s + 1))} hitSlop={8}>
                <Ionicons name="add-circle-outline" size={26} color={C.terra} />
              </Pressable>
            </View>
          </View>
          <PrimaryButton label="Generate recipe" icon="sparkles" onPress={startAI} />
        </ScrollView>
      )}

      {busy && <Stages stages={stages} idx={stageIdx} onCancel={() => {
        clearTimers();
        setStageIdx(-1);
        setScanning(false);
      }} />}

      {result && !busy && (
        <ScrollView style={{ maxHeight: 560 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: 8, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.sageTint, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark" size={20} color={C.sageDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.serif, fontSize: 19, color: C.ink }}>{added ? 'In your cookbook!' : 'Recipe ready'}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                <Tag label={result.source?.label ?? 'Simmer'} tone="neutral" />
                {result.source?.translated && <Tag label={`Translated ${result.source.lang?.toUpperCase()} → EN`} tone="amber" />}
              </View>
            </View>
            <Pressable onPress={close} hitSlop={10} accessibilityLabel="Close">
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.warm, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={17} color={C.inkSoft} />
              </View>
            </Pressable>
          </View>
          <RowCard recipe={result} onPress={added ? openResult : undefined} />
          {!added ? (
            <PrimaryButton label="Add to cookbook" icon="bookmark" onPress={addResult} />
          ) : (
            <PrimaryButton label="Open recipe" icon="arrow-forward" onPress={openResult} />
          )}
          <Pressable onPress={() => { setResult(null); setAdded(false); setFlow('menu'); }} style={{ alignSelf: 'center', paddingVertical: 6 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.inkSoft }}>Import another</Text>
          </Pressable>
        </ScrollView>
      )}
    </Sheet>
  );
}
