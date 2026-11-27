import React, { useMemo, useState, useEffect } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Sheet from './Sheet';
import { RowCard } from './RecipeCard';
import { Chip, PrimaryButton, Segmented } from './ui';
import { useStore } from '../lib/store';
import { C, F } from '../lib/theme';

/** Pick recipes — single (planner) or multi (folder) select. */
export function RecipePickerSheet({
  open,
  onClose,
  title,
  subtitle,
  selectedIds,
  multi,
  onPick,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  selectedIds: string[];
  multi?: boolean;
  onPick: (id: string) => void;
  onDone?: (ids: string[]) => void;
}) {
  const { allRecipes } = useStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => {
    if (open) {
      setSel(selectedIds);
      setQ('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? allRecipes.filter((r) => r.title.toLowerCase().includes(t) || r.tags.join(' ').toLowerCase().includes(t)) : allRecipes;
  }, [q, allRecipes]);

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {!!subtitle && <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.inkSoft, paddingHorizontal: 22, marginBottom: 8 }}>{subtitle}</Text>}
      <View style={{ paddingHorizontal: 22, marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12 }}>
          <Ionicons name="search" size={16} color={C.inkFaint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search recipes"
            placeholderTextColor={C.inkFaint}
            style={{ flex: 1, paddingVertical: 11, fontFamily: F.body, fontSize: 14, color: C.ink }}
            returnKeyType="search"
          />
        </View>
      </View>
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        style={{ maxHeight: 420 }}
        contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 12, gap: 10 }}
        renderItem={({ item }) => {
          const chosen = (multi ? sel : selectedIds).includes(item.id);
          return (
            <RowCard
              recipe={item}
              compact
              onPress={() => {
                if (multi) {
                  setSel((s) => (s.includes(item.id) ? s.filter((x) => x !== item.id) : [...s, item.id]));
                } else {
                  onPick(item.id);
                  onClose();
                }
              }}
              right={
                <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: chosen ? 0 : 1.5, borderColor: C.line, backgroundColor: chosen ? C.terra : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {chosen && <Ionicons name="checkmark" size={15} color="#FFF" />}
                </View>
              }
            />
          );
        }}
        ListEmptyComponent={
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.inkSoft, textAlign: 'center', paddingVertical: 24 }}>
            No recipes match “{q}”.
          </Text>
        }
      />
      {multi && (
        <View style={{ paddingHorizontal: 22, paddingTop: 10 }}>
          <PrimaryButton
            label={sel.length ? `Add ${sel.length} recipe${sel.length > 1 ? 's' : ''}` : 'Select recipes above'}
            onPress={() => {
              if (!sel.length) return;
              onDone?.(sel);
              onClose();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

/** Choose folders for a recipe, with inline folder creation. */
export function FolderPickerSheet({
  open,
  onClose,
  recipeId,
}: {
  open: boolean;
  onClose: () => void;
  recipeId: string;
}) {
  const { folders, saveToFolders, createFolder, showToast } = useStore();
  const [sel, setSel] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [privacy, setPrivacy] = useState<'Private' | 'Shared'>('Private');

  useEffect(() => {
    if (open) {
      setSel(folders.filter((f) => f.recipeIds.includes(recipeId)).map((f) => f.id));
      setCreating(false);
      setName('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Save to folder">
      <View style={{ paddingHorizontal: 22, gap: 10, paddingTop: 6 }}>
        {folders.map((f) => {
          const chosen = sel.includes(f.id);
          return (
            <Pressable
              key={f.id}
              onPress={() => setSel((s) => (chosen ? s.filter((x) => x !== f.id) : [...s, f.id]))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: chosen ? C.terra : C.line, padding: 14 }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: chosen ? C.terraTint : C.warm, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={f.privacy === 'private' ? 'lock-closed' : 'people'} size={16} color={chosen ? C.terra : C.inkSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 14.5, color: C.ink }}>{f.name}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft, marginTop: 1 }}>
                  {f.recipeIds.length} recipes · {f.privacy === 'private' ? 'Private' : 'Shared'}
                </Text>
              </View>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: chosen ? C.terra : 'transparent', borderWidth: chosen ? 0 : 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                {chosen && <Ionicons name="checkmark" size={14} color="#FFF" />}
              </View>
            </Pressable>
          );
        })}

        {creating ? (
          <View style={{ backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14, gap: 10 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Folder name — e.g. Date Night"
              placeholderTextColor={C.inkFaint}
              style={{ fontFamily: F.med, fontSize: 14.5, color: C.ink, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 }}
              autoFocus
              returnKeyType="done"
            />
            <Segmented options={['Private', 'Shared']} value={privacy} onChange={(v) => setPrivacy(v as 'Private' | 'Shared')} />
            <PrimaryButton
              label="Create folder"
              tone="ink"
              onPress={() => {
                if (!name.trim()) return;
                const id = createFolder(name.trim(), privacy === 'Private' ? 'private' : 'shared');
                setSel((s) => [...s, id]);
                setCreating(false);
                setName('');
              }}
            />
          </View>
        ) : (
          <Pressable onPress={() => setCreating(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
            <Ionicons name="add-circle-outline" size={18} color={C.terra} />
            <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.terra }}>New folder</Text>
          </Pressable>
        )}

        <PrimaryButton
          label={sel.length ? 'Save recipe' : 'Remove from cookbook'}
          onPress={() => {
            saveToFolders(recipeId, sel);
            showToast(sel.length ? 'Saved to your cookbook' : 'Removed from cookbook', 'bookmark');
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
