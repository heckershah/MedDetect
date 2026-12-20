import Icon from "@/components/Icons";

export default function StatTile({ label, value, icon, hint }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex items-center justify-between text-muted">
        <span className="text-sm font-medium">{label}</span>
        {icon && <span className="rounded-lg bg-brand-100 p-1.5 text-brand-700"><Icon name={icon} className="h-4 w-4" /></span>}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight text-brand-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
