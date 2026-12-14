import { create } from 'zustand';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { useBack, useNav } from '../nav';
import type { Exercise } from '../types';

// ---------- Header ----------
export function Header({
  title,
  back,
  onBack,
  right,
  sub,
}: {
  title: ReactNode;
  back?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  sub?: ReactNode;
}) {
  const pop = useNav((s) => s.pop);
  return (
    <header className="hdr">
      <div className="hdr-l">
        {back && (
          <button className="icon-btn" onClick={onBack || pop} aria-label="Back">
            <Icon name="left" />
          </button>
        )}
      </div>
      <div className="hdr-t">
        <div className="hdr-title">{title}</div>
        {sub && <div className="hdr-sub">{sub}</div>}
      </div>
      <div className="hdr-r">{right}</div>
    </header>
  );
}

// ---------- Sheet ----------
export function Sheet({
  open,
  onClose,
  children,
  title,
  full,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  full?: boolean;
}) {
  useBack(onClose, open);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className={'sheet' + (full ? ' sheet-full' : '')} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" />
        {title && <div className="sheet-title">{title}</div>}
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

// ---------- Dialog host (confirm / actions / prompt / toast) ----------
interface ActionOpt {
  label: string;
  icon?: string;
  danger?: boolean;
  onClick: () => void;
  sub?: string;
}
interface DlgState {
  confirm: null | { title: string; message?: string; ok?: string; danger?: boolean; resolve: (v: boolean) => void };
  actions: null | { title?: string; options: ActionOpt[] };
  prompt: null | { title: string; value: string; placeholder?: string; resolve: (v: string | null) => void; mode?: 'text' | 'decimal' };
  toast: null | { text: string; id: number };
}
const useDlg = create<DlgState>(() => ({ confirm: null, actions: null, prompt: null, toast: null }));

export const ui = {
  confirm: (title: string, message?: string, ok = 'Confirm', danger = false) =>
    new Promise<boolean>((resolve) => useDlg.setState({ confirm: { title, message, ok, danger, resolve } })),
  actions: (options: ActionOpt[], title?: string) => useDlg.setState({ actions: { options, title } }),
  prompt: (title: string, value = '', placeholder?: string, mode: 'text' | 'decimal' = 'text') =>
    new Promise<string | null>((resolve) => useDlg.setState({ prompt: { title, value, placeholder, resolve, mode } })),
  toast: (text: string) => {
    const id = Date.now();
    useDlg.setState({ toast: { text, id } });
    setTimeout(() => {
      if (useDlg.getState().toast?.id === id) useDlg.setState({ toast: null });
    }, 2600);
  },
};

export function DialogHost() {
  const { confirm, actions, prompt, toast } = useDlg();
  const [pv, setPv] = useState('');
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (prompt) {
      setPv(prompt.value);
      setTimeout(() => inp.current?.focus(), 50);
    }
  }, [prompt]);
  const closeConfirm = (v: boolean) => {
    confirm?.resolve(v);
    useDlg.setState({ confirm: null });
  };
  const closePrompt = (v: string | null) => {
    prompt?.resolve(v);
    useDlg.setState({ prompt: null });
  };
  useBack(() => closeConfirm(false), !!confirm);
  useBack(() => closePrompt(null), !!prompt);
  return (
    <>
      <Sheet open={!!actions} onClose={() => useDlg.setState({ actions: null })} title={actions?.title}>
        <div className="action-list">
          {actions?.options.map((o, i) => (
            <button
              key={i}
              className={'action-item' + (o.danger ? ' danger' : '')}
              onClick={() => {
                useDlg.setState({ actions: null });
                o.onClick();
              }}
            >
              {o.icon && <Icon name={o.icon} size={20} />}
              <span>
                {o.label}
                {o.sub && <small>{o.sub}</small>}
              </span>
            </button>
          ))}
        </div>
      </Sheet>
      {confirm && (
        <div className="modal-wrap" onClick={() => closeConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{confirm.title}</h3>
            {confirm.message && <p>{confirm.message}</p>}
            <div className="modal-btns">
              <button className="btn ghost" onClick={() => closeConfirm(false)}>
                Cancel
              </button>
              <button className={'btn ' + (confirm.danger ? 'danger' : 'primary')} onClick={() => closeConfirm(true)}>
                {confirm.ok}
              </button>
            </div>
          </div>
        </div>
      )}
      {prompt && (
        <div className="modal-wrap" onClick={() => closePrompt(null)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              closePrompt(pv);
            }}
          >
            <h3>{prompt.title}</h3>
            <input
              ref={inp}
              className="input"
              value={pv}
              inputMode={prompt.mode === 'decimal' ? 'decimal' : 'text'}
              placeholder={prompt.placeholder}
              onChange={(e) => setPv(e.target.value)}
            />
            <div className="modal-btns">
              <button type="button" className="btn ghost" onClick={() => closePrompt(null)}>
                Cancel
              </button>
              <button type="submit" className="btn primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.text}
        </div>
      )}
    </>
  );
}

// ---------- Exercise thumbnail ----------
const MUSCLE_COLORS: Record<string, string> = {
  Chest: '#ef5350',
  Shoulders: '#ffa726',
  Triceps: '#ab47bc',
  Biceps: '#7e57c2',
  Forearms: '#8d6e63',
  Lats: '#42a5f5',
  'Middle Back': '#29b6f6',
  'Lower Back': '#26c6da',
  Traps: '#5c6bc0',
  Abdominals: '#ffca28',
  Quadriceps: '#66bb6a',
  Hamstrings: '#9ccc65',
  Glutes: '#ec407a',
  Calves: '#26a69a',
  Adductors: '#d4e157',
  Abductors: '#d4e157',
  Neck: '#78909c',
};
export const muscleColor = (m?: string) => (m && MUSCLE_COLORS[m]) || '#78909c';

export function ExThumb({ ex, size = 44 }: { ex?: Exercise; size?: number }) {
  const [err, setErr] = useState(false);
  const img = ex?.images?.[0];
  if (img && !err)
    return (
      <img
        className="thumb"
        src={'./' + img}
        style={{ width: size, height: size }}
        onError={() => setErr(true)}
        loading="lazy"
        alt=""
      />
    );
  const m = ex?.primary?.[0];
  const initials = (ex?.name || '?')
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div className="thumb thumb-ph" style={{ width: size, height: size, background: muscleColor(m) + '33', color: muscleColor(m) }}>
      {initials}
    </div>
  );
}

export function Empty({ icon, title, text, children }: { icon: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-ic">
        <Icon name={icon} size={34} />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button className={'toggle' + (on ? ' on' : '')} onClick={() => onChange(!on)} aria-pressed={on} />;
}

export function Chip({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button className={'chip' + (on ? ' on' : '')} onClick={onClick}>
      {children}
    </button>
  );
}
