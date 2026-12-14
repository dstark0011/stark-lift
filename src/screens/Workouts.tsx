import { useMemo, useState } from 'react';
import { useLibrary, useStore } from '../store';
import { useNav } from '../nav';
import { Header, ui, ExThumb, Empty } from '../components/ui';
import { Icon } from '../components/Icon';
import { WorkoutEditor } from '../components/WorkoutEditor';
import type { Routine, Workout } from '../types';
import {
  fmtDate,
  fmtDur,
  fmtTime,
  fmtVol,
  relDay,
  setLabel,
  uid,
  workoutPRs,
  workoutSets,
  workoutVolume,
  PR_LABELS,
  fmtNum,
  toDispW,
  toDispD,
  fmtClock,
  startOfWeek,
  weekStreak,
} from '../utils';
import { useStartWorkout } from './WorkoutTab';
import { isNative } from '../native';
import { Share } from '@capacitor/share';

export function usePRs(w?: Workout) {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => (w ? workoutPRs(w, workouts) : []), [w, workouts]);
}

export function WorkoutCard({ w }: { w: Workout }) {
  const { byId } = useLibrary();
  const st = useStore((s) => s.settings);
  const nav = useNav();
  const prs = usePRs(w);
  const shown = w.exercises.slice(0, 4);
  return (
    <div className="card wcard" onClick={() => nav.push('workoutDetail', { id: w.id })}>
      <div className="card-h">
        <div>
          <b className="wtitle">{w.title}</b>
          <div className="muted small">
            {relDay(w.start)} · {fmtTime(w.start)}
          </div>
        </div>
        <Icon name="right" size={18} className="muted" />
      </div>
      <div className="wstats">
        <div>
          <span>Time</span>
          <b>{fmtDur((w.end - w.start) / 1000)}</b>
        </div>
        <div>
          <span>Volume</span>
          <b>{fmtVol(workoutVolume(w, byId), st)}</b>
        </div>
        <div>
          <span>Sets</span>
          <b>{workoutSets(w)}</b>
        </div>
        {prs.length > 0 && (
          <div>
            <span>Records</span>
            <b className="gold">
              <Icon name="trophy" size={14} /> {prs.length}
            </b>
          </div>
        )}
      </div>
      {shown.map((e) => (
        <div className="wex" key={e.id}>
          <ExThumb ex={byId[e.exerciseId]} size={30} />
          <span>
            {e.sets.length} × {byId[e.exerciseId]?.name || 'Unknown'}
          </span>
        </div>
      ))}
      {w.exercises.length > shown.length && <div className="muted small">+ {w.exercises.length - shown.length} more</div>}
    </div>
  );
}

export function HomeScreen() {
  const workouts = useStore((s) => s.workouts);
  const st = useStore((s) => s.settings);
  const active = useStore((s) => s.active);
  const { byId } = useLibrary();
  const startWorkout = useStartWorkout();
  const nav = useNav();
  const [limit, setLimit] = useState(10);
  const wk = startOfWeek(Date.now(), st.weekStartsMonday);
  const thisWeek = workouts.filter((w) => w.start >= wk);
  const streak = weekStreak(workouts, st.weekStartsMonday);
  const days = Array.from({ length: 7 }, (_, i) => wk + i * 86400000);
  const dayHas = (d: number) => workouts.some((w) => w.start >= d && w.start < d + 86400000);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="screen">
      <Header
        title={
          <span className="brand">
            <Icon name="dumbbell" size={22} /> Stark Lift
          </span>
        }
        right={
          <button className="icon-btn" onClick={() => nav.push('calendar')} aria-label="Calendar">
            <Icon name="calendar" />
          </button>
        }
      />
      <div className="content">
        <h2 className="greet">
          {greet}
          {st.name ? `, ${st.name}` : ''}
        </h2>
        <div className="card week">
          <div className="week-days">
            {days.map((d) => {
              const today = d <= Date.now() && Date.now() < d + 86400000;
              return (
                <div key={d} className={'wd' + (dayHas(d) ? ' on' : '') + (today ? ' today' : '')}>
                  <span>{new Date(d).toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
                  <i>{dayHas(d) ? <Icon name="check" size={14} stroke={3} /> : new Date(d).getDate()}</i>
                </div>
              );
            })}
          </div>
          <div className="wstats">
            <div>
              <span>This week</span>
              <b>
                {thisWeek.length} workout{thisWeek.length === 1 ? '' : 's'}
              </b>
            </div>
            <div>
              <span>Volume</span>
              <b>{fmtVol(thisWeek.reduce((a, w) => a + workoutVolume(w, byId), 0), st)}</b>
            </div>
            <div>
              <span>Streak</span>
              <b className="fire">
                <Icon name="fire" size={14} /> {streak} wk{streak === 1 ? '' : 's'}
              </b>
            </div>
          </div>
        </div>
        {!active && (
          <button className="btn primary wide big" onClick={() => startWorkout()}>
            <Icon name="plus" /> Start empty workout
          </button>
        )}
        <div className="section-label">Recent workouts</div>
        {workouts.length === 0 && (
          <Empty icon="dumbbell" title="No workouts yet" text="Start a workout or pick a ready-made program to get going.">
            <button className="btn ghost" onClick={() => (nav.setTab('workout'), nav.push('programs'))}>
              Explore programs
            </button>
          </Empty>
        )}
        {workouts.slice(0, limit).map((w) => (
          <WorkoutCard key={w.id} w={w} />
        ))}
        {workouts.length > limit && (
          <button className="btn ghost wide" onClick={() => setLimit(limit + 20)}>
            Load more
          </button>
        )}
      </div>
    </div>
  );
}

