import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { CookedEntry, Folder, GroceryItem, Recipe, TimerItem } from './types';
import {
  AI_POOL,
  HOLIDAY_MENUS,
  IMPORT_POOL,
  RECIPES,
  SCAN_RECIPE,
  SEED_COOKED,
  SEED_FOLDERS,
  SEED_GROCERY,
  SEED_HOLIDAY_PLAN,
  SEED_SAVED,
  SEED_WEEK_PLAN,
  guessAisle,
} from './data';
import { speak } from './voice';

const KEY = 'simmer-state-v1';

export function tapHaptic() {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

interface Persisted {
  saved: string[];
  folders: Folder[];
  custom: Recipe[];
  weekPlan: (string | null)[];
  holidayMenuId: string;
  holidayPlan: Record<string, string | null>;
  grocery: GroceryItem[];
  fridge: string[];
  cooked: CookedEntry[];
  likes: string[];
}

const DEFAULTS: Persisted = {
  saved: SEED_SAVED,
  folders: SEED_FOLDERS,
  custom: [],
  weekPlan: SEED_WEEK_PLAN,
  holidayMenuId: 'thanksgiving',
  holidayPlan: SEED_HOLIDAY_PLAN,
  grocery: SEED_GROCERY,
  fridge: [],
  cooked: SEED_COOKED,
  likes: [],
};

export interface Toast {
  key: number;
  msg: string;
  icon: string;
}

interface StoreValue extends Persisted {
  ready: boolean;
  allRecipes: Recipe[];
  getRecipe: (id: string) => Recipe | undefined;
  isSaved: (id: string) => boolean;
  toggleFridge: (key: string) => void;
  quickSave: (id: string) => 'saved' | 'removed';
  saveToFolders: (id: string, folderIds: string[]) => void;
  createFolder: (name: string, privacy: 'private' | 'shared') => string;
  deleteFolder: (id: string) => void;
  togglePrivacy: (id: string) => void;
  addToFolder: (folderId: string, ids: string[]) => void;
  removeFromFolder: (folderId: string, recipeId: string) => void;
  setDay: (idx: number, recipeId: string | null) => void;
  setHolidayCourse: (course: string, recipeId: string | null) => void;
  applyHolidayMenu: (menuId: string) => void;
  buildGrocery: (scope: 'week' | 'holiday') => number;
  addGroceryItem: (name: string, qty?: number, unit?: string) => void;
  toggleChecked: (id: string) => void;
  toggleHave: (id: string) => void;
  removeGroceryItem: (id: string) => void;
  clearChecked: () => void;
  addCustomRecipe: (r: Recipe, folderId?: string) => void;
  addCooked: (recipeId: string, photo: string) => void;
  toggleLike: (postId: string) => void;
  timers: TimerItem[];
  startTimer: (label: string, minutes: number) => void;
  toggleTimer: (id: string) => void;
  removeTimer: (id: string) => void;
  toast: Toast | null;
  showToast: (msg: string, icon?: string) => void;
  importOpen: boolean;
  setImportOpen: (v: boolean) => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [p, setP] = useState<Persisted>(DEFAULTS);
  const [timers, setTimers] = useState<TimerItem[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const announced = useRef<Set<string>>(new Set());

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            setP({ ...DEFAULTS, ...parsed });
          } catch {
            /* corrupted storage — fall back to seeds */
          }
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
  }, [p, ready]);

  /* toast auto-dismiss */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((msg: string, icon = 'checkmark-circle') => {
    setToast({ key: Date.now(), msg, icon });
  }, []);

  /* timer engine */
  useEffect(() => {
    const iv = setInterval(() => {
      setTimers((prev) => {
        if (!prev.some((t) => t.running && !t.done)) return prev;
        return prev.map((t) =>
          t.running && !t.done
            ? t.leftSec <= 1
              ? { ...t, leftSec: 0, running: false, done: true }
              : { ...t, leftSec: t.leftSec - 1 }
            : t,
        );
      });
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    for (const t of timers) {
      if (t.done && !announced.current.has(t.id)) {
        announced.current.add(t.id);
        showToast(`${t.label} — time's up!`, 'alarm');
        speak(`Your ${t.label} timer is done.`);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      }
    }
  }, [timers, showToast]);

  const universe = useMemo(() => [...RECIPES, ...IMPORT_POOL, ...AI_POOL, SCAN_RECIPE, ...p.custom], [p.custom]);
  const byId = useMemo(() => new Map(universe.map((r) => [r.id, r])), [universe]);
  const allRecipes = useMemo(() => [...RECIPES, ...p.custom], [p.custom]);

  const getRecipe = useCallback((id: string) => byId.get(id), [byId]);
  const isSaved = useCallback((id: string) => p.saved.includes(id), [p.saved]);

  const toggleFridge = useCallback((key: string) => {
    tapHaptic();
    setP((s) => ({
      ...s,
      fridge: s.fridge.includes(key) ? s.fridge.filter((k) => k !== key) : [...s.fridge, key],
    }));
  }, []);

  const quickSave = useCallback(
    (id: string): 'saved' | 'removed' => {
      tapHaptic();
      const was = p.saved.includes(id);
      setP((s) => {
        if (was) {
          return {
            ...s,
            saved: s.saved.filter((x) => x !== id),
            folders: s.folders.map((f) => ({ ...f, recipeIds: f.recipeIds.filter((x) => x !== id) })),
          };
        }
        return {
          ...s,
          saved: [...s.saved, id],
          folders: s.folders.map((f) => (f.id === 'quick' ? { ...f, recipeIds: [...f.recipeIds, id] } : f)),
        };
      });
      return was ? 'removed' : 'saved';
    },
    [p.saved],
  );

  const saveToFolders = useCallback((id: string, folderIds: string[]) => {
    setP((s) => ({
      ...s,
      saved: folderIds.length > 0 && !s.saved.includes(id) ? [...s.saved, id] : folderIds.length === 0 ? s.saved.filter((x) => x !== id) : s.saved,
      folders: s.folders.map((f) => {
        const should = folderIds.includes(f.id);
        const has = f.recipeIds.includes(id);
        if (should && !has) return { ...f, recipeIds: [...f.recipeIds, id] };
        if (!should && has) return { ...f, recipeIds: f.recipeIds.filter((x) => x !== id) };
        return f;
      }),
    }));
  }, []);

  const createFolder = useCallback((name: string, privacy: 'private' | 'shared') => {
    const id = `f-${Date.now()}`;
    setP((s) => ({ ...s, folders: [...s.folders, { id, name, privacy, recipeIds: [], cover: 'ingredients' }] }));
    return id;
  }, []);

  const deleteFolder = useCallback((id: string) => {
    setP((s) => ({ ...s, folders: s.folders.filter((f) => f.id !== id) }));
  }, []);

  const togglePrivacy = useCallback((id: string) => {
    tapHaptic();
    setP((s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === id ? { ...f, privacy: f.privacy === 'private' ? 'shared' : 'private' } : f)),
    }));
  }, []);

  const addToFolder = useCallback((folderId: string, ids: string[]) => {
    setP((s) => ({
      ...s,
      saved: [...new Set([...s.saved, ...ids])],
      folders: s.folders.map((f) =>
        f.id === folderId ? { ...f, recipeIds: [...new Set([...f.recipeIds, ...ids])] } : f,
      ),
    }));
  }, []);

  const removeFromFolder = useCallback((folderId: string, recipeId: string) => {
    setP((s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === folderId ? { ...f, recipeIds: f.recipeIds.filter((x) => x !== recipeId) } : f)),
    }));
  }, []);

  const setDay = useCallback((idx: number, recipeId: string | null) => {
    tapHaptic();
    setP((s) => {
      const weekPlan = [...s.weekPlan];
      weekPlan[idx] = recipeId;
      return { ...s, weekPlan };
    });
  }, []);

  const setHolidayCourse = useCallback((course: string, recipeId: string | null) => {
    tapHaptic();
    setP((s) => ({ ...s, holidayPlan: { ...s.holidayPlan, [course]: recipeId } }));
  }, []);

  const applyHolidayMenu = useCallback((menuId: string) => {
    const menu = HOLIDAY_MENUS.find((m) => m.id === menuId);
    if (!menu) return;
    const plan: Record<string, string | null> = {};
    menu.courses.forEach((c) => (plan[c.course] = c.recipeId));
    setP((s) => ({ ...s, holidayMenuId: menuId, holidayPlan: plan }));
  }, []);

  const buildGrocery = useCallback(
    (scope: 'week' | 'holiday'): number => {
      const ids = (
        scope === 'week' ? p.weekPlan : Object.values(p.holidayPlan)
      ).filter(Boolean) as string[];
      const merged = new Map<string, GroceryItem>();
      let added = 0;
      setP((s) => {
        const existing = [...s.grocery];
        for (const id of ids) {
          const r = byId.get(id);
          if (!r) continue;
          for (const ing of r.ingredients) {
            const nameKey = ing.name.split(',')[0].trim().toLowerCase();
            const found = existing.find((g) => g.name.toLowerCase() === nameKey && g.unit === ing.unit);
            if (found) continue;
            const dup = merged.get(nameKey + ing.unit);
            if (dup) {
              dup.qty += ing.qty;
              continue;
            }
            const item: GroceryItem = {
              id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: nameKey.charAt(0).toUpperCase() + nameKey.slice(1),
              qty: ing.qty,
              unit: ing.unit,
              aisle: ing.aisle,
              checked: false,
              haveAtHome: false,
            };
            merged.set(nameKey + ing.unit, item);
            existing.push(item);
            added += 1;
          }
        }
        return { ...s, grocery: existing };
      });
      tapHaptic();
      return added;
    },
    [p.weekPlan, p.holidayPlan, byId],
  );

  const addGroceryItem = useCallback((name: string, qty = 1, unit = '') => {
    const clean = name.trim();
    if (!clean) return;
    tapHaptic();
    setP((s) => ({
      ...s,
      grocery: [
        {
          id: `g-${Date.now()}`,
          name: clean.charAt(0).toUpperCase() + clean.slice(1),
          qty,
          unit,
          aisle: guessAisle(clean),
          checked: false,
          haveAtHome: false,
        },
        ...s.grocery,
      ],
    }));
  }, []);

  const toggleChecked = useCallback((id: string) => {
    tapHaptic();
    setP((s) => ({
      ...s,
      grocery: s.grocery.map((g) => (g.id === id ? { ...g, checked: !g.checked, haveAtHome: false } : g)),
    }));
  }, []);

  const toggleHave = useCallback((id: string) => {
    tapHaptic();
    setP((s) => ({
      ...s,
      grocery: s.grocery.map((g) =>
        g.id === id ? { ...g, haveAtHome: !g.haveAtHome, checked: false } : g,
      ),
    }));
  }, []);

  const removeGroceryItem = useCallback((id: string) => {
    setP((s) => ({ ...s, grocery: s.grocery.filter((g) => g.id !== id) }));
  }, []);

  const clearChecked = useCallback(() => {
    setP((s) => ({ ...s, grocery: s.grocery.filter((g) => !g.checked) }));
  }, []);

  const addCustomRecipe = useCallback((r: Recipe, folderId = 'quick') => {
    setP((s) => ({
      ...s,
      custom: [r, ...s.custom.filter((x) => x.id !== r.id)],
      saved: [...new Set([r.id, ...s.saved])],
      folders: s.folders.map((f) =>
        f.id === folderId ? { ...f, recipeIds: [...new Set([r.id, ...f.recipeIds])] } : f,
      ),
    }));
  }, []);

  const addCooked = useCallback((recipeId: string, photo: string) => {
    setP((s) => ({
      ...s,
      cooked: [
        { id: `ck-${Date.now()}`, recipeId, photo, date: new Date().toISOString().slice(0, 10) },
        ...s.cooked,
      ],
    }));
  }, []);

  const toggleLike = useCallback((postId: string) => {
    tapHaptic();
    setP((s) => ({
      ...s,
      likes: s.likes.includes(postId) ? s.likes.filter((x) => x !== postId) : [...s.likes, postId],
    }));
  }, []);

  const startTimer = useCallback((label: string, minutes: number) => {
    tapHaptic();
    setTimers((prev) => {
      const existing = prev.find((t) => t.label === label);
      if (existing) {
        announced.current.delete(existing.id);
        return prev.map((t) =>
          t.id === existing.id
            ? { ...t, totalSec: minutes * 60, leftSec: minutes * 60, running: true, done: false }
            : t,
        );
      }
      return [
        ...prev,
        { id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label, totalSec: minutes * 60, leftSec: minutes * 60, running: true, done: false },
      ];
    });
  }, []);

  const toggleTimer = useCallback((id: string) => {
    tapHaptic();
    setTimers((prev) =>
      prev.map((t) => (t.id === id && !t.done ? { ...t, running: !t.running } : t)),
    );
  }, []);

  const removeTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value: StoreValue = {
    ...p,
    ready,
    allRecipes,
    getRecipe,
    isSaved,
    toggleFridge,
    quickSave,
    saveToFolders,
    createFolder,
    deleteFolder,
    togglePrivacy,
    addToFolder,
    removeFromFolder,
    setDay,
    setHolidayCourse,
    applyHolidayMenu,
    buildGrocery,
    addGroceryItem,
    toggleChecked,
    toggleHave,
    removeGroceryItem,
    clearChecked,
    addCustomRecipe,
    addCooked,
    toggleLike,
    timers,
    startTimer,
    toggleTimer,
    removeTimer,
    toast,
    showToast,
    importOpen,
    setImportOpen,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}
