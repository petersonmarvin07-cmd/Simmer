import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Recipe } from '../lib/types';
import IMAGES from '../lib/images';
import { C, F, R, fmtTime, shadow } from '../lib/theme';
import { PressableScale, Tag } from './ui';

export function CarouselCard({
  recipe,
  onPress,
  saved,
  onSave,
  width = 232,
  match,
}: {
  recipe: Recipe;
  onPress: () => void;
  saved?: boolean;
  onSave?: () => void;
  width?: number;
  match?: { have: number; total: number };
}) {
  return (
    <PressableScale onPress={onPress} style={{ width }} label={recipe.title}>
      <View>
        <View style={{ borderRadius: R.img, overflow: 'hidden', ...shadow.soft }}>
          <Image source={IMAGES[recipe.image]} style={{ width, height: 146 }} contentFit="cover" transition={250} />
          <View style={{ position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(20,16,12,0.62)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 }}>
            <Ionicons name="time-outline" size={12} color="#FFF" />
            <Text style={{ fontFamily: F.semi, fontSize: 11, color: '#FFF' }}>{fmtTime(recipe.timeMin)}</Text>
          </View>
          {!!onSave && (
            <Pressable
              onPress={onSave}
              hitSlop={8}
              accessibilityLabel={saved ? 'Remove from cookbook' : 'Save to cookbook'}
              style={{ position: 'absolute', right: 10, top: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={16} color={saved ? C.terra : C.ink} />
            </Pressable>
          )}
          {!!recipe.source && (
            <View style={{ position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 }}>
              <Ionicons
                name={recipe.source.kind === 'tiktok' ? 'logo-tiktok' : recipe.source.kind === 'instagram' ? 'logo-instagram' : recipe.source.kind === 'ai' ? 'sparkles' : recipe.source.kind === 'scan' ? 'scan-outline' : 'globe-outline'}
                size={11}
                color={C.ink}
              />
              <Text style={{ fontFamily: F.semi, fontSize: 10, color: C.ink }}>
                {recipe.source.kind === 'ai' ? 'AI' : recipe.source.kind === 'scan' ? 'Scanned' : 'Imported'}
              </Text>
            </View>
          )}
        </View>
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 16.5, lineHeight: 21, color: C.ink, marginTop: 10 }}>
          {recipe.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          {match ? (
            <Tag label={`You have ${match.have}/${match.total}`} tone={match.have === match.total ? 'sage' : 'amber'} />
          ) : (
            <Tag label={recipe.tags[0] ?? 'Simmer'} />
          )}
          <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft }}>
            {recipe.kcal} kcal · serves {recipe.servings}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

export function RowCard({
  recipe,
  onPress,
  right,
  match,
  compact,
}: {
  recipe: Recipe;
  onPress?: () => void;
  right?: React.ReactNode;
  match?: { have: number; total: number };
  compact?: boolean;
}) {
  return (
    <PressableScale onPress={onPress} label={recipe.title}>
      <View
        style={{
          flexDirection: 'row',
          gap: 12,
          alignItems: 'center',
          backgroundColor: C.surface,
          borderRadius: R.card,
          padding: compact ? 10 : 12,
          borderWidth: 1,
          borderColor: C.line,
        }}
      >
        <Image source={IMAGES[recipe.image]} style={{ width: compact ? 72 : 92, height: compact ? 72 : 92, borderRadius: 14 }} contentFit="cover" transition={200} />
        <View style={{ flex: 1, gap: 5 }}>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 20, color: C.ink }}>
            {recipe.title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Ionicons name="time-outline" size={12} color={C.inkSoft} />
            <Text style={{ fontFamily: F.body, fontSize: 12, color: C.inkSoft }}>
              {fmtTime(recipe.timeMin)} · {recipe.kcal} kcal · {recipe.difficulty}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {match ? (
              <Tag label={`Have ${match.have}/${match.total} mains`} tone={match.have === match.total ? 'sage' : 'amber'} />
            ) : (
              recipe.tags.slice(0, 2).map((t) => <Tag key={t} label={t} />)
            )}
          </View>
        </View>
        {right ?? <Ionicons name="chevron-forward" size={18} color={C.inkFaint} />}
      </View>
    </PressableScale>
  );
}
