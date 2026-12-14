import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type { ActiveWorkout, Exercise, Folder, Measurement, Routine, Settings, Workout } from './types';
import { uid } from './utils';

const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet(name)) ?? localStorage.getItem(name),
  setItem: async (name, value) => {
    await idbSet(name, value);
  },
  removeItem: async (name) => {
    await idbDel(name);
  },
};

export const DEFAULT_SETTINGS: Settings = {
  unit: 'kg',
  distUnit: 'km',
  sizeUnit: 'cm',
  defaultRest: 90,
  theme: 'dark',
  barWeight: 20,
  plates: [25, 20, 15, 10, 5, 2.5, 1.25],
  restVibrate: true,
  restNotify: true,
  showRpe: false,
  weekStartsMonday: true,
  name: '',
};

interface State {
  settings: Settings;
  workouts: Workout[];
  routines: Routine[];
  folders: Folder[];
  customExercises: Exercise[];
  measurements: Measurement[];
  active: ActiveWorkout | null;
  favourites: string[];
  hydrated: boolean;

  setSettings: (p: Partial<Settings>) => void;
  startWorkout: (w?: Partial<ActiveWorkout>) => void;
  updateActive: (fn: (d: ActiveWorkout) => void) => void;
  finishActive: () => Workout | null;
  discardActive: () => void;
  saveWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
  saveRoutine: (r: Routine) => void;
  deleteRoutine: (id: string) => void;
  reorderRoutine: (id: string, dir: -1 | 1) => void;
  saveFolder: (f: Folder) => void;
  deleteFolder: (id: string) => void;
  saveCustomExercise: (e: Exercise) => void;
  deleteCustomExercise: (id: string) => void;
  saveMeasurement: (m: Measurement) => void;
  deleteMeasurement: (id: string) => void;
  toggleFavourite: (id: string) => void;
  importAll: (data: Partial<State>, mode: 'merge' | 'replace') => void;
}

