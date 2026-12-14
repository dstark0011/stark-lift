export type ExType =
  | 'weight_reps'
  | 'bodyweight'
  | 'assisted'
  | 'duration'
  | 'distance_duration'
  | 'weight_distance';

export interface Exercise {
  id: string;
  name: string;
  primary: string[];
  secondary: string[];
  equipment: string;
  category: string;
  level?: string;
  mechanic?: string;
  instructions: string[];
  images: string[];
  type: ExType;
  custom?: boolean;
  aliases?: string[];
  pop?: number;
}

export type SetKind = 'normal' | 'warmup' | 'drop' | 'failure';

export interface WSet {
  id: string;
  kind: SetKind;
  weight?: number; // kg (extra weight for bodyweight, assistance for assisted)
  reps?: number;
  distance?: number; // km
  duration?: number; // seconds
  rpe?: number;
  done: boolean;
}

export interface WExercise {
  id: string;
  exerciseId: string;
  notes: string;
  restSec: number;
  supersetId?: string | null;
  sets: WSet[];
  /** targets copied from a routine, used as placeholders */
  targets?: WSet[];
}

export interface Workout {
  id: string;
  title: string;
  notes: string;
  start: number;
  end: number;
  routineId?: string;
  exercises: WExercise[];
}

export interface ActiveWorkout extends Workout {
  restEndsAt?: number | null;
  restTotal?: number;
}

export interface Routine {
  id: string;
  title: string;
  notes: string;
  folderId?: string | null;
  exercises: WExercise[];
  created: number;
}

export interface Folder {
  id: string;
  name: string;
}

export interface Measurement {
  id: string;
  date: number;
  weight?: number;
  bodyFat?: number;
  neck?: number;
  shoulders?: number;
  chest?: number;
  leftArm?: number;
  rightArm?: number;
  waist?: number;
  hips?: number;
  leftThigh?: number;
  rightThigh?: number;
  calves?: number;
}

export interface Settings {
  unit: 'kg' | 'lbs';
  distUnit: 'km' | 'mi';
  sizeUnit: 'cm' | 'in';
  defaultRest: number;
  theme: 'dark' | 'light';
  barWeight: number; // kg
  plates: number[]; // kg
  restVibrate: boolean;
  restNotify: boolean;
  showRpe: boolean;
  weekStartsMonday: boolean;
  name: string;
}
