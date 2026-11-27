import React, { useMemo, useState } from 'react';
import { Pressable, SectionList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BrandHeader } from '../components/Logo';
import { EmptyState, PressableScale, Tag } from '../components/ui';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import { AISLES, Aisle, GroceryItem } from '../lib/types';
import { C, F, fmtQty } from '../lib/theme';

const AISLE_ICONS: Record<Aisle, string> = {
  Produce: 'leaf-outline',
  'Meat & Seafood': 'fish-outline',
  'Dairy & Eggs': 'egg-outline',
  Bakery: 'pizza-outline',
  Pantry: 'file-tray-stacked-outline',
  'Spices & Oils': 'color-wand-outline',
  Frozen: 'snow-outline',
};

function Row({ item }: { item: GroceryItem }) {
  const { toggleChecked, toggleHave, removeGroceryItem, showToast } = useStore();
  return (
    <PressableScale
      onPress={() => toggleChecked(item.id)}
      label={`${item.name}, ${item.checked ? 'checked' : 'unchecked'}`}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          backgroundColor: item.haveAtHome ? 'rgba(107,142,120,0.08)' : C.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: item.haveAtHome ? 'rgba(107,142,120,0.35)' : C.line,
          paddingHorizontal: 14,
          paddingVertical: 13,
          opacity: item.haveAtHome ? 0.75 : 1,
        }}
      >
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            borderWidth: item.checked ? 0 : 2,
            borderColor: C.line,
            backgroundColor: item.checked ? C.terra : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {item.checked && <Ionicons name="checkmark" size={17} color="#FFF" />}
        </View>
        <Pressable style={{ flex: 1 }} onLongPress={() => { removeGroceryItem(item.id); showToast('Item removed', 'trash-outline'); }}>
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 15,
              color: item.checked ? C.inkFaint : C.ink,
              textDecorationLine: item.checked ? 'line-through' : 'none',
            }}
          >
            {item.name}
          </Text>
          <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft, marginTop: 1 }}>
            {fmtQty(item.qty)} {item.unit}
            {item.haveAtHome ? '  ·  in your pantry' : ''}
          </Text>
        </Pressable>
        {item.haveAtHome && <Tag label="At home" tone="sage" />}
        <Pressable onPress={() => toggleHave(item.id)} hitSlop={8} accessibilityLabel="Toggle have at home">
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: item.haveAtHome ? C.sageTint : C.warm,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={item.haveAtHome ? 'home' : 'home-outline'} size={16} color={item.haveAtHome ? C.sageDeep : C.inkFaint} />
          </View>
        </Pressable>
      </View>
    </PressableScale>
  );
}

export default function GroceryScreen() {
  const { grocery, addGroceryItem, clearChecked, buildGrocery, showToast } = useStore();
  const [name, setName] = useState('');

  const needed = grocery.filter((g) => !g.haveAtHome);
  const got = needed.filter((g) => g.checked).length;
  const progress = needed.length ? got / needed.length : 0;

  const sections = useMemo(
    () =>
      AISLES.map((a) => ({ title: a, data: grocery.filter((g) => g.aisle === a) })).filter((s) => s.data.length > 0),
    [grocery],
  );

  const submit = () => {
    if (!name.trim()) return;
    addGroceryItem(name);
    setName('');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(g) => g.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 130 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            <BrandHeader compact />
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 18 }}>
              <Text style={{ fontFamily: F.serifBold, fontSize: 26, color: C.ink }}>Grocery List</Text>
              {got > 0 && (
                <Pressable onPress={() => { clearChecked(); showToast('Checked items cleared', 'checkmark-done'); }} hitSlop={8}>
                  <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.terra }}>Clear {got} checked</Text>
                </Pressable>
              )}
            </View>
            {needed.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ fontFamily: F.med, fontSize: 12.5, color: C.inkSoft }}>
                    {got} of {needed.length} gathered
                  </Text>
                  <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: progress === 1 ? C.sageDeep : C.terra }}>
                    {progress === 1 ? 'Ready to cook!' : `${Math.round(progress * 100)}%`}
                  </Text>
                </View>
                <View style={{ height: 7, borderRadius: 4, backgroundColor: C.warm, overflow: 'hidden' }}>
                  <View style={{ height: 7, borderRadius: 4, backgroundColor: progress === 1 ? C.sage : C.terra, width: `${progress * 100}%` }} />
                </View>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 6 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13 }}>
                <Ionicons name="add" size={17} color={C.inkFaint} />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Add an item — aisle auto-sorted"
                  placeholderTextColor={C.inkFaint}
                  style={{ flex: 1, paddingVertical: 12, fontFamily: F.body, fontSize: 14, color: C.ink }}
                  returnKeyType="done"
                  onSubmitEditing={submit}
                />
              </View>
              <PressableScale onPress={submit} label="Add item">
                <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: C.terra, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="arrow-up" size={19} color="#FFF" />
                </View>
              </PressableScale>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8, backgroundColor: C.bg }}>
            <Ionicons name={AISLE_ICONS[section.title as Aisle] as any} size={15} color={C.sageDeep} />
            <Text style={{ fontFamily: F.serif, fontSize: 16, color: C.ink, flex: 1 }}>{section.title}</Text>
            <Text style={{ fontFamily: F.semi, fontSize: 11.5, color: C.inkFaint }}>
              {section.data.filter((d) => !d.haveAtHome && !d.checked).length} to grab
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 20, paddingVertical: 4 }}>
            <Row item={item} />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="basket-outline"
            title="Your list is clear"
            body="Build it from your meal plan in one tap — every ingredient, merged and sorted by aisle."
            cta="Build from Meal Plan"
            onCta={() => {
              const n = buildGrocery('week');
              showToast(n > 0 ? `${n} items added by aisle` : 'Plan some dinners first', 'basket');
              if (n === 0) nav('Tabs', { screen: 'Planner' });
            }}
          />
        }
        ListFooterComponent={
          grocery.length > 0 ? (
            <Text style={{ fontFamily: F.body, fontSize: 11, color: C.inkFaint, textAlign: 'center', paddingTop: 18 }}>
              Tap to check off · tap the house for “have at home” · long-press to remove
            </Text>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
