import { useMemo, useState } from 'react';
import { useLibrary, useStore } from '../store';
import type { Exercise, ExType } from '../types';
import { EQUIPMENT, MUSCLE_GROUPS, TYPE_LABELS, uid } from '../utils';
import { Icon } from './Icon';
import { Chip, ExThumb, Sheet, ui } from './ui';

const browseCache: { q: string; muscle: string | null; equip: string | null } = { q: '', muscle: null, equip: null };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');

export function useRecentExerciseIds(limit = 12) {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => {
    const out: string[] = [];
    for (const w of workouts)
      for (const e of w.exercises) {
        if (!out.includes(e.exerciseId)) out.push(e.exerciseId);
        if (out.length >= limit) return out;
      }
    return out;
  }, [workouts, limit]);
}

export function useUsageCounts() {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of workouts) for (const e of w.exercises) c[e.exerciseId] = (c[e.exerciseId] || 0) + 1;
    return c;
  }, [workouts]);
}

export function ExerciseList({
  mode,
  onOpen,
  selected,
  onToggle,
}: {
  mode: 'browse' | 'pick';
  onOpen?: (e: Exercise) => void;
  selected?: string[];
  onToggle?: (e: Exercise) => void;
}) {
  const { all, byId } = useLibrary();
  const favs = useStore((s) => s.favourites);
  const recent = useRecentExerciseIds();
  const counts = useUsageCounts();
  const keep = mode === 'browse';
  const [q, setQ0] = useState(keep ? browseCache.q : '');
  const [muscle, setMuscle0] = useState<string | null>(keep ? browseCache.muscle : null);
  const [equip, setEquip0] = useState<string | null>(keep ? browseCache.equip : null);
  const setQ = (v: string) => (setQ0(v), keep && (browseCache.q = v));
  const setMuscle = (v: string | null) => (setMuscle0(v), keep && (browseCache.muscle = v));
  const setEquip = (v: string | null) => (setEquip0(v), keep && (browseCache.equip = v));
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(60);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    let list = all.filter((e) => {
      if (muscle && !e.primary.includes(muscle)) return false;
      if (equip && e.equipment !== equip) return false;
      if (!words.length) return true;
      const n = norm(e.name + ' ' + (e.aliases || []).join(' ') + ' ' + e.equipment + ' ' + e.primary.join(' '));
      return words.every((w) => n.includes(w));
    });
    if (words.length) {
      const qq = norm(q).trim();
      const score = (e: Exercise) => {
        const n = norm(e.name);
        let s = 0;
        if (n.startsWith(qq)) s += 50;
        if (n.includes(qq)) s += 20;
        s += Math.min(30, (counts[e.id] || 0) * 3);
        if (favs.includes(e.id)) s += 25;
        if (e.custom) s += 10;
        if (e.pop) s += 60;
        if ((e.aliases || []).some((a) => norm(a).startsWith(qq))) s += 40;
        s -= n.length / 10;
        return s;
      };
      list = [...list].sort((a, b) => score(b) - score(a));
    }
    return list;
  }, [all, q, muscle, equip, counts, favs]);

  const showSections = !q && !muscle && !equip;
  const favList = favs.map((id) => byId[id]).filter(Boolean);
  const recentList = recent.map((id) => byId[id]).filter(Boolean);

  const row = (e: Exercise, keyPrefix = '') => {
    const sel = selected?.includes(e.id);
    return (
      <div
        key={keyPrefix + e.id}
        className={'ex-row' + (sel ? ' sel' : '')}
        onClick={() => (mode === 'pick' ? onToggle?.(e) : onOpen?.(e))}
      >
        {sel && <div className="ex-sel-bar" />}
        <ExThumb ex={e} />
        <div className="ex-row-t">
          <div className="ex-name">
            {e.name}
            {e.custom && <span className="tag">Custom</span>}
          </div>
          <div className="ex-sub">
            {e.primary.join(', ') || '—'} · {e.equipment}
            {counts[e.id] ? ` · ${counts[e.id]}×` : ''}
          </div>
        </div>
        {mode === 'pick' ? (
          <button
            className="icon-btn sm"
            onClick={(ev) => {
              ev.stopPropagation();
              onOpen?.(e);
            }}
            aria-label="Details"
          >
            <Icon name="info" size={20} />
          </button>
        ) : (
          <Icon name="right" size={18} className="muted" />
        )}
      </div>
    );
  };

  return (
    <div className="exlist">
      <div className="search-bar">
        <Icon name="search" size={18} />
        <input placeholder={`Search ${all.length} exercises`} value={q} onChange={(e) => setQ(e.target.value)} />
        {q && (
          <button className="icon-btn sm" onClick={() => setQ('')}>
            <Icon name="x" size={18} />
          </button>
        )}
        <button className={'icon-btn sm' + (muscle || equip ? ' accent' : '')} onClick={() => setShowFilters(!showFilters)}>
          <Icon name="filter" size={18} />
        </button>
      </div>
      {(showFilters || muscle || equip) && (
        <div className="filters">
          <div className="chip-row">
            <Chip on={!muscle} onClick={() => setMuscle(null)}>
              All muscles
            </Chip>
            {MUSCLE_GROUPS.map((m) => (
              <Chip key={m} on={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
                {m}
              </Chip>
            ))}
          </div>
          <div className="chip-row">
            <Chip on={!equip} onClick={() => setEquip(null)}>
              All equipment
            </Chip>
            {EQUIPMENT.map((m) => (
              <Chip key={m} on={equip === m} onClick={() => setEquip(equip === m ? null : m)}>
                {m}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <button className="create-row" onClick={() => setCreating(true)}>
        <Icon name="plus" size={18} /> Create custom exercise
      </button>
      {showSections && favList.length > 0 && (
        <>
          <div className="section-label">Favourites</div>
          {favList.map((e) => row(e, 'f'))}
        </>
      )}
      {showSections && recentList.length > 0 && (
        <>
          <div className="section-label">Recent</div>
          {recentList.slice(0, 8).map((e) => row(e, 'r'))}
        </>
      )}
      <div className="section-label">
        {showSections ? 'All exercises' : `${filtered.length} result${filtered.length === 1 ? '' : 's'}`}
      </div>
      {filtered.slice(0, limit).map((e) => row(e))}
      {filtered.length > limit && (
        <button className="btn ghost wide" onClick={() => setLimit(limit + 150)}>
          Show more ({filtered.length - limit})
        </button>
      )}
      {!filtered.length && (
        <div className="muted center pad">
          No match. <button className="link" onClick={() => setCreating(true)}>Create “{q}”</button>
        </div>
      )}
      <CustomExerciseSheet
        open={creating}
        initialName={q}
        onClose={() => setCreating(false)}
        onSaved={(e) => {
          setCreating(false);
          if (mode === 'pick') onToggle?.(e);
        }}
      />
    </div>
  );
}

export function CustomExerciseSheet({
  open,
  onClose,
  onSaved,
  initialName = '',
  existing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (e: Exercise) => void;
  initialName?: string;
  existing?: Exercise;
}) {
  const save = useStore((s) => s.saveCustomExercise);
  const [name, setName] = useState('');
  const [type, setType] = useState<ExType>('weight_reps');
  const [primary, setPrimary] = useState('Chest');
  const [secondary, setSecondary] = useState<string[]>([]);
  const [equipment, setEquipment] = useState('Barbell');
  const [notes, setNotes] = useState('');
  const [init, setInit] = useState(false);
  if (open && !init) {
    setInit(true);
    setName(existing?.name ?? initialName);
    setType(existing?.type ?? 'weight_reps');
    setPrimary(existing?.primary[0] ?? 'Chest');
    setSecondary(existing?.secondary ?? []);
    setEquipment(existing?.equipment ?? 'Barbell');
    setNotes(existing?.instructions.join('\n') ?? '');
  }
  if (!open && init) setInit(false);
  return (
    <Sheet open={open} onClose={onClose} title={existing ? 'Edit exercise' : 'New custom exercise'} full>
      <label className="field">
        <span>Name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cable Y-Raise" />
      </label>
      <label className="field">
        <span>Tracking type</span>
        <select className="input" value={type} onChange={(e) => setType(e.target.value as ExType)}>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Equipment</span>
        <select className="input" value={equipment} onChange={(e) => setEquipment(e.target.value)}>
          {EQUIPMENT.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Primary muscle</span>
        <select className="input" value={primary} onChange={(e) => setPrimary(e.target.value)}>
          {[...MUSCLE_GROUPS, 'Cardio', 'Full Body', 'Other'].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <div className="field">
        <span>Secondary muscles</span>
        <div className="chip-row wrap">
          {MUSCLE_GROUPS.filter((m) => m !== primary).map((m) => (
            <Chip
              key={m}
              on={secondary.includes(m)}
              onClick={() => setSecondary(secondary.includes(m) ? secondary.filter((x) => x !== m) : [...secondary, m])}
            >
              {m}
            </Chip>
          ))}
        </div>
      </div>
      <label className="field">
        <span>Notes / instructions (optional)</span>
        <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <button
        className="btn primary wide"
        disabled={!name.trim()}
        onClick={() => {
          const e: Exercise = {
            id: existing?.id || 'c_' + uid(),
            name: name.trim(),
            type,
            primary: [primary],
            secondary,
            equipment,
            category: type === 'distance_duration' ? 'Cardio' : 'Strength',
            instructions: notes.split('\n').filter((x) => x.trim()),
            images: [],
            custom: true,
          };
          save(e);
          ui.toast(existing ? 'Exercise updated' : 'Exercise created');
          onSaved?.(e);
        }}
      >
        Save exercise
      </button>
    </Sheet>
  );
}

export function ExercisePicker({
  open,
  onClose,
  onPick,
  single,
  title = 'Add exercises',
}: {
  open: boolean;
  onClose: () => void;
  onPick: (ids: string[], superset: boolean) => void;
  single?: boolean;
  title?: string;
}) {
  const [sel, setSel] = useState<string[]>([]);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const close = () => {
    setSel([]);
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} full title={title}>
      <ExerciseList
        mode="pick"
        selected={sel}
        onOpen={setDetail}
        onToggle={(e) => {
          if (single) {
            setSel([]);
            onPick([e.id], false);
            return;
          }
          setSel(sel.includes(e.id) ? sel.filter((x) => x !== e.id) : [...sel, e.id]);
        }}
      />
      {sel.length > 0 && (
        <div className="picker-bar">
          {sel.length > 1 && (
            <button
              className="btn ghost"
              onClick={() => {
                onPick(sel, true);
                setSel([]);
              }}
            >
              <Icon name="link" size={18} /> Superset
            </button>
          )}
          <button
            className="btn primary grow"
            onClick={() => {
              onPick(sel, false);
              setSel([]);
            }}
          >
            Add {sel.length} exercise{sel.length > 1 ? 's' : ''}
          </button>
        </div>
      )}
      <ExerciseInfoSheet ex={detail} onClose={() => setDetail(null)} />
    </Sheet>
  );
}

export function ExerciseInfoSheet({ ex, onClose }: { ex: Exercise | null; onClose: () => void }) {
  return (
    <Sheet open={!!ex} onClose={onClose} title={ex?.name} full>
      {ex && <ExerciseAbout ex={ex} />}
    </Sheet>
  );
}

export function ExerciseAbout({ ex }: { ex: Exercise }) {
  return (
    <div className="about">
      {ex.images.length > 0 && (
        <div className="about-imgs">
          {ex.images.map((i) => (
            <img key={i} src={'./' + i} alt="" />
          ))}
        </div>
      )}
      <div className="kv">
        <div>
          <span>Primary</span>
          <b>{ex.primary.join(', ') || '—'}</b>
        </div>
        <div>
          <span>Secondary</span>
          <b>{ex.secondary.join(', ') || '—'}</b>
        </div>
        <div>
          <span>Equipment</span>
          <b>{ex.equipment}</b>
        </div>
        <div>
          <span>Tracking</span>
          <b>{TYPE_LABELS[ex.type]}</b>
        </div>
        {ex.level && (
          <div>
            <span>Level</span>
            <b>{ex.level}</b>
          </div>
        )}
        {ex.mechanic && (
          <div>
            <span>Mechanic</span>
            <b>{ex.mechanic}</b>
          </div>
        )}
      </div>
      {ex.instructions.length > 0 && (
        <>
          <h4>How to</h4>
          <ol className="steps">
            {ex.instructions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
