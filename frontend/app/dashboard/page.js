"use client";
// Personal dashboard: your totals and your latest predictions. Rendering: CSR.
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import Loader from "@/components/Loader";
import PredictionCard from "@/components/PredictionCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import StatTile from "@/components/StatTile";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { percent } from "@/lib/api";

function Dashboard() {
  const { user } = useAuth();
  const { data: stats, error, loading } = useFetch("/predictions/stats");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-600">Dashboard</p>
          <h1 className="text-3xl font-bold tracking-tight text-brand-900">Hello, {user.full_name.split(" ")[0]}</h1>
        </div>
        <Button href="/workspace" size="lg">Identify a medicine</Button>
      </div>

      {error && <Alert className="mt-6">{error}</Alert>}
      {loading && !stats && <Loader />}
      {stats && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Total predictions" value={stats.total_predictions} icon="history" />
            <StatTile label="Average confidence" value={stats.average_confidence === null ? "-" : percent(stats.average_confidence)} icon="chart" />
            <StatTile label="Low-confidence results" value={stats.low_confidence_count} icon="alert" />
            <StatTile label="Most used model" value={stats.model_usage[0]?.model_name ?? "-"} icon="cpu" />
          </div>

          <div className="mt-10 flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent predictions</h2>
            <Button href="/history" variant="ghost" size="sm">View all</Button>
          </div>
          {stats.recent.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-brand-300 bg-brand-50 p-10 text-center">
              <p className="font-semibold text-brand-900">No predictions yet</p>
              <p className="mt-1 text-sm text-muted">Identify your first tablet to see it here.</p>
              <Button href="/workspace" className="mt-4">Go to the workspace</Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.recent.map((p) => <PredictionCard key={p.id} prediction={p} compact linked />)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
