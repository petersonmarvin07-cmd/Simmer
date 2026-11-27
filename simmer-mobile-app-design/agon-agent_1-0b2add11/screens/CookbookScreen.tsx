import React, { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BrandHeader } from '../components/Logo';
import { Chip, EmptyState, IconCircle, PrimaryButton, Segmented } from '../components/ui';
import Sheet from '../components/Sheet';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import IMAGES from '../lib/images';
import { C, F, R, shadow } from '../lib/theme';

export default function CookbookScreen() {
  const { folders, saved, createFolder, showToast } = useStore();
  const [filter, setFilter] = useState<'All' | 'Private' | 'Shared'>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [privacy, setPrivacy] = useState<'Private' | 'Shared'>('Private');

  const shown = folders.filter((f) => filter === 'All' || f.privacy === filter.toLowerCase());

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <FlatList
        data={shown}
        keyExtractor={(f) => f.id}
        numColumns={2}
        columnWrapperStyle={{ paddingHorizontal: 20, gap: 14 }}
        contentContainerStyle={{ paddingBottom: 130, gap: 14 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <BrandHeader compact />
              <IconCircle name="add" bg={C.ink} color="#FFF" onPress={() => setCreateOpen(true)} label="New folder" />
            </View>
            <Text style={{ fontFamily: F.serifBold, fontSize: 26, color: C.ink, marginTop: 18 }}>My Cookbook</Text>
            <Text style={{ fontFamily: F.body, fontSize: 13, color: C.inkSoft, marginTop: 3 }}>
              {saved.length} saved recipes · {folders.length} collections
            </Text>

            <Pressable
              onPress={() => nav('Folder', { id: 'all' })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.cookBg, borderRadius: R.card, padding: 16, marginTop: 16, ...shadow.lift }}
            >
              <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(217,93,57,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="bookmarks" size={20} color={C.terra} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.serif, fontSize: 17, color: C.cookInk }}>All Saved Recipes</Text>
                <Text style={{ fontFamily: F.body, fontSize: 12, color: C.cookSoft, marginTop: 2 }}>
                  Everything you've bookmarked, in one place
                </Text>
              </View>
              <View style={{ backgroundColor: C.terra, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontFamily: F.bold, fontSize: 12, color: '#FFF' }}>{saved.length}</Text>
              </View>
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
              {(['All', 'Private', 'Shared'] as const).map((f) => (
                <Chip key={f} label={f} small variant="ink" selected={filter === f} onPress={() => setFilter(f)} icon={f === 'Private' ? 'lock-closed-outline' : f === 'Shared' ? 'people-outline' : undefined} />
              ))}
            </View>
          </View>
        }
        renderItem={({ item: f }) => (
          <Pressable onPress={() => nav('Folder', { id: f.id })} style={{ flex: 1, maxWidth: '50%' }}>
            <View style={{ borderRadius: R.img, overflow: 'hidden', ...shadow.soft }}>
              <Image source={IMAGES[f.cover] ?? IMAGES.ingredients} style={{ width: '100%', height: 124 }} contentFit="cover" transition={200} />
              <View style={{ position: 'absolute', top: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}>
                <Ionicons name={f.privacy === 'private' ? 'lock-closed' : 'people'} size={10} color={f.privacy === 'private' ? C.inkSoft : C.sageDeep} />
                <Text style={{ fontFamily: F.semi, fontSize: 9.5, color: f.privacy === 'private' ? C.inkSoft : C.sageDeep }}>
                  {f.privacy === 'private' ? 'Private' : 'Shared'}
                </Text>
              </View>
            </View>
            <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 15.5, color: C.ink, marginTop: 9 }}>{f.name}</Text>
            <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft, marginTop: 1 }}>
              {f.recipeIds.length} recipe{f.recipeIds.length === 1 ? '' : 's'}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="file-tray-outline"
            title={filter === 'All' ? 'No folders yet' : `No ${filter.toLowerCase()} folders`}
            body="Collections keep heirlooms, weeknight wins and baking projects neatly apart."
            cta="Create a folder"
            onCta={() => setCreateOpen(true)}
          />
        }
      />

      <Sheet open={createOpen} onClose={() => setCreateOpen(false)} title="New folder">
        <View style={{ paddingHorizontal: 22, gap: 14, paddingTop: 6 }}>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Date Night, Grandma's Box, Meal Prep"
              placeholderTextColor={C.inkFaint}
              style={{ fontFamily: F.med, fontSize: 15, color: C.ink, paddingVertical: 14 }}
              autoFocus
              returnKeyType="done"
            />
          </View>
          <Segmented options={['Private', 'Shared']} value={privacy} onChange={(v) => setPrivacy(v as 'Private' | 'Shared')} />
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.inkSoft }}>
            {privacy === 'Private' ? 'Only you can see this collection.' : 'Shared collections can be cooked from by your household.'}
          </Text>
          <PrimaryButton
            label="Create folder"
            icon="folder-open"
            onPress={() => {
              if (!name.trim()) return;
              const id = createFolder(name.trim(), privacy === 'Private' ? 'private' : 'shared');
              setCreateOpen(false);
              setName('');
              showToast('Folder created', 'folder');
              setTimeout(() => nav('Folder', { id }), 250);
            }}
          />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
