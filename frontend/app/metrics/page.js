"use client";
// Metrics dashboard (logged-in users). Historical results and live analytics are kept apart.
// Rendering: CSR - every chart is fetched from the FastAPI backend.
import Alert from "@/components/Alert";
import ActivityCharts from "@/components/charts/ActivityCharts";
//import ComparisonCharts from "@/components/charts/ComparisonCharts";
import ConfusionMatrix from "@/components/charts/ConfusionMatrix";
import RocChart from "@/components/charts/RocChart";
import ChartCard from "@/components/ChartCard";
import Loader from "@/components/Loader";
//import PredictionCard from "@/components/PredictionCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import StatTile from "@/components/StatTile";
import { useFetch } from "@/hooks/useFetch";
import { percent } from "@/lib/api";

function Section({ title, badge, children }) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-2xl font-bold text-brand-900">{title}</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge === "Live" ? "bg-emerald-100 text-success" : "bg-brand-100 text-brand-800"}`}>{badge}</span>
      </div>
      {children}
    </section>
  );
}

function Metrics() {
//  const comparison = useFetch("/metrics/model-comparison", { auth: false });
  const evaluation = useFetch("/metrics");
  const live = useFetch("/predictions/stats");
  const ev = evaluation.data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight text-brand-900">Metrics</h1>
      <p className="mt-1 max-w-3xl text-muted">
        <b>Historical</b> sections show how the models scored on the test images. <b>Live</b> sections count what happens in this application.
      </p>

{/*    <Section title="Model comparison" badge="Historical">
        {comparison.error && <Alert>{comparison.error}</Alert>}
        {comparison.loading && !comparison.data && <Loader />}
        {comparison.data && <ComparisonCharts models={comparison.data.models} />}
      </Section>*/ }
      <Section title="Deployed model, evaluated here" badge="EfficientNet-B0">
        {evaluation.error && <Alert type="warning">{evaluation.error}</Alert>}
        {evaluation.loading && !ev && <Loader text="Loading the evaluation..." />}
        {ev && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="Accuracy" value={percent(ev.metrics.accuracy, 2)} icon="check" hint={`${ev.test_images} test images`} />
              <StatTile label="Precision (macro)" value={percent(ev.metrics.precision, 2)} icon="chart" />
              <StatTile label="Recall (macro)" value={percent(ev.metrics.recall, 2)} icon="chart" />
              <StatTile label="F1-score (macro)" value={percent(ev.metrics.f1, 2)} icon="chart" />
            </div>
            <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
              <ChartCard title="Confusion matrix" badge="Historical" className="lg:row-span-1"
                caption="Rows are the true medicine, columns the predicted one. The diagonal (purple) holds the correct predictions, mistakes are pink.">
                <ConfusionMatrix matrix={ev.confusion_matrix} labels={ev.labels} />
              </ChartCard>
              <ChartCard title="ROC curve (micro average)" badge="Historical"
                caption={`Built from the real class probabilities of the test images. Micro AUC ${ev.metrics.micro_auc.toFixed(5)}, macro AUC ${ev.metrics.macro_auc.toFixed(5)}.`}>
                <RocChart roc={ev.roc} auc={ev.metrics.micro_auc} />
              </ChartCard>
            </div>
          </>
        )}
      </Section>

      <Section title="Your activity" badge="Live">
        {live.error && <Alert>{live.error}</Alert>}
        {live.loading && !live.data && <Loader />}
        {live.data && (
          <>
            <div className="mb-5 grid gap-4 sm:grid-cols-3">
              <StatTile label="Total predictions" value={live.data.total_predictions} icon="history" />
              <StatTile label="Average confidence" value={live.data.average_confidence === null ? "-" : percent(live.data.average_confidence)} icon="chart" />
              <StatTile label="Average inference time" value={live.data.average_inference_ms === null ? "-" : `${live.data.average_inference_ms} ms`} icon="cpu" />
            </div>
            <ActivityCharts stats={live.data} />

              {/*
            <h3 className="mb-3 mt-8 font-semibold">Recent activity</h3>
            {live.data.recent.length === 0
              ? <p className="text-sm text-muted">No predictions yet.</p>
              : <ul className="space-y-3">{live.data.recent.map((p) => <PredictionCard key={p.id} prediction={p} compact linked />)}</ul>}
            */}  
       
          </>
        )}
      </Section>
    </div>
  );
}

export default function MetricsPage() {
  return (
    <ProtectedRoute>
      <Metrics />
    </ProtectedRoute>
  );
}
