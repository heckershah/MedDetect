// Card with a title, an optional badge (Historical / Live), a chart and a short explanation.
export default function ChartCard({ title, badge, caption, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 shadow-card ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="font-semibold text-ink">{title}</h3>
        {badge && (
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold
            ${badge === "Live" ? "bg-emerald-100 text-success" : "bg-brand-100 text-brand-800"}`}>
            {badge}
          </span>
        )}
      </div>
      {children}
      {caption && <p className="mt-3 text-xs text-muted">{caption}</p>}
    </section>
  );
}
