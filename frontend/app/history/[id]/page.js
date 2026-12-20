"use client";
// One prediction in detail. Rendering: CSR.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import Loader from "@/components/Loader";
import PredictionCard from "@/components/PredictionCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { api, percent } from "@/lib/api";

function Detail() {
  const { id } = useParams();
  const { token } = useAuth();
  const router = useRouter();
  const { data: p, error, loading } = useFetch(`/predictions/${id}`);
  const [deleteError, setDeleteError] = useState("");

  const remove = async () => {
    if (!window.confirm("Delete this prediction from your history?")) return;
    try {
      await api(`/predictions/${id}`, { token, method: "DELETE" });
      router.push("/history");
    } catch (e) {
      setDeleteError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/history" className="text-sm font-semibold text-brand-700 hover:underline">&larr; Back to history</Link>
      <h1 className="mb-6 mt-2 text-3xl font-bold tracking-tight text-brand-900">Prediction details</h1>
      {error && <Alert>{error}</Alert>}
      {loading && !p && <Loader />}
      {p && (
        <div className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-card">
          {p.low_confidence && <Alert type="warning">Low confidence (below {percent(p.threshold, 0)}) when this prediction was made.</Alert>}
          <PredictionCard prediction={p} />
          <p className="text-xs text-muted">Photo: {p.filename}</p>
          {deleteError && <Alert>{deleteError}</Alert>}
          <Button variant="danger" onClick={remove}>Delete this prediction</Button>
        </div>
      )}
    </div>
  );
}

export default function DetailPage() {
  return (
    <ProtectedRoute>
      <Detail />
    </ProtectedRoute>
  );
}