export function workoutText(w: Workout, byId: Record<string, any>, st: any) {
  const lines = [`${w.title} — ${fmtDate(w.start)}`, `⏱ ${fmtDur((w.end - w.start) / 1000)} · 🏋️ ${fmtVol(workoutVolume(w, byId), st)}`, ''];
  for (const e of w.exercises) {
    const ex = byId[e.exerciseId];
    lines.push(ex?.name || 'Unknown');
    e.sets.forEach((s, i) => lines.push(`  ${s.kind === 'warmup' ? 'W' : i + 1}: ${setLabel(s, ex?.type || 'weight_reps', st)}`));
  }
  if (w.notes) lines.push('', w.notes);
  lines.push('', 'Logged with Stark Lift');
  return lines.join('\n');
}

export function WorkoutDetail({ id }: { id: string }) {
  const w = useStore((s) => s.workouts.find((x) => x.id === id));
  const del = useStore((s) => s.deleteWorkout);
  const saveRoutine = useStore((s) => s.saveRoutine);
  const st = useStore((s) => s.settings);
  const { byId } = useLibrary();
  const nav = useNav();
  const startWorkout = useStartWorkout();
  const prs = usePRs(w);
  if (!w) return <Header back title="Workout not found" />;
  const menu = () =>
    ui.actions([
      { label: 'Edit workout', icon: 'edit', onClick: () => nav.push('workoutEdit', { id }) },
      { label: 'Repeat this workout', icon: 'play', onClick: () => startWorkout({ from: w }) },
      {
        label: 'Save as routine',
        icon: 'note',
        onClick: async () => {
          const t = await ui.prompt('Routine name', w.title);
          if (!t) return;
          const r: Routine = {
            id: uid(),
            title: t,
            notes: '',
            folderId: null,
            created: Date.now(),
            exercises: w.exercises.map((e) => ({ ...e, id: uid(), sets: e.sets.map((s) => ({ ...s, id: uid(), done: false })) })),
          };
          saveRoutine(r);
          ui.toast('Routine saved');
        },
      },
      {
        label: 'Share as text',
        icon: 'upload',
        onClick: async () => {
          const text = workoutText(w, byId, st);
          if (isNative) await Share.share({ text });
          else {
            await navigator.clipboard?.writeText(text);
            ui.toast('Copied to clipboard');
          }
        },
      },
      {
        label: 'Delete workout',
        icon: 'trash',
        danger: true,
        onClick: async () => {
          if (await ui.confirm('Delete workout?', 'This cannot be undone.', 'Delete', true)) {
            del(id);
            nav.pop();
          }
        },
      },
    ]);
  return (
    <div className="screen">
      <Header
        back
        title="Workout"
        right={
          <button className="icon-btn" onClick={menu}>
            <Icon name="more" />
          </button>
        }
      />
      <div className="content">
        <h2 className="exd-title">{w.title}</h2>
        <div className="muted small">
          {fmtDate(w.start)} · {fmtTime(w.start)}–{fmtTime(w.end)}
        </div>
        <div className="wstats card">
          <div>
            <span>Time</span>
            <b>{fmtDur((w.end - w.start) / 1000)}</b>
          </div>
          <div>
            <span>Volume</span>
            <b>{fmtVol(workoutVolume(w, byId), st)}</b>
          </div>
          <div>
            <span>Sets</span>
            <b>{workoutSets(w)}</b>
          </div>
        </div>
        {w.notes && <p className="notes">{w.notes}</p>}
        {prs.length > 0 && <PRList prs={prs} />}
        {w.exercises.map((e) => {
          const ex = byId[e.exerciseId];
          let n = 0;
          return (
            <div className="card" key={e.id}>
              <div className="row gap" onClick={() => nav.push('exercise', { id: e.exerciseId })}>
                <ExThumb ex={ex} size={36} />
                <b className="grow accent-text">{ex?.name || 'Unknown exercise'}</b>
              </div>
              {e.notes && <div className="muted small italic">{e.notes}</div>}
              {e.sets.map((s) => (
                <div className="hist-set" key={s.id}>
                  <span className={'set-badge k-' + s.kind}>{s.kind === 'warmup' ? 'W' : (++n, s.kind === 'drop' ? 'D' : s.kind === 'failure' ? 'F' : n)}</span>
                  <span>{setLabel(s, ex?.type || 'weight_reps', st)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PRList({ prs }: { prs: ReturnType<typeof workoutPRs> }) {
  const { byId } = useLibrary();
  const st = useStore((s) => s.settings);
  const val = (k: string, v: number) =>
    k === 'longest' ? fmtClock(v) : k === 'farthest' ? `${toDispD(v, st)} ${st.distUnit}` : k === 'mostReps' ? `${v} reps` : `${fmtNum(toDispW(v, st)!)} ${st.unit}`;
  return (
    <div className="card pr-card">
      <div className="row gap">
        <Icon name="trophy" className="gold" />
        <b>
          {prs.length} personal record{prs.length > 1 ? 's' : ''}
        </b>
      </div>
      {prs.map((p, i) => (
        <div className="li" key={i}>
          <span className="grow">
            {byId[p.exerciseId]?.name}
            <small className="muted"> · {PR_LABELS[p.kind]}</small>
          </span>
          <b>{val(p.kind, p.value)}</b>
        </div>
      ))}
    </div>
  );
}

export function WorkoutDone({ id }: { id: string }) {
  const w = useStore((s) => s.workouts.find((x) => x.id === id));
  const count = useStore((s) => s.workouts.length);
  const st = useStore((s) => s.settings);
  const { byId } = useLibrary();
  const nav = useNav();
  const prs = usePRs(w);
  if (!w) return null;
  return (
    <div className="screen">
      <Header back title="" />
      <div className="content center-col">
        <div className="done-badge">
          <Icon name="trophy" size={56} />
        </div>
        <h2>Great work!</h2>
        <p className="muted">That's workout #{count}. Keep the streak going.</p>
        <div className="wstats card wide">
          <div>
            <span>Time</span>
            <b>{fmtDur((w.end - w.start) / 1000)}</b>
          </div>
          <div>
            <span>Volume</span>
            <b>{fmtVol(workoutVolume(w, byId), st)}</b>
          </div>
          <div>
            <span>Sets</span>
            <b>{workoutSets(w)}</b>
          </div>
        </div>
        {prs.length > 0 && <PRList prs={prs} />}
        <button className="btn primary wide big" onClick={() => nav.replace('workoutDetail', { id })}>
          View workout
        </button>
        <button className="btn ghost wide" onClick={() => nav.pop()}>
          Done
        </button>
      </div>
    </div>
  );
}

export function WorkoutEdit({ id }: { id: string }) {
  const orig = useStore((s) => s.workouts.find((x) => x.id === id));
  const save = useStore((s) => s.saveWorkout);
  const nav = useNav();
  const [w, setW] = useState<Workout | undefined>(() => (orig ? structuredClone(orig) : undefined));
  if (!w) return <Header back title="Not found" />;
  const toLocal = (t: number) => {
    const d = new Date(t);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  const durMin = Math.round((w.end - w.start) / 60000);
  return (
    <div className="screen">
      <Header
        back
        onBack={async () => {
          if (JSON.stringify(w) !== JSON.stringify(orig) && !(await ui.confirm('Discard changes?', undefined, 'Discard', true))) return;
          nav.pop();
        }}
        title="Edit workout"
        right={
          <button
            className="btn primary sm"
            onClick={() => {
              const cleaned = { ...w, exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: true })) })).filter((e) => e.sets.length) };
              save(cleaned);
              ui.toast('Workout saved');
              nav.pop();
            }}
          >
            Save
          </button>
        }
      />
      <div className="content">
        <input className="input title-in" value={w.title} onChange={(e) => setW({ ...w, title: e.target.value })} />
        <div className="two-btns">
          <label className="field">
            <span>Started</span>
            <input
              className="input"
              type="datetime-local"
              value={toLocal(w.start)}
              onChange={(e) => {
                const t = new Date(e.target.value).getTime();
                if (!isNaN(t)) setW({ ...w, start: t, end: t + (w.end - w.start) });
              }}
            />
          </label>
          <label className="field">
            <span>Duration (min)</span>
            <input
              className="input"
              inputMode="numeric"
              value={durMin}
              onChange={(e) => setW({ ...w, end: w.start + (parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0) * 60000 })}
            />
          </label>
        </div>
        <textarea className="input" rows={2} placeholder="Notes" value={w.notes} onChange={(e) => setW({ ...w, notes: e.target.value })} />
        <WorkoutEditor mode="edit" workoutId={w.id} exercises={w.exercises} onChange={(ex) => setW({ ...w, exercises: ex })} />
      </div>
    </div>
  );
}

export function CalendarScreen() {
  const workouts = useStore((s) => s.workouts);
  const st = useStore((s) => s.settings);
  const nav = useNav();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  });
  const [sel, setSel] = useState<number | null>(null);
  const m = new Date(month);
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const offset = st.weekStartsMonday ? (first.getDay() + 6) % 7 : first.getDay();
  const daysIn = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: offset + daysIn }, (_, i) => (i < offset ? null : new Date(m.getFullYear(), m.getMonth(), i - offset + 1).getTime()));
  const on = (d: number) => workouts.filter((w) => w.start >= d && w.start < d + 86400000);
  const monthCount = workouts.filter((w) => w.start >= month && w.start < new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime()).length;
  const heads = st.weekStartsMonday ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const list = sel != null ? on(sel) : [];
  return (
    <div className="screen">
      <Header back title="Calendar" />
      <div className="content">
        <div className="cal-h">
          <button className="icon-btn" onClick={() => setMonth(new Date(m.getFullYear(), m.getMonth() - 1, 1).getTime())}>
            <Icon name="left" />
          </button>
          <div className="center">
            <b>{m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
            <div className="muted small">
              {monthCount} workout{monthCount === 1 ? '' : 's'}
            </div>
          </div>
          <button className="icon-btn" onClick={() => setMonth(new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime())}>
            <Icon name="right" />
          </button>
        </div>
        <div className="cal">
          {heads.map((h, i) => (
            <div key={'h' + i} className="cal-hd">
              {h}
            </div>
          ))}
          {cells.map((d, i) =>
            d == null ? (
              <div key={i} />
            ) : (
              <button key={i} className={'cal-d' + (on(d).length ? ' on' : '') + (sel === d ? ' sel' : '')} onClick={() => setSel(d)}>
                {new Date(d).getDate()}
              </button>
            ),
          )}
        </div>
        {sel != null && (
          <>
            <div className="section-label">{fmtDate(sel)}</div>
            {list.length ? list.map((w) => <WorkoutCard key={w.id} w={w} />) : <div className="muted pad">Rest day</div>}
          </>
        )}
        {sel == null && <div className="muted small center pad">Tap a day to see its workouts</div>}
        <button className="btn ghost wide" onClick={() => nav.push('history')}>
          See all workouts
        </button>
      </div>
    </div>
  );
}

export function HistoryScreen() {
  const workouts = useStore((s) => s.workouts);
  const [limit, setLimit] = useState(20);
  const [q, setQ] = useState('');
  const { byId } = useLibrary();
  const filtered = q
    ? workouts.filter((w) => (w.title + ' ' + w.exercises.map((e) => byId[e.exerciseId]?.name).join(' ')).toLowerCase().includes(q.toLowerCase()))
    : workouts;
  let lastMonth = '';
  return (
    <div className="screen">
      <Header back title="Workout history" sub={`${workouts.length} workouts`} />
      <div className="content">
        <div className="search-bar">
          <Icon name="search" size={18} />
          <input placeholder="Search workouts or exercises" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filtered.slice(0, limit).map((w) => {
          const mLabel = new Date(w.start).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
          const showM = mLabel !== lastMonth;
          lastMonth = mLabel;
          return (
            <div key={w.id}>
              {showM && <div className="section-label">{mLabel}</div>}
              <WorkoutCard w={w} />
            </div>
          );
        })}
        {filtered.length > limit && (
          <button className="btn ghost wide" onClick={() => setLimit(limit + 30)}>
            Load more
          </button>
        )}
      </div>
    </div>
  );
}