const sortW = (w: Workout[]) => [...w].sort((a, b) => b.start - a.start);

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      workouts: [],
      routines: [],
      folders: [],
      customExercises: [],
      measurements: [],
      active: null,
      favourites: [],
      hydrated: false,

      setSettings: (p) => set({ settings: { ...get().settings, ...p } }),
      startWorkout: (w) =>
        set({
          active: {
            id: uid(),
            title: w?.title || defaultTitle(),
            notes: '',
            start: Date.now(),
            end: 0,
            exercises: [],
            restEndsAt: null,
            ...w,
          },
        }),
      updateActive: (fn) => {
        const a = get().active;
        if (!a) return;
        const d = structuredClone(a);
        fn(d);
        set({ active: d });
      },
      finishActive: () => {
        const a = get().active;
        if (!a) return null;
        const { restEndsAt, restTotal, ...rest } = a;
        const w: Workout = {
          ...rest,
          end: a.end || Date.now(),
          exercises: a.exercises
            .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
            .filter((e) => e.sets.length),
        };
        set({ workouts: sortW([w, ...get().workouts]), active: null });
        return w;
      },
      discardActive: () => set({ active: null }),
      saveWorkout: (w) => set({ workouts: sortW([w, ...get().workouts.filter((x) => x.id !== w.id)]) }),
      deleteWorkout: (id) => set({ workouts: get().workouts.filter((x) => x.id !== id) }),
      saveRoutine: (r) => {
        const rs = get().routines;
        const i = rs.findIndex((x) => x.id === r.id);
        set({ routines: i >= 0 ? rs.map((x) => (x.id === r.id ? r : x)) : [...rs, r] });
      },
      deleteRoutine: (id) => set({ routines: get().routines.filter((x) => x.id !== id) }),
      reorderRoutine: (id, dir) => {
        const rs = [...get().routines];
        const i = rs.findIndex((x) => x.id === id);
        const r = rs[i];
        let j = i + dir;
        while (j >= 0 && j < rs.length && (rs[j].folderId || null) !== (r.folderId || null)) j += dir;
        if (j < 0 || j >= rs.length) return;
        [rs[i], rs[j]] = [rs[j], rs[i]];
        set({ routines: rs });
      },
      saveFolder: (f) => {
        const fs = get().folders;
        set({ folders: fs.some((x) => x.id === f.id) ? fs.map((x) => (x.id === f.id ? f : x)) : [...fs, f] });
      },
      deleteFolder: (id) =>
        set({
          folders: get().folders.filter((x) => x.id !== id),
          routines: get().routines.map((r) => (r.folderId === id ? { ...r, folderId: null } : r)),
        }),
      saveCustomExercise: (e) => {
        const cs = get().customExercises;
        set({ customExercises: cs.some((x) => x.id === e.id) ? cs.map((x) => (x.id === e.id ? e : x)) : [...cs, e] });
      },
      deleteCustomExercise: (id) => set({ customExercises: get().customExercises.filter((x) => x.id !== id) }),
      saveMeasurement: (m) => {
        const ms = get().measurements.filter((x) => x.id !== m.id);
        set({ measurements: [...ms, m].sort((a, b) => b.date - a.date) });
      },
      deleteMeasurement: (id) => set({ measurements: get().measurements.filter((x) => x.id !== id) }),
      toggleFavourite: (id) => {
        const f = get().favourites;
        set({ favourites: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] });
      },
      importAll: (data, mode) => {
        if (mode === 'replace') {
          set({
            settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
            workouts: sortW(data.workouts || []),
            routines: data.routines || [],
            folders: data.folders || [],
            customExercises: data.customExercises || [],
            measurements: data.measurements || [],
            favourites: data.favourites || [],
          });
          return;
        }
        const s = get();
        const merge = <T extends { id: string }>(a: T[], b: T[] = []) => {
          const ids = new Set(a.map((x) => x.id));
          return [...a, ...b.filter((x) => !ids.has(x.id))];
        };
        set({
          workouts: sortW(merge(s.workouts, data.workouts)),
          routines: merge(s.routines, data.routines),
          folders: merge(s.folders, data.folders),
          customExercises: merge(s.customExercises, data.customExercises),
          measurements: merge(s.measurements, data.measurements).sort((a, b) => b.date - a.date),
        });
      },
    }),
    {
      name: 'stark-lift',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: ({ hydrated, ...rest }) =>
        Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as any,
      merge: (persisted: any, current) => ({
        ...current,
        ...(persisted || {}),
        settings: { ...DEFAULT_SETTINGS, ...(persisted?.settings || {}) },
      }),
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

export function defaultTitle() {
  const h = new Date().getHours();
  if (h < 5) return 'Night Workout';
  if (h < 12) return 'Morning Workout';
  if (h < 17) return 'Afternoon Workout';
  return 'Evening Workout';
}

// ---- Exercise library ----
interface LibState {
  base: Exercise[];
  loaded: boolean;
  load: () => Promise<void>;
}
export const useLibStore = create<LibState>((set, get) => ({
  base: [],
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    const r = await fetch('./exercises.json');
    const base = (await r.json()) as Exercise[];
    set({ base, loaded: true });
  },
}));

import { useMemo } from 'react';
export function useLibrary() {
  const base = useLibStore((s) => s.base);
  const custom = useStore((s) => s.customExercises);
  return useMemo(() => {
    const all = [...custom.map((c) => ({ ...c, custom: true })), ...base].sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    );
    const byId: Record<string, Exercise> = {};
    for (const e of all) byId[e.id] = e;
    return { all, byId };
  }, [base, custom]);
}

export const unknownExercise = (id: string): Exercise => ({
  id,
  name: 'Unknown exercise',
  primary: [],
  secondary: [],
  equipment: 'Other',
  category: 'Strength',
  instructions: [],
  images: [],
  type: 'weight_reps',
});
