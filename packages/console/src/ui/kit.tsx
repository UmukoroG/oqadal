import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Icon, IconName } from './icons';

/* ---------- Layout primitives ---------- */

export function PageHead({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, description, actions, children, flush, className = '', footer }: {
  title?: ReactNode; description?: ReactNode; actions?: ReactNode; children?: ReactNode;
  flush?: boolean; className?: string; footer?: ReactNode;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card__head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="actions">{actions}</div>}
        </div>
      )}
      <div className={flush ? 'card__body card__body--flush' : 'card__body'}>{children}</div>
      {footer && <div className="card__foot">{footer}</div>}
    </section>
  );
}

/* ---------- Status ---------- */

export type Tone = 'safe' | 'warn' | 'danger' | 'info' | 'brand' | 'neutral' | 'outline';

export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`badge ${tone !== 'neutral' ? `badge--${tone}` : ''}`}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

export function Callout({ tone = 'info', icon, children }: { tone?: 'info' | 'warn' | 'danger' | 'safe'; icon?: IconName; children: ReactNode }) {
  const fallback: Record<string, IconName> = { info: 'info', warn: 'alert', danger: 'alert', safe: 'check' };
  return (
    <div className={`callout callout--${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon name={icon ?? fallback[tone]} size={16} />
      <div>{children}</div>
    </div>
  );
}

export function DemoBanner() {
  return (
    <div className="demo-banner">
      <Icon name="info" size={14} />
      <span>Showing demo data. These screens call the console API routes in the spec, which the backend doesn’t serve yet.</span>
    </div>
  );
}

/* ---------- Inputs ---------- */

export function Field({ label, hint, children, htmlFor }: { label: ReactNode; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; disabled?: boolean }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle__track" />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="search">
      <Icon name="search" size={14} />
      <input className="input" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function Tabs<T extends string>({ value, tabs, onChange }: {
  value: T; tabs: { value: T; label: ReactNode; icon?: IconName }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} className="tab" role="tab" aria-selected={t.value === value} onClick={() => onChange(t.value)}>
          {t.icon && <Icon name={t.icon} size={15} />}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--sm"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} size={13} />
      {copied ? 'Copied' : label}
    </button>
  );
}

/* ---------- Overlays ---------- */

function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}

function useFocusOnOpen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => prev?.focus?.();
  }, []);
  return ref;
}

export function Drawer({ title, subtitle, onClose, children, footer, wide }: {
  title: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEscape(onClose);
  const ref = useFocusOnOpen<HTMLDivElement>();
  const id = useId();
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`drawer ${wide ? 'drawer--wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref}>
        <div className="drawer__head">
          <div>
            <h2 id={id}>{title}</h2>
            {subtitle && <div className="subtle" style={{ fontSize: 12.5 }}>{subtitle}</div>}
          </div>
          <button className="btn btn--ghost btn--icon" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="drawer__body">{children}</div>
        {footer && <div className="drawer__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ title, description, onClose, children, footer, wide }: {
  title: ReactNode; description?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEscape(onClose);
  const ref = useFocusOnOpen<HTMLDivElement>();
  const id = useId();
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal--wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref}>
        <div className="modal__head">
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button className="btn btn--ghost btn--icon" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="stepper" style={{ listStyle: 'none', padding: 0, margin: '0 0 22px' }}>
      {steps.map((s, i) => (
        <li key={s} className={`step ${i === current ? 'active' : i < current ? 'done' : ''}`} aria-current={i === current ? 'step' : undefined}>
          <span className="step__n">{i < current ? <Icon name="check" size={12} /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

/* ---------- Data display ---------- */

export function Kpi({ label, value, foot, icon }: { label: ReactNode; value: ReactNode; foot?: ReactNode; icon?: IconName }) {
  return (
    <div className="card kpi">
      <div className="kpi__label">{icon && <Icon name={icon} size={14} />}{label}</div>
      <div className="kpi__value">{value}</div>
      {foot && <div className="kpi__foot">{foot}</div>}
    </div>
  );
}

export function Delta({ value, suffix = '%', invert }: { value: number; suffix?: string; invert?: boolean }) {
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={`delta ${good ? 'delta--up' : 'delta--down'}`}>
      {value > 0 ? '▲' : '▼'} {Math.abs(value).toFixed(1)}{suffix}
    </span>
  );
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 1 : 2).replace(/\.?0+$/, '')}k` : String(n));

export function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className="meter">
      <div className="meter__row"><span>{label}</span><b>{compact(used)} / {compact(limit)}</b></div>
      <div className="meter__bar" role="meter" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label={label}>
        <span className={pct > 85 ? 'warn' : ''} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

export const fmtMoney = (n: number, digits = 0) =>
  n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: digits, minimumFractionDigits: digits });
export const fmtNum = (n: number) => n.toLocaleString('en-CA');
export const fmtPct = (n: number, d = 1) => `${n.toFixed(d)}%`;
