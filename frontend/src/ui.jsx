import { useEffect } from 'react';

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
export const pct = (n) => `${Number(n ?? 0).toFixed(0)}%`;
export const num = (n) => Number(n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 });

/** A row of answer bubbles. Used as the brand mark and as decoration. */
export function Bubbles({ pattern = '0110', size = 18, className = '' }) {
  return (
    <span className={`bubbles ${className}`} aria-hidden="true">
      {[...pattern].map((c, i) => (
        <i key={i} className={c === '1' ? 'on' : ''} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

/** A single band of key figures, separated by rules, instead of a grid of cards. */
export function Ledger({ items }) {
  return (
    <section className="ledger">
      {items.map((it) => (
        <div key={it.label} className="ledger-item">
          <span className="ledger-value">{it.value}</span>
          <span className="ledger-label">{it.label}</span>
          {it.note && <span className="ledger-note">{it.note}</span>}
        </div>
      ))}
    </section>
  );
}

export function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <Bubbles pattern="1000" size={16} />
      <strong>{title}</strong>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}

export function Loading() {
  return <div className="loading"><Bubbles pattern="1000" size={14} className="pulse" /> Loading</div>;
}

export function Pill({ kind = 'neutral', children }) {
  return <span className={`pill ${kind}`}>{children}</span>;
}

export function ScorePill({ value }) {
  const kind = value >= 70 ? 'good' : value >= 50 ? 'warn' : 'bad';
  return <Pill kind={kind}>{pct(value)}</Pill>;
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}

export function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
