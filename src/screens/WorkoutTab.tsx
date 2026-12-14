import { useState } from 'react';
import { useLibrary, useStore } from '../store';
import { useNav } from '../nav';
import { Header, ui, Empty, ExThumb } from '../components/ui';
import { Icon } from '../components/Icon';
import { WorkoutEditor } from '../components/WorkoutEditor';
import type { Routine, Workout } from '../types';
import { blankSet, cloneExercisesForWorkout, uid, usesDuration } from '../utils';
import { PROGRAMS, type Program } from '../programs';

/** Starts a workout, asking if one is already running. */
export function useStartWorkout() {
  const start = useStore((s) => s.startWorkout);
  const discard = useStore((s) => s.discardActive);
  const open = useNav((s) => s.openWorkout);
  return async (opts?: { routine?: Routine; from?: Workout }) => {
    if (useStore.getState().active) {
      const go = await ui.confirm('Workout in progress', 'Discard the current workout and start a new one?', 'Discard & start', true);
      if (!go) {
        open(true);
        return;
      }
      discard();
    }
    if (opts?.routine) {
      const r = opts.routine;
      const ex = cloneExercisesForWorkout(r.exercises, false).map((e, i) => ({
        ...e,
        targets: r.exercises[i].sets.map((s) => ({ ...s })),
      }));
      start({ title: r.title, routineId: r.id, exercises: ex, notes: '' });
    } else if (opts?.from) {
      const w = opts.from;
      const ex = cloneExercisesForWorkout(w.exercises, false).map((e, i) => ({
        ...e,
        targets: w.exercises[i].sets.map((s) => ({ ...s })),
      }));
      start({ title: w.title, routineId: w.routineId, exercises: ex });
    } else start();
    open(true);
  };
}

