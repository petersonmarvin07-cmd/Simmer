import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { IconCircle, PrimaryButton, SectionHead, Segmented, Tag } from '../components/ui';
import { FolderPickerSheet } from '../components/pickers';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import IMAGES from '../lib/images';
import { C, F, fmtQty, fmtTime, shadow } from '../lib/theme';
import { CommunityPost } from '../lib/types';

export function CommunityWall({ posts, cols = 3 }: { posts: CommunityPost[]; cols?: number }) {
  const { likes, toggleLike } = useStore();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {posts.map((p) => {
        const liked = likes.includes(p.id);
        return (
          <View key={p.id} style={{ width: `${(100 - (cols - 1) * 2.4) / cols}%` as any, aspectRatio: 1, borderRadius: 14, overflow: 'hidden' }}>
            <Image source={IMAGES[p.photo] ?? IMAGES.bowl} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
            <LinearGradient colors={['transparent', 'rgba(20,15,10,0.75)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 8, paddingBottom: 6, paddingTop: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 10, color: '#FFF', flex: 1 }}>
                {p.mine ? 'You' : p.user}
              </Text>
              <Pressable onPress={() => toggleLike(p.id)} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Ionicons name={liked ? 'heart' : 'heart-outline'} size={12} color={liked ? '#FF6B4A' : '#FFF'} />
                <Text style={{ fontFamily: F.semi, fontSize: 10, color: '#FFF' }}>{p.likes + (liked ? 1 : 0)}</Text>
              </Pressable>
            </LinearGradient>
            {p.mine && (
              <View style={{ position: 'absolute', top: 6, left: 6, backgroundColor: C.terra, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 }}>
                <Text style={{ fontFamily: F.bold, fontSize: 9, color: '#FFF' }}>Yours</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

export default function RecipeDetailScreen({ route, navigation }: any) {
  const { id } = route.params;
  const { getRecipe, isSaved, cooked } = useStore();
  const insets = useSafeAreaInsets();
  const [scale, setScale] = useState('1x');
  const [saveOpen, setSaveOpen] = useState(false);
  const recipe = getRecipe(id);

  const myPosts: CommunityPost[] = useMemo(
    () => cooked.filter((c) => c.recipeId === id).map((c) => ({ id: c.id, user: 'You', photo: c.photo, likes: 0, mine: true })),
    [cooked, id],
  );

  if (!recipe) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Ionicons name="alert-circle-outline" size={40} color={C.inkFaint} />
        <Text style={{ fontFamily: F.serif, fontSize: 18, color: C.ink }}>Recipe not found</Text>
        <PrimaryButton label="Go back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const mult = parseInt(scale, 10);
  const saved = isSaved(recipe.id);
  const posts = [...myPosts, ...recipe.community];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View>
          <Image source={IMAGES[recipe.image]} style={{ width: '100%', height: 310 }} contentFit="cover" transition={250} />
          <LinearGradient colors={['rgba(20,15,10,0.35)', 'transparent', 'rgba(250,248,245,0)', C.bg]} locations={[0, 0.4, 0.85, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', top: insets.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconCircle name="chevron-back" onPress={() => navigation.goBack()} bg="rgba(255,255,255,0.94)" label="Back" />
            <IconCircle
              name={saved ? 'bookmark' : 'bookmark-outline'}
              color={saved ? C.terra : C.ink}
              bg="rgba(255,255,255,0.94)"
              onPress={() => setSaveOpen(true)}
              label="Save to folder"
            />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: -18 }}>
          {!!recipe.source && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
              <Tag
                label={recipe.source.kind === 'ai' ? '✦ Created with Simmer AI' : recipe.source.kind === 'scan' ? 'Scanned from a card' : `Imported · ${recipe.source.label}`}
                tone={recipe.source.kind === 'ai' ? 'sage' : 'neutral'}
              />
              {recipe.source.translated && <Tag label={`Auto-translated ${recipe.source.lang?.toUpperCase()} → EN`} tone="amber" />}
            </View>
          )}
          <Text style={{ fontFamily: F.serifBold, fontSize: 27, lineHeight: 32, color: C.ink }}>{recipe.title}</Text>
          <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.inkSoft, marginTop: 8 }}>{recipe.subtitle}</Text>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            {[
              { icon: 'time-outline', v: fmtTime(recipe.timeMin), l: 'total' },
              { icon: 'people-outline', v: `${recipe.servings}`, l: 'servings' },
              { icon: 'flame-outline', v: `${recipe.kcal}`, l: 'kcal' },
              { icon: 'speedometer-outline', v: recipe.difficulty, l: 'effort' },
            ].map((s) => (
              <View key={s.l} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 11, alignItems: 'center', gap: 3 }}>
                <Ionicons name={s.icon as any} size={15} color={C.terra} />
                <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.ink }}>{s.v}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 9.5, color: C.inkFaint }}>{s.l}</Text>
              </View>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
            {recipe.filters.map((t) => (
              <Tag key={t} label={t} />
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.sageTint, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.sageDeep }}>{recipe.author.replace('@', '').charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={{ fontFamily: F.med, fontSize: 12.5, color: C.inkSoft, flex: 1 }}>by {recipe.author}</Text>
            <Pressable onPress={() => setSaveOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={15} color={C.terra} />
              <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.terra }}>{saved ? 'Saved' : 'Save'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ marginTop: 26 }}>
          <SectionHead title="Ingredients" subtitle={`Scaled for ${recipe.servings * mult} serving${recipe.servings * mult > 1 ? 's' : ''}`} />
          <View style={{ paddingHorizontal: 20 }}>
            <Segmented options={['1x', '2x', '3x']} value={scale} onChange={setScale} />
            <View style={{ backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.line, marginTop: 12, paddingHorizontal: 16 }}>
              {recipe.ingredients.map((ing, i) => (
                <View key={ing.name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: i === recipe.ingredients.length - 1 ? 0 : 1, borderColor: C.line }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 13.5, color: C.terra, width: 82, fontVariant: ['tabular-nums'] }}>
                    {fmtQty(ing.qty * mult)} {ing.unit}
                  </Text>
                  <Text style={{ flex: 1, fontFamily: F.med, fontSize: 14, color: C.ink }}>{ing.name}</Text>
                  {ing.core && <Ionicons name="star" size={11} color={C.amber} />}
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: F.body, fontSize: 11, color: C.inkFaint, marginTop: 8 }}>
              ★ main ingredients — used for fridge matching
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 26 }}>
          <SectionHead title="Method" subtitle={`${recipe.steps.length} steps · voice-guided in Cook Mode`} />
          <View style={{ paddingHorizontal: 20, gap: 14 }}>
            {recipe.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.terraTint, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.terraDeep }}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.ink }}>{s.text}</Text>
                  {!!s.timerMin && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons name="timer-outline" size={13} color="#9A6A1B" />
                      <Tag label={`${s.timerMin} min timer`} tone="amber" />
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={{ marginTop: 30 }}>
          <SectionHead title="Cooked It" subtitle={`${posts.length} home cooks shared their plate`} />
          <View style={{ paddingHorizontal: 20 }}>
            <CommunityWall posts={posts} />
          </View>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 14), backgroundColor: C.bg, borderTopWidth: 1, borderColor: C.line }}>
        <PrimaryButton label="Start Cook Mode — hands-free" icon="mic" onPress={() => nav('CookMode', { id: recipe.id })} />
      </View>

      <FolderPickerSheet open={saveOpen} onClose={() => setSaveOpen(false)} recipeId={recipe.id} />
    </View>
  );
}
