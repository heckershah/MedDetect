"use client";
// AI workspace: attach a photo, choose a model, identify the medicine. Rendering: CSR.
import Link from "next/link";
import { useCallback, useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import ImageDropzone from "@/components/ImageDropzone";
import Loader from "@/components/Loader";
import PredictionCard from "@/components/PredictionCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { api, percent } from "@/lib/api";

function ModelPicker({ models, value, onChange }) {
  return (
    <fieldset className="mt-6">
      <legend className="mb-2 text-sm font-semibold">Model</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {models.map((m) => (
          <label key={m.model} className={`rounded-xl border p-3.5 transition
            ${m.available ? "cursor-pointer hover:border-brand-400" : "cursor-not-allowed opacity-60"}
            ${value === m.model ? "border-brand-600 bg-brand-50 ring-2 ring-brand-500/20" : "border-line bg-white"}`}>
            <input type="radio" name="model" value={m.model} checked={value === m.model} disabled={!m.available}
              onChange={() => onChange(m.model)} className="sr-only" />
            <span className="flex items-center justify-between gap-2">
              <span className="font-semibold">{m.model_name}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.recommended ? "bg-brand-700 text-white" : "bg-brand-100 text-brand-800"}`}>
                {m.recommended ? "Recommended" : "Comparison"}
              </span>
            </span>
            <span className="mt-1 block text-xs text-muted">
              {m.available ? `Test accuracy ${percent(m.metrics.accuracy, 2)}` : "Not available: its trained model files are not in backend/ml."}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Workspace() {
  const { token } = useAuth();
  const { data: catalogue, error: catalogueError } = useFetch("/metrics/model-comparison", { auth: false });
  const [getFile, setGetFile] = useState(null);      // function that returns the shown picture as a file
  const [model, setModel] = useState("efficientnet_b0");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // useCallback keeps this function the same between renders, so the dropzone is not reset
  const imageChanged = useCallback((fn) => setGetFile(() => fn), []);

  const identify = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", await getFile());
      form.append("model", model);
      setResult(await api("/predict", { token, method: "POST", form }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight text-brand-900">Identify a medicine</h1>
      <p className="mt-1 text-muted">Attach a photo of one tablet, choose a model and press Identify.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="mb-4 font-semibold">1. Your photo</h2>
          <ImageDropzone onChange={imageChanged} disabled={busy} />
          {catalogueError && <Alert className="mt-4">{catalogueError}</Alert>}
          {catalogue && <ModelPicker models={catalogue.models} value={model} onChange={setModel} />}
          <Button size="lg" className="mt-6 w-full" onClick={identify} disabled={!getFile || !catalogue} loading={busy}>
            {busy ? "Analysing..." : "Identify medicine"}
          </Button>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="mb-4 font-semibold">2. Result</h2>
          {busy && <Loader text="The model is looking at your tablet..." />}
          {error && <Alert>{error}</Alert>}
          {!busy && !error && !result && (
            <p className="py-16 text-center text-sm text-muted">Your result will appear here.</p>
          )}
          {result && (
            <div className="space-y-4">
              {result.low_confidence && (
                <Alert type="warning">
                  Low confidence (below {percent(result.threshold, 0)}). Try a sharper photo on a plain background and zoom in on the tablet.
                </Alert>
              )}
              <PredictionCard prediction={result} />
              <Alert type="info">
                This is an AI-generated identification estimate. It must not be the only basis for taking medication. Confirm with a pharmacist or doctor.
              </Alert>
              <Link href={`/history/${result.id}`} className="inline-block text-sm font-semibold text-brand-700 hover:underline">View in history</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <ProtectedRoute>
      <Workspace />
    </ProtectedRoute>
  );
}
