import { create } from 'zustand';
import { useEffect, useRef } from 'react';

export type Tab = 'home' | 'workout' | 'exercises' | 'profile';
export interface Route {
  screen: string;
  props?: any;
  key: string;
}

let k = 0;
const root = (screen: string): Route => ({ screen, key: 'r' + k++ });

interface NavState {
  tab: Tab;
  stacks: Record<Tab, Route[]>;
  workoutOpen: boolean;
  setTab: (t: Tab) => void;
  push: (screen: string, props?: any) => void;
  pop: () => void;
  replace: (screen: string, props?: any) => void;
  openWorkout: (v: boolean) => void;
}

export const useNav = create<NavState>((set, get) => ({
  tab: 'home',
  stacks: {
    home: [root('home')],
    workout: [root('workout')],
    exercises: [root('exercises')],
    profile: [root('profile')],
  },
  workoutOpen: false,
  setTab: (t) => {
    const s = get();
    if (s.tab === t && s.stacks[t].length > 1) {
      set({ stacks: { ...s.stacks, [t]: [s.stacks[t][0]] } });
    } else set({ tab: t });
    window.scrollTo(0, 0);
  },
  push: (screen, props) => {
    const s = get();
    set({ stacks: { ...s.stacks, [s.tab]: [...s.stacks[s.tab], { screen, props, key: 'r' + k++ }] } });
  },
  pop: () => {
    const s = get();
    const st = s.stacks[s.tab];
    if (st.length > 1) set({ stacks: { ...s.stacks, [s.tab]: st.slice(0, -1) } });
  },
  replace: (screen, props) => {
    const s = get();
    const st = s.stacks[s.tab];
    set({ stacks: { ...s.stacks, [s.tab]: [...st.slice(0, -1), { screen, props, key: 'r' + k++ }] } });
  },
  openWorkout: (v) => set({ workoutOpen: v }),
}));

// ---- Back button handling (Android hardware back + in-app) ----
const handlers: { id: number; fn: () => void }[] = [];
let hid = 0;
export function useBack(fn: () => void, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const id = ++hid;
    handlers.push({ id, fn: () => ref.current() });
    return () => {
      const i = handlers.findIndex((h) => h.id === id);
      if (i >= 0) handlers.splice(i, 1);
    };
  }, [active]);
}

/** returns true if handled */
export function handleBack(): boolean {
  const top = handlers[handlers.length - 1];
  if (top) {
    top.fn();
    return true;
  }
  const s = useNav.getState();
  if (s.workoutOpen) {
    s.openWorkout(false);
    return true;
  }
  if (s.stacks[s.tab].length > 1) {
    s.pop();
    return true;
  }
  if (s.tab !== 'home') {
    s.setTab('home');
    return true;
  }
  return false;
}
