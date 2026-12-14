import { useEffect, useMemo, useRef, useState } from 'react';
import type { Exercise, ExType, SetKind, Settings, WExercise, WSet, Workout } from '../types';
import { useStore } from '../store';
import {
  blankSet,
  fmtClock,
  fmtNum,
  fromDispD,
  fromDispW,
  parseDuration,
  plateBreakdown,
  round,
  toDispD,
  toDispW,
  uid,
  usesDistance,
  usesDuration,
  usesReps,
  usesWeight,
} from '../utils';
import { Icon } from './Icon';
import { ExThumb, Sheet, ui } from './ui';
import { tap } from '../native';

export function usePreviousSets(exerciseId: string, excludeId?: string) {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => {
    for (const w of workouts) {
      if (w.id === excludeId) continue;
      const e = w.exercises.find((x) => x.exerciseId === exerciseId);
      if (e) return e.sets;
    }
    return [] as WSet[];
  }, [workouts, exerciseId, excludeId]);
}

export const lastPerformed = (workouts: Workout[], exerciseId: string) =>
  workouts.find((w) => w.exercises.some((e) => e.exerciseId === exerciseId));

const KIND_LABEL: Record<SetKind, string> = { normal: '', warmup: 'W', drop: 'D', failure: 'F' };
const KIND_NAME: Record<SetKind, string> = { normal: 'Normal set', warmup: 'Warm-up set', drop: 'Drop set', failure: 'Failure set' };

export const REST_OPTIONS = [0, 15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360, 420, 480, 600];

// ---- Numeric input that keeps the typed string while focused ----
function NumIn({
  value,
  onChange,
  placeholder,
  mode = 'decimal',
  dur,
  done,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  placeholder?: string;
  mode?: 'decimal' | 'numeric';
  dur?: boolean;
  done?: boolean;
}) {
  const fmt = (v: number | undefined) => (v == null ? '' : dur ? fmtClock(v) : String(v));
  const [s, setS] = useState(fmt(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setS(fmt(value));
  }, [value]);
  return (
    <input
      className={'set-in' + (done ? ' done' : '')}
      inputMode={dur ? 'numeric' : mode}
      value={s}
      placeholder={placeholder}
      onFocus={(e) => {
        focused.current = true;
        e.target.select();
      }}
      onBlur={() => {
        focused.current = false;
        setS(fmt(value));
      }}
      onChange={(e) => {
        let t = e.target.value.replace(',', '.');
        if (dur) {
          // type digits -> mm:ss
          const digits = t.replace(/\D/g, '').slice(-5);
          if (!digits) {
            setS('');
            onChange(undefined);
            return;
          }
          const n = parseInt(digits, 10);
          const secs = Math.floor(n / 100) * 60 + (n % 100);
          setS(digits.length > 2 ? digits.slice(0, -2) + ':' + digits.slice(-2) : digits);
          onChange(secs);
          return;
        }
        t = t.replace(mode === 'numeric' ? /[^0-9]/g : /[^0-9.]/g, '');
        setS(t);
        const n = parseFloat(t);
        onChange(t === '' || isNaN(n) ? undefined : n);
      }}
    />
  );
}

function colHeads(t: ExType, st: Settings) {
  const c: string[] = [];
  if (t === 'weight_reps' || t === 'weight_distance') c.push(st.unit.toUpperCase());
  if (t === 'bodyweight') c.push('+' + st.unit.toUpperCase());
  if (t === 'assisted') c.push('-' + st.unit.toUpperCase());
  if (usesDistance(t)) c.push(st.distUnit.toUpperCase());
  if (usesReps(t)) c.push('REPS');
  if (usesDuration(t)) c.push('TIME');
  return c;
}

