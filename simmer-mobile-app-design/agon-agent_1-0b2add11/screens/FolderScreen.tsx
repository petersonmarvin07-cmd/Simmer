import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RowCard } from '../components/RecipeCard';
import { EmptyState, IconCircle, PrimaryButton } from '../components/ui';
import { RecipePickerSheet } from '../components/pickers';
import Sheet from '../components/Sheet';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import { C, F } from '../lib/theme';

export default function FolderScreen({ route, navigation }: any) {
  const { id } = route.params;
  const { folders, saved, getRecipe, addToFolder, removeFromFolder, togglePrivacy, deleteFolder, quickSave, showToast } = useStore();
  const [addOpen, setAddOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const folder = folders.find((f) => f.id === id);
  const isAll = id === 'all';

  const recipes = useMemo(() => {
    const ids = isAll ? saved : folder?.recipeIds ?? [];
    return ids.map(getRecipe).filter(Boolean) as NonNullable<ReturnType<typeof getRecipe>>[];
  }, [isAll, saved, folder, getRecipe]);

  const title = isAll ? 'All Saved Recipes' : folder?.name ?? 'Folder';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 }}>
        <IconCircle name="chevron-back" onPress={() => navigation.goBack()} border label="Back" />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.serifBold, fontSize: 21, color: C.ink }}>{title}</Text>
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.inkSoft, marginTop: 1 }}>
            {recipes.length} recipe{recipes.length === 1 ? '' : 's'}{isAll ? ' · across all folders' : folder?.privacy === 'shared' ? ' · shared with your household' : ' · only you'}
          </Text>
        </View>
        {!isAll && folder && (
          <Pressable
            onPress={() => {
              togglePrivacy(folder.id);
              showToast(folder.privacy === 'private' ? 'Folder is now Shared' : 'Folder is now Private', folder.privacy === 'private' ? 'people' : 'lock-closed');
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: folder.privacy === 'private' ? C.warm : C.sageTint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 }}
            accessibilityLabel="Toggle privacy"
          >
            <Ionicons name={folder.privacy === 'private' ? 'lock-closed' : 'people'} size={13} color={folder.privacy === 'private' ? C.inkSoft : C.sageDeep} />
            <Text style={{ fontFamily: F.semi, fontSize: 11.5, color: folder.privacy === 'private' ? C.inkSoft : C.sageDeep }}>
              {folder.privacy === 'private' ? 'Private' : 'Shared'}
            </Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={recipes}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, gap: 10 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          !isAll ? (
            <Pressable
              onPress={() => setAddOpen(true)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.terra, borderRadius: 18, paddingVertical: 15, marginBottom: 4, backgroundColor: 'rgba(217,93,57,0.05)' }}
            >
              <Ionicons name="add-circle-outline" size={18} color={C.terra} />
              <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.terra }}>Add recipes to this folder</Text>
            </Pressable>
          ) : null
        }
        renderItem={({ item: r }) => (
          <RowCard
            recipe={r}
            onPress={() => nav('RecipeDetail', { id: r.id })}
            right={
              <Pressable
                onPress={() => {
                  if (isAll) {
                    quickSave(r.id);
                    showToast('Removed from cookbook', 'bookmark-outline');
                  } else if (folder) {
                    removeFromFolder(folder.id, r.id);
                    showToast(`Removed from ${folder.name}`, 'trash-outline');
                  }
                }}
                hitSlop={8}
                accessibilityLabel="Remove recipe"
              >
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.warm, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={14} color={C.inkSoft} />
                </View>
              </Pressable>
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="book-outline"
            title="This folder is hungry"
            body={isAll ? 'Save recipes from Discover and they will gather here.' : 'Add recipes you love — import a link, scan a card or browse Discover.'}
            cta={isAll ? undefined : 'Add recipes'}
            onCta={() => setAddOpen(true)}
          />
        }
        ListFooterComponent={
          !isAll && folder ? (
            <Pressable onPress={() => setConfirmOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 18 }}>
              <Ionicons name="trash-outline" size={15} color={C.danger} />
              <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.danger }}>Delete folder</Text>
            </Pressable>
          ) : null
        }
      />

      {folder && (
        <RecipePickerSheet
          open={addOpen}
          onClose={() => setAddOpen(false)}
          title={`Add to ${folder.name}`}
          subtitle="Pick as many as you like"
          multi
          selectedIds={folder.recipeIds}
          onPick={() => {}}
          onDone={(ids) => {
            addToFolder(folder.id, ids);
            showToast(`${ids.length} recipe${ids.length > 1 ? 's' : ''} in ${folder.name}`, 'folder');
          }}
        />
      )}

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Delete this folder?">
        <View style={{ paddingHorizontal: 22, gap: 14, paddingTop: 4 }}>
          <Text style={{ fontFamily: F.body, fontSize: 13.5, color: C.inkSoft, lineHeight: 20 }}>
            “{folder?.name}” will be removed. Your recipes stay safely in All Saved — nothing gets lost.
          </Text>
          <PrimaryButton
            label="Delete folder"
            tone="ink"
            icon="trash"
            onPress={() => {
              if (folder) deleteFolder(folder.id);
              setConfirmOpen(false);
              showToast('Folder deleted', 'trash');
              navigation.goBack();
            }}
          />
          <Pressable onPress={() => setConfirmOpen(false)} style={{ alignSelf: 'center', paddingVertical: 6 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.inkSoft }}>Keep it</Text>
          </Pressable>
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
