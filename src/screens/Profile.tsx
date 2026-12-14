import { useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, useLibrary, useStore } from '../store';
import { useNav } from '../nav';
import { Header, Segmented, Sheet, Toggle, ui, Empty, muscleColor } from '../components/ui';
import { Icon } from '../components/Icon';
import { BarChartBox, LineChartBox } from '../components/Chart';
import { ExerciseList } from '../components/ExerciseList';
import type { Measurement, Settings, Workout, WSet, SetKind } from '../types';
import {
  csvEscape,
  e1rm,
  fmtDate,
  fmtDur,
  fmtNum,
  fmtVol,
  parseCSV,
  round,
  startOfWeek,
  toDispW,
  uid,
  workoutReps,
  workoutVolume,
  KG_PER_LB,
  weekStreak,
} from '../utils';
import { pickFile, saveAndShare } from '../native';
import { REST_OPTIONS } from '../components/ExerciseBlock';

export function ExercisesTab() {
  const nav = useNav();
  return (
    <div className="screen">
      <Header title="Exercises" />
      <div className="content">
        <ExerciseList mode="browse" onOpen={(e) => nav.push('exercise', { id: e.id })} />
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const workouts = useStore((s) => s.workouts);
  const st = useStore((s) => s.settings);
  const { byId } = useLibrary();
  const nav = useNav();
  const [metric, setMetric] = useState<'duration' | 'volume' | 'reps'>('duration');
  const weeks = useMemo(() => {
    const now = startOfWeek(Date.now(), st.weekStartsMonday);
    return Array.from({ length: 12 }, (_, i) => {
      const s = now - (11 - i) * 7 * 86400000;
      const e = s + 7 * 86400000;
      const ws = workouts.filter((w) => w.start >= s && w.start < e);
      let v = 0;
      if (metric === 'duration') v = ws.reduce((a, w) => a + (w.end - w.start) / 60000, 0);
      if (metric === 'volume') v = toDispW(ws.reduce((a, w) => a + workoutVolume(w, byId), 0), st)!;
      if (metric === 'reps') v = ws.reduce((a, w) => a + workoutReps(w), 0);
      return { label: new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), v: round(v, 1) };
    });
  }, [workouts, metric, st, byId]);
  const total = workouts.length;
  const totalTime = workouts.reduce((a, w) => a + (w.end - w.start), 0) / 1000;
  const totalVol = workouts.reduce((a, w) => a + workoutVolume(w, byId), 0);
  const tiles = [
    { icon: 'chart', label: 'Statistics', to: 'stats' },
    { icon: 'book', label: 'Exercises', to: 'exerciseStats' },
    { icon: 'ruler', label: 'Measures', to: 'measurements' },
    { icon: 'calendar', label: 'Calendar', to: 'calendar' },
  ];
  return (
    <div className="screen">
      <Header
        title="Profile"
        right={
          <button className="icon-btn" onClick={() => nav.push('settings')} aria-label="Settings">
            <Icon name="settings" />
          </button>
        }
      />
      <div className="content">
        <div className="profile-top">
          <div className="avatar">{st.name ? st.name.slice(0, 1).toUpperCase() : <Icon name="user" size={30} />}</div>
          <div>
            <h2>{st.name || 'Athlete'}</h2>
            <div className="muted small">
              {total} workouts · {weekStreak(workouts, st.weekStartsMonday)} week streak
            </div>
          </div>
        </div>
        <div className="wstats card">
          <div>
            <span>Workouts</span>
            <b>{total}</b>
          </div>
          <div>
            <span>Time</span>
            <b>{fmtDur(totalTime)}</b>
          </div>
          <div>
            <span>Volume</span>
            <b>{fmtVol(totalVol, st)}</b>
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <b>Last 12 weeks</b>
          </div>
          <BarChartBox data={weeks} unit={metric === 'duration' ? 'min' : metric === 'volume' ? st.unit : 'reps'} />
          <Segmented
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'duration', label: 'Duration' },
              { value: 'volume', label: 'Volume' },
              { value: 'reps', label: 'Reps' },
            ]}
          />
        </div>
        <div className="tiles">
          {tiles.map((t) => (
            <button key={t.to} className="tile" onClick={() => nav.push(t.to)}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <div className="section-row">
          <div className="section-label">Workouts</div>
          <button className="link" onClick={() => nav.push('history')}>
            See all
          </button>
        </div>
        <HistoryPreview workouts={workouts.slice(0, 5)} />
      </div>
    </div>
  );
}

function HistoryPreview({ workouts }: { workouts: Workout[] }) {
  const nav = useNav();
  const { byId } = useLibrary();
  const st = useStore((s) => s.settings);
  if (!workouts.length) return <Empty icon="clock" title="No workouts logged" />;
  return (
    <div className="card list">
      {workouts.map((w) => (
        <div className="li" key={w.id} onClick={() => nav.push('workoutDetail', { id: w.id })}>
          <div className="grow">
            <b>{w.title}</b>
            <div className="muted small">
              {fmtDate(w.start)} · {fmtDur((w.end - w.start) / 1000)} · {fmtVol(workoutVolume(w, byId), st)}
            </div>
          </div>
          <Icon name="right" size={18} className="muted" />
        </div>
      ))}
    </div>
  );
}

export function StatsScreen() {
  const workouts = useStore((s) => s.workouts);
  const { byId } = useLibrary();
  const [range, setRange] = useState<'30' | '90' | '365'>('30');
  const since = Date.now() - parseInt(range, 10) * 86400000;
  const ws = workouts.filter((w) => w.start >= since);
  const muscles = useMemo(() => {
    const m: Record<string, number> = {};
    for (const w of ws)
      for (const e of w.exercises) {
        const ex = byId[e.exerciseId];
        if (!ex) continue;
        const n = e.sets.filter((s) => s.done && s.kind !== 'warmup').length;
        ex.primary.forEach((p) => (m[p] = (m[p] || 0) + n));
        ex.secondary.forEach((p) => (m[p] = (m[p] || 0) + n * 0.5));
      }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [ws, byId]);
  const max = muscles[0]?.[1] || 1;
  const weeksInRange = parseInt(range, 10) / 7;
  const perMonth = useMemo(() => {
    const out: { label: string; v: number }[] = [];
    const d = new Date();
    for (let i = 11; i >= 0; i--) {
      const s = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime();
      const e = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
      out.push({ label: new Date(s).toLocaleDateString('en-GB', { month: 'short' }), v: workouts.filter((w) => w.start >= s && w.start < e).length });
    }
    return out;
  }, [workouts]);
  const avgDur = ws.length ? ws.reduce((a, w) => a + (w.end - w.start), 0) / ws.length / 1000 : 0;
  return (
    <div className="screen">
      <Header back title="Statistics" />
      <div className="content">
        <Segmented
          value={range}
          onChange={setRange}
          options={[
            { value: '30', label: '30 days' },
            { value: '90', label: '3 months' },
            { value: '365', label: 'Year' },
          ]}
        />
        <div className="wstats card">
          <div>
            <span>Workouts</span>
            <b>{ws.length}</b>
          </div>
          <div>
            <span>Per week</span>
            <b>{fmtNum(ws.length / weeksInRange)}</b>
          </div>
          <div>
            <span>Avg time</span>
            <b>{fmtDur(avgDur)}</b>
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <b>Sets per muscle group</b>
            <span className="muted small">avg / week</span>
          </div>
          {muscles.length === 0 && <div className="muted small">No sets in this period</div>}
          {muscles.map(([m, n]) => (
            <div className="mbar" key={m}>
              <span className="mbar-l">{m}</span>
              <div className="mbar-track">
                <div className="mbar-fill" style={{ width: (n / max) * 100 + '%', background: muscleColor(m) }} />
              </div>
              <b className="mbar-v">{fmtNum(n / weeksInRange)}</b>
            </div>
          ))}
          <div className="muted small">Secondary muscles count as half a set.</div>
        </div>
        <div className="card">
          <b>Workouts per month</b>
          <BarChartBox data={perMonth} />
        </div>
      </div>
    </div>
  );
}

export function ExerciseStatsScreen() {
  const workouts = useStore((s) => s.workouts);
  const st = useStore((s) => s.settings);
  const { byId } = useLibrary();
  const nav = useNav();
  const rows = useMemo(() => {
    const m: Record<string, { n: number; best: number; last: number }> = {};
    for (const w of workouts)
      for (const e of w.exercises) {
        const r = (m[e.exerciseId] ||= { n: 0, best: 0, last: 0 });
        r.n++;
        r.last = Math.max(r.last, w.start);
        for (const s of e.sets) if (s.done && s.kind !== 'warmup' && s.weight && s.reps) r.best = Math.max(r.best, e1rm(s.weight, s.reps));
      }
    return Object.entries(m).sort((a, b) => b[1].n - a[1].n);
  }, [workouts]);
  return (
    <div className="screen">
      <Header back title="Your exercises" />
      <div className="content">
        {!rows.length && <Empty icon="book" title="Nothing logged yet" />}
        <div className="card list" hidden={!rows.length}>
          {rows.map(([id, r]) => (
            <div className="li" key={id} onClick={() => nav.push('exercise', { id })}>
              <div className="grow">
                <b>{byId[id]?.name || 'Unknown'}</b>
                <div className="muted small">
                  {r.n} session{r.n === 1 ? '' : 's'} · last {fmtDate(r.last, { day: 'numeric', month: 'short' })}
                </div>
              </div>
              {r.best > 0 && (
                <div className="right">
                  <b>{fmtNum(toDispW(r.best, st)!)}</b>
                  <div className="muted small">e1RM {st.unit}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const MEAS_FIELDS: { key: keyof Measurement; label: string; kind: 'w' | 'pct' | 'size' }[] = [
  { key: 'weight', label: 'Body weight', kind: 'w' },
  { key: 'bodyFat', label: 'Body fat', kind: 'pct' },
  { key: 'neck', label: 'Neck', kind: 'size' },
  { key: 'shoulders', label: 'Shoulders', kind: 'size' },
  { key: 'chest', label: 'Chest', kind: 'size' },
  { key: 'leftArm', label: 'Left arm', kind: 'size' },
  { key: 'rightArm', label: 'Right arm', kind: 'size' },
  { key: 'waist', label: 'Waist', kind: 'size' },
  { key: 'hips', label: 'Hips', kind: 'size' },
  { key: 'leftThigh', label: 'Left thigh', kind: 'size' },
  { key: 'rightThigh', label: 'Right thigh', kind: 'size' },
  { key: 'calves', label: 'Calves', kind: 'size' },
];

export function MeasurementsScreen() {
  const ms = useStore((s) => s.measurements);
  const save = useStore((s) => s.saveMeasurement);
  const del = useStore((s) => s.deleteMeasurement);
  const st = useStore((s) => s.settings);
  const [field, setField] = useState<keyof Measurement>('weight');
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [date, setDate] = useState('');
  const f = MEAS_FIELDS.find((x) => x.key === field)!;
  const unit = (k: string) => (k === 'w' ? st.unit : k === 'pct' ? '%' : st.sizeUnit);
  const toD = (v: number, kind: string) => (kind === 'w' ? toDispW(v, st)! : kind === 'size' && st.sizeUnit === 'in' ? round(v / 2.54, 1) : v);
  const fromD = (v: number, kind: string) => (kind === 'w' ? (st.unit === 'kg' ? v : v * KG_PER_LB) : kind === 'size' && st.sizeUnit === 'in' ? v * 2.54 : v);
  const data = ms
    .filter((m) => m[field] != null)
    .map((m) => ({ t: m.date, v: toD(m[field] as number, f.kind) }))
    .reverse();
  const latest = data[data.length - 1];
  const first = data[0];
  return (
    <div className="screen">
      <Header
        back
        title="Measurements"
        right={
          <button
            className="btn primary sm"
            onClick={() => {
              setVals({});
              setDate(new Date().toISOString().slice(0, 10));
              setOpen(true);
            }}
          >
            Log
          </button>
        }
      />
      <div className="content">
        <div className="chip-row">
          {MEAS_FIELDS.map((x) => (
            <button key={x.key} className={'chip' + (field === x.key ? ' on' : '')} onClick={() => setField(x.key)}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="big-stat">
          {latest ? fmtNum(latest.v) : '-'} <small>{unit(f.kind)}</small>
          {latest && first && data.length > 1 && (
            <div className={'small ' + (latest.v - first.v <= 0 ? 'good' : 'muted')}>
              {latest.v - first.v > 0 ? '+' : ''}
              {fmtNum(latest.v - first.v)} {unit(f.kind)} since {fmtDate(first.t, { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          )}
        </div>
        <LineChartBox data={data} unit={unit(f.kind)} />
        <div className="section-label">Entries</div>
        {!ms.length && <Empty icon="ruler" title="No measurements yet" text="Log your body weight and sizes to track changes over time." />}
        <div className="card list" hidden={!ms.length}>
          {ms.map((m) => (
            <div
              className="li"
              key={m.id}
              onClick={() =>
                ui.actions([
                  {
                    label: 'Edit',
                    icon: 'edit',
                    onClick: () => {
                      const v: Record<string, string> = { id: m.id };
                      MEAS_FIELDS.forEach((x) => m[x.key] != null && (v[x.key] = String(toD(m[x.key] as number, x.kind))));
                      setVals(v);
                      setDate(new Date(m.date).toISOString().slice(0, 10));
                      setOpen(true);
                    },
                  },
                  { label: 'Delete', icon: 'trash', danger: true, onClick: () => del(m.id) },
                ])
              }
            >
              <span className="grow">{fmtDate(m.date)}</span>
              <span className="muted small">
                {MEAS_FIELDS.filter((x) => m[x.key] != null)
                  .slice(0, 3)
                  .map((x) => `${x.label.split(' ').pop()} ${fmtNum(toD(m[x.key] as number, x.kind))}${unit(x.kind)}`)
                  .join(' · ')}
              </span>
            </div>
          ))}
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Log measurements" full>
        <label className="field">
          <span>Date</span>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="meas-grid">
          {MEAS_FIELDS.map((x) => (
            <label className="field" key={x.key}>
              <span>
                {x.label} ({unit(x.kind)})
              </span>
              <input
                className="input"
                inputMode="decimal"
                value={vals[x.key] || ''}
                onChange={(e) => setVals({ ...vals, [x.key]: e.target.value.replace(',', '.') })}
              />
            </label>
          ))}
        </div>
        <button
          className="btn primary wide big"
          onClick={() => {
            const m: Measurement = { id: vals.id || uid(), date: new Date(date + 'T12:00:00').getTime() || Date.now() };
            let any = false;
            MEAS_FIELDS.forEach((x) => {
              const n = parseFloat(vals[x.key]);
              if (!isNaN(n)) {
                (m as any)[x.key] = fromD(n, x.kind);
                any = true;
              }
            });
            if (!any) {
              ui.toast('Enter at least one value');
              return;
            }
            save(m);
            setOpen(false);
          }}
        >
          Save
        </button>
      </Sheet>
    </div>
  );
}

// ---------------- Settings ----------------
export function SettingsScreen() {
  const st = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const row = (label: string, control: React.ReactNode, sub?: string) => (
    <div className="li">
      <div className="grow">
        {label}
        {sub && <div className="muted small">{sub}</div>}
      </div>
      {control}
    </div>
  );
  const seg = <K extends keyof Settings>(k: K, opts: { value: Settings[K] & string; label: string }[]) => (
    <Segmented value={st[k] as any} onChange={(v) => set({ [k]: v } as any)} options={opts as any} />
  );
  return (
    <div className="screen">
      <Header back title="Settings" />
      <div className="content">
        <div className="section-label">Profile</div>
        <div className="card list">
          {row(
            'Name',
            <button
              className="link"
              onClick={async () => {
                const n = await ui.prompt('Your name', st.name);
                if (n != null) set({ name: n.trim() });
              }}
            >
              {st.name || 'Set name'}
            </button>,
          )}
        </div>
        <div className="section-label">Units</div>
        <div className="card list">
          {row('Weight', seg('unit', [{ value: 'kg', label: 'kg' }, { value: 'lbs', label: 'lbs' }]))}
          {row('Distance', seg('distUnit', [{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]))}
          {row('Body sizes', seg('sizeUnit', [{ value: 'cm', label: 'cm' }, { value: 'in', label: 'in' }]))}
        </div>
        <div className="section-label">Workout</div>
        <div className="card list">
          {row(
            'Default rest timer',
            <select className="input sm" value={st.defaultRest} onChange={(e) => set({ defaultRest: parseInt(e.target.value, 10) })}>
              {REST_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : 'Off'}
                </option>
              ))}
            </select>,
            'Used for newly added exercises',
          )}
          {row('Vibrate when rest ends', <Toggle on={st.restVibrate} onChange={(v) => set({ restVibrate: v })} />)}
          {row('Rest notification', <Toggle on={st.restNotify} onChange={(v) => set({ restNotify: v })} />, 'Alerts you even when the app is closed')}
          {row('Show RPE column', <Toggle on={st.showRpe} onChange={(v) => set({ showRpe: v })} />, 'Rate of perceived exertion per set')}
          {row('Week starts on Monday', <Toggle on={st.weekStartsMonday} onChange={(v) => set({ weekStartsMonday: v })} />)}
        </div>
        <div className="section-label">Plate calculator</div>
        <div className="card list">
          {row(
            'Bar weight',
            <button
              className="link"
              onClick={async () => {
                const v = await ui.prompt(`Bar weight (${st.unit})`, String(toDispW(st.barWeight, st)), undefined, 'decimal');
                const n = parseFloat(v || '');
                if (!isNaN(n)) set({ barWeight: st.unit === 'kg' ? n : n * KG_PER_LB });
              }}
            >
              {fmtNum(toDispW(st.barWeight, st)!)} {st.unit}
            </button>,
          )}
          {row(
            'Available plates',
            <button
              className="link"
              onClick={async () => {
                const v = await ui.prompt(
                  `Plates (${st.unit}, comma separated)`,
                  st.plates.map((p) => toDispW(p, st)).join(', '),
                );
                if (!v) return;
                const ps = v
                  .split(',')
                  .map((x) => parseFloat(x))
                  .filter((x) => !isNaN(x) && x > 0)
                  .map((x) => (st.unit === 'kg' ? x : x * KG_PER_LB));
                if (ps.length) set({ plates: ps });
              }}
            >
              {st.plates.map((p) => fmtNum(toDispW(p, st)!)).join(', ')}
            </button>,
          )}
        </div>
        <div className="section-label">Appearance</div>
        <div className="card list">{row('Theme', seg('theme', [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]))}</div>
        <DataSection />
        <div className="muted small center pad">
          Stark Lift · exercise data from the public-domain Free Exercise DB
        </div>
      </div>
    </div>
  );
}

function DataSection() {
  const state = useStore();
  const { all, byId } = useLibrary();
  const exportJson = async () => {
    const { settings, workouts, routines, folders, customExercises, measurements, favourites } = useStore.getState();
    const data = { app: 'stark-lift', version: 1, exported: Date.now(), settings, workouts, routines, folders, customExercises, measurements, favourites };
    await saveAndShare(`stark-lift-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data), 'application/json');
  };
  const exportCsv = async () => {
    const head = ['title', 'start_time', 'end_time', 'description', 'exercise_title', 'superset_id', 'exercise_notes', 'set_index', 'set_type', 'weight_kg', 'reps', 'distance_km', 'duration_seconds', 'rpe'];
    const lines = [head.join(',')];
    const kindMap: Record<string, string> = { normal: 'normal', warmup: 'warmup', drop: 'dropset', failure: 'failure' };
    for (const w of state.workouts)
      for (const e of w.exercises)
        e.sets.forEach((s, i) =>
          lines.push(
            [w.title, new Date(w.start).toISOString(), new Date(w.end).toISOString(), w.notes, byId[e.exerciseId]?.name || e.exerciseId, e.supersetId ?? '', e.notes, i, kindMap[s.kind], s.weight ?? '', s.reps ?? '', s.distance ?? '', s.duration ?? '', s.rpe ?? '']
              .map(csvEscape)
              .join(','),
          ),
        );
    await saveAndShare(`stark-lift-workouts-${new Date().toISOString().slice(0, 10)}.csv`, lines.join('\n'), 'text/csv');
  };
  const importJson = async () => {
    const t = await pickFile('application/json,.json');
    if (!t) return;
    try {
      const d = JSON.parse(t);
      if (!Array.isArray(d.workouts)) throw new Error('bad');
      const replace = await ui.confirm(
        'Import backup',
        `Found ${d.workouts.length} workouts and ${d.routines?.length || 0} routines. Replace everything, or cancel to merge with your current data?`,
        'Replace all',
        true,
      );
      state.importAll(d, replace ? 'replace' : 'merge');
      ui.toast('Backup imported');
    } catch {
      ui.toast("That file isn't a Stark Lift backup");
    }
  };
  const importHevy = async () => {
    const t = await pickFile('text/csv,.csv');
    if (!t) return;
    try {
      const res = importHevyCsv(t, all, state.settings);
      if (!res.workouts.length) {
        ui.toast('No workouts found in that CSV');
        return;
      }
      state.importAll({ workouts: res.workouts, customExercises: res.custom }, 'merge');
      ui.toast(`Imported ${res.workouts.length} workouts${res.custom.length ? `, ${res.custom.length} new exercises` : ''}`);
    } catch (e) {
      ui.toast('Could not read that CSV');
    }
  };
  return (
    <>
      <div className="section-label">Your data</div>
      <div className="card list">
        <button className="li" onClick={exportJson}>
          <Icon name="download" size={20} />
          <span className="grow">Back up everything (JSON)</span>
        </button>
        <button className="li" onClick={importJson}>
          <Icon name="upload" size={20} />
          <span className="grow">Restore from backup</span>
        </button>
        <button className="li" onClick={exportCsv}>
          <Icon name="download" size={20} />
          <span className="grow">Export workouts (CSV)</span>
        </button>
        <button className="li" onClick={importHevy}>
          <Icon name="upload" size={20} />
          <span className="grow">
            Import from Hevy
            <div className="muted small">Hevy app → Settings → Export & Import Data → Export workouts (CSV)</div>
          </span>
        </button>
        <button
          className="li danger-text"
          onClick={async () => {
            if (await ui.confirm('Delete all data?', 'Every workout, routine and measurement will be erased. Make a backup first!', 'Delete everything', true)) {
              state.importAll({ settings: DEFAULT_SETTINGS }, 'replace');
              ui.toast('All data deleted');
            }
          }}
        >
          <Icon name="trash" size={20} />
          <span className="grow">Delete all data</span>
        </button>
      </div>
    </>
  );
}

// ---- Hevy CSV import ----
const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseHevyDate(s: string): number {
  // "14 Dec 2026, 18:02" or ISO
  const m = s.match(/(\d{1,2}) (\w{3})\w* (\d{4}),? (\d{1,2}):(\d{2})/);
  if (m) return new Date(+m[3], MONTHS[m[2].toLowerCase()] ?? 0, +m[1], +m[4], +m[5]).getTime();
  const t = Date.parse(s);
  return isNaN(t) ? Date.now() : t;
}
const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function importHevyCsv(text: string, library: { id: string; name: string }[], st: Settings) {
  const rows = parseCSV(text);
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (n: string) => head.indexOf(n);
  const ci = {
    title: col('title'),
    start: col('start_time'),
    end: col('end_time'),
    desc: col('description'),
    ex: col('exercise_title'),
    ss: col('superset_id'),
    exNotes: col('exercise_notes'),
    type: col('set_type'),
    kg: col('weight_kg') >= 0 ? col('weight_kg') : col('weight_lbs'),
    lbs: col('weight_kg') < 0 && col('weight_lbs') >= 0,
    reps: col('reps'),
    km: col('distance_km') >= 0 ? col('distance_km') : col('distance_miles'),
    miles: col('distance_km') < 0 && col('distance_miles') >= 0,
    dur: col('duration_seconds'),
    rpe: col('rpe'),
  };
  if (ci.ex < 0 || ci.start < 0) throw new Error('not hevy');
  const byName: Record<string, string> = {};
  library.forEach((e: any) => {
    byName[normName(e.name)] ||= e.id;
    (e.aliases || []).forEach((a: string) => (byName[normName(a)] ||= e.id));
  });
  const custom: any[] = [];
  const workouts: Record<string, Workout> = {};
  const num = (v: string | undefined) => {
    const n = parseFloat(v ?? '');
    return isNaN(n) ? undefined : n;
  };
  for (const r of rows.slice(1)) {
    const key = r[ci.start] + '|' + r[ci.title];
    const w = (workouts[key] ||= {
      id: 'h_' + uid(),
      title: r[ci.title] || 'Workout',
      notes: r[ci.desc] || '',
      start: parseHevyDate(r[ci.start]),
      end: parseHevyDate(r[ci.end] || r[ci.start]),
      exercises: [],
    });
    const name = r[ci.ex];
    let exId = byName[normName(name)];
    const dur = num(r[ci.dur]);
    const dist = num(r[ci.km]);
    const kg = num(r[ci.kg]);
    const reps = num(r[ci.reps]);
    if (!exId) {
      exId = 'c_' + uid();
      byName[normName(name)] = exId;
      const type = dist != null && dist > 0 ? (kg ? 'weight_distance' : 'distance_duration') : dur && !reps ? 'duration' : kg == null || kg === 0 ? 'bodyweight' : 'weight_reps';
      custom.push({ id: exId, name, primary: [], secondary: [], equipment: 'Other', category: 'Strength', instructions: [], images: [], type, custom: true });
    }
    const ssid = r[ci.ss] ? 'ss' + r[ci.ss] + key : null;
    let last = w.exercises[w.exercises.length - 1];
    if (!last || last.exerciseId !== exId) {
      last = { id: uid(), exerciseId: exId, notes: r[ci.exNotes] || '', restSec: dur && !reps ? 0 : st.defaultRest, supersetId: ssid, sets: [] };
      w.exercises.push(last);
    }
    const t = (r[ci.type] || 'normal').toLowerCase();
    const kind: SetKind = t.startsWith('warm') ? 'warmup' : t.startsWith('drop') ? 'drop' : t.startsWith('fail') ? 'failure' : 'normal';
    const s: WSet = {
      id: uid(),
      kind,
      done: true,
      weight: kg != null ? (ci.lbs ? kg * KG_PER_LB : kg) : undefined,
      reps,
      distance: dist != null ? (ci.miles ? dist * 1.609344 : dist) : undefined,
      duration: dur,
      rpe: num(r[ci.rpe]),
    };
    last.sets.push(s);
  }
  return { workouts: Object.values(workouts), custom };
}