export function prevLabel(s: WSet | undefined, t: ExType, st: Settings) {
  if (!s) return '—';
  const w = toDispW(s.weight, st);
  if (t === 'weight_reps') return `${fmtNum(w || 0)}${st.unit} × ${s.reps ?? 0}`;
  if (t === 'bodyweight') return (w ? `+${fmtNum(w)} × ` : '') + `${s.reps ?? 0}`;
  if (t === 'assisted') return (w ? `-${fmtNum(w)} × ` : '') + `${s.reps ?? 0}`;
  if (t === 'duration') return fmtClock(s.duration || 0);
  if (t === 'distance_duration') return `${toDispD(s.distance || 0, st)} / ${fmtClock(s.duration || 0)}`;
  if (t === 'weight_distance') return `${fmtNum(w || 0)} × ${toDispD(s.distance || 0, st)}`;
  return '—';
}

// ---- Set row with swipe to delete ----
function SetRow({
  s,
  idx,
  label,
  t,
  st,
  prev,
  target,
  mode,
  onChange,
  onTick,
  onDelete,
  onKind,
}: {
  s: WSet;
  idx: number;
  label: string;
  t: ExType;
  st: Settings;
  prev?: WSet;
  target?: WSet;
  mode: 'live' | 'routine' | 'edit';
  onChange: (p: Partial<WSet>) => void;
  onTick: () => void;
  onDelete: () => void;
  onKind: () => void;
}) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; lock?: 'h' | 'v' } | null>(null);
  const ph = target || prev;
  const phW = ph?.weight != null ? String(toDispW(ph.weight, st)) : t === 'weight_reps' ? '0' : '';
  const phR = ph?.reps != null ? String(ph.reps) : '0';
  const phD = ph?.distance != null ? String(toDispD(ph.distance, st)) : '0';
  const phT = ph?.duration != null ? fmtClock(ph.duration) : '0:00';
  return (
    <div className="set-swipe">
      <div className="set-del-bg">
        <Icon name="trash" size={18} /> Delete
      </div>
      <div
        className={'set-row' + (s.done && mode !== 'routine' ? ' done' : '')}
        style={{ transform: `translateX(${dx}px)`, transition: start.current ? 'none' : 'transform .2s' }}
        onTouchStart={(e) => {
          start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchMove={(e) => {
          const st0 = start.current;
          if (!st0) return;
          const ddx = e.touches[0].clientX - st0.x;
          const ddy = e.touches[0].clientY - st0.y;
          if (!st0.lock) {
            if (Math.abs(ddx) > 10 && Math.abs(ddx) > Math.abs(ddy)) st0.lock = 'h';
            else if (Math.abs(ddy) > 10) st0.lock = 'v';
          }
          if (st0.lock === 'h') setDx(Math.min(0, ddx));
        }}
        onTouchEnd={() => {
          const del = dx < -110;
          start.current = null;
          if (del) {
            setDx(-500);
            tap();
            setTimeout(onDelete, 150);
          } else setDx(0);
        }}
      >
        <button className={'set-num k-' + s.kind} onClick={onKind}>
          {label}
        </button>
        {mode !== 'routine' && (
          <button
            className="set-prev"
            onClick={() => {
              if (!prev) return;
              onChange({ weight: prev.weight, reps: prev.reps, distance: prev.distance, duration: prev.duration, rpe: prev.rpe });
            }}
          >
            {prevLabel(prev, t, st)}
          </button>
        )}
        {usesWeight(t) && (
          <NumIn value={toDispW(s.weight, st)} placeholder={phW} done={s.done} onChange={(v) => onChange({ weight: fromDispW(v, st) })} />
        )}
        {usesDistance(t) && (
          <NumIn value={toDispD(s.distance, st)} placeholder={phD} done={s.done} onChange={(v) => onChange({ distance: fromDispD(v, st) })} />
        )}
        {usesReps(t) && <NumIn value={s.reps} placeholder={phR} mode="numeric" done={s.done} onChange={(v) => onChange({ reps: v })} />}
        {usesDuration(t) && <NumIn value={s.duration} placeholder={phT} dur done={s.done} onChange={(v) => onChange({ duration: v })} />}
        {st.showRpe && (
          <NumIn value={s.rpe} placeholder="-" done={s.done} onChange={(v) => onChange({ rpe: v == null ? undefined : Math.min(10, v) })} />
        )}
        {mode !== 'routine' ? (
          <button className={'tick' + (s.done ? ' on' : '')} onClick={onTick} aria-label="Complete set">
            <Icon name="check" size={18} stroke={3} />
          </button>
        ) : (
          <button className="icon-btn sm muted" onClick={onDelete} aria-label="Delete set">
            <Icon name="x" size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

export function ExerciseBlock({
  we,
  ex,
  mode,
  workoutId,
  index,
  count,
  supersetColor,
  onChange,
  onRemove,
  onMove,
  onReplace,
  onSuperset,
  onSetDone,
  onOpenExercise,
}: {
  we: WExercise;
  ex: Exercise;
  mode: 'live' | 'routine' | 'edit';
  workoutId?: string;
  index: number;
  count: number;
  supersetColor?: string;
  onChange: (we: WExercise) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onReplace: () => void;
  onSuperset: () => void;
  onSetDone?: (setIndex: number, done: boolean) => void;
  onOpenExercise: () => void;
}) {
  const st = useStore((s) => s.settings);
  const prevSets = usePreviousSets(we.exerciseId, workoutId);
  const [showNotes, setShowNotes] = useState(!!we.notes);
  const [restOpen, setRestOpen] = useState(false);
  const [plates, setPlates] = useState(false);
  const t = ex.type;
  const heads = colHeads(t, st);

  // index previous sets by kind order (warmups with warmups, working with working)
  const prevFor = (i: number) => {
    const s = we.sets[i];
    const sameKindIdx = we.sets.slice(0, i).filter((x) => (x.kind === 'warmup') === (s.kind === 'warmup')).length;
    const pool = prevSets.filter((x) => (x.kind === 'warmup') === (s.kind === 'warmup'));
    return pool[sameKindIdx];
  };

  const carried = (i: number) => {
    for (let j = i - 1; j >= 0; j--) {
      const s = we.sets[j];
      if (s.weight != null || s.reps != null || s.duration != null || s.distance != null) return s;
    }
    return undefined;
  };

  let n = 0;
  const labels = we.sets.map((s) => (s.kind === 'warmup' ? 'W' : (n++, s.kind === 'normal' ? String(n) : KIND_LABEL[s.kind])));

  const setSet = (i: number, p: Partial<WSet>) => onChange({ ...we, sets: we.sets.map((s, j) => (j === i ? { ...s, ...p } : s)) });

  const addSet = () => {
    const last = we.sets[we.sets.length - 1];
    const ns = blankSet();
    if (mode === 'routine' && last) Object.assign(ns, { weight: last.weight, reps: last.reps, duration: last.duration, distance: last.distance });
    onChange({ ...we, sets: [...we.sets, ns] });
    tap();
  };

  const tick = (i: number) => {
    const s = we.sets[i];
    const done = !s.done;
    const p: Partial<WSet> = { done };
    if (done) {
      // fill empty fields from target/previous like Hevy
      const ph = we.targets?.[i] || prevFor(i);
      if (usesWeight(t) && s.weight == null) p.weight = ph?.weight ?? (t === 'weight_reps' ? 0 : undefined);
      if (usesReps(t) && s.reps == null) p.reps = ph?.reps ?? 0;
      if (usesDuration(t) && s.duration == null) p.duration = ph?.duration ?? 0;
      if (usesDistance(t) && s.distance == null) p.distance = ph?.distance ?? 0;
      if (usesReps(t) && !(p.reps ?? s.reps)) {
        ui.toast('Enter your reps first');
        return;
      }
    }
    setSet(i, p);
    tap();
    onSetDone?.(i, done);
  };

  const kindMenu = (i: number) => {
    const opts = (['warmup', 'normal', 'drop', 'failure'] as SetKind[]).map((k) => ({
      label: KIND_NAME[k],
      icon: we.sets[i].kind === k ? 'check' : undefined,
      onClick: () => setSet(i, { kind: k }),
    }));
    ui.actions(
      [
        ...opts,
        {
          label: 'Duplicate set',
          icon: 'copy',
          onClick: () => {
            const c = { ...we.sets[i], id: uid(), done: false };
            const sets = [...we.sets];
            sets.splice(i + 1, 0, c);
            onChange({ ...we, sets });
          },
        },
        { label: 'Delete set', icon: 'trash', danger: true, onClick: () => onChange({ ...we, sets: we.sets.filter((_, j) => j !== i) }) },
      ],
      `Set ${labels[i]}`,
    );
  };

  const firstWorking = () => {
    const i = we.sets.findIndex((s) => s.kind !== 'warmup');
    if (i < 0) return undefined;
    const s = we.sets[i];
    return s.weight ?? we.targets?.[i]?.weight ?? prevFor(i)?.weight;
  };

  const addWarmups = () => {
    const w = firstWorking();
    if (!w) {
      ui.toast('Enter a working weight first');
      return;
    }
    const step = st.unit === 'kg' ? 2.5 : 5 * 0.45359237;
    const r = (x: number) => Math.max(st.barWeight, Math.round(x / step) * step);
    const plan: [number, number][] = [
      [st.barWeight, 10],
      [r(w * 0.5), 6],
      [r(w * 0.7), 4],
      [r(w * 0.85), 2],
    ];
    const uniq = plan.filter((p, i, a) => p[0] < w - 0.01 && (i === 0 || p[0] !== a[i - 1][0]));
    const warm = uniq.map(([wt, reps]) => ({ ...blankSet('warmup'), weight: round(wt, 2), reps }));
    onChange({ ...we, sets: [...warm, ...we.sets.filter((s) => !(s.kind === 'warmup' && !s.done))] });
    ui.toast(`Added ${warm.length} warm-up sets`);
  };

  const menu = () =>
    ui.actions(
      [
        { label: 'Replace exercise', icon: 'swap', onClick: onReplace },
        { label: we.supersetId ? 'Remove from superset' : 'Superset with next exercise', icon: 'link', onClick: onSuperset },
        ...(usesWeight(t) ? [{ label: 'Add warm-up sets', icon: 'fire', onClick: addWarmups }] : []),
        ...(usesWeight(t) ? [{ label: 'Plate calculator', icon: 'scale', onClick: () => setPlates(true) }] : []),
        { label: showNotes ? 'Hide notes' : 'Add note', icon: 'note', onClick: () => setShowNotes(!showNotes) },
        ...(index > 0 ? [{ label: 'Move up', icon: 'up', onClick: () => onMove(-1) }] : []),
        ...(index < count - 1 ? [{ label: 'Move down', icon: 'down', onClick: () => onMove(1) }] : []),
        { label: 'Remove exercise', icon: 'trash', danger: true, onClick: onRemove },
      ],
      ex.name,
    );

  const plateW = (() => {
    const done = [...we.sets].reverse().find((s) => s.weight);
    return done?.weight ?? firstWorking() ?? 60;
  })();

  return (
    <div className={'exb' + (supersetColor ? ' ss' : '')} style={supersetColor ? ({ '--ss': supersetColor } as any) : undefined}>
      {supersetColor && <div className="ss-tag">Superset</div>}
      <div className="exb-h">
        <button className="exb-title" onClick={onOpenExercise}>
          <ExThumb ex={ex} size={40} />
          <span>{ex.name}</span>
        </button>
        <button className="icon-btn" onClick={menu} aria-label="Exercise options">
          <Icon name="more" />
        </button>
      </div>
      {(showNotes || we.notes) && (
        <textarea
          className="exb-notes"
          placeholder="Add notes here..."
          rows={1}
          value={we.notes}
          onChange={(e) => onChange({ ...we, notes: e.target.value })}
        />
      )}
      <button className="rest-chip" onClick={() => setRestOpen(true)}>
        <Icon name="timer" size={16} /> Rest timer: {we.restSec ? fmtClock(we.restSec) : 'Off'}
      </button>
      <div className={'set-head cols-' + (heads.length + (st.showRpe ? 1 : 0)) + (mode === 'routine' ? ' routine' : '')}>
        <span>SET</span>
        {mode !== 'routine' && <span>PREVIOUS</span>}
        {heads.map((h) => (
          <span key={h}>{h}</span>
        ))}
        {st.showRpe && <span>RPE</span>}
        <span>{mode !== 'routine' ? <Icon name="check" size={14} stroke={3} /> : ''}</span>
      </div>
      <div className={'sets cols-' + (heads.length + (st.showRpe ? 1 : 0)) + (mode === 'routine' ? ' routine' : '')}>
        {we.sets.map((s, i) => (
          <SetRow
            key={s.id}
            s={s}
            idx={i}
            label={labels[i]}
            t={t}
            st={st}
            prev={prevFor(i)}
            target={mode === 'routine' ? carried(i) : we.targets?.[i]}
            mode={mode}
            onChange={(p) => setSet(i, p)}
            onTick={() => tick(i)}
            onDelete={() => onChange({ ...we, sets: we.sets.filter((_, j) => j !== i) })}
            onKind={() => kindMenu(i)}
          />
        ))}
      </div>
      <button className="add-set" onClick={addSet}>
        <Icon name="plus" size={18} /> Add set
      </button>

      <Sheet open={restOpen} onClose={() => setRestOpen(false)} title="Rest timer">
        <div className="rest-grid">
          {REST_OPTIONS.map((r) => (
            <button
              key={r}
              className={'chip' + (we.restSec === r ? ' on' : '')}
              onClick={() => {
                onChange({ ...we, restSec: r });
                setRestOpen(false);
              }}
            >
              {r ? fmtClock(r) : 'Off'}
            </button>
          ))}
        </div>
      </Sheet>
      <PlateSheet open={plates} onClose={() => setPlates(false)} initialKg={plateW} />
    </div>
  );
}

export function PlateSheet({ open, onClose, initialKg }: { open: boolean; onClose: () => void; initialKg: number }) {
  const st = useStore((s) => s.settings);
  const [v, setV] = useState('');
  useEffect(() => {
    if (open) setV(String(toDispW(initialKg, st)));
  }, [open]);
  const kg = fromDispW(parseFloat(v), st) || 0;
  const res = plateBreakdown(kg, st.barWeight, st.plates);
  const colors: Record<string, string> = { '25': '#e53935', '20': '#1e88e5', '15': '#fdd835', '10': '#43a047', '5': '#eeeeee', '2.5': '#e53935', '1.25': '#bdbdbd' };
  return (
    <Sheet open={open} onClose={onClose} title="Plate calculator">
      <label className="field">
        <span>Total weight ({st.unit})</span>
        <input className="input big" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      <div className="muted small">
        Bar: {fmtNum(toDispW(st.barWeight, st)!)} {st.unit} · Each side:
      </div>
      <div className="plates">
        <div className="bar-end" />
        {res.plates.length ? (
          res.plates.map((p, i) => (
            <div
              key={i}
              className="plate"
              style={{ height: 40 + p * 3.2, background: colors[String(p)] || '#90a4ae', color: p === 5 || p === 15 ? '#222' : '#fff' }}
            >
              {fmtNum(toDispW(p, st)!)}
            </div>
          ))
        ) : (
          <span className="muted">Just the bar</span>
        )}
      </div>
      {res.remainder > 0.01 && (
        <div className="warn small">
          {fmtNum(toDispW(res.remainder, st)!)} {st.unit} can't be made with your plates
        </div>
      )}
    </Sheet>
  );
}
