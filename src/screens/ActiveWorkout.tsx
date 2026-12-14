import { useEffect, useState } from 'react';
import { useLibrary, useStore } from '../store';
import { useNav, useBack } from '../nav';
import { Icon } from '../components/Icon';
import { Sheet, ui } from '../components/ui';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { fmtClock, fmtDur, fmtVol, workoutSets, workoutVolume, uid } from '../utils';
import { buzz, cancelRest, ensureNotifyPermission, scheduleRest, success } from '../native';
import type { Routine } from '../types';

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function ActiveWorkout() {
  const active = useStore((s) => s.active)!;
  const upd = useStore((s) => s.updateActive);
  const finish = useStore((s) => s.finishActive);
  const discard = useStore((s) => s.discardActive);
  const routines = useStore((s) => s.routines);
  const saveRoutine = useStore((s) => s.saveRoutine);
  const st = useStore((s) => s.settings);
  const { byId } = useLibrary();
  const nav = useNav();
  const now = useNow();
  const [finishing, setFinishing] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [durMin, setDurMin] = useState('');

  useBack(() => nav.openWorkout(false), true);

  useEffect(() => {
    ensureNotifyPermission();
  }, []);

  // rest timer completion
  const restLeft = active.restEndsAt ? Math.ceil((active.restEndsAt - now) / 1000) : null;
  useEffect(() => {
    if (restLeft != null && restLeft <= 0) {
      if (st.restVibrate) buzz();
      upd((d) => {
        d.restEndsAt = null;
      });
    }
  }, [restLeft]);

  const vol = workoutVolume(active, byId);
  const sets = workoutSets(active);

  const startRest = (sec: number, exName: string) => {
    const at = Date.now() + sec * 1000;
    upd((d) => {
      d.restEndsAt = at;
      d.restTotal = sec;
    });
    if (st.restNotify) scheduleRest(at, exName);
  };
  const adjustRest = (delta: number) => {
    if (!active.restEndsAt) return;
    const at = Math.max(Date.now() + 1000, active.restEndsAt + delta * 1000);
    upd((d) => {
      d.restEndsAt = at;
      d.restTotal = Math.max(1, (d.restTotal || 0) + delta);
    });
    if (st.restNotify) scheduleRest(at, '');
  };
  const skipRest = () => {
    upd((d) => {
      d.restEndsAt = null;
    });
    cancelRest();
  };

  const onSetDone = (ei: number, _si: number, done: boolean) => {
    if (!done) return;
    const ex = active.exercises[ei];
    const next = active.exercises[ei + 1];
    if (ex.supersetId && next && next.supersetId === ex.supersetId) return; // rest after the last exercise of a superset
    if (ex.restSec > 0) startRest(ex.restSec, byId[ex.exerciseId]?.name || '');
  };

  const openFinish = async () => {
    const doneSets = workoutSets(active);
    if (!doneSets) {
      if (await ui.confirm('No completed sets', 'Tick off at least one set to save this workout. Discard it instead?', 'Discard workout', true)) {
        discard();
        cancelRest();
        nav.openWorkout(false);
      }
      return;
    }
    const pending = active.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);
    if (pending && !(await ui.confirm('Unfinished sets', `${pending} set${pending > 1 ? 's' : ''} not ticked will be left out. Finish anyway?`, 'Finish')))
      return;
    setTitle(active.title);
    setNotes(active.notes);
    setDurMin(String(Math.max(1, Math.round((Date.now() - active.start) / 60000))));
    setFinishing(true);
  };

  const save = async () => {
    const mins = parseInt(durMin, 10);
    upd((d) => {
      d.title = title.trim() || d.title;
      d.notes = notes;
      d.end = d.start + (isNaN(mins) ? Date.now() - d.start : mins * 60000);
    });
    const routine = active.routineId ? routines.find((r) => r.id === active.routineId) : undefined;
    const snapshot = useStore.getState().active!;
    const w = finish();
    cancelRest();
    setFinishing(false);
    nav.openWorkout(false);
    if (!w) return;
    success();
    if (routine) {
      const sig = (ex: { exerciseId: string; sets: unknown[] }[]) => ex.map((e) => e.exerciseId + ':' + e.sets.length).join('|');
      if (sig(routine.exercises) !== sig(w.exercises)) {
        if (await ui.confirm('Update routine?', `Your workout differs from “${routine.title}”. Save these exercises and sets to the routine?`, 'Update routine')) {
          const updated: Routine = {
            ...routine,
            exercises: snapshot.exercises
              .map((e) => ({
                ...e,
                id: uid(),
                targets: undefined,
                sets: e.sets.filter((s) => s.done).map((s) => ({ ...s, id: uid(), done: false })),
              }))
              .filter((e) => e.sets.length),
          };
          saveRoutine(updated);
          ui.toast('Routine updated');
        }
      }
    }
    nav.setTab('home');
    nav.push('workoutDone', { id: w.id });
  };

  const restPct = active.restEndsAt && active.restTotal ? Math.max(0, Math.min(1, (restLeft || 0) / active.restTotal)) : 0;

  return (
    <div className="aw">
      <header className="hdr">
        <div className="hdr-l">
          <button className="icon-btn" onClick={() => nav.openWorkout(false)} aria-label="Minimise">
            <Icon name="down" />
          </button>
        </div>
        <div className="hdr-t">
          <div className="hdr-title">Log Workout</div>
        </div>
        <div className="hdr-r">
          <button className="btn primary sm" onClick={openFinish}>
            Finish
          </button>
        </div>
      </header>
      <div className="aw-stats">
        <div>
          <span>Duration</span>
          <b className="accent">{fmtClock((now - active.start) / 1000)}</b>
        </div>
        <div>
          <span>Volume</span>
          <b>{fmtVol(vol, st)}</b>
        </div>
        <div>
          <span>Sets</span>
          <b>{sets}</b>
        </div>
      </div>
      <div className="content aw-content">
        {active.exercises.length === 0 && (
          <div className="aw-empty">
            <Icon name="dumbbell" size={40} />
            <h3>Get started</h3>
            <p>Add an exercise to start your workout</p>
          </div>
        )}
        <WorkoutEditor
          mode="live"
          workoutId={active.id}
          exercises={active.exercises}
          onChange={(ex) =>
            upd((d) => {
              d.exercises = ex;
            })
          }
          onSetDone={onSetDone}
        />
        <div className="aw-foot">
          <button
            className="btn ghost"
            onClick={async () => {
              if (await ui.confirm('Discard workout?', 'This workout and all logged sets will be deleted.', 'Discard', true)) {
                discard();
                cancelRest();
                nav.openWorkout(false);
              }
            }}
          >
            <span className="danger-text">Discard workout</span>
          </button>
          <button
            className="btn ghost"
            onClick={async () => {
              const t = await ui.prompt('Workout name', active.title);
              if (t)
                upd((d) => {
                  d.title = t;
                });
            }}
          >
            Rename
          </button>
        </div>
      </div>

      {active.restEndsAt && restLeft != null && restLeft > 0 && (
        <div className="rest-bar">
          <div className="rest-prog" style={{ width: restPct * 100 + '%' }} />
          <button className="rest-btn" onClick={() => adjustRest(-15)}>
            −15
          </button>
          <div className="rest-time">
            <small>Rest</small>
            {fmtClock(restLeft)}
          </div>
          <button className="rest-btn" onClick={() => adjustRest(15)}>
            +15
          </button>
          <button className="rest-btn skip" onClick={skipRest}>
            Skip
          </button>
        </div>
      )}

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Save workout" full>
        <label className="field">
          <span>Title</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="aw-stats inset">
          <div>
            <span>Duration</span>
            <b>{fmtDur((parseInt(durMin, 10) || 0) * 60)}</b>
          </div>
          <div>
            <span>Volume</span>
            <b>{fmtVol(vol, st)}</b>
          </div>
          <div>
            <span>Sets</span>
            <b>{sets}</b>
          </div>
        </div>
        <label className="field">
          <span>Duration (minutes)</span>
          <input className="input" inputMode="numeric" value={durMin} onChange={(e) => setDurMin(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label className="field">
          <span>How did it go?</span>
          <textarea className="input" rows={3} placeholder="Notes about your workout (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button className="btn primary wide big" onClick={save}>
          Save workout
        </button>
      </Sheet>
    </div>
  );
}

export function WorkoutMiniBar() {
  const active = useStore((s) => s.active);
  const open = useNav((s) => s.openWorkout);
  const now = useNow();
  if (!active) return null;
  const restLeft = active.restEndsAt ? Math.ceil((active.restEndsAt - now) / 1000) : 0;
  return (
    <button className="mini-bar" onClick={() => open(true)}>
      <span className="pulse" />
      <span className="grow left">
        <b>{active.title}</b>
        <small>{restLeft > 0 ? `Resting · ${fmtClock(restLeft)}` : `${fmtClock((now - active.start) / 1000)} · tap to resume`}</small>
      </span>
      <Icon name="up" />
    </button>
  );
}
