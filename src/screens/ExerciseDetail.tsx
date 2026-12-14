import { useMemo, useState } from 'react';
import { unknownExercise, useLibrary, useStore } from '../store';
import { Header, Segmented, ui, Empty } from '../components/ui';
import { Icon } from '../components/Icon';
import { ExerciseAbout, CustomExerciseSheet } from '../components/ExerciseList';
import { LineChartBox } from '../components/Chart';
import { exerciseRecords, e1rm, fmtClock, fmtDate, fmtNum, PR_LABELS, setLabel, toDispD, toDispW, type Records } from '../utils';
import { useNav } from '../nav';
import type { ExType } from '../types';

type Metric = { key: string; label: string; unit: 'w' | 'reps' | 'time' | 'dist' };
const METRICS: Record<ExType, Metric[]> = {
  weight_reps: [
    { key: 'heaviest', label: 'Heaviest weight', unit: 'w' },
    { key: 'e1rm', label: 'Est. 1RM', unit: 'w' },
    { key: 'bestSet', label: 'Best set volume', unit: 'w' },
    { key: 'volume', label: 'Session volume', unit: 'w' },
    { key: 'reps', label: 'Total reps', unit: 'reps' },
  ],
  bodyweight: [
    { key: 'maxReps', label: 'Most reps', unit: 'reps' },
    { key: 'reps', label: 'Total reps', unit: 'reps' },
    { key: 'heaviest', label: 'Most added weight', unit: 'w' },
  ],
  assisted: [
    { key: 'maxReps', label: 'Most reps', unit: 'reps' },
    { key: 'reps', label: 'Total reps', unit: 'reps' },
    { key: 'lightest', label: 'Least assistance', unit: 'w' },
  ],
  duration: [
    { key: 'longest', label: 'Longest set', unit: 'time' },
    { key: 'totalTime', label: 'Total time', unit: 'time' },
  ],
  distance_duration: [
    { key: 'farthest', label: 'Longest distance', unit: 'dist' },
    { key: 'totalDist', label: 'Total distance', unit: 'dist' },
    { key: 'totalTime', label: 'Total time', unit: 'time' },
  ],
  weight_distance: [
    { key: 'heaviest', label: 'Heaviest weight', unit: 'w' },
    { key: 'farthest', label: 'Longest distance', unit: 'dist' },
  ],
};

export function ExerciseDetailBody({ id }: { id: string }) {
  const { byId } = useLibrary();
  const ex = byId[id] || unknownExercise(id);
  const st = useStore((s) => s.settings);
  const workouts = useStore((s) => s.workouts);
  const [tab, setTab] = useState<'summary' | 'history' | 'howto'>('summary');
  const [metric, setMetric] = useState(METRICS[ex.type][0].key);
  const [range, setRange] = useState<'3m' | '1y' | 'all'>('1y');

  const sessions = useMemo(
    () =>
      workouts
        .map((w) => ({ w, e: w.exercises.filter((e) => e.exerciseId === id) }))
        .filter((x) => x.e.length)
        .map(({ w, e }) => ({ w, sets: e.flatMap((x) => x.sets).filter((s) => s.done), notes: e.map((x) => x.notes).filter(Boolean).join(' · ') })),
    [workouts, id],
  );

  const records: Records = useMemo(() => exerciseRecords(workouts, id), [workouts, id]);

  const data = useMemo(() => {
    const since = range === '3m' ? Date.now() - 92 * 86400000 : range === '1y' ? Date.now() - 365 * 86400000 : 0;
    return sessions
      .filter((s) => s.w.start >= since)
      .map(({ w, sets }) => {
        const work = sets.filter((s) => s.kind !== 'warmup');
        let v = 0;
        const max = (f: (s: (typeof work)[0]) => number) => work.reduce((a, s) => Math.max(a, f(s)), 0);
        const sum = (f: (s: (typeof work)[0]) => number) => work.reduce((a, s) => a + f(s), 0);
        switch (metric) {
          case 'heaviest': v = max((s) => s.weight || 0); break;
          case 'lightest': v = work.length ? Math.min(...work.map((s) => s.weight || 0)) : 0; break;
          case 'e1rm': v = max((s) => e1rm(s.weight || 0, s.reps || 0)); break;
          case 'bestSet': v = max((s) => (s.weight || 0) * (s.reps || 0)); break;
          case 'volume': v = sum((s) => (s.weight || 0) * (s.reps || 0)); break;
          case 'reps': v = sum((s) => s.reps || 0); break;
          case 'maxReps': v = max((s) => s.reps || 0); break;
          case 'longest': v = max((s) => s.duration || 0); break;
          case 'totalTime': v = sum((s) => s.duration || 0); break;
          case 'farthest': v = max((s) => s.distance || 0); break;
          case 'totalDist': v = sum((s) => s.distance || 0); break;
        }
        return { t: w.start, v };
      })
      .reverse();
  }, [sessions, metric, range]);

  const m = METRICS[ex.type].find((x) => x.key === metric) || METRICS[ex.type][0];
  const conv = (v: number) => (m.unit === 'w' ? toDispW(v, st)! : m.unit === 'dist' ? toDispD(v, st)! : m.unit === 'time' ? v / 60 : v);
  const unitLbl = m.unit === 'w' ? st.unit : m.unit === 'dist' ? st.distUnit : m.unit === 'time' ? 'min' : 'reps';

  const recVal = (k: keyof Records, v: number) => {
    if (k === 'longest') return fmtClock(v);
    if (k === 'farthest') return `${toDispD(v, st)} ${st.distUnit}`;
    if (k === 'mostReps') return `${v} reps`;
    return `${fmtNum(toDispW(v, st)!)} ${st.unit}`;
  };

  return (
    <div className="exd">
      <h2 className="exd-title">{ex.name}</h2>
      <div className="muted small">
        {ex.primary.join(', ')} · {ex.equipment}
      </div>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'summary', label: 'Summary' },
          { value: 'history', label: 'History' },
          { value: 'howto', label: 'How to' },
        ]}
      />
      {tab === 'summary' && (
        <>
          {sessions.length === 0 ? (
            <Empty icon="chart" title="No history yet" text="Log this exercise in a workout and your progress chart and records will show here." />
          ) : (
            <>
              <div className="big-stat">
                {data.length ? fmtNum(conv(data[data.length - 1].v)) : '-'} <small>{unitLbl}</small>
                <div className="muted small">{m.label} · last session</div>
              </div>
              <LineChartBox data={data.map((d) => ({ t: d.t, v: conv(d.v) }))} unit={unitLbl} />
              <div className="chip-row">
                {(['3m', '1y', 'all'] as const).map((r) => (
                  <button key={r} className={'chip' + (range === r ? ' on' : '')} onClick={() => setRange(r)}>
                    {r === '3m' ? '3 months' : r === '1y' ? 'Year' : 'All time'}
                  </button>
                ))}
              </div>
              <div className="chip-row">
                {METRICS[ex.type].map((x) => (
                  <button key={x.key} className={'chip' + (metric === x.key ? ' on' : '')} onClick={() => setMetric(x.key)}>
                    {x.label}
                  </button>
                ))}
              </div>
              <h4>Personal records</h4>
              <div className="card list">
                {(Object.keys(records) as (keyof Records)[]).map((k) => (
                  <div className="li" key={k}>
                    <Icon name="trophy" size={18} className="gold" />
                    <span className="grow">{PR_LABELS[k]}</span>
                    <b>{recVal(k, records[k]!)}</b>
                  </div>
                ))}
              </div>
              {ex.type === 'weight_reps' && <RepMaxTable id={id} />}
            </>
          )}
        </>
      )}
      {tab === 'history' &&
        (sessions.length ? (
          sessions.map(({ w, sets, notes }) => (
            <div className="card" key={w.id}>
              <div className="card-h">
                <b>{w.title}</b>
                <span className="muted small">{fmtDate(w.start)}</span>
              </div>
              {notes && <div className="muted small italic">{notes}</div>}
              {sets.map((s, i) => (
                <div className="hist-set" key={s.id}>
                  <span className={'set-badge k-' + s.kind}>{s.kind === 'warmup' ? 'W' : s.kind === 'drop' ? 'D' : s.kind === 'failure' ? 'F' : i + 1 - sets.slice(0, i).filter((x) => x.kind === 'warmup').length}</span>
                  <span>{setLabel(s, ex.type, st)}</span>
                  {ex.type === 'weight_reps' && s.weight && s.reps ? (
                    <span className="muted small right">1RM {fmtNum(toDispW(e1rm(s.weight, s.reps), st)!)}</span>
                  ) : null}
                </div>
              ))}
            </div>
          ))
        ) : (
          <Empty icon="clock" title="Not logged yet" />
        ))}
      {tab === 'howto' && <ExerciseAbout ex={ex} />}
    </div>
  );
}

