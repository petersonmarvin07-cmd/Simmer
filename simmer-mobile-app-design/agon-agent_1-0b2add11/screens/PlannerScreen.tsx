import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BrandHeader } from '../components/Logo';
import { RowCard } from '../components/RecipeCard';
import { Chip, PrimaryButton, Segmented, Tag } from '../components/ui';
import { RecipePickerSheet } from '../components/pickers';
import { useStore } from '../lib/store';
import { nav } from '../lib/navigation';
import { FULL_DAYS, HOLIDAY_MENUS, WEEKDAYS, thanksgivingDate, todayIndex, weekDates } from '../lib/data';
import IMAGES from '../lib/images';
import { C, F, R, fmtTime, shadow } from '../lib/theme';

export default function PlannerScreen({ route }: any) {
  const { weekPlan, holidayPlan, holidayMenuId, getRecipe, setDay, setHolidayCourse, applyHolidayMenu, buildGrocery, showToast } = useStore();
  const [mode, setMode] = useState<'This Week' | 'Festive Menu'>(route?.params?.mode === 'holiday' ? 'Festive Menu' : 'This Week');
  const dates = useMemo(weekDates, []);
  const today = todayIndex();
  const [selDay, setSelDay] = useState(today);
  const [pickerFor, setPickerFor] = useState<number | 'course' | null>(null);
  const [courseTarget, setCourseTarget] = useState('Main');

  useEffect(() => {
    if (route?.params?.mode === 'holiday') setMode('Festive Menu');
  }, [route?.params?.mode]);

  const thanksgiving = thanksgivingDate();
  const daysUntil = Math.ceil((thanksgiving.getTime() - Date.now()) / 86400000);
  const menu = HOLIDAY_MENUS.find((m) => m.id === holidayMenuId) ?? HOLIDAY_MENUS[0];

  const plannedCount = weekPlan.filter(Boolean).length;
  const feastCount = Object.values(holidayPlan).filter(Boolean).length;

  const buildList = (scope: 'week' | 'holiday') => {
    const n = buildGrocery(scope);
    showToast(n > 0 ? `${n} items added by aisle` : 'Everything already on your list', 'basket');
    setTimeout(() => nav('Tabs', { screen: 'Grocery' }), 350);
  };

  const selRecipe = weekPlan[selDay] ? getRecipe(weekPlan[selDay]!) : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <BrandHeader compact />
          <Text style={{ fontFamily: F.serifBold, fontSize: 26, color: C.ink, marginTop: 18 }}>Meal Plan</Text>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.inkSoft, marginTop: 3, marginBottom: 14 }}>
            {mode === 'This Week' ? `${plannedCount} of 7 dinners planned` : `${feastCount} of 4 courses assigned`}
          </Text>
          <Segmented options={['This Week', 'Festive Menu']} value={mode} onChange={(v) => setMode(v as any)} />
        </View>

        {mode === 'This Week' ? (
          <View>
            {/* day strip */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 9, paddingTop: 18 }}>
              {dates.map((d, i) => {
                const active = i === selDay;
                const isToday = i === today;
                const assigned = !!weekPlan[i];
                return (
                  <Pressable
                    key={i}
                    onPress={() => setSelDay(i)}
                    style={{ width: 58, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 18, backgroundColor: active ? C.ink : C.surface, borderWidth: 1, borderColor: active ? C.ink : C.line }}
                  >
                    <Text style={{ fontFamily: F.semi, fontSize: 10.5, letterSpacing: 0.8, color: active ? 'rgba(255,255,255,0.7)' : C.inkSoft }}>
                      {WEEKDAYS[i].toUpperCase()}
                    </Text>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isToday ? C.terra : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: F.bold, fontSize: 15, color: isToday ? '#FFF' : active ? '#FFF' : C.ink }}>{d.getDate()}</Text>
                    </View>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: assigned ? (active ? C.amber : C.sage) : 'transparent' }} />
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* selected day */}
            <View style={{ marginHorizontal: 20, marginTop: 16, backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 16, ...shadow.soft }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Text style={{ fontFamily: F.serif, fontSize: 18, color: C.ink, flex: 1 }}>
                  {FULL_DAYS[selDay]} · {dates[selDay].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
                {selDay === today && <Tag label="Tonight" tone="terra" />}
              </View>
              {selRecipe ? (
                <View style={{ gap: 12 }}>
                  <RowCard recipe={selRecipe} onPress={() => nav('RecipeDetail', { id: selRecipe.id })} />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Pressable onPress={() => setPickerFor(selDay)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.warm, borderRadius: 14, paddingVertical: 12 }}>
                      <Ionicons name="swap-horizontal" size={15} color={C.ink} />
                      <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.ink }}>Change</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setDay(selDay, null);
                        showToast('Dinner cleared', 'calendar-outline');
                      }}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.warm, borderRadius: 14, paddingVertical: 12 }}
                    >
                      <Ionicons name="trash-outline" size={15} color={C.danger} />
                      <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.danger }}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => setPickerFor(selDay)}
                  style={{ alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.terra, borderRadius: 18, paddingVertical: 26, backgroundColor: 'rgba(217,93,57,0.04)' }}
                >
                  <Ionicons name="add-circle-outline" size={26} color={C.terra} />
                  <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: C.terra }}>Assign a recipe to {WEEKDAYS[selDay]}</Text>
                  <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft }}>From your cookbook or all of Discover</Text>
                </Pressable>
              )}
            </View>

            {/* week overview */}
            <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
              <Text style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, marginBottom: 10 }}>The whole week</Text>
              <View style={{ backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }}>
                {weekPlan.map((rid, i) => {
                  const r = rid ? getRecipe(rid) : undefined;
                  return (
                    <Pressable
                      key={i}
                      onPress={() => setSelDay(i)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: i === 6 ? 0 : 1, borderColor: C.line }}
                    >
                      <Text style={{ fontFamily: F.semi, fontSize: 12, color: i === today ? C.terra : C.inkSoft, width: 34 }}>{WEEKDAYS[i]}</Text>
                      {r ? (
                        <>
                          <Image source={IMAGES[r.image]} style={{ width: 34, height: 34, borderRadius: 9 }} contentFit="cover" />
                          <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.med, fontSize: 13, color: C.ink }}>{r.title}</Text>
                          <Text style={{ fontFamily: F.body, fontSize: 11, color: C.inkFaint }}>{fmtTime(r.timeMin)}</Text>
                        </>
                      ) : (
                        <Text style={{ flex: 1, fontFamily: F.body, fontSize: 12.5, color: C.inkFaint, fontStyle: 'italic' }}>Nothing planned — tap to add</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
              <PrimaryButton label="Build Grocery List" icon="basket" onPress={() => buildList('week')} />
              <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.inkSoft, textAlign: 'center', marginTop: 8 }}>
                Merges every planned recipe, sorted by aisle
              </Text>
            </View>
          </View>
        ) : (
          <View>
            {/* menu switcher */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingTop: 16 }}>
              {HOLIDAY_MENUS.map((m) => (
                <Chip key={m.id} label={m.title} small selected={m.id === holidayMenuId} onPress={() => applyHolidayMenu(m.id)} />
              ))}
            </ScrollView>

            {/* banner */}
            <View style={{ marginHorizontal: 20, marginTop: 14, borderRadius: R.img, overflow: 'hidden', ...shadow.soft }}>
              <Image source={IMAGES[menu.image]} style={{ width: '100%', height: 130 }} contentFit="cover" />
              <LinearGradient colors={['transparent', 'rgba(20,15,10,0.85)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, paddingTop: 44 }}>
                <Text style={{ fontFamily: F.serif, fontSize: 20, color: '#FFF' }}>{menu.title}</Text>
                <Text style={{ fontFamily: F.med, fontSize: 11.5, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
                  {menu.id === 'thanksgiving'
                    ? `Thanksgiving · Thu Nov ${thanksgiving.getDate()} · ${daysUntil <= 0 ? 'today!' : daysUntil === 1 ? 'tomorrow!' : `in ${daysUntil} days`}`
                    : menu.subtitle}
                </Text>
              </LinearGradient>
            </View>

            {/* courses */}
            <View style={{ paddingHorizontal: 20, marginTop: 18, gap: 12 }}>
              {['Starter', 'Main', 'Sides', 'Dessert'].map((course) => {
                const rid = holidayPlan[course];
                const r = rid ? getRecipe(rid) : undefined;
                return (
                  <View key={course}>
                    <Text style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 1.8, color: C.inkSoft, marginBottom: 7 }}>{course.toUpperCase()}</Text>
                    {r ? (
                      <RowCard
                        recipe={r}
                        compact
                        onPress={() => nav('RecipeDetail', { id: r.id })}
                        right={
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <Pressable
                              onPress={() => {
                                setCourseTarget(course);
                                setPickerFor('course');
                              }}
                              hitSlop={6}
                            >
                              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.warm, alignItems: 'center', justifyContent: 'center' }}>
                                <Ionicons name="swap-horizontal" size={14} color={C.ink} />
                              </View>
                            </Pressable>
                            <Pressable onPress={() => setHolidayCourse(course, null)} hitSlop={6}>
                              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.warm, alignItems: 'center', justifyContent: 'center' }}>
                                <Ionicons name="close" size={14} color={C.danger} />
                              </View>
                            </Pressable>
                          </View>
                        }
                      />
                    ) : (
                      <Pressable
                        onPress={() => {
                          setCourseTarget(course);
                          setPickerFor('course');
                        }}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.sage, borderRadius: 18, paddingVertical: 18, backgroundColor: 'rgba(107,142,120,0.06)' }}
                      >
                        <Ionicons name="add-circle-outline" size={17} color={C.sageDeep} />
                        <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.sageDeep }}>Assign {course.toLowerCase()}</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
              <PrimaryButton label="Build Feast Grocery List" icon="basket" onPress={() => buildList('holiday')} />
            </View>
          </View>
        )}
      </ScrollView>

      <RecipePickerSheet
        open={pickerFor !== null}
        onClose={() => setPickerFor(null)}
        title={pickerFor === 'course' ? `Choose ${courseTarget.toLowerCase()}` : `Dinner for ${typeof pickerFor === 'number' ? WEEKDAYS[pickerFor] : ''}`}
        subtitle="Tap a recipe to assign it"
        selectedIds={[]}
        onPick={(rid) => {
          if (pickerFor === 'course') {
            setHolidayCourse(courseTarget, rid);
            showToast(`${courseTarget} assigned`, 'restaurant');
          } else if (typeof pickerFor === 'number') {
            setDay(pickerFor, rid);
            showToast('Dinner planned', 'calendar');
          }
        }}
      />
    </SafeAreaView>
  );
}