export function WorkoutTab() {
  const routines = useStore((s) => s.routines);
  const folders = useStore((s) => s.folders);
  const saveFolder = useStore((s) => s.saveFolder);
  const startWorkout = useStartWorkout();
  const nav = useNav();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const groups: { id: string | null; name: string }[] = [...folders.map((f) => ({ id: f.id, name: f.name })), { id: null, name: 'My Routines' }];

  return (
    <div className="screen">
      <Header title="Workout" />
      <div className="content">
        <div className="section-label">Quick start</div>
        <button className="btn card-btn wide" onClick={() => startWorkout()}>
          <Icon name="plus" /> Start empty workout
        </button>
        <div className="section-row">
          <div className="section-label">Routines</div>
          <button
            className="icon-btn sm"
            onClick={async () => {
              const n = await ui.prompt('New folder', '', 'e.g. Push Pull Legs');
              if (n?.trim()) saveFolder({ id: uid(), name: n.trim() });
            }}
            aria-label="New folder"
          >
            <Icon name="folder" size={20} />
          </button>
        </div>
        <div className="two-btns">
          <button className="btn card-btn" onClick={() => nav.push('routineEdit', {})}>
            <Icon name="note" /> New routine
          </button>
          <button className="btn card-btn" onClick={() => nav.push('programs')}>
            <Icon name="search" /> Explore programs
          </button>
        </div>
        {routines.length === 0 && folders.length === 0 && (
          <Empty icon="note" title="No routines yet" text="Create a routine to plan your workouts, or grab a ready-made program." />
        )}
        {groups.map((g) => {
          const list = routines.filter((r) => (r.folderId || null) === g.id);
          if (g.id === null && !list.length && folders.length) return null;
          if (g.id === null && !list.length) return null;
          const key = g.id || 'none';
          return (
            <div key={key} className="folder">
              <div className="folder-h" onClick={() => setCollapsed({ ...collapsed, [key]: !collapsed[key] })}>
                <Icon name={collapsed[key] ? 'right' : 'down'} size={18} />
                <b className="grow">
                  {g.name} <span className="muted">({list.length})</span>
                </b>
                {g.id && <FolderMenu id={g.id} name={g.name} />}
              </div>
              {!collapsed[key] && list.map((r) => <RoutineCard key={r.id} r={r} />)}
              {!collapsed[key] && !list.length && <div className="muted small pad">Empty folder. Move routines here from their ⋮ menu.</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FolderMenu({ id, name }: { id: string; name: string }) {
  const saveFolder = useStore((s) => s.saveFolder);
  const delFolder = useStore((s) => s.deleteFolder);
  const nav = useNav();
  return (
    <button
      className="icon-btn sm"
      onClick={(e) => {
        e.stopPropagation();
        ui.actions(
          [
            { label: 'New routine in folder', icon: 'plus', onClick: () => nav.push('routineEdit', { folderId: id }) },
            {
              label: 'Rename folder',
              icon: 'edit',
              onClick: async () => {
                const n = await ui.prompt('Rename folder', name);
                if (n?.trim()) saveFolder({ id, name: n.trim() });
              },
            },
            {
              label: 'Delete folder',
              icon: 'trash',
              danger: true,
              sub: 'Routines inside are kept',
              onClick: async () => {
                if (await ui.confirm('Delete folder?', 'Routines inside will move to My Routines.', 'Delete', true)) delFolder(id);
              },
            },
          ],
          name,
        );
      }}
    >
      <Icon name="more" size={20} />
    </button>
  );
}

function RoutineCard({ r }: { r: Routine }) {
  const { byId } = useLibrary();
  const nav = useNav();
  const startWorkout = useStartWorkout();
  const del = useStore((s) => s.deleteRoutine);
  const save = useStore((s) => s.saveRoutine);
  const folders = useStore((s) => s.folders);
  const reorder = useStore((s) => s.reorderRoutine);
  const names = r.exercises.map((e) => byId[e.exerciseId]?.name || 'Unknown').join(', ');
  return (
    <div className="card routine" onClick={() => nav.push('routine', { id: r.id })}>
      <div className="card-h">
        <b>{r.title}</b>
        <button
          className="icon-btn sm"
          onClick={(e) => {
            e.stopPropagation();
            ui.actions(
              [
                { label: 'Edit routine', icon: 'edit', onClick: () => nav.push('routineEdit', { id: r.id }) },
                {
                  label: 'Duplicate',
                  icon: 'copy',
                  onClick: () => save({ ...structuredClone(r), id: uid(), title: r.title + ' (copy)', created: Date.now() }),
                },
                {
                  label: 'Move to folder',
                  icon: 'folder',
                  onClick: () =>
                    ui.actions(
                      [
                        { label: 'My Routines (no folder)', onClick: () => save({ ...r, folderId: null }) },
                        ...folders.map((f) => ({ label: f.name, icon: 'folder', onClick: () => save({ ...r, folderId: f.id }) })),
                      ],
                      'Move to',
                    ),
                },
                { label: 'Move up', icon: 'up', onClick: () => reorder(r.id, -1) },
                { label: 'Move down', icon: 'down', onClick: () => reorder(r.id, 1) },
                {
                  label: 'Delete routine',
                  icon: 'trash',
                  danger: true,
                  onClick: async () => {
                    if (await ui.confirm('Delete routine?', `“${r.title}” will be deleted. Past workouts are kept.`, 'Delete', true)) del(r.id);
                  },
                },
              ],
              r.title,
            );
          }}
        >
          <Icon name="more" size={20} />
        </button>
      </div>
      <div className="muted small clamp2">{names || 'No exercises'}</div>
      <button
        className="btn primary wide"
        onClick={(e) => {
          e.stopPropagation();
          startWorkout({ routine: r });
        }}
      >
        Start routine
      </button>
    </div>
  );
}

export function RoutineView({ id }: { id: string }) {
  const r = useStore((s) => s.routines.find((x) => x.id === id));
  const { byId } = useLibrary();
  const nav = useNav();
  const st = useStore((s) => s.settings);
  const startWorkout = useStartWorkout();
  if (!r) return <Header back title="Routine not found" />;
  return (
    <div className="screen">
      <Header
        back
        title={r.title}
        right={
          <button className="icon-btn" onClick={() => nav.push('routineEdit', { id })}>
            <Icon name="edit" />
          </button>
        }
      />
      <div className="content">
        {r.notes && <p className="muted">{r.notes}</p>}
        <button className="btn primary wide big" onClick={() => startWorkout({ routine: r })}>
          <Icon name="play" size={18} /> Start routine
        </button>
        {r.exercises.map((e) => {
          const ex = byId[e.exerciseId];
          return (
            <div className="card" key={e.id} onClick={() => nav.push('exercise', { id: e.exerciseId })}>
              <div className="row gap">
                <ExThumb ex={ex} />
                <div className="grow">
                  <b>{ex?.name || 'Unknown'}</b>
                  <div className="muted small">
                    {e.sets.length} set{e.sets.length === 1 ? '' : 's'}
                    {e.sets[0] && (usesDuration(ex?.type || 'weight_reps') ? (e.sets[0].duration ? ` · ${e.sets[0].duration}s` : '') : e.sets[0].reps ? ` · ${e.sets[0].reps} reps` : '')}
                    {e.sets[0]?.weight ? ` · ${Math.round((st.unit === 'kg' ? e.sets[0].weight : e.sets[0].weight / 0.45359237) * 10) / 10}${st.unit}` : ''}
                    {e.restSec ? ` · rest ${Math.floor(e.restSec / 60)}:${String(e.restSec % 60).padStart(2, '0')}` : ''}
                  </div>
                  {e.supersetId && <span className="tag">Superset</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RoutineEditor({ id, folderId }: { id?: string; folderId?: string }) {
  const existing = useStore((s) => s.routines.find((x) => x.id === id));
  const save = useStore((s) => s.saveRoutine);
  const nav = useNav();
  const [r, setR] = useState<Routine>(
    () =>
      existing ? structuredClone(existing) : { id: uid(), title: '', notes: '', folderId: folderId || null, exercises: [], created: Date.now() },
  );
  const dirty = JSON.stringify(r) !== JSON.stringify(existing || { ...r, title: '', notes: '', exercises: [] });
  const back = async () => {
    if (dirty && !(await ui.confirm('Discard changes?', 'Your routine changes will be lost.', 'Discard', true))) return;
    nav.pop();
  };
  return (
    <div className="screen">
      <Header
        back
        onBack={back}
        title={existing ? 'Edit routine' : 'New routine'}
        right={
          <button
            className="btn primary sm"
            onClick={() => {
              if (!r.title.trim()) {
                ui.toast('Give your routine a name');
                return;
              }
              if (!r.exercises.length) {
                ui.toast('Add at least one exercise');
                return;
              }
              const fill = (sets: Routine['exercises'][0]['sets']) => {
                let last: (typeof sets)[0] | undefined;
                return sets.map((s) => {
                  const o = { ...s };
                  if (last) {
                    if (o.weight == null) o.weight = last.weight;
                    if (o.reps == null) o.reps = last.reps;
                    if (o.duration == null) o.duration = last.duration;
                    if (o.distance == null) o.distance = last.distance;
                  }
                  last = o;
                  return o;
                });
              };
              save({ ...r, title: r.title.trim(), exercises: r.exercises.map((e) => ({ ...e, sets: e.sets.length ? fill(e.sets) : [blankSet()] })) });
              ui.toast('Routine saved');
              nav.pop();
            }}
          >
            Save
          </button>
        }
      />
      <div className="content">
        <input className="input title-in" placeholder="Routine name" value={r.title} onChange={(e) => setR({ ...r, title: e.target.value })} />
        <textarea className="input" rows={2} placeholder="Notes (optional)" value={r.notes} onChange={(e) => setR({ ...r, notes: e.target.value })} />
        <p className="muted small">Set target weights and reps. They'll show as hints when you start this routine.</p>
        <WorkoutEditor mode="routine" exercises={r.exercises} onChange={(ex) => setR({ ...r, exercises: ex })} />
      </div>
    </div>
  );
}

export function ProgramsScreen() {
  const nav = useNav();
  return (
    <div className="screen">
      <Header back title="Explore programs" />
      <div className="content">
        <p className="muted">Ready-made plans. Save one to your routines, then tweak it however you like.</p>
        {PROGRAMS.map((p) => (
          <div className="card" key={p.id} onClick={() => nav.push('program', { id: p.id })}>
            <div className="card-h">
              <b>{p.name}</b>
              <Icon name="right" size={18} className="muted" />
            </div>
            <div className="tags">
              <span className="tag">{p.level}</span>
              <span className="tag">{p.daysPerWeek} days/week</span>
              <span className="tag">{p.goal}</span>
            </div>
            <div className="muted small">{p.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProgramScreen({ id }: { id: string }) {
  const p = PROGRAMS.find((x) => x.id === id) as Program;
  const { all, byId } = useLibrary();
  const saveRoutine = useStore((s) => s.saveRoutine);
  const saveFolder = useStore((s) => s.saveFolder);
  const st = useStore((s) => s.settings);
  const nav = useNav();
  const find = (name: string) => all.find((e) => e.name.toLowerCase() === name.toLowerCase());
  const add = () => {
    const fid = uid();
    saveFolder({ id: fid, name: p.name });
    for (const d of p.days) {
      saveRoutine({
        id: uid(),
        title: d.title,
        notes: '',
        folderId: fid,
        created: Date.now(),
        exercises: d.exercises
          .map(([n, sets, reps]) => {
            const ex = find(n);
            if (!ex) return null;
            const dur = usesDuration(ex.type);
            return {
              id: uid(),
              exerciseId: ex.id,
              notes: '',
              restSec: dur ? 60 : st.defaultRest,
              supersetId: null,
              sets: Array.from({ length: sets }, () => ({ ...blankSet(), ...(dur ? { duration: reps } : { reps }) })),
            };
          })
          .filter(Boolean) as Routine['exercises'],
      });
    }
    ui.toast(`${p.name} added to your routines`);
    nav.pop();
    nav.pop();
  };
  return (
    <div className="screen">
      <Header back title={p.name} />
      <div className="content">
        <p className="muted">{p.description}</p>
        <button className="btn primary wide big" onClick={add}>
          Save program to my routines
        </button>
        {p.days.map((d) => (
          <div className="card" key={d.title}>
            <b>{d.title}</b>
            {d.exercises.map(([n, s, r]) => {
              const ex = find(n);
              return (
                <div className="row gap li" key={n} onClick={() => ex && nav.push('exercise', { id: ex.id })}>
                  <ExThumb ex={ex && byId[ex.id]} size={36} />
                  <span className="grow">{n}</span>
                  <span className="muted small">
                    {s} × {r}
                    {ex && usesDuration(ex.type) ? 's' : ''}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
