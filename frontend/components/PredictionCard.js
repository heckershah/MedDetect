import Link from "next/link";
import Icon from "@/components/Icons";
import { formatDate, percent, prettyName } from "@/lib/api";

// Shows one prediction. compact = a row for lists, full = the big result view.
export default function PredictionCard({ prediction: p, compact = false, onDelete, linked = false }) {
  const bars = (
    <ul className="space-y-3">
      {p.top.map((c, i) => (
        <li key={c.name}>
          <div className="flex justify-between gap-3 text-sm">
            <span className={i === 0 ? "font-semibold text-ink" : "text-muted"}>{prettyName(c.name)}</span>
            <span className="font-semibold text-brand-800">{percent(c.confidence)}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-100">
            <div className={`h-full rounded-full ${i === 0 ? "bg-brand-700" : "bg-brand-300"}`} style={{ width: `${c.confidence * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );

  if (compact) {
    return (
      <li className="flex items-center gap-4 rounded-2xl border border-line bg-white p-3 shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.thumbnail} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-black object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{prettyName(p.prediction)}</p>
          <p className="text-sm text-muted">{percent(p.confidence)} &middot; {p.model_name} &middot; {formatDate(p.created_at)}</p>
          {p.low_confidence && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-warning">Low confidence</span>}
        </div>
        {linked && <Link href={`/history/${p.id}`} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-100">Details</Link>}
        {onDelete && (
          <button onClick={() => onDelete(p)} aria-label="Delete prediction"
            className="rounded-lg p-2 text-raspberry hover:bg-raspberry/10"><Icon name="trash" className="h-4 w-4" /></button>
        )}
      </li>
    );
  }

  return (
    <div>
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.thumbnail} alt="The analysed tablet" className="h-20 w-20 shrink-0 rounded-xl bg-black object-cover" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Best match</p>
          <p className="text-2xl font-bold leading-tight text-brand-900">{prettyName(p.prediction)}</p>
          <p className="mt-1 text-sm text-muted">Confidence <span className="font-bold text-brand-800">{percent(p.confidence)}</span></p>
        </div>
      </div>
      <div className="mt-5">{bars}</div>
      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-brand-50 p-4 text-sm">
        <div><dt className="text-muted">Model</dt><dd className="font-semibold">{p.model_name}</dd></div>
        <div><dt className="text-muted">Inference time</dt><dd className="font-semibold">{p.inference_ms} ms</dd></div>
        <div><dt className="text-muted">Predicted at</dt><dd className="font-semibold">{formatDate(p.created_at)}</dd></div>
        <div><dt className="text-muted">Model version</dt><dd className="truncate font-semibold">{p.model_version}</dd></div>
      </dl>
    </div>
  );
}
