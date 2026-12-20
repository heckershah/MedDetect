"use client";
// Your past predictions: search, filter by model, open details, delete. Rendering: CSR.
import { useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import Icon from "@/components/Icons";
import Loader from "@/components/Loader";
import PredictionCard from "@/components/PredictionCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { api } from "@/lib/api";

function History() {
  const { token } = useAuth();
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [model, setModel] = useState("");
  const [actionError, setActionError] = useState("");
  const query = `/predictions?limit=50&search=${encodeURIComponent(search)}&model=${model}`;
  const { data, error, loading, reload } = useFetch(query);

  const remove = async (p) => {
    if (!window.confirm("Delete this prediction from your history?")) return;
    try {
      await api(`/predictions/${p.id}`, { token, method: "DELETE" });
      setActionError("");
      reload();
    } catch (e) {
      setActionError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight text-brand-900">Prediction history</h1>
      <form className="mt-6 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setSearch(typed); }}>
        <div className="relative min-w-60 flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search by medicine name" aria-label="Search by medicine name"
            className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15" />
        </div>
        <select value={model} onChange={(e) => setModel(e.target.value)} aria-label="Filter by model"
          className="rounded-xl border border-line bg-white px-3 py-2.5 outline-none focus:border-brand-500">
          <option value="">All models</option>
          <option value="efficientnet_b0">EfficientNet-B0</option>
          <option value="custom_cnn">Custom CNN</option>
        </select>
        <Button>Search</Button>
      </form>

      <div className="mt-6">
        {(error || actionError) && <Alert>{error || actionError}</Alert>}
        {loading && !data && <Loader />}
        {data && data.length === 0 && (
          <p className="rounded-2xl border border-dashed border-brand-300 bg-brand-50 p-10 text-center text-muted">No predictions found.</p>
        )}
        {data && data.length > 0 && (
          <ul className="space-y-3">
            {data.map((p) => <PredictionCard key={p.id} prediction={p} compact linked onDelete={remove} />)}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <ProtectedRoute>
      <History />
    </ProtectedRoute>
  );
}
