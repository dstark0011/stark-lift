import type { Exercise, ExType, Settings, WExercise, WSet, Workout } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const KG_PER_LB = 0.45359237;
export const KM_PER_MI = 1.609344;

export const toDispW = (kg: number | undefined, s: Settings) =>
  kg == null ? undefined : s.unit === 'kg' ? round(kg, 2) : round(kg / KG_PER_LB, 1);
export const fromDispW = (v: number | undefined, s: Settings) =>
  v == null || isNaN(v) ? undefined : s.unit === 'kg' ? v : v * KG_PER_LB;
export const toDispD = (km: number | undefined, s: Settings) =>
  km == null ? undefined : s.distUnit === 'km' ? round(km, 2) : round(km / KM_PER_MI, 2);
export const fromDispD = (v: number | undefined, s: Settings) =>
  v == null || isNaN(v) ? undefined : s.distUnit === 'km' ? v : v * KM_PER_MI;

export const round = (n: number, d = 1) => {
  const p = Math.pow(10, d);
  return Math.round(n * p) / p;
};

export const fmtNum = (n: number) => {
  if (n >= 10000) return Math.round(n).toLocaleString('en-GB');
  if (Math.abs(n) >= 100) return (Math.round(n * 10) / 10).toLocaleString('en-GB');
  return (Math.round(n * 100) / 100).toLocaleString('en-GB');
};

export const fmtW = (kg: number | undefined, s: Settings) =>
  kg == null ? '-' : `${fmtNum(toDispW(kg, s)!)} ${s.unit}`;

export const fmtVol = (kg: number, s: Settings) => `${fmtNum(toDispW(kg, s)!)} ${s.unit}`;

