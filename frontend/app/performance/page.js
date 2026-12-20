// Public model performance overview. Rendering: ISR - the page is built as static HTML and then
// rebuilt in the background at most every 60 seconds, with fresh numbers from the API.
import Alert from "@/components/Alert";
import ComparisonCharts from "@/components/charts/ComparisonCharts";
import { API_URL } from "@/lib/api";

export const revalidate = 60;
export const metadata = { title: "Model performance - MedDetect" };

async function getComparison() {
  try {
    const res = await fetch(`${API_URL}/metrics/model-comparison`, { next: { revalidate: 60 } });
    return res.ok ? await res.json() : null;
  } catch {
    return null; // backend not running (for example during "npm run build")
  }
}

export default async function PerformancePage() {
  const data = await getComparison();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Model Insights</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-brand-900">How accurate is MedDetect?</h1>
      <p className="mt-2 max-w-2xl text-muted">See how our two AI models perform on tablets they have never seen before. Compare accuracy, precision, recall and speed, then create a free account to try the identification yourself. Log in to see the confusion matrix and ROC curve.</p>

      <div className="mt-8">
        {!data ? (
          <Alert type="warning">The performance data is not available right now. Is the backend running? Please try again in a minute.</Alert>
        ) : (
          <>
            <ul className="mb-5 grid gap-4 sm:grid-cols-2">
              {data.models.map((m) => (
                <li key={m.model} className="rounded-2xl border border-line bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold">{m.model_name}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${m.available ? "bg-emerald-100 text-success" : "bg-brand-100 text-muted"}`}>
                      {m.available ? "Deployed" : "Not deployed"}
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-brand-700">{(m.metrics.accuracy * 100).toFixed(2)}%</p>
                  <p className="text-sm text-muted">test accuracy &middot; F1 {(m.metrics.f1 * 100).toFixed(2)}%</p>
                </li>
              ))}
            </ul>
            <ComparisonCharts models={data.models} />
          </>
        )}
      </div>
    </div>
  );
}
