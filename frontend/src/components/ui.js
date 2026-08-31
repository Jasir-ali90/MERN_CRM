// Small reusable UI primitives used across all pages

export function Spinner({ label = "Loading..." }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", hint }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">◎</div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state">
      <div className="empty-icon">⚠</div>
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

const BADGE_COLORS = {
  New: "badge-blue", Contacted: "badge-purple", Qualified: "badge-teal",
  Unqualified: "badge-gray", Converted: "badge-green",
  Low: "badge-gray", Medium: "badge-blue", High: "badge-orange", Urgent: "badge-red",
  "New Opportunity": "badge-blue", "Proposal Sent": "badge-purple",
  Negotiation: "badge-orange", Won: "badge-green", Lost: "badge-red",
  "Sales Representative": "badge-teal", "Sales Manager": "badge-purple", Admin: "badge-red",
  Active: "badge-green", Inactive: "badge-red",
};

export function Badge({ value }) {
  return <span className={`badge ${BADGE_COLORS[value] || "badge-gray"}`}>{value}</span>;
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal ${wide ? "modal-wide" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <span className="page-info">
        Page {page} of {pages} · {total} records
      </span>
      <div className="page-buttons">
        <button className="btn btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Prev
        </button>
        <button className="btn btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, accent }) {
  return (
    <div className={`stat-card ${accent ? "stat-" + accent : ""}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

export function BarList({ data, labelKey, valueKey = "count", format }) {
  if (!data?.length) return <EmptyState title="No data for this range" />;
  const max = Math.max(...data.map((d) => d[valueKey]), 1);
  return (
    <div className="bar-list">
      {data.map((d, i) => (
        <div key={i} className="bar-row">
          <span className="bar-label">{d[labelKey]}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(d[valueKey] / max) * 100}%` }} />
          </div>
          <span className="bar-value">{format ? format(d[valueKey]) : d[valueKey]}</span>
        </div>
      ))}
    </div>
  );
}

export function Field({ label, children, error }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