export const fmtDur = (sec: number) => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s ? s + 's' : ''}`.trim();
  return `${s}s`;
};

export const fmtClock = (sec: number) => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
};

export const fmtDate = (t: number, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(t).toLocaleDateString('en-GB', opts);

export const fmtTime = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const relDay = (t: number) => {
  const d = new Date(t);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(today) - start(d)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' });
  return fmtDate(t);
};

/** Epley estimated one-rep max */
export const e1rm = (w: number, r: number) => (r <= 0 ? 0 : r === 1 ? w : w * (1 + r / 30));

export const usesWeight = (t: ExType) => t === 'weight_reps' || t === 'bodyweight' || t === 'assisted' || t === 'weight_distance';
export const usesReps = (t: ExType) => t === 'weight_reps' || t === 'bodyweight' || t === 'assisted';
export const usesDuration = (t: ExType) => t === 'duration' || t === 'distance_duration';
export const usesDistance = (t: ExType) => t === 'distance_duration' || t === 'weight_distance';

export const setVolume = (s: WSet, t: ExType) =>
  t === 'weight_reps' && s.done && s.kind !== 'warmup' ? (s.weight || 0) * (s.reps || 0) : 0;

export const workoutVolume = (w: Workout, lib: Record<string, Exercise>) =>
  w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s, lib[e.exerciseId]?.type || 'weight_reps'), 0), 0);

export const workoutSets = (w: Workout) => w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
export const workoutReps = (w: Workout) =>
  w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.done && s.kind !== 'warmup' ? s.reps || 0 : 0), 0), 0);

export const setLabel = (s: WSet, t: ExType, st: Settings) => {
  const parts: string[] = [];
  if (t === 'weight_reps') parts.push(`${fmtNum(toDispW(s.weight || 0, st)!)}${st.unit} × ${s.reps ?? 0}`);
  else if (t === 'bodyweight') parts.push(`${s.weight ? '+' + fmtNum(toDispW(s.weight, st)!) + st.unit + ' × ' : ''}${s.reps ?? 0} reps`);
  else if (t === 'assisted') parts.push(`${s.weight ? '-' + fmtNum(toDispW(s.weight, st)!) + st.unit + ' × ' : ''}${s.reps ?? 0} reps`);
  else if (t === 'duration') parts.push(fmtClock(s.duration || 0));
  else if (t === 'distance_duration') parts.push(`${toDispD(s.distance || 0, st)}${st.distUnit} in ${fmtClock(s.duration || 0)}`);
  else if (t === 'weight_distance') parts.push(`${fmtNum(toDispW(s.weight || 0, st)!)}${st.unit} × ${toDispD(s.distance || 0, st)}${st.distUnit}`);
  if (s.rpe) parts.push(`@ RPE ${s.rpe}`);
  return parts.join(' ');
};

/** Best metrics for an exercise from a list of workouts */
export interface Records {
  heaviest?: number;
  best1rm?: number;
  bestSetVol?: number;
  bestSessionVol?: number;
  mostReps?: number;
  longest?: number;
  farthest?: number;
}

export const exerciseRecords = (workouts: Workout[], exId: string): Records => {
  const r: Records = {};
  const mx = (k: keyof Records, v: number | undefined) => {
    if (v == null || !v) return;
    if (r[k] == null || v > (r[k] as number)) r[k] = v;
  };
  for (const w of workouts)
    for (const e of w.exercises) {
      if (e.exerciseId !== exId) continue;
      let sess = 0;
      for (const s of e.sets) {
        if (!s.done || s.kind === 'warmup') continue;
        mx('heaviest', s.weight);
        if (s.weight && s.reps) mx('best1rm', e1rm(s.weight, s.reps));
        if (s.weight && s.reps) mx('bestSetVol', s.weight * s.reps);
        mx('mostReps', s.reps);
        mx('longest', s.duration);
        mx('farthest', s.distance);
        sess += (s.weight || 0) * (s.reps || 0);
      }
      mx('bestSessionVol', sess);
    }
  return r;
};

export const PR_LABELS: Record<keyof Records, string> = {
  heaviest: 'Heaviest weight',
  best1rm: 'Best est. 1RM',
  bestSetVol: 'Best set volume',
  bestSessionVol: 'Best session volume',
  mostReps: 'Most reps',
  longest: 'Longest duration',
  farthest: 'Longest distance',
};

/** PRs set in workout w compared to history before it */
export const workoutPRs = (w: Workout, history: Workout[]) => {
  const before = history.filter((h) => h.start < w.start && h.id !== w.id);
  const out: { exerciseId: string; kind: keyof Records; value: number }[] = [];
  const seen = new Set<string>();
  for (const e of w.exercises) {
    if (seen.has(e.exerciseId)) continue;
    seen.add(e.exerciseId);
    const prev = exerciseRecords(before, e.exerciseId);
    const now = exerciseRecords([w], e.exerciseId);
    const hadHistory = before.some((h) => h.exercises.some((x) => x.exerciseId === e.exerciseId));
    if (!hadHistory) continue;
    (Object.keys(now) as (keyof Records)[]).forEach((k) => {
      const v = now[k]!;
      if (v > (prev[k] || 0) + 1e-9) out.push({ exerciseId: e.exerciseId, kind: k, value: v });
    });
  }
  return out;
};

export const startOfWeek = (t: number, monday = true) => {
  const d = new Date(t);
  const day = d.getDay();
  const diff = monday ? (day + 6) % 7 : day;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff).getTime();
};

export const weekStreak = (workouts: Workout[], monday = true) => {
  if (!workouts.length) return 0;
  const weeks = new Set(workouts.map((w) => startOfWeek(w.start, monday)));
  let cur = startOfWeek(Date.now(), monday);
  if (!weeks.has(cur)) cur -= 7 * 86400000; // current week may still be in progress
  let n = 0;
  while (weeks.has(cur)) {
    n++;
    cur = startOfWeek(cur - 3 * 86400000, monday);
  }
  return n;
};

export const blankSet = (kind: WSet['kind'] = 'normal'): WSet => ({ id: uid(), kind, done: false });

export const cloneExercisesForWorkout = (ex: WExercise[], keepValues = true): WExercise[] => {
  const map: Record<string, string> = {};
  return ex.map((e) => ({
    ...e,
    id: uid(),
    supersetId: e.supersetId ? (map[e.supersetId] ||= uid()) : null,
    sets: e.sets.map((s) => ({ ...(keepValues ? s : { kind: s.kind }), id: uid(), done: false }) as WSet),
  }));
};

export const csvEscape = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export const parseCSV = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
};

export const MUSCLE_GROUPS = [
  'Chest',
  'Shoulders',
  'Triceps',
  'Biceps',
  'Forearms',
  'Lats',
  'Middle Back',
  'Lower Back',
  'Traps',
  'Abdominals',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Adductors',
  'Abductors',
  'Neck',
];

export const EQUIPMENT = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'Kettlebell',
  'EZ Bar',
  'Band',
  'Medicine Ball',
  'Exercise Ball',
  'Foam Roller',
  'Other',
];

export const TYPE_LABELS: Record<ExType, string> = {
  weight_reps: 'Weight & reps',
  bodyweight: 'Bodyweight reps (+ optional weight)',
  assisted: 'Assisted bodyweight',
  duration: 'Duration',
  distance_duration: 'Distance & duration',
  weight_distance: 'Weight & distance',
};

export const plateBreakdown = (totalKg: number, barKg: number, plates: number[]) => {
  let side = (totalKg - barKg) / 2;
  const out: number[] = [];
  if (side <= 0) return { plates: out, remainder: Math.max(0, side * 2) };
  for (const p of [...plates].sort((a, b) => b - a)) {
    while (side >= p - 1e-6) {
      out.push(p);
      side -= p;
    }
  }
  return { plates: out, remainder: round(side * 2, 2) };
};

export const parseDuration = (s: string): number | undefined => {
  s = s.trim();
  if (!s) return undefined;
  if (s.includes(':')) {
    const p = s.split(':').map((x) => parseInt(x || '0', 10));
    return p.reduce((a, b) => a * 60 + (isNaN(b) ? 0 : b), 0);
  }
  const n = parseFloat(s);
  return isNaN(n) ? undefined : Math.round(n);
};
