import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BrandHeader } from '../components/Logo';
import { CarouselCard, RowCard } from '../components/RecipeCard';
import { Chip, EmptyState, SectionHead } from '../components/ui';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import { FRIDGE_CHIPS, HOLIDAY_MENUS } from '../lib/data';
import IMAGES from '../lib/images';
import { FILTERS, FilterKey, Recipe } from '../lib/types';
import { C, F, R, shadow } from '../lib/theme';

type Match = { have: number; total: number };

function rotate<T>(arr: T[], seed: number): T[] {
  if (!arr.length) return arr;
  const k = seed % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

export default function DiscoverScreen() {
  const { allRecipes, fridge, toggleFridge, quickSave, isSaved, showToast, cooked, applyHolidayMenu } = useStore();
  const [filters, setFilters] = useState<FilterKey[]>([]);
  const [q, setQ] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [seed, setSeed] = useState(0);

  const matchOf = (r: Recipe): Match => {
    const core = r.ingredients.filter((i) => i.core);
    const have = core.filter((i) => i.key && fridge.includes(i.key)).length;
    return { have, total: core.length };
  };

  const activeMode = fridge.length > 0 || filters.length > 0 || q.trim().length > 0;

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    let list = allRecipes.filter((r) => filters.every((f) => r.filters.includes(f)));
    if (t) list = list.filter((r) => r.title.toLowerCase().includes(t) || r.subtitle.toLowerCase().includes(t));
    if (fridge.length) {
      return list
        .map((r) => ({ r, m: matchOf(r) }))
        .filter((x) => x.m.have > 0)
        .sort((a, b) => b.m.have / Math.max(1, b.m.total) - a.m.have / Math.max(1, a.m.total) || a.r.timeMin - b.r.timeMin);
    }
    return list.map((r) => ({ r, m: matchOf(r) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRecipes, filters, q, fridge]);

  const weeknight = rotate(allRecipes.filter((r) => r.section === 'weeknight' && r.timeMin <= 35), seed);
  const sunday = rotate(allRecipes.filter((r) => r.section === 'sunday'), seed);
  const imported = allRecipes.filter((r) => r.source);

  const cookedThisWeek = useMemo(() => {
    const cutoff = Date.now() - 7 * 86400000;
    return cooked.filter((c) => new Date(c.date).getTime() >= cutoff).length;
  }, [cooked]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setSeed((s) => s + 1);
      setRefreshing(false);
      showToast('Fresh picks for tonight', 'refresh');
    }, 700);
  };

  const openMenu = (id: string) => {
    applyHolidayMenu(id);
    nav('Tabs', { screen: 'Planner', params: { mode: 'holiday' } });
    showToast('Feast loaded into your planner', 'calendar');
  };

  type SectionItem =
    | { type: 'fridge' }
    | { type: 'pills' }
    | { type: 'results' }
    | { type: 'carousel'; id: string; title: string; subtitle: string; data: Recipe[] }
    | { type: 'holiday' };

  const sections: SectionItem[] = [
    { type: 'fridge' },
    { type: 'pills' },
    ...(activeMode
      ? ([{ type: 'results' }] as SectionItem[])
      : ([
          { type: 'carousel', id: 'weeknight', title: 'Weeknight 20-Min Meals', subtitle: 'Fast, forgiving, on the table by 7', data: weeknight },
          { type: 'carousel', id: 'sunday', title: 'Sunday Classics', subtitle: 'Low, slow, and worth the wait', data: sunday },
          { type: 'holiday' },
          ...(imported.length ? [{ type: 'carousel', id: 'imported', title: 'Fresh from your imports', subtitle: 'Imported, scanned & AI-created', data: imported } as SectionItem] : []),
        ] as SectionItem[])),
  ];

  const renderSection = ({ item }: { item: SectionItem }) => {
    switch (item.type) {
      case 'fridge':
        return (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 16, ...shadow.soft }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="snow-outline" size={18} color={C.cyan} />
              <Text style={{ fontFamily: F.serif, fontSize: 18.5, color: C.ink, flex: 1 }}>What's in your fridge?</Text>
              {fridge.length > 0 && (
                <Pressable onPress={() => fridge.forEach(toggleFridge)} hitSlop={8}>
                  <Text style={{ fontFamily: F.semi, fontSize: 12, color: C.terra }}>Clear</Text>
                </Pressable>
              )}
            </View>
            <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.inkSoft, marginTop: 3, marginBottom: 12 }}>
              Tap what you have — recipes re-rank instantly.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {FRIDGE_CHIPS.map((c) => (
                <Chip key={c.key} label={c.label} icon={c.icon} small selected={fridge.includes(c.key)} onPress={() => toggleFridge(c.key)} />
              ))}
            </View>
            {fridge.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
                <Ionicons name="flash" size={13} color={C.terra} />
                <Text style={{ fontFamily: F.semi, fontSize: 12, color: C.terra }}>
                  {results.length} recipe{results.length === 1 ? '' : 's'} match your {fridge.length} ingredient{fridge.length > 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        );
      case 'pills':
        return (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
            {FILTERS.map((f) => (
              <Chip
                key={f}
                label={f}
                small
                variant="ink"
                selected={filters.includes(f)}
                onPress={() => setFilters((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]))}
              />
            ))}
          </ScrollView>
        );
      case 'results':
        return (
          <View style={{ marginTop: 22 }}>
            <SectionHead
              title={fridge.length ? `Cook what you have (${results.length})` : `Recipes (${results.length})`}
              subtitle={fridge.length ? 'Ranked by what is already in your kitchen' : 'Filtered just for you'}
            />
            {results.length === 0 ? (
              <EmptyState
                icon="basket-outline"
                title="Nothing matches yet"
                body="Try removing an ingredient or a filter — your kitchen has more potential than you think."
                cta="Clear everything"
                onCta={() => {
                  fridge.forEach(toggleFridge);
                  setFilters([]);
                  setQ('');
                }}
              />
            ) : (
              <View style={{ paddingHorizontal: 20, gap: 10 }}>
                {results.map(({ r, m }) => (
                  <RowCard key={r.id} recipe={r} match={fridge.length ? m : undefined} onPress={() => nav('RecipeDetail', { id: r.id })} />
                ))}
              </View>
            )}
          </View>
        );
      case 'carousel':
        return (
          <View style={{ marginTop: 26 }}>
            <SectionHead title={item.title} subtitle={item.subtitle} />
            <FlatList
              horizontal
              data={item.data}
              keyExtractor={(r) => `${item.id}-${r.id}`}
              showsHorizontalScrollIndicator={false}
              snapToInterval={246}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
              renderItem={({ item: r }) => (
                <CarouselCard
                  recipe={r}
                  saved={isSaved(r.id)}
                  onSave={() => {
                    const res = quickSave(r.id);
                    showToast(res === 'saved' ? 'Saved to Quick Dinners' : 'Removed from cookbook', 'bookmark');
                  }}
                  onPress={() => nav('RecipeDetail', { id: r.id })}
                />
              )}
            />
          </View>
        );
      case 'holiday':
        return (
          <View style={{ marginTop: 26 }}>
            <SectionHead title="Holiday Menus" subtitle="Full feasts, planned in one tap" action="Plan the feast" onAction={() => nav('Tabs', { screen: 'Planner', params: { mode: 'holiday' } })} />
            <FlatList
              horizontal
              data={HOLIDAY_MENUS}
              keyExtractor={(m) => m.id}
              showsHorizontalScrollIndicator={false}
              snapToInterval={276}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
              renderItem={({ item: m }) => (
                <Pressable onPress={() => openMenu(m.id)} style={{ width: 262, borderRadius: R.img, overflow: 'hidden', ...shadow.soft }}>
                  <Image source={IMAGES[m.image]} style={{ width: 262, height: 150 }} contentFit="cover" transition={250} />
                  <LinearGradient colors={['transparent', 'rgba(20,15,10,0.82)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, paddingTop: 40 }}>
                    <Text style={{ fontFamily: F.serif, fontSize: 18, color: '#FFF' }}>{m.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
                      <Ionicons name="restaurant-outline" size={11} color="rgba(255,255,255,0.85)" />
                      <Text style={{ fontFamily: F.med, fontSize: 11.5, color: 'rgba(255,255,255,0.85)' }}>{m.subtitle}</Text>
                    </View>
                  </LinearGradient>
                  <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: C.terra, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                    <Text style={{ fontFamily: F.semi, fontSize: 10.5, color: '#FFF' }}>1-tap plan</Text>
                  </View>
                </Pressable>
              )}
            />
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <FlatList
        data={sections}
        keyExtractor={(s) => ('id' in s ? `${s.type}-${s.id}` : s.type)}
        renderItem={renderSection}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.terra} colors={[C.terra]} />}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <BrandHeader />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.terraTint, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, flexShrink: 1 }}>
                <Ionicons name="flame" size={13} color={C.terra} />
                <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 11.5, color: C.terraDeep, flexShrink: 1 }}>{cookedThisWeek} this week</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, marginTop: 16 }}>
              <Ionicons name="search" size={17} color={C.inkFaint} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Search recipes, moods, ingredients…"
                placeholderTextColor={C.inkFaint}
                style={{ flex: 1, paddingVertical: 12, fontFamily: F.body, fontSize: 14, color: C.ink }}
                returnKeyType="search"
              />
              {q.length > 0 && (
                <Pressable onPress={() => setQ('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={C.inkFaint} />
                </Pressable>
              )}
            </View>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
