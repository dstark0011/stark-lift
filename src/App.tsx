import { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { useLibStore, useStore } from './store';
import { handleBack, useNav, type Tab } from './nav';
import { Icon } from './components/Icon';
import { DialogHost } from './components/ui';
import { isNative } from './native';
import { HomeScreen, WorkoutDetail, WorkoutDone, WorkoutEdit, CalendarScreen, HistoryScreen } from './screens/Workouts';
import { WorkoutTab, RoutineEditor, RoutineView, ProgramsScreen, ProgramScreen } from './screens/WorkoutTab';
import { ActiveWorkout, WorkoutMiniBar } from './screens/ActiveWorkout';
import { ExerciseDetailScreen } from './screens/ExerciseDetail';
import { ExercisesTab, ProfileScreen, StatsScreen, ExerciseStatsScreen, MeasurementsScreen, SettingsScreen } from './screens/Profile';

const SCREENS: Record<string, (p: any) => React.ReactNode> = {
  home: HomeScreen,
  workout: WorkoutTab,
  exercises: ExercisesTab,
  profile: ProfileScreen,
  exercise: ExerciseDetailScreen,
  workoutDetail: WorkoutDetail,
  workoutDone: WorkoutDone,
  workoutEdit: WorkoutEdit,
  routine: RoutineView,
  routineEdit: RoutineEditor,
  programs: ProgramsScreen,
  program: ProgramScreen,
  calendar: CalendarScreen,
  history: HistoryScreen,
  stats: StatsScreen,
  exerciseStats: ExerciseStatsScreen,
  measurements: MeasurementsScreen,
  settings: SettingsScreen,
};

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'workout', label: 'Workout', icon: 'dumbbell' },
  { id: 'exercises', label: 'Exercises', icon: 'book' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

export default function App() {
  const hydrated = useStore((s) => s.hydrated);
  const theme = useStore((s) => s.settings.theme);
  const active = useStore((s) => s.active);
  const loadLib = useLibStore((s) => s.load);
  const libLoaded = useLibStore((s) => s.loaded);
  const { tab, stacks, workoutOpen, setTab } = useNav();

  useEffect(() => {
    loadLib();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (isNative) {
      StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#121212' : '#ffffff' }).catch(() => {});
    }
  }, [theme]);

  useEffect(() => {
    if (hydrated && libLoaded && isNative) SplashScreen.hide().catch(() => {});
  }, [hydrated, libLoaded]);

  useEffect(() => {
    if (!isNative) return;
    const sub = CapApp.addListener('backButton', () => {
      if (!handleBack()) CapApp.minimizeApp();
    });
    return () => {
      sub.then((s) => s.remove());
    };
  }, []);

  // reopen active workout after app restart
  useEffect(() => {
    if (hydrated && useStore.getState().active) useNav.getState().openWorkout(true);
  }, [hydrated]);

  if (!hydrated || !libLoaded)
    return (
      <div className="splash">
        <Icon name="dumbbell" size={48} />
      </div>
    );

  const stack = stacks[tab];
  const top = stack[stack.length - 1];
  const Screen = SCREENS[top.screen];

  return (
    <div className="app">
      <main className="main" key={top.key}>
        <Screen {...(top.props || {})} />
      </main>
      {active && !workoutOpen && <WorkoutMiniBar />}
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={24} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      {active && workoutOpen && <ActiveWorkout />}
      <DialogHost />
    </div>
  );
}
