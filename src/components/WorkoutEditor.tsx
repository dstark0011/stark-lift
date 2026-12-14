import { useState } from 'react';
import type { Exercise, WExercise } from '../types';
import { unknownExercise, useLibrary, useStore } from '../store';
import { blankSet, uid } from '../utils';
import { ExerciseBlock } from './ExerciseBlock';
import { ExercisePicker } from './ExerciseList';
import { Icon } from './Icon';
import { Sheet, ui } from './ui';
import { ExerciseDetailBody } from '../screens/ExerciseDetail';

const SS_COLORS = ['#ff9800', '#ab47bc', '#26c6da', '#ec407a', '#9ccc65', '#ffca28'];

export function newWExercise(ex: Exercise, defaultRest: number, sets = 3): WExercise {
  return {
    id: uid(),
    exerciseId: ex.id,
    notes: '',
    restSec: ex.type === 'weight_reps' || ex.type === 'bodyweight' || ex.type === 'assisted' ? defaultRest : 0,
    supersetId: null,
    sets: Array.from({ length: sets }, () => blankSet()),
  };
}

export function WorkoutEditor({
  exercises,
  onChange,
  mode,
  workoutId,
  onSetDone,
}: {
  exercises: WExercise[];
  onChange: (ex: WExercise[]) => void;
  mode: 'live' | 'routine' | 'edit';
  workoutId?: string;
  onSetDone?: (exIndex: number, setIndex: number, done: boolean) => void;
}) {
  const { byId } = useLibrary();
  const st = useStore((s) => s.settings);
  const [picker, setPicker] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const ssColor: Record<string, string> = {};
  let ci = 0;
  for (const e of exercises) if (e.supersetId && !ssColor[e.supersetId]) ssColor[e.supersetId] = SS_COLORS[ci++ % SS_COLORS.length];

  const upd = (i: number, we: WExercise) => onChange(exercises.map((e, j) => (j === i ? we : e)));

  const cleanSupersets = (list: WExercise[]) => {
    const counts: Record<string, number> = {};
    list.forEach((e) => e.supersetId && (counts[e.supersetId] = (counts[e.supersetId] || 0) + 1));
    return list.map((e) => (e.supersetId && counts[e.supersetId] < 2 ? { ...e, supersetId: null } : e));
  };

  const add = (ids: string[], superset: boolean) => {
    const sid = superset ? uid() : null;
    const add = ids.map((id) => ({ ...newWExercise(byId[id], st.defaultRest, mode === 'routine' ? 3 : 1), supersetId: sid }));
    onChange([...exercises, ...add]);
    setPicker(false);
  };

  return (
    <>
      {exercises.map((we, i) => (
        <ExerciseBlock
          key={we.id}
          we={we}
          ex={byId[we.exerciseId] || unknownExercise(we.exerciseId)}
          mode={mode}
          workoutId={workoutId}
          index={i}
          count={exercises.length}
          supersetColor={we.supersetId ? ssColor[we.supersetId] : undefined}
          onChange={(x) => upd(i, x)}
          onRemove={async () => {
            if (we.sets.some((s) => s.done) && !(await ui.confirm('Remove exercise?', 'Logged sets for this exercise will be removed.', 'Remove', true)))
              return;
            onChange(cleanSupersets(exercises.filter((_, j) => j !== i)));
          }}
          onMove={(d) => {
            const a = [...exercises];
            const j = i + d;
            [a[i], a[j]] = [a[j], a[i]];
            onChange(cleanSupersets(a));
          }}
          onReplace={() => setReplaceIdx(i)}
          onSuperset={() => {
            if (we.supersetId) {
              onChange(cleanSupersets(exercises.map((e, j) => (j === i ? { ...e, supersetId: null } : e))));
              return;
            }
            const next = exercises[i + 1];
            if (!next) {
              ui.toast('Add another exercise below first');
              return;
            }
            const sid = next.supersetId || uid();
            onChange(exercises.map((e, j) => (j === i || j === i + 1 ? { ...e, supersetId: sid } : e)));
          }}
          onSetDone={(si, done) => onSetDone?.(i, si, done)}
          onOpenExercise={() => setDetail(we.exerciseId)}
        />
      ))}
      <button className="btn primary wide add-ex" onClick={() => setPicker(true)}>
        <Icon name="plus" size={20} /> Add exercise
      </button>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={add} />
      <ExercisePicker
        open={replaceIdx != null}
        single
        title="Replace exercise"
        onClose={() => setReplaceIdx(null)}
        onPick={([id]) => {
          if (replaceIdx == null) return;
          const old = exercises[replaceIdx];
          upd(replaceIdx, { ...old, exerciseId: id, targets: undefined, sets: old.sets.map((s) => ({ ...s })) });
          setReplaceIdx(null);
        }}
      />
      <Sheet open={!!detail} onClose={() => setDetail(null)} full>
        {detail && <ExerciseDetailBody id={detail} />}
      </Sheet>
    </>
  );
}