function RepMaxTable({ id }: { id: string }) {
  const workouts = useStore((s) => s.workouts);
  const st = useStore((s) => s.settings);
  const best: Record<number, number> = {};
  for (const w of workouts)
    for (const e of w.exercises)
      if (e.exerciseId === id)
        for (const s of e.sets)
          if (s.done && s.kind !== 'warmup' && s.reps && s.weight && s.reps <= 12) best[s.reps] = Math.max(best[s.reps] || 0, s.weight);
  const reps = Object.keys(best).map(Number).sort((a, b) => a - b);
  if (!reps.length) return null;
  return (
    <>
      <h4>Best weight by reps</h4>
      <div className="card list">
        {reps.map((r) => (
          <div className="li" key={r}>
            <span className="grow">{r} rep{r > 1 ? 's' : ''}</span>
            <b>
              {fmtNum(toDispW(best[r], st)!)} {st.unit}
            </b>
          </div>
        ))}
      </div>
    </>
  );
}

export function ExerciseDetailScreen({ id }: { id: string }) {
  const favs = useStore((s) => s.favourites);
  const toggle = useStore((s) => s.toggleFavourite);
  const del = useStore((s) => s.deleteCustomExercise);
  const { byId } = useLibrary();
  const pop = useNav((s) => s.pop);
  const [edit, setEdit] = useState(false);
  const ex = byId[id];
  const fav = favs.includes(id);
  return (
    <div className="screen">
      <Header
        back
        title="Exercise"
        right={
          <>
            <button className={'icon-btn' + (fav ? ' gold' : '')} onClick={() => toggle(id)} aria-label="Favourite">
              <Icon name={fav ? 'star-fill' : 'star'} />
            </button>
            {ex?.custom && (
              <button
                className="icon-btn"
                onClick={() =>
                  ui.actions([
                    { label: 'Edit exercise', icon: 'edit', onClick: () => setEdit(true) },
                    {
                      label: 'Delete exercise',
                      icon: 'trash',
                      danger: true,
                      onClick: async () => {
                        if (await ui.confirm('Delete exercise?', 'History stays, but it will show as an unknown exercise.', 'Delete', true)) {
                          del(id);
                          pop();
                        }
                      },
                    },
                  ])
                }
              >
                <Icon name="more" />
              </button>
            )}
          </>
        }
      />
      <div className="content">
        <ExerciseDetailBody id={id} />
      </div>
      {ex?.custom && <CustomExerciseSheet open={edit} existing={ex} onClose={() => setEdit(false)} onSaved={() => setEdit(false)} />}
    </div>
  );
}
